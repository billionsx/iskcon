"""Regression test for mobile presentation scrolling with actual built pages.
Usage: python tools/dhama/mobile-scroll-check.py http://127.0.0.1:PORT output
The preview should serve its usual public content and photos. Does not play audio/video.
"""
import argparse
import json
import math
import time
from pathlib import Path
from playwright.sync_api import TimeoutError as PlaywrightTimeout, sync_playwright

p = argparse.ArgumentParser()
p.add_argument("origin")
p.add_argument("output", type=Path)
p.add_argument("--baseline", action="store_true", help="Record older behavior without failing assertions")
p.add_argument("--self-test-only", action="store_true", help="Validate the eventual-decode assertion on delayed and broken images")
p.add_argument("--cold", action="store_true", help="Do not wait 1.4 s before the first jump; record immediate cold behavior")
p.add_argument("--only-lang", choices=("ru", "en", "hi", "bn"))
p.add_argument("--only-width", type=int, choices=(390, 820, 1440))
args = p.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
origin = args.origin.rstrip("/")
rows = []
PORTRAITS = ".mds-num li:not(.next) img"

def portrait_state(page):
    return page.evaluate("""selector => {
        const imgs=[...document.querySelectorAll(selector)];
        return {count: imgs.length, loaded: imgs.filter(i=>i.complete&&i.naturalWidth>0).length,
        missing: imgs.filter(i=>!i.complete||!i.naturalWidth).map(i=>i.getAttribute("src")),
        visibleOpacity: imgs.map(i=>Number(getComputedStyle(i.closest('li')).opacity))};
    }""", PORTRAITS)

def expect_eventual_portraits(page, expected_count, timeout=10000):
    """Fail on absent or permanently broken images, not on transient network delay."""
    start = time.monotonic()
    try:
        page.wait_for_function("""([selector,count]) => {
            const imgs=[...document.querySelectorAll(selector)];
            return count>0 && imgs.length===count && imgs.every(i=>i.complete&&i.naturalWidth>0);
        }""", arg=[PORTRAITS, expected_count], timeout=timeout)
    except PlaywrightTimeout as e:
        raise AssertionError(f"Portraits did not decode within {timeout} ms: {portrait_state(page)}") from e
    state = portrait_state(page)
    state["waitMs"] = round((time.monotonic()-start)*1000)
    return state

def fixture_check(browser):
    """The same assertion must accept delayed data and reject a missing file."""
    f = browser.new_page()
    try:
        f.set_content('<div class="mds-num"><ul><li><img id="p" width="1" height="1"></li></ul></div>')
        f.evaluate("""() => setTimeout(()=>document.querySelector("#p").src=
            "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", 500)""")
        before = portrait_state(f)
        assert before["loaded"] == 0, before
        delayed = expect_eventual_portraits(f, 1, timeout=3000)
        assert delayed["loaded"] == 1 and delayed["waitMs"] > 0, delayed
        f.locator("#p").evaluate("(el)=>el.src='data:image/png;base64,broken'")
        try:
            expect_eventual_portraits(f, 1, timeout=1500)
        except AssertionError as e:
            failure = str(e)
            assert "Portraits did not decode" in failure and "broken" in failure, failure
        else:
            raise AssertionError("A broken portrait incorrectly passed")
        result = {"delayed": delayed, "brokenRejected": True, "brokenDiagnostic": failure}
        (args.output/"decode-fixtures.json").write_text(json.dumps(result, ensure_ascii=False, indent=2))
        print("DECODE FIXTURES PASS", result, flush=True)
    finally:
        f.close()

def sanitize(value):
    if isinstance(value, float) and not math.isfinite(value):
        return None
    if isinstance(value, list):
        return [sanitize(x) for x in value]
    if isinstance(value, dict):
        return {k: sanitize(v) for k, v in value.items()}
    return value

with sync_playwright() as play:
    browser = play.webkit.launch()
    fixture_check(browser)
    if args.self_test_only:
        browser.close()
        raise SystemExit(0)
    for lang in ("ru", "en", "hi", "bn"):
        if args.only_lang and lang != args.only_lang:
            continue
        for width, height in ((390, 844), (820, 1180), (1440, 900)):
            if args.only_width and width != args.only_width:
                continue
            touch = width < 1069
            page = browser.new_page(viewport={"width": width, "height": height},
                                    is_mobile=touch, has_touch=touch)
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin + "/")
                       and r.request.method == "GET" and r.request.resource_type != "media" else r.abort())
            result = {"language": lang, "width": width, "errors": errors}
            try:
                page.goto(origin + ("/" if lang == "en" else "/" + lang), wait_until="domcontentloaded", timeout=60000)
                page.wait_for_function("document.querySelector('.mds-main')?.children.length > 15", timeout=60000)
                if not args.cold:
                    page.wait_for_timeout(1400)
                result.update(page.evaluate("""() => {
                    const root = document.querySelector('.mds'), main = root.querySelector('.mds-main');
                    return {blocks: main.children.length, images: main.querySelectorAll('img').length,
                    height: root.scrollHeight, snap: getComputedStyle(root).scrollSnapType,
                    frozen: [...main.children].filter(n => n.style.contentVisibility === 'auto').length,
                    held: main.querySelectorAll('img.mds-hold').length};
                }"""))
                # Deterministic jump, not a physical touch fling. The cold variant skips warm-up.
                page.evaluate("""() => { const r=document.querySelector('.mds'), n=r.querySelector('.mds-num')?.closest('.mds-main > *') || r.querySelector('.mds-main').children[4]; r.scrollTop += n.getBoundingClientRect().top + 100; }""")
                page.wait_for_timeout(200)
                result["visibleHeld"] = page.evaluate("""() => [...document.querySelectorAll('img.mds-hold')].filter(i => {
                    const b=i.getBoundingClientRect(); return b.top<innerHeight && b.bottom>48 && b.left<innerWidth && b.right>0;
                }).length""")
                result["portraits"] = portrait_state(page)
                if touch and not args.baseline:
                    assert result["portraits"]["count"] > 0 and all(x == 1 for x in result["portraits"]["visibleOpacity"]), result["portraits"]
                    result["eventualPortraits"] = expect_eventual_portraits(page, result["portraits"]["count"])
                if lang in ("en", "ru"):
                    page.wait_for_timeout(1200)
                    page.screenshot(path=str(args.output / f"gallery-{lang}-{width}.png"))
                # Three distant positions of the same pinned scene: text and picture should follow
                # the actual position of the scroll container, not a previous step or hidden frame.
                checks = []
                for f in (.15, .50, .82):
                    page.evaluate("""f => { const r=document.querySelector('.mds'), n=r.querySelector('.mds-way');
                        const b=n.getBoundingClientRect(); r.scrollTop += b.top + f*(b.height-r.clientHeight); }""", f)
                    page.wait_for_timeout(300)
                    checks.append(page.evaluate("""() => { const r=document.querySelector('.mds'), n=r.querySelector('.mds-way'), b=n.getBoundingClientRect();
                        const p=Math.max(0,Math.min(1,-b.top/Math.max(1,b.height-r.clientHeight)));
                        const expected=Math.min(Number(n.dataset.steps)-1,Math.floor(p*(Number(n.dataset.steps)+.8)));
                        const visible=[...n.querySelectorAll('.mds-way-say > li.on')].map(x=>Number(x.dataset.step));
                        return {expected, active:Number(n.dataset.k), visible, y:r.scrollTop, progress:p}; }"""))
                result["steps"] = checks
                if lang in ("en", "ru"):
                    page.screenshot(path=str(args.output / f"scene-{lang}-{width}.png"))
                if not args.baseline:
                    assert not errors, errors
                    if touch:
                        assert result["frozen"] == result["held"] == result["visibleHeld"] == 0, result
                        assert result["snap"] == "none", result
                        assert all(abs(c["active"]-c["expected"]) <= 1 and c["visible"] == [c["active"]] for c in checks), checks
                    else:
                        assert result["snap"] == "none", result   # страница нигде не останавливает прокрутку, как apple.com
                result["passed"] = True
                print(lang, width, "PASS", result["frozen"], result["visibleHeld"], checks, flush=True)
            except Exception as e:
                result["passed"] = False
                result["failure"] = str(e)
                print(lang, width, "FAIL", str(e)[:300], flush=True)
            finally:
                rows.append(result)
                page.close()
    browser.close()
(args.output/"matrix.json").write_text(json.dumps(sanitize(rows), ensure_ascii=False, indent=2, allow_nan=False))
raise SystemExit(any(not r["passed"] for r in rows))

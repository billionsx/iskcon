"""Regression test for mobile presentation scrolling with actual built pages.
Usage: python tools/dhama/mobile-scroll-check.py http://127.0.0.1:PORT output
The preview should serve its usual public content and photos. Does not play audio/video.
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

p = argparse.ArgumentParser()
p.add_argument("origin")
p.add_argument("output", type=Path)
p.add_argument("--baseline", action="store_true", help="Record older behavior without failing assertions")
args = p.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
origin = args.origin.rstrip("/")
rows = []
with sync_playwright() as play:
    browser = play.webkit.launch()
    for lang in ("ru", "en", "hi", "bn"):
        for width, height in ((390, 844), (820, 1180), (1440, 900)):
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
                page.wait_for_timeout(1400)
                result.update(page.evaluate("""() => {
                    const root = document.querySelector('.mds'), main = root.querySelector('.mds-main');
                    return {blocks: main.children.length, images: main.querySelectorAll('img').length,
                    height: root.scrollHeight, snap: getComputedStyle(root).scrollSnapType,
                    frozen: [...main.children].filter(n => n.style.contentVisibility === 'auto').length,
                    held: main.querySelectorAll('img.mds-hold').length};
                }"""))
                # Jump past the long pinned sequence, just as a fast swipe or menu jump does.
                page.evaluate("""() => { const r=document.querySelector('.mds'), n=r.querySelector('.mds-num')?.closest('.mds-main > *') || r.querySelector('.mds-main').children[4]; r.scrollTop += n.getBoundingClientRect().top + 100; }""")
                page.wait_for_timeout(200)
                result["visibleHeld"] = page.evaluate("""() => [...document.querySelectorAll('img.mds-hold')].filter(i => {
                    const b=i.getBoundingClientRect(); return b.top<innerHeight && b.bottom>48 && b.left<innerWidth && b.right>0;
                }).length""")
                result["portraits"] = page.evaluate("""() => {
                    const imgs=[...document.querySelectorAll('.mds-num li:not(.next) img')];
                    return {count: imgs.length, loaded: imgs.filter(i=>i.complete&&i.naturalWidth>0).length,
                    visibleOpacity: imgs.map(i=>Number(getComputedStyle(i.closest('li')).opacity))};
                }""")
                if touch and not args.baseline:
                    assert result["portraits"]["count"] > 0 and all(x == 1 for x in result["portraits"]["visibleOpacity"]), result["portraits"]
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
                        assert result["snap"] != "none", result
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
(args.output/"matrix.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2))
raise SystemExit(any(not r["passed"] for r in rows))

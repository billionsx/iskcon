"""WebKit narrow/coarse-pointer wheel input and reverse; reduced-motion smoke.

Mobile WebKit does not expose wheel or touch-move automation in Playwright.
Use its desktop context at 390px with has_touch=True (pointer: coarse). This
tests browser-generated scroll input and the mobile CSS/JS branch; it is not
a physical finger fling or native iOS. Use a read-only preview or live proxy.
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

p=argparse.ArgumentParser()
p.add_argument("origin")
p.add_argument("output",type=Path)
p.add_argument("--mobile-reduced",action="store_true",help="Exact mobile viewport reduced-motion with deterministic scrolls (not gesture)")
args=p.parse_args()
args.output.mkdir(parents=True,exist_ok=True)
origin=args.origin.rstrip("/")
rows=[]
with sync_playwright() as play:
    browser=play.webkit.launch()
    for path,scene in (("/ru",".mds-way"),("/ru/goloka",".mds-pin.is-journey")):
        for reduced in (("reduce",) if args.mobile_reduced else ("no-preference","reduce")):
            page=browser.new_page(viewport={"width":390,"height":844},is_mobile=args.mobile_reduced,
                                  has_touch=True,reduced_motion=reduced)
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin+"/")
                       and r.request.method=="GET" and r.request.resource_type!="media" else r.abort())
            out={"path":path,"motion":reduced,"engine":"WebKit mobile context, deterministic reduced-motion scroll" if args.mobile_reduced else "WebKit narrow desktop context, coarse pointer, browser wheel","errors":errors}
            try:
                page.goto(origin+path,wait_until="domcontentloaded",timeout=60000)
                page.wait_for_function("document.querySelector('.mds-main')?.children.length>2",timeout=60000)
                page.wait_for_function("(s)=>!!document.querySelector(s)",arg=scene,timeout=60000)
                # No fixed warm-up: once the actual page mounts, send browser input.
                assert page.evaluate('matchMedia("(pointer: coarse)").matches'), "Expected coarse pointer"
                if not args.mobile_reduced:
                    page.mouse.move(195,550)
                def scroll_burst(direction):
                    if args.mobile_reduced:
                        page.evaluate("d=>document.querySelector('.mds').scrollBy(0,d*1240)",direction)
                    else:
                        page.mouse.wheel(0,direction*620)
                        page.mouse.wheel(0,direction*620)
                read="""()=>{const r=document.querySelector('.mds');return {y:r.scrollTop,
                    snap:getComputedStyle(r).scrollSnapType,held:r.querySelectorAll('img.mds-hold').length,
                    frozen:[...r.querySelector('.mds-main').children].filter(n=>n.style.contentVisibility==='auto').length,
                    calm:r.classList.contains('mds-calm'),width:r.scrollWidth}}"""
                def state():
                    return page.evaluate(read)
                at=state()
                # Browser-generated wheel input, not directly writing scrollTop.
                scroll_burst(1)
                page.wait_for_function("y=>document.querySelector('.mds').scrollTop>y+50",arg=at["y"],timeout=5000)
                first=state()
                # Establish a repeatable point in the long scene, then use actual browser input.
                page.evaluate("""([s,reduced])=>{const r=document.querySelector('.mds'),n=r.querySelector(s);
                    const b=n.getBoundingClientRect();r.scrollTop+=b.top+(reduced==='reduce'?30:Math.max(0,(b.height-r.clientHeight)*.30));}""", [scene,reduced])
                page.wait_for_timeout(300)
                start=state()
                scroll_burst(1)
                page.wait_for_function("y=>document.querySelector('.mds').scrollTop>y+50",arg=start["y"],timeout=5000)
                page.wait_for_timeout(750)
                forward=state()
                scroll_burst(-1)
                page.wait_for_function("y=>document.querySelector('.mds').scrollTop<y-50",arg=forward["y"],timeout=5000)
                page.wait_for_timeout(750)
                reverse=state()
                for x in (first,start,forward,reverse):
                    assert x["snap"]=="none" and x["held"]==x["frozen"]==0 and x["width"]<=390,x
                    assert x["calm"]==(reduced=="reduce"),x
                out.update({"initial":at,"first":first,"start":start,"forward":forward,"reverse":reverse})
                if reduced=="no-preference":
                    snap=page.evaluate("""s=>{const root=document.querySelector('.mds'),n=root.querySelector(s),b=n.getBoundingClientRect();
                        const p=Math.max(0,Math.min(1,-b.top/Math.max(1,b.height-root.clientHeight)));
                        const N=Number(n.dataset.steps);const k=Number(n.dataset.k);
                        const expected=Math.min(N-1,Math.floor(p*(N+.8)));
                        return {progress:p,active:k,expected,visible:[...n.querySelectorAll(s==='.mds-way'?'.mds-way-say > li.on':'.mds-step.on')].map(x=>Number(x.dataset.step))};}""",scene)
                    out["scene"]=snap
                    assert abs(snap["active"]-snap["expected"])<=1 and snap["visible"]==[snap["active"]],snap
                else:
                    # In reduced-motion mode these steps are a normal readable sequence.
                    calm=page.evaluate("""s=>{const n=document.querySelector(s),nodes=[...n.querySelectorAll(s==='.mds-way'?'.mds-way-say > li':'.mds-step')];
                        return {count:nodes.length,visible:nodes.filter(x=>getComputedStyle(x).visibility==='visible'&&Number(getComputedStyle(x).opacity)>0).length}}""",scene)
                    out["reducedSteps"]=calm
                    assert calm["count"]>1 and calm["count"]==calm["visible"],calm
                    if path=="/ru":
                        # A static vine must actually be painted, not reserve a blank screen.
                        page.wait_for_function("""()=>{const c=document.querySelector('.mds-way .mds-canvas-full canvas');
                            if(!c||!c.width||!c.height)return false;const g=c.getContext('2d');if(!g)return false;
                            const d=g.getImageData(0,0,c.width,c.height).data;let bright=0;
                            for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]>60&&d[i+3]>10)bright++;
                            return bright>c.width*c.height*.01;}""",timeout=7000)
                        out["staticVinePainted"]=True
                assert not errors,errors
                page.screenshot(path=str(args.output/(path.strip("/").replace("/","-")+"-"+reduced+".png")))
                out["passed"]=True
                print(path,reduced,"PASS",out,flush=True)
            except Exception as e:
                out["passed"]=False;out["failure"]=str(e);print(path,reduced,"FAIL",str(e)[:300],flush=True)
            finally:
                rows.append(out);page.close()
    browser.close()
(args.output/"gestures.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2))
raise SystemExit(any(not r["passed"] for r in rows))

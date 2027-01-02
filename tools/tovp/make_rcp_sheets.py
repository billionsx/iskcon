#!/usr/bin/env python3
"""Two review sheets: own rendered views in SVG, private source/model side-by-side PNG.
No source image is embedded in the repo SVG. The reviewer obtains references
from their source links; the optional local PNG is not a Git deliverable.
"""
import argparse,base64,html,io,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parents[2]
D=json.loads((ROOT/"docs/tovp-model/dimensions.json").read_text())
NAMES=[("Rear","PRear","wiki.jpg"),("Front","PFront","ilove.jpg"),("East","PSE","surfaces17.jpg"),("West","PWest","river.jpg"),("Top","S2025","wayback-current.png")]
def own_rgb(path,w,h):
    a=Image.open(path).convert("RGBA");a.thumbnail((w,h),Image.Resampling.LANCZOS)
    im=Image.new("RGBA",a.size,"#282D34");im.alpha_composite(a)
    return im.convert("RGB")
def line(x,y,t,size=20,fill="#e7eaf0"):
    return f'<text x="{x}" y="{y}" font-family="sans-serif" font-size="{size}" fill="{fill}">{html.escape(t)}</text>'
def main():
    a=argparse.ArgumentParser();a.add_argument("--renders",required=True);a.add_argument("--check",required=True);a.add_argument("--out",required=True);a.add_argument("--photos");opt=a.parse_args()
    r=Path(opt.renders);q=json.loads(Path(opt.check).read_text());o=Path(opt.out);o.mkdir(parents=True,exist_ok=True)
    svg=['<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1480" height="1300" viewBox="0 0 1480 1300"><rect width="1480" height="1300" fill="#14171A"/>',
          line(38,49,"TOVP · Revised RCP volume",32),line(38,81,"Preliminary geometry · no finishing, no survey accuracy, west mirrored",20)]
    for i,(name,source,local) in enumerate(NAMES):
        x=38+(i%2)*725;y=125+(i//2)*365;rr=q["views"][i]
        im=own_rgb(r/(name+".png"),690,290);b=io.BytesIO();im.save(b,format="PNG",optimize=True)
        uri=base64.b64encode(b.getvalue()).decode()
        gate=rr["transitionGatePct"]
        status="top diagnostic" if gate is None else (f"gate {gate}%: "+("PASS" if rr["transitionPass"] else "FAIL"))
        svg.extend([line(x,y,f"{name}  |  max {rr['maxPct']}%  ·  {status}",23),
                    f'<image x="{x}" y="{y+17}" width="{im.width}" height="{im.height}" href="data:image/png;base64,{uri}"/>',
                    line(x,y+322,f"Reference {source} · source link →",15)])
        url=D["sources"][source]["url"] if "url" in D["sources"][source] else D["sources"][source]["image"]
        svg.append(f'<a xlink:href="{html.escape(url,quote=True)}"><rect x="{x}" y="{y+307}" width="260" height="23" fill="transparent"/></a>')
    # Small schematic plan guides (no source image, diagram of registry).
    ox,oy,sc=1125,1050,3.1
    dims={a["id"]:a["m"] for a in D["dimensions"]}
    cx=dims["rcp.centerToWing"];inner=dims["rcp.innerTowerOffset"];outer=dims["rcp.wingTowerOffset"];mh=inner+dims["rcp.innerTowerWall"]/2;wh=dims["rcp.wingWallWidth"]/2
    def rec(x0,x1,y0,y1,fill,stroke="#a0aab8",dash=""):
        return f'<rect x="{ox+x0*sc:.2f}" y="{oy-y1*sc:.2f}" width="{(x1-x0)*sc:.2f}" height="{(y1-y0)*sc:.2f}" fill="{fill}" stroke="{stroke}" stroke-width="1.2" {dash}/>'
    svg.append(line(780,855,"Plan guides · not surveyed footprint",22))
    svg.append(rec(-mh,mh,-mh,mh,"#374151"))
    for xc in (-cx,cx):svg.append(rec(xc-wh,xc+wh,-wh,wh,"#374151"))
    for xc,yc,s in [(x,y,dims["rcp.innerTowerWall"]) for x in (-inner,inner) for y in (-inner,inner)]+[(x,y,dims["rcp.wingTowerWall"]) for x in (-cx-outer,cx+outer) for y in (-outer,outer)]:
        svg.append(rec(xc-s/2,xc+s/2,yc-s/2,yc+s/2,"#9ca3af"))
    for xc,dia in [(0,dims["main.diameter"]),(-cx,dims["west.diameter"]),(cx,dims["east.diameter"])]:svg.append(f'<circle cx="{ox+xc*sc:.2f}" cy="{oy}" r="{dia/2*sc:.2f}" fill="#64748b" stroke="#fff"/>')
    pp=dims["rcp.frontPorticoProjection"];py=-mh-pp
    # Projection line only: width unconfirmed. Platform dimension guide separately,
    # no assertion of footprint or actual location.
    svg.append(f'<path d="M{ox-24} {oy-py*sc}h48" stroke="#fbbf24" stroke-width="2" stroke-dasharray="6 4"/>')
    svg.append(line(780,1230,"South projection +9m; stair platform 55×38m (position/height unresolved)",15))
    svg.append('</svg>');(o/"rough-five-views.svg").write_text("".join(svg))
    if opt.photos:
        font=ImageFont.truetype("DejaVuSans.ttf",24);small=ImageFont.truetype("DejaVuSans.ttf",17)
        sheet=Image.new("RGB",(1500,1890),"#15191F");d=ImageDraw.Draw(sheet)
        d.text((26,20),"TOVP · reference photo beside own preliminary geometry",font=font,fill="white")
        d.text((26,55),"Private comparison; source photographs not included in Git",font=small,fill="#d7dde9")
        for i,(name,source,local) in enumerate(NAMES):
            rr=q["views"][i];y=92+i*350
            d.text((26,y),f"{name} · {source} · RMS {rr['rmsPct']}% / max {rr['maxPct']}%",font=font,fill="white")
            for j,im in enumerate((Image.open(Path(opt.photos)/local).convert("RGB"),own_rgb(r/(name+".png"),690,285))):
                im.thumbnail((710,285),Image.Resampling.LANCZOS);x=26+j*735+(710-im.width)//2;sheet.paste(im,(x,y+35+(285-im.height)//2))
            d.text((42,y+325),"REFERENCE (private)",font=small,fill="#d7dde9");d.text((776,y+325),"OWN RCP MODEL",font=small,fill="#d7dde9")
        sheet.save(o/"rough-compare-private.png")
if __name__=="__main__":main()

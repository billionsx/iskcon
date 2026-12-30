# надписи, подписи мест, счётчик и титры поверх кадра (uint8, только нужные области)
import math,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from functools import lru_cache
W,H=1920,1080
FD='/usr/share/fonts/opentype/inter/InterDisplay-%s.otf';FT='/usr/share/fonts/opentype/inter/Inter-%s.otf'
@lru_cache(None)
def fnt(p,s): return ImageFont.truetype(p,s)
def wrap(d,t,f,w):
    out=[];cur=''
    for x in t.split(' '):
        c=(cur+' '+x).strip()
        if d.textlength(c,font=f)>w and cur: out.append(cur);cur=x
        else: cur=c
    out.append(cur)
    if len(out)>1 and d.textlength(out[-1],font=f)<w*.22 and len(out[-2].split(' '))>3:
        q=out[-2].split(' ');out[-1]=q.pop()+' '+out[-1];out[-2]=' '.join(q)
    for i in range(len(out)-1):
        q=out[i].split(' ')
        while len(q)>1 and len(q[-1].strip('«“('))<=2: out[i+1]=q.pop()+' '+out[i+1]
        out[i]=' '.join(q)
    return out
def e(x): x=min(1,max(0,x));return 1-(1-x)**3
class Lay:
    """картинка с прозрачностью: область, цвет*альфа, альфа"""
    def __init__(s,im,pad=26):
        b=im.getbbox() or (0,0,2,2);b=(max(0,b[0]-pad),max(0,b[1]-pad),min(im.width,b[2]+pad),min(im.height,b[3]+pad));a=np.asarray(im.crop(b));s.bb=im.getbbox();s.x,s.y=b[0],b[1]
        A=a[...,3:].astype('f4')/255;s.c=(a[...,:3]*A+.5).astype('u1');s.a=np.repeat(a[...,3:],3,2)
def put(fr,l,al=1.,dx=0,dy=0,blur=0):
    if al<=.003: return
    c,a=l.c,l.a
    if blur>.3: c=cv2.GaussianBlur(c,(0,0),blur);a=cv2.GaussianBlur(a,(0,0),blur)
    x,y=l.x+int(round(dx)),l.y+int(round(dy));h,w=c.shape[:2];x0,y0=max(0,x),max(0,y);x1,y1=min(W,x+w),min(H,y+h)
    if x1<=x0 or y1<=y0: return
    c=c[y0-y:y1-y,x0-x:x1-x];a=a[y0-y:y1-y,x0-x:x1-x];r=fr[y0:y1,x0:x1]
    m=cv2.convertScaleAbs(a,alpha=-al,beta=255);r[:]=cv2.add(cv2.multiply(r,m,scale=1/255.),c if al>=.999 else cv2.convertScaleAbs(c,alpha=al))
def dim(fr,g,k):
    """кадр темнеет по маске g (uint8, 3 канала) с силой k"""
    y0,y1,x0,x1,m=g;r=fr[y0:y1,x0:x1];r[:]=cv2.multiply(r,cv2.convertScaleAbs(m,alpha=-k,beta=255),scale=1/255.)
class Overlay:
    def __init__(s,T,CR=None,LAB=None,shots=()):
        s.T=T;s.CR=CR or {};s.LAB=LAB or {};s.sh={q['id']:q for q in shots};s._c={};s._g={};s._l={};s._n={};s._k={};s.by={}
        for i,t in enumerate(T): s.by.setdefault(t[0],[]).append(i)
    def card(s,i,lang):
        if (i,lang) in s._c: return s._c[i,lang]
        _,t0,t1,x,y,al,w,tx=s.T[i];tx=tx[lang];im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);k=tx[0];q=tx[1];a=tx[2] if len(tx)>2 else ''
        if al=='t':
            d.text((x,y),k,font=fnt(FT%'Medium',34),fill=(255,250,242,235),anchor='mm');sz=132
            while d.textlength(q,font=fnt(FD%'SemiBold',sz))>1640: sz-=4
            d.text((x,y+115),q,font=fnt(FD%'SemiBold',sz),fill=(255,252,246,255),anchor='mm');r=(Lay(im),None,al)
        else:
            dark=al in('d','p');c=(32,27,22) if dark else (255,252,246);n=len(q);sz=62 if n<62 else 54 if n<105 else 48;f=fnt(FD%'SemiBold',sz);yy=y
            if k: d.text((x,yy),k,font=fnt(FT%('SemiBold' if q else 'Medium'),30),fill=c+(225,),anchor='la');yy+=56
            if q:
                for l in wrap(d,q,f,w): d.text((x,yy),l,font=f,fill=c+(255,),anchor='la');yy+=int(sz*1.24)
            if a:
                for l in wrap(d,a,fnt(FT%'Medium',30),w): d.text((x,yy+18),l,font=fnt(FT%'Medium',30),fill=c+(225,),anchor='la');yy+=42
            l=Lay(im);r=(l,None if al=='d' else l.bb,al)
        s._c[i,lang]=r;return r
    def grad(s,i,lang):
        if (i,lang) in s._g: return s._g[i,lang]
        _,b,al=s.card(i,lang)
        if b is None: g=None
        else:
            x0,y0,x1,y1=b;yy=np.mgrid[0:H//4,0:W//4][0]*4.
            g=1-(yy-y1*.45)/(y1*.55+230) if (y0+y1)/2<560 else (yy-(y0-260))/(H-y0+60)*1.25
            if x0>900: xx=np.mgrid[0:H//4,0:W//4][1]*4.;g=(xx-(x0-420))/520
            g=np.clip(g,0,1);g=(g*g*(3-2*g)*255).astype('f4');g=np.clip(cv2.resize(g,(W,H),interpolation=cv2.INTER_CUBIC)+np.random.default_rng(1).random((H,W),'f4')-.5,0,255).astype('u1');r=np.nonzero(g.max(1)>1)[0];c=np.nonzero(g.max(0)>1)[0];y0,y1,x0,x1=r[0],r[-1]+1,c[0],c[-1]+1;g=(y0,y1,x0,x1,np.repeat(g[y0:y1,x0:x1,None],3,2))
        s._g[i,lang]=g;return g
    def label(s,k,lang):
        if (k,lang) not in s._l:
            f=fnt(FT%'SemiBold',32);tx=s.LAB[lang][k];w=int(ImageDraw.Draw(Image.new('L',(9,9))).textlength(tx,font=f))+110;im=Image.new('RGBA',(w,90),(0,0,0,0));d=ImageDraw.Draw(im);d.ellipse((30-5.5,45-5.5,30+5.5,45+5.5),fill=(255,252,246,255));d.text((52,45),tx,font=f,fill=(255,252,246,255),anchor='lm')
            sh=Image.new('RGBA',im.size,(0,0,0,0));sh.putalpha(im.split()[3].filter(ImageFilter.GaussianBlur(7)).point(lambda v:min(255,int(v*1.5))));sh.alpha_composite(im);s._l[k,lang]=(Lay(sh,0),w)
        return s._l[k,lang]
    def counter(s,big,small,side='r'):
        if (big,small,side) not in s._n:
            if len(s._n)>40: s._n.clear()
            im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);f1=fnt(FD%'SemiBold',92);f2=fnt(FD%'Medium',46)
            if side=='r': x=W-110;d.text((x,H-92),big,font=f1,fill=(255,252,246,255),anchor='rs');d.text((x-d.textlength(big,font=f1)-20,H-92),small,font=f2,fill=(255,252,246,225),anchor='rs')
            else: d.text((110,H-92),big,font=f1,fill=(255,252,246,255),anchor='ls');d.text((110+d.textlength(big,font=f1)+22,H-92),small,font=f2,fill=(255,252,246,225),anchor='ls')
            b=im.getbbox();b=(max(0,b[0]-60),max(0,b[1]-60),min(W,b[2]+60),min(H,b[3]+60));im=im.crop(b);sh=Image.new('RGBA',im.size,(6,12,26,0));sh.putalpha(im.split()[3].filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(16)).point(lambda v:min(235,int(v*1.6))));sh.alpha_composite(im);l=Lay(sh,0);l.x+=b[0];l.y+=b[1];s._n[big,small,side]=l
        return s._n[big,small,side]
    def credit(s,i,lang):
        if (i,lang) not in s._k:
            h,ls=s.CR[lang][i];im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);f=fnt(FD%'SemiBold',76 if i else 104);g=fnt(FT%'Medium',30);rows=[]
            for l in ls: rows+=wrap(d,l,g,1500)
            y=(H-110-len(rows)*50)//2-30;d.text((W/2,y),h,font=f,fill=(255,252,246,255),anchor='ma');y+=140 if i else 170
            for r in rows: d.text((W/2,y),r,font=g,fill=(255,250,242,235),anchor='ma');y+=50
            s._k[i,lang]=Lay(im)
        return s._k[i,lang]
    def draw(s,fr,sid,t,lang,places=None):
        """fr uint8 (меняется на месте), t секунды внутри кадра"""
        q=s.sh.get(sid,{});D=q.get('dur',10)
        if q.get('credits'):
            st=q['credits'] if q['credits'] is not True else 6.2
            for i in range(len(s.CR[lang])):
                t0=.8+i*st;t1=t0+st-.5;u=t-t0
                if 0<u<t1-t0: al=min(e(u/.9),e((t1-t)/.7));fr[:]=cv2.convertScaleAbs(fr,alpha=1-.35*al);put(fr,s.credit(i,lang),al,0,14*(1-e(u/1.2)),5*(1-e(u/.9)))
        if q.get('counter'):
            c=q['counter'];r=c[lang](min(max(t,0),D));side=c.get('side','r')
            if r: put(fr,s.counter(str(r[0]),r[1] if len(r)>1 else '',side),min(e((t-c.get('t0',.4))/.8),e((c.get('t1',D+.6)-t)/.6)))
        for k,(x,y,v) in (places or {}).items():
            if not v or k not in s.LAB.get(lang,{}): continue
            t0,t1=q.get('lab',{}).get(k,(.6,D+.4)) if isinstance(q.get('lab',{}),dict) else (.6,D+.4)
            m=min(1,e((t-t0)/.8),e((t1-t)/.5),(x-40)/120,(W-240-x)/120,(y-60)/60,(H-40-y)/60)
            if m<=0: continue
            l,w=s.label(k,lang);dy=q.get('labdy',{}).get(k,0);put(fr,l,m,x-30,y-45+dy)
        for i in s.by.get(sid,()):
            _,t0,t1,x,y,al,w,tx=s.T[i]
            if not t0<t<t1: continue
            u=t-t0;a=min(e(u/.9),e((t1-t)/.7));l,b,_=s.card(i,lang);g=s.grad(i,lang)
            if g is not None:
                if al=='p': y0,y1,x0,x1,m=g;r=fr[y0:y1,x0:x1];k=.42*a;r[:]=cv2.add(cv2.multiply(r,cv2.convertScaleAbs(m,alpha=-k,beta=255),scale=1/255.),cv2.multiply(m,(236*k/255,224*k/255,200*k/255,0)))
                else: dim(fr,g,.46*a)
            put(fr,l,a,0,(22 if al!='t' else 0)*(1-e(u/1.3)),7*(1-e(u/1.0)))
        return fr

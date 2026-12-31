import sys,json,os,subprocess,math,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from texts import *
from functools import lru_cache
sys.argv=sys.argv
OUT='/home/user/film/out/';W,H=1920,1080;XF=24
DUR={'01':17,'02':12,'03':20,'04':9,'05':15,'06':12,'07':30,'08':16,'09':18,'10':14,'11':16,'12':17,'13':17,'14':10,'15':10,'16':11,'17':13,'18':15,'19':12,'20':16,'21':14,'22':9,'23':24,'24':18,'25':26}
ORD=sorted(DUR);START={};a=0
for k in ORD: START[k]=a;a+=DUR[k]
TOTAL=a+1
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
    # не оставлять одно короткое слово и короткие предлоги в конце строки
    if len(out)>1 and d.textlength(out[-1],font=f)<w*.22 and len(out[-2].split(' '))>3:
        q=out[-2].split(' ');out[-1]=q.pop()+' '+out[-1];out[-2]=' '.join(q)
    for i in range(len(out)-1):
        q=out[i].split(' ')
        while len(q)>1 and len(q[-1].strip('«“'))<=2: out[i+1]=q.pop()+' '+out[i+1]
        out[i]=' '.join(q)
    return out
@lru_cache(None)
def card(i,lang):
    s,t0,t1,x,y,al,w,tx=T[i];tx=tx[lang];im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);k=tx[0];q=tx[1];a=tx[2] if len(tx)>2 else ''
    if al=='t':
        d.text((x,y),k,font=fnt(FT%'Medium',34),fill=(255,250,242,235),anchor='mm');f=fnt(FD%'SemiBold',132 if lang=='ru' else 124)
        d.text((x,y+115),q,font=f,fill=(255,252,246,255),anchor='mm');return im,None
    dark=al=='d';c=(32,27,22) if dark or al=='p' else (255,252,246);n=len(q);sz=62 if n<62 else 54 if n<105 else 48
    f=fnt(FD%'SemiBold',sz);yy=y
    if k: d.text((x,yy),k,font=fnt(FT%('SemiBold' if q else 'Medium'),30),fill=c+(225,),anchor='la');yy+=56
    if q:
        for l in wrap(d,q,f,w): d.text((x,yy),l,font=f,fill=c+(255,),anchor='la');yy+=int(sz*1.24)
    if a: d.text((x,yy+18),a,font=fnt(FT%'Medium',30),fill=c+(225,),anchor='la');yy+=60
    bb=im.getbbox();return im,(None if dark else (bb,al))
_g={}
def grad(i,lang):
    if (i,lang) in _g: return _g[i,lang]
    b=card(i,lang)[1]
    if b is None: g=None
    else:
        (x0,y0,x1,y1),al=b;yy=np.mgrid[0:H//4,0:W//4][0]*4.
        g=1-(yy-y1*.45)/(y1*.55+230) if (y0+y1)/2<560 else (yy-(y0-260))/(H-y0+60)*1.25
        if x0>900: # надпись справа: свет гаснет к правому краю
            xx=np.mgrid[0:H//4,0:W//4][1]*4.;g=(xx-(x0-420))/520
        g=np.clip(g,0,1);g=g*g*(3-2*g);g=np.asarray(Image.fromarray((g*255).astype('u1')).resize((W,H),Image.BICUBIC)).astype('f4')/255;g=(g[...,None],1 if al=='p' else 0)
    _g[i,lang]=g;return g
def e(x): x=min(1,max(0,x));return 1-(1-x)**3
def put(f,im,al,dy=0,blur=0,box=None):
    if al<=0: return
    b=box or im.getbbox()
    if not b: return
    p=int(blur*3+2);b=(max(0,b[0]-p),max(0,b[1]-p),min(W,b[2]+p),min(H,b[3]+p));c=im.crop(b)
    if blur>.3: c=Image.merge('RGBA',[*c.split()[:3],c.split()[3].filter(ImageFilter.GaussianBlur(blur))])
    a=np.asarray(c).astype('f4');y=b[1]+int(round(dy));h=min(H,y+a.shape[0])-y;s=f[y:y+h,b[0]:b[2]];q=a[:h,:,3:]/255*al;s[:]=s*(1-q)+a[:h,:,:3]*q
def flat(im): # цвет под прозрачностью, чтобы размытие не темнело
    a=np.asarray(im).copy();return im
import film_days as FDY
@lru_cache(None)
def daycard(n,lang,mon):
    im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);w='День' if lang=='ru' else 'Day';f1=fnt(FD%'SemiBold',92);x=W-110;d.text((x,H-92),str(n),font=f1,fill=(255,252,246,255),anchor='rs');L=d.textlength(str(n),font=f1);d.text((x-L-20,H-92),w,font=fnt(FD%'Medium',46),fill=(255,252,246,225),anchor='rs')
    sh=Image.new('RGBA',(W,H),(6,12,26,0));sh.putalpha(im.split()[3].filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(16)).point(lambda v:min(235,int(v*1.6))));sh.alpha_composite(im);return sh
_dg=None
@lru_cache(None)
def lab(k,lang):
    im=Image.new('RGBA',(500,90),(0,0,0,0));d=ImageDraw.Draw(im);d.text((52,45),LAB[lang][k],font=fnt(FT%'SemiBold',32),fill=(255,252,246,255),anchor='lm');sh=Image.new('RGBA',im.size,(0,0,0,0));sh.putalpha(im.split()[3].filter(ImageFilter.GaussianBlur(7)).point(lambda v:min(255,int(v*1.5))));sh.alpha_composite(im);return sh
PLC={}
WIN=dict(cal=(0,3),col=(5.2,7.3),coc=(7.9,11),suez=(20.0,21.3),port=(21.2,23),gib=(26.6,29.2),bos=(35,40))
def places(sh):
    if sh not in PLC: p=OUT+sh+'.json';PLC[sh]=json.load(open(p)) if os.path.exists(p) else {}
    return PLC[sh]
@lru_cache(None)
def credit(i,lang):
    h,ls=CR[lang][i];im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);f=fnt(FD%'SemiBold',76 if i else 104);g=fnt(FT%'Medium',30);rows=[]
    for l in ls: rows+=wrap(d,l,g,1500)
    tot=110+len(rows)*50;y=(H-tot)//2-30
    d.text((W/2,y),h,font=f,fill=(255,252,246,255),anchor='ma');y+=140 if i else 170
    for r in rows: d.text((W/2,y),r,font=g,fill=(255,250,242,235),anchor='ma');y+=50
    return im
def overlay(fr,sh,t,lang,wt=1.):
    """fr float32 HxWx3; t время внутри кадра"""
    if sh=='25':
        for i in range(5):
            t0=.8+i*4.95;t1=t0+4.6;u=t-t0
            if 0<u<t1-t0+.0: al=min(e(u/.9),e((t1-t)/.7));fr*=1-.35*al;put(fr,credit(i,lang),al,14*(1-e(u/1.2)),5*(1-e(u/.9)))
        return
    if sh in FDY.F:
        day=FDY.F[sh](min(max(t,0),DUR[sh]));day=min(day,29.9) if sh=='20' and t<15.3 else day;n=int(math.floor(day+1e-6));put(fr,daycard(n,lang,0),min(1,e((t-.4)/.8),e((DUR[sh]+.6-t)/.6)))
    pl=places(sh).get(str(int(round(t*24))))
    if pl:
        for k,(x,y,v) in pl.items():
            if sh!='13' and k not in FDY.SHOW.get(sh,()): continue
            if k in WIN and sh!='13':
                q=FDY.F[sh](min(max(t,0),DUR[sh]));wd=e(1-max(0,WIN[k][0]-q,q-WIN[k][1])/.45)
                if wd<=0: continue
            else: wd=1
            if v and 40<x<W-240 and 60<y<H-40:
                m=wd*min(1,(x-40)/120,(W-240-x)/120,(y-60)/60,(H-40-y)/60)
                if sh=='13': m*=e((t-{'bom':.8,'cal':9.2,'may':11.6}[k])/.8)
                m*=min(1,e((DUR[sh]+.4-t)/.5))
                yy=y-(22 if k=='may' else -22 if k=='cal' and sh=='13' else 0);im=lab(k,lang);a=np.asarray(im).astype('f4');X,Y=int(x),int(yy)-45
                if Y<0 or Y+90>H or X+500>W: continue
                s=fr[Y:Y+90,X:X+500];q=a[...,3:]/255*m;s[:]=s*(1-q)+a[...,:3]*q
                yy2,xx2=np.mgrid[-9:10,-9:10];r=np.hypot(yy2,xx2);X,Y=int(x),int(y);z=fr[Y-9:Y+10,X-9:X+10]
                if z.shape[:2]==(19,19): q=(np.clip(5.5-r,0,1)*m)[...,None];z[:]=z*(1-q)+np.array([255,252,246])*q
    for i,(s,t0,t1,x,y,al,w,tx) in enumerate(T):
        if s!=sh or not t0<t<t1: continue
        u=t-t0;a=min(e(u/.9),e((t1-t)/.7));im,b=card(i,lang);g=grad(i,lang)
        if g is not None:
            if g[1]: fr[:]=fr+(np.array([236,224,200],'f4')-fr)*(g[0]*.42*a)
            else: fr*=1-g[0]*.46*a
        put(fr,im,a,(22 if al!='t' else 0)*(1-e(u/1.3)),7*(1-e(u/1.0)))
class Rd:
    def __init__(s,k): s.k=k;s.p=subprocess.Popen(['ffmpeg','-loglevel','error','-i',OUT+k+'.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE,bufsize=W*H*3)
    def get(s):
        b=s.p.stdout.read(W*H*3)
        if len(b)<W*H*3: return s.last.copy()
        s.last=np.frombuffer(b,'u1').reshape(H,W,3).astype('f4');return s.last.copy()
    def end(s): s.p.stdout.close();s.p.kill();s.p.wait()
def main(langs,seg):
    # сегмент = кадр k целиком вместе с переходом из предыдущего
    k=seg;i=ORD.index(k);N=DUR[k]*24+(24 if i==len(ORD)-1 else 0);r=Rd(k);pr=None
    if i>0:
        pr=Rd(ORD[i-1]);
        for _ in range(DUR[ORD[i-1]]*24): pr.p.stdout.read(W*H*3)
        pr.last=np.zeros((H,W,3),'f4')
    enc={l:subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-c:v','libx264','-preset','veryfast','-crf','14','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','48',OUT+f'seg_{l}_{k}.mp4'],stdin=subprocess.PIPE) for l in langs}
    for n in range(N):
        f=r.get();p=pr.get() if pr and n<XF else None
        for l in langs:
            a=f.copy();overlay(a,k,n/24,l)
            if p is not None:
                q=p.copy();overlay(q,ORD[i-1],DUR[ORD[i-1]]+n/24,l);x=(n+.5)/XF;x=x*x*(3-2*x);a=q*(1-x)+a*x
            if i==0: a*=min(1,n/60)
            if i==len(ORD)-1: a*=min(1,max(0,(N-n)/40))
            enc[l].stdin.write(np.clip(a+.5,0,255).astype('u1').tobytes())
    for v in enc.values(): v.stdin.close();v.wait()
    r.end();pr and pr.end();print(k,'ok',flush=True)
if __name__=='__main__':
    if sys.argv[1]=='still': # проверка надписей на неподвижных кадрах
        l=sys.argv[2];fs=[]
        for i,c in enumerate(T):
            if len(sys.argv)>3 and c[0] not in sys.argv[3:]: continue
            t=(c[1]+c[2])/2;p=f'/tmp/st_{c[0]}_{50}.jpg'
            fr=np.asarray(Image.open(p).convert('RGB')).astype('f4').copy();overlay(fr,c[0],t,l);q=f'/tmp/ov_{l}_{i}.jpg';Image.fromarray(np.clip(fr,0,255).astype('u1')).save(q,quality=92);fs.append(q)
        w=640;S=Image.new('RGB',(w*3,360*((len(fs)+2)//3)))
        for i,q in enumerate(fs): S.paste(Image.open(q).resize((w,360),Image.LANCZOS),(i%3*w,i//3*360))
        S.save(f'/tmp/ov_{l}.jpg',quality=92)
    else:
        for k in sys.argv[1:]: main(('ru','en'),k)

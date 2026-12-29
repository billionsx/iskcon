"""Карточки личностей: фигура чёткая, как на снимке, лепестки перед ней тоже, а фон того же снимка мягко уходит из резкости.
Лики и формы не меняются. Снимки и силуэты берутся из ветки dhama-cut (dhama-cut.yml, модель birefnet-general).
Запуск: python3 who.py <папка со снимками и силуэтами> [ключи снимков…]"""
import sys, os, glob
import numpy as np
from scipy import ndimage as nd
from PIL import Image
D = sys.argv[1]
def cut(k):
    j=glob.glob(f'{D}/{k}*.jpg')[0]; m=glob.glob(f'{D}/{k}*.png')[0]; im=Image.open(j).convert('RGB'); a=np.array(Image.open(m).convert('L').resize(im.size,Image.LANCZOS)).astype(float)
    lab,n=nd.label(a>90); 
    if n>1:
        z=nd.sum(a>90,lab,range(1,n+1)); keep=lab==1+int(np.argmax(z)); keep=nd.binary_dilation(keep,iterations=6); a*=keep
    return im,a
# ключ снимка: центр головы, верх головы, линия низа (доли листа в 333 точки), высота тела на карточке; None — фигура целиком
C={'ed05a':(140,0,266,296),'a482d':(113,82,258,250),'6e340':(101,0,236,296),'e0027':(90,0,212,296),'49946':(134,0,240,300),'598c0':(115,0,258,296),'3a652':(193,84,290,250),'6fdb8':(136,0,222,262),'c2bcb':(103,0,236,296),'d9414':(117,0,228,300),'a913c':(134,0,246,296),'35b51':(106,0,250,296),'55109':(103,0,222,296),'65b62':(76,122,250,296),'707d9':(92,114,276,296),'3abee':None,'427ae':None,'e0d78':None}
NAME={'ed05a':'raghunatha-dasa','a482d':'madhavendra','6e340':'svarupa','e0027':'ramananda','49946':'jahnava','598c0':'bhugarbha','3a652':'narahari','6fdb8':'prabodhananda','3abee':'nrisimhananda','427ae':'shivananda','c2bcb':'baladeva','d9414':'yamuna','a913c':'sacinandana','35b51':'bhakti-tirtha','55109':'dhanurdhara','65b62':'harikesha','e0d78':'kadamba-kanana','707d9':'indradyumna'}
O=os.path.join(os.path.dirname(__file__), '../../apps/web/public/who/'); W,H=744,784
os.makedirs(O,exist_ok=True); sheet=Image.new('RGB',(6*380,3*400)); ss=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
only=sys.argv[2:]
for i,(k,c) in enumerate(C.items()):
    if only and k not in only: continue
    im,a=cut(k); y,x=np.where(a>90); x0,y0,x1,y1=x.min(),y.min(),x.max(),y.max(); q=1.38/min(454/(x1-x0),454/(y1-y0),1)
    if k in('65b62','707d9'):
        cx,ty=x0+c[0]*q,y0+c[1]*q; hw=(21 if k=='65b62' else 25)*q; yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]
        ell=((xx-cx)/hw)**2+((yy-(ty+hw*1.05))/(hw*1.05))**2<=1.0; a=np.where((yy<ty+hw*1.05)&~ell,0,a); a=np.where((yy<ty+hw*2.1)&(yy>=ty+hw*1.05)&(np.abs(xx-cx)>hw*1.12),0,a)
    if c:
        body=c[3]*.92; cx=x0+c[0]*q; ty=y0+c[1]*q; cy=y0+c[2]*q; f=body*2/(cy-ty); top=ty-(H-2*body-46)/f
        if k=='3a652': cx=(x0+x1)/2+10; top=y0-54/f
        if k=='a482d': top=y0-50/f
    else:
        f=max(min(600/(x1-x0),600/(y1-y0)),W/im.width); cx=(x0+x1)/2; ty=y0; top=(y0+y1)/2-H/f/2-(-10)/f
    L=min(max(cx-W/2/f,0),im.width-W/f); T=min(max(top,0),im.height-H/f); bx=(L,T,L+W/f,T+H/f)
    s=np.array(im.transform((W,H),Image.EXTENT,bx,Image.BICUBIC)).astype(float); m=np.array(Image.fromarray(a.astype('uint8')).transform((W,H),Image.EXTENT,bx,Image.BICUBIC)).astype(float)/255; hard=np.clip((m-.12)/.7,0,1)
    out=1-nd.binary_dilation(m>.15,iterations=6).astype(float); G=lambda z,r:nd.gaussian_filter(z,r)
    blur=np.stack([G(s[...,j]*out,34)/np.maximum(G(out,34),1e-3) for j in range(3)],-1); far=G(out,34); wide=np.stack([G(s[...,j]*out,90)/np.maximum(G(out,90),1e-3) for j in range(3)],-1); t=ss(far/.25)[...,None]; blur=blur*t+wide*(1-t)
    yy,xx=np.mgrid[0:H,0:W]; chin=(ty-T)*f+(.42*(c[3]*.92*2) if c else 9e9)*.9
    dist=nd.distance_transform_edt(m<.3); near=(1-ss((dist-26)/95))*ss((yy-chin)/110)          # лепестки перед фигурой и вокруг неё остаются как на снимке
    r=np.hypot((xx-W/2)/(W*.74),(yy-H*.42)/(H*.74)); shade=(.80-.42*ss(r))[...,None]
    bg=blur*shade; low=(1-.5*ss((dist-10)/120))[...,None]
    o=bg*(1-near[...,None])+s*low*near[...,None]; o=o*(1-hard[...,None])+s*hard[...,None]
    im2=Image.fromarray(np.clip(o,0,255).astype('uint8')); im2.save(O+NAME[k]+'.webp',quality=84,method=6); sheet.paste(im2.resize((372,392),Image.LANCZOS),(i%6*380,i//6*400)); print(NAME[k],round(f,2),os.path.getsize(O+NAME[k]+'.webp')//1024)
sheet.save('who.jpg',quality=90)

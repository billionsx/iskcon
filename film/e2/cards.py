# подлинные фотографии берега, поставленные у настоящей (расчётной) воды
from sea import *
import cv2
A='/home/user/film/a/'
def sky_ridge():
    im=cv2.imread('/home/user/film/photo/manhattan64b.jpg');h,w=im.shape[:2]
    # синеву старой плёнки приводим к нейтральному
    f=(im[...,::-1]/255.)**2.2;f=f*np.array([1.18,1.10,.66]);f=np.clip(f,0,1);y=(f@np.array([.2126,.7152,.0722]))[...,None];f=y+(f-y)*.42
    poly=np.array([(0,460),(40,440),(60,372),(105,372),(108,425),(145,375),(158,250),(178,212),(198,250),(205,372),(232,372),(235,425),(250,320),(264,308),(282,322),(290,410),(320,425),(335,385),(382,384),(385,410),(430,410),(430,388),(465,358),(485,385),(498,375),(498,300),(512,265),(533,262),(533,228),(537,228),(540,260),(570,256),(588,300),(590,385),(600,388),(600,252),(650,247),(667,250),(668,310),(690,345),(700,348),(725,340),(724,290),(740,245),(765,300),(766,340),(794,342),(800,380),(803,308),(820,302),(835,310),(838,352),(865,348),(876,370),(878,290),(890,284),(910,295),(912,350),(935,400),(935,342),(970,340),(972,390),(985,365),(1015,350),(1062,360),(1072,410),(1085,420),(1088,360),(1112,345),(1140,362),(1144,392),(1172,402),(1215,400),(1245,415),(1275,432),(1296,470),(1296,540),(1130,548),(835,560),(565,578),(260,594),(0,606)],'i4')
    m=np.zeros((h,w),'u1');cv2.fillPoly(m,[poly],1);g=np.where(cv2.erode(m,np.ones((11,11)))>0,1,np.where(m>0,3,np.where(cv2.dilate(m,np.ones((9,9)))>0,2,0))).astype('u1');cv2.grabCut(im,g,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
    m=((g==1)|(g==3)).astype('u1');m[:, :]&=1;m[(cv2.erode(cv2.fillPoly(np.zeros((h,w),'u1'),[poly],1),np.ones((11,11)))>0)]=1
    # чужая вывеска газеты на крыше не нужна, остальное как на снимке
    S=2;f=cv2.resize(f.astype('f4'),None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC);b=cv2.GaussianBlur(f,(0,0),2);f=np.clip(f+.5*(f-b),0,1);a=np.clip((cv2.GaussianBlur(cv2.resize(cv2.erode(m,np.ones((3,3))).astype('f4'),None,fx=S,fy=S),(0,0),1.4)-.45)/.35,0,1)
    H2,W2=a.shape;base=lambda x:(605-70*x/1296.)
    M=np.zeros((H2,W2,4),'f4');xs=np.arange(W2)
    for x in xs:
        d=int(round((base(x/S)-base(1296))*S)) # опускаем воду к одной линии
        c=np.dstack([f[:,x:x+1],a[:,x:x+1]])[:,0];M[:H2-d,x]=c[d:]
    yb=int(base(1296)*S);M=M[:yb+6];M[...,:3]*=M[...,3:];return M,yb/S
def layer(n,i):
    d=np.load(A+n+'.npz',allow_pickle=True)[f'l{i}'].astype('f4')/255;
    d[...,3]=np.clip((cv2.GaussianBlur(cv2.erode(d[...,3],np.ones((5,5))) if i in(1,2,4) else d[...,3],(0,0),1.6)-(.62 if i not in(1,2,4) else .86))/(.38 if i not in(1,2,4) else .14),0,1)
    if n=='kesi' and i in(1,2,3):
        q=1.6;mx=d[...,:3].max(2);mn=d[...,:3].min(2);y=d[...,:3].mean(2);sky=np.clip((y-.50)/.12,0,1)*np.clip((.20-(mx-mn))/.06,0,1)
        R=dict([(1,(515,612,1490,1600)),(2,(290,690,1150,1400)),(3,(460,556,630,660))])[i];w=np.zeros_like(y);w[int(R[0]*q):int(R[1]*q),int(R[2]*q):int(R[3]*q)]=1;d[...,3]*=1-w*cv2.GaussianBlur(cv2.dilate(sky,np.ones((3,3))),(0,0),.8).clip(0,1)
    d[...,:3]=d[...,:3]**2.2*d[...,3:];return d
P_K=ctx.program(vertex_shader='#version 330\nin vec3 p;in vec2 t;uniform mat4 vp,F;uniform vec4 pl;out vec2 K;out vec3 P;void main(){vec3 q=vec3(pl.x,0.,pl.y)+p*pl.z;P=q;K=t;gl_ClipDistance[0]=1.;gl_Position=vp*F*vec4(q,1.);}',
fragment_shader='#version 330\nin vec2 K;in vec3 P;out vec4 o;uniform sampler2D a;uniform vec3 mul,hz;uniform float hk;uniform vec3 eye;uniform float ref;void main(){vec4 c=texture(a,K);if(ref>.5&&P.y<-.3)discard;vec3 l=c.rgb/max(c.a,.002)*mul;float d=length(P-eye);l=mix(l,hz,1.-exp(-d*hk));o=vec4(l*c.a,c.a);}')
class Card:
    def __init__(s,im,ybase,f,dist,wd=1600.,cx=None):
        """размер подбирается так, чтобы из точки съёмки снимок совпал с собой"""
        h,w=im.shape[:2];s.t=tex(im.astype('f2'));hh=wd*h/w;k=dist/f;cx=wd/2 if cx is None else cx;ys=np.nonzero(im[...,3].max(1)>.02)[0]
        x0,x1=-cx*k,(wd-cx)*k;y1,y0=ybase*k,(ybase-hh)*k;s.d=dist
        q=np.array([[x0,y0,0,0,0],[x1,y0,0,1,0],[x1,y1,0,1,1],[x0,y0,0,0,0],[x1,y1,0,1,1],[x0,y1,0,0,1]],'f4');s.va=ctx.vertex_array(P_K,[(ctx.buffer(q.tobytes()),'3f 2f','p','t')])
def from_spec(n):
    """берег из spec/ИМЯ.json: слои-плоскости становятся карточками у воды; строка воды берётся из слоя water (или key 'waterline')"""
    import json,os;J=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/spec/'+n+'.json'));d=np.load(A+n+'.npz',allow_pickle=True);L=J['layers'];h,w=d['l0'].shape[:2];wl=J.get('waterline') or min(min(p[1] for p in l['poly'][0]) for l in L if l.get('water'));o=[]
    for i,l in enumerate(L):
        if l.get('water') or l['z'][0]!='z' or l['name'] in('небо',): continue
        a=d[f'l{i}'].astype('f4')/255;a[int(wl*h)+3:]=0;a=a[:int(wl*h)+4];a[...,:3]=a[...,:3]**2.2*a[...,3:];o.append(Card(a,wl*1600*h/w,1500,l['z'][1]))
    return o
def ship_pre(t,VP,eye,lk,sp,yaw):
    if sp is None: return None
    MW=rot(yaw,math.radians(.4)*math.sin(t*.52),math.radians(1.)*math.sin(t*.41+1));MW[:3,3]=[sp[0],.2*math.sin(t*.6),sp[1]]
    sd=np.linalg.inv(MW[:3,:3])@lk.sun;S=ortho(-90,90,-60,60,-200,200)@look(sd*100+np.array([0,8,0]),(0,8,0));ctx.enable(moderngl.DEPTH_TEST)
    SF.use();ctx.viewport=(0,0,3072,3072);SF.clear(depth=1.);P_SH['m'].write(T(S));VA_SH.render();REF.fbo.use();ctx.viewport=(0,0,W//2,H//2);dship(t,VP,np.diag([1,-1,1,1.])@MW,S,eye,lk,flip=True);return MW,S
def shore(t,j,eye,tgt,fov,lk,cards,mul=(1,1,1),hk=.0006,amp=None,refl=1.,sp=None,yaw=0.):
    """камера смотрит вдоль -z; карточки стоят на z=-dist"""
    eye=np.array(eye,'f8');tgt=np.array(tgt,'f8')
    for c in(CASC if SUB[0]==0 else ()):c.up(t,lk.amp)
    V=look(eye,tgt);P0=persp(fov,W/H,.5,30000.);VP=jit(P0,j)@V;fr=tgt-eye;fr/=np.linalg.norm(fr);hz=lk.hor*.9
    main.fbo.clear(0,0,0,1,depth=1.);ctx.disable(moderngl.DEPTH_TEST);iv=np.linalg.inv((P0@V).astype('f8'));sky1(iv,eye,lk,t)
    def cs(F,ref):
        ctx.disable(moderngl.DEPTH_TEST);ctx.enable(moderngl.BLEND);ctx.blend_func=moderngl.ONE,moderngl.ONE_MINUS_SRC_ALPHA;P_K['vp'].write(T(VP));P_K['F'].write(T(F))
        for c in sorted(cards,key=lambda c:-c.d): c.t.use(0);setu(P_K,a=0,pl=(0.,float(-c.d),1.,0.),mul=mul,hz=hz,hk=float(hk),eye=eye,ref=float(ref));c.va.render()
        ctx.disable(moderngl.BLEND)
    REF.fbo.use();ctx.viewport=(0,0,W//2,H//2);REF.fbo.clear(0,0,0,0,depth=1.);cs(np.diag([1,-1,1,1.]).astype('f4'),1);has=ship_pre(t,VP,eye,lk,sp,yaw)
    main.fbo.use();ctx.viewport=(0,0,W,H);cs(np.eye(4,dtype='f4'),0);ctx.enable(moderngl.DEPTH_TEST)
    if has is not None: dship(t,VP,has[0],has[1],eye,lk)
    # вода кончается у берега: рисуем её с проверкой по плоскости карточек
    for k,(c) in enumerate(CASC): c.t.use(k);c.t2.use(k+3);setu(P_SEA,**{f'c{k}':k,f'n{k}':k+3})
    REF.tex.use(6);seau(refl=6,hasr=float(refl),Ls=(CASC[0].L,CASC[1].L,CASC[2].L),dn=near(eye,fr,fov),eye=eye,fr=fr,tf=(math.atan(math.tan(math.radians(fov)/2)*W/H),0.),deep=lk.deep,shp=(float(sp[0]),float(sp[1]),float(yaw),0.) if sp is not None else (1e6,1e6,0.,0.),wake=1. if sp is not None else 0.,res=(float(W),float(H)),haze=float(lk.haze),zlim=float(-min(c.d for c in cards if c.d>.6*max(q.d for q in cards))))
    lk.set(P_SEA,t);VA_SEA.render(VP)
if __name__=='__main__':
    import subprocess
    M,yb=sky_ridge();cv2.imwrite('/tmp/mm.png',(np.dstack([M[...,2::-1]**(1/2.2)*255,M[...,3]*255])).astype('u1'))
    man=[Card(M,yb*1600/1296,2600,1400)]
    DW=Look(5,-52,csun=(9,5.4,3.2),zen=(.10,.16,.30),hor=(.50,.36,.33),glow=(1.2,.6,.33),cld=1.,amp=.30,deep=(.004,.016,.026))
    a=frame(lambda t,j:shore(t,j,(0,9,0),(0,60,-1400),30,DW,man,mul=(1.05,.82,.70)),3.,4);save(a,'/tmp/k1.jpg')
    ks=[Card(layer('kesi',i),858,1500,d) for i,d in ((0,150),(1,160),(3,168),(2,188),(4,200))]
    OV=Look(16,-120,csun=(2.6,2.2,1.8),zen=(.20,.25,.33),hor=(.62,.58,.56),glow=(.5,.34,.24),cld=1.,amp=.10,deep=(.05,.05,.045))
    a=frame(lambda t,j:shore(t,j,(0,3,0),(0,14,-150),44,OV,ks,mul=(1.25,1.15,1.05)),3.,4);save(a,'/tmp/k2.jpg')
    a=frame(lambda t,j:shore(t,j,(14,1.6,-45),(26,18,-150),44,OV,ks,mul=(1.25,1.15,1.05)),6.,4);save(a,'/tmp/k3.jpg')
    subprocess.run(['python3','/tmp/sheet.py','/tmp/k1.jpg','/tmp/k2.jpg','/tmp/k3.jpg'])

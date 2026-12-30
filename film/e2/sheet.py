# подлинная карта 1914 года: лист бумаги со сгибами, вода в русле реки живая
from core import *
import os
PH='/home/user/film/photo/'
import cv2
from scipy import ndimage as ni
A='/home/user/film/a/'
def prep():
    im=cv2.imread('/home/user/film/photo/map1914.jpg');h,w=im.shape[:2];K=3
    lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype('f4');blue=((lab[...,2]<121)&(lab[...,1]<130)).astype('f4')
    b=cv2.GaussianBlur(blue,(0,0),3.2)>.34
    b=cv2.morphologyEx(b.astype('u1'),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25)))
    b=cv2.morphologyEx(b,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
    l,n=ni.label(b);s=ni.sum(b,l,range(1,n+1));k=np.isin(l,1+np.where(s>5200)[0]);k=~k;l,n=ni.label(k);s=ni.sum(k,l,range(1,n+1));k=np.isin(l,1+np.where(s<900)[0])|~k
    # русло целиком: редкая голубая штриховка внутри берегов
    f=lambda P:[(x/.75,y/.75) for x,y in P];pg=np.zeros((h,w),'u1')
    R=[(1500,58),(1530,190),(1529,322),(1487,374),(1405,418),(1385,430),(1340,425),(1285,495),(1240,620),(1205,760),(1192,860),(1185,900)]+f([(850,738),(815,795),(695,935),(625,1025),(525,1106),(430,1125),(350,1120),(250,1105),(150,1090),(45,1088),(45,1150),(130,1160),(240,1185),(330,1212),(430,1220),(530,1200),(645,1168),(695,1105),(750,1025),(855,935),(895,875),(935,805),(970,700),(990,600)])+[(1345,760),(1385,600),(1475,512),(1580,434),(1630,352),(1648,260),(1640,58)]
    cv2.fillPoly(pg,[np.array(R,'i4'),np.array(f([(88,34),(46,230),(46,528),(135,380),(205,200),(248,60),(243,34)]),'i4')],1)
    sf=(cv2.GaussianBlur(blue,(0,0),6)>.09).astype('u1');sf=cv2.morphologyEx(sf&pg,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))&pg
    er=cv2.erode(sf,np.ones((5,5)));k=k|(er>0)|((cv2.erode(pg,np.ones((23,23)))>0))
    k=cv2.GaussianBlur(k.astype('f4'),(0,0),1.6);U=cv2.resize(im,None,fx=K,fy=K,interpolation=cv2.INTER_LANCZOS4);U=np.clip(cv2.addWeighted(U,1.55,cv2.GaussianBlur(U,(0,0),2.2),-.55,0),0,255)
    q=cv2.imread(A+'map_top.png');a0=slice(180,3480);q=q[:3300,:2625];d=cv2.GaussianBlur((np.abs(q.astype(int)-cv2.resize(im[60:1160,1085:1960],None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC).astype(int)).max(2)>12).astype('f4'),(0,0),2)[...,None];d=np.clip(d*2,0,1);U[a0,3255:5880]=(U[a0,3255:5880]*(1-d)+q*d).astype('u1')
    cv2.imwrite(A+'sheet.png',U);np.save(A+'sheet_w.npy',k.astype('f2'));cv2.imwrite('/tmp/sw.jpg',cv2.resize(np.dstack([im[...,0],im[...,1]*(1-.6*k),im[...,2]*(1-.6*k)]).astype('u1'),None,fx=.5,fy=.5))
def prep_any(name,water='auto',up=None,clean=0):
    """любой лист: увеличение, резкость и маска воды. water: 'auto' по синему, None, или список многоугольников в долях листа"""
    f=PH+name;f=f if os.path.exists(f) else PH+name+'.jpg';im=cv2.imread(f);h,w=im.shape[:2];K=up or max(1.,min(4.,6000/w));
    if h*w*K*K>46e6: K=math.sqrt(46e6/h/w)
    if clean: im=cv2.fastNlMeansDenoisingColored(im,None,clean,clean,5,15)
    s=1000/w;q=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);m=np.zeros(q.shape[:2],'f4')
    if water=='auto':
        lab=cv2.cvtColor(cv2.GaussianBlur(q,(0,0),.8),cv2.COLOR_BGR2LAB).astype('f4');mb,ma=np.median(lab[...,2]),np.median(lab[...,1]);bl=((lab[...,2]<min(mb-9,124))&(lab[...,1]<ma+5)).astype('f4');b=(cv2.GaussianBlur(bl,(0,0),2.2)>.40).astype('u1');b=cv2.morphologyEx(b,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)));b=cv2.morphologyEx(b,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3)))
        l,n=ni.label(b);k=np.isin(l,1+np.where(ni.sum(b,l,range(1,n+1))>700)[0]);l,n=ni.label(~k);k|=np.isin(l,1+np.where(ni.sum(~k,l,range(1,n+1))<260)[0]);m=k.astype('f4')
    elif water:
        for p in water: cv2.fillPoly(m,[(np.array(p)*[q.shape[1],q.shape[0]]).astype('i4')],1.)
    U=cv2.resize(im,None,fx=K,fy=K,interpolation=cv2.INTER_LANCZOS4 if K>1 else cv2.INTER_AREA);U=np.clip(cv2.addWeighted(U,1.5,cv2.GaussianBlur(U,(0,0),max(.8,K*.75)),-.5,0),0,255);cv2.imwrite(A+f'sheet_{name}.png',U);np.save(A+f'sheet_{name}_w.npy',m.astype('f2'));print('лист',name,im.shape,'x%.2f'%K,'вода %.1f%%'%(m.mean()*100));cv2.imwrite(f'/tmp/sw_{name}.jpg',np.dstack([q[...,0],q[...,1]*(1-.6*m),q[...,2]*(1-.6*m)]).astype('u1'))
class Sheet:
  def __init__(self,name,opt):
    _G=self.G={}
    if name=='map1914' and 'water' not in opt: img,wf,un=A+'sheet.png',A+'sheet_w.npy',2020.
    else:
        img,wf,un=A+f'sheet_{name}.png',A+f'sheet_{name}_w.npy',2000.
        if not os.path.exists(img) or opt.get('redo'): prep_any(name,opt.get('water','auto'),opt.get('up'),opt.get('clean',0))
    im=cv2.imread(img)[...,::-1];w=np.load(wf).astype('f4');self.has=float(w.max()>.5);H0=un*im.shape[0]/im.shape[1];_G['sz']=(un,H0)
    t=tex(im.copy());t.anisotropy=8.;_G['t']=t;w_,h_=min(2020,im.shape[1]),0;h_=int(round(w_*im.shape[0]/im.shape[1]));w=cv2.GaussianBlur(cv2.resize(w,(w_,h_),interpolation=cv2.INTER_CUBIC),(0,0),.6 if name=='map1914' else 1.6).clip(0,1)
    lab=cv2.cvtColor(cv2.resize(im[...,::-1],(w_,h_),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2LAB).astype('f4');blk=cv2.GaussianBlur(np.clip((lab[...,1]-134)/14,0,1),(0,0),1.2)
    m=tex((np.dstack([w,w*0,blk])*255+.5).astype('u1'));m.anisotropy=4;_G['m']=m;self.fold=float(opt.get('fold',1.));self.wear=float(opt.get('wear',1.))
    n=61;u,v=np.meshgrid(np.sort(np.r_[np.linspace(0,1,n-2),.333,.667]),np.sort(np.r_[np.linspace(0,1,n-3),.25,.5,.75][:n]) if 0 else np.linspace(0,1,n));p=np.stack([u,v],-1).reshape(-1,2).astype('f4');ii=np.arange((n-1)*(n-1)).reshape(n-1,n-1);a=(ii//(n-1))*n+ii%(n-1);I=np.stack([a,a+1,a+n+1,a,a+n+1,a+n],-1).astype('u4')
    HG='''uniform vec2 sz;uniform float fk;
float fold(float x,float c,float w){return exp(-abs(x-c)/w);}
float hgt(vec2 q){vec2 p=q/sz;float h=26.*sin(p.x*3.1+.6)*sin(p.y*2.3+1.1)+9.*sin(p.x*7.+p.y*4.);
 h+=fk*.55*(22.*(fold(p.x,.333,.05)+fold(p.x,.667,.05))-15.*(fold(p.y,.25,.045)+fold(p.y,.75,.045))+20.*fold(p.y,.5,.05));return h;}
'''
    P=ctx.program(vertex_shader='#version 330\nin vec2 p;uniform mat4 vp;out vec3 P;out vec2 q;'+HG+'void main(){q=p*sz;P=vec3(q.x,hgt(q),q.y);gl_Position=vp*vec4(P,1.);}',fragment_shader='''#version 330
in vec3 P;in vec2 q;out vec4 o;uniform sampler2D a,m;uniform vec3 eye,sun,csun,amb,sky,lpos,clamp_;uniform float tm,wk,wr;uniform vec4 pin[6];uniform int np;'''+HG+'''
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
'''+GRV+'''vec3 lgt(vec3 n,vec3 p){vec3 d=lpos-p;float r=dot(d,d);vec3 l=d/sqrt(r);return csun*max(dot(n,sun),0.)+clamp_*max(dot(n,l),0.)/(1.+r/90000.)+amb;}
void main(){vec2 uv=vec2(q.x/sz.x,1.-q.y/sz.y);vec3 V=normalize(eye-P);float d=length(eye-P);
 vec3 M=texture(m,uv).rgb;float e=1.6;
 vec2 g=vec2(hgt(q+vec2(e,0))-hgt(q-vec2(e,0)),hgt(q+vec2(0,e))-hgt(q-vec2(0,e)))/(2.*e);
 // тиснение кварталов и край бумаги над водой
 vec2 px=1./sz;float ex=1.3;vec2 gb=vec2(texture(m,uv+vec2(px.x*ex,0.)).b-texture(m,uv-vec2(px.x*ex,0.)).b,texture(m,uv-vec2(0.,px.y*ex)).b-texture(m,uv+vec2(0.,px.y*ex)).b)*.10;
 vec2 gw=vec2(texture(m,uv+vec2(px.x*ex,0.)).r-texture(m,uv-vec2(px.x*ex,0.)).r,texture(m,uv-vec2(0.,px.y*ex)).r-texture(m,uv+vec2(0.,px.y*ex)).r);
 float ld=exp(-d/1600.);float fb=(vn(q*1.7)+vn(q*vec2(3.9,.9)+9.)+vn(q*vec2(.7,4.3)+4.)-1.5);
 vec2 ff=vec2(vn(q*2.1+.5)-vn(q*2.1-.5),vn(q*2.1+vec2(7.,.5))-vn(q*2.1+vec2(7.,-.5)))*.10*ld;
 vec3 n=normalize(vec3(-(g.x+gb.x*.8+ff.x)+gw.x*.55,1.,-(g.y+gb.y*.8+ff.y)+gw.y*.55));
 vec3 c=pow(texture(a,uv).rgb,vec3(2.2));c*=vec3(.93,.865,.74)*(1.+fb*.035*ld);c*=mix(.93,1.,smoothstep(.0,.22,vn(q*.006+3.)));
 // потёртости на сгибах
 vec2 p=q/sz;float cr=max(max(exp(-abs(p.x-.333)*900.),exp(-abs(p.x-.667)*900.)),max(exp(-abs(p.y-.5)*900.),max(exp(-abs(p.y-.25)*900.),exp(-abs(p.y-.75)*900.))));c=mix(c,vec3(.80,.74,.63),cr*.55*wr*vn(q*.35));
 float ps=1.;for(int i=0;i<np;i++){vec2 b=pin[i].xy;float hh=pin[i].z;vec2 dv=-sun.xz/max(sun.y,.12)*hh;vec2 r=q-b;float u=clamp(dot(r,dv)/max(dot(dv,dv),1e-3),0.,1.);float dl=length(r-dv*u),dh=length((r-dv)*vec2(1.));float R=hh*.30;ps*=1.-.55*smoothstep(R*.12+u*R*.22,0.,dl)*(1.-u*.5)*pin[i].w;ps*=1.-.62*smoothstep(R*1.35,R*.55,dh)*pin[i].w;ps*=1.-.35*smoothstep(R*.9,0.,length(r))*pin[i].w;}
 vec3 L=c*lgt(n,P)*ps;L+=(csun*.05+clamp_*.02/(1.+dot(lpos-P,lpos-P)/90000.))*pow(max(dot(n,normalize(V+sun)),0.),18.);
 // вода лежит чуть ниже листа
 vec2 sl=vec2(0);float f0=.055,am=1.;for(int i=0;i<5;i++){vec2 r=mat2(.8,.6,-.6,.8)*q*f0+vec2(tm*.35,tm*.22)*(1.+float(i)*.55);sl+=am*vec2(vn(r+vec2(.35,0))-vn(r-vec2(.35,0)),vn(r+vec2(0,.35))-vn(r-vec2(0,.35)));f0*=2.05;am*=.74*mix(.55,1.,ld);}
 vec3 wn=normalize(vec3(-sl.x*.24-g.x,1.,-sl.y*.24-g.y));vec3 rf=refract(-V,wn,.75);vec2 sh=(rf.xz/max(.2,-rf.y)-(-V.xz/max(.2,V.y)))*7.;
 vec2 uw=uv+vec2(sh.x/sz.x,-sh.y/sz.y);vec3 b=pow(texture(a,uw).rgb,vec3(2.2));b=mix(vec3(dot(b,vec3(.3,.6,.1))),b,1.25)*vec3(.40,.66,.74);
 float se=texture(m,uv+vec2(sun.x*9./sz.x,-sun.z*9./sz.y)).r;float shw=mix(.45,1.,smoothstep(.2,.9,se))*ps;
 vec3 wl=b*lgt(vec3(0,1,0),P)*.80*shw;float F=.025+.975*pow(1.-clamp(dot(wn,V),0.,1.),5.);vec3 H=normalize(V+sun);vec3 dl=normalize(lpos-P);vec3 H2=normalize(V+dl);
 wl+=F*sky*1.6+csun*(.62*pow(max(dot(wn,H),0.),260.)+.085*pow(max(dot(wn,H),0.),30.))*shw+clamp_*(1.6*pow(max(dot(wn,H2),0.),300.)+.05*pow(max(dot(wn,H2),0.),24.))/(1.+dot(lpos-P,lpos-P)/90000.);
 L=mix(L,wl,smoothstep(.42,.58,M.r)*wk);L*=1.-.30*smoothstep(.0,.42,M.r)*(1.-smoothstep(.42,.6,M.r));o=vec4(L,1.);}''')
    _G['P']=P;_G['v']=ctx.vertex_array(P,[(ctx.buffer(p.tobytes()),'2f','p')],ctx.buffer(I.tobytes()))
  def draw(self,t,j,eye,tgt,fov,sun=(30,215),csun=(2.6,2.05,1.45),amb=(.16,.18,.22),sky=(.55,.60,.70),lamp=(0,300,0),clamp_=(0,0,0),bg=(.012,.009,.007),mark=(),places=()):
    _G=self.G
    e,a=map(math.radians,sun);s=np.array([math.cos(e)*math.cos(a),math.sin(e),math.cos(e)*math.sin(a)])
    P=_G['P'];main.fbo.clear(*bg,1,depth=1.);ctx.enable(moderngl.DEPTH_TEST);ctx.disable(moderngl.BLEND);_G['t'].use(0);_G['m'].use(1)
    P['vp'].write(T(jit(persp(fov,W/H,5,9000),j)@look(eye,tgt)));setu(P,fk=self.fold,wr=self.wear,np=len(mark),a=0,m=1,sz=_G['sz'],eye=np.array(eye,'f8'),sun=s,csun=csun,amb=amb,sky=sky,lpos=lamp,clamp_=clamp_,tm=float(t),wk=self.has)
    if mark: P['pin'].value=[(float(x),float(y),float(h),1.) for x,y,h in mark]+[(0.,0.,1.,0.)]*(6-len(mark))
    _G['v'].render()
    for x,y,h in mark: pinhead(jit(persp(fov,W/H,5,9000),j)@look(eye,tgt),eye,s,csun,amb,lamp,clamp_,(x,self.hgt(x,y),y),h)
    ctx.disable(moderngl.DEPTH_TEST)
    if places:
        V=(persp(fov,W/H,5,9000)@look(eye,tgt)).astype('f8');r={}
        for k,x,y in places: v=V@np.array([x,self.hgt(x,y),y,1.]);r[k]=(float((v[0]/v[3]*.5+.5)*W),float((.5-v[1]/v[3]*.5)*H),bool(v[3]>0))
        return r
  def hgt(self,x,y):
    px,py=x/self.G['sz'][0],y/self.G['sz'][1];f=lambda x,c,w:math.exp(-abs(x-c)/w);return 26*math.sin(px*3.1+.6)*math.sin(py*2.3+1.1)+9*math.sin(px*7+py*4)+self.fold*.55*(22*(f(px,.333,.05)+f(px,.667,.05))-15*(f(py,.25,.045)+f(py,.75,.045))+20*f(py,.5,.05))

_PN=[None]
def pinhead(VP,eye,sun,csun,amb,lamp,clamp_,b,h):
    """латунная булавка: игла и головка"""
    if _PN[0] is None:
        V=[]
        def rev(pr,n=36):
            for (r0,y0),(r1,y1) in zip(pr[:-1],pr[1:]):
                for i in range(n):
                    a,c=2*math.pi*i/n,2*math.pi*(i+1)/n;nn=np.array([y1-y0,-(r1-r0)]);nn=nn/max(np.hypot(*nn),1e-9);P=lambda r,y,a:[r*math.cos(a),y,r*math.sin(a),nn[0]*math.cos(a),nn[1],nn[0]*math.sin(a)];q=[P(r0,y0,a),P(r0,y0,c),P(r1,y1,c),P(r1,y1,a)];V.extend([q[0],q[1],q[2],q[0],q[2],q[3]])
        rev([(.0,0),(.022,.05),(.028,.75)]);rev([(.30*math.sin(x),1-.30*math.cos(x)) for x in np.linspace(.05,math.pi,22)])
        p=ctx.program(vertex_shader='#version 330\nin vec3 p,n;uniform mat4 vp;uniform vec4 b;out vec3 P,N,O;void main(){O=p;P=b.xyz+p*b.w;N=n;gl_Position=vp*vec4(P,1.);}',fragment_shader="""#version 330
in vec3 P,N,O;out vec4 o;uniform vec3 eye,sun,csun,amb,lpos,cl;void main(){vec3 n=normalize(O.y>.69?O-vec3(0.,1.,0.):N),V=normalize(eye-P);vec3 d=lpos-P;float r=dot(d,d);vec3 l=d/sqrt(r),lc=cl/(1.+r/90000.);vec3 F0=O.y>.69?vec3(.72,.44,.16):vec3(.55,.53,.50);
 float f=pow(1.-max(dot(n,V),0.),5.);vec3 F=F0+(1.-F0)*f;vec3 R=reflect(-V,n);float env=smoothstep(-.2,.8,R.y)*.6+.25;vec3 pap=vec3(.80,.72,.58)*(csun*max(sun.y,0.)+amb+lc*.6);vec3 e=mix(pap*.75,amb*2.2+csun*.10,smoothstep(-.25,.25,R.y));
 vec3 c=F*e*env*1.2+F*(csun*(pow(max(dot(R,sun),0.),60.)*3.2+.22*max(dot(n,sun),0.))+lc*(pow(max(dot(R,l),0.),40.)*3.+.25*max(dot(n,l),0.)));o=vec4(c*mix(.45,1.,smoothstep(.02,.5,O.y)),1.);}""")
        _PN[0]=(p,ctx.vertex_array(p,[(ctx.buffer(np.array(V,'f4').tobytes()),'3f 3f','p','n')]))
    p,v=_PN[0];p['vp'].write(T(VP));setu(p,eye=np.array(eye,'f8'),sun=sun,csun=csun,amb=amb,lpos=lamp,cl=clamp_,b=(float(b[0]),float(b[1])-.02*h,float(b[2]),float(h)));v.render()
_SH={}
def get(name,opt={}):
    if name not in _SH:
        while len(_SH)>1: o=_SH.pop(next(iter(_SH)));o.G['t'].release();o.G['m'].release()
        _SH[name]=Sheet(name,opt)
    return _SH[name]
if __name__=='__main__':
    import sys;prep() if sys.argv[1:]==['map1914'] else [prep_any(n) for n in sys.argv[1:]]

from core import *
import cv2
_C={}
P_,Q_=quad('''#version 330
in vec2 uv;out vec4 o;uniform mat4 ivp;uniform vec3 eye,lp;uniform sampler2D a,h;uniform float asp;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec4 q=ivp*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-eye);float t=-(eye.z-.012)/d.z;vec3 p=eye+d*t;vec3 s=d*(.012/-d.z)/36.;float H=0.;vec2 u;
 for(int i=0;i<37;i++){u=vec2(p.x/asp+.5,p.y+.5);H=texture(h,u).r*.012;if(p.z<=H)break;p+=s;}
 if(u.x<0.||u.x>1.||u.y<0.||u.y>1.){o=vec4(.004,.003,.003,1.);return;}
 vec2 e=vec2(1./2400.,0.);float hx=texture(h,u+e/vec2(asp,1.)).r-texture(h,u-e/vec2(asp,1.)).r,hy=texture(h,u+e.yx).r-texture(h,u-e.yx).r;vec3 n=normalize(vec3(-hx*.012/(2.*e.x),-hy*.012/(2.*e.x),1.));
 vec3 c=pow(texture(a,u).rgb,vec3(2.2));float g=texture(h,u).g;vec3 l=lp-p;float r2=dot(l,l);l/=sqrt(r2);
 float sh=1.;vec3 w=p;for(int i=0;i<22;i++){w+=l*.0014;float k=texture(h,vec2(w.x/asp+.5,w.y+.5)).r*.012;sh=min(sh,1.-smoothstep(0.,.0022,k-w.z));if(w.z>.0125)break;}
 vec3 V=-d,Hv=normalize(l+V);float nl=max(dot(n,l),0.),sp=pow(max(dot(n,Hv),0.),mix(14.,46.,g));vec3 I=vec3(1.9,1.42,.92)/(.28+r2*1.5);
 o=vec4(c*(I*nl*(.45+.55*sh)*1.25+vec3(.10,.10,.11))+I*sp*sh*mix(vec3(.012),vec3(.62,.42,.14),g)*.75,1.);}''')
def draw(name,t,j,pos,tgt,fov,la,crop=14):
    if name not in _C:
        im=cv2.imread('/home/user/film/photo/'+name+'.jpg');im=im[crop:-crop,crop:-crop];g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('f4')/255;lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB).astype('f4')
        bg=cv2.GaussianBlur((g<.60).astype('f4'),(0,0),2.2);h=cv2.GaussianBlur(bg,(0,0),3)*.55+cv2.GaussianBlur((g<.60).astype('f4'),(0,0),14)*.75+cv2.GaussianBlur(1-g,(0,0),1.6)*.16;gold=np.clip((lab[...,2]-150)/25,0,1)*np.clip((g-.32)/.25,0,1)
        _C[name]=(tex(im[...,::-1].copy()),tex(np.dstack([h/h.max(),gold]).astype('f2')),im.shape[1]/im.shape[0])
    a,h,asp=_C[name];ctx.disable(moderngl.DEPTH_TEST|moderngl.BLEND);a.use(0);h.use(1);P_['ivp'].write(T(np.linalg.inv((jit(persp(fov,W/H,.01,20),j)@look(pos,tgt)).astype('f8'))));setu(P_,a=0,h=1,asp=float(asp),eye=np.array(pos,'f8'),lp=np.array(la,'f8'));Q_.render()

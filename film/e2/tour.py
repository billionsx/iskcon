from core import *
import json,os
A='/home/user/film/a/'
P_T=ctx.program(vertex_shader='#version 330\nin vec3 p;uniform mat4 vp;out vec3 P;void main(){P=p;gl_Position=vp*vec4(p,1.);}',
fragment_shader='''#version 330
in vec3 P;uniform vec3 pk;uniform vec4 uvt;out vec4 o;uniform sampler2D a;uniform float tm,wat,hz;uniform vec3 hc,mul;uniform float sat,con,edge;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 k=vec2(P.x/-P.z*pk.x+.5,.5+P.y/-P.z*pk.y);float g=0.;if(wat>0.){vec2 q=P.xz*vec2(.9,1.5)*wat;vec2 s=vec2(vn(q+vec2(tm*.7,tm*.3))-.5,vn(q*1.9-vec2(tm*.5,-tm*.9)+7.)-.5)+.5*vec2(vn(q*4.3+tm*1.4)-.5,vn(q*4.1-tm*1.2+3.)-.5);float d=-P.z;k+=s*vec2(.10,.22)/d;g=max(0.,s.x+s.y*.8-.62)*.10;}
 vec4 c=texture(a,k*uvt.xy+uvt.zw);if(k.x<0.||k.x>1.||k.y<0.||k.y>1.)discard;if(c.a<.004)discard;vec3 l=c.rgb/max(c.a,.001);l=pow(l,vec3(2.2));float y=dot(l,vec3(.2126,.7152,.0722));l=mix(vec3(y),l,sat);l=pow(max(l,0.),vec3(con))*mul+g;
 l=mix(l,hc,1.-exp(P.z*hz));o=vec4(l*c.a,c.a);}''')
class Tour:
    def __init__(s,name,f=1500,wat=()):
        d=np.load(A+name+'.npz',allow_pickle=True);s.L=[];n=int(d['n'])
        for i in range(n):
            im=d[f'l{i}'];z=d['z'][i];h,w=im.shape[:2];Wd=1600;Hd=1600*h/w;
            yy,xx=np.nonzero(im[::4,::4,3]>0);cx0,cx1,cy0,cy1=max(0,xx.min()*4-24),min(w,xx.max()*4+28),max(0,yy.min()*4-24),min(h,yy.max()*4+28);cr=im[cy0:cy1,cx0:cx1];al=cr[...,3:].astype('f4')/255;pm=np.dstack([(cr[...,:3]*al+.5).astype('u1'),cr[...,3]]);t=tex(pm);t.anisotropy=1 if z[0]=='z' else 4;uvt=(w/(cx1-cx0),h/(cy1-cy0),-cx0/(cx1-cx0),-(h-cy1)/(cy1-cy0))
            ys,xs=np.nonzero(im[::8,::8,3]>0);x0,x1,y0,y1=(xs.min()*8-12)/w,(xs.max()*8+20)/w,(ys.min()*8-12)/h,(ys.max()*8+20)/h
            nx,ny=(2,2) if z[0]=='z' else (25,25);ux=np.linspace(max(0,x0),min(1,x1),nx);kx=[z[1]/Wd,z[3]/Wd] if z[0]=='x' else [a/Wd for a,_ in z[1]] if z[0]=='q' else [];ux=np.unique(np.r_[ux,[a for a in kx if ux[0]<a<ux[-1]]]);nx=len(ux);u,v=np.meshgrid(ux,np.linspace(max(0,y0),min(1,y1),ny));X,Y=u*Wd,v*Hd
            k=z[0]
            if k=='z': iz=np.full_like(X,1/z[1])
            elif k=='x': iz=1/z[2]+(1/z[4]-1/z[2])*np.clip((X-z[1])/(z[3]-z[1]),-.2,1.2);iz=np.maximum(iz,min(1/z[2],1/z[4])*.9)
            elif k=='g': iz=np.maximum((Y-z[1])/z[2],1/400)
            elif k=='q': q=np.array(z[1],'f8');iz=np.interp(X,q[:,0],1/q[:,1])
            elif k=='p': q=np.array(z[1],'f8');cf=np.linalg.solve(np.c_[q[:,:2],np.ones(3)],1/q[:,2]);iz=np.maximum(X*cf[0]+Y*cf[1]+cf[2],1/300)
            Z=1/iz;p=np.stack([(X-Wd/2)/f*Z,-(Y-Hd/2)/f*Z,-Z],-1).astype('f4')
            ii=np.arange((nx-1)*(ny-1)).reshape(ny-1,nx-1);a=(ii//(nx-1))*nx+ii%(nx-1);I=np.stack([a,a+1,a+nx+1,a,a+nx+1,a+nx],-1).astype('u4')
            s.L.append((t,ctx.vertex_array(P_T,[(ctx.buffer(p.tobytes()),'3f','p')],ctx.buffer(I.tobytes())),i in wat,uvt))
        s.f=f;s.Hd=Hd;s.pk=(f/1600.,f/float(Hd),0.)
    def draw(s,t,j,pos,yaw=0,pitch=0,zoom=1.,roll=0,hz=.0009,hc=(.5,.45,.38),mul=(1,1,1),sat=1,con=1.,wat=1.,lens=0,fd=20):
        k=HAL.index(min(HAL,key=lambda h:abs(h[0]-.5-j[0])+abs(h[1]-.5-j[1])));ln=[(0,0),(.7,.2),(-.5,.6),(.1,-.8),(-.8,-.3),(.5,.75),(-.2,.35),(.35,-.45)][k]
        fov=2*math.degrees(math.atan(900/s.f/2/zoom));y,p=math.radians(yaw),math.radians(pitch);d=np.array([math.sin(y)*math.cos(p),math.sin(p),-math.cos(y)*math.cos(p)]);e=np.array(pos,'f8');r=np.array([math.cos(y),0,math.sin(y)]);u=np.cross(r,d);tgt=e+d*fd;e=e+(r*ln[0]+u*ln[1])*lens
        VP=jit(persp(fov,W/H,.1,2000),j)@look(e,tgt);main.fbo.clear(*[float(c) for c in hc],1);ctx.disable(moderngl.DEPTH_TEST);ctx.enable(moderngl.BLEND);ctx.blend_func=moderngl.ONE,moderngl.ONE_MINUS_SRC_ALPHA
        P_T['vp'].write(T(VP));setu(P_T,pk=s.pk,a=0,tm=float(t),hz=float(hz),hc=hc,mul=mul,sat=float(sat),con=float(con))
        for t_,va,w,uvt in reversed(s.L): t_.use(0);setu(P_T,uvt=uvt,wat=float(wat if w else 0));va.render()
        ctx.disable(moderngl.BLEND)
TOURS={}
def waters(n): # какие слои вода, из spec
    f=os.path.dirname(os.path.abspath(__file__))+'/spec/'+n+'.json'
    return tuple(i for i,l in enumerate(json.load(open(f))['layers']) if l.get('water')) if os.path.exists(f) else ()
def tour(n,**k):
    q=(n,k.get('f',1500),tuple(k.get('wat',())))
    if q not in TOURS:
        while len(TOURS)>1: # на одного рабочего не больше двух снимков в памяти
            o=TOURS.pop(next(iter(TOURS)));[l[0].release() for l in o.L]
        TOURS[q]=Tour(n,**k)
    return TOURS[q]
if __name__=='__main__':
    import sys
    Sx={'howrah20':[(-.2,.1,0),(.3,.5,-2.2)],'harrison1':[(-.35,.1,0),(.55,.2,-1.7)],'bagbazar':[(-.1,-1.6,0),(1.0,.2,-2)],'radhakund':[(.6,.9,0),(2.4,.2,-3)],'pier27':[(0,.2,0),(.5,.3,-1.4)]}
    fs=[]
    for n in sys.argv[1:]:
        q=tour(n,wat=(6,) if n=='radhakund' else ())
        for i,p in enumerate(Sx[n]):
            a=frame(lambda t,j:q.draw(t,j,p,zoom=1.12),2.,4,raw=1);f=f'/tmp/t_{n}{i}.jpg';save(a,f);fs.append(f)
    import subprocess;subprocess.run(['python3','/tmp/sheet.py',*fs])

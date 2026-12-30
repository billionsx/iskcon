# Земля и все переезды: дуги загораются по датам
from earth import *
import routes_data as RD
P_A=ctx.program(vertex_shader='#version 330\nin vec3 p,s;in vec3 k;uniform mat4 vp;uniform float w,wn,head;out vec3 K;void main(){K=k;float a=head-k.y;float b=w*(1.+1.6*exp(-max(a,0.)*wn));gl_Position=vp*vec4(p+s*k.x*b,1.);}',fragment_shader='#version 330\nin vec3 K;out vec4 o;uniform float head,wn,hot,dim;void main(){float a=head-K.y;if(a<0.)discard;float e=smoothstep(1.,.25,abs(K.x));float r=exp(-a*wn),r2=exp(-a*wn*7.);vec3 c=mix(vec3(1.,.80,.52),vec3(1.9,1.35,.72),r)+vec3(2.2,1.8,1.2)*r2*hot;float al=e*mix(dim,1.,r);o=vec4(c*al,al*.8);}')
_A=[None]
def build():
    V=[];N=26
    for i in range(1,len(RD.R)):
        d0,a,b=RD.R[i-1],RD.R[i-1][1:3],RD.R[i][1:3];d=(RD.R[i][0]-RD.D0).days;prev=max(0,(RD.R[i-1][0]-RD.D0).days);tr=min(max(1.,d-prev),14. if RD.R[i][5]=='корабль' else 5.)
        if abs(a[0]-b[0])+abs(a[1]-b[1])<1e-3: continue
        if RD.R[i][5]=='корабль':
            S=np.array(SAIL)[:,:2];ia,ib=(int(np.argmin(np.hypot(*(S-q).T))) for q in(a,b));ia,ib=min(ia,ib),max(ia,ib);s=S[ia:ib+1]
            if len(s)<2: s=np.array([a,b])
            from scipy.interpolate import interp1d;L=np.r_[0,np.cumsum(np.hypot(*np.diff(s,axis=0).T))];u=np.linspace(0,L[-1],60);x,y=np.interp(u,L,s[:,0]),np.interp(u,L,s[:,1]);al=np.full(60,.0015)
        else:
            x,y,w=arc(a,b,N if True else 0);u=np.linspace(0,1,len(x));al=.0014+np.sin(u*np.pi)**.85*min(.16,w*(.11+.05*((i*7)%5)/5))
        P=world(x,y)*(1+al)[:,None];t=np.gradient(P,axis=0);t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-12);s=np.cross(P,t);s/=np.maximum(np.linalg.norm(s,axis=1,keepdims=True),1e-12);dd=d-tr+tr*np.linspace(0,1,len(x));n=len(x)
        for q in range(n-1):
            for j,sd in((q,-1),(q,1),(q+1,1),(q,-1),(q+1,1),(q+1,-1)): V.append([*P[j],*s[j],sd,dd[j],i])
    A=np.array(V,'f4');_A[0]=ctx.vertex_array(P_A,[(ctx.buffer(A.tobytes()),'3f 3f 3f','p','s','k')])
def draw(t,j,c,go,sun=(60,15),fov=34,cl=.4,hot=1.,dim=.46):
    if _A[0] is None: build()
    r=earth(t,j,c,fov=fov,sun=sun,cl=cl);c=((c[0]+180)%360-180,*c[1:]);eye,tgt,up=cam(*c);P0=persp(fov,W/H,math.radians(c[2])*.02,12.);VP=(jit(P0,j)@look(eye,tgt,up)).astype('f8')
    ctx.enable(moderngl.DEPTH_TEST|moderngl.BLEND);ctx.blend_func=moderngl.ONE,moderngl.ONE_MINUS_SRC_ALPHA;main.fbo.depth_mask=False;P_A['vp'].write(T(VP));setu(P_A,w=math.radians(c[2])*.0012,wn=1/70.,head=float(go*RD.SPAN),hot=float(hot),dim=float(dim));_A[0].render();main.fbo.depth_mask=True;ctx.disable(moderngl.DEPTH_TEST|moderngl.BLEND);return r

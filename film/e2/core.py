import moderngl,numpy as np,subprocess,math
W,H=1920,1080
ctx=moderngl.create_context(standalone=True,backend='egl')
def persp(fov,asp,n,f):
    t=1/math.tan(math.radians(fov)/2); m=np.zeros((4,4),'f4'); m[0,0]=t/asp;m[1,1]=t;m[2,2]=(f+n)/(n-f);m[2,3]=2*f*n/(n-f);m[3,2]=-1; return m
def look(e,c,up=(0,1,0)):
    e=np.array(e,'f8');c=np.array(c,'f8');f=c-e;f/=np.linalg.norm(f);s=np.cross(f,up);s/=np.linalg.norm(s);u=np.cross(s,f)
    m=np.eye(4);m[0,:3]=s;m[1,:3]=u;m[2,:3]=-f;m[:3,3]=-m[:3,:3]@e;return m.astype('f4')
def ortho(l,r,b,t,n,f):
    m=np.eye(4,dtype='f4');m[0,0]=2/(r-l);m[1,1]=2/(t-b);m[2,2]=-2/(f-n);m[0,3]=-(r+l)/(r-l);m[1,3]=-(t+b)/(t-b);m[2,3]=-(f+n)/(f-n);return m
def T(m): return m.T.astype('f4').tobytes()
def jit(m,j):
    k=np.eye(4,dtype='f4');k[0,3]=2*j[0]/W;k[1,3]=2*j[1]/H;return k@m
def sm(x,a=0,b=1):
    x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)
def sm5(x,a=0,b=1):
    x=min(1,max(0,(x-a)/(b-a)));return x*x*x*(x*(6*x-15)+10)
def mix(a,b,t): return a+(b-a)*t
QUAD=ctx.buffer(np.array([-1,-1,3,-1,-1,3],'f4').tobytes())
VQ='#version 330\nin vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}'
def quad(fs):
    pr=ctx.program(vertex_shader=VQ,fragment_shader=fs);return pr,ctx.vertex_array(pr,[(QUAD,'2f','p')])
def setu(pr,**k):
    for n,v in k.items():
        if n in pr:
            pr[n].value=v if not isinstance(v,np.ndarray) else tuple(float(x) for x in v)
class Target:
    def __init__(s,w=W,h=H,comp=4,dt='f2',samples=0,filt=True):
        s.tex=ctx.texture((w,h),comp,dtype=dt);s.depth=ctx.depth_texture((w,h));s.fbo=ctx.framebuffer([s.tex],s.depth);s.size=(w,h)
        s.tex.repeat_x=s.tex.repeat_y=False
        s.depth.compare_func='';
main=Target();acc=Target();out=ctx.framebuffer([ctx.texture((W,H),4)])
P_ADD,Q_ADD=quad('#version 330\nin vec2 uv;out vec4 o;uniform sampler2D a;void main(){vec3 c=texture(a,uv).rgb;c=min(max(c,0.),vec3(30.));o=vec4(c,1.);}')
# свечение: пирамида, каждый уровень размывается в своём размере
P_D,Q_D=quad('#version 330\nin vec2 uv;out vec4 o;uniform sampler2D a;uniform float n;uniform vec2 px;void main(){vec3 c=vec3(0);for(int y=0;y<2;y++)for(int x=0;x<2;x++)c+=min(texture(a,uv+(vec2(x,y)*2.-1.)*px).rgb/n,vec3(24.));o=vec4(c*.25,1.);}')
P_G,Q_G=quad('#version 330\nin vec2 uv;out vec4 o;uniform sampler2D a;uniform vec2 px;void main(){vec3 g=vec3(0);float w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){float k=exp(-float(x*x+y*y)*.42);g+=k*texture(a,uv+vec2(x,y)*px*.9).rgb;w+=k;}o=vec4(max(g/w-.55,0.),1.);}')
P_U,Q_U=quad('#version 330\nin vec2 uv;out vec4 o;uniform sampler2D a;uniform float k;void main(){o=vec4(texture(a,uv).rgb*k,1.);}')
def _rt(w,h):
    t=ctx.texture((w,h),4,dtype='f2');t.repeat_x=t.repeat_y=False;t.filter=(moderngl.LINEAR,moderngl.LINEAR);return t,ctx.framebuffer([t]),(w,h)
PY=[(_rt(W>>l,H>>l),_rt(W>>l,H>>l)) for l in range(2,8)];BLT=_rt(W//4,H//4)
def bloomp(n):
    ctx.disable(moderngl.BLEND|moderngl.DEPTH_TEST);src=acc.tex;src.filter=(moderngl.LINEAR,moderngl.LINEAR);nn=n;pw,ph=W,H
    for d,g in PY:
        d[1].use();ctx.viewport=(0,0,*d[2]);src.use(0);setu(P_D,a=0,n=float(nn),px=(1./pw,1./ph) if src is acc.tex else (.5/pw,.5/ph));Q_D.render();src=d[0];nn=1;pw,ph=d[2]
        g[1].use();src.use(0);setu(P_G,a=0,px=(1./pw,1./ph));Q_G.render()
    BLT[1].use();ctx.viewport=(0,0,*BLT[2]);ctx.clear();ctx.enable(moderngl.BLEND);ctx.blend_func=moderngl.ONE,moderngl.ONE;ws=[1/(1+i*.35) for i in range(6)]
    for (d,g),w in zip(PY,ws): g[0].use(0);setu(P_U,a=0,k=float(w/sum(ws)));Q_U.render()
    ctx.disable(moderngl.BLEND);BLT[0].use(1)
SUB=[0]
P_FIN,Q_FIN=quad('''#version 330
in vec2 uv;out vec4 o;uniform sampler2D a;uniform float n;uniform float expo;uniform float seed;uniform float vig;uniform float fade;uniform float raw;uniform float bloom,aa;uniform sampler2D gr;uniform sampler2D bl;
float lu(vec3 c){float y=dot(c,vec3(.3,.6,.1));return sqrt(y/(n+y));}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){ivec2 I=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(a,I,0).rgb;
 if(aa>0.){vec2 p=1./vec2(1920.,1080.);float m=lu(c),nw=lu(texelFetch(a,I+ivec2(-1,1),0).rgb),ne=lu(texelFetch(a,I+ivec2(1,1),0).rgb),sw=lu(texelFetch(a,I+ivec2(-1,-1),0).rgb),se=lu(texelFetch(a,I+ivec2(1,-1),0).rgb);
  float lo=min(m,min(min(nw,ne),min(sw,se))),hi=max(m,max(max(nw,ne),max(sw,se)));if(hi-lo>max(.045,hi*.10)){vec2 d=vec2((nw+ne)-(sw+se),(nw+sw)-(ne+se));float r=1./(min(abs(d.x),abs(d.y))+max((nw+ne+sw+se)*.03,.008));d=clamp(d*r,-6.,6.)*p;
   vec3 A=.5*(texture(a,uv-d*.1667).rgb+texture(a,uv+d*.1667).rgb),B=A*.5+.25*(texture(a,uv-d*.5).rgb+texture(a,uv+d*.5).rgb);float lb=lu(B);c=mix(c,(lb<lo||lb>hi)?A:B,aa);}}
 c/=n;
 if(bloom>0.)c+=texture(bl,uv).rgb*bloom*.55;
 c*=expo;vec2 q=uv-.5;c*=1.-vig*dot(q,q)*1.6;
 vec3 g=raw>.5?clamp(c,0.,1.):aces(c*.85);g=pow(g,vec3(1./2.2));g*=fade;
 float r=texelFetch(gr,(I+ivec2(int(seed)*197,int(seed)*331))&511,0).r-.5;g+=r*.022*(1.-.5*g);o=vec4(g,1.);}''')
HAL=[(0.5,0.333),(0.25,0.667),(0.75,0.111),(0.125,0.444),(0.625,0.778),(0.375,0.222),(0.875,0.556),(0.0625,0.889)]
_g=np.random.default_rng(3).random((2,512,512)).sum(0)*.5;GRN=ctx.texture((512,512),1,(_g*255).astype('u1').tobytes());GRN.filter=(moderngl.NEAREST,moderngl.NEAREST)
def frame(draw,t,n=4,shutter=.5/24,expo=1,vig=.5,fade=1,raw=0,bloom=0,seed=0,aa=None):
    """draw(t,jitter) рисует в main.fbo; n подкадров дают сглаживание и смаз"""
    acc.fbo.use();ctx.clear(0,0,0,0)
    for i in range(n):
        SUB[0]=i;j=(HAL[i%8][0]-.5,HAL[i%8][1]-.5)
        main.fbo.use();ctx.viewport=(0,0,W,H);draw(t+shutter*(i/n),j)
        acc.fbo.use();ctx.disable(moderngl.DEPTH_TEST|moderngl.CULL_FACE);ctx.enable(moderngl.BLEND);ctx.blend_func=moderngl.ONE,moderngl.ONE
        main.tex.use(0);P_ADD['a']=0;Q_ADD.render();ctx.disable(moderngl.BLEND)
    if bloom>0: bloomp(n)
    out.use();ctx.viewport=(0,0,W,H);acc.tex.use(0);GRN.use(14);setu(P_FIN,gr=14,bl=1,a=0,n=float(n),expo=float(expo),seed=float(seed%997),vig=float(vig),fade=float(fade),raw=float(raw),bloom=float(bloom),aa=float((.85 if n<2 else .5 if n<3 else 0.) if aa is None else aa));acc.tex.filter=(moderngl.LINEAR,moderngl.LINEAR);Q_FIN.render()
    return np.frombuffer(out.read(components=3),'u1').reshape(H,W,3)[::-1]
class Enc:
    def __init__(s,path,crf=14):
        s.p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-c:v','libx264','-preset','veryfast','-crf',str(crf),'-pix_fmt','yuv420p',path],stdin=subprocess.PIPE)
    def add(s,a): s.p.stdin.write(a.tobytes())
    def end(s): s.p.stdin.close();s.p.wait()
def save(a,p):
    from PIL import Image;Image.fromarray(a).save(p,quality=92)
def tex(img,mip=True,srgb=False,rep=False):
    a=np.asarray(img)
    if a.ndim==2:a=a[...,None]
    dt={'uint8':'f1','float32':'f4','float16':'f2','uint16':'u2'}[a.dtype.name]
    a=np.ascontiguousarray(a[::-1])
    t=ctx.texture((a.shape[1],a.shape[0]),a.shape[2],a.tobytes(),dtype=dt,alignment=1)
    if mip:t.build_mipmaps();t.filter=(moderngl.LINEAR_MIPMAP_LINEAR,moderngl.LINEAR);t.anisotropy=8
    t.repeat_x=t.repeat_y=rep;return t

# плиточный шум: один запрос к текстуре вместо 24 хешей; период 32 клетки
_NF=__file__.rsplit('/',1)[0]+'/noise.npy'
def _fbt():
    import os
    if os.path.exists(_NF): return np.load(_NF)
    P,N=32,2048;y,x=np.mgrid[0:N,0:N]/N*P;h=np.random.default_rng(5);s=0.;a=.5;px,py=x,y
    for i in range(6):
        g=h.random((P,P));ix,iy=np.floor(px),np.floor(py);fx,fy=px-ix,py-iy;q=lambda f:f**3*(f*(f*6-15)+10);fx,fy=q(fx),q(fy);ix,iy=ix.astype(int)%P,iy.astype(int)%P;jx,jy=(ix+1)%P,(iy+1)%P
        s=s+a*((g[iy,ix]*(1-fx)+g[iy,jx]*fx)*(1-fy)+(g[jy,ix]*(1-fx)+g[jy,jx]*fx)*fy);a*=.5;px,py=2*px-py+7,px+2*py+3
    s=(s*65535).astype('u2');np.save(_NF,s);return s
_n=(_fbt()/65535.).astype('f2');NTX=ctx.texture((2048,2048),1,_n.tobytes(),dtype='f2');NTX.build_mipmaps();NTX.filter=(moderngl.LINEAR_MIPMAP_LINEAR,moderngl.LINEAR);NTX.repeat_x=NTX.repeat_y=True
FBM='uniform sampler2D ntx;float fbm(vec2 p){return texture(ntx,p/32.).r*1.14-.055;}\n' # NTX всегда на месте 15
# плитка уклонов одиночного шума (период 64): grv(p) = (d/dx, d/dy) с тем же шагом .35, что раньше
def _grt():
    P,N=64,1024;y,x=np.mgrid[0:N,0:N]/N*P;g=np.random.default_rng(9).random((P,P)).astype('f4');q=lambda f:f**3*(f*(f*6-15)+10)
    def v(x,y):
        ix,iy=np.floor(x),np.floor(y);fx,fy=q(x-ix),q(y-iy);ix,iy=ix.astype(int)%P,iy.astype(int)%P;jx,jy=(ix+1)%P,(iy+1)%P;return (g[iy,ix]*(1-fx)+g[iy,jx]*fx)*(1-fy)+(g[jy,ix]*(1-fx)+g[jy,jx]*fx)*fy
    return np.dstack([v(x+.35,y)-v(x-.35,y),v(x,y+.35)-v(x,y-.35)]).astype('f2')
GTX=ctx.texture((1024,1024),2,_grt().tobytes(),dtype='f2');GTX.build_mipmaps();GTX.filter=(moderngl.LINEAR_MIPMAP_LINEAR,moderngl.LINEAR);GTX.repeat_x=GTX.repeat_y=True
GRV='uniform sampler2D gtx;vec2 grv(vec2 p){return texture(gtx,p/64.).rg;}\n' # GTX на месте 13

# буфер геометрии: мелкая сетка пишет только координаты, свет считается один раз на пиксель
class GBuf:
    def __init__(s,k=2):
        s.t=[ctx.texture((W,H),4,dtype='f4') for _ in range(k)]
        for t in s.t: t.filter=(moderngl.NEAREST,moderngl.NEAREST)
        s.fbo=ctx.framebuffer(s.t,main.depth)
    def begin(s):
        s.fbo.use();ctx.viewport=(0,0,W,H);ctx.disable(moderngl.DEPTH_TEST|moderngl.BLEND);P_CLR['k'].value=0.;(P_CLR2 if len(s.t)>1 else P_CLR);(Q_CLR2 if len(s.t)>1 else Q_CLR).render();ctx.enable(moderngl.DEPTH_TEST)
    def end(s,at=11):
        main.fbo.use();ctx.disable(moderngl.DEPTH_TEST|moderngl.BLEND);[t.use(at+i) for i,t in enumerate(s.t)]
P_CLR,Q_CLR=quad('#version 330\nlayout(location=0) out vec4 o;uniform float k;void main(){o=vec4(k);}')
P_CLR2,Q_CLR2=quad('#version 330\nlayout(location=0) out vec4 o;layout(location=1) out vec4 o1;void main(){o=o1=vec4(0.);}')

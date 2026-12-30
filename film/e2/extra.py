# наложения: дождь и снег
from core import *
_R=[None];_S=[None]
def over(p,q,**k):
    ctx.disable(moderngl.DEPTH_TEST);ctx.enable(moderngl.BLEND);ctx.blend_func=moderngl.ONE,moderngl.ONE_MINUS_SRC_ALPHA;setu(p,**k);q.render();ctx.disable(moderngl.BLEND)
def rain(t,k=1.):
    if _R[0] is None: _R[0]=quad('''#version 330
in vec2 uv;out vec4 o;uniform float tm,k;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){float a=0.;for(int i=0;i<4;i++){float s=1.+float(i)*.75;vec2 p=uv*vec2(1.7778,1.)*vec2(105.,2.6)*s;p.x+=p.y*.55;p.y+=tm*(9.-float(i)*.9);float c=floor(p.x);p.y+=h(vec2(c,float(i)))*17.;float r=h(vec2(c,floor(p.y)+31.*float(i)));vec2 f=fract(p);a+=step(.74,r)*smoothstep(.5,.0,abs(f.x-.5))*smoothstep(0.,.5,f.y)*smoothstep(1.,.75,f.y)*(.15/s);}a*=k;o=vec4(vec3(.42,.46,.52)*a,a*.6);}''')
    over(*_R[0],tm=float(t),k=float(k))
def snow(t,k=1.,wind=.25,warm=(.62,.64,.68)):
    """хлопья в восьми слоях глубины: ближние крупные и мягкие, дальние мелкие; k густота 0..1.5"""
    if _S[0] is None: _S[0]=quad('''#version 330
in vec2 uv;out vec4 o;uniform float tm,k,wind;uniform vec3 warm;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){float A=0.;for(int i=0;i<8;i++){float z=1.2+float(i)*float(i)*.16+float(i)*.35;float fi=float(i);float N=4.2*z;vec2 p=(uv-.5)*vec2(1.7778,1.)*N;p.y+=tm*1.55+fi*7.3;p.x-=tm*wind*1.5+sin(tm*.5+fi*2.1+p.y*.35)*.35+fi*3.7;
  vec2 c=floor(p);float r=h(c+fi*17.);if(r>.62*k)continue;vec2 q=fract(p)-.5-(vec2(h(c+3.1+fi),h(c+9.7+fi))-.5)*.55;q.x+=.10*sin(tm*(1.+r*2.)+r*40.);q=vec2(q.x+q.y*wind*.16,q.y*.80);
  float R=(.028+.030*h(c+5.3+fi))*(i<2?1.5:1.);float sf=i<2?.95:.55;float d=length(q);float b=smoothstep(R,R*(1.-sf),d);A+=b*(i<1?.30:i<2?.42:mix(.85,.35,fi/8.));}
 A=min(A,.92);o=vec4(warm*A,A*.75);}''')
    over(*_S[0],tm=float(t),k=float(k),wind=float(wind),warm=tuple(float(x) for x in warm))

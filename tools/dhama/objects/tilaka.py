"""Тилака ИСККОН по замерам. Ширина по внешним краям = 1. Замеры: линия 0,185 (по фото 0,14–0,23); до переносицы 3,2 (3,2–3,9); лист 1,9 (1,9–2,25), шириной 0,9."""
import math
T,L,F=.185,3.2,1.9
def cub(p0,p1,p2,p3,n=24): return [tuple((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d for a,b,c,d in zip(p0,p1,p2,p3)) for t in [i/n for i in range(1,n+1)]]
def segs(T=T,L=L,F=F,waist=.0):
    h=.5; i=h-T; r=i  # внутренний просвет, внизу полукруг
    # внешний контур справа сверху вниз, затем лист до острия
    out=[('M',(i+T/2,0)),('C',(h-.02,0),(h,.05),(h,.16)),('L',(h,L-.25)),
         ('C',(h,L+.02),(.42,L+.1),(.42,L+.34)),
         ('C',(.42,L+.46),(.45,L+.56),(.45,L+.74)),
         ('C',(.45,L+1.28),(.2,L+1.7),(0,L+F))]
    inn=[('C',(i+.02,0),(i,.05),(i,.16)),('L',(i,L-r*.35)),('C',(i,L+r*.25),(i*.58,L+r*.62),(0,L+r*.62))]
    return out,inn
def path(k=1,**a):
    o,n=segs(**a); f=lambda p,s=1:f'{p[0]*s*k:.2f} {p[1]*k:.2f}'
    d='M'+f(o[0][1])
    for s in o[1:]: d+=s[0]+' '.join(f(p) for p in s[1:])
    # вверх по левой стороне
    pts=[o[0][1]]+[s[-1] for s in o[1:]]
    for j in range(len(o)-1,0,-1):
        s=o[j]; e=pts[j-1]
        d+=('L'+f(e,-1)) if s[0]=='L' else 'C'+' '.join(f(p,-1) for p in (s[2],s[1],e))
    # левый внутренний край вниз, дно, правый вверх
    q=[o[0][1]]+[s[-1] for s in n]
    for s in n: d+=s[0]+' '.join(f(p,-1) for p in s[1:])
    for j in range(len(n),0,-1):
        s=n[j-1]; e=q[j-1]; d+=('L'+f(e)) if s[0]=='L' else 'C'+' '.join(f(p) for p in (s[2],s[1],e))
    return d+'Z'
def poly(**a):
    o,n=segs(**a); P=[]; c=o[0][1]
    def run(c,s):
        if s[0]=='L': return [(c[0]+(s[1][0]-c[0])*t/40,c[1]+(s[1][1]-c[1])*t/40) for t in range(1,41)]
        return cub(c,*s[1:])
    R=[c]
    for s in o[1:]: R+=run(R[-1],s)
    I=[c]
    for s in n: I+=run(I[-1],s)
    neg=lambda q:[(-x,y) for x,y in q]
    return R+neg(R)[::-1]+neg(I)+I[::-1]
if __name__=='__main__':
    print(path(20))

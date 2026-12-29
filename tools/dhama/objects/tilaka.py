"""Тилака ИСККОН по замерам. Ширина по внешним краям = 1. Замеры: линия 0,185 (по фото 0,14–0,23); до переносицы 3,2 (3,2–3,9); лист 1,9 (1,9–2,25), шириной 0,9; кверху шире в 1,17, как на лбу Шрилы Прабхупады."""
import math
T,L,F=.185,3.2,1.9
def cub(p0,p1,p2,p3,n=24): return [tuple((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d for a,b,c,d in zip(p0,p1,p2,p3)) for t in [i/n for i in range(1,n+1)]]
def segs(T=T,L=L,F=F,waist=.0):
    h=.47; u=.55; i=h-T; v=u-T; r=i  # низ линий и верх: кверху чуть расходятся, как на лбу Шрилы Прабхупады; просвет внизу полукругом
    out=[('M',(u-T/2,0)),('C',(u-.03,0),(u,.05),(u,.15)),('C',(u-.005,L*.35),(h,L*.62),(h,L-.22)),
         ('C',(h,L+.0),(.35,L+.1),(.35,L+.3)),
         ('C',(.35,L+.44),(.45,L+.56),(.45,L+.82)),
         ('C',(.45,L+1.24),(.2,L+1.62),(0,L+F))]
    inn=[('C',(v+.03,0),(v,.05),(v,.15)),('C',(v-.005,L*.35),(i,L*.62),(i,L-r*.45)),('C',(i,L+r*.12),(i*.58,L+r*.5),(0,L+r*.5))]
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

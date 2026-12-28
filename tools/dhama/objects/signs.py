"""Знаки семи частей: шесть рисунков владельца с iskcone.com (контуры не тронуты) и один дорисованный, тилака, из форм его же лотоса.
Все на одном поле 120 на 88 с одной нижней линией: размер в ряду задаёт поле, а не рамка рисунка."""
import re,io,sys,os
import cairosvg,numpy as np
from PIL import Image
P='/home/claude/iskcon/apps/web/public/'; O='/tmp/w/his/out/'
W,H,LOW=120,88,84.6
def paths(f):
    s=open(f).read(); return re.findall(r'<path[^>]*?\sd="([^"]*)"',s,re.S)
def short(d,q=1): return re.sub(r'-?\d+\.\d+',lambda m:(f'{float(m[0]):.{q}f}'.rstrip('0').rstrip('.')) or '0',d)
def ras(inner,vb,w=1200):
    x,y,a,b=vb; return np.array(Image.open(io.BytesIO(cairosvg.svg2png(bytestring=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {a} {b}" fill="#fff">{inner}</svg>'.encode(),output_width=w))))[:,:,3]
def box(inner,vb):
    A=ras(inner,vb)>90; k=vb[2]/1200; y,x=np.where(A); return vb[0]+x.min()*k,vb[1]+y.min()*k,vb[0]+(x.max()+1)*k,vb[1]+(y.max()+1)*k
own=lambda n,q=1:''.join(f'<path fill-rule="evenodd" d="{short(d,q)}"/>' for d in paths(P+n+'.svg'))
# тилака: два лезвия прямы изнутри и сходят на остриё вверху, как средние лепестки его лотоса; лист — капля того же лотоса
def tilaka(g=13,s=9.4,deep=55,leaf=(24.5,38)):
    o=g+s; a,b=leaf
    u=f'M{-g} 0L{-g} {deep-9}C{-g} {deep-1.5} {-g*.62} {deep+2.6} 0 {deep+2.6}C{g*.62} {deep+2.6} {g} {deep-1.5} {g} {deep-9}L{g} 0C{g+s*.55} 9 {o} 21 {o} 34L{o} {deep-10}C{o} {deep+4} {g+1.2} {deep+12.4} 0 {deep+12.4}C{-g-1.2} {deep+12.4} {-o} {deep+4} {-o} {deep-10}L{-o} 34C{-o} 21 {-g-s*.55} 9 {-g} 0Z'
    t=deep+16.4; h=b-2; w=a/2
    # капля: округлая сверху, остриё внизу
    l=f'M0 {t}C{w*.66} {t} {w} {t+h*.2} {w} {t+h*.42}C{w} {t+h*.7} {w*.3} {t+h*.82} 0 {t+h}C{-w*.3} {t+h*.82} {-w} {t+h*.7} {-w} {t+h*.42}C{-w} {t+h*.2} {-w*.66} {t} 0 {t}Z'
    return f'<path d="{short(u,2)}"/><path d="{short(l,2)}"/>'
pr=paths(P+'prabhupada.svg')
neg=own('prabhupada')
# на белой странице iskcone.com свет в портрете белый, тень чёрная; на чёрной странице должно быть так же, иначе лицо выходит негативом: контуры те же, залит свет
pos=neg.replace('"/>','M42.42 535.27a496.22 496.22 0 1 0 992.44 0a496.22 496.22 0 1 0 -992.44 0Z"/>')
S={ # имя: (рисунок, поле исходника, высота, поправка по низу)
 'dhama':(own('vraj'),(0,0,1080,1080),72,.7),
 'now':(own('bbt'),(-10,-10,1100,1100),72,.7),
 'lineage':(pos if '--pos' in sys.argv else neg,(0,0,1080,1080),72,.7),
 'unprecedented':(''.join(f'<path d="{short(d,2)}"/>' for d in paths('/tmp/w/his/06.svg') if len(d)>60),(-2,-2,104,104),83,.6),
 'here':(own('gauranga'),(-10,-10,1100,1100),83,.6),
 'home':(own('iskcon'),(-5,-5,870,540),66,.4),
 'everyone':(tilaka(),(-60,-5,120,120),80,.6)}
def make():
    for n,(s,vb,h,low) in S.items():
        a,b,c,d=box(s,vb); k=h/(d-b); t=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" fill="#fff"><g transform="translate({W/2-(a+c)/2*k:.3f} {LOW+low-d*k:.3f}) scale({k:.5f})">{s}</g></svg>'
        open(O+n+'.svg','w').write(t); print(n,len(t),round((c-a)*k,1),h, 'доля белого',round((ras(s,vb)>90).mean()*vb[2]*vb[3]*k*k/72**2,2))
make()

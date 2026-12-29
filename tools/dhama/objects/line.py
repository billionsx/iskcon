import math,io,cairosvg
from PIL import Image,ImageDraw,ImageFont
f=lambda v:f"{v:.2f}".rstrip('0').rstrip('.')
def svg(body,w=1.5): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" fill="none" stroke="#f5f5f7" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round">{body}</svg>'
# мриданга: тело вращения, две кубики, три дуги одного наклона
def mridanga():
    xl,xr,hl,hr=-15.2,16.4,8.6,5.4; kl,kr=.42,.42
    # профиль: кубика от левого обода к правому
    P=[(xl,hl),(-8.2,14.6),(4.6,13.2),(xr,hr)]
    def B(t): u=1-t; return tuple(u**3*P[0][i]+3*u*u*t*P[1][i]+3*u*t*t*P[2][i]+t**3*P[3][i] for i in(0,1))
    top=f"M{f(xl)} {f(-hl)}C{f(P[1][0])} {f(-P[1][1])} {f(P[2][0])} {f(-P[2][1])} {f(xr)} {f(-hr)}"
    bot=f"A{f(hr*kr)} {f(hr)} 0 0 1 {f(xr)} {f(hr)}C{f(P[2][0])} {f(P[2][1])} {f(P[1][0])} {f(P[1][1])} {f(xl)} {f(hl)}"
    b=f'<path d="{top}{bot}"/><ellipse cx="{f(xl)}" cy="0" rx="{f(hl*kl)}" ry="{f(hl)}"/><ellipse cx="{f(xl)}" cy="0" rx="{f(hl*kl*.36)}" ry="{f(hl*.36)}" fill="#f5f5f7" stroke="none"/>'
    x,y=B(.885); b+=f'<path d="M{f(x)} {f(-y)}A{f(y*kr)} {f(y)} 0 0 1 {f(x)} {f(y)}"/>'
    for q in(-.3,.42):   # два ремня вдоль бочки: доля высоты сохраняется от обода до кольца
        X0=xl+hl*kl*math.sqrt(1-q*q); X1=x+y*kr*math.sqrt(1-q*q); c=[(X0,q*hl),(-6.4,q*14.4),(6.6,q*12.8),(X1,q*y)]
        b+='<path d="M%s %sC%s %s %s %s %s %s"/>'%tuple(f(v) for p in c for v in p)
    return svg(f'<g transform="translate(21.6 22) rotate(-24)">{b}</g>')
def tilaka():
    # две ровные линии сходятся чашей на переносице, ниже лист туласи
    a=5; top=4.5; y=23
    u=f'M{f(22-a-.7)} {top}L{f(22-a)} {y}A{a} {a} 0 0 0 {f(22+a)} {y}L{f(22+a+.7)} {top}'
    l='M22 28C26.3 29.4 26.6 35 22 40.2C17.4 35 17.7 29.4 22 28Z'
    return svg(f'<path d="{u}"/><path d="{l}"/>')
def lotus():
    # пять лепестков из одной точки; дальний лепесток обрывается там, где его закрывает ближний
    c='M22 8.6C28 14.6 28.6 25.4 22 33.4C15.4 25.4 16 14.6 22 8.6Z'
    m='M26.5 16.6C28.9 14.4 31.4 13 34 12.4C36.4 21.4 31.6 30.6 22 33.4'
    o='M34.1 20.6C36.9 19.6 39.7 19.5 42.2 20.2C40.4 29.2 32.6 34.8 22 33.4'
    mir=lambda d:f'<g transform="translate(44 0) scale(-1 1)"><path d="{d}"/></g>'
    return svg(f'<path d="{c}"/><path d="{m}"/><path d="{o}"/>{mir(m)}{mir(o)}')
S={'mridanga':mridanga(),'tilaka':tilaka(),'lotus':lotus()}
if __name__=='__main__':
    for k,v in S.items(): open(f'/tmp/w/line/{k}.svg','w').write(v)
    im=Image.new('RGB',(1200,620),(0,0,0))
    for i,v in enumerate(S.values()):
        for h,x,y in((352,20+i*390,20),(44,40+i*100,420),(66,420+i*120,410),(24,860+i*60,430),(132,40+i*170,480)):
            p=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=v.encode(),output_height=h))); im.paste(p,(x,y),p)
    im.save('/tmp/w/line/a.png')

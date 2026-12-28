import subprocess; from PIL import Image,ImageDraw,ImageFont
F=lambda z,w='':ImageFont.truetype(subprocess.run(['fc-match','-f','%{file}','Inter:semibold' if w else 'Inter'],capture_output=True,text=True).stdout,z)
N=['temple','mridanga','book','beads','tilaka','lotus','conch']; T=['Что это','Почему сейчас','Как дошла до нас','Как проявилась','Кто здесь','Куда ведёт','К кому обращаемся']; g=(134,134,139)
import numpy as np
def cut(n):
    p=Image.open(f'r-{n}.png').convert('RGBA'); return p.crop(p.getbbox())
def scale(p,h): return min(h/p.height,1.22*h/p.width)   # одна высота у всех, одна нижняя линия
def put(s,h,x0,base,gap,names=True,fs=14,T=T):   # как у Apple: ширина места по имени или предмету, между местами ровно gap
    d=ImageDraw.Draw(s); f=F(fs,'b'); x=x0; out=[]
    for i,n in enumerate(N):
        p=cut(n); k=scale(p,h); q=p.resize((max(1,round(p.width*k)),max(1,round(p.height*k))),3); L=T[i].split('|'); w=max(q.width,max(d.textlength(l,font=f) for l in L) if names else 0); cx=x+w/2
        s.paste(q,(round(cx-q.width/2),base-q.height),q); out.append((n,q.width,q.height,round(w)))
        if names:
            for r,l in enumerate(L): d.text((cx,base+10+r*18),l,font=f,fill=(245,245,247),anchor='ma')
        x+=w+gap
    return out
if __name__=='__main__':
    s=Image.new('RGB',(1440,900),(0,0,0)); d=ImageDraw.Draw(s); ap=Image.open('/tmp/w/apple/row.png').convert('RGB'); ap=ap.resize((1440,int(ap.height*1440/ap.width)),3); s.paste(ap.crop((0,335,1440,460)),(0,34)); d.text((90,10),'apple.com, MacBook, один к одному',font=F(13),fill=g)
    d.text((90,190),'Махабхава Дхама, MacBook, один к одному',font=F(13),fill=g); print(put(s,66,90,300,40))
    d.text((90,380),'iPhone, один к одному: ряд листается, четвёртый предмет виден наполовину',font=F(13),fill=g)
    ph=Image.new('RGB',(390,140),(0,0,0)); put(ph,66,24,80,40,T=['Что это','Почему|сейчас','Как дошла|до нас','Как|проявилась','','','']); s.paste(ph,(90,410)); d.rectangle((89,409,480,550),outline=(60,60,64))
    d.text((90,590),'крупно',font=F(13),fill=g); put(s,176,90,830,30,False); s.save('row.png')

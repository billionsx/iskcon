# два лотоса на одной воде: кадры из объёма в картины сцены. Вода у верхнего и нижнего края продолжена и уходит в темноту, иначе видна рамка снимка
from PIL import Image,ImageFilter
import numpy as np
D='/mnt/project-files/dhama-shots/'; W='/tmp/build/apps/web/src/dhama/worlds/'
sm=lambda x:(lambda k:k*k*(3-2*k))(np.clip(x,0,1))
def grow(im,top,bot,pad=620):   # top, bot — сколько строк у края занято одной водой
    a=np.asarray(im); t=np.pad(a[:top],((pad,0),(0,0),(0,0)),mode='symmetric')[:pad]; b=np.pad(a[-bot:],((0,pad),(0,0),(0,0)),mode='symmetric')[-pad:]
    s=np.concatenate([t,a,b]); soft=np.asarray(Image.fromarray(s).filter(ImageFilter.GaussianBlur(26))).astype('f'); h=len(s); y=np.arange(h)
    k=sm(np.maximum((pad+top*.8-y)/(top*.8),(y-(h-pad-bot*.8))/(bot*.8)))[:,None,None]; s=s*(1-k)+soft*k
    m=sm(y/(pad*1.02))*sm((h-1-y)/(pad*1.02)); return Image.fromarray((s*(m**1.5)[:,None,None]).astype('u1')),pad
L=.168
def desk(im,pad):
    C=Image.new('RGB',(2880,1800)); k=.53*2880/((1-L)*im.width); i=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS); C.paste(i,(2880-i.width,round(900-i.height/2))); return C
def phone(im,pad,l,r):
    C=Image.new('RGB',(1300,1650)); c=im.crop((round(l*im.width),0,round(r*im.width),im.height)); k=1300/c.width; c=c.resize((1300,round(c.height*k)),Image.LANCZOS); C.paste(c,(0,round(825-c.height/2))); return C
if __name__=='__main__':
    for n,f,t,b,l,r in (('vraja','Врадж, золотой живой лотос, Mac',120,60,.14,.986),('nava','Навадвипа, живой лотос на рассвете, Mac',110,44,.152,1.0)):
        g=grow(Image.open(D+f+'.jpg').convert('RGB'),t,b); desk(*g).save(W+n+'-d.webp',quality=80,method=6); phone(*g,l,r).save(W+n+'-m.webp',quality=80,method=6)

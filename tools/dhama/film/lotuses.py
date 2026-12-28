import sys
from PIL import Image
import numpy as np
D='/mnt/project-files/dhama-shots/'; W='/tmp/build/apps/web/src/dhama/worlds/'
sm=lambda x:(lambda k:k*k*(3-2*k))(np.clip(x,0,1))
V=Image.open(D+'Врадж, золотой живой лотос, Mac.jpg').convert('RGB');N=Image.open(sys.argv[1] if len(sys.argv)>1 else D+'Навадвипа с главными мандирами, дворы в земле.jpg').convert('RGB')
def mask(im,cx,cy,rx,ry,soft,top,bot):
    a=np.asarray(im).astype('f');h,w=a.shape[:2];Y,X=np.mgrid[0:h,0:w];d=np.hypot((X/w-cx)/rx,(Y/h-cy)/ry);m=1-sm((d-1)/soft);y=Y/h;m=m*sm(y/top)*sm((1-y)/bot);return Image.fromarray((a*m[...,None]).astype('u1'))
def desk(im,l,r):
    C=Image.new('RGB',(2880,1800));k=.515*2880/((r-l)*V.width);i=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS);C.paste(i,(round(.47*2880-l*V.width*k),round((1800-i.height)/2)));return C
def phone(im,l,r,cy):
    C=Image.new('RGB',(1300,1650));c=im.crop((round(l*im.width),0,round(r*im.width),im.height));k=1300/c.width;c=c.resize((1300,round(c.height*k)),Image.LANCZOS);C.paste(c,(0,round(cy-c.height/2)));return C
v=mask(V,.565,.5,.6,.9,.3,.09,.09);desk(v,.168,.958).save(W+'vraja-d.webp',quality=80,method=6);phone(v,.140,.986,825).save(W+'vraja-m.webp',quality=80,method=6)
desk(mask(N,.63,.47,.29,.36,.55,.16,.16),.27,.965).save(W+'nava-d.webp',quality=78,method=6);phone(mask(N,.615,.48,.40,.34,.62,.16,.16),.265,.97,825).save(W+'nava-m.webp',quality=78,method=6)
S=Image.new('RGB',(2000,1400))
for i,f in enumerate(['vraja-d','nava-d']): S.paste(Image.open(W+f+'.webp').resize((1060,663)),(0,i*670))
for i,f in enumerate(['vraja-m','nava-m']): S.paste(Image.open(W+f+'.webp').resize((520,660)),(1220,i*670))
S.save('/tmp/w/t.jpg')

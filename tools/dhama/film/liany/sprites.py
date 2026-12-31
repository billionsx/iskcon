# Рисунки золотой чампы для арки первого экрана: python3 sprites.py -- vid=champa out=/home/user/w/L/spr spp=48
import sys,os
A_={x.split('=',1)[0]:x.split('=',1)[1] for x in sys.argv[sys.argv.index('--')+1:]}; A_['sh']='BC'; os.makedirs(A_['out'],exist_ok=True); os.makedirs('/home/user/w/tmp_spr/',exist_ok=True); sys.argv=sys.argv[:sys.argv.index('--')+1]+[f'{k}={v}' for k,v in A_.items()]+['w=600','h=600']
s=open('/home/user/w/L/film.py').read(); s=s.split("def node(m,t")[0].replace("SH=A_['sh']","SH='BC'").replace("KEYS=[int(x) for x in A['keys'].split(',')]","KEYS=[]").replace("SH=A['sh']","SH='BC'")
exec(s); import lib
S.render.film_transparent=True; F=np.array([0,-1.,0]); X=np.array([1.,0,0]); Z=np.array([0,0,1.])
area((-5,-6,6),(0,0,0),3,900,(1.,.95,.86)); area((5,-4,-2),(0,0,0),4,160,(.80,.90,1.)); area((3,6,5),(0,0,0),3,900,(1.,.88,.62)); world((.03,.035,.03),.5); M_=creeper_mats()
def alpha():
    import OpenEXR; p=lib.OUT.replace('.png','.exr') if 0 else S.render.filepath
    for C in [c.channels for c in OpenEXR.File(p).parts]:
        for k_,v in C.items():
            if 'Combined' in k_ and (v.pixels.ndim==3 and v.pixels.shape[-1]==4 or k_.endswith('.A')): return np.clip((v.pixels[...,3] if v.pixels.ndim==3 else v.pixels).astype('f4'),0,1)
def shot(name,make,cx=0.,cz=0.,span=1.,seed=1):
    lib.OUT=A_['out']+f'/{name}.png'; G=Geo(); make(G,np.random.default_rng(seed)); ob=put(G.mesh('spr',M_)); camera(S,(cx,-14,cz),(cx,0,cz),36*14/span/1.0,(0,0),0,14); rgb,pos,dep=render(S,5,3,6,.03); al=alpha(); a=np.minimum(rgb,30); tone(S,a/np.maximum(al,1e-3)[...,None],.70); im=cv2.imread(lib.OUT); cv2.imwrite(lib.OUT,np.dstack([im,(al*255+.5).astype('u1')])); bpy.data.objects.remove(ob); print(name,flush=True)

O=lambda x,z,y=0.: np.array([x,y,z],float)
def leaf_(tilt,droop): return lambda G,R: (vleaf(G,O(-.40,0),nrm(X+Z*.02+F*-.06),nrm(F+Z*tilt),.74,R,2),tube(G,np.array([[-.47,0,-.004],[-.44,0,-.002],[-.40,0,0]]),np.array([.011,.009,.007]),7,1))
if VID=='champa':
    for i,(tl,sd) in enumerate([(.45,3),(-.35,8),(.15,21)]): shot(f'leaf{i}',leaf_(tl,0),seed=sd)
    shot('young',lambda G,R:(vleaf(G,O(-.40,0),nrm(X),nrm(F+Z*1.3),.72,R,2),tube(G,np.array([[-.47,0,-.004],[-.44,0,-.002],[-.40,0,0]]),np.array([.013,.011,.009]),7,1)),seed=5)
    shot('flower0',lambda G,R: vflower(G,O(0,-.02),nrm(F+Z*.35+X*.15),.37,R,2),seed=2)
    shot('flower1',lambda G,R: vflower(G,O(-.02,-.10),nrm(F*.75+Z*.9-X*.35),.37,R,2),seed=4)
    shot('flower2',lambda G,R: vflower(G,O(0,-.18),nrm(F*.35+Z*1.+X*.25),.38,R,2),seed=6)
    shot('bud',lambda G,R: (vbud(G,O(-.34,0),nrm(X+Z*.03),.44),tube(G,np.array([[-.47,0,-.01],[-.42,0,-.006],[-.33,0,0]]),np.array([.014,.013,.026]),8,1)),seed=1)
    shot('curl',lambda G,R: ntendril(G,O(-.46,-.05),nrm(X+Z*.1),.95,R,.011),seed=12)

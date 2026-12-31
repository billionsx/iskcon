# Лиана бимба (Coccinia grandis) по фотографиям: пятиугольный лист, белая звезда-колокольчик, алый плод на тонкой ножке, усики. 1 = 10 см.
from lib import *
def nrm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
# ---------- рисунки жилок ----------
def leaf_outline(a,r=None,k=1.):
    """радиус края листа по углу от главной жилки, начало у черешка"""
    d=np.abs((a+np.pi)%(2*np.pi)-np.pi)*180/np.pi
    x=np.array([0,7,20,33,45,58,70,86,100,117,132,148,162,172,180.]); y=np.array([1.,.915,.79,.735,.775,.86,.80,.70,.70,.75,.70,.58,.45,.30,.13])
    from scipy.interpolate import PchipInterpolator
    o=PchipInterpolator(x,y)(d); return o*(1+.016*np.abs(np.sin(a*23))**.7*(d<165))
VA=[0,.98,-.98,2.05,-2.05]; VL=[.97,.83,.83,.70,.70]
def leaf_tex(n=1024):
    g=np.linspace(-1.05,1.05,n); X,Y=np.meshgrid(g,g); V=np.zeros((n,n)); W_=np.zeros((n,n))
    def seg(x0,y0,x1,y1,w0,w1,am,bow=0.):
        nonlocal V
        P=np.linspace(0,1,14); xs=x0+(x1-x0)*P-bow*(y1-y0)*4*P*(1-P); ys=y0+(y1-y0)*P+bow*(x1-x0)*4*P*(1-P)
        for i in range(13):
            ax,ay,bx,by=xs[i],ys[i],xs[i+1],ys[i+1]; L2=(bx-ax)**2+(by-ay)**2; m=.05; u0,u1=np.searchsorted(g,[min(ax,bx)-m,max(ax,bx)+m]); v0,v1=np.searchsorted(g,[min(ay,by)-m,max(ay,by)+m]); x=X[v0:v1,u0:u1]; y=Y[v0:v1,u0:u1]; t=np.clip(((x-ax)*(bx-ax)+(y-ay)*(by-ay))/L2,0,1); d=np.hypot(x-ax-t*(bx-ax),y-ay-t*(by-ay)); w=w0+(w1-w0)*(i+.5)/13; V[v0:v1,u0:u1]=np.maximum(V[v0:v1,u0:u1],am*np.exp(-(d/w)**2))
    for a,L in zip(VA,VL):
        ex,ey=math.sin(a)*L,math.cos(a)*L; seg(0,0,ex,ey,.015,.005,1.)
        for t in np.arange(.22,.95,.13):
            for sd in(-1,1):
                b=a+sd*.80; l=.34*(1-t*.72)*L; bx,by=ex*t,ey*t; seg(bx,by,bx+math.sin(b)*l,by+math.cos(b)*l,.007,.003,.55,.10*sd)
                for q in(.4,.7): c=b-sd*.9; cx,cy=bx+math.sin(b)*l*q,by+math.cos(b)*l*q; seg(cx,cy,cx+math.sin(c)*l*.42,cy+math.cos(c)*l*.42,.004,.002,.30)
    cells=fbm(n,34,3,4); mott=fbm(n,6,5,9); return np.clip(V,0,1),mott,cells
def mats():
    V,m,c=leaf_tex(); V2=cv2.GaussianBlur(V.astype('f4'),(0,0),4)
    iv=img(np.stack([V,m,np.clip(.55+.5*(V2-.25*V)+.25*(c-.5),0,1)],-1),'bimba_leaf',False)
    def tx(M,im,uv='uv'): u=M.n('UVMap'); u.uv_map=uv; t=M.n('TexImage'); t.image=im; t.interpolation='Cubic'; M.l(u.outputs[0],t.inputs[0]); s=M.n('SeparateColor'); M.l(t.outputs[0],s.inputs[0]); return s
    out=[]
    # лист: тёмная живая зелень, светлые жилки, просвечивает
    M=Mat('bleaf'); s=tx(M,iv); g=M.n('NewGeometry'); oi=M.n('ObjectInfo'); r=M.math('FRACT',M.math('ADD',g.outputs['Random Per Island'],oi.outputs['Random'])); base=M.ramp(r,[(0,(.020,.055,.012)),(.45,(.034,.084,.016)),(.8,(.055,.115,.022)),(1,(.098,.150,.030))]); base=M.mix(M.math('MULTIPLY',s.outputs[1],.55),base,(.022,.060,.016)); col=M.mix(M.math('MULTIPLY',s.outputs[0],.62),base,(.17,.25,.075)); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=col,Roughness=M.math('ADD',.30,M.math('MULTIPLY',s.outputs[1],.22)),Specular_IOR_Level=.45,Normal=M.bump(s.outputs[2],.55,.02)); t=M.n('BsdfTranslucent'); M.l(M.mix(1.0,M.mix(M.math('MULTIPLY',s.outputs[0],.45),col,(.05,.10,.02)),(2.35,2.75,.95),'MULTIPLY'),t.inputs[0]); mx=M.n('MixShader'); mx.inputs[0].default_value=.42; M.l(p.outputs[0],mx.inputs[1]); M.l(t.outputs[0],mx.inputs[2]); out.append(M.out(mx.outputs[0]))
    # стебель и ножки
    M=Mat('bstem'); g=M.n('NewGeometry'); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=M.ramp(g.outputs['Random Per Island'],[(0,(.075,.125,.030)),(1,(.13,.175,.050))]),Roughness=.45,Subsurface_Weight=.15); out.append(M.out(p.outputs[0]))
    # лепесток: белый, продольные жилки, зеленоватое горло
    n=512; u=np.linspace(0,1,n)[:,None]; v=np.linspace(-1,1,n)[None]; ve=np.zeros((n,n))
    for q in(-.62,-.32,0,.32,.62): ve=np.maximum(ve,np.exp(-((v-q*(1-.45*u))/.030)**2)*(1-.55*u))
    ip=img(np.stack([ve,np.repeat(u,n,1),np.clip(.5+.30*ve+.35*(fbm(n,22,4,3)-.5),0,1)],-1),'bimba_petal',False)
    M=Mat('bpetal'); s=tx(M,ip); c=M.mix(M.math('MULTIPLY',s.outputs[0],.16),M.ramp(s.outputs[1],[(0,(.42,.52,.16)),(.20,(.72,.76,.55)),(.42,(.83,.83,.79)),(1,(.86,.86,.84))]),(.66,.71,.50)); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=c,Roughness=.55,Sheen_Weight=.25,Normal=M.bump(s.outputs[2],.5,.012)); t=M.n('BsdfTranslucent'); M.l(M.mix(1.0,c,(1.,.98,.90),'MULTIPLY'),t.inputs[0]); mx=M.n('MixShader'); mx.inputs[0].default_value=.38; M.l(p.outputs[0],mx.inputs[1]); M.l(t.outputs[0],mx.inputs[2]); out.append(M.out(mx.outputs[0]))
    # плод: алый, гладкий, с мелкой светлой искрой кожицы и зелёным плечиком у ножки
    fl=fbm(1024,90,2,5); fl=sm(fl,.74,.86)*.8; st=fbm(1024,7,4,8); ifr=img(np.stack([fl,np.repeat(np.linspace(0,1,1024)[:,None],1024,1),st],-1),'bimba_fruit',False)
    M=Mat('bfruit'); s=tx(M,ifr); g=M.n('NewGeometry'); oi=M.n('ObjectInfo'); r=M.math('FRACT',M.math('ADD',g.outputs['Random Per Island'],oi.outputs['Random'])); red=M.ramp(r,[(0,(.50,.012,.010)),(.6,(.62,.022,.012)),(1,(.70,.055,.018))]); red=M.mix(M.math('MULTIPLY',s.outputs[0],.30),red,(.80,.24,.13)); red=M.mix(M.ramp(M.math('ADD',s.outputs[1],M.math('MULTIPLY',s.outputs[2],.08)),[(.045,(1,1,1)),(.17,(0,0,0))]),red,(.36,.20,.030)); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=red,Roughness=.24,Specular_IOR_Level=.55,Coat_Weight=.35,Coat_Roughness=.08,Subsurface_Weight=.28,Subsurface_Scale=.05,Normal=M.bump(s.outputs[2],.08,.01)); p.inputs['Subsurface Radius'].default_value=(1.,.12,.06); out.append(M.out(p.outputs[0]))
    M=Mat('banther'); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=(.55,.50,.07),Roughness=.7,Subsurface_Weight=.2); out.append(M.out(p.outputs[0]))
    M=Mat('bbud'); s=tx(M,ip); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=M.ramp(s.outputs[1],[(0,(.10,.17,.035)),(.45,(.20,.28,.07)),(.8,(.62,.66,.42)),(1,(.74,.76,.62))]),Roughness=.5,Subsurface_Weight=.15); out.append(M.out(p.outputs[0]))
    return out   # 0 лист 1 стебель 2 лепесток 3 плод 4 тычинки 5 бутон
# ---------- части ----------
class Geo:
    def __init__(s): s.V=[];s.Q=[];s.U=[];s.M=[];s.n=0
    def grid(s,P,UV,mi,wrap=False):
        a,b=P.shape[:2]; ix=np.arange(a*b).reshape(a,b)+s.n; jx=np.roll(ix,-1,1) if wrap else None
        q=np.stack([ix[:-1],jx[:-1],jx[1:],ix[1:]],-1).reshape(-1,4) if wrap else np.stack([ix[:-1,:-1],ix[1:,:-1],ix[1:,1:],ix[:-1,1:]],-1).reshape(-1,4)
        s.V.append(P.reshape(-1,3)); s.U.append(np.broadcast_to(UV,P.shape[:2]+(2,)).reshape(-1,2)); s.Q.append(q); s.M.append(np.full(len(q),mi)); s.n+=a*b
    def mesh(s,name,mats):
        V=np.concatenate(s.V); Q=np.concatenate(s.Q); U=np.concatenate(s.U); m=quads(name,V,Q,mats,np.concatenate(s.M),True)
        u=m.uv_layers.new(name='uv'); vi=np.empty(len(m.loops),'i4'); m.loops.foreach_get('vertex_index',vi); u.data.foreach_set('uv',U[vi].astype('f4').ravel()); return m
def basis(f,up):
    """оси: x вбок, y вперёд, z от поверхности"""
    f=nrm(np.asarray(f,float)); x=nrm(np.cross(f,up)); return np.stack([x,f,np.cross(x,f)],0)
def tube(G,P,r,m=6,mi=1):
    P=np.asarray(P,float); d=nrm(np.gradient(P,axis=0)); n=np.array([.31,.2,.93]); fr=[]
    for t in d: n=nrm(n-t*(n@t)); fr.append((n,np.cross(t,n)))
    N_=np.array([f[0] for f in fr]); B=np.array([f[1] for f in fr]); a=np.linspace(0,2*np.pi,m,endpoint=False); r=np.broadcast_to(r,len(P)); G.grid(P[:,None]+(N_[:,None]*np.cos(a)[None,:,None]+B[:,None]*np.sin(a)[None,:,None])*r[:,None,None],np.zeros(2),mi,True)
def leaf(G,o,f,up,s,R,det=1):
    na,nr=(220,22) if det==2 else (56,7) if det else (30,4); a=np.linspace(-np.pi,np.pi,na+1); k=(np.linspace(0,1,nr+1)[1:] if 0 else np.linspace(.0,1,nr+1))
    rr=leaf_outline(a)[None]*k[:,None]; x=np.sin(a)[None]*rr; y=np.cos(a)[None]*rr
    ph=R.uniform(0,6.28,3); cup=R.uniform(.10,.24); z=-cup*(rr**2)*1.0+.045*np.sin(a*5+ph[0])[None]*rr**2+.03*np.sin(a*9+ph[1])[None]*rr**3
    for av in VA: da=np.abs((a-av+np.pi)%(2*np.pi)-np.pi); z-=.050*np.exp(-(da[None]*rr/.05)**2)*np.minimum(rr*3,1)     # лист сложен по жилкам
    z+=.16*np.abs(x)*R.uniform(.2,1.2)-.18*np.maximum(y,0)**2*R.uniform(.2,1.5)
    P=np.stack([x,y,z],-1)*s; G.grid(o+P@basis(f,up),np.stack([x/2.1+.5,y/2.1+.5],-1),0)
def flower(G,o,f,s,R,det=1,op=1.):
    """колокольчик, сросшийся до середины, пять острых долей"""
    B=basis(f,nrm(R.normal(size=3))); nu,nv=(12,8) if det else (6,4); u=np.linspace(0,1,nu+1)[:,None]; v=np.linspace(-1,1,nv+1)[None]
    for i in range(5):
        c=i*2*np.pi/5+R.normal()*.03; q_=np.clip((u-.46)/.54,0,1); w=np.where(u<.46,1.,(1-q_**1.55)*(1+.10*np.sin(np.pi*q_)))*np.pi/5+.004; ang=c+v*w; tw=R.uniform(-.10,.10)
        rad=(.16+.84*u**1.15)*(1+0*v); lift=.62*(1-np.exp(-u*2.6))*op-.42*u**3.2*R.uniform(.6,1.4); crease=.035*np.cos(v*np.pi*1.5)*u; rad=rad*(1-.05*np.abs(v)**2*(u>.44))
        P=np.stack([np.cos(ang)*rad,lift+crease+tw*v*u*u,np.sin(ang)*rad],-1)*s; G.grid(o+P@B,np.stack([v*.5+.5+0*u,u+0*v],-1),2)
    for i in range(3):
        a=i*2.1+R.uniform(0,1); t=np.linspace(0,1,5)[:,None]; q=np.array([math.cos(a)*.10,.30,math.sin(a)*.10])*s; c=o+(q*t+np.array([math.cos(a),0,math.sin(a)])*.05*s*t*t)@B; tube(G,c,np.array([.03,.03,.045,.06,.012])*s*1.3,5,4)
    t=np.linspace(0,1,5); c=o+(np.array([0,-.30,0])*s*t[:,None]+np.array([0,.03,0])*s)@B; tube(G,c,np.array([.19,.15,.10,.085,.05])*s,7,1)
    return o-.27*s*B[1]
def bud(G,o,f,s):
    f=nrm(f); t=np.linspace(0,1,8); r=.30*np.sin(np.pi*np.clip(t*.93+.05,0,1))**.8*(1-.35*t)*s; r[-1]=.002; P=o+f*t[:,None]*s*1.15; m=7; a=np.linspace(0,2*np.pi,m,endpoint=False); B=basis(f,[.2,.5,.8]); G.grid(P[:,None]+(np.cos(a)[None,:,None]*B[0]+np.sin(a)[None,:,None]*B[2])*(r[:,None]*(1+.12*np.cos(a*5))[None])[...,None],np.stack([np.zeros((8,m))+.5,np.repeat(t[:,None],m,1)],-1),5,True)
def fruit(G,o,s,R,det=1,f=(0,0,-1)):
    f=nrm(np.asarray(f,float)); n,m=(18,20) if det else (9,9); t=np.linspace(0,1,n); r=(np.sin(np.pi*np.clip(t,0,1))**.50*(.97+.10*t-.10*t**6)); r=r*.232*s; r[0]=.035*s; r[-1]=.012*s; bend=R.normal(size=3)*.05; P=o+(f*t[:,None]+bend*(t*(1-t))[:,None]*2)*s; a=np.linspace(0,2*np.pi,m,endpoint=False); B=basis(f,[.3,.8,.1]); G.grid(P[:,None]+(np.cos(a)[None,:,None]*B[0]+np.sin(a)[None,:,None]*B[2])*(r[:,None]*(1+.012*np.cos(a*5))[None])[...,None],np.stack([np.repeat((a/6.2832)[None],n,0),np.repeat(t[:,None],m,1)],-1),3,True)
    tube(G,o+f*np.linspace(-.05,.05,4)[:,None]*s,np.array([.030,.05,.085,.03])*s,7,1)
def tendril(G,o,f,L,R,r=.012):
    f=nrm(f); n=54; t=np.linspace(0,1,n); B=basis(f,nrm(R.normal(size=3))); turns=R.uniform(2.2,4.5); k=sm(t,.42,.62); a=turns*6.283*np.clip((t-.45)/.55,0,1); rad=.095*L*k*(1-.55*t)*R.uniform(.7,1.3); ax=np.where(t<.45,t,.45+(t-.45)*.42); dr=-.12*L*t*t
    P=o+f*(ax*L)[:,None]+B[0]*(rad*np.cos(a)-rad*0)[:,None]+B[2]*(rad*np.sin(a))[:,None]+np.array([0,0,1.])*dr[:,None]+B[0]*(.10*L*np.sin(t*2.6))[:,None]; tube(G,P,r*(1-.7*t),5)
def grow(G,path,R,r0=.030,r1=.010,step=.50,ls=.60,pf=.32,pr=.32,pt=.6,det=1,up=(0,0,1),sag=1.,tip=True,face=None,fl=0.,fs=1.):
    """лист, усик, цветок и плод в каждом узле, как у живой бимбы"""
    path=np.asarray(path,float); seg=np.linalg.norm(np.diff(path,axis=0),axis=1); L=np.r_[0,np.cumsum(seg)]; tot=L[-1]; tube(G,path,r0+(r1-r0)*L/tot,8 if det else 4); at=lambda q:np.array([np.interp(q,L,path[:,i]) for i in range(3)]); q=step*.4; side=R.uniform(0,6.28); up=np.asarray(up,float); fr=[]
    while q<tot-.02:
        k=q/tot; o=at(q); d=nrm(at(min(q+.05,tot))-at(max(q-.05,0))); side+=2.4+R.normal()*.3; a=nrm(np.cross(d,[.12,.33,.9])); b=np.cross(d,a); s_=a*math.cos(side)+b*math.sin(side); s_=nrm(s_+up*.35); sz=ls*R.uniform(.72,1.15)*(1 if k<.7 or not tip else 1-.78*(k-.7)/.3)
        # черешок и лист
        pl=sz*R.uniform(.45,.75); e=o+(s_*.85+up*.25+d*.2)*pl; t=np.linspace(0,1,6)[:,None]; c=o*(1-t)+e*t+up*(.12*pl*np.sin(np.pi*t)); tube(G,c,.014*(.6+.6*sz/ls)*(1-.2*t[:,0]),6 if det else 3)
        n_=up*1.0+R.normal(size=3)*.38+s_*.25+(np.asarray(face)*.75 if face is not None else 0); f=nrm(s_*.8+d*.35-up*.45*sag*R.uniform(.3,1.6)+R.normal(size=3)*.15); leaf(G,e,f,n_,sz,R,det)
        if R.random()<pt and det or R.random()<pt*.35: tendril(G,o,nrm(-s_*.6+d*.7+up*.4+R.normal(size=3)*.3),R.uniform(.7,1.4)*ls*2,R,.011*(1 if det else 1.5))
        w=R.random()
        if w<pf and k>.06:
            g_=nrm(-s_*.5+up*.75+R.normal(size=3)*.35+(np.asarray(face)*.9 if face is not None else 0)); l=R.uniform(.35,.62); h=o+g_*l+up*.10; b_=flower(G,h,g_,ls*R.uniform(.44,.56),R,det,R.uniform(.7,1.05)); t=np.linspace(0,1,6)[:,None]; tube(G,o*(1-t)**2+2*t*(1-t)*(o+g_*l*.35+up*.12)+b_*t*t,.011,5 if det else 3)
        elif w<pf+pr and .05<k<.86:
            g_=nrm(-s_*.8+R.normal(size=3)*.4+(np.asarray(face)*1.5 if face is not None else 0)); l=R.uniform(.20,.42); sF=ls*fs*R.uniform(.92,1.12); h=o+g_*l*.75-up*l*.55+up*fl+(np.asarray(face)*.30*(1 if det else 0) if face is not None else 0); t=np.linspace(0,1,7)[:,None]; tube(G,o*(1-t)**2+2*t*(1-t)*(o+g_*l*.85+up*.06)+h*t*t,.012,5 if det else 3); fruit(G,h,sF,R,det,-up+g_*.10)
        elif w<pf+pr+.22:
            for _ in range(R.integers(1,3)): g_=nrm(-s_*.4+up*.6+R.normal(size=3)*.6); l=R.uniform(.12,.30); tube(G,np.stack([o,o+g_*l*.6,o+g_*l]),.009,4); bud(G,o+g_*l,g_,ls*R.uniform(.28,.42))
        q+=step*R.uniform(.75,1.2)*(1 if k<.75 else .55)
    if tip: tendril(G,path[-1],nrm(path[-1]-path[-3]),.8*ls,R,.008)
    return G
if __name__=='__main__':
    S=start(); M=mats(); R=np.random.default_rng(5); G=Geo(); t=np.linspace(0,1,60)[:,None]
    for j,(x,sg) in enumerate(((-1.1,1),(1.3,-1))):
        p=np.concatenate([x+.9*sg*t**1.5+.22*np.cos(t*9+j*3),.5*j+.22*np.sin(t*9+j*3),-1.2+4.6*t-1.7*np.maximum(t-.6,0)**2*4],1); grow(G,p,R,face=(0,-1,.1))
    put(G.mesh('v',M)); sun(S,math.radians(25),math.radians(28),4.5,(1,.80,.58),.02); w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.45,.65,1); w.node_tree.nodes['Background'].inputs[1].default_value=.22
    d=bpy.data.lights.new('f','AREA'); d.energy=90; d.size=5; d.color=(1,.9,.8); o=bpy.data.objects.new('f',d); o.location=(-4,-6,4); o.rotation_euler=Vector((-4,-6,3)).to_track_quat('Z','Y').to_euler(); S.collection.objects.link(o)
    camera(S,(0,-9,1.2),(0,0,1.0),55); rgb,pos,dep=render(S,8,6); tone(S,bloom(rgb,2),float(A.get('ev',0)),look='AgX - Medium High Contrast')

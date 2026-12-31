# Лиана бхакти, один непрерывный фильм на 15 ступеней. Кадр n = ступень*24. sh=A (земля, семя), BC (ствол), D (всё дерево).
#   python3 film.py -- sh=BC keys=96,99 dir=/home/user/w/film w=896 h=1056 spp=14 th=2
import sys
A_={x.split('=',1)[0]:x.split('=',1)[1] for x in sys.argv[sys.argv.index('--')+1:]}; SH=A_['sh']; sys.argv.append('st='+{'A':'semya','BC':'plody','D':'maha'}[SH])
src=open('/home/user/w/L/tamala.py').read().split("exec(open(")[0].replace('RX=1.62 if PT else 2.35','RX=1.62'); exec(src)
exec(open('/home/user/w/L/nezh.py').read()); exec(open('/home/user/w/L/vidy.py').read()); exec(open('/home/user/w/L/tamala_st.py').read().split("def finish(")[0].replace("v,q=fl.leaves(P,d,r,sz,.40,.22); put(quads('tl',v,q,[TL]))","v,q=soft_leaves(P,d,r,sz,.40,.22); put(quads('tl',v,q,[TL],None,True))").replace("[(0,(.006,.022,.008)),(.5,(.012,.038,.012)),(.85,(.022,.058,.016)),(1,(.045,.085,.022))],.30,.24,.6,(1.7,1.9,.7),.6)","[(0,(.010,.026,.012)),(.5,(.018,.042,.016)),(.85,(.030,.060,.022)),(1,(.055,.085,.030))],.30,.34,.6,(1.7,1.7,.8),.45)").replace('k=np.hypot(x,y+1)>2.6','k=(np.hypot(x,y+1)>2.6)&(np.hypot(x-1.6,y+4.05)>1.75)').replace("[(0,(.008,.028,.006)),(.6,(.022,.055,.010)),(1,(.05,.08,.018))]","[(0,(.010,.022,.010)),(.6,(.022,.040,.016)),(1,(.046,.062,.026))]").replace('r.uniform(.45,1.2,len(x))','r.uniform(.45,1.2,len(x))*np.clip(np.hypot(x-1.4,y+4.6)/6,.30,1)'))
CM_=None; import lib,json; from scipy.interpolate import PchipInterpolator as PI
DIR=A.get('dir','/home/user/w/film')+'/'+SH+'/'; os.makedirs(DIR,exist_ok=True); KEYS=[int(x) for x in A['keys'].split(',')]
S.render.use_persistent_data=True; S.render.threads_mode='FIXED'; S.render.threads=int(A.get('th',4)); S.render.film_transparent=True
def ks(q,*p): x,y=zip(*p); y=np.array(y,float); return float(np.clip(PI(x,y)(np.clip(q,x[0],x[-1])),y.min(),y.max())) if len(p)>1 else y[0]
def kv(q,*p): x=[a for a,_ in p]; y=np.array([b for _,b in p],float); return PI(x,y)(np.clip(q,x[0],x[-1]))
# ---------- лиана, которая растёт: сетка одна, меняются только места точек ----------
class Vine:
    def __init__(s,path,out,name,mats=CM,t=(0,1),tf=None,tp=None,gfun=None,**k):
        """t — ступени, на которых проходит рост; tf, tp — когда раскрываются цветы и наливаются плоды (None: по возрасту узла)"""
        s.young=False; s.G=Geo(); s.tag=[]; s.path=path; s.t=t; s.tf=tf; s.tp=tp; s.gfun=gfun; s.build(path,out,**k); G=s.G; n=G.n
        s.V=np.concatenate(G.V).astype('f4'); s.O=np.zeros((n,3),'f4'); s.q=np.zeros(n,'f4'); s.k=np.zeros(n,'u1'); s.r=np.zeros(n,'f4'); s.ax=np.zeros((n,3),'f4'); s.C=np.zeros((n,3),'f4'); s.D=np.zeros((n,3),'f4')
        for a,b,k_,o,q,r,ax,c,d in s.tag: s.O[a:b]=o; s.q[a:b]=q; s.k[a:b]=k_; s.r[a:b]=r; s.ax[a:b]=ax; s.C[a:b]=c; s.D[a:b]=d
        s.me=G.mesh(name,mats); s.ob=put(s.me); s.last=None; G.V=G.Q=G.U=G.M=None
    def add(s,a,k,o,q,r=0,ax=(0,0,0),c=(0,0,0),d=(0,0,0)): s.tag.append((a,s.G.n,k,o,q,r,ax,c,d))
    def build(s,path,out,R=R,r0=.13,r1=.04,step=.95,ls=1.0,pf=.2,pr=.0,pt=.35,pb=.15,det=1,fs=1.,hang=False,tip=True,cam=None):
        G=s.G; L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]; tot=s.tot=L[-1]; s.L=L; rad=r0+(r1-r0)*(L/tot)**1.3
        def stem_(P,r,m,mi): a=G.n; tube(G,P,r,m,mi); s.tag.append((a,G.n,0,np.repeat(path,m,0),np.repeat(L,m),0,0,0,0))
        stem_(path,rad,14 if det==1 else 6,1)
        if r0>.055:
            d,N_,B=frame(np.asarray(path,float))
            for j in range(4 if det==1 else 2): a=L*(.85/max(r0*6,.6))+j*(1.571 if det==1 else 3.14)+.5*np.sin(L*1.3+j); stem_(path+(N_*np.cos(a)[:,None]+B*np.sin(a)[:,None])*(rad*.93)[:,None],rad*(.17+.07*np.sin(L*2.1+j*2)),5,6)
        at=lambda a,q:np.array([np.interp(q,L,a[:,i]) for i in range(3)]); q=step*.5; sd=1; up=np.array([0,0,1.])
        while q<tot-.05:
            k=q/tot; o=at(path,q); d=nrm(at(path,min(q+.1,tot))-at(path,max(q-.1,0))); n=nrm(at(out,q)); s_=nrm(np.cross(d,n))*sd; sd=-sd; o0=o; o=o+n*np.interp(q,L,rad)*.6
            if cam is not None: c_=nrm(cam-o); n=nrm(n+.25*c_*(n@c_>-.2))
            sz=ls*R.uniform(.72,1.18)*(1-(.75*max(k-.72,0)/.28 if tip else 0)); pl=sz*R.uniform(.5,.85); e=o+nrm(s_*.75+n*.55+up*(.30 if not hang else -.15)+R.normal(size=3)*.18)*pl; t=np.linspace(0,1,7)[:,None]; c=o*(1-t)+e*t+n*(.16*pl*np.sin(np.pi*t))
            f=nrm(s_*.65+n*.25-up*R.uniform(.25,.75)+R.normal(size=3)*.18); ax=np.cross(nrm(e-o),d if not hang else -up); a=G.n; tube(G,c,.030*sz*(1-.35*t[:,0])+.004,6 if det else 4); bm.leaf(G,e,f,nrm(n*1.1+up*.45+R.normal(size=3)*.28),sz,R,det); s.add(a,1,o0,q,R.random(),ax)
            if R.random()<pt: a=G.n; bm.tendril(G,o,nrm(n*.9-s_*.6+up*.35+R.normal(size=3)*.35),R.uniform(1.0,2.0)*ls,R,.022*ls); s.add(a,4,o0,q,R.random())
            w=R.random(); a=G.n; rn=R.random()
            if w<pf and k>.05:
                g_=nrm(n*1.0-s_*.45+up*.30+R.normal(size=3)*.25); l=R.uniform(.55,.95)*ls; h=o+g_*l; b_=bm.flower(G,h,g_,ls*R.uniform(.58,.74),R,det,R.uniform(.75,1.05)); s.add(a,2,o0,q,rn,c=h,d=g_); a=G.n; tube(G,o*(1-t)**2+2*t*(1-t)*(o+g_*l*.4+up*.12)+b_*t*t,.022*ls,5); s.add(a,2,o0,q,rn)
            elif w<pf+pr:
                g_=nrm(n*1.2-s_*.4+R.normal(size=3)*.2); l=R.uniform(.5,.9)*ls; sF=ls*fs*R.uniform(.9,1.15); h=o+g_*l*.8-up*l*.75; tube(G,o*(1-t)**2+2*t*(1-t)*(o+g_*l*.9+up*.1)+h*t*t,.026*ls,6); bm.fruit(G,h,sF,R,det,-up+g_*.08); v_=G.V[-2]; ax_=h+(-up+g_*.08)*np.clip(((v_-h)@(-up+g_*.08)),0,9)[:,None]; tt=np.clip(((v_-h)@(-up+g_*.08))/sF,0,1); sw=nrm(np.cross(g_,up)+.4*g_); G.V[-2]=ax_+(v_-ax_)*(1.62-.50*tt**1.3)[:,None]*(1+.16*np.clip(((v_-ax_)@sw)/(.24*sF),-1,1)*np.sin(np.pi*tt))[:,None]+sw*(sF*.10*(np.sin(np.pi*tt*.9)-1.15*tt**3))[:,None]; FR.append((h-up*sF*.5,sF)); s.add(a,3,o0,q,rn)
            elif w<pf+pr+pb: g_=nrm(n*.8-s_*.5+up*.5+R.normal(size=3)*.4); l=R.uniform(.3,.55)*ls; tube(G,np.stack([o,o+g_*l*.6,o+g_*l]),.020*ls,5); bm.bud(G,o+g_*l,g_,ls*R.uniform(.40,.58)); s.add(a,5,o0,q,rn)
            q+=step*R.uniform(.8,1.2)*(1 if k<.8 or not tip else .6)
        PTH.append((path,out))
    def g(s,Q): return (s.gfun(Q) if s.gfun else (s.tot+6)*sm(Q,*s.t))
    def pos(s,Q):
        g=s.g(Q); a=g-s.q; k=s.k; z=np.ones(len(a),'f4'); tip=np.array([np.interp(min(g,s.tot),s.L,s.path[:,i]) for i in range(3)],'f4')
        y=.30+.70*float(sm(g,4,26)) if s.young else 1.; m=k==0; z[m]=(sm(a[m],0,3.2*y)*(.40+.60*sm(a[m],0,34)))**.85
        m=k==1; z[m]=sm(a[m],.15*y,4.6*y)*(.55+.45*y); m=k==4; z[m]=sm(a[m],1.2,8); m=k==5; z[m]=sm(a[m],2,8); op=None
        for kk,tt in((2,s.tf),(3,s.tp)):
            m=k==kk; z[m]=(sm(a[m],3,11) if tt is None else np.where(s.r[m]<.60,np.where(s.q[m]<9,sm(a[m],.7,3.6),sm(a[m],1.6,6)),np.maximum(.5*sm(a[m],2,9),sm(a[m],1,6)*sm(Q-tt-(s.r[m]-.60)*1.05,0,.50))) if kk==2 else sm(a[m],1,6)*sm(Q-tt-s.r[m]*.42,0,.50))
        X=s.V-s.O; m=(k==1)&(z<.999)&(z>0)      # молодой лист сложен вдоль стебля и раскрывается
        if m.any(): x=X[m]; ax=nrm(s.ax[m]); th=((1-z[m])*1.05)[:,None]; X[m]=x*np.cos(th)+np.cross(ax,x)*np.sin(th)+ax*(x*ax).sum(1,keepdims=True)*(1-np.cos(th))
        m=(k==2)&(z<.999)&(z>0)&(np.abs(s.D).sum(1)>0)      # колокольчик: сначала бутон, потом лепестки расходятся
        if m.any():
            op=(.14+.86*sm(z[m],.45,1.))[:,None]; d=s.D[m]; x=s.V[m]-s.C[m]; h=(x*d).sum(1,keepdims=True); rd=x-d*h; X[m]=s.C[m]-s.O[m]+rd*op+d*(h+np.linalg.norm(rd,axis=1,keepdims=True)*(1-op)*.9)
        z2=np.where(k==2,sm(z,0,.75),z); P=s.O+X*z2[:,None]; b=a<=0; P[b]=np.where((k[b]==0)[:,None],tip,s.O[b]); return P.astype('f4')
    def set(s,Q):
        P=s.pos(Q); 
        if s.last is not None and np.array_equal(P,s.last): return
        s.me.vertices.foreach_set('co',P.ravel()); s.me.update(); s.ob.data.update_tag(); s.last=P; s.ob.hide_render=bool(s.g(Q)<=.05)
Vine.build=build2
class Tip:
    """живая верхушка: молодые листья и усики, идут за концом стебля"""
    def __init__(s,v,ls=.8,seed=1,mats=CM):
        r=np.random.default_rng(seed); G=Geo(); u=np.array([0,0,1.]); t=np.linspace(0,1,7)[:,None]
        for i,(z,sc,sd) in enumerate(((-.05,.34,1),(-.35,.50,-1),(-.8,.62,1))): x=np.array([sd*.8,.35*(-1)**i,.9+.3*i*0]); x=nrm(x); o=u*z; e=o+x*sc*ls*.5; tube(G,o*(1-t)+e*t,.018*ls,5); bm.leaf(G,e,nrm(x+u*.7),nrm(np.array([0,-1.,.5])),sc*ls,r,1)
        for sd in(-1,1): bm.tendril(G,u*-.1,nrm(np.array([sd*.5,-.3,1.])),1.5*ls,r,.020*ls)
        s.v=v; s.ob=put(G.mesh('tip',mats)); s.ls=ls
    def set(s,Q):
        g=s.v.g(Q); h=not(.2<g<s.v.tot-.3); s.ob.hide_render=h
        if h: return
        at=lambda q:np.array([np.interp(np.clip(q,0,s.v.tot),s.v.L,s.v.path[:,i]) for i in range(3)]); d=nrm(at(g+.3)-at(g-.3)); s.ob.matrix_world=Matrix.Translation(at(g))@Vector(d).to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Scale(float(sm(g,.2,2.5)*(1-sm(g,s.v.tot-3,s.v.tot-.3))),4)
def node(m,t,i=0): return [n for n in m.node_tree.nodes if n.type==t][i]
lights=[]
def light2(loc,e,col,size,on): light(loc,e,col,size); o=S.collection.objects[-1]; lights.append((o.data,e,on))
exec(open(f'/home/user/w/L/film_{SH}.py').read())
cam=camera(S,(0,-10,1),(0,0,1),50,(0,0),.22,10)
for K in KEYS:
    OUT=f'{DIR}{K:04d}.png'; lib.OUT=OUT
    if os.path.exists(OUT.replace('.png','.json')): continue
    Q=K/24; t0=time.time(); scene(Q)
    for d,e,on in lights: d.energy=max(e*on(Q),1e-6)
    c=CAM(Q); cam.location=c['loc']; cam.rotation_euler=(Vector(c['at'])-Vector(c['loc'])).to_track_quat('-Z','Y').to_euler(); cam.data.lens=c['lens']; cam.data.shift_y=c.get('sy',0); cam.data.dof.aperture_fstop=c.get('f',.22); cam.data.dof.focus_distance=float(c['foc']); bpy.context.view_layer.update(); t1=time.time()
    render(S,int(A.get('b',5)),3,6,float(A.get('thr',.04))); json.dump(dict(M=[list(r) for r in cam.matrix_world],lens=c['lens'],sy=c.get('sy',0),foc=float(c['foc'])),open(OUT.replace('.png','.json'),'w')); print(SH,K,'сцена',round(t1-t0,1),'всего',round(time.time()-t0,1),flush=True)
if SH!='A': np.savez(DIR+'pts.npz',**PTS())

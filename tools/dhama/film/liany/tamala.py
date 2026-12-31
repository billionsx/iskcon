# Лиана бхакти вокруг дерева тамала: семечко, лиана обвила ствол, плоды премы, махабхава. 1 = 10 см.
# Тамала: ствол почти чёрный, неровный, в трещинах; листья тёмно-зелёные, блестящие, вытянутые, очередные; крона раскидистая.
from lib import *; import flora as fl, bimba as bm, kalpa
from bimba import nrm,Geo,tube,basis
ST=A.get('st','stvol'); PT=W<H; Q=float(A.get('q',1)); S=start(); R=np.random.default_rng(int(A.get('sd',4)))
GL=float(A.get('gl',1))
def cord(a,r=None,k=1.):
    # лист сердечком с тонким кончиком
    from scipy.interpolate import PchipInterpolator
    d=np.abs((a+np.pi)%(2*np.pi)-np.pi)*180/np.pi; return PchipInterpolator([0,6,14,26,42,60,80,100,122,142,158,170,180.],[1.08,.95,.82,.735,.69,.675,.675,.68,.67,.60,.48,.34,.16])(d)
bm.leaf_outline=cord
def em(m,col,strength,sock=None,k=1.):
    """мягкое собственное сияние поверх живого материала"""
    N=m.node_tree.nodes; L=m.node_tree.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); p.inputs['Emission Color'].default_value=(*col,1)
    if sock:
        s=next(n for n in N if n.type=='SEPARATE_COLOR'); a=N.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; L.new(s.outputs[sock],a.inputs[0]); a.inputs[1].default_value=k; a.inputs[2].default_value=strength; L.new(a.outputs[0],p.inputs['Emission Strength'])
    else: p.inputs['Emission Strength'].default_value=strength
def ramp_set(m,cols,i=0):
    r=[n for n in m.node_tree.nodes if n.type=='VALTORGB'][i].color_ramp.elements
    for e,c in zip(r,cols): e.color=(*c,1)
def creeper_mats():
    M=bm.mats(); g=(1.,.66,.22)
    ramp_set(M[0],[(.020,.075,.014),(.038,.115,.018),(.075,.150,.022),(.17,.185,.028)]); em(M[0],g,.012*GL,'Red',.42*GL)          # живой лист, светятся жилки
    ramp_set(M[1],[(.085,.095,.012),(.13,.120,.016)]); stem(M[1]); em(M[2],(1.,.86,.62),.16*GL); fruitm(M[3]); em(M[4],(1.,.75,.25),.8*GL); em(M[5],(1.,.85,.5),.10*GL); M.append(threadm()); return M
def stem(m):
    # стебель: живой, округлый, свет идёт внутри и по краю
    N=m.node_tree.nodes; L=m.node_tree.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value=.34; p.inputs['Subsurface Weight'].default_value=.25; tc=N.new('ShaderNodeTexCoord'); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.6; no.inputs['Detail'].default_value=3; L.new(tc.outputs['Object'],no.inputs['Vector']); lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.35
    inv=N.new('ShaderNodeMath'); inv.operation='SUBTRACT'; inv.inputs[0].default_value=1.; L.new(lw.outputs['Facing'],inv.inputs[1]); pw=N.new('ShaderNodeMath'); pw.operation='POWER'; L.new(inv.outputs[0],pw.inputs[0]); pw.inputs[1].default_value=1.7; a=N.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; L.new(pw.outputs[0],a.inputs[0]); a.inputs[1].default_value=.26*GL; a.inputs[2].default_value=.02*GL; b=N.new('ShaderNodeMapRange'); b.inputs[1].default_value=.38; b.inputs[2].default_value=.66; b.inputs[3].default_value=.45; b.inputs[4].default_value=1.7; L.new(no.outputs[0],b.inputs[0]); c=N.new('ShaderNodeMath'); c.operation='MULTIPLY'; L.new(a.outputs[0],c.inputs[0]); L.new(b.outputs[0],c.inputs[1]); L.new(c.outputs[0],p.inputs['Emission Strength']); p.inputs['Emission Color'].default_value=(1.,.47,.045,1); p.inputs['Transmission Weight'].default_value=.0
    bn=N.new('ShaderNodeBump'); n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=22; L.new(tc.outputs['Object'],n2.inputs['Vector']); bn.inputs['Strength'].default_value=.35; bn.inputs['Distance'].default_value=.03; L.new(n2.outputs[0],bn.inputs['Height']); L.new(bn.outputs[0],p.inputs['Normal'])
def fruitm(m):
    # плод премы: налитой, рубиново-золотой, свет внутри, блестящая кожица
    N=m.node_tree.nodes; L=m.node_tree.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); s=next(n for n in N if n.type=='SEPARATE_COLOR'); [L.remove(l) for l in list(p.inputs['Base Color'].links)]
    g=N.new('ShaderNodeValToRGB'); e=g.color_ramp.elements; e[0].position=.03; e[0].color=(.46,.27,.020,1); e[1].position=1; e[1].color=(.20,.0015,.014,1); x=e.new(.24); x.color=(.50,.100,.008,1); x=e.new(.52); x.color=(.30,.0045,.012,1); L.new(s.outputs['Green'],g.inputs[0]); L.new(g.outputs[0],p.inputs['Base Color'])
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.50; a=N.new('ShaderNodeMapRange'); a.interpolation_type='SMOOTHSTEP'; a.inputs[1].default_value=.30; a.inputs[2].default_value=1.; a.inputs[3].default_value=.05*GL; a.inputs[4].default_value=.70*GL; L.new(lw.outputs['Facing'],a.inputs[0]); L.new(a.outputs[0],p.inputs['Emission Strength'])
    ec=N.new('ShaderNodeValToRGB'); q=ec.color_ramp.elements; q[0].position=.25; q[0].color=(1.,.020,.020,1); q[1].position=.95; q[1].color=(1.,.52,.08,1); x=q.new(.62); x.color=(1.,.17,.015,1); L.new(lw.outputs['Facing'],ec.inputs[0]); L.new(ec.outputs[0],p.inputs['Emission Color']); p.inputs['Roughness'].default_value=.16; p.inputs['Coat Weight'].default_value=.6; p.inputs['Subsurface Weight'].default_value=.30; p.inputs['Subsurface Scale'].default_value=.10; p.inputs['Subsurface Radius'].default_value=(1.,.10,.03)
def threadm():
    # нити света внутри стебля: по ним бегут светлые волны
    M=Mat('nit'); n=M.noise(M.obj(),1.1,3,.6); e=M.n('Emission'); M.val(e,Color=M.ramp(n,[(.35,(1.,.42,.05)),(.62,(1.,.62,.17)),(.75,(1.,.80,.42))]),Strength=M.math('MULTIPLY',M.math('POWER',M.math('MULTIPLY',n,1.75),4.),2.6*GL)); return M.out(e.outputs[0])
def barkm():
    M=Mat('tbark'); p=M.n('BsdfPrincipled'); mp=M.n('Mapping'); mp.inputs['Scale'].default_value=(5,5,1.1); M.l(M.obj(),mp.inputs[0]); n=M.noise(mp.outputs[0],1,9,.66,.8); f=M.noise(M.obj(),9,6,.7); h=M.math('ADD',n,M.math('MULTIPLY',f,.35)); M.val(p,Base_Color=M.ramp(n,[(.34,(.006,.006,.008)),(.50,(.026,.025,.030)),(.70,(.085,.082,.092))]),Roughness=M.ramp(f,[(.3,(.55,)*3),(.7,(.85,)*3)]),Specular_IOR_Level=.4,Normal=M.bump(h,.9,.10)); return M.out(p.outputs[0])
def frame(P):
    d=nrm(np.gradient(P,axis=0)); n=np.array([1.,.03,.02]); N_=[]
    for t in d: n=nrm(n-t*(n@t)); N_.append(n)
    N_=np.array(N_); return d,N_,np.cross(d,N_)
def resamp(P,r,step):
    from scipy.interpolate import PchipInterpolator as PI
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; k=np.r_[True,np.diff(L)>1e-6]; L,P,r=L[k],P[k],r[k]; q=np.linspace(0,L[-1],max(int(L[-1]/step),6)); return PI(L,P)(q),PI(L,r)(q),q
nz=fbm(2048,10,7,11)-.5; nz2=fbm(2048,40,5,12)-.5
from scipy.ndimage import map_coordinates
def nsamp(a,u,v): u,v=np.broadcast_arrays(u,v); return map_coordinates(a,[v%2047,u%2047],order=1,mode="grid-wrap")
def limb(G,P,r,da,mi,k=0,base=False):
    """ствол и ветви с настоящим рельефом коры"""
    P,r,q=resamp(P,r,da); m=int(np.clip(2*np.pi*r.max()/da,10,360)); a=np.linspace(0,2*np.pi,m,endpoint=False); d,N_,B=frame(P)
    u=a/6.2832*2047; rr=np.repeat(r[:,None],m,1); lob=1+.10*np.sin(a*3+q[:,None]*.10+k)+.06*np.sin(a*5-q[:,None]*.17+2*k)
    cr=nsamp(nz,(u*1.)[None]+0*q[:,None],q[:,None]*26+k*311); fi=nsamp(nz2,(u*1.)[None]+0*q[:,None],q[:,None]*60+k*77); f=np.minimum(r[:,None]/1.2,1); rr=rr*lob+f*(.34*cr-.30*np.exp(-(cr/.030)**2)*.5+.10*fi)
    if base: rr=rr*(1+(.75*(1+.65*np.cos(a*5+.7)+.25*np.cos(a*3)))[None]*np.exp(-np.maximum(P[:,2:],0)/2.0))
    G.grid(P[:,None]+(N_[:,None]*np.cos(a)[None,:,None]+B[:,None]*np.sin(a)[None,:,None])*rr[...,None],np.zeros(2),mi,True)
    return P,r,N_,B
# ---------- дерево ----------
def warp(P): P=np.array(P,float); z=P[...,2]; P[...,0]+=1.5*np.sin(z/8.5+.4)-.58; P[...,1]+=1.0*np.sin(z/6.5+1.5)-1.0; return P
def tamala(full):
    tb,TP,TD,X=kalpa.grow(7,RX=1.62 if PT else 2.35,RZ=2.5,z0=2.45,step=.11,na=int(2300),di=.95,dk=.20,fork=2.35)
    T=[(warp(P*10),np.clip(r*10*.62,.10,1.75),k) for P,r,k in tb]; T.sort(key=lambda t:-t[1][0]); G=Geo(); big=[]
    if not full:      # перед стволом ветви не висят, оторванных веток нет
        kp=[T[0]]; rest=[t for t in T[1:] if not ((t[0][:,1]<-1.2)&(np.abs(t[0][:,0])<9)&(t[0][:,2]<34)).any()]
        for _ in range(12):
            add=[t for t in rest if min(np.linalg.norm(k[0]-t[0][0],axis=1).min() for k in kp)<.75]; 
            if not add: break
            kp+=add; rest=[t for t in rest if not any(t is a for a in add)]
        T=[T[0]] if ST=='stvol' else kp
    for i,(P,r,k) in enumerate(T):
        if i==0: P[0]+= [0,0,-1.2]; big.append((P,r)); limb(G,P,np.maximum(r,.1)*(1 if 1 else 0),.045 if ST in('stvol',) else .07,0,i,True)
        else:
            if r[0]>.30: big.append((P,r))
            limb(G,P,r,.09 if r[0]>.4 else .20,0,i)
    return G,big,warp(TP*10),TD,T
# ---------- лиана ----------
def helix(P,r,z0,z1,pitch,ph,off=.10,step=.10,wob=.10,sg=1,R=R):
    """путь лианы вокруг ветви и направление наружу в каждой точке"""
    P,r,q=resamp(P,r,step); d,N_,B=frame(P); k=(q>=z0)&(q<=z1); s=q[k]-z0; w=np.cumsum(6.2832*step/(pitch*(1+.18*np.sin(s*.31+ph*3)))); th=ph+sg*(w+.35*np.sin(s*.7+ph)); o=N_[k]*np.cos(th)[:,None]+B[k]*np.sin(th)[:,None]; rad=r[k]*1.10+off+wob*(.5+.5*np.sin(s*1.9+ph)); return P[k]+o*rad[:,None],o
def vine(G,path,out,R,r0=.13,r1=.04,step=.95,ls=1.0,pf=.2,pr=.0,pt=.35,pb=.15,det=1,young=0.,fs=1.,hang=False,tip=True,cam=None):
    """стебель, листья наружу и к свету, цветы, плоды премы, усики"""
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]; tot=L[-1]; rad=r0+(r1-r0)*(L/tot)**1.3; tube(G,path,rad,14 if det==1 else 6)
    if r0>.055:
        d,N_,B=frame(np.asarray(path,float)); 
        for j in range(4 if det==1 else 2): a=L*(.85/max(r0*6,.6))+j*(1.571 if det==1 else 3.14)+.5*np.sin(L*1.3+j); tube(G,path+(N_*np.cos(a)[:,None]+B*np.sin(a)[:,None])*(rad*.93)[:,None],rad*(.17+.07*np.sin(L*2.1+j*2)),5,6)
    at=lambda a,q:np.array([np.interp(q,L,a[:,i]) for i in range(3)]); q=step*.5; sd=1; up=np.array([0,0,1.]); GR=[]
    while q<tot-.05:
        k=q/tot; o=at(path,q); d=nrm(at(path,min(q+.1,tot))-at(path,max(q-.1,0))); n=nrm(at(out,q)); s_=nrm(np.cross(d,n))*sd; sd=-sd; o=o+n*np.interp(q,L,rad)*.6
        if cam is not None: c_=nrm(cam-o); n=nrm(n+.25*c_*(n@c_>-.2))
        sz=ls*R.uniform(.72,1.18)*(1-(.75*max(k-.72,0)/.28 if tip else 0)); pl=sz*R.uniform(.5,.85); e=o+nrm(s_*.75+n*.55+up*(.30 if not hang else -.15)+R.normal(size=3)*.18)*pl; t=np.linspace(0,1,7)[:,None]; c=o*(1-t)+e*t+n*(.16*pl*np.sin(np.pi*t)); tube(G,c,.030*sz*(1-.35*t[:,0])+.004,6 if det else 4)
        f=nrm(s_*.65+n*.25-up*R.uniform(.25,.75)+R.normal(size=3)*.18); bm.leaf(G,e,f,nrm(n*1.1+up*.45+R.normal(size=3)*.28),sz,R,det); GR.append(o)
        if R.random()<pt: bm.tendril(G,o,nrm(n*.9-s_*.6+up*.35+R.normal(size=3)*.35),R.uniform(1.0,2.0)*ls,R,.022*ls)
        w=R.random()
        if w<pf and k>.05:
            g_=nrm(n*1.0-s_*.45+up*.30+R.normal(size=3)*.25); l=R.uniform(.55,.95)*ls; h=o+g_*l; b_=bm.flower(G,h,g_,ls*R.uniform(.58,.74),R,det,R.uniform(.75,1.05)); tube(G,o*(1-t)**2+2*t*(1-t)*(o+g_*l*.4+up*.12)+b_*t*t,.022*ls,5)
        elif w<pf+pr:
            g_=nrm(n*1.2-s_*.4+R.normal(size=3)*.2); l=R.uniform(.5,.9)*ls; sF=ls*fs*R.uniform(.9,1.15); h=o+g_*l*.8-up*l*.75; tube(G,o*(1-t)**2+2*t*(1-t)*(o+g_*l*.9+up*.1)+h*t*t,.026*ls,6); n0=G.n; bm.fruit(G,h,sF,R,det,-up+g_*.08); v_=G.V[-2]; ax=h+(-up+g_*.08)*np.clip(((v_-h)@(-up+g_*.08)),0,9)[:,None]; tt=np.clip(((v_-h)@(-up+g_*.08))/sF,0,1); sw=nrm(np.cross(g_,up)+.4*g_); G.V[-2]=ax+(v_-ax)*(1.62-.50*tt**1.3)[:,None]*(1+.16*np.clip(((v_-ax)@sw)/(.24*sF),-1,1)*np.sin(np.pi*tt))[:,None]+sw*(sF*.10*(np.sin(np.pi*tt*.9)-1.15*tt**3))[:,None]; FR.append((h-up*sF*.5,sF))
        elif w<pf+pr+pb: g_=nrm(n*.8-s_*.5+up*.5+R.normal(size=3)*.4); l=R.uniform(.3,.55)*ls; tube(G,np.stack([o,o+g_*l*.6,o+g_*l]),.020*ls,5); bm.bud(G,o+g_*l,g_,ls*R.uniform(.40,.58))
        q+=step*R.uniform(.8,1.2)*(1 if k<.8 or not tip else .6)
    if tip:
        for _ in range(2): bm.tendril(G,path[-1],nrm(path[-1]-path[-4]+R.normal(size=3)*.3),1.3*ls,R,.020*ls)
    PTH.append((path,out)); return G
FR=[];PTH=[]
def light(loc,e,col,size): L=bpy.data.lights.new('p','POINT'); L.energy=e; L.color=col; L.shadow_soft_size=size; o=bpy.data.objects.new('p',L); o.location=loc; S.collection.objects.link(o)
def area(loc,to,size,e,c):
    L=bpy.data.lights.new('a','AREA'); L.size=size; L.energy=e; L.color=c; o=bpy.data.objects.new('a',L); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; o.visible_glossy=False; S.collection.objects.link(o)
# ---------- земля ----------
def soilm(sc=1.):
    M=Mat('soil'); p=M.n('BsdfPrincipled'); b=M.noise(M.pos(),2.2*sc,9,.72); b2=M.noise(M.pos(),16*sc,6,.7); M.val(p,Base_Color=M.mix(M.math('MULTIPLY',b2,.6),M.ramp(b,[(.32,(.010,.0065,.004)),(.55,(.030,.019,.011)),(.75,(.070,.044,.026))]),(.022,.014,.009)),Roughness=.88,Specular_IOR_Level=.35,Normal=M.bump(M.math('ADD',b,M.math('MULTIPLY',b2,.4)),.9,.12/sc)); return M.out(p.outputs[0])
def crumbs(mat,n,seed=0):
    o=[]; r=np.random.default_rng(seed); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5,radius=1); b=bpy.context.object; V=np.array([v.co for v in b.data.vertices]); F=[tuple(p.vertices) for p in b.data.polygons]; bpy.data.objects.remove(b)
    for i in range(n):
        q=(V*.13+r.random(3))%1; d=noise3(q.astype('f4'))-.5; q2=(V*.45+r.random(3))%1; d2=noise3(q2.astype('f4'))-.5; d2=d2*1.7+.5*(noise3(((V*.9+r.random(3))%1).astype('f4'))-.5); o.append(mesh(f'cr{i}',(V*(1+1.2*d+.75*d2)[:,None]*r.uniform(.72,1.15,3)).tolist(),F,[mat],smooth=True))
    return o
def ground(ext,n,h,sc,mat):
    g=np.linspace(-1,1,n); g=np.sign(g)*np.abs(g)**1.7*ext; X,Y=np.meshgrid(g,g); Z=h(X,Y); ix=np.arange(X.size).reshape(X.shape); me=quads('ground',np.stack([X,Y,Z],-1).reshape(-1,3),np.stack([ix[:-1,:-1],ix[:-1,1:],ix[1:,1:],ix[1:,:-1]],-1).reshape(-1,4),[mat],smooth=True); put(me)
def world(c,s): w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(*c,1); b.inputs[1].default_value=s
# ---------- крупинки света ----------
def grains(rgb,dep,cam,P,size,col,amp,foc=None,ap=0.,rr=None,seed=1):
    """мягкие светящиеся крупинки: прячутся за стволом и листьями, вне фокуса становятся кругами"""
    h,w=dep.shape; M_=np.array(cam.matrix_world.inverted()); q=P@M_[:3,:3].T+M_[:3,3]; z=-q[:,2]; ok=z>.05; c=cam.data; f=c.lens/36*max(w,h); x=w/2+f*q[:,0]/np.maximum(z,.05)-c.shift_x*max(w,h); y=h/2-f*q[:,1]/np.maximum(z,.05)+c.shift_y*max(w,h); r_=np.random.default_rng(seed); br=(r_.random(len(P))**5*4+.10); sz=size*(.45+1.1*r_.random(len(P))**3) if rr is None else rr; o=np.zeros_like(rgb)
    for i in np.nonzero(ok&(x>-40)&(x<w+40)&(y>-40)&(y<h+40))[0]:
        xi,yi=int(np.clip(x[i],0,w-1)),int(np.clip(y[i],0,h-1))
        if dep[yi,xi]<z[i]-.12: continue
        s=max((sz[i] if rr is None else size)*f/z[i],.62*max(w,h)/1920); b=ap*abs(1/z[i]-1/foc)*f if foc else 0; R_=s+b; n=int(R_*4+3); x0,x1,y0,y1=max(xi-n,0),min(xi+n+1,w),max(yi-n,0),min(yi+n+1,h); X,Y=np.meshgrid(np.arange(x0,x1)-x[i],np.arange(y0,y1)-y[i]); d=np.hypot(X,Y)/R_
        k=np.exp(-d*d*1.6) if b<1.5*s else (1/(1+np.exp((d-1)*9)))*.55; o[y0:y1,x0:x1]+=(k*amp*br[i]*min(1,(s/R_)**1.35*1.6))[...,None]*np.array(col,'f4')
    return rgb+o
exec(open('/home/user/w/L/tamala_st.py').read())

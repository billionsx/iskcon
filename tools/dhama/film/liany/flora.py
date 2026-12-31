# Деревья, травы, лотосы: ветви растут рекурсивно, листья и цветы сидят на концах веточек.
from lib import *
def unit(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def skeleton(seed,levels=5,trunk=.30,r0=.035,spread=.75,up=.25,kids=(3,4),wander=.18,shrink=.74,segs=4,lean=.08,droop=0.,vary=.0,stop=.0):
    """высота дерева около 1; возвращает трубки и концы веток"""
    r=np.random.default_rng(seed); tubes=[]; tips=[]
    def grow(p,d,L,rad,k):
        pts=[p];rs=[rad]; q=p.copy(); dd=d.copy()
        for s in range(segs):
            dd=unit(dd+r.normal(size=3)*wander*(.5 if k==levels else 1)+np.array([0,0,(.10 if k>1 else -droop)])); q=q+dd*L/segs; pts.append(q); rs.append(rad*(1-(.42 if k==levels else .30)*(s+1)/segs)); 
            if k<=1: tips.append((q,dd,rad))
        tubes.append((np.array(pts),np.array(rs),k))
        if k==0: return
        n=max(r.integers(kids[0],kids[1]+1),3 if k>=levels-1 else 0); a0=r.uniform(0,6.28)
        for i in range(n):
            a=a0+i*2*math.pi/n+r.uniform(-.5,.5); u=unit(np.cross(dd,[.3,.2,1.] if abs(dd[2])<.95 else [1.,0,0])); w=np.cross(dd,u); sp=spread*r.uniform(.6,1.25); nd=unit(dd*math.cos(sp)+(u*math.cos(a)+w*math.sin(a))*math.sin(sp)+np.array([0,0,up*r.uniform(.3,1)])); st=pts[-1] if i<2 or k<levels else pts[-2]; kk=k-1-(1 if (k>2 and r.random()<stop) else 0); grow(st,nd,L*shrink*r.uniform(.75-vary,1.15+vary),rs[-1]*(.97 if i==0 else .66),kk)
    grow(np.array([0,0,-.02]),unit(np.array([r.uniform(-lean,lean),r.uniform(-lean,lean),1.])),trunk,r0,levels); return tubes,tips
def tubes_mesh(tubes,V,Q,mi,idx,minlev=0):
    n=0
    for pts,rs,k in tubes:
        m=12 if k>=4 else 8 if k==3 else 5 if k>=1 else 3; b=len(V)//1; 
        t=np.linspace(0,2*np.pi,m,endpoint=False); rows=[]
        for j in range(len(pts)):
            d=unit(pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]); u=unit(np.cross(d,[0.13,.97,.2])); w=np.cross(d,u); fl=1+(.55*(1-j/1.2)*(1+.35*np.cos(t*3+pts[0][0]*9)) if k==max(x[2] for x in tubes[:1]) and j<1.2 else 0); rows.append(pts[j]+(u[None]*np.cos(t)[:,None]+w[None]*np.sin(t)[:,None])*(rs[j]*fl if np.isscalar(fl) else (rs[j]*fl)[:,None]))
        b=sum(len(x) for x in V); V.extend(rows)
        for j in range(len(pts)-1):
            for i in range(m): Q.append((b+j*m+i,b+j*m+(i+1)%m,b+(j+1)*m+(i+1)%m,b+(j+1)*m+i)); mi.append(idx)
def frames(d,r,tilt=.6):
    n=len(d); a=unit(d+r.normal(size=(n,3))*tilt); b=unit(np.cross(a,r.normal(size=(n,3)))); return a,b,np.cross(a,b)
def leaves(P,D,r,size,asp=.42,curl=.25):
    """лист из четырёх граней: сложен по жилке и чуть загнут"""
    n=len(P); a,b,c=frames(D,r); s=(size*r.uniform(.65,1.25,n))[:,None]; w=s*asp; mid=P+a*s*.5-c*s*curl*.3; tip=P+a*s-c*s*curl; V=np.stack([P,P+a*s*.22+b*w*.42+c*w*.18,P+a*s*.58+b*w*.5+c*w*.18-c*s*curl*.35,tip,P+a*s*.58-b*w*.5+c*w*.18-c*s*curl*.35,P+a*s*.22-b*w*.42+c*w*.18,mid],1).reshape(-1,3); k=np.arange(n)[:,None]*7; Q=np.concatenate([k+[0,1,2,6],k+[6,2,3,3],k+[0,6,4,5],k+[6,3,3,4]],0); return V,Q
def leaves2(P,D,r,size,asp=.42):
    n=len(P); a,b,c=frames(D,r); s=(size*r.uniform(.65,1.3,n))[:,None]; w=s*asp; V=np.stack([P,P+a*s*.5+b*w*.5+c*w*.22,P+a*s-c*s*.12,P+a*s*.5-b*w*.5+c*w*.22,P+a*s*.5],1).reshape(-1,3); k=np.arange(n)[:,None]*5; return V,np.concatenate([k+[0,1,2,4],k+[0,4,2,3]],0)
def flowers(P,D,r,size,pet=5,cup=.35):
    n=len(P); a,b,c=frames(D,r,.9); s=(size*r.uniform(.6,1.2,n))[:,None]; V=[];Q=[]
    for i in range(pet):
        t=2*math.pi*i/pet; d=b*math.cos(t)+c*math.sin(t); e=b*math.cos(t+1.57)+c*math.sin(t+1.57); V+=[P,P+d*s*.6+e*s*.34+a*s*cup*.6,P+d*s+a*s*cup*.8,P+d*s*.6-e*s*.34+a*s*cup*.6]
    V=np.stack(V,1).reshape(-1,3); k=np.arange(n)[:,None]*(4*pet); Q=np.concatenate([k+[4*i,4*i+1,4*i+2,4*i+3] for i in range(pet)],0); return V,Q
def treemesh(name,seed,mats,nleaf=40000,nflow=0,lsize=.022,fsize=.012,cl=.030,pal=.42,ball=False,fine=False,pet=5,**k):
    """mats: кора, лист, цветок"""
    r=np.random.default_rng(seed+900); tubes,tips=skeleton(seed,**k); V=[];Q=[];mi=[]; tubes_mesh(tubes,V,Q,mi,0); V=[np.concatenate(V)]; Q=[np.array(Q)]; mi=[np.zeros(len(mi))]; T=np.array([t[0] for t in tips]); D=np.array([t[1] for t in tips]); off=len(V[0])
    if nleaf: i=r.integers(0,len(T),nleaf); P=T[i]+r.normal(size=(nleaf,3))*cl*r.uniform(.3,1.25,(nleaf,1)); d=unit(D[i]*.5+r.normal(size=(nleaf,3))*.7+[0,0,.1]); v,q=(leaves2 if fine else leaves)(P,d,r,lsize,pal); V.append(v); Q.append(q+off); mi.append(np.ones(len(q))); off+=len(v)
    if nflow:
        g=r.random(len(T))<.75; TT=T[g]; DD=D[g]; i=r.integers(0,len(TT),nflow); P=TT[i]+r.normal(size=(nflow,3))*cl*.9; d=unit(DD[i]*.5+r.normal(size=(nflow,3))*.7+[0,0,.25]); v,q=flowers(P,d,r,fsize,pet); V.append(v); Q.append(q+off); mi.append(np.full(len(q),2)); off+=len(v)
    V=np.concatenate(V); Q=np.concatenate(Q); h=V[:,2].max(); return quads(name,V/h,Q,mats,np.concatenate(mi))
def foliage(name,cs,tr=.45,rough=.45,var=.6,tint=(1.5,1.45,.7),spec=.5):
    M=Mat(name); g=M.n('NewGeometry'); oi=M.n('ObjectInfo'); a=M.math('ADD',M.math('MULTIPLY',g.outputs['Random Per Island'],var),M.math('MULTIPLY',oi.outputs['Random'],1-var)); c=M.ramp(a,cs); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=c,Roughness=rough,Specular_IOR_Level=spec); t=M.n('BsdfTranslucent'); M.l(M.mix(1.0,c,tint,'MULTIPLY'),t.inputs[0]); m=M.n('MixShader'); m.inputs[0].default_value=tr; M.l(p.outputs[0],m.inputs[1]); M.l(t.outputs[0],m.inputs[2]); return M.out(m.outputs[0])
def bark(name='bark',a=(.035,.024,.017),b=(.12,.088,.062),sc=1.):
    M=Mat(name); p=M.n('BsdfPrincipled'); mp=M.n('Mapping'); mp.inputs['Scale'].default_value=(60*sc,60*sc,9*sc); M.l(M.obj(),mp.inputs[0]); n=M.noise(mp.outputs[0],1,8,.65,1.2); M.val(p,Base_Color=M.ramp(n,[(.35,a),(.68,b)]),Roughness=.9,Normal=M.bump(n,1.,.006/sc)); return M.out(p.outputs[0])
def tuft(seed,mats,n=60,h=.30,spread=.16,nf=0,fs=.03):
    r=np.random.default_rng(seed); V=[];Q=[];mi=[];k=0
    P=np.concatenate([r.normal(size=(n,2))*spread,np.zeros((n,1))],1); az=r.uniform(0,6.28,n); L=h*r.uniform(.5,1.25,n); lean=r.uniform(.1,.75,n); w=h*.022*r.uniform(.7,1.4,n)
    for i in range(n):
        d=np.array([math.cos(az[i]),math.sin(az[i]),0]); s=np.array([-d[1],d[0],0])
        for j in range(4): t=j/3; c=P[i]+d*L[i]*lean[i]*t*t+np.array([0,0,L[i]*t*(1-.3*lean[i]*t)]); ww=w[i]*(1-t*.96); V+=[c-s*ww,c+s*ww]
        for j in range(3): Q.append((k+2*j,k+2*j+1,k+2*j+3,k+2*j+2)); mi.append(0)
        k+=8
    V=np.array(V); Q=np.array(Q); mi=np.array(mi)
    if nf: i=r.integers(0,n,nf); p=P[i]+np.stack([r.normal(size=nf)*.05,r.normal(size=nf)*.05,h*r.uniform(.6,1.15,nf)],1); v,q=flowers(p,np.tile([0,0,1.],(nf,1)),r,fs); V=np.concatenate([V,v]); Q=np.concatenate([Q,q+k]); mi=np.concatenate([mi,np.ones(len(q))])
    return quads('tuft',V,Q,mats,mi)
def lotus(seed,mats,opening=.6):
    """лотос: лепестки, семенная коробочка; радиус около 1"""
    r=random_=np.random.default_rng(seed); V=[];Q=[];mi=[];off=0; nu,nv=8,12
    for ring,(n,L,til) in enumerate(((8,1.0,.25),(9,1.0,.48),(8,.92,.75),(7,.80,1.05),(5,.62,1.25))):
        for i in range(n):
            a=(i+.5*(ring%2))/n*6.283+r.uniform(-.1,.1); th=til*(1.35-opening*.6)+r.uniform(-.07,.07); u,v=np.meshgrid(np.linspace(-1,1,nu+1),np.linspace(0,1,nv+1)); w=.33*L*np.sin(np.pi*np.clip(v**.72,0,.995))**.75; x=w*u; bow=.28*L*u*u*np.sin(np.pi*v)*.8; y=v*L; zc=.22*L*np.sin(np.pi*v*.9)*-1+.16*v**3*L; z=bow+zc; yy=y*math.cos(th)-z*math.sin(th); zz=y*math.sin(th)+z*math.cos(th); yy+=.08; P=np.stack([x*math.cos(a)-yy*math.sin(a),x*math.sin(a)+yy*math.cos(a),zz],-1).reshape(-1,3); q=np.arange((nu+1)*(nv+1)).reshape(nv+1,nu+1); V.append(P); Q.append(np.stack([q[:-1,:-1],q[:-1,1:],q[1:,1:],q[1:,:-1]],-1).reshape(-1,4)+off); off+=len(P); mi+=[0]*(nu*nv)
    t=np.linspace(0,2*np.pi,20,endpoint=False); prof=[(.05,.02),(.10,.08),(.15,.22),(.16,.25),(.02,.255)]; P=np.concatenate([np.stack([a*np.cos(t),a*np.sin(t),0*t+b],-1) for a,b in prof]); V.append(P); Q.append(np.array([(off+j*20+i,off+j*20+(i+1)%20,off+(j+1)*20+(i+1)%20,off+(j+1)*20+i) for j in range(4) for i in range(20)])); mi+=[1]*80
    m=quads('lotus',np.concatenate(V),np.concatenate(Q),mats,mi,True); ul=m.uv_layers.new(name='UVMap'); n0=(nu+1)*(nv+1); vi=np.empty(len(m.loops),'i4'); m.loops.foreach_get('vertex_index',vi); jj=(vi%n0)//(nu+1)/nv; ii=(vi%n0)%(nu+1)/nu; ul.data.foreach_set('uv',np.stack([ii,jj],-1).astype('f4').ravel()); return m
def lotusmat(name='petal'):
    M=Mat(name); s=M.n('SeparateXYZ'); M.l(M.n('UVMap').outputs[0],s.inputs[0]); c=M.ramp(s.outputs[1],[(0,(.80,.62,.34)),(.18,(.86,.66,.62)),(.6,(.82,.36,.48)),(1,(.68,.10,.28))]); mp=M.n('Mapping'); mp.inputs['Scale'].default_value=(26,1.5,1); M.l(M.n('UVMap').outputs[0],mp.inputs[0]); n=M.noise(mp.outputs[0],1,4); c=M.mix(1.,c,M.ramp(n,[(.3,(.78,.78,.78)),(.65,(1.05,1.05,1.05))]),'MULTIPLY'); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=c,Roughness=.45,Sheen_Weight=.3,Normal=M.bump(n,.15,.02)); t=M.n('BsdfTranslucent'); M.l(c,t.inputs[0]); m=M.n('MixShader'); m.inputs[0].default_value=.5; M.l(p.outputs[0],m.inputs[1]); M.l(t.outputs[0],m.inputs[2]); return M.out(m.outputs[0])
def pad(seed,mat):
    r=np.random.default_rng(seed); V=[(0,0,-.03)];F=[]; n=40; 
    for j in range(1,7):
        q=j/6
        for i in range(n): a=.12+(6.283-.24)*i/(n-1); w=1+.03*math.sin(a*5+seed); V.append((q*w*math.cos(a),q*w*math.sin(a),-.03+.06*q**3+.05*q*q*math.sin(a*3+seed)*r.uniform(.8,1.2)))
    for i in range(n-1): F.append((0,1+i,2+i))
    for j in range(5):
        for i in range(n-1): F.append((1+j*n+i,1+j*n+n+i,2+j*n+n+i,2+j*n+i))
    return mesh('pad',V,F,[mat],smooth=True)

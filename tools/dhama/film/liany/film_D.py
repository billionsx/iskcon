exec(open('/home/user/w/L/film_tree.py').read())
TREE,big,TP,TD,_=tamala_(); put(TREE.mesh('trunk',[BK])); P0,r0_=big[0]; ground(110,420,soilh,1,SO); litter(34,2500,11000,200); backtrees(60,18,46); leafcloud(TP,TD,int(7.2*len(TP)),1.15,1.15); print('листьев',int(7.2*len(TP)))
CB=CM; r_leaf=[n for n in CM[0].node_tree.nodes if n.type=='VALTORGB'][0]
exec(open('/home/user/w/L/film_vines.py').read())
C2=creeper_mats(); L0=LC0; L1=LC1
RD=np.random.default_rng(8); CC=TP.mean(0); CR_=[]
kD=dict(R=RD,det=0)
for j,(P_,rr) in enumerate(big[1:]):
    q0=np.linalg.norm(np.diff(P_,axis=0),axis=1).sum()
    if q0>2.5: p,o=helix(P_,rr*1.12,.1,q0-.1,3.2,RD.uniform(0,6),.12,sg=RD.choice([-1,1]),R=RD); t0=10.95+.55*np.clip((P_[0][2]-18)/16,0,1)+.1*RD.random(); CR_.append(Vine(p,o,f'b{j}',C2,t=(t0,t0+.6),r0=.07,r1=.03,step=.54,ls=.80,pf=.34,pr=.10,pb=.10,pt=.35,tf=None,**kD))
hi=TP[np.argsort(-np.linalg.norm((TP-CC)*[1,1,.9],axis=1))[:int(len(TP)*.75)]]
for j in RD.choice(len(hi),min(int(A.get('nh',230)),len(hi)),replace=False):
    o0=hi[j]; ou=nrm((o0-CC)*[1,1,.25]); L_=RD.uniform(3.5,11)*(1.15 if o0[2]<CC[2]+4 else .7); L_=min(L_,o0[2]-9); t=np.arange(0,L_,.18)
    if len(t)<8: continue
    k=t/L_; p=o0+ou*(1.7*np.sin(k*1.9))[:,None]+np.stack([.45*np.sin(t*.9+j),.45*np.cos(t*.8+j),-t+1.1*np.sin(np.minimum(k*3.2,3.14))],1)
    if (abs(p[:,0]).min()>4.5 or p[:,2].min()>21) or p[:,1].mean()>2: t0=11.75+.45*RD.random(); CR_.append(Vine(p,np.repeat(ou[None],len(p),0)+np.stack([.5*np.sin(t*1.7),.5*np.cos(t*1.7),0*t],1),f'h{j}',C2,t=(t0,t0+.75),r0=.045,r1=.02,step=.50,ls=.74,pf=.38,pr=.09,pb=.10,pt=.35,hang=True,tip=False,**kD))
ex=(TP.max(0)-TP.min(0))/2*[.96,.96,.98]; ce=(TP.max(0)+TP.min(0))/2
for j in range(14): t=np.linspace(0,1,230); a0=RD.uniform(0,6.28); th=a0+(3.2+RD.random()*2)*t*RD.choice([-1,1]); el=-.35+1.75*t+.18*np.sin(t*17+j); n_=np.stack([np.cos(el)*np.cos(th),np.cos(el)*np.sin(th),np.sin(el)],1); p=ce+n_*ex*(1.0+.05*np.sin(t*23+j))[:,None]; t0=11.0+.32*RD.random(); CR_.append(Vine(p,n_,f'c{j}',C2,t=(t0,t0+.85),r0=.06,r1=.025,step=.56,ls=.82,pf=.36,pr=.09,pb=.10,pt=.35,tip=False,**kD))
print('лиан на кроне',len(CR_),'вершин',sum(len(v.V) for v in CR_),flush=True)
inn=lambda Q:.10+.90*sm(Q,12.9,14.3)
for j in RD.choice(len(TP),26,replace=False): light2(CC+(TP[j]-CC)*.72,1300*GL,(1.,.62,.22),1.6,inn)
for z in (5,10,15,20): light2((2.6*math.cos(z),-2.8,z),110*GL,(1.,.62,.22),.8,lambda Q:.35+.65*sm(Q,12.5,14))
area((-34,30,52),CC,14,95000,(.92,.94,1.)); area((30,34,48),CC,12,230000,(1.,.70,.34)); area((-30,-60,50),(0,0,24),20,62000,(1.,.90,.80)); world((.10,.15,.22),.10)
def emi(m,s): next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED').inputs['Emission Strength'].default_value=float(s)
EM=[(m,[n for n in m.node_tree.nodes if n.type=='MATH' and n.operation=='MULTIPLY_ADD'][-1]) for m in(CM[0],C2[0])]
def scene(Q):
    vines(Q); [v.set(Q) for v in CR_]; k=float(sm(Q,12.3,14.3))
    for m in(CM,C2):
        ramp_set(m[0],[tuple(np.array(a)*(1-k)+np.array(b)*k) for a,b in zip(L0,L1)]); emi(m[2],.13+(.34-.13)*k)
    for m,n in EM: n.inputs[1].default_value=.42+.40*k; n.inputs[2].default_value=.030+.030*k
def CAM(Q):
    loc=kv(Q,(10.85,(1.3,-22.,16.3)),(11.3,(1.2,-40,17.)),(11.6,(.6,-57,17.6)),(12.1,(0,-66,17.)),(12.55,(-1.5,-69,16.5)),(13.55,(1.5,-67,17.)),(14.55,(0,-65,18.)),(15.3,(0,-60,19.))); at_=kv(Q,(10.85,(.05,0,15.8)),(11.3,(0,0,18.6)),(11.6,(0,0,21.4)),(12.1,(0,0,21.6)),(12.55,(0,0,21.6)),(13.55,(0,0,21.6)),(15.3,(0,0,22.2))); return dict(loc=loc,at=at_,lens=ks(Q,(10.85,44),(11.6,33),(12.55,31.5),(15.3,31.5)),foc=float(np.linalg.norm(loc-[0,-2.,18])),f=ks(Q,(10.85,.35),(11.65,.8),(12.55,1.6)))

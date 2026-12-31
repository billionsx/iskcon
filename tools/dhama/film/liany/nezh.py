# Нежная лиана бхакти: мягкий лист сердечком без углов, тонкий стебель, длинные завитые усики, жемчужные цветы с розовым краем и золотой серединой.
# Подменяет лист, цветок, бутон, усик и материалы в bimba.py; исполняется внутри film.py после tamala.py.
from scipy.interpolate import PchipInterpolator as PI_
def _outline():
    # край листа: округлые плечи у черешка, плавное сужение, мягкий кончик
    y=np.linspace(-.17,1.0,400); w=np.where(y<.20,.405*np.sqrt(np.clip(1-((y-.20)/.375)**2,0,1)),.405*np.cos(np.pi/2*np.clip((y-.20)/.80,0,1)**1.12)**1.18); 
    n=np.linspace(0,1,120); x0=np.interp(-.17,y,w); xb=np.sin(np.pi*n/2)*x0; yb=-.17*np.sin(np.pi*n/2)**.75     # выемка у черешка
    X=np.r_[xb,w]; Y=np.r_[yb,y]; a=np.arctan2(X,Y); r=np.hypot(X,Y); k=np.argsort(a); a,r=a[k],r[k]; g=np.linspace(0,np.pi,361); o=np.interp(g,a,r); o[-3:]=o[-4]*np.array([.8,.55,.35]); o[0]=1.; return g,cv2.GaussianBlur(np.r_[o[::-1],o][None].astype('f4'),(0,0),2)[0][361:]
OG,OR=_outline()
def soft(a,r=None,k=1.): return np.interp(np.abs((a+np.pi)%(2*np.pi)-np.pi),OG,OR)
bm.leaf_outline=soft; US=1.35; UY=.26
def leaf_img(n=1024):
    X,Y=np.meshgrid((np.linspace(0,1,n)-.5)*US,np.linspace(0,1,n)*US-UY); V=np.zeros((n,n),'f4')
    def curve(P,w0,w1,am):
        nonlocal V
        im=np.zeros((n,n),'f4'); px=((np.array(P)/US+[.5,UY/US])*n)
        for i in range(len(px)-1): cv2.line(im,tuple(int(v*16) for v in px[i]),tuple(int(v*16) for v in px[i+1]),am,max(1,int(round((w0+(w1-w0)*i/len(px))*n))),cv2.LINE_AA,4)
        V=np.maximum(V,im)
    t=np.linspace(0,1,24)[:,None]; curve(np.concatenate([0*t,t*.97],1),.009,.002,1.)
    for sd in(-1,1):
        for y0,L,am in((.0,.44,.55),(.02,.50,.6),(.13,.52,.6),(.27,.50,.55),(.41,.42,.5),(.55,.32,.42),(.68,.20,.35)):
            a0=1.25-.45*y0 if y0>.01 else 2.05; b=np.array([sd*math.sin(a0),math.cos(a0)])*L*.62; e=np.array([sd*L*.80*math.sin(min(a0,1.1)),L*.80*math.cos(min(a0,1.1))+(.18 if y0>.01 else -.34)*L]); P=np.array([0,y0])+2*t*(1-t)*b+t*t*e; curve(P,.0045,.0015,am)
            for q in(9,15): d=P[q]-P[q-2]; d/=np.linalg.norm(d); c_=np.array([d[0]*.6-sd*-d[1]*.8*0+0,d[1]])*.09; curve(np.stack([P[q],P[q]+c_+[sd*.02,.05]]),.002,.001,am*.45)
    V=cv2.GaussianBlur(V,(0,0),1.6); V2=cv2.GaussianBlur(V,(0,0),14); a=np.arctan2(X,Y); r=np.hypot(X,Y); ed=np.clip(r/np.maximum(soft(a),.02),0,1.2); rim=np.exp(-((1-np.minimum(ed,1))/.055)**1.5)
    return np.stack([V,rim.astype('f4'),np.clip(.6-.35*V+.5*V2*0+.22*(fbm(n,20,4,9)-.5)-.35*V2,0,1)],-1)
def creeper_mats():
    B_=bm.mats(); g=(1.,.74,.32)
    def tx(M,im): u=M.n('UVMap'); u.uv_map='uv'; t=M.n('TexImage'); t.image=im; t.interpolation='Cubic'; M.l(u.outputs[0],t.inputs[0]); s=M.n('SeparateColor'); M.l(t.outputs[0],s.inputs[0]); return s
    iv=bpy.data.images.get('nezh_leaf') or img(leaf_img(),'nezh_leaf',False)
    # лист: молодая светлая зелень, просвечивает, по краю и по жилке тихий свет
    M=Mat('nleaf'); s=tx(M,iv); ge=M.n('NewGeometry'); oi=M.n('ObjectInfo'); r=M.math('FRACT',M.math('ADD',ge.outputs['Random Per Island'],oi.outputs['Random'])); base=M.ramp(r,[(0,LC0[0]),(.40,LC0[1]),(.78,LC0[2]),(1,LC0[3])]); col=M.mix(M.math('MULTIPLY',s.outputs[0],.30),base,(.40,.50,.20)); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=col,Roughness=.46,Specular_IOR_Level=.35,Sheen_Weight=.25,Normal=M.bump(s.outputs[2],.35,.02)); t=M.n('BsdfTranslucent'); M.l(M.mix(1.,col,(2.1,2.0,1.15),'MULTIPLY'),t.inputs[0]); mx=M.n('MixShader'); mx.inputs[0].default_value=.50; M.l(p.outputs[0],mx.inputs[1]); M.l(t.outputs[0],mx.inputs[2]); p.inputs['Emission Color'].default_value=(1.,.86,.42,1); gl_=M.math('ADD',M.math('MULTIPLY',s.outputs[1],.75),M.math('MULTIPLY',s.outputs[0],.30)); a=M.n('Math',operation='MULTIPLY_ADD'); M.l(gl_,a.inputs[0]); a.inputs[1].default_value=.42*GL; a.inputs[2].default_value=.030*GL; M.l(a.outputs[0],p.inputs['Emission Strength']); leaf_=M.out(mx.outputs[0])
    # стебель: тонкий, салатовый, свет внутри
    M=Mat('nstem'); n=M.noise(M.obj(),1.3,3,.6); p=M.n('BsdfPrincipled'); lw=M.n('LayerWeight'); lw.inputs[0].default_value=.4; M.val(p,Base_Color=M.ramp(n,[(.35,(.12,.25,.050)),(.65,(.21,.33,.080))]),Roughness=.42,Subsurface_Weight=.25,Subsurface_Scale=.05); p.inputs['Emission Color'].default_value=(.92,.95,.34,1); a=M.n('Math',operation='MULTIPLY_ADD'); M.l(M.math('MULTIPLY',M.math('SUBTRACT',1.,lw.outputs['Facing']),M.ramp(n,[(.38,(.3,)*3),(.66,(1.6,)*3)])),a.inputs[0]); a.inputs[1].default_value=.13*GL; a.inputs[2].default_value=.015*GL; M.l(a.outputs[0],p.inputs['Emission Strength']); stem_=M.out(p.outputs[0])
    # лепесток: жемчужный, к краю розовеет, середина золотая и светится
    n=512; v=np.linspace(-1,1,n)[None]; u=np.linspace(0,1,n)[:,None]; ve=sum(np.exp(-((v-q*(.35+.65*u))/.035)**2) for q in(-.66,-.36,-.12,.12,.36,.66))*(1-.6*u); ip=bpy.data.images.get('nezh_petal') or img(np.stack([np.clip(ve,0,1),np.repeat(u,n,1),np.clip(np.abs(v)**2.2*.55*u+u**3.2*.65,0,1)],-1),'nezh_petal',False)
    M=Mat('npetal'); s=tx(M,ip); c=M.ramp(s.outputs[1],[(0,(.95,.62,.12)),(.16,(.96,.78,.34)),(.34,(.88,.83,.74)),(1,(.88,.83,.82))]); c=M.mix(M.math('MULTIPLY',s.outputs[2],.95),c,(.86,.44,.54)); c=M.mix(M.math('MULTIPLY',s.outputs[0],.12),c,(.86,.66,.62)); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=c,Roughness=.50,Sheen_Weight=.35,Subsurface_Weight=.15,Subsurface_Scale=.05,Normal=M.bump(s.outputs[0],.12,.01)); t=M.n('BsdfTranslucent'); M.l(c,t.inputs[0]); mx=M.n('MixShader'); mx.inputs[0].default_value=.45; M.l(p.outputs[0],mx.inputs[1]); M.l(t.outputs[0],mx.inputs[2]); M.l(M.ramp(s.outputs[1],[(0,(4.5,2.4,.55)),(.20,(2.0,1.2,.45)),(.45,(1.,.84,.68)),(1,(1.,.84,.80))]),p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=.13*GL; pet_=M.out(mx.outputs[0])
    fruitm(B_[3])
    M=Mat('nanth'); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=(.85,.58,.14),Roughness=.6); p.inputs['Emission Color'].default_value=(1.,.72,.24,1); p.inputs['Emission Strength'].default_value=1.3*GL; an_=M.out(p.outputs[0])
    M=Mat('nbud'); s=tx(M,ip); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=M.ramp(s.outputs[1],[(0,(.20,.30,.07)),(.28,(.34,.42,.14)),(.46,(.88,.80,.66)),(.8,(.90,.62,.64)),(1,(.86,.44,.52))]),Roughness=.45,Subsurface_Weight=.25,Subsurface_Scale=.04,Sheen_Weight=.3); p.inputs['Emission Color'].default_value=(1.,.72,.50,1); p.inputs['Emission Strength'].default_value=.12*GL; bud_=M.out(p.outputs[0])
    M=Mat('nit'); n=M.noise(M.obj(),1.1,3,.6); e=M.n('Emission'); M.val(e,Color=M.ramp(n,[(.35,(1.,.62,.16)),(.75,(1.,.86,.52))]),Strength=M.math('MULTIPLY',M.math('POWER',M.math('MULTIPLY',n,1.75),4.),1.1*GL)); nit_=M.out(e.outputs[0])
    M=Mat('nusik'); p=M.n('BsdfPrincipled'); M.val(p,Base_Color=(.24,.42,.09),Roughness=.4,Subsurface_Weight=.2,Subsurface_Scale=.03); p.inputs['Emission Color'].default_value=(.95,1.,.40,1); p.inputs['Emission Strength'].default_value=.13*GL; us_=M.out(p.outputs[0])
    return [leaf_,stem_,pet_,B_[3],an_,bud_,nit_,us_]     # 0 лист 1 стебель 2 лепесток 3 плод 4 тычинки 5 бутон 6 нить света 7 усик
LC0=[(.062,.165,.034),(.095,.225,.045),(.155,.300,.066),(.270,.370,.105)]; LC1=[(.095,.200,.040),(.150,.265,.055),(.230,.325,.075),(.360,.390,.120)]
def nleaf(G,o,f,up,s,R,det=1):
    na,nr=(200,20) if det==2 else (64,8) if det else (26,3); a=np.linspace(-np.pi,np.pi,na+1); a=np.sign(a)*np.abs(a/np.pi)**1.12*np.pi; k=np.linspace(0,1,nr+1); rr=soft(a)[None]*k[:,None]; x=np.sin(a)[None]*rr; y=np.cos(a)[None]*rr; ph=R.uniform(0,6.28,2)
    z=.34*np.abs(x)**1.25*R.uniform(.5,1.3)-.34*np.maximum(y,0)**2.1*R.uniform(.4,1.5)-.25*x*x+.022*np.sin(y*9+ph[0])*(np.abs(x)/.4)**2+.05*np.sin(y*4+ph[1])*x      # лоток вдоль жилки, кончик опущен, край чуть волнистый
    P=np.stack([x,y,z],-1)*s; G.grid(o+P@basis(f,up),np.stack([x/US+.5,(y+UY)/US],-1),0)
def nflower(G,o,f,s,R,det=1,op=1.):
    """пять округлых лепестков внахлёст, лёгкая вертушка, золотая середина"""
    B=basis(f,nrm(R.normal(size=3))); nu,nv=(18,10) if det==2 else (12,6) if det else (5,3); u=np.sin(np.linspace(0,np.pi/2,nu+1))[:,None]; v=np.linspace(-1,1,nv+1)[None]
    for i in range(5):
        c=i*2*np.pi/5+R.normal()*.05; L=R.uniform(.94,1.06); w=.50*np.clip(u,0,1)**.66*np.clip(1-u**3.6,0,1)**.5+.035*(1-u)+.018; r=.04+.98*L*u-.03*(1-v*v)*0-.05*(np.abs(v)<.15)*(u>.97)
        lift=.44*(1-np.exp(-u*5.))*op-.30*np.clip(u-.35,0,1)**1.7*R.uniform(.5,1.5)+.17*v*v*u*(1-.4*u)+.11*v*u+.025*np.sin(v*7+R.uniform(0,6))*u*u*np.abs(v)
        x=np.cos(c)*r-np.sin(c)*v*w; z=np.sin(c)*r+np.cos(c)*v*w; G.grid(o+np.stack([x+0*lift,lift+0*x,z+0*lift],-1)*s@B,np.stack([v*.5+.5+0*u,u+0*v],-1),2)
    for i in range(6 if det else 2):
        a=i*1.047+R.uniform(0,.6); t=np.linspace(0,1,5)[:,None]; q=np.array([math.cos(a)*.16,.62,math.sin(a)*.16])*s*R.uniform(.8,1.1); tube(G,o+(q*t)@B,np.array([.010,.010,.012,.040,.018])*s,5 if det else 3,4)
    t=np.linspace(0,1,5); tube(G,o+(np.array([0,-.24,0])*s*t[:,None]+np.array([0,.06,0])*s)@B,np.array([.12,.085,.06,.05,.03])*s,7 if det else 4,1); return o-.18*s*B[1]
def nbud(G,o,f,s):
    f=nrm(f); t=np.linspace(0,1,10); r=np.interp(t,[0,.12,.30,.45,.68,.86,.96,1],[.07,.15,.15,.20,.235,.15,.05,.004])*s; P=o+f*t[:,None]*s*1.25; m=10; a=np.linspace(0,2*np.pi,m,endpoint=False); B=basis(f,[.2,.5,.8]); tw=a[None]+t[:,None]*1.6; G.grid(P[:,None]+(np.cos(tw)[...,None]*B[0]+np.sin(tw)[...,None]*B[2])*(r[:,None]*(1+.10*np.cos(a*5)[None]*(t[:,None]>.4)))[...,None],np.stack([np.zeros((10,m))+.5,np.repeat(t[:,None],m,1)],-1),5,True)
def ntendril(G,o,f,L,R,r=.012):
    """усик: лёгкая дуга, потом завиток, который сужается к кончику"""
    f=nrm(f); n=84; t=np.linspace(0,1,n); B=basis(f,nrm(R.normal(size=3))); flat=R.random()<.72; T_=R.uniform(1.5,2.4) if flat else R.uniform(1.8,3.2); c0=R.uniform(.50,.62); k=np.clip((t-c0)/(1-c0),0,1); a=T_*6.283*k**.86; r0_=.115*L*R.uniform(.7,1.15); rad=r0_*(1-.86*k**.8); arch=R.uniform(.10,.24)*L*np.sin(np.minimum(t/c0,1)*np.pi*.5)**1.3; ax=np.where(t<c0,t,c0)*L
    if flat: u_=rad*np.sin(a); v_=r0_-rad*np.cos(a)       # улитка: завиток в одной плоскости
    else: u_=.30*L*k**.85; v_=r0_-rad*np.cos(a)      # пружинка, которая сужается
    w_=np.zeros(n)+(.05*L*k if flat else rad*np.sin(a)); P=o+f*(ax+u_)[:,None]+B[0]*(arch+v_-(r0_-rad[0]))[:,None]+B[2]*w_[:,None]-np.array([0,0,1.])*(.06*L*t*t)[:,None]
    P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4; tube(G,P,r*(1-.70*t),6,7)
bm.leaf,bm.flower,bm.bud,bm.tendril=nleaf,nflower,nbud,ntendril
def build2(s,path,out,R=R,r0=.075,r1=.03,step=.5,ls=.6,pf=.25,pr=.0,pt=.6,pb=.2,det=1,fs=1.,hang=False,tip=True,cam=None,big=0.):
    ls0=ls; G=s.G; L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]; tot=s.tot=L[-1]; s.L=L; rad=r0+(r1-r0)*(L/tot)**1.2
    def stem_(P,r,m,mi): a=G.n; tube(G,P,r,m,mi); s.tag.append((a,G.n,0,np.repeat(path,m,0),np.repeat(L,m),0,0,0,0))
    stem_(path,rad,12 if det==1 else 5,1)
    if det==1: d,N_,B=frame(np.asarray(path,float)); a=L*2.2; stem_(path+(N_*np.cos(a)[:,None]+B*np.sin(a)[:,None])*(rad*.96)[:,None],rad*.13,5,6)
    at=lambda a,q:np.array([np.interp(q,L,a[:,i]) for i in range(3)]); q=step*.5; sd=1; up=np.array([0,0,1.]); t=np.linspace(0,1,9 if det else 5)[:,None]
    while q<tot-.05:
        ls=ls0*(1+(big-1)*(1-sm(q,5.,12.)) if big else 1); k=q/tot; o=at(path,q); d=nrm(at(path,min(q+.1,tot))-at(path,max(q-.1,0))); n=nrm(at(out,q)); s_=nrm(np.cross(d,n))*sd; sd=-sd; o0=o; o=o+n*np.interp(q,L,rad)*.6
        if cam is not None: c_=nrm(cam-o); n=nrm(n+.35*c_*(n@c_>-.2))
        sz=ls*R.uniform(.62,1.22)*(1-(.7*max(k-.70,0)/.30 if tip else 0)); pl=sz*R.uniform(.55,1.0); e=o+nrm(s_*.75+n*.60+up*(.30 if not hang else -.15)+R.normal(size=3)*.22)*pl; c=o*(1-t)+e*t+(n*.22+up*.10)*(pl*np.sin(np.pi*t))
        f=nrm(s_*.62+n*.30-up*R.uniform(.05,.85)+R.normal(size=3)*.22); ax=np.cross(nrm(e-o),d if not hang else -up); a=G.n; tube(G,c,.017*sz*(1-.3*t[:,0])+.0035,6 if det else 3); bm.leaf(G,e,f,nrm(n*1.05+up*.50+R.normal(size=3)*.30),sz,R,det); s.add(a,1,o0,q,R.random(),ax)
        if R.random()<pt: a=G.n; bm.tendril(G,o,nrm(n*.95-s_*.8+up*.45+R.normal(size=3)*.35),R.uniform(1.3,2.7)*ls,R,.013*ls+.002); s.add(a,4,o0,q,R.random())
        w=R.random(); low=big and q<9.; w=(0. if sd>0 else .99) if low and q>1.9 else (.99 if low else w)
        if w<pf and (k>.03 or low):      # кисть: цветок и рядом ещё один или бутон, каждый на своей тонкой ножке
            g0=nrm(n*1.0-s_*.55+up*.28+R.normal(size=3)*.22); rn=.3*R.random() if low else R.random()
            for j in range(1+R.integers(0,3 if det else 2)):
                g_=nrm(g0+(0 if j==0 else 1)*R.normal(size=3)*.55); l=R.uniform(.55,1.0)*ls*(1 if j==0 else .8); h=o+g_*l; r_=np.clip(rn+R.normal()*.08*j,0,1); a=G.n
                if j<2: b_=bm.flower(G,h,nrm(g_+(c_*.35 if cam is not None else 0)),ls*(.70 if low else 1.)*R.uniform(.54,.74)*(1 if j==0 else .85),R,det,R.uniform(.8,1.05)); s.add(a,2,o0,q,r_,c=h,d=g_)
                else: b_=h; bm.bud(G,h,g_,ls*R.uniform(.34,.46)); s.add(a,5,o0,q,r_)
                a=G.n; tube(G,o*(1-t)**2+2*t*(1-t)*(o+g_*l*.45+up*.16*ls)+b_*t*t,.013*ls+.002,5 if det else 3); s.add(a,2 if j<2 else 5,o0,q,r_)
        elif w<pf+pr:
            rn=R.random(); g_=nrm(n*1.2-s_*.4+R.normal(size=3)*.2); l=R.uniform(.5,.9)*ls; sF=ls*fs*R.uniform(.9,1.15); h=o+g_*l*.8-up*l*.75; a=G.n; tube(G,o*(1-t)**2+2*t*(1-t)*(o+g_*l*.9+up*.1)+h*t*t,.016*ls+.002,6); bm.fruit(G,h,sF,R,det,-up+g_*.08); v_=G.V[-2]; ax_=h+(-up+g_*.08)*np.clip(((v_-h)@(-up+g_*.08)),0,9)[:,None]; tt=np.clip(((v_-h)@(-up+g_*.08))/sF,0,1); G.V[-2]=ax_+(v_-ax_)*(1.40-.40*tt**1.3)[:,None]; FR.append((h-up*sF*.5,sF)); s.add(a,3,o0,q,rn)
        elif w<pf+pr+pb:
            for j in range(R.integers(1,3)): g_=nrm(n*.8-s_*.5+up*.5+R.normal(size=3)*.45); l=R.uniform(.35,.7)*ls; a=G.n; tube(G,o+(g_*l)*t+up*(.10*l*np.sin(np.pi*t)),.012*ls+.002,5 if det else 3); bm.bud(G,o+g_*l,g_,ls*R.uniform(.30,.46)); s.add(a,5,o0,q,R.random())
        q+=step*R.uniform(.75,1.2)*(1 if k<.8 or not tip else .6)
    PTH.append((path,out))
# листва тамалы: гладкий вытянутый лист вместо гранёного
def soft_leaves(P,D,r,size,asp=.42,curl=.25):
    n=len(P); a,b,c=fl.frames(D,r); s=size*r.uniform(.65,1.25,n); u=np.linspace(0,1,6); w=np.sin(np.pi*u**.85)**.8*asp*.5; w[0]=.012; w[-1]=.004; V=np.zeros((n,6,3,3),'f4')
    for i in range(6):
        m=P+a*(s*u[i])[:,None]-c*(s*curl*u[i]**1.8)[:,None]
        for j,k in enumerate((-1,0,1)): V[:,i,j]=m+b*(s*w[i]*k)[:,None]+c*(s*w[i]*.45*abs(k))[:,None]
    ix=np.arange(18).reshape(6,3); q=np.stack([ix[:-1,:-1],ix[:-1,1:],ix[1:,1:],ix[1:,:-1]],-1).reshape(-1,4); return V.reshape(-1,3),(q[None]+np.arange(n)[:,None,None]*18).reshape(-1,4)

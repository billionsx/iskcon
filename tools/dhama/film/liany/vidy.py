# Три вида: jati (жасмин крупноцветковый, Jasminum grandiflorum: перистый лист, пять продолговатых белых лепестков, розовая изнанка и бутоны),
# champa (Magnolia champaca: узкие золотые лепестки в несколько кругов, лист ланцетный), kadamba (Neolamarckia cadamba: золотой шар с белыми столбиками, широкий лист с ровными жилками).
# Исполняется после nezh.py, подменяет лист, цветок, бутон и плод. Вид: A['vid'].
VID=A.get('vid','jati'); simple=nleaf
def edge(w,yp,tip,back,pw=1.1):
    y=np.linspace(-back,1.,500); W_=np.where(y<yp,w*np.sqrt(np.clip(1-((y-yp)/(yp+back))**2,0,1)),w*np.cos(np.pi/2*np.clip((y-yp)/(1-yp),0,1)**pw)**tip); a=np.arctan2(W_,y+1e-9); r=np.hypot(W_,y); k=np.argsort(a); g=np.linspace(0,np.pi,361); o=np.interp(g,a[k],r[k]); o[0]=1.; return g,np.maximum(cv2.GaussianBlur(np.r_[o[::-1],o][None].astype('f4'),(0,0),1.6)[0][361:],.03)
ED=dict(jati=edge(.25,.36,1.10,.02),champa=edge(.185,.42,1.25,.02),kadamba=edge(.315,.38,1.25,.05,1.35))[VID]
def soft(a,r=None,k=1.): return np.interp(np.abs((a+np.pi)%(2*np.pi)-np.pi),*ED)
def leaf_img(n=1024):
    X,Y=np.meshgrid((np.linspace(0,1,n)-.5)*US,np.linspace(0,1,n)*US-UY); V=np.zeros((n,n),'f4')
    def curve(P,w0,w1,am):
        nonlocal V
        im=np.zeros((n,n),'f4'); px=((np.array(P)/US+[.5,UY/US])*n)
        for i in range(len(px)-1): cv2.line(im,tuple(int(v*16) for v in px[i]),tuple(int(v*16) for v in px[i+1]),am,max(1,int(round((w0+(w1-w0)*i/len(px))*n))),cv2.LINE_AA,4)
        V=np.maximum(V,im)
    t=np.linspace(0,1,20)[:,None]; curve(np.concatenate([0*t,t*.97],1),.011,.003,1.); N={'jati':5,'champa':13,'kadamba':10}[VID]; an={'jati':.95,'champa':1.05,'kadamba':.88}[VID]
    for sd in(-1,1):
        for i in range(N):
            y0=.05+.80*(i+.25*(sd>0))/N; L=.62*float(np.interp(y0,[0,.35,.9],[.72,1.,.30]))*ED[1].max()*.62/.62*(1.22 if VID=='kadamba' else .72 if VID=='jati' else .60); e=np.array([sd*math.sin(an)*L,y0+math.cos(an)*L+.10*L]); b=np.array([sd*math.sin(an+.18)*L*.55,y0+math.cos(an+.18)*L*.45]); P=np.array([0,y0])*(1-t)**2+2*t*(1-t)*b+t*t*e; curve(P,.0065 if VID=='kadamba' else .0042,.0018,.72 if VID=='kadamba' else .45)
    V=cv2.GaussianBlur(V,(0,0),1.6); V2=cv2.GaussianBlur(V,(0,0),14); a=np.arctan2(X,Y); r=np.hypot(X,Y); ed=np.clip(r/np.maximum(soft(a),.02),0,1.2); rim=np.exp(-((1-np.minimum(ed,1))/.055)**1.5)*(r>.12)
    return np.stack([V,rim.astype('f4'),np.clip(.6-.35*V+.22*(fbm(n,20,4,9)-.5)-(.75 if VID=='kadamba' else .35)*V2,0,1)],-1)
_c=creeper_mats
def back(M_,col,k=1.):      # изнанка лепестка другого цвета
    m=M_; N=m.node_tree.nodes; L=m.node_tree.links; p=next(n for n in N if n.type=='BSDF_PRINCIPLED'); s=p.inputs['Base Color'].links[0].from_socket; g=N.new('ShaderNodeNewGeometry'); x=N.new('ShaderNodeMix'); x.data_type='RGBA'; f=N.new('ShaderNodeMath'); f.operation='MULTIPLY'; f.inputs[1].default_value=k; v_=N.new('ShaderNodeMath'); v_.operation='SUBTRACT'; v_.inputs[0].default_value=1.; L.new(g.outputs['Backfacing'],v_.inputs[1]); L.new(v_.outputs[0],f.inputs[0]); L.new(f.outputs[0],x.inputs[0]); L.new(s,x.inputs[6]); x.inputs[7].default_value=(*col,1)
    for i in(p.inputs['Base Color'],)+tuple(n.inputs[0] for n in N if n.type=='BSDF_TRANSLUCENT'): [L.remove(l) for l in list(i.links)]; L.new(x.outputs[2],i)
def petal_ramp(m,cs,es,st):
    r=[n for n in m.node_tree.nodes if n.type=='VALTORGB']; pr=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); em_=pr.inputs['Emission Color'].links[0].from_node if pr.inputs['Emission Color'].links else None
    for n in r:
        for e,c in zip(n.color_ramp.elements,es if n is em_ or n==em_ else cs): e.color=(*c,1)
    pr.inputs['Emission Strength'].default_value=st*GL
def mixcol(m,a,k):      # куда уходит край лепестка
    for n in m.node_tree.nodes:
        if n.type in('MIX','MIX_RGB'):
            for i in n.inputs:
                if i.type=='RGBA' and not i.links and tuple(round(v,2) for v in i.default_value[:3])in((.86,.44,.54),(.86,.66,.62)): i.default_value=(*a,1)
def creeper_mats():
    M=_c(); pt,an,bd,fr=M[2],M[4],M[5],M[3]; P=lambda m: next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    if VID=='jati':
        petal_ramp(pt,[(.93,.80,.40),(.93,.90,.74),(.93,.92,.89),(.93,.92,.91)],[(3.2,2.0,.7),(1.6,1.25,.7),(1.,.93,.84),(1.,.92,.90)],.17); mixcol(pt,(.93,.80,.83),0); back(pt,(.88,.44,.56),.85); r=[n for n in bd.node_tree.nodes if n.type=='VALTORGB'][0]
        for e,c in zip(r.color_ramp.elements,[(.16,.27,.06),(.62,.34,.30),(.86,.50,.58),(.92,.68,.73),(.95,.86,.86)]): e.color=(*c,1)
    if VID!='jati':
        for n in M[1].node_tree.nodes:
            if n.type=='VALTORGB' and n.color_ramp.elements[0].color[1]<.3 and n.color_ramp.elements[0].color[1]>n.color_ramp.elements[0].color[0]: n.color_ramp.elements[0].color=(.035,.150,.018,1); n.color_ramp.elements[1].color=(.070,.215,.030,1)
        P(M[1]).inputs['Emission Color'].default_value=(.55,.95,.30,1)
    if VID=='champa':
        petal_ramp(pt,[(.44,.22,.008),(.66,.36,.012),(.80,.50,.022),(.88,.62,.050)],[(1.6,.7,.08),(1.,.50,.07),(.8,.45,.08),(.9,.55,.12)],.075); mixcol(pt,(.74,.40,.030),0); r=[n for n in bd.node_tree.nodes if n.type=='VALTORGB'][0]
        for e,c in zip(r.color_ramp.elements,[(.20,.30,.07),(.42,.42,.08),(.66,.40,.015),(.74,.44,.015),(.80,.50,.03)]): e.color=(*c,1)
        P(an).inputs['Base Color'].default_value=(.62,.62,.16,1); P(an).inputs['Emission Strength'].default_value=.25*GL
    if VID=='kadamba':
        petal_ramp(pt,[(.36,.12,.004),(.56,.22,.007),(.78,.38,.012),(.90,.54,.030)],[(1.,.32,.03),(.9,.34,.04),(.8,.40,.06),(.9,.55,.12)],.09); mixcol(pt,(.80,.40,.030),0); P(an).inputs['Base Color'].default_value=(.94,.88,.70,1); P(an).inputs['Emission Color'].default_value=(1.,.88,.62,1); P(an).inputs['Emission Strength'].default_value=.30*GL
        r=[n for n in bd.node_tree.nodes if n.type=='VALTORGB'][0]
        for e,c in zip(r.color_ramp.elements,[(.20,.32,.06),(.36,.42,.08),(.46,.36,.02),(.58,.36,.012),(.64,.36,.012)]): e.color=(*c,1)
        q=P(fr); [fr.node_tree.links.remove(l) for l in list(q.inputs['Base Color'].links)+list(q.inputs['Emission Color'].links)+list(q.inputs['Emission Strength'].links)]; q.inputs['Base Color'].default_value=(.62,.36,.030,1); q.inputs['Emission Color'].default_value=(1.,.50,.08,1); q.inputs['Emission Strength'].default_value=.10*GL
    if VID!='kadamba':      # кожица: золотая, у плечиков румянец и немного зелени
        F_=Mat('mango'); u=F_.n('UVMap'); u.uv_map='uv'; x=F_.n('SeparateXYZ'); F_.l(u.outputs[0],x.inputs[0]); ge=F_.n('NewGeometry'); cs=F_.math('MULTIPLY_ADD' if 0 else 'ADD',F_.math('MULTIPLY',F_.math('COSINE',F_.math('MULTIPLY',x.outputs[0],6.2832)),.5),.5); up_=F_.math('SUBTRACT',1.,F_.math('MULTIPLY',x.outputs[1],1.35)); bl=F_.math('MULTIPLY',F_.math('MAXIMUM',up_,0.),F_.math('ADD',.35,F_.math('MULTIPLY',cs,.75)))
        base=F_.ramp(bl,[(0,(.90,.56,.018)),(.30,(.92,.48,.018)),(.62,(.88,.27,.022)),(.95,(.70,.13,.030))]); q=F_.n('BsdfPrincipled'); F_.val(q,Base_Color=base,Roughness=.36,Specular_IOR_Level=.45,Subsurface_Weight=.25,Subsurface_Scale=.06,Coat_Weight=.15); F_.l(F_.ramp(bl,[(0,(1.,.56,.06)),(.5,(1.,.34,.05)),(1,(1.,.22,.05))]),q.inputs['Emission Color']); q.inputs['Emission Strength'].default_value=.11*GL; M[3]=F_.out(q.outputs[0])
    return M
def vleaf(G,o,f,up,s,R,det=1):
    if VID!='jati': return simple(G,o,f,up,s*(1.15 if VID=='kadamba' else 1.25),R,det)
    # перистый лист: ось с парами листочков и конечный, он крупнее
    s=s*1.28; B=basis(f,up); n=3 if det else 2; t=np.linspace(0,1,8 if det else 4); dr=-.20*t**2*R.uniform(.3,1.4); ax=o+np.stack([0*t,.62*t,dr],1)*s@B; tube(G,ax,(.011*(1-.5*t)+.002)*s,5 if det else 3); at=lambda k: o+(np.array([0,.62*k,-.20*k*k*(dr[-1]/-.20)])*s)@B
    for i in range(n):
        k=.22+.62*i/max(n-1,1) if n>1 else .5
        for sd in(-1,1): a=R.uniform(.88,1.15); f_=np.array([sd*math.sin(a),math.cos(a),R.uniform(-.25,.12)])@B; simple(G,at(k)+f_*.02*s,f_,nrm(np.array([sd*R.uniform(-.1,.30),0,1.])@B),s*R.uniform(.36,.43)*(1-.10*i),R,min(det,1) if det else 0)
    simple(G,at(1.),np.array([0,1.,-.35*R.uniform(.4,1.3)])@B,np.array([0,.25,1.])@B,s*R.uniform(.50,.60),R,min(det,1) if det else 0)
def star(G,o,B,s,R,n,L,w,lift,curl,tw,det,c0=0.,tipw=4.2,cup=.10):
    nu,nv=(16,8) if det==2 else (10,5) if det else (5,2); u=np.sin(np.linspace(0,np.pi/2,nu+1))[:,None]; v=np.linspace(-1,1,nv+1)[None]
    for i in range(n):
        c=c0+i*2*np.pi/n+R.normal()*.06; l=L*R.uniform(.93,1.06); W_=w*np.clip(u,0,1)**.55*np.clip(1-u**tipw,0,1)**.5+.022*(1-u)+.010; r=.03+l*u*math.cos(lift); h=l*u*math.sin(lift)+curl*u**2.2*R.uniform(.6,1.4)+cup*(v*W_/w)**2*u*.9+tw*v*u*W_/w
        x=np.cos(c)*r-np.sin(c)*v*W_; z=np.sin(c)*r+np.cos(c)*v*W_; G.grid(o+np.stack([x+0*h,h+0*x,z+0*h],-1)*s@B,np.stack([v*.5+.5+0*u,u+0*v],-1),2)
def vflower(G,o,f,s,R,det=1,op=1.):
    f=nrm(f); B=basis(f,nrm(R.normal(size=3)))
    if VID=='jati':
        star(G,o,B,s,R,5,1.0,.25,.12,-.10,.10,det,tipw=3.0); t=np.linspace(0,1,6); tube(G,o+(np.array([0,-1.05,0])*s*t[:,None]+np.array([0,.03,0])*s)@B,np.array([.062,.045,.040,.040,.046,.030])*s,7 if det else 4,5)
        for i in range(2): a=i*3.1+R.uniform(0,1); tube(G,o+np.array([math.cos(a)*.03,.03,math.sin(a)*.03])*s@B+np.linspace(0,1,3)[:,None]*f*.10*s,np.array([.016,.024,.006])*s,4,4)
        return o-1.0*s*f
    if VID=='champa':
        c=R.uniform(0,6); star(G,o,B,s,R,5,1.18,.15,.30,-.26,.05,det,c,2.1,.10); star(G,o+f*.04*s,B,s,R,4,1.08,.115,.68,-.10,.05,det,c+.6,2.,.09); star(G,o+f*.07*s,B,s,R,3,.84,.09,1.05,-.02,.04,det,c+.2,2.,.08)
        t=np.linspace(0,1,6); tube(G,o+f*(t[:,None]*.52*s),np.array([.085,.10,.075,.070,.055,.012])*s,8 if det else 4,4); 
        if det:
            for i in range(16): a=i*2.4; k=.10+.24*(i%4)/4; d=np.array([math.cos(a),.55,math.sin(a)]); tube(G,o+f*k*s+np.linspace(0,1,3)[:,None]*(d@B)*.13*s,np.array([.014,.016,.004])*s,4,4)
        t=np.linspace(0,1,5); tube(G,o+(np.array([0,-.22,0])*s*t[:,None]+np.array([0,.05,0])*s)@B,np.array([.10,.075,.055,.05,.035])*s,7 if det else 4,1); return o-.17*s*f
    # кадамба: шар из золотых трубочек, над ним белые столбики
    N=420 if det==2 else 210 if det else 46; i=np.arange(N)+.5; ph=np.arccos(1-2*i/N); th=np.pi*(1+5**.5)*i+R.uniform(0,6); D=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1); D=nrm(D+R.normal(size=D.shape)*.03); S_=s*.80
    a=nrm(np.cross(D,[.31,.2,.93])); b=np.cross(D,a); m=5 if det else 3; q=np.linspace(0,2*np.pi,m,endpoint=False); ring=(np.cos(q)[None,:,None]*a[:,None]+np.sin(q)[None,:,None]*b[:,None])
    n0=12 if det else 6; g=np.linspace(0,np.pi,n0); g2=np.linspace(0,2*np.pi,n0*2,endpoint=False); G.grid(o+S_*.36*np.stack([np.sin(g)[:,None]*np.cos(g2)[None],np.repeat(np.cos(g)[:,None],n0*2,1),np.sin(g)[:,None]*np.sin(g2)[None]],-1),np.stack([np.full((n0,n0*2),.5),np.full((n0,n0*2),.10)],-1),2,True)
    kr=.052*math.sqrt(210/N); rows=[(.30,.55,.15),(.47,.60,.45),(.55,1.35,.85),(.575,.95,1.)]; X=np.stack([o+S_*(D[:,None]*r+ring*kr*w) for r,w,_ in rows],1); U=np.stack([np.stack([np.full((N,m),.5),np.full((N,m),u)],-1) for *_,u in rows],1)
    for A_,U_,mi in((X,U,2),(np.stack([o+S_*(D[:,None]*r+ring*w) for r,w in((.50,.010),(.74,.008),(.77,.022),(.815,.004))],1),np.zeros((N,4,m,2)),4)):
        if mi==4 and not det: A_=A_[::2]; U_=U_[::2]
        n_,k,_=A_.shape[:3]; ix=np.arange(n_*k*m).reshape(n_,k,m)+G.n; jx=np.roll(ix,-1,2); Q_=np.stack([ix[:,:-1],jx[:,:-1],jx[:,1:],ix[:,1:]],-1).reshape(-1,4); G.V.append(A_.reshape(-1,3)); G.U.append(U_.reshape(-1,2)); G.Q.append(Q_); G.M.append(np.full(len(Q_),mi)); G.n+=n_*k*m
    return o-.30*S_*f
def vbud(G,o,f,s):
    f=nrm(f)
    if VID=='kadamba': n,m=22,30; t=np.linspace(0,np.pi,n); a=np.linspace(0,2*np.pi,m,endpoint=False); B=basis(f,[.2,.5,.8]); r=.30*s*(1+.075*np.cos(a*10)[None]*np.sin(t*10)[:,None]*np.sin(t)[:,None]**.5); G.grid(o+f*.30*s+(np.sin(t)[:,None]*np.cos(a)[None]*r)[...,None]*B[0]+(np.sin(t)[:,None]*np.sin(a)[None]*r)[...,None]*B[2]-(np.cos(t)[:,None]*r)[...,None]*f,np.stack([np.zeros((n,m))+.5,np.repeat(t[:,None]/np.pi,m,1)],-1),5,True); return
    pr=([0,.10,.22,.50,.70,.84,.95,1],[.05,.060,.045,.050,.125,.12,.05,.004]) if VID=='jati' else ([0,.08,.25,.45,.65,.85,.95,1],[.06,.13,.16,.17,.14,.08,.035,.004]); t=np.linspace(0,1,14); r=np.interp(t,*pr)*s; L=2.0 if VID=='jati' else 1.75; P=o+f*t[:,None]*s*L; m=10; a=np.linspace(0,2*np.pi,m,endpoint=False); B=basis(f,[.2,.5,.8]); tw=a[None]+t[:,None]*1.6; G.grid(P[:,None]+(np.cos(tw)[...,None]*B[0]+np.sin(tw)[...,None]*B[2])*(r[:,None]*(1+.10*np.cos(a*5)[None]*(t[:,None]>.55)))[...,None],np.stack([np.zeros((14,m))+.5,np.repeat(t[:,None],m,1)],-1),5,True)
_fr=bm.fruit
def vfruit(G,o,s,R,det=1,f=(0,0,-1)):
    f=nrm(np.asarray(f,float))
    if VID!='kadamba':      # спелый манго: широкие плечи, одна щека полнее, внизу лёгкий носик
        n,m=(26,28) if det else (10,10); t=np.linspace(0,1,n); r=np.sin(np.pi*t**.86)**.56*(1.03-.12*t)*.335/(1.40-.40*t**1.3)*s; r[0]=.03*s; r[-1]=.010*s; e=R.normal(size=3); b=nrm(e-f*(e@f)); c=np.cross(f,b); a=np.linspace(0,2*np.pi,m,endpoint=False); mid=b*((.115*np.sin(np.pi*t)-.12*np.clip((t-.62)/.38,0,1)**1.6)*s)[:,None]; P=o+f*(t*1.06*s)[:,None]+mid
        G.grid(P[:,None]+(np.cos(a)[None,:,None]*b*(1+.10*np.sin(np.pi*t))[:,None,None]+np.sin(a)[None,:,None]*c*.84)*r[:,None,None],np.stack([np.repeat((a/6.2832)[None],n,0),np.repeat(t[:,None],m,1)],-1),3,True); tube(G,o+f*np.linspace(-.07,.03,4)[:,None]*s,np.array([.024,.026,.034,.03])*s,7,1); return
    n,m=(26,34) if det else (9,9); t=np.linspace(0,1,n); a=np.linspace(0,2*np.pi,m,endpoint=False); B=basis(f,[.3,.8,.1]); g=np.pi*t; r=.26*s*(1+.045*np.cos(a*13)[None]*np.cos(g*13)[:,None]*(np.sin(g)[:,None]>.2)); c=o+f*.27*s; G.grid(c+(np.sin(g)[:,None]*np.cos(a)[None]*r)[...,None]*B[0]+(np.sin(g)[:,None]*np.sin(a)[None]*r)[...,None]*B[2]-(np.cos(g)[:,None]*r)[...,None]*f,np.stack([np.repeat((a/6.2832)[None],n,0),np.repeat(t[:,None],m,1)],-1),3,True); tube(G,o+f*np.linspace(-.05,.05,4)[:,None]*s,np.array([.030,.04,.045,.03])*s,7,1)
bm.leaf,bm.flower,bm.bud,bm.fruit=vleaf,vflower,vbud,vfruit; [bpy.data.images.remove(bpy.data.images[x]) for x in('nezh_leaf',) if x in bpy.data.images]

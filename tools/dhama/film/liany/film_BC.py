exec(open('/home/user/w/L/film_tree.py').read())
TREE,big,TP,TD,_=tamala_(); put(TREE.mesh('trunk',[BK])); P0,r0_=big[0]
ground(90,420,soilh,1,SO); litter(16,12000,5200,260); backtrees(); leafcloud(TP,TD,int(7.2*len(TP)),1.15,1.15)
exec(open('/home/user/w/L/film_vines.py').read())
# изгородь вокруг молодой лианы: тонкие колья и две жерди
wood=Mat('wood'); p=wood.n('BsdfPrincipled'); nn=wood.noise(wood.obj(),3.,6,.6); wood.val(p,Base_Color=wood.ramp(nn,[(.3,(.16,.085,.035)),(.7,(.34,.20,.085))]),Roughness=.55,Normal=wood.bump(nn,.5,.02)); wood=wood.out(p.outputs[0]); FN=[]; RF=1.62; NF=18; rf=np.random.default_rng(3); fc=s0+np.array([-.30,.30,0]); angs=np.arange(NF)/NF*2*np.pi+.12
for i,a in enumerate(angs):
    x,y=fc[0]+RF*math.cos(a),fc[1]+RF*math.sin(a)*.95; z=float(soilh(np.array([x]),np.array([y]))[0]); G=Geo(); h=rf.uniform(1.10,1.30); t=np.linspace(0,1,8)[:,None]; tube(G,np.concatenate([0*t+.05*np.sin(t*4+i),0*t,t*h],1),.062*(1-.12*t[:,0]),9,0); tube(G,np.array([[.05*math.sin(4+i),0,h],[.05*math.sin(4+i),0,h+.02]]),np.array([.055,.005]),9,0); FN.append((put(G.mesh('st',[wood])),x,y,z-.15,4.0+.45*(((i+5)%NF)/NF)))
RL=[]
for hr in(.36,.84):
    a=np.linspace(0,2*np.pi,140)+.12; G=Geo(); path_=np.stack([fc[0]+(RF+.03)*np.cos(a),fc[1]+(RF*.95+.03)*np.sin(a),float(soilh(np.array([fc[0]]),np.array([fc[1]]))[0])+hr+.02*np.sin(a*9)],1); tube(G,path_,.040,7,0); V_=np.concatenate(G.V).astype('f4'); RL.append((put(G.mesh('rail',[wood])),V_,np.repeat(np.arange(140)/139,7),np.repeat(path_,7,0)))
area((-13,11,22),(0,0,11),5,8500,(.90,.93,1.)); area((12,12,20),(0,0,11),4,19500,(1.,.72,.40)); area((-14,-18,22),(0,0,9),7,7500,(.95,.90,.92)); area((9,9,30),(0,0,20),3.5,9000,(1.,.70,.34)); world((.10,.16,.24),.10)
light2((-1.,-6.5,3.2),420,(1.,.72,.36),.5,lambda Q:1-.75*sm(Q,5.,6.2))
SUNL=bpy.data.lights.new('ray','SPOT'); SUNL.spot_size=math.radians(34); SUNL.spot_blend=.8; SUNL.color=(1.,.80,.48); SUNL.shadow_soft_size=1.2; o=bpy.data.objects.new('ray',SUNL); S.collection.objects.link(o); o.location=(-9,-13,41); o.rotation_euler=(Vector((0,0,18))-Vector(o.location)).to_track_quat('-Z','Y').to_euler(); lights.append((SUNL,62000,lambda Q:sm(Q,6.95,7.6)*(1-.55*sm(Q,8.,8.6))))
def scene(Q):
    vines(Q)
    for o,x,y,z,t0 in FN: k=float(sm(Q,t0,t0+.18)); o.hide_render=k<.02; o.matrix_world=Matrix.Translation((x,y,z-1.9*(1-k)))
    for o,V_,u,c in RL: k=sm(Q,4.12,4.56)*1.02; P=np.where((u<=k)[:,None],V_,c[min(int(k*139),139)*7]); o.hide_render=bool(k<.01); o.data.vertices.foreach_set('co',P.astype('f4').ravel()); o.data.update()
def CAM(Q):
    loc=kv(Q,(3.9,(1.2,-15.5,3.6)),(4.55,(1.0,-14.9,3.5)),(5.0,(.7,-14.9,4.6)),(5.55,(.0,-16.,6.4)),(6.0,(0,-18.5,8.8)),(6.55,(.3,-23.5,11.4)),(7.0,(.5,-25.5,12.8)),(7.55,(.2,-25.,13.1)),(8.0,(.8,-21.5,13.8)),(8.55,(1.4,-18.6,14.6)),(9.0,(.4,-18.4,14.9)),(9.55,(-1.6,-18.2,15.4)),(10.05,(-.4,-18.6,15.6)),(10.55,(1.4,-19.4,16.)),(11.3,(1.2,-30,17.)))
    at_=kv(Q,(3.9,(1.55,-3.8,2.0)),(4.55,(1.40,-3.8,2.25)),(5.0,(1.0,-3.0,3.5)),(5.55,(.35,-1.,5.7)),(6.0,(.12,0,8.2)),(6.55,(0,0,12.4)),(7.0,(0,0,15.4)),(7.55,(.1,0,16.6)),(8.0,(.12,0,15.8)),(8.55,(.12,0,15.0)),(9.0,(.1,0,15.1)),(9.55,(.0,0,15.4)),(10.55,(.05,0,15.6)),(11.3,(0,0,18.)))
    lens=ks(Q,(3.9,66),(4.55,62),(5.55,46),(6.55,42),(7.55,42),(8.55,44),(10.55,44),(11.3,46)); fo=np.linalg.norm(loc-kv(Q,(3.9,(1.3,-4.6,1.4)),(4.7,(1.3,-4.4,1.6)),(5.4,(.3,-2.2,4)),(6.5,(0,-2.2,12)),(8,(0,-2.1,17)),(11.3,(0,-2.1,17)))); return dict(loc=loc,at=at_,lens=lens,foc=fo,f=ks(Q,(3.9,.35),(5.5,.26),(8.5,.30),(11.3,.4)))

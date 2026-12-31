# Общие приёмы сцен: материалы, шумы, рендер в EXR, туман и тон в пост-обработке.
import bpy, math, sys, os, time, numpy as np, cv2
from mathutils import Matrix, Vector
A=dict(x.split('=',1) for x in sys.argv[sys.argv.index('--')+1:]) if '--' in sys.argv else {}
W=int(A.get('w',840)); H=int(A.get('h',464)); SPP=int(A.get('spp',24)); OUT=A.get('out','/home/user/w/out/x.png'); T=float(A.get('t',0))
TMP='/home/user/w/tmp/'; os.makedirs(TMP,exist_ok=True)
def start():
    bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
def lerp(a,b,k): return a+(b-a)*k
def sm(x,a,b): k=np.clip((x-a)/(b-a),0,1); return k*k*(3-2*k)
def fbm(n,cells,oct=6,seed=0,gain=.5):
    r=np.random.default_rng(seed); o=np.zeros((n,n),'f4'); a=1; s=0
    for i in range(oct):
        c=int(cells*2**i)
        if c+3>n: break
        g=r.random((c+3,c+3)).astype('f4'); big=cv2.resize(g,(int(n*(c+3)/c),)*2,interpolation=cv2.INTER_CUBIC); q=int(n/c); o+=a*big[q:q+n,q:q+n]; s+=a; a*=gain
    return o/s
class Mat:
    def __init__(s,name):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.N=s.t.nodes; s.N.clear(); s.o=s.N.new('ShaderNodeOutputMaterial')
    def n(s,kind,**k):
        x=s.N.new('ShaderNode'+kind)
        for a,b in k.items():
            if hasattr(x,a): setattr(x,a,b)
        return x
    def l(s,a,b): s.t.links.new(a,b)
    def val(s,node,**k):
        for a,b in k.items():
            i=node.inputs[a.replace('_',' ')]
            if hasattr(b,'is_output') or isinstance(b,bpy.types.NodeSocket): s.l(b,i)
            else: i.default_value=(*b,1) if isinstance(b,tuple) and len(b)==3 and i.type=='RGBA' else b
        return node
    def math(s,op,a,b=None,c=None,clamp=False):
        x=s.n('Math',operation=op,use_clamp=clamp)
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if isinstance(v,bpy.types.NodeSocket): s.l(v,x.inputs[i])
            else: x.inputs[i].default_value=v
        return x.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        x=s.n('Mix',data_type='RGBA',blend_type=mode)
        for i,v in((0,f),(6,a),(7,b)):
            if isinstance(v,bpy.types.NodeSocket): s.l(v,x.inputs[i])
            else: x.inputs[i].default_value=(*v,1) if isinstance(v,tuple) and len(v)==3 else v
        return x.outputs[2]
    def ramp(s,f,stops):
        r=s.n('ValToRGB'); e=r.color_ramp.elements
        while len(e)>1: e.remove(e[-1])
        e[0].position=stops[0][0]; e[0].color=(*stops[0][1],1)
        for p,c in stops[1:]: x=e.new(p); x.color=(*c,1)
        s.l(f,r.inputs[0]); return r.outputs[0]
    def noise(s,vec,scale,detail=5,rough=.5,dist=0):
        x=s.n('TexNoise'); s.val(x,Scale=scale,Detail=detail,Roughness=rough,Distortion=dist); s.l(vec,x.inputs['Vector']); return x.outputs[0]
    def bump(s,h,strength,dist,normal=None):
        b=s.n('Bump'); s.val(b,Strength=strength,Distance=dist,Height=h)
        if normal: s.l(normal,b.inputs['Normal'])
        return b.outputs[0]
    def pos(s): return s.n('NewGeometry').outputs['Position']
    def obj(s): return s.n('TexCoord').outputs['Object']
    def out(s,sh): s.l(sh,s.o.inputs[0]); return s.m
def img(arr,name,color=True):
    p=TMP+name+'.png'; a=np.clip(arr,0,1); a=(a*255+.5).astype('u1'); cv2.imwrite(p,cv2.flip(a[...,::-1] if a.ndim==3 else a,0)); i=bpy.data.images.load(p); i.colorspace_settings.name='sRGB' if color else 'Non-Color'; return i
def mesh(name,V,F,mats=(),mi=None,smooth=False):
    m=bpy.data.meshes.new(name); m.from_pydata(V,[],F)
    for x in mats: m.materials.append(x)
    if mi is not None: m.polygons.foreach_set('material_index',mi)
    if smooth: m.shade_smooth()
    return m
def quads(name,V,Q,mats=(),mi=None,smooth=False):
    V=np.asarray(V,'f4'); Q=np.asarray(Q,'i4'); k=Q.shape[1]; m=bpy.data.meshes.new(name); m.vertices.add(len(V)); m.vertices.foreach_set('co',V.ravel()); m.loops.add(Q.size); m.loops.foreach_set('vertex_index',Q.ravel()); m.polygons.add(len(Q)); m.polygons.foreach_set('loop_start',np.arange(0,Q.size,k,dtype='i4'))
    for x in mats: m.materials.append(x)
    if mi is not None: m.polygons.foreach_set('material_index',np.asarray(mi,'i4'))
    m.update(calc_edges=True); (m.validate() if len(Q)<200000 else None)
    if smooth: m.shade_smooth()
    return m
def put(me,M=None,coll=None):
    o=bpy.data.objects.new(me.name,me); o.matrix_world=M or Matrix(); (coll or bpy.context.scene.collection).objects.link(o); return o
def place(x,y,z,s=1,rot=0,sz=None): return Matrix.Translation((x,y,z))@Matrix.Rotation(rot,4,'Z')@Matrix.Diagonal((s,s,sz or s,1))
def sun(S,az,el,strength,col,size=.0093):
    d=bpy.data.lights.new('sun','SUN'); d.energy=strength; d.color=col; d.angle=size; o=bpy.data.objects.new('sun',d); v=Vector((math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el))); o.rotation_euler=v.to_track_quat('Z','Y').to_euler(); S.collection.objects.link(o); return v
def sky(S,az,el,strength=.1,dust=1,air=1,ozone=1,tint=None):
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; N=w.node_tree.nodes; L=w.node_tree.links; bg=N['Background']; s=N.new('ShaderNodeTexSky'); s.sky_type='MULTIPLE_SCATTERING'; s.sun_disc=False; s.sun_elevation=el; s.sun_rotation=az; s.air_density=air; s.aerosol_density=dust; s.ozone_density=ozone; out=s.outputs[0]
    if tint: m=N.new('ShaderNodeMix'); m.data_type='RGBA'; m.blend_type='MULTIPLY'; m.inputs[0].default_value=1; m.inputs[7].default_value=(*tint,1); L.new(out,m.inputs[6]); out=m.outputs[2]
    L.new(out,bg.inputs[0]); bg.inputs[1].default_value=strength; return w
def camera(S,loc,at,lens,shift=(0,0),f=None,focus=None):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); S.collection.objects.link(o); S.camera=o; o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=lens; c.shift_x,c.shift_y=shift; c.clip_end=2000; c.clip_start=.01
    if f: c.dof.use_dof=True; c.dof.aperture_fstop=f; c.dof.focus_distance=focus or (Vector(at)-Vector(loc)).length
    return o
def render(S,bounces=5,trans=4,clamp=8,thr=.02):
    c=S.cycles; S.render.engine='CYCLES'; c.device='CPU'; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=thr; c.use_denoising=True; c.max_bounces=bounces; c.transparent_max_bounces=12; c.transmission_bounces=trans; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=clamp; c.sample_clamp_direct=60
    S.render.resolution_x=W; S.render.resolution_y=H; S.render.resolution_percentage=100; vl=S.view_layers[0]; vl.use_pass_position=True; vl.use_pass_z=True
    im=S.render.image_settings
    try: im.media_type='MULTI_LAYER_IMAGE'
    except Exception: pass
    im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='32'; p=OUT.replace('.png','.exr'); S.render.filepath=p; t0=time.time(); bpy.ops.render.render(write_still=True); print('сек',round(time.time()-t0,1),flush=True); return read(p)
def read(p):
    import OpenEXR; f=OpenEXR.File(p); ch=f.parts[0].channels if len(f.parts)==1 else {f'{q.name()}.{k}' if k in('RGBA','RGB','XYZ') else k:v for q in f.parts for k,v in q.channels.items()}
    d={k:v.pixels for k,v in ch.items()}; g=lambda s:[v for k,v in d.items() if s in k]
    def tri(s,keys):
        for k,v in d.items():
            if s in k and v.ndim==3: return v[...,:3].astype('f4')
        return np.stack([next(v for k,v in d.items() if s in k and k.endswith('.'+c)) for c in keys],-1).astype('f4')
    z=next(v for k,v in d.items() if 'Depth' in k or '.Z' in k and 'Pos' not in k); z=z[...,0] if z.ndim==3 else z
    return tri('Combined','RGB'),tri('Position','XYZ'),z.astype('f4')
_n3=None
def noise3(p,seed=3):
    global _n3
    from scipy.ndimage import map_coordinates
    if _n3 is None:
        r=np.random.default_rng(seed); n=96; o=np.zeros((n,)*3,'f4'); a=1
        for c in(6,12,24,48):
            g=r.random((c,)*3).astype('f4'); q=np.linspace(0,c,n,endpoint=False); gg=np.stack(np.meshgrid(q,q,q,indexing='ij')); o+=a*map_coordinates(g,gg,order=1,mode='grid-wrap'); a*=.55
        o-=o.min(); o/=o.max(); _n3=o
    q=(p*96)%96; return map_coordinates(_n3,[q[...,0],q[...,1],q[...,2]],order=1,mode='grid-wrap')
def bloom(a,th=1.2,amt=((.003,.10),(.012,.08),(.05,.06))):
    w=a.shape[1]; hi=np.maximum(a-th,0); hi=np.minimum(hi,20); o=a.copy()
    for k,g in amt: o+=g*cv2.GaussianBlur(hi,(0,0),w*k)
    return o
def tone(S,a,ev=0,look='AgX - Medium High Contrast',grain=.0):
    S.view_settings.view_transform='AgX'; S.view_settings.look=look; S.view_settings.exposure=ev; h,w=a.shape[:2]; i=bpy.data.images.new('o',w,h,float_buffer=True,alpha=False); q=np.ones((h,w,4),'f4'); q[...,:3]=np.maximum(a[::-1],0); i.pixels.foreach_set(q.ravel()); s=S.render.image_settings
    try: s.media_type='IMAGE'
    except Exception: pass
    s.file_format='PNG'; s.color_mode='RGB'; s.color_depth='8'; i.save_render(OUT,scene=S); print('готово',OUT)
def cloudsky(S,az,base=.10,cloud=1.0,scale=2.2,cover=(.46,.66),glow=(1,.50,.20),mid=(.86,.46,.24),far=(.09,.13,.24),blue=(.05,.075,.16),hor=(1.0,.55,.28),el=.05,seed=0,sharp=False):
    """Рассветное небо с облаками: его видно прежде всего в отражении воды."""
    w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes.clear()
    M=Mat.__new__(Mat); M.t=w.node_tree; M.N=M.t.nodes; M.o=M.N.new('ShaderNodeOutputWorld'); g=M.n('TexCoord').outputs['Generated']; s=M.n('SeparateXYZ'); M.l(g,s.inputs[0]); z=M.math('MAXIMUM',s.outputs[2],.02)
    c=M.n('CombineXYZ'); M.l(M.math('DIVIDE',s.outputs[0],M.math('ADD',z,.12)),c.inputs[0]); M.l(M.math('DIVIDE',s.outputs[1],M.math('ADD',z,.12)),c.inputs[1]); c.inputs[2].default_value=seed
    m=M.n('Mapping'); m.inputs['Rotation'].default_value=(0,0,az); m.inputs['Scale'].default_value=(1,.55,1); M.l(c.outputs[0],m.inputs[0]); n=M.noise(m.outputs[0],scale,9,.58,.5); d=M.math('MULTIPLY',M.ramp(n,[(cover[0],(0,0,0)),(cover[1],(1,1,1))]),M.ramp(s.outputs[2],[(.035,(0,0,0)),(.16,(1,1,1))]))
    v=M.n('VectorMath',operation='DOT_PRODUCT'); M.l(g,v.inputs[0]); v.inputs[1].default_value=(math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)); q=M.math('MULTIPLY_ADD',v.outputs['Value'],.5,.5)
    cc=M.ramp(q,[(0,far),(.80,far),(.955,mid),(.992,glow),(1,tuple(3*x for x in glow))] if sharp else [(0,far),(.60,far),(.82,mid),(.96,glow),(1,tuple(4*x for x in glow))]); bb=M.mix(M.ramp(M.math('ADD',z,0),[(.0,(1,1,1)),(.30,(0,0,0))]),blue,M.mix(M.ramp(q,[(.86,(0,0,0)),(.965,(.22,)*3),(.992,(.6,)*3),(1,(1,1,1))]) if sharp else q,tuple(1.6*x for x in blue) if sharp else blue,hor)); o=M.mix(d,bb,cc); lp=M.n('LightPath'); st=M.math('ADD',base,M.math('MULTIPLY',M.math('MAXIMUM',lp.outputs['Is Glossy Ray'],lp.outputs['Is Camera Ray']),cloud-base)); b=M.n('Background'); M.l(o,b.inputs[0]); M.l(st,b.inputs[1]); M.l(b.outputs[0],M.o.inputs[0])
def shadowmap(S,sv,center,radius,n=1024):
    """карта теней от солнца: снимок глубины с его стороны, нужна для лучей в тумане"""
    global W,H,SPP,OUT
    old=(S.camera,OUT); c=bpy.data.cameras.new('s'); c.type='ORTHO'; c.ortho_scale=2*radius; c.clip_end=radius*6; o=bpy.data.objects.new('s',c); S.collection.objects.link(o); D=radius*3; ce=Vector(center); o.location=ce+Vector(sv)*D; o.rotation_euler=Vector(sv).to_track_quat('Z','Y').to_euler(); S.camera=o; bpy.context.view_layer.update(); R3=np.array(o.matrix_world.to_3x3(),'f4'); loc=np.array(o.location,'f4')
    k=dict(W=W,H=H,SPP=SPP,OUT=OUT); W=H=n; SPP=1; OUT=TMP+os.path.basename(OUT).replace('.png','_sh.png'); mb=S.cycles; _,_,z=render(S,1,0); W,H,SPP,OUT=k['W'],k['H'],k['SPP'],k['OUT']; S.camera=old[0]; return dict(z=z,R=R3,loc=loc,rad=radius,n=n)
def lit(sm_,p,bias=.15):
    q=(p-sm_['loc'])@sm_['R']; n=sm_['n']; u=(q[...,0]/sm_['rad']*.5+.5)*n-.5; v=(.5-q[...,1]/sm_['rad']*.5)*n-.5; d=cv2.remap(np.minimum(sm_['z'],1e4).astype('f4'),u.astype('f4'),v.astype('f4'),cv2.INTER_NEAREST,borderValue=1e4); return (-q[...,2]<d+bias).astype('f4')
def fogmarch(rgb,pos,dep,loc,sv,smap,dens,tmax=200,n=48,g=.7,sunc=(1,.6,.3),amb=(.1,.12,.18),ks=1.,seed=0,half=2):
    """честный туман: шаг по лучу, тень от деревьев и храма, рассеяние к солнцу. dens(p) — плотность"""
    h,w=dep.shape; P=pos[::half,::half]; far=dep[::half,::half]>1e4; v=P-loc; L=np.linalg.norm(v,axis=-1); d=v/np.maximum(L,1e-5)[...,None]; L=np.where(far,tmax,np.minimum(L,tmax)); cg=(d*sv).sum(-1); ph=(1-g*g)/(1+g*g-2*g*cg)**1.5*.25+.06; tr=np.ones(L.shape,'f4'); A_=np.zeros(L.shape,'f4'); B_=np.zeros(L.shape,'f4'); r=np.random.default_rng(seed); jit=r.random(L.shape).astype('f4'); pw=1.6
    for i in range(n):
        t0,t1=((i+0)/n)**pw*L,((i+1)/n)**pw*L; t=t0+(t1-t0)*jit; p=(loc+d*t[...,None]).astype('f4'); a=1-np.exp(-dens(p)*(t1-t0)); A_+=tr*a*(lit(smap,p) if smap else 1); B_+=tr*a; tr*=1-a
    f=lambda x,s: cv2.GaussianBlur(x.astype('f4'),(0,0),s)
    A_=f(A_,1.6); up=lambda x: cv2.resize(x.astype('f4'),(w,h),interpolation=cv2.INTER_LINEAR); 
    # полная чёткость по краям предметов
    m=up(tr); lp=np.log(np.maximum(m,1e-4)); return rgb*m[...,None]+up(A_*ph)[...,None]*np.array(sunc,'f4')*ks+up(B_)[...,None]*np.array(amb,'f4')*ks
def scatter(name,P,rot,scl,idx,objs):
    """много копий сразу: точки с поворотом, размером и номером образца"""
    c=bpy.data.collections.new(name+'_src'); 
    for i,m in enumerate(objs): o=bpy.data.objects.new(f'{name}_{i:03d}',m); c.objects.link(o)
    P=np.asarray(P,'f4'); n=len(P); me=bpy.data.meshes.new(name); me.vertices.add(n); me.vertices.foreach_set('co',P.ravel())
    scl=np.asarray(scl,'f4'); scl=np.repeat(scl[:,None],3,1) if scl.ndim==1 else scl
    a=me.attributes.new('rot','FLOAT','POINT'); a.data.foreach_set('value',np.asarray(rot,'f4')); [me.attributes.new(q_,'FLOAT','POINT') for q_ in('rtx','rty')]; a=me.attributes.new('scl','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',scl.ravel().astype('f4')); a=me.attributes.new('idx','INT','POINT'); a.data.foreach_set('value',np.asarray(idx,'i4'))
    g=bpy.data.node_groups.new(name,'GeometryNodeTree'); g.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry'); g.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry'); N=g.nodes; L=g.links; i=N.new('NodeGroupInput'); o=N.new('NodeGroupOutput'); q=N.new('GeometryNodeInstanceOnPoints'); ci=N.new('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value=c; ci.inputs['Separate Children'].default_value=True; ci.inputs['Reset Children'].default_value=True
    def at(nm,t): x=N.new('GeometryNodeInputNamedAttribute'); x.data_type=t; x.inputs['Name'].default_value=nm; return next(s for s in x.outputs if s.enabled and s.name=='Attribute')
    cx=N.new('ShaderNodeCombineXYZ'); L.new(at('rot','FLOAT'),cx.inputs[2]); L.new(at('rtx','FLOAT'),cx.inputs[0]); L.new(at('rty','FLOAT'),cx.inputs[1]); L.new(i.outputs[0],q.inputs['Points']); L.new(ci.outputs[0],q.inputs['Instance']); q.inputs['Pick Instance'].default_value=True; L.new(at('idx','INT'),q.inputs['Instance Index']); L.new(cx.outputs[0],q.inputs['Rotation']); L.new(at('scl','FLOAT_VECTOR'),q.inputs['Scale']); L.new(q.outputs[0],o.inputs[0])
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob); md=ob.modifiers.new('g','NODES'); md.node_group=g; return ob
def visible(P,loc,at_,lens,W_,H_,mar=.12):
    """какие точки попадают в кадр"""
    f=np.array(at_)-np.array(loc); f/=np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f); v=P-np.array(loc); z=v@f; k=lens/36*2; x=(v@r)/z*k; y=(v@u)/z*k*W_/H_; return (z>0)&(np.abs(x)<1+mar)&(np.abs(y)<1+mar)

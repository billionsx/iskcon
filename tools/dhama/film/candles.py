# Свечи Шрилы Кришнадаса Кавираджа Госвами («Шри Чайтанья Чаритамрита», Ади-лила, 2.89; Мадхья-лила, 20.316): от первой свечи зажигаются остальные.
# Свет каждой группы снят отдельно, сцена складывает его сама: LAYER = first | second | full | parts | avatars | lotus. SPP, SIZE, OUT.
import bpy, math, os, random
from mathutils import Vector
E=os.environ; LAYER=E.get('LAYER','first'); SIZE=int(E.get('SIZE','1200'))
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=int(E.get('SPP','64')); S.cycles.max_bounces=5; S.cycles.sample_clamp_indirect=3; S.cycles.caustics_reflective=S.cycles.caustics_refractive=False
S.cycles.use_denoising=True
try: S.cycles.denoiser='OPENIMAGEDENOISE'
except Exception as e: S.cycles.use_denoising=False; print('без шумоподавления',e)
S.render.resolution_x=S.render.resolution_y=SIZE; S.view_settings.view_transform='Standard'
def mat(name,**k):
    M=bpy.data.materials.new(name); M.use_nodes=True; p=M.node_tree.nodes['Principled BSDF']
    for a,b in k.items(): p.inputs[a.replace('_',' ')].default_value=b
    return M
def link(me,loc=(0,0,0),sc=(1,1,1),rot=(0,0,0)):
    o=bpy.data.objects.new(me.name,me); o.location=loc; o.scale=sc; o.rotation_euler=rot; S.collection.objects.link(o); return o
def rev(name,prof,m,n=64):
    V=[];F=[]
    for r,z in prof:
        for i in range(n): a=2*math.pi*i/n; V.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(n): F.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    me=bpy.data.meshes.new(name); me.from_pydata(V,[],F); me.materials.append(m); [setattr(p,'use_smooth',True) for p in me.polygons]; return me
# пол: тёмный полированный камень
stone=mat('stone',Base_Color=(.010,.010,.013,1),Roughness=.16); t=stone.node_tree; N,L=t.nodes,t.links; n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=1.7; n.inputs['Detail'].default_value=8; r=N.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=.07; r.inputs['To Max'].default_value=.34; L.new(n.outputs['Fac'],r.inputs['Value']); L.new(r.outputs[0],N['Principled BSDF'].inputs['Roughness'])
bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(stone)
wax=mat('wax',Base_Color=(.90,.70,.46,1),Roughness=.42,Subsurface_Weight=.8,Subsurface_Scale=.16,Subsurface_Radius=(1,.45,.16),Coat_Weight=.12)
wick=mat('wick',Base_Color=(.02,.015,.01,1),Roughness=.9)
fm=bpy.data.materials.new('flame'); fm.use_nodes=True; N,L=fm.node_tree.nodes,fm.node_tree.links; [N.remove(x) for x in list(N)]
out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); g=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Object'],sx.inputs[0])
cr=N.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=0; e[0].color=(.05,.10,.55,1); e[1].position=1; e[1].color=(1,.42,.08,1)
for q,c in ((.10,(.9,.32,.06,1)),(.24,(1,.72,.30,1)),(.55,(1,.86,.55,1)),(.8,(1,.66,.22,1))): cr.color_ramp.elements.new(q).color=c
L.new(sx.outputs['Z'],cr.inputs[0]); L.new(cr.outputs[0],em.inputs[0])
sr=N.new('ShaderNodeValToRGB'); e=sr.color_ramp.elements; e[0].position=0; e[0].color=(.05,)*3+(1,); e[1].position=1; e[1].color=(.5,)*3+(1,); sr.color_ramp.elements.new(.2).color=(.55,)*3+(1,); sr.color_ramp.elements.new(.45).color=(1,)*3+(1,)
L.new(sx.outputs['Z'],sr.inputs[0]); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=3.2; L.new(sr.outputs[0],mu.inputs[0]); L.new(mu.outputs[0],em.inputs[1])
lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.38; L.new(lw.outputs['Facing'],mx.inputs[0]); L.new(em.outputs[0],mx.inputs[1]); L.new(tr.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],out.inputs[0])
flame=rev('flame',[(.0005,0),(.10,.03),(.165,.10),(.19,.18),(.185,.28),(.16,.40),(.125,.53),(.085,.67),(.048,.81),(.018,.93),(.0005,1)],fm,48)
def light(loc,e,col,r):
    l=bpy.data.lights.new('l','POINT'); l.energy=e; l.color=col; l.shadow_soft_size=r; o=bpy.data.objects.new('l',l); o.location=loc; o.visible_glossy=False; S.collection.objects.link(o)
FL=[]
def candle(x,y,H,r,on,key=False,seed=1):
    k=r/.26; prof=[(.0005,H-.055*k),(r*.35,H-.055*k),(r*.70,H-.035*k),(r*.90,H+.008*k),(r*.975,H+.012*k),(r,H-.02*k),(r*1.005,H*.6),(r*1.01,H*.3),(r*1.03,.0)]
    link(rev('c',prof,wax,96 if r>.2 else 40),(x,y,0),rot=(0,0,seed)); link(rev('w',[(.011*k,0),(.010*k,.12*k),(.0005,.125*k)],wick,10),(x,y,H-.06*k),rot=(.12,.08,seed))
    if on:
        h=.50*k**.8; o=link(flame,(x,y,H-.015*k),(h*.80,h*.80,h)); o.visible_shadow=False; o.visible_diffuse=False
        light((x,y,H+h*.42),26*k**1.7*float(E.get('GAIN','1')),(1,.52,.20),.09*k)
    if key: FL.append((x,y,H+.2*k,H,k))
candle(0,0,1.62,.27,LAYER=='first',True)
candle(1.50,.50,1.62,.27,LAYER=='second',True,2)
for i,(x,y) in enumerate(((-1.72,1.35),(-.86,2.5),(.72,2.7),(2.42,2.3))): candle(x,y,1.62,.27,LAYER=='full',True,3+i)
for i,(x,y) in enumerate(((-2.75,3.7),(-.10,4.9),(3.62,4.7))): candle(x,y,1.36,.22,LAYER=='parts',True,8+i)
R=random.Random(11); put=[]
while len(put)<70:
    y=7+R.random()**.8*24; x=(R.random()*2-1)*(1.9+y*.30)
    if all((x-a)**2+(y-b)**2>.55 for a,b in put): put.append((x,y)); candle(x,y,.55+R.random()*.75,.13+R.random()*.06,LAYER=='avatars',False,R.random()*6)
# лотосы у первой свечи
def petal_mat():
    M=bpy.data.materials.new('petal'); M.use_nodes=True; N,L=M.node_tree.nodes,M.node_tree.links; p=N['Principled BSDF']; tc=N.new('ShaderNodeUVMap'); s=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs[0],s.inputs[0]); c=N.new('ShaderNodeValToRGB'); e=c.color_ramp.elements; e[0].color=(.95,.78,.62,1); e[1].color=(.86,.10,.27,1); c.color_ramp.elements.new(.45).color=(.93,.42,.50,1); L.new(s.outputs['Y'],c.inputs[0]); L.new(c.outputs[0],p.inputs['Base Color']); p.inputs['Roughness'].default_value=.5
    tl=N.new('ShaderNodeBsdfTranslucent'); L.new(c.outputs[0],tl.inputs[0]); m=N.new('ShaderNodeMixShader'); m.inputs[0].default_value=.55; L.new(p.outputs[0],m.inputs[1]); L.new(tl.outputs[0],m.inputs[2]); L.new(m.outputs[0],N['Material Output'].inputs[0]); return M
PM=petal_mat(); gold=mat('gold',Base_Color=(.95,.66,.18,1),Roughness=.5)
def petal(n=9,m=13):
    V=[];F=[];U=[]
    for j in range(m):
        v=j/(m-1); w=.36*math.sin(math.pi*min(1,.16+v*.84))**.8*(1-v**6*.92)
        for i in range(n): u=i/(n-1)*2-1; V.append((u*w, v, .30*u*u*w*1.5+.05*math.sin(v*3.1))); U.append((i/(n-1),v))
    for j in range(m-1):
        for i in range(n-1): F.append((j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i))
    me=bpy.data.meshes.new('petal'); me.from_pydata(V,[],F); uv=me.uv_layers.new(); [setattr(uv.data[l.index],'uv',U[l.vertex_index]) for l in me.loops]; me.materials.append(PM); [setattr(p,'use_smooth',True) for p in me.polygons]; return me
P=petal(); heart=rev('heart',[(.0005,.10),(.05,.10),(.075,.075),(.06,.0)],gold,24)
def lotus(x,y,s,on,seed):
    q=random.Random(seed)
    for ring,(cnt,tilt,ln) in enumerate(((8,.16,1.0),(8,.62,.92),(7,1.02,.78),(5,1.28,.58))):
        for i in range(cnt):
            a=2*math.pi*(i+.5*(ring%2))/cnt+q.random()*.12+seed; o=link(P,(x,y,.03*s),(s*ln,)*3); o.rotation_mode='ZXY'; o.rotation_euler=(tilt+q.random()*.10,0,a)
    link(heart,(x,y,.12*s),(s*1.2,)*3)
    if on: light((x,y,.42*s),3.0*float(E.get('GAIN','1')),(1,.42,.40),.05)
for i in range(8):
    a=2*math.pi*(i+.5)/8; lotus(.92*math.cos(a),.84*math.sin(a),.33,LAYER=='lotus',i+1)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0
c=bpy.data.cameras.new('c'); c.lens=58; o=bpy.data.objects.new('c',c); o.location=(.0,-9.0,3.7); o.rotation_euler=(Vector((.01,1.2,1.0))-o.location).to_track_quat('-Z','Y').to_euler(); S.collection.objects.link(o); S.camera=o
c.dof.use_dof=True; c.dof.focus_distance=9.5; c.dof.aperture_fstop=float(E.get('F','.9'))
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as wc
for x,y,z,H,k in FL:
    a=wc(S,o,Vector((x,y,H))); b=wc(S,o,Vector((x,y,H+.5*k**.8))); print('огонь %.4f %.4f %.4f'%(a.x,1-a.y,a.y and b.y-a.y))
S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGB'; S.render.image_settings.color_depth='16'; S.render.filepath=E.get('OUT','candles.png'); bpy.ops.render.render(write_still=True)

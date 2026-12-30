import bpy, bmesh, math, random, sys, json, os
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
A=dict(a.split('=') for a in sys.argv[sys.argv.index('--')+1:])
W=int(A.get('w',1200)); SAMPLES=int(A.get('s',96)); MODE=A.get('mode','day'); ON=A.get('on',''); OUT=A.get('out','proof.png'); CROP=A.get('crop')
NIGHT=MODE=='night'; HERE=os.getcwd(); random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; R=math.radians
GROUP={}; cur=[None]
def reg(o):
    if cur[0]: GROUP.setdefault(cur[0],[]).append(o)
    return o
def link(o): S.collection.objects.link(o); return reg(o)
# ---- materials
def mat(name,color=(.8,.8,.8),rough=.5,metal=0,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*color,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    for n,v in k.items(): b.inputs[n.replace('_',' ')].default_value=v
    return m
def noise_rough(m,scale=30,lo=.25,hi=.55,bump=0):
    t=m.node_tree; b=t.nodes['Principled BSDF']; c=t.nodes.new('ShaderNodeTexCoord'); n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=8
    r=t.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=lo; r.inputs['To Max'].default_value=hi; r.inputs['From Min'].default_value=.3; r.inputs['From Max'].default_value=.7
    t.links.new(c.outputs['Object'],n.inputs['Vector']); t.links.new(n.outputs[0],r.inputs[0]); t.links.new(r.outputs[0],b.inputs['Roughness'])
    if bump:
        u=t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.002; t.links.new(n.outputs[0],u.inputs['Height']); t.links.new(u.outputs[0],b.inputs['Normal'])
    return m
def img(p,nc=False):
    i=bpy.data.images.load(os.path.join(HERE,p),check_existing=True)
    if nc: i.colorspace_settings.name='Non-Color'
    return i
def pbr(name,tex,tint=None,mix=1,sat=1,val=1,rough=1,nor=1,coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; L=t.links.new
    d=t.nodes.new('ShaderNodeTexImage'); d.image=img(f'tex/{tex}/Diffuse.jpg'); h=t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; h.inputs['Value'].default_value=val; L(d.outputs[0],h.inputs['Color']); c=h.outputs[0]
    if tint:
        x=t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=mix; x.inputs[7].default_value=(*tint,1); L(c,x.inputs[6]); c=x.outputs[2]
    L(c,b.inputs['Base Color'])
    r=t.nodes.new('ShaderNodeTexImage'); r.image=img(f'tex/{tex}/Rough.jpg',1); q=t.nodes.new('ShaderNodeMath'); q.operation='MULTIPLY'; q.inputs[1].default_value=rough; L(r.outputs[0],q.inputs[0]); L(q.outputs[0],b.inputs['Roughness'])
    n=t.nodes.new('ShaderNodeTexImage'); n.image=img(f'tex/{tex}/nor_gl.jpg',1); nm=t.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=nor; L(n.outputs[0],nm.inputs['Color']); L(nm.outputs[0],b.inputs['Normal'])
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.2
    return m
def emit(name,color,s):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*color,1); e.inputs[1].default_value=s; o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0],o.inputs[0]); return m
# ---- geometry
def uv(o,scale=1,rot=False):
    me=o.data; l=me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]; off=(random.random(),random.random())
    for p in me.polygons:
        n=[abs(x) for x in p.normal]; a=n.index(max(n)); i,j=((1,2),(0,2),(0,1))[a]
        for k in p.loop_indices:
            v=me.vertices[me.loops[k].vertex_index].co; q=(v[i]/scale+off[0],v[j]/scale+off[1]); l.data[k].uv=(q[1],q[0]) if rot else q
def mesh(name,v,f,m=None,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.validate(); o=bpy.data.objects.new(name,me); link(o)
    if m: me.materials.append(m)
    if smooth: me.shade_smooth()
    return o
def bevel(o,w,seg=3):
    b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=seg; b.limit_method='ANGLE'; b.harden_normals=False; o.data.shade_smooth(); 
    e=o.modifiers.new('w','WEIGHTED_NORMAL'); e.keep_sharp=True; return o
def box(name,c,s,m,bv=.004,scale=1,rot=False,parent=None):
    x,y,z=[a/2 for a in s]; v=[(i*x,j*y,k*z) for i in(-1,1) for j in(-1,1) for k in(-1,1)]
    o=mesh(name,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m); uv(o,scale,rot); o.location=c
    if bv: bevel(o,bv)
    if parent: o.parent=parent
    return o
def lathe(name,prof,m,loc=(0,0,0),seg=64,axis='Z'):
    v=[];f=[];n=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,z in prof: v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(seg):
        for j in range(n-1): f.append((i*n+j,((i+1)%seg)*n+j,((i+1)%seg)*n+j+1,i*n+j+1))
    o=mesh(name,v,f,m,True); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth()
    o.modifiers.new('e','EDGE_SPLIT').split_angle=R(40); o.location=loc
    if axis=='Y': o.rotation_euler=(R(90),0,0)
    return o
def tube(name,pts,r,m,cyc=False,smooth=True):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=5; c.use_fill_caps=True; c.resolution_u=12
    s=c.splines.new('BEZIER' if smooth else 'POLY')
    if smooth:
        s.bezier_points.add(len(pts)-1)
        for p,q in zip(s.bezier_points,pts): p.co=q; p.handle_left_type=p.handle_right_type='AUTO'
    else:
        s.points.add(len(pts)-1)
        for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_cyclic_u=cyc; c.materials.append(m); return link(bpy.data.objects.new(name,c))
def empty(loc,rot=(0,0,0)):
    e=bpy.data.objects.new('e',None); S.collection.objects.link(e); e.location=loc; e.rotation_euler=rot; return e
def adopt(objs,e):
    for o in objs:
        if o.parent is None: o.parent=e
def bring(a,only=None,loc=(0,0,0),rot=0,scale=1):
    with bpy.data.libraries.load(f'{HERE}/assets/{a}/{a}.blend') as (x,y): y.objects=[n for n in x.objects if only is None or any(n.startswith(k) for k in only)]
    e=empty(loc,(0,0,R(rot))); e.scale=(scale,)*3; out=[]
    for o in y.objects:
        if o.type not in('MESH','EMPTY'): continue
        link(o); out.append(o)
        if o.parent is None: o.parent=e
    for i in bpy.data.images:
        if i.filepath.startswith('//') : i.filepath=f'{HERE}/assets/{a}/textures/'+os.path.basename(i.filepath.replace('\\','/')) if not os.path.exists(bpy.path.abspath(i.filepath)) else i.filepath
    return e,out
# ---- palette of materials
plaster=pbr('wall','beige_wall_001',tint=(.26,.50,.47) if ON=='Tavolozza' else (.90,.70,.47),sat=.45,val=1.35,nor=1.1)
white=noise_rough(mat('white',(.80,.76,.68),.5),12,.42,.62,.12)
walnut=pbr('walnut','rosewood_veneer1',sat=.7,val=.62,rough=.95,coat=.12); oak=pbr('oak','oak_veneer_01',sat=1.0,val=.8,rough=1)
door_paint=pbr('doorwood','oak_veneer_01',tint=(.80,.52,.32),sat=1.05,val=.72,rough=.95,coat=.08)
floor_m=pbr('floor','herringbone_parquet',sat=.85,val=.8,rough=1.15,coat=.05)
green=noise_rough(mat('green',(.075,.135,.095),.45),40,.35,.6,.25)
brass=noise_rough(mat('brass',(.68,.44,.17),.3,1),25,.18,.42,.06); iron=noise_rough(mat('iron',(.025,.023,.021),.5,.7),60,.4,.7,.5)
alu=noise_rough(mat('alu',(.75,.74,.72),.3,1),50,.2,.34); lead=noise_rough(mat('lead',(.06,.06,.06),.5,.8),80,.4,.6,.4); black=mat('black',(.012,.012,.012),.45); rubber=mat('rubber',(.02,.02,.02),.8)
cream=mat('cream',(.76,.68,.52),.32,Coat_Weight=.15)
# ---- shell. the wall is y=0, the room is y<0
H=2.72
wall=box('wall',(0,.15,H/2),(8,.3,H),plaster,0,2.2)
def cut(s,c,cyl=False):
    keep=cur[0]; cur[0]=None
    k=lathe('cut',[(0,-.5),(s,-.5),(s,.5),(0,.5)],None,c,96,'Y') if cyl else box('cut',c,s,None,0); cur[0]=keep
    k.hide_render=True; b=wall.modifiers.new('c','BOOLEAN'); b.object=k; b.operation='DIFFERENCE'; b.solver='EXACT'
DX,DW,DH=-1.93,.86,2.12; WX,WZ,WW,WH=-.42,1.5,.98,1.22; PX,PZ,PR=.72,1.77,.215
cut((DW,1,DH),(DX,0,DH/2)); cut((WW,1,WH),(WX,0,WZ)); cut(PR,(PX,0,PZ),True)
box('floor',(0,-3.5,-.05),(8,8,.1),floor_m,0,1.5); box('ceil',(0,-3.5,H+.05),(8,8,.1),white,0)
box('left',(-3.4,-3.5,H/2),(.1,7,H),plaster,0,2.2); box('right',(3.5,-3.5,H/2),(.1,7,H),plaster,0,2.2)
# skirting
def sweep(name,prof,x0,x1,m): # prof: (depth into room, z)
    v=[(x,-d,z) for x in(x0,x1) for d,z in prof]; n=len(prof); o=mesh(name,v,[(i,i+1,n+i+1,n+i) for i in range(n-1)]+[tuple(range(n)),tuple(range(2*n-1,n-1,-1))],m); return bevel(o,.0015,2)
sk=[(0,0),(.018,0),(.018,.1),(.013,.112),(.013,.12),(.006,.13),(0,.13)]
sweep('sk',sk,-3.4,DX-DW/2-.1,white); sweep('sk',sk,DX+DW/2+.1,3.5,white)
# Cornice: a real crown moulding profile
cur[0]='Cornice'
def arc(cx,cz,r,a0,a1,n=10): return [(cx+r*math.cos(R(a0+(a1-a0)*i/n)),cz+r*math.sin(R(a0+(a1-a0)*i/n))) for i in range(n+1)]
p=[(0,H-.2),(.014,H-.2),(.014,H-.182),(.022,H-.178)]+arc(.022+.075,H-.178+.0,.075,180,90,14)[1:]+[(.105,H-.103),(.105,H-.09)]+arc(.105,H-.072,.018,-90,90,10)[1:]+[(.118,H-.054),(.118,H-.042),(.16,H-.042),(.16,H-.006),(0,H-.006)]
sweep('crown',p,-3.4,3.5,white)
if ON=='Cornice':
    l=bpy.data.lights.new('cove','AREA'); l.shape='RECTANGLE'; l.size=6.8; l.size_y=.03; l.energy=38; l.color=(1,.72,.42); o=link(bpy.data.objects.new('cove',l)); GROUP['Cornice'].remove(o); o.location=(0,-.2,H-.23); o.rotation_euler=(R(35),0,0)
# Vetrata: door with leaded glass
cur[0]='Vetrata'
fr=[box('arch',(DX+s*(DW/2+.045),-.012,DH/2+.02),(.1,.045,DH+.04),door_paint,.006,.9,True) for s in(-1,1)]+[box('arch',(DX,-.012,DH+.05),(DW+.19,.05,.1),door_paint,.006,.9)]
for s in(-1,1): box('jamb',(DX+s*(DW/2-.01),.12,DH/2),(.02,.26,DH),door_paint,.002,.9,True)
box('jamb',(DX,.12,DH-.01),(DW,.26,.02),door_paint,.002,.9)
door_from=len(GROUP['Vetrata']); dw,dh=DW-.05,DH-.03; st=.105; gx0,gx1=-dw/2+st,dw/2-st; gz0,gz1=.62,dh-.12
dy=.06
for s in(-1,1): box('stile',(DX+s*(dw/2-st/2),dy,dh/2+.005),(st,.045,dh),door_paint,.004,.9,True)
for z0,z1 in((.005,.2),(gz0-.13,gz0),(gz1,dh)): box('rail',(DX,dy,(z0+z1)/2),(dw-2*st,.045,z1-z0),door_paint,.004,.9)
box('panel',(DX,dy+.005,(.2+gz0-.13)/2),(dw-2*st,.02,gz0-.33),door_paint,.004,.9); box('panelraised',(DX,dy-.008,(.2+gz0-.13)/2),(dw-2*st-.09,.022,gz0-.33-.09),door_paint,.01,.9)
for s in(-1,1): box('bead',(DX+s*(gx1-.004),dy-.02,(gz0+gz1)/2),(.012,.012,gz1-gz0),door_paint,.004,.9,True)
def glass(name,c,dens=1):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); L=t.links.new; N=t.nodes.new
    tr=N('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(*c,1); tl=N('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value=(*[x**.8 for x in c],1); gl=N('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.08
    tc=N('ShaderNodeTexCoord'); no=N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=38; no.inputs['Detail'].default_value=3; no.inputs['Distortion'].default_value=1.5; L(tc.outputs['Object'],no.inputs[0]); bu=N('ShaderNodeBump'); bu.inputs['Strength'].default_value=.5; bu.inputs['Distance'].default_value=.004; L(no.outputs[0],bu.inputs['Height']); L(bu.outputs[0],gl.inputs['Normal']); L(bu.outputs[0],tl.inputs['Normal'])
    var=N('ShaderNodeMapRange'); var.inputs['To Min'].default_value=.45; var.inputs['To Max'].default_value=.85; L(no.outputs[0],var.inputs[0])
    a=N('ShaderNodeMixShader'); L(var.outputs[0],a.inputs[0]); L(tr.outputs[0],a.inputs[1]); L(tl.outputs[0],a.inputs[2]); f=N('ShaderNodeFresnel'); f.inputs[0].default_value=1.5; L(bu.outputs[0],f.inputs['Normal']); b=N('ShaderNodeMixShader'); L(f.outputs[0],b.inputs[0]); L(a.outputs[0],b.inputs[1]); L(gl.outputs[0],b.inputs[2]); o=N('ShaderNodeOutputMaterial'); L(b.outputs[0],o.inputs[0]); return m
G={k:glass(k,c) for k,c in dict(red=(.42,.018,.012),amber=(.70,.24,.02),green=(.045,.20,.06),blue=(.02,.085,.30),honey=(.74,.45,.14),clear=(.50,.56,.42),teal=(.03,.19,.20)).items()}
gw=gx1-gx0; gh=gz1-gz0; b=.062; cx=(gx0+gx1)/2; cz=(gz0+gz1)/2; ix0,ix1,iz0,iz1=gx0+b,gx1-b,gz0+b,gz1-b
seen=set()
def pane(pts,g):
    v=[(DX+x,dy,z) for x,z in pts]; o=mesh('pane',v,[tuple(range(len(v)))],G[g])
    for i,q in enumerate(pts):
        w=pts[(i+1)%len(pts)]; k=tuple(sorted(((round(q[0],3),round(q[1],3)),(round(w[0],3),round(w[1],3)))))
        if k in seen: continue
        seen.add(k); tube('came',[(DX+q[0],dy-.001,q[1]),(DX+w[0],dy-.001,w[1])],.0042,lead,smooth=False)
rect=lambda x0,z0,x1,z1:[(x0,z0),(x1,z0),(x1,z1),(x0,z1)]
for x,z,c in((gx0,gz0,'red'),(ix1,gz0,'red'),(gx0,iz1,'red'),(ix1,iz1,'red')): pane(rect(x,z,x+b,z+b),c)
n=3
for i in range(n):
    a0=ix0+(ix1-ix0)*i/n; a1=ix0+(ix1-ix0)*(i+1)/n
    for z in(gz0,iz1): pane(rect(a0,z,a1,z+b),('green','amber','green')[i])
n=7
for i in range(n):
    a0=iz0+(iz1-iz0)*i/n; a1=iz0+(iz1-iz0)*(i+1)/n
    for x in(gx0,ix1): pane(rect(x,a0,x+b,a1),('green','amber','teal')[i%3])
# the inside: a column of diamonds in pale glass
rows=4; hh=(iz1-iz0)/rows
for r in range(rows):
    z0=iz0+r*hh; z1=z0+hh; zm=(z0+z1)/2; q=.36
    pane([(cx,z0),(ix1,zm),(cx,z1),(ix0,zm)] if False else [(cx,zm-hh*q/2),(cx+.055,zm),(cx,zm+hh*q/2),(cx-.055,zm)],('red','blue','red','blue')[r])
    pane([(cx,z0),(ix1,zm),(cx+.055,zm),(cx,zm-hh*q/2)],'amber'); pane([(cx,z0),(cx,zm-hh*q/2),(cx-.055,zm),(ix0,zm)],'honey')
    pane([(cx,z1),(cx,zm+hh*q/2),(cx+.055,zm),(ix1,zm)],'honey'); pane([(cx,z1),(ix0,zm),(cx-.055,zm),(cx,zm+hh*q/2)],'amber')
    pane([(ix0,z0),(cx,z0),(ix0,zm)],'clear'); pane([(cx,z0),(ix1,z0),(ix1,zm)],'clear'); pane([(ix0,zm),(cx,z1),(ix0,z1)],'clear'); pane([(ix1,zm),(ix1,z1),(cx,z1)],'clear')
hx=DX+dw/2-.05
lathe('rose',[(0,0),(.024,0),(.024,.006),(.012,.01),(.01,.045),(0,.045)],brass,(hx,dy-.022,1.02),32,'Y'); tube('lever',[(hx,dy-.065,1.02),(hx-.03,dy-.07,1.022),(hx-.075,dy-.066,1.016),(hx-.115,dy-.062,1.012)],.0085,brass)
lathe('key',[(0,0),(.016,0),(.016,.005),(0,.006)],brass,(hx,dy-.022,.93),32,'Y')
hinge=empty((DX-dw/2,dy-.02,0)); bpy.context.view_layer.update()
for o in GROUP['Vetrata'][door_from:]: o.parent=hinge; o.matrix_parent_inverse=hinge.matrix_world.inverted()
if ON=='Vetrata': hinge.rotation_euler=(0,0,R(-32))
# Persiana: window with louvred inside shutters
cur[0]='Persiana'
for s in(-1,1): box('wf',(WX+s*(WW/2+.035),-.01,WZ),(.08,.045,WH+.02),white,.006)
box('wf',(WX,-.01,WZ+WH/2+.045),(WW+.15,.05,.09),white,.006); box('sill',(WX,-.05,WZ-WH/2-.02),(WW+.2,.17,.035),white,.008); box('apron',(WX,-.01,WZ-WH/2-.075),(WW+.1,.03,.075),white,.006)
for s in(-1,1): box('sash',(WX+s*(WW/2-.022),.2,WZ),(.044,.05,WH),white,.004)
for z in(-1,1): box('sash',(WX,.2,WZ+z*(WH/2-.022)),(WW,.05,.044),white,.004)
box('mull',(WX,.2,WZ),(.06,.05,WH),white,.004); box('bar',(WX,.2,WZ+.18),(WW,.03,.022),white,.003)
def leaf(side,open_deg,slat=38):
    w=WW/2-.004; hinge=empty((WX+side*(WW/2-.002),.0,WZ),(0,0,R(side*open_deg))); before=len(GROUP['Persiana']); X=lambda x:-side*x
    hh=WH-.012; f=.05
    for x in(f/2,w-f/2): box('st',(X(x),0,0),(f,.03,hh),green,.003,1)
    for z in(-hh/2+.035,0,hh/2-.035): box('ra',(X(w/2),0,z),(w-2*f,.028,.07),green,.003,1)
    for z0,z1 in((-hh/2+.07,-.035),(.035,hh/2-.07)):
        n=int((z1-z0)/.036)
        for i in range(n):
            o=box('slat',(X(w/2),0,z0+(i+.5)*(z1-z0)/n),(w-2*f+.004,.042,.006),green,.002,1); o.rotation_euler=(R(slat+random.uniform(-2.5,2.5)),0,0)
    adopt(GROUP['Persiana'][before:],hinge)
    for z in(-.42,.42): 
        o=lathe('hinge',[(0,-.03),(.006,-.03),(.006,.03),(0,.03)],brass,(WX+side*(WW/2-.002),-.02,WZ+z),16)
o_=(103,100) if ON=='Persiana' else (38,16)
leaf(-1,o_[0]); leaf(1,o_[1])
# Oblò: brass porthole, the app's own sea behind the glass
cur[0]='Oblò'
rim=lathe('rim',[(PR-.004,.0),(PR-.004,.05),(PR+.006,.056),(PR+.022,.05),(PR+.026,.034),(PR+.034,.03),(PR+.062,.03),(PR+.07,.024),(PR+.072,0)],brass,(PX,0,PZ),128,'Y')
lathe('inner',[(PR-.004,.05),(PR-.02,.04),(PR-.024,.01),(PR-.006,-.02),(PR-.002,-.25)],brass,(PX,0,PZ),128,'Y')
for i in range(8):
    a=2*math.pi*i/8+.2; lathe('bolt',[(0,.038),(.006,.037),(.0095,.033),(.0095,.028),(0,.028)],brass,(PX+(PR+.048)*math.cos(a),0,PZ+(PR+.048)*math.sin(a)),20,'Y')
for s in(-1,1): box('lug',(PX+PR+.075,-.03,PZ+s*.035),(.05,.03,.018),brass,.005)
tube('dog',[(PX-PR-.02,-.045,PZ),(PX-PR-.07,-.05,PZ-.002),(PX-PR-.1,-.06,PZ-.004)],.009,brass)
sea=emit('sea',(1,1,1),((2.4 if NIGHT else 3.6) if ON=='Oblò' else 1.1)*(.35 if NIGHT and ON!='Oblò' else 1)); t=sea.node_tree; ti=t.nodes.new('ShaderNodeTexImage'); ti.image=bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/oblo-14.webp')); t.links.new(ti.outputs[0],t.nodes['Emission'].inputs[0])
o=mesh('sea',[(PX-.62,.24,PZ-.33),(PX+.40,.24,PZ-.33),(PX+.40,.24,PZ+.31),(PX-.62,.24,PZ+.31)],[(0,1,2,3)],sea); o.data.uv_layers.new(); 
for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]): o.data.uv_layers[0].data[i].uv=q
GROUP['Oblò'].remove(o)
pg=mat('pglass',(1,1,1),.02,Transmission_Weight=1,IOR=1.45); lathe('pg',[(0,.022),(PR-.05,.019),(PR-.022,.012),(PR-.022,.006),(0,.006)],pg,(PX,0,PZ),96,'Y')
# Portineria: the handset on the wall
cur[0]='Portineria'
ix,iz=-1.2,1.36; e=empty((ix,0,iz)); e.scale=(1.3,)*3
b0=len(GROUP.get('Portineria',[]))
box('back',(0,-.014,0),(.1,.028,.225),cream,.009,1); box('plate',(.0,-.03,0),(.088,.012,.21),cream,.006,1)
hs=mat('handset',(.72,.64,.48),.28,Coat_Weight=.2)
box('grip',(-.018,-.07,0),(.04,.022,.17),hs,.0105,1)
for z in(-.088,.088): box('cap',(-.018,-.057,z),(.05,.04,.05),hs,.014,1)
for i in range(3): lathe('btn',[(0,.012),(.0085,.011),(.01,.008),(.01,0)],mat('btn',(.045,.042,.04) if i else (.42,.05,.035),.35),(.032,-.034,.05-i*.032),24,'Y')
led=lathe('led',[(0,.004),(.003,.003),(.0035,0)],emit('led',(.2,1,.3),25) if ON=='Portineria' else mat('ledoff',(.05,.12,.05),.3),(.032,-.035,.082),16,'Y')
for i in range(4): box('slot',(.032,-.0365,-.055-i*.008),(.02,.001,.0025),black,0)
coil=[(-.018+.007*math.cos(t*.9)+.018*math.sin(math.pi*t/150),-.045+.007*math.sin(t*.9),-.113-.085*math.sin(math.pi*t/150)) for t in range(0,151)]
tube('cord',coil,.0021,hs); adopt(GROUP['Portineria'][b0:],e)
if ON=='Portineria': 
    l=bpy.data.lights.new('pl','POINT'); l.energy=.5; l.color=(.4,1,.5); l.shadow_soft_size=.01; o=link(bpy.data.objects.new('pl',l)); GROUP['Portineria'].remove(o); o.location=(ix+.05,-.1,iz+.08)
# Lanterna on an iron bracket
cur[0]='Lanterna'
lx,lz=-1.2,2.28
box('plate',(lx,-.006,lz-.06),(.035,.012,.2),iron,.004); tube('arm',[(lx,-.01,lz),(lx,-.12,lz+.025),(lx,-.25,lz+.02),(lx,-.315,lz-.005),(lx,-.33,lz-.03),(lx,-.315,lz-.05),(lx,-.295,lz-.04)],.0065,iron); tube('brace',[(lx,-.01,lz-.13),(lx,-.09,lz-.1),(lx,-.16,lz-.02),(lx,-.19,lz+.022)],.005,iron)
le,lo=bring('Lantern_01',loc=(lx,-.315,lz-.055-.29*1.35),rot=18,scale=1.35)
if ON=='Lanterna' or NIGHT:
    k=1 if ON=='Lanterna' else .0
    if k:
        fl=lathe('flame',[(0,0),(.006,.006),(.008,.014),(.005,.028),(0,.045)],emit('fl',(1,.42,.08),160),(lx,-.315,lz-.055-.29*1.35+.125),24)
        l=bpy.data.lights.new('fl','POINT'); l.energy=16 if NIGHT else 14; l.color=(1,.5,.18); l.shadow_soft_size=.02; o=link(bpy.data.objects.new('fl',l)); GROUP['Lanterna'].remove(o); o.location=(lx,-.315,lz-.055-.29*1.35+.15)
# Sideboard (furniture, not an app)
cur[0]=None
SX=1.5; _,cab=bring('modern_wooden_cabinet',loc=(SX,-.31,0)); top=.68
bpy.context.view_layer.update()
dl=[o for o in cab if o.name.endswith('door_l')][0]; dr=[o for o in cab if o.name.endswith('door_r')][0]; dr.hide_render=True
o=bpy.data.objects.new('door2',dl.data); S.collection.objects.link(o); o.matrix_world=Matrix.Translation((2*SX+.0,0,0))@Matrix.Scale(-1,4,(1,0,0))@dl.matrix_world
# Vinyl
cur[0]='Vinyl'
v0=0; e=empty((SX-.62,-.31,top),(0,0,R(-4))); e.scale=(1.18,)*3
box('plinth',(0,0,.062),(.46,.36,.075),walnut,.006,.5); box('deck',(0,0,.101),(.445,.345,.006),mat('deck',(.03,.029,.028),.38),.002)
for x in(-.19,.19):
    for y in(-.14,.14): lathe('foot',[(0,0),(.022,0),(.024,.008),(.02,.026),(0,.026)],rubber,(x,y,0),24)
lathe('platter',[(0,.104),(.152,.104),(.154,.108),(.154,.12),(.15,.123),(0,.123)],alu,(-.05,.005,0),128)
vin=bpy.data.materials.new('vinyl'); vin.use_nodes=True; t=vin.node_tree; bs=t.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value=(.008,.008,.009,1); bs.inputs['Roughness'].default_value=.22; bs.inputs['Anisotropic'].default_value=.85
tc=t.nodes.new('ShaderNodeTexCoord'); wv=t.nodes.new('ShaderNodeTexWave'); wv.wave_type='RINGS'; wv.rings_direction='Z'; wv.inputs['Scale'].default_value=130; wv.inputs['Distortion'].default_value=.0; bu=t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.25; bu.inputs['Distance'].default_value=.0006
t.links.new(tc.outputs['Object'],wv.inputs[0]); t.links.new(wv.outputs[0],bu.inputs['Height']); t.links.new(bu.outputs[0],bs.inputs['Normal']); tg=t.nodes.new('ShaderNodeTangent'); tg.direction_type='RADIAL'; tg.axis='Z'; t.links.new(tg.outputs[0],bs.inputs['Tangent'])
rec=lathe('record',[(0,.1255),(.05,.1255),(.054,.1262),(.147,.1262),(.15,.1255),(.15,.1238),(0,.1238)],vin,(-.05,.005,0),160)
lathe('label',[(0,.1268),(.05,.1268),(.05,.1256)],mat('label',(.62,.13,.06),.6),(-.05,.005,0),64); lathe('labelring',[(.036,.127),(.038,.127)],mat('lr',(.85,.75,.55),.6),(-.05,.005,0),64); lathe('spindle',[(0,.139),(.002,.138),(.0032,.135),(.0032,.124)],alu,(-.05,.005,0),20)
tx,ty=.165,.1
lathe('tbase',[(0,.104),(.032,.104),(.032,.114),(.02,.117),(.014,.12),(.014,.15),(0,.152)],alu,(tx,ty,0),48)
ang=(tx-.052,ty-.235) if ON=='Vinyl' else (tx-.012,ty-.235)
tube('arm',[(tx+.006,ty+.05,.146),(tx,ty,.147),(tx-.004,ty-.12,.146),(ang[0]+.008,ang[1]+.03,.14),(ang[0],ang[1],.134)],.0042,alu); lathe('cw',[(0,-.018),(.014,-.018),(.015,-.014),(.015,.014),(.014,.018),(0,.018)],alu,(tx+.008,ty+.066,.146),32,'Y')
o=box('head',(ang[0]-.004,ang[1]-.012,.133),(.016,.036,.011),black,.003); o.rotation_euler=(0,0,R(-22))
lathe('knob',[(0,.122),(.013,.122),(.015,.119),(.015,.104)],alu,(.175,-.125,0),40); lathe('knob2',[(0,.114),(.008,.114),(.009,.112),(.009,.104)],alu,(.13,-.135,0),32)
adopt(GROUP['Vinyl'],e)
# a sleeve leaning on the wall
slv=empty((SX-.10,-.085,top+.002),(R(-11),0,R(3)))
cv=mat('sleeve',(.055,.12,.15),.55); q=[box('sleeve',(0,0,.155),(.31,.006,.31),cv,.001)]
q.append(lathe('sun',[(0,.0038),(.088,.0038),(.088,.003)],mat('sun',(.80,.30,.08),.6),(0,0,.175),80,'Y')); q+= [box('ln',(0,-.0036,.05+i*.016),(.31,.0008,.005),mat('ln',(.82,.70,.48),.6),0) for i in range(4)]
adopt(q,slv)
# Timbro
cur[0]='Timbro'
e=empty((SX+.42,-.38,top),(0,0,R(14))); e.scale=(1.6,)*3
paper=mat('paper',(.80,.76,.66),.8); box('env',(-.02,-.0,.0012),(.23,.16,.002),paper,.0004)
st_=empty((-.165,-.03,0) if ON=='Timbro' else (-.075,.01,.003)); st_.parent=e
wd=pbr('turned','oak_veneer_01',tint=(.85,.4,.2),sat=1.1,val=.8,rough=.6,coat=.35)
q=[lathe('handle',[(0,.022),(.021,.022),(.022,.03),(.013,.038),(.0095,.052),(.0105,.068),(.0175,.084),(.0205,.098),(.018,.112),(.010,.121),(0,.123)],wd,seg=56),lathe('collar',[(.0225,.014),(.024,.015),(.024,.022),(.0225,.0235),(0,.0235)],brass,seg=56),lathe('rub',[(0,0),(.022,0),(.022,.015),(0,.015)],mat('rr',(.35,.05,.04),.7),seg=56)]
adopt(q,st_)
ink=mat('ink',(.33,.03,.03),.75)
def ring(x,y,r,w): lathe('ring',[(r-w,.0025),(r,.0025)],ink,(x,y,0),64)
ring(.055,.03,.021,.0022); ring(.055,.03,.0155,.001); [box('mk',(.055,.03+(i-1)*.0065,.0025),(.022-abs(i-1)*.006,.0022,.0002),ink,0) for i in range(3)]
if ON=='Timbro': ring(-.075,.01,.021,.0022); ring(-.075,.01,.0155,.001)
box('tin',(.115,.085,.009),(.11,.075,.018),mat('tin',(.05,.09,.13),.35,.6),.004); box('pad',(.115,.085,.0185),(.094,.06,.003),ink,.001); 
o=box('lidt',(.115,.128,.045),(.11,.006,.075),mat('tin2',(.05,.09,.13),.35,.6),.002); o.rotation_euler=(R(-18),0,0)
adopt(GROUP['Timbro'],e)
# Mensola
cur[0]='Mensola'
mx,mz,mw=1.88,1.55,1.12
box('shelf',(mx,-.12,mz),(mw,.24,.032),oak,.004,.8)
for x in(-.4,.4): tube('br',[(mx+x,-.006,mz-.13),(mx+x,-.006,mz-.022),(mx+x,-.19,mz-.022)],.0055,brass,smooth=False)
picks=['book_hardcover_01_cover02','book_softcover_01_cover04','book_hardcover_01_cover24','catalogue_hardcover_01_cover44','book_hardcover_01_cover36','book_softcover_01_cover39','book_hardcover_01_cover54','book_softcover_01_cover67','book_hardcover_01_cover75']
with bpy.data.libraries.load(f'{HERE}/assets/decorative_book_set_01/decorative_book_set_01.blend') as (x,y): y.objects=picks
at=mx-mw/2+.05
for i,o in enumerate(y.objects):
    link(o); bpy.context.view_layer.update(); xs=[v.co.x for v in o.data.vertices]; ys=[v.co.y for v in o.data.vertices]; zs=[v.co.z for v in o.data.vertices]; w=max(xs)-min(xs)
    pv=empty((at-min(xs),-.13-min(ys)*0+random.uniform(-.012,.01),mz+.016-min(zs))); o.parent=pv; o.location=(0,0,0)
    if i==len(picks)-1: pv.rotation_euler=(0,R(-13),0); pv.location.x+=.052; pv.location.z+=.000
    at+=w+.0015
for i in bpy.data.images:
    if i.filepath.startswith('//') and not os.path.exists(bpy.path.abspath(i.filepath)): i.filepath=f'{HERE}/assets/decorative_book_set_01/textures/'+os.path.basename(i.filepath)
bring('potted_plant_04',loc=(mx+.0,-.125,mz+.016),rot=40,scale=.95)
if ON=='Mensola':
    l=bpy.data.lights.new('sl','AREA'); l.shape='RECTANGLE'; l.size=mw-.1; l.size_y=.02; l.energy=9; l.color=(1,.72,.42); o=link(bpy.data.objects.new('sl',l)); GROUP['Mensola'].remove(o); o.location=(mx,-.06,mz-.022)
# Tavolozza, leaning at the end of the shelf
cur[0]='Tavolozza'
c=bpy.data.curves.new('pal','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=.0028; c.bevel_depth=.0012; c.resolution_u=24
def spl(pts,flip=False):
    s=c.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1); s.use_cyclic_u=True
    for p,q in zip(s.bezier_points,pts): p.co=(*q,0); p.handle_left_type=p.handle_right_type='AUTO'
spl([(-.16,.0),(-.13,.085),(-.03,.118),(.085,.1),(.155,.035),(.15,-.035),(.095,-.06),(.055,-.045),(.02,-.075),(-.05,-.105),(-.125,-.075)]); spl([(.075+.02*math.cos(-t*math.pi/3),.005+.0145*math.sin(-t*math.pi/3)) for t in range(6)])
po=bpy.data.objects.new('pal',c); link(po); c.materials.append(oak)
dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(po.evaluated_get(dg)); GROUP['Tavolozza'].remove(po); bpy.data.objects.remove(po); me.uv_layers.clear() if hasattr(me.uv_layers,'clear') else None; po=link(bpy.data.objects.new('palette',me)); me.materials.clear(); me.materials.append(pbr('palw','oak_veneer_01',tint=(1,.86,.66),sat=1.1,val=1.0,rough=.75,coat=.25))
for l_ in list(me.uv_layers): me.uv_layers.remove(l_)
uv(po,.7)
pe=empty((mx+.36,-.075,mz+.128),(R(77),R(9),0)); pe.rotation_mode='XYZ'
cols=[(.62,.03,.02),(.80,.33,.02),(.83,.62,.07),(.10,.30,.09),(.02,.17,.33),(.05,.04,.16),(.80,.76,.66)]
sp=[(-.118,-.035),(-.125,.022),(-.09,.066),(-.036,.086),(.022,.084),(.075,.066),(-.06,-.07)]
q=[po]
for (x,y),k in zip(sp,cols):
    m=mat('paint',k,.22,Coat_Weight=.4); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=5,radius=1); o=mesh('paint',[],[],m); bm.to_mesh(o.data); bm.free(); r=random.uniform(.013,.018)
    from mathutils import noise
    for v in o.data.vertices:
        n=noise.noise(v.co*1.3+Vector((x*90,y*90,0)))*.42+noise.noise(v.co*4+Vector((x*50,0,0)))*.13; v.co*=1+n; v.co=Vector((v.co.x*r*1.15,v.co.y*r,max(v.co.z,-.1)*r*.42))
    o.data.shade_smooth(); o.location=(x,y,.004); q.append(o)
for x,y,r in((-.02,.02,.03),(-.05,-.015,.022)):
    o=mesh('smear',[],[],mat('smear',random.choice(cols[:5]),.4)); bm=bmesh.new(); bmesh.ops.create_circle(bm,cap_ends=True,segments=40,radius=r); bm.to_mesh(o.data); bm.free(); 
    for v in o.data.vertices: v.co*=1+.6*noise.noise(v.co*60); 
    o.location=(x,y,.0043); q.append(o)
adopt(q,pe)
# Valigia
cur[0]='Valigia'
ve,vo=bring('vintage_suitcase',only=['vintage_suitcase_02'],loc=(-.06,-.62,0),rot=0,scale=1)
ve.rotation_euler=(0,0,R(-9)); off=Matrix.Rotation(R(-9),4,'Z')@Vector((-.46,0,0)); ve.location=Vector((-.26,-.55,0))-off
if ON=='Valigia':
    for o in vo:
        if o.name.endswith('_top'): o.rotation_euler.x+=R(float(A.get('lid',-32)))
# life in the room
cur[0]=None
bring('potted_plant_02',loc=(-1.02,-.34,0),rot=60,scale=.92)
rug=pbr('rug','quatrefoil_jacquard_fabric',tint=(.75,.34,.22),sat=.8,val=1.3); 
#box('rug',(.55,-2.35,.006),(2.9,1.7,.012),rug,.004,.55)
bring('mid_century_lounge_chair',loc=(2.78,-1.2,0),rot=-52,scale=.92)
# ---- outside
ext=pbr('ext','painted_plaster_wall',tint=(.95,.66,.38),sat=.5,val=1.4)
box('opposite',(-1,7,.1),(14,.2,3.5),ext,0,3); [bring('potted_plant_01',loc=(WX+dx,.95+dy_,.22),rot=ro,scale=1.15) for dx,dy_,ro in((-.28,0,20),(.12,.25,130),(.5,.1,250))]; box('ground',(0,4.4,-.3),(14,8,.1),mat('gr',(.35,.31,.26),.9),0)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; t=w.node_tree; bg=t.nodes['Background'] if 'Background' in t.nodes else t.nodes.new('ShaderNodeBackground')
if NIGHT: bg.inputs[0].default_value=(.05,.09,.2,1); bg.inputs[1].default_value=.9
else:
    en=t.nodes.new('ShaderNodeTexEnvironment'); en.image=img('hdri/kloofendal_48d_partly_cloudy_puresky.hdr'); t.links.new(en.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=1.0
def aim(o,to): o.rotation_euler=(Vector(to)-o.location).to_track_quat('-Z','Y').to_euler()
def light(kind,loc,to,e,col,**k):
    l=bpy.data.lights.new(kind,kind); l.energy=e; l.color=col
    for a,b_ in k.items(): setattr(l,a,b_)
    o=bpy.data.objects.new(kind,l); S.collection.objects.link(o); o.location=loc; aim(o,to); return o
if NIGHT:
    light('SUN',(-3,6,5),(0,-.4,0),1.6,(.5,.66,1),angle=R(1)); light('AREA',(3.0,-3.6,1.9),(.6,0,1.0),62,(1,.60,.32),shape='DISK',size=.5)
else:
    light('SUN',(-3.0,6,7.6),(.25,.1,0),13,(1,.86,.66),angle=R(.6))
    light('AREA',(-2.9,-4.6,1.7),(.6,0,1.0),215,(1,.96,.9),shape='RECTANGLE',size=1.7,size_y=1.8)
if NIGHT: light('AREA',(-2.9,-4.6,1.7),(.6,0,1.0),26,(.55,.68,1),shape='RECTANGLE',size=1.7,size_y=1.8)
LAMP={'Vinyl':((SX-.62,-.31,top+.1),(SX-.5,-1.0,2.2),150),'Timbro':((SX+.34,-.38,top+.05),(SX+.5,-1.0,2.1),110),'Portineria':((ix,0,iz),(ix+.25,-.9,2.2),20),'Oblò':((PX,0,PZ),(PX,-.8,2.6),45),'Mensola':((mx-.2,-.1,mz+.12),(mx,-.9,2.6),9),'Tavolozza':((mx+.36,-.07,mz+.12),(mx+.3,-.9,2.5),9),'Valigia':((-.26,-.55,.3),(-.1,-1.6,2.3),95)}
if ON in LAMP:
    to,at_,e_=LAMP[ON]; light('SPOT',at_,to,e_*(1 if NIGHT else 2.6),(1,.80,.56),spot_size=R(30),spot_blend=1,shadow_soft_size=.06)
if ON=='Vetrata': light('AREA',(DX+.2,1.6,1.9),(DX,0,1.0),60 if NIGHT else 90,(1,.74,.42),shape='DISK',size=.5)
# ---- camera: a step to the right, eye height, verticals kept straight
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co
co.location=(.62,-5.55,1.42); co.rotation_euler=(R(90),0,R(5.2)); cam.lens=36.5; cam.shift_y=-.062; cam.dof.use_dof=True; cam.dof.focus_distance=5.3; cam.dof.aperture_fstop=5.6
S.render.resolution_x=W; S.render.resolution_y=round(W*.66)
if CROP:
    x0,y0,x1,y1=map(float,CROP.split(',')); r=S.render; r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=x0,x1,1-y1,1-y0
S.render.engine='CYCLES'; pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices()
for d in pr.devices: d.use=d.type=='METAL'; print('DEV',d.name,d.type,d.use)
cy=S.cycles; cy.device='GPU'; cy.samples=SAMPLES; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=10; cy.transparent_max_bounces=16; cy.sample_clamp_indirect=6; cy.caustics_refractive=False; cy.caustics_reflective=False
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=float(A.get('ev',.3))
S.render.image_settings.file_format='PNG'; S.render.filepath=os.path.join(HERE,OUT)
# ---- where each thing is in the picture
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); spots={}
for g,os_ in GROUP.items():
    P=[]
    for o in os_:
        if o.type not in('MESH','CURVE'): continue
        ev=o.evaluated_get(dg); me_=ev.to_mesh(); P+=[world_to_camera_view(S,co,ev.matrix_world@v.co) for v in me_.vertices]; ev.to_mesh_clear()
    spots[g]=[round(v*100,2) for v in(min(p.x for p in P),100/100-max(p.y for p in P),max(p.x for p in P),1-min(p.y for p in P))]
if not ON: json.dump(spots,open('spots.json','w'),ensure_ascii=False,indent=1)
miss=[i.filepath for i in bpy.data.images if i.source=='FILE' and not i.packed_file and not os.path.exists(bpy.path.abspath(i.filepath))]; print('MISSING',miss[:5],len(miss))
bpy.ops.render.render(write_still=True)

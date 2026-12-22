"""Build original premium-style educational astrolabe for UlugBeyVR M1.
Run: blender -b -t 8 --factory-startup -P generate_astrolabe.py
The model is interpretive, not calibrated or a measured artifact."""
import bpy, bmesh, math, os
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
DIR=Path(__file__).resolve().parent
OUT=DIR
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for mat in bpy.data.materials: bpy.data.materials.remove(mat)
def material(name,color,metal,rough,tex=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; m.diffuse_color=(*color,1)
    n=m.node_tree.nodes; l=m.node_tree.links; p=n.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1); p.inputs['Metallic'].default_value=metal; p.inputs['Roughness'].default_value=rough
    if tex:
        b=n.new('ShaderNodeTexImage'); b.image=bpy.data.images.load(str(DIR/'textures'/f'{tex}_base.jpg')); b.image.pack()
        l.new(b.outputs['Color'],p.inputs['Base Color'])
        if (DIR/'textures'/f'{tex}_normal.png').exists():
            t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(str(DIR/'textures'/f'{tex}_normal.png')); t.image.colorspace_settings.name='Non-Color';t.image.pack()
            nor=n.new('ShaderNodeNormalMap');nor.inputs['Strength'].default_value=.5;l.new(t.outputs['Color'],nor.inputs['Color']);l.new(nor.outputs['Normal'],p.inputs['Normal'])
    return m
brass=material('Aged brass · cast and polished',(.46,.24,.075),.73,.39,'cast')
bright=material('Polished brass bevels',(.49,.25,.076),.82,.29)
dark=material('Tarnished recessed brass',(.16,.075,.028),.7,.46)
front=material('Engraved face · original numerical scales',(.54,.35,.15),.65,.43,'front')
back=material('Engraved reverse · geometric diagram',(.54,.35,.15),.65,.43,'back')
def root_uv(obj):
    uv=obj.data.uv_layers.new(name='UVMap') if not obj.data.uv_layers else obj.data.uv_layers.active
    for loop in obj.data.loops:
        v=obj.data.vertices[loop.vertex_index].co
        uv.data[loop.index].uv=(.5+v.x/.292,.5+v.y/.292)
def mesh_obj(name,vs,faces,mats,inds=None,uv=False,smooth=False):
    me=bpy.data.meshes.new(name+'Mesh'); me.from_pydata(vs,[],faces); me.update()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    obj=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(obj)
    for m in mats:me.materials.append(m)
    for i,p in enumerate(me.polygons):
        if inds is not None:p.material_index=inds[i]
        p.use_smooth=smooth
    if uv:root_uv(obj)
    return obj
def lathe(name,profile,mats,segments=128,indices=None,center=(0,0),uv=False):
    vs=[]; f=[]; mi=[]
    for r,z in profile:
        vs.extend([(center[0]+r*cos(i*2*pi/segments),center[1]+r*sin(i*2*pi/segments),z) for i in range(segments)])
    for j in range(len(profile)):
        k=(j+1)%len(profile)
        for i in range(segments):
            n=(i+1)%segments;f.append((j*segments+i,j*segments+n,k*segments+n,k*segments+i));mi.append(indices[j] if indices else 0)
    o=mesh_obj(name,vs,f,mats,mi,uv,True)
    # Smooth cylindrical/beveled surfaces; flat radial sectors keep engraved normals stable.
    for p in o.data.polygons:
        if abs(p.normal.z)>.95:p.use_smooth=False
    return o
def ring(name,r0,r1,z0,z1,mat=brass,center=(0,0),segments=128):
    b=min(.00055,(r1-r0)*.18,(z1-z0)*.25)
    return lathe(name,[(r0+b,z0),(r1-b,z0),(r1,z0+b),(r1,z1-b),(r1-b,z1),(r0+b,z1),(r0,z1-b),(r0,z0+b)],[mat],segments,center=center)
def disk(name,r,z0,z1,mat=brass,center=(0,0),segments=64):return ring(name,.00035,r,z0,z1,mat,center,segments)
def band(name,pts,widths,z0,z1,mat=brass,bevel=True):
    if isinstance(widths,(int,float)):widths=[widths]*len(pts)
    n=len(pts);vs=[]
    for i,(x,y) in enumerate(pts):
        a=pts[max(0,i-1)];b=pts[min(n-1,i+1)];dx=b[0]-a[0];dy=b[1]-a[1];ll=math.hypot(dx,dy) or 1
        nx=-dy/ll*widths[i]/2;ny=dx/ll*widths[i]/2
        vs += [(x+nx,y+ny,z0),(x-nx,y-ny,z0),(x+nx,y+ny,z1),(x-nx,y-ny,z1)]
    fs=[]
    for i in range(n-1):
        a=4*i;b=a+4
        fs.extend([(a,a+1,b+1,b),(a+2,b+2,b+3,a+3),(a,b,b+2,a+2),(a+1,a+3,b+3,b+1)])
    fs.extend([(0,2,3,1),(4*(n-1),4*(n-1)+1,4*(n-1)+3,4*(n-1)+2)])
    o=mesh_obj(name,vs,fs,[mat])
    if bevel:
        mod=o.modifiers.new('Machined soft edge','BEVEL');mod.width=.00035;mod.segments=2
        bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.modifier_apply(modifier=mod.name);o.select_set(False)
    return o
def bezier(p0,p1,p2,p3,n=25):
    return [tuple((1-t)**3*p0[k]+3*(1-t)**2*t*p1[k]+3*(1-t)*t*t*p2[k]+t**3*p3[k] for k in (0,1)) for t in [i/(n-1) for i in range(n)]]
def rot(p,a):return (p[0]*cos(a)-p[1]*sin(a),p[0]*sin(a)+p[1]*cos(a))
def join(name,objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join()
    o=bpy.context.object;o.name=name
    bpy.context.scene.cursor.location=(0,0,0);bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    return o
root=bpy.data.objects.new('A09_Astrolabe',None);bpy.context.collection.objects.link(root)
# The reverse is hidden against the worktable but still fully modeled.
mater=lathe('Mater',[(.001,0),(.138,0),(.142,.0018),(.145,.004),(.145,.0095),(.142,.012),(.120,.012),(.118,.009),(.001,.009)],[back,brass,bright],160,[0,1,2,1,2,1,1,1,1],uv=True)
limb=lathe('Limb',[(.120,.010),(.143,.010),(.146,.012),(.146,.018),(.144,.020),(.122,.020),(.120,.018)],[brass,bright,front],160,[0,0,1,1,2,1,0],uv=True)
plate=lathe('Plate',[(.001,.0128),(.118,.0128),(.119,.014),(.119,.0165),(.117,.0175),(.001,.0175)],[brass,front,bright],144,[0,0,2,2,1,0],uv=True)
# Additional polished concentric rims and dark narrow recesses.
marks=join('LimbGraduations',[ring('inner bead',.1206,.1213,.0200,.0209,bright),ring('outer bead',.1428,.1436,.0200,.0208,bright),ring('outer recess',.1404,.1411,.0199,.0202,dark)])
# Openwork rete with cast curved branches and a displaced ecliptic ring.
rp=[ring('rete perimeter',.109,.117,.019,.023,brass),ring('inner edge',.109,.1102,.023,.0237,bright),
    ring('ecliptic ring',.066,.073,.021,.025,brass,center=(.014,.009)),ring('ecliptic bead',.066,.067,.025,.0256,bright,center=(.014,.009)),
    ring('central hub',.005,.015,.020,.026,bright,segments=64)]
for i in range(10):
    a=2*pi*i/10
    path=[rot(p,a) for p in bezier((.013,0),(.051,.001),(.059,.041),(.114,.002),22)]
    rp.append(band('curved cast branch',path,[.007-.002*sin(pi*j/(len(path)-1)) for j in range(len(path))],.020,.024,brass))
    path2=[rot(p,a) for p in bezier((.045,.013),(.049,.033),(.069,.039),(.082,.020),18)]
    rp.append(band('tapered star pointer',path2,[.006*(1-j/(len(path2)-1))+.0009 for j in range(len(path2))],.022,.026,bright))
    # small incised ornament along the outer rete edge
    for off in (-.043,0,.043):
        ang=a+off; rp.append(band('rete etch',[(.111*cos(ang),.111*sin(ang)),(.115*cos(ang),.115*sin(ang))],.00065,.02305,.02335,dark,False))
# Twelve ecliptic tick accents
for i in range(36):
    a=i*2*pi/36; rp.append(band('ecliptic division',[(.014+.067*cos(a),.009+.067*sin(a)),(.014+.072*cos(a),.009+.072*sin(a))],.00055 if i%3 else .001,.0251,.02545,dark,False))
rete=join('Rete',rp)
# Kept in M1's front-facing interaction convention: a teaching rule, not calibrated.
ap=[band('sighting rule', [(-.132,0),(-.109,0),(-.050,0),(0,0),(.05,0),(.109,0),(.132,0)],[.002,.008,.013,.024,.013,.008,.002],.027,.0305,brass),
    ring('rule hub',.003,.013,.029,.033,bright,segments=64),
    band('incised rule',[(-.116,0),(-.018,0)],.001,.0306,.031,dark,False),
    band('incised rule',[(.018,0),(.116,0)],.001,.0306,.031,dark,False)]
for side in (-1,1):
    ap.append(disk('sight-fixture',.006,.031,.037,bright,(side*.107,0),32))
    # open sight loop, mounted upright
    o=ring('sight loop',.0025,.0055,-.0018,.0018,brass,segments=32);o.rotation_euler.x=pi/2;o.location=(side*.107,0,.039)
    bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);o.select_set(False);ap.append(o)
alidade=join('Alidade',ap)
pivot=lathe('Pivot',[(.001,.025),(.004,.025),(.006,.028),(.006,.036),(.004,.038),(.001,.038)],[bright],48)
# Stylized flared throne with arched openwork and rivets.
tp=[]
for s in (-1,1):
    path=bezier((s*.029,.137),(s*.028,.153),(s*.019,.168),(0,.169),22)
    tp.append(band('throne openwork',path,[.008-.003*j/(len(path)-1) for j in range(len(path))],.003,.019,brass))
    tp.append(disk('throne rivet',.0035,.019,.021,bright,(s*.018,.141),28))
tp.append(band('throne lower strap',[(-.029,.137),(0,.143),(.029,.137)],[.007,.007,.007],.004,.020,brass))
throne=join('Throne',tp)
suspension=ring('SuspensionRing',.014,.020,.007,.015,bright,center=(0,.183),segments=80)
for o in [mater,limb,plate,rete,alidade,pivot,suspension,throne,marks]:
    o.parent=root
    root_uv(o)
root['status']='Educational interpretive reconstruction; not scientifically calibrated.'
root['source']='Original procedural geometry and textures; compatible with M1 A09 node contract.'
# Export only instrument. Model sits in Blender XY plane, converted to glTF Y-up.
bpy.ops.object.select_all(action='DESELECT')
root.select_set(True)
for o in root.children:o.select_set(True)
bpy.context.view_layer.objects.active=root
bpy.ops.export_scene.gltf(filepath=str(OUT/'a09.glb'),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_materials='EXPORT')
# Studio lighting is for previews only, never exported.
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,energy,color,size,shape='DISK'):
    d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape=shape;d.size=size
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;aim(o,(0,0,.005))
area('Key softbox',(.20,-.22,.42),7.5,(1,.89,.70),.31)
area('Cool fill',(-.28,-.05,.27),4,(.77,.87,1),.34)
area('Rim softbox',(.05,.31,.33),9,(1,.95,.85),.26)
world=bpy.context.scene.world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.26,.31,1);world.node_tree.nodes['Background'].inputs[1].default_value=.18
bpy.ops.mesh.primitive_plane_add(size=2,location=(0,0,-.003))
floor=bpy.context.object;floor.name='Studio backdrop (not exported)';floor.data.materials.append(material('Dark museum backdrop',(.010,.019,.026),0,.72))
camd=bpy.data.cameras.new('Studio camera');cam=bpy.data.objects.new('Studio camera',camd);bpy.context.collection.objects.link(cam);bpy.context.scene.camera=cam
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False
sc.render.resolution_x=1000;sc.render.resolution_y=1000;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.view_settings.exposure=-.35;sc.view_settings.look='AgX - Medium High Contrast'
def camera(loc,tgt,scale,path,samples=24):
    cam.location=loc;aim(cam,tgt);camd.type='ORTHO';camd.ortho_scale=scale;sc.cycles.samples=samples
    sc.render.filepath=str(OUT/path);bpy.ops.render.render(write_still=True)
camera((.28,-.39,.48),(0,.025,.01),.405,'A09_studio.png',48)
camera((0,.025,.55),(0,.025,0),.39,'A09_face.png',40)
# Pack embedded textures for portable authoring file.
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'A09_astrolabe.blend'))
print('A09 COMPLETE')

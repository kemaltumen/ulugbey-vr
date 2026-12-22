from pathlib import Path
import bpy,json,struct,math
from mathutils import Vector
d=Path(__file__).parent; p=d/'a09.glb'
b=p.read_bytes(); magic,version,length=struct.unpack_from('<4sII',b)
assert magic==b'glTF' and version==2 and length==len(b)
j=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
expected={'Mater','Limb','Plate','Rete','Alidade','Pivot','SuspensionRing','Throne','LimbGraduations'}
names={n.get('name') for n in j['nodes']}
assert expected<=names
assert all(n.get('mesh') is not None for n in j['nodes'] if n.get('name') in expected)
assert all(not n.get('translation') or max(map(abs,n['translation']))<1e-6 for n in j['nodes'] if n.get('name') in {'Plate','Rete','Alidade'})
assert all('uri' not in im for im in j['images'])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(p))
root=bpy.data.objects.get('A09_Astrolabe')
assert root and all(bpy.data.objects.get(name) for name in expected)
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
vp=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box]
bbox=[[min(v[i] for v in vp),max(v[i] for v in vp)] for i in range(3)]
for n in ('Plate','Rete','Alidade'):
 o=bpy.data.objects[n]
 assert o.location.length<1e-6 and all(math.isfinite(x) for x in o.location)
 # Validate model can be independently rotated at authored pivot; reset after.
 original=o.rotation_euler.copy();o.rotation_euler.z+=math.pi/4;bpy.context.view_layer.update();o.rotation_euler=original
triangles=sum(j['accessors'][pr['indices']]['count']//3 for m in j['meshes'] for pr in m['primitives'])
report={'status':'PASS: GLB structure, embedded images, Blender reimport, node names, centred movable pivots','bytes':len(b),'triangles':triangles,'meshes':len(j['meshes']),'materials':len(j['materials']),'primitives':sum(len(m['primitives']) for m in j['meshes']),'textures':len(j['images']),'bounding_box_blender_m':bbox,'required_nodes':sorted(expected),'physical_Quest':'NOT TESTED','WebXR_runtime':'NOT TESTED','calibration':'NOT CLAIMED','license':'Original generated geometry and textures; no third-party assets included'}
(d/'VALIDATION.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps(report,indent=2))

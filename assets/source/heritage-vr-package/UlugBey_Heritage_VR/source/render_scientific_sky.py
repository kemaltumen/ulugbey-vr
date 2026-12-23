"""Blender-only scientific preview using the existing validated 1437 HYG directions.
This does not add the star geometry to the app or its master source."""
import bpy,math,json
from mathutils import Vector
from pathlib import Path
D=Path(__file__).resolve().parents[1]
s=bpy.context.scene;camera=s.camera;eye=Vector((11,-4,1.65));camera.location=eye
target=eye+Vector((0,-15,7));camera.rotation_euler=(target-eye).to_track_quat('-Z','Y').to_euler();camera.data.lens=24
s.cycles.use_denoising=False;s.cycles.samples=24;s.render.resolution_x=1400;s.render.resolution_y=900
bpy.data.objects['Moonlike studio key'].data.energy=.62
bpy.data.objects['Roof atmospheric studio fill'].data.energy=1600
batches={}
for row in json.loads((D/'validation/1437_preview_star_directions.json').read_text()):
 az=math.radians(row['az']);h=math.radians(row['alt']);u=Vector((math.sin(az)*math.cos(h),math.cos(az)*math.cos(h),math.sin(h)))
 a=u.cross(Vector((0,0,1)))
 if a.length<.001:a=u.cross(Vector((1,0,0)))
 a.normalize();b=u.cross(a);radius=1650;pos=eye+radius*u
 # Screen-size stylization only; actual angular directions are not altered.
 size=max(.6,2.5-row['mag']*.31)
 rgb=tuple(round(v,2) for v in row['rgb']);key=(rgb,round(max(2.0,6.0-row['mag']*.53),1))
 verts,faces=batches.setdefault(key,([],[]));i=len(verts);verts.extend([tuple(pos+a*size*math.cos(j*math.tau/6)+b*size*math.sin(j*math.tau/6)) for j in range(6)]);faces.append(tuple(range(i,i+6)))
for (rgb,power),(vs,fs) in batches.items():
 m=bpy.data.materials.new('HYG preview star');m.use_nodes=True;n=m.node_tree.nodes;n.clear();o=n.new('ShaderNodeOutputMaterial');e=n.new('ShaderNodeEmission');e.inputs[0].default_value=(*rgb,1);e.inputs[1].default_value=power;m.node_tree.links.new(e.outputs[0],o.inputs[0])
 mesh=bpy.data.meshes.new('1437 HYG preview');mesh.from_pydata(vs,[],fs);ob=bpy.data.objects.new('1437 HYG preview stars',mesh);bpy.context.collection.objects.link(ob);mesh.materials.append(m)
s.render.filepath=str(D/'preview/07_1437_scientific_sky.png');bpy.ops.render.render(write_still=True)

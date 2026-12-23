import bpy, os
from pathlib import Path
from mathutils import Vector
V=Path(__file__).resolve().parents[1]/'preview'
sc=bpy.context.scene;sc.cycles.use_denoising=False;sc.cycles.samples=int(os.getenv('SAMPLES','40'))
sc.render.resolution_x=1280;sc.render.resolution_y=832;sc.render.resolution_percentage=100
cam=sc.camera; sun=bpy.data.objects['Moonlike studio key'];bg=sc.world.node_tree.nodes.get('Background')
def render(name,pos,target,lens):
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens;sc.render.filepath=str(V/name);bpy.ops.render.render(write_still=True)
# public review previews: render hero in warm dusk illumination (a display preview, not the historical sky).
sun.data.energy=2.3;sun.data.color=(1,.76,.53);bg.inputs[0].default_value=(.18,.26,.46,1);bg.inputs[1].default_value=.5
render('01_observatory_exterior.png',(78,83,26),(0,0,-11),34)
sun.data.energy=1.35;sun.data.color=(.47,.62,1);bg.inputs[0].default_value=(.017,.032,.065,1);bg.inputs[1].default_value=.35
render('02_roof_observation.png',(11,10,1.66),(-7,-42,1.2),26)
render('03_meridian_arc.png',(2.9,11,-31.7),(0,-12,-16.5),22)
render('04_scholar_gallery.png',(10.4,-7.0,-8.35),(12,-4.8,-9.15),25)
sun.data.energy=2.2;sun.data.color=(1,.83,.63);bg.inputs[0].default_value=(.28,.43,.65,1);bg.inputs[1].default_value=.6
render('05_city_panorama.png',(-12,-15,1.7),(-276,-268,-43),45)
render('06_daylight_structure.png',(65,72,29),(0,0,-12),35)

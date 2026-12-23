import bpy, math
from mathutils import Vector
s=bpy.context.scene;dg=bpy.context.evaluated_depsgraph_get()
for label,x,y in [('roof east',11,-4),('roof west',-11,4)]:
 origin=Vector((x,y,1.65))
 print(label)
 for alt in (0,5,10,15,30,45,60,80,90):
  a=math.radians(alt);blocked=[]
  for az in range(0,360,5):
   z=math.radians(az);d=Vector((math.cos(a)*math.sin(z),math.cos(a)*math.cos(z),math.sin(a)))
   r=s.ray_cast(dg,origin,d,distance=1800)
   if r[0]:blocked.append(az)
  print(alt,'degrees;',72-len(blocked),'of 72 clear; blocked',blocked)
for name,p in [('roof',(11,-4,1.65)),('study',(12,-6.65,-8.35)),('meridian',(5.35,-3.3,-18.35)),('entrance',(-10,-15,-28.35))]:
 r=s.ray_cast(dg,Vector(p),Vector((0,0,-1)),distance=4)
 print(name,'floor ray',r[0],tuple(round(q,3) for q in r[1]),r[4].name if r[0] else None)

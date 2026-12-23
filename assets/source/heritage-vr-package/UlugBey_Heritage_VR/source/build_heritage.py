"""One-pass Blender 4.3 generator: original, metric educational VR environment.
Y-up glTF maps Blender (x,y,z) to runtime (x,z,-y).
Only floor GLB is locomotion mesh. All other assets static, except existing A09 (not exported here).
"""
import bpy, math, random, json, struct
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
P=Path(__file__).resolve().parent; BASE=P.parent; T=P/'textures'; A=BASE/'assets'; V=BASE/'preview'
A.mkdir(exist_ok=True);V.mkdir(exist_ok=True)
rng=random.Random(1437)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for m in bpy.data.materials:bpy.data.materials.remove(m)
def mat(n,c,rough=.7,metal=0,tex=None,emit=None):
 m=bpy.data.materials.new(n);m.use_nodes=True;m.diffuse_color=(*c,1)
 nodes=m.node_tree.nodes;links=m.node_tree.links;b=nodes.get('Principled BSDF')
 b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
 if tex:
  t=nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(T/(tex+'_color.jpg')),check_existing=True);t.image.pack();links.new(t.outputs['Color'],b.inputs['Base Color'])
  p=T/(tex+'_normal.png')
  if p.exists():
   t=nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(p),check_existing=True);t.image.colorspace_settings.name='Non-Color';t.image.pack()
   no=nodes.new('ShaderNodeNormalMap');no.inputs['Strength'].default_value=.42;links.new(t.outputs['Color'],no.inputs['Color']);links.new(no.outputs['Normal'],b.inputs['Normal'])
 if emit:b.inputs['Emission Color'].default_value=(*emit[0],1);b.inputs['Emission Strength'].default_value=emit[1]
 return m
M={
 'floor':mat('Limestone terrace paving',(.45,.32,.19),.82,tex='pavers'),
 'stone':mat('Sandstone structural masonry',(.46,.31,.16),.82,tex='plinth'),
 'brick':mat('Timurid buff fired brick',(.54,.34,.19),.79,tex='brick'),
 'plaster':mat('Cream plaster & cut stone',(.52,.42,.28),.79,tex='plaster'),
 'tile':mat('Glazed lapis & turquoise mosaic',(.05,.22,.31),.31,tex='mosaic'),
 'tile2':mat('Alternate geometric ceramic field',(.04,.24,.29),.34,tex='mosaic_alt'),
 'turquoise':mat('Glazed turquoise molding',(.025,.24,.29),.33),
 'lapis':mat('Lapis blue molding',(.018,.055,.15),.3),
 'cream':mat('Unglazed ivory relief',(.64,.49,.29),.74),
 'wood':mat('Aged walnut',(.23,.11,.045),.67,tex='wood'),
 'wooddark':mat('Carved walnut recess',(.075,.032,.014),.79),
 'brass':mat('Aged brass fittings',(.45,.23,.071),.43,.7),
 'lamp':mat('Amber translucent lamp enamel',(.41,.17,.035),.38,.1,emit=((1,.48,.095),2.2)),
 'ink':mat('Deep shadow / window recess',(.019,.016,.012),.95),
 'paper':mat('Parchment edge',(.56,.43,.24),.9),
 'folio':mat('Original educational diagram page',(.65,.50,.29),.88,tex='folio'),
 'adobe':mat('City mudbrick masonry',(.36,.24,.13),.87,tex='adobe'),
 'adobe2':mat('City pale earthen plaster',(.44,.34,.23),.88),
 'adobe3':mat('City muted rose plaster',(.36,.25,.19),.88),
 'roof':mat('Flat earthen roof',(.25,.18,.12),.9),
 'earth':mat('Semerkant continuous terrain',(.16,.12,.075),.99,tex='ground'),
 'street':mat('Compacted street gravel',(.27,.21,.14),.97),
 'cityglass':mat('Distant warm window',(.47,.23,.065),.65,emit=((.65,.25,.055),.65)),
 'hill':mat('Distant terrain relief',(.11,.10,.087),.99),
}
# Batch per group / material; per-face UV maps preserve material scales.
UV_SCALE={'floor':2.0,'stone':2.4,'brick':1.55,'plaster':2.1,'tile':1.6,'tile2':1.6,'wood':1.35,'adobe':3.0,'folio':1.0}
class Batch:
 def __init__(self,name):self.name=name;self.data={};self.objects=[]
 def face(self,vs,m,uv=None):
  B=self.data.setdefault(m,[[],[],[]]);off=len(B[0]);B[0].extend(vs);B[1].append(tuple(range(off,off+len(vs))))
  if uv is None:
   if len(vs)>2:
    n=(Vector(vs[1])-Vector(vs[0])).cross(Vector(vs[2])-Vector(vs[0]));d=max(range(3),key=lambda i:abs(n[i]))
   else:d=2
   ax=[i for i in range(3) if i!=d];s=UV_SCALE.get(m,1);uv=[(p[ax[0]]/s,p[ax[1]]/s) for p in vs]
  B[2].append(uv)
 def box(self,c,s,m):
  x,y,z=c;a,b,d=(v/2 for v in s)
  vs=[(x+i*a,y+j*b,z+k*d) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
  for idx in [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]:self.face([vs[i] for i in idx],m)
 def prism(self,xy,z0,z1,m,cap=True):
  if cap:self.face([(x,y,z0) for x,y in reversed(xy)],m);self.face([(x,y,z1) for x,y in xy],m)
  for i,(x,y) in enumerate(xy):
   u,v=xy[(i+1)%len(xy)];self.face([(x,y,z0),(u,v,z0),(u,v,z1),(x,y,z1)],m)
 def rev(self,c,profile,m,n=24):
  x,y,z=c
  for j in range(len(profile)-1):
   r0,h0=profile[j];r1,h1=profile[j+1]
   for i in range(n):
    a=i*2*pi/n;b=(i+1)*2*pi/n
    self.face([(x+r0*cos(a),y+r0*sin(a),z+h0),(x+r0*cos(b),y+r0*sin(b),z+h0),(x+r1*cos(b),y+r1*sin(b),z+h1),(x+r1*cos(a),y+r1*sin(a),z+h1)],m)
 def strip(self,outer,inner,y0,y1,m,front=True):
  for i in range(len(outer)-1):
   a,b=outer[i],outer[i+1];c,d=inner[i+1],inner[i]
   self.face([(x,y0,z) for x,z in [a,b,c,d]],m)
   self.face([(x,y1,z) for x,z in [d,c,b,a]],m)
   self.face([(a[0],y0,a[1]),(a[0],y1,a[1]),(b[0],y1,b[1]),(b[0],y0,b[1])],m)
   self.face([(c[0],y0,c[1]),(c[0],y1,c[1]),(d[0],y1,d[1]),(d[0],y0,d[1])],m)
 def finish(self):
  for k,(vs,fs,uvs) in self.data.items():
   me=bpy.data.meshes.new(self.name+'_'+k);me.from_pydata(vs,[],fs);me.update()
   ob=bpy.data.objects.new(self.name+'_'+k,me);bpy.context.collection.objects.link(ob);me.materials.append(M[k]);uv=me.uv_layers.new(name='UVMap')
   for f,coords in zip(me.polygons,uvs):
    for li,t in zip(f.loop_indices,coords):uv.data[li].uv=t
   # Legacy floor regression expects TEXCOORD_1; copy UV without any external legacy AO.
   if self.name=='WalkableFloors':
    uv2=me.uv_layers.new(name='UV2')
    for i in range(len(uv.data)):uv2.data[i].uv=uv.data[i].uv
   self.objects.append(ob)
  return self.objects
def export(batch,name):
 obs=batch.finish();bpy.ops.object.select_all(action='DESELECT')
 for ob in obs:ob.select_set(True)
 bpy.context.view_layer.objects.active=obs[0]
 bpy.ops.export_scene.gltf(filepath=str(A/name),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_materials='EXPORT')
 return obs
# Research-based 1:1 reconstruction: 46.4 m diameter, approximate 30 m height.
# Blender Z=0 is roof, terrain at the footprint Z=-30, meridian is Blender Y.
import os
M.update({
 'marble':mat('Ivory veined marble, polished',(.72,.65,.51),.39,tex='marble'),
 'strap':mat('Turquoise geometric strapwork',(.05,.2,.29),.34,tex='strapwork'),
 'rug':mat('Woven geometric carpet',(.28,.09,.08),.95,tex='rug'),
 'leaf':mat('Cypress and orchard foliage',(.036,.094,.046),.92),
 'bronze':mat('Dark engraved bronze',(.3,.17,.047),.44,.75),
 'clay':mat('Terracotta ewers',(.43,.2,.088),.66),
})
UV_SCALE.update({'marble':1.5,'strap':1.8,'rug':3.0,'earth':11.0})
R=23.2
def cylinder_band(B,r,z0,z1,m,w=.1,n=96):
 B.rev((0,0,0),[(r-w,z0),(r,z0),(r,z1),(r-w,z1)],m,n)
def clip_poly(poly,sign,bound):
 out=[]
 for a,b in zip(poly,poly[1:]+poly[:1]):
  ai=sign*a[0]>=bound;bi=sign*b[0]>=bound
  if ai:out.append(a)
  if ai!=bi:
   x=sign*bound;t=(x-a[0])/(b[0]-a[0]);out.append((x,a[1]+t*(b[1]-a[1])))
 return out
def disk_piece(B,r,z,sign,bound,m,depth=.28):
 p=clip_poly([(r*cos(i*2*pi/128),r*sin(i*2*pi/128)) for i in range(128)],sign,bound)
 # convex polygon fan, consistent winding
 c=(sum(x for x,y in p)/len(p),sum(y for x,y in p)/len(p))
 for i,a in enumerate(p):
  b=p[(i+1)%len(p)];B.face([(c[0],c[1],z),(a[0],a[1],z),(b[0],b[1],z)],m)
  B.face([(a[0],a[1],z-depth),(b[0],b[1],z-depth),(b[0],b[1],z),(a[0],a[1],z)],m)
def beam(B,p,q,r,m,n=8):
 p=Vector(p);q=Vector(q);v=q-p
 if v.length<1e-6:return
 v.normalize();u=v.cross(Vector((0,0,1)))
 if u.length<.01:u=v.cross(Vector((1,0,0)))
 u.normalize();w=v.cross(u)
 for i in range(n):
  a=i*2*pi/n;b=(i+1)*2*pi/n
  o=u*cos(a)*r+w*sin(a)*r;k=u*cos(b)*r+w*sin(b)*r
  B.face([tuple(p+o),tuple(p+k),tuple(q+k),tuple(q+o)],m)
def circle_tube(B,c,r,minor,normal,m,N=64,n=6):
 norm=Vector(normal).normalized();u=norm.cross(Vector((0,0,1)))
 if u.length<.01:u=norm.cross(Vector((1,0,0)))
 u.normalize();v=norm.cross(u);c=Vector(c)
 for i in range(N):
  a=i*2*pi/N;b=(i+1)*2*pi/N
  ua=u*cos(a)+v*sin(a);ub=u*cos(b)+v*sin(b)
  for j in range(n):
   x=j*2*pi/n;y=(j+1)*2*pi/n
   def pt(vv,k):return tuple(c+vv*(r+minor*cos(k))+norm*minor*sin(k))
   B.face([pt(ua,x),pt(ub,x),pt(ub,y),pt(ua,y)],m)
def arch_profile(hw,spring,top,n=18):
 left=[]
 for i in range(n+1):
  t=i/n;x=-hw*(1-t*t);z=spring+(top-spring)*t
  left.append((x,z))
 return left+[(-x,z) for x,z in reversed(left[:-1])]
class Local:
 def __init__(self,B,x,y,a):self.B=B;self.x=x;self.y=y;self.a=a
 def t(self,p):
  x,y,z=p;return (self.x+x*cos(self.a)-y*sin(self.a),self.y+x*sin(self.a)+y*cos(self.a),z)
 def face(self,vs,m,uv=None):self.B.face([self.t(p) for p in vs],m,uv)
 def box(self,c,s,m):
  x,y,z=c;a,b,d=(v/2 for v in s);vs=[(x+i*a,y+j*b,z+k*d) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
  for idx in [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]:self.face([vs[i] for i in idx],m)
 def strip(self,outer,inner,y0,y1,m):
  for i in range(len(outer)-1):
   a,b=outer[i],outer[i+1];c,d=inner[i+1],inner[i]
   self.face([(x,y0,z) for x,z in [a,b,c,d]],m)
   self.face([(x,y1,z) for x,z in [d,c,b,a]],m)
   self.face([(a[0],y0,a[1]),(a[0],y1,a[1]),(b[0],y1,b[1]),(b[0],y0,b[1])],m)
   self.face([(c[0],y0,c[1]),(c[0],y1,c[1]),(d[0],y1,d[1]),(d[0],y0,d[1])],m)
def arch_wall(L,halfWidth,z0,h,hw,depth=1.2,decor=True,opening=True):
 spring=z0+h*.48;peak=z0+h*.80;outer=arch_profile(hw+.28,spring,peak+.28);inner=arch_profile(hw,spring,peak)
 # thick wall with open pointed arch, spanning full bay; side piers and spandrels.
 for s in (-1,1):
  mid=s*(hw+.28+(halfWidth-hw-.28)/2)
  L.box((mid,-depth/2,z0+h/2),(halfWidth-hw-.28,depth,h),'brick')
  L.box((s*(hw+.14),-depth/2,(z0+spring)/2),(.28,depth,spring-z0),'brick')
 for i in range(len(outer)-1):
  a,b=outer[i],outer[i+1]
  L.face([(a[0],0,a[1]),(b[0],0,b[1]),(b[0],0,z0+h),(a[0],0,z0+h)],'brick')
  L.face([(a[0],-depth,a[1]),(a[0],-depth,z0+h),(b[0],-depth,z0+h),(b[0],-depth,b[1])],'plaster')
  L.face([(a[0],-depth,a[1]),(b[0],-depth,b[1]),(b[0],0,b[1]),(a[0],0,a[1])],'brick')
 L.strip(outer,inner,-depth,.045,'marble')
 if decor:
  L.strip(arch_profile(hw+.69,spring,peak+.64),outer,-.025,.085,'tile')
  L.strip(arch_profile(hw+.76,spring,peak+.72),arch_profile(hw+.69,spring,peak+.64),.02,.11,'turquoise')
  for s in (-1,1):
   L.box((s*(hw+.485),.045,(z0+spring)/2),(.42,.16,spring-z0),'tile')
   L.box((s*(hw+.79),.055,z0+h/2),(.15,.18,h-.25),'turquoise')
   L.box((s*(halfWidth-.28),.02,z0+.62),(.40,.30,1.20),'stone')
   L.box((s*(halfWidth-.28),.03,z0+h-.87),(.44,.30,.29),'marble')
  L.box((0,.045,z0+h-.31),(halfWidth*1.98,.1,.45),'strap')
  L.box((0,.10,z0+h-.55),(halfWidth*1.98,.09,.055),'lapis')
 if not opening:
  # Recessed infill not part of archaeological claim.
  L.box((0,-depth+.16,z0+h*.39),(hw*2-.05,.2,h*.78),'wooddark')
  for i in range(7):
   xx=-hw+.25+i*(2*hw-.5)/6
   L.box((xx,-depth+.30,z0+h*.36),(.055,.10,h*.68),'wood')
  for k in range(5):
   L.box((0,-depth+.30,z0+.23+k*h*.13),(hw*2-.08,.1,.05),'wood')
# Safe collision surface is only conservative polygon interior on both halves at the roof and one study level.
floors=Batch('WalkableFloors')
for z in (0,-10,-20,-30):
 for sign in (-1,1):disk_piece(floors,21.4 if z==0 else 20.2,z,sign,4.25,'floor')
export(floors,'walkable_levels.glb')
# Building external cylinder, bonded radial bands and three tiers. At roof no canopy or high walls.
shell=Batch('CircularObservatory')
# Structural ring base: ground below floor. 20 polygon bays give arc openings and historically plausible ornamental fields.
N=20;facadeR=R*cos(pi/N);bay=R*sin(pi/N)
cylinder_band(shell,R+.22,-30.42,-29.45,'stone',1.9)
for floor in range(3):
 z=-30+floor*10
 for i in range(N):
  angle=(i+.5)*2*pi/N
  L=Local(shell,facadeR*cos(angle),facadeR*sin(angle),angle-pi/2)
  # alternating large and smaller pointed recessed openings, clear external entrance on southern side.
  isEntrance=(floor==0 and i==14)
  hw=1.80 if floor==0 else 1.53
  if isEntrance:hw=2.10
  arch_wall(L,bay+.025,z+.52,8.67,hw,1.45,True,opening=isEntrance or floor>0)
  # Deep architectural framing, inset lattice in upper openings: real opening and railing, not fake window walls.
  if floor>0:
   L.box((0,-.88,z+1.05),(hw*2,.18,1.05),'brick')
   L.box((0,-.9,z+1.60),(hw*2+.12,.34,.15),'marble')
   for j in range(5):L.box((-hw+.23+j*(2*hw-.46)/4,-.69,z+2.04),(.07,.12,.76),'wooddark')
  # blue tiled corner shafts are supported by the wall and have plinth/capital.
  L.box((bay-.15,.03,z+4.75),(.42,.52,7.5),'brick')
  L.box((bay-.15,.20,z+4.75),(.26,.17,6.5),'strap')
  L.box((bay-.15,.24,z+1.08),(.66,.62,.32),'marble')
  L.box((bay-.15,.24,z+8.5),(.64,.60,.25),'marble')
  if isEntrance:
   L.box((0,.55,z+.12),(hw*2+.5,2.1,.24),'stone')
 # continuous structural bands over bays
 for dz,h,m,r in [(0,.65,'stone',R+.12),(.65,.20,'marble',R+.20),(8.92,.32,'lapis',R+.06),(9.25,.35,'strap',R+.10),(9.61,.3,'cream',R+.31),(9.92,.16,'turquoise',R+.36)]:
  cylinder_band(shell,r,z+dz,z+dz+h,m,.7)
# Roof outer cap and perimeter parapet. Floor annulus meets the walkable disk; central shaft protected at X=3.9.
for sign in (-1,1):
 disk_piece(shell,23.15,-.045,sign,3.9,'floor',.42)
# layered full ring parapet, no high columns.
cylinder_band(shell,R+.03,-.03,.78,'brick',.35)
cylinder_band(shell,R+.08,.50,.69,'tile2',.39)
cylinder_band(shell,R+.15,.78,.91,'marble',.51)
for i in range(48):
 a=i*2*pi/48;x=(R-.2)*cos(a);y=(R-.2)*sin(a)
 L=Local(shell,x,y,a-pi/2);L.box((0,0,.40),(.3,.51,.8),'stone');L.box((0,0,.84),(.45,.65,.13),'marble')
# Shaft safety walls on roof, and open viewing across from secure positions.
for s in (-1,1):
 x=s*3.9;shell.box((x,0,.43),(.30,41.7,.86),'brick')
 shell.box((x,0,.91),(.48,41.75,.14),'marble')
 for y in range(-20,21,2):shell.box((x,y,.51),(.43,.34,1.02),'stone')
# Two inner shaft end closure fills, no hole beyond safe walking sectors.
for y in (-21.0,21.0):
 shell.box((0,y,.42),(8.1,.32,.84),'brick');shell.box((0,y,.88),(8.2,.48,.14),'marble')
# Broad decorative circumferential inlay adjoining parapet; no occluding structure.
for i in range(192):
 a=i*2*pi/192;b=(i+1)*2*pi/192
 if abs(22*cos((a+b)/2))<4.15:continue
 shell.face([(21.74*cos(a),21.74*sin(a),.012),(22.19*cos(a),22.19*sin(a),.012),(22.19*cos(b),22.19*sin(b),.012),(21.74*cos(b),21.74*sin(b),.012)],'tile2',[(0,0),(0,1),(1,1),(1,0)])
# Compass mosaic/azimuth graduated circles on observation terrace, aligned true north.
for cx,cy in ((11,-4),(-11,4)):
 for i in range(100):
  a=i*2*pi/100;b=(i+1)*2*pi/100
  shell.face([(cx+2.35*cos(a),cy+2.35*sin(a),.012),(cx+2.42*cos(a),cy+2.42*sin(a),.012),(cx+2.42*cos(b),cy+2.42*sin(b),.012),(cx+2.35*cos(b),cy+2.35*sin(b),.012)],'bronze')
 for i in range(72):
  a=pi/2-i*2*pi/72;rr=2.13 if i%6==0 else 2.26;ww=.025 if i%6==0 else .012
  u=(-sin(a)*ww,cos(a)*ww)
  shell.face([(cx+rr*cos(a)+u[0],cy+rr*sin(a)+u[1],.014),(cx+2.35*cos(a)+u[0],cy+2.35*sin(a)+u[1],.014),(cx+2.35*cos(a)-u[0],cy+2.35*sin(a)-u[1],.014),(cx+rr*cos(a)-u[0],cy+rr*sin(a)-u[1],.014)],'bronze')
 shell.face([(cx,cy+1.95,.015),(cx-.18,cy+1.47,.015),(cx,cy+1.57,.015),(cx+.18,cy+1.47,.015)],'turquoise')
export(shell,'observatory_cylinder.glb')
# Interior: galleries, robust timber/brick support, geometric piers and decorated pointed arcades.
inter=Batch('InteriorGallery')
def lantern(B,x,y,z,s=1):
 B.rev((x,y,z),[(0,0),(.1*s,0),(.1*s,.018*s),(.075*s,.05*s)],'bronze',12)
 B.rev((x,y,z),[(.057*s,.05*s),(.095*s,.10*s),(.095*s,.26*s),(.057*s,.30*s)],'lamp',12)
 for j in range(8):
  a=j*pi/4;beam(B,(x+.098*s*cos(a),y+.098*s*sin(a),z+.075*s),(x+.098*s*cos(a),y+.098*s*sin(a),z+.28*s),.009*s,'bronze')
 B.rev((x,y,z),[(.105*s,.29*s),(.07*s,.34*s),(.012*s,.40*s),(0,.43*s)],'brass',12)
for z in (-30,-20,-10):
 for sign in (-1,1):
  disk_piece(inter,21.65,z-.05,sign,3.9,'floor',.42)
  # Inner ring long railing against instrument shaft; safe designated entry points.
  x=sign*3.9
  inter.box((x,0,z+.45),(.28,39.0,.90),'brick')
  inter.box((x,0,z+.97),(.45,39.0,.14),'marble')
  # gallery support near inner ring, full height; no columns on roof.
  for y in (-15,-7.5,0,7.5,15):
   x=sign*6.0
   inter.box((x,y,z+.25),(1.20,1.20,.50),'stone')
   inter.rev((x,y,z),[(.47,.48),(.37,.60),(.35,.92),(.33,6.75),(.46,7.15),(.40,7.40)],'plaster',20)
   inter.rev((x,y,z),[(.40,2.0),(.41,2.0),(.41,2.38),(.37,2.38)],'tile',20)
   inter.box((x,y,z+7.55),(1.2,1.2,.43),'marble')
   inter.box((x,y,z+8.63),(1.13,1.12,1.75),'brick')
   # upper timber ties and relief ribs attached between pillars.
   lantern(inter,x+sign*.77,y,z+1.85,1.25)
   inter.box((x+sign*.58,y,z+1.98),(.55,.13,.14),'wooddark')
  for j in range(4):
   y=-15+3.75+j*7.5;L=Local(inter,sign*6.0,y,pi/2)
   # arches span between pairs of columns, no closure in access area
   inner=arch_profile(3.11,z+5.2,z+8.15)
   L.strip(arch_profile(3.50,z+5.2,z+8.55),inner,-.48,.48,'brick')
   L.strip(arch_profile(3.25,z+5.2,z+8.29),inner,-.54,.54,'tile2')
  # Additional beams across radial spans, with ceiling substructure.
  for yy in (-12,-4,4,12):
   xx=sign*13.15
   inter.box((xx,yy,z+9.45),(13.5,.34,.60),'wood')
# Ground floor under-trench stone base, rectangular excavation sides (scientific geometry is separate).
inter.box((0,0,-41.25),(8.1,43.0,.50),'stone')
for s in (-1,1):
 inter.box((s*4.08,0,-35.5),(.36,43.0,11.0),'brick')
 inter.box((s*3.90,0,-30.22),(.55,43.0,.42),'marble')
# staircases are illustrative within shaft: two continuous radial stair flights following the arc.
export(inter,'interior_galleries.glb')
# Latitude-independent physical meridian rail: reconstructed low-high limits following Zotti & Mozaffari.
arc=Batch('MeridianArc')
RR=40.2;CY=19.0;CZ=0.0
A0=19;A1=80
def arcpt(a,r=RR):
 t=math.radians(a);return CY-r*cos(t),CZ-r*sin(t)
# Twin marble-rail channels on continuous bonded arches extending to basement; actual radius = 40.2m.
for j in range(244):
 a=A0+(A1-A0)*j/244;b=A0+(A1-A0)*(j+1)/244
 u,z=arcpt(a);v,w=arcpt(b);ub,zb=arcpt(a,RR+.52);vb,wb=arcpt(b,RR+.52)
 for s in (-1,1):
  x1=s*.69;x2=s*1.27;lo=min(x1,x2);hi=max(x1,x2)
  arc.face([(lo,u,z),(hi,u,z),(hi,v,w),(lo,v,w)],'marble')
  arc.face([(lo,u,z),(lo,v,w),(lo,vb,wb),(lo,ub,zb)],'marble')
  arc.face([(hi,u,z),(hi,ub,zb),(hi,vb,wb),(hi,v,w)],'marble')
  # brick foundation rising directly from basement to marble runner
  arc.face([(lo-.11,u,z-.45),(lo-.11,v,w-.45),(lo-.11,v,-41),(lo-.11,u,-41)],'brick')
  arc.face([(hi+.11,u,z-.45),(hi+.11,u,-41),(hi+.11,v,-41),(hi+.11,v,w-.45)],'brick')
  arc.face([(lo-.11,u,z-.45),(hi+.11,u,z-.45),(hi+.11,v,w-.45),(lo-.11,v,w-.45)],'brick')
  # two dark grooves anchored inset slightly from each rail center
  for x in (s*.86,s*1.07):
   arc.face([(x-.021,u,z+.009),(x+.021,u,z+.009),(x+.021,v,w+.009),(x-.021,v,w+.009)],'bronze')
# Accurate angular ticks and inlaid bars on rails at 1 degree and quarters, not fake historical inscriptions.
for j in range((A1-A0)*4+1):
 a=A0+j/4;y,z=arcpt(a);a2=a+.026 if j%4==0 else a+.014;v,w=arcpt(a2)
 for s in (-1,1):
  x0=s*.70;x1=s*(1.23 if j%4==0 else .83)
  arc.face([(x0,y,z+.015),(x1,y,z+.015),(x1,v,w+.015),(x0,v,w+.015)],'ink')
# Central observing stair and two assistant flights, small geometric step increments, supported base.
for j in range(244):
 a=A0+(A1-A0)*j/244;b=A0+(A1-A0)*(j+1)/244
 y,z=arcpt(a);v,w=arcpt(b)
 ymin=min(y,v);ymax=max(y,v);h=max(z,w)-.07
 for x,width in ((0,1.25),(-2.38,1.76),(2.38,1.76)):
  arc.box((x,(ymin+ymax)/2,h-.088),(width,max(.035,ymax-ymin+.006),.176),'stone')
  # Continuous stair support, vertical faces down to base via foundation walls at intervals.
  if j%8==0:
   hh=h+41
   arc.box((x,(ymin+ymax)/2,-41+hh/2),(width*.8,.18,hh),'brick')
# engraved ruler heads, two lower track stops solidly joined.
for a in (A0,A1):
 y,z=arcpt(a);arc.box((0,y,z+.04),(2.65,.38,.16),'marble')
export(arc,'meridian_arc.glb')
# Reconstructed movable observing carriage in its own tangent-space coordinate. Runtime changes physical arc tangent.
cart=Batch('MeridianCart')
# local GLB y-up, default base at z0 Blender. Width spans two rails.
for x in (-.98,.98):
 cart.box((x,0,.15),(.26,.98,.22),'wood')
 for y in (-.38,.38):
  # wheels oriented along x-axis, use circular rim in YZ plane
  circle_tube(cart,(x,y,.10),.105,.025,(1,0,0),'bronze',24,6)
  beam(cart,(x-.14,y,.1),(x+.14,y,.1),.025,'brass')
for yy in (-.36,.36):cart.box((0,yy,.28),(2.20,.16,.17),'wood')
for x in (-.92,.92):
 for y in (-.32,.32):
  beam(cart,(x,y,.3),(0,y,.93),.065,'wood',8)
  beam(cart,(x,y,.3),(x,-y,.72),.041,'wooddark')
cart.box((0,0,.94),(.43,.85,.11),'marble')
for y in (-.39,.39):
 cart.box((0,y,1.10),(.19,.07,.27),'bronze')
 circle_tube(cart,(0,y,1.11),.051,.012,(0,1,0),'brass',24,6)
beam(cart,(0,-.39,1.11),(0,.39,1.11),.014,'brass')
cart_objs=export(cart,'meridian_cart.glb')
# Study: detailed furniture, paper diagrams and lanterns, no fictional period text.
desk=Batch('ScholarRoom')
# table local origin and top at .82 m; actual existing A09 will be placed on top.
desk.box((0,0,.78),(1.88,.92,.08),'wood')
desk.box((0,0,.67),(1.71,.78,.12),'wooddark')
for x in (-.77,.77):
 for y in (-.34,.34):
  desk.rev((x,y,0),[(.068,0),(.087,.040),(.061,.08),(.049,.16),(.062,.23),(.041,.53),(.074,.62),(.072,.67)],'wood',20)
for y in (-.34,.34):
 desk.box((0,y,.24),(1.54,.07,.07),'wood')
 desk.box((0,y,.685),(1.54,.055,.054),'brass')
 for x in [-.6,-.4,-.2,0,.2,.4,.6]:
  desk.prism([(x-.055,y-.043),(x,y-.065),(x+.055,y-.043),(x+.055,y+.04),(x,y+.06),(x-.055,y+.04)],.61,.72,'wood')
# carpet with handwoven pattern, actual flat on gallery floor.
desk.face([(-1.8,-1.60,.012),(1.8,-1.60,.012),(1.8,1.44,.012),(-1.8,1.44,.012)],'rug',[(0,0),(1,0),(1,1),(0,1)])
# floor cushions & stool
for x,y in ((-.52,1.02),(.50,1.02)):
 desk.box((x,y,.16),(.82,.70,.32),'wooddark')
 desk.face([(x-.39,y-.33,.329),(x+.39,y-.33,.329),(x+.39,y+.33,.329),(x-.39,y+.33,.329)],'rug',[(0,0),(1,0),(1,1),(0,1)])
def book(B,x,y,z,w,d,ang,opened=True):
 def tr(px,py,pz):return (x+px*cos(ang)-py*sin(ang),y+px*sin(ang)+py*cos(ang),pz)
 corners=[(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]
 for z0,z1,m in [(z,z+.010,'wooddark'),(z+.010,z+.041,'paper')]:
  B.face([tr(a,b,z0) for a,b in corners[::-1]],m)
  for i,(a,b) in enumerate(corners):
   c,e=corners[(i+1)%4];B.face([tr(a,b,z0),tr(c,e,z0),tr(c,e,z1),tr(a,b,z1)],m)
 if opened:
  for side in (-1,1):
   for i in range(10):
    f=i/10;g=(i+1)/10;u=side*w/2*f;v=side*w/2*g
    hh=z+.043+.015*sin(pi*f);jj=z+.043+.015*sin(pi*g)
    B.face([tr(u,-d/2,hh),tr(v,-d/2,jj),tr(v,d/2,jj),tr(u,d/2,hh)],'folio',[(.5+side*.5*f,0),(.5+side*.5*g,0),(.5+side*.5*g,1),(.5+side*.5*f,1)])
 else:B.face([tr(a,b,z+.046) for a,b in corners],'wood')
book(desk,-.58,-.04,.82,.48,.34,.12)
book(desk,.57,.09,.82,.31,.34,-.22,False)
lantern(desk,.72,-.32,.82,.72)
desk.rev((-.76,-.30,.82),[(.037,0),(.046,.022),(.046,.064),(.028,.078),(.023,.055)],'bronze',20)
desk.box((-.38,-.35,.831),(.24,.013,.016),'wooddark')
# Furnished study storage points on back of room; walls are attached to actual gallery floor.
for x in (-1.5,1.5):
 desk.box((x,2.65,1.20),(1.15,.4,2.4),'wooddark')
 for z in (.12,.70,1.30,1.9,2.38):desk.box((x,2.65,z),(1.24,.47,.08),'wood')
 for k in range(3):
  for j in range(6):
   h=.29+rng.random()*.16;xx=x-.46+j*.17;z=.74+k*.57
   desk.box((xx,2.52,z+h/2),(.13,.25,h),rng.choice(['paper','wood','clay','lapis']))
   desk.box((xx,2.38,z+.05),(.10,.022,.028),'brass')
# low chart stand distinct from the existing astrolabe, two ceramic jugs and folded scrolls.
desk.rev((1.38,1.48,0),[(.13,0),(.18,.06),(.19,.26),(.10,.38),(.08,.47),(.11,.50)],'clay',24)
circle_tube(desk,(1.52,1.48,.29),.12,.025,(0,1,0),'clay',24,6)
desk.rev((-1.35,1.48,0),[(.10,0),(.16,.04),(.13,.20),(.06,.32),(.09,.35)],'turquoise',24)
desk_objs=export(desk,'scholar_room.glb')
# Roof instruments: original armillary and free-standing portable quadrant, educational interpretative reconstructions.
ins=Batch('RoofInstruments')
def armillary(B,x,y,z):
 B.rev((x,y,z),[(.48,0),(.50,.10),(.32,.17),(.21,.27),(.13,.58),(.24,.76)],'wood',32)
 B.rev((x,y,z),[(.30,.72),(.32,.81),(.23,.85),(.10,.90)],'brass',32)
 c=(x,y,z+1.46);r=.59
 for norma,rr,minor,material in [((0,0,1),r,.033,'brass'),((1,0,0),r,.027,'bronze'),((0,.64,.77),r*.93,.025,'brass'),((.66,.58,.48),r*.86,.022,'brass'),((0,1,0),r*.99,.024,'bronze')]:
  circle_tube(B,c,rr,minor,norma,material,64,8)
 for i in range(72):
  a=i*2*pi/72; beam(B,(x+(r-.03)*cos(a),y+(r-.03)*sin(a),z+1.49),(x+(r+.025)*cos(a),y+(r+.025)*sin(a),z+1.49),.009,'wooddark',4)
 beam(B,(x,y-.42,z+1.08),(x,y+.42,z+1.84),.025,'bronze')
 B.rev((x,y,z+1.46),[(.055,-.06),(.08,-.035),(.08,.035),(.055,.06)],'turquoise',24)
armillary(ins,14,-8,0)
# tripod quadrant with brass graduated arc, plumb line, and movable-in-principle sights.
x,y=8,-11
for a in (0,2*pi/3,4*pi/3):beam(ins,(x+.52*cos(a),y+.52*sin(a),0),(x,y,.98),.045,'wood',10)
ins.rev((x,y,0),[(.20,.91),(.22,.99),(.15,1.06)],'wood',20)
q0=(x,y,1.69);r=.58
for i in range(64):
 a=i*pi/2/64;b=(i+1)*pi/2/64
 u=(x+r*cos(a),y,1.69-r*sin(a));v=(x+r*cos(b),y,1.69-r*sin(b))
 beam(ins,u,v,.030,'brass',8)
beam(ins,q0,(x+r,y,1.69),.022,'bronze');beam(ins,q0,(x,y,1.69-r),.022,'bronze')
beam(ins,(x,y,1.69),(x,y,1.19),.005,'bronze')
ins.rev((x,y,1.12),[(0,0),(.037,.05),(0,.12)],'brass',12)
# low brass lantern and bench on perimeter away from observing areas.
for xx,yy in ((17,7),(-17,-7)):
 ins.box((xx,yy,.26),(.63,2.2,.52),'stone')
 ins.box((xx,yy,.56),(.80,2.3,.10),'marble')
 lantern(ins,xx,yy,.62,.86)
export(ins,'roof_instruments.glb')
# Terrain: continuous slope from building footprint to city plain; city sits southwest of observatory.
terrain=Batch('KuhakHill');G=-55.0
rings=[(R-.4,-30),(29,-30),(45,-34),(68,-42),(105,-49),(160,G),(320,G),(540,G),(740,G),(980,G)]
for j in range(len(rings)-1):
 r1,h1=rings[j];r2,h2=rings[j+1]
 for k in range(96):
  a=k*2*pi/96;b=(k+1)*2*pi/96
  def hh(r,h,t):return h+(1.3*sin(3*t)+.8*cos(7*t))*(0 if r<29 or r>155 else math.sin(pi*(r-29)/(160-29)))
  terrain.face([(r1*cos(a),r1*sin(a),hh(r1,h1,a)),(r2*cos(a),r2*sin(a),hh(r2,h2,a)),(r2*cos(b),r2*sin(b),hh(r2,h2,b)),(r1*cos(b),r1*sin(b),hh(r1,h1,b))],'earth')
# Broad distant landform below angular horizon. All ground linked by terrain mesh.
for k in range(96):
 a=k*2*pi/96;b=(k+1)*2*pi/96
 def ridge(t):return -20-13*sin(3*t)**2-12*cos(7*t)**2
 terrain.face([(740*cos(a),740*sin(a),G),(980*cos(a),980*sin(a),ridge(a)),(980*cos(b),980*sin(b),ridge(b)),(740*cos(b),740*sin(b),G)],'hill')
# Foundation apron on flat crest, masonry paving sectors and a stepped border; ground immediately outside radius 23.
for i in range(120):
 a=i*2*pi/120;b=(i+1)*2*pi/120
 terrain.face([(23.4*cos(a),23.4*sin(a),-29.96),(28.6*cos(a),28.6*sin(a),-29.96),(28.6*cos(b),28.6*sin(b),-29.96),(23.4*cos(b),23.4*sin(b),-29.96)],'floor')
# Spiral contour height consistent with ground rings; use interpolation and slight relief.
def th(x,y):
 rr=math.hypot(x,y);a=math.atan2(y,x)
 def bend(r,h):return h+(1.3*sin(3*a)+.8*cos(7*a))*(0 if r<29 or r>155 else math.sin(pi*(r-29)/(160-29)))
 for (r1,h1),(r2,h2) in zip(rings,rings[1:]):
  if r1<=rr<=r2:return bend(r1,h1)+(bend(r2,h2)-bend(r1,h1))*(rr-r1)/(r2-r1)
 return G
# Ground path hugging the southern slope, with wider elevation strips tessellated at terrain ring boundaries.
for j in range(65):
 y1=-28-j*1.95;y2=y1-1.95
 terrain.face([(-2.1,y1,th(-2.1,y1)+.11),(2.1,y1,th(2.1,y1)+.11),(2.1,y2,th(2.1,y2)+.11),(-2.1,y2,th(-2.1,y2)+.11)],'street')
# Irrigated garden vegetation confined to hill slopes and stable earth. Individual planted trees anchored below surface.
for i in range(62):
 a=rng.uniform(0,2*pi);r=rng.uniform(35,100);x=r*cos(a);y=r*sin(a)
 if abs(x)<5 and y<0:continue
 z=th(x,y)-.16;h=rng.uniform(2.6,5.4)
 terrain.rev((x,y,z),[(.11,0),(.085,h*.26)],'wooddark',8)
 terrain.rev((x,y,z),[(.04,h*.19),(.18*h,h*.37),(.13*h,h*.61),(.07*h,h*.82),(0,h)],'leaf',14)
export(terrain,'kuhak_terrain.glb')
city=Batch('Samarkand')
def house(x,y,w,d,h,m,ang=0):
 L=Local(city,x,y,ang)
 L.box((0,0,G+.11),(w+.18,d+.18,.22),'stone')
 L.box((0,0,G+h/2+.1),(w,d,h),m)
 L.box((0,0,G+h+.14),(w+.12,d+.12,.22),'roof')
 for xx in (-w/2+.1,w/2-.1):L.box((xx,0,G+h+.4),(.20,d,.47),m)
 for yy in (-d/2+.1,d/2-.1):L.box((0,yy,G+h+.4),(w,.20,.47),m)
 L.box((0,-d/2-.02,G+.90),(.80,.06,1.62),'wooddark')
 for side in (-1,1):
  for xx in (-w*.28,w*.28):
   L.box((xx,side*(d/2+.025),G+min(h-.4,1.93)),(.38,.06,.53),'cityglass' if rng.random()<.17 else 'ink')
   L.box((xx,side*(d/2+.05),G+min(h-.72,1.61)),(.58,.17,.07),'adobe2')
 if rng.random()<.34:
  L.box((w*.18,d*.15,G+h+.69),(w*.42,d*.35,1.0),m)
  L.box((w*.18,d*.15,G+h+1.19),(w*.46,d*.39,.13),'roof')
def tree(B,x,y,h):
 B.rev((x,y,G),[(.14,0),(.10,h*.30)],'wooddark',8)
 B.rev((x,y,G),[(.03,h*.16),(.25*h,h*.34),(.20*h,h*.61),(.09*h,h*.83),(.0,h)],'leaf',10)
# Urban blocks packed around three period monuments, south-west direction; distances compressed for presentation.
cx=-275;cy=-258
monuments=[(-252,-231),(-337,-283),(-242,-341)]
for ix in range(-6,7):
 for iy in range(-5,6):
  x=cx+ix*17.5;y=cy+iy*18.5
  if ((ix/7)**2+(iy/5.9)**2)>1 or any(math.hypot(x-a,y-b)<34 for a,b in monuments):continue
  # Authentic courtyard types, irregular setbacks and lanes; exact plots uncertain.
  ang=rng.uniform(-.09,.09);L=Local(city,x,y,ang)
  w=rng.uniform(5.1,7.2);d=rng.uniform(6.0,9.0);m=rng.choice(['adobe','adobe2','adobe3'])
  for qx in (-4.0,4.0):
   house(x+qx,y+rng.uniform(-.5,.5),w,d,rng.uniform(2.7,4.7),m,ang)
  L.box((0,-6.65,G+.82),(15.0,.30,1.64),m)
  L.box((0,6.65,G+.82),(15.0,.30,1.64),m)
  L.box((0,5.15,G+.035),(3.5,2.8,.07),'street')
  if rng.random()<.63:tree(city,x,y+4.85,rng.uniform(3.0,5.0))
# Connected roads and plaza, all at ground. Not a modern orthogonal street survey.
for ix in range(-6,7):
 x=cx+ix*17.5+8.75;city.box((x,cy,G+.018),(2.0,205,.036),'street')
for iy in range(-5,6):
 y=cy+iy*18.5+9.25;city.box((cx,y,G+.020),(220,2.4,.040),'street')
def dome(B,x,y,r,base,height,matname='turquoise',rib=False):
 profile=[]
 for j in range(17):
  t=j*pi/(2*16);profile.append((max(.008,r*cos(t)),height*sin(t)))
 N=48
 if not rib:B.rev((x,y,base),profile,matname,N)
 else:
  for j in range(len(profile)-1):
   r0,z0=profile[j];r1,z1=profile[j+1]
   for k in range(64):
    a=k*2*pi/64;b=(k+1)*2*pi/64
    f0=1+(.045 if k%4 in (1,2) else 0)
    f1=1+(.045 if (k+1)%4 in (1,2) else 0)
    B.face([(x+r0*f0*cos(a),y+r0*f0*sin(a),base+z0),(x+r0*f1*cos(b),y+r0*f1*sin(b),base+z0),(x+r1*f1*cos(b),y+r1*f1*sin(b),base+z1),(x+r1*f0*cos(a),y+r1*f0*sin(a),base+z1)],matname if k%4 else 'lapis')
 B.rev((x,y,base),[(r*1.035,-.14),(r*1.035,.13),(r,.24)],'lapis',48)
def minaret(B,x,y,h,r=1.15):
 B.box((x,y,G+.45),(r*2.7,r*2.7,.9),'stone')
 B.rev((x,y,G),[(r*1.15,.9),(r*1.04,2),(r*.94,h*.78),(r*1.12,h*.80),(r*1.12,h*.84),(r*.76,h*.865),(r*.72,h*.95)],'brick',24)
 for z in (h*.2,h*.43,h*.67,h*.81):
  B.rev((x,y,G),[(r*.94,z),(r*1.02,z+.05),(r*1.02,z+.42),(r*.91,z+.49)],'tile',24)
 dome(B,x,y,r*.73,G+h*.95,r*.82,'turquoise')
def portal(x,y,hw,h,depth=1):
 L=Local(city,x,y,0)
 arch_wall(L,hw+1.75,G,h,hw,depth,True,False)
# Bibi Khanum-inspired 15th-c mosque, monumental courtyard, dominant turquoise dome and flanking towers.
x,y=monuments[0]
city.box((x,y,G+.10),(44,50,.20),'stone')
for side in (-1,1):
 city.box((x+side*20.8,y,G+3.85),(2.35,49,7.7),'brick')
 city.box((x+side*20.8,y,G+7.82),(2.8,49.4,.24),'marble')
city.box((x,y+16.3,G+6.6),(27,15,13.0),'brick')
portal(x,y-24.9,5.6,18,2.2)
portal(x,y+8.5,4.8,15,1.8)
city.rev((x,y+16.3,G+13.0),[(7.5,0),(7.5,2.8),(7.2,3.0)],'tile',48)
dome(city,x,y+16.3,7.2,G+16,8.2,'turquoise',True)
for s in (-1,1):
 minaret(city,x+s*13.1,y-24,22,1.35)
 minaret(city,x+s*20.0,y+20,17,1.1)
 for yy in (y-12,y-4,y+4):
  city.box((x+s*15.5,yy,G+3),(7.4,6.1,6),'brick')
  dome(city,x+s*15.5,yy,2.6,G+6,2.6,'lapis')
# Ulugh Beg madrasa-inspired single 1420 facade (NO Sher-Dor/Tilla-Kari, both post-1437).
x,y=monuments[1]
city.box((x,y,G+.10),(48,44,.20),'stone')
portal(x,y-22.1,4.7,16,2)
for s in (-1,1):
 for xx in (x+s*13,x+s*20.5):
  city.box((xx,y-20.1,G+5.8),(7.5,4.0,11.6),'brick')
  L=Local(city,xx,y-22.15,0)
  arch_wall(L,3.65,G+.5,9,1.52,1.1,True,False)
 minaret(city,x+s*24,y-20,20,1.0)
 city.box((x+s*22,y,G+4),(3.8,40,8),'brick')
 for i in range(4):
  city.box((x+s*17,y-8+i*7.4,G+3.0),(7.5,6.5,6),'brick')
city.box((x,y+20.4,G+4),(48,4,8),'brick')
# Gur-i Amir-inspired ribbed dome, octagonal body + two flanking portal towers.
x,y=monuments[2]
city.box((x,y,G+.14),(26,27,.28),'stone')
city.prism([(x+8.1*cos(i*pi/4+pi/8),y+8.1*sin(i*pi/4+pi/8)) for i in range(8)],G,G+10.4,'brick')
city.rev((x,y,G+10.4),[(6.0,0),(6,3.8),(5.7,4.0)],'tile',48)
dome(city,x,y,5.8,G+14.4,8.0,'turquoise',True)
portal(x,y-9.0,3.2,12.5,1.3)
for s in (-1,1):minaret(city,x+s*10.0,y-9,14,.72)
# perimeter orchards outside residential lots, trees placed clear of monuments and dwellings.
for i in range(60):
 a=rng.uniform(pi,1.55*pi);rr=rng.uniform(166,225);tree(city,rr*cos(a),rr*sin(a),rng.uniform(3.4,6))
export(city,'timurid_samarkand.glb')
# Assemble source and render. Cart is safely authored at 44 degrees, study at x=12,y=-5,z=-10.
for o in desk_objs:o.location=(12,-5,-10)
a=44;yy,zz=arcpt(a)
# tangent (Blender local Y to increasing y, decreasing z); pitch about X.
for o in cart_objs:o.location=(0,yy,zz+.055);o.rotation_euler.x=math.radians(a-90)
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,typ,loc,power,color,target=(0,0,0),size=8):
 d=bpy.data.lights.new(name,typ);d.energy=power;d.color=color
 if typ=='AREA':d.shape='DISK';d.size=size
 if typ=='SUN':d.angle=.13
 o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;aim(o,target);return o
sun=light('Moonlike studio key','SUN',(40,-80,90),1.30,(.47,.62,1.0),(-15,0,-12))
fill=light('Roof atmospheric studio fill','AREA',(0,-17,25),5500,(.58,.70,1),(0,0,-2),25)
for i,(p,power) in enumerate([((12,-5,-6.7),330),((9,-10,-16.5),500),((-8,4,-16.1),430),((0,-9,-12.5),700),((0,11,-25),500)]):
 light('Warm gallery studio '+str(i),'AREA',p,power,(1,.62,.31),(p[0],p[1],p[2]-5),3)
for x in (-10,10):light('Entrance ambient '+str(x),'AREA',(x,-36,-19),800,(1,.59,.27),(x,-20,-25),6)
sc=bpy.context.scene;sc.world.use_nodes=True
bg=sc.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.017,.032,.065,1);bg.inputs[1].default_value=.35
sc.render.engine='CYCLES';sc.cycles.samples=int(os.getenv('SAMPLES','32'));sc.cycles.use_denoising=False
sc.render.resolution_x=1400;sc.render.resolution_y=900;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=.32
cd=bpy.data.cameras.new('ReviewCamera');cam=bpy.data.objects.new('ReviewCamera',cd);bpy.context.collection.objects.link(cam);sc.camera=cam
cd.clip_end=2200;cd.clip_start=.04
def render(name,pos,target,lens=30):
 cam.location=pos;aim(cam,target);cd.lens=lens;sc.render.filepath=str(V/name);bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'UlugBey_Heritage_Master.blend'))
if not os.getenv('SKIP_RENDER'):
 render('01_observatory_exterior.png',(79,-87,22),(0,0,-11),34)
 render('02_roof_observation.png',(11,10,1.66),(-7,-42,1.2),26)
 render('03_meridian_arc.png',(2.9,11,-31.7),(0,-12,-16.5),22)
 render('04_scholar_gallery.png',(10.4,-7.0,-8.35),(12,-4.8,-9.15),25)
 render('05_city_panorama.png',(-12,-15,1.7),(-276,-268,-43),45)
 # Clearly labeled daytime study shows full source geometry and the ground connection.
 sun.data.energy=2.2;sun.data.color=(1,.83,.63);bg.inputs[0].default_value=(.28,.43,.65,1);bg.inputs[1].default_value=.6
 render('06_daylight_structure.png',(67,-75,29),(0,0,-12),35)

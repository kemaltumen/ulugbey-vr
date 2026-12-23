"""Standalone walkable overlay; transparent but ray-intersectable glTF material.
Only conservative 0.5m cells clear of edges, piers, instruments and furniture.
"""
import json,struct,math,pathlib
A=pathlib.Path(__file__).resolve().parents[1]/'assets'
def safe(x,z,y):
 if x*x+z*z>20**2 or abs(x)<5.0:return False
 if y==0:
  if any((x-a)**2+(z-b)**2<r*r for a,b,r in [(14,8,1.35),(8,11,1.1),(17,-7,1.65),(-17,7,1.65)]):return False
 else:
  if any((x-s*6)**2+(z-a)**2<1.1**2 for s in (-1,1) for a in (-15,-7.5,0,7.5,15)):return False
  if y==-10 and 9.7<x<14.3 and 2.0<z<6.2:return False
 return True
def mesh(name,ys):
 v=[];ix=[];step=.5
 for y in ys:
  for i in range(-40,40):
   for j in range(-40,40):
    x=i*step;z=j*step
    corners=[(x,z),(x+step,z),(x+step,z+step),(x,z+step)]
    if not all(safe(a,b,y) for a,b in corners):continue
    n=len(v);v.extend((a,y+.003,b) for a,b in corners);ix.extend([n,n+2,n+1,n,n+3,n+2])
 pos=struct.pack('<'+'f'*len(v)*3,*[n for p in v for n in p]);idx=struct.pack('<'+'I'*len(ix),*ix);bin=pos+idx
 j={'asset':{'version':'2.0','generator':'UlugBey conservative procedural navigation'},'scene':0,'scenes':[{'nodes':[0]}],
 'nodes':[{'name':name,'mesh':0}], 'meshes':[{'primitives':[{'attributes':{'POSITION':0},'indices':1,'material':0}]}],
 'materials':[{'name':'TransparentNavSurface','alphaMode':'BLEND','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,0],'metallicFactor':0,'roughnessFactor':1}}],
 'buffers':[{'byteLength':len(bin)}],'bufferViews':[{'buffer':0,'byteOffset':0,'byteLength':len(pos),'target':34962},{'buffer':0,'byteOffset':len(pos),'byteLength':len(idx),'target':34963}],
 'accessors':[{'bufferView':0,'componentType':5126,'count':len(v),'type':'VEC3','min':[min(p[i] for p in v) for i in range(3)],'max':[max(p[i] for p in v) for i in range(3)]},
 {'bufferView':1,'componentType':5125,'count':len(ix),'type':'SCALAR','min':[min(ix)],'max':[max(ix)]}]}
 b=json.dumps(j,separators=(',',':')).encode();b+=b' '*((-len(b))%4)
 out=struct.pack('<4sII',b'glTF',2,12+8+len(b)+8+len(bin))+struct.pack('<I4s',len(b),b'JSON')+b+struct.pack('<I4s',len(bin),b'BIN\0')+bin
 (A/name).write_bytes(out);print(name,len(v),len(ix)//3)
mesh('nav_roof.glb',[0]);mesh('nav_galleries.glb',[-10,-20,-30])

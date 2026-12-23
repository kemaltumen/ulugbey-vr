import pathlib,struct,json,hashlib
base=pathlib.Path(__file__).resolve().parents[1];result=[]
for p in sorted((base/'assets').glob('*.glb')):
 b=p.read_bytes();m,v,total=struct.unpack_from('<4sII',b);assert m==b'glTF' and v==2 and total==len(b)
 n,t=struct.unpack_from('<I4s',b,12);assert t==b'JSON';j=json.loads(b[20:20+n]);assert all('uri' not in x for x in j.get('images',[])+j['buffers'])
 acc=j['accessors'];pr=[q for mesh in j['meshes'] for q in mesh['primitives']]
 tri=sum(acc[q['indices']]['count']//3 for q in pr)
 pos=[acc[q['attributes']['POSITION']] for q in pr]
 lo=[min(a['min'][i] for a in pos) for i in range(3)];hi=[max(a['max'][i] for a in pos) for i in range(3)]
 result.append(dict(file=p.name,bytes=len(b),triangles=tri,primitives=len(pr),images=len(j.get('images',[])),bounds=[lo,hi],sha256=hashlib.sha256(b).hexdigest()))
c=json.loads((base/'integration/contract.json').read_text());s=json.loads((base/'integration/m1-terrace.iwsdk.scene.json').read_text())
expected=set(c['modelMap'].values());assert expected=={r['file'] for r in result}
ids=[n['id'] for n in s['nodes']];assert len(ids)==len(set(ids));assert all(i in ids for i in c['modelMap'])
assert not any(i in ids for i in c['obsoleteIds'])
assert next(n for n in s['nodes'] if n['id']=='a09-astrolabe')['transform']['position']==c['preserveA09']['position']
(base/'validation/asset_validation.json').write_text(json.dumps(result,indent=2))
print('Valid GLB v2, embedded textures; scene referential integrity; exactly',len(result),'models')
for r in result:print(r['file'],r['bytes'],r['triangles'],r['primitives'],r['bounds'])
print('Total bytes',sum(r['bytes'] for r in result),'triangles',sum(r['triangles'] for r in result),'primitives',sum(r['primitives'] for r in result))

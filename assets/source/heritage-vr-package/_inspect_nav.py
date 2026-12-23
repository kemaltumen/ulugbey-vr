import json
import struct
from pathlib import Path

def glb_json(path: Path):
    data = path.read_bytes()
    json_len = struct.unpack_from('<I', data, 12)[0]
    return json.loads(data[20:20 + json_len])

for name in ['nav_roof.glb', 'nav_galleries.glb']:
    g = glb_json(Path('public/models/heritage') / name)
    mats = []
    for mat in g.get('materials', []):
        pbr = mat.get('pbrMetallicRoughness', {})
        mats.append({
            'name': mat.get('name'),
            'alphaMode': mat.get('alphaMode'),
            'baseColorFactor': pbr.get('baseColorFactor'),
        })
    print(name, json.dumps({'meshes': len(g.get('meshes', [])), 'materials': mats}, indent=2))

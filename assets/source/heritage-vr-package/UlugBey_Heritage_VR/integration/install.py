import argparse,hashlib,json,pathlib,re,shutil,sys
P=argparse.ArgumentParser();P.add_argument('--repo',default='.');P.add_argument('--dry-run',action='store_true');args=P.parse_args()
pkg=pathlib.Path(__file__).resolve().parents[1];repo=pathlib.Path(args.repo).resolve();I=pkg/'integration'
C=json.loads((I/'contract.json').read_text());assert json.loads((repo/'package.json').read_text())['name']=='ulugbey-vr','Wrong repository'
a09=repo/C['preserveA09']['path'];h=hashlib.sha256(a09.read_bytes()).hexdigest();ok=h==C['preserveA09']['sha256']
if not ok and not args.dry_run:raise SystemExit('A09 SHA differs from approved M1.1. Stop, do not overwrite A09.')
print('Approved A09 SHA:', 'PASS' if ok else 'baseline mismatch; dry-run only')
changes={}
def put(path,s):changes[path]=s
def get(path):return (repo/path).read_text('utf-8')
# Update registry, remove obsolete active asset entries, keep M0 and exact A09 path.
s=get('src/assets.ts')
for key in [*C['modelMap'].keys(),*C['obsoleteIds']]:
 s=re.sub(r"\n\s*'"+re.escape(key)+r"':\s*\{[^}]*\},",'',s)
i=s.rfind('});');assert i>=0
entries=[]
for id,f in C['modelMap'].items():
 entries.append(f"  '{id}': {{ name: '{id}', type: AssetType.GLTF, url: publicAssetUrl('models/heritage/{f}'), priority: 'lazy' }},")
s=s[:i]+"\n".join(entries)+"\n"+s[i:]
assert 'models/m1/a09.glb' in s;put('src/assets.ts',s)
# Keep M1.1 astrolabe find/bind/reset exactly: remove ONLY legacy lightmaps and old one-shot sky-pick function.
path='src/scenes/m1-runtime-scene.ts';s=get(path)
s,n=re.subn(r'const LIGHTMAP_IDS = \[.*?\] as const;\s*','',s,flags=re.S)
s,n2=re.subn(r'async function applyLightmaps\(.*?(?=\nfunction addStarPickTargets\()', '',s,flags=re.S)
s,n3=re.subn(r'function addStarPickTargets\(.*?(?=\nasync function waitForSky\()', '',s,flags=re.S)
s,n4=re.subn(r"\s*mark\('lightmaps'\);\s*void applyLightmaps\(world\);", '',s)
s,n5=re.subn(r"\s*mark\('star-picks'\);\s*try\s*\{\s*addStarPickTargets\(world\);\s*\}\s*catch\s*\(error\)\s*\{.*?\n\s*\}", '',s,flags=re.S)
assert 'applyLightmaps(' not in s and 'addStarPickTargets(' not in s,'Runtime drift; Cursor must remove legacy calls manually without touching M1.1 A09 logic.'
for name in ['Mesh','MeshStandardMaterial','SphereGeometry','TextureLoader']:
 if len(re.findall(r'\b'+name+r'\b',s))==1:s=re.sub(r'\n\s*'+name+r',','',s)
s=s.replace('M1 ${step}','M1.2 ' + '${step}')
put(path,s)
# Replace only systems authored for Heritage; A09 system remains untouched.
for f in ['m1-sky-system.ts','m1-select-system.ts','m1-comfort-system.ts','m1-ui-system.ts','heritage-layout.ts']:
 put('src/systems/'+f,(I/'runtime'/f).read_text())
put('src/app/review-mode.ts',(I/'runtime/review-mode.ts').read_text())
put('public/ui/m1-observe.uikitml',(I/'runtime/m1-observe.uikitml').read_text())
launch=get('public/ui/m1-launch.uikitml').replace('M1 inceleme yapisi','M1.2 Rasathane').replace('Semerkant gozlem terasi. Yeniden kurulmus, yorumlayici tarihi cevre. Enter VR ile oturumu acin.','1437 Semerkant rasathanesi. Kaynaklara dayali yaklasik rekonstruksiyon; gozlem catisina hos geldiniz.')
put('public/ui/m1-launch.uikitml',launch)
for f in ['epoch-comparison.ts','meridian-instrument.ts','zij-comparison.ts']:put('src/science/'+f,(I/f).read_text())
for f in ['epoch-comparison.test.ts','meridian-instrument.test.ts']:put('tests/'+f,(I/f).read_text())
put('public/scenes/m1-terrace.iwsdk.scene.json',(I/'m1-terrace.iwsdk.scene.json').read_text())
cfg=json.loads(get('iwsdk.config.json'));rend=cfg['world']['render'];rend['far']=2500;rend['camera']={'position':[11,1.6,4],'lookAt':[11,1.4,30]};put('iwsdk.config.json',json.dumps(cfg,indent=2)+'\n')
s=get('src/index.ts').replace('M1 varliklari sahnede','M1.2 rasathane sahnede').replace('M1 hazir','M1.2 hazir').replace('Bu surum M1 inceleme yapisidir.','Bu surum M1.2 rasathane incelemesidir.')
put('src/index.ts',s)
# Existing pages workflow's branches/environment protections are deliberately untouched.
p='.github/workflows/pages.yml';s=get(p);s=re.sub(r'ULUGBEY_MILESTONE:\s*M1(?:\.1)?\b','ULUGBEY_MILESTONE: M1.2',s)
s=s.replace('test -f dist/models/m1/a01.glb','test -f dist/models/heritage/observatory_cylinder.glb\n          test -f dist/models/heritage/meridian_arc.glb')
put(p,s)
# Mark new active asset paths in tests without discarding old rollback model tests.
validation=json.loads((pkg/'validation/asset_validation.json').read_text())
newtest="""import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
describe('Heritage GLBs',()=>{
 it('loads every new GLB with valid v2 header',()=>{
  const names="""+json.dumps([x['file'] for x in validation])+""";
  for(const n of names){const b=readFileSync('public/models/heritage/'+n);expect(b.subarray(0,4).toString()).toBe('glTF');expect(b.readUInt32LE(4)).toBe(2);expect(b.readUInt32LE(8)).toBe(b.length);}
 });
});
"""
put('tests/heritage-assets.test.ts',newtest)
for path in changes:print('WRITE',path)
if args.dry_run:print('Dry-run completed; no project files changed.');sys.exit(0)
for path,s in changes.items():
 p=repo/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(s,encoding='utf-8')
dest=repo/C['root'];dest.mkdir(parents=True,exist_ok=True)
for f in C['modelMap'].values():shutil.copy2(pkg/'assets'/f,dest/f)
assert hashlib.sha256(a09.read_bytes()).hexdigest()==h
docs=repo/'docs/heritage';docs.mkdir(parents=True,exist_ok=True)
for f in (pkg/'docs').glob('*.md'):shutil.copy2(f,docs/f.name)
print('Heritage static + runtime patch installed. A09 SHA preserved. Run npm run check, then smoke test in actual IWSDK environment.')

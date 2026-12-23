import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  Points,
  RayInteractable,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  createSystem,
} from '@iwsdk/core';
import { bvToRgb, horizontalToDirection, type CatalogStar, type PropagatedStar } from '../science/m1-sky.js';
import { compareStar, HISTORICAL_EPOCH, propagateAtEpoch, REFERENCE_HIPS, sameSiderealEpoch, seasonalEpoch, todayEpoch, type Epoch, type SkyEpochMode } from '../science/epoch-comparison.js';
import { PICK_RADIUS, SKY_RADIUS } from './heritage-layout.js';

interface CatalogFile { stars: CatalogStar[] }
const VERT = `attribute float size; attribute vec3 color; varying vec3 vColor;
void main(){vColor=color;gl_PointSize=size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const FRAG = `varying vec3 vColor;
void main(){float d=length(gl_PointCoord-vec2(.5));if(d>.5)discard;float a=1.-smoothstep(.10,.50,d);gl_FragColor=vec4(vColor,a);}`;
const label = (s: CatalogStar) => s.proper ?? s.bayer ?? `HYG ${s.id}`;
const direction = (s: PropagatedStar, r = SKY_RADIUS) => new Vector3(...horizontalToDirection(s.azDeg,s.altDeg,r));
const refSet = new Set<number>(REFERENCE_HIPS);
const CONSTELLATION_PATHS = [
  ['Dubhe','Merak','Phecda','Megrez','Alioth','Mizar','Alkaid'],
  ['Dubhe','Megrez'], ['Vega','Deneb','Altair','Vega'],
  ['Deneb','Sadr','Albireo'], ['Gienah','Sadr','Delta Cygni'],
  ['Caph','Schedar','Gamma Cassiopeiae','Ruchbah','Segin'],
  ['Betelgeuse','Bellatrix','Mintaka','Alnilam','Alnitak','Saiph','Rigel','Mintaka'],
  ['Betelgeuse','Alnitak'],['Antares','Dschubba','Acrab'],
  ['Antares','Shaula','Lesath'],['Arcturus','Izar','Nekkar','Seginus','Arcturus'],
] as const;
function lineArc(a: Vector3,b: Vector3,out:number[],steps=24):void {
  const u=a.clone().normalize(),v=b.clone().normalize();
  const omega=Math.acos(Math.max(-1,Math.min(1,u.dot(v)))); const sin=Math.sin(omega);
  if (sin<1e-7) return;
  let prev=u.clone().multiplyScalar(SKY_RADIUS-1);
  for(let k=1;k<=steps;k++){
    const t=k/steps;
    const p=u.clone().multiplyScalar(Math.sin((1-t)*omega)/sin).addScaledVector(v,Math.sin(t*omega)/sin).multiplyScalar(SKY_RADIUS-1);
    // Keep geometric-horizon clipping. A below-horizon segment never appears above the surface.
    if(prev.y>=0&&p.y>=0) out.push(prev.x,prev.y,prev.z,p.x,p.y,p.z);
    prev=p;
  }
}
function makeLines(vertices:number[],color:number,opacity:number){
  const geo=new BufferGeometry();geo.setAttribute('position',new BufferAttribute(new Float32Array(vertices),3));
  return new LineSegments(geo,new LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));
}
export class M1SkySystem extends createSystem({}) {
  public stars: PropagatedStar[] = [];
  public mode: SkyEpochMode = 'historical';
  public selectedId: number | null = null;
  public showGrid = false;
  public showConstellations = false;
  private epoch: Epoch = HISTORICAL_EPOCH;
  private modern: Epoch = todayEpoch();
  private catalog: CatalogStar[] = [];
  private full = new Map<number,PropagatedStar>();
  private infoCache = new Map<number,string>();
  private pickMeshes = new Map<number,Mesh>();
  private root = new Group();
  private center = new Vector3();
  private starPoints: Points | null = null;
  private grid: LineSegments | null = null;
  private constellations: LineSegments | null = null;
  private comparisonRoot = new Group();
  private pickGeo = new SphereGeometry(.68,8,8);
  private pickMat = new MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  public override init(): void {
    this.root.name='heritage-camera-centered-sky';
    this.world.createTransformEntity(this.root);
    this.root.add(this.comparisonRoot);
    void this.load().catch((e:unknown)=>{
      console.error('HYG catalog load failed',e);
    });
  }
  private async load():Promise<void>{
    const res=await fetch(`${import.meta.env.BASE_URL}data/m1_bright_stars.json`);
    if(!res.ok) throw new Error(`HYG ${res.status}`);
    const data=(await res.json()) as CatalogFile;
    // The HYG Sol placeholder is NOT a valid solar ephemeris. Exclude it.
    this.catalog=data.stars.filter(s=>s.id!==0&&s.proper!=='Sol');
    for(const s of this.catalog){
      if(s.proper===null&&s.mag>1.5&&!refSet.has(s.hip??-1))continue;
      const m=new Mesh(this.pickGeo,this.pickMat);m.name=`heritage-star-${s.id}`;
      m.userData.starId=s.id;m.userData.starLabel=label(s);
      const ent=this.world.createTransformEntity(m);
      ent.addComponent(RayInteractable);
      // Keep entity transform parent stable. Position directly in world coordinates in update().
      this.pickMeshes.set(s.id,m);
    }
    this.rebuild();
  }
  public get ready():boolean{return this.catalog.length>0;}
  public get epochLabel():string{
    return this.mode==='compare'||this.mode==='seasonal'||this.mode==='sidereal'
      ? `1437 / ${this.modern.label}` : this.epoch.label;
  }
  public setMode(mode:SkyEpochMode):void{
    this.mode=mode;
    this.modern=mode==='seasonal'?seasonalEpoch():mode==='sidereal'?sameSiderealEpoch():todayEpoch();
    this.epoch=mode==='today'?this.modern:HISTORICAL_EPOCH;
    if(this.ready)this.rebuild();
  }
  public setSelected(id:number):void{
    this.selectedId=id;this.updateComparison();
  }
  public selectedStar():PropagatedStar|null{
    if(this.selectedId===null)return null;
    return this.full.get(this.selectedId)??null;
  }
  public selectionInfo(id:number):string{
    const cached=this.infoCache.get(id);if(cached!==undefined)return cached;
    const s=this.catalog.find(c=>c.id===id);if(!s)return '';
    const c=compareStar(s,this.modern),h=c.historical,m=c.modern;
    const line=(p:PropagatedStar)=>`Az ${p.azDeg.toFixed(2)} / Yuks ${p.altDeg.toFixed(2)}${p.altDeg<0?' (ufuk alti)':''}`;
    const info=this.mode==='historical'?`1437: ${line(h)} | kadir ${s.mag.toFixed(2)} | HYG`:
      this.mode==='today'?`Bugun: ${line(m)} | kadir ${s.mag.toFixed(2)} | HYG`:
      `1437: ${line(h)}
Gunumuz: ${line(m)}
Acisal fark ${c.separationDeg.toFixed(3)} derece | olcum hatasi degildir.`;
    this.infoCache.set(id,info);return info;
  }
  private rebuild():void{
    this.infoCache.clear();
    this.full=new Map(this.catalog.map(s=>[s.id,propagateAtEpoch(s,this.epoch)]));
    this.stars=[...this.full.values()].filter(s=>s.altDeg>=0);
    const geo=new BufferGeometry(),n=this.stars.length;
    const pos=new Float32Array(n*3),rgb=new Float32Array(n*3),size=new Float32Array(n);
    this.stars.forEach((s,i)=>{
      pos.set(direction(s).toArray(),i*3);rgb.set(bvToRgb(s.catalog.colorIndexBV),i*3);
      size[i]=Math.max(1.1,Math.min(5.3,4.0-s.catalog.mag*.46));
    });
    geo.setAttribute('position',new BufferAttribute(pos,3));geo.setAttribute('color',new BufferAttribute(rgb,3));geo.setAttribute('size',new BufferAttribute(size,1));
    if(this.starPoints){this.root.remove(this.starPoints);this.starPoints.geometry.dispose();(this.starPoints.material as ShaderMaterial).dispose();}
    this.starPoints=new Points(geo,new ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false}));
    this.starPoints.frustumCulled=false;this.root.add(this.starPoints);
    this.buildGrid();this.buildConstellations();this.updateComparison();
  }
  private buildGrid():void{
    if(this.grid){this.root.remove(this.grid);this.grid.geometry.dispose();(this.grid.material as LineBasicMaterial).dispose();}
    const out:number[]=[];
    for(const alt of [0,15,30,45,60,75])for(let az=0;az<360;az+=3)out.push(...horizontalToDirection(az,alt,SKY_RADIUS-2),...horizontalToDirection(az+3,alt,SKY_RADIUS-2));
    for(let az=0;az<360;az+=30)for(let alt=0;alt<90;alt+=3)out.push(...horizontalToDirection(az,alt,SKY_RADIUS-2),...horizontalToDirection(az,alt+3,SKY_RADIUS-2));
    this.grid=makeLines(out,0x7894a4,.28);this.grid.visible=this.showGrid;this.root.add(this.grid);
  }
  private buildConstellations():void{
    if(this.constellations){this.root.remove(this.constellations);this.constellations.geometry.dispose();(this.constellations.material as LineBasicMaterial).dispose();}
    const named=new Map(this.stars.filter(s=>s.catalog.proper!==null).map(s=>[s.catalog.proper as string,s]));
    const out:number[]=[];
    for(const path of CONSTELLATION_PATHS)for(let i=0;i+1<path.length;i++){
      const a=named.get(path[i]??''),b=named.get(path[i+1]??'');if(a&&b)lineArc(direction(a),direction(b),out);
    }
    this.constellations=makeLines(out,0x72a9b6,.45);this.constellations.visible=this.showConstellations;this.root.add(this.constellations);
  }
  private updateComparison():void{
    this.comparisonRoot.traverse((o)=>{
      if(!(o instanceof LineSegments))return;
      (o.geometry as BufferGeometry).dispose();
      const mat=o.material as LineBasicMaterial | LineBasicMaterial[];
      if(!Array.isArray(mat))mat.dispose();
    });
    this.comparisonRoot.clear();
    if(!['compare','seasonal','sidereal'].includes(this.mode))return;
    const refs=this.catalog.filter(s=>refSet.has(s.hip??-1)||s.id===this.selectedId);
    const old:number[]=[],modern:number[]=[],connect:number[]=[];
    const ring=(p:PropagatedStar,out:number[])=>{
      if(p.altDeg<0)return;
      const u=direction(p).normalize();let a=new Vector3(0,1,0).cross(u);if(a.lengthSq()<1e-6)a=new Vector3(1,0,0).cross(u);a.normalize();const b=u.clone().cross(a).normalize();
      const rad=.004*SKY_RADIUS;const c=u.clone().multiplyScalar(SKY_RADIUS-3);
      for(let i=0;i<18;i++){const a0=i*Math.PI*2/18,a1=(i+1)*Math.PI*2/18;
        const point=(t:number)=>c.clone().addScaledVector(a,rad*Math.cos(t)).addScaledVector(b,rad*Math.sin(t));
        const x=point(a0),y=point(a1);out.push(x.x,x.y,x.z,y.x,y.y,y.z);}
    };
    for(const s of refs){const c=compareStar(s,this.modern);ring(c.historical,old);ring(c.modern,modern);
      if(s.id===this.selectedId&&c.historicalAboveHorizon&&c.modernAboveHorizon)lineArc(direction(c.historical),direction(c.modern),connect,48);}
    this.comparisonRoot.add(makeLines(old,0xf2c26b,.95),makeLines(modern,0x6ad8ff,.95),makeLines(connect,0xefc987,.7));
  }
  public override update():void{
    this.world.camera.getWorldPosition(this.center);this.root.position.copy(this.center);
    if(this.grid)this.grid.visible=this.showGrid;if(this.constellations)this.constellations.visible=this.showConstellations;
    for(const [id,m] of this.pickMeshes){
      const s=this.full.get(id);
      if(!s||s.altDeg<0){m.visible=false;m.position.set(0,-10000,0);continue;}
      m.visible=true;m.position.copy(direction(s,PICK_RADIUS).add(this.center));
    }
  }
  public override destroy():void{
    this.root.traverse((o)=>{
      if(!(o instanceof Points||o instanceof LineSegments))return;
      (o.geometry as BufferGeometry).dispose();
      const mat=o.material as LineBasicMaterial | ShaderMaterial | Array<LineBasicMaterial | ShaderMaterial>;
      if(!Array.isArray(mat))mat.dispose();
    });
    this.root.removeFromParent();
    for(const m of this.pickMeshes.values())m.visible=false;
    this.pickGeo.dispose();this.pickMat.dispose();this.pickMeshes.clear();
  }
}
export function findNearestStar(stars:PropagatedStar[],azDeg:number,altDeg:number):PropagatedStar|null{
  const target=new Vector3(...horizontalToDirection(azDeg,altDeg,1));let best:PropagatedStar|null=null;let bestDot=Math.cos(2.4*Math.PI/180);
  for(const s of stars){const d=target.dot(new Vector3(...horizontalToDirection(s.azDeg,s.altDeg,1)));if(d>bestDot){bestDot=d;best=s;}}
  return best;
}
export const SKY_CLEAR=new Color(0x091321);

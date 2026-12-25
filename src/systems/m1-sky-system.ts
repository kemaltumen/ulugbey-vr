import {
  AssetManager,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  Points,
  RayInteractable,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  createSystem,
  type Texture,
} from '@iwsdk/core';
import { bvToRgb, equatorialToHorizontal, horizontalToDirection, precessJ2000, type CatalogStar, type PropagatedStar } from '../science/m1-sky.js';
import { azimuthDeltaDeg, compareStar, HISTORICAL_EPOCH, propagateAtEpoch, REFERENCE_HIPS, sameSiderealEpoch, seasonalEpoch, todayEpoch, type Epoch, type SkyEpochMode } from '../science/epoch-comparison.js';
import { solarSystemDirections } from '../science/ephemeris.js';
import { epochWithHourOffset, interpolateHistoricalToToday } from '../science/sky-clock.js';
import { raDecFromNasaCelestialUv } from '../science/milky-way.js';
import {
  CARDINAL_MARKS,
  eclipticGridPoints,
  equatorialGridPoints,
  horizonPoints,
  lstDeg,
  meridianPoints,
} from '../science/sky-frames.js';
import { historicalCataloguePosition, loadZij, type ZijRow } from '../science/zij-comparison.js';
import { FEATURED_STARS } from '../science/featured-stars.js';
import { M1_OBSERVATION } from '../science/m1-observation.js';
import { PICK_RADIUS, SKY_RADIUS } from './heritage-layout.js';

interface CatalogFile { stars: CatalogStar[] }
const VERT = `attribute float size; attribute vec3 color; varying vec3 vColor;
void main(){vColor=color;gl_PointSize=size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const FRAG = `varying vec3 vColor;
void main(){float d=length(gl_PointCoord-vec2(.5));if(d>.5)discard;float a=1.-smoothstep(.10,.50,d);gl_FragColor=vec4(vColor,a);}`;
const FRAG_DIAMOND = `varying vec3 vColor;
void main(){vec2 p=abs(gl_PointCoord-vec2(.5));if(p.x+p.y>.5)discard;gl_FragColor=vec4(vColor,1.);}`;
const FRAG_CROSS = `varying vec3 vColor;
void main(){vec2 p=abs(gl_PointCoord-vec2(.5));if(min(p.x,p.y)>.12||length(p)>.5)discard;gl_FragColor=vec4(vColor,1.);}`;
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
  public showHistoricalSky = true;
  public showModernSky = false;
  public showZijSky = false;
  public showStarNames = true;
  public showAtmosphere = true;
  public showMilkyWay = true;
  public lightPollution = 0.15;
  public magnifyDifferences = false;
  public hourOffset = 0;
  public precessionT = 0;
  private epoch: Epoch = HISTORICAL_EPOCH;
  private modern: Epoch = todayEpoch();
  private zij: ZijRow[] = [];
  private readonly nightColor = new Color(0x091321);
  private readonly hazeColor = new Color(0x1a2740);
  private readonly skyScratch = new Color();
  private catalog: CatalogStar[] = [];
  private full = new Map<number,PropagatedStar>();
  private infoCache = new Map<number,string>();
  private pickMeshes = new Map<number,Mesh>();
  private root = new Group();
  private center = new Vector3();
  private starPoints: Points | null = null;
  private modernPoints: Points | null = null;
  private milkyWay: Mesh | null = null;
  private milkyTexture: Texture | null = null;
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
    void this.loadMilkyWay();
    void loadZij()
      .then((rows) => {
        this.zij = rows;
        this.rebuild();
      })
      .catch(() => {
        this.zij = [];
      });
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
    this.showHistoricalSky = mode!=='today';
    this.showModernSky = mode==='today' || mode==='compare' || mode==='seasonal' || mode==='sidereal';
    if(this.ready)this.rebuild();
  }
  public setHourOffset(hours:number):void{
    this.hourOffset=hours;
    if(this.ready)this.rebuild();
  }
  public activeEpoch():Epoch{
    const base=this.precessionT>0&&this.precessionT<1
      ? interpolateHistoricalToToday(this.precessionT)
      : this.precessionT>=1
        ? todayEpoch()
        : this.epoch;
    return epochWithHourOffset(base, this.hourOffset);
  }
  public comparisonFrame():{historical:Epoch;modern:Epoch}{
    return {
      historical: epochWithHourOffset(HISTORICAL_EPOCH, this.hourOffset),
      modern: epochWithHourOffset(this.modern, this.hourOffset),
    };
  }
  public comparisonModeLabel():string{
    if(this.mode==='sidereal')return 'Aynı yıldız zamanı: modern dönem 1437 GMST ile hizalanır, 22:00 LMT değildir.';
    if(this.mode==='seasonal')return 'Aynı mevsim: 14 Temmuz Gregoryen, 22:00 LMT; LST birebir aynı olmak zorunda değildir.';
    if(this.mode==='compare')return 'Karşılaştırma: 1437 ve bugün aynı 22:00 LMT saati, saat kayması iki tarafa uygulanır.';
    if(this.mode==='today')return 'Bugün: Semerkant yerel ortalama güneş saati 22:00, tarayıcı saat diliminden bağımsız.';
    return '1437: Jülyen 5 Temmuz 22:00 LMT.';
  }
  public refreshLayers():void{
    if(this.ready)this.rebuild();
  }
  public catalogStars():CatalogStar[]{
    return this.catalog;
  }
  public zijRows():ZijRow[]{
    return this.zij;
  }
  public propagated(id:number):PropagatedStar|null{
    return this.full.get(id)??null;
  }
  public findByName(query:string):CatalogStar|undefined{
    const q=query.trim().toLowerCase();
    if(q.length===0)return undefined;
    return this.catalog.find(s => (s.proper??'').toLowerCase()===q || (s.bayer??'').toLowerCase()===q || String(s.hip)===q)
      ?? this.catalog.find(s => (s.proper??'').toLowerCase().includes(q) || (s.bayer??'').toLowerCase().includes(q));
  }
  public setPrecessionT(t:number):void{
    this.precessionT=Math.min(1,Math.max(0,t));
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
    const frame=this.comparisonFrame();
    const c=compareStar(s,frame.modern,frame.historical),h=c.historical,m=c.modern;
    const line=(p:PropagatedStar)=>`Az ${p.azDeg.toFixed(2)} / Yüks ${p.altDeg.toFixed(2)}${p.altDeg<0?' (ufuk altı)':''}`;
    const sepMin=(c.separationDeg*60).toFixed(1);
    const dAz=azimuthDeltaDeg(h.azDeg,m.azDeg);
    const featured=FEATURED_STARS.find(item=>item.hip===s.hip);
    const zij=s.hip==null?undefined:this.zij.find(row=>row.hip===s.hip);
    const names=`${s.proper??'adsız'} | ${s.bayer??'Bayer yok'}${featured?` | ${featured.constellationTr}`:''}`;
    const zijLine=zij==null
      ? 'Zîc: bu HIP için doğrulanmış satır yok.'
      : `Zîc U${zij.u} | HIP ${zij.hip??'yok'} | kimlik ${zij.identityFlag??'yok'} | kopya ${zij.copied?'evet':'hayır'} | ekliptik ${zij.longitudeDeg.toFixed(3)} / ${zij.latitudeDeg.toFixed(3)} | yayınlanan uzaklık ${zij.publishedDistanceArcmin??'yok'} yay-dakika | ölçüm artığı, dönem farkından ayrıdır.`;
    const polar1437 = (90 - h.decDegDate).toFixed(2);
    const polarNow = (90 - m.decDegDate).toFixed(2);
    const horizon = h.altDeg < 0 || m.altDeg < 0
      ? 'Seçili dönemde ufuk altıysa sahte konum gösterilmez; zamanı değiştirin.'
      : 'Seçili dönemde ufuk üstünde.';
    const precessionNote=this.precessionT>0&&this.precessionT<1
      ? 'Presesyon kaydırıcısı gösterim interpolasyonudur; fiziksel bir gözlem gecesi değildir.'
      : 'Presesyon ve özdevinim kutup uzaklığını değiştirir; ufuk az/alt ile karıştırılmaz.';
    const info=`${names}
Kadir ${s.mag.toFixed(2)} | B-V ${s.colorIndexBV??'yok'} | HYG 4.4
${this.comparisonModeLabel()}
Saat kayması ${this.hourOffset.toFixed(2)} sa | 1437 JD ${frame.historical.jdUt.toFixed(5)} | modern JD ${frame.modern.jdUt.toFixed(5)}
1437 hesap: ${h.altDeg<0?'ufuk altı, sahte konum yok':line(h)} | kutup uzaklığı ${polar1437} derece
Günümüz hesap: ${m.altDeg<0?'ufuk altı, sahte konum yok':line(m)} | kutup uzaklığı ${polarNow} derece
Dönem farkı ${c.separationDeg.toFixed(3)} derece / ${sepMin} yay-dakika | azimut farkı ${dAz.toFixed(3)} derece / ${(dAz*60).toFixed(1)} yay-dakika. Bu ölçüm hatası değildir.
${horizon}
${precessionNote}
Ay ve gezegenler yaklaşık efemeristir; geometrik ufuk, atmosfer kırılması yok.
${zijLine}${featured?` ${featured.historicalNote}`:''}`;
    this.infoCache.set(id,info);return info;
  }
  private rebuild():void{
    this.infoCache.clear();
    const epoch=this.activeEpoch();
    this.full=new Map(this.catalog.map(s=>[s.id,propagateAtEpoch(s,epoch)]));
    this.stars=[...this.full.values()].filter(s=>s.altDeg>=0);
    const geo=new BufferGeometry(),n=this.stars.length;
    const pos=new Float32Array(n*3),rgb=new Float32Array(n*3),size=new Float32Array(n);
    this.stars.forEach((s,i)=>{
      pos.set(direction(s).toArray(),i*3);rgb.set(bvToRgb(s.catalog.colorIndexBV),i*3);
      size[i]=Math.max(1.1,Math.min(5.3,4.0-s.catalog.mag*.46));
    });
    geo.setAttribute('position',new BufferAttribute(pos,3));geo.setAttribute('color',new BufferAttribute(rgb,3));geo.setAttribute('size',new BufferAttribute(size,1));
    this.clearOverlay();
    if(this.starPoints){this.root.remove(this.starPoints);this.starPoints.geometry.dispose();(this.starPoints.material as ShaderMaterial).dispose();}
    this.starPoints=new Points(geo,new ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false}));
    this.starPoints.frustumCulled=false;this.root.add(this.starPoints);
    this.starPoints.visible=this.showHistoricalSky && this.mode!=='today';
    this.buildModernLayer();
    this.buildMilkyWay();
    this.buildGrid();this.buildConstellations();this.updateComparison();this.buildBodies();this.buildZijLayer();this.buildNames();
  }
  private makeStarPoints(stars:PropagatedStar[], tint?:[number,number,number]):Points{
    const n=stars.length;
    const pos=new Float32Array(n*3),rgb=new Float32Array(n*3),size=new Float32Array(n);
    stars.forEach((s,i)=>{
      pos.set(direction(s).toArray(),i*3);
      const color=tint??bvToRgb(s.catalog.colorIndexBV);
      rgb.set(color,i*3);
      size[i]=Math.max(1.1,Math.min(5.3,4.0-s.catalog.mag*.46));
    });
    const geo=new BufferGeometry();
    geo.setAttribute('position',new BufferAttribute(pos,3));
    geo.setAttribute('color',new BufferAttribute(rgb,3));
    geo.setAttribute('size',new BufferAttribute(size,1));
    const fragment = tint == null ? FRAG : FRAG_CROSS;
    const points=new Points(geo,new ShaderMaterial({vertexShader:VERT,fragmentShader:fragment,transparent:true,depthWrite:false}));
    points.frustumCulled=false;
    return points;
  }
  private buildModernLayer():void{
    if(this.modernPoints){this.root.remove(this.modernPoints);this.modernPoints.geometry.dispose();(this.modernPoints.material as ShaderMaterial).dispose();this.modernPoints=null;}
    if(!this.showModernSky && this.mode!=='today')return;
    const epoch=epochWithHourOffset(this.modern,this.hourOffset);
    const stars=this.catalog.map(s=>propagateAtEpoch(s,epoch)).filter(s=>s.altDeg>=0);
    this.modernPoints=this.makeStarPoints(stars, this.mode==='today'?undefined:[0.45,0.82,1]);
    this.modernPoints.name='heritage-modern-layer';
    this.root.add(this.modernPoints);
  }
  private async loadMilkyWay():Promise<void>{
    try{
      this.milkyTexture=await AssetManager.loadTextureById('nasa-milky-way');
      this.milkyTexture.colorSpace=SRGBColorSpace;
      this.buildMilkyWay();
    }catch(error){
      console.error('Milky Way texture load failed',error);
    }
  }
  private buildMilkyWay():void{
    if(this.milkyWay){
      this.root.remove(this.milkyWay);
      this.milkyWay.geometry.dispose();
      (this.milkyWay.material as ShaderMaterial).dispose();
      this.milkyWay=null;
    }
    if(!this.showMilkyWay||this.milkyTexture==null)return;
    const geo=new SphereGeometry(SKY_RADIUS-24,64,32);
    const uv=geo.getAttribute('uv');
    const pos=geo.getAttribute('position');
    const epoch=this.activeEpoch();
    const lst=(lstDeg(epoch.jdUt)+360)%360;
    const centuries=(epoch.jdUt-2451545)/36525;
    for(let i=0;i<pos.count;i+=1){
      const mapped=raDecFromNasaCelestialUv(uv.getX(i),uv.getY(i));
      const ofDate=precessJ2000(mapped.raDeg,mapped.decDeg,centuries);
      const horiz=equatorialToHorizontal(ofDate.raDeg,ofDate.decDeg,lst,M1_OBSERVATION.latitudeDeg);
      const dir=horizontalToDirection(horiz.azDeg,horiz.altDeg,SKY_RADIUS-24);
      pos.setXYZ(i,dir[0],dir[1],dir[2]);
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
    // A single opaque sky backdrop. Ordinary opaque architecture and transparent
    // foreground UI/instruments are drawn over it, never behind an additive overlay.
    // Sphere positions were already transformed to local horizontal coordinates.
    const mat=new ShaderMaterial({
      uniforms:{
        milkyMap:{value:this.milkyTexture},
        skyBase:{value:this.nightColor.clone()},
        skyStrength:{value:0.075},
      },
      vertexShader:`
        varying vec2 vSkyUv;
        varying vec3 vSkyDirection;
        void main(){
          vSkyUv=uv;
          vSkyDirection=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }`,
      fragmentShader:`
        uniform sampler2D milkyMap;
        uniform vec3 skyBase;
        uniform float skyStrength;
        varying vec2 vSkyUv;
        varying vec3 vSkyDirection;
        void main(){
          float sinAlt=normalize(vSkyDirection).y;
          // Stylized horizon extinction; not a physical atmospheric model.
          float horizonFade=smoothstep(0.0,0.20791169,sinAlt);
          vec3 milky=texture2D(milkyMap,vSkyUv).rgb;
          vec3 sky=skyBase + milky*skyStrength*horizonFade;
          gl_FragColor=vec4(sky,1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      side:DoubleSide,
      depthWrite:false,
      depthTest:true,
      transparent:false,
      toneMapped:false,
    });
    this.milkyWay=new Mesh(geo,mat);
    this.milkyWay.name='heritage-milky-way';
    this.milkyWay.frustumCulled=false;
    this.milkyWay.renderOrder=-1000;
    this.root.add(this.milkyWay);
  }
  private overlay: Group = new Group();
  private ensureOverlay(): void {
    if (this.overlay.parent == null) {
      this.overlay.name = 'heritage-sky-overlays';
      this.root.add(this.overlay);
    }
  }
  private clearOverlay(): void {
    this.ensureOverlay();
    this.overlay.traverse((o) => {
      if (o instanceof Sprite) {
        const spriteMat = o.material;
        spriteMat.map?.dispose();
        spriteMat.dispose();
        return;
      }
      if (!(o instanceof Points || o instanceof LineSegments || o instanceof Mesh)) return;
      if (o instanceof Mesh && o.geometry === this.pickGeo) {
        const markerMat = o.material as MeshBasicMaterial;
        markerMat.dispose();
        return;
      }
      const geometry = o.geometry as BufferGeometry;
      geometry.dispose();
      const mat = o.material as LineBasicMaterial | ShaderMaterial | MeshBasicMaterial | Array<LineBasicMaterial | ShaderMaterial | MeshBasicMaterial>;
      if (!Array.isArray(mat)) mat.dispose();
    });
    this.overlay.clear();
  }
  private buildBodies(): void {
    this.ensureOverlay();
    const epoch = this.activeEpoch();
    const bodies = solarSystemDirections(epoch.jdUt);
    const pos: number[] = [];
    const rgb: number[] = [];
    const size: number[] = [];
    for (const body of bodies) {
      const horiz = equatorialToHorizontal(body.raDeg, body.decDeg, lstDeg(epoch.jdUt), M1_OBSERVATION.latitudeDeg);
      if (horiz.altDeg < 0) continue;
      pos.push(...horizontalToDirection(horiz.azDeg, horiz.altDeg, SKY_RADIUS - 4));
      if (body.name === 'Ay') rgb.push(0.92, 0.9, 0.82);
      else if (body.name === 'Gunes') rgb.push(1, 0.86, 0.45);
      else rgb.push(0.85, 0.78, 0.62);
      size.push(body.name === 'Ay' ? 9 : body.name === 'Gunes' ? 11 : 5);
      if (body.name === 'Ay') {
        this.addMoonPhaseSprite(horiz.azDeg, horiz.altDeg, body.illuminatedFraction ?? 0.5);
      }
    }
    if (pos.length === 0) return;
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('color', new BufferAttribute(new Float32Array(rgb), 3));
    geo.setAttribute('size', new BufferAttribute(new Float32Array(size), 1));
    const points = new Points(geo, new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false }));
    points.frustumCulled = false;
    points.name = 'heritage-ephemeris-bodies';
    this.overlay.add(points);
  }
  private buildZijLayer(): void {
    if (!this.showZijSky || this.zij.length === 0) return;
    const pos: number[] = [];
    for (const row of this.zij) {
      if (row.hip == null) continue;
      const star = this.catalog.find((item) => item.hip === row.hip);
      if (star == null) continue;
      const placed = historicalCataloguePosition(row, star, this.comparisonFrame().historical);
      if (placed.altDeg < 0) continue;
      pos.push(...horizontalToDirection(placed.azDeg, placed.altDeg, SKY_RADIUS - 6));
    }
    if (pos.length === 0) return;
    const n = pos.length / 3;
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    const gold = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      gold[i * 3] = 0.851;
      gold[i * 3 + 1] = 0.667;
      gold[i * 3 + 2] = 0.290;
    }
    geo.setAttribute('color', new BufferAttribute(gold, 3));
    geo.setAttribute('size', new BufferAttribute(new Float32Array(n).fill(4.2), 1));
    const points = new Points(geo, new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_DIAMOND, transparent: true, depthWrite: false }));
    points.frustumCulled = false;
    points.name = 'heritage-zij-layer';
    this.overlay.add(points);
  }
  private buildNames(): void {
    if (!this.showStarNames) return;
    for (const featured of FEATURED_STARS) {
      const star = this.stars.find((item) => item.catalog.hip === featured.hip);
      if (star == null) continue;
      const marker = new Mesh(this.pickGeo, new MeshBasicMaterial({ color: 0xf3c889, transparent: true, opacity: 0.35, depthWrite: false }));
      marker.position.copy(direction(star, SKY_RADIUS - 8));
      marker.scale.setScalar(1.6);
      marker.name = `label-${featured.name}`;
      this.overlay.add(marker);
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx != null) {
        ctx.fillStyle = '#091321cc';
        ctx.fillRect(0, 0, 256, 64);
        ctx.fillStyle = '#f3c889';
        ctx.font = '28px Georgia, serif';
        ctx.fillText(featured.name, 12, 40);
        const sprite = new Sprite(new SpriteMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }));
        sprite.position.copy(direction(star, SKY_RADIUS - 12));
        sprite.scale.set(18, 4.5, 1);
        sprite.name = `name-${featured.name}`;
        this.overlay.add(sprite);
      }
    }
  }
  private buildGrid():void{
    if(this.grid){this.root.remove(this.grid);this.grid.geometry.dispose();(this.grid.material as LineBasicMaterial).dispose();}
    const out:number[]=[];
    for(const alt of [0,15,30,45,60,75])for(let az=0;az<360;az+=3)out.push(...horizontalToDirection(az,alt,SKY_RADIUS-2),...horizontalToDirection(az+3,alt,SKY_RADIUS-2));
    for(let az=0;az<360;az+=30)for(let alt=0;alt<90;alt+=3)out.push(...horizontalToDirection(az,alt,SKY_RADIUS-2),...horizontalToDirection(az,alt+3,SKY_RADIUS-2));
    const epoch=this.activeEpoch();
    out.push(...horizonPoints(SKY_RADIUS-2), ...meridianPoints(SKY_RADIUS-2), ...equatorialGridPoints(epoch.jdUt, SKY_RADIUS-2), ...eclipticGridPoints(epoch.jdUt, SKY_RADIUS-2));
    for (const mark of CARDINAL_MARKS) {
      out.push(...horizontalToDirection(mark.azDeg, 0, SKY_RADIUS-2), ...horizontalToDirection(mark.azDeg, 8, SKY_RADIUS-2));
    }
    this.grid=makeLines(out,0x7894a4,.28);this.grid.visible=this.showGrid;this.root.add(this.grid);
    if (this.showGrid) {
      this.addSkyLabel('Kuzey kutup', equatorialToHorizontal(0, 90, lstDeg(epoch.jdUt), M1_OBSERVATION.latitudeDeg));
      this.addSkyLabel('Guney kutup', equatorialToHorizontal(0, -90, lstDeg(epoch.jdUt), M1_OBSERVATION.latitudeDeg));
      for (const mark of CARDINAL_MARKS) {
        this.addSkyLabel(mark.label, { azDeg: mark.azDeg, altDeg: 6 });
      }
    }
  }
  private addSkyLabel(text: string, horiz: { azDeg: number; altDeg: number }): void {
    if (horiz.altDeg < 0) return;
    this.ensureOverlay();
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx == null) return;
    ctx.fillStyle = '#091321cc';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#f3c889';
    ctx.font = '26px Georgia, serif';
    ctx.fillText(text, 12, 40);
    const sprite = new Sprite(new SpriteMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }));
    sprite.position.set(...horizontalToDirection(horiz.azDeg, horiz.altDeg, SKY_RADIUS - 14));
    sprite.scale.set(22, 5.5, 1);
    sprite.name = `sky-label-${text}`;
    this.overlay.add(sprite);
  }
  private addMoonPhaseSprite(azDeg: number, altDeg: number, illuminated: number): void {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx == null) return;
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = '#d9d3c2';
    ctx.beginPath();
    ctx.arc(32, 32, 22, 0, Math.PI * 2);
    ctx.fill();
    const dark = Math.max(0, Math.min(1, 1 - illuminated));
    ctx.fillStyle = '#091321';
    ctx.beginPath();
    ctx.ellipse(32 + (illuminated - 0.5) * 18, 32, 22 * dark, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    const sprite = new Sprite(new SpriteMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }));
    sprite.position.set(...horizontalToDirection(azDeg, altDeg, SKY_RADIUS - 10));
    sprite.scale.set(8, 8, 1);
    sprite.name = 'heritage-moon-phase';
    this.overlay.add(sprite);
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
    if(!this.showModernSky && !['compare','seasonal','sidereal'].includes(this.mode))return;
    const refs=this.catalog.filter(s=>refSet.has(s.hip??-1)||s.id===this.selectedId);
    const old:number[]=[],modern:number[]=[],connect:number[]=[];
    const ring=(p:PropagatedStar,out:number[])=>{
      if(p.altDeg<0)return;
      const u=direction(p).normalize();let a=new Vector3(0,1,0).cross(u);if(a.lengthSq()<1e-6)a=new Vector3(1,0,0).cross(u);a.normalize();const b=u.clone().cross(a).normalize();
      const rad=(this.magnifyDifferences?0.02:0.004)*SKY_RADIUS;const c=u.clone().multiplyScalar(SKY_RADIUS-3);
      for(let i=0;i<18;i++){const a0=i*Math.PI*2/18,a1=(i+1)*Math.PI*2/18;
        const point=(t:number)=>c.clone().addScaledVector(a,rad*Math.cos(t)).addScaledVector(b,rad*Math.sin(t));
        const x=point(a0),y=point(a1);out.push(x.x,x.y,x.z,y.x,y.y,y.z);}
    };
    const frame=this.comparisonFrame();
    for(const s of refs){const c=compareStar(s,frame.modern,frame.historical);ring(c.historical,old);ring(c.modern,modern);
      if(s.id===this.selectedId&&c.historicalAboveHorizon&&c.modernAboveHorizon)lineArc(direction(c.historical),direction(c.modern),connect,48);}
    this.comparisonRoot.add(makeLines(old,0xf2c26b,.95),makeLines(modern,0x6ad8ff,.95),makeLines(connect,0xefc987,.7));
  }
  public override update():void{
    this.world.camera.getWorldPosition(this.center);this.root.position.copy(this.center);
    if(this.grid)this.grid.visible=this.showGrid;if(this.constellations)this.constellations.visible=this.showConstellations;
    if(this.starPoints)this.starPoints.visible=this.showHistoricalSky && this.mode!=='today';
    if(this.modernPoints)this.modernPoints.visible=this.showModernSky || this.mode==='today';
    if(this.milkyWay)this.milkyWay.visible=this.showMilkyWay;
    if(this.showAtmosphere){
      const lift = Math.min(0.35, Math.max(0, this.lightPollution));
      this.world.scene.background = this.skyScratch.copy(this.nightColor).lerp(this.hazeColor, lift);
    } else {
      this.world.scene.background = this.nightColor;
    }
    if(this.milkyWay){
      const skyMat=this.milkyWay.material as ShaderMaterial;
      const base=this.world.scene.background;
      const skyBase=skyMat.uniforms['skyBase'];
      if(base instanceof Color&&skyBase){(skyBase.value as Color).copy(base);}
      // Optional artificial light lift suppresses the faint galactic background.
      const pollution=this.showAtmosphere?Math.max(0,Math.min(1,this.lightPollution)):0;
      const skyStrength=skyMat.uniforms['skyStrength'];
      if(skyStrength)skyStrength.value=0.075*(1-0.75*pollution);
    }
    for(const [id,m] of this.pickMeshes){
      const s=this.full.get(id);
      if(!s||s.altDeg<0){m.visible=false;m.position.set(0,-10000,0);continue;}
      m.visible=true;m.position.copy(direction(s,PICK_RADIUS).add(this.center));
    }
  }
  public override destroy():void{
    if(this.milkyWay){
      this.root.remove(this.milkyWay);
      this.milkyWay.geometry.dispose();
      (this.milkyWay.material as ShaderMaterial).dispose();
      this.milkyWay=null;
    }
    this.root.traverse((o)=>{
      if(!(o instanceof Points||o instanceof LineSegments))return;
      (o.geometry as BufferGeometry).dispose();
      const mat=o.material as LineBasicMaterial | ShaderMaterial | Array<LineBasicMaterial | ShaderMaterial>;
      if(!Array.isArray(mat))mat.dispose();
    });
    this.root.removeFromParent();
    for(const m of this.pickMeshes.values())m.visible=false;
    this.pickGeo.dispose();this.pickMat.dispose();this.pickMeshes.clear();
    this.milkyTexture?.dispose();
  }
}
export function findNearestStar(stars:PropagatedStar[],azDeg:number,altDeg:number):PropagatedStar|null{
  const target=new Vector3(...horizontalToDirection(azDeg,altDeg,1));let best:PropagatedStar|null=null;let bestDot=Math.cos(2.4*Math.PI/180);
  for(const s of stars){const d=target.dot(new Vector3(...horizontalToDirection(s.azDeg,s.altDeg,1)));if(d>bestDot){bestDot=d;best=s;}}
  return best;
}
export const SKY_CLEAR=new Color(0x091321);

/** Pure helpers — angles in degrees. Use the existing astronomical engine as authority. */
export type Direction = Readonly<{ azDeg: number; altDeg: number }>;
export type Quantity = 'altitude' | 'angular-separation' | 'transit-altitude' | 'epoch-separation';
export type Comparison = 'measurement-vs-computed' | 'historical-catalog-vs-computed1437' | 'computed1437-vs-computedModern';
export type Frame = Readonly<{ calendar: 'julian' | 'gregorian'; jdUt: number; timeScale: string; latitudeDeg: number; longitudeDeg: number; refraction: string; coordinateSystem: string; alignment: string; catalogSource: string }>;
export type Measurement = Readonly<{ id: string; recordedUtc: string; quantity: Quantity; comparison: Comparison; starHip: number; secondStarHip: number | null; observedDeg: number; referenceDeg: number; resolutionDeg: number | null; frame: Frame; secondFrame: Frame | null; instrumentId: string; source: string; qualityFlag: string; note: string }>;
const DEG = Math.PI / 180;
function finite(x:number): number { if (!Number.isFinite(x)) throw new RangeError('Sonlu sayı gerekli'); return x; }
export function signedCircularDifferenceDeg(a: number,b:number):number {
  return ((finite(a)-finite(b)+180)%360+360)%360-180;
}
export function horizontalAngularSeparationDeg(a:Direction,b:Direction):number {
  function vector(p:Direction):readonly [number,number,number] {
    const alt=finite(p.altDeg)*DEG, az=finite(p.azDeg)*DEG;
    if (Math.abs(p.altDeg)>90) throw new RangeError('Yükseklik ±90° olmalı');
    return [Math.cos(alt)*Math.sin(az),Math.sin(alt),-Math.cos(alt)*Math.cos(az)];
  }
  const u=vector(a),v=vector(b);
  const x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];
  return Math.atan2(Math.hypot(x,y,z),u[0]*v[0]+u[1]*v[1]+u[2]*v[2])/DEG;
}
export function polarDistanceDeg(declinationDeg:number):number {
  if(Math.abs(finite(declinationDeg))>90) throw new RangeError('Dik açıklık ±90° olmalı');
  return 90-declinationDeg;
}
export function signedErrorDeg(m:Measurement):number {
  if(m.comparison==='computed1437-vs-computedModern') throw new Error('Çağ farkı ölçüm hatası değildir');
  return finite(m.observedDeg)-finite(m.referenceDeg);
}
export function summariseRepeated(values:readonly number[]) {
  if(values.length===0) return {n:0,mean:null,sampleSD:null,standardError:null};
  values.forEach(finite);
  const mean=values.reduce((a,b)=>a+b,0)/values.length;
  const sampleSD=values.length<2?null:Math.sqrt(values.reduce((a,b)=>a+(b-mean)**2,0)/(values.length-1));
  return {n:values.length,mean,sampleSD,standardError:sampleSD===null?null:sampleSD/Math.sqrt(values.length)};
}
function escapeCsv(v:unknown):string {
  let s = v==null?'':typeof v==='string'?v:typeof v==='object'?JSON.stringify(v):String(v);
  // Protect user-entered text from spreadsheet formula interpretation, but preserve numeric fields.
  if(typeof v==='string' && /^[\s]*[=+@-]/.test(s)) s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
}
export function measurementCsv(rows:readonly Measurement[]):string {
  const columns=['id','recordedUtc','quantity','comparison','starHip','secondStarHip','observedDeg','referenceDeg','differenceDeg','resolutionDeg','frame','secondFrame','instrumentId','source','qualityFlag','note'];
  const lines=rows.map(m=>[m.id,m.recordedUtc,m.quantity,m.comparison,m.starHip,m.secondStarHip,finite(m.observedDeg),finite(m.referenceDeg),finite(m.observedDeg)-finite(m.referenceDeg),m.resolutionDeg,m.frame,m.secondFrame,m.instrumentId,m.source,m.qualityFlag,m.note].map(escapeCsv).join(','));
  return '\uFEFF'+columns.join(',')+'\r\n'+lines.join('\r\n')+'\r\n';
}

import { HISTORICAL_EPOCH, horizontalSeparationDeg, propagateAtEpoch, type Epoch } from './epoch-comparison.js';
import { equatorialToHorizontal, gmstDeg, type CatalogStar, type PropagatedStar } from './m1-sky.js';
import { M1_OBSERVATION } from './m1-observation.js';
export interface ZijRow {
  u:number;hip:number|null;copied:boolean;longitudeDeg:number;latitudeDeg:number;
  identityFlag:number|null;publishedDistanceArcmin:number|null;
}
interface ZijCatalogue {source:string;count:number;rows:ZijRow[]}
const R=Math.PI/180;
export function historicalCataloguePosition(row:ZijRow,star:CatalogStar,epoch:Epoch=HISTORICAL_EPOCH):PropagatedStar {
  // Ecliptic equinox of the catalogue epoch to mean equatorial coordinates of date.
  // Horizontal placement then uses the selected 1437 clock, including hour offset.
  const t=(HISTORICAL_EPOCH.jdUt-2451545)/36525;
  const eps=(23.439291111-(46.815*t+.00059*t*t-.001813*t*t*t)/3600)*R;
  const l=row.longitudeDeg*R,b=row.latitudeDeg*R;
  const x=Math.cos(b)*Math.cos(l),y=Math.cos(b)*Math.sin(l)*Math.cos(eps)-Math.sin(b)*Math.sin(eps),z=Math.cos(b)*Math.sin(l)*Math.sin(eps)+Math.sin(b)*Math.cos(eps);
  const ra=(Math.atan2(y,x)/R+360)%360,dec=Math.asin(Math.max(-1,Math.min(1,z)))/R;
  const h=equatorialToHorizontal(ra,dec,(gmstDeg(epoch.jdUt)+M1_OBSERVATION.longitudeDeg)%360,M1_OBSERVATION.latitudeDeg);
  return {catalog:star,raDegDate:ra,decDegDate:dec,azDeg:h.azDeg,altDeg:h.altDeg};
}
export function compareZij(row:ZijRow,star:CatalogStar,epoch:Epoch=HISTORICAL_EPOCH){
  const old=historicalCataloguePosition(row,star,epoch),modern=propagateAtEpoch(star,epoch);
  return {row,old,modern,arcmin:horizontalSeparationDeg(old,modern)*60,secure:row.identityFlag===1||row.identityFlag===2};
}
export async function loadZij():Promise<ZijRow[]>{
  const res=await fetch(`${import.meta.env.BASE_URL}data/ulughbeg-zij.json`);
  if(!res.ok)throw new Error('Kaynak katalog yuklenmedi.');
  const d=await res.json() as ZijCatalogue;
  if(d.count!==1018||d.rows.length!==1018||!d.source.includes('Verbunt'))throw new Error('Katalog provenansi veya satir sayisi gecersiz.');
  return d.rows;
}

import assert from 'node:assert/strict';import fs from 'node:fs';
import {HISTORICAL_EPOCH,todayEpoch,seasonalEpoch,sameSiderealEpoch,gregorianJulianDay,propagateAtEpoch,compareReferences,horizontalSeparationDeg} from './epoch-comparison.ts';
import {propagateStar,gmstDeg} from './m1-sky.ts';
import {cartPose,millimetresPerArcminute,upperCulmination} from './meridian-instrument.ts';
import {compareZij} from './zij-comparison.ts';
const stars=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).stars;
assert.equal(gregorianJulianDay(2000,1,1,12),2451545);
assert.ok(Math.abs(gregorianJulianDay(1437,7,14,22-66.975/15)-HISTORICAL_EPOCH.jdUt)<1e-8);
const now=new Date('2026-12-22T21:00:00Z');
assert.equal(todayEpoch(now).date,'2026-12-23');
assert.equal(seasonalEpoch(now).date,'2026-07-14');
const eq=sameSiderealEpoch(now);const diff=((gmstDeg(eq.jdUt)-gmstDeg(HISTORICAL_EPOCH.jdUt)+540)%360)-180;
assert.ok(Math.abs(diff)<.0002,'sidereal alignment');
for(const star of stars){const a=propagateAtEpoch(star,HISTORICAL_EPOCH);assert.deepEqual(a,propagateStar(star));assert.equal(horizontalSeparationDeg(a,a),0);}
for(const epoch of [todayEpoch(now),seasonalEpoch(now),eq]){
 const rows=compareReferences(stars,epoch);assert.equal(rows.length,7);
 for(const s of rows)assert.ok(Number.isFinite(s.separationDeg)&&s.separationDeg>=0&&s.separationDeg<=180);
 console.log(epoch.label,rows.map(s=>[s.historical.catalog.proper,s.separationDeg.toFixed(3)]));
}
for(const alt of [0,19,30,44,65,80,90]){const pose=cartPose(alt);assert.ok(Math.abs(Math.hypot(pose.position[1]-.055,pose.position[2]+19)-40.2)<1e-9);}
assert.ok(Math.abs(millimetresPerArcminute()-11.693)<.01);
const c=upperCulmination({raDegDate:90,decDegDate:0});assert.ok(c.measurable&&Math.abs(c.altDeg-50.346)<1e-6);
const s=stars.find(s=>s.hip===11767);const synthetic={u:1,hip:11767,copied:false,longitudeDeg:0,latitudeDeg:0,identityFlag:1,publishedDistanceArcmin:null};const zij=compareZij(synthetic,s);assert.ok(Number.isFinite(zij.arcmin)&&zij.secure);
console.log('PASS: all 6318 historical positions unchanged, calendar + LMT + sidereal alignment, 7 reference stars in 3 modern modes, metric cart and transit, synthetic Zij calculation only.');

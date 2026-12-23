import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
describe('Heritage GLBs',()=>{
 it('loads every new GLB with valid v2 header',()=>{
  const names=["interior_galleries.glb", "kuhak_terrain.glb", "meridian_arc.glb", "meridian_cart.glb", "nav_galleries.glb", "nav_roof.glb", "observatory_cylinder.glb", "roof_instruments.glb", "scholar_room.glb", "timurid_samarkand.glb", "walkable_levels.glb"];
  for(const n of names){const b=readFileSync('public/models/heritage/'+n);expect(b.subarray(0,4).toString()).toBe('glTF');expect(b.readUInt32LE(4)).toBe(2);expect(b.readUInt32LE(8)).toBe(b.length);}
 });
});

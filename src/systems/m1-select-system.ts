import { Pressed, RayInteractable, createSystem } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { M1SkySystem, findNearestStar } from './m1-sky-system.js';
export class M1SelectSystem extends createSystem({
  state: { required:[M1ExperienceState] },
  pressed: { required:[RayInteractable,Pressed] },
}) {
  private choose(id:number,name:string):void {
    const state=this.queries.state.entities.values().next().value;
    const sky=this.world.getSystem(M1SkySystem);
    if(!state||!sky)return;
    sky.setSelected(id);
    state.setValue(M1ExperienceState,'selectedStar',name);
    state.setValue(M1ExperienceState,'selectedStarInfo',sky.selectionInfo(id));
  }
  public override init():void {
    this.queries.pressed.subscribe('qualify',entity=>{
      const id:unknown=entity.object3D?.userData.starId;
      const name:unknown=entity.object3D?.userData.starLabel;
      if(typeof id==='number'&&typeof name==='string')this.choose(id,name);
    });
    window.addEventListener('pointerdown',this.onPointer);
    this.cleanupFuncs.push(()=>{
      window.removeEventListener('pointerdown',this.onPointer);
    });
  }
  private onPointer=():void=>{
    // Only desktop review uses view-direction selection. XR uses controller pick entities.
    if(!new URLSearchParams(location.search).has('review'))return;
    const sky=this.world.getSystem(M1SkySystem);if(!sky)return;
    const camera=this.world.camera;
    const d=camera.getWorldDirection(camera.position.clone().set(0,0,0));
    const az=(Math.atan2(d.x,-d.z)*180/Math.PI+360)%360;
    const alt=Math.asin(Math.max(-1,Math.min(1,d.y)))*180/Math.PI;
    const s=findNearestStar(sky.stars,az,alt);if(s)this.choose(s.catalog.id,s.catalog.proper??s.catalog.bayer??`HYG ${s.catalog.id}`);
  };
}

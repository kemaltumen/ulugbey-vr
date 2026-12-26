import { LocomotionSystem, Vector3, createSystem, type World } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { OBSERVATION_POINTS, type ObservationPointId } from './heritage-layout.js';
import { M1SafetySystem } from './m1-safety-system.js';
export { OBSERVATION_POINTS, type ObservationPointId };
export class M1ComfortSystem extends createSystem({state:{required:[M1ExperienceState]}}){
  private lastPoint='';
  private failedPoint='';
  private lastTourStep=-1;
  private readonly target=new Vector3();
  public teleportToPoint(world:World,id:ObservationPointId, options?: { rotateRig?: boolean }):boolean {
    const p=OBSERVATION_POINTS[id];
    const rotateRig = options?.rotateRig !== false;
    const safety = world.getSystem(M1SafetySystem);
    const accepted = safety?.teleportFeet(p.position[0], p.position[1], p.position[2]) ?? false;
    if (!accepted) {
      this.target.set(p.position[0], p.position[1], p.position[2]);
      if (safety?.physicsAdapter().isReady() !== true) {
        const locomotion=world.getSystem(LocomotionSystem);
        if(locomotion)locomotion.setPlayerPosition(this.target);else world.player.position.copy(this.target);
      }
    }
    if (!accepted && safety?.physicsAdapter().isReady() === true) return false;
    if (rotateRig) {
      world.player.rotation.set(0,p.yaw,0);
      // In XR headset pose is controlled by the headset, never by camera forcing.
      if(!world.session)world.camera.rotation.set(0,p.yaw,0);
    }
    const panel=world.getSceneObject('ObservePanel');
    if(panel){
      panel.position.set(p.panel[0], p.panel[1], p.panel[2]);
      panel.rotation.set(0,p.panelYaw*Math.PI/180,0);
    }
    return accepted || safety?.physicsAdapter().isReady() !== true;
  }
  public override update():void {
    const state=this.queries.state.entities.values().next().value;
    const p=state?.getValue(M1ExperienceState,'observationPoint')??'';
    if(p.length===0||!(p in OBSERVATION_POINTS))return;
    if(p!==this.failedPoint)this.failedPoint='';
    const tour = state?.getValue(M1ExperienceState,'experienceMode')==='tour';
    const tourStep = state?.getValue(M1ExperienceState,'tourStep') ?? 0;
    if (tour && tourStep !== this.lastTourStep) this.lastPoint = '';
    if (p===this.lastPoint||p===this.failedPoint)return;
    const accepted=this.teleportToPoint(this.world,p as ObservationPointId, { rotateRig: !tour });
    if(accepted) this.lastTourStep = tourStep;
    if(accepted){
      this.lastPoint=p;
      this.failedPoint='';
    }else{
      this.failedPoint=p;
    }
  }
}

import { LocomotionSystem, Vector3, createSystem, type World } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { OBSERVATION_POINTS, type ObservationPointId } from './heritage-layout.js';
export { OBSERVATION_POINTS, type ObservationPointId };
export class M1ComfortSystem extends createSystem({state:{required:[M1ExperienceState]}}){
  private lastPoint='';
  private readonly target=new Vector3();
  public teleportToPoint(world:World,id:ObservationPointId):void {
    const p=OBSERVATION_POINTS[id];
    this.target.set(p.position[0], p.position[1], p.position[2]);
    const locomotion=world.getSystem(LocomotionSystem);
    if(locomotion)locomotion.setPlayerPosition(this.target);else world.player.position.copy(this.target);
    world.player.rotation.set(0,p.yaw,0);
    // In XR headset pose is controlled by the headset, never by camera forcing.
    if(!world.session)world.camera.rotation.set(0,p.yaw,0);
    const panel=world.getSceneObject('ObservePanel');
    if(panel){
      panel.position.set(p.panel[0], p.panel[1], p.panel[2]);
      panel.rotation.set(0,p.panelYaw*Math.PI/180,0);
    }
  }
  public override update():void {
    const state=this.queries.state.entities.values().next().value;
    const p=state?.getValue(M1ExperienceState,'observationPoint')??'';
    if(p.length===0||p===this.lastPoint||!(p in OBSERVATION_POINTS))return;
    this.teleportToPoint(this.world,p as ObservationPointId);this.lastPoint=p;
  }
}

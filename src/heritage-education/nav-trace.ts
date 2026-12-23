import type { FootPose } from './navigation-guard.js';

type InputSample = { handedness:string; axes:number[] };
type Trace = {
  ms:number;
  dtMs:number;
  before:FootPose;
  candidate:FootPose;
  accepted:FootPose;
  applied:{x:number;y:number;z:number};
  head:{x:number;y:number;z:number};
  requestedM:number;
  acceptedM:number;
  appliedM:number;
  correctionM:number;
  floorChanged:boolean;
  candidateSafe:boolean;
  inputs:InputSample[];
};
type DebugWindow=Window & {__ulugBeyNavTrace?:Trace[]};
export class NavTrace {
  public readonly enabled=new URLSearchParams(window.location.search).get('navdebug')==='1';
  private readonly samples:Trace[]=[];
  private previousMs=0;
  public constructor(){
    if(this.enabled)(window as DebugWindow).__ulugBeyNavTrace=this.samples;
  }
  public record(before:FootPose,candidate:FootPose,accepted:FootPose,applied:{x:number;y:number;z:number},head:{x:number;y:number;z:number},candidateSafe:boolean,inputs:InputSample[]):void{
    if(!this.enabled)return;
    const ms=performance.now();
    const dist=(a:{x:number;z:number},b:{x:number;z:number})=>Math.hypot(a.x-b.x,a.z-b.z);
    this.samples.push({ms,dtMs:this.previousMs===0?0:ms-this.previousMs,before:{...before},candidate:{...candidate},accepted:{...accepted},
      applied:{x:applied.x,y:applied.y,z:applied.z},head:{x:head.x,y:head.y,z:head.z},requestedM:dist(before,candidate),
      acceptedM:dist(before,accepted),appliedM:dist(before,applied),correctionM:dist(candidate,accepted),floorChanged:before.floorId!==candidate.floorId,candidateSafe,inputs});
    this.previousMs=ms;
    if(this.samples.length>1800)this.samples.splice(0,300);
  }
}

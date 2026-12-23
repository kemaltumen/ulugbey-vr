/** Adapter contract, NOT a physics engine. All positions describe the rig's feet in world metres. */
export type FootPose=Readonly<{x:number;y:number;z:number;floorId:string}>;
export interface PhysicsAdapter {
  /** Actual capsule overlap, verified floor support, safe boundaries, shaft and edge exclusions. */
  safe(p:FootPose):boolean;
  /** Swept capsule AND continuous ground support for same-floor locomotion. Must fail closed. */
  sweep(from:FootPose,to:FootPose):boolean;
  /** Only explicit validated stair/lift/teleport route may cross floors. */
  transition(from:FootPose,to:FootPose):boolean;
}
export class NavigationGuard {
  private last:FootPose;
  private readonly physics:PhysicsAdapter;
  public constructor(physics:PhysicsAdapter,initial:FootPose) {
    this.physics=physics;
    if(!this.valid(initial)) throw new Error('Başlangıç zemini güvenli değil');
    this.last={...initial};
  }
  private valid(p:FootPose):boolean {
    return [p.x,p.y,p.z].every(Number.isFinite)&&p.floorId.length>0&&this.physics.safe(p);
  }
  public get current():FootPose {return {...this.last}}
  public move(candidate:FootPose):FootPose {
    if(this.valid(candidate)&&candidate.floorId===this.last.floorId&&this.physics.sweep(this.last,candidate)) this.last={...candidate};
    return this.current;
  }
  public teleport(candidate:FootPose):FootPose {
    if(this.valid(candidate)&&this.physics.transition(this.last,candidate)) this.last={...candidate};
    return this.current;
  }
  public recover(actual:FootPose):FootPose {
    // Never promote an unexpected physical pose into a new last-safe location.
    if(!this.valid(actual)||actual.floorId!==this.last.floorId||!this.physics.sweep(this.last,actual)) return this.current;
    this.last={...actual};return this.current;
  }
}

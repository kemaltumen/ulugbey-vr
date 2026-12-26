/** Validated movement on a single floor. Coordinates describe rig feet, in world metres. */
export type FootPose=Readonly<{x:number;y:number;z:number;floorId:string}>;
export interface PhysicsAdapter {
  safe(p:FootPose):boolean;
  sweep(from:FootPose,to:FootPose):boolean;
  transition(from:FootPose,to:FootPose):boolean;
  /** Optional nearest static wall's outward horizontal normal. Not a collision bypass. */
  slideNormal?(from:FootPose,to:FootPose):Readonly<{x:number;z:number}>|null;
}
const EPS=1e-5;
const finite=(p:FootPose):boolean=>[p.x,p.y,p.z].every(Number.isFinite)&&p.floorId.length>0;
export class NavigationGuard {
  private last:FootPose;
  private readonly physics:PhysicsAdapter;
  public constructor(physics:PhysicsAdapter,initial:FootPose){
    this.physics=physics;
    if(!this.valid(initial))throw new Error('Başlangıç zemini güvenli değil');
    this.last={...initial};
  }
  private valid(p:FootPose):boolean{return finite(p)&&this.physics.safe(p);}
  public get current():FootPose{return {...this.last};}
  private canMove(from:FootPose,to:FootPose):boolean{
    const sameFloor=to.floorId===from.floorId;
    const groundsSwap=(from.floorId==='gallery'&&to.floorId==='grounds')||(from.floorId==='grounds'&&to.floorId==='gallery');
    const heightOk=sameFloor||(groundsSwap&&Math.abs(to.y-from.y)<0.12);
    return heightOk&&this.valid(to)&&this.physics.sweep(from,to);
  }
  private commit(p:FootPose):FootPose{this.last={...p};return this.current;}

  public move(candidate:FootPose):FootPose{
    const from=this.last;
    // A fall, invalid number, or implicit level transition must never turn into a slide.
    const groundsSwap=(from.floorId==='gallery'&&candidate.floorId==='grounds')||(from.floorId==='grounds'&&candidate.floorId==='gallery');
    if(!finite(candidate)||(candidate.floorId!==from.floorId&&!groundsSwap))return this.current;
    if(this.canMove(from,candidate))return this.commit(candidate);
    if(!this.valid(from)||Math.abs(candidate.y-from.y)>0.12)return this.current;
    const dx=candidate.x-from.x,dz=candidate.z-from.z;
    const d=Math.hypot(dx,dz);
    if(d<EPS)return this.current;
    const at=(x:number,z:number):FootPose=>({...from,x:from.x+x,z:from.z+z});

    // Resolve the physical tangential direction, preserving the requested speed.
    const n=this.physics.slideNormal?.(from,candidate);
    if(n!=null){
      const length=Math.hypot(n.x,n.z);
      if(Number.isFinite(length)&&length>EPS){
        const nx=n.x/length,nz=n.z/length;
        const dot=dx*nx+dz*nz;
        if(dot<0){
          const sx=dx-dot*nx,sz=dz-dot*nz;
          if(Math.hypot(sx,sz)>EPS){
            const slide=at(sx,sz);
            if(this.canMove(from,slide))return this.commit(slide);
          }
        }
      }
    }
    // Use only safe requested axis components as a fallback for floor boundaries
    // where a wall normal is not available. Prefer the larger component.
    // With a known wall normal, do not invent sideways motion for a head-on input.
    if(n==null){
      const candidates=[at(dx,0),at(0,dz)].sort((a,b)=>
        Math.hypot(b.x-from.x,b.z-from.z)-Math.hypot(a.x-from.x,a.z-from.z));
      for(const slide of candidates){
        if(Math.hypot(slide.x-from.x,slide.z-from.z)>EPS&&this.canMove(from,slide))return this.commit(slide);
      }
    }

    // Stop at the furthest sweep-validated prefix (rather than rejecting the
    // whole frame). Every tested segment starts at the last safe pose.
    let lo=0,hi=1;
    for(let i=0;i<7;i+=1){
      const mid=(lo+hi)*0.5;
      if(this.canMove(from,at(dx*mid,dz*mid)))lo=mid;else hi=mid;
    }
    if(d*lo>EPS){
      const p=at(dx*lo,dz*lo);
      if(this.canMove(from,p))return this.commit(p);
    }
    return this.current;
  }
  public teleport(candidate:FootPose):FootPose{
    if(this.valid(candidate)&&this.physics.transition(this.last,candidate))return this.commit(candidate);
    return this.current;
  }
  public recover(actual:FootPose):FootPose{
    // Recovery never silently promotes an invalid scene/rig pose.
    if(!this.canMove(this.last,actual))return this.current;
    return this.commit(actual);
  }
}

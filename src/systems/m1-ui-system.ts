import { LocomotionEnvironment, Visibility, createSystem, type UIKit, type UIKitMLAsset } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { M1AstrolabeSystem } from './m1-astrolabe-system.js';
import { M1SkySystem } from './m1-sky-system.js';
import { ENVIRONMENT_IDS, type ObservationPointId } from './heritage-layout.js';
import { cartPose, DEFAULT_CART_ALTITUDE_DEG, upperCulmination, millimetresPerArcminute } from '../science/meridian-instrument.js';
import { compareZij, loadZij, type ZijRow } from '../science/zij-comparison.js';
import { type SkyEpochMode } from '../science/epoch-comparison.js';
export class M1UiSystem extends createSystem({state:{required:[M1ExperienceState]}}){
  private cartAltitude=DEFAULT_CART_ALTITUDE_DEG;
  private cartHint='';
  private lastEpoch='';
  private lastName='';
  private lastInfo='';
  private lastMeridian='';
  private ready=false;
  private zij:ZijRow[]|null=null;
  private zijLoading=false;
  private panel():UIKitMLAsset|undefined{return this.world.getSceneObject<UIKitMLAsset>('ObservePanel')??undefined;}
  private stateEntity(){return this.queries.state.entities.values().next().value;}
  private skyOnlyOn():boolean{return Boolean(this.stateEntity()?.getValue(M1ExperienceState,'skyOnly'));}
  private text(id:string,value:string):void{this.panel()?.getElementById<UIKit.Text>(id)?.setProperties({text:value});}
  private setNodeVisible(id:string,visible:boolean):void{
    const entity=this.world.getSceneEntity(id);
    if(entity){
      entity.setValue(Visibility,'isVisible',visible);
      return;
    }
    const object=this.world.getSceneObject(id);
    if(object)object.visible=visible;
  }
  private bind():void{
    const p=this.panel();if(!p||this.ready)return;this.ready=true;
    const click=(id:string,cb:()=>void)=>{
      const e=p.getElementById(id);
      if(!e)return;
      e.addEventListener('click',cb);
      this.cleanupFuncs.push(()=>{
        e.removeEventListener('click',cb);
      });
    };
    const sky=()=>this.world.getSystem(M1SkySystem);
    const mode=(m:SkyEpochMode)=>{
      sky()?.setMode(m);
      this.lastEpoch='';
      this.lastInfo='';
    };
    click('Btn_Historical',()=>{mode('historical');});
    click('Btn_Today',()=>{mode('today');});
    click('Btn_Compare',()=>{mode('compare');});
    click('Btn_Seasonal',()=>{mode('seasonal');});
    click('Btn_Sidereal',()=>{mode('sidereal');});
    click('Btn_Grid',()=>{const s=sky();if(s)s.showGrid=!s.showGrid;});
    click('Btn_Constellations',()=>{const s=sky();if(s)s.showConstellations=!s.showConstellations;});
    const go=(id:ObservationPointId)=>{
      if(this.skyOnlyOn()&&id!=='observe'&&id!=='terrace-center'&&id!=='west')this.setSkyOnly(false);
      this.stateEntity()?.setValue(M1ExperienceState,'observationPoint',id);
    };
    click('Btn_Observe',()=>{go('observe');});
    click('Btn_West',()=>{go('west');});
    click('Btn_Table',()=>{go('table');});
    click('Btn_Entrance',()=>{go('entrance');});
    click('Btn_Meridian',()=>{go('meridian');});
    click('Btn_ResetView',()=>{go('terrace-center');});
    click('Btn_ResetAstrolabe',()=>{this.world.getSystem(M1AstrolabeSystem)?.reset();});
    click('Btn_SkyOnly',()=>{const turningOn=!this.skyOnlyOn();if(turningOn){const point=this.stateEntity()?.getValue(M1ExperienceState,'observationPoint');if(point!=='observe'&&point!=='terrace-center'&&point!=='west')go('observe');}this.setSkyOnly(turningOn);});
    click('Btn_CartDown',()=>{this.cartHint='';this.setCart(this.cartAltitude-1);});
    click('Btn_CartUp',()=>{this.cartHint='';this.setCart(this.cartAltitude+1);});
    click('Btn_Transit',()=>{
      const star=sky()?.selectedStar();if(!star){this.cartHint='Once bir yildiz secin.';return;}
      const t=upperCulmination(star);
      this.cartHint=`Ust meridyen gecisi: ${t.altDeg.toFixed(2)} derece, ${t.south?'guney':'kuzey'}. ${t.measurable?'Alete ayarlandi.':'Aletin guney 19-80 derece araligi disinda.'}`;
      if(t.measurable)this.setCart(t.altDeg);
    });
    click('Btn_Zij',()=>{void this.showZij();});
    click('Btn_Sources',()=>{
      this.text('SourceInfo','ICOMOS/IAU 2010 | Zotti-Mozaffari 2020 | UNESCO 603 | HYG 4.4 | J2000 ilerletme. Mimari yaklasik rekonstruksiyon.');
    });
    this.setCart(this.cartAltitude);
  }
  private async showZij():Promise<void>{
    const star=this.world.getSystem(M1SkySystem)?.selectedStar();
    if(!star||star.catalog.hip===null){this.text('ZijInfo','Once HIP kimlikli bir yildiz secin.');return;}
    if(this.zijLoading)return;
    try{
      this.zijLoading=true;
      this.zij??=await loadZij();
      const rows=this.zij.filter(r=>r.hip===star.catalog.hip);
      const row=rows.find(r=>r.identityFlag===1||r.identityFlag===2)??rows[0];
      if(!row){this.text('ZijInfo','Bu HIP icin dogrulanmis eslesme yok.');return;}
      const c=compareZij(row,star.catalog);
      this.text('ZijInfo',`Zic U${row.u} | fark ${c.arcmin.toFixed(1)} yay-dakika | ${row.copied?'aktarim / ':''}${c.secure?'guvenli eslesme':'belirsiz eslesme'} | Verbunt ve van Gent.`);
    }catch{this.text('ZijInfo','Belgeli Zic veri dosyasi bulunamadi; olcum uretilmedi.');}
    finally{this.zijLoading=false;}
  }
  private setSkyOnly(on:boolean):void{
    this.stateEntity()?.setValue(M1ExperienceState,'skyOnly',on);
    for(const id of ENVIRONMENT_IDS)this.setNodeVisible(id,!on);
    this.setNodeVisible('a01-terrace',!on);
    this.setNodeVisible('heritage-nav-galleries',!on);
    this.setNodeVisible('LaunchPanel',false);
    this.setNodeVisible('ObservePanel',true);
    this.setNodeVisible('heritage-nav-roof',true);
    const galleries=this.world.getSceneEntity('heritage-nav-galleries');
    if(galleries){
      if(on&&galleries.hasComponent(LocomotionEnvironment))galleries.removeComponent(LocomotionEnvironment);
      if(!on&&!galleries.hasComponent(LocomotionEnvironment))galleries.addComponent(LocomotionEnvironment);
    }
  }
  private setCart(a:number):void{
    const p=cartPose(a);this.cartAltitude=p.altitudeDeg;
    const obj=this.world.getSceneObject('heritage-cart');
    if(obj){
      obj.position.set(p.position[0], p.position[1], p.position[2]);
      obj.rotation.set(p.rotationX,0,0);
    }
  }
  public override init():void{this.bind();}
  public override update():void{
    if(!this.ready)this.bind();
    const state=this.stateEntity(),sky=this.world.getSystem(M1SkySystem);if(!state||!sky)return;
    const epoch=sky.epochLabel;if(epoch!==this.lastEpoch){this.lastEpoch=epoch;this.text('EpochLabel',epoch);}
    const name=state.getValue(M1ExperienceState,'selectedStar')||'Yildiz secilmedi';
    const id=sky.selectedId;
    const info=id===null?'Yildiza bakip kontrolcu tetigini kullanin.':sky.selectionInfo(id);
    if(name!==this.lastName){this.lastName=name;this.text('StarTitle',name);}
    if(info!==this.lastInfo){this.lastInfo=info;this.text('StarInfo',info);}
    const meridian=`Alet: ${this.cartAltitude.toFixed(2)} derece | 1 yay-dakika ${millimetresPerArcminute().toFixed(2)} mm. ${this.cartHint}`;
    if(meridian!==this.lastMeridian){this.lastMeridian=meridian;this.text('MeridianInfo',meridian);}
  }
}

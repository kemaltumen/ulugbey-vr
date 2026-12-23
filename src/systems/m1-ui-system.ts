import { InputComponent, LocomotionEnvironment, Vector3, Visibility, createSystem, type UIKit, type UIKitMLAsset } from '@iwsdk/core';
import { HISTORICAL_EPOCH, type SkyEpochMode } from '../science/epoch-comparison.js';
import { M1ExperienceState } from '../components/m1-state.js';
import { M1AstrolabeSystem } from './m1-astrolabe-system.js';
import { M1SkySystem } from './m1-sky-system.js';
import { ENVIRONMENT_IDS, type ObservationPointId } from './heritage-layout.js';
import { cartPose, DEFAULT_CART_ALTITUDE_DEG, upperCulmination, millimetresPerArcminute } from '../science/meridian-instrument.js';
import { compareZij, loadZij, type ZijRow } from '../science/zij-comparison.js';
import { FEATURED_STARS, featuredIndex } from '../science/featured-stars.js';
import { M1SafetySystem } from './m1-safety-system.js';
import { M1AudioSystem } from './m1-audio-system.js';
import { lookFromDirection, separationFromLooks } from '../science/look-measure.js';
import { M1_OBSERVATION } from '../science/m1-observation.js';
import {
  asciiTr,
  loadHeritageContent,
  starCardByHip,
  type HeritageContent,
} from '../heritage-education/content.js';
import {
  measurementCsv,
  polarDistanceDeg,
  summariseRepeated,
  type Frame,
  type Measurement,
} from '../heritage-education/measurement.js';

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
  private content:HeritageContent|null=null;
  private measurements:Measurement[]=[];
  private pendingObserved:number|null=null;
  private pendingQuantity:Measurement['quantity']='altitude';
  private pendingSecondHip:number|null=null;
  private pairStarId:number|null=null;
  private pairHip:number|null=null;
  private firstLook:{azDeg:number;altDeg:number}|null=null;
  private lastMode='';
  private lastTour='';
  private lastQuiz='';
  private playFrames=0;
  private lastClip='';
  private menuStack:string[]=['home'];
  private lastPoint='';
  private readonly menuPages=['home','sky','epoch','layers','clock','appearance','precession','stars','starDetails','starObservation','starScience','starSources','zij','research','instruments','meridian','experiments','measurements','quiz','tour','places','settings','audio','comfort'] as const;
  private readonly menuTitles:Record<string,string>={home:'Ulug Bey VR',sky:'Gokyuzu',epoch:'Gozlem zamani',layers:'Gok katmanlari',clock:'Zaman kontrolu',appearance:'Gokyuzu gorunumu',precession:'Presesyon ve farklar',stars:'Yildizlar',starDetails:'Yildiz bilgileri',starObservation:'Gozlem konumlari',starScience:'Bilimsel karsilastirma',starSources:'Kaynak ve yontem',zij:'Zic katalogu',research:'Bilimsel arastirma',instruments:'Gozlem aletleri',meridian:'Meridyen olcumu',experiments:'Deneyler',measurements:'Olcum defteri',quiz:'Bilgi yoklama',tour:'Rehberli tur',places:'Rasathaneyi kesfet',settings:'Ayarlar',audio:'Ses',comfort:'VR konforu'};
  private readonly headPos=new Vector3();
  private readonly headDir=new Vector3();
  private panel():UIKitMLAsset|undefined{return this.world.getSceneObject<UIKitMLAsset>('ObservePanel')??undefined;}
  private stateEntity(){return this.queries.state.entities.values().next().value;}
  private skyOnlyOn():boolean{return Boolean(this.stateEntity()?.getValue(M1ExperienceState,'skyOnly'));}
  private text(id:string,value:string):void{this.panel()?.getElementById<UIKit.Text>(id)?.setProperties({text:asciiTr(value)});}
  private setNodeVisible(id:string,visible:boolean):void{
    const entity=this.world.getSceneEntity(id);
    if(entity){
      entity.setValue(Visibility,'isVisible',visible);
      return;
    }
    const object=this.world.getSceneObject(id);
    if(object)object.visible=visible;
  }
  private audio():M1AudioSystem|undefined{return this.world.getSystem(M1AudioSystem)??undefined;}
  private playClip(path:string):void{
    this.lastClip=path;
    const ok=this.audio()?.playNarration(path)===true;
    if(!ok)this.text('LabInfo','Ses kullanici hareketinden sonra acilir. Metin panelde duruyor.');
  }
  private frame1437():Frame{
    return {
      calendar:'julian',
      jdUt:HISTORICAL_EPOCH.jdUt+(this.world.getSystem(M1SkySystem)?.hourOffset??0)/24,
      timeScale:M1_OBSERVATION.timeScale,
      latitudeDeg:M1_OBSERVATION.latitudeDeg,
      longitudeDeg:M1_OBSERVATION.longitudeDeg,
      refraction:M1_OBSERVATION.refraction,
      coordinateSystem:'horizontal-az-from-north-eastward',
      alignment:'same-local-time',
      catalogSource:'HYG-4.4',
    };
  }
  private bind():void{
    const p=this.panel();if(!p||this.ready)return;this.ready=true;
    void loadHeritageContent().then((content)=>{
      this.content=content;
      this.showQuiz();
    }).catch(()=>{
      this.text('TourInfo','Egitim paketi yuklenemedi.');
    });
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
    click('Btn_Grid',()=>{const s=sky();if(s){s.showGrid=!s.showGrid;s.refreshLayers();}});
    click('Btn_Constellations',()=>{const s=sky();if(s){s.showConstellations=!s.showConstellations;s.refreshLayers();}});
    const go=(id:ObservationPointId)=>{
      if(this.skyOnlyOn()&&id!=='observe'&&id!=='terrace-center'&&id!=='west')this.setSkyOnly(false);
      this.stateEntity()?.setValue(M1ExperienceState,'observationPoint',id);
    };
    click('Btn_Observe',()=>{go('observe');});
    click('Btn_West',()=>{go('west');});
    click('Btn_Table',()=>{go('table'); this.playInstrument('instrument_astrolabe');});
    click('Btn_Entrance',()=>{go('entrance');});
    click('Btn_Meridian',()=>{go('meridian'); this.playInstrument('instrument_meridian');});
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
      const presets=this.content?.sitePresets??[];
      const site=presets.map((item)=>`${item.label}: ${item.latitudeDeg} K, ${item.longitudeDeg} D, ${item.elevationM} m`).join(' | ');
      this.text('SourceInfo',`ICOMOS/IAU 2010 | Zotti-Mozaffari 2020 | UNESCO 603 | HYG 4.4 | Zic Verbunt & van Gent 2012 / VizieR. Mimari yaklasik rekonstruksiyon. Gok motoru referans konumu ${M1_OBSERVATION.latitudeDeg} K / ${M1_OBSERVATION.longitudeDeg} D kullanir. ${site}`);
    });
    click('Btn_ModeFree',()=>{this.stateEntity()?.setValue(M1ExperienceState,'experienceMode','free'); this.audio()?.stopAll();});
    click('Btn_ModeResearch',()=>{this.stateEntity()?.setValue(M1ExperienceState,'experienceMode','research');});
    click('Btn_ModeTour',()=>{
      this.stateEntity()?.setValue(M1ExperienceState,'experienceMode','tour');
      this.stateEntity()?.setValue(M1ExperienceState,'tourStep',0);
      this.applyTour(0);
    });
    click('Btn_LayerZij',()=>{const s=sky();if(!s)return;s.showZijSky=!s.showZijSky;this.stateEntity()?.setValue(M1ExperienceState,'showZijSky',s.showZijSky);s.refreshLayers();});
    click('Btn_LayerHist',()=>{const s=sky();if(!s)return;s.showHistoricalSky=!s.showHistoricalSky;this.stateEntity()?.setValue(M1ExperienceState,'showHistoricalSky',s.showHistoricalSky);s.refreshLayers();});
    click('Btn_LayerModern',()=>{const s=sky();if(!s)return;s.showModernSky=!s.showModernSky;this.stateEntity()?.setValue(M1ExperienceState,'showModernSky',s.showModernSky);s.refreshLayers();});
    click('Btn_Names',()=>{const s=sky();if(!s)return;s.showStarNames=!s.showStarNames;this.stateEntity()?.setValue(M1ExperienceState,'showStarNames',s.showStarNames);s.refreshLayers();});
    click('Btn_TimeBack',()=>{const s=sky();if(!s)return;s.setHourOffset(s.hourOffset-1);this.stateEntity()?.setValue(M1ExperienceState,'hourOffset',s.hourOffset);});
    click('Btn_TimeFwd',()=>{const s=sky();if(!s)return;s.setHourOffset(s.hourOffset+1);this.stateEntity()?.setValue(M1ExperienceState,'hourOffset',s.hourOffset);});
    click('Btn_TimePlay',()=>{
      const playing=this.stateEntity()?.getValue(M1ExperienceState,'timePlaying')!==true;
      this.stateEntity()?.setValue(M1ExperienceState,'timePlaying',playing);
    });
    click('Btn_TimeFast',()=>{
      const scale=this.stateEntity()?.getValue(M1ExperienceState,'timeScale')??1;
      this.stateEntity()?.setValue(M1ExperienceState,'timeScale',scale>=8?1:scale*2);
    });
    click('Btn_Magnify',()=>{
      const s=sky();if(!s)return;
      s.magnifyDifferences=!s.magnifyDifferences;
      this.stateEntity()?.setValue(M1ExperienceState,'magnifyDifferences',s.magnifyDifferences);
      s.refreshLayers();
      this.text('LabInfo',s.magnifyDifferences?'Fark halkalari 5 kat buyutulur. Gercek koordinat degismez. Olcek: 5x.':'Buyutme kapali. Koordinatlar gercek gok konumudur.');
    });
    click('Btn_MilkyWay',()=>{const s=sky();if(!s)return;s.showMilkyWay=!s.showMilkyWay;this.stateEntity()?.setValue(M1ExperienceState,'showMilkyWay',s.showMilkyWay);s.refreshLayers();});
    click('Btn_Atmosphere',()=>{const s=sky();if(!s)return;s.showAtmosphere=!s.showAtmosphere;this.stateEntity()?.setValue(M1ExperienceState,'showAtmosphere',s.showAtmosphere);});
    click('Btn_Light',()=>{
      const s=sky();if(!s)return;
      s.lightPollution=s.lightPollution>=0.3?0.05:s.lightPollution+0.1;
      this.stateEntity()?.setValue(M1ExperienceState,'lightPollution',s.lightPollution);
      this.text('LabInfo',`Isik kirliligi gorsel katman: ${s.lightPollution.toFixed(2)}. Yildiz koordinatlari degismez.`);
    });
    click('Btn_Precess',()=>{
      const s=sky();if(!s)return;
      const next=s.precessionT>=1?0:Number((s.precessionT+0.25).toFixed(2));
      s.setPrecessionT(next);
      this.stateEntity()?.setValue(M1ExperienceState,'precessionT',next);
      const polaris=s.catalogStars().find(star=>star.proper==='Polaris');
      if(polaris){
        s.setSelected(polaris.id);
        this.stateEntity()?.setValue(M1ExperienceState,'selectedStar','Polaris');
      }
      this.text('LabInfo',`Presesyon gosterim interpolasyonu ${next.toFixed(2)}. 0=1437, 1=bugun. Bu fiziksel bir gozlem gecesi degildir. Polaris 1437 de kutupta degildir.`);
    });
    click('Btn_PrevStar',()=>{this.stepFeatured(-1);});
    click('Btn_NextStar',()=>{this.stepFeatured(1);});
    click('Btn_SearchStar',()=>{
      const query=window.prompt('Yildiz adi veya HIP','Vega');
      if(query==null)return;
      const found=sky()?.findByName(query);
      if(!found||!sky()){this.text('StarInfo','Eslesen katalog yildizi yok. Veri uydurulmadi.');return;}
      sky()?.setSelected(found.id);
      this.stateEntity()?.setValue(M1ExperienceState,'selectedStar',found.proper??found.bayer??`HYG ${found.id}`);
    });
    click('Btn_PlayStar',()=>{
      const hip=sky()?.selectedStar()?.catalog.hip??null;
      const card=this.content==null?undefined:starCardByHip(this.content,hip);
      if(card==null){this.text('StarInfo','Bu yildiz icin paket anlatimi yok.');return;}
      this.playClip(card.audio);
      this.text('StarInfo',card.description);
    });
    click('Btn_PlayInstrument',()=>{
      const point=this.stateEntity()?.getValue(M1ExperienceState,'observationPoint')??'';
      if(point==='meridian')this.playInstrument('instrument_meridian');
      else if(point==='table')this.playInstrument('instrument_astrolabe');
      else this.playInstrument('instrument_quadrant');
    });
    click('Btn_Experiment',()=>{
      const current=this.stateEntity()?.getValue(M1ExperienceState,'experimentIndex')??0;
      const next=(current+1)%4;
      this.stateEntity()?.setValue(M1ExperienceState,'experimentIndex',next);
      this.stateEntity()?.setValue(M1ExperienceState,'measurementReady',false);
      this.pendingObserved=null;
      const exp=this.content?.experiments[next];
      this.text('LabInfo',exp==null?'Deney paketi yok.':`${exp.title}. ${exp.instructions[0]??''} Once bagimsiz olcum.`);
    });
    click('Btn_MeasureAlt',()=>{this.recordIndependent();});
    click('Btn_MeasureSep',()=>{this.recordSeparation();});
    click('Btn_RevealCalc',()=>{this.revealCalculated();});
    click('Btn_ExportCsv',()=>{
      const blob=new Blob([measurementCsv(this.measurements)],{type:'text/csv;charset=utf-8'});
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=url;a.download='ulugbey-olcumler.csv';a.click();
      URL.revokeObjectURL(url);
      const stats=summariseRepeated(this.measurements.map((row)=>row.observedDeg));
      this.text('LabInfo',`${this.measurements.length} olcum CSV. n=${stats.n} ortalama=${stats.mean==null?'yok':stats.mean.toFixed(3)}.`);
    });
    click('Btn_SitStand',()=>{
      const seated=this.stateEntity()?.getValue(M1ExperienceState,'seated')!==true;
      this.stateEntity()?.setValue(M1ExperienceState,'seated',seated);
    });
    click('Btn_Audio',()=>{
      const muted=this.stateEntity()?.getValue(M1ExperienceState,'audioMuted')!==true;
      this.stateEntity()?.setValue(M1ExperienceState,'audioMuted',muted);
    });
    click('Btn_PauseAudio',()=>{
      const paused=this.stateEntity()?.getValue(M1ExperienceState,'audioPaused')!==true;
      this.stateEntity()?.setValue(M1ExperienceState,'audioPaused',paused);
    });
    click('Btn_Volume',()=>{
      const current=this.stateEntity()?.getValue(M1ExperienceState,'audioVolume')??0.35;
      const next=current>=0.8?0.2:current+0.3;
      this.stateEntity()?.setValue(M1ExperienceState,'audioVolume',next);
      this.text('LabInfo',`Ses seviyesi ${next.toFixed(2)}.`);
    });
    click('Btn_ReplayAudio',()=>{
      if(this.lastClip.length===0){this.text('LabInfo','Tekrarlanacak anlatim yok.');return;}
      this.playClip(this.lastClip);
    });
    click('Btn_Ambience',()=>{
      void this.audio()?.startAmbience().then((ok)=>{
        this.text('LabInfo',ok?'Ortam sesi acildi. Anlatimda kisilir.':'Ortam sesi icin once sahneye dokunun.');
      });
    });
    click('Btn_TourPrev',()=>{this.stepTour(-1);});
    click('Btn_TourNext',()=>{this.stepTour(1);});
    click('Btn_TourGo',()=>{this.goTourPoint();});
    click('Btn_QuizA',()=>{this.answerQuiz(0);});
    click('Btn_QuizB',()=>{this.answerQuiz(1);});
    click('Btn_QuizC',()=>{this.answerQuiz(2);});
    click('Btn_QuizNext',()=>{
      const current=this.stateEntity()?.getValue(M1ExperienceState,'quizIndex')??0;
      this.stateEntity()?.setValue(M1ExperienceState,'quizIndex',(current+1)%8);
      this.showQuiz();
    });
    click('Btn_HideMenus',()=>{this.closeMenu();});
    click('Btn_MenuClose',()=>{this.closeMenu();});
    click('Btn_MenuBack',()=>{this.goMenuBack();});
    const nav=(id:string,page:string)=>{click(id,()=>{this.openMenuPage(page);});};
    nav('Nav_sky','sky');nav('Nav_stars','stars');nav('Nav_research','research');nav('Nav_tour','tour');nav('Nav_places','places');nav('Nav_settings','settings');
    nav('Nav_epoch','epoch');nav('Nav_layers','layers');nav('Nav_clock','clock');nav('Nav_appearance','appearance');nav('Nav_precession','precession');
    nav('Nav_starDetails','starDetails');nav('Nav_zij','zij');nav('Nav_starObservation','starObservation');nav('Nav_starScience','starScience');nav('Nav_starSources','starSources');
    nav('Nav_starSourcesFromZij','starSources');nav('Nav_instruments','instruments');nav('Nav_meridian','meridian');nav('Nav_experiments','experiments');nav('Nav_measurements','measurements');
    nav('Nav_measurementsFromExp','measurements');nav('Nav_quiz','quiz');nav('Nav_audio','audio');nav('Nav_comfort','comfort');
    const launch=this.world.getSceneObject<UIKitMLAsset>('LaunchPanel');
    const show=launch?.getElementById('Btn_ShowMenus');
    if(show){
      const restore=()=>{this.openMenu();};
      show.addEventListener('click',restore);
      this.cleanupFuncs.push(()=>{show.removeEventListener('click',restore);});
    }
    this.menuStack=['home'];
    this.showMenuPage();
    this.closeMenu();
    this.setCart(this.cartAltitude);
  }
  private setPageDisplay(id:string,visible:boolean):void{
    const el=this.panel()?.getElementById(id) as {setProperties?:(props:{display:string})=>void}|undefined;
    el?.setProperties?.({display:visible?'flex':'none'});
  }
  private showMenuPage():void{
    const page=this.menuStack[this.menuStack.length-1]??'home';
    for(const id of this.menuPages)this.setPageDisplay(`Page_${id}`,id===page);
    this.text('MenuTitle',this.menuTitles[page]??'Ulug Bey VR');
    if(page==='starScience'||page==='starObservation'){
      const sky=this.world.getSystem(M1SkySystem);
      const id=sky?.selectedId??null;
      const info=id==null||sky==null?'Once bir yildiz secin.':sky.selectionInfo(id);
      if(page==='starObservation')this.text('StarInfo',info);
      if(page==='starScience')this.text('ZijInfo',info);
    }
  }
  private openMenuPage(page:string):void{
    this.menuStack.push(page);
    this.showMenuPage();
  }
  private goMenuBack():void{
    if(this.menuStack.length>1)this.menuStack.pop();
    this.showMenuPage();
  }
  private placeMenuInFront():void{
    const panel=this.world.getSceneObject('ObservePanel');
    if(panel==null)return;
    this.world.camera.getWorldPosition(this.headPos);
    this.world.camera.getWorldDirection(this.headDir);
    this.headDir.y=0;
    if(this.headDir.lengthSq()<1e-6)this.headDir.set(0,0,-1);
    this.headDir.normalize();
    panel.position.copy(this.headPos).addScaledVector(this.headDir,1.2);
    panel.position.y=this.headPos.y-0.18;
    panel.lookAt(this.headPos);
  }
  private openMenu():void{
    this.stateEntity()?.setValue(M1ExperienceState,'menusHidden',false);
    this.menuStack=['home'];
    this.showMenuPage();
    this.placeMenuInFront();
    this.setNodeVisible('ObservePanel',true);
    this.setNodeVisible('LaunchPanel',false);
  }
  private closeMenu():void{
    this.stateEntity()?.setValue(M1ExperienceState,'menusHidden',true);
    this.setNodeVisible('ObservePanel',false);
    this.setNodeVisible('LaunchPanel',true);
  }
  private pollMenuToggle():void{
    const left=this.input.xr.gamepads.left;
    const pressed=left?.getButtonDown(InputComponent.X_Button)===true||left?.getButtonDown(InputComponent.Y_Button)===true;
    if(!pressed)return;
    if(this.stateEntity()?.getValue(M1ExperienceState,'menusHidden')===true)this.openMenu();
    else this.closeMenu();
  }
  private playInstrument(id:string):void{
    const instrument=this.content?.instruments.find((item)=>item.id===id);
    if(instrument==null)return;
    this.playClip(instrument.audio);
    this.text('LabInfo',`${instrument.title}. ${instrument.text}`);
  }
  private recordIndependent():void{
    const star=this.world.getSystem(M1SkySystem)?.selectedStar();
    if(!star){this.text('LabInfo','Once bir yildiz secin.');return;}
    if(star.altDeg<0){this.text('LabInfo','Secili yildiz ufuk alti. Sahte konum kullanilmaz; zamani degistirin.');return;}
    const look=this.currentLook();
    const experiment=this.stateEntity()?.getValue(M1ExperienceState,'experimentIndex')??0;
    if(experiment===2){
      this.pendingObserved=this.cartAltitude;
      this.pendingQuantity='transit-altitude';
    }else if(experiment===3){
      this.pendingObserved=null;
      this.pendingQuantity='epoch-separation';
      this.stateEntity()?.setValue(M1ExperienceState,'measurementReady',true);
      this.text('LabInfo','Donem deneyi olcum degildir. Hesabi goster ile 1437/bugun ayrimini kaydedin.');
      return;
    }else{
      this.pendingObserved=look.altDeg;
      this.pendingQuantity='altitude';
    }
    this.pendingSecondHip=null;
    this.stateEntity()?.setValue(M1ExperienceState,'measurementReady',true);
    this.text('LabInfo',`Bagimsiz olcum kaydedildi: ${this.pendingObserved.toFixed(2)} derece. Hesap henuz gosterilmedi.`);
  }
  private recordSeparation():void{
    const star=this.world.getSystem(M1SkySystem)?.selectedStar();
    if(!star){this.text('LabInfo','Once bir yildiz secin.');return;}
    const look=this.currentLook();
    if(this.pairStarId==null||this.firstLook==null){
      this.pairStarId=star.catalog.id;
      this.pairHip=star.catalog.hip;
      this.firstLook=look;
      this.text('LabInfo','Ilk bakis kaydedildi. Ikinci yildiza bakip yeniden basin.');
      return;
    }
    const measured=separationFromLooks(this.firstLook,look);
    this.pendingObserved=measured;
    this.pendingQuantity='angular-separation';
    this.pendingSecondHip=star.catalog.hip;
    this.pairStarId=null;
    this.firstLook=null;
    this.stateEntity()?.setValue(M1ExperienceState,'measurementReady',true);
    this.text('LabInfo',`Bagimsiz acisal olcum: ${measured.toFixed(2)} derece. Hesap henuz gosterilmedi.`);
  }
  private revealCalculated():void{
    if(this.stateEntity()?.getValue(M1ExperienceState,'measurementReady')!==true){
      this.text('LabInfo','Once bagimsiz olcum kaydedin. Hesaplanan deger olcum yerine yazilmaz.');
      return;
    }
    const star=this.world.getSystem(M1SkySystem)?.selectedStar();
    if(!star||star.catalog.hip==null){this.text('LabInfo','HIP kimlikli yildiz gerekli.');return;}
    const sky=this.world.getSystem(M1SkySystem);
    let comparison:Measurement['comparison']='measurement-vs-computed';
    const observed=this.pendingObserved;
    let reference=star.altDeg;
    if(this.pendingQuantity==='epoch-separation'){
      comparison='computed1437-vs-computedModern';
      const info=sky?.selectionInfo(star.catalog.id)??'';
      const match=info.match(/Donem farki ([0-9.]+) derece/);
      reference=match?.[1]==null?0:Number(match[1]);
      this.measurements.push({
        id:`m${this.measurements.length+1}`,
        recordedUtc:new Date().toISOString(),
        quantity:'epoch-separation',
        comparison,
        starHip:star.catalog.hip,
        secondStarHip:null,
        observedDeg:reference,
        referenceDeg:0,
        resolutionDeg:null,
        frame:this.frame1437(),
        secondFrame:null,
        instrumentId:'sky',
        source:'hesaplanan-donem-farki',
        qualityFlag:'not-a-measurement-error',
        note:'cag farki olcum hatasi degildir',
      });
      this.stateEntity()?.setValue(M1ExperienceState,'measurementReady',false);
      this.text('LabInfo',`Donem farki ${reference.toFixed(3)} derece. Bu olcum hatasi degildir.`);
      return;
    }
    if(observed==null){
      this.text('LabInfo','Kayitli bagimsiz olcum yok.');
      return;
    }
    if(this.pendingQuantity==='transit-altitude'){
      reference=upperCulmination(star).altDeg;
    }
    if(this.pendingQuantity==='angular-separation'){
      const first=sky?.catalogStars().find((item)=>item.hip===this.pairHip);
      if(first==null){
        this.text('LabInfo','Ilk yildiz katalogda yok; hesap uydurulmadi.');
        return;
      }
      const a=sky?.selectedStar();
      sky?.setSelected(first.id);
      const firstStar=sky?.selectedStar();
      if(a!=null)sky?.setSelected(a.catalog.id);
      if(firstStar==null){
        this.text('LabInfo','Hesaplanan ayrim icin iki yildiz gerekli.');
        return;
      }
      reference=separationFromLooks(
        {azDeg:firstStar.azDeg,altDeg:firstStar.altDeg},
        {azDeg:star.azDeg,altDeg:star.altDeg},
      );
    }
    const row:Measurement={
      id:`m${this.measurements.length+1}`,
      recordedUtc:new Date().toISOString(),
      quantity:this.pendingQuantity,
      comparison,
      starHip:star.catalog.hip,
      secondStarHip:this.pendingSecondHip,
      observedDeg:observed,
      referenceDeg:reference,
      resolutionDeg:0.5,
      frame:this.frame1437(),
      secondFrame:null,
      instrumentId:this.pendingQuantity==='transit-altitude'?'meridian':'look-ray',
      source:'ogrenci-bakis',
      qualityFlag:'independent-before-reference',
      note:'',
    };
    this.measurements.push(row);
    this.stateEntity()?.setValue(M1ExperienceState,'measurementReady',false);
    const error=observed-reference;
    this.text('LabInfo',`Olculen ${observed.toFixed(2)} | hesap ${reference.toFixed(2)} | fark ${error.toFixed(2)} derece / ${(error*60).toFixed(1)} yay-dakika. Kutup uzakligi ${polarDistanceDeg(star.decDegDate).toFixed(2)}.`);
  }
  private showQuiz():void{
    const index=this.stateEntity()?.getValue(M1ExperienceState,'quizIndex')??0;
    const item=this.content?.quiz[index];
    if(item==null)return;
    const choices=item.choices.map((choice,i)=>`${String.fromCharCode(65+i)}) ${choice}`).join(' ');
    this.text('QuizInfo',`${index+1}/8 ${item.question} ${choices}`);
  }
  private answerQuiz(choice:number):void{
    const index=this.stateEntity()?.getValue(M1ExperienceState,'quizIndex')??0;
    const item=this.content?.quiz[index];
    if(item==null)return;
    if(choice>=item.choices.length){this.text('QuizInfo','Bu soruda C secenegi yok.');return;}
    const ok=choice===item.answer;
    this.text('QuizInfo',`${ok?'Dogru.':'Yanlis.'} ${item.explanation}`);
  }
  private stepTour(delta:number):void{
    this.stateEntity()?.setValue(M1ExperienceState,'experienceMode','tour');
    const step=this.stateEntity()?.getValue(M1ExperienceState,'tourStep')??0;
    const next=(step+delta+4)%4;
    this.stateEntity()?.setValue(M1ExperienceState,'tourStep',next);
    this.applyTour(next);
  }
  private goTourPoint():void{
    const step=this.stateEntity()?.getValue(M1ExperienceState,'tourStep')??0;
    const section=this.content?.tour[step];
    if(section==null)return;
    if(section.action==='meridian')this.stateEntity()?.setValue(M1ExperienceState,'observationPoint','meridian');
    else if(section.action==='polaris'){
      const sky=this.world.getSystem(M1SkySystem);
      const polaris=sky?.catalogStars().find((star)=>star.hip===11767);
      if(polaris&&sky){
        sky.setSelected(polaris.id);
        this.stateEntity()?.setValue(M1ExperienceState,'selectedStar','Polaris');
      }
    }else if(section.action==='compare'){
      this.world.getSystem(M1SkySystem)?.setMode('compare');
    }else{
      this.stateEntity()?.setValue(M1ExperienceState,'observationPoint','observe');
    }
    this.text('TourInfo','Nokta kullanici onayiyla degisti. Bas yonu zorlanmadi.');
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
      const sky=this.world.getSystem(M1SkySystem);
      const c=compareZij(row,star.catalog,sky?.comparisonFrame().historical);
      this.text('ZijInfo',`Zic U${row.u} | kimlik ${row.identityFlag??'yok'} | kopya ${row.copied?'evet':'hayir'} | fark ${c.arcmin.toFixed(1)} yay-dakika | ${c.secure?'guvenli eslesme':'belirsiz eslesme'} | Verbunt ve van Gent. Bu olcum artigidir; donem farkindan ayridir.`);
    }catch{this.text('ZijInfo','Belgeli Zic veri dosyasi bulunamadi; olcum uretilmedi.');}
    finally{this.zijLoading=false;}
  }
  private setSkyOnly(on:boolean):void{
    this.stateEntity()?.setValue(M1ExperienceState,'skyOnly',on);
    for(const id of ENVIRONMENT_IDS)this.setNodeVisible(id,!on);
    this.setNodeVisible('a01-terrace',!on);
    this.setNodeVisible('heritage-nav-galleries',!on);
    if(on){
      this.stateEntity()?.setValue(M1ExperienceState,'menusHidden',true);
      this.setNodeVisible('LaunchPanel',false);
      this.setNodeVisible('ObservePanel',false);
    }else{
      const hidden=this.stateEntity()?.getValue(M1ExperienceState,'menusHidden')===true;
      this.setNodeVisible('LaunchPanel',hidden);
      this.setNodeVisible('ObservePanel',!hidden);
    }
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
    this.pollMenuToggle();
    const hidden=this.stateEntity()?.getValue(M1ExperienceState,'menusHidden')===true;
    if(hidden){
      this.setNodeVisible('LaunchPanel',true);
      this.setNodeVisible('ObservePanel',false);
    }
    const state=this.stateEntity(),sky=this.world.getSystem(M1SkySystem);if(!state||!sky)return;
    const point=state.getValue(M1ExperienceState,'observationPoint')??'';
    if(point.length>0&&point!==this.lastPoint){
      if(this.lastPoint.length>0)this.closeMenu();
      this.lastPoint=point;
    }
    const epoch=sky.epochLabel;if(epoch!==this.lastEpoch){this.lastEpoch=epoch;this.text('EpochLabel',epoch);}
    const name=state.getValue(M1ExperienceState,'selectedStar')||'Yildiz secilmedi';
    const id=sky.selectedId;
    let info=id===null?'Yildiza bakip kontrolcu tetigini kullanin.':sky.selectionInfo(id);
    const hip=sky.selectedStar()?.catalog.hip??null;
    const card=this.content==null?undefined:starCardByHip(this.content,hip);
    if(card!=null){
      const traditional=card.traditionalName==null?'':` | ${card.traditionalName}`;
      info=`${card.name}${traditional} | ${card.constellation}. ${card.description} ${info}`;
      if(sky.selectedStar()!=null && (sky.selectedStar()?.altDeg??0)<0){
        info=`${info} Ufuk alti: sahte isaret yok. Zamani degistirin.`;
      }
    }
    if(name!==this.lastName){this.lastName=name;this.text('StarTitle',name);}
    if(info!==this.lastInfo){this.lastInfo=info;this.text('StarInfo',info);}
    const restore=this.world.getSystem(M1SafetySystem)?.lastRestoreHint()??'';
    const meridian=`Alet: ${this.cartAltitude.toFixed(2)} derece | 1 yay-dakika ${millimetresPerArcminute().toFixed(2)} mm. ${this.cartHint} ${restore}`;
    if(meridian!==this.lastMeridian){this.lastMeridian=meridian;this.text('MeridianInfo',meridian);}
    const mode=String(state.getValue(M1ExperienceState,'experienceMode'));
    if(mode!==this.lastMode){
      this.lastMode=mode;
      this.text('ModeLabel',mode==='research'?'Mod: Bilimsel arastirma':mode==='tour'?'Mod: Rehberli tur':'Mod: Serbest kesif');
    }
    if(state.getValue(M1ExperienceState,'timePlaying')===true){
      this.playFrames+=1;
      if(this.playFrames%20===0){
        const scale=state.getValue(M1ExperienceState,'timeScale')??1;
        sky.setHourOffset(sky.hourOffset + scale*0.05);
        state.setValue(M1ExperienceState,'hourOffset',sky.hourOffset);
      }
    }
    if(mode==='tour'){
      const step=state.getValue(M1ExperienceState,'tourStep')??0;
      const section=this.content?.tour[step];
      const tour=section==null
        ? `Tur ${step+1}/4.`
        : `Tur ${step+1}/4 ${section.title}. ${section.text} Hareket zorunlu degil.`;
      if(tour!==this.lastTour){this.lastTour=tour;this.text('TourInfo',tour);}
    }
    const quiz=String(state.getValue(M1ExperienceState,'quizIndex')??0);
    if(quiz!==this.lastQuiz && this.content!=null){
      this.lastQuiz=quiz;
      this.showQuiz();
    }
  }
  private stepFeatured(delta:number):void{
    const sky=this.world.getSystem(M1SkySystem);
    const current=sky?.selectedStar()?.catalog.proper??'';
    const index=Math.max(0,featuredIndex(current));
    const next=FEATURED_STARS[(index+delta+FEATURED_STARS.length)%FEATURED_STARS.length];
    if(!next||!sky)return;
    const star=sky.catalogStars().find(s=>s.hip===next.hip);
    if(!star)return;
    sky.setSelected(star.id);
    this.stateEntity()?.setValue(M1ExperienceState,'selectedStar',next.name);
  }
  private applyTour(step:number):void{
    const section=this.content?.tour[step];
    if(section==null){
      this.text('TourInfo',`Tur ${step+1}/4.`);
      return;
    }
    this.text('TourInfo',`Tur ${step+1}/4 ${section.title}. ${section.text} Hareket zorunlu degil; basa donus yok.`);
    this.playClip(section.audio);
    if(section.action==='polaris'){
      const sky=this.world.getSystem(M1SkySystem);
      const polaris=sky?.catalogStars().find((star)=>star.hip===11767);
      if(polaris&&sky){
        sky.setSelected(polaris.id);
        this.stateEntity()?.setValue(M1ExperienceState,'selectedStar','Polaris');
      }
    }
  }
  private currentLook():{azDeg:number;altDeg:number}{
    const scratch=this.world.camera.position.clone();
    const dir=this.world.camera.getWorldDirection(scratch);
    return lookFromDirection(dir.x,dir.y,dir.z);
  }
}

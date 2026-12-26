import { InputComponent, LocomotionEnvironment, Visibility, createSystem, type UIKit, type UIKitMLAsset } from '@iwsdk/core';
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
  loadHeritageContent,
  starCardByHip,
  type HeritageContent,
} from '../heritage-education/content.js';
import { M1CitySystem } from './m1-city-system.js';
import { speedLabel, speedValue } from '../quest-polish/quest-polish.js';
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
  private readonly actions=new Map<string,()=>void>();
  private lastActivateAt=0;
  public activate(id:string):boolean{
    const action=this.actions.get(id);
    if(action==null)return false;
    const now=performance.now();
    if(now-this.lastActivateAt<280)return true;
    this.lastActivateAt=now;
    action();
    return true;
  }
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
  private fpsFrames=0;
  private fpsStamp=0;
  private menuStack:string[]=['home'];
  private lastPoint='';
  private readonly menuPages=['home','sky','epoch','layers','clock','appearance','precession','stars','starDetails','starObservation','starScience','starSources','zij','research','instruments','meridian','experiments','measurements','quiz','tour','places','city','settings','audio','comfort'] as const;
  private readonly menuTitles:Record<string,string>={home:'Uluğ Bey VR',sky:'Gökyüzü',epoch:'Gözlem zamanı',layers:'Gök katmanları',clock:'Zaman kontrolü',appearance:'Gökyüzü görünümü',precession:'Presesyon ve farklar',stars:'Yıldızlar',starDetails:'Yıldız bilgileri',starObservation:'Gözlem konumları',starScience:'Bilimsel karşılaştırma',starSources:'Kaynak ve yöntem',zij:'Zîc kataloğu',research:'Bilimsel araştırma',instruments:'Gözlem aletleri',meridian:'Meridyen ölçümü',experiments:'Deneyler',measurements:'Ölçüm defteri',quiz:'Bilgi yoklama',tour:'Rehberli tur',places:'Rasathaneyi keşfet',city:'Semerkant sokakları',settings:'Ayarlar',audio:'Ses',comfort:'VR konforu'};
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
  private audio():M1AudioSystem|undefined{return this.world.getSystem(M1AudioSystem)??undefined;}
  private playClip(path:string):void{
    this.lastClip=path;
    const ok=this.audio()?.playNarration(path)===true;
    if(!ok)this.text('LabInfo','Ses kullanıcı hareketinden sonra açılır. Metin panelde duruyor.');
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
      this.text('TourInfo','Eğitim paketi yüklenemedi.');
    });
    const click=(id:string,cb:()=>void)=>{
      this.actions.set(id,cb);
      const e=p.getElementById(id);
      if(!e)return;
      const onClick=()=>{this.activate(id);};
      e.addEventListener('click',onClick);
      this.cleanupFuncs.push(()=>{
        e.removeEventListener('click',onClick);
        this.actions.delete(id);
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
      this.stateEntity()?.setValue(M1ExperienceState,'cityActive',id.startsWith('city-'));
    };
    click('Btn_Observe',()=>{go('observe');});
    click('Btn_West',()=>{go('west');});
    click('Btn_Table',()=>{go('table'); this.playInstrument('instrument_astrolabe'); this.text('ModeLabel','Uluğ Bey figürü yorumlayıcı rekonstrüksiyondur; tarihsel portre değildir.');});
    click('Btn_Entrance',()=>{go('entrance');});
    click('Btn_Meridian',()=>{go('meridian'); this.playInstrument('instrument_meridian');});
    click('Btn_ResetView',()=>{go('terrace-center');});
    click('Btn_CityWalk',()=>{this.world.getSystem(M1CitySystem)?.enter('spawn');});
    click('Btn_CityMarket',()=>{this.world.getSystem(M1CitySystem)?.enter('market');});
    click('Btn_CityNorth',()=>{this.world.getSystem(M1CitySystem)?.enter('north');});
    click('Btn_ReturnObservatory',()=>{go('terrace-center');});
    click('Btn_SpeedPrecise',()=>{this.setWalkSpeed('precision');});
    click('Btn_SpeedMedium',()=>{this.setWalkSpeed('medium');});
    click('Btn_SpeedNormal',()=>{this.setWalkSpeed('normal');});
    click('Btn_RecenterPanel',()=>{
      const token=(this.stateEntity()?.getValue(M1ExperienceState,'panelRecenter')??0)+1;
      this.stateEntity()?.setValue(M1ExperienceState,'panelRecenter',token);
    });
    click('Btn_ResetAstrolabe',()=>{this.world.getSystem(M1AstrolabeSystem)?.reset();});
    click('Btn_SkyOnly',()=>{const turningOn=!this.skyOnlyOn();if(turningOn){const point=this.stateEntity()?.getValue(M1ExperienceState,'observationPoint');if(point!=='observe'&&point!=='terrace-center'&&point!=='west')go('observe');}this.setSkyOnly(turningOn);});
    click('Btn_CartDown',()=>{this.cartHint='';this.setCart(this.cartAltitude-1);});
    click('Btn_CartUp',()=>{this.cartHint='';this.setCart(this.cartAltitude+1);});
    click('Btn_Transit',()=>{
      const star=sky()?.selectedStar();if(!star){this.cartHint='Önce bir yıldız seçin.';return;}
      const t=upperCulmination(star);
      this.cartHint=`Üst meridyen geçişi: ${t.altDeg.toFixed(2)} derece, ${t.south?'güney':'kuzey'}. ${t.measurable?'Alete ayarlandı.':'Aletin güney 19-80 derece aralığı dışında.'}`;
      if(t.measurable)this.setCart(t.altDeg);
    });
    click('Btn_Zij',()=>{void this.showZij();});
    click('Btn_Sources',()=>{
      const presets=this.content?.sitePresets??[];
      const site=presets.map((item)=>`${item.label}: ${item.latitudeDeg} K, ${item.longitudeDeg} D, ${item.elevationM} m`).join(' | ');
      this.text('SourceInfo',`ICOMOS/IAU 2010 | Zotti-Mozaffari 2020 | UNESCO 603 | HYG 4.4 | Zîc Verbunt & van Gent 2012 / VizieR. Mimari yaklaşık rekonstrüksiyon. Gök motoru referans konumu ${M1_OBSERVATION.latitudeDeg} K / ${M1_OBSERVATION.longitudeDeg} D kullanır. ${site}`);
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
    click('Btn_Fps',()=>{
      const next=this.stateEntity()?.getValue(M1ExperienceState,'fpsVisible')!==true;
      this.stateEntity()?.setValue(M1ExperienceState,'fpsVisible',next);
    });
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
      this.text('LabInfo',s.magnifyDifferences?'Fark halkaları 5 kat büyütülür. Gerçek koordinat değişmez. Ölçek: 5x.':'Büyütme kapalı. Koordinatlar gerçek gök konumudur.');
    });
    click('Btn_MilkyWay',()=>{const s=sky();if(!s)return;s.showMilkyWay=!s.showMilkyWay;this.stateEntity()?.setValue(M1ExperienceState,'showMilkyWay',s.showMilkyWay);s.refreshLayers();});
    click('Btn_Atmosphere',()=>{const s=sky();if(!s)return;s.showAtmosphere=!s.showAtmosphere;this.stateEntity()?.setValue(M1ExperienceState,'showAtmosphere',s.showAtmosphere);});
    click('Btn_Light',()=>{
      const s=sky();if(!s)return;
      s.lightPollution=s.lightPollution>=0.3?0.05:s.lightPollution+0.1;
      this.stateEntity()?.setValue(M1ExperienceState,'lightPollution',s.lightPollution);
      this.text('LabInfo',`Işık kirliliği görsel katman: ${s.lightPollution.toFixed(2)}. Yıldız koordinatları değişmez.`);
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
        this.stateEntity()?.setValue(M1ExperienceState,'selectedStarInfo',s.selectionInfo(polaris.id));
      }
      this.text('LabInfo',`Presesyon gösterim interpolasyonu ${next.toFixed(2)}. 0=1437, 1=bugün. Bu fiziksel bir gözlem gecesi değildir. Polaris 1437’de kutupta değildir.`);
    });
    click('Btn_PrevStar',()=>{this.stepFeatured(-1);});
    click('Btn_NextStar',()=>{this.stepFeatured(1);});
    click('Btn_SearchStar',()=>{
      const engine=sky();
      if(!engine)return;
      const named=engine.catalogStars().filter((star)=>Boolean(star.proper));
      if(named.length===0){this.text('StarInfo','Adı kayıtlı katalog yıldızı yok. Veri uydurulmadı.');return;}
      const current=engine.selectedId;
      const index=named.findIndex((star)=>star.id===current);
      const found=named[(index+1+named.length)%named.length];
      if(found==null)return;
      engine.setSelected(found.id);
      this.stateEntity()?.setValue(M1ExperienceState,'selectedStar',found.proper??found.bayer??`HYG ${found.id}`);
      this.stateEntity()?.setValue(M1ExperienceState,'selectedStarInfo',engine.selectionInfo(found.id));
    });
    click('Btn_PlayStar',()=>{
      const hip=sky()?.selectedStar()?.catalog.hip??null;
      const card=this.content==null?undefined:starCardByHip(this.content,hip);
      if(card==null){this.text('StarInfo','Bu yıldız için paket anlatımı yok.');return;}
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
      this.text('LabInfo',exp==null?'Deney paketi yok.':`${exp.title}. ${exp.instructions[0]??''} Önce bağımsız ölçüm.`);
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
      this.text('LabInfo',`${this.measurements.length} ölçüm CSV. n=${stats.n} ortalama=${stats.mean==null?'yok':stats.mean.toFixed(3)}.`);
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
      if(this.lastClip.length===0){this.text('LabInfo','Tekrarlanacak anlatım yok.');return;}
      this.playClip(this.lastClip);
    });
    click('Btn_Ambience',()=>{
      void this.audio()?.startAmbience().then((ok)=>{
        this.text('LabInfo',ok?'Ortam sesi açıldı. Anlatımda kısılır.':'Ortam sesi için önce sahneye dokunun.');
      });
    });
    click('Btn_TourPrev',()=>{this.stepTour(-1);});
    click('Btn_TourNext',()=>{this.stepTour(1);});
    click('Btn_TourStop',()=>{this.audio()?.stopNarration(); this.text('TourInfo','Anlatım durduruldu. Bölüm metni panelde duruyor.');});
    click('Btn_TourClose',()=>{this.audio()?.stopNarration(); this.stateEntity()?.setValue(M1ExperienceState,'experienceMode','free'); this.closeMenu();});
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
    nav('Nav_sky','sky');nav('Nav_stars','stars');nav('Nav_research','research');nav('Nav_tour','tour');nav('Nav_places','places');nav('Nav_settings','settings');nav('Nav_city','city');
    nav('Nav_epoch','epoch');nav('Nav_layers','layers');nav('Nav_clock','clock');nav('Nav_appearance','appearance');nav('Nav_precession','precession');
    nav('Nav_starDetails','starDetails');nav('Nav_zij','zij');nav('Nav_starObservation','starObservation');nav('Nav_starScience','starScience');nav('Nav_starSources','starSources');
    nav('Nav_starSourcesFromZij','starSources');nav('Nav_instruments','instruments');nav('Nav_meridian','meridian');nav('Nav_experiments','experiments');nav('Nav_measurements','measurements');
    nav('Nav_measurementsFromExp','measurements');nav('Nav_quiz','quiz');nav('Nav_audio','audio');nav('Nav_comfort','comfort');
    const launch=this.world.getSceneObject<UIKitMLAsset>('LaunchPanel');
    const show=launch?.getElementById('Btn_ShowMenus');
    if(show){
      const restore=()=>{this.openMenu();};
      this.actions.set('Btn_ShowMenus',restore);
      const onShow=()=>{this.activate('Btn_ShowMenus');};
      show.addEventListener('click',onShow);
      this.cleanupFuncs.push(()=>{
        show.removeEventListener('click',onShow);
        this.actions.delete('Btn_ShowMenus');
      });
    }
    this.menuStack=['home'];
    this.showMenuPage();
    this.closeMenu();
    this.setCart(this.cartAltitude);
    const stored=window.localStorage.getItem('ulugbey-walk-speed-v2')??'medium';
    this.setWalkSpeed(stored);
    this.ensureFpsOverlay();
  }
  private setWalkSpeed(id:string):void{
    const speed=id==='precision'||id==='medium'||id==='normal'?id:'medium';
    this.stateEntity()?.setValue(M1ExperienceState,'walkSpeed',speed);
    window.localStorage.setItem('ulugbey-walk-speed-v2',speed);
    this.text('LabInfo',`Yürüme hızı: ${speedLabel(speed)} · ${speedValue(speed).toFixed(1)} m/s.`);
  }
  private setPageDisplay(id:string,visible:boolean):void{
    const el=this.panel()?.getElementById(id) as {setProperties?:(props:{display:string})=>void}|undefined;
    el?.setProperties?.({display:visible?'flex':'none'});
  }
  private showMenuPage():void{
    const page=this.menuStack[this.menuStack.length-1]??'home';
    for(const id of this.menuPages)this.setPageDisplay(`Page_${id}`,id===page);
    this.text('MenuTitle',this.menuTitles[page]??'Uluğ Bey VR');
    if(page==='starScience'||page==='starObservation'){
      const sky=this.world.getSystem(M1SkySystem);
      const id=sky?.selectedId??null;
      const info=id==null||sky==null?'Önce bir yıldız seçin.':sky.selectionInfo(id);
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
  private openMenu():void{
    this.stateEntity()?.setValue(M1ExperienceState,'menusHidden',false);
    this.menuStack=['home'];
    this.showMenuPage();
    this.stateEntity()?.setValue(M1ExperienceState,'starPanelOpen',false);
    const token=(this.stateEntity()?.getValue(M1ExperienceState,'panelRecenter')??0)+1;
    this.stateEntity()?.setValue(M1ExperienceState,'panelRecenter',token);
    this.setNodeVisible('ObservePanel',true);
    this.setNodeVisible('LaunchPanel',false);
  }
  private closeMenu():void{
    this.stateEntity()?.setValue(M1ExperienceState,'menusHidden',true);
    this.setNodeVisible('ObservePanel',false);
    this.setNodeVisible('LaunchPanel',false);
  }
  private pollMenuToggle():void{
    const left=this.input.xr.gamepads.left;
    const pressed=left?.getButtonDown(InputComponent.X_Button)===true||left?.getButtonDown(InputComponent.Y_Button)===true;
    if(!pressed)return;
    if(this.skyOnlyOn()){
      this.setSkyOnly(false);
      this.openMenu();
      return;
    }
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
    if(!star){this.text('LabInfo','Önce bir yıldız seçin.');return;}
    if(star.altDeg<0){this.text('LabInfo','Seçili yıldız ufuk altı. Sahte konum kullanılmaz; zamanı değiştirin.');return;}
    const look=this.currentLook();
    const experiment=this.stateEntity()?.getValue(M1ExperienceState,'experimentIndex')??0;
    if(experiment===2){
      this.pendingObserved=this.cartAltitude;
      this.pendingQuantity='transit-altitude';
    }else if(experiment===3){
      this.pendingObserved=null;
      this.pendingQuantity='epoch-separation';
      this.stateEntity()?.setValue(M1ExperienceState,'measurementReady',true);
      this.text('LabInfo','Dönem deneyi ölçüm değildir. Hesabı göster ile 1437/bugün ayrımını kaydedin.');
      return;
    }else{
      this.pendingObserved=look.altDeg;
      this.pendingQuantity='altitude';
    }
    this.pendingSecondHip=null;
    this.stateEntity()?.setValue(M1ExperienceState,'measurementReady',true);
    this.text('LabInfo',`Bağımsız ölçüm kaydedildi: ${this.pendingObserved.toFixed(2)} derece. Hesap henüz gösterilmedi.`);
  }
  private recordSeparation():void{
    const star=this.world.getSystem(M1SkySystem)?.selectedStar();
    if(!star){this.text('LabInfo','Önce bir yıldız seçin.');return;}
    const look=this.currentLook();
    if(this.pairStarId==null||this.firstLook==null){
      this.pairStarId=star.catalog.id;
      this.pairHip=star.catalog.hip;
      this.firstLook=look;
      this.text('LabInfo','İlk bakış kaydedildi. İkinci yıldıza bakıp yeniden basın.');
      return;
    }
    const measured=separationFromLooks(this.firstLook,look);
    this.pendingObserved=measured;
    this.pendingQuantity='angular-separation';
    this.pendingSecondHip=star.catalog.hip;
    this.pairStarId=null;
    this.firstLook=null;
    this.stateEntity()?.setValue(M1ExperienceState,'measurementReady',true);
    this.text('LabInfo',`Bağımsız açısal ölçüm: ${measured.toFixed(2)} derece. Hesap henüz gösterilmedi.`);
  }
  private revealCalculated():void{
    if(this.stateEntity()?.getValue(M1ExperienceState,'measurementReady')!==true){
      this.text('LabInfo','Önce bağımsız ölçüm kaydedin. Hesaplanan değer ölçüm yerine yazılmaz.');
      return;
    }
    const star=this.world.getSystem(M1SkySystem)?.selectedStar();
    if(!star||star.catalog.hip==null){this.text('LabInfo','HIP kimlikli yıldız gerekli.');return;}
    const sky=this.world.getSystem(M1SkySystem);
    let comparison:Measurement['comparison']='measurement-vs-computed';
    const observed=this.pendingObserved;
    let reference=star.altDeg;
    if(this.pendingQuantity==='epoch-separation'){
      comparison='computed1437-vs-computedModern';
      const info=sky?.selectionInfo(star.catalog.id)??'';
      const match=info.match(/Dönem farkı ([0-9.]+) derece/)??info.match(/Donem farki ([0-9.]+) derece/);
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
      this.text('LabInfo',`Dönem farkı ${reference.toFixed(3)} derece. Bu ölçüm hatası değildir.`);
      return;
    }
    if(observed==null){
      this.text('LabInfo','Kayıtlı bağımsız ölçüm yok.');
      return;
    }
    if(this.pendingQuantity==='transit-altitude'){
      reference=upperCulmination(star).altDeg;
    }
    if(this.pendingQuantity==='angular-separation'){
      const first=sky?.catalogStars().find((item)=>item.hip===this.pairHip);
      if(first==null){
        this.text('LabInfo','İlk yıldız katalogda yok; hesap uydurulmadı.');
        return;
      }
      const a=sky?.selectedStar();
      sky?.setSelected(first.id);
      const firstStar=sky?.selectedStar();
      if(a!=null)sky?.setSelected(a.catalog.id);
      if(firstStar==null){
        this.text('LabInfo','Hesaplanan ayrım için iki yıldız gerekli.');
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
  private async showZij():Promise<void>{
    const star=this.world.getSystem(M1SkySystem)?.selectedStar();
    if(!star||star.catalog.hip===null){this.text('ZijInfo','Önce HIP kimlikli bir yıldız seçin.');return;}
    if(this.zijLoading)return;
    try{
      this.zijLoading=true;
      this.zij??=await loadZij();
      const rows=this.zij.filter(r=>r.hip===star.catalog.hip);
      const row=rows.find(r=>r.identityFlag===1||r.identityFlag===2)??rows[0];
      if(!row){this.text('ZijInfo','Bu HIP için doğrulanmış eşleşme yok.');return;}
      const sky=this.world.getSystem(M1SkySystem);
      const c=compareZij(row,star.catalog,sky?.comparisonFrame().historical);
      this.text('ZijInfo',`Zîc U${row.u} | kimlik ${row.identityFlag??'yok'} | kopya ${row.copied?'evet':'hayır'} | fark ${c.arcmin.toFixed(1)} yay-dakika | ${c.secure?'güvenli eşleşme':'belirsiz eşleşme'} | Verbunt ve van Gent. Bu ölçüm artığıdır; dönem farkından ayrıdır.`);
    }catch{this.text('ZijInfo','Belgeli Zîc veri dosyası bulunamadı; ölçüm üretilmedi.');}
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
      this.setNodeVisible('LaunchPanel',false);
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
    this.setNodeVisible('LaunchPanel',false);
    if(this.skyOnlyOn()){
      this.setNodeVisible('ObservePanel',false);
    }
    this.updateFpsOverlay();
    const touring=this.stateEntity()?.getValue(M1ExperienceState,'experienceMode')==='tour';
    this.setPageDisplay('Btn_ModeTour',!touring);
    this.setPageDisplay('ModeLabel',!touring);
    const state=this.stateEntity(),sky=this.world.getSystem(M1SkySystem);if(!state||!sky)return;
    const point=state.getValue(M1ExperienceState,'observationPoint')??'';
    if(point.length>0&&point!==this.lastPoint){
      if(this.lastPoint.length>0 && state.getValue(M1ExperienceState,'experienceMode')!=='tour')this.closeMenu();
      this.lastPoint=point;
    }
    const epoch=sky.epochLabel;if(epoch!==this.lastEpoch){this.lastEpoch=epoch;this.text('EpochLabel',epoch);}
    const name=state.getValue(M1ExperienceState,'selectedStar')||'Yıldız seçilmedi';
    const id=sky.selectedId;
    let info=id===null?'Yıldıza bakıp kontrolcü tetiğini kullanın.':sky.selectionInfo(id);
    const hip=sky.selectedStar()?.catalog.hip??null;
    const card=this.content==null?undefined:starCardByHip(this.content,hip);
    if(card!=null){
      const traditional=card.traditionalName==null?'':` | ${card.traditionalName}`;
      info=`${card.name}${traditional} | ${card.constellation}. ${card.description} ${info}`;
      if(sky.selectedStar()!=null && (sky.selectedStar()?.altDeg??0)<0){
        info=`${info} Ufuk altı: sahte işaret yok. Zamanı değiştirin.`;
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
      this.text('ModeLabel',mode==='research'?'Mod: Bilimsel araştırma':mode==='tour'?'Mod: Rehberli tur':'Mod: Serbest keşif');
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
        : section.text;
      if(tour!==this.lastTour){
        this.lastTour=tour;
        this.text('TourTitle', section==null ? 'Rehberli tur' : `${step+1}/4 ${section.title}`);
        this.text('TourInfo',tour);
      }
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
    this.stateEntity()?.setValue(M1ExperienceState,'selectedStarInfo',sky.selectionInfo(star.id));
  }
  private tourPoint(action:string):ObservationPointId{
    if(action==='meridian')return 'meridian';
    if(action==='compare'||action==='polaris')return 'observe';
    return 'observe';
  }
  private applyTour(step:number):void{
    const section=this.content?.tour[step];
    if(section==null){
      this.text('TourInfo',`Tur ${step+1}/4.`);
      return;
    }
    this.text('TourTitle',`${step+1}/4 ${section.title}`);
    this.text('TourInfo',section.text);
    this.fadeThen(()=>{
      const point=this.tourPoint(section.action);
      this.stateEntity()?.setValue(M1ExperienceState,'observationPoint',point);
      const token=(this.stateEntity()?.getValue(M1ExperienceState,'panelRecenter')??0)+1;
      this.stateEntity()?.setValue(M1ExperienceState,'panelRecenter',token);
      if(section.action==='compare')this.world.getSystem(M1SkySystem)?.setMode('compare');
      if(section.action==='polaris'){
        const sky=this.world.getSystem(M1SkySystem);
        const polaris=sky?.catalogStars().find((star)=>star.hip===11767);
        if(polaris&&sky){
          sky.setSelected(polaris.id);
          this.stateEntity()?.setValue(M1ExperienceState,'selectedStar','Polaris');
        }
      }
      window.setTimeout(()=>{this.playClip(section.audio);}, 420);
    });
  }
  private fadeThen(done:()=>void):void{
    let fade=document.getElementById('tour-fade') as HTMLDivElement|null;
    if(fade==null){
      fade=document.createElement('div');
      fade.id='tour-fade';
      fade.style.cssText='pointer-events:none;position:fixed;inset:0;z-index:19;opacity:0;transition:opacity 160ms linear;background:#091321';
      document.body.appendChild(fade);
    }
    fade.style.opacity='1';
    window.setTimeout(()=>{
      done();
      window.setTimeout(()=>{fade.style.opacity='0';}, 180);
    }, 180);
  }
  private ensureFpsOverlay():void{
    if(document.getElementById('fps-diag')!=null)return;
    const el=document.createElement('div');
    el.id='fps-diag';
    el.style.cssText='display:none;pointer-events:none;position:fixed;left:12px;top:12px;z-index:30;padding:8px 10px;background:#091321dd;color:#f3c889;font:16px sans-serif';
    document.body.appendChild(el);
  }
  private updateFpsOverlay():void{
    const el=document.getElementById('fps-diag');
    if(el==null)return;
    const on=this.stateEntity()?.getValue(M1ExperienceState,'fpsVisible')===true;
    el.style.display=on?'block':'none';
    if(!on)return;
    const now=performance.now();
    this.fpsFrames+=1;
    if(now-this.fpsStamp>=500){
      const fps=(this.fpsFrames*1000)/(now-this.fpsStamp);
      el.textContent=`FPS ${fps.toFixed(0)} · tanı, fiziksel kabul değildir`;
      this.fpsFrames=0;
      this.fpsStamp=now;
    }
  }
  private currentLook():{azDeg:number;altDeg:number}{
    const scratch=this.world.camera.position.clone();
    const dir=this.world.camera.getWorldDirection(scratch);
    return lookFromDirection(dir.x,dir.y,dir.z);
  }
}

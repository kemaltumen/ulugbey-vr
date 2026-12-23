/** Instantiate once. Call play/unlock from user gesture. Dispose on app/session teardown. */
export class HeritageAudio {
  private voice=new Audio();
  private ambient=new Audio();
  private muted=false;
  private volume=1;
  private sequence=0;
  private onEnded:(()=>void)|null=null;
  private narrationActive=false;
  private readonly baseUrl:string;
  public constructor(baseUrl:string) {
    this.baseUrl=baseUrl;
    this.voice.preload='metadata';
    this.ambient.preload='none';
    this.ambient.loop=true;
    this.voice.addEventListener('ended',this.handleEnd);
    this.voice.addEventListener('error',this.handleError);
    this.updateVolume();
  }
  private updateVolume() {
    this.voice.volume=this.muted?0:this.volume;
    this.ambient.volume=this.muted?0:(this.narrationActive?0.09:0.32)*this.volume;
  }
  private handleEnd=()=> {
    this.narrationActive=false;this.updateVolume();
    const cb=this.onEnded;this.onEnded=null;cb?.();
  };
  private handleError=()=> {this.onEnded=null;this.narrationActive=false;this.updateVolume()};
  private resolve(path:string):string {
    if (!/^audio\/[a-z0-9_]+\.mp3$/.test(path)) throw new Error('Bilinmeyen ses yolu');
    return new URL(path,this.baseUrl).href;
  }
  /** Returns false on blocked playback; UI should still show text and a retry button. */
  public async play(path:string,onEnded?:()=>void):Promise<boolean> {
    this.stopNarration();
    const token=this.sequence;
    this.voice.src=this.resolve(path);this.onEnded=onEnded??null;
    this.narrationActive=true;this.updateVolume();
    try{await this.voice.play();return token===this.sequence}
    catch{if(token===this.sequence)this.handleError();return false}
  }
  public pause():void {this.voice.pause();this.narrationActive=false;this.updateVolume()}
  public async resume():Promise<boolean>{
    if(!this.voice.getAttribute('src'))return false;
    this.narrationActive=true;this.updateVolume();
    try{await this.voice.play();return true}
    catch{this.narrationActive=false;this.updateVolume();return false}
  }
  public stopNarration():void{
    this.sequence++;this.onEnded=null;this.voice.pause();this.voice.removeAttribute('src');this.narrationActive=false;this.updateVolume();
  }
  public async startAmbience(path='audio/night_ambience.mp3'):Promise<boolean>{
    this.ambient.src=this.resolve(path);
    try{await this.ambient.play();return true}catch{return false}
  }
  public stopAmbience():void {this.ambient.pause()}
  public setMuted(muted:boolean):void{this.muted=muted;this.updateVolume()}
  public setVolume(value:number):void{if(Number.isFinite(value)){this.volume=Math.max(0,Math.min(1,value));this.updateVolume()}}
  public dispose():void{
    this.stopNarration();this.stopAmbience();
    this.voice.load();
    this.ambient.removeAttribute('src');this.ambient.load();
    this.voice.removeEventListener('ended',this.handleEnd);this.voice.removeEventListener('error',this.handleError);
  }
}

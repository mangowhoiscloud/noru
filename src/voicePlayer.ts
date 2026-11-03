export interface VoiceAudio {
 src:string; currentTime:number; volume:number; preload:string;
 onended:((event:Event)=>unknown)|null; onerror:((event:Event|string)=>unknown)|null;
 play:()=>Promise<void>; pause:()=>void;
}
type Clip={id:string;expires:number};

/** One channel, bounded queue, and generation guards for late media callbacks. */
export class VoicePlayer {
 private queue:Clip[]=[];
 private generation=0;
 private active:string|null=null;
 private enabled=true;
 private audio:VoiceAudio;
 private failed:(message:string)=>void;
 private changed:(playing:boolean)=>void;
 private now:()=>number;
 constructor(audio:VoiceAudio,failed:(message:string)=>void,changed:(playing:boolean)=>void,now=()=>Date.now()){
  this.audio=audio;this.failed=failed;this.changed=changed;this.now=now;
  audio.preload='auto';audio.volume=.86;
 }
 setEnabled(enabled:boolean){this.enabled=enabled;if(!enabled)this.stop();}
 stop(){
  this.generation++;this.queue=[];this.active=null;
  this.audio.onended=null;this.audio.onerror=null;this.audio.pause();
  this.changed(false);
 }
 say(ids:string[],{ambient=false,force=false}:{ambient?:boolean;force?:boolean}={}){
  if(!this.enabled&&!force)return;
  if(!ambient)this.stop();
  const expiry=this.now()+(ambient?8500:25000);
  for(const id of ids){if(id!==this.active&&!this.queue.some(c=>c.id===id))this.queue.push({id,expires:expiry});}
  this.queue=this.queue.slice(0,4);
  if(!this.active)this.next();
 }
 private next(){
  const clip=this.queue.shift();
  if(!clip){this.active=null;this.changed(false);return;}
  if(clip.expires<this.now()){this.next();return;}
  const generation=++this.generation;
  this.active=clip.id;this.audio.src=`/audio/noru-v1/${clip.id}.mp3`;this.audio.currentTime=0;
  const fail=(message:string)=>{if(generation!==this.generation)return;this.stop();this.failed(message);};
  this.audio.onended=()=>{if(generation!==this.generation)return;this.active=null;this.next();};
  this.audio.onerror=()=>fail('목소리를 불러오지 못했어요. 잠시 후 다시 들어 주세요.');
  this.audio.play().then(()=>{if(generation===this.generation)this.changed(true);}).catch(()=>fail('목소리 듣기를 눌러 음성 안내를 시작해 주세요.'));
 }
}

import {useEffect,useRef,useState} from 'react';
import manifest from '../public/audio/noru-v1/manifest.json';
import {VoicePlayer} from './voicePlayer';
import {chooseRecognition,type Alternative} from './voiceRecognition';
export type VoiceCue=keyof typeof manifest.cues;
export const cueText=(cue:VoiceCue)=>manifest.cues[cue].text;
interface Recognition {
 lang:string;continuous:boolean;interimResults:boolean;maxAlternatives:number;
 onresult:((e:{results:ArrayLike<ArrayLike<Alternative>>})=>void)|null;
 onerror:((e:{error:string})=>void)|null;onend:(()=>void)|null;
 start:()=>void;stop:()=>void;abort:()=>void;
}
declare global {interface Window {
 SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition;
 NoruNative?:{speak:(text:string)=>void;listen:()=>void;stopListening:()=>void;requestNavigationState?:()=>void};
 noruVoiceResult?:(text:string)=>void;noruVoiceError?:(text:string)=>void;
}}
export function useVoice(onCommand:(text:string)=>void,enabled:boolean){
 const [listening,setListening]=useState(false),[playing,setPlaying]=useState(false),[error,setError]=useState(''),[heard,setHeard]=useState('');
 const recognizer=useRef<Recognition|null>(null),callback=useRef(onCommand),player=useRef<VoicePlayer|null>(null),hearing=useRef(false),generation=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 callback.current=onCommand;
 const supported=!!(window.SpeechRecognition||window.webkitSpeechRecognition||window.NoruNative);
 const clearTimer=()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;};
 function stopListening(){generation.current++;clearTimer();hearing.current=false;setListening(false);recognizer.current?.abort();recognizer.current=null;window.NoruNative?.stopListening();}
 function accept(text:string){setHeard(text);callback.current(text);}
 useEffect(()=>{
  player.current=new VoicePlayer(new Audio(),setError,setPlaying);player.current.setEnabled(enabled);
  window.noruVoiceResult=(text)=>{if(!hearing.current)return;stopListening();accept(text);};
  window.noruVoiceError=(text)=>{stopListening();setError(text);};
  return()=>{generation.current++;clearTimer();hearing.current=false;recognizer.current?.abort();window.NoruNative?.stopListening();player.current?.stop();delete window.noruVoiceResult;delete window.noruVoiceError;};
 },[]);
 useEffect(()=>{player.current?.setEnabled(enabled);},[enabled]);
 function say(cue:VoiceCue|VoiceCue[],options:{ambient?:boolean;force?:boolean}={}){
  if(hearing.current)return;
  setError('');player.current?.say(Array.isArray(cue)?cue:[cue],options);
 }
 function stop(){player.current?.stop();}
 function listen(){
  if(hearing.current){stopListening();return;}
  setError('');stop();const epoch=++generation.current;
  if(window.NoruNative){hearing.current=true;setListening(true);window.NoruNative.listen();timer.current=setTimeout(()=>{if(generation.current===epoch){stopListening();setError('목소리가 들리지 않았어요. 다시 말씀해 주세요.');}},16000);return;}
  const C=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!C){setError('이 브라우저에서는 마이크를 사용할 수 없어요. 아래 명령으로 체험해 주세요.');return;}
  const r=new C();recognizer.current=r;r.lang='ko-KR';r.continuous=false;r.interimResults=false;r.maxAlternatives=3;
  let pending:string|undefined;
  const finish=()=>{if(epoch!==generation.current)return;generation.current++;clearTimer();hearing.current=false;setListening(false);recognizer.current=null;if(pending)accept(pending);};
  r.onresult=e=>{
   if(epoch!==generation.current)return;
   const result=chooseRecognition(Array.from(e.results[0]));
   if(result)pending=result;else setError('잘 듣지 못했어요. 짧게 한 번 더 말씀해 주세요.');
   r.stop();clearTimer();timer.current=setTimeout(()=>{r.abort();finish();},1000);
  };
  r.onerror=e=>{if(epoch!==generation.current||e.error==='aborted')return;pending=undefined;setError(e.error==='not-allowed'?'브라우저에서 마이크 사용을 허용해 주세요.':e.error==='no-speech'?'목소리가 들리지 않았어요. 다시 말씀해 주세요.':e.error==='network'?'음성 인식 서비스에 연결하지 못했어요. 아래 명령으로 체험해 주세요.':'음성 인식을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.');finish();};
  r.onend=finish;
  try{hearing.current=true;setListening(true);r.start();timer.current=setTimeout(()=>{if(epoch===generation.current){stopListening();setError('목소리가 들리지 않았어요. 다시 말씀해 주세요.');}},15000);}catch{stopListening();setError('마이크가 준비되지 않았어요. 잠시 후 다시 시도해 주세요.');}
 }
 return {listen,listening,playing,error,heard,say,stop,supported};
}

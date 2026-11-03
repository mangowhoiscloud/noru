import { useEffect, useRef, useState } from 'react';
interface Recognition {lang:string;continuous:boolean;interimResults:boolean;onresult:((e:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onerror:((e:{error:string})=>void)|null;onend:(()=>void)|null;start:()=>void;abort:()=>void;}
declare global {interface Window {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition;NoruNative?:{speak:(text:string)=>void;listen:()=>void;stopListening:()=>void};noruVoiceResult?:(text:string)=>void;noruVoiceError?:(text:string)=>void;}}
export function useVoice(onCommand:(text:string)=>void,enabled:boolean){
 const [listening,setListening]=useState(false);const [error,setError]=useState('');const [heard,setHeard]=useState('');const recognizer=useRef<Recognition|null>(null);const callback=useRef(onCommand);callback.current=onCommand;const voices=useRef<SpeechSynthesisVoice[]>([]);
 const supported=!!(window.SpeechRecognition||window.webkitSpeechRecognition||window.NoruNative);
 useEffect(()=>{const synth=window.speechSynthesis;const refresh=()=>{voices.current=synth?.getVoices()||[];};refresh();synth?.addEventListener('voiceschanged',refresh);window.noruVoiceResult=(text)=>{setListening(false);setHeard(text);callback.current(text);};window.noruVoiceError=(text)=>{setListening(false);setError(text);};return()=>{synth?.removeEventListener('voiceschanged',refresh);recognizer.current?.abort();delete window.noruVoiceResult;delete window.noruVoiceError;window.speechSynthesis?.cancel();};},[]);
 function speak(text:string,force=false){if(!enabled&&!force)return;if(window.NoruNative){window.NoruNative.speak(text);return;}if(!window.speechSynthesis)return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='ko-KR';u.rate=.98;u.pitch=1;u.onerror=(e)=>{if(e.error!=='interrupted'&&e.error!=='canceled')setError('음성 출력을 사용할 수 없어요. 화면에서 실행 결과를 확인해 주세요.');};const candidates=(voices.current.length?voices.current:window.speechSynthesis.getVoices()).filter(v=>v.lang.startsWith('ko'));const quality=(v:SpeechSynthesisVoice)=>/premium|enhanced|siri/i.test(v.name)?30:/google/i.test(v.name)?20:v.default?10:0;const v=candidates.sort((a,b)=>quality(b)-quality(a))[0];if(v)u.voice=v;window.speechSynthesis.speak(u);}
 function listen(){
  if(listening){recognizer.current?.abort();window.NoruNative?.stopListening();setListening(false);return;}
  setError('');window.speechSynthesis?.cancel();
  if(window.NoruNative){setListening(true);window.NoruNative.listen();return;}
  const C=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!C){setError('이 브라우저는 음성 인식을 지원하지 않아요. 정차 후 아래 명령으로 체험할 수 있어요.');return;}
  const r=new C();recognizer.current=r;r.lang='ko-KR';r.continuous=false;r.interimResults=false;
  r.onresult=e=>{const t=e.results[0][0].transcript;setHeard(t);callback.current(t);};
  r.onerror=e=>setError(e.error==='not-allowed'?'마이크 사용이 허용되지 않았어요. 브라우저의 마이크 권한을 확인해 주세요.':e.error==='no-speech'?'목소리가 들리지 않았어요. 다시 말씀해 주세요.':e.error==='network'?'음성 인식 서비스에 연결하지 못했어요. 정차 후 명령 체험을 이용해 주세요.':'음성 인식을 시작할 수 없어요. 정차 후 명령 체험을 이용해 주세요.');
  r.onend=()=>setListening(false);
  try{r.start();setListening(true);}catch{setListening(false);setError('마이크가 준비되지 않았어요. 잠시 후 다시 시도해 주세요.');}
 }
 return {listen,listening,error,heard,speak,supported};
}

import {useEffect,useState} from 'react';
import {freshNativeGuidance,type NativeNavigation} from './navigation';
export function useNativeNavigation(){
 const [state,setState]=useState<NativeNavigation|null>(null),[now,setNow]=useState(Date.now());
 useEffect(()=>{
  if(!window.NoruNative?.requestNavigationState)return;
  const receive=(e:Event)=>{const data=(e as CustomEvent).detail;if(data?.source!=='pleos'||typeof data.connected!=='boolean'||!Number.isFinite(data.updatedAt))return;const next={...data};if(next.tbt&&!Array.isArray(next.tbt.items))delete next.tbt;setState(next);setNow(Date.now());};
  const request=()=>{setNow(Date.now());if(!document.hidden)window.NoruNative?.requestNavigationState?.();};
  window.addEventListener('noru:navigation',receive);request();const timer=setInterval(request,5000);
  return()=>{clearInterval(timer);window.removeEventListener('noru:navigation',receive);};
 },[]);
 return {state,live:freshNativeGuidance(state,now),supported:!!window.NoruNative?.requestNavigationState};
}

import {useCallback,useEffect,useRef,useState} from 'react';

declare global {interface Window {__NORU_OFFLINE__?:boolean;}}
interface InstallPrompt extends Event {prompt:()=>Promise<{outcome:'accepted'|'dismissed'}>;}
type CacheStatus={ready:boolean;version?:string};
const standalone=()=>matchMedia('(display-mode: standalone)').matches||(navigator as Navigator&{standalone?:boolean}).standalone===true;

function askWorker(worker:ServiceWorker,type:string):Promise<CacheStatus>{
 return new Promise((resolve,reject)=>{
  const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(Error('저장을 확인하지 못했어요.'));},type==='PREPARE_OFFLINE'?30000:4000);
  channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data);};
  worker.postMessage({type},[channel.port2]);
 });
}

export function usePwa(){
 const [online,setOnline]=useState(()=>navigator.onLine&&!window.__NORU_OFFLINE__);
 const [offlineReady,setOfflineReady]=useState(false),[saving,setSaving]=useState(true),[error,setError]=useState('');
 const [installed,setInstalled]=useState(standalone),[installPrompt,setInstallPrompt]=useState<InstallPrompt|null>(null),[updateReady,setUpdateReady]=useState(false);
 const registration=useRef<ServiceWorkerRegistration|null>(null),reloadAfterUpdate=useRef(false);
 const supported='serviceWorker' in navigator&&window.isSecureContext&&!window.NoruNative;
 const checkConnection=useCallback(async()=>{
  if(!navigator.onLine){setOnline(false);return false;}
  try{const r=await fetch('/online.txt',{cache:'no-store',signal:AbortSignal.timeout(3500)});const ok=r.ok&&(await r.text()).trim()==='noru-online-v1';setOnline(ok);return ok;}catch{setOnline(false);return false;}
 },[]);
 useEffect(()=>{
  const off=()=>setOnline(false),on=()=>void checkConnection(),visible=()=>{if(!document.hidden)void checkConnection();};
  window.addEventListener('offline',off);window.addEventListener('online',on);document.addEventListener('visibilitychange',visible);
  if(window.__NORU_OFFLINE__)void checkConnection();
  return()=>{window.removeEventListener('offline',off);window.removeEventListener('online',on);document.removeEventListener('visibilitychange',visible);};
 },[checkConnection]);
 useEffect(()=>{if(online)return;const timer=setInterval(()=>{if(!document.hidden)void checkConnection();},30000);return()=>clearInterval(timer);},[online,checkConnection]);
 useEffect(()=>{
  const prompt=(e:Event)=>{e.preventDefault();setInstallPrompt(e as InstallPrompt);};
  const done=()=>{setInstalled(true);setInstallPrompt(null);};
  const display=matchMedia('(display-mode: standalone)'),change=()=>setInstalled(standalone());
  window.addEventListener('beforeinstallprompt',prompt);window.addEventListener('appinstalled',done);display.addEventListener('change',change);
  return()=>{window.removeEventListener('beforeinstallprompt',prompt);window.removeEventListener('appinstalled',done);display.removeEventListener('change',change);};
 },[]);
 useEffect(()=>{
  if(!supported||import.meta.env.DEV){setSaving(false);return;}
  let alive=true;
  const ready=async(worker:ServiceWorker)=>{try{const s=await askWorker(worker,'CACHE_STATUS');if(alive){setOfflineReady(s.ready);setSaving(false);if(s.ready)setError('');}}catch{if(alive){setSaving(false);setError('마당 저장을 확인하지 못했어요. 연결 후 다시 저장해 주세요.');}}};
  const changed=()=>{if(reloadAfterUpdate.current){location.reload();return;}if(navigator.serviceWorker.controller)void ready(navigator.serviceWorker.controller);};
  navigator.serviceWorker.addEventListener('controllerchange',changed);
  void navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).then(reg=>{
   if(!alive)return;registration.current=reg;setUpdateReady(!!reg.waiting);
   if(reg.active)void ready(reg.active);
   const watch=()=>{const worker=reg.installing;if(!worker)return;worker.addEventListener('statechange',()=>{if(!alive)return;if(worker.state==='installed'){if(navigator.serviceWorker.controller)setUpdateReady(!!reg.waiting);else void navigator.serviceWorker.ready.then(r=>{if(r.active)void ready(r.active);});}if(worker.state==='redundant'){setSaving(false);setError('오프라인 저장이 중단됐어요. 연결 후 다시 시도해 주세요.');}});};
   reg.addEventListener('updatefound',watch);watch();
  }).catch(()=>{if(alive){setSaving(false);setError('오프라인 저장을 시작하지 못했어요. 연결을 확인해 주세요.');}});
  return()=>{alive=false;navigator.serviceWorker.removeEventListener('controllerchange',changed);};
 },[supported]);
 async function prepareOffline(){
  if(!supported)return;setSaving(true);setError('');
  try{const reg=registration.current??await navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'});registration.current=reg;const active=reg.active??(await navigator.serviceWorker.ready).active;if(!active)throw Error('worker');const status=await askWorker(active,'PREPARE_OFFLINE');setOfflineReady(status.ready);if(!status.ready)throw Error('cache');}catch{setError('저장을 마치지 못했어요. 인터넷 연결 후 다시 시도해 주세요.');}finally{setSaving(false);}
 }
 async function install(){if(!installPrompt)return;const prompt=installPrompt;setInstallPrompt(null);try{await prompt.prompt();}catch{setError('브라우저 메뉴에서 홈 화면에 추가를 선택해 주세요.');}}
 function update(){if(!registration.current?.waiting)return;reloadAfterUpdate.current=true;registration.current.waiting.postMessage({type:'SKIP_WAITING'});}
 return{online,offlineReady,saving,error,installed,canInstall:!!installPrompt,updateReady,supported,install,update,prepareOffline,checkConnection};
}
export type PwaState=ReturnType<typeof usePwa>;

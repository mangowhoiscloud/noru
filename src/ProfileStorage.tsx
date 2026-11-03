import {useEffect,useRef,useState} from 'react';
import {Download,UploadSimple,ShieldCheck} from '@phosphor-icons/react';
import {importProfile,levelOf,type Profile} from './domain';

export default function ProfileStorage({profile,onExport,onRestore}:{profile:Profile;onExport:()=>void;onRestore:(profile:Profile)=>boolean}){
 const input=useRef<HTMLInputElement>(null),[pending,setPending]=useState<Profile|null>(null),[error,setError]=useState(''),[message,setMessage]=useState(''),[persistent,setPersistent]=useState(false);
 const canProtect=typeof navigator.storage?.persist==='function';
 useEffect(()=>{let active=true;void navigator.storage?.persisted?.().then(value=>{if(active)setPersistent(value);}).catch(()=>{});return()=>{active=false;};},[]);
 async function read(file?:File){
  setPending(null);setError('');setMessage('');if(!file)return;
  if(file.size>1024*1024){setError('1MB 이하의 노루 기록 파일을 선택해 주세요.');return;}
  try{setPending(importProfile(await file.text()));}catch(e){setError(e instanceof Error?e.message:'기록 파일을 읽지 못했어요.');}
 }
 async function protect(){try{const granted=await navigator.storage.persist();setPersistent(granted);setMessage(granted?'브라우저가 저장 공간 보호를 허용했어요.':'자동 저장은 계속됩니다. 기록 파일도 함께 보관해 주세요.');}catch{setMessage('자동 저장은 계속됩니다. 기록 파일도 함께 보관해 주세요.');}}
 function restore(){if(!pending)return;if(onRestore(pending)){setPending(null);setMessage('저장한 친구와 여정을 불러왔어요.');}else setError('기록을 저장하지 못했어요. 현재 기록은 그대로 유지됩니다.');}
 return <section className="profile-storage" aria-label="기록 보관과 복원">
  <h3><ShieldCheck size={22}/>로그인 없이 이어가기</h3>
  <p>친구와 여정은 이 브라우저에 자동으로 저장해요. 이름을 바꿔도 같은 기록으로 이어집니다.</p>
  <div className="profile-file-actions"><button className="text-button" onClick={onExport}><Download size={19}/>기록 파일 저장</button><button className="text-button" onClick={()=>input.current?.click()}><UploadSimple size={19}/>기록 불러오기</button></div>
  <input ref={input} type="file" accept=".json,application/json" aria-label="노루 기록 파일 선택" hidden onChange={e=>{void read(e.target.files?.[0]);e.target.value='';}}/>
  {pending&&<div className="profile-restore-preview" role="region" aria-label="불러올 기록 확인"><h4>{pending.name}의 기록</h4><p>Lv. {levelOf(pending.xp)} · 친구 {pending.captures.length}마리 · 여정 {pending.trips.length}회</p><p>현재 친구 {profile.captures.length}마리·여정 {profile.trips.length}회가 이 파일의 기록으로 바뀝니다. 현재 기록도 필요하면 먼저 파일로 저장해 주세요.</p><button className="primary-button" onClick={restore}>이 기록으로 이어가기</button><button className="text-button" onClick={()=>setPending(null)}>취소</button></div>}
  {error&&<p className="pwa-error" role="alert">{error}</p>}
  {message&&<p role="status">{message}</p>}
  {canProtect&&!persistent&&<button className="text-button protect-storage" onClick={()=>void protect()}><ShieldCheck size={19}/>저장 공간 보호 요청</button>}
  {persistent&&<p className="profile-protected"><ShieldCheck size={17}/>이 브라우저의 저장 공간 보호가 켜져 있어요.</p>}
  <p className="helper">다른 기기에서는 같은 파일을 불러오면 이어갈 수 있어요. 브라우저 데이터 삭제와 시크릿 모드에는 기록이 남지 않을 수 있어요.</p>
 </section>;
}

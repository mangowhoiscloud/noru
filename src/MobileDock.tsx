import {MagnifyingGlass,CrosshairSimple,MapTrifold,Tree,User,Microphone,Play,ArrowCounterClockwise} from '@phosphor-icons/react';

import type {RoutePlan} from './routePlan';
type Destination='journey'|'collection'|'profile';
interface Props {
 route:RoutePlan;onSearch:()=>void;
 offline?:boolean;
 completed:boolean;
 progress:number;
 captures:number;
 listening:boolean;
 panel:string|null;
 onOpen:(destination:Destination)=>void;
 onMap:()=>void;
 onStart:()=>void;
 onVoice:()=>void;
 onRecenter:()=>void;
}

export default function MobileDock({route,onSearch,offline=false,completed,progress,captures,listening,panel,onOpen,onMap,onStart,onVoice,onRecenter}:Props){
 return <>
  {!offline&&<><button className="mobile-destination" onClick={onSearch} aria-label="목적지 찾기"><MagnifyingGlass size={21}/>어디로 갈까요?</button><button className="mobile-recenter icon-button" aria-label="현재 위치로 돌아가기" onClick={onRecenter}><CrosshairSimple size={24}/></button>
  <section className="mobile-journey" aria-label="오늘의 여정">
   <button className="mobile-journey-summary" aria-label="여정 자세히 보기" onClick={()=>onOpen('journey')}>
    <span><strong>{completed?`${route.destination.name}에 도착했어요`:route.destination.name}</strong><small>{completed?'오늘의 만남을 마당에서 이어가요':progress>0?`여정 ${Math.round(progress*100)}% · 잠시 쉬는 중`:`${route.start.name} 출발 · ${(route.distance/1000).toFixed(1)}km · ${route.demoSeconds}초 시연`}</small></span>
    <span className="journey-more">상세</span>
   </button>
   <button className="primary-button" onClick={onStart}>{completed?<ArrowCounterClockwise size={20}/>:<Play size={18} weight="fill"/>}{completed?'다시 떠나기':progress>0?'드라이브 이어가기':'드라이브 시작'}</button>
  </section></>}
  <nav className={`mobile-nav ${offline?'offline-nav':''}`} aria-label="앱 메뉴">
   {!offline&&<button className={!panel?'active':''} aria-current={!panel?'page':undefined} onClick={onMap}><MapTrifold size={24} weight={!panel?'fill':'regular'}/><span>지도</span></button>}
   <button className={panel==='collection'?'active':''} aria-label={`마당 · 친구 ${captures}마리`} onClick={()=>onOpen('collection')}><Tree size={24} weight={panel==='collection'?'fill':'regular'}/><span>마당</span></button>
   <button className={panel==='profile'?'active':''} onClick={()=>onOpen('profile')}><User size={24}/><span>나의 여정</span></button>
   {!offline&&<button className={`mobile-voice ${listening?'listening':''}`} aria-label={listening?'음성 듣기 중지':'음성으로 말하기'} onClick={onVoice}><Microphone size={24} weight="fill"/><span>{listening?'듣는 중':'말하기'}</span></button>}
  </nav>
 </>;
}

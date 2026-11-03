import {Mountains,Leaf,Car,Pause,Play,ArrowCounterClockwise,ShieldCheck} from '@phosphor-icons/react';
import type {RoutePlan} from './routePlan';
import {FRIENDS} from './domain';

export default function JourneyCard({route,onSearch,completed,progress,moving,restricted,onStart,onStop,detail=false,onDetails}:{route:RoutePlan;onSearch:()=>void;completed:boolean;progress:number;moving:boolean;restricted:boolean;onStart:()=>void;onStop:()=>void;detail?:boolean;onDetails?:()=>void}){
 return <section className={`${detail?'journey-details':'journey-card'} ${completed?'arrived':''}`} aria-label="오늘의 여정">
  <div className="eyebrow"><span>{completed?'JOURNEY COMPLETE':'YOUR LITTLE JOURNEY'}</span><Mountains size={20}/></div>
  <div className="journey-heading"><div><h2>{completed?'잘 도착했어요.':route.destination.name}</h2><p>{completed?'여행의 끝에 작은 쉼 하나.':`${route.start.name}에서 출발`}</p></div><span className="route-badge"><Leaf size={23} weight="fill"/></span></div>
  <div className="journey-facts"><span><strong>{(route.distance/1000).toFixed(1)}</strong> km</span><i/><span><strong>{FRIENDS.length}</strong> 숲 친구</span><i/><span>약 <strong>{route.demoSeconds}</strong>초 시연</span></div>
  <div className="route-progress"><span style={{width:`${progress*100}%`}}/><div style={{left:`${Math.max(2,Math.min(98,progress*100))}%`}}><Car size={13} weight="fill"/></div></div>
  <div className="route-ends"><span>{route.start.name}</span><span>{completed?'도착':`${Math.round(progress*100)}%`}</span><span>{route.destination.name}</span></div>
  <button className="primary-button" onClick={moving?onStop:onStart} disabled={restricted}>{moving?<Pause size={22} weight="fill"/>:completed?<ArrowCounterClockwise size={22}/>:<Play size={20} weight="fill"/>}{moving?'정차 시연':completed?'다시 떠나기':progress>0?'드라이브 이어가기':'드라이브 시작'}</button>
  <button className="destination-entry" onClick={onSearch}>다른 곳으로 떠나기</button>
  <p className="demo-note"><ShieldCheck size={15}/> 실제 내비 안내가 아닌 모의 여정이에요.</p>
  {!detail&&onDetails&&<button className="journey-route-detail" onClick={onDetails}>경로 자세히 보기</button>}
 </section>;
}

import {useEffect,useRef,useState} from 'react';
import {DEFAULT_ROUTE,parseRouteResponse,type Place,type RoutePlan} from './routePlan';
import {searchPlaces} from './placeSearch';
import type {VoiceCue} from './voice';
export function useRoutePlanner(onApply:(route:RoutePlan)=>void,onCue:(cue:VoiceCue)=>void){
 const [origin,setOriginState]=useState<Place>(DEFAULT_ROUTE.start),originRef=useRef(origin),[query,setQuery]=useState(''),[target,setTarget]=useState<'origin'|'destination'>('destination'),[places,setPlaces]=useState<Place[]>([]),[busy,setBusy]=useState(false),[routing,setRouting]=useState(false),[error,setError]=useState(''),[searched,setSearched]=useState(false);
 const epoch=useRef(0),controller=useRef<AbortController|null>(null),nextDestination=useRef<string|null>(null),callbacks=useRef({onApply,onCue});callbacks.current={onApply,onCue};
 const cancel=()=>{epoch.current++;controller.current?.abort();setBusy(false);setRouting(false);setPlaces([]);setError('');setSearched(false);nextDestination.current=null;};
 const setOrigin=(place:Place)=>{originRef.current=place;setOriginState(place);};
 useEffect(()=>()=>{epoch.current++;controller.current?.abort();},[]);
 async function search(text:string,forTarget:'origin'|'destination'='destination',afterOrigin?:string){
  const q=text.trim();if(q.length<2){cancel();setError('장소 이름을 두 글자 이상 입력해 주세요.');return;}
  controller.current?.abort();const request=++epoch.current,abort=new AbortController();controller.current=abort;setQuery(q);setTarget(forTarget);setBusy(true);setRouting(false);setPlaces([]);setError('');setSearched(false);nextDestination.current=afterOrigin||null;callbacks.current.onCue('searching');
  try{const found=await searchPlaces(q,originRef.current.coordinate,abort.signal);if(request!==epoch.current)return;setPlaces(found);setSearched(true);callbacks.current.onCue(found.length?'search_found':'search_empty');}
  catch(e){if(request===epoch.current&&!(e instanceof DOMException&&e.name==='AbortError')){setError(e instanceof Error?e.message:'검색을 마치지 못했어요.');callbacks.current.onCue('route_error');}}
  finally{if(request===epoch.current)setBusy(false);}
 }
 async function choose(index:number){
  const place=places[index];if(!place||busy||routing){if(!place)setError('목록에 있는 장소 번호를 말씀해 주세요.');return;}
  if(target==='origin'){const then=nextDestination.current;setOrigin(place);setPlaces([]);setSearched(false);setQuery('');setTarget('destination');if(then)void search(then);else callbacks.current.onCue('origin_selected');return;}
  const start=originRef.current;controller.current?.abort();const request=++epoch.current,abort=new AbortController();controller.current=abort;setRouting(true);setError('');
  try{const r=await fetch('/api/route?'+new URLSearchParams({start:start.coordinate.join(','),end:place.coordinate.join(',')}),{signal:abort.signal}),data=await r.json();if(!r.ok)throw Error(data.error||'길을 찾지 못했어요.');const route=parseRouteResponse(data,start,place);if(request!==epoch.current)return;callbacks.current.onApply(route);setPlaces([]);setSearched(false);callbacks.current.onCue('route_ready');}
  catch(e){if(request===epoch.current&&!(e instanceof DOMException&&e.name==='AbortError')){setError(e instanceof Error?e.message:'길을 찾지 못했어요.');callbacks.current.onCue('route_error');}}
  finally{if(request===epoch.current)setRouting(false);}
 }
 return{origin,setOrigin,query,target,places,busy,routing,error,searched,search,choose,cancel};
}

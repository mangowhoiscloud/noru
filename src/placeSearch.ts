import {metersBetween,validCoordinate,type Place} from './routePlan.ts';
export function parsePlaces(data:any):Place[]{
 const places:Place[]=[];const labels:Record<string,string>={park:'공원',station:'역',bus_stop:'정류장',restaurant:'음식점',palace:'궁궐',museum:'박물관',cafe:'카페',attraction:'명소',parking:'주차장',subway_entrance:'역 출입구',entrance:'입구'};
 for(const f of Array.isArray(data?.features)?data.features:[]){const p=f.properties;if(!p||!validCoordinate(f.geometry?.coordinates)||typeof p.name!=='string')continue;const kind=labels[p.osm_value]||'장소',coordinate=f.geometry.coordinates;
  if(places.some(v=>v.name===p.name&&v.kind===kind&&metersBetween(v.coordinate,coordinate)<80))continue;
  places.push({id:[p.osm_type,p.osm_id,p.osm_value].join('-'),name:p.name.slice(0,160),coordinate,kind,address:[...new Set([p.state,p.city,p.district,p.locality,p.street,p.housenumber].filter(v=>typeof v==='string'&&v))].join(' ').slice(0,240)||p.country||''});
 }
 return places.sort((a,b)=>Number(['역 출입구','정류장'].includes(a.kind||''))-Number(['역 출입구','정류장'].includes(b.kind||''))).slice(0,5);
}
export async function searchPlaces(query:string,near:[number,number],signal?:AbortSignal){const r=await fetch('/api/places?'+new URLSearchParams({q:query,near:near.join(',')}),{signal});const data=await r.json();if(!r.ok)throw Error(data.error||'장소를 불러오지 못했어요.');return parsePlaces(data);}

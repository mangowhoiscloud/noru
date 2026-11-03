import original from './route.json' with {type:'json'};
import guidance from './route-guidance.json' with {type:'json'};
import {positionOnRoute,type Coordinate} from './domain.ts';

export interface Place {id:string;name:string;address:string;coordinate:Coordinate;kind?:string;}
export interface RouteStep {id:number;at:number;road:string;action:string;modifier:string;coordinate:Coordinate;distanceAt:number;elapsedSeconds:number;exit?:number;}
export interface RoutePlan {id:string;start:Place;destination:Place;coordinates:Coordinate[];distance:number;duration:number;demoSeconds:number;steps:RouteStep[];source:'saved'|'osrm';}
export const DEFAULT_ROUTE:RoutePlan={id:'samcheong-v1',start:{id:'anguk',name:'안국역',address:'서울 종로구',coordinate:original.coordinates[0] as Coordinate},destination:{id:'samcheong',name:'삼청공원',address:'서울 종로구 삼청동',coordinate:original.coordinates.at(-1) as Coordinate},coordinates:original.coordinates as Coordinate[],distance:original.distance,duration:original.duration,demoSeconds:48,steps:guidance.steps as RouteStep[],source:'saved'};
export const validCoordinate=(p:unknown):p is Coordinate=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=85;
export function routeMetrics(points:Coordinate[]){const y=(lat:number)=>180/Math.PI*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360)),lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],y(points[i][1])-y(points[i-1][1])));return lengths;}
export function metersBetween(a:Coordinate,b:Coordinate){return Math.hypot((a[0]-b[0])*Math.cos((a[1]+b[1])*Math.PI/360),a[1]-b[1])*111195;}
export function projectRoute(coordinate:Coordinate,points:Coordinate[],lengths=routeMetrics(points)){
 let best=Infinity,at=0;const cos=Math.cos(coordinate[1]*Math.PI/180),total=lengths.at(-1)||1;
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],x=(b[0]-a[0])*cos,y=b[1]-a[1],px=(coordinate[0]-a[0])*cos,py=coordinate[1]-a[1],t=Math.max(0,Math.min(1,(px*x+py*y)/(x*x+y*y||1))),d=Math.hypot(px-x*t,py-y*t);if(d<best){best=d;at=(lengths[i-1]+(lengths[i]-lengths[i-1])*t)/total;}}
 return {at,distance:best*111195};
}
export function parseRouteResponse(response:any,start:Place,destination:Place):RoutePlan{
 const r=response?.routes?.[0],coords=r?.geometry?.coordinates;
 if(response?.code!=='Ok'||!r||!Array.isArray(coords)||coords.length<2||coords.length>30000||!coords.every(validCoordinate)||!Number.isFinite(r.distance)||r.distance<20||r.distance>200000||!Number.isFinite(r.duration)||r.duration<=0)throw Error('이 구간의 자동차 길을 찾지 못했어요. 출발지와 목적지를 다시 골라 주세요.');
 const coordinates=coords.filter((p:Coordinate,i:number)=>!i||p[0]!==coords[i-1][0]||p[1]!==coords[i-1][1]) as Coordinate[];
 if(coordinates.length<2||metersBetween(coordinates[0],start.coordinate)>3000||metersBetween(coordinates.at(-1)!,destination.coordinate)>3000)throw Error('장소 가까이의 진입 도로를 찾지 못했어요. 근처 입구나 주차장을 골라 주세요.');
 const lengths=routeMetrics(coordinates),raw=r.legs?.flatMap((l:any)=>l.steps||[])||[];const steps:RouteStep[]=[];let elapsed=0,distance=0,vertex=0;
 for(const s of raw){if(!validCoordinate(s.maneuver?.location)||!Number.isFinite(s.distance)||!Number.isFinite(s.duration))throw Error('경로 안내 정보가 올바르지 않아요. 다시 찾아 주세요.');const m=s.maneuver,modifier=m.modifier||'',action=m.type==='depart'?'depart':m.type==='arrive'?'arrive':/roundabout|rotary/.test(m.type)?'roundabout':modifier==='uturn'?'uturn':modifier.includes('left')?'left':modifier.includes('right')?'right':'straight';let nearest=Infinity;for(let i=vertex;i<coordinates.length;i++){const d=metersBetween(m.location,coordinates[i]);if(d<nearest){nearest=d;vertex=i;}if(d<.01)break;}const at=lengths[vertex]/lengths.at(-1)!;
  if(!steps.length||action!=='depart')steps.push({id:steps.length,at:action==='depart'?0:action==='arrive'?1:Math.max(steps.at(-1)?.at||0,at),road:typeof s.name==='string'&&s.name?s.name:'연결 도로',action,modifier,coordinate:m.location,distanceAt:distance,elapsedSeconds:elapsed,...(Number.isInteger(m.exit)?{exit:m.exit}:{})});
  elapsed+=s.duration;distance+=s.distance;
 }
 if(steps.length<2||steps[0].action!=='depart'||steps.at(-1)?.action!=='arrive')throw Error('회전 안내가 빠진 경로예요. 다시 찾아 주세요.');
 return{id:crypto.randomUUID(),start,destination,coordinates,distance:r.distance,duration:r.duration,demoSeconds:Math.round(Math.max(30,Math.min(600,r.distance/(2343.2/48)))),steps,source:'osrm'};
}
export function restoreRoute(raw:string|null):RoutePlan{
 try{if(!raw||raw.length>2500000)return DEFAULT_ROUTE;const p=JSON.parse(raw) as RoutePlan;if(!p||typeof p.id!=='string'||!['saved','osrm'].includes(p.source)||!Array.isArray(p.coordinates)||p.coordinates.length<2||p.coordinates.length>30000||!p.coordinates.every(validCoordinate)||![p.distance,p.duration,p.demoSeconds].every(v=>Number.isFinite(v)&&v>0)||p.distance>200000||!Array.isArray(p.steps)||p.steps.length<2||p.steps.length>3000)return DEFAULT_ROUTE;
  for(const place of [p.start,p.destination])if(!place||typeof place.id!=='string'||typeof place.name!=='string'||place.name.length>200||typeof place.address!=='string'||place.address.length>500||(place.kind!==undefined&&typeof place.kind!=='string')||!validCoordinate(place.coordinate))return DEFAULT_ROUTE;
  let at=-1;for(const s of p.steps){if(!Number.isFinite(s.at)||s.at<at||s.at>1||s.at<0||!validCoordinate(s.coordinate)||typeof s.road!=='string'||typeof s.action!=='string'||![s.distanceAt,s.elapsedSeconds].every(v=>Number.isFinite(v)&&v>=0))return DEFAULT_ROUTE;at=s.at;}
  if(!(routeMetrics(p.coordinates).at(-1)!>0)||p.steps[0].action!=='depart'||p.steps.at(-1)?.action!=='arrive'||p.steps[0].at!==0||p.steps.at(-1)?.at!==1||p.demoSeconds<30||p.demoSeconds>600)return DEFAULT_ROUTE;return p;
 }catch{return DEFAULT_ROUTE;}
}
export function currentPlace(plan:RoutePlan,progress:number):Place{return progress<.001?plan.start:progress>=.999?plan.destination:{id:'drive-position',name:'지금 머무는 곳',address:plan.destination.name+' 가는 길',coordinate:positionOnRoute(plan.coordinates,routeMetrics(plan.coordinates),progress)};}

export type DestinationIntent={kind:'search';query:string;origin?:string}|{kind:'choose';index:number}|{kind:'cancel'}|{kind:'open'};
export function destinationIntent(text:string,choosing=false):DestinationIntent|null{
 const s=text.trim().replace(/[.!?。？！]+$/g,'').replace(/^(노루야|노루)[,\s]+/,'');const compact=s.replace(/\s/g,'');
 if(/^(검색취소|목적지취소|경로변경취소|취소|아니야)$/.test(compact))return{kind:'cancel'};
 if(choosing){const m=compact.match(/^(첫|한|두|둘|세|셋|네|넷|다섯|[1-5])(?:번째|번)(?:로|으로)?(?:가|가자|해|할게|선택|선택해|선택해줘|골라|골라줘|목적지로|출발해)?$/);if(m){const digits:Record<string,number>={첫:1,한:1,두:2,둘:2,세:3,셋:3,네:4,넷:4,다섯:5};return{kind:'choose',index:(digits[m[1]]||Number(m[1]))-1};}}
 if(!choosing&&/^(첫|한|두|둘|세|셋|네|넷|다섯|[1-5])(?:번째|번)(?:로|으로)?/.test(compact))return null;
 if(/^(목적지|갈곳)(검색|찾기|바꿔|변경|찾아줘)?$/.test(compact))return{kind:'open'};
 if(/다음길|다음회전|얼마나남|출발하지|가지마/.test(compact))return null;
 const pair=s.match(/^(.+?)에서\s*(.+?)(?:까지|으로|로)\s*(?:가자|가줘|가요|갈래|가고싶어|안내해줘|안내해|출발해|길찾아줘|경로찾아줘|가)?$/);
 if(pair)return{kind:'search',origin:pair[1].trim(),query:pair[2].trim()};
 const m=s.match(/^(.+?)(?:으로|로|까지)\s*(?:가자|가줘|가요|갈래|가고싶어|안내해줘|안내해|출발해|길찾아줘|경로찾아줘|가)$/)||s.match(/^(?:목적지\s*)?(.+?)\s*(?:검색해줘|검색해|검색|찾아줘|찾아봐|길찾아줘|경로찾아줘)$/);
 if(m&&m[1].trim().length>=2&&!/^(마당|우리집|지도|다음길|경로|목적지)$/.test(m[1].replace(/\s/g,'')))return{kind:'search',query:m[1].trim()};
 return null;
}

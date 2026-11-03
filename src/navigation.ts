import {DEFAULT_ROUTE,type RoutePlan} from './routePlan.ts';
const guidance=DEFAULT_ROUTE;
export const ROUTE_STEPS=guidance.steps;
export function trailGrowth(progress:number,at:number,distance:number){const d=(progress-at)*distance;const t=Math.max(0,Math.min(1,(d-13)/24));return t*t*(3-2*t);}
export type RouteAction='depart'|'left'|'right'|'straight'|'arrive'|'roundabout'|'uturn';
export function formatDistance(value:number){return value>=1000?`${(value/1000).toFixed(1)} km`:`${Math.max(0,Math.round(value/10)*10)} m`;}
export const turnLabel=(action:string,modifier='',exit?:number)=>action==='left'?(modifier==='slight left'?'왼쪽 길로':'좌회전'):action==='right'?(modifier==='slight right'?'오른쪽 길로':'우회전'):action==='roundabout'?(exit?`회전교차로 · ${exit}번째 출구`:'회전교차로'):action==='uturn'?'유턴':action==='arrive'?'목적지 도착':action==='depart'?'출발':'직진';
export function guidanceAt(progress:number,plan:RoutePlan=DEFAULT_ROUTE){
 const guidance=plan,ROUTE_STEPS=plan.steps;
 const p=Math.max(0,Math.min(1,progress)),index=ROUTE_STEPS.findIndex(s=>s.at>p+.0001),next=ROUTE_STEPS[index<0?ROUTE_STEPS.length-1:index],current=ROUTE_STEPS[Math.max(0,(index<0?ROUTE_STEPS.length:index)-1)];
 const fraction=Math.max(0,Math.min(1,(p-current.at)/(next.at-current.at||1))),elapsed=current.elapsedSeconds+(next.elapsedSeconds-current.elapsedSeconds)*fraction;
 return{next,current,nextDistance:Math.max(0,(next.at-p)*guidance.distance),remainingDistance:(1-p)*guidance.distance,travelledDistance:p*guidance.distance,remainingSeconds:p===1?0:Math.max(0,guidance.duration-elapsed),remainingDemoSeconds:Math.max(0,Math.ceil((1-p)*plan.demoSeconds)),arrived:p>=1};
}
export interface NativeNavigation {
 source:'pleos';connected:boolean;updatedAt:number;
 tbt?:{updatedAt:number;items:{type:string;description:string;distanceM:number}[]};
 destination?:{updatedAt:number;name:string;remainingDistanceM:number;remainingTimeSeconds:number};
 routeState?:{updatedAt:number;isRouting:boolean;naviMode:string};
 status?:{updatedAt:number;value:string};
 location?:{updatedAt:number;latitude:number;longitude:number;heading:number};
}
export function freshNativeGuidance(state:NativeNavigation|null,now=Date.now()){
 const fresh=(at?:number)=>typeof at==='number'&&Number.isFinite(at)&&now-at>=-1000&&now-at<20000;
 if(!state?.connected||!fresh(state.routeState?.updatedAt)||!state.routeState?.isRouting)return null;
 const next=fresh(state.tbt?.updatedAt)?state.tbt?.items.find(i=>Number.isFinite(i.distanceM)&&i.distanceM>=0&&typeof i.description==='string'):undefined;
 const destination=fresh(state.destination?.updatedAt)&&Number.isFinite(state.destination?.remainingDistanceM)&&state.destination!.remainingDistanceM>=0&&Number.isFinite(state.destination?.remainingTimeSeconds)&&state.destination!.remainingTimeSeconds>=0?state.destination:undefined;
 return{next,destination};
}

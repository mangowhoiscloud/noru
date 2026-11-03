import {test} from 'node:test';
import assert from 'node:assert/strict';
import {destinationIntent,parseRouteResponse,restoreRoute,DEFAULT_ROUTE,routeMetrics,type Place} from './routePlan.ts';
import {guidanceAt,trailGrowth} from './navigation.ts';
import {advanceDrive,positionOnRoute,parseProfile,freshProfile,completeTrip,importProfile} from './domain.ts';
import {parsePlaces} from './placeSearch.ts';
const start:Place={id:'a',name:'서울역',address:'서울',coordinate:[126.971,37.554]},end:Place={id:'b',name:'서울숲',address:'성동구',coordinate:[127.033,37.543]};
function response(){return{code:'Ok',routes:[{distance:7200,duration:930,geometry:{coordinates:[start.coordinate,[126.99,37.55],[127.01,37.54],end.coordinate]},legs:[{steps:[{name:'한강대로',distance:2400,duration:300,maneuver:{type:'depart',location:start.coordinate}},{name:'이태원로',distance:2400,duration:330,maneuver:{type:'turn',modifier:'left',location:[126.99,37.55]}},{name:'왕십리로',distance:2400,duration:300,maneuver:{type:'roundabout',exit:2,location:[127.01,37.54]}},{name:'공원 입구',distance:0,duration:0,maneuver:{type:'arrive',location:end.coordinate}}]}]}]};}
test('destination speech: Korean destinations, two-place routes and numbered choices',()=>{
 for(const text of ['서울숲으로 가자','서울숲으로 안내해줘','서울숲 찾아줘','노루야 서울숲으로 가자'])assert.deepEqual(destinationIntent(text),{kind:'search',query:'서울숲'});
 assert.deepEqual(destinationIntent('서울역에서 올림픽공원까지'),{kind:'search',origin:'서울역',query:'올림픽공원'});
 assert.deepEqual(destinationIntent('두 번째로 가자',true),{kind:'choose',index:1});assert.deepEqual(destinationIntent('3번 선택해 줘'.replace('해 줘','해줘'),true),{kind:'choose',index:2});
 assert.equal(destinationIntent('두 번째로 가자'),null);assert.equal(destinationIntent('마당으로 가자'),null);assert.equal(destinationIntent('출발하지 마'),null);assert.equal(destinationIntent('다음 길 알려줘'),null);
});
test('arbitrary route: road geometry, maneuver, duration and trail use the selected trip',()=>{
 const p=parseRouteResponse(response(),start,end);assert.equal(p.destination.name,'서울숲');assert.equal(p.distance,7200);assert.notEqual(p.demoSeconds,48);assert.equal(p.steps[2].action,'roundabout');assert.equal(p.steps[2].exit,2);assert.equal(p.steps[0].at,0);assert.equal(p.steps.at(-1)?.at,1);
 assert.equal(guidanceAt(.5,p).remainingDistance,3600);assert.equal(guidanceAt(.5,p).travelledDistance,3600);assert.equal(trailGrowth(.5,.5-38/p.distance,p.distance),1);assert.equal(trailGrowth(.5,.51,p.distance),0);
 assert.ok(Math.abs(advanceDrive(.5,.05,true,p.demoSeconds)-.5-.05/p.demoSeconds)<1e-10);assert.deepEqual(positionOnRoute(p.coordinates,routeMetrics(p.coordinates),1),end.coordinate);assert.deepEqual(restoreRoute(JSON.stringify(p)),p);
});
test('unavailable, malformed or distant snapped routes never silently fall back to Samcheong',()=>{
 for(const bad of [{code:'NoRoute'},null,{code:'Ok',routes:[]},(()=>{const r=response();r.routes[0].distance=200001;return r;})(),(()=>{const r=response();r.routes[0].geometry.coordinates[0]=[128,38];return r;})(),(()=>{const r=response();r.routes[0].legs[0].steps=[];return r;})()])assert.throws(()=>parseRouteResponse(bad,start,end));
 for(const raw of ['bad','null',JSON.stringify({...DEFAULT_ROUTE,coordinates:[[NaN,0],[0,0]]}),JSON.stringify({...DEFAULT_ROUTE,steps:[]})])assert.equal(restoreRoute(raw),DEFAULT_ROUTE);
});
test('a loop revisiting the same intersection keeps maneuver progress ordered',()=>{
 const r=response(),a=start.coordinate,b:[number,number]=[126.99,37.55],c:[number,number]=[127.01,37.54];r.routes[0].geometry.coordinates=[a,b,c,b,end.coordinate];r.routes[0].legs[0].steps=[{name:'시작',distance:100,duration:10,maneuver:{type:'depart',location:a}},{name:'다음',distance:100,duration:10,maneuver:{type:'turn',location:c}},{name:'되돌아온 교차로',distance:100,duration:10,maneuver:{type:'turn',location:b}},{name:'도착',distance:0,duration:0,maneuver:{type:'arrive',location:end.coordinate}}];const p=parseRouteResponse(r,start,end);assert.ok(p.steps[2].at>p.steps[1].at);
});
test('place choices keep a station and a park distinct, reject invalid coordinates and deduplicate nearby entrances',()=>{
 const feature=(name:string,value:string,id:number,coordinate= end.coordinate)=>({properties:{name,osm_type:'N',osm_id:id,osm_value:value,city:'서울특별시',district:'성동구'},geometry:{type:'Point',coordinates:coordinate}});
 const p=parsePlaces({features:[feature('서울숲','station',1),feature('서울숲','park',2),feature('서울숲','station',3),feature('잘못된 장소','park',4,[NaN,37])]});assert.equal(p.length,2);assert.equal(p[0].kind,'역');assert.equal(p[1].kind,'공원');assert.equal(p[1].address,'서울특별시 성동구');
});
test('selected destination survives profile file export and old files remain compatible',()=>{
 const p=completeTrip(freshProfile(),{id:'journey',date:'2026-11-03',distanceKm:7.2,minutes:15.5,friends:0,start:'서울역',destination:'서울숲'});assert.deepEqual(parseProfile(JSON.stringify(p)),p);
 const bad={...p,trips:[{...p.trips[0],destination:{unexpected:1}}]};assert.equal(parseProfile(JSON.stringify(bad)).trips[0].destination,undefined);assert.throws(()=>importProfile(JSON.stringify(bad)));
});

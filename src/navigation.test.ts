import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {guidanceAt,ROUTE_STEPS,trailGrowth,freshNativeGuidance,type NativeNavigation} from './navigation.ts';
import {parseCommand} from './domain.ts';
import guidance from './route-guidance.json' with {type:'json'};

test('navigation: maneuvers still belong to the unchanged displayed route',()=>{
 const raw=readFileSync(new URL('./route.json',import.meta.url),'utf8');
 assert.equal(createHash('sha256').update(raw).digest('hex'),guidance.routeSha256);
 assert.equal(guidance.maximumGeometryDeviationM,0);
 const route=JSON.parse(raw);
 for(const step of ROUTE_STEPS)assert.ok(route.coordinates.some((p:number[])=>p[0]===step.coordinate[0]&&p[1]===step.coordinate[1]),step.road);
 assert.equal(ROUTE_STEPS.length,9);
});
test('navigation: distances decrease continuously and passing each turn selects the next',()=>{
 let remaining=Infinity,seconds=Infinity;
 for(let i=0;i<=1000;i++){const g=guidanceAt(i/1000);assert.ok(g.remainingDistance<=remaining);assert.ok(g.remainingSeconds<=seconds);assert.ok(Math.abs(g.travelledDistance+g.remainingDistance-2343.2)<1e-6);remaining=g.remainingDistance;seconds=g.remainingSeconds;}
 for(let i=1;i<ROUTE_STEPS.length-1;i++){const at=ROUTE_STEPS[i].at;assert.equal(guidanceAt(at-.001).next.id,i);assert.equal(guidanceAt(at+.001).next.id,i+1);}
 assert.equal(guidanceAt(-.5).travelledDistance,0);assert.equal(guidanceAt(2).remainingSeconds,0);assert.equal(guidanceAt(1).arrived,true);
});
test('living trail: no plants ahead or under the car; growth follows behind and resets on a new trip',()=>{
 for(const at of [.1,.3,.6,.9]){
  assert.equal(trailGrowth(at-.01,at,2343.2),0);
  assert.equal(trailGrowth(at+12/2343.2,at,2343.2),0);
  assert.ok(Math.abs(trailGrowth(at+25/2343.2,at,2343.2)-.5)<1e-10);
  assert.equal(trailGrowth(at+38/2343.2,at,2343.2),1);
  assert.equal(trailGrowth(0,at,2343.2),0);
 }
});
const now=1_800_000_000_000;
const active=():NativeNavigation=>({source:'pleos',connected:true,updatedAt:now,routeState:{updatedAt:now,isRouting:true,naviMode:'NORMAL'},tbt:{updatedAt:now,items:[{type:'TURN_RIGHT',description:'우회전',distanceM:700}]},destination:{updatedAt:now,name:'공원',remainingDistanceM:2400,remainingTimeSeconds:300}});
test('native navigation: disconnected, inactive or stale routes cannot show a live turn',()=>{
 assert.equal(freshNativeGuidance(null,now),null);
 assert.equal(freshNativeGuidance({...active(),connected:false},now),null);
 const inactive=active();inactive.routeState!.isRouting=false;assert.equal(freshNativeGuidance(inactive,now),null);
 const stale=active();stale.routeState!.updatedAt=now-20000;assert.equal(freshNativeGuidance(stale,now),null);
 const future=active();future.routeState!.updatedAt=now+2000;assert.equal(freshNativeGuidance(future,now),null);
});
test('native navigation: each field expires independently and invalid distances never imply arrival',()=>{
 const good=freshNativeGuidance(active(),now);assert.equal(good?.next?.distanceM,700);assert.equal(good?.destination?.remainingDistanceM,2400);
 const old=active();old.tbt!.updatedAt=now-21000;assert.equal(freshNativeGuidance(old,now)?.next,undefined);assert.ok(freshNativeGuidance(old,now)?.destination);
 const bad=active();bad.destination!.remainingDistanceM=-1;bad.tbt!.items[0].distanceM=NaN;assert.deepEqual(freshNativeGuidance(bad,now),{next:undefined,destination:undefined});
});
test('navigation voice: route questions remain distinct from departure and collection',()=>{
 for(const phrase of ['다음 길 알려줘','다음 회전은 어느 쪽이야','얼마나 남았어','경로 보여 줘'])assert.equal(parseCommand(phrase),'navigation');
 assert.equal(parseCommand('삼청공원으로 출발해'),'start');assert.equal(parseCommand('친구 기록해줘'),'collect');
});

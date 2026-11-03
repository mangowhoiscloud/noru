import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server/worker.ts';
const waits=[],cache=new Map(),requests=[];let fail=false;
globalThis.caches={default:{match:async r=>cache.get(r.url)?.clone(),put:async(r,v)=>{cache.set(r.url,v);}}};
globalThis.fetch=async(url,options)=>{requests.push({url:String(url),options});return fail?new Response('unavailable',{status:503}):Response.json({code:'Ok',features:[]});};
const env={ASSETS:{fetch:async()=>new Response('app')},REQUEST_GATE:{idFromName:()=>1,get:()=>({fetch:async()=>new Response('0')})}};
const call=(path,options={})=>worker.fetch(new Request('https://noru.mangowhois.ai'+path,options),env,{waitUntil:p=>waits.push(p)});
test('routing gateway rejects malformed inputs and cross-origin or non-GET calls',async()=>{
 for(const path of ['/api/places?q=a','/api/route?start=bad&end=127,37','/api/route?start=181,37&end=127,37'])assert.equal((await call(path)).status,400);
 assert.equal((await call('/api/places?q=Seoul',{method:'POST'})).status,405);assert.equal((await call('/api/places?q=Seoul',{headers:{Origin:'https://example.com'}})).status,403);assert.equal(requests.length,0);
});
test('routing gateway uses fixed providers, Korean names and one-hour caching',async()=>{
 const r=await call('/api/places?q=서울숲&near=126.982,37.576');assert.equal(r.status,200);assert.equal(new URL(requests.at(-1).url).hostname,'photon.komoot.io');assert.equal(requests.at(-1).options.headers['Accept-Language'],'ko');await Promise.all(waits);
 const count=requests.length;await call('/api/places?q=서울숲&near=126.982,37.576');assert.equal(requests.length,count);
 await call('/api/route?start=126.98,37.58&end=127.03,37.54');assert.equal(new URL(requests.at(-1).url).hostname,'router.project-osrm.org');assert.ok(requests.at(-1).url.includes('steps=true'));
});
test('failed upstream responses are errors and do not enter the success cache',async()=>{
 fail=true;const r=await call('/api/places?q=unavailable');assert.equal(r.status,502);assert.ok((await r.json()).error);await Promise.all(waits);assert.equal([...cache.keys()].some(k=>k.includes('unavailable')),false);assert.equal(await(await call('/')).text(),'app');
});
test('one persistent provider gate spaces requests and rejects an excessive queue',async()=>{
 const {RequestGate}=await import('../server/worker.ts');let saved=0;const storage={transaction:async f=>f({get:async()=>saved,put:async(_k,v)=>{saved=v;}})},a=new RequestGate({storage});
 const one=await a.fetch();assert.equal(one.status,200);assert.ok(Number(await one.text())<=10);
 const b=new RequestGate({storage}),two=await b.fetch();assert.ok(Number(await two.text())>=1000);assert.equal((await b.fetch()).status,200);assert.equal((await a.fetch()).status,429);
});

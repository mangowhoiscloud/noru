import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const core=['/index.html','/assets/app.js','/icons/icon.png'];
const source=(await readFile(new URL('./sw-template.js',import.meta.url),'utf8')).replace('__CACHE_NAME__','"noru-static-test"').replace('__CORE_URLS__',JSON.stringify(core));
function harness(){
 const handlers={},stores=new Map(),control={fail:false,claimed:0,skipped:0};
 const cacheApi={has:async key=>stores.has(key),keys:async()=>[...stores.keys()],delete:async key=>stores.delete(key),open:async key=>{
  if(!stores.has(key))stores.set(key,new Map());const entries=stores.get(key);
  return{put:async(path,response)=>entries.set(path,response.clone()),match:async path=>entries.get(path)?.clone()};
 }};
 class WorkerRequest extends Request {constructor(path,options){super(new URL(path,'https://noru.test'),options);}}
 const context={URL,Request:WorkerRequest,Response,AbortSignal,caches:cacheApi,fetch:async request=>{
  if(control.fail)throw Error('offline');const path=new URL(request.url).pathname;
  return new Response(path.endsWith('.html')?'<html><head></head><body>yard</body></html>':'asset',{headers:{'Content-Type':path.endsWith('.html')?'text/html':'application/javascript'}});
 },self:{location:{origin:'https://noru.test'},addEventListener:(name,fn)=>handlers[name]=fn,clients:{claim:async()=>control.claimed++},skipWaiting:async()=>control.skipped++}};
 vm.runInNewContext(source,context);
 async function event(name,extra={}){let promise,response;handlers[name]({...extra,waitUntil:p=>promise=p,respondWith:p=>response=p});if(promise)await promise;return response?await response:undefined;}
 return{stores,control,event,cacheApi};
}

test('failed first precache does not replace a previously working release',async()=>{
 const h=harness();h.stores.set('noru-static-old',new Map([['/index.html',new Response('old')]]));h.control.fail=true;
 await assert.rejects(h.event('install'));assert.equal(h.stores.has('noru-static-test'),false);assert.equal(await h.stores.get('noru-static-old').get('/index.html').text(),'old');assert.equal(h.control.skipped,0);
});
test('offline repair failure preserves the complete existing cache',async()=>{
 const h=harness();await h.event('install');h.control.fail=true;let status;
 await h.event('message',{data:{type:'PREPARE_OFFLINE'},ports:[{postMessage:s=>status=s}]});
 assert.equal(status.ready,false);assert.equal(h.stores.get('noru-static-test').size,core.length);
});
test('offline navigation reopens the saved app and marks its offline state',async()=>{
 const h=harness();await h.event('install');h.control.fail=true;
 const response=await h.event('fetch',{request:{method:'GET',mode:'navigate',url:'https://noru.test/?view=yard'}});
 assert.equal(response.status,200);assert.match(await response.text(),/window\.__NORU_OFFLINE__=true/);
 const asset=await h.event('fetch',{request:{method:'GET',mode:'cors',url:'https://noru.test/assets/app.js'}});assert.equal(await asset.text(),'asset');
});
test('readiness fails when a required cached file is missing',async()=>{
 const h=harness();await h.event('install');h.stores.get('noru-static-test').delete('/icons/icon.png');let status;
 await h.event('message',{data:{type:'CACHE_STATUS'},ports:[{postMessage:s=>status=s}]});assert.equal(status.ready,false);
});
test('activation cleans only old Noru asset caches and claims clients',async()=>{
 const h=harness();await h.event('install');h.stores.set('other-app',new Map());h.stores.set('noru-static-old',new Map());await h.event('activate');
 assert.equal(h.stores.has('other-app'),true);assert.equal(h.stores.has('noru-static-test'),true);assert.equal(h.stores.has('noru-static-old'),false);assert.equal(h.control.claimed,1);
});
test('map tiles and the connection probe bypass offline caching',async()=>{
 const h=harness();for(const url of ['https://tiles.openfreemap.org/tile.pbf','https://noru.test/online.txt'])assert.equal(await h.event('fetch',{request:{method:'GET',mode:'cors',url}}),undefined);
});

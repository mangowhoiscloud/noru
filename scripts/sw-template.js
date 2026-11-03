const CACHE=__CACHE_NAME__;
const CORE=__CORE_URLS__;

async function prepareCache(){
  const existed=await caches.has(CACHE),cache=await caches.open(CACHE);
  try{
   const responses=await Promise.all(CORE.map(async path=>{
    const response=await fetch(new Request(path,{cache:'reload'}));
    if(!response.ok||(!path.endsWith('.html')&&response.headers.get('content-type')?.includes('text/html')))throw Error(`Offline asset unavailable: ${path}`);
    return [path,response];
   }));
   await Promise.all(responses.map(([path,response])=>cache.put(path,response)));
  }catch(error){if(!existed)await caches.delete(CACHE);throw error;}
}
self.addEventListener('install',event=>event.waitUntil(prepareCache()));
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('noru-static-')&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
 })());
});
self.addEventListener('message',event=>{
 if(event.data?.type==='SKIP_WAITING')event.waitUntil(self.skipWaiting());
 if(event.data?.type==='PREPARE_OFFLINE')event.waitUntil((async()=>{try{await prepareCache();event.ports[0]?.postMessage({ready:true,version:CACHE});}catch{event.ports[0]?.postMessage({ready:false});}})());
 if(event.data?.type==='CACHE_STATUS')event.waitUntil((async()=>{
  const cache=await caches.open(CACHE),present=await Promise.all(CORE.map(path=>cache.match(path)));
  event.ports[0]?.postMessage({ready:present.every(Boolean),version:CACHE});
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname==='/online.txt')return;
 if(request.mode==='navigate'){
  event.respondWith((async()=>{
   try{
    const response=await fetch(request,{signal:AbortSignal.timeout(4500)});
    if(response.ok)return response;
   }catch{/* Open the complete saved release when the network is unavailable. */}
   const cache=await caches.open(CACHE),saved=await cache.match(url.pathname)||await cache.match('/index.html');
   if(!saved)return new Response('처음 한 번은 인터넷에 연결해 노루를 열어 주세요.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
   const html=(await saved.text()).replace('<head>','<head><script>window.__NORU_OFFLINE__=true;</script>');
   return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  })());
 }else if(CORE.includes(url.pathname)){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(url.pathname)||fetch(request);})());
 }
});

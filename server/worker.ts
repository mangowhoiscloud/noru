interface Env {REQUEST_GATE:{idFromName:(name:string)=>unknown;get:(id:unknown)=>{fetch:(request:Request)=>Promise<Response>}};ASSETS:{fetch:(request:Request)=>Promise<Response>};}
const pending=new Map<string,Promise<Response>>(),hits=new Map<string,{at:number;count:number}>();
const json=(body:unknown,status=200,headers:Record<string,string>={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store',...headers}});
const coordinate=(raw:string|null)=>{const parts=raw?.split(',');if(parts?.some(p=>!p.trim()))return null;const p=parts?.map(Number);return p?.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=85?p:null;};
async function upstream(url:URL,cacheKey:Request,ctx:{waitUntil:(p:Promise<unknown>)=>void},env:Env){
 const cache=(caches as unknown as {default:Cache}).default,cached=await cache.match(cacheKey);if(cached)return cached;
 const key=cacheKey.url;if(pending.has(key))return(await pending.get(key)!).clone();
 const work=(async()=>{const lease=await env.REQUEST_GATE.get(env.REQUEST_GATE.idFromName('providers')).fetch(new Request('https://gate/acquire'));if(!lease.ok)return json({error:'잠시 후 다시 찾아 주세요.'},429);const wait=Number(await lease.text());if(wait>0)await new Promise(r=>setTimeout(r,wait));
  try{const r=await fetch(url,{signal:AbortSignal.timeout(18000),headers:{'User-Agent':'Noru/1.0 (https://noru.mangowhois.ai)','Referer':'https://noru.mangowhois.ai/','Accept':'application/json','Accept-Language':'ko'}});if(!r.ok)return json({error:r.status===429?'검색이 잠시 붐비고 있어요. 조금 뒤 다시 찾아 주세요.':'길 찾기 서비스에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'},r.status===429?429:502);const text=await r.text();if(text.length>6000000)throw Error('size');JSON.parse(text);const result=new Response(text,{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'}});ctx.waitUntil(cache.put(cacheKey,result.clone()));return result;}catch{return json({error:'길 찾기 응답이 늦어지고 있어요. 잠시 후 다시 시도해 주세요.'},504);}
 })();pending.set(key,work);try{return(await work).clone();}finally{pending.delete(key);}
}
export default {async fetch(request:Request,env:Env,ctx:{waitUntil:(p:Promise<unknown>)=>void}){
 const u=new URL(request.url);if(!u.pathname.startsWith('/api/'))return env.ASSETS.fetch(request);
 if(request.method!=='GET')return json({error:'지원하지 않는 요청이에요.'},405);
 if(request.headers.get('Origin')&&request.headers.get('Origin')!==u.origin)return json({error:'노루에서 다시 열어 주세요.'},403);
 const now=Date.now(),ip=request.headers.get('CF-Connecting-IP')||'local',h=hits.get(ip);if(h&&now-h.at<60000){if(++h.count>20)return json({error:'잠시 후 다시 찾아 주세요.'},429);}else hits.set(ip,{at:now,count:1});if(hits.size>2000)for(const [k,v]of hits)if(now-v.at>60000)hits.delete(k);
 if(u.pathname==='/api/places'){const q=u.searchParams.get('q')?.trim(),near=coordinate(u.searchParams.get('near'));if(!q||q.length<2||q.length>100||/[\u0000-\u001f]/.test(q))return json({error:'장소 이름을 두 글자 이상 말씀해 주세요.'},400);const target=new URL('https://photon.komoot.io/api/');target.search=new URLSearchParams({q,limit:'10',lang:'default',...(near?{lon:near[0].toFixed(3),lat:near[1].toFixed(3)}:{})}).toString();const key=new Request(u.origin+'/api/cache/place-ko?'+target.searchParams.toString());return upstream(target,key,ctx,env);}
 if(u.pathname==='/api/route'){const start=coordinate(u.searchParams.get('start')),end=coordinate(u.searchParams.get('end'));if(!start||!end)return json({error:'출발지와 목적지를 다시 골라 주세요.'},400);const points=[start,end].map(p=>p.map(n=>n.toFixed(6)).join(',')).join(';'),target=new URL('https://router.project-osrm.org/route/v1/driving/'+points);target.search='overview=full&geometries=geojson&steps=true&alternatives=false';return upstream(target,new Request(u.origin+'/api/cache/route/'+points),ctx,env);}
 return json({error:'찾을 수 없는 요청이에요.'},404);
}};

// A single persistent gate spaces uncached provider requests across Worker isolates.
export class RequestGate {
 state:{storage:{transaction:<T>(f:(tx:{get:<T>(key:string)=>Promise<T|undefined>;put:(key:string,value:number)=>Promise<void>})=>Promise<T>)=>Promise<T>}};
 constructor(state:RequestGate["state"]){this.state=state;}
 async fetch(){return this.state.storage.transaction(async tx=>{const now=Date.now(),next=await tx.get<number>('next')||0,wait=Math.max(0,next-now);if(wait>3000)return new Response('busy',{status:429});await tx.put('next',Math.max(now,next)+1100);return new Response(String(wait));});}
}

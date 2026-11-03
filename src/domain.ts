export type Species = 'noru' | 'rabbit' | 'seed' | 'unicorn' | 'snow' | 'squirrel' | 'flying';
export const FRIENDS = [
  { id:'noru' as const, name:'모리', kind:'숲의 노루', note:'한 걸음 느리게, 더 많은 풍경을 만나요.', color:'#c88d58', habitat:'삼청동 골목', at:0.10, xp:80 },
  { id:'rabbit' as const, name:'달리', kind:'달빛 토끼', note:'익숙한 길에도 처음 만나는 순간이 있어요.', color:'#e6c3b6', habitat:'삼청로 숲길', at:0.47, xp:80 },
  { id:'seed' as const, name:'솔솔', kind:'작은 숲 정령', note:'오늘의 작은 쉼이 내일의 숲이 될 거예요.', color:'#88ae78', habitat:'삼청공원 입구', at:0.78, xp:80 },
  { id:'snow' as const, name:'설이', kind:'눈꽃 노루', note:'발자국을 나란히 남기며 함께 걸어요.', color:'#d6e9e3', habitat:'안국 숲길', at:0.23, xp:80 },
  { id:'unicorn' as const, name:'루미', kind:'유니콘 노루', note:'오늘의 길 끝에 작은 마법을 남겨요.', color:'#c9b6e7', habitat:'삼청동 꿈길', at:0.36, xp:80 },
  { id:'squirrel' as const, name:'도토', kind:'도토리 다람쥐', note:'차곡차곡 모은 추억이 제일 맛있어요.', color:'#c49269', habitat:'삼청로 가로수', at:0.61, xp:80 },
  { id:'flying' as const, name:'나래', kind:'하늘 날다람쥐', note:'바람에 몸을 맡기면 새로운 풍경이 보여요.', color:'#b6b9c7', habitat:'삼청공원 하늘', at:0.88, xp:80 },
];
export interface Capture { id:Species; date:string; place:string; }
export interface Trip { id:string; date:string; distanceKm:number; minutes:number; friends:number; start?:string; destination?:string; }
export interface Profile { version:1; profileId:string; name:string; xp:number; captures:Capture[]; trips:Trip[]; autoCollect:boolean; voice:boolean; }
const validProfileId=(id:unknown):id is string=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
export const freshProfile = ():Profile => ({version:1,profileId:crypto.randomUUID(),name:'숲길 여행자',xp:0,captures:[],trips:[],autoCollect:true,voice:true});
export const levelOf = (xp:number) => Math.floor(xp / 200)+1;
export function parseProfile(raw:string|null):Profile {
  if(!raw)return freshProfile();
  try {
    const p=JSON.parse(raw);
    if(p.version!==1 || typeof p.name!=='string' || !Number.isFinite(p.xp) || p.xp<0 || !Array.isArray(p.captures)||!Array.isArray(p.trips))return freshProfile();
    const ids=new Set<string>();
    const captures=p.captures.filter((c:Capture)=>{if(!FRIENDS.some(f=>f.id===c.id)||ids.has(c.id)||typeof c.date!=='string'||typeof c.place!=='string')return false;ids.add(c.id);return true;});
    const trips=p.trips.filter((t:Trip)=>t&&typeof t.id==='string'&&typeof t.date==='string'&&Number.isFinite(t.distanceKm)&&t.distanceKm>=0&&Number.isFinite(t.minutes)&&t.minutes>=0&&Number.isFinite(t.friends)).slice(-100).map((t:Trip)=>{const safe={...t};for(const k of ['start','destination'] as const){if(typeof t[k]==='string')safe[k]=t[k]!.slice(0,200);else delete safe[k];}return safe;});
    return {version:1,profileId:validProfileId(p.profileId)?p.profileId:crypto.randomUUID(),name:p.name.slice(0,20)||'숲길 여행자',xp:Math.min(p.xp,100000),captures,trips,autoCollect:p.autoCollect!==false,voice:p.voice!==false};
  }catch{return freshProfile();}
}
export function importProfile(raw:string):Profile {
  const invalid=()=>new Error('노루에서 저장한 기록 파일을 선택해 주세요.');
  if(raw.length>1024*1024)throw invalid();
  let p;try{p=JSON.parse(raw);}catch{throw invalid();}
  const date=(value:unknown)=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  if(!p||p.version!==1||typeof p.name!=='string'||!Number.isInteger(p.xp)||p.xp<0||p.xp>100000||!Array.isArray(p.captures)||!Array.isArray(p.trips)||p.captures.length>FRIENDS.length||p.trips.length>100)throw invalid();
  if(p.profileId!==undefined&&!validProfileId(p.profileId))throw invalid();
  const ids=new Set<string>(),trips=new Set<string>();
  for(const c of p.captures){if(!c||!FRIENDS.some(f=>f.id===c.id)||ids.has(c.id)||!date(c.date)||typeof c.place!=='string')throw invalid();ids.add(c.id);}
  for(const t of p.trips){if(!t||typeof t.id!=='string'||!t.id||trips.has(t.id)||!date(t.date)||!Number.isFinite(t.distanceKm)||t.distanceKm<0||!Number.isFinite(t.minutes)||t.minutes<0||!Number.isInteger(t.friends)||t.friends<0||t.friends>FRIENDS.length)throw invalid();if([t.start,t.destination].some(v=>v!==undefined&&(typeof v!=='string'||v.length>200)))throw invalid();trips.add(t.id);}
  return parseProfile(raw);
}
export function collect(profile:Profile,id:Species,place?:string):Profile {
  const friend=FRIENDS.find(f=>f.id===id)!;
  if(profile.captures.some(c=>c.id===id))return profile;
  return {...profile,xp:profile.xp+friend.xp,captures:[...profile.captures,{id,date:new Date().toISOString(),place:place||friend.habitat}]};
}
export function completeTrip(profile:Profile,trip:Trip):Profile {
  if(profile.trips.some(t=>t.id===trip.id))return profile;
  return {...profile,xp:profile.xp+120,trips:[...profile.trips,trip].slice(-100)};
}
export type Command='start'|'stop'|'collect'|'profile'|'collection'|'status'|'navigation'|'mute'|'unmute'|'map'|'help'|'unknown';
export function parseCommand(text:string):Command {
 const s=text.replace(/\s/g,'');
 if(/음성켜|소리켜|안내켜/.test(s))return 'unmute';
 if(/조용|음소거|소리꺼|안내꺼/.test(s))return 'mute';
 if(/멈|정차|일시정지|중지|쉬자|쉬어|쉬고|출발하지마|시작하지마|가지마/.test(s))return 'stop';
 if(/다음길|다음회전|어느쪽|경로|길안내|얼마나남/.test(s))return 'navigation';
 if(/시작|출발|계속|공원.*가|드라이브/.test(s))return 'start';
 if(/잡아|포획|수집해|기록해|친구.*저장/.test(s))return 'collect';
 if(/프로필|내기록|주행기록/.test(s))return 'profile';
 if(/도감|수집함|창고|마당|우리집|친구목록/.test(s))return 'collection';
 if(/지도|닫아|돌아가/.test(s))return 'map';
 if(/레벨|얼마나|상태|몇마리|어디/.test(s))return 'status';
 if(/도움|명령|뭐.*해/.test(s))return 'help';
 return 'unknown';
}
export type Coordinate=[number,number];
export function routeLengths(points:Coordinate[]) {const result=[0];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];result.push(result[i-1]+Math.hypot((b[0]-a[0])*Math.cos(a[1]*Math.PI/180),b[1]-a[1]));}return result;}
export function positionOnRoute(points:Coordinate[],lengths:number[],progress:number):Coordinate {
 const d=Math.max(0,Math.min(1,progress))*lengths[lengths.length-1];let low=1,high=lengths.length-1;while(low<high){const mid=(low+high)>>1;if(lengths[mid]<d)low=mid+1;else high=mid;}const i=low;const part=(d-lengths[i-1])/(lengths[i]-lengths[i-1]||1);return [points[i-1][0]+(points[i][0]-points[i-1][0])*part,points[i-1][1]+(points[i][1]-points[i-1][1])*part];
}

export function advanceDrive(progress:number,elapsedSeconds:number,visible=true,duration=48){return visible?Math.min(1,progress+Math.max(0,Math.min(.05,elapsedSeconds))/Math.max(1,duration)):progress;}

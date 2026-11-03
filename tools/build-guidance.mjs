import {readFile,writeFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
const raw=await readFile('src/route.json','utf8'),route=JSON.parse(raw),response=JSON.parse(await readFile('evidence/forest-redesign/osrm-waypoints.json','utf8')),source=response.routes[0];
if(Math.abs(source.distance-route.distance)>2)throw Error('Route distance changed; inspect geometry before generating guidance');
const points=route.coordinates,metres=111320,c=Math.cos(points[0][1]*Math.PI/180),xy=p=>[(p[0]-points[0][0])*metres*c,(points[0][1]-p[1])*metres],local=points.map(xy),lengths=[0];for(let i=1;i<local.length;i++)lengths.push(lengths.at(-1)+Math.hypot(local[i][0]-local[i-1][0],local[i][1]-local[i-1][1]));
function project(coordinate){const p=xy(coordinate);let best={distance:Infinity,at:0};for(let i=1;i<local.length;i++){const a=local[i-1],b=local[i],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0,d=Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t);if(d<best.distance)best={distance:d,at:(lengths[i-1]+Math.sqrt(l)*t)/lengths.at(-1)};}return best;}
const deviation=Math.max(...source.geometry.coordinates.map(p=>project(p).distance));if(deviation>1)throw Error('Detailed route differs from displayed route: '+deviation);
let elapsed=0,distance=0;const steps=[];const flat=source.legs.flatMap(l=>l.steps);
for(let i=0;i<flat.length;i++){const s=flat[i],type=s.maneuver.type,modifier=s.maneuver.modifier||'',last=i===flat.length-1;
 if((type!=='depart'&&type!=='arrive')||i===0||last){const action=last?'arrive':type==='depart'?'depart':modifier.includes('left')?'left':modifier.includes('right')?'right':'straight';steps.push({id:steps.length,at:last?1:project(s.maneuver.location).at,road:s.name||'연결 도로',action,modifier,coordinate:s.maneuver.location,distanceAt:distance,elapsedSeconds:elapsed});}
 elapsed+=s.duration;distance+=s.distance;
}
await writeFile('src/route-guidance.json',JSON.stringify({source:'OSRM / OpenStreetMap',fetchedAt:'2026-11-03',routeSha256:createHash('sha256').update(raw).digest('hex'),maximumGeometryDeviationM:deviation,distance:route.distance,duration:route.duration,steps},null,2)+'\n');console.log({steps:steps.length,deviation,actions:steps.map(s=>[s.at,s.action,s.road])});

import {localPoint,segmentDistance,type Point,type makeHabitat} from './habitat.ts';
import type {Coordinate} from './domain.ts';
export type ForestKind='fir'|'canopy'|'ancient'|'sapling'|'fern'|'stone'|'bloom';
export interface ForestItem {kind:ForestKind;point:Point;radius:number;height:number;seed:number;}
export const forestNoise=(x:number,z:number)=>{const n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n);};
export function createForestLayout(habitat:ReturnType<typeof makeHabitat>,route:Coordinate[],reserved:{point:Point;radius:number}[]=[],focus?:{point:Point;range:number}):ForestItem[]{
 const points=route.map(p=>localPoint(p,route[0])),xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
 const bounds=[Math.min(...xs)-210,Math.min(...zs)-210,Math.max(...xs)+210,Math.max(...zs)+210];
 if(focus){bounds[0]=Math.max(bounds[0],focus.point[0]-focus.range);bounds[1]=Math.max(bounds[1],focus.point[1]-focus.range);bounds[2]=Math.min(bounds[2],focus.point[0]+focus.range);bounds[3]=Math.min(bounds[3],focus.point[1]+focus.range);}
 const segments=points.slice(1).map((p,i)=>[points[i],p]).filter(([a,b])=>!focus||segmentDistance(focus.point,a,b)<focus.range+210);
 const result:ForestItem[]=[];
 const nearby=(p:Point)=>{let distance=Infinity;for(const [a,b] of segments)distance=Math.min(distance,segmentDistance(p,a,b));return distance;};
 const clear=(p:Point,r:number)=>habitat.clear(p,r+1.3)&&habitat.roadClear(p,r+1.3)&&!reserved.some(o=>Math.hypot(p[0]-o.point[0],p[1]-o.point[1])<r+o.radius+1.3);
 for(let z=Math.floor(bounds[1]/19)*19;z<bounds[3];z+=19)for(let x=Math.floor(bounds[0]/19)*19;x<bounds[2];x+=19){
  const n=forestNoise(x,z),p:Point=[x+(forestNoise(z,x)-.5)*10,z+(forestNoise(x+4,z)-.5)*10],distance=nearby(p);
  if(distance>200||n>.78)continue;
  const kind:ForestKind=n<.4?'fir':n<.7?'canopy':'ancient',radius=kind==='fir'?4.2+n*4:kind==='canopy'?6.5+n*3:10;
  if(!clear(p,radius))continue;
  result.push({kind,point:p,radius,height:kind==='ancient'?34+n*8:kind==='fir'?19+n*21:18+n*12,seed:n});
 }
 // Low vegetation has independent footprints, so density never fills the road.
 for(let z=Math.floor(bounds[1]/13)*13;z<bounds[3];z+=13)for(let x=Math.floor(bounds[0]/13)*13;x<bounds[2];x+=13){
  const n=forestNoise(x+29,z-13),p:Point=[x+(forestNoise(z,x+8)-.5)*8,z+(forestNoise(x,z+9)-.5)*8];
  if(n>.64||nearby(p)>170)continue;
  const kind:ForestKind=n<.14?'sapling':n<.39?'fern':n<.53?'stone':'bloom',radius=kind==='stone'?2.3+n*2:kind==='fern'?2.6:kind==='sapling'?2.8:1.4;
  if(!clear(p,radius))continue;
  result.push({kind,point:p,radius,height:kind==='sapling'?10+n*30:kind==='stone'?1.8+n*2:kind==='fern'?1.8:2.3,seed:n});
 }
 return result;
}

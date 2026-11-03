import type {Coordinate} from './domain.ts';
export type Point=[number,number];
export type Polygon=Point[][];
export interface ObstacleMap {type:string;features:{geometry:{type:string;coordinates:any};properties?:{kind?:string}}[];metadata:{bounds:number[]};}
const meters=111320;
const circumference=2*Math.PI*6371008.8;
const mercatorY=(lat:number)=>(180-180/Math.PI*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360)))/360;
// Use the map's Mercator scale for the route, models, and obstacle footprints.
export function localPoint(p:Coordinate,anchor:Coordinate):Point{
 const scale=circumference*Math.cos(anchor[1]*Math.PI/180);
 return[((p[0]+180)/360-(anchor[0]+180)/360)*scale,(mercatorY(p[1])-mercatorY(anchor[1]))*scale];
}
export function geoPoint(p:Point,anchor:Coordinate):Coordinate{
 const scale=circumference*Math.cos(anchor[1]*Math.PI/180),y=mercatorY(anchor[1])+p[1]/scale;
 return[anchor[0]+p[0]/scale*360,360/Math.PI*Math.atan(Math.exp((180-y*360)*Math.PI/180))-90];
}
function insideRing(p:Point,ring:Point[]){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function segmentDistance(p:Point,a:Point,b:Point){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
export function circleHitsPolygon(p:Point,radius:number,polygon:Polygon){if(insideRing(p,polygon[0])&&!polygon.slice(1).some(r=>insideRing(p,r)))return true;return polygon.some(r=>r.some((a,i)=>segmentDistance(p,a,r[(i+1)%r.length])<=radius));}
export function makeHabitat(data:ObstacleMap,anchor:Coordinate){
 const polygons:Polygon[]=data.features.flatMap(f=>f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[]).map((p:number[][][])=>p.map(r=>r.map(c=>localPoint(c as Coordinate,anchor))));
 const cells=new Map<string,number[]>(),cellSize=40;
 polygons.forEach((p,i)=>{const xs=p[0].map(v=>v[0]),ys=p[0].map(v=>v[1]);for(let x=Math.floor(Math.min(...xs)/cellSize);x<=Math.floor(Math.max(...xs)/cellSize);x++)for(let y=Math.floor(Math.min(...ys)/cellSize);y<=Math.floor(Math.max(...ys)/cellSize);y++){const key=`${x},${y}`;if(!cells.has(key))cells.set(key,[]);cells.get(key)!.push(i);}});
 const [west,south,east,north]=data.metadata.bounds;
 return {polygons,clear:(p:Point,r:number)=>{const geo=geoPoint(p,anchor);const pad=r/meters;if(geo[0]<=west+pad||geo[0]>=east-pad||geo[1]<=south+pad||geo[1]>=north-pad)return false;const ids=new Set<number>();for(let x=Math.floor((p[0]-r)/cellSize);x<=Math.floor((p[0]+r)/cellSize);x++)for(let y=Math.floor((p[1]-r)/cellSize);y<=Math.floor((p[1]+r)/cellSize);y++)cells.get(`${x},${y}`)?.forEach(id=>ids.add(id));return ![...ids].some(id=>circleHitsPolygon(p,r,polygons[id]));}};
}

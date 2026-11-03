import type {Map as LibreMap} from 'maplibre-gl';
import type {ObstacleMap} from './habitat';
/** Only a fully loaded viewport may provide planting ground. Unknown ground stays empty. */
export function loadedObstacles(map:LibreMap):ObstacleMap{
 const features:ObstacleMap['features']=[];
 for(const layer of ['building','water','transportation'])for(const f of map.querySourceFeatures('openmaptiles',{sourceLayer:layer})){
  const p=f.properties||{},g=f.geometry;if(!g||g.type==='GeometryCollection')continue;
  if(layer==='transportation'&&(p.brunnel==='tunnel'||p.layer<0))continue;
  const widths:Record<string,number>={motorway:13,trunk:11,primary:9,secondary:7,tertiary:6,minor:4.5,service:3.5,track:2,path:1.8,rail:4};
  features.push({geometry:g,properties:layer==='transportation'?{kind:'road',class:p.class,halfWidth:widths[p.class]??4.5}:{kind:layer}});
 }
 const b=map.getBounds(),canvas=map.getCanvas(),coverage=[[0,0],[canvas.clientWidth,0],[canvas.clientWidth,canvas.clientHeight],[0,canvas.clientHeight]].map(p=>{const c=map.unproject(p as [number,number]);return[c.lng,c.lat] as [number,number];});
 return{type:'FeatureCollection',features,metadata:{bounds:[b.getWest(),b.getSouth(),b.getEast(),b.getNorth()],coverage}};
}

import {VectorTile} from '@mapbox/vector-tile';
import {PbfReader} from 'pbf';
import {readFile,writeFile} from 'node:fs/promises';
const route=JSON.parse(await readFile('src/route.json','utf8')).coordinates;
const style=JSON.parse(await readFile('public/map-style.json','utf8'));
const template=style.sources.openmaptiles.tiles[0];
const xs=route.map(p=>p[0]),ys=route.map(p=>p[1]);
const bounds=[Math.min(...xs)-.004,Math.min(...ys)-.004,Math.max(...xs)+.004,Math.max(...ys)+.004];
const z=14,n=2**z,tx=x=>Math.floor((x+180)/360*n),ty=y=>Math.floor((1-Math.asinh(Math.tan(y*Math.PI/180))/Math.PI)/2*n);
const features=[],seen=new Set(),tiles=[];
const roadRadius={motorway:16,trunk:13,primary:11,secondary:8,tertiary:6,minor:4.5,service:3.5,track:2.5,path:2,pedestrian:4,rail:3.5,transit:3.5};
// Some tiles group thousands of unrelated buildings into one MultiPolygon.
// Keep complete components, including holes, within the survey plus a road-width margin.
const overlaps=coordinates=>{let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity;const visit=c=>{if(typeof c[0]==='number'){west=Math.min(west,c[0]);east=Math.max(east,c[0]);south=Math.min(south,c[1]);north=Math.max(north,c[1]);}else c.forEach(visit);};visit(coordinates);return east>=bounds[0]-.0004&&west<=bounds[2]+.0004&&north>=bounds[1]-.0004&&south<=bounds[3]+.0004;};
for(let x=tx(bounds[0]);x<=tx(bounds[2]);x++)for(let y=ty(bounds[3]);y<=ty(bounds[1]);y++){
 const url=template.replace('{z}',z).replace('{x}',x).replace('{y}',y);
 const response=await fetch(url);if(!response.ok)throw Error(response.status);const tile=new VectorTile(new PbfReader(new Uint8Array(await response.arrayBuffer())));tiles.push({z,x,y});
 for(const name of ['building','water','transportation']){const layer=tile.layers[name];if(!layer)continue;for(let i=0;i<layer.length;i++){
  const f=layer.feature(i).toGeoJSON(x,y,z),road=name==='transportation';
  if(!['Polygon','MultiPolygon',...(road?['LineString','MultiLineString']:[])].includes(f.geometry.type))continue;
  if(road&&f.properties.brunnel==='tunnel')continue;
  if(f.geometry.type.startsWith('Multi'))f.geometry.coordinates=f.geometry.coordinates.filter(overlaps);
  if(!f.geometry.coordinates.length||!overlaps(f.geometry.coordinates))continue;
  // IDs repeat across clipped tile fragments; geometry keeps each fragment.
  const key=name+':'+JSON.stringify(f.geometry);if(seen.has(key))continue;seen.add(key);
  features.push({type:'Feature',properties:{kind:road?'road':name,...(road?{class:f.properties.class,halfWidth:roadRadius[f.properties.class]??4.5}:{})},geometry:f.geometry});
 }}
}
await writeFile('public/world-obstacles.json',JSON.stringify({type:'FeatureCollection',features,metadata:{source:'OpenStreetMap / OpenFreeMap',license:'ODbL-1.0',retrieved:'2026-11-03',tileTemplate:template,roadWidths:'Conservative landscape exclusion radii, not surveyed lane widths',bounds,tiles}}));
console.log({features:features.length,roads:features.filter(f=>f.properties.kind==='road').length,tiles,bounds});

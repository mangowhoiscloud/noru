import {VectorTile} from '@mapbox/vector-tile';
import {PbfReader} from 'pbf';
import {readFile,writeFile} from 'node:fs/promises';
const route=JSON.parse(await readFile('src/route.json','utf8')).coordinates;
const meta=JSON.parse(await readFile('/tmp/noru-tiles.json','utf8'));
const xs=route.map(p=>p[0]),ys=route.map(p=>p[1]);
const bounds=[Math.min(...xs)-.004,Math.min(...ys)-.004,Math.max(...xs)+.004,Math.max(...ys)+.004];
const z=14,n=2**z,tx=x=>Math.floor((x+180)/360*n),ty=y=>Math.floor((1-Math.asinh(Math.tan(y*Math.PI/180))/Math.PI)/2*n);
const features=[];const seen=new Set();const tiles=[];
for(let x=tx(bounds[0]);x<=tx(bounds[2]);x++)for(let y=ty(bounds[3]);y<=ty(bounds[1]);y++){
 const url=meta.tiles[0].replace('{z}',z).replace('{x}',x).replace('{y}',y);
 const response=await fetch(url);if(!response.ok)throw Error(response.status);const tile=new VectorTile(new PbfReader(new Uint8Array(await response.arrayBuffer())));tiles.push({z,x,y});
 for(const name of ['building','water']){const layer=tile.layers[name];if(!layer)continue;for(let i=0;i<layer.length;i++){const f=layer.feature(i).toGeoJSON(x,y,z);if(!['Polygon','MultiPolygon'].includes(f.geometry.type))continue;const key=name+':'+f.id;if(seen.has(key))continue;seen.add(key);features.push({type:'Feature',properties:{kind:name},geometry:f.geometry});}}
}
await writeFile('public/world-obstacles.json',JSON.stringify({type:'FeatureCollection',features,metadata:{source:'OpenStreetMap / OpenFreeMap',license:'ODbL-1.0',retrieved:'2026-11-03',bounds,tiles}}));console.log({features:features.length,tiles,bounds});

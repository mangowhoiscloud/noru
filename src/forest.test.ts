import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeHabitat,makeRoadGuard,geoPoint,type ObstacleMap,type Point} from './habitat.ts';
import {createForestLayout} from './forestLayout.ts';
import type {Coordinate} from './domain.ts';
const anchor:Coordinate=[126.98,37.58];
const line=(p:Point[],width=4)=>({properties:{kind:'road',halfWidth:width},geometry:{type:'LineString',coordinates:p.map(v=>geoPoint(v,anchor))}});
test('forest roads: canopy edges, junctions and segment ends stay outside the road corridor',()=>{
 const data:ObstacleMap={type:'FeatureCollection',metadata:{bounds:[126,37,128,38]},features:[line([[-30,0],[0,0],[30,0]]),line([[0,-30],[0,30]])]};
 const road=makeRoadGuard(data,anchor);
 assert.equal(road.clear([0,0],1),false);
 assert.equal(road.clear([9,9],6),false);
 assert.equal(road.clear([12,12],6),true);
 assert.equal(road.clear([34,0],1),false);
 assert.equal(road.clear([36,0],1),true);
});
test('forest roads: route remains clear even if a source tile does not label that segment',()=>{
 const data:ObstacleMap={type:'FeatureCollection',metadata:{bounds:[126,37,128,38]},features:[]};
 const guard=makeRoadGuard(data,anchor,[geoPoint([-100,0],anchor),geoPoint([100,0],anchor)]);
 assert.equal(guard.clear([50,13],6),false);assert.equal(guard.clear([50,16],6),true);
});
test('forest: complete shipped layout clears every building, water, road and reserved animal area',()=>{
 const data=JSON.parse(readFileSync(new URL('../public/world-obstacles.json',import.meta.url),'utf8'));
 const route=JSON.parse(readFileSync(new URL('./route.json',import.meta.url),'utf8')).coordinates as Coordinate[];
 assert.ok(data.features.filter((f:any)=>f.properties.kind==='road').length>200);
 const habitat=makeHabitat(data,route[0],route),reserved=[{point:[-100,-80] as Point,radius:30}],layout=createForestLayout(habitat,route,reserved);
 assert.ok(layout.filter(v=>['fir','canopy','ancient'].includes(v.kind)).length>200);
 assert.ok(layout.some(v=>v.kind==='bloom'));assert.ok(layout.some(v=>v.kind==='fern'));
 for(const item of layout){assert.equal(habitat.clear(item.point,item.radius+1.3),true,item.kind+' on structure');assert.equal(habitat.roadClear(item.point,item.radius+1.3),true,item.kind+' on road');assert.ok(Math.hypot(item.point[0]+100,item.point[1]+80)>=item.radius+31.3);}
 assert.deepEqual(createForestLayout(habitat,route,reserved),layout);
});

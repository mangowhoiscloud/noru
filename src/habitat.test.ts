import {test} from 'node:test';import assert from 'node:assert/strict';import {circleHitsPolygon,makeHabitat,localPoint,geoPoint,type Polygon} from './habitat.ts';import {daylight} from './daylight.ts';
import {readFileSync} from 'node:fs';
import {MercatorCoordinate} from 'maplibre-gl';
import type {Coordinate} from './domain.ts';
const building:Polygon=[[[0,0],[10,0],[10,10],[0,10],[0,0]]];
test('animal body and wandering clearance cannot intersect building walls',()=>{assert.equal(circleHitsPolygon([5,5],1,building),true);assert.equal(circleHitsPolygon([12,5],2.1,building),true);assert.equal(circleHitsPolygon([12,5],1.5,building),false);assert.equal(circleHitsPolygon([-1,-1],1.5,building),true);});
test('courtyard is usable only when entire animal fits within its inner ring',()=>{const p:Polygon=[...building,[[3,3],[7,3],[7,7],[3,7],[3,3]]];assert.equal(circleHitsPolygon([5,5],1,p),false);assert.equal(circleHitsPolygon([5,5],2.1,p),true);});
test('coordinates roundtrip and placements outside surveyed bounds fail closed',()=>{const origin:[number,number]=[127,37],p:[number,number]=[127.001,37.001];const result=geoPoint(localPoint(p,origin),origin);assert.ok(Math.abs(result[0]-p[0])<1e-10);const habitat=makeHabitat({type:'FeatureCollection',features:[],metadata:{bounds:[126.99,36.99,127.01,37.01]}},origin);assert.equal(habitat.clear([0,0],5),true);assert.equal(habitat.clear([2000,0],5),false);});
test('sun passes horizon at dawn/dusk and moonlight spans midnight continuously',()=>{assert.equal(daylight(12).day,1);assert.equal(daylight(0).night,1);assert.ok(Math.abs(daylight(6).altitude)<1e-10);assert.ok(Math.abs(daylight(18).altitude)<1e-10);assert.ok(Math.abs(daylight(0).altitude-daylight(24).altitude)<1e-10);});
test('vehicle and habitat coordinates stay aligned with MapLibre along the entire route',()=>{
 const route=JSON.parse(readFileSync(new URL('./route.json',import.meta.url),'utf8')).coordinates as Coordinate[];
 const anchor=route[0],origin=MercatorCoordinate.fromLngLat(anchor),unit=origin.meterInMercatorCoordinateUnits();
 for(const p of route){
  const projected=MercatorCoordinate.fromLngLat(p),[x,z]=localPoint(p,anchor);
  assert.ok(Math.abs(x-(projected.x-origin.x)/unit)<1e-6);
  assert.ok(Math.abs(z-(projected.y-origin.y)/unit)<1e-6);
  const restored=geoPoint([x,z],anchor);
  assert.ok(Math.abs(restored[0]-p[0])<1e-10);
  assert.ok(Math.abs(restored[1]-p[1])<1e-10);
 }
});

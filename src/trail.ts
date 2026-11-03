import * as THREE from 'three';
import {localPoint,type makeHabitat} from './habitat';
import {positionOnRoute} from './domain';
import {forestNoise} from './forestLayout';
import {routeMetrics,type RoutePlan} from './routePlan';
export function createLivingTrail(plan:RoutePlan,habitat:ReturnType<typeof makeHabitat>,reduced=false,focusAt=0){
 const route=plan.coordinates;
 const group=new THREE.Group();group.name='noru-living-trail';const lengths=routeMetrics(route),anchor=route[0],distance=plan.distance;
 const samples:{point:[number,number];at:number;seed:number}[]=[];
 for(let travelled=7+Math.ceil(Math.max(0,focusAt*distance-1300-7)/4.5)*4.5;travelled<Math.min(distance-10,focusAt*distance+1300);travelled+=4.5){const at=travelled/distance;if(plan.steps.some(s=>s.action!=='depart'&&Math.abs(s.at-at)*distance<12))continue;
  const p=localPoint(positionOnRoute(route,lengths,at),anchor),q=localPoint(positionOnRoute(route,lengths,Math.min(1,at+.0008)),anchor),dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz)||1;
  for(const side of [-1,1]){const n=forestNoise(travelled,side),offset=2.6+n*.9,point:[number,number]=[p[0]+dz/len*offset*side,p[1]-dx/len*offset*side];if(habitat.clear(point,1.1))samples.push({point,at,seed:n});}
 }
 const blade=new THREE.BufferGeometry();blade.setAttribute('position',new THREE.Float32BufferAttribute([-.13,0,0,.13,0,0,-.12,.55,.02,.12,.55,.02,.08,1.08,.10,.23,1.48,.20],3));blade.setIndex([0,1,2,1,3,2,2,3,4,3,5,4]);blade.computeVertexNormals();
 const birth:number[]=[],material=new THREE.MeshStandardMaterial({color:'#ffffff',side:THREE.DoubleSide,roughness:.92,emissive:'#517959',emissiveIntensity:.1}),progress={value:0},time={value:0};
 material.onBeforeCompile=shader=>{shader.uniforms.trailProgress=progress;shader.uniforms.trailTime=time;shader.vertexShader='attribute float trailBirth;uniform float trailProgress;uniform float trailTime;varying float growth;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 growth=smoothstep(13.,37.,(trailProgress-trailBirth)*${distance.toFixed(1)});
 transformed*=growth;
 transformed.x+=sin(trailTime+trailBirth*120.)*.07*position.y*growth;`);shader.fragmentShader='varying float growth;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(growth<.01) discard;');};
 const mesh=new THREE.InstancedMesh(blade,material,samples.length*4),dummy=new THREE.Object3D();samples.forEach((s,i)=>{for(let j=0;j<4;j++){const a=s.seed*6.28+j*1.57;dummy.position.set(s.point[0]+Math.cos(a)*.22,.10,s.point[1]+Math.sin(a)*.22);dummy.scale.setScalar(.6+s.seed*.65);dummy.rotation.set(0,a,Math.sin(a)*.10);dummy.updateMatrix();mesh.setMatrixAt(i*4+j,dummy.matrix);mesh.setColorAt(i*4+j,new THREE.Color(['#81b76b','#a3c578','#639f72','#b8c980'][j]));birth.push(s.at);}});
 blade.setAttribute('trailBirth',new THREE.InstancedBufferAttribute(new Float32Array(birth),1));mesh.instanceMatrix.needsUpdate=true;mesh.userData.noShadow=true;mesh.frustumCulled=false;group.add(mesh);
 return{group,samples,update:(value:number,seconds:number,night:number,visible:boolean)=>{progress.value=value;time.value=reduced?0:seconds*.8;material.emissiveIntensity=.06+night*.33;group.visible=visible;},dispose:()=>{blade.dispose();material.dispose();}};
}

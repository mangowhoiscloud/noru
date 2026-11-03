import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {Species} from './domain';

const mat=(color:string,roughness=.72)=>new THREE.MeshStandardMaterial({color,roughness});
const ivory=mat('#fff1d8'),ink=mat('#302b31',.28),rose=mat('#dfa7a4'),wood=mat('#886342'),leaf=mat('#87ac6b');
type V=[number,number,number];
function ellipsoid(parent:THREE.Object3D,material:THREE.Material,p:V,s:V){const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,24,18),material);mesh.position.set(...p);mesh.scale.set(...s);parent.add(mesh);return mesh;}
function rounded(parent:THREE.Object3D,material:THREE.Material,p:V,size:V,r=.12){const mesh=new THREE.Mesh(new RoundedBoxGeometry(...size,3,r),material);mesh.position.set(...p);parent.add(mesh);return mesh;}
function tube(parent:THREE.Object3D,material:THREE.Material,points:V[],radius:number,endRadius=radius){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const geometry=new THREE.TubeGeometry(curve,20,radius,8,false);const pos=geometry.attributes.position;for(let i=0;i<=20;i++){const t=i/20,c=curve.getPointAt(t),r=THREE.MathUtils.lerp(radius,endRadius,t)/radius;for(let j=0;j<=8;j++){const index=i*9+j;pos.setXYZ(index,c.x+(pos.getX(index)-c.x)*r,c.y+(pos.getY(index)-c.y)*r,c.z+(pos.getZ(index)-c.z)*r);}}geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,material);parent.add(mesh);ellipsoid(parent,material,points[0],[radius,radius,radius]);ellipsoid(parent,material,points.at(-1)!,[endRadius,endRadius,endRadius]);return mesh;}
function joint(parent:THREE.Object3D,name:string,position:V){const g=new THREE.Group();g.name=name;g.position.set(...position);parent.add(g);return g;}
function eye(parent:THREE.Object3D,x:number,y:number,z:number,size=.10){const g=joint(parent,'eye',[x,y,z]);ellipsoid(g,ink,[0,0,0],[size,size*1.22,size*.52]);ellipsoid(g,ivory,[-size*.25,size*.35,size*.46],[size*.28,size*.3,size*.15]);ellipsoid(g,ivory,[size*.25,-size*.3,size*.5],[size*.12,size*.12,size*.1]);return g;}
function face(parent:THREE.Object3D,eyes:THREE.Group[],width=.28,height=.13,depth=.45){for(const s of [-1,1]){eyes.push(eye(parent,s*width,height,depth));ellipsoid(parent,rose,[s*(width+.11),height-.18,depth-.02],[.10,.045,.022]);}ellipsoid(parent,ink,[0,height-.12,depth+.15],[.075,.048,.045]);tube(parent,wood,[[-.09,height-.23,depth+.09],[0,height-.26,depth+.105],[.09,height-.23,depth+.09]],.011);}
function ear(parent:THREE.Object3D,coat:THREE.Material,side:number,p:V,length=.42){const g=joint(parent,'ear',p);g.rotation.z=-side*.65;ellipsoid(g,coat,[0,length*.34,0],[.19,length*.65,.105]);ellipsoid(g,rose,[0,length*.36,.08],[.105,length*.43,.028]);return g;}
function leg(parent:THREE.Object3D,coat:THREE.Material,side:number,z:number,height=.64){const g=joint(parent,'leg',[side*.30,height,z]);ellipsoid(g,coat,[0,-height*.44,0],[.12,height*.55,.135]);ellipsoid(g,wood,[0,-height+.10,.035],[.13,.10,.17]);return g;}

export function creature(kind:Species):THREE.Group {
 const root=new THREE.Group();root.name=kind;const body=joint(root,'body',[0,0,0]);const legs:THREE.Object3D[]=[],eyes:THREE.Object3D[]=[],ears:THREE.Object3D[]=[],wings:THREE.Object3D[]=[];let head:THREE.Group,tail:THREE.Group|undefined;
 const deer=kind==='noru'||kind==='snow'||kind==='unicorn';
 if(deer){
  const coat=mat(kind==='noru'?'#bf8557':kind==='snow'?'#dde8e0':'#e8d9eb');const brow=mat(kind==='noru'?'#a16d45':kind==='snow'?'#a0b9b6':'#c0a5d2');
  ellipsoid(body,coat,[0,1.02,-.12],[.47,.48,.67]);ellipsoid(body,ivory,[0,.98,.29],[.32,.35,.28]);ellipsoid(body,coat,[0,1.45,.32],[.30,.49,.33]);
  head=joint(body,'head',[0,1.88,.48]);ellipsoid(head,coat,[0,0,0],[.55,.50,.49]);ellipsoid(head,ivory,[0,-.22,.34],[.36,.25,.25]);
  face(head,eyes as THREE.Group[],.28,.09,.42);for(const s of [-1,1]){ears.push(ear(head,coat,s,[s*.43,.28,-.08]));ellipsoid(head,brow,[s*.27,.24,.40],[.12,.045,.033]);for(const z of [-.49,.32])legs.push(leg(body,coat,s,z));}
  if(kind!=='unicorn')for(const s of [-1,1]){tube(head,wood,[[s*.22,.37,-.10],[s*.25,.63,-.13],[s*.35,.82,-.18]],.049,.024);tube(head,wood,[[s*.25,.57,-.12],[s*.44,.65,-.12],[s*.48,.75,-.15]],.035,.018);}
  else {
   const horn=new THREE.Mesh(new THREE.ConeGeometry(.115,.65,24),mat('#e7c77e',.38));horn.position.set(0,.73,.12);horn.rotation.x=.16;head.add(horn);const spiral:V[]=[];for(let i=0;i<45;i++){const t=i/44,r=.11*(1-t);spiral.push([Math.cos(t*Math.PI*7)*r,.42+t*.61,.12+Math.sin(t*Math.PI*7)*r]);}tube(head,mat('#c4a062',.45),spiral,.009,.004);
   const mane=mat('#b59bcc');tube(body,mane,[[0,2.11,.07],[0,1.83,-.04],[.08,1.62,-.02],[.02,1.42,-.16]],.17,.10);for(const s of [-1,1])ellipsoid(head,mat('#c9b0d8'),[s*.48,-.04,.08],[.13,.23,.19]);
  }
  for(const s of [-1,1])for(const [y,z] of [[1.22,-.42],[1.32,-.18],[1.19,.05]])ellipsoid(body,ivory,[s*.42,y,z],[.026,.056,.068]);
  tail=joint(body,'tail',[0,1.18,-.71]);ellipsoid(tail,ivory,[0,.10,-.13],[.17,.20,.27]);tail.rotation.x=.35;
 }else if(kind==='squirrel'||kind==='flying'){
  const flying=kind==='flying';const coat=mat(flying?'#939fae':'#bd8354'),accent=mat(flying?'#d6d9df':'#e3b887');
  ellipsoid(body,coat,[0,.78,flying?-.17:0],[.45,.55,flying?.70:.42]);ellipsoid(body,ivory,[0,.74,flying?.30:.31],[.31,.43,.15]);head=joint(body,'head',[0,flying?1.12:1.52,flying?.47:.17]);ellipsoid(head,coat,[0,0,0],[.56,.49,.45]);for(const s of [-1,1])ellipsoid(head,accent,[s*.25,-.18,.33],[.30,.25,.21]);face(head,eyes as THREE.Group[],.28,.07,.43);for(const s of [-1,1])ears.push(ear(head,coat,s,[s*.36,.33,-.02],.25));
  tail=joint(body,'tail',[0,.64,-.38]);
  if(flying){
   const membrane=mat('#c6bdc5');membrane.side=THREE.DoubleSide;
   for(const s of [-1,1]){const wing=joint(body,'glide-wing',[0,.74,-.12]);const positions:number[]=[],indices:number[]=[];const N=12;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const u=i/N,v=j/N,width=.4+Math.sin(v*Math.PI)*.85;positions.push(s*(.2+u*width),-.12*Math.sin(u*Math.PI)*Math.sin(v*Math.PI),-.62+v*1.1);}for(let i=0;i<N;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j;indices.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1);}const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();wing.add(new THREE.Mesh(geometry,membrane));tube(wing,coat,[[s*.3,0,.32],[s*.82,.05,.53],[s*1.15,.02,.40]],.095,.07);ellipsoid(wing,ivory,[s*1.15,.02,.40],[.12,.09,.14]);wings.push(wing);legs.push(wing);}
   tube(tail,coat,[[0,0,-.1],[0,-.02,-.65],[.12,.08,-1.15],[.18,.12,-1.3]],.28,.07);tail.scale.y=.38;root.userData.flying=true;
   for(const s of [-1,1])ellipsoid(body,coat,[s*.47,.54,-.62],[.23,.16,.27]);
  }else{
   tube(tail,coat,[[0,0,-.1],[.1,.28,-.49],[.16,.95,-.55],[.07,1.40,-.40],[-.12,1.42,-.11],[-.19,1.21,-.04]],.31,.19);tube(tail,accent,[[.06,.23,-.73],[.13,.86,-.83],[.07,1.30,-.66],[-.07,1.50,-.31]],.08,.035);
   for(const s of [-1,1]){legs.push(leg(body,coat,s,.10,.33));const arm=joint(body,'arm',[s*.37,1.03,.21]);ellipsoid(arm,coat,[-s*.03,-.18,.12],[.14,.25,.14]);}
   ellipsoid(body,mat('#a97641'),[0,.70,.56],[.22,.28,.22]);ellipsoid(body,wood,[0,.89,.56],[.25,.11,.24]);tube(body,wood,[[0,.94,.56],[.02,1.06,.57]],.035,.025);
   for(const s of [-1,1])tube(body,ivory,[[s*.15,1.16,-.37],[s*.16,.89,-.43],[s*.12,.61,-.38]],.025);
  }
 }else if(kind==='rabbit'){
  const coat=mat('#eee1cd');ellipsoid(body,coat,[0,.70,0],[.51,.58,.43]);head=joint(body,'head',[0,1.42,.13]);ellipsoid(head,coat,[0,0,0],[.58,.52,.47]);face(head,eyes as THREE.Group[],.25,.07,.43);for(const s of [-1,1]){const e=joint(head,'ear',[s*.24,.35,-.05]);e.rotation.z=-s*.13;ellipsoid(e,coat,[0,.39,0],[.17,.58,.13]);ellipsoid(e,rose,[0,.40,.105],[.085,.42,.025]);ears.push(e);legs.push(leg(body,coat,s,.15,.25));ellipsoid(body,coat,[s*.45,.73,.13],[.16,.29,.16]);}tail=joint(body,'tail',[0,.57,-.43]);ellipsoid(tail,coat,[0,0,-.05],[.23,.23,.23]);
 }else{
  ellipsoid(body,leaf,[0,.80,0],[.64,.73,.55]);head=joint(body,'head',[0,.95,.04]);ellipsoid(head,ivory,[0,0,.44],[.43,.37,.14]);face(head,eyes as THREE.Group[],.19,.07,.56);for(const s of [-1,1]){legs.push(leg(body,wood,s,.02,.22));ellipsoid(body,leaf,[s*.62,.78,0],[.17,.27,.17]);}tube(body,wood,[[0,1.39,0],[.05,1.75,0],[.02,1.93,0]],.055,.035);const a=ellipsoid(body,leaf,[.30,1.85,0],[.40,.11,.20]);a.rotation.z=.35;const b=ellipsoid(body,mat('#b0c77e'),[-.22,1.72,0],[.31,.10,.16]);b.rotation.z=-.38;
 }
 root.userData.legs=legs;root.userData.rig={body,head,tail,eyes,ears,wings};root.userData.footprintRadius=kind==='flying'?2.30:kind==='squirrel'?1.50:kind==='rabbit'?1:kind==='seed'?1.15:1.45;root.userData.height=deer?3:kind==='rabbit'?2.75:2.3;root.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});return root;
}

export function animateCreature(model:THREE.Group,time:number,walking:boolean){
 const rig=model.userData.rig;if(!rig)return;const flying=!!model.userData.flying;const phase=time*4.3;rig.body.position.y=walking&&!flying?Math.max(0,Math.sin(phase*2))*.018:0;rig.head.rotation.y=Math.sin(time*.8)*.075;rig.head.rotation.z=Math.sin(time*.53)*.025;
 model.userData.legs.forEach((limb:THREE.Object3D,i:number)=>{limb.rotation.x=walking&&!flying?Math.sin(phase+(i===0||i===3?0:Math.PI))*.20:0;});
 if(rig.tail)rig.tail.rotation.z=Math.sin(time*1.6)*.07;
 rig.ears.forEach((e:THREE.Object3D,i:number)=>{e.rotation.x=Math.sin(time*1.7+i)*.035;});
 const blink=time%5.3;const openness=blink<.12?Math.max(.08,Math.abs(blink-.06)/.06):1;rig.eyes.forEach((e:THREE.Object3D)=>{e.scale.y=openness;});
 rig.wings.forEach((wing:THREE.Object3D,i:number)=>{wing.rotation.z=Math.sin(time*1.5)*.08*(i===0?-1:1);});
}

export function car(){
 const g=new THREE.Group();g.name='noru-crossover';const body=mat('#e9eee9',.32),glass=mat('#314d50',.22),rubber=mat('#293331'),trim=mat('#52615e',.46),chrome=mat('#a9bab6',.32),light=mat('#fff3ce',.25),red=mat('#b75350');
 rounded(g,body,[0,.62,0],[1.60,.61,2.90],.20);rounded(g,trim,[0,.33,0],[1.55,.20,2.80],.09);rounded(g,glass,[0,1.06,-.10],[1.35,.68,1.91],.25);rounded(g,body,[0,1.35,-.15],[1.23,.12,1.38],.09);rounded(g,body,[0,.91,.99],[1.44,.20,.72],.12);rounded(g,body,[0,.98,-1.10],[1.40,.21,.56],.10);
 for(const side of [-1,1]){
  rounded(g,body,[side*.66,1.08,-.13],[.06,.53,.10],.03);rounded(g,body,[side*.74,.85,-.10],[.12,.13,1.90],.05);rounded(g,trim,[side*.79,.94,.58],[.23,.14,.29],.06);
  for(const z of [-.93,.91]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.20,32),rubber);wheel.rotation.z=Math.PI/2;wheel.position.set(side*.79,.34,z);g.add(wheel);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.20,.20,.215,24),chrome);hub.rotation.z=Math.PI/2;hub.position.copy(wheel.position);g.add(hub);const cap=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.23,16),trim);cap.rotation.z=Math.PI/2;cap.position.copy(wheel.position);g.add(cap);}
  rounded(g,light,[side*.51,.73,1.432],[.37,.10,.045],.025);rounded(g,red,[side*.49,.75,-1.43],[.38,.075,.035],.02);for(const z of [-.47,.38])rounded(g,trim,[side*.805,.79,z],[.018,.038,.19],.012);
 }
 rounded(g,trim,[0,.44,1.455],[1.04,.13,.035],.03);rounded(g,trim,[0,.45,-1.455],[.86,.11,.035],.03);rounded(g,chrome,[0,.69,1.456],[.62,.035,.025],.01);g.userData.footprintRadius=1.7;return g;
}
export function tree(){const g=new THREE.Group();tube(g,wood,[[0,0,0],[0,1.5,0],[0,2.3,0]],.17,.10);ellipsoid(g,leaf,[0,2.65,0],[1.02,1.33,.95]);ellipsoid(g,mat('#9ebb7e'),[-.48,2.45,.13],[.66,.92,.61]);return g;}
export function disposeScene(root:THREE.Object3D){const geometries=new Set<THREE.BufferGeometry>();root.traverse(o=>{if(o instanceof THREE.Mesh)geometries.add(o.geometry);});geometries.forEach(g=>g.dispose());}

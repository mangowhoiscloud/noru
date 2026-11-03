import * as THREE from 'three';
import {forestNoise,type ForestItem} from './forestLayout';

/** Shared meshes keep a layered forest inexpensive on the vehicle display. */
export function createForest(items:ForestItem[],reduced=false){
 const group=new THREE.Group();group.name='noru-living-forest';
 type Piece={position:THREE.Vector3;scale:THREE.Vector3;rotation:THREE.Euler;color:THREE.Color};
 const pieces:Record<string,Piece[]>={wood:[],fir:[],canopy:[],fern:[],stone:[],moss:[],floor:[],stem:[],petal:[],vine:[]},lights:THREE.Vector3[]=[],mistSites:ForestItem[]=[];
 const push=(key:string,p:number[],s:number[],color:string,rotation=[0,0,0])=>pieces[key].push({position:new THREE.Vector3(...p as [number,number,number]),scale:new THREE.Vector3(...s as [number,number,number]),rotation:new THREE.Euler(...rotation as [number,number,number]),color:new THREE.Color(color)});
 for(const item of items){const [x,z]=item.point,{radius:r,height:h,seed:n}=item,turn=n*Math.PI*2;
  if(['fir','canopy','ancient','sapling'].includes(item.kind)){
   push('wood',[x,h*.33,z],[h*.035,h*.66,h*.035],n>.4?'#705b46':'#73644c');
   push('floor',[x,.14,z],[r*.94,.16,r*.94],n>.5?'#91ad7d':'#9db585');
   for(let j=0;j<5;j++){const a=turn+j*1.256,px=x+Math.cos(a)*r*.65,pz=z+Math.sin(a)*r*.65;
    push('fern',[px,.6,pz],[.6,.8,1.25],j%2?'#749d6e':'#a5bb7d',[.4,a,.1]);
    if(j%2===0)push('moss',[px,.28,pz],[1.4,.36,1.1],'#7f9c69');
   }
   if(item.kind==='fir')for(let tier=0;tier<4;tier++)push('fir',[x,h*(.20+tier*.15),z],[r*(1-tier*.18),h*(.39-tier*.045),r*(1-tier*.18)],['#326b58','#427960','#54896b','#68966c'][tier],[0,turn+tier*.5,0]);
   else{
    for(let branch=0;branch<4;branch++){const a=turn+branch*Math.PI*.5,reach=r*.40;
     push('wood',[x+Math.cos(a)*reach*.5,h*.61,z+Math.sin(a)*reach*.5],[h*.012,h*.24,h*.012],'#776147',[Math.cos(a)*.48,0,-Math.sin(a)*.48]);
     push('canopy',[x+Math.cos(a)*reach,h*(.71+branch%2*.10),z+Math.sin(a)*reach],[r*.56,h*.15,r*.56],['#437d62','#598d67','#66956a','#7eaa79'][branch],[0,a,0]);
    }
    push('canopy',[x,h*.87,z],[r*.65,h*.16,r*.65],item.kind==='ancient'?'#659f88':'#83a877',[0,turn,0]);
    if(item.kind==='ancient'){
     for(let j=0;j<5;j++){const a=turn+j*1.25;push('wood',[x+Math.cos(a)*r*.17,.6,z+Math.sin(a)*r*.17],[.42,1.5,r*.24],'#7b6b50',[.9,a,0]);
      push('vine',[x+Math.cos(a)*r*.55,h*.43,z+Math.sin(a)*r*.55],[1,h*.32,1],'#8abbb0',[0,a,0]);
     }
     mistSites.push(item);
    }
   }
  }else if(item.kind==='fern'){
   for(let j=0;j<7;j++){const a=turn+j*Math.PI*2/7,l=r*(.7+forestNoise(n,j)*.25);push('fern',[x+Math.cos(a)*l*.36,.55+j%2*.22,z+Math.sin(a)*l*.36],[.42,h*.43,l*.62],j%2?'#5e936a':'#83a776',[.38,a,.1]);}
   push('moss',[x,.18,z],[r*.72,.35,r*.7],'#78915e');
  }else if(item.kind==='stone'){
   push('stone',[x,h*.42,z],[r*.83,h*.65,r*.72],n>.45?'#8e9c91':'#abb1a0',[.12,turn,.14]);
   push('moss',[x-.3,h*.87,z],[r*.66,.32,r*.5],'#82965d',[.06,turn,.1]);
   push('stone',[x+r*.62,.45,z+r*.45],[r*.33,.68,r*.31],'#a5ad9d',[.2,turn,.4]);
  }else{
   for(let j=0;j<3;j++){const a=turn+j*2.1,px=x+Math.cos(a)*r*.4,pz=z+Math.sin(a)*r*.4,y=h*(.60+j*.17);
    push('stem',[px,y*.5,pz],[.07,y,.07],'#7eaa8b');
    push('petal',[px,y,pz],[.48,.22,.48],j%2?'#d0b9df':'#a7d8c2',[0,a,.15]);lights.push(new THREE.Vector3(px,y+.2,pz));
   }
  }
 }
 const canopy=new THREE.SphereGeometry(1,10,8),rock=new THREE.DodecahedronGeometry(1,1),leaf=new THREE.SphereGeometry(1,7,4),trunk=new THREE.CylinderGeometry(.72,1,1,7);
 const fir=new THREE.LatheGeometry([new THREE.Vector2(.12,0),new THREE.Vector2(.74,.04),new THREE.Vector2(1,.15),new THREE.Vector2(.94,.27),new THREE.Vector2(.76,.45),new THREE.Vector2(.48,.78),new THREE.Vector2(.18,1.12),new THREE.Vector2(0,1.3)],10);
 const materials:THREE.MeshStandardMaterial[]=[],sway:{value:number}={value:0},nightValue={value:0},batches:{mesh:THREE.InstancedMesh;parts:Piece[];matrices:THREE.Matrix4[]}[]=[];
 let lastFocus=new THREE.Vector3(Infinity,0,Infinity),lastRange=0;
 const vine=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(.18,.35,.06),new THREE.Vector3(-.1,.65,0),new THREE.Vector3(0,1,0)]),10,.04,5,false);
 const geometries:Record<string,THREE.BufferGeometry>={wood:trunk,fir,canopy,fern:leaf,stone:rock,moss:leaf,floor:leaf,stem:trunk,petal:leaf,vine};
 for(const [kind,parts] of Object.entries(pieces)){
  if(!parts.length)continue;
  const material=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:kind==='stone'?.97:.86,emissive:kind==='petal'||kind==='vine'?'#6ebca7':'#000000',emissiveIntensity:0});materials.push(material);
  if(['fir','canopy','fern','petal'].includes(kind)){
   material.onBeforeCompile=shader=>{shader.uniforms.forestTime=sway;shader.vertexShader='uniform float forestTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    float phase=instanceMatrix[3].x*0.023+instanceMatrix[3].z*0.019;
    transformed.x+=sin(forestTime+phase)*0.018*max(0.0,position.y+0.6);
    transformed.z+=cos(forestTime*.73+phase)*0.012*max(0.0,position.y+0.6);
    #endif`);};
  }
  const mesh=new THREE.InstancedMesh(geometries[kind],material,parts.length),dummy=new THREE.Object3D();mesh.name='forest-'+kind;mesh.userData.noShadow=!['wood','fir','canopy'].includes(kind);
  const matrices:THREE.Matrix4[]=[];parts.forEach((p,i)=>{dummy.position.copy(p.position);dummy.scale.copy(p.scale);dummy.rotation.copy(p.rotation);dummy.updateMatrix();matrices.push(dummy.matrix.clone());mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,p.color);});mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=kind==='wood'||kind==='fir'||kind==='canopy';mesh.receiveShadow=true;group.add(mesh);batches.push({mesh,parts,matrices});
 }
 // Tiny luminous seeds stay in planting beds, never on the navigation surface.
 const motes=new THREE.BufferGeometry(),origins:number[]=[];
 lights.forEach((p,i)=>{if(i%2===0)origins.push(p.x,p.y+1+(i%5)*.35,p.z);});motes.setAttribute('position',new THREE.Float32BufferAttribute(origins,3));
 const glow=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{night:nightValue,time:sway},vertexShader:`uniform float time;varying float brightness;void main(){vec3 p=position;float phase=p.x*.11+p.z*.13;p.y+=sin(time*.7+phase)*.45;brightness=.55+.45*sin(time*.5+phase);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=3.5;}`,fragmentShader:`uniform float night;varying float brightness;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.)*night*brightness;gl_FragColor=vec4(.50,1.,.79,a);}`});
 const fireflies=new THREE.Points(motes,glow);fireflies.frustumCulled=false;group.add(fireflies);
 const fogGeometry=new THREE.PlaneGeometry(1,1),fogMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{night:nightValue},vertexShader:`varying vec2 uvv;void main(){uvv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 uvv;uniform float night;void main(){vec2 p=(uvv-.5)*2.;float a=exp(-dot(p,p)*4.5)*(.065+night*.045);gl_FragColor=vec4(mix(vec3(.72,.85,.77),vec3(.29,.55,.58),night),a);}`});
 mistSites.filter((_,i)=>i%3===0).forEach(item=>{const mist=new THREE.Mesh(fogGeometry,fogMaterial);mist.rotation.x=-Math.PI/2;mist.position.set(item.point[0],2.6,item.point[1]);mist.scale.set(item.radius*1.7,item.radius*1.7,1);mist.userData.noShadow=true;group.add(mist);});
 return {group,items,update:(time:number,night:number,visible:boolean,focus:THREE.Vector3,range:number,mobile=false)=>{group.visible=visible;sway.value=reduced?0:time*.45;nightValue.value=night;materials.forEach(m=>{if(m.emissive.getHex()!==0)m.emissiveIntensity=night*1.65;});fireflies.visible=night>.05;for(const {mesh} of batches)mesh.castShadow=!mesh.userData.noShadow&&(!mobile||mesh.name==='forest-wood');
  if(focus.distanceTo(lastFocus)>45||Math.abs(range-lastRange)>100){lastFocus.copy(focus);lastRange=range;for(const {mesh,parts,matrices} of batches){let count=0;parts.forEach((p,i)=>{if(Math.hypot(p.position.x-focus.x,p.position.z-focus.z)>range)return;mesh.setMatrixAt(count,matrices[i]);mesh.setColorAt(count,p.color);count++;});mesh.count=count;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}}
 },dispose:()=>{new Set(Object.values(geometries)).forEach(g=>g.dispose());fogGeometry.dispose();materials.forEach(m=>m.dispose());glow.dispose();fogMaterial.dispose();motes.dispose();}};
}

import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {creature,disposeScene} from './models';
import type {Species} from './domain';
const images=new Map<Species,string>();
export default function CreatureArt({kind,className=''}:{kind:Species;className?:string}){
 const ref=useRef<HTMLImageElement>(null);
 useEffect(()=>{if(images.has(kind)){if(ref.current)ref.current.src=images.get(kind)!;return;}let renderer:THREE.WebGLRenderer|undefined;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.setSize(320,320);renderer.setPixelRatio(1);const s=new THREE.Scene();s.add(new THREE.HemisphereLight('#ffffff','#79936b',3));const light=new THREE.DirectionalLight('#fff4d2',3);light.position.set(-3,5,7);s.add(light);const model=creature(kind);model.rotation.y=-.45;s.add(model);const camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.position.set(0,1.8,6.5);camera.lookAt(0,1.5,0);renderer.render(s,camera);const url=renderer.domElement.toDataURL();images.set(kind,url);if(ref.current)ref.current.src=url;disposeScene(s);}catch{/* text labels remain available without WebGL */}finally{renderer?.dispose();renderer?.forceContextLoss();}},[kind]);
 return <img ref={ref} className={`creature-art ${className}`} alt="" width="320" height="320"/>;
}

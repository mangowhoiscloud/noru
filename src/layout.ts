import {useEffect,useState} from 'react';

export const COMPACT_QUERY='(max-width: 850px), (max-height: 550px)';

export function useCompactLayout(){
 const [compact,setCompact]=useState(()=>window.matchMedia(COMPACT_QUERY).matches);
 useEffect(()=>{
  const query=window.matchMedia(COMPACT_QUERY),update=()=>setCompact(query.matches);
  query.addEventListener('change',update);
  return()=>query.removeEventListener('change',update);
 },[]);
 useEffect(()=>{
  const viewport=window.visualViewport;
  const update=()=>{
   if(!viewport||viewport.scale===1)document.documentElement.style.setProperty('--viewport-height',`${viewport?.height??window.innerHeight}px`);
  };
  update();viewport?.addEventListener('resize',update);window.addEventListener('resize',update);
  return()=>{viewport?.removeEventListener('resize',update);window.removeEventListener('resize',update);document.documentElement.style.removeProperty('--viewport-height');};
 },[]);
 return compact;
}

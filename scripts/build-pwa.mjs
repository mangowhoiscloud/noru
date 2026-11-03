import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root=new URL('../',import.meta.url),dist=new URL('dist/',root);
const assets=(await readdir(new URL('assets/',dist))).filter(f=>/\.(js|css|woff2?)$/.test(f)).map(f=>`/assets/${f}`);
const voice=JSON.parse(await readFile(new URL('audio/noru-v1/manifest.json',dist),'utf8'));
const audio=['/audio/noru-v1/manifest.json',...Object.values(voice.cues).map(c=>`/audio/noru-v1/${c.file}`)];
const core=['/index.html','/manifest.webmanifest','/fonts/GowunDodum-Regular.woff2','/research.html',...(await readdir(new URL('icons/',dist))).map(f=>`/icons/${f}`),...assets,...audio].sort();
const hash=createHash('sha256');
for(const path of core){hash.update(path);hash.update(await readFile(new URL(`.${path}`,dist)));}
const template=await readFile(new URL('scripts/sw-template.js',root),'utf8');
hash.update(template);
const version=hash.digest('hex').slice(0,16);
const worker=template.replace('__CACHE_NAME__',JSON.stringify(`noru-static-${version}`)).replace('__CORE_URLS__',JSON.stringify(core));
await writeFile(new URL('sw.js',dist),worker);
console.log(`PWA: ${core.length} files, cache ${version}, ${fileURLToPath(new URL('sw.js',dist))}`);

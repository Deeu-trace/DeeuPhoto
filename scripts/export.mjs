import fs from 'node:fs';
import path from 'node:path';
import {pipeline} from 'node:stream/promises';
import assert from 'node:assert/strict';

const base='http://127.0.0.1:8796';
async function get(url){
  const r=await fetch(base+url,{redirect:'error'});
  if(!r.ok)throw Error(url+' '+r.status);
  return r;
}
const catalog=await (await get('/api/catalog')).json();
const exposure=await (await get('/api/exposure')).json();
const out=fs.mkdtempSync('.local/export-');
function target(name){
  const file=path.join(out,name);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  return file;
}
function copy(name,to=name){
  fs.copyFileSync('dist/'+name,target(to));
}
async function save(url,name){
  const response=await get(url);
  await pipeline(response.body,fs.createWriteStream(target(name)));
}
for(const name of fs.readdirSync('dist')){
  if(/^[a-z-]+\.(js|css)$/.test(name))copy(name);
}
for(const name of ['coast.js','mark.svg','sizes.js'])copy('assets/'+name);
for(const folder of ['fonts','review/2025'])for(const file of fs.readdirSync('dist/assets/'+folder))copy('assets/'+folder+'/'+file);
for(const album of catalog.albums){
  for(const {id} of album.photos){
    assert(/^(\d+|[0-9a-f-]{36})$/.test(id));
    for(const kind of ['wall','large']){
      const file='assets/'+kind+'/'+id+'.webp';
      if(/^\d+$/.test(id))copy(file);
      else await save('/api/media/'+id+'/'+kind,file);
    }
  }
}
for(const {id,bytes} of catalog.designs){
  assert(/^[a-z0-9-]+$/.test(id));
  const name='assets/design/'+id;
  for(const kind of ['wall','hd']){
    const file=name+(kind==='hd'?'-hd':'')+'.webp';
    if(bytes)await save('/api/media/design/'+id+'/'+kind,file);
    else copy(file);
  }
  fs.copyFileSync(target(name+'.webp'),target(name+'-proof.webp'));
}
for(const v of catalog.videos){
  if(v.source!=='file'){v.cover='';continue}
  assert(/^[a-z0-9-]{1,60}$/.test(v.id));
  const prefix='assets/video/'+v.id;
  const file=prefix+(v.mime==='video/webm'?'.webm':'.mp4');
  await save(v.file,file);
  v.file='/'+file;
  if(v.poster){
    const response=await get(v.poster);
    const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[response.headers.get('content-type')];
    assert(ext);
    await pipeline(response.body,fs.createWriteStream(target(prefix+'.'+ext)));
    v.cover=v.poster='/'+prefix+'.'+ext;
  }
}
catalog.uploads=false;
catalog.revision=Date.now().toString(16).padStart(16,'0');
fs.writeFileSync(target('data/catalog.json'),JSON.stringify(catalog));
fs.writeFileSync(target('data/exposure.json'),JSON.stringify(exposure));
fs.writeFileSync(target('index.html'),fs.readFileSync('dist/index.html','utf8')
  .replace('<head>','<head><meta name="static-gallery" content="true"><meta name="deeu-static" content="true">'));
if(fs.existsSync('site')){
  assert(fs.existsSync('site/data/catalog.json'),'Move existing site directory first');
  fs.renameSync('site','.local/previous-'+Date.now());
}
fs.renameSync(out,'site');
console.log('Exported public portfolio to site/');


import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const read=p=>fs.readFileSync(p,'utf8');
const app=read('app.js');
const {albums,sizes,placeNames}=vm.runInNewContext(read('assets/sizes.js')+'\n'+app.split('const $=')[0]+'\n'+app.match(/const placeNames=.*;/)[0]+'\n;({albums,sizes,placeNames})');
const designBlock=app.match(/const designs\s*=\s*\[[\s\S]*?\n\];/)[0];
const {designs}=vm.runInNewContext(designBlock+'\n;({designs})');
const sql=x=>typeof x==='number'?x:"'"+String(x).replaceAll("'","''")+"'";
let seed=read('server/schema.sql');
if(!process.env.DEEU_TEST)seed=seed.replace("VALUES(2,'[]')",`VALUES(2,'["0","7","25","29","49","69","72","106","147","163"]')`);
for(const [i,a] of albums.entries()){
  const album=[a.slug,a.name,a.caption,a.place,placeNames[a.place],a.date,1,-i];
  seed+='INSERT OR IGNORE INTO albums(slug,name,caption,place,zh,date,published,created) VALUES('+album.map(sql)+');\n';
  for(const [position,id] of a.ids.entries()){
    seed+='INSERT OR IGNORE INTO photos(id,album,width,height,position) VALUES('+[String(id),a.slug,...sizes[id],position].map(sql)+');\n';
  }
}
for(const [i,d] of designs.entries()){
  seed+='INSERT OR IGNORE INTO designs(id,title,intro,width,height,position,bytes,hidden,created) VALUES('+[d.id,d.title,d.intro,d.w,d.h,i,0,0,-i].map(sql)+');\n';
}
fs.mkdirSync('.local',{recursive:true});
fs.writeFileSync('.local/bootstrap.sql',seed);
// Only copy explicit public files. Never serve the workspace or a demo bundle.
if(fs.existsSync('dist'))fs.rmSync('dist',{recursive:true});
fs.mkdirSync('dist');
function copy(src,dst=src){
  const target=path.join('dist',dst);
  if(!fs.lstatSync(src).isFile() || fs.statSync(src).size>25*1024*1024)throw Error(src);
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(src,target);
}
for(const p of ['app.js','opening.js','gear.js','cities.js','admin/footprints.js','footprints.js','footprints.css','exposure.js','exposure.css','assets/coast.js','carousel.js','title-ink.js','style.css','index.html','assets/sizes.js','assets/mark.svg','admin/index.html','admin/admin.js','admin/admin.css'])copy(p);
fs.writeFileSync("dist/index.html",read("index.html").replace("<head>",'<head><meta name="live-catalog" content="true">'));
import {sample} from './sample.mjs';
for(const [i,[w,h]] of sizes.entries()){
  const file='dist/assets/wall/'+i+'.webp';
  await sample(file,i,480,Math.round(480*h/w));
  fs.mkdirSync('dist/assets/large',{recursive:true});
  fs.copyFileSync(file,'dist/assets/large/'+i+'.webp');
}
for(const name of fs.readdirSync('assets/fonts'))if(/\.(woff2|txt)$/.test(name))copy('assets/fonts/'+name);
for(const [i,d] of designs.entries()){
  const base='dist/assets/design/'+d.id;
  await sample(base+'.webp',i+15,640,Math.round(640*d.h/d.w));
  fs.copyFileSync(base+'.webp',base+'-hd.webp');
}
for(let i=1;i<=8;i++){
  const base='assets/review/2025/', name='0'+i+'.jpg';
  if(fs.existsSync(base+name))copy(base+name);
  else await sample('dist/'+base+name,i,640,960);
  if([1,3,4,7].includes(i)){
    const {default:sharp}=await import('sharp');
    await sharp('dist/'+base+name).resize(360).toFile('dist/'+base+'preview-0'+i+'.webp');
  }
}

const archive=JSON.parse(read('server/exposure.json'));
const fields=[...new Set(Object.values(archive).flatMap(Object.keys))];
const records=Object.fromEntries(Object.entries(archive).map(([id,row])=>[id,fields.map(k=>row[k])]));
fs.writeFileSync('dist/_worker.js',read('server/worker.js').replace('/*PLATES*/null',()=>JSON.stringify({fields,records})));
copy('server/headers','_headers');
fs.writeFileSync('dist/_routes.json',JSON.stringify({version:1,include:['/api/*'],exclude:[]}));
console.log('Built',albums.length,'albums,',designs.length,'designs,',sizes.length,'images');

process.env.DEEU_TEST='1';
await import('./build.mjs');
import assert from 'node:assert/strict';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {readFileSync as read} from 'node:fs';
const mf=new Miniflare(convertV4MiniflareOptions({workers:[{name:"test",modules:true,script:read('server/worker.js','utf8').replace('/*PLATES*/null',JSON.stringify({fields:['ISO'],records:{0:[100],1:[200],ghost:[800]}})),compatibilityDate:'2026-06-01',
  bindings:{},d1Databases:['DB'],r2Buckets:['MEDIA']}]}));
try{
 const db=await mf.getD1Database('DB');
 const sql=read('.local/bootstrap.sql','utf8').replaceAll('\n',' ').split(';').filter(s=>s.trim()).map(s=>db.prepare(s));
 for(let i=0;i<2;i++)await db.batch(sql);
 assert.equal((await mf.dispatchFetch('https://example.com/api/admin')).status,403);
 const url='http://127.0.0.1/api/';
 const call=(path,opts={},ok=200)=>mf.dispatchFetch(url+path,opts).then(r=>{assert.equal(r.status,ok,path);return r});
 const post=(path,obj,ok)=>call(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)},ok);
 const postForm=async(path,form,ok)=>{const payload=new Response(form);return call(path,{method:'POST',headers:{'content-type':payload.headers.get('content-type')},body:await payload.arrayBuffer()},ok)};
 const list=async()=> (await (await call('catalog')).json()).albums;
 const core=albums=>JSON.parse(JSON.stringify(albums)).map(a=>{delete a.created;return a});
 await testFeatured({db,call,post,assert});
 const capture=async()=> (await (await call('exposure')).json()).records;
 assert.deepEqual(await capture(),{0:[100],1:[200]});
 await db.prepare("UPDATE photos SET listed=0 WHERE id='1'").run();
 assert.deepEqual(await capture(),{0:[100]});
 await db.prepare("UPDATE albums SET published=0 WHERE slug='daydream'").run();
 assert.deepEqual(await capture(),{});
 await db.prepare("UPDATE photos SET listed=1 WHERE id='1'").run();
 await db.prepare("UPDATE albums SET published=1 WHERE slug='daydream'").run();
 console.log('PASS: exposure excludes unknown, hidden and unpublished records');
 const point={slug:'daydream',id:'0',x:0,y:86.5};
 await post('focus',{...point,x:-1},400);
 await post('focus',{...point,y:101},400);
 await post('focus',{...point,slug:'nightfall'},404);
 await post('focus',point);
 const readPoint=async endpoint=>(await (await call(endpoint)).json()).albums.flatMap(a=>a.photos).find(p=>p.id==='0');
 for(const endpoint of ['admin','catalog']){
   const p=await readPoint(endpoint);
   assert.deepEqual([p.focusX,p.focusY],[0,86.5]);
 }
 await post('focus',{...point,x:100,y:50});
 assert.equal((await readPoint('catalog')).focusX,100);
 console.log('PASS: focus persistence, photo ownership and bounds');
 const initial=await list();
 assert.equal(initial.length,6);assert.equal(initial.flatMap(a=>a.photos).length,181);
 // 后台已关闭令牌校验：直接可读
 const admin0=await (await call('admin')).json();
 assert.equal(admin0.albums.length,6);assert.equal(admin0.designs.length,6);
 assert.equal((await (await call('catalog')).json()).designs.length,6);
 // 影集排序
 const beforeOrder=admin0.albums.map(a=>a.slug);
 const reversed=[...beforeOrder].reverse();
 await post('albums/reorder',{ids:reversed});
 assert.deepEqual((await list()).map(a=>a.slug),reversed);
 await post('albums/reorder',{ids:beforeOrder});
 assert.deepEqual(core(await list()),core(initial));
 // 影集资料校验与新建
 const slug='demo-test';
 await post('album',{slug,name:'<bad>'},400);
 await post('album',{slug,name:'测试',place:'Japan',zh:'日本'});
 const form=new FormData();
 form.set('slug',slug);form.set('width','100');form.set('height','100');
 const file=read('dist/assets/wall/2.webp');
 for(const key of ['wall','large','original'])form.set(key,new Blob([file],{type:'image/webp'}),'test.webp');
 const {id}=await (await postForm('upload',form,201)).json();
 const media='media/'+id+'/';
 await call('media/00000000-0000-4000-8000-000000000000/wall',{},404);
 await post('publish',{slug,value:true});
 assert.equal((await list()).length,6);
 await post('listed',{slug,id,value:true});
 await post('cover',{slug,id});
 assert.equal((await list())[0].photos[0].id,id);
 await call(media+'wall');await call(media+'large');await call(media+'original');
 assert.deepEqual(Buffer.from(await (await call(media+'original')).arrayBuffer()),file);
 // 批量选入 / 移出
 await post('listed',{slug,ids:[id],value:false});
 assert.equal((await list()).length,6);
 await post('listed',{slug,ids:[id],value:true});
 assert.equal((await list()).length,7);
 await post('publish',{slug,value:false});
 assert.deepEqual(core(await list()),core(initial));
 await post('carousel',{ids:[],previous:[]},410);
 // 封面
 const a=initial[0], wide=a.photos[2].id, tall=a.photos[3].id;
 await post('cover',{slug:a.slug,id:wide,kind:'landscape'});
 await post('cover',{slug:a.slug,id:tall,kind:'portrait'});
 const updated=(await list())[0];
 assert.equal(updated.cover,wide);assert.equal(updated.portrait,tall);
 await post('cover',{slug:a.slug,id:initial[1].photos[0].id,kind:'portrait'},400);
 await post('listed',{slug:a.slug,id:tall,value:false});
 assert.notEqual((await list())[0].portrait,tall);
 // 照片删除与影集删除
 await post('photos/delete',{ids:[id]});
 const adminAfterPhoto=await (await call('admin')).json();
 assert.equal(adminAfterPhoto.albums.find(x=>x.slug===slug).photos.length,0);
 await call(media+'wall',{},404);
 await post('album/delete',{slug});
 assert.equal((await (await call('admin')).json()).albums.some(x=>x.slug===slug),false);
 // 平面设计：上传、改字、隐藏、排序、删除
 const dform=new FormData();
 dform.set('title','测试设计');dform.set('intro','测试说明');dform.set('width','1920');dform.set('height','1080');
 dform.set('wall',new Blob([read('dist/assets/design/design-moon.webp')],{type:'image/webp'}),'wall.webp');
 dform.set('hd',new Blob([read('dist/assets/design/design-moon-hd.webp')],{type:'image/webp'}),'hd.webp');
 const {id:did}=await (await postForm('design/upload',dform,201)).json();
 assert.match(did,/^design-[a-z0-9]+$/);
 const designMedia='media/design/'+did+'/';
 await call(designMedia+'wall');await call(designMedia+'hd');
 let designs=(await (await call('catalog')).json()).designs;
 assert.equal(designs.length,7);assert.equal(designs.at(-1).id,did);assert.ok(designs.at(-1).bytes>0);
 await post('design/save',{id:did,title:'测试设计改',intro:'新说明'});
 designs=(await (await call('catalog')).json()).designs;
 assert.equal(designs.find(d=>d.id===did).title,'测试设计改');
 await post('design/hidden',{id:did,value:true});
 assert.equal((await (await call('catalog')).json()).designs.length,6);
 await post('design/hidden',{id:did,value:false});
 assert.equal((await (await call('catalog')).json()).designs.length,7);
 const designIds=(await (await call('admin')).json()).designs.map(d=>d.id);
 await post('designs/reorder',{ids:[...designIds].reverse()});
 assert.deepEqual((await (await call('catalog')).json()).designs.map(d=>d.id),[...designIds].reverse());
 await post('design/delete',{id:did});
 assert.equal((await (await call('catalog')).json()).designs.length,6);
 await call(designMedia+'wall',{},404);
 // 视频：粘贴 B 站链接、解析信息、站内/跳转模式、隐藏、排序、刷新、删除
 await post('video',{url:'https://example.com/video/BV1K5Mjz4EcP'},400);
 await post('video',{url:'不是链接'},400);
 await call('video/cover/NOPE',{},404);
 const added=await (await call('video',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({url:'【测试】 https://www.bilibili.com/video/BV1K5Mjz4EcP/?share_source=copy_web',mode:'embed'})},201)).json();
 assert.equal(added.id,'BV1K5Mjz4EcP');
 assert.equal(added.video.bvid,'BV1K5Mjz4EcP');
 assert.equal(added.video.mode,'embed');
 assert.match(added.video.embed,/^https:\/\/player\.bilibili\.com\/player\.html\?/);
 assert.ok(added.video.embed.includes('isOutside=true')&&added.video.embed.includes('bvid=BV1K5Mjz4EcP'));
 assert.match(added.video.url,/^https:\/\/www\.bilibili\.com\/video\/BV1K5Mjz4EcP/);
 assert.ok(added.video.title);
 await post('video',{url:'https://www.bilibili.com/video/BV1K5Mjz4EcP'},409);
 let pubVideos=(await (await call('catalog')).json()).videos;
 assert.equal(pubVideos.length,1);
 assert.equal(pubVideos[0].mode,'embed');
 assert.equal(pubVideos[0].hidden,undefined);
 assert.ok(pubVideos[0].cover===null||pubVideos[0].cover==='/api/video/cover/BV1K5Mjz4EcP');
 if(added.meta)await call('video/cover/BV1K5Mjz4EcP');
 await post('video/mode',{id:'BV1K5Mjz4EcP',mode:'link'});
 assert.equal((await (await call('catalog')).json()).videos[0].mode,'link');
 await post('video/mode',{id:'BV1K5Mjz4EcP',mode:'bad'},400);
 await post('video/hidden',{id:'BV1K5Mjz4EcP',value:true});
 assert.equal((await (await call('catalog')).json()).videos.length,0);
 assert.equal((await (await call('admin')).json()).videos[0].hidden,true);
 await post('video/hidden',{id:'BV1K5Mjz4EcP',value:false});
 await post('videos/reorder',{ids:['BV1K5Mjz4EcP']});
 await post('videos/reorder',{ids:['BV1K5Mjz4EcP','extra']},409);
 if(added.meta){
   const refreshed=await post('video/refresh',{id:'BV1K5Mjz4EcP'});
   assert.equal((await refreshed.json()).ok,true);
 }
 await post('video/delete',{id:'BV1K5Mjz4EcP'});
 assert.equal((await (await call('catalog')).json()).videos.length,0);
 // 本地上传视频：上传、封面、流式 Range、资料修改、隐藏、删除
 const vform=new FormData();
 vform.set('id','annual-demo');vform.set('title','2024 年度摄影总结');vform.set('subtitle','测试副标题');
 vform.set('url','https://www.bilibili.com/video/BV1wE6hYYEn6/');
 vform.set('duration','12.5');vform.set('width','1920');vform.set('height','1080');
 const bytes=new Uint8Array(2048);for(let i=0;i<bytes.length;i++)bytes[i]=i%251;
 vform.set('file',new Blob([bytes],{type:'video/mp4'}),'annual.mp4');
 vform.set('poster',new Blob([read('dist/assets/wall/2.webp')],{type:'image/webp'}),'poster.webp');
 const uploaded=await (await postForm('video/upload',vform,201)).json();
 assert.equal(uploaded.id,'annual-demo');
 assert.equal(uploaded.video.source,'file');
 assert.equal(uploaded.video.file,'/api/video/file/annual-demo');
 assert.equal(uploaded.video.poster,'/api/video/poster/annual-demo');
 assert.equal(uploaded.video.subtitle,'测试副标题');
 assert.equal(uploaded.video.size,2048);
 const fullFile=await call('video/file/annual-demo');
 assert.equal(fullFile.headers.get('accept-ranges'),'bytes');
 assert.equal(fullFile.headers.get('content-type'),'video/mp4');
 assert.equal((await fullFile.arrayBuffer()).byteLength,2048);
 const rangeRes=await call('video/file/annual-demo',{headers:{Range:'bytes=0-3'}},206);
 assert.equal(rangeRes.headers.get('content-range'),'bytes 0-3/2048');
 assert.deepEqual([...new Uint8Array(await rangeRes.arrayBuffer())],[0,1,2,3]);
 const suffixRes=await call('video/file/annual-demo',{headers:{Range:'bytes=-4'}},206);
 assert.equal(suffixRes.headers.get('content-range'),'bytes 2044-2047/2048');
 assert.equal((await suffixRes.arrayBuffer()).byteLength,4);
 await call('video/file/annual-demo',{headers:{Range:'bytes=9999-'}},416);
 await call('video/file/annual-demo',{method:'HEAD'});
 const posterRes=await call('video/poster/annual-demo');
 assert.equal(posterRes.headers.get('content-type'),'image/webp');
 let catV=(await (await call('catalog')).json()).videos;
 assert.equal(catV.length,1);
 assert.equal(catV[0].source,'file');
 assert.equal(catV[0].poster,'/api/video/poster/annual-demo');
 assert.equal(catV[0].url,'https://www.bilibili.com/video/BV1wE6hYYEn6/');
 const adminV=(await (await call('admin')).json()).videos;
 assert.equal(adminV[0].size,2048);assert.equal(adminV[0].hidden,false);
 await post('video/save',{id:'annual-demo',title:'2024 年度摄影总结（改）',subtitle:'新简介',url:''});
 catV=(await (await call('catalog')).json()).videos;
 assert.equal(catV[0].title,'2024 年度摄影总结（改）');assert.equal(catV[0].subtitle,'新简介');assert.equal(catV[0].url,'');
 await post('video/save',{id:'annual-demo',title:'x',url:'javascript:alert(1)'},400);
 await post('video/hidden',{id:'annual-demo',value:true});
 assert.equal((await (await call('catalog')).json()).videos.length,0);
 await post('video/hidden',{id:'annual-demo',value:false});
 await post('video/delete',{id:'annual-demo'});
 assert.equal((await (await call('catalog')).json()).videos.length,0);
 await call('video/file/annual-demo',{},404);
 await call('video/poster/annual-demo',{},404);
 console.log('PASS: open admin, album reorder, upload, batch listed, visibility, cover, carousel, delete, design CRUD, video link/upload/range/poster/save/delete');
}finally{await mf.dispose()}

async function testFeatured({db,call,post,assert}){
 const queue=async path=>{
   const data=await (await call(path)).json();
   if(path==='catalog')assert.deepEqual(data.carousel,data.featured);
   else assert.ok(!('carousel' in data));
   return data.featured;
 };
 const stored=async key=>(await db.prepare('SELECT sequence FROM homepage WHERE id=?').bind(key).first())?.sequence;
 const mkAlbum=async(slug,photos,published)=>{
   await db.prepare('INSERT INTO albums(slug,name,caption,place,zh,date,published,created) VALUES(?,?,?,?,?,?,?,?)')
     .bind(slug,slug,'','','','',published,Date.now()).run();
   for(const [i,[id,listed]] of photos.entries()){
     await db.prepare('INSERT INTO photos(id,album,width,height,position,listed) VALUES(?,?,?,?,?,?)')
       .bind(id,slug,100,100,i,listed).run();
   }
 };
 const carousel='["106"]';
 await db.prepare('INSERT OR REPLACE INTO homepage(id,sequence) VALUES(1,?)').bind(carousel).run();
 const a='test-a',b='test-b',ids=['901','902','903'];
 await mkAlbum(a,[[ids[0],1],[ids[1],0]],0);
 await mkAlbum(b,[[ids[2],1]],1);
 assert.deepEqual(await queue('admin'),[]);
 assert.deepEqual(await queue('catalog'),[]);
 for(const previous of [null,undefined,'x'])await post('featured',{ids,previous},400);
 for(const bad of ['x',[1],['901','901'],['missing'],Array.from({length:2001},(_,i)=>String(i))]){
   await post('featured',{ids:bad,previous:[]},400);
 }
 await post('featured',{ids,previous:['901']},409);
 await post('featured',{ids,previous:[]});
 assert.deepEqual(await queue('admin'),ids);
 assert.deepEqual(await queue('catalog'),['903']);
 const city=async path=>(await (await call(path)).json()).footprints[101];
 const choice={ids:['903','902','901'],albums:[b,a]};
 const saveCity=(payload,status=200)=>post('footprints',{key:101,previous:null,...choice,...payload},status);
 for(const bad of [{key:2},{ids:['901','901']},{ids:['missing']},{albums:['missing']},{previous:'x'}])await saveCity(bad,400);
 assert.equal(await city('admin'),undefined);
 await saveCity({});
 await saveCity({},409);
 assert.deepEqual(await city('admin'),choice);
 assert.deepEqual(await city('catalog'),{ids:['903'],albums:[b]});
 assert.deepEqual(await queue('catalog'),['903']);
 await post('publish',{slug:a,value:true});
 assert.deepEqual(await queue('catalog'),['901','903']);
 await post('listed',{slug:a,id:'902',value:true});
 assert.deepEqual(await queue('catalog'),ids);
 assert.deepEqual(await city('catalog'),choice);
 const changed={ids,albums:[a,b]};
 await saveCity({previous:choice,...changed});
 assert.deepEqual(await city('catalog'),changed);
 await post('featured',{ids:[],previous:[]},409);
 await post('photos/delete',{ids:['901']});
 assert.deepEqual(JSON.parse(await stored(2)),['902','903']);
 assert.deepEqual(await city('admin'),{ids:['902','903'],albums:[a,b]});
 await post('album/delete',{slug:a});
 assert.deepEqual(JSON.parse(await stored(2)),['903']);
 assert.deepEqual(await city('admin'),{ids:['903'],albums:[b]});
 await post('album/delete',{slug:b});
 assert.equal(await stored(2),'[]');
 assert.deepEqual(await city('admin'),{ids:[],albums:[]});
 await saveCity({previous:{ids:[],albums:[]},ids:[],albums:[]});
 console.log('PASS: city visibility, ordered photos, albums, stale writes and deletion');
 assert.deepEqual(await queue('catalog'),[]);
 assert.equal(await stored(1),carousel);
 console.log('PASS: featured validation, visibility, stale writes, deletion and featured carousel');
}

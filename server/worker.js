const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(error,status=400)=>json({error},status);
// The editing worker is for loopback development only.
function local(req){
  const url=new URL(req.url);
  return ['localhost','127.0.0.1','[::1]'].includes(url.hostname);
}
async function authorized(req){return local(req)}

// Only the loopback worker has credentials. Coalesce open tabs and cache failures too.
let analyticsCache;
async function readTraffic(env,at){
  const query=`query Traffic($account: String!, $start: Time!, $end: Time!) {
    viewer { accounts(filter: { accountTag: $account }) {
      rumPageloadEventsAdaptiveGroups(limit: 1, filter: {
        requestHost: "example.com", datetime_geq: $start, datetime_lt: $end
      }) { count sum { visits } }
    } }
  }`;
  const variables={account:env.CF_ACCOUNT_ID,start:new Date(at-86400000).toISOString(),end:new Date(at).toISOString()};
  const response=await fetch('https://api.cloudflare.com/client/v4/graphql',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(10000),
    headers:{Authorization:'Bearer '+env.CF_ANALYTICS_TOKEN,'Content-Type':'application/json'},
    body:JSON.stringify({query,variables})
  });
  const body=await response.json();
  const rows=body.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups;
  if(!response.ok||body.errors?.length||!Array.isArray(rows))
    return {error:'无法读取统计，请检查令牌的账户分析读取权限和站点配置。'};
  if(!rows.length)return {at,empty:true};
  const {count, sum}=rows[0];
  if(!Number.isFinite(count)||!Number.isFinite(sum?.visits))return {error:'统计数据格式异常'};
  return {at,views:count,visits:sum.visits};
}
async function traffic(env){
  if(!env.CF_ACCOUNT_ID||!env.CF_ANALYTICS_TOKEN)return json({setup:true});
  const now=Date.now();
  if(!analyticsCache||analyticsCache.until<=now){
    analyticsCache={until:now+600000,result:readTraffic(env,now).catch(()=>({error:'暂时无法连接 Cloudflare，稍后自动重试。'}))};
  }
  const data=await analyticsCache.result;
  return data.error?fail(data.error,502):json(data);
}

/* ---------- B 站视频：官方外链播放器 + 公开视频详情接口 ---------- */
const BILI_HEADERS={
  'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  'Referer':'https://www.bilibili.com/'
};
const videoMode=m=>m===1||m==='link'?'link':'embed';
function userError(message){
  const err=Error(message);
  err.fatal=true;
  return err;
}
function normalizeCover(raw){
  try{
    const u=new URL(String(raw||''));
    if(!/^([a-z0-9-]+\.)*hdslb\.com$/i.test(u.hostname))return '';
    u.protocol='https:';
    return u.href;
  }catch{return '';}
}
function canonicalVideoUrl(bvid,page,aid){
  const base=bvid?'https://www.bilibili.com/video/'+bvid:'https://www.bilibili.com/video/av'+aid;
  return page>1?base+'?p='+page:base;
}
function embedVideoUrl(bvid,cid,page,aid){
  const q=new URLSearchParams();
  q.set('isOutside','true');
  if(bvid)q.set('bvid',bvid);
  else if(aid)q.set('aid',String(aid));
  if(cid)q.set('cid',String(cid));
  q.set('p',String(page||1));
  q.set('autoplay','0');
  q.set('danmaku','0');
  q.set('high_quality','1');
  return 'https://player.bilibili.com/player.html?'+q.toString();
}
async function parseVideoLink(input){
  const text=String(input??'').trim();
  if(!text||text.length>500)throw userError('请粘贴 B 站视频链接');
  let raw=text.match(/https?:\/\/[^\s"'<>]+/i)?.[0]||'';
  if(!raw){
    const bare=text.match(/(?:^|\s)((?:www\.|m\.)?bilibili\.com\/[^\s"'<>]+|b23\.tv\/[^\s"'<>]+)/i);
    if(bare)raw='https://'+bare[1];
  }
  if(!raw)throw userError('没有识别到 B 站链接');
  let u;
  try{u=new URL(raw)}catch{throw userError('链接格式不正确');}
  if(!['http:','https:'].includes(u.protocol))throw userError('链接格式不正确');
  if(!/(^|\.)(bilibili\.com|b23\.tv)$/i.test(u.hostname))throw userError('请粘贴 B 站视频链接');
  if(/(^|\.)b23\.tv$/i.test(u.hostname)){
    let res;
    try{res=await fetch(u.href,{redirect:'follow',headers:BILI_HEADERS,signal:AbortSignal.timeout(8000)});}
    catch{throw userError('短链接解析失败，请改用视频页完整链接');}
    if(!res.ok)throw userError('短链接解析失败，请改用视频页完整链接');
    try{u=new URL(res.url||u.href);}catch{throw userError('短链接解析失败');}
    if(!/(^|\.)bilibili\.com$/i.test(u.hostname))throw userError('短链接没有指向 B 站视频');
  }
  let bvid='',aid=0;
  const bm=u.pathname.match(/\/video\/(BV[0-9A-Za-z]{10})(?:\/|$)/i)||u.href.match(/[?&]bvid=(BV[0-9A-Za-z]{10})/i);
  if(bm)bvid='BV'+bm[1].slice(2);
  const am=u.pathname.match(/\/video\/av(\d+)/i);
  if(am)aid=Number(am[1])>0?Number(am[1]):0;
  if(!bvid&&!aid)throw userError('只支持 B 站普通视频链接（BV / av 号）');
  const p=u.searchParams.get('p');
  let page=p?Number(p):1;
  if(!Number.isInteger(page)||page<1||page>9999)page=1;
  return {bvid,aid,page};
}
async function fetchBiliMeta(parsed){
  const query=parsed.bvid?'bvid='+encodeURIComponent(parsed.bvid):'aid='+encodeURIComponent(String(parsed.aid||0));
  let res;
  try{res=await fetch('https://api.bilibili.com/x/web-interface/view?'+query,{headers:BILI_HEADERS,signal:AbortSignal.timeout(8000)});}
  catch{throw Error('无法连接 B 站接口');}
  if(!res.ok)throw Error('B 站接口暂时不可用');
  let payload;
  try{payload=await res.json();}catch{throw Error('B 站接口返回异常');}
  const code=Number(payload?.code);
  if(code!==0||!payload?.data){
    if(code===62002)throw userError('该视频不可见（可能已下架或仅限登录观看）');
    if(code===62004)throw userError('该视频正在审核中');
    if([-400,-403,-404].includes(code))throw userError('视频不存在或无法访问，请检查链接');
    throw Error(payload?.message?'B 站接口提示：'+payload.message:'B 站接口暂时不可用');
  }
  const d=payload.data;
  const pages=Array.isArray(d.pages)?d.pages:[];
  const page=parsed.page||1;
  if(page>1&&pages.length&&!pages.some(p=>Number(p.page)===page))throw userError(`该视频没有第 ${page} P`);
  if(pages.length&&page>pages.length)throw userError(`该视频只有 ${pages.length} P`);
  const selected=pages.find(p=>Number(p.page)===page)||pages[0]||null;
  const bvid=String(d.bvid||parsed.bvid||'').trim();
  if(!/^BV[0-9A-Za-z]{10}$/.test(bvid))throw Error('B 站返回的视频编号异常');
  const title=(String(d.title||'').trim()||bvid).slice(0,200);
  const partRaw=String(selected?.part||'').trim().slice(0,200);
  const aid=Number(d.aid)||0;
  const cid=Number(selected?.cid)||Number(d.cid)||0;
  return {
    bvid,aid,cid,page,
    title,
    part:partRaw&&partRaw!==title?partRaw:'',
    owner:String(d.owner?.name||'').trim().slice(0,100),
    duration:Number(selected?.duration)||Number(d.duration)||0,
    cover:normalizeCover(d.pic),
    url:canonicalVideoUrl(bvid,page,aid),
    embed:embedVideoUrl(bvid,cid,page,aid)
  };
}
function fallbackVideo(parsed){
  if(!parsed.bvid)return null;
  const page=parsed.page||1;
  return {
    bvid:parsed.bvid,aid:0,cid:0,page,
    title:parsed.bvid,part:'',owner:'',duration:0,cover:'',
    url:canonicalVideoUrl(parsed.bvid,page,0),
    embed:embedVideoUrl(parsed.bvid,0,page,0)
  };
}
function cleanBiliLink(raw){
  const value=String(raw??'').trim();
  if(!value)return '';
  try{
    const u=new URL(value);
    if(!['http:','https:'].includes(u.protocol)||!/(^|\.)(bilibili\.com|b23\.tv)$/i.test(u.hostname))return null;
    u.protocol='https:';
    return u.href;
  }catch{return null;}
}
const videoJoinSQL='SELECT videos.*, video_files.video_id AS vf_id, video_files.mime AS vf_mime, video_files.size AS vf_size, video_files.duration AS vf_duration, video_files.width AS vf_width, video_files.height AS vf_height, video_files.poster_key AS vf_poster, video_files.subtitle AS vf_subtitle FROM videos LEFT JOIN video_files ON video_files.video_id=videos.id ';
function loadVideoJoin(db,id){
  return db.prepare(videoJoinSQL+'WHERE videos.id=?').bind(id).first();
}
function videoFromRow(v,admin){
  if(v.vf_id){
    const poster=v.vf_poster?'/api/video/poster/'+encodeURIComponent(v.id):null;
    return {
      id:v.id,source:'file',title:v.title,subtitle:v.vf_subtitle||'',
      duration:Number(v.vf_duration)||Number(v.duration)||0,
      width:Number(v.vf_width)||0,height:Number(v.vf_height)||0,
      poster,cover:poster,mime:v.vf_mime||'video/mp4',
      file:'/api/video/file/'+encodeURIComponent(v.id),url:v.url||'',
      ...(admin?{hidden:!!v.hidden,position:v.position,created:v.created,size:Number(v.vf_size)||0}:{})
    };
  }
  return {
    id:v.id,source:'bilibili',bvid:v.bvid,aid:v.aid,cid:v.cid,page:v.page,
    title:v.title,part:v.part,owner:v.owner,duration:v.duration,
    cover:v.cover?'/api/video/cover/'+encodeURIComponent(v.id):null,
    url:v.url,embed:v.embed,mode:videoMode(v.mode),
    ...(admin?{hidden:!!v.hidden,position:v.position,meta:!!v.meta}:{})
  };
}
async function videoUpload(req,env){
  if(!env.MEDIA)return fail('未启用 R2',503);
  if(+req.headers.get('content-length')>100*1024*1024)return fail('文件过大：单次上传上限约 100 MB，请压缩、分段或改用 R2 直传',413);
  const form=await req.formData();
  const file=form.get('file');
  if(!(file instanceof File)||!file.size)return fail('请选择视频文件');
  const mime=file.type==='video/webm'?'video/webm':file.type==='video/mp4'?'video/mp4':null;
  if(!mime)return fail('仅支持 MP4（H.264/AAC）或 WebM 视频');
  if(file.size>90*1024*1024)return fail('视频不能超过 90 MB（受单次上传约 100 MB 上限限制）',413);
  const title=String(form.get('title')??'').trim();
  const subtitle=String(form.get('subtitle')??'').trim();
  if(!title||title.length>80)return fail('请填写标题（最多 80 字）');
  if(subtitle.length>300)return fail('副标题最多 300 字');
  const link=cleanBiliLink(form.get('url'));
  if(link===null)return fail('B 站链接格式不正确（需为 bilibili.com 或 b23.tv 链接）');
  const duration=Number(form.get('duration'))||0;
  const width=Number(form.get('width'))||0,height=Number(form.get('height'))||0;
  if(!Number.isFinite(duration)||duration<0||duration>86400)return fail('视频时长无效');
  if(![width,height].every(n=>Number.isInteger(n)&&n>=0&&n<=16000))return fail('视频尺寸无效');
  const poster=form.get('poster');
  const hasPoster=poster instanceof File&&poster.size>0;
  if(hasPoster&&(!['image/jpeg','image/png','image/webp'].includes(poster.type)||poster.size>4*1024*1024))return fail('封面需为 JPG / PNG / WebP，且不超过 4 MB');
  const rawId=String(form.get('id')??'').trim();
  const id=rawId||('video-'+crypto.randomUUID().replaceAll('-','').slice(0,10));
  if(!/^[a-z0-9-]{1,60}$/.test(id))return fail('视频标识无效');
  const existing=await env.DB.prepare('SELECT id FROM videos WHERE id=?').bind(id).first();
  const oldFile=existing?await env.DB.prepare('SELECT file_key,poster_key,poster_mime FROM video_files WHERE video_id=?').bind(id).first():null;
  const stamp=Date.now(),tag=crypto.randomUUID().slice(0,6);
  const ext=mime==='video/webm'?'webm':'mp4';
  const fileKey='videos/'+id+'/'+stamp+'-'+tag+'.'+ext;
  let posterKey='',posterMime='';
  if(hasPoster){
    posterMime=poster.type;
    posterKey='videos/'+id+'/'+stamp+'-'+tag+'.'+(posterMime==='image/webp'?'webp':posterMime==='image/png'?'png':'jpg');
  }else if(oldFile?.poster_key){
    posterKey=oldFile.poster_key;posterMime=oldFile.poster_mime||'';
  }
  const freshKeys=[fileKey,...(hasPoster?[posterKey]:[])];
  try{
    await env.MEDIA.put(fileKey,file.stream(),{httpMetadata:{contentType:mime}});
    if(hasPoster)await env.MEDIA.put(posterKey,poster.stream(),{httpMetadata:{contentType:posterMime}});
    if(existing){
      await env.DB.batch([
        env.DB.prepare("UPDATE videos SET title=?,bvid='',aid=0,cid=0,page=1,part='',owner='',cover='',duration=?,url=?,embed='',mode=0,meta=1 WHERE id=?")
          .bind(title,Math.round(duration),link||'',id),
        env.DB.prepare('INSERT INTO video_files(video_id,file_key,mime,size,duration,width,height,poster_key,poster_mime,subtitle,created) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(video_id) DO UPDATE SET file_key=excluded.file_key,mime=excluded.mime,size=excluded.size,duration=excluded.duration,width=excluded.width,height=excluded.height,poster_key=excluded.poster_key,poster_mime=excluded.poster_mime,subtitle=excluded.subtitle')
          .bind(id,fileKey,mime,file.size,duration,width,height,posterKey,posterMime,subtitle,stamp)
      ]);
    }else{
      const next=await env.DB.prepare('SELECT COALESCE(MAX(position),-1)+1 AS n FROM videos').first();
      await env.DB.batch([
        env.DB.prepare('INSERT INTO videos(id,bvid,aid,cid,page,title,part,owner,cover,duration,url,embed,mode,hidden,meta,position,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,0,1,?,?)')
          .bind(id,'',0,0,1,title,'','','',Math.round(duration),link||'','',0,next.n,stamp),
        env.DB.prepare('INSERT INTO video_files(video_id,file_key,mime,size,duration,width,height,poster_key,poster_mime,subtitle,created) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
          .bind(id,fileKey,mime,file.size,duration,width,height,posterKey,posterMime,subtitle,stamp)
      ]);
    }
  }catch(err){
    try{await env.MEDIA.delete(freshKeys)}catch{}
    throw err;
  }
  if(oldFile){
    const oldKeys=[oldFile.file_key,oldFile.poster_key].filter(k=>k&&!freshKeys.includes(k));
    if(oldKeys.length)try{await env.MEDIA.delete(oldKeys)}catch{}
  }
  const row=await loadVideoJoin(env.DB,id);
  return json({ok:true,id,video:videoFromRow(row,true)},existing?200:201);
}
async function serveVideoFile(req,env,id){
  if(!env.MEDIA)return fail('未找到',404);
  const row=await env.DB.prepare('SELECT file_key,mime,size FROM video_files WHERE video_id=?').bind(id).first();
  if(!row||!row.file_key)return fail('未找到',404);
  const total=Number(row.size)||0;
  const mime=row.mime==='video/webm'?'video/webm':'video/mp4';
  const headers={'Content-Type':mime,'Accept-Ranges':'bytes','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'};
  const isHead=req.method==='HEAD';
  const rangeHeader=req.headers.get('range');
  if(!rangeHeader){
    const obj=total>0?await env.MEDIA.get(row.file_key):null;
    if(!obj)return fail('未找到',404);
    headers['Content-Length']=String(total||obj.size);
    return new Response(isHead?null:obj.body,{status:200,headers});
  }
  const bad=()=>new Response(null,{status:416,headers:{'Content-Range':'bytes */'+(total||0)}});
  if(total<=0)return bad();
  const m=/^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
  if(!m||(m[1]===''&&m[2]===''))return bad();
  let start,end;
  if(m[1]===''){
    const suffix=Number(m[2]);
    if(!suffix)return bad();
    start=Math.max(0,total-suffix);end=total-1;
  }else{
    start=Number(m[1]);end=m[2]===''?total-1:Math.min(Number(m[2]),total-1);
  }
  if(!Number.isFinite(start)||!Number.isFinite(end)||start>end||start>=total)return bad();
  const length=end-start+1;
  const obj=await env.MEDIA.get(row.file_key,{range:{offset:start,length}});
  if(!obj)return fail('未找到',404);
  headers['Content-Range']=`bytes ${start}-${end}/${total}`;
  headers['Content-Length']=String(length);
  return new Response(isHead?null:obj.body,{status:206,headers});
}
async function serveVideoPoster(env,id){
  if(!env.MEDIA)return fail('未找到',404);
  const row=await env.DB.prepare('SELECT poster_key,poster_mime FROM video_files WHERE video_id=?').bind(id).first();
  if(!row||!row.poster_key)return fail('未找到',404);
  const obj=await env.MEDIA.get(row.poster_key);
  if(!obj)return fail('未找到',404);
  const type=['image/jpeg','image/png','image/webp'].includes(row.poster_mime)?row.poster_mime:'image/jpeg';
  return new Response(obj.body,{headers:{'Content-Type':type,'Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});
}
async function catalog(env,admin){
  const db=env.DB;
  const [a,p,home,d,v]=await db.batch([
    db.prepare('SELECT albums.*,portrait_covers.photo AS portrait FROM albums LEFT JOIN portrait_covers ON album=slug '+(admin?'':'WHERE published=1 ')+'ORDER BY created DESC'),
    db.prepare('SELECT photos.*,f.x AS focusX,f.y AS focusY FROM photos LEFT JOIN photo_focus f ON f.photo=photos.id '+(admin?'':'WHERE listed=1 AND album IN (SELECT slug FROM albums WHERE published=1) ')+'ORDER BY position,id'),
    db.prepare('SELECT id,sequence FROM homepage WHERE id=2 OR id BETWEEN 101 AND 115'),
    db.prepare('SELECT id,title,intro,width,height,position,bytes,hidden FROM designs '+(admin?'':'WHERE hidden=0 ')+'ORDER BY position,id'),
    db.prepare(videoJoinSQL+(admin?'':'WHERE videos.hidden=0 ')+'ORDER BY videos.position,videos.id')
  ]);
  const map=new Map(a.results.map(row=>[row.slug,{...row,photos:[]}]));
  for(const photo of p.results)map.get(photo.album)?.photos.push(photo);
  const albums=[...map.values()];
  for(const album of albums){
    const visible=album.photos.filter(p=>p.listed);
    const pick=id=>visible.find(p=>p.id===id);
    const wide=pick(album.cover), tall=pick(album.portrait);
    album.cover=wide?.id??visible.find(p=>p!==tall)?.id??tall?.id??null;
    album.portrait=tall?.id??visible.find(p=>p.id!==album.cover)?.id??album.cover;
    if(!admin)album.photos.sort((x,y)=>Number(y.id===album.cover)-Number(x.id===album.cover));
  }
  const available=new Set(p.results.map(p=>p.id));
  const records=new Map(home.results.map(row=>[row.id,JSON.parse(row.sequence)]));
  const featured=(records.get(2)||[]).filter(id=>available.has(id));
  const footprints={};
  for(const [key,entry] of records){
    if(key===2)continue;
    footprints[key]={
      ids:entry.ids.filter(id=>available.has(id)),
      albums:entry.albums.filter(slug=>admin?map.has(slug):map.get(slug)?.photos.length)
    };
  }
  return json({
    featured,footprints,
    // Older cached home pages still read carousel.
    ...(!admin && {carousel:featured}),
    albums:admin?albums:albums.filter(a=>a.photos.length),
    designs:d.results,
    videos:v.results.map(row=>videoFromRow(row,admin)),
    uploads:!!env.MEDIA
  });
}
const originalLimit=20*1024*1024;
async function upload(req,env){
  if(!env.MEDIA)return fail('未启用 R2',503);
  if(+req.headers.get('content-length')>30*1024*1024)return fail('文件过大',413);
  const form=await req.formData(),slug=form.get('slug');
  const w=Number(form.get('width')),h=Number(form.get('height'));
  if(![w,h].every(n=>Number.isInteger(n)&&n>0&&n<=30000))return fail('无效的尺寸');
  const keys=['original','large','wall'];
  const files=keys.map(k=>form.get(k));
  if(!files.every((f,i)=>f instanceof File && f.size>0 && f.size<=[originalLimit,7*1024*1024,3*1024*1024][i] &&
    (i?f.type==='image/webp':['image/jpeg','image/webp','image/png'].includes(f.type))))return fail('格式或大小超限');
  if(!await env.DB.prepare('SELECT 1 FROM albums WHERE slug=?').bind(slug).first())return fail('影集不存在',404);
  const id=crypto.randomUUID();
  const bytes=files.reduce((n,f)=>n+f.size,0);
  const paths=keys.map(k=>'photos/'+id+'/'+k);
  try{
    for(const [i,path] of paths.entries())await env.MEDIA.put(path,files[i].stream());
    await env.DB.prepare('INSERT INTO photos(id,album,width,height,position,bytes,listed) VALUES(?,?,?,?,?,?,0)')
      .bind(id,slug,w,h,Date.now(),bytes).run();
  }catch(err){
    await env.MEDIA.delete(paths);
    throw err;
  }
  return json({id},201);
}
async function designUpload(req,env){
  if(!env.MEDIA)return fail('未启用 R2',503);
  if(+req.headers.get('content-length')>45*1024*1024)return fail('文件过大',413);
  const form=await req.formData();
  const rawId=String(form.get('id')??'').trim();
  const id=rawId||('design-'+crypto.randomUUID().replaceAll('-','').slice(0,10));
  if(!/^[a-z0-9-]{1,60}$/.test(id))return fail('作品标识无效');
  const title=String(form.get('title')??'').trim();
  const intro=String(form.get('intro')??'').trim();
  if(!title||title.length>60||intro.length>600)return fail('请检查标题与说明（最多 60 / 600 字）');
  const w=Number(form.get('width')),h=Number(form.get('height'));
  if(![w,h].every(n=>Number.isInteger(n)&&n>0&&n<=30000))return fail('无效的尺寸');
  const wall=form.get('wall'),hd=form.get('hd');
  if(!(wall instanceof File && hd instanceof File && wall.size>0 && hd.size>0 &&
    wall.size<=8*1024*1024 && hd.size<=20*1024*1024 &&
    wall.type==='image/webp' && hd.type==='image/webp'))return fail('图片格式或大小超限');
  const existing=await env.DB.prepare('SELECT id FROM designs WHERE id=?').bind(id).first();
  const bytes=wall.size+hd.size;
  const paths=['designs/'+id+'/wall','designs/'+id+'/hd'];
  try{
    await env.MEDIA.put(paths[0],wall.stream());
    await env.MEDIA.put(paths[1],hd.stream());
    if(existing){
      await env.DB.prepare('UPDATE designs SET title=?,intro=?,width=?,height=?,bytes=? WHERE id=?')
        .bind(title,intro,w,h,bytes,id).run();
    }else{
      const next=await env.DB.prepare('SELECT COALESCE(MAX(position),-1)+1 AS n FROM designs').first();
      await env.DB.prepare('INSERT INTO designs(id,title,intro,width,height,position,bytes,hidden,created) VALUES(?,?,?,?,?,?,?,0,?)')
        .bind(id,title,intro,w,h,next.n,bytes,Date.now()).run();
    }
  }catch(err){
    if(!existing)await env.MEDIA.delete(paths);
    throw err;
  }
  return json({id},201);
}
// Run after deleting photos in the same D1 batch. Keep the remaining featured photos in order.
function pruneFeatured(db){
  return db.prepare(`UPDATE homepage SET sequence=(
    SELECT json_group_array(value) FROM (
      SELECT j.value FROM json_each(homepage.sequence) AS j
      JOIN photos AS p ON p.id=j.value ORDER BY j.key
    )
  ) WHERE id=2`);
}
// City plates share the existing homepage store. Clean references in the deletion transaction.
function pruneFootprints(db){
  return db.prepare(`UPDATE homepage SET sequence=json_object(
    'ids',(SELECT json_group_array(value) FROM (
      SELECT j.value FROM json_each(homepage.sequence,'$.ids') j JOIN photos p ON p.id=j.value ORDER BY j.key)),
    'albums',(SELECT json_group_array(value) FROM (
      SELECT j.value FROM json_each(homepage.sequence,'$.albums') j JOIN albums a ON a.slug=j.value ORDER BY j.key))
  ) WHERE id BETWEEN 101 AND 115`);
}
const photoKeys=p=>p.bytes?['photos/'+p.id+'/original','photos/'+p.id+'/large','photos/'+p.id+'/wall']:[];
async function cleanMedia(env,rows,kind='photo'){
  if(!env.MEDIA)return;
  const keys=rows.flatMap(p=>kind==='design'&&p.bytes?['designs/'+p.id+'/wall','designs/'+p.id+'/hd']:photoKeys(p));
  try{
    for(let i=0;i<keys.length;i+=1000)await env.MEDIA.delete(keys.slice(i,i+1000));
  }catch{/* 记录已删除，残留文件可在存储后台手动清理 */}
}
const plates=/*PLATES*/null;
async function handle(req,env){
  const u=new URL(req.url),path=u.pathname;
  if(!path.startsWith('/api/'))return env.ASSETS.fetch(req);
  if(!env.DB)return fail('数据库未连接',503);
  if(path==='/api/exposure' && req.method==='GET'){
    const {results}=await env.DB.prepare('SELECT id FROM photos WHERE listed=1 AND album IN (SELECT slug FROM albums WHERE published=1)').all();
    const {fields,records}=plates||{fields:[],records:{}};
    return json({fields,records:Object.fromEntries(results.filter(p=>Object.hasOwn(records,p.id)).map(p=>[p.id,records[p.id]]))});
  }
  if(path==='/api/catalog' && req.method==='GET')return catalog(env,false);
  const videoFile=path.match(/^\/api\/video\/file\/([A-Za-z0-9_-]{1,60})$/);
  if(videoFile && (req.method==='GET'||req.method==='HEAD'))return serveVideoFile(req,env,videoFile[1]);
  const videoPoster=path.match(/^\/api\/video\/poster\/([A-Za-z0-9_-]{1,60})$/);
  if(videoPoster && req.method==='GET')return serveVideoPoster(env,videoPoster[1]);
  const media=path.match(/^\/api\/media\/([0-9a-f-]{36})\/(wall|large|original)$/);
  if(media && req.method==='GET'){
    const [,id,kind]=media;
    const record=await env.DB.prepare('SELECT listed,published FROM photos JOIN albums ON album=slug WHERE id=?').bind(id).first();
    if(!record || !env.MEDIA)return fail('未找到',404);
    const visible=record.listed && record.published && kind!=='original';
    if(!visible && !await authorized(req,env))return fail('未找到',404);
    const obj=await env.MEDIA.get('photos/'+id+'/'+kind);
    if(!obj)return fail('未找到',404);
    const headers={'Content-Type':kind==='original'?'application/octet-stream':'image/webp','X-Content-Type-Options':'nosniff','Cache-Control':visible?'private, max-age=300':'no-store'};
    if(kind==='original')headers['Content-Disposition']='attachment';
    return new Response(obj.body,{headers});
  }
  const designMedia=path.match(/^\/api\/media\/design\/([a-z0-9-]{1,60})\/(wall|hd)$/);
  if(designMedia && req.method==='GET'){
    const [,id,kind]=designMedia;
    if(!env.MEDIA)return fail('未找到',404);
    const record=await env.DB.prepare('SELECT hidden,bytes FROM designs WHERE id=?').bind(id).first();
    if(!record || !record.bytes)return fail('未找到',404);
    const obj=await env.MEDIA.get('designs/'+id+'/'+kind);
    if(!obj)return fail('未找到',404);
    return new Response(obj.body,{headers:{'Content-Type':'image/webp','X-Content-Type-Options':'nosniff','Cache-Control':record.hidden?'no-store':'private, max-age=300'}});
  }
  const videoCover=path.match(/^\/api\/video\/cover\/([A-Za-z0-9_-]{1,40})$/);
  if(videoCover && req.method==='GET'){
    const row=await env.DB.prepare('SELECT cover FROM videos WHERE id=?').bind(videoCover[1]).first();
    if(!row||!row.cover)return fail('未找到',404);
    let src;
    try{src=new URL(row.cover);}catch{return fail('未找到',404);}
    if(src.protocol!=='https:'||!/^([a-z0-9-]+\.)*hdslb\.com$/i.test(src.hostname))return fail('未找到',404);
    let upstream;
    try{upstream=await fetch(src.href,{headers:BILI_HEADERS,signal:AbortSignal.timeout(10000)});}
    catch{return fail('封面暂不可用',502);}
    if(!upstream.ok)return fail('封面暂不可用',502);
    const type=upstream.headers.get('content-type')||'';
    if(!/^image\//i.test(type))return fail('封面暂不可用',502);
    return new Response(upstream.body,{headers:{'Content-Type':type,'Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});
  }
  if(!await authorized(req,env))return fail('管理员凭据无效',401);
  if(req.method==='GET' && path==='/api/analytics')return traffic(env);
  if(req.method==='GET' && path==='/api/admin')return catalog(env,true);
  if(req.method!=='POST')return fail('不支持的请求',405);
  if(req.headers.has('origin') && req.headers.get('origin')!==u.origin)return fail('来源无效',403);
  if(path==='/api/upload')return upload(req,env);
  if(path==='/api/design/upload')return designUpload(req,env);
  if(path==='/api/video/upload')return videoUpload(req,env);
  if(!req.headers.get('content-type')?.includes('application/json'))return fail('需要 JSON');
  const data=await req.json();
  if(!data || typeof data!=='object')return fail('请求内容无效');
  const db=env.DB;
  if(path==='/api/video'){
    let parsed;
    try{parsed=await parseVideoLink(data.url);}catch(err){return fail(err.message||'链接无效',400);}
    let meta=null,metaOk=true;
    try{meta=await fetchBiliMeta(parsed);}
    catch(err){
      if(err.fatal)return fail(err.message,400);
      meta=fallbackVideo(parsed);
      if(!meta)return fail('暂时无法获取该视频信息，请稍后重试或改用 BV 链接',502);
      metaOk=false;
    }
    const id=meta.page>1?meta.bvid+'-p'+meta.page:meta.bvid;
    if(await db.prepare('SELECT 1 FROM videos WHERE id=?').bind(id).first())return fail('这个视频已经在列表里了',409);
    const mode=data.mode==='link'?1:0;
    const next=await db.prepare('SELECT COALESCE(MAX(position),-1)+1 AS n FROM videos').first();
    await db.prepare('INSERT INTO videos(id,bvid,aid,cid,page,title,part,owner,cover,duration,url,embed,mode,hidden,meta,position,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,0,?,?,?)')
      .bind(id,meta.bvid,meta.aid,meta.cid,meta.page,meta.title,meta.part,meta.owner,meta.cover,meta.duration,meta.url,meta.embed,mode,metaOk?1:0,next.n,Date.now()).run();
    const row=await db.prepare('SELECT * FROM videos WHERE id=?').bind(id).first();
    return json({ok:true,id,meta:metaOk,video:videoFromRow(row,true)},201);
  }
  if(path==='/api/video/save'){
    const id=String(data.id??'');
    if(!id)return fail('视频无效');
    const title=String(data.title??'').trim(),subtitle=String(data.subtitle??'').trim();
    if(!title||title.length>80)return fail('请填写标题（最多 80 字）');
    if(subtitle.length>300)return fail('副标题最多 300 字');
    const link=cleanBiliLink(data.url);
    if(link===null)return fail('B 站链接格式不正确（需为 bilibili.com 或 b23.tv 链接）');
    if(!await db.prepare('SELECT 1 FROM videos WHERE id=?').bind(id).first())return fail('视频不存在',404);
    const file=await db.prepare('SELECT video_id FROM video_files WHERE video_id=?').bind(id).first();
    if(file){
      await db.batch([
        db.prepare('UPDATE videos SET title=?,url=? WHERE id=?').bind(title,link||'',id),
        db.prepare('UPDATE video_files SET subtitle=? WHERE video_id=?').bind(subtitle,id)
      ]);
    }else{
      await db.prepare('UPDATE videos SET title=?,part=?,url=? WHERE id=?').bind(title,subtitle,link||'',id).run();
    }
    const updated=await loadVideoJoin(db,id);
    return json({ok:true,video:videoFromRow(updated,true)});
  }
  if(path==='/api/video/mode'){
    const id=String(data.id??'');
    const mode=data.mode==='link'?1:data.mode==='embed'?0:null;
    if(!id||mode===null)return fail('播放方式无效');
    const result=await db.prepare('UPDATE videos SET mode=? WHERE id=?').bind(mode,id).run();
    if(!result.meta.changes)return fail('视频不存在',404);
    return json({ok:true});
  }
  if(path==='/api/video/hidden'){
    const id=String(data.id??'');
    if(!id||typeof data.value!=='boolean')return fail('状态无效');
    const result=await db.prepare('UPDATE videos SET hidden=? WHERE id=?').bind(+data.value,id).run();
    if(!result.meta.changes)return fail('视频不存在',404);
    return json({ok:true});
  }
  if(path==='/api/video/refresh'){
    const id=String(data.id??'');
    const row=await db.prepare('SELECT * FROM videos WHERE id=?').bind(id).first();
    if(!row)return fail('视频不存在',404);
    if(await db.prepare('SELECT 1 FROM video_files WHERE video_id=?').bind(id).first())return fail('本地上传的视频无需刷新 B 站信息',400);
    let meta;
    try{meta=await fetchBiliMeta({bvid:row.bvid,aid:row.aid,page:row.page});}
    catch(err){return fail(err.message||'刷新失败',err.fatal?400:502);}
    await db.prepare('UPDATE videos SET bvid=?,aid=?,cid=?,page=?,title=?,part=?,owner=?,cover=?,duration=?,url=?,embed=?,meta=1 WHERE id=?')
      .bind(meta.bvid,meta.aid,meta.cid,meta.page,meta.title,meta.part,meta.owner,meta.cover,meta.duration,meta.url,meta.embed,id).run();
    const updated=await loadVideoJoin(db,id);
    return json({ok:true,video:videoFromRow(updated,true)});
  }
  if(path==='/api/video/delete'){
    const id=String(data.id??'');
    if(!id)return fail('视频无效');
    const row=await db.prepare('SELECT id FROM videos WHERE id=?').bind(id).first();
    if(!row)return fail('视频不存在',404);
    const file=await db.prepare('SELECT file_key,poster_key FROM video_files WHERE video_id=?').bind(id).first();
    await db.batch([
      db.prepare('DELETE FROM video_files WHERE video_id=?').bind(id),
      db.prepare('DELETE FROM videos WHERE id=?').bind(id)
    ]);
    if(env.MEDIA&&file){
      const keys=[file.file_key,file.poster_key].filter(Boolean);
      if(keys.length)try{await env.MEDIA.delete(keys)}catch{}
    }
    return json({ok:true});
  }
  if(path==='/api/videos/reorder'){
    const ids=data.ids;
    if(!Array.isArray(ids)||!ids.length||ids.length>500||ids.some(v=>typeof v!=='string'))return fail('顺序无效');
    const existing=(await db.prepare('SELECT id FROM videos').all()).results.map(r=>r.id);
    if(ids.length!==existing.length||new Set(ids).size!==ids.length||ids.some(v=>!existing.includes(v)))return fail('视频列表已变化，请刷新重试',409);
    await db.batch(ids.map((id,i)=>db.prepare('UPDATE videos SET position=? WHERE id=?').bind(i,id)));
    return json({ok:true});
  }
  if(path==='/api/design/save'){
    const id=data.id,title=String(data.title??'').trim(),intro=String(data.intro??'').trim();
    if(typeof id!=='string'||!/^[a-z0-9-]{1,60}$/.test(id))return fail('作品无效');
    if(!title||title.length>60||intro.length>600)return fail('请检查标题与说明（最多 60 / 600 字）');
    const result=await db.prepare('UPDATE designs SET title=?,intro=? WHERE id=?').bind(title,intro,id).run();
    if(!result.meta.changes)return fail('作品不存在',404);
    return json({ok:true});
  }
  if(path==='/api/design/hidden'){
    const id=data.id;
    if(typeof id!=='string'||typeof data.value!=='boolean')return fail('状态无效');
    const result=await db.prepare('UPDATE designs SET hidden=? WHERE id=?').bind(+data.value,id).run();
    if(!result.meta.changes)return fail('作品不存在',404);
    return json({ok:true});
  }
  if(path==='/api/design/delete'){
    const id=data.id;
    if(typeof id!=='string'||!/^[a-z0-9-]{1,60}$/.test(id))return fail('作品无效');
    const row=await db.prepare('SELECT id,bytes FROM designs WHERE id=?').bind(id).first();
    if(!row)return fail('作品不存在',404);
    await db.prepare('DELETE FROM designs WHERE id=?').bind(id).run();
    await cleanMedia(env,[row],'design');
    return json({ok:true});
  }
  if(path==='/api/designs/reorder'){
    const ids=data.ids;
    if(!Array.isArray(ids)||!ids.length||ids.length>500||ids.some(id=>typeof id!=='string'))return fail('顺序无效');
    const existing=(await db.prepare('SELECT id FROM designs').all()).results.map(r=>r.id);
    if(ids.length!==existing.length||new Set(ids).size!==ids.length||ids.some(id=>!existing.includes(id)))return fail('作品列表已变化，请刷新重试',409);
    await db.batch(ids.map((id,i)=>db.prepare('UPDATE designs SET position=? WHERE id=?').bind(i,id)));
    return json({ok:true});
  }
  if(path==='/api/albums/reorder'){
    const ids=data.ids;
    if(!Array.isArray(ids)||!ids.length||ids.length>500||ids.some(slug=>typeof slug!=='string'))return fail('顺序无效');
    const existing=(await db.prepare('SELECT slug FROM albums').all()).results.map(r=>r.slug);
    if(ids.length!==existing.length||new Set(ids).size!==ids.length||ids.some(slug=>!existing.includes(slug)))return fail('影集列表已变化，请刷新重试',409);
    const base=Date.now();
    await db.batch(ids.map((slug,i)=>db.prepare('UPDATE albums SET created=? WHERE slug=?').bind(base-i,slug)));
    return json({ok:true});
  }
  if(path==='/api/photos/delete'){
    const ids=data.ids;
    if(!Array.isArray(ids)||!ids.length||ids.length>500||ids.some(id=>typeof id!=='string'))return fail('照片无效');
    const photos=(await db.prepare('SELECT id,album,bytes FROM photos WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ids)).all()).results;
    if(!photos.length)return fail('照片不存在',404);
    const delIds=photos.map(p=>p.id),list=JSON.stringify(delIds);
    await db.batch([
      db.prepare('DELETE FROM photos WHERE id IN (SELECT value FROM json_each(?))').bind(list),
      db.prepare('DELETE FROM portrait_covers WHERE photo IN (SELECT value FROM json_each(?))').bind(list),
      db.prepare('UPDATE albums SET cover=NULL WHERE cover IN (SELECT value FROM json_each(?))').bind(list),
      pruneFeatured(db),pruneFootprints(db)
    ]);
    await cleanMedia(env,photos);
    return json({ok:true,deleted:photos.length});
  }
  if(path==='/api/album/delete'){
    const slug=data.slug;
    if(typeof slug!=='string'||!/^[a-z0-9-]{1,60}$/.test(slug))return fail('影集无效');
    if(!await db.prepare('SELECT 1 FROM albums WHERE slug=?').bind(slug).first())return fail('影集不存在',404);
    const photos=(await db.prepare('SELECT id,bytes FROM photos WHERE album=?').bind(slug).all()).results;
    await db.batch([
      db.prepare('DELETE FROM photos WHERE album=?').bind(slug),
      db.prepare('DELETE FROM portrait_covers WHERE album=?').bind(slug),
      db.prepare('DELETE FROM albums WHERE slug=?').bind(slug),
      pruneFeatured(db),pruneFootprints(db)
    ]);
    await cleanMedia(env,photos);
    return json({ok:true});
  }
  if(path==='/api/footprints'){
    const {key,previous,ids,albums}=data;
    const list=(values,maxLength)=>Array.isArray(values)&&values.length<=2000&&
      new Set(values).size===values.length&&values.every(x=>typeof x==='string'&&x.length&&x.length<=maxLength);
    const valid=v=>v&&list(v.ids,36)&&list(v.albums,60);
    if(!Number.isInteger(key)||key<101||key>115||!valid(data)||(previous!==null&&!valid(previous)))
      return fail('请检查城市、照片与影集选择');
    const encode=v=>JSON.stringify({ids:v.ids,albums:v.albums});
    // Compare and save only this city. A stale tab cannot overwrite later edits.
    const [photos,books,save]=await db.batch([
      db.prepare('SELECT COUNT(*) AS n FROM photos WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ids)),
      db.prepare('SELECT COUNT(*) AS n FROM albums WHERE slug IN (SELECT value FROM json_each(?))').bind(JSON.stringify(albums)),
      db.prepare(`INSERT OR REPLACE INTO homepage(id,sequence)
        SELECT ?,? WHERE (SELECT sequence FROM homepage WHERE id=?) IS ?
        AND NOT EXISTS(SELECT value FROM json_each(?) EXCEPT SELECT id FROM photos)
        AND NOT EXISTS(SELECT value FROM json_each(?) EXCEPT SELECT slug FROM albums)`)
        .bind(key,encode(data),key,previous===null?null:encode(previous),JSON.stringify(ids),JSON.stringify(albums))
    ]);
    if(photos.results[0].n!==ids.length||books.results[0].n!==albums.length)return fail('照片或影集已不存在，请刷新');
    return save.meta.changes?json({ok:true}):fail('这座城市的设置已更改，请刷新后重试',409);
  }
  if(path==='/api/featured'){
    const valid=list=>Array.isArray(list)&&list.length<=2000&&new Set(list).size===list.length&&
      list.every(id=>typeof id==='string'&&id.length>0&&id.length<=36);
    if(!valid(data.ids)||!valid(data.previous))return fail('精选列表无效或超过 2000 张');
    const ids=JSON.stringify(data.ids);
    const [_,check,update]=await db.batch([
      db.prepare("INSERT OR IGNORE INTO homepage(id,sequence) VALUES(2,'[]')"),
      db.prepare('SELECT COUNT(*) AS n FROM photos WHERE id IN (SELECT value FROM json_each(?))').bind(ids),
      db.prepare(`UPDATE homepage SET sequence=? WHERE id=2 AND sequence=?
        AND NOT EXISTS (SELECT value FROM json_each(?) EXCEPT SELECT id FROM photos)`)
        .bind(ids,JSON.stringify(data.previous),ids)
    ]);
    if(check.results[0].n!==data.ids.length)return fail('照片不存在');
    return update.meta.changes?json({ok:true}):fail('精选已更改，请刷新后重试',409);
  }
  if(path==='/api/carousel')return fail('首页轮播已改用精选照片，请刷新后台',410);
  const {slug,id}=data;
  if(typeof slug!=='string'||!/^[a-z0-9-]{1,60}$/.test(slug))return fail('影集标识无效');
  if(path==='/api/focus'){
    const {x,y}=data;
    if(typeof id!=='string'||![x,y].every(v=>Number.isFinite(v)&&v>=0&&v<=100))return fail('焦点位置无效');
    const result=await db.prepare(`INSERT INTO photo_focus(photo,x,y)
      SELECT id,?,? FROM photos WHERE id=? AND album=?
      ON CONFLICT(photo) DO UPDATE SET x=excluded.x,y=excluded.y`).bind(x,y,id,slug).run();
    return result.meta.changes?json({ok:true}):fail('照片不存在',404);
  }
  if(path==='/api/album'){
    const fields=['name','caption','place','zh','date'].map(k=>String(data[k]??'').trim());
    if(!fields[0]||fields.some(f=>f.length>60||/[<>&"']/.test(f)))return fail('请检查文字长度与特殊字符');
    await db.prepare('INSERT INTO albums(slug,name,caption,place,zh,date,created) VALUES(?,?,?,?,?,?,?) ON CONFLICT(slug) DO UPDATE SET name=excluded.name,caption=excluded.caption,place=excluded.place,zh=excluded.zh,date=excluded.date')
      .bind(slug,...fields,Date.now()).run();
  }else if(path==='/api/publish'){
    if(typeof data.value!=='boolean')return fail('状态无效');
    await db.prepare('UPDATE albums SET published=? WHERE slug=?').bind(+data.value,slug).run();
  }else if(path==='/api/listed'){
    if(typeof data.value!=='boolean')return fail('状态无效');
    if(Array.isArray(data.ids)){
      const ids=data.ids;
      if(!ids.length||ids.length>1000||ids.some(v=>typeof v!=='string'))return fail('照片无效');
      const result=await db.prepare('UPDATE photos SET listed=? WHERE album=? AND id IN (SELECT value FROM json_each(?))').bind(+data.value,slug,JSON.stringify(ids)).run();
      if(!result.meta.changes)return fail('没有可更新的照片');
      return json({ok:true,changes:result.meta.changes});
    }
    await db.prepare('UPDATE photos SET listed=? WHERE album=? AND id=?').bind(+data.value,slug,id).run();
  }else if(path==='/api/cover'){
    const kind=data.kind??'landscape';
    if(!['portrait','landscape'].includes(kind))return fail('未知的封面类型');
    const result=kind==='portrait'
      ?await db.prepare('INSERT OR REPLACE INTO portrait_covers(album,photo) SELECT album,id FROM photos WHERE album=? AND id=? AND listed=1').bind(slug,id).run()
      :await db.prepare('UPDATE albums SET cover=? WHERE slug=? AND EXISTS(SELECT 1 FROM photos WHERE id=? AND album=? AND listed=1)').bind(id,slug,id,slug).run();
    if(!result.meta.changes)return fail('请选择本影集内已选入的照片');
  }else return fail('未找到',404);
  return json({ok:true});
}
export default {async fetch(req,env){
  if(!local(req))return fail("Local preview only",403);
  try{return await handle(req,env)}catch{return fail('服务暂不可用，请检查配置或重试',500)}
}};

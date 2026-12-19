const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const view=$('#view');

const ICON={
  grip:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="5" r="1.7"/><circle cx="15" cy="5" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="19" r="1.7"/><circle cx="15" cy="19" r="1.7"/></svg>',
  up:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>',
  down:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 10 6 6 6-6"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg>'
};

const state={
  tab:'photography',loaded:false,
  albums:[],designs:[],videos:[],featured:[],featuredOpen:false,uploads:false,
  activeSlug:null,creatingAlbum:false,
  filter:'all',managing:false,selected:new Set(),
  uploading:false,uploadErrors:[],
  newDesignOpen:false,editingDesign:null,designDraft:null,
  editingVideo:null,videoDraft:null
};

/* ---------- 基础工具 ---------- */
function toast(message,type='ok'){
  if(!message)return;
  const box=$('#toasts'),el=document.createElement('div');
  el.className='toast'+(type==='error'?' error':'');
  el.textContent=message;
  box.append(el);
  requestAnimationFrame(()=>el.classList.add('show'));
  setTimeout(()=>{el.classList.remove('show');setTimeout(()=>el.remove(),320)},type==='error'?4600:3000);
}
async function request(path,body){
  const opts={method:body?'POST':'GET',headers:{}};
  if(body instanceof FormData)opts.body=body;
  else if(body){opts.headers['Content-Type']='application/json';opts.body=JSON.stringify(body);}
  const res=await fetch('/api/'+path,opts);
  if(!res.ok){
    let message='请求失败';
    try{message=(await res.json()).error||message}catch{}
    throw Error(message);
  }
  return res.json();
}
async function run(fn){
  try{return await fn()}catch(err){toast(err.message||'操作失败','error')}
}
function arm(el,text){
  if(el.dataset.armed)return true;
  el.dataset.armed='1';
  el.dataset.label=el.textContent;
  el.textContent=text||el.dataset.armedText||'再次点击确认删除';
  return false;
}
async function execute(el,fn,okMessage){
  el.disabled=true;
  try{
    await fn();
    if(okMessage)toast(okMessage);
  }catch(err){
    el.disabled=false;
    delete el.dataset.armed;
    if(el.dataset.label)el.textContent=el.dataset.label;
    toast(err.message||'操作失败','error');
  }
}

const photoSrc=(p,kind='wall')=>p.bytes?('/api/media/'+p.id+'/'+kind):('/assets/'+(kind==='large'?'large':'wall')+'/'+p.id+'.webp');
const designSrc=(d,hd=false)=>d.bytes?('/api/media/design/'+d.id+'/'+(hd?'hd':'wall')):('/assets/design/'+d.id+(hd?'-hd':'')+'.webp');

/* ---------- 主题 / 路由 / 数据 ---------- */
const root=document.documentElement,themeBtn=$('#theme-toggle');
function applyTheme(dark){
  root.classList.toggle('dark',dark);
  themeBtn.setAttribute('aria-pressed',String(dark));
  const meta=$('meta[name="theme-color"]');
  if(meta)meta.content=dark?'#101010':'#ffffff';
}
let dark=false;
try{dark=localStorage.getItem('deeu-admin-theme')==='dark'}catch{}
applyTheme(dark);
themeBtn.onclick=()=>{
  dark=!root.classList.contains('dark');
  applyTheme(dark);
  try{localStorage.setItem('deeu-admin-theme',dark?'dark':'light')}catch{}
};

function updateNav(){
  for(const a of $$('.masthead nav a')){
    if(a.dataset.tab===state.tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
}
async function loadAdmin(){
  const data=await request('admin');
  state.albums=data.albums||[];
  state.designs=data.designs||[];
  state.videos=data.videos||[];
  state.featured=data.featured||[];
  state.footprints=data.footprints||{};
  state.uploads=!!data.uploads;
  state.loaded=true;
  if(!state.albums.some(a=>a.slug===state.activeSlug))state.activeSlug=state.albums[0]?.slug||null;
  if(state.editingDesign&&!state.designs.some(d=>d.id===state.editingDesign))state.editingDesign=null;
}
const activeAlbum=()=>state.albums.find(a=>a.slug===state.activeSlug)||null;
const photoById=(album,id)=>album.photos.find(p=>p.id===id);

let trafficTimer;
async function refreshTraffic(){
  clearTimeout(trafficTimer);
  const panel=$('#traffic-result');
  if(!panel||document.hidden)return;
  try{
    const data=await request('analytics');
    if(!panel.isConnected)return;
    if(data.setup){
      panel.innerHTML='<p>尚未连接。请在项目目录按 README 配置访问统计，再重启本地后台。</p>';
      return;
    }
    const time=new Date(data.at).toLocaleString('zh-CN',{hour12:false});
    panel.innerHTML=(data.empty?'<p>近 24 小时暂无访问记录。</p>':
      '<dl><div><dt>访问次数</dt><dd>'+data.visits.toLocaleString()+'</dd></div>'+
      '<div><dt>页面浏览量</dt><dd>'+data.views.toLocaleString()+'</dd></div></dl>')+
      '<p class="empty-note">查询于 '+esc(time)+' · 每 10 分钟更新，统计有延迟。访问次数包含重复访问。</p>';
  }catch(e){panel.textContent=e.message}
  if(panel.isConnected&&!document.hidden)trafficTimer=setTimeout(refreshTraffic,600000);
}
document.addEventListener('visibilitychange',()=>{if(state.tab==='analytics')refreshTraffic()});
function render(){
  clearTimeout(trafficTimer);
  updateNav();
  if(!state.loaded){view.innerHTML='<p class="loading">正在打开后台…</p>';return;}
  if(state.tab==='analytics'){
    view.innerHTML='<section class="traffic"><h1>访问统计</h1><p>example.com　/　近 24 小时</p><div id="traffic-result" aria-live="polite">正在读取…</div><a href="https://dash.cloudflare.com/?to=/:account/web-analytics" target="_blank" rel="noopener noreferrer">Cloudflare Web Analytics ↗</a></section>';
    refreshTraffic();
  }
  else if(state.tab==='design')renderDesign();
  else if(state.tab==='footprints')renderFootprints();
  else if(state.tab==='video')renderVideo();
  else renderPhotography();
}
function applyRoute(){
  const name=location.hash.replace(/^#/,'');
  const tab=['photography','design','footprints','video','analytics'].includes(name)?name:'photography';
  if(state.tab!==tab){
    if(state.videoDraft)resetVideoDraft();
    state.editingVideo=null;
    state.tab=tab;
    state.selected.clear();
    state.managing=false;
    state.uploadErrors=[];
    window.scrollTo(0,0);
  }
  render();
}
window.addEventListener('hashchange',applyRoute);

/* ---------- 摄影 ---------- */
const field=(label,name,value='',opts={})=>`<label class="field"><span>${label}</span><input name="${name}" ${opts.required?'required':''} ${opts.max?`maxlength="${opts.max}"`:''} ${opts.placeholder?`placeholder="${esc(opts.placeholder)}"`:''} value="${esc(value)}" autocomplete="off"></label>`;

function albumRow(album){
  const active=!state.creatingAlbum&&album.slug===state.activeSlug;
  const cover=album.cover?photoById(album,album.cover):null;
  const index=state.albums.indexOf(album);
  return `<div class="album-item${active?' active':''}" data-key="${esc(album.slug)}">
    <div class="rail-handle">
      <span class="grip" title="按住拖动排序">${ICON.grip}</span>
      <button type="button" class="rail-move" data-act="move-album" data-dir="-1" ${index===0?'disabled':''} aria-label="上移影集">${ICON.up}</button>
      <button type="button" class="rail-move" data-act="move-album" data-dir="1" ${index===state.albums.length-1?'disabled':''} aria-label="下移影集">${ICON.down}</button>
    </div>
    <button type="button" class="album-link" data-act="pick-album">
      <span class="album-thumb">${cover?`<img ${cropStyle(cover)} src="${photoSrc(cover)}" alt="" loading="lazy">`:'—'}</span>
      <span class="album-info">
        <strong>${esc(album.name)}</strong>
        <small>${album.photos.length} 张 · ${album.published?'已发布':'草稿'}</small>
      </span>
    </button>
  </div>`;
}

function newAlbumPanel(){
  return `<section class="panel">
    <div class="detail-head">
      <div><p class="eyebrow">新建影集</p><h2>影集资料</h2></div>
      <div class="detail-actions"><button class="btn ghost" data-act="cancel-new">取消</button></div>
    </div>
    <form id="new-album-form" class="fields">
      ${field('影集名称 *','name','',{required:true,max:60,placeholder:'例如：昼陽眠'})}
      ${field('英文题签','caption','',{max:60,placeholder:'Daydream'})}
      ${field('中文地点','zh','',{max:60,placeholder:'日本'})}
      ${field('英文地点','place','',{max:60,placeholder:'Japan'})}
      ${field('时间','date','',{max:60,placeholder:'2026.07'})}
      <div class="field-action"><button class="btn primary">创建影集</button></div>
    </form>
    <p class="hint" style="margin-top:18px">创建后可以继续上传照片、选择封面并发布到前台。名称、地点与时间勿含 &lt; &gt; &amp; 引号等特殊字符。</p>
  </section>`;
}

function coversBlock(album){
  const wide=album.cover?photoById(album,album.cover):null;
  const tall=album.portrait?photoById(album,album.portrait):null;
  const box=(p,label,cls)=>`<figure>
    <figcaption><span>${label}</span><span>${cls==='wide'?'1.45 : 1':'2 : 3'}</span></figcaption>
    <div class="cover-box ${cls}">${p?`<img ${cropStyle(p)} src="${photoSrc(p)}" alt="${esc(album.name)} · ${label}">`:'暂无封面'}</div>
  </figure>`;
  return `<div class="covers">${box(wide,'横屏封面','wide')}${box(tall,'竖屏封面','tall')}</div>
    <p class="hint" style="margin-top:12px">在下方「已选入」的照片上点击「横屏封面 / 竖屏封面」即可更换。</p>`;
}

function visiblePhotos(album){
  const all=[...album.photos].reverse();
  if(state.filter==='listed')return all.filter(p=>p.listed);
  if(state.filter==='unlisted')return all.filter(p=>!p.listed);
  return all;
}
function batchBarHTML(album){
  if(!state.managing)return '';
  const photos=visiblePhotos(album);
  const allSelected=photos.length>0&&photos.every(p=>state.selected.has(p.id));
  const n=state.selected.size;
  return `<div class="batchbar">
    <span class="count">已选 ${n} 张</span>
    <button class="btn ghost small" data-act="select-all">${allSelected?'取消全选':'全选当前'}</button>
    <button class="btn small" data-act="batch-listed" data-value="1" ${n?'':'disabled'}>选入影集</button>
    <button class="btn small" data-act="batch-listed" data-value="0" ${n?'':'disabled'}>移出影集</button>
    <button class="btn small" data-act="batch-featured" data-value="1" ${n?'':'disabled'}>加入精选</button>
    <button class="btn small" data-act="batch-featured" data-value="0" ${n?'':'disabled'}>移出精选</button>
    <button class="btn small danger" data-act="batch-delete" ${n?'':'disabled'} data-armed-text="确认删除 ${n} 张">删除所选</button>
  </div>`;
}
function syncBatchBar(){
  const slot=$('#batch-slot');
  if(slot)slot.innerHTML=batchBarHTML(activeAlbum());
}

function focusButton(p){
  return `<button type="button" class="mini${p.focusX!=null?' on':''}" data-act="focus" data-id="${esc(p.id)}">设置焦点</button>`;
}
const cropStyle=p=>`data-crop="${esc(p.id)}" style="object-position:${p.focusX??50}% ${p.focusY??50}%"`;
function photoCard(album,photo){
  const managing=state.managing;
  const selected=state.selected.has(photo.id);
  const wide=album.cover===photo.id,tall=album.portrait===photo.id;
  const featured=state.featured.includes(photo.id);
  const thumb=managing
    ?`<button type="button" class="photo-thumb" data-act="select-photo" data-id="${esc(photo.id)}" aria-pressed="${selected}"><img src="${photoSrc(photo)}" alt="" loading="lazy"><span class="check">${ICON.check}</span></button>`
    :`<a class="photo-thumb" href="${photoSrc(photo,'large')}" target="_blank" rel="noopener" aria-label="查看大图"><img src="${photoSrc(photo)}" alt="" loading="lazy"></a>`;
  const ops=managing?'':`<div class="photo-ops">
      ${focusButton(photo)}
      <button class="mini" data-act="listed" data-id="${esc(photo.id)}">${photo.listed?'移出影集':'选入影集'}</button>
      <button class="mini${wide?' on':''}" data-act="cover" data-kind="landscape" data-id="${esc(photo.id)}" ${photo.listed?'':'disabled title="先选入影集才能设为封面"'}>横屏封面</button>
      <button class="mini${tall?' on':''}" data-act="cover" data-kind="portrait" data-id="${esc(photo.id)}" ${photo.listed?'':'disabled title="先选入影集才能设为封面"'}>竖屏封面</button>
      <button class="mini${featured?' on':''}" data-act="featured" data-id="${esc(photo.id)}">${featured?'取消精选':'加入精选'}</button>

      ${photo.bytes?`<button class="mini" data-act="original" data-id="${esc(photo.id)}">原图</button>`:''}
      <button class="mini danger" data-act="delete-photo" data-id="${esc(photo.id)}">删除</button>
    </div>`;
  return `<article class="photo-card${selected?' selected':''}${managing?' managing':''}" data-id="${esc(photo.id)}">
    <div class="photo-media">
      ${thumb}
      <div class="photo-overlay">
        <div class="photo-tags">
          <span class="tag${photo.listed?'':' off'}">${photo.listed?'已选入':'未选入'}</span>
          ${wide?'<span class="tag solid">横屏封面</span>':''}
          ${tall?'<span class="tag solid">竖屏封面</span>':''}
          ${featured?'<span class="tag solid">精选</span>':''}

          <span class="dim">${photo.width}×${photo.height}</span>
        </div>
        ${ops}
      </div>
    </div>
  </article>`;
}

function photosSection(album){
  const all=album.photos;
  const listed=all.filter(p=>p.listed).length;
  const photos=visiblePhotos(album);
  return `<div class="block">
    <div class="subhead">
      <h3>照片 <span>${all.length}</span></h3>
      <div class="seg" role="group" aria-label="照片筛选">
        <button data-act="filter" data-filter="all" aria-pressed="${state.filter==='all'}">全部 ${all.length}</button>
        <button data-act="filter" data-filter="listed" aria-pressed="${state.filter==='listed'}">已选入 ${listed}</button>
        <button data-act="filter" data-filter="unlisted" aria-pressed="${state.filter==='unlisted'}">未选入 ${all.length-listed}</button>
      </div>
      <button class="btn small" data-act="manage">${state.managing?'退出批量':'批量管理'}</button>
    </div>
    <div id="batch-slot">${batchBarHTML(album)}</div>
    ${photos.length?`<div class="photo-grid">${photos.map(p=>photoCard(album,p)).join('')}</div>`:'<p class="empty-note">这个筛选下还没有照片。</p>'}
    <p class="hint" style="margin-top:16px">只有「已选入」且影集已发布的照片才会在前台展示；新上传的照片默认未选入。点击图片可查看大图。</p>
  </div>`;
}

function albumDetail(album){
  const listed=album.photos.filter(p=>p.listed).length;
  return `<section class="panel">
    <div class="detail-head">
      <div>
        <p class="eyebrow">影集 · ${album.published?'已发布':'草稿'}</p>
        <h2>${esc(album.name)}</h2>
      </div>
      <div class="detail-actions">
        <a class="btn" href="/#photography/${encodeURIComponent(album.slug)}" target="_blank" rel="noopener">查看前台 ↗</a>
        <button class="btn primary" data-act="publish">${album.published?'下架影集':'发布影集'}</button>
        <button class="btn danger" data-act="delete-album" data-armed-text="再次点击确认删除影集">删除影集</button>
      </div>
    </div>
    <div class="block">
      <div class="block-head"><h3>影集资料</h3><span class="dim">${listed} 张已选入 · 共 ${album.photos.length} 张</span></div>
      <form id="album-form" class="fields">
        ${field('影集名称 *','name',album.name,{required:true,max:60})}
        ${field('英文题签','caption',album.caption,{max:60,placeholder:'Daydream'})}
        ${field('中文地点','zh',album.zh,{max:60,placeholder:'日本'})}
        ${field('英文地点','place',album.place,{max:60,placeholder:'Japan'})}
        ${field('时间','date',album.date,{max:60,placeholder:'2026.07'})}
        <div class="field-action"><button class="btn primary">保存资料</button></div>
      </form>
    </div>
    <div class="block">
      <div class="block-head"><h3>封面</h3></div>
      ${coversBlock(album)}
    </div>
    <div class="block">
      <div class="block-head"><h3>上传照片</h3><span class="dim">${state.uploads?'在线存储已连接':'未连接在线存储'}</span></div>
      ${state.uploads?`<div class="uploader" id="dropzone">
        <div><strong>拖拽图片到这里，或选择文件</strong><p class="hint">支持 JPG / PNG / WebP，单张不超过 20 MB；新上传照片默认未选入，不会立即出现在前台。</p></div>
        <label class="btn primary">选择图片<input hidden type="file" id="files" accept="image/jpeg,image/png,image/webp" multiple ${state.uploading?'disabled':''}></label>
        <div class="upload-progress" id="upload-progress" hidden>
          <div class="progress-line"><span class="progress-file"></span><span class="progress-count">0 / 0</span></div>
          <div class="bar"><i></i></div>
        </div>
        ${state.uploadErrors.length?`<ul class="upload-errors">${state.uploadErrors.map(msg=>`<li>${esc(msg)}</li>`).join('')}</ul>`:''}
      </div>`:'<p class="hint">尚未绑定 R2 存储，在线上传已关闭；仍可编辑影集资料、选择封面与管理已有照片。</p>'}
    </div>
    ${photosSection(album)}
  </section>`;
}

function featuredPanel(){
  const map=new Map(state.albums.flatMap(a=>a.photos.map(p=>[p.id,{a,p}])));
  let visible=0;
  const rows=state.featured.map((id,i)=>{
    const {a,p}=map.get(id);
    if(a.published&&p.listed)visible++;
    const warn=!a.published||!p.listed?'<small>暂停展示</small>':'';
    return `<div class="queue-row">
      <span class="idx">${String(i+1).padStart(2,'0')}</span>
      <a href="${photoSrc(p,'large')}" target="_blank" rel="noopener"><img ${cropStyle(p)} src="${photoSrc(p)}" alt="查看大图" loading="lazy"></a>
      <span class="name">${esc(a.name)}${warn}</span>
      <span class="queue-ops">${focusButton(p)}<button class="mini" data-act="featured" data-id="${esc(id)}">移出精选</button></span>
    </div>`;
  }).join('');
  return `<details class="fold" id="featured-fold" ${state.featuredOpen?'open':''}>
    <summary><span>精选照片</span><span class="dim">${state.featured.length} 张 · 首页轮播 ${visible} 张</span></summary>
    <div class="fold-body">
      <p class="hint">单张或批量加入精选后，首页轮播和精选页会随机展示已发布影集中已选入的照片。移出精选会同时从两处撤下，保留原照片。</p>
      <a class="btn small" href="/#photography?type=featured" target="_blank" rel="noopener">查看精选 ↗</a>
      ${rows?`<div class="queue">${rows}</div>`:''}
    </div>
  </details>`;
}

let savingFeatured=false;
async function saveFeatured(ids,add,batch){
  if(savingFeatured)return;
  const previous=state.featured;
  const list=add?[...new Set([...previous,...ids])]:previous.filter(id=>!ids.has(id));
  const count=Math.abs(list.length-previous.length);
  if(!count)return toast(add?'所选照片已在精选中':'所选照片未加入精选');
  savingFeatured=true;
  try{
    await request('featured',{ids:list,previous});
    const top=$('#featured-fold .queue')?.scrollTop||0;
    state.featured=list;
    if(batch)state.selected.clear();
    renderPhotography();
    const queue=$('#featured-fold .queue');
    if(queue)queue.scrollTop=top;
    toast(`已${add?'加入':'移出'}精选 ${count} 张`);
  }finally{savingFeatured=false}
}

function renderPhotography(){
  updateNav();
  document.title='Deeu 后台 · 摄影';
  const albums=state.albums;
  if(!state.creatingAlbum&&!albums.some(a=>a.slug===state.activeSlug))state.activeSlug=albums[0]?.slug||null;
  const album=state.creatingAlbum?null:activeAlbum();
  view.innerHTML=`<div class="page-head">
      <h1>Photo<em>graphy</em></h1>
      <span class="edition">共 ${albums.length} 本影集 · 已发布 ${albums.filter(a=>a.published).length} 本</span>
    </div>
    ${featuredPanel()}
    <div class="workspace">
      <aside class="rail" aria-label="影集列表">
        <div class="rail-head"><span>影集</span><button class="btn primary small" data-act="new-album">新建影集</button></div>
        <div class="album-list" id="album-list">${albums.map(albumRow).join('')}</div>
        ${albums.length>1?'<p class="hint rail-hint">按住左侧圆点拖动排序，或使用上下箭头；顺序即前台影集的展示顺序。</p>':''}
      </aside>
      <div class="detail">${state.creatingAlbum?newAlbumPanel():album?albumDetail(album):'<div class="empty-detail"><p class="hint">还没有影集，点击左侧「新建影集」创建第一本影集。</p></div>'}</div>
    </div>`;
  bindPhotography();
}

function bindPhotography(){
  const list=$('#album-list');
  if(list)enableDragSort(list,'.album-item',now=>saveAlbumOrder(now));
  const featuredFold=$('#featured-fold');
  featuredFold.ontoggle=()=>{state.featuredOpen=featuredFold.open};
  const files=$('#files');
  if(files)files.addEventListener('change',e=>{
    const picked=[...e.target.files||[]];
    e.target.value='';
    if(picked.length)handleFiles(picked);
  });
  const dz=$('#dropzone');
  if(dz){
    dz.addEventListener('dragenter',e=>{e.preventDefault();dz.classList.add('over')});
    dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('over')});
    dz.addEventListener('dragleave',e=>{
      if(e.relatedTarget&&dz.contains(e.relatedTarget))return;
      dz.classList.remove('over');
    });
    dz.addEventListener('drop',e=>{
      e.preventDefault();dz.classList.remove('over');
      if(state.uploading)return;
      const picked=[...(e.dataTransfer?.files||[])];
      if(picked.length)handleFiles(picked);
    });
  }
}

async function sendPhoto(file,slug){
  if(file.size>20*1024*1024)throw Error('超过 20 MB');
  let bitmap;
  try{bitmap=await createImageBitmap(file)}catch{throw Error('无法读取图片，可能格式损坏')}
  const form=new FormData();
  form.set('slug',slug);
  form.set('original',file);
  form.set('width',bitmap.width);
  form.set('height',bitmap.height);
  try{
    for(const [key,size,quality] of [['large',2560,.88],['wall',1100,.82]]){
      const ratio=Math.min(1,size/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*ratio));
      canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
      if(!blob||blob.type!=='image/webp')throw Error('浏览器不支持 WebP 导出');
      form.set(key,blob,key+'.webp');
    }
  }finally{bitmap.close()}
  await request('upload',form);
}

async function handleFiles(files){
  const album=activeAlbum();
  if(!album||state.uploading)return;
  const allowed=['image/jpeg','image/png','image/webp'];
  const errors=[],queue=[];
  for(const file of files){
    if(!allowed.includes(file.type)){errors.push(`${file.name} · 仅支持 JPG / PNG / WebP`);continue;}
    if(file.size>20*1024*1024){errors.push(`${file.name} · 超过 20 MB`);continue;}
    queue.push(file);
  }
  state.uploadErrors=errors;
  if(!queue.length){renderPhotography();toast('没有可上传的图片','error');return;}
  state.uploading=true;
  const dz=$('#dropzone'),box=$('#upload-progress'),bar=$('#upload-progress .bar i'),line=$('#upload-progress .progress-file'),count=$('#upload-progress .progress-count');
  dz?.classList.add('busy');
  box?.removeAttribute('hidden');
  const setProgress=(done,total,file)=>{
    if(bar)bar.style.width=(total?done/total*100:0)+'%';
    if(line)line.textContent=done>=total?'正在保存…':`正在生成并上传 · ${file?.name||''}`;
    if(count)count.textContent=`${done} / ${total}`;
  };
  setProgress(0,queue.length,queue[0]);
  let ok=0;
  for(const [i,file] of queue.entries()){
    setProgress(i,queue.length,file);
    try{await sendPhoto(file,album.slug);ok++}
    catch(err){errors.push(`${file.name} · ${err.message}`)}
  }
  setProgress(queue.length,queue.length,queue[queue.length-1]);
  state.uploading=false;
  state.uploadErrors=errors;
  try{await loadAdmin()}catch{}
  renderPhotography();
  if(ok)toast(`已上传 ${ok} 张照片${errors.length?`，${errors.length} 张失败`:''}`,errors.length?'error':'ok');
  else toast(errors[0]||'上传失败','error');
}

async function saveAlbumOrder(now){
  const prev=[...state.albums];
  const next=now.map(slug=>prev.find(a=>a.slug===slug)).filter(Boolean);
  if(next.length!==prev.length)return;
  state.albums=next;
  try{
    await request('albums/reorder',{ids:now});
    toast('影集顺序已保存');
    renderPhotography();
  }catch(err){
    state.albums=prev;
    toast(err.message||'顺序保存失败','error');
    renderPhotography();
  }
}
async function moveAlbum(slug,dir){
  const order=state.albums.map(a=>a.slug);
  const i=order.indexOf(slug),j=i+dir;
  if(i<0||j<0||j>=order.length)return;
  [order[i],order[j]]=[order[j],order[i]];
  await saveAlbumOrder(order);
}

function toggleSelectPhoto(id){
  if(state.selected.has(id))state.selected.delete(id);else state.selected.add(id);
  const card=view.querySelector(`.photo-card[data-id="${id}"]`);
  if(card){
    card.classList.toggle('selected',state.selected.has(id));
    card.querySelector('.photo-thumb')?.setAttribute('aria-pressed',String(state.selected.has(id)));
  }
  syncBatchBar();
}
function selectAllVisible(){
  const album=activeAlbum();
  if(!album)return;
  const photos=visiblePhotos(album);
  const allSelected=photos.length>0&&photos.every(p=>state.selected.has(p.id));
  for(const p of photos){
    if(allSelected)state.selected.delete(p.id);else state.selected.add(p.id);
  }
  for(const card of view.querySelectorAll('.photo-card')){
    const on=state.selected.has(card.dataset.id);
    card.classList.toggle('selected',on);
    card.querySelector('.photo-thumb')?.setAttribute('aria-pressed',String(on));
  }
  syncBatchBar();
}

/* ---------- 平面设计 ---------- */
function resetDesignDraft(){
  if(state.designDraft)URL.revokeObjectURL(state.designDraft.url);
  state.designDraft=null;
}
function newDesignPanel(){
  const draft=state.designDraft;
  return `<section class="design-new" id="design-new">
    <div class="detail-head">
      <div><p class="eyebrow">新增作品</p><h2>作品资料</h2></div>
      <button class="btn ghost" data-act="design-new-cancel">取消</button>
    </div>
    <form id="design-new-form" class="design-form">
      <div class="design-drop" id="design-drop">
        <div class="design-preview${draft?'':' empty'}" id="design-preview">${draft?`<img src="${draft.url}" alt="预览">`:'选择或拖拽作品图片<br><small>JPG / PNG / WebP，不超过 30 MB</small>'}</div>
        <input type="file" id="design-file" accept="image/jpeg,image/png,image/webp" hidden>
        <label class="btn" for="design-file">选择图片</label>
        <p class="hint" id="design-file-note">${draft?`已选择 ${esc(draft.name)} · ${draft.width} × ${draft.height}`:'建议使用长边 2000px 以上的原图，上传时自动生成展示图。'}</p>
      </div>
      <div class="design-fields">
        <label class="field"><span>作品名称 *</span><input name="title" required maxlength="60" value="" placeholder="例如：落花" autocomplete="off"></label>
        <label class="field"><span>作品说明</span><textarea name="intro" maxlength="600" rows="4" placeholder="一两句话介绍构图、色彩或想法"></textarea></label>
        <div class="field-action"><button class="btn primary" type="submit">上传并保存</button></div>
      </div>
    </form>
  </section>`;
}
function designRow(d,index){
  const editing=state.editingDesign===d.id;
  return `<article class="design-item${editing?' editing':''}" data-key="${esc(d.id)}">
    <div class="rail-handle">
      <span class="grip" title="按住拖动排序">${ICON.grip}</span>
      <button type="button" class="rail-move" data-act="design-move" data-dir="-1" ${index===0?'disabled':''} aria-label="上移作品">${ICON.up}</button>
      <button type="button" class="rail-move" data-act="design-move" data-dir="1" ${index===state.designs.length-1?'disabled':''} aria-label="下移作品">${ICON.down}</button>
    </div>
    <figure class="design-thumb"><img src="${designSrc(d)}" alt="${esc(d.title)}" loading="lazy"></figure>
    <div class="design-info">
      <div class="design-title-row">
        <h2>${esc(d.title)}</h2>
        <span class="tag${d.hidden?' off':''}">${d.hidden?'已隐藏':'展示中'}</span>
        <span class="dim">${d.width} × ${d.height}</span>
        ${d.bytes?'':'<span class="dim">内置图片</span>'}
      </div>
      <p class="design-intro">${esc(d.intro)||'暂无说明'}</p>
      <div class="design-ops">
        <button class="mini" data-act="design-edit">${editing?'收起编辑':'编辑资料'}</button>
        <button class="mini" data-act="design-hidden">${d.hidden?'恢复展示':'隐藏'}</button>
        <button class="mini danger" data-act="design-delete" data-armed-text="再次点击确认删除">删除</button>
      </div>
    </div>
    ${editing?`<div class="design-edit-panel">
      <form class="design-edit-form">
        <label class="field"><span>作品名称 *</span><input name="title" required maxlength="60" value="${esc(d.title)}" autocomplete="off"></label>
        <label class="field"><span>作品说明</span><textarea name="intro" maxlength="600" rows="4">${esc(d.intro)}</textarea></label>
        <div class="design-edit-row">
          ${state.uploads?`<label class="btn">更换图片<input hidden type="file" data-role="design-replace" accept="image/jpeg,image/png,image/webp"></label>`:''}
          <span class="hint">${d.bytes?'图片保存在 R2 存储中':'这是内置展示图，可替换为自定义图片'}；更换图片会立即按当前文字资料保存。</span>
          <button class="btn primary" type="submit">保存文字</button>
        </div>
      </form>
    </div>`:''}
  </article>`;
}
function renderDesign(){
  updateNav();
  document.title='Deeu 后台 · 平面设计';
  const designs=state.designs;
  view.innerHTML=`<div class="page-head">
      <h1>Graphic<em> Design</em></h1>
      <span class="edition">共 ${designs.length} 件作品 · 展示中 ${designs.filter(d=>!d.hidden).length} 件</span>
    </div>
    <div class="design-toolbar">
      <button class="btn primary" data-act="design-new" ${state.uploads?'':'disabled'}>新增作品</button>
      ${state.uploads?'':'<span class="hint">尚未绑定 R2 存储，暂不能上传新作品图片；仍可编辑已有作品资料与顺序。</span>'}
    </div>
    ${state.newDesignOpen?newDesignPanel():''}
    <div class="design-list" id="design-list">${designs.map(designRow).join('')||'<p class="empty-note">还没有平面设计作品，点击「新增作品」上传第一件作品。</p>'}</div>`;
  bindDesign();
}
function bindDesign(){
  const list=$('#design-list');
  if(list)enableDragSort(list,'.design-item',now=>saveDesignOrder(now));
  const input=$('#design-file');
  if(input)input.addEventListener('change',e=>{
    const file=e.target.files?.[0];
    e.target.value='';
    if(file)pickDesignDraft(file);
  });
  const drop=$('#design-drop');
  if(drop){
    drop.addEventListener('dragenter',e=>{e.preventDefault();drop.classList.add('over')});
    drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over')});
    drop.addEventListener('dragleave',e=>{
      if(e.relatedTarget&&drop.contains(e.relatedTarget))return;
      drop.classList.remove('over');
    });
    drop.addEventListener('drop',e=>{
      e.preventDefault();drop.classList.remove('over');
      const file=e.dataTransfer?.files?.[0];
      if(file)pickDesignDraft(file);
    });
  }
  for(const el of $$('input[data-role="design-replace"]'))el.addEventListener('change',e=>{
    const file=e.target.files?.[0];
    e.target.value='';
    if(file)replaceDesignImage(el.closest('.design-item')?.dataset.key,file);
  });
}
async function pickDesignDraft(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)){toast('仅支持 JPG、PNG、WebP 图片','error');return;}
  if(file.size>30*1024*1024){toast('图片不能超过 30 MB','error');return;}
  let width,height;
  try{
    const bitmap=await createImageBitmap(file);
    width=bitmap.width;height=bitmap.height;bitmap.close();
  }catch{toast('无法读取这张图片，可能格式损坏','error');return;}
  resetDesignDraft();
  state.designDraft={file,url:URL.createObjectURL(file),width,height,name:file.name};
  const prev=$('#design-preview');
  if(prev){
    prev.classList.remove('empty');
    prev.replaceChildren();
    const img=new Image();img.src=state.designDraft.url;img.alt='预览';
    prev.append(img);
  }
  const note=$('#design-file-note');
  if(note)note.textContent=`已选择 ${file.name} · ${width} × ${height}`;
}
async function uploadDesign(id,file,meta){
  if(file.size>30*1024*1024)throw Error('图片不能超过 30 MB');
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('仅支持 JPG、PNG、WebP');
  let bitmap;
  try{bitmap=await createImageBitmap(file)}catch{throw Error('无法读取图片，可能格式损坏')}
  const form=new FormData();
  if(id)form.set('id',id);
  form.set('title',String(meta.title??'').trim());
  form.set('intro',String(meta.intro??'').trim());
  form.set('width',bitmap.width);
  form.set('height',bitmap.height);
  try{
    for(const [key,max,quality] of [['wall',2400,.86],['hd',4096,.9]]){
      const ratio=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*ratio));
      canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
      if(!blob||blob.type!=='image/webp')throw Error('浏览器不支持 WebP 导出');
      form.set(key,blob,key+'.webp');
    }
  }finally{bitmap.close()}
  return request('design/upload',form);
}
async function submitNewDesign(form){
  const draft=state.designDraft;
  if(!draft){toast('请先选择作品图片','error');return;}
  const body=Object.fromEntries(new FormData(form));
  if(!String(body.title||'').trim()){toast('请填写作品名称','error');return;}
  const btn=form.querySelector('button[type="submit"]');
  if(btn)btn.disabled=true;
  try{
    await uploadDesign(null,draft.file,{title:body.title,intro:body.intro});
    resetDesignDraft();
    state.newDesignOpen=false;
    await loadAdmin();
    renderDesign();
    toast('作品已上传并展示');
  }catch(err){
    if(btn)btn.disabled=false;
    toast(err.message||'上传失败','error');
  }
}
async function replaceDesignImage(id,file){
  const d=state.designs.find(item=>item.id===id);
  if(!d)return;
  const card=view.querySelector(`.design-item[data-key="${id}"]`);
  const title=(card?.querySelector('input[name="title"]')?.value??d.title).trim();
  const intro=(card?.querySelector('textarea[name="intro"]')?.value??d.intro).trim();
  if(!title){toast('请先填写作品名称','error');return;}
  toast('正在处理并替换图片…');
  await run(async()=>{
    await uploadDesign(id,file,{title,intro});
    state.editingDesign=null;
    await loadAdmin();
    renderDesign();
    toast('作品图片已更新');
  });
}
async function saveDesignOrder(now){
  const prev=[...state.designs];
  const next=now.map(id=>prev.find(d=>d.id===id)).filter(Boolean);
  if(next.length!==prev.length)return;
  state.designs=next;
  try{
    await request('designs/reorder',{ids:now});
    toast('作品顺序已保存');
    renderDesign();
  }catch(err){
    state.designs=prev;
    toast(err.message||'顺序保存失败','error');
    renderDesign();
  }
}
async function moveDesign(id,dir){
  const order=state.designs.map(d=>d.id);
  const i=order.indexOf(id),j=i+dir;
  if(i<0||j<0||j>=order.length)return;
  [order[i],order[j]]=[order[j],order[i]];
  await saveDesignOrder(order);
}

/* ---------- 年度总结：上传本地视频，站内原生播放 + 可选 B 站按钮 ---------- */
function formatDuration(sec){
  const n=Number(sec)||0;
  if(!n)return '';
  const h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=Math.floor(n%60);
  return (h?h+':':'')+String(m).padStart(h?2:1,'0')+':'+String(s).padStart(2,'0');
}
function resetVideoDraft(){
  if(state.videoDraft){
    for(const key of ['url','posterUrl']){
      if(state.videoDraft[key])try{URL.revokeObjectURL(state.videoDraft[key])}catch{}
    }
  }
  state.videoDraft=null;
}
function updateVideoDraftUI(){
  const d=state.videoDraft;
  const dz=$('#video-dropzone');
  if(!dz)return;
  dz.classList.toggle('has-file',!!d?.file);
  const info=dz.querySelector('.video-draft');
  if(info)info.innerHTML=d?.file
    ?`<strong>${esc(d.file.name)}</strong><span class="hint">${(d.file.size/1024/1024).toFixed(1)} MB${d.duration?` · ${formatDuration(d.duration)}`:''}${d.width?` · ${d.width} × ${d.height}`:''}</span>`
    :'<span class="hint">支持 MP4（H.264/AAC，推荐）或 WebM，建议 1080P、单文件 80 MB 以内（硬上限 90 MB）。</span>';
  const preview=dz.querySelector('.video-poster-preview');
  if(preview)preview.innerHTML=d?.posterUrl
    ?`<img src="${esc(d.posterUrl)}" alt="封面预览">`
    :'<span>封面预览<br><small>自动截帧或手动选择</small></span>';
}
function videoRow(v,index){
  const editing=state.editingVideo===v.id;
  const isFile=v.source==='file';
  const time=formatDuration(v.duration);
  const size=Number(v.size)||0;
  const cover=v.cover?`<img src="${esc(v.cover)}" alt="" loading="lazy">`:'<span>暂无封面</span>';
  return `<article class="video-item" data-key="${esc(v.id)}">
    <div class="rail-handle">
      <span class="grip" title="按住拖动排序">${ICON.grip}</span>
      <button type="button" class="rail-move" data-act="video-move" data-dir="-1" ${index===0?'disabled':''} aria-label="上移视频">${ICON.up}</button>
      <button type="button" class="rail-move" data-act="video-move" data-dir="1" ${index===state.videos.length-1?'disabled':''} aria-label="下移视频">${ICON.down}</button>
    </div>
    <div class="video-thumb">${cover}</div>
    <div class="video-info">
      <div class="video-title-row">
        <h3 class="video-title">${esc(v.title)}</h3>
        <span class="tag${v.hidden?' off':''}">${v.hidden?'已隐藏':'展示中'}</span>
        <span class="tag${isFile?' solid':''}">${isFile?'本地视频':'B站外链'}</span>
        ${v.url?'<span class="tag">带B站按钮</span>':''}
      </div>
      ${(v.subtitle||v.part)?`<p class="hint">${esc(v.subtitle||v.part)}</p>`:''}
      <div class="video-meta">
        ${time?`<span class="dim">${time}</span>`:''}
        ${isFile&&v.width&&v.height?`<span class="dim">${v.width} × ${v.height}</span>`:''}
        ${size?`<span class="dim">${(size/1024/1024).toFixed(1)} MB</span>`:''}
        ${isFile?'':`${v.owner?`<span>UP 主：${esc(v.owner)}</span>`:''}`}
        ${v.url?`<a class="dim" href="${esc(v.url)}" target="_blank" rel="noopener">B 站链接 ↗</a>`:''}
      </div>
      <div class="video-ops">
        ${isFile?`<button class="mini" data-act="video-edit">${editing?'收起编辑':'编辑资料'}</button>`:''}
        ${isFile?'':'<button class="mini" data-act="video-refresh">刷新信息</button>'}
        <button class="mini" data-act="video-hidden">${v.hidden?'恢复展示':'隐藏'}</button>
        <button class="mini danger" data-act="video-delete" data-armed-text="再次点击确认删除">删除</button>
      </div>
    </div>
    ${editing?`<div class="video-edit-panel">
      <form class="video-edit-form">
        <label class="field"><span>标题 *</span><input name="title" required maxlength="80" value="${esc(v.title)}" autocomplete="off"></label>
        <label class="field"><span>副标题 / 简介</span><input name="subtitle" maxlength="300" value="${esc(v.subtitle||'')}" autocomplete="off"></label>
        <label class="field"><span>B 站链接（按钮跳转地址，选填）</span><input name="url" maxlength="500" value="${esc(v.url||'')}" placeholder="https://www.bilibili.com/video/BV..." autocomplete="off"></label>
        <div class="video-edit-row">
          <span class="hint">更换视频文件请删除后重新上传。</span>
          <button class="btn primary" type="submit">保存资料</button>
        </div>
      </form>
    </div>`:''}
  </article>`;
}
function renderVideo(){
  updateNav();
  document.title='Deeu 后台 · 年度总结';
  const videos=state.videos;
  const draft=state.videoDraft;
  const fileCount=videos.filter(v=>v.source==='file').length;
  view.innerHTML=`<div class="page-head">
      <h1>Annual<em> Review</em></h1>
      <span class="edition">共 ${videos.length} 支视频 · 本地高清 ${fileCount}${videos.length-fileCount?` · B站外链 ${videos.length-fileCount}`:''}</span>
    </div>
    <section class="panel">
      <div class="block">
        <div class="block-head"><h3>上传年度总结</h3><span class="dim">本地视频高清播放，下方可配「跳转至 B 站」按钮</span></div>
        <form id="video-upload-form" class="video-upload-form">
          <div class="video-dropzone${draft?.file?' has-file':''}" id="video-dropzone">
            <div class="video-pick">
              <label class="btn primary">选择视频文件<input hidden type="file" id="video-file" accept="video/mp4,video/webm"></label>
              <div class="video-draft">${draft?.file
                ?`<strong>${esc(draft.file.name)}</strong><span class="hint">${(draft.file.size/1024/1024).toFixed(1)} MB${draft.duration?` · ${formatDuration(draft.duration)}`:''}${draft.width?` · ${draft.width} × ${draft.height}`:''}</span>`
                :'<span class="hint">支持 MP4（H.264/AAC，推荐）或 WebM，建议 1080P、单文件 80 MB 以内（硬上限 90 MB）。</span>'}</div>
            </div>
            <div class="video-poster-box">
              <div class="video-poster-preview">${draft?.posterUrl
                ?`<img src="${esc(draft.posterUrl)}" alt="封面预览">`
                :'<span>封面预览<br><small>自动截帧或手动选择</small></span>'}</div>
              <label class="btn small">选择封面<input hidden type="file" id="video-poster-input" accept="image/jpeg,image/png,image/webp"></label>
            </div>
          </div>
          <div class="fields video-fields">
            <label class="field"><span>标题 *</span><input name="title" required maxlength="80" placeholder="例如：2024 年度摄影总结" autocomplete="off"></label>
            <label class="field"><span>副标题 / 简介（选填）</span><input name="subtitle" maxlength="300" placeholder="一句话介绍这支视频" autocomplete="off"></label>
            <label class="field"><span>B 站链接（选填，按钮跳转地址）</span><input name="url" maxlength="500" placeholder="https://www.bilibili.com/video/BV..." autocomplete="off"></label>
          </div>
          <div class="video-upload-foot">
            <div class="video-progress" id="video-progress" hidden>
              <div class="progress-line"><span id="video-progress-text">准备上传…</span><span id="video-progress-count"></span></div>
              <div class="bar"><i></i></div>
            </div>
            <button class="btn primary" type="submit">上传并保存</button>
          </div>
        </form>
        <p class="hint" style="margin-top:12px">视频与封面存在 R2 私有存储，由站点流式播放（支持拖动进度）。建议导出 H.264 + AAC 的 MP4；HEVC/HEVC 10bit 等编码部分浏览器无法播放或无法自动截封面，可手动选封面或先转码。</p>
      </div>
      <div class="block">
        <div class="block-head"><h3>视频列表 <span>${videos.length}</span></h3></div>
        ${videos.length?`<div class="video-list" id="video-list">${videos.map(videoRow).join('')}</div>`:'<p class="empty-note">还没有视频，在上方上传第一支年度总结吧。</p>'}
      </div>
    </section>`;
  bindVideo();
}
async function pickVideoFile(file){
  if(!['video/mp4','video/webm'].includes(file.type)){toast('仅支持 MP4 或 WebM 视频','error');return;}
  if(file.size>90*1024*1024){toast('视频不能超过 90 MB（受单次上传约 100 MB 上限限制）','error');return;}
  resetVideoDraft();
  const draft={file,url:URL.createObjectURL(file),width:0,height:0,duration:0,poster:null,posterUrl:''};
  state.videoDraft=draft;
  updateVideoDraftUI();
  const video=document.createElement('video');
  video.preload='metadata';video.muted=true;video.playsInline=true;video.src=draft.url;
  await new Promise(resolve=>{
    let done=false;
    const finish=()=>{if(done)return;done=true;video.removeAttribute('src');resolve()};
    const timer=setTimeout(finish,3000);
    video.addEventListener('loadedmetadata',()=>{
      draft.duration=Number(video.duration)||0;
      draft.width=video.videoWidth||0;draft.height=video.videoHeight||0;
      updateVideoDraftUI();
      try{video.currentTime=Math.min(1,Math.max(0,draft.duration/10))}catch{finish()}
    },{once:true});
    video.addEventListener('seeked',async()=>{
      try{
        const w=draft.width||1280,ratio=draft.width&&draft.height?draft.height/draft.width:9/16;
        const maxW=Math.min(1280,draft.width||1280);
        const canvas=document.createElement('canvas');
        canvas.width=maxW;canvas.height=Math.max(1,Math.round(maxW*ratio));
        canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
        const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.82));
        if(blob){
          draft.poster=blob;
          if(draft.posterUrl)URL.revokeObjectURL(draft.posterUrl);
          draft.posterUrl=URL.createObjectURL(blob);
          updateVideoDraftUI();
        }
      }catch{}
      clearTimeout(timer);finish();
    },{once:true});
    video.addEventListener('error',()=>{clearTimeout(timer);finish()},{once:true});
  });
  video.removeAttribute('src');
}
function uploadVideoFile(meta,onProgress){
  return new Promise((resolve,reject)=>{
    const d=state.videoDraft;
    const form=new FormData();
    form.set('file',d.file,d.file.name);
    form.set('title',meta.title);form.set('subtitle',meta.subtitle);form.set('url',meta.url);
    form.set('duration',String(d.duration||0));form.set('width',String(d.width||0));form.set('height',String(d.height||0));
    if(d.poster)form.set('poster',d.poster,d.poster instanceof File?d.poster.name:'poster.jpg');
    const xhr=new XMLHttpRequest();
    xhr.open('POST','/api/video/upload');
    xhr.upload.onprogress=e=>{if(e.lengthComputable)onProgress(e.loaded/e.total)};
    xhr.onload=()=>{
      let data={};
      try{data=JSON.parse(xhr.responseText||'{}')}catch{}
      if(xhr.status>=200&&xhr.status<300)resolve(data);
      else reject(Error(data.error||'上传失败'));
    };
    xhr.onerror=()=>reject(Error('上传失败，请检查网络后重试'));
    xhr.send(form);
  });
}
function bindVideo(){
  const list=$('#video-list');
  if(list)enableDragSort(list,'.video-item',now=>saveVideoOrder(now));
  const fileInput=$('#video-file');
  if(fileInput)fileInput.addEventListener('change',e=>{
    const file=e.target.files?.[0];e.target.value='';
    if(file)pickVideoFile(file);
  });
  const posterInput=$('#video-poster-input');
  if(posterInput)posterInput.addEventListener('change',e=>{
    const file=e.target.files?.[0];e.target.value='';
    if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>4*1024*1024){toast('封面需为 JPG / PNG / WebP，且不超过 4 MB','error');return;}
    const d=state.videoDraft;
    if(!d){toast('请先选择视频文件','error');return;}
    if(d.posterUrl)URL.revokeObjectURL(d.posterUrl);
    d.poster=file;d.posterUrl=URL.createObjectURL(file);updateVideoDraftUI();
  });
}
async function saveVideoOrder(now){
  const prev=[...state.videos];
  const next=now.map(id=>prev.find(v=>v.id===id)).filter(Boolean);
  if(next.length!==prev.length)return;
  state.videos=next;
  try{
    await request('videos/reorder',{ids:now});
    toast('视频顺序已保存');
    renderVideo();
  }catch(err){
    state.videos=prev;
    toast(err.message||'顺序保存失败','error');
    renderVideo();
  }
}
async function moveVideo(id,dir){
  const order=state.videos.map(v=>v.id);
  const i=order.indexOf(id),j=i+dir;
  if(i<0||j<0||j>=order.length)return;
  [order[i],order[j]]=[order[j],order[i]];
  await saveVideoOrder(order);
}

/* ---------- 拖拽排序 ---------- */
function enableDragSort(root,selector,onCommit){
  const items=[...root.querySelectorAll(selector)];
  const initial=items.map(it=>it.dataset.key);
  let dragged=null,armed=null;
  for(const item of items){
    const grip=item.querySelector('.grip');
    if(!grip)continue;
    const arm=()=>{armed=item;item.draggable=true};
    grip.addEventListener('mousedown',arm);
    grip.addEventListener('touchstart',arm,{passive:true});
    item.addEventListener('dragstart',e=>{
      if(armed!==item){e.preventDefault();return}
      dragged=item;
      item.classList.add('dragging');
      e.dataTransfer.effectAllowed='move';
      try{e.dataTransfer.setData('text/plain',item.dataset.key)}catch{}
    });
    item.addEventListener('dragover',e=>{
      if(!dragged||dragged===item)return;
      e.preventDefault();
      e.dataTransfer.dropEffect='move';
      const rect=item.getBoundingClientRect();
      const after=e.clientY>rect.top+rect.height/2;
      if(after?item.nextSibling!==dragged:item.previousSibling!==dragged){
        item.parentNode.insertBefore(dragged,after?item.nextSibling:item);
      }
    });
    item.addEventListener('drop',e=>e.preventDefault());
    item.addEventListener('dragend',()=>{
      item.draggable=false;
      item.classList.remove('dragging');
      if(armed===item)armed=null;
      if(dragged!==item)return;
      dragged=null;
      const now=[...root.querySelectorAll(selector)].map(it=>it.dataset.key);
      if(now.join('|')!==initial.join('|'))onCommit(now);
    });
  }
}

/* ---------- 点击事件 ---------- */
view.addEventListener('click',async e=>{
  const el=e.target.closest('[data-act]');
  if(!el||!view.contains(el))return;
  const act=el.dataset.act;
  if(act==='focus'){
    const album=state.albums.find(a=>photoById(a,el.dataset.id));
    if(album)editFocus(album,photoById(album,el.dataset.id));
  }else if(act==='pick-album'){
    const slug=el.closest('.album-item')?.dataset.key;
    if(!slug)return;
    state.creatingAlbum=false;
    state.activeSlug=slug;
    state.filter='all';
    state.managing=false;
    state.selected.clear();
    state.uploadErrors=[];
    renderPhotography();
    window.scrollTo(0,0);
  }else if(act==='new-album'){
    state.creatingAlbum=true;
    state.selected.clear();
    renderPhotography();
    window.scrollTo(0,0);
    view.querySelector('#new-album-form input[name="name"]')?.focus();
  }else if(act==='cancel-new'){
    state.creatingAlbum=false;
    renderPhotography();
  }else if(act==='move-album'){
    const slug=el.closest('.album-item')?.dataset.key;
    if(slug)await moveAlbum(slug,Number(el.dataset.dir));
  }else if(act==='publish'){
    const album=activeAlbum();
    if(!album)return;
    if(!album.published&&!album.photos.some(p=>p.listed)){toast('请先选入至少一张照片，再发布影集','error');return;}
    const next=!album.published;
    await run(async()=>{
      await request('publish',{slug:album.slug,value:next});
      await loadAdmin();
      renderPhotography();
      toast(next?'影集已发布到前台':'影集已下架');
    });
  }else if(act==='delete-album'){
    const album=activeAlbum();
    if(!album)return;
    if(!arm(el,'再次点击确认删除影集'))return;
    await execute(el,async()=>{
      await request('album/delete',{slug:album.slug});
      state.selected.clear();
      state.activeSlug=null;
      await loadAdmin();
      renderPhotography();
    },'影集已删除');
  }else if(act==='filter'){
    state.filter=el.dataset.filter;
    state.selected.clear();
    renderPhotography();
  }else if(act==='manage'){
    state.managing=!state.managing;
    state.selected.clear();
    renderPhotography();
  }else if(act==='select-photo'){
    toggleSelectPhoto(el.dataset.id);
  }else if(act==='select-all'){
    selectAllVisible();
  }else if(act==='listed'){
    const album=activeAlbum();
    const photo=album?photoById(album,el.dataset.id):null;
    if(!album||!photo)return;
    const next=!photo.listed;
    await run(async()=>{
      await request('listed',{slug:album.slug,id:photo.id,value:next});
      await loadAdmin();
      renderPhotography();
      toast(next?'已选入影集':'已移出影集，前台不再展示');
    });
  }else if(act==='cover'){
    const album=activeAlbum();
    if(!album)return;
    const kind=el.dataset.kind;
    await run(async()=>{
      await request('cover',{slug:album.slug,id:el.dataset.id,kind});
      await loadAdmin();
      renderPhotography();
      toast(kind==='portrait'?'已设为竖屏封面':'已设为横屏封面');
    });
  }else if(act==='featured'||act==='batch-featured'){
    const batch=act==='batch-featured';
    const ids=new Set(batch?state.selected:[el.dataset.id]);
    const add=batch?el.dataset.value==='1':!state.featured.includes(el.dataset.id);
    await run(()=>saveFeatured(ids,add,batch));
  }else if(act==='original'){
    const a=document.createElement('a');
    a.href='/api/media/'+encodeURIComponent(el.dataset.id)+'/original';
    a.download='';
    document.body.append(a);a.click();a.remove();
  }else if(act==='delete-photo'){
    const id=el.dataset.id;
    if(!arm(el,'确认删除'))return;
    await execute(el,async()=>{
      await request('photos/delete',{ids:[id]});
      state.selected.delete(id);
      await loadAdmin();
      renderPhotography();
    },'照片已删除');
  }else if(act==='batch-listed'){
    const album=activeAlbum();
    if(!album)return;
    const ids=[...state.selected];
    if(!ids.length){toast('请先选择照片','error');return;}
    const value=el.dataset.value==='1';
    await run(async()=>{
      await request('listed',{slug:album.slug,ids,value});
      state.selected.clear();
      await loadAdmin();
      renderPhotography();
      toast(value?`已选入 ${ids.length} 张照片`:`已移出 ${ids.length} 张照片`);
    });
  }else if(act==='batch-delete'){
    const album=activeAlbum();
    if(!album)return;
    const ids=[...state.selected];
    if(!ids.length){toast('请先选择照片','error');return;}
    if(!arm(el,`确认删除 ${ids.length} 张`))return;
    await execute(el,async()=>{
      await request('photos/delete',{ids});
      state.selected.clear();
      await loadAdmin();
      renderPhotography();
    },`已删除 ${ids.length} 张照片`);
  }else if(act==='design-new'){
    if(!state.uploads)return;
    state.newDesignOpen=true;
    state.editingDesign=null;
    renderDesign();
  }else if(act==='design-new-cancel'){
    resetDesignDraft();
    state.newDesignOpen=false;
    renderDesign();
  }else if(act==='design-edit'){
    const id=el.closest('.design-item')?.dataset.key;
    if(!id)return;
    state.editingDesign=state.editingDesign===id?null:id;
    renderDesign();
  }else if(act==='design-hidden'){
    const id=el.closest('.design-item')?.dataset.key;
    const d=state.designs.find(item=>item.id===id);
    if(!d)return;
    const next=!d.hidden;
    await run(async()=>{
      await request('design/hidden',{id,value:next});
      await loadAdmin();
      renderDesign();
      toast(next?'作品已隐藏，前台不再展示':'作品已恢复展示');
    });
  }else if(act==='design-delete'){
    const id=el.closest('.design-item')?.dataset.key;
    if(!id)return;
    if(!arm(el,'再次点击确认删除'))return;
    await execute(el,async()=>{
      await request('design/delete',{id});
      if(state.editingDesign===id)state.editingDesign=null;
      await loadAdmin();
      renderDesign();
    },'作品已删除');
  }else if(act==='design-move'){
    const id=el.closest('.design-item')?.dataset.key;
    if(id)await moveDesign(id,Number(el.dataset.dir));
  }else if(act==='video-edit'){
    const id=el.closest('.video-item')?.dataset.key;
    if(!id)return;
    state.editingVideo=state.editingVideo===id?null:id;
    renderVideo();
  }else if(act==='video-hidden'){
    const id=el.closest('.video-item')?.dataset.key;
    const v=state.videos.find(item=>item.id===id);
    if(!v)return;
    const next=!v.hidden;
    await run(async()=>{
      await request('video/hidden',{id,value:next});
      await loadAdmin();
      renderVideo();
      toast(next?'视频已隐藏，前台不再展示':'视频已恢复展示');
    });
  }else if(act==='video-refresh'){
    const id=el.closest('.video-item')?.dataset.key;
    if(!id)return;
    el.disabled=true;
    try{
      await request('video/refresh',{id});
      await loadAdmin();
      renderVideo();
      toast('视频信息已刷新');
    }catch(err){
      el.disabled=false;
      toast(err.message||'刷新失败','error');
    }
  }else if(act==='video-delete'){
    const id=el.closest('.video-item')?.dataset.key;
    if(!id)return;
    if(!arm(el,'再次点击确认删除'))return;
    await execute(el,async()=>{
      await request('video/delete',{id});
      await loadAdmin();
      renderVideo();
    },'视频已删除');
  }else if(act==='video-move'){
    const id=el.closest('.video-item')?.dataset.key;
    if(id)await moveVideo(id,Number(el.dataset.dir));
  }
});

view.addEventListener('change',async e=>{
  const sel=e.target.closest('[data-role="video-mode"]');
  if(!sel)return;
  const id=sel.closest('.video-item')?.dataset.key;
  if(!id)return;
  sel.disabled=true;
  try{
    await request('video/mode',{id,mode:sel.value});
    await loadAdmin();
    renderVideo();
    toast('播放方式已更新');
  }catch(err){
    sel.disabled=false;
    toast(err.message||'更新失败','error');
  }
});

/* ---------- 表单提交 ---------- */
view.addEventListener('submit',async e=>{
  const form=e.target;
  e.preventDefault();
  if(form.id==='album-form'){
    const album=activeAlbum();
    if(!album)return;
    const body=Object.fromEntries(new FormData(form));
    await run(async()=>{
      await request('album',{slug:album.slug,...body});
      await loadAdmin();
      renderPhotography();
      toast('影集资料已保存');
    });
  }else if(form.id==='new-album-form'){
    const body=Object.fromEntries(new FormData(form));
    if(!String(body.name||'').trim()){toast('请填写影集名称','error');return;}
    const slug=crypto.randomUUID();
    await run(async()=>{
      await request('album',{slug,...body});
      state.creatingAlbum=false;
      state.activeSlug=slug;
      state.filter='all';
      state.managing=false;
      state.selected.clear();
      await loadAdmin();
      renderPhotography();
      toast('影集已创建，可以开始上传照片');
    });
  }else if(form.id==='design-new-form'){
    await submitNewDesign(form);
  }else if(form.classList.contains('design-edit-form')){
    const id=form.closest('.design-item')?.dataset.key;
    if(!id)return;
    const body=Object.fromEntries(new FormData(form));
    await run(async()=>{
      await request('design/save',{id,title:body.title,intro:body.intro});
      state.editingDesign=null;
      await loadAdmin();
      renderDesign();
      toast('作品资料已保存');
    });
  }else if(form.id==='video-upload-form'){
    const d=state.videoDraft;
    if(!d?.file){toast('请先选择视频文件','error');return;}
    const body=Object.fromEntries(new FormData(form));
    if(!String(body.title||'').trim()){toast('请填写标题','error');return;}
    const btn=form.querySelector('button[type="submit"]');
    const progress=$('#video-progress'),bar=progress?.querySelector('.bar i'),text=$('#video-progress-text'),count=$('#video-progress-count');
    progress?.removeAttribute('hidden');
    btn.disabled=true;btn.textContent='上传中…';
    const setPct=p=>{
      const pct=Math.max(0,Math.min(100,Math.round(p*100)));
      if(bar)bar.style.width=pct+'%';
      if(count)count.textContent=pct+'%';
      if(text)text.textContent=p>=1?'正在保存到存储…':'正在上传视频…';
    };
    setPct(0);
    try{
      await uploadVideoFile({title:body.title,subtitle:body.subtitle,url:body.url},setPct);
      resetVideoDraft();
      state.editingVideo=null;
      await loadAdmin();
      renderVideo();
      toast('视频已上传并展示');
    }catch(err){
      btn.disabled=false;btn.textContent='上传并保存';
      toast(err.message||'上传失败','error');
    }
  }else if(form.classList.contains('video-edit-form')){
    const id=form.closest('.video-item')?.dataset.key;
    if(!id)return;
    const body=Object.fromEntries(new FormData(form));
    await run(async()=>{
      await request('video/save',{id,title:body.title,subtitle:body.subtitle,url:body.url});
      state.editingVideo=null;
      await loadAdmin();
      renderVideo();
      toast('视频资料已保存');
    });
  }
});

/* ---------- 启动 ---------- */
applyRoute();
loadAdmin().then(render).catch(err=>{
  view.innerHTML=`<div class="page-head"><h1>后台</h1></div><section class="pending"><h2>暂时打不开</h2><p class="hint">${esc(err.message||'加载失败')}</p><button class="btn" onclick="location.reload()">重新加载</button></section>`;
});

function editFocus(album,photo){
  const box=document.createElement('dialog');
  box.className='focus-editor';
  box.setAttribute('aria-labelledby','focus-title');
  const url=photoSrc(photo);
  let x=photo.focusX??(photo.id==='72'?32:50),y=photo.focusY??50;
  box.innerHTML=`<h2 id="focus-title">照片焦点</h2>
    <p class="hint">点击或拖动选择主体，方向键可微调。仅影响裁切展示。</p>
    <div class="focus-layout">
      <div class="focus-stage"><button type="button" aria-label="选择照片焦点，方向键微调"><img draggable="false" src="${url}" alt=""><i></i></button></div>
      <div class="focus-samples">${[['首页轮播','1'],['横屏封面','1.45'],['竖屏封面','2/3'],['足迹','1.5']].map(([title,ratio])=>
        `<div><img src="${url}" alt="" style="aspect-ratio:${ratio}">${title}</div>`).join('')}</div>
    </div>
    <div class="focus-readout"><output></output><button class="mini" data-center>恢复居中</button></div>
    <p role="alert"></p>
    <div class="focus-actions"><button class="btn" data-close>取消</button><button class="btn primary" data-save>保存焦点</button></div>`;
  document.body.append(box);
  const target=box.querySelector('.focus-stage button'),samples=box.querySelectorAll('.focus-samples img');
  const clamp=n=>Math.round(Math.min(100,Math.max(0,n))*10)/10;
  let saving=false;
  function update(a,b){
    if(saving)return;
    x=clamp(a);y=clamp(b);
    target.style.setProperty('--x',x+'%');
    target.style.setProperty('--y',y+'%');
    for(const img of samples)img.style.objectPosition=x+'% '+y+'%';
    box.querySelector('output').textContent='X  '+x+'%　 Y  '+y+'%';
  }
  function point(e){
    const r=target.getBoundingClientRect();
    if(r.width&&r.height)update(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height);
  }
  target.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    target.setPointerCapture(e.pointerId);point(e);
  };
  target.onpointermove=e=>{if(target.hasPointerCapture(e.pointerId))point(e)};
  target.onkeydown=e=>{
    const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(move){e.preventDefault();update(x+move[0],y+move[1])}
  };
  box.querySelector('[data-center]').onclick=()=>update(50,50);
  box.querySelector('[data-close]').onclick=()=>box.close();
  box.oncancel=e=>{if(saving)e.preventDefault()};
  box.onclose=()=>box.remove();
  box.querySelector('[data-save]').onclick=async()=>{
    saving=true;
    box.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{
      await request('focus',{slug:album.slug,id:photo.id,x,y});
      photo.focusX=x;photo.focusY=y;
      for(const img of view.querySelectorAll('[data-crop]'))if(img.dataset.crop===photo.id)img.style.objectPosition=x+'% '+y+'%';
      for(const btn of view.querySelectorAll('[data-act="focus"]'))if(btn.dataset.id===photo.id)btn.classList.add('on');
      box.close();toast('已保存照片焦点');
    }catch(err){
      saving=false;
      box.querySelector('[role="alert"]').textContent=err.message;
      box.querySelectorAll('button').forEach(b=>b.disabled=false);
    }
  };
  update(x,y);box.showModal();
}

const imageSizes=typeof sizes==='undefined'?{}:sizes;
const albums = [
  ['daydream','昼陽眠','Daydream','Japan','2026.07',0,29,[25,0,2,7,13,24,9,16,12,14,19,28]],
  ['nightfall','夜隠染','Nightfall','Japan','2026.07',29,58,[49,44,36,43,33,52,29,50,34,48,31]],
  ['leaves','若葉時','First Leaves','Japan','2026.07',58,89,[69,65,60,68,72,63,80,70,59,64,82]],
  ['summer','過夏灯','Summer Lights','Japan','2026.07',89,144,[106,102,92,100,108,114,116,135,98,104,111,107]],
  ['breeze','昨日海风','Sea Breeze','Xiamen','2026.02',144,158,[147,149,154,152,150,148,156]],
  ['ease','閒','At Ease','Cangzhou','',158,181,[163,160,172,176,168,179,158,162,165]]
].map(([slug,name,caption,place,date,first,end,edit])=>{
  const ids=[...new Set([...edit,...Array.from({length:end-first},(_,i)=>first+i)])];
  return {slug,name,caption,place,date,ids,path:'#photography/'+slug};
});
const $=s=>document.querySelector(s);
const main=$('main'), dialog=$('dialog'), screenBox=$('.screen');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const num=n=>String(n).padStart(2,'0');
const arrow='<svg class="arrow" aria-hidden="true" viewBox="0 0 32 32"><path d="M2 16h27M18 5l11 11-11 11"/></svg>';
const staticGallery=document.querySelector('meta[name=static-gallery]');
const staticData=!!document.querySelector('meta[name="deeu-static"]');
let assetVersion='';
const ver=p=>assetVersion?p+'?v='+assetVersion:p;
const photoVersions=new Map();
const mobile=matchMedia('(max-width:760px)');
function src(id,hd=false){
  const versions=photoVersions.get(String(id));
  // The album wall has three columns. Other previews can occupy a larger spread.
  const wall=location.hash.startsWith('#photography/');
  const pixels=innerWidth*devicePixelRatio*(wall ? .32 : .43);
  let kind=hd?'large':'wall';
  if(!hd&&versions){
    if((mobile.matches||pixels<=530)&&versions.small)kind='small';
    else if(pixels<=1000&&versions.medium)kind='medium';
  }
  if(!staticGallery&&typeof id==='string')return '/api/media/'+id+'/'+kind;
  const path='assets/'+kind+'/'+id+'.webp';
  return versions?.[kind]?path+'?v='+versions[kind]:ver(path);
}
// A late image should still fade in after its container has already appeared.
document.addEventListener('load',({target:img})=>{
  if(!(img instanceof HTMLImageElement)||img.dataset.painted)return;
  if(!main.contains(img)&&!screenBox.contains(img))return;
  img.dataset.painted='1';
  if(reduced.matches)return;
  img.animate([{filter:'opacity(0)'},{filter:'opacity(1)'}],{duration:420,easing:'ease-out'});
},true);
document.addEventListener('error',({target:img})=>{
  if(!(img instanceof HTMLImageElement)||!main.contains(img))return;
  if(img.closest('.design-frame')){
    img.closest('.design-frame').classList.add('failed');
    return;
  }
  const preview=img.getAttribute('src')?.match(/^assets\/(?:small|medium)\/([a-z0-9-]+)\.webp/);
  if(preview)img.src='assets/wall/'+preview[1]+'.webp?v='+photoVersions.get(preview[1]).wall;
},true);
const photoFocus=new Map();
const focusPosition=id=>photoFocus.get(String(id))??'50% 50%';
const carouselFocus=id=>photoFocus.get(String(id))??(id===72?'32% 50%':'50% 50%');
function image(id,lazy=false,slot=null){
  const [w,h]=imageSizes[id];
  return `<img alt="" style="object-position:${focusPosition(id)}" ${slot===null?`src="${src(id)}"`:`fetchpriority="${slot===0?'high':Math.abs(slot)>1?'low':'auto'}"`} width="${w}" height="${h}" ${lazy?'loading="lazy"':''} decoding="async" draggable="false">`;
}
const title=album=>`<span class="title">${album.name}</span><span class="signature" lang="en">${album.caption}</span>`;
const placeNames={Japan:'日本',Xiamen:'厦门',Cangzhou:'沧州'};
const meta=a=>!a.place&&!a.zh ? (a.date?`<span class="meta"><span>${a.date}</span></span>`:"") : `<span class="meta"><span class="place"><span lang="en">${a.place}</span><span>${a.zh??placeNames[a.place]??""}</span></span>${a.date?'<i></i><span>'+a.date+'</span>':''}</span>`;
const homeLink='<a class="return" href="#home">'+arrow+'主页</a>';
const photoTop='<button class="to-top photo-top" aria-label="返回顶部">'+arrow+'</button>';
const topButton='<button class="to-top">回到顶部 '+arrow+'</button>';
let playlist=[], center=0, videos=[];
function atSlot(offset){
  return playlist[((center+offset)%playlist.length+playlist.length)%playlist.length];
}
function homeChapters(){
  // Use the public catalogue so hiding a design also removes it from the front page.
  const picks=['design-bloom','design-distance','design-soyo'].map(id=>designs.find(d=>d.id===id));
  const prints=loadingCatalog?[]:[...new Set([...picks,...designs].filter(Boolean))].slice(0,3);
  return `<div class="home-chapters">
    <a class="chapter chapter-design reveal" id="home-design" href="#design">
      <div class="proofs" aria-hidden="true">
        ${prints.map(d=>`<img fetchpriority="low" src="${staticData?ver('assets/design/'+d.id+'-proof.webp'):designSrc(d.id)}" alt="" width="${d.w}" height="${d.h}" loading="lazy" decoding="async">`).join('')}
      </div>
      <div class="chapter-caption">
        <h2>Graphic <em>Design</em></h2>
        <span class="open-link"><span>平面设计</span>${arrow}</span>
      </div>
    </a>
    ${typeof footprints==='undefined'?'':footprints.chapter()}
    <a class="chapter chapter-annual reveal" href="#film">
      <div class="year-print" aria-hidden="true"><span>2025</span></div>
      <div class="chapter-caption">
        <h2>Annual <em>Review</em></h2>
        <span class="open-link"><span>年度总结</span>${arrow}</span>
      </div>
    </a>
    ${typeof gear==='undefined'?'':gear.chapter()}
    <div class="home-end">${topButton}</div>
  </div>`;
}
function home(){
  center=0;
  playlist=featured.ids.slice();
  shufflePrints(playlist);
  const sequence=!loadingCatalog&&playlist.length?Array.from({length:7},(_,i)=>atSlot(i-3)):[];
  return `<section class="front">
    <a class="exhibit" href="#photography" aria-label="进入摄影">
      <div class="panels is-settling" data-count="${playlist.length}">${sequence.map((id,i)=>`<div class="panel" data-slot="${i-3}" style="--i:${Math.abs(i-3)}"><div>${image(id,false,i-3)}</div></div>`).join('')}</div>
      <div class="front-caption">
        <h1>Photo<em>graphy</em></h1>
        <span class="open-link"><span>浏览影集</span>${arrow}</span>
      </div>
    </a>
    <button class="more-chapters" data-jump="home-design" aria-label="向下浏览平面设计、年度总结与设备">${arrow}</button>
  </section>${homeChapters()}`;
}
let carousel=null;
function mountCarousel(){
  const panels=main.querySelector('.panels');
  if(!panels||loadingCatalog)return;
  if(!playlist.length||typeof Carousel==='undefined'){
    panels.querySelectorAll('.panel').forEach(panel=>panel.querySelector('img').src=src(atSlot(Number(panel.dataset.slot))));
    if(catalogFailed)panels.insertAdjacentHTML('afterend','<p style="text-align:center">作品加载失败，<a href="./">重新加载</a></p>');
    panels.classList.remove('is-settling');
    return;
  }
  carousel=Carousel({
    root:panels,
    playlist,
    media:id=>({src:src(id),width:imageSizes[id]?.[0],height:imageSizes[id]?.[1],focus:carouselFocus(id)}),
    reduced,
    slotAt:atSlot,
    onAdvance(){center=(center+1)%playlist.length},
    advanceDelay:3800
  });
}

// A touchscreen laptop can have a mouse connected while a finger taps the screen.
function trackInput(event){
  document.documentElement.classList.toggle('mouse',event.pointerType==='mouse');
}
for(const type of ['pointerover','pointerdown','pointermove']){
  document.addEventListener(type,trackInput,{capture:true,passive:true});
}
// Accumulate small trackpad movements, ignoring bounce outside the page.
const resetHeader=(()=>{
  const header=$('header');
  let previous=0,travel=0,frame=0,sideTop;
  const position=()=>Math.max(0,Math.min(scrollY,document.documentElement.scrollHeight-innerHeight));
  function update(reset=false){
    frame=0;
    const y=position(),delta=y-previous;
    previous=y;
    if(reset||y<=0)travel=0;
    else travel=Math.sign(delta)===Math.sign(travel)||!delta?travel+delta:delta;
    if(reset)sideTop=main.querySelector('.photo-top');
    if(sideTop){
      if(reset||y<Math.max(160,innerHeight*.4)||travel>=12)sideTop.classList.remove('shown');
      else if(travel<=-12)sideTop.classList.add('shown');
    }
    const compact=y>header.offsetHeight;
    header.classList.toggle('raised',y>2);
    header.classList.toggle('compact',compact);
    if(!compact||travel<=-12)header.classList.remove('away');
    else if(reset||travel>=34)header.classList.add('away');
  }
  function revealBar(){
    travel=0;
    header.classList.remove('away');
  }
  window.addEventListener('scroll',()=>{
    if(!frame)frame=requestAnimationFrame(()=>update());
  },{passive:true});
  document.addEventListener('pointermove',event=>{
    if(event.pointerType==='mouse'&&event.clientY<=14&&header.classList.contains('away')&&!document.querySelector('dialog[open]'))revealBar();
  },{passive:true});
  header.addEventListener('focusin',event=>{
    if(event.target.matches(':focus-visible'))revealBar();
  });
  return ()=>{
    cancelAnimationFrame(frame);
    header.classList.add('resetting');
    update(true);
    void header.offsetHeight;
    header.classList.remove('resetting');
  };
})();
// Editorial selection by slug. An unassigned album remains visible under 全部.
const selection={label:'精选',suffix:'?type=featured'};
const featured={name:'精选',ids:[],source:new Map()};
const shelves=[
  {label:'全部',suffix:''},
  selection,
  {label:'旅行',suffix:'?type=travel',slugs:['ease','daydream','nightfall','leaves','summer','breeze','red-walls','lakes-and-peaks','silver']},
  {label:'日常',suffix:'?type=daily',slugs:['tianjin-days','after-rain','moments-ii','moments-i','summer-clouds','sea-of-flowers','first-frames']}
];
const shelfFor=path=>shelves.find(s=>s.suffix&&path.endsWith(s.suffix))||shelves[0];
const onShelf=s=>s.slugs?albums.filter(a=>s.slugs.includes(a.slug)):albums;
const photoList=path=>path==='#photography'+shelfFor(path).suffix;
function shufflePrints(ids=featured.ids,first=featured.last){
  for(let i=ids.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [ids[i],ids[j]]=[ids[j],ids[i]];
  }
  if(ids.length>1&&first===ids[0]){
    const j=1+Math.floor(Math.random()*(ids.length-1));
    [ids[0],ids[j]]=[ids[j],ids[0]];
  }
}
async function turnSelection(button){
  if(button.hasAttribute('aria-busy'))return;
  button.setAttribute('aria-busy','true');
  const next=featured.ids.slice();
  shufflePrints(next);
  const ready=next.slice(0,2).map(id=>{
    const img=new Image();
    img.src=src(id);
    return img.decode();
  });
  if(!reduced.matches)button.querySelector('svg').animate(
    [{rotate:'0deg'},{rotate:'180deg'}],{duration:520,easing:ease});
  await Promise.race([Promise.allSettled(ready),new Promise(resolve=>setTimeout(resolve,2500))]);
  button.removeAttribute('aria-busy');
  if(!button.isConnected||dialog.open)return;
  const edits=main.querySelector('.edits');
  edits.querySelector('.outgoing')?.remove();
  const old=edits.firstElementChild;
  featured.ids=next;
  reveal.disconnect();
  edits.innerHTML=selectionPages();
  edits.querySelectorAll('.proof').forEach(item=>reveal.observe(item));
  if(!reduced.matches&&old){
    old.inert=true;
    old.classList.add('outgoing');
    edits.prepend(old);
    old.animate([{opacity:1},{opacity:0}],{duration:360,easing:ease,fill:'forwards'})
      .finished.then(()=>old.remove());
  }
}
function selectionNote(){
  const count=featured.ids.length;
  if(count<2)return '共 '+count+' 张';
  return `<button class="reshuffle" aria-label="重新排列 ${count} 张精选照片" title="重新排列">
    <span>共 ${count} 张</span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
    <path d="M2 6h2C11 6 12 18 19 18h3m-4-4 4 4-4 4M2 18h2c2.4 0 4.2-1.6 6-4M14 9c1.4-2 3-3 5-3h3m-4-4 4 4-4 4"/></svg></button>`;
}
function selectionPrint(i){
  const id=featured.ids[i],album=featured.source.get(id);
  const [w,h]=imageSizes[id];
  return `<figure class="proof reveal${Math.max(w/h,h/w)>=2?' elongated':''}" style="--ratio:${w/h}">
    <button class="proof-photo" data-pos="${i}" aria-label="放大精选照片 ${i+1}，来自《${album.name}》">${image(id,i>4)}</button>
    <figcaption><a class="proof-link" href="${album.path}${selection.suffix}" aria-label="查看影集《${album.name}》" title="《${album.name}》">
      <span>${arrow}${arrow}</span>
    </a></figcaption>
  </figure>`;
}
function selectionPages(){
  featured.last=featured.ids[0];
  const ids=featured.ids;
  activeAlbum=featured;
  if(!ids.length)return `<p class="proof-empty">${catalogFailed?'精选加载失败，请刷新重试。':'暂无精选照片'}</p>`;
  const rows=[];
  for(let i=0;i<ids.length;){
    const left=ids.length-i;
    const solo=left===1||(rows.length%3===1&&left!==2);
    let mode='solo';
    if(!solo){
      const ratios=ids.slice(i,i+2).map(id=>imageSizes[id][0]/imageSizes[id][1]);
      const largeRight=ratios[0]===ratios[1]?rows.length%2===0:ratios[0]<ratios[1];
      mode=largeRight?'right':'left';
    }
    rows.push(`<div class="proof-row ${mode}">${selectionPrint(i)}${solo?'':selectionPrint(i+1)}</div>`);
    i+=solo?1:2;
  }
  return `<div class="print-selection">${rows.join('')}</div>`;
}
function spreads(list,shelf){
  if(shelf===selection)return selectionPages();
  return `${list.length?'':catalogFailed?'<p>影集加载失败，请刷新重试。</p>':'<p>暂无可浏览的影集</p>'}${list.map((a,i)=>`
      <a class="edit reveal" href="${a.path}${shelf.suffix}" aria-label="进入影集 ${a.name}">
        <div class="pair">
          <div class="landscape">${image(a.ids[0],i>1)}</div>
          ${a.ids.length>1?'<div class="portrait">'+image(a.portrait??a.ids[1],i>1)+'</div>':''}
        </div>
        <div class="editorial" style="--chars:${Math.max(4,Array.from(a.name).length)}">
          ${meta(a)}
          <h2>${title(a)}</h2>
          <span class="open-link"><span>共 ${a.ids.length} 张作品</span>${arrow}</span>
        </div>
      </a>`).join('')}`;
}
function collection(shelf){
  const list=onShelf(shelf);
  return `<section class="collection">
    <div class="section-head"><h1>Photo<em>graphy</em></h1>${homeLink}
      <div class="shelves" role="group" aria-label="影集分类" style="--selected:${shelves.indexOf(shelf)}">
        ${shelves.map(s=>`<a href="#photography${s.suffix}"${s===shelf?' aria-current="true"':''}>${s.label}</a>`).join('')}
      </div>
      <span class="edition" aria-live="polite">${shelf===selection?selectionNote():`共 ${list.length} 本影集`}</span></div>
    <div class="edits">${spreads(list,shelf)}</div>
    ${photoTop}
    <div class="end">${homeLink}${topButton}</div>
  </section>`;
}
function albumPage(a,shelf,ids){
  const fromMap=route.endsWith('?from=footprints');
  const subtitle=a.slug==='first-frames'
    ?'<span class="meta shoot-note">使用尼康Z50于2023年5月21日在福州南公园拍摄</span>'
    :meta(a);
  const list=shelf===selection
    ?albums.filter(album=>album.ids.some(id=>featured.ids.includes(id)))
    :onShelf(shelf);
  const index=list.indexOf(a);
  function neighbor(step){
    const target=list[(index+step+list.length)%list.length];
    const back=step<0;
    return `<a href="${target.path}${shelf.suffix}" rel="${back?'prev':'next'}">
      <span>${arrow}${back?'上一影集':'下一影集'}</span>
      <strong>${target.name}</strong>
    </a>`;
  }
  const pager=list.length>1&&index>=0
    ?`<div class="album-turn" role="navigation" aria-label="切换影集">${neighbor(-1)}${neighbor(1)}</div>`
    :`<div class="end"><a class="return" href="#photography${shelf.suffix}">${arrow}返回${shelf.label}</a></div>`;
  return `<section class="album" data-album="${a.slug}">
    <div class="album-head">
      <a class="return" href="${fromMap?'#footprints':'#photography'+shelf.suffix}">${arrow}${fromMap?'返回足迹':shelf===selection?'返回精选':shelf.label+'影集'}</a>
      <div class="identity"><h1>${title(a)}</h1>${subtitle}</div>
      <span class="edition">共 ${a.ids.length} 张作品</span>
    </div>
    <div class="wall">${ids.map((id,j)=>`
      <button class="print reveal" data-pos="${j}" aria-label="放大查看《${a.name}》第 ${j+1} 张">${image(id,j>5)}</button>`).join('')}
    </div>
    ${photoTop}
    ${pager}
  </section>`;
}
const designs = [
  {
    id: 'design-bloom',
    date: '2026-03',
    title: '落花',
    intro: '阳光照进红砖楼的天井，花树亮了起来。把一行英文拆到两个对角，给中间那束光留出位置。',
    w: 3666,
    h: 3411
  },
  {
    id: 'design-wall',
    date: '2026-01',
    title: '红墙内外',
    intro: '沿着北京街头的树影，视线一直走到远处的拱门。中文与英文各占一端，像是这条长街的两扇边门。',
    w: 6836,
    h: 2909
  },
  {
    id: 'design-distance',
    date: '2026-09',
    title: '我们之间的距离',
    intro: '头盔近在眼前，月球悬在远处。几道细线穿过黑色的太空，橙色标题落在两者之间。',
    w: 1920,
    h: 1080
  },
  {
    id: 'design-moon',
    date: '2025-10',
    title: '2025 中秋',
    intro: '把月亮放进 MOON，替代其中一个 O。远处的圆月和近处的月面，共用一张黑白画幅。',
    w: 1562,
    h: 880
  },
  {
    id: 'design-blog',
    date: '2026-08',
    title: '个人博客 V1',
    intro: '把博客首页做成一张蓝白海报。栏目标签像贴纸一样散在人物身旁，鼠标指针停在标题右侧。',
    w: 2400,
    h: 1800
  },
  {
    id: 'design-soyo',
    date: '2025-07',
    title: '长崎素世',
    intro: '逆光把人物的轮廓照成白色。左侧压低亮度，叠上不同大小的名字，让散开的颗粒连接明暗两边。',
    w: 1920,
    h: 1280
  }
];

for(const work of designs)imageSizes[work.id]=[work.w,work.h];
const designDates=new Map([
  ...designs.map(d=>[d.id,d.date]),
  ['design-42a7a46bc9','2023-12'],
  ['design-5e3b293f4b','2023-05']
]);
const designAlbum={name:'平面设计',ids:designs.map(d=>d.id)};
const designManaged=new Set();
const designSrc = (id, hd = false) => designManaged.has(id)
  ? '/api/media/design/' + id + '/' + (hd ? 'hd' : 'wall')
  : ver('assets/design/' + id + (hd ? '-hd' : '') + '.webp');

function designFigure(d, i){
  const [w, h] = imageSizes[d.id];
  return `<figure class="design-piece reveal">
    <button class="design-frame" style="--ratio:${w/h}" data-pos="${i}" aria-label="查看作品 ${d.title}">
      <img alt="${d.title} 设计作品" src="${designSrc(d.id)}" width="${w}" height="${h}" ${i > 1 ? 'loading="lazy"' : ''} decoding="async" draggable="false">
    </button>
    <figcaption class="design-caption">
      <div class="meta">
        <span class="design-number" lang="en"><em>No.</em> ${String(i+1).padStart(2,'0')}</span>
        ${d.date?`<i></i><time datetime="${d.date}">${d.date.replace('-','.')}</time>`:''}
      </div>
      <h2>${d.title}</h2>
      <p>${d.intro}</p>
    </figcaption>
  </figure>`;
}

function design(){
  const placeholders=Array.from({length:2},()=>`
    <div class="design-piece pending" aria-hidden="true">
      <div class="design-frame"></div>
      <div class="design-caption"><i></i><i></i><i></i></div>
    </div>`).join('');
  const pieces=loadingCatalog?placeholders:catalogFailed?
    '<p role="status">作品暂时无法加载，请刷新重试。</p>':designs.map(designFigure).join('');
  return `<section class="design-page">
    <div class="section-head"><h1>Graphic<em> Design</em></h1>${homeLink}<span class="edition">${loadingCatalog?'加载中…':catalogFailed?'':`共 ${designs.length} 件作品`}</span></div>
    <div class="design-list" aria-busy="${loadingCatalog}">${pieces}</div>
    <div class="end">${homeLink}${topButton}</div>
  </section>`;
}

function filmTime(sec){
  const n=Math.round(Number(sec)||0);
  if(!n)return '';
  const h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;
  return (h?h+':':'')+String(m).padStart(h?2:1,'0')+':'+String(s).padStart(2,'0');
}
function filmItem(v){
  const meta=[v.owner,filmTime(v.duration),v.page>1?'P'+v.page:'',v.part].filter(Boolean);
  const head=`<h2 class="film-title">${v.title}</h2>${meta.length?`<p class="film-meta">${meta.join(' · ')}</p>`:''}`;
  if(v.mode==='link'||!v.embed){
    const cover=v.cover?`<img src="${v.cover}" alt="" loading="lazy">`:`<span>${v.title}</span>`;
    return `<article class="film-item film-link-item">${head}
      ${v.url?`<a class="film-link-card" href="${v.url}" target="_blank" rel="noopener">${cover}<span class="film-link-tip">前往 B 站播放 ↗</span></a>`:''}
    </article>`;
  }
  return `<article class="film-item">${head}
    <div class="film-embed"><iframe src="${v.embed}" title="${v.title}" loading="lazy" scrolling="no" allowfullscreen allow="autoplay; fullscreen; picture-in-picture" referrerpolicy="no-referrer"></iframe></div>
    ${v.url?`<a class="film-external" href="${v.url}" target="_blank" rel="noopener">在 B 站打开 ↗</a>`:''}
  </article>`;
}
// Original 1080 px exports. Reserve the full height before the lazy images arrive.
const yearbook=[
  ['封面',1271,'2025 年终摄影总结封面'],
  ['引子',1730,'相机与写在前面的话'],
  ['须臾',1571,'夜空中的烟花'],
  ['捻银',3681,'城市、山野与街边的猫'],
  ['Bilibili World',2375,'Bilibili World 2025'],
  ['重湖叠巘',3365,'湖畔与山间的光影'],
  ['津时',3083,'街道、秋叶与日落'],
  ['尾声',2756,'年末寄语与尾声']
];
const twoDigits=i=>String(i).padStart(2,'0');
function bookPreview(hasFilm){
  return `<button class="book-preview" aria-haspopup="dialog" aria-controls="reader-2025">
    <span class="book-strip" aria-hidden="true">
      ${['01','03','04','07'].map(n=>`<span><img src="assets/review/2025/preview-${n}.webp" alt="" decoding="async"></span>`).join('')}
    </span>
    <span class="open-link">展开长图 ${arrow}</span>
  </button>
  <dialog class="book-reader" id="reader-2025" aria-label="2025 年终摄影总结长图">
    <div class="reader-tools">
      <button class="fold-book" autofocus>${arrow} 收起长图</button>
      <label class="chapter-picker">
        <select aria-label="跳至长图章节">${yearbook.map(([name],i)=>`<option value="leaf-${i}">${twoDigits(i+1)}　${name}</option>`).join('')}</select>
        ${arrow}
      </label>
      ${hasFilm?`<button class="skip-film">看视频 ${arrow}</button>`:''}
      <button class="book-top" aria-label="收起长图并回到页面顶部">回顶部 ${arrow}</button>
      <div class="reading-progress" aria-hidden="true"></div>
    </div>
    <div class="reader-body" tabindex="0">
      <div class="contents" aria-label="长图目录" role="group">
        ${yearbook.map(([name],i)=>`<button data-jump="leaf-${i}"><span>${twoDigits(i+1)}</span><i></i>${name}</button>`).join('')}
      </div>
      <div class="scroll-print"></div>
    </div>
  </dialog>`;
}

function reviewItem({v,year,id},withBook=false){
  const title=v?(year?v.title.trimStart().slice(4).trim():v.title):'年终摄影总结';
  return `<article class="review-item" id="${id}" tabindex="-1">
    <div class="review-head">
      <h2 class="review-title">${year?`<span class="review-year">${year}</span>`:''}<span>${title}</span></h2>
      ${v?.url?`<a class="review-bili" href="${v.url}" target="_blank" rel="noopener">在 B 站观看 ${arrow}</a>`:''}
    </div>
    ${withBook?bookPreview(!!v):''}
    ${v?reviewPlayer(v):''}
  </article>`;
}

function reviewPlayer(v){
  return `<div class="review-frame">
      ${v.poster?`<img class="film-poster" alt="" src="${v.poster}" loading="lazy">`:''}
      <template><video playsinline preload="none"${v.poster?` poster="${v.poster}"`:''}${v.width&&v.height?` width="${v.width}" height="${v.height}"`:''} aria-label="${v.title}">
        <source src="${v.file}" type="${v.mime}">你的浏览器不支持 HTML5 视频播放。
      </video></template>
      <button class="start-film" aria-label="播放${v.title}">
        <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="none" stroke="currentColor"/><path fill="currentColor" d="M20 16L33 24L20 32Z"/></svg>
        <span class="film-length">${filmTime(v.duration)}</span>
      </button>
    </div>`;
}
function video(){
  const files=videos.filter(v=>v.source==='file'&&v.file).map((v,i)=>({
    v,year:v.title.trimStart().match(/^\d{4}/)?.[0]||'',id:'movie-'+i
  }));
  const legacy=videos.filter(v=>!(v.source==='file'&&v.file));
  // Keep the printed edition available even if its film is unpublished.
  let issue=files.find(f=>f.year==='2025');
  if(!issue){
    issue={year:'2025',id:'book-2025'};
    files.unshift(issue);
  }
  const years=new Map();
  for(const film of files)if(film.year&&!years.has(film.year))years.set(film.year,film.id);
  const yearsNav=[...years].sort(([a],[b])=>b.localeCompare(a)).map(([year,id])=>`<button data-jump="${id}">${year}</button>`).join('');
  const reels=files.map(f=>reviewItem(f,f===issue)).join('');
  return `<section class="review-page">
    <div class="section-head"><h1>Annual<em> Review</em></h1>${homeLink}<div class="years-nav">${yearsNav}</div></div>
    <div class="review-list">${reels}${legacy.map(filmItem).join('')}</div>
    ${catalogFailed?'<p>视频加载失败，请刷新重试。</p>':''}
    <div class="end">${homeLink}${topButton}</div>
  </section>`;
}

function setupReader(){
  const reader=$('.book-reader'), body=$('.reader-body'), print=$('.scroll-print');
  const entries=[...reader.querySelectorAll('.contents button')];
  const picker=$('.chapter-picker select'), progress=$('.reading-progress');
  const frame=reader.closest('article').querySelector('.review-frame');
  let current=-1;
  function update(){
    if(!reader.open)return;
    const marker=body.getBoundingClientRect().top+body.clientHeight*.28;
    let index=0;
    while(index+1<print.children.length&&print.children[index+1].getBoundingClientRect().top<=marker)index++;
    if(index!==current){
      entries[current]?.removeAttribute('aria-current');
      entries[index].setAttribute('aria-current','location');
      picker.selectedIndex=current=index;
    }
    const ratio=body.scrollTop/Math.max(1,body.scrollHeight-body.clientHeight);
    progress.style.scale=Math.min(1,Math.max(0,ratio))+' 1';
  }
  $('.book-preview').onclick=()=>{
    if(!print.children.length){
      print.innerHTML=yearbook.map(([name,height,alt],i)=>`<img id="leaf-${i}" src="assets/review/2025/${twoDigits(i+1)}.jpg" width="1080" height="${height}" alt="${name} · ${alt}" ${i?'loading="lazy"':'fetchpriority="high"'} decoding="async">`).join('');
    }
    // Keep native video surfaces out of the reader, including after playback.
    const player=frame?.querySelector('video');
    if(player){
      player.pause();
      player.remove();
      reader.addEventListener('close',()=>frame.append(player),{once:true});
    }
    reader.showModal();
    update();
    if(!reduced.matches)reader.animate([{opacity:0},{opacity:1}],{duration:230,easing:ease});
  };
  $('.fold-book').onclick=()=>reader.close();
  $('.book-top').onclick=()=>{
    reader.close();
    main.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  };
  if(frame)$('.skip-film').onclick=()=>{
    reader.close();
    frame.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center'});
    frame.querySelector('.start-film,video[controls]')?.focus({preventScroll:true});
  };
  picker.onchange=()=>jumpTo(picker.value);
  body.onscroll=update;
  window.addEventListener('resize',update);
  const detachRail=installScrollRail(body,reader,print);
  return ()=>{window.removeEventListener('resize',update);detachRail()};
}
function jumpTo(id){
  const target=document.getElementById(id);
  if(!target)return;
  const distance=Math.abs(target.getBoundingClientRect().top);
  const behavior=reduced.matches||distance>innerHeight*2?'instant':'smooth';
  target.scrollIntoView({behavior,block:id==='home-design'?'center':'start'});
  if(target.matches('article,a'))target.focus({preventScroll:true});
}
main.addEventListener('play',event=>{
  for(const other of main.querySelectorAll('video'))if(other!==event.target)other.pause();
},true);
let stopTracking;
// Place each original aspect ratio in the shortest column. Keyboard order stays chronological.
const resizeWall=new ResizeObserver(entries=>layout(entries[0].target));
function layout(wall){
  if(!wall.isConnected) return;
  const css=getComputedStyle(wall);
  const gap=parseFloat(css.columnGap), cols=Number(css.getPropertyValue('--cols'));
  const width=(wall.clientWidth-(cols-1)*gap)/cols;
  const heights=Array(cols).fill(0);
  for(const el of wall.children){
    const col=heights.indexOf(Math.min(...heights));
    const img=el.firstElementChild;
    const height=width*Number(img.getAttribute('height'))/Number(img.getAttribute('width'));
    Object.assign(el.style,{width:width+'px',height:height+'px',left:col*(gap+width)+'px',top:heights[col]+'px'});
    heights[col]+=height+gap;
  }
  wall.style.height=Math.max(...heights)-gap+'px';
}
const reveal=new IntersectionObserver(items=>{
  for (const {isIntersecting,target} of items) {
    if(!isIntersecting)continue;
    target.classList.add('visible');
    if(target.matches('.chapter-annual')){
      const texture=new Image();
      texture.src=mobile.matches?'assets/review/2025/preview-07.webp':'assets/review/2025/07.jpg';
      texture.decode().then(()=>{
        target.style.setProperty('--texture','url("'+texture.src+'")');
        target.classList.add('textured');
      }).catch(()=>{});
    }
    reveal.unobserve(target);
  }
},{rootMargin:'0px 0px 3% 0px'});
let route='',activeAlbum=null;
const positions=new Map();
const lastAlbumLead=new Map();
history.scrollRestoration='manual';
function render(path){
  stopTracking?.();
  stopTracking=null;
  carousel?.destroy();
  carousel=null;
  reveal.disconnect();
  resizeWall.disconnect();
  route=path;
  const base=path.split('?')[0];
  const [area]=base.split('/');
  const album=albums.find(a=>a.path===base);
  let shelf=shelfFor(path);
  if(!album&&shelf===selection&&!positions.has(path))shufflePrints();
  if(album&&!onShelf(shelf).includes(album))shelf=shelves[0];
  // Keep the original album for cover images and next-album navigation.
  if(album){
    const ids=album.ids.slice();
    shufflePrints(ids,lastAlbumLead.get(album.slug)??null);
    lastAlbumLead.set(album.slug,ids[0]);
    activeAlbum={...album,ids};
  }else activeAlbum=area==='#design'?designAlbum:null;
  const isPhoto=area==='#photography';
  document.title='Deeu — '+(album?.name||(isPhoto?'摄影':area==='#film'?'年度总结':area==='#design'?'平面设计':area==='#footprints'?'足迹':area==='#gear'?'设备':'作品'));
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash===area)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  main.innerHTML=album?albumPage(album,shelf,activeAlbum.ids):isPhoto?collection(shelf):
    area==='#design'?design():area==='#film'?video():area==='#footprints'?footprints.page():area==='#gear'?gear.page():home();
  mountCarousel();
  if(typeof titleInk!=='undefined'){
    const intro=typeof opening!=='undefined'&&opening&&document.querySelector('.opening');
    titleInk.mount(main,intro?opening.finished:undefined);
  }
  if(album){
    layout($('.wall'));resizeWall.observe($('.wall'));
  }
  const saved=photoList(path)||path==='#home'?positions.get(path):0;
  if(area==='#film')stopTracking=setupReader();
  if(area==='#footprints')stopTracking=footprints.mount();
  if(area==='#gear')stopTracking=gear.mount();
  window.scrollTo(0,saved||0);
  resetHeader();
  main.focus({preventScroll:true});
  // Measure the first screen before changing any reveal classes.
  const staged=new Set([...main.querySelectorAll('.print.ink-wait')].filter(el=>el.getBoundingClientRect().top<innerHeight));
  main.querySelectorAll('.reveal').forEach(el=>{
    if(staged.has(el)){
      el.classList.remove('reveal');
      el.classList.add('visible');
    }else if(saved && el.getBoundingClientRect().top<innerHeight)el.classList.add('visible');
    else {
      if(el.matches('.print')) el.style.transitionDelay=(Number(el.dataset.pos)%3)*46+'ms';
      reveal.observe(el);
    }
  });
}
const needsCatalog=path=>path.startsWith('#photography')||path==='#film'||path==='#footprints';
function change(){
  const path=location.hash||'#home';
  if(needsCatalog(path) && loadingCatalog)return;
  if(route===path)return;
  if(dialog.open)dialog.close();
  $('.book-reader[open]')?.close();
  positions.set(route,scrollY);
  // Keep the title, focus and sliding rule alive when browsing another selection.
  if(photoList(route)&&photoList(path)){
    const shelf=shelfFor(path);
    const group=main.querySelector('.shelves');
    group.style.setProperty('--selected',shelves.indexOf(shelf));
    for(const link of group.children){
      if(link.hash===path)link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
    const list=onShelf(shelf);
    if(shelf===selection&&!positions.has(path))shufflePrints();
    activeAlbum=null;
    main.querySelector('.edition').innerHTML=shelf===selection?selectionNote():`共 ${list.length} 本影集`;
    reveal.disconnect();
    main.querySelector('.edits').innerHTML=spreads(list,shelf);
    route=path;
    window.scrollTo(0,positions.get(path)||0);
    resetHeader();
    main.querySelectorAll('.edits .reveal').forEach(el=>reveal.observe(el));
    return;
  }
  if(!route || !document.startViewTransition || reduced.matches){render(path);return}
  document.documentElement.classList.toggle('stay',scrollY===0 && !positions.get(path));
  const vt=document.startViewTransition(async ()=>{
    render(path);
    await document.fonts.ready;
  });
  vt.ready.catch(()=>{});
  vt.finished.finally(()=>{
    document.documentElement.classList.remove('stay');
  });
}
window.addEventListener('hashchange',change);
document.addEventListener('click',event=>{
  const el=event.target.closest('a,button');
  if(!el)return;
  if(el.matches('.reshuffle')){
    turnSelection(el);
    return;
  }
  if(el.dataset.jump)jumpTo(el.dataset.jump);
  if(el.matches('.start-film')){
    const player=el.previousElementSibling.content.querySelector('video');
    el.parentElement.querySelector('.film-poster')?.remove();
    el.before(player);
    player.controls=true;
    el.remove();
    player.focus({preventScroll:true});
    player.play().catch(()=>{
      if(player.error)player.insertAdjacentHTML('afterend','<p class="movie-error" role="alert">暂时无法播放，请刷新后重试。</p>');
    });
  }
  if(el.matches('.brand,.nav-home'))positions.delete('#home');
  if(el.dataset.pos!==undefined)openViewer(Number(el.dataset.pos),el);
  if(el.matches('.brand,.shelves a') || el.closest('nav'))positions.delete(el.hash);
  if(el.classList.contains('photo-top'))main.focus({preventScroll:true});
  if(el.classList.contains('to-top') || el.hash===route) {
    event.preventDefault();window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
  }
});
const themeButton=$('.theme');
themeButton.onclick=()=>{
  const root=document.documentElement;
  function toggle(){
    const dark=root.classList.toggle('dark');
    themeButton.setAttribute('aria-pressed',String(dark));
    $('meta[name="theme-color"]').content=dark?'#101010':'#ffffff';
  }
  if(reduced.matches||!document.startViewTransition)return toggle();
  if(root.classList.contains('theme-wave'))return;
  const box=themeButton.querySelector('i').getBoundingClientRect();
  const x=box.left+box.width/2,y=box.top+box.height/2;
  const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  root.style.setProperty('--wave-origin',`${x}px ${y}px`);
  root.style.setProperty('--wave-radius',`${Math.ceil(radius)}px`);
  root.classList.add('theme-wave');
  const wave=document.startViewTransition(toggle);
  wave.ready.catch(()=>{});
  wave.finished.finally(()=>{
    root.classList.remove('theme-wave');
    root.style.removeProperty('--wave-origin');
    root.style.removeProperty('--wave-radius');
  });
};

let idleTimer;
function revealViewer(){
  clearTimeout(idleTimer);
  dialog.classList.remove('immersive');
  if(!dialog.open||dialog.dataset.closing)return;
  idleTimer=setTimeout(()=>dialog.classList.add('immersive'),3000);
}
dialog.addEventListener('pointermove',revealViewer);
dialog.addEventListener('keydown',revealViewer);
dialog.addEventListener('focusin',revealViewer);
dialog.addEventListener('pointerdown',revealViewer);
let frame=0,revision=0,origin=null;
const ease='cubic-bezier(.22,.76,.18,1)';
function openViewer(pos,el){
  origin=el;
  $('.frame-title').textContent=activeAlbum.name;
  dialog.showModal();
  showFrame(pos,0);
  if(!reduced.matches)dialog.animate([{opacity:0},{opacity:1}],{duration:270,easing:ease});
}
function showFrame(n,step){
  revealViewer();
  const {ids,name}=activeAlbum;
  frame=(n+ids.length)%ids.length;
  const id=ids[frame], request=++revision;
  const img=new Image();
  img.alt=name+' · '+num(frame+1);
  const asset=activeAlbum===designAlbum?designSrc:src;
  if(activeAlbum===featured)img.alt=$('.frame-title').textContent=featured.source.get(id).name;
  if(activeAlbum===designAlbum)img.alt=$('.frame-title').textContent=designs[frame].title;
  img.src=asset(id);
  const old=screenBox.lastElementChild;
  screenBox.replaceChildren(img);
  $('.count').textContent=num(frame+1)+'  /  '+num(ids.length);
  if(!reduced.matches && step && old){
    screenBox.prepend(old);
    old.animate([{opacity:1},{opacity:0}],{duration:230,fill:'forwards'}).finished.then(()=>old.remove());
    img.animate([{opacity:0,translate:step*24+'px 0'},{opacity:1,translate:'0 0'}],{duration:380,easing:ease});
  }
  if(!step && origin && !reduced.matches){
    const from=(origin.querySelector('.gear-camera .lens-window')||origin).getBoundingClientRect(), box=screenBox.getBoundingClientRect();
    const [w,h]=imageSizes[id];
    const scale=from.width/Math.min(box.width,box.height*w/h);
    const dx=from.left+from.width/2-box.left-box.width/2;
    const dy=from.top+from.height/2-box.top-box.height/2;
    img.animate([{transform:`translate(${dx}px,${dy}px) scale(${scale})`},{transform:'none'}],{duration:520,easing:ease});
  }
  const full=new Image();
  full.src=asset(id,true);
  full.decode().then(()=>{if(revision===request && dialog.open) img.src=full.src}).catch(()=>{});
}
function closeViewer(){
  if(dialog.dataset.closing)return;
  clearTimeout(idleTimer);
  dialog.dataset.closing='yes';
  dialog.animate([{opacity:1},{opacity:0}],{duration:reduced.matches?0:215}).finished.then(()=>{
    dialog.close();delete dialog.dataset.closing;
  });
}
dialog.oncancel=e=>{e.preventDefault();closeViewer()};
dialog.onclose=()=>{
  clearTimeout(idleTimer);
  dialog.classList.remove('immersive');
  start=null;revision++;screenBox.replaceChildren();origin?.focus({preventScroll:true});origin=null;
};
$('.close').onclick=closeViewer;
for(const [selector,dir] of [['.prev',-1],['.next',1]]){
  $(selector).innerHTML=arrow;
  $(selector).onclick=()=>showFrame(frame+dir,dir);
}
dialog.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    const dir=e.key==='ArrowLeft'?-1:1;showFrame(frame+dir,dir);
  }
});
let start=null;
screenBox.addEventListener('touchmove',e=>{if(e.touches.length===1 && e.cancelable)e.preventDefault()},{passive:false});
screenBox.onpointerdown=e=>{
  if(!e.isPrimary){start=null;return}
  const wakeOnly=e.pointerType==='touch'&&dialog.classList.contains('immersive');
  start=[e.clientX,e.clientY,wakeOnly];
  screenBox.setPointerCapture(e.pointerId);
};
screenBox.onpointercancel=()=>{start=null};
screenBox.onpointerup=e=>{
  if(!start)return;
  const [left,top,wakeOnly]=start;
  const x=e.clientX-left,y=e.clientY-top;start=null;
  if(Math.abs(x)>42 && Math.abs(x)>Math.abs(y))showFrame(frame-Math.sign(x),-Math.sign(x));
  else if(y>65 || (!wakeOnly&&Math.hypot(x,y)<7))closeViewer();
};
// A file preview needs no server. The deployed catalog is authoritative, including an empty list.
const safeBiliPage=raw=>{
  try{
    const u=new URL(raw);
    return u.protocol==='https:'&&/(^|\.)bilibili\.com$/i.test(u.hostname)&&u.pathname.startsWith('/video/')?u.href:'';
  }catch{return '';}
};
const safeBiliLink=raw=>{
  try{
    const u=new URL(raw);
    return u.protocol==='https:'&&/(^|\.)(bilibili\.com|b23\.tv)$/i.test(u.hostname)?u.href:'';
  }catch{return '';}
};
const safeBiliEmbed=raw=>{
  try{
    const u=new URL(raw);
    return u.protocol==='https:'&&u.hostname==='player.bilibili.com'&&u.pathname==='/player.html'?u.href:'';
  }catch{return '';}
};
async function loadCatalog(){
  if(location.protocol==='file:')return;
  const url=staticData?'/data/catalog.json':'/api/catalog';
  let data;
  for(let attempt=0;attempt<2;attempt++){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),attempt?15000:8000);
    try{
      const response=await fetch(url,{signal:controller.signal});
      if(!response.ok)throw Error('catalog');
      data=await response.json();
      break;
    }catch(error){if(attempt)throw error}
    finally{clearTimeout(timer)}
  }
  if(staticData&&/^[a-f0-9]{12,64}$/.test(data.revision||''))assetVersion=data.revision;
  const clean=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const records=data.albums.map(a=>{
    const ids=a.photos.map(p=>{
      if(staticData&&p.versions)photoVersions.set(String(p.id),p.versions);
      if(Number.isFinite(p.focusX)&&Number.isFinite(p.focusY))photoFocus.set(String(p.id),p.focusX+'% '+p.focusY+'%');
      if(/^\d+$/.test(p.id)){imageSizes[p.id]=[p.width,p.height];return Number(p.id)}
      if(!/^[a-f0-9-]{36}$/.test(p.id))throw Error('photo');
      imageSizes[p.id]=[p.width,p.height];
      return p.id;
    });
    if(!/^[a-z0-9-]+$/.test(a.slug))throw Error('album');
    const portrait=ids.find(id=>String(id)===a.portrait);
    return {slug:a.slug,portrait,path:'#photography/'+a.slug,ids,name:clean(a.name),caption:clean(a.caption),
      place:clean(a.place),zh:clean(a.zh),date:clean(a.date)};
  });
  const known=new Map(records.flatMap(a=>a.ids.map(id=>[String(id),id])));
  featured.ids=[...new Set((data.featured||[]).map(id=>known.get(id)).filter(id=>id!==undefined))];
  featured.source=new Map(records.flatMap(a=>a.ids.map(id=>[id,a])));
  albums.splice(0,albums.length,...records);
  if(typeof footprints!=='undefined')footprints.configure(data.footprints||{});
  if(Array.isArray(data.designs)){
    designManaged.clear();
    const list=data.designs.filter(d=>d&&typeof d.id==='string'&&/^[a-z0-9-]{1,60}$/.test(d.id)).map(d=>{
      const width=Number(d.width)||1,height=Number(d.height)||1;
      imageSizes[d.id]=[width,height];
      if(!staticGallery&&d.bytes)designManaged.add(d.id);
      const date=/^\d{4}-(0[1-9]|1[0-2])$/.test(d.date)?d.date:designDates.get(d.id);
      return {id:d.id,date,title:clean(d.title??''),intro:clean(d.intro??''),w:width,h:height};
    });
    designs.splice(0,designs.length,...list);
    designAlbum.ids=designs.map(d=>d.id);
  }
  videos.length=0;
  if(Array.isArray(data.videos)){
    for(const v of data.videos){
      if(!v||typeof v.id!=='string')continue;
      if(v.source==='file'){
        const file=staticData&&/^\/assets\/video\/[a-z0-9-]{1,60}\.(mp4|webm)$/.test(v.file)?v.file:typeof v.file==='string'&&/^\/api\/video\/file\/[A-Za-z0-9_-]{1,60}$/.test(v.file)?v.file:'';
        if(!file)continue;
        const poster=typeof v.poster==='string'&&/^(\/api\/video\/poster\/[A-Za-z0-9_-]{1,60}|\/assets\/video\/[A-Za-z0-9_-]{1,60}\.(jpg|png|webp))$/.test(v.poster)?v.poster:'';
        videos.push({
          id:v.id,source:'file',file,poster,cover:poster,
          mime:v.mime==='video/webm'?'video/webm':'video/mp4',
          title:clean(v.title??''),subtitle:clean(v.subtitle??''),
          url:safeBiliLink(v.url),
          duration:Number(v.duration)||0,width:Number(v.width)||0,height:Number(v.height)||0
        });
        continue;
      }
      const url=safeBiliPage(v.url),embed=safeBiliEmbed(v.embed);
      if(!url&&!embed)continue;
      videos.push({
        id:v.id,source:'bilibili',url,embed,mode:v.mode==='link'?'link':'embed',
        title:clean(v.title??''),part:clean(v.part??''),owner:clean(v.owner??''),
        cover:typeof v.cover==='string'&&v.cover.startsWith('/api/video/cover/')?v.cover:'',
        duration:Number(v.duration)||0,page:Number(v.page)||1
      });
    }
  }
}
// Refresh the catalogued media only. Keep the title and its animation alive.
function refreshCatalog(){
  const template=document.createElement('template');
  if(route==='#gear')return gear.refresh();
  if(route==='#home'){
    template.innerHTML=home();
    for(const selector of ['.panels','.proofs']){
      main.querySelector(selector).replaceWith(template.content.querySelector(selector));
    }
    mountCarousel();
  }else if(route==='#design'){
    template.innerHTML=design();
    reveal.disconnect();
    for(const selector of ['.edition','.design-list']){
      main.querySelector(selector).replaceWith(template.content.querySelector(selector));
    }
    main.querySelectorAll('.reveal').forEach(el=>reveal.observe(el));
  }
}
let loadingCatalog=location.protocol!=='file:';
let catalogFailed=false;
let catalogReady;
if(loadingCatalog){
  if(document.querySelector('meta[name="live-catalog"]'))albums.length=0;
  if(!needsCatalog(location.hash))render(location.hash||'#home');
  catalogReady=loadCatalog().catch(()=>{catalogFailed=true}).finally(()=>{
    loadingCatalog=false;
    if(needsCatalog(location.hash))change();
    else refreshCatalog();
  });
}else{
  // Local file preview has no catalogue. Share its sample selection across both views.
  featured.ids=[106,154,36,25,163,0,72];
  featured.source=new Map(albums.flatMap(a=>a.ids.map(id=>[id,a])));
  render(location.hash||'#home');
}
if(typeof opening!=='undefined'&&opening){
  const signal=async()=>{
    const photos=[...main.querySelectorAll('.panel[data-slot="0"] img,.panel[data-slot="-1"] img,.panel[data-slot="1"] img')];
    if(!photos.length)photos.push(...[...main.querySelectorAll('img:not([loading="lazy"])')].slice(0,2));
    await Promise.allSettled(photos.map(img=>img.decode()));
    opening.ready();
  };
  if(!loadingCatalog)signal();
  else catalogReady.finally(signal);
}
// Warm the two title faces before the first navigation.
document.fonts.load('40px Song','昼陽眠').catch(()=>{});
document.fonts.load('36px Ink','Daydream').catch(()=>{});

// Pointer overlay only. Wheel, touch, keyboard and scroll restoration stay native.
function installScrollRail(scroller,host,content){
  const page=scroller===document.documentElement;
  const events=page?window:scroller;
  const rail=document.createElement('div');
  rail.className='scroll-rail';
  rail.setAttribute('aria-hidden','true');
  const thumb=document.createElement('i');
  rail.append(thumb);
  host.append(rail);
  scroller.classList.add('custom-scroll');
  let range=0,travel=0,size=0,y=0,drag=null,timeout;
  function position(){
    y=range?travel*Math.min(1,Math.max(0,scroller.scrollTop/range)):0;
    thumb.style.transform='translateY('+y+'px)';
  }
  function measure(){
    const height=scroller.clientHeight,track=rail.clientHeight;
    range=Math.max(0,scroller.scrollHeight-height);
    rail.classList.toggle('empty',!range||!track);
    if(!range||!track)return;
    size=Math.min(track,Math.max(36,track*height/scroller.scrollHeight));
    travel=track-size;
    thumb.style.height=size+'px';
    position();
  }
  function reveal(){
    position();
    rail.classList.add('moving');
    clearTimeout(timeout);
    timeout=setTimeout(()=>rail.classList.remove('moving'),850);
  }
  function move(e){
    if(!drag||e.pointerId!==drag.id||!travel)return;
    scroller.scrollTop=(e.clientY-drag.offset)*range/travel;
  }
  rail.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    e.preventDefault();
    measure();
    const top=rail.getBoundingClientRect().top;
    const hit=e.clientY-top-y;
    drag={id:e.pointerId,offset:top+(hit>=0&&hit<=size?hit:size/2)};
    rail.setPointerCapture(e.pointerId);
    rail.classList.add('dragging');
    move(e);
  };
  rail.onpointermove=move;
  rail.onlostpointercapture=()=>{drag=null;rail.classList.remove('dragging')};
  const observer=new ResizeObserver(measure);
  for(const el of [rail,scroller,content])observer.observe(el);
  events.addEventListener('scroll',reveal,{passive:true});
  measure();
  return ()=>{
    clearTimeout(timeout);
    observer.disconnect();
    events.removeEventListener('scroll',reveal);
    scroller.classList.remove('custom-scroll');
    rail.remove();
  };
}
installScrollRail(document.documentElement,document.body,main);

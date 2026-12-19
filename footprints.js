// City centres from Deeu's photography map. Label endpoints are in chart coordinates.
// A pinned photo must still be public. Never substitute another city from a shared album.
const footprints=(()=>{
  const cities=footprintCities;
  let settings={};
  let current=0;
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const pen=(d,delay,duration)=>`<path class="fp-pen" d="${d}" pathLength="1" style="--delay:${delay}ms;--time:${duration}ms"/>`;
  function compass(){
    return `<g transform="translate(818 554)" class="fp-rose">
      <text y="-77" text-anchor="middle">N</text>
      <circle r="52" opacity=".35"/><circle r="44" opacity=".28"/>
      ${repeat(48,i=>`<path transform="rotate(${i*7.5})" d="M0 -52v${i%3?3:7}"/>`)}
      ${repeat(8,i=>`<g transform="rotate(${i*45}) scale(${i%2?.5:1})"><path d="M0 -65L7 0H-7Z"/><path fill="currentColor" d="M0 -65L7 0H0Z"/></g>`)}
      <circle r="8" fill="var(--paper)"/><circle r="3" fill="currentColor"/>
    </g>`;
  }
  function chart(mini=false){
    const labels=cities.map(({x,y,lx,ly},i)=>{
      const lateral=Math.abs(lx-x)>70&&Math.abs(ly-y)<115;
      const end=lateral?lx-Math.sign(lx-x)*38:lx;
      const top=lateral?ly:ly-Math.sign(ly-y)*23;
      const elbow=lateral?lx-Math.sign(lx-x)*54:end;
      return `<g class="fp-site" data-site="${i}">
        ${mini?'':pen(`M${x} ${y}L${elbow} ${top}H${end}`,650+i*38,560)}
        <circle cx="${x}" cy="${y}" r="${mini?5:4}"/>
        ${mini?'':`<circle class="fp-target" cx="${x}" cy="${y}" r="12"/>`}
      </g>`;
    }).join('');
    return `<svg class="fp-chart" viewBox="0 0 960 700" aria-hidden="true" fill="none" stroke="currentColor">
      <g class="fp-wash" stroke="none">
        <path fill="var(--sea)" fill-rule="evenodd" d="M0 0H960V700H0Z${coastline.fill}"/>
        <path fill="var(--land)" d="${coastline.fill}"/>
      </g>
      <g class="fp-grid">${coastline.grid.map((d,i)=>pen(d,25*i,990)).join('')}</g>
      <g class="fp-soundings">${coastline.depth.map(d=>`<path d="${d}"/>`).join('')}</g>
      <g class="fp-coast">${coastline.shore.map((d,i)=>pen(d,120+i%13*60,i<4?1820:820)).join('')}</g>
      ${mini?'':`<g class="fp-margins">
        ${[0,1,2,3].map(i=>`<path transform="translate(${i%2?946:14} ${i<2?14:686})" d="M-9 0H9M0 -9V9"/>`).join('')}
        <text x="535" y="622" transform="rotate(-14 535 622)" class="fp-ocean">Pacific Ocean</text>
        ${compass()}</g>`}
      ${labels}
      <g class="fp-fix"><circle r="19"/><circle r="11"/><circle r="5"/></g>
    </svg>`;
  }
  function chapter(){
    return `<a class="chapter chapter-atlas reveal" href="#footprints">
      <div class="fp-mini">${chart(true)}</div>
      <div class="chapter-caption"><h2>Foot<em>prints</em></h2>
        <span class="open-link"><span>足迹</span>${arrow}</span>
      </div></a>`;
  }
  function page(){
    return `<section class="fp" aria-label="足迹">
      <div class="fp-heading"><h1>Foot<em>prints</em></h1><span>足迹</span></div>
      <div class="fp-map" role="group" aria-label="选择城市">
        <div class="fp-window"><div class="fp-plane">
        ${chart()}
        ${cities.map(({name,lx,ly},i)=>`<button class="fp-label" data-city="${i}" style="left:${lx/9.6}%;top:${ly/7}%;--delay:${820+i*38}ms">${name}</button>`).join('')}
        </div></div>
        <div class="fp-tools" role="group" aria-label="地图视图">
          <button data-zoom="-1" aria-label="缩小地图">−</button>
          <button data-zoom="1" aria-label="放大地图">+</button>
          <button data-zoom="0" aria-label="复位地图" title="复位地图"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/><circle cx="12" cy="12" r="3"/></svg></button>
        </div>
      </div>
      <div class="fp-leaf"><div class="fp-print" aria-live="polite" aria-atomic="true"></div></div>
    </section><section class="exposure" aria-label="拍摄统计"></section>`;
  }

  // Small ink studies for stops without a confirmed public photograph.
  function study(en){
    const skyline={
      Shanghai:'M16 226h40v-36h10v-12h12v48h18l32-110 32 110h25v-73h16v73h12v-95l10-5v-16l9-6v-13l7-9v144h16V66l35 12v148h13Q308 111 326 36l17 11q-6 92 5 179h20v-62h18v62h14v-37h28v37h29M106 225l22-109 17 109M124 225V94h8v131M128 91V28M120 75h16M271 82l22 5-13 22zM313 215q32-88 24-163M326 36l11 16',
      Nanping:'M5 196q33-63 68-56q15-6 28-50l21-13 14-28 15-4 24 12 12 65 22 30 18 7 12-48 24-11 7-23 18 4 9 46 17 3 6 17 21 4 14-42 19-5 12 39 10 8 17-5 31 39 26 11M114 186l20-65 9-49m-9 77 7-27 14-6 6-48m-3 108 14-53-5-28M255 162l12-53m6 34 6-46M14 234q60-72 152-28t147-5 153 4M81 243q216-31 260 15t-125 49M40 256q86-16 151-11t-51 53M271 248h52l-9 4h-34zM294 248l-5-14-3 3v11m6-10 15 19',
      Kuwana:'M10 230h460M10 236h460M33 230L89 169h26l58 61 54-61h26l54 61 58-61h26l56 61M43 230l50-55h18l52 55m19 0 49-55h18l49 55m19 0 52-55h18l50 55M27 236v28h12v-28m129 0v28h12v-28m121 0v28h12v-28m124 0v28h12v-28'
    };
    const sky=skyline[en];
    if(!sky)return `<span class="fp-monogram">${en}</span>`;
    const fireworks=repeat(3,j=>`<g transform="translate(${[167,296,388][j]} ${[90,67,117][j]}) scale(${[1,.75,.45][j]})">
      ${repeat(38,i=>`<path transform="rotate(${i*360/38})" d="M0 -11Q1 -33 0 -${i%2?52:71}"/>`)}
    </g>`);
    return `<svg class="fp-study" viewBox="0 0 480 320" stroke="currentColor" fill="none" aria-hidden="true">
      ${en==='Kuwana'?fireworks+repeat(3,i=>`<path transform="translate(${i*138} 0)" d="M72 196v34l19-53v53l23-53v53l18-34v34"/>`):''}
      ${en==='Shanghai'?'<circle cx="128" cy="112" r="13" fill="var(--paper)"/><circle cx="128" cy="187" r="26" fill="var(--paper)"/>':''}
      ${pen(sky,0,1500)}
      ${en==='Nanping'?'':repeat(47,i=>`<path opacity=".45" d="M${20+i*37%400} ${242+i*7%49}h${8+i*11%34}"/>`)}
    </svg>`;
  }
  function print(city){
    const {key,name,en,slug,pick}=city;
    const config=settings[key];
    const original=albums.find(a=>a.slug===slug);
    const first=pick??original?.ids[0];
    const ids=config?config.ids.map(id=>/^\d+$/.test(id)?Number(id):id):
      original?.ids.includes(first)?[first]:[];
    const publicIds=ids.filter(id=>featured.source.has(id));
    const sources=new Set(publicIds.map(id=>featured.source.get(id)));
    const books=albums.filter(a=>sources.has(a)||cityMatch(city,a)||config?.albums.includes(a.slug));
    const firstBook=featured.source.get(publicIds[0]);
    const pictures=firstBook
      ?`<a class="fp-picture" href="${firstBook.path}?from=footprints" aria-label="进入影集 ${firstBook.name}">${image(publicIds[0])}</a>`
      :`<div class="fp-picture">${study(en)}</div>`;
    const note=catalogFailed?'影集暂时无法加载':!slug&&!publicIds.length?'城市速写':'暂无公开影集';
    const html=`<div class="fp-sheet">
      ${pictures}
      <div class="fp-info">
        <div class="fp-caption"><h2>${name}</h2><i lang="en">${en}</i></div>
        ${books.length?books.map(a=>`<a class="fp-book" href="${a.path}?from=footprints"><span>${a.name}</span>${arrow}</a>`).join(''):`<span class="fp-note">${note}</span>`}
      </div>
    </div>`;
    return {html,ids:publicIds};
  }
  function bindPhotos(root,ids){
    if(ids.length<2)return;
    const link=root.querySelector('a.fp-picture');
    let pos=0,stopped=false,timer;
    async function advance(){
      if(!document.hidden&&!link.matches(':focus-visible,:active')){
        pos=(pos+1)%ids.length;
        const id=ids[pos],album=featured.source.get(id);
        const next=new Image();
        next.style.objectPosition=focusPosition(id);
        next.src=src(id);
        next.alt='';
        next.draggable=false;
        // Keep the current photograph and its destination together until the next is ready.
        const ready=await next.decode().then(()=>true,()=>false);
        if(stopped)return;
        if(ready&&!document.hidden&&!link.matches(':focus-visible,:active')){
          const old=link.firstElementChild;
          link.href=album.path+'?from=footprints';
          link.setAttribute('aria-label','进入影集 '+album.name);
          link.append(next);
          if(reduced.matches)old.remove();
          else next.animate([{opacity:0},{opacity:1}],{duration:650,easing:'ease'}).onfinish=()=>old.remove();
        }
      }
      timer=setTimeout(advance,4000);
    }
    timer=setTimeout(advance,4000);
    return ()=>{stopped=true;clearTimeout(timer)};
  }

  function panMap(root){
    const frame=root.querySelector('.fp-window'),sheet=frame.firstElementChild;
    let zoom=1,x=0,y=0,drag=null,moved=false;
    const reset=root.querySelector('[data-zoom="0"]');
    const clamp=(n,limit)=>Math.max(-limit,Math.min(limit,n));
    function paint(){
      // Keep a margin for moving the drawing even at its original scale.
      const range=(zoom-1)/2+.22;
      x=clamp(x,frame.clientWidth*range);
      y=clamp(y,frame.clientHeight*range);
      sheet.style.transform=`translate(${x}px,${y}px) scale(${zoom})`;
      sheet.style.setProperty('--counter',1/zoom);
      reset.disabled=!x&&!y&&zoom===1;
      root.querySelector('[data-zoom="-1"]').disabled=zoom===1;
      root.querySelector('[data-zoom="1"]').disabled=zoom===3;
    }
    function centre(){
      zoom=1;x=y=0;paint();
    }
    root.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>{
      const dir=Number(b.dataset.zoom);
      if(!dir)return centre();
      const next=Math.max(1,Math.min(3,zoom+dir*.5));
      x*=next/zoom;y*=next/zoom;zoom=next;paint();
    });
    frame.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      moved=false;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:x,oy:y};
    };
    frame.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!moved&&Math.hypot(dx,dy)<5)return;
      if(!moved){
        frame.setPointerCapture(e.pointerId);
        frame.classList.add('moving');
        moved=true;
      }
      x=drag.ox+dx;y=drag.oy+dy;paint();
    };
    frame.onpointercancel=frame.onpointerup=()=>{
      drag=null;frame.classList.remove('moving');
    };
    frame.onpointerleave=e=>{if(!frame.hasPointerCapture(e.pointerId))drag=null};
    frame.addEventListener('click',e=>{
      if(moved&&e.detail){e.stopPropagation();e.preventDefault()}
    },true);
    const observer=new ResizeObserver(paint);
    observer.observe(frame);
    paint();
    return {centre,dispose:()=>observer.disconnect()};
  }
  function mount(){
    const root=$('.fp'),fix=root.querySelector('.fp-fix');
    const buttons=[...root.querySelectorAll('[data-city]')];
    const sites=[...root.querySelectorAll('[data-site]')];
    const map=panMap(root);
    let stopPhotos;
    function choose(index){
      stopPhotos?.();
      const previous=cities[current];
      current=(index+cities.length)%cities.length;
      const city=cities[current];
      buttons.forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(i===current));
        sites[i].classList.toggle('chosen',i===current);
      });
      // A short, transient ink stroke follows the reader's jump between cities.
      root.querySelector('.fp-hop')?.remove();
      if(previous!==city&&!reduced.matches){
        const path=document.createElementNS('http://www.w3.org/2000/svg','path');
        const bend=Math.min(105,Math.hypot(city.x-previous.x,city.y-previous.y)*.28);
        path.setAttribute('d',`M${previous.x} ${previous.y} Q${(previous.x+city.x)/2} ${(previous.y+city.y)/2-bend} ${city.x} ${city.y}`);
        path.setAttribute('pathLength','1');
        path.setAttribute('class','fp-hop');
        fix.before(path);
        path.onanimationend=()=>path.remove();
      }
      fix.setAttribute('transform',`translate(${city.x} ${city.y})`);
      const plate=print(city);
      root.querySelector('.fp-print').innerHTML=plate.html;
      stopPhotos=bindPhotos(root,plate.ids);
    }
    choose(current);
    root.onclick=e=>{
      const dot=e.target.closest('.fp-target');
      if(dot){
        // Nearest centre wins when hit areas overlap in Kansai.
        const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(dot.getScreenCTM().inverse());
        const distance=c=>Math.hypot(p.x-c.x,p.y-c.y);
        const nearest=cities.reduce((a,b)=>distance(b)<distance(a)?b:a);
        if(nearest!==cities[current])choose(cities.indexOf(nearest));
        return;
      }
      const b=e.target.closest('[data-city]');
      if(!b)return;
      const i=Number(b.dataset.city);
      if(i!==current)choose(i);
    };
    function onKey(e){
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      map.centre();
      choose(current+(e.key==='ArrowLeft'?-1:1));
      if(e.target.matches('[data-city]'))buttons[current].focus({preventScroll:true});
    }
    const dispose=exposure.mount();
    root.addEventListener('keydown',onKey);
    return ()=>{stopPhotos?.();map.dispose();dispose();root.removeEventListener('keydown',onKey)};
  }
  return {chapter,page,mount,configure:data=>{settings=data}};
})();


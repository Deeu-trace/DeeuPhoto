// A single read-only spread following the map. Each distribution has its own denominator.
const exposure=(()=>{
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const sum=entries=>entries.reduce((n,[,count])=>n+count,0);
  const pct=(n,total)=>(100*n/total).toFixed(1)+'%';
  function frequency(rows,key){
    const tally=new Map();
    for(const row of rows){
      const v=row[key];
      if(v!=null)tally.set(v,(tally.get(v)||0)+1);
    }
    return [...tally].sort((a,b)=>b[1]-a[1]);
  }
  function itinerary(rows){
    const dates=albums.flatMap(a=>(a.date||'').match(/\d{4}\.(?:0[1-9]|1[0-2])/g)||[]).sort();
    const first=dates[0],last=dates.at(-1);
    const link=`<svg viewBox="0 0 124 70" aria-label="至" role="img" fill="none" stroke="currentColor" stroke-linecap="round">
      <path pathLength="1" class="ink-path" d="M2 46C27 45 49 34 67 8C71 2 65 7 59 16C48 32 35 57 47 53C55 51 65 41 72 34"/>
      <path pathLength="1" class="ink-path" style="--lag:300ms" d="M28 28Q59 22 90 23"/>
      <path pathLength="1" class="ink-path" style="--lag:490ms" d="M77 31C68 28 51 54 65 51C76 49 86 27 76 31C69 34 76 56 121 32"/>
    </svg>`;
    const period=first?`<div class="journey-dates">
      <b>${first}${first!==last?link+last:''}</b>
      <span>拍摄历程 <em>Timeline</em></span></div>`:'';
    const totals=[[footprintCities.length,'城市','Cities'],[albums.length,'摄影集','Albums'],[rows.length,'作品','Photographs']];
    return `<div class="journey" data-ink>${period}${totals.map(([n,zh,en],i)=>
      `<div style="--delay:${180+i*110}ms"><b>${n}</b><span>${zh} <em>${en}</em></span></div>`
    ).join('')}</div>`;
  }

  // One interval per column, with the count plotted at its centre.
  function panorama(bins){
    const max=Math.max(...bins);
    const heights=[0,...bins,0].map(n=>n*240/max);
    const base=330,step=1200/bins.length;
    const x=i=>Math.min(1200,Math.max(0,(i-.5)*step));
    const round=n=>+n.toFixed(2);
    function ridge(layer){
      const t=layer/55;
      const y=heights.map((h,i)=>+(base-h*(1-t)*(1-.45*t*Math.sin(.72*i+4*t)**2)).toFixed(2));
      const slopes=y.map((v,i)=>{
        const left=v-y[i-1],right=y[i+1]-v;
        return left*right>0?2*left*right/(left+right):0;
      });
      return 'M0 '+y[0]+repeat(y.length-1,i=>{
        const a=x(i),b=x(i+1),dx=(b-a)*.36;
        return `C${round(a+dx)} ${round(y[i]+.36*slopes[i])} ${round(b-dx)} ${round(y[i+1]-.36*slopes[i+1])} ${round(b)} ${y[i+1]}`;
      });
    }
    const edge=ridge(0);
    return `<svg class="focal-land" viewBox="0 0 1200 331" fill="none" stroke="currentColor" aria-hidden="true">
      <defs>
        <clipPath id="focal-rock"><path d="${edge}V330H0Z"/></clipPath>
        <linearGradient id="focal-fade" x2="0" y2="1">
          <stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="var(--paper)" stop-opacity=".1"/>
        </linearGradient>
        <pattern id="focal-grain" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4L4 0" stroke-width=".55"/></pattern>
      </defs>
      <g opacity=".11">
        <path d="M0 250H1200M0 170H1200M0 90H1200" stroke-dasharray="3 6"/>
        ${repeat(bins.length,i=>`<path d="M${x(i+1)} 90V330"/>`)}
      </g>
      <g clip-path="url(#focal-rock)">
        <path fill="var(--paper)" stroke="none" d="M0 0H1200V330H0Z"/>
        <g class="focal-fill" stroke="none">
          <path fill="url(#focal-fade)" d="M0 0H1200V330H0Z"/>
          <path fill="url(#focal-grain)" opacity=".11" d="M0 0H1200V330H0Z"/>
        </g>
        <g stroke="currentColor" stroke-width=".85">
          ${repeat(54,i=>`<path pathLength="1" class="ink-path" style="--lag:${140+18*i}ms" opacity="${.68-i*.009}" d="${ridge(i+1)}"/>`)}
        </g>
      </g>
      <path class="ink-path" pathLength="1" d="${edge}" stroke-width="1.7"/>
      <path d="M0 330H1200" opacity=".65"/>
    </svg>`;
  }
  function rhythm(rows){
    const focal=frequency(rows,'FocalLength').filter(([v])=>v>0);
    const months=frequency(rows,'Month'),mm=new Map(months);
    const limits=[20,30,40,50,60,70,85,105,135,200,Infinity];
    const bins=limits.map(()=>0);
    for(const [v,n] of focal)bins[limits.findIndex(bound=>v<bound)]+=n;
    const labels=limits.map((v,i)=>!i?'&lt;20':v===Infinity?'≥200':limits[i-1]+'–'+v);
    const peak=bins.indexOf(Math.max(...bins));
    if(!focal.length&&!months.length)return '';
    return `<section class="focal" data-ink>
      ${focal.length?`<div class="focal-type"><h2>常用焦段</h2>
        <b>${labels[peak]} <em>mm</em></b>
        <p>${bins[peak]} 张　·　${pct(bins[peak],sum(focal))}</p>
      </div>
      <div>${panorama(bins)}
        <div class="focal-axis">${bins.map((n,i)=>`<span><strong>${labels[i]}</strong><small>${n} 张</small></span>`).join('')}</div>
      </div>`:''}
      ${months.length?`<div class="months" data-ink><h2>每月作品数</h2>${repeat(12,i=>{
        const value=mm.get(i+1)||0;
        return `<div><span>${i+1}月</span><i style="--amount:${value/months[0][1]};--lag:${i*54}ms"></i><b>${value}</b></div>`;
      })}</div>`:''}
    </section>`;
  }
  const names={'NIKON Z 50':'Nikon Z 50','ILCE-7CM2':'Sony α7C II'};
  function rule(n,total,i){
    return `<div class="ink-rule"><i style="--amount:${n/total};--lag:${i*95}ms"></i></div>`;
  }
  function equipment(rows){
    const bodies=frequency(rows,'Model'),lenses=frequency(rows,'LensModel');
    if(!bodies.length&&!lenses.length)return '';
    return `<section class="equipment"><div class="bodies">${bodies.map(([model,n])=>`
      <div class="body-plate" data-ink>
        ${names[model]?gear.camera(model==='ILCE-7CM2'?0:1):''}
        <div class="body-label"><h3>${escape(names[model]||model)}</h3><small>${n} 张</small><b>${pct(n,sum(bodies))}</b></div>
        ${rule(n,sum(bodies),0)}
      </div>`).join('')}</div>
      ${lenses.length?`<div class="lenses" data-ink><div><h2>镜头使用占比</h2><em>Lenses</em></div><div>${lenses.map(([lens,n],i)=>`
        <div class="lens-row"><span>${escape(lens)}</span>${rule(n,sum(lenses),i)}<small>${n} 张</small><b>${pct(n,sum(lenses))}</b></div>`).join('')}</div></div>`:''}
    </section>`;
  }

  // Four engraved plates. All moving marks settle in their final position.
  function instrument(k,mode){
    const ring=r=>`<circle r="${r}"/>`;
    const ticks=repeat(96,i=>`<path transform="rotate(${i*3.75})" d="M0 -81v${i%8?3:8}"/>`);
    const guides='<path d="M-108 0H108M0 -100V100" stroke-dasharray="6 3 1 3" opacity=".35"/>';
    const diagrams={
      Hour:`${ring(87)}${ring(84)}${ticks}${ring(72)}${ring(47)}
        <g fill="currentColor" stroke="none" text-anchor="middle" font-family="BodoniText,serif" font-size="12">
          ${repeat(8,i=>`<text transform="rotate(${45*i}) translate(0 -60) rotate(${-45*i})" y="4">${num(i*3)}</text>`)}
        </g>
        ${repeat(24,i=>`<path transform="rotate(${15*i})" d="M0 -72v${i%3?4:7}"/>`)}
        <g transform="rotate(${mode*15})">
          <path d="M0 -82A82 82 0 0 1 21.22 -79.21" stroke="var(--stamp)" stroke-width="4"/>
          <g class="hour-intro"><g class="hour-hand"><path transform="rotate(7.5)" d="M0 -46L3 0L0 14L-3 0Z" fill="currentColor"/>
            <path transform="rotate(7.5)" d="M0 -44V9" stroke="var(--paper)" stroke-width=".75"/></g></g>
        </g>
        <circle r="4" fill="var(--paper)"/><circle r="1.6" fill="var(--stamp)" stroke="none"/>`,
      FNumber:`${ring(87)}${ring(84)}${ticks}${ring(68)}
        <g class="blades">${repeat(9,i=>`<g transform="rotate(${40*i})"><path d="M10.2 -28Q38 -28 66.5 14A68 68 0 0 0 59.9 -32Q37 -24 10.2 -28Z" fill="url(#ex-hatch)" stroke="none"/><path d="M-10.2 -28H10.2Q38 -28 66.5 14"/></g>`)}</g>
        <path d="M-3 -88H3L0 -79Z" fill="var(--stamp)" stroke="none"/>`,
      ExposureTime:`${ring(86)}${ring(73)}${ticks}
        <g class="curtain" stroke-width="1.25">
          <path d="M-56 -38H56V38H-56Z"/><path d="M-51 -33H51V33H-51Z"/>
          <g transform="skewY(-6)"><g class="shutter-slit"><path fill="url(#ex-hatch)" d="M-51 -27H51V-7H-51ZM-51 5H51V27H-51Z"/>
          ${repeat(3,i=>`<path d="M-51 ${-7-7*i}h102M-51 ${5+7*i}h102"/>`)}
          <path stroke="var(--stamp)" d="M-51 -1H51"/></g></g>
        </g>`,
      ISO:`${ring(86)}${ring(81)}<g class="grain-field" fill="currentColor" stroke="none">${repeat(29,i=>repeat(29,j=>{
        const x=(i-14)*5,y=(j-14)*5;
        if(x*x+y*y>74**2)return '';
        return `<circle class="grain" style="--wave:${i*16}ms" cx="${x}" cy="${y}" r="${.33+.075*i}"/>`;
      }))}</g><path stroke="var(--stamp)" d="M0 -92V-75M0 75V92" stroke-width="2"/>`
    };
    return `<svg viewBox="-111 -102 222 204" fill="none" stroke="currentColor" aria-hidden="true">${guides}${diagrams[k]}</svg>`;
  }
  function settings(rows){
    const fields=[
      ['Hour','拍摄时段',v=>num(v)+'–'+num(v+1)+' 时'],
      ['FNumber','光圈',v=>'ƒ/'+v],
      ['ExposureTime','快门',v=>(v>0&&v<=.25?'1/'+Math.round(1/v):v)+' s'],
      ['ISO','感光度',v=>'ISO '+v]
    ];
    const plates=fields.map(([k,title,fmt])=>{
      const values=frequency(rows,k);
      if(!values.length)return '';
      const [[mode,n]]=values;
      return `<div class="optical" data-ink>
        ${instrument(k,mode)}<h3>最常${k==='Hour'?'':'用'}${title}</h3><b>${fmt(mode)}</b>
        <small>${n} 张　·　${pct(n,sum(values))}</small>
        ${values.slice(1,3).map(([v,count])=>`<div><span>${fmt(v)}</span><span>${count} 张</span></div>`).join('')}
      </div>`;
    }).join('');
    return plates?`<section class="optics" aria-label="常用拍摄参数">
      <svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><pattern id="ex-hatch" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3L3 0" stroke="currentColor" stroke-width=".7"/></pattern></defs></svg>
      ${plates}</section>`:'';
  }
  function mount(){
    const root=$('.exposure'),controller=new AbortController();
    const observer=new IntersectionObserver(entries=>{
      for(const e of entries)if(e.isIntersecting){
        e.target.classList.add('drawing');observer.unobserve(e.target);
      }
    },{rootMargin:'0px 0px -6% 0px'});
    const ids=albums.flatMap(album=>album.ids);
    if(ids.length){
      root.innerHTML=itinerary(ids);
      observer.observe(root.firstElementChild);
    }
    async function load(){
      const response=await fetch(document.querySelector('meta[name="deeu-static"]')?'/data/exposure.json':'/api/exposure',{signal:controller.signal});
      if(!response.ok)throw Error('EXIF '+response.status);
      const {fields,records}=await response.json();
      if(!root.isConnected)return;
      const rows=ids.filter(id=>records[id]).map(id=>Object.fromEntries(fields.map((key,i)=>[key,records[id][i]])));
      root.insertAdjacentHTML('beforeend',rhythm(rows)+equipment(rows)+settings(rows));
      root.querySelectorAll('[data-ink]:not(.journey)').forEach(node=>observer.observe(node));
    }
    load().catch(error=>{if(!controller.signal.aborted)console.warn('拍摄数据未载入',error)});
    return ()=>{controller.abort();observer.disconnect()};
  }
  return {mount};
})();

// Keep edits local to each city until its own Save button is pressed.
const renderFootprints=(()=>{
  let key=footprintCities[0].key;
  const drafts=new Map(),saving=new Set();
  return function renderFootprints(){
    document.title='Deeu 后台 · 足迹';
    const albums=state.albums;
    const byPhoto=new Map(albums.flatMap(album=>album.photos.map(p=>[p.id,{album,p}])));
    const city=footprintCities.find(c=>c.key===key);
    const saved=state.footprints[key]??null;
    const original=albums.find(a=>a.slug===city.slug);
    const cover=city.pick!=null?String(city.pick):original?.cover;
    const defaults={ids:original?.photos.some(p=>p.id===cover)?[cover]:[],albums:[]};
    const draft=drafts.get(key)??structuredClone(saved??defaults);
    draft.ids=draft.ids.filter(id=>byPhoto.has(id));
    draft.albums=draft.albums.filter(slug=>albums.some(a=>a.slug===slug));
    const selected=byPhoto.get(draft.ids[0])?.album;
    let source=selected||original||albums.find(a=>cityMatch(city,a))||albums[0];
    view.innerHTML=`<div class="page-head">
        <h1>Foot<em>prints</em></h1><a class="btn small" href="/#footprints" target="_blank" rel="noopener">查看足迹 ↗</a>
      </div>
      <div class="workspace city-editor">
        <div class="rail"><div class="rail-head">城市 · ${footprintCities.length}</div>
          <div class="city-list">${footprintCities.map(c=>`<button data-place="${c.key}" aria-pressed="${key===c.key}">${c.name}<small>${drafts.has(c.key)?'未保存':state.footprints[c.key]?state.footprints[c.key].ids.length+' 张':'默认'}</small></button>`).join('')}</div>
        </div>
        <section class="city-detail">
          <div class="detail-head"><h2>${city.name}</h2>
            <div class="detail-actions"><button class="btn small" data-reset>撤销修改</button>
            <button class="btn primary" data-save>保存${city.name}设置</button></div>
          </div>
          <p class="hint">可跨影集选图，第一张为首图。点击照片选择或取消，用箭头调整顺序。未选入的照片和下架影集仅后台可见。</p>
          <div class="city-picked"></div>
          <details class="city-books"><summary></summary>
            <p class="hint">地点匹配、展示照片所属的影集会自动列出。还可以勾选其他相关影集，无需从中选图。</p>
            <div class="city-links"></div>
          </details>
          <div class="city-source"><label for="city-source">从影集选图</label>
            <select id="city-source">${albums.map(a=>`<option value="${esc(a.slug)}" ${a===source?'selected':''}>${esc(a.name)} · ${a.photos.length} 张${a.published?'':'（已下架）'}</option>`).join('')}</select>
          </div>
          <div class="city-grid"></div>
        </section>
      </div>`;
    const editor=view.querySelector('.city-editor');
    const save=editor.querySelector('[data-save]');
    const photoGrid=editor.querySelector('.city-grid');
    function grid(){
      photoGrid.innerHTML=source?.photos.map((p,i)=>`<button type="button" data-pick="${esc(p.id)}" aria-label="${esc(source.name)} 第 ${i+1} 张">
          <img src="${esc(photoSrc(p))}" alt="" loading="lazy">
          ${!source.published||!p.listed?'<small>暂停展示</small>':''}<b></b>
        </button>`).join('')||'<p class="hint">暂无照片</p>';
    }
    function refresh(){
      const dirty=JSON.stringify(saved??defaults)!==JSON.stringify(draft);
      if(dirty)drafts.set(key,draft);else drafts.delete(key);
      editor.querySelector('[aria-pressed=true][data-place] small').textContent=dirty?'未保存':saved?saved.ids.length+' 张':'默认';
      save.disabled=(!dirty&&(!!saved||!draft.ids.length))||saving.has(key);
      editor.querySelector('[data-reset]').disabled=!dirty||saving.has(key);
      const order=new Map(draft.ids.map((id,i)=>[id,i+1]));
      for(const b of photoGrid.children){
        if(!b.dataset.pick)continue;
        const n=order.get(b.dataset.pick);
        b.setAttribute('aria-pressed',String(!!n));
        b.querySelector('b').textContent=n||'';
      }
      editor.querySelector('.city-picked').innerHTML=draft.ids.map((id,i)=>{
        const {album,p}=byPhoto.get(id);
        return `<div><img src="${esc(photoSrc(p))}" alt="">
          <span>${i+1} · ${esc(album.name)}${album.published&&p.listed?'':' · 暂停展示'}</span>
          <div><button class="mini" aria-label="前移第 ${i+1} 张" data-move="-1" data-index="${i}" ${i?'':'disabled'}>←</button>
          <button class="mini" aria-label="后移第 ${i+1} 张" data-move="1" data-index="${i}" ${i+1===draft.ids.length?'disabled':''}>→</button>
          <button class="mini" data-pick="${esc(id)}">移除</button></div></div>`;
      }).join('')||'<p class="hint">还没有指定照片，可在下方选择。</p>';
      const sources=new Set(draft.ids.map(id=>byPhoto.get(id).album.slug));
      let total=0;
      editor.querySelector('.city-links').innerHTML=albums.map(a=>{
        const auto=sources.has(a.slug)||cityMatch(city,a);
        const checked=auto||draft.albums.includes(a.slug);
        if(checked)total++;
        return `<label><input type="checkbox" value="${esc(a.slug)}" ${checked?'checked':''} ${auto?'disabled':''}>${esc(a.name)}${auto?' · 自动':''}${a.published?'':' · 下架'}</label>`;
      }).join('');
      editor.querySelector('summary').textContent=`关联影集 · ${total} 本`;
    }
    grid();
    refresh();
    editor.onchange=e=>{
      if(e.target.matches('select')){
        source=albums.find(a=>a.slug===e.target.value);
        grid();
      }else if(e.target.matches('input')){
        const slug=e.target.value;
        draft.albums=e.target.checked?[...draft.albums,slug]:draft.albums.filter(s=>s!==slug);
      }
      refresh();
    };
    editor.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||saving.has(key))return;
      const {place,pick,move,index}=b.dataset;
      if(place){
        key=Number(place);
        renderFootprints();
      }else if(pick){
        if(draft.ids.includes(pick))draft.ids=draft.ids.filter(id=>id!==pick);
        else draft.ids.push(pick);
        refresh();
      }else if(move){
        const i=Number(index),j=i+Number(move);
        [draft.ids[i],draft.ids[j]]=[draft.ids[j],draft.ids[i]];
        refresh();
      }else if(b.hasAttribute('data-reset')){
        drafts.delete(key);
        renderFootprints();
      }else if(b===save){
        saving.add(key);
        editor.inert=true;
        save.textContent='正在保存…';
        run(async()=>{
          try{
            await request('footprints',{key:city.key,previous:saved,...draft});
            state.footprints[city.key]=draft;
            drafts.delete(city.key);
            toast(`已保存${city.name}的足迹`);
          }finally{
            saving.delete(city.key);
            if(state.tab==='footprints')renderFootprints();
          }
        });
      }
    };
  };
})();

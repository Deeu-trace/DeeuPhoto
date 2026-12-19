// Only locally matched EXIF examples. Resolve IDs against the public catalog at display time.
const gear=(()=>{
  const bodies=[
    {brand:'SONY',model:'α7C II',format:'全画幅',pixels:'33.0',since:'2026.06.15',
      lenses:[
        ['Sony FE 24–105mm F4 G OSS',true],
        ['Sony FE 24–50mm F2.8 G'],
        ['Sigma 28–70mm F2.8 DG DN | Contemporary'],
        ['Sigma 16–28mm F2.8 DG DN | Contemporary'],
        ['Tamron 28–200mm F/2.8–5.6 Di III RXD',true]
      ],
      picks:[106,25,69,33,93,162,49,12]},
    {brand:'Nikon',model:'Z 50',format:'DX 画幅',pixels:'20.9',since:'2023.05.21',until:'2026.06.15',
      lenses:[
        ['Nikon NIKKOR Z DX 50–250mm f/4.5–6.3 VR',true],
        ['Viltrox AF 56mm F1.4 Z'],
        ['Nikon NIKKOR Z DX 16–50mm f/3.5–6.3 VR',true]
      ],
      picks:[24,36,
        48,60,
        72,84,
        96,108]}
  ];
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  // Each trace has a normalized pen travel. Times are in milliseconds.
  function camera(index){
    const sony=index===0;
    const cx=sony?546:536,cy=sony?341:358;
    function trace(shape,start,duration,weight=2){
      return `<${shape} class="trace" pathLength="1" stroke-width="${weight}" style="--start:${start}ms;--travel:${duration}ms"/>`;
    }
    const line=(d,...args)=>trace(`path d="${d}"`,...args);
    const circle=(x,y,r,...args)=>trace(`circle cx="${x}" cy="${y}" r="${r}"`,...args);
    const dial=(x,y,w,h,start)=>`<g transform="translate(${x} ${y})">
      ${line(`M0 ${h}V5Q0 0 5 0H${w-5}Q${w} 0 ${w} 5V${h}`,start,490,2.6)}
      ${line(`M1 5H${w-1}`,start+220,360,1.3)}
      ${line(repeat(Math.floor(w/5)-1,i=>`M${5+i*5} 9V${h-3}`),start+275,510,1.35)}
    </g>`;
    const lug=(x,y,flip)=>`<g transform="translate(${x} ${y}) scale(${flip} 1)">
      ${line('M0 0H-17A14 14 0 0 0 -17 28H0M-5 0V28',1210,520,2.5)}
      ${circle(-17,14,7,1450,350,1.8)}
    </g>`;
    const guide=`<g class="draft-guides">
      ${line(`M16 ${cy}H984`,0,730,1.2)}
      ${line(`M${cx} 6V649`,85,620,1.2)}
      ${line('M42 124H958M948 556H52',120,970,1.1)}
      ${line('M112 607V68M888 69V606',235,880,1.1)}
      ${line(`M${cx-213} 76V608M${cx+213} 609V78`,390,940,1)}
      ${circle(cx,cy,236,160,1170,1)}
      ${line(`M${cx-193} ${cy+193}l386 -386`,240,750,1)}
      ${line(`M${cx-25} ${cy}h50M${cx} ${cy-25}v50`,310,350,2.8)}
      ${line('M104 132l16 -16M880 132l16 -16M104 564l16 -16M880 564l16 -16',740,600,1.7)}
    </g>`;
    const top=sony?`
      ${line('M112 276V147Q112 124 137 124H865Q888 124 888 144V528Q888 556 862 556H142Q112 556 112 527V276',300,1520,3.4)}
      ${line('M112 159Q115 132 139 132H868Q883 132 888 145M879 136V214',620,970,1.4)}
      ${line('M112 217H122M285 217H373M719 217H888M887 223H723M369 223H290',840,910,2)}
      ${line('M425 124V105H442V98H543V105H560V124M426 110H559M727 124V115H855V124',800,765,2.5)}
      ${dial(149,92,113,32,735)}${dial(281,100,94,24,840)}
      ${line('M112 258Q112 186 171 186H225Q270 186 296 235V531L285 556',565,950,3)}
      ${line('M121 528V268Q121 196 173 196H225Q260 196 286 238V536M130 525H276M302 250V521',821,1140,1.5)}
      ${line('M150 190v-12q0-10 11-10h62q11 0 11 10v8M150 179H234',1090,490,2)}
      ${circle(326,260,14,1350,510)}${circle(326,260,10,1430,540,1.3)}
      ${lug(112,195,1)}${lug(888,195,-1)}
      <g transform="translate(287 160)">
        ${line('M17 3C13 -1 1 -2 1 6C1 14 18 9 18 18C18 25 6 26 0 21',1520,490,2.1)}
        ${line('M35 0C21 0 21 24 35 24S49 0 35 0',1590,500,2.1)}
        ${line('M54 24V0L72 24V0',1660,510,2.1)}
        ${line('M80 0L90 13L100 0M90 13V24',1730,510,2.1)}
      </g>
      ${line('M840 158C836 171 831 187 818 187C800 187 804 157 820 157C836 157 830 187 842 187',1650,660,2.4)}
      ${line('M790 246H806L795 267M829 249C813 235 804 275 829 264M839 246V267M846 246V267',1810,650)}
      `:`
      ${line('M112 302V230Q112 192 141 174L181 149H314L348 164H387L426 78Q432 59 454 59H614Q639 59 646 79L687 168L850 177Q888 182 888 223V518Q888 556 850 556H615M457 556H157Q112 556 112 512V302',300,1580,3.5)}
      ${line('M383 170L370 201L387 210M688 168L701 201L683 209M395 167L437 81Q442 70 461 70H606Q629 70 636 89L675 169',690,990,2)}
      ${line('M443 59V40H624V59M452 46H615M375 185H318L296 170H224M698 195L842 201Q876 204 877 236V509',870,950,1.8)}
      ${dial(206,119,104,30,800)}${dial(711,136,117,34,810)}
      ${line('M112 248Q133 154 239 176Q320 203 289 296Q268 351 288 528L300 556',550,985,3.1)}
      ${line('M122 506V261Q141 164 237 188Q301 207 280 287Q255 357 278 524M131 525H265M124 274Q194 232 283 261',849,1150,1.7)}
      ${line('M141 174L132 160Q127 153 138 146L165 129Q174 124 179 134L188 149M135 164L183 141',1130,670,2.6)}
      ${line('M138 289Q199 246 276 271Q212 260 138 289',1420,510,1.7)}
      ${circle(342,212,14,1320,490)}${circle(342,212,9,1480,430,1.3)}
      ${[351,418].map((y,i)=>line(`M303 ${y}v29a9 9 0 0 0 18 0v-29a9 9 0 0 0 -18 0`,1480+120*i,460)).join('')}
      ${lug(112,234,1)}${lug(888,229,-1)}
      <g transform="translate(483 89) skewX(-12)">
        ${line('M0 31V0L22 31V0',1520,520,2.45)}
        ${line('M32 2V3M32 11V31',1590,420,2.45)}
        ${line('M42 0V31M59 10L42 24M50 18L60 31',1650,530,2.45)}
        ${line('M75 10C62 10 62 31 75 31S88 10 75 10',1710,510,2.45)}
        ${line('M93 10V31M93 19C93 8 111 6 111 18V31',1770,550,2.45)}
      </g>
      <g transform="translate(794 238) skewX(-10)">
        ${line('M0 0H18L0 23H18M46 0H33L32 11C49 1 54 30 31 22M61 0C50 0 50 23 61 23S72 0 61 0',1800,655,2.15)}
      </g>`;
    return `<svg class="body-art" aria-hidden="true" viewBox="0 0 1000 650" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      ${guide}
      ${top}
      ${dial(150,216,108,27,1120)}
      ${line('M150 243H258M301 544H450M650 544H855Q879 544 879 523',1280,860,1.6)}
      ${line('M793 416l-21 41a11 11 0 0 0 20 10l21-41a11 11 0 0 0-20-10M798 418l-21 42',1360,610,2.3)}
      <g transform="translate(${cx} ${cy})">
        ${[213,205,191,184,158,151,145].map((r,i)=>`<g transform="rotate(${i%2?97:-123})">
          ${circle(0,0,r,650+i*163,1260-i*55,[3.4,1.6,2.6,1.4,1.6,2,3][i])}
        </g>`).join('')}
        ${line(repeat(120,i=>{
          const a=i*Math.PI/60,r=i%5?199:195;
          return `M${(r*Math.cos(a)).toFixed(2)} ${(r*Math.sin(a)).toFixed(2)}L${(202*Math.cos(a)).toFixed(2)} ${(202*Math.sin(a)).toFixed(2)}`;
        }),1310,1100,1.45)}
        <g class="lens-window">
          ${repeat(8,i=>`<g transform="rotate(${45*i})">
            ${line('M-140 -37.75Q-91 -68 -28.17 -68H28.17',1870+i*63,705,1.85)}
          </g>`)}
        </g>
      </g>
    </svg>`;
  }

  const heading='My <em>Gear</em>';
  function chapter(){
    return `<a class="chapter chapter-gear reveal" href="#gear">
      <div class="gear-sketch" aria-hidden="true">${camera(0)}</div>
      <div class="chapter-caption">
        <h2>${heading}</h2>
        <span class="open-link"><span>我的设备</span>${arrow}</span>
      </div>
    </a>`;
  }
  function samples(body){
    const visible=new Set(albums.flatMap(a=>a.ids));
    return body.picks.filter(id=>visible.has(id));
  }
  function page(){
    return `<section class="gear-page" aria-label="设备">
      ${bodies.map((body,i)=>`<article class="gear-stage" aria-label="${body.brand} ${body.model}">
        <div class="gear-plate">
          <button class="gear-camera" aria-label="查看 ${body.brand} ${body.model} 拍摄的作品" disabled>
            ${camera(i)}
          </button>
          <div class="gear-info">
            <p class="gear-make">${body.brand}</p>
            <h2>${body.model}</h2>
            <div class="gear-format">${body.format}<span></span>${body.pixels} MP</div>
          </div>
          <div class="gear-lenses">
            <p>搭配过如下镜头：</p>
            <ul lang="en">${body.lenses.map(([name,longTerm])=>`<li>${longTerm?'<button type="button" class="lens-mark" aria-label="长期使用" lang="zh-CN">✳<span aria-hidden="true">长期使用</span></button>':''}<span class="lens-name">${name}</span></li>`).join('')}</ul>
          </div>
          <div class="gear-date"><span>使用时间</span><p>${body.since}<i></i>${body.until||'至今'}</p></div>
        </div>
        ${i===0?`<button class="gear-down" aria-label="向下查看 Nikon Z 50">${arrow}</button>`:''}
      </article>`).join('')}
    </section>`;
  }

  let refresh=()=>{};
  function mount(){
    const root=$('.gear-page');
    root.addEventListener('click',e=>{
      const mark=e.target.closest('.lens-mark');
      root.querySelectorAll('.lens-mark.tapped').forEach(el=>{
        if(el!==mark)el.classList.remove('tapped');
      });
      if(mark&&e.pointerType==='touch')mark.classList.toggle('tapped');
    });
    const scenes=Array.from(root.querySelectorAll('.gear-stage'),(scene,i)=>{
      const body=bodies[i],camera=scene.querySelector('.gear-camera');
      let ids=[];
      function update(){
        ids=samples(body);
        camera.disabled=!ids.length;
      }
      update();
      const start=()=>scene.classList.add('drawing');
      camera.addEventListener('click',()=>{
        if(!ids.length||dialog.open)return;
        activeAlbum={name:body.brand+' '+body.model,ids};
        openViewer(Math.floor(Math.random()*ids.length),camera);
      });
      if(!i)start();
      camera.addEventListener('focus',start,{once:true});
      return {camera,update,start};
    });
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.intersectionRatio<.22)continue;
        scenes.find(item=>item.camera===entry.target).start();
        observer.unobserve(entry.target);
      }
    },{threshold:.22});
    observer.observe(scenes[1].camera);
    root.querySelector('.gear-down').onclick=()=>{
      scenes[1].camera.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
    };
    refresh=()=>scenes.forEach(item=>item.update());
    return ()=>{observer.disconnect();refresh=()=>{}};
  }
  return {camera,page,chapter,refresh:()=>refresh(),mount};
})();

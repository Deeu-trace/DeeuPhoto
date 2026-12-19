// First visit in this tab only. The gallery loads independently behind the opening plate.
const opening=(()=>{
  if(/Android/i.test(navigator.userAgent)&&/Quark/i.test(navigator.userAgent))return;
  const root=document.documentElement;
  const brand=document.querySelector('header .brand svg');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(!brand||reduced.matches||!brand.animate)return;
  try{
    if(sessionStorage.getItem('deeu-opening')&&new URLSearchParams(location.search).get('intro')!=='1')return;
    sessionStorage.setItem('deeu-opening','1');
  }catch{return}

  const plate=document.createElement('div');
  plate.className='opening';
  plate.setAttribute('aria-hidden','true');
  plate.innerHTML=`<div class="opening-paper"></div>
    <svg class="opening-sight" viewBox="-210 -210 420 420" fill="none" stroke="currentColor" stroke-width=".8">
      <circle r="151" opacity=".16"/>
      <circle class="opening-arc" r="151" opacity=".62" transform="rotate(-90)"/>
      <g class="opening-dial">${Array.from({length:72},(_,i)=>
        `<path transform="rotate(${5*i})" d="M0 -160v-${i%6?3:10}" opacity="${i%6?.26:.75}"/>`).join('')}
        <path d="M-3 -177h6l-3 6Z" fill="#b43321" stroke="none"/>
      </g>
      <path class="opening-frame" d="M-128 -45v-13h13M115 -58h13v13M128 45v13h-13M-115 58h-13v-13"/>
    </svg>`;
  const mark=brand.cloneNode(true);
  mark.classList.add('opening-mark');
  // Expand the second e so each outline can be drawn independently.
  const letter=mark.querySelector('#e');
  letter.removeAttribute('id');
  const twin=letter.cloneNode(true);
  twin.setAttribute('transform','translate(29.6 0)');
  mark.querySelector('use').replaceWith(twin);
  plate.append(mark);
  document.body.append(plate);
  root.classList.add('opening-active');

  let done,ready;
  const finished=new Promise(resolve=>done=resolve);
  const loaded=new Promise(resolve=>ready=resolve);
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const ease='cubic-bezier(.65,0,.18,1)';
  function skip(){
    if(!plate.isConnected)return;
    plate.remove();
    root.classList.remove('opening-active');
    window.removeEventListener('keydown',skip);
    window.removeEventListener('pagehide',skip);
    done();
  }
  plate.onclick=skip;
  window.addEventListener('keydown',skip);
  window.addEventListener('pagehide',skip);
  setTimeout(skip,4200);
  const sight=plate.querySelector('.opening-sight');
  sight.animate([{opacity:0,scale:1.12},{opacity:1,scale:1}],{duration:510,easing:'ease-out'});
  const dial=sight.querySelector('.opening-dial');
  // SVG rotation about the optical centre, independent of CSS box coordinates.
  const spin=document.createElementNS('http://www.w3.org/2000/svg','animateTransform');
  for(const [key,value] of Object.entries({attributeName:'transform',type:'rotate',from:'-55 0 0',to:'0 0 0',dur:'1.18s',calcMode:'spline',keySplines:'.65 0 .18 1',begin:'indefinite'})){
    spin.setAttribute(key,value);
  }
  dial.append(spin);
  spin.beginElement();
  const arc=sight.querySelector('.opening-arc');
  const length=arc.getTotalLength();
  arc.style.strokeDasharray=length;
  arc.animate([{strokeDashoffset:length},{strokeDashoffset:0}],{duration:1150,easing:ease});
  mark.querySelectorAll('path,circle').forEach((path,i)=>{
    const len=path.getTotalLength();
    path.style.strokeDasharray=len;
    if(i<4){
      path.style.stroke='currentColor';
      path.style.strokeWidth='.42';
      path.animate([{fillOpacity:0},{fillOpacity:1}],{delay:650+i*65,duration:360,fill:'backwards'});
      path.animate([{strokeOpacity:1},{strokeOpacity:0}],{delay:950,duration:180,fill:'forwards'});
    }
    path.animate([{strokeDashoffset:len},{strokeDashoffset:0}],{
      delay:130+i*100,duration:i<4?670:350,easing:'ease-in-out',fill:'backwards'
    });
  });
  Promise.all([delay(1210),Promise.race([loaded,delay(4000)])]).then(()=>{
    if(!plate.isConnected)return;
    const box=mark.getBoundingClientRect(),target=brand.getBoundingClientRect();
    const x=target.left+target.width/2-innerWidth/2,y=target.top+target.height/2-innerHeight/2;
    sight.animate([{opacity:1},{opacity:0,scale:.83}],{duration:340,easing:'ease-in',fill:'forwards'});
    plate.firstElementChild.animate([{opacity:1},{opacity:0}],{delay:180,duration:510,fill:'forwards'});
    mark.animate([{transform:'none'},{transform:`translate(${x}px,${y}px) scale(${target.width/box.width})`}],
      {duration:700,easing:ease,fill:'forwards'}).onfinish=skip;
  });
  return {ready,finished};
})();

// One controller per mounted strip. Decode the real nodes before their first paint.
function Carousel(options) {
    const {root,reduced,slotAt,media:mediaOf,onAdvance,advanceDelay}=options;
    const FIRST_LOAD_MS=6000;
    const playlistLength=()=>options.playlist.length;
    const panels=Array.from(root.querySelectorAll('.panel'));
    let timer, destroyed=false, advancing=false, revealed=false;
    const load=(panel,id)=>prepare(panel.querySelector('img'),id);
    function prepare(img, id, timeoutMs) {
      var info = mediaOf(id);
      var src = info.src;
      var promise = new Promise(function (resolve) {
        var done = false;

        var timerId = 0;

        function finish(result) {
          if (done) return;
          done = true;
          clearTimeout(timerId);
          img.onload = img.onerror = null;
          resolve(result);
        }

        img.onload = function () {
          if (typeof img.decode === 'function') {
            img.decode().then(function () { finish(true); }, function () {
              // A decoded image that already fired load is still usable.
              finish(img.naturalWidth > 0);
            });
          } else {
            finish(img.naturalWidth > 0);
          }
        };
        img.onerror = function () { finish(false); };
        img.draggable = false;
        img.decoding = 'async';
        if (info.width) img.width = info.width;
        if (info.height) img.height = info.height;
        if (img.getAttribute('src') !== src) img.src = src;
        img.style.objectPosition=info.focus;

        timerId = setTimeout(function () { finish(false); }, timeoutMs || FIRST_LOAD_MS);
        if(img.complete) img.onload();
      });

      return promise;
    }

    async function firstFrame(){
      const visible=matchMedia('(max-width:760px)').matches?1:2;
      const start=panel=>load(panel,slotAt(Number(panel.dataset.slot)));
      const center=panels.find(panel=>panel.dataset.slot==='0');
      const first=start(center);
      const sides=panels.filter(panel=>Math.abs(Number(panel.dataset.slot))<=visible&&panel!==center);
      const neighbors=sides.map(start);
      // A slow edge must not hold back the centre or discard a late response.
      await Promise.race([first,new Promise(resolve=>setTimeout(resolve,2400))]);
      if(destroyed)return;
      root.classList.remove('is-settling');
      await Promise.all([first,...neighbors]);
      if(destroyed)return;
      await Promise.all(panels.filter(panel=>Math.abs(Number(panel.dataset.slot))>visible).map(start));
      if(destroyed)return;
      root.dataset.carousel='ready';
      revealed=true;
      schedule();
    }

    async function advance(){
      if(destroyed||advancing||document.hidden||reduced.matches)return;
      advancing=true;
      const moved=panels.find(p=>p.dataset.slot==='-3');
      for(const panel of panels){
        const slot=Number(panel.dataset.slot);
        panel.dataset.slot=slot===-3?3:slot-1;
      }
      onAdvance();
      // +3 is invisible. Never move this slot on-screen while its new image is pending.
      const start=performance.now();
      const ok=await load(moved,slotAt(3));
      if(destroyed)return;
      if(!ok){
        const center=root.querySelector('[data-slot="0"] img');
        moved.firstElementChild.replaceChildren(center.cloneNode());
      }
      advancing=false;
      schedule(Math.max(1250,advanceDelay-(performance.now()-start)));
    }

    function schedule(delay) {
      clearTimeout(timer);
      if (destroyed || advancing || !revealed) return;
      if (playlistLength() < 2 || reduced.matches || document.hidden || !root.isConnected) return;
      timer = setTimeout(function () {
        if (destroyed || advancing || !revealed) return;
        advance();
      }, typeof delay==='number'?delay:advanceDelay);
    }


    document.addEventListener('visibilitychange',schedule);
    reduced.addEventListener('change',schedule);
    firstFrame();
    return {destroy(){
      destroyed=true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange',schedule);
      reduced.removeEventListener('change',schedule);
    }};
}

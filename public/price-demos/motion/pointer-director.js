/** Fine-pointer motion shares the native scroll timeline. It sleeps at rest. */
export function directPointer(root, engine) {
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const signal = engine.signal, surfaces = new Map();
  const pressTargets='.motion-primary,.reference-scrub-bottom>a,.reference-tunnel-footer a,.reference-liquid-footer a,.reference-panorama-footer a';
  const pulses=new Map();
  let frame = 0, current, drag, lastX = 0, lastTime = 0, skew = 0, targetSkew = 0;
  const suppressed = new WeakMap();
  const badge = document.createElement('div');
  badge.className = 'motion-pointer'; badge.setAttribute('aria-hidden', 'true');
  document.body.append(badge);
  const enabled = () => fine.matches && !reduced.matches && !document.hidden;
  const limit = (n, a, b) => Math.max(a, Math.min(b, n));
  root.querySelectorAll('.motion-hero-title').forEach(title=>title.setAttribute('aria-label',[...title.children].map(line=>line.textContent).join(' ')));
  const entries = root.querySelectorAll('.motion-stage,.motion-rail-card,.stack-surface,.motion-primary');
  for (const element of entries) {
    const state = {element, x:0,y:0,tx:0,ty:0,rect:null,letters:[]};
    if (element.classList.contains('motion-stage')) {
      element.querySelectorAll('.motion-hero-title>span').forEach(line => {
        line.setAttribute('aria-hidden','true');
        if (!line.querySelector('.motion-letter')) {
          const fragment = document.createDocumentFragment();
          for (const character of line.textContent) {
            const letter=document.createElement('i');letter.className='motion-letter';
            letter.textContent=character===' '?'\u00a0':character;fragment.append(letter);
          }
          line.replaceChildren(fragment);
        }
      });
      state.letters=[...element.querySelectorAll('.motion-letter')];
    }
    surfaces.set(element,state);
  }
  let pointerX=-200,pointerY=-200,badgeX=-200,badgeY=-200,badgeTarget=false;
  function feedback(event){
    if(reduced.matches||document.hidden||event.repeat)return;
    if(event.type==='keydown'&&!['Enter',' '].includes(event.key))return;
    if(event.type==='pointerdown'&&event.button!==0)return;
    const control=event.target instanceof Element?event.target.closest(pressTargets):null;
    if(!control||!root.contains(control)||control.matches(':disabled,[aria-disabled=true]'))return;
    const old=pulses.get(control);old?.animation.cancel();old?.dot.remove();
    const box=control.getBoundingClientRect(),size=Math.hypot(box.width,box.height)*1.7,key=event.type==='keydown';
    const dot=document.createElement('span');dot.className='motion-control-pulse';dot.setAttribute('aria-hidden','true');
    Object.assign(dot.style,{width:`${size}px`,height:`${size}px`,left:`${(key?box.width/2:event.clientX-box.left)-size/2}px`,top:`${(key?box.height/2:event.clientY-box.top)-size/2}px`});
    control.append(dot);
    const animation=dot.animate([{transform:'scale(.1)',opacity:.27},{transform:'scale(1)',opacity:0}],{duration:430,easing:'cubic-bezier(.18,.8,.26,1)'});
    pulses.set(control,{dot,animation});
    const finish=()=>{dot.remove();if(pulses.get(control)?.dot===dot)pulses.delete(control)};
    animation.finished.then(finish,finish);
  }
  root.addEventListener('pointerdown',feedback,{passive:true,signal});
  root.addEventListener('keydown',feedback,{signal});
  function schedule(){if(!frame&&enabled())frame=requestAnimationFrame(draw);}
  function reset(){
    current=null;badgeTarget=false;badge.classList.remove('is-active');
    for(const s of surfaces.values()){s.tx=0;s.ty=0;s.rect=null;s.element.classList.remove('pointer-engaged');}
    targetSkew=0;schedule();
  }
  function draw(){
    frame=0;if(!enabled())return;
    let moving=false;
    // Layout reads precede all style writes. Geometry is invalidated by scroll.
    const reads=[];
    for(const s of surfaces.values()){
      if(Math.abs(s.tx-s.x)+Math.abs(s.ty-s.y)<.0005&&s!==current)continue;
      if(!s.rect)s.rect=s.element.getBoundingClientRect();
      reads.push(s);
    }
    for(const s of reads){
      s.x+=(s.tx-s.x)*.2;s.y+=(s.ty-s.y)*.2;
      if(Math.abs(s.tx-s.x)+Math.abs(s.ty-s.y)>.001)moving=true;
      s.element.style.setProperty('--pointer-x',s.x.toFixed(4));
      s.element.style.setProperty('--pointer-y',s.y.toFixed(4));
      s.letters.forEach((letter,i)=>{
        const wave=Math.sin(i*.67+s.x*2.4);
        letter.style.transform=`translate3d(${(s.x*wave*5).toFixed(2)}px,${(s.y*wave*9).toFixed(2)}px,0) rotate(${(wave*s.x*1.6).toFixed(2)}deg)`;
      });
    }
    badgeX+=(pointerX-badgeX)*.24;badgeY+=(pointerY-badgeY)*.24;
    badge.style.transform=`translate3d(${badgeX.toFixed(2)}px,${badgeY.toFixed(2)}px,0)`;
    if(badgeTarget&&(Math.abs(pointerX-badgeX)+Math.abs(pointerY-badgeY)>.1))moving=true;
    skew+=(targetSkew-skew)*.18;targetSkew*=.84;
    if(Math.abs(skew)>.005){moving=true;root.style.setProperty('--rail-skew',`${skew.toFixed(3)}deg`);}
    else root.style.setProperty('--rail-skew','0deg');
    if(moving)schedule();
  }
  root.addEventListener('pointermove',e=>{
    if(!enabled()||e.pointerType==='touch')return;
    pointerX=e.clientX;pointerY=e.clientY;
    const element=e.target.closest('.motion-primary,.motion-rail-card,.stack-surface,.motion-stage');
    const next=surfaces.get(element);
    if(current!==next){if(current){current.tx=0;current.ty=0;current.element.classList.remove('pointer-engaged');}current=next;}
    if(next){
      const r=next.rect||next.element.getBoundingClientRect();next.rect=r;
      next.tx=limit((e.clientX-r.left)/r.width*2-1,-1,1);
      next.ty=limit((e.clientY-r.top)/r.height*2-1,-1,1);
      next.element.classList.add('pointer-engaged');
    }
    badgeTarget=!!e.target.closest('.motion-rail-card,.stack-image');
    badge.textContent=drag?.active?'DRAG':'EXPLORE ↗';badge.classList.toggle('is-active',badgeTarget||!!drag?.active);
    if(drag){
      const dx=drag.x-e.clientX,dy=e.clientY-drag.y;
      if(!drag.active&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.2){drag.active=true;drag.rail.setPointerCapture?.(e.pointerId);}
      if(drag.active){
        const now=performance.now();targetSkew=limit((e.clientX-lastX)/Math.max(8,now-lastTime)*-1.2,-2.5,2.5);
        lastX=e.clientX;lastTime=now;
        scrollTo({top:limit(drag.start+dx/drag.distance*drag.travel,drag.top,drag.top+drag.travel),behavior:'instant'});
        e.preventDefault();
      }
    }
    schedule();
  },{signal,passive:false});
  root.addEventListener('pointerdown',e=>{
    if(!enabled()||e.pointerType!=='mouse'||e.button!==0||innerWidth<700)return;
    const rail=e.target.closest('[data-horizontal-rail]');if(!rail)return;
    const section=rail.closest('[data-horizontal]'),stage=section.querySelector('[data-pin-stage]');
    const distance=rail.scrollWidth-section.clientWidth;if(distance<1)return;
    drag={rail,x:e.clientX,y:e.clientY,start:scrollY,top:scrollY+section.getBoundingClientRect().top-(parseFloat(getComputedStyle(stage).top)||0),travel:section.offsetHeight-stage.offsetHeight,distance,active:false};
    suppressed.delete(rail);lastX=e.clientX;lastTime=performance.now();
  },{signal});
  const up=()=>{if(drag?.active){suppressed.set(drag.rail,performance.now());badge.textContent='EXPLORE ↗';}drag=null;targetSkew=0;schedule();};
  addEventListener('pointerup',up,{signal});addEventListener('pointercancel',up,{signal});
  root.addEventListener('click',e=>{const rail=e.target.closest('[data-horizontal-rail]');if(rail&&suppressed.has(rail)){const when=suppressed.get(rail);suppressed.delete(rail);if(e.detail>0&&performance.now()-when<400){e.preventDefault();e.stopPropagation();}}},{capture:true,signal});
  root.addEventListener('dragstart',e=>{if(enabled()&&e.target.closest('[data-horizontal-rail]'))e.preventDefault();},{signal});
  root.addEventListener('pointerleave',reset,{signal});
  addEventListener('scroll',()=>{for(const s of surfaces.values())s.rect=null;},{passive:true,signal});
  addEventListener('resize',()=>{for(const s of surfaces.values())s.rect=null;reset();},{passive:true,signal});
  const preference=()=>{reset();if(!enabled()){cancelAnimationFrame(frame);frame=0;for(const s of surfaces.values()){s.x=s.y=0;s.element.style.setProperty('--pointer-x','0');s.element.style.setProperty('--pointer-y','0');s.letters.forEach(l=>l.style.transform='none');}}};
  fine.addEventListener('change',preference,{signal});reduced.addEventListener('change',preference,{signal});
  document.addEventListener('visibilitychange',preference,{signal});
  engine.onDispose(()=>{cancelAnimationFrame(frame);badge.remove();root.style.removeProperty('--rail-skew');pulses.forEach(({animation,dot})=>{animation.cancel();dot.remove()});pulses.clear();});
}

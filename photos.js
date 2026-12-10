(()=>{const dialog=document.getElementById('booking');document.querySelectorAll('[data-consult]').forEach(x=>x.onclick=()=>dialog.showModal());document.getElementById('close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});document.getElementById('booking-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target),body='Здравствуйте, Елена Геннадьевна!\nХочу записаться на консультацию по банкротству.\n\nИмя: '+f.get('name')+'\nТелефон: '+f.get('phone')+'\nКомментарий: '+f.get('message');location.href='mailto:elena_pushkova@mail.ru?subject='+encodeURIComponent('Запись на консультацию')+'&body='+encodeURIComponent(body);document.getElementById('mail-hint').hidden=false})})();
(() => {
  const canvas = document.querySelector('#viewer');
  const ctx = canvas.getContext('2d');
  const panel = canvas.closest('figure');
  const poster = document.querySelector('#poster');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const limit = 61;
  const frames = new Map();
  const layer = document.createElement('canvas');
  layer.width = 576;
  layer.height = 604;
  const blend = layer.getContext('2d');
  let available = 0, requested = 0;
  let position = 0, target = 0, velocity = 0;
  let drag = null, raf = 0, previousTime = 0;
  const clamp = x => Math.max(-limit, Math.min(limit, x));

  function renderHead() {
    blend.clearRect(0, 0, 576, 604);
    blend.globalCompositeOperation = 'lighter';
    const lower = Math.floor(position);
    const fraction = position - lower;
    for (const [index, alpha] of [[lower, 1-fraction], [lower+1, fraction]]) {
      if (!alpha) continue;
      const mirror = index <= -5;
      let key = mirror ? -index : index;
      while (!frames.has(key) && key) key -= Math.sign(key);
      blend.save();
      blend.globalAlpha = alpha;
      if (mirror) {
        blend.translate(576, 0);
        blend.scale(-1, 1);
      }
      blend.drawImage(frames.get(key), 0, 0);
      blend.restore();
    }
  }

  function paint() {
    if (!frames.has(0)) return;
    renderHead();
    const size = Math.min(canvas.width * 1.16, canvas.height * .99);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate((canvas.width-size)/2, canvas.height-size);
    ctx.scale(size/768, size/768);
    // Keep the jacket fixed and extend its slope beyond the original square crop.
    ctx.save();
    ctx.beginPath();
    ctx.rect(-384, 573, 1536, 196);
    ctx.clip();
    ctx.drawImage(poster, 0, 0, 768, 768);
    ctx.save();
    ctx.transform(1,-.38,0,1,0,0);
    ctx.drawImage(poster,0,0,2,768,-384,0,385,768);
    ctx.restore();
    ctx.transform(1,.38,0,1,0,-.38*768);
    ctx.drawImage(poster,766,0,2,768,767,0,385,768);
    ctx.restore();
    ctx.drawImage(layer, 96, 0);
    ctx.restore();
  }

  function resize() {
    const scale = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * scale);
    canvas.height = Math.round(canvas.clientHeight * scale);
    paint();
  }

  function tick(time) {
    raf = 0;
    const dt = previousTime ? Math.min(.04,(time-previousTime)/1000) : 1/60;
    previousTime = time;
    // Critically damped tracking retains velocity through direction changes.
    const delta = position-target;
    const rate = 22;
    const decay = Math.exp(-rate*dt);
    const slope = velocity + rate*delta;
    const next = target+(delta+slope*dt)*decay;
    const maxStep = 155*dt;
    position = clamp(position + Math.max(-maxStep, Math.min(maxStep, next-position)));
    velocity = Math.max(-155, Math.min(155, (velocity-rate*slope*dt)*decay));
    if (Math.abs(position-target)<.015 && Math.abs(velocity)<.25) {
      position=target;
      velocity=previousTime=0;
    } else {
      raf=requestAnimationFrame(tick);
    }
    paint();
  }

  function aim(value) {
    requested = clamp(value);
    target = Math.max(-available, Math.min(available,requested));
    if (reduced.matches) {
      cancelAnimationFrame(raf);
      raf=velocity=previousTime=0;
      position=target;
      paint();
    } else if (!raf) raf=requestAnimationFrame(tick);
  }
  function center() { aim(0); }
  function follow(e) {
    if (document.querySelector('dialog[open]')) return;
    const rect=panel.getBoundingClientRect();
    if (rect.bottom<0 || rect.top>innerHeight || !rect.width) return;
    if (drag) {
      aim(drag.origin+(e.clientX-drag.x)*2*limit/rect.width);
      return;
    }
    if (e.pointerType==='touch' || reduced.matches) return;
    const middle=rect.left+rect.width/2;
    const distance=e.clientX-middle;
    const extent=distance<0 ? middle : rect.width/2;
    aim(distance*limit/Math.max(1,extent));
  }

  async function load(index) {
    const image=new Image();
    image.src='./turn/'+index+'.webp';
    await image.decode();
    frames.set(index,image);
  }
  async function start() {
    await Promise.all([poster.decode(), load(0)]);
    canvas.hidden=false;
    poster.hidden=true;
    resize();
    new ResizeObserver(resize).observe(panel);
    const queue=[-1,-2,-3,-4,...Array.from({length:limit},(_,i)=>i+1)];
    async function worker(){
      while(queue.length){
        const index=queue.shift();
        try { await load(index); }
        catch {
          try { await load(index); }
          catch { frames.set(index,frames.get(index-Math.sign(index)) || frames.get(0)); }
        }
        const before = available;
        while (frames.has(available+1) && (available>=4 || frames.has(-available-1))) available++;
        if (available>before && requested!==target) aim(requested);
      }
    }
    window.addEventListener('pointermove',follow,{passive:true});
    canvas.onpointerdown=e=>{
      drag={origin:position,x:e.clientX};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onlostpointercapture=()=>{drag=null};
    canvas.ondblclick=center;
    canvas.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
      e.preventDefault();
      aim(e.key==='Home'?0:target+(e.key==='ArrowRight'?8:-8));
    };
    document.documentElement.addEventListener('pointerleave',e=>{if(!drag && e.pointerType==='mouse')center()});
    window.addEventListener('blur',center);
    window.addEventListener('portrait-answer',center);
    reduced.addEventListener('change',center);
    await Promise.all(Array.from({length:6},worker));
  }
  start().catch(()=>{poster.hidden=false;canvas.hidden=true});
})();

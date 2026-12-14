// The wave is decorative. It carries no measurements or project data.
(() => {
  const dialog = document.querySelector('#preview');
  if (dialog.showModal) {
    document.querySelectorAll('.project-image').forEach(frame => {
      const original = frame.querySelector('img');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = '⤢';
      button.setAttribute('aria-label','Enlarge ' + original.alt);
      button.onclick = () => {
        const image = dialog.querySelector('img');
        image.alt = original.alt;
        image.src = original.src;
        dialog.showModal();
      };
      frame.append(button);
    });
    dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
  }
  const canvas = document.querySelector('#wave');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const collection = document.querySelector('.profile-zone-collection');
  const contact = document.querySelector('.profile-zone-contact');
  let w, h, time = 0, last = 0, frame, x = 0, y = 0, tx = 0, ty = 0;
  function resize() {
    w = innerWidth;
    h = innerHeight;
    const scale = Math.min(devicePixelRatio, 1.6);
    canvas.width = w*scale;
    canvas.height = h*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    schedule();
  }
  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    const still = reduced.matches;
    if (!still && now-last < 31) return schedule();
    if (!still) time += Math.min(50,now-last)*.00054;
    last = now;
    const mobile = w < 761;
    const depth = Math.min(1,Math.max(0,1-collection.getBoundingClientRect().top/h,scrollY/h*.65));
    const end = Math.max(0,Math.min(1,1-contact.getBoundingClientRect().top/h));
    const dim = depth*(1-end);
    canvas.style.opacity = 1-.88*dim-.70*end;
    x += (tx-x)*.085;
    y += (ty-y)*.085;
    const t = still ? 0 : time + Math.min(scrollY/h,22)*.7;
    const lines = mobile ? 56 : 90;
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createLinearGradient(0,0,w,h*.25);
    glow.addColorStop(0,'#1b345b');
    glow.addColorStop(.48,'#3649de');
    glow.addColorStop(.73,'#308de8');
    glow.addColorStop(.89,'#4fe6cd');
    glow.addColorStop(1,'#226e94');
    ctx.strokeStyle = glow;
    ctx.lineWidth = mobile ? .8 : 1;
    for (let i = 0; i < lines; i++) {
      const a = i/lines;
      ctx.globalAlpha = .14+.54*Math.pow(Math.sin(a*3.14),2);
      ctx.beginPath();
      for (let j=0; j<=180; j++) {
        const u = j/180;
        const phase = a*4.3 + t*.68;
        const v = u + .037*Math.sin(phase+u*9) + x*.036;
        const peak = Math.exp(-Math.pow((v-.81-.038*Math.sin(t))/.175,2));
        const lift = peak*(.44+.23*Math.sin(phase+u*5)+y*.09);
        const fold = .105*Math.sin(8*v+phase+t*.4)+.044*Math.cos(19*v-3*a+t);
        const py = mobile ? .875 + (fold-lift)*.46 + a*.085 : .84 + fold-lift + .14*(a-.5);
        ctx.lineTo(w*(u*1.08-.04), h*(py + .16*dim));
      }
      ctx.stroke();
    }
    if (!still && dim<.999) schedule();
  }
  addEventListener('pointermove', e => {
    if (reduced.matches || e.pointerType !== 'mouse') return;
    tx = e.clientX/w-.5;
    ty = e.clientY/h-.5;
  },{passive:true});
  addEventListener('resize',resize);
  addEventListener('scroll',schedule,{passive:true});
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',schedule);
  resize();
})();

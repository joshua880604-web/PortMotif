(() => {
  const root = document.querySelector('.pm-hero');
  if (!root) return;
  const stage = root.querySelector('.pm-stage');
  const slides = [...stage.children];
  const choices = [...root.querySelectorAll('[data-to]')];
  const toggle = root.querySelector('.pm-pause');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches, hover = false, visible = true, index = 0, timeout, start;
  let preload, request=0;
  function poster(i) {
    const slide=slides[i];
    const template=slide.querySelector('template[data-poster]');
    if (template) template.replaceWith(template.content);
    return slide.querySelector('picture img');
  }
  function schedule() {
    clearTimeout(preload);
    if (visible && !document.hidden && !paused && !hover && !navigator.connection?.saveData) {
      preload=setTimeout(()=>poster((index+1)%slides.length), 4200);
    }
    clearTimeout(timeout);
    toggle.toggleAttribute('data-stopped', paused);
    toggle.setAttribute('aria-label', paused ? 'Lancer le diaporama' : 'Suspendre le diaporama');
    if (!paused && !hover && visible && !document.hidden)
      timeout = setTimeout(() => go(index + 1, false), 8000);
  }
  async function go(n, manual = true) {
    const ticket=++request;
    clearTimeout(timeout);
    clearTimeout(preload);
    const target=(n+slides.length)%slides.length;
    const image=poster(target);
    if (image && !image.complete) {
      try { await image.decode(); } catch {
        if (ticket===request) schedule();
        return;
      }
    }
    if (ticket!==request) return;
    if (image && !image.naturalWidth) { schedule(); return; }
    index=target;
    slides.forEach((slide, i) => {
      const active = index === i;
      slide.toggleAttribute('data-active', active);
      slide.inert = !active;
      slide.setAttribute('aria-hidden', String(!active));
      choices[i].setAttribute('aria-pressed', String(active));
    });
    root.querySelector('.pm-count b').textContent = String(index + 1).padStart(2, '0');
    if (manual) {
      paused = true;
      root.querySelector('.pm-notice').textContent = slides[index].getAttribute('aria-label');
    }
    schedule();
  }
  root.querySelector('.pm-bar').hidden = false;
  choices.forEach((button, i) => button.addEventListener('click', () => go(i)));
  root.querySelectorAll('[data-move]').forEach(button =>
    button.addEventListener('click', () => go(index + Number(button.dataset.move))));
  toggle.addEventListener('click', () => { paused = !paused; hover = false; schedule(); });
  root.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    go(index + (e.key === 'ArrowRight' ? 1 : -1));
    if (!e.target.hasAttribute('data-move') && e.target !== toggle) choices[index].focus({preventScroll:true});
  });
  root.addEventListener('focusin', e => {
    if (e.target !== toggle) {paused = true; schedule();}
  });
  stage.addEventListener('pointerenter', e => { if(e.pointerType==='mouse'){hover = true; schedule();}});
  stage.addEventListener('pointerleave', () => {hover = false; schedule();});
  stage.addEventListener('touchstart', e => {start=e.touches.length === 1 ? e.touches[0] : null; clearTimeout(timeout);}, {passive:true});
  stage.addEventListener('touchend', e => {
    if (!start) return schedule();
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.35) go(index + (dx<0?1:-1));
    else schedule();
  }, {passive:true});
  stage.addEventListener('touchcancel', () => {start=null;schedule();});
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change', () => {if (motion.matches) {paused=true; schedule();}});
  if ('IntersectionObserver' in window)
    new IntersectionObserver(([entry]) => {visible=entry.isIntersecting;schedule();}).observe(root);
  if (new URLSearchParams(location.search).get('slide') === 'production') {
    go(slides.findIndex(slide => slide.classList.contains('pm-assembly')));
  } else schedule();
})();

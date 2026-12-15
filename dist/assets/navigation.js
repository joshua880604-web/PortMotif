const header = document.querySelector(".site-header");
const mobileMenu = document.querySelector(".compact-nav");
if (mobileMenu) {
  function dismissOutside(event) {
    if (mobileMenu.open && !mobileMenu.contains(event.target)) mobileMenu.open = false;
  }
  document.addEventListener("click", dismissOutside);
  document.addEventListener("focusin", dismissOutside);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && mobileMenu.open) {
      mobileMenu.open = false;
      mobileMenu.querySelector("summary").focus();
    }
  });
}
if (header && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
  let previous = scrollY;
  addEventListener("scroll", () => {
    const current = Math.max(0, scrollY);
    if (Math.abs(current - previous) < 9 && current > 72) return;
    header.classList.toggle("is-away", current > 140 && current > previous);
    previous = current;
  }, {passive:true});
}

// Keep a single, explicitly saved merchandise list per browsing session.
(() => {
  const key = "pf:quote-list:v1";
  const link = document.querySelector('.header-quote');
  const here = document.querySelector('#quote-form');
  const label = link && link.textContent;
  const original = link && link.getAttribute("href");
  const valid = x => x && typeof x.sku === 'string' && /^(?:(?:CB|CH|PC|TA)-00[1-6]|(?:WC|SP|CC|PS)-00[1-4])$/.test(x.sku)
    && typeof x.variant === 'string' && x.variant.length <= 180
    && typeof x.pack === 'string' && x.pack.length <= 160
    && typeof x.qty === 'string' && (x.qty === '' || (/^[1-9]\d{0,8}$/).test(x.qty));
  function read() {
    try {
      const data = JSON.parse(sessionStorage.getItem(key));
      if (data && Array.isArray(data.items) && data.items.length && data.items.length <= 120
        && data.items.every(valid) && typeof data.notes === 'string'
        && typeof data.terms === 'boolean') return data;
    } catch { /* Restricted storage never blocks a quote. */ }
    return {items:[],notes:"",terms:false};
  }
  function update() {
    if (!link) return;
    const n=read().items.length;
    link.textContent = n ? "Saved (" + n + ")" : label;
    if (n) link.setAttribute('aria-label','Review saved quote, ' + n + (n===1?' line':' lines'));
    else link.removeAttribute('aria-label');
    link.href = here ? '#saved-list' : n ? '/request-a-quote/#saved-list' : original;
  }
  function write(data) {
    try {
      if (data) {
        if (data.items.length>120 || !data.items.every(valid)) return false;
        sessionStorage.setItem(key, JSON.stringify(data));
      } else sessionStorage.removeItem(key);
    } catch { return false; }
    update();
    return true;
  }
  window.pfList={read,write};
  update();
  window.addEventListener('pageshow',update);
  const button=document.querySelector('[data-save-models]');
  if(!button)return;
  const message=document.querySelector('[data-saved-message]');
  const catalog=document.querySelector('[data-product-catalog]');
  button.hidden=false;
  function reset(){ message.textContent=''; }
  catalog.addEventListener('change',reset);
  window.addEventListener('pageshow',e=>{if(e.persisted)reset();});
  catalog.querySelector('[data-clear]').addEventListener('click',reset);
  button.addEventListener('click',()=>{
    const data=read();
    const skus=new Set(Array.from(catalog.querySelectorAll('.model-pick input:checked'),input=>input.value));
    if(!skus.size)return;
    let added=0;
    for(const sku of skus){
      if(!data.items.some(row=>row.sku===sku)){
        data.items.push({sku,qty:'',variant:'',pack:''});
        added++;
      }
    }
    if(!write(data)){
      message.textContent='Could not save. Use Quote selected to continue.';
      return;
    }
    const review=document.createElement('a');
    review.href='/request-a-quote/#saved-list';
    review.textContent='Review saved quote ('+data.items.length+')';
    message.textContent=added ? added+' added in this tab. ' : 'Already saved. ';
    message.append(review);
  });
})();

const chargerMenu = document.querySelector('.charger-menu');
if (chargerMenu) {
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && chargerMenu.open) {
      chargerMenu.open = false;
      chargerMenu.querySelector('summary').focus();
    }
  });
  for (const event of ['click', 'focusin']) {
    document.addEventListener(event, e => {
      if (!chargerMenu.contains(e.target)) chargerMenu.open = false;
    });
  }
}

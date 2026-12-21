const header = document.querySelector(".site-header");
const mobileMenu = document.querySelector(".compact-nav");
if (mobileMenu) {
  function dismissOutside(event) {
    if (mobileMenu.open && !mobileMenu.contains(event.target)) mobileMenu.open = false;
  }
  mobileMenu.addEventListener("click", event => {
    if (event.target.closest("a")) mobileMenu.open = false;
  });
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
  const valid = x => x && typeof x.sku === 'string' && /^(?:CUSTOM|(?:CB|CH|PC|TA)-00[1-6]|(?:WC|SP|CC|PS)-00[1-4])$/.test(x.sku)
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
    link.textContent = n ? "Sélection (" + n + ")" : label;
    if (n) link.setAttribute('aria-label','Demande enregistrée, ' + n + (n===1?' ligne':' lignes'));
    else link.removeAttribute('aria-label');
    link.href = here ? (n ? '#saved-list' : '#inquiry-type') : n ? '/fr/demande-de-devis/#saved-list' : original;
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
})();

for (const chargerMenu of document.querySelectorAll('.wide-nav details')) {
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

for(const menu of document.querySelectorAll('.loc')){
 const close=e=>{if(!menu.contains(e.target))menu.open=false};
 document.addEventListener('click',close);document.addEventListener('focusin',close);
 menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}});
 menu.addEventListener('toggle',()=>{if(menu.open && document.querySelector('#quote-form'))for(const link of menu.querySelectorAll('a')){
  const params=new URLSearchParams(location.search);
  for(const name of ['sku','units','days'])if(params.has(name)){let u=new URL(link.href);u.searchParams.set(name,params.get(name));link.href=u.href}
  if(['#saved-list','#engineering-rfq','#quick-inquiry'].includes(location.hash))link.hash=location.hash;
 }});
}
// Keep project values out of HTTP requests, copied links and browser history.
(() => {
  const paths = ['/zh-cn/request-a-quote/', '/it/preventivo/', '/ja/request-a-quote/', '/pl/zapytanie-ofertowe/', '/request-a-quote/', '/de/angebot-anfordern/', '/es/solicitar-cotizacion/', '/fr/demande-de-devis/'];
  const lang = document.documentElement.lang;
  const fail = {
    en:'Tab storage is unavailable. Keep this page open and copy the requirements into a new quote manually.',
    de:'Der Tabspeicher ist nicht verfügbar. Lassen Sie diese Seite geöffnet und kopieren Sie die Angaben manuell in eine neue Anfrage.',
    es:'El almacenamiento de la pestaña no está disponible. Mantenga esta página abierta y copie los datos manualmente en otra solicitud.',
    ja:'保存できません。この画面を開いたまま、新しい依頼に仕様をコピーしてください。',
    it:'Salvataggio non riuscito. Tieni aperta questa pagina e copia i dati nella nuova richiesta.',
    'zh-CN':'无法保存。请保留当前页面，并将规格复制到新询价单。',
    pl:'Pamięć karty niedostępna. Pozostaw tę stronę otwartą i skopiuj wymagania do nowego zapytania.',
    fr:'Stockage indisponible. Gardez cette page ouverte et copiez les informations dans une nouvelle demande.'
  }[lang];
  const key = 'pm:transfer';
  const previousKey = 'pm:previous-rfq';
  const draftKey = 'pm:working-rfq';
  const read = name => {
    try {return JSON.parse(sessionStorage.getItem(name));} catch {return null;}
  };
  function write(name, value) {
    try {
      if (value) sessionStorage.setItem(name, JSON.stringify(value));
      else sessionStorage.removeItem(name);
      return true;
    } catch {return false;}
  }
  function send(path, values) {
    const marker = '#brief-' + crypto.getRandomValues(new Uint32Array(2)).join('-');
    if (!write(key,{path,marker,values:[...values]})) return alert(fail);
    location.assign(path + marker);
  }
  // Keep browser history restoration from reviving cleared inputs.
  for (const form of document.querySelectorAll('form[data-rfq-source],#quick-form,#quote-form')) {
    form.autocomplete='off';
  }
  const clearedAt = () => {try{return sessionStorage.getItem('pm:reset') || '0';}catch{return '0';}};
  const thisVisit = history.state?.pmVisit || clearedAt();
  history.replaceState({...history.state,pmVisit:thisVisit},'');
  window.addEventListener('pageshow',()=>{
    if (clearedAt() !== thisVisit) {
      history.replaceState({pmVisit:clearedAt()},'',location.pathname);
      location.reload();
    }
  });
  if (paths.includes(location.pathname)) {
    const incoming = read(key);
    const take = incoming && incoming.path === location.pathname && incoming.marker === location.hash;
    const params = new URLSearchParams(take ? incoming.values : location.search);
    const saved = read(draftKey);
    let restore = !take && !['sku','project','pick','example','freight','proyecto','brief','source','terms'].some(k=>params.has(k))
      && location.hash !== '#saved-list' && saved && Array.isArray(saved.items) ? saved : null;
    // Keep one recoverable draft when a buyer opens a different product.
    if (saved && !restore && (saved.items?.some(x=>x.qty||x.variant||x.pack) || saved.notes || saved.quick?.interest)) {
      write(previousKey,saved);
    }
    // Only accept engineering inputs from the one-use, same-tab transfer.
    if (take && params.get('source') === 'engineering') {
      const get = name => params.get(name) || '';
      const sku = ['CH-005','CH-006'].includes(get('model')) ? get('model') : 'CUSTOM';
      restore = {
        items:[{sku, variant:get('config'), qty:get('units'), pack:''}],
        market:'', notes:get('checks'), terms:false, review:false, nda:false, step:0,
        open:!!(get('application') || get('revision') || get('certs')),
        quickMode:false, quick:{interest:'',estimate:'',note:''},
        project:{application:get('application'),revision:get('revision'),certs:get('certs'),
          stage:0,target:'',annual:'',budget:''}
      };
      write(draftKey,restore);
    }
    window.pmBrief = {params,restore,take,previous:read(previousKey),
      recover:record=>write(draftKey,record)&&write(previousKey,null),
      save:record=>write(draftKey,record),
      clear:()=>{write(previousKey,null);write(key,null);write(draftKey,null);},
      available:write('pm:check',null)
    };
    if (take) {
      write(key,null);
      history.replaceState(history.state,'',location.pathname+'#engineering-rfq');
    } else if (restore && !location.hash) {
      history.replaceState(history.state,'',location.pathname+(restore.quickMode?'#quick-inquiry':'#engineering-rfq'));
    }
    return;
  }
  const product = document.querySelector('#order-options input[type=hidden][name=sku]')?.form;
  if (product) {
    document.addEventListener('click',e=>{
      const link = e.target.closest('.pf-actions a, .header-quote');
      if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const url = new URL(link.href);
      if (url.searchParams.get('sku') !== product.elements.sku.value) return;
      e.preventDefault();
      product.requestSubmit();
    });
  }
  window.pmTransfer = send;
  document.addEventListener('submit', e=>{
    const f=e.target;
    if (e.defaultPrevented || !f.hasAttribute('data-rfq-source')) return;
    e.preventDefault();
    const path = new URL(f.action).pathname;
    if (!paths.includes(path)) return;
    const values = new FormData(f,e.submitter);
    if (product && product !== f && values.getAll('sku').length===2) {
      if (!product.reportValidity()) return;
      const options = new FormData(product);
      const sku = options.get('sku');
      if (values.getAll('sku').includes(sku)) {
        values.set('paired',sku);
        for (const [name,value] of options) {
          if (name!=='sku' && value) values.set(name==='variant'?'buyerSpec':name,value);
        }
      }
    }
    send(path,values);
  });
})();

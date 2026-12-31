(() => {
  const byId = id => document.getElementById(id);
  const form = byId('quote-form');
  const quick = byId('quick-form');
  const {params, restore, save, clear, available} = window.pmBrief;
  const t = JSON.parse(byId('rfq-labels').textContent);
  const lang = document.documentElement.lang;
  const en = lang === 'en';
  const f = form.elements;
  const lines = byId(en ? 'quote-lines' : 'dlines');
  const toggle = byId('request-records');
  const files = byId('rfq-files');
  const mode = byId('inquiry-type');
  const quickMode = () => !byId('quick-inquiry').hidden;
  const create = (tag,cls,label) => {
    const e=document.createElement(tag);
    if (cls) e.className=cls;
    if (label) e.textContent=label;
    return e;
  };
  function button(text,cls,action) {
    const b=create('button',cls,text);
    b.type='button';
    b.addEventListener('click',action);
    return b;
  }
  const projectKeys = ['application','revision','stage','target','annual','budget','certs',...(en && form.querySelector('.co-quote') ? ['cableUse','cableDevices','cableMark','cableQuote'] : [])];
  const field = k => f.namedItem(k);
  const cableKeys = projectKeys.filter(k=>k.startsWith('cable'));
  const cableBox = form.querySelector('.co-quote');
  const cableRows = () => items().some(x=>x.sku.startsWith('CB-') || (x.sku==='CUSTOM' && /cable/i.test(x.variant)));
  if (cableBox && window.pmBrief.take && !restore) {
    for (const k of ['cableUse','cableDevices','cableMark','application','budget','target']) {
      if (params.has(k)) field(k).value=params.get(k).slice(0,140);
    }
    if(params.get('project')==='branded-cables' && !field('cableMark').value) field('cableMark').value=({shell:'Connector or reel',band:'Cable band',pack:'Packaging only'})[params.get('branding')]||'';
  }
  function items() {
    return [...lines.children].map(row=>{
      const get = sel => row.querySelector(sel).value;
      return {sku:get('select'),qty:get('[name=quantity],[name=qty]'),
        variant:get('[name=variant],[name=spec]'),pack:get('[name=casepack]'),...(en ? {program:row.querySelector('[name=orderMode]')?.value || ''} : {})};
    });
  }

  // Keep the same field meanings in each locale, including the selected project stage.
  window.pmProjectText = () => [
    ...projectKeys.filter(k=>(!cableKeys.includes(k)||cableRows()) && field(k).value.trim()).map(k=>t[k]+': '+field(k).value.trim()),
    ...(f.written.checked?[t.written]:[])
  ];
  const market = field(en?'market':'country');
  const brief = quick.elements;
  const region = create('div',en?'pm-memory':'wrap pm-memory');
  const message = create('span','',t.privacy);
  message.setAttribute('role','status');
  const erase = button(t.clear,'pm-erase',()=>{
    if (!confirm(t.confirm)) return;
    clearing = true;
    clear();
    window.pfList.write(null);
    form.reset();
    quick.reset();
    files.value='';
    sessionStorageSafeGeneration();
    history.replaceState({pmVisit:generation()},'',location.pathname+(quickMode()?'#quick-inquiry':'#engineering-rfq'));
    location.reload();
  });
  const memoryActions=create('div','pm-memory-buttons');
  const previous=window.pmBrief.previous;
  if(previous) memoryActions.append(button(t.resume,'pm-erase',()=>{
    if (!confirm(t.replace))return;
    if (!window.pmBrief.recover(previous)) return alert(t.error);
    clearing=true;
    history.replaceState(history.state,'',location.pathname+(previous.quickMode?'#quick-inquiry':'#engineering-rfq'));
    location.reload();
  }));
  memoryActions.append(erase);
  region.append(message,memoryActions);
  mode.after(region);
  const top = create('div','pm-stepper');
  top.setAttribute('role','group');
  top.setAttribute('aria-label',t.steps);
  const summary = create('div','pm-count');
  const count = create('span');
  const quantity = create('span');
  summary.append(count,quantity);
  const panels = [0,1,2].map(i=>{
    const panel=create('div','rfq-panel');
    panel.id='rfq-panel-'+(i+1);
    return panel;
  });
  const [products,project,contact]=panels;
  const actions = [];
  let current=0, clearing=false;
  const review=create('div','pm-final');
  const heading=create('h3','',t.review);
  const list=create('ul');
  review.append(heading,list);
  const technical=create('details','pm-optional');
  technical.append(create('summary','',t.optional), byId('project-details'));
  if (en) {
    const nodes=Array.from(form.children);
    const move=(panel,a,b)=>panel.append(...nodes.slice(nodes.indexOf(a),b?nodes.indexOf(b):undefined));
    move(products,form.querySelector('.rfq-heading'),f.requirements.closest('label'));
    const address=field('company').closest('fieldset');
    move(project,f.requirements.closest('label'),address);
    move(contact,address);
    const saved=byId('saved-list');
    const tools=create('details','pm-optional pm-saved');
    tools.append(create('summary','','Save or restore a product list'),saved);
    products.append(tools);
    if (location.hash==='#saved-list') tools.open=true;
  } else {
    const address=form.querySelector(':scope > .dfields');
    const notes=f.requirements.closest('label');
    const controls=form.querySelector('.dacts');
    const h=form.querySelector(':scope > h3');
    const submit=form.querySelector('button[type=submit]');
    const nodes=Array.from(form.children);
    products.append(byId('saved-list'),byId('dline'),lines,controls,byId('memory'));
    project.append(notes,...nodes.slice(nodes.indexOf(f.written.closest('label')),nodes.indexOf(submit)));
    contact.append(h,address,submit,byId('qresult'));
    const intro=form.querySelector(':scope > h2 + p:not(.pm-mailhint)');
    if (intro) products.prepend(intro);
  }
  if (!en && byId('saved-list')) byId('saved-list').hidden=true;
  if (params.has('paired') && params.get('units')) products.prepend(create('p','pm-pair',t.note));
  project.prepend(technical);
  contact.prepend(review);
  const help = form.querySelector('.pm-mailhint');
  if (help) contact.insertBefore(help,review.nextSibling);
  form.append(top,summary,...panels);
  form.classList.add('pm-wizard');

  function renderCounts() {
    const data=items().filter(x=>x.sku||x.qty||x.variant);
    const total=data.reduce((n,x)=>n+(Number(x.qty)||0),0);
    const visible=cableBox && cableRows();
    if(cableBox) {
      if(cableBox.hidden && visible && !restore)technical.open=true;
      cableBox.hidden=!visible;
      form.querySelector('.co-rfq-note').hidden=!visible;
    }
    count.textContent=t.lines+' · '+data.length;
    quantity.textContent=t.units+' · '+total.toLocaleString(lang);
    if (current!==2) return;
    list.replaceChildren(...data.map(x=>{
      const li=create('li');
      const title=x.sku==='CUSTOM'?t.other:x.sku;
      li.append(create('strong','',title+' × '+Number(x.qty).toLocaleString(lang)));
      if (en && window.pmMOQ && x.sku.startsWith('CB-')) li.append(create('span','',window.pmMOQ.summary(x.sku,x.qty,x.program)));
      if (x.variant) li.append(create('span','',x.variant));
      if (x.pack) li.append(create('span','',t.pack+' · '+x.pack));
      return li;
    }));
    if (toggle.checked) list.append(create('li','',toggle.parentElement.textContent.trim()));
    if (f.nda.checked) list.append(create('li','',f.nda.parentElement.textContent.trim()));
    if (files.files.length) list.append(create('li','',[...files.files].map(file=>file.name).join(', ')));
    if (f.requirements.value.trim()) list.append(create('li','',f.requirements.value));
    for (const detail of window.pmProjectText()) list.append(create('li','',detail));
  }
  function show(index, focus=true) {
    current=index;
    panels.forEach((panel,i)=>{
      panel.hidden=i!==index;
      if (i===index) actions[i].setAttribute('aria-current','step');
      else actions[i].removeAttribute('aria-current');
    });
    renderCounts();
    if (focus) {
      actions[index].focus({preventScroll:true});
      top.scrollIntoView({block:'start'});
      persist();
    }
  }
  function go(index) {
    for (const panel of panels.slice(0,index)) {
      const bad=panel.querySelector(':invalid:is(input,textarea,select)');
      if (bad) { bad.reportValidity();return; }
    }
    show(index);
  }
  [t.products,t.project,t.contact].forEach((label,i)=>{
    const tab=button(label,'pm-step',()=>go(i));
    tab.prepend(create('span','',String(i+1)));
    tab.setAttribute('aria-controls',panels[i].id);
    top.append(tab);
    actions.push(tab);
    const nav=create('div','pm-move');
    if (i>0) nav.append(button('← '+t.back,'text-button',()=>show(i-1)));
    if (i<2) nav.append(button(t.next+' →','button',()=>go(i+1)));
    if (i===2) {
      const submit=contact.querySelector('button[type=submit]');
      submit.before(nav);
      nav.append(submit);
    } else panels[i].append(nav);
  });
  form.addEventListener('invalid',e=>{
    const i=panels.findIndex(panel=>panel.contains(e.target));
    if(i<0 || form.querySelector('input:invalid,select:invalid,textarea:invalid')!==e.target)return;
    if (technical.contains(e.target)) technical.open=true;
    show(i,false);
  },true);
  form.addEventListener('keydown',e=>{
    if (current<2 && e.key==='Enter' && e.target.matches('input:not([type=file])') && !e.isComposing) {
      e.preventDefault();go(current+1);
    }
  });
  byId('edit-lines')?.addEventListener('click',()=>show(0),true);
  form.querySelector('a[href="#project-details"]')?.addEventListener('click',e=>{
    e.preventDefault();technical.open=true;go(1);
  });
  window.addEventListener('hashchange',()=>{
    if (['#paste-products','#saved-list','#engineering-rfq'].includes(location.hash)) show(0,false);
    if (location.hash==='#saved-list') form.querySelector('.pm-saved')?.setAttribute('open','');
    if (location.hash==='#project-details') {technical.open=true;show(1);}
    persist();
  });
  if (restore) {
    market.value=restore.market;
    f.written.checked=restore.terms;
    f.nda.checked=restore.nda;
    toggle.checked=restore.review;
    for (const k of projectKeys) {
      if(k==='stage')field(k).selectedIndex=restore.project[k];
      else field(k).value=restore.project[k]||'';
    }
    for(const k of ['interest','estimate','note'])brief[k].value=restore.quick[k];
    technical.open=restore.open;
    f.nda.dispatchEvent(new Event('change',{bubbles:true}));
  } else if (!en) {
    f.written.checked=window.pfList.read().terms;
  }
  const stamp='pm:reset';
  function generation(){try{return sessionStorage.getItem(stamp);}catch{return null;}}
  function sessionStorageSafeGeneration(){try{sessionStorage.setItem(stamp,String(Date.now()));}catch{}}
  const initial=generation();
  const live = () => generation()===initial && !clearing;
  function persist() {
    if(!live()) return false;
    const state={
      items:items(),market:market.value,notes:f.requirements.value,terms:f.written.checked,
      review:toggle.checked,nda:f.nda.checked,step:current,open:technical.open,
      quickMode:quickMode(),quick:{interest:brief.interest.value,estimate:brief.estimate.value,note:brief.note.value},
      project:Object.fromEntries(projectKeys.map(k=>[k,k==='stage'?field(k).selectedIndex:field(k).value]))
    };
    const ok=save(state);
    message.textContent=ok?t.privacy:t.error;
    return ok;
  }
  if(!available)message.textContent=t.error;
  for (const event of ['input','change']) {
    form.addEventListener(event,()=>{if(current!==2)renderCounts(); persist();});
    quick.addEventListener(event,persist);
  }
  new MutationObserver(()=>{renderCounts();persist();}).observe(lines,{childList:true});
  show(restore?.step || 0,false);
  if(location.hash==='#project-details'){technical.open=true;show(1,false);}
  if(!restore && (params.size || window.pmBrief.take || location.hash==='#saved-list')) {
    if (persist() && location.search) {
      history.replaceState(history.state,'',location.pathname+(location.hash || (quickMode()?'#quick-inquiry':'#engineering-rfq')));
    }
  }
  const langLinks=document.querySelectorAll('.loc a, a.dlang');
  function cleanLinks(){
    for (const a of langLinks) a.href=a.pathname+(quickMode()?'#quick-inquiry':'#engineering-rfq');
  }
  cleanLinks();
  document.querySelector('.loc')?.addEventListener('toggle',cleanLinks);
  for(const a of langLinks) a.addEventListener('click',e=>{
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const personal=[f.contact,f.company,f.email,brief.buyer,brief.business,brief.reply].some(x=>x.value);
    if ((files.files.length || personal) && !confirm(t.leave)) {e.preventDefault();return;}
    if (!persist()) {e.preventDefault();alert(t.error);return;}
    cleanLinks();
  });
})();

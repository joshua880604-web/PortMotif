(() => {
  const el = id => document.getElementById(id);
  const photo = document.querySelector('.dzoom img');
  if (photo) {
    const dialog = document.querySelector('.dmodal');
    const choices = document.querySelectorAll('[data-photo]');
    const name = photo.alt;
    choices.forEach(btn => btn.onclick = () => {
      choices.forEach(b => b.setAttribute('aria-pressed', b === btn));
      photo.src = btn.dataset.photo;
      photo.alt = name + ' – ' + btn.textContent;
    });
    photo.parentElement.onclick = () => {
      const image = dialog.querySelector('img');
      image.src = photo.src;
      image.alt = photo.alt;
      dialog.showModal();
    };
    dialog.onclick = () => dialog.close();
  }
  const quick = el('quick-form'), form = el('quote-form');
  const lang = document.querySelector('.dlang');
  if (form && lang) { lang.search = location.search; }
  if (!quick) return;
  function bind(f, output, box, opener, copy, status, compose) {
    const body = el(output), result = el(box), open = el(opener), notice = el(status);
    function reset() {
      body.value = '';
      result.hidden = true;
      open.removeAttribute('href');
      notice.textContent = '';
    }
    f.addEventListener('input',reset);
    f.addEventListener('change',reset);
    f.addEventListener('submit',e=>{
      e.preventDefault();
      const parts = compose(f.elements);
      const subject = f===form ? 'PortMotif - Zapytanie techniczne' : 'PortMotif - Szybka wycena';
      body.value = parts.join('\n');
      const prefix='mailto:sales@hontan.com.cn?subject='+encodeURIComponent(subject);
      const href=prefix+'&body='+encodeURIComponent(body.value.replace(/\n/g,'\r\n'));
      open.hidden = href.length>1900;
      open.href = open.hidden ? prefix : href;
      notice.textContent = open.hidden ? 'Skopiuj tekst lub pobierz e-mail.' : '';
      result.hidden=false;
      body.focus();
    });
    el(copy).onclick = async ()=>{
      try { await navigator.clipboard.writeText(body.value); notice.textContent='Skopiowano zapytanie.'; }
      catch {body.focus();body.select();notice.textContent='Skopiuj zaznaczony tekst.';}
    };
    return reset;
  }
  quick.hidden=false;
  bind(quick,'quick-text','quick-result','quick-open','quick-copy','quick-status',
    f=>['Dzień dobry,','', 'Proszę o wycenę produktu '+f.interest.value.trim()+'.',
    'Liczba sztuk: '+(f.estimate.value||'Proszę podać minimalną wielkość zamówienia.'),f.note.value,'',f.buyer.value,f.business.value,f.reply.value]);
  if (!form) return;
  const {params:parms,restore}=window.pmBrief;
  const lines=el('dlines'), fields=form.elements, files=el('rfq-files');
  const rows=()=>Array.from(lines.children);
  const sku=parms.get('sku');
  function mode() {
    const full=['#engineering-rfq','#saved-list'].includes(location.hash)||(!location.hash && (sku || window.pfList.read().items.length));
    form.parentElement.hidden=!full;
    if (lang) lang.hash = full ? "engineering-rfq" : "quick-inquiry";
    el('quick-inquiry').hidden=!!full;
    document.querySelectorAll('.dmodes a').forEach(a=>a.setAttribute('aria-current',String((a.hash==='#engineering-rfq')===!!full)));
    if(location.hash) el('inquiry-type').scrollIntoView();
  }
  for(const [a,b] of [['buyer','contact'],['business','company'],['reply','email']]) {
    const qa=quick.elements[a], qb=fields[b];
    for (const [from,to] of [[qa,qb],[qb,qa]]) from.addEventListener('change',()=>{
      if (!to.value || to.value === to.dataset.prev) {
        to.value=from.value;
        to.dataset.prev=from.value;
        to.dispatchEvent(new Event('input',{bubbles:true}));
      }
    });
  }
  function list() {
    return rows().map(row=>({sku:row.elements.model.value,qty:row.elements.qty.value,variant:row.elements.spec.value.trim(),pack:row.elements.casepack.value.trim()}));
  }
  const reset=bind(form,'quote-text','qresult','open-quote-email','qcopy','quote-status', f=>[
    'Zapytanie o produkcję na zamówienie','',...list().map((v,i)=>(i+1)+'. '+(v.sku==='CUSTOM'?'Projekt indywidualny':rows()[i].elements.model.selectedOptions[0].text)+' · '+v.qty+' szt.\n'+v.variant+(v.pack?'\n'+form.dataset.pack+': '+v.pack:'')),
    '', 'Miejsce dostawy: '+f.country.value, f.requirements.value,
    ...window.pmProjectText(),
    ...(f.reviewBrief?.value ? [f.reviewBrief.value] : []),
    f.nda.checked?'Prosimy o podpisanie umowy o poufności przed wymianą dokumentów.':'Załączniki: '+(Array.from(files.files,x=>x.name).join(', ')||'brak'),
    'Proszę podać minimum zamówienia, koszt próbki, cenę jednostkową i termin dla każdego modelu.','',f.contact.value,f.company.value,f.email.value
  ]);
  function renumber() {
    rows().forEach((row,i)=>{
      row.querySelector('legend').textContent='Pozycja '+(i+1);
      row.querySelector('button').hidden=rows().length===1;
    });
    el('add').disabled=rows().length>=120;
    reset();
  }
  function add(v={}) {
    const row=el('dline').content.firstElementChild.cloneNode(true);
    lines.append(row);
    const f=row.elements;
    if (Array.from(f.model.options).some(o=>o.value===v.sku))f.model.value=v.sku;
    f.qty.value=v.qty||'';
    f.spec.value=v.variant||'';
    f.casepack.value=v.pack||'';
    const sync=()=>{ f.spec.required=f.model.value==='CUSTOM'; f.spec.placeholder=f.spec.required?'Opisz produkt i jego parametry':'Urządzenie, złącza, kolor, nadruk lub opakowanie';};
    f.model.onchange=sync;
    sync();
    row.querySelector('button').onclick=()=>{row.remove();renumber();};
    renumber();
    return row;
  }
  const saved=restore ? {...restore,items:restore.items.map(x=>({...x,sku:x.sku||'CUSTOM'}))} : window.pfList.read();
  saved.items.forEach(add);
  fields.requirements.value=saved.notes;
  const units=parms.get('units'), days=parms.get('days');
  if(!rows().length || (sku && (units||!saved.items.some(i=>i.sku===sku))))add({sku,qty:/^[1-9]\d{0,8}$/.test(units)?units:''});
  if (/^[1-9]\d{0,2}$/.test(days)) fields.requirements.value+='\nPlanowana liczba dni produkcji: '+days;
  if(sku && !location.hash)history.replaceState(null,'',location.pathname+location.search+'#engineering-rfq');
  el('add').onclick=()=>add().elements.model.focus();
  el('save').onclick=()=>{
    const items=list();
    if(items.some(i=>i.pack.length>160)) {el('memory').textContent='Aby zapisać listę, ogranicz opis opakowania do 160 znaków.';return;}
    el('memory').textContent=window.pfList.write({items,notes:fields.requirements.value,terms:fields.written.checked})?'Listę zapisano tylko w tej karcie przeglądarki.':'Nie udało się zapisać listy. Sprawdź dane.';
  };
  el('clear').onclick=()=>{window.pfList.write(null);el('memory').textContent='Wyczyszczono listę. Pola formularza pozostały bez zmian.';};
  function filesChanged(){
    if(fields.nda.checked)files.value='';
    el('file-area').hidden=files.disabled=fields.nda.checked;
    const a=Array.from(files.files);
    const err=a.length>5||a.reduce((n,f)=>n+f.size,0)>1e7||a.some(f=>!f.size||!/[.](pdf|xlsx|csv|jpg|jpeg|png|webp|step|stp|dwg|dxf)$/i.test(f.name))?'Sprawdź format i rozmiar plików. Do 5 niepustych plików o łącznym rozmiarze do 10 MB.':'';
    files.setCustomValidity(err);
    el('file-state').textContent=files.disabled?'Zaczekaj na podpisanie umowy przed przekazaniem dokumentów.':err||a.map(f=>f.name).join(', ');
  }
  fields.nda.onchange=files.onchange=filesChanged;
  filesChanged();mode();window.addEventListener('hashchange',mode);
})();

(() => {
 const form=document.querySelector('.plcalc:not(.plcheck)');
 if (!form) return;
 const out=form.querySelector('output');
 const val=k=>form.elements[k].valueAsNumber;
 const fmt=(n,d=3)=>n.toLocaleString('pl-PL',{maximumFractionDigits:d,maximumSignificantDigits:5});
 form.addEventListener('input',()=>out.textContent='');
 form.addEventListener('submit',e=>{
  e.preventDefault();
  if(form.elements.awg){
   const d=0.127*92**((36-val('awg'))/39);
   out.textContent=val('awg')+' AWG · Przekrój '+fmt(Math.PI*d*d/4)+' mm² · Średnica '+fmt(d)+' mm';
  }else{
   const drop=2*val('len')*.0175*val('amp')/val('area');
   out.textContent=drop>=val('volt')?'Spadek osiąga lub przekracza napięcie źródła. Sprawdź obciążenie i przekrój przewodu.':'Spadek '+fmt(drop)+' V ('+fmt(100*drop/val('volt'))+'%) · Na odbiorniku '+fmt(val('volt')-drop)+' V · Straty '+fmt(drop*val('amp'))+' W';
  }
 });
})();
(() => {
 const check=document.querySelector('.plcheck');
 if(!check || !window.pmTransfer)return;
 const tests=JSON.parse(document.getElementById('plchecks').textContent);
 const sku=check.elements.sku;
 const update=()=>check.querySelector('output').textContent=tests[sku.value];
 sku.addEventListener('change',update);
 update();
 check.hidden=false;
})();

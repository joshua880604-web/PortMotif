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
      const subject = f===form ? 'PortMotif - Demande technique' : 'PortMotif - Devis rapide';
      body.value = parts.join('\n');
      const prefix='mailto:sales@hontan.com.cn?subject='+encodeURIComponent(subject);
      const href=prefix+'&body='+encodeURIComponent(body.value.replace(/\n/g,'\r\n'));
      open.hidden = href.length>1900;
      open.href = open.hidden ? prefix : href;
      notice.textContent = open.hidden ? 'Copiez le texte ou téléchargez l’e-mail.' : '';
      result.hidden=false;
      body.focus();
    });
    el(copy).onclick = async ()=>{
      try { await navigator.clipboard.writeText(body.value); notice.textContent='Demande copiée.'; }
      catch {body.focus();body.select();notice.textContent='Copiez le texte sélectionné.';}
    };
    return reset;
  }
  quick.hidden=false;
  bind(quick,'quick-text','quick-result','quick-open','quick-copy','quick-status',
    f=>['Bonjour,','', 'Merci de nous adresser un devis pour '+f.interest.value.trim()+'.',
    'Quantité : '+(f.estimate.value||'Merci de préciser la quantité minimale.'),f.note.value,'',f.buyer.value,f.business.value,f.reply.value]);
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
    'Demande de fabrication sur commande','',...list().map((v,i)=>(i+1)+'. '+(v.sku==='CUSTOM'?'Projet sur mesure':rows()[i].elements.model.selectedOptions[0].text)+' · '+v.qty+' pièces\n'+v.variant+(v.pack?'\n'+form.dataset.pack+': '+v.pack:'')),
    '', 'Destination : '+f.country.value, f.requirements.value,
    ...window.pmProjectText(),
    ...(f.reviewBrief?.value ? [f.reviewBrief.value] : []),
    f.nda.checked?'Nous souhaitons signer un accord de confidentialité avant tout échange de documents.':'Pièces jointes : '+(Array.from(files.files,x=>x.name).join(', ')||'aucune'),
    'Merci de préciser la quantité minimale, le coût de l’échantillon, le prix unitaire et le délai par modèle.','',f.contact.value,f.company.value,f.email.value
  ]);
  function renumber() {
    rows().forEach((row,i)=>{
      row.querySelector('legend').textContent='Ligne '+(i+1);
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
    const sync=()=>{ f.spec.required=f.model.value==='CUSTOM'; f.spec.placeholder=f.spec.required?'Décrivez le produit et ses caractéristiques':'Appareil, connecteurs, coloris, impression ou emballage';};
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
  if (/^[1-9]\d{0,2}$/.test(days)) fields.requirements.value+='\nJours de production prévus: '+days;
  const topics=new Map(Object.entries({"cargadores-personalizados": "Cargadores USB personalizados con logo", "cables-de-carga-personalizados": "Cables de carga personalizados", "fundas-para-celulares-personalizadas": "Fundas para celulares personalizadas", "cargadores-inalambricos-personalizados": "Cargadores inalámbricos personalizados", "protectores-de-pantalla-a-medida": "Protectores de pantalla a medida"}));
  const requested=topics.get(parms.get('proyecto'));
  if (requested && sku==='CUSTOM') {
    const row=rows().find(r=>r.elements.model.value==='CUSTOM' && !r.elements.spec.value) || add({sku:'CUSTOM'});
    row.elements.spec.value=requested;
  }
  if(sku && !location.hash)history.replaceState(null,'',location.pathname+location.search+'#engineering-rfq');
  el('add').onclick=()=>add().elements.model.focus();
  el('save').onclick=()=>{
    const items=list();
    if(items.some(i=>i.pack.length>160)) {el('memory').textContent='Maximum 340 caractères par variante pour enregistrer la sélection.';return;}
    el('memory').textContent=window.pfList.write({items,notes:fields.requirements.value,terms:fields.written.checked})?'Références enregistrées dans cet onglet uniquement.':'Enregistrement impossible. Vérifiez les données saisies.';
  };
  el('clear').onclick=()=>{window.pfList.write(null);el('memory').textContent='Sélection effacée. Les champs du formulaire restent inchangés.';};
  function filesChanged(){
    if(fields.nda.checked)files.value='';
    el('file-area').hidden=files.disabled=fields.nda.checked;
    const a=Array.from(files.files);
    const err=a.length>5||a.reduce((n,f)=>n+f.size,0)>1e7||a.some(f=>!f.size||!/[.](pdf|xlsx|csv|jpg|jpeg|png|webp|step|stp|dwg|dxf)$/i.test(f.name))?'Vérifiez le format et la taille. Maximum 5 fichiers non vides et 10 Mo au total.':'';
    files.setCustomValidity(err);
    el('file-state').textContent=files.disabled?'Attendez la signature de l’accord avant de partager vos documents.':err||a.map(f=>f.name).join(', ');
  }
  fields.nda.onchange=files.onchange=filesChanged;
  filesChanged();mode();window.addEventListener('hashchange',mode);
})();

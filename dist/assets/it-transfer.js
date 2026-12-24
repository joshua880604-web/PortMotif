// Carry the quick brief into an engineering request in this tab only.
(() => {
  const byId = id => document.getElementById(id);
  const quick = byId('quick-form');
  const form = byId('quote-form');
  if (!quick || !form) return;
  const locale = document.documentElement.lang;
  const english = locale === 'en';
  const lines = byId(english ? 'quote-lines' : 'dlines');
  const add = byId(english ? 'add-line' : 'add');
  const notes = form.elements.requirements;
  const labels = {
    en: ['Add quick inquiry as a new line', 'Remove files','Download email with attachments (.eml)'],
    de: ['Kurzanfrage als Position hinzufügen','Dateien entfernen','E-Mail mit Anhängen herunterladen (.eml)'],
    es: ['Añadir la consulta rápida como otra línea','Quitar archivos','Descargar correo con adjuntos (.eml)'],
    it: ['Aggiungi il preventivo rapido come voce','Rimuovi allegati','Scarica bozza con allegati (.eml)'],
    pl: ['Dodaj szybką wycenę jako kolejną pozycję','Usuń pliki','Pobierz e-mail z załącznikami (.eml)'],
    fr: ['Ajouter le devis rapide sur une nouvelle ligne','Retirer les fichiers','Télécharger l’e-mail avec pièces jointes (.eml)']
  }[locale];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button secondary';
  button.hidden = true;
  button.textContent = labels[0];
  byId('engineering-rfq').prepend(button);

  const fields = row => ({
    model: row.querySelector('select'),
    qty: row.querySelector('input[name="quantity"], input[name="qty"]'),
    spec: row.querySelector('[name="variant"], [name="spec"]'),
    pack: row.querySelector('[name="casepack"]')
  });
  function put(input, value) {
    if (input.value === value) return;
    input.value = value;
    input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true}));
  }
  let previous;
  function transfer(append) {
    button.hidden = true;
    const interest = quick.elements.interest.value.trim();
    const estimate = quick.elements.estimate;
    const qty = estimate.validity.valid ? estimate.value : '';
    const note = quick.elements.note.value.trim();
    const key = JSON.stringify([interest,qty,note]);
    if (!interest && !qty && !note) return;
    let row = lines.firstElementChild;
    if (!row) return;
    const existing = previous && lines.contains(previous.row);
    if (existing && previous.key === key) return;
    if (existing) row = previous.row;
    let f = fields(row);
    const empty = !f.qty.value && !f.spec.value && !f.pack?.value &&
      (!f.model.value || (!english && f.model.value === 'CUSTOM'));
    const matches = existing && previous.model === f.model.value &&
      previous.qty === f.qty.value && previous.spec === f.spec.value && !f.pack?.value;
    const known = [...f.model.options].some(o=>o.value===interest.toUpperCase() && o.value!=='CUSTOM');
    const model = known ? interest.toUpperCase() : interest ? 'CUSTOM' : f.model.value;
    const spec = known ? '' : interest;
    const same = !existing && known && f.model.value===model && (!f.qty.value || f.qty.value===qty);
    if (append) {
      if (add.disabled || lines.children.length >= 120) return;
      const count=lines.children.length;
      add.click();
      if (lines.children.length !== count+1) return;
      row=lines.lastElementChild;
      f=fields(row);
    } else if (!matches && (!empty && !same || lines.children.length>1)) {
      button.hidden = !interest || add.disabled || lines.children.length >= 120;
      return;
    }
    put(f.model,model);
    if (!same || append) put(f.spec,spec);
    if (qty || matches) put(f.qty,qty);
    if (!notes.value || (existing && notes.value===previous.note)) put(notes,note);
    else if (note && !notes.value.includes(note)) {
      const combined = notes.value + '\n' + note;
      if (notes.maxLength<0 || combined.length<=notes.maxLength) put(notes,combined);
    }
    previous={row,key,model:f.model.value,qty:f.qty.value,spec:f.spec.value,note};
  }
  button.addEventListener('click',()=>transfer(true));
  window.addEventListener('hashchange',()=>{
    if (location.hash==='#engineering-rfq') transfer(false);
  });

  // Mailto cannot carry a local attachment. Keep the subject available to the EML builder.
  if (english) return;
  const files = byId('rfq-files');
  const remove = document.createElement('button');
  remove.type='button';
  remove.className='text-button';
  remove.textContent=labels[1];
  remove.hidden=true;
  byId('file-state').after(remove);
  remove.onclick=()=>{
    files.value='';
    files.dispatchEvent(new Event('change',{bubbles:true}));
    files.focus();
  };
  const showRemove=()=>{remove.hidden=!files.files.length || files.disabled;};
  form.addEventListener('change',showRemove);
  showRemove();
  const open=byId('open-quote-email');
  const download=form.querySelector('[data-draft-file="quote-text"]');
  const original=download.textContent;
  const actions=open.parentElement;
  form.addEventListener('submit',()=>{
    if (byId('qresult').hidden) return;
    const attached=files.files.length>0;
    if (attached) open.hidden=true;
    download.textContent=attached ? labels[2] : original;
    download.className=open.hidden ? 'button' : 'text-button';
    if (open.hidden) actions.prepend(download);
    else actions.append(download);
  });
})();

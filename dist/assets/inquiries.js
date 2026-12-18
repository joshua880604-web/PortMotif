(() => {
  const get = id => document.getElementById(id);
  const quick = get('quick-form');
  const mode = document.querySelector('.inquiry-modes');
  const result = get('quick-result');
  const draft = get('quick-text');
  const open = get('quick-open');
  const status = get('quick-status');
  if (mode) {
    mode.hidden = false;
    const showMode = () => {
      const hash = location.hash;
      const selected = document.querySelector('#quote-lines select')?.value;
      const brief = hash === '#quick-inquiry' ||
        (hash === '#inquiry-type' && !get('quick-inquiry').hidden) ||
        ((!hash || hash === '#main') && !selected && !window.pfList?.read().items.length && !get('quote-form').elements.requirements.value);
      get('quick-inquiry').hidden = !brief;
      get('engineering-rfq').hidden = brief;
      for (const link of mode.querySelectorAll('a')) {
        if (link.hash === (brief ? '#quick-inquiry' : '#engineering-rfq')) link.setAttribute('aria-current','true');
        else link.removeAttribute('aria-current');
      }
      if (hash === '#quick-inquiry' || hash === '#engineering-rfq' || hash === '#inquiry-type') {
        mode.scrollIntoView({block:'start'});
      } else if (hash === '#saved-list') get('saved-list').scrollIntoView({block:'start'});
    };
    // Keep contact details when changing the level of detail. Never overwrite an edit.
    for (const [shortName,longName] of [['buyer','contact'],['business','company'],['reply','email']]) {
      const a = quick.elements.namedItem(shortName);
      const b = get('quote-form').elements.namedItem(longName);
      for (const [from,to] of [[a,b],[b,a]]) {
        from.addEventListener('change', () => {
          if (!to.value || to.value === to.dataset.copied) {
            to.value = from.value;
            to.dataset.copied = to.value;
            to.dispatchEvent(new Event('input',{bubbles:true}));
          }
        });
      }
    }
    showMode();
    window.addEventListener('hashchange', showMode);
    const files = get('rfq-files');
    const nda = get('quote-form').elements.nda;
    const clear = get('clear-files');
    function updateFiles() {
      if (nda.checked) files.value = '';
      get('file-area').hidden = nda.checked;
      files.disabled = nda.checked;
      const list = [...files.files];
      clear.hidden = !list.length;
      const invalid = list.length > 5 || list.reduce((n,f) => n+f.size,0) > 10000000 ||
        list.some(f => !f.size || !/\.(pdf|xlsx|csv|jpe?g|png|webp|step|stp|dwg|dxf)$/i.test(f.name));
      const issue = invalid ? 'Check file types and sizes. Choose 1–5 nonempty files, up to 10 MB in total.' : '';
      files.setCustomValidity(issue);
      get('file-state').textContent = nda.checked
        ? 'Files are excluded from this request. Share confidential information only after the NDA is signed.' : issue;
      get('file-list').replaceChildren(...list.map(file => {
        const li = document.createElement('li');
        li.textContent = file.name + ' · ' + Math.ceil(file.size/1000) + ' KB';
        return li;
      }));
    }
    clear.onclick = () => { files.value = ''; files.dispatchEvent(new Event('change',{bubbles:true})); files.focus(); };
    files.addEventListener('change',updateFiles);
    nda.addEventListener('change',updateFiles);
    updateFiles();
  }

  quick.hidden = false;
  function invalidate() {
    draft.value = '';
    result.hidden = true;
    open.removeAttribute('href');
  }
  quick.addEventListener('input',invalidate);
  quick.addEventListener('change',invalidate);
  quick.addEventListener('submit',e => {
    e.preventDefault();
    const data = new FormData(quick);
    const getValue = key => data.get(key).trim();
    draft.value = ['OEM product inquiry', '',
      'Product: '+getValue('interest'),
      'Estimated quantity: '+(getValue('estimate') || 'Please advise on minimum order quantities.'),
      ...(getValue('note') ? ['',getValue('note')] : []),
      '',getValue('buyer'),getValue('business'),getValue('reply')].join('\n');
    const prefix = 'mailto:'+quick.dataset.recipient+'?subject=PortMotif%20OEM%20inquiry';
    const url = prefix+'&body='+encodeURIComponent(draft.value.replace(/\n/g,'\r\n'));
    open.hidden = url.length > 1900;
    open.href = open.hidden ? prefix : url;
    status.textContent = open.hidden ? 'For a long inquiry, copy the full text or download the email file.' : '';
    result.hidden = false;
    draft.focus();
  });
  get('quick-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(draft.value); status.textContent = 'Inquiry copied.'; }
    catch { draft.focus(); draft.select(); status.textContent = 'Copy the selected text into your email app.'; }
  });
})();

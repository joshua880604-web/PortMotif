(() => {
  const form = document.querySelector('.brief');
  if (!form) return;
  const field = name => form.elements.namedItem(name);
  const model = field('sku');
  const kit = field('kit');
  const cableRow = form.querySelector('[data-cable]');
  const note = form.querySelector('[data-kit-note]');
  const notes = {
    CH: 'Include the plug type, target devices and logo width. Keep the electrical ratings visible.',
    CB: 'Specify both connectors and the required length. Identify the logo area on the housing, band or packaging.',
    PC: 'Give the exact phone model and artwork revision. Verify the camera opening for every mold.',
    WC: 'Specify the phone, case and power source. Check whether the mark sits on the pad, cable band or box.',
    SP: 'Give the exact device model and finish. List the tools, spare sheets and printed inserts in each pack.',
    CC: 'Include the socket voltage and expected load per port. Check how much of the housing remains visible.',
    PS: 'Include the device size and weight with its case. Check the mark in use and the folded size in the box.',
    TA: 'Include the iPad A-number and the intended use. Tell us where an asset label or logo should go.'
  };
  const variants = new Map();
  let active = model.value;
  const packInfo = form.querySelector('[data-case-count]');
  function packingPlan() {
    const qty = field('units'), packs = field('caseQty');
    const total = qty.valueAsNumber, per = packs.valueAsNumber;
    const valid = qty.validity.valid && packs.validity.valid && total > 0 && per > 0;
    packInfo.hidden = !valid;
    if (!valid) { packInfo.textContent = ''; return; }
    const full = Math.floor(total / per), loose = total % per;
    const count = full + (loose ? 1 : 0);
    packInfo.textContent = count + (count === 1 ? ' carton' : ' cartons') +
      ' for ' + total + (kit.value && !kit.disabled ? ' kits' : ' units') +
      (loose ? '. Final carton holds ' + loose + '.' : '. All cartons full.') +
      ' Confirm the final pack size and weight.';
  }
  function kitInfo() {
    packingPlan();
    note.hidden = kit.disabled || !kit.value;
    showReference();
    const qty = field('units').value;
    const cable = kit.value === 'high' ? 'CB-002' : 'CB-003';
    document.querySelector('[data-cable-links]').hidden = note.hidden;
    if (!note.hidden) {
      const cableOption = model.querySelector('option[value="' + cable + '"]');
      const cableSpec = document.querySelector('[data-cable-spec]');
      cableSpec.href = cableOption.dataset.url;
      cableSpec.textContent = cable + ' cable specifications';
      document.querySelector('[data-cable-sheet]').href = '/assets/details/' + cable + '.pdf';
    }
    note.textContent = note.hidden ? '' : (qty && field('units').validity.valid
      ? qty + ' chargers and ' + qty + ' cables (' + cable + '). '
      : 'One ' + cable + ' per charger. ') + 'The quote will list both items separately and request a shared pack.';
  }
  function changeModel() {
    const opt = model.selectedOptions[0];
    if (active !== opt.value) {
      variants.set(active, field('variant').value);
      field('variant').value = variants.get(opt.value) || '';
      field('revision').value = '';
      field('caseQty').value = '';
      field('placement').value = '';
      kit.value = '';
      active = opt.value;
    }
    const family = active.slice(0,2);
    const low = ['CH-001','CH-003','CH-004'].includes(active);
    for (const option of kit.options) {
      if (option.value === 'short' || option.value === 'long') option.hidden = option.disabled = !low;
    }
    if (!low && kit.value !== 'high') kit.value = '';
    cableRow.hidden = kit.disabled = family !== 'CH';
    field('variant').placeholder = opt.dataset.hint;
    document.querySelector('[data-product-name]').textContent = opt.textContent;
    document.querySelector('[data-product-note]').textContent = notes[family];
    document.querySelector('[data-details]').href = opt.dataset.url;
    document.querySelector('[data-checklist]').href = '/quality-control/?sku=' + active + '#sample-checklist';
    document.querySelector('[data-pdf]').href = '/assets/details/' + active + '.pdf';
    kitInfo();
  }
  // Keep browsing independent of the buyer's editable form.
  const gallery = document.querySelector('.oem-choices');
  const preview = document.querySelector('[data-example-image]');
  const apply = document.querySelector('[data-apply]');
  const applied = form.querySelector('.applied-concept');
  const presets = {
    set: {
      sku: 'CH-003', decoration: 'both', packing: 'box', kit: 'short',
      variant: 'US plug, 30W. Fitted tray in a shared box.',
      shade: 'White charger and cable, teal lid and paper band',
      placement: 'Logo on charger, cable band and lid. Confirm printable areas.',
      proof: true, packed: true
    },
    print: {
      sku: 'CH-003', decoration: 'product', packing: '', kit: '',
      variant: '30W, US plug', shade: 'White housing with a single-color teal print',
      placement: 'Side panel, clear of electrical markings. Confirm print width in mm.',
      proof: true, packed: false
    },
    band: {
      sku: 'CB-003', decoration: 'package', packing: 'sleeve', kit: '',
      variant: '1 m braided USB-C to USB-C cable, 60W', shade: 'White braid, teal paper band',
      placement: 'White logo centered on the band around the coil. Confirm width and overlap.',
      proof: true, packed: true
    },
    box: {
      sku: 'PS-004', decoration: 'both', packing: 'box', kit: '',
      variant: 'Adjustable phone and tablet stand. Check folded fit in carton.',
      shade: 'Silver base, white and teal carton',
      placement: 'Subtle mark on the base and logo on the carton. Confirm method and size.',
      proof: true, packed: true
    }
  };
  let chosen = gallery.querySelector('[aria-pressed="true"]');
  let previous = null;
  let appliedKey = '';
  const standalone = {
    variant: 'US plug, 30W. Fitted tray for charger only.',
    shade: 'White charger, teal lid',
    placement: 'Logo on charger and lid. Confirm printable areas.'
  };
  function syncKitText() {
    if (appliedKey !== 'set') return;
    const from = kit.value ? standalone : presets.set;
    const to = kit.value ? presets.set : standalone;
    for (const key of Object.keys(standalone)) {
      if (field(key).value === from[key]) field(key).value = to[key];
    }
  }
  const keys = ['sku', 'variant', 'kit', 'shade', 'placement', 'packing', 'decoration', 'revision', 'caseQty', 'proof', 'packed'];
  function showReference() {
    const opt = model.selectedOptions[0];
    const example = appliedKey && presets[appliedKey].sku === opt.value &&
      (appliedKey === 'set' ? kit.value === 'short' || kit.value === 'long' : !kit.value)
      ? gallery.querySelector('[data-example="' + appliedKey + '"]') : null;
    const pic = document.querySelector('[data-product-image]');
    const url = example ? '/assets/packaging/oem-' + appliedKey + '.webp' : opt.dataset.pic;
    if (pic.getAttribute('src') !== url) pic.src = url;
    pic.alt = example ? example.dataset.alt : opt.textContent;
    document.querySelector('[data-ref-label]').textContent = example ? 'Design concept' : 'Reference model';
  }
  function snapshot() {
    return Object.fromEntries(keys.map(key => {
      const input = field(key);
      return [key, input.type === 'checkbox' ? input.checked : input.value];
    }));
  }
  function fill(values) {
    model.value = values.sku;
    changeModel();
    for (const [key, value] of Object.entries(values)) {
      const input = field(key);
      if (input.type === 'checkbox') input.checked = value;
      else input.value = value;
    }
    kitInfo();
  }
  function clearExample() {
    previous = null;
    appliedKey = '';
    applied.hidden = true;
  }
  function showBrief() {
    document.getElementById('custom-brief').scrollIntoView({block:'start'});
    if (field('units').getBoundingClientRect().bottom <= window.innerHeight) {
      field('units').focus({preventScroll:true});
    } else {
      document.querySelector('#brief-title').focus({preventScroll:true});
    }
  }
  gallery.addEventListener('click', e => {
    const btn = e.target.closest('[data-example]');
    if (!btn || btn === chosen) return;
    chosen.setAttribute('aria-pressed', 'false');
    chosen = btn;
    chosen.setAttribute('aria-pressed', 'true');
    const info = chosen.dataset;
    preview.alt = info.alt;
    preview.src = '/assets/packaging/oem-' + info.example + '.webp';
    preview.parentElement.href = preview.src;
    document.querySelector('[data-example-title]').textContent = info.title;
    document.querySelector('[data-ref-code]').textContent = info.ref;
    document.querySelector('[data-example-copy]').textContent = info.copy;
  });
  apply.addEventListener('click', () => {
    const before = snapshot();
    if (appliedKey && model.value !== presets[chosen.dataset.example].sku) field('variant').value = '';
    previous = before;
    appliedKey = chosen.dataset.example;
    fill({...presets[chosen.dataset.example], revision:'', caseQty:''});
    applied.querySelector('span').textContent = 'Started from ' + chosen.dataset.title.toLowerCase() + '. Edit the fields below.';
    applied.hidden = false;
    showBrief();
  });
  form.querySelector('[data-undo]').addEventListener('click', () => {
    if (!previous) return;
    const restore = previous;
    clearExample();
    if (model.value !== restore.sku) field('variant').value = '';
    fill(restore);
    showBrief();
  });
  function selectModel() {
    if (previous && active !== model.value) {
      // Do not carry a preset kit, label or packing choice into an unrelated SKU.
      field('variant').value = '';
      for (const name of ['decoration','shade','packing']) field(name).value = '';
      for (const name of ['proof','packed']) field(name).checked = previous[name];
      clearExample();
    }
    changeModel();
  }
  gallery.hidden = apply.hidden = false;
  const filter = document.querySelector('.scope-picker');
  function filterRows(btn) {
    for (const tab of filter.querySelectorAll('button')) tab.setAttribute('aria-pressed', String(tab === btn));
    for (const group of document.querySelectorAll('[data-family]')) group.hidden = group.dataset.family !== btn.dataset.scope;
  }
  filter.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (btn) filterRows(btn);
  });
  filterRows(filter.querySelector('button'));
  filter.hidden = false;
  document.querySelectorAll('[data-start]').forEach(link => {
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      model.value = link.dataset.start;
      selectModel();
      model.focus({preventScroll:true});
    });
  });
  model.addEventListener('change', selectModel);
  kit.addEventListener('change', syncKitText);
  kit.addEventListener('change', kitInfo);
  field('caseQty').addEventListener('input', packingPlan);
  field('units').addEventListener('input', kitInfo);
  form.addEventListener('reset', () => {
    setTimeout(() => {
      clearExample();
      variants.clear();
      active = model.value;
      changeModel();
    }, 0);
  });
  window.addEventListener('pageshow', changeModel);
  changeModel();
})();

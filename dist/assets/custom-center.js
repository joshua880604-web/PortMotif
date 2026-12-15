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
      ' Confirm the final pack size and weight with the factory.';
  }
  function kitInfo() {
    packingPlan();
    note.hidden = kit.disabled || !kit.value;
    const qty = field('units').value;
    const cable = kit.value === 'high' ? 'CB-002' : 'CB-003';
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
    const pic = document.querySelector('[data-product-image]');
    pic.src = opt.dataset.pic;
    pic.alt = opt.textContent;
    document.querySelector('[data-product-name]').textContent = opt.textContent;
    document.querySelector('[data-product-note]').textContent = notes[family];
    document.querySelector('[data-details]').href = opt.dataset.url;
    document.querySelector('[data-checklist]').href = '/quality-control/?sku=' + active + '#sample-checklist';
    document.querySelector('[data-pdf]').href = '/assets/details/' + active + '.pdf';
    kitInfo();
  }
  document.querySelectorAll('[data-start]').forEach(link => {
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      model.value = link.dataset.start;
      changeModel();
      model.focus({preventScroll:true});
    });
  });
  model.addEventListener('change', changeModel);
  kit.addEventListener('change', kitInfo);
  field('caseQty').addEventListener('input', packingPlan);
  field('units').addEventListener('input', kitInfo);
  form.addEventListener('reset', () => {
    setTimeout(() => {
      variants.clear();
      active = model.value;
      changeModel();
    }, 0);
  });
  window.addEventListener('pageshow', changeModel);
  changeModel();
})();

(() => {
  const root = document.querySelector('[data-product-catalog]');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const all = selector => Array.from(root.querySelectorAll(selector));
  const form = find('[data-catalog-filters]');
  const { query, facet, feature } = form.elements;
  const cards = all('[data-catalog-item]');
  const rows = all('[data-compare]');
  const picks = all('.model-pick input');
  const tray = find('.quote-tray');
  const mode = find('[data-mode]');
  const bulk = find('[data-bulk]');
  const selected = new Set();
  let onlySelected = false;
  const words = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  function filter() {
    const terms = words(query.value).split(' ').filter(Boolean);
    let n = 0;
    for (const card of cards) {
      const item = card.dataset;
      const search = words([item.search, item.sku.replace('-', ''), item.features, item.facet].join(' '));
      const matched = (!facet.value || item.facet.split('|').includes(facet.value))
        && (!feature.value || item.features.split('|').includes(feature.value))
        && terms.every(word => search.includes(word) || search.replaceAll(' ', '').includes(word));
      card.hidden = !matched;
      if (matched) n++;
    }
    find('[data-catalog-count]').textContent = n + ' of ' + cards.length + ' models';
    find('[data-catalog-empty]').hidden = n > 0;
  }
  const panel = find('.selected-models');
  const scroller = find('.matrix-scroll');
  const differences = find('[data-differences]');
  const checks = find('[data-checks]');
  const pair = find('[data-pair]');
  const save = find('[data-save-models]');
  const saved = find('[data-saved-message]');
  const copyStatus = find('.link-feedback');
  const copyField = find('[data-copy-field]');
  const error = find('.matrix-error');
  const catalog = new Map(rows.map(row => {
    const sku = row.dataset.compare;
    const title = row.querySelector('th a');
    const values = Array.from(row.cells).slice(1).map(cell => {
      const spec = cell.cloneNode(true);
      spec.querySelector('.model-check')?.remove();
      return spec.textContent.trim();
    });
    return [sku, {title, values, check:row.querySelector('[data-sample-check]').textContent}];
  }));
  const headings = all('.model-table thead th').slice(1).map(th => th.textContent);
  const quantities = new Map();
  const chosen = () => Array.from(catalog.keys()).filter(sku => selected.has(sku));
  const element = (tag, text) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const numberOK = value => !value || /^[1-9]\d{0,8}$/.test(value);
  function orderLines() {
    return chosen().map(sku => ({
      sku, qty:quantities.get(sku) || '', pack:'',
      variant:checks.checked ? catalog.get(sku).check : ''
    }));
  }
  function updateRequest() {
    saved.textContent = '';
    const items = orderLines();
    const invalid = items.find(item => !numberOK(item.qty));
    error.textContent = invalid ? 'Enter a whole quantity from 1 to 999999999 for ' + invalid.sku + ' or leave it blank.' : '';
    if (invalid) {
      bulk.removeAttribute('href');
      bulk.setAttribute('aria-disabled','true');
      bulk.tabIndex = 0;
      save.disabled = true;
      return;
    }
    bulk.removeAttribute('aria-disabled');
    bulk.removeAttribute('tabindex');
    save.disabled = false;
    const params = new URLSearchParams();
    if (items.some(item => item.qty)) params.set('source','comparison');
    for (const {sku,qty,variant} of items) {
      params.append('sku',sku);
      if (qty) params.set('units-' + sku,qty);
      if (variant) params.append('variant',variant);
    }
    bulk.href = '/request-a-quote/#engineering-rfq';
    bulk.onclick = event => {
      event.preventDefault();
      if (bulk.hasAttribute('href')) window.pmTransfer('/request-a-quote/',params);
    };
  }
  function applyDifferences() {
    for (const row of scroller.querySelectorAll('[data-same]')) row.hidden = differences.checked;
  }
  function drawMatrix(list) {
    const table = element('table');
    table.className = 'model-matrix';
    table.setAttribute('aria-label','Compare selected models');
    table.style.setProperty('--count',list.length);
    const top = table.createTHead().insertRow();
    const model = element('th','Model');
    model.scope = 'col';
    top.append(model);
    const body = table.createTBody();
    function field(name) {
      const row = body.insertRow();
      const label = element('th',name);
      label.scope = 'row';
      row.append(label);
      return row;
    }
    const qtyRow = field('Qty');
    for (const sku of list) {
      const cell = element('th');
      cell.scope = 'col';
      const photo = element('img');
      photo.src = '/assets/small/' + sku.toLowerCase().replace('-','') + '-144.webp';
      photo.alt = '';
      photo.width = 76;
      photo.height = 64;
      const link = catalog.get(sku).title.cloneNode(true);
      const remove = element('button','×');
      remove.type = 'button';
      remove.className = 'remove-model';
      remove.setAttribute('aria-label','Remove ' + sku + ' from comparison');
      remove.addEventListener('click',() => {
        selected.delete(sku);
        quantities.delete(sku);
        render();
        (find('.remove-model') || pair).focus({preventScroll:true});
      });
      cell.append(photo,remove,element('strong',sku),link);
      top.append(cell);
      const input = element('input');
      input.type = 'text';
      input.inputMode = 'numeric';
      input.autocomplete = 'off';
      input.placeholder = 'Units';
      input.value = quantities.get(sku) || '';
      input.dataset.units = sku;
      input.setAttribute('aria-label','Quantity for ' + sku);
      input.setAttribute('aria-invalid',String(!numberOK(input.value)));
      input.addEventListener('input',() => {
        const qty = input.value.trim();
        quantities.set(sku,qty);
        input.setAttribute('aria-invalid',String(!numberOK(qty)));
        updateRequest();
      });
      qtyRow.insertCell().append(input);
    }
    let same = 0;
    headings.forEach((name,i) => {
      const short = {
        'Connections':'Ports', 'Best suited to':'Use', 'Construction':'Materials',
        'Material or connection':'Design', 'Placement':'Location',
        'Listed iPad fit':'iPad fit', 'Listed power':'Power',
        'What to confirm before ordering':'Confirm', 'Confirm before ordering':'Confirm',
        'What to include in your quote':'Specify'
      };
      const row = field(short[name] || name);
      const values = list.map(sku => catalog.get(sku).values[i]);
      if (list.length > 1 && new Set(values).size === 1) {
        row.dataset.same = '';
        same++;
      }
      for (const value of values) row.insertCell().textContent = value;
    });
    const sample = field('Sample check');
    for (const sku of list) {
      const cell = sample.insertCell();
      const checklist = element('a','Checklist');
      checklist.href = '/quality-control/?sku=' + sku + '#sample-checklist';
      checklist.setAttribute('aria-label','Open sample checklist for ' + sku + ' in a new tab');
      checklist.target = '_blank';
      checklist.rel = 'noopener';
      cell.append(catalog.get(sku).check,checklist);
    }
    differences.parentElement.hidden = !same;
    if (!same) differences.checked = false;
    scroller.replaceChildren(table);
    scroller.scrollLeft = 0;
    applyDifferences();
  }
  function render() {
    const list = chosen();
    if (!list.length) {
      onlySelected = false;
      checks.checked = differences.checked = false;
      quantities.clear();
    }
    for (const pick of picks) pick.checked = selected.has(pick.value);
    tray.hidden = mode.hidden = list.length === 0;
    mode.textContent = onlySelected ? 'Show all models' : 'Compare selected';
    pair.hidden = list.length !== 0;
    panel.hidden = !onlySelected;
    find('.model-table').hidden = onlySelected;
    if (onlySelected) drawMatrix(list);
    else scroller.replaceChildren();
    find('[data-scope]').textContent = onlySelected
      ? list.length + (list.length === 1 ? ' model selected. Choose Show all models to add another.' : ' models selected. Enter quantities for the versions you want to quote.')
      : 'All ' + rows.length + ' models. Select any two to compare them side by side. Filters apply to the product cards above.';
    if (onlySelected && list.length > 2 && scroller.scrollWidth > scroller.clientWidth) {
      find('[data-scope]').textContent += ' Scroll across the table for more models.';
    }
    if (!onlySelected && list.length && (checks.checked || quantities.size)) {
      find('[data-scope]').textContent += ' Review your quantities and checks in Compare selected.';
    }
    find('[data-total]').textContent = list.length + ' selected';
    find('[data-list]').textContent = list.join(' · ');
    tray.classList.toggle('matrix-active', onlySelected);
    find('[data-review]').textContent = 'Compare';
    find('[data-review]').hidden = onlySelected;
    copyStatus.textContent = '';
    copyField.hidden = true;
    updateRequest();
  }
  pair.addEventListener('click', () => {
    for (const sku of pair.dataset.pair.split(',')) selected.add(sku);
    onlySelected = true;
    render();
    find('#compare-models').focus({preventScroll:true});
  });
  differences.addEventListener('change',applyDifferences);
  checks.addEventListener('change',updateRequest);
  find('[data-copy-comparison]').addEventListener('click',async () => {
    const link = new URL(location.pathname,location.origin);
    link.searchParams.set('compare',chosen().join(','));
    link.hash = 'compare-models';
    try {
      await navigator.clipboard.writeText(link.href);
      copyField.hidden = true;
      copyStatus.textContent = 'Link copied. Only model codes are shared.';
    } catch {
      copyField.value = link.href;
      copyField.hidden = false;
      copyField.select();
      copyStatus.textContent = 'Copy the selected link. Only model codes are shared.';
    }
  });
  // Preserve saved variants. A blank selection can be enriched, but a
  // conflicting saved quantity or specification needs an explicit edit.
  save.hidden = !window.pfList;
  save.addEventListener('click',() => {
    const data = window.pfList.read();
    const kept = [];
    let changed = 0;
    for (const item of orderLines()) {
      const found = data.items.filter(old => old.sku === item.sku);
      if (!found.length) {
        data.items.push(item);
        changed++;
      } else if (found.some(old => (!item.qty || old.qty === item.qty) && (!item.variant || old.variant === item.variant))) {
        continue;
      } else if (found.length === 1 && (!item.qty || !found[0].qty || found[0].qty === item.qty)
          && (!item.variant || !found[0].variant || found[0].variant === item.variant)) {
        if (item.qty) found[0].qty = item.qty;
        if (item.variant) found[0].variant = item.variant;
        changed++;
      } else kept.push(item.sku);
    }
    if (!window.pfList.write(data)) {
      saved.textContent = 'Could not save. Use Quote selected to continue.';
      return;
    }
    const review = element('a','Review saved quote (' + data.items.length + ')');
    review.href = '/request-a-quote/#saved-list';
    saved.textContent = (changed ? changed + ' saved. ' : '') +
      (kept.length ? 'Kept earlier details for ' + kept.join(', ') + '. Edit in the saved quote. ' : !changed ? 'Already saved. ' : '');
    saved.append(review);
  });
  bulk.addEventListener('click', event => {
    if (!bulk.hasAttribute('aria-disabled')) return;
    event.preventDefault();
    onlySelected = true;
    render();
    find('[data-units][aria-invalid=true]')?.focus();
  });
  const shared = new URLSearchParams(location.search).get('compare');
  if (shared) {
    for (const sku of shared.split(',')) if (catalog.has(sku)) selected.add(sku);
    onlySelected = selected.size > 0;
  }
  form.addEventListener('input', filter);
  form.addEventListener('change', filter);
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('reset', event => {
    event.preventDefault();
    query.value = facet.value = feature.value = '';
    filter();
  });
  for (const pick of picks) {
    if (!shared && pick.checked) selected.add(pick.value);
    pick.addEventListener('change', () => {
      if (pick.checked) selected.add(pick.value);
      else { selected.delete(pick.value); quantities.delete(pick.value); }
      const lostFocus = onlySelected && !pick.checked && selected.size && pick.closest('tr');
      render();
      if (lostFocus) mode.focus();
    });
  }
  find('[data-clear]').addEventListener('click', () => {
    selected.clear();
    render();
    const target = cards.find(card => !card.hidden);
    (target?.querySelector('.model-pick input') || query).focus({preventScroll:true});
  });
  mode.addEventListener('click', () => {
    onlySelected = !onlySelected;
    render();
  });
  find('[data-review]').addEventListener('click', () => {
    if (!onlySelected) { onlySelected = true; render(); }
  });
  window.addEventListener('pageshow', () => { filter(); render(); });
  all('.model-pick').forEach(label => label.hidden = false);
  form.hidden = false;
  filter();
  render();
})();

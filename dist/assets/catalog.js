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
  function render() {
    const list = cards.map(card => card.dataset.sku).filter(sku => selected.has(sku));
    if (!list.length) onlySelected = false;
    for (const pick of picks) pick.checked = selected.has(pick.value);
    for (const row of rows) row.hidden = onlySelected && !selected.has(row.dataset.compare);
    tray.hidden = mode.hidden = list.length === 0;
    mode.textContent = onlySelected ? 'Show all models' : 'Show selected only';
    find('[data-scope]').textContent = onlySelected
      ? 'Showing ' + list.length + ' selected ' + (list.length === 1 ? 'model.' : 'models.')
      : 'All ' + rows.length + ' models, including those outside the current filters.';
    find('[data-total]').textContent = list.length + ' selected';
    find('[data-list]').textContent = list.join(' · ');
    const params = new URLSearchParams();
    for (const sku of list) params.append('sku', sku);
    bulk.href = '/request-a-quote/?' + params.toString();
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
    if (pick.checked) selected.add(pick.value);
    pick.addEventListener('change', () => {
      if (pick.checked) selected.add(pick.value);
      else selected.delete(pick.value);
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
    onlySelected = true;
    render();
  });
  window.addEventListener('pageshow', () => { filter(); render(); });
  all('.model-pick').forEach(label => label.hidden = false);
  form.hidden = false;
  filter();
  render();
})();

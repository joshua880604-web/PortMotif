(() => {
  const form = document.querySelector('[data-select-models]');
  if (form) {
    const branding = form.elements.namedItem('branding');
    const wrap = form.elements.namedItem('wrap');
    function refresh() {
      if (wrap && branding) {
        const bulk = wrap.querySelector('option[value="bulk"]');
        bulk.disabled = branding.value === 'pack';
        if (bulk.disabled && wrap.value === 'bulk') wrap.value = '';
      }
      for (const card of form.querySelectorAll('.model')) {
        const chosen = card.querySelector('[name=sku]').checked;
        for (const field of card.querySelectorAll('.line-fields :is(input,select)')) {
          field.disabled = !chosen;
        }
      }
    }
    form.addEventListener('change', refresh);
    window.addEventListener('pageshow', refresh);
    refresh();
  }
  const gallery = document.querySelector('[data-concepts]');
  if (!gallery) return;
  const picture = gallery.querySelector('.studio-media img');
  const caption = gallery.querySelector('figcaption');
  const controls = gallery.querySelectorAll('button[data-view]');
  for (const button of controls) {
    button.addEventListener('click', () => {
      picture.src = button.dataset.view;
      picture.alt = button.dataset.description;
      caption.textContent = button.dataset.description;
      for (const other of controls) other.setAttribute('aria-pressed', String(other === button));
    });
  }
  gallery.querySelector('.studio-thumbs').hidden = false;
})();

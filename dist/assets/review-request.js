// Only catalog records and a request flag cross from the inspection worksheet.
(() => {
  const form = document.getElementById('quote-form');
  const box = document.getElementById('review-request');
  if (!form || !box) return;
  const records = JSON.parse(document.getElementById('records-by-model').textContent);
  const toggle = document.getElementById('request-records');
  const preview = document.getElementById('records-preview');
  const lines = document.querySelector('#quote-lines, #dlines');
  const list = preview.querySelector('ul');
  const params = window.pmBrief.params;
  toggle.checked = params.get('review') === '1';
  const selectedModels = () => new Set([...lines.querySelectorAll('select[name=sku], select[name=model]')]
      .map(el => el.value).filter(value => Object.hasOwn(records, value)));
  function update() {
    const models = selectedModels();
    const items = [...models].map(sku => (sku === 'CUSTOM' ? '' : sku + ' — ') + records[sku]);
    preview.hidden = !toggle.checked || !items.length;
    list.replaceChildren(...items.map(item => {
      const li = document.createElement('li');
      li.textContent = item;
      return li;
    }));
    form.elements.reviewBrief.value = preview.hidden ? '' :
      [preview.querySelector('p').textContent, ...items.map(item => '- ' + item)].join('\n');
  }

  box.hidden = false;
  form.addEventListener('change', update);
  form.addEventListener('submit', update, true);
  new MutationObserver(update).observe(lines, {childList:true});
  window.addEventListener('pageshow', update);
  update();
})();

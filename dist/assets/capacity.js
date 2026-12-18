(() => {
  const form = document.querySelector('#run-plan');
  if (!form) return;
  const {sku,units,days} = form.elements;
  const examples = [...document.querySelectorAll('.capacity-grid [data-family]')];
  const choices = [...sku.options];
  const output = form.querySelector('.run-target strong');
  const initial = new URLSearchParams(location.search).get('capacity');
  const isModel = code => choices.some(option => option.value === code);
  function refresh() {
    for (const button of examples) {
      button.setAttribute('aria-pressed', String(sku.value.startsWith(button.dataset.family + '-')));
    }
    if (!units.validity.valid || !days.validity.valid) {
      output.textContent = 'Check both values';
      return;
    }
    const rate = Math.ceil(units.valueAsNumber / days.valueAsNumber);
    output.textContent = rate.toLocaleString('en-US') + (rate === 1 ? ' unit/day' : ' units/day');
  }
  function loadExample(button,code) {
    sku.value = code;
    units.value = button.dataset.size;
    days.value = '20';
    refresh();
  }
  for (const button of examples) {
    button.addEventListener('click', () => loadExample(button,button.dataset.model));
  }
  if (initial && isModel(initial)) {
    const match = examples.find(button => initial.startsWith(button.dataset.family + '-'));
    if (match) loadExample(match,initial);
  }
  form.addEventListener('input',refresh);
  form.addEventListener('change',refresh);
  form.addEventListener('submit',() => {
    units.value = String(units.valueAsNumber);
    days.value = String(days.valueAsNumber);
  });
  window.addEventListener('pageshow',refresh);
  refresh();
})();

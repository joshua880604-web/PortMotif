(() => {
  const form = document.querySelector('#run-plan');
  if (!form) return;
  const {sku, units, days} = form.elements;
  const categories = [...document.querySelectorAll('.capacity-grid [data-family]')];
  const volume = form.querySelector('#run-volume');
  const result = form.querySelector('.run-result');
  const daily = result.querySelector('strong');
  const calculate = form.querySelector('.run-calculate');
  const request = form.querySelector('.run-request');
  const initial = new URLSearchParams(location.search).get('capacity');
  if ([...sku.options].some(option => option.value === initial)) sku.value = initial;

  function resetResult() {
    result.hidden = true;
    daily.textContent = '';
    request.hidden = true;
    calculate.hidden = false;
    for (const button of categories) {
      button.setAttribute('aria-pressed', String(sku.value.startsWith(button.dataset.family + '-')));
    }
  }

  function syncQuantity() {
    const number = String(units.valueAsNumber);
    volume.value = [...volume.options].some(option => option.value === number) ? number : '';
  }

  for (const button of categories) {
    button.addEventListener('click', () => {
      sku.value = button.dataset.model;
      resetResult();
    });
  }
  volume.addEventListener('change', () => {
    if (volume.value) units.value = volume.value;
    else {
      units.value = '';
      units.focus();
    }
    resetResult();
  });
  function update(event) {
    if (event.target === units) syncQuantity();
    resetResult();
  }
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', event => {
    if (!result.hidden && event.submitter === request) {
      units.value = String(units.valueAsNumber);
      days.value = String(days.valueAsNumber);
      return;
    }
    event.preventDefault();
    const rate = Math.ceil(units.valueAsNumber / days.valueAsNumber);
    daily.textContent = rate.toLocaleString('fr-FR') + (rate === 1 ?  ' pièce par jour' : ' pièces par jour');
    result.hidden = false;
    calculate.hidden = true;
    request.hidden = false;
    request.focus({preventScroll:true});
    request.scrollIntoView({block:'nearest'});
  });
  form.querySelector('.run-volume').hidden = false;
  window.addEventListener('pageshow', () => {
    syncQuantity();
    resetResult();
  });
  resetResult();
})();

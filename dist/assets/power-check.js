(() => {
  const form = document.getElementById('power-check');
  if (!form) return;
  const loads = Array.from(form.querySelectorAll('input[type=number]'));
  const result = form.querySelector('output');
  const submit = form.querySelector('button');
  function update() {
    const valid = loads.every(field => field.validity.valid);
    const watts = loads.map(field => field.valueAsNumber);
    const total = Math.round((watts[0] + watts[1]) * 10) / 10;
    const model = total <= 65 ? 'CH-005' : total <= 100 ? 'CH-006' : '';
    submit.disabled = !valid || !model;
    form.elements.sku.value = submit.disabled ? '' : model;
    form.elements.variant.value = submit.disabled ? '' :
      'Two USB-C devices need ' + watts[0] + 'W and ' + watts[1] +
      'W simultaneously. Please verify the port split and USB PD profiles.';
    if (!valid) {
      result.textContent = 'Enter 0.1 to 240W per device, using up to one decimal place.';
    } else {
      result.textContent = total + 'W total. ' + (model
        ? 'Evaluate ' + model + (total <= 65 ? ' (65W).' : ' (100W).')
        : 'Above both ratings. Consider separate adapters.');
    }
    submit.hidden = valid && !model;
  }
  form.addEventListener('input', update);
  form.addEventListener('submit', event => {
    update();
    if (submit.disabled) event.preventDefault();
  });
  window.addEventListener('pageshow', update);
  update();
  form.hidden = false;
})();

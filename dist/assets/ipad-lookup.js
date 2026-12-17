(() => {
  const root = document.getElementById('ipad-lookup');
  if (!root) return;
  const panel = root.querySelector('.lookup-panel');
  const field = panel.querySelector('#device-number');
  const status = panel.querySelector('#device-match');
  const request = panel.querySelector('form');
  const choices = request.elements.sku;
  const devices = new Map();
  for (const row of root.querySelectorAll('tbody tr')) {
    for (const code of row.cells[1].textContent.split(', ')) devices.set(code, row);
  }
  function update() {
    const entered = field.value.trim().toUpperCase();
    const code = /^\d{4}$/.test(entered) ? 'A' + entered : entered;
    const row = devices.get(code);
    request.hidden = !row;
    choices.replaceChildren();
    request.elements.variant.value = '';
    if (!row) {
      status.textContent = !code ? '' : /^A\d{4}$/.test(code)
        ? 'Outside this chart. Check Apple’s list below and send the model number for review.'
        : 'Enter the letter A and four digits, such as A2696.';
      return;
    }
    const name = row.cells[0].textContent;
    status.textContent = name + ' · ' + code;
    for (const link of row.querySelectorAll('a[data-sku]')) {
      choices.add(new Option(link.textContent, link.dataset.sku));
    }
    request.elements.variant.value = name + ' (' + code + '). Please confirm the exact shell revision, cutouts and sample fit.';
  }
  field.addEventListener('input', update);
  request.addEventListener('submit', event => {
    if (request.hidden || !choices.value) event.preventDefault();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) return;
    update();
  });
  root.querySelector('details').open = false;
  panel.hidden = false;
  update();
})();

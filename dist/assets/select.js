const selection = document.querySelector('[data-select-models]');
if (selection) {
  const boxes = [...selection.querySelectorAll('input[name="sku"]')];
  const button = selection.querySelector('button[type="submit"]');
  const update = () => {
    const count = boxes.filter(item => item.checked).length;
    button.disabled = !count;
    button.textContent = count ? 'Request a quote (' + count + ')' : 'Select a model to continue';
  };
  selection.addEventListener('change', update);
  window.addEventListener('pageshow', update);
  update();
}

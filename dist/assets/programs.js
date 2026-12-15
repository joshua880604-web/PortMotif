(() => {
  const form = document.querySelector(".set-form");
  if (!form) return;
  const products = Array.from(form.querySelectorAll('[name="pick"]'));
  const units = form.elements.namedItem("count");
  const summary = form.querySelector(".set-result");
  const submit = form.querySelector("button");
  function update() {
    const list = products.filter(input => input.checked).map(input => input.dataset.pair);
    const qty = units.value && units.validity.valid ? Number(units.value) : null;
    submit.disabled = !list.length;
    summary.textContent = list.length
      ? list.join(", ") + (qty ? " · " + qty.toLocaleString("en-US") + " per model" : "")
      : "Select at least one product to continue.";
    summary.hidden = false;
  }
  form.addEventListener("change", update);
  form.addEventListener("input", update);
  window.addEventListener("pageshow", update);
  update();
})();

(() => {
  const el = id => document.getElementById(id);
  const models = JSON.parse(el("qc-data").textContent);
  const labels = JSON.parse(el("qc-labels").textContent);
  const quote = new URL(el("qc-quote").href);
  const select = el("qc-model");
  const boxes = Array.from(el("qc-steps").querySelectorAll("input"));
  const notes = el("qc-notes");
  const work = new Map();
  let current;
  const ref = el("qc-ref"), date = el("qc-date"), next = el("qc-next");
  const label = key => el("qc-" + key).parentElement.firstChild.textContent.trim();
  const planFields = ["lot", "sampling", "criteria", "owner"].map(key =>
    ({key, label: label(key), input: el("qc-" + key)}));
  const batch = el("qc-batch");
  const batchLabel = batch.textContent;
  function record() {
    if (!current) return;
    const flags = boxes.map(b => b.checked);
    const plan = Object.fromEntries(planFields.map(({key,input}) => [key, input.value]));
    const state = {flags, plan, notes:notes.value, ref:ref.value, date:date.value, next:next.value};
    if (Object.values(plan).some(value => value.trim()) || flags.some(Boolean) || state.notes.trim() || state.ref.trim() || state.date || next.selectedIndex > 0) work.set(current,state);
    else work.delete(current);
    batch.hidden = work.size < 2;
    batch.textContent = batchLabel + " (" + work.size + ")";
  }
  [notes,ref,date,next,...planFields.map(field => field.input)].forEach(input => {
    input.addEventListener("input",record);
    input.addEventListener("change",record);
  });
  const progress = () => {
    el("qc-progress").textContent = labels.progress + " " + boxes.filter(b => b.checked).length + " / " + boxes.length;
  };
  function show(sku) {
    if (!Object.hasOwn(models, sku)) sku = "CH-005";
    record();
    current = select.value = sku;
    const model = models[current];
    const state = work.get(current);
    planFields.forEach(({key,input}) => { input.value = state?.plan[key] || ""; });
    ref.value = state?.ref || "";
    date.value = state?.date || "";
    next.value = state?.next || next.options[0].value;
    notes.value = state?.notes || "";
    boxes.forEach((box, i) => {
      box.checked = state?.flags[i] || false;
      box.nextElementSibling.textContent = model.steps[i];
    });
    el("qc-name").textContent = sku + " · " + model.title;
    el("qc-pic").src = "/assets/details/" + sku.toLowerCase().replace("-", "") + "-close.webp";
    el("qc-pic").alt = model.title;
    el("qc-doc").textContent = model.doc;
    el("qc-detail").href = model.url;
    el("qc-sheet").href = model.sheet || "/assets/details/" + sku + ".pdf";
    quote.searchParams.set("sku", sku);
    el("qc-quote").href = quote.href;
    for (const link of document.querySelectorAll(".loc a")) {
      const url = new URL(link.href);
      url.searchParams.set("sku", sku);
      url.hash = "sample-checklist";
      link.href = url.href;
    }
    progress();
    record();
  }
  select.addEventListener("change", () => {
    show(select.value);
    const url = new URL(location.href);
    url.searchParams.set("sku", current);
    history.replaceState(history.state, "", url);
  });
  boxes.forEach(box => box.addEventListener("change", () => { progress(); record(); }));
  function download(all) {
    record();
    const keys = all ? Array.from(work.keys()) : [current];
    const rows = [
      "PortMotif  |  " + el("sample-checklist").querySelector("h2").textContent,
      labels.prepared + " " + new Date().toISOString().slice(0,10) + " UTC",
      labels.disclaimer
    ];
    keys.forEach(sku => {
      const model = models[sku];
      const state = work.get(sku);
      rows.push("", "------------------------------------------------", sku + "   " + model.title,
        label("ref") + ": " + (state?.ref || "________"),
        label("date") + ": " + (state?.date || "________"),
        label("next") + ": " + (state?.next || next.options[0].value),
        "", labels.plan,
        ...planFields.map(({key,label}) => label + ": " + (state?.plan[key].trim() || "________")),
        "", document.querySelector(".qc-head h3").textContent,
        ...model.steps.map((step,i) => (state?.flags[i] ? "[x] " : "[ ] ") + step),
        "", document.querySelector(".qc-evidence h3").textContent, model.doc,
        "", label("notes"), state?.notes.trim() || "________", "");
    });
    const file = URL.createObjectURL(new Blob(["\ufeff", rows.join("\r\n")], {type:"text/plain;charset=utf-8"}));
    const anchor = document.createElement("a");
    anchor.download = all ? "PortMotif-sample-reviews.txt" : current + "-sample-checklist.txt";
    anchor.href = file;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(file), 1000);
  }
  el("qc-download").addEventListener("click", () => download(false));
  batch.addEventListener("click", () => download(true));
  show(new URLSearchParams(location.search).get("sku"));
  ["model-field", "qc-log", "qc-progress", "qc-download", "qc-note"].forEach(id => el(id).hidden = false);
  notes.parentElement.hidden = false;
})();

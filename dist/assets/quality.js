(() => {
  const el = id => document.getElementById(id);
  const models = JSON.parse(el("qc-data").textContent);
  const select = el("qc-model");
  const boxes = Array.from(el("qc-steps").querySelectorAll("input"));
  const notes = el("qc-notes");
  const work = new Map();
  let current;
  const ref = el("qc-ref"), date = el("qc-date"), next = el("qc-next");
  const planFields = [
    ["lot", "Lot / inspection stage"],
    ["sampling", "Sample size and selection"],
    ["criteria", "Acceptance criteria"],
    ["owner", "Release approver"]
  ].map(([key, label]) => ({key, label, input: el("qc-" + key)}));
  const batch = el("qc-batch");
  function record() {
    if (!current) return;
    const flags = boxes.map(b => b.checked);
    const plan = Object.fromEntries(planFields.map(({key,input}) => [key, input.value]));
    const state = {flags, plan, notes:notes.value, ref:ref.value, date:date.value, next:next.value};
    if (Object.values(plan).some(value => value.trim()) || flags.some(Boolean) || state.notes.trim() || state.ref.trim() || state.date || next.selectedIndex > 0) work.set(current,state);
    else work.delete(current);
    batch.hidden = work.size < 2;
    batch.textContent = "Download all reviews (" + work.size + ")";
  }
  [notes,ref,date,next,...planFields.map(field => field.input)].forEach(input => {
    input.addEventListener("input",record);
    input.addEventListener("change",record);
  });
  const progress = () => {
    el("qc-progress").textContent = boxes.filter(b => b.checked).length + " of " + boxes.length + " reviewed";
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
    next.value = state?.next || "Pending review";
    notes.value = state?.notes || "";
    boxes.forEach((box, i) => {
      box.checked = state?.flags[i] || false;
      box.nextElementSibling.textContent = model.steps[i];
    });
    el("qc-name").textContent = sku + " · " + model.title;
    el("qc-pic").src = "/assets/details/" + sku.toLowerCase().replace("-", "") + "-close.webp";
    el("qc-pic").alt = "Concept detail of " + model.title;
    el("qc-doc").textContent = model.doc;
    el("qc-detail").href = model.url;
    el("qc-sheet").href = "/assets/details/" + sku + ".pdf";
    el("qc-quote").href = "/request-a-quote/?sku=" + sku + "&sample=1&docs=1";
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
      "PortMotif  |  Buyer sample checklist",
      "Prepared " + new Date().toISOString().slice(0,10) + " UTC",
      "A check indicates review only. This worksheet is not a test report or certificate.",
      "A production release requires separate written approval."
    ];
    keys.forEach(sku => {
      const model = models[sku];
      const state = work.get(sku);
      rows.push("", "------------------------------------------------", sku + "   " + model.title,
        "Sample ID / revision: " + (state?.ref || "________"),
        "Review date: " + (state?.date || "________"),
        "Next step: " + (state?.next || "Pending review"),
        "", "PROPOSED INSPECTION PLAN",
        ...planFields.map(({key,label}) => label + ": " + (state?.plan[key].trim() || "________")),
        "", "SAMPLE CHECKS",
        ...model.steps.map((step,i) => (state?.flags[i] ? "[x] " : "[ ] ") + step),
        "", "DOCUMENTS TO REQUEST", model.doc,
        "", "FINDINGS AND FOLLOW-UP", state?.notes.trim() || "________", "");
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

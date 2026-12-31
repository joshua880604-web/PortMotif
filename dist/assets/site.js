const form = document.querySelector("#quote-form");
if (form) {
  const template = document.querySelector("#line-template");
  const lines = document.querySelector("#quote-lines");
  const result = document.querySelector("#quote-result");
  const draft = document.querySelector("#quote-text");
  const status = document.querySelector("#quote-status");
  const emailDraft = document.querySelector("#open-quote-email");

  const reviewHint = document.querySelector("#review-hint");
  function invalidateDraft() {
    result.hidden = true;
    draft.value = "";
    emailDraft.removeAttribute("href");
  }

  let refreshReview;
  const summary = document.querySelector("#line-summary");
  const pasteHelp = document.querySelector("#quote-paste");
  function summarize() {
    const rows = Array.from(lines.children);
    let pending = 0, units = 0;
    rows.forEach((row, i) => {
      const sku = row.querySelector("select").value;
      const n = Number(row.querySelector('input[name="quantity"]').value);
      const remove = row.querySelector(".remove-line");
      remove.setAttribute("aria-label", "Remove line " + (i + 1) + (sku ? " (" + sku + ")" : ""));
      if (!sku || (sku === "CUSTOM" && !row.querySelector('[name="variant"]').value.trim()) || !Number.isInteger(n) || n < 1 || n > 999999999) pending++;
      else units += n;
    });
    const count = rows.length;
    summary.textContent = count + (count === 1 ? " product line" : " product lines") +
      (pending ? " · Complete product details and quantity for " + pending + (pending === 1 ? " line." : " lines.")
               : " · " + units.toLocaleString("en-US") + (units === 1 ? " unit total" : " units total"));
  }

  function syncRows() {
    invalidateDraft();
    summarize();
    refreshReview?.();
    lines.querySelectorAll(".remove-line").forEach(button => {
      button.disabled = lines.children.length === 1;
    });
  }

  function addLine(sku, variant = "", quantity, packaging = "", after = null, batch = false, program = "") {
    const fragment = template.content.cloneNode(true);
    const row = fragment.firstElementChild;
    const select = row.querySelector("select");
    if (Array.from(select.options).some(option => option.value === sku)) select.value = sku;
    if (quantity) row.querySelector('input[name="quantity"]').value = String(quantity);
    const notes = row.querySelector('[name="variant"]');
    const pack = row.querySelector('[name="casepack"]');
    const packsBySku = new Map([[select.value, packaging]]);
    pack.addEventListener("input", () => packsBySku.set(select.value, pack.value));
    const variantsBySku = new Map([[select.value, variant]]);
    const preview = row.querySelector(".rfq-model");
    const duplicate = row.querySelector(".add-variant");
    duplicate.addEventListener("click", () => {
      if (!select.value) return;
      // Keep the specification and packing editable. Never double the unit count.
      const copy = addLine(select.value, notes.value, null, pack.value, row, false, row.querySelector("[name=orderMode]").value).closest(".quote-line");
      copy.querySelector('[name="variant"]').select();
      copy.querySelector('[name="variant"]').dispatchEvent(new Event("input", {bubbles:true}));
    });
    const checkSpec = () => notes.setCustomValidity(select.value === "CUSTOM" && !notes.value.trim()
      ? "Describe the custom product or give a drawing reference." : "");
    notes.addEventListener("input", checkSpec);
    function updateVariant() {
      const custom = select.value === "CUSTOM";
      notes.required = custom;
      row.querySelector(".spec-caption").textContent = custom ? "Product description or drawing reference" : "Variant or specification (optional)";
      const chosen = select.selectedOptions[0];
      preview.hidden = !chosen.dataset.path;
      if (!preview.hidden) {
        preview.querySelector("img").src = chosen.dataset.photo;
        preview.querySelector("strong").textContent = chosen.textContent;
        const details = preview.querySelector("a");
        details.href = chosen.dataset.path;
        details.setAttribute("aria-label","View specifications for " + select.value + " in a new tab");
        duplicate.setAttribute("aria-label","Add another variant of " + select.value);
      }
      notes.placeholder = select.selectedOptions[0].dataset.hint || "Model, color or other requirements";
      pack.value = packsBySku.get(select.value) || "";
      notes.value = variantsBySku.get(select.value) || "";
      checkSpec();
    }
    updateVariant();
    window.pmMOQ.bind(row, program);
    notes.addEventListener("input", () => variantsBySku.set(select.value, notes.value));
    select.addEventListener("change", updateVariant);
    row.querySelector(".remove-line").addEventListener("click", () => {
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      syncRows();
      flagChange();
      next?.querySelector("select").focus();
    });
    if (after) after.after(fragment);
    else lines.append(fragment);
    if (!batch) syncRows();
    return select;
  }

  const {params,restore} = window.pmBrief;
  const pair = params.get('paired');
  const paired = pair && params.getAll('sku').length === 2 && params.getAll('sku').includes(pair);
  const projectNotes = new Map(Object.entries({
    "iphone-project": "USB-C chargers for iPhone projects. Confirm target devices, plug, output profiles, sample terms and minimums. Quote adapters, cables and packing separately.",
    "clear-cases": "Clear TPU cases. Confirm each mold and minimum quantity separately. Quote individual model labels.",
    "assortment": "Mixed accessory order. Please quote each item, kit assembly and packaging separately, with minimums by model.",
    "education": "School iPad cases. Please confirm model fit, sample terms, minimums by device and options for classroom labels.",
    "private-label": "Private label phone cases. Please quote case, decoration and packaging separately, including minimums per design, setup charges and sample terms.",
    "branded-cables": "Custom charging cables. Please confirm available logo areas, minimums by length and color, sample charges and packaging options.",
    "branded-chargers": "Custom phone chargers. Please confirm the print area, plug version, artwork proof, setup charges, sample terms and minimums by model.",
    "kit": "Charger and cable kit. Please quote the adapter, cable and shared packaging separately. Confirm plug options, output profiles and available compliance documents for the selected models."
}));
  const notesField = form.elements.namedItem("requirements");
  const termsCheck = document.querySelector("#written-terms");
  if (params.get("terms") === "review") termsCheck.checked = true;
  const project = params.get("project");
  const brandingOptions = new Map(Object.entries({
    "iphone-project": {"shared":"One box per set","separate":"Separate packs","sleeve":"Branded sleeve"},
    "education": {
        "school": "School logo",
        "asset": "Individual asset labels",
        "both": "Logo and asset labels",
        "plain": "No branding"
    },
    "private-label": {
        "print": "Logo or artwork on case",
        "pack": "Branded packaging only",
        "both": "Case and packaging"
    },
    "branded-chargers": {
        "housing": "Logo on charger housing",
        "pack": "Branded packaging only",
        "both": "Logo on charger and packaging"
    },
    "branded-cables": {
        "shell": "Logo on connector or reel", "none": "No branding",
        "band": "Logo on cable tie or band",
        "pack": "Branded packaging only"
    }
}));
  const choices = brandingOptions.get(project);
  const choice = params.get("branding");
  const selected = choices && Object.hasOwn(choices, choice) ? choices[choice] : "";
  const examples = new Map(Object.entries({
  "clear": {"project":"clear-cases","rows":[["PC-002","iPhone 15",150],["PC-002","iPhone 16",100]],"note":"Please separate the two batches by model and check the barcode for each."},
  "iphone": {"project":"iphone-project","rows":[["CH-001","US plug",220],["CB-003","1 m",200]],"note":"Pack 200 adapter and cable sets and 20 extra adapters separately."},
  "cases": {
    "project": "private-label",
    "rows": [
      [
        "PC-006",
        "iPhone 17",
        180
      ],
      [
        "PC-006",
        "iPhone 17 Pro",
        120
      ]
    ],
    "note": "Please check mold availability for both phones and provide a separate artwork proof and model label for each."
  },
  "schools": {
    "project": "education",
    "rows": [
      [
        "TA-005",
        "iPad mini 6",
        80
      ],
      [
        "TA-004",
        "iPad 10th generation",
        40
      ]
    ],
    "note": "Please quote one sample of each case for a charging cart fit check. I will confirm device A-numbers before ordering."
  },
  "chargers": {
    "project": "branded-chargers",
    "rows": [
      [
        "CH-003",
        "US plug",
        300
      ],
      [
        "CB-003",
        "1 m",
        300
      ]
    ],
    "note": "Please quote kits with one charger and one cable in each, a logo on the adapter and a shared printed sleeve."
  },
  "cables": {
    "project": "branded-cables",
    "rows": [
      [
        "CB-003",
        "1 m, USB-C to USB-C",
        300
      ],
      [
        "CB-005",
        "1 m, USB-A to USB-C",
        200
      ]
    ],
    "note": "Please use one logo on both sleeves and a different connector label for each type."
  },
  "mixed": {
    "project": "assortment",
    "rows": [
      [
        "CH-003",
        "US plug",
        100
      ],
      [
        "CB-003",
        "1 m",
        120
      ],
      [
        "PC-002",
        "iPhone 17",
        40
      ]
    ],
    "note": "Pack one cable with each adapter. Pack the remaining cables and phone cases separately."
  }
}));
  function readProgram() {
    if (project || params.has("sku") || !params.has("program")) return null;
    const offers = {
      "promo": {
        "note": "Promotional phone accessories. Quote each product separately and confirm imprint area, setup fees, minimums and sample timing by design.",
        "items": {
          "cable": [
            "Braided USB-C cable",
            [
              [
                "CB-003",
                "1 m, USB-C to USB-C, 60W"
              ]
            ]
          ],
          "case": [
            "Custom printed phone case",
            [
              [
                "PC-006",
                "Confirm iPhone model and artwork revision"
              ]
            ]
          ],
          "adapter": [
            "Mini GaN wall charger",
            [
              [
                "CH-003",
                "US plug requested, 30W"
              ]
            ]
          ]
        }
      },
      "kits": {
        "note": "Custom charging kits. Pack one adapter and one cable per kit. Quote the components, shared packaging and assembly separately. Confirm plug, output profiles and minimums.",
        "items": {
          "essential": [
            "Essential charging kit",
            [
              [
                "CH-001",
                "US plug, 20W USB-C PD"
              ],
              [
                "CB-003",
                "1 m, USB-C to USB-C, 60W"
              ]
            ]
          ],
          "fast": [
            "Fast charging kit",
            [
              [
                "CH-003",
                "US plug requested, 30W GaN"
              ],
              [
                "CB-003",
                "1 m, USB-C to USB-C, 60W"
              ]
            ]
          ],
          "business": [
            "Business charging kit",
            [
              [
                "CH-005",
                "US plug requested, 65W total, confirm shared output"
              ],
              [
                "CB-002",
                "100W USB-C, 5A, confirm length"
              ]
            ]
          ],
          "premium": [
            "Premium charging kit",
            [
              [
                "CH-006",
                "US plug requested, 100W total, confirm output by port"
              ],
              [
                "CB-004",
                "1 m, USB-C to USB-C, up to 240W"
              ]
            ]
          ]
        }
      },
      "gifts": {
        "note": "Corporate tech gifts. Pack one of each item per gift. Please quote the items, decoration, assembly and gift packaging separately, with minimums and sample lead time.",
        "items": {
          "tablet": [
            "Field team tablet set",
            [
              [
                "TA-001",
                "PU folio, confirm iPad A-number"
              ],
              [
                "TA-003",
                "USB-C stylus, verify iPad and app compatibility"
              ]
            ]
          ],
          "welcome": [
            "Employee welcome set",
            [
              [
                "CH-003",
                "US plug requested, 30W GaN"
              ],
              [
                "CB-003",
                "1 m, USB-C to USB-C, 60W"
              ]
            ]
          ],
          "client": [
            "Client presentation set",
            [
              [
                "CH-005",
                "US plug requested, check power split"
              ],
              [
                "CB-002",
                "USB-C to USB-C, 100W, confirm length"
              ]
            ]
          ]
        }
      }
    };
    const key = params.get("program");
    if (!Object.hasOwn(offers, key)) return null;
    const offer = offers[key];
    const selected = [...new Set(params.getAll("pick"))];
    const count = params.get("count");
    if (!selected.length || (key !== "promo" && selected.length !== 1) ||
        !selected.every(id => Object.hasOwn(offer.items, id)) || !/^[1-9][0-9]{0,8}$/.test(count)) return null;
    const choices = selected.map(id => offer.items[id]);
    const logo = new Map([
      ["product", "Product logo"], ["pack", "Branded packaging only"],
      ["both", "Logo on product and packaging"], ["check", "Compare logo positions"]
    ]).get(params.get("imprint"));
    const pack = new Map([
      ["box", "Fitted box"], ["sleeve", "Printed sleeve"], ["compare", "Compare box and sleeve"]
    ]).get(params.get("pack"));
    const color = (params.get("color") || "").trim().replace(/\s+/g, " ").slice(0,80);
    const sampleOrder = new Map([
      ["promo/cable", "Place the logo on the cable band and confirm the printable area."],
      ["kits/business", "Check the adapter logo and outer box artwork on a packed sample."],
      ["gifts/tablet", "Confirm tablet fit and stylus support in the intended app before sampling."]
    ]);
    const note = [
      offer.note,
      params.get("demo") === "1" && sampleOrder.get(key + "/" + selected.join(",")),
      color && "Color or finish: " + color,
      "Selection: " + choices.map(item => item[0]).join(", "),
      logo && "Branding: " + logo,
      pack && "Packaging: " + pack,
      params.get("proof") === "1" && "Include sample costs and timing."
    ].filter(Boolean).join("\n");
    return {items: choices.flatMap(item => item[1]), count: Number(count), note};
  }
  const order = readProgram();

  const products = params.getAll("sku");
  const variants = params.getAll("variant");
  const example = examples.get(params.get("example"));
  const useExample = example && project === example.project &&
    products.length === example.rows.length &&
    example.rows.every(([sku, variant], i) => products[i] === sku && variants[i] === variant);
  if (useExample || (order && params.get("demo") === "1")) document.querySelector("#example-notice").hidden = false;
  const options = template.content.querySelector("select").options;
  const validProducts = new Set(Array.from(options, option => option.value).filter(Boolean));
  const fromDetail = products.length === 1 && validProducts.has(products[0]) && !project && !useExample;
  const units = (fromDetail || paired) && params.get("units");
  const quantity = units && /^[1-9][0-9]{0,8}$/.test(units) ? Number(units) : null;
  const extras = fromDetail || paired ? [
    params.get("sample") === "1" && "Please quote a sample and its lead time.",
    params.get("docs") === "1" && "Please list available compliance documents for this model.",
    params.get("oem") === "1" && "Please include logo and packaging options with minimum quantities."
  ] : [];
  const runDays = params.get("days");
  const capacityRequest = fromDetail && quantity && params.get("source") === "capacity" &&
    /^[1-9]\d{0,2}$/.test(runDays) && Number(runDays) <= 365;
  function productionTarget(model, count) {
    const span = runDays + (runDays === "1" ? " production day" : " production days");
    if (!model || !count) return "Please check capacity for the requested items over " + span + ".";
    const rate = Math.ceil(count / Number(runDays));
    return "Please check capacity for " + model + " over " + span + ". The daily target is " +
      rate + (rate === 1 ? " unit per day" : " units per day") + " (rounded up).";
  }
  let targetNote = capacityRequest ? productionTarget(products[0], quantity) : "";
  if (targetNote) {
    extras.push(targetNote,
      "Please confirm the earliest available start, material lead time, inspection and packing dates, and whether split deliveries are needed.");
  }
  const isCustom = fromDetail && params.get("brief") === "custom";
  const customFields = [];
  let companion = null;
  if (isCustom) {
    const decoration = new Map([
      ["product", "Product only"], ["package", "Packaging only"],
      ["both", "Product and packaging"]
    ]).get(params.get("decoration"));
    const packing = new Map([
      ["box", "Retail box"], ["sleeve", "Printed sleeve"],
      ["label", "Label or insert"], ["bulk", "Bulk packing"]
    ]).get(params.get("packing"));
    const briefText = (key, length) => (params.get(key) || "").replace(/\s+/g, " ").trim().slice(0, length);
    const color = briefText("shade", 80);
    const placement = briefText("placement", 100);
    customFields.push(
      "Private label request for " + products[0] + ". Please confirm minimums, setup costs and production lead time.",
      decoration && "Branding: " + decoration,
      color && "Color or finish: " + color,
      placement && "Logo placement and size: " + placement,
      packing && "Packaging: " + packing
    );
    const revision = briefText("revision",48);
    if (revision) customFields.push("Artwork revision: " + revision);
    if (params.get("proof") === "1") customFields.push("Please include an artwork proof showing print area and dimensions.");
    if (params.get("packed") === "1") customFields.push("Please provide packed sample photos and proposed carton markings.");
    const perCarton = params.get("caseQty");
    if (/^[1-9]\d{0,4}$/.test(perCarton)) {
      const count = quantity ? Math.ceil(quantity / Number(perCarton)) : 0;
      const last = quantity % Number(perCarton);
      customFields.push("Target retail packs per carton: " + perCarton +
        (count ? ". Estimated cartons for " + quantity + " finished packs: " + count + (last ? ", with " + last + " in the final carton" : "") : "") +
        ". Please confirm outer dimensions and gross weight.");
    }
    const kit = params.get("kit");
    if (products[0].startsWith("CH-") && kit === "high") {
      companion = ["CB-002", "100W USB-C, please confirm length"];
    } else if (["CH-001", "CH-003", "CH-004"].includes(products[0]) && (kit === "short" || kit === "long")) {
      companion = ["CB-003", kit === "short" ? "1 m" : "2 m"];
    }
    if (companion) customFields.push("Pack one cable with each charger. Quote both items, shared packaging and assembly separately. Please check the charging profiles for this kit.");
  }
  const packCode = params.get("casepack");
  const shownPacks = new Map([
    ["TA-002", "Mailer with a fitted insert and paper band"],
    ["PC-006", "Retail carton with a paper band and model label"],
    ["CH-001", "Paper tray with printed sleeve for the adapter alone"]
  ]);
  const singlePack = new Map([
    ["bulk", "Bulk packing"], ["plain", "Plain retail box"],
    ["print", "Branded retail box"], ["compare", "Compare plain and branded retail box costs"],
    ["shown", shownPacks.get(products[0])]
  ]);
  const kitPack = project === "kit" && products.join(",") === "CH-003,CB-003" && packCode === "paired";
  const packRequests = kitPack
    ? ["Shared two-piece box with a fitted insert", "Paper band around the coil, in the same box as the adapter"]
    : fromDetail && !isCustom ? [singlePack.get(packCode)] : [];
  const projectForms = ['branded-cables','branded-chargers','education','iphone-project','private-label'];
  const configured = projectForms.includes(project) && !useExample && params.get('configure') === '1';
  const field = key => (params.get(key) || '').replace(/[\u0000-\u001f\u007f]+/g,' ').trim().slice(0,60);
  const projectPack = configured && project === 'branded-cables'
    ? new Map([['sleeve','Printed paper sleeve'],['carton','Branded retail box'],['bulk','Bulk packing']]).get(params.get('wrap')) : '';
  const brief = [];
  if(window.pmBrief.take && params.get('cableNotes')) brief.push(params.get('cableNotes').slice(0,1700));
  if (configured && project === 'branded-cables' && field('braid')) brief.push('Requested cable color: ' + field('braid'));
  if (configured && project === 'iphone-project' && field('device')) brief.push('Target devices: ' + field('device'));
  if (configured && params.get('sample') === '1') brief.push('Please quote sample costs and timing before the production order.');
  if (paired && params.get('buyerSpec') && variants[products.indexOf(pair)]) {
    brief.push(pair + ' — ' + variants[products.indexOf(pair)]);
  }
  function requestedLine(sku, index) {
    let qty = useExample ? example.rows[index][2] : quantity;
    let spec = variants[index]?.slice(0,180) || '';
    if (configured || (!project && params.get('source') === 'comparison')) {
      const count = params.get('units-' + sku);
      if (/^[1-9][0-9]{0,8}$/.test(count)) qty = Number(count);
    }
    if (configured) {
      const length = params.get('length-' + sku);
      if (sku.startsWith('CB-') && (length === '1' || length === '2' || (sku === 'CB-004' && length === '1.5'))) {
        spec = length + ' m';
      }
      if (['CB-001','CB-002'].includes(sku) && field('length-'+sku)) {
        spec = field('length-'+sku);
      }
      const acceptsModel = (project === 'education' && sku.startsWith('TA-')) ||
        (project === 'private-label' && sku.startsWith('PC-'));
      if (acceptsModel && field('model-' + sku)) {
        spec = field('model-' + sku);
      }
    }
    if (paired && sku===pair) {
      spec = params.get('buyerSpec') || spec;
      return [sku, spec, qty, packCode==='shown' ? shownPacks.get(sku) : singlePack.get(packCode)];
    }
    return [sku, spec, qty, projectPack || packRequests[index]];
  }

  const shipment = params.has("freight") ? shipmentEstimate(params) : null;
  if (!notesField.value) {
    notesField.value = [shipment && shipment.note, order && order.note, (project==='branded-cables' && ['none','pack'].includes(choice) ? 'Please confirm minimums by length and color, sample charges and packaging options for cables without a logo on the product.' : projectNotes.get(project)), selected && "Branding preference: " + selected, useExample && example.note, ...customFields, ...extras, ...brief]
      .filter(Boolean).join("\n");
  }
  products.slice(0, validProducts.size).forEach((sku, index) => {
    if (!validProducts.has(sku)) return;
    if (window.pmBrief.take && params.get("source")==="moq") {
      const n = params.getAll("moqUnits")[index];
      addLine(sku, variants[index]?.slice(0,180), /^[1-9][0-9]{0,8}$/.test(n) ? n : "", "", null, false, params.getAll("moqMode")[index]);
    } else {
      const branded = configured && project==='branded-cables';
      const type = branded ? window.pmMOQ.mode(['shell','band'].includes(choice)?'logo':(['pack','none'].includes(choice)?'standard':''),params.get('wrap')==='carton'?'print':'') : (fromDetail || (paired && sku===pair)) ? window.pmMOQ.mode(params.get("decoration"),packCode) : "";
      addLine(...requestedLine(sku, index),null,false,type);
    }
  });
  if (order) {
    for (const [sku, variant] of order.items) addLine(sku, variant, order.count);
  }
  if (companion) addLine(companion[0], companion[1], quantity);
  if (restore) {
    for (const x of restore.items) addLine(x.sku,x.variant,x.qty,x.pack,null,true,x.program);
    syncRows();
    notesField.value = restore.notes;
  }
  if (!lines.children.length) addLine();
  const initialNotes = notesField.value;
  const selectionKey = () => Array.from(lines.children, row =>
    [row.querySelector("select").value, row.querySelector('[name="quantity"]').value,
     row.querySelector('[name="variant"]').value, row.querySelector('[name="casepack"]').value, row.querySelector('[name=orderMode]').value]);
  const startingLines = JSON.stringify(selectionKey());
  function updateProductionTarget() {
    // Only replace the generated line. Preserve any additional buyer instructions.
    if (!targetNote || !notesField.value.split("\n").includes(targetNote)) return;
    const row = lines.children.length === 1 && lines.firstElementChild;
    const next = productionTarget(row && row.querySelector("select").value,
      row && row.querySelector('[name="quantity"]').valueAsNumber);
    if (targetNote === next) return;
    notesField.value = notesField.value.split("\n").map(line => line === targetNote ? next : line).join("\n");
    targetNote = next;
  }
  function flagChange() {
    updateProductionTarget();
    const changed = initialNotes && notesField.value === initialNotes && JSON.stringify(selectionKey()) !== startingLines;
    reviewHint.hidden = !changed;
    reviewHint.textContent = changed ? "Your product lines changed. Check that the quantities, models and packing instructions in the notes still match." : "";
  }
  form.addEventListener("change",flagChange);
  form.addEventListener("input", event => {
    invalidateDraft();
    if (event.target.id === "paste-input") return;
    if (lines.contains(event.target)) refreshReview();
    if (event.target.name === "sku" || event.target.name === "quantity" || event.target.name === "variant") summarize();
    flagChange();
  });
  form.addEventListener("change", event => {
    invalidateDraft();
    if (event.target.id === "paste-input") return;
    if (event.target.name === "sku") refreshReview();
  });
  document.querySelector("#add-custom").addEventListener("click", () => {
    const empty = Array.from(lines.children).find(row =>
      [...row.querySelectorAll("input,select,textarea")].every(field => !field.value && !field.validity.badInput));
    const select = empty ? empty.querySelector("select") : addLine("CUSTOM");
    select.value = "CUSTOM";
    select.dispatchEvent(new Event("change", {bubbles:true}));
    summarize();
    select.closest(".quote-line").querySelector('[name="variant"]').focus();
  });
  document.querySelector("#add-line").addEventListener("click", () => { addLine().focus(); flagChange(); });

  // Spreadsheet rows stay in memory until explicitly added. Clipboard content
  // is always rendered as text and never treated as HTML or a formula.
  function setupLineReview() {
    const get = id => document.getElementById(id);
    const paste = get("paste-products");
    const input = get("paste-input");
    const preview = get("paste-preview");
    const message = get("paste-status");
    const apply = get("apply-rows");
    const review = get("quote-review");
    const matchHint = get("match-hint");
    const added = get("added-rows");
    const names = new Map(Array.from(options, option => [option.value, option.textContent]));
    const format = n => n.toLocaleString("en-US");
    const key = ([sku, , variant, pack, program = ""]) =>
      JSON.stringify([sku, variant, pack, program].map(value => value.trim().replace(/\s+/g, " ").toLowerCase()));
    let checked;
    let example = false;

    function lineItem(values, index, note, editRow) {
      const [sku, qty, variant, pack] = values;
      const item = document.createElement("li");
      const info = document.createElement("div");
      const heading = document.createElement("strong");
      heading.textContent = (index + 1) + ". " + (sku ? names.get(sku) : "Choose a model");
      info.append(heading);
      for (const text of [editRow && window.pmMOQ.line(editRow), variant.trim(), pack.trim() && "Pack · " + pack.trim()]) {
        if (!text) continue;
        const line = document.createElement("span");
        line.textContent = text;
        info.append(line);
      }
      if (note) {
        const flag = document.createElement("span");
        flag.className = "line-flag";
        flag.textContent = note;
        info.append(flag);
      }
      const amount = document.createElement("div");
      amount.className = "review-qty";
      amount.textContent = Number.isInteger(Number(qty)) && Number(qty) >= 1 && Number(qty) <= 999999999 ? "× " + format(Number(qty)) : "Check qty";
      if (editRow) {
        const edit = document.createElement("button");
        edit.type = "button";
        edit.className = "text-button";
        edit.textContent = "Edit";
        edit.setAttribute("aria-label", "Edit line " + (index + 1) + " " + sku);
        edit.addEventListener("click", () => {
          const target = editRow.querySelector(!sku ? "select" : !qty ? '[name="quantity"]' : '[name="variant"]');
          target.focus({preventScroll:true});
          target.scrollIntoView({block:"center"});
        });
        amount.append(edit);
      }
      item.append(info,amount);
      return item;
    }

    function showReview() {
      const rows = selectionKey();
      review.hidden = rows.length < 2;
      if (review.hidden) review.open = false;
      const seen = new Map();
      const entries = [];
      let repeated = 0;
      rows.forEach((values, index) => {
        const identity = key(values);
        const match = values[0] && seen.get(identity);
        if (match) repeated++;
        else seen.set(identity, index + 1);
        if (review.open) entries.push(lineItem(values,index,match ? "Same model, specification and pack as line " + match + "." : "",lines.children[index]));
      });
      review.querySelector("summary").textContent = "Review all product lines" +
        (repeated ? " · " + repeated + (repeated === 1 ? " possible repeat" : " possible repeats") : "");
      matchHint.hidden = !repeated;
      matchHint.textContent = repeated ? "Check repeated versions before sending. Quantities stay on separate lines." : "";
      get("review-lines").replaceChildren(...entries);
    }

    function resetPreview() {
      checked = null;
      preview.hidden = true;
      get("paste-list").replaceChildren();
      message.textContent = "";
      const pending = Boolean(input.value.trim());
      get("try-rows").hidden = pending;
      get("clear-rows").hidden = !pending;
      input.setCustomValidity(pending ? "Preview and add these rows or clear the paste before preparing a draft." : "");
    }
    function checkRows() {
      invalidateDraft();
      resetPreview();
      const raw = input.value.split(/\r?\n/);
      const parsed = [];
      const issues = [];
      const seen = new Map();
      const existing = selectionKey();
      existing.forEach((values,i) => { if (values[0]) seen.set(key(values),"existing line " + (i+1)); });
      let first = true;
      for (const [i,line] of raw.entries()) {
        if (!line.trim()) continue;
        const fields = line.split("\t").map(cell => cell.trim());
        const [code, qty = "", variant = "", pack = ""] = fields;
        const sku = code.toUpperCase();
        if (first && sku === "SKU" && /^(qty|quantity)$/i.test(qty) && fields.length <= 4) {
          if ((variant && !/^(variant|specification|specs?)$/i.test(variant)) ||
              (pack && !/^(pack|packaging|packaging request)$/i.test(pack))) {
            message.textContent = "Use SKU, Quantity, Specification and Packaging in that order, or paste just the data rows.";
            return;
          }
          first = false;
          continue;
        }
        first = false;
        let issue;
        if (fields.length < 2 || fields.length > 4) issue = "Use 2 to 4 tab-separated columns.";
        else if (sku === "CUSTOM" && !variant.trim()) issue = "Enter a description in the specification column for a custom product.";
        else if (!validProducts.has(sku)) issue = "Use a PortMotif model code such as CH-003.";
        else if (!/^[1-9]\d{0,8}$/.test(qty)) issue = "Enter a whole quantity from 1 to 999999999 without separators.";
        else if (variant.length > 180 || pack.length > 160) issue = "Keep the specification within 180 characters and packaging within 160.";
        if (issue) issues.push("Row " + (i+1) + " — " + issue);
        else {
          const values = [sku, qty, variant, pack];
          const identity = key(values);
          const match = seen.get(identity);
          parsed.push({values, note:match ? "Same version as " + match + ". Both lines will be kept." : ""});
          if (!match) seen.set(identity,"pasted row " + (i+1));
        }
        if (parsed.length + issues.length > 120) {
          message.textContent = "Paste up to 120 product rows at a time.";
          return;
        }
      }
      if (issues.length || !parsed.length) {
        message.textContent = issues.length ? issues.slice(0,5).join("\n") + (issues.length > 5 ? "\nAdditional rows need correction." : "") : "Paste at least one model and quantity.";
        return;
      }
      const total = parsed.reduce((n,x) => n + Number(x.values[1]),0);
      const count = parsed.length;
      const matches = parsed.filter(x => x.note).length;
      message.textContent = (example ? "Example only. " : "") + count + (count === 1 ? " line" : " lines") + " · " + format(total) +
        (total === 1 ? " item" : " items") + (matches ? " · Check repeated versions below." : "");
      get("paste-list").replaceChildren(...parsed.map((x,i) => lineItem(x.values,i,x.note)));
      checked = {rows:parsed, snapshot:JSON.stringify(existing), text:input.value};
      apply.textContent = "Add " + count + (count === 1 ? " line" : " lines") + " to request";
      preview.hidden = false;
    }
    input.addEventListener("input", () => { if (!input.value.trim()) example = false; resetPreview(); });
    input.addEventListener("invalid", () => {
      paste.open = true;
      message.textContent = input.validationMessage;
    });
    get("preview-rows").addEventListener("click", checkRows);
    get("try-rows").addEventListener("click", () => {
      if (input.value.trim()) return;
      input.value = "SKU\tQuantity\tSpecification\tPackaging\nCH-003\t100\tUS plug\tPlain box\nCB-003\t100\t1 m, USB-C to USB-C\tPaper band\nCB-003\t20\t2 m, USB-C to USB-C\tSpare cables";
      example = true;
      checkRows();
    });
    get("clear-rows").addEventListener("click", () => {
      input.value = "";
      example = false;
      resetPreview();
      input.focus();
    });
    apply.addEventListener("click", () => {
      if (!checked || checked.snapshot !== JSON.stringify(selectionKey()) || checked.text !== input.value) {
        checkRows();
        if (checked) message.textContent = "The list changed. Review the updated preview. " + message.textContent;
        return;
      }
      const rows = checked.rows;
      const empty = Array.from(lines.children).filter(row =>
        Array.from(row.querySelectorAll("input,select,textarea")).every(field => !field.value && !field.validity.badInput));
      empty.forEach(row => row.remove());
      for (const {values:[sku,qty,variant,pack]} of rows) addLine(sku,variant,qty,pack,null,true);
      if (example) get("example-notice").hidden = false;
      example = false;
      input.value = "";
      resetPreview();
      paste.open = false;
      syncRows();
      review.open = rows.length <= 12 && lines.children.length > 1;
      lines.dispatchEvent(new Event("input",{bubbles:true}));
      added.textContent = rows.length + (rows.length === 1 ? " line added." : " lines added.") + " Review the quantities before preparing your draft.";
      added.focus();
    });
    review.addEventListener("toggle",showReview);
    resetPreview();
    showReview();
    return () => {
      added.textContent = "";
      showReview();
    };
  }

  refreshReview = setupLineReview();
  function openPaste() {
    if (location.hash === "#paste-products") document.getElementById("paste-products").open = true;
  }
  window.addEventListener("hashchange",openPaste);
  openPaste();
  document.getElementById("edit-lines").addEventListener("click", () => {
    const review = document.getElementById("quote-review");
    if (review.hidden) {
      lines.querySelector("select").focus();
    } else {
      review.open = true;
      review.querySelector("summary").focus();
      review.scrollIntoView({block:"start"});
    }
  });

  function projectDetails(data) {
    return [["application","Application"],["revision","Part or drawing revision"],
      ["stage","Project stage"],["target","Target delivery date"],
      ["annual","Estimated annual volume (units)"],["budget","Target budget (unit or total)"],
      ["certs","Required certifications or reports"],
      ...(form.querySelector('.co-quote:not([hidden])') ? [["cableUse","Cable project"],["cableDevices","Adapter and device ports"],["cableMark","Logo location"],["cableQuote","Price breakdown"]] : [])]
      .filter(([key]) => data.get(key)?.trim())
      .map(([key, label]) => label + ": " + data.get(key).trim());
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    updateProductionTarget();
    const data = new FormData(form);
    const requests = Array.from(lines.children, row => {
      const option = row.querySelector("select").selectedOptions[0];
      const product = option.textContent;
      const quantity = row.querySelector('input[name="quantity"]').valueAsNumber;
      const variant = row.querySelector('[name="variant"]').value.trim();
      const packaging = row.querySelector('[name="casepack"]').value.trim();
      return `- ${product} × ${quantity}${variant ? " — " + variant : ""}` + (window.pmMOQ.line(row) ? "\n  " + window.pmMOQ.line(row) : "") + (packaging ? "\n  Packaging requested: " + packaging : "");
    });
    draft.value = [
      "Request for quotation - made-to-order production",
      ...(data.get("contact")?.trim() ? [`Name: ${data.get("contact").trim()}`] : []),
      `Company: ${data.get("company")}`,
      `Work email: ${data.get("email")}`,
      ...(data.get("market")?.trim() ? [`Destination: ${data.get("market").trim()}`] : []),
      "",
      "Products",
      ...requests,
      "",
      "Specifications or packaging requirements",
      ...projectDetails(data),
      ...(data.get("reviewBrief") ? [data.get("reviewBrief")] : []),
      ...(data.has("nda") ? ["Please arrange an NDA before we exchange confidential materials."] : []),
      ...Array.from(document.querySelector("#rfq-files").files, file => "Supporting file: " + file.name.replace(/[\r\n]/g," ")),
      "Please confirm the minimum quantity, sample terms and production lead time for each version.",
      ...(data.get("requirements").trim() ? [data.get("requirements").trim()] : []),
      ...(termsCheck.checked ? ["", "Please confirm in writing for each version:",
        "- Sample fees, freight, credit conditions and production lead time after approval.",
        "- Payment method, currency, fees and milestones.",
        "- Inspection plan, document coverage and release criteria.",
        "- Warranty start, exclusions, claim deadlines and return freight responsibility."] : []),
    ].join("\n");
    const recipient = form.dataset.quoteRecipient;
    const subject = encodeURIComponent("PortMotif OEM production RFQ");
    const prefix = `mailto:${recipient}?subject=${subject}`;
    const encoded = `${prefix}&body=${encodeURIComponent(draft.value.replace(/\n/g, "\r\n"))}`;
    const withFiles = document.querySelector("#rfq-files").files.length > 0;
    const hasBody = !withFiles && encoded.length <= 1900;
    emailDraft.hidden = !hasBody;
    pasteHelp.textContent = withFiles
      ? "Download the email draft to include your files. Open it in a compatible email app and review the attachments before sending."
      : "This request is too long for an email link. Download the full email draft or copy the text into your email app.";
    const download = result.querySelector("[data-draft-file]");
    download.textContent = withFiles ? "Download email with files (.eml)" : "Download email file (.eml)";
    download.className = hasBody ? "text-button" : "button";
    const actions = result.querySelector(".actions");
    if (hasBody) actions.append(download);
    else actions.prepend(download);
    emailDraft.href = hasBody ? encoded : prefix;
    emailDraft.textContent = "Open email draft";
    emailDraft.classList.toggle("secondary", !hasBody);
    document.querySelector("#copy-quote").classList.add("secondary");
    result.hidden = false;
    pasteHelp.hidden = hasBody;
    status.textContent = "";
    draft.setAttribute("aria-describedby", hasBody ? "quote-status" : "quote-paste quote-status");
    draft.focus();
  });

  const printBtn = document.querySelector("#print-request");
  printBtn.addEventListener("click", () => {
    if (result.hidden || !draft.value) return;
    const paper = document.querySelector(".rfq-paper");
    const values = new FormData(form);
    paper.querySelector(".paper-contact").textContent = [values.get("company").trim(), values.get("contact").trim(),
      values.get("email").trim(), values.get("market").trim()].filter(Boolean).join("   ·   ");
    const body = paper.querySelector("tbody");
    body.replaceChildren();
    for (const row of lines.children) {
      const tr = document.createElement("tr");
      const variant = row.querySelector('[name="variant"]').value.trim();
      const packing = row.querySelector('[name="casepack"]').value.trim();
      for (const value of [row.querySelector("select").selectedOptions[0].textContent,
        [window.pmMOQ.line(row), variant, packing && "Pack: " + packing].filter(Boolean).join("\n") || "To confirm",
        row.querySelector('[name="quantity"]').valueAsNumber]) {
        const cell = document.createElement("td");
        cell.textContent = value;
        tr.append(cell);
      }
      body.append(tr);
    }
    paper.querySelector(".paper-notes").textContent = draft.value.slice(draft.value.indexOf("\n\nSpecifications or packaging requirements\n") + 2);
    document.body.classList.add("print-rfq");
    try { window.print(); } finally {
      document.body.classList.remove("print-rfq");
    }
  });

  document.querySelector("#copy-quote").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      status.textContent = "Quote draft copied.";
    } catch {
      draft.focus();
      draft.select();
      status.textContent = "Select and copy the draft, or download it.";
    }
  });

  document.querySelector("#download-quote").addEventListener("click", () => {
    const file = new Blob([draft.value], {type:"text/plain;charset=utf-8"});
    const link = document.createElement("a");
    link.download = "production-rfq.txt";
    link.href = URL.createObjectURL(file);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  // A saved list is a snapshot. Do not save contact fields or silently replace an incoming project.
  if (typeof window !== 'undefined' && window.pfList) {
    const store=window.pfList;
    const panel=document.getElementById('saved-list');
    const save=document.getElementById('save-list');
    const merge=document.getElementById('merge-list');
    const clear=document.getElementById('clear-list');
    const listText=document.getElementById('list-info');
    const feedback=document.getElementById('list-status');
    const rowValues=row=>({
      sku:row.querySelector('select').value,
      qty:row.querySelector('[name="quantity"]').value,
      variant:row.querySelector('[name="variant"]').value,
      pack:row.querySelector('[name="casepack"]').value, program:row.querySelector('[name=orderMode]').value
    });
    function refresh(){
      const data=store.read();
      const n=data.items.length;
      clear.hidden=merge.hidden=!n;
      listText.textContent=n ? 'Saved in this tab · '+data.items.map(x=>x.sku+(x.qty?' × '+x.qty:'')).join(' · ') : 'Planning a mixed order?';
      save.textContent=n?'Update saved list':'Save list in this tab';
    }
    const blank=x=>!x.qty&&!x.variant&&!x.pack&&!x.program;
    const equal=(a,b)=>a.sku===b.sku && a.qty===b.qty && a.variant===b.variant && a.pack===b.pack && (a.program||"")===(b.program||"");
    function includeSaved(){
      const data=store.read();
      if(!data.items.length)return;
      const current=Array.from(lines.children);
      const rowPool=current.map(rowValues);
      const pending=[];
      for(const next of data.items){
        if(!validProducts.has(next.sku))continue;
        let match=rowPool.findIndex(x=>equal(next,x));
        if(match<0)match=rowPool.findIndex(x=>x.sku===next.sku && (blank(x)||blank(next)));
        if(match>=0){
          const [existing]=rowPool.splice(match,1);
          if(!blank(existing)||blank(next))continue;
          current.find(row=>row.isConnected && equal(rowValues(row),existing))?.remove();
        }
        pending.push(next);
      }
      if(pending.length){
        for(const row of current){
          const value=rowValues(row);
          if(!value.sku&&blank(value))row.remove();
        }
        pending.forEach(x=>addLine(x.sku,x.variant,x.qty,x.pack,null,false,x.program));
      }
      const existing=notesField.value;
      const notes=data.notes && !('\n'+existing+'\n').includes('\n'+data.notes+'\n');
      if(notes)notesField.value=[existing,data.notes].filter(Boolean).join('\n\n');
      const terms=data.terms&&!termsCheck.checked;
      if(terms)termsCheck.checked=true;
      const changed=pending.length||notes||terms;
      if(changed){syncRows();flagChange();}
      feedback.textContent=changed?'Saved details added. Check quantities, versions and notes before sending.':'Your current request already includes the saved details.';
    }
    save.addEventListener('click',()=>{
      const rows=Array.from(lines.children);
      const items=rows.map(rowValues);
      for(let i=0;i<items.length;i++){
        if(!items[i].sku){rows[i].querySelector('select').reportValidity();return;}
        if(items[i].sku==="CUSTOM" && !rows[i].querySelector('[name="variant"]').reportValidity())return;
        const qty=rows[i].querySelector('[name="quantity"]');
        if((qty.value||qty.validity.badInput)&&!qty.reportValidity())return;
        if(qty.value)items[i].qty=String(qty.valueAsNumber);
      }
      if(items.length>120){feedback.textContent='Only 120 lines fit in a saved list. Prepare your full draft below instead.';return;}
      const old=store.read();
      if(old.items.length && !window.confirm('Replace the saved list with the products, notes and terms now in this form?'))return;
      if(!store.write({items,notes:notesField.value,terms:termsCheck.checked})){
        feedback.textContent='Storage unavailable. You can still prepare and download your email draft.';
        return;
      }
      refresh();
      feedback.textContent='Saved in this tab. Use Saved in the header to return after browsing.';
    });
    merge.addEventListener('click',includeSaved);
    clear.addEventListener('click',()=>{
      if(!window.confirm('Delete the saved copy? Your current form will stay on screen.'))return;
      if(!store.write(null)){feedback.textContent='Could not remove the saved copy. Check your browser settings.';return;}
      refresh();save.focus();
      feedback.textContent='Saved copy deleted. Your current form is unchanged.';
    });
    const dirty=()=>{feedback.textContent=store.read().items.length?'Changes are not saved until you update the list.':'';};
    form.addEventListener('input',event=>{
      if(event.target.id === 'paste-input') return;
      if(!['contact','company','email','market'].includes(event.target.name))dirty();
    });
    form.addEventListener('click',e=>{if(e.target.closest('.remove-line,#add-line'))dirty();});
    window.addEventListener('pageshow',event=>{
      if(event.persisted)feedback.textContent='';
      refresh();
    });
    refresh();
    panel.hidden=false;
    if(location.hash==='#saved-list'&&!location.search)includeSaved();
  }

  form.hidden = false;
}

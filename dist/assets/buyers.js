(() => {
  const el = id => document.getElementById(id);
  if (el("faq-tools")) {
    const groups = [...document.querySelectorAll("[data-group]")];
    const buttons = [...document.querySelectorAll("[data-topic]")];
    const query = el("faq-query");
    let active = "";
    const clean = value => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    function filter() {
      const words = clean(query.value).split(" ").filter(Boolean);
      let count = 0;
      buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.topic === active)));
      for (const group of groups) {
        let matches = 0;
        const heading = group.querySelector("h2").textContent;
        for (const item of group.querySelectorAll("details")) {
          const contents = clean([heading, ...Array.from(item.children, child => child.textContent)].join(" "));
          item.hidden = !!(active && group.dataset.group !== active) || !words.every(word => contents.includes(word));
          if (!item.hidden) matches++;
        }
        group.hidden = !matches;
        count += matches;
      }
      el("faq-count").textContent = count + (count === 1 ? " question" : " questions");
      el("faq-empty").hidden = count !== 0;
    }
    buttons.forEach(b => b.addEventListener("click", () => {active = b.dataset.topic; filter()}));
    el("faq-reset").addEventListener("click", () => {
      active = ""; query.value = "";
      document.querySelectorAll(".questions details").forEach(d => d.open = false);
      filter(); query.focus();
    });
    query.addEventListener("input", filter);
    el("faq-tools").hidden = false;
    filter();
  }
  const freight = el("carton-form");
  if (freight) {
    const result = el("carton-result");
    const groups = el("carton-groups");
    const add = el("add-pack");
    const example = el("carton-example");
    const message = el("pack-message");
    const demo = el("carton-demo");
    const template = groups.firstElementChild.cloneNode(true);
    function refreshGroups() {
      const number = groups.children.length;
      add.hidden = number >= 6;
      Array.from(groups.children).forEach((group,index) => {
        group.querySelector("legend").textContent = "Carton group " + (index + 1);
        const remove = group.querySelector(".remove-pack");
        remove.hidden = number === 1;
        remove.setAttribute("aria-label","Remove carton group " + (index + 1));
      });
    }
    function appendGroup(values = []) {
      const group = template.cloneNode(true);
      group.querySelectorAll("input").forEach((input,i) => input.value = values[i] ?? "");
      groups.append(group);
      return group;
    }
    function calculate() {
      message.hidden = demo.disabled;
      if (!demo.disabled) message.textContent = "Example cartons. The quote will flag these as estimates. Clear the example to start a new shipment.";
      const {freight: method, divisor} = freight.elements;
      if (divisor) {
        divisor.disabled = method.value === "sea";
        if (divisor.disabled) divisor.value = "";
      }
      const estimate = shipmentEstimate(new FormData(freight));
      result.textContent = estimate ? estimate.totalCount + (estimate.totalCount === 1 ? " carton" : " cartons") + "  ·  " + estimate.volume + " m³  ·  " + estimate.gross + " kg gross" +
        (estimate.chargeable ? "  ·  " + estimate.chargeable + " kg estimated chargeable weight" : "") : "";
      result.hidden = !estimate;
      return estimate;
    }
    add.addEventListener("click", () => {
      if (groups.children.length >= 6) return;
      const group = appendGroup();
      refreshGroups();
      calculate();
      group.querySelector("input").focus();
    });
    groups.addEventListener("click", event => {
      if (!event.target.matches(".remove-pack") || groups.children.length < 2) return;
      const row = event.target.closest("fieldset");
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      refreshGroups();
      calculate();
      next.querySelector("input").focus();
    });
    freight.addEventListener("input", calculate);
    freight.addEventListener("change", calculate);
    freight.addEventListener("submit", event => {
      if (calculate()) return;
      event.preventDefault();
      result.textContent = "Check carton dimensions, whole carton count and gross weight.";
      result.hidden = false;
    });
    freight.addEventListener("reset", () => {
      demo.disabled = true;
      groups.replaceChildren();
      appendGroup();
      refreshGroups();
      setTimeout(calculate,0);
    });
    example.addEventListener("click", () => {
      if (Array.from(groups.querySelectorAll("input")).some(input => input.value)) {
        message.textContent = "Clear the current cartons first to load the example.";
        message.hidden = false;
        return;
      }
      demo.disabled = false;
      groups.replaceChildren();
      appendGroup(["Charging kits",50,40,30,5,12.5]);
      appendGroup(["Spare cables",30,20,15,1,2]);
      appendGroup(["Phone cases",40,30,20,2,3]);
      refreshGroups();
      calculate();

    });
    el("carton-buttons").hidden = false;
    window.addEventListener("pageshow",calculate);
    refreshGroups();
    calculate();
  }
  async function copy(text, status, target) {
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = "Copied.";
    } catch {
      if (target.select) target.select();
      else {
        const range = document.createRange();
        range.selectNodeContents(target);
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
      }
      status.textContent = "Select and copy the text manually.";
    }
  }
  if (el("copy-address")) {
    const btn = el("copy-address");
    btn.hidden = false;
    btn.addEventListener("click", () => copy(el("sales-address").textContent,el("email-status"),el("sales-address")));
  }
  const contact = el("contact-form");
  if (contact) {
    const draft=el("contact-draft"), link=el("contact-open"), panel=el("contact-result"), status=el("contact-status");
    const message = contact.elements.namedItem("message");
    const topic = contact.elements.namedItem("topic");
    const fields = el("order-fields");
    const orderTopic = "Existing order support";
    const showFields = () => {
      fields.disabled = fields.hidden = topic.value !== orderTopic;
    };
    if (new URLSearchParams(location.search).get("topic") === "order") topic.value = orderTopic;
    topic.addEventListener("change", showFields);
    showFields();
    function invalidate() {
      panel.hidden = true;
      draft.value = "";
      link.removeAttribute("href");
      message.setCustomValidity("");
    }
    contact.addEventListener("input",invalidate);
    contact.addEventListener("change",invalidate);
    contact.addEventListener("submit",event => {
      event.preventDefault();
      const values = new FormData(contact);
      if (!message.value.trim()) {
        message.setCustomValidity("Please enter your question.");
        message.reportValidity();
        return;
      }
      const issue = values.get("topic") === orderTopic
        ? [["reference","Order reference"],["lot","SKU and lot"],["received","Delivered"],["affected","Affected units"]]
          .map(([key,label]) => [label,(values.get(key) || "").trim()])
          .filter(([,value]) => value).map(([label,value]) => label + ": " + value).join("\n") : "";
      draft.value = [issue,message.value.trim(),values.get("buyer").trim()].filter(Boolean).join("\n\n");
      const base = "mailto:" + el("sales-address").textContent + "?subject=" + encodeURIComponent("PortMotif inquiry - " + values.get("topic"));
      const full = base + "&body=" + encodeURIComponent(draft.value.replace(/\r?\n/g,"\r\n"));
      link.href = full.length <= 1900 ? full : base;
      el("contact-paste").hidden = full.length <= 1900;
      draft.setAttribute("aria-describedby", full.length <= 1900 ? "contact-status" : "contact-paste contact-status");
      status.textContent = full.length <= 1900 ? "Review the message and send it in your email app." : "";
      panel.hidden = false;
      draft.focus();
    });
    el("contact-copy").addEventListener("click",()=>copy(draft.value,status,draft));
    contact.hidden = false;
  }
})();

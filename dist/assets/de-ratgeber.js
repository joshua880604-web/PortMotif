// Interactive examples are local. Only the values edited by the reader enter a draft.
(() => {
  const guide = document.querySelector('main.rg article');
  if (!guide) return;
  const find = selector => guide.querySelector(selector);
  const form = find('[data-rfq-source]');
  const qty = form.elements.units;
  const spec = form.elements.config;
  const original = spec.value;
  const mail = find('[data-mail]');
  const [base, template] = mail.href.split('&body=');
  const letter = decodeURIComponent(template);
  const brief = find('#rg-brief');
  const format = n => n.toLocaleString('de-DE',{maximumFractionDigits:3});
  let edited = '';
  let manualQuantity = false;
  function update() {
    const units = qty.validity.valid && qty.value ? String(qty.valueAsNumber) : '';
    spec.value = original + (edited ? ' · ' + edited : '');
    brief.hidden = !edited;
    brief.textContent = edited ? 'Ihre Angaben für den Entwurf · ' + edited : '';
    const text = letter.replace('Stückzahl gesamt: ', 'Stückzahl gesamt: ' + units)
      .replace('\r\n\r\n' + form.elements.checks.value, (edited ? '\r\nAngaben aus dem Ratgeber: ' + edited : '') + '\r\n\r\n' + form.elements.checks.value);
    mail.href = base + '&body=' + encodeURIComponent(text);
  }
  if (typeof window.pmTransfer === 'function') {
    const button = document.createElement('button');
    button.type = 'submit';
    button.className = 'rg-next';
    form.id = 'rg-transfer';
    button.setAttribute('form',form.id);
    button.textContent = 'Im Anfrageformular ergänzen →';
    find('#anfrage .rg-next').replaceWith(button);
    form.hidden = false;
    qty.addEventListener('input',()=>{manualQuantity=true; update();});
    mail.addEventListener('click', e => { if (!qty.reportValidity()) e.preventDefault(); });
  }
  const calc = find('[data-calc]');
  if (calc) {
    const ins = Array.from(calc.querySelectorAll('input'));
    const out = calc.querySelector('output');
    const kind = calc.dataset.calc;
    function calculate() {
      edited = '';
      if (kind === 'batch' && !manualQuantity) {
        const total = ins[0];
        qty.value = total.validity.valid && total.valueAsNumber !== Number(total.defaultValue) ? total.value : '';
      }
      if (ins.some(input => !input.validity.valid)) {
        const bad = ins.find(i => !i.validity.valid);
        out.textContent = 'Bitte prüfen Sie die Eingabe für „' + bad.labels[0].textContent + '“ (' + format(+bad.min) + ' bis ' + format(+bad.max) + ', Schrittweite ' + format(+bad.step) + ').';
        update();
        return;
      }
      const [a,b,c] = ins.map(i => i.valueAsNumber);
      const changed = ins.filter(i => i.valueAsNumber !== Number(i.defaultValue));
      edited = changed.filter(i => kind !== 'batch' || i !== ins[0]).map(i => i.labels[0].textContent + ' = ' + format(i.valueAsNumber)).join(', ');
      const duration = s => format(s < 1 ? s : Math.round(s*10)/10) + ' s';
      if (kind === 'speed') {
        out.textContent = 'USB 2.0 · ' + duration(a*8000/480) + '   /   USB 3.0 · ' + duration(a*8000/5000);
      } else if (kind === 'power') {
        const gap = Math.round((a+b-c)*10)/10;
        out.textContent = 'Gesamtbedarf ' + format(a+b) + ' W. ' + (gap > 0 ? 'Es fehlen ' + format(gap) + ' W für den gleichzeitigen Betrieb.' : 'Die Summe passt. Prüfen Sie jetzt ' + (b ? 'die Verteilung und die Profile beider Anschlüsse.' : 'die Leistung und das Profil des einzelnen Anschlusses.'));
      } else if (kind === 'current') {
        const amp = a/b;
        out.textContent = format(amp) + ' A. ' + (amp > 5 ? 'Über 5 A. Dieser Arbeitspunkt überschreitet die USB-PD-Stromgrenze. Prüfen Sie ein höheres, vom Gerät unterstütztes Spannungsprofil.' : (amp > 3 ? 'Ein 5-A-Kabel mit E-Marker ist erforderlich.' : 'Bis zu 3 A. Prüfen Sie das Spannungsprofil am Port.') + (b > 20 ? ' Über 20 V ist EPR-Unterstützung einschließlich EPR-Kabel erforderlich.' : ''));
      } else if (kind === 'batch') {
        const variants = b*c;
        const rem = a % variants;
        out.textContent = format(variants) + ' Varianten. ' + (a < variants ? 'Es fehlen ' + format(variants-a) + ' Stück für je ein Exemplar.' : format(Math.floor(a/variants)) + ' Stück je Variante' + (rem ? ' und ' + format(rem) + ' Stück zur freien Verteilung.' : '.'));
      }
      update();
    }
    calc.addEventListener('input',calculate);
    calc.querySelector('[data-reset]').onclick=()=>{ins.forEach(i => i.value=i.defaultValue);calculate();};
    calc.hidden=false;
    calculate();
  }
  const pick = find('.rg-pick');
  if (pick) {
    const buttons = pick.querySelectorAll('button');
    const maps = guide.querySelectorAll('.rg-map');
    const select = index => buttons.forEach((b,i) => {
      b.setAttribute('aria-pressed',String(i===index));
      maps[i].hidden=i!==index;
    });
    buttons.forEach((b,i) => b.onclick=()=>select(i));
    pick.hidden=false;
    select(0);
  }
  const check = find('#probe');
  if (check) {
    const inputs = Array.from(check.querySelectorAll('input'));
    function count() {
      check.querySelector('output').textContent = inputs.filter(i=>i.checked).length + ' von ' + inputs.length + ' Prüfschritten erledigt.';
    }
    check.addEventListener('change',count);
    check.querySelector('button').onclick=()=>{inputs.forEach(i=>i.checked=false);count();};
    check.hidden=false;
    count();
  }
  const lookup = find('#rg-lookup');
  if (lookup) {
    const input = find('#a-code');
    const table = find('#modelle details');
    const match = find('#match');
    const rows = Array.from(table.querySelectorAll('tbody tr'));
    function search() {
      const n = input.value.trim().toUpperCase().replace(/\s/g,'').replace(/^A/,'');
      match.replaceChildren();
      edited = '';
      if (/^\d{4}$/.test(n)) {
        const code = 'A'+n;
        const row = rows.find(r=>r.cells[1].textContent.split(/,\s*/).includes(code));
        edited=code;
        if(row) {
          edited += ' · ' + row.cells[0].textContent;
          match.textContent=edited + '. Diese Muster kommen zur Prüfung infrage.';
          row.querySelectorAll('a').forEach(a=>match.appendChild(a.cloneNode(true)));
        } else {
          match.textContent='Diese Nummer fehlt in der Auswahl. Bitte gleichen Sie die A-Nummer mit der Modellübersicht von Apple ab.';
          edited = '';
        }
      } else if(input.value.trim()) match.textContent='Bitte geben Sie eine Modellnummer wie A2696 ein.';
      update();
    }
    table.open=false;
    lookup.hidden=false;
    input.addEventListener('input',search);
    search();
  }
  update();
})();

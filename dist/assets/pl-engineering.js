(() => {
  const form = document.querySelector('.eg-builder');
  if (!form || !window.pmTransfer) return;
  const section = form.closest('section');
  const cable = section.id === 'cable-builder';
  const lang = document.documentElement.lang;
  const local = (en,de,es,fr) => ({en,de,es,fr})[lang];
  const f = form.elements;
  const result = form.querySelector('output');
  const check = form.querySelector('.eg-check');
  const base = check.textContent;
  const button = form.querySelector('button');
  const value = name => f[name].value.trim();
  const label = name => f[name].labels[0].querySelector('span').textContent;
  const display = name => name==='speed' && value(name).startsWith('USB 2.0')
    ? value(name) : f[name].selectedOptions?.[0].textContent || value(name);
  const detail = name => value(name) ? label(name) + ': ' + display(name) : '';
  const join = fields => fields.filter(Boolean).join(' · ');
  const fixed = watts => watts.toLocaleString(lang,{maximumFractionDigits:1})+' W';
  const description = "Kabel USB na zamówienie";
  const verify = "Do sprawdzenia";
  const marker = "Sprawdź e-marker 5 A i spadek napięcia pod obciążeniem.";
  const epr = "Potwierdź obsługę EPR przez oba urządzenia i kabel.";
  const otherHint = "Opisz inną opcję poniżej.";
  const more = form.querySelector('details');
  const icon = form.querySelector('svg');
  function cableLine() {
    const watts = parseInt(value('power'),10) || 0;
    const high = watts > 60 || value('current') === '5 A';
    const cc = value('endA') === 'C' && value('endB') === 'C';
    const length = value('mm') ? value('mm')+' mm' : '';
    icon.querySelector('[data-size]').textContent = length || 'L (mm)';
    icon.querySelectorAll('svg > g').forEach((group,i)=>{
      for(const shape of group.querySelectorAll('[data-kind]')) {
        shape.style.display = shape.dataset.kind === value(i?'endB':'endA') ? '' : 'none';
      }
    });
    const ends = display('endA')+' → '+display('endB');
    const spec = join([description,ends,length,value('tol') && '±'+value('tol')+' mm',detail('power'),detail('current'),detail('speed'),detail('coat'),detail('shape'),detail('awg')]);
    const warnings = [];
    if (high && !cc) warnings.push("Dla 5 A lub powyżej 60 W przez USB PD wybierz USB-C po obu stronach.");
    if (watts > 60 && value('current')==='3 A') warnings.push("Powyżej 60 W wybierz 5 A lub pozostaw prąd do ustalenia.");
    if (value('tol') && +value('mm') && +value('tol') >= +value('mm')) warnings.push("Tolerancja musi być mniejsza niż długość.");
    result.textContent = join([ends,value('power') && display('power'),value('speed') && display('speed')]);
    return {sku:'CUSTOM',spec,warnings,tests:[high && marker,watts>100 && epr,base]};
  }
  function chargerLine() {
    const valid = f.one.validity.valid && f.two.validity.valid;
    const a=+value('one'), b=+value('two');
    const total = Math.round((a+b)*10)/10;
    const sku = total<=65?'CH-005':total<=100?'CH-006':'CUSTOM';
    form.querySelector('.eg-total').textContent=valid?fixed(total):'—';
    const bar = form.querySelector('.eg-meter');
    bar.hidden = !valid;
    bar.firstElementChild.style.width=(total>0?100*a/total:0)+'%';
    const loads = fixed(a)+' + '+fixed(b);
    const over = "Powyżej 100 W. Zapytaj o osobne zasilacze lub projekt indywidualny.";
    result.textContent=!valid ? "Podaj od 0,1 do 240 W na każde urządzenie." :
      loads+' · '+(sku==='CUSTOM'?over:verify+' – '+sku+(sku==='CH-005'?' (65 W)':' (100 W)'));
    const spec=join(["Ładowarka z dwoma portami USB-C",loads,detail('plug'),detail('protocol'),detail('profile')]);
    return {sku,spec,warnings:[],tests:[sku==='CUSTOM' && over,base, Math.max(a,b)>60 && marker]};
  }
  function update() {
    const data=cable?cableLine():chargerLine();
    const missing = !value('extra') && [...form.querySelectorAll('select')].some(s=>s.value==='other');
    f.extra.setCustomValidity(missing ? otherHint : '');
    if (missing) more.open=true;
    check.textContent=missing ? otherHint : (data.warnings.length?data.warnings:data.tests.filter(Boolean)).join(' ');
    check.classList.toggle('eg-alert',!!data.warnings.length || missing);
    button.disabled=!!data.warnings.length;
    return data;
  }
  form.addEventListener('input',update);
  form.addEventListener('change',update);
  form.addEventListener('invalid',event=>{if(more.contains(event.target))more.open=true;},true);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const data=update();
    if (data.warnings.length || !form.reportValidity()) return;
    const fields = new URLSearchParams({
      source:'engineering',model:data.sku,config:data.spec,units:value('units'),
      checks:[detail('extra'),...data.tests].filter(Boolean).join('\n'),
      application:value('application'),revision:value('revision'),certs:cable?'':value('certs')
    });
    window.pmTransfer(new URL(form.action).pathname,fields);
  });
  window.addEventListener('pageshow',update);
  // Product links carry only a public example, never buyer-entered specifications.
  const example = location.hash;
  if (cable && example==='#cable-100w') {
    f.power.value='100 W';
    f.speed.value='USB 2.0 · 480 Mbps';
    f.coat.value='braid';
  } else if (!cable && example==='#charger-63w') {
    f.one.value='45';
    f.two.value='18';
  }
  update();
  section.hidden=false;
  document.querySelector('.eg-link').hidden=false;
  if (example && section.contains(document.getElementById(example.slice(1)))) section.scrollIntoView();
})();

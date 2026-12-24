(() => {
  const f = document.querySelector('#packing');
  if (!f) return;
  const de = document.documentElement.lang === 'de';
  const out = f.querySelector('output');
  const format = new Intl.NumberFormat(de ? 'de-DE' : 'it-IT', {maximumFractionDigits:6});
  f.addEventListener('input',()=>{out.hidden=true});
  f.addEventListener('submit',e=>{
    e.preventDefault();
    const [total,units,x,y,z,kg] = [...f.querySelectorAll('input')].map(a=>a.valueAsNumber);
    const count = Math.ceil(total/units);
    const labels = de ? ['Kartons','Volume','Bruttogewicht'] : ['Colli','Volume','Peso lordo'];
    const values = [format.format(count),format.format(count*x*y*z/1000000)+' m³',format.format(count*kg)+' kg'];
    out.replaceChildren(...values.map((v,i)=>{
      const el=document.createElement('span'), n=document.createElement('strong');
      n.textContent=v;
      el.append(labels[i],n);
      return el;
    }));
    if (total%units) {
      const msg = document.createElement('small');
      msg.textContent = de ? 'Letzter Karton mit '+(total%units)+' Stück. Für die Schätzung zählt er als voller Karton.' : 'Nell’ultimo collo ci sono '+(total%units)+(total%units===1?' pz':' pz')+'. Nel calcolo vale come collo pieno.';
      out.append(msg);
    }
    out.hidden=false;
  });
})();

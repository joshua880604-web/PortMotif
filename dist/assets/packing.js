(() => {
  const f = document.querySelector('#packing');
  if (!f) return;
  const de = document.documentElement.lang === 'de';
  const out = f.querySelector('output');
  const format = new Intl.NumberFormat(de ? 'de-DE' : 'es-ES', {maximumFractionDigits:6});
  f.addEventListener('input',()=>{out.hidden=true});
  f.addEventListener('submit',e=>{
    e.preventDefault();
    const [total,units,x,y,z,kg] = [...f.querySelectorAll('input')].map(a=>a.valueAsNumber);
    const count = Math.ceil(total/units);
    const labels = de ? ['Kartons','Volumen','Bruttogewicht'] : ['Cajas','Volumen','Peso bruto'];
    const values = [format.format(count),format.format(count*x*y*z/1000000)+' m³',format.format(count*kg)+' kg'];
    out.replaceChildren(...values.map((v,i)=>{
      const el=document.createElement('span'), n=document.createElement('strong');
      n.textContent=v;
      el.append(labels[i],n);
      return el;
    }));
    if (total%units) {
      const msg = document.createElement('small');
      msg.textContent = de ? 'Letzter Karton mit '+(total%units)+' Stück. Für die Schätzung zählt er als voller Karton.' : 'Última caja con '+(total%units)+(total%units===1?' unidad':' unidades')+'. Para la estimación se cuenta como caja completa.';
      out.append(msg);
    }
    out.hidden=false;
  });
})();

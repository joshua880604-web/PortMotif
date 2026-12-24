(()=>{
const f=document.querySelector('#calcolo'),o=f.querySelector('output'),b=f.querySelector('[type=button]');
const num=k=>f.elements[k].valueAsNumber;
const fmt=x=>x.toLocaleString('it-IT',{maximumSignificantDigits:5});
let config='';
f.oninput=()=>{config='';o.textContent='';b.hidden=true};
f.onsubmit=e=>{
 e.preventDefault();
 const i=f.elements.i?.valueAsNumber||0,l=f.elements.l?.valueAsNumber||0;
 const prefix=fmt(l)+' m · '+fmt(i)+' A · ';
 if(f.dataset.tool==='awg'){
  const n=num('awg'),d=.127*92**((36-n)/39);
  config=n+' AWG · Sezione '+fmt(Math.PI*d*d/4)+' mm² · Diametro '+fmt(d)+' mm';
 }else if(f.dataset.tool==='drop'){
  const s=num('s'),v=num('v'),d=2*l*.0175*i/s;
  if(d>=v){f.oninput();o.textContent='Caduta pari o superiore alla tensione disponibile. Verifica il carico e la sezione.';return}
  config=prefix+fmt(s)+' mm² · '+fmt(v)+' V · Caduta '+fmt(d)+' V ('+fmt(100*d/v)+'%) · Al carico '+fmt(v-d)+' V · Perdite '+fmt(d*i)+' W';
 }else{
  const d=num('d');
  config=prefix+'Caduta max '+fmt(d)+' V · Sezione teorica '+fmt(2*l*.0175*i/d)+' mm² per conduttore';
 }
 o.textContent=config;b.hidden=!window.pmTransfer;
};
b.onclick=()=>window.pmTransfer(f.dataset.to,new URLSearchParams({source:'engineering',model:'CUSTOM',config,checks:'Stima preliminare. Verificare sezione disponibile, resistenza, caduta e temperatura sul campione.',application:'Cavo USB su misura'}));
})();

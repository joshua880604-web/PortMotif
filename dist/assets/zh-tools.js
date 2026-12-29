(()=>{
const f=document.querySelector('#calcolo'),o=f.querySelector('output'),b=f.querySelector('[type=button]');
const num=k=>f.elements[k].valueAsNumber;
const fmt=x=>x.toLocaleString('zh-CN',{maximumSignificantDigits:5});
let config='';
f.oninput=()=>{config='';o.textContent='';b.hidden=true};
f.onsubmit=e=>{
 e.preventDefault();
 const i=f.elements.i?.valueAsNumber||0,l=f.elements.l?.valueAsNumber||0;
 const prefix=fmt(l)+' m · '+fmt(i)+' A · ';
 if(f.dataset.tool==='awg'){
  const n=num('awg'),d=.127*92**((36-n)/39);
  config=n+' AWG · 截面积 '+fmt(Math.PI*d*d/4)+' mm² · 直径 '+fmt(d)+' mm';
 }else if(f.dataset.tool==='drop'){
  const s=num('s'),v=num('v'),d=2*l*.0175*i/s;
  if(d>=v){f.oninput();o.textContent='压降达到或超过电源电压，请检查负载和截面积。';return}
  config=prefix+fmt(s)+' mm² · '+fmt(v)+' V · 压降 '+fmt(d)+' V ('+fmt(100*d/v)+'%) · 设备端 '+fmt(v-d)+' V · 线损 '+fmt(d*i)+' W';
 }else{
  const d=num('d');
  config=prefix+'允许压降 '+fmt(d)+' V · 理论截面积 '+fmt(2*l*.0175*i/d)+' mm²（每根）';
 }
 o.textContent=config;b.hidden=!window.pmTransfer;
};
b.onclick=()=>window.pmTransfer(f.dataset.to,new URLSearchParams({source:'engineering',model:'CUSTOM',config,checks:'初步估算，请按实物验证导体规格、电阻、压降及温升。',application:'定制 USB 线缆'}));
})();

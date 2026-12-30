(()=>{
'use strict';
// Keep the original email draft intact when the CDN rewrites mailto links.
const $=id=>document.getElementById(id), root=document.querySelector('article.field'), k=root.dataset.guide,
fields=Array.from(root.querySelectorAll('.controls input,.controls select')), dia=$('diagram'), res=$('result'),
drafts=Array.from(root.querySelectorAll('a.draft')), url=new URL(decodeURIComponent($('request').dataset.draft)), base=url.searchParams.get('body');
let body=base;
const f=(n,p=2)=>Number(n.toFixed(p)).toLocaleString('en-US',{maximumFractionDigits:p});
function result(title,detail,warning=false){
 const titleEl=document.createElement('strong');
 titleEl.textContent=title;res.replaceChildren(titleEl,document.createTextNode(detail));res.toggleAttribute('data-warning',warning);
}
function path(arr){dia.innerHTML='<div class="pathway">'+arr.map(v=>'<span>'+v+'</span>').join('<b aria-hidden="true">→</b>')+'</div>'}

const quote=root.querySelector('.quote'), original=new URL(quote.href), valid=()=>fields.filter(x=>!x.disabled).every(x=>x.checkValidity());
function sync(){
 const context={watts:'Cable rating',amps:'PD current',braid:'Jacket',identify:'ID check',test:'Transfer',slow:'Power check',life:'Cable wear',iphone:'iPhone'}[k];
 const picks=fields.filter(x=>!x.disabled).map(el=>el.dataset.caption+' '+(el.tagName==='SELECT'?el.value:el.value));
 const ok=valid()&&!res.hasAttribute('data-invalid');
 const spec=ok?context+' · '+picks.join(' / '):original.searchParams.get('variant');
 body=base+(ok?'\n\nGuide settings for review · '+context+'\n'+picks.join('\n')+'\n'+res.querySelector('strong').textContent:'');
 url.searchParams.set('body',body);
 drafts.forEach(a=>a.href=url.href.replace(/\+/g,'%20'));
 $('fallback').value=body;$('fallback').hidden=true;
 $('notice').textContent=ok?'The draft and quote form include the settings above. Replace example values before sending.':'The draft omits invalid settings. Correct the highlighted field to include your choices.';
 quote.dataset.spec=spec;
}
quote.addEventListener('click',ev=>{
 if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey||!window.pmTransfer)return;
 ev.preventDefault();
 const p=new URLSearchParams(original.search);
 p.set('variant',quote.dataset.spec);
 window.pmTransfer(original.pathname,p);
});
function show(){
 const [a,b,c]=fields.map(e=>e.tagName==='SELECT'?e.selectedIndex:e.valueAsNumber);
 const [x,y]=fields.map(e=>e.value);
 const z=fields[2]?.value;
 res.removeAttribute('data-invalid');
 const invalid=detail=>{dia.replaceChildren();res.setAttribute('data-invalid','');result('Check your entries',detail,true)};
 if(k==='watts'){
  const need=[1,0,0,1,2,2][a],rating=['60W · 3A','5A at 20V','240W EPR'][need];
  path([x.split(' · ')[0],rating,b===3?'Verify':b<need?'Change cable':'Rating fits']);
  if(b===3)result('Look up the exact model','The selected profile requires '+rating+'. Ask for a data sheet and verify the marking before relying on this cable.',true);
  else if(b<need)result('Choose a cable rated for '+rating,need===2?'This profile exceeds 20V. Verify EPR at the source and device as well.':'This profile needs more than 3A. A 100W SPR or 240W EPR lead rated for 5A can cover it.',true);
  else result('The stated cable rating covers '+x.split(' · ')[0],'Check that one port still offers '+x.split(' · ')[1]+' when other devices are attached. Confirm data and display requirements separately.');
 }else if(k==='amps'){
  if(!valid())invalid('Enter a voltage from 3.3 to 48V and a power from 0.1 to 240W.');
  else {
   const i=b/a, over=i>5+1e-10, epr=a>20, five=i>3+1e-10;
   const amps=(i<0.001?'below 0.001':f(i,3))+'A';
   const rec=over?'Above 5A':epr?'240W EPR':five?'5A e-marked':'3A capable';
   path([f(b,3)+'W ÷ '+f(a,3)+'V',amps,rec]);
   const note=over?'This combination exceeds the standard USB PD cable current limit. Recheck the source profile and device input. Do not force a voltage.':epr?'Above 20V, use an EPR cable even at lower current. Verify both devices support this voltage.':five?'The profile exceeds 3A. Confirm 5A support in the cable identity and the source’s output range.':'A 3A cable covers the current for this profile. Confirm the adapter and device support the selected voltage.';
   result(amps+' requested · '+rec,note+' The calculation does not establish a valid PD contract.',over);
  }
 }else if(k==='braid'){
  const kind=['Flexible braid','Smooth jacket','Flexible jacket','Two finishes'][a];
  path([x,y,b===1?'Clearance':b===2?'Reroute':kind]);
  const note=['Compare abrasion at the zipper and inspect the strain relief after packing.','Check wipe-down instructions and inspect after repeated handling.','Check the edge of the desk and leave slack at the connector.','Compare the braid pattern and molded color under the same lighting.'][a];
  result(b===1?'Check the plug exit first':b===2?'Remove the snag point first':'Sample '+kind.toLowerCase(),(b===1?'Provide clearance for a gradual bend before choosing a jacket. ':b===2?'Route away from hooks and edges. A tight weave can still catch. ':'')+note,b>0);
 }else if(k==='identify'){
  const label=['Verify part number','60W class','Check for 5A','Check EPR','Find power rating'][b];
  path([x,y,a===0?label:'Verify protocol']);
  if(a===1)result('Check the USB-A adapter','This connection may support a legacy fast-charge protocol. For USB-C PD, switch to a compatible USB-C source and cable. Do not apply a C-to-C rating to this lead.',true);
  else if(a===2)result('Verify the Lightning device','Use a compatible USB-C PD adapter and an appropriate USB-C to Lightning cable. Check the exact phone model’s fast-charge support.',true);
  else result(label,['Compare an intact lead with a known-good one at phone power. Keep unidentified cables out of high-power kits.','For profiles up to 3A and 20V. Verify the phone and adapter can use the same profile.','Verify 5A cable identity for 100W at 20V. An EPR rating is still required above 20V.','A genuine 240W EPR cable supports lower compatible profiles too. The phone determines demand.','A data rating cannot tell you the charging current. Look up the cable model before matching it to a charger.'][b],b===0||b===4);
 }else if(k==='test'){
  if(!valid())invalid('Use 0.01 to 10,000,000 MB and 0.01 to 86,400 seconds for each run.');
  else{
   const speed=n=>(n<0.01?'&lt;0.01':f(n))+' MB/s', ratio=b/c*100;
   const pct=(ratio<0.01?'less than 0.01':f(ratio))+'%';
   dia.innerHTML=[['Reference',a/b],['Sample',a/c]].map(([key,v])=>'<div class="strip"><span>'+key+'<strong>'+speed(v)+'</strong></span><i><b style="width:'+100*v/Math.max(a/b,a/c)+'%"></b></i></div>').join('');
   result('Sample throughput is '+pct+' of the reference','Reference '+speed(a/b).replace('&lt;','under ')+' and sample '+speed(a/c).replace('&lt;','under ')+'. '+(c>b?'Check the negotiated data mode, then repeat with the same file and direction.':'Repeat to check for caching or storage limits.')+' This measures the whole transfer path.');
  }
 }else if(k==='slow'){
  const next=['Compare the source','Check battery settings','Let the phone rest','Read the alert','Disconnect the cable'][b];
  path([x,y,a===1?'Stop use':a===2?'Pause':next]);
  if(a===1)result('Stop charging','Disconnect safely and follow the manufacturer’s damage or moisture guidance. Avoid testing suspect equipment.',true);
  else if(a===2)result('Pause and check the message','Stop charging if unusually hot. Let the phone return to normal temperature naturally. If heat persists, arrange service.',true);
  else if(b>0)result(next,['','Check the charge limit, scheduled charging and temperature. Test again at a lower battery level.','Pause demanding apps, let the phone cool and compare with the screen off.','On iPhone, open Settings → Battery. Check the available power on this port. On other devices consult the maker’s message guide.','Avoid bending the plug to sustain contact. Check for damage before trying a known-good lead. If a wireless pad cuts out, remove obstructions and check alignment.'][b],b===4);
  else result(next,['Disconnect other loads and repeat with one port. If it improves, check the charger’s power split.','Keep the port fixed and try a known-good cable. If still slow, keep that cable and try a compatible adapter.','Try a dedicated compatible wall adapter and a known-good lead. If faster, check the original port’s rating.','Check alignment and case fit, then try a wired comparison when the phone is cool.'][c]);
 }else if(k==='life'){
  path([x,y,a?'Stop use':'Review route']);
  if(a)result('Retire the suspect cable',['','A loose or damaged outer layer needs inspection. Replace the damaged cable.','Avoid touching exposed conductors or hot equipment. Disconnect power if safe and have damaged equipment checked.','Do not hold the lead at an angle. Have the socket checked if other intact leads also fit loosely.','Check the socket for damage before using another cable. Avoid forcing a connector.'][a],true);
  else result('Check the route',['Leave slack at the desk edge so the cable does not hang from the plug.','Use loose loops and keep the connector away from the zipper.','Check the cable exits at the same point on each shelf. Record failures by slot and lot.','Allow room for the plug below the device. Avoid a sharp turn against the stand.'][b]+' Stop use if charging cuts out or the lead becomes unusually hot.');
 }else if(k==='iphone'){
  path([x,y,a===1?'Pause':a===2?'Check supply':a===3?'Battery settings':'Check port']);
  const pair=c?'a USB-C to Lightning cable for a supported iPhone':'a USB-C to USB-C cable';
  if(a===0)result('Compare a dedicated PD port',['A USB-A source can limit power. ','Check the exact output profile and try a known-good lead. ','Remove other loads and check the power available to this port. ','Check alignment and case clearance. For a wired comparison, start with the phone cool. '][b]+'Use a compatible USB-C PD wall charger with '+pair+'.');
  else if(a===1)result('Read the reason for the hold','For a temperature hold, allow the phone to return to a moderate temperature. For a scheduled pause, check Battery settings.',true);
  else if(a===2)result('Check for actual charging','Inspect the connection and equipment for damage. If intact and dry, try another adapter with '+pair+'. Seek help if charging fails again.',true);
  else result('Check for a charge limit','Look for a scheduled finish time or selected limit in Battery settings. Check for a temperature message before changing cables.');
 }
 sync();
}
fields.forEach(el=>el.addEventListener('input',show));
$('reset').onclick=()=>{fields.forEach(el=>el.tagName==='SELECT'?el.selectedIndex=0:el.value=el.defaultValue);show()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(body);$('notice').textContent='Request copied. Review the details before sending.'}catch{$('fallback').hidden=false;$('fallback').select();$('notice').textContent='Copy the selected text below.'}};
window.addEventListener('pageshow',show);
show();
})();

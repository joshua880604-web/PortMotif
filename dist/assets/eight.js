(()=>{
'use strict';
// Keep the original email draft intact when the CDN rewrites mailto links.
const $=id=>document.getElementById(id), root=document.querySelector('article.field'), k=root.dataset.guide,
fields=Array.from(root.querySelectorAll('.controls input,.controls select')), dia=$('diagram'), res=$('result'),
drafts=Array.from(root.querySelectorAll('a.draft')), url=new URL(decodeURIComponent($('request').dataset.draft)), base=url.searchParams.get('body');
let body=base, counts={pen:0,touch:0,mouse:0}, skipped=0;
const pad=$('paper'), tracks=new Map();
const f=(n,p=2)=>Number(n.toFixed(p)).toLocaleString('en-US',{maximumFractionDigits:p});
const mean=(a,b)=>Math.abs(a-b)<.00001;
function result(title,detail,warning=false){
 const titleEl=document.createElement('strong');
 titleEl.textContent=title;res.replaceChildren(titleEl,document.createTextNode(detail));res.toggleAttribute('data-warning',warning);
}
function bars(names,values,unit,limit=0){
 const top=Math.max(.00001,limit,...values.map(Math.abs));
 dia.innerHTML=values.map((v,i)=>'<div class="strip"><span>'+names[i]+'<strong>'+f(v,3)+' '+unit+'</strong></span><i><b style="width:'+100*Math.abs(v)/top+'%"></b></i></div>').join('');
}
function path(arr){dia.innerHTML='<div class="pathway">'+arr.map(v=>'<span>'+v+'</span>').join('<b aria-hidden="true">→</b>')+'</div>'}
function sync(){
 const pick=fields.map(el=>el.dataset.caption+' — '+el.value).join('\n');
 const notes=k==='palm' ? '' : (res.hasAttribute('data-warning') && fields.some(el=>!el.checkValidity()) ? '' : '\n\nGuide inputs for discussion (confirm or replace these examples)\n'+pick);
 body=base+notes;
 url.searchParams.set('body',body);
 drafts.forEach(a=>a.href=url.href.replace(/\+/g,'%20'));
 $('fallback').value=body;$('fallback').hidden=true;
 $('notice').textContent=k==='palm'?'The drawing stays on this page. Review the request before sending.':'Review the example settings in the draft before sending.';
}
function show(){
 dia.replaceChildren();
 const invalid=fields.find(el=>!el.checkValidity());
 if(invalid){result('Check the entry for '+invalid.dataset.caption,'Enter a number from '+invalid.min+' to '+invalid.max+'.',true);sync();return}
 const [a,b,c,d,e]=fields.map(el=>el.tagName==='SELECT'?el.selectedIndex:el.valueAsNumber);
 if(k==='heat'){
 const t=b-a, u=d-c;
 if(t<0||u<0){result('Check the starting conditions','The phone is cooler than its surroundings in at least one run. Let the phone reach room temperature before comparing heat rise.',true)}
 else{bars(['Rise A','Rise B'],[t,u],'°C');result(mean(t,u)?'Both runs show the same rise.':'Run '+(u>t?'B':'A')+' rose '+f(Math.abs(t-u))+'°C more.','Compare charge gained and any thermal pauses over the same interval. Surface temperature cannot tell you how much battery life was lost.')}
 }
 if(k==='case'){
 const delta=b-a,pass=delta<=c+1e-8;
 path(['Start '+f(a),'Exposed '+f(b),'Limit +'+f(c)]);
 result('ΔYI '+(delta>0?'+':'')+f(delta,3)+' · '+(pass?'Within the entered limit':'Above the entered limit'),(delta<0?'The exposed sample measured less yellow. Check the reference and repeat. ':pass?'Keep the matched control and check visual appearance. ':'Review the resin, finish and exposure with the supplier. ')+'This checks only the one-sided limit you entered.',!pass);
 }
 if(k==='palm'){
 result('Pen '+counts.pen+'   ·   Touch '+counts.touch+'   ·   Mouse '+counts.mouse,'Ignored starts: '+skipped+'. '+(a?'Only inputs reported as pen leave ink.':'Try resting a hand as you write. A touch may be a finger or part of a hand.'));
 }
 if(k==='dock'){
 const mode=['Check the host for DisplayPort Alt Mode and specify a full-featured cable for the target link rate.','Match the dock’s required USB4 or Thunderbolt version, link speed and cable certification.','Verify the USB data rate, supported OS and graphics driver.','Find the exact dock model and the port marked Host before choosing a cable.'][a],
 screen=['Check resolution and refresh rate on the target monitor.','Confirm extended desktop support and test both monitors together under USB load.','Verify the required USB data speed with a known peripheral.'][b],
 power=['Check the exact voltage and current. For up to 3 A at 20 V, a 60 W rating covers power.','Require a marked 5 A cable for a 20 V profile above 3 A.','For USB PD above 100 W, require an EPR cable and EPR support at both ends.','Confirm separate power for the laptop if needed.'][c];
 path(['Host port',['DP Alt Mode','USB4 / TB','USB data','Check link'][a],['1 screen','2+ screens','USB devices'][b]]);
 result(a===3?'Identify the upstream link first':'Your replacement checklist',mode+' '+screen+' '+power);
 }
 if(k==='marker'){
 const watts=[60,100,140,240][a],needed=['3 A at 20 V','5 A at 20 V','EPR at 28 V and 5 A','EPR at 48 V and 5 A'][a];
 const good=b!==3&&b>=Math.min(a,2);
 path(['Target '+watts+' W',['3 A','5 A','5 A EPR','Unknown'][b],good?'In range':'Review']);
 result(b===3?'Cable identity is unconfirmed':good?'The declared rating covers '+watts+' W':'Rating falls short of '+watts+' W','This profile needs '+needed+'. '+(b===3?(a===0?'A basic 3 A cable may be unmarked. Check its part specification.':'Verify the required marking with a compatible reader before approving it.'):good?'Check endpoint negotiation, voltage drop and heating separately.':'Select a cable rated for the required current and voltage range.'),!good);
 }
 if(k==='length'){
 const r=(2*a*d+e)/1000,v=c*r,loss=c*v;
 if(v>=b)result('The assumed load cannot be sustained.','The calculated drop meets or exceeds the source voltage. Check the units, length and current.',true);
 else{bars(['Source','At load'],[b,b-v],'V');result(f(v,4)+' V drop · '+f(v/b*100,2)+'% of source voltage','Loop resistance is '+f(r*1000,3)+' mΩ. Estimated loss is '+f(loss,4)+' W at '+f(c)+' A. Check the load’s minimum input voltage and verify the finished cable.')}
 }
 if(k==='issue'){
 const symptom=['No start','Interruptions','Slow charge','Heat warning'][a];
 let title,detail;
 if(a===3){title='Stop charging and let the phone cool';detail='Disconnect power if safe, move the device out of sunlight and follow the phone maker’s guidance. Seek service for damage, swelling or repeated warnings.'}
 else if(!b){title='Try the bare phone first';detail='Confirm wireless support. Remove the case, wallet and accessories, then center the phone on a powered pad. '+['Check for the charging icon.','Watch whether a vibration shifts the phone.','Turn off the screen and compare over a fixed interval.'][a]}
 else if(b===1){title='Isolate the case and accessories';detail='Refit the case alone, then retest. Check the camera lip, raised stand and ring position. Keep loose metal and cards off the pad.'}
 else if(!c){title='Try a second compatible phone';detail='Keep the same pad, supply and position. Use a cool phone with a moderate battery level, then select its result above.'}
 else if(c===1){title='Check the first phone';detail='Try that phone on a second known working pad. Review device compatibility, software, battery settings and any thermal messages.'}
 else{title='Check the shared power path';detail='Try a known compatible adapter, then test the detachable input cable separately. Compare against a working pad. Stop using suspect or damaged parts.'}
 path([symptom,a===3?'Stop':b===0?'Remove case':b===1?'Check fit':'Isolate',a===3?'Cool down':b===1?'Retest':'Compare']);result(title,detail,a===3);
 }
 if(k==='compare'){
 if(a>=b||a>=c)result('Check the measurement points','Useful energy must be lower than each measured wall input for a real charging setup. Use the same interval and units.',true);
 else{bars(['Wired','Wireless'],[100*a/b,100*a/c],'%',100);
 result(mean(b,c)?'Equal wall energy for this example':(c>b?'Wireless':'Wired')+' used '+f(Math.abs(c-b))+' Wh more', 'For the same '+f(a)+' Wh delivered, wireless input was '+(mean(b,c)?'the same as':f(100*Math.abs(c-b)/b,1)+'% '+(c>b?'higher':'lower')+' than')+' wired input. The efficiency gap is '+f(Math.abs(100*a/b-100*a/c),1)+' percentage points.')}
 }
 sync();
}
function clearPad(){if(!pad)return;tracks.clear();counts={pen:0,touch:0,mouse:0};skipped=0;pad.getContext('2d').clearRect(0,0,pad.width,pad.height)}
if(pad){
 const ctx=pad.getContext('2d');
 const coords=ev=>{const r=pad.getBoundingClientRect();return [(ev.clientX-r.left)*pad.width/r.width,(ev.clientY-r.top)*pad.height/r.height]};
 function stroke(ev){
  if(!tracks.has(ev.pointerId))return;
  const prev=tracks.get(ev.pointerId),pos=coords(ev);
  ctx.strokeStyle=ev.pointerType==='touch'?'#ba6425':'#174b55';ctx.lineWidth=3*pad.width/pad.clientWidth;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(...prev);ctx.lineTo(...pos);ctx.stroke();tracks.set(ev.pointerId,pos);
 }
 pad.onpointerdown=ev=>{
 const type=ev.pointerType||'mouse';if(type in counts)counts[type]++;
 if(fields[0].selectedIndex===1&&type!=='pen'){skipped++;show();return}
 pad.setPointerCapture(ev.pointerId);tracks.set(ev.pointerId,coords(ev));stroke(ev);show();
 };
 pad.onpointermove=stroke;pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=ev=>tracks.delete(ev.pointerId);
 $('clear').onclick=()=>{clearPad();show()};
}
fields.forEach(el=>el.addEventListener('input',()=>{clearPad();show()}));
$('reset').onclick=()=>{fields.forEach(el=>el.tagName==='SELECT'?el.selectedIndex=0:el.value=el.defaultValue);clearPad();show()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(body);$('notice').textContent='Request copied. Review the details before sending.'}catch{$('fallback').hidden=false;$('fallback').select();$('notice').textContent='Copy the selected text below.'}};
window.addEventListener('pageshow',show);
show();
})();

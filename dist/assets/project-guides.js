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
 const context=document.querySelector('.lab h2').textContent;
 const picks=fields.filter(x=>!x.disabled&&x.dataset.caption.indexOf('($)')===-1).map(el=>el.dataset.caption+' '+el.value);
 const ok=valid()&&!res.hasAttribute('data-invalid');
 const summary=ok?res.querySelector('strong').textContent:'';
 let spec=original.searchParams.get('variant');
 if(ok){
  const values=fields.map(el=>el.value);
  spec=context+' · '+picks.join(' / ')+' · '+summary;
  if(k==='counts')spec='Trade show · '+summary+' · '+values[0]+' days, '+values[1]+' walk-ups/day, '+values[2]+'% receiving, '+values[3]+'% extra';
  if(k==='welcome')spec='Welcome kits · '+summary+' · '+values[0]+' office, '+values[1]+' remote, '+values[3]+' spare stands';
  if(spec.length>180)spec=context+' · '+values.join(' / ')+' · '+summary;
 }
 body=base+(ok?'\n\nGuide settings for review · '+context+'\n'+picks.join('\n')+'\n'+res.querySelector('strong').textContent:'');
 url.searchParams.set('body',body);
 drafts.forEach(a=>a.href=url.href.replace(/\+/g,'%20'));
 $('fallback').value=body;$('fallback').hidden=true;
 $('notice').textContent=ok?'Review the selected options before sending.'+(k==='counts'?' Cost inputs and the budget estimate stay on this page.':k==='write'?' Practice strokes stay on this page.':''):'The draft omits invalid settings. Check the message in the tool and correct the values to include your choices.';
 quote.dataset.spec=spec;
}
quote.addEventListener('click',ev=>{
 if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey||!window.pmTransfer)return;
 ev.preventDefault();
 const p=new URLSearchParams(original.search);
 p.set('variant',quote.dataset.spec);
 window.pmTransfer(original.pathname,p);
});
const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'});
function bars(data){
 const max=Math.max(1,...data.map(r=>r[1]));
 dia.innerHTML=data.map(([name,n])=>'<div class="strip"><span>'+name+'<strong>'+f(n)+'</strong></span><i><b style="width:'+100*n/max+'%"></b></i></div>').join('');
}
let wipe=()=>{};
function practice(){
 dia.innerHTML='<div class="pagebox"><div id="tracing"></div><canvas id="paper" aria-label="Handwriting practice pad"></canvas></div><div class="paper-tools"><span>Try a stroke below the example.</span><button type="button" id="undo">Undo</button><button type="button" id="clear">Clear ink</button></div>';
 const canvas=$('paper'),ctx=canvas.getContext('2d');
 let current=null, strokes=[];
 function redraw(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const scale=Math.min(3,window.devicePixelRatio||1);
  canvas.width=Math.floor(w*scale);canvas.height=Math.floor(h*scale);
  ctx.scale(scale,scale);ctx.lineJoin=ctx.lineCap='round';ctx.strokeStyle='#123f46';
  for(const s of strokes){
   ctx.lineWidth=s.width;ctx.beginPath();ctx.moveTo(s.points[0][0]*w,s.points[0][1]*h);
   for(const [x,y] of s.points)ctx.lineTo(x*w,y*h);
   if(s.points.length===1)ctx.lineTo(s.points[0][0]*w+0.1,s.points[0][1]*h);
   ctx.stroke();
  }
 }
 const move=e=>{
  if(current!==e.pointerId)return;
  const r=canvas.getBoundingClientRect();
  strokes[strokes.length-1].points.push([(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]);
  redraw();
 };
 canvas.onpointerdown=e=>{
  if(current!==null||e.button!==0)return;
  current=e.pointerId;canvas.setPointerCapture(current);strokes.push({width:[1.5,3,5][fields[1].selectedIndex],points:[]});move(e);
 };
 canvas.onpointermove=move;
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(current===e.pointerId)current=null};
 $('undo').onclick=()=>{current=null;strokes.pop();redraw()};
 $('clear').onclick=wipe=()=>{current=null;strokes=[];redraw()};
 new ResizeObserver(redraw).observe(canvas);
}
if(k==='write')practice();
function show(){
 const [a,b,c,d,e,p,q,g]=fields.map(el=>el.tagName==='SELECT'?el.selectedIndex:el.valueAsNumber);
 const [x,y,z]=fields.map(el=>el.value);
 res.removeAttribute('data-invalid');
 const error=msg=>{dia.replaceChildren();res.setAttribute('data-invalid','');result('Check your entries',msg,true);sync()};
 const bad=fields.find(el=>!el.checkValidity());
 if(bad)return error(bad.dataset.caption+' must be between '+bad.min+' and '+bad.max+(bad.step==='1'?' in whole units.':bad.step==='0.01'?' with up to two decimal places.':'.'));
 if(k==='counts'){
  const baseUnits=a*b*c/100;
  const stock=Math.ceil(a*b*c*(100+d)/10000);
  const cost=(stock*Math.round(p*100)+e*Math.round(q*100)+Math.round(g*100))/100;
  bars([['Walk-up stock including spares',stock],['Reserved kits',e]]);
  result(f(stock+e)+' gifts · '+f(stock)+' standard + '+f(e)+' reserved','Estimated spend '+money(cost)+' before tax. Expected walk-up handouts '+f(baseUnits)+'. Fixed costs are counted once. Confirm minimums and carton sizes.');
 }else if(k==='welcome'){
  if(c>a+b)return error('Confirmed cable users cannot exceed the combined office and remote hires.');
  bars([['Stands including spares',a+b+d],['Personal inserts',a+b],['USB-C cables',c]]);
  result(f(a+b)+' kits · '+f(a+b+d)+' stands · '+f(c)+' cables',f(a)+' office kits and '+f(b)+' remote kits. Reserve '+f(d)+' spare stands and leave '+f(a+b-c)+' kits without a cable. Separate office cartons from individual mailers.');
 }else if(k==='ideas'){
  const option=a===0?'Folding stand':a===1?(c?'Braided cable':'Retractable cable'):(c?'Charging stand':'Flat Qi pad');
  path([x,option,b?'Named kit':'Open stock']);
  result('Sample a '+option.toLowerCase(),['Check a thick case and a larger screen. No device connector is required. ','Label the connector pair and charging rating. Test the cable with the intended source. ','Verify alignment with the case fitted. Confirm the input cable and adapter are available. '][a]+(b?'Add a card with the agreed test setup.':'Check that the item fits a badge bag or pocket.'));
 }else if(k==='pair'){
  const steps=['Switch on','Select draw','Open app','Use USB-C','Attach to side','Check adapter'];
  path(['Pen model',b?'Check fit':steps[a],b?'Confirm pair':'Try a line']);
  if(b)result(b===1?'Find the iPad A-number':'Choose another model',b===1?'Check the compatibility list before pairing or buying an adapter.':'An adapter or Bluetooth reset will not add a missing pen protocol. Compare supported pens for this iPad.',true);
  else result(steps[a],['Charge and switch on. Select the pen tool in Notes. No Bluetooth entry is expected.','Allow finger drawing in a touch-enabled app. Check that the conductive tip is in contact.','Use the supported app’s pen menu and follow its pairing instructions.','Enable Bluetooth. Slide the cap open, connect a USB-C cable to the iPad and follow the prompt.','Enable Bluetooth. Center the pen on the compatible magnetic connector and confirm any prompt.','Enable Bluetooth. Use the Lightning connector directly on compatible Lightning models. For supported USB-C iPads use the required USB-C to Apple Pencil Adapter and cable.'][a]);
 }else if(k==='fault'){
  const checks=[
   ['Check the selected ink tool and layer.','Confirm model support, power, tip and connection.','Draw a grid in a second app and remove magnetic covers.'],
   ['Try the default brush on a blank page.','Inspect the nib and try a known-good pen.','Compare the same strip of screen with the cover removed.'],
   ['Check canvas rotation and brush stabilization.','Check display mapping and supported calibration controls.','Rotate the tablet and check whether the offset follows a physical edge.'],
   ['Look for a pen-only mode or hand posture setting.','Confirm active pen support before relying on palm rejection.','Repeat the stroke without resting your palm near that edge.']
  ];
  path([x,y,'Retest']);result('Start with '+['the app','the device','the screen area'][b],checks[a][b]+' Change one variable at a time. Save the results for support.');
 }else if(k==='write'){
  $('tracing').textContent=['e e e   o o o','little tablet','/ / /   — — —'][a];
  result(['Look for closed loops','Check letter height','Compare direction'][a],['Try an e and an o. If the opening fills in, change the ink width.','Keep the tops of the tall letters even. Add the dots and crosses after the word.','Draw five slow strokes side by side, then cross them. Repeat in the notes app to check any gaps.'][a]);
 }else if(k==='clean'){
  path(['Remove phone',b===0?'Lift debris':'Damp cloth','Air dry']);
  result(['Lift loose grit first','Use a barely damp cloth','Blot the mark gently','Check for a color change'][b],
  ['Keep seams and lining dry. ','Test a hidden patch and stop if print transfers. ','Rinse only if the case maker permits it. '][a]+['Use a fresh part of the cloth for each pass.','Inspect the dry case before repeating.','Avoid solvents and aggressive rubbing. If the mark persists, stop and check the care guide.','Compare with a sheltered edge. A permanent color change cannot be washed away.'][b]);
 }else if(k==='silicone'){
  const check=['Grip test','Drop report','Charge test','Pocket test'][a];
  path(['Fit',b===2?'Reject fit':check,b===2?'Refit':'Record']);
  if(b===2)result('Resolve the loose corner first','Check the phone model, protector and button openings. Do not rely on a loose case for protection.',true);
  else result((b?'Next check · ':'Fit first · ')+check,(b?'':'Fit the shell to the intended phone first. ')+['Try the side buttons and a one-handed lift over a padded surface.','Request the precise model, surface, sample count, orientation and post-test function checks.','Compare charging starts with and without the case using the same pad and phone.','Try the case in a normal pocket. Check for snagging and trapped lint.'][a]);
 }else if(k==='print'){
  path([x,y,'Inspect proof']);
  result(['Direct UV trial','Confirm dye-receptive coating','Silicone ink trial','Flexible ink trial','Identify the coating first'][a],
  ['Check adhesion and contrast over the chosen base color. ','Verify the blank’s heat rating and fit after transfer. ','Ask for a qualified silicone system and cure record. Bend the decorated area after curing. ','Test for cracking and color transfer after repeated fitting. ','Obtain a material declaration and sample. '][a]+['Check small type and solid coverage.','Approve a physical color proof with the intended underbase.','Check corner distortion, fixture access and the camera cutout.'][b]);
 }else if(k==='pad'){
  const stand=a===0||a===3,pick=stand?'Stand':'Flat pad';
  path([x,b===2?'Remove metal':pick,c?'Landscape':'Portrait']);
  result(b===2?'Clear the charging area first':'Try a '+pick.toLowerCase(),['Check the charging icon after placement. ','Test a bare phone first, then repeat with the case. ','Remove the plate, wallet and cards before powering the charger. '][b]+(stand?(c?'On a stand, confirm charging after rotating the phone.':'Check the bottom ledge and vertical coil position.'):'On a pad, center the receiver and check for rocking on the camera bump.'),b===2);
 }
 sync();
}
fields.forEach(el=>el.addEventListener('input',show));
$('reset').onclick=()=>{fields.forEach(el=>el.tagName==='SELECT'?el.selectedIndex=0:el.value=el.defaultValue);wipe();show()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(body);$('notice').textContent='Request copied. Review the details before sending.'}catch{$('fallback').hidden=false;$('fallback').select();$('notice').textContent='Copy the selected text below.'}};
window.addEventListener('pageshow',show);
show();
})();

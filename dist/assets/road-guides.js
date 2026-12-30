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
function bars(names,values,unit,limit=0){
 const top=Math.max(.00001,limit,...values.map(Math.abs));
 dia.innerHTML=values.map((v,i)=>'<div class="strip"><span>'+names[i]+'<strong>'+f(v,3)+' '+unit+'</strong></span><i><b style="width:'+100*Math.abs(v)/top+'%"></b></i></div>').join('');
}
function path(arr){dia.innerHTML='<div class="pathway">'+arr.map(v=>'<span>'+v+'</span>').join('<b aria-hidden="true">→</b>')+'</div>'}

const quote=root.querySelector('.quote'), original=new URL(quote.href), valid=()=>fields.filter(x=>!x.disabled).every(x=>x.checkValidity());
function sync(){
 const picks=fields.filter(x=>!x.disabled).map(el=>el.dataset.caption+' '+(el.tagName==='SELECT'?el.value:f(el.valueAsNumber,3)));
 const ok=valid();
 const spec=ok?'Check: '+picks.join(' / '):original.searchParams.get('variant');
 body=base+(ok?'\n\nGuide settings for review\n'+picks.join('\n')+'\n'+res.querySelector('strong').textContent:'');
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
 dia.replaceChildren();
 if(k==='drain'){
  fields[3].disabled=fields[0].selectedIndex!==2;
  fields[3].parentElement.hidden=fields[3].disabled;
 }
 const invalid=fields.find(el=>!el.disabled&&!el.checkValidity());
 if(invalid){result('Check '+invalid.dataset.caption,'Enter a number from '+invalid.min+' to '+invalid.max+'.',true);sync();return}
 const [a,b,c,d,e]=fields.map(el=>el.tagName==='SELECT'?el.selectedIndex:el.valueAsNumber);
 const pick=i=>fields[i].value;
 if(k==='drain'){
  const hrs=a===1?0:a===2?Math.min(d/60,c):c,energy=hrs*b;
  path([f(b)+' W',f(hrs,3)+' h powered',f(energy,3)+' Wh']);
  result((a===3?'If live throughout, ':'')+f(energy/12,3)+' Ah at 12 V',[
   'This covers the adapter and phone only. Check the vehicle’s reserve requirements and disconnect when leaving it parked.',
   'Once the socket actually switches off, this load stops. Other circuits may still be active.',
   'Only the shorter of the timer and parking duration is counted. Verify the shutoff rule for this exact socket.',
   'This assumes the stated average load for the entire stop. Check the manual or unplug the adapter when parked.'][a],a===3);
 }
 if(k==='nocharge'){
  path([pick(0),pick(1),a===3?'Stop':'Home test · '+pick(2)]);
  if(a===3)result('Stop the test','Disconnect only if safe. Follow the device warning and get damaged equipment inspected. Do not try a second supply while a warning is active.',true);
  else if(a===2)result('Check the net gain','Check temperature and any battery charge limit. Compare two timed runs with the screen off, starting at similar levels.');
  else if(a===1)result('Inspect the connection while parked','Support the connector and look for case interference, tension or a loose socket. Stop using damaged parts. Do not wiggle a live plug to reproduce the fault.',true);
  else if(!c)result('Establish a working baseline','Try the phone on a trusted wall charger. '+(b===2?'Use a separate compatible cable for this control.':'Keep the same cable for this test.'));
  else if(c===2)result('Check the phone and cable first','Change one component at a time on a known working wall supply. If a second compatible cable fails too, follow the phone maker’s service guidance.');
  else result(['Check the vehicle port','Isolate the 12 V socket','Compare the integrated lead'][b],['Check the required ignition mode and try another designated charging port with the same cable.','Verify that the socket is enabled and rated for the adapter. Compare a working adapter and the same phone cable.','Try a known working cable on an independent USB output. If only the built-in lead fails, set the unit aside for service.'][b]);
 }
 if(k==='slow'){
  const x=b-a,y=d-c,delta=y-x;
  bars(['Run A','Run B'],[x,y],'pts');
  if(x<0||y<0)result('A battery level fell','The signed changes show net gain or loss. Check background use, temperature and charging limits before comparing sources.',true);
  else if(Math.abs(a-c)>10)result('Match the starting levels','For this comparison, retry closer to the same starting percentage. Charging often tapers near full.',true);
  else result(Math.abs(delta)<.001?'Same measured gain':'Run '+(delta>0?'B':'A')+' gained '+f(Math.abs(delta),3)+' percentage point'+(Math.abs(delta)===1?'':'s')+' more','Both runs lasted '+f(e)+' minutes. Repeat under the same conditions. A battery gauge does not measure input watts.');
 }
 if(k==='place'){
  path([pick(0),'View · '+pick(1),'Airbags · '+pick(2)]);
  if([b,c,d].includes(2))result('Choose another position','A blocked view, an airbag conflict or a local restriction rules out this setup. Recheck from the driver’s seat.',true);
  else if(!b||!c||!d)result('Check '+[!b&&'visibility and controls',!c&&'airbag zones',!d&&'local rules'].filter(Boolean).join(', '),'Check with the actual phone installed in both orientations. '+['Avoid textured or flexible panels.','Check blade support and heater airflow.','Look up the permitted glass area in your state.','Check the shifter and footwell.'][a]);
  else result('Continue with a parked fit test',['Check adhesion on the actual trim.','Make sure the louver stays level under load.','Check the limits of the permitted area and clearance from sensors.','Check the shifter in every position with the vehicle secured.'][a]+' Route cables clear of steering and pedals. Recheck when drivers change.');
 }
 if(k==='fit'){
  path([pick(1),pick(0),c?'Grip only':'Check power']);
  if(d===2)result('Stop and resolve the movement','Check the camera bump, joint, grip and contact area separately. Do not drive with an unstable mount.',true);
  else if(b===3)result('Remove the wallet or grip','Repeat with the plain case. Keep cards and loose objects away from the charging area.');
  else if(!c&&(b===2||a===1))result('Resolve the plate and charging conflict','Keep metal plates out of the charging path. Choose a compatible charging mount and verify the combination before use.',true);
  else if(a===0&&b!==0)result('Verify a matching ring','A plain back or plate cannot establish ring compatibility. Confirm the case and mount maker’s supported combination.');
  else if(a===1&&b!==2)result('Verify a matched plate','Use only the plate and location approved for this passive holder. A magnetic ring may not provide the required contact.');
  else result(d===1?'Check retention under load':'Check the seating surface',(a===2?'Measure the jaws against the cased width and check the buttons. ':'Confirm the contact is flat and test for rotation over a padded surface. ')+(c?'Check clearance for the wired plug.':'Confirm the holder includes a transmitter, then check alignment and sustained charging.'));
 }
 if(k==='reel'){
  const required=a+b,diff=c-required;
  bars(['Required span','Usable span'],[required,c],'cm');
  result(Math.abs(diff)<.001?'Exact reach with no extra margin':f(Math.abs(diff))+' cm '+(diff<0?'short':'to spare'),(diff<0?'Choose a longer stop or shorten the route. ':'Check plug clearance at both ends. ')+(d?'Keep the fixed end seated without tension.':'Check that the reel can sit where the two ends meet.'),diff<0);
 }
 if(k==='split'){
  const gap1=Math.max(0,d-b),gap2=Math.max(0,e-c),total=Math.max(0,d+e-a);
  bars(['C1 target / '+f(b)+' W available','C2 target / '+f(c)+' W available'],[d,e],'W',Math.max(b,c));
  if(b>a||c>a) result('Check the shared power row','A port limit exceeds the shared total. Enter ratings for the same two-port combination.',true);
  else if(total>.00001||gap1>.00001||gap2>.00001)result('At least one target is out of reach',[total>.00001&&'The shared total is '+f(total)+' W short.',gap1>.00001&&'C1 is '+f(gap1)+' W short.',gap2>.00001&&'C2 is '+f(gap2)+' W short.'].filter(Boolean).join(' ')+' These limits overlap. Do not add the shortfalls together.',true);
  else result('Both targets fit the entered watt limits','The devices request '+f(d+e)+' W together. Verify simultaneous voltage profiles, cable ratings and actual device behavior before approval.');
 }
 if(k==='vent'){
  path([pick(0),pick(1),pick(3)]);
  if(a===3||c===2||d===2)result('Remove the holder','Keep the phone supported. Release the grip without bending the slat. Check for damage and choose a compatible attachment point.',true);
  else if(!c||b===2)result('Check the mount drawing first',['Measure blade depth and spacing.','Check support for vertical slats and rotation.','Confirm that a fixed support is available on this vent.'][a]+' Identify the attachment and match the vehicle trim to the fit list.');
  else if(!d)result(b?'Seat the rear hook':'Open the padded clip',(b?'Support the mount while taking up slack without flexing the blade.':'Seat the pads on the approved section and release the clip gently.')+' Support the phone while checking the loaded joint.');
  else result('Check the driver’s view','Verify airbag clearance, control access, heater airflow and cable routing. Remove the mount if it moves in use.');
 }
 if(k==='fold'){
  path([pick(0),pick(1),pick(2)]);
  if(a===3)result('Confirm this cover has a stand','A plain flap may have no support structure. Keep it flat and use a separate stand unless the maker shows a folding position.');
  else if(c)result(c===1?'Check the support':'Check the surface',(c===2?'Use a dry, firm, level desk. ':'Support the tablet and remove extra accessories. ')+['Seat the triangle on a broad face and check the edge contact.','Align the specified locking points.','Check the kickstand hinge and feet.'][a]+' Stop using any damaged support.');
  else if(b===2)result('Verify vertical support','Use portrait only where the cover maker illustrates a short-edge position. Otherwise use a dedicated portrait stand.');
  else if(a===0)result(b?'Support the far edge':'Make a rear triangle',b?'With the screen facing up, use the low position to lift the edge away from you. Keep the near edge on the desk.':'Fold back along both seams and bring the loose edge to its contact point. Rest the base behind the screen.');
  else result(a===1?'Use the marked diagonals':'Open the rear support',a===1?'Follow the crease pattern for the chosen orientation. Do not impose an extra crease.':'Select a permitted angle, then check the feet under light input. Keep the front cover flat.');
 }
 sync();
}
fields.forEach(el=>el.addEventListener('input',show));
$('reset').onclick=()=>{fields.forEach(el=>el.tagName==='SELECT'?el.selectedIndex=0:el.value=el.defaultValue);show()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(body);$('notice').textContent='Request copied. Review the details before sending.'}catch{$('fallback').hidden=false;$('fallback').select();$('notice').textContent='Copy the selected text below.'}};
window.addEventListener('pageshow',show);
show();
})();

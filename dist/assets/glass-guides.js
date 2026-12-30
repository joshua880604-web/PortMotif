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
 const context={apply:'Installation',six:'iPhone 16e',sevenE:'iPhone 17e',base:'iPhone 17',crack:'Impact',pro:'iPhone 17 Pro',cross:'Model pair'}[k];
 const picks=fields.filter(x=>!x.disabled).map(el=>el.dataset.caption+' '+(el.tagName==='SELECT'?el.value:f(el.valueAsNumber,3)));
 const ok=valid();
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
 if(k==='apply'){
  path([x,'Inspect', ['Air','Dust','Rim','Safety'][a]]);
  if(a===3)result('Stop pressing','Keep fingers away from the damaged edge. Arrange safe removal and have the display checked.',true);
  else if(a===1)result('Check for a speck','A fixed dot or fiber can hold the adhesive open. Use the maker’s dust procedure only if the sheet can safely be repositioned. Otherwise replace it.',true);
  else if(b===1)result('Check the case first','Take the case off carefully. Compare the margin on that side with the opposite edge. If the spot clears and returns with the case, change the case or glass fit.',true);
  else if(a===2)result('Inspect the full edge','Look for an off-center sheet, a curved edge or a gap under the adhesive. Avoid adding oil or pressing the glass down. Ask the maker about a replacement.',true);
  else result('Guide clear air to the nearest edge','Use the kit’s soft tool if permitted. Make one gentle pass on intact glass. Stop if the mark stays fixed and check for debris.');
 } else if(k==='six'){
  path([x,'Check code','iPhone 16e']);
  if(b===1&&a===2)result('Check the label again','OVA069zz includes the 16e but does not list the regular 16. Resolve the mismatch with the maker before opening the pack.',true);
  else if(b===1||b===2)result('16e appears on the list', (b===1?'Belkin lists this exact clear glass for the 16e. ':'Keep the exact part reference. ')+'Check that the glass, top opening and any tray match the listed version.');
  else if(b===3)result('Keep the pack sealed','Ask for a version that lists iPhone 16e or get written confirmation for the full code and revision.',true);
  else result(['Look up the full part number','Check the suffix','Verify the e suffix','Find the model list','Confirm the finish'][a],['Some iPhone 13 and 14 kits share glass with 16e. Use the code under the barcode to verify this pack.','Some 13 Pro designs fit. Keep Pro Max and regular Pro stock separate.','The regular 16 front differs. Choose glass that explicitly covers the 16e.','A diagonal alone cannot identify the correct top opening or tray.','The phone label matches. Confirm the exact finish and included applicator.'][a],a!==4);
 } else if(k==='sevenE'){
  path(['16e kit','Tray','17e case']);
  if(b===2||c===2)result('Stop and check the fit', (b===2?'Do not force the tray. Confirm its revision. ':'')+(c===2?'A rim that lifts the sheet needs a different case or a different glass outline.':''),true);
  else if(a===2)result('Confirm the glass first','Find the complete code on the box and ask for a 17e listing before you peel the liner.',true);
  else if(b===0&&a===0)result('Verify the separate tray','The glass listing covers the phone. A separate guide needs its own model check. Keep the liner on.',true);
  else if(b===0)result('Check the supplied tray','Use only the matched kit. Follow its alignment steps and stop if the tray binds.');
  else if(c===0)result('Check the case next','With the alignment method confirmed, inspect all four corners as you refit your intended case.');
  else result('Finish the function checks','Check Face ID, a front photo, call audio and edge swipes. Record the tested kit and case together.');
 } else if(k==='base'){
  path([x,'Selected kit','iPhone 17']);
  if(b===2)result('Choose the regular 17 version','Your selected part does not name the target phone. Check for a different variant before ordering.',true);
  else if(a===1||a===4)result(b===1?'Resolve the conflicting sizes':'Choose a 6.3-inch base 17 kit','The '+x+' has a 6.1-inch display. Check whether the listing changes the actual item when you select iPhone 17. Keep the smaller pack sealed.',true);
  else if(b===1||a===3)result('Check the applicator and case','Match the item at checkout to the listed 17 version. Verify the tray and compare the margins inside your case.');
  else result('Look for both names',a===0?'Belkin OVA159fq includes 16 Pro and 17. Look up your own part code before opening it.':'PGA PG-25AGL16CL covers both. A Pro label alone is insufficient for the regular iPhone 17.',true);
 } else if(k==='crack'){
  path(['After a drop','Visual check','Next step']);
  if(a===1)result('Avoid loose glass','Stop using the device. Keep it away from children and arrange professional removal and a display check.',true);
  else if(b>0&&b<3)result('Arrange display service',b===1?'Lines or dark spots can indicate damage inside the display. Stop using the device and seek service.':'Touch faults after impact call for inspection. Stop using the device. A protector change cannot repair a damaged display.',true);
  else if(b===3||a===0)result('Leave the layers in place','Avoid pressing or bending the glass. Stop using the device until you can have the damaged or uncertain area inspected safely.',true);
  else result('No visible damage reported','A visual check cannot rule out hidden damage. Seek service if lines, touch faults or any sharp edge appear.');
 } else if(k==='pro'){
  if(!valid()){dia.replaceChildren();result('Check your measurements','Use widths from 1 to 150 mm and a shift from 0 to 10 mm. Complete all three fields.',true);}
  else{
   const gap=(a-b)/2, tight=gap-c, wide=gap+c;
   const fmt=v=>(Math.abs(v)>1e-9&&Math.abs(v)<0.001?(v<0?'−':'')+'<0.001':f(Math.abs(v)<1e-9?0:v,3))+' mm';
   path(['Centered<br>'+fmt(gap),'Tighter side<br>'+fmt(tight),'Other side<br>'+fmt(wide)]);
   if(tight< -1e-9)result('The outlines overlap by '+fmt(-tight),'At this section, the case can press against the glass. Recheck centering and the narrowest opening before testing a new sample.',true);
   else if(tight<=1e-9)result('No gap on the tight side','The two edges meet. Check for a narrower sheet or a wider case opening before installing.',true);
   else result(fmt(tight)+' left on the tighter side','This is a straight-edge estimate. Compare it with production variation and check the corners and printed border on a real sample.');
  }
 } else if(k==='cross'){
  const pair=[x,y].sort().join('|');
  const parts={'16 Pro|17':'Belkin OVA159fq and PGA PG-25AGL16CL','16 Pro|17 Pro':'PGA PG-25AGL16CL','17|17 Pro':'PGA PG-25AGL16CL','16 Pro Max|17 Pro Max':'LISEN two-pack for 17 Pro Max and 16 Pro Max','16e|17e':'Spigen AGL03386 and Belkin OVA069zz'};
  const size=m=>m.includes('Max')?'6.9':m.endsWith('e')||m==='16'?'6.1':'6.3';
  path([x+' · '+size(x)+'″','Compare',y+' · '+size(y)+'″']);
  if(x===y)result('Same model name','Confirm the finish, tray and case for this pack. Use fresh adhesive on an intact display.');
  else if(parts[pair])result('Shared design documented',parts[pair]+'. Match your item to the exact listing, then check the included tray and the case for your target phone.');
  else if(size(x)!==size(y))result('Choose glass for iPhone '+y,'These display sizes differ. Keep the '+x+' kit separate and order the '+y+' variant.',true);
  else result('No shared part verified here','These screens share a diagonal. Check the top layout and get explicit approval for the target model before use.',true);
 }
 sync();
}
fields.forEach(el=>el.addEventListener('input',show));
$('reset').onclick=()=>{fields.forEach(el=>el.tagName==='SELECT'?el.selectedIndex=0:el.value=el.defaultValue);show()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(body);$('notice').textContent='Request copied. Review the details before sending.'}catch{$('fallback').hidden=false;$('fallback').select();$('notice').textContent='Copy the selected text below.'}};
window.addEventListener('pageshow',show);
show();
})();

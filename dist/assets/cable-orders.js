(() => {
  'use strict';
  const field=(f,k)=>f.elements.namedItem(k);
  const fmt=v=>v.toLocaleString('en-US');
  const cash=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'});
  const product=document.querySelector('#order-options');
  const transferKey='pm:cable-budget';
  if(product){
    const update=()=>{
      const mark=field(product,'cableMark');
      mark.disabled=field(product,'decoration').value!=='logo';
      mark.closest('label').hidden=mark.disabled;
      const dest=product.querySelector('[data-budget]');
      // Only the public model and order type cross in the URL.
      const u=new URL(dest.href);
      const type=window.pmMOQ.mode(field(product,'decoration').value,field(product,'casepack').value);
      if(type) u.searchParams.set('type',type);else u.searchParams.delete('type');
      dest.href=u.href;
    };
    product.querySelector('[data-budget]').addEventListener('click',event=>{
      if(event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.defaultPrevented) return;
      if(!product.reportValidity()){event.preventDefault();return;}
      const data=Object.fromEntries(new FormData(product));
      if(Number(data.units)>10000000) {event.preventDefault();alert('For quantities over 10 million, continue to quote directly.');return;}
      // No buyer-entered text or quantities in URLs. The fragment is single-use.
      const u=new URL(event.currentTarget.href);
      const token=crypto.getRandomValues(new Uint32Array(2)).join('-');
      try{sessionStorage.setItem(transferKey,JSON.stringify({token,data}));}catch{return;}
      event.preventDefault();u.hash='tool-'+token;
      location.assign(u);
    });
    product.addEventListener('change',update);
    window.addEventListener('pageshow',update); update();
  }
  const bulk=document.querySelector('#configure');
  if(bulk){
    const show=()=>{
      const mark=field(bulk,'branding').value;
      const pack=field(bulk,'wrap').value;
      const prg=window.pmMOQ.mode(['shell','band'].includes(mark)?'logo':mark?'standard':'',pack==='carton'?'print':'');
      for(const card of bulk.querySelectorAll('.model')){
        const sel=card.querySelector('[name=sku]');
        const fb=card.querySelector('.co-feedback');
        fb.hidden=!sel.checked;
        if(fb.hidden)continue;
        const n=field(bulk,'units-'+sel.value).value;
        const s=window.pmMOQ.status(sel.value,n,prg);
        fb.dataset.kind=s.kind;
        const advice=pack==='sleeve'?' Sleeve minimum quoted separately.':'';
        fb.textContent=(prg?s.name+' · ':s.q?'Standard reference · ':'')+s.headline+(s.q && s.kind!=='ok'?' · '+fmt(s.n-s.q)+' short of '+fmt(s.n)+'.':'.')+advice;
      }
    };
    for(const evt of ['input','change'])bulk.addEventListener(evt,show);
    window.addEventListener('pageshow',show);show();
  }
  const f=document.querySelector('form[data-co]');
  if(!f)return;
  const key=f.dataset.co, output=f.querySelector('.co-result'), send=f.querySelector('[type=submit]'),copy=f.querySelector('[data-copy]');
  const el=n=>field(f,n);
  const val=n=>el(n).value;
  const params=new URLSearchParams(location.search);
  const choose=(k,v)=>{if([...el(k).options].some(o=>o.value===v))el(k).value=v;};
  let carried=null;
  if(key==='cost' && location.hash.startsWith('#tool-')){
    try {
      const pending=JSON.parse(sessionStorage.getItem(transferKey));
      if(pending && '#tool-'+pending.token===location.hash && pending.data.sku===params.get('sku')){
        carried=pending.data;
        sessionStorage.removeItem(transferKey);
      }
    }catch{}
    history.replaceState(history.state,'',location.pathname+location.search+'#tool');
    requestAnimationFrame(()=>document.getElementById('tool').scrollIntoView());
  }
  function preset(){
    if(key==='cost'){
      choose('model',params.get('sku')||'CB-003');
      choose('program',params.get('type')||(carried?'standard':'logo'));
      if(carried?.units) el('qty').value=carried.units;
    }else if(key==='oem')choose('model','CB-002');
  }
  preset();
  function block(tag,txt,cls){
    const n=document.createElement(tag);n.textContent=txt;
    if(cls)n.className=cls;
    output.append(n);return n;
  }
  let rows=[], brief='',use='',ready=false;
  function add(sku,q,program,variant){
    rows.push({sku,q,program,variant});
    const s=window.pmMOQ.status(sku,String(q),program);
    const txt=sku+' · '+fmt(q)+' requested / '+fmt(s.n)+' '+s.name.toLowerCase()+' minimum';
    block('div',txt+' · '+(s.kind==='ok'?'Meets reference':fmt(s.n-q)+' short'),s.kind==='ok'?'co-ok':'co-low');
    if(s.kind!=='ok') block('div',s.text,'co-why');
  }
  function bill(z){
    const q=Number(val('qty'+z));
    const cents=name=>Math.round(Number(val(name+z))*100);
    const goods=cents('price')*q, packing=cents('pack')*q, fees=cents('setup')+cents('sample')+cents('ship'), total=goods+packing+fees;
    block('div',(z?'Second quote':'First quote')+' · '+fmt(q)+' units','co-over');
    block('strong',cash(total/100)+' total · '+cash(total/(100*q))+' each');
    block('div','Cables '+cash(goods/100)+' + packing '+cash(packing/100)+' + other charges '+cash(fees/100),'co-why');
    return {q,total};
  }
  function refresh(){
    copy.textContent='Copy summary';ready=false;send.hidden=copy.hidden=true;
    output.replaceChildren();rows=[];brief='';use='';
    if(key==='cost'){
      const other=f.querySelector('.co-other');
      other.disabled=other.hidden=!el('second').checked;
      if(!val('price')){
        block('strong','Enter your unit price to see the total.');
        block('div','You can also try the 500 vs. 1,000 cable example. All example prices are illustrative.');
        return;
      }
    }
    if(f.querySelector('input:enabled:invalid,select:enabled:invalid') || (key==='cost' && (+val('price')<=0 || (el('second').checked && +val('priceB')<=0)))){
      block('strong',key==='cost'?'Check the quantity and unit price for each quote.':'Check the highlighted fields.');
      block('div',key==='cost'?'Use whole quantities, positive prices and nonnegative charges with up to two decimal places.':'Enter a positive whole quantity and use whole percentages from 0 to 100 where applicable.');
      return;
    }
    const model=val('model'),q=+val('qty');
    if(key==='cost'){
      const p=val('program'),a=bill('');
      const selected=carried && carried.sku===model;
      add(model,q,p,selected?carried.variant||'':'');
      if(selected&&carried.variant)block('div','Requested version · '+carried.variant,'co-why');
      brief='Please itemize unit price, any logo setup, packaging, samples and freight. Identify charges already included.';
      if(selected && carried.docs)brief+=' Include available compliance documents.';
      if(selected && carried.sample)brief+=' Confirm sample availability and timing.';
      if(selected && carried.oem)brief+=' Include branding and packaging options.';
      if(selected && !['both','box'].includes(p)){
        const pack=({bulk:'Bulk packing',plain:'Plain retail box',compare:'Compare plain and branded boxes'})[carried.casepack];
        if(pack)brief+=' Packaging preference: '+pack+'.';
      }
      if(el('second').checked){
        const b=bill('B'),diff=b.total-a.total;
        const limit=window.pmMOQ.status(model,String(b.q),p);
        block('div',b.q>=limit.n?'Meets the same minimum':fmt(limit.n-b.q)+' short of the same minimum',b.q>=limit.n?'co-ok':'co-low');
        const unitDiff=b.total/(100*b.q)-a.total/(100*a.q);
        const totalChange=diff?'The second quote costs '+cash(Math.abs(diff)/100)+(diff<0?' less':' more')+' in total.':'Both quotes have the same total.';
        const unitChange=Math.abs(unitDiff)<0.005?'':' Each cable costs '+cash(Math.abs(unitDiff))+(unitDiff<0?' less.':' more.');
        block('div',totalChange+unitChange,'co-difference');
        if(b.q!==q)brief+=' Please also quote '+fmt(b.q)+' units as an alternative quantity for this same version. Do not add the two quantities together.';
      }
      if(selected && carried.cableMark && ['both','logo'].includes(p))block('div','Preferred mark · '+carried.cableMark,'co-why');
      block('div','Prices stay on this page. The inquiry includes the selected cable details, quantities and questions about fees.','co-why');
    }else if(key==='event'){
      const a=Math.round(q*Number(val('ratio'))/100);
      block('strong',fmt(q)+' cables for the event');
      if(q-a)add(model,q-a,val('program'),'USB-C to USB-C');
      if(a)add('CB-005',a,val('program'),'USB-A to USB-C');
      use='Trade show giveaways';
      brief='Please quote each connector version separately. Include proof timing, a sample cost and shipping to the event. Review any below-minimum lines and suggest alternatives.';
      if(q-a && model==='CB-006')brief+=' Confirm usable length and charging power for the reel.';
    }else{
      const checks=[...f.querySelectorAll('[name=audit]')],todo=checks.filter(t=>!t.checked).map(t=>t.value);
      block('strong',todo.length?todo.length+' of '+checks.length+' checks still open':'All six checks marked complete');
      block('div',todo.length?'Request evidence for '+todo.join(', ').toLowerCase()+'.':'Record the signed sample and drawing revision before releasing the order.');
      add(model,q,'oem','OEM review');
      brief=todo.length?'Please address these outstanding checks for the proposed version.\n'+todo.map(t=>'• '+t).join('\n'):'Please confirm production terms against the approved sample and drawing revision.';
      use='OEM development';
    }
    if(key!=='cost')block('div',brief,'co-why');
    ready=true;send.hidden=copy.hidden=false;
    send.textContent=key==='cost'&&el('second').checked?'Request comparable quotes →':'Continue to quote →';
  }
  f.querySelector('[data-demo]')?.addEventListener('click',()=>{
    if([...f.querySelectorAll('input[type=number]')].some(i=>i.value && !i.name.startsWith('qty')) && !confirm('Replace your entries with the example figures?'))return;
    carried=null;
    el('second').checked=true;
    const values={qty:500,price:3.20,pack:.30,setup:50,sample:25,ship:125,qtyB:1000,priceB:2.95,packB:.25,setupB:50,sampleB:25,shipB:175};
    for(const [name,n] of Object.entries(values))el(name).value=n;
    choose('model','CB-003');choose('program','logo');
    refresh();output.scrollIntoView({block:'nearest'});
  });
  copy.onclick=async()=>{
    const summary=output.innerText;
    try{await navigator.clipboard.writeText(summary);copy.textContent='Copied';}
    catch{const range=document.createRange();range.selectNodeContents(output);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);copy.textContent='Selected — copy text';}
  };
  f.addEventListener('submit',ev=>{
    ev.preventDefault();refresh();if(!ready)return;
    const p=new URLSearchParams({source:'moq',cableNotes:brief,cableUse:use});
    if(key==='cost' && carried?.sku===val('model') && carried.cableMark && ['both','logo'].includes(val('program')))p.set('cableMark',carried.cableMark);
    for(const r of rows){
      p.append('sku',r.sku);p.append('moqUnits',r.q);p.append('moqMode',r.program);p.append('variant',r.variant);
    }
    window.pmTransfer(new URL(f.action).pathname,p);
  });
  f.addEventListener('reset',()=>queueMicrotask(()=>{carried=null;preset();refresh();}));
  for(const evt of ['input','change'])f.addEventListener(evt,refresh);
  window.addEventListener('pageshow',refresh);refresh();
})();

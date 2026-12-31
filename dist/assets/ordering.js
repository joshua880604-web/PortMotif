// Keep the same per-version calculation on product, guide and quote pages.
(() => {
  'use strict';
  const products={"CB-001":{"name":"Braided USB-C to USB-C Cable","path":"/usb-c-cables/braided-usb-c-cable/","by":"connector pair, length and color","v":[300,500,1000,3000],"group":"","photo":"/assets/small/cb001-420.webp"},"CB-002":{"name":"100W Braided USB-C Cable","path":"/usb-c-cables/100w-braided-usb-c-cable/","by":"connector pair, length and color","v":[300,500,1000,3000],"group":"","photo":"/assets/small/cb002-420.webp"},"CB-003":{"name":"60W Braided USB-C to USB-C Cable","path":"/usb-c-cables/60w-braided-usb-c-cable/","by":"connector pair, length and color","v":[300,500,1000,3000],"group":"","photo":"/assets/small/cb003-420.webp"},"CB-004":{"name":"240W Braided USB-C Cable","path":"/usb-c-cables/240w-braided-usb-c-cable/","by":"connector pair, length and color","v":[300,500,1000,3000],"group":"","photo":"/assets/small/cb004-420.webp"},"CB-005":{"name":"Braided USB-A to USB-C Cable","path":"/usb-c-cables/braided-usb-a-to-usb-c-cable/","by":"connector pair, length and color","v":[300,500,1000,3000],"group":"","photo":"/assets/small/cb005-420.webp"},"CB-006":{"name":"Retractable USB-C to USB-C Cable","path":"/usb-c-cables/retractable-usb-c-cable/","by":"reel design, length and color","v":[100,300,500,2000],"group":"Retractable cable","photo":"/assets/small/cb006-420.webp"}};
  const modes={"standard":"Standard","logo":"Custom logo","box":"Custom printed box","both":"Logo + printed box","oem":"OEM/ODM redesign"};
  const fmt=n=>Number(n).toLocaleString('en-US');
  const valid=n=>/^[1-9]\d{0,8}$/.test(String(n));
  const mode=(dec,pack)=>{
    if(dec==='oem')return 'oem';
    if(pack==='print')return dec==='logo'?'both':'box';
    return ['logo','standard'].includes(dec)?dec:'';
  };
  const status=(sku,qty,program)=>{
    const p=Object.hasOwn(products,sku)?products[sku]:null;
    const q=valid(qty)?Number(qty):0;
    const type=Object.hasOwn(modes,program)?program:'';
    const label=modes[type] || 'Standard reference';
    const sample=q>0 && q<=5;
    if(!p) return {q,name:'Custom specification',headline:'Individual review',text:sample?'Request paid sample availability, cost and freight.':'Send the specification and volume for a project minimum.',kind:'review'};
    const [a,l,b,o]=p.v;
    const n=({standard:a,logo:l,box:Math.max(a,b),both:Math.max(a,l,b),oem:o})[type||'standard'];
    const pack=['both','box'].includes(type);
    const floor=type==='both'?l:a;
    const intro=pack ? fmt(floor)+(type==='both'?' logo units':' standard units')+' · '+fmt(b)+' printed boxes. ' : '';
    const extra=type==='oem'?' Tooling and compliance need separate review.':!type?' Choose an order type to refine this estimate.':'';
    const data={name:label,n,q,pack,b,floor,intro,kind:'review',headline:'Project review',text:''};
    if(!n) {
      data.text=sample?'Ask about paid evaluation samples. The redesign needs a project review.':'Send the stylus requirements and target volume for an engineering review.';
      return data;
    }
    if(!q){
      data.headline=(!type?'Standard · ':'')+fmt(n)+' units per version';
      data.kind='initial';
      data.text=intro+(qty ? 'Enter a positive whole number of up to nine digits.' : 'Enter your target quantity to check this version.')+extra;
    } else if(q>=n){
      data.kind='ok';
      data.headline='Meets the '+fmt(n)+'-unit starting quantity';
      data.text=intro+'Confirm the final version, pricing and timing by quote.'+extra;
    } else {
      const diff=n-q;
      data.headline=sample?'Paid sample review':q>=20&&q<=100?'Trial order review':'Below the starting quantity';
      const desc=sample?'Confirm sample availability, fees and freight.':
        q>=20&&q<=100?'Ask about a small run, setup fees and unit price.':
        pack && q>=floor?'Ask for plain packaging or approval to pay for the full box run and reserve '+fmt(b-q)+' extra '+(b-q===1?'box.':'boxes.'):
        'Request a smaller run and a separate setup quote.';
      data.text=intro+fmt(diff)+(pack && q>=floor?(diff===1?' box':' boxes'):'')+' short of '+fmt(n)+'. '+desc+extra;
    }
    return data;
  };
  function show(note,s){
    note.hidden=false;
    note.dataset.kind=s.kind;
    const title=document.createElement('strong');
    title.textContent=s.headline;
    note.replaceChildren(title,document.createTextNode(s.text));
  }
  function summary(sku,qty,program){
    if(!Object.hasOwn(products,sku))return '';
    const s=status(sku,qty,program);
    const label=Object.hasOwn(modes,program)?modes[program]:'Customization to confirm';
    if(!s.n) return label+' · Please confirm the project MOQ.'+(s.q && s.q<=5?' Please quote paid samples and freight.':'');
    const next=s.q<=5 && s.q?'Please quote paid samples and freight.':
      s.q && s.q<s.n ? (s.q>=20&&s.q<=100?'Please review trial pricing and setup.':
        s.pack && s.q>=s.floor?'Please check an alternative for the extra boxes.':'Please review a smaller run and setup fees.'):'Please confirm the minimum.';
    return label+' · '+(program?'MOQ guide':'Standard guide')+' '+fmt(s.n)+(s.pack?' boxed units':' units')+'. '+next;
  }
  const field=(r,name)=>r.querySelector('[name="'+name+'"]');
  const line=r=>summary(field(r,'sku').value,field(r,'quantity').value,field(r,'orderMode').value);
  function bind(row,program) {
    const sku=field(row,'sku'), qty=field(row,'quantity'), select=field(row,'orderMode');
    const panel=row.querySelector('.moq-line');
    const render=()=>{
      panel.hidden=!Object.hasOwn(products,sku.value);
      select.disabled=panel.hidden;
      if (panel.hidden) select.value='';
      if(panel.hidden)return;
      const data=status(sku.value,qty.value,select.value);
      const pack=field(row,'casepack').value.trim();
      if((/^(Plain retail box|Bulk packing)$/i.test(pack) && ['both','box'].includes(select.value)) ||
         (/^Branded retail box$/i.test(pack) && ['standard','logo'].includes(select.value))){
        data.kind='review';
        data.text='Check the packaging field. The order type and packaging request differ. '+data.text;
      }
      show(panel.querySelector('.moq-note'),data);
    };
    select.value=Object.hasOwn(modes,program)?program:'';
    for(const event of ['input','change'])row.addEventListener(event,render);
    render();
  }
  window.pmMOQ={mode,status,bind,summary,line};
  const product=document.querySelector('#order-options [name=decoration]')?.form;
  if(product){
    function render(){
      const get=name=>product.elements.namedItem(name).value;
      const choice=get('casepack'),sku=get('sku');
      const data=status(sku,get('units'),mode(get('decoration'),choice));
      if(['compare','shown'].includes(choice))data.text+=' For a custom box, allow '+fmt(products[sku].v[2])+' boxes per print run.';
      show(product.querySelector('.moq-note'),data);
    }
    product.addEventListener('input',render);
    product.addEventListener('change',render);
    document.querySelector('.pf-pack-action')?.addEventListener('click',()=>queueMicrotask(render));
    render();
  }
  const quick=document.querySelector('#quick-form .moq-quick .moq-note');
  if(quick){
    const f=quick.closest('form');
    const hint=quick.textContent;
    const render=()=>{
      const sku=f.elements.interest.value.trim().toUpperCase();
      const q=f.elements.estimate.value;
      if(Object.hasOwn(products,sku)){
        const s=status(sku,q,'');
        if(s.q)s.headline='Standard · '+s.headline;
        s.text='Logo from '+fmt(products[sku].v[1])+' units. '+s.text.split(' Choose an order type')[0];
        show(quick,s);
      }else{
        quick.dataset.kind='review';
        quick.textContent=valid(q)&&+q<=5?'Ask about paid samples, preparation time and freight.':valid(q)&&+q>=20&&+q<=100?'Ask for a trial review or a regular run. Enter a cable SKU to check its quantity.':hint;
      }
    };
    f.addEventListener('input',render);
    window.addEventListener('pageshow',render);
    render();
  }
  const calc=document.getElementById('moq-calculator');
  if(!calc)return;
  const rows=calc.querySelector('.moq-rows');
  const add=calc.querySelector('[data-add]');
  const total=calc.querySelector('[data-summary]');
  const transfer=calc.querySelector('[data-transfer]');
  const preset=()=>new URLSearchParams(location.search).get('sku');
  let dirty=false;
  function refresh(){
    let units=0,ok=0,missing=0;
    const size=rows.children.length;
    [...rows.children].forEach((row,i)=>{
      row.querySelector('legend').textContent='Version '+(i+1);
      row.querySelector('[data-remove]').hidden=size===1;
      row.querySelector('[data-remove]').setAttribute('aria-label','Remove version '+(i+1));
      const get=name=>field(row,name).value;
      const sku=get('sku'), product=products[sku], s=status(sku,get('units'),get('program'));
      const pic=row.querySelector('img'), view=row.querySelector('.moq-view');
      if(pic.getAttribute('src')!==product.photo)pic.src=product.photo;
      view.href=product.path;
      view.setAttribute('aria-label','See '+sku+' specifications');
      row.querySelector('.moq-selected').textContent=sku+' · '+product.name;
      row.querySelector('.moq-basis').textContent='Separate by '+product.by+'.';
      show(row.querySelector('.moq-note'),s);
      const meter=row.querySelector('.moq-meter');
      meter.replaceChildren();
      const bar=(name,n)=>{
        const group=document.createElement('div');
        const cap=document.createElement('span');
        cap.textContent=name+' · '+fmt(s.q)+' / '+fmt(n);
        const measure=document.createElement('progress');
        measure.max=n;measure.value=Math.min(s.q,n);
        measure.setAttribute('aria-label',name);
        if(s.q>=n)measure.classList.add('met');
        group.append(cap,measure);meter.append(group);
      };
      if(s.n){
        if(s.pack){
          bar(get('program')==='both'?'Logo units':'Standard units',s.floor);
          bar('Printed boxes',s.b);
        }else bar(s.name,s.n);
      }
      units+=s.q||0;
      if(!s.q)missing++;
      if(s.kind==='ok')ok++;
    });
    total.textContent=missing?'Enter a quantity for each version.':fmt(units)+(units===1?' piece':' pieces')+' requested · '+(size===1?'1 version':ok+' of '+size+' versions meet the starting quantity.');
    add.disabled=size>=40;
  }
  function append(sku,prg,qty,variant=''){
    const row=document.getElementById('moq-row').content.firstElementChild.cloneNode(true);
    field(row,'sku').value=sku;field(row,'units').value=qty;
    field(row,'program').value=prg;field(row,'variant').value=variant;
    row.querySelector('[data-remove]').onclick=()=>{
      const next=row.nextElementSibling||row.previousElementSibling;
      if(!next)return;
      row.remove();dirty=true;refresh();field(next,'sku').focus();
    };
    rows.append(row);
    return row;
  }
  function example(type){
    rows.replaceChildren();
    if(type==='lengths'){
      append('CB-003','logo',300,'1 m');append('CB-003','logo',200,'2 m');
    }else if(type==='reel')append('CB-006','logo',300,'1 m');
    else if(type==='box')append('CB-003','both',500,'1 m');
    else if(Object.hasOwn(products,preset()))append(preset(),'standard',products[preset()].v[0]);
    else append('CB-003','logo',500);
    dirty=false;refresh();
  }
  for(const trigger of calc.querySelectorAll('[data-example]')){
    trigger.onclick=()=>{
      if(!dirty || confirm('Replace the current entries with this example?'))example(trigger.dataset.example);
    };
  }
  for(const ev of ['input','change'])rows.addEventListener(ev,()=>{dirty=true;refresh()});
  add.onclick=()=>{
    const prev=rows.lastElementChild;
    const row=append(field(prev,'sku').value,field(prev,'program').value,'');
    dirty=true;refresh();field(row,'variant').focus();
  };
  calc.onsubmit=event=>{
    event.preventDefault();
    const data=new URLSearchParams({source:'moq'});
    for(const row of rows.children){
      const get=name=>field(row,name).value;
      if(!valid(get('units'))){field(row,'units').focus();return;}
      data.append('sku',get('sku'));
      data.append('variant',get('variant').trim());
      data.append('moqUnits',get('units'));
      data.append('moqMode',get('program'));
    }
    window.pmTransfer(new URL(transfer.dataset.transfer,location.origin).pathname,data);
  };
  example();
  calc.hidden=false;
})();

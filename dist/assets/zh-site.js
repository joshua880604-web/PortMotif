(() => {
  const el = id => document.getElementById(id);
  const photo = document.querySelector('.dzoom img');
  if (photo) {
    const dialog = document.querySelector('.dmodal');
    const choices = document.querySelectorAll('[data-photo]');
    const name = photo.alt;
    choices.forEach(btn => btn.onclick = () => {
      choices.forEach(b => b.setAttribute('aria-pressed', b === btn));
      photo.src = btn.dataset.photo;
      photo.alt = name + ' – ' + btn.textContent;
    });
    photo.parentElement.onclick = () => {
      const image = dialog.querySelector('img');
      image.src = photo.src;
      image.alt = photo.alt;
      dialog.showModal();
    };
    dialog.onclick = () => dialog.close();
  }
  const quick = el('quick-form'), form = el('quote-form');
  const lang = document.querySelector('.dlang');
  if (form && lang) { lang.search = location.search; }
  if (!quick) return;
  function bind(f, output, box, opener, copy, status, compose) {
    const body = el(output), result = el(box), open = el(opener), notice = el(status);
    function reset() {
      body.value = '';
      result.hidden = true;
      open.removeAttribute('href');
      notice.textContent = '';
    }
    f.addEventListener('input',reset);
    f.addEventListener('change',reset);
    f.addEventListener('submit',e=>{
      e.preventDefault();
      const parts = compose(f.elements);
      const subject = f===form ? 'PortMotif - 技术询价' : 'PortMotif - 快速询价';
      body.value = parts.join('\n');
      const prefix='mailto:sales@hontan.com.cn?subject='+encodeURIComponent(subject);
      const href=prefix+'&body='+encodeURIComponent(body.value.replace(/\n/g,'\r\n'));
      open.hidden = href.length>1900;
      open.href = open.hidden ? prefix : href;
      notice.textContent = open.hidden ? '请复制正文或下载邮件草稿。' : '';
      result.hidden=false;
      body.focus();
    });
    el(copy).onclick = async ()=>{
      try { await navigator.clipboard.writeText(body.value); notice.textContent='已复制询价内容。'; }
      catch {body.focus();body.select();notice.textContent='请复制选中的文字。';}
    };
    return reset;
  }
  quick.hidden=false;
  bind(quick,'quick-text','quick-result','quick-open','quick-copy','quick-status',
    f=>['您好！','', '我们希望了解以下产品的报价：'+f.interest.value.trim()+'。',
    '数量： '+(f.estimate.value||'请告知起订量。'),f.note.value,'',f.buyer.value,f.business.value,f.reply.value]);
  if (!form) return;
  const {params:parms,restore}=window.pmBrief;
  const lines=el('dlines'), fields=form.elements, files=el('rfq-files');
  const rows=()=>Array.from(lines.children);
  const sku=parms.get('sku');
  function mode() {
    const full=['#engineering-rfq','#saved-list'].includes(location.hash)||(!location.hash && (sku || window.pfList.read().items.length));
    form.parentElement.hidden=!full;
    if (lang) lang.hash = full ? "engineering-rfq" : "quick-inquiry";
    el('quick-inquiry').hidden=!!full;
    document.querySelectorAll('.dmodes a').forEach(a=>a.setAttribute('aria-current',String((a.hash==='#engineering-rfq')===!!full)));
    if(location.hash) el('inquiry-type').scrollIntoView();
  }
  for(const [a,b] of [['buyer','contact'],['business','company'],['reply','email']]) {
    const qa=quick.elements[a], qb=fields[b];
    for (const [from,to] of [[qa,qb],[qb,qa]]) from.addEventListener('change',()=>{
      if (!to.value || to.value === to.dataset.prev) {
        to.value=from.value;
        to.dataset.prev=from.value;
        to.dispatchEvent(new Event('input',{bubbles:true}));
      }
    });
  }
  function list() {
    return rows().map(row=>({sku:row.elements.model.value,qty:row.elements.qty.value,variant:row.elements.spec.value.trim(),pack:row.elements.casepack.value.trim()}));
  }
  const reset=bind(form,'quote-text','qresult','open-quote-email','qcopy','quote-status', f=>[
    '定制生产询价','',...list().map((v,i)=>(i+1)+'. '+(v.sku==='CUSTOM'?'定制项目':rows()[i].elements.model.selectedOptions[0].text)+' · '+v.qty+' 件\n'+v.variant+(v.pack?'\n'+form.dataset.pack+': '+v.pack:'')),
    '', '收货地： '+f.country.value, f.requirements.value,
    ...window.pmProjectText(),
    ...(f.reviewBrief?.value ? [f.reviewBrief.value] : []),
    f.nda.checked?'请先签署保密协议，再交换技术文件。':'附件： '+(Array.from(files.files,x=>x.name).join(', ')||'无'),
    '请按型号提供起订量、样品费用、单价与交期。','',f.contact.value,f.company.value,f.email.value
  ]);
  function renumber() {
    rows().forEach((row,i)=>{
      row.querySelector('legend').textContent='产品 '+(i+1);
      row.querySelector('button').hidden=rows().length===1;
    });
    el('add').disabled=rows().length>=120;
    reset();
  }
  function add(v={}) {
    const row=el('dline').content.firstElementChild.cloneNode(true);
    lines.append(row);
    const f=row.elements;
    if (Array.from(f.model.options).some(o=>o.value===v.sku))f.model.value=v.sku;
    f.qty.value=v.qty||'';
    f.spec.value=v.variant||'';
    f.casepack.value=v.pack||'';
    const sync=()=>{ f.spec.required=f.model.value==='CUSTOM'; f.spec.placeholder=f.spec.required?'请描述产品及技术要求':'适配设备、接头、颜色、印刷或包装';};
    f.model.onchange=sync;
    sync();
    row.querySelector('button').onclick=()=>{row.remove();renumber();};
    renumber();
    return row;
  }
  const saved=restore ? {...restore,items:restore.items.map(x=>({...x,sku:x.sku||'CUSTOM'}))} : window.pfList.read();
  saved.items.forEach(add);
  fields.requirements.value=saved.notes;
  const units=parms.get('units'), days=parms.get('days');
  if(!rows().length || (sku && (units||!saved.items.some(i=>i.sku===sku))))add({sku,qty:/^[1-9]\d{0,8}$/.test(units)?units:''});
  if (/^[1-9]\d{0,2}$/.test(days)) fields.requirements.value+='\n计划生产天数: '+days;
  if(sku && !location.hash)history.replaceState(null,'',location.pathname+location.search+'#engineering-rfq');
  el('add').onclick=()=>add().elements.model.focus();
  el('save').onclick=()=>{
    const items=list();
    if(items.some(i=>i.pack.length>160)) {el('memory').textContent='请将包装描述限制在 160 字以内再保存。';return;}
    el('memory').textContent=window.pfList.write({items,notes:fields.requirements.value,terms:fields.written.checked})?'清单仅保存在当前标签页内。':'保存失败，请检查填写内容。';
  };
  el('clear').onclick=()=>{window.pfList.write(null);el('memory').textContent='已清空清单，当前表单内容仍保留。';};
  function filesChanged(){
    if(fields.nda.checked)files.value='';
    el('file-area').hidden=files.disabled=fields.nda.checked;
    const a=Array.from(files.files);
    const err=a.length>5||a.reduce((n,f)=>n+f.size,0)>1e7||a.some(f=>!f.size||!/[.](pdf|xlsx|csv|jpg|jpeg|png|webp|step|stp|dwg|dxf)$/i.test(f.name))?'请检查附件格式和大小。最多 5 个非空文件，总计不超过 10 MB。':'';
    files.setCustomValidity(err);
    el('file-state').textContent=files.disabled?'请在保密协议签署后再发送文件。':err||a.map(f=>f.name).join(', ');
  }
  fields.nda.onchange=files.onchange=filesChanged;
  filesChanged();mode();window.addEventListener('hashchange',mode);
})();

(() => {
 const check=document.querySelector('.plcheck');
 if(!check || !window.pmTransfer)return;
 const tests=JSON.parse(document.getElementById('plchecks').textContent);
 const sku=check.elements.sku;
 const update=()=>check.querySelector('output').textContent=tests[sku.value];
 sku.addEventListener('change',update);
 update();
 check.hidden=false;
})();

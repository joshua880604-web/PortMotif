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
      const subject = f===form ? 'PortMotif - 技術見積もり' : 'PortMotif - 簡易見積もり';
      body.value = parts.join('\n');
      const prefix='mailto:sales@hontan.com.cn?subject='+encodeURIComponent(subject);
      const href=prefix+'&body='+encodeURIComponent(body.value.replace(/\n/g,'\r\n'));
      open.hidden = href.length>1900;
      open.href = open.hidden ? prefix : href;
      notice.textContent = open.hidden ? '本文をコピーするかメールを保存してください。' : '';
      result.hidden=false;
      body.focus();
    });
    el(copy).onclick = async ()=>{
      try { await navigator.clipboard.writeText(body.value); notice.textContent='コピーしました。'; }
      catch {body.focus();body.select();notice.textContent='選択した文章をコピーしてください。';}
    };
    return reset;
  }
  quick.hidden=false;
  bind(quick,'quick-text','quick-result','quick-open','quick-copy','quick-status',
    f=>['PortMotif ご担当者様','', '下記の製品のお見積もりをお願いいたします。\n製品名　'+f.interest.value.trim(),
    'ご希望数量　 '+(f.estimate.value||'最小ロットをご案内ください。'),f.note.value,'',f.buyer.value,f.business.value,f.reply.value]);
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
    '受注生産のお見積もり依頼','',...list().map((v,i)=>(i+1)+'. '+(v.sku==='CUSTOM'?'特注品':rows()[i].elements.model.selectedOptions[0].text)+' · '+v.qty+'個\n'+v.variant+(v.pack?'\n'+form.dataset.pack+': '+v.pack:'')),
    '', '納入先　 '+f.country.value, f.requirements.value,
    ...window.pmProjectText(),
    ...(f.reviewBrief?.value ? [f.reviewBrief.value] : []),
    f.nda.checked?'資料共有前に秘密保持契約の締結を希望します。':'添付ファイル　 '+(Array.from(files.files,x=>x.name).join(', ')||'なし'),
    '型番別の最小ロット、試作費、単価、納期をお知らせください。','',f.contact.value,f.company.value,f.email.value
  ]);
  function renumber() {
    rows().forEach((row,i)=>{
      row.querySelector('legend').textContent='品目 '+(i+1);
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
    const sync=()=>{ f.spec.required=f.model.value==='CUSTOM'; f.spec.placeholder=f.spec.required?'製品名と仕様をご記入ください':'機器名、端子、色、印刷、包装など';};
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
  if (/^[1-9]\d{0,2}$/.test(days)) fields.requirements.value+='\n予定生産日数: '+days;
  if(sku && !location.hash)history.replaceState(null,'',location.pathname+location.search+'#engineering-rfq');
  el('add').onclick=()=>add().elements.model.focus();
  el('save').onclick=()=>{
    const items=list();
    if(items.some(i=>i.pack.length>160)) {el('memory').textContent='保存するには包装の説明を160文字以内にしてください。';return;}
    el('memory').textContent=window.pfList.write({items,notes:fields.requirements.value,terms:fields.written.checked})?'一覧をこのタブに保存しました。':'保存できません。入力内容をご確認ください。';
  };
  el('clear').onclick=()=>{window.pfList.write(null);el('memory').textContent='一覧を消去しました。フォームの入力内容は残っています。';};
  function filesChanged(){
    if(fields.nda.checked)files.value='';
    el('file-area').hidden=files.disabled=fields.nda.checked;
    const a=Array.from(files.files);
    const err=a.length>5||a.reduce((n,f)=>n+f.size,0)>1e7||a.some(f=>!f.size||!/[.](pdf|xlsx|csv|jpg|jpeg|png|webp|step|stp|dwg|dxf)$/i.test(f.name))?'ファイルの形式と容量をご確認ください。空のファイルは添付できません。5件、合計10 MBまでです。':'';
    files.setCustomValidity(err);
    el('file-state').textContent=files.disabled?'契約締結後に資料をお送りください。':err||a.map(f=>f.name).join(', ');
  }
  fields.nda.onchange=files.onchange=filesChanged;
  filesChanged();mode();window.addEventListener('hashchange',mode);
})();

(() => {
 const form=document.querySelector('.plcalc:not(.plcheck)');
 if (!form) return;
 const out=form.querySelector('output');
 const val=k=>form.elements[k].valueAsNumber;
 const fmt=(n,d=3)=>n.toLocaleString('ja-JP',{maximumFractionDigits:d,maximumSignificantDigits:5});
 form.addEventListener('input',()=>out.textContent='');
 form.addEventListener('submit',e=>{
  e.preventDefault();
  if(form.elements.awg){
   const d=0.127*92**((36-val('awg'))/39);
   out.textContent=val('awg')+' AWG · 断面積 '+fmt(Math.PI*d*d/4)+' mm² · 直径 '+fmt(d)+' mm';
  }else{
   const drop=2*val('len')*.0175*val('amp')/val('area');
   out.textContent=drop>=val('volt')?'電圧降下が電源電圧以上です。負荷と導体の断面積を確認してください。':'電圧降下 '+fmt(drop)+' V ('+fmt(100*drop/val('volt'))+'%) · 受電端電圧 '+fmt(val('volt')-drop)+' V · 電力損失 '+fmt(drop*val('amp'))+' W';
  }
 });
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

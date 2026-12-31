(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const many = s => Array.from(document.querySelectorAll(s));
  if (el('find')) {
    const cards = many('.entry'), tabs = many('[data-filter]'), input = el('find');
    const fold = str => str.toLowerCase().replace(/[^a-z0-9]+/g,'');
    const anchors = ['all','new','usb-c','power','screens','cases','tablets','mounts','gifts','pens'];
    const filter = () => {
      const i = Math.max(0,anchors.indexOf(location.hash.slice(1)));
      const tokens = input.value.trim().split(/\s+/).map(fold);
      tabs.forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j));
      let n = 0;
      for(const card of cards) {
        const cat = !i || (i===1 ? !!card.querySelector('em') : card.dataset.group===tabs[i].dataset.filter);
        const words = (Array.from(card.querySelectorAll('div.cat,h2,p')).map(e=>e.textContent).join(' ')+' '+card.dataset.tags).toLowerCase().split(/[^a-z0-9]+/g);
        const chunks = words.map((w,i)=>w+words.slice(i+1,i+3).join(''));
        card.hidden = !cat || !tokens.every(t=>!t||chunks.some(w=>w.startsWith(t)));
        n += card.hidden ? 0 : 1;
      }
      el('count').textContent = n+' guide'+(n===1?'':'s');
      el('nothing').hidden = !!n;
    };
    const pick = i => {
      history.replaceState(null,'',location.pathname+location.search+'#'+anchors[i]);
      filter();
    };
    tabs.forEach((btn,i)=>btn.addEventListener('click',()=>pick(i)));
    el('nothing').querySelector('button').onclick=()=>{input.value='';pick(0);input.focus()};
    input.oninput=filter;
    window.addEventListener('pageshow',filter);
    window.addEventListener('hashchange',filter);
    filter(); return;
  }
  const host=document.querySelector('[data-guide]');
  if(!host)return;
  const k=host.dataset.guide, panel=el('diagram'), result=el('result');
  const labels=host.querySelectorAll('input, select');
  const btns=many('.choices button');
  // Cloudflare can rewrite mailto links before its email decoder runs.
  const mail=many('.draft'), initial=decodeURIComponent(el('request').dataset.draft);
  const subject=new URL(initial).searchParams.get('subject');
  const template=new URL(initial).searchParams.get('body');
  const notice=el('notice').textContent;
  const quote=host.querySelector('.quote'), quoteBase=quote.href;
  let draft=template, selected='A5';
  const svg=(view,desc,content)=>'<svg viewBox="0 0 '+view+'" role="img" aria-label="'+desc+'" xmlns="http://www.w3.org/2000/svg">'+content+'</svg>';
  const text=(x,y,l,s=15,color='#274c54',a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" fill="${color}" font-size="${s}" font-weight="650">${l}</text>`;
  const note=(big,more)=>{result.innerHTML='<strong>'+big+'</strong><span>'+more+'</span>'};
  const pinRows={
    A:['GND','TX1+','TX1−','VBUS','CC1','D+','D−','SBU1','VBUS','RX2−','RX2+','GND'],
    B:['GND','TX2+','TX2−','VBUS','CC2','D+','D−','SBU2','VBUS','RX1−','RX1+','GND']};
  const pinClass = n=>n==='—'?0:/GND|VBUS/.test(n)?1:/^CC|VCONN/.test(n)?2:/^D/.test(n)?3:/SBU/.test(n)?5:4;
  const pinText = (n,g)=>({GND:'Power return. Check shell termination separately.',VBUS:'Power bus. The voltage depends on the source and the agreed power contract.',
    VCONN:'Plug position for supplying cable electronics when required. This is separate from the VBUS power path.',
    '—':'Contact omitted on the standard plug. The USB 2.0 pair uses A6 and A7.',
    CC:'Configuration channel through the cable for attachment and power communication.'}[n]||
    ['','','Detects attachment and plug orientation. One CC path is active in a normal connection.','USB 2.0 differential data pair. Check D+ and D− polarity.','High-speed differential pair. Actual capability depends on routing and mode.','Sideband contact used by supported alternate modes.'][g]);
  function pins(v) {
    if(!panel.querySelector('.pinmap')){
      panel.innerHTML='<div class="scrollpin"><div class="pinmap" role="group" aria-label="Select a connector position"></div></div><small class="legend">Mating face · Row A above row B · Tap a position for details</small>';
      const m=panel.querySelector('.pinmap');
      for(let i=0;i<24;i++){
        const p=document.createElement('button');
        p.type='button';
        p.onclick=()=>{selected=p.dataset.contact;update()};
        m.appendChild(p);
      }
    }
    panel.querySelectorAll('.pinmap button').forEach((p,i)=>{
      const r=i<12?'A':'B';
      const n=((r==='B')!==Boolean(v.end))?12-i%12:i%12+1;
      const id=r+n, signal=(v.end&&({A5:'CC',B5:'VCONN',B6:'—',B7:'—'})[id])||pinRows[r][n-1],g=pinClass(signal);
      p.dataset.contact=id;
      p.className='pin p'+g+(v.highlight&&v.highlight!==g?' fade':'');
      p.innerHTML='<span>'+id+'</span><b>'+signal+'</b>';
      p.setAttribute('aria-pressed',id===selected);
      if(id===selected)note((v.end?'Plug':'Receptacle')+' · '+id+' · '+signal,pinText(signal,g));
    });
  }
  function cable(v){
    const cc=!!v.plugs;
    const paths=[['VBUS','1','A4, A9, B4, B9',1],['GND','4','A1, A12, B1, B12',1],['D+','3','A6',2],['D−','2','A7',2],['CC',cc?'A5':'Local Rp','A5',3]];
    const titles=['USB 2.0 signal map','Power and return','USB 2.0 data pair','Configuration channel'];
    const exp=['The map groups common contacts. Shielding and cable electronics require their own drawing notes.',
    'Confirm the full current path and voltage drop under load, including the return and connector losses.',
    'USB 2.0 uses one D+ and one D− path. Test a file transfer with the USB-C plug in each orientation.',
    cc?'A5 connects CC through the cable. B5 is the plug’s VCONN position for applicable cable electronics.':'A standard legacy USB-A to USB-C cable has a local 56 kΩ pull-up from CC to VBUS at the USB-C plug. USB-A has no CC contact.'];
    let out='<div class="wiremap"><div class="wirehead"><b>'+(cc?'USB-C':'USB-A')+' plug</b><b>USB-C plug</b></div>';
    for(const [name,left,right,g]of paths){
      const stop=!cc&&g===3;
      out+='<div class="wireline g'+g+(v.path&&g!==v.path?' fade':'')+'"><span>'+(stop?'No CC pin':cc?right:left)+'</span><b class="'+(stop?'local':'')+'"><i>'+name+'</i></b><span>'+(stop?'A5 · local Rp':right)+'</span></div>';
    }
    panel.innerHTML=out+'</div>';
    note(titles[v.path],exp[v.path]);
  }
  function car(v){
    const watts=v.volt*v.amps, draw=v.watts/(v.eff/100), current=draw/v.volt, ok=draw<=watts;
    const metric=(a,b)=>'<div><small>'+a+'</small><b>'+b+'</b></div>';
    const percentage=draw/watts*100;
    panel.innerHTML='<div class="metrics">'+metric('Socket draw',current.toFixed(2)+' A')+metric('Input power',draw.toFixed(1)+' W')+metric('Outlet rating',+watts.toFixed(2)+' W')+'</div><div class="loadbar"><i style="width:'+Math.min(100,percentage)+'%;background:'+(percentage>=90?'#b65b27':'#187971')+'"></i></div>';
    note(ok?(percentage>=90?'Little or no spare capacity':'Within the entered limit on paper'):'Over the entered limit',v.watts+' W ÷ '+(v.eff/100)+' ÷ '+v.volt+' V ≈ '+current.toFixed(2)+' A. '+(ok?'Check actual voltage, shared loads, input range and port output before use.':'Choose a smaller load. Never fit a larger fuse to compensate.'));
  }
  function drawGlass(v){
    const depth=v.base+v.adh+v.coat;
    const gap=+(v.gap-depth).toFixed(4);
    let picture='';
    ['Other layers','Glass','Adhesive'].forEach((s,i)=>{
      const val=[v.coat,v.base,v.adh][i], y=[18,48,117][i], high=[13,51,13][i];
      picture+=`<rect x="18" y="${y}" width="180" height="${high}" rx="4" fill="${['#be8648','#91c9ce','#29665f'][i]}"/><path d="M205 ${y+high/2}h20" stroke="#84a1a3"/>`+text(232,y+high/2+5,s+' · '+val+' mm',14,'#173e43','start');
    });
    panel.innerHTML=svg('428 147','Exploded layer diagram, not to scale',picture)+'<small class="legend">Layer order shown schematically · Not to scale</small>';
    note(depth.toFixed(3)+' mm installed · '+Math.abs(gap).toFixed(3)+' mm '+(gap>0?'nominal space left':gap===0?'remaining':'over clearance'),gap<=0?'Review the case lip, thickness and tolerances before approval.':'Check the upper tolerance of each layer and try the case on a finished sample.');
  }
  function direction(v){
    const landscape=!!v.pose,four=!!v.type, side=four||!landscape, vert=four||landscape;
    const w=landscape?148:82, ht=landscape?82:148;
    let out=`<g transform="translate(${240-w/2},${136-ht/2})"><rect width="${w}" height="${ht}" rx="13" fill="#16494b"/><rect x="5" y="5" rx="9" width="${w-10}" height="${ht-10}" fill="#ddeeed"/><circle cx="${landscape?11:w/2}" cy="${landscape?ht/2:11}" r="2.8" fill="#16494b"/><g transform="translate(${w/2},${ht/2})"><rect x="-27" y="-22" width="54" height="44" rx="5" fill="white"/><rect x="-18" y="-12" width="20" height="5" fill="#b07d42"/><path d="M-18 0h36M-18 10h28" stroke="#87b9b7" stroke-width="4"/></g></g>`;
    for(const [x,y,filtered]of [[240,25,vert],[240,256,vert],[71,141,side],[409,141,side]]){
      out+=text(x,y,filtered?'Restricted':'More visible',16,filtered?'#0e6960':'#994e25');
    }
    out+=`<path d="M240 34v${94-ht/2}m0 ${ht+16}V235 M136 136H${232-w/2} M${248+w/2} 136H344" stroke="#749d99" stroke-width="2" stroke-dasharray="5 4"/>`;
    panel.innerHTML=svg('480 274','Screen and four off-axis observer positions',out);
    note((four?'4-way':'2-way')+' · '+(landscape?'Landscape':'Portrait'),four?'Both axes restrict off-axis sightlines. A near-front observer may still read the content.':side?'Left and right views are restricted. Check what a standing observer can see from above.':'The restricted axis is now vertical. Check what people to the left and right can read.');
  }
  function light(v){
    const angle=v.angle, shift=Math.tan(angle*Math.PI/180), hit=Math.abs(shift)*68>=24;
    const length=hit?24/Math.abs(shift):117;
    let body='<rect x="30" y="145" width="356" height="14" rx="5" fill="#174d53"/>'+text(208,177,'Display',13);
    for(let i=0;i<6;i++)body+='<rect x="'+(64+i*56)+'" y="72" width="8" height="68" rx="2" fill="#4c777c"/>';
    body+='<path d="M208 145V13" stroke="#9baba9" stroke-dasharray="4 4"/>';
    const x=208+shift*length,y=140-length;
    body+='<path d="M208 142L'+x+' '+y+'" stroke="#ba5721" stroke-width="4"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="#ba5721"/>';
    body+=text(208,13,hit?'Ray intercepted':'Ray passes',14);
    el('degrees').textContent=angle+'°';
    panel.innerHTML=svg('416 188','Illustrative light path through vertical louvers',body);
    note(hit?'This ray meets a louver':'This ray clears the opening','A screen emits many rays. Change the angle to explore the principle. Actual brightness and privacy depend on geometry, material and viewing conditions.');
  }
  function coils(v){
    let offset=v.offset;
    el('offset').textContent=offset===0?'Centered':(offset>0?'Right':'Left');
    const coil=(x,y,stroke)=>Array.from({length:6},(_,i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(22+4*i)+'" fill="none" stroke="'+stroke+'" stroke-width="2"/>').join('');
    const shapes='<circle cx="230" cy="101" r="68" fill="#d1e4e5"/>'+coil(230,101,'#1e6c76')+
      '<rect x="'+(170+offset)+'" y="6" width="120" height="190" rx="17" stroke="#153b3a" fill="#ffffff" fill-opacity=".35" stroke-width="3"/>'+
      '<path d="M'+(217+offset)+' 16h26" stroke="#153b3a" stroke-width="4"/>'+coil(230+offset,101,'#bf6326')+text(146,224,'Pad coil',15,'#196671')+text(315,224,'Phone coil',15,'#974814');
    panel.innerHTML=svg('460 239','Top view of the two induction coils',shapes);
    note(offset===0?'Coil centers aligned':'Coil centers offset','The pad coil produces the changing magnetic field. '+(offset===0?'Check that the phone sits flat and charging stays active.':'An offset can reduce energy transfer or interrupt charging. Recenter the phone before changing adapters.'));
  }
  function decide(v) {
    if(k==='matte'){
      const advice=[['Start with a textured matte film','Start with a light texture and a clear control'],['Trial a low-haze matte finish alongside clear glass','Start with a clear, smooth sample'],['Try a matte finish first','Try clear glass first']][v.task][v.light];
      const shots=[['sp004','Textured film'],['sp003','Clear glass']];
      if(v.task&&v.light)shots.reverse();
      panel.innerHTML='<div class="finishes">'+shots.map(([id,label])=>'<div><img src="/assets/small/'+id+'-420.webp" width="110" height="90" alt=""><b>'+label+'</b></div>').join('')+'</div>';
      note(advice,['Check line starts, diagonal strokes and stylus tip wear on a real worksheet.','Compare tiny labels at 100% zoom and check gray text on a white background.','Ask a second viewer to read the same page from the other side of the table.'][v.task]+(v.light?' Repeat with a lamp behind you.':' Angle the tablet toward the nearest lamp.'));
    }
    if(k==='mag'){
      const claim=['Match the exact charger to its WPC certification record.','Verify the intended iPhone and accessory combination, then check any branding permission.','Test seating and retention separately from charging speed.'][v.claim];
      let lead=['Check the selected case','Verify the designated Qi2 Ready case','Check for a shared Qi mode','Identify the phone first'][v.phone];
      if(!v.phone)lead=['Check ring alignment','Test with and without the case','Test the bare phone first'][v.case];
      const fit=['Check ring placement against the camera surround.','Check case thickness and whether magnets still hold.','Check whether the phone itself provides alignment.'][v.case];
      const req=['Verify the phone’s supported power profile.','Use the accessory specified for this device before claiming Qi2 support.','A case cannot grant Qi2 support to a Qi-only receiver.','Look up the model and region before selecting a charger.'][v.phone];
      note(lead,req+' '+fit+' '+claim);
    }
    if(k==='qi') {
      const plan=['Split the sample set by receiver type','Keep a working Qi pad as a control','Test the required alignment accessories','Verify both 25 W endpoints'][v.fleet];
      const test=['Log failed starts after normal placement and compare case fit.','Time the same battery interval with the recommended adapter and the same phone.','Check the morning battery target before replacing working pads.'][v.goal];
      note(plan,test+' '+['Test both old and new devices.','An upgrade at the pad alone cannot add a new receiving profile.','Check case requirements for each Qi2 Ready model.','Record the input profile and test at the expected ambient temperature.'][v.fleet]);
    }
  }
  function update(){
    const values={}, lines=[];
    let valid=true;
    labels.forEach(e=>{
      values[e.name]=Number(e.value);
      if(!e.checkValidity())valid=false;
      const val=e.tagName==='SELECT'?e.selectedOptions[0].textContent:String(values[e.name]);
      lines.push(e.parentNode.firstChild.textContent.trim()+' — '+val);
    });
    btns.filter(b=>b.getAttribute('aria-pressed')==='true').forEach(b=>{
      values[b.name]=Number(b.value);
      lines.push(b.closest('fieldset').querySelector('legend').textContent+' — '+b.textContent);
    });
    if(!valid) {
      panel.innerHTML='';
      const bad=Array.from(labels).find(e=>!e.checkValidity());
      note('Check the input values',bad.parentNode.firstChild.textContent+' must be between '+bad.min+' and '+bad.max+' in steps of '+bad.step+'.');
    } else {
      ( {car,pins,wire:cable,glass:drawGlass,direction,louver:light,coil:coils}[k]||decide)(values);
      if(k==='pins')lines.push('Selected position — '+selected);
    }
    const summary=valid?'\n\nGuide settings for review (illustrative)\n'+lines.join('\n')+'\n'+result.firstChild.textContent:'';
    draft=template+summary;
    const q=new URL(quoteBase);
    if(valid){
      const settings='Review example · '+lines.join(' · ');
      q.searchParams.set('variant',settings);
    }
    quote.href=q.href;
    mail.forEach(a=>a.href=initial.split('?')[0]+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(draft.replace(/\n/g,'\r\n')));
    el('notice').textContent=valid?notice:'Incomplete tool settings have been left out of your draft.';
    el('fallback').hidden=true;
  }
  labels.forEach(e=>e.addEventListener('input',()=>{if(k==='pins'&&e.name==='highlight')selected=['A5','A4','A5','A6','A2','A8'][+e.value];update()}));
  btns.forEach(b=>b.onclick=()=>{
    btns.filter(o=>o.name===b.name).forEach(o=>o.setAttribute('aria-pressed',b===o));
    update()
  });
  el('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText('Subject: '+subject+'\n\n'+draft);el('notice').textContent='Copied. Paste the request into your email and complete the project details.'}
    catch(e){el('fallback').hidden=false;el('fallback').value='Subject: '+subject+'\n\n'+draft;el('fallback').select();el('notice').textContent='Select and copy the request below.'}
  };
  el('reset').onclick=()=>{
    labels.forEach(e=>{if(e.tagName==='SELECT')e.selectedIndex=0;else e.value=e.defaultValue});
    btns.forEach(b=>b.setAttribute('aria-pressed',b.value==='0'));
    selected='A5'; update()
  };
  window.addEventListener('pageshow',update);
  update();
})();

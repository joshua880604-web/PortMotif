// Build a portable draft on the buyer's device. No network requests.
(() => {
  const address = document.querySelector('#quick-form')?.dataset.recipient ||
    document.getElementById('sales-address')?.textContent.trim();
  if (!address || !/^[a-z0-9._+-]+@[a-z0-9.-]+$/i.test(address)) return;
  function encode(bytes) {
    const lines = [];
    for (let i=0; i<bytes.length; i+=57) lines.push(btoa(String.fromCharCode(...bytes.subarray(i,i+57))));
    return lines.join('\r\n');
  }
  async function message(subject,text,files) {
    const safe = '=?UTF-8?B?'+encode(new TextEncoder().encode(subject.slice(0,45)))+'?=';
    const lines=['X-Unsent: 1','To: '+address,'Subject: '+safe,'MIME-Version: 1.0'];
    const boundary = 'portmotif-'+Date.now();
    if (files.length) lines.push('Content-Type: multipart/mixed; boundary="'+boundary+'"','','--'+boundary);
    lines.push('Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',
      encode(new TextEncoder().encode(text.replace(/\r\n?|\n/g,'\r\n'))));
    for (const file of files) {
      const name = encodeURIComponent(file.name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16));
      lines.push('--'+boundary, 'Content-Type: application/octet-stream',
        "Content-Disposition: attachment; filename*=UTF-8''"+name,
        'Content-Transfer-Encoding: base64','',encode(new Uint8Array(await file.arrayBuffer())));
    }
    if (files.length) lines.push('--'+boundary+'--');
    return new Blob([lines.join('\r\n')+'\r\n'], {type:'message/rfc822'});
  }
  for (const button of document.querySelectorAll('[data-draft-file]')) {
    const quote=button.dataset.draftFile==='quote-text';
    const quick=button.dataset.draftFile==='quick-text';
    const body=document.getElementById(button.dataset.draftFile);
    const status=document.getElementById(quote?'quote-status':quick?'quick-status':'contact-status');
    const open=document.getElementById(quote?'open-quote-email':quick?'quick-open':'contact-open');
    if (!body || typeof TextEncoder==='undefined') continue;
    button.hidden=false;
    button.addEventListener('click',async ()=>{
      if(!body.value || !open.hasAttribute('href'))return;
      button.disabled=true;
      try {
        const text=body.value;
        const subject=new URL(open.href).searchParams.get('subject')||'Demande PortMotif';
        const files=quote ? Array.from(document.getElementById('rfq-files').files) : [];
        const blob=await message(subject,text,files);
        if (!body.value || body.value!==text) return;
        const a=document.createElement('a');
        a.download=quote?'PortMotif-quote.eml':'PortMotif-inquiry.eml';
        a.href=URL.createObjectURL(blob);
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        status.textContent='Ouvrez le fichier dans votre messagerie, vérifiez-le puis envoyez-le. En lecture seule, copiez le texte et ajoutez les fichiers manuellement.';
      } catch {
        status.textContent='Impossible de créer le fichier. Copiez le texte et ajoutez les fichiers manuellement.';
      } finally { button.disabled=false; }
    });
  }
})();

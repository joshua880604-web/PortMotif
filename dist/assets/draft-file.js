// A portable draft for clients with mailto length limits. Do not send anything.
(() => {
  const address = document.getElementById('sales-address')?.textContent.trim();
  if (!address || !/^[a-z0-9._+-]+@[a-z0-9.-]+$/i.test(address)) return;
  for (const button of document.querySelectorAll('[data-draft-file]')) {
    const quote=button.dataset.draftFile === 'quote-text';
    const body=document.getElementById(button.dataset.draftFile);
    const status=document.getElementById(quote?'quote-status':'contact-status');
    const open=document.getElementById(quote?'open-quote-email':'contact-open');
    if (!body || typeof TextEncoder==='undefined') continue;
    button.hidden=false;
    button.addEventListener('click',()=>{
      if(!body.value || !open.hasAttribute('href'))return;
      try {
        const subject=new URL(open.href).searchParams.get('subject')||'Port & Form inquiry';
        // Keep the headers independent of user input, including non-ASCII product notes.
        const safe=subject.replace(/[^\x20-\x7e]/g,' ').slice(0,120);
        const bytes=new TextEncoder().encode(body.value.replace(/\r\n?|\n/g,'\r\n'));
        const lines=['X-Unsent: 1','To: '+address,'Subject: '+safe,'MIME-Version: 1',
          'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64',''];
        for(let i=0;i<bytes.length;i+=57)lines.push(btoa(String.fromCharCode(...bytes.subarray(i,i+57))));
        const file=new Blob([lines.join('\r\n')+'\r\n'],{type:'message/rfc822'});
        const a=document.createElement('a');
        a.download=quote?'Port-and-Form-quote.eml':'Port-and-Form-inquiry.eml';
        a.href=URL.createObjectURL(file);
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        status.textContent='Open the file in a compatible email app, check the recipient and send. If it opens read-only, copy the text into a new email.';
      } catch {
        status.textContent='Could not create the email file. Copy the text into a new email instead.';
      }
    });
  }
})();

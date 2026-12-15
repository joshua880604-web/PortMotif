(() => {
  const sheet = document.querySelector('[data-sample-sheet]');
  if (!sheet) return;
  const fields = [...sheet.querySelectorAll('input[type=checkbox]')];
  const status = sheet.querySelector('[role=status]');
  const button = sheet.querySelector('button[data-download]');
  const read = () => {
    status.textContent = fields.filter(x => x.checked).length + ' of ' + fields.length + ' checks complete';
  };
  const render = () => {
    const ref = sheet.querySelector('input[type=text]').value.trim();
    const rows = fields.map(x => (x.checked ? '[x] ' : '[ ] ') + x.parentElement.textContent.trim());
    return ['Port & Form  /  ' + sheet.dataset.sampleSheet,
      'Sample or revision: ' + (ref || '____________________'), '',
      ...rows, '', 'Open issues:', sheet.querySelector('textarea').value.trim() || '____________________',
      '', 'Buyer working notes only. Confirm the exact configuration in writing before production.'
    ].join('\r\n');
  };
  button.addEventListener('click', () => {
    const blob = new Blob([render()], { type:'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.download = sheet.dataset.filename + '.txt';
    a.href = URL.createObjectURL(blob);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  });
  sheet.addEventListener('change', read);
  window.addEventListener('pageshow', read);
  sheet.querySelector('button[data-clear]').addEventListener('click', () => {
    if (fields.some(x => x.checked) && window.confirm('Clear checked items? Your sample reference and notes will stay.')) {
      fields.forEach(x => { x.checked = false; });
      read();
    }
  });
  read();
  sheet.querySelector('[data-actions]').hidden = false;
})();

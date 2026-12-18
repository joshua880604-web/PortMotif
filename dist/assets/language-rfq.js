(() => {
  const link = document.querySelector('.dlang');
  if (!link) return;
  const params = new URLSearchParams(location.search);
  for (const key of ['sku', 'units', 'days', 'source']) {
    if (params.has(key)) link.search += (link.search ? '&' : '?') + key + '=' + encodeURIComponent(params.get(key));
  }
  function sync() {
    link.hash = ['#quick-inquiry','#engineering-rfq','#saved-list'].includes(location.hash) ? location.hash : '';
  }
  sync();
  addEventListener('hashchange',sync);
})();

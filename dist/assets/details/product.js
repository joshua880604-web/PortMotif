(() => {
  const main = document.querySelector('.pf-large');
  if (!main) return;
  const image = main.querySelector('img');
  const views = document.querySelectorAll('.pf-view');
  const modal = document.querySelector('.pf-zoom');
  const packAction = document.querySelector('.pf-pack-action');
  const normal = e => !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
  for (const view of views) {
    view.addEventListener('click', e => {
      if (!normal(e)) return;
      e.preventDefault();
      for (const link of views) link.setAttribute('aria-current', String(link === view));
      if (packAction) packAction.hidden = view !== views[2];
      main.href = image.src = view.href;
      image.alt = 'Concept rendering of ' + view.dataset.description;
      main.setAttribute('aria-label', 'Enlarge ' + image.alt);
    });
  }
  main.addEventListener('click', e => {
    if (!normal(e) || !modal.showModal) return;
    e.preventDefault();
    const enlarged = modal.querySelector('img');
    enlarged.src = image.src;
    enlarged.alt = image.alt;
    modal.querySelector('p').textContent = image.alt;
    modal.showModal();
  });
  modal.addEventListener('click', e => {
    if (e.target === modal) modal.close();
  });
  const form = document.querySelector('.pf-order');
  if (packAction?.tagName === 'BUTTON') {
    packAction.addEventListener('click', () => {
      const packaging = form.elements.namedItem('casepack');
      packaging.value = 'shown';
      form.scrollIntoView({block:'start'});
      packaging.focus({preventScroll:true});
    });
  }
})();

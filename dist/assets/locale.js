for(const menu of document.querySelectorAll('.loc')){
 const close=e=>{if(!menu.contains(e.target))menu.open=false};
 document.addEventListener('click',close);document.addEventListener('focusin',close);
 menu.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}});
 menu.addEventListener('toggle',()=>{if(menu.open && location.pathname.includes('request-a-quote')||menu.open && location.pathname.includes('angebot-anfordern'))for(const link of menu.querySelectorAll('a')){
  const params=new URLSearchParams(location.search);
  for(const name of ['sku','units','days'])if(params.has(name)){let u=new URL(link.href);u.searchParams.set(name,params.get(name));link.href=u.href}
  if(['#saved-list','#engineering-rfq','#quick-inquiry'].includes(location.hash))link.hash=location.hash;
 }});
}

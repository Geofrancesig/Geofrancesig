/* Coordonnées et ressources communes aux applications GEOFRANCESIG. */
(() => {
  const base = new URL('.',document.currentScript.src);
  const contact = {
    email: 'geofrancesig@hotmail.com',
    telephone: '06 25 16 35 18',
    agences: ['Agence de Saône-et-Loire – 71200 LE CREUSOT', 'Agence de l’Hérault – 34510 FLORENSAC']
  };
  const url = file => new URL(file,base).href;
  const logo = url('assets/geofrancesig.png');
  const presentation = url('presentation.pdf');
  const telephone = 'tel:+33'+contact.telephone.replace(/\D/g,'').replace(/^0/,'');
  window.geofranceIdentite = Object.freeze({...contact,logo,presentation});
  document.querySelectorAll('[data-gf-pdf]').forEach(a=>{
    a.href = presentation;
    a.title = 'Présentation GEOFRANCESIG (PDF) · '+contact.telephone+' · '+contact.email;
  });
  document.querySelectorAll('[data-gf-contact]').forEach(a=>{
    const mail = a.dataset.gfContact==='email';
    a.href = mail ? 'mailto:'+contact.email : telephone;
    const value = mail ? contact.email : contact.telephone;
    if(a.lastChild?.nodeType===Node.TEXT_NODE) a.lastChild.data=value;
    else a.append(value);
  });
  document.querySelectorAll('[data-gf-agences]').forEach(el=>{
    el.replaceChildren(contact.agences[0],document.createElement('br'),contact.agences[1]);
  });
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  for (const img of document.querySelectorAll('img[data-gf-logo]')) {
    const fixed=()=>{img.onerror=()=>{img.hidden=true};img.hidden=false;img.src=logo};
    function update(){
      if(reduced.matches || img.dataset.gfLogo==='fixe') return fixed();
      img.onerror=fixed;
      img.hidden=false;
      img.src=url('assets/logo-rotation.gif');
    }
    reduced.addEventListener('change',update);
    update();
  }
})();

// Hors connexion, un nouvel onglet hors du périmètre du cadastre ne passe
// pas par son service worker. Donner au lien une copie locale du PDF.
(() => {
  const links = [...document.querySelectorAll('a[data-gf-pdf]')];
  if(!links.length || !window.caches)return;
  const source=window.geofranceIdentite.presentation;
  let local,cycle=0;
  async function sync(){
    const seq=++cycle;
    if(navigator.onLine){
      for(const a of links)a.href=source;
      if(local)URL.revokeObjectURL(local);
      local=null;
      return;
    }
    try{
      const cached=await caches.match(source,{cacheName:'geofrancesig-identite-v1'});
      if(!cached)return;
      const pdf=await cached.blob();
      if(seq!==cycle||navigator.onLine||pdf.type!=='application/pdf')return;
      local=URL.createObjectURL(pdf);
      for(const a of links)a.href=local;
    }catch{}
  }
  window.addEventListener('offline',sync);
  window.addEventListener('online',sync);
  sync();
})();

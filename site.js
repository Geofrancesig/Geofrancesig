'use strict';
const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const menu = one('.menu-btn');
const sections = all('[data-page]');
const navLinks = all('#primary a, .quick');
const labels = {
  accueil: 'Cartographie, conseil SIG et formation QGIS', presentation: 'Présentation',
  expertises: 'Nos expertises', collectivites: 'Collectivités', applications: 'Applications métiers',
  contact: 'Contact', documentation: 'Documentation'
};
const contactForm = one('#contactform');
const notice = one('#notice');
let topic = '';

function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
}
menu.addEventListener('click', () => showMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click',event => {
  if (!event.target.closest('.masthead')) showMenu(false);
});
document.addEventListener('focusin',event => {
  if (!event.target.closest('.masthead')) showMenu(false);
});
document.addEventListener('keydown',event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    showMenu(false);
    menu.focus();
  }
});
function highlight(current) {
  for (const link of navLinks) {
    if (link.hash === '#' + current) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
}
function renderTab(focus = true) {
  showMenu(false);
  const oldNames = {solutions: 'applications', territoires:'collectivites'};
  const key = location.hash.slice(1);
  const name = Object.hasOwn(oldNames,key) ? oldNames[key] : Object.hasOwn(labels,key) ? key : 'accueil';
  const page = ['expertises','documentation'].includes(name) ? 'accueil' : name;
  for (const dialog of all('dialog[open]')) dialog.close();
  sections.forEach(section => { section.hidden = section.dataset.page !== page; });
  highlight(name);
  document.title = 'GEOFRANCESIG – ' + labels[name];
  const anchor = name !== page ? document.getElementById(name) : null;
  if (focus) (anchor || one('main')).focus({preventScroll:true});
  if (anchor) anchor.scrollIntoView({block:'start'});
  else window.scrollTo({top:0, behavior:'instant'});
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.addEventListener('popstate', () => renderTab());
window.addEventListener('hashchange', () => renderTab(false));
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]');
  if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ) return;
  if (link.hash === '#contenu') {
    e.preventDefault();
    one('main').focus({preventScroll:true});
    window.scrollTo(0,0);
    return;
  }
  e.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  if (link.hash === '#contact') {
    topic = link.dataset.topic || '';
    contactForm.elements.message.placeholder = topic ? 'Votre demande – ' + topic : '';
  }
  renderTab();
});
renderTab(false);
window.addEventListener('scroll', () => {
  if (!sections[0].hidden) {
    const top = one('#expertises').getBoundingClientRect().top;
    const pastHero = top <= one('header').offsetHeight+18;
    const bottom = window.scrollY>15 && window.innerHeight+window.scrollY >= document.documentElement.scrollHeight-4;
    highlight(pastHero || bottom ? 'expertises' : 'accueil');
  }
},{passive:true});
one('#info').onclick = () => one('#information').showModal();

// La lecture sur place fonctionne aussi sur les navigateurs mobiles sans lecteur PDF.
const docs = {
  presentation: {title:'Présentation de GEOFRANCESIG', count:1, ratio:595.32/841.92, pages:['Les services, les formations QGIS, l’intégration de données et le conseil SIG.']},
  collectivites: {title:'La géomatique au service des collectivités',count:5,ratio:1.4143,pages:['Sommaire du guide des collectivités','Voirie et réseaux. Coordonner les travaux.','Urbanisme et foncier. Étudier une parcelle.','Prévention des risques. Repérer les accès exposés.','Par où commencer ? Les quatre étapes du premier projet SIG.']}
};
const reader=one('#reader');
const sheet=one('#sheet');
const frame=one('.page-frame');
const mark=one('#moving-mark');
const motion=one('#motion');
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
let rotating=!reduce.matches;
function setRotation(){
  motion.setAttribute('aria-pressed',String(rotating));
  motion.textContent=rotating ? 'Figer le logo' : 'Animer le logo';
  mark.hidden=!rotating;
  if (rotating && !mark.hasAttribute('src')) mark.src='assets/logo-rotation.gif';
}
motion.onclick=()=>{rotating=!rotating;setRotation()};
reduce.addEventListener('change',()=>{rotating=!reduce.matches;if(reader.open) setRotation()});
function goTo(number){
  page=number;
  zoom=1;
  paintPage();
  view.focus({preventScroll:true});
}
all('#contents-nav button').forEach(button=>button.onclick=()=>goTo(Number(button.dataset.go)));
one('#back-to-contents').onclick=()=>goTo(1);
const view=one('.sheet-view');
let current='presentation', page=1, zoom=1;
function resizeDocument(keepPosition=false) {
  if (!reader.open) return;
  const x = (view.scrollLeft + view.clientWidth/2)/view.scrollWidth;
  const y = (view.scrollTop + view.clientHeight/2)/view.scrollHeight;
  const ratio = sheet.naturalHeight ? sheet.naturalWidth/sheet.naturalHeight : docs[current].ratio;
  const width = Math.min(view.clientWidth-12, (view.clientHeight-12)*ratio);
  frame.style.width = Math.floor(width*zoom)+'px';
  view.scrollLeft = keepPosition ? x*view.scrollWidth - view.clientWidth/2 : 0;
  view.scrollTop = keepPosition ? y*view.scrollHeight - view.clientHeight/2 : 0;
  one('#smaller').disabled = zoom<=1;
  one('#bigger').disabled = zoom>=5;
  sheet.style.cursor=zoom===1?'zoom-in':'zoom-out';
}
function paintPage() {
  const item=docs[current];
  frame.dataset.doc=current;
  one('#contents-nav').hidden=current!=='collectivites'||page!==1;
  one('#back-to-contents').hidden=current!=='collectivites'||page===1;
  sheet.alt='Page '+page+'. '+item.pages[page-1];
  sheet.src='docs/'+current+(item.count===1?'':'-'+page)+'.jpg';
  one('#counter').textContent=page+' / '+item.count;
  one('#prev').disabled=page===1;
  one('#next').disabled=page===item.count;
  resizeDocument();
}
sheet.onload=()=>resizeDocument();
all('[data-view]').forEach(button => button.onclick = () => {
  page=1;
  zoom=1;
  current=button.dataset.view;
  one('#reader-title').textContent=docs[current].title;
  one('#getdoc').href='docs/'+current+'.pdf';
  one('#getdoc').download='GEOFRANCESIG-'+current+'.pdf';
  one('.paginator').hidden=docs[current].count===1;
  reader.showModal();
  setRotation();
  paintPage();
});
one('#next').onclick=()=>{ if (page<docs[current].count) {page++; paintPage();} };
one('#prev').onclick=()=>{ if (page>1) {page--; paintPage();} };
reader.addEventListener('keydown',event=>{
  if (zoom === 1 && ['ArrowLeft','ArrowRight'].includes(event.key)) {
    event.preventDefault();
    one(event.key==='ArrowRight'?'#next':'#prev').click();
  }
});
function setZoom(level){
  zoom=Math.max(1,Math.min(level,5));
  resizeDocument(true);
}
one('#bigger').onclick=()=>setZoom(zoom+.5);
one('#smaller').onclick=()=>setZoom(zoom-.5);
one('#fit').onclick=()=>setZoom(1);
sheet.onclick=e=>{
  const box=sheet.getBoundingClientRect();
  const x=(e.clientX-box.left)/box.width, y=(e.clientY-box.top)/box.height;
  setZoom(zoom>1 ? 1 : (view.clientWidth<600 ? 2.5:1.5));
  view.scrollLeft=sheet.clientWidth*x-view.clientWidth/2;
  view.scrollTop=sheet.clientHeight*y-view.clientHeight/2;
};
window.addEventListener('resize',()=>resizeDocument());
all('dialog').forEach(dialog=>dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const rect=dialog.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();
}));

// Le brouillon ne quitte pas le navigateur avant l’ouverture de la messagerie.
const email='geofrancesig@hotmail.com';
function draftText(){
  const data = new FormData(contactForm);
  return ['Bonjour,','',data.get('message').trim(),'',data.get('nom').trim(),data.get('email').trim()].join('\r\n');
}
contactForm.onsubmit=event=>{
  event.preventDefault();
  const subject='Demande – '+(topic||'Projet de géomatique');
  notice.textContent='Si votre messagerie ne s’ouvre pas, copiez le texte et adressez-le à '+email+'.';
  location.href='mailto:'+email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(draftText());
};
one('#copy').onclick=async()=>{
  if (!contactForm.reportValidity()) return;
  const text=draftText();
  try{
    await navigator.clipboard.writeText(text);
    notice.textContent='Texte copié. Vous pouvez le coller dans votre message à '+email+'.';
  }catch{
    const draft=one('#draft');
    draft.value=text;
    draft.hidden=false;
    draft.select();
    notice.textContent='Copiez le texte sélectionné puis collez-le dans votre messagerie.';
  }
};
contactForm.addEventListener('input',()=>{
  one('#draft').hidden=true;
  notice.textContent='Votre messagerie s’ouvrira avec un brouillon. Vous pourrez le relire avant l’envoi.';
});

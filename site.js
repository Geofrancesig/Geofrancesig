'use strict';
const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const menu = one('.menu-btn');
const sections = all('[data-page]');
const navLinks = all('#primary a, .quick');
const labels = {
  accueil: 'Cartographie, conseil SIG et formation QGIS', presentation: 'Présentation',
  expertises: 'Nos expertises', collectivites: 'Collectivités', applications: 'Applications métiers',
  realisations: 'Nos réalisations', contact: 'Contact', documentation: 'Documentation'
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
  checkCover();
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
mark.onerror=()=>{rotating=false;mark.hidden=true;motion.hidden=true};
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
// Le PDF publié est la seule source des aperçus et des pages du lecteur.
const statusPDF=one('#pdf-status');
let library,paintID=0;
function getPDF(name){
  const item=docs[name];
  if(!item.source){
    item.source=(async()=>{
      const [api,response]=await Promise.all([
        library ||= import('./pdfjs/pdf.min.mjs'),
        fetch(name+'.pdf',{cache:'no-cache'})
      ]);
      if(!response.ok)throw Error('Document indisponible');
      api.GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.mjs',location.href).href;
      const pdf=await api.getDocument({data:await response.arrayBuffer(),isEvalSupported:false,useSystemFonts:true}).promise;
      item.count=pdf.numPages;
      one('.brochure.'+name+' small').textContent='PDF · '+pdf.numPages+(pdf.numPages>1?' pages':' page');
      return pdf;
    })().catch(error=>{item.source=null;throw error});
  }
  return item.source;
}
async function raster(name,num,width){
  const pdf=await getPDF(name);
  const p=await pdf.getPage(num);
  const box=p.getViewport({scale:1});
  const viewport=p.getViewport({scale:width/Math.max(box.width,box.height)});
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(viewport.width);
  canvas.height=Math.ceil(viewport.height);
  await p.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
  const src=canvas.toDataURL('image/jpeg',.92);
  canvas.width=canvas.height=0;
  return {src,p,box};
}
async function cover(name){
  const img=one('[data-cover="'+name+'"]');
  if(img.dataset.started)return;
  img.dataset.started='1';
  try{
    const {src}=await raster(name,1,1000);
    img.src=src;
    img.classList.add('ready');
  }catch{
    delete img.dataset.started;
    img.alt='Ouvrir le PDF';
    one('.brochure.'+name+' small').textContent='Aperçu indisponible · PDF';
  }
}
function checkCover(){
  const name=location.hash.slice(1);
  if(Object.hasOwn(docs,name))cover(name);
}
window.addEventListener('hashchange',checkCover);
window.addEventListener('online',checkCover);
checkCover();
function addLinks(annotations,box){
  const container=one('#pdf-links');
  for(const a of annotations){
    if(!a.url || !/^(https?:|tel:|mailto:)/i.test(a.url))continue;
    const link=document.createElement('a');
    link.href=a.url;link.target='_blank';link.rel='noopener';
    link.setAttribute('aria-label',a.url.startsWith('https://geofrancesig.github.io/')?'Site GEOFRANCESIG':a.url);
    const [x,y,r,b]=box.convertToViewportRectangle(a.rect);
    Object.assign(link.style,{left:100*Math.min(x,r)/box.width+'%',top:100*Math.min(y,b)/box.height+'%',width:100*Math.abs(r-x)/box.width+'%',height:100*Math.abs(y-b)/box.height+'%'});
    container.append(link);
  }
}
async function paintPage(){
  const id=++paintID,name=current,num=page,item=docs[name];
  statusPDF.hidden=false;
  statusPDF.textContent='Chargement du PDF…';
  one('#pdf-links').replaceChildren();
  frame.style.visibility='hidden';
  one('#prev').disabled=one('#next').disabled=true;
  try{
    const {src,p,box}=await raster(name,num,2200);
    const annotations=await p.getAnnotations();
    if(id!==paintID)return;
    frame.dataset.doc=name;
    sheet.alt='Page '+num+'. '+(item.pages[num-1]||item.title);
    sheet.src=src;
    await sheet.decode();
    if(id!==paintID)return;
    addLinks(annotations,box);
    one('#contents-nav').hidden=name!=='collectivites'||num!==1||item.count!==5;
    one('#back-to-contents').hidden=name!=='collectivites'||num===1;
    one('.paginator').hidden=item.count===1;
    one('#counter').textContent=num+' / '+item.count;
    one('#prev').disabled=num===1;
    one('#next').disabled=num===item.count;
    statusPDF.hidden=true;
    frame.style.visibility='visible';
    resizeDocument();
  }catch{
    if(id!==paintID)return;
    statusPDF.textContent='Aperçu indisponible. Utilisez le bouton PDF pour télécharger la plaquette.';
    one('#prev').disabled=num<=1;
  }
}
all('[data-view]').forEach(button => button.onclick = () => {
  page=1;
  zoom=1;
  current=button.dataset.view;
  one('#reader-title').textContent=docs[current].title;
  one('#getdoc').href=current+'.pdf';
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
const readEmail=()=>window.geofranceIdentite?.email || one('[data-gf-contact=email]').textContent;
function draftText(){
  const data = new FormData(contactForm);
  return ['Bonjour,','',data.get('message').trim(),'',data.get('nom').trim(),data.get('email').trim()].join('\r\n');
}
contactForm.onsubmit=event=>{
  event.preventDefault();
  const email=readEmail();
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

// Les liens et les légendes sont partagés avec les fiches de la galerie.
const gallery=one('#gallery');
const works=all('#realisations .work');
let selectedWork=0;
function viewWork(index){
  gallery.classList.remove('magnified');
  one('#gallery-zoom').setAttribute('aria-pressed','false');
  one('.gallery-canvas').scrollTo(0,0);
  selectedWork=(index+works.length)%works.length;
  const work=works[selectedWork];
  const image=work.querySelector('img');
  const link=work.querySelector('.work-go');
  const destination=gallery.querySelector('.work-go');
  one('#gallery-title').textContent=work.querySelector('h2').textContent;
  one('#gallery-image').alt=image.alt;
  one('#gallery-image').src=image.src;
  one('#gallery-page').textContent=(selectedWork+1)+' / '+works.length;
  destination.href=link.href;
  destination.firstChild.textContent=link.firstChild.textContent;
  destination.setAttribute('aria-label',link.getAttribute('aria-label'));
  if(!gallery.open) gallery.showModal();
}
works.forEach((work,i)=>work.querySelector('.work-pic').addEventListener('click',()=>viewWork(i)));
one('#gallery-prev').onclick=()=>viewWork(selectedWork-1);
one('#gallery-next').onclick=()=>viewWork(selectedWork+1);
gallery.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();
    viewWork(selectedWork+(e.key==='ArrowRight'?1:-1));
  }
});

function zoomWork(event){
  const canvas=one('.gallery-canvas'),image=one('#gallery-image');
  const box=image.getBoundingClientRect();
  const onImage=event.currentTarget===image;
  const x=onImage?(event.clientX-box.left)/box.width:.5;
  const y=onImage?(event.clientY-box.top)/box.height:.5;
  const zoomed=gallery.classList.toggle('magnified');
  one('#gallery-zoom').setAttribute('aria-pressed',String(zoomed));
  canvas.scrollLeft=zoomed?image.clientWidth*x-canvas.clientWidth/2:0;
  canvas.scrollTop=zoomed?image.clientHeight*y-canvas.clientHeight/2:0;
}
one('#gallery-zoom').onclick=zoomWork;
one('#gallery-image').onclick=zoomWork;

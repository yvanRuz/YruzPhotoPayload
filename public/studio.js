/* YRUZPHOTO STUDIO — No external dependencies. Auth and writes stay server-side. */
(() => {
'use strict';
const pageNames = {accueil:'Accueil',portfolio:'Portfolio',services:'Services',histoire:'Mon histoire',equipement:'Équipement',contact:'Contact',pokedex:'Le Pokédex'};
const pageIcons = {accueil:'⌂',portfolio:'▧',services:'◇',histoire:'◌',equipement:'▤',contact:'✉',pokedex:'◉'};
const sectionNames = {texte:'Titre, texte et bouton',photoTexte:'Photo + texte',carrouselPhotos:'Carrousel de photographies',grillePhotos:'Grille de photos',carrouselProjets:'Carrousel de reportages',boutons:'Boutons et liens'};
const $ = s => document.querySelector(s);
const e = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validSrc = s => { const x=String(s||'').trim(); return /^(https?:\/\/[^\s<>"'`]+|\/api\/media\/[^\s<>"'`]+|\/?assets\/[^\s<>"'`]+)$/i.test(x)?x:'' };
const clone = x => JSON.parse(JSON.stringify(x));
let state=null, media=[], projects=[], selection='accueil', dirty=false, loading=false, picker=null, uploadTarget=null, uploading=false;
let portfolioUniverse='photo', projectUniverse='photo', projectDocs=[], projectDraft=null, savingProject=false, activePokedexCard=null;
// Editor V65: labeled text positions. Only known UI locations may be changed.
const textLocations={
 accueil:[['heroKicker','Accueil · au-dessus du grand titre',' .hero-inner .eyebrow'],['homeWorksKicker','Accueil · surtitre du carrousel',' #portfolio .section-top .eyebrow'],['homeWorksTitle','Accueil · titre du carrousel',' #portfolio .section-top h2'],['homeWorksIntro','Accueil · description du carrousel',' #portfolio .section-top p'],['homeServiceKicker','Accueil · surtitre des services',' #services .section-top .eyebrow'],['homeServiceTitle','Accueil · titre des services',' #services .section-top h2'],['homeServiceIntro','Accueil · description des services',' #services .section-top p'],['followKicker','Accueil · surtitre Me suivre',' #me-suivre .eyebrow'],['followTitle','Accueil · titre Me suivre',' #me-suivre h2'],['followIntro','Accueil · description Me suivre',' #me-suivre p'],['followButton','Accueil · bouton Instagram',' #me-suivre .follow-action']],
 portfolio:[['portfolioKicker','Portfolio · surtitre de la page',' .catalog-heading .eyebrow'],['portfolioIntro','Portfolio · texte sous le titre',' .catalog-heading p']],
 services:[['servicesKicker','Services · surtitre de page',' .services-heading .eyebrow'],['servicesIntro','Services · introduction',' .services-heading p']],
 equipement:[['equipmentKicker','Équipement · surtitre de page',' .equip-kicker'],['equipmentIntro','Équipement · introduction',' .equip-intro p']],
 contact:[['contactKicker','Contact · surtitre de page',' .contact-page-intro .eyebrow'],['contactIntro','Contact · introduction',' .contact-page-intro p']],
 histoire:[['storyTopLeft','Mon histoire · haut, à gauche',' .story-topline > span:nth-child(1)'],['storyTopCenter','Mon histoire · haut, au centre',' .story-topline > span:nth-child(2)'],['storyHint','Mon histoire · consigne de défilement',' .story-progress-label'],['storyBottomLeft','Mon histoire · bas, à gauche',' .story-bottomline > span:first-child']]
};
const textDefaults={"heroKicker":"PHOTOGRAPHE & VIDÉASTE","homeWorksKicker":"TRAVAUX RÉCENTS","homeWorksTitle":"MES TRAVAUX EN IMAGES","homeWorksIntro":"Reportages photo, films et créations graphiques : des images qui racontent une histoire, quel que soit leur format.","homeServiceKicker":"PHOTO / VIDÉO / DESIGN","homeServiceTitle":"MES SERVICES","homeServiceIntro":"Les mêmes prestations que sur ma page Services : photo, vidéo et création graphique, adaptées à chaque projet.","followKicker":"RESTONS CONNECTÉS","followTitle":"ME SUIVRE.","followIntro":"Les coulisses, les images et les prochains projets, à retrouver sur Instagram.","followButton":"SUIVRE SUR INSTAGRAM ↗","portfolioKicker":"MES CRÉATIONS / COLLECTIONS","portfolioIntro":"Photographie, vidéo et graphisme : chaque création a son histoire. Choisis un univers pour explorer les projets.","servicesKicker":"DES FORMATS CLAIRS POUR CHAQUE BESOIN","servicesIntro":"Photo, vidéo et design : une offre pensée pour couvrir un événement, raconter une histoire et livrer des contenus prêts à être diffusés.","equipmentKicker":"YRUZPHOTO / INVENTAIRE INTERACTIF","equipmentIntro":"Découvre mon matériel, sélectionne un équipement et prépare ton sac avant de partir en tournage.","contactKicker":"UN PROJET À IMAGINER","contactIntro":"Chaque collaboration commence par un échange. Décrivez votre idée et préparons ensemble la suite.","storyTopLeft":"YRUZPHOTO — MON HISTOIRE","storyTopCenter":"01 — LE PARCOURS","storyHint":"DÉFILER POUR DÉCOUVRIR →","storyBottomLeft":"PHOTOGRAPHIE & VIDÉO"};
function textLocationsPanel(page){
 const slots=textLocations[selection]||[];
 if(!slots.length)return '';
 const overrides=page.textOverrides||(page.textOverrides={});
 return `<section class="form-panel v65-copy-panel"><div class="panel-eyebrow">EMPLACEMENTS DES TEXTES</div><h2>Repérer et modifier les textes visibles</h2><p>Chaque champ indique sa position réelle sur le site. Laisse un champ vide pour conserver le texte actuel. Les titres principaux et les textes des sections personnalisées restent modifiables dans leurs panneaux respectifs.</p><div class="v65-text-list">${slots.map(([key,label,selector])=>`<div class="v65-text-item"><span class="v65-text-location">⌖ ${e(label)}</span><p class="v65-current-text">Texte actuel du modèle : « ${e(textDefaults[key]||'') } »</p>${field('Remplacer par',`textOverrides.${key}`,overrides[key]||'')}${field('🇬🇧 English · texte à afficher en anglais',`en.textOverrides.${key}`,page.en?.textOverrides?.[key]||'')}${field('🇧🇷 Português (Brasil) · texto',`ptBr.textOverrides.${key}`,page.ptBr?.textOverrides?.[key]||'')}</div>`).join('')}</div><p class="v65-copy-hint">Pour vérifier la position, utilise « Voir la page » puis actualise après publication.</p></section>`;
}
function storyEditor(page){
 if(!Array.isArray(page.storyCards))page.storyCards=[];
 while(page.storyCards.length<3)page.storyCards.push({image:null,title:'',body:''});
 return `<section class="form-panel v65-story-editor"><div class="panel-eyebrow">MON HISTOIRE / PARCOURS</div><h2>Les 3 chapitres de ton histoire</h2><p>Les chapitres suivent l'ordre de défilement actuel, de 01 à 03. Tu peux modifier chaque texte, sa position identifiée ci-dessous, et sa photographie. Le défilement et la mise en page du site ne changent pas.</p>${page.storyCards.map((chapter,i)=>`<article class="v65-chapter"><div class="v65-chapter-head"><span>CHAPITRE ${String(i+1).padStart(2,'0')}</span><strong>${e(chapter.title||['Tout part d’un regard','Le mouvement. L’émotion.','La suite s’écrit.'][i])}</strong></div><div class="v65-chapter-fields">${mediaField(`storyCards.${i}.image`,chapter.image,`Photo du chapitre ${i+1}`)}${field('Étiquette en haut du chapitre',`storyCards.${i}.kicker`,chapter.kicker||'')}${field('🇬🇧 English · étiquette',`storyCards.${i}.en.kicker`,chapter.en?.kicker||'')}${field('🇧🇷 Português · étiquette',`storyCards.${i}.ptBr.kicker`,chapter.ptBr?.kicker||'')}${field('Numéro et sous-titre du chapitre',`storyCards.${i}.indexLabel`,chapter.indexLabel||'')}${field('🇬🇧 English · numéro et sous-titre',`storyCards.${i}.en.indexLabel`,chapter.en?.indexLabel||'')}${field('🇧🇷 Português · numéro et sous-titre',`storyCards.${i}.ptBr.indexLabel`,chapter.ptBr?.indexLabel||'')}${field('Grand titre',`storyCards.${i}.title`,chapter.title||'')}${field('🇬🇧 English · titre',`storyCards.${i}.en.title`,chapter.en?.title||'')}${field('🇧🇷 Português · titre',`storyCards.${i}.ptBr.title`,chapter.ptBr?.title||'')}${field('Paragraphe',`storyCards.${i}.body`,chapter.body||'','textarea')}${field('🇬🇧 English · paragraphe',`storyCards.${i}.en.body`,chapter.en?.body||'','textarea')}${field('🇧🇷 Português · paragraphe',`storyCards.${i}.ptBr.body`,chapter.ptBr?.body||'','textarea')}${field('Légende sur la photo',`storyCards.${i}.caption`,chapter.caption||'')}${field('🇬🇧 English · légende',`storyCards.${i}.en.caption`,chapter.en?.caption||'')}${field('🇧🇷 Português · légende',`storyCards.${i}.ptBr.caption`,chapter.ptBr?.caption||'')}${i===1?(field('Petite note sous la photo',`storyCards.${i}.note`,chapter.note||'')+field('🇬🇧 Note en anglais',`storyCards.${i}.en.note`,chapter.en?.note||'')+field('🇧🇷 Nota em português',`storyCards.${i}.ptBr.note`,chapter.ptBr?.note||'')):''}${i===2?`<div class="field-row">${field('Texte du bouton final',`storyCards.${i}.buttonLabel`,chapter.buttonLabel||'')}${field('🇬🇧 Bouton anglais',`storyCards.${i}.en.buttonLabel`,chapter.en?.buttonLabel||'')}${field('🇧🇷 Botão em português',`storyCards.${i}.ptBr.buttonLabel`,chapter.ptBr?.buttonLabel||'')}${field('Lien du bouton final',`storyCards.${i}.buttonUrl`,chapter.buttonUrl||'')}</div>`:''}</div></article>`).join('')}</section>`;
}
const universeNames={photo:'Photo',video:'Vidéo',graphisme:'Graphisme'};
// V81: individual video title and cover, stored in the existing Payload text field.
// Older projects containing only URLs (one per line) remain readable/editable.
const projectVideoItems=raw=>{
 const text=String(raw||'').trim();if(!text)return [];
 if(text.startsWith('{')){
  try{
   const data=JSON.parse(text);
   if(data?.version===2&&Array.isArray(data.videos))return data.videos.slice(0,12).map(v=>({
    url:String(v.url||''),title:String(v.title||''),cover:v.cover&&typeof v.cover==='object'?
       {url:String(v.cover.url||''),alt:String(v.cover.alt||'')}:null
   }));
  }catch{}
 }
 return text.replace(/\r/g,'').split('\n').slice(0,12).filter(Boolean).map(url=>({url:url.trim(),title:'',cover:null}));
};
const projectVideoLinks=raw=>projectVideoItems(raw).map(v=>v.url.trim()).filter(Boolean);
const encodeProjectVideos=items=>JSON.stringify({version:2,videos:items.slice(0,12).map(item=>({
 url:String(item.url||'').trim(),title:String(item.title||'').trim().slice(0,160),
 cover:item.cover?.url?{url:String(item.cover.url),alt:String(item.cover.alt||'')}:null
}))});
const updateProjectVideo=(index,key,value)=>{
 const items=projectVideoItems(projectDraft.video);
 if(!items[index])items[index]={url:'',title:'',cover:null};
 items[index][key]=value;
 projectDraft.video=encodeProjectVideos(items);
};
const validLegacyVideoLink=raw=>/^https:\/\/(?:www\.)?(?:vimeo\.com|player\.vimeo\.com)\//i.test(raw)||/^https:\/\/[^\s]+\.(?:mp4|webm|ogg)(?:[?#]|$)/i.test(raw);
function renderVideoEntries(d){
 const videos=projectVideoItems(d.video);
 if(!videos.length)videos.push({url:'',title:'',cover:null});
 return `<div class="v80-video-entries">${videos.map((item,i)=>{
  const thumb=validSrc(item.cover?.url);
  return `<div class="v80-video-entry v81-video-entry"><div class="v80-video-entry-head"><strong>VIDÉO ${String(i+1).padStart(2,'0')}</strong><div class="mini-actions">${action('project-video-move','↑',`data-index="${i}" data-dir="-1"`)}${action('project-video-move','↓',`data-index="${i}" data-dir="1"`)}${action('project-video-remove','Retirer',`data-index="${i}"`,true)}</div></div>
   <div class="v81-video-fields"><label class="field"><span>Lien vidéo (YouTube, Shorts, Vimeo, MP4)</span><input type="url" data-project-video-index="${i}" data-project-video-key="url" value="${e(item.url)}" placeholder="https://www.youtube.com/watch?v=…" autocomplete="off" inputmode="url"></label>
   <label class="field"><span>Titre de cette vidéo</span><input type="text" maxlength="160" data-project-video-index="${i}" data-project-video-key="title" value="${e(item.title)}" placeholder="Ex. : Le Mans — Coulisses du tournage"></label></div>
   <div class="v81-video-cover"><div class="v81-video-cover-visual">${thumb?`<img src="${e(thumb)}" alt="Couverture de la vidéo ${i+1}" loading="lazy">`:'<span>COUVERTURE PERSONNALISÉE</span>'}</div><div class="v81-video-cover-actions"><strong>Couverture de cette vidéo</strong><small>Indépendante des autres vidéos du projet. Si vide, miniature YouTube automatique.</small><div class="mini-actions">${action('project-video-cover-choose','▧ Médiathèque',`data-index="${i}"`)}${action('project-video-cover-upload','↑ Importer',`data-index="${i}"`)}${thumb?action('project-video-cover-clear','Supprimer',`data-index="${i}"`,true):''}</div></div></div>
   <div class="v80-video-entry-preview" data-video-preview-index="${i}">${youtubeStudioPreview({cover:item.cover,legacyCover:'',video:item.url})}</div></div>`}).join('')}</div><div class="add-row">${action('project-video-add','+ Ajouter une vidéo')}${videos.length>=12?'<span>12 vidéos maximum par projet</span>':''}</div>`;
}

// Read the standard YouTube, Shorts, Live and short links without loading YouTube on the editor.
function youtubeInfo(raw){
 const value=String(raw||'').trim();if(!/^https:\/\//i.test(value))return null;
 try{
  const u=new URL(value),host=u.hostname.toLowerCase().replace(/^www\./,'');
  let id='',vertical=false;
  if(host==='youtu.be')id=u.pathname.split('/')[1]||'';
  else if(['youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com'].includes(host)){
   const seg=u.pathname.split('/').filter(Boolean);
   if(seg[0]==='watch')id=u.searchParams.get('v')||'';
   else if(['shorts','live','embed','v'].includes(seg[0])){id=seg[1]||'';vertical=seg[0]==='shorts'}
  }
  return /^[a-zA-Z0-9_-]{11}$/.test(id)?{id,vertical,thumb:`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}:null;
 }catch{return null}
}
function youtubeStudioPreview(d){
 const raw=projectVideoLinks(d?.video)[0]||'',yt=youtubeInfo(raw);
 if(!raw)return '<div class="v57-video-empty"><span aria-hidden="true">▶</span><p>Colle ton lien YouTube pour afficher ici la miniature et tester la lecture avant publication.</p></div>';
 if(!yt){
  if(/^https:\/\/(?:www\.)?(?:vimeo\.com|player\.vimeo\.com)\//i.test(raw)||/^https:\/\/[^\s]+\.(?:mp4|webm|ogg)(?:[?#]|$)/i.test(raw))
   return '<div class="v57-video-empty">Ancien lien Vimeo / vidéo hébergée conservé. Pour bénéficier de l’aperçu YouTube, remplace-le par un lien YouTube.</div>';
  return '<div class="v57-video-invalid" role="status">Lien non reconnu. Utilise une adresse YouTube au format <code>youtube.com/watch?v=…</code>, <code>youtu.be/…</code> ou <code>youtube.com/shorts/…</code>.</div>';
 }
 return `<div class="v57-studio-youtube ${yt.vertical?'v57-studio-short':''}" data-youtube-studio="${yt.id}"><button type="button" data-action="youtube-studio-play" data-yt-id="${yt.id}" class="v57-video-poster" aria-label="Prévisualiser la vidéo"><img src="${e(d.cover?.url||d.legacyCover||yt.thumb)}" alt="Miniature de la vidéo" loading="lazy"><span class="v57-video-play" aria-hidden="true">▶</span><span class="v57-video-hint">Clique pour tester la lecture</span></button><div class="v57-video-meta">${yt.vertical?'VIDÉO VERTICALE / SHORT':'VIDÉO HORIZONTALE / 16:9'} · LECTURE INTÉGRÉE SUR LE SITE</div></div>`;
}
function updateYoutubeStudioPreview(){
 const target=$('#v57YoutubePreview');if(!target||!projectDraft)return;
 const next=youtubeInfo(projectVideoLinks(projectDraft.video)[0]),current=target.querySelector('[data-youtube-studio]');
 // Avoid replacing a button between pointer-down and click when the URL input blurs.
 // The current player remains intact until its video URL actually changes.
 if(next&&current&&current.dataset.youtubeStudio===next.id&&current.classList.contains('v57-studio-short')===next.vertical)return;
 target.innerHTML=youtubeStudioPreview(projectDraft);
}

const pokedexPriority={legendaire:0,rare:1,peu_commune:2,commun:3};
const sortPokedexCards=page=>{if(page?.sortMode!=='manual'&&Array.isArray(page?.cards))page.cards.sort((a,b)=>(pokedexPriority[a.rarity]??3)-(pokedexPriority[b.rarity]??3))};
const kindOf=p=>p?.universe||(/graphis|design|cr[eé]ation graphique|identit[eé] visuelle|branding/i.test(String(p?.category||''))?'graphisme':p?.mode==='video'?'video':'photo');
const sectionList=()=>{
 const page=state?.content?.pages?.[selection];if(!page)return [];
 if(selection!=='portfolio'||portfolioUniverse==='general')return page.sections||(page.sections=[]);
 if(!page.universeSections)page.universeSections={photo:[],video:[],graphisme:[]};
 return page.universeSections[portfolioUniverse]||(page.universeSections[portfolioUniverse]=[]);
};
const sectionPrefix=()=>selection==='portfolio'&&portfolioUniverse!=='general'?`universeSections.${portfolioUniverse}`:'sections';

// Client-side view state only. Media files remain in Payload/Blob, not this page JSON.
const library={page:1,totalPages:1,totalDocs:0,items:[],search:'',selected:new Map(),loading:false,requestId:0,renamingId:null,savingName:false,folder:'all',deletingId:null};
let libraryDestination='portfolio', libraryUniverse='photo', pickerPage=1, pickerPages=1, pickerRequest=0, librarySearchTimer, pickerSearchTimer;
let toastTimer, libraryDragId=null, libraryDragIds=[], editorDrag=null, cropUrl='';
const folders=()=>{if(!state.content.libraryFolders)state.content.libraryFolders={names:[],assignments:{}};return state.content.libraryFolders};
const photoFrames=()=>{if(!state.content.mediaFrames)state.content.mediaFrames={};return state.content.mediaFrames};
const safeFolder=f=>String(f||'').trim().slice(0,55);

function message(txt,error=false){const el=$('#toast');el.textContent=txt;el.classList.toggle('error',error);el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),4500)}
function setStatus(txt,warning=false){const el=$('#saveStatus');el.textContent=txt;el.classList.toggle('unsaved',warning)}
function markDirty(){dirty=true;setStatus('Modifications non publiées',true);$('#saveBtn').disabled=false;$('#saveBtn').hidden=false;renderPreview()}
window.addEventListener('beforeunload', event => {if(dirty){event.preventDefault();event.returnValue=''}});
const currentRoot=()=>selection==='links'?state?.content?.navigation:state?.content?.pages?.[selection];
function field(label,path,value,kind='text',options=[]){
  const id=`field-${path.replace(/[^a-z0-9]/gi,'-')}`;
  const project=path.startsWith('project.'); const attr=project?`data-project-field="${e(path.slice(8))}"`:`data-field="${e(path)}"`;
  if(kind==='checkbox')return `<label class="field-check"><input type="checkbox" ${attr} ${value?'checked':''}>${e(label)}</label>`;
  if(kind==='select')return `<div class="field"><label for="${id}">${e(label)}</label><select id="${id}" ${attr}>${options.map(([v,l])=>`<option value="${e(v)}" ${String(value)===String(v)?'selected':''}>${e(l)}</option>`).join('')}</select></div>`;
  if(kind==='textarea')return `<div class="field"><label for="${id}">${e(label)}</label><textarea id="${id}" ${attr}>${e(value)}</textarea></div>`;
  return `<div class="field"><label for="${id}">${e(label)}</label><input id="${id}" type="text" ${attr} value="${e(value)}" autocomplete="off"></div>`;
}
function cropButton(image){const url=validSrc(image?.url);return url?`<button type="button" class="outline-btn" data-action="crop-image" data-url="${e(url)}">▣ Prévisualiser / cadrer</button>`:''}
function mediaField(indexPath,image,label='Photo choisie'){
  const src=validSrc(image?.url);
  return `<div class="media-choice">${src?`<img src="${e(src)}" alt="${e(image?.alt||label)}">`:'<div style="width:104px;height:82px;display:grid;place-items:center;background:#1a3447">▧</div>'}<div><strong>${src?e(image.alt||label):'Aucune photographie sélectionnée'}</strong><button type="button" class="outline-btn" data-action="choose-image" data-path="${e(indexPath)}">${src?'Changer':'Choisir dans la médiathèque'} ↗</button><button type="button" class="outline-btn" data-action="upload-field" data-path="${e(indexPath)}">↑ Importer ici</button>${cropButton(image)}</div></div>`;
}
function action(action,label,attrs='',danger=false){return `<button type="button" class="mini-btn ${danger?'delete':''}" data-action="${e(action)}" ${attrs}>${e(label)}</button>`}
const blockDefault = type => ({
  texte:{type,title:'Nouveau titre',eyebrow:'',body:'',align:'left',buttonLabel:'',buttonUrl:''},
  photoTexte:{type,title:'',image:null,description:'',caption:'',placement:'left',buttonLabel:'',buttonUrl:''},
  carrouselPhotos:{type,title:'Mon carrousel',description:'',slides:[]},
  grillePhotos:{type,title:'Ma galerie',columns:'3',photos:[]},
  carrouselProjets:{type,title:'Découvrez mes reportages',mode:'photo',selection:'auto',chosenSlugs:[],limit:8},
  boutons:{type,title:'',buttons:[]},
}[type] || {type:'texte',title:'Nouveau bloc'});
function renderSection(block,index){
 const base=`${sectionPrefix()}.${index}`, head=`<div class="block-top"><div><span class="block-num">SECTION ${String(index+1).padStart(2,'0')} / ${e(block.type)}</span><h3>${e(sectionNames[block.type]||block.type)}</h3></div><div class="mini-actions">${action('move-section','↑',`data-index="${index}" data-dir="-1"`)}${action('move-section','↓',`data-index="${index}" data-dir="1"`)}${action('remove-section','Supprimer',`data-index="${index}"`,true)}</div></div>`;
 let f='';
 if(block.type==='texte')f=field('Surtitre',`${base}.eyebrow`,block.eyebrow)+field('Titre',`${base}.title`,block.title)+field('Paragraphe',`${base}.body`,block.body,'textarea')+field('Alignement',`${base}.align`,block.align,'select',[['left','À gauche'],['center','Centré']])+`<div class="field-row">${field('Texte du bouton',`${base}.buttonLabel`,block.buttonLabel)}${field('Destination du bouton',`${base}.buttonUrl`,block.buttonUrl)}</div>`;
 if(block.type==='photoTexte')f=mediaField(`${base}.image`,block.image)+field('Titre',`${base}.title`,block.title)+field('Description',`${base}.description`,block.description,'textarea')+field('Légende',`${base}.caption`,block.caption)+field('Placement',`${base}.placement`,block.placement,'select',[['left','Photo à gauche'],['right','Photo à droite']])+`<div class="field-row">${field('Texte du bouton',`${base}.buttonLabel`,block.buttonLabel)}${field('Lien du bouton',`${base}.buttonUrl`,block.buttonUrl)}</div>`;
 if(block.type==='carrouselPhotos'||block.type==='grillePhotos'){
   const arrKey=block.type==='carrouselPhotos'?'slides':'photos';const rows=Array.isArray(block[arrKey])?block[arrKey]:[];
   f=field('Titre',`${base}.title`,block.title)+(block.type==='carrouselPhotos'?field('Description',`${base}.description`,block.description,'textarea'):field('Colonnes',`${base}.columns`,block.columns,'select',[['2','2 colonnes'],['3','3 colonnes'],['4','4 colonnes']]))+
   `<p class="small-counter">${rows.length} photographie${rows.length>1?'s':''} — glisse les visuels pour choisir leur ordre</p><div class="collection-items">`+
   rows.map((row,j)=>`<div class="collection-item v50-sortable v56-sortable" data-sort-kind="section-image" data-section="${index}" data-item="${j}" title="Maintiens la poignée pour déplacer cette photo"><button type="button" class="v56-drag-handle" aria-label="Déplacer cette photo : maintenir et glisser, ou utiliser les flèches du clavier" title="Maintenir puis glisser · ↑↓ au clavier"><span aria-hidden="true">⠿</span><span>Déplacer</span></button>${row.image?.url?`<img src="${e(validSrc(row.image.url))}" alt="">`:''}<div class="item-fields">${field('Légende',`${base}.${arrKey}.${j}.caption`,row.caption)}${field('🇬🇧 Légende anglaise',`${base}.${arrKey}.${j}.captionEn`,row.captionEn||'')}${field('🇧🇷 Legenda em português',`${base}.${arrKey}.${j}.captionPtBr`,row.captionPtBr||'')}${block.type==='carrouselPhotos'?field('Lien au clic (optionnel)',`${base}.${arrKey}.${j}.link`,row.link):''}</div><div class="item-actions">${cropButton(row.image)}${action('swap-image','Changer',`data-path="${base}.${arrKey}.${j}.image"`)}${action('move-item','↑',`data-index="${index}" data-key="${arrKey}" data-item="${j}" data-dir="-1"`)}${action('move-item','↓',`data-index="${index}" data-key="${arrKey}" data-item="${j}" data-dir="1"`)}${action('remove-item','✕',`data-index="${index}" data-key="${arrKey}" data-item="${j}"`,true)}</div></div>`).join('')+
   `</div><div class="add-row">${action('add-image','+ Choisir plusieurs photographies',`data-index="${index}" data-key="${arrKey}"`)}${action('upload-gallery','↑ Importer plusieurs photos',`data-index="${index}" data-key="${arrKey}"`)}</div>`;
 }
 if(block.type==='carrouselProjets'){
   f=field('Titre',`${base}.title`,block.title)+field('Afficher',`${base}.mode`,block.mode,'select',[['photo','Photographies'],['video','Vidéos'],['graphisme','Graphisme'],['all','Tous les univers']])+field('Sélection',`${base}.selection`,block.selection,'select',[['auto','Automatique : tous les projets publiés'],['manual','Sélection manuelle']])+field('Nombre maximum de projets',`${base}.limit`,block.limit);
   if(block.selection==='manual')f+=`<div class="info-strip">Choisissez les reportages à afficher :${projects.map(p=>`<label class="field-check" style="margin:12px 0"><input type="checkbox" data-action="toggle-project" data-index="${index}" data-slug="${e(p.slug)}" ${(block.chosenSlugs||[]).includes(p.slug)?'checked':''}>${e(p.title)} (${/graphis|design|cr[eé]ation graphique|identit[eé] visuelle|branding/i.test(String(p.category||'')) ? 'GRAPHISME' : e(p.mode)})</label>`).join('')}</div>`;
 }
 if(block.type==='boutons'){
   f=field('Titre de la section',`${base}.title`,block.title)+(block.buttons||[]).map((b,j)=>`<div class="collection-item"><div class="item-fields">${field('Texte du bouton',`${base}.buttons.${j}.label`,b.label)}${field('🇬🇧 Texte du bouton',`${base}.buttons.${j}.labelEn`,b.labelEn||'')}${field('🇧🇷 Botão em português',`${base}.buttons.${j}.labelPtBr`,b.labelPtBr||'')}${field('Lien du bouton',`${base}.buttons.${j}.url`,b.url)}${field('Style',`${base}.buttons.${j}.style`,b.style,'select',[['primary','Principal'],['secondary','Secondaire']])}</div>${action('remove-item','✕',`data-index="${index}" data-key="buttons" data-item="${j}"`,true)}</div>`).join('')+`<div class="add-row">${action('add-button','+ Ajouter un bouton',`data-index="${index}"`)}</div>`;
 }
 return `<article class="block-card" data-block-index="${index}">${head}${f}${localizedBlockFields(block,index)}</article>`;
}
function renderSidebar(){
 $('#pageNav').innerHTML=Object.entries(pageNames).map(([key,name])=>`<button type="button" class="side-item ${selection===key?'active':''}" data-nav="${key}"><span class="side-icon">${pageIcons[key]}</span><span>${name}</span><span class="side-arrow">›</span></button>`).join('');
 document.querySelectorAll('[data-nav="links"], [data-nav="media"], [data-nav="projects"]').forEach(el=>el.classList.toggle('active',selection===el.dataset.nav));
}
function featuredPanel(p){
 const data=p.featuredCards || (p.featuredCards={photo:null,video:null,graphisme:null});
 return `<section class="form-panel"><div class="panel-eyebrow">CARROUSEL PRINCIPAL / CARTES 3D</div><h2>Les cartes de la page d'accueil</h2>
 <p>Personnalise chaque carte du carrousel central : photographie, titre, catégorie, lien et ordre. Chaque univers possède sa propre sélection. Tant que tu ne personnalises pas un univers, ses reportages Payload restent affichés automatiquement.</p>
 <div class="universe-tabs">${['photo','video','graphisme'].map(kind=>`<button type="button" class="${featuredUniverse===kind?'active':''}" data-featured-universe="${kind}">${universeNames[kind]}</button>`).join('')}</div>
 ${data[featuredUniverse]===null?`<div class="info-strip">Mode automatique : toutes les cartes proviennent des projets publiés de la rubrique ${universeNames[featuredUniverse]}. Pour personnaliser les cartes, clique sur « Personnaliser ».</div><div class="add-row">${action('featured-enable','Personnaliser les cartes')}</div>`:
 `<div class="info-strip">Sélection personnalisée : ${data[featuredUniverse].length} carte(s). Tu peux modifier chacune indépendamment. Pour revenir à la sélection automatique, clique sur « Revenir à l'automatique ».</div>
 ${data[featuredUniverse].map((c,i)=>`<article class="featured-editor"><div class="block-top"><span class="block-num">CARTE ${i+1}</span><div class="mini-actions">${action('featured-move','↑',`data-index="${i}" data-dir="-1"`)}${action('featured-move','↓',`data-index="${i}" data-dir="1"`)}${action('featured-delete','✕',`data-index="${i}"`,true)}</div></div>
 ${mediaField(`featuredCards.${featuredUniverse}.${i}.cover`,c.cover,'Couverture de carte')}
 <div class="field-row">${field('Titre de la carte',`featuredCards.${featuredUniverse}.${i}.title`,c.title)}${field('🇬🇧 Titre anglais',`featuredCards.${featuredUniverse}.${i}.titleEn`,c.titleEn||'')}${field('🇧🇷 Título em português',`featuredCards.${featuredUniverse}.${i}.titlePtBr`,c.titlePtBr||'')}${field('Surtitre / catégorie',`featuredCards.${featuredUniverse}.${i}.category`,c.category)}${field('🇬🇧 Catégorie anglaise',`featuredCards.${featuredUniverse}.${i}.categoryEn`,c.categoryEn||'')}${field('🇧🇷 Categoria em português',`featuredCards.${featuredUniverse}.${i}.categoryPtBr`,c.categoryPtBr||'')}</div>
 ${field('Lien au clic',`featuredCards.${featuredUniverse}.${i}.link`,c.link)}${field('Afficher cette carte',`featuredCards.${featuredUniverse}.${i}.enabled`,c.enabled,'checkbox')}</article>`).join('')}
 <div class="add-row">${action('featured-add','+ Nouvelle carte')}${projects.filter(p=>kindOf(p)===featuredUniverse).length?`<select id="featuredProjectSelect" aria-label="Choisir un projet existant">${projects.filter(p=>kindOf(p)===featuredUniverse).map(p=>`<option value="${e(p.slug)}">${e(p.title)}</option>`).join('')}</select>${action('featured-project','+ Reprendre ce projet')}`:''}${action('featured-auto','Revenir à l’automatique')}</div>`}</section>`;
}
let featuredUniverse='photo';
function portfolioTabs(){return `<section class="form-panel"><div class="panel-eyebrow">PORTFOLIO / RUBRIQUES</div><h2>Choisir la rubrique à modifier</h2><p>Chaque rubrique possède ses propres carrousels et galeries. Les projets sont gérés dans « Photo / Vidéo / Graphisme ».</p><div class="universe-tabs">${['photo','video','graphisme','general'].map(kind=>`<button type="button" data-portfolio-universe="${kind}" class="${portfolioUniverse===kind?'active':''}">${universeNames[kind]||'Commun à toutes'}</button>`).join('')}</div></section>`}
function projectMedia(photo){const src=validSrc(photo?.url);return src?`<div class="project-thumb"><img src="${e(src)}" alt="${e(photo.alt||'Image')}"></div>`:'<div class="project-thumb">Aucune image</div>'}
function projectCoverPreview(d){
 const src=validSrc(d.cover?.url||d.legacyCover||(kindOf(d)==='video'?youtubeInfo(projectVideoLinks(d.video)[0])?.thumb:''));
 if(!src)return '<div class="info-strip">Choisis une photographie pour visualiser son cadrage ici, avant publication.</div>';
 const f=photoFrames()[src]||{x:50,y:50,zoom:1,fit:'cover'};
 const style=`object-position:${Number(f.x)||0}% ${Number(f.y)||0}%;object-fit:${f.fit==='contain'?'contain':'cover'};transform:scale(${Math.max(1,Math.min(2,Number(f.zoom)||1))})`;
 return `<div class="v51-cover-preview"><div class="v51-cover-preview-item"><small>ACCUEIL / CARROUSEL PRINCIPAL</small><div class="v51-preview-card v51-preview-home"><img src="${e(src)}" alt="Prévisualisation accueil" style="${e(style)}"><div class="v51-preview-gradient"></div><div class="v51-preview-caption"><span>${e(d.category||'PHOTO')}</span><strong>${e(d.title||'NOUVEAU PROJET')}</strong></div><span class="v51-preview-arrow">↗</span></div></div><div class="v51-cover-preview-item"><small>PORTFOLIO / CARTE DE PROJET</small><div class="v51-preview-card v51-preview-portfolio"><img src="${e(src)}" alt="Prévisualisation portfolio" style="${e(style)}"><div class="v51-preview-gradient"></div><div class="v51-preview-caption"><span>${kindOf(d)==='video'?'▶ VIDÉO':'◈ PHOTO'} · ${e(d.category||'PHOTOGRAPHIE')}</span><strong>${e(d.title||'NOUVEAU PROJET')}</strong></div><span class="v51-preview-arrow">↗</span></div></div></div>`;
}
function renderProjects(){
 const list=projectDocs.filter(p=>kindOf(p)===projectUniverse);
 const tabs=`<div class="universe-tabs">${['photo','video','graphisme'].map(kind=>`<button type="button" class="${projectUniverse===kind?'active':''}" data-project-universe="${kind}">${universeNames[kind]} (${projectDocs.filter(p=>kindOf(p)===kind).length})</button>`).join('')}</div>`;
 const cards=`<div class="project-list">${list.map(p=>`<button type="button" class="project-list-item ${String(projectDraft?.id)===String(p.id)?'active':''}" data-project-open="${e(p.id)}">${projectMedia(p.cover || {url:p.legacyCover||(kindOf(p)==='video'?youtubeInfo(projectVideoLinks(p.video)[0])?.thumb:''),alt:p.title})}<span><strong>${e(p.title)}</strong><small>${p.source==='starter'?'Carte actuelle du site · Prête à personnaliser':(p.published?'Publié':'Masqué')} · ${e(p.slug)}</small></span><span>Modifier ›</span></button>`).join('')||'<div class="empty-state">Aucun projet dans cette rubrique.</div>'}</div>`;
 let editor='';
 if(projectDraft){const d=projectDraft, gallery=d.gallery||[];
   editor=`<section class="form-panel project-editor"><div class="panel-eyebrow">${d.id?'MODIFIER LE PROJET':'NOUVEAU PROJET'} / ${universeNames[projectUniverse].toUpperCase()}</div><h2>${e(d.title||'Nouveau projet')}</h2><p>Cette fiche alimente le Portfolio et les cartes automatiques du carrousel principal.</p>
     ${d.source==='starter'?'<div class="info-strip">Tu modifies une carte déjà visible sur ton site. En cliquant sur « Enregistrer le projet », tu crées sa version éditable dans Payload. La carte d’origine sera remplacée automatiquement, sans supprimer ses photos.</div>':''}
     ${field('Titre du projet','project.title',d.title)}${d.source==='starter'?`<div class="field"><label>Identifiant URL (conservé pour remplacer la carte d’origine)</label><input value="${e(d.slug)}" readonly aria-readonly="true"></div>`:field('Identifiant URL (minuscules et tirets)','project.slug',d.slug)}
     ${projectUniverse!=='graphisme'?field('Catégorie / discipline','project.category',d.category):'<div class="info-strip">Rubrique Graphisme : la catégorie GRAPHISME sera enregistrée automatiquement.</div>'}
     ${field('Ordre dans le Portfolio','project.order',d.order)}
     <h3>Couverture</h3><p>${projectUniverse==='video'?'Facultatif : si tu ne sélectionnes pas de couverture, la miniature YouTube est utilisée. Choisis une photo personnelle pour personnaliser la carte du portfolio.':'Voici le rendu de ton image dans les deux cartes du site, avant publication. Tu peux la déplacer, la zoomer et comparer les cadrages sans modifier le fichier original.'}</p>${projectCoverPreview(d)}<div class="add-row">${action('project-cover-choose','▧ Choisir la couverture')}${action('project-cover-upload','↑ Importer une couverture')}${validSrc(d.cover?.url||d.legacyCover)?action('project-cover-crop','▣ Ajuster le cadrage / prévisualiser'):''}</div>
     ${projectUniverse==='video'?`<div class="v57-youtube-editor"><div class="panel-eyebrow">VIDÉOS DU PROJET / ${projectVideoLinks(d.video).length} ENREGISTRÉE(S)</div><h3>Plusieurs vidéos dans un même projet</h3><p>Ajoute jusqu’à 12 liens (YouTube, Shorts, Vimeo ou MP4), puis réorganise-les avec les flèches. Chaque lecteur apparaît uniquement dans ce projet et se lance au clic. Les liens déjà enregistrés sont conservés.</p>${renderVideoEntries(d)}<a class="v57-video-help" href="https://studio.youtube.com/" target="_blank" rel="noopener noreferrer">Ouvrir YouTube Studio ↗</a></div>`:''}
     <h3>Galerie (${gallery.length} visuel${gallery.length>1?'s':''})</h3><p>Maintiens « Déplacer » et fais glisser la photo directement à sa nouvelle place. La page défile automatiquement, même pour les longues galeries.</p>
     <div class="project-gallery-items">${gallery.map((g,i)=>`<div class="collection-item v50-sortable v56-sortable" data-sort-kind="project-gallery" data-item="${i}" title="Maintiens la poignée pour déplacer cette photo"><button type="button" class="v56-drag-handle" aria-label="Déplacer cette photo : maintenir et glisser, ou utiliser les flèches du clavier" title="Maintenir puis glisser · ↑↓ au clavier"><span aria-hidden="true">⠿</span><span>Déplacer</span></button>${projectMedia(g.photo||{url:g.legacyUrl,alt:''})}<div class="item-fields">${e(g.photo?.alt||g.legacyUrl||'Photographie')}</div><div class="item-actions">${cropButton(g.photo||{url:g.legacyUrl})}${action('project-gallery-move','↑',`data-index="${i}" data-dir="-1"`)}${action('project-gallery-move','↓',`data-index="${i}" data-dir="1"`)}${action('project-gallery-remove','✕',`data-index="${i}"`,true)}</div></div>`).join('')}</div>
     <div class="add-row">${action('project-gallery-choose','+ Sélectionner plusieurs photos')}${action('project-gallery-upload','↑ Importer plusieurs photos')}</div>
     ${field('Afficher dans le Portfolio','project.published',d.published,'checkbox')}
     <button type="button" class="primary-btn" data-action="project-save" ${savingProject?'disabled':''}>${savingProject?'Enregistrement…':'Enregistrer le projet ↗'}</button></section>`;
 }
 return `<section class="form-panel"><div class="panel-eyebrow">PORTFOLIO / CLASSEMENT</div><h2>Projets par univers</h2><p>Crée tes reportages photo, vidéos et créations graphiques directement ici. Les couvertures et galeries proviennent de ta médiathèque.</p>${tabs}<div class="add-row">${action('project-new','+ Créer un projet '+universeNames[projectUniverse])}</div>${cards}</section>${editor}`;
}
function newProject(){return {id:null,slug:'',title:'',mode:projectUniverse==='video'?'video':'photo',universe:projectUniverse,category:projectUniverse==='graphisme'?'GRAPHISME':'SPORT AUTOMOBILE',cover:null,legacyCover:'',gallery:[],video:'',order:10,published:true}}
async function loadProjectDocs(){
 try{const r=await fetch('/studio-projects',{cache:'no-store'}),data=await r.json();if(!r.ok)throw Error(data.error||'Erreur projets');projectDocs=data.projects||[];if(projectDraft?.id){const fresh=projectDocs.find(p=>String(p.id)===String(projectDraft.id));if(fresh)projectDraft=clone(fresh)}render()}catch(err){message('Impossible de charger les projets : '+err.message,true)}
}
async function saveProject(){
 if(!projectDraft||savingProject)return;
 const links=projectVideoLinks(projectDraft.video);
 if(projectUniverse==='video'){
  if(links.length>12){message('12 vidéos maximum par projet.',true);return}
  const invalid=links.find(url=>!youtubeInfo(url)&&!validLegacyVideoLink(url));
  if(invalid){message('Lien vidéo non reconnu : utilise YouTube, Shorts, Vimeo ou un MP4 HTTPS.',true);return}
  if(projectDraft.published&&!links.length){message('Ajoute au moins une vidéo avant de publier ce projet.',true);return}
  if(projectVideoItems(projectDraft.video).length>12){message('12 vidéos maximum par projet.',true);return}
  projectDraft.video=encodeProjectVideos(projectVideoItems(projectDraft.video).filter(item=>item.url.trim()));
 }
 savingProject=true;render();
 try{const payload={...projectDraft,universe:projectUniverse};const r=await fetch('/studio-projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'same-origin'});const data=await r.json();if(!r.ok)throw Error(data.error||'Enregistrement impossible');
   projectDraft=data.project;projects=projects.filter(p=>p.slug!==data.project.slug);projects.push({id:data.project.id,slug:data.project.slug,title:data.project.title,mode:data.project.mode,category:data.project.category});
   message('Projet enregistré. Consulte la rubrique '+universeNames[projectUniverse]+' du Portfolio.');await loadProjectDocs();
 }catch(err){message(err.message,true)}finally{savingProject=false;render()}
}
function portfolioCardEditorShortcut(){
 const list=projectDocs.filter(p=>kindOf(p)===portfolioUniverse);
 if(portfolioUniverse==='general')return '';
 return `<section class="form-panel portfolio-card-editor"><div class="panel-eyebrow">LES CARTES VISIBLES SUR LE PORTFOLIO</div>
 <h2>Modifier les projets — ${universeNames[portfolioUniverse]}</h2>
 <p>Clique sur une carte pour changer son <strong>titre</strong>, sa <strong>couverture</strong>, les <strong>photos de sa galerie</strong>, son ordre et sa publication. Les cartes déjà présentes sur le site sont incluses.</p>
 <div class="project-list">${list.map(p=>`<button type="button" class="project-list-item" data-portfolio-edit="${e(p.id)}">${projectMedia(p.cover||{url:p.legacyCover,alt:p.title})}<span><strong>${e(p.title)}</strong><small>${p.source==='starter'?'Carte actuelle · À personnaliser':'Projet Payload · '+(p.published?'Publié':'Masqué')}</small></span><span>Modifier ›</span></button>`).join('')||'<div class="empty-state">Aucune carte dans cette rubrique.</div>'}</div>
 <div class="add-row"><button type="button" class="mini-btn" data-portfolio-new="${portfolioUniverse}">+ Créer un projet ${universeNames[portfolioUniverse]}</button></div>
 </section>`;
}
function renderPokedex(){
 const p=currentRoot();if(!p.cards)p.cards=[];sortPokedexCards(p);
 const rarityLabels={legendaire:'★ Légendaire — or',rare:'◆ Rare — rose',peu_commune:'◇ Peu commune — bleu',commun:'● Commune — vert'};
 return `<section class="form-panel"><div class="panel-eyebrow">EASTER EGG / COLLECTION PRIVÉE</div>
  <h2>Le Pokédex — Album à collectionner</h2>
  <p>Cette page n'apparaît dans aucun menu public. Elle s'ouvre seulement grâce au petit symbole placé en bas à gauche de l'accueil. Les cartes sont indépendantes du portfolio.</p>
  ${field('Titre de la page','heading',p.heading)}${field('Sous-titre','intro',p.intro,'textarea')}${field('🇬🇧 English · titre du Pokédex','en.heading',p.en?.heading||'')}${field('🇧🇷 Português · título do Pokédex','ptBr.heading',p.ptBr?.heading||'')}${field('🇬🇧 English · présentation','en.intro',p.en?.intro||'','textarea')}${field('🇧🇷 Português · apresentação','ptBr.intro',p.ptBr?.intro||'','textarea')}
  ${field('Activer le Pokédex et son accès secret','published',p.published,'checkbox')}
  <div class="add-row"><a class="mini-btn" href="/pokedex.html" target="_blank" rel="noopener">Voir le Pokédex ↗</a></div>
 </section>
 <section class="form-panel"><div class="panel-eyebrow">ALBUM / COLLECTION</div><h2>Cartes de tes rencontres (${p.cards.length})</h2>
 <p>Change le nom, les photos et la rareté. En tri automatique, une carte Légendaire remonte immédiatement en tête, puis Rare, Peu commune et Commune. En ordre manuel, utilise les flèches. Publie ensuite tes modifications.</p>
 <div class="pokedex-sort-row">${field('Ordre du classeur','sortMode',p.sortMode||'rarity','select',[['rarity','Automatique : légendaire → rare → peu commune → commune'],['manual','Manuel : utiliser les flèches']])}<div class="pokedex-sort-legend"><span class="pd-rank-gold">★ Légendaire</span><span class="pd-rank-pink">◆ Rare</span><span class="pd-rank-blue">◇ Peu commune</span><span class="pd-rank-green">● Commune</span></div></div>
 ${p.cards.map((c,i)=>{const key=String(c.id||`card-${i}`),opened=activePokedexCard===key;return `<article class="pokedex-editor rarity-${e(c.rarity||'commun')} ${opened?'v80-open':''}"><button type="button" class="v80-pokedex-toggle" data-action="pokedex-toggle" data-card-key="${e(key)}" aria-expanded="${opened}"><span class="v80-pokedex-avatar">${validSrc(c.cover?.url)?`<img src="${e(validSrc(c.cover.url))}" alt="" loading="lazy">`:'◇'}</span><span class="v80-pokedex-label"><strong>${e(c.title||'Nouvelle rencontre')}</strong><small>${e(rarityLabels[c.rarity]||'Commune')} · ${(c.gallery||[]).length+Number(Boolean(c.cover?.url))} photo(s)</small></span><span class="v80-pokedex-expand">${opened?'Masquer':'Modifier et voir les photos'} <span aria-hidden="true">⌄</span></span></button>${opened?`<div class="v80-pokedex-details">
  <div class="block-top"><span class="block-num">CARTE ${String(i+1).padStart(3,'0')} · ${e(rarityLabels[c.rarity]||'Commun')}</span><div class="mini-actions">
  ${p.sortMode==='manual'?action('pokedex-move','↑',`data-index="${i}" data-dir="-1"`)+action('pokedex-move','↓',`data-index="${i}" data-dir="1"`):''}${action('pokedex-delete','✕',`data-index="${i}"`,true)}</div></div>
  ${mediaField(`cards.${i}.cover`,c.cover,'Portrait principal de la carte')}
  <div class="field-row">${field('Nom de la personnalité',`cards.${i}.title`,c.title)}${field('Rareté de la carte',`cards.${i}.rarity`,c.rarity,'select',Object.entries(rarityLabels).map(([k,v])=>[k,v]))}</div>
  <div class="field-row">${field('Métier / rôle',`cards.${i}.subtitle`,c.subtitle)}${field('Catégorie',`cards.${i}.category`,c.category)}</div>
  <div class="field-row">${field('Événement / lieu',`cards.${i}.event`,c.event)}${field('Date / édition',`cards.${i}.date`,c.date)}</div>
  ${field('Description / souvenir de la rencontre',`cards.${i}.description`,c.description,'textarea')}${field('🇬🇧 English · histoire de la rencontre',`cards.${i}.en.description`,c.en?.description||'','textarea')}${field('🇧🇷 História do encontro',`cards.${i}.ptBr.description`,c.ptBr?.description||'','textarea')}${field('🇬🇧 English · métier ou rôle',`cards.${i}.en.subtitle`,c.en?.subtitle||'')}${field('🇬🇧 English · catégorie',`cards.${i}.en.category`,c.en?.category||'')}${field('🇬🇧 English · événement',`cards.${i}.en.event`,c.en?.event||'')}${field('🇧🇷 Profissão / função',`cards.${i}.ptBr.subtitle`,c.ptBr?.subtitle||'')}${field('🇧🇷 Categoria',`cards.${i}.ptBr.category`,c.ptBr?.category||'')}${field('🇧🇷 Evento',`cards.${i}.ptBr.event`,c.ptBr?.event||'')}
  <h3>Photographies supplémentaires (${(c.gallery||[]).length})</h3>
  <div class="pokedex-album-photos">${(c.gallery||[]).map((photo,j)=>`<div class="pokedex-album-photo v50-sortable v56-sortable" data-sort-kind="pokedex-gallery" data-section="${i}" data-item="${j}" title="Maintiens la poignée pour déplacer cette photo"><button type="button" class="v56-drag-handle" aria-label="Déplacer cette photo : maintenir et glisser, ou utiliser les flèches du clavier" title="Maintenir puis glisser · ↑↓ au clavier"><span aria-hidden="true">⠿</span><span>Déplacer</span></button>${mediaField(`cards.${i}.gallery.${j}`,photo,`Photo ${j+1}`)}
     <div class="item-actions">${action('pokedex-photo-move','←',`data-index="${i}" data-item="${j}" data-dir="-1"`)}${action('pokedex-photo-move','→',`data-index="${i}" data-item="${j}" data-dir="1"`)}${action('pokedex-photo-remove','✕',`data-index="${i}" data-item="${j}"`,true)}</div></div>`).join('')}</div>
  <div class="add-row">${action('pokedex-photo-add','+ Choisir plusieurs photos',`data-index="${i}"`)}${action('pokedex-photo-upload','↑ Importer plusieurs photos',`data-index="${i}"`)}</div>
  ${field('Afficher cette carte dans le Pokédex',`cards.${i}.published`,c.published,'checkbox')}
 </div>`:''}</article>`}).join('')||'<div class="empty-state">Ton album est vide. Ajoute ta première personnalité et choisis sa photographie.</div>'}
 <div class="add-row">${action('pokedex-add','+ Nouvelle carte de collection')}</div>
 </section>`;
}

// V53 — Editor for the original equipment inventory. Same four backpack categories
// and same public DOM/CSS; only the content is managed from Studio.
const equipmentSeed=[
 {id:'cam-a',slot:'camera',name:'Boîtier principal',category:'CAMÉRA',glyph:'📷',description:'Boîtier polyvalent pour la photographie et la captation vidéo.',specs:['Capteur : à renseigner','Monture : à renseigner','Résolution : à renseigner'],image:null},
 {id:'cam-b',slot:'camera',name:'Boîtier secondaire',category:'CAMÉRA',glyph:'📸',description:'Second boîtier pour varier les prises de vue.',specs:['Modèle : à renseigner','Usage : photo / vidéo','Accessoires : à renseigner'],image:null},
 {id:'lens-a',slot:'lens',name:'Objectif polyvalent',category:'OPTIQUE',glyph:'🔭',description:'Optique adaptée aux reportages et scènes variées.',specs:['Focale : à renseigner','Ouverture : à renseigner','Stabilisation : à renseigner'],image:null},
 {id:'lens-b',slot:'lens',name:'Téléobjectif',category:'OPTIQUE',glyph:'🔎',description:'Pour rapprocher l’action et les sujets éloignés.',specs:['Focale : à renseigner','Ouverture : à renseigner','Monture : à renseigner'],image:null},
 {id:'mic-a',slot:'audio',name:'Micro canon',category:'AUDIO',glyph:'🎙️',description:'Capture directionnelle pour les interviews et les tournages.',specs:['Connectique : à renseigner','Alimentation : à renseigner','Directivité : à renseigner'],image:null},
 {id:'mic-b',slot:'audio',name:'Micro cravate',category:'AUDIO',glyph:'🎤',description:'Enregistrement discret de la voix sur le terrain.',specs:['Type : sans-fil / filaire','Portée : à renseigner','Autonomie : à renseigner'],image:null},
 {id:'light-a',slot:'light',name:'Flash cobra',category:'LUMIÈRE',glyph:'⚡',description:'Flash mobile pour des portraits et événements.',specs:['Puissance : à renseigner','TTL : à renseigner','Compatibilité : à renseigner'],image:null},
 {id:'light-b',slot:'light',name:'Panneau LED',category:'LUMIÈRE',glyph:'💡',description:'Éclairage continu pour les vidéos et interviews.',specs:['Température : à renseigner','Puissance : à renseigner','Alimentation : à renseigner'],image:null},
];
const equipmentSlots={camera:'CAMÉRA',lens:'OPTIQUE',audio:'AUDIO',light:'LUMIÈRE'};
function renderEquipmentPanel(page){
 const items=Array.isArray(page.equipmentItems)?page.equipmentItems:(page.equipmentItems=[]);
 return `<section class="form-panel equip-studio-panel"><div class="panel-eyebrow">INVENTAIRE INTERACTIF / MON ÉQUIPEMENT</div>
 <h2>Modifier ton matériel (${items.length})</h2>
 <p>Personnalise les <strong>noms, icônes, photos, catégories, caractéristiques (SPEC)</strong> et l'ordre de tes objets. Les quatre emplacements du sac (Caméra, Optique, Audio, Lumière) et les animations du site sont conservés. Clique sur « Publier les modifications » pour voir le résultat.</p>
 <div class="equipment-studio-grid">${items.map((item,i)=>`<article class="equip-studio-card">
 <div class="block-top"><div><span class="block-num">OBJET ${String(i+1).padStart(2,'0')} · ${e(equipmentSlots[item.slot]||'CAMÉRA')}</span><h3>${e(item.name||'Sans titre')}</h3></div>
 <div class="mini-actions">${action('equipment-move','↑',`data-index="${i}" data-dir="-1"`)}${action('equipment-move','↓',`data-index="${i}" data-dir="1"`)}${action('equipment-delete','Supprimer',`data-index="${i}"`,true)}</div></div>
 <div class="equip-studio-cover"><div class="equip-studio-symbol">${item.image?.url?`<img loading="lazy" src="${e(validSrc(item.image.url))}" alt="">`:e(item.glyph||'📷')}</div><div><span class="panel-eyebrow">VISUEL OU ICÔNE</span><small>Une photo remplace l'icône sur la carte et dans le sac.</small>${mediaField(`equipmentItems.${i}.image`,item.image,`Photo de ${item.name}`)}${item.image?.url?action('equipment-image-clear','Retirer la photo (afficher l’icône)',`data-index="${i}"`):''}</div></div>
 <div class="field-row">${field('Nom de l’équipement',`equipmentItems.${i}.name`,item.name)}${field('🇬🇧 Nom anglais',`equipmentItems.${i}.en.name`,item.en?.name||'')}${field('🇧🇷 Nome em português',`equipmentItems.${i}.ptBr.name`,item.ptBr?.name||'')}${field('Type d’emplacement',`equipmentItems.${i}.slot`,item.slot,'select',Object.entries(equipmentSlots))}</div>
 <div class="field-row">${field('Catégorie affichée',`equipmentItems.${i}.category`,item.category)}${field('🇬🇧 Catégorie anglaise',`equipmentItems.${i}.en.category`,item.en?.category||'')}${field('🇧🇷 Categoria em português',`equipmentItems.${i}.ptBr.category`,item.ptBr?.category||'')}${field('Icône (emoji / symbole)',`equipmentItems.${i}.glyph`,item.glyph)}</div>
 ${field('Description de l’équipement',`equipmentItems.${i}.description`,item.description,'textarea')}${field('🇬🇧 Description anglaise',`equipmentItems.${i}.en.description`,item.en?.description||'','textarea')}${field('🇧🇷 Descrição em português',`equipmentItems.${i}.ptBr.description`,item.ptBr?.description||'','textarea')}
 <div class="field"><label for="equip-specs-${i}">Caractéristiques techniques / SPEC — une par ligne</label><textarea id="equip-specs-${i}" data-equipment-specs="${i}" rows="4" placeholder="Capteur : plein format
Monture : RF
Résolution : 24 Mpx">${e((item.specs||[]).join('\n'))}</textarea></div>
 </article>`).join('')||'<div class="empty-state">Aucun matériel. Ajoute un premier objet pour commencer.</div>'}</div>
 <div class="add-row">${action('equipment-add','+ Ajouter un équipement')}${action('equipment-reset','↺ Restaurer les 8 exemples')}</div>
 </section>`;
}
// FR is edited in the normal fields above. EN and PT-BR are independent:
// editing one language never overwrites another language.
function localizedPagePanel(p){
 const fields=[['heading','Titre principal'],['intro','Texte d’introduction'],['mainButtonLabel','Bouton principal'],['secondButtonLabel','Second bouton'],['bottomButtonLabel','Bouton bas de page']];
 const filtered=selection==='accueil'?fields.slice(0,4):['portfolio','services','equipement'].includes(selection)?[...fields.slice(0,2),fields[4]]:fields.slice(0,2);
 return [['en','🇬🇧 VERSION ANGLAISE','English'],['ptBr','🇧🇷 PORTUGUÊS DO BRASIL','Português (Brasil)']].map(([key,title,label])=>`<details class="v66-english-panel form-panel"><summary><span>${title} — ${e(pageNames[selection]||'Page')}</span><span>Modifier les textes ▾</span></summary><p>Chaque traduction est indépendante. Si le champ est vide, le texte français reste affiché.</p><div class="v66-en-fields">${filtered.map(([name,text])=>field(`${label} · ${text}`,`${key}.${name}`,p[key]?.[name]||'',name==='intro'?'textarea':'text')).join('')}</div></details>`).join('');
}
function localizedBlockFields(block,index){
 const base=`${sectionPrefix()}.${index}`;
 const mapping={texte:['eyebrow','title','body','buttonLabel'],photoTexte:['title','description','caption','buttonLabel'],carrouselPhotos:['title','description'],grillePhotos:['title'],carrouselProjets:['title'],boutons:['title']};
 const keys=mapping[block.type]||['title'];
 return [['en','🇬🇧 Traductions anglaises'],['ptBr','🇧🇷 Traduções em português brasileiro']].map(([locale,label])=>`<details class="v66-english-mini"><summary>${label} de cette section</summary><p>Tu peux traduire chaque texte indépendamment du français.</p>${keys.map(k=>field(`${label} · ${k}`,`${base}.${locale}.${k}`,block[locale]?.[k]||'',k==='body'||k==='description'?'textarea':'text')).join('')}</details>`).join('');
}
function localizedProjectsPanel(p){
 const list=projectDocs.filter(item=>item.slug);
 return [['projectEnglish','🇬🇧 VERSION ANGLAISE — PROJETS'],['projectPortuguese','🇧🇷 PORTUGUÊS DO BRASIL — PROJETOS']].map(([key,label])=>{
  const translations=p[key]||(p[key]={});
  return `<details class="form-panel v66-english-panel"><summary><span>${label}</span><span>Modifier les titres ▾</span></summary><p>Les noms propres peuvent rester identiques. Une traduction vide conserve la version française.</p>${list.map(item=>`<div class="v66-project-row"><strong>${e(item.title||item.slug)}</strong><div class="field-row">${field('Titre traduit',`${key}.${item.slug}.title`,translations[item.slug]?.title||'')}${field('Catégorie traduite',`${key}.${item.slug}.category`,translations[item.slug]?.category||'')}</div></div>`).join('')||'<p>Les projets seront disponibles après le chargement du Portfolio.</p>'}</details>`;
 }).join('');
}
function renderPage(){
 const p=currentRoot();const blocks=sectionList();
 const ctas=selection==='accueil'?`<div class="field-row">${field('Bouton principal (texte)','mainButtonLabel',p.mainButtonLabel)}${field('Lien du bouton principal','mainButtonUrl',p.mainButtonUrl)}</div><div class="field-row">${field('Second bouton (texte)','secondButtonLabel',p.secondButtonLabel)}${field('Lien du second bouton','secondButtonUrl',p.secondButtonUrl)}</div>`:(['portfolio','services','equipement'].includes(selection)?`<div class="field-row">${field('Bouton bas de page (texte)','bottomButtonLabel',p.bottomButtonLabel)}${field('Lien du bouton','bottomButtonUrl',p.bottomButtonUrl)}</div>`:'');
 const imageSettings = selection==='accueil' ? `<section class="form-panel"><div class="panel-eyebrow">FONDS D’ACCUEIL</div><h2>Photographies de couverture</h2><p>Ces deux photos alimentent le fond défilant de l’accueil.</p>${[0,1].map(i=>mediaField(`heroImages.${i}`,p.heroImages?.[i],`Fond d’accueil ${i+1}`)).join('')}</section>` : selection==='services' ? `<section class="form-panel"><div class="panel-eyebrow">VISUELS / SERVICES</div><h2>Photos et boutons des prestations</h2><p>Chaque modification se reflète sur les cartes de la page Services.</p>${['PHOTO','VIDÉO','DESIGN'].map((title,i)=>`<h3>${title}</h3>${mediaField(`serviceCards.${i}.image`,p.serviceCards?.[i]?.image,`Visuel ${title}`)}${field('Légende',`serviceCards.${i}.caption`,p.serviceCards?.[i]?.caption)}${field('🇬🇧 Légende anglaise',`serviceCards.${i}.en.caption`,p.serviceCards?.[i]?.en?.caption||'')}${field('🇧🇷 Legenda em português',`serviceCards.${i}.ptBr.caption`,p.serviceCards?.[i]?.ptBr?.caption||'')}<div class="field-row">${field('Texte du bouton',`serviceCards.${i}.buttonLabel`,p.serviceCards?.[i]?.buttonLabel)}${field('🇬🇧 Bouton anglais',`serviceCards.${i}.en.buttonLabel`,p.serviceCards?.[i]?.en?.buttonLabel||'')}${field('🇧🇷 Botão em português',`serviceCards.${i}.ptBr.buttonLabel`,p.serviceCards?.[i]?.ptBr?.buttonLabel||'')}${field('Lien du bouton',`serviceCards.${i}.buttonUrl`,p.serviceCards?.[i]?.buttonUrl)}</div>`).join('')}</section>` : '';
 return `${selection==='portfolio'?portfolioTabs()+portfolioCardEditorShortcut():''}<section class="form-panel"><div class="panel-eyebrow">01 / CONTENUS PRINCIPAUX</div><h2>Textes et liens de la page</h2><p>Ces réglages remplacent les textes et destinations existants lorsqu’ils sont renseignés.</p>${field('🇫🇷 Français · titre principal','heading',p.heading)}${field('🇫🇷 Français · introduction','intro',p.intro,'textarea')}${ctas}<div style="margin-top:24px">${field('Afficher les personnalisations CMS','published',p.published,'checkbox')}</div></section>${localizedPagePanel(p)}${selection==='portfolio'?localizedProjectsPanel(p):''}${imageSettings}${selection==='histoire'?storyEditor(p):''}${textLocationsPanel(p)}${selection==='accueil'?featuredPanel(p):''}${selection==='equipement'?renderEquipmentPanel(p):''}<div class="section-heading"><div><h2>Sections de la page</h2><p>Ajoutez un carrousel, des photos, des boutons et réorganisez-les librement.</p></div></div>${!blocks.length?'<div class="empty-state">Cette page ne contient encore aucune section personnalisée. Ajoutez-en une ci-dessous.</div>':blocks.map(renderSection).join('')}<div class="add-row"><select id="newBlockType">${Object.entries(sectionNames).map(([k,n])=>`<option value="${k}">${e(n)}</option>`).join('')}</select><button type="button" data-action="add-section">+ Ajouter une section</button></div>`;
}
function renderNavigation(){
 const n=currentRoot();return `<section class="form-panel"><div class="panel-eyebrow">MENU PRINCIPAL</div><h2>Liens de navigation</h2><p>Modifiez l’ordre, les titres et les destinations. Les changements s’appliquent sur toutes les pages.</p>${(n.links||[]).map((x,i)=>`<div class="nav-line"><div>${field('Titre',`links.${i}.label`,x.label)}${field('🇬🇧 English · menu',`links.${i}.labelEn`,x.labelEn||'')}${field('🇧🇷 Português · menu',`links.${i}.labelPtBr`,x.labelPtBr||'')}</div><div>${field('Lien',`links.${i}.url`,x.url)}</div><div class="nav-options">${field('Visible',`links.${i}.enabled`,x.enabled,'checkbox')}${field('Nouvel onglet',`links.${i}.newTab`,x.newTab,'checkbox')}</div><div class="item-actions">${action('move-nav','↑',`data-index="${i}" data-dir="-1"`)}${action('move-nav','↓',`data-index="${i}" data-dir="1"`)}${action('remove-nav','✕',`data-index="${i}"`,true)}</div></div>`).join('')}<div class="add-row">${action('add-nav','+ Ajouter un lien')}</div></section><section class="form-panel"><div class="panel-eyebrow">BOUTONS ET RÉSEAUX</div><h2>Autres liens</h2><div class="field-row">${field('Texte du bouton contact','ctaLabel',n.ctaLabel)}${field('🇬🇧 English · bouton contact','ctaLabelEn',n.ctaLabelEn||'')}${field('🇧🇷 Português · contato','ctaLabelPtBr',n.ctaLabelPtBr||'')}${field('Destination','ctaUrl',n.ctaUrl)}</div>${field('Adresse Instagram','instagramUrl',n.instagramUrl)}${field('Adresse LinkedIn','linkedinUrl',n.linkedinUrl||'https://fr.linkedin.com/in/yvan-ruz-9b1330228')}<div class="field-row">${field('Footer : libellé contact','footerContactLabel',n.footerContactLabel)}${field('🇬🇧 English · contact du pied de page','footerContactLabelEn',n.footerContactLabelEn||'')}${field('🇧🇷 Contato do rodapé','footerContactLabelPtBr',n.footerContactLabelPtBr||'')}${field('Footer : destination','footerContactUrl',n.footerContactUrl)}</div></section>`;
}
// Single media hub: search the entire Payload collection, upload without leaving
// Studio, and reuse selected photos in a new gallery or carousel on any page.
function renderLibrary(){
 return `<section class="form-panel library-intro">
   <div class="panel-eyebrow">MÉDIATHÈQUE / PHOTOGRAPHIES</div>
   <h2>Toutes tes photographies au même endroit</h2>
   <p>Importe tes fichiers dans Payload + Vercel Blob, puis sélectionne les images pour alimenter la page de ton choix. <strong>Renomme leur titre directement ici</strong> sans changer les fichiers ni les liens déjà utilisés.</p>
   <div class="library-folder-toolbar"><div class="panel-eyebrow">DOSSIERS DE PHOTOGRAPHIES</div>
    <div class="library-folder-chips" id="libraryFolders">${[{name:'Toutes',key:'all'}, {name:'Sans dossier',key:'__unassigned__'},...folders().names.map(n=>({name:n,key:n}))].map(x=>`<button type="button" class="library-folder-chip ${library.folder===x.key?'active':''}" data-library-action="folder" data-folder="${e(x.key)}" title="Afficher ce dossier · déposer des photos pour y déplacer">▤ ${e(x.name)}${x.key!=='all'&&x.key!=='__unassigned__'&&library.folder===x.key?' ●':''}</button>`).join('')}</div>
    <div class="add-row"><button type="button" class="outline-btn" data-library-action="new-folder">+ Nouveau dossier</button><button type="button" class="outline-btn" data-library-action="upload-folder">↑ Importer un dossier entier</button></div>
    <small>Choisis un dossier puis dépose plusieurs images ci-dessous. Tu peux aussi glisser une photo déjà importée sur un dossier. Les changements de dossiers doivent être publiés.</small>
  </div>
  <div id="libraryDropzone" class="library-dropzone" tabindex="0" role="button" aria-label="Importer des photographies">
     <div class="library-drop-icon">↑</div>
     <strong>Dépose tes images ici</strong>
     <span>ou clique pour sélectionner plusieurs photographies dans ${library.folder==='all'?'la médiathèque':'« '+e(library.folder==='__unassigned__'?'Sans dossier':library.folder)+' »'}</span>
     <small>JPG, PNG, WebP, GIF, AVIF — 3,5 Mo par fichier pour cet import direct</small>
   </div>
   <p id="libraryUploadProgress" class="library-progress" role="status" hidden></p>
 </section>
 <section class="form-panel library-panel">
  <div class="library-heading"><div><div class="panel-eyebrow">BIBLIOTHÈQUE</div><h2>Photographies disponibles <span id="libraryCount" class="library-total"></span></h2></div><button class="outline-btn" data-library-action="reload">Actualiser ↻</button></div>
  <div class="library-tools"><select id="libraryMoveFolder" aria-label="Déplacer les photos sélectionnées dans un dossier"><option value="">Déplacer la sélection dans…</option><option value="__unassigned__">Sans dossier</option>${folders().names.map(n=>`<option value="${e(n)}">${e(n)}</option>`).join('')}</select><button type="button" class="outline-btn" data-library-action="move-selected">Déplacer</button><input id="librarySearch" type="search" placeholder="Rechercher une photo par son nom…" value="${e(library.search)}" aria-label="Rechercher une photographie"><button class="outline-btn" data-library-action="clear">Effacer la sélection</button></div>
  <div id="libraryGrid" class="library-grid" aria-live="polite"><p class="library-hint">Chargement des photographies…</p></div>
  <div id="libraryPager" class="library-pager"></div>
 </section>
 <section class="form-panel library-publish">
  <div class="panel-eyebrow">UTILISER SUR LE SITE</div><h2>Créer un carrousel ou une galerie</h2>
  <p>Sélectionne des photos ci-dessus puis indique la page à alimenter. Les photos sont déjà importées ; il ne reste qu'à publier la nouvelle section.</p>
  <div class="library-publish-row"><label for="libraryDestination">Ajouter à la page</label><select id="libraryDestination">${Object.entries(pageNames).map(([key,name])=>`<option value="${key}" ${libraryDestination===key?'selected':''}>${e(name)}</option>`).join('')}</select></div>
  <div class="library-publish-row"><label for="libraryUniverse">Si Portfolio : rubrique</label><select id="libraryUniverse">${['photo','video','graphisme'].map(k=>`<option value="${k}" ${libraryUniverse===k?'selected':''}>${universeNames[k]}</option>`).join('')}</select></div>
  <div class="library-publish-actions"><span id="librarySelectionCount" class="library-selection-count">0 photo sélectionnée</span><button type="button" class="primary-btn" data-library-action="carousel" disabled>+ Créer un carrousel</button><button type="button" class="outline-btn" data-library-action="gallery" disabled>+ Créer une grille photo</button></div>
 </section>`;
}
function syncLibraryView(){
 const grid=$('#libraryGrid');if(!grid)return;
 const selected=library.selected;
 grid.innerHTML=library.items.length?library.items.map(m=>{
  const key=String(m.id),src=validSrc(m.url),checked=selected.has(key);
  return `<article class="library-photo ${checked?'selected':''}" draggable="true" data-library-drag="${e(key)}" title="Glisse cette photo vers un dossier"><button type="button" class="library-select" data-library-action="toggle" data-id="${e(key)}" aria-pressed="${checked?'true':'false'}" aria-label="${checked?'Désélectionner':'Sélectionner'} ${e(m.alt||m.filename)}"><img loading="lazy" src="${e(src)}" alt="${e(m.alt||m.filename)}"><span class="library-tick">${checked?'✓':'+'}</span></button><div class="library-photo-info"><strong title="${e(m.alt||m.filename)}">${e(m.alt||m.filename||'Sans titre')}</strong>${library.renamingId===key?`<div class="library-rename"><input data-library-name="${e(key)}" type="text" maxlength="160" aria-label="Nouveau nom de la photo" value="${e(m.alt||m.filename||'')}" ${library.savingName?'disabled':''}><div><button type="button" data-library-action="rename-save" data-id="${e(key)}" ${library.savingName?'disabled':''}>${library.savingName?'Enregistrement…':'Enregistrer'}</button><button type="button" data-library-action="rename-cancel" data-id="${e(key)}" ${library.savingName?'disabled':''}>Annuler</button></div></div>`:`<div class="library-photo-actions"><a href="${e(src)}" target="_blank" rel="noopener">Voir ↗</a><button type="button" data-library-action="rename" data-id="${e(key)}">✎ Renommer</button><button type="button" data-library-action="crop" data-id="${e(key)}">▣ Cadrer</button><button type="button" class="library-danger" data-library-action="delete" data-id="${e(key)}">✕ Supprimer</button><button type="button" data-library-action="copy" data-id="${e(key)}">Lien</button></div>`}</div></article>`
 }).join(''):'<div class="empty-state">Aucune photographie trouvée. Importe tes premières photos ci-dessus.</div>';
 const c=$('#libraryCount');if(c)c.textContent=`(${library.totalDocs})`;
 const pager=$('#libraryPager');if(pager)pager.innerHTML=`<span>Page ${library.page} sur ${library.totalPages}</span><div><button type="button" data-library-action="prev" ${library.page<=1?'disabled':''}>← Précédente</button><button type="button" data-library-action="next" ${library.page>=library.totalPages?'disabled':''}>Suivante →</button></div>`;
 const count=$('#librarySelectionCount');if(count)count.textContent=`${selected.size} photographie${selected.size>1?'s':''} sélectionnée${selected.size>1?'s':''}`;
 document.querySelectorAll('[data-library-action="carousel"],[data-library-action="gallery"],[data-library-action="clear"]').forEach(btn=>{btn.disabled=!selected.size});
}
async function loadLibrary(page=1){
 const requestId=++library.requestId;library.loading=true;
 const grid=$('#libraryGrid');if(grid)grid.innerHTML='<p class="library-hint">Chargement de la médiathèque…</p>';
 try{
  const query=new URLSearchParams({view:'media',page:String(page),search:library.search,folder:library.folder});
  const response=await fetch(`/studio-api?${query}`,{cache:'no-store',credentials:'same-origin'});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(result.error||`Erreur HTTP ${response.status}`);
  if(requestId!==library.requestId)return;
  library.items=Array.isArray(result.media)?result.media:[];
  library.page=Number(result.page)||page;
  library.totalPages=Math.max(1,Number(result.totalPages)||1);
  library.totalDocs=Number(result.totalDocs)||0;
  syncLibraryView();
 }catch(err){
  if(requestId!==library.requestId)return;
  if(grid)grid.innerHTML=`<div class="danger-message">Impossible de charger les photographies : ${e(err.message)}. Vérifie ta session Payload.</div>`;
 }finally{if(requestId===library.requestId)library.loading=false}
}
function createFromLibrary(type){
 if(!state||!library.selected.size)return;
 const page=libraryDestination;
 const root=state.content?.pages?.[page];if(!root){message('Page introuvable',true);return}
 if(!Array.isArray(root.sections))root.sections=[];
 const photos=[...library.selected.values()].map(m=>({image:{url:m.url,alt:m.alt||m.filename||''},caption:'',link:''}));
 const section=clone(blockDefault(type));
 if(type==='carrouselPhotos')section.slides=photos;
 else section.photos=photos;
 if(page==='portfolio'){
   if(!root.universeSections)root.universeSections={photo:[],video:[],graphisme:[]};
   (root.universeSections[libraryUniverse]||(root.universeSections[libraryUniverse]=[])).push(section);
 }else root.sections.push(section);
 library.selected.clear();
 if(page==='portfolio')portfolioUniverse=libraryUniverse;selection=page;markDirty();render();
 message(`${photos.length} photo(s) ajoutée(s) à la page ${pageNames[page]}. Clique sur « Publier les modifications ».`);
}
async function renameLibraryItem(id, name){
 if(library.savingName)return;
 const trimmed=String(name||'').trim();
 if(!trimmed||trimmed.length>160){message('Indique un nom entre 1 et 160 caractères.',true);return}
 library.savingName=true;syncLibraryView();
 try{
  const res=await fetch('/studio-api',{method:'PATCH',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'rename-media',id,name:trimmed})});
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw Error(data.error||`Erreur HTTP ${res.status}`);
  const update=arr=>arr?.forEach(m=>{if(String(m.id)===String(id))m.alt=data.alt||trimmed});
  update(library.items);update(media);update(window._currentMedia);
  const selected=library.selected.get(String(id));if(selected)selected.alt=data.alt||trimmed;
  library.renamingId=null;
  message('Nom mis à jour dans la médiathèque et dans Payload.');
 }catch(err){message(err.message||'Impossible de renommer',true)}
 finally{library.savingName=false;syncLibraryView()}
}
async function handleLibraryAction(btn){
 const operation=btn.dataset.libraryAction,id=String(btn.dataset.id||'');
 if(operation==='folder'){library.folder=btn.dataset.folder||'all';render();return}
 if(operation==='new-folder'){
   const name=safeFolder(prompt('Nom du nouveau dossier :',''));
   if(!name)return;
   if(/[<>\x00-\x1f]/.test(name)){message('Caractères interdits dans le nom du dossier.',true);return}
   if(folders().names.some(n=>n.toLowerCase()===name.toLowerCase())){message('Ce dossier existe déjà.',true);return}
   folders().names.push(name);library.folder=name;markDirty();render();message('Dossier créé. Publie les modifications pour le conserver.');return;
 }
 if(operation==='upload-folder'){$('#directoryUploadInput').click();return}
 if(operation==='move-selected'){
   const dest=$('#libraryMoveFolder')?.value;
   if(!dest){message('Choisis un dossier de destination.',true);return}
   if(!library.selected.size){message('Sélectionne une ou plusieurs photos.',true);return}
   const assign=folders().assignments;
   [...library.selected.keys()].forEach(id=>{if(dest==='__unassigned__')delete assign[id];else assign[id]=dest});
   library.selected.clear();markDirty();render();message('Photos déplacées. Clique sur Publier pour enregistrer les dossiers.');return;
 }
 if(operation==='crop'){
   const image=library.items.find(m=>String(m.id)===id);if(image)openCrop(image.url);return;
 }
 if(operation==='delete'){
   const photo=library.items.find(m=>String(m.id)===id);if(!photo)return;
   if(!confirm(`Supprimer définitivement « ${photo.alt||photo.filename} » de Payload et Vercel Blob ?\n\nCette action est irréversible. Les photos utilisées sur le site sont protégées.`))return;
   try{
     const response=await fetch('/studio-api?id='+encodeURIComponent(id),{method:'DELETE',credentials:'same-origin'});
     const data=await response.json().catch(()=>({}));
     if(!response.ok)throw Error(data.error||'Suppression impossible');
     library.selected.delete(id);delete folders().assignments[id];delete photoFrames()[photo.url];
     media=media.filter(m=>String(m.id)!==id);markDirty();loadLibrary(library.page);message('Photo supprimée. Publie pour mettre à jour tes dossiers.');
   }catch(err){message(err.message||'Suppression impossible',true)}return;
 }
 if(operation==='rename'){
  if(library.savingName)return;
  library.renamingId=id;syncLibraryView();
  const input=document.querySelector('[data-library-name="'+CSS.escape(id)+'"]');if(input){input.focus();input.select()}
  return;
 }
 if(operation==='rename-cancel'){if(library.savingName)return;library.renamingId=null;syncLibraryView();return}
 if(operation==='rename-save'){
  const input=document.querySelector('[data-library-name="'+CSS.escape(id)+'"]');
  if(input)renameLibraryItem(id,input.value);
  return;
 }
 if(operation==='toggle'){
  const photo=library.items.find(m=>String(m.id)===id);if(!photo)return;
  if(library.selected.has(id))library.selected.delete(id);else library.selected.set(id,photo);
  syncLibraryView();return;
 }
 if(operation==='copy'){
  const photo=library.items.find(m=>String(m.id)===id);if(!photo)return;
  try{await navigator.clipboard.writeText(new URL(photo.url,location.origin).href);message('Lien de la photographie copié')}catch{window.prompt('Copie le lien :',new URL(photo.url,location.origin).href)}return;
 }
 if(operation==='reload'){loadLibrary(library.page);return}
 if(operation==='clear'){library.selected.clear();syncLibraryView();return}
 if(operation==='prev'||operation==='next'){const next=library.page+(operation==='next'?1:-1);if(next>=1&&next<=library.totalPages)loadLibrary(next);return}
 if(operation==='carousel'||operation==='gallery')createFromLibrary(operation==='carousel'?'carrouselPhotos':'grillePhotos');
}
function openCrop(url,{project=false}={}){
 cropUrl=validSrc(url);if(!cropUrl)return;
 const context=project&&projectDraft?projectDraft:null;
 const dlgHead=$('#cropModal .crop-header h2');dlgHead.textContent=context?'Cadrer la couverture du projet':'Cadrage et prévisualisation';
 const title=context?.title||'TON PROJET';const category=context?.category||'PHOTOGRAPHIE';
 for(const el of document.querySelectorAll('[data-crop-title]'))el.textContent=title;
 for(const el of document.querySelectorAll('[data-crop-category]'))el.textContent=category;
 const f=photoFrames()[cropUrl]||{x:50,y:50,zoom:1,fit:'cover'};
 const dlg=$('#cropModal');
 dlg.querySelector('#cropSource').src=cropUrl;
 for(const key of ['x','y','zoom','fit'])dlg.querySelector('#crop'+key.charAt(0).toUpperCase()+key.slice(1)).value=f[key];
 updateCropPreview();dlg.showModal();
}
function updateCropPreview(){
 const dlg=$('#cropModal');if(!cropUrl)return;
 const x=Number(dlg.querySelector('#cropX').value),y=Number(dlg.querySelector('#cropY').value),zoom=Number(dlg.querySelector('#cropZoom').value),fit=dlg.querySelector('#cropFit').value;
 dlg.querySelector('#cropValues').textContent=`Horizontal ${x}% · Vertical ${y}% · Zoom ×${zoom.toFixed(2)}`;
 dlg.querySelectorAll('.crop-frame img').forEach(img=>{img.src=cropUrl;img.style.objectPosition=`${x}% ${y}%`;img.style.objectFit=fit;img.style.transform=`scale(${zoom})`});
}
function saveCrop(){
 if(!cropUrl)return;
 const dlg=$('#cropModal');photoFrames()[cropUrl]={x:Number(dlg.querySelector('#cropX').value),y:Number(dlg.querySelector('#cropY').value),zoom:Number(dlg.querySelector('#cropZoom').value),fit:dlg.querySelector('#cropFit').value};
 markDirty();dlg.close();if(selection==='projects'&&projectDraft)render();message('Cadrage appliqué à l’aperçu. Clique sur « Publier les modifications » pour le rendre visible sur ton site.');
}
function renderPreview(){
 if(!state||selection==='media'||selection==='projects')return;
 let html='';
 if(selection==='pokedex'){
  const p=currentRoot();html=`<div class="preview-card"><span class="tag">ALBUM SECRET</span><h3>${e(p.heading||'LE POKÉDEX')}</h3><p>${e(p.intro||'Mes rencontres, mes photos, ma collection.')}</p><div class="pokedex-preview-grid">${(p.cards||[]).filter(c=>c.published!==false).slice(0,8).map(c=>`<div class="pokedex-preview-card rarity-${e(c.rarity)}">${c.cover?.url?`<img src="${e(validSrc(c.cover.url))}" alt="">`:'<span>◉</span>'}<small>${e(c.title||'Nouvelle rencontre')}</small></div>`).join('')}</div><small>${(p.cards||[]).length} carte(s) enregistrée(s)</small></div>`;
 } else if(selection==='histoire'){
  const p=currentRoot();
  html=`<div class="preview-card"><span class="tag">MON HISTOIRE · 3 CHAPITRES</span><h3>Emplacement et contenu</h3><p>Ces chapitres défilent horizontalement sur ordinateur et au doigt sur téléphone. Les textes conservent la mise en page existante.</p>${(p.storyCards||[]).map((ch,i)=>`<div class="preview-block"><small>CHAPITRE ${String(i+1).padStart(2,'0')} — ${e(ch.indexLabel||'SECTION '+(i+1))}</small>${ch.image?.url?`<img src="${e(validSrc(ch.image.url))}" alt="Photo du chapitre">`:''}<b>${e(ch.title||'Titre actuel conservé')}</b><p>${e(ch.body||'Texte actuel conservé')}</p>${ch.caption?`<small>Sur la photo : ${e(ch.caption)}</small>`:''}</div>`).join('')}</div>`;
 } else if(selection==='equipement'){
  const p=currentRoot(),items=p.equipmentItems||[];
  html=`<div class="preview-card"><span class="tag">INVENTAIRE · ${items.length} OBJET(S)</span><h3>Mon équipement</h3><p>Aperçu des cartes et de leurs visuels. Prévisualise le sac complet avec « Voir la page ».</p><div class="equip-preview-grid">${items.map(item=>`<div class="equip-preview-item"><small>${e(item.category||equipmentSlots[item.slot])}</small><span>${item.image?.url?`<img src="${e(validSrc(item.image.url))}" alt="">`:e(item.glyph||'◇')}</span><strong>${e(item.name)}</strong><small>${(item.specs||[]).length} SPEC</small></div>`).join('')}</div></div>`;
 } else if(selection==='links'){
  const nav=currentRoot();html=`<div class="preview-card"><span class="tag">MENU</span><h3>Liens publiés</h3>${(nav.links||[]).filter(x=>x.enabled).map(x=>`<div class="preview-block"><b>${e(x.label)}</b><small>${e(x.url)}</small></div>`).join('')}<div class="preview-block"><b>CTA : ${e(nav.ctaLabel)}</b><small>${e(nav.ctaUrl)}</small></div></div>`;
 } else {
  const p=currentRoot();const blocks=sectionList();
  html=`<div class="preview-card"><span class="tag">${p.published?'ACTIF':'PERSONNALISATION MASQUÉE'}</span><h3>${e(p.heading||pageNames[selection])}</h3><p>${e(p.intro||'Présentation existante conservée.')}</p>${blocks.map(b=>`<div class="preview-block"><b>${e(b.title||sectionNames[b.type]||'Section')}</b><small>${e(sectionNames[b.type])}</small>${b.image?.url?`<img src="${e(validSrc(b.image.url))}" alt="">`:''}${b.slides?.length?`<div class="preview-thumb-row">${b.slides.slice(0,4).map(s=>s.image?.url?`<img src="${e(validSrc(s.image.url))}" alt="">`:'').join('')}</div><small>${b.slides.length} photos</small>`:''}${b.photos?.length?`<small>${b.photos.length} photos</small>`:''}${b.buttons?.length?`<small>${b.buttons.length} boutons</small>`:''}</div>`).join('')}</div>`;
 }
 $('#previewBody').innerHTML=html;
}
function render(){
 if(!state)return;renderSidebar();
 const isLinks=selection==='links',isMedia=selection==='media',isProjects=selection==='projects';
 $('#editorTitle').textContent=isMedia?'Médiathèque':isProjects?'Projets Photo / Vidéo / Graphisme':isLinks?'Menu et liens du site':pageNames[selection];
 $('#crumb').textContent=isProjects?'PORTFOLIO / PROJETS':isMedia?'PHOTOGRAPHIES / BIBLIOTHÈQUE':isLinks?'NAVIGATION / LIENS':'PAGES DU SITE / '+pageNames[selection].toUpperCase();
 $('#editorSubtitle').textContent=isProjects?'Crée et modifie chaque réalisation par univers.':isMedia?'Importer, organiser et réutiliser tes photos sans quitter le Studio.':isLinks?'Tous les boutons et liens principaux depuis un seul endroit.':'Textes, sections et photographies : tout est modifiable ici.';
 $('#viewLive').href={accueil:'/index.html',portfolio:'/portfolio.html',services:'/tarifs.html',histoire:'/index.html#mon-histoire',equipement:'/tarifs.html#equipement',contact:'/contact.html',pokedex:'/pokedex.html',links:'/index.html'}[selection]||'/portfolio.html';
 if($('#devicePreviewDialog').open) syncDevicePreviewPage();
 $('#saveBtn').hidden=(isMedia||isProjects)&&!dirty;
 $('.main-layout').classList.toggle('library-layout',isMedia||isProjects);
 $('.preview-pane').hidden=isMedia||isProjects;
 $('#editor').innerHTML=isProjects?renderProjects():isMedia?renderLibrary():isLinks?renderNavigation():selection==='pokedex'?renderPokedex():renderPage();
 if(isMedia){loadLibrary(library.page);if(!dirty)setStatus('Photographies enregistrées automatiquement');return}
 if(isProjects){if(!dirty)setStatus('Projets enregistrés dans Payload');return}
 renderPreview();
}
function setNested(root,path,value){
 const bits=String(path).split('.');let node=root;
 for(let i=0;i<bits.length-1;i++) {const key=/^\d+$/.test(bits[i])?Number(bits[i]):bits[i];if(node[key]===undefined||node[key]===null)node[key]={};node=node[key]}
 const last=bits[bits.length-1];node[/^\d+$/.test(last)?Number(last):last]=value;
}
function getNested(root,path){return String(path).split('.').reduce((o,key)=>o?.[key],root)}
function move(arr,from,to){if(!Array.isArray(arr)||to<0||to>=arr.length)return false;const [item]=arr.splice(from,1);arr.splice(to,0,item);return true}
function mediaKey(m){return String(m?.id??m?.url??'')}
function openPicker(callback,{multiple=false}={}){
 picker={callback,multiple,selected:new Map()};pickerPage=1;
 $('#mediaModal').showModal();$('#mediaSearch').value='';
 $('#pickerModeInfo').textContent=multiple?'Clique sur plusieurs photos puis sur « Ajouter la sélection ». Tu peux changer de page sans perdre ta sélection.':'Choisis une photo pour la couverture. Clique dessus pour confirmer.';
 syncPickerSelection();showMedia(1);
}
function syncPickerSelection(){
 const multiple=picker?.multiple===true;
 const count=picker?.selected?.size||0;
 $('#pickerSelectionBar').hidden=!multiple;
 $('#pickerSelectionCount').textContent=`${count} photographie${count>1?'s':''} sélectionnée${count>1?'s':''}`;
 const confirmBtn=$('#pickerConfirm');confirmBtn.disabled=!count;
 confirmBtn.textContent=count?`Ajouter les ${count} photo${count>1?'s':''} sélectionnée${count>1?'s':''} →`:'Sélectionne des photos';
 $('#pickerClear').disabled=!count;
}
async function showMedia(page=1){
 const grid=$('#mediaGrid');grid.innerHTML='<p>Chargement des photographies…</p>';
 const request=++pickerRequest;
 try{
  const query=new URLSearchParams({view:'media',page:String(page),search:$('#mediaSearch').value.trim()});
  const response=await fetch(`/studio-api?${query}`,{cache:'no-store',credentials:'same-origin'});
  if(!response.ok)throw Error(`HTTP ${response.status}`);
  const result=await response.json();if(request!==pickerRequest)return;
  window._currentMedia=result.media||[];pickerPage=Number(result.page)||page;pickerPages=Math.max(1,Number(result.totalPages)||1);
  grid.innerHTML=window._currentMedia.length?window._currentMedia.map((m,i)=>{
   const checked=picker?.selected?.has(mediaKey(m));return `<button type="button" data-photo="${i}" class="${checked?'picker-selected':''}" aria-pressed="${checked?'true':'false'}"><span class="picker-image"><img loading="lazy" src="${e(validSrc(m.url))}" alt="${e(m.alt||m.filename)}"><span class="picker-check" aria-hidden="true">${checked?'✓':'+'}</span></span><small>${e(m.alt||m.filename)}</small></button>`;
  }).join(''):'<p>Aucune photographie trouvée.</p>';
  $('#mediaPager').innerHTML=`<span>Page ${pickerPage} / ${pickerPages}</span><div><button type="button" data-picker-page="${pickerPage-1}" ${pickerPage<=1?'disabled':''}>←</button><button type="button" data-picker-page="${pickerPage+1}" ${pickerPage>=pickerPages?'disabled':''}>→</button></div>`;
  syncPickerSelection();
 }catch(err){if(request===pickerRequest)grid.innerHTML=`<p class="danger-message">Impossible de charger la médiathèque : ${e(err.message)}</p>`}
}
function togglePickerPhoto(photo){
 if(!picker||!photo)return;
 if(!picker.multiple){const callback=picker.callback;closePicker();callback(photo);return;}
 const key=mediaKey(photo);
 if(picker.selected.has(key))picker.selected.delete(key);else picker.selected.set(key,photo);
 const shown=window._currentMedia||[];
 for(const button of $('#mediaGrid').querySelectorAll('[data-photo]')){
  const image=shown[Number(button.dataset.photo)],checked=picker.selected.has(mediaKey(image));
  button.classList.toggle('picker-selected',checked);button.setAttribute('aria-pressed',String(checked));button.querySelector('.picker-check').textContent=checked?'✓':'+';
 }
 syncPickerSelection();
}
function confirmPicker(){
 if(!picker||!picker.multiple||!picker.selected.size)return;
 const chosen=[...picker.selected.values()],callback=picker.callback;
 closePicker();callback(chosen);message(`${chosen.length} photographie(s) ajoutée(s) à l'éditeur. Enregistre ou publie pour les mettre en ligne.`);
}
function closePicker(){++pickerRequest;$('#mediaModal').close();picker=null;syncPickerSelection()}
function applyUploaded(photos,target){
 if(!photos.length||!state)return;
 if(target?.kind==='pokedex-gallery'){
   const card=state?.content?.pages?.pokedex?.cards?.[target.index];if(!card){message('Carte introuvable',true);return}
   if(!Array.isArray(card.gallery))card.gallery=[];
   photos.forEach(photo=>card.gallery.push({url:photo.url,alt:photo.alt}));markDirty();render();return;
 }
 if(target?.kind==='project-video-cover'&&projectDraft){const photo=photos[0];updateProjectVideo(Number(target.index),'cover',{url:photo.url,alt:photo.alt});render();return}
 if(target?.kind==='project-cover'&&projectDraft){const photo=photos[0];projectDraft.cover={id:photo.id,url:photo.url,alt:photo.alt};render();return}
 if(target?.kind==='project-gallery'&&projectDraft){photos.forEach(photo=>projectDraft.gallery.push({photo:{id:photo.id,url:photo.url,alt:photo.alt},legacyUrl:''}));render();return}
 const root=currentRoot();
 if(target?.kind==='gallery'){
   const section=sectionList()[target.index];
   if(!section||!Array.isArray(section[target.key])){message('La galerie a changé : choisissez à nouveau la section',true);return}
   photos.forEach(photo=>section[target.key].push({image:{url:photo.url,alt:photo.alt},caption:'',link:''}));
 }else if(target?.kind==='field'){
   setNested(root,target.path,{url:photos[0].url,alt:photos[0].alt});
   if(selection==='equipement'&&target.path.startsWith('equipmentItems.'))root.equipmentCustomized=true;
 }else if(picker){
   if(picker.multiple){photos.forEach(photo=>picker.selected.set(mediaKey(photo),photo));syncPickerSelection();message(`${photos.length} photo(s) importée(s) et présélectionnée(s). Clique sur Ajouter la sélection.`);return}
   const callback=picker.callback;closePicker();callback(photos[0]);return;
 }
 markDirty();render();
}
async function importPhotos(files){
 if(uploading||!files.length)return;
 const target=uploadTarget;uploadTarget=null;
 const validTypes=new Set(['image/jpeg','image/png','image/webp','image/avif','image/gif']);
 const photos=[];let failures=[];
 uploading=true;$('#uploadProgress').hidden=false;$('#directUploadInput').disabled=true;
 for(let i=0;i<files.length;i++){
  const file=files[i];const progress=`Importation ${i+1}/${files.length} : ${file.name}`;
  $('#uploadProgress').textContent=progress;
  const libraryProgress=$('#libraryUploadProgress');if(libraryProgress){libraryProgress.hidden=false;libraryProgress.textContent=progress;}
  if(!validTypes.has(file.type)){failures.push(`${file.name} : format non accepté`);continue}
  // Serverless functions on Vercel have request body limits; keep each upload below 4MB.
  if(file.size>3.5*1024*1024){failures.push(`${file.name} : fichier trop lourd (3,5 Mo maximum dans le Studio)`);continue}
  try{
   const data=new FormData();data.append('file',file,file.name);
   data.append('_payload',JSON.stringify({alt:file.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ')}));
   const result=await fetch('/api/media',{method:'POST',body:data,credentials:'same-origin'});
   const json=await result.json().catch(()=>({}));
   if(!result.ok)throw Error(json?.errors?.[0]?.message||json?.message||`HTTP ${result.status}`);
   const doc=json.doc||json;
   if(!doc.url)throw Error('URL de la photographie absente');
   const photo={id:doc.id,url:doc.url,alt:doc.alt||file.name,filename:doc.filename||file.name};
   media.unshift(photo);photos.push(photo);
  }catch(err){failures.push(`${file.name} : ${err.message||'échec'}`)}
 }
  if(photos.length && !target && !picker && selection==='media' && library.folder!=='all' && library.folder!=='__unassigned__'){
    const hadEdits = dirty;
    photos.forEach(photo=>{folders().assignments[String(photo.id)]=library.folder});markDirty();
    // Auto-save a clean Studio session, so imported photos appear in their folder immediately.
    // Avoid silently publishing unrelated changes if the user already has a draft.
    if(!hadEdits) await save();
  }
 uploading=false;$('#directUploadInput').disabled=false;$('#directUploadInput').value='';
  $('#directoryUploadInput').value='';
 $('#uploadProgress').hidden=true;
 const libraryProgress=$('#libraryUploadProgress');if(libraryProgress)libraryProgress.hidden=true;
 if($('#mediaModal').open)showMedia(pickerPage);
 if(photos.length&&(target||picker))applyUploaded(photos,target);
 if(selection==='media')loadLibrary(1);
 if(failures.length)message(`${photos.length} importée(s). ${failures.length} échec(s) : ${failures.slice(0,2).join(' / ')}`,true);
 else message(target?`${photos.length} photo(s) importée(s) et ajoutée(s) à ta page. Clique sur Publier.`:`${photos.length} photo(s) enregistrée(s) dans la médiathèque Payload et Vercel Blob.`);
}

async function refreshMedia(){if($('#mediaModal').open)await showMedia(pickerPage);if(selection==='media')await loadLibrary(library.page);message('Médiathèque actualisée')}
// V78: the owner can restore a downloaded Studio JSON without any Blob call.
function restorePanel(){
 const host=$('#editor');
 const panel=document.createElement('section');panel.className='form-panel';
 panel.innerHTML='<h2>Restaurer une sauvegarde du Studio</h2><p>Choisis le fichier JSON téléchargé depuis Vercel Blob. Il sera importé dans Neon uniquement si aucune configuration n’y existe. Tes photos et vidéos ne sont ni déplacées ni supprimées.</p>'+
  '<p><strong>Important :</strong> sauvegarde datée du 4 novembre 2026. Ne restaure pas ce fichier si tu disposes de contenus plus récents non sauvegardés.</p>'+
  '<label for="restoreStudioJson">Fichier de sauvegarde JSON</label> <input id="restoreStudioJson" type="file" accept=".json,application/json"> '+
  '<button type="button" class="primary-btn" id="restoreStudioBtn" disabled>Restaurer dans Neon</button>'+
  '<p id="restoreStudioResult" role="status"></p>';
 host.appendChild(panel);
 const input=panel.querySelector('#restoreStudioJson'), btn=panel.querySelector('#restoreStudioBtn'), result=panel.querySelector('#restoreStudioResult');
 input.addEventListener('change',()=>{btn.disabled=!input.files?.length});
 btn.addEventListener('click',async()=>{
  const file=input.files?.[0];if(!file)return;
  if(file.size>1_000_000){result.textContent='Le fichier dépasse 1 Mo.';return}
  if(!confirm('Restaurer cette sauvegarde dans Neon ? L’import sera refusé si Neon contient déjà des données.'))return;
  btn.disabled=true;result.textContent='Vérification et import dans Neon…';
  try{
   const contents=await file.text();const data=JSON.parse(contents);
   const response=await fetch('/studio-api?restoreBackup=1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'same-origin'});
   const payload=await response.json();if(!response.ok)throw Error(payload.error||'Erreur HTTP '+response.status);
   result.textContent='Sauvegarde restaurée. Actualisation du Studio…';window.location.reload();
  }catch(error){result.textContent='Restauration impossible : '+(error.message||String(error));btn.disabled=false}
 });
}
async function initialLoad(){try{
 const r=await fetch('/studio-api',{cache:'no-store',credentials:'same-origin'});
 const data=await r.json();
 if(!r.ok)throw Error(data.error||'HTTP '+r.status);
 if(data.recoveryMode||!data.content){
   state=null;media=data.media||[];projects=data.projects||[];dirty=false;
   $('#saveBtn').disabled=true;$('#saveBtn').hidden=true;
   setStatus('Récupération Blob en attente — lecture seule',true);
   $('#editorTitle').textContent='Récupération des contenus';
   $('#editorSubtitle').textContent='La version publiée dans Blob est provisoirement inaccessible. Aucune donnée ne sera remplacée.';
   $('#editor').innerHTML='<div class="danger-message">'+e(data.error||'Migration du Studio impossible.')+'</div>'+
     '<section class="form-panel"><h2>Inventaire des médias Payload (lecture seule)</h2><p>Les fichiers ci-dessous sont référencés dans la base Payload. Leur affichage peut rester bloqué tant que le quota Blob n’est pas rétabli. Ne supprime rien et ne publie pas de nouvelle configuration.</p>'+
     (data.mediaAvailable?'<p>'+media.length+' médias retrouvés parmi les 200 plus récents.</p>':'<p>La liste des médias Payload est momentanément indisponible.</p>')+
     '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px">'+media.map(m=>'<div style="min-width:0;overflow:hidden"><img loading="lazy" style="width:100%;height:110px;object-fit:cover" src="'+e(validSrc(m.url))+'" alt="'+e(m.alt||m.filename||'Photo')+'"><small style="display:block;overflow-wrap:anywhere">'+e(m.alt||m.filename||'Média')+'</small></div>').join('')+'</div></section>';
   restorePanel();
   return;
 }
 state={revision:data.content.revision,content:data.content};media=data.media||[];projects=data.projects||[];dirty=false;$('#saveBtn').disabled=false;
 setStatus(data.content.savedAt?'Enregistré — modifications en ligne':'Prêt à publier');render();loadProjectDocs();
 }catch(error){console.error(error);setStatus('Connexion impossible',true);$('#saveBtn').disabled=true;$('#editor').innerHTML='<div class="danger-message">'+e(error.message||'Chargement impossible')+'</div>';restorePanel();message('Chargement impossible',true)}}
async function save(){if(!state||loading)return;loading=true;$('#saveBtn').disabled=true;setStatus('Publication en cours…');try{const r=await fetch('/studio-api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:state.revision,content:state.content}),credentials:'same-origin'});const data=await r.json();if(!r.ok)throw Error(data.error||'Erreur '+r.status);state.revision=data.revision;state.content=data.content;dirty=false;$('#saveBtn').hidden=selection==='media'||selection==='projects';setStatus('Publié — actualise ton site');message('✓ Modifications publiées sur YRUZPHOTO')}catch(error){setStatus('Publication échouée',true);message(error.message||'Erreur pendant la publication',true)}finally{loading=false;$('#saveBtn').disabled=false}}
function onAction(btn){const command=btn.dataset.action,index=Number(btn.dataset.index),i=Number(btn.dataset.item),dir=Number(btn.dataset.dir);
 const root=currentRoot(),sections=sectionList();
 if(selection==='equipement' && command.startsWith('equipment-')){
  const list=root.equipmentItems||(root.equipmentItems=[]);
  if(command==='equipment-add'){
   if(list.length>=48){message('48 équipements maximum.',true);return}
   list.push({id:`gear-${Date.now()}-${Math.floor(Math.random()*10000)}`,slot:'camera',name:'Nouvel équipement',category:'CAMÉRA',glyph:'📷',description:'',specs:[],image:null});
  } else if(command==='equipment-move')move(list,index,index+dir);
  else if(command==='equipment-delete'){
   if(!confirm('Supprimer cet équipement de ton inventaire ?'))return;
   list.splice(index,1);
  } else if(command==='equipment-image-clear'){
   if(list[index])list[index].image=null;
  } else if(command==='equipment-reset'){
   if(!confirm('Restaurer les huit équipements de démonstration ? Tes modifications locales seront remplacées.'))return;
   list.splice(0,list.length,...clone(equipmentSeed));
   root.equipmentCustomized=false;
  } else return;
  if(command!=='equipment-reset')root.equipmentCustomized=true;
  markDirty();render();return;
 }
 if(selection==='pokedex' && command.startsWith('pokedex-')){
  const cards=root.cards||(root.cards=[]),card=cards[index];
  if(command==='pokedex-toggle'){const key=btn.dataset.cardKey;activePokedexCard=activePokedexCard===key?null:key;render();return}
  if(command==='pokedex-add'){const id=typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():`new-${Date.now()}`;cards.push({id,title:'Nouvelle rencontre',subtitle:'',category:'',event:'',date:'',description:'',rarity:'commun',cover:null,gallery:[],published:true});activePokedexCard=id;sortPokedexCards(root);markDirty();render();return}
  if(command==='pokedex-move'){if(move(cards,index,index+dir)){markDirty();render()}return}
  if(command==='pokedex-delete'){if(confirm('Supprimer cette carte du Pokédex ?')){cards.splice(index,1);markDirty();render()}return}
  if(!card)return;
  if(command==='pokedex-photo-add'){openPicker(photos=>{photos.forEach(photo=>{if(!card.gallery.some(p=>p.url===photo.url))card.gallery.push({url:photo.url,alt:photo.alt})});markDirty();render()},{multiple:true});return}
  if(command==='pokedex-photo-upload'){uploadTarget={kind:'pokedex-gallery',index};$('#directUploadInput').click();return}
  if(command==='pokedex-photo-remove'){card.gallery.splice(i,1);markDirty();render();return}
  if(command==='pokedex-photo-move'){if(move(card.gallery,i,i+dir)){markDirty();render()}return}
 }
 if(command==='featured-enable'){root.featuredCards[featuredUniverse]=[];markDirty();render();return}
 if(command==='featured-auto'){if(confirm('Revenir aux projets automatiques pour cet univers ?')){root.featuredCards[featuredUniverse]=null;markDirty();render()}return}
 if(command==='featured-add'){root.featuredCards[featuredUniverse].push({title:'Nouvelle carte',category:featuredUniverse.toUpperCase(),cover:null,link:'portfolio.html?type='+featuredUniverse,enabled:true});markDirty();render();return}
 if(command==='featured-project'){
  const options=projects.filter(p=>kindOf(p)===featuredUniverse);const choice=$('#featuredProjectSelect')?.value||'';
  const p=options.find(p=>p.slug===choice);if(!p){if(choice)message('Projet introuvable',true);return}
  const d=projectDocs.find(x=>x.slug===p.slug);
  root.featuredCards[featuredUniverse].push({title:p.title,category:p.category||featuredUniverse.toUpperCase(),cover:d?.cover?.url?{url:d.cover.url,alt:p.title}:d?.legacyCover?{url:d.legacyCover,alt:p.title}:null,link:`projet.html?id=${encodeURIComponent(p.slug)}`,enabled:true});markDirty();render();return;
 }
 if(command==='featured-delete'){root.featuredCards[featuredUniverse].splice(index,1);markDirty();render();return}
 if(command==='featured-move'){if(move(root.featuredCards[featuredUniverse],index,index+dir)){markDirty();render()}return}
 if(command==='crop-image'){openCrop(btn.dataset.url);return}
 if(command==='project-video-add'&&projectDraft){
  const items=projectVideoItems(projectDraft.video);
  if(items.length>=12){message('12 vidéos maximum par projet.',true);return}
  items.push({url:'',title:'',cover:null});projectDraft.video=encodeProjectVideos(items);render();return;
 }
 if(command==='project-video-remove'&&projectDraft){
  const items=projectVideoItems(projectDraft.video);items.splice(index,1);
  projectDraft.video=encodeProjectVideos(items);render();return;
 }
 if(command==='project-video-move'&&projectDraft){
  const items=projectVideoItems(projectDraft.video);
  if(move(items,index,index+dir)){projectDraft.video=encodeProjectVideos(items);render()}return;
 }
 if(command==='project-video-cover-choose'&&projectDraft){
  const at=index;
  openPicker(photo=>{updateProjectVideo(at,'cover',{url:photo.url,alt:photo.alt});render()});return;
 }
 if(command==='project-video-cover-upload'&&projectDraft){uploadTarget={kind:'project-video-cover',index};$('#directUploadInput').click();return}
 if(command==='project-video-cover-clear'&&projectDraft){updateProjectVideo(index,'cover',null);render();return}
 if(command==='project-new'){projectDraft=newProject();render();return}
 if(command==='project-cover-choose'){openPicker(photo=>{projectDraft.cover={id:photo.id,url:photo.url,alt:photo.alt};render();openCrop(photo.url,{project:true})});return}
 if(command==='project-cover-upload'){uploadTarget={kind:'project-cover'};$('#directUploadInput').click();return}
 if(command==='project-cover-crop'){openCrop(projectDraft.cover?.url||projectDraft.legacyCover,{project:true});return}
 if(command==='project-gallery-choose'){openPicker(photos=>{for(const photo of photos){if(!projectDraft.gallery.some(x=>x.photo?.url===photo.url))projectDraft.gallery.push({photo:{id:photo.id,url:photo.url,alt:photo.alt},legacyUrl:''})}render()},{multiple:true});return}
 if(command==='project-gallery-upload'){uploadTarget={kind:'project-gallery'};$('#directUploadInput').click();return}
 if(command==='project-gallery-move'){move(projectDraft.gallery,index,index+dir);render();return}
 if(command==='project-gallery-remove'){projectDraft.gallery.splice(index,1);render();return}
 if(command==='project-save'){saveProject();return}
 if(command==='add-section'){const type=$('#newBlockType').value;sections.push(clone(blockDefault(type)));markDirty();render();return}
 if(command==='move-section'){if(move(sections,index,index+dir)){markDirty();render()}return}
 if(command==='remove-section'){if(confirm('Supprimer cette section de votre page ?')){sections.splice(index,1);markDirty();render()}return}
 if(command==='choose-image'||command==='swap-image'){const path=btn.dataset.path;openPicker(photo=>{setNested(root,path,{url:photo.url,alt:photo.alt});if(selection==='equipement'&&path.startsWith('equipmentItems.'))root.equipmentCustomized=true;markDirty();render()});return}
 if(command==='add-image'){const key=btn.dataset.key;openPicker(photos=>{photos.forEach(photo=>{if(!sections[index][key].some(x=>x.image?.url===photo.url))sections[index][key].push({image:{url:photo.url,alt:photo.alt},caption:'',link:''})});markDirty();render()},{multiple:true});return}
 if(command==='upload-field'){uploadTarget={kind:'field',path:btn.dataset.path};$('#directUploadInput').click();return}
 if(command==='upload-gallery'){uploadTarget={kind:'gallery',index,key:btn.dataset.key};$('#directUploadInput').click();return}
 if(command==='move-item'||command==='remove-item'){const list=sections[index][btn.dataset.key];if(command==='move-item')move(list,i,i+dir);else list.splice(i,1);markDirty();render();return}
 if(command==='add-button'){sections[index].buttons.push({label:'Nouveau bouton',url:'contact.html',style:'primary'});markDirty();render();return}
 if(command==='add-nav'){root.links.push({label:'NOUVEAU LIEN',url:'portfolio.html',enabled:true,newTab:false});markDirty();render();return}
 if(command==='remove-nav'){root.links.splice(index,1);markDirty();render();return}
 if(command==='move-nav'){if(move(root.links,index,index+dir)){markDirty();render()}return}
 if(command==='toggle-project'){const b=sections[index];const sl=btn.dataset.slug;const set=new Set(b.chosenSlugs||[]);btn.checked?set.add(sl):set.delete(sl);b.chosenSlugs=[...set];markDirty();return}
}
document.addEventListener('click',event=>{
 const mediaAction=event.target.closest('[data-library-action]');if(mediaAction){handleLibraryAction(mediaAction);return}
 if(event.target.closest('#libraryDropzone')){uploadTarget=null;$('#directUploadInput').click();return}
 const featuredTab=event.target.closest('[data-featured-universe]');if(featuredTab){featuredUniverse=featuredTab.dataset.featuredUniverse;render();return}
 const portfolioTab=event.target.closest('[data-portfolio-universe]');if(portfolioTab){portfolioUniverse=portfolioTab.dataset.portfolioUniverse;render();return}
 const projectTab=event.target.closest('[data-project-universe]');if(projectTab){projectUniverse=projectTab.dataset.projectUniverse;projectDraft=null;render();return}
 const shortcut=event.target.closest('[data-portfolio-edit]');if(shortcut){const p=projectDocs.find(x=>String(x.id)===shortcut.dataset.portfolioEdit);if(p){selection='projects';projectUniverse=kindOf(p);projectDraft=clone(p);render()}return}
 const shortcutNew=event.target.closest('[data-portfolio-new]');if(shortcutNew){selection='projects';projectUniverse=shortcutNew.dataset.portfolioNew;projectDraft=newProject();render();return}
 const projectItem=event.target.closest('[data-project-open]');if(projectItem){projectDraft=clone(projectDocs.find(p=>String(p.id)===projectItem.dataset.projectOpen));render();return}
 const nav=event.target.closest('[data-nav]');if(nav){selection=nav.dataset.nav;render();if(selection==='projects')loadProjectDocs();return}
 const actionBtn=event.target.closest('[data-action]');
 if(actionBtn?.dataset.action==='youtube-studio-play'){
  const id=actionBtn.dataset.ytId;
  if(!/^[a-zA-Z0-9_-]{11}$/.test(id||''))return;
  const frame=document.createElement('iframe');
  frame.src=`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
  frame.title='Prévisualisation de la vidéo';frame.className='v57-video-iframe';
  frame.allow='accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share';
  frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
  actionBtn.replaceWith(frame);return;
 }
 if(actionBtn){onAction(actionBtn);return}
});
$('#editor').addEventListener('input',event=>{
 if(event.target.id==='librarySearch'){
  library.search=event.target.value;clearTimeout(librarySearchTimer);
  librarySearchTimer=setTimeout(()=>loadLibrary(1),300);return;
 }
 const videoInput=event.target.closest('[data-project-video-index]');
 if(videoInput&&projectDraft){
  const index=Number(videoInput.dataset.projectVideoIndex),key=videoInput.dataset.projectVideoKey||'url';
  if(key==='title'||key==='url')updateProjectVideo(index,key,videoInput.value);
  if(key==='url'&&event.type==='change'){
   const item=projectVideoItems(projectDraft.video)[index],preview=$(`[data-video-preview-index="${index}"]`);
   if(preview&&item)preview.innerHTML=youtubeStudioPreview({cover:item.cover,legacyCover:'',video:item.url});
  }
  return;
 }
 const projectInput=event.target.closest('[data-project-field]');if(projectInput&&projectDraft){projectDraft[projectInput.dataset.projectField]=projectInput.type==='checkbox'?projectInput.checked:projectInput.value;if(projectInput.dataset.projectField==='video')updateYoutubeStudioPreview();return}
 if(selection==='equipement'&&event.target.matches('[data-equipment-specs]')){const i=Number(event.target.dataset.equipmentSpecs);const item=currentRoot().equipmentItems?.[i];if(item){item.specs=event.target.value.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,20);currentRoot().equipmentCustomized=true;markDirty()}return}
 const input=event.target.closest('[data-field]');if(!input)return;const value=input.type==='checkbox'?input.checked:input.value;setNested(currentRoot(),input.dataset.field,value);if(selection==='equipement'&&input.dataset.field.startsWith('equipmentItems.'))currentRoot().equipmentCustomized=true;markDirty()});
$('#editor').addEventListener('change',event=>{
 if(event.target.id==='libraryDestination'){libraryDestination=event.target.value;return}
 if(event.target.id==='libraryUniverse'){libraryUniverse=event.target.value;return}
 const videoInput=event.target.closest('[data-project-video-index]');
 if(videoInput&&projectDraft){
  const index=Number(videoInput.dataset.projectVideoIndex),key=videoInput.dataset.projectVideoKey||'url';
  if(key==='title'||key==='url')updateProjectVideo(index,key,videoInput.value);
  if(key==='url'&&event.type==='change'){
   const item=projectVideoItems(projectDraft.video)[index],preview=$(`[data-video-preview-index="${index}"]`);
   if(preview&&item)preview.innerHTML=youtubeStudioPreview({cover:item.cover,legacyCover:'',video:item.url});
  }
  return;
 }
 const projectInput=event.target.closest('[data-project-field]');if(projectInput&&projectDraft){projectDraft[projectInput.dataset.projectField]=projectInput.type==='checkbox'?projectInput.checked:projectInput.value;if(projectInput.dataset.projectField==='video')updateYoutubeStudioPreview();return}
 const input=event.target.closest('[data-field]');if(!input)return;const value=input.type==='checkbox'?input.checked:input.value;setNested(currentRoot(),input.dataset.field,value);if(selection==='equipement'&&input.dataset.field.startsWith('equipmentItems.'))currentRoot().equipmentCustomized=true;if(selection==='pokedex'&&(input.dataset.field==='sortMode'||/^cards\.\d+\.rarity$/.test(input.dataset.field)))sortPokedexCards(currentRoot());markDirty();if(input.dataset.field.endsWith('selection')||input.dataset.field.endsWith('.rarity')||input.dataset.field==='sortMode')render()});
$('#saveBtn').addEventListener('click',save);
$('#closeMedia').addEventListener('click',closePicker);
$('#mediaModal').addEventListener('click',event=>{
 if(event.target===$('#mediaModal')){closePicker();return}
 const pageBtn=event.target.closest('[data-picker-page]');if(pageBtn){showMedia(Number(pageBtn.dataset.pickerPage));return}
 const btn=event.target.closest('[data-photo]');if(btn){const photo=window._currentMedia[Number(btn.dataset.photo)];if(photo&&picker)togglePickerPhoto(photo)}});
$('#mediaSearch').addEventListener('input',()=>{clearTimeout(pickerSearchTimer);pickerSearchTimer=setTimeout(()=>showMedia(1),300)});
$('#pickerConfirm').addEventListener('click',confirmPicker);
$('#pickerClear').addEventListener('click',()=>{if(!picker)return;picker.selected.clear();syncPickerSelection();showMedia(pickerPage)});
$('#refreshMedia').addEventListener('click',refreshMedia);
$('#studioUploadBtn').addEventListener('click',()=>{uploadTarget=null;$('#directUploadInput').click()});
$('#directUploadInput').addEventListener('change',event=>{const files=Array.from(event.target.files||[]);importPhotos(files)});
$('#directoryUploadInput').addEventListener('change',event=>importPhotos(Array.from(event.target.files||[])));
$('#cropModal').querySelectorAll('input,select').forEach(el=>el.addEventListener('input',updateCropPreview));
for(const frame of $('#cropModal').querySelectorAll('.crop-frame')){
 let start=null;
 frame.addEventListener('pointerdown',ev=>{if(ev.button!==0||!cropUrl)return;start={px:ev.clientX,py:ev.clientY,x:Number($('#cropX').value),y:Number($('#cropY').value)};frame.setPointerCapture(ev.pointerId);frame.classList.add('dragging');ev.preventDefault()});
 frame.addEventListener('pointermove',ev=>{if(!start)return;const box=frame.getBoundingClientRect();$('#cropX').value=Math.round(Math.max(0,Math.min(100,start.x-(ev.clientX-start.px)/box.width*100)));$('#cropY').value=Math.round(Math.max(0,Math.min(100,start.y-(ev.clientY-start.py)/box.height*100)));updateCropPreview()});
 const end=()=>{start=null;frame.classList.remove('dragging')};frame.addEventListener('pointerup',end);frame.addEventListener('pointercancel',end);
}
$('#cropSave').addEventListener('click',saveCrop);
$('#cropCancel').addEventListener('click',()=>$('#cropModal').close());
$('#editor').addEventListener('keydown',event=>{if(event.target.matches('[data-library-name]')&&event.key==='Enter'){event.preventDefault();const id=event.target.dataset.libraryName;renameLibraryItem(id,event.target.value);return}if(event.target.matches('[data-library-name]')&&event.key==='Escape'){library.renamingId=null;syncLibraryView();return}if(event.target.id==='libraryDropzone'&&(event.key==='Enter'||event.key===' ')){event.preventDefault();uploadTarget=null;$('#directUploadInput').click()}});
$('#editor').addEventListener('dragstart',event=>{
  const photo=event.target.closest('[data-library-drag]');
  if(photo){libraryDragId=photo.dataset.libraryDrag;libraryDragIds=library.selected.has(libraryDragId)?[...library.selected.keys()]:[libraryDragId];event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain','library:'+libraryDragId);return}
});
$('#editor').addEventListener('dragend',()=>{libraryDragId=null;libraryDragIds=[]});
$('#editor').addEventListener('dragover',event=>{
 const zone=event.target.closest('#libraryDropzone'),folder=event.target.closest('[data-library-action="folder"]');
 if(zone||folder&&(libraryDragId||event.dataTransfer.types.includes('Files'))){event.preventDefault();event.dataTransfer.dropEffect='move';if(zone)zone.classList.add('dragging')}
});
$('#editor').addEventListener('dragleave',event=>{const zone=event.target.closest('#libraryDropzone');if(zone)zone.classList.remove('dragging')});
$('#editor').addEventListener('drop',event=>{
 const folder=event.target.closest('[data-library-action="folder"]');
 if(folder && !libraryDragId && event.dataTransfer.files.length){event.preventDefault();const dest=folder.dataset.folder;if(dest!=='all'){library.folder=dest}uploadTarget=null;importPhotos([...event.dataTransfer.files]);return}
 if(folder&&libraryDragId){event.preventDefault();const dest=folder.dataset.folder;if(dest==='all')return;const f=folders();if(dest==='__unassigned__')libraryDragIds.forEach(id=>delete f.assignments[id]);else libraryDragIds.forEach(id=>f.assignments[id]=dest);const count=libraryDragIds.length;libraryDragId=null;libraryDragIds=[];markDirty();render();message(`${count} photo(s) déplacée(s). Clique sur Publier.`);return}
 const zone=event.target.closest('#libraryDropzone');if(!zone)return;
 event.preventDefault();zone.classList.remove('dragging');uploadTarget=null;
 const files=[...event.dataTransfer.files];if(files.length)importPhotos(files);
});

// V56 — fluid sortable albums. Grab the visible handle, scroll while holding,
// and release on the intended position. Works with mouse, pen and touch.
// Only the affected gallery array is reordered; cover images and media files are untouched.
let galleryGesture=null;
function sortableContext(row){
  if(!row)return null;
  const kind=row.dataset.sortKind,section=Number(row.dataset.section),from=Number(row.dataset.item);
  let items=null,publish=true;
  if(kind==='project-gallery'&&projectDraft){items=projectDraft.gallery;publish=false}
  else if(kind==='section-image'){
    const part=sectionList()[section];
    if(part&&(part.type==='carrouselPhotos'||part.type==='grillePhotos'))items=part[part.type==='carrouselPhotos'?'slides':'photos'];
  }else if(kind==='pokedex-gallery')items=currentRoot()?.cards?.[section]?.gallery;
  return Array.isArray(items)&&Number.isInteger(from)&&from>=0&&from<items.length?{items,kind,section,from,publish}:null;
}
function getGalleryScroller(element){
  for(let el=element.parentElement;el&&el!==document.body;el=el.parentElement){
    const st=getComputedStyle(el);
    if(/(auto|scroll)/.test(st.overflowY)&&el.scrollHeight>el.clientHeight+10)return el;
  }
  return window;
}
function galleryFindPosition(drag,x,y){
  const siblings=[...drag.list.children].filter(el=>el!==drag.place&&el.matches('[data-sort-kind]'));
  if(!siblings.length){drag.list.append(drag.place);return}
  // First honor the actual card underneath the pointer (grid and list layouts).
  const hit=document.elementFromPoint(x,y)?.closest('[data-sort-kind]');
  let target=hit&&hit.parentElement===drag.list?hit:null;
  if(!target){
    target=siblings.reduce((best,el)=>{
      const b=el.getBoundingClientRect(),cx=Math.max(b.left,Math.min(x,b.right)),cy=Math.max(b.top,Math.min(y,b.bottom));
      const dist=(cx-x)**2+(cy-y)**2;
      return dist<best.distance?{el,distance:dist}:best;
    },{el:null,distance:Infinity}).el;
  }
  if(!target)return;
  const box=target.getBoundingClientRect();
  const isGrid=getComputedStyle(drag.list).gridTemplateColumns.split(' ').filter(Boolean).length>1;
  const after=isGrid? x>box.left+box.width/2 : y>box.top+box.height/2;
  const next=after?target.nextSibling:target;
  if(next!==drag.place)drag.list.insertBefore(drag.place,next);
}
function galleryAutoScroll(drag){
  const parent=drag.scroller,edge=95;
  let top,bottom,scroll;
  if(parent===window){top=0;bottom=window.innerHeight;scroll=dy=>window.scrollBy(0,dy)}
  else{const rect=parent.getBoundingClientRect();top=rect.top;bottom=rect.bottom;scroll=dy=>{parent.scrollTop+=dy}}
  let speed=0;
  if(drag.y<top+edge)speed=-Math.min(23,Math.max(0,(top+edge-drag.y)/edge)*23);
  else if(drag.y>bottom-edge)speed=Math.min(23,Math.max(0,(drag.y-(bottom-edge))/edge)*23);
  if(speed){scroll(speed);galleryFindPosition(drag,drag.x,drag.y)}
  drag.raf=requestAnimationFrame(()=>galleryAutoScroll(drag));
}
function galleryRestore(drag){
  if(!drag)return;
  if(drag.raf)cancelAnimationFrame(drag.raf);
  if(drag.ghost)drag.ghost.remove();
  if(drag.place?.parentNode){drag.place.before(drag.row);drag.place.remove()}
  drag.row.style.display='';
  document.body.classList.remove('v56-is-sorting');
  drag.handle.classList.remove('v56-holding');
}
function galleryFinish(commit){
  const drag=galleryGesture;if(!drag)return;
  galleryGesture=null;
  window.removeEventListener('pointermove',galleryPointerMove);
  window.removeEventListener('pointerup',galleryPointerEnd);
  window.removeEventListener('pointercancel',galleryPointerCancel);
  if(!drag.active){galleryRestore(drag);return}
  const newIndex=[...drag.list.children].filter(n=>n===drag.place||n.matches('[data-sort-kind]')).indexOf(drag.place);
  galleryRestore(drag);
  if(commit&&newIndex>=0&&newIndex!==drag.context.from&&move(drag.context.items,drag.context.from,newIndex)){
    if(drag.context.publish)markDirty();
    render();
    message(drag.context.publish?'Nouvel ordre prêt · Clique sur Publier':'Nouvel ordre prêt · Clique sur Enregistrer le projet');
  }
}
function galleryPointerMove(event){
  const drag=galleryGesture;if(!drag||event.pointerId!==drag.pointerId)return;
  drag.x=event.clientX;drag.y=event.clientY;
  if(!drag.active){
    if(Math.hypot(drag.x-drag.startX,drag.y-drag.startY)<6)return;
    drag.active=true;
    const box=drag.row.getBoundingClientRect();
    drag.offsetX=drag.startX-box.left;drag.offsetY=drag.startY-box.top;
    const place=document.createElement('div');place.className='v56-drop-placeholder';place.style.height=`${Math.ceil(box.height)}px`;
    drag.row.before(place);drag.place=place;
    const ghost=drag.row.cloneNode(true);
    ghost.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
    ghost.querySelectorAll('button,input,select,textarea').forEach(el=>el.disabled=true);
    ghost.classList.add('v56-drag-ghost');ghost.style.width=`${box.width}px`;
    document.body.append(ghost);drag.ghost=ghost;
    drag.row.style.display='none';
    drag.handle.classList.add('v56-holding');
    document.body.classList.add('v56-is-sorting');
    galleryAutoScroll(drag);
  }
  drag.ghost.style.left=`${drag.x-drag.offsetX}px`;
  drag.ghost.style.top=`${drag.y-drag.offsetY}px`;
  galleryFindPosition(drag,drag.x,drag.y);
  event.preventDefault();
}
function galleryPointerEnd(event){if(galleryGesture?.pointerId===event.pointerId)galleryFinish(true)}
function galleryPointerCancel(event){if(galleryGesture?.pointerId===event.pointerId)galleryFinish(false)}
$('#editor').addEventListener('pointerdown',event=>{
  const handle=event.target.closest('.v56-drag-handle');
  if(!handle||galleryGesture||!event.isPrimary||event.button!==0)return;
  const row=handle.closest('[data-sort-kind]'),context=sortableContext(row);
  if(!context)return;
  galleryGesture={handle,row,list:row.parentElement,context,pointerId:event.pointerId,
    startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,
    active:false,place:null,ghost:null,raf:0,scroller:getGalleryScroller(row)};
  window.addEventListener('pointermove',galleryPointerMove,{passive:false});
  window.addEventListener('pointerup',galleryPointerEnd);
  window.addEventListener('pointercancel',galleryPointerCancel);
  event.preventDefault();
});
// Arrow keys remain available on the grab handle for keyboard-only users.
$('#editor').addEventListener('keydown',event=>{
  const handle=event.target.closest('.v56-drag-handle');
  if(!handle||!['ArrowUp','ArrowDown'].includes(event.key))return;
  const context=sortableContext(handle.closest('[data-sort-kind]'));
  if(!context)return;
  const dest=context.from+(event.key==='ArrowUp'?-1:1);
  event.preventDefault();
  if(move(context.items,context.from,dest)){
    if(context.publish)markDirty();
    render();
    const rows=[...$('#editor').querySelectorAll(`[data-sort-kind="${context.kind}"]`)].filter(el=>context.kind!=='section-image'&&context.kind!=='pokedex-gallery'||Number(el.dataset.section)===context.section);
    rows[dest]?.querySelector('.v56-drag-handle')?.focus();
    message(context.publish?'Ordre modifié · Clique sur Publier':'Ordre modifié · Enregistre le projet');
  }
});


// V69: apercu responsive du site publie depuis Studio.
// L'iframe conserve un viewport reel pour declencher les media queries du site.
const previewSizes={desktop:{width:1280,height:800},mobile:{width:390,height:844}};
let previewDevice='desktop';
const previewDialog=$('#devicePreviewDialog');
const previewArea=$('#devicePreviewArea');
const previewFrame=$('#devicePreviewFrame');
const previewIframe=$('#devicePreviewIframe');
function syncDevicePreviewPage(){
 const link=$('#viewLive');
 const url=link?.getAttribute('href')||'/index.html';
 const newTab=$('#devicePreviewNewTab');
 newTab.href=url;
 $('#devicePreviewTitle').textContent='Aperçu · '+(pageNames[selection]||({projects:'Portfolio',links:'Menu du site',media:'Médiathèque'}[selection])||'Site');
 if(previewIframe.getAttribute('src')!==url)previewIframe.setAttribute('src',url);
}
function sizeDevicePreview(){
 if(!previewDialog.open)return;
 const size=previewSizes[previewDevice];
 // Espace interieur: l'iframe est plus grande que son cadre visible et est reduite visuellement.
 const bounds=previewArea.getBoundingClientRect();
 const availableWidth=Math.max(1,bounds.width-28);
 const availableHeight=Math.max(1,bounds.height-28);
 const scale=Math.min(1,availableWidth/size.width,availableHeight/size.height);
 previewFrame.style.width=`${Math.round(size.width*scale)}px`;
 previewFrame.style.height=`${Math.round(size.height*scale)}px`;
 previewIframe.style.width=`${size.width}px`;
 previewIframe.style.height=`${size.height}px`;
 previewIframe.style.transform=`scale(${scale})`;
 $('#devicePreviewDimensions').textContent=`${size.width} × ${size.height} px · ${Math.round(scale*100)} %`;
}
function changeDevicePreview(device){
 if(!previewSizes[device])return;
 previewDevice=device;
 previewArea.dataset.device=device;
 previewDialog.querySelectorAll('[data-preview-device]').forEach(button=>{
  const active=button.dataset.previewDevice===device;
  button.classList.toggle('is-active',active);
  button.setAttribute('aria-pressed',String(active));
 });
 sizeDevicePreview();
}
$('#openDevicePreview').addEventListener('click',()=>{
 syncDevicePreviewPage();
 previewDialog.showModal();
 changeDevicePreview(previewDevice);
 requestAnimationFrame(sizeDevicePreview);
});
$('#closeDevicePreview').addEventListener('click',()=>previewDialog.close());
previewDialog.querySelectorAll('[data-preview-device]').forEach(button=>button.addEventListener('click',()=>changeDevicePreview(button.dataset.previewDevice)));
previewDialog.addEventListener('click',event=>{if(event.target===previewDialog)previewDialog.close()});
window.addEventListener('resize',sizeDevicePreview);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(sizeDevicePreview).observe(previewArea);

initialLoad();
})();

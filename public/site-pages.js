(() => {
 const items=window.YRUZ_PROJECTS||[];
 const params=new URLSearchParams(location.search);
 const view=document.body.dataset.page;
 const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let projectEnglish={},projectPortuguese={},refreshProjectUI=()=>{};
 const localizedProject=p=>{
   const current=window.YRUZ_LANG?.current?.();
   const source=current==='en'?projectEnglish:current==='pt-BR'?projectPortuguese:null;
   if(!source)return p;
   const translation=source[String(p.slug)]||source[String(p.id)]||{};
   return {...p,title:translation.title?.trim()||p.title,category:translation.category?.trim()||p.category};
 };
 window.addEventListener('yruz:language-change',()=>{refreshProjectUI();window.YRUZ_LANG?.refresh?.()});
 fetch('/cms-content?page=portfolio',{cache:'no-store'}).then(res=>res.ok?res.json():null).then(data=>{
   if(data?.page){projectEnglish=data.page.projectEnglish||{};projectPortuguese=data.page.projectPortuguese||{};refreshProjectUI();window.YRUZ_LANG?.refresh?.()}
 }).catch(()=>{});
 const validMedia = u => {const s=String(u||'').trim();return /^(https?:\/\/|\/api\/media\/|\/assets\/|assets\/|medias\/)/i.test(s)&&!/[<>"'`]/.test(s)?s:''};
 const mediaImg=(url,alt,loading='lazy')=>`<img loading="${loading==='lazy'?'lazy':'eager'}" decoding="async"${loading==='eager'?' fetchpriority="high"':''} src="${escapeHtml(validMedia(url))}" alt="${escapeHtml(alt)}">`;

 // YouTube URLs are transformed into an ID; no third-party script loads until playback.
 const youtubeInfo = raw => {
  const value=String(raw||'').trim();
  if(!/^https:\/\//i.test(value))return null;
  try{
   const url=new URL(value),host=url.hostname.toLowerCase().replace(/^www\./,'');
   let id='',vertical=false;
   if(host==='youtu.be')id=url.pathname.split('/')[1]||'';
   else if(['youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com'].includes(host)){
    const segments=url.pathname.split('/').filter(Boolean);
    if(segments[0]==='watch')id=url.searchParams.get('v')||'';
    else if(['shorts','live','embed','v'].includes(segments[0])){id=segments[1]||'';vertical=segments[0]==='shorts'}
   }
   return /^[a-zA-Z0-9_-]{11}$/.test(id)?{id,vertical,thumb:`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}:null;
  }catch{return null}
 };

 const projectVideoEntries=p=>{
  const raw=String(p.video||'').trim();let items=[];
  if(raw.startsWith('{')){
    try{const parsed=JSON.parse(raw);if(parsed?.version===2&&Array.isArray(parsed.videos))items=parsed.videos}catch{}
  }else items=Array.isArray(p.videos)?p.videos:raw.split(/\r?\n/).map(url=>({url}));
  return items.slice(0,12).map(item=>typeof item==='string'?{url:validMedia(item),title:'',cover:''}:{
   url:validMedia(item?.url),title:String(item?.title||'').trim().slice(0,160),cover:validMedia(item?.cover?.url||item?.cover)
  }).filter(item=>item.url);
 };
 const projectVideoLinks=p=>projectVideoEntries(typeof p==='string'?{video:p}:p).map(item=>item.url);

 const isGraphic = p => p && p.mode !== 'video' && /graphis|design|cr[eé]ation graphique|identit[eé] visuelle|branding/i.test(String(p.category || ''));
 const matchesFilter = (p, filter) => filter === 'graphisme' ? isGraphic(p) : filter === 'photo' ? p.mode === 'photo' && !isGraphic(p) : p.mode === 'video';
 // Each thumbnail opens a COLLECTION, never an individual video or image.
 const stackIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="7" width="15" height="13" rx="2"/><path d="M3 16V5a2 2 0 0 1 2-2h12"/><path d="m12 11 4 2.5-4 2.5z"/></svg>';
 const galleryCount=p=>{const galleries=Array.isArray(p.gallery)?p.gallery.filter(x=>validMedia(typeof x==='string'?x:x?.url)):[];return galleries.length||Number(Boolean(validMedia(p.cover)))};
 const card=(original,i=0)=>{
  const p=localizedProject(original),isVideo=p.mode==='video',graphic=isGraphic(p);
  const count=isVideo?projectVideoEntries(p).length:galleryCount(p);
  const type=isVideo?'video':graphic?'graphisme':'photo';
  const family=isVideo?'PLAYLIST':graphic?'COLLECTION':'GALERIE';
  const amount=count?`· ${count} ${isVideo?(count>1?'VIDÉOS':'VIDÉO'):graphic?(count>1?'VISUELS':'VISUEL'):(count>1?'PHOTOS':'PHOTO')}`:'';
  const yt=isVideo?youtubeInfo(projectVideoLinks(p)[0]):null;
  const cover=validMedia(p.cover)||(yt?yt.thumb:'');
  const name=type==='video'?'la playlist vidéo':graphic?'la collection graphique':'la galerie photo';
  return `<a class="catalog-card catalog-collection-card catalog-collection-${type}" href="${yruzProjectUrl(p)}" aria-label="Ouvrir ${name} : ${escapeHtml(p.title)}"><span class="catalog-image">${cover?mediaImg(cover,p.title,i<2?'eager':'lazy'):'<span class="yruz-video-missing-cover">YRUZPHOTO</span>'}<span class="catalog-collection-chip" aria-hidden="true">${stackIcon}<span class="catalog-collection-name">${family}</span>${amount?`<span class="catalog-collection-count">${amount}</span>`:''}</span></span><span class="catalog-meta"><span class="catalog-kind">${escapeHtml(p.category||family)}</span><span class="catalog-title">${escapeHtml(p.title)}</span><span class="catalog-arrow" aria-hidden="true">↗</span></span></a>`;
 };
 if(view==='catalog'){
  const grid=document.getElementById('catalogGrid'),tabs=[...document.querySelectorAll('[data-filter]')];
  let filter=['photo','video','graphisme'].includes(params.get('type'))?params.get('type'):'photo';
  function render(){tabs.forEach(el=>{const selected=el.dataset.filter===filter;el.classList.toggle('active',selected);el.setAttribute('aria-pressed',String(selected))});const subset=items.filter(p=>matchesFilter(p,filter));grid.innerHTML=subset.length?subset.map(card).join(''):`<div class="catalog-empty-v42"><span>YRUZPHOTO / ${escapeHtml(filter.toUpperCase())}</span><h2>LES PROJETS ARRIVENT.</h2><p>De nouvelles créations seront visibles ici dès leur mise en ligne.</p></div>`;const url=new URL(location.href);url.searchParams.set('type',filter);history.replaceState(null,'',url)}
  tabs.forEach(el=>el.addEventListener('click',()=>{filter=el.dataset.filter;render()}));refreshProjectUI=render;render();
 }
 if(view==='project'){
  const p=items.find(x=>x.id===params.get('id'));const content=document.getElementById('projectContent');
  if(!p){content.innerHTML='<h1>PROJET INTROUVABLE</h1><p>Ce dossier n’existe pas dans le catalogue.</p><a class="btn outline" href="portfolio.html">RETOUR AU PORTFOLIO ↗</a>';return}
  document.title=p.title+' — YRUZPHOTO';
  const projectType=isGraphic(p)?'graphisme':p.mode;
  const related=items.filter(x=>matchesFilter(x,projectType)&&x.id!==p.id).slice(0,3);
  // V54: The media carousel is the first visual element of every project.
  // The cover remains on the portfolio thumbnail; it is not repeated above the carousel.
  const gallery=(Array.isArray(p.gallery)?p.gallery:[]).map(validMedia).filter(Boolean);
  const videos=projectVideoEntries(p);
  const hasVideo=videos.length>0;
  // A project with only a cover still gets a one-image viewer, not an empty page.
  if(!gallery.length && !hasVideo && validMedia(p.cover))gallery.push(validMedia(p.cover));
  const isEmpty=!gallery.length&&!hasVideo;
  const mansCarousel=gallery.length>0;
  const galleryCarouselMarkup=mansCarousel?`<div class="mans-carousel" aria-label="Carrousel du reportage"><div class="mans-carousel-view"><button type="button" class="mans-slide-button" data-gallery-index="0" aria-label="Agrandir la photographie affichée"><img class="mans-main-image" loading="eager" decoding="async" fetchpriority="high" src="${escapeHtml(gallery[0])}" alt="${escapeHtml(p.title)} — photo 1"><span class="mans-open">AGRANDIR ↗</span></button><button type="button" class="mans-arrow mans-arrow-prev" ${gallery.length===1?'hidden':''} aria-label="Photographie précédente">←</button><button type="button" class="mans-arrow mans-arrow-next" ${gallery.length===1?'hidden':''} aria-label="Photographie suivante">→</button></div><div class="mans-carousel-footer"><span class="mans-carousel-count">01 / ${String(gallery.length).padStart(2,'0')}</span><div class="mans-progress"><span></span></div><span class="mans-carousel-label">GLISSER OU CLIQUER</span></div><div class="mans-filmstrip" aria-label="Choisir une photographie">${gallery.map((url,i)=>`<button class="mans-thumb" type="button" data-slide-index="${i}" aria-label="Afficher la photo ${i+1}" aria-current="${i===0?'true':'false'}"><img src="${escapeHtml(url)}" alt="" loading="lazy"></button>`).join('')}</div></div>`:'';
  const galleryMarkup=gallery.length?`<div class="gallery-heading"><div><span class="eyebrow">${p.demoGallery?'PHOTOS DE DÉMONSTRATION':'GALERIE DU PROJET'}</span><h2>LES IMAGES</h2></div><span>${String(gallery.length).padStart(2,'0')} VISUELS · CLIQUEZ POUR AGRANDIR</span></div><div class="project-gallery">${gallery.map((url,i)=>`<button class="gallery-image" type="button" data-gallery-index="${i}" aria-label="Agrandir la photo ${i+1} sur ${gallery.length}">${mediaImg(url,`${p.title} — photo ${i+1}`)}<span class="gallery-zoom">↗</span></button>`).join('')}</div>`:'<div class="gallery-empty">Les médias de ce projet seront ajoutés prochainement.</div>';
  const videoEmbed=(video,position)=>{
    const src=validMedia(video.url);if(!src)return '';
    const label=video.title||p.title,customCover=validMedia(video.cover);
    const yt=youtubeInfo(src);
    if(yt){
      const cover=customCover||(position===0?validMedia(p.cover):'')||yt.thumb;
      return `<div class="yruz-youtube-player ${yt.vertical?'yruz-youtube-vertical':''}" data-youtube-player="${yt.id}"><button type="button" class="yruz-youtube-poster" data-youtube-play="${yt.id}" aria-label="Lire la vidéo ${escapeHtml(label)}"><img src="${escapeHtml(cover)}" alt="" loading="lazy"><span class="yruz-youtube-shade"></span><span class="yruz-youtube-play-icon" aria-hidden="true">▶</span><span class="yruz-youtube-caption"><small>YRUZPHOTO / VIDÉO</small><strong>${escapeHtml(label)}</strong></span></button><noscript><a href="${escapeHtml(src)}" target="_blank" rel="noopener noreferrer">Regarder sur YouTube</a></noscript></div>`;
    }
    // Preserve older Vimeo and self-hosted MP4 projects.
    try{
      const u=new URL(src,location.origin),host=u.hostname.toLowerCase().replace(/^www\./,'');
      if(host==='vimeo.com'||host==='player.vimeo.com'){
        const id=u.pathname.match(/\d{6,12}/)?.[0];
        if(id){
         if(customCover)return `<div class="yruz-vimeo-poster" data-vimeo-id="${id}"><button type="button" class="yruz-vimeo-play" data-vimeo-play="${id}" aria-label="Lire la vidéo ${escapeHtml(label)}"><img src="${escapeHtml(customCover)}" alt="Couverture de ${escapeHtml(label)}" loading="lazy"><span class="yruz-youtube-play-icon" aria-hidden="true">▶</span></button></div>`;
         return `<iframe class="project-video-embed" src="https://player.vimeo.com/video/${id}" title="Vidéo ${escapeHtml(label)}" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
        }
      }
      // Only actual video files are passed to HTML5 video, not arbitrary URLs.
      if(/\.(mp4|webm|ogg)(?:[?#]|$)/i.test(u.pathname))return `<video controls playsinline preload="none" poster="${escapeHtml(customCover||(position===0?validMedia(p.cover):''))}" src="${escapeHtml(src)}">Votre navigateur ne prend pas en charge cette vidéo.</video>`;
    }catch{}
    return '<div class="yruz-video-error">Lien vidéo non reconnu. Ajoute une URL YouTube valide depuis le Studio.</div>';
  };
  const videoMarkup=hasVideo?`<div class="gallery-heading"><div><span class="eyebrow">${'PLAYLIST'}</span><h2>${'LES VIDÉOS'}</h2></div><span>${String(videos.length).padStart(2,'0')} VIDÉO${videos.length>1?'S':''}</span></div><div class="yruz-video-collection ${videos.length>1?'is-multi':''}">${videos.map((video,i)=>`<article class="yruz-video-entry"><div class="yruz-video-entry-label">VIDÉO ${String(i+1).padStart(2,'0')} / ${String(videos.length).padStart(2,'0')}</div>${video.title?`<h3 class="yruz-video-entry-title">${escapeHtml(video.title)}</h3>`:''}${videoEmbed(video,i)}</article>`).join('')}</div>`:'';
  content.innerHTML=`<div class="project-overline">${isGraphic(p)?'GRAPHISME':p.mode==='photo'?'PHOTOGRAPHIE':'VIDÉO'} / ${escapeHtml(p.category)}</div><h1>${escapeHtml(p.title)}</h1><div class="project-actions"><a class="btn outline" href="portfolio.html?type=${projectType}">← TOUS LES PROJETS</a><span class="project-state">${p.demoGallery?'GALERIE DE DÉMONSTRATION — PHOTOS À REMPLACER':isEmpty?'DOSSIER PRÊT À RECEVOIR VOS FICHIERS':`${gallery.length} PHOTO${gallery.length>1?'S':''}${hasVideo?` · ${videos.length} VIDÉO${videos.length>1?'S':''}`:''}`}</span></div>${videoMarkup}${mansCarousel?galleryCarouselMarkup:(hasVideo?'':galleryMarkup)}<div class="project-next"><div><span class="eyebrow">POUR ALLER PLUS LOIN</span><h2>À DÉCOUVRIR AUSSI</h2></div><div class="catalog-grid">${related.map(p=>card(p,99)).join('')}</div></div>`;
  refreshProjectUI=()=>{
    const translated=localizedProject(p),heading=content.querySelector('h1'),overline=content.querySelector('.project-overline');
    if(heading)heading.textContent=translated.title;
    if(overline)overline.textContent=(window.YRUZ_LANG?.current?.()==='pt-BR'?(isGraphic(p)?'DESIGN GRÁFICO':p.mode==='photo'?'FOTOGRAFIA':'VÍDEO'):window.YRUZ_LANG?.current?.()==='en'?(isGraphic(p)?'DESIGN':p.mode==='photo'?'PHOTOGRAPHY':'VIDEO'):(isGraphic(p)?'GRAPHISME':p.mode==='photo'?'PHOTOGRAPHIE':'VIDÉO'))+' / '+translated.category;
    document.title=translated.title+' — YRUZPHOTO';
  };
  refreshProjectUI();
  content.querySelectorAll('[data-youtube-play]').forEach(button=>button.addEventListener('click',()=>{
   const id=button.dataset.youtubePlay;
   if(!/^[a-zA-Z0-9_-]{11}$/.test(id||''))return;
   const frame=document.createElement('iframe');
   frame.className='yruz-youtube-frame';
   frame.title='Lecture : '+(button.closest('.yruz-video-entry')?.querySelector('.yruz-video-entry-title')?.textContent||p.title);
   frame.src=`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
   frame.allow='accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share';
   frame.referrerPolicy='strict-origin-when-cross-origin';
   frame.allowFullscreen=true;
   button.replaceWith(frame);
  }));
  content.querySelectorAll('[data-vimeo-play]').forEach(button=>button.addEventListener('click',()=>{
   const id=button.dataset.vimeoPlay;if(!/^\d{6,12}$/.test(id||''))return;
   const iframe=document.createElement('iframe');iframe.className='project-video-embed';
   iframe.src=`https://player.vimeo.com/video/${id}?autoplay=1`;iframe.title=button.getAttribute('aria-label')||'Vimeo';
   iframe.allow='autoplay; fullscreen; picture-in-picture';iframe.allowFullscreen=true;
   button.parentElement.replaceWith(iframe);
  }));
  if(gallery.length){
   const overlay=document.createElement('div');overlay.className='yruz-lightbox';overlay.hidden=true;overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Visionneuse de photos');
   overlay.innerHTML='<button class="lb-close" type="button" aria-label="Fermer la visionneuse">✕</button><button class="lb-prev" type="button" aria-label="Photo précédente">←</button><figure><img alt=""><figcaption></figcaption></figure><button class="lb-next" type="button" aria-label="Photo suivante">→</button>';
   document.body.append(overlay);
   let index=0,lastFocus=null;
   const img=overlay.querySelector('img'),cap=overlay.querySelector('figcaption');
   const show=i=>{index=(i+gallery.length)%gallery.length;img.src=gallery[index];img.alt=`${p.title} — photo ${index+1}`;cap.textContent=`${String(index+1).padStart(2,'0')} / ${String(gallery.length).padStart(2,'0')}`};
   const open=i=>{lastFocus=document.activeElement;show(i);overlay.hidden=false;document.body.classList.add('lb-open');overlay.querySelector('.lb-close').focus()};
   const close=()=>{overlay.hidden=true;img.removeAttribute('src');document.body.classList.remove('lb-open');lastFocus?.focus()};
   if(mansCarousel){
    const carousel=content.querySelector('.mans-carousel');
    const main=carousel.querySelector('.mans-main-image');
    const mainBtn=carousel.querySelector('.mans-slide-button');
    const count=carousel.querySelector('.mans-carousel-count');
    const progress=carousel.querySelector('.mans-progress span');
    const thumbs=[...carousel.querySelectorAll('.mans-thumb')];
    let slide=0, startX=null;
    function selectSlide(i){
      slide=(i+gallery.length)%gallery.length;
      main.classList.add('is-changing');
      main.src=gallery[slide];
      main.alt=`${p.title} — photo ${slide+1}`;
      mainBtn.dataset.galleryIndex=String(slide);
      count.textContent=`${String(slide+1).padStart(2,'0')} / ${String(gallery.length).padStart(2,'0')}`;
      progress.style.width=`${((slide+1)/gallery.length)*100}%`;
      thumbs.forEach((thumb,j)=>thumb.setAttribute('aria-current',j===slide?'true':'false'));
      thumbs[slide].scrollIntoView({block:'nearest',inline:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      requestAnimationFrame(()=>requestAnimationFrame(()=>main.classList.remove('is-changing')));
    }
    carousel.querySelector('.mans-arrow-prev')?.addEventListener('click',()=>selectSlide(slide-1));
    carousel.querySelector('.mans-arrow-next')?.addEventListener('click',()=>selectSlide(slide+1));
    thumbs.forEach((thumb,i)=>thumb.addEventListener('click',()=>selectSlide(i)));
    const viewport=carousel.querySelector('.mans-carousel-view');
    viewport.addEventListener('pointerdown',e=>{startX=e.clientX});
    viewport.addEventListener('pointerup',e=>{if(startX===null)return;const delta=e.clientX-startX;startX=null;if(Math.abs(delta)>45){selectSlide(slide+(delta<0?1:-1));viewport.dataset.wasSwiped='1';setTimeout(()=>delete viewport.dataset.wasSwiped,250)}});
    viewport.addEventListener('pointercancel',()=>startX=null);
    viewport.addEventListener('click',e=>{if(viewport.dataset.wasSwiped){e.preventDefault();e.stopPropagation()}},true);
    carousel.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();selectSlide(slide+(e.key==='ArrowRight'?1:-1))}});
    progress.style.width=`${100/gallery.length}%`;
   }
   content.querySelectorAll('[data-gallery-index]').forEach(b=>b.addEventListener('click',()=>open(Number(b.dataset.galleryIndex))));
   overlay.querySelector('.lb-close').addEventListener('click',close);
   overlay.querySelector('.lb-prev').addEventListener('click',()=>show(index-1));
   overlay.querySelector('.lb-next').addEventListener('click',()=>show(index+1));
   overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
   document.addEventListener('keydown',e=>{if(overlay.hidden)return;if(e.key==='Escape')close();else if(e.key==='ArrowLeft')show(index-1);else if(e.key==='ArrowRight')show(index+1);else if(e.key==='Tab'){const buttons=[...overlay.querySelectorAll('button')];if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons[buttons.length-1].focus()}else if(!e.shiftKey&&document.activeElement===buttons[buttons.length-1]){e.preventDefault();buttons[0].focus()}}});
  }
 }
 const toggle=document.querySelector('.mobile-toggle');if(toggle){toggle.addEventListener('click',()=>{const nav=document.getElementById('nav');const opened=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(opened))})}
})();

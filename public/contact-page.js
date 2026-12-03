(()=>{
  const form=document.getElementById('contactForm');
  if(!form)return;
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const data=new FormData(form);
    // Any combination of Photo, Video and Design is allowed; none is also valid.
    const selected=data.getAll('services').map(value=>String(value)).filter(value=>['Photo','Vidéo','Design'].includes(value));
    const services=selected.length?selected.join(', '):'À définir ensemble';
    const name=String(data.get('nom')||'').trim();
    const email=String(data.get('email')||'').trim();
    const message=String(data.get('message')||'').trim();
    const subject='Demande de projet — YRUZPHOTO';
    const body=`Bonjour,\n\nJe m'appelle ${name}.\nMon adresse e-mail : ${email}\n\nDomaines souhaités : ${services}\n\n${message}\n\nCordialement,\n${name}`;
    const recipient=window.YRUZ_SITE_CONFIG?.contact_email||'ruzyvan@gmail.com';
    window.location.href=`mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
})();

/* YRUZPHOTO V90: simple accessible Services tabs with deep links. */
(() => {
  const page = document.querySelector('.services-combined-page');
  if (!page) return;
  const buttons = Array.from(document.querySelectorAll('[data-service-tab]'));
  const panes = Array.from(document.querySelectorAll('[data-services-panel]'));
  if (!buttons.length || !panes.length) return;
  const heading = document.querySelector('.services-heading h1');
  const intro = document.querySelector('.services-heading p');
  const serviceIntro = intro?.textContent || '';
  const equipmentIntro = 'Découvre mon matériel, sélectionne un équipement et prépare ton sac avant de partir en tournage.';
  function activate(key, scroll = false) {
    const selected = key === 'equipment' ? 'equipment' : 'services';
    buttons.forEach(button => {
      const active = button.dataset.serviceTab === selected;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    panes.forEach(pane => { pane.hidden = pane.dataset.servicesPanel !== selected; });
    if (heading) heading.textContent = selected === 'equipment' ? 'MON MATÉRIEL' : 'MES SERVICES';
    if (intro) intro.textContent = selected === 'equipment' ? equipmentIntro : serviceIntro;
    window.YRUZ_LANG?.refresh?.();
    if (scroll) document.querySelector('.services-hero')?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start'});
  }
  const fromHash = () => /^#(?:equipement|materiel|mon-materiel)$/i.test(location.hash) ? 'equipment' : 'services';
  buttons.forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.serviceTab;
    activate(key, true);
    history.replaceState(null, '', key === 'equipment' ? '#equipement' : '#services-list');
  }));
  window.addEventListener('hashchange', () => activate(fromHash()));
  activate(fromHash());
})();

/* YRUZPHOTO V89 — navigation des slides Services sur telephone.
 * Les cartes originales restent en place afin de preserver les mises a jour Studio.
 * Sur ordinateur, la presentation grille n'est pas modifiee.
 */
(() => {
  'use strict';
  const mobile = window.matchMedia('(max-width: 767px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const boards = document.querySelectorAll('#services .services-board, .services-page .services-board');

  boards.forEach((board) => {
    if (board.dataset.yruzSliderReady === 'true') return;
    const slides = Array.from(board.querySelectorAll(':scope > .service-column'));
    if (slides.length < 2) return;
    board.dataset.yruzSliderReady = 'true';

    const pager = document.createElement('div');
    pager.className = 'yruz-services-pagination';
    pager.setAttribute('role', 'group');
    pager.setAttribute('aria-label', 'Navigation entre les services');
    const dots = slides.map((slide, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      const title = slide.querySelector('.service-column-head h2')?.textContent?.trim() || `Service ${i + 1}`;
      button.setAttribute('aria-label', `Afficher ${title}, ${i + 1} sur ${slides.length}`);
      button.setAttribute('aria-current', i === 0 ? 'true' : 'false');
      button.addEventListener('click', () => {
        if (!mobile.matches) return;
        const left = slides[i].offsetLeft - slides[0].offsetLeft;
        board.scrollTo({ left, behavior: reduceMotion.matches ? 'instant' : 'smooth' });
      });
      pager.appendChild(button);
      return button;
    });
    board.insertAdjacentElement('afterend', pager);

    let frame = 0;
    const update = () => {
      frame = 0;
      if (!mobile.matches) return;
      // Mesure les positions des slides, meme si le viewport change de largeur.
      let current = 0;
      let nearest = Infinity;
      slides.forEach((slide, i) => {
        const distance = Math.abs((slide.offsetLeft - slides[0].offsetLeft) - board.scrollLeft);
        if (distance < nearest) { nearest = distance; current = i; }
      });
      dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === current)));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };

    const syncMode = () => {
      if (mobile.matches) {
        board.setAttribute('aria-roledescription', 'carrousel');
        board.setAttribute('tabindex', '0');
      } else {
        board.removeAttribute('aria-roledescription');
        board.removeAttribute('tabindex');
      }
      schedule();
    };
    board.addEventListener('scroll', schedule, { passive: true });
    board.addEventListener('keydown', (event) => {
      if (!mobile.matches || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      if (event.target !== board) return;
      event.preventDefault();
      const active = Math.max(0, dots.findIndex(dot => dot.getAttribute('aria-current') === 'true'));
      const next = Math.max(0, Math.min(slides.length - 1, active + (event.key === 'ArrowRight' ? 1 : -1)));
      dots[next].click();
    });
    window.addEventListener('resize', schedule, { passive: true });
    mobile.addEventListener?.('change', syncMode);
    syncMode();
  });
})();

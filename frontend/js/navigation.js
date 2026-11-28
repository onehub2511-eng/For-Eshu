const pages = [
  ['01-welcome.html','The entrance','01'],['02-home.html','Your space','02'],['03-yes-moment.html','That evening','03'],
  ['04-letter.html','A letter','04'],['05-open-when.html','Open when','05'],['06-gallery.html','Photographs','06'],
  ['07-memories.html','Our moments','07'],['08-private-vault.html','Quiet corner','08'],['09-bucket-list.html','Little plans','09'],
  ['10-constellation.html','A constellation','10'],['11-music.html','Songs & questions','11'],['12-settings.html','Preferences','12'],
  ['13-previous-worlds.html','Earlier gifts','13']
];
const currentFile = location.pathname.split('/').pop() || '02-home.html';
const active = pages.findIndex(page => page[0] === currentFile);
const slide = active + 1;
const url = file => `/slides/${file}`;

export function mountNavigation() {
  if (currentFile === '01-welcome.html' || currentFile === 'login.html') return;
  const root = document.querySelector('#site-nav');
  if (!root) return;
  const menu = pages.slice(1).map(([file,label,num]) => `<a class="nav-link ${file === currentFile ? 'is-active' : ''}" href="${url(file)}" ${file === currentFile ? 'aria-current="page"' : ''}><span class="nav-link__number">${num}</span><span>${label}</span></a>`).join('');
  const lastSlide = pages.length;
  const progress = Math.round((Math.max(1, slide - 1) / (lastSlide - 1)) * 100);
  root.innerHTML = `
    <aside class="sidebar" aria-label="Main navigation">
      <a class="brand" href="${url('02-home.html')}" aria-label="For Eshu home"><img class="brand__mark" src="/assets/icons/eshu-monogram.svg" alt=""><span class="brand__text">FOR ESHU<small>A KEEPSAKE BY DAKSHU</small></span></a>
      <div class="sidebar__rule"></div><p class="nav-caption">A LITTLE WORLD, JUST FOR YOU</p><nav class="side-nav">${menu}</nav>
      <div class="sidebar__bottom"><div class="progress-meta"><span>A COLLECTION OF MOMENTS</span><span>${String(slide).padStart(2,'0')} / ${String(lastSlide).padStart(2,'0')}</span></div><div class="progress-track"><span style="width:${progress}%"></span></div><p>Thoughtfully made for Eshu.</p></div>
    </aside>
    <header class="mobile-topbar"><a class="brand brand--compact" href="${url('02-home.html')}"><img class="brand__mark" src="/assets/icons/eshu-monogram.svg" alt=""><span class="brand__text">FOR ESHU<small>A KEEPSAKE BY DAKSHU</small></span></a><button class="icon-button" id="open-menu" aria-label="Open navigation" aria-expanded="false">☰</button></header>
    <div class="mobile-menu" id="mobile-menu" hidden><div class="mobile-menu__panel"><div class="mobile-menu__head"><span class="eyebrow">A LITTLE WORLD, JUST FOR YOU</span><button class="icon-button" id="close-menu" aria-label="Close navigation">×</button></div>${menu}</div></div>
    <div class="page-progress" role="progressbar" aria-label="Page progress" aria-valuemin="1" aria-valuemax="${lastSlide}" aria-valuenow="${slide}"><span style="width:${progress}%"></span></div>
    <div class="mobile-dock"><a href="${url(pages[Math.max(1,active - 1)][0])}" class="dock-link" aria-label="Previous screen">←</a><span>${String(slide).padStart(2,'0')} <i>/</i> ${String(lastSlide).padStart(2,'0')}</span><a href="${url(pages[Math.min(pages.length - 1,active + 1)][0])}" class="dock-link" aria-label="Next screen">→</a></div>`;
  const panel = document.querySelector('#mobile-menu');
  document.querySelector('#open-menu')?.addEventListener('click', () => { panel.hidden = false; document.querySelector('#open-menu').setAttribute('aria-expanded','true'); });
  document.querySelector('#close-menu')?.addEventListener('click', () => { panel.hidden = true; document.querySelector('#open-menu').setAttribute('aria-expanded','false'); });
  panel?.addEventListener('click', event => { if (event.target === panel) panel.hidden = true; });
}

export function enableSlideGestures() {
  let startX = 0; let startY = 0;
  document.addEventListener('touchstart', event => { const t = event.touches[0]; startX = t.clientX; startY = t.clientY; }, { passive: true });
  document.addEventListener('touchend', event => {
    if (document.querySelector('dialog[open]') || event.target.closest('input,textarea,select,button,a,dialog,.gallery-grid,.constellation')) return;
    const t = event.changedTouches[0]; const dx = t.clientX - startX; const dy = t.clientY - startY;
    if (Math.abs(dx) > 85 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      const target = dx < 0 ? Math.min(pages.length - 1, active + 1) : Math.max(1, active - 1);
      location.href = url(pages[target][0]);
    }
  }, { passive: true });
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]') || ['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)) return;
    if (event.key === 'ArrowRight') location.href = url(pages[Math.min(pages.length - 1, active + 1)][0]);
    if (event.key === 'ArrowLeft') location.href = url(pages[Math.max(1, active - 1)][0]);
  });
}

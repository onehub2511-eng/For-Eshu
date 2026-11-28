export function initAccessibility() {
  const preference = localStorage.getItem('for-eshu-reduced-motion');
  if (preference === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('reduce-motion');
  const scale = Number(localStorage.getItem('for-eshu-font-scale') || 1);
  document.documentElement.style.setProperty('--font-scale', String(Math.min(1.2, Math.max(0.9, scale))));
  const theme = localStorage.getItem('for-eshu-theme');
  if (theme === 'light') document.documentElement.dataset.theme = 'light';
}

export function openCurtain(element) {
  if (!element) return Promise.resolve();
  element.classList.add('is-opening');
  if (document.documentElement.classList.contains('reduce-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  return new Promise(resolve => window.setTimeout(resolve, 700));
}

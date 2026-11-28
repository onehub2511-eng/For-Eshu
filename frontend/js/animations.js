export function initAmbientMotion() {
  const canvas = document.querySelector('[data-particles]');
  if (!canvas || document.documentElement.classList.contains('reduce-motion')) return;
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  let width = 0; let height = 0; let frame = 0;
  const particles = Array.from({ length: 34 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.5, speed: 0.0002 + Math.random() * 0.00045, phase: i }));
  function resize() { const dpr = Math.min(window.devicePixelRatio || 1, 2); width = canvas.clientWidth; height = canvas.clientHeight; canvas.width = width * dpr; canvas.height = height * dpr; ctx.setTransform(dpr,0,0,dpr,0,0); }
  function draw() {
    ctx.clearRect(0,0,width,height);
    for (const p of particles) { p.y -= p.speed; if (p.y < -0.03) p.y = 1.03; const alpha = 0.18 + (Math.sin(Date.now()/1900 + p.phase) + 1) * 0.18; ctx.beginPath(); ctx.fillStyle = `rgba(226,184,124,${alpha})`; ctx.arc(p.x*width,p.y*height,p.r,0,Math.PI*2); ctx.fill(); }
    frame = requestAnimationFrame(draw);
  }
  resize(); window.addEventListener('resize', resize, { passive: true }); draw();
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAnimationFrame(frame); else draw(); });
}
export function initReveal() {
  if (document.documentElement.classList.contains('reduce-motion') || !('IntersectionObserver' in window)) { document.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('is-revealed')); return; }
  const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) {
    if (window.gsap) { window.gsap.fromTo(entry.target, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out', clearProps: 'transform' }); entry.target.classList.add('is-revealed'); }
    else entry.target.classList.add('is-revealed');
    observer.unobserve(entry.target);
  } }), { threshold: 0.12 });
  document.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));
}

export function initParallax() {
  const target = document.querySelector('[data-parallax]');
  if (!target || document.documentElement.classList.contains('reduce-motion') || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let frame = 0;
  target.addEventListener('pointermove', event => {
    const rect = target.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { target.style.setProperty('--parallax-x', `${x * 5}px`); target.style.setProperty('--parallax-y', `${y * 5}px`); });
  }, { passive: true });
  target.addEventListener('pointerleave', () => { cancelAnimationFrame(frame); target.style.setProperty('--parallax-x', '0px'); target.style.setProperty('--parallax-y', '0px'); }, { passive: true });
}

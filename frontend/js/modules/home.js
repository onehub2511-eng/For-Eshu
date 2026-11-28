const frame = document.querySelector('.hero-photo-link');
const image = frame?.querySelector('.hero-photo');

image?.addEventListener('error', () => {
  image.remove();
  frame.classList.add('is-photo-unavailable');
  const message = document.createElement('span');
  message.className = 'hero-photo-fallback';
  message.textContent = 'Choose a photograph in the gallery to feature it here.';
  frame.append(message);
}, { once: true });

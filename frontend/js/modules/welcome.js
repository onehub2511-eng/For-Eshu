import { API } from '../api.js';
import { openCurtain } from './opening.js';
const button = document.querySelector('#enter-world');
button?.addEventListener('click', async () => {
  button.disabled = true; button.textContent = 'Opening…';
  const screen = document.querySelector('.welcome-screen');
  try { await openCurtain(screen); }
  catch { /* Navigation should still work if an animation is interrupted. */ }
  try { await API.me(); location.href = '/slides/02-home.html'; }
  catch { location.href = '/login.html'; }
});

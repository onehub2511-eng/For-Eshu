import { API } from './api.js';
import { mountNavigation, enableSlideGestures } from './navigation.js';
import { initAccessibility } from './accessibility.js';
import { initReveal, initAmbientMotion, initParallax } from './animations.js';

const page = document.body.dataset.page;
const publicPage = ['welcome','login'].includes(page);
initAccessibility();
let authenticated = true;
if (!publicPage) {
  try { await API.me(); }
  catch { authenticated = false; location.replace('/login.html'); }
}
if (authenticated) {
  if (!publicPage) { mountNavigation(); enableSlideGestures(); }
  initReveal(); initAmbientMotion(); initParallax();
}
const modules = {
  welcome: './modules/welcome.js', home: './modules/home.js', yes: './modules/chronometer.js', letter: './modules/letter.js',
  envelopes: './modules/envelopes.js', gallery: './modules/gallery.js', memories: './modules/memories.js', vault: './modules/vault.js',
  bucket: './modules/bucketlist.js', constellation: './modules/constellation.js', music: './modules/music.js', settings: './modules/settings.js', login: './modules/login.js'
};
if (authenticated && modules[page]) await import(modules[page]);

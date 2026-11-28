import { API } from '../api.js';
import { escapeHTML, formatDate, emptyState } from './ui.js';

const grid = document.querySelector('#gallery-grid');
const count = document.querySelector('#gallery-count');
const dialog = document.querySelector('#lightbox');
const img = document.querySelector('#lightbox-image');
const caption = document.querySelector('#lightbox-caption');
const closeButton = document.querySelector('#lightbox-close');
const previousButton = document.querySelector('#lightbox-prev');
const nextButton = document.querySelector('#lightbox-next');

// The manifest contains only dates already present in the supplied filenames.
const bundledDates = new Map([
  ['bundle-01', '14 November 2026'], ['bundle-02', '14 November 2026'],
  ['bundle-03', '16 November 2026'], ['bundle-04', '17 November 2026'],
  ['bundle-05', '18 November 2026'], ['bundle-06', '21 November 2026'],
  ['bundle-07', '22 November 2026'], ['bundle-08', '22 November 2026'],
  ['bundle-09', '27 November 2026'], ['bundle-10', '28 November 2026'],
  ['bundle-11', '28 November 2026']
]);

let photos = [];
let active = 0;
let touchStartX = 0;
const fileInput = document.querySelector('#gallery-upload-files');
const uploadButton = document.querySelector('#gallery-upload-button');
const uploadStatus = document.querySelector('#gallery-upload-status');

function render() {
  if (!grid || !count) return;
  count.textContent = `${photos.length} photographs, arranged from earliest to latest.`;
  if (!photos.length) {
    grid.innerHTML = emptyState('A place for photographs, whenever you are ready.', 'Add a photograph to begin your collection. Nothing is generated or added automatically.');
    return;
  }

  grid.innerHTML = photos.map((photo, index) => {
    const dateText = photo.date || (photo.memory_date ? formatDate(photo.memory_date) : '');
    const src = photo.src || API.imageUrl(photo.id);
    const captionText = dateText || 'A photograph to keep';
    return `<button class="gallery-item" type="button" data-photo="${index}" aria-label="View ${escapeHTML(photo.title)}">
      <span class="gallery-item__image-wrap"><img src="${escapeHTML(src)}" crossorigin="use-credentials" loading="lazy" decoding="async" alt="${escapeHTML(photo.alt || photo.title)}"></span>
      <span class="gallery-item__caption"><strong>${escapeHTML(photo.title)}</strong><small>${escapeHTML(captionText)}</small></span>
    </button>`;
  }).join('');

  grid.querySelectorAll('[data-photo]').forEach(button => {
    button.addEventListener('click', () => show(Number(button.dataset.photo)));
  });
}

async function load() {
  const [collectionResult, memoryResult] = await Promise.allSettled([
    API.get('/collection-photos'),
    API.get('/memories')
  ]);

  const collection = collectionResult.status === 'fulfilled' ? collectionResult.value.data : { bundledPhotos: [], items: [] };
  const memories = memoryResult.status === 'fulfilled' ? (memoryResult.value.data.items || []) : [];
  const bundled = (collection.bundledPhotos || []).map(item => ({
    id: item.id,
    src: API.collectionPhotoUrl(item.id),
    title: item.id.startsWith('bundle-') ? `Moment ${item.id.slice(-2)}` : item.title,
    date: item.photo_date ? formatDate(item.photo_date) : (bundledDates.get(item.id) || ''),
    sortDate: item.photo_date || '',
    caption: item.photo_date ? `Photograph · ${formatDate(item.photo_date)}` : 'Photograph',
    alt: `${item.title} shared for the For Eshu keepsake`
  }));
  const uploaded = (collection.items || []).map(item => ({
    id: item.id,
    src: API.collectionPhotoUrl(item.id),
    title: item.title,
    date: item.photo_date ? formatDate(item.photo_date) : '',
    sortDate: item.photo_date || '',
    caption: item.photo_date ? `Photograph · ${formatDate(item.photo_date)}` : 'Photograph',
    alt: item.title
  }));
  const savedMemories = memories.filter(item => item.has_photo).map(item => ({
    id: item.id,
    memoryPhoto: true,
    title: item.title,
    date: item.memory_date ? formatDate(item.memory_date) : '',
    sortDate: item.memory_date || '',
    caption: [item.memory_date ? formatDate(item.memory_date) : '', item.description || ''].filter(Boolean).join(' · '),
    alt: item.title
  }));

  photos = [...bundled, ...uploaded, ...savedMemories]
    .map((photo, originalIndex) => ({ ...photo, originalIndex }))
    .sort((a, b) => (a.sortDate || '9999-12-31').localeCompare(b.sortDate || '9999-12-31') || a.originalIndex - b.originalIndex);
  render();
}

fileInput?.addEventListener('change', () => {
  const files = Array.from(fileInput.files || []);
  if (uploadButton) uploadButton.disabled = files.length === 0;
  if (uploadStatus) uploadStatus.textContent = files.length
    ? `${files.length} photograph${files.length === 1 ? '' : 's'} selected. Each file can be up to 10 MB.`
    : 'Your collection is private to the signed-in account. Choose several photographs whenever you are ready.';
});

uploadButton?.addEventListener('click', async () => {
  const files = Array.from(fileInput?.files || []);
  if (!files.length) return;
  if (files.length > 60) {
    if (uploadStatus) uploadStatus.textContent = 'Choose up to 60 photographs at a time.';
    return;
  }
  const oversized = files.find(file => file.size > 10 * 1024 * 1024);
  if (oversized) {
    if (uploadStatus) uploadStatus.textContent = `${oversized.name} is larger than 10 MB. Remove it or choose a smaller image.`;
    return;
  }

  uploadButton.disabled = true;
  fileInput.disabled = true;
  let completed = 0;
  try {
    for (const file of files) {
      const body = new FormData();
      body.append('photo', file, file.name);
      await API.upload('/collection-photos', body);
      completed += 1;
      if (uploadStatus) uploadStatus.textContent = `Uploaded ${completed} of ${files.length} photographs…`;
    }
    fileInput.value = '';
    if (uploadStatus) uploadStatus.textContent = `${completed} photograph${completed === 1 ? '' : 's'} added to the private collection.`;
    await load();
  } catch (error) {
    if (uploadStatus) uploadStatus.textContent = `${completed} uploaded before this error: ${error.message}`;
    await load();
  } finally {
    fileInput.value = '';
    fileInput.disabled = false;
    uploadButton.disabled = true;
  }
});

function show(index) {
  if (!photos.length || !dialog || !img || !caption) return;
  active = (index + photos.length) % photos.length;
  const photo = photos[active];
  img.src = photo.memoryPhoto ? API.imageUrl(photo.id) : (photo.src || API.imageUrl(photo.id));
  img.alt = photo.alt || photo.title;
  img.crossOrigin = 'use-credentials';
  caption.textContent = photo.caption || photo.date || photo.title;
  if (!dialog.open) dialog.showModal();
  previousButton?.setAttribute('aria-label', `Previous photograph, ${active + 1} of ${photos.length}`);
  nextButton?.setAttribute('aria-label', `Next photograph, ${active + 1} of ${photos.length}`);
}

function close() {
  if (dialog?.open) dialog.close();
}

closeButton?.addEventListener('click', close);
previousButton?.addEventListener('click', () => show(active - 1));
nextButton?.addEventListener('click', () => show(active + 1));
dialog?.addEventListener('click', event => {
  if (event.target === dialog) close();
});
dialog?.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') { event.preventDefault(); show(active - 1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); show(active + 1); }
});
dialog?.addEventListener('touchstart', event => {
  touchStartX = event.changedTouches[0]?.clientX || 0;
}, { passive: true });
dialog?.addEventListener('touchend', event => {
  const endX = event.changedTouches[0]?.clientX || 0;
  const distance = endX - touchStartX;
  if (Math.abs(distance) > 55) show(active + (distance < 0 ? 1 : -1));
}, { passive: true });

load();

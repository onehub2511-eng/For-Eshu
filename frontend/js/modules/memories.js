import { API } from '../api.js';
import { escapeHTML, formatDate, toast, emptyState, modal, confirmAction, setBusy } from './ui.js';
const form = document.querySelector('#memory-form'); const list = document.querySelector('#memory-list');
let items = [];
async function load() {
  try {
    const { data } = await API.get('/memories'); items = data.items;
    if (!items.length) { list.innerHTML = emptyState('No moments saved yet.','When there is something you would like to keep, add it here.'); return; }
    list.innerHTML = items.map(item => `<article class="timeline-item"><div class="timeline-item__date">${formatDate(item.memory_date)}</div><div class="timeline-item__body"><div class="timeline-item__top"><span class="eyebrow">${escapeHTML(item.category)}</span><div class="item-actions"><button class="text-button" data-edit="${item.id}">Edit</button><button class="text-button text-button--danger" data-delete="${item.id}">Delete</button></div></div><h2>${escapeHTML(item.title)}</h2><p>${escapeHTML(item.description || 'No description added.')}</p>${item.has_photo ? `<img class="timeline-photo" src="${API.imageUrl(item.id)}" crossorigin="use-credentials" loading="lazy" alt="${escapeHTML(item.title)}">` : ''}<div class="timeline-item__photo"><label class="file-action">${item.has_photo ? 'Replace photograph' : 'Add a photograph'}<input data-photo-upload="${item.id}" type="file" accept="image/jpeg,image/png,image/webp,image/gif"></label>${item.has_photo ? `<button class="text-button text-button--danger" data-remove-photo="${item.id}">Remove photo</button>` : ''}</div></div></article>`).join('');
    list.querySelectorAll('[data-edit]').forEach(button => button.addEventListener('click', () => edit(button.dataset.edit)));
    list.querySelectorAll('[data-delete]').forEach(button => button.addEventListener('click', () => remove(button.dataset.delete)));
    list.querySelectorAll('[data-photo-upload]').forEach(input => input.addEventListener('change', () => uploadPhoto(input.dataset.photoUpload, input.files?.[0])));
    list.querySelectorAll('[data-remove-photo]').forEach(button => button.addEventListener('click', () => removePhoto(button.dataset.removePhoto)));
  } catch (error) { list.innerHTML = emptyState('Could not load moments', error.message); }
}
form?.addEventListener('submit', async event => {
  event.preventDefault(); const button = form.querySelector('button[type="submit"]'); setBusy(button,true);
  try {
    const data = Object.fromEntries(new FormData(form)); const file = data.photo; delete data.photo;
    const result = await API.post('/memories', data);
    if (file?.size) await sendPhoto(result.data.item.id, file);
    form.reset(); toast('The moment was saved.','success'); await load();
  } catch (error) { toast(error.message,'error'); }
  finally { setBusy(button,false); }
});
async function sendPhoto(id,file) {
  if (file.size > 10*1024*1024) throw new Error('Choose an image smaller than 10 MB.');
  const body = new FormData(); body.append('photo',file);
  await API.upload(`/memories/${id}/photo`,body);
}
async function uploadPhoto(id,file) { if (!file) return; try { await sendPhoto(id,file); toast('Photograph added.','success'); await load(); } catch(error) { toast(error.message,'error'); } }
function edit(id) {
  const item = items.find(entry => entry.id === id); if (!item) return;
  const dialog = modal({ title:'Edit this moment', confirmLabel:'Save changes', content:`<form class="stack-form" id="edit-memory-form"><label>Title<input name="title" maxlength="140" required value="${escapeHTML(item.title)}"></label><label>Date<input name="memory_date" type="date" value="${escapeHTML(item.memory_date || '')}"></label><label>Category<input name="category" maxlength="60" value="${escapeHTML(item.category)}"></label><label>Description<textarea name="description" rows="4" maxlength="3000">${escapeHTML(item.description || '')}</textarea></label></form>`, onConfirm: async () => {
    const data = Object.fromEntries(new FormData(dialog.querySelector('#edit-memory-form')));
    await API.patch(`/memories/${id}`,data); toast('Memory updated.','success'); await load(); return true;
  }});
}
async function remove(id) { if (!confirmAction('Delete this memory and its attached photograph? This cannot be undone.')) return; try { await API.delete(`/memories/${id}`); toast('Memory deleted.','success'); await load(); } catch(error) { toast(error.message,'error'); } }
async function removePhoto(id) { if (!confirmAction('Remove this photograph from the memory?')) return; try { await API.delete(`/memories/${id}/photo`); toast('Photograph removed.','success'); await load(); } catch(error) { toast(error.message,'error'); } }
load();

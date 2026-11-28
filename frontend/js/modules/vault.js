import { API } from '../api.js';
import { escapeHTML, formatDate, toast, emptyState, modal, confirmAction, setBusy } from './ui.js';
const noteForm = document.querySelector('#note-form'); const moodForm = document.querySelector('#mood-form');
const noteList = document.querySelector('#note-list'); const moodList = document.querySelector('#mood-list');
const search = document.querySelector('#note-search'); const noteDate = document.querySelector('#note-date-filter'); const filter = document.querySelector('#mood-filter');
let notes = []; let moods = [];
async function loadNotes() {
  try { const {data} = await API.get('/notes'); notes = data.items; renderNotes(); }
  catch(error) { noteList.innerHTML = emptyState('Notes unavailable',error.message); }
}
function renderNotes() {
  const query = (search.value || '').trim().toLowerCase();
  const visible = notes.filter(note => `${note.title} ${note.content} ${note.mood || ''}`.toLowerCase().includes(query) && (!noteDate.value || note.created_at.slice(0,10) === noteDate.value));
  if (!visible.length) { noteList.innerHTML = emptyState(query ? 'No matching notes.' : 'No private notes yet.','Saved notes will appear here.'); return; }
  noteList.innerHTML = visible.map(note => `<article class="saved-card"><div class="saved-card__top"><span>${note.mood ? escapeHTML(note.mood) : 'PRIVATE NOTE'}</span><time>${formatDate(note.updated_at,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time></div><h3>${escapeHTML(note.title)}</h3><p>${escapeHTML(note.content)}</p><div class="item-actions"><button class="text-button" data-edit-note="${note.id}">Edit</button><button class="text-button text-button--danger" data-delete-note="${note.id}">Delete</button></div></article>`).join('');
  noteList.querySelectorAll('[data-edit-note]').forEach(button => button.addEventListener('click', () => editNote(button.dataset.editNote)));
  noteList.querySelectorAll('[data-delete-note]').forEach(button => button.addEventListener('click', () => deleteNote(button.dataset.deleteNote)));
}
async function loadMoods() {
  try { const {data} = await API.get('/moods'); moods = data.items; renderMoods(); }
  catch(error) { moodList.innerHTML = emptyState('Mood history unavailable',error.message); }
}
function renderMoods() {
  const visible = moods.filter(item => !filter.value || item.mood === filter.value);
  if (!visible.length) { moodList.innerHTML = emptyState('No check-ins here yet.','Mood entries will appear after they are saved.'); return; }
  moodList.innerHTML = visible.map(item => `<article class="mood-card"><div><span class="mood-card__mood">${escapeHTML(item.mood)}</span><time>${formatDate(item.created_at,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time></div><p>${escapeHTML(item.optional_note || 'No extra note.')}</p><div class="item-actions"><button class="text-button" data-edit-mood="${item.id}">Edit</button><button class="text-button text-button--danger" data-delete-mood="${item.id}">Delete</button></div></article>`).join('');
  moodList.querySelectorAll('[data-edit-mood]').forEach(button => button.addEventListener('click', () => editMood(button.dataset.editMood)));
  moodList.querySelectorAll('[data-delete-mood]').forEach(button => button.addEventListener('click', () => deleteMood(button.dataset.deleteMood)));
}
noteForm?.addEventListener('submit', async event => {
  event.preventDefault(); const button = noteForm.querySelector('button'); setBusy(button,true);
  try { await API.post('/notes',Object.fromEntries(new FormData(noteForm))); noteForm.reset(); toast('Private note saved.','success'); await loadNotes(); }
  catch(error) { toast(error.message,'error'); } finally { setBusy(button,false); }
});
moodForm?.addEventListener('submit', async event => {
  event.preventDefault(); const button = moodForm.querySelector('button'); setBusy(button,true);
  try { await API.post('/moods',Object.fromEntries(new FormData(moodForm))); moodForm.reset(); toast('Mood check-in saved.','success'); await loadMoods(); }
  catch(error) { toast(error.message,'error'); } finally { setBusy(button,false); }
});
function editNote(id) {
  const item = notes.find(note => note.id === id); if (!item) return;
  const dialog = modal({ title:'Edit private note',confirmLabel:'Save note',content:`<form class="stack-form" id="edit-note-form"><label>Title<input name="title" maxlength="100" required value="${escapeHTML(item.title)}"></label><label>Mood<input name="mood" maxlength="40" value="${escapeHTML(item.mood || '')}"></label><label>Note<textarea name="content" rows="5" maxlength="12000" required>${escapeHTML(item.content)}</textarea></label></form>`,onConfirm:async()=>{ await API.patch(`/notes/${id}`,Object.fromEntries(new FormData(dialog.querySelector('#edit-note-form')))); toast('Note updated.','success'); await loadNotes(); return true; }});
}
async function deleteNote(id) { if (!confirmAction('Delete this private note?')) return; try { await API.delete(`/notes/${id}`); toast('Note deleted.','success'); await loadNotes(); } catch(error) { toast(error.message,'error'); } }
function editMood(id) {
  const item = moods.find(mood => mood.id === id); if (!item) return;
  const options = ['Sleepy','Overthinking','Happy','Busy/Travelling','Thinking of Dakshu','Other'].map(value=>`<option ${item.mood===value?'selected':''}>${value}</option>`).join('');
  const dialog = modal({title:'Edit mood check-in',confirmLabel:'Save check-in',content:`<form class="stack-form" id="edit-mood-form"><label>Mood<select name="mood">${options}</select></label><label>Optional note<textarea name="optional_note" rows="3" maxlength="1000">${escapeHTML(item.optional_note || '')}</textarea></label></form>`,onConfirm:async()=>{await API.patch(`/moods/${id}`,Object.fromEntries(new FormData(dialog.querySelector('#edit-mood-form'))));toast('Check-in updated.','success');await loadMoods();return true;}});
}
async function deleteMood(id) { if (!confirmAction('Delete this mood check-in?')) return; try { await API.delete(`/moods/${id}`); toast('Check-in deleted.','success'); await loadMoods(); } catch(error) { toast(error.message,'error'); } }
search?.addEventListener('input',renderNotes); noteDate?.addEventListener('change',renderNotes); filter?.addEventListener('change',renderMoods);
loadNotes(); loadMoods();

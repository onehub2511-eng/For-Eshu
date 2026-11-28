import { API } from '../api.js';
import { escapeHTML, formatDate, toast, emptyState, modal } from './ui.js';
const envelopes = [
  { id:'sleep', title:"Open when you can't sleep", tag:'FOR A RESTLESS NIGHT' },
  { id:'future', title:'Open when the future feels too big', tag:'ONE STEP AT A TIME' },
  { id:'bored', title:'Open when you are bored', tag:'A TINY DISTRACTION' },
  { id:'miss', title:'Open when you miss Dakshu', tag:'A SMALL HELLO' }
];
const grid = document.querySelector('#envelope-grid');
const history = document.querySelector('#envelope-history');
let messages = new Map();

function renderCards() {
  grid.innerHTML = envelopes.map((item,index) => {
    const hasNote = Boolean(messages.get(item.id));
    return `<article class="envelope-card">
      <span class="envelope-card__no">0${index+1}</span>
      <span class="envelope-card__stamp" aria-hidden="true">✉</span>
      <span class="eyebrow">${item.tag}</span>
      <strong>${item.title}</strong>
      <span class="envelope-card__status">${hasNote ? 'Your note is saved privately' : 'A little note is waiting here'}</span>
      <button class="envelope-card__open" type="button" data-envelope="${item.id}">Open when you are ready ↗</button>
      <button class="text-button" type="button" data-edit-envelope="${item.id}">${hasNote ? 'Edit your note' : 'Write your own note'}</button>
    </article>`;
  }).join('');
  grid.querySelectorAll('[data-envelope]').forEach(button => button.addEventListener('click', () => openEnvelope(button.dataset.envelope)));
  grid.querySelectorAll('[data-edit-envelope]').forEach(button => button.addEventListener('click', () => editEnvelope(button.dataset.editEnvelope)));
}

async function loadMessages() {
  const { data } = await API.get('/open-when');
  messages = new Map(data.items.map(item => [item.envelope_id, item.content]));
  renderCards();
}

async function loadHistory() {
  try {
    const { data } = await API.get('/open-when/logs');
    if (!data.items.length) { history.innerHTML = '<p class="body-muted">No notes opened just yet. They will appear here when you open one.</p>'; return; }
    history.innerHTML = data.items.slice(0,8).map(item => `<p><span>${escapeHTML(envelopes.find(e=>e.id===item.envelope_id)?.title || 'Envelope')}</span><time>${formatDate(item.opened_at,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time></p>`).join('');
  } catch (error) { history.innerHTML = `<p class="body-muted">${escapeHTML(error.message)}</p>`; }
}

function editEnvelope(id) {
  const item = envelopes.find(entry => entry.id === id);
  if (!item) return;
  const current = messages.get(id) || '';
  const dialog = modal({
    title: item.title,
    confirmLabel: 'Save this note',
    content: `<p class="body-muted">Write this message in your own words. It will be saved privately and shown exactly as entered. Leave the box empty to remove the note.</p><form id="envelope-edit-form"><label>Your message<textarea name="content" rows="8" maxlength="6000" placeholder="Write a message for this envelope…">${escapeHTML(current)}</textarea></label></form>`,
    onConfirm: async () => {
      const content = dialog.querySelector('[name="content"]').value;
      try {
        await API.patch(`/open-when/${id}`, { content });
        messages.set(id, content.trim() ? content : '');
        renderCards();
        toast(content.trim() ? 'Your note was saved privately.' : 'The note was removed.','success');
        return true;
      } catch (error) { toast(error.message,'error'); return false; }
    }
  });
}

async function openEnvelope(id) {
  const item = envelopes.find(entry => entry.id === id);
  if (!item) return;
  try { await API.post(`/open-when/${id}`, {}); await loadHistory(); }
  catch (error) { toast(error.message,'error'); return; }
  const note = messages.get(id) || '';
  const dialog = document.createElement('dialog'); dialog.className = 'envelope-dialog';
  dialog.innerHTML = `<div class="envelope-dialog__panel">
    <button class="icon-button" data-close aria-label="Close envelope">×</button>
    <p class="eyebrow">${item.tag}</p><div class="envelope-dialog__seal"><img src="/assets/icons/eshu-monogram.svg" alt="" aria-hidden="true"></div>
    <h2>${escapeHTML(item.title)}</h2>
    ${note ? `<p class="envelope-note">${escapeHTML(note)}</p>` : `<p class="body-muted">This envelope is waiting for a personal note. Use “Write your own note” on the envelope card to add one.</p>`}
    <span class="envelope-dialog__sign">— Dakshu</span><button class="button button--outline" data-done>Close this note</button>
  </div>`;
  document.body.append(dialog); dialog.showModal();
  dialog.querySelectorAll('[data-close],[data-done]').forEach(el => el.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('close', () => dialog.remove());
}

async function init() {
  try { await loadMessages(); }
  catch (error) { grid.innerHTML = emptyState('Envelopes unavailable', error.message); }
  await loadHistory();
}
init();

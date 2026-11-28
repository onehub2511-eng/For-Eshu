import { API } from '../api.js';
import { escapeHTML, toast, modal } from './ui.js';
const content = document.querySelector('#letter-content');
const modeButtons = [...document.querySelectorAll('[data-letter-mode]')];
const replay = document.querySelector('#replay-letter');
const editButton = document.querySelector('#edit-letter');
let source = '';
let typeTimer = null;
let mode = 'full';
function render(nextMode = mode) {
  mode = nextMode; clearInterval(typeTimer); content.textContent = '';
  if (!source) {
    content.innerHTML = '<div class="empty-state"><span class="empty-state__ornament">✦</span><h3>Your letter will appear here.</h3><p>The letter was not included with the project files. Choose “Edit my letter” to add the exact message. It is saved privately, not in public website files.</p></div>';
    document.querySelector('.letter-signoff').hidden = true;
    return;
  }
  document.querySelector('.letter-signoff').hidden = false;
  if (nextMode === 'type') {
    let index = 0;
    typeTimer = setInterval(() => { content.textContent = source.slice(0, index += 3); if (index >= source.length) clearInterval(typeTimer); }, 18);
  } else content.textContent = source;
}
async function loadLetter() {
  try { const { data } = await API.get('/letter'); source = data.content || ''; render('full'); }
  catch (error) { render('full'); toast(error.message, 'error'); }
}
function editLetter() {
  const dialog = modal({
    title: 'Your letter', confirmLabel: 'Save exact text',
    content: `<p class="body-muted">Paste your original Hinglish letter below. The text is stored in the private SQLite database and shown exactly as entered. Nothing will be rewritten for you.</p><form id="letter-edit-form"><label>Letter text<textarea name="content" rows="12" maxlength="20000" placeholder="Paste the original letter here…">${escapeHTML(source)}</textarea></label></form>`,
    onConfirm: async () => {
      const text = dialog.querySelector('[name="content"]').value;
      try { const { data } = await API.patch('/letter', { content: text }); source = data.content; render('full'); modeButtons.forEach(item => item.classList.toggle('is-selected', item.dataset.letterMode === 'full')); toast('The original letter was saved privately.','success'); return true; }
      catch (error) { toast(error.message,'error'); return false; }
    }
  });
}
modeButtons.forEach(button => button.addEventListener('click', () => {
  modeButtons.forEach(item => item.classList.toggle('is-selected', item === button));
  render(button.dataset.letterMode);
}));
replay?.addEventListener('click', () => render('type'));
editButton?.addEventListener('click', editLetter);
loadLetter();

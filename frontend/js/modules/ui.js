export function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[char]));
}
export function toast(message, kind = 'info') {
  let region = document.querySelector('.toast-region');
  if (!region) { region = document.createElement('div'); region.className = 'toast-region'; region.setAttribute('aria-live','polite'); document.body.append(region); }
  const item = document.createElement('div'); item.className = `toast toast--${kind}`; item.textContent = message; region.append(item);
  requestAnimationFrame(() => item.classList.add('is-visible'));
  window.setTimeout(() => { item.classList.remove('is-visible'); window.setTimeout(() => item.remove(), 250); }, 3600);
}
export function formatDate(value, options = { day:'numeric', month:'short', year:'numeric' }) {
  if (!value) return 'Date not added';
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime()) ? 'Date not added' : new Intl.DateTimeFormat('en-IN', options).format(date);
}
export function setBusy(button, busy, label = 'Saving…') {
  if (!button) return;
  if (busy) { button.dataset.originalLabel = button.textContent; button.disabled = true; button.textContent = label; }
  else { button.disabled = false; button.textContent = button.dataset.originalLabel || button.textContent; delete button.dataset.originalLabel; }
}
export function emptyState(title, detail) {
  return `<div class="empty-state"><span class="empty-state__ornament" aria-hidden="true">✦</span><h3>${escapeHTML(title)}</h3><p>${escapeHTML(detail)}</p></div>`;
}
export function modal({ title, content, confirmLabel = 'Save', onConfirm, danger = false }) {
  const dialog = document.createElement('dialog'); dialog.className = 'modal';
  dialog.innerHTML = `<div class="modal__panel" role="document"><div class="modal__top"><p class="eyebrow">A little space to edit</p><button class="icon-button" type="button" data-dismiss aria-label="Close">×</button></div><h2>${escapeHTML(title)}</h2><div class="modal__content">${content}</div><div class="modal__actions"><button class="button button--quiet" type="button" data-dismiss>Cancel</button><button class="button ${danger ? 'button--danger' : 'button--primary'}" type="button" data-confirm>${escapeHTML(confirmLabel)}</button></div></div>`;
  document.body.append(dialog); dialog.showModal();
  dialog.querySelectorAll('[data-dismiss]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.querySelector('[data-confirm]').addEventListener('click', async () => {
    try { const ok = await onConfirm?.(dialog); if (ok !== false) dialog.close(); } catch (error) { toast(error.message, 'error'); }
  });
  dialog.addEventListener('close', () => dialog.remove());
  return dialog;
}
export function confirmAction(message) { return window.confirm(message); }

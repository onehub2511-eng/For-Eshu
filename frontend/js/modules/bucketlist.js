import { API } from '../api.js';
import { escapeHTML, toast, emptyState, modal, confirmAction, setBusy } from './ui.js';
const form = document.querySelector('#bucket-form'); const list = document.querySelector('#bucket-list');
const progress = document.querySelector('#bucket-progress'); const bar = document.querySelector('#bucket-progress-bar'); const caption = document.querySelector('#bucket-progress-caption');
let items = [];
async function load() {
  try { const {data} = await API.get('/bucket-list'); items = data.items; render(); }
  catch(error) { list.innerHTML = emptyState('The list could not load',error.message); }
}
function render() {
  const completed = items.filter(item=>Boolean(item.completed)).length;
  progress.textContent = `${completed} / ${items.length}`;
  bar.style.width = `${items.length ? completed/items.length*100 : 0}%`;
  caption.textContent = items.length ? (completed === items.length ? 'Everything on this list is marked complete.' : 'One little idea at a time.') : 'Add a small idea whenever one comes to mind.';
  if (!items.length) { list.innerHTML = emptyState('A blank page for future plans.','Add a small plan above.'); return; }
  list.innerHTML = items.map(item => `<article class="bucket-item ${item.completed?'is-complete':''}"><button class="bucket-check" data-toggle="${item.id}" aria-label="${item.completed?'Mark incomplete':'Mark complete'}" aria-pressed="${Boolean(item.completed)}">${item.completed?'✓':''}</button><div class="bucket-item__copy"><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.description || '')}</p>${item.completed_at?`<small>Done · ${new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric'}).format(new Date(item.completed_at))}</small>`:''}</div><div class="item-actions"><button class="text-button" data-edit="${item.id}">Edit</button><button class="text-button text-button--danger" data-delete="${item.id}">Delete</button></div></article>`).join('');
  list.querySelectorAll('[data-toggle]').forEach(button=>button.addEventListener('click',()=>toggle(button.dataset.toggle)));
  list.querySelectorAll('[data-edit]').forEach(button=>button.addEventListener('click',()=>edit(button.dataset.edit)));
  list.querySelectorAll('[data-delete]').forEach(button=>button.addEventListener('click',()=>remove(button.dataset.delete)));
}
form?.addEventListener('submit',async event=>{event.preventDefault();const button=form.querySelector('button');setBusy(button,true);try{await API.post('/bucket-list',Object.fromEntries(new FormData(form)));form.reset();toast('Added to the little list.','success');await load();}catch(error){toast(error.message,'error');}finally{setBusy(button,false);}});
async function toggle(id){const item=items.find(entry=>entry.id===id);if(!item)return;try{await API.patch(`/bucket-list/${id}`,{completed:!Boolean(item.completed)});await load();}catch(error){toast(error.message,'error');}}
function edit(id){const item=items.find(entry=>entry.id===id);if(!item)return;const dialog=modal({title:'Edit a little plan',confirmLabel:'Save changes',content:`<form id="edit-bucket-form" class="stack-form"><label>Title<input name="title" maxlength="140" required value="${escapeHTML(item.title)}"></label><label>Description<textarea name="description" maxlength="1000" rows="3">${escapeHTML(item.description||'')}</textarea></label></form>`,onConfirm:async()=>{await API.patch(`/bucket-list/${id}`,Object.fromEntries(new FormData(dialog.querySelector('#edit-bucket-form'))));toast('Plan updated.','success');await load();return true;}});}
async function remove(id){if(!confirmAction('Remove this idea from the list?'))return;try{await API.delete(`/bucket-list/${id}`);toast('Plan removed.','success');await load();}catch(error){toast(error.message,'error');}}
load();

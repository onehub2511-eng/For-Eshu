import { API } from '../api.js';
import { escapeHTML, formatDate, emptyState } from './ui.js';
const sky = document.querySelector('#constellation'); const empty = document.querySelector('#constellation-empty');
const detail = document.querySelector('#star-detail'); const count = document.querySelector('#star-count');
function hash(value) { let h=2166136261; for(let i=0;i<value.length;i++){h^=value.charCodeAt(i);h=Math.imul(h,16777619);} return h>>>0; }
async function load() {
  try {
    const {data} = await API.get('/memories'); const items = data.items;
    count.textContent = `${items.length} star${items.length===1?'':'s'}`;
    if (!items.length) { empty.hidden=false; return; }
    empty.hidden=true;
    items.forEach((item,index)=>{
      const h=hash(item.id); const x=8+(h%840)/10; const y=10+((h>>>8)%690)/10; const size=3+(h%4);
      const star=document.createElement('button'); star.className='constellation-star'; star.style.left=`${Math.min(x,94)}%`; star.style.top=`${Math.min(y,88)}%`; star.style.setProperty('--star-size',`${size}px`); star.setAttribute('aria-label',`Memory: ${item.title}`); star.title=item.title; star.innerHTML='<span></span>';
      star.addEventListener('click',()=>{
        sky.querySelectorAll('.constellation-star').forEach(el=>el.classList.remove('is-selected')); star.classList.add('is-selected');
        detail.innerHTML=`<p class="eyebrow">A SAVED MOMENT</p><h2>${escapeHTML(item.title)}</h2><p class="body-muted">${formatDate(item.memory_date)} · ${escapeHTML(item.category)}</p><p>${escapeHTML(item.description||'No description added.')}</p>${item.has_photo?`<img class="star-detail__photo" src="${API.imageUrl(item.id)}" crossorigin="use-credentials" alt="${escapeHTML(item.title)}">`:''}`;
      }); sky.append(star);
    });
  } catch(error) { empty.hidden=false; empty.innerHTML=`<span>✧</span><p>${escapeHTML(error.message)}</p>`; }
}
load();

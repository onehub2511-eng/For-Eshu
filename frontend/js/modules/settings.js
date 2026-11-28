import { setAmbientSound } from './ambient.js';
import { API } from '../api.js';
import { toast, confirmAction } from './ui.js';
const theme=document.querySelector('#theme-setting'); const font=document.querySelector('#font-setting');
const motion=document.querySelector('#motion-setting'); const sound=document.querySelector('#sound-setting');
const storedTheme=localStorage.getItem('for-eshu-theme')||'dark'; theme.value=storedTheme;
font.value=localStorage.getItem('for-eshu-font-scale')||'1'; motion.checked=localStorage.getItem('for-eshu-reduced-motion')==='true'; sound.checked=localStorage.getItem('for-eshu-sound')==='true';
function applyTheme(){if(theme.value==='light')document.documentElement.dataset.theme='light';else delete document.documentElement.dataset.theme;localStorage.setItem('for-eshu-theme',theme.value);}
function applyFont(){document.documentElement.style.setProperty('--font-scale',font.value);localStorage.setItem('for-eshu-font-scale',font.value);}
function applyMotion(){document.documentElement.classList.toggle('reduce-motion',motion.checked);localStorage.setItem('for-eshu-reduced-motion',String(motion.checked));}
theme.addEventListener('change',applyTheme); font.addEventListener('change',applyFont); motion.addEventListener('change',applyMotion); sound.addEventListener('change',async()=>{localStorage.setItem('for-eshu-sound',String(sound.checked));try{await setAmbientSound(sound.checked);toast(sound.checked?'Soft ambient sound enabled for this visit.':'Ambient sound turned off.','success');}catch(error){sound.checked=false;localStorage.setItem('for-eshu-sound','false');toast(error.message,'error');}});
API.me().then(({data})=>document.querySelector('#account-name').textContent=data.user.username).catch(error=>document.querySelector('#account-name').textContent=error.message);
document.querySelector('#sign-out')?.addEventListener('click',async event=>{const button=event.currentTarget;button.disabled=true;try{await API.logout();location.href='/login.html';}catch(error){toast(error.message,'error');button.disabled=false;}});
document.querySelector('#clear-data')?.addEventListener('click',async event=>{
  if(!confirmAction('This permanently deletes your notes, mood entries, bucket list, saved memories, gallery uploads, music items and opening history for this account. Continue?'))return;
  const button=event.currentTarget;button.disabled=true;
  try{await API.delete('/account/data');toast('Your saved content has been cleared.','success');setTimeout(()=>location.href='/slides/02-home.html',900);}
  catch(error){toast(error.message,'error');button.disabled=false;}
});

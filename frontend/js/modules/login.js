import { API } from '../api.js';
const form=document.querySelector('#login-form'); const status=document.querySelector('#login-status'); const button=form?.querySelector('button[type="submit"]');
form?.addEventListener('submit',async event=>{
  event.preventDefault(); if(!form.reportValidity())return;
  button.disabled=true; button.textContent='Signing in…'; status.textContent='';
  const values=Object.fromEntries(new FormData(form));
  try{await API.login(values);location.href='/slides/02-home.html';}
  catch(error){status.textContent=error.message;status.className='form-status form-status--error';button.disabled=false;button.textContent='Step inside';}
});

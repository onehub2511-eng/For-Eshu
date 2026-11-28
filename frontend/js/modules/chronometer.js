const start = new Date('2026-11-27T20:17:00+05:30').getTime();
const nodes = { days: document.querySelector('#days'), hours: document.querySelector('#hours'), minutes: document.querySelector('#minutes'), seconds: document.querySelector('#seconds') };
const formatter = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dateText = document.querySelector('.moment-date p');
if (dateText) dateText.textContent = formatter.format(start).toUpperCase();
function update() {
  let elapsed = Math.max(0, Math.floor((Date.now() - start) / 1000));
  const days = Math.floor(elapsed / 86400); elapsed %= 86400;
  const hours = Math.floor(elapsed / 3600); elapsed %= 3600;
  const minutes = Math.floor(elapsed / 60); const seconds = elapsed % 60;
  nodes.days.textContent = String(days).padStart(2,'0');
  nodes.hours.textContent = String(hours).padStart(2,'0');
  nodes.minutes.textContent = String(minutes).padStart(2,'0');
  nodes.seconds.textContent = String(seconds).padStart(2,'0');
}
update();
let interval = setInterval(update, 1000);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearInterval(interval); else { update(); interval = setInterval(update,1000); } });

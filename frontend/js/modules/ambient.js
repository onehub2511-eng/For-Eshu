let context = null;
let oscillators = [];
let master = null;

export async function setAmbientSound(enabled) {
  if (!enabled) {
    if (context && master) {
      const current = context.currentTime;
      master.gain.cancelScheduledValues(current);
      master.gain.setTargetAtTime(0, current, 0.12);
      const oldContext = context;
      setTimeout(() => { oldContext.close().catch(() => {}); }, 700);
    }
    context = null; master = null; oscillators = [];
    return;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) throw new Error('Ambient sound is not supported in this browser.');
  if (context) return;
  context = new AudioContextClass();
  if (context.state === 'suspended') await context.resume();
  master = context.createGain(); master.gain.value = 0.0001; master.connect(context.destination);
  const filter = context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700; filter.connect(master);
  [174.61, 220].forEach((frequency, index) => {
    const oscillator = context.createOscillator(); const gain = context.createGain();
    oscillator.type = index ? 'sine' : 'triangle'; oscillator.frequency.value = frequency;
    gain.gain.value = index ? 0.25 : 0.18; oscillator.connect(gain); gain.connect(filter); oscillator.start(); oscillators.push(oscillator);
  });
  master.gain.setTargetAtTime(0.018, context.currentTime, 0.8);
}

/* 17 dic: sonidos de los objetos del cuarto, hechos con Web Audio (sin archivos que descargar).
   Ruido filtrado para el papel, chasquidos cortos para el lacre, clic y crujido para la aguja del tocadiscos y un toque suave para las fotos.
   Suenan bajito y solo después de que la persona tocó la pantalla (los navegadores no dejan sonar antes). En Android se suma una vibración corta;
   el iPhone no permite vibrar desde una página web. Se apagan con localStorage['cs-sin-sonido'] = '1'. */
let C = null, R = null;
const apagado = () => { try { return localStorage.getItem('cs-sin-sonido') === '1'; } catch (e) { return false; } };
const ctx = () => {
  if (C) return C;
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
  C = new A();
  const n = C.sampleRate * 2; R = C.createBuffer(1, n, C.sampleRate); const d = R.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return C;
};
if (typeof window !== 'undefined') {
  const abrir = () => { const c = ctx(); if (c && c.state === 'suspended') c.resume().catch(() => {}); };
  addEventListener('pointerdown', abrir, { passive: true }); addEventListener('keydown', abrir);
}
const listo = () => { if (apagado() || document.hidden) return null; const c = ctx(); return c && c.state === 'running' ? c : null; };
/* un trozo de ruido con filtro y envolvente: la pieza de todos los sonidos */
const grano = (c, t, dur, vol, tipo, f, q = 0.8, f2) => {
  const s = c.createBufferSource(); s.buffer = R; s.playbackRate.value = 0.8 + Math.random() * 0.4;
  const fl = c.createBiquadFilter(); fl.type = tipo; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.012, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(c.destination); s.start(t, Math.random() * 1.5, dur + 0.05);
};
const tono = (c, t, dur, vol, f1, f2) => {
  const o = c.createOscillator(); o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
};
export const vibrar = p => { try { if (!apagado() && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
/* papel: roce de una hoja que se desdobla (8 a 12 granos de ruido agudo, cada uno más corto o más largo) */
export const papel = (vol = 0.16, largo = 0.5) => { const c = listo(); if (!c) return; let t = c.currentTime + 0.01; const fin = t + largo;
  while (t < fin) { const d = 0.025 + Math.random() * 0.07; grano(c, t, d, vol * (0.4 + Math.random() * 0.6), 'bandpass', 2400 + Math.random() * 3500, 0.7); t += d * (0.45 + Math.random() * 0.6); } };
/* lacre: 3 chasquidos secos y un golpe grave cuando se parte el sello */
export const lacre = () => { const c = listo(); if (!c) return; const t = c.currentTime + 0.01;
  [0, 0.045, 0.11].forEach((dt, i) => grano(c, t + dt, 0.018 + i * 0.008, 0.5 - i * 0.12, 'highpass', 1600 + i * 500, 0.9));
  tono(c, t, 0.09, 0.22, 160, 55); vibrar([12, 30, 18]); };
/* aguja: el clic al bajar y medio segundo de crujido de vinilo */
export const aguja = () => { const c = listo(); if (!c) return; const t = c.currentTime + 0.01;
  grano(c, t, 0.012, 0.35, 'bandpass', 3200, 1.2); tono(c, t, 0.05, 0.12, 90, 50);
  for (let k = 0; k < 26; k++) grano(c, t + 0.08 + Math.random() * 1.3, 0.004 + Math.random() * 0.004, 0.05 + Math.random() * 0.1, 'highpass', 2500, 0.7);
  vibrar(10); };
/* foto: un toque suave de cartulina al caer o pasar */
export const foto = (vol = 0.1) => { const c = listo(); if (!c) return; const t = c.currentTime + 0.01;
  grano(c, t, 0.045, vol, 'lowpass', 1400, 0.6, 500); tono(c, t, 0.04, vol * 0.6, 240, 120); vibrar(6); };

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { crearCaminos, crearPersonaje } from './personaje.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { HorizontalTiltShiftShader } from 'three/examples/jsm/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/examples/jsm/shaders/VerticalTiltShiftShader.js';
import { crearRegalo3D } from './sentido3d.js';
/* ---------- datos ---------- */
export const PASOS = [
  { t: 'Nuestro rincón', x: 'Pasa, este lugar lo armé pensando en ti. Lo que brilla en dorado se puede tocar.', b: null },
  { t: 'Un corazón que late', x: 'Tócalo y verás lo que pasa cuando piensas en mí.', b: ['Tocar el corazón', 'corazon'] },
  { t: 'Una carta sobre la mesa', x: 'La dejé ahí para que la abrieras con calma.', b: ['Abrir la carta', 'carta'] },
  { t: 'Nuestra canción', x: 'Baja la aguja y sube el volumen.', b: ['Poner el disco', 'disco'] },
  { t: 'El corcho de los recuerdos', x: 'Cada foto tiene su historia. Toca una.', b: ['Ver un recuerdo', 'foto0'] },
  { t: 'El frasco de notitas', x: 'Saca una cuando me extrañes.', b: ['Sacar una notita', 'frasco'] },
  { t: 'Vuelve cuando quieras', x: 'Este rincón siempre va a estar aquí para ti.', b: null },
];
export const VISTAS = [
  [[0, 3.6, 11], [0, 2.2, -2]],
  [[1.0, 2.8, 3.4], [1.2, 2.2, -1.6]],
  [[-1.8, 2.5, 3.0], [-1.8, 0.95, 0.6]],
  [[3.4, 2.2, 1.9], [4.2, 1.0, -0.5]],
  [[-3.6, 2.7, 0.9], [-6.9, 2.5, 0.4]],
  [[2.3, 1.9, 4.2], [2.8, 1.2, 1.6]],
  [[0, 3.8, 10], [0, 2.4, -3]],
];
export const RECUERDOS = [
  { t: 'El sur', h: 'Octubre. Amanecer en el lago, sin señal y felices.', c: ['#8fa0d8', '#f4c0c2', '#ffdcb2'] },
  { t: 'Tu cumpleaños', h: 'Agosto. Las velas no querían apagarse y nos reímos hasta llorar.', c: ['#4a2d6e', '#d2607e', '#ffd59a'] },
  { t: 'El mar', h: 'Enero. Llegamos tarde al atardecer y nos quedamos hasta la primera estrella.', c: ['#5b3a7a', '#ff9e6b', '#ffd59a'] },
  { t: 'Acampar', h: 'Marzo. Se nos apagó el fuego tres veces y vimos cinco estrellas fugaces.', c: ['#0b1033', '#3a2a5e', '#ffb352'] },
  { t: 'El café', h: 'Junio. Llovía tanto que pedimos otro café, y otro, y otro.', c: ['#8e9db8', '#d3d9e2', '#c3163f'] },
];
export const MENSAJES = [
  'Gracias por reírte de mis chistes malos, incluso los que repito.', 'Me gusta cómo cuentas las cosas, como si todo fuera una aventura.', 'Eres la primera persona a la que le quiero contar todo.',
  'Contigo hasta hacer la fila del banco es entretenido.', 'Admiro lo valiente que eres, aunque tú no lo veas.', 'Gracias por cuidarme cuando ni yo sabía que lo necesitaba.',
  'Tu risa es mi canción favorita.', 'Me encanta que pienses distinto a mí y me hagas cambiar de idea.', 'Prometo seguir aprendiendo a hacer tu café como te gusta.',
  'Eres mi lugar seguro.', 'Gracias por los domingos lentos.', 'Contigo aprendí que no hay que tener todo resuelto para ser feliz.',
  'Me gusta quién soy cuando estoy contigo.', 'Todavía me pongo nervioso cuando llegas.', 'Gracias por quedarte en los días grises.',
  'Quiero conocer contigo todos los lugares de la lista.', 'Eres mi mejor decisión.', 'Me haces bien, así de simple.',
  'Cada vez que dudo, pienso en ti y se me pasa.', 'Este es el libro número veinte: todavía me quedan mil cosas por decirte.',
];
export const NOTAS = ['Vale por un abrazo largo, de esos sin apuro.', 'Me encanta cómo arrugas la nariz cuando te ríes.', 'Gracias por quedarte cuando era difícil.', 'Nuestro próximo viaje lo eliges tú.', 'Eres mi lugar favorito, en cualquier parte.'];

/* ---------- música ---------- */
const MELODIA = [0, 4, 7, 12, 11, 7, 4, 7, 9, 5, 0, 5, 7, 4, 2, 4, 0, 4, 7, 12, 14, 12, 11, 7, 9, 12, 5, 9, 7, 4, 2, 0];
export function cajaDeMusica() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const ac = new AC(), sal = ac.createGain(); sal.gain.value = 0.5;
  const eco = ac.createDelay(); eco.delayTime.value = 0.27; const fb = ac.createGain(); fb.gain.value = 0.3;
  eco.connect(fb); fb.connect(eco); eco.connect(sal); sal.connect(ac.destination);
  const nota = (s, t, v) => {
    const f = 523.25 * Math.pow(2, s / 12);
    [[f, 'sine', v], [f * 2, 'triangle', v * 0.18]].forEach(([fr, ti, vv]) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = ti; o.frequency.value = fr;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vv, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.8);
      o.connect(g); g.connect(sal); g.connect(eco); o.start(t); o.stop(t + 1.9);
    });
  };
  let i = 0, prox = 0, timer = null;
  return {
    play() { ac.resume(); prox = ac.currentTime + 0.1; timer = setInterval(() => { while (prox < ac.currentTime + 0.3) { nota(MELODIA[i % MELODIA.length], prox, 0.16); if (i % 8 === 0) nota(-12 - (i / 8 % 2) * 5, prox, 0.1); i++; prox += 0.34; } }, 60); },
    stop() { clearInterval(timer); },
  };
}

/* ---------- texturas ---------- */
function lienzo(w, h, dibujar) { const c = document.createElement('canvas'); c.width = w; c.height = h; dibujar(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
/* ===== 4 dic: rincón de prueba "menos geométrico" (mueble, tocadiscos y reloj) =====
   Madera con veta y relieve dibujados en un canvas (no pesa nada), reflejos de un cuarto virtual (RoomEnvironment,
   solo en estos materiales) y sombras de contacto suaves pintadas en un plano. Todo se calcula UNA vez, no en cada cuadro. */
const rnd = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(7);
function texMadera(base, oscuro, { vetas = 70, nudos = 2, giro = false } = {}) {
  const dibujar = (x, w, h, relieve) => {
    x.fillStyle = relieve ? '#808080' : base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < vetas; i++) {
      const y0 = rnd() * h, amp = 2 + rnd() * 7, fr = 0.004 + rnd() * 0.01, fase = rnd() * 9;
      x.strokeStyle = relieve ? `rgba(0,0,0,${0.08 + rnd() * 0.18})` : oscuro; x.globalAlpha = relieve ? 1 : 0.05 + rnd() * 0.12; x.lineWidth = 0.5 + rnd() * 1.6;
      x.beginPath(); for (let px = 0; px <= w; px += 8) { const py = y0 + Math.sin(px * fr + fase) * amp + Math.sin(px * fr * 3.1) * amp * 0.25; px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    }
    for (let k = 0; k < nudos; k++) { const cx = rnd() * w, cy = rnd() * h; for (let r = 3; r < 26; r += 3) { x.globalAlpha = relieve ? 0.25 : 0.12; x.strokeStyle = relieve ? '#000' : oscuro; x.lineWidth = 1.2; x.beginPath(); x.ellipse(cx, cy, r * 2.4, r, 0, 0, 7); x.stroke(); } }
    x.globalAlpha = 1;
  };
  const mk = rel => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); if (giro) { x.translate(512, 0); x.rotate(Math.PI / 2); } dibujar(x, 512, 256, rel); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (!rel) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: mk(false), bumpMap: mk(true) };
}
let ENV = null;
/* copias doradas de cada material (para ponerles también las texturas que llegan después) */
const COPIAS = new WeakMap(); const copias = m => COPIAS.get(m) || (COPIAS.set(m, []), COPIAS.get(m));
function entorno(ren) { if (!ENV) { const pm = new THREE.PMREMGenerator(ren); ENV = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); } return ENV; }
const sombraContacto = (w, h, fuerza = 0.35) => {
  const t = lienzo(256, 256, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, `rgba(40,20,10,${fuerza})`); g.addColorStop(0.55, `rgba(40,20,10,${fuerza * 0.45})`); g.addColorStop(1, 'rgba(40,20,10,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
};
const texPiso = () => {
  const t = lienzo(512, 512, (x, w) => {
    x.fillStyle = '#d9b48c'; x.fillRect(0, 0, w, w);
    const L = 128, A = 32;
    for (let j = -2; j < 20; j++) for (let i = -2; i < 10; i++) {
      const izq = i % 2 === 0; x.save(); x.translate(i * 64, j * 32 + (izq ? 0 : 32));
      x.rotate(izq ? Math.PI / 4 : -Math.PI / 4);
      const l = 72 + Math.random() * 14; x.fillStyle = `hsl(30,${42 + Math.random() * 10}%,${l}%)`;
      x.fillRect(0, 0, L * 0.71, A * 0.71); x.strokeStyle = 'rgba(120,80,40,.25)'; x.lineWidth = 1.5; x.strokeRect(0, 0, L * 0.71, A * 0.71); x.restore();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 7); return t;
};
const texCielo = () => lienzo(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7fb8e8'); g.addColorStop(0.6, '#cfe6f5'); g.addColorStop(1, '#fdeedd'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
const texCuadro = c => lienzo(512, 384, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, c[0]); g.addColorStop(0.62, c[1]); g.addColorStop(1, c[2]);
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  const s = x.createRadialGradient(330, 200, 4, 330, 200, 140); s.addColorStop(0, 'rgba(255,248,220,.95)'); s.addColorStop(0.18, 'rgba(255,230,170,.7)'); s.addColorStop(1, 'rgba(255,200,140,0)');
  x.fillStyle = s; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(60 + i * 100, 60 + (i % 2) * 30, 50, 10, 0, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(60,40,80,.45)'; x.beginPath(); x.moveTo(0, 260); x.quadraticCurveTo(140, 190, 280, 240); x.quadraticCurveTo(400, 280, 512, 230); x.lineTo(512, 384); x.lineTo(0, 384); x.fill();
  x.fillStyle = 'rgba(30,20,45,.6)'; x.beginPath(); x.moveTo(0, 320); x.quadraticCurveTo(200, 280, 512, 330); x.lineTo(512, 384); x.lineTo(0, 384); x.fill();
  x.fillStyle = '#2a1830'; [[150, 300], [175, 298]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b - 34, 7, 0, 7); x.fill(); x.fillRect(a - 7, b - 26, 14, 30); });
});
const texFoto = c => lienzo(256, 300, (x, w, h) => {
  x.fillStyle = '#fdfaf3'; x.fillRect(0, 0, w, h);
  const g = x.createLinearGradient(0, 14, 0, 220); g.addColorStop(0, c[0]); g.addColorStop(0.7, c[1]); g.addColorStop(1, c[2]);
  x.fillStyle = g; x.fillRect(14, 14, w - 28, 210);
  x.fillStyle = 'rgba(255,245,220,.9)'; x.beginPath(); x.arc(170, 150, 22, 0, 7); x.fill();
  x.fillStyle = 'rgba(30,20,50,.55)'; x.beginPath(); x.moveTo(14, 224); x.quadraticCurveTo(110, 160, 242, 200); x.lineTo(242, 224); x.fill();
  x.fillStyle = '#3b1a1a'; x.font = '700 30px Caveat, cursive'; x.textAlign = 'center'; x.fillText('', w / 2, 268);
});
const texBrillo = () => lienzo(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,248,210,1)'); g.addColorStop(0.3, 'rgba(255,220,130,.7)'); g.addColorStop(1, 'rgba(255,200,100,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });

/* ---------- escena ---------- */
/* Madrugada 04:00–07:59 · Día 08:00–15:59 · Tarde 16:00–19:59 · Noche 20:00–03:59 */
export const momentoDeHora = (h = new Date().getHours()) => (h >= 4 && h < 8 ? 'madrugada' : h >= 8 && h < 16 ? 'manana' : h >= 16 && h < 20 ? 'tarde' : 'noche');
/* la ventana del mar muestra la hora contraria a la del cuarto */
/* el sol sale por la cordillera (madrugada) y se pone en el mar (tarde): para que no haya dos soles,
   la ventana del mar muestra la tarde mientras el sol se pone y la noche mientras sale */
const OPUESTO = { manana: 'noche', noche: 'manana', tarde: 'tarde', madrugada: 'noche' };
/* avance del sol dentro de un tramo de horas (0 al empezar, 1 al terminar); ?sol=0.5 lo fija para probar */
const avanceSol = (ini, fin) => { try { const q = new URLSearchParams(location.search).get('sol'); if (q !== null && q !== '') return Math.max(0, Math.min(1, +q)); } catch (e) {} const d = new Date(), h = d.getHours() + d.getMinutes() / 60; return Math.max(0, Math.min(1, (h - ini) / (fin - ini))); };
const MOMENTOS = {
  manana: { cielo: ['#2f6fd0', '#6aa6e6', '#bcdcf6'], sol: ['#fff2da', 3.2, [-8, 8, -14]], hemi: ['#fff3e6', '#d4ae86', 1.0], fondo: '#f6e6d6', expo: 0.98, nube: 0.55, lamp: 0, estrellas: 0, env: 0.3, vent: ['#e4eeff', 2.2], bloom: 0.15 },
  tarde: { cielo: ['#7fa2d8', '#f6c49a', '#ffd6a0'], sol: ['#ffcf8f', 3.6, [9, 5.5, -14]], hemi: ['#ffe2c4', '#c99a6b', 0.85], fondo: '#f3dcc6', expo: 1.0, nube: 0.45, lamp: 0.25, estrellas: 0, env: 0.28, vent: ['#ffc48a', 2.2], bloom: 0.22 },
  noche: { cielo: ['#070b26', '#24184a', '#5a2e5e'], sol: ['#a9b8ff', 0.75, [-4, 9, -14]], hemi: ['#5a6494', '#3a2a30', 0.42], fondo: '#1c1630', expo: 0.95, nube: 0.08, lamp: 1, estrellas: 1, env: 0.1, vent: ['#6d7fe0', 1.1], bloom: 0.55 },
  madrugada: { cielo: ['#04061a', '#121a40', '#3a3058'], sol: ['#8ea2ff', 0.5, [4, 9, -14]], hemi: ['#3c4878', '#22202c', 0.3], fondo: '#12142a', expo: 0.9, nube: 0.04, lamp: 0.55, estrellas: 1, env: 0.08, vent: ['#5c6cc4', 0.8], bloom: 0.5 },
};
const texCieloM = (c, est, nube = 0) => lienzo(512, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, c[0]); g.addColorStop(0.62, c[1]); g.addColorStop(1, c[2]); x.fillStyle = g; x.fillRect(0, 0, w, h);
  /* nubes suaves pintadas en el cielo (muchas manchas difusas alargadas); de noche casi no se ven */
  if (nube > 0.06) { let sm = 7; const r = () => (sm = (sm * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 14; k++) { const cx = r() * w, cy = h * (0.18 + r() * 0.42), an = 40 + r() * 90;
      for (let q = 0; q < 16; q++) { const px = cx + (r() - 0.5) * an * 1.6, py = cy + (r() - 0.5) * an * 0.25, rad = an * (0.25 + r() * 0.35);
        const gr = x.createRadialGradient(px, py, 0, px, py, rad); gr.addColorStop(0, `rgba(255,255,255,${0.16 * nube})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        x.save(); x.translate(px, py); x.scale(1, 0.38); x.translate(-px, -py); x.fillStyle = gr; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); x.restore(); } } }
  if (est) for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.7})`; const r = Math.random() * 1.1 + 0.2; x.beginPath(); x.arc(Math.random() * w, Math.random() * h * 0.7, r, 0, 7); x.fill(); }
});
/* vista al mar: cielo + mar con reflejo del sol o la luna */
const texMar = (M, puesta = null) => lienzo(1024, 512, (x, w, h) => {
  const hz = h * 0.56, noche = !!M.estrellas;
  const g = x.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, M.cielo[0]); g.addColorStop(0.7, M.cielo[1]); g.addColorStop(1, M.cielo[2]); x.fillStyle = g; x.fillRect(0, 0, w, hz);
  if (noche) for (let i = 0; i < 220; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.7})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * hz * 0.85, Math.random() * 1.2 + 0.2, 0, 7); x.fill(); }
  const sx = puesta != null ? w * 0.5 : w * 0.62, sr = noche ? 26 : 46, sy = puesta != null ? hz - 170 + 205 * puesta : hz - (noche ? 120 : 70);
  if (puesta != null) { const rb = x.createLinearGradient(0, hz * 0.4, 0, hz); rb.addColorStop(0, 'rgba(255,140,90,0)'); rb.addColorStop(1, `rgba(255,120,70,${0.25 + 0.45 * puesta})`); x.fillStyle = rb; x.fillRect(0, 0, w, hz); }
  const halo = x.createRadialGradient(sx, sy, 0, sx, sy, sr * 4); halo.addColorStop(0, noche ? 'rgba(220,230,255,.55)' : 'rgba(255,236,190,.8)'); halo.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = halo; x.fillRect(0, 0, w, hz);
  x.fillStyle = noche ? '#eef2ff' : puesta != null ? `rgb(255,${Math.round(220 - 90 * puesta)},${Math.round(150 - 90 * puesta)})` : '#fff3d6'; x.beginPath(); x.arc(sx, sy, sr, 0, 7); x.fill();
  const m = x.createLinearGradient(0, hz, 0, h); m.addColorStop(0, noche ? '#27325e' : '#5fa7cf'); m.addColorStop(1, noche ? '#0a0f2a' : '#1f5f8f'); x.fillStyle = m; x.fillRect(0, hz, w, h - hz);
  for (let y = hz + 2; y < h; y += 3) { const a = (y - hz) / (h - hz), ancho = 30 + a * 160; x.fillStyle = noche ? `rgba(220,230,255,${0.35 - a * 0.25})` : `rgba(255,240,200,${0.55 - a * 0.35})`; x.fillRect(sx - ancho / 2 + Math.sin(y * 0.7) * 10 * a, y, ancho * (0.4 + Math.random() * 0.6), 1.2); }
  x.fillStyle = noche ? 'rgba(180,190,230,.25)' : 'rgba(255,255,255,.55)'; x.fillRect(0, hz - 1, w, 2);
});
/* tela de la persiana: lino; con datos, el Wrapped impreso */
const texPersiana = (info) => lienzo(512, 656, (x, w, h) => {
  x.fillStyle = '#f1e6d2'; x.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) { x.fillStyle = `rgba(120,90,60,${0.03 + Math.random() * 0.03})`; x.fillRect(0, y, w, 1); }
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(120,90,60,${Math.random() * 0.05})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
  x.strokeStyle = 'rgba(195,22,63,.35)'; x.setLineDash([6, 6]); x.lineWidth = 2; x.strokeRect(22, 22, w - 44, h - 44); x.setLineDash([]);
  x.textAlign = 'center'; x.fillStyle = '#8e0d2c';
  if (!info) { x.font = '700 64px serif'; x.fillText('♥', w / 2, h - 90); return; }
  x.font = '700 40px Arima, Georgia, serif'; x.fillText('Nuestro Wrapped', w / 2, 92);
  x.font = '600 20px Mulish, sans-serif'; x.fillStyle = '#5a3a40'; x.fillText(info.sub || '', w / 2, 126);
  x.fillStyle = '#c3163f'; x.font = '800 118px Arima, Georgia, serif'; x.fillText(info.grande || '', w / 2, 258);
  x.fillStyle = '#3b0a1c'; x.font = '700 26px Mulish, sans-serif'; x.fillText(info.grandeT || '', w / 2, 298);
  (info.filas || []).slice(0, 4).forEach((f, i) => { const y = 370 + i * 62; x.fillStyle = '#c3163f'; x.font = '800 38px Arima, Georgia, serif'; x.textAlign = 'right'; x.fillText(f[0], 196, y); x.fillStyle = '#3b0a1c'; x.font = '600 19px Mulish, sans-serif'; x.textAlign = 'left'; x.fillText(f[1], 214, y - 4); });
  x.textAlign = 'center'; x.fillStyle = '#8e0d2c'; x.font = '700 22px Mulish, sans-serif'; x.fillText('Toca la persiana para ver la historia', w / 2, h - 52);
});
export function crearEscena(canvas, avisar, opts = {}) {
  const movil = Math.min(window.innerWidth, window.innerHeight) < 700;
  /* 20 dic, prueba de Joan: estilo maqueta (luz más cálida, colores más vivos y desenfoque arriba y abajo, como una foto de maqueta).
     ?estilo=normal lo apaga para comparar */
  const MAQ = !/[?&]estilo=normal/.test(location.search);
  /* ambiente de temporada del regalo (datos.temporada): navidad o verano. ?temporada=navidad|verano lo fuerza para probar */
  const TEMP = (() => { try { const q = new URLSearchParams(location.search).get('temporada'); if (q === 'navidad' || q === 'verano') return q; } catch (e) {} return ['navidad', 'verano'].includes(opts.temporada) ? opts.temporada : ''; })();
  /* modo estudio (?estudio=tv): saca una foto con fondo transparente de un solo objeto, para las láminas del editor */
  const EST = (() => { const t = new URLSearchParams(location.search).get('estudio'); return t ? { tag: t, n: 0, t0: performance.now(), giro: +(new URLSearchParams(location.search).get('giro') || 0.45) } : null; })();
  const ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: !!EST, preserveDrawingBuffer: !!EST });
  /* en el celular: menos píxeles (1,3× se ve igual de nítido en una pantalla chica) y sombras más simples, para que no se caliente */
  ren.setPixelRatio(Math.min(window.devicePixelRatio, movil ? 1.3 : 2));
  ren.shadowMap.enabled = true; ren.shadowMap.type = movil ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05; ren.outputColorSpace = THREE.SRGBColorSpace;
  const esc = new THREE.Scene(); esc.background = new THREE.Color('#f6e6d6'); esc.fog = new THREE.Fog('#f6e6d6', 18, 36);
  /* luz del entorno (IBL): todos los materiales reciben un poco de luz rebotada y reflejos suaves; su fuerza cambia con la hora */
  esc.environment = entorno(ren); esc.environmentIntensity = 0.4;
  /* cada objeto queda marcado con su estación (userData.est) para poder apagarlo desde el editor */
  let tag = null; const escAdd = esc.add.bind(esc); esc.add = (...o) => { if (tag) o.forEach(x => { x.userData.est = tag; }); return escAdd(...o); };
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 220); /* lejos: el paisaje de afuera llega a z −95 */

  const mat = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
  const add = (g, m, p, opts = {}) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.castShadow = opts.cast !== false; o.receiveShadow = true; if (opts.rot) o.rotation.set(...opts.rot); esc.add(o); return o; };
  const R = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 4, r);

  /* luz */
  const hemi = new THREE.HemisphereLight('#fff3e6', '#d4ae86', 1.25); esc.add(hemi);
  const sol = new THREE.DirectionalLight('#fff0d4', 3.4); sol.position.set(-3, 9, -14); sol.target.position.set(0, 0, 0);
  sol.castShadow = true; sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02; if (MAQ) sol.shadow.radius = 4; /* sombras más suaves */
  esc.add(sol, sol.target);
  const relleno = new THREE.DirectionalLight('#ffd9c7', 0.6); relleno.position.set(5, 6, 8); esc.add(relleno);
  /* luz que entra por las ventanas (luces de área): una para las tres ventanas del fondo y otra para el ventanal del mar.
     Su color y fuerza dependen de lo que se ve afuera (día, atardecer o noche) */
  RectAreaLightUniformsLib.init();
  const luzFondo = new THREE.RectAreaLight('#e4eeff', 4, 11, 3.6); luzFondo.position.set(0, 3.4, -4.95); luzFondo.lookAt(0, 3.4, 5); esc.add(luzFondo);
  const luzMar = new THREE.RectAreaLight('#e4eeff', 4, 3.4, 4.4); luzMar.position.set(0, 3.4, 16.1); luzMar.lookAt(0, 3.4, 0); esc.add(luzMar);
  const luzGuirnalda = new THREE.PointLight('#ffc27a', 0, 7, 1.8); luzGuirnalda.position.set(0, 5.6, 15.6); esc.add(luzGuirnalda);

  /* cuarto */
  /* 4 dic: modelos 3D reales (prueba). Las plantas y el florero se dibujan primero con figuras simples y,
     cuando llega el modelo (.glb comprimido, en /modelos/), se reemplazan. Si el modelo no carga, quedan las simples. */
  const PLANTAS = [];
  const cargador = new GLTFLoader(); cargador.setMeshoptDecoder(MeshoptDecoder);
  const modelos = {}; /* estilo maqueta: sin los modelos realistas (madera oscura, texturas de foto); se quedan las piezas dibujadas, redondeadas y de colores */
  const modelo = url => MAQ ? Promise.reject(new Error('maqueta')) : modelos[url] || (modelos[url] = new Promise((ok, mal) => cargador.load(url, g => ok(g.scene), undefined, mal)));
  /* deja un modelo listo: sombras, reflejos y SIN recibir toques (los toques los siguen recibiendo las piezas simples, ahora invisibles) */
  const prepararModelo = (o, esconder = []) => o.traverse(n => { if (!n.isMesh) return; n.castShadow = true; n.receiveShadow = true; n.raycast = () => {};
    const ms = Array.isArray(n.material) ? n.material : [n.material];
    if (ms.some(q => esconder.some(e => (q.name || '').includes(e) || (n.name || '').includes(e)))) { n.visible = false; return; }
    ms.forEach(q => { if (ENV) { q.envMap = ENV; q.envMapIntensity = 0.5; } }); }); /* los modelos llevan su propio reflejo fijo: con poca luz del entorno, lo metálico se veía negro */
  /* esconde lo simple sin quitarle los toques: el material queda invisible, pero la pieza sigue ahí para el clic y el brillo */
  const invisible = x => x.traverse(n => { if (!n.isMesh) return; n.castShadow = false;
    n.material = Array.isArray(n.material) ? n.material.map(q => { const c = q.clone(); c.visible = false; return c; }) : Object.assign(n.material.clone(), { visible: false }); });
  /* vestir: pone el modelo real DENTRO de un grupo que ya existe (así hereda su posición, giro y animaciones), con el tamaño de
     las piezas de "medir", y esconde las de "ocultar". o: giro, rotX, porAncho, estirar, centrar, atras, escala, esconder */
  /* 7 dic: el modo estudio también carga los modelos reales, para que las láminas del editor muestren lo mismo que el cuarto */
  let pendEst = 0;
  const vestir = (raiz, ocultar, url, o = {}) => {
    pendEst++;
    return modelo('/modelos/' + url).finally(() => { pendEst--; }).then(m => {
      raiz.updateMatrixWorld(true); const inv = raiz.matrixWorld.clone().invert(), b = new THREE.Box3();
      (o.medir || ocultar).forEach(x => { x.updateMatrixWorld(true); x.traverse(n => { if (!n.isMesh) return; n.geometry.computeBoundingBox(); b.union(n.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, n.matrixWorld))); }); });
      const obj = m.clone(true), rot = new THREE.Group(); rot.add(obj); rot.rotation.set(o.rotX || 0, o.giro || 0, 0); rot.updateMatrixWorld(true);
      const mb = new THREE.Box3().setFromObject(rot), ms = mb.getSize(new THREE.Vector3()), mc = mb.getCenter(new THREE.Vector3()), bs = b.getSize(new THREE.Vector3()), bc = b.getCenter(new THREE.Vector3());
      const piv = new THREE.Group(); piv.add(rot);
      const k = o.porAncho ? bs.x / ms.x : bs.y / ms.y, e = o.escala || 1;
      const sc = o.estirar ? new THREE.Vector3(bs.x / ms.x, bs.y / ms.y, (bs.x / ms.x + bs.y / ms.y) / 2) : new THREE.Vector3(k * e, k * e, k * e);
      piv.scale.copy(sc);
      const y = o.centrar ? bc.y - mc.y * sc.y : b.min.y - mb.min.y * sc.y;
      const z = o.atras ? b.min.z - mb.min.z * sc.z : bc.z - mc.z * sc.z;
      piv.position.set(bc.x - mc.x * sc.x, y, z);
      prepararModelo(obj, o.esconder || []); raiz.add(piv); ocultar.forEach(invisible);
      piv.updateMatrixWorld(true); const caja = new THREE.Box3(); piv.traverse(n => { if (n.isMesh && n.visible) { n.geometry.computeBoundingBox(); caja.union(n.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, n.matrixWorld))); } });
      return { piv, caja };
    }).catch(e => { if (!MAQ) console.warn('modelo', url, e); return null; });
  };
  const ponerModelo = (m, { alto, x, y, z, giro = 0, sx = 1 }) => {
    const o = m.clone(true); const b = new THREE.Box3().setFromObject(o), t = new THREE.Vector3(); b.getSize(t);
    const k = alto / t.y; const c = new THREE.Vector3(); b.getCenter(c);
    const piv = new THREE.Group(); o.scale.set(k * sx, k, k); o.position.set(-c.x * k * sx, -b.min.y * k, -c.z * k); piv.add(o); piv.position.set(x, y, z); piv.rotation.y = giro;
    prepararModelo(o); esc.add(piv); return piv;
  };
  /* reemplazar: dibuja algo simple con fn() y, cuando llega el modelo real, lo esconde y pone el modelo en su lugar
     (mismo centro, apoyado en el mismo piso y con el alto pedido o el del dibujo simple) */
  const reemplazar = (url, fn, o = {}) => {
    const g0 = esc.children.length; fn(); const viejos = esc.children.slice(g0);
    if (EST) return;
    modelo('/modelos/' + url).then(m => {
      const b = new THREE.Box3(); viejos.forEach(v => b.expandByObject(v)); const c = new THREE.Vector3(); b.getCenter(c);
      ponerModelo(m, { alto: o.alto || (b.max.y - b.min.y) * (o.escala || 1), x: o.x ?? c.x, y: o.y ?? b.min.y, z: o.z ?? c.z, giro: o.giro || 0, sx: o.sx || 1 });
      viejos.forEach(v => { v.visible = false; });
    }).catch(() => {});
  };
  const planta = (x, z, s) => {
    const g0 = esc.children.length; PLANTAS.push({ x, z, s, desde: g0 });
    add(new THREE.CylinderGeometry(0.32 * s, 0.24 * s, 0.6 * s, 24), mat('#d9805b'), [x, 0.3 * s, z]);
    const hoja = mat('#7fae6c');
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; add(new THREE.SphereGeometry(0.28 * s, 16, 12), hoja, [x + Math.cos(a) * 0.22 * s, (0.8 + (i % 3) * 0.22) * s, z + Math.sin(a) * 0.22 * s]); }
    add(new THREE.SphereGeometry(0.32 * s, 16, 12), hoja, [x, 1.25 * s, z]);
    PLANTAS[PLANTAS.length - 1].hasta = esc.children.length;
  };

  const crema = mat('#efe2d2', 0.92), blanco = mat('#f8f1e8', 0.6), madera = mat('#c99a6b', 0.7), maderaL = mat('#8a5a3a', 0.65);
  const alfombraM = mat('#f2bcc3', 1), cojinM = mat('#f2bcc3', 1);
  const piso = add(new THREE.PlaneGeometry(16.4, 23), new THREE.MeshStandardMaterial({ map: texPiso(), roughness: 0.8 }), [0, 0, 5.2], { cast: false, rot: [-Math.PI / 2, 0, 0] });
  if (MAQ) piso.material.color.set('#f0c08e'); /* estilo maqueta: piso color miel, como en las imágenes de prueba */
  /* piso y muros reales (texturas de Poly Haven, CC0): parquet en espiga con relieve y brillo, y estuco en los muros.
     Mientras cargan se ve el piso dibujado; si no cargan, se queda ese. En estilo maqueta se queda el dibujado. */
  if (!MAQ) {
    const tl = new THREE.TextureLoader(), rep = (t, x, y, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    Promise.all(['parquet_diff', 'parquet_nor', 'parquet_rough'].map(n => tl.loadAsync('/modelos/tex/' + n + '.webp'))).then(([d, n, r]) => {
      const pm = piso.material; pm.map = rep(d, 6.5, 9, true); pm.normalMap = rep(n, 6.5, 9); pm.roughnessMap = rep(r, 6.5, 9); pm.roughness = 1; pm.normalScale.set(0.8, 0.8); pm.needsUpdate = true;
    }).catch(() => {});
    tl.loadAsync('/modelos/tex/muro_nor.webp').then(n => { [crema, blanco].forEach(m => { m.normalMap = rep(n.clone(), 0.35, 0.35); m.normalScale.set(0.6, 0.6); m.needsUpdate = true; }); }).catch(() => {});
    /* 4 dic (noche): más texturas reales. Estuco con manchitas suaves en los muros (se mezcla con su color),
       roble en los muebles dibujados y las vigas, nogal en el librero y el telescopio, bouclé en la alfombra y terciopelo en el cojín de la banca */
    /* tex: pone las texturas en el material y en sus copias doradas (las piezas que se pueden tocar usan una copia) */
    const tex = (m, f) => [m, ...copias(m)].forEach(q => { f(q); q.needsUpdate = true; });
    const cargar = (nombres, fn) => Promise.all(nombres.map(n => tl.loadAsync('/modelos/tex/' + n + '.webp'))).then(fn).catch(() => {});
    cargar(['pared_det'], ([d]) => { tex(crema, q => { q.map = rep(d, 0.3, 0.3, true); }); tex(blanco, q => { q.map = rep(d.clone(), 0.5, 0.5, true); }); });
    cargar(['roble_diff', 'roble_rough'], ([d, r]) => tex(madera, q => { q.map = rep(d, 1, 1, true); q.roughnessMap = rep(r, 1, 1); q.roughness = 1; q.color.set('#f4dcc4'); }));
    cargar(['nogal_diff', 'nogal_nor', 'nogal_rough'], ([d, n, r]) => tex(maderaL, q => { q.map = rep(d, 1, 1, true); q.normalMap = rep(n, 1, 1); q.roughnessMap = rep(r, 1, 1); q.roughness = 0.9; q.color.set('#f0d2bc'); }));
    cargar(['boucle_det', 'boucle_nor', 'boucle_rough'], ([d, n, r]) => tex(alfombraM, q => { Object.assign(q, { map: rep(d, 14, 14, true), normalMap: rep(n, 14, 14), roughnessMap: rep(r, 14, 14) }); q.normalScale.set(1, 1); }));
    cargar(['terciopelo_det', 'terciopelo_nor', 'terciopelo_rough'], ([d, n, r]) => tex(cojinM, q => { Object.assign(q, { map: rep(d, 3, 1, true), normalMap: rep(n, 3, 1), roughnessMap: rep(r, 3, 1), roughness: 0.85 }); }));
  }
  const ventanas = [[-4.3, 2.3, 1.1, 3.9], [0, 2.9, 1.0, 4.3], [4.3, 2.3, 1.1, 3.9]];
  const muro = new THREE.Shape(); muro.moveTo(-8, 0); muro.lineTo(8, 0); muro.lineTo(8, 7.5); muro.lineTo(-8, 7.5); muro.lineTo(-8, 0);
  const arco = (cx, w, yb, yt) => { const p = new THREE.Path(); p.moveTo(cx - w / 2, yb); p.lineTo(cx - w / 2, yt); p.absarc(cx, yt, w / 2, Math.PI, 0, true); p.lineTo(cx + w / 2, yb); p.lineTo(cx - w / 2, yb); return p; };
  ventanas.forEach(([cx, w, yb, yt]) => muro.holes.push(arco(cx, w, yb, yt)));
  add(new THREE.ExtrudeGeometry(muro, { depth: 0.3, bevelEnabled: false, curveSegments: 24 }), crema, [0, 0, -5.3]);
  ventanas.forEach(([cx, w, yb, yt]) => {
    const fuera = new THREE.Shape(); fuera.moveTo(cx - w / 2 - 0.12, yb - 0.12); fuera.lineTo(cx + w / 2 + 0.12, yb - 0.12); fuera.lineTo(cx + w / 2 + 0.12, yt); fuera.absarc(cx, yt, w / 2 + 0.12, 0, Math.PI, false); fuera.lineTo(cx - w / 2 - 0.12, yb - 0.12);
    fuera.holes.push(arco(cx, w, yb, yt));
    add(new THREE.ExtrudeGeometry(fuera, { depth: 0.38, bevelEnabled: false, curveSegments: 24 }), blanco, [0, 0, -5.34]);
    add(new THREE.BoxGeometry(0.07, yt + w / 2 - yb, 0.08), blanco, [cx, (yb + yt + w / 2) / 2, -5.15]);
    [0.36, 0.7].forEach(f => add(new THREE.BoxGeometry(w, 0.07, 0.08), blanco, [cx, yb + (yt - yb) * f, -5.15]));
    add(R(w + 0.5, 0.12, 0.5, 0.04), blanco, [cx, yb - 0.1, -5.0]);
  });
  add(new THREE.BoxGeometry(0.3, 7.5, 22.4), crema, [-8, 3.75, 5.6]);
  add(new THREE.BoxGeometry(0.3, 7.5, 22.4), crema, [8, 3.75, 5.6]);
  add(new THREE.BoxGeometry(16.3, 0.3, 22), crema, [0, 7.6, 5.7]);
  const VM = [0, 3.4, 1.0, 4.0]; /* ventana al mar: centro, ancho, base, inicio del arco */
  { const m2 = new THREE.Shape(); m2.moveTo(-8.15, 0); m2.lineTo(8.15, 0); m2.lineTo(8.15, 7.5); m2.lineTo(-8.15, 7.5); m2.lineTo(-8.15, 0); m2.holes.push(arco(...VM));
    add(new THREE.ExtrudeGeometry(m2, { depth: 0.3, bevelEnabled: false, curveSegments: 24 }), crema, [0, 0, 16.35]);
    const [cx, w, yb, yt] = VM, fuera = new THREE.Shape(); fuera.moveTo(cx - w / 2 - 0.14, yb - 0.14); fuera.lineTo(cx + w / 2 + 0.14, yb - 0.14); fuera.lineTo(cx + w / 2 + 0.14, yt); fuera.absarc(cx, yt, w / 2 + 0.14, 0, Math.PI, false); fuera.lineTo(cx - w / 2 - 0.14, yb - 0.14);
    fuera.holes.push(arco(...VM)); add(new THREE.ExtrudeGeometry(fuera, { depth: 0.4, bevelEnabled: false, curveSegments: 24 }), blanco, [0, 0, 16.28]);
    add(new THREE.BoxGeometry(0.07, yt + w / 2 - yb, 0.08), blanco, [cx, (yb + yt + w / 2) / 2, 16.5]);
    add(new THREE.BoxGeometry(w, 0.07, 0.08), blanco, [cx, yb + (yt - yb) * 0.55, 16.5]);
    add(R(w + 0.6, 0.12, 0.5, 0.04), blanco, [cx, yb - 0.1, 16.15]); }
  for (let i = -3; i <= 3; i++) add(new THREE.BoxGeometry(0.25, 0.3, 22), madera, [i * 2.3, 7.35, 5.7]);
  [[-7.85, -1], [7.85, 1]].forEach(([x, sg]) => { add(R(0.12, 2.6, 1.8, 0.04), blanco, [x, 2.4, 8]); add(new THREE.BoxGeometry(0.05, 2.3, 1.5), mat('#cfe6f5', 0.3), [x - sg * 0.04, 2.4, 8]); add(R(0.2, 0.12, 2, 0.04), blanco, [x - sg * 0.06, 1.05, 8]); });
  planta(-7, 11, 1.4); planta(7, 12, 1.2); reemplazar('Sofa_01.glb', () => { add(R(2.6, 0.9, 1, 0.12), mat('#e8b4bc', 1), [-6.9, 0.45, 5], { rot: [0, Math.PI / 2, 0] }); add(R(2.4, 0.9, 0.3, 0.12), mat('#e8b4bc', 1), [-7.6, 1.1, 5], { rot: [0, Math.PI / 2, 0] }); }, { alto: 1.35, x: -7.05, z: 5, giro: Math.PI / 2 });
  add(new THREE.BoxGeometry(16, 0.25, 0.08), blanco, [0, 0.12, -5.12]);

  /* afuera */
  const cielo = new THREE.Mesh(new THREE.PlaneGeometry(440, 160), new THREE.MeshBasicMaterial({ map: texCielo(), fog: false })); cielo.position.set(0, 48, -100); esc.add(cielo); /* cielo grande detrás de la cordillera */
  const nubeM = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#fff4ea', emissiveIntensity: 0.55, fog: false });
  const nubes = [];
  /* 5 dic: sin nubes de bolitas (las nubes ahora van pintadas en el cielo del paisaje) */ [].forEach(([x, y, z, s]) => {
    const g = new THREE.Group();
    [[0, 0, 0, 1], [0.9, -0.2, 0.1, 0.75], [-0.9, -0.25, 0, 0.7], [0.4, 0.45, -0.1, 0.65], [1.6, -0.35, 0, 0.5]].forEach(([a, b, c, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), nubeM); m.position.set(a, b, c); g.add(m); });
    g.position.set(x, y, z); g.scale.setScalar(s); esc.add(g); nubes.push(g);
  });
  /* PAISAJE 3D (5 dic): afuera de las ventanas del fondo hay un valle nevado de verdad, no un dibujo.
     Planicie con nieve y pinos cerca, lomas al medio y la cordillera al fondo (con relieve, quebradas y nieve en las partes planas).
     Su luz es propia (sol, cielo y bruma de distancia según la hora: ver PAISAJE), porque la luz del cuarto no debe llegar hasta allá */
  const nevado = () => {
    let sm = 23; const r = () => (sm = (sm * 16807) % 2147483647) / 2147483647;
    const P = new Uint8Array(512); for (let k = 0; k < 256; k++) P[k] = k; for (let k = 255; k > 0; k--) { const q = (r() * (k + 1)) | 0; [P[k], P[q]] = [P[q], P[k]]; } for (let k = 0; k < 256; k++) P[k + 256] = P[k];
    const vr = (px, py) => { const xi = Math.floor(px), yi = Math.floor(py), fx = px - xi, fy = py - yi, a = xi & 255, b = yi & 255; const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const v00 = P[P[a] + b], v10 = P[P[a + 1] + b], v01 = P[P[a] + b + 1], v11 = P[P[a + 1] + b + 1]; return ((v00 + (v10 - v00) * sx) * (1 - sy) + (v01 + (v11 - v01) * sx) * sy) / 255; };
    const fbm = (x, y, o = 4) => { let a = 0, f = 1, am = 0.5; for (let k = 0; k < o; k++) { a += vr(x * f, y * f) * am; f *= 2.03; am *= 0.5; } return a; };
    const ridged = (x, y) => { let a = 0, f = 1, am = 0.55, pr = 1; for (let k = 0; k < 5; k++) { let n = 1 - Math.abs(vr(x * f, y * f) * 2 - 1); n *= n; a += n * am * pr; pr = n; f *= 2.1; am *= 0.5; } return a; };
    const g2 = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
    const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    /* altura del terreno en (x, z); d = distancia desde el muro del fondo */
    const H = (x, z) => { const d = -z - 5.3;
      const plano = fbm(x * 0.08 + 3, z * 0.08, 3) * 2.2 - 0.9;
      const lomas = ss(10, 30, d) * (fbm(x * 0.05, z * 0.05 + 7, 4) * 4 - 1.2);
      const macizo = 15 * g2(x, d, 2, 70, 16, 10) + 9 * g2(x, d, -28, 66, 13, 9) + 10.5 * g2(x, d, 33, 68, 14, 9) + 7 * g2(x, d, -60, 72, 18, 10) + 7 * g2(x, d, 64, 70, 18, 10);
      const cord = ss(32, 54, d) * (ridged(x * 0.045, z * 0.045) * 8 + ridged(x * 0.13 + 4, z * 0.13) * 2.6 + macizo * (0.7 + ridged(x * 0.09 + 9, z * 0.09) * 0.6));
      return plano + lomas + cord; };
    const ANCHO = 200, LARGO = 90, NX = movil ? 200 : 260, NZ = movil ? 90 : 120;
    const geo = new THREE.PlaneGeometry(ANCHO, LARGO, NX, NZ); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -5.4 - LARGO / 2);
    const pos = geo.attributes.position; for (let k = 0; k < pos.count; k++) pos.setY(k, H(pos.getX(k), pos.getZ(k)));
    geo.computeVertexNormals();
    const nor = geo.attributes.normal, nieve = new Float32Array(pos.count), roca = new Float32Array(pos.count);
    for (let k = 0; k < pos.count; k++) { const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k), ny = nor.getY(k);
      /* la nieve se queda en lo plano; en lo empinado asoma la roca. Más arriba, más nieve */
      const lim = 0.86 - Math.min(0.16, Math.max(0, y - 6) * 0.012) + (vr(x * 0.4, z * 0.4) - 0.5) * 0.16;
      nieve[k] = ss(lim - 0.06, lim + 0.06, ny); roca[k] = vr(x * 0.9 + 5, z * 0.9); }
    geo.setAttribute('nieve', new THREE.BufferAttribute(nieve, 1)); geo.setAttribute('roca', new THREE.BufferAttribute(roca, 1));
    const U = { solDir: { value: new THREE.Vector3(-0.5, 0.7, 0.5).normalize() }, solCol: { value: new THREE.Color(2, 1.9, 1.8) }, cieloC: { value: new THREE.Color() }, sueloC: { value: new THREE.Color() }, bruma: { value: new THREE.Color() }, brumaK: { value: 0.012 } };
    const terrenoM = new THREE.ShaderMaterial({ uniforms: U, fog: false,
      vertexShader: `attribute float nieve, roca; varying vec3 vN, vW; varying float vNi, vRo;
        void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vNi = nieve; vRo = roca; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 solDir, solCol, cieloC, sueloC, bruma; uniform float brumaK; varying vec3 vN, vW; varying float vNi, vRo;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fb(vec2 p){ return vn(p) * 0.5 + vn(p * 2.1) * 0.25 + vn(p * 4.3) * 0.125 + vn(p * 8.7) * 0.0625; }
        void main(){ vec3 n = normalize(vN);
          float d = length(vW - cameraPosition);
          /* relieve fino: quebradas y rocas en los cerros, ondulaciones del viento en la nieve (se apaga a lo lejos) */
          float e = mix(0.12, 0.3, smoothstep(2.0, 6.0, vW.y)) / (1.0 + d * 0.02);
          vec2 q = vW.xz * 0.9; float nx = fb(q + vec2(0.07, 0.0)) - fb(q - vec2(0.07, 0.0)), nz = fb(q + vec2(0.0, 0.07)) - fb(q - vec2(0.0, 0.07));
          n = normalize(n + vec3(-nx, 0.0, -nz) * e * 6.0);
          /* nieve donde es plano, roca donde es empinado; borde irregular y vetas de roca */
          float r = fb(vW.xz * 0.25 + 3.0), veta = fb(vec2(vW.x * 0.6, vW.y * 2.2));
          float lim = 0.84 - clamp((vW.y - 6.0) * 0.008, 0.0, 0.1) + (r - 0.5) * 0.22;
          float nv = smoothstep(lim - 0.05, lim + 0.05, normalize(vN).y) * mix(1.0, smoothstep(0.35, 0.55, veta), smoothstep(4.0, 9.0, vW.y));
          nv = max(nv, 1.0 - smoothstep(1.5, 3.5, vW.y)); /* el valle queda todo nevado */
          vec3 roca = mix(vec3(0.10, 0.095, 0.10), vec3(0.30, 0.27, 0.25), vRo * 0.6 + r * 0.4);
          vec3 nieve = vec3(0.74, 0.78, 0.86);
          vec3 base = mix(roca, nieve, nv);
          float dif = max(dot(n, solDir), 0.0);
          vec3 amb = mix(sueloC, cieloC, n.y * 0.5 + 0.5);
          vec3 c = base * (amb + solCol * dif);
          float f = 1.0 - exp(-d * brumaK);
          f += exp(-max(vW.y, 0.0) * 0.3) * 0.15 * smoothstep(18.0, 55.0, d); /* neblina baja en el valle */
          c = mix(c, bruma, clamp(f, 0.0, 0.9));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const terreno = new THREE.Mesh(geo, terrenoM); terreno.raycast = () => {}; esc.add(terreno);
    /* pinos nevados (dos conos por árbol: verde y una capa de nieve), lejos del centro de las ventanas para no tapar la vista */
    const cono = new THREE.ConeGeometry(1, 1, 8, 3); { const p2 = cono.attributes.position, cc = new Float32Array(p2.count * 3), V = new THREE.Color('#1d3a2a'), B = new THREE.Color('#e9eef6');
      for (let k = 0; k < p2.count; k++) { const t = THREE.MathUtils.smoothstep(p2.getY(k), -0.05, 0.3), c = V.clone().lerp(B, t * 0.85); cc.set([c.r, c.g, c.b], k * 3); } cono.setAttribute('color', new THREE.BufferAttribute(cc, 3)); }
    const N = movil ? 70 : 110, pinos = new THREE.InstancedMesh(cono, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, fog: false }), N * 3);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0;
    for (let k = 0; k < N * 6 && n < N; k++) { const x = (r() - 0.5) * 110, z = -13 - r() * 34; if (Math.abs(x) < 10 && z > -24) continue;
      const y = H(x, z), alto = 2.4 + r() * 2.8, anc = alto * (0.3 + r() * 0.06); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
      /* tres pisos de ramas, cada uno con nieve encima */
      [[0.0, 0.55, 1], [0.32, 0.45, 0.78], [0.58, 0.42, 0.55]].forEach(([dy, e, ea], c) => {
        pinos.setMatrixAt(n * 3 + c, m4.compose(new THREE.Vector3(x, y - 0.15 + alto * (dy + e * 0.5), z), q, new THREE.Vector3(anc * ea, alto * e, anc * ea))); });
      n++; }
    pinos.count = n * 3; pinos.raycast = () => {}; esc.add(pinos);
    return { U };
  };
  /* 7 dic: PAISAJE CARIBEÑO para el ambiente Verano (Navidad y Ninguno siguen con las montañas nevadas).
     Playa de arena blanca con ondas del viento y arena mojada en la orilla, mar turquesa que se oscurece con la profundidad
     (shader propio: olas en movimiento, reflejo del cielo según el ángulo = Fresnel, brillo del sol y espuma en la orilla),
     islas con selva a lo lejos y palmeras con hojas que se mecen. Usa la misma luz por hora que el valle (uniformes U) */
  const caribe = () => {
    let sm = 41; const r = () => (sm = (sm * 16807) % 2147483647) / 2147483647;
    const P = new Uint8Array(512); for (let k = 0; k < 256; k++) P[k] = k; for (let k = 255; k > 0; k--) { const q = (r() * (k + 1)) | 0; [P[k], P[q]] = [P[q], P[k]]; } for (let k = 0; k < 256; k++) P[k + 256] = P[k];
    const vr = (px, py) => { const xi = Math.floor(px), yi = Math.floor(py), fx = px - xi, fy = py - yi, a = xi & 255, b = yi & 255; const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const v00 = P[P[a] + b], v10 = P[P[a + 1] + b], v01 = P[P[a] + b + 1], v11 = P[P[a + 1] + b + 1]; return ((v00 + (v10 - v00) * sx) * (1 - sy) + (v01 + (v11 - v01) * sx) * sy) / 255; };
    const fbm = (x, y, o = 4) => { let a = 0, f = 1, am = 0.5; for (let k = 0; k < o; k++) { a += vr(x * f, y * f) * am; f *= 2.03; am *= 0.5; } return a; };
    const g2 = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
    const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const NIVEL = -0.35;
    /* la orilla serpentea (bahía): la arena llega más lejos a los lados */
    const orilla = x => 13 + Math.abs(x) * 0.06 + (fbm(x * 0.03, 2, 3) - 0.5) * 6;
    const H = (x, z) => { const d = -z - 5.3, o = orilla(x);
      const playa = 0.15 + (fbm(x * 0.12, z * 0.12, 3) - 0.5) * 0.35 - ss(o - 6, o + 4, d) * 1.9;
      const isl = 7 * g2(x, d, -34, 58, 16, 7) + 4.5 * g2(x, d, 24, 66, 11, 5) + 10 * g2(x, d, 78, 74, 22, 9) + 3.2 * g2(x, d, -4, 84, 9, 4) + 6 * g2(x, d, -80, 70, 18, 8);
      return playa + isl * (0.65 + fbm(x * 0.1 + 5, z * 0.1, 4) * 0.7); };
    const ANCHO = 200, LARGO = 90, NX = movil ? 200 : 260, NZ = movil ? 90 : 120;
    const geo = new THREE.PlaneGeometry(ANCHO, LARGO, NX, NZ); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -5.4 - LARGO / 2);
    const pos = geo.attributes.position; for (let k = 0; k < pos.count; k++) pos.setY(k, H(pos.getX(k), pos.getZ(k)));
    geo.computeVertexNormals();
    const U = { solDir: { value: new THREE.Vector3(-0.5, 0.7, 0.5).normalize() }, solCol: { value: new THREE.Color(2, 1.9, 1.8) }, cieloC: { value: new THREE.Color() }, sueloC: { value: new THREE.Color() }, bruma: { value: new THREE.Color() }, brumaK: { value: 0.012 }, tiempo: { value: 0 } };
    const RUIDO = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fb(vec2 p){ return vn(p) * 0.5 + vn(p * 2.1) * 0.25 + vn(p * 4.3) * 0.125 + vn(p * 8.7) * 0.0625; }`;
    const terrenoM = new THREE.ShaderMaterial({ uniforms: U, fog: false,
      vertexShader: `varying vec3 vN, vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 solDir, solCol, cieloC, sueloC, bruma; uniform float brumaK; varying vec3 vN, vW; ${RUIDO}
        void main(){ vec3 n = normalize(vN); float d = length(vW - cameraPosition);
          /* ondas de arena que deja el viento (ripples) y grano fino; se apagan a lo lejos */
          float e = 1.0 / (1.0 + d * 0.06);
          float rip = sin(vW.x * 2.6 + vW.z * 0.9 + fb(vW.xz * 0.6) * 6.0);
          n = normalize(n + vec3(cos(vW.x * 2.6 + vW.z * 0.9) * 0.22, 0.0, 0.08 * rip) * e + vec3(fb(vW.xz * 7.0) - 0.5, 0.0, fb(vW.zx * 7.0) - 0.5) * 0.25 * e);
          vec3 arena = mix(vec3(0.93, 0.87, 0.74), vec3(0.98, 0.95, 0.88), fb(vW.xz * 0.35));
          arena *= (0.88 + 0.2 * fb(vW.xz * 18.0)) * 0.74;
          float moj = 1.0 - smoothstep(${NIVEL.toFixed(2)}, ${(NIVEL + 0.35).toFixed(2)}, vW.y);
          arena = mix(arena, vec3(0.62, 0.55, 0.43), moj * 0.8);
          /* islas: selva verde arriba, roca en lo empinado */
          float selva = smoothstep(0.15, 0.75, vW.y + (fb(vW.xz * 0.4) - 0.5) * 0.5) * smoothstep(30.0, 42.0, -vW.z);
          vec3 verde = mix(vec3(0.07, 0.20, 0.07), vec3(0.20, 0.38, 0.12), fb(vW.xz * 1.3));
          vec3 base = mix(arena, verde, selva);
          base = mix(base, vec3(0.32, 0.28, 0.24), smoothstep(0.78, 0.6, normalize(vN).y) * selva);
          float dif = max(dot(n, solDir), 0.0);
          vec3 amb = mix(sueloC, cieloC, n.y * 0.5 + 0.5);
          vec3 c = base * (amb * 0.8 + solCol * dif * 0.55);
          c = mix(c, bruma, clamp(1.0 - exp(-d * brumaK), 0.0, 0.9));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const terreno = new THREE.Mesh(geo, terrenoM); terreno.raycast = () => {}; esc.add(terreno);
    /* el mar: color según la distancia a la orilla (turquesa → azul profundo), olas animadas, reflejo, sol y espuma */
    const marG = new THREE.PlaneGeometry(420, 110, 1, 1); marG.rotateX(-Math.PI / 2); marG.translate(0, NIVEL, -5.4 - 55);
    const ORX = Array.from({ length: 64 }, (_, i) => orilla(-100 + i * 200 / 63));
    const orT = new THREE.DataTexture(new Uint8Array(ORX.flatMap(v => [Math.round(v / 40 * 255), 0, 0, 255])), 64, 1, THREE.RGBAFormat); orT.magFilter = orT.minFilter = THREE.LinearFilter; orT.needsUpdate = true;
    const marM = new THREE.ShaderMaterial({ uniforms: Object.assign(U, { orillaT: { value: orT } }), fog: false,
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 solDir, solCol, cieloC, sueloC, bruma; uniform float brumaK, tiempo; uniform sampler2D orillaT; varying vec3 vW; ${RUIDO}
        void main(){ float d = -vW.z - 5.3, dist = length(vW - cameraPosition);
          float o = texture2D(orillaT, vec2(clamp((vW.x + 100.0) / 200.0, 0.0, 1.0), 0.5)).r * 40.0;
          float prof = d - o; /* metros desde la orilla */
          float t = tiempo;
          vec2 p = vW.xz;
          float w1 = fb(p * 0.35 + vec2(t * 0.05, t * 0.08)), w2 = fb(p * 0.9 - vec2(t * 0.11, t * 0.04)), w3 = fb(p * 2.3 + vec2(t * 0.2, -t * 0.13));
          float k = 1.0 / (1.0 + dist * 0.05);
          vec3 n = normalize(vec3((w1 - 0.5) * 0.5 + (w2 - 0.5) * 0.35 * k + (w3 - 0.5) * 0.25 * k, 1.0, (w2 - 0.5) * 0.5 + (w3 - 0.5) * 0.3 * k));
          vec3 bajo = vec3(0.18, 0.70, 0.66), medio = vec3(0.02, 0.45, 0.58), hondo = vec3(0.01, 0.16, 0.38);
          vec3 agua = mix(bajo, medio, smoothstep(0.0, 9.0, prof)); agua = mix(agua, hondo, smoothstep(9.0, 35.0, prof));
          /* arrecife: manchas oscuras bajo el agua cerca de la orilla */
          agua = mix(agua, agua * vec3(0.55, 0.75, 0.7), smoothstep(0.62, 0.8, fb(p * 0.18 + 11.0)) * (1.0 - smoothstep(4.0, 16.0, prof)) * 0.7);
          vec3 v = normalize(cameraPosition - vW);
          float dif = max(dot(n, solDir), 0.0);
          vec3 amb = mix(sueloC, cieloC, 0.75);
          vec3 c = agua * (amb * 0.9 + solCol * (0.25 + 0.3 * dif));
          float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
          c = mix(c, cieloC * 2.2 + bruma * 0.3, clamp(fres * 0.85, 0.0, 0.85));
          vec3 hv = normalize(solDir + v); c += solCol * pow(max(dot(n, hv), 0.0), 220.0) * 1.6;
          /* espuma: olas que llegan a la orilla y se deshacen */
          float ola = smoothstep(0.6, 1.0, sin(prof * 2.2 + t * 1.6 + w1 * 3.0) * 0.5 + 0.5) * (1.0 - smoothstep(0.0, 4.0, prof));
          float esp = max(ola * smoothstep(0.35, 0.65, w3), (1.0 - smoothstep(0.0, 0.8, prof)) * smoothstep(0.3, 0.6, w2));
          c = mix(c, vec3(0.95, 0.97, 0.98) * (amb + solCol * 0.6), clamp(esp, 0.0, 1.0) * 0.85);
          float alfa = smoothstep(-0.6, 0.6, prof);
          c = mix(c, bruma, clamp(1.0 - exp(-dist * brumaK), 0.0, 0.9));
          gl_FragColor = vec4(c, alfa);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`, transparent: true, depthWrite: false });
    const mar = new THREE.Mesh(marG, marM); mar.raycast = () => {}; mar.renderOrder = 1; esc.add(mar);
    /* palmeras: tronco curvo con anillos (TubeGeometry + textura) y hojas largas que cuelgan (plano doblado con textura de fronda) */
    const troncoT = lienzo(64, 256, (x, w, h) => { x.fillStyle = '#8a6a48'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 9) { x.fillStyle = 'rgba(60,40,25,.55)'; x.fillRect(0, y, w, 2); x.fillStyle = 'rgba(200,170,130,.25)'; x.fillRect(0, y + 3, w, 2); } for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(40,25,15,${Math.random() * 0.2})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 4); } });
    troncoT.wrapS = troncoT.wrapT = THREE.RepeatWrapping; troncoT.repeat.set(2, 3);
    const hojaT = lienzo(128, 512, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = '#6b7f2a'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, 0); x.stroke();
      for (let y = 8; y < h - 6; y += 7) { const L = (w / 2 - 4) * Math.sin(Math.PI * (1 - y / h) * 0.95 + 0.05), g = 30 + Math.random() * 30 | 0; x.strokeStyle = `rgb(${g + 20},${g + 95},${g})`; x.lineWidth = 4;
        x.beginPath(); x.moveTo(w / 2, y + 6); x.lineTo(w / 2 - L, y - 10); x.stroke(); x.beginPath(); x.moveTo(w / 2, y + 6); x.lineTo(w / 2 + L, y - 10); x.stroke(); } });
    const troncoM = new THREE.MeshStandardMaterial({ map: troncoT, roughness: 0.95, fog: false });
    const hojaM = new THREE.MeshStandardMaterial({ map: hojaT, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75, fog: false });
    const hojaG = new THREE.PlaneGeometry(0.9, 3.4, 2, 10); hojaG.translate(0, 1.7, 0);
    { const pa = hojaG.attributes.position; for (let k = 0; k < pa.count; k++) { const y = pa.getY(k), u = y / 3.4; pa.setZ(k, -u * u * 1.6 + Math.abs(pa.getX(k)) * 0.35); pa.setY(k, y * (1 - u * 0.25)); } hojaG.computeVertexNormals(); }
    const hojas = [];
    const palma = (x, z, alto, incl, giro) => {
      const g = new THREE.Group(); g.position.set(x, H(x, z) - 0.1, z); g.rotation.y = giro; esc.add(g);
      const curva = new THREE.CatmullRomCurve3([0, 0.35, 0.7, 1].map(u => new THREE.Vector3(Math.sin(u * 1.3) * incl * alto * 0.5, u * alto, 0)));
      const tr = new THREE.Mesh(new THREE.TubeGeometry(curva, 16, 0.17, 10, false), troncoM); tr.raycast = () => {}; g.add(tr);
      const copa = new THREE.Group(); copa.position.copy(curva.getPoint(1)); g.add(copa);
      for (let i = 0; i < 9; i++) { const hj = new THREE.Mesh(hojaG, hojaM); hj.rotation.set(0, i / 9 * Math.PI * 2 + r() * 0.3, 0); hj.rotateX(-1.0 - r() * 0.45); hj.scale.setScalar(0.85 + r() * 0.35); hj.raycast = () => {}; hj.userData.f = r() * 6; hj.userData.rx = hj.rotation.x; copa.add(hj); hojas.push(hj); }
      for (let i = 0; i < 3; i++) { const co = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: '#4a3a1e', roughness: 0.8, fog: false })); co.position.set(Math.cos(i * 2.1) * 0.16, -0.12, Math.sin(i * 2.1) * 0.16); copa.add(co); }
    };
    [[-4.6, -17, 4.4, 0.4, 0.3], [5.2, -19, 5, 0.35, 2.8], [-6.5, -15, 3.7, 0.55, 0.2], [7.5, -16.5, 4.0, 0.5, 2.9], [-10, -14, 3.9, 0.5, 0.4], [-13.5, -18, 4.3, 0.35, 1.2], [-8.5, -21, 3.5, 0.6, -0.3], [11, -15, 4.2, 0.45, 2.6], [14, -19.5, 3.7, 0.6, 3.4], [9.5, -22, 4.5, 0.3, 2.2], [-18, -15, 4.0, 0.4, 0.9], [18.5, -16, 3.9, 0.5, 2.9],
     [-33, -61, 3.2, 0.3, 0], [-37, -63, 2.9, 0.4, 1], [22, -69, 2.6, 0.3, 2], [76, -77, 3.6, 0.3, 1]].forEach(a => palma(...a));
    return { U, cuadro(t) { U.tiempo.value = t; hojas.forEach(hj => { hj.rotation.x = hj.userData.rx + Math.sin(t * 1.1 + hj.userData.f) * 0.05; }); } };
  };
  const paisaje = TEMP === 'verano' ? caribe() : nevado();
  /* luz del paisaje por hora: dirección del sol (hacia dónde brilla), su color, luz del cielo y del suelo, bruma */
  const PAISAJE = {
    manana: { dir: [-0.55, 0.7, 0.45], sol: ['#fff0dc', 1.9], cielo: ['#a8c8f0', 0.42], suelo: ['#b9b2ab', 0.22], bruma: '#bcd6f2', k: 0.0065 },
    tarde: { dir: [0.8, 0.38, 0.42], sol: ['#ffb27a', 2.3], cielo: ['#8a9ad6', 0.42], suelo: ['#7a6070', 0.18], bruma: '#e8c6c8', k: 0.004 },
    noche: { dir: [-0.3, 0.65, 0.5], sol: ['#a9b6ff', 0.6], cielo: ['#2c3870', 0.34], suelo: ['#1a1428', 0.2], bruma: '#2b2a55', k: 0.009 },
    madrugada: { dir: [0.15, 0.35, -0.9], sol: ['#ff9a60', 0.6], cielo: ['#26305f', 0.42], suelo: ['#161226', 0.2], bruma: '#3a3260', k: 0.01 },
  };
  /* sol que sale por detrás de la cordillera en la madrugada */
  const solDisco = new THREE.Mesh(new THREE.CircleGeometry(0.85, 40), new THREE.MeshBasicMaterial({ color: '#ffb35c', fog: false }));
  const solHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrillo(), color: '#ff8a3d', transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  solHalo.scale.set(10, 10, 1); const solFondo = new THREE.Group(); solFondo.add(solHalo, solDisco); solFondo.scale.setScalar(4.2); solFondo.position.set(4, 0, -92); solFondo.visible = false; esc.add(solFondo);

  /* alfombra y plantas */
  add(new THREE.CylinderGeometry(2.3, 2.3, 0.03, 48), alfombraM, [-1.6, 0.015, 0.7], { cast: false });
  if (!TEMP) planta(-6.6, -4.2, 1.6); /* con ambiente, ese rincón lo ocupa el arbolito o la tabla de surf */
  planta(6.7, -4.0, 1.3); planta(-6.8, 3.6, 1.1);

  const clic = []; const st0 = {};
  /* afuera de la ventana nueva: el mar */
  const marMat = new THREE.MeshBasicMaterial({ map: texMar(MOMENTOS.noche), fog: false });
  const mar = new THREE.Mesh(new THREE.PlaneGeometry(34, 17), marMat); mar.position.set(0, 3.5, 24); mar.rotation.y = Math.PI; esc.add(mar);
  /* agua del mar (4 dic): se calcula en la tarjeta gráfica cada cuadro. Olas en varias direcciones que se achican hacia el horizonte,
     reflejo del cielo según el ángulo (Fresnel: cerca se ve el azul del agua, lejos refleja el cielo), camino de brillo del sol o la luna
     que titila con las olas y bruma en el horizonte. Tapa la parte de abajo del dibujo del mar (el cielo y el sol siguen en texMar) */
  const aguaM = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { t: { value: 0 }, hz: { value: 0.44 }, sol: { value: new THREE.Vector3(0.62, 0.6, 1) }, solC: { value: new THREE.Color('#fff3d6') },
      cA: { value: new THREE.Color() }, cH: { value: new THREE.Color() }, aL: { value: new THREE.Color() }, aP: { value: new THREE.Color() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t, hz; uniform vec3 sol, solC, cA, cH, aL, aP; varying vec2 vUv;
      vec2 ola(vec2 p, vec2 d, float k, float a, float w){ float f = dot(d, p) * k + t * w; return d * (k * a * cos(f)); }
      void main(){
        if (vUv.y > hz + 0.002) discard;
        float y = max(0.0, (hz - vUv.y) / hz);            /* 0 en el horizonte, 1 abajo */
        float dist = 1.0 / (y + 0.035);                    /* perspectiva: arriba queda lejos */
        vec2 p = vec2((vUv.x - 0.5) * dist * 5.0, dist * 2.2);
        vec2 g = ola(p, normalize(vec2(0.3, 1.0)), 1.1, 0.07, 1.3) + ola(p, normalize(vec2(-0.6, 1.0)), 1.9, 0.04, 1.9)
               + ola(p, normalize(vec2(0.9, 0.4)), 3.3, 0.02, 2.7) + ola(p, normalize(vec2(-0.2, -1.0)), 5.7, 0.012, 3.6)
               + ola(p, normalize(vec2(0.7, -0.7)), 9.1, 0.007, 4.4);
        g *= smoothstep(0.0, 0.25, y) * 0.85 + 0.15;       /* lejos las olas se funden (sin parpadeo) */
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
        vec3 e = normalize(vec3((vUv.x - 0.5) * 1.3, -(y * 1.1 + 0.02), 1.0));
        vec3 rf = reflect(e, n);
        vec3 cielo = mix(cH, cA, smoothstep(0.0, 0.45, rf.y));
        float fr = 0.03 + 0.97 * pow(1.0 - max(dot(-e, n), 0.0), 5.0);
        vec3 agua = mix(aL, aP, smoothstep(0.0, 0.8, y)) * (0.85 + 0.3 * n.z);
        vec3 c = mix(agua, cielo, clamp(fr, 0.0, 1.0));
        vec3 sd = normalize(vec3((sol.x - 0.5) * 1.3, max(sol.y - hz, -0.02) * 0.55 + 0.01, 1.0));
        float esp = pow(max(dot(rf, sd), 0.0), 900.0) * 6.0 + pow(max(dot(rf, sd), 0.0), 60.0) * 0.35;
        c += solC * esp * sol.z * smoothstep(-0.03, 0.02, sol.y - hz);
        c = mix(c, cH, exp(-y * 22.0) * 0.75);            /* bruma en el horizonte */
        gl_FragColor = vec4(c, smoothstep(hz + 0.002, hz - 0.002, vUv.y));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const olas = new THREE.Mesh(new THREE.PlaneGeometry(34, 17), aguaM);
  olas.position.set(0, 3.5, 23.9); olas.rotation.y = Math.PI; esc.add(olas);
  /* colores del agua y posición del sol o la luna (igual que en texMar) según la hora que se ve por el ventanal */
  const pintarAgua = (M, puesta) => { const noche = !!M.estrellas, U = aguaM.uniforms;
    const sx = puesta != null ? 0.5 : 0.62, sy = puesta != null ? 0.56 - (170 - 205 * puesta) / 512 : 0.56 - (noche ? 120 : 70) / 512;
    U.sol.value.set(sx, 1 - sy, noche ? 0.45 : puesta != null ? 1.0 - 0.3 * puesta : 1.0);
    U.solC.value.set(noche ? '#dfe6ff' : puesta != null ? '#ffb070' : '#fff1cf');
    U.cA.value.set(M.cielo[0]); U.cH.value.set(puesta != null ? '#ffb48a' : M.cielo[2]);
    U.aL.value.set(noche ? '#1b2550' : puesta != null ? '#3b6f9a' : '#2f86b8'); U.aP.value.set(noche ? '#04081c' : puesta != null ? '#163a5e' : '#0c3d66'); };
  tag = 'ventana';
  const vidrioV = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  vidrioV.position.set(0, 3.3, 16.45); vidrioV.rotation.y = Math.PI; vidrioV.userData = { accion: 'ventana', sinDorado: true }; esc.add(vidrioV); clic.push(vidrioV);
  /* persiana enrollable (roller blind): baja desde el cajón y deja ver la tela con el Wrapped */
  const PER = { w: 3.9, max: 5.05, t: 0, meta: 0 };
  const persiana = new THREE.Group(); persiana.position.set(0, 6.02, 16.08); persiana.rotation.y = Math.PI; esc.add(persiana);
  const cajon = new THREE.Mesh(R(PER.w + 0.3, 0.3, 0.32, 0.06), blanco); cajon.position.set(0, 0.06, 0); cajon.castShadow = true; persiana.add(cajon);
  let telaT = texPersiana(null);
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(PER.w, 1).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ map: telaT, roughness: 0.95, side: THREE.DoubleSide }));
  tela.position.set(0, -0.08, -0.05); tela.scale.y = 0.001; tela.userData = { accion: 'ventana', sinDorado: true }; persiana.add(tela); clic.push(tela);
  const barraP = new THREE.Mesh(R(PER.w + 0.06, 0.06, 0.06, 0.02), mat('#c99a6b', 0.6)); barraP.castShadow = true; persiana.add(barraP);
  const cordon = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.7, 6), mat('#e8dcc8')); persiana.add(cordon);
  const bolita = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), mat('#c99a6b', 0.5)); persiana.add(bolita);
  const ponerPersiana = () => { const h = Math.max(0.001, PER.t * PER.max); tela.scale.y = h; telaT.repeat.y = Math.max(0.001, PER.t); telaT.offset.y = 0; barraP.position.set(0, -0.08 - h, -0.05); cordon.position.set(PER.w / 2 - 0.2, -0.08 - h - 0.38, -0.08); bolita.position.set(PER.w / 2 - 0.2, -0.08 - h - 0.75, -0.08); };
  ponerPersiana(); tag = null;
  tag = 'corazon'; /* corazón */
  add(R(0.9, 0.95, 0.9, 0.1), mat('#f8efe6'), [0, 0.475, 5.0]); /* pedestal al centro del cuarto */
  const hs = new THREE.Shape(); hs.moveTo(0, 0.5); hs.bezierCurveTo(0, 0.8, -0.5, 1.2, -1, 0.9); hs.bezierCurveTo(-1.6, 0.5, -1.2, -0.3, 0, -1); hs.bezierCurveTo(1.2, -0.3, 1.6, 0.5, 1, 0.9); hs.bezierCurveTo(0.5, 1.2, 0, 0.8, 0, 0.5);
  const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.38, bevelSize: 0.32, bevelSegments: 10, curveSegments: 40 }); hg.center();
  const corazon = new THREE.Group(); corazon.position.set(0, 1.8, 5.0); esc.add(corazon);
  const hm = new THREE.Mesh(hg, mat('#e8607e', 0.75)); hm.castShadow = true; hm.scale.setScalar(0.62); corazon.add(hm);
  const ojoM = mat('#3b1a1a', 0.4);
  [-0.22, 0.22].forEach(x => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), ojoM); o.position.set(x, 0.1, 0.42); o.scale.set(1, 1.3, 0.6); corazon.add(o); });
  const boca = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 20, Math.PI), ojoM); boca.position.set(0, -0.04, 0.43); boca.rotation.z = Math.PI; corazon.add(boca);
  [-0.38, 0.38].forEach(x => { const c = new THREE.Mesh(new THREE.CircleGeometry(0.08, 20), new THREE.MeshBasicMaterial({ color: '#ff9fb0', transparent: true, opacity: 0.8 })); c.position.set(x, -0.02, 0.425); corazon.add(c); });
  hm.userData.accion = 'corazon'; clic.push(hm); st0.hm = hm;
  /* 7 dic: el corazón aparece solo cuando quien recibe recorrió todas las estaciones (corazon(on, animar)); mientras, el pedestal espera vacío.
     p = avance de la aparición (0 → 1) y escala con rebote (ease-out-back) */
  const corEst = { on: true, p: 1 };
  /* 8 dic: el corazón se parte en dos mitades y desde adentro sube el regalo con significado.
     Las mitades usan la misma forma del corazón; un shader descarta la mitad que no corresponde (recorte por shader) y pinta
     el interior (las caras de atrás) con un brillo dorado */
  const caraCor = corazon.children.filter(o => o !== hm);
  const mitadMat = s => { const m = hm.material.clone(); m.side = THREE.DoubleSide; m.customProgramCacheKey = () => 'mitad' + s;
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLX;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLX = position.x;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLX;')
        .replace('#include <color_fragment>', `#include <color_fragment>\nif (vLX * ${s.toFixed(1)} < 0.0) discard;\nif (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb * 0.5, vec3(1.0, 0.78, 0.4), 0.6);`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (!gl_FrontFacing) totalEmissiveRadiance += vec3(1.0, 0.6, 0.22) * 0.55;');
    }; return m; };
  /* cada mitad gira desde la punta de abajo (bisagra), como un corazón que se parte y se abre hacia los lados */
  const mitades = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.y = -0.58; piv.visible = false; corazon.add(piv); const m = new THREE.Mesh(hg, mitadMat(s)); m.scale.setScalar(0.62); m.position.y = 0.58; m.castShadow = true; m.userData = { accion: 'corazon', sinDorado: true }; piv.add(m); clic.push(m); return { m, piv, s }; });
  const SEN = { obj: null, on: false, ab: 0, p: 0, t0: 0, mallas: [] };
  const senG = new THREE.Group(); senG.position.set(0, 1.8, 5.0); senG.visible = false; esc.add(senG);
  const luzSen = new THREE.PointLight('#ffd27a', 0, 3.4, 1.6); luzSen.position.set(0, 2.7, 5.7); esc.add(luzSen);

  tag = null; /* mesa y carta */
  if (MAQ) { /* estilo maqueta: mesa de juguete con canto redondeado, madera color miel, pétalos y un florero */
    const tm = texMadera('#e3a462', '#b8733a'); const miel = new THREE.MeshStandardMaterial({ map: tm.map, bumpMap: tm.bumpMap, bumpScale: 0.3, roughness: 0.5 });
    const torno = (pts, n = 64) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
    add(torno([[0, 0.89], [0.9, 0.89], [0.97, 0.9], [1.0, 0.93], [1.0, 0.97], [0.97, 1.0], [0, 1.0]], 96), miel, [-1.8, 0, 0.6]);
    add(new THREE.CylinderGeometry(0.075, 0.11, 0.86, 32), miel, [-1.8, 0.45, 0.6]);
    add(torno([[0, 0], [0.48, 0], [0.5, 0.03], [0.45, 0.08], [0, 0.08]]), miel, [-1.8, 0, 0.6]);
    const petalo = mat('#e8607e', 0.5);
    [[-1.25, 0.95, 0.4], [-1.12, 0.78, 1.9], [-2.05, 0.25, 2.6], [-1.32, 0.25, 0.9]].forEach(([x, z, r]) => { const p = add(new THREE.SphereGeometry(0.035, 16, 8), petalo, [x, 1.006, z], { rot: [0, r, 0], cast: false }); p.scale.set(1, 0.12, 0.7); });
    add(new THREE.CylinderGeometry(0.045, 0.065, 0.16, 32), mat('#a9c7e8', 0.25), [-1.2, 1.08, 1.15]);
    [['#e8607e', 0, 0, 0.3], ['#f2bcc3', 0.06, 0.03, 0.26], ['#e8c46a', -0.05, -0.04, 0.27]].forEach(([c, dx, dz, h]) => {
      add(new THREE.SphereGeometry(0.055, 20, 14), mat(c, 0.55), [-1.2 + dx, 1.0 + h, 1.15 + dz]);
      add(new THREE.CylinderGeometry(0.008, 0.008, h - 0.05, 8), mat('#4f9a44', 0.6), [-1.2 + dx / 2, 1.0 + h / 2, 1.15 + dz / 2], { cast: false });
    });
  } else
  reemplazar('round_wooden_table_01.glb', () => {
  add(new THREE.CylinderGeometry(1, 1, 0.1, 48), madera, [-1.8, 0.95, 0.6]);
  add(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 16), madera, [-1.8, 0.45, 0.6]);
  add(new THREE.CylinderGeometry(0.45, 0.5, 0.06, 32), madera, [-1.8, 0.03, 0.6]); }, { alto: 1.0 });
  tag = 'carta'; const sobre = new THREE.Group(); sobre.position.set(-1.75, 1.015, 0.6); sobre.rotation.y = 0.35; esc.add(sobre);
  const sb = new THREE.Mesh(R(0.8, 0.03, 0.55, 0.012), mat(MAQ ? '#ec9c8c' : '#f2d3c7')); sb.castShadow = true; sobre.add(sb);
  const tri = new THREE.Shape(); tri.moveTo(-0.4, 0); tri.lineTo(0.4, 0); tri.lineTo(0, 0.3); tri.lineTo(-0.4, 0);
  const solapa = new THREE.Mesh(new THREE.ShapeGeometry(tri), mat(MAQ ? '#dd7f6e' : '#e8bfb1')); solapa.rotation.x = -Math.PI / 2; solapa.position.set(0, 0.017, -0.275); solapa.scale.set(1, -1, 1); sobre.add(solapa);
  const sello = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.035, 24), mat(MAQ ? '#b8123a' : '#c3163f', MAQ ? 0.65 : 0.5)); sello.position.set(0, 0.03, 0.02); sobre.add(sello);
  if (MAQ) { /* corazón en relieve sobre el sello */
    const cs = new THREE.Shape(); const pc = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; pc.push(new THREE.Vector2(16 * Math.sin(a) ** 3 * 0.0024, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.0024)); } cs.setFromPoints(pc);
    const cor = new THREE.Mesh(new THREE.ExtrudeGeometry(cs, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 }), mat('#e0305a', 0.45));
    cor.rotation.x = -Math.PI / 2; cor.position.set(0, 0.048, 0.02); sobre.add(cor); }
  const taza = MAQ ? (() => { /* taza de loza con platillo, té y asa */
    const loza = mat('#fff6ec', 0.25), torno = (pts) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48);
    add(torno([[0, 0], [0.16, 0], [0.165, 0.012], [0.15, 0.022], [0, 0.018]]), loza, [-2.35, 1.0, 0.95]);
    const t = add(torno([[0, 0.02], [0.1, 0.02], [0.12, 0.2], [0.108, 0.21], [0.098, 0.06], [0, 0.05]]), loza, [-2.35, 1.0, 0.95]);
    add(new THREE.CircleGeometry(0.1, 32), mat('#9a4f22', 0.1), [-2.35, 1.185, 0.95], { rot: [-Math.PI / 2, 0, 0], cast: false });
    add(new THREE.TorusGeometry(0.055, 0.016, 12, 32), loza, [-2.475, 1.13, 0.95]);
    return t; })() : add(new THREE.CylinderGeometry(0.12, 0.1, 0.22, 24), mat('#fff6ec'), [-2.35, 1.11, 0.95]);
  [sb, solapa, sello].forEach(m => { m.userData.accion = 'carta'; clic.push(m); });

  tag = null; /* mueble y tocadiscos */
  const env = entorno(ren);
  const mad = (base, osc, rep = [1, 1], r = 0.62, o = {}) => { const t = texMadera(base, osc, o); [t.map, t.bumpMap].forEach(x => x.repeat.set(...rep)); return new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bumpMap, bumpScale: 0.4, roughness: r, envMap: env, envMapIntensity: 0.18 }); };
  const laton = new THREE.MeshStandardMaterial({ color: '#d8b46a', metalness: 0.85, roughness: 0.28, envMap: env, envMapIntensity: 1.1 });
  const plataE = new THREE.MeshStandardMaterial({ color: '#e4e4e6', metalness: 0.9, roughness: 0.22, envMap: env, envMapIntensity: 1.2 });
  /* mueble: cubierta que sobresale, cuerpo, dos cajones con panel rehundido, tiradores de latón y patas que se afinan */
  const mueM = mad('#c99a6b', '#6b4426', [1.2, 1]), cajM = mad('#c4925f', '#6b4426', [0.7, 0.6]);
  reemplazar('vintage_wooden_drawer_01.glb', () => {
  add(R(2.5, 0.06, 0.92, 0.025), mueM, [4.3, 0.925, -0.5]);
  add(R(2.32, 0.72, 0.8, 0.035), mueM, [4.3, 0.53, -0.52]);
  [-0.57, 0.57].forEach(dx => {
    add(R(1.06, 0.6, 0.04, 0.03), cajM, [4.3 + dx, 0.53, -0.105]);
    add(R(0.9, 0.46, 0.02, 0.02), mad('#bb8857', '#5e3a20', [0.6, 0.5]), [4.3 + dx, 0.53, -0.08]);
    const tir = add(new THREE.CapsuleGeometry(0.018, 0.22, 4, 10), laton, [4.3 + dx, 0.7, -0.04], { rot: [0, 0, Math.PI / 2] });
    [-0.11, 0.11].forEach(e => add(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10), laton, [4.3 + dx + e, 0.7, -0.065], { rot: [Math.PI / 2, 0, 0] }));
  });
  [[-1.05, -0.82], [1.05, -0.82], [-1.05, -0.2], [1.05, -0.2]].forEach(([dx, z]) => add(new THREE.CylinderGeometry(0.045, 0.028, 0.17, 14), mueM, [4.3 + dx, 0.085, z]));
  }, { alto: 0.955, x: 4.3, z: -0.5, sx: 1.55 });
  const scM = sombraContacto(3.1, 1.6, 0.45); scM.rotation.x = -Math.PI / 2; scM.position.set(4.3, 0.004, -0.48); esc.add(scM);
  if (!EST) modelo('/modelos/flores.glb').then(m => ponerModelo(m, { alto: 0.62, x: 3.3, y: 0.955, z: -0.62, giro: 0.4 })).catch(() => {});
  tag = 'disco';
  /* tocadiscos: base de nogal con bordes suaves, plato con borde de aluminio, perillas y luz piloto */
  add(R(1.1, 0.16, 0.85, 0.05), mad('#7a4a2c', '#3a2012', [0.8, 0.8], 0.5), [4.2, 1.03, -0.5]);
  add(R(1.06, 0.012, 0.81, 0.005), new THREE.MeshStandardMaterial({ color: '#2a201c', roughness: 0.55, envMap: env, envMapIntensity: 0.4 }), [4.2, 1.113, -0.5]);
  [[4.62, -0.2], [4.7, -0.2]].forEach(([x, z], i) => { add(new THREE.CylinderGeometry(0.028, 0.03, 0.03, 20), plataE, [x - i * 0.0, 1.13, z + i * 0.0 - (i ? 0 : 0)]); });
  add(new THREE.CylinderGeometry(0.028, 0.03, 0.03, 20), plataE, [4.5, 1.13, -0.17]);
  add(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff2a2a', emissiveIntensity: 1.2 }), [4.35, 1.12, -0.12]);
  add(new THREE.CylinderGeometry(0.41, 0.41, 0.024, 64), plataE, [4.05, 1.125, -0.5]);
  const texVinilo = lienzo(512, 512, (x, w) => {
    const c = w / 2; x.fillStyle = '#111'; x.beginPath(); x.arc(c, c, c, 0, 7); x.fill();
    for (let r = c * 0.36; r < c * 0.98; r += 2.2) { x.strokeStyle = `rgba(255,255,255,${0.025 + Math.random() * 0.04})`; x.lineWidth = 1; x.beginPath(); x.arc(c, c, r, 0, 7); x.stroke(); }
    [0.55, 0.75].forEach(f => { x.strokeStyle = 'rgba(0,0,0,.9)'; x.lineWidth = 4; x.beginPath(); x.arc(c, c, c * f, 0, 7); x.stroke(); });
    x.fillStyle = '#c3163f'; x.beginPath(); x.arc(c, c, c * 0.32, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 34px Caveat, cursive'; x.fillText('Ana & Pedro', c, c - 26);
    x.font = '700 18px Mulish, sans-serif'; x.fillText('LADO A · NUESTRA CANCIÓN', c, c + 44);
    x.fillStyle = '#f3e6d8'; x.beginPath(); x.arc(c, c, 9, 0, 7); x.fill();
  });
  add(new THREE.CylinderGeometry(0.385, 0.385, 0.012, 64), mat('#1e1e1e', 0.9), [4.05, 1.139, -0.5]);
  const disco = new THREE.Group(); disco.position.set(4.05, 1.145, -0.5); esc.add(disco);
  const dm = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.012, 64), [new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.3 }), new THREE.MeshStandardMaterial({ map: texVinilo, roughness: 0.28, metalness: 0.05 }), new THREE.MeshStandardMaterial({ color: '#141414' })]);
  dm.castShadow = true; disco.add(dm);
  const brillo = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.355, 48, 1, -0.35, 0.7), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, depthWrite: false }));
  brillo.rotation.x = -Math.PI / 2; brillo.position.set(4.05, 1.153, -0.5); esc.add(brillo);
  const et = dm;
  const brazo = new THREE.Group(); brazo.position.set(4.58, 1.175, -0.86); esc.add(brazo);
  const levante = new THREE.Group(); brazo.add(levante);
  const metal = plataE;
  const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 12), metal); bm.rotation.x = Math.PI / 2; bm.position.set(0, 0.02, 0.31); bm.castShadow = true; levante.add(bm);
  const capsula = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.08), mat('#2a2a2a', 0.4)); capsula.position.set(-0.012, 0.0, 0.64); capsula.rotation.y = 0.35; levante.add(capsula);
  const contrapeso = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 16), metal); contrapeso.rotation.x = Math.PI / 2; contrapeso.position.set(0, 0.02, -0.08); levante.add(contrapeso);
  add(new THREE.CylinderGeometry(0.05, 0.065, 0.08, 24), plataE, [4.58, 1.16, -0.86]);
  add(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 8), metal, [4.66, 1.17, -0.42]);
  brazo.rotation.y = 0.12;
  st0.brazo = { brazo, levante, brillo };
  [dm, bm, capsula].forEach(m => { m.userData.accion = 'disco'; m.userData.sinDorado = true; clic.push(m); });

  tag = 'cuadro'; /* cuadro que cambia las fotos */
  const marcoM = mat(MAQ ? '#d9a94e' : '#b98a4a', MAQ ? 0.32 : 0.45); marcoM.metalness = MAQ ? 0.75 : 0.35;
  const cuadro = new THREE.Group(); cuadro.position.set(-7.82, 2.75, 0.4); cuadro.rotation.y = Math.PI / 2; esc.add(cuadro);
  const marcoG = new THREE.Shape(); marcoG.moveTo(-1.05, -0.82); marcoG.lineTo(1.05, -0.82); marcoG.lineTo(1.05, 0.82); marcoG.lineTo(-1.05, 0.82); marcoG.lineTo(-1.05, -0.82);
  const hueco = new THREE.Path(); hueco.moveTo(-0.86, -0.63); hueco.lineTo(-0.86, 0.63); hueco.lineTo(0.86, 0.63); hueco.lineTo(0.86, -0.63); hueco.lineTo(-0.86, -0.63); marcoG.holes.push(hueco);
  const marco = new THREE.Mesh(new THREE.ExtrudeGeometry(marcoG, { depth: 0.08, bevelEnabled: true, bevelThickness: MAQ ? 0.06 : 0.03, bevelSize: MAQ ? 0.05 : 0.03, bevelSegments: MAQ ? 5 : 3 }), marcoM); marco.castShadow = true; cuadro.add(marco);
  if (MAQ) [[-1.05, -0.82], [1.05, -0.82], [-1.05, 0.82], [1.05, 0.82]].forEach(([x, y]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), marcoM); b.position.set(x, y, 0.1); b.scale.z = 0.6; cuadro.add(b); });
  const paspartu = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.28), mat('#f6efe4', 1)); paspartu.position.z = 0.02; cuadro.add(paspartu);
  const fotosT = RECUERDOS.map(r => { const t = texCuadro(r.c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; });
  const fotoA = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 1.06), new THREE.MeshStandardMaterial({ map: fotosT[0], roughness: 0.6 })); fotoA.position.z = 0.03; cuadro.add(fotoA);
  const fotoB = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 1.06), new THREE.MeshStandardMaterial({ map: fotosT[1], roughness: 0.6, transparent: true, opacity: 0 })); fotoB.position.z = 0.032; cuadro.add(fotoB);
  const vidrioC = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.28), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.06 })); vidrioC.position.z = 0.04; cuadro.add(vidrioC);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), marcoM, [-7.84, 3.75, 0.4]);
  [marco, paspartu, fotoA, fotoB].forEach(m => { m.userData.accion = 'cuadro'; clic.push(m); });
  st0.cuadro = { fotoA, fotoB, fotosT, i: 0, t0: 0 };
  vestir(cuadro, [marco], 'fancy_picture_frame_01.glb', { estirar: true, atras: true, esconder: ['canvas'] });

  tag = 'tv'; /* televisor de los 90 */
  reemplazar('vintage_wooden_drawer_01.glb', () => add(R(1.5, 0.75, 0.9, 0.05), madera, [5.7, 0.375, 3.2], { rot: [0, 1.06, 0] }), { alto: 0.75, x: 5.7, z: 3.2, giro: 1.06 + Math.PI, sx: 1.15 });
  const tv = new THREE.Group(); tv.position.set(5.7, 0.75, 3.2); tv.rotation.y = 1.06; esc.add(tv);
  const plasticoTv = mat('#d9d2c3', 0.55);
  const caja = new THREE.Mesh(R(1.2, 0.95, 0.95, 0.12), plasticoTv); caja.position.set(0, 0.5, 0); caja.castShadow = true; tv.add(caja);
  const trasera = new THREE.Mesh(R(0.8, 0.65, 0.4, 0.1), plasticoTv); trasera.position.set(0, 0.48, 0.55); tv.add(trasera);
  const bisel = new THREE.Mesh(R(0.92, 0.7, 0.06, 0.05), mat('#2b2a28', 0.6)); bisel.position.set(-0.1, 0.52, -0.47); tv.add(bisel);
  const pantCanvas = document.createElement('canvas'); pantCanvas.width = 160; pantCanvas.height = 120;
  const pctx = pantCanvas.getContext('2d');
  const pantT = new THREE.CanvasTexture(pantCanvas); pantT.colorSpace = THREE.SRGBColorSpace;
  const pintarApagada = () => { const g = pctx.createRadialGradient(60, 40, 5, 80, 60, 110); g.addColorStop(0, '#5a6a6a'); g.addColorStop(1, '#151a1a'); pctx.fillStyle = g; pctx.fillRect(0, 0, 160, 120); pctx.fillStyle = 'rgba(255,255,255,.18)'; pctx.beginPath(); pctx.ellipse(50, 30, 40, 14, -0.4, 0, 7); pctx.fill(); pantT.needsUpdate = true; };
  pintarApagada();
  const pantGeo = new THREE.SphereGeometry(2.2, 24, 16, Math.PI * 1.5 - 0.19, 0.38, Math.PI / 2 - 0.14, 0.28);
  const pantalla = new THREE.Mesh(pantGeo, new THREE.MeshStandardMaterial({ map: pantT, roughness: 0.15, metalness: 0.1, emissive: '#ffffff', emissiveMap: pantT, emissiveIntensity: 0 }));
  pantalla.position.set(-0.1, 0.52, 1.655); tv.add(pantalla);
  [0.2, 0.05].forEach((y, i) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 16), mat('#3a3a38', 0.4)); k.rotation.x = Math.PI / 2; k.position.set(0.47, 0.5 + y, -0.48); tv.add(k); });
  for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.01), mat('#8a8578', 0.7)); r.position.set(0.47, 0.32 - i * 0.035, -0.477); tv.add(r); }
  const luzTv = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), new THREE.MeshBasicMaterial({ color: '#5a1a1a' })); luzTv.position.set(0.47, 0.82, -0.48); tv.add(luzTv);
  const antenaM = mat('#c8c8c8', 0.2); antenaM.metalness = 0.7;
  const baseAnt = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#2b2a28', 0.5)); baseAnt.position.set(0, 0.97, 0.1); tv.add(baseAnt);
  [-0.45, 0.5].forEach(a => { const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.75, 8), antenaM); ant.position.set(Math.sin(a) * 0.37, 0.97 + Math.cos(a) * 0.37, 0.1); ant.rotation.z = -a; tv.add(ant); const bola = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), antenaM); bola.position.set(Math.sin(a) * 0.75, 0.97 + Math.cos(a) * 0.75, 0.1); tv.add(bola); });
  [caja, bisel, pantalla].forEach(m => { m.userData.accion = 'tv'; clic.push(m); });
  st0.tv = { pctx, pantT, pantalla, luzTv, pintarApagada, on: false };
  /* televisor real: el modelo va dentro del grupo; la pantalla (que muestra el video) pasa a ser un plano sobre la pantalla del modelo */
  vestir(tv, tv.children.filter(c => c !== pantalla && c !== luzTv), 'Television_01.glb', { medir: [caja], porAncho: true, giro: Math.PI, escala: 1.05 }).then(r => {
    if (!r) return; const c = r.caja, W = c.max.x - c.min.x, H = c.max.y - c.min.y;
    pantalla.geometry.dispose(); pantalla.geometry = new THREE.PlaneGeometry(W * 0.6, H * 0.62);
    pantalla.rotation.set(0, Math.PI, 0); pantalla.position.set(c.max.x - W * 0.39, c.min.y + H * 0.52, c.min.z - 0.006); luzTv.visible = false;
  });

  tag = null; /* lámparas (se encienden según la hora) */
  const lamparas = [];
  const lampara = (x, z, alto, conMueble) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); esc.add(g);
    if (!conMueble) { const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.05, 24), mat('#3b2a22', 0.5)); base.position.y = 0.025; g.add(base); }
    const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, alto, 8), mat('#3b2a22', 0.4)); palo.position.y = alto / 2; g.add(palo);
    const pantallaM = new THREE.MeshStandardMaterial({ color: '#f6e3c7', roughness: 0.9, emissive: '#ffc27a', emissiveIntensity: 0, side: THREE.DoubleSide });
    const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.36, 28, 1, true), pantallaM); pant.position.y = alto + 0.12; pant.castShadow = true; g.add(pant);
    const luz = new THREE.PointLight('#ffb36b', 0, 10, 1.6); luz.position.y = alto + 0.05; g.add(luz);
    lamparas.push({ pantallaM, luz });
  };
  lampara(-6.3, 3.4, 1.6, false);
  lampara(5.2, -0.62, 0.42, true); lamparas[1].luz.parent.position.y = 0.95; lamparas[1].f = 0.4; /* junto al librero: más suave para que no tiña los libros */

  tag = 'librero'; /* librero con libros */
  const librero = new THREE.Group(); librero.position.set(7.62, 0, -1.7); librero.rotation.y = Math.PI / 2; esc.add(librero);
  const LW = 2.2, LH = 2.6, LD = 0.42;
  const pieza = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), maderaL); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; m.userData.accion = 'librero'; m.userData.sinDorado = true; librero.add(m); clic.push(m); return m; }; /* el mueble no brilla: solo los libros que se abren */
  pieza(LW, LH, 0.03, 0, LH / 2, LD / 2 - 0.015);
  pieza(0.05, LH, LD, -LW / 2, LH / 2, 0); pieza(0.05, LH, LD, LW / 2, LH / 2, 0);
  const pisos = [0.08, 0.72, 1.36, 2.0]; pisos.forEach(y => pieza(LW, 0.04, LD, 0, y, 0)); pieza(LW + 0.06, 0.06, LD + 0.04, 0, LH, 0);
  /* 5 dic: solo los libros que se abren son dorados; los demás, colores de lomo sin amarillos ni cafés para que no se confundan */
  const coloresL = ['#8e0d2c', '#c3163f', '#3f6b4f', '#2f4a6a', '#5b3a7a', '#1f2a3a', '#2e6f73', '#a23b5a', '#4a5a8a', '#6b2440', '#2d4f3a', '#3b3f66', '#c65a5a', '#5f8fb0', '#e9e4dc', '#7a8a96'];
  const libros = []; let sem = 17; const rr = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const nLib = Math.max(0, Math.min(20, opts.nLibros == null ? 20 : opts.nLibros)); const especiales = new Set(); while (especiales.size < nLib) especiales.add(Math.floor(rr() * 44));
  let idx = 0;
  pisos.forEach((y, piso) => {
    let x = -LW / 2 + 0.06;
    while (x < LW / 2 - 0.12) {
      if (rr() < 0.08 && x > -LW / 2 + 0.3) { x += 0.12 + rr() * 0.1; continue; }
      const ancho = 0.045 + rr() * 0.05, alto = 0.38 + rr() * 0.17, prof = 0.24 + rr() * 0.08;
      if (x + ancho > LW / 2 - 0.05) break;
      const esp = especiales.has(idx);
      const colL = coloresL[Math.floor(rr() * coloresL.length)];
      const lm = esp ? new THREE.MeshStandardMaterial({ color: '#d8a838', metalness: 0.55, roughness: 0.32, emissive: '#ffb84a', emissiveIntensity: 0 }) : new THREE.MeshStandardMaterial({ color: colL, roughness: 0.75, emissive: '#ffb84a', emissiveIntensity: 0 });
      const lib = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, prof), lm);
      const inclinado = !esp && rr() < 0.06;
      lib.position.set(x + ancho / 2, y + 0.02 + alto / 2, -LD / 2 + prof / 2 + 0.02); if (inclinado) lib.rotation.z = -0.18;
      lib.castShadow = true; librero.add(lib);
      if (esp) {
        [0.3, -0.3].forEach(f => { const b = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.002, 0.018, 0.004), new THREE.MeshStandardMaterial({ color: '#8a5a12', metalness: 0.6, roughness: 0.4 })); b.position.set(0, alto * f, -prof / 2 - 0.001); lib.add(b); });
        lib.userData = { accion: 'librero', libro: libros.length, base: lib.position.clone() };
        libros.push(lib);
      } else lib.userData = { accion: 'librero', sinDorado: true };
      clic.push(lib);
      x += ancho + 0.004; idx++;
    }
  });
  libros.forEach((l, i) => { l.userData.libro = i; });
  st0.libros = { lista: libros, sacado: null, leidos: new Set() };

  tag = 'reloj'; /* reloj análogo */
  const reloj = new THREE.Group(); reloj.position.set(2.15, 3.7, -4.98); esc.add(reloj);
  const caraT = lienzo(512, 512, (x, w) => {
    const c = w / 2; x.fillStyle = '#fbf3e6'; x.beginPath(); x.arc(c, c, c, 0, 7); x.fill();
    x.fillStyle = '#3b0a1c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 56px Arima, Georgia, serif';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; x.fillText(String(i), c + Math.sin(a) * c * 0.74, c - Math.cos(a) * c * 0.74); }
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r1 = c * (i % 5 ? 0.9 : 0.86); x.strokeStyle = '#3b0a1c'; x.lineWidth = i % 5 ? 2 : 5; x.beginPath(); x.moveTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1); x.lineTo(c + Math.sin(a) * c * 0.95, c - Math.cos(a) * c * 0.95); x.stroke(); }
    x.font = '600 30px Caveat, cursive'; x.fillStyle = '#c3163f'; x.fillText('nuestro tiempo', c, c + c * 0.36);
  });
  const cara = new THREE.Mesh(new THREE.CircleGeometry(0.55, 64), new THREE.MeshStandardMaterial({ map: caraT, roughness: 0.6 })); cara.position.z = 0.04; reloj.add(cara);
  /* marco torneado (perfil con molduras en vez de un aro), aro interior de latón, vidrio curvo que refleja y sombra en la pared */
  const perfil = [[0.5, -0.03], [0.6, -0.03], [0.64, 0.0], [0.655, 0.035], [0.64, 0.07], [0.61, 0.09], [0.585, 0.085], [0.565, 0.06], [0.555, 0.045]].map(([x, y]) => new THREE.Vector2(x, y));
  const aroR = new THREE.Mesh(new THREE.LatheGeometry(perfil, 96), mad('#8a5a3a', '#3f2414', [3, 1], 0.45)); aroR.rotation.x = Math.PI / 2; aroR.castShadow = true; reloj.add(aroR);
  const fondoR = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.06, 64), mad('#7a4c30', '#3f2414', [1, 1], 0.6)); fondoR.rotation.x = Math.PI / 2; reloj.add(fondoR);
  const aroIn = new THREE.Mesh(new THREE.TorusGeometry(0.553, 0.009, 10, 96), laton); aroIn.position.z = 0.045; reloj.add(aroIn);
  const vidrio = new THREE.Mesh(new THREE.SphereGeometry(1.6, 48, 12, 0, Math.PI * 2, 0, 0.36), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.14, envMap: env, envMapIntensity: 1.6, depthWrite: false }));
  vidrio.rotation.x = Math.PI / 2; vidrio.position.z = -1.47; vidrio.scale.set(1, 1, 1); reloj.add(vidrio);
  const scR = sombraContacto(1.9, 1.9, 0.38); scR.position.set(0.05, -0.08, -0.017); reloj.add(scR);
  /* agujas en forma de lanza (antes eran cajitas) */
  const aguja = (largo, ancho, color, z) => { const g = new THREE.Group(); g.position.z = z;
    const f = new THREE.Shape(); f.moveTo(-ancho * 0.35, -0.06); f.lineTo(ancho * 0.35, -0.06); f.lineTo(ancho * 0.5, largo * 0.55); f.lineTo(0, largo); f.lineTo(-ancho * 0.5, largo * 0.55); f.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 }), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.4, envMap: env, envMapIntensity: 0.8 }));
    m.castShadow = true; g.add(m); reloj.add(g); return g; };
  const agH = aguja(0.3, 0.035, '#3b0a1c', 0.06), agM = aguja(0.44, 0.025, '#3b0a1c', 0.07), agS = aguja(0.48, 0.01, '#c3163f', 0.08);
  const tapon = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 20), laton); tapon.rotation.x = Math.PI / 2; tapon.position.z = 0.09; reloj.add(tapon);
  [cara, aroR, fondoR].forEach(m => { m.userData.accion = 'reloj'; clic.push(m); });
  st0.reloj = { agH, agM, agS };
  /* reloj real (marco metálico y vidrio del modelo); la esfera "nuestro tiempo" y las agujas propias van delante de la del modelo */
  vestir(reloj, [aroR, fondoR, aroIn, vidrio], 'wall_clock.glb', { medir: [aroR], porAncho: true, atras: true, escala: 0.95, esconder: ['minute_hand'] }).then(r => {
    if (!r) return; const F = r.caja.max.z, D = F - r.caja.min.z, R0 = (r.caja.max.x - r.caja.min.x) / 2;
    cara.position.z = F - D * 0.3; cara.scale.setScalar(R0 * 0.88 / 0.55);
    [agH, agM, agS].forEach((a, i) => { a.position.z = cara.position.z + 0.006 + i * 0.006; a.scale.setScalar(R0 * 0.88 / 0.55); }); tapon.position.z = cara.position.z + 0.03;
  });

  tag = 'telescopio'; /* telescopio: junto al ventanal, mirando el mar */
  const tele = new THREE.Group(); tele.position.set(1.55, 0, 14.4); esc.add(tele);
  const TELE_MAR = new THREE.Vector3(0.6, 3.4, 22), teleMeta = TELE_MAR.clone(), teleGuia = new THREE.Object3D();
  /* 7 dic: telescopio refractor antiguo más real: trípode de madera con bisagras y regatones de bronce, bandeja de oculares,
     tubo lacado con barniz (clearcoat), parasol, lente con reflejo, abrazaderas, enfocador con perillas moleteadas,
     ocular con goma y buscador encima. Materiales físicos (MeshPhysicalMaterial) con metal y barniz */
  const bronce = new THREE.MeshPhysicalMaterial({ color: '#c49a52', metalness: 0.9, roughness: 0.28, clearcoat: 0.4 });
  const laca = new THREE.MeshPhysicalMaterial({ color: '#5e0a20', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 });
  const negroM = new THREE.MeshStandardMaterial({ color: '#141210', roughness: 0.85 });
  const vidrioT = new THREE.MeshPhysicalMaterial({ color: '#0d2236', roughness: 0.04, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0, iridescence: 0.6, iridescenceIOR: 1.6, envMapIntensity: 2 });
  const cil = (r1, r2, h, m, seg = 32, abierto = false) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg, 1, abierto), m); o.castShadow = true; return o; };
  /* trípode: cada pata va del cabezal (y 1.14) al piso, con bisagra arriba y regatón abajo */
  const cabezal = cil(0.12, 0.12, 0.045, maderaL, 28); cabezal.position.y = 1.15; tele.add(cabezal);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 8, 32), bronce); aro.rotation.x = Math.PI / 2; aro.position.y = 1.15; tele.add(aro);
  const pataP = [];
  [0, 2.094, 4.189].forEach(a => {
    const arriba = new THREE.Vector3(Math.sin(a) * 0.09, 1.13, Math.cos(a) * 0.09), abajo = new THREE.Vector3(Math.sin(a) * 0.46, 0.0, Math.cos(a) * 0.46);
    const dir = abajo.clone().sub(arriba), L = dir.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const pata = cil(0.022, 0.016, L - 0.06, maderaL, 10); pata.position.copy(arriba).addScaledVector(dir, 0.5 - 0.03 / L); pata.quaternion.copy(q); tele.add(pata);
    const reg = cil(0.018, 0.01, 0.07, bronce, 10); reg.position.copy(abajo).addScaledVector(dir.clone().normalize(), -0.035); reg.quaternion.copy(q); tele.add(reg);
    const bis = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), bronce); bis.position.copy(arriba); tele.add(bis);
    pataP.push(arriba.clone().addScaledVector(dir, 0.58));
  });
  /* bandeja triangular entre las patas, con dos oculares de repuesto */
  { const sh = new THREE.Shape(pataP.map(p => new THREE.Vector2(p.x, -p.z))); const bandeja = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: false }), maderaL);
    bandeja.rotation.x = -Math.PI / 2; bandeja.position.y = pataP[0].y; bandeja.castShadow = true; tele.add(bandeja);
    [[-0.05, 0.02], [0.06, -0.03]].forEach(([x, z]) => { const o = cil(0.022, 0.022, 0.07, negroM, 14); o.position.set(x, pataP[0].y + 0.05, z); tele.add(o); const b = cil(0.024, 0.024, 0.012, bronce, 14); b.position.set(x, pataP[0].y + 0.09, z); tele.add(b); }); }
  /* montura altazimutal: poste de bronce y horquilla (fuera de la cabeza, no se inclina) */
  const poste = cil(0.024, 0.03, 0.1, bronce, 16); poste.position.y = 1.21; tele.add(poste);
  const cabeza = new THREE.Group(); cabeza.position.set(0, 1.32, 0); tele.add(cabeza);
  /* eje: +y = hacia el ocular, −y = hacia el objetivo; "arriba" del tubo = −z del eje */
  const eje = new THREE.Group(); eje.rotation.x = Math.PI / 2; cabeza.add(eje);
  const en = (o, y, z = 0) => { o.position.set(0, y, z); eje.add(o); return o; };
  const tubo = en(cil(0.082, 0.074, 0.8, laca, 40), -0.02);
  const parasol = en(cil(0.108, 0.104, 0.3, laca, 40, true), -0.56); parasol.material = laca.clone(); parasol.material.side = THREE.DoubleSide;
  const fondoP = en(cil(0.105, 0.105, 0.29, negroM, 40, true), -0.56); fondoP.scale.setScalar(0.98);
  en(cil(0.09, 0.108, 0.035, bronce, 40), -0.41);
  const lente = en(new THREE.Mesh(new THREE.CircleGeometry(0.092, 40), vidrioT), -0.66); lente.rotation.x = Math.PI / 2;
  [[-0.71, 0.108], [-0.39, 0.086], [0.06, 0.08], [0.37, 0.077]].forEach(([y, r]) => { const b = new THREE.Mesh(new THREE.TorusGeometry(r, 0.009, 10, 40), bronce); b.rotation.x = Math.PI / 2; en(b, y); });
  /* abrazaderas que unen el tubo a la montura */
  [-0.16, 0.12].forEach(y => { const b = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.013, 10, 40), bronce); b.rotation.x = Math.PI / 2; en(b, y); });
  { const silla = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.03), bronce); en(silla, -0.02, 0.1); }
  en(cil(0.062, 0.075, 0.05, bronce, 32), 0.405);
  const tuboEnf = en(cil(0.032, 0.032, 0.16, bronce, 24), 0.51);
  const perillas = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.16, 8), bronce); perillas.rotation.z = Math.PI / 2; en(perillas, 0.46, 0.035);
  [-0.085, 0.085].forEach(x => { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 14), negroM); k.rotation.z = Math.PI / 2; k.position.set(x, 0.46, 0.035); eje.add(k); });
  const ocular = en(cil(0.026, 0.026, 0.1, negroM, 20), 0.63);
  en(cil(0.032, 0.026, 0.035, negroM, 20), 0.69);
  /* buscador (telescopio chico) sobre el tubo, con dos soportes */
  en(cil(0.02, 0.024, 0.3, laca, 20), -0.05, -0.14);
  [-0.15, 0.06].forEach(y => { const s0 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.07), bronce); en(s0, y, -0.11); const r0 = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 8, 20), bronce); r0.rotation.x = Math.PI / 2; en(r0, y, -0.14); });
  const lenteB = en(new THREE.Mesh(new THREE.CircleGeometry(0.019, 20), vidrioT), -0.201, -0.14); lenteB.rotation.x = Math.PI / 2;
  cabeza.lookAt(TELE_MAR); cabeza.rotateY(Math.PI);
  eje.traverse(m => { if (m.isMesh) { m.userData.accion = 'telescopio'; clic.push(m); } });
  eje.traverse(m => { if (m.isMesh) m.userData.sinDorado = true; }); /* el barniz conserva su color; lo que se puede tocar lo marcan el halo y las chispas */

  tag = 'calendario'; /* calendario de pared */
  const hoyC = new Date();
  /* 5 dic: calendario de pared de verdad, en UNA sola hoja (antes eran dos planos casi pegados, y en el iPhone la tabla tapaba la hoja).
     Arriba una ilustración (atardecer en la cordillera), abajo el mes con su grilla, domingos en rojo y el día de hoy marcado con un corazón */
  const calT = lienzo(512, 800, (x, w, h) => {
    x.fillStyle = '#fbf6ee'; x.fillRect(0, 0, w, h);
    /* ilustración */
    const fy = 40, fh = 330, fx = 28, fw = w - 56;
    const g = x.createLinearGradient(0, fy, 0, fy + fh); g.addColorStop(0, '#f6a77a'); g.addColorStop(0.5, '#f7c99a'); g.addColorStop(1, '#fde9cf'); x.fillStyle = g; x.fillRect(fx, fy, fw, fh);
    x.fillStyle = 'rgba(255,240,200,.95)'; x.beginPath(); x.arc(fx + fw * 0.64, fy + fh * 0.5, 34, 0, 7); x.fill();
    const cerro = (pts, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(fx, fy + fh); pts.forEach(([a, b]) => x.lineTo(fx + fw * a, fy + fh * b)); x.lineTo(fx + fw, fy + fh); x.fill(); };
    cerro([[0, 0.62], [0.18, 0.4], [0.3, 0.52], [0.46, 0.3], [0.6, 0.5], [0.78, 0.38], [1, 0.58]], '#b9839a');
    x.fillStyle = 'rgba(255,255,255,.85)'; [[0.18, 0.4], [0.46, 0.3], [0.78, 0.38]].forEach(([a, b]) => { x.beginPath(); x.moveTo(fx + fw * (a - 0.06), fy + fh * (b + 0.08)); x.lineTo(fx + fw * a, fy + fh * b); x.lineTo(fx + fw * (a + 0.06), fy + fh * (b + 0.08)); x.fill(); });
    cerro([[0, 0.78], [0.25, 0.64], [0.5, 0.74], [0.72, 0.62], [1, 0.76]], '#7d5a7a');
    cerro([[0, 0.9], [0.4, 0.84], [0.7, 0.9], [1, 0.86]], '#4f3a5a');
    x.fillStyle = '#2b1b36'; x.font = '28px serif'; x.fillText('♥', fx + fw * 0.47, fy + fh * 0.86);
    /* mes y año */
    const mes = hoyC.toLocaleDateString('es-CL', { month: 'long' });
    x.textAlign = 'left'; x.fillStyle = '#c3163f'; x.font = '700 58px Arima, Georgia, serif'; x.fillText(mes.charAt(0).toUpperCase() + mes.slice(1), 34, 438);
    x.textAlign = 'right'; x.fillStyle = '#7a5560'; x.font = '700 30px Mulish, sans-serif'; x.fillText(String(hoyC.getFullYear()), w - 34, 436);
    x.fillStyle = '#c3163f'; x.fillRect(34, 456, w - 68, 3);
    /* grilla */
    const cw = (w - 68) / 7, y0 = 500;
    x.textAlign = 'center'; x.font = '800 20px Mulish, sans-serif'; 'LMMJVSD'.split('').forEach((d, k) => { x.fillStyle = k === 6 ? '#c3163f' : '#7a5560'; x.fillText(d, 34 + cw * (k + 0.5), y0); });
    const prim = (new Date(hoyC.getFullYear(), hoyC.getMonth(), 1).getDay() + 6) % 7, dias = new Date(hoyC.getFullYear(), hoyC.getMonth() + 1, 0).getDate();
    x.strokeStyle = 'rgba(122,85,96,.25)'; x.lineWidth = 1.5; for (let f = 0; f <= 6; f++) { x.beginPath(); x.moveTo(34, y0 + 16 + f * 46); x.lineTo(w - 34, y0 + 16 + f * 46); x.stroke(); }
    for (let d = 1; d <= dias; d++) { const k = prim + d - 1, cx = 34 + cw * ((k % 7) + 0.5), cy = y0 + 50 + Math.floor(k / 7) * 46;
      if (d === hoyC.getDate()) { x.fillStyle = 'rgba(195,22,63,.16)'; x.beginPath(); x.arc(cx, cy - 9, 21, 0, 7); x.fill(); x.strokeStyle = '#c3163f'; x.lineWidth = 3.5; x.beginPath(); x.ellipse(cx, cy - 9, 23, 20, -0.2, 0.2, 6.4); x.stroke(); }
      x.fillStyle = k % 7 === 6 ? '#c3163f' : '#3b1a1a'; x.font = '700 26px Mulish, sans-serif'; x.fillText(String(d), cx, cy); }
  });
  calT.anisotropy = 4;
  const calendario = new THREE.Group(); calendario.position.set(-7.8, 2.45, -2.5); calendario.rotation.y = Math.PI / 2; esc.add(calendario);
  const papelM = new THREE.MeshStandardMaterial({ map: calT, roughness: 0.92 });
  const hoja = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.28, 0.012), papelM /* un solo material: así también brilla dorado al tocarlo */);
  hoja.position.z = 0.03; hoja.castShadow = true; calendario.add(hoja);
  /* hojas de los meses que vienen (bordes que asoman detrás) */
  [0.012, 0.004].forEach((z, k) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.82 - k * 0.006, 1.27, 0.008), mat(k ? '#e7dccb' : '#f1e8da', 0.9)); b.position.set(0.004 * (k + 1), -0.006 * (k + 1), z); calendario.add(b); });
  /* anillos del espiral, barra de arriba, clavo y cordel */
  const espiral = mat('#3a3a40', 0.35); espiral.metalness = 0.8;
  for (let k = 0; k < 13; k++) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 6, 14, Math.PI * 1.4), espiral); a.rotation.y = Math.PI / 2; a.rotation.z = -0.4; a.position.set(-0.36 + k * 0.06, 0.64, 0.035); calendario.add(a); }
  const clavo = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 10), espiral); clavo.rotation.x = Math.PI / 2; clavo.position.set(0, 0.86, 0.015); calendario.add(clavo);
  [-1, 1].forEach(sg => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.33, 5), mat('#8a6a4a', 0.9)); c.position.set(sg * 0.13, 0.75, 0.028); c.rotation.z = sg * 0.92; calendario.add(c); });
  [hoja].forEach(m => { m.userData.accion = 'calendario'; clic.push(m); });

  tag = 'consola'; /* consola portátil */
  /* 5 dic: consola portátil grande y de colores, parada sobre la mesa mirando a quien entra. Pantalla animada que brilla
     (un corazoncito que salta y "PLAY" que parpadea), luz rosada alrededor y corazones de píxeles que suben (consolaAnim) */
  const consola = new THREE.Group(); consola.position.set(0.1, 0.567, 10.15); consola.rotation.set(-0.32, 0.18, 0); esc.add(consola);
  const carcasa = new THREE.MeshPhysicalMaterial({ color: '#ff4f86', roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const cuerpoC = new THREE.Mesh(R(0.36, 0.56, 0.075, 0.035), carcasa); cuerpoC.position.y = 0.28; cuerpoC.castShadow = true; consola.add(cuerpoC);
  const marcoP = new THREE.Mesh(R(0.29, 0.23, 0.012, 0.02), mat('#2b1b36', 0.4)); marcoP.position.set(0, 0.405, 0.036); consola.add(marcoP);
  const pantCT = lienzo(160, 128, () => {}); pantCT.magFilter = THREE.NearestFilter; pantCT.minFilter = THREE.LinearFilter; pantCT.generateMipmaps = false;
  const pant = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.188), new THREE.MeshBasicMaterial({ map: pantCT, toneMapped: false })); pant.position.set(0, 0.405, 0.043); consola.add(pant);
  const negro = mat('#1d1622', 0.45);
  [[0.1, 0.032], [0.032, 0.1]].forEach(([w, h]) => { const c = new THREE.Mesh(R(w, h, 0.02, 0.008), negro); c.position.set(-0.085, 0.2, 0.04); consola.add(c); });
  const ambar = new THREE.MeshPhysicalMaterial({ color: '#ff8c12', roughness: 0.3, clearcoat: 1, emissive: '#ff8c12', emissiveIntensity: 0.15 });
  [[0.075, 0.215], [0.125, 0.18]].forEach(([x, y]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.022, 20), ambar); b.rotation.x = Math.PI / 2; b.position.set(x, y, 0.04); consola.add(b); });
  [-0.04, 0.04].forEach(x => { const b = new THREE.Mesh(R(0.05, 0.014, 0.012, 0.006), mat('#7a5a86', 0.5)); b.position.set(x, 0.1, 0.04); b.rotation.z = 0.4; consola.add(b); });
  for (let k = 0; k < 5; k++) { const r2 = new THREE.Mesh(R(0.006, 0.05, 0.006, 0.003), negro); r2.position.set(0.1 + k * 0.014, 0.055, 0.039); r2.rotation.z = -0.5; consola.add(r2); }
  const pie = new THREE.Mesh(R(0.2, 0.03, 0.16, 0.012), mat('#2b1b36', 0.5)); pie.position.set(0, 0.012, -0.05); pie.rotation.x = 0.32; consola.add(pie);
  const luzC = new THREE.PointLight('#ff6fa0', 0.9, 2.2, 1.6); luzC.position.set(0, 0.45, 0.25); consola.add(luzC);
  /* corazones de píxeles que suben */
  const corCT = lienzo(32, 32, (x) => { x.fillStyle = '#ff3d7f'; ['01100110', '11111111', '11111111', '01111110', '00111100', '00011000'].forEach((f, y) => f.split('').forEach((v, k) => { if (v === '1') x.fillRect(k * 4, 4 + y * 4, 4, 4); })); });
  corCT.magFilter = THREE.NearestFilter;
  const corazonesC = [0, 1, 2].map(k => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: corCT, transparent: true, depthWrite: false, toneMapped: false })); sp.scale.set(0.07, 0.07, 1); consola.add(sp); return sp; });
  [cuerpoC, pant, marcoP].forEach(m => { m.userData.accion = 'consola'; clic.push(m); });
  /* 7 dic: la consola también aparece al final (junto con el corazón), con giro y rebote */
  const conEst = { on: true, p: 1 };
  let pantPaso = -1;
  const consolaAnim = (t) => {
    corazonesC.forEach((sp, k) => { const f = (t * 0.28 + k / 3) % 1; sp.position.set(Math.sin((t + k * 2) * 1.7) * 0.06 + (k - 1) * 0.08, 0.6 + f * 0.45, 0.02); sp.material.opacity = Math.sin(f * Math.PI); });
    const paso = Math.floor(t * 8); if (paso === pantPaso) return; pantPaso = paso;
    const x = pantCT.image.getContext('2d'), w = 160, h = 128;
    x.fillStyle = '#9bd84a'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#c8f07a'; for (let k = 0; k < 4; k++) { const cx = ((k * 53 - paso * 2) % 200 + 200) % 200 - 20; x.fillRect(cx, 18 + (k % 2) * 10, 22, 6); x.fillRect(cx + 4, 14 + (k % 2) * 10, 12, 4); }
    x.fillStyle = '#3d7a1f'; for (let k = 0; k < 12; k++) { const cx = ((k * 16 - paso * 4) % 192 + 192) % 192 - 16; x.fillRect(cx, 96, 14, 32); x.fillStyle = k % 2 ? '#3d7a1f' : '#2f6418'; }
    const salto = Math.abs(Math.sin(paso * 0.35)) * 26;
    x.fillStyle = '#ff2d6f'; ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((f, y) => f.split('').forEach((v, k) => { if (v === '1') x.fillRect(40 + k * 4, 70 - salto + y * 4, 4, 4); }));
    x.fillStyle = '#ffe14a'; for (let k = 0; k < 3; k++) { const cx = ((k * 60 + 80 - paso * 4) % 180 + 180) % 180; x.fillRect(cx, 58 + (k % 2) * 12, 6, 6); }
    if (paso % 8 < 5) { x.fillStyle = '#1d3a10'; x.font = 'bold 15px monospace'; x.textAlign = 'center'; x.fillText('▶ PLAY', w / 2, 44); }
    pantCT.needsUpdate = true;
  };

  tag = null;
  const brilloT = texBrillo();

  /* radiocasetera de los 90 sobre una cómoda bajo la ventana derecha: aquí suena la voz grabada */
  reemplazar('vintage_wooden_drawer_01.glb', () => { add(R(0.75, 0.9, 2.4, 0.06), madera, [7.0, 0.45, 8]);
  [-0.55, 0.55].forEach(dz => add(new THREE.SphereGeometry(0.035, 12, 8), mat('#8a6040'), [6.6, 0.62, 8 + dz]));
  add(new THREE.BoxGeometry(0.02, 0.02, 2.2), mat('#a8794f'), [6.62, 0.45, 8]); }, { alto: 0.9, x: 7.0, z: 8, giro: -Math.PI / 2, sx: 1.55 });
  tag = 'radio';
  const radio = new THREE.Group(); radio.position.set(6.95, 0.9, 8); radio.rotation.y = -Math.PI / 2; esc.add(radio);
  {
    const negro = mat('#2b2b2e', 0.5), plata = mat('#c3c7cf', 0.35); plata.metalness = 0.4;
    const cuerpo = new THREE.Mesh(R(1.15, 0.52, 0.3, 0.06), negro); cuerpo.position.y = 0.27; cuerpo.castShadow = true; radio.add(cuerpo);
    const frente = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.44, 0.012), plata); frente.position.set(0, 0.27, 0.152); radio.add(frente);
    const parlantes = [-0.34, 0.34].map(x => {
      const g = new THREE.Group(); g.position.set(x, 0.25, 0.16); radio.add(g);
      const aro = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 10, 32), mat('#55585f', 0.4)); g.add(aro);
      const cono = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 32), mat('#1a1a1c', 0.8)); cono.rotation.x = Math.PI / 2; g.add(cono);
      const centro = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 10), mat('#3a3a3e', 0.4)); centro.scale.z = 0.5; centro.position.z = 0.01; g.add(centro);
      return g;
    });
    const casete = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.16, 0.01), mat('#3b2a20', 0.2)); casete.position.set(0, 0.31, 0.16); radio.add(casete);
    const carretes = [-0.055, 0.055].map(x => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 6), mat('#f2efe8', 0.5)); c.rotation.x = Math.PI / 2; c.position.set(x, 0.31, 0.166); radio.add(c); return c; });
    const eq = Array.from({ length: 7 }, (_, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.06, 0.006), new THREE.MeshStandardMaterial({ color: '#ff5a7a', emissive: '#ff3d6a', emissiveIntensity: 0.6 })); b.position.set(-0.06 + i * 0.02, 0.15, 0.16); radio.add(b); return b; });
    ['#e8c46a', '#c3163f', '#3f8f5f', '#c3c7cf', '#c3c7cf'].forEach((c, i) => { const t = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.05), mat(c, 0.4)); t.position.set(-0.14 + i * 0.07, 0.545, 0.05); radio.add(t); });
    [-0.42, 0.42].forEach(x => { const pa = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8), plata); pa.position.set(x, 0.6, 0); radio.add(pa); });
    const asa = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.86, 10), plata); asa.rotation.z = Math.PI / 2; asa.position.set(0, 0.68, 0); radio.add(asa);
    const antena = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 6), plata); antena.position.set(0.45, 0.85, -0.08); antena.rotation.z = -0.5; radio.add(antena);
    [cuerpo, frente, casete].forEach(m => { m.userData.accion = 'radio'; clic.push(m); });
    st0.radio = { parlantes, carretes, eq };
    vestir(radio, radio.children.slice(), 'boombox.glb', { medir: [cuerpo], porAncho: true, escala: 1.05 });
  }
  tag = null;

  /* muebles para la mitad de atrás del cuarto */
  add(new THREE.CylinderGeometry(2.6, 2.6, 0.03, 56), mat('#e3cdb4', 1), [0, 0.015, 10.6], { cast: false });
  add(new THREE.TorusGeometry(2.25, 0.05, 6, 80), mat('#e8a4b0', 1), [0, 0.035, 10.6], { cast: false, rot: [Math.PI / 2, 0, 0] });
  /* mesa de centro con libros, florero y vela */
  reemplazar('modern_coffee_table_01.glb', () => {
  add(R(1.9, 0.1, 1.05, 0.04), madera, [0, 0.5, 10.4]);
  [[-0.8, -0.4], [0.8, -0.4], [-0.8, 0.4], [0.8, 0.4]].forEach(([a, b]) => add(new THREE.CylinderGeometry(0.04, 0.03, 0.46, 10), madera, [a, 0.23, 10.4 + b])); }, { alto: 0.55 });
  ['#2f4a6a', '#c3163f', '#efe2d2'].forEach((c, i) => add(R(0.5 - i * 0.04, 0.06, 0.36, 0.01), mat(c, 0.8), [-0.45, 0.585 + i * 0.062, 10.3], { rot: [0, 0.2 * i, 0] }));
  reemplazar('ceramic_vase_01.glb', () => { add(new THREE.CylinderGeometry(0.09, 0.12, 0.3, 20), mat('#a9c7e8', 0.3), [0.45, 0.7, 10.45]);
  [[0, 0], [0.07, 0.05], [-0.06, 0.04]].forEach(([a, b], i) => add(new THREE.SphereGeometry(0.06, 12, 10), mat(['#e8607e', '#f2bcc3', '#e8c46a'][i]), [0.45 + a, 0.92 + i * 0.03, 10.45 + b])); }, { alto: 0.45, x: 0.45, z: 10.45 });
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16), mat('#fff6ec'), [0.05, 0.6, 10.65]);
  const llamaM = new THREE.MeshStandardMaterial({ color: '#ffd28a', emissive: '#ffb347', emissiveIntensity: 1.5 });
  add(new THREE.SphereGeometry(0.022, 10, 8), llamaM, [0.05, 0.68, 10.65], { cast: false });
  /* sillón junto a la mesa, mirando el mar */
  reemplazar('ArmChair_01.glb', () => { const g = new THREE.Group(); g.position.set(-4.8, 0, 11.2); g.rotation.y = 2.35; esc.add(g); const tela = mat('#c98b7b', 1), pata = mat('#6d4a30', 0.6);
    const pz = (geo, m, p) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.castShadow = true; o.receiveShadow = true; g.add(o); };
    pz(R(1.3, 0.4, 1.1, 0.12), tela, [0, 0.55, 0]); pz(R(1.3, 0.9, 0.28, 0.12), tela, [0, 1.0, -0.45]); pz(R(0.24, 0.55, 1.1, 0.1), tela, [-0.62, 0.8, 0]); pz(R(0.24, 0.55, 1.1, 0.1), tela, [0.62, 0.8, 0]);
    pz(R(0.9, 0.16, 0.8, 0.08), mat('#efe2d2', 1), [0, 0.82, 0.05]); pz(R(0.45, 0.4, 0.14, 0.07), mat('#e8c46a', 1), [0.25, 1.05, -0.24]);
    [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.4], [0.5, 0.4]].forEach(([a, b]) => pz(new THREE.CylinderGeometry(0.04, 0.03, 0.35, 8), pata, [a, 0.17, b])); }, { alto: 1.3, x: -4.8, z: 11.2, giro: 2.35 });
  /* lámpara de pie (sin luz propia; la pantalla se enciende de noche) */
  add(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 20), mat('#3b2a22', 0.5), [-6.6, 0.025, 12.6]);
  add(new THREE.CylinderGeometry(0.02, 0.02, 2.1, 8), mat('#3b2a22', 0.4), [-6.6, 1.05, 12.6]);
  const pantallaPie = new THREE.MeshStandardMaterial({ color: '#f6e3c7', roughness: 0.9, emissive: '#ffc27a', emissiveIntensity: 0, side: THREE.DoubleSide });
  add(new THREE.CylinderGeometry(0.22, 0.34, 0.4, 28, 1, true), pantallaPie, [-6.6, 2.25, 12.6]);
  /* banca bajo el ventanal con cojines */
  add(R(3.8, 0.45, 0.8, 0.06), blanco, [0, 0.23, 15.75]); add(R(3.6, 0.14, 0.72, 0.06), cojinM, [0, 0.52, 15.75]);
  reemplazar('throw_pillows_01.glb', () => [[-1.2, '#efe2d2'], [-0.4, '#e8c46a']].forEach(([x, c], i) => add(R(0.55, 0.45, 0.16, 0.08), mat(c, 1), [x, 0.82, 15.95], { rot: [-0.25, (i - 1) * 0.2, 0] })), { alto: 0.5, giro: Math.PI });
  reemplazar('throw_pillows_01.glb', () => add(R(0.55, 0.45, 0.16, 0.08), mat('#a9c7e8', 1), [1.1, 0.82, 15.95], { rot: [-0.25, 0.2, 0] }), { alto: 0.5, giro: Math.PI + 0.3 });
  /* mueble de discos (estantería baja con fundas de colores) */
  add(R(0.6, 1.0, 1.6, 0.04), mat('#8a5a3a', 0.65), [7.25, 0.5, 11.2]);
  for (let i = 0; i < 14; i++) add(new THREE.BoxGeometry(0.42, 0.34, 0.025), mat(['#c3163f', '#2f4a6a', '#e8c46a', '#3f6b4f', '#efe2d2', '#5b3a7a', '#d9805b'][i % 7], 0.7), [7.0, 0.25 + (i > 6 ? 0.46 : 0), 10.6 + (i % 7) * 0.17], { rot: [0, Math.PI / 2, (i % 3 - 1) * 0.06] });
  /* mesita con planta junto al sofá */
  reemplazar('side_table_01.glb', () => { add(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 28), madera, [-6.9, 0.7, 7.3]); add(new THREE.CylinderGeometry(0.05, 0.08, 0.68, 12), madera, [-6.9, 0.34, 7.3]); }, { alto: 0.725 });
  { const g0 = esc.children.length; planta(-6.9, 7.3, 0.55); esc.children.slice(g0).forEach(o => { o.position.y += 0.72; }); }
  /* cambiar las plantas simples por el modelo real cuando llegue */
  if (!EST) PLANTAS.forEach((p, i) => modelo('/modelos/' + (i % 2 ? 'potted_plant_04.glb' : 'potted_plant_02.glb')).then(m => {
    const viejos = esc.children.slice(p.desde, p.hasta); const b = new THREE.Box3(); viejos.forEach(o => b.expandByObject(o));
    ponerModelo(m, { alto: (b.max.y - b.min.y) * 1.15, x: p.x, y: b.min.y, z: p.z, giro: i * 1.7 }); viejos.forEach(o => { o.visible = false; });
  }).catch(() => {}));
  /* cuadros y guirnalda de luces en el muro del mar */
  [[-4.6, 3.4, 1.4, 1.1, '#a9c7e8'], [-4.3, 1.9, 0.8, 0.8, '#f2bcc3'], [4.5, 3.0, 1.2, 1.5, '#e8c46a'], [5.0, 4.6, 0.7, 0.7, '#3f6b4f']].forEach(([x, y, w, h, c]) => {
    const mc = add(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.05), mat('#c99a6b', 0.5), [x, y, 16.32]); add(new THREE.PlaneGeometry(w, h), mat(c, 0.9), [x, y, 16.29], { cast: false, rot: [0, Math.PI, 0] });
    if (!EST) modelo('/modelos/hanging_picture_frame_02.glb').then(m => { const o = m.clone(true); const b = new THREE.Box3().setFromObject(o), t = b.getSize(new THREE.Vector3()), cc = b.getCenter(new THREE.Vector3());
      const g = new THREE.Group(); o.position.sub(cc); g.add(o); g.scale.set((w + 0.3) / t.x, (h + 0.3) / t.y, 2); g.rotation.y = Math.PI; g.position.set(x, y, 16.3); prepararModelo(o, ['artwork', 'glass']); esc.add(g); mc.visible = false; }).catch(() => {});
  });
  const focoM = new THREE.MeshStandardMaterial({ color: '#fff1c9', emissive: '#ffcf7a', emissiveIntensity: 0.4 });
  for (let i = 0; i <= 18; i++) { const u = i / 18, x = -3.4 + u * 6.8, y = 6.2 - Math.sin(u * Math.PI) * 0.55; add(new THREE.SphereGeometry(0.05, 10, 8), focoM, [x, y, 16.2], { cast: false }); }
  { const pts = Array.from({ length: 25 }, (_, i) => { const u = i / 24; return new THREE.Vector3(-3.4 + u * 6.8, 6.25 - Math.sin(u * Math.PI) * 0.55, 16.21); });
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.008, 4), mat('#3b2a22')); esc.add(cable); }

  /* ===== Ambiente de temporada (datos.temporada): solo aparece si quien regala lo eligió en el editor =====
     Navidad: arbolito con luces que titilan y estrella, regalos, guirnalda de luces en el muro del fondo y nieve cayendo tras las ventanas.
     Verano: tabla de surf, pelota de playa, gaviotas volando afuera y cáusticas (reflejos del agua) moviéndose en el techo. */
  let AMB = null;
  if (TEMP === 'navidad') {
    const g = new THREE.Group(); g.position.set(-6.55, 0, -3.95); esc.add(g);
    const pon = (geo, mt, p, r, sombra = true) => { const o = new THREE.Mesh(geo, mt); o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = sombra; o.receiveShadow = true; g.add(o); return o; };
    /* arbolito: macetero, tronco y cuatro conos de pino */
    pon(new THREE.CylinderGeometry(0.42, 0.34, 0.44, 24), mat('#9e1f33', 0.55), [0, 0.22, 0]);
    pon(new THREE.CylinderGeometry(0.43, 0.43, 0.05, 24), mat('#d8b25a', 0.4), [0, 0.42, 0]);
    pon(new THREE.CylinderGeometry(0.13, 0.17, 0.5, 12), mat('#6b4428', 0.9), [0, 0.65, 0]);
    const pino = mat('#245c3d', 0.85), CAPAS = [[1.04, 1.25, 0.78], [0.88, 1.1, 1.42], [0.68, 0.95, 2.02], [0.45, 0.8, 2.55]];
    CAPAS.forEach(([r, h, y]) => pon(new THREE.ConeGeometry(r, h, 30), pino, [0, y + h / 2, 0]));
    const radioEn = y => { let r = 0; CAPAS.forEach(([cr, h, yb]) => { if (y >= yb && y <= yb + h) r = Math.max(r, cr * (1 - (y - yb) / h)); }); return r; };
    /* bolitas de colores repartidas sobre las capas */
    const bolasM = ['#c8243b', '#d8b25a', '#f2efe6', '#2e6fb5'].map(c => { const m = mat(c, 0.25); m.metalness = 0.45; return m; });
    let sem = 7; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    CAPAS.forEach(([, h, yb], ci) => { for (let k = 0; k < 9 - ci * 2; k++) { const a = rnd() * 6.28, y = yb + h * (0.08 + rnd() * 0.3), r = radioEn(y) + 0.05; pon(new THREE.SphereGeometry(0.075, 14, 10), bolasM[(k + ci) % 4], [Math.cos(a) * r, y, Math.sin(a) * r], null, false); } });
    /* luces en espiral: cuatro grupos que titilan alternados (cada grupo con su propio material) */
    const lucesM = ['#ffd58a', '#ff5a6e', '#ffe08a', '#7fb8ff'].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1 }));
    for (let i = 0; i < 64; i++) { const u = i / 63, y = 0.9 + u * 2.35, a = u * Math.PI * 2 * 4.5, r = radioEn(y) * 0.92 + 0.06; pon(new THREE.SphereGeometry(0.038, 10, 8), lucesM[i % 4], [Math.cos(a) * r, y, Math.sin(a) * r], null, false); }
    /* estrella de la punta con halo */
    const es = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.1 : 0.24, a = Math.PI / 2 + i * Math.PI / 5; es[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    /* 7 dic: la estrella ya no se ilumina (sin brillo propio ni halo): es de metal dorado y solo refleja la luz del cuarto */
    const estrellaM = new THREE.MeshStandardMaterial({ color: '#d9b45a', roughness: 0.35, metalness: 0.85 }); estrellaM.userData.sinBloom = true;
    const estrella = pon(new THREE.ExtrudeGeometry(es, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }).center(), estrellaM, [0, 3.52, 0], null, false);
    const haloE = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBrillo(), color: '#ffd27a', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); haloE.scale.setScalar(1.1); haloE.position.set(0, 3.52, 0); haloE.visible = false;
    /* regalos al pie del árbol */
    [[0.95, 0.55, 0.42, 0.38, '#c8243b', '#f2efe6', 0.3], [-0.15, 1.1, 0.34, 0.3, '#2e6b4a', '#d8b25a', -0.4], [1.05, -0.45, 0.3, 0.26, '#f2efe6', '#c8243b', 0.8]].forEach(([x, z, w, h, c, cinta, ry]) => {
      const caja = new THREE.Group(); caja.position.set(x, 0, z); caja.rotation.y = ry; g.add(caja);
      const b = new THREE.Mesh(R(w, h, w, 0.025), mat(c, 0.6)); b.position.y = h / 2; b.castShadow = true; b.receiveShadow = true; caja.add(b);
      const cm = mat(cinta, 0.45); [[w + 0.01, 0.06], [0.06, w + 0.01]].forEach(([a, d]) => { const c2 = new THREE.Mesh(new THREE.BoxGeometry(a, h + 0.01, d), cm); c2.position.y = h / 2; caja.add(c2); });
      [-0.6, 0.6].forEach(rz => { const l = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 18), cm); l.position.set(0, h + 0.05, 0); l.rotation.set(0, 0, rz); l.scale.set(1.3, 1, 1); caja.add(l); });
    });
    const luzArbol = new THREE.PointLight('#ffb870', 1, 6, 1.6); luzArbol.position.set(0, 1.9, 0.9); g.add(luzArbol);
    /* guirnalda de luces de colores colgando en ondas sobre las ventanas del fondo */
    const AN = [-7.7, -4.3, 0, 4.3, 7.7], ptsG = [], focosG = [];
    for (let k = 0; k < AN.length - 1; k++) for (let j = 0; j <= 20; j++) { if (k && !j) continue; const u = j / 20; ptsG.push(new THREE.Vector3(AN[k] + (AN[k + 1] - AN[k]) * u, 6.5 - Math.sin(u * Math.PI) * 0.4, -4.9)); }
    esc.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsG), 160, 0.01, 4), mat('#2a3a2a')));
    ptsG.forEach((p, i) => { if (i % 2) return; const f = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), lucesM[(i / 2) % 4]); f.position.set(p.x, p.y - 0.06, p.z + 0.02); esc.add(f); focosG.push(f); });
    /* nieve que cae afuera, detrás de las ventanas del fondo */
    const nN = movil ? 420 : 800, posN = new Float32Array(nN * 3), velN = new Float32Array(nN);
    for (let i = 0; i < nN; i++) { posN[i * 3] = (Math.random() - 0.5) * 20; posN[i * 3 + 1] = Math.random() * 10 - 1; posN[i * 3 + 2] = -6 - Math.random() * 11; velN[i] = 0.35 + Math.random() * 0.45; }
    const gN = new THREE.BufferGeometry(); gN.setAttribute('position', new THREE.BufferAttribute(posN, 3));
    const copoT = lienzo(32, 32, (x) => { const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); });
    const nieveM = new THREE.PointsMaterial({ map: copoT, size: 0.13, transparent: true, opacity: 0.95, depthWrite: false, fog: false });
    esc.add(new THREE.Points(gN, nieveM));
    let lamp = 0;
    AMB = {
      circulos: [[-6.55, -3.95, 0.95], [-5.6, -2.85, 0.3], [-6.7, -2.85, 0.25]],
      momento(M) { lamp = M.lamp; luzArbol.intensity = 1.2 + M.lamp * 7; nieveM.color.set(M.estrellas ? '#c9d2ff' : '#ffffff'); },
      cuadro(t, dt) {
        /* titileo alternado: cada grupo de luces sube y baja con su propio desfase */
        lucesM.forEach((m, i) => { m.emissiveIntensity = (0.5 + lamp * 1.2) * (0.35 + 0.65 * Math.max(0, Math.sin(t * 1.7 + i * 1.57))) + 0.15; });
        estrella.rotation.y = Math.sin(t * 0.7) * 0.5;
        const a = gN.attributes.position.array;
        for (let i = 0; i < nN; i++) { a[i * 3 + 1] -= velN[i] * dt; a[i * 3] += Math.sin(t * 0.8 + i) * 0.12 * dt; if (a[i * 3 + 1] < -1.2) { a[i * 3 + 1] = 9; a[i * 3] = (Math.random() - 0.5) * 20; } }
        gN.attributes.position.needsUpdate = true;
      },
    };
  } else if (TEMP === 'verano') {
    /* tabla de surf apoyada en el rincón del fondo */
    const tablaT = lienzo(256, 512, (x, w, h) => {
      x.fillStyle = '#2fb3c0'; x.fillRect(0, 0, w, h);
      [[0.3, '#ff7a59', 0.035], [0.345, '#ffd166', 0.018], [0.37, '#ffffff', 0.012], [0.66, '#ffffff', 0.012], [0.685, '#ffd166', 0.018], [0.73, '#ff7a59', 0.035]].forEach(([v, c, a]) => { x.fillStyle = c; x.fillRect(0, h * v, w, h * a); });
      for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    });
    const tabla = new THREE.Group(); tabla.position.set(-6.55, 1.62, -4.7); tabla.rotation.set(-0.13, 0.25, 0.1); esc.add(tabla);
    const tb = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshStandardMaterial({ map: tablaT, roughness: 0.35 })); tb.scale.set(0.4, 1.62, 0.065); tb.castShadow = true; tb.receiveShadow = true; tabla.add(tb);
    const quilla = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.14), mat('#1d6e78', 0.4)); quilla.position.set(0, -1.25, -0.09); tabla.add(quilla);
    /* pelota de playa (gajos de colores) junto a la alfombra */
    const pelotaT = lienzo(512, 256, (x, w, h) => { ['#ff5a5f', '#ffffff', '#ffd166', '#ffffff', '#2fb3c0', '#ffffff'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * w / 6, 0, w / 6 + 1, h); }); x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h * 0.07); x.fillRect(0, h * 0.93, w, h * 0.07); });
    const pelota = new THREE.Mesh(new THREE.SphereGeometry(0.36, 36, 24), new THREE.MeshStandardMaterial({ map: pelotaT, roughness: 0.4 })); pelota.position.set(1.75, 0.36, 2.7); pelota.castShadow = true; pelota.receiveShadow = true; esc.add(pelota);
    /* gaviotas: cuerpo y dos alas que aletean; dos sobre la cordillera y dos sobre el mar */
    const gavM = new THREE.MeshBasicMaterial({ color: '#343a4a', fog: false }); /* silueta oscura: se lee contra el cielo claro */
    const gaviotas = [[-3, 5.6, -13, 4.5, 0.16, 0], [3.5, 6.6, -15, 5.5, 0.12, 2], [-0.4, 4.9, 20, 1.7, 0.2, 1], [0.6, 4.4, 19.5, 1.4, 0.24, 3.5]].map(([cx, cy, cz, rx, sp, ph]) => { const mar = cz > 0;
      const gv = new THREE.Group(); gv.position.set(cx, cy, cz); gv.scale.setScalar(mar ? 0.85 : 1.4); esc.add(gv);
      /* silueta de frente (la clásica gaviota en "M"): cuerpo chico y dos alas abiertas hacia los lados que aletean */
      const cu = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), gavM); cu.scale.set(0.9, 0.8, 1.8); gv.add(cu);
      const alas = [-1, 1].map(lado => { const piv = new THREE.Group(); piv.position.x = lado * 0.05; gv.add(piv); const ala = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 0.16), gavM); ala.position.x = lado * 0.27; piv.add(ala);
        const punta = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.1), gavM); punta.position.x = lado * 0.16; const pp = new THREE.Group(); pp.position.x = lado * 0.27; pp.add(punta); ala.add(pp); return { piv, lado, pp }; });
      return { gv, alas, cx, cy, rx, sp, ph, mar };
    });
    /* cáusticas: la luz que rebota en el agua y se mueve en el techo, cerca de la ventana del mar */
    const causT = (() => { const N = 256, P = Array.from({ length: 26 }, () => [Math.random() * N, Math.random() * N]), c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), img = x.createImageData(N, N);
      for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) { let d1 = 1e9, d2 = 1e9; P.forEach(([qx, qy]) => { let dx = Math.abs(px - qx), dy = Math.abs(py - qy); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; });
        const v = Math.exp(-(Math.sqrt(d2) - Math.sqrt(d1)) * 0.22) * 255, k = (py * N + px) * 4; img.data[k] = v; img.data[k + 1] = v; img.data[k + 2] = v; img.data[k + 3] = 255; }
      x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2.4); return t; })();
    const caus = [0, 1].map(k => { const t = k ? causT.clone() : causT; if (k) { t.needsUpdate = true; t.repeat.set(2.3, 1.9); } const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 9), new THREE.MeshBasicMaterial({ map: t, color: '#bff4ff', transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = Math.PI / 2; m.position.set(0, 7.43, 11.5); esc.add(m); return m; });
    AMB = {
      circulos: [[-6.5, -4.55, 0.45], [1.75, 2.7, 0.4]],
      momento(M, m) { /* el mar muestra la hora contraria (OPUESTO): las gaviotas y las cáusticas siguen a la luz que hay en cada ventana */
        const Mm = MOMENTOS[OPUESTO[m] || 'noche'], nocheF = !!M.estrellas, nocheM = !!Mm.estrellas;
        gaviotas.forEach(g => { g.gv.visible = !(g.mar ? nocheM : nocheF); }); caus.forEach(c => { c.material.opacity = nocheM ? 0.04 : Mm.lamp ? 0.13 : 0.22; }); },
      cuadro(t) {
        gaviotas.forEach(g => { const a = t * g.sp + g.ph, dir = Math.cos(a); g.gv.position.x = g.cx + Math.sin(a) * g.rx; g.gv.position.y = g.cy + Math.sin(a * 2.3) * 0.35; g.gv.rotation.z = -dir * 0.12;
          const al = 0.2 + Math.sin(t * 6 + g.ph * 3) * 0.45; g.alas.forEach(w => { w.piv.rotation.z = w.lado * al; w.pp.rotation.z = -w.lado * (0.55 + al * 0.5); }); });
        caus[0].material.map.offset.set(t * 0.012, t * 0.007); caus[1].material.map.offset.set(-t * 0.009, t * 0.011);
        pelota.rotation.y = Math.sin(t * 0.5) * 0.4; pelota.rotation.z = Math.sin(t * 0.8) * 0.05;
      },
    };
  }


  tag = 'cabina'; /* cabina telefónica roja en el rincón junto a la ventana del mar. No es parte del recorrido:
     queda con candado hasta terminar el corazón; abierta, la puerta queda entreabierta y se enciende la luz de adentro */
  const CAB = (() => {
    const g = new THREE.Group(); g.position.set(6.55, 0, 15.45); g.rotation.y = Math.PI; esc.add(g); /* la puerta (+z local) mira al cuarto */
    const rojo = new THREE.MeshStandardMaterial({ color: '#b3122b', roughness: 0.42, metalness: 0.05 }), rojoO = mat('#7e0c1f', 0.5);
    const pon = (geo, mt, p, padre = g, sombra = true) => { const o = new THREE.Mesh(geo, mt); o.position.set(...p); o.castShadow = sombra; o.receiveShadow = true; padre.add(o); return o; };
    const clicC = [];
    pon(R(1.46, 0.14, 1.46, 0.03), rojoO, [0, 0.07, 0]);
    [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]].forEach(([x, z]) => pon(R(0.13, 2.82, 0.13, 0.03), rojo, [x, 1.55, z]));
    /* vidrio con su reja de ventanitas (3 columnas × 7 filas), pintado en un lienzo con los vidrios semitransparentes */
    const vidrioT = lienzo(192, 448, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(205,232,240,0.22)'; x.fillRect(0, 0, w, h); x.fillStyle = '#b3122b';
      x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10); x.fillRect(0, 0, 10, h); x.fillRect(w - 10, 0, 10, h);
      for (let i = 1; i < 3; i++) x.fillRect(i * w / 3 - 5, 0, 10, h); for (let j = 1; j < 7; j++) x.fillRect(0, j * h / 7 - 4, w, 8); });
    const vidrioM = new THREE.MeshStandardMaterial({ map: vidrioT, transparent: true, roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    const panel = (padre, conVidrio) => { /* zócalo macizo abajo, vidrio arriba */
      const z0 = pon(R(1.12, 0.5, 0.06, 0.02), rojo, [0, 0.4, 0], padre); clicC.push(z0);
      if (conVidrio) { const v = pon(new THREE.PlaneGeometry(1.12, 2.1), vidrioM, [0, 1.71, 0], padre, false); v.userData.sinDorado = true; clicC.push(v); }
      else { const m = pon(R(1.12, 2.1, 0.05, 0.02), rojo, [0, 1.71, 0], padre); clicC.push(m); }
    };
    const lado = (x, ry) => { const p = new THREE.Group(); p.position.set(x, 0, 0); p.rotation.y = ry; g.add(p); panel(p, true); };
    lado(-0.62, Math.PI / 2); lado(0.62, Math.PI / 2);
    const fondo = new THREE.Group(); fondo.position.set(0, 0, -0.62); g.add(fondo); panel(fondo, false);
    /* puerta con bisagra a un lado: se entreabre al desbloquearse */
    const bisagra = new THREE.Group(); bisagra.position.set(-0.56, 0, 0.64); g.add(bisagra);
    const hoja = new THREE.Group(); hoja.position.set(0.56, 0, 0); bisagra.add(hoja); panel(hoja, true);
    const oro = new THREE.MeshStandardMaterial({ color: '#e2b356', roughness: 0.3, metalness: 0.8 });
    const manilla = pon(new THREE.BoxGeometry(0.035, 0.36, 0.05), oro, [0.42, 1.25, 0.06], hoja); clicC.push(manilla);
    /* candado colgando de la manilla */
    const candado = new THREE.Group(); candado.position.set(0.42, 1.03, 0.1); hoja.add(candado);
    pon(R(0.17, 0.15, 0.07, 0.025), oro, [0, -0.06, 0], candado).userData.accion = 'cabina';
    const arco = pon(new THREE.TorusGeometry(0.055, 0.014, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: '#c9c9cf', roughness: 0.3, metalness: 0.9 }), [0, 0.02, 0], candado);
    pon(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 10), mat('#3b1a10', 0.6), [0, -0.07, 0.036], candado, false).rotation.x = Math.PI / 2;
    candado.children.forEach(o => { o.userData.accion = 'cabina'; clic.push(o); });
    /* cabecera con el letrero TELÉFONO (se ilumina al abrirse) y techo escalonado */
    pon(R(1.46, 0.36, 1.46, 0.03), rojo, [0, 3.13, 0]);
    const letreroT = lienzo(512, 96, (x, w, h) => { x.fillStyle = '#16121a'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff7e6'; x.font = '700 58px Mulish, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TELÉFONO', w / 2, h / 2 + 3); });
    const letreroM = new THREE.MeshStandardMaterial({ map: letreroT, emissive: '#ffffff', emissiveMap: letreroT, emissiveIntensity: 0.05, roughness: 0.5 });
    [[0, 0.735, 0], [0, -0.735, Math.PI], [0.735, 0, Math.PI / 2], [-0.735, 0, -Math.PI / 2]].forEach(([x, z, ry]) => { const l = pon(new THREE.PlaneGeometry(1.1, 0.2), letreroM, [x, 3.13, z], g, false); l.rotation.y = ry; l.userData.sinDorado = true; clicC.push(l); });
    pon(R(1.56, 0.08, 1.56, 0.03), rojoO, [0, 3.35, 0]);
    pon(R(1.3, 0.2, 1.3, 0.09), rojo, [0, 3.48, 0]);
    pon(R(0.46, 0.13, 0.46, 0.05), rojo, [0, 3.64, 0]);
    /* adentro: teléfono negro con su auricular y cable, y una lámpara chica en el techo */
    const negro = mat('#1c1a1f', 0.35), cromo = new THREE.MeshStandardMaterial({ color: '#d8d8de', roughness: 0.25, metalness: 0.9 });
    const tel = new THREE.Group(); tel.position.set(0, 1.55, -0.52); g.add(tel);
    pon(R(0.32, 0.42, 0.13, 0.04), negro, [0, 0, 0], tel);
    pon(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 24), cromo, [0, 0.06, 0.07], tel).rotation.x = Math.PI / 2;
    pon(R(0.16, 0.08, 0.03, 0.01), cromo, [0, -0.12, 0.07], tel);
    const auricular = new THREE.Group(); auricular.position.set(0.2, 0.02, 0.05); tel.add(auricular);
    pon(new THREE.CapsuleGeometry(0.032, 0.2, 6, 12), negro, [0, 0, 0], auricular);
    [-0.13, 0.13].forEach(y => pon(new THREE.SphereGeometry(0.045, 14, 10), negro, [0, y, 0.015], auricular));
    const cable = new THREE.CatmullRomCurve3([new THREE.Vector3(0.21, -0.12, 0.05), new THREE.Vector3(0.24, -0.3, 0.1), new THREE.Vector3(0.12, -0.38, 0.12), new THREE.Vector3(0.05, -0.22, 0.07)]);
    tel.add(new THREE.Mesh(new THREE.TubeGeometry(cable, 24, 0.008, 5), negro));
    const repisa = pon(R(0.5, 0.04, 0.24, 0.01), mat('#5a3b28', 0.7), [0, 1.05, -0.47]);
    pon(R(0.3, 0.05, 0.2, 0.01), mat('#d8c9a8', 0.8), [0.02, 1.1, -0.47]); /* guía telefónica */
    const lamparaM = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd89a', emissiveIntensity: 0 });
    pon(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 20), lamparaM, [0, 2.92, 0], g, false);
    const luz = new THREE.PointLight('#ffcf8a', 0, 4.5, 1.6); luz.position.set(0, 2.6, 0); g.add(luz);
    clicC.forEach(o => { o.userData.accion = 'cabina'; clic.push(o); });
    const S = { abierta: false, puerta: 0, meta: 0, timbre: 0 };
    return {
      poner(abierta) { S.abierta = abierta; S.meta = abierta ? -0.55 : 0; candado.visible = !abierta; },
      abrirPuerta(on) { S.meta = on ? -1.25 : S.abierta ? -0.55 : 0; },
      sonar() { S.timbre = 3.2; },
      cuadro(t, dt) {
        S.puerta += (S.meta - S.puerta) * Math.min(1, dt * 3); bisagra.rotation.y = S.puerta;
        const on = S.abierta ? 1 : 0; luz.intensity += (on * (2.4 + Math.sin(t * 2) * 0.15) - luz.intensity) * Math.min(1, dt * 2.5);
        lamparaM.emissiveIntensity = luz.intensity * 0.55; letreroM.emissiveIntensity = 0.05 + luz.intensity * 0.3;
        if (S.timbre > 0) { S.timbre -= dt; const r = Math.sin(t * 7) > 0 ? 1 : 0; auricular.rotation.z = r * Math.sin(t * 60) * 0.12; auricular.position.y = 0.02 + r * Math.abs(Math.sin(t * 60)) * 0.012; }
        else { auricular.rotation.z = 0; auricular.position.y = 0.02; }
      },
    };
  })();
  tag = null;

  /* aura dorada y enfoque */
  const FOCOS = {
    corazon: { c: [0, 1.8, 5.0], p: [0, 2.15, 7.3], e: 1.9 },
    carta: { c: [-1.75, 1.05, 0.6], p: [-1.75, 2.25, 1.75], e: 1.4 },
    disco: { c: [4.2, 1.15, -0.6], p: [3.35, 2.15, 1.05], e: 1.5 },
  };
  FOCOS.reloj = { c: [2.15, 3.7, -4.95], p: [2.05, 3.2, -2.2], e: 1.6 };
  FOCOS.telescopio = { c: [1.55, 1.3, 14.4], p: [0.6, 2.1, 11.9], e: 1.5 };
  FOCOS.radio = { c: [6.95, 1.2, 8], p: [4.5, 1.85, 8], e: 1.4 };
  FOCOS.calendario = { c: [-7.8, 2.45, -2.5], p: [-5.4, 2.4, -2.5], e: 1.6 };
  FOCOS.consola = { c: [0.1, 0.85, 10.15], p: [0.15, 1.3, 11.4], e: 0.6 };
  FOCOS.librero = { c: [7.4, 1.25, -1.7], p: [4.0, 1.55, -1.7], e: 2.8 };
  FOCOS.ventana = { c: [0, 3.3, 16.3], p: [0, 3.0, 8.4], e: 2.2 };
  FOCOS.cuadro = { c: [-7.8, 2.75, 0.4], p: [-4.0, 2.7, 0.4], e: 2.3 };
  FOCOS.cabina = { c: [6.55, 1.7, 15.4], p: [4.75, 2.1, 12.25], e: 2.6 }; /* fuera del recorrido (ESTACIONES de cuarto.jsx no la incluye) */
  { const v = new THREE.Vector3(0, 0.52, -0.47).applyAxisAngle(new THREE.Vector3(0, 1, 0), 1.06).add(new THREE.Vector3(5.7, 0.75, 3.2)); const f = new THREE.Vector3(0, 0, -3.0).applyAxisAngle(new THREE.Vector3(0, 1, 0), 1.06).add(v); FOCOS.tv = { c: v.toArray(), p: [f.x, f.y + 0.35, f.z], e: 1.9 }; }
  const auraT = lienzo(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,230,150,.75)'); g.addColorStop(0.45, 'rgba(255,198,84,.4)'); g.addColorStop(1, 'rgba(255,180,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const destelloT = lienzo(64, 64, x => { x.translate(32, 32); const g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(1, 'rgba(255,210,110,0)'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 6 : 30, a = i * Math.PI / 4; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); });
  const OFF = new Set(opts.apagadas || []);
  const estDe = o => { while (o) { if (o.userData && o.userData.est) return o.userData.est; o = o.parent; } return null; };
  esc.children.forEach(o => { if (OFF.has(o.userData.est)) o.visible = false; });
  for (let i = clic.length - 1; i >= 0; i--) if (OFF.has(estDe(clic[i]))) clic.splice(i, 1);
  OFF.forEach(k => { delete FOCOS[k]; });
  const auras = Object.entries(FOCOS).map(([k, f], idx) => {
    const g = new THREE.Group(); g.position.set(...f.c); esc.add(g);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: auraT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
    halo.scale.setScalar(f.e); g.add(halo);
    const chis = Array.from({ length: 5 }, (_, i) => { const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: destelloT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); d.userData = { f: i * 1.26 + idx, r: f.e * (0.32 + (i % 3) * 0.06) }; g.add(d); return d; });
    return { k, g, halo, chis, e: f.e };
  });
  /* brillo dorado en los materiales que se pueden tocar */
  clic.forEach(o => { if (!o.userData.sinDorado && o.material && o.material.emissive && !o.material.userData.dorado) { const orig = o.material; o.material = orig.clone(); copias(orig).push(o.material); o.material.userData.dorado = true; o.material.emissive = new THREE.Color('#ffb84a'); } });

  /* polvo en la luz */
  const nP = movil ? 160 : 300, pos = new Float32Array(nP * 3);
  for (let i = 0; i < nP; i++) { pos[i * 3] = (Math.random() - 0.5) * 12; pos[i * 3 + 1] = Math.random() * 5; pos[i * 3 + 2] = -4.5 + Math.random() * 8; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const polvo = new THREE.Points(pg, new THREE.PointsMaterial({ map: brilloT, size: 0.07, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  esc.add(polvo);

  /* estado */
  const st = { prog: 0, ultProg: 0, puntero: [0, 0], latido: 0, suena: false, vel: 0, chispas: [], yaw: 0, yawVel: 0, arrastre: null, giro: null, gYaw: 0, gPitch: 0, foco: null, auto: false, pausa: false, libre: false, avance: 0.35, avVel: 0, pitch: 0, x: 0, z: 11.8, yawS: 0, destino: null, paso: 0, rapidez: 0 };
  /* caminar libre: límites del cuarto y muebles que no se atraviesan (círculos [x, z, radio] y rectángulos [x1, x2, z1, z2]) */
  const OJOS = 2.35, CUERPO = 0.35, LIM = { x1: -6.7, x2: 6.7, z1: -3.9, z2: 15.2 };
  const CIRCULOS = [[0, 5.0, 0.7], [-1.8, 0.6, 1.05], [1.55, 14.4, 0.5], [-4.8, 11.2, 0.85], [-6.6, 12.6, 0.35], [-6.9, 7.3, 0.45], [5.7, 3.2, 0.95], [-6.3, 3.4, 0.45],
    [-7, 11, 0.7], [7, 12, 0.6], [-6.6, -4.2, 0.75], [6.7, -4.0, 0.65], [-6.8, 3.6, 0.5]];
  if (AMB) CIRCULOS.push(...AMB.circulos);
  const RECTS = [[3.05, 5.55, -0.95, -0.05], [7.05, 8, -2.85, -0.55], [-8, -6.2, 3.6, 6.4], [6.6, 8, 6.75, 9.25], [6.9, 8, 10.35, 12.05], [-0.98, 0.98, 9.85, 10.95], [-2, 2, 15.3, 16.3], [5.8, 8, 14.7, 16.3]]; /* el último es la cabina */
  const resolver = (x, z) => {
    for (let k = 0; k < 2; k++) {
      x = Math.max(LIM.x1, Math.min(LIM.x2, x)); z = Math.max(LIM.z1, Math.min(LIM.z2, z));
      CIRCULOS.forEach(([cx, cz, r]) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), m = r + CUERPO; if (d < m) { const u = d > 1e-4 ? 1 / d : 0; x = cx + (u ? dx * u : 1) * m; z = cz + dz * u * m; } });
      RECTS.forEach(([a, b, c, d]) => { const qx = Math.max(a, Math.min(b, x)), qz = Math.max(c, Math.min(d, z)), dx = x - qx, dz = z - qz, dd = Math.hypot(dx, dz);
        if (dd < CUERPO) { if (dd > 1e-4) { x = qx + dx / dd * CUERPO; z = qz + dz / dd * CUERPO; } else { const op = [[x - a, a - CUERPO, null], [b - x, b + CUERPO, null], [z - c, null, c - CUERPO], [d - z, null, d + CUERPO]].sort((p, q) => p[0] - q[0])[0]; if (op[1] !== null) x = op[1]; else z = op[2]; } } });
    }
    return [x, z];
  };
  const caminar = d => { if (!d) return; const a = st.yaw + st.gYaw * 0.9, nx = st.x - Math.sin(a) * d, nz = st.z - Math.cos(a) * d; const [rx, rz] = resolver(nx, nz); st.paso += Math.hypot(rx - st.x, rz - st.z); st.x = rx; st.z = rz; };
  /* 20 dic: personaje que recorre el cuarto (datos.personaje: 'el' o 'ella'). st.x/st.z pasa a ser donde está parado y la cámara lo sigue desde atrás (tercera persona).
     ?personaje=el|ella|no lo fuerza para probar */
  const QUIEN = (() => { const q = new URLSearchParams(location.search).get('personaje'); const v = q || opts.personaje; return !EST && ['el', 'ella'].includes(v) ? v : ''; })();
  const PJ = QUIEN ? crearPersonaje(QUIEN, cargador, esc) : null;
  const conPJ = () => PJ && PJ.listo;
  let caminoA = null; /* se arma la primera vez que camina */
  const irA = (x, z) => { const [dx, dz] = resolver(x, z); st.destino = { x: dx, z: dz }; st.ruta = null;
    if (conPJ()) { if (!caminoA) caminoA = crearCaminos(LIM, (a, b) => { const [u, w] = resolver(a, b); return Math.hypot(u - a, w - b) < 0.02; }); st.ruta = caminoA(st.x, st.z, dx, dz); st.largo = st.ruta.reduce((s, q, i, R) => { const o = i ? R[i - 1] : st; return s + Math.hypot(q.x - o.x, q.z - o.z); }, 0); } };
  /* dónde se para frente a un objeto: al lado de la cámara de ese objeto, para no taparlo */
  const lugarDe = k => { const f = FOCOS[k], dx = f.c[0] - f.p[0], dz = f.c[2] - f.p[2], d = Math.hypot(dx, dz) || 1;
    return [1, -1].map(l => { const x = f.p[0] + dx * 0.35 - dz / d * 1.6 * l, z = f.p[2] + dz * 0.35 + dx / d * 1.6 * l, [rx, rz] = resolver(x, z); return [rx, rz, Math.hypot(rx - x, rz - z)]; }).sort((a, b) => a[2] - b[2])[0]; };
  /* tocar un objeto: camina hasta él y recién ahí se acerca la cámara (otro toque mientras camina = llegar al tiro) */
  const irFoco = k => { if (st.foco) { st.foco = null; avisar('sinfoco'); } const [x, z] = lugarDe(k); if (Math.hypot(x - st.x, z - st.z) < 0.6) return false; irA(x, z); st.pend = k; st.pendT = 0; return true; };
  /* marca dorada en el piso al tocar para caminar */
  const marcaPiso = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 40), new THREE.MeshBasicMaterial({ color: '#ffc85a', transparent: true, opacity: 0, depthWrite: false }));
  marcaPiso.rotation.x = -Math.PI / 2; marcaPiso.position.y = 0.03; esc.add(marcaPiso);
  const v3 = (a) => new THREE.Vector3(...a);
  const camPos = VISTAS.map(v => v3(v[0])), camMira = VISTAS.map(v => v3(v[1]));
  const curvaP = new THREE.CatmullRomCurve3(camPos), curvaM = new THREE.CatmullRomCurve3(camMira);
  const suave = { p: new THREE.Vector3().copy(camPos[0]), m: new THREE.Vector3().copy(camMira[0]) };

  const nubesMat = nubeM;
  let momentoActual = null;
  /* acabado de cámara (postproceso): brillo suave alrededor de las luces (bloom), viñeta en las esquinas,
     un poco más de contraste y grano de película muy leve. No en el modo estudio (fotos con fondo transparente) */
  const fx = EST || /[?&]fx=0/.test(location.search) ? null : (() => { /* ?fx=0 lo apaga para comparar */
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: movil ? 2 : 4 });
    const c = new EffectComposer(ren, rt);
    c.addPass(new RenderPass(esc, cam));
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.55, 1.05); c.addPass(bloom);
    c.addPass(new OutputPass());
    /* estilo maqueta: desenfoque que crece hacia arriba y abajo de la pantalla (una pasada en el celular, dos en el computador) */
    const tilt = [];
    if (MAQ) for (let i = 0; i < (movil ? 1 : 2); i++) { const hp = new ShaderPass(HorizontalTiltShiftShader), vp = new ShaderPass(VerticalTiltShiftShader); tilt.push(hp, vp); c.addPass(hp); c.addPass(vp); }
    const acabado = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, t: { value: 0 }, vig: { value: MAQ ? 0.7 : 0.55 }, grano: { value: movil ? 0.025 : 0.03 }, sat: { value: MAQ ? 1.22 : 1 }, tibio: { value: MAQ ? 1 : 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float t, vig, grano, sat, tibio; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5;
          float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)); c.rgb = mix(vec3(l), c.rgb, sat);
          c.rgb *= mix(vec3(1.0), vec3(1.04, 1.0, 0.95), tibio);
          c.rgb *= 1.0 - dot(d, d) * vig;
          c.rgb = clamp((c.rgb - 0.5) * 1.05 + 0.5, 0.0, 1.0);
          c.rgb += (h(vUv * 917.0 + fract(t) * 61.0) - 0.5) * grano;
          gl_FragColor = c; }`,
    });
    c.addPass(acabado);
    return { c, bloom, acabado, tilt };
  })();
  const aplicarMomento = m => {
    const M = MOMENTOS[m] || MOMENTOS.manana; momentoActual = m;
    marMat.map.dispose(); marMat.map = texMar(MOMENTOS[OPUESTO[m] || 'noche'], m === 'tarde' ? avanceSol(16, 20) : null); marMat.needsUpdate = true; st.marHora = Date.now();
    pintarAgua(MOMENTOS[OPUESTO[m] || 'noche'], m === 'tarde' ? avanceSol(16, 20) : null);
    solFondo.visible = m === 'madrugada';
    { const L = PAISAJE[m] || PAISAJE.manana, U = paisaje.U; U.solDir.value.set(...L.dir).normalize(); U.solCol.value.set(L.sol[0]).multiplyScalar(L.sol[1]);
      U.cieloC.value.set(L.cielo[0]).multiplyScalar(L.cielo[1]); U.sueloC.value.set(L.suelo[0]).multiplyScalar(L.suelo[1]); U.bruma.value.set(L.bruma); U.brumaK.value = L.k * (TEMP === 'verano' ? 0.3 : 1); }
    /* 10 dic: el telescopio apunta siempre al ventanal del mar, a cualquier hora (antes de noche y de madrugada giraba hacia el fondo y cruzaba el cuarto) */
    teleMeta.copy(TELE_MAR);
    cielo.material.map.dispose(); cielo.material.map = texCieloM(M.cielo, M.estrellas, M.nube); cielo.material.needsUpdate = true;
    sol.color.set(M.sol[0]); sol.intensity = M.sol[1]; sol.position.set(...M.sol[2]);
    hemi.color.set(M.hemi[0]); hemi.groundColor.set(M.hemi[1]); hemi.intensity = M.hemi[2];
    if (MAQ) { /* estilo maqueta: sol más dorado y luz de suelo más cálida (de noche casi no cambia, porque ahí manda la luz de las lámparas) */
      sol.color.lerp(new THREE.Color('#ffc98f'), 0.4); sol.intensity *= 1.1; hemi.groundColor.lerp(new THREE.Color('#e9a070'), 0.35); }
    relleno.intensity = M.lamp > 0.5 ? 0.15 : 0.6;
    if (esc.background) esc.background.set(M.fondo); if (esc.fog) esc.fog.color.set(M.fondo); ren.toneMappingExposure = M.expo * (MAQ ? 0.92 : 1);
    nubesMat.emissiveIntensity = M.nube; nubesMat.color.set(M.estrellas ? '#4a4f78' : '#ffffff');
    pantallaPie.emissiveIntensity = M.lamp * 1.2; focoM.emissiveIntensity = 0.4 + M.lamp * 1.6; llamaM.emissiveIntensity = 1.2 + M.lamp;
    lamparas.forEach(l => { l.luz.intensity = M.lamp * 9 * (l.f || 1); l.pantallaM.emissiveIntensity = M.lamp * 1.3; });
    /* luz rebotada, luz de las ventanas (el ventanal del mar muestra la hora opuesta) y brillo de las luces */
    esc.environmentIntensity = M.env;
    luzFondo.color.set(M.vent[0]); luzFondo.intensity = M.vent[1];
    { const O = MOMENTOS[OPUESTO[m] || 'noche']; luzMar.color.set(m === 'tarde' ? M.vent[0] : O.vent[0]); luzMar.intensity = (m === 'tarde' ? M.vent[1] : O.vent[1]) * 0.9; }
    luzGuirnalda.intensity = M.lamp * 3;
    if (fx) fx.bloom.strength = M.bloom;
    if (AMB) AMB.momento(M, m);
  };
  aplicarMomento((() => { try { const q = new URLSearchParams(location.search).get('hora'); if (q && MOMENTOS[q]) return q; } catch (e) {} return momentoDeHora(); })());
  const tamano = () => { const w = canvas.clientWidth, h = canvas.clientHeight; ren.setSize(w, h, false); if (fx) { fx.c.setPixelRatio(ren.getPixelRatio()); fx.c.setSize(w, h); } cam.aspect = w / h; cam.fov = w < h ? 62 : 42; cam.updateProjectionMatrix();
    if (fx) fx.tilt.forEach((p, i) => { const px = (i % 2 ? h : w) * ren.getPixelRatio(); if (i % 2) p.uniforms.v.value = 4.5 / px; else p.uniforms.h.value = 4.5 / px; }); };
  tamano(); window.addEventListener('resize', tamano);

  /* tocar */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const sacarLibro = i => {
    const L = st0.libros; if (L.sacado !== null) return;
    L.sacado = i; L.t = 0; avisarLuego = 'libro:' + i;
  };
  let avisarLuego = null;
  const tocar = e => {
    const r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam); const h = ray.intersectObjects(clic, false)[0];
    if (h) {
      const a = h.object.userData.accion, nl = h.object.userData.libro;
      if ((a === 'corazon' && !corEst.on) || (a === 'consola' && !conEst.on)) { if (st.foco) { st.foco = null; avisar('sinfoco'); } return; }
      if (a === 'librero' && st.foco === 'librero') { if (nl !== undefined) sacarLibro(nl); return; }
      if (st.foco === a) avisar(a);
      else if (conPJ() && st.libre && st.pend !== a && irFoco(a)) { /* va caminando */ }
      else { st.foco = a; st.pend = null; if (!st.libre) st.yaw = 0; st.yawVel = 0; st.destino = null; avisar('foco:' + a); }
    } else if (st.foco) { st.foco = null; avisar('sinfoco'); }
    else if (st.libre) {
      const hp = ray.intersectObject(piso, false)[0];
      if (hp) { st.pend = null; irA(hp.point.x, hp.point.z); const { x: dx, z: dz } = st.destino; marcaPiso.position.x = dx; marcaPiso.position.z = dz; marcaPiso.material.opacity = 0.9; marcaPiso.scale.setScalar(0.6); }
    }
  };
  canvas.addEventListener('click', e => { if (st.movido) { st.movido = false; return; } tocar(e); });
  const finTour = () => { if (st.tour) { st.tour = null; avisar('tourfin'); } };
  const bajar = e => { finTour(); st.arrastre = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, dy: 0, horiz: null }; st.movido = false; st.yawVel = 0; st.avVel = 0; };
  const arrastrar = e => {
    const a = st.arrastre; if (!a) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (a.horiz === null && Math.hypot(dx, dy) > 6) a.horiz = Math.abs(dx) > Math.abs(dy);
    if (!a.horiz) {
      if (!st.libre || st.foco) return;
      const pv = (dy - (a.dy || 0)) * 0.0015; a.dy = dy;
      st.destino = null; st.pend = null; caminar(pv * 6); st.avVel = pv * 0.5; st.movido = true; return;
    }
    const ahora = performance.now(), paso = (dx - a.dx) * (st.libre ? 0.0026 : 0.003);
    st.yaw = st.libre ? st.yaw + paso : Math.max(-1.05, Math.min(1.05, st.yaw + paso));
    st.yawVel = paso / Math.max(8, ahora - a.t) * 16; a.dx = dx; a.t = ahora; st.movido = true;
  };
  const soltar = () => { st.arrastre = null; };
  canvas.addEventListener('pointerdown', bajar); window.addEventListener('pointermove', arrastrar); window.addEventListener('pointerup', soltar); window.addEventListener('pointercancel', soltar);
  const orientar = e => {
    if (e.alpha == null && e.beta == null) return;
    if (!st.giro) st.giro = { a: e.alpha || 0, b: e.beta || 0 };
    let da = (e.alpha || 0) - st.giro.a; if (da > 180) da -= 360; if (da < -180) da += 360;
    st.gYaw = Math.max(-1.2, Math.min(1.2, da * Math.PI / 180));
    st.gPitch = Math.max(-0.5, Math.min(0.5, ((e.beta || 0) - st.giro.b) * Math.PI / 180));
    st.giroVivo = true;
  };
  const mover = e => { st.puntero = [(e.clientX / window.innerWidth - 0.5) * 2, (e.clientY / window.innerHeight - 0.5) * 2]; };
  window.addEventListener('pointermove', mover);

  /* chispas de corazones */
  const corT = lienzo(64, 64, x => { x.fillStyle = '#ff6f8f'; x.font = '52px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♥', 32, 36); });
  /* estallido de destellos dorados al aparecer algo (stars burst) */
  const estallido = (pos, k = 1) => {
    for (let i = 0; i < 22; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: destelloT, color: i % 3 ? '#ffd27a' : '#ff8fb0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.position.copy(pos); s.scale.setScalar((0.12 + Math.random() * 0.14) * k);
      const a = Math.random() * Math.PI * 2, v = 0.8 + Math.random() * 1.4;
      s.userData = { v: new THREE.Vector3(Math.cos(a) * v * k, (0.6 + Math.random() * 1.6) * k, Math.sin(a) * v * k), vida: 1 };
      esc.add(s); st.chispas.push(s);
    }
  };
  const latir = () => {
    st.latido = 1;
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: corT, transparent: true, depthWrite: false }));
      s.position.copy(corazon.position); s.scale.setScalar(0.18 + Math.random() * 0.12);
      s.userData = { v: new THREE.Vector3((Math.random() - 0.5) * 1.6, 1 + Math.random() * 1.4, (Math.random() - 0.3) * 1.2), vida: 1 };
      esc.add(s); st.chispas.push(s);
    }
  };

  let ultimo = performance.now(), vivo = true, listo = false;
  /* en el celular se dibuja a ~30 cuadros por segundo (no 60 ni 120): todo se mueve con dt, así que solo baja el gasto de batería y calor */
  const CUADRO_MIN = movil && !EST ? 30 : 0;
  const loop = ahora => {
    if (!vivo) return;
    if (CUADRO_MIN && ahora - ultimo < CUADRO_MIN) { requestAnimationFrame(loop); return; }
    const dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora; const t = ahora / 1000;
    /* cámara por recorrido */
    const n = VISTAS.length - 1, seg = st.prog * n, i0 = Math.min(n - 1, Math.floor(seg)), f = seg - i0;
    const pausa = f < 0.2 ? 0 : f > 0.8 ? 1 : (f - 0.2) / 0.6; const e = pausa * pausa * (3 - 2 * pausa);
    const u = (i0 + e) / n;
    let objP = curvaP.getPoint(u), objM = curvaM.getPoint(u);
    if (st.deco && cam.aspect < 1 && !st.foco) { objP.x += 1.6; objM.x += 2.4; objP.z += 1.0; objM.y -= 0.4; }
    if (Math.abs(st.prog - st.ultProg) > 0.002 && st.foco) { st.foco = null; avisar('sinfoco'); }
    if (st.libre && st.focoAnt && !st.foco) { /* al salir de un objeto se queda parado frente a él */
      const f = FOCOS[st.focoAnt]; if (f) { const [px, pz] = conPJ() ? lugarDe(st.focoAnt) : resolver(f.p[0], f.p[2]); st.x = px; st.z = pz; st.yaw = Math.atan2(-(f.c[0] - f.p[0]), -(f.c[2] - f.p[2])); st.yawS = st.yaw; st.yawVel = 0; st.avVel = 0; }
    }
    st.focoAnt = st.foco;
    if (st.tour && st.tour.fase === 'ver' && !st.tourPausa) { st.tour.t += dt; if (st.tour.t > st.tour.espera) { st.foco = null; avisar('sinfoco'); st.tour.i++; if (st.tour.i >= st.tour.lista.length) { st.tour = null; avisar('tourfin'); } else { st.tour.fase = 'ir'; st.tour.puesto = false; } } }
    { const v = dt * 0.42; PER.t = PER.meta > PER.t ? Math.min(PER.meta, PER.t + v) : Math.max(PER.meta, PER.t - v * 1.3); ponerPersiana(); if (PER.avisar && PER.t === PER.meta) { PER.avisar = false; avisar(PER.meta ? 'persiana:abajo' : 'persiana:arriba'); } }
    /* el telescopio se mantiene (slerp) mirando al ventanal del mar */
    teleGuia.position.set(1.55, 1.32, 14.4); teleGuia.lookAt(teleMeta); teleGuia.rotateY(Math.PI); cabeza.quaternion.slerp(teleGuia.quaternion, 1 - Math.pow(0.35, dt));
    if (solFondo.visible) solFondo.position.y = 4 + avanceSol(4, 8) * 34; /* sube por detrás de la cordillera */
    if (momentoActual === 'tarde' && Date.now() - (st.marHora || 0) > 60000) { marMat.map.dispose(); marMat.map = texMar(MOMENTOS.tarde, avanceSol(16, 20)); marMat.needsUpdate = true; pintarAgua(MOMENTOS.tarde, avanceSol(16, 20)); st.marHora = Date.now(); }
    if (AMB) AMB.cuadro(t, dt);
    if (paisaje.cuadro) paisaje.cuadro(t);
    CAB.cuadro(t, dt);
    aguaM.uniforms.t.value = t % 1000; consolaAnim(t);
    conEst.p = Math.max(0, Math.min(1, conEst.p + (conEst.on ? dt / 1.2 : -dt / 0.4)));
    { const u = conEst.p, c1 = 2.2, ap = u <= 0 ? 0 : 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); consola.visible = u > 0.001; consola.scale.setScalar(Math.max(0.0001, ap)); consola.rotation.y = 0.18 + (1 - u) * 6.3; }
    const enfocado = st.foco && FOCOS[st.foco];
    if (st.libre && !enfocado) {
      const x0 = st.x, z0 = st.z;
      const T = st.tour;
      if (T && T.fase === 'ir') {
        const k = T.lista[T.i], f = FOCOS[k];
        if (!T.puesto) { const [lx, lz] = conPJ() ? lugarDe(k) : f.p.filter((_, i) => i !== 1); irA(lx, lz); T.puesto = true; T.t = 0; avisar('tour:' + T.i); }
        T.t += dt;
        const ddx = (st.destino ? st.destino.x : f.c[0]) - st.x, ddz = (st.destino ? st.destino.z : f.c[2]) - st.z;
        if (!st.ruta && Math.hypot(ddx, ddz) > 0.3) { let meta = Math.atan2(-ddx, -ddz), dif = meta - st.yaw; dif = Math.atan2(Math.sin(dif), Math.cos(dif)); st.yaw += dif * Math.min(1, dt * (st.rapido ? 5 : 2.2)); }
        if (!st.destino || T.t > (PJ ? 16 : 12)) { st.destino = null; st.foco = k; avisar('foco:' + k); T.fase = 'ver'; T.t = 0; }
      }
      if (!st.arrastre) { caminar(st.avVel * 6); st.avVel *= Math.pow(0.2, dt); }
      if (st.destino && st.ruta) { /* con personaje: sigue el camino y la cámara gira de a poco hacia donde va */
        const q = st.ruta[0], dx = q.x - st.x, dz = q.z - st.z, d = Math.hypot(dx, dz), ult = st.ruta.length === 1;
        const tope = (st.rapido ? 2.2 : 1) * Math.max(1.5, Math.min(3, st.largo / 3)); st.velo = Math.min(tope, (st.velo || 0) + dt * 5);
        const v = Math.min(d, dt * (ult ? Math.min(st.velo, Math.max(0.5, d * 3)) : st.velo));
        if (d > 1e-4) { st.x += dx / d * v; st.z += dz / d * v; }
        if (st.largo > 1.2 && !st.arrastre) { const dif = Math.atan2(-dx, -dz) - st.yaw; if (d > 0.4) st.yaw += Math.atan2(Math.sin(dif), Math.cos(dif)) * Math.min(1, dt * 1.7); }
        if (d - v < 0.04) { st.ruta.shift(); if (!st.ruta.length) { st.ruta = st.destino = null; st.velo = 0; } }
      } else if (st.destino) {
        const dx = st.destino.x - st.x, dz = st.destino.z - st.z, d = Math.hypot(dx, dz), v = Math.min(d, dt * (st.rapido ? 2.2 : 1) * Math.max(0.5, Math.min(1.6, d * 1.1)));
        if (d < 0.04) st.destino = null; else { const [rx, rz] = resolver(st.x + dx / d * v, st.z + dz / d * v); if (Math.hypot(rx - st.x, rz - st.z) < v * 0.15) st.destino = null; st.paso += Math.hypot(rx - st.x, rz - st.z); st.x = rx; st.z = rz; }
      }
      st.rapidez += (Math.hypot(st.x - x0, st.z - z0) / Math.max(dt, 1e-3) - st.rapidez) * Math.min(1, dt * 6);
      if (st.pend && !st.destino) { if (!st.pendT && conPJ()) PJ.llegar(); st.pendT += dt; if (st.pendT > (conPJ() ? 0.75 : 0.35)) { const k = st.pend; st.pend = null; st.foco = k; st.yawVel = 0; avisar('foco:' + k); } } /* llegó: mira el objeto un instante y la cámara se acerca */
      const bob = Math.sin(st.paso * 4.5) * Math.min(1, st.rapidez / 1.5) * 0.018;
      objP = new THREE.Vector3(st.x, OJOS + bob, st.z); objM = new THREE.Vector3(st.x, OJOS - 0.75, st.z - 6);
      if (conPJ()) { if (st.rapidez > 0.12) PJ.meta = Math.hypot(st.x - x0, st.z - z0) > 1e-4 ? Math.atan2(st.x - x0, st.z - z0) : PJ.meta; else if (st.pend || (T && !st.destino)) { const c = FOCOS[st.pend || T.lista[T.i]].c; PJ.meta = Math.atan2(c[0] - st.x, c[2] - st.z); } }
    }
    if (conPJ()) {
      if (enfocado) { const [lx, lz] = lugarDe(st.foco); st.x = lx; st.z = lz; st.rapidez = 0; st.velo = 0; st.ruta = null; PJ.meta = Math.atan2(enfocado.c[0] - lx, enfocado.c[2] - lz); }
      if (PJ.meta === undefined) PJ.meta = Math.PI; const dg = PJ.meta - PJ.giro; PJ.giro += Math.atan2(Math.sin(dg), Math.cos(dg)) * Math.min(1, dt * 8);
      { const k = st.pend || st.foco || (st.tour && st.tour.lista[st.tour.i]); PJ.mirar = k && FOCOS[k] ? FOCOS[k].c : null; }
      PJ.g.position.set(st.x, 0, st.z); PJ.g.rotation.y = PJ.giro; PJ.cuadro(dt, enfocado ? 0 : st.rapidez);
    }
    if (enfocado) { objP = new THREE.Vector3(...enfocado.p); objM = new THREE.Vector3(...enfocado.c); }
    if (!st.libre || enfocado) { objP.x += st.puntero[0] * 0.25; objP.y -= st.puntero[1] * 0.15; }
    if (st.auto && !st.arrastre && !enfocado && Math.abs(st.yawVel) < 0.002) st.yaw += (Math.sin(t * 0.16) * 0.32 - st.yaw) * Math.min(1, dt * 0.6);
    if (!st.arrastre) { st.yaw = st.libre ? st.yaw + st.yawVel : Math.max(-1.05, Math.min(1.05, st.yaw + st.yawVel)); st.yawVel *= Math.pow(0.1, dt); }
    st.yawS += (st.yaw - st.yawS) * (1 - Math.pow(st.rapido ? 0.004 : 0.03, dt));
    marcaPiso.material.opacity = Math.max(0, marcaPiso.material.opacity - dt * (st.destino ? 0.25 : 1.4)); marcaPiso.scale.setScalar(Math.min(1.3, marcaPiso.scale.x + dt * 0.9));
    if (!st.libre && Math.abs(st.prog - st.ultProg) > 0.0004) st.yaw *= 0.93; st.ultProg = st.prog;
    const giroY = enfocado ? st.gYaw * 0.15 : (st.libre ? st.yawS : st.yaw) + st.gYaw * 0.9, giroX = st.gPitch * (enfocado ? 0.1 : 0.6);
    const dir = objM.clone().sub(objP), dist = dir.length();
    dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), giroY);
    objM.copy(objP).add(dir); objM.y += Math.sin(giroX) * dist * -1;
    const vz = st.rapido ? (enfocado ? 0.02 : 0.01) : enfocado ? 0.2 : 0.1;
    objP.y += Math.sin(t * 0.7) * 0.012; objP.x += Math.sin(t * 0.45) * 0.01;
    if (conPJ() && st.libre && !enfocado) { /* la mueve la cámara de tercera persona, más abajo */ }
    else if (st.libre && !enfocado) { suave.p.lerp(objP, 1 - Math.pow(st.rapido ? 0.01 : 0.06, dt)); const meta = suave.p.clone().add(objM.clone().sub(objP)); suave.m.lerp(meta, 1 - Math.pow(st.rapido ? 0.002 : 0.02, dt)); }
    else { suave.p.lerp(objP, 1 - Math.pow(vz, dt)); suave.m.lerp(objM, 1 - Math.pow(vz * 0.8, dt)); }
    if (conPJ() && st.libre && !enfocado) { /* cámara de tercera persona: detrás y sobre el hombro; si hay una pared atrás, se acerca y sube */
      const a = giroY, sx = Math.sin(a), sz = Math.cos(a), D = 4.3; let dd = D;
      const tope = (o, s, lo, hi) => { if (s > 1e-3) dd = Math.min(dd, (hi - o) / s); else if (s < -1e-3) dd = Math.min(dd, (lo - o) / s); };
      tope(st.x, sx, -7.3, 7.3); tope(st.z, sz, -4.5, 15.7); dd = Math.max(0.9, dd);
      PJ.dd = PJ.dd === undefined ? dd : PJ.dd + (dd - PJ.dd) * Math.min(1, dt * 5); const q = PJ.dd, alto = 2.95 + (D - q) * 0.45;
      const P0 = new THREE.Vector3(st.x + sx * q, alto, st.z + sz * q), M0 = new THREE.Vector3(st.x - sx * 2.6, 1.15 - giroX * 2, st.z - sz * 2.6);
      suave.p.lerp(P0, 1 - Math.pow(st.rapido ? 0.001 : 0.03, dt)); suave.m.lerp(M0, 1 - Math.pow(st.rapido ? 0.001 : 0.02, dt));
    }
    cam.position.copy(suave.p); cam.lookAt(suave.m);
    /* corazón */
    st.latido = Math.max(0, st.latido - dt * 1.6);
    const lat = 1 + Math.sin(st.latido * Math.PI * 3) * 0.18 * st.latido + Math.sin(t * 2.2) * 0.02;
    corEst.p = Math.max(0, Math.min(1, corEst.p + (corEst.on ? dt / 1.4 : -dt / 0.4)));
    { const u = corEst.p, c1 = 1.9, ap = u <= 0 ? 0 : 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); corazon.visible = u > 0.001;
      corazon.scale.set(0.72 * lat * (1 + 0.05 * st.latido) * ap, 0.72 * lat * ap, 0.72 * lat * ap); }
    corazon.position.y = 1.8 + Math.sin(t * 1.3) * 0.05 - (1 - corEst.p) * 0.6; corazon.rotation.y = Math.sin(t * 0.6) * 0.35 * (1 - SEN.ab) + (1 - corEst.p) * 4;
    /* corazón que se abre: las mitades se separan girando y el regalo sube con rebote (ease-out-back), con su luz */
    { SEN.ab = Math.max(0, Math.min(1, SEN.ab + (SEN.on ? dt / 1.3 : -dt / 0.5))); const a = 1 - Math.pow(1 - SEN.ab, 3);
      const abierto = SEN.ab > 0.001; hm.visible = !abierto; caraCor.forEach(o => { o.visible = SEN.ab < 0.08; });
      mitades.forEach(({ piv, s }) => { piv.visible = abierto; piv.position.set(s * 0.32 * a, -0.58 - 0.18 * a, 0); piv.rotation.set(-0.15 * a, s * 0.5 * a, -s * 0.72 * a); });
      if (SEN.on && SEN.t0 && !SEN.pFijo) SEN.p = Math.max(0, Math.min(1, (ahora - SEN.t0) / 1000 / 3.2 - 0.25));
      if (!SEN.on) SEN.p = Math.max(0, SEN.p - dt * 2);
      const u = SEN.p, up = u <= 0 ? 0 : 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2);
      senG.visible = !!SEN.obj && u > 0.001 && corEst.p > 0.5;
      senG.position.y = 1.85 + 1.05 * (1 - Math.pow(1 - Math.min(1, u * 1.4), 3)) + Math.sin(t * 1.1) * 0.03; senG.scale.setScalar(Math.max(0.001, up) * 0.95);
      senG.rotation.y = Math.sin(t * 0.4) * 0.3;
      if (SEN.obj && senG.visible) SEN.obj.anim(t, dt, Math.min(1, u * 1.15));
      luzSen.intensity = 3.2 * Math.min(1, u * 1.5) * (1 + Math.sin(t * 2) * 0.08); }
    st.chispas = st.chispas.filter(s => { s.userData.vida -= dt * 0.55; s.userData.v.y -= dt * 0.9; s.position.addScaledVector(s.userData.v, dt); s.material.opacity = Math.max(0, s.userData.vida); if (s.userData.vida <= 0) { esc.remove(s); s.material.dispose(); return false; } return true; });
    /* disco */
    { const r = st0.radio, on = st.radioSuena; st.rVel = (st.rVel || 0) + ((on ? 1 : 0) - (st.rVel || 0)) * Math.min(1, dt * 3);
      r.carretes.forEach(c => { c.rotation.y += st.rVel * dt * 4; });
      r.parlantes.forEach((g, i) => { const k = 1 + st.rVel * (0.04 * Math.max(0, Math.sin(t * 13 + i)) + 0.02 * Math.sin(t * 29)); g.scale.set(k, k, 1); });
      r.eq.forEach((b, i) => { const h = 0.25 + st.rVel * (0.75 * Math.abs(Math.sin(t * (5 + i * 1.7) + i))); b.scale.y = h; b.position.y = 0.12 + 0.03 * h; }); }
    st.vel += ((st.suena ? 3.5 : 0) - st.vel) * Math.min(1, dt * (st.suena ? 1.5 : 0.9));
    disco.rotation.y -= st.vel * dt;
    const b = st0.brazo, meta = st.suena ? -0.66 : 0.12;
    const falta = Math.abs(meta - b.brazo.rotation.y);
    b.brazo.rotation.y += (meta - b.brazo.rotation.y) * Math.min(1, dt * 1.6);
    const alto = falta > 0.03 ? -0.1 : (st.suena ? 0.025 : 0);
    b.levante.rotation.x += (alto - b.levante.rotation.x) * Math.min(1, dt * 5);
    b.brillo.material.opacity = 0.05 + Math.min(st.vel, 3.5) * 0.008;
    /* luciérnagas */
    const pulso = 0.5 + 0.5 * Math.sin(t * 2.4);
    auras.forEach(a => {
      const activo = st.foco === a.k, otro = st.foco && !activo;
      if (a.k === 'corazon' || a.k === 'consola') { a.g.visible = (a.k === 'corazon' ? corEst : conEst).p > 0.05; if (!a.g.visible) return; }
      /* 4 dic: más brillo en lo que se puede tocar (halo más fuerte y grande, chispas más grandes, material más encendido) */
      a.halo.material.opacity = otro ? 0.12 : (activo ? 0.08 : 0.62 + pulso * 0.38); /* 5 dic: al enfocar, el halo casi se apaga (cruzaba el objeto y lo teñía de amarillo) */
      a.halo.scale.setScalar(a.e * (activo ? 1.3 + pulso * 0.1 : 1.18 + pulso * 0.1));
      a.chis.forEach((d, i) => { const u = d.userData, an = t * 0.8 + u.f; d.position.set(Math.cos(an) * u.r, Math.sin(t * 1.6 + u.f) * u.r * 0.6, Math.sin(an) * u.r); const tw = Math.max(0, Math.sin(t * 3 + u.f * 2)); d.scale.setScalar(a.e * 0.12 * (0.45 + tw)); d.material.opacity = otro ? 0.1 : Math.min(1, tw * 1.2); });
    });
    clic.forEach(o => { if (o.material.userData && o.material.userData.dorado) o.material.emissiveIntensity = (st.foco === o.userData.accion ? 0.16 : 0.07) + pulso * 0.13; });
    /* polvo y nubes */
    const pa = pg.attributes.position.array; for (let i = 0; i < nP; i++) { pa[i * 3 + 1] += Math.sin(t * 0.5 + i) * 0.0015; pa[i * 3] += 0.0012; if (pa[i * 3] > 6) pa[i * 3] = -6; } pg.attributes.position.needsUpdate = true;
    nubes.forEach((g, i) => { g.position.x += dt * 0.15 * (1 + i * 0.2); if (g.position.x > 16) g.position.x = -16; });
    { const q = st0.cuadro, dur = 5.5, k = (t % dur) / dur;
      if (t - q.t0 > dur) { q.t0 = t - (t % dur); q.i = (q.i + 1) % q.fotosT.length; q.fotoA.material.map = q.fotosT[q.i]; q.fotoB.material.map = q.fotosT[(q.i + 1) % q.fotosT.length]; q.fotoA.material.needsUpdate = q.fotoB.material.needsUpdate = true; }
      q.fotoB.material.opacity = k > 0.8 ? (k - 0.8) / 0.2 : 0;
      [[q.fotoA, k], [q.fotoB, 0]].forEach(([m, kk]) => { const z = 1 - 0.1 * kk, mp = m.material.map, aj = mp.userData.aj || [1, 1]; mp.repeat.set(aj[0] * z, aj[1] * z); mp.offset.set((1 - aj[0] * z) * 0.5 + (1 - z) * 0.1, (1 - aj[1] * z) * 0.5); }); }
    { const v = st0.tv; v.luzTv.material.color.set(v.on ? '#ff3b3b' : '#5a1a1a');
      if (v.on) { const ctx = v.pctx, img = ctx.createImageData(160, 120); for (let i = 0; i < img.data.length; i += 4) { const n = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = n; img.data[i + 3] = 255; } ctx.putImageData(img, 0, 0); ctx.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < 120; y += 3) ctx.fillRect(0, y, 160, 1); v.pantT.needsUpdate = true; v.pantalla.material.emissiveIntensity = 0.55; } }
    { const L = st0.libros;
      L.lista.forEach((l, i) => { if (!L.leidos.has(i)) l.material.emissiveIntensity = (st.foco === 'librero' ? 0.12 : 0.04) + (0.5 + 0.5 * Math.sin(t * 2.4)) * 0.08; else l.material.emissiveIntensity = 0; });
      if (L.sacado !== null) {
        const l = L.lista[L.sacado]; L.t = Math.min(1, L.t + dt * (L.volviendo ? 1.6 : 1.4));
        const k = L.volviendo ? 1 - L.t : L.t, e = k * k * (3 - 2 * k);
        l.position.z = l.userData.base.z - e * 0.22; l.position.y = l.userData.base.y + Math.sin(e * Math.PI) * 0.04; l.rotation.y = e * 0.25;
        if (!L.volviendo && L.t >= 1 && avisarLuego) { avisar(avisarLuego); avisarLuego = null; }
        if (L.volviendo && L.t >= 1) { L.sacado = null; L.volviendo = false; l.position.copy(l.userData.base); l.rotation.y = 0; }
      } }
    { const r = st0.reloj, d = new Date(), sg = d.getSeconds() + d.getMilliseconds() / 1000, mi = d.getMinutes() + sg / 60, ho = (d.getHours() % 12) + mi / 60;
      r.agS.rotation.z = -sg / 60 * Math.PI * 2; r.agM.rotation.z = -mi / 60 * Math.PI * 2; r.agH.rotation.z = -ho / 12 * Math.PI * 2; }
    if (st.deco) { st.deco.aro1.rotation.z = t * 0.2; st.deco.aro2.rotation.z = -t * 0.12; st.deco.pts.forEach((m, i) => { m.position.y += Math.sin(t + i) * 0.0015; }); }
    if (EST && !EST.hecho && ++EST.n >= 45 && pendEst === 0 && performance.now() - EST.t0 > 7000) { EST.hecho = true; fotoEstudio(); }
    if (!st.pausa) { if (fx && !window.__sinEfectos) { /* __sinEfectos: botón "Efectos" del modo prueba */ fx.acabado.uniforms.t.value = t;
      if (fx.tilt.length) { const r = st.foco ? 0.5 : 0.45; fx.tilt.forEach(p => { p.uniforms.r.value += (r - p.uniforms.r.value) * 0.08; }); }
      fx.c.render(dt); } else ren.render(esc, cam); }
    if (!listo) { listo = true; avisar('listo'); }
    requestAnimationFrame(loop);
  };
  function fotoEstudio() {
    const vis = [];
    esc.children.forEach(o => { if (o.isLight || (o.target && o.target.isObject3D && o.isObject3D && o.type === 'Object3D')) return; o.visible = o.userData.est === EST.tag; if (o.visible) vis.push(o); });
    if (!vis.length) { window.__estudio = 'vacio'; return; }
    if (EST.tag === 'ventana') { PER.t = 1; ponerPersiana(); }
    esc.background = null; esc.fog = null; ren.setClearColor(0x000000, 0);
    ren.setPixelRatio(1); ren.setSize(1000, 1000, false); cam.aspect = 1; cam.fov = 28; cam.updateProjectionMatrix();
    const box = new THREE.Box3(); vis.forEach(o => box.expandByObject(o));
    const c = box.getCenter(new THREE.Vector3()), r = box.getBoundingSphere(new THREE.Sphere()).radius;
    const d = new THREE.Vector3(-c.x, 0, 5 - c.z); if (d.lengthSq() < 0.01) d.set(0, 0, 1); d.normalize();
    d.applyAxisAngle(new THREE.Vector3(0, 1, 0), EST.giro); d.y = 0.42; d.normalize();
    cam.position.copy(c).addScaledVector(d, (r / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2))) * 1.02); cam.lookAt(c);
    ren.render(esc, cam); window.__estudio = canvas.toDataURL('image/png'); st.pausa = true;
  }
  requestAnimationFrame(loop);

  return {
    ...(location.hash.includes('prueba') ? { _st: st, _pj: PJ, _lugar: lugarDe } : {}), /* solo para pruebas */
    progreso(p) { st.prog = p; },
    latir,
    corazon(on, animar = false) { corEst.on = on; if (!animar) corEst.p = on ? 1 : 0; else if (on) { estallido(new THREE.Vector3(0, 1.4, 5), 1.2); setTimeout(latir, 1300); } },
    corazonVisible() { return corEst.on; },
    /* 8 dic: el regalo con significado (sen = { t, k }); fecha = la de la luna */
    sentido(sen, ctx = {}) {
      if (SEN.obj) { senG.remove(SEN.obj.g); SEN.obj.liberar(); SEN.obj = null; }
      for (let i = clic.length - 1; i >= 0; i--) if (SEN.mallas.includes(clic[i])) clic.splice(i, 1);
      SEN.mallas = [];
      const r = sen && sen.t ? crearRegalo3D(sen, ctx) : null; if (!r) return false;
      SEN.obj = r; senG.add(r.g); luzSen.color.set(r.luz || '#ffd27a');
      r.g.traverse(o => { if (o.isMesh) { o.userData.accion = 'corazon'; o.castShadow = true; clic.push(o); SEN.mallas.push(o); } });
      return true;
    },
    abrirCorazon(on, animar = true) {
      SEN.on = on; SEN.pFijo = !animar;
      if (!animar) { SEN.ab = on ? 1 : 0; SEN.p = on ? 1 : 0; }
      else if (on) { SEN.t0 = performance.now(); SEN.p = 0; estallido(new THREE.Vector3(0, 1.9, 5), 1.3); setTimeout(() => estallido(new THREE.Vector3(0, 2.6, 5), 0.9), 1300); }
      /* con el regalo afuera, la cámara mira un poco más arriba para que se vea entero */
      if (FOCOS.corazon) { FOCOS.corazon.c = on ? [0, 2.4, 5.0] : [0, 1.8, 5.0]; FOCOS.corazon.p = on ? [0, 2.75, 8.3] : [0, 2.15, 7.3]; }
    },
    corazonAbierto() { return SEN.on; },
    consola(on, animar = false) { conEst.on = on; if (!animar) conEst.p = on ? 1 : 0; else if (on) estallido(new THREE.Vector3(0.1, 0.85, 10.15), 0.5); },
    enfocar(a) { st.foco = a; if (!st.libre) st.yaw = 0; st.yawVel = 0; },
    soltarFoco() { st.foco = null; },
    cabina(abierta) { CAB.poner(abierta); },
    cabinaPuerta(on) { CAB.abrirPuerta(on); },
    timbre() { CAB.sonar(); },
    auto(on) { st.auto = on; },
    momento(m) { aplicarMomento(m); },
    momentoActual() { return momentoActual; },
    guardarLibro() { const L = st0.libros; if (L.sacado === null) return; L.leidos.add(L.sacado); const l = L.lista[L.sacado];
      if (!l.userData.cinta) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.002), new THREE.MeshStandardMaterial({ color: '#c3163f' })); c.position.set(0, l.geometry.parameters.height / 2 - 0.02, -l.geometry.parameters.depth / 2 - 0.004); l.add(c); l.userData.cinta = c; }
      L.t = 0; L.volviendo = true; return L.leidos.size; },
    libre(on) { st.libre = on; },
    tv(on) { const v = st0.tv; v.on = on; if (!on) { v.pantalla.material.emissiveIntensity = 0; v.pintarApagada(); } },
    cuadroIndice() { return st0.cuadro.i % st0.cuadro.fotosT.length; },
    cargarFotos(urls) {
      if (!urls || !urls.length) return;
      const carg = new THREE.TextureLoader(); carg.setCrossOrigin('anonymous');
      const lista = []; let hechas = 0;
      urls.forEach((u, i) => carg.load(u, t => {
        t.colorSpace = THREE.SRGBColorSpace; const a = t.image.width / t.image.height, A = 1.44 / 1.06;
        t.userData.aj = a > A ? [A / a, 1] : [1, a / A]; lista[i] = t; hechas++;
        if (hechas === urls.length || hechas === 2) { const q = st0.cuadro; q.fotosT = lista.filter(Boolean); q.i = 0; q.fotoA.material.map = q.fotosT[0]; q.fotoB.material.map = q.fotosT[1 % q.fotosT.length]; q.fotoA.material.needsUpdate = q.fotoB.material.needsUpdate = true; }
      }, undefined, () => { hechas++; }));
    },
    recorrido(lista, espera = 6) { st.tour = { lista: lista.filter(k => FOCOS[k]), i: 0, fase: 'ir', puesto: false, t: 0, espera }; st.foco = null; st.destino = null; st.pend = null; },
    detenerRecorrido() { finTour(); },
    rapido(on) { st.rapido = on; },
    entrada() { suave.p.set(0, 3.1, 14.6); suave.m.set(0, 2.4, 6); },
    pausarRecorrido(on) { st.tourPausa = on; },
    enRecorrido() { return !!st.tour; },
    persiana(abajo) { PER.meta = abajo ? 1 : 0; PER.avisar = true; },
    persianaAbajo() { return PER.meta === 1; },
    persianaTexto(info) { const n = texPersiana(info); n.repeat.y = telaT.repeat.y; telaT.dispose(); telaT = n; tela.material.map = n; tela.material.needsUpdate = true; },
    empujar(dYaw, dAv) { finTour(); st.yawVel += dYaw * 0.55; st.avVel += dAv * 0.55; st.destino = null; st.pend = null; if (st.foco) { st.foco = null; avisar('sinfoco'); } },
    acento(hex, corazonHex, texto) {
      if (corazonHex && st0.hm) { st0.hm.material.color.set(corazonHex); mitades.forEach(x => x.m.material.color.set(corazonHex)); }
      if (!st.deco) return;
      st.deco.lac.color.set(hex); st.deco.aro2.material.color.set(hex);
      const tex = lienzo(512, 128, x => { x.fillStyle = hex; x.beginPath(); x.roundRect(8, 16, 496, 96, 48); x.fill(); x.fillStyle = '#fff'; x.font = '700 50px Mulish, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 256, 66); });
      st.deco.et.material.map.dispose(); st.deco.et.material.map = tex; st.deco.et.material.needsUpdate = true;
    },
    decorarPortada(texto = 'Hecho a mano') {
      const lac = new THREE.MeshBasicMaterial({ color: '#c3163f', transparent: true, opacity: 0.85 });
      const aro1 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.012, 8, 120), lac); aro1.rotation.x = Math.PI / 2; aro1.position.set(1.2, 0.03, -1.6); esc.add(aro1);
      const aro2 = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.008, 8, 140), lac.clone()); aro2.material.opacity = 0.45; aro2.rotation.x = Math.PI / 2; aro2.scale.set(1.25, 1, 1); aro2.position.set(1.2, 0.02, -1.6); esc.add(aro2);
      const pts = []; for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2, r = 1.3 + Math.random() * 0.8; const m = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), lac); m.position.set(1.2 + Math.cos(a) * r, 0.05 + Math.random() * 1.6, -1.6 + Math.sin(a) * r); esc.add(m); pts.push(m); }
      const tex = lienzo(512, 128, x => { x.fillStyle = '#c3163f'; x.beginPath(); x.roundRect(8, 16, 496, 96, 48); x.fill(); x.fillStyle = '#fff'; x.font = '700 52px Mulish, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 256, 66); });
      const et = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); et.scale.set(1.2, 0.3, 1); et.position.set(2.15, 2.95, -1.3); et.material.rotation = 0.08; esc.add(et);
      st.deco = { aro1, aro2, pts, lac, et };
    },
    pausar(on) { st.pausa = on; },
    musica(on) { st.suena = on; },
    radio(on) { st.radioSuena = on; },
    giroscopio(on) { if (on) { st.giro = null; st.giroVivo = false; window.addEventListener('deviceorientation', orientar); } else { window.removeEventListener('deviceorientation', orientar); st.gYaw = 0; st.gPitch = 0; } },
    giroFunciona() { return !!st.giroVivo; },
    destruir() { vivo = false; window.removeEventListener('resize', tamano); window.removeEventListener('pointermove', mover); window.removeEventListener('pointermove', arrastrar); window.removeEventListener('pointerup', soltar); window.removeEventListener('deviceorientation', orientar); ren.dispose(); },
  };
}


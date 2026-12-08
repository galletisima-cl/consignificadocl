/* 8 dic: vista previa del regalo con significado (la usa el editor en un iframe: /amor/crear/sentido.html?t=flor&k=copihue&f=2024-11-17).
   También escucha postMessage({ sentido: { t, k }, fecha }) para cambiar de regalo sin recargar. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { crearRegalo3D } from './sentido3d.js';

const q = new URLSearchParams(location.search);
if (q.has('oscuro')) document.body.style.background = '#2b1b36';
const canvas = document.querySelector('canvas');
const ren = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: q.has('foto') });
ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05; ren.shadowMap.enabled = false;
const esc = new THREE.Scene();
const pm = new THREE.PMREMGenerator(ren); esc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; esc.environmentIntensity = 0.55;
const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 20); cam.position.set(0, 0.15, 2.25); cam.lookAt(0, 0, 0);
esc.add(new THREE.HemisphereLight('#fff4e6', '#5a4060', 1.2));
const sol = new THREE.DirectionalLight('#fff1dc', 2.2); sol.position.set(1.5, 2.5, 2); esc.add(sol);
const luz = new THREE.PointLight('#ffd27a', 1.5, 3); luz.position.set(0, 0.2, 0.8); esc.add(luz);
const tamano = () => { const w = innerWidth, h = innerHeight; ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 1 ? 40 : 32; cam.updateProjectionMatrix(); };
addEventListener('resize', tamano); tamano();

let actual = null, t0 = 0;
const fechaDe = f => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f || ''); return m ? new Date(+m[1], m[2] - 1, +m[3], 22) : new Date(); };
function poner(sen, fecha) {
  if (actual) { esc.remove(actual.g); actual.liberar(); actual = null; }
  if (!sen || !sen.t) return;
  actual = crearRegalo3D(sen, { fecha: fechaDe(fecha) });
  if (!actual) return;
  esc.add(actual.g); luz.color.set(actual.luz || '#ffd27a'); t0 = performance.now();
}
poner({ t: q.get('t'), k: q.get('k') }, q.get('f'));
addEventListener('message', e => { if (e.origin === location.origin && e.data && 'sentido' in e.data) poner(e.data.sentido, e.data.fecha); });

const loop = ahora => {
  const t = ahora / 1000;
  if (actual) { const p = q.has('foto') ? 1 : Math.min(1, (ahora - t0) / 2600); actual.anim(t, 0.016, p); actual.g.rotation.y = q.has('foto') ? 0 : Math.sin(t * 0.3) * 0.25; }
  ren.render(esc, cam);
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);

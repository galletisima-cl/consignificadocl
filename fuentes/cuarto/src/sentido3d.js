/* 8 dic: el regalo con significado que sale del corazón al abrirse.
   Quien regala elige UNO (categoría + opción) en el editor; quien recibe lo ve salir del corazón en 3D, con su significado.
   Todo está dibujado con código (sin modelos .glb): cada categoría tiene su "constructor" y cada opción cambia sus parámetros.
   crearRegalo3D(def, ctx) → { g, anim(t, dt, p), luz }  (p = avance de la aparición, de 0 a 1) */
import * as THREE from 'three';
import { CONST } from './estrellas.js';
import { SENTIDO, faseLuna } from './sentido-datos.js';
import { flor, piedra, arbol, animal, nudo, origami, amuleto } from './realista.js';
export { SENTIDO, CATEGORIAS, opcionesDe, faseLuna, regaloDe, constelacionesDe, significado } from './sentido-datos.js';

/* ---------- utilidades ---------- */
const easeBack = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2);
const easeOut = u => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
const tramo = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const lienzo = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const oro = () => std('#e8c46a', { metalness: 1, roughness: 0.28 });
const malla = (geo, m, pos, rot, esc) => { const x = new THREE.Mesh(geo, m); if (pos) x.position.set(...pos); if (rot) x.rotation.set(...rot); if (esc) (typeof esc === 'number' ? x.scale.setScalar(esc) : x.scale.set(...esc)); x.castShadow = true; return x; };
const bola = (r, m, pos, esc) => malla(new THREE.SphereGeometry(r, 24, 18), m, pos, null, esc);
const tubo = (puntos, r, m, seg = 40, rad = 8) => malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map(p => new THREE.Vector3(...p))), seg, r, rad), m);
/* ojos tiernos (como los del corazón): esfera oscura con un brillo blanco */
const ojo = (g, pos, r = 0.025) => { const o = bola(r, std('#1d1010', { roughness: 0.25 }), pos); const b = bola(r * 0.35, new THREE.MeshBasicMaterial({ color: '#fff' }), [pos[0] + r * 0.3, pos[1] + r * 0.35, pos[2] + r * 0.8]); g.add(o, b); };
/* resplandor (glow): textura radial para sprites con mezcla aditiva */
let _glow = null;
const glowTex = () => _glow || (_glow = lienzo(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }));
const halo = (color, s, op = 0.8) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sp.scale.setScalar(s); return sp; };

/* pétalo: malla curva (con copa, punta que se dobla hacia afuera y borde ondulado) y degradado de color de la base a la punta */
function petaloG({ L = 0.3, W = 0.12, copa = 0.5, doblez = 0.05, onda = 0, forma = 'redondo', c1 = '#ffffff', c2 = '#ffffff', rayas = 0 }) {
  const nu = 8, nv = 12, pos = [], col = [], idx = [], A = new THREE.Color(c1), B = new THREE.Color(c2), tmp = new THREE.Color();
  for (let j = 0; j <= nv; j++) {
    const v = j / nv, w = forma === 'punta' ? W * Math.sin(Math.PI * Math.pow(v, 0.8)) : W * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(v, 0.62))), 0.55);
    for (let i = 0; i <= nu; i++) {
      const u = i / nu * 2 - 1;
      pos.push(u * w, v * L, -copa * (1 - u * u) * w * 0.0 - copa * u * u * w * 0.9 + doblez * v * v + onda * Math.sin(u * 7 + v * 9) * v * W);
      tmp.copy(A).lerp(B, Math.pow(v, 1.4)); if (rayas && v > 0.15 && v < 0.7 && Math.abs(Math.sin(u * 9)) > 0.86) tmp.multiplyScalar(0.45);
      col.push(tmp.r, tmp.g, tmp.b);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const matPetalo = (o = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, sheen: 0.2, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.6, ...o });

/* ---------- CONSTELACIÓN ---------- */
/* un círculo de cielo nocturno con las estrellas que brillan (glow) y las líneas que se dibujan solas (trazo animado) */
function constelacion(op) {
  const K = CONST[op.k] || CONST.cruz, g = new THREE.Group();
  const pts = K.l.flat(); let x0 = 1, x1 = 0, y0 = 1, y1 = 0; pts.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  const lado = Math.max(x1 - x0, y1 - y0, 0.15), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const P = ([x, y], z = 0) => new THREE.Vector3((x - cx) / lado * 0.62, -(y - cy) / lado * 0.62, z);
  const fondo = malla(new THREE.CircleGeometry(0.52, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: lienzo(512, 512, (x, w) => {
    const gr = x.createRadialGradient(256, 256, 0, 256, 256, 256); gr.addColorStop(0, 'rgba(32,30,78,1)'); gr.addColorStop(0.75, 'rgba(14,14,44,.96)'); gr.addColorStop(1, 'rgba(10,10,30,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * 230; x.fillStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.6})`; x.fillRect(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, Math.random() < 0.9 ? 1.5 : 2.5, Math.random() < 0.9 ? 1.5 : 2.5); }
  }) }), [0, 0, -0.06]);
  fondo.castShadow = false; g.add(fondo, malla(new THREE.TorusGeometry(0.52, 0.012, 8, 96), oro()));
  const mLin = new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0.85, toneMapped: false });
  const trazos = K.l.map(tr => { const curva = new THREE.CurvePath(); for (let i = 1; i < tr.length; i++) curva.add(new THREE.LineCurve3(P(tr[i - 1], 0.01), P(tr[i], 0.01))); const geo = new THREE.TubeGeometry(curva, (tr.length - 1) * 12, 0.006, 5, false); const m = new THREE.Mesh(geo, mLin); m.geometry.setDrawRange(0, 0); g.add(m); return m; });
  const vistas = new Map(); pts.forEach(p => vistas.set(p.join(','), p));
  const estrellas = [...vistas.values()].map((p, i) => {
    const grande = K.b && K.b[0] === p[0] && K.b[1] === p[1], c = grande ? (op.k === 'escorpio' ? '#ff6a4a' : op.k === 'tauro' ? '#ffb35a' : '#bfe0ff') : '#ffffff';
    const s = new THREE.Group(); s.position.copy(P(p, 0.02));
    s.add(bola(grande ? 0.022 : 0.014, new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), [0, 0, 0]), halo(c, grande ? 0.26 : 0.15, 0.9)); g.add(s); return { s, i, f: Math.random() * 6 };
  });
  return { g, luz: '#9fb6ff', anim(t, dt, p) {
    estrellas.forEach(e => { const k = easeBack(tramo(p, 0.05 + e.i * 0.04, 0.25 + e.i * 0.04)); e.s.scale.setScalar(k * (1 + Math.sin(t * 3 + e.f) * 0.12)); });
    trazos.forEach((m, i) => { const k = tramo(p, 0.35 + i * 0.12, 0.6 + i * 0.12); m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * k / 3) * 3); });
    g.rotation.y = Math.sin(t * 0.5) * 0.25; g.rotation.x = Math.sin(t * 0.37) * 0.08;
  } };
}

/* ---------- LUNA ---------- */
/* la sombra se calcula en un shader según la fase real de esa fecha (en el hemisferio sur la luna creciente se ilumina por la izquierda) */
function luna(op, ctx) {
  const L = faseLuna(ctx.fecha), g = new THREE.Group(), ang = L.a * Math.PI * 2;
  const tex = lienzo(1024, 512, (x, w, h) => {
    x.fillStyle = '#c9c6bf'; x.fillRect(0, 0, w, h);
    [[300, 170, 120], [430, 230, 90], [560, 150, 70], [250, 300, 80], [680, 300, 110]].forEach(([a, b, r]) => { const gr = x.createRadialGradient(a, b, 0, a, b, r); gr.addColorStop(0, 'rgba(110,108,104,.75)'); gr.addColorStop(1, 'rgba(110,108,104,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
    for (let i = 0; i < 260; i++) { const a = Math.random() * w, b = Math.random() * h, r = 2 + Math.pow(Math.random(), 3) * 26; x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.2; x.beginPath(); x.arc(a, b, r, 0.6, 3.6); x.stroke(); x.strokeStyle = 'rgba(70,68,64,.45)'; x.beginPath(); x.arc(a, b, r, 3.8, 6.8); x.stroke(); }
  });
  const U = { mapa: { value: tex }, sol: { value: new THREE.Vector3(-Math.sin(ang), 0.15, -Math.cos(ang)).normalize() }, giro: { value: 0 }, luz: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.36, 64, 40), new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: 'varying vec3 vN; varying vec2 vU; void main(){ vN = normal; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D mapa; uniform vec3 sol; uniform float giro; uniform float luz; varying vec3 vN; varying vec2 vU; void main(){ vec3 c = texture2D(mapa, vec2(vU.x + giro, vU.y)).rgb; float l = smoothstep(-0.05, 0.14, dot(normalize(vN), sol)); vec3 col = c * (0.04 + 1.6 * l * luz); gl_FragColor = vec4(col, 1.0); }' }));
  g.add(m);
  const aura = halo('#fff4d6', 1.3, 0); g.add(aura);
  return { g, luz: '#fff1cf', anim(t, dt, p) { U.giro.value = t * 0.006; U.luz.value = easeOut(tramo(p, 0.2, 0.9)); aura.material.opacity = 0.18 * L.ilum * U.luz.value + 0.05; g.position.y = Math.sin(t * 0.9) * 0.02; } };
}

/* ---------- COLOR ---------- */
/* una esfera de luz del color, dentro de una burbuja de vidrio, con partículas que orbitan (bloom + mezcla aditiva) */
function color(op) {
  const C = new THREE.Color(op.c), g = new THREE.Group();
  const nucleo = bola(0.16, new THREE.MeshBasicMaterial({ color: C.clone().multiplyScalar(1.6), toneMapped: false }), [0, 0, 0]);
  const burbuja = bola(0.33, new THREE.MeshPhysicalMaterial({ color: C, transmission: 1, roughness: 0.05, thickness: 0.3, ior: 1.3, iridescence: 0.6, clearcoat: 1, transparent: true, opacity: 0.85 }), [0, 0, 0]);
  const brillo = halo(C, 1.2, 0.7); g.add(nucleo, burbuja, brillo);
  const n = 60, pos = new Float32Array(n * 3), datos = [];
  for (let i = 0; i < n; i++) datos.push({ r: 0.38 + Math.random() * 0.2, a: Math.random() * 7, v: 0.4 + Math.random() * 0.8, y: (Math.random() - 0.5) * 0.5 });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const puntos = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex(), color: C, size: 0.07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); g.add(puntos);
  return { g, luz: op.c, anim(t, dt, p) {
    const k = easeBack(tramo(p, 0.1, 0.6)); nucleo.scale.setScalar(Math.max(0.001, k * (1 + Math.sin(t * 2.2) * 0.06))); brillo.material.opacity = 0.55 * k + Math.sin(t * 2.2) * 0.08;
    datos.forEach((d, i) => { const a = d.a + t * d.v, r = d.r * easeOut(tramo(p, 0.3, 1)); pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = d.y + Math.sin(t * d.v + i) * 0.05; pos[i * 3 + 2] = Math.sin(a) * r; });
    geo.attributes.position.needsUpdate = true;
  } };
}

const CONSTRUCTORES = { flor, gema: piedra, constelacion, luna, arbol, animal, nudo, origami, amuleto, color };

/* arma el regalo: lo centra y lo deja de ~0,9 de alto o ancho para que quepa sobre el corazón */
export function crearRegalo3D(sen, ctx = {}) {
  if (!sen || !CONSTRUCTORES[sen.t]) return null;
  const op = sen.t === 'luna' ? { k: 'luna' } : (SENTIDO[sen.t].ops.find(o => o.k === sen.k) || SENTIDO[sen.t].ops[0]);
  const r = CONSTRUCTORES[sen.t](op, ctx);
  r.anim(0, 0, 1); r.g.updateMatrixWorld(true);
  const caja = new THREE.Box3(); r.g.traverse(o => { if (o.isMesh && !o.isSprite && !o.isInstancedMesh && o.geometry) caja.union(new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(o.matrixWorld)); }); const tam = caja.getSize(new THREE.Vector3()), cen = caja.getCenter(new THREE.Vector3());
  const esc = 0.9 / Math.max(tam.x, tam.y, tam.z * 0.8, 0.2);
  const raiz = new THREE.Group(), centro = new THREE.Group(), desfase = new THREE.Group(); desfase.add(r.g); desfase.position.copy(cen).negate(); centro.add(desfase); centro.scale.setScalar(esc); raiz.add(centro);
  r.anim(0, 0, 0);
  return { g: raiz, luz: r.luz, anim: r.anim, liberar() { raiz.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map && m.map !== _glow) m.map.dispose(); m.dispose(); }); }); } };
}

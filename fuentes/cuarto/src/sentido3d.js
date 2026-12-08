/* 8 dic: el regalo con significado que sale del corazón al abrirse.
   Quien regala elige UNO (categoría + opción) en el editor; quien recibe lo ve salir del corazón en 3D, con su significado.
   Todo está dibujado con código (sin modelos .glb): cada categoría tiene su "constructor" y cada opción cambia sus parámetros.
   crearRegalo3D(def, ctx) → { g, anim(t, dt, p), luz }  (p = avance de la aparición, de 0 a 1) */
import * as THREE from 'three';
import { CONST } from './estrellas.js';
import { SENTIDO, faseLuna } from './sentido-datos.js';
export { SENTIDO, CATEGORIAS, opcionesDe, faseLuna, regaloDe, constelacionesDe } from './sentido-datos.js';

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

/* ---------- FLOR ---------- */
/* anillos: [cantidad, largo, ancho, inclinación abierta, copa]; la flor se abre de a poco (apertura de pétalos) */
const FLORES = {
  rosa: { c1: '#7d0a1f', c2: '#d51e3d', centro: null, anillos: [[3, 0.2, 0.13, 0.15, 0.9], [5, 0.25, 0.16, 0.42, 0.8], [5, 0.3, 0.18, 0.72, 0.65], [6, 0.32, 0.19, 1.02, 0.5]], doblez: 0.06 },
  peonia: { c1: '#d8346a', c2: '#ff9cbf', centro: null, anillos: [[5, 0.17, 0.14, 0.2, 0.9], [7, 0.22, 0.17, 0.5, 0.85], [8, 0.27, 0.19, 0.85, 0.7], [9, 0.3, 0.2, 1.2, 0.5]], onda: 0.25, doblez: 0.04 },
  tulipan: { c1: '#e2457f', c2: '#ff9cc0', centro: null, anillos: [[3, 0.42, 0.17, 0.22, 0.8], [3, 0.44, 0.18, 0.3, 0.8]], doblez: 0.02 },
  girasol: { c1: '#e98a00', c2: '#ffc400', centro: '#4a2a12', anillos: [[20, 0.3, 0.07, 1.45, 0.25], [20, 0.27, 0.07, 1.35, 0.25]], forma: 'punta', doblez: 0.03 },
  copihue: { c1: '#a80f22', c2: '#e3233b', centro: null, anillos: [[3, 0.44, 0.15, 0.3, 0.6], [3, 0.44, 0.15, 0.36, 0.6]], forma: 'punta', doblez: 0.06, colgando: true, cera: true },
  alstroemeria: { c1: '#ffb01f', c2: '#f2502a', centro: null, anillos: [[3, 0.3, 0.13, 0.75, 0.5], [3, 0.28, 0.1, 0.62, 0.5]], rayas: 1, doblez: 0.07, ramo: 3 },
  nomeolvides: { c1: '#4f7fe8', c2: '#7ea7ff', centro: '#ffd23f', anillos: [[5, 0.09, 0.07, 1.4, 0.2]], ramo: 7, chica: true },
};
function flor(op) {
  const g = new THREE.Group(); const verde = std('#3f8a3a', { roughness: 0.7 });
  if (op.k === 'lavanda') { /* espiga: botones que se encienden de abajo hacia arriba */
    const botones = []; const mb = std('#8f6fd6', { roughness: 0.5 });
    [[-0.08, 0], [0.07, 0.25], [0.0, -0.3]].forEach(([x, rz], s) => {
      const tallo = tubo([[0, -0.45, 0], [x * 0.5, 0, 0], [x, 0.45, 0]], 0.012, verde); g.add(tallo);
      for (let i = 0; i < 26; i++) { const v = i / 26, a = i * 2.4; const b = bola(0.028, mb, [x * (0.1 + v) + Math.cos(a) * 0.035, 0.05 + v * 0.42, Math.sin(a) * 0.035], [1, 1.5, 1]); g.add(b); botones.push(b); }
    });
    return { g, luz: '#b9a0ff', anim(t, dt, p) { botones.forEach((b, i) => { const k = easeBack(tramo(p, 0.1 + (i % 26) / 26 * 0.6, 0.35 + (i % 26) / 26 * 0.6)); b.scale.set(k, k * 1.5, k); }); g.rotation.z = Math.sin(t * 0.8) * 0.04; } };
  }
  const F = FLORES[op.k] || FLORES.rosa, petalos = [];
  const una = (pos, escala, inc) => {
    const cab = new THREE.Group(); cab.position.set(...pos); cab.scale.setScalar(escala); cab.rotation.x = inc;
    const mp = matPetalo(F.cera ? { roughness: 0.25, clearcoat: 0.8, sheen: 0 } : {});
    F.anillos.forEach(([n, L, W, abierta, copa], r) => {
      const geo = petaloG({ L, W, copa, doblez: F.doblez || 0.05, onda: F.onda || 0, forma: F.forma, c1: F.c1, c2: F.c2, rayas: F.rayas });
      for (let i = 0; i < n; i++) {
        const piv = new THREE.Group(); piv.rotation.y = (i / n) * Math.PI * 2 + r * 0.6; cab.add(piv);
        const m = new THREE.Mesh(geo, mp); m.position.z = 0.02 + r * 0.008; m.castShadow = true; piv.add(m);
        petalos.push({ m, abierta, cerrada: 0.05 + r * 0.04, r });
      }
    });
    if (F.centro) { const c = bola(F.chica ? 0.025 : 0.11, std(F.centro, { roughness: 0.9 }), [0, 0.02, 0], [1, F.chica ? 1 : 0.45, 1]); cab.add(c); }
    return cab;
  };
  if (F.ramo) { /* ramo chico: varias flores en tallos que salen de un punto */
    for (let i = 0; i < F.ramo; i++) {
      const a = i / F.ramo * Math.PI * 2 + 0.3, rr = F.chica ? 0.12 + (i % 3) * 0.06 : 0.16, alto = 0.25 + (i % 2) * 0.12;
      const fin = [Math.cos(a) * rr, alto, Math.sin(a) * rr * 0.6];
      g.add(tubo([[0, -0.45, 0], [fin[0] * 0.4, -0.05, fin[2] * 0.4], fin], 0.01, verde));
      g.add(una(fin, F.chica ? 1.1 : 0.85, 0.35 + Math.sin(a) * 0.2));
    }
  } else if (F.colgando) { /* el copihue cuelga de una enredadera, como una campana */
    g.add(tubo([[-0.35, 0.45, 0], [-0.1, 0.5, 0.05], [0.1, 0.42, 0.02], [0.05, 0.3, 0]], 0.014, verde));
    [[-0.2, 0.47, 0.04, 0.6], [0.0, 0.5, 0.03, -0.4]].forEach(([x, y, z, r]) => g.add(malla(petaloG({ L: 0.2, W: 0.08, copa: 0.3, c1: '#2f6b2a', c2: '#4e9a3f', forma: 'punta' }), std('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), [x, y, z], [0, 0, r + Math.PI / 2])));
    const c = una([0.05, 0.3, 0], 1.05, Math.PI); g.add(c);
  } else {
    g.add(tubo([[0, -0.45, 0], [0.04, -0.15, 0.02], [0, 0.12, 0]], 0.016, verde));
    const hoja = petaloG({ L: 0.26, W: 0.09, copa: 0.3, doblez: 0.06, c1: '#2f6b2a', c2: '#5aa84a', forma: 'punta' }), mh = std('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
    g.add(malla(hoja, mh, [0.02, -0.22, 0], [0.3, 0, -1.0]), malla(hoja, mh, [0.0, -0.3, 0], [-0.2, 0, 1.1]));
    g.add(una([0, 0.12, 0], 1, op.k === 'girasol' ? 1.0 : 0.25));
  }
  return { g, luz: F.c2, anim(t, dt, p) {
    petalos.forEach(x => { const k = easeOut(tramo(p, 0.15 + x.r * 0.12, 0.75 + x.r * 0.06)); x.m.rotation.x = x.cerrada + (x.abierta - x.cerrada) * k + Math.sin(t * 1.2 + x.r) * 0.015; });
    g.rotation.z = Math.sin(t * 0.7) * 0.03;
  } };
}

/* ---------- GEMA ---------- */
/* tallas hechas con LatheGeometry de pocas caras + flatShading (facetas). El material deja pasar la luz (transmisión)
   y la separa en colores (dispersión), como un prisma */
const TALLAS = {
  brillante: { lados: 16, perfil: [[0, -0.48], [0.5, -0.02], [0.5, 0.03], [0.3, 0.18], [0, 0.18]] },
  oval: { lados: 16, perfil: [[0, -0.42], [0.5, -0.02], [0.5, 0.03], [0.32, 0.16], [0, 0.16]], esc: [1.25, 1, 0.85] },
  esmeralda: { lados: 8, perfil: [[0, -0.3], [0.32, -0.2], [0.46, -0.06], [0.5, 0], [0.5, 0.05], [0.42, 0.13], [0.33, 0.18], [0, 0.18]], esc: [1.3, 1, 0.85] },
};
function piedra(op) {
  const C = new THREE.Color(op.c);
  const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
  if (op.f === 'perla') {
    cuerpo.add(bola(0.34, new THREE.MeshPhysicalMaterial({ color: C, roughness: 0.12, iridescence: 0.7, iridescenceIOR: 1.7, iridescenceThicknessRange: [200, 600], sheen: 1, sheenColor: new THREE.Color('#ffe3ef'), clearcoat: 1 }), [0, 0, 0]));
  } else if (op.f === 'cabujon') {
    let mat;
    if (op.k === 'lapislazuli') mat = new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8, metalness: 0.15, map: lienzo(512, 256, (x, w, h) => {
      x.fillStyle = '#1b3590'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${20 + Math.random() * 40},${40 + Math.random() * 60},${130 + Math.random() * 90},.5)`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 16, 0, 7); x.fill(); }
      for (let i = 0; i < 160; i++) { x.fillStyle = '#f1cf6a'; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2); }
    }) });
    else if (op.k === 'turquesa') mat = new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.5, map: lienzo(512, 256, (x, w, h) => {
      x.fillStyle = '#41c2b3'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${30 + Math.random() * 60},${170 + Math.random() * 50},${160 + Math.random() * 50},.45)`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 6 + Math.random() * 18, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(70,50,30,.75)'; x.lineWidth = 1.6; for (let i = 0; i < 26; i++) { x.beginPath(); let px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (Math.random() - 0.5) * 60; py += (Math.random() - 0.5) * 40; x.lineTo(px, py); } x.stroke(); }
    }) });
    else mat = new THREE.MeshPhysicalMaterial({ map: lienzo(512, 256, (x, w, h) => { x.fillStyle = '#eef3f6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 140; i++) { x.fillStyle = `hsla(${Math.random() * 360},90%,70%,.35)`; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 22, 3 + Math.random() * 10, Math.random() * 3, 0, 7); x.fill(); } }), roughness: 0.08, clearcoat: 1, transmission: 0.2, thickness: 0.5, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [150, 900], sheen: 1, sheenColor: new THREE.Color('#9ff0ff') }); /* ópalo: iridiscencia, cambia de color según desde dónde se mire */
    const cab = malla(new THREE.SphereGeometry(0.4, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat, [0, -0.06, 0], null, [1.15, 0.55, 0.85]);
    const base = malla(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 40), mat, [0, -0.08, 0], null, [1.15, 1, 0.85]);
    const bisel = malla(new THREE.TorusGeometry(0.4, 0.025, 10, 60), oro(), [0, -0.08, 0], [Math.PI / 2, 0, 0], [1.15, 0.85, 1]);
    cuerpo.add(cab, base, bisel); cuerpo.rotation.x = 0.9;
  } else {
    const T = TALLAS[op.f] || TALLAS.brillante;
    const geo = new THREE.LatheGeometry(T.perfil.map(([r, y]) => new THREE.Vector2(r, y)), T.lados);
    const mat = new THREE.MeshPhysicalMaterial({ color: C, transmission: 1, thickness: 0.7, roughness: 0, ior: op.k === 'diamante' ? 2.42 : 1.77, dispersion: op.k === 'diamante' ? 6 : 3,
      attenuationColor: C, attenuationDistance: op.k === 'diamante' ? 5 : 0.55, specularIntensity: 1, flatShading: true, envMapIntensity: 2.2, clearcoat: 1 });
    const m = malla(geo, mat, null, null, T.esc); cuerpo.add(m); cuerpo.rotation.x = 0.85;
  }
  const brillos = [0, 1, 2].map(() => { const h = halo('#ffffff', 0.12, 0); g.add(h); return h; });
  return { g, luz: op.c, anim(t, dt, p) {
    cuerpo.rotation.y = t * 0.55; g.position.y = Math.sin(t * 1.1) * 0.02;
    /* destellos (glints) que aparecen y se apagan sobre las facetas */
    brillos.forEach((h, i) => { const f = (t * 0.45 + i / 3) % 1; h.material.opacity = Math.pow(Math.sin(f * Math.PI), 8) * 0.95 * p; h.position.set(Math.sin(i * 2.1 + Math.floor(t * 0.45 + i / 3)) * 0.3, 0.12 + Math.cos(i * 1.7) * 0.1, 0.3); h.scale.setScalar(0.1 + Math.sin(f * Math.PI) * 0.12); });
  } };
}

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

/* ---------- ÁRBOL (low poly: caras planas) ---------- */
function arbol(op) {
  const g = new THREE.Group(), copa = new THREE.Group(), tronco = new THREE.Group(); g.add(tronco, copa);
  const lp = (c, o = {}) => std(c, { flatShading: true, roughness: 0.85, ...o });
  const pasto = malla(new THREE.CylinderGeometry(0.3, 0.34, 0.06, 9), lp('#6c9a45'), [0, -0.47, 0]); g.add(pasto);
  const nube = (pos, r, c) => copa.add(malla(new THREE.IcosahedronGeometry(r, 1), lp(c), pos, [Math.random(), Math.random(), 0]));
  let flores = null;
  if (op.k === 'araucaria') {
    tronco.add(malla(new THREE.CylinderGeometry(0.03, 0.055, 0.85, 8), lp('#7b6450'), [0, -0.02, 0]));
    [[0.2, 0.3, 8], [0.29, 0.25, 7], [0.37, 0.18, 6]].forEach(([y, largo, n], j) => { for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + j * 0.4, rama = new THREE.Group(); rama.position.y = y; rama.rotation.y = a; copa.add(rama);
      const fin = [largo, 0.07, 0]; rama.add(tubo([[0, 0, 0], [largo * 0.6, 0.0, 0], fin], 0.012, lp('#5b4a3a'), 6, 5));
      rama.add(malla(new THREE.ConeGeometry(0.035, 0.16, 6), lp('#2f5f2c'), [fin[0], fin[1] + 0.06, 0]));
      rama.add(malla(new THREE.CylinderGeometry(0.03, 0.03, largo * 0.8, 6), lp('#3b6f33'), [largo * 0.55, 0.02, 0], [0, 0, Math.PI / 2]));
    } });
    copa.add(malla(new THREE.SphereGeometry(0.12, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), lp('#356b30'), [0, 0.42, 0], null, [1.4, 0.5, 1.4]));
  } else if (op.k === 'palma') {
    tronco.add(malla(new THREE.LatheGeometry([[0, -0.45], [0.09, -0.45], [0.1, -0.3], [0.085, 0.0], [0.07, 0.25], [0.06, 0.3], [0, 0.3]].map(([r, y]) => new THREE.Vector2(r, y)), 10), lp('#8d8478')));
    const hoja = petaloG({ L: 0.42, W: 0.07, copa: 0.2, doblez: 0.22, forma: 'punta', c1: '#3e6b2f', c2: '#6f9a45' }), mh = std('#fff', { vertexColors: true, side: THREE.DoubleSide, flatShading: true });
    for (let i = 0; i < 11; i++) { const p = new THREE.Group(); p.position.y = 0.3; p.rotation.y = i / 11 * Math.PI * 2; copa.add(p); p.add(malla(hoja, mh, null, [1.25 + (i % 2) * 0.35, 0, 0])); }
  } else if (op.k === 'arrayan') {
    for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 8; i++) { const v = i / 8, a = k * 2.1 + v * 3.2; pts.push([Math.cos(a) * 0.04 * (1 - v * 0.3), -0.45 + v * 0.65, Math.sin(a) * 0.04]); } tronco.add(tubo(pts, 0.022, lp('#c96f2e', { roughness: 0.5 }), 24, 7)); }
    [[0, 0.28, 0, 0.2], [-0.16, 0.2, 0.05, 0.14], [0.15, 0.22, -0.04, 0.15], [0.04, 0.38, -0.05, 0.14]].forEach(([x, y, z, r]) => nube([x, y, z], r, '#2f5a2a'));
    flores = [];
  } else {
    const roble = op.k === 'roble';
    tronco.add(malla(new THREE.CylinderGeometry(roble ? 0.05 : 0.035, roble ? 0.08 : 0.05, 0.55, 8), lp('#6b4c35'), [0, -0.2, 0]));
    if (roble) { tronco.add(malla(new THREE.CylinderGeometry(0.02, 0.035, 0.25, 6), lp('#6b4c35'), [-0.07, 0.08, 0], [0, 0, 0.7])); tronco.add(malla(new THREE.CylinderGeometry(0.02, 0.035, 0.25, 6), lp('#6b4c35'), [0.07, 0.1, 0], [0, 0, -0.7])); }
    (roble ? [[0, 0.22, 0, 0.22], [-0.2, 0.16, 0.04, 0.17], [0.21, 0.17, -0.03, 0.17], [-0.1, 0.34, -0.06, 0.16], [0.1, 0.35, 0.06, 0.15], [0, 0.12, 0.15, 0.15]]
      : [[0, 0.2, 0, 0.19], [-0.15, 0.13, 0.03, 0.14], [0.15, 0.14, -0.02, 0.14], [0, 0.34, 0, 0.14]]).forEach(([x, y, z, r]) => nube([x, y, z], r, roble ? '#4d7a35' : '#79a64e'));
    if (!roble) flores = [];
  }
  if (flores) { const mf = std('#fffaf0', { emissive: '#fff4dc', emissiveIntensity: 0.3 }); for (let i = 0; i < 26; i++) { const a = Math.random() * 7, b = Math.random() * 3; const r = op.k === 'arrayan' ? 0.2 : 0.22; const f = bola(0.014, mf, [Math.cos(a) * Math.sin(b) * r, 0.24 + Math.cos(b) * r * 0.8, Math.sin(a) * Math.sin(b) * r + 0.02]); copa.add(f); flores.push(f); } }
  return { g, luz: '#d9ffb0', anim(t, dt, p) {
    /* crecimiento: primero el tronco, después la copa con rebote */
    const a = easeOut(tramo(p, 0.05, 0.45)), b = easeBack(tramo(p, 0.35, 0.8));
    tronco.scale.set(1, Math.max(0.001, a), 1); copa.scale.setScalar(Math.max(0.001, b)); copa.position.y = (a - 1) * 0.3;
    copa.rotation.z = Math.sin(t * 0.9) * 0.02; if (flores) flores.forEach((f, i) => f.scale.setScalar(easeBack(tramo(p, 0.7 + (i % 9) * 0.03, 0.85 + (i % 9) * 0.03))));
  } };
}

/* ---------- ANIMAL (figuras tiernas hechas con esferas, conos y cilindros) ---------- */
function animal(op) {
  const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo); const extra = {};
  const m = (c, o) => std(c, { roughness: 0.55, ...o });
  if (op.k === 'condor') {
    const negro = m('#1e1d22'), blanco = m('#f4f1ea');
    cuerpo.add(bola(0.15, negro, [0, 0, 0], [1, 0.85, 1.55]), malla(new THREE.TorusGeometry(0.09, 0.045, 10, 24), blanco, [0, 0.06, 0.16], [0.4, 0, 0]));
    cuerpo.add(bola(0.075, m('#b98a7f'), [0, 0.1, 0.27]), malla(new THREE.ConeGeometry(0.025, 0.08, 10), m('#e8dcc4'), [0, 0.08, 0.36], [Math.PI / 2 + 0.3, 0, 0]));
    ojo(cuerpo, [-0.045, 0.13, 0.32], 0.014); ojo(cuerpo, [0.045, 0.13, 0.32], 0.014);
    cuerpo.add(malla(new THREE.BoxGeometry(0.2, 0.02, 0.16), negro, [0, -0.01, -0.28]));
    extra.alas = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(s * 0.1, 0.04, 0.02); cuerpo.add(piv);
      piv.add(malla(new THREE.BoxGeometry(0.62, 0.02, 0.26), negro, [s * 0.31, 0, 0]), malla(new THREE.BoxGeometry(0.5, 0.022, 0.07), blanco, [s * 0.3, 0.004, -0.06]));
      for (let i = 0; i < 5; i++) piv.add(malla(new THREE.BoxGeometry(0.16, 0.014, 0.035), negro, [s * (0.66 + i * 0.012), 0, 0.09 - i * 0.05], [0, s * (-0.25 + i * 0.12), 0]));
      return { piv, s }; });
    cuerpo.rotation.set(0.95, 0.2, 0);
  } else if (op.k === 'picaflor') {
    const verde = new THREE.MeshPhysicalMaterial({ color: '#2fa36b', roughness: 0.3, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [300, 700], metalness: 0.2 });
    cuerpo.add(bola(0.1, verde, [0, 0, 0], [0.95, 0.95, 1.7]), bola(0.075, verde, [0, 0.1, 0.13]), bola(0.06, m('#e84a5f'), [0, 0.04, 0.12], [1, 0.8, 0.8]));
    cuerpo.add(malla(new THREE.CylinderGeometry(0.004, 0.009, 0.24, 8), m('#222'), [0, 0.1, 0.32], [Math.PI / 2, 0, 0]));
    ojo(cuerpo, [-0.05, 0.13, 0.18], 0.014); ojo(cuerpo, [0.05, 0.13, 0.18], 0.014);
    cuerpo.add(malla(new THREE.BoxGeometry(0.06, 0.01, 0.16), verde, [0, -0.04, -0.22], [-0.4, 0, 0]));
    const ma = new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.55, roughness: 0.2, side: THREE.DoubleSide });
    extra.alas = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(s * 0.06, 0.06, 0.02); cuerpo.add(piv); piv.add(malla(new THREE.CircleGeometry(0.15, 20), ma, [s * 0.14, 0, 0], [Math.PI / 2, 0, 0], [1, 0.35, 1])); return { piv, s, rapido: true }; });
    cuerpo.rotation.set(-0.6, 0.6, 0);
  } else if (op.k === 'pinguino') {
    const negro = m('#24242a'), blanco = m('#f6f4ef');
    cuerpo.add(bola(0.17, negro, [0, 0, 0], [1, 1.75, 0.95]), bola(0.15, blanco, [0, -0.04, 0.05], [0.95, 1.6, 0.85]), bola(0.11, negro, [0, 0.33, 0.02]));
    cuerpo.add(malla(new THREE.TorusGeometry(0.135, 0.012, 8, 30, Math.PI), negro, [0, 0.1, 0.06], [0.2, 0, Math.PI], [1, 0.5, 1]));
    cuerpo.add(malla(new THREE.TorusGeometry(0.1, 0.016, 8, 30, Math.PI * 1.2), blanco, [0, 0.335, 0.055], [0, 0, -0.1 * Math.PI]));
    cuerpo.add(bola(0.035, m('#f29aa0'), [0, 0.305, 0.11]), malla(new THREE.ConeGeometry(0.032, 0.11, 10), m('#5a5a60'), [0, 0.3, 0.17], [Math.PI / 2, 0, 0]));
    ojo(cuerpo, [-0.045, 0.36, 0.115], 0.018); ojo(cuerpo, [0.045, 0.36, 0.115], 0.018);
    extra.alas = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(s * 0.16, 0.12, 0); cuerpo.add(piv); piv.add(bola(0.05, negro, [s * 0.02, -0.11, 0], [0.35, 1.6, 0.8])); return { piv, s, aleta: true }; });
    [-0.07, 0.07].forEach(x => cuerpo.add(bola(0.045, m('#3a3030'), [x, -0.29, 0.06], [1, 0.35, 1.4])));
    cuerpo.position.y = 0.04; extra.anda = true;
  } else if (op.k === 'zorro') {
    const nar = m('#c8642b'), bl = m('#f7efe4'), os = m('#3a2418');
    cuerpo.add(bola(0.16, nar, [0, -0.08, 0], [1, 1.3, 0.95]), bola(0.11, bl, [0, -0.06, 0.07], [0.8, 1.2, 0.7]), bola(0.12, nar, [0, 0.22, 0.03]));
    cuerpo.add(malla(new THREE.ConeGeometry(0.06, 0.15, 12), bl, [0, 0.19, 0.16], [Math.PI / 2, 0, 0]), bola(0.018, os, [0, 0.19, 0.24]));
    [-1, 1].forEach(s => { cuerpo.add(malla(new THREE.ConeGeometry(0.045, 0.12, 10), nar, [s * 0.07, 0.34, 0.01], [0, 0, -s * 0.25])); cuerpo.add(malla(new THREE.ConeGeometry(0.025, 0.07, 8), os, [s * 0.068, 0.335, 0.025], [0, 0, -s * 0.25])); });
    ojo(cuerpo, [-0.05, 0.25, 0.11], 0.017); ojo(cuerpo, [0.05, 0.25, 0.11], 0.017);
    [-0.06, 0.06].forEach(x => cuerpo.add(bola(0.04, nar, [x, -0.27, 0.09], [0.8, 0.5, 1.3])));
    extra.cola = new THREE.Group(); extra.cola.position.set(0.12, -0.22, -0.05); cuerpo.add(extra.cola);
    extra.cola.add(bola(0.08, nar, [0.12, 0.05, 0], [1.8, 0.8, 0.8]), bola(0.05, bl, [0.27, 0.08, 0], [1, 0.9, 0.9]));
    cuerpo.rotation.y = -0.35;
  } else { /* pudú y huemul (ciervos) */
    const huemul = op.k === 'huemul', piel = m(huemul ? '#8b7355' : '#7a5236'), os = m('#3a2a20');
    const largo = huemul ? 1.5 : 1.3, pata = huemul ? 0.32 : 0.11, alto = pata + 0.02;
    cuerpo.add(bola(huemul ? 0.17 : 0.17, piel, [0, alto, 0], [1, 0.85, largo]));
    [[-0.08, 0.12], [0.08, 0.12], [-0.08, -0.12], [0.08, -0.12]].forEach(([x, z]) => cuerpo.add(malla(new THREE.CylinderGeometry(huemul ? 0.022 : 0.03, huemul ? 0.017 : 0.024, pata, 8), os, [x, pata / 2 - 0.02, z * largo])));
    const cab = new THREE.Group(); cab.position.set(0, alto + (huemul ? 0.2 : 0.11), 0.2 * largo); cuerpo.add(cab);
    if (huemul) cuerpo.add(malla(new THREE.CylinderGeometry(0.055, 0.075, 0.2, 10), piel, [0, alto + 0.1, 0.17 * largo], [0.5, 0, 0]));
    cab.add(bola(0.1, piel, [0, 0, 0], [0.9, 0.95, 1.05]), bola(0.05, m(huemul ? '#5e4b39' : '#5b3a25'), [0, -0.03, 0.09]), bola(0.02, os, [0, -0.02, 0.135]));
    if (huemul) [-1, 1].forEach(s => cab.add(malla(new THREE.BoxGeometry(0.015, 0.07, 0.01), os, [s * 0.03, 0.0, 0.095], [0, 0, s * 0.5])));
    ojo(cab, [-0.05, 0.03, 0.08], huemul ? 0.016 : 0.02); ojo(cab, [0.05, 0.03, 0.08], huemul ? 0.016 : 0.02);
    [-1, 1].forEach(s => {
      cab.add(bola(0.04, piel, [s * 0.09, 0.07, -0.02], [0.5, 1, 0.3]));
      if (huemul) { cab.add(tubo([[s * 0.04, 0.08, -0.02], [s * 0.08, 0.2, 0.0], [s * 0.1, 0.32, 0.05]], 0.009, m('#d8c8a8'), 10, 6)); cab.add(tubo([[s * 0.075, 0.17, 0], [s * 0.13, 0.25, -0.03]], 0.007, m('#d8c8a8'), 6, 6)); }
      else cab.add(malla(new THREE.ConeGeometry(0.012, 0.06, 6), m('#d8c8a8'), [s * 0.035, 0.1, -0.01], [0, 0, -s * 0.15]));
    });
    cuerpo.position.y = -0.2; cuerpo.rotation.y = -0.6; extra.cab = cab;
  }
  return { g, luz: '#ffe2b8', anim(t, dt, p) {
    if (extra.alas) extra.alas.forEach(a => { a.piv.rotation.z = a.rapido ? a.s * (Math.sin(t * 48) * 0.7) : a.aleta ? a.s * (0.15 + Math.sin(t * 3) * 0.12) : a.s * (Math.sin(t * 1.8) * 0.28 + 0.08); });
    if (extra.cola) extra.cola.rotation.y = Math.sin(t * 2.4) * 0.25;
    if (extra.cab) extra.cab.rotation.set(Math.sin(t * 0.9) * 0.08, Math.sin(t * 0.6) * 0.25, 0);
    if (extra.anda) cuerpo.rotation.z = Math.sin(t * 3) * 0.06;
    g.position.y = (op.k === 'condor' || op.k === 'picaflor') ? Math.sin(t * (op.k === 'picaflor' ? 3 : 1.2)) * 0.035 : 0;
  } };
}

/* ---------- LAZO ---------- */
/* un tubo que se dibuja solo a lo largo de su recorrido (trazo animado, draw-on) */
function nudo(op) {
  const g = new THREE.Group(); const partes = [];
  const curva = fn => { const c = new THREE.Curve(); c.getPoint = (u, v = new THREE.Vector3()) => v.copy(fn(u * Math.PI * 2)); return c; };
  if (op.k === 'infinito') partes.push(new THREE.Mesh(new THREE.TubeGeometry(curva(a => new THREE.Vector3(Math.sin(a) * 0.42, Math.sin(a) * Math.cos(a) * 0.38, Math.sin(2 * a) * 0.06)), 200, 0.035, 14, true), oro()));
  else if (op.k === 'trebol') partes.push(new THREE.Mesh(new THREE.TubeGeometry(curva(a => new THREE.Vector3(Math.sin(a) + 2 * Math.sin(2 * a), Math.cos(a) - 2 * Math.cos(2 * a), -Math.sin(3 * a)).multiplyScalar(0.13)), 240, 0.035, 14, true), oro()));
  else if (op.k === 'anillos') { [[-0.12, 0, 0], [0.12, 0, Math.PI / 2]].forEach(([x, y, r]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 18, 90), r ? std('#f2f2f4', { metalness: 1, roughness: 0.18 }) : oro()); m.position.x = x; m.rotation.x = r; partes.push(m); }); }
  else { /* hilo rojo: dos lazos (dos meñiques) unidos por un hilo largo que da vueltas */
    const mr = std('#d4142f', { roughness: 0.75 }), pts = [];
    for (let i = 0; i <= 160; i++) { const v = i / 160, x = -0.45 + v * 0.9; pts.push(new THREE.Vector3(x, Math.sin(v * Math.PI * 3) * 0.12 + Math.sin(v * Math.PI) * 0.12, Math.cos(v * Math.PI * 3) * 0.08)); }
    partes.push(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.02, 8), mr));
    [-0.45, 0.45].forEach(x => { const l = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 10, 40), mr); l.position.set(x, 0, 0); l.rotation.y = Math.PI / 2; partes.push(l); });
  }
  partes.forEach(m => { m.castShadow = true; g.add(m); });
  return { g, luz: op.k === 'hilo' ? '#ff6a7a' : '#ffd98a', anim(t, dt, p) {
    partes.forEach((m, i) => { const k = op.k === 'anillos' ? easeBack(tramo(p, 0.1 + i * 0.25, 0.6 + i * 0.25)) : op.k === 'hilo' && i ? easeBack(tramo(p, 0.15, 0.4)) : easeOut(tramo(p, 0.15, 0.85));
      if (op.k === 'anillos' || (op.k === 'hilo' && i)) m.scale.setScalar(Math.max(0.001, k)); else m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * k / 3) * 3); });
    g.rotation.y = Math.sin(t * 0.5) * 0.5; g.rotation.x = Math.sin(t * 0.33) * 0.15;
  } };
}

/* ---------- ORIGAMI ---------- */
/* papel con caras planas; aparece desde una hoja lisa que se dobla (morph target: la forma plana se transforma en la figura) */
function origami(op) {
  const g = new THREE.Group();
  const papel = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
  const deTriangulos = tris => { const geo = new THREE.BufferGeometry(); const a = tris.flat(2); geo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    const plano = []; for (let i = 0; i < a.length; i += 3) plano.push(a[i] * 1.15, -0.3 + a[i + 2] * 0.02, a[i + 1] * 0.9 + a[i + 2] * 0.6);
    geo.morphAttributes.position = [new THREE.Float32BufferAttribute(plano, 3)]; geo.computeVertexNormals(); return geo; };
  let malla2, halves;
  if (op.k === 'barco') {
    const A = [-0.25, -0.1, 0.1], B = [0.25, -0.1, 0.1], C = [0.45, 0.06, 0], D = [-0.45, 0.06, 0], A2 = [-0.25, -0.1, -0.1], B2 = [0.25, -0.1, -0.1], S = [0, 0.42, 0], P1 = [-0.22, 0.06, 0.035], P2 = [0.22, 0.06, 0.035], P3 = [0.22, 0.06, -0.035], P4 = [-0.22, 0.06, -0.035];
    malla2 = new THREE.Mesh(deTriangulos([[A, B, C], [A, C, D], [B2, A2, D], [B2, D, C], [A, A2, B2], [A, B2, B], [P1, P2, S], [P3, P4, S], [P2, P3, S], [P4, P1, S]]), papel('#7fb2e0'));
  } else if (op.k === 'grulla') {
    const N = [0.16, 0.04, 0], T = [-0.16, 0.04, 0], Bo = [0, -0.15, 0];
    malla2 = new THREE.Mesh(deTriangulos([
      [T, N, [0, 0.44, 0.32]], [N, T, [0, 0.44, -0.32]], /* alas levantadas en V */
      [[-0.16, 0.04, 0.05], [0.16, 0.04, 0.05], Bo], [[0.16, 0.04, -0.05], [-0.16, 0.04, -0.05], Bo], /* cuerpo */
      [[0.08, -0.06, 0.018], [0.16, 0.04, 0], [0.42, 0.38, 0]], [[0.16, 0.04, 0], [0.08, -0.06, -0.018], [0.42, 0.38, 0]], /* cuello */
      [[0.42, 0.38, 0.012], [0.38, 0.37, -0.012], [0.5, 0.3, 0]], /* cabeza */
      [[-0.08, -0.06, 0.018], [-0.16, 0.04, 0], [-0.44, 0.38, 0]], [[-0.16, 0.04, 0], [-0.08, -0.06, -0.018], [-0.44, 0.38, 0]], /* cola */
    ]), papel('#ef7a98'));
    malla2.rotation.set(0.25, 0.4, 0);
  } else { /* corazón de papel: dos mitades con un doblez al centro (pliegue de valle) */
    const mp = papel('#e2405c'); halves = [-1, 1].map(s => { const sh = new THREE.Shape(); sh.moveTo(0, -0.34); sh.lineTo(s * 0.34, 0.02); sh.lineTo(s * 0.34, 0.14); sh.lineTo(s * 0.26, 0.26); sh.lineTo(s * 0.14, 0.28); sh.lineTo(s * 0.04, 0.2); sh.lineTo(0, 0.14); sh.lineTo(0, -0.34);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mp); m.castShadow = true; const piv = new THREE.Group(); piv.add(m); g.add(piv); return { piv, s }; });
  }
  if (malla2) { malla2.castShadow = true; malla2.morphTargetInfluences = [1]; g.add(malla2); }
  return { g, luz: '#fff0e0', anim(t, dt, p) {
    const k = easeOut(tramo(p, 0.1, 0.85));
    if (malla2) malla2.morphTargetInfluences[0] = 1 - k;
    if (halves) halves.forEach(h => { h.piv.rotation.y = -h.s * (0.35 * k); });
    g.rotation.y = Math.sin(t * 0.5) * 0.4; g.position.y = Math.sin(t * 1.1) * 0.025;
  } };
}

/* ---------- AMULETO ---------- */
function amuleto(op) {
  const g = new THREE.Group(), O = oro(); const ex = {};
  if (op.k === 'llave') {
    g.add(malla(new THREE.TorusGeometry(0.12, 0.026, 14, 50), O, [0, 0.3, 0]));
    const cs = new THREE.Shape(); cs.moveTo(0, -0.05); cs.bezierCurveTo(-0.08, 0.0, -0.06, 0.07, 0, 0.035); cs.bezierCurveTo(0.06, 0.07, 0.08, 0.0, 0, -0.05);
    g.add(malla(new THREE.ExtrudeGeometry(cs, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3 }), std('#d4142f', { metalness: 0.3, roughness: 0.3 }), [0, 0.3, -0.01]));
    g.add(malla(new THREE.CylinderGeometry(0.022, 0.022, 0.6, 16), O, [0, -0.08, 0]));
    [0.15, 0.12].forEach(y => g.add(malla(new THREE.TorusGeometry(0.03, 0.01, 8, 20), O, [0, y, 0], [Math.PI / 2, 0, 0])));
    g.add(malla(new THREE.BoxGeometry(0.11, 0.035, 0.03), O, [0.06, -0.3, 0]), malla(new THREE.BoxGeometry(0.07, 0.03, 0.03), O, [0.04, -0.23, 0]));
    g.rotation.z = -0.35;
  } else if (op.k === 'brujula') {
    const tapa = new THREE.Group(); g.add(tapa); tapa.rotation.x = 1.2;
    tapa.add(malla(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 48), O), malla(new THREE.TorusGeometry(0.32, 0.025, 12, 60), O, [0, 0.035, 0], [Math.PI / 2, 0, 0]));
    tapa.add(malla(new THREE.CircleGeometry(0.29, 48), std('#fffaf0', { roughness: 0.8, map: lienzo(512, 512, (x, w) => {
      x.fillStyle = '#f7efe0'; x.fillRect(0, 0, w, w); x.translate(256, 256); x.strokeStyle = '#8a6a3a'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 220, 0, 7); x.stroke();
      for (let i = 0; i < 32; i++) { x.save(); x.rotate(i / 32 * Math.PI * 2); x.beginPath(); x.moveTo(0, -220); x.lineTo(0, i % 8 ? -205 : -190); x.stroke(); x.restore(); }
      x.fillStyle = '#5a3a1a'; x.font = '700 54px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; [['N', 0, -160], ['S', 0, 160], ['E', 160, 0], ['O', -160, 0]].forEach(([l, a, b]) => x.fillText(l, a, b));
      x.fillStyle = 'rgba(176,90,8,.25)'; for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); x.beginPath(); x.moveTo(0, -120); x.lineTo(14, 0); x.lineTo(-14, 0); x.fill(); x.restore(); }
    }) }), [0, 0.037, 0], [-Math.PI / 2, 0, 0]));
    const aguja = new THREE.Group(); aguja.position.y = 0.05; tapa.add(aguja);
    aguja.add(malla(new THREE.ConeGeometry(0.03, 0.2, 4), std('#d4142f', { roughness: 0.4 }), [0, 0, -0.1], [-Math.PI / 2, 0, 0], [1, 1, 0.3]), malla(new THREE.ConeGeometry(0.03, 0.2, 4), std('#f2f2f2', { roughness: 0.4 }), [0, 0, 0.1], [Math.PI / 2, 0, 0], [1, 1, 0.3]), bola(0.02, O, [0, 0.01, 0]));
    tapa.add(malla(new THREE.SphereGeometry(0.5, 40, 12, 0, Math.PI * 2, 0, 0.618), new THREE.MeshPhysicalMaterial({ transmission: 1, roughness: 0, thickness: 0.05, ior: 1.5, transparent: true, opacity: 0.35 }), [0, -0.37, 0]));
    ex.aguja = aguja;
  } else if (op.k === 'ancla') {
    g.add(malla(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 16), O, [0, 0, 0]), malla(new THREE.TorusGeometry(0.06, 0.018, 10, 30), O, [0, 0.41, 0]), malla(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 12), O, [0, 0.24, 0], [0, 0, Math.PI / 2]));
    g.add(malla(new THREE.TorusGeometry(0.27, 0.025, 12, 50, Math.PI), O, [0, -0.08, 0], [0, 0, Math.PI]));
    [-1, 1].forEach(s => g.add(malla(new THREE.ConeGeometry(0.05, 0.11, 4), O, [s * 0.27, -0.05, 0], [0, 0, -s * 0.5])));
  } else if (op.k === 'trebol4') {
    const v = std('#3fa34d', { roughness: 0.45, side: THREE.DoubleSide });
    const hs = new THREE.Shape(); hs.moveTo(0, 0); hs.bezierCurveTo(-0.05, 0.05, -0.2, 0.12, -0.13, 0.22); hs.bezierCurveTo(-0.08, 0.28, -0.01, 0.25, 0, 0.2); hs.bezierCurveTo(0.01, 0.25, 0.08, 0.28, 0.13, 0.22); hs.bezierCurveTo(0.2, 0.12, 0.05, 0.05, 0, 0);
    const geo = new THREE.ExtrudeGeometry(hs, { depth: 0.01, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 16 });
    const hojas = new THREE.Group(); hojas.position.y = 0.08; g.add(hojas);
    const v2 = std('#2f8a3e', { roughness: 0.45, side: THREE.DoubleSide }); for (let i = 0; i < 4; i++) { const piv = new THREE.Group(); piv.rotation.z = i * Math.PI / 2 + Math.PI / 4; hojas.add(piv); piv.add(malla(geo, i % 2 ? v2 : v, [0, 0.02, 0], [0.12, 0, 0])); }
    g.add(tubo([[0, 0.08, 0], [0.03, -0.15, 0.02], [-0.02, -0.4, 0]], 0.012, v, 20, 6)); ex.hojas = hojas;
  } else { /* atrapasueños */
    const aro = malla(new THREE.TorusGeometry(0.28, 0.018, 10, 60), std('#9c6b3c', { roughness: 0.7 }), [0, 0.15, 0]); g.add(aro);
    const lin = []; let r = 0.27; for (let i = 0; i < 64; i++) { const a = i * (Math.PI * 2 / 8) + i * 0.08; const b = a + Math.PI * 2 / 8 + 0.08; lin.push(Math.cos(a) * r, 0.15 + Math.sin(a) * r, 0, Math.cos(b) * r * 0.93, 0.15 + Math.sin(b) * r * 0.93, 0); r *= 0.966; }
    const red = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lin, 3)), new THREE.LineBasicMaterial({ color: '#f3e6c8' })); g.add(red);
    g.add(bola(0.025, std('#3fbfb2', { roughness: 0.3 }), [0, 0.15, 0]));
    ex.plumas = [-0.16, 0, 0.16].map((x, i) => { const piv = new THREE.Group(); piv.position.set(x, -0.1 + Math.abs(x) * 0.5, 0); g.add(piv);
      piv.add(malla(new THREE.CylinderGeometry(0.003, 0.003, 0.14, 4), std('#f3e6c8'), [0, -0.07, 0]), bola(0.018, std(['#d4142f', '#f2c14e', '#3fbfb2'][i], { roughness: 0.3 }), [0, -0.1, 0]));
      piv.add(malla(petaloG({ L: 0.2, W: 0.045, copa: 0.1, forma: 'punta', c1: '#ffffff', c2: ['#f6c2d0', '#f7e3b0', '#bfe8e3'][i] }), matPetalo({ sheen: 0.3 }), [0, -0.12, 0], [0, 0, Math.PI]));
      return piv; });
  }
  return { g, luz: '#ffe0a0', anim(t, dt, p) {
    if (ex.aguja) { const u = Math.max(0, p * 4 - 0.4); ex.aguja.rotation.y = 0.4 + Math.cos(u * 3.2) * Math.exp(-u * 0.9) * 3; } /* gira y se asienta apuntando al norte (oscilación amortiguada) */
    if (ex.plumas) ex.plumas.forEach((pl, i) => { pl.rotation.z = Math.sin(t * 1.4 + i) * 0.15; });
    if (ex.hojas) ex.hojas.rotation.z = Math.sin(t * 0.6) * 0.1;
    g.rotation.y = Math.sin(t * 0.55) * (op.k === 'brujula' ? 0.3 : 0.6); g.position.y = Math.sin(t * 1.1) * 0.02;
  } };
}

/* ---------- PALABRA ---------- */
/* placa de vidrio con la palabra escrita en luz; las letras aparecen de izquierda a derecha (revelado con máscara) */
function palabra(op) {
  const g = new THREE.Group();
  const placa = malla(new THREE.BoxGeometry(1.0, 0.46, 0.03), new THREE.MeshPhysicalMaterial({ color: '#3a2246', transmission: 0.35, roughness: 0.18, thickness: 0.08, ior: 1.45, clearcoat: 1, metalness: 0.1 }));
  g.add(placa, malla(new THREE.TorusGeometry(0.02, 0.006, 6, 16), oro(), [-0.46, 0.2, 0.02]), malla(new THREE.TorusGeometry(0.02, 0.006, 6, 16), oro(), [0.46, 0.2, 0.02]));
  const largo = op.n.length > 12;
  const tex = lienzo(1024, 440, (x, w, h) => {
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = 'rgba(255,170,60,.9)'; x.shadowBlur = 28; x.fillStyle = '#fff3d6'; x.font = `700 ${largo ? 92 : 132}px Arima, Georgia, serif`; x.fillText(op.n, w / 2, h * 0.44);
    x.shadowBlur = 0; x.fillStyle = 'rgba(255,236,205,.85)'; x.font = 'italic 600 38px Mulish, sans-serif'; x.fillText(op.o || '', w / 2, h * 0.8);
  });
  const geo = new THREE.PlaneGeometry(0.98, 0.42); geo.translate(0.49, 0, 0);
  const texto = malla(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }), [-0.49, 0, 0.02]); texto.castShadow = false; g.add(texto);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  return { g, luz: '#ffc98a', anim(t, dt, p) { const k = Math.max(0.001, easeOut(tramo(p, 0.25, 0.95))); texto.scale.x = k; tex.repeat.x = k; g.rotation.y = Math.sin(t * 0.5) * 0.3; g.position.y = Math.sin(t * 1.0) * 0.02; } };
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

const CONSTRUCTORES = { flor, gema: piedra, constelacion, luna, arbol, animal, nudo, origami, amuleto, palabra, color };

/* arma el regalo: lo centra y lo deja de ~0,9 de alto o ancho para que quepa sobre el corazón */
export function crearRegalo3D(sen, ctx = {}) {
  if (!sen || !CONSTRUCTORES[sen.t]) return null;
  const op = sen.t === 'luna' ? { k: 'luna' } : (SENTIDO[sen.t].ops.find(o => o.k === sen.k) || SENTIDO[sen.t].ops[0]);
  const r = CONSTRUCTORES[sen.t](op, ctx);
  r.anim(0, 0, 1); r.g.updateMatrixWorld(true);
  const caja = new THREE.Box3(); r.g.traverse(o => { if (o.isMesh && !o.isSprite && o.geometry) caja.union(new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(o.matrixWorld)); }); const tam = caja.getSize(new THREE.Vector3()), cen = caja.getCenter(new THREE.Vector3());
  const esc = 0.9 / Math.max(tam.x, tam.y, tam.z * 0.8, 0.2);
  const raiz = new THREE.Group(), centro = new THREE.Group(), desfase = new THREE.Group(); desfase.add(r.g); desfase.position.copy(cen).negate(); centro.add(desfase); centro.scale.setScalar(esc); raiz.add(centro);
  r.anim(0, 0, 0);
  return { g: raiz, luz: r.luz, anim: r.anim, liberar() { raiz.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map && m.map !== _glow) m.map.dispose(); m.dispose(); }); }); } };
}

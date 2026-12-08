/* 8 dic (2.ª vuelta): versiones más realistas de flores, piedras, árboles, animales, lazos, amuletos y origami.
   Sin modelos externos: todo se arma con código, pero con texturas pintadas (venas, corteza, papel, metal envejecido),
   tallas facetadas, ramas que se dividen solas (ramificación recursiva), hojas instanciadas (InstancedMesh),
   cuerpos continuos de animales con metaballs (MarchingCubes) y pelaje por capas (shell texturing). */
import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* ---------- utilidades ---------- */
let semilla = 7; /* azar con semilla: el mismo regalo se ve igual cada vez */
const sembrar = s => { semilla = s; };
const azar = () => { semilla = (semilla + 0x6D2B79F5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const az = (a, b) => a + azar() * (b - a);
export const easeBack = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2);
export const easeOut = u => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
export const tramo = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lienzo = (w, h, fn, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const fis = (o = {}) => new THREE.MeshPhysicalMaterial(o);
const malla = (geo, m, pos, rot, esc) => { const x = new THREE.Mesh(geo, m); if (pos) x.position.set(...pos); if (rot) x.rotation.set(...rot); if (esc) (typeof esc === 'number' ? x.scale.setScalar(esc) : x.scale.set(...esc)); x.castShadow = true; x.receiveShadow = true; return x; };
const hex = c => new THREE.Color(c);
const rgba = (c, a) => { const k = hex(c); return `rgba(${k.r * 255 | 0},${k.g * 255 | 0},${k.b * 255 | 0},${a})`; };

/* tubo que se adelgaza (ramas, tallos, patas de mueble): sigue una curva con marcos de Frenet; uv a lo largo para la corteza */
function tuboAhusado(pts, r0, r1, seg = 20, rad = 8, perfil) {
  const curva = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)));
  const fr = curva.computeFrenetFrames(seg, false), largo = curva.getLength();
  const pos = [], nor = [], uv = [], idx = [], n = V(0, 0, 0);
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, P = curva.getPointAt(t), N = fr.normals[i], B = fr.binormals[i], r = perfil ? perfil(t) : r0 + (r1 - r0) * t;
    for (let j = 0; j <= rad; j++) { const a = j / rad * Math.PI * 2; n.set(0, 0, 0).addScaledVector(N, Math.cos(a)).addScaledVector(B, Math.sin(a)); pos.push(P.x + n.x * r, P.y + n.y * r, P.z + n.z * r); nor.push(n.x, n.y, n.z); uv.push(j / rad, t * largo / (Math.PI * 2 * Math.max(r0, 0.004)) * 0.25); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
/* lámina curva con uv (pétalos y hojas): forma 'redondo' | 'punta' | 'rect' (rect = la silueta la da la textura con alphaTest) */
function laminaG({ L = 0.3, W = 0.12, copa = 0.4, doblez = 0.05, onda = 0, rizo = 0, forma = 'redondo', nu = 10, nv = 14 }) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) {
    const v = j / nv;
    const w = forma === 'rect' ? W * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1))) : forma === 'punta' ? W * Math.sin(Math.PI * Math.pow(v, 0.8)) : W * Math.pow(Math.max(0.0001, Math.sin(Math.PI * Math.pow(v, 0.62))), 0.55);
    for (let i = 0; i <= nu; i++) {
      const u = i / nu * 2 - 1;
      const z = -copa * u * u * w * 0.9 + doblez * v * v + onda * Math.sin(u * 7 + v * 9) * v * W + rizo * Math.pow(Math.abs(u), 4) * v * W * 3;
      pos.push(u * (forma === 'rect' ? W : w), v * L, z); uv.push(i / nu, v);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- texturas pintadas ---------- */
/* pétalo: degradado de la base a la punta, venas que salen de la base, borde más oscuro o más claro, manchas o rayas */
function texPetalo({ c1, c2, borde = null, venas = 0.22, manchas = 0, rayas = 0, cMancha = '#4a0f18', centro = null }) {
  return lienzo(256, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, c1); g.addColorStop(0.55, c2); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (centro) { const r = x.createLinearGradient(0, h, 0, h * 0.45); r.addColorStop(0, centro[0]); r.addColorStop(0.5, centro[1]); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h); }
    if (borde) { const b1 = x.createLinearGradient(0, 0, w, 0); b1.addColorStop(0, borde); b1.addColorStop(0.18, rgba(borde, 0)); b1.addColorStop(0.82, rgba(borde, 0)); b1.addColorStop(1, borde); x.fillStyle = b1; x.fillRect(0, 0, w, h);
      const b2 = x.createLinearGradient(0, 0, 0, h * 0.25); b2.addColorStop(0, borde); b2.addColorStop(1, rgba(borde, 0)); x.fillStyle = b2; x.fillRect(0, 0, w, h); }
    for (let k = 0; k < 22; k++) { const xe = w * (k + 0.5) / 22; x.strokeStyle = k % 2 ? `rgba(255,255,255,${venas * 0.6})` : `rgba(0,0,0,${venas * 0.5})`; x.lineWidth = 1 + (k % 3 === 0); x.beginPath(); x.moveTo(w / 2, h); x.quadraticCurveTo(w / 2 + (xe - w / 2) * 0.3, h * 0.55, xe, 0); x.stroke(); }
    for (let k = 0; k < rayas; k++) { const xe = w * (0.25 + 0.5 * k / Math.max(1, rayas - 1)); x.strokeStyle = rgba(cMancha, 0.8); x.lineWidth = 2.5; x.beginPath(); x.moveTo(w / 2 + (xe - w / 2) * 0.2, h * 0.85); x.quadraticCurveTo(xe, h * 0.6, xe + (xe - w / 2) * 0.2, h * 0.42); x.stroke(); }
    for (let k = 0; k < manchas; k++) { x.fillStyle = rgba(cMancha, 0.25 + azar() * 0.5); x.beginPath(); x.ellipse(az(w * 0.15, w * 0.85), az(h * 0.35, h * 0.95), az(1.5, 4), az(1.5, 5), 0, 0, 7); x.fill(); }
    for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(${azar() < 0.5 ? '255,255,255' : '0,0,0'},.05)`; x.fillRect(azar() * w, azar() * h, 2, 2); }
  });
}
/* hoja: silueta (con borde dentado si se pide) sobre fondo transparente, nervio central y nervaduras; se usa con alphaTest */
function texHoja({ c1 = '#2f6b2a', c2 = '#5aa84a', forma = 'ovalada', dientes = 0, nervio = '#b8d89a', claro = 0 }) {
  return lienzo(256, 512, (x, w, h) => {
    const ancho = { ovalada: 0.42, lanceolada: 0.2, corazon: 0.48, roble: 0.42, angosta: 0.1 }[forma] || 0.4;
    x.beginPath();
    const N = 60, lado = s => { for (let i = 0; i <= N; i++) { const v = s > 0 ? i / N : 1 - i / N; let r = Math.sin(Math.PI * Math.pow(v, forma === 'corazon' ? 0.9 : 0.75)) * ancho;
      if (forma === 'corazon' && v < 0.18) r *= 1 + (0.18 - v) * 4; if (forma === 'roble') r *= 0.72 + 0.28 * Math.abs(Math.sin(v * Math.PI * 5));
      if (dientes && i % 2) r *= 1 - dientes; x.lineTo(w / 2 + s * r * w, h - v * h * 0.98 - 4); } };
    x.moveTo(w / 2, h - 4); lado(1); lado(-1); x.closePath();
    const g = x.createLinearGradient(0, h, w * 0.3, 0); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fill();
    x.save(); x.clip();
    for (let k = 0; k < 1400; k++) { x.fillStyle = `rgba(${azar() < 0.5 ? '255,255,255' : '0,0,0'},.06)`; x.fillRect(azar() * w, azar() * h, 2, 2); }
    if (claro) { x.strokeStyle = 'rgba(235,245,225,.45)'; x.lineWidth = 16; x.beginPath(); x.moveTo(w * 0.2, h * 0.55); x.lineTo(w / 2, h * 0.75); x.lineTo(w * 0.8, h * 0.55); x.stroke(); }
    x.strokeStyle = nervio; x.lineWidth = 4; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, h * 0.05); x.stroke();
    x.lineWidth = 1.6; for (let k = 1; k < 9; k++) { const y = h - k * h * 0.1; [-1, 1].forEach(s => { x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w / 2 + s * w * 0.18, y - h * 0.03, w / 2 + s * w * 0.4, y - h * 0.09); x.stroke(); }); }
    x.restore();
  });
}
/* corteza: vetas verticales con ruido (sirve de color y de relieve) */
function texCorteza({ c1 = '#5a4030', c2 = '#7a5a42', placas = false, manchas = null }) {
  const t = lienzo(256, 256, (x, w, h) => {
    x.fillStyle = c1; x.fillRect(0, 0, w, h);
    if (placas) { for (let i = 0; i < 70; i++) { const px = azar() * w, py = azar() * h; x.fillStyle = azar() < 0.5 ? c2 : rgba(c1, 1); x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; x.lineTo(px + Math.cos(a) * 18, py + Math.sin(a) * 14); } x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.stroke(); } }
    else for (let i = 0; i < 90; i++) { const px = azar() * w; x.strokeStyle = azar() < 0.5 ? rgba(c2, 0.8) : 'rgba(0,0,0,.35)'; x.lineWidth = az(1, 4); x.beginPath(); x.moveTo(px, 0); for (let y = 0; y <= h; y += 16) x.lineTo(px + Math.sin(y * 0.05 + i) * 4, y); x.stroke(); }
    if (manchas) for (let i = 0; i < 40; i++) { x.fillStyle = rgba(manchas, az(0.5, 0.9)); x.beginPath(); x.ellipse(azar() * w, azar() * h, az(8, 26), az(10, 34), azar() * 3, 0, 7); x.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/* metal envejecido (latón, bronce): ruido de pátina para el color y la rugosidad */
function matMetal(c = '#c9a45a', { rug = 0.32, patina = 0.35, cPatina = '#5e6b4a' } = {}) {
  const mapa = lienzo(256, 256, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = rgba(azar() < 0.7 ? '#000000' : cPatina, az(0.02, 0.08) * patina * 3); x.beginPath(); x.arc(azar() * w, azar() * h, az(2, 14), 0, 7); x.fill(); } for (let i = 0; i < 60; i++) { x.strokeStyle = 'rgba(255,255,255,.08)'; x.beginPath(); const px = azar() * w, py = azar() * h; x.moveTo(px, py); x.lineTo(px + az(-30, 30), py + az(-4, 4)); x.stroke(); } });
  const rugT = lienzo(256, 256, (x, w, h) => { x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(255,255,255,${az(0.02, 0.12) * patina * 2})`; x.beginPath(); x.arc(azar() * w, azar() * h, az(2, 12), 0, 7); x.fill(); } }, false);
  [mapa, rugT].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  return std('#ffffff', { map: mapa, roughnessMap: rugT, metalness: 1, roughness: rug * 1.6, envMapIntensity: 1.3 });
}
const oroPulido = () => fis({ color: '#f0c25e', metalness: 1, roughness: 0.14, clearcoat: 0.5, envMapIntensity: 1.6 });
const oroBlanco = () => fis({ color: '#eceff2', metalness: 1, roughness: 0.12, clearcoat: 0.5, envMapIntensity: 1.6 });
/* papel: fibras y grano finos */
function matPapel(c) {
  const t = lienzo(256, 256, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${azar() < 0.5 ? '255,255,255' : '0,0,0'},${az(0.02, 0.07)})`; x.fillRect(azar() * w, azar() * h, az(1, 3), 1); } for (let i = 0; i < 120; i++) { x.strokeStyle = 'rgba(255,255,255,.08)'; x.beginPath(); const px = azar() * w, py = azar() * h; x.moveTo(px, py); x.quadraticCurveTo(px + az(-10, 10), py + az(-10, 10), px + az(-25, 25), py + az(-25, 25)); x.stroke(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
  return std('#ffffff', { map: t, bumpMap: t, bumpScale: 0.6, roughness: 0.92, side: THREE.DoubleSide, flatShading: true });
}
/* pluma: raquis y barbas con transparencia (para alas, atrapasueños) */
function texPluma(c1 = '#ffffff', c2 = '#dddddd', punta = null) {
  return lienzo(128, 512, (x, w, h) => {
    for (let i = 0; i < 260; i++) { const v = i / 260, y = h - v * h * 0.97, ancho = Math.sin(Math.PI * Math.pow(v, 0.7)) * w * 0.46 * (v < 0.15 ? v / 0.15 : 1);
      [-1, 1].forEach(s => { x.strokeStyle = rgba(punta && v > 0.72 ? punta : (v < 0.25 ? c2 : c1), v < 0.12 ? 0.35 : 0.9); x.lineWidth = 1.4; x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w / 2 + s * ancho * 0.5, y - 6, w / 2 + s * ancho * (0.85 + azar() * 0.15), y - 14 - azar() * 6); x.stroke(); }); }
    x.strokeStyle = 'rgba(240,235,225,.95)'; x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, h * 0.02); x.stroke();
  });
}

/* ---------- FLOR ---------- */
/* pétalos con textura de venas y relieve (bump), dispuestos en espiral (ángulo áureo) en la rosa y la peonía; sépalos, hojas dentadas */
function petalos(cab, cfg) {
  /* cfg: { n, L:[a,b], W:[a,b], abre:[a,b], cierra, copa:[a,b], rizo, doblez, onda, forma, tex, espiral, giro, mat } */
  const lista = [], mp = cfg.mat;
  for (let i = 0; i < cfg.n; i++) {
    const f = cfg.n > 1 ? i / (cfg.n - 1) : 0, L = cfg.L[0] + (cfg.L[1] - cfg.L[0]) * f, W = cfg.W[0] + (cfg.W[1] - cfg.W[0]) * f;
    const geo = laminaG({ L, W, copa: cfg.copa[0] + (cfg.copa[1] - cfg.copa[0]) * f, doblez: (cfg.doblez || 0) * f, onda: cfg.onda || 0, rizo: (cfg.rizo || 0) * Math.max(0, f - 0.4), forma: cfg.forma || 'redondo' });
    const piv = new THREE.Group(); piv.rotation.y = cfg.espiral ? i * 2.39996 : (i / cfg.n) * Math.PI * 2 + (cfg.giro || 0); piv.position.y = cfg.y || 0; cab.add(piv);
    const m = new THREE.Mesh(geo, mp); m.position.z = (cfg.r || 0.005) + f * (cfg.rExtra || 0.02); m.castShadow = true; piv.add(m);
    lista.push({ m, abierta: cfg.abre[0] + (cfg.abre[1] - cfg.abre[0]) * Math.pow(f, 1.2), cerrada: cfg.cierra != null ? cfg.cierra : 0.04 + f * 0.05, f, dir: cfg.dir || 1 });
  }
  return lista;
}
const matP = (tex, o = {}) => fis({ map: tex, bumpMap: tex, bumpScale: 0.5, side: THREE.DoubleSide, roughness: 0.55, sheen: 0.12, sheenColor: hex('#ffe8ee'), sheenRoughness: 0.6, envMapIntensity: 0.7, ...o });
const matHoja = (o = {}) => fis({ map: texHoja(o), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, clearcoat: o.brillo || 0.2, sheen: 0.2 });
function hojaEn(g, mat, { L = 0.2, W = 0.09, pos = [0, 0, 0], rot = [0, 0, 0], copa = 0.35, doblez = 0.06 }) { return g.add(malla(laminaG({ L, W, copa, doblez, forma: 'rect', nu: 6, nv: 10 }), mat, pos, rot)), g; }
const tallo = (pts, r0, r1, c = '#3d7a35') => malla(tuboAhusado(pts, r0, r1, 24, 8), std(c, { roughness: 0.55 }));

export function flor(op) {
  sembrar(11 + op.k.length * 7);
  const g = new THREE.Group(), anims = []; let pet = [];
  const verdeHoja = { c1: '#24501f', c2: '#4f8f3c' };
  if (op.k === 'rosa' || op.k === 'peonia') {
    const rosa = op.k === 'rosa';
    g.add(tallo([[0, -0.5, 0], [0.03, -0.2, 0.02], [0, 0.08, 0]], 0.014, 0.011));
    if (rosa) for (let i = 0; i < 6; i++) { const y = -0.42 + i * 0.08, s = i % 2 ? 1 : -1; g.add(malla(new THREE.ConeGeometry(0.008, 0.03, 6), std('#6b3a2a'), [s * 0.012 + 0.01, y, 0.005], [0, 0, -s * 1.2])); }
    const cab = new THREE.Group(); cab.position.y = 0.1; cab.rotation.x = 0.3; g.add(cab);
    cab.add(malla(new THREE.SphereGeometry(0.035, 16, 12), std('#3d7a35'), [0, 0.005, 0], null, [1, 0.6, 1]));
    const tex = rosa ? texPetalo({ c1: '#4a0410', c2: '#c3102b', borde: '#6e0518', venas: 0.18 }) : texPetalo({ c1: '#b8285e', c2: '#f27aa6', borde: '#ffc2d8', venas: 0.15 });
    const mp = matP(tex);
    pet = petalos(cab, rosa ? { n: 26, espiral: true, L: [0.09, 0.2], W: [0.08, 0.16], abre: [0.06, 1.0], copa: [0.95, 0.5], rizo: 0.5, doblez: 0.05, mat: mp, rExtra: 0.025 }
      : { n: 40, espiral: true, L: [0.08, 0.19], W: [0.08, 0.15], abre: [0.25, 1.35], copa: [0.8, 0.45], onda: 0.18, doblez: 0.03, mat: mp, rExtra: 0.03 });
    /* sépalos */
    petalos(cab, { n: 5, L: [0.11, 0.11], W: [0.025, 0.025], abre: [2.0, 2.0], cierra: 2.0, copa: [0.3, 0.3], doblez: 0.04, forma: 'punta', mat: matP(texPetalo({ c1: '#2d5e27', c2: '#4b8a3d', venas: 0.1 })) });
    const mh = matHoja({ ...verdeHoja, forma: 'ovalada', dientes: rosa ? 0.08 : 0, brillo: 0.5 });
    [[-1, -0.22], [1, -0.32]].forEach(([s, y]) => { const r = new THREE.Group(); r.position.set(0.01, y, 0); r.rotation.set(0.2, 0, s * -0.9); g.add(r);
      r.add(malla(tuboAhusado([[0, 0, 0], [0, 0.18, 0.01]], 0.004, 0.003, 6, 5), std('#3d7a35')));
      [[0, 0.17, 0], [-0.04, 0.1, 0.6], [0.04, 0.1, -0.6], [-0.035, 0.04, 0.7], [0.035, 0.04, -0.7]].slice(0, rosa ? 5 : 3).forEach(([x, y2, rz]) => hojaEn(r, mh, { L: 0.09, W: 0.032, pos: [x * 0.3, y2, 0], rot: [0.2, 0, rz] })); });
  } else if (op.k === 'girasol') {
    g.add(malla(tuboAhusado([[0, -0.5, 0], [0.02, -0.2, 0.01], [0, 0.02, 0.02]], 0.02, 0.016, 24, 10), std('#4f7d32', { roughness: 0.8 })));
    const cab = new THREE.Group(); cab.position.set(0, 0.04, 0.03); cab.rotation.x = 1.15; g.add(cab);
    cab.add(malla(new THREE.SphereGeometry(0.15, 32, 12, 0, Math.PI * 2, 0, 0.55), std('#3a2410', { roughness: 0.95 }), [0, -0.12, 0]));
    /* semillas en espiral de Fibonacci (filotaxis), instanciadas */
    const N = 460, sem = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), std('#ffffff', { roughness: 0.85 }), N), mtx = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < N; i++) { const r = 0.125 * Math.sqrt(i / N), a = i * 2.39996; mtx.position.set(Math.cos(a) * r, 0.022 - r * r * 0.9, Math.sin(a) * r); mtx.rotation.set(0, -a, 0); mtx.scale.set(0.0058, 0.0035, 0.0042); mtx.updateMatrix(); sem.setMatrixAt(i, mtx.matrix);
      col.set(i < 50 ? '#6f6a1e' : i < 120 ? '#4b3612' : '#2a170a').offsetHSL(0, 0, az(-0.03, 0.03)); if (i > N - 40) col.set('#c28a12'); sem.setColorAt(i, col); }
    cab.add(sem);
    const tr = texPetalo({ c1: '#e8890a', c2: '#ffc515', venas: 0.25 });
    pet = [...petalos(cab, { n: 22, L: [0.13, 0.13], W: [0.032, 0.032], abre: [1.5, 1.5], cierra: 0.2, copa: [0.35, 0.35], doblez: -0.02, forma: 'punta', mat: matP(tr), r: 0.115, y: 0.008 }),
      ...petalos(cab, { n: 22, L: [0.12, 0.12], W: [0.03, 0.03], abre: [1.42, 1.42], cierra: 0.2, copa: [0.35, 0.35], forma: 'punta', mat: matP(tr), r: 0.112, giro: 0.14, y: 0.004 })];
    petalos(cab, { n: 20, L: [0.06, 0.06], W: [0.02, 0.02], abre: [1.75, 1.75], cierra: 1.75, copa: [0.3, 0.3], forma: 'punta', mat: matP(texPetalo({ c1: '#2f5a22', c2: '#55893c' })), r: 0.1, y: -0.01 });
    const mh = matHoja({ c1: '#2c5a22', c2: '#5d9a43', forma: 'corazon', dientes: 0.05 });
    hojaEn(g, mh, { L: 0.24, W: 0.12, pos: [0.015, -0.25, 0], rot: [0.3, 0, -1.1] }); hojaEn(g, mh, { L: 0.22, W: 0.11, pos: [0, -0.36, 0], rot: [-0.2, 0, 1.15] });
  } else if (op.k === 'tulipan') {
    g.add(tallo([[0, -0.5, 0], [0.01, -0.2, 0.01], [0, 0.02, 0]], 0.012, 0.01, '#5e8a4a'));
    const cab = new THREE.Group(); cab.position.y = 0.02; cab.rotation.x = 0.15; g.add(cab);
    const tx = texPetalo({ c1: '#b8124a', c2: '#ff86b0', borde: '#ffd0e0', venas: 0.12 }), mp = matP(tx, { clearcoat: 0.4, sheen: 0.2 });
    pet = [...petalos(cab, { n: 3, L: [0.26, 0.26], W: [0.1, 0.1], abre: [0.3, 0.3], cierra: 0.1, copa: [0.75, 0.75], doblez: 0.015, mat: mp, r: 0.012 }),
      ...petalos(cab, { n: 3, L: [0.25, 0.25], W: [0.1, 0.1], abre: [0.2, 0.2], cierra: 0.06, copa: [0.8, 0.8], mat: mp, r: 0.006, giro: Math.PI / 3 })];
    const mh = matHoja({ c1: '#4a7a52', c2: '#86b08a', forma: 'lanceolada', nervio: '#a8c8a8' });
    hojaEn(g, mh, { L: 0.42, W: 0.07, pos: [0.005, -0.5, 0.01], rot: [0.12, 0.6, -0.35], copa: 0.6, doblez: 0.12 }); hojaEn(g, mh, { L: 0.36, W: 0.06, pos: [-0.005, -0.5, 0], rot: [-0.1, -0.8, 0.4], copa: 0.6, doblez: 0.1 });
  } else if (op.k === 'copihue') {
    g.add(malla(tuboAhusado([[-0.38, 0.42, -0.02], [-0.15, 0.5, 0.04], [0.06, 0.46, 0.02], [0.12, 0.36, 0], [0.1, 0.3, 0]], 0.009, 0.006, 30, 7), std('#4d5a2a', { roughness: 0.7 })));
    const mh = matHoja({ c1: '#1f4a1c', c2: '#3f7a32', forma: 'ovalada', brillo: 0.8 });
    [[-0.3, 0.45, 0.6], [-0.12, 0.5, -0.5], [0.04, 0.47, 0.9]].forEach(([x, y, r]) => hojaEn(g, mh, { L: 0.16, W: 0.07, pos: [x, y, 0.02], rot: [0.4, 0, r + Math.PI / 2] }));
    const cab = new THREE.Group(); cab.position.set(0.1, 0.3, 0); cab.rotation.set(Math.PI - 0.15, 0, 0.12); g.add(cab);
    const tx = texPetalo({ c1: '#7a0a18', c2: '#c8102e', venas: 0.1, manchas: 70, cMancha: '#ffc2cc' }), mp = matP(tx, { clearcoat: 0.9, clearcoatRoughness: 0.2, sheen: 0.1, roughness: 0.35 });
    pet = [...petalos(cab, { n: 3, L: [0.32, 0.32], W: [0.075, 0.075], abre: [0.3, 0.3], cierra: 0.1, copa: [0.55, 0.55], doblez: 0.05, forma: 'punta', mat: mp, r: 0.018 }),
      ...petalos(cab, { n: 3, L: [0.31, 0.31], W: [0.08, 0.08], abre: [0.22, 0.22], cierra: 0.08, copa: [0.6, 0.6], doblez: 0.04, forma: 'punta', mat: mp, r: 0.01, giro: Math.PI / 3 })];
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cab.add(malla(tuboAhusado([[0, 0, 0], [Math.cos(a) * 0.01, 0.2, Math.sin(a) * 0.01], [Math.cos(a) * 0.02, 0.33, Math.sin(a) * 0.02]], 0.0025, 0.002, 8, 5), std('#fff2e0'))); }
  } else if (op.k === 'alstroemeria') {
    const ext = texPetalo({ c1: '#f5701e', c2: '#e83a64', borde: '#d02858', venas: 0.15 }), inn = texPetalo({ c1: '#ffe14a', c2: '#ffb347', venas: 0.1, rayas: 7, cMancha: '#5a1a10', manchas: 30 });
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * Math.PI * 2 + 0.4, fin = [Math.cos(a) * 0.16, 0.18 + (k % 2) * 0.06, Math.sin(a) * 0.08];
      g.add(tallo([[0, -0.5, 0], [0, -0.1, 0], [fin[0] * 0.5, 0.06, fin[2] * 0.5], fin], 0.008, 0.005, '#4f7a3a'));
      const cab = new THREE.Group(); cab.position.set(...fin); cab.rotation.set(0.6 + Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.4); g.add(cab);
      pet.push(...petalos(cab, { n: 3, L: [0.17, 0.17], W: [0.075, 0.075], abre: [0.8, 0.8], cierra: 0.1, copa: [0.45, 0.45], doblez: 0.05, mat: matP(ext), r: 0.008 }),
        ...petalos(cab, { n: 3, L: [0.15, 0.15], W: [0.045, 0.045], abre: [0.6, 0.6], cierra: 0.08, copa: [0.4, 0.4], doblez: 0.04, forma: 'punta', mat: matP(inn), r: 0.004, giro: Math.PI / 3 }));
      for (let i = 0; i < 6; i++) { const b = i / 6 * Math.PI * 2; cab.add(malla(tuboAhusado([[0, 0, 0], [Math.cos(b) * 0.015, 0.09, Math.sin(b) * 0.015 + 0.01], [Math.cos(b) * 0.03, 0.15, Math.sin(b) * 0.03 + 0.03]], 0.0018, 0.0014, 8, 4), std('#ffd0d8')));
        cab.add(malla(new THREE.SphereGeometry(0.006, 8, 6), std('#6b2a1a'), [Math.cos(b) * 0.03, 0.155, Math.sin(b) * 0.03 + 0.03], null, [1, 1.6, 1])); }
    }
    const mh = matHoja({ c1: '#2f5f2a', c2: '#62994a', forma: 'lanceolada' });
    [[-0.2, 0.9], [-0.3, -0.9], [-0.05, 0.5]].forEach(([y, r]) => hojaEn(g, mh, { L: 0.14, W: 0.03, pos: [0, y, 0], rot: [0.3, 0, r] }));
  } else if (op.k === 'lavanda') {
    const botones = [], mb = std('#7a55c8', { roughness: 0.6 }), mc = std('#5a4a7a', { roughness: 0.8 });
    [[-0.09, 0.05], [0.07, 0.2], [0, -0.25]].forEach(([x, rz], s) => {
      g.add(tallo([[0, -0.5, 0], [x * 0.4, -0.05, 0], [x, 0.18, 0], [x * 1.1, 0.48, 0]], 0.007, 0.005, '#7f9a76'));
      for (let w = 0; w < 11; w++) { const v = w / 11, y = 0.22 + v * 0.27, cx = x * (1 + v * 0.1);
        for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + w * 0.5, rr = 0.016 * (1 - v * 0.4);
          const b = malla(new THREE.SphereGeometry(0.011, 8, 6), i % 2 ? mb : mc, [cx + Math.cos(a) * rr, y, Math.sin(a) * rr], [Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6], [1, 1.9, 1]); g.add(b); botones.push({ b, v }); } }
    });
    const mh = matHoja({ c1: '#6f8a6f', c2: '#a3b89a', forma: 'angosta', nervio: '#c8d8c0' });
    for (let i = 0; i < 8; i++) hojaEn(g, mh, { L: 0.16, W: 0.018, pos: [az(-0.03, 0.03), -0.5, az(-0.02, 0.02)], rot: [az(-0.4, 0.4), az(0, 3), az(-0.7, 0.7)], copa: 0.6 });
    return { g, luz: '#b9a0ff', anim(t, dt, p) { botones.forEach(({ b, v }) => { const k = Math.max(0.001, easeBack(tramo(p, 0.1 + v * 0.6, 0.35 + v * 0.6))); b.scale.set(k, k * 1.9, k); }); g.rotation.z = Math.sin(t * 0.8) * 0.03; } };
  } else { /* nomeolvides: racimos que se enroscan, flores celestes con ojo amarillo y anillo blanco, botones rosados */
    const tx = texPetalo({ c1: '#3a78e8', c2: '#4f8ef5', venas: 0.08, centro: ['#ffd23a', '#ffffff'] }), mp = matP(tx, { sheen: 0.4 });
    for (let s = 0; s < 3; s++) {
      const a = s * 2.1 + 0.3, pts = [[0, -0.5, 0], [Math.cos(a) * 0.05, -0.1, Math.sin(a) * 0.03]]; for (let i = 0; i < 6; i++) { const v = i / 5; pts.push([Math.cos(a) * (0.08 + v * 0.08) + Math.sin(v * 3) * 0.03, 0.02 + v * 0.3, Math.sin(a) * 0.05]); }
      g.add(tallo(pts, 0.006, 0.003, '#5d8a4a'));
      const cur = new THREE.CatmullRomCurve3(pts.map(p => V(...p)));
      for (let i = 0; i < 6; i++) { const P = cur.getPointAt(0.55 + i * 0.075);
        if (i > 3) { g.add(malla(new THREE.SphereGeometry(0.012, 10, 8), std('#f29ab8', { roughness: 0.5 }), [P.x, P.y, P.z + 0.01])); continue; }
        const cab = new THREE.Group(); cab.position.copy(P); cab.position.z += 0.02; cab.rotation.x = 1.25 + az(-0.2, 0.2); cab.rotation.z = az(-0.3, 0.3); g.add(cab);
        pet.push(...petalos(cab, { n: 5, L: [0.04, 0.04], W: [0.032, 0.032], abre: [1.45, 1.45], cierra: 0.3, copa: [0.15, 0.15], mat: mp, r: 0.002 }));
        cab.add(malla(new THREE.SphereGeometry(0.005, 8, 6), std('#ffcf33'), [0, 0.006, 0])); }
    }
    const mh = matHoja({ c1: '#3a6a30', c2: '#6b9a52', forma: 'lanceolada' });
    [[-0.3, 1.0], [-0.38, -1.0], [-0.2, 0.6]].forEach(([y, r]) => hojaEn(g, mh, { L: 0.15, W: 0.04, pos: [0, y, 0], rot: [0.3, 0, r] }));
  }
  return { g, luz: '#ffd9e0', anim(t, dt, p) {
    pet.forEach(x => { const k = easeOut(tramo(p, 0.12 + x.f * 0.35, 0.6 + x.f * 0.35)); x.m.rotation.x = x.cerrada + (x.abierta - x.cerrada) * k + Math.sin(t * 1.1 + x.f * 4) * 0.012; });
    g.rotation.z = Math.sin(t * 0.7) * 0.025;
  } };
}

/* ---------- PIEDRA ---------- */
/* tallas con facetas de verdad: anillos de vértices desfasados unidos en triángulos (caras planas). Afuera, material que deja pasar
   la luz (transmisión) y la separa en colores (dispersión); adentro, una copia espejada por la cara de atrás que da los destellos */
function talla(anillos) {
  /* anillos: [radio, y, lados, desfase]; radio 0 = punta. Une cada par de anillos aunque tengan distinta cantidad de lados */
  const P = [], tri = (a, b, c) => P.push(...a, ...b, ...c);
  const ver = ([r, y, n, o]) => r === 0 ? [[0, y, 0]] : Array.from({ length: n }, (_, i) => { const a = (i + (o || 0)) / n * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const ang = ([r, y, n, o]) => r === 0 ? [0] : Array.from({ length: n }, (_, i) => ((i + (o || 0)) / n) * Math.PI * 2);
  /* mesa (cara de arriba) */
  const top = anillos[0], vt = ver(top); for (let i = 0; i < vt.length; i++) tri([0, top[1], 0], vt[(i + 1) % vt.length], vt[i]);
  for (let k = 0; k < anillos.length - 1; k++) {
    const A = ver(anillos[k]), B = ver(anillos[k + 1]);
    if (B.length === 1) { for (let i = 0; i < A.length; i++) tri(A[i], A[(i + 1) % A.length], B[0]); continue; }
    const aA = ang(anillos[k]), aB = ang(anillos[k + 1]);
    let i = 0, j = 0; const nA = A.length, nB = B.length;
    while (i < nA || j < nB) {
      const sigA = i < nA ? aA[i] + (aA[(i + 1) % nA] - aA[i] + Math.PI * 2) % (Math.PI * 2) : 1e9, sigB = j < nB ? aB[j] + (aB[(j + 1) % nB] - aB[j] + Math.PI * 2) % (Math.PI * 2) : 1e9;
      if (sigA <= sigB) { tri(A[i % nA], A[(i + 1) % nA], B[j % nB]); i++; } else { tri(A[i % nA], B[(j + 1) % nB], B[j % nB]); j++; }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
const TALLAS = {
  brillante: [[0.27, 0.16, 8, 0], [0.4, 0.1, 8, 0.5], [0.5, 0.02, 16, 0], [0.5, -0.02, 16, 0], [0.32, -0.2, 8, 0.5], [0, -0.43]],
  oval: [[0.28, 0.15, 8, 0], [0.41, 0.09, 8, 0.5], [0.5, 0.02, 16, 0], [0.5, -0.02, 16, 0], [0.3, -0.19, 8, 0.5], [0, -0.38]],
  esmeralda: [[0.32, 0.16, 8, 0.5], [0.42, 0.1, 8, 0.5], [0.5, 0.025, 8, 0.5], [0.5, -0.025, 8, 0.5], [0.4, -0.12, 8, 0.5], [0.26, -0.22, 8, 0.5], [0.1, -0.3, 8, 0.5], [0, -0.32]],
};
export function piedra(op) {
  sembrar(31 + op.k.length);
  const C = hex(op.c), g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
  if (op.f === 'perla') {
    const nacar = lienzo(256, 128, (x, w, h) => { x.fillStyle = '#f4efe6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { x.fillStyle = `hsla(${az(0, 360)},60%,85%,.18)`; x.beginPath(); x.ellipse(azar() * w, azar() * h, az(10, 40), az(4, 12), azar() * 3, 0, 7); x.fill(); } });
    cuerpo.add(malla(new THREE.SphereGeometry(0.34, 64, 48), fis({ map: nacar, roughness: 0.1, iridescence: 0.8, iridescenceIOR: 1.6, iridescenceThicknessRange: [250, 600], sheen: 1, sheenColor: hex('#ffe6f0'), clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4 }), null, null, [1, 0.97, 1]));
  } else if (op.f === 'cabujon') {
    let mat;
    if (op.k === 'lapislazuli') { const t = lienzo(512, 256, (x, w, h) => { x.fillStyle = '#1a338c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${az(10, 50)},${az(30, 80)},${az(120, 210)},.5)`; x.beginPath(); x.arc(azar() * w, azar() * h, az(4, 18), 0, 7); x.fill(); } for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(230,235,245,.25)'; x.beginPath(); x.ellipse(azar() * w, azar() * h, az(6, 30), az(2, 6), azar() * 3, 0, 7); x.fill(); } for (let i = 0; i < 220; i++) { x.fillStyle = '#f3d374'; x.fillRect(azar() * w, azar() * h, az(1, 3), az(1, 2)); } });
      mat = fis({ map: t, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, metalness: 0.05 }); }
    else if (op.k === 'turquesa') { const t = lienzo(512, 256, (x, w, h) => { x.fillStyle = '#3cbdb0'; x.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${az(30, 90)},${az(160, 215)},${az(150, 205)},.45)`; x.beginPath(); x.arc(azar() * w, azar() * h, az(6, 20), 0, 7); x.fill(); }
        x.strokeStyle = 'rgba(70,50,30,.8)'; for (let i = 0; i < 60; i++) { x.lineWidth = az(0.8, 2.2); x.beginPath(); let px = azar() * w, py = azar() * h; x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += az(-30, 30); py += az(-20, 20); x.lineTo(px, py); } x.stroke(); } });
      mat = fis({ map: t, roughness: 0.38, clearcoat: 0.6 }); }
    else { const t = lienzo(512, 256, (x, w, h) => { x.fillStyle = '#eef3f6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 220; i++) { x.fillStyle = `hsla(${az(0, 360)},95%,65%,.45)`; x.beginPath(); x.ellipse(azar() * w, azar() * h, az(4, 16), az(2, 8), azar() * 3, 0, 7); x.fill(); } });
      mat = fis({ map: t, roughness: 0.06, clearcoat: 1, transmission: 0.25, thickness: 0.4, iridescence: 1, iridescenceIOR: 2, iridescenceThicknessRange: [150, 900], sheen: 1, sheenColor: hex('#9ff0ff') }); }
    const cab = malla(new THREE.SphereGeometry(0.4, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), mat, [0, -0.06, 0], null, [1.15, 0.5, 0.85]);
    const metal = oroPulido(), bisel = malla(tuboAhusado(Array.from({ length: 41 }, (_, i) => { const a = i / 40 * Math.PI * 2; return [Math.cos(a) * 0.46, -0.07, Math.sin(a) * 0.35]; }), 0.03, 0.03, 80, 10), metal);
    const base = malla(new THREE.CylinderGeometry(0.47, 0.44, 0.05, 64), metal, [0, -0.1, 0], null, [1, 1, 0.76]);
    cuerpo.add(cab, bisel, base); cuerpo.rotation.x = 0.95;
  } else {
    const geo = talla(TALLAS[op.f] || TALLAS.brillante), esc = op.f === 'oval' ? [1.28, 1, 0.92] : op.f === 'esmeralda' ? [1.35, 1, 0.95] : [1, 1, 1];
    const diamante = op.k === 'diamante';
    const fuera = malla(geo, fis({ color: C, transmission: 1, thickness: 0.8, roughness: 0, ior: diamante ? 2.42 : 1.76, dispersion: diamante ? 8 : 3.5,
      attenuationColor: C, attenuationDistance: diamante ? 8 : (['cuarzorosa', 'topacio', 'aguamarina', 'peridoto'].includes(op.k) ? 1.3 : 0.7), specularIntensity: 0.8, specularColor: hex('#ffffff'), flatShading: true, envMapIntensity: 1.6 }), null, null, esc);
    const dentro = malla(geo, std(diamante ? '#ffffff' : C, { metalness: 1, roughness: 0.12, side: THREE.BackSide, flatShading: true, envMapIntensity: diamante ? 1.6 : 1.1 }), null, null, esc.map(v => v * 0.985));
    cuerpo.add(dentro, fuera); cuerpo.rotation.set(1.35, 0, 0.35);
  }
  /* destellos en estrella (glints) que aparecen y se apagan sobre las facetas */
  const estrella = lienzo(64, 64, (x, w) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(31, 0, 2, 64); x.fillRect(0, 31, 64, 2); });
  const brillos = op.f === 'perla' || op.f === 'cabujon' ? [] : [0, 1, 2, 3].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: estrella, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); g.add(sp); return sp; });
  return { g, luz: op.c, anim(t, dt, p) {
    cuerpo.rotation.y = t * 0.5; g.position.y = Math.sin(t * 1.1) * 0.02;
    brillos.forEach((h, i) => { const f = (t * 0.5 + i / 4) % 1, n = Math.floor(t * 0.5 + i / 4) * 7 + i * 3; h.material.opacity = Math.pow(Math.sin(f * Math.PI), 6) * p; h.position.set(Math.sin(n) * 0.32, 0.1 + Math.cos(n * 1.3) * 0.12, 0.3); h.scale.setScalar(0.06 + Math.sin(f * Math.PI) * 0.12); h.material.rotation = t; });
  } };
}

/* ---------- ÁRBOL ---------- */
/* ramas que se dividen solas (ramificación recursiva) con corteza; hojas como muchas láminas con textura en un solo InstancedMesh */
function ramificar(cfg) {
  const geos = [], puntas = [];
  const rama = (ini, dir, largo, radio, nivel) => {
    const fin = ini.clone().addScaledVector(dir, largo), medio = ini.clone().lerp(fin, 0.5).add(V(az(-1, 1), az(-0.3, 0.6), az(-1, 1)).multiplyScalar(largo * cfg.torcido));
    geos.push(tuboAhusado([ini, medio, fin], radio, radio * cfg.afina, 6, nivel === 0 ? 10 : 6));
    if (nivel >= cfg.niveles) { puntas.push({ p: fin, d: dir.clone(), r: largo }); return; }
    const n = cfg.hijos[nivel] || 2;
    for (let i = 0; i < n; i++) {
      const t = nivel === 0 ? cfg.desde + (1 - cfg.desde) * (i + az(0.2, 0.8)) / n : az(0.55, 1);
      const p = ini.clone().lerp(fin, t);
      const eje = V(0, 1, 0), lado = V(Math.cos(i / n * Math.PI * 2 + az(0, 1) + nivel), 0, Math.sin(i / n * Math.PI * 2 + az(0, 1) + nivel));
      const nd = dir.clone().multiplyScalar(1 - cfg.abre).addScaledVector(lado, cfg.abre).addScaledVector(eje, cfg.sube).normalize();
      rama(p, nd, largo * cfg.acorta * az(0.85, 1.1), radio * cfg.afina * 0.9, nivel + 1);
    }
    if (nivel > 0 || cfg.sigue) rama(fin, dir.clone().add(V(az(-0.25, 0.25), 0.1, az(-0.25, 0.25))).normalize(), largo * cfg.acorta * 0.9, radio * cfg.afina, nivel + 1);
  };
  rama(V(0, -0.5, 0), V(0, 1, 0), cfg.tronco, cfg.radio, 0);
  return { geo: mergeGeometries(geos), puntas };
}
function follaje(puntas, { tex, tam = 0.06, porPunta = 14, radio = 0.07, colores = ['#3f7a32'], ancho = 0.5 }) {
  const N = puntas.length * porPunta, geo = new THREE.PlaneGeometry(ancho, 1).translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(geo, fis({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55, sheen: 0.3, sheenColor: hex('#e8ffd0') }), N);
  const o = new THREE.Object3D(), c = new THREE.Color(); let k = 0;
  puntas.forEach(({ p }) => { for (let i = 0; i < porPunta; i++) {
    o.position.set(p.x + az(-radio, radio), p.y + az(-radio * 0.6, radio), p.z + az(-radio, radio)); o.rotation.set(az(-1.4, 1.4), az(0, 6.3), az(-1.4, 1.4)); o.scale.setScalar(tam * az(0.75, 1.2)); o.updateMatrix(); m.setMatrixAt(k, o.matrix);
    c.set(colores[k % colores.length]).offsetHSL(az(-0.02, 0.02), az(-0.05, 0.05), az(-0.06, 0.05)); m.setColorAt(k, c); k++; } });
  m.castShadow = true; return m;
}
export function arbol(op) {
  sembrar(51 + op.k.length * 3);
  const g = new THREE.Group(), tronco = new THREE.Group(), copa = new THREE.Group(); g.add(tronco, copa);
  /* base de tierra con pasto */
  const suelo = lienzo(256, 256, (x, w, h) => { x.fillStyle = '#6a8a3a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { x.strokeStyle = `rgba(${az(60, 140)},${az(120, 180)},${az(40, 80)},.7)`; const px = azar() * w, py = azar() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + az(-2, 2), py - az(3, 8)); x.stroke(); } });
  g.add(malla(new THREE.CylinderGeometry(0.3, 0.33, 0.05, 48), std('#ffffff', { map: suelo, roughness: 1 }), [0, -0.525, 0]));
  let flores = null, hojas = null;
  if (op.k === 'araucaria') {
    tronco.add(malla(tuboAhusado([[0, -0.5, 0], [0.005, 0, 0], [0, 0.42, 0]], 0.05, 0.02, 12, 12), std('#ffffff', { map: texCorteza({ c1: '#5c5048', c2: '#8a7a6c', placas: true }), roughness: 0.95 })));
    /* verticilos de 5–6 ramas que salen horizontales y suben en la punta; cubiertas de hojas punzantes (instanciadas) */
    const puntas = [], geos = [];
    [[0.12, 0.3, 6], [0.2, 0.28, 6], [0.27, 0.24, 5], [0.33, 0.19, 5], [0.38, 0.13, 5]].forEach(([y, L, n], j) => { for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + j * 0.55, d = V(Math.cos(a), 0, Math.sin(a));
      const pts = [V(0, y, 0), d.clone().multiplyScalar(L * 0.5).add(V(0, y - 0.01, 0)), d.clone().multiplyScalar(L).add(V(0, y + 0.06, 0))]; geos.push(tuboAhusado(pts, 0.012, 0.007, 8, 6));
      const cur = new THREE.CatmullRomCurve3(pts); for (let k = 0; k < 40; k++) puntas.push(cur.getPointAt(0.12 + k / 40 * 0.88));
    } });
    tronco.add(malla(mergeGeometries(geos), std('#3c5a2c', { roughness: 0.8 })));
    const N = puntas.length * 6, aguja = new THREE.ConeGeometry(0.008, 0.035, 4).translate(0, 0.0175, 0);
    hojas = new THREE.InstancedMesh(aguja, std('#2f5a28', { roughness: 0.6 }), N); const o = new THREE.Object3D(), c = new THREE.Color(); let k = 0;
    puntas.forEach(p => { for (let i = 0; i < 6; i++) { o.position.copy(p); o.rotation.set(az(0, 6.3), az(0, 6.3), az(0, 6.3)); o.scale.setScalar(az(0.8, 1.2)); o.updateMatrix(); hojas.setMatrixAt(k, o.matrix); c.set('#2f5a28').offsetHSL(0, 0, az(-0.04, 0.06)); hojas.setColorAt(k++, c); } });
    copa.add(hojas);
  } else if (op.k === 'palma') {
    const anillos = lienzo(64, 256, (x, w, h) => { x.fillStyle = '#9a9286'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 9) { x.fillStyle = 'rgba(60,50,40,.35)'; x.fillRect(0, y, w, 2); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, y + 3, w, 2); } });
    anillos.wrapS = anillos.wrapT = THREE.RepeatWrapping;
    tronco.add(malla(tuboAhusado([[0, -0.5, 0], [0.01, -0.1, 0], [0, 0.28, 0]], 0.1, 0.07, 16, 16, t => 0.085 + Math.sin(t * Math.PI) * 0.018 - t * 0.02), std('#ffffff', { map: anillos, bumpMap: anillos, bumpScale: 2, roughness: 0.9 })));
    const fol = []; const tf = texHoja({ c1: '#3a6a2a', c2: '#7aa84a', forma: 'angosta' });
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + az(-0.1, 0.1), sube = i % 2 ? 0.25 : 0.05, L = az(0.42, 0.5), d = V(Math.cos(a), 0, Math.sin(a));
      const pts = [V(0, 0.28, 0), d.clone().multiplyScalar(L * 0.4).add(V(0, 0.28 + sube + 0.06, 0)), d.clone().multiplyScalar(L).add(V(0, 0.28 + sube - 0.2, 0))];
      copa.add(malla(tuboAhusado(pts, 0.008, 0.003, 16, 5), std('#8a9a5a')));
      const cur = new THREE.CatmullRomCurve3(pts); for (let k = 2; k < 34; k++) { const t = k / 34, P = cur.getPointAt(t), T = cur.getTangentAt(t); [-1, 1].forEach(s => fol.push({ P, T, s, t })); }
    }
    hojas = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 1).translate(0, 0.5, 0), fis({ map: tf, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5 }), fol.length);
    const o = new THREE.Object3D(), lado = V(); fol.forEach(({ P, T, s, t }, k) => { lado.crossVectors(T, V(0, 1, 0)).normalize().multiplyScalar(s); o.position.copy(P); const dir = lado.clone().multiplyScalar(0.8).add(V(0, -0.5 - t * 0.3, 0)).add(T.clone().multiplyScalar(0.4)).normalize(); o.quaternion.setFromUnitVectors(V(0, 1, 0), dir); o.scale.setScalar(0.12 * Math.sin(Math.PI * (0.15 + t * 0.85))); o.updateMatrix(); hojas.setMatrixAt(k, o.matrix); });
    copa.add(hojas);
  } else {
    const T = {
      roble: { tronco: 0.38, radio: 0.055, niveles: 3, hijos: [4, 3, 2], desde: 0.55, abre: 0.62, sube: 0.25, acorta: 0.62, afina: 0.62, torcido: 0.35, sigue: false, corteza: { c1: '#4a3a2c', c2: '#6e5a48' }, hoja: { c1: '#2d5520', c2: '#5d8a3c', forma: 'roble' }, colores: ['#3e6b2a', '#4c7a30', '#35602a'], porPunta: 26, tam: 0.07, radioF: 0.08 },
      canelo: { tronco: 0.45, radio: 0.04, niveles: 3, hijos: [4, 2, 2], desde: 0.45, abre: 0.35, sube: 0.6, acorta: 0.58, afina: 0.62, torcido: 0.18, sigue: true, corteza: { c1: '#6b6658', c2: '#8f8a7a' }, hoja: { c1: '#4c7a3a', c2: '#9cc27a', forma: 'lanceolada' }, colores: ['#6a9a4a', '#7fae58', '#5a8a40'], porPunta: 20, tam: 0.085, radioF: 0.06, flores: '#fffaf0' },
      arrayan: { tronco: 0.3, radio: 0.035, niveles: 3, hijos: [3, 3, 2], desde: 0.6, abre: 0.55, sube: 0.35, acorta: 0.6, afina: 0.6, torcido: 0.45, sigue: true, corteza: { c1: '#c4652a', c2: '#e08a4a', manchas: '#f2e8d8' }, hoja: { c1: '#173a16', c2: '#2f5e28', forma: 'ovalada' }, colores: ['#24481f', '#2f5a28'], porPunta: 26, tam: 0.045, radioF: 0.06, flores: '#ffffff', troncos: 3 },
    }[op.k] || {};
    const corteza = std('#ffffff', { map: texCorteza(T.corteza), bumpMap: texCorteza(T.corteza), bumpScale: 1.5, roughness: 0.9 });
    const puntas = [];
    for (let k = 0; k < (T.troncos || 1); k++) {
      const r = ramificar({ ...T, tronco: T.tronco * (k ? 0.85 : 1) }); const m = malla(r.geo, corteza); if (k) { m.rotation.y = k * 2.1; m.rotation.z = (k % 2 ? 1 : -1) * 0.12; m.position.x = (k % 2 ? 1 : -1) * 0.03; } tronco.add(m);
      m.updateMatrix(); r.puntas.forEach(p => puntas.push({ p: p.p.clone().applyMatrix4(m.matrix) }));
    }
    hojas = follaje(puntas, { tex: texHoja(T.hoja), tam: T.tam, porPunta: T.porPunta, radio: T.radioF, colores: T.colores, ancho: T.hoja.forma === 'lanceolada' ? 0.35 : 0.55 }); copa.add(hojas);
    if (T.flores) { const N = 70; flores = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), std(T.flores, { emissive: '#fff3dc', emissiveIntensity: 0.25 }), N); const o = new THREE.Object3D();
      for (let i = 0; i < N; i++) { const p = puntas[i % puntas.length].p; o.position.set(p.x + az(-0.06, 0.06), p.y + az(0, 0.06), p.z + az(-0.06, 0.06)); o.scale.setScalar(0.009); o.updateMatrix(); flores.setMatrixAt(i, o.matrix); } copa.add(flores); }
  }
  return { g, luz: '#e6ffcc', anim(t, dt, p) {
    /* crecimiento: el tronco sube y después aparece la copa con rebote */
    const a = easeOut(tramo(p, 0.05, 0.45)), b = easeBack(tramo(p, 0.35, 0.85));
    tronco.scale.set(1, Math.max(0.001, a), 1); tronco.position.y = (a - 1) * 0.5; copa.scale.setScalar(Math.max(0.001, b)); copa.position.y = (a - 1) * 0.5;
    g.rotation.y = Math.sin(t * 0.25) * 0.2; copa.rotation.z = Math.sin(t * 0.9) * 0.012;
  } };
}

/* ---------- ANIMAL ---------- */
/* cuerpo continuo: esferas que se funden entre sí (metaballs, con MarchingCubes); color por zonas pintado en los vértices;
   pelaje por capas (shell texturing): copias del cuerpo infladas hacia afuera que solo dejan ver "hebras" */
function metaball(bolas, res = 60) {
  let min = V(1e9, 1e9, 1e9), max = V(-1e9, -1e9, -1e9);
  bolas.forEach(([x, y, z, r]) => { min.min(V(x - r, y - r, z - r)); max.max(V(x + r, y + r, z + r)); });
  const c = min.clone().add(max).multiplyScalar(0.5), lado = Math.max(max.x - min.x, max.y - min.y, max.z - min.z) * 1.25, k = 0.82 / lado;
  const mc = new MarchingCubes(res, new THREE.MeshBasicMaterial(), false, false, 90000); mc.isolation = 80; mc.reset();
  const sub = 30; bolas.forEach(([x, y, z, r]) => mc.addBall(0.5 + (x - c.x) * k, 0.5 + (y - c.y) * k, 0.5 + (z - c.z) * k, (r * k) * (r * k) * (80 + sub), sub));
  mc.update();
  const n = mc.count, pa = mc.geometry.attributes.position.array, na = mc.geometry.attributes.normal.array;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { pos[i * 3 + j] = (pa[i * 3 + j] + 1) / 2 / k - 0.5 / k + [c.x, c.y, c.z][j]; nor[i * 3 + j] = na[i * 3 + j]; } }
  for (let i = 0; i < n; i++) { const l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1; nor[i * 3] /= l; nor[i * 3 + 1] /= l; nor[i * 3 + 2] /= l; } /* MarchingCubes no las entrega con largo 1 */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); mc.geometry.dispose(); return g;
}
const linea = (a, b, r0, r1, n = 6) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, r0 + (r1 - r0) * t]; });
function pintar(geo, fn) { const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(fn(v)); c.offsetHSL(0, 0, Math.sin(v.x * 140 + v.y * 90) * Math.cos(v.z * 120) * 0.025); col.set([c.r, c.g, c.b], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
function pelaje(geo, { capas = 7, largo = 0.012, densidad = 420, rug = 0.85 }) {
  const g = new THREE.Group();
  for (let s = 0; s <= capas; s++) {
    const k = s / capas, m = std('#ffffff', { vertexColors: true, roughness: rug, transparent: s > 0, depthWrite: s === 0 });
    m.customProgramCacheKey = () => 'pelo' + (s > 0);
    m.onBeforeCompile = sh => {
      sh.uniforms.capa = { value: k }; sh.uniforms.largo = { value: largo }; sh.uniforms.dens = { value: densidad };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float capa; uniform float largo; varying vec3 vP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; transformed += normal * capa * largo + vec3(0.0, -1.0, 0.0) * capa * capa * largo * 0.35;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float capa; uniform float dens; varying vec3 vP;\nfloat hashP(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }')
        .replace('#include <color_fragment>', '#include <color_fragment>\nif (capa > 0.0) { float h = hashP(floor(vP * dens)); if (h < capa * 0.95 + 0.04) discard; }\ndiffuseColor.rgb *= mix(0.55, 1.08, capa);');
    };
    const x = new THREE.Mesh(geo, m); x.castShadow = s === 0; x.renderOrder = s; g.add(x);
  }
  return g;
}
const ojoReal = (g, pos, r, c = '#140c08') => { const o = malla(new THREE.SphereGeometry(r, 24, 18), fis({ color: c, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0 }), pos); g.add(o); return o; };
export function animal(op) {
  sembrar(71 + op.k.length);
  const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo); const ex = {};
  if (op.k === 'pudu' || op.k === 'huemul') {
    const hu = op.k === 'huemul', pata = hu ? 0.3 : 0.17, y0 = pata + (hu ? 0.1 : 0.09), largo = hu ? 0.24 : 0.17;
    const B = [
      [0, y0, largo * 0.55, hu ? 0.11 : 0.105], [0, y0 + 0.01, 0, hu ? 0.12 : 0.115], [0, y0 + 0.02, -largo * 0.6, hu ? 0.11 : 0.11], [0, y0 - 0.03, 0.02, hu ? 0.1 : 0.1],
      ...linea([0, y0 + 0.04, largo * 0.75], [0, y0 + (hu ? 0.24 : 0.12), largo * (hu ? 1.05 : 1.0)], hu ? 0.07 : 0.07, hu ? 0.05 : 0.055, 5), /* cuello */
      [0, y0 + (hu ? 0.28 : 0.16), largo + (hu ? 0.1 : 0.08), hu ? 0.065 : 0.055], ...linea([0, y0 + (hu ? 0.27 : 0.155), largo + (hu ? 0.13 : 0.1)], [0, y0 + (hu ? 0.24 : 0.13), largo + (hu ? 0.22 : 0.17)], hu ? 0.05 : 0.04, hu ? 0.032 : 0.02, 5), /* cabeza y hocico */
      [0, y0 + 0.03, -largo - 0.07, 0.03],
    ];
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => { const x = sx * 0.055, z = sz * largo * 0.75; B.push([x, y0 - 0.02, z, sz > 0 ? 0.055 : 0.07], ...linea([x, y0 - 0.06, z], [x, pata * 0.45, z + 0.01], sz > 0 ? 0.035 : 0.042, 0.022, 6), ...linea([x, pata * 0.45, z + 0.01], [x, 0.015, z], 0.02, 0.016, 6)); });
    const geo = metaball(B, 66);
    const yo = y0 + (hu ? 0.28 : 0.16), zc = largo + (hu ? 0.1 : 0.08);
    pintar(geo, v => {
      if (v.y < 0.03) return '#1e1510';
      if (v.y < pata * 0.5) return hu ? '#5a4836' : '#3e2a1c';
      if (hu && v.z > zc + 0.02 && v.y > yo - 0.06 && Math.abs(v.x) < 0.03 + (v.y - (yo - 0.06)) * 0.5) return '#2e241c';
      if (v.z > zc + (hu ? 0.08 : 0.06)) return hu ? '#3a2e24' : '#2e2016';
      if (v.y < y0 - 0.06 && Math.abs(v.x) < 0.05) return hu ? '#a8987a' : '#8a6448';
      return hu ? '#7d6a52' : '#6a4530';
    });
    cuerpo.add(pelaje(geo, { capas: 7, largo: hu ? 0.009 : 0.011, densidad: 520 }));
    ojoReal(cuerpo, [-(hu ? 0.04 : 0.035), yo + 0.01, zc + (hu ? 0.045 : 0.035)], hu ? 0.013 : 0.014); ojoReal(cuerpo, [hu ? 0.04 : 0.035, yo + 0.01, zc + (hu ? 0.045 : 0.035)], hu ? 0.013 : 0.014);
    cuerpo.add(malla(new THREE.SphereGeometry(0.014, 12, 10), fis({ color: '#0d0907', roughness: 0.2, clearcoat: 1 }), [0, yo - (hu ? 0.04 : 0.03), zc + (hu ? 0.145 : 0.095)], null, [1.3, 0.8, 0.8]));
    [-1, 1].forEach(s => {
      const o = malla(new THREE.SphereGeometry(hu ? 0.03 : 0.036, 16, 12), std(hu ? '#7d6a52' : '#5a3a28', { roughness: 0.8 }), [s * 0.06, yo + 0.05, zc - 0.03], [0, s * 0.4, s * 0.7], [0.6, 1.25, 0.25]); cuerpo.add(o);
      cuerpo.add(malla(new THREE.SphereGeometry(0.022, 12, 10), std('#d8b8a0', { roughness: 0.9 }), [s * 0.062, yo + 0.052, zc - 0.022], [0, s * 0.4, s * 0.7], [0.4, 1.1, 0.12]));
      const asta = std('#cdb894', { roughness: 0.75, bumpScale: 1 });
      if (hu) { cuerpo.add(malla(tuboAhusado([[s * 0.025, yo + 0.05, zc - 0.01], [s * 0.06, yo + 0.16, zc - 0.03], [s * 0.08, yo + 0.28, zc + 0.03]], 0.011, 0.005, 14, 7), asta)); cuerpo.add(malla(tuboAhusado([[s * 0.055, yo + 0.13, zc - 0.03], [s * 0.1, yo + 0.19, zc - 0.07], [s * 0.12, yo + 0.24, zc - 0.06]], 0.008, 0.004, 10, 6), asta)); }
      else cuerpo.add(malla(tuboAhusado([[s * 0.025, yo + 0.055, zc - 0.005], [s * 0.03, yo + 0.1, zc - 0.015]], 0.008, 0.003, 6, 6), asta));
    });
    cuerpo.rotation.y = -0.55; ex.cab = null;
  } else if (op.k === 'zorro') {
    const B = [[0, 0.3, 0.12, 0.09], [0, 0.3, 0, 0.095], [0, 0.3, -0.13, 0.09], ...linea([0, 0.33, 0.17], [0, 0.4, 0.24], 0.07, 0.055, 4),
      [0, 0.43, 0.27, 0.075], ...linea([0, 0.42, 0.3], [0, 0.39, 0.4], 0.045, 0.018, 6)];
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => { const x = sx * 0.045, z = sz * 0.12; B.push(...linea([x, 0.26, z], [x, 0.02, z + 0.01], 0.04, 0.02, 7)); });
    const geo = metaball(B, 66);
    pintar(geo, v => { if (v.y < 0.06) return '#2a1a12'; if (v.y < 0.16) return '#7a3a1a'; if (v.z > 0.33 && v.y < 0.39) return '#f2ece2'; if (v.z > 0.38) return '#1a1210'; if ((v.y < 0.26 && v.z > 0.05 && Math.abs(v.x) < 0.04) || (v.z > 0.22 && v.y < 0.38 && Math.abs(v.x) < 0.035)) return '#efe4d2'; if (v.y > 0.36 && v.z < 0.2) return '#8e7a6a'; return v.y > 0.34 && v.z < 0.2 ? '#9a6a48' : '#c46a32'; });
    cuerpo.add(pelaje(geo, { capas: 8, largo: 0.014, densidad: 460 }));
    ojoReal(cuerpo, [-0.035, 0.455, 0.33], 0.013, '#3a2208'); ojoReal(cuerpo, [0.035, 0.455, 0.33], 0.013, '#3a2208');
    cuerpo.add(malla(new THREE.SphereGeometry(0.012, 12, 10), fis({ color: '#0d0907', roughness: 0.2, clearcoat: 1 }), [0, 0.392, 0.415]));
    [-1, 1].forEach(s => { cuerpo.add(malla(new THREE.ConeGeometry(0.035, 0.09, 16), std('#b8602e', { roughness: 0.8 }), [s * 0.045, 0.52, 0.255], [-0.15, 0, -s * 0.28], [1, 1, 0.45])); cuerpo.add(malla(new THREE.ConeGeometry(0.025, 0.07, 12), std('#2a1a12'), [s * 0.045, 0.515, 0.265], [-0.15, 0, -s * 0.28], [1, 1, 0.3])); });
    /* cola tupida con punta negra */
    const colaB = linea([0, 0.3, -0.2], [0.02, 0.18, -0.42], 0.045, 0.06, 6).concat(linea([0.02, 0.18, -0.42], [0.03, 0.1, -0.52], 0.06, 0.035, 4));
    const cg = metaball(colaB, 44); pintar(cg, v => v.z < -0.48 ? '#1a1210' : '#b06a3a');
    ex.cola = new THREE.Group(); ex.cola.position.set(0, 0.3, -0.2); const cp = pelaje(cg, { capas: 9, largo: 0.022, densidad: 300 }); cp.position.set(0, -0.3, 0.2); ex.cola.add(cp); cuerpo.add(ex.cola);
    cuerpo.rotation.y = -0.7;
  } else if (op.k === 'pinguino') {
    const B = [...linea([0, 0.05, 0], [0, 0.38, 0.01], 0.13, 0.1, 6), [0, 0.15, 0.02, 0.15], [0, 0.48, 0.03, 0.085], ...linea([0, 0.47, 0.08], [0, 0.46, 0.16], 0.035, 0.012, 5)];
    const geo = metaball(B, 64);
    pintar(geo, v => {
      const d = Math.hypot(v.x, v.y - 0.49);
      if (v.z > 0.11 && v.y > 0.43) return v.z < 0.125 ? '#d98a8a' : '#2a2a2e';
      if (v.y > 0.4) return ((Math.abs(v.x) > 0.035 && d > 0.06 && d < 0.082 && v.y < 0.535) || (v.y < 0.425 && v.z > 0.05)) ? '#f4f2ec' : '#1c1c22';
      if (v.z > 0.02 && v.y > 0.3 && v.y < 0.34) return '#1c1c22';
      if (v.z > 0.035 && v.y < 0.4) return (Math.sin(v.x * 300) * Math.sin(v.y * 260) > 0.97) ? '#1c1c22' : '#f6f4ef';
      return '#22232a';
    });
    cuerpo.add(malla(geo, std('#ffffff', { vertexColors: true, roughness: 0.45, sheen: 0.2 })));
    ojoReal(cuerpo, [-0.04, 0.505, 0.09], 0.012, '#3a1a10'); ojoReal(cuerpo, [0.04, 0.505, 0.09], 0.012, '#3a1a10');
    ex.alas = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(s * 0.12, 0.33, 0); cuerpo.add(piv); piv.add(malla(new THREE.SphereGeometry(0.06, 20, 14), std('#1c1c22', { roughness: 0.5 }), [s * 0.025, -0.11, 0], [0, 0, s * 0.15], [0.25, 1.6, 0.7])); return { piv, s, aleta: true }; });
    [-0.05, 0.05].forEach(x => cuerpo.add(malla(new THREE.SphereGeometry(0.035, 16, 10), std('#2a2226', { roughness: 0.7 }), [x, -0.06, 0.06], null, [1, 0.3, 1.5])));
    ex.anda = true; cuerpo.rotation.y = -0.3;
  } else { /* aves: cóndor y picaflor, con plumas (láminas con textura de pluma) */
    const co = op.k === 'condor';
    const B = co ? [...linea([0, 0, -0.16], [0, 0.02, 0.12], 0.08, 0.075, 6), [0, 0.05, 0.16, 0.06], ...linea([0, 0.07, 0.19], [0, 0.11, 0.28], 0.035, 0.03, 4), [0, 0.11, 0.3, 0.04], ...linea([0, 0.1, 0.33], [0, 0.085, 0.37], 0.02, 0.01, 4)]
      : [...linea([0, 0, -0.08], [0, 0.03, 0.06], 0.05, 0.055, 5), [0, 0.07, 0.1, 0.048]];
    const geo = metaball(B, 56);
    pintar(geo, co ? (v => v.z > 0.27 ? (v.z > 0.34 ? '#e8dcc4' : '#9a5a4a') : (v.z > 0.14 && v.z < 0.22 && v.y > 0.0) ? '#f4f1ea' : '#18171c') : (v => v.y < 0.02 && v.z > 0.04 ? '#c0283c' : v.y < -0.02 ? '#d8d4c8' : '#2a8a5a'));
    cuerpo.add(co ? pelaje(geo, { capas: 5, largo: 0.01, densidad: 300 }) : malla(geo, fis({ vertexColors: true, roughness: 0.3, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [300, 700] })));
    if (co) { ojoReal(cuerpo, [-0.03, 0.125, 0.32], 0.01, '#5a1a10'); ojoReal(cuerpo, [0.03, 0.125, 0.32], 0.01, '#5a1a10'); }
    else { ojoReal(cuerpo, [-0.03, 0.085, 0.13], 0.011); ojoReal(cuerpo, [0.03, 0.085, 0.13], 0.011); cuerpo.add(malla(tuboAhusado([[0, 0.07, 0.14], [0, 0.065, 0.24], [0, 0.06, 0.32]], 0.004, 0.0015, 8, 6), std('#151515', { roughness: 0.3 }))); }
    const tp = co ? texPluma('#151418', '#262428') : texPluma('#3aa06a', '#2a7a52', '#1a4a3a'), tb = co ? texPluma('#f2efe8', '#d8d4cc') : null;
    const mPl = fis({ map: tp, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6, sheen: 0.3 }), mBl = tb && fis({ map: tb, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 });
    ex.alas = [-1, 1].map(s => { const piv = new THREE.Group(); piv.position.set(s * 0.06, 0.03, co ? 0.04 : 0.03); cuerpo.add(piv);
      const n = co ? 26 : 14, envergadura = co ? 0.62 : 0.2;
      for (let i = 0; i < n; i++) { const f = i / (n - 1), x = s * f * envergadura, L = co ? (f > 0.75 ? 0.26 : 0.2 + f * 0.05) : 0.1 + f * 0.04;
        const pl = malla(new THREE.PlaneGeometry(co ? 0.095 : 0.05, L).translate(0, -L / 2, 0), mPl, [x, 0, 0.02], [Math.PI / 2 - 0.05, 0, s * (f > 0.75 && co ? (f - 0.75) * 1.6 : 0) + (co ? 0 : s * 0.2)]); piv.add(pl);
        if (f < 0.85) piv.add(malla(new THREE.PlaneGeometry(co ? 0.08 : 0.04, co ? 0.13 : 0.06).translate(0, co ? -0.065 : -0.03, 0), mBl || mPl, [x, 0.004, 0.03], [Math.PI / 2, 0, 0])); }
      return { piv, s, rapido: !co }; });
    for (let i = 0; i < (co ? 7 : 5); i++) cuerpo.add(malla(new THREE.PlaneGeometry(co ? 0.06 : 0.03, co ? 0.16 : 0.09).translate(0, -(co ? 0.08 : 0.045), 0), mPl, [(i - (co ? 3 : 2)) * (co ? 0.022 : 0.012), 0, co ? -0.2 : -0.1], [Math.PI / 2 + 0.1, 0, (i - (co ? 3 : 2)) * 0.12]));
    cuerpo.rotation.set(co ? 0.75 : -0.5, co ? 0.15 : 0.6, 0);
  }
  return { g, luz: '#ffe2b8', anim(t, dt, p) {
    if (ex.alas) ex.alas.forEach(a => { a.piv.rotation.z = a.rapido ? a.s * Math.sin(t * 48) * 0.8 : a.aleta ? a.s * (0.12 + Math.sin(t * 3) * 0.1) : a.s * (Math.sin(t * 1.6) * 0.18 + 0.05); });
    if (ex.cola) ex.cola.rotation.y = Math.sin(t * 2) * 0.18;
    if (ex.anda) cuerpo.rotation.z = Math.sin(t * 3) * 0.05;
    g.position.y = (op.k === 'condor' || op.k === 'picaflor') ? Math.sin(t * (op.k === 'picaflor' ? 3 : 1.2)) * 0.03 : 0;
  } };
}

/* ---------- LAZO ---------- */
/* metal pulido (anillos, infinito); cuerda de tres cabos trenzados (nudo trébol) e hilo de dos hebras torcidas (hilo rojo) */
function cuerda(curva, { cabos = 3, r = 0.03, vueltas = 40, seg = 600, rCabo }) {
  const fr = curva.computeFrenetFrames(seg, curva.closed !== false), geos = [];
  for (let c = 0; c < cabos; c++) {
    const pts = []; for (let i = 0; i <= seg; i++) { const t = i / seg, P = curva.getPointAt(t), a = t * vueltas * Math.PI * 2 + c / cabos * Math.PI * 2, k = Math.min(i, seg);
      pts.push(P.clone().addScaledVector(fr.normals[k], Math.cos(a) * r * 0.55).addScaledVector(fr.binormals[k], Math.sin(a) * r * 0.55)); }
    geos.push(tuboAhusado(pts, rCabo || r * 0.55, rCabo || r * 0.55, seg, 8));
  }
  return mergeGeometries(geos);
}
export function nudo(op) {
  sembrar(91);
  const g = new THREE.Group(), partes = [];
  const curva = fn => { const c = new THREE.Curve(); c.getPoint = (u, v = V()) => v.copy(fn(u * Math.PI * 2)); c.closed = true; return c; };
  const fibra = lienzo(64, 64, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(0,0,0,${az(0.05, 0.2)})`; x.beginPath(); const px = azar() * w; x.moveTo(px, 0); x.lineTo(px + 20, h); x.stroke(); } });
  fibra.wrapS = fibra.wrapT = THREE.RepeatWrapping; fibra.repeat.set(2, 8);
  if (op.k === 'infinito') {
    const m = malla(new THREE.TubeGeometry(curva(a => V(Math.sin(a) * 0.42, Math.sin(a) * Math.cos(a) * 0.36, Math.sin(2 * a) * 0.05)), 320, 0.034, 32, true), oroPulido());
    partes.push(m); g.add(m);
    /* fila de diamantes chicos en una curva */
    const dg = talla(TALLAS.brillante), md = fis({ color: '#ffffff', transmission: 1, thickness: 0.5, ior: 2.4, dispersion: 8, roughness: 0, flatShading: true, envMapIntensity: 3 });
    for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.12, P = V(Math.sin(a) * 0.42, Math.sin(a) * Math.cos(a) * 0.36, Math.sin(2 * a) * 0.05 + 0.03); const d = malla(dg, md, [P.x, P.y, P.z], [Math.PI / 2, 0, 0], 0.04); g.add(d); partes.push(d); }
  } else if (op.k === 'trebol') {
    const c = curva(a => V(Math.sin(a) + 2 * Math.sin(2 * a), Math.cos(a) - 2 * Math.cos(2 * a), -Math.sin(3 * a)).multiplyScalar(0.13));
    const m = malla(cuerda(c, { cabos: 3, r: 0.05, vueltas: 26, seg: 700 }), std('#d8b07a', { map: fibra, bumpMap: fibra, bumpScale: 1.5, roughness: 0.85 })); partes.push(m); g.add(m);
  } else if (op.k === 'anillos') {
    /* argollas con perfil "comfort fit": un torno (LatheGeometry) de la sección del anillo; una con un solitario */
    const perfil = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI; perfil.push(new THREE.Vector2(0.2 + Math.sin(a) * 0.035, Math.cos(a) * 0.045)); }
    perfil.push(new THREE.Vector2(0.2, -0.045)); for (let i = 0; i <= 8; i++) perfil.push(new THREE.Vector2(0.2 - Math.sin(i / 8 * Math.PI) * 0.008, -0.045 + i / 8 * 0.09));
    const geo = new THREE.LatheGeometry(perfil, 128);
    const a1 = new THREE.Group(), a2 = new THREE.Group(); a1.add(malla(geo, oroPulido())); a2.add(malla(geo, oroBlanco()));
    a2.add(malla(new THREE.CylinderGeometry(0.03, 0.045, 0.05, 6), oroBlanco(), [0.24, 0, 0], [0, 0, -Math.PI / 2]));
    const gema = malla(talla(TALLAS.brillante), fis({ color: '#ffffff', transmission: 1, thickness: 0.6, ior: 2.42, dispersion: 8, roughness: 0, flatShading: true, envMapIntensity: 3 }), [0.29, 0, 0], [0, 0, -Math.PI / 2], 0.12); a2.add(gema);
    a1.position.x = -0.12; a1.rotation.x = Math.PI / 2; a2.position.x = 0.12; a2.rotation.set(0, 0, 0.15);
    g.add(a1, a2); partes.push(a1, a2);
  } else { /* hilo rojo: dos hebras torcidas, con un lazo en cada punta (dos meñiques) */
    const pts = []; for (let i = 0; i <= 160; i++) { const v = i / 160; pts.push(V(-0.45 + v * 0.9, Math.sin(v * Math.PI * 3) * 0.1 + Math.sin(v * Math.PI) * 0.12, Math.cos(v * Math.PI * 3) * 0.08)); }
    const c = new THREE.CatmullRomCurve3(pts); c.closed = false;
    const mr = std('#c8102e', { map: fibra, bumpMap: fibra, bumpScale: 1, roughness: 0.8 });
    const hilo = malla(cuerda(c, { cabos: 2, r: 0.016, vueltas: 70, seg: 700 }), mr); partes.push(hilo); g.add(hilo);
    [-0.45, 0.45].forEach(x => { const lc = curva(a => V(x, Math.sin(a) * 0.07, Math.cos(a) * 0.07)); const l = malla(cuerda(lc, { cabos: 2, r: 0.016, vueltas: 14, seg: 200 }), mr); g.add(l); partes.push(l);
    });
  }
  return { g, luz: op.k === 'hilo' ? '#ff6a7a' : '#ffd98a', anim(t, dt, p) {
    partes.forEach((m, i) => { const k = op.k === 'anillos' ? easeBack(tramo(p, 0.1 + i * 0.25, 0.6 + i * 0.25)) : (i && op.k !== 'trebol') ? easeBack(tramo(p, 0.35 + i * 0.03, 0.6 + i * 0.03)) : easeOut(tramo(p, 0.1, 0.85));
      if (i === 0 && op.k === 'infinito') m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * k / 3) * 3); else m.scale.setScalar(Math.max(0.001, k) * (m.userData.e || (m.userData.e = m.scale.x || 1))); });
    g.rotation.y = Math.sin(t * 0.5) * 0.45; g.rotation.x = Math.sin(t * 0.33) * 0.12;
  } };
}

/* ---------- ORIGAMI ---------- */
/* papel con fibra y caras planas; aparece desde una hoja lisa que se dobla (morph target) */
export function origami(op) {
  sembrar(101);
  const g = new THREE.Group();
  const deTriangulos = (tris, plano) => { const geo = new THREE.BufferGeometry(); const a = tris.flat(2); geo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    const uv = []; for (let i = 0; i < a.length; i += 3) uv.push(a[i] + 0.5, a[i + 2] + a[i + 1] + 0.5); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const pl = []; for (let i = 0; i < a.length; i += 3) { const [x, y, z] = plano ? plano(a[i], a[i + 1], a[i + 2]) : [a[i] * 1.1, -0.3, a[i + 2] + a[i + 1] * 0.7]; pl.push(x, y, z); }
    geo.morphAttributes.position = [new THREE.Float32BufferAttribute(pl, 3)]; geo.computeVertexNormals(); return geo; };
  let m2 = null, halves = null;
  if (op.k === 'barco') {
    /* barquito clásico: casco de cuatro caras, "gorro" central de dos capas */
    const P = { a: [-0.42, 0.06, 0], b: [0.42, 0.06, 0], c: [0.24, -0.12, 0.09], d: [-0.24, -0.12, 0.09], c2: [0.24, -0.12, -0.09], d2: [-0.24, -0.12, -0.09], s: [0, 0.44, 0], e: [-0.2, 0.06, 0.04], f: [0.2, 0.06, 0.04], e2: [-0.2, 0.06, -0.04], f2: [0.2, 0.06, -0.04], q: [0, 0.06, 0.06], q2: [0, 0.06, -0.06] };
    m2 = new THREE.Mesh(deTriangulos([[P.d, P.c, P.b], [P.d, P.b, P.a], [P.c2, P.d2, P.a], [P.c2, P.a, P.b], [P.d, P.d2, P.c2], [P.d, P.c2, P.c],
      [P.e, P.q, P.s], [P.q, P.f, P.s], [P.f2, P.q2, P.s], [P.q2, P.e2, P.s], [P.f, P.f2, P.s], [P.e2, P.e, P.s], [P.a, P.e, P.e2], [P.b, P.f2, P.f]]), matPapel('#f4f1ea'));
  } else if (op.k === 'grulla') {
    const N = [0.16, 0.04, 0], T = [-0.16, 0.04, 0], Bo = [0, -0.16, 0], K = [0, 0.09, 0];
    m2 = new THREE.Mesh(deTriangulos([
      [T, N, [-0.02, 0.36, 0.3]], [N, T, [-0.02, 0.36, -0.3]], [K, N, [0.06, 0.3, 0.26]], [N, K, [0.06, 0.3, -0.26]], /* alas en dos planos (pliegue) */
      [[-0.16, 0.04, 0.045], [0.16, 0.04, 0.045], Bo], [[0.16, 0.04, -0.045], [-0.16, 0.04, -0.045], Bo], [[-0.16, 0.04, 0.045], Bo, [-0.16, 0.04, -0.045]], [[0.16, 0.04, 0.045], [0.16, 0.04, -0.045], Bo],
      [[0.08, -0.08, 0.016], [0.16, 0.04, 0], [0.44, 0.36, 0]], [[0.16, 0.04, 0], [0.08, -0.08, -0.016], [0.44, 0.36, 0]], [[0.08, -0.08, 0.016], [0.44, 0.36, 0], [0.08, -0.08, -0.016]],
      [[0.44, 0.36, 0.01], [0.4, 0.35, -0.01], [0.53, 0.28, 0]], [[0.4, 0.35, -0.01], [0.44, 0.36, 0.01], [0.42, 0.33, 0]],
      [[-0.08, -0.08, 0.016], [-0.16, 0.04, 0], [-0.46, 0.38, 0]], [[-0.16, 0.04, 0], [-0.08, -0.08, -0.016], [-0.46, 0.38, 0]], [[-0.08, -0.08, 0.016], [-0.46, 0.38, 0], [-0.08, -0.08, -0.016]],
    ]), matPapel('#e86a8a'));
    m2.rotation.set(0.2, 0.55, 0);
  } else { /* corazón de papel: dos mitades con pliegue de valle y solapas dobladas arriba */
    const mp = matPapel('#d9354f');
    halves = [-1, 1].map(s => { const sh = new THREE.Shape(); sh.moveTo(0, -0.34); sh.lineTo(s * 0.34, 0.0); sh.lineTo(s * 0.34, 0.14); sh.lineTo(s * 0.28, 0.24); sh.lineTo(s * 0.17, 0.28); sh.lineTo(s * 0.06, 0.22); sh.lineTo(0, 0.14); sh.lineTo(0, -0.34);
      const piv = new THREE.Group(); g.add(piv); piv.add(malla(new THREE.ShapeGeometry(sh), mp));
      const solapa = new THREE.Shape(); solapa.moveTo(s * 0.28, 0.24); solapa.lineTo(s * 0.34, 0.14); solapa.lineTo(s * 0.34, 0.2); solapa.lineTo(s * 0.28, 0.24);
      piv.add(malla(new THREE.ShapeGeometry(solapa), matPapel('#b82a42'), [0, 0, 0.004]));
      return { piv, s }; });
  }
  if (m2) { m2.castShadow = true; m2.morphTargetInfluences = [1]; g.add(m2); }
  return { g, luz: '#fff0e0', anim(t, dt, p) {
    const k = easeOut(tramo(p, 0.1, 0.85));
    if (m2) m2.morphTargetInfluences[0] = 1 - k;
    if (halves) halves.forEach(h => { h.piv.rotation.y = -h.s * 0.32 * k; });
    g.rotation.y = Math.sin(t * 0.5) * 0.4; g.position.y = Math.sin(t * 1.1) * 0.02;
  } };
}

/* ---------- AMULETO ---------- */
export function amuleto(op) {
  sembrar(121 + op.k.length);
  const g = new THREE.Group(), ex = {};
  const laton = matMetal('#c9a24e', { rug: 0.3, patina: 0.3 }), bronce = matMetal('#8a6a3a', { rug: 0.42, patina: 0.8, cPatina: '#4e7a6a' });
  if (op.k === 'ancla') {
    g.add(malla(tuboAhusado([[0, 0.36, 0], [0, -0.3, 0]], 0.028, 0.036, 16, 16), bronce));
    g.add(malla(new THREE.TorusGeometry(0.065, 0.018, 16, 48), bronce, [0, 0.43, 0]));
    g.add(malla(tuboAhusado([[-0.22, 0.27, 0], [0.22, 0.27, 0]], 0.018, 0.018, 8, 12), bronce)); [-0.23, 0.23].forEach(x => g.add(malla(new THREE.SphereGeometry(0.03, 16, 12), bronce, [x, 0.27, 0])));
    const arco = []; for (let i = 0; i <= 20; i++) { const a = Math.PI + i / 20 * Math.PI; arco.push([Math.cos(a) * 0.29, -0.06 + Math.sin(a) * 0.26, 0]); }
    g.add(malla(tuboAhusado(arco, 0.026, 0.026, 40, 12, t => 0.02 + Math.sin(t * Math.PI) * 0.012), bronce));
    const pala = new THREE.Shape(); pala.moveTo(0, 0); pala.quadraticCurveTo(0.07, 0.02, 0.06, 0.12); pala.lineTo(0, 0.17); pala.lineTo(-0.06, 0.12); pala.quadraticCurveTo(-0.07, 0.02, 0, 0);
    const pg = new THREE.ExtrudeGeometry(pala, { depth: 0.014, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3 }); pg.translate(0, 0, -0.007);
    [-1, 1].forEach(s => g.add(malla(pg, bronce, [s * 0.29, -0.08, 0], [0, 0, -s * 0.45])));
    /* cuerda pasada por la argolla */
    const c = new THREE.CatmullRomCurve3([V(-0.2, 0.52, 0.02), V(-0.05, 0.5, 0.03), V(0, 0.43, 0.05), V(0.05, 0.38, 0.0), V(0.02, 0.44, -0.04), V(0.15, 0.47, -0.02), V(0.3, 0.38, 0)]);
    g.add(malla(cuerda(c, { cabos: 3, r: 0.02, vueltas: 22, seg: 300 }), std('#cba57a', { roughness: 0.9 })));
  } else if (op.k === 'llave') {
    /* llave antigua: ojo con tres lóbulos (trébol), collarines, caña y paletón con dientes */
    [[0, 0.36], [-0.075, 0.28], [0.075, 0.28]].forEach(([x, y]) => g.add(malla(new THREE.TorusGeometry(0.06, 0.016, 14, 48), laton, [x, y, 0])));
    g.add(malla(new THREE.TorusGeometry(0.03, 0.012, 12, 32), laton, [0, 0.3, 0]));
    g.add(malla(tuboAhusado([[0, 0.22, 0], [0, -0.34, 0]], 0.022, 0.018, 12, 16), laton));
    [0.2, 0.17, 0.08].forEach(y => g.add(malla(new THREE.TorusGeometry(0.026, 0.01, 10, 28), laton, [0, y, 0], [Math.PI / 2, 0, 0])));
    const pal = new THREE.Shape(); pal.moveTo(0, 0); pal.lineTo(0.13, 0); pal.lineTo(0.13, 0.03); pal.lineTo(0.1, 0.03); pal.lineTo(0.1, 0.05); pal.lineTo(0.13, 0.05); pal.lineTo(0.13, 0.1); pal.lineTo(0.07, 0.1); pal.lineTo(0.07, 0.075); pal.lineTo(0.03, 0.075); pal.lineTo(0.03, 0.1); pal.lineTo(0, 0.1); pal.lineTo(0, 0);
    const pg = new THREE.ExtrudeGeometry(pal, { depth: 0.022, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }); pg.translate(0, 0, -0.011);
    g.add(malla(pg, laton, [0.005, -0.34, 0]));
    /* cinta roja amarrada */
    const cinta = new THREE.CatmullRomCurve3([V(0.0, 0.42, 0), V(-0.08, 0.5, 0.04), V(-0.16, 0.48, 0.02), V(-0.1, 0.42, 0.03), V(-0.02, 0.43, 0.01), V(0.12, 0.5, 0.03), V(0.2, 0.46, 0.0), V(0.12, 0.42, 0.02)]);
    g.add(malla(tuboAhusado(cinta.getPoints(60), 0.008, 0.008, 80, 6), fis({ color: '#b3122e', roughness: 0.45, sheen: 1, sheenColor: hex('#ff8090') })));
    g.rotation.z = -0.3;
  } else if (op.k === 'brujula') {
    const tapa = new THREE.Group(); g.add(tapa); tapa.rotation.x = 1.2;
    const perfil = [[0, -0.04], [0.3, -0.04], [0.33, -0.02], [0.335, 0.02], [0.31, 0.045], [0.29, 0.04]].map(([r, y]) => new THREE.Vector2(r, y));
    const estrias = lienzo(512, 32, (x, w, h) => { x.fillStyle = '#c9a24e'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 6) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(i, 0, 2, h); } });
    tapa.add(malla(new THREE.LatheGeometry(perfil, 96), std('#ffffff', { map: estrias, bumpMap: estrias, bumpScale: 1, metalness: 1, roughness: 0.3 })));
    tapa.add(malla(new THREE.TorusGeometry(0.035, 0.012, 12, 32), laton, [0, 0, -0.35], [0, Math.PI / 2, 0]), malla(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 16), laton, [0, 0, -0.32], [Math.PI / 2, 0, 0]));
    tapa.add(malla(new THREE.CircleGeometry(0.29, 64), std('#ffffff', { roughness: 0.75, map: lienzo(512, 512, (x, w) => {
      const gr = x.createRadialGradient(256, 256, 30, 256, 256, 256); gr.addColorStop(0, '#f8f0dc'); gr.addColorStop(1, '#e4d3b0'); x.fillStyle = gr; x.fillRect(0, 0, w, w); x.translate(256, 256);
      x.strokeStyle = '#6a4a20'; x.lineWidth = 3; [230, 200, 120].forEach(r => { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); });
      for (let i = 0; i < 72; i++) { x.save(); x.rotate(i / 72 * Math.PI * 2); x.lineWidth = i % 9 ? 1.5 : 3; x.beginPath(); x.moveTo(0, -230); x.lineTo(0, i % 9 ? -218 : -200); x.stroke(); x.restore(); }
      for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); x.fillStyle = i % 2 ? 'rgba(120,80,30,.35)' : 'rgba(150,40,30,.55)'; x.beginPath(); x.moveTo(0, i % 2 ? -110 : -175); x.lineTo(16, 0); x.lineTo(-16, 0); x.fill(); x.restore(); }
      x.fillStyle = '#3a2410'; x.font = '700 48px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; [['N', 0, -150], ['S', 0, 150], ['E', 150, 0], ['O', -150, 0]].forEach(([l, a, b]) => x.fillText(l, a, b));
    }) }), [0, 0.03, 0], [-Math.PI / 2, 0, 0]));
    const aguja = new THREE.Group(); aguja.position.y = 0.045; tapa.add(aguja);
    aguja.add(malla(new THREE.ConeGeometry(0.028, 0.22, 4), fis({ color: '#b3122e', metalness: 0.3, roughness: 0.3, clearcoat: 1 }), [0, 0, -0.11], [-Math.PI / 2, 0, 0], [1, 1, 0.25]), malla(new THREE.ConeGeometry(0.028, 0.22, 4), fis({ color: '#2a2a30', metalness: 0.6, roughness: 0.3 }), [0, 0, 0.11], [Math.PI / 2, 0, 0], [1, 1, 0.25]), malla(new THREE.CylinderGeometry(0.018, 0.018, 0.015, 16), laton));
    tapa.add(malla(new THREE.SphereGeometry(0.5, 64, 16, 0, Math.PI * 2, 0, 0.618), fis({ transmission: 1, roughness: 0, thickness: 0.05, ior: 1.5, clearcoat: 1, transparent: true, opacity: 0.4 }), [0, -0.37, 0]));
    ex.aguja = aguja;
  } else if (op.k === 'trebol4') {
    /* hojas en forma de corazón con la marca clara en "V" y nervaduras, un poco ahuecadas */
    const tx = lienzo(256, 256, (x, w, h) => { x.beginPath(); x.moveTo(w / 2, h - 8); x.bezierCurveTo(w * 0.05, h * 0.55, w * 0.02, h * 0.08, w * 0.28, h * 0.08); x.bezierCurveTo(w * 0.42, h * 0.08, w / 2, h * 0.2, w / 2, h * 0.26); x.bezierCurveTo(w / 2, h * 0.2, w * 0.58, h * 0.08, w * 0.72, h * 0.08); x.bezierCurveTo(w * 0.98, h * 0.08, w * 0.95, h * 0.55, w / 2, h - 8); x.closePath();
      const gr = x.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#2f7a32'); gr.addColorStop(1, '#4aa047'); x.fillStyle = gr; x.fill(); x.save(); x.clip();
      x.strokeStyle = 'rgba(220,240,210,.55)'; x.lineWidth = 14; x.beginPath(); x.moveTo(w * 0.2, h * 0.38); x.lineTo(w / 2, h * 0.62); x.lineTo(w * 0.8, h * 0.38); x.stroke();
      x.strokeStyle = 'rgba(200,230,190,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, h * 0.26); x.stroke(); for (let k = 0; k < 7; k++) [-1, 1].forEach(s => { x.lineWidth = 1; x.beginPath(); x.moveTo(w / 2, h * (0.9 - k * 0.09)); x.lineTo(w / 2 + s * w * 0.42, h * (0.75 - k * 0.09)); x.stroke(); });
      for (let i = 0; i < 600; i++) { x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(azar() * w, azar() * h, 2, 2); } x.restore(); });
    const mat = fis({ map: tx, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45, sheen: 0.5, sheenColor: hex('#d8ffd0') });
    const hojas = new THREE.Group(); hojas.position.y = 0.1; g.add(hojas);
    for (let i = 0; i < 4; i++) { const piv = new THREE.Group(); piv.rotation.z = i * Math.PI / 2 + Math.PI / 4; hojas.add(piv); piv.add(malla(laminaG({ L: 0.24, W: 0.12, copa: 0.3, doblez: -0.02, forma: 'rect', nu: 8, nv: 10 }), mat, [0, 0, 0], [0.18, 0, 0])); }
    g.add(malla(tuboAhusado([[0, 0.1, -0.005], [0.03, -0.12, 0.01], [-0.02, -0.4, 0]], 0.008, 0.006, 20, 8), std('#4a8a3a', { roughness: 0.6 }))); ex.hojas = hojas;
  } else { /* atrapasueños: aro forrado en cuero, red de hilo, cuentas y plumas reales */
    const cuero = lienzo(256, 32, (x, w, h) => { x.fillStyle = '#7a4a2a'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 10) { x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 6, h); x.lineTo(i + 8, h); x.lineTo(i + 2, 0); x.fill(); } });
    cuero.wrapS = cuero.wrapT = THREE.RepeatWrapping; cuero.repeat.set(1, 30);
    const aro = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; aro.push([Math.cos(a) * 0.28, 0.15 + Math.sin(a) * 0.28, 0]); }
    g.add(malla(tuboAhusado(aro, 0.018, 0.018, 128, 10), std('#ffffff', { map: cuero, bumpMap: cuero, bumpScale: 1.5, roughness: 0.8 })));
    const hilo = std('#efe4cc', { roughness: 0.9 }), puntos = []; let r = 0.27;
    for (let i = 0; i < 70; i++) { const a = i * (Math.PI * 2 / 8) + i * 0.09; puntos.push(V(Math.cos(a) * r, 0.15 + Math.sin(a) * r, 0)); r *= 0.962; }
    g.add(malla(tuboAhusado(puntos, 0.0025, 0.0025, 400, 4), hilo));
    g.add(malla(new THREE.SphereGeometry(0.022, 16, 12), fis({ color: '#3fbfb2', roughness: 0.25, clearcoat: 1 }), [0, 0.15, 0]));
    const mPl = [['#ffffff', '#e8e2d8', '#8a5a3a'], ['#f2e6d0', '#d8c8a8', '#3a2a1a'], ['#ffffff', '#e8e2d8', '#8a5a3a']].map(c => fis({ map: texPluma(...c), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.7, sheen: 0.4 }));
    ex.plumas = [-0.16, 0, 0.16].map((x, i) => { const piv = new THREE.Group(); piv.position.set(x, -0.12 + Math.abs(x) * 0.35, 0); g.add(piv);
      piv.add(malla(tuboAhusado([[0, 0, 0], [0, -0.1, 0]], 0.002, 0.002, 4, 4), hilo)); piv.add(malla(new THREE.SphereGeometry(0.016, 12, 10), fis({ color: ['#b3122e', '#c9a24e', '#3fbfb2'][i], roughness: 0.25, clearcoat: 1 }), [0, -0.1, 0]));
      piv.add(malla(new THREE.PlaneGeometry(0.07, 0.24).translate(0, -0.12, 0), mPl[i], [0, -0.11, 0], [0, 0.3, 0])); return piv; });
  }
  return { g, luz: '#ffe0a0', anim(t, dt, p) {
    if (ex.aguja) { const u = Math.max(0, p * 4 - 0.4); ex.aguja.rotation.y = 0.4 + Math.cos(u * 3.2) * Math.exp(-u * 0.9) * 3; } /* gira y se asienta (oscilación amortiguada) */
    if (ex.plumas) ex.plumas.forEach((pl, i) => { pl.rotation.z = Math.sin(t * 1.4 + i) * 0.15; });
    if (ex.hojas) ex.hojas.rotation.z = Math.sin(t * 0.6) * 0.08;
    g.rotation.y = Math.sin(t * 0.55) * (op.k === 'brujula' ? 0.3 : 0.6); g.position.y = Math.sin(t * 1.1) * 0.02;
  } };
}

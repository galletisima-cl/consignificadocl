/* 8 dic: el regalo con significado que sale del corazón al abrirse.
   Quien regala elige UNO (categoría + opción) en el editor; quien recibe lo ve salir del corazón en 3D, con su significado.
   Todo está dibujado con código (sin modelos .glb): cada categoría tiene su "constructor" y cada opción cambia sus parámetros.
   crearRegalo3D(def, ctx) → { g, anim(t, dt, p), luz }  (p = avance de la aparición, de 0 a 1) */
import * as THREE from 'three';
import { CONST } from './estrellas.js';
import { SENTIDO, faseLuna, sentidoValido } from './sentido-datos.js';
import { flor, piedra, amuleto } from './realista.js';
export { SENTIDO, CATEGORIAS, opcionesDe, faseLuna, regaloDe, constelacionesDe, significado, sentidoValido } from './sentido-datos.js';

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
    const grande = K.b && K.b[0] === p[0] && K.b[1] === p[1], c = grande ? (K.bc || '#bfe0ff') : '#ffffff';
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

/* ---------- AURA (antes «color») ---------- */
/* 9 dic: un aura de luz del color elegido. Un núcleo que brilla con borde luminoso (brillo de borde, efecto Fresnel),
   capas de resplandor que respiran (halos con mezcla aditiva), dos anillos de energía que giran y chispas que suben en espiral */
function color(op) {
  const C = new THREE.Color(op.c), g = new THREE.Group();
  const claro = C.clone().lerp(new THREE.Color('#ffffff'), 0.55);
  /* núcleo: más claro en el centro y con borde que brilla (Fresnel) */
  const U = { col: { value: C.clone() }, centro: { value: claro }, k: { value: 0 } };
  const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 48, 32), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 col; uniform vec3 centro; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - max(dot(vN, vV), 0.0); vec3 c = mix(centro, col, smoothstep(0.0, 0.7, f)) * (0.55 + 1.2 * pow(f, 2.0)); gl_FragColor = vec4(c * k * (0.55 + 0.45 * f), k * (0.3 + 0.7 * f)); }' }));
  g.add(nucleo);
  /* capas del aura: halos de distinto tamaño que respiran a destiempo */
  const capas = [[0.6, 0.75, 0], [0.9, 0.45, 1.3], [1.2, 0.28, 2.6], [1.55, 0.16, 3.9]].map(([s, op2, f]) => { const h = halo(C, s, 0); g.add(h); return { h, s, op: op2, f }; });
  const nube = halo(claro, 0.5, 0); g.add(nube);
  /* anillos de energía: toros finos y brillantes, inclinados */
  const mAn = new THREE.MeshBasicMaterial({ color: claro, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const anillos = [[0.34, 1.1, 0.3], [0.4, -0.5, 1.2]].map(([r, rx, rz]) => { const a = new THREE.Mesh(new THREE.TorusGeometry(r, 0.004, 6, 120), mAn); a.rotation.set(rx, 0, rz); g.add(a); return a; });
  /* chispas que suben en espiral alrededor */
  const n = 70, pos = new Float32Array(n * 3), datos = [];
  for (let i = 0; i < n; i++) datos.push({ r: 0.22 + Math.random() * 0.25, a: Math.random() * 7, v: 0.3 + Math.random() * 0.7, s: Math.random() });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mPt = new THREE.PointsMaterial({ map: glowTex(), color: claro, size: 0.06, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  g.add(new THREE.Points(geo, mPt));
  /* caja invisible para que el regalo se mida bien al centrarlo (los sprites no cuentan) */
  const caja = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), new THREE.MeshBasicMaterial({ visible: false })); g.add(caja);
  return { g, luz: op.c, anim(t, dt, p) {
    const k = easeBack(tramo(p, 0.05, 0.5)), suave = easeOut(tramo(p, 0.15, 0.9));
    U.k.value = Math.min(1, k); nucleo.scale.setScalar(Math.max(0.001, k * (1 + Math.sin(t * 1.6) * 0.05)));
    nube.material.opacity = 0.9 * suave; nube.scale.setScalar(0.5 * Math.max(0.001, k));
    capas.forEach(c => { const r = Math.sin(t * 1.1 + c.f); c.h.material.opacity = c.op * suave * (0.8 + r * 0.2); c.h.scale.setScalar(c.s * Math.max(0.001, suave) * (1 + r * 0.06)); });
    mAn.opacity = 0.55 * easeOut(tramo(p, 0.35, 1)); anillos[0].rotation.y = t * 0.6; anillos[1].rotation.y = -t * 0.45;
    mPt.opacity = 0.9 * easeOut(tramo(p, 0.3, 1));
    datos.forEach((d, i) => { const u = (d.s + t * d.v * 0.18) % 1, a = d.a + t * d.v, r = d.r * (1 - u * 0.4) * suave; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = -0.3 + u * 0.65; pos[i * 3 + 2] = Math.sin(a) * r; });
    geo.attributes.position.needsUpdate = true;
  } };
}

const CONSTRUCTORES = { flor, gema: piedra, constelacion, luna, amuleto, color };

/* arma el regalo: lo centra y lo deja de ~0,9 de alto o ancho para que quepa sobre el corazón */
export function crearRegalo3D(sen, ctx = {}) {
  sen = sentidoValido(sen);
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

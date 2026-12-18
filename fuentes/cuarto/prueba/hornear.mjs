// Ambient occlusion horneado: para cada texel de piso, muros y techo, 64 rayos en el hemisferio (con peso coseno), hasta 1,6 m.
import * as THREE from 'three'; import { MeshBVH } from 'three-mesh-bvh'; import fs from 'fs'; import sharp from 'sharp';
const f = new Float32Array(fs.readFileSync('tris.bin').buffer.slice(0)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f, 3));
const bvh = new MeshBVH(g); const side = THREE.DoubleSide;
const DPM = +process.env.DPM || 14, RAYOS = +process.env.RAYOS || 64, MAX = 1.6;
const X0 = -7.85, X1 = 7.85, Z0 = -5.0, Z1 = 16.35, Y1 = 7.45;
// superficie: origen (u=0,v=0), eje u, eje v, normal, tamaño
const S = {
  piso: { o: [X0, 0, Z1], u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0], w: X1 - X0, h: Z1 - Z0 },
  techo: { o: [X0, Y1, Z0], u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0], w: X1 - X0, h: Z1 - Z0 },
  fondo: { o: [X0, 0, Z0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], w: X1 - X0, h: Y1 },
  frente: { o: [X1, 0, Z1], u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1], w: X1 - X0, h: Y1 },
  izq: { o: [X0, 0, Z1], u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0], w: Z1 - Z0, h: Y1 },
  der: { o: [X1, 0, Z0], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0], w: Z1 - Z0, h: Y1 },
};
const ray = new THREE.Ray(), V = (a) => new THREE.Vector3(...a);
// direcciones fijas (Fibonacci en el hemisferio, coseno) para que no haya ruido entre texels vecinos; se giran un poco por texel
const dirs = []; for (let i = 0; i < RAYOS; i++) { const r = Math.sqrt((i + 0.5) / RAYOS), a = i * 2.39996; dirs.push([r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]); }
const meta = {};
for (const [nom, s] of Object.entries(S)) {
  const W = Math.round(s.w * DPM), H = Math.round(s.h * DPM), out = new Float32Array(W * H);
  const o = V(s.o), U = V(s.u), Vv = V(s.v), N = V(s.n);
  const t0 = Date.now();
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const p = o.clone().addScaledVector(U, (i + 0.5) / DPM).addScaledVector(Vv, (j + 0.5) / DPM);
    // ¿hay muro aquí? (si no, es un hueco de ventana: queda blanco)
    ray.origin.copy(p).addScaledVector(N, 0.03); ray.direction.copy(N).negate();
    const h0 = bvh.raycastFirst(ray, side, 0, 0.12);
    if (!h0) { out[j * W + i] = 1; continue; }
    // tapado por algo plano y pegado (alfombra, marco, zócalo delgado): no se ve, queda blanco para no dejar un halo alrededor
    ray.origin.copy(p).addScaledVector(N, 0.004); ray.direction.copy(N); if (bvh.raycastFirst(ray, side, 0, 0.07)) { out[j * W + i] = 1; continue; }
    const org = p.clone().addScaledVector(N, 0.012), rot = ((i * 7 + j * 13) % 17) / 17 * Math.PI * 2, cr = Math.cos(rot), sr = Math.sin(rot);
    let occ = 0;
    for (const [x0, y0, z] of dirs) { const x = x0 * cr - y0 * sr, y = x0 * sr + y0 * cr;
      ray.origin.copy(org); ray.direction.set(0, 0, 0).addScaledVector(U, x).addScaledVector(Vv, y).addScaledVector(N, z).normalize();
      const h = bvh.raycastFirst(ray, side, 0, MAX); if (h && h.point.clone().sub(p).dot(N) > 0.06) occ += 1 - h.distance / MAX; }
    out[j * W + i] = 1 - occ / RAYOS;
  }
  // suavizado (2 pasadas de caja 3x3) y curva: más oscuro solo donde de verdad hay oclusión
  let a = out; for (let k = 0; k < 2; k++) { const b = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let s2 = 0, c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = i + dx, y = j + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; s2 += a[y * W + x]; c++; } b[j * W + i] = s2 / c; } a = b; }
  const px = Buffer.alloc(W * H); let mn = 1;
  for (let k = 0; k < W * H; k++) { const v = Math.min(1, Math.max(0.42, Math.pow(Math.min(1, a[k] * 1.08), 1.35))); mn = Math.min(mn, v); px[k] = Math.round(v * 255); }
  await sharp(px, { raw: { width: W, height: H, channels: 1 } }).webp({ quality: 82 }).toFile(`ao_${nom}.webp`);
  meta[nom] = { W, H, mn: +mn.toFixed(2), seg: ((Date.now() - t0) / 1000).toFixed(1) }; console.log(nom, meta[nom]);
}

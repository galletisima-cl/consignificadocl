/* Personaje que recorre el cuarto (20 dic). Datos: datos.personaje = 'el' | 'ella' | '' (sin personaje).
   El modelo es /modelos/personajes/<el|ella>.glb y debe traer dos animaciones: "caminar" (en el lugar, sin avanzar) y "espera".
   Para cambiar de personaje basta con reemplazar el .glb; ajustar PASO si camina patinando. */
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

const ALTO = 2.1;                       /* alto en el cuarto (los muebles están a una escala un poco mayor que la real) */
const PASO = { el: 0.775, ella: 0.739 }; /* metros por segundo que avanza la animación "caminar", dividido por el alto del modelo */

/* buscador de caminos (pathfinding A*) sobre una grilla de 25 cm; libre(x, z) dice si ahí se puede pisar */
export function crearCaminos(L, libre) {
  const P = 0.25, nx = Math.floor((L.x2 - L.x1) / P) + 1, nz = Math.floor((L.z2 - L.z1) / P) + 1;
  const ok = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) ok[j * nx + i] = libre(L.x1 + i * P, L.z1 + j * P) ? 1 : 0;
  const cel = (x, z) => { const ci = Math.round((x - L.x1) / P), cj = Math.round((z - L.z1) / P); let m = -1, md = 1e9;
    for (let r = 0; r < 8 && m < 0; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (i < 0 || j < 0 || i >= nx || j >= nz || !ok[j * nx + i]) continue; const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < md) { md = d; m = j * nx + i; } } return m; };
  const recta = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.1); for (let i = 1; i < n; i++) if (!libre(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; };
  return (x0, z0, x1, z1) => {
    const A = { x: x0, z: z0 }, B = { x: x1, z: z1 }; if (recta(A, B)) return [B];
    const s = cel(x0, z0), f = cel(x1, z1); if (s < 0 || f < 0) return [B];
    const g = new Float32Array(nx * nz).fill(1e9), de = new Int32Array(nx * nz).fill(-1), cerr = new Uint8Array(nx * nz), ab = [s]; g[s] = 0;
    const fi = f % nx, fj = (f / nx) | 0, h = c => Math.hypot(c % nx - fi, ((c / nx) | 0) - fj);
    while (ab.length) {
      let k = 0; for (let i = 1; i < ab.length; i++) if (g[ab[i]] + h(ab[i]) < g[ab[k]] + h(ab[k])) k = i;
      const c = ab[k]; ab[k] = ab[ab.length - 1]; ab.pop(); if (c === f) break; if (cerr[c]) continue; cerr[c] = 1;
      const ci = c % nx, cj = (c / nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = ci + di, j = cj + dj; if ((!di && !dj) || i < 0 || j < 0 || i >= nx || j >= nz) continue; const q = j * nx + i;
        if (!ok[q] || cerr[q] || (di && dj && (!ok[cj * nx + i] || !ok[j * nx + ci]))) continue; const gg = g[c] + Math.hypot(di, dj); if (gg < g[q]) { g[q] = gg; de[q] = c; ab.push(q); } }
    }
    if (de[f] < 0) return [B];
    const cam = [B]; for (let c = f; c !== s && c >= 0; c = de[c]) cam.push({ x: L.x1 + (c % nx) * P, z: L.z1 + ((c / nx) | 0) * P }); cam.reverse();
    /* se quitan los puntos que sobran: queda un camino de tramos rectos */
    const r = []; let a = A, i = 0; while (i < cam.length) { let j = cam.length - 1; while (j > i && !recta(a, cam[j])) j--; r.push(cam[j]); a = cam[j]; i = j + 1; } return r;
  };
}

export function crearPersonaje(quien, cargador, esc) {
  const g = new THREE.Group(); g.visible = false; esc.add(g);
  const p = { g, listo: false, giro: Math.PI, cuadro() {} };
  /* sombra de contacto: un círculo suave bajo los pies */
  const c = document.createElement('canvas'); c.width = c.height = 64; { const x = c.getContext('2d'), d = x.createRadialGradient(32, 32, 2, 32, 32, 31); d.addColorStop(0, 'rgba(30,22,24,.42)'); d.addColorStop(1, 'rgba(30,22,24,0)'); x.fillStyle = d; x.fillRect(0, 0, 64, 64); }
  const som = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); som.rotation.x = -Math.PI / 2; som.position.y = 0.045; g.add(som);
  cargador.load('/modelos/personajes/' + quien + '.glb', gl => {
    const m = clone(gl.scene); m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m, true), alto = b.max.y - b.min.y, k = ALTO / alto;
    m.scale.multiplyScalar(k); m.position.y -= b.min.y * k; g.add(m);
    m.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material.transparent) { o.material.transparent = false; o.material.alphaTest = 0.45; o.material.side = THREE.DoubleSide; } });
    const mz = new THREE.AnimationMixer(m), an = n => { const a = mz.clipAction(THREE.AnimationClip.findByName(gl.animations, n)); a.play(); return a; };
    const camina = an('caminar'), espera = an('espera'); let peso = 0; camina.setEffectiveWeight(0);
    const natural = PASO[quien] * ALTO;
    p.cuadro = (dt, v) => { /* mezcla suave (crossfade) entre esperar y caminar, y la zancada sigue a la velocidad real */
      peso += ((v > 0.12 ? 1 : 0) - peso) * Math.min(1, dt * 8); camina.setEffectiveWeight(peso); espera.setEffectiveWeight(1 - peso); camina.setEffectiveTimeScale(Math.max(0.55, Math.min(1.9, v / natural))); mz.update(dt); };
    p.listo = true; g.visible = true;
  }, undefined, () => { p.fallo = true; });
  return p;
}

/* Personaje que recorre el cuarto (20 dic). Datos: datos.personaje = 'el' | 'ella' | '' (sin personaje).
   22 dic: personajes originales estilo juguete (fuentes/personajes/modelar.py, Blender), con el esqueleto y animaciones CC0 de KayKit.
   El .glb trae "caminar" (en el lugar), "espera" y "saludo", y la forma "parpadeo" en los ojos. Ajustar PASO si camina patinando. */
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

const ALTO = 1.95;                      /* alto en el cuarto: personaje de proporciones de juguete (cabeza grande) */
const PASO = 0.36;                      /* lo que avanza por segundo la animación "caminar" (2 pasos de 0,39 en 1,04 s), dividido por el alto del modelo */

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
  const cuerpo = new THREE.Group(); g.add(cuerpo); /* aquí van el estirar y aplastar (squash & stretch) y la inclinación, sin tocar la posición */
  const p = { g, listo: false, giro: Math.PI, mirar: null, cuadro() {}, llegar() {} };
  const blando = (c, d) => { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), r = x.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, c); r.addColorStop(1, d); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(k); };
  /* sombra de contacto bajo los pies (se achica cuando salta) */
  const som = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: blando('rgba(30,22,24,.42)', 'rgba(30,22,24,0)'), transparent: true, depthWrite: false })); som.rotation.x = -Math.PI / 2; som.position.y = 0.045; g.add(som);
  /* nubecitas de polvo al arrancar, frenar o girar fuerte (dust puffs) */
  const polvoT = blando('rgba(255,250,240,.95)', 'rgba(255,245,230,0)'), nubes = [];
  const polvo = (n, fuerza = 1) => { for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: polvoT, transparent: true, depthWrite: false, opacity: 0.85 }));
    const a = p.giro + Math.PI + (Math.random() - 0.5) * 2.2, d = 0.15 + Math.random() * 0.2; s.position.set(g.position.x + Math.sin(a) * d, 0.08, g.position.z + Math.cos(a) * d);
    s.userData = { v: new THREE.Vector3(Math.sin(a) * 0.6 * fuerza, 0.35 + Math.random() * 0.3, Math.cos(a) * 0.6 * fuerza), vida: 0, dura: 0.5 + Math.random() * 0.35, t0: 0.12 + Math.random() * 0.1 }; s.scale.setScalar(0.1); esc.add(s); nubes.push(s); } };
  cargador.load('/modelos/personajes/' + quien + '.glb', gl => {
    const m = clone(gl.scene); m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m, true), alto = b.max.y - b.min.y, k = ALTO / alto;
    m.scale.multiplyScalar(k); m.position.y -= b.min.y * k; cuerpo.add(m);
    const ojos = [];
    m.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      if (o.morphTargetDictionary && o.morphTargetDictionary.parpadeo !== undefined) { o.morphTargetInfluences.fill(0); ojos.push(o); }
      const mt = o.material; if (mt.name === 'brillo') { mt.emissive = new THREE.Color('#ffffff'); mt.emissiveIntensity = 1.2; }
      /* luz de borde (rim light): un brillo cálido en el contorno, como en los juegos animados */
      else mt.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.86, 0.7) * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0) * 0.32;'); }; });
    const cab = m.getObjectByName('head');
    const mz = new THREE.AnimationMixer(m), an = n => { const a = mz.clipAction(THREE.AnimationClip.findByName(gl.animations, n)); a.play(); return a; };
    const camina = an('caminar'), espera = an('espera'); let peso = 0; camina.setEffectiveWeight(0);
    const saludo = mz.clipAction(THREE.AnimationClip.findByName(gl.animations, 'saludo')); saludo.setLoop(THREE.LoopOnce); saludo.clampWhenFinished = false;
    const natural = PASO * ALTO;
    /* resorte para estirar y aplastar: e = cuánto se estira (+) o aplasta (−) */
    let e = 0, ev = 0, vAnt = 0, rotAnt = null, incl = 0, ladeo = 0, salto = 0, parp = 2 + Math.random() * 2, parpT = -1, mira = 0, sal = 0;
    p.llegar = () => { ev -= 2.2; polvo(3, 0.5); if (saludo.getClip()) { saludo.reset(); saludo.setEffectiveWeight(1); saludo.fadeIn(0.15).play(); sal = saludo.getClip().duration; } };
    const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qy = new THREE.Quaternion(), arriba = new THREE.Vector3(0, 1, 0);
    p.cuadro = (dt, v) => {
      peso += ((v > 0.12 ? 1 : 0) - peso) * Math.min(1, dt * 8); camina.setEffectiveWeight(peso); espera.setEffectiveWeight(1 - peso);
      camina.setEffectiveTimeScale(Math.max(0.6, Math.min(2, v / natural)));
      if (sal > 0) { sal -= dt; if (sal < 0.2) saludo.fadeOut(0.2); }
      /* arranque y frenada: impulso al resorte y polvo */
      const ac = (v - vAnt) / Math.max(dt, 1e-3);
      if (vAnt < 0.25 && v >= 0.25) { ev += 1.8; polvo(4, 1); } else if (vAnt > 0.5 && v < 0.15) { ev -= 2.6; polvo(3, 0.6); }
      vAnt = v;
      /* giro: se ladea hacia la curva (banking); si gira muy fuerte, polvo */
      const r = g.rotation.y, w = rotAnt === null ? 0 : Math.atan2(Math.sin(r - rotAnt), Math.cos(r - rotAnt)) / Math.max(dt, 1e-3); rotAnt = r;
      if (Math.abs(w) > 5 && v > 0.8 && Math.random() < dt * 8) polvo(1, 0.8);
      ladeo += (Math.max(-0.22, Math.min(0.22, -w * v * 0.035)) - ladeo) * Math.min(1, dt * 6);
      incl += (Math.max(-0.12, Math.min(0.2, v * 0.045 + ac * 0.02)) - incl) * Math.min(1, dt * 5);
      ev += (-90 * e - 9 * ev) * dt; e += ev * dt; e = Math.max(-0.22, Math.min(0.22, e));
      const bote = v > 0.3 ? Math.abs(Math.sin(camina.time / camina.getClip().duration * Math.PI * 2)) * 0.035 * Math.min(1, v / natural) : 0;
      cuerpo.scale.set(1 - e * 0.5, 1 + e + bote * 0.6, 1 - e * 0.5); cuerpo.position.y = bote * 0.6; cuerpo.rotation.set(incl, 0, ladeo, 'YXZ');
      som.scale.setScalar(1 - bote * 2);
      mz.update(dt);
      /* mira hacia el objeto que va a ver (gira la cabeza encima de la animación) */
      let meta = 0; if (p.mirar && v < 0.6) { const d = Math.atan2(p.mirar[0] - g.position.x, p.mirar[2] - g.position.z) - p.giro; meta = Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(d), Math.cos(d)))); }
      mira += (meta - mira) * Math.min(1, dt * 4);
      if (cab && Math.abs(mira) > 0.002) { cab.getWorldQuaternion(q1); qy.setFromAxisAngle(arriba, mira); cab.parent.getWorldQuaternion(q2).invert(); cab.quaternion.copy(q2.multiply(qy.multiply(q1))); }
      /* parpadeo cada 2 a 5 segundos (a veces doble) */
      parp -= dt; if (parp < 0) { parpT = 0; parp = Math.random() < 0.2 ? 0.25 : 2 + Math.random() * 3; }
      let cierre = 0; if (parpT >= 0) { parpT += dt; cierre = parpT < 0.07 ? parpT / 0.07 : parpT < 0.15 ? 1 - (parpT - 0.07) / 0.08 : 0; if (parpT >= 0.15) parpT = -1; }
      ojos.forEach(o => { o.morphTargetInfluences[o.morphTargetDictionary.parpadeo] = cierre; });
    };
    p.listo = true; g.visible = true;
  }, undefined, () => { p.fallo = true; });
  const viejo = p;
  /* el polvo se anima aunque el modelo no haya cargado */
  const cuadroPolvo = dt => { for (let i = nubes.length - 1; i >= 0; i--) { const s = nubes[i], u = s.userData; u.vida += dt; const f = u.vida / u.dura;
    if (f >= 1) { esc.remove(s); s.material.dispose(); nubes.splice(i, 1); continue; } s.position.addScaledVector(u.v, dt); u.v.multiplyScalar(Math.pow(0.15, dt)); s.scale.setScalar(u.t0 + f * 0.35); s.material.opacity = 0.85 * (1 - f) * (1 - f); } };
  return new Proxy(viejo, { get(t, k) { if (k === 'cuadro') return (dt, v) => { cuadroPolvo(dt); t.cuadro(dt, v); }; return t[k]; }, set(t, k, val) { t[k] = val; return true; } });
}

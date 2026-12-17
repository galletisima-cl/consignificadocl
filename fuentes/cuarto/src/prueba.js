/* ---------- Modo prueba: un regalo que vive solo en este navegador (sin registrarse y sin servidor) ----------
   Se entra desde /amor/prueba/. Todo lo que el editor y el cuarto le piden a /api/regalo para el código PRUEBA
   se contesta aquí: los datos van en localStorage y las fotos, videos y audios en IndexedDB.
   Los regalos reales no pasan por aquí (solo se intercepta el código "modo-prueba"). */
export const PRUEBA = 'modo-prueba', PRUEBA_ID = 'prueba-local', PRUEBA_TOKEN = 's.prueba';
/* 12 dic: borrador sin cuenta. Quien llega a «Crear mi regalo» arma su regalo sin registrarse: todo vive en este navegador
   (igual que el modo prueba, pero con su propio espacio). Los datos se piden recién al activarlo o al tocar «Guardar mi avance»;
   ahí se crea la cuenta y el borrador se sube al servidor (ver pasarBorrador). Hasta entonces no nos llega nada. */
export const BORRADOR = 'borrador', BORRADOR_ID = 'borrador-local', BORRADOR_TOKEN = 's.borrador';
const MODOS = {
  [PRUEBA]: { slug: PRUEBA, id: PRUEBA_ID, token: PRUEBA_TOKEN, LS: 'cs-prueba', pref: 'prueba' },
  [BORRADOR]: { slug: BORRADOR, id: BORRADOR_ID, token: BORRADOR_TOKEN, LS: 'cs-borrador', pref: 'borrador', borrador: true },
};
let LS = 'cs-prueba'; /* espacio del modo que atiende la petición en curso */

export const SEMILLA = () => ({
  tipo: 'amor', de: 'Pedro', para: 'Ana', fecha: '2024-02-14', tema: 'pasion', wrapped: true, temporada: '',
  carta: 'Ana:\n\nEste es un regalo de prueba. Cambia esta carta desde el editor y mira cómo queda en el cuarto.\n\nCon cariño,\nPedro',
  mensajes: ['Me encanta cómo te ríes.', 'Gracias por acompañarme siempre.', 'Eres mi persona favorita.', 'Contigo todo es más fácil.', 'Quiero muchos años más contigo.'],
  qs: [{ q: '¿Dónde fue nuestra primera cita?', ops: ['En la playa', 'En el cine', 'En un café', 'En un parque'], ok: 2 }],
  final: 'Gracias por probar el regalo. Ahora se abre la cabina telefónica: desde ahí quien recibe le responde a quien regala.',
  citas: ['Picnic en el parque', 'Ver el atardecer en la playa', 'Cocinar juntos'],
  fotos: [], razones: [], canciones: [], apagadas: [], ocultas: [], tl: [],
  cielo: { on: true, pais: 'Chile', region: 'Metropolitana de Santiago', ciudad: 'Santiago', f: '2024-02-14', h: '22:00' },
});
const leer = () => { try { return JSON.parse(localStorage.getItem(LS)) || null; } catch (e) { return null; } };
const escribir = e => { try { localStorage.setItem(LS, JSON.stringify(e)); } catch (err) { throw new Error('El navegador no tiene espacio para guardar la prueba'); } };
const estado = (M = MODOS[PRUEBA]) => { let e = leer(); if (!e) { e = { datos: M.borrador ? SEMILLA_BORRADOR() : SEMILLA(), cabina: [], abierto: null, creado: new Date().toISOString() }; escribir(e); } return e; };
/* borrador: parte vacío, con lo mismo con que partía el registro (tipo Amor; se cambia en la lámina «Para quién es») */
const SEMILLA_BORRADOR = () => ({
  tipo: 'amor', de: '', para: '', tema: 'pasion', fondo: 'corazones', wrapped: true, temporada: '',
  citas: ['Picnic al atardecer', 'Ver las estrellas lejos de la ciudad', 'Cocinar juntos una receta nueva'],
  ruleta: { on: true, items: ['Un masaje de 15 minutos', 'Desayuno en la cama', 'Tú eliges la película', 'Cena que tú elijas', 'Un día sin lavar la loza', 'Salida sorpresa'] },
  final: 'Estos juegos son para los dos y muy pronto vamos a poder jugarlos juntos. Te amo.', qs: [], fotos: [], razones: [], canciones: [], apagadas: [], ocultas: [], tl: [], mensajes: [],
  cielo: { on: false, pais: 'Chile', region: 'Metropolitana de Santiago', ciudad: 'Santiago', f: '', h: '22:00' },
});
/* para pasar el borrador a una cuenta: datos, archivos (blob por ruta) y borrar todo al terminar */
export const leerBorrador = async () => {
  LS = MODOS[BORRADOR].LS; const e = leer(); if (!e) return null;
  const rutas = []; await recorrer(e.datos, async x => { if (String(x).startsWith('borrador/')) rutas.push(x); return x; });
  const archivos = {}; for (const r of rutas) { LS = MODOS[BORRADOR].LS; const b = await idb('readonly', s => s.get(r)).catch(() => null); if (b) archivos[r] = b; }
  return { datos: e.datos, archivos };
};
export const borrarBorrador = async () => {
  try { localStorage.removeItem(MODOS[BORRADOR].LS); } catch (e) {}
  try { indexedDB.deleteDatabase(MODOS[BORRADOR].LS); } catch (e) {}
};
export const hayBorrador = () => { try { const e = JSON.parse(localStorage.getItem(MODOS[BORRADOR].LS)); return !!e; } catch (e) { return false; } };
/* 17 dic: ¿el regalo ya tiene contenido propio? (para partir por el inicio corto y para mostrar la caja de pago) */
export const tieneAlgo = d => !!d && !!((d.fotos || []).length || (d.razones || []).length || String(d.carta || '').trim() || (d.mensajes || []).some(x => String((x && x.t) || x || '').trim()) || (d.canciones || []).some(Boolean) || d.cancion || d.voz || d.video);
export const borradorVacio = () => { try { const e = JSON.parse(localStorage.getItem(MODOS[BORRADOR].LS)); return !tieneAlgo(e && e.datos); } catch (x) { return true; } };
const rand = () => Math.random().toString(16).slice(2, 14).padEnd(12, '0');

/* archivos en IndexedDB; en pantalla se usan como blob: URLs y se guardan con su ruta */
const db = () => new Promise((ok, mal) => { const r = indexedDB.open(LS, 1); r.onupgradeneeded = () => r.result.createObjectStore('archivos'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
const idb = async (modo, fn) => { const d = await db(); return new Promise((ok, mal) => { const t = d.transaction('archivos', modo), s = t.objectStore('archivos'), r = fn(s); t.oncomplete = () => ok(r && r.result); t.onerror = () => mal(t.error); }); };
const URLS = new Map(), RUTAS = new Map(); /* ruta → blob: URL y al revés */
/* 17 dic: el editor lo usa para mostrar las fotos del borrador en la maqueta del cuadro */
export const urlDe = ruta => aUrl(ruta);
const aUrl = async ruta => {
  if (!ruta || URLS.has(ruta)) return URLS.get(ruta) || ruta;
  const b = await idb('readonly', s => s.get(ruta)).catch(() => null);
  if (!b) return ruta;
  const u = URL.createObjectURL(b); URLS.set(ruta, u); RUTAS.set(u, ruta); return u;
};
/* recorre los datos y cambia ruta/mini (fotos, voz, video, razones) entre ruta guardada y URL de pantalla */
const recorrer = async (v, f) => {
  if (Array.isArray(v)) return Promise.all(v.map(x => recorrer(x, f)));
  if (!v || typeof v !== 'object') return v;
  const o = {};
  for (const [k, x] of Object.entries(v)) o[k] = (k === 'ruta' || k === 'mini') && typeof x === 'string' ? await f(x) : await recorrer(x, f);
  return o;
};
const conUrls = d => recorrer(d, aUrl);
const sinUrls = d => recorrer(d, async x => RUTAS.get(x) || x);

const resp = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'Content-Type': 'application/json' } });
const publico = d => Object.fromEntries(Object.entries(d).filter(([k]) => k[0] !== '_'));

async function atender(url, opt, M) {
  const u = new URL(url, location.href), metodo = (opt && opt.method || 'GET').toUpperCase();
  LS = M.LS;
  if (u.protocol === 'prueba-subida:') { await idb('readwrite', s => s.put(opt.body, decodeURIComponent(u.pathname))); return resp({ ok: true }); }
  const e = estado(M);
  if (metodo === 'GET' && u.searchParams.has('precio')) return fetchReal(url, opt); /* precios y códigos de descuento: los de verdad */
  if (metodo === 'GET') {
    const de = !!(opt && opt.headers && (opt.headers['X-Sesion'] || opt.headers['x-sesion']));
    /* borrador: el precio de verdad (el del servidor), para que lo que ve sea lo que paga */
    const precioReal = M.borrador ? await fetchReal('/api/regalo?precio=1').then(r => r.ok ? r.json() : null).catch(() => null) : null;
    if (u.searchParams.get('id')) return resp({ id: M.id, slug: M.slug, borrador: !!M.borrador, datos: await conUrls(publico(e.datos)), base: '', perfil: { email: '', off: false, conClave: true, paraClave: false }, gadget: false, envio: null, despacho: null, /* gadget: próximamente (2ª etapa) */
      /* 8 dic: en el modo prueba el pago se simula (no pasa por Webpay) */
      pago: { necesita: !e.pagado, pagado: !!e.pagado }, abierto: !!e.abierto, precio: precioReal || (Date.now() <= Date.parse('2026-12-31T23:59:59-03:00') ? { monto: 4990, normal: 24990, oferta: { nombre: 'Oferta de Navidad', hasta: '2026-12-31T23:59:59-03:00' } } : { monto: 24990, normal: 24990, oferta: null }) });
    const ab = e.abierto;
    return resp({ slug: M.slug, datos: await conUrls(publico(e.datos)), base: '', soy: de ? 'de' : null, protegido: false, abierto: !!ab, juegos: !!(ab && ab.juegos), cabina: !!(ab && ab.cabina), nuevas: de ? e.cabina.filter(x => !x.visto).length : undefined });
  }
  const b = JSON.parse(opt.body || '{}'), de = b.s === M.token || b.token === M.token;
  switch (b.accion) {
    case 'entrar': return resp({ id: M.id, slug: M.slug, token: M.token });
    case 'guardar': { const priv = Object.fromEntries(Object.entries(e.datos).filter(([k]) => k[0] === '_')); e.datos = Object.assign(await sinUrls(b.datos), priv, { cuaderno: e.datos.cuaderno }); escribir(e); return resp({ ok: true, peso: 0 }); }
    case 'subir': { const ruta = M.pref + '/' + String(b.clase || 'archivo').replace(/[^a-z]/g, '') + '-' + rand(); return resp({ ruta, subida: 'prueba-subida:' + encodeURIComponent(ruta) }); }
    case 'borrar': { for (const r of b.rutas || []) await idb('readwrite', s => s.delete(r)).catch(() => {}); return resp({ ok: true }); }
    case 'perfil': return resp({ error: M.borrador ? 'Todavía no tienes cuenta: guarda tu regalo con tu correo para crearla.' : 'En el modo prueba no hay cuenta que cambiar' }, 400);
    case 'abierto': { if (de) return resp({ abierto: !!e.abierto }); e.abierto = Object.assign({ at: Date.now() }, e.abierto || {}, b.juegos ? { juegos: true } : {}, b.cabina ? { cabina: true } : {}); escribir(e); return resp({ abierto: true, juegos: !!e.abierto.juegos, cabina: !!e.abierto.cabina }); }
    case 'cuaderno': {
      const op = b.op || {}; let cu = Array.isArray(e.datos.cuaderno) ? e.datos.cuaderno : (e.datos.citas || []).map(t => ({ id: rand().slice(0, 8), t, e: 'p', f: '', n: '' }));
      const i = cu.findIndex(c => c.id === op.id);
      if (op.tipo === 'agregar') { if (!String(op.t || '').trim()) return resp({ error: 'Escribe la cita' }, 400); cu.push({ id: rand().slice(0, 8), t: String(op.t).trim().slice(0, 80), e: 'p', f: op.f || '', n: '' }); }
      else if (op.tipo === 'editar' && i >= 0) { const c = op.cambios || {}; cu[i] = Object.assign({}, cu[i], ['e', 'f', 'n'].reduce((o, k) => (k in c ? (o[k] = c[k], o) : o), {})); }
      else if (op.tipo === 'borrar' && i >= 0) cu.splice(i, 1);
      else if (op.tipo !== 'leer') return resp({ error: 'Esa cita ya no existe' }, 400);
      e.datos.cuaderno = cu; escribir(e); return resp({ cuaderno: cu });
    }
    case 'cabina': {
      if (b.op === 'subir') { if (de) return resp({ error: 'La cabina es para quien recibe el regalo' }, 403); const ruta = M.pref + '/' + (b.clase === 'voz' ? 'voz' : 'foto') + '-' + rand(); return resp({ ruta, subida: 'prueba-subida:' + encodeURIComponent(ruta) }); }
      if (b.op === 'enviar') { if (de) return resp({ error: 'La cabina es para quien recibe el regalo' }, 403); e.cabina.push({ id: rand().slice(0, 8), k: b.k, t: String(b.t || ''), ruta: b.ruta || '', at: Date.now(), visto: false }); escribir(e); return resp({ ok: true, n: e.cabina.length }); }
      if (b.op === 'visto') { e.cabina = e.cabina.map(x => Object.assign({}, x, { visto: true })); escribir(e); return resp({ ok: true }); }
      if (!de) return resp({ n: e.cabina.length, max: 30, enviados: e.cabina.map(x => ({ k: x.k, at: x.at })) });
      const items = []; for (const x of e.cabina.slice().reverse()) items.push({ id: x.id, k: x.k, t: x.t, at: x.at, visto: x.visto, url: x.ruta ? await aUrl(x.ruta) : '' });
      return resp({ n: e.cabina.length, max: 30, items });
    }
    /* 7 dic: juegos de la consola (igual que el servidor, pero en este navegador). Con «PRUEBA ⇄» se cambia de rol y se responde como el otro */
    case 'preguntas': {
      const pr = Object.assign({ de: {}, para: {} }, e.datos._preguntas || {});
      if (b.op === 'leer') return resp({ resp: pr });
      const q = de ? 'de' : (b.quien === 'de' || b.quien === 'para' ? b.quien : ''); if (!q) return resp({ error: 'Falta saber quién eres' }, 400);
      if (!pr[q][b.cat]) { pr[q] = Object.assign({}, pr[q], { [b.cat]: (b.resp || []).map(x => Math.round(+x)) }); e.datos._preguntas = pr; escribir(e); }
      return resp({ resp: pr });
    }
    case 'record': {
      const rc = Object.assign({ de: {}, para: {} }, e.datos._records || {});
      if (b.op === 'leer') return resp({ records: rc });
      const q = de ? 'de' : (b.quien === 'de' || b.quien === 'para' ? b.quien : ''); if (!q) return resp({ error: 'Falta saber quién eres' }, 400);
      const menos = b.juego === 'puzzle', v = Math.round(+b.valor), ant = rc[q][b.juego];
      if (ant != null && (menos ? v >= ant : v <= ant)) return resp({ records: rc, mejor: false });
      rc[q] = Object.assign({}, rc[q], { [b.juego]: v }); e.datos._records = rc; escribir(e); return resp({ records: rc, mejor: true });
    }
    case 'prefieres': {
      const lista = (e.datos._prefieres || []).slice();
      if (b.op === 'leer') return resp({ lista });
      const q = de ? 'de' : (b.quien === 'de' || b.quien === 'para' ? b.quien : ''); if (!q) return resp({ error: 'Falta saber quién eres' }, 400);
      if (b.op === 'enviar') {
        if (lista.some(x => x.k === b.k && x.de === q && x.adivina == null)) return resp({ error: 'Ya le mandaste esa pregunta' }, 409);
        lista.push({ id: rand().slice(0, 4), k: b.k, de: q, elige: b.elige, adivina: null, at: Date.now() });
      } else if (b.op === 'adivinar') {
        const it = lista.find(x => x.id === String(b.id || '')); if (!it || it.de === q) return resp({ error: 'Esa pregunta no es para ti' }, 400);
        if (it.adivina == null) Object.assign(it, { adivina: b.adivina, atR: Date.now() });
      }
      e.datos._prefieres = lista; escribir(e); return resp({ lista });
    }
    case 'envio': { const v = b.envio || {}; if (!v.nombre || !v.region || !v.comuna || !v.calle || !v.numero) return resp({ error: 'Completa la dirección' }, 400); e.envio = Object.assign({}, v, { at: new Date().toISOString() }); escribir(e); return resp({ envio: e.envio }); }
    case 'pago': { if (M.borrador) return resp({ error: 'Para activarlo, primero guarda tu regalo con tu correo.', borrador: true }, 409); let gratis = false; if (b.codigo) { const r = await fetchReal('/api/regalo?precio=1&codigo=' + encodeURIComponent(b.codigo)); const j = await r.json().catch(() => ({})); if (!r.ok) return resp({ error: j.error || 'Ese código de descuento no existe o ya venció.' }, 404); gratis = j.monto === 0; } e.pagado = true; escribir(e); return resp({ simulado: true, gratis }); } /* 12 dic: un código gratis no se gasta en el modo prueba */
    default: return resp({ ok: true });
  }
}

/* ¿esta petición es del regalo de prueba? */
/* ¿de qué modo local es esta petición (prueba o borrador)? null si va al servidor */
const modoDe = (url, opt) => {
  const s = String(url && url.url || url);
  if (s.startsWith('prueba-subida:')) return decodeURIComponent(s.slice('prueba-subida:'.length)).startsWith('borrador/') ? MODOS[BORRADOR] : MODOS[PRUEBA];
  if (!/\/api\/regalo(\?|$)/.test(s.replace(location.origin, ''))) return null;
  const u = new URL(s, location.href);
  for (const M of Object.values(MODOS)) if (u.searchParams.get('r') === M.slug || u.searchParams.get('id') === M.id) return M;
  try { const b = JSON.parse(opt && opt.body || '{}'); for (const M of Object.values(MODOS)) if (b.r === M.slug || b.id === M.id) return M; } catch (e) {}
  return null;
};
const fetchReal = window.fetch.bind(window);
window.fetch = (url, opt) => { const M = modoDe(url, opt); return M ? atender(String(url && url.url || url), opt, M).catch(e => resp({ error: e.message || 'Error en el modo prueba' }, 500)) : fetchReal(url, opt); };

/* cinta "Modo prueba" arriba, con salida a /amor/prueba/ */
export const enPrueba = () => {
  const p = new URLSearchParams(location.search);
  if (p.get('r') === PRUEBA) return true;
  if (location.pathname.startsWith('/amor/crear')) { try { const s = JSON.parse(localStorage.getItem('amor_ed')); return !!s && s.slug === PRUEBA; } catch (e) { return false; } }
  return false;
};
if (enPrueba() && !p0()) {
  try { window.__sinEfectos = localStorage.getItem('amor-sin-efectos') === '1'; } catch (x) {}
  /* 5 dic: controles de prueba chicos y en la esquina de abajo a la izquierda, para que no tapen el cuarto ni los avisos */
  const pon = () => {
    const ed = location.pathname.startsWith('/amor/crear');
    const caja = document.createElement('div'); caja.className = 'cinta-prueba';
    caja.setAttribute('style', 'position:fixed;left:8px;bottom:' + (ed ? 'calc(86px + env(safe-area-inset-bottom))' : 'max(6px,env(safe-area-inset-bottom))') + ';z-index:9999;display:flex;gap:4px;opacity:.88');
    const chip = 'padding:4px 8px;border:0;border-radius:999px;font:800 9.5px/1.2 Mulish,system-ui,sans-serif;letter-spacing:.04em;text-decoration:none;box-shadow:0 3px 8px rgba(0,0,0,.2);white-space:nowrap;-webkit-tap-highlight-color:transparent;cursor:pointer';
    const a = document.createElement('a'); a.href = '/amor/prueba/'; a.textContent = 'PRUEBA ⇄'; a.title = 'Modo prueba: solo en este celular. Toca para cambiar de rol';
    a.setAttribute('style', chip + ';background:#2B1B36;color:#FFD9A8'); caja.appendChild(a);
    /* en el cuarto: ver con o sin los efectos de luz (brillo, viñeta, grano); se recuerda en este celular */
    if (location.pathname.startsWith('/amor/cuarto')) {
      const e = document.createElement('button'); e.type = 'button'; e.className = 'efectos-prueba'; e.title = 'Efectos de luz';
      const pinta = () => { const sin = !!window.__sinEfectos; e.textContent = sin ? '✨ no' : '✨ sí'; e.style.background = sin ? '#C9C4BD' : '#2B1B36'; e.style.color = sin ? '#2B1B36' : '#FFD9A8'; };
      e.setAttribute('style', chip);
      e.addEventListener('click', ev => { ev.stopPropagation(); window.__sinEfectos = !window.__sinEfectos; try { localStorage.setItem('amor-sin-efectos', window.__sinEfectos ? '1' : '0'); } catch (x) {} pinta(); });
      pinta(); caja.appendChild(e);
    }
    document.body.appendChild(caja);
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', pon) : pon();
}
function p0() { return new URLSearchParams(location.search).has('vista') || new URLSearchParams(location.search).has('fondo'); }

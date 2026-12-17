import { PAISES, REGIONES_CL, lugarDe } from './lugares.js';
import { PRUEBA, BORRADOR, BORRADOR_ID, BORRADOR_TOKEN, leerBorrador, borrarBorrador, hayBorrador, borradorVacio, tieneAlgo, urlDe } from './prueba.js'; /* modo prueba y borrador sin cuenta: viven solo en este navegador */
// Editor del regalo (quien regala) en React: /amor/crear/
// Cada sección es un objeto del cuarto 3D. A la derecha (o en "Vista previa" en el celular) el cuarto real con marca de agua.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Respuestas } from './respuestas.jsx';
import { abrirJuego, cerrarJuego } from './juegos.js';
import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import { MotionConfig, motion, AnimatePresence } from 'motion/react';
import qrcode from 'qrcode-generator';
import { PLANTILLAS_CARTA, armarPlantilla } from './plantillas-carta.js';
import { Ico } from './iconos.jsx';
import { Lacre, estiloPapel } from './papel.jsx';
import { foto as sonidoFoto } from './sonidos.js';
import { SENTIDO, CATEGORIAS, opcionesDe, regaloDe, constelacionesDe, sentidoValido } from './sentido-datos.js';

const API = '/api/regalo';
/* cambio de perfil o ambiente: inmediato. Antes usaba View Transitions (foto de toda la página + fundido de 450 ms),
   pero con tanto vidrio desenfocado el celular tardaba en sacar la foto y el cambio se sentía con retraso. */
const cambiarPerfil = fn => fn();
/* El tipo ya no se elige al registrar (parte como Amor): al cambiarlo aquí se ajustan el fondo, el tema y los textos de partida
   que nadie ha tocado (mensaje final, preguntas y premios de la ruleta). Lo que quien regala ya escribió no se cambia. */
const FINALES = { amor: 'Estos juegos son para los dos y muy pronto vamos a poder jugarlos juntos. Te amo.', familia: 'Estos juegos son para los dos y muy pronto vamos a poder jugarlos juntos.', amistad: 'Estos juegos son para los dos y muy pronto los vamos a jugar en equipo. ¡Cuento contigo!' };
const PREG0 = {
  amor: [],
  familia: [{ q: '¿Cuál es mi comida favorita?', ops: ['', '', '', ''], ok: 0 }, { q: '¿A dónde fue nuestro viaje familiar favorito?', ops: ['', '', '', ''], ok: 0 }],
  amistad: [{ q: '¿Quién llega siempre tarde?', ops: ['Yo', 'Tú', 'Los dos', 'Nadie (mentira)'], ok: 0 }, { q: 'Si nos perdemos en el bosque, ¿quién sobrevive?', ops: ['Yo', 'Tú', 'Ninguno', 'El que tenga batería'], ok: 0 }],
};
const PREMIOS = {
  amor: ['Un masaje de 15 minutos', 'Desayuno en la cama', 'Tú eliges la película', 'Cena que tú elijas', 'Un día sin lavar la loza', 'Salida sorpresa'],
  familia: ['Un abrazo de un minuto', 'Tú eliges el almuerzo del domingo', 'Te libro de una tarea de la casa', 'Helado a elección', 'Tú eliges la película', 'Una tarde solo para los dos'],
  amistad: ['Te invito un café', 'Tú eliges el panorama', 'Te debo un favor gigante', 'Yo pago las papas fritas', 'Tú eliges la serie', 'Una salida sorpresa'],
};
const igual = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || []);
function conTipo(d, k) {
  const antes = d.tipo || 'amor', n = { ...d, tipo: k, fondo: { amor: 'corazones', familia: 'coronas', amistad: 'copas' }[k], tema: { amor: 'pasion', familia: 'vintage', amistad: 'pastel' }[k] };
  if (k === 'familia') { n.rolDe = d.rolDe || 'hijo'; n.rolPara = d.rolPara || 'madre'; }
  if (k === antes) return n;
  if (!(d.final || '').trim() || Object.values(FINALES).includes(d.final)) n.final = FINALES[k];
  if (!(d.qs || []).length || igual((d.qs || []).map(x => x.q), PREG0[antes].map(x => x.q))) n.qs = PREG0[k].map(x => ({ ...x, ops: [...x.ops] }));
  if (d.ruleta && igual(d.ruleta.items, PREMIOS[antes])) n.ruleta = { ...d.ruleta, items: [...PREMIOS[k]], on: k === 'amor' };
  return n;
}
/* color de la barra del navegador y del fondo del documento según el perfil */
const BASE_PERFIL = { '': '#2B1B36', amor: '#14040C', familia: '#F1E8D9', amistad: '#FFF8FB' };
/* Figuras que flotan en el fondo: por perfil (Amor corazones, Familia coronas, Amistad copas) o por temporada (Navidad arbolitos, Verano soles).
   Formas en un cuadro de -10 a 10 (las mismas del regalo anterior). */
const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const rayos = Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), q = Math.cos(a + 1.571) * .9, w = Math.sin(a + 1.571) * .9;
  return `M${(c * 5.6 + q).toFixed(2)} ${(s * 5.6 + w).toFixed(2)}L${(c * 9).toFixed(2)} ${(s * 9).toFixed(2)}L${(c * 5.6 - q).toFixed(2)} ${(s * 5.6 - w).toFixed(2)}z`; }).join('');
const FIGS = {
  amor: ['M0 8C-9 1-9-6-4-7c2 0 3 1 4 3 1-2 2-3 4-3 5 1 5 8-4 15z'],
  familia: ['M-8 6V-4l4 4 4-7 4 7 4-4V6zM-8 7.2h16v1.8h-16z', 'M-8 6l-1-9 5 4 4-6 4 6 5-4-1 9z' + circ(-9, -3, 1.7) + circ(0, -6, 1.7) + circ(9, -3, 1.7) + 'M-8 7.2h16v1.8h-16z'],
  amistad: ['M-6-7h12v4c0 4.5-2.7 7-5 7.5V6h3.5v2.5h-9V6H-1V4.5C-3.3 4-6 1.5-6-3zM-6-6h-3.5c0 4.2 2 6.2 4.2 6.3l-.4-1.8C-7.2-1.8-7.8-3.2-7.9-4.5H-6zM6-6h3.5c0 4.2-2 6.2-4.2 6.3l.4-1.8C7.2-1.8 7.8-3.2 7.9-4.5H6z'],
  navidad: ['M0-9l6 7H3l5 6H2v3h-4v-3h-6l5-6h-3z'],
  verano: [circ(0, 0, 4.4) + rayos],
};
/* posiciones fijas (no cambian en cada render): columna, tamaño, duración y desfase */
const POS_FIG = Array.from({ length: 14 }, (_, i) => ({ x: (i * 41 + 7) % 96, s: 18 + (i * 13) % 26, d: 16 + (i * 7) % 14, r: ((i * 29) % 40) - 20, del: -((i * 3.7) % 26) }));
function Figuras({ tipo, temporada }) {
  const k = temporada || tipo; const formas = FIGS[k];
  if (!formas) return null;
  return (
    <span className={'figuras f-' + k} aria-hidden="true">
      {POS_FIG.map((p, i) => (
        <svg key={k + i} viewBox="-10 -10 20 20" width={p.s} height={p.s} style={{ left: p.x + '%', '--d': p.d + 's', '--del': p.del + 's', '--r': p.r + 'deg' }}>
          <path d={formas[i % formas.length]} />
        </svg>
      ))}
    </span>
  );
}
/* destellos del fondo: posiciones fijas (no cambian en cada render) */
const DESTELLOS = Array.from({ length: 14 }, (_, i) => ({ left: ((i * 37 + 11) % 97) + '%', top: ((i * 53 + 7) % 93) + '%', animationDelay: ((i * 0.47) % 3.6).toFixed(2) + 's', scale: String(0.5 + ((i * 13) % 7) / 10) }));
const CUOTA = 15 * 1048576;
const api = async body => {
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error || 'Error ' + r.status) + (j.motivo ? ' · Detalle: ' + j.motivo : ''));
  return j;
};
const store = {
  get() { try { return JSON.parse(localStorage.getItem('amor_ed')); } catch (e) { return null; } },
  set(v) { try { v ? localStorage.setItem('amor_ed', JSON.stringify(v)) : localStorage.removeItem('amor_ed'); } catch (e) {} },
};
const esBorrador = ses => !!ses && ses.slug === BORRADOR;
/* Medición. «Empezó su regalo» (RegaloEmpezado en Meta, regalo_empezado en GA4) = la primera vez que alguien arma algo, una vez por navegador.
   16 dic: «Registro» (CompleteRegistration / sign_up) = solo cuando guarda con su correo y la cuenta queda creada, una vez por regalo
   (antes se contaba con el primer cambio del borrador y Meta buscaba curiosos). «Compra» (Purchase / purchase) = cuando Webpay aprueba la activación, con el monto pagado, una vez por regalo.
   Si se activó con un código de regalo gratis (monto 0) no se manda «Compra»: no es una venta.
   Sin nombre, correo ni teléfono (ver pixel.js y los términos). */
const px = (fn) => { try { fn(); } catch (e) {} };
/* pixel.js carga en paralelo: se espera hasta 8 s a que esté listo; la marca de «ya contado» se pone solo al enviar */
const conPixel = (fn, n = 0) => { if (window.fbq || window.gtag) fn(); else if (n < 16) setTimeout(() => conPixel(fn, n + 1), 500); };
const yaVa = k => { try { if (localStorage.getItem(k)) return true; localStorage.setItem(k, '1'); return false; } catch (e) { return true; } };
function marcarArmo() {
  try { if (localStorage.getItem('cs_px_armo')) return; } catch (e) { return; }
  conPixel(() => {
    if (yaVa('cs_px_armo')) return;
    px(() => window.fbq && window.fbq('trackCustom', 'RegaloEmpezado'));
    px(() => window.gtag && window.gtag('event', 'regalo_empezado'));
  });
}
function marcarRegistro(slug) {
  if (!slug || slug === PRUEBA || slug === BORRADOR) return;
  const k = 'cs_px_registro_' + slug;
  try { if (localStorage.getItem(k)) return; } catch (e) { return; }
  conPixel(() => {
    if (yaVa(k)) return;
    px(() => window.fbq && window.fbq('track', 'CompleteRegistration', { content_name: 'Guardó su regalo con correo', status: true }));
    px(() => window.gtag && window.gtag('event', 'sign_up', { method: 'Guardó su regalo con correo' }));
  });
}
/* 13 dic: «Pago iniciado» (InitiateCheckout / begin_checkout) = cuando sale hacia Webpay con un monto mayor que 0,
   una vez por regalo, para que Meta sepa quién llegó a pagar aunque no termine. Sin datos personales. */
function marcarPagoIniciado(slug, monto) {
  const value = +monto || 0;
  if (!slug || slug === PRUEBA || slug === BORRADOR || !(value > 0)) return;
  const k = 'cs_px_pago_' + slug;
  try { if (localStorage.getItem(k)) return; } catch (e) { return; }
  conPixel(() => {
    if (yaVa(k)) return;
    px(() => window.fbq && window.fbq('track', 'InitiateCheckout', { value, currency: 'CLP', num_items: 1, content_name: 'Activación del regalo digital' }));
    px(() => window.gtag && window.gtag('event', 'begin_checkout', { value, currency: 'CLP', items: [{ item_name: 'Activación del regalo digital', price: value, quantity: 1 }] }));
  });
}
function marcarCompra(slug, pago) {
  if (!slug || slug === PRUEBA || slug === BORRADOR || !pago || !pago.pagado || !(+pago.monto > 0)) return;
  const k = 'cs_px_compra_' + slug;
  try { if (localStorage.getItem(k)) return; } catch (e) { return; }
  const value = Math.max(0, +pago.monto || 0), id = 'act-' + (Date.parse(pago.at || '') || Date.now());
  conPixel(() => {
    if (yaVa(k)) return;
    px(() => window.fbq && window.fbq('track', 'Purchase', { value, currency: 'CLP', content_name: 'Activación del regalo digital' }, { eventID: id }));
    px(() => window.gtag && window.gtag('event', 'purchase', { transaction_id: id, value, currency: 'CLP', items: [{ item_name: 'Activación del regalo digital', price: value, quantity: 1 }] }));
  });
}
/* Pasa el borrador de este navegador a una cuenta nueva: crea la cuenta, sube las fotos, voz y video, y guarda el regalo.
   Si algo falla a medio camino, lo ya hecho queda anotado en «cs-borrador-cuenta» y el reintento sigue desde ahí. */
const PASO_LS = 'cs-borrador-cuenta';
const cambiarRutas = (v, mapa) => Array.isArray(v) ? v.map(x => cambiarRutas(x, mapa)) : v && typeof v === 'object'
  ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'string' && Object.prototype.hasOwnProperty.call(mapa, x) ? mapa[x] : cambiarRutas(x, mapa)])) : v;
async function pasarBorrador(f, avisar) {
  const b = await leerBorrador();
  if (!b) throw new Error('No encontramos tu regalo en este celular.');
  const d = b.datos || {};
  let paso = null; try { paso = JSON.parse(localStorage.getItem(PASO_LS)); } catch (e) {}
  if (!paso || !paso.id) {
    avisar('Creando tu cuenta…');
    const sinArch = cambiarRutas(d, Object.fromEntries(Object.keys(b.archivos).map(r => [r, ''])));
    const j = await api({ accion: 'registrar', gratis: true, acepto: true, tipo: d.tipo || 'amor', rolDe: d.tipo === 'familia' ? d.rolDe || '' : '', rolPara: d.tipo === 'familia' ? d.rolPara || '' : '',
      pass: f.pass, de: { nombre: f.de, email: f.email, tel: f.telDe }, para: { nombre: f.para, tel: f.telPara }, datos: sinArch });
    paso = { id: j.id, token: j.token, slug: j.slug, mapa: {} };
    try { localStorage.setItem(PASO_LS, JSON.stringify(paso)); } catch (e) {}
    marcarArmo();
    marcarRegistro(j.slug);
  }
  const rutas = Object.keys(b.archivos).filter(r => !paso.mapa[r]);
  let n = Object.keys(b.archivos).length - rutas.length;
  for (const r of rutas) {
    avisar('Subiendo tus archivos (' + (++n) + ' de ' + Object.keys(b.archivos).length + ')…');
    const blob = b.archivos[r], tipo = (blob.type || '').split(';')[0], clase = (r.split('/')[1] || 'archivo').split('-')[0].replace(/[^a-z]/g, '') || 'archivo';
    const j = await api({ accion: 'subir', id: paso.id, token: paso.token, tipo, bytes: blob.size, clase });
    const st = await new Promise((ok, no) => {
      const x = new XMLHttpRequest(); x.open('PUT', j.subida); x.setRequestHeader('Content-Type', tipo); x.setRequestHeader('x-upsert', 'false');
      x.onload = () => ok(x.status); x.onerror = () => no(new Error('Se cortó la conexión. Revisa tu internet e intenta otra vez.')); x.send(blob);
    });
    if (st < 200 || st >= 300) throw new Error('La subida falló (' + st + '). Intenta otra vez.');
    paso.mapa[r] = j.ruta;
    try { localStorage.setItem(PASO_LS, JSON.stringify(paso)); } catch (e) {}
  }
  avisar('Guardando tu regalo…');
  const datos = cambiarRutas(Object.fromEntries(Object.entries(d).filter(([k]) => k[0] !== '_')), paso.mapa);
  /* nombres y WhatsApp: los del formulario, que acaban de escribir */
  Object.assign(datos, { de: f.de, para: f.para, telDe: f.telDe, telPara: f.telPara });
  await api({ accion: 'guardar', id: paso.id, token: paso.token, datos });
  const ses = { id: paso.id, token: paso.token, slug: paso.slug };
  store.set(ses);
  try { localStorage.removeItem(PASO_LS); } catch (e) {}
  await borrarBorrador();
  return ses;
}
/* Formulario para guardar el borrador con una cuenta (al activar o al tocar «Guardar mi avance») */
/* 13 dic: código de descuento en el registro. Si ya lo agregó en «Activar» (codigoListo), no se pide de nuevo: se muestra agregado.
   Si lo escribe aquí, se valida en el servidor (GET ?precio=1&codigo=) y queda en este celular (cs_codigo_<slug>, nunca en los datos públicos
   del regalo) para aplicarlo solo al activar. */
const CODIGO_LS = slug => 'cs_codigo_' + slug;
const guardarCodigo = (slug, c) => { try { c ? localStorage.setItem(CODIGO_LS(slug), c) : localStorage.removeItem(CODIGO_LS(slug)); } catch (e) {} };
const leerCodigo = slug => { try { return localStorage.getItem(CODIGO_LS(slug)) || ''; } catch (e) { return ''; } };
async function validarCodigo(c) {
  const r = await fetch(API + '?precio=1&codigo=' + encodeURIComponent(c)); const j = await r.json();
  if (!r.ok) throw new Error(j.error || 'Código no válido');
  return j;
}
function GuardarBorrador({ activar, alListo, codigoListo }) {
  const [f, setF] = useState({ de: '', email: '', telDe: '', para: '', telPara: '', pass: '', pass2: '', acepto: false });
  const [msg, setMsg] = useState(''), [env, setEnv] = useState(false), [usado, setUsado] = useState(false);
  const [verCod, setVerCod] = useState(false), [cod, setCod] = useState(''), [codOk, setCodOk] = useState(null), [msgCod, setMsgCod] = useState('');
  const aplicarCod = async () => { const c = cod.trim(); if (!c) return null; setMsgCod('Revisando…');
    try { const pr = await validarCodigo(c); const ok = { codigo: c, precio: pr }; setCodOk(ok); setMsgCod(''); return ok; }
    catch (err) { setCodOk(null); setMsgCod(/fetch|network/i.test(err.message) ? 'No se pudo revisar el código. Revisa tu internet.' : err.message); return false; } };
  useEffect(() => { leerBorrador().then(b => { const d = (b && b.datos) || {}; setF(x => ({ ...x, de: x.de || d.de || '', para: x.para || d.para || '', telPara: x.telPara || d.telPara || '', telDe: x.telDe || d.telDe || '' })); }).catch(() => {}); }, []);
  const c = k => e => setF(x => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const enviar = async e => {
    e.preventDefault(); setMsg(''); setUsado(false);
    if (f.pass !== f.pass2) { setMsg('Las contraseñas no coinciden.'); return; }
    if (!f.acepto) { setMsg('Para seguir, acepta los Términos y la Política de privacidad.'); return; }
    /* un código escrito y sin aplicar se revisa antes de seguir */
    let extra = codigoListo ? null : codOk;
    if (!codigoListo && !codOk && cod.trim()) { extra = await aplicarCod(); if (!extra) return; }
    setEnv(true);
    try { const ses = await pasarBorrador({ de: f.de.trim(), email: f.email.trim().toLowerCase(), telDe: f.telDe.trim(), para: f.para.trim(), telPara: f.telPara.trim(), pass: f.pass }, setMsg);
      const c = codigoListo || (extra && extra.codigo) || ''; if (c && ses.slug) guardarCodigo(ses.slug, c);
      await alListo(ses, extra); }
    catch (err) { setMsg(err.message); setUsado(/correo/i.test(err.message) && /regalo/i.test(err.message)); setEnv(false); }
  };
  return (<form className="guardar-borrador" onSubmit={enviar}>
    <p className="hint">{activar
      ? 'Antes de pagar, deja tus datos para guardar tu regalo en tu cuenta. Así no se pierde y puedes volver a editarlo desde cualquier celular.'
      : 'Hasta ahora tu regalo está guardado solo en este celular. Deja tus datos para guardarlo en tu cuenta y seguir desde cualquier celular. Es gratis.'}</p>
    <Campo label="Tu nombre"><input value={f.de} onChange={c('de')} required maxLength={40} autoComplete="given-name" /></Campo>
    <Campo label="Tu correo"><input value={f.email} onChange={c('email')} type="email" inputMode="email" required autoComplete="email" autoCapitalize="none" placeholder="tu@correo.cl" /></Campo>
    <Campo label="Tu WhatsApp (opcional)"><input value={f.telDe} onChange={c('telDe')} type="tel" inputMode="tel" placeholder="9 1234 5678" /></Campo>
    <Campo label="Nombre de quien recibe"><input value={f.para} onChange={c('para')} required maxLength={40} /></Campo>
    <Campo label="Su WhatsApp (opcional)" hint="Para que le mandes el regalo por WhatsApp con un toque. Nosotros no le escribimos."><input value={f.telPara} onChange={c('telPara')} type="tel" inputMode="tel" placeholder="9 1234 5678" /></Campo>
    <Campo label="Contraseña para editar (mínimo 6)"><Clave value={f.pass} onChange={c('pass')} required minLength={6} autoComplete="new-password" /></Campo>
    <Campo label="Repítela"><Clave value={f.pass2} onChange={c('pass2')} required minLength={6} autoComplete="new-password" /></Campo>
    {codigoListo
      ? <p className="codigo-listo"><span aria-hidden="true">🏷️</span><span>Código agregado: <b>{codigoListo}</b><small>Ya lo agregaste en Activar. Se aplica al pagar.</small></span></p>
      : codOk ? <p className="codigo-listo"><span aria-hidden="true">✓</span><span>Código agregado: <b>{codOk.codigo}</b><small>{codOk.precio && codOk.precio.descuento ? codOk.precio.descuento.nombre + (codOk.precio.monto === 0 ? ' · el regalo queda gratis' : ' · queda en $' + codOk.precio.monto.toLocaleString('es-CL')) : 'Se aplica al activar el regalo.'}</small></span>
          <button type="button" className="enlace" onClick={() => { setCodOk(null); setCod(''); setMsgCod(''); }}>Quitar</button></p>
      : !verCod ? <button type="button" className="enlace codigo-abrir" onClick={() => setVerCod(true)}>¿Tienes un código de descuento?</button>
      : <Campo label="Código de descuento (opcional)" hint="Se aplica cuando actives el regalo."><div className="codigo-fila">
          <input value={cod} onChange={e => { setCod(e.target.value.toUpperCase()); setMsgCod(''); }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); aplicarCod(); } }} placeholder="Escribe tu código" autoCapitalize="characters" autoComplete="off" autoFocus />
          <button type="button" className="boton chico claro" disabled={!cod.trim()} onClick={aplicarCod}>Aplicar</button></div></Campo>}
    {msgCod && <p className={msgCod === 'Revisando…' ? 'hint' : 'error'} aria-live="polite">{msgCod}</p>}
    <label className="acepto-borrador"><input type="checkbox" checked={f.acepto} onChange={c('acepto')} required /> <span>Leí y acepto los <a href="/amor/terminos.html" target="_blank" rel="noopener">Términos y la Política de privacidad</a></span></label>
    <button className="boton" disabled={env}>{env ? 'Guardando…' : activar ? 'Guardar y pagar' : 'Guardar mi regalo'}</button>
    {msg && <p className={env ? 'hint' : 'error'} aria-live="polite">{msg}</p>}
    {usado && <button type="button" className="enlace" onClick={() => { store.set(null); location.href = '/amor/crear/'; }}>Entrar con ese correo</button>}
  </form>);
}
const fmt = b => b >= 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const ytId = u => (String(u || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/) || [])[1];
const spot = u => /open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist)\/\w+/.test(String(u || ''));
/* país, región y ciudad del cielo (5 dic). En Chile la región se elige de la lista y la ciudad trae sugerencias; en otro país se escriben */
function Lugar({ c, cambiar }) {
  const L = lugarDe(c), chile = L.pais === 'Chile', reg = REGIONES_CL.find(r => r[0] === L.region);
  return <div className="fila3">
    <Campo label="País"><select value={PAISES.includes(L.pais) ? L.pais : ''} onChange={e => cambiar(() => e.target.value === 'Chile' ? { pais: 'Chile', region: 'Metropolitana de Santiago', ciudad: 'Santiago' } : { pais: e.target.value, region: '', ciudad: '' })}>
      {PAISES.map(p => <option key={p} value={p}>{p}</option>)}{!PAISES.includes(L.pais) && <option value="">{L.pais}</option>}</select></Campo>
    <Campo label="Región">{chile
      ? <select value={L.region} onChange={e => { const r = REGIONES_CL.find(x => x[0] === e.target.value); cambiar(() => ({ region: e.target.value, ciudad: r ? r[1][0] : '' })); }}>{REGIONES_CL.map(([r]) => <option key={r} value={r}>{r}</option>)}</select>
      : <input value={L.region} maxLength={60} placeholder="Ej: Buenos Aires" onChange={e => cambiar(() => ({ region: e.target.value }))} />}</Campo>
    <Campo label="Ciudad"><input list="ciudades-cielo" value={L.ciudad} maxLength={60} placeholder="Ej: Santiago" onChange={e => cambiar(() => ({ ciudad: e.target.value }))} />
      <datalist id="ciudades-cielo">{(reg ? reg[1] : []).map(n => <option key={n} value={n} />)}</datalist></Campo>
  </div>;
}
const ROLES = { hijo: 'Hijo', hija: 'Hija', padre: 'Padre', madre: 'Madre' };
const HIJOS = ['hijo', 'hija'];

/* cuerpo de la lámina con una barra de desplazamiento delgada propia (iPhone esconde la suya):
   se ve solo si hay más contenido abajo, y muestra cuánto falta. */
function Cuerpo({ inert, children }) {
  const ref = useRef(null), [b, setB] = useState(null);
  const medir = () => { const el = ref.current; if (!el) return; const { scrollTop: t, scrollHeight: h, clientHeight: c } = el;
    if (h <= c + 4) { setB(null); return; } const alto = Math.max(14, (c / h) * 100); setB({ alto, top: (t / (h - c)) * (100 - alto), fin: t + c >= h - 6 }); };
  useEffect(() => { medir(); const el = ref.current; if (!el || !window.ResizeObserver) return; const ro = new ResizeObserver(medir); ro.observe(el); [...el.children].forEach(x => ro.observe(x)); return () => ro.disconnect(); }, []);
  return (<>
    <div className={'lam-cuerpo' + (b && !b.fin ? ' hay-mas' : '')} ref={ref} onScroll={medir} inert={inert ? '' : undefined}>{children}</div>
    {b && <span className="lam-barra" aria-hidden="true"><b style={{ height: b.alto + '%', top: b.top + '%' }} /></span>}
  </>);
}

/* 10 plantillas de carta según el perfil (Amor, Familia, Amistad): al tocar una, reemplaza el texto y queda para editar */
function Plantillas({ D, onUsar }) {
  const [abierta, setAbierta] = useState(false), lista = PLANTILLAS_CARTA[D.tipo] || PLANTILLAS_CARTA.amor;
  const usar = p => { const nuevo = armarPlantilla(p.x, D), actual = (D.carta || '').trim();
    const esPlantilla = !actual || Object.values(PLANTILLAS_CARTA).flat().some(q => armarPlantilla(q.x, D) === actual);
    if (!esPlantilla && !confirm('Esto reemplaza lo que escribiste en la carta. ¿Seguir?')) return;
    onUsar(nuevo); setAbierta(false);
    setTimeout(() => { const ta = document.querySelector('.lamina.activa textarea'); if (ta) { ta.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); ta.scrollTop = 0; } }, 60); };
  return (<div className={'plantillas' + (abierta ? ' abierta' : '')}>
    <button type="button" className="plant-abrir" aria-expanded={abierta} onClick={() => setAbierta(a => !a)}>
      <Ico n="idea" t={16} /><span>Usar una plantilla <small>({lista.length} listas para editar)</small></span><Ico n="flecha" t={16} style={{ transform: abierta ? 'rotate(180deg)' : 'none' }} />
    </button>
    {abierta && <div className="plant-lista">{lista.map(p => <button type="button" key={p.t} className="plant" onClick={() => usar(p)}>
      <b>{p.t}</b><span>{armarPlantilla(p.x, D).split('\n').filter(Boolean).slice(1, 2).join(' ').slice(0, 90)}…</span></button>)}</div>}
  </div>);
}

/* con el teclado abierto se esconden la imagen, el título del rincón y la navegación, para que se vean los campos */
function useTeclado() {
  /* Antes bastaba con enfocar un campo. En iPhone, el teclado se cierra sin que el campo pierda el foco
     (al tocar un interruptor o arrastrar), y la pantalla quedaba "colgada" sin imagen ni navegación.
     Ahora el modo teclado exige campo enfocado Y teclado visible (la ventana visible se achica). */
  useEffect(() => {
    const vv = window.visualViewport;
    const esTexto = el => el && (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'file', 'range', 'date', 'time', 'datetime-local', 'month'].includes(el.type)));
    let alto = vv ? vv.height : innerHeight, ancho = innerWidth, t = 0;
    const tecladoVisible = () => { if (!vv) return true; if (Math.abs(innerWidth - ancho) > 40) { ancho = innerWidth; alto = vv.height; } alto = Math.max(alto, vv.height); return vv.height < alto * 0.8; };
    const poner = () => {
      const on = esTexto(document.activeElement) && tecladoVisible();
      const antes = document.body.classList.contains('teclado'); document.body.classList.toggle('teclado', on);
      if (on && !antes) { const el = document.activeElement; setTimeout(() => { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) {} }, 120); }
    };
    const luego = () => { clearTimeout(t); t = setTimeout(poner, 150); };
    document.addEventListener('focusin', luego); document.addEventListener('focusout', luego);
    vv && vv.addEventListener('resize', luego); addEventListener('resize', luego);
    return () => { clearTimeout(t); document.removeEventListener('focusin', luego); document.removeEventListener('focusout', luego); vv && vv.removeEventListener('resize', luego); removeEventListener('resize', luego); document.body.classList.remove('teclado'); };
  }, []);
}

/* textos según el tipo de regalo */
function T(d) {
  const tipo = d.tipo || 'amor', aHijo = HIJOS.includes(d.rolPara);
  if (tipo === 'familia') return {
    tipo, fecha: aHijo ? '¿Cuándo nació tu ' + (ROLES[d.rolPara] || 'hijo').toLowerCase() + '?' : '¿Cuándo naciste tú? (desde ahí cuenta el tiempo juntos)',
    razones: 'Recuerdos sobre ti', off: 'Si necesitas suspender este regalo, puedes deshabilitarlo aquí. No se borra nada.',
    ideas: aHijo ? ['Desde el día en que llegaste, mi vida tiene otro color…', 'Quiero que sepas lo orgulloso/a que estoy de ti…', 'Hay cosas que no te digo seguido, así que te las escribo…']
      : ['Gracias por cada cosa que hiciste por mí, incluso las que no vi…', 'Hay recuerdos de mi infancia que guardo como tesoros…', 'Hoy que soy grande entiendo mejor todo lo que me diste…'],
  };
  if (tipo === 'amistad') return { tipo, fecha: '¿Desde cuándo son amigos?', razones: 'Razones para ser amigos', off: 'Si necesitas suspender este regalo, puedes deshabilitarlo aquí. No se borra nada.',
    ideas: ['¿Te acuerdas del día en que nos conocimos? Yo sí…', 'Gracias por estar en las buenas, en las malas y en las ridículas…', 'Tengo una lista de aventuras pendientes contigo…'] };
  return { tipo, fecha: '¿Desde cuándo están juntos?', razones: 'Razones por las que te amo', off: 'Si la relación se acaba, puedes deshabilitar este regalo desde este botón. No se borra nada, solo se suspende el servicio.',
    ideas: ['Hay días en que pienso en todo lo que hemos caminado…', 'Te escribo esto para que lo leas cuando me extrañes…', 'Gracias por elegirme todos los días…'] };
}

/* ---------- compresión ----------
   9 dic: en el iPhone (Chrome y Safari usan el mismo motor, WebKit) cada foto de la cámara (12 MP) ocupa unos 48 MB al abrirse.
   Antes cada foto se abría DOS veces (grande y miniatura) y ni la imagen abierta ni los lienzos se soltaban; WebKit tiene un tope
   de memoria para lienzos (~384 MB), así que desde la 5.ª foto ya no alcanzaba y las fotos no se procesaban.
   Ahora: se abre una sola vez, la miniatura sale de la foto ya achicada, todo se suelta al terminar y se va de una en una. */
let webpOk = null;
const puedeWebp = () => { if (webpOk === null) { try { const c = document.createElement('canvas'); c.width = c.height = 1; webpOk = c.toDataURL('image/webp').startsWith('data:image/webp'); c.width = c.height = 0; } catch (e) { webpOk = false; } } return webpOk; };
const soltarLienzo = c => { if (c) { c.width = 0; c.height = 0; } };
const aBlob = (c, q) => new Promise(r => c.toBlob(r, puedeWebp() ? 'image/webp' : 'image/jpeg', puedeWebp() ? q : Math.min(0.92, q + 0.05)));
/* 9 dic (2): primero con <img>: en el iPhone, WebKit abre las fotos grandes con submuestreo (menos memoria) y respeta la orientación.
   Si no se puede, con createImageBitmap. */
async function abrirImagen(file) {
  const url = URL.createObjectURL(file), im = new Image(); im.src = url;
  try { await im.decode(); if (im.naturalWidth) return { img: im, w: im.naturalWidth, h: im.naturalHeight, soltar: () => { im.removeAttribute('src'); URL.revokeObjectURL(url); } }; } catch (e) {}
  im.removeAttribute('src'); URL.revokeObjectURL(url);
  const b = await createImageBitmap(file);
  return { img: b, w: b.width, h: b.height, soltar: () => { try { b.close(); } catch (e) {} } };
}
function dibujar(src, w, h, max) {
  const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c;
}
/* devuelve { g, ch }: la foto grande (máx. 1600 px) y la miniatura (máx. 400 px) */
async function achicarFoto(file) {
  const o = await abrirImagen(file); let c1 = null, c2 = null;
  try {
    if (!o.w || !o.h) throw new Error('vacía');
    c1 = dibujar(o.img, o.w, o.h, 1600); o.soltar();
    const g = await aBlob(c1, 0.75);
    c2 = dibujar(c1, c1.width, c1.height, 400);
    const ch = await aBlob(c2, 0.7);
    if (!g || !ch) throw new Error('memoria');
    return { g, ch };
  } finally { o.soltar(); soltarLienzo(c1); soltarLienzo(c2); }
}
/* 10 dic: ctl = { cancelado, abortar } deja cancelar la preparación y la subida desde la ventana de carga */
const cancelarCarga = ctl => { if (!ctl || ctl.cancelado) return; ctl.cancelado = true; ctl.abortar && ctl.abortar(); };
async function achicarVideo(file, onp, ctl = {}) {
  const src = URL.createObjectURL(file), v = document.createElement('video');
  v.src = src; v.playsInline = true; v.preload = 'auto';
  await new Promise((r, j) => { v.onloadedmetadata = r; v.onerror = () => j('leer'); });
  if (ctl.cancelado) { URL.revokeObjectURL(src); throw 'cancelado'; }
  if (v.duration > 30.5) throw 'dur';
  const k = Math.min(1, 720 / Math.min(v.videoWidth, v.videoHeight));
  const c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k / 2) * 2; c.height = Math.round(v.videoHeight * k / 2) * 2;
  const ctx = c.getContext('2d'), cs = c.captureStream(30);
  try { const ac = new AudioContext(), s = ac.createMediaElementSource(v), d = ac.createMediaStreamDestination(); s.connect(d); d.stream.getAudioTracks().forEach(t => cs.addTrack(t)); } catch (e) {}
  const mime = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!mime) throw 'rec';
  const rec = new MediaRecorder(cs, { mimeType: mime, videoBitsPerSecond: 1200000, audioBitsPerSecond: 64000 }), partes = [];
  rec.ondataavailable = e => e.data.size && partes.push(e.data);
  const fin = new Promise(r => rec.onstop = r);
  let raf; const dibujar = () => { ctx.drawImage(v, 0, 0, c.width, c.height); onp(v.currentTime / v.duration); raf = requestAnimationFrame(dibujar); };
  rec.start(1000); await v.play(); dibujar();
  const cortado = await new Promise(r => { v.onended = () => r(false); ctl.abortar = () => { v.pause(); r(true); }; });
  ctl.abortar = null; cancelAnimationFrame(raf); rec.stop(); await fin; URL.revokeObjectURL(src);
  if (cortado) throw 'cancelado';
  return new Blob(partes, { type: mime.split(';')[0] });
}

/* ---------- piezas de interfaz ---------- */
/* contraseña con botón para verla (ojo) */
function Clave(props) {
  const [ver, setVer] = useState(false);
  return <span className="clave"><input {...props} type={ver ? 'text' : 'password'} /><button type="button" className="ojo" aria-label={ver ? 'Ocultar contraseña' : 'Ver contraseña'} aria-pressed={ver} onClick={() => setVer(v => !v)}><Ico n={ver ? 'ojo-no' : 'ojo'} t={20} /></button></span>;
}
const Campo = ({ label, hint, children }) => <label className="campo"><span className="et">{label}</span>{children}{hint && <span className="hint">{hint}</span>}</label>;
function Interruptor({ on, onChange, children }) {
  return <button type="button" className={'sw' + (on ? ' on' : '')} role="switch" aria-checked={on} onClick={() => onChange(!on)}><span className="perilla"><motion.i layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} /></span>{children}</button>;
}
function Seccion({ id, ico, titulo, objeto, listo, abierta, onAbrir, children, est, apagadas, onEst }) {
  const off = est && apagadas && apagadas.includes(est);
  return (
    <motion.section layout className={'sec' + (abierta ? ' abierta' : '') + (off ? ' apagada' : '')} id={'s-' + id} transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
      <button type="button" className="sec-cab" onClick={onAbrir} aria-expanded={abierta}>
        <span className="sec-ico"><Ico n={ico} t={24} />{off ? <span className="sec-listo oculto" aria-label="Oculto"><Ico n="ojo-no" t={12} strokeWidth="2.6" /></span> : listo && <span className="sec-listo" aria-label="Listo"><Ico n="check" t={12} strokeWidth="3" /></span>}</span>
        <span className="sec-tit"><b>{titulo}</b><small>{off ? 'Oculto en el cuarto' : objeto}</small></span>
        {est ? <span className={'mini-sw' + (off ? '' : ' on')} role="switch" aria-checked={!off} aria-label={(off ? 'Mostrar ' : 'Ocultar ') + titulo + ' en el cuarto'} tabIndex={0}
          onClick={e => { e.stopPropagation(); onEst(est); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onEst(est); } }}><i /></span>
          : null}
        <motion.span className="sec-flecha" animate={{ rotate: abierta ? 180 : 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}><Ico n="flecha" t={20} /></motion.span>
      </button>
      <AnimatePresence initial={false}>{abierta && (
        <motion.div className="sec-cuerpo" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
          <div className="sec-in">{children}</div>
        </motion.div>
      )}</AnimatePresence>
    </motion.section>
  );
}

/* ---------- vista previa: el cuarto real con marca de agua ---------- */
function Vista({ datos, base, slug, visible }) {
  const ref = useRef(null), ultimo = useRef(null), listo = useRef(false);
  const mandar = () => { const f = ref.current; if (!f || !f.contentWindow || !listo.current) return; f.contentWindow.postMessage({ tipo: 'cs-vista', j: { slug, datos, base, abierto: true, juegos: false } }, location.origin); ultimo.current = datos; };
  useEffect(() => {
    const h = e => { if (e.origin === location.origin && e.data && e.data.tipo === 'cs-vista-lista') { listo.current = true; mandar(); } };
    addEventListener('message', h); return () => removeEventListener('message', h);
  }, [datos, base]);
  useEffect(() => { if (!visible) return; const t = setTimeout(() => { if (ultimo.current !== datos) mandar(); }, 1400); return () => clearTimeout(t); }, [datos, visible]);
  return (
    <div className="telefono"><div className="pantalla"><span className="isla" />
      {visible && <iframe ref={ref} title="Vista previa del regalo" src="/amor/cuarto/?vista=1&fx=0" />}
    </div></div>
  );
}

/* ---------- entrar (sin sesión) ---------- */
// Acceso admin solo con su enlace propio (secreto, ver vercel.json); la contraseña sigue siendo la protección real
const ES_ADMIN = new URLSearchParams(location.search).get('acceso') === '7iajst3kif59';
/* código del usuario admin: el último creado en el panel de tarjetas (/amor/tarjetas.html) o el que entró con el enlace admin en este navegador */
const ADMIN_COD = (() => { try { return localStorage.getItem('cs-admin-codigo') || 'demo-admin'; } catch (e) { return 'demo-admin'; } })();
/* 8 dic (noche): banner de marca — logo (caja) + "ConSignificado.cl" en Arima: Con y .cl en seda, Significado en ámbar, sobre barra oscura */
function Marca() {
  return <a className="logo marca-cs" href="/"><img src="/amor/logo-regalo.svg" alt="" width="32" height="32" /><span>Con<em>Significado</em>.cl</span></a>;
}

/* 10 dic: recuperar contraseña. «¿Olvidaste tu contraseña?» pide el correo y manda un enlace (sirve 1 vez, vence en 1 hora)
   que abre /amor/crear/#clave=ID.TOKEN: ahí se escribe la nueva y se entra directo al editor. */
function Olvide({ correo, volver }) {
  const [email, setEmail] = useState(correo.includes('@') ? correo : ''), [msg, setMsg] = useState(''), [env, setEnv] = useState(false), [listo, setListo] = useState(false);
  const enviar = async e => {
    e.preventDefault(); setMsg(''); setEnv(true);
    try { await api({ accion: 'olvide', email: email.trim().toLowerCase() }); setListo(true); }
    catch (err) { setMsg(err.message); }
    setEnv(false);
  };
  if (listo) return <>
    <p className="mano">Revisa tu correo</p>
    <h1>Te mandamos un enlace</h1>
    <p>Si hay un regalo con <b>{email.trim().toLowerCase()}</b>, te llegó un correo para crear una contraseña nueva. El enlace sirve una vez y vence en 1 hora.</p>
    <p className="entrar-nota">¿No llega? Revisa spam o promociones. Puedes pedir otro en 2 minutos.</p>
    <button type="button" className="boton claro" onClick={volver}>Volver a entrar</button>
  </>;
  return <>
    <p className="mano">No pasa nada</p>
    <h1>Recupera tu contraseña</h1>
    <p>Escribe el correo con que creaste tu regalo y te mandamos un enlace para crear una nueva.</p>
    <form onSubmit={enviar}>
      <Campo label="Tu correo"><input value={email} onChange={e => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="email" placeholder="tu@correo.cl" autoCapitalize="none" required autoFocus /></Campo>
      <button className="boton" disabled={env}>{env ? 'Enviando…' : 'Mandarme el enlace'}</button>
      {msg && <p className="error">{msg}</p>}
    </form>
    <button type="button" className="enlace volver-entrar" onClick={volver}>Volver a entrar</button>
  </>;
}

function NuevaClave({ id, t }) {
  const [pass, setPass] = useState(''), [msg, setMsg] = useState(''), [env, setEnv] = useState(false), [malo, setMalo] = useState(false);
  const enviar = async e => {
    e.preventDefault(); setMsg(''); setEnv(true);
    try { const j = await api({ accion: 'nuevaClave', id, t, pass }); store.set({ id: j.id, token: j.token, slug: j.slug }); location.replace(location.pathname); }
    catch (err) { setMsg(err.message); setMalo(/enlace/.test(err.message)); setEnv(false); }
  };
  return (
    <div className="editor inicio entrar-pag">
    <div className="inicio-fondo" aria-hidden="true"><i className="b1" /><i className="b2" /><i className="b3" /><span className="grano" /></div>
    <header className="barra"><Marca /></header>
    <main className="entrar">
      <motion.div className="hoja" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 16 }}>
        <p className="mano">Casi listo</p>
        <h1>Crea tu contraseña nueva</h1>
        <p>Escríbela y entras directo a seguir armando tu regalo. Al guardarla se cierra la sesión en otros celulares.</p>
        <form onSubmit={enviar}>
          <Campo label="Contraseña nueva"><Clave value={pass} onChange={e => setPass(e.target.value)} minLength={6} autoComplete="new-password" required autoFocus /></Campo>
          <p className="entrar-nota izq">Mínimo 6 caracteres.</p>
          <button className="boton" disabled={env || malo}>{env ? 'Guardando…' : 'Guardar y entrar'}</button>
          {msg && <p className="error">{msg}</p>}
        </form>
        {malo && <a className="boton claro" href="/amor/crear/?olvide=1">Pedir otro enlace</a>}
      </motion.div>
    </main>
    </div>
  );
}

function Entrar() {
  const [cod, setCod] = useState(ES_ADMIN ? ADMIN_COD : ''), [pass, setPass] = useState(''), [msg, setMsg] = useState(''), [env, setEnv] = useState(false);
  const [olvide, setOlvide] = useState(() => new URLSearchParams(location.search).has('olvide'));
  const enviar = async e => {
    e.preventDefault(); setMsg(''); setEnv(true);
    try { const c = cod.trim().toLowerCase(); const j = await api(c.includes('@') ? { accion: 'entrar', email: c, pass } : { accion: 'entrar', r: c, pass }); store.set({ id: j.id, token: j.token, slug: j.slug }); if (ES_ADMIN) try { localStorage.setItem('cs-admin-codigo', j.slug); } catch (e) {} location.reload(); }
    catch (err) { setMsg(err.message); setEnv(false); }
  };
  return (
    <div className="editor inicio entrar-pag">
    <div className="inicio-fondo" aria-hidden="true"><i className="b1" /><i className="b2" /><i className="b3" /><span className="grano" /></div>
    <header className="barra"><Marca /></header>
    <main className="entrar">
      <motion.div className="hoja" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 16 }}>
        {olvide ? <Olvide correo={cod} volver={() => setOlvide(false)} /> : <>
        <p className="mano">Hola de nuevo</p>
        <h1>Sigue armando tu regalo</h1>
        <p>Entra con el correo y la contraseña que usaste al crearlo. Sirve aunque no tengas tarjeta física.</p>
        <form onSubmit={enviar}>
          <Campo label="Tu correo"><input value={cod} onChange={e => setCod(e.target.value)} type={ES_ADMIN ? 'text' : 'email'} inputMode="email" autoComplete="email" placeholder="tu@correo.cl" autoCapitalize="none" required /></Campo>
          <Campo label="Contraseña"><Clave value={pass} onChange={e => setPass(e.target.value)} autoComplete="current-password" required autoFocus={ES_ADMIN} /></Campo>
          {!ES_ADMIN && <button type="button" className="enlace olvide-link" onClick={() => { setMsg(''); setOlvide(true); }}>¿Olvidaste tu contraseña?</button>}
          <button className="boton" disabled={env}>{env ? 'Entrando…' : 'Entrar'}</button>
          {msg && <p className="error">{msg}</p>}
        </form>
        <div className="o"><span>o</span></div>
        <a className="boton claro" href="/amor/crear/?nuevo=1"><Ico n="regalo" t={20} />Crear un regalo nuevo</a>
        <p className="entrar-nota">¿Tienes una tarjeta nueva? Acércala a tu celular para registrarla.</p>
        {ES_ADMIN && <p className="enlace admin"><Ico n="llave" t={16} />Acceso admin · regalo de demostración</p>}
        </>}
      </motion.div>
    </main>
    </div>
  );
}

/* ---------- editor ---------- */
function Editor({ ses, onInicio }) {
  const [pagoEd, setPagoEd] = useState(null);
  const [D, setD] = useState(null), [base, setBase] = useState(''), [perfil, setPerfil] = useState(null), [slug, setSlug] = useState(ses.slug);
  const [estado, setEstado] = useState(''), [error, setError] = useState(''), [abierta, setAbierta] = useState('para');
  /* 10 dic: botón «Limpiar» de cada lámina: cuál se está por limpiar (ventana de confirmación) y cuántas veces se limpió cada una (para reiniciar sus mensajes) */
  const [limpiando, setLimpiando] = useState(null), [vueltas, setVueltas] = useState({});
  const [vistaMovil, setVistaMovil] = useState(false), [ancho, setAncho] = useState(innerWidth), [cuenta, setCuenta] = useState(false);
  /* 8 dic: el mensaje de bienvenida sale como ventana emergente solo la primera vez (al crear el regalo);
     después se vuelve a ver con el botón «i» de la barra. Se recuerda si fue gratis o con tarjeta. */
  /* 10 dic: bienvenida al Editor. Charm 3D NFC = el adorno con la tarjeta NFC; si se llegó con la tarjeta, ya quedó asociada */
  const textoAviso = t => (<>
    <b className="aviso-t">Estás en el Editor, donde nace la magia de tu regalo</b>
    <span className="aviso-p">Aquí armas su cuarto, lámina por lámina, y todo se guarda solo. Al final, en «Envíale su regalo», se crea su código QR.</span>
    <span className="aviso-p aviso-nfc">{t === 'tarjeta' ? 'Tu Charm 3D NFC ya quedó asociado a este regalo: al acercarlo a un celular, se abre el cuarto.' : '¿Tienes un Charm 3D NFC? Acerca su tarjeta a tu celular para registrarla.'}</span>
  </>);
  const [tipoAviso] = useState(() => { const b = sessionStorage.getItem('amor_bienvenida'); let t = null; try { t = localStorage.getItem('cs_aviso_tipo'); } catch (e) {} if (b) { t = b === 'gratis' ? 'gratis' : 'tarjeta'; try { localStorage.setItem('cs_aviso_tipo', t); } catch (e) {} } return t || 'gratis'; });
  const [aviso, setAviso] = useState(() => { const b = sessionStorage.getItem('amor_bienvenida'); if (b) sessionStorage.removeItem('amor_bienvenida'); return !!b; });
  const cargado = useRef(false), guardando = useRef(false), otraVez = useRef(false), Dref = useRef(null); Dref.current = D;
  useEffect(() => { const r = () => setAncho(innerWidth); addEventListener('resize', r); return () => removeEventListener('resize', r); }, []);
  useEffect(() => {
    fetch(API + '?id=' + encodeURIComponent(ses.id) + '&k=' + encodeURIComponent(ses.token)).then(r => r.json().then(j => ({ ok: r.ok, j }))).then(({ ok, j }) => {
      if (!ok) throw new Error(j.error || 'No se pudo abrir');
      store.set({ id: j.id, token: ses.token, slug: j.slug }); setSlug(j.slug); setBase(j.base || ''); setPerfil(j.perfil || null); setPagoEd(j.pago || null);
      { const d0 = Object.assign({ mensajes: [], razones: [], fotos: [], qs: [], canciones: [], apagadas: [], cielo: { on: false, pais: 'Chile', region: 'Metropolitana de Santiago', ciudad: 'Santiago', f: '', h: '22:00' } }, j.datos); if (!(d0.canciones || []).length && d0.cancion) d0.canciones = [d0.cancion]; setD(d0); } setEstado('Guardado ✓');
      if (new URLSearchParams(location.search).get('editar')) history.replaceState(null, '', location.pathname);
    }).catch(e => { setError(e.message); store.set(null); });
  }, []);
  const guardar = async () => {
    if (guardando.current) { otraVez.current = true; return; }
    guardando.current = true; setEstado('Guardando…');
    try { await api({ accion: 'guardar', id: ses.id, token: ses.token, datos: Dref.current }); setEstado(esBorrador(ses) ? 'Guardado en este celular ✓' : 'Guardado ✓'); if (esBorrador(ses)) marcarArmo(); } catch (e) { setEstado('No se pudo guardar: ' + e.message); }
    guardando.current = false; if (otraVez.current) { otraVez.current = false; guardar(); }
  };
  useEffect(() => { if (!D) return; if (!cargado.current) { cargado.current = true; return; } setEstado('Cambios sin guardar'); const t = setTimeout(guardar, 1200); return () => clearTimeout(t); }, [D]);
  const cambiar = (k, v) => setD(d => ({ ...d, [k]: typeof v === 'function' ? v(d[k]) : v }));
  /* 9 dic: la subida avisa cuánto lleva (onp de 0 a 1) para la barra de la ventana de carga */
  const subir = async (blob, clase, onp, ctl = {}) => {
    const tipo = (blob.type || '').split(';')[0];
    const j = await api({ accion: 'subir', id: ses.id, token: ses.token, tipo, bytes: blob.size, clase });
    if (ctl.cancelado) throw new Error('cancelado');
    /* 10 dic: el modo prueba guarda en el navegador y solo entiende fetch (con XMLHttpRequest las fotos de prueba fallaban) */
    if (String(j.subida).startsWith('prueba-subida:')) { await fetch(j.subida, { method: 'PUT', body: blob }); onp && onp(1); return j.ruta; }
    const st = await new Promise((ok, no) => {
      const x = new XMLHttpRequest(); x.open('PUT', j.subida); x.setRequestHeader('Content-Type', tipo); x.setRequestHeader('x-upsert', 'false');
      if (onp) x.upload.onprogress = e => { if (e.lengthComputable) onp(e.loaded / e.total); };
      ctl.abortar = () => x.abort(); x.onabort = () => no(new Error('cancelado'));
      x.onload = () => ok(x.status); x.onerror = () => no(new Error('Se cortó la conexión. Revisa tu internet e intenta otra vez.')); x.send(blob);
    }).finally(() => { ctl.abortar = null; });
    if (st < 200 || st >= 300) throw new Error('La subida falló (' + st + ')');
    return j.ruta;
  };
  const borrar = (...rutas) => { rutas = rutas.filter(Boolean); if (rutas.length) api({ accion: 'borrar', id: ses.id, token: ses.token, rutas }).catch(() => {}); };

  const tipoP = (D && D.tipo) || '';
  useEffect(() => { const c = BASE_PERFIL[tipoP]; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = c; document.documentElement.style.setProperty('--ciruela', c); }, [tipoP]);
  if (error) return <main className="entrar"><div className="hoja"><h1>Ups</h1><p>{error}</p><a className="boton" href="/amor/crear/">Volver a entrar</a></div></main>;
  if (!D) return <div className="cargando"><span className="mano">Abriendo tu regalo…</span></div>;

  const tx = T(D);
  const usado = (D.fotos || []).reduce((a, f) => a + (f.peso || 0), 0) + (D.razones || []).reduce((a, r) => a + (r.peso || 0), 0) + ((D.video && D.video.peso) || 0) + ((D.voz && D.voz.peso) || 0);
  const hay = b => usado + b <= CUOTA;
  const qsOk = (D.qs || []).filter(q => q.q && q.ops.filter(o => o.trim()).length > 1 && (q.ops[q.ok] || '').trim()).length;
  const SECS = [
    ['para', 'reloj', 'Para quién es', 'El reloj cuenta el tiempo juntos', !!D.fecha],
    ['carta', 'carta', 'La carta', 'Sobre lacrado en la mesita', !!(D.carta || '').trim(), 'carta'],
    ['fotos', 'cuadro', 'El cuadro', 'Marco dorado que pasa sus fotos', (D.fotos || []).length > 0, 'cuadro'],
    ['librero', 'libros', 'El librero', 'Un libro dorado por mensaje (5 a 20)', (D.mensajes || []).length >= 5, 'librero'],
    ['disco', 'disco', 'El tocadiscos', 'Una lista de hasta 5 canciones', (D.canciones || []).filter(Boolean).length > 0, 'disco'],
    ['radio', 'radio', 'La radiocasetera', 'Tu mensaje de voz', !!D.voz, 'radio'],
    ['tv', 'tv', 'El televisor', 'Un video grabado por ti', !!D.video, 'tv'],
    ['cielo', 'telescopio', 'El telescopio', 'Junto al ventanal, mirando el mar', !!(D.cielo && D.cielo.on && D.cielo.f), 'telescopio'],
    ['ventana', 'ola', 'La ventana al mar', 'La persiana con su Wrapped', !!D.wrapped, 'ventana'],
    ['corazon', 'corazon', 'El corazón: las preguntas', 'Preguntas y la sorpresa final', qsOk > 0 || !!(D.final || '').trim(), 'corazon'],
    /* 10 dic: el regalo con significado va en su propia lámina (antes compartía la del corazón y se confundía con las preguntas) */
    ['regalo', 'regalo', 'Su regalo con significado', 'Sale del corazón cuando responde bien', !!sentidoValido(D.sentido)],
  ];
  const apagadas = D.apagadas || [];
  const onEst = k => cambiar('apagadas', a => (a || []).includes(k) ? a.filter(x => x !== k) : [...(a || []), k]);
  const S = id => { const x = SECS.find(z => z[0] === id); return { id, ico: x[1], titulo: x[2], objeto: x[3], listo: x[4], est: x[5], apagadas, onEst, abierta: abierta === id, onAbrir: () => abrir(id) }; };
  const listos = SECS.filter(s => s[4] && !apagadas.includes(s[5])).length, total = SECS.filter(s => !apagadas.includes(s[5])).length;
  const ancha = ancho >= 960;
  /* 10 dic: qué tiene cada lámina, qué borra «Limpiar» y cómo queda vacía. El tipo (Amor, Familia, Amistad) y «Ocultar en el cuarto» no se tocan. */
  const nFotos = (D.fotos || []).length;
  const LIMPIAR = {
    para: { hay: !!(D.fecha || D.temporada), que: 'Se borran la fecha y el ambiente. El tipo de regalo (Amor, Familia o Amistad) se mantiene.', fn: d => ({ ...d, fecha: '', temporada: '' }) },
    carta: { hay: !!(D.carta || '').trim(), que: 'Se borra todo el texto de la carta.', fn: d => ({ ...d, carta: '' }) },
    fotos: { hay: nFotos > 0, que: `Se borran ${nFotos === 1 ? 'la foto subida' : 'las ' + nFotos + ' fotos subidas'} y sus pies de foto.`, archivos: () => (D.fotos || []).flatMap(f => [f.ruta, f.mini]), fn: d => ({ ...d, fotos: [] }) },
    librero: { hay: (D.mensajes || []).length > 0, que: 'Se borran todos los mensajes de los libros.', fn: d => ({ ...d, mensajes: [] }) },
    disco: { hay: (D.canciones || []).some(Boolean) || !!D.cancion, que: 'Se borran los links de todas las canciones.', fn: d => ({ ...d, canciones: [], cancion: '' }) },
    radio: { hay: !!D.voz, que: 'Se borra tu mensaje de voz.', archivos: () => [D.voz && D.voz.ruta], fn: d => ({ ...d, voz: null }) },
    tv: { hay: !!D.video, que: 'Se borra el video que subiste.', archivos: () => [D.video && D.video.ruta], fn: d => ({ ...d, video: null }) },
    cielo: { hay: !!(D.cielo && (D.cielo.on || D.cielo.f)), que: 'Se apaga el cielo y se borran la fecha, la hora y el lugar.', fn: d => ({ ...d, cielo: { on: false, pais: 'Chile', region: 'Metropolitana de Santiago', ciudad: 'Santiago', f: '', h: '22:00' } }) },
    ventana: { hay: !!D.wrapped, que: 'Se apaga el Wrapped de la persiana.', fn: d => ({ ...d, wrapped: false }) },
    corazon: { hay: (D.qs || []).length > 0 || !!(D.final || '').trim(), que: 'Se borran todas las preguntas y el mensaje de la sorpresa final.', fn: d => ({ ...d, qs: [], final: '' }) },
    regalo: { hay: !!(D.sentido && D.sentido.t), que: 'Se quita el regalo que elegiste.', fn: d => ({ ...d, sentido: null }) },
  };
  const limpiar = id => { const L = LIMPIAR[id]; if (!L) return; if (L.archivos) borrar(...L.archivos()); setD(L.fn); setVueltas(v => ({ ...v, [id]: (v[id] || 0) + 1 })); setLimpiando(null); };
  const tituloDe = id => { const x = SECS.find(z => z[0] === id); return x ? x[2] : ''; };
  const abrir = id => setAbierta(a => a === id ? '' : id);

  /* contenido de cada lámina (los mismos campos de antes) */
  const C = {
    para: <>
      <div className="tipos">{[['amor', 'amor', 'Amor'], ['familia', 'casa', 'Familia'], ['amistad', 'amistad', 'Amistad']].map(([k, i, n]) => (
        <button type="button" key={k} className={'tipo' + (D.tipo === k ? ' on' : '')} onClick={() => cambiarPerfil(() => setD(d => conTipo(d, k)))}><Ico n={i} t={28} />{n}</button>))}</div>
      <label className="etq-temporada">Ambiente <small>(opcional: solo cambia el fondo)</small></label>
      <div className="tipos temporadas">{[['', 'nada', 'Ninguno'], ['navidad', 'arbol', 'Navidad'], ['verano', 'sol', 'Verano']].map(([k, i, n]) => (
        <button type="button" key={k || 'nada'} className={'tipo' + ((D.temporada || '') === k ? ' on' : '')} onClick={() => cambiarPerfil(() => setD(d => ({ ...d, temporada: k })))}><Ico n={i} t={24} />{n}</button>))}</div>
      {D.tipo === 'familia' && <div className="fila2">
        <Campo label="Se lo regalas a tu…"><select value={D.rolPara || 'madre'} onChange={e => { const p = e.target.value; setD(d => ({ ...d, rolPara: p, rolDe: HIJOS.includes(p) ? (HIJOS.includes(d.rolDe) ? 'padre' : d.rolDe || 'padre') : (HIJOS.includes(d.rolDe) ? d.rolDe : 'hijo') })); }}>{Object.entries(ROLES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Campo>
        <Campo label="Y tú eres su…"><select value={D.rolDe || 'hijo'} onChange={e => cambiar('rolDe', e.target.value)}>{Object.entries(ROLES).filter(([k]) => HIJOS.includes(D.rolPara) ? !HIJOS.includes(k) : HIJOS.includes(k)).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Campo>
      </div>}
      {/* nombres y WhatsApp ya se piden en el registro: aquí solo el diseño y la fecha */}
      <Campo label={tx.fecha} hint="Desde esta fecha cuenta el reloj y el Wrapped."><input type="date" value={D.fecha || ''} onChange={e => cambiar('fecha', e.target.value)} /></Campo>
    </>,
    carta: <>
      <Plantillas D={D} onUsar={t => cambiar('carta', t)} />
      <Campo label="Escríbele algo que no le dices seguido" hint={(D.carta || '').length + ' de 5.000 letras'}><textarea rows={8} maxLength={5000} value={D.carta || ''} onChange={e => cambiar('carta', e.target.value)} /></Campo>
    </>,
    fotos: <Fotos D={D} setD={setD} base={base} subir={subir} borrar={borrar} hay={hay} guardar={guardar} />,
    librero: <Librero D={D} cambiar={cambiar} />,
    disco: <>
      <p className="hint">Pega hasta 5 links de Spotify o YouTube. En el cuarto, el tocadiscos las muestra como una lista.</p>
      {[0, 1, 2, 3, 4].map(k => { const v = (D.canciones || [])[k] || ''; return (
        <div className="item" key={k}><span className="num">{k + 1}</span><span style={{ flex: 1 }}><input value={v} placeholder={k ? 'Otra canción (opcional)' : 'https://open.spotify.com/track/…'} onChange={e => cambiar('canciones', c => { const n = [...(c || [])]; while (n.length < 5) n.push(''); n[k] = e.target.value; return n; })} />
          {v && <span className="hint">{spot(v) ? 'Spotify reconocido ✓' : ytId(v) ? 'YouTube reconocido ✓' : 'No reconozco ese link.'}</span>}</span></div>); })}
    </>,
    radio: <>
      <p className="hint">Solo tu voz: grábala aquí o sube un audio de tu celular. Sonará en la radiocasetera, con los parlantes latiendo.</p>
      <Voz D={D} setD={setD} base={base} subir={subir} borrar={borrar} hay={hay} />
    </>,
    tv: <>
      <p className="hint">Graba un video con la cámara o sube uno de tu celular (hasta 30 segundos). Se verá en el televisor de los 90.</p>
      <Video D={D} setD={setD} base={base} subir={subir} borrar={borrar} hay={hay} />
    </>,
    cielo: <>
      <Interruptor on={!!(D.cielo && D.cielo.on)} onChange={v => cambiar('cielo', c => ({ ...c, on: v }))}>Mostrar el cielo de esa noche</Interruptor>
      <div className="fila3">
        <Campo label="Fecha"><input type="date" value={(D.cielo && D.cielo.f) || ''} onChange={e => cambiar('cielo', c => ({ ...c, f: e.target.value }))} /></Campo>
        <Campo label="Hora"><input type="time" value={(D.cielo && D.cielo.h) || '22:00'} onChange={e => cambiar('cielo', c => ({ ...c, h: e.target.value }))} /></Campo>
      </div>
      <Lugar c={D.cielo || {}} cambiar={f => cambiar('cielo', c => ({ ...c, ...f(lugarDe(c || {})) }))} />
    </>,
    ventana: <>
      <Interruptor on={!!D.wrapped} onChange={v => cambiar('wrapped', v)}>Al bajar la persiana, mostrar nuestro Wrapped</Interruptor>
      <p className="hint">Un resumen en números: días juntos, horas, fotos y cuánto falta para el próximo aniversario. Se arma solo con lo que pusiste en las otras láminas.</p>
    </>,
    corazon: <>
      <Preguntas D={D} cambiar={cambiar} />
      <Campo label="Mensaje de la sorpresa final" hint="Aparece cuando responde bien todas las preguntas."><textarea rows={4} maxLength={1500} value={D.final || ''} onChange={e => cambiar('final', e.target.value)} /></Campo>
      <p className="hint">El regalo que sale del corazón se elige en la lámina siguiente.</p>
    </>,
    regalo: apagadas.includes('corazon')
      ? <p className="aviso">El corazón está oculto en el cuarto, así que este regalo no aparecerá. Vuelve a mostrarlo en la lámina anterior.</p>
      : <Sentido D={D} cambiar={cambiar} />,
    mas: <div className="mas-lista">
      {[['reloj', 'El reloj', 'Cuenta el tiempo juntos'], ['calendario', 'El calendario', 'Sus panoramas pendientes'], ['consola', 'La consola', 'Juegos para los dos']].map(([k, n, d]) =>
        <div className={'mas-item' + (apagadas.includes(k) ? ' off' : '')} key={k}><img key={apagadas.includes(k) ? 'off' : 'on'} src={'/amor/crear/estaciones/' + k + '.webp'} alt="" width="64" height="64" /><span><b>{n}</b><small>{d}</small></span>
          <Interruptor on={!apagadas.includes(k)} onChange={() => onEst(k)}><span className="sr">{(apagadas.includes(k) ? 'Mostrar ' : 'Ocultar ') + n}</span></Interruptor></div>)}
      <div className="peso"><span>Espacio del regalo</span><div className="avance-barra"><motion.i animate={{ width: Math.min(100, usado / CUOTA * 100) + '%' }} /></div><span>{fmt(usado)} de 15 MB</span></div>
    </div>,
    compartir: esBorrador(ses)
      ? <div className="compartir"><div className="pago-falta"><b>Primero guárdalo y actívalo</b><span>Tu regalo está guardado solo en este celular. Para tener su link y su código QR, guárdalo con tu correo y actívalo desde el inicio.</span>{onInicio && <button className="boton chico boton-verde" onClick={() => onInicio('pagar')}>Ir a activarlo</button>}</div></div>
      : <Compartir slug={slug} D={D} porPagar={!!(pagoEd && pagoEd.necesita)} onInicio={onInicio} />,
  };
  const IMG = { para: 'reloj', carta: 'carta', fotos: 'cuadro', librero: 'librero', disco: 'disco', radio: 'radio', tv: 'tv', cielo: 'telescopio', ventana: 'ventana', corazon: 'corazon' };
  const LAMS = [
    ...SECS.map(([id, ico, titulo, objeto, listo, est]) => ({ id, titulo, objeto, listo, est, img: IMG[id], ico: IMG[id] ? undefined : ico })),
    { id: 'mas', titulo: 'Más objetos del cuarto', objeto: 'Enciende o apaga el reloj, el calendario y la consola', listo: false, trio: true },
    { id: 'compartir', titulo: 'Envíale su regalo', objeto: 'Link, código QR, WhatsApp o tarjeta NFC', listo: false, ico: 'regalo', logo: true }, /* 10 dic: con el logo de la marca, que gira y brilla */
  ];

  return (
    <div className={'editor laminas' + (D.tipo ? ' p-' + D.tipo : '') + (D.tipo === 'familia' || D.tipo === 'amistad' ? ' claro' : '') + (D.temporada ? ' t-' + D.temporada : '') + (ancha ? ' ancha' : '')}>
      <Figuras tipo={D.tipo} temporada={D.temporada} />
      <span className="destellos-fondo" aria-hidden="true">{DESTELLOS.map((d, i) => <i key={i} style={d} />)}</span>
      <header className="barra">
        <Marca />
        {/* 7 dic: «Ver cómo queda» queda solo con el ojo */}
        {!ancha && <button className="boton chico icono" aria-label="Ver cómo queda" title="Ver cómo queda" onClick={() => setVistaMovil(true)}><Ico n="ojo" t={20} /></button>}
        {onInicio && <button className="boton chico claro icono" aria-label="Volver al inicio" title="Inicio" onClick={onInicio}><Ico n="casa" t={20} /></button>}
        <button className="boton chico claro icono" aria-label="Información" title="Información" onClick={() => setAviso(true)}><Ico n="info" t={20} /></button>
        <button className="boton chico claro icono" aria-label="Mi cuenta" onClick={() => setCuenta(true)}><Ico n="persona" t={20} /></button>
      </header>
      <div className="columnas">
        <main className="form">
          <div className="lam-top">
            <h1>{D.para ? <span className="nom">{D.para}</span> : 'Arma su rincón'}</h1>
            {/* 7 dic: una sola línea fija: «10/10 OK» y un disquete (guardado) o disquete tachado (cambios sin guardar); el texto va en el título del ícono */}
            <span className="der"><span className="cuenta-listos">{listos}/{total}{listos >= total ? ' OK' : ''}</span>
              <span className={'estado-ico' + (estado.startsWith('No') ? ' mal' : estado.endsWith('✓') ? ' ok' : estado ? ' pend' : '')} role="status" aria-label={estado || 'Sin cambios'} title={estado || 'Sin cambios'}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 3.5h11l3.5 3.5v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5z" /><path d="M7.5 3.5v5h8v-5" /><rect x="7" y="13" width="10" height="7.5" rx="1" />{estado && !estado.endsWith('✓') && <path d="M3 21 21 3" strokeWidth="2.2" />}</svg>
              </span></span>
          </div>
          <Laminas lams={LAMS} contenido={C} apagadas={apagadas} onEst={onEst} vueltas={vueltas} onLimpiar={id => LIMPIAR[id] && LIMPIAR[id].hay ? () => setLimpiando(id) : null} />
        </main>
        {ancha && <aside className="lado"><p className="mano centro">Así lo verá {D.para || 'quien recibe'}</p><Vista datos={D} base={base} slug={slug} visible /></aside>}
      </div>
      <AnimatePresence>{!ancha && vistaMovil && (
        <motion.div className="vista-movil" initial={{ transform: 'translateY(100%)' }} animate={{ transform: 'translateY(0%)', transition: { duration: 0.32, ease: [0.32, 0.72, 0, 1] } }} exit={{ transform: 'translateY(100%)', transition: { duration: 0.25, ease: [0.23, 1, 0.32, 1] } }}>
          <div className="vista-cab"><span className="mano">Así lo verá {D.para || 'quien recibe'}</span><button className="boton chico claro" onClick={() => setVistaMovil(false)}>Editar</button></div>
          <Vista datos={D} base={base} slug={slug} visible />
        </motion.div>
      )}</AnimatePresence>
      <AnimatePresence>{aviso && (
        <motion.div className="pop-fondo" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.25 } }} exit={{ opacity: 0, transition: { duration: 0.18 } }} onClick={e => { if (e.target === e.currentTarget) setAviso(false); }}>
          <motion.div className="pop-info" role="dialog" aria-modal="true" aria-labelledby="popInfoT" initial={{ opacity: 0, scale: 0.92, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.35, ease: [0.23, 1, 0.32, 1] } }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}>
            <span className="pop-ico" aria-hidden="true"><Ico n="info" t={26} /></span>
            <p id="popInfoT" className="aviso-bienvenida">{textoAviso(tipoAviso)}</p>
            <button className="boton" autoFocus onClick={() => setAviso(false)}>Entendido</button>
          </motion.div>
        </motion.div>
      )}</AnimatePresence>
      {/* 10 dic: confirmación antes de limpiar una lámina (aparece con fundido y un leve zoom, igual que la ventana de información) */}
      <AnimatePresence>{limpiando && LIMPIAR[limpiando] && (
        <motion.div className="pop-fondo" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.2 } }} exit={{ opacity: 0, transition: { duration: 0.15 } }} onClick={e => { if (e.target === e.currentTarget) setLimpiando(null); }}>
          <motion.div className="pop-info pop-limpiar" role="alertdialog" aria-modal="true" aria-labelledby="popLimT" aria-describedby="popLimD" initial={{ opacity: 0, scale: 0.94, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.25, ease: [0.23, 1, 0.32, 1] } }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}>
            <span className="pop-ico rojo" aria-hidden="true"><Ico n="limpiar" t={26} /></span>
            <b id="popLimT" className="pop-t">¿Limpiar «{tituloDe(limpiando)}»?</b>
            <p id="popLimD">{LIMPIAR[limpiando].que} No se puede deshacer.</p>
            <div className="pop-acc">
              <button type="button" className="boton claro" autoFocus onClick={() => setLimpiando(null)}>Cancelar</button>
              <button type="button" className="boton pop-rojo" onClick={() => limpiar(limpiando)}>Sí, limpiar</button>
            </div>
          </motion.div>
        </motion.div>
      )}</AnimatePresence>
      <AnimatePresence>{cuenta && (
        <motion.div className="hoja-fondo" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.3 } }} exit={{ opacity: 0, transition: { duration: 0.2 } }} onClick={e => { if (e.target === e.currentTarget) setCuenta(false); }}>
          <motion.div className="hoja-cuenta" role="dialog" aria-modal="true" aria-label="Mi cuenta" initial={{ transform: 'translateY(100%)' }} animate={{ transform: 'translateY(0%)', transition: { duration: 0.5, ease: [0.32, 0.72, 0, 1] } }} exit={{ transform: 'translateY(100%)', transition: { duration: 0.25, ease: [0.23, 1, 0.32, 1] } }}>
            <div className="vista-cab"><b>{esBorrador(ses) ? 'Guardar mi avance' : 'Mi cuenta'}</b><button className="boton chico claro" onClick={() => setCuenta(false)}>Cerrar</button></div>
            {esBorrador(ses) ? <GuardarBorrador alListo={() => { location.href = location.pathname + '#armar'; location.reload(); }} /> : <Cuenta ses={ses} slug={slug} perfil={perfil} setPerfil={setPerfil} tx={tx} />}
            <p className="pie">¿Dudas? Escríbenos a contacto@consignificado.cl · <a href="/terminos">Términos y privacidad</a></p>
          </motion.div>
        </motion.div>
      )}</AnimatePresence>
    </div>
  );
}

/* ---------- láminas: una estación por lámina, se pasan de izquierda a derecha ---------- */
function Laminas({ lams, contenido, apagadas, onEst, vueltas = {}, onLimpiar = () => null }) {
  useTeclado();
  const pista = useRef(null), [i, setI] = useState(() => Math.min(lams.length - 1, +(sessionStorage.getItem('amor_lam') || 0))), iRef = useRef(i);
  const pintar = () => {
    const t = pista.current; if (!t) return; const c = t.scrollLeft + t.clientWidth / 2; let mejor = 0, md = 1e9;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    [...t.children].forEach((el, k) => { const m = el.offsetLeft + el.offsetWidth / 2, d = Math.max(-1.5, Math.min(1.5, (m - c) / (el.offsetWidth + 16))), ad = Math.abs(d);
      if (!el._q) el._q = { obj: el.querySelector('.lam-obj,.lam-trio,.lam-ico'), orbes: el.querySelector('.orbes') };
      /* transform directo en cada elemento: una variable CSS en el padre recalcula todos los hijos */
      el.style.opacity = (1 - ad * 0.45).toFixed(3); el.classList.toggle('cerca', ad < 1.2);
      if (!quieto) { el.style.transform = `scale(${(1 - ad * 0.07).toFixed(4)})`;
        if (el._q.obj) el._q.obj.style.transform = `translate3d(${(-70 * d).toFixed(1)}px,0,0) rotate(${(-6 * d).toFixed(2)}deg)`;
        if (el._q.orbes) el._q.orbes.style.transform = `translate3d(${(36 * d).toFixed(1)}px,0,0)`; }
      if (Math.abs(m - c) < md) { md = Math.abs(m - c); mejor = k; } });
    if (mejor !== iRef.current) { iRef.current = mejor; setI(mejor); sessionStorage.setItem('amor_lam', mejor); }
  };
  const ir = (k, suave = true) => { const t = pista.current, el = t && t.children[k]; if (!el) return; t.scrollTo({ left: el.offsetLeft - (t.clientWidth - el.offsetWidth) / 2, behavior: suave && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' }); };
  useEffect(() => { ir(i, false); pintar(); const r = () => { ir(iRef.current, false); pintar(); }; addEventListener('resize', r); return () => removeEventListener('resize', r); }, []);
  useEffect(() => {
    const k = e => { const tag = (e.target.tagName || '').toLowerCase(); if (['input', 'textarea', 'select'].includes(tag) || e.target.isContentEditable) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); ir(Math.min(lams.length - 1, iRef.current + 1), false); } if (e.key === 'ArrowLeft') { e.preventDefault(); ir(Math.max(0, iRef.current - 1), false); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [lams.length]);
  let raf = 0; const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(pintar); };
  const sig = lams[i + 1];
  return (<>
    <div className="pista" ref={pista} onScroll={onScroll} aria-roledescription="carrusel" aria-label="Láminas del regalo">
      {lams.map((L, k) => { const off = L.est && apagadas.includes(L.est); return (
        <section key={L.id} className={'lamina' + (off ? ' apagada' : '') + (k === i ? ' activa' : '')} aria-roledescription="lámina" aria-label={`${k + 1} de ${lams.length}: ${L.titulo}`}
          onClick={() => { if (k !== iRef.current) ir(k); }}>
          <div className="lam-escena">
            <span className="orbes" aria-hidden="true"><i className="orbe o1" /><i className="orbe o2" /></span>
            <span className="vidrio" aria-hidden="true" />
            <span className="lam-num">{String(k + 1).padStart(2, '0')}</span>
            {off ? <span className="lam-listo oculto"><Ico n="ojo-no" t={13} strokeWidth="2.4" />Oculto</span> : L.listo && <span className="lam-listo"><Ico n="check" t={13} strokeWidth="3" />Listo</span>}
            {L.img && <img key={off ? 'off' : 'on'} className="lam-obj" src={'/amor/crear/estaciones/' + L.img + '.webp'} alt="" width="280" height="280" draggable="false" />}
            {L.trio && <div key={off ? 'off' : 'on'} className="lam-trio">{['reloj', 'calendario', 'consola'].map(x => <img key={x} src={'/amor/crear/estaciones/' + x + '.webp'} alt="" width="120" height="120" draggable="false" />)}</div>}
            {L.logo ? <span className="lam-ico lam-logo"><img src="/amor/logo-regalo.svg" alt="" width="112" height="112" draggable="false" /></span> : L.ico && <span className="lam-ico"><Ico n={L.ico} t={96} strokeWidth="1.4" /></span>}
          </div>
          <Cuerpo inert={k !== i}>
            <div className="lam-cab">
              <div><h2>{L.titulo}</h2><p>{off ? 'Oculto en el cuarto' : L.objeto}</p>
                {(() => { const fn = onLimpiar(L.id); return fn && <button type="button" className="lam-limpiar" onClick={fn} aria-label={'Limpiar ' + L.titulo}><Ico n="limpiar" t={15} />Limpiar</button>; })()}</div>
              {L.est && <Interruptor on={!off} onChange={() => onEst(L.est)}><span className="sr">{(off ? 'Mostrar ' : 'Ocultar ') + L.titulo + ' en el cuarto'}</span></Interruptor>}
            </div>
            <div className="lam-campos" key={vueltas[L.id] || 0}>{contenido[L.id]}</div>
          </Cuerpo>
        </section>); })}
    </div>
    <nav className="lam-nav" aria-label="Pasar de lámina">
      <button type="button" className="boton chico claro" onClick={() => ir(Math.max(0, i - 1))} disabled={i === 0} aria-label="Lámina anterior"><Ico n="flecha" t={20} style={{ transform: 'rotate(90deg)' }} /></button>
      <div className="puntos">{lams.map((L, k) => <button type="button" key={L.id} className={(k === i ? 'on' : '') + (L.listo && !(L.est && apagadas.includes(L.est)) ? ' listo' : '')} aria-label={`Ir a ${L.titulo}`} aria-current={k === i ? 'step' : undefined} onClick={() => ir(k)} />)}</div>
      <button type="button" className="boton chico sig" onClick={() => ir(Math.min(lams.length - 1, i + 1))} disabled={!sig}>{sig ? <><span className="sig-txt">{sig.titulo}</span><Ico n="flecha" t={20} style={{ transform: 'rotate(-90deg)' }} /></> : 'Fin'}</button>
    </nav>
  </>);
}

/* 9 dic: el librero explica qué es y trae ideas de mensajes según el perfil. Tocar una idea la pone en el primer libro vacío (o agrega uno). */
const IDEAS_LIBRERO = {
  amor: [
    ['Razón', 'Me encanta cómo te ríes cuando intentas no reírte.'],
    ['Recuerdo', 'Nunca voy a olvidar nuestra primera cita: estaba tan nervioso/a que no me acuerdo de qué comí.'],
    ['Gracias', 'Gracias por quedarte cuando todo estaba difícil.'],
    ['Promesa', 'Te prometo que siempre te voy a guardar el último pedazo.'],
    ['Lo que admiro', 'Admiro lo fuerte que eres, incluso en los días en que tú no lo ves.'],
    ['Un sueño', 'Sueño con un domingo sin alarma, contigo, un café y ningún apuro.'],
    ['Lo pequeño', 'Amo que me mandes canciones porque “te acordaste de mí”.'],
    ['Para un mal día', 'Si hoy fue un mal día, abre este libro: aquí estoy, y no me voy a ninguna parte.'],
    ['Futuro', 'Quiero conocer el mundo contigo, aunque sea de a una ciudad por año.'],
    ['Simple', 'Contigo, hasta hacer el supermercado es un panorama.'],
  ],
  familiaHijo: [
    ['Orgullo', 'Estoy orgulloso/a de la persona que eres, no solo de lo que logras.'],
    ['Recuerdo', 'Todavía me acuerdo de tu primera palabra y de cómo se me apretó el corazón.'],
    ['Consejo', 'Equivocarse no es fallar: es aprender. Yo me equivoqué mil veces y aquí estoy.'],
    ['Siempre', 'Pase lo que pase, en esta casa siempre vas a tener un lugar.'],
    ['Lo que admiro', 'Admiro lo valiente que eres cuando algo te da miedo y lo haces igual.'],
    ['Gracias', 'Gracias por enseñarme a ser papá/mamá, día a día.'],
    ['Para un mal día', 'Si hoy te sientes solo/a, recuerda: te quiero más de lo que sé decir.'],
    ['Deseo', 'Te deseo una vida con amigos buenos, risas largas y mucha paz.'],
  ],
  familiaPadre: [
    ['Gracias', 'Gracias por todas las veces que te cansaste por mí y no dijiste nada.'],
    ['Recuerdo', 'Me acuerdo de los viajes en auto cantando a todo volumen.'],
    ['Lo que aprendí', 'De ti aprendí que la palabra se cumple.'],
    ['Lo que admiro', 'Admiro cómo sacaste adelante a la familia sin perder la sonrisa.'],
    ['Perdón', 'Perdón por las veces que no te entendí. Hoy te entiendo mucho mejor.'],
    ['Orgullo', 'Me encanta cuando alguien me dice que me parezco a ti.'],
    ['Promesa', 'Te prometo más almuerzos de domingo y menos “después te llamo”.'],
    ['Simple', 'Tu comida sigue siendo la mejor del mundo. Lo digo en serio.'],
  ],
  amistad: [
    ['Recuerdo', '¿Te acuerdas de esa noche en que nos perdimos y terminamos riéndonos hasta llorar?'],
    ['Gracias', 'Gracias por contestar a cualquier hora, incluso con audios de 5 minutos.'],
    ['Razón', 'Eres la persona a la que le cuento las cosas primero.'],
    ['Lo que admiro', 'Admiro lo leal que eres: contigo nunca hay que adivinar.'],
    ['Promesa', 'Te prometo que el viaje que tenemos pendiente lo vamos a hacer.'],
    ['Para un mal día', 'Si hoy está difícil: llámame. Llevo helado y no hago preguntas.'],
    ['Chiste interno', 'Solo tú vas a entender esto: “ya, pero en serio”.'],
    ['Futuro', 'Cuando seamos viejitos/as vamos a seguir pelando a todo el mundo en la plaza.'],
  ],
};
function Librero({ D, cambiar }) {
  const [abierta, setAbierta] = useState(false), vals = D.mensajes || [];
  const k = D.tipo === 'familia' ? (HIJOS.includes(D.rolPara) ? 'familiaHijo' : 'familiaPadre') : D.tipo === 'amistad' ? 'amistad' : 'amor';
  const lista = IDEAS_LIBRERO[k], usados = new Set(vals.map(v => String(v).trim()));
  const usar = x => {
    if (usados.has(x)) return;
    const i = vals.findIndex(v => !String(v).trim());
    if (i >= 0) cambiar('mensajes', vals.map((v, j) => j === i ? x : v));
    else if (vals.length < 20) cambiar('mensajes', [...vals, x]);
  };
  return (<>
    <div className="lib-que">
      <Ico n="libros" t={20} />
      <p><b>¿Qué es?</b> Cada libro guarda un mensaje corto que {D.para || 'quien recibe'} saca y lee. Escribe al menos 5: razones, recuerdos o promesas.</p>
    </div>
    <div className={'plantillas' + (abierta ? ' abierta' : '')}>
      <button type="button" className="plant-abrir" aria-expanded={abierta} onClick={() => setAbierta(a => !a)}>
        <Ico n="idea" t={16} /><span>Ideas de mensajes <small>({lista.length} ejemplos, toca para usar)</small></span><Ico n="flecha" t={16} style={{ transform: abierta ? 'rotate(180deg)' : 'none' }} />
      </button>
      {abierta && <div className="plant-lista">{lista.map(([t, x]) => { const ya = usados.has(x); return (
        <button type="button" key={t + x} className={'plant' + (ya ? ' usada' : '')} disabled={ya || (vals.length >= 20 && !vals.some(v => !String(v).trim()))} onClick={() => usar(x)}>
          <b>{ya ? '✓ ' : '+ '}{t}</b><span>{x}</span></button>); })}</div>}
    </div>
    <Lista valores={vals} max={20} min={5} largo={400} filas={2} nombre="Mensaje" agregar="+ Agregar un libro" onChange={v => cambiar('mensajes', v)}
      hint={n => n < 5 ? `Escribe al menos 5 (llevas ${n}).` : `${n} de 20 libros.`} />
  </>);
}

function Lista({ valores, max, min = 0, largo, filas = 1, nombre, agregar, onChange, hint }) {
  const set = (i, v) => onChange(valores.map((x, j) => j === i ? v : x));
  return (<>
    <AnimatePresence initial={false}>{valores.map((v, i) => (
      <motion.div key={i} className="item" layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12, height: 0 }}>
        <span className="num">{i + 1}</span>
        {filas > 1 ? <textarea rows={filas} maxLength={largo} value={v} placeholder={nombre + ' ' + (i + 1)} onChange={e => set(i, e.target.value)} /> : <input maxLength={largo} value={v} placeholder={nombre + ' ' + (i + 1)} onChange={e => set(i, e.target.value)} />}
        <button type="button" className="quitar" aria-label={'Quitar ' + nombre.toLowerCase() + ' ' + (i + 1)} onClick={() => onChange(valores.filter((_, j) => j !== i))}>✕</button>
      </motion.div>))}</AnimatePresence>
    <div className="fila-acc"><button type="button" className="boton chico claro" disabled={valores.length >= max} onClick={() => onChange([...valores, ''])}>{agregar}</button><span className={'hint' + (valores.length < min ? ' alerta' : '')}>{hint(valores.filter(x => String(x).trim()).length)}</span></div>
  </>);
}

/* 9 dic: ventana emergente de carga (fotos y video). Bloquea el editor: mientras está abierta se esconden las láminas
   y se apagan los desenfoques (body.subiendo), para dejarle al iPhone toda la memoria posible. */
function CargaPop({ c, onCancelar }) {
  useEffect(() => { if (!c) return; document.body.classList.add('subiendo');
    const avisar = e => { e.preventDefault(); e.returnValue = ''; }; if (c.pct != null) addEventListener('beforeunload', avisar);
    return () => { document.body.classList.remove('subiendo'); removeEventListener('beforeunload', avisar); }; }, [!!c, c && c.pct != null]);
  const pct = c && c.pct != null ? Math.max(2, Math.min(100, Math.round(c.pct * 100))) : null;
  return createPortal(<AnimatePresence>{c && (
    <motion.div className="carga-fondo" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.2 } }} exit={{ opacity: 0, transition: { duration: 0.25, delay: 0.15 } }}>
      <motion.div className="carga-pop" role="dialog" aria-modal="true" aria-labelledby="cargaT" aria-live="polite" initial={{ opacity: 0, scale: 0.92, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.35, ease: [0.23, 1, 0.32, 1] } }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}>
        <span className="carga-ico" aria-hidden="true"><Ico n={c.ico || 'subir'} t={26} /></span>
        <p id="cargaT" className="carga-t">{c.titulo}</p>
        {c.total > 1 && <p className="carga-n"><b>{Math.min(c.i + 1, c.total)}</b> de {c.total}</p>}
        <div className={'carga-barra' + (pct == null ? ' espera' : '')} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct == null ? undefined : pct}>
          <motion.i animate={{ width: pct == null ? '35%' : pct + '%' }} transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }} /></div>
        {c.total > 1 && <div className="carga-pasos" aria-hidden="true">{Array.from({ length: c.total }, (_, k) => <span key={k} className={k < c.hechas ? 'hecha' : k === c.i ? 'ahora' : ''} />)}</div>}
        <p className="carga-sub">{c.sub}</p>
        {onCancelar && <button type="button" className="enlace carga-cancelar" onClick={onCancelar}>Cancelar</button>}
      </motion.div>
    </motion.div>)}</AnimatePresence>, document.body);
}

/* 10 dic: en iPhone con iOS 17 o más se piden las fotos tal cual (HEIC), así iOS no las convierte a JPEG dentro del
   selector, que es lo que dejaba la pantalla de fotos quieta varios segundos tras tocar el check. iOS 17+ abre HEIC con <img>. */
const aceptaFotos = /iP(hone|ad|od).*OS (1[7-9]|[2-9]\d)_/.test(navigator.userAgent) ? 'image/*,image/heic,image/heif' : 'image/*';

function Fotos({ D, setD, base, subir, borrar, hay, guardar }) {
  const [msg, setMsg] = useState(''), [locales, setLocales] = useState({});
  const [carga, setCarga] = useState(null), [esperando, setEsperando] = useState(false), trabajando = useRef(false), inp = useRef(null), ctlRef = useRef(null);
  const ref = useRef(D); ref.current = D; const Dact = () => ref.current;
  /* si el teléfono cortó la página a mitad de una carga (se queda sin memoria y la recarga), se avisa al volver */
  useEffect(() => { try { const b = JSON.parse(localStorage.getItem('cs_carga') || 'null'); localStorage.removeItem('cs_carga');
    if (b && Date.now() - b.t < 15 * 60000) setMsg(`La carga anterior se cortó en la foto ${b.i + 1} de ${b.total} (el teléfono se quedó sin memoria). Las fotos que ves ya quedaron guardadas. Sube las que faltan de a 3 o 4.`); } catch (e) {} }, []);
  /* al cerrar la galería sin elegir nada, se cierra la ventana de espera */
  useEffect(() => { const el = inp.current; if (!el) return; const c = () => setEsperando(false); el.addEventListener('cancel', c); return () => el.removeEventListener('cancel', c); });
  useEffect(() => { if (!esperando) return; const t = setTimeout(() => setEsperando(false), 90000); return () => clearTimeout(t); }, [esperando]);
  const marca = v => { try { v ? localStorage.setItem('cs_carga', JSON.stringify({ ...v, t: Date.now() })) : localStorage.removeItem('cs_carga'); } catch (e) {} };
  const elegir = async e => {
    let files = [...e.target.files]; e.target.value = ''; setEsperando(false);
    if (!files.length || trabajando.current) return;
    const cupo = 20 - (Dact().fotos || []).length;
    const sobran = Math.max(0, files.length - cupo); if (sobran) files = files.slice(0, Math.max(0, cupo));
    if (!files.length) { setMsg('Llegaste al máximo de 20 fotos.'); return; }
    trabajando.current = true; const ctl = ctlRef.current = { cancelado: false, abortar: null };
    const total = files.length; let ok = 0, extra = 0; const malas = []; let corte = '';
    const ver = (i, pct, sub) => !ctl.cancelado && setCarga({ titulo: 'Subiendo tus fotos', i, total, hechas: ok + malas.length, pct: (i + pct) / total, sub: sub + ' No cierres esta pantalla.' });
    setMsg('');
    for (let i = 0; i < total; i++) {
      if (ctl.cancelado) break;
      const f = files[i]; marca({ i, total });
      ver(i, 0.05, 'Achicando la foto…');
      await new Promise(r => setTimeout(r, 120)); /* un respiro para que el teléfono suelte la memoria de la foto anterior */
      let g, ch;
      try { ({ g, ch } = await achicarFoto(f)); } catch (err) { malas.push(i + 1); continue; }
      if (ctl.cancelado) break;
      if (!hay(extra + g.size + ch.size)) { corte = 'Ya no queda espacio para más fotos.'; break; }
      let ruta = null, mini = null;
      for (let intento = 0; intento < 2 && !(ruta && mini); intento++) {
        try {
          if (!ruta) ruta = await subir(g, 'foto', p => ver(i, 0.2 + p * 0.7, 'Subiendo la foto…'), ctl);
          if (!mini) mini = await subir(ch, 'mini', p => ver(i, 0.9 + p * 0.1, 'Subiendo la foto…'), ctl);
        } catch (err) { if (ctl.cancelado) break; if (intento === 1 || /espacio|máximo|8 MB/.test(err.message)) corte = err.message; else await new Promise(r => setTimeout(r, 800)); }
      }
      if (!(ruta && mini)) { if (ruta) borrar(ruta); if (mini) borrar(mini); break; }
      extra += g.size + ch.size;
      const urlMini = URL.createObjectURL(ch), nueva = { ruta, mini, cap: '', peso: g.size + ch.size, orig: f.size };
      setLocales(l => ({ ...l, [mini]: urlMini }));
      setD(d => ({ ...d, fotos: [...(d.fotos || []), nueva] })); ok++;
      g = ch = null;
      ver(i, 1, 'Foto lista ✓');
      /* se guarda al tiro: si el teléfono corta la página, las fotos ya subidas no se pierden */
      await new Promise(r => setTimeout(r, 60)); guardar && guardar();
    }
    marca(null); trabajando.current = false; ctlRef.current = null; setCarga(null);
    const partes = [];
    if (ok) partes.push(`${ok} foto${ok > 1 ? 's' : ''} lista${ok > 1 ? 's' : ''} ✓`);
    if (ctl.cancelado) partes.push(ok ? 'Cancelaste el resto.' : 'Cancelaste la carga.');
    if (malas.length) partes.push(malas.length > 1 ? `No se pudieron leer las fotos ${malas.join(', ')}. Prueba otra vez o con otras fotos.` : `No se pudo leer la foto ${malas[0]}. Prueba otra vez o con otra foto.`);
    if (corte) partes.push(corte);
    if (sobran && !ctl.cancelado) partes.push(`Quedaron fuera ${sobran} (el máximo es 20).`);
    setMsg(partes.join(' '));
  };
  const n = (D.fotos || []).length;
  return (<>
    <div className="grilla">
      <AnimatePresence>{(D.fotos || []).map((f, i) => (
        <motion.figure key={f.ruta} layout initial={{ scale: 0.8, opacity: 0, rotate: -4 }} animate={{ scale: 1, opacity: 1, rotate: i % 2 ? 1.5 : -1.5 }} exit={{ scale: 0.6, opacity: 0 }} className="polaroid">
          <img src={locales[f.mini] || base + f.mini} alt="" />
          <input value={f.cap || ''} maxLength={120} placeholder="Pie de foto" onChange={e => setD(d => ({ ...d, fotos: d.fotos.map((x, j) => j === i ? { ...x, cap: e.target.value } : x) }))} />
          <button type="button" className="quitar quitar-foto" aria-label={'Quitar foto ' + (i + 1)} onClick={() => { borrar(f.ruta, f.mini); setMsg(''); setD(d => ({ ...d, fotos: d.fotos.filter((_, j) => j !== i) })); }}>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" /></svg>
          </button>
        </motion.figure>))}</AnimatePresence>
      {n < 20 && <label className="polaroid agregar" onClick={() => { if (!trabajando.current) setEsperando(true); }}><span>＋</span><small>Agregar fotos</small><input ref={inp} type="file" accept={aceptaFotos} multiple hidden onChange={elegir} /></label>}
    </div>
    {/* 9 dic: el contador siempre muestra cuántas fotos hay (antes, al borrar, seguía el mensaje «7 fotos listas») */}
    <p className="hint"><b className="cont-fotos">{n} de 20 fotos</b>{msg ? ' · ' + msg : '. Se achican solas para que el regalo cargue rápido.'}</p>
    <CargaPop c={carga || (esperando ? { titulo: 'Recibiendo tus fotos…', ico: 'cuadro', sub: 'Si ya las elegiste, el teléfono las está preparando. Puede tardar unos segundos.' } : null)}
      onCancelar={carga ? (carga.cancelando ? null : () => { setCarga(c => c && { ...c, titulo: 'Cancelando…', sub: 'Las fotos que ya subieron se quedan.', cancelando: true }); cancelarCarga(ctlRef.current); }) : esperando ? () => setEsperando(false) : null} />
  </>);
}

function Voz({ D, setD, base, subir, borrar, hay }) {
  const [estado, setEstado] = useState('inicio'), [seg, setSeg] = useState(0), [msg, setMsg] = useState(''), [local, setLocal] = useState(null);
  const rec = useRef(null), partes = useRef([]), reloj = useRef(null);
  useEffect(() => () => clearInterval(reloj.current), []);
  const guardarBlob = async (blob, orig) => {
    if (!hay(blob.size - ((D.voz && D.voz.peso) || 0))) { setMsg('No queda espacio para la voz.'); return; }
    setMsg('Subiendo…');
    try { const ruta = await subir(blob, 'voz'); if (D.voz) borrar(D.voz.ruta); setLocal(URL.createObjectURL(blob)); setD(d => ({ ...d, voz: { ruta, peso: blob.size, orig: orig || blob.size } })); setMsg('Lista ✓ Sonará en el tocadiscos.'); }
    catch (e) { setMsg(e.message); }
  };
  const empezar = async () => {
    setMsg('');
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      const tipo = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
      const r = new MediaRecorder(st, tipo ? { mimeType: tipo, audioBitsPerSecond: 64000 } : undefined); partes.current = [];
      r.ondataavailable = e => e.data.size && partes.current.push(e.data);
      r.onstop = () => { st.getTracks().forEach(t => t.stop()); clearInterval(reloj.current); setEstado('inicio'); guardarBlob(new Blob(partes.current, { type: (r.mimeType || 'audio/mp4').split(';')[0] })); };
      r.start(); rec.current = r; setEstado('grabando'); setSeg(0);
      reloj.current = setInterval(() => setSeg(s => { if (s + 1 >= 60 && r.state !== 'inactive') r.stop(); return s + 1; }), 1000);
    } catch (e) { setMsg('No se pudo usar el micrófono. Puedes subir un audio.'); }
  };
  return (
    <div className="voz">
      <p className="et">Tu mensaje de voz (hasta 1 minuto)</p>
      <div className="fila-acc">
        {estado === 'grabando'
          ? <motion.button type="button" className="boton grabando" onClick={() => rec.current && rec.current.stop()} animate={{ scale: [1, 1.04, 1] }} transition={{ repeat: Infinity, duration: 1.2 }}><span className="punto" /> Detener · 0:{String(seg).padStart(2, '0')}</motion.button>
          : <button type="button" className="boton" onClick={empezar}><Ico n="mic" t={18} />{D.voz ? 'Grabar otra vez' : 'Grabar'}</button>}
        <label className="boton claro">Subir audio<input type="file" accept="audio/*" hidden onChange={e => { const f = e.target.files[0]; e.target.value = ''; if (f) guardarBlob(f, f.size); }} /></label>
      </div>
      {D.voz && <div className="fila-acc"><audio controls src={local || base + D.voz.ruta} /><button type="button" className="enlace" onClick={() => { borrar(D.voz.ruta); setD(d => ({ ...d, voz: null })); setLocal(null); }}>Quitar</button></div>}
      {msg && <p className="hint">{msg}</p>}
    </div>
  );
}

function Video({ D, setD, base, subir, borrar, hay }) {
  const [msg, setMsg] = useState(''), [cam, setCam] = useState(null), [seg, setSeg] = useState(0), [grab, setGrab] = useState(false), [local, setLocal] = useState(null);
  const [frente, setFrente] = useState(true), [variasCam, setVariasCam] = useState(true);
  const vivo = useRef(null), rec = useRef(null), reloj = useRef(null);
  /* 9 dic: misma ventana de carga que las fotos, con barra (preparar el video y después subirlo) */
  const [carga, setCarga] = useState(null), ctlV = useRef(null);
  useEffect(() => { if (vivo.current && cam) vivo.current.srcObject = cam; }, [cam]);
  useEffect(() => () => { clearInterval(reloj.current); cam && cam.getTracks().forEach(t => t.stop()); }, [cam]);
  /* si se cambia de app o se apaga la pantalla con la cámara abierta, se apaga (una cámara olvidada calienta mucho el celular) */
  useEffect(() => { if (!cam) return; const f = () => { if (document.hidden) { if (rec.current && rec.current.state !== 'inactive') rec.current.stop(); else cerrarCam(); } };
    document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, [cam]);
  const guardarVideo = async (blob, orig, desde = 0, ctl = ctlV.current = { cancelado: false, abortar: null }) => {
    if (ctl.cancelado) { setCarga(null); setMsg('Cancelaste la subida del video.'); return; }
    if (!hay(blob.size - ((D.video && D.video.peso) || 0))) { setCarga(null); setMsg('El video no cabe en el espacio que queda. Prueba uno más corto.'); return; }
    const ver = p => !ctl.cancelado && setCarga({ titulo: 'Subiendo tu video', ico: 'tv', pct: desde + p * (1 - desde), sub: 'No cierres esta pantalla.' });
    try { setMsg(''); ver(0); const ruta = await subir(blob, 'video', ver, ctl); if (D.video) borrar(D.video.ruta); setLocal(URL.createObjectURL(blob)); setD(d => ({ ...d, video: { ruta, peso: blob.size, orig: orig || blob.size } })); setMsg('Video listo ✓ Se verá en el televisor.'); }
    catch (err) { setMsg(ctl.cancelado ? 'Cancelaste la subida del video.' : err.message); }
    setCarga(null); ctlV.current = null;
  };
  /* la cámara se abre a pantalla completa (antes era un recuadro chico dentro de la lámina) y se puede cambiar entre la de adelante y la de atrás */
  const pedirCam = conFrente => navigator.mediaDevices.getUserMedia({ video: { facingMode: conFrente ? 'user' : { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true });
  const abrirCam = async () => {
    setMsg('');
    try { const st = await pedirCam(frente); setCam(st);
      try { const ds = await navigator.mediaDevices.enumerateDevices(); setVariasCam(ds.filter(d => d.kind === 'videoinput').length > 1 || matchMedia('(pointer:coarse)').matches); } catch (e) {} }
    catch (e) { setMsg('No se pudo usar la cámara. Revisa los permisos o sube un video.'); }
  };
  const girarCam = async () => {
    if (grab || !cam) return; const otra = !frente;
    cam.getTracks().forEach(t => t.stop());
    try { setCam(await pedirCam(otra)); setFrente(otra); }
    catch (e) { try { setCam(await pedirCam(frente)); } catch (x) { setCam(null); } setMsg('No se pudo cambiar de cámara.'); }
  };
  const cerrarCam = () => { clearInterval(reloj.current); if (cam) cam.getTracks().forEach(t => t.stop()); setCam(null); setGrab(false); };
  const grabar = () => {
    const mime = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
    const r = new MediaRecorder(cam, mime ? { mimeType: mime, videoBitsPerSecond: 1100000, audioBitsPerSecond: 64000 } : undefined), partes = [];
    r.ondataavailable = e => e.data.size && partes.push(e.data);
    r.onstop = () => { const blob = new Blob(partes, { type: (r.mimeType || 'video/mp4').split(';')[0] }); cerrarCam(); guardarVideo(blob); };
    r.start(1000); rec.current = r; setGrab(true); setSeg(0);
    reloj.current = setInterval(() => setSeg(x => { if (x + 1 >= 30 && r.state !== 'inactive') r.stop(); return x + 1; }), 1000);
  };
  const elegir = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (f.size > 200 * 1048576) { setMsg('Ese video es muy pesado. Usa uno más corto o un link de YouTube.'); return; }
    let blob; setMsg(''); const ctl = ctlV.current = { cancelado: false, abortar: null };
    const prep = p => !ctl.cancelado && setCarga({ titulo: 'Preparando tu video', ico: 'tv', pct: p * 0.6, sub: 'Se achica para que cargue rápido. No cierres esta pantalla.' });
    prep(0);
    try { blob = await achicarVideo(f, prep, ctl); }
    catch (err) { if (ctl.cancelado || err === 'cancelado') { setCarga(null); setMsg('Cancelaste la subida del video.'); return; } if (err === 'dur') { setCarga(null); setMsg('El video dura más de 30 segundos. Recórtalo o usa un link de YouTube.'); return; } if (f.size <= 6 * 1048576) blob = f; else { setCarga(null); setMsg('Este navegador no pudo preparar el video. Prueba con uno más corto o un link de YouTube.'); return; } }
    if (!hay(blob.size - ((D.video && D.video.peso) || 0))) { setCarga(null); setMsg('El video no cabe en el espacio que queda.'); return; }
    guardarVideo(blob, f.size, 0.6, ctl);
  };
  return (<div className="voz">
    {cam && createPortal(<div className="cam-full" role="dialog" aria-label="Grabar video">
      <video ref={vivo} autoPlay muted playsInline className={frente ? 'espejo' : ''} />
      <div className="cam-arriba">
        <button type="button" className="cam-x" onClick={cerrarCam} aria-label="Cerrar cámara">✕</button>
        <span className="cam-tiempo">{grab ? <><span className="punto" /> 0:{String(seg).padStart(2, '0')} / 0:30</> : 'Hasta 30 segundos'}</span>
        <span className="cam-x" style={{ visibility: 'hidden' }} />
      </div>
      <p className="cam-tip">Tip: pon el celular horizontal, así se ve mejor en el televisor.</p>
      <div className="cam-abajo">
        <span className="cam-lado" />
        <button type="button" className={'cam-grabar' + (grab ? ' on' : '')} onClick={grab ? () => rec.current && rec.current.stop() : grabar} aria-label={grab ? 'Detener' : 'Empezar a grabar'}><i /></button>
        {variasCam ? <button type="button" className="cam-lado cam-girar" onClick={girarCam} disabled={grab} aria-label="Cambiar de cámara"><Ico n="girar" t={26} /></button> : <span className="cam-lado" />}
      </div>
    </div>, document.body)}
    <div className="fila-acc">{!cam && <button type="button" className="boton" onClick={abrirCam}><Ico n="camara" t={18} />{D.video ? 'Grabar otro video' : 'Grabar video'}</button>}<label className="boton claro"><Ico n="subir" t={18} />{D.video ? 'Cambiar video' : 'Subir video'}<input type="file" accept="video/*" hidden onChange={elegir} /></label>
      {D.video && <button type="button" className="enlace" onClick={() => { borrar(D.video.ruta); setD(d => ({ ...d, video: null })); }}>Quitar video</button>}</div>
    {D.video && !cam && <video className="mini-video" src={local || base + D.video.ruta} controls playsInline />}
    {msg && <p className="hint">{msg}</p>}
    <CargaPop c={carga} onCancelar={carga && !carga.cancelando ? () => { setCarga(c => c && { ...c, titulo: 'Cancelando…', sub: 'Un momento.', cancelando: true }); cancelarCarga(ctlV.current); } : null} />
  </div>);
}

function Preguntas({ D, cambiar }) {
  const qs = D.qs || [];
  const set = (i, q) => cambiar('qs', qs.map((x, j) => j === i ? q : x));
  return (<>
    <p className="hint">Para abrir la sorpresa tiene que responder bien. Marca la respuesta correcta con el círculo.</p>
    <AnimatePresence initial={false}>{qs.map((q, i) => (
      <motion.div key={i} className="pregunta" layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}>
        <div className="item"><span className="num">{i + 1}</span><input value={q.q} maxLength={200} placeholder="¿Dónde fue nuestra primera cita?" onChange={e => set(i, { ...q, q: e.target.value })} />
          <button type="button" className="quitar" aria-label={'Quitar pregunta ' + (i + 1)} onClick={() => cambiar('qs', qs.filter((_, j) => j !== i))}>✕</button></div>
        <div className="ops">{[0, 1, 2, 3].map(o => (
          <label key={o} className={'op' + (q.ok === o ? ' ok' : '')}><input type="radio" name={'ok' + i} checked={q.ok === o} onChange={() => set(i, { ...q, ok: o })} aria-label={'Opción ' + (o + 1) + ' es la correcta'} />
            <input value={q.ops[o] || ''} maxLength={100} placeholder={'Opción ' + (o + 1)} onChange={e => set(i, { ...q, ops: q.ops.map((x, j) => j === o ? e.target.value : x) })} /></label>))}</div>
      </motion.div>))}</AnimatePresence>
    <div className="fila-acc"><button type="button" className="boton chico claro" disabled={qs.length >= 10} onClick={() => cambiar('qs', [...qs, { q: '', ops: ['', '', '', ''], ok: 0 }])}>+ Agregar una pregunta</button><span className="hint">{qs.length} de 10</span></div>
  </>);
}

/* 8 dic: el regalo con significado. Quien regala elige UNO (una flor, una gema, una constelación…) y sale del corazón en 3D
   cuando quien recibe responde las preguntas. Vista previa en un iframe liviano (/amor/crear/sentido.html) para no cargar three.js aquí */
const fechaTxt = f => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f || ''); return m ? new Date(+m[1], m[2] - 1, +m[3], 22) : null; };
const CORTO = { flor: 'Flor', gema: 'Gema', constelacion: 'Estrellas', luna: 'Luna', amuleto: 'Amuleto', color: 'Aura' };
function Sentido({ D, cambiar }) {
  const sen = sentidoValido(D.sentido) || {}, tipo = D.tipo || 'amor'; /* 9 dic: si era un árbol, animal, lazo u origami, ya aparece como su reemplazo */
  const fechaCielo = (D.cielo && D.cielo.f) || D.fecha || '';
  const fLuna = sen.f || fechaCielo;
  const [cat, setCat] = useState(sen.t || '');
  const ifr = useRef(null), listoIfr = useRef(false);
  const ops = cat === 'constelacion' ? opcionesDe(cat, tipo).filter(o => constelacionesDe(fechaTxt(fechaCielo) || new Date()).includes(o.k)) : opcionesDe(cat, tipo);
  const elegido = sen.t ? regaloDe(sen, fechaTxt(fLuna) || new Date(), tipo) : null;
  const poner = (t, k) => cambiar('sentido', x => ({ ...(sentidoValido(x) || {}), t, k: k || '', f: t === 'luna' ? ((x && x.f) || '') : '' }));
  /* al cambiar de regalo, la vista previa lo cambia sin recargar (postMessage) y repite la aparición */
  useEffect(() => { if (listoIfr.current && ifr.current && ifr.current.contentWindow) ifr.current.contentWindow.postMessage({ sentido: sen.t ? { t: sen.t, k: sen.k } : null, fecha: fLuna }, location.origin); }, [sen.t, sen.k, fLuna]);
  const src = useMemo(() => '/amor/crear/sentido.html?t=' + (sen.t || '') + '&k=' + (sen.k || '') + '&f=' + (fLuna || ''), []); // solo la primera vez
  return (<div className="sentido">
    <p className="hint">Elige uno. Cuando {D.para || 'quien recibe'} responda bien las preguntas, el corazón se abre y sale este regalo en 3D, con lo que significa.</p>
    <div className="sentido-cats" role="tablist">{CATEGORIAS.map(c => { const C = SENTIDO[c]; if (!opcionesDe(c, tipo).length) return null;
      return <button type="button" key={c} role="tab" aria-selected={cat === c} className={'sentido-cat' + (cat === c ? ' on' : '') + (sen.t === c ? ' elegida' : '')}
        onClick={() => { setCat(c); if (c === 'luna') poner('luna', 'luna'); }}><span aria-hidden>{C.e}</span>{CORTO[c]}</button>; })}</div>
    <AnimatePresence mode="wait">{cat && <motion.div key={cat} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
      <p className="hint">{SENTIDO[cat].d}</p>
      {cat === 'luna' ? <Campo label="¿La luna de qué fecha?" hint={fechaCielo ? 'Si lo dejas vacío, se usa la fecha del cielo de esa noche.' : 'Pon la fecha de ese día especial.'}>
          <input type="date" value={sen.f || ''} onChange={e => cambiar('sentido', x => ({ ...(x || {}), t: 'luna', k: 'luna', f: e.target.value }))} /></Campo>
        : <Campo label={'¿Qué ' + ({ flor: 'flor', gema: 'gema', constelacion: 'constelación', amuleto: 'amuleto', color: 'aura' }[cat] || 'regalo') + '?'}>
            {/* 10 dic: lista desplegable en vez de botones (eran muchas opciones y se perdían) */}
            <select value={sen.t === cat && ops.some(o => o.k === sen.k) ? sen.k : ''} onChange={e => e.target.value && poner(cat, e.target.value)}>
              <option value="" disabled>Elige {({ flor: 'una flor', gema: 'una gema', constelacion: 'una constelación', amuleto: 'un amuleto', color: 'un aura' })[cat] || 'uno'}…</option>
              {ops.map(o => <option key={o.k} value={o.k}>{o.n}</option>)}
            </select></Campo>}
    </motion.div>}</AnimatePresence>
    <div className={'sentido-vista' + (elegido ? '' : ' vacia')}>
      <iframe ref={ifr} src={src} title="Vista previa del regalo en 3D" loading="lazy" onLoad={() => { listoIfr.current = true; ifr.current.contentWindow.postMessage({ sentido: sen.t ? { t: sen.t, k: sen.k } : null, fecha: fLuna }, location.origin); }} />
      {!elegido && <span className="sentido-vacio">Elige un regalo para verlo aquí</span>}
    </div>
    {sen.t && !elegido && <p className="aviso">Ese regalo es solo para regalos de amor. Elige otro para este perfil.</p>}
    {elegido && <div className="sentido-sig"><b>{elegido.n}</b><span>{elegido.trad ? 'Según la tradición: ' : ''}{elegido.s}</span></div>}
    {elegido && <Campo label="¿Por qué lo elegiste? (opcional)" hint="Aparece debajo del significado, con tu letra."><textarea rows={2} maxLength={160} value={sen.nota || ''} placeholder="Lo elegí porque…" onChange={e => cambiar('sentido', x => ({ ...(x || {}), nota: e.target.value }))} /></Campo>}
    {sen.t && <button type="button" className="boton chico claro" onClick={() => { cambiar('sentido', null); setCat(''); }}>Quitar el regalo</button>}
  </div>);
}

function Compartir({ slug, D, porPagar, onInicio }) {
  const url = location.origin + '/amor/?r=' + encodeURIComponent(slug || '');
  const [msg, setMsg] = useState('');
  const svg = useMemo(() => { try { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 6, margin: 0, scalable: true }); } catch (e) { return ''; } }, [url]);
  const copiar = async () => { try { await navigator.clipboard.writeText(url); setMsg('Link copiado ✓'); } catch (e) { setMsg(url); } };
  const nfc = async () => {
    if (!('NDEFReader' in window)) { setMsg('Este celular no deja grabar NFC desde la web (iPhone no lo permite; en Android funciona con Chrome). Usa la app NFC Tools: Escribir → Agregar registro → URL, y pega el link.'); copiar(); return; }
    try { setMsg('Acerca la tarjeta a la parte de atrás del celular…'); await new window.NDEFReader().write({ records: [{ recordType: 'url', data: url }] }); setMsg('¡Listo! La tarjeta quedó grabada ✓'); }
    catch (e) { setMsg('No se pudo grabar: ' + e.message); }
  };
  const texto = (D.tipo === 'amistad' ? '🙌 ' : '❤️ ') + 'Te preparé algo: ' + url;
  return (<div className="compartir">
    {porPagar && <div className="pago-falta"><b>Falta activarlo</b><span>Si lo envías ahora, {D.para || 'quien recibe'} verá que lo estás preparando. Actívalo desde el inicio para que lo pueda abrir.</span>{onInicio && <button className="boton chico boton-verde" onClick={() => onInicio('pagar')}>Ir a activarlo</button>}</div>}
    <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />
    <div><input readOnly value={url} onFocus={e => e.target.select()} />
      <div className="fila-acc"><button type="button" className="boton chico" onClick={copiar}>Copiar link</button>
        <a className="boton chico claro" target="_blank" rel="noopener" href={'https://wa.me/' + String(D.telPara || '').replace(/\D/g, '') + '?text=' + encodeURIComponent(texto)}>WhatsApp</a>
        {/* 10 dic: bloqueado por ahora (pedido de Joan); la función nfc queda lista para reactivarlo */}
        <button type="button" className="boton chico claro nfc-bloq" disabled aria-disabled="true" title="Bloqueado por ahora" data-nfc={!!nfc}><Ico n="candado" t={16} />Grabar tarjeta NFC</button></div>
      {msg && <p className="hint">{msg}</p>}</div>
  </div>);
}

function Cuenta({ ses, slug, perfil, setPerfil, tx }) {
  const [email, setEmail] = useState((perfil && perfil.email) || ''), [act, setAct] = useState(''), [nueva, setNueva] = useState(''), [msg, setMsg] = useState('');
  const mandar = async (b, ok) => { setMsg('Guardando…'); try { const j = await api({ accion: 'perfil', id: ses.id, token: ses.token, ...b }); setPerfil(j.perfil); if (j.token) store.set({ id: ses.id, token: j.token, slug }); setMsg(ok); return true; } catch (e) { setMsg(e.message); return false; } };
  const p = perfil || {};
  return (<div className="cuenta">
    <p className="hint">Código de tu regalo: <b>{slug}</b></p>
    <form className="fila-acc" onSubmit={e => { e.preventDefault(); mandar({ email }, 'Correo guardado ✓'); }}><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@correo.cl" /><button className="boton chico claro">Guardar correo</button></form>
    <form onSubmit={async e => { e.preventDefault(); if (await mandar({ passActual: act, passNueva: nueva }, 'Contraseña cambiada ✓')) { setAct(''); setNueva(''); setTimeout(() => location.reload(), 900); } }}>
      <div className="fila2"><Campo label="Contraseña actual"><Clave value={act} onChange={e => setAct(e.target.value)} autoComplete="current-password" /></Campo>
        <Campo label="Contraseña nueva"><Clave value={nueva} minLength={6} onChange={e => setNueva(e.target.value)} autoComplete="new-password" /></Campo></div>
      <button className="boton chico claro" disabled={!nueva}>Cambiar contraseña</button>
    </form>
    <p className="hint">{p.paraClave ? 'Quien recibe protegió el regalo con su propia contraseña.' : 'Quien recibe no ha puesto contraseña.'}
      {p.paraClave && <button type="button" className="enlace" onClick={() => confirm('¿Quitar la contraseña de quien recibe? Úsalo solo si la olvidó.') && mandar({ quitarPara: true }, 'Su contraseña se quitó ✓')}> Quitar su contraseña</button>}</p>
    <Interruptor on={!p.off} onChange={v => mandar({ off: !v }, v ? 'Regalo habilitado ✓' : 'Regalo deshabilitado')}>{p.off ? 'Regalo deshabilitado' : 'Regalo habilitado'}</Interruptor>
    <p className="hint">{tx.off}</p>
    <div className="fila-acc"><a className="boton chico claro" href={'/amor/cuarto/?r=' + encodeURIComponent(slug)}>Abrir el cuarto real</a>
      {(slug === 'demo-admin' || slug === ADMIN_COD) && <a className="boton chico claro" href={'/amor/cuarto/?r=' + encodeURIComponent(slug) + '&recibe=1'}>Ver como quien recibe</a>}
      <button type="button" className="enlace" onClick={() => { store.set(null); location.reload(); }}>Cerrar sesión</button></div>
    {msg && <p className="hint">{msg}</p>}
  </div>);
}

/* enlace del correo «recuperar contraseña»: se lee y se borra de la barra (no queda en el historial) */
const CLAVE_LINK = (() => {
  const m = location.hash.match(/^#clave=([0-9a-f-]{36})\.([0-9a-f]{48})$/);
  if (location.hash.startsWith('#clave=')) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  return m ? { id: m[1], t: m[2] } : location.hash.startsWith('#clave=') ? { id: '', t: '' } : null;
})();
/* 12 dic: «Crear mi regalo» llega con ?nuevo=1 y abre el editor sin pedir cuenta (borrador en este navegador).
   Si ya hay una sesión de un regalo con cuenta, se sigue con ese regalo. */
const NUEVO = (() => {
  const p = new URLSearchParams(location.search);
  if (!p.has('nuevo')) return false;
  p.delete('nuevo'); try { history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '') + location.hash); } catch (e) {}
  const s = store.get();
  if (s && s.id && s.token && s.slug !== PRUEBA && s.slug !== BORRADOR) return false;
  const primera = !hayBorrador() || borradorVacio();
  store.set({ id: BORRADOR_ID, token: BORRADOR_TOKEN, slug: BORRADOR });
  if (primera) try { sessionStorage.setItem('amor_bienvenida', 'gratis'); } catch (e) {}
  return true;
})();
function Raiz() {
  if (CLAVE_LINK) return <NuevaClave id={CLAVE_LINK.id} t={CLAVE_LINK.t} />;
  const p = new URLSearchParams(location.search);
  const ses = p.get('editar') && p.get('k') ? { id: p.get('editar'), token: p.get('k') } : store.get();
  return ses && ses.id && ses.token ? <Centro ses={ses} /> : <Entrar />;
}

/* ---------- 17 dic: inicio corto ----------
   Quien llega a «Crear mi regalo» parte con tres pasos (para quién es, fotos y carta) y ve al tiro cómo queda.
   Las demás láminas (canciones, voz, video, juegos…) son opcionales y siguen en el editor completo.
   Solo para el borrador de este navegador. El paso va en la dirección (#empezar, #empezar-2…) para que el botón atrás del celular funcione. */
/* 17 dic: maquetas que se llenan mientras escribe (el regalo «se arma al lado»): el sobre con su nombre escrito a mano y tu inicial en el lacre,
   el cuadro donde cada foto nueva cae con un rebote (spring) y suena como cartulina, y la carta en papel con lo que va escribiendo */
function MqFotos({ fotos }) {
  const [urls, setUrls] = useState({}), vistos = useRef(null);
  const ult = fotos.slice(-5);
  useEffect(() => { let vivo = true; ult.forEach(f => { if (urls[f.mini]) return; urlDe(f.mini).then(u => { if (vivo) setUrls(v => ({ ...v, [f.mini]: u })); }); }); return () => { vivo = false; }; }, [fotos]);
  useEffect(() => { const n = fotos.length; if (vistos.current != null && n > vistos.current) setTimeout(() => sonidoFoto(0.12), 380); vistos.current = n; }, [fotos.length]);
  return <div className="mq-marco"><div className="mq-pared">
    {!ult.length && <span className="mq-vacio">Aquí van sus fotos</span>}
    <AnimatePresence>{ult.map((f, k) => { const g = ((k * 37) % 11) - 5, d = k - (ult.length - 1) / 2; return (
      <motion.figure key={f.ruta} className="mq-foto" style={{ zIndex: k }} initial={{ y: -150, rotate: g * 3, opacity: 0 }} animate={{ y: 0, x: d * 28 + '%', rotate: g * 1.6, opacity: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ type: 'spring', stiffness: 210, damping: 16, mass: 0.9 }}>
        {urls[f.mini] && <img src={urls[f.mini]} alt="" />}</motion.figure>); })}</AnimatePresence>
  </div></div>;
}
function Maqueta({ paso, D }) {
  const para = (D.para || '').trim(), de = (D.de || '').trim();
  if (paso === 1) return <div className="maqueta" aria-hidden="true"><div className="mq-sobre"><span className="papel-tex" /><span className="mq-solapa" /><Lacre inicial={de || '♥'} chico /><span className="mq-para"><small>Para</small>{para || '…'}</span></div></div>;
  if (paso === 2) return <div className="maqueta" aria-hidden="true"><MqFotos fotos={D.fotos || []} /></div>;
  const txt = (D.carta || '').trim();
  return <div className="maqueta" aria-hidden="true"><div className="mq-carta" style={estiloPapel(5)}><span className="papel-tex" /><div className="mq-carta-txt">
    <span className="s">{para || 'Su nombre'}:</span>{txt ? <p>{txt.slice(-420)}</p> : <p className="vacio">Lo que escribas aparece aquí, con letra de carta…</p>}</div></div></div>;
}
const PASOS_CORTO = 4; /* 3 pasos + cómo queda */
const pasoDeHash = () => Math.min(PASOS_CORTO, Math.max(1, +(location.hash.match(/^#empezar-(\d)$/) || [])[1] || 1));
function InicioCorto({ ses, onArmar, onActivar }) {
  const [D, setD] = useState(null), [precio, setPrecio] = useState(null), [paso, setPaso] = useState(pasoDeHash), [falta, setFalta] = useState(false), [error, setError] = useState(''), [yendo, setYendo] = useState(false);
  const Dref = useRef(null), guardado = useRef(null), titulo = useRef(null); Dref.current = D;
  useEffect(() => {
    try { sessionStorage.removeItem('amor_bienvenida'); } catch (e) {}
    fetch(API + '?id=' + encodeURIComponent(ses.id) + '&k=' + encodeURIComponent(ses.token)).then(r => r.json()).then(j => {
      const d = Object.assign({ mensajes: [], fotos: [], qs: [], canciones: [], apagadas: [] }, j.datos); guardado.current = d; setD(d); setPrecio(j.precio || null);
      if (!(d.para || '').trim() && pasoDeHash() > 1) { history.replaceState(null, '', '#empezar'); setPaso(1); }
    }).catch(() => setError('No se pudo abrir tu regalo. Recarga la página.'));
    const h = () => { if (location.hash.startsWith('#empezar')) setPaso(pasoDeHash()); };
    addEventListener('popstate', h); return () => removeEventListener('popstate', h);
  }, []);
  const guardar = async () => {
    const d = Dref.current; if (!d || d === guardado.current) return true;
    try { await api({ accion: 'guardar', id: ses.id, token: ses.token, datos: d }); guardado.current = d; setError(''); marcarArmo(); return true; }
    catch (e) { setError('No se pudo guardar: ' + e.message); return false; }
  };
  useEffect(() => { if (!D || D === guardado.current) return; const t = setTimeout(guardar, 900); return () => clearTimeout(t); }, [D]);
  useEffect(() => { scrollTo(0, 0); if (D && titulo.current) titulo.current.focus({ preventScroll: true }); }, [paso]);
  const ir = async n => {
    if (n > 1 && !(Dref.current.para || '').trim()) { setFalta(true); const el = document.getElementById('corto-para'); el && el.focus(); return; }
    if (!await guardar()) return;
    history.pushState(null, '', '#empezar-' + n); setPaso(n);
  };
  const salir = async fn => { if (yendo) return; setYendo(true); if (await guardar()) fn(); else setYendo(false); };
  const subir = async (blob, clase, onp, ctl = {}) => {
    const j = await api({ accion: 'subir', id: ses.id, token: ses.token, tipo: (blob.type || '').split(';')[0], bytes: blob.size, clase });
    if (ctl.cancelado) throw new Error('cancelado');
    await fetch(j.subida, { method: 'PUT', body: blob }); onp && onp(1); return j.ruta;
  };
  const borrar = (...rutas) => { rutas = rutas.filter(Boolean); if (rutas.length) api({ accion: 'borrar', id: ses.id, token: ses.token, rutas }).catch(() => {}); };
  if (!D) return error ? <main className="corto-in"><p className="error">{error}</p></main> : <CargaInicio />;
  const cambiar = (k, v) => setD(d => ({ ...d, [k]: v }));
  const para = (D.para || '').trim(), nf = (D.fotos || []).length, carta = (D.carta || '').trim();
  const hay = b => (D.fotos || []).reduce((a, f) => a + (f.peso || 0), 0) + b <= CUOTA;
  const algo = tieneAlgo(D);
  const pie = (atras, txt, fn, claro) => <div className="corto-pie">
    {atras && <button type="button" className="boton claro" onClick={() => history.back()}>Atrás</button>}
    <button type="button" className={'boton corto-sigue' + (claro ? ' claro' : '')} onClick={fn}>{txt}</button></div>;
  return (
    <div className="editor inicio corto">
      <div className="inicio-fondo" aria-hidden="true"><i className="b1" /><i className="b2" /><i className="b3" /><span className="grano" /></div>
      <header className="barra"><Marca /></header>
      <main className={'corto-in' + (paso === 4 ? ' corto-vista' : '')}>
        {paso < 4 && <div className="corto-avance" role="progressbar" aria-label="Avance" aria-valuemin="1" aria-valuemax="3" aria-valuenow={paso} aria-valuetext={`Paso ${paso} de 3`}>
          <span>Paso {paso} de 3</span><div>{[1, 2, 3].map(n => <i key={n} className={n <= paso ? 'on' : ''} />)}</div></div>}
        {/* cada paso entra con un fundido y un leve desplazamiento hacia arriba (fade + slide) */}
        <motion.div key={paso} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.32, ease: [0.23, 1, 0.32, 1] } }}>
          {paso === 1 && <form onSubmit={e => { e.preventDefault(); ir(2); }}>
            <h1 ref={titulo} tabIndex={-1}>¿Para quién es el regalo?</h1>
            <Maqueta paso={1} D={D} />
            <div className="tipos">{[['amor', 'amor', 'Pareja'], ['familia', 'casa', 'Familia'], ['amistad', 'amistad', 'Amistad']].map(([k, i, n]) => (
              <button type="button" key={k} aria-pressed={D.tipo === k} className={'tipo' + (D.tipo === k ? ' on' : '')} onClick={() => setD(d => conTipo(d, k))}><Ico n={i} t={28} />{n}</button>))}</div>
            {D.tipo === 'familia' && <div className="fila2">
              <Campo label="Se lo regalas a tu…"><select value={D.rolPara || 'madre'} onChange={e => { const p = e.target.value; setD(d => ({ ...d, rolPara: p, rolDe: HIJOS.includes(p) ? (HIJOS.includes(d.rolDe) ? 'padre' : d.rolDe || 'padre') : (HIJOS.includes(d.rolDe) ? d.rolDe : 'hijo') })); }}>{Object.entries(ROLES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Campo>
              <Campo label="Y tú eres su…"><select value={D.rolDe || 'hijo'} onChange={e => cambiar('rolDe', e.target.value)}>{Object.entries(ROLES).filter(([k]) => HIJOS.includes(D.rolPara) ? !HIJOS.includes(k) : HIJOS.includes(k)).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Campo>
            </div>}
            <Campo label="¿Cómo se llama?"><input id="corto-para" value={D.para || ''} maxLength={40} autoComplete="off" aria-invalid={falta && !para} aria-describedby={falta && !para ? 'corto-falta' : undefined} onChange={e => cambiar('para', e.target.value)} placeholder="Su nombre o como le dices" /></Campo>
            {falta && !para && <p className="error" id="corto-falta" role="alert">Escribe su nombre para seguir.</p>}
            <Campo label="¿Y tú?"><input value={D.de || ''} maxLength={40} autoComplete="given-name" onChange={e => cambiar('de', e.target.value)} placeholder="Tu nombre, para firmar la carta" /></Campo>
            {pie(false, 'Seguir con las fotos', () => ir(2))}
            <p className="corto-nota">Armarlo es gratis y no necesitas cuenta.</p>
          </form>}
          {paso === 2 && <>
            <h1 ref={titulo} tabIndex={-1}>Elige fotos con {para}</h1>
            <p className="corto-sub">Van en el cuadro de su cuarto. Con 3 a 5 ya se ve lindo, y puedes sumar más después.</p>
            <Maqueta paso={2} D={D} />
            <Fotos D={D} setD={setD} base="" subir={subir} borrar={borrar} hay={hay} guardar={guardar} />
            {pie(true, nf ? 'Seguir con la carta' : 'Seguir sin fotos', () => ir(3), !nf)}
          </>}
          {paso === 3 && <>
            <h1 ref={titulo} tabIndex={-1}>Escríbele una carta</h1>
            <p className="corto-sub">Unas pocas líneas bastan. Si no sabes cómo partir, usa una plantilla y cámbiala.</p>
            <Maqueta paso={3} D={D} />
            <Plantillas D={D} onUsar={t => cambiar('carta', t)} />
            <Campo label={'Tu carta para ' + para} hint={(D.carta || '').length.toLocaleString('es-CL') + ' de 5.000 letras'}><textarea rows={9} maxLength={5000} value={D.carta || ''} onChange={e => cambiar('carta', e.target.value)} /></Campo>
            {pie(true, carta ? 'Ver cómo queda' : 'Seguir sin carta', () => ir(4), !carta)}
          </>}
          {paso === 4 && <>
            <h1 ref={titulo} tabIndex={-1}>{algo ? `Así lo va a abrir ${para}` : `El cuarto de ${para}`}</h1>
            <p className="corto-sub">{algo ? 'Tócalo y recórrelo. Le puedes sumar canciones, tu voz, un video y juegos.' : 'Todavía está vacío. Agrégale fotos o una carta para que tenga algo tuyo.'}</p>
            <Vista datos={D} base="" slug={ses.slug} visible />
            <div className="corto-fin">
              {algo && <button type="button" className="boton corto-sigue" disabled={yendo} onClick={() => salir(onActivar)}>{precio ? `Activarlo por $${precio.monto.toLocaleString('es-CL')}` : 'Activarlo'}</button>}
              <button type="button" className={'boton' + (algo ? ' claro' : ' corto-sigue')} disabled={yendo} onClick={() => salir(onArmar)}>{algo ? 'Agregar más cosas' : 'Completar el regalo'}</button>
              <button type="button" className="enlace" onClick={() => history.back()}>Volver a la carta</button>
            </div>
          </>}
        </motion.div>
        {error && <p className="error" role="alert">{error}</p>}
      </main>
    </div>);
}

/* ---------- 7 dic: pantalla principal de quien regala: Armar el regalo o Ver respuestas (en una cabina telefónica) ----------
   #armar = el editor, #respuestas = la cabina; sin hash = el inicio. El botón atrás del celular vuelve al inicio (history.pushState) */
const vistaDeHash = () => location.hash.startsWith('#empezar') && esBorrador(store.get()) ? 'empezar' : location.hash === '#armar' ? 'armar' : location.hash === '#respuestas' ? 'respuestas' : location.hash === '#juegos' ? 'juegos' : 'inicio';
function Centro({ ses }) {
  const [vista, setVista] = useState(() => { const v = vistaDeHash(); if (v !== 'inicio') return v; try { if (sessionStorage.getItem('amor_bienvenida') || new URLSearchParams(location.search).get('editar')) { if (!esBorrador(ses)) return 'armar'; history.replaceState(null, '', location.pathname + location.search + '#empezar'); return 'empezar'; } } catch (e) {} return 'inicio'; });
  /* 17 dic: la caja de pago aparece cuando el regalo ya tiene algo, o si la persona la pide (desde la vista previa, la lámina final o el enlace de abajo) */
  const [verPago, setVerPago] = useState(false), alPago = useRef(false);
  /* vuelta desde Webpay: /amor/crear/?pago=ok|rechazado|anulado|error */
  const [pagoMsg, setPagoMsg] = useState(() => { const v = new URLSearchParams(location.search).get('pago'); if (v) history.replaceState(null, '', location.pathname + location.hash); return v; });
  const [pagando, setPagando] = useState(false), [errPago, setErrPago] = useState('');
  /* código de descuento: se valida en el servidor (GET ?precio=1&codigo=) y se manda con el pago */
  const [verCodigo, setVerCodigo] = useState(false), [codigo, setCodigo] = useState(''), [codigoOk, setCodigoOk] = useState(''), [msgCodigo, setMsgCodigo] = useState('');
  const aplicarCodigo = async e => {
    e && e.preventDefault(); const c = codigo.trim(); if (!c) return;
    setMsgCodigo('Revisando…');
    try {
      const r = await fetch(API + '?precio=1&codigo=' + encodeURIComponent(c)); const j = await r.json();
      if (!r.ok) { setMsgCodigo(j.error || 'Código no válido'); setCodigoOk(''); if (j.precio) setInfo(x => ({ ...x, precio: j.precio })); return; }
      setInfo(x => ({ ...x, precio: j })); setCodigoOk(c); setMsgCodigo(''); if (info && info.slug && !esBorrador(ses)) guardarCodigo(info.slug, c);
    } catch (err) { setMsgCodigo('No se pudo revisar el código. Revisa tu internet.'); }
  };
  const quitarCodigo = async () => { if (info && info.slug) guardarCodigo(info.slug, ''); setCodigoOk(''); setCodigo(''); setMsgCodigo(''); try { const j = await (await fetch(API + '?precio=1')).json(); setInfo(x => ({ ...x, precio: j })); } catch (e) {} };
  const pagar = async (s = ses, sigue = null) => {
    if (esBorrador(s)) { setCuenta('activar'); return; } /* sin cuenta: primero los datos, después Webpay */
    setPagando(true); setErrPago('');
    /* 13 dic: se avisa antes de pedir el pago, así el evento alcanza a salir mientras responde el servidor */
    marcarPagoIniciado(s.slug || (info && info.slug), sigue ? sigue.monto : info && info.precio && info.precio.monto);
    try {
      const j = await api({ accion: 'pago', id: s.id, token: s.token, monto: sigue ? sigue.monto : info.precio && info.precio.monto, codigo: (sigue ? sigue.codigo : codigoOk) || undefined });
      if (j.simulado) { location.href = location.pathname + '?pago=' + (j.gratis ? 'codigo' : 'ok'); return; } /* modo prueba */
      if (j.gratis) { location.href = location.pathname + '?pago=codigo'; return; } /* 12 dic: código de regalo gratis, sin Webpay */
      /* 9 dic: sin dirección o sin token el formulario se enviaba a esta misma página y Webpay nunca se abría */
      if (!j.url || !j.token) throw new Error('Webpay no respondió bien. Intenta de nuevo en unos minutos.');
      /* Webpay pide que el navegador envíe token_ws por POST a su dirección: un formulario oculto */
      const f = document.createElement('form'); f.method = 'POST'; f.action = j.url; f.target = '_self';
      const i = document.createElement('input'); i.type = 'hidden'; i.name = 'token_ws'; i.value = j.token; f.appendChild(i); document.body.appendChild(f); f.submit();
    } catch (e) { setErrPago(e.message); setPagando(false); }
  };
  /* 9 dic: Ver respuestas y Resultados de los juegos se abren solo cuando el regalo está activado (pagado o con tarjeta) y entregado (quien recibe ya lo abrió) */
  const [avisoVer, setAvisoVer] = useState(false);
  const [info, setInfo] = useState(null), [nuevos, setNuevos] = useState(0), [cuenta, setCuenta] = useState(false), [juego, setJuego] = useState(null), [jugando, setJugando] = useState(0);
  useEffect(() => { const h = () => setVista(vistaDeHash()); addEventListener('popstate', h); return () => removeEventListener('popstate', h); }, []);
  const ir = v => { history.pushState(null, '', location.pathname + location.search + (v === 'inicio' ? '' : '#' + v)); setVista(v); scrollTo(0, 0); };
  useEffect(() => {
    if (vista !== 'inicio') return;
    fetch(API + '?id=' + encodeURIComponent(ses.id) + '&k=' + encodeURIComponent(ses.token)).then(r => r.json().then(j => ({ ok: r.ok, j }))).then(({ ok, j }) => {
      if (!ok) throw new Error(j.error || 'No se pudo abrir');
      const d = j.datos || {}; setInfo({ abierto: !!j.abierto, slug: j.slug, de: d.de || '', para: d.para || '', telPara: d.telPara || '', tipo: d.tipo || 'amor', temporada: d.temporada || '', perfil: j.perfil || null, conAlgo: tieneAlgo(d), pago: j.pago || null, precio: j.precio || null, gadget: !!j.gadget, envio: j.envio || null, despacho: j.despacho || null });
      api({ accion: 'cabina', op: 'leer', r: j.slug, s: ses.token }).then(c => setNuevos((c.items || []).filter(x => !x.visto).length)).catch(() => {});
    }).catch(() => { store.set(null); location.reload(); });
  }, [vista]);
  useEffect(() => { if (info && pagoMsg === 'ok') marcarCompra(info.slug, info.pago); }, [info, pagoMsg]);
  useEffect(() => {
    if (!info || esBorrador(ses)) return;
    let sigue = null; try { sigue = JSON.parse(sessionStorage.getItem('cs_activar')); sessionStorage.removeItem('cs_activar'); } catch (e) {}
    if (sigue && info.pago && info.pago.necesita) { if (sigue.codigo) { setCodigoOk(sigue.codigo); setCodigo(sigue.codigo); } pagar(ses, sigue); return; }
    /* 13 dic: código que agregó al registrarse: se muestra ya agregado en «Activa el regalo», sin pedirlo de nuevo */
    const guardado = info.slug && info.pago && info.pago.necesita && !(info.precio && info.precio.descuento) && leerCodigo(info.slug);
    if (guardado) validarCodigo(guardado).then(pr => { setInfo(x => ({ ...x, precio: pr })); setCodigoOk(guardado); setCodigo(guardado); setMsgCodigo(''); })
      .catch(err => { if (!/fetch|network/i.test(err.message)) { guardarCodigo(info.slug, ''); setMsgCodigo('El código que agregaste al registrarte ya no sirve: ' + err.message); } });
    else if (info.slug && info.pago && !info.pago.necesita) guardarCodigo(info.slug, '');
  }, [info ? info.slug + ':' + !!(info.precio && info.precio.descuento) : '']);
  const activado = !!(info && info.pago && (info.pago.pagado || !info.pago.necesita)), entregado = !!(info && (info.abierto || nuevos > 0));
  const cerrado = !(activado && entregado);
  const abrirVer = v => cerrado ? setAvisoVer(true) : ir(v);
  const bajarAlPago = () => setTimeout(() => { const c = document.querySelector('.pago-caja'); if (c) c.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, 250);
  const irActivar = () => { setAvisoVer(false); setVerPago(true); bajarAlPago(); };
  /* desde la vista previa del inicio corto o la lámina final: vuelve al inicio con la caja de pago a la vista. «directo» abre además los datos para guardar el regalo */
  const alInicio = modo => { if (modo) { setVerPago(true); alPago.current = modo; } setInfo(null); ir('inicio'); };
  useEffect(() => { if (vista !== 'inicio' || !info || !alPago.current) return; const m = alPago.current; alPago.current = false; if (m === 'directo' && esBorrador(ses)) setCuenta('activar'); else bajarAlPago(); }, [vista, info]);
  if (vista === 'empezar') return <InicioCorto ses={ses} onArmar={() => { try { sessionStorage.setItem('amor_lam', '3'); } catch (e) {} ir('armar'); }} onActivar={() => alInicio('directo')} />;
  if (vista === 'armar') return <Editor ses={ses} onInicio={a => alInicio(a === 'pagar' ? 'ver' : '')} />;
  if (vista === 'respuestas') return info ? (
    <div className="cabina-amb">
      <div className="cabina-marco" aria-hidden="true"><span className="cabina-letrero-g">TELÉFONO</span></div>
      <Respuestas G={{ slug: info.slug, ses: ses.token, de: info.de, para: info.para, telPara: info.telPara, tipo: info.tipo }} volver="← Inicio" titulo="Te llamó" solo="mensajes" onCerrar={() => ir('inicio')} />
    </div>) : <CargaInicio />;
  /* resultados de los juegos: pantalla aparte, dentro de una consola rosada; los juegos se abren aquí mismo (quien regala no entra al cuarto) */
  if (vista === 'juegos') return info ? (
    <div className="juegos-amb">
      <div className="consola-marco" aria-hidden="true"><span className="consola-marca">ConSignificado <i>COLOR</i></span><span className="consola-cruz" /><span className="consola-ab"><i /><i /></span></div>
      <Respuestas G={{ slug: info.slug, ses: ses.token, de: info.de, para: info.para, telPara: info.telPara, tipo: info.tipo }} volver="← Inicio" titulo="Resultados de los juegos" solo="juegos" key={'j' + jugando}
        onCerrar={() => ir('inicio')} onJugar={h => setJuego(h)} />
      <AnimatePresence>{juego && <CapaJuegosEd info={info} ses={ses} juego={juego} onSalir={() => { setJuego(null); setJugando(n => n + 1); }} />}</AnimatePresence>
    </div>) : <CargaInicio />;
  return (
    <div className="editor inicio">
      {/* 7 dic: colores de la marca en pastel, siempre los mismos (no cambian con el tipo de regalo): manchas de color que se mueven despacio (aurora) y grano */}
      <div className="inicio-fondo" aria-hidden="true"><i className="b1" /><i className="b2" /><i className="b3" /><span className="grano" /></div>
      <header className="barra">
        <Marca />
        <button className="boton chico claro icono" aria-label="Mi cuenta" onClick={() => setCuenta(true)}><Ico n="persona" t={20} /></button>
      </header>
      {!info ? <CargaInicio /> : <main className="inicio-in">
        <motion.p className="mano inicio-hola" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>Hola{info.de ? ', ' + info.de : ''}</motion.p>
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.05 } }}>El regalo para <span className="nom">{info.para || 'quien quieres'}</span>{info.pago && info.pago.pagado && <span className="chip-activo">✓ Activado</span>}</motion.h1>
        <AnimatePresence>{pagoMsg && (
          <motion.div className={'pago-aviso ' + (pagoMsg === 'ok' || pagoMsg === 'codigo' ? 'ok' : 'mal')} initial={{ opacity: 0, y: -10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }} role="status">
            <span aria-hidden="true">{pagoMsg === 'ok' || pagoMsg === 'codigo' ? '🎉' : pagoMsg === 'anulado' ? '↩️' : '⚠️'}</span>
            <div><b>{pagoMsg === 'ok' ? '¡Pago recibido! El regalo está activo' : pagoMsg === 'codigo' ? '¡Listo! Tu código activó el regalo' : pagoMsg === 'rechazado' ? 'El pago fue rechazado' : pagoMsg === 'anulado' ? 'Cancelaste el pago' : 'No pudimos confirmar el pago'}</b>
              <small>{pagoMsg === 'ok' || pagoMsg === 'codigo' ? `Ya puedes enviárselo a ${info.para || 'quien recibe'}: entra aquí abajo y, en la última lámina, están el link, el QR y WhatsApp.` : pagoMsg === 'rechazado' ? 'No se cobró nada y tu regalo sigue guardado. Revisa el saldo y que la tarjeta tenga activadas las compras por internet, o prueba con otra.' : pagoMsg === 'anulado' ? 'No se cobró nada y tu regalo sigue guardado. Puedes activarlo cuando quieras.' : 'Si se te descontó el dinero, escríbenos antes de pagar de nuevo y lo revisamos.'}</small>
              {/* 17 dic: reintentar desde el mismo aviso. Si no se pudo confirmar, no se ofrece reintentar, para no cobrar dos veces */}
              {pagoMsg !== 'ok' && pagoMsg !== 'codigo' && <div className="pago-acc">
                {pagoMsg !== 'error' && info.pago && info.pago.necesita && !esBorrador(ses) && <button type="button" className="pago-reintentar" onClick={() => pagar()} disabled={pagando}>{pagando ? 'Abriendo Webpay…' : 'Reintentar el pago'}</button>}
                <a className="pago-ayuda" target="_blank" rel="noopener" href={'https://wa.me/56975265959?text=' + encodeURIComponent('Hola, tuve un problema al pagar mi regalo en ConSignificado.cl' + (info.slug ? ' (código ' + info.slug + ')' : ''))}>Pedir ayuda por WhatsApp</a></div>}
              {errPago && pagoMsg !== 'ok' && pagoMsg !== 'codigo' && <small className="pago-err">{errPago}</small>}</div>
            <button className="pago-x" onClick={() => setPagoMsg(null)} aria-label="Cerrar">✕</button>
          </motion.div>)}</AnimatePresence>
        <div className="inicio-ops">
          <motion.button className="inicio-op op-armar" onClick={() => { if (esBorrador(ses) && !info.conAlgo) { history.pushState(null, '', location.pathname + location.search + '#empezar'); setVista('empezar'); scrollTo(0, 0); } else ir('armar'); }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.12, type: 'spring', stiffness: 160, damping: 18 } }} whileTap={{ scale: 0.97 }}>
            <span className="op-arte op-regalo" aria-hidden="true"><Regalo3D /></span>
            <span className="op-txt"><b>{activado && info.conAlgo ? 'Editar y enviar el regalo' : info.conAlgo ? 'Seguir armando el regalo' : 'Armar regalo con significado'}</b><small>{info.conAlgo || !esBorrador(ses) ? 'Carta, fotos, canciones, mensajes… cada estación del cuarto.' : 'Parte con su nombre, unas fotos y una carta. Lo demás es opcional.'}</small></span>
            <span className="op-ir" aria-hidden="true">→</span>
          </motion.button>
        </div>
        {/* 17 dic: con el regalo vacío no se pide pagar; se dice cuánto va a costar y la caja se puede abrir igual */}
        {info.pago && info.pago.necesita && info.precio && !info.conAlgo && !verPago && <p className="pago-luego">Armarlo es gratis. Cuando esté listo, lo activas por ${info.precio.monto.toLocaleString('es-CL')}. <button type="button" onClick={irActivar}>Activarlo ahora</button></p>}
        {info.pago && info.pago.necesita && info.precio && (info.conAlgo || verPago) && (
          <motion.section className="pago-caja" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.08, type: 'spring', stiffness: 170, damping: 20 } }}>
            <div className="pago-txt">
              <b>Activa el regalo</b>
              <small>{esBorrador(ses) ? 'Ármalo gratis y sin cuenta, y revísalo con la vista previa.' : 'Ármalo y revísalo gratis con la vista previa.'} Para que {info.para || 'quien recibe'} lo pueda abrir, actívalo con un pago único.</small>
            </div>
            <div className="pago-precio">
              {info.precio.oferta && <span className="pago-oferta">🎄 {info.precio.oferta.nombre}</span>}
              {(info.precio.oferta || info.precio.descuento) && <s>${(info.precio.descuento ? info.precio.antes : info.precio.normal).toLocaleString('es-CL')}</s>}
              <strong>${info.precio.monto.toLocaleString('es-CL')}</strong>
              {info.precio.descuento ? <small className="pago-con-codigo">🏷️ {info.precio.descuento.nombre} · {info.precio.descuento.codigo}</small>
                : info.precio.oferta && <small>Solo regalo digital · hasta el {new Date(info.precio.oferta.hasta).toLocaleDateString('es-CL', { day: 'numeric', month: 'long' })}</small>}
            </div>
            {codigoOk ? <button className="pago-codigo-link" onClick={quitarCodigo}>Quitar el código</button>
              : !verCodigo ? <button className="pago-codigo-link" onClick={() => setVerCodigo(true)}>¿Tienes un código de descuento?</button>
              : <form className="pago-codigo" onSubmit={aplicarCodigo}>
                  <input value={codigo} onChange={e => setCodigo(e.target.value.toUpperCase())} placeholder="Escribe tu código" aria-label="Código de descuento" autoCapitalize="characters" autoComplete="off" autoFocus />
                  <button type="submit" disabled={!codigo.trim()}>Aplicar</button>
                </form>}
            {msgCodigo && <p className="pago-err">{msgCodigo}</p>}
            {info.precio.monto === 0
              ? <button className="pago-btn" onClick={() => pagar()} disabled={pagando}>{pagando ? 'Activando…' : 'Activar gratis'}</button>
              : <button className="pago-btn" onClick={() => pagar()} disabled={pagando}>{pagando ? 'Abriendo Webpay…' : <>Activar con <span className="webpay">Webpay</span></>}</button>}
            {errPago && <p className="pago-err">{errPago}</p>}
            {info.precio.monto !== 0 && <p className="pago-pie"><Ico n="candado" t={16} />Pago seguro con Transbank: tarjeta de débito, crédito o prepago.</p>}
          </motion.section>)}
        {esBorrador(ses) && info.conAlgo && <div className="borrador-aviso"><span aria-hidden="true">📱</span><div><b>Tu regalo está guardado solo en este celular</b><small>Guárdalo con tu correo para no perderlo y seguir desde otro celular. También te lo pedimos al activarlo.</small></div><button className="boton chico claro" onClick={() => setCuenta(true)}>Guardar mi avance</button></div>}
        {info.gadget && <EnvioCaja ses={ses} info={info} setInfo={setInfo} />}
        <div className="inicio-ops">
          <motion.button className={'inicio-op op-resp' + (cerrado ? ' op-cerrada' : '')} onClick={() => abrirVer('respuestas')} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.2, type: 'spring', stiffness: 160, damping: 18 } }} whileTap={{ scale: 0.97 }}>
            <span className="op-arte op-cabina" aria-hidden="true"><span className="mini-cabina"><i className="mc-letrero">TELÉFONO</i><i className="mc-vidrio" /><i className="mc-tel">📞</i></span></span>
            <span className="op-txt"><b>Ver respuestas</b><small>Las cartas, mensajes de voz y fotos que {info.para || 'quien recibe'} te mandó desde la cabina.</small></span>
            {cerrado ? <span className="op-candado" aria-label="Disponible cuando el regalo esté activado y entregado"><Ico n="candado" t={20} /></span> : nuevos > 0 ? <motion.span className="op-nuevos" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 12, delay: 0.5 }}>{nuevos} {nuevos === 1 ? 'nuevo' : 'nuevos'}</motion.span> : <span className="op-ir" aria-hidden="true">→</span>}
          </motion.button>
          <motion.button className={'inicio-op op-juegos' + (cerrado ? ' op-cerrada' : '')} onClick={() => abrirVer('juegos')} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.28, type: 'spring', stiffness: 160, damping: 18 } }} whileTap={{ scale: 0.97 }}>
            <span className="op-arte" aria-hidden="true"><span className="mini-consola"><i className="mco-pant"><b>♥</b></i><i className="mco-cruz" /><i className="mco-a" /><i className="mco-b" /></span></span>
            <span className="op-txt"><b>Resultados de los juegos</b><small>Cuánto se conocen, qué preferirían y quién tiene el récord. También puedes jugar.</small></span>
            {cerrado ? <span className="op-candado" aria-label="Disponible cuando el regalo esté activado y entregado"><Ico n="candado" t={20} /></span> : <span className="op-ir" aria-hidden="true">→</span>}
          </motion.button>
        </div>
      </main>}
      <AnimatePresence>{avisoVer && info && (
        <motion.div className="pop-fondo" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.25 } }} exit={{ opacity: 0, transition: { duration: 0.18 } }} onClick={e => { if (e.target === e.currentTarget) setAvisoVer(false); }}>
          <motion.div className="pop-info claro" role="dialog" aria-modal="true" aria-labelledby="popVerT" initial={{ opacity: 0, scale: 0.92, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.35, ease: [0.23, 1, 0.32, 1] } }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}>
            <span className="pop-ico" aria-hidden="true"><Ico n="candado" t={26} /></span>
            <p id="popVerT">Podrás ver las respuestas y los resultados de los juegos cuando el regalo esté <b>activado</b> y <b>entregado</b> a {info.para || 'quien recibe'}.</p>
            <ul className="pop-pasos">
              <li className={activado ? 'ok' : ''}><span aria-hidden="true">{activado ? '✓' : '1'}</span>{activado ? 'Regalo activado' : 'Activa el regalo'}</li>
              <li className={entregado ? 'ok' : ''}><span aria-hidden="true">{entregado ? '✓' : '2'}</span>{entregado ? `${info.para || 'Quien recibe'} ya lo abrió` : `Envíaselo y espera que ${info.para || 'quien recibe'} lo abra`}</li>
            </ul>
            {!activado && info.pago && info.pago.necesita ? <button className="boton pop-verde" autoFocus onClick={irActivar}>Activar ahora</button> : null}
            <button className={'boton' + (!activado && info.pago && info.pago.necesita ? ' claro' : '')} autoFocus={activado} onClick={() => setAvisoVer(false)}>Entendido</button>
          </motion.div>
        </motion.div>)}</AnimatePresence>
      <AnimatePresence>{cuenta && info && (
        <motion.div className="hoja-fondo" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.3 } }} exit={{ opacity: 0, transition: { duration: 0.2 } }} onClick={e => { if (e.target === e.currentTarget) setCuenta(false); }}>
          <motion.div className="hoja-cuenta" role="dialog" aria-modal="true" aria-label="Mi cuenta" initial={{ transform: 'translateY(100%)' }} animate={{ transform: 'translateY(0%)', transition: { duration: 0.5, ease: [0.32, 0.72, 0, 1] } }} exit={{ transform: 'translateY(100%)', transition: { duration: 0.25, ease: [0.23, 1, 0.32, 1] } }}>
            <div className="vista-cab"><b>{esBorrador(ses) ? (cuenta === 'activar' ? 'Antes de pagar' : 'Guardar mi avance') : 'Mi cuenta'}</b><button className="boton chico claro" onClick={() => setCuenta(false)}>Cerrar</button></div>
            {esBorrador(ses) ? <GuardarBorrador activar={cuenta === 'activar'} codigoListo={codigoOk} alListo={(s2, extra) => {
                /* ya con cuenta: se recarga como regalo normal y, si venía de «Activar», sigue directo a Webpay con el precio que vio
                   (o con el del código que escribió en el registro) */
                const c = codigoOk || (extra && extra.codigo) || '', monto = !codigoOk && extra && extra.precio ? extra.precio.monto : info.precio && info.precio.monto;
                if (cuenta === 'activar') try { sessionStorage.setItem('cs_activar', JSON.stringify({ monto, codigo: c })); } catch (e) {}
                location.replace(location.pathname); }} />
              : <Cuenta ses={ses} slug={info.slug} perfil={info.perfil} setPerfil={pf => setInfo(x => ({ ...x, perfil: typeof pf === 'function' ? pf(x.perfil) : pf }))} tx={T({ tipo: info.tipo })} />}
            <p className="pie">¿Dudas? Escríbenos a contacto@consignificado.cl · <a href="/terminos">Términos y privacidad</a></p>
          </motion.div>
        </motion.div>)}</AnimatePresence>
    </div>
  );
}
/* 2ª etapa (gadget con tarjeta NFC): dirección de envío de quien regala y estado del despacho */
const DESPACHO = { pendiente: ['📝', 'Dirección recibida', 'Pronto preparamos tu paquete.'], preparando: ['🎁', 'Preparando tu paquete', 'Estamos armando tu gadget.'],
  enviado: ['🚚', 'En camino', 'Tu paquete ya salió.'], entregado: ['✅', 'Entregado', '¡Tu gadget llegó!'], cancelado: ['⛔', 'Envío cancelado', 'Escríbenos si tienes dudas.'] };
let COMUNAS_CACHE = null;
function EnvioCaja({ ses, info, setInfo }) {
  const [abierto, setAbierto] = useState(false);
  const e = info.envio, d = info.despacho, est = d && DESPACHO[d.estado];
  const bloqueado = d && ['enviado', 'entregado'].includes(d.estado);
  return (
    <motion.section className="envio-caja" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.1, type: 'spring', stiffness: 170, damping: 20 } }}>
      <span className="envio-ico" aria-hidden="true">📦</span>
      <div className="envio-txt">
        <b>Envío de tu gadget</b>
        {e ? <small><strong>{e.nombre}</strong> · {e.calle} {e.numero}{e.depto ? ', ' + e.depto : ''}, {e.comuna}, {e.region}</small>
          : <small>La tarjeta NFC con tu regalo llega a la dirección que nos dejes aquí.</small>}
        {est && <span className={'envio-estado e-' + d.estado}>{est[0]} {est[1]}{d.empresa ? ' · ' + d.empresa : ''}</span>}
        {d && d.seguimiento && <small>N° de seguimiento: <strong>{d.seguimiento}</strong>{d.url && <> · <a href={d.url} target="_blank" rel="noopener noreferrer">Seguir el envío ↗</a></>}</small>}
      </div>
      {!bloqueado && <button className="envio-btn" onClick={() => setAbierto(true)}>{e ? 'Cambiar' : 'Agregar dirección'}</button>}
      {createPortal(<AnimatePresence>{abierto && <EnvioForm ses={ses} envio={e} nombreDe={info.de} onCerrar={() => setAbierto(false)} onListo={(env) => { setInfo(x => ({ ...x, envio: env, despacho: x.despacho || { estado: 'pendiente', at: env.at } })); setAbierto(false); }} />}</AnimatePresence>, document.body)}
    </motion.section>
  );
}
function EnvioForm({ ses, envio, nombreDe, onCerrar, onListo }) {
  const [f, setF] = useState(() => Object.assign({ nombre: nombreDe || '', telefono: '', region: '', comuna: '', calle: '', numero: '', depto: '', referencia: '' }, envio || {}));
  const [comunas, setComunas] = useState(COMUNAS_CACHE), [guardando, setGuardando] = useState(false), [err, setErr] = useState('');
  useEffect(() => { if (!COMUNAS_CACHE) fetch('/amor/comunas.json').then(r => r.json()).then(j => { COMUNAS_CACHE = j; setComunas(j); }).catch(() => setErr('No se pudo cargar la lista de comunas. Revisa tu internet.')); }, []);
  const set = k => ev => { const v = ev.target.value; setF(x => k === 'region' ? { ...x, region: v, comuna: '' } : { ...x, [k]: v }); };
  const reg = comunas && comunas.find(r => r.n === f.region);
  const guardar = async ev => {
    ev.preventDefault(); setGuardando(true); setErr('');
    try { const j = await api({ accion: 'envio', id: ses.id, token: ses.token, envio: f }); onListo(j.envio); }
    catch (x) { setErr(x.message || 'No se pudo guardar'); }
    setGuardando(false);
  };
  return (
    <motion.div className="hoja-fondo" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.3 } }} exit={{ opacity: 0, transition: { duration: 0.2 } }} onClick={ev => { if (ev.target === ev.currentTarget) onCerrar(); }}>
      <motion.form className="hoja-cuenta envio-form" onSubmit={guardar} role="dialog" aria-modal="true" aria-label="Dirección de envío"
        initial={{ transform: 'translateY(100%)' }} animate={{ transform: 'translateY(0%)', transition: { duration: 0.5, ease: [0.32, 0.72, 0, 1] } }} exit={{ transform: 'translateY(100%)', transition: { duration: 0.25, ease: [0.23, 1, 0.32, 1] } }}>
        <div className="vista-cab"><b>Dirección de envío</b><button type="button" className="boton chico claro" onClick={onCerrar}>Cerrar</button></div>
        <p className="envio-intro">¿A dónde enviamos el gadget? Puede ser a tu casa o directo a quien recibe el regalo.</p>
        <label className="ef-full">Nombre de quien recibe el paquete<input required value={f.nombre} onChange={set('nombre')} autoComplete="name" maxLength={80} /></label>
        <label className="ef-full">Teléfono de contacto<input required type="tel" inputMode="tel" value={f.telefono} onChange={set('telefono')} autoComplete="tel" placeholder="+56 9 1234 5678" maxLength={20} /></label>
        <label>Región<select required value={f.region} onChange={set('region')} autoComplete="address-level1"><option value="">Elige…</option>{(comunas || []).map(r => <option key={r.id} value={r.n}>{r.n}</option>)}</select></label>
        <label>Comuna<select required value={f.comuna} onChange={set('comuna')} disabled={!reg} autoComplete="address-level2"><option value="">{reg ? 'Elige…' : 'Primero la región'}</option>{(reg ? reg.c : []).map(c => <option key={c}>{c}</option>)}</select></label>
        <label className="ef-calle">Calle o avenida<input required value={f.calle} onChange={set('calle')} autoComplete="address-line1" maxLength={120} placeholder="Ej. Vicuña Mackenna" /></label>
        <label className="ef-num">Número<input required value={f.numero} onChange={set('numero')} inputMode="numeric" maxLength={12} placeholder="1234" /></label>
        <label className="ef-full">Depto, casa o block <small>(opcional)</small><input value={f.depto} onChange={set('depto')} autoComplete="address-line2" maxLength={40} placeholder="Ej. Depto 502, Torre B" /></label>
        <label className="ef-full">Referencia <small>(opcional)</small><input value={f.referencia} onChange={set('referencia')} maxLength={160} placeholder="Ej. Portón verde, dejar en conserjería" /></label>
        {err && <p className="pago-err ef-full">{err}</p>}
        <button className="pago-btn ef-full" disabled={guardando || !comunas}>{guardando ? 'Guardando…' : 'Guardar dirección'}</button>
        <p className="pie ef-full">Usamos estos datos solo para despachar tu pedido.</p>
      </motion.form>
    </motion.div>
  );
}
/* regalo dibujado (SVG) con caja ciruela, cinta y moño ámbar, luz y sombra; la tapa salta un poco cada tanto */
const Regalo3D = () => (
  <svg className="regalo-svg" viewBox="0 0 120 120" width="104" height="104">
    <defs>
      <linearGradient id="rgCaja" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6b4a86" /><stop offset="1" stopColor="#2B1B36" /></linearGradient>
      <linearGradient id="rgLado" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3a2549" /><stop offset="1" stopColor="#24152e" /></linearGradient>
      <linearGradient id="rgTapa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8a64a8" /><stop offset="1" stopColor="#4a3060" /></linearGradient>
      <linearGradient id="rgCinta" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffc27a" /><stop offset=".55" stopColor="#FF8C12" /><stop offset="1" stopColor="#c86400" /></linearGradient>
      <radialGradient id="rgSombra"><stop offset="0" stopColor="rgba(43,27,54,.35)" /><stop offset="1" stopColor="rgba(43,27,54,0)" /></radialGradient>
    </defs>
    <ellipse cx="60" cy="108" rx="42" ry="7" fill="url(#rgSombra)" />
    <path d="M22 54 L60 66 L60 106 L22 94 Z" fill="url(#rgCaja)" />
    <path d="M60 66 L98 54 L98 94 L60 106 Z" fill="url(#rgLado)" />
    <path d="M39 59 L47 61.5 L47 101.5 L39 99 Z" fill="url(#rgCinta)" /><path d="M73 61.5 L81 59 L81 99 L73 101.5 Z" fill="#d97510" />
    <g className="rg-tapa">
      <path d="M18 46 L60 34 L102 46 L60 58 Z" fill="url(#rgTapa)" />
      <path d="M18 46 L60 58 L60 66 L18 54 Z" fill="#5a3b74" /><path d="M60 58 L102 46 L102 54 L60 66 Z" fill="#3a2549" />
      <path d="M37 40.5 L45 38.3 L87 50.3 L79 52.5 Z" fill="url(#rgCinta)" /><path d="M75 38.3 L83 40.5 L41 52.5 L33 50.3 Z" fill="#ffb15c" />
      <path d="M60 44 C48 26 34 30 42 40 C46 45 55 45 60 44 Z" fill="url(#rgCinta)" stroke="#c86400" strokeWidth=".8" />
      <path d="M60 44 C72 26 86 30 78 40 C74 45 65 45 60 44 Z" fill="url(#rgCinta)" stroke="#c86400" strokeWidth=".8" />
      <circle cx="60" cy="43.5" r="4.2" fill="#ffb15c" stroke="#c86400" strokeWidth=".8" />
      <path d="M24 46.5 L58 37" stroke="rgba(255,255,255,.35)" strokeWidth="1.4" strokeLinecap="round" />
    </g>
    <path d="M25 58 L25 88" stroke="rgba(255,255,255,.18)" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
function CapaJuegosEd({ info, ses, juego, onSalir }) {
  const ref = useRef(null);
  useEffect(() => { abrirJuego(ref.current, { slug: info.slug, ses: ses.token, soy: 'de', de: info.de, para: info.para, telDe: '', telPara: info.telPara, tipo: info.tipo, fotos: [], salir: onSalir, volverTxt: '← Volver a los resultados' }, juego); return () => cerrarJuego(); }, [juego]);
  return <motion.div className="cj" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}><div ref={ref} /></motion.div>;
}
const CargaInicio = () => <div className="cargando-inicio"><span className="mano">Abriendo tu regalo…</span></div>;
createRoot(document.getElementById('app')).render(<MotionConfig reducedMotion="user"><Raiz /></MotionConfig>);

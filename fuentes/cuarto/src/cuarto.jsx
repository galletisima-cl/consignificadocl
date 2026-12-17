import { lugarTxt } from './lugares.js';
import './prueba.js'; /* modo prueba: el regalo «modo-prueba» vive solo en este navegador (ver /amor/prueba/) */
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig, motion, AnimatePresence, PresenceContext } from 'motion/react';
import { RECUERDOS, NOTAS, MENSAJES, cajaDeMusica, crearEscena } from './rincon3d.js';
import { TiempoJuntos, Telescopio, Planner, Consola } from './extras4.jsx';
import { Cabina } from './cabina.jsx';
import { Guia, LlaveIco, Vinilo, ListaCanciones } from './guia.jsx';
import { abrirJuego, cerrarJuego } from './juegos.js';
import { Respuestas } from './respuestas.jsx';
import { regaloDe, sentidoValido } from './sentido3d.js';
import { Lacre, estiloPapel } from './papel.jsx';
import { papel as sonidoPapel, aguja as sonidoAguja, foto as sonidoFoto } from './sonidos.js';

/* ---------- datos del regalo ---------- */
const spotify = u => { const m = String(u || '').match(/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist)\/(\w+)/); return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null; };
const fechaLocal = (f, h = '00:00') => /^\d{4}-\d{2}-\d{2}$/.test(f || '') ? new Date(f + 'T' + (h || '00:00') + ':00') : null;
/* 11 dic: contenido del regalo de ejemplo (Pedro para Ana) que se abre desde la portada. Sin personas reales: las "fotos"
   son ilustraciones de la web. CANCION_EJEMPLO: pega aquí un link de Spotify o YouTube; vacío = el tocadiscos dice que no hay canciones. */
const CANCION_EJEMPLO = 'https://open.spotify.com/track/5iwz1NiezX7WWjnCgY5TH4'; /* Calma - Remix (Pedro Capó y Farruko) */
const CARTA_EJEMPLO = 'Ana:\n\nTe armé este rincón porque cuando te tengo al frente no me alcanzan las palabras. Aquí guardé lo que me hace sonreír cuando pienso en nosotros: la noche de nuestra primera cita, la canción que cantamos mal en el auto y todas las veces que me esperaste con un café.\n\nGracias por tu paciencia, por tus abrazos largos y por hacer fácil lo difícil. Recorre con calma: cada rincón tiene algo que quiero que sepas.\n\nTe quiero hoy y en todos los panoramas que nos faltan.\n\nPedro';
const FOTOS_EJEMPLO = [['corazon', 'El día que todo empezó'], ['disco', 'La canción que cantamos mal en el auto'], ['telescopio', 'La noche de las estrellas fugaces'], ['calendario', 'Nuestro próximo panorama'], ['radio', 'Tus audios de buenos días'], ['cuadro', 'Todas las fotos que nos faltan']]
  .map(([k, cap]) => ({ url: '/amor/crear/estaciones/' + k + '.webp', cap }));
const DEMO = { canciones: CANCION_EJEMPLO ? [CANCION_EJEMPLO] : [], apagadas: [], qs: [], tl: [], fecha: '2024-11-17', rolPara: '', wrapped: true, ocultas: [], telDe: '', soy: null, protegido: false, abierto: true, slug: null, ses: '', de: 'Pedro', para: 'Ana', tipo: 'amor', desde: new Date('2024-11-17T20:30:00'), carta: CARTA_EJEMPLO, mensajes: MENSAJES, fotos: FOTOS_EJEMPLO, voz: null, cancion: '', yt: '', video: null, notas: NOTAS, cieloFecha: new Date('2024-11-17T22:00:00'), lugar: 'Santiago, Chile', final: '', juegos: true, sentido: { t: 'flor', k: 'copihue', nota: '' } };
function armarDatos(j) {
  const d = j.datos || {}, base = j.base || '';
  const razones = (d.razones || []).map(r => r.t).filter(Boolean);
  const mensajes = (d.mensajes && d.mensajes.length ? d.mensajes : razones).slice(0, 20);
  const c = d.cielo || {};
  return {
    slug: j.slug, ses: '', de: d.de || '', para: d.para || '', tipo: d.tipo || 'amor', temporada: d.temporada || '',
    desde: fechaLocal(d.fecha) || new Date(), carta: d.carta || '', mensajes,
    fotos: (d.fotos || []).map(f => ({ url: base + f.ruta, cap: f.cap || '' })),
    voz: d.voz ? base + d.voz.ruta : null, cancion: d.cancion || '', canciones: (d.canciones && d.canciones.length ? d.canciones : d.cancion ? [d.cancion] : []).filter(u => spotify(u) || idYoutube(u)), apagadas: d.apagadas || [], yt: d.yt || '', video: d.video ? base + d.video.ruta : null,
    notas: razones.length ? razones : NOTAS,
    cieloFecha: fechaLocal(c.f || d.fecha, c.h || '22:00') || new Date(), lugar: lugarTxt(c),
    final: d.final || '', juegos: !!j.juegos, sentido: d.sentido && d.sentido.t ? sentidoValido(d.sentido) : null,
    qs: (d.qs || []).map(q => ({ q: q.q, ops: (q.ops || []).map((o, i) => ({ o, ok: i === q.ok })).filter(x => String(x.o || '').trim()) })).filter(q => q.q && q.ops.length > 1 && q.ops.some(x => x.ok)),
    tl: (d.tl || []).filter(x => x.t && x.f).sort((a, b) => a.f < b.f ? -1 : 1), fecha: d.fecha || '', rolPara: d.rolPara || '',
    wrapped: !!d.wrapped && !(d.ocultas || []).includes('juegos'), ocultas: d.ocultas || [], telDe: d.telDe || '', telPara: d.telPara || '',
    prueba: j.slug === 'modo-prueba', soy: j.soy || null, protegido: !!j.protegido, abierto: !!j.abierto, cabina: !!j.cabina, nuevas: +j.nuevas || 0,
  };
}

const idYoutube = u => {
  const m = String(u || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/) || String(u || '').match(/^([A-Za-z0-9_-]{11})$/);
  return m ? m[1] : null;
};
/* ---------- recorrido automático ---------- */
const ESTACIONES = [
  ['reloj', 'El reloj', 'Cuenta el tiempo que llevamos juntos.'], ['calendario', 'El calendario', 'Nuestros próximos panoramas.'],
  ['carta', 'La carta', 'Escrita solo para ti.'], ['cuadro', 'El cuadro', 'Nuestras fotos.'],
  ['librero', 'El librero', 'Cada libro dorado guarda un mensaje.'], ['consola', 'La consola', 'Juegos para los dos.'],
  ['disco', 'El tocadiscos', 'Nuestra lista de canciones.'], ['telescopio', 'El telescopio', 'Mira el mar y el cielo de nuestra noche.'],
  ['tv', 'El televisor', 'Un video que grabé para ti.'], ['ventana', 'La ventana al mar', 'Baja la persiana y mira nuestro Wrapped.'],
  ['radio', 'La radiocasetera', 'Un mensaje con mi voz.'], ['corazon', 'El corazón', 'La sorpresa final.'],
];
/* ---------- Wrapped ---------- */
const TXW = {
  amor: { dias: 'días juntos', razones: 'razones por las que te amo', razC: 'razones para amarte', mom: 'momentos que marcaron nuestra historia', aniv: 'nuestro aniversario', anivDias: 'días para nuestro próximo aniversario', anivC: 'días al aniversario', titulo: 'Nuestra relación en números', sym: '♥' },
  familia: { dias: 'días juntos', razones: 'recuerdos sobre ti', razC: 'recuerdos sobre ti', mom: 'momentos que marcaron nuestra historia', titulo: 'Nuestra familia en números', sym: '♥' },
  amistad: { dias: 'días de amistad', razones: 'razones para ser amigos', razC: 'razones de amistad', mom: 'momentos que marcaron nuestra amistad', aniv: 'nuestro aniversario de amistad', anivDias: 'días para nuestro aniversario de amistad', anivC: 'días al aniversario', titulo: 'Nuestra amistad en números', sym: '★' },
};
const num = n => Math.round(n).toLocaleString('es-CL');
const fechaLarga = f => new Date(f + 'T00:00:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
function textosW(G) {
  const T = { ...(TXW[G.tipo] || TXW.amor) };
  if (G.tipo === 'familia') { const aHijo = ['hijo', 'hija'].includes(G.rolPara); Object.assign(T, { aniv: aHijo ? 'tu cumpleaños' : 'mi cumpleaños', anivDias: aHijo ? 'días para tu cumpleaños' : 'días para mi cumpleaños', anivC: aHijo ? 'días a tu cumpleaños' : 'días a mi cumpleaños' }); }
  return T;
}
function proxAniv(f) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f || '')) return null; const [, m, d] = f.split('-').map(Number), n = new Date(), hoy = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  let a = new Date(n.getFullYear(), m - 1, d); if (a < hoy) a = new Date(n.getFullYear() + 1, m - 1, d); return Math.round((a - hoy) / 864e5);
}
function slidesW(G) {
  const T = textosW(G), out = [], ms = Math.max(0, Date.now() - G.desde.getTime()), d = Math.floor(ms / 864e5);
  if (G.fecha) { out.push({ k: num(d), t: T.dias, s: 'desde el ' + fechaLarga(G.fecha) }); out.push({ k: num(ms / 36e5), t: 'horas compartidas', s: `y unos ${num(d * 100800 / 1e6)} millones de latidos (aprox.)` }); }
  if (G.tl.length) out.push({ k: G.tl.length, t: T.mom, s: 'el primero: ' + G.tl[0].t });
  if (G.fotos.length) out.push({ k: G.fotos.length, t: 'fotos que guardamos para este regalo' });
  if (G.canciones.length) out.push({ k: G.canciones.length, t: G.canciones.length > 1 ? 'canciones en nuestra lista' : 'canción que es nuestra', s: 'búscalas en el tocadiscos' });
  const na = proxAniv(G.fecha); if (na != null) out.push({ k: na === 0 ? '¡Hoy!' : na, t: na === 0 ? 'es ' + T.aniv : T.anivDias });
  out.push({ k: T.sym, t: 'Y esto recién empieza', s: `${G.de} + ${G.para}` });
  const bg = ['#c8102e', '#7a0a1c', '#d6336c', '#4a1f8c', '#b3123b', '#0f0b24', '#8c2f39'];
  return out.map((x, i) => ({ ...x, bg: bg[i % bg.length] }));
}
function infoPersiana(G) {
  const T = textosW(G), ms = Math.max(0, Date.now() - G.desde.getTime()), na = proxAniv(G.fecha), filas = [];
  filas.push([num(ms / 36e5), 'horas compartidas']);
  if (G.fotos.length) filas.push([String(G.fotos.length), 'fotos en este regalo']);
  if (na != null) filas.push([na === 0 ? '¡Hoy!' : String(na), T.anivC]);
  return { sub: T.titulo, grande: num(ms / 864e5), grandeT: T.dias, filas };
}
function Wrapped({ G, onCerrar }) {
  const L = useRef(slidesW(G)).current; const [i, setI] = useState(0); const D = 4500;
  useEffect(() => { if (i >= L.length) { onCerrar(true); return; } const t = setTimeout(() => setI(v => v + 1), D); return () => clearTimeout(t); }, [i]);
  if (i >= L.length) return null; const x = L[i];
  return (
    <motion.div className="story" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="story-top"><div className="barras">{L.map((_, j) => <i key={j} className={j < i ? 'hecha' : j === i ? 'corre' : ''} style={{ '--d': D + 'ms' }}><b key={j === i ? 'c' + i : 'n'} /></i>)}</div>
        <div className="story-fila"><span className="mano">Nuestro Wrapped</span><button className="cerrar" aria-label="Cerrar" onClick={() => onCerrar(false)}>✕</button></div></div>
      <AnimatePresence mode="wait">
        <motion.div key={i} className="slide" style={{ background: x.bg }} onClick={e => { const r = e.currentTarget.getBoundingClientRect(); setI(v => Math.max(0, v + ((e.clientX - r.left) < r.width / 3 ? -1 : 1))); }}
          initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.35 }}>
          <motion.div className="k" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 180, damping: 12, delay: 0.1 }}>{x.k}</motion.div>
          <motion.div className="t" initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>{x.t}</motion.div>
          {x.s && <motion.div className="s" initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} transition={{ delay: 0.55 }}>{x.s}</motion.div>}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
/* ---------- corazón: preguntas para desbloquear la sorpresa ---------- */
/* fecha de la luna: la que eligió quien regala o, si no, la del cielo de esa noche */
const fechaSentido = G => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((G.sentido && G.sentido.f) || ''); return m ? new Date(+m[1], m[2] - 1, +m[3], 22) : G.cieloFecha; };
const barajar = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
function Corazon({ G, desbloqueado, onListo }) {
  const [qi, setQi] = useState(0); const [msg, setMsg] = useState(''); const [mal, setMal] = useState(-1);
  const ops = React.useMemo(() => desbloqueado || !G.qs[qi] ? [] : barajar(G.qs[qi].ops), [qi, desbloqueado]);
  const R = regaloDe(G.sentido, fechaSentido(G), G.tipo);
  if (desbloqueado) return (<>
    {R && <div className="sentido-tarjeta">
      <span className="sentido-e" aria-hidden>{R.e}</span>
      <p className="nota-chica">{G.de ? G.de + ' eligió para ti' : 'Elegido para ti'}</p>
      <p className="saludo">{R.n}</p>
      {R.trad && <p className="nota-chica sentido-trad">Según la tradición</p>}
      <p className="sentido-s">{R.s}</p>
      {G.sentido.nota && <p className="manuscrita sentido-nota">«{G.sentido.nota}»</p>}
    </div>}
    <p className="saludo">{R ? 'Y algo más…' : 'El último regalo'}</p>
    {G.final && <p className="manuscrita" style={{ whiteSpace: 'pre-wrap' }}>{G.final}</p>}
    <p><b>¡Se vienen 2 juegos!</b></p>
    <div className="item-mas off"><span>🥚</span><b>VirPet Monster</b><small>Próximamente</small></div>
    <div className="item-mas off" style={{ marginTop: 8 }}><span>🗝️</span><b>Escape Room</b><small>Próximamente</small></div>
    <p className="nota-chica">Mientras tanto, en la consola hay juegos para los dos.</p>
  </>);
  const q = G.qs[qi];
  return (<>
    <p className="nota-chica">Pregunta {qi + 1} de {G.qs.length} para desbloquear tu sorpresa</p>
    <p className="saludo">{q.q}</p>
    <div className="opciones">{ops.map((o, j) => <motion.button key={qi + '-' + j} className="item-mas" animate={mal === j ? { x: [0, -8, 8, -6, 6, 0] } : {}} transition={{ duration: 0.4 }}
      onClick={() => { if (o.ok) { setMsg(''); setMal(-1); if (qi + 1 >= G.qs.length) onListo(); else setQi(qi + 1); } else { setMal(j); setMsg('Casi… inténtalo otra vez.'); setTimeout(() => setMal(-1), 450); } }}><b>{o.o}</b></motion.button>)}</div>
    {msg && <p className="error">{msg}</p>}
  </>);
}
/* ?fondo=1: el cuarto como fondo de la portada (recorrido automático, sin textos ni botones encima) */
const FONDO = new URLSearchParams(location.search).has('fondo');
if (FONDO) document.documentElement.classList.add('fondo');
const AUTO = FONDO || new URLSearchParams(location.search).has('auto');
const SIN_INTRO = AUTO || new URLSearchParams(location.search).has('vista');
/* ---------- llegada: una llave abre el candado y entramos por la cerradura al cuarto ---------- */
function Llegada({ para, de, listo, onFin }) {
  const [fase, setFase] = useState('espera'); // espera → llave → gira → abre → zoom
  const t0 = useRef(performance.now());
  useEffect(() => {
    if (!listo || fase !== 'espera') return;
    const t = setTimeout(() => setFase('llave'), Math.max(0, 900 - (performance.now() - t0.current)));
    return () => clearTimeout(t);
  }, [listo, fase]);
  useEffect(() => {
    const pasos = { llave: ['gira', 950], gira: ['abre', 650], abre: ['zoom', 650], zoom: ['fin', 1100] };
    const p = pasos[fase]; if (!p) return;
    const t = setTimeout(() => p[0] === 'fin' ? onFin() : setFase(p[0]), p[1]); return () => clearTimeout(t);
  }, [fase]);
  const despues = f => ['llave', 'gira', 'abre', 'zoom'].indexOf(fase) >= ['llave', 'gira', 'abre', 'zoom'].indexOf(f);
  return (
    <motion.div className="llegada" initial={{ opacity: 1 }} animate={{ opacity: fase === 'zoom' ? 0 : 1 }} transition={{ duration: 1, ease: 'easeIn', delay: fase === 'zoom' ? 0.15 : 0 }}>
      <motion.p className="llegada-para mano" animate={{ opacity: despues('abre') ? 0 : 1, y: despues('abre') ? -20 : 0 }}>Para {para || 'ti'}</motion.p>
      <motion.div className="candado" initial={{ scale: 0.7, opacity: 0, y: 20 }}
        animate={fase === 'zoom' ? { scale: 16, opacity: 1, y: 0 } : { scale: 1, opacity: 1, y: 0, x: fase === 'gira' ? [0, -3, 3, -2, 0] : 0 }}
        transition={fase === 'zoom' ? { duration: 1.1, ease: [0.6, 0, 0.9, 0.4] } : { type: 'spring', stiffness: 120, damping: 14 }}>
        <svg viewBox="0 0 200 240" width="200" height="240" aria-hidden>
          <defs>
            <linearGradient id="oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe7a3" /><stop offset=".45" stopColor="#e8c46a" /><stop offset="1" stopColor="#a8741f" /></linearGradient>
            <linearGradient id="arco" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#9a9aa2" /><stop offset=".5" stopColor="#f1f1f4" /><stop offset="1" stopColor="#8a8a92" /></linearGradient>
          </defs>
          <motion.path d="M58 112 V70 a42 42 0 0 1 84 0 V112" fill="none" stroke="url(#arco)" strokeWidth="16" strokeLinecap="round"
            animate={despues('abre') ? { y: -26, rotate: -8 } : { y: 0, rotate: 0 }} style={{ originX: '58px', originY: '112px' }} transition={{ type: 'spring', stiffness: 260, damping: 9 }} />
          <rect x="30" y="104" width="140" height="120" rx="26" fill="url(#oro)" />
          <rect x="30" y="104" width="140" height="120" rx="26" fill="none" stroke="#8a5a12" strokeOpacity=".35" strokeWidth="3" />
          <circle cx="100" cy="152" r="13" fill="#3b1a10" /><path d="M93 158 L107 158 L103 190 L97 190 Z" fill="#3b1a10" />
          <circle cx="100" cy="152" r="5" fill="#000" opacity=".4" />
        </svg>
        <motion.svg className="llave" viewBox="0 0 160 60" width="150" height="56" aria-hidden
          initial={{ x: -250, y: 60, rotate: 25, opacity: 0 }}
          animate={despues('llave') ? { x: -42, y: 122, rotate: 0, scaleY: despues('gira') ? -1 : 1, opacity: fase === 'zoom' ? 0 : 1 } : { x: -230, y: [60, 50, 60], rotate: 18, scaleY: 1, opacity: 1 }}
          transition={despues('gira') ? { type: 'spring', stiffness: 200, damping: 12 } : { duration: 0.9, ease: [0.3, 0.7, 0.2, 1] }}>
          <circle cx="22" cy="30" r="18" fill="url(#oro)" stroke="#8a5a12" strokeWidth="2" /><circle cx="22" cy="30" r="7" fill="#2a1418" />
          <rect x="38" y="25" width="104" height="10" rx="3" fill="url(#oro)" /><rect x="118" y="35" width="8" height="12" fill="url(#oro)" /><rect x="132" y="35" width="8" height="16" fill="url(#oro)" />
        </motion.svg>
      </motion.div>
      <motion.p className="llegada-de" animate={{ opacity: despues('abre') ? 0 : listo ? 1 : 0.6 }}>{listo ? 'de ' + (de || 'alguien que te quiere') : 'Preparando tu regalo…'}</motion.p>
      {listo && fase !== 'zoom' && <button className="saltar" onClick={onFin}>Saltar</button>}
    </motion.div>
  );
} // portada: recorrido automático sin fin
/* ---------- abanico de fotos (fan of cards): la del frente grande y entera sobre blanco, las demás abiertas detrás ---------- */
function Abanico({ fotos, inicio, onCerrar, auto = false }) {
  const [i, setI] = useState(inicio || 0), n = fotos.length;
  useEffect(() => { if (!auto) return; const t = setInterval(() => setI(v => Math.min(n - 1, v + 1)), 2600); return () => clearInterval(t); }, [auto, n]);
  const ir = d => setI(v => (v + d + n) % n);
  const prim = useRef(true); useEffect(() => { if (prim.current) { prim.current = false; sonidoFoto(0.12); return; } sonidoFoto(); }, [i]);
  useEffect(() => { const k = e => { if (e.key === 'ArrowRight') ir(1); if (e.key === 'ArrowLeft') ir(-1); if (e.key === 'Escape') onCerrar(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [n]);
  const lado = Math.min(3, Math.floor((n - 1) / 2));
  const cartas = [];
  for (let d = -lado; d <= lado; d++) cartas.push({ d, k: (i + d + n * 10) % n });
  if (n > 1 && n % 2 === 0 && lado < 3) cartas.push({ d: lado + 1, k: (i + lado + 1) % n });
  return (
    <motion.div className="abanico" onClick={e => e.stopPropagation()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <button className="abanico-x" aria-label="Cerrar fotos" onClick={onCerrar}>✕</button>
      {/* 10 dic: las cartas quedan fuera del aviso de salida. Con motion 11, después de pasar de foto una carta nunca avisaba que
          terminó de salir: el abanico y el velo quedaban invisibles encima del cuarto y no se podía tocar nada hasta recargar */}
      <PresenceContext.Provider value={null}><div className="abanico-mesa">
        {cartas.sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).map(({ d, k }) => {
          const f = fotos[k], frente = d === 0;
          return (
            <motion.div key={k} className={'carta-foto' + (frente ? ' frente' : '')} style={{ zIndex: 10 - Math.abs(d) }}
              initial={false}
              animate={{ rotate: d * 8, x: d * 14 + '%', y: Math.abs(d) * 6, scale: frente ? 1 : 0.94 - Math.abs(d) * 0.03, opacity: Math.abs(d) > 3 ? 0 : 1 }}
              transition={{ type: 'spring', stiffness: 170, damping: 22 }}
              drag={frente && n > 1 ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.6}
              onDragEnd={(e, info) => { if (info.offset.x < -70 || info.velocity.x < -400) ir(1); else if (info.offset.x > 70 || info.velocity.x > 400) ir(-1); }}
              onClick={() => { if (!frente) setI(k); }}>
              <div className="carta-foto-in" style={f.img ? {} : { background: `linear-gradient(${f.c.join(',')})` }}>
                {f.img && <img src={f.img} alt="" draggable={false} />}
              </div>
            </motion.div>
          );
        })}
      </div></PresenceContext.Provider>
    </motion.div>
  );
}
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };

/* ---------- flechas ---------- */
const Chevron = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
function Flechas({ esc, oculto }) {
  const f = (cls, label, d, dy, dav, mov) => (
    <motion.button key={cls} className={'flecha ' + cls} aria-label={label} onClick={() => esc.current && esc.current.empujar(dy, dav)}
      animate={oculto ? { opacity: 0 } : { opacity: [0.8, 1, 0.8], ...mov }} transition={{ duration: 2.4, repeat: oculto ? 0 : Infinity, ease: 'easeInOut' }}
      style={{ pointerEvents: oculto ? 'none' : 'auto' }}>
      <Chevron d={d} />
    </motion.button>
  );
  return [
    f('izq', 'Mirar a la izquierda', 'M15 5l-7 7 7 7', 0.05, 0, { x: [0, -5, 0] }),
    f('der', 'Mirar a la derecha', 'M9 5l7 7-7 7', -0.05, 0, { x: [0, 5, 0] }),
    f('arr', 'Caminar hacia adelante', 'M5 15l7-7 7 7', 0, 0.035, { y: [0, -4, 0] }),
    f('aba', 'Caminar hacia atrás', 'M5 9l7 7 7-7', 0, -0.035, { y: [0, 4, 0] }),
  ];
}

/* ---------- grabadora ---------- */
function Grabadora({ onListo, onEjemplo }) {
  const [estado, setEstado] = useState('inicio');
  const [seg, setSeg] = useState(0);
  const [error, setError] = useState('');
  const rec = useRef(null), partes = useRef([]), reloj = useRef(null);
  useEffect(() => () => clearInterval(reloj.current), []);
  const empezar = async () => {
    setError('');
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      const tipo = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
      const r = new MediaRecorder(st, tipo ? { mimeType: tipo } : undefined);
      partes.current = [];
      r.ondataavailable = e => e.data.size && partes.current.push(e.data);
      r.onstop = () => { st.getTracks().forEach(t => t.stop()); clearInterval(reloj.current); const blob = new Blob(partes.current, { type: r.mimeType || 'audio/mp4' }); onListo(URL.createObjectURL(blob)); };
      r.start(); rec.current = r; setEstado('grabando'); setSeg(0);
      reloj.current = setInterval(() => setSeg(s => { if (s + 1 >= 60 && r.state !== 'inactive') r.stop(); return s + 1; }), 1000);
    } catch (e) { setError('No se pudo usar el micrófono. Puedes subir un audio desde tu celular.'); }
  };
  const parar = () => rec.current && rec.current.state !== 'inactive' && rec.current.stop();
  const subir = e => { const f = e.target.files[0]; if (f) onListo(URL.createObjectURL(f)); };
  return (
    <div className="grabadora">
      <p className="saludo">Tu mensaje de voz</p>
      <p>Grábalo y sonará en el tocadiscos. En el regalo lo graba quien regala desde el editor.</p>
      {estado === 'grabando'
        ? <button className="boton grabando" onClick={parar}><span className="punto-rec" /> Detener · 0:{String(seg).padStart(2, '0')}</button>
        : <button className="boton" onClick={empezar}>Grabar mensaje</button>}
      <div className="fila-sec">
        <label className="enlace">Subir un audio<input type="file" accept="audio/*" hidden onChange={subir} /></label>
        <button className="enlace" onClick={onEjemplo}>Melodía de ejemplo</button>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

/* ---------- radiocasetera: casete con Play / Pausa / Stop (7 dic) ----------
   Los carretes giran mientras suena (rotate infinito) y la cinta pasa de un carrete al otro según el avance (el carrete
   que recibe crece). El audio sigue sonando si se cierra; se detiene con Stop o con el botón flotante. */
const reloj = s => !isFinite(s) ? '0:00' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function Casete({ audio, suena, onPlay, onPausa, onStop, de, para }) {
  const [, setT] = useState(0);
  useEffect(() => { const i = setInterval(() => setT(x => x + 1), 250); return () => clearInterval(i); }, []);
  const a = audio.current, cur = a ? a.currentTime : 0, dur = a && isFinite(a.duration) ? a.duration : 0, k = dur ? Math.min(1, cur / dur) : 0;
  const estado = suena ? 'suena' : a ? 'pausa' : 'parado';
  const carrete = (lado, r) => (
    <div className={'cs-carrete ' + lado}>
      <div className="cs-cinta" style={{ transform: `scale(${r})` }} />
      <motion.div className="cs-eje" animate={suena ? { rotate: 360 } : {}} transition={suena ? { duration: 2.2, repeat: Infinity, ease: 'linear' } : { duration: 0 }}><i /><i /><i /></motion.div>
    </div>
  );
  return (
    <div className="casete-panel">
      <p className="saludo">La radiocasetera</p>
      <div className={'casete' + (suena ? ' on' : '')}>
        <div className="cs-etiqueta"><span className="mano">Para {para || 'ti'}</span><small>Lado A · un mensaje de {de || 'alguien que te quiere'}</small></div>
        <div className="cs-ventana">{carrete('izq', 1 - k * 0.55)}{carrete('der', 0.45 + k * 0.55)}</div>
        <div className="cs-base"><i /><i /><i /><i /></div>
      </div>
      <div className="cs-tiempo"><span>{reloj(cur)}</span><div className="cs-barra" style={{ '--k': k }} /><span>{reloj(dur)}</span></div>
      <div className="cs-teclas" role="group" aria-label="Controles de la radiocasetera">
        <button className="cs-tecla" onClick={onStop} disabled={estado === 'parado'} aria-label="Stop"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" /></svg><small>STOP</small></button>
        {estado === 'suena'
          ? <button className="cs-tecla play on" onClick={onPausa} aria-label="Pausa"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><rect x="6" y="5" width="4.2" height="14" rx="1" fill="currentColor" /><rect x="13.8" y="5" width="4.2" height="14" rx="1" fill="currentColor" /></svg><small>PAUSA</small></button>
          : <button className="cs-tecla play" onClick={onPlay} aria-label="Play"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M7 5v14l12-7z" fill="currentColor" /></svg><small>PLAY</small></button>}
      </div>
    </div>
  );
}
/* ---------- estaciones recorridas: lista en la orilla derecha (7 dic) ----------
   Cada estación queda marcada al abrirla (también en el recorrido automático). Cuando están todas, aparece el corazón.
   Se puede plegar a una píldora con el avance (anillo con conic-gradient). */
const NOMBRE_CORTO = { reloj: 'Reloj', calendario: 'Calendario', carta: 'Carta', cuadro: 'Fotos', librero: 'Librero', consola: 'Consola', disco: 'Tocadiscos', telescopio: 'Telescopio', tv: 'Televisor', ventana: 'Ventana', radio: 'Radiocasetera', corazon: 'Corazón' };
function Estaciones({ lista, vistos, finales, onIr, onCerrar }) {
  const n = lista.filter(k => vistos.includes(k)).length, tot = lista.length, todo = n >= tot;
  useEffect(() => { const h = e => { if (!e.target.closest('.estaciones,.herr-est')) onCerrar(); }; const t = setTimeout(() => addEventListener('pointerdown', h), 50); return () => { clearTimeout(t); removeEventListener('pointerdown', h); }; }, []);
  return (
    <motion.div className={'estaciones' + (todo ? ' completa' : '')} initial={{ opacity: 0, y: -10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.97 }} transition={{ type: 'spring', stiffness: 320, damping: 26 }} style={{ transformOrigin: 'top right' }}>
      <div className="est-cab"><b>{todo ? '¡Todo abierto!' : 'Estaciones'}</b><small>{n}/{tot}</small></div>
      <ul>
        {lista.map(k => { const ok = vistos.includes(k); return (
          <li key={k}><button className={ok ? 'ok' : ''} onClick={() => onIr(k)}>
            <span className="est-check">{ok && <svg viewBox="0 0 16 16"><path d="M3.5 8.4l3 3 6-6.6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>}</span>
            <span className="est-n">{NOMBRE_CORTO[k] || k}</span></button></li>); })}
        {finales.map(k => <li key={k}><button className="est-cor" onClick={() => onIr(k)}><span className="est-check">{k === 'corazon' ? '♥' : '★'}</span><span className="est-n">{NOMBRE_CORTO[k]}</span></button></li>)}
        {!todo && <li className="est-pista">Ábrelas todas y aparecen la consola y el corazón.</li>}
      </ul>
    </motion.div>
  );
}
/* ---------- juegos de la consola: capa sobre el cuarto (antes saltaban a la app antigua) ---------- */
function CapaJuegos({ G, juego, onSalir }) {
  const ref = useRef(null);
  useEffect(() => {
    /* 10 dic: no se pregunta quién juega. En el cuarto juega quien recibe (quien regala se va al editor, que pasa soy 'de') */
    const soy = G.soy || 'para';
    abrirJuego(ref.current, { slug: G.slug, ses: G.ses, soy, de: G.de, para: G.para, telDe: G.telDe, telPara: G.telPara, tipo: G.tipo, fotos: G.fotos, salir: onSalir }, juego);
    return () => cerrarJuego();
  }, [juego]);
  return <motion.div className="cj" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}><div ref={ref} /></motion.div>;
}

/* ---------- interfaz ---------- */
function App({ G }) {
  const lienzoRef = useRef(null), esc = useRef(null), musica = useRef(null), audio = useRef(null);
  const [listo, setListo] = useState(false);
  const [modal, setModal] = useState(null);
  const [suena, setSuena] = useState(false);
  const [voz, setVoz] = useState(null);
  const [video, setVideo] = useState(() => G.yt || (G.slug ? '' : leer('rincon-video') || ''));
  const nota = useRef(0);
  const [giro, setGiro] = useState(false);
  const [avisoGiro, setAvisoGiro] = useState('');
  const [pista, setPista] = useState(true);
  const [foco, setFoco] = useState(null);
  const [mas, setMas] = useState(false);
  const [intro, setIntro] = useState(!SIN_INTRO);
  const [tour, setTour] = useState(-1);
  const [wrap, setWrap] = useState(false);
  const [juego, setJuego] = useState(null);
  const [nuevas, setNuevas] = useState(G.nuevas || 0);
  /* tocadiscos: el video de YouTube avisa por mensajes (API del reproductor) si terminó (estado 0) o si no se puede ver
     incrustado (errores 101/150: su dueño no lo permite; 100: borrado o privado). Al terminar pasa a la siguiente; con error, la salta */
  const ytLista = useRef(null); const [fallo, setFallo] = useState(null); const modalLista = useRef(null);
  const escucharYt = () => { const w = ytLista.current && ytLista.current.contentWindow; if (w) { w.postMessage(JSON.stringify({ event: 'listening', id: 'lista', channel: 'widget' }), '*'); w.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*'); } };
  useEffect(() => {
    const h = e => {
      if (!/youtube(-nocookie)?\.com$/.test((() => { try { return new URL(e.origin).hostname; } catch (x) { return ''; } })()) || typeof e.data !== 'string') return;
      let d; try { d = JSON.parse(e.data); } catch (x) { return; }
      const m = modalLista.current; if (!m || m.tipo !== 'lista') return;
      const sig = () => setModal(v => v && v.tipo === 'lista' && v.i === m.i ? { tipo: 'lista', i: (m.i + 1) % G.canciones.length } : v);
      const estado = d.event === 'onStateChange' ? d.info : d.event === 'infoDelivery' && d.info ? d.info.playerState : undefined;
      if (estado === 0 && G.canciones.length > 1) sig();
      if (d.event === 'onError') { setFallo(m.i); if (G.canciones.length > 1) setTimeout(sig, 3500); }
    };
    addEventListener('message', h); return () => removeEventListener('message', h);
  }, []);
  /* videocasetera del televisor: Play / Pausa / Stop sobre el video grabado (<video>) o el de YouTube (mensajes postMessage de su API) */
  const vidRef = useRef(null), ytRef = useRef(null);
  const [vhs, setVhs] = useState('play');
  const vcr = op => {
    const v = vidRef.current, y = ytRef.current && ytRef.current.contentWindow;
    const yt = (func, args = []) => y && y.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    if (op === 'play') { if (v) v.play().catch(() => {}); else yt('playVideo'); setVhs('play'); }
    if (op === 'pausa') { if (v) v.pause(); else yt('pauseVideo'); setVhs('pausa'); }
    if (op === 'stop') { setVhs('stop'); if (v) { v.pause(); v.currentTime = 0; } else { yt('pauseVideo'); yt('seekTo', [0, true]); } }
  };
  /* pantalla de quien regala con lo que le respondió quien recibe (mensajes de la cabina y resultados de los juegos) */
  const [resp, setResp] = useState(false); const volverResp = useRef(false), volverConsola = useRef(null);
  const abrirResp = () => { setMas(false); setModal(null); detenerTourRef.current && detenerTourRef.current(); setResp(true); };
  const abrirJuegoCuarto = h => { setMas(false); setModal(null); detenerTourRef.current && detenerTourRef.current(); setJuego(h); };
  /* la llave: guía que presenta el cuarto (se abre sola la primera vez que quien recibe entra) */
  const [guia, setGuia] = useState(-1);
  const abrirGuia = () => { setMas(false); setModal(null); setFoco(null); detenerTourRef.current && detenerTourRef.current(); setGuia(0); };
  const [desb, setDesb] = useState(() => !G.slug || G.juegos || G.soy === 'de' || !G.qs.length || G.ocultas.includes('sorpresa') || !!leer('amor-ok-' + G.slug));
  /* cabina telefónica: queda con candado hasta cerrar la estación del corazón ya resuelta (quien regala la ve siempre abierta, con sus mensajes) */
  const [cabOk, setCabOk] = useState(() => G.soy === 'de' || G.cabina || !!leer('amor-cabina-' + (G.slug || 'muestra')));
  const cabOkRef = useRef(cabOk); cabOkRef.current = cabOk;
  const desbloquearCabina = () => {
    if (cabOkRef.current) return; cabOkRef.current = true; setCabOk(true);
    if (!G.vista) guardar('amor-cabina-' + (G.slug || 'muestra'), '1');
    if (G.slug && !G.vista && G.soy !== 'de') fetch('/api/regalo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'abierto', r: G.slug, s: G.ses, cabina: true }) }).catch(() => {});
    if (esc.current) { esc.current.cabina(true); esc.current.timbre(); }
    setTimeout(() => setModal({ tipo: 'avisoCabina' }), 700);
  };
  const irCabina = () => { setModal(null); setMas(false); detenerTour(); if (!esc.current) return; esc.current.enfocar('cabina'); setFoco('cabina'); setTimeout(() => accionRef.current('cabina'), 1800); };
  const ESTS = ESTACIONES.filter(e => !G.apagadas.includes(e[0]) && (e[0] !== 'librero' || G.mensajes.length));
  /* estaciones vistas (se guardan en este celular) y el corazón, que aparece al verlas todas.
     Quien regala, la vista previa del editor y la portada lo ven siempre; quien ya resolvió el corazón, también. */
  /* 7 dic: el corazón y la consola son el premio: aparecen cuando se abrieron todas las demás estaciones */
  const FINALES = ['consola', 'corazon'];
  const LISTA = ESTS.map(e => e[0]).filter(k => !FINALES.includes(k));
  const claveV = 'amor-vistas-' + (G.slug || 'muestra');
  const [vistos, setVistos] = useState(() => { try { return JSON.parse(leer(claveV) || '[]').filter(k => LISTA.includes(k)); } catch (e) { return []; } });
  const todoVisto = LISTA.every(k => vistos.includes(k));
  const corLibre = AUTO || !!G.vista || G.soy === 'de' || desb || !ESTS.some(e => e[0] === 'corazon');
  const corOn = corLibre || todoVisto;
  const corOnRef = useRef(corOn);
  const [avisoCor, setAvisoCor] = useState(false);
  const marcar = k => { if (!LISTA.includes(k)) return; setVistos(v => { if (v.includes(k)) return v; const n = [...v, k]; if (!G.vista && !AUTO) guardar(claveV, JSON.stringify(n)); return n; }); };
  /* al completar: se espera a que no haya nada abierto y se hace la aparición (la cámara va a la consola, aparece con giro y
     destellos; luego al corazón, que sube del pedestal girando; al final se suelta la cámara). En el recorrido no se mueve la cámara */
  const [pendAparece, setPendAparece] = useState(false);
  const [persAbajo, setPersAbajo] = useState(false); /* 10 dic: con la persiana abajo frente a la ventana, esa estación sigue abierta */
  const [verLista, setVerLista] = useState(false);
  const conLista = !AUTO && G.soy !== 'de' && LISTA.length > 0;
  useEffect(() => {
    if (corOn === corOnRef.current) return; corOnRef.current = corOn;
    if (!esc.current) return;
    if (corOn && !corLibre) setPendAparece(true); else { esc.current.corazon(corOn, false); esc.current.consola(corOn, false); }
  }, [corOn]);
  useEffect(() => {
    if (!pendAparece || modal || juego || wrap || persAbajo || !esc.current) return;
    setPendAparece(false); const e = esc.current, enTour = e.enRecorrido(), ts = [];
    setAvisoCor(true); ts.push(setTimeout(() => setAvisoCor(false), 6500));
    const conOn = ESTS.some(x => x[0] === 'consola'), corEnc = ESTS.some(x => x[0] === 'corazon');
    if (!enTour && conOn) { e.enfocar('consola'); setFoco('consola'); }
    ts.push(setTimeout(() => conOn && e.consola(true, true), enTour ? 0 : 1200));
    ts.push(setTimeout(() => { if (!enTour && corEnc) { e.enfocar('corazon'); setFoco('corazon'); } }, conOn ? 4200 : 0));
    ts.push(setTimeout(() => corEnc && e.corazon(true, true), conOn ? 5000 : 800));
    if (!enTour) ts.push(setTimeout(() => { e.soltarFoco(); setFoco(null); }, conOn ? 9800 : 5000));
  }, [pendAparece, modal, juego, wrap, persAbajo]);
  useEffect(() => { if (foco && foco !== 'ventana') setPersAbajo(false); }, [foco]); /* si se va a otro objeto, la ventana cuenta como cerrada */
  const iniciarTour = () => { setMas(false); setModal(null); setFoco(null); esc.current.rapido(AUTO); const ks = ESTS.map(e => e[0]); esc.current.recorrido(corOnRef.current ? ks : [...ks.filter(k => !FINALES.includes(k)), ...ks.filter(k => FINALES.includes(k))], AUTO ? 2.2 : 1.2); setTour(0); };
  const iniciarTourRef = useRef(null); iniciarTourRef.current = iniciarTour;
  /* en el recorrido (no en la portada) cada estación se activa sola: se abre, suena o se muestra unos segundos y sigue */
  const timerAct = useRef(null);
  const DUR = { reloj: 5000, calendario: 6000, cuadro: 8000, carta: 10000, consola: 5000, disco: 8000, librero: 7000, tv: 12000, telescopio: 6000 };
  const seguir = () => { clearTimeout(timerAct.current); if (cerrarRef.current) cerrarRef.current(); else esc.current && esc.current.pausarRecorrido(false); };
  const timers = useRef([]); const finVideo = useRef(null);
  const luego = (fn, ms) => { const t = setTimeout(fn, ms); timers.current.push(t); return t; };
  const limpiarT = () => { clearTimeout(timerAct.current); timers.current.forEach(clearTimeout); timers.current = []; finVideo.current = null; };
  const activar = k => {
    const e = esc.current; if (!e || AUTO) return; e.pausarRecorrido(true); limpiarT(); marcar(k);
    if (k === 'corazon') { accion('corazon'); luego(() => e.detenerRecorrido(), 300); return; }
    if (k === 'ventana') { if (G.wrapped && G.fecha) { if (e.persianaAbajo()) setWrap(true); else { setPersAbajo(true); e.persiana(true); } } else { setPersAbajo(!e.persianaAbajo()); e.persiana(!e.persianaAbajo()); luego(() => { e.persiana(false); e.pausarRecorrido(false); }, 4000); } return; }
    if (k === 'radio') { if (voz || G.voz) { marcar('radio'); tocarVoz(voz || G.voz); setModal({ tipo: 'casete' }); const a = audio.current; const fin = () => { limpiarT(); luego(seguir, 600); }; if (a) a.addEventListener('ended', fin); luego(() => { pararTodo(); seguir(); }, 90000); } else { accion('radio'); luego(seguir, 3500); } return; }
    if (k === 'tv') {
      accion('tv');
      if (G.video) {
        /* el televisor muestra el video completo antes de seguir (si el navegador bloquea el sonido, se reproduce en silencio) */
        finVideo.current = () => { finVideo.current = null; luego(seguir, 600); };
        luego(() => { const v = document.querySelector('.tele-pantalla video'); if (v && v.paused) { v.muted = true; v.play().catch(() => {}); } }, 1500);
        luego(() => finVideo.current && finVideo.current(), 5 * 60000);
      } else luego(seguir, 12000);
      return;
    }
    if (k === 'cuadro') { const n = FOTOS ? FOTOS.length : RECUERDOS.length; setModal({ tipo: 'cuadro', i: 0, auto: true }); luego(seguir, Math.max(4000, n * 2600 + 1200)); return; }
    if (k === 'librero') { const n = Math.max(1, G.mensajes.length); for (let j = 0; j < n; j++) luego(() => accion('libro:' + j), j * 5200); luego(seguir, n * 5200); return; }
    if (k === 'calendario') { setModal({ tipo: 'calendario', lista: true }); luego(seguir, 8000); return; }
    if (k === 'consola') { setModal({ tipo: 'consola', demo: true }); luego(seguir, 15500); return; }
    if (k === 'telescopio') { accion('telescopio'); luego(seguir, 44000); return; }
    accion(k);
    luego(seguir, DUR[k] || 6000);
  };
  const detenerTour = () => { limpiarT(); esc.current && esc.current.detenerRecorrido(); };
  const detenerTourRef = useRef(null); detenerTourRef.current = detenerTour;
  /* si la página queda en segundo plano (otra app, pantalla bloqueada), el recorrido se detiene: las animaciones no corren ahí y quedarían a medias */
  useEffect(() => { const v = () => { if (document.hidden && esc.current && esc.current.enRecorrido()) detenerTour(); }; document.addEventListener('visibilitychange', v); return () => document.removeEventListener('visibilitychange', v); }, []);
  /* 8 dic: con regalo con significado, el corazón se abre (se parte en dos y sube el regalo) y después aparece su tarjeta */
  const hayRegalo = !!regaloDe(G.sentido, fechaSentido(G), G.tipo);
  const abriendo = useRef(false);
  const abrirCorazon = () => {
    const e = esc.current; if (!e) return;
    if (abriendo.current) return; /* ya se está abriendo: la tarjeta aparece sola al final */
    if (e.corazonAbierto()) return setModal({ tipo: 'corazon' });
    abriendo.current = true; setModal(null); detenerTour(); e.enfocar('corazon'); setFoco('corazon'); e.abrirCorazon(true, true); e.latir();
    setTimeout(() => { abriendo.current = false; if (!modalRef.current) setModal({ tipo: 'corazon' }); }, 4300);
  };
  const desbloquear = () => {
    if (!G.vista) guardar('amor-ok-' + G.slug, '1'); setDesb(true); esc.current.latir();
    if (hayRegalo) { setModal(null); setTimeout(abrirCorazon, 450); }
    if (G.slug && !G.vista && G.soy !== 'de') fetch('/api/regalo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'abierto', r: G.slug, s: G.ses, juegos: true }) }).catch(() => {});
  };
  const ir = h => { if (G.vista) return; location.href = '/amor/?r=' + encodeURIComponent(G.slug) + '#' + h; };
  useEffect(() => { const t = setTimeout(() => setPista(false), 6000); return () => clearTimeout(t); }, []);

  const alternarGiro = async () => {
    if (giro) { esc.current.giroscopio(false); setGiro(false); setAvisoGiro(''); return; }
    try {
      const D = window.DeviceOrientationEvent;
      if (!D) throw new Error('no');
      if (typeof D.requestPermission === 'function') { const r = await D.requestPermission(); if (r !== 'granted') throw new Error('no'); }
      esc.current.giroscopio(true); setGiro(true); setAvisoGiro('Mueve el celular para mirar alrededor');
      setTimeout(() => { if (esc.current && !esc.current.giroFunciona()) setAvisoGiro('Este celular no entrega el movimiento aquí.'); }, 1500);
    } catch (e) { setAvisoGiro('Este navegador no permitió usar el movimiento del celular.'); }
    setTimeout(() => setAvisoGiro(''), 6000);
  };

  const pararTodo = () => {
    if (audio.current) { audio.current.pause(); audio.current = null; }
    if (musica.current) musica.current.stop();
    esc.current && (esc.current.musica(false), esc.current.radio(false)); setSuena(false);
  };
  const tocarVoz = url => {
    pararTodo();
    const a = new Audio(url); audio.current = a;
    a.onended = () => { esc.current.radio(false); setSuena(false); audio.current = null; };
    esc.current.radio(true); setSuena(true);
    a.play().then(() => { a.pause(); a.currentTime = 0; setTimeout(() => { if (audio.current === a) a.play().catch(() => {}); }, 1300); })
      .catch(() => { esc.current.radio(false); setSuena(false); });
  };
  const pausarVoz = () => { const a = audio.current; if (!a) return; a.pause(); esc.current && esc.current.radio(false); setSuena(false); };
  const seguirVoz = () => { const a = audio.current; if (!a) return tocarVoz(voz || G.voz); esc.current && esc.current.radio(true); setSuena(true); a.play().catch(() => { esc.current && esc.current.radio(false); setSuena(false); }); };
  const tocarEjemplo = () => {
    pararTodo(); setModal(null);
    if (!musica.current) musica.current = cajaDeMusica();
    esc.current.musica(true); setSuena(true); musica.current && musica.current.play();
  };

  const accion = a => {
    if (LISTA.includes(a)) marcar(a); else if (a.startsWith('libro:')) marcar('librero'); else if (a === 'persiana:abajo') marcar('ventana');
    if (a === 'listo') { if (AUTO) setTimeout(() => iniciarTourRef.current(), 1500); return setListo(true); }
    if (a.startsWith('tour:')) return setTour(+a.slice(5));
    if (a === 'tourfin') { limpiarT(); setTour(-1); if (AUTO) setTimeout(() => iniciarTourRef.current(), 2500); return; }
    if (a === 'persiana:abajo') { setPersAbajo(true); if (G.wrapped && G.fecha) setWrap(true); return; }
    if (a === 'persiana:arriba') return setPersAbajo(false);
    if (a === 'ventana') { const abajo = esc.current.persianaAbajo(); if (abajo && G.wrapped && G.fecha) return setModal({ tipo: 'persiana' }); setPersAbajo(!abajo); esc.current.persiana(!abajo); if (abajo || !(G.wrapped && G.fecha)) esc.current.pausarRecorrido(false); return; }
    if (a.startsWith('foco:')) { const k = a.slice(5); setFoco(k); if (esc.current && esc.current.enRecorrido()) activar(k); return; }
    if (a === 'sinfoco') return setFoco(null);
    if (FINALES.includes(a) && !corOnRef.current) return setModal({ tipo: 'corFalta' });
    if (a === 'corazon') { if (desb && hayRegalo) return abrirCorazon(); esc.current.latir(); setTimeout(() => setModal({ tipo: 'corazon' }), 1100); return; }
    if (a === 'carta') return setModal({ tipo: 'carta' });
    if (a.startsWith('libro:')) sonidoPapel(0.12, 0.35);
    if (a === 'cabina') { if (!cabOkRef.current) return setModal({ tipo: 'cabinaCerrada' }); esc.current.cabinaPuerta(true); return setModal({ tipo: 'cabina' }); }
    if (a === 'radio') {
      if (voz || G.voz) { if (!suena && !audio.current) tocarVoz(voz || G.voz); return setModal({ tipo: 'casete' }); }
      if (G.slug) return setModal({ tipo: 'sinvoz' });
      return setModal({ tipo: 'voz' });
    }
    if (a === 'disco') {
      if (G.canciones.length) { pararTodo(); sonidoAguja(); esc.current.musica(true); return setModal({ tipo: 'lista', i: 0 }); }
      if (G.slug) return setModal({ tipo: 'sinlista' });
      if (suena) return pararTodo();
      return tocarEjemplo();
    }
    if (a === 'cuadro') return setModal({ tipo: 'cuadro', i: esc.current.cuadroIndice() });
    if (a === 'tv') { esc.current.tv(true); setVhs('play'); return setModal({ tipo: 'tv' }); }
    if (['reloj', 'telescopio', 'calendario', 'consola'].includes(a)) return setModal({ tipo: a });
    if (a.startsWith('libro:')) return setModal({ tipo: 'libro', i: +a.slice(6) });
  };
  const accionRef = useRef(accion); accionRef.current = accion;

  useEffect(() => {
    esc.current = crearEscena(lienzoRef.current, a => accionRef.current(a), { nLibros: G.mensajes.length, apagadas: G.apagadas, temporada: G.temporada });
    if (G.fotos.length) esc.current.cargarFotos(G.fotos.map(f => f.url));
    esc.current.cabina(cabOkRef.current); esc.current.corazon(corOnRef.current, false); esc.current.consola(corOnRef.current, false);
    if (G.sentido) esc.current.sentido(G.sentido, { fecha: fechaSentido(G) });
    esc.current.progreso(0); esc.current.libre(true); if (!SIN_INTRO) esc.current.entrada();
    if (G.wrapped && G.fecha) { const pinta = () => esc.current && esc.current.persianaTexto(infoPersiana(G)); (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(pinta); }
    if (G.slug && !G.vista && G.soy !== 'de') { guardar('amor-abierto-' + G.slug, '1'); if (!G.abierto) fetch('/api/regalo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'abierto', r: G.slug, s: G.ses }) }).catch(() => {}); } if (location.hash === '#prueba') { window.__rincon = esc.current; window.__accion = a => accionRef.current(a); }
    return () => { esc.current.destruir(); pararTodo(); };
  }, []);

  const [leidos, setLeidos] = useState(0);
  const [selloRoto, setSelloRoto] = useState(false); useEffect(() => { if (!modal || modal.tipo !== 'carta') setSelloRoto(false); }, [modal]);
  const modalRef = useRef(null); modalRef.current = modal; modalLista.current = modal;
  useEffect(() => { if (!listo || intro || AUTO || G.vista || G.soy === 'de' || location.hash === '#cabina' || location.hash.startsWith('#juego')) return;
    const k = 'amor-guia-' + (G.slug || 'muestra'); if (leer(k)) return; guardar(k, '1'); const t = setTimeout(() => { if (!modalRef.current && !(esc.current && esc.current.enRecorrido())) setGuia(0); }, 900); return () => clearTimeout(t); }, [listo, intro]);
  /* el aviso de la cabina abre /amor/cuarto/?r=…#cabina: al terminar la llegada va directo a la cabina */
  useEffect(() => { const m = location.hash.match(/^#juego=(\w+)/); if (listo && !intro && m && G.slug && !G.vista) { history.replaceState(null, '', location.pathname + location.search); setTimeout(() => abrirJuegoCuarto(m[1]), 500); } }, [listo, intro]);
  useEffect(() => { if (listo && !intro && G.soy === 'de' && (location.hash === '#respuestas' || location.hash === '#cabina')) { history.replaceState(null, '', location.pathname + location.search); setTimeout(abrirResp, 500); } }, [listo, intro]);
  useEffect(() => { if (listo && !intro && G.soy !== 'de' && location.hash === '#cabina') { history.replaceState(null, '', location.pathname + location.search); setTimeout(irCabina, 600); } }, [listo, intro]);
  const cerrar = () => { if (modal && modal.tipo === 'carta') sonidoPapel(0.1, 0.3); if (modal && modal.tipo === 'corazon' && desb && !cabOkRef.current) setTimeout(desbloquearCabina, 400); if (modal && modal.tipo === 'cabina' && esc.current) esc.current.cabinaPuerta(false);
    limpiarT(); if (esc.current) { esc.current.pausarRecorrido(false); if (modal && modal.tipo === 'lista') esc.current.musica(false); } if (modal && modal.tipo === 'tv') esc.current.tv(false); if (modal && modal.tipo === 'libro') setLeidos(esc.current.guardarLibro() || 0); setModal(null); };
  const cerrarRef = useRef(null); cerrarRef.current = cerrar;
  const id = idYoutube(video);
  const FOTOS = G.fotos.length ? G.fotos : null, NF = FOTOS ? FOTOS.length : RECUERDOS.length;
  const R = modal && modal.tipo === 'cuadro' ? (FOTOS ? { t: FOTOS[modal.i % NF].cap || 'Recuerdo ' + (modal.i % NF + 1), h: '', img: FOTOS[modal.i % NF].url } : RECUERDOS[modal.i % NF]) : null;

  return (
    <>
      <canvas ref={lienzoRef} className="lienzo" />
      {SIN_INTRO ? <AnimatePresence>{!listo && <motion.div className="cargando" exit={{ opacity: 0, transition: { duration: 1.2 } }}><span className="mano">Preparando el rincón…</span></motion.div>}</AnimatePresence>
        : intro && <Llegada para={G.para} de={G.de} listo={listo} onFin={() => setIntro(false)} />}
      <div className="marca"><span className="mano">Para {G.para || "ti"}</span><span>con cariño, {G.de || "alguien que te quiere"}</span></div>
      {/* 11 dic: el cuarto sin código es el regalo de ejemplo de la portada: invita a crear el propio */}
      {!G.slug && !G.vista && !FONDO && <a className="cta-ejemplo" href="/amor/crear/?nuevo=1"><small>Regalo de ejemplo</small><b>Crear el mío →</b></a>}
      <AnimatePresence>{mas && (
        <motion.div className="velo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMas(false)}>
          <motion.div className="hoja menu-mas" onClick={e => e.stopPropagation()} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 18 }}>
            <p className="saludo">Nuestro rincón</p>
            <button className="item-mas" onClick={iniciarTour}><span>🚶</span><b>Recorrido automático</b></button>
            <button className="item-mas" onClick={() => abrirJuegoCuarto('preguntas')}><span>💬</span><b>¿Qué tanto nos conocemos?</b></button>
            <button className="item-mas" onClick={() => abrirJuegoCuarto('prefieres')}><span>🤔</span><b>¿Qué preferirías?</b></button>
            <button className="item-mas" onClick={() => abrirJuegoCuarto('minijuegos')}><span>🕹️</span><b>Minijuegos</b></button>
            <div className="item-mas off"><span>🥚</span><b>VirPet Monster</b><small>Próximamente</small></div>
            <div className="item-mas off"><span>🗝️</span><b>Escape Room</b><small>Próximamente</small></div>
            {G.soy === 'de' && <button className="item-mas" onClick={abrirResp}><span>📬</span><b>Respuestas de {G.para || 'quien recibe'}</b>{nuevas > 0 && <small>{nuevas} {nuevas === 1 ? 'nuevo' : 'nuevos'}</small>}</button>}
            {G.soy !== 'de' && cabOk && <button className="item-mas" onClick={irCabina}><span>📞</span><b>Responder desde la cabina</b></button>}
            {G.telDe && G.soy !== 'de' && <a className="item-mas" target="_blank" rel="noopener" href={'https://wa.me/' + G.telDe.replace(/\D/g, '') + '?text=' + encodeURIComponent('¡Me encantó nuestro rincón! ' + (G.tipo === 'amistad' ? '🙌' : '❤️'))}><span>💌</span><b>Responder a {G.de} por WhatsApp</b></a>}
            {G.soy !== 'de' && !G.prueba && <button className="item-mas" onClick={() => ir('proteger')}><span>🔒</span><b>{G.protegido ? 'Mi contraseña' : 'Proteger con mi contraseña'}</b></button>}
            {G.prueba ? <a className="item-mas" href="/amor/prueba/"><span>🔁</span><b>Cambiar de rol (modo prueba)</b></a> : <button className="item-mas" onClick={() => G.soy === 'de' ? (location.href = '/amor/') : ir('quien')}><span>{G.soy === 'de' ? '✏️' : '👤'}</span><b>{G.soy === 'de' ? 'Editar mi regalo' : 'Quien regala'}</b></button>}
            <button className="boton" onClick={() => setMas(false)}>Seguir en el cuarto</button>
          </motion.div>
        </motion.div>
      )}</AnimatePresence>
      <AnimatePresence>{wrap && <Wrapped G={G} onCerrar={fin => { setWrap(false); if (esc.current) { esc.current.persiana(false); esc.current.pausarRecorrido(false); } }} />}</AnimatePresence>
      {/* barra de herramientas a la altura del logo: guía (la llave), recorrido automático (play), mover con el celular y más */}
      <div className={'herramientas' + (conLista ? ' cinco' : '')} role="toolbar" aria-label="Herramientas del cuarto">
        {!AUTO && <button className={'herr herr-llave' + (guia >= 0 ? ' on' : '')} onClick={() => guia >= 0 ? setGuia(-1) : abrirGuia()} aria-label="La llave: tu guía del cuarto"><LlaveIco /><small>Guía</small></button>}
        {!AUTO && <button className={'herr herr-play' + (tour >= 0 ? ' on' : '')} disabled={!listo} onClick={() => tour >= 0 ? detenerTour() : iniciarTour()} aria-label={tour >= 0 ? 'Detener el recorrido' : 'Recorrido automático'}>
          <span className="play-ico"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>{tour >= 0 ? <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" /> : <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />}</svg></span><small>{tour >= 0 ? 'Detener' : 'Recorrido'}</small></button>}
        {conLista && (() => { const n = LISTA.filter(k => vistos.includes(k)).length, tot = LISTA.length, todo = n >= tot; return (
          <button className={'herr herr-est' + (verLista ? ' on' : '') + (todo ? ' todo' : '')} onClick={() => setVerLista(v => !v)} aria-expanded={verLista} aria-label={`Estaciones abiertas: ${n} de ${tot}`}>
            <motion.span key={n} className="est-anillo" style={{ '--k': n / tot }} initial={{ scale: n ? 1.35 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}><i>{todo ? '✓' : n}</i></motion.span>
            <small>{n}/{tot}</small></button>); })()}
        <button className={'herr' + (giro ? ' on' : '')} onClick={alternarGiro} aria-pressed={giro} aria-label="Mover con el celular"><span>📱</span><small>{giro ? 'Moviendo' : 'Mover'}</small></button>
        {G.slug && !G.vista && <button className="herr" onClick={() => setMas(true)} aria-label="Más opciones"><span>☰</span><small>Más</small></button>}
      </div>
      {listo && <Flechas esc={esc} oculto={!!foco || !!modal || tour >= 0 || guia >= 0} />}
      <AnimatePresence>{guia >= 0 && <Guia paso={guia} setPaso={setGuia} G={G} ests={corOn ? ESTS : ESTS.filter(e => !FINALES.includes(e[0]))} cabina={G.soy !== 'de' && !G.apagadas.includes('cabina')}
        onIr={k => { setGuia(-1); if (!esc.current) return; esc.current.enfocar(k); setFoco(k); }} onRecorrido={() => { setGuia(-1); iniciarTour(); }} />}</AnimatePresence>
      <AnimatePresence>{(avisoGiro || (pista && listo && tour < 0 && guia < 0) || (foco && !modal && tour < 0)) && <motion.div className="pista" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{avisoGiro || (foco ? 'Toca otra vez para abrir · toca fuera para volver' : 'Desliza para girar · arriba o abajo para caminar · toca el piso para ir ahí · toca lo dorado')}</motion.div>}</AnimatePresence>

      <AnimatePresence>
        {modal && (
          /* clave por modal: si se abre otro antes de que termine de cerrarse el anterior, no hereda su animación a medias */
          <motion.div key={'m-' + modal.tipo} className="velo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, pointerEvents: 'none' }} onClick={cerrar}>
            {/* 10 dic: cada estación se cierra con una X arriba a la derecha (antes: botones «Cerrar», «Apagar», «Devolver a la repisa», «Guardar la consola») */}
            {['libro', 'telescopio', 'consola', 'tv'].includes(modal.tipo) && <motion.button className={'cerrar-x flota' + (modal.tipo === 'telescopio' ? ' noche' : '')} aria-label="Cerrar" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.25 }} onClick={e => { e.stopPropagation(); cerrar(); }}>✕</motion.button>}
            {modal.tipo === 'libro' ? (
              <motion.div key={'libro' + modal.i} className="libro-abierto" onClick={e => e.stopPropagation()} initial={{ y: 60, scale: 0.7, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 30, scale: 0.9, opacity: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 16 }}>
                <div className="paginas">
                  <div className="pagina izq"><span className="orn">❦</span><p className="num">Mensaje {modal.i + 1} de {G.mensajes.length}</p><p className="quien">escrito por {G.de}</p></div>
                  <div className="pagina der"><p className="manuscrita">{G.mensajes[modal.i]}</p></div>
                  <motion.div className="tapa-libro" initial={{ rotateY: 0 }} animate={{ rotateY: -178 }} transition={{ delay: 0.25, duration: 1.1, ease: [0.45, 0.05, 0.2, 1] }}><span>Para {G.para}</span></motion.div>
                </div>
              </motion.div>
            ) : modal.tipo === 'telescopio' ? (
              <motion.div className="hoja-noche completa" onClick={e => e.stopPropagation()} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                <Telescopio fecha={G.cieloFecha} lugar={G.lugar} />
              </motion.div>
            ) : modal.tipo === 'consola' ? (
              <motion.div onClick={e => e.stopPropagation()} initial={{ y: 120, rotate: 8, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 15 }}>
                <Consola demo={!!modal.demo} inicio={modal.sel || 0} conectada={!!G.slug && !G.vista} onAbrir={([, h], sel) => { if (G.slug && !G.vista) setTimeout(() => { volverConsola.current = sel; abrirJuegoCuarto(h); }, 450); }} />
              </motion.div>
            ) : modal.tipo === 'cabina' ? (
              <motion.div onClick={e => e.stopPropagation()} initial={{ y: 90, opacity: 0, rotate: 3 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ y: 50, opacity: 0 }} transition={{ type: 'spring', stiffness: 150, damping: 17 }}>
                <Cabina G={G} onCerrar={cerrar} />
              </motion.div>
            ) : modal.tipo === 'cuadro' ? (
              <Abanico fotos={FOTOS ? FOTOS.map(f => ({ img: f.url })) : RECUERDOS.map(r => ({ c: r.c }))} inicio={modal.auto ? 0 : modal.i % NF} auto={!!modal.auto} onCerrar={cerrar} />
            ) : modal.tipo === 'carta' ? (
              /* 17 dic: la carta es papel de verdad: textura con grano y fibras, borde irregular, el doblez al medio y una sombra que sigue el borde.
                 Al abrirse, el sello de lacre tiembla, se parte en dos y cae; después se oye el papel */
              <motion.div className="carta-envoltura" onClick={e => e.stopPropagation()} onAnimationComplete={() => setSelloRoto(true)} initial={{ y: 70, scale: 0.7, rotate: -5, opacity: 0 }} animate={{ y: 0, scale: 1, rotate: -1, opacity: 1 }} exit={{ y: 40, opacity: 0, scale: 0.92 }} transition={{ type: 'spring', stiffness: 140, damping: 16 }}>
                <div className="hoja hoja-carta papel-tex" style={estiloPapel(11)} role="document" aria-label={'Carta para ' + G.para}>
                  <button className="cerrar-x" onClick={cerrar} aria-label="Cerrar">✕</button>
                  {(() => {
                  /* las plantillas ya traen el saludo («Ana:») y la firma: si la carta los trae, no se repiten */
                  const txt = G.carta != null ? (G.carta || 'Todavía no hay una carta aquí.') : 'Hay días en que pienso en todo lo que hemos caminado y me da risa lo nerviosos que estábamos al principio. Gracias por las tardes largas y por quedarte cuando era difícil. No sé qué viene, pero sé con quién quiero verlo.';
                  const lineas = txt.trim().split('\n'), conSaludo = /^[^\n]{1,40}:\s*$/.test(lineas[0]), conFirma = !!G.de && lineas[lineas.length - 1].trim() === G.de.trim();
                  return <>{!conSaludo && <p className="saludo">{G.para}:</p>}<p className={'manuscrita' + (conSaludo ? ' con-saludo' : '')} style={{ whiteSpace: 'pre-wrap' }}>{txt}</p>{!conFirma && <p className="firma">{G.de}</p>}</>;
                })()}
                </div>
                {/* el sello se parte cuando la carta terminó de llegar, no antes */}
                <Lacre inicial={G.de} romper={selloRoto} />
              </motion.div>
            ) : modal.tipo === 'tv' ? (
              <motion.div className="tele" onClick={e => e.stopPropagation()} initial={{ scaleY: 0.02, scaleX: 0.6, opacity: 0 }} animate={{ scaleY: 1, scaleX: 1, opacity: 1 }} exit={{ scaleY: 0.02, scaleX: 0.4, opacity: 0, transition: { duration: 0.25 } }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
                <div className="tele-pantalla">
                  {G.video
                    ? <video ref={vidRef} src={G.video} autoPlay playsInline onPlay={() => setVhs('play')} onPause={() => setVhs(v => v === 'stop' ? 'stop' : 'pausa')} onEnded={() => { setVhs('stop'); finVideo.current && finVideo.current(); }} onClick={() => vcr(vhs === 'play' ? 'pausa' : 'play')} />
                    : id
                    ? <iframe ref={ytRef} title="Video" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
                    : <div className="tele-vacia"><p className="saludo claro">Un video para ti</p><p>{G.slug ? 'Todavía no hay un video en este regalo.' : 'En el regalo aquí se ve el video de YouTube que elija quien regala. Pega un enlace para probar:'}</p></div>}
                  <div className="lineas" aria-hidden />
                  <AnimatePresence>{(G.video || id) && vhs !== 'play' && <motion.div className="vhs-osd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{vhs === 'stop' ? '■ STOP' : 'II PAUSA'}</motion.div>}</AnimatePresence>
                </div>
                {(G.video || id) && <div className="vhs" role="group" aria-label="Videocasetera">
                  <span className="vhs-boca" aria-hidden><i /></span>
                  <span className={'vhs-led' + (vhs === 'play' ? ' on' : '')} aria-hidden />
                  <button className={'vhs-b' + (vhs === 'play' ? ' on' : '')} onClick={() => vcr(vhs === 'play' ? 'pausa' : 'play')} aria-label={vhs === 'play' ? 'Pausa' : 'Play'}>{vhs === 'play' ? <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden><rect x="6" y="5" width="4.2" height="14" rx="1" fill="currentColor" /><rect x="13.8" y="5" width="4.2" height="14" rx="1" fill="currentColor" /></svg> : <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden><path d="M7 5v14l12-7z" fill="currentColor" /></svg>}<small>{vhs === 'play' ? 'PAUSA' : 'PLAY'}</small></button>
                  <button className="vhs-b" onClick={() => vcr('stop')} aria-label="Stop"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden><rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" /></svg><small>STOP</small></button>
                </div>}
                {G.slug ? null : <form className="tele-form" onSubmit={e => { e.preventDefault(); const v = e.target.url.value.trim(); setVideo(v); guardar('rincon-video', v); }}>
                  <input name="url" defaultValue={video} placeholder="Enlace de YouTube" aria-label="Enlace de YouTube" />
                  <button className="boton chico" type="submit">Ver</button>
                </form>}
              </motion.div>
            ) : (
              <motion.div className={"hoja" + (modal.tipo === "calendario" ? " ancha" : "") + (modal.tipo === "lista" ? " hoja-disco" : "")} onClick={e => e.stopPropagation()} initial={{ y: 80, scale: 0.6, rotate: -6, opacity: 0 }} animate={{ y: 0, scale: 1, rotate: -1, opacity: 1 }} exit={{ y: 40, opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 140, damping: 15 }}>
                {modal.tipo !== 'avisoCabina' && <button className="cerrar-x" onClick={cerrar} aria-label="Cerrar">✕</button>}
                {modal.tipo === 'corazon' && <Corazon G={G} desbloqueado={desb} onListo={desbloquear} />}
                {modal.tipo === 'cancion' && <><p className="saludo">Nuestra canción</p>{spotify(G.cancion) ? <iframe className="embed-cancion" src={spotify(G.cancion)} allow="encrypted-media; autoplay" title="Canción" /> : <iframe className="embed-cancion yt" src={`https://www.youtube-nocookie.com/embed/${idYoutube(G.cancion)}?autoplay=1&playsinline=1`} allow="autoplay; encrypted-media" title="Canción" />}</>}
                {modal.tipo === 'casete' && <Casete audio={audio} suena={suena} de={G.de} para={G.para} onPlay={seguirVoz} onPausa={pausarVoz} onStop={pararTodo} />}
                {modal.tipo === 'corFalta' && <><p className="saludo">Todavía no…</p><p>El corazón y la consola aparecen cuando hayas abierto todas las estaciones del cuarto. Toca el contador de arriba para ver cuáles te faltan.</p></>}
                {modal.tipo === 'sinvoz' && <><p className="saludo">La radiocasetera</p><p>Todavía no hay un mensaje de voz en este regalo.</p></>}
                {modal.tipo === 'sinlista' && <><p className="saludo">El tocadiscos</p><p>Todavía no hay canciones en este regalo.</p></>}
                {modal.tipo === 'lista' && <><p className="saludo">Nuestra lista</p>
                  <Vinilo i={modal.i} />
                  <ListaCanciones urls={G.canciones} i={modal.i} onElegir={k => setModal({ tipo: 'lista', i: k })} />
                  <AnimatePresence mode="wait"><motion.div key={modal.i} initial={{ opacity: 0, rotate: -8, scale: 0.9 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 8, scale: 0.9 }} transition={{ duration: 0.3 }}>
                    {spotify(G.canciones[modal.i]) ? <iframe className="embed-cancion" src={spotify(G.canciones[modal.i])} allow="encrypted-media; autoplay" title={'Canción ' + (modal.i + 1)} /> : <iframe ref={ytLista} className="embed-cancion yt" src={`https://www.youtube-nocookie.com/embed/${idYoutube(G.canciones[modal.i])}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`} allow="autoplay; encrypted-media" title={'Canción ' + (modal.i + 1)} onLoad={escucharYt} />}
                    {fallo != null && fallo === modal.i && <p className="cancion-falla">Esta canción no deja que la reproduzcan fuera de YouTube. {G.canciones.length > 1 ? 'Pasamos a la siguiente…' : ''} <a href={G.canciones[modal.i]} target="_blank" rel="noopener">Abrir en YouTube</a></p>}
                  </motion.div></AnimatePresence>
                  {G.canciones.length > 1 && <div className="fila-sec"><button className="enlace" onClick={() => setModal({ tipo: 'lista', i: (modal.i + G.canciones.length - 1) % G.canciones.length })}>← Anterior</button><span className="contador">{modal.i + 1} / {G.canciones.length}</span><button className="enlace" onClick={() => setModal({ tipo: 'lista', i: (modal.i + 1) % G.canciones.length })}>Siguiente →</button></div>}
                </>}
                {modal.tipo === 'reloj' && <TiempoJuntos desde={G.desde} titulo={G.tipo === 'amistad' ? 'Somos amigos hace' : G.tipo === 'familia' ? 'Nuestro tiempo juntos' : 'Llevamos juntos'} />}
                {modal.tipo === 'calendario' && <Planner slug={G.slug} ses={G.ses} lista={!!modal.lista} />}
                {modal.tipo === 'persiana' && <><p className="saludo">La persiana</p><p>Detrás está la vista al mar.</p><div className="fila-sec centro"><button className="boton" onClick={() => { setModal(null); setWrap(true); }}>Ver nuestro Wrapped</button><button className="boton claro" onClick={() => { esc.current.persiana(false); cerrar(); }}>Subir la persiana</button></div></>}
                {modal.tipo === 'nota' && <p className="manuscrita grande">{modal.t}</p>}
                {modal.tipo === 'avisoCabina' && <><motion.div className="aviso-tel" animate={{ rotate: [0, -14, 14, -10, 10, 0] }} transition={{ duration: 0.7, repeat: 2, repeatDelay: 0.5 }}>📞</motion.div>
                  <p className="saludo">¡Se abrió la cabina telefónica!</p>
                  <p>Terminaste el corazón, así que ahora puedes responderle a {G.de || 'quien te regaló'}: escríbele una carta, mándale un mensaje de voz o regálale una foto.</p>
                  <p className="nota-chica">La cabina roja está en el rincón, junto a la ventana del mar.</p>
                  <div className="fila-sec centro"><button className="boton" onClick={irCabina}>Ir a la cabina</button><button className="boton claro" onClick={() => setModal(null)}>Más tarde</button></div></>}
                {modal.tipo === 'cabinaCerrada' && <><p className="saludo">La cabina está cerrada</p>
                  <p>Se abre cuando termines la estación del corazón. Después podrás responderle a {G.de || 'quien te regaló'} desde aquí.</p></>}
                {modal.tipo === 'voz' && <Grabadora onListo={url => { setVoz(url); setModal(null); tocarVoz(url); }} onEjemplo={tocarEjemplo} />}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>{suena && !modal && !juego && <motion.button className="voz-flotante" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} onClick={() => setModal({ tipo: 'casete' })}>
        <span className="eq" aria-hidden><i /><i /><i /></span>Sonando<b role="button" aria-label="Detener" onClick={e => { e.stopPropagation(); pararTodo(); }}>■ Stop</b></motion.button>}</AnimatePresence>
      <AnimatePresence>{verLista && !modal && guia < 0 && !juego && !resp && !wrap && <Estaciones lista={LISTA} vistos={vistos} finales={corOn ? ESTS.map(e => e[0]).filter(k => FINALES.includes(k)) : []} onCerrar={() => setVerLista(false)}
        onIr={k => { setVerLista(false); detenerTour(); if (!esc.current) return; esc.current.enfocar(k); setFoco(k); }} />}</AnimatePresence>
      <AnimatePresence>{(foco === 'librero' || (modal && modal.tipo === 'libro')) && G.mensajes.length > 0 && (
        <motion.div className="libros-cont" initial={{ opacity: 0, y: -12, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
          <span aria-hidden>📖</span><div><b><motion.em key={leidos} initial={{ scale: 1.6, color: '#FF8C12' }} animate={{ scale: 1, color: '#ffffff' }} transition={{ duration: 0.5 }}>{leidos}</motion.em> de {G.mensajes.length}</b><small>{leidos >= G.mensajes.length ? '¡Leíste todos los libros!' : 'libros abiertos'}</small></div>
          <i className="libros-barra"><i style={{ width: Math.min(100, leidos / G.mensajes.length * 100) + '%' }} /></i></motion.div>)}</AnimatePresence>
      <AnimatePresence>{avisoCor && <motion.div className="aviso-cor" initial={{ opacity: 0, y: -16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }}>
        <span aria-hidden>♥</span><div><b>¡Abriste todo el cuarto!</b><small>{ESTS.some(x => x[0] === 'consola') ? 'Aparecieron la consola y el corazón. ¡Tócalos!' : 'Apareció el corazón en el centro. Tócalo.'}</small></div></motion.div>}</AnimatePresence>
      <AnimatePresence>{juego && <CapaJuegos G={G} juego={juego} onSalir={() => { setJuego(null); if (volverResp.current) { volverResp.current = false; setResp(true); } else if (volverConsola.current != null) { const sel = volverConsola.current; volverConsola.current = null; setFoco('consola'); esc.current && esc.current.enfocar('consola'); setTimeout(() => setModal({ tipo: 'consola', sel }), 250); } }} />}</AnimatePresence>
      <AnimatePresence>{resp && <Respuestas G={G} onCerrar={() => { setResp(false); setNuevas(0); }} onJugar={h => { volverResp.current = true; setResp(false); setNuevas(0); setTimeout(() => setJuego(h), 250); }} />}</AnimatePresence>
      {/* quien regala: acceso directo a las respuestas, donde quien recibe ve la lista de estaciones */}
      <AnimatePresence>{G.soy === 'de' && listo && !intro && !AUTO && !G.vista && !modal && !juego && !resp && guia < 0 && (
        <motion.button className={'btn-resp' + (nuevas > 0 ? ' con' : '')} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} onClick={abrirResp}>
          <span aria-hidden>📬</span><b>Respuestas</b>{nuevas > 0 && <motion.i initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ duration: 0.5 }}>{nuevas}</motion.i>}</motion.button>)}</AnimatePresence>
      {voz && !modal && <button className="regrabar" onClick={() => { pararTodo(); setModal({ tipo: 'voz' }); }}>Grabar otro mensaje</button>}
    </>
  );
}
function Cargador() {
  const [prep, setPrep] = useState(null);
  const [G, setG] = useState(null);
  const [error, setError] = useState('');
  const [ver, setVer] = useState(0);
  useEffect(() => {
    if (new URLSearchParams(location.search).get('vista')) {
      /* vista previa del editor: los datos llegan por postMessage desde /amor/crear/ */
      const h = e => { if (e.origin !== location.origin || !e.data || e.data.tipo !== 'cs-vista') return; const g = armarDatos(e.data.j); g.vista = true; g.ses = ''; setG(g); setVer(v => v + 1); };
      addEventListener('message', h); parent.postMessage({ tipo: 'cs-vista-lista' }, location.origin);
      return () => removeEventListener('message', h);
    }
    const slug = (new URLSearchParams(location.search).get('r') || '').toLowerCase().trim();
    if (!slug) { setG(DEMO); return; }
    let ses = '';
    try { const e = JSON.parse(localStorage.getItem('amor_ed') || 'null'); ses = new URLSearchParams(location.search).has('recibe') ? '' : e && e.slug === slug && e.token ? e.token : (localStorage.getItem('amor_para_' + slug) || ''); } catch (e) {}
    fetch('/api/regalo?r=' + encodeURIComponent(slug), ses ? { headers: { 'X-Sesion': ses } } : {})
      .then(r => r.json().then(j => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (ok && j.porPagar) { setPrep(j); return; } /* 8 dic: aún sin activar (falta el pago de quien regala) */
        if (!ok || j.bloqueado || j.off || j.tarjeta || j.registro === false || !j.datos) { location.replace('/amor/?r=' + encodeURIComponent(slug) + '&v=1'); return; }
        /* 7 dic: quien regala no ve el regalo final (solo la vista previa del editor): con su sesión se va al editor */
        if (j.soy === 'de') { location.replace('/amor/crear/' + (location.hash === '#cabina' || location.hash === '#respuestas' ? '#respuestas' : /^#juego/.test(location.hash) ? '#juegos' : '')); return; }
        const g = armarDatos(j); g.ses = ses; setG(g);
        document.title = 'Nuestro rincón · ' + (g.para || 'Regalo');
      })
      .catch(() => setError('No se pudo abrir el regalo. Revisa tu conexión.'));
  }, []);
  if (prep) return (
    <div className="preparando">
      <motion.div className="prep-caja" initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 150, damping: 18 }}>
        <motion.span className="prep-regalo" aria-hidden="true" animate={{ rotate: [0, -6, 6, -4, 0], y: [0, -6, 0] }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1.6 }}>🎁</motion.span>
        <p className="mano">Hola{prep.para ? ', ' + prep.para : ''}</p>
        <h1>{prep.de || 'Alguien'} todavía está terminando tu regalo</h1>
        <p>Está casi listo. Vuelve a abrir este mismo link en un rato.</p>
      </motion.div>
    </div>);
  if (error) return <div className="cargando"><span className="mano">{error}</span></div>;
  if (!G) return SIN_INTRO ? <div className="cargando"><span className="mano">{new URLSearchParams(location.search).get('vista') ? 'Preparando la vista previa…' : 'Preparando el rincón…'}</span></div> : <Llegada listo={false} onFin={() => {}} />;
  return <>{G.vista && <div className="marca-agua" aria-hidden />}<App key={ver} G={G} /></>;
}
createRoot(document.getElementById('app')).render(<MotionConfig reducedMotion="user"><Cargador /></MotionConfig>);

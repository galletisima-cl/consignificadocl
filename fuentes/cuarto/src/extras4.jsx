import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export const DESDE = new Date('2024-11-17T20:30:00');
const leer = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* ---------- reloj: tiempo juntos ---------- */
export function TiempoJuntos({ desde = DESDE, titulo = 'Llevamos juntos' }) {
  const [ahora, setAhora] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setAhora(Date.now()), 1000); return () => clearInterval(t); }, []);
  let s = Math.max(0, Math.floor((ahora - desde.getTime()) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
  const pares = [[d, 'días'], [h, 'horas'], [m, 'minutos'], [s, 'segundos']];
  return (
    <div className="juntos">
      <p className="saludo">{titulo}</p>
      <div className="juntos-grid">
        {pares.map(([n, l]) => (
          <div key={l} className="juntos-celda">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.b key={n} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.3 }}>{n}</motion.b>
            </AnimatePresence>
            <span>{l}</span>
          </div>
        ))}
      </div>
      <p className="juntos-desde">desde el {desde.toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
    </div>
  );
}

/* ---------- telescopio: mapa de estrellas ---------- */
/* constelaciones del cielo de Chile: cada una es una lista de trazos [[x, y], ...] en un cuadrado de 0 a 1; b = estrella destacada */
const CONST = {
  orion: { n: 'Orión', d: 'Orión, el cazador. Sus tres estrellas del centro son las Tres Marías.', l: [[[0.22, 0.22], [0.27, 0.33], [0.22, 0.45]], [[0.36, 0.2], [0.31, 0.34], [0.37, 0.44]], [[0.27, 0.33], [0.29, 0.335], [0.31, 0.34]], [[0.22, 0.22], [0.36, 0.2]]] },
  can: { n: 'el Can Mayor', d: 'El Can Mayor, con Sirio: la estrella más brillante de todo el cielo.', b: [0.17, 0.58], l: [[[0.17, 0.58], [0.15, 0.65], [0.19, 0.72], [0.25, 0.76]], [[0.19, 0.72], [0.24, 0.68], [0.17, 0.58]]] },
  cruz: { n: 'la Cruz del Sur', d: 'La Cruz del Sur, la que siempre muestra dónde está el sur.', l: [[[0.66, 0.17], [0.67, 0.34]], [[0.6, 0.265], [0.73, 0.25]]] },
  tauro: { n: 'Tauro', d: 'Tauro, el toro, con Aldebarán: su estrella anaranjada.', b: [0.47, 0.52], l: [[[0.4, 0.44], [0.47, 0.52], [0.53, 0.45]], [[0.47, 0.52], [0.48, 0.6]]] },
  escorpio: { n: 'Escorpio', d: 'Escorpio, el escorpión, con Antares: su corazón rojo.', b: [0.33, 0.33], l: [[[0.27, 0.22], [0.31, 0.28], [0.33, 0.33], [0.35, 0.4], [0.36, 0.47], [0.34, 0.53], [0.29, 0.56], [0.25, 0.54]]] },
  sagitario: { n: 'Sagitario', d: 'Sagitario, el arquero, que apunta al centro de la Vía Láctea.', l: [[[0.45, 0.58], [0.52, 0.56], [0.55, 0.63], [0.48, 0.66], [0.45, 0.58]], [[0.52, 0.56], [0.5, 0.5]]] },
  centauro: { n: 'el Centauro', d: 'El Centauro: sus dos estrellas más brillantes apuntan a la Cruz del Sur.', b: [0.83, 0.4], l: [[[0.83, 0.4], [0.78, 0.42], [0.74, 0.47], [0.7, 0.56]]] },
};
/* según el mes se ven unas u otras (de noviembre a abril, las de verano; de mayo a octubre, las de invierno) */
const bajar = c => ({ ...c, b: c.b && [c.b[0], 0.2 + c.b[1] * 0.78], l: c.l.map(tr => tr.map(([a, b]) => [a, 0.2 + b * 0.78])) }); /* deja espacio arriba para el título */
const delCielo = f => { const m = f.getMonth(); return ((m >= 10 || m <= 3) ? ['cruz', 'orion', 'can', 'tauro'] : ['cruz', 'escorpio', 'sagitario', 'centauro']).map(k => bajar(CONST[k])); };
const T_INTRO = 10, T_CADA = 5.5, T_DIBUJO = 1.8;
export function Telescopio({ fecha = DESDE, lugar = 'Santiago, Región Metropolitana, Chile' }) {
  const ref = useRef(null);
  const lista = useMemo(() => delCielo(fecha), [fecha]);
  const fechaTxt = fecha.toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
  /* subtítulos: pausados, uno a la vez (segundos desde que se abre) */
  const SUBS = useMemo(() => [
    [0.6, `Esto es un mapa de estrellas: el cielo tal como se veía sobre ${lugar.split(',')[0]}.`],
    [5.2, 'Las estrellas más brillantes se unen con líneas imaginarias. Así se forman las constelaciones.'],
    ...lista.map((c, i) => [T_INTRO + i * T_CADA, c.d]),
    [T_INTRO + lista.length * T_CADA + 0.5, `Son las mismas constelaciones que alumbraron su noche del ${fechaTxt}.`],
    [T_INTRO + lista.length * T_CADA + 6, 'Un cielo que siempre será de los dos.'],
  ], [lista]);
  const [sub, setSub] = useState(-1);
  const subRef = useRef(-1); /* los subtítulos siguen el reloj del dibujo, así van siempre sincronizados */
  useEffect(() => {
    const c = ref.current, d = Math.min(2, window.devicePixelRatio || 1), W = c.clientWidth; c.width = c.height = W * d;
    const x = c.getContext('2d'); x.scale(d, d);
    let sem = 7; const r = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    const est = Array.from({ length: 520 }, () => ({ a: r() * W, b: r() * W, s: r() * r() * 2.2 + 0.3, f: r() * 6 }));
    const largo = tr => tr.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - tr[i][0], p[1] - tr[i][1]), 0);
    let vivo = true, t0 = null;
    const pintar = t => {
      if (!vivo) return; if (t0 == null) t0 = t; const ts = (t - t0) / 1000;
      { let k = -1; SUBS.forEach(([s0], i) => { if (ts >= s0) k = i; }); if (k !== subRef.current) { subRef.current = k; setSub(k); } }
      const g = x.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); g.addColorStop(0, '#16204a'); g.addColorStop(1, '#05081c');
      x.fillStyle = g; x.fillRect(0, 0, W, W);
      x.fillStyle = 'rgba(190,180,255,.07)'; x.save(); x.translate(W / 2, W / 2); x.rotate(-0.6); x.beginPath(); x.ellipse(0, 0, W * 0.6, W * 0.12, 0, 0, 7); x.fill(); x.restore();
      est.forEach(e => { x.globalAlpha = 0.5 + 0.5 * Math.sin(t / 700 + e.f); x.fillStyle = '#fff'; x.beginPath(); x.arc(e.a, e.b, e.s, 0, 7); x.fill(); });
      x.globalAlpha = 1;
      /* cada constelación se dibuja trazo a trazo cuando su subtítulo aparece, resplandece (glow) y queda encendida */
      lista.forEach((k, n) => {
        const ini = T_INTRO + n * T_CADA, p = Math.max(0, Math.min(1, (ts - ini) / T_DIBUJO));
        if (p <= 0) return;
        const brillo = Math.max(0, 1 - Math.max(0, ts - ini - T_DIBUJO) / 2.5);
        x.save(); x.shadowColor = '#ffd27a'; x.shadowBlur = 6 + 20 * brillo;
        x.strokeStyle = `rgba(255,214,150,${0.55 + 0.45 * brillo})`; x.lineWidth = 1.3 + 1.4 * brillo; x.lineCap = 'round';
        const total = k.l.reduce((a, tr) => a + largo(tr), 0); let falta = total * p;
        k.l.forEach(tr => {
          if (falta <= 0) return; x.beginPath(); x.moveTo(tr[0][0] * W, tr[0][1] * W); const vistos = [tr[0]];
          for (let i = 1; i < tr.length && falta > 0; i++) { const [a0, b0] = tr[i - 1], [a1, b1] = tr[i], seg = Math.hypot(a1 - a0, b1 - b0), f = Math.min(1, falta / seg); x.lineTo((a0 + (a1 - a0) * f) * W, (b0 + (b1 - b0) * f) * W); falta -= seg; if (f >= 1) vistos.push(tr[i]); }
          x.stroke(); vistos.forEach(([a, b]) => { x.fillStyle = '#fff3d0'; x.beginPath(); x.arc(a * W, b * W, 2.4 + 1.6 * brillo, 0, 7); x.fill(); });
        });
        if (k.b && p >= 1) { x.fillStyle = '#ffe2a8'; x.beginPath(); x.arc(k.b[0] * W, k.b[1] * W, 4 + 2 * brillo, 0, 7); x.fill(); }
        if (p >= 1) { const [a, b] = k.l[0][0]; x.shadowBlur = 0; x.globalAlpha = 0.85; x.fillStyle = '#ffe9c4'; x.font = `600 ${Math.max(11, W * 0.03)}px Mulish, sans-serif`; x.fillText(k.n[0].toUpperCase() + k.n.slice(1), a * W + 6, b * W - 8); x.globalAlpha = 1; }
        x.restore();
      });
      x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(W * 0.8, W * 0.78, W * 0.045, 0, 7); x.fill(); x.fillStyle = '#05081c'; x.beginPath(); x.arc(W * 0.82, W * 0.765, W * 0.04, 0, 7); x.fill();
      requestAnimationFrame(pintar);
    };
    requestAnimationFrame(pintar);
    return () => { vivo = false; };
  }, [lista, SUBS]);
  return (
    <div className="telescopio-vista">
      <motion.div className="ocular" initial={{ clipPath: 'circle(0% at 50% 50%)' }} animate={{ clipPath: 'circle(50% at 50% 50%)' }} transition={{ duration: 1.1, ease: [0.3, 0.7, 0.2, 1] }}>
        <canvas ref={ref} />
        <div className="ocular-borde" />
        <div className="ocular-titulo"><p className="saludo claro">El cielo de esa noche</p><p className="cielo-txt">{fechaTxt}</p><p className="cielo-lugar">📍 {lugar}</p></div>
      </motion.div>
      <div className="subtitulo" aria-live="polite"><AnimatePresence mode="wait">{sub >= 0 && <motion.p key={sub} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.45 }}>{SUBS[sub][1]}</motion.p>}</AnimatePresence></div>
    </div>
  );
}

/* ---------- calendario: planner del año ---------- */
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const clave = (a, m, d) => `${a}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
export function Planner({ slug = null, ses = '', lista = false }) {
  const hoy = new Date(), anioHoy = hoy.getFullYear();
  const [anio, setAnio] = useState(anioHoy);
  const [items, setItems] = useState(null);
  const api = async op => { const r = await fetch('/api/regalo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'cuaderno', r: slug, s: ses, op }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'No se pudo guardar'); setItems(j.cuaderno || []); return j; };
  useEffect(() => { if (slug) api({ tipo: 'leer' }).catch(() => setItems([])); }, [slug]);
  const [eventosLocal, setEventosLocal] = useState(() => leer('rincon-eventos') || { [clave(anioHoy, 11, 24)]: ['Cena de Nochebuena con la familia'], [clave(anioHoy + 1, 1, 14)]: ['San Valentín'], [clave(anioHoy + 1, 10, 17)]: ['Nuestro aniversario'] });
  const eventos = slug ? (items || []).reduce((o, c) => { if (c.f) (o[c.f] = o[c.f] || []).push(c.t + (c.e === 'h' ? ' ✓' : '')); return o; }, {}) : eventosLocal;
  const setEventos = setEventosLocal;
  const [error, setError] = useState('');
  const [dia, setDia] = useState(null);
  const [texto, setTexto] = useState('');
  const mesRef = useRef(null);
  useEffect(() => { if (anio === anioHoy && mesRef.current) mesRef.current.scrollIntoView({ block: 'nearest', inline: 'start' }); }, [anio]);
  const agregar = async e => { e.preventDefault(); if (!texto.trim() || !dia) return; setError(''); if (slug) { try { await api({ tipo: 'agregar', t: texto.trim(), f: dia }); setTexto(''); } catch (er) { setError(er.message); } return; } const n = { ...eventos, [dia]: [...(eventos[dia] || []), texto.trim()] }; setEventos(n); guardar('rincon-eventos', n); setTexto(''); };
  const quitar = async (k, i) => { if (slug) { const c = (items || []).filter(x => x.f === k)[i]; if (c) { try { await api({ tipo: 'borrar', id: c.id }); } catch (er) { setError(er.message); } } return; } const l = [...eventos[k]]; l.splice(i, 1); const n = { ...eventos }; if (l.length) n[k] = l; else delete n[k]; setEventos(n); guardar('rincon-eventos', n); };
  const proximos = Object.entries(eventos).filter(([k]) => k >= clave(anioHoy, hoy.getMonth(), hoy.getDate())).sort().slice(0, 5);
  const fmt = k => { const [a, m, d] = k.split('-').map(Number); return `${d} de ${MESES[m - 1].toLowerCase()}${a !== anioHoy ? ' ' + a : ''}`; };
  if (lista) {
    const todas = Object.entries(eventos).sort();
    return (
      <div className="planner lista">
        <p className="saludo">Nuestros panoramas</p>
        {items === null && slug ? <p className="planner-nota">Cargando…</p> : todas.length ? (
          <div className="lista-fechas">{todas.map(([k, l], i) => (
            <motion.div key={k} className="fecha-fila" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.18 }}>
              <span className="fecha-dia"><b>{+k.slice(8)}</b><small>{MESES[+k.slice(5, 7) - 1].slice(0, 3)}</small></span><span className="fecha-txt">{l.join(' · ')}{+k.slice(0, 4) !== anioHoy ? ' (' + k.slice(0, 4) + ')' : ''}</span>
            </motion.div>))}</div>
        ) : <p className="invita">Todavía no hay fechas anotadas. Cuando termine el recorrido, toca el calendario y planifiquen su próxima cita juntos ♥</p>}
      </div>
    );
  }
  return (
    <div className="planner">
      <div className="planner-top">
        <p className="saludo">Nuestro planner</p>{slug && <p className="planner-nota">Se comparte con el cuaderno de citas: lo ven los dos.</p>}
        <div className="anios">{[anioHoy, anioHoy + 1].map(a => <button key={a} className={a === anio ? 'on' : ''} onClick={() => setAnio(a)}>{a}</button>)}</div>
      </div>
      <div className="meses">
        {MESES.map((nm, m) => {
          const prim = (new Date(anio, m, 1).getDay() + 6) % 7, dias = new Date(anio, m + 1, 0).getDate();
          const esMesHoy = anio === anioHoy && m === hoy.getMonth();
          return (
            <div key={nm} className="mes" ref={esMesHoy ? mesRef : null}>
              <h4>{nm}</h4>
              <div className="dias">
                {'LMMJVSD'.split('').map((l, i) => <i key={i}>{l}</i>)}
                {Array.from({ length: prim }, (_, i) => <span key={'v' + i} />)}
                {Array.from({ length: dias }, (_, i) => {
                  const d = i + 1, k = clave(anio, m, d), esHoy = esMesHoy && d === hoy.getDate();
                  return <button key={k} className={(esHoy ? 'hoy ' : '') + (eventos[k] ? 'ev ' : '') + (dia === k ? 'sel' : '')} onClick={() => setDia(k)} aria-label={`${d} de ${nm}`}>{d}</button>;
                })}
              </div>
            </div>
          );
        })}
      </div>
      <AnimatePresence>
        {dia && (
          <motion.form className="evento-form" onSubmit={agregar} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p className="evento-dia">{fmt(dia)}</p>
            {(eventos[dia] || []).map((t, i) => <p key={i} className="evento-item">♥ {t} <button type="button" onClick={() => quitar(dia, i)} aria-label="Quitar">×</button></p>)}
            {error && <p className="error">{error}</p>}
            <div className="fila-ev"><input value={texto} onChange={e => setTexto(e.target.value)} placeholder="Cita, cumpleaños, viaje…" aria-label="Nuevo evento" /><button className="boton chico" type="submit">Agregar</button></div>
          </motion.form>
        )}
      </AnimatePresence>
      {!dia && proximos.length > 0 && (
        <div className="proximos"><p className="evento-dia">Próximos</p>{proximos.map(([k, l]) => <p key={k} className="evento-item"><b>{fmt(k)}</b> · {l.join(', ')}</p>)}</div>
      )}
    </div>
  );
}

/* ---------- consola portátil ---------- */
const JUEGOS = [
  ['¿Qué tanto nos conocemos?', 'preguntas'], ['¿Qué preferirías?', 'prefieres'], ['Pégale al topo', 'minijuegos'], ['Miso Rush', 'minijuegos'], ['Puzzle de fotos', 'minijuegos'],
];
function Previa({ i }) {
  const n = JUEGOS[i][0];
  return (
    <div className="gb-previa">
      {i === 0 && <div className="pv-burbujas">{['¿?', '♥', '¿?'].map((t, k) => <motion.span key={k} animate={{ y: [6, -4, 6], opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.2, repeat: Infinity, delay: k * 0.3 }}>{t}</motion.span>)}</div>}
      {i === 1 && <div className="pv-vs"><motion.span animate={{ scale: [1, 1.25, 1] }} transition={{ duration: 0.8, repeat: Infinity }}>A</motion.span><b>vs</b><motion.span animate={{ scale: [1.25, 1, 1.25] }} transition={{ duration: 0.8, repeat: Infinity }}>B</motion.span></div>}
      {i === 2 && <div className="pv-topos">{[0, 1, 2].map(k => <span key={k} className="hoyo"><motion.i animate={{ y: [14, 0, 14] }} transition={{ duration: 0.9, repeat: Infinity, delay: k * 0.35 }} /></span>)}</div>}
      {i === 3 && <div className="pv-miso"><motion.i className="onigiri" animate={{ y: [10, -10, 10] }} transition={{ duration: 0.9, repeat: Infinity }} /><motion.span className="tubos" animate={{ x: [60, -60] }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }} /></div>}
      {i === 4 && <div className="pv-puzzle">{[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => <motion.span key={k} animate={k === 4 ? { x: [0, 24, 24, 0] } : {}} transition={{ duration: 1.6, repeat: Infinity }} style={{ visibility: k === 5 ? 'hidden' : 'visible' }} />)}</div>}
      <p className="gb-msg">▶ {n}</p>
    </div>
  );
}
export function Consola({ onAbrir, conectada = false, demo = false }) {
  const [sel, setSel] = useState(0);
  useEffect(() => { if (!demo) return; const t = setInterval(() => setSel(s => Math.min(JUEGOS.length - 1, s + 1)), 3000); return () => clearInterval(t); }, [demo]);
  const [msg, setMsg] = useState('');
  const mover = d => { setSel(s => (s + d + JUEGOS.length) % JUEGOS.length); setMsg(''); };
  const abrir = () => { setMsg('▶ ' + JUEGOS[sel][0]); onAbrir && onAbrir(JUEGOS[sel]); };
  useEffect(() => {
    const k = e => { if (e.key === 'ArrowUp') mover(-1); if (e.key === 'ArrowDown') mover(1); if (e.key === 'Enter' || e.key === 'a') abrir(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });
  return (
    <div className="gameboy">
      <div className="gb-marco">
        <div className="gb-pantalla">
          <p className="gb-titulo">JUEGOS PARA DOS</p>
          {demo ? <AnimatePresence mode="wait"><motion.div key={sel} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}><Previa i={sel} /></motion.div></AnimatePresence> : <>
          {JUEGOS.map(([n], i) => <p key={i} className={'gb-op' + (i === sel ? ' sel' : '')} onClick={() => { setSel(i); }}>{i === sel ? '▶ ' : '  '}{n}</p>)}
          {msg && <p className="gb-msg">{msg}</p>}</>}
        </div>
        <p className="gb-marca">ConSignificado <i>COLOR</i></p>
      </div>
      <div className="gb-controles">
        <div className="cruceta">
          <button aria-label="Arriba" className="c-arr" onClick={() => mover(-1)} />
          <button aria-label="Abajo" className="c-aba" onClick={() => mover(1)} />
          <span className="c-h" /><span className="c-v" />
        </div>
        <div className="botones-ab"><button className="gb-b" aria-label="B">B</button><button className="gb-a" aria-label="A, abrir" onClick={abrir}>A</button></div>
      </div>
      <p className="gb-ayuda">Usa la cruz para elegir y A para jugar.{conectada ? '' : ' En el regalo abre el juego directo.'}</p>
    </div>
  );
}

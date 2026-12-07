import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PREGUNTAS, PREFIERES, PREF_CATS, MJ_JUEGOS } from './juegos.js';

/* ---------- Respuestas: la pantalla de quien regala (7 dic) ----------
   Junta todo lo que le devolvió quien recibe: lo que le mandó desde la cabina (cartas, mensajes de voz y fotos)
   y los resultados de los juegos (¿Qué tanto nos conocemos?, ¿Qué preferirías? y los récords de los minijuegos).
   Lee /api/regalo {accion: cabina | preguntas | prefieres | record, op: "leer"} y marca los mensajes como vistos. */
const api = async body => {
  const r = await fetch('/api/regalo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'No se pudo conectar. Revisa tu internet.');
  return j;
};
const hora = t => new Date(t).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const mmss = s => !isFinite(s) ? '0:00' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const tel = t => { let d = String(t || '').replace(/\D/g, ''); if (d.length === 9 && d[0] === '9') d = '56' + d; else if (d.length === 8) d = '569' + d; return d; };

/* reproductor de un mensaje de voz: botón redondo, barras de onda que se llenan con el avance (se puede tocar para saltar) y velocidad */
function VozPlayer({ url, id, onPlay }) {
  const a = useRef(null); const [on, setOn] = useState(false); const [t, setT] = useState(0); const [dur, setDur] = useState(0); const [vel, setVel] = useState(1);
  const barras = useMemo(() => { let s = 0; for (const c of String(id)) s = (s * 31 + c.charCodeAt(0)) % 9973; return Array.from({ length: 34 }, (_, i) => { s = (s * 16807) % 2147483647; return 0.25 + (s % 1000) / 1000 * 0.75 * (0.6 + 0.4 * Math.sin(i / 3)); }); }, [id]);
  useEffect(() => { const el = a.current; if (!el) return; const u = () => setT(el.currentTime), d = () => setDur(el.duration), f = () => { setOn(false); setT(0); };
    el.addEventListener('timeupdate', u); el.addEventListener('loadedmetadata', d); el.addEventListener('durationchange', d); el.addEventListener('ended', f);
    return () => { el.removeEventListener('timeupdate', u); el.removeEventListener('loadedmetadata', d); el.removeEventListener('durationchange', d); el.removeEventListener('ended', f); }; }, []);
  /* si empieza otro audio, este se pausa */
  useEffect(() => { const h = e => { if (e.detail !== id && a.current && !a.current.paused) { a.current.pause(); setOn(false); } }; addEventListener('resp-audio', h); return () => removeEventListener('resp-audio', h); }, [id]);
  const alternar = () => { const el = a.current; if (!el) return; if (el.paused) { dispatchEvent(new CustomEvent('resp-audio', { detail: id })); el.playbackRate = vel; el.play().then(() => { setOn(true); onPlay && onPlay(); }).catch(() => {}); } else { el.pause(); setOn(false); } };
  const saltar = e => { const el = a.current; if (!el || !dur) return; const r = e.currentTarget.getBoundingClientRect(); el.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur; setT(el.currentTime); };
  const k = dur ? t / dur : 0;
  return (
    <div className={'r-audio' + (on ? ' on' : '')}>
      <audio ref={a} src={url} preload="metadata" />
      <button className="r-play" onClick={alternar} aria-label={on ? 'Pausar' : 'Escuchar'}>
        {on ? <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><rect x="6" y="5" width="4.2" height="14" rx="1" fill="currentColor" /><rect x="13.8" y="5" width="4.2" height="14" rx="1" fill="currentColor" /></svg>
          : <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M8 5v14l11-7z" fill="currentColor" /></svg>}
      </button>
      <div className="r-onda" onClick={saltar} role="slider" aria-label="Avance del audio" aria-valuemin={0} aria-valuemax={Math.round(dur) || 0} aria-valuenow={Math.round(t)}>
        {barras.map((h, i) => <i key={i} className={i / barras.length < k ? 'ya' : ''} style={{ height: h * 100 + '%', animationDelay: (i % 7) * 0.08 + 's' }} />)}
      </div>
      <span className="r-tiempo">{mmss(on || t ? t : dur)}</span>
      <button className="r-vel" onClick={() => { const v = vel === 1 ? 1.5 : vel === 1.5 ? 2 : 1; setVel(v); if (a.current) a.current.playbackRate = v; }} aria-label="Velocidad">{vel}×</button>
    </div>
  );
}

/* ---------- mensajes de la cabina ---------- */
function Mensajes({ G, j, error, nuevos }) {
  const [filtro, setFiltro] = useState('todo'); const [abierta, setAbierta] = useState(null); const [foto, setFoto] = useState(null);
  if (error) return <p className="r-vacio">{error}</p>;
  if (!j) return <p className="r-vacio">Buscando mensajes…</p>;
  const items = j.items || [];
  if (!items.length) return <div className="r-vacio"><span className="r-vacio-ico">📞</span><b>Todavía no te ha escrito</b><p>Cuando {G.para || 'quien recibe'} termine la estación del corazón, se le abre la cabina telefónica y desde ahí te puede mandar cartas, mensajes de voz y fotos. Aquí te van a llegar.</p></div>;
  const n = k => items.filter(x => x.k === k).length;
  const lista = items.filter(x => filtro === 'todo' || x.k === filtro);
  const FILTROS = [['todo', 'Todo', items.length], ['voz', '🎙️ Voz', n('voz')], ['carta', '✉️ Cartas', n('carta')], ['foto', '📷 Fotos', n('foto')]].filter(f => f[0] === 'todo' || f[2]);
  return <>
    <div className="r-filtros" role="tablist">{FILTROS.map(([k, t, c]) => <button key={k} role="tab" aria-selected={filtro === k} className={filtro === k ? 'on' : ''} onClick={() => setFiltro(k)}>{t}<small>{c}</small></button>)}</div>
    <motion.div className="r-lista" layout>
      <AnimatePresence initial={false}>{lista.map((x, i) => (
        <motion.article key={x.id} layout className={'r-item r-k-' + x.k + (nuevos.has(x.id) ? ' nuevo' : '')} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 8) * 0.04 } }} exit={{ opacity: 0, scale: 0.96 }}>
          <header><span className="r-tipo">{x.k === 'voz' ? '🎙️ Mensaje de voz' : x.k === 'carta' ? '✉️ Carta' : '📷 Foto'}</span>{nuevos.has(x.id) && <span className="r-nuevo">Nuevo</span>}<time>{hora(x.at)}</time></header>
          {x.k === 'voz' && <VozPlayer url={x.url} id={x.id} />}
          {x.k === 'carta' && <button className={'r-carta' + (abierta === x.id ? ' abierta' : '')} onClick={() => setAbierta(abierta === x.id ? null : x.id)} aria-expanded={abierta === x.id}>
            <p className="manuscrita">{abierta === x.id ? x.t : x.t.slice(0, 160) + (x.t.length > 160 ? '…' : '')}</p>
            {x.t.length > 160 && <small>{abierta === x.id ? 'Ver menos' : 'Leer la carta completa'}</small>}
            {abierta === x.id && <p className="firma">{G.para}</p>}
          </button>}
          {x.k === 'foto' && <button className="r-foto" onClick={() => setFoto(x)}><img src={x.url} alt={x.t || 'Foto de ' + (G.para || 'quien recibe')} loading="lazy" />{x.t && <span className="manuscrita">{x.t}</span>}</button>}
        </motion.article>))}</AnimatePresence>
    </motion.div>
    <AnimatePresence>{foto && (
      <motion.div className="r-lupa" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFoto(null)}>
        <motion.figure initial={{ scale: 0.85, rotate: -3 }} animate={{ scale: 1, rotate: -1 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ type: 'spring', stiffness: 180, damping: 18 }} onClick={e => e.stopPropagation()}>
          <img src={foto.url} alt="" />{foto.t && <figcaption className="manuscrita">{foto.t}</figcaption>}
          <div className="r-lupa-bts"><a className="boton chico claro" href={foto.url} target="_blank" rel="noopener" download>Guardar</a><button className="boton chico" onClick={() => setFoto(null)}>Cerrar</button></div>
        </motion.figure>
      </motion.div>)}</AnimatePresence>
  </>;
}

/* ---------- resultados de los juegos ---------- */
function Juegos({ G, pr, pf, rc, onJugar }) {
  const [abierta, setAbierta] = useState(null);
  const ella = G.para || 'Quien recibe', yo = G.de || 'Tú';
  const ini = n => (n || '?').trim().charAt(0).toUpperCase();
  const cats = PREGUNTAS.flatMap(m => m.cats.map(c => ({ ...c, modo: m.modo })));
  const R = pr || { de: {}, para: {} };
  const nivel = 1 + cats.filter(c => R.de[c.id] && R.para[c.id]).length;
  const resp = (c, i, v) => c.modo === 'tuyo' ? (v === 0 ? yo : ella) : c.qs[i][1][v];
  const preg = (c, i) => c.modo === 'tuyo' ? '¿Quién es más probable que ' + c.qs[i].replace(/^…/, '') + '?' : c.qs[i][0];
  const L = pf || [];
  const paraMi = L.filter(x => x.de === 'para' && x.adivina == null), esperaElla = L.filter(x => x.de === 'de' && x.adivina == null);
  const ac = q => { const r = L.filter(x => x.de !== q && x.adivina != null); return [r.filter(x => x.adivina === x.elige).length, r.length]; };
  const [acYo, totYo] = ac('de'), [acElla, totElla] = ac('para');
  const hist = L.filter(x => x.adivina != null).slice().sort((a, b) => (b.atR || b.at) - (a.atR || a.at)).slice(0, 6);
  const REC = rc || { de: {}, para: {} };
  const fmt = (j, v) => v == null ? '—' : j.u === 's' ? mmss(v) : v + ' pts';
  return <>
    {/* ¿Qué tanto nos conocemos? */}
    <section className="r-sec">
      <div className="r-sec-cab"><h3>💬 ¿Qué tanto nos conocemos?</h3><span className="r-chip">⭐ Nivel {nivel}</span></div>
      {!pr ? <p className="r-vacio chico">Cargando…</p> : <div className="r-cats">{cats.filter(c => (c.nivel || 1) <= nivel).map(c => {
        const a = R.de[c.id], b = R.para[c.id], listo = a && b, n = listo ? a.filter((x, i) => x === b[i]).length : 0, tot = c.qs.length;
        return (
          <div key={c.id} className={'r-cat' + (listo ? ' listo' : '')}>
            <button className="r-cat-fila" onClick={() => listo ? setAbierta(abierta === c.id ? null : c.id) : !a && onJugar('preguntas')} aria-expanded={listo ? abierta === c.id : undefined}>
              <span className="r-cat-n">{c.n}<small>{c.modo === 'tuyo' ? '¿Tú o Yo?' : 'Adivina las respuestas'}</small></span>
              {listo ? <span className="r-anillo" style={{ '--p': n / tot }}><b>{n}/{tot}</b></span>
                : <span className="r-estado">{b && !a ? <em className="toca">{ella} ya respondió · Te toca</em> : a && !b ? <em>Esperando a {ella}</em> : <em className="gris">Nadie ha respondido</em>}</span>}
            </button>
            <AnimatePresence initial={false}>{listo && abierta === c.id && (
              <motion.div className="r-comp" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28 }}>
                {c.qs.map((q, i) => <div key={i} className={'r-comp-fila' + (a[i] === b[i] ? ' si' : '')}>
                  <p>{preg(c, i)}</p>
                  <div><span><i>{ini(yo)}</i>{resp(c, i, a[i])}</span><span><i className="ella">{ini(ella)}</i>{resp(c, i, b[i])}</span><em>{a[i] === b[i] ? '✓' : '✗'}</em></div>
                </div>)}
              </motion.div>)}</AnimatePresence>
          </div>);
      })}</div>}
      <button className="boton chico r-jugar" onClick={() => onJugar('preguntas')}>Jugar</button>
    </section>
    {/* ¿Qué preferirías? */}
    <section className="r-sec">
      <div className="r-sec-cab"><h3>🤔 ¿Qué preferirías?</h3></div>
      {!pf ? <p className="r-vacio chico">Cargando…</p> : <>
        <div className="r-marcador"><div><b>{acYo}<small>/{totYo}</small></b><span>adivinaste tú</span></div><div><b>{acElla}<small>/{totElla}</small></b><span>adivinó {ella}</span></div></div>
        {paraMi.length > 0 && <button className="r-alerta" onClick={() => onJugar('prefieres')}>🎯 {ella} te mandó {paraMi.length} {paraMi.length === 1 ? 'pregunta' : 'preguntas'} para adivinar <b>Adivinar →</b></button>}
        {esperaElla.length > 0 && <p className="r-nota">⏱ {esperaElla.length} {esperaElla.length === 1 ? 'pregunta tuya espera' : 'preguntas tuyas esperan'} que {ella} adivine.</p>}
        {hist.length > 0 && <div className="r-hist">{hist.map(x => { const q = PREFIERES[x.k] || ['', '?', '?'], ok = x.adivina === x.elige; return (
          <div key={x.id} className={'r-hist-fila' + (ok ? ' si' : '')}><p><span className="r-cat-tag">{(PREF_CATS[q[0]] || ['•'])[0]}</span>A · {q[1]} <i>o</i> B · {q[2]}</p>
            <small>{x.de === 'de' ? `Elegiste ${x.elige ? 'B' : 'A'} · ${ella} dijo ${x.adivina ? 'B' : 'A'}` : `${ella} eligió ${x.elige ? 'B' : 'A'} · dijiste ${x.adivina ? 'B' : 'A'}`} <em>{ok ? '✓' : '✗'}</em></small></div>); })}</div>}
        {!L.length && <p className="r-nota">Todavía no se han mandado preguntas. Manda la primera y {ella} tendrá que adivinar qué elegiste.</p>}
      </>}
      <button className="boton chico r-jugar" onClick={() => onJugar('prefieres')}>{paraMi.length ? 'Adivinar' : 'Mandar una pregunta'}</button>
    </section>
    {/* récords */}
    <section className="r-sec">
      <div className="r-sec-cab"><h3>🕹️ Récords</h3></div>
      <div className="r-recs">{MJ_JUEGOS.map(jg => { const a = REC.de[jg.id], b = REC.para[jg.id], gana = a != null && b != null ? (jg.menos ? (a < b ? 'de' : b < a ? 'para' : '') : (a > b ? 'de' : b > a ? 'para' : '')) : '';
        return <button key={jg.id} className="r-rec" onClick={() => onJugar(jg.id)}>
          <span className="r-rec-ico">{jg.ico}</span><b>{jg.n}</b>
          <span className={'r-rec-v' + (gana === 'de' ? ' top' : '')}>{gana === 'de' && '👑 '}{yo}: {fmt(jg, a)}</span>
          <span className={'r-rec-v' + (gana === 'para' ? ' top' : '')}>{gana === 'para' && '👑 '}{ella}: {fmt(jg, b)}</span>
        </button>; })}</div>
    </section>
  </>;
}

export function Respuestas({ G, onCerrar, onJugar, volver = '← Volver al cuarto', titulo = 'Lo que te respondió', solo = '' }) {
  /* solo: 'mensajes' o 'juegos' muestra una sola parte, sin pestañas (en el editor van en pantallas separadas) */
  const [tab, setTab] = useState(solo || 'mensajes');
  const [cab, setCab] = useState(null), [errCab, setErrCab] = useState('');
  const [pr, setPr] = useState(null), [pf, setPf] = useState(null), [rc, setRc] = useState(null);
  const [nuevos] = useState(() => new Set());
  useEffect(() => {
    const b = { r: G.slug, s: G.ses, op: 'leer' };
    api({ ...b, accion: 'cabina' }).then(j => { (j.items || []).forEach(x => { if (!x.visto) nuevos.add(x.id); }); setCab(j); if ((j.items || []).some(x => !x.visto)) api({ ...b, accion: 'cabina', op: 'visto' }).catch(() => {}); }).catch(e => setErrCab(e.message));
    api({ ...b, accion: 'preguntas' }).then(j => setPr(j.resp || { de: {}, para: {} })).catch(() => setPr({ de: {}, para: {} }));
    api({ ...b, accion: 'prefieres' }).then(j => setPf(j.lista || [])).catch(() => setPf([]));
    api({ ...b, accion: 'record' }).then(j => setRc(j.records || { de: {}, para: {} })).catch(() => setRc({ de: {}, para: {} }));
  }, []);
  const ella = G.para || 'quien recibe';
  const pendientes = (pf || []).filter(x => x.de === 'para' && x.adivina == null).length + (pr ? PREGUNTAS.flatMap(m => m.cats).filter(c => pr.para[c.id] && !pr.de[c.id]).length : 0);
  const nMsg = cab ? (cab.items || []).length : 0;
  return (
    <motion.div className="resp" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ type: 'spring', stiffness: 200, damping: 24 }}>
      <div className="resp-in">
        <header className="resp-cab">
          <button className="resp-volver" onClick={onCerrar}>{volver}</button>
          <p className="mano">{titulo}</p>
          <h2>{ella}</h2>
          {!solo && <div className="resp-tabs" role="tablist">
            {[['mensajes', 'Mensajes', nuevos.size || 0, nMsg], ['juegos', 'Juegos', pendientes, 0]].map(([k, t, badge]) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
                {tab === k && <motion.span layoutId="resp-tab" className="resp-tab-fondo" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
                <span className="resp-tab-t">{t}{badge > 0 && <i>{badge}</i>}</span>
              </button>))}
          </div>}
        </header>
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, x: tab === 'juegos' ? 24 : -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: tab === 'juegos' ? -24 : 24 }} transition={{ duration: 0.2 }}>
            {tab === 'mensajes' ? <Mensajes G={G} j={cab} error={errCab} nuevos={nuevos} /> : <Juegos G={G} pr={pr} pf={pf} rc={rc} onJugar={onJugar} />}
          </motion.div>
        </AnimatePresence>
        {G.telPara && <a className="boton r-wa" target="_blank" rel="noopener" href={'https://wa.me/' + tel(G.telPara) + '?text=' + encodeURIComponent('¡Vi lo que me mandaste desde nuestro rincón! ' + (G.tipo === 'amistad' ? '🙌' : '❤️'))}>💬 Responderle a {ella} por WhatsApp</a>}
      </div>
    </motion.div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig, motion, AnimatePresence } from 'motion/react';
import { RECUERDOS, NOTAS, MENSAJES, cajaDeMusica, crearEscena } from './rincon3d.js';
import { TiempoJuntos, Telescopio, Planner, Consola } from './extras4.jsx';

/* ---------- datos del regalo ---------- */
const CIUDADES = { arica: 'Arica', antofagasta: 'Antofagasta', laserena: 'La Serena', valparaiso: 'Valparaíso', santiago: 'Santiago', concepcion: 'Concepción', temuco: 'Temuco', puertomontt: 'Puerto Montt', puntaarenas: 'Punta Arenas' };
const spotify = u => { const m = String(u || '').match(/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist)\/(\w+)/); return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null; };
const fechaLocal = (f, h = '00:00') => /^\d{4}-\d{2}-\d{2}$/.test(f || '') ? new Date(f + 'T' + (h || '00:00') + ':00') : null;
const DEMO = { slug: null, ses: '', de: 'Pedro', para: 'Ana', tipo: 'amor', desde: new Date('2024-11-17T20:30:00'), carta: null, mensajes: MENSAJES, fotos: [], voz: null, cancion: '', yt: '', video: null, notas: NOTAS, cieloFecha: new Date('2024-11-17T22:00:00'), lugar: 'Santiago, Chile', final: '', juegos: true };
function armarDatos(j) {
  const d = j.datos || {}, base = j.base || '';
  const razones = (d.razones || []).map(r => r.t).filter(Boolean);
  const mensajes = (d.mensajes && d.mensajes.length ? d.mensajes : razones).slice(0, 20);
  const c = d.cielo || {};
  return {
    slug: j.slug, ses: '', de: d.de || '', para: d.para || '', tipo: d.tipo || 'amor',
    desde: fechaLocal(d.fecha) || new Date(), carta: d.carta || '', mensajes,
    fotos: (d.fotos || []).map(f => ({ url: base + f.ruta, cap: f.cap || '' })),
    voz: d.voz ? base + d.voz.ruta : null, cancion: d.cancion || '', yt: d.yt || '', video: d.video ? base + d.video.ruta : null,
    notas: razones.length ? razones : NOTAS,
    cieloFecha: fechaLocal(c.f || d.fecha, c.h || '22:00') || new Date(), lugar: (CIUDADES[c.ciudad] || 'Santiago') + ', Chile',
    final: d.final || '', juegos: !!j.juegos,
  };
}

const idYoutube = u => {
  const m = String(u || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/) || String(u || '').match(/^([A-Za-z0-9_-]{11})$/);
  return m ? m[1] : null;
};
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };

/* ---------- flechas ---------- */
const Chevron = ({ d }) => <svg viewBox="0 0 24 24" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
function Flechas({ esc, oculto }) {
  const f = (cls, label, d, dy, dav, mov) => (
    <motion.button key={cls} className={'flecha ' + cls} aria-label={label} onClick={() => esc.current && esc.current.empujar(dy, dav)}
      animate={oculto ? { opacity: 0 } : { opacity: [0.35, 0.7, 0.35], ...mov }} transition={{ duration: 2.4, repeat: oculto ? 0 : Infinity, ease: 'easeInOut' }}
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
  const ir = h => { location.href = '/amor/?r=' + encodeURIComponent(G.slug) + '#' + h; };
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
    esc.current && esc.current.musica(false); setSuena(false);
  };
  const tocarVoz = url => {
    pararTodo();
    const a = new Audio(url); audio.current = a;
    a.onended = () => { esc.current.musica(false); setSuena(false); audio.current = null; };
    esc.current.musica(true); setSuena(true);
    a.play().then(() => { a.pause(); a.currentTime = 0; setTimeout(() => { if (audio.current === a) a.play().catch(() => {}); }, 1300); })
      .catch(() => { esc.current.musica(false); setSuena(false); });
  };
  const tocarEjemplo = () => {
    pararTodo(); setModal(null);
    if (!musica.current) musica.current = cajaDeMusica();
    esc.current.musica(true); setSuena(true); musica.current && musica.current.play();
  };

  const accion = a => {
    if (a === 'listo') return setListo(true);
    if (a.startsWith('foco:')) return setFoco(a.slice(5));
    if (a === 'sinfoco') return setFoco(null);
    if (a === 'corazon') { esc.current.latir(); if (G.slug) setTimeout(() => setModal({ tipo: 'corazon' }), 1400); return; }
    if (a === 'carta') return setModal({ tipo: 'carta' });
    if (a === 'disco') {
      if (suena) return pararTodo();
      if (voz || G.voz) return tocarVoz(voz || G.voz);
      if (spotify(G.cancion) || idYoutube(G.cancion)) return setModal({ tipo: 'cancion' });
      if (G.slug) return setModal({ tipo: 'sinvoz' });
      return setModal({ tipo: 'voz' });
    }
    if (a === 'cuadro') return setModal({ tipo: 'cuadro', i: esc.current.cuadroIndice() });
    if (a === 'tv') { esc.current.tv(true); return setModal({ tipo: 'tv' }); }
    if (['reloj', 'telescopio', 'calendario', 'consola'].includes(a)) return setModal({ tipo: a });
    if (a.startsWith('libro:')) return setModal({ tipo: 'libro', i: +a.slice(6) });
    if (a === 'frasco') setModal({ tipo: 'nota', t: G.notas[nota.current++ % G.notas.length] });
  };
  const accionRef = useRef(accion); accionRef.current = accion;

  useEffect(() => {
    esc.current = crearEscena(lienzoRef.current, a => accionRef.current(a), { nLibros: G.mensajes.length });
    if (G.fotos.length) esc.current.cargarFotos(G.fotos.map(f => f.url));
    esc.current.progreso(0); esc.current.libre(true); if (location.hash === '#prueba') { window.__rincon = esc.current; window.__accion = a => accionRef.current(a); }
    return () => { esc.current.destruir(); pararTodo(); };
  }, []);

  const [leidos, setLeidos] = useState(0);
  const cerrar = () => { if (modal && modal.tipo === 'tv') esc.current.tv(false); if (modal && modal.tipo === 'libro') setLeidos(esc.current.guardarLibro() || 0); setModal(null); };
  const id = idYoutube(video);
  const FOTOS = G.fotos.length ? G.fotos : null, NF = FOTOS ? FOTOS.length : RECUERDOS.length;
  const R = modal && modal.tipo === 'cuadro' ? (FOTOS ? { t: FOTOS[modal.i % NF].cap || 'Recuerdo ' + (modal.i % NF + 1), h: '', img: FOTOS[modal.i % NF].url } : RECUERDOS[modal.i % NF]) : null;

  return (
    <>
      <canvas ref={lienzoRef} className="lienzo" />
      <AnimatePresence>{!listo && <motion.div className="cargando" exit={{ opacity: 0, transition: { duration: 1.2 } }}><span className="mano">Preparando el rincón…</span></motion.div>}</AnimatePresence>
      <div className="marca"><span className="mano">Para {G.para || "ti"}</span><span>con cariño, {G.de || "alguien que te quiere"}</span>{leidos > 0 && <span className="leidos">{leidos} de {G.mensajes.length} libros abiertos</span>}</div>
      {G.slug && <button className="mas" onClick={() => setMas(true)} aria-label="Más opciones">☰ Más</button>}
      <AnimatePresence>{mas && (
        <motion.div className="velo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMas(false)}>
          <motion.div className="hoja menu-mas" onClick={e => e.stopPropagation()} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 18 }}>
            <p className="saludo">Nuestro rincón</p>
            <button className="item-mas" onClick={() => ir('ver')}><span>🎁</span><b>Ver el regalo completo</b></button>
            <button className="item-mas" onClick={() => ir('preguntas')}><span>💬</span><b>¿Qué tanto nos conocemos?</b></button>
            <button className="item-mas" onClick={() => ir('prefieres')}><span>🤔</span><b>¿Qué preferirías?</b></button>
            <button className="item-mas" onClick={() => ir('minijuegos')}><span>🕹️</span><b>Minijuegos</b></button>
            <div className="item-mas off"><span>🥚</span><b>VirPet Monster</b><small>Próximamente</small></div>
            <div className="item-mas off"><span>🗝️</span><b>Escape Room</b><small>Próximamente</small></div>
            <button className="boton" onClick={() => setMas(false)}>Seguir en el cuarto</button>
          </motion.div>
        </motion.div>
      )}</AnimatePresence>
      <button className={'giro' + (giro ? ' on' : '')} onClick={alternarGiro} aria-pressed={giro}>{giro ? 'Movimiento activado' : 'Mover con el celular'}</button>
      {listo && <Flechas esc={esc} oculto={!!foco || !!modal} />}
      <AnimatePresence>{(avisoGiro || (pista && listo) || (foco && !modal)) && <motion.div className="pista" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{avisoGiro || (foco ? 'Toca otra vez para abrir · toca fuera para volver' : 'Desliza para girar · arriba o abajo para caminar · toca el piso para ir ahí · toca lo dorado')}</motion.div>}</AnimatePresence>

      <AnimatePresence>
        {modal && (
          <motion.div className="velo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={cerrar}>
            {modal.tipo === 'libro' ? (
              <motion.div className="libro-abierto" onClick={e => e.stopPropagation()} initial={{ y: 60, scale: 0.7, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 30, scale: 0.9, opacity: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 16 }}>
                <div className="paginas">
                  <div className="pagina izq"><span className="orn">❦</span><p className="num">Mensaje {modal.i + 1} de {G.mensajes.length}</p><p className="quien">escrito por {G.de}</p></div>
                  <div className="pagina der"><p className="manuscrita">{G.mensajes[modal.i]}</p></div>
                  <motion.div className="tapa-libro" initial={{ rotateY: 0 }} animate={{ rotateY: -178 }} transition={{ delay: 0.25, duration: 1.1, ease: [0.45, 0.05, 0.2, 1] }}><span>Para {G.para}</span></motion.div>
                </div>
                <div className="fila-sec centro"><button className="boton" onClick={cerrar}>Devolver a la repisa</button></div>
              </motion.div>
            ) : modal.tipo === 'telescopio' ? (
              <motion.div className="hoja-noche" onClick={e => e.stopPropagation()} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                <Telescopio fecha={G.cieloFecha} lugar={G.lugar} /><button className="boton" onClick={cerrar}>Cerrar</button>
              </motion.div>
            ) : modal.tipo === 'consola' ? (
              <motion.div onClick={e => e.stopPropagation()} initial={{ y: 120, rotate: 8, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 15 }}>
                <Consola conectada={!!G.slug} onAbrir={([, h]) => { if (G.slug) setTimeout(() => { location.href = '/amor/?r=' + encodeURIComponent(G.slug) + '#' + h; }, 500); }} /><div className="fila-sec centro"><button className="boton" onClick={cerrar}>Guardar la consola</button></div>
              </motion.div>
            ) : modal.tipo === 'tv' ? (
              <motion.div className="tele" onClick={e => e.stopPropagation()} initial={{ scaleY: 0.02, scaleX: 0.6, opacity: 0 }} animate={{ scaleY: 1, scaleX: 1, opacity: 1 }} exit={{ scaleY: 0.02, scaleX: 0.4, opacity: 0, transition: { duration: 0.25 } }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
                <div className="tele-pantalla">
                  {!id && G.video
                    ? <video src={G.video} controls autoPlay playsInline />
                    : id
                    ? <iframe title="Video" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
                    : <div className="tele-vacia"><p className="saludo claro">Un video para ti</p><p>{G.slug ? 'Todavía no hay un video en este regalo.' : 'En el regalo aquí se ve el video de YouTube que elija quien regala. Pega un enlace para probar:'}</p></div>}
                  <div className="lineas" aria-hidden />
                </div>
                {G.slug ? <div className="tele-form"><button className="boton chico claro" type="button" onClick={cerrar}>Apagar</button></div> : <form className="tele-form" onSubmit={e => { e.preventDefault(); const v = e.target.url.value.trim(); setVideo(v); guardar('rincon-video', v); }}>
                  <input name="url" defaultValue={video} placeholder="Enlace de YouTube" aria-label="Enlace de YouTube" />
                  <button className="boton chico" type="submit">Ver</button>
                  <button className="boton chico claro" type="button" onClick={cerrar}>Apagar</button>
                </form>}
              </motion.div>
            ) : (
              <motion.div className={"hoja" + (modal.tipo === "calendario" ? " ancha" : "")} onClick={e => e.stopPropagation()} initial={{ y: 80, scale: 0.6, rotate: -6, opacity: 0 }} animate={{ y: 0, scale: 1, rotate: -1, opacity: 1 }} exit={{ y: 40, opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 140, damping: 15 }}>
                {modal.tipo === 'carta' && <><p className="saludo">{G.para}:</p><p className="manuscrita" style={{ whiteSpace: 'pre-wrap' }}>{G.carta != null ? (G.carta || 'Todavía no hay una carta aquí.') : 'Hay días en que pienso en todo lo que hemos caminado y me da risa lo nerviosos que estábamos al principio. Gracias por las tardes largas y por quedarte cuando era difícil. No sé qué viene, pero sé con quién quiero verlo.'}</p><p className="firma">{G.de}</p></>}
                {modal.tipo === 'corazon' && <><p className="saludo">Este corazón guarda una sorpresa</p><p>{G.juegos && G.final ? G.final : 'Responde las preguntas que te dejó ' + G.de + ' para descubrirla.'}</p><a className="boton" href={'/amor/?r=' + encodeURIComponent(G.slug || '') + '#ver'}>{G.juegos ? 'Ver el regalo' : 'Ir a las preguntas'}</a></>}
                {modal.tipo === 'cancion' && <><p className="saludo">Nuestra canción</p>{spotify(G.cancion) ? <iframe className="embed-cancion" src={spotify(G.cancion)} allow="encrypted-media; autoplay" title="Canción" /> : <iframe className="embed-cancion yt" src={`https://www.youtube-nocookie.com/embed/${idYoutube(G.cancion)}?autoplay=1&playsinline=1`} allow="autoplay; encrypted-media" title="Canción" />}</>}
                {modal.tipo === 'sinvoz' && <><p className="saludo">El tocadiscos</p><p>Todavía no hay una nota de voz ni una canción en este regalo.</p></>}
                {modal.tipo === 'cuadro' && R && (
                  <>
                    <AnimatePresence mode="wait"><motion.div key={modal.i} className="foto" style={R.img ? { backgroundImage: `url("${R.img}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : { background: `linear-gradient(${R.c.join(',')})` }} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} /></AnimatePresence>
                    <p className="saludo">{R.t}</p>{R.h && <p>{R.h}</p>}
                    <div className="fila-sec">
                      <button className="enlace" onClick={() => setModal({ tipo: 'cuadro', i: (modal.i + NF - 1) % NF })}>← Anterior</button>
                      <span className="contador">{modal.i % NF + 1} / {NF}</span>
                      <button className="enlace" onClick={() => setModal({ tipo: 'cuadro', i: (modal.i + 1) % NF })}>Siguiente →</button>
                    </div>
                  </>
                )}
                {modal.tipo === 'reloj' && <TiempoJuntos desde={G.desde} titulo={G.tipo === 'amistad' ? 'Somos amigos hace' : G.tipo === 'familia' ? 'Nuestro tiempo juntos' : 'Llevamos juntos'} />}
                {modal.tipo === 'calendario' && <Planner slug={G.slug} ses={G.ses} />}
                {modal.tipo === 'nota' && <p className="manuscrita grande">{modal.t}</p>}
                {modal.tipo === 'voz' && <Grabadora onListo={url => { setVoz(url); setModal(null); tocarVoz(url); }} onEjemplo={tocarEjemplo} />}
                <button className="boton" onClick={cerrar}>Cerrar</button>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      {voz && !modal && <button className="regrabar" onClick={() => { pararTodo(); setModal({ tipo: 'voz' }); }}>Grabar otro mensaje</button>}
    </>
  );
}
function Cargador() {
  const [G, setG] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const slug = (new URLSearchParams(location.search).get('r') || '').toLowerCase().trim();
    if (!slug) { setG(DEMO); return; }
    let ses = '';
    try { const e = JSON.parse(localStorage.getItem('amor_ed') || 'null'); ses = e && e.slug === slug && e.token ? e.token : (localStorage.getItem('amor_para_' + slug) || ''); } catch (e) {}
    fetch('/api/regalo?r=' + encodeURIComponent(slug), ses ? { headers: { 'X-Sesion': ses } } : {})
      .then(r => r.json().then(j => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!ok || j.bloqueado || j.off || j.tarjeta || j.registro === false || !j.datos) { location.replace('/amor/?r=' + encodeURIComponent(slug)); return; }
        const g = armarDatos(j); g.ses = ses; setG(g);
        document.title = 'Nuestro rincón · ' + (g.para || 'Regalo');
      })
      .catch(() => setError('No se pudo abrir el regalo. Revisa tu conexión.'));
  }, []);
  if (error) return <div className="cargando"><span className="mano">{error}</span></div>;
  if (!G) return <div className="cargando"><span className="mano">Preparando el rincón…</span></div>;
  return <App G={G} />;
}
createRoot(document.getElementById('app')).render(<MotionConfig reducedMotion="user"><Cargador /></MotionConfig>);

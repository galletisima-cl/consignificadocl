import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig, motion, AnimatePresence } from 'motion/react';
import { RECUERDOS, NOTAS, MENSAJES, cajaDeMusica, crearEscena } from './rincon3d.js';
import { TiempoJuntos, Telescopio, Planner, Consola } from './extras4.jsx';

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
function App() {
  const lienzoRef = useRef(null), esc = useRef(null), musica = useRef(null), audio = useRef(null);
  const [listo, setListo] = useState(false);
  const [modal, setModal] = useState(null);
  const [suena, setSuena] = useState(false);
  const [voz, setVoz] = useState(null);
  const [video, setVideo] = useState(() => leer('rincon-video') || '');
  const nota = useRef(0);
  const [giro, setGiro] = useState(false);
  const [avisoGiro, setAvisoGiro] = useState('');
  const [pista, setPista] = useState(true);
  const [foco, setFoco] = useState(null);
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
    if (a === 'corazon') return esc.current.latir();
    if (a === 'carta') return setModal({ tipo: 'carta' });
    if (a === 'disco') {
      if (suena) return pararTodo();
      if (voz) return tocarVoz(voz);
      return setModal({ tipo: 'voz' });
    }
    if (a === 'cuadro') return setModal({ tipo: 'cuadro', i: esc.current.cuadroIndice() });
    if (a === 'tv') { esc.current.tv(true); return setModal({ tipo: 'tv' }); }
    if (['reloj', 'telescopio', 'calendario', 'consola'].includes(a)) return setModal({ tipo: a });
    if (a.startsWith('libro:')) return setModal({ tipo: 'libro', i: +a.slice(6) });
    if (a === 'frasco') setModal({ tipo: 'nota', t: NOTAS[nota.current++ % NOTAS.length] });
  };
  const accionRef = useRef(accion); accionRef.current = accion;

  useEffect(() => {
    esc.current = crearEscena(lienzoRef.current, a => accionRef.current(a));
    esc.current.progreso(0); esc.current.libre(true); if (location.hash === '#prueba') { window.__rincon = esc.current; window.__accion = a => accionRef.current(a); }
    return () => { esc.current.destruir(); pararTodo(); };
  }, []);

  const [leidos, setLeidos] = useState(0);
  const cerrar = () => { if (modal && modal.tipo === 'tv') esc.current.tv(false); if (modal && modal.tipo === 'libro') setLeidos(esc.current.guardarLibro() || 0); setModal(null); };
  const id = idYoutube(video);
  const R = modal && modal.tipo === 'cuadro' ? RECUERDOS[modal.i] : null;

  return (
    <>
      <canvas ref={lienzoRef} className="lienzo" />
      <AnimatePresence>{!listo && <motion.div className="cargando" exit={{ opacity: 0, transition: { duration: 1.2 } }}><span className="mano">Preparando el rincón…</span></motion.div>}</AnimatePresence>
      <div className="marca"><span className="mano">Para Ana</span><span>con cariño, Pedro</span>{leidos > 0 && <span className="leidos">{leidos} de {MENSAJES.length} libros abiertos</span>}</div>
      <button className={'giro' + (giro ? ' on' : '')} onClick={alternarGiro} aria-pressed={giro}>{giro ? 'Movimiento activado' : 'Mover con el celular'}</button>
      {listo && <Flechas esc={esc} oculto={!!foco || !!modal} />}
      <AnimatePresence>{(avisoGiro || (pista && listo) || (foco && !modal)) && <motion.div className="pista" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{avisoGiro || (foco ? 'Toca otra vez para abrir · toca fuera para volver' : 'Desliza o usa las flechas · toca lo dorado')}</motion.div>}</AnimatePresence>

      <AnimatePresence>
        {modal && (
          <motion.div className="velo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={cerrar}>
            {modal.tipo === 'libro' ? (
              <motion.div className="libro-abierto" onClick={e => e.stopPropagation()} initial={{ y: 60, scale: 0.7, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 30, scale: 0.9, opacity: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 16 }}>
                <div className="paginas">
                  <div className="pagina izq"><span className="orn">❦</span><p className="num">Mensaje {modal.i + 1} de {MENSAJES.length}</p><p className="quien">escrito por Pedro</p></div>
                  <div className="pagina der"><p className="manuscrita">{MENSAJES[modal.i]}</p></div>
                  <motion.div className="tapa-libro" initial={{ rotateY: 0 }} animate={{ rotateY: -178 }} transition={{ delay: 0.25, duration: 1.1, ease: [0.45, 0.05, 0.2, 1] }}><span>Para Ana</span></motion.div>
                </div>
                <div className="fila-sec centro"><button className="boton" onClick={cerrar}>Devolver a la repisa</button></div>
              </motion.div>
            ) : modal.tipo === 'telescopio' ? (
              <motion.div className="hoja-noche" onClick={e => e.stopPropagation()} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
                <Telescopio /><button className="boton" onClick={cerrar}>Cerrar</button>
              </motion.div>
            ) : modal.tipo === 'consola' ? (
              <motion.div onClick={e => e.stopPropagation()} initial={{ y: 120, rotate: 8, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 15 }}>
                <Consola /><div className="fila-sec centro"><button className="boton" onClick={cerrar}>Guardar la consola</button></div>
              </motion.div>
            ) : modal.tipo === 'tv' ? (
              <motion.div className="tele" onClick={e => e.stopPropagation()} initial={{ scaleY: 0.02, scaleX: 0.6, opacity: 0 }} animate={{ scaleY: 1, scaleX: 1, opacity: 1 }} exit={{ scaleY: 0.02, scaleX: 0.4, opacity: 0, transition: { duration: 0.25 } }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}>
                <div className="tele-pantalla">
                  {id
                    ? <iframe title="Video" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
                    : <div className="tele-vacia"><p className="saludo claro">Un video para ti</p><p>En el regalo aquí se ve el video de YouTube que elija quien regala. Pega un enlace para probar:</p></div>}
                  <div className="lineas" aria-hidden />
                </div>
                <form className="tele-form" onSubmit={e => { e.preventDefault(); const v = e.target.url.value.trim(); setVideo(v); guardar('rincon-video', v); }}>
                  <input name="url" defaultValue={video} placeholder="Enlace de YouTube" aria-label="Enlace de YouTube" />
                  <button className="boton chico" type="submit">Ver</button>
                  <button className="boton chico claro" type="button" onClick={cerrar}>Apagar</button>
                </form>
              </motion.div>
            ) : (
              <motion.div className={"hoja" + (modal.tipo === "calendario" ? " ancha" : "")} onClick={e => e.stopPropagation()} initial={{ y: 80, scale: 0.6, rotate: -6, opacity: 0 }} animate={{ y: 0, scale: 1, rotate: -1, opacity: 1 }} exit={{ y: 40, opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 140, damping: 15 }}>
                {modal.tipo === 'carta' && <><p className="saludo">Ana:</p><p className="manuscrita">Hay días en que pienso en todo lo que hemos caminado y me da risa lo nerviosos que estábamos al principio. Gracias por las tardes largas y por quedarte cuando era difícil. No sé qué viene, pero sé con quién quiero verlo.</p><p className="firma">Tuyo, Pedro</p></>}
                {modal.tipo === 'cuadro' && R && (
                  <>
                    <AnimatePresence mode="wait"><motion.div key={modal.i} className="foto" style={{ background: `linear-gradient(${R.c.join(',')})` }} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} /></AnimatePresence>
                    <p className="saludo">{R.t}</p><p>{R.h}</p>
                    <div className="fila-sec">
                      <button className="enlace" onClick={() => setModal({ tipo: 'cuadro', i: (modal.i + RECUERDOS.length - 1) % RECUERDOS.length })}>← Anterior</button>
                      <span className="contador">{modal.i + 1} / {RECUERDOS.length}</span>
                      <button className="enlace" onClick={() => setModal({ tipo: 'cuadro', i: (modal.i + 1) % RECUERDOS.length })}>Siguiente →</button>
                    </div>
                  </>
                )}
                {modal.tipo === 'reloj' && <TiempoJuntos />}
                {modal.tipo === 'calendario' && <Planner />}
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
createRoot(document.getElementById('app')).render(<MotionConfig reducedMotion="user"><App /></MotionConfig>);

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { crearEscena, cajaDeMusica } from './rincon3d.js';
/* ---------- iconos de objetos ---------- */
export function Icono({ i, c }) {
  const comun = { viewBox: '0 0 80 80', className: 'icono', 'aria-hidden': true };
  if (i === 'carta') return <svg {...comun}><rect x="10" y="22" width="60" height="40" rx="4" fill={c} /><path d="M10 26l30 20 30-20" fill="none" stroke="#c99a8c" strokeWidth="3" /><circle cx="40" cy="44" r="8" fill="#c3163f" /><path d="M40 48c-5-3-4-7-1-7 1 0 1 1 1 2 0-1 0-2 1-2 3 0 4 4-1 7Z" fill="#8e0d2c" /></svg>;
  if (i === 'corcho') return <svg {...comun}><rect x="8" y="14" width="64" height="52" rx="4" fill={c} stroke="#8a5a3a" strokeWidth="4" /><rect x="18" y="22" width="20" height="24" fill="#fff" transform="rotate(-6 28 34)" /><rect x="21" y="25" width="14" height="13" fill="#ff9e6b" transform="rotate(-6 28 34)" /><rect x="42" y="26" width="20" height="24" fill="#fff" transform="rotate(5 52 38)" /><rect x="45" y="29" width="14" height="13" fill="#7d7fb0" transform="rotate(5 52 38)" /><circle cx="28" cy="22" r="3" fill="#c3163f" /><circle cx="52" cy="26" r="3" fill="#e8b84a" /></svg>;
  if (i === 'disco') return <svg {...comun}><rect x="8" y="16" width="64" height="50" rx="6" fill="#a86a44" /><circle cx="36" cy="41" r="20" fill={c} /><circle cx="36" cy="41" r="7" fill="#c3163f" /><path d="M62 22v26l-12 8" stroke="#ddd" strokeWidth="3" fill="none" strokeLinecap="round" /></svg>;
  if (i === 'frasco') return <svg {...comun}><rect x="26" y="10" width="28" height="9" rx="2" fill="#c99a6b" /><path d="M24 20h32c6 4 8 10 8 18v24c0 4-3 7-7 7H23c-4 0-7-3-7-7V38c0-8 2-14 8-18Z" fill="#eaf4ff" opacity=".6" stroke="#fff" strokeWidth="2" /><circle cx="32" cy="44" r="4" fill={c} /><circle cx="46" cy="52" r="3" fill={c} /><circle cx="44" cy="36" r="3" fill={c} /><rect x="24" y="56" width="14" height="8" fill="#f7dde4" transform="rotate(-10 31 60)" /></svg>;
  if (i === 'corazon') return <svg {...comun}><rect x="26" y="56" width="28" height="16" rx="3" fill="#f8efe6" /><path d="M40 52C18 38 22 18 32 18c4 0 7 3 8 7 1-4 4-7 8-7 10 0 14 20-8 34Z" fill={c} /><circle cx="35" cy="32" r="2" fill="#3b1a1a" /><circle cx="45" cy="32" r="2" fill="#3b1a1a" /><path d="M36 38q4 3 8 0" stroke="#3b1a1a" strokeWidth="2" fill="none" /></svg>;
  return <svg {...comun}><rect x="10" y="26" width="60" height="32" rx="16" fill={c} /><circle cx="26" cy="42" r="6" fill="#fff" /><path d="M26 38v8M22 42h8" stroke="#5b8fd6" strokeWidth="3" /><circle cx="52" cy="38" r="3.5" fill="#c3163f" /><circle cx="58" cy="45" r="3.5" fill="#e8b84a" /></svg>;
}

/* ---------- portada 3D ---------- */
export function Escena3D({ decorar = false, acento = null } = {}) {
  const lienzo = useRef(null), esc = useRef(null), musica = useRef(null), caja = useRef(null);
  const [listo, setListo] = useState(false);
  const [aviso, setAviso] = useState('');
  const NOM = { corazon: 'El corazón', carta: 'La carta', disco: 'El tocadiscos', frasco: 'El frasco', foto0: 'Una foto', foto1: 'Una foto', foto2: 'Una foto' };
  useEffect(() => {
    let suena = false;
    esc.current = crearEscena(lienzo.current, a => {
      if (a === 'listo') return setListo(true);
      if (a.startsWith('foco:')) return setAviso(NOM[a.slice(5)] + ' · toca otra vez para abrir');
      if (a === 'sinfoco') return setAviso('');
      if (a === 'corazon') { esc.current.latir(); return setAviso('Así late cuando lo toca'); }
      if (a === 'disco') { if (!musica.current) musica.current = cajaDeMusica(); suena = !suena; esc.current.musica(suena); musica.current && (suena ? musica.current.play() : musica.current.stop()); return setAviso(suena ? 'Sonando su canción' : 'Aguja arriba'); }
      setAviso('En tu regalo, aquí va lo tuyo');
    });
    esc.current.auto(true); esc.current.progreso(0); if (decorar) esc.current.decorarPortada();
    const io = new IntersectionObserver(([e]) => esc.current.pausar(!e.isIntersecting), { threshold: 0.02 });
    io.observe(caja.current);
    return () => { io.disconnect(); esc.current.destruir(); musica.current && musica.current.stop(); };
  }, []);
  useEffect(() => { if (acento && esc.current) esc.current.acento(...acento); }, [acento && acento.join('|')]);
  return (
    <div className="escena" ref={caja}>
      <canvas ref={lienzo} className="lienzo" />
      <AnimatePresence>{!listo && <motion.div className="cargando" exit={{ opacity: 0, transition: { duration: 1.2 } }} />}</AnimatePresence>
      <AnimatePresence>{aviso && <motion.p key={aviso} className="aviso" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{aviso}</motion.p>}</AnimatePresence>
    </div>
  );
}

export function Letras({ texto, delay = 0 }) {
  return texto.split(' ').map((w, i) => (
    <motion.span key={i} style={{ display: 'inline-block', whiteSpace: 'pre' }} initial={{ opacity: 0, y: 22, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: delay + i * 0.09, duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}>{w + ' '}</motion.span>
  ));
}


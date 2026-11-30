import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig, motion, AnimatePresence, useScroll, useTransform, useMotionValue, useSpring } from 'motion/react';
import { crearEscena, cajaDeMusica } from './rincon3d.js';

const SITIO = 'https://consignificado.cl';
const CREAR = SITIO + '/amor/?gratis=1';
const EJEMPLO = SITIO + '/amor/?muestra=1';

const QUE_TRAE = [
  { o: 'La carta', d: 'Sobre lacrado en la mesa, con tu letra de siempre.', c: '#f2d3c7', i: 'carta' },
  { o: 'El corcho', d: 'Hasta 20 fotos tipo Polaroid, cada una con su historia.', c: '#e7c08f', i: 'corcho' },
  { o: 'El tocadiscos', d: 'Su canción, tu nota de voz y un video para verlo juntos.', c: '#2a2a2a', i: 'disco' },
  { o: 'El frasco', d: '10 razones o recuerdos, una notita cada vez que lo abre.', c: '#ffd98a', i: 'frasco' },
  { o: 'El corazón', d: 'Preguntas que solo esa persona sabe, y una sorpresa al final.', c: '#e8607e', i: 'corazon' },
  { o: 'Los juegos', d: '¿Qué tanto nos conocemos?, ¿Qué preferirías? y minijuegos para dos.', c: '#a9c7e8', i: 'juegos' },
];
const TIPOS = {
  amor: { n: 'Amor', t: 'Para tu pareja', x: 'La carta que nunca le dijiste en voz alta, el mapa de las estrellas de la noche en que se conocieron y un cuaderno de citas para los dos.', fig: '♥' },
  familia: { n: 'Familia', t: 'Para tu mamá, papá, hijo o hija', x: '10 recuerdos sobre esa persona, cupones de actividades para canjear juntos y la canción que te la recuerda.', fig: '♛' },
  amistad: { n: 'Amistad', t: 'Para tu mejor amigo o amiga', x: '10 razones para ser amigos, preguntas graciosas (¿quién le debe plata a quién?) y minijuegos para picarse con los récords.', fig: '★' },
};
const PASOS = [
  { t: 'Lo armas', x: 'Sube fotos, escribe la carta y elige su canción desde el celular, en unos minutos.' },
  { t: 'Lo entregas', x: 'En una tarjeta NFC o con un código QR. Sin apps que descargar.' },
  { t: 'Lo abre', x: 'Acerca el celular a la tarjeta y entra a su rincón. Y vuelve cuando quiera.' },
];

/* ---------- iconos de objetos ---------- */
function Icono({ i, c }) {
  const comun = { viewBox: '0 0 80 80', className: 'icono', 'aria-hidden': true };
  if (i === 'carta') return <svg {...comun}><rect x="10" y="22" width="60" height="40" rx="4" fill={c} /><path d="M10 26l30 20 30-20" fill="none" stroke="#c99a8c" strokeWidth="3" /><circle cx="40" cy="44" r="8" fill="#c3163f" /><path d="M40 48c-5-3-4-7-1-7 1 0 1 1 1 2 0-1 0-2 1-2 3 0 4 4-1 7Z" fill="#8e0d2c" /></svg>;
  if (i === 'corcho') return <svg {...comun}><rect x="8" y="14" width="64" height="52" rx="4" fill={c} stroke="#8a5a3a" strokeWidth="4" /><rect x="18" y="22" width="20" height="24" fill="#fff" transform="rotate(-6 28 34)" /><rect x="21" y="25" width="14" height="13" fill="#ff9e6b" transform="rotate(-6 28 34)" /><rect x="42" y="26" width="20" height="24" fill="#fff" transform="rotate(5 52 38)" /><rect x="45" y="29" width="14" height="13" fill="#7d7fb0" transform="rotate(5 52 38)" /><circle cx="28" cy="22" r="3" fill="#c3163f" /><circle cx="52" cy="26" r="3" fill="#e8b84a" /></svg>;
  if (i === 'disco') return <svg {...comun}><rect x="8" y="16" width="64" height="50" rx="6" fill="#a86a44" /><circle cx="36" cy="41" r="20" fill={c} /><circle cx="36" cy="41" r="7" fill="#c3163f" /><path d="M62 22v26l-12 8" stroke="#ddd" strokeWidth="3" fill="none" strokeLinecap="round" /></svg>;
  if (i === 'frasco') return <svg {...comun}><rect x="26" y="10" width="28" height="9" rx="2" fill="#c99a6b" /><path d="M24 20h32c6 4 8 10 8 18v24c0 4-3 7-7 7H23c-4 0-7-3-7-7V38c0-8 2-14 8-18Z" fill="#eaf4ff" opacity=".6" stroke="#fff" strokeWidth="2" /><circle cx="32" cy="44" r="4" fill={c} /><circle cx="46" cy="52" r="3" fill={c} /><circle cx="44" cy="36" r="3" fill={c} /><rect x="24" y="56" width="14" height="8" fill="#f7dde4" transform="rotate(-10 31 60)" /></svg>;
  if (i === 'corazon') return <svg {...comun}><rect x="26" y="56" width="28" height="16" rx="3" fill="#f8efe6" /><path d="M40 52C18 38 22 18 32 18c4 0 7 3 8 7 1-4 4-7 8-7 10 0 14 20-8 34Z" fill={c} /><circle cx="35" cy="32" r="2" fill="#3b1a1a" /><circle cx="45" cy="32" r="2" fill="#3b1a1a" /><path d="M36 38q4 3 8 0" stroke="#3b1a1a" strokeWidth="2" fill="none" /></svg>;
  return <svg {...comun}><rect x="10" y="26" width="60" height="32" rx="16" fill={c} /><circle cx="26" cy="42" r="6" fill="#fff" /><path d="M26 38v8M22 42h8" stroke="#5b8fd6" strokeWidth="3" /><circle cx="52" cy="38" r="3.5" fill="#c3163f" /><circle cx="58" cy="45" r="3.5" fill="#e8b84a" /></svg>;
}

/* ---------- portada 3D ---------- */
function Escena3D() {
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
    esc.current.auto(true); esc.current.progreso(0);
    const io = new IntersectionObserver(([e]) => esc.current.pausar(!e.isIntersecting), { threshold: 0.02 });
    io.observe(caja.current);
    return () => { io.disconnect(); esc.current.destruir(); musica.current && musica.current.stop(); };
  }, []);
  return (
    <div className="escena" ref={caja}>
      <canvas ref={lienzo} className="lienzo" />
      <AnimatePresence>{!listo && <motion.div className="cargando" exit={{ opacity: 0, transition: { duration: 1.2 } }} />}</AnimatePresence>
      <AnimatePresence>{aviso && <motion.p key={aviso} className="aviso" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{aviso}</motion.p>}</AnimatePresence>
    </div>
  );
}

function Letras({ texto, delay = 0 }) {
  return texto.split(' ').map((w, i) => (
    <motion.span key={i} style={{ display: 'inline-block', whiteSpace: 'pre' }} initial={{ opacity: 0, y: 22, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: delay + i * 0.09, duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}>{w + ' '}</motion.span>
  ));
}

function Hero() {
  return (
    <section className="hero">
      <Escena3D />
      <div className="hero-txt">
        <h1><Letras texto="Un regalo que se abre como un lugar" delay={0.6} /></h1>
        <motion.p className="hero-sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6, duration: 0.9 }}>
          Sus fotos, tu carta, su canción y juegos para los dos, guardados en un rincón que se abre al acercar el celular a una tarjeta.
        </motion.p>
        <motion.div className="hero-cta" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.9 }}>
          <a className="boton" href={CREAR}>Crear mi regalo gratis</a>
          <a className="boton claro" href="#que-trae">Ver qué trae</a>
        </motion.div>
      </div>
      <motion.p className="pista" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.6 }}>Toca lo que brilla en dorado · desliza para mirar</motion.p>
    </section>
  );
}

function Tarjeta({ q, i }) {
  const rx = useMotionValue(0), ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 200, damping: 18 }), sry = useSpring(ry, { stiffness: 200, damping: 18 });
  const mover = e => { if (e.pointerType === 'touch') return; const r = e.currentTarget.getBoundingClientRect(); ry.set(((e.clientX - r.left) / r.width - 0.5) * 12); rx.set(-((e.clientY - r.top) / r.height - 0.5) * 12); };
  return (
    <motion.article className="objeto" style={{ rotateX: srx, rotateY: sry }} onPointerMove={mover} onPointerLeave={() => { rx.set(0); ry.set(0); }}
      initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-10%' }} transition={{ type: 'spring', stiffness: 80, damping: 15, delay: (i % 3) * 0.1 }}>
      <div className="aura"><Icono i={q.i} c={q.c} /></div>
      <h3>{q.o}</h3>
      <p>{q.d}</p>
    </motion.article>
  );
}

function QueTrae() {
  return (
    <section className="banda" id="que-trae">
      <h2>Cada recuerdo tiene su lugar</h2>
      <p className="intro">En vez de una página con fotos, quien recibe entra a un cuarto. Lo que brilla se toca, y cada objeto guarda algo tuyo.</p>
      <div className="grilla">{QUE_TRAE.map((q, i) => <Tarjeta key={q.o} q={q} i={i} />)}</div>
    </section>
  );
}

function ParaQuien() {
  const [t, setT] = useState('amor');
  const v = TIPOS[t];
  return (
    <section className="banda rosa" id="para-quien">
      <h2>¿Para quién es?</h2>
      <div className="selector" role="tablist">
        {Object.entries(TIPOS).map(([k, x]) => (
          <button key={k} role="tab" aria-selected={t === k} className={t === k ? 'on' : ''} onClick={() => setT(k)}>
            {t === k && <motion.span layoutId="pildora" className="pildora" transition={{ type: 'spring', stiffness: 300, damping: 26 }} />}
            <span className="txt">{x.n}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={t} className="tipo" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }}>
          <span className="fig">{v.fig}</span>
          <h3>{v.t}</h3>
          <p>{v.x}</p>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

function Nfc() {
  return (
    <svg viewBox="0 0 240 150" className="nfc" aria-hidden>
      <rect x="20" y="70" width="110" height="68" rx="8" fill="#c3163f" />
      <text x="75" y="110" textAnchor="middle" fontFamily="Caveat, cursive" fontSize="17" fill="#fff">con significado</text>
      {[0, 1, 2].map(i => (
        <motion.circle key={'o' + i} cx="125" cy="80" r={20 + i * 14} fill="none" stroke="#ffb36b" strokeWidth="3"
          animate={{ opacity: [0, 0.9, 0], scale: [0.7, 1.1, 1.2] }} transition={{ duration: 2, repeat: Infinity, delay: 1 + i * 0.25 }} style={{ originX: '125px', originY: '80px' }} />
      ))}
      <motion.g animate={{ x: [60, 0, 0, 60], y: [-30, 0, 0, -30] }} transition={{ duration: 4, repeat: Infinity, times: [0, 0.25, 0.75, 1], ease: 'easeInOut' }}>
        <rect x="120" y="12" width="64" height="118" rx="12" fill="#3b0a1c" />
        <rect x="126" y="22" width="52" height="98" rx="6" fill="#f7dde4" />
        <path d="M152 78c-11-7-9-17-3-17 2 0 3 1 3 3 0-2 1-3 3-3 6 0 8 10-3 17Z" fill="#c3163f" />
      </motion.g>
    </svg>
  );
}

function ComoFunciona() {
  return (
    <section className="banda" id="como">
      <h2>Así de simple</h2>
      <div className="como">
        <Nfc />
        <ol className="pasos">
          {PASOS.map((p, i) => (
            <motion.li key={p.t} initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.15, type: 'spring', stiffness: 80, damping: 15 }}>
              <h3>{p.t}</h3><p>{p.x}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Privacidad() {
  return (
    <section className="banda rosa" id="privacidad">
      <motion.div className="sobre-priv" initial={{ opacity: 0, rotate: -3, y: 30 }} whileInView={{ opacity: 1, rotate: -1, y: 0 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 60, damping: 14 }}>
        <span className="cinta" />
        <h2>Tus recuerdos son solo de ustedes</h2>
        <p>Usamos lo que subes solo para mostrar el regalo. No lo vendemos ni lo usamos para publicidad. Quien recibe puede ponerle su propia contraseña, y puedes pausar el regalo cuando quieras.</p>
        <a href={SITIO + '/privacidad'}>Lee cómo cuidamos tus datos</a>
      </motion.div>
    </section>
  );
}

function Cierre() {
  return (
    <section className="cierre">
      <motion.div className="sello" whileHover={{ rotate: 8, scale: 1.05 }} animate={{ scale: [1, 1.04, 1] }} transition={{ duration: 2.4, repeat: Infinity }}>♥</motion.div>
      <h2>Hay cosas que se dicen mejor con un lugar</h2>
      <a className="boton" href={CREAR}>Crear mi regalo gratis</a>
      <a className="link" href={EJEMPLO}>o mira un regalo de ejemplo</a>
    </section>
  );
}

function Nav() {
  const { scrollY } = useScroll();
  const fondo = useTransform(scrollY, [0, 120], ['rgba(251,239,230,0)', 'rgba(251,239,230,.86)']);
  return (
    <motion.nav className="nav" style={{ background: fondo }}>
      <a className="logo" href={SITIO}>Con<span>Significado</span></a>
      <div className="nav-links"><a href="#que-trae">Qué trae</a><a href="#para-quien">Para quién</a><a href="#privacidad">Privacidad</a></div>
      <a className="boton chico" href={CREAR}>Crear gratis</a>
    </motion.nav>
  );
}

function App() {
  return (
    <>
      <Nav />
      <Hero />
      <QueTrae />
      <ParaQuien />
      <ComoFunciona />
      <Privacidad />
      <Cierre />
      <footer className="pie"><span>ConSignificado.cl</span><a href={SITIO + '/terminos'}>Términos</a><a href={SITIO + '/privacidad'}>Privacidad</a><span>contacto@consignificado.cl</span></footer>
      <div className="grano" aria-hidden />
    </>
  );
}
createRoot(document.getElementById('app')).render(<MotionConfig reducedMotion="user"><App /></MotionConfig>);

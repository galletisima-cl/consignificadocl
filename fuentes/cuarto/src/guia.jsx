/* La llave: ayudante que presenta el cuarto (objetivo, cómo funciona, cómo moverse y con qué objetos interactuar).
   También: el vinilo que gira y la lista de canciones del tocadiscos. */
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

/* la llave dibujada: cabeza redonda con carita, cuello y dientes */
function LlaveDibujo({ ojos = true, size = 40 }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <defs>
        <linearGradient id="llave-oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFE7A3" /><stop offset=".5" stopColor="#F2B53A" /><stop offset="1" stopColor="#B9741A" /></linearGradient>
      </defs>
      <path d="M31 33h6v22h-6z M37 44h7v5h-7z M37 51h5v4h-5z" fill="url(#llave-oro)" stroke="#8A4C0E" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="34" cy="20" r="16" fill="url(#llave-oro)" stroke="#8A4C0E" strokeWidth="1.6" />
      <circle cx="34" cy="20" r="9.5" fill="#FFF6DD" stroke="#8A4C0E" strokeWidth="1.2" />
      {ojos && <g className="llave-cara">
        <ellipse className="llave-ojo" cx="30.5" cy="18.5" rx="1.6" ry="2.1" fill="#3B1A1A" />
        <ellipse className="llave-ojo" cx="37.5" cy="18.5" rx="1.6" ry="2.1" fill="#3B1A1A" />
        <path d="M30.5 23c1.9 1.8 5.1 1.8 7 0" fill="none" stroke="#3B1A1A" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="28" cy="22" r="1.4" fill="#FF9AA8" opacity=".8" /><circle cx="40" cy="22" r="1.4" fill="#FF9AA8" opacity=".8" />
      </g>}
      <circle cx="26" cy="11" r="2.2" fill="#fff" opacity=".7" />
    </svg>
  );
}

/* ícono de la barra: la llave se balancea */
export function LlaveIco() {
  return <motion.span className="llave-ico" animate={{ rotate: [0, -14, 10, -6, 0] }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 2.4, ease: 'easeInOut' }}><LlaveDibujo size={24} /></motion.span>;
}

export function Guia({ paso, setPaso, G, ests, cabina, onIr, onRecorrido }) {
  const para = G.para || 'tú', de = G.de || 'alguien que te quiere';
  const PASOS = [
    { t: `¡Hola, ${para}!`, x: <>Soy <b>la Llave</b> de este rincón. {de} lo armó pensando en ti, y yo te voy a mostrar cómo recorrerlo.</> },
    { t: 'El objetivo', x: <>Cada objeto del cuarto guarda una sorpresa: una carta, fotos, canciones, mensajes… <b>Descúbrelas todas</b>: cuando las hayas visto todas, aparece el <b>corazón</b> con la sorpresa más grande. En la orilla de la pantalla verás cuáles te faltan.{cabina && <> Al terminarlo se abre la <b>cabina telefónica</b> para que le respondas.</>}</> },
    { t: 'Cómo funciona', x: <><span className="g-brillo">✨</span> Lo que <b>brilla en dorado</b> se puede tocar.<br />Tócalo <b>una vez</b> para acercarte y <b>otra vez</b> para abrirlo. Toca fuera para volver.</> },
    { t: 'Cómo moverte', x: <ul className="g-lista">
      <li><span>👆</span>Desliza el dedo para mirar alrededor.</li>
      <li><span>⬆️</span>Usa las flechas para caminar y girar.</li>
      <li><span>👣</span>Toca el piso para ir a ese lugar.</li>
      <li><span>📱</span>Con <b>Mover</b> miras moviendo el celular.</li>
      <li><span>▶️</span>Con <b>Recorrido</b> te llevo por todo el cuarto.</li>
    </ul> },
    { t: 'Los objetos', x: <><p className="g-sub">Toca uno y te llevo hasta él:</p><div className="g-objetos">{ests.map(([k, n, d]) =>
      <button key={k} className="g-obj" onClick={() => onIr(k)}><b>{n}</b><small>{d}</small><span aria-hidden>→</span></button>)}</div></> },
    { t: '¿Empezamos?', x: <>Puedes explorar a tu ritmo o dejar que te muestre todo en un <b>recorrido automático</b>. Si me necesitas, estoy arriba, en <b>Guía</b>.</> },
  ];
  const P = PASOS[paso], ultimo = paso === PASOS.length - 1;
  return (
    <motion.div className="guia-velo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPaso(-1)}>
      <motion.div className="guia" role="dialog" aria-label="Guía del cuarto" onClick={e => e.stopPropagation()}
        initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: 'spring', stiffness: 170, damping: 20 }}>
        <motion.div className="guia-llave" animate={{ y: [0, -7, 0], rotate: [-4, 4, -4] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}><LlaveDibujo size={76} /></motion.div>
        <button className="cerrar-x" onClick={() => setPaso(-1)} aria-label="Cerrar la guía">✕</button>
        <AnimatePresence mode="wait">
          <motion.div key={paso} className="guia-globo" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }}>
            <p className="guia-tit">{P.t}</p>
            <div className="guia-txt">{P.x}</div>
          </motion.div>
        </AnimatePresence>
        <div className="guia-pie">
          <div className="guia-puntos" aria-hidden>{PASOS.map((_, i) => <i key={i} className={i === paso ? 'on' : ''} />)}</div>
          <div className="guia-botones">
            {paso > 0 && <button className="boton claro chico" onClick={() => setPaso(paso - 1)}>Atrás</button>}
            {ultimo ? <><button className="boton claro chico" onClick={() => setPaso(-1)}>Explorar sola/o</button><button className="boton chico" onClick={onRecorrido}>▶ Recorrido</button></>
              : <button className="boton chico" onClick={() => setPaso(paso + 1)}>{paso === 0 ? '¡Vamos!' : 'Siguiente'}</button>}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------- tocadiscos ---------- */
export function Vinilo({ i }) {
  return (
    <div className="vinilo-caja" aria-hidden="true">
      <div className="vinilo"><div className="vinilo-surcos" /><div className="vinilo-etiqueta"><span>♥</span></div></div>
      <div className="brazo" />
    </div>
  );
}

const fuente = u => /spotify\.com/.test(u) ? 'Spotify' : /youtu/.test(u) ? 'YouTube' : 'Canción';
/* nombres de las canciones con oEmbed (Spotify y YouTube lo entregan sin clave); si no responde, queda «Canción N» */
const cacheNombres = {};
function useNombre(u) {
  const [n, setN] = useState(cacheNombres[u] || null);
  useEffect(() => {
    if (cacheNombres[u] || !u) return; let vivo = true;
    const api = /spotify\.com/.test(u) ? 'https://open.spotify.com/oembed?url=' : /youtu/.test(u) ? 'https://www.youtube.com/oembed?format=json&url=' : null;
    if (!api) return;
    fetch(api + encodeURIComponent(u)).then(r => r.ok ? r.json() : null).then(j => { if (j && j.title && vivo) { cacheNombres[u] = { t: j.title, a: j.author_name || '' }; setN(cacheNombres[u]); } }).catch(() => {});
    return () => { vivo = false; };
  }, [u]);
  return n;
}
function FilaCancion({ u, k, on, onElegir }) {
  const n = useNombre(u);
  return (
    <button className={'cancion' + (on ? ' on' : '')} onClick={() => onElegir(k)} aria-current={on}>
      <span className="cancion-n">{on ? <span className="eq" aria-label="Sonando"><i /><i /><i /></span> : k + 1}</span>
      <span className="cancion-t"><b>{n ? n.t : 'Canción ' + (k + 1)}</b><small>{n && n.a ? n.a + ' · ' : ''}{fuente(u)}</small></span>
    </button>
  );
}
export function ListaCanciones({ urls, i, onElegir }) {
  return <div className="canciones" role="list">{urls.map((u, k) => <FilaCancion key={k} u={u} k={k} on={k === i} onElegir={onElegir} />)}</div>;
}

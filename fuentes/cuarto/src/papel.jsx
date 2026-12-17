/* 17 dic: materiales de la carta, compartidos por el cuarto y el editor.
   - Lacre: sello de cera con brillo (luz especular arriba a la izquierda), sombra interior y la inicial en relieve. Con «romper», tiembla y se parte en dos
     mitades con borde irregular (clip-path) que caen girando, con el sonido del chasquido.
   - bordesPapel(): máscara con el borde del papel irregular (deckled edge), siempre la misma para cada semilla. */
import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { lacre as sonidoLacre, papel as sonidoPapel } from './sonidos.js';

export function Lacre({ inicial, romper = false, chico = false, onRoto }) {
  const [roto, setRoto] = useState(false);
  useEffect(() => {
    if (!romper) return;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const a = setTimeout(() => { sonidoLacre(); setRoto(true); }, quieto ? 0 : 250);
    const b = setTimeout(() => { sonidoPapel(); onRoto && onRoto(); }, quieto ? 50 : 700);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [romper]);
  const cara = <span className="lacre-cara"><b>{(inicial || '♥').slice(0, 1).toUpperCase()}</b></span>;
  const cls = 'lacre' + (chico ? ' chico' : '');
  if (roto === 'fin') return null;
  return <span className={cls + (romper ? ' rompible' : '')} aria-hidden="true">
    {!roto ? <motion.span className="lacre-entero" animate={{ scale: [1, 1.06, 0.98, 1.04, 1], rotate: [0, -3, 3, -2, 0] }} transition={{ duration: 0.4 }}>{cara}</motion.span> : <>
      <motion.span className="lacre-mitad izq" initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }} animate={{ x: -26, y: 70, rotate: -38, opacity: 0 }} transition={{ duration: 0.75, ease: [0.55, 0, 0.9, 0.5] }}>{cara}</motion.span>
      <motion.span className="lacre-mitad der" initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }} animate={{ x: 24, y: 78, rotate: 30, opacity: 0 }} transition={{ duration: 0.8, ease: [0.55, 0, 0.9, 0.5] }}>{cara}</motion.span>
    </>}
  </span>;
}

const memo = {};
export const bordesPapel = (semilla = 7) => {
  if (memo[semilla]) return memo[semilla];
  let s = semilla; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  /* el borde se mueve poco y en pasos cortos: arriba y abajo menos (la hoja es alta y la máscara se estira) */
  const h = (a = 0.5) => (r() * a).toFixed(2), p = [];
  for (let x = 0; x <= 100; x += 1.2) p.push(`${x},${h(0.32)}`);
  for (let y = 0; y <= 100; y += 0.7) p.push(`${(100 - +h(0.7)).toFixed(2)},${y}`);
  for (let x = 100; x >= 0; x -= 1.2) p.push(`${x},${(100 - +h(0.32)).toFixed(2)}`);
  for (let y = 100; y >= 0; y -= 0.7) p.push(`${h(0.7)},${y}`);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><polygon fill='black' points='${p.join(' ')}'/></svg>`;
  return (memo[semilla] = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
};
export const estiloPapel = semilla => { const m = bordesPapel(semilla); return { WebkitMaskImage: m, maskImage: m, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' }; };

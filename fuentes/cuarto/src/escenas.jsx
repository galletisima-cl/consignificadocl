import React, { useMemo } from 'react';
import { motion } from 'motion/react';
let semilla = 29;
const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
/* ---------- escenas ilustradas ---------- */
const desenfoque = (id, s) => <filter id={id} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={s} /></filter>;
export function Playa() {
  return (
    <svg viewBox="0 0 300 240" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="pc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a1f5c" /><stop offset=".45" stopColor="#c8557a" /><stop offset=".8" stopColor="#ff9e6b" /><stop offset="1" stopColor="#ffd6a0" /></linearGradient>
        <linearGradient id="pm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f09a84" /><stop offset=".35" stopColor="#8a5e8e" /><stop offset="1" stopColor="#2c2a55" /></linearGradient>
        <linearGradient id="pa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c99282" /><stop offset="1" stopColor="#6d4250" /></linearGradient>
        <radialGradient id="ps"><stop offset="0" stopColor="#fff6d8" /><stop offset=".3" stopColor="#ffd27a" stopOpacity=".9" /><stop offset="1" stopColor="#ff9e6b" stopOpacity="0" /></radialGradient>
        {desenfoque('pb1', 1.2)}{desenfoque('pb4', 5)}
      </defs>
      <rect width="300" height="152" fill="url(#pc)" />
      <g filter="url(#pb4)" opacity=".7"><ellipse cx="80" cy="60" rx="60" ry="9" fill="#f6a3a8" /><ellipse cx="230" cy="40" rx="70" ry="8" fill="#e07d98" /><ellipse cx="150" cy="95" rx="90" ry="6" fill="#ffc29a" /></g>
      <circle cx="196" cy="140" r="78" fill="url(#ps)" />
      <circle cx="196" cy="146" r="17" fill="#fff4d0" />
      <rect y="148" width="300" height="60" fill="url(#pm)" />
      <g filter="url(#pb1)" fill="#ffe0aa">{[0, 1, 2, 3, 4, 5, 6, 7].map(i => <rect key={i} x={196 - (26 - i * 3) / 2} y={152 + i * 6} width={26 - i * 3} height="2" opacity={0.9 - i * 0.1} />)}</g>
      <g stroke="#ffd0b8" strokeOpacity=".35" fill="none" strokeWidth=".8"><path d="M0 170q40-4 80 0t80 0" /><path d="M140 182q40-4 80 0t80 0" /><path d="M20 194q40-3 80 0t80 0" /></g>
      <path d="M0 204q80-14 160-6t140-4V240H0Z" fill="url(#pa)" />
      <path d="M0 205q80-14 160-6t140-4" stroke="#ffd6c0" strokeOpacity=".5" fill="none" />
      <g fill="#2a1328"><circle cx="112" cy="176" r="4.2" /><path d="M107 181q5-3 10 0l1 21h-12Z" /><circle cx="124" cy="174" r="4.6" /><path d="M118 180q6-3 12 0l1 23h-14Z" /><path d="M116 189l3 1" stroke="#2a1328" strokeWidth="2.4" strokeLinecap="round" /></g>
      <g stroke="#3a1f3c" strokeWidth="1.1" fill="none" strokeLinecap="round"><path d="M60 70q4-4 8 0q4-4 8 0" /><path d="M84 58q3-3 6 0q3-3 6 0" /></g>
    </svg>
  );
}
export function Fogata() {
  const est = useMemo(() => Array.from({ length: 90 }, () => ({ x: rnd() * 300, y: rnd() * 150, r: rnd() * 1.1 + 0.2, o: 0.4 + rnd() * 0.6 })), []);
  return (
    <svg viewBox="0 0 300 240" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="fc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#070a24" /><stop offset=".6" stopColor="#2b1b4f" /><stop offset="1" stopColor="#6a3560" /></linearGradient>
        <radialGradient id="ft" cx="50%" cy="85%" r="70%"><stop offset="0" stopColor="#fff0b8" /><stop offset=".4" stopColor="#ffb352" /><stop offset="1" stopColor="#c8582e" /></radialGradient>
        <radialGradient id="fg"><stop offset="0" stopColor="#ffb352" stopOpacity=".8" /><stop offset="1" stopColor="#ff7a2e" stopOpacity="0" /></radialGradient>
        {desenfoque('fb6', 7)}
      </defs>
      <rect width="300" height="240" fill="url(#fc)" />
      <ellipse cx="150" cy="70" rx="170" ry="16" transform="rotate(-24 150 70)" fill="#cbb8ff" opacity=".22" filter="url(#fb6)" />
      {est.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />)}
      <path d="M210 30l40 16" stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity=".7" />
      <path d="M0 160l50-34 40 22 50-40 60 38 40-26 60 30V240H0Z" fill="#20173b" />
      <path d="M0 186l70-24 60 16 80-22 90 26V240H0Z" fill="#140f26" />
      <circle cx="196" cy="200" r="60" fill="url(#fg)" />
      <path d="M120 206l34-52 34 52Z" fill="#3a2450" />
      <path d="M130 206l24-38 24 38Z" fill="url(#ft)" />
      <path d="M154 168v38" stroke="#3a2450" strokeWidth="1.5" />
      <g transform="translate(200 206)"><path d="M-8 0c0-10 6-12 4-22 7 6 12 14 8 22Z" fill="#ffb352" /><path d="M-4 0c0-6 3-8 3-14 4 5 6 9 3 14Z" fill="#fff0b8" /></g>
      <path d="M0 212q150-12 300 0V240H0Z" fill="#0c0818" />
    </svg>
  );
}
export function Ventana() {
  const luz = useMemo(() => Array.from({ length: 34 }, () => ({ x: rnd() * 300, y: 40 + rnd() * 150, r: 6 + rnd() * 16, c: ['#ffcf7a', '#ff8fa3', '#ffe8b0', '#8fc4ff'][Math.floor(rnd() * 4)] })), []);
  const gotas = useMemo(() => Array.from({ length: 40 }, () => ({ x: 16 + rnd() * 268, y: 14 + rnd() * 170, r: 1 + rnd() * 2.4 })), []);
  return (
    <svg viewBox="0 0 300 240" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="vc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b2147" /><stop offset="1" stopColor="#4b2a4f" /></linearGradient>
        <linearGradient id="vm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a5a3c" /><stop offset="1" stopColor="#4a2c1d" /></linearGradient>
        <linearGradient id="vt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f3e6d8" /><stop offset=".6" stopColor="#d9c3ad" /><stop offset="1" stopColor="#a88d74" /></linearGradient>
        <linearGradient id="vt2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#e07a5f" /><stop offset=".6" stopColor="#b4533f" /><stop offset="1" stopColor="#7a3328" /></linearGradient>
        <radialGradient id="vl" cx="0%" cy="100%" r="90%"><stop offset="0" stopColor="#ffc06b" stopOpacity=".55" /><stop offset="1" stopColor="#ffc06b" stopOpacity="0" /></radialGradient>
        {desenfoque('vb5', 5)}{desenfoque('vb3', 3)}
      </defs>
      <rect width="300" height="240" fill="url(#vc)" />
      <g filter="url(#vb5)">{luz.map((l, i) => <circle key={i} cx={l.x} cy={l.y} r={l.r} fill={l.c} opacity=".55" />)}</g>
      {gotas.map((g, i) => <g key={i}><ellipse cx={g.x} cy={g.y} rx={g.r} ry={g.r * 1.3} fill="#fff" opacity=".18" /><circle cx={g.x - g.r * 0.3} cy={g.y - g.r * 0.4} r={g.r * 0.35} fill="#fff" opacity=".7" /></g>)}
      <path d="M0 0h300v240H0Z M12 10v178h276V10Z" fill="#2b1810" fillRule="evenodd" />
      <rect x="146" y="10" width="8" height="178" fill="#2b1810" /><rect x="12" y="95" width="276" height="6" fill="#2b1810" />
      <rect y="188" width="300" height="52" fill="url(#vm)" />
      <rect y="188" width="300" height="3" fill="#b88660" opacity=".7" />
      <g transform="translate(92 150)"><path d="M0 0h34l-3 38H3Z" fill="url(#vt)" /><path d="M34 8c12 0 12 18 0 18" stroke="#d9c3ad" strokeWidth="4" fill="none" /><ellipse cx="17" cy="1" rx="17" ry="3.5" fill="#5a3320" /></g>
      <g transform="translate(168 154)"><path d="M0 0h30l-3 34H3Z" fill="url(#vt2)" /><path d="M30 7c11 0 11 16 0 16" stroke="#b4533f" strokeWidth="4" fill="none" /><ellipse cx="15" cy="1" rx="15" ry="3.2" fill="#5a3320" /></g>
      <g filter="url(#vb3)" stroke="#fff" strokeOpacity=".5" strokeWidth="3" fill="none" strokeLinecap="round">
        <motion.path d="M104 144c-6-10 6-16 0-28" animate={{ y: [0, -6, 0], opacity: [0.6, 0.2, 0.6] }} transition={{ duration: 3, repeat: Infinity }} />
        <motion.path d="M182 148c6-10-6-16 0-26" animate={{ y: [0, -6, 0], opacity: [0.2, 0.6, 0.2] }} transition={{ duration: 3.4, repeat: Infinity }} />
      </g>
      <rect width="300" height="240" fill="url(#vl)" />
    </svg>
  );
}
export function Lago() {
  const pinos = [[14, 200, 1.2], [36, 206, 0.9], [262, 202, 1.1], [286, 208, 1.3]];
  const montes = (
    <>
      <path d="M0 120l50-40 40 26 60-52 60 46 40-24 50 34v12H0Z" fill="#c09ab8" />
      <path d="M0 132l70-30 50 22 70-36 60 30 50-14v28H0Z" fill="#8a6f9c" />
    </>
  );
  return (
    <svg viewBox="0 0 300 240" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="lc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fa0d8" /><stop offset=".55" stopColor="#f4c0c2" /><stop offset="1" stopColor="#ffdcb2" /></linearGradient>
        <linearGradient id="la" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f1c3c6" /><stop offset="1" stopColor="#6c5a8f" /></linearGradient>
        {desenfoque('lb2', 2)}{desenfoque('lb6', 6)}
      </defs>
      <rect width="300" height="132" fill="url(#lc)" />
      <circle cx="210" cy="104" r="14" fill="#fff4dc" opacity=".95" />
      <circle cx="210" cy="104" r="34" fill="#fff4dc" opacity=".25" filter="url(#lb6)" />
      {montes}
      <rect y="132" width="300" height="108" fill="url(#la)" />
      <g transform="matrix(1 0 0 -1 0 264)" opacity=".42" filter="url(#lb2)">{montes}</g>
      <g filter="url(#lb6)" fill="#fff" opacity=".55"><ellipse cx="70" cy="128" rx="90" ry="7" /><ellipse cx="240" cy="134" rx="80" ry="6" /></g>
      <g stroke="#fff" strokeOpacity=".3" strokeWidth=".8"><path d="M40 160h60M150 172h80M60 190h50" /></g>
      {pinos.map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`} fill="#2c2440">
          <path d="M0-70l12 22H5l14 22H7l16 26H-23l16-26H-19l14-22h-7Z" /><rect x="-2" y="0" width="4" height="10" />
        </g>
      ))}
      <path d="M0 226q150-10 300 0V240H0Z" fill="#2c2440" />
    </svg>
  );
}


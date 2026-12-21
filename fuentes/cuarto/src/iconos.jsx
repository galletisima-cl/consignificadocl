/* Íconos de línea propios (24×24, trazo 1.75, puntas redondas). Reemplazan a los emojis del editor
   para que todos tengan el mismo trazo, peso y color (currentColor). */
const P = {
  arbol: <><path d="M12 3 7 9.5h3L5.5 15.5H11V20h2v-4.5h5.5L14 9.5h3z" /></>,
  sol: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
  el: <><path d="M8 8.5a4 4 0 0 1 8 0c0 2.6-1.7 4.5-4 4.5s-4-1.900-4-4.500z" /><path d="M8 8c2.500.3 4.500-.5 5.500-2 .6 1 1.400 1.600 2.500 1.900M5 20.500c.4-3.500 3-5.500 7-5.500s6.600 2 7 5.500" /></>,
  ella: <><path d="M8.500 9a3.500 3.500 0 0 1 7 0c0 2.400-1.500 4.200-3.500 4.200S8.500 11.400 8.500 9z" /><path d="M8 14.500C6 13 6.300 10.500 6.500 8.500 6.800 5.300 9 3.500 12 3.500s5.200 1.800 5.500 5c.2 2 .5 4.500-1.500 6M5 20.500c.4-3 3-4.700 7-4.700s6.600 1.700 7 4.700" /></>,
  nada: <><circle cx="12" cy="12" r="8.5" /><path d="m6 18 12-12" /></>,
  reloj: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /><path d="M12 4.6v.4M19.4 12h-.4M12 19.4V19M4.6 12h.4" /></>,
  carta: <><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /><circle cx="12" cy="14.2" r="1.6" /></>,
  cuadro: <><rect x="3.5" y="4" width="17" height="16" rx="1.5" /><rect x="6.5" y="7" width="11" height="10" rx=".5" /><path d="m7 15.5 3-3 2.2 2.2L14 13l3 3" /><circle cx="14.6" cy="9.6" r="1" /></>,
  libros: <><path d="M5 4.5h3v15H5z" /><path d="M8 4.5h3v15H8z" /><path d="m13.2 5.3 2.9-.8 3.9 14.5-2.9.8z" /><path d="M4 19.5h16" /></>,
  disco: <><circle cx="11" cy="12.5" r="7.5" /><circle cx="11" cy="12.5" r="2" /><path d="M18.5 4.5 15 9.5" /><circle cx="19" cy="4" r="1" /></>,
  radio: <><rect x="2.5" y="8" width="19" height="11" rx="2" /><path d="M6 8 14 4" /><circle cx="8" cy="13.5" r="2.5" /><circle cx="16" cy="13.5" r="2.5" /><path d="M11 13.5h2" /></>,
  tv: <><rect x="3" y="6.5" width="18" height="12" rx="2" /><path d="m9 3 3 3.5L15 3" /><path d="m10.5 10 4 2.5-4 2.5z" /><path d="M7 21h10" /></>,
  telescopio: <><path d="m3.5 12.5 14-5.5 1.5 3.8-14 5.5z" /><path d="m17.5 7 2.8-1.1 1.2 3-2.8 1.1" /><path d="M11.5 14.5 9 21M12.5 14.2 15.5 21" /></>,
  ola: <><path d="M5 21V10a7 7 0 0 1 14 0v11z" /><path d="M5 15.5c1.4 0 1.4-1 2.8-1s1.4 1 2.8 1 1.4-1 2.8-1 1.4 1 2.8 1 1.4-1 2.8-1" /><path d="M12 3v18" /></>,
  corazon: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />,
  calendario: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 9.5h17" /><path d="M8 3v4M16 3v4" /><path d="M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01" /></>,
  consola: <><rect x="6" y="2.5" width="12" height="19" rx="2" /><rect x="8.5" y="5" width="7" height="6" rx=".5" /><path d="M9.5 15v3M8 16.5h3" /><circle cx="15" cy="15.5" r=".6" /><circle cx="14" cy="17.5" r=".6" /></>,
  enlace: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5" /><path d="M12 7.6v.1" strokeWidth="2.4" /></>,
  persona: <><circle cx="12" cy="8" r="3.8" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  amor: <><path d="M10.5 19s-6.5-4-6.5-8.8A3.7 3.7 0 0 1 10.5 8a3.7 3.7 0 0 1 6.5 2.2" /><path d="m13 15 8-8" /><path d="M17 7h4v4" /><path d="m13 15-2 .5.5-2" /></>,
  casa: <><path d="M3.5 11 12 4l8.5 7" /><path d="M5.5 9.5V20h13V9.5" /><path d="M12 17.5s-3-1.8-3-3.9a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 2.1-3 3.9-3 3.9z" /></>,
  amistad: <><circle cx="8" cy="8" r="3" /><circle cx="16.5" cy="8.5" r="2.6" /><path d="M2.5 19.5a5.5 5.5 0 0 1 11 0" /><path d="M14 14.4a4.6 4.6 0 0 1 7.5 3.6" /></>,
  ojo: <><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  'ojo-no': <><path d="M10.6 5.6A9.6 9.6 0 0 1 12 5.5C18.4 5.5 22 12 22 12a17 17 0 0 1-2.6 3.4M6.1 6.9C3.4 8.6 2 12 2 12s3.6 6.5 10 6.5a9.5 9.5 0 0 0 4.5-1.1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /><path d="m3 3 18 18" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  flecha: <path d="m6 9 6 6 6-6" />,
  limpiar: <><path d="M15.5 3 12 9.6" /><path d="M9.2 8.6l5.6 2.9-1.2 2.4c-1 2-2.8 3.5-4.9 4.3l-3.9 1.4.9-4c.5-2.1 1.6-4 3.3-5.3z" /><path d="M8.4 15.2 6.8 18M11.3 15.6l-1.1 2.6" /></>,
  regalo: <><rect x="3.5" y="9" width="17" height="4" rx="1" /><path d="M5 13v7.5h14V13" /><path d="M12 9v11.5" /><path d="M12 9S10.5 4 8 4.5 7 8.5 12 9zM12 9s1.5-5 4-4.5S17 8.5 12 9z" /></>,
  candado: <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /><path d="M12 14.5v2.5" /></>,
  llave: <><circle cx="8" cy="14" r="4.5" /><path d="m11.2 10.8 8.3-8.3" /><path d="m17 5 2.5 2.5M14.5 7.5l2 2" /></>,
  nfc: <><rect x="6.5" y="2.5" width="11" height="19" rx="2.2" /><path d="M11 18.5h2" /><path d="M10 9.2a3 3 0 0 1 0 4.6M12.3 7.6a5.3 5.3 0 0 1 0 7.8" /></>,
  movil: <><rect x="6.5" y="2.5" width="11" height="19" rx="2.2" /><path d="M11 18.5h2" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0" /><path d="M12 17.5V21" /></>,
  girar: <><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8" /><path d="M4 3.5V8h4.5" /><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16" /><path d="M20 20.5V16h-4.5" /></>,
  camara: <><rect x="2.5" y="6.5" width="13" height="11" rx="2" /><path d="m15.5 10.5 6-3.5v10l-6-3.5" /></>,
  subir: <><path d="M12 15V4" /><path d="m7.5 8.5 4.5-4.5 4.5 4.5" /><path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" /></>,
  idea: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z" /></>,
  vista: <><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
};
export function Ico({ n, t = 22, className = '', ...r }) {
  return (
    <svg className={'ico ' + className} width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...r}>
      {P[n] || null}
    </svg>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

/* ---------- Cabina telefónica: quien recibe le responde a quien regala con una carta, un mensaje de voz o una foto.
   Quien regala (G.soy === 'de') ve aquí lo que le llegó. Todo pasa por /api/regalo {accion: "cabina"}. ---------- */

/* plantillas de carta según el tipo de regalo; {de} se cambia por el nombre de quien regala */
const PLANTILLAS = {
  amor: [
    ['gracias', 'Gracias', '{de}:\n\nRecorrí cada rincón de este regalo y todavía tengo una sonrisa que no se me quita. Gracias por el tiempo, por cada detalle y por pensar en mí así.\n\nLo que más me gustó fue '],
    ['recuerdo', 'Mi recuerdo favorito', '{de}:\n\nDe todo lo que hemos vivido, hay un momento que vuelvo a mirar en mi cabeza una y otra vez: '],
    ['siento', 'Lo que siento', '{de}:\n\nA veces no te lo digo tanto como debería, así que te lo escribo: '],
    ['promesa', 'Una promesa', '{de}:\n\nTe prometo que '],
    ['cita', 'Nuestra próxima cita', '{de}:\n\nTengo una idea para nuestra próxima salida: '],
  ],
  familia: [
    ['gracias', 'Gracias', '{de}:\n\nRecorrí cada rincón de este regalo y me emocioné más de una vez. Gracias por todo lo que haces por mí.\n\nLo que más me gustó fue '],
    ['recuerdo', 'Un recuerdo nuestro', '{de}:\n\nHay un recuerdo contigo que guardo como un tesoro: '],
    ['admiro', 'Lo que admiro de ti', '{de}:\n\nNo siempre te lo digo, pero admiro mucho que '],
    ['abrazo', 'Un abrazo largo', '{de}:\n\nTe mando un abrazo de esos largos, de los que no se sueltan rápido. '],
  ],
  amistad: [
    ['gracias', 'Gracias', '{de}:\n\nRecorrí cada rincón de este regalo y me reí, me emocioné y me acordé de tantas cosas. Gracias por ser como eres.\n\nLo que más me gustó fue '],
    ['anecdota', 'Nuestra mejor anécdota', '{de}:\n\n¿Te acuerdas de cuando '],
    ['plan', 'Nuestro próximo plan', '{de}:\n\nPropongo que nuestro próximo panorama sea '],
    ['siempre', 'Para que no se te olvide', '{de}:\n\nPara que no se te olvide nunca: '],
  ],
};
const LIBRE = ['libre', 'Hoja en blanco', '{de}:\n\n'];

const api = async body => {
  const r = await fetch('/api/regalo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'No se pudo enviar. Revisa tu conexión.');
  return j;
};
/* este celular, si tiene los avisos activados, no se avisa a sí mismo */
const miEndpoint = async () => {
  try {
    if (!navigator.serviceWorker) return '';
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(ok => setTimeout(() => ok(null), 800))]);
    const sub = reg && reg.pushManager && await reg.pushManager.getSubscription();
    return sub ? sub.endpoint : '';
  } catch (e) { return ''; }
};
/* la foto se achica en el celular (máx. 1600 px, WebP o JPEG) antes de subirla */
const comprimir = file => new Promise((ok, mal) => {
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src);
    const tipo = c.toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
    c.toBlob(b => b ? ok({ blob: b, tipo }) : mal(new Error('No se pudo leer la foto')), tipo, 0.85);
  };
  img.onerror = () => mal(new Error('No se pudo leer esa foto. Prueba con otra.'));
  img.src = URL.createObjectURL(file);
});

const QUE = { carta: 'Tu carta', voz: 'Tu mensaje de voz', foto: 'Tu foto' };
const ICONO = { carta: '✉️', voz: '🎙️', foto: '📷' };
const hora = t => new Date(t).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function Cabina({ G, onCerrar }) {
  return G.soy === 'de' ? <Bandeja G={G} onCerrar={onCerrar} /> : <Enviar G={G} onCerrar={onCerrar} />;
}

/* ---------- quien recibe: elige qué mandar ---------- */
function Enviar({ G, onCerrar }) {
  const [vista, setVista] = useState('menu');
  const [enviados, setEnviados] = useState(null);
  const [listo, setListo] = useState('');
  const real = !!G.slug && !G.vista;
  useEffect(() => { if (real) api({ accion: 'cabina', op: 'leer', r: G.slug, s: G.ses }).then(j => setEnviados(j)).catch(() => {}); }, []);
  const lleno = enviados && enviados.n >= enviados.max;
  /* envía de verdad (o simula en la muestra y la vista previa del editor) */
  const enviar = async (k, extra) => {
    if (!real) { await new Promise(ok => setTimeout(ok, 700)); setListo(k); setVista('listo'); return; }
    let ruta = '';
    if (extra.blob) {
      const tipo = extra.tipo.split(';')[0];
      const s = await api({ accion: 'cabina', op: 'subir', r: G.slug, s: G.ses, clase: k, tipo, bytes: extra.blob.size });
      const put = await fetch(s.subida, { method: 'PUT', headers: { 'Content-Type': tipo, 'x-upsert': 'false' }, body: extra.blob });
      if (!put.ok) throw new Error('La subida falló (' + put.status + '). Intenta otra vez.');
      ruta = s.ruta;
    }
    const j = await api({ accion: 'cabina', op: 'enviar', r: G.slug, s: G.ses, k, t: extra.t || '', pl: extra.pl || '', ruta, ep: await miEndpoint() });
    setEnviados(e => ({ ...(e || { max: 30 }), n: j.n })); setListo(k); setVista('listo');
  };
  return (
    <div className="cabina-hoja" onClick={e => e.stopPropagation()}>
      <div className="cabina-letrero"><span>TELÉFONO</span></div>
      <AnimatePresence mode="wait">
        <motion.div key={vista} className="cabina-cuerpo" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }}>
          {vista === 'menu' && <>
            <p className="saludo">Llámale a {G.de || 'quien te regaló'}</p>
            <p>Desde aquí le puedes responder. Elige qué le quieres mandar:</p>
            {lleno ? <p className="error">Ya mandaste {enviados.n} mensajes, el máximo de la cabina.</p> : (
              <div className="cabina-opciones">
                <button className="cabina-op" onClick={() => setVista('carta')}><span>✉️</span><b>Una carta</b><small>Con plantillas para partir</small></button>
                <button className="cabina-op" onClick={() => setVista('voz')}><span>🎙️</span><b>Un mensaje de voz</b><small>Hasta 90 segundos</small></button>
                <button className="cabina-op" onClick={() => setVista('foto')}><span>📷</span><b>Una foto</b><small>Para regalársela</small></button>
              </div>)}
            {enviados && enviados.n > 0 && <p className="nota-chica">Ya le mandaste {enviados.n} {enviados.n === 1 ? 'mensaje' : 'mensajes'} desde aquí.</p>}
            {!real && <p className="nota-chica">Esto es una muestra: en el regalo, lo que mandes le llega a quien regala.</p>}
            <button className="boton claro" onClick={onCerrar}>Colgar</button>
          </>}
          {vista === 'carta' && <Carta G={G} onVolver={() => setVista('menu')} onEnviar={enviar} />}
          {vista === 'voz' && <Voz onVolver={() => setVista('menu')} onEnviar={enviar} />}
          {vista === 'foto' && <Foto onVolver={() => setVista('menu')} onEnviar={enviar} />}
          {vista === 'listo' && <div className="cabina-listo">
            <motion.div className="cabina-sello" initial={{ scale: 0.3, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 12 }}>{ICONO[listo]}</motion.div>
            <p className="saludo">¡Enviado!</p>
            <p>{QUE[listo]} ya le llegó a {G.de || 'quien te regaló'}{real ? '. Si tiene los avisos activados, le llega una notificación.' : ' (en la muestra no se envía).'}</p>
            <div className="fila-sec centro"><button className="boton" onClick={() => setVista('menu')}>Mandar otra cosa</button><button className="boton claro" onClick={onCerrar}>Colgar</button></div>
          </div>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function BotonEnviar({ listo, onClick, texto = 'Enviar' }) {
  const [estado, setEstado] = useState(''); const [error, setError] = useState('');
  const ir = async () => { if (estado) return; setError(''); setEstado('enviando'); try { await onClick(); } catch (e) { setError(e.message || 'No se pudo enviar'); setEstado(''); } };
  return <>{error && <p className="error">{error}</p>}<button className="boton" disabled={!listo || !!estado} onClick={ir}>{estado ? 'Enviando…' : texto}</button></>;
}

function Carta({ G, onVolver, onEnviar }) {
  const lista = [...(PLANTILLAS[G.tipo] || PLANTILLAS.amor), LIBRE];
  const [pl, setPl] = useState(''); const [t, setT] = useState('');
  const area = useRef(null);
  const elegir = ([id, , txt]) => { setPl(id); const v = txt.replace('{de}', G.de || 'Hola'); setT(v); setTimeout(() => { const a = area.current; if (a) { a.focus(); a.setSelectionRange(v.length, v.length); } }, 60); };
  return <>
    <p className="saludo">Una carta</p>
    <p className="nota-chica">Parte con una plantilla y termínala con tus palabras:</p>
    <div className="cabina-plantillas">{lista.map(p => <button key={p[0]} className={'chip-pl' + (pl === p[0] ? ' on' : '')} onClick={() => elegir(p)}>{p[1]}</button>)}</div>
    <textarea ref={area} className="cabina-carta" value={t} maxLength={3000} placeholder={(G.de || 'Hola') + ':\n\nEscribe aquí tu carta…'} onChange={e => setT(e.target.value)} rows={9} />
    <p className="contador-chico">{t.length} / 3000</p>
    <BotonEnviar listo={t.trim().length > 8} onClick={() => onEnviar('carta', { t: t.trim(), pl })} texto="Enviar carta" />
    <button className="enlace" onClick={onVolver}>← Volver</button>
  </>;
}

function Voz({ onVolver, onEnviar }) {
  const [estado, setEstado] = useState('inicio'); const [seg, setSeg] = useState(0); const [error, setError] = useState('');
  const [toma, setToma] = useState(null); /* { blob, tipo, url } */
  const rec = useRef(null), partes = useRef([]), reloj = useRef(null);
  useEffect(() => () => { clearInterval(reloj.current); if (rec.current && rec.current.state !== 'inactive') rec.current.stop(); }, []);
  const empezar = async () => {
    setError(''); setToma(null);
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      const tipo = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
      const r = new MediaRecorder(st, tipo ? { mimeType: tipo } : undefined);
      partes.current = [];
      r.ondataavailable = e => e.data.size && partes.current.push(e.data);
      r.onstop = () => { st.getTracks().forEach(t => t.stop()); clearInterval(reloj.current); const tp = r.mimeType || tipo || 'audio/mp4'; const blob = new Blob(partes.current, { type: tp }); setToma({ blob, tipo: tp, url: URL.createObjectURL(blob) }); setEstado('inicio'); };
      r.start(); rec.current = r; setEstado('grabando'); setSeg(0);
      reloj.current = setInterval(() => setSeg(s => { if (s + 1 >= 90 && r.state !== 'inactive') r.stop(); return s + 1; }), 1000);
    } catch (e) { setError('No se pudo usar el micrófono. Revisa el permiso del navegador o sube un audio.'); }
  };
  const parar = () => rec.current && rec.current.state !== 'inactive' && rec.current.stop();
  const subir = e => { const f = e.target.files[0]; if (!f) return; if (!/^audio\//.test(f.type)) { setError('Ese archivo no es un audio.'); return; } setToma({ blob: f, tipo: f.type, url: URL.createObjectURL(f) }); };
  return <>
    <p className="saludo">Un mensaje de voz</p>
    <p className="nota-chica">Habla cerca del celular. Puedes escucharlo antes de enviarlo.</p>
    <div className="cabina-voz">
      {estado === 'grabando'
        ? <button className="boton grabando" onClick={parar}><span className="punto-rec" /> Detener · {Math.floor(seg / 60)}:{String(seg % 60).padStart(2, '0')}</button>
        : <button className="boton" onClick={empezar}>{toma ? 'Grabar de nuevo' : 'Grabar'}</button>}
      {toma && estado !== 'grabando' && <audio className="cabina-audio" src={toma.url} controls />}
      <label className="enlace">Subir un audio<input type="file" accept="audio/*" hidden onChange={subir} /></label>
    </div>
    {error && <p className="error">{error}</p>}
    <BotonEnviar listo={!!toma && estado !== 'grabando'} onClick={() => onEnviar('voz', toma)} texto="Enviar mensaje" />
    <button className="enlace" onClick={onVolver}>← Volver</button>
  </>;
}

function Foto({ onVolver, onEnviar }) {
  const [foto, setFoto] = useState(null); /* { blob, tipo, url } */ const [cap, setCap] = useState(''); const [error, setError] = useState('');
  const elegir = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; setError(''); try { const c = await comprimir(f); setFoto({ ...c, url: URL.createObjectURL(c.blob) }); } catch (err) { setError(err.message); } };
  return <>
    <p className="saludo">Una foto</p>
    <label className={'cabina-foto' + (foto ? ' con' : '')}>
      {foto ? <motion.img src={foto.url} alt="Tu foto" initial={{ opacity: 0, rotate: -4, scale: 0.9 }} animate={{ opacity: 1, rotate: -2, scale: 1 }} /> : <span>📷<br />Elegir o sacar una foto</span>}
      <input type="file" accept="image/*" hidden onChange={elegir} />
    </label>
    {foto && <input className="cabina-pie" value={cap} maxLength={140} onChange={e => setCap(e.target.value)} placeholder="Escribe algo para acompañarla (opcional)" />}
    {error && <p className="error">{error}</p>}
    <BotonEnviar listo={!!foto} onClick={() => onEnviar('foto', { ...foto, t: cap.trim() })} texto="Regalar esta foto" />
    <button className="enlace" onClick={onVolver}>← Volver</button>
  </>;
}

/* ---------- quien regala: lo que le llegó ---------- */
function Bandeja({ G, onCerrar }) {
  const [j, setJ] = useState(null); const [error, setError] = useState(''); const [ver, setVer] = useState(null);
  useEffect(() => {
    if (!G.slug || G.vista) { setJ({ items: [] }); return; }
    api({ accion: 'cabina', op: 'leer', r: G.slug, s: G.ses }).then(r => { setJ(r); if (r.items && r.items.some(x => !x.visto)) api({ accion: 'cabina', op: 'visto', r: G.slug, s: G.ses }).catch(() => {}); })
      .catch(e => setError(e.message));
  }, []);
  const it = ver && j && j.items.find(x => x.id === ver);
  return (
    <div className="cabina-hoja" onClick={e => e.stopPropagation()}>
      <div className="cabina-letrero"><span>TELÉFONO</span></div>
      <div className="cabina-cuerpo">
        {it ? <>
          <p className="nota-chica">{ICONO[it.k]} {hora(it.at)}</p>
          {it.k === 'carta' && <p className="manuscrita cabina-leer">{it.t}</p>}
          {it.k === 'voz' && <audio className="cabina-audio" src={it.url} controls autoPlay />}
          {it.k === 'foto' && <><img className="cabina-foto-ver" src={it.url} alt="" />{it.t && <p className="manuscrita">{it.t}</p>}</>}
          <p className="firma">{G.para}</p>
          <button className="enlace" onClick={() => setVer(null)}>← Todos los mensajes</button>
        </> : <>
          <p className="saludo">Mensajes de {G.para || 'quien recibió'}</p>
          {error && <p className="error">{error}</p>}
          {!j && !error && <p className="nota-chica">Buscando mensajes…</p>}
          {j && !j.items.length && <p>Todavía no hay mensajes. Cuando {G.para || 'quien recibe'} termine la estación del corazón, podrá responderte desde esta cabina con una carta, un mensaje de voz o una foto.</p>}
          {j && j.items.length > 0 && <div className="cabina-lista">{j.items.map(x => (
            <button key={x.id} className="item-mas" onClick={() => setVer(x.id)}>
              <span>{ICONO[x.k]}</span><b>{x.k === 'carta' ? (x.t.split('\n').filter(Boolean).slice(1).join(' ') || x.t).slice(0, 48) + '…' : x.k === 'voz' ? 'Mensaje de voz' : x.t || 'Una foto para ti'}</b>
              {!x.visto ? <small>Nuevo</small> : <small className="gris">{hora(x.at)}</small>}
            </button>))}</div>}
        </>}
        <button className="boton claro" onClick={onCerrar}>Colgar</button>
      </div>
    </div>
  );
}

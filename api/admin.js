// Panel de administración de ConSignificado (/panelprincipal). Todo pide la clave ADMIN_KEY (la misma del panel de tarjetas).
//   POST {key, op:"entrar"}                         → comprueba la clave
//   POST {key, op:"clientes"}                       → resumen de todos los regalos (sin contraseñas ni datos de pago sensibles)
//   POST {key, op:"cliente", codigo}                → todo lo de un regalo: opciones elegidas, contenido, juegos, cabina, pagos
//   POST {key, op:"tarjetas"}                       → tarjetas NFC (tabla amor_tarjetas) para la vista de envíos
//   POST {key, op:"activar", codigo, nota?}         → activa sin cobro (cortesía, transferencia…): queda como pago manual de $0
//   POST {key, op:"habilitar", codigo, off}         → deshabilita (off:true) o vuelve a habilitar el regalo
//   POST {key, op:"despacho", codigo, estado, empresa?, seguimiento?, url?} → estado del envío del gadget (pendiente, preparando, enviado, entregado, cancelado)
//   POST {key, op:"quitarClavePara", codigo}        → quita la contraseña que puso quien recibe (si la olvidó)
//   POST {key, op:"resenas"}                        → reseñas de la portada (tabla amor_resenas); si no existe la tabla: {resenas:[], sinTabla:true}
//   POST {key, op:"resenaGuardar", id?, nombre, ocasion, texto, estrellas, visible, orden} → crea (sin id) o edita una reseña
//   POST {key, op:"resenaBorrar", id}               → borra una reseña
const crypto = require("crypto");
const W = require("./_webpay");
const { db, cambiar, ESTADOS_DESPACHO } = require("./regalo").interno;

const URL_ = String(process.env.SUPABASE_URL || "").trim().replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
const BASE = URL_ + "/storage/v1/object/public/amor/";
const ADMIN = String(process.env.ADMIN_KEY || "");
const ESTACIONES = ["carta", "cuadro", "librero", "disco", "radio", "tv", "telescopio", "reloj", "calendario", "consola", "ventana", "corazon"];
const slugOk = r => String(r || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 60);
const corta = (status, error) => ({ status, j: { error } });

function adminOk(k) {
  if (!ADMIN) return false;
  const a = crypto.createHash("sha256").update(String(k || "")).digest(), b = crypto.createHash("sha256").update(ADMIN).digest();
  return crypto.timingSafeEqual(a, b);
}

/* Solo lo que sirve para atender al cliente: nunca hashes de contraseñas ni tokens de Webpay */
function priv(p) {
  p = p || {};
  const pagos = (Array.isArray(p.pagos) ? p.pagos : []).map(x => ({ buyOrder: x.buyOrder, monto: x.monto, codigo: x.codigo || "", at: x.at, estado: x.estado, respuesta: x.respuesta == null ? null : x.respuesta, motivo: x.motivo || "", tipoPago: x.tipoPago || "" }));
  return { email: p.email || "", registrado: p.registrado || null, plan: p.plan || "", terminos: p.terminos || "", off: !!p.off,
    pago: p.pago || null, pagos, paraClave: !!p.passPara, emailPara: p.emailPara || "", envio: p.envio || null, despacho: p.despacho || null };
}

/* En qué va el regalo (columna "Envío"): armando → por activar → activo (listo para enviar) → abierto → juegos */
function etapa(d, pv) {
  if (pv.off) return "deshabilitado";
  if (W.porPagar(d)) return "por-activar";
  const ab = d._abierto;
  if (ab && ab.juegos) return "juegos";
  if (ab) return "abierto";
  return "activo";
}

const largo = x => Array.isArray(x) ? x.length : 0;

function resumen(row) {
  const d = row.datos || {}, pv = priv(d._priv), cab = Array.isArray(d._cabina) ? d._cabina : [];
  const apagadas = (Array.isArray(d.apagadas) ? d.apagadas : []).filter(x => ESTACIONES.includes(x));
  return {
    codigo: row.slug, creado: row.created_at, editado: row.updated_at, peso: row.peso || 0,
    de: d.de || "", para: d.para || "", tipo: d.tipo || "amor", rolDe: d.rolDe || "", rolPara: d.rolPara || "",
    tema: d.tema || "", temporada: d.temporada || "", telDe: d.telDe || "", telPara: d.telPara || "",
    email: pv.email, plan: pv.plan || (d._priv ? "" : "antiguo"), registrado: pv.registrado || row.created_at,
    etapa: etapa(d, pv), off: pv.off, pagado: !!pv.pago, monto: pv.pago ? +pv.pago.monto || 0 : 0, pagoAt: pv.pago ? pv.pago.at : null,
    descuento: pv.pago ? pv.pago.descuento || "" : "", buyOrder: pv.pago ? pv.pago.buyOrder || "" : "", nota: pv.pago ? pv.pago.nota || "" : "", intentos: pv.pagos.length, manual: !!(pv.pago && pv.pago.manual),
    abierto: d._abierto ? d._abierto.at || true : null, juegos: !!(d._abierto && d._abierto.juegos),
    estaciones: ESTACIONES.length - apagadas.length, totalEstaciones: ESTACIONES.length,
    cabina: cab.length, cabinaNuevas: cab.filter(x => !x.visto).length, avisos: largo(d._push), paraClave: pv.paraClave,
    porPagar: W.porPagar(d),
    envio: pv.envio ? { nombre: pv.envio.nombre, telefono: pv.envio.telefono, region: pv.envio.region, comuna: pv.envio.comuna, calle: pv.envio.calle, numero: pv.envio.numero, depto: pv.envio.depto || "", referencia: pv.envio.referencia || "", at: pv.envio.at } : null,
    despacho: pv.despacho || null
  };
}

function detalle(row) {
  const d = row.datos || {}, pv = priv(d._priv), r = resumen(row);
  const pub = {}; Object.keys(d).forEach(k => { if (k[0] !== "_" && k !== "cuaderno") pub[k] = d[k]; });
  const cab = (Array.isArray(d._cabina) ? d._cabina : []).slice().reverse().map(x => ({ k: x.k, t: x.t || "", at: x.at, visto: !!x.visto, url: x.ruta ? BASE + x.ruta : "" }));
  const apagadas = Array.isArray(d.apagadas) ? d.apagadas : [];
  return Object.assign(r, {
    priv: pv, base: BASE,
    estacionesDetalle: ESTACIONES.map(e => ({ id: e, visible: !apagadas.includes(e) })),
    contenido: {
      fotos: largo(d.fotos), canciones: largo(d.canciones) || (d.cancion ? 1 : 0), cartas: largo(d.cartas) || (d.carta ? 1 : 0),
      razones: largo(d.razones), citas: largo(d.cuaderno) || largo(d.citas), mensajes: largo(d.mensajes), preguntas: largo(d.qs),
      historia: largo(d.tl), ruleta: largo(d.ruleta), video: !!(d.video || d.yt), voz: !!d.voz
    },
    juegosDatos: {
      preguntas: d._preguntas || null, prefieres: largo(d._prefieres), records: d._records || null, mascota: !!d._mascota
    },
    abiertoDetalle: d._abierto || null,
    cabinaItems: cab,
    datos: pub
  });
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.status(405).end(); return; }
  if (!ADMIN) { res.status(503).json({ error: "Falta configurar ADMIN_KEY en Vercel" }); return; }
  let b = req.body; if (typeof b === "string") { try { b = JSON.parse(b); } catch (_) { b = {}; } } b = b || {};
  if (!adminOk(b.key)) { await new Promise(ok => setTimeout(ok, 1500)); res.status(401).json({ error: "Clave de administrador incorrecta" }); return; }
  try {
    if (b.op === "entrar") { res.status(200).json({ ok: true }); return; }

    if (b.op === "clientes") {
      const r = await db("amor_regalos?select=slug,peso,created_at,updated_at,datos&order=created_at.desc&limit=1000");
      if (!r.ok) { res.status(502).json({ error: "No se pudo leer la base de datos" }); return; }
      const lista = (r.j || []).filter(x => !(x.datos && x.datos._priv && x.datos._priv.plan === "admin") && x.slug !== "demo-admin").map(resumen);
      res.status(200).json({ clientes: lista, precio: W.precio(), normal: W.PRECIO_NORMAL, oferta: W.OFERTA, descuentos: W.descuentos(), modo: W.MODO }); return;
    }

    if (b.op === "cliente") {
      const r = await db("amor_regalos?select=slug,peso,created_at,updated_at,datos&slug=eq." + slugOk(b.codigo));
      const row = r.ok && Array.isArray(r.j) && r.j[0];
      if (!row) { res.status(404).json({ error: "No existe ese regalo" }); return; }
      res.status(200).json({ cliente: detalle(row) }); return;
    }

    if (b.op === "tarjetas") {
      const r = await db("amor_tarjetas?select=codigo,lote,estado,nota,created_at,activada_at,registrada_at&order=created_at.desc&limit=2000");
      res.status(200).json({ tarjetas: r.ok ? r.j || [] : [], error: r.ok ? undefined : "No se pudo leer amor_tarjetas" }); return;
    }

    /* Reseñas de la portada (tabla amor_resenas, ver supabase/resenas.sql) */
    if (b.op === "resenas") {
      const r = await db("amor_resenas?select=id,nombre,ocasion,texto,estrellas,visible,orden,origen,created_at&order=visible.asc,orden.asc,created_at.desc&limit=500");
      if (!r.ok) { res.status(200).json({ resenas: [], sinTabla: true }); return; }
      res.status(200).json({ resenas: r.j || [] }); return;
    }

    if (b.op === "resenaGuardar") {
      const limpio = (v, n) => String(v || "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, n);
      const nombre = limpio(b.nombre, 60), texto = limpio(b.texto, 600);
      if (!nombre || !texto) { res.status(400).json({ error: "Falta el nombre o el texto de la reseña" }); return; }
      const est = Math.round(+b.estrellas);
      const fila = { nombre, ocasion: limpio(b.ocasion, 60), texto, estrellas: est >= 1 && est <= 5 ? est : 5,
        visible: b.visible !== false, orden: Number.isFinite(+b.orden) ? Math.trunc(+b.orden) : 0 };
      const id = parseInt(b.id, 10);
      const r = id > 0
        ? await db("amor_resenas?id=eq." + id, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(fila) })
        : await db("amor_resenas", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(fila) });
      if (!r.ok) { res.status(502).json({ error: "No se pudo guardar la reseña" }); return; }
      const out = Array.isArray(r.j) ? r.j[0] : r.j;
      if (!out) { res.status(404).json({ error: "No existe esa reseña" }); return; }
      res.status(200).json({ resena: out }); return;
    }

    if (b.op === "resenaBorrar") {
      const id = parseInt(b.id, 10);
      if (!(id > 0)) { res.status(400).json({ error: "Falta la reseña" }); return; }
      const r = await db("amor_resenas?id=eq." + id, { method: "DELETE" });
      if (!r.ok) { res.status(502).json({ error: "No se pudo borrar la reseña" }); return; }
      res.status(200).json({ ok: true }); return;
    }

    if (["activar", "habilitar", "quitarClavePara", "despacho"].includes(b.op)) {
      const cod = slugOk(b.codigo);
      const out = await cambiar("slug=eq." + cod, fila => {
        if (!fila) return corta(404, "No existe ese regalo");
        const d = fila.datos || {}, pv = Object.assign({}, d._priv || {});
        if (b.op === "activar") {
          if (pv.pago) return corta(409, "Ese regalo ya está activado");
          pv.pago = { at: new Date().toISOString(), monto: 0, manual: true, nota: String(b.nota || "").trim().slice(0, 140), ambiente: "manual" };
        } else if (b.op === "despacho") {
          if (!pv.envio) return corta(409, "Ese regalo no tiene dirección de envío");
          const estado = String(b.estado || "");
          if (!ESTADOS_DESPACHO.includes(estado)) return corta(400, "Estado no válido");
          const url = String(b.url || "").trim().slice(0, 500);
          if (url && !/^https?:\/\/[^\s/@]+\.[^\s]+$/.test(url)) return corta(400, "El enlace de seguimiento no es válido");
          const antes = pv.despacho || {}, ahora = new Date().toISOString();
          pv.despacho = { estado, empresa: String(b.empresa || "").trim().slice(0, 60), seguimiento: String(b.seguimiento || "").trim().slice(0, 80), url, at: ahora,
            historial: [...(Array.isArray(antes.historial) ? antes.historial : []), ...(antes.estado !== estado ? [{ estado, at: ahora }] : [])].slice(-20) };
        } else if (b.op === "habilitar") {
          pv.off = !!b.off;
        } else {
          if (!pv.passPara) return corta(409, "Quien recibe no tiene contraseña");
          delete pv.passPara; delete pv.emailPara;
        }
        return { cambio: { datos: Object.assign({}, d, { _priv: pv }) }, ok: {} };
      }, "No se pudo guardar el cambio");
      if (out.status !== 200) { res.status(out.status).json(out.j); return; }
      const r = await db("amor_regalos?select=slug,peso,created_at,updated_at,datos&slug=eq." + cod);
      const row = r.ok && Array.isArray(r.j) && r.j[0];
      res.status(200).json({ cliente: row ? detalle(row) : null }); return;
    }

    res.status(400).json({ error: "Acción no válida" });
  } catch (e) {
    console.error("admin", e);
    res.status(500).json({ error: "Error del servidor" });
  }
};

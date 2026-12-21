// Guarda y entrega los regalos de amor. Los gratuitos (QR) nuevos se activan pagando con Webpay (ver _webpay.js y pago.js).
// Cada tarjeta NFC lleva el link /amor/?r=CODIGO. El código es el "slug" del regalo.
//   GET  /api/regalo?r=CODIGO        → regalo público (lo que ve quien recibe)
//                                      { registro:false } si la tarjeta aún no se registra
//                                      { off:true } si quien regala lo deshabilitó
//   GET  /api/regalo?id=ID&k=TOKEN   → regalo para editar (solo quien regala)
//   POST {accion:"registrar", r | gratis:true, acepto:true, tipo, rolDe?, rolPara?, de:{nombre,email,tel}, para:{nombre,tel}, pass} → registra la tarjeta
//        tipo: "amor" (pareja) | "familia" (rolDe/rolPara: hijo, hija, padre, madre) | "amistad"
//   POST {accion:"entrar", r | email, pass}  → inicia sesión de quien regala con el código de la tarjeta o con su correo (devuelve id y token de sesión)
//   (8 dic: un regalo por correo; registrar y cambiar el correo en el perfil rechazan un correo que ya tiene regalo)
//   POST {accion:"olvide", email} → manda al correo un enlace para crear contraseña nueva (sirve 1 vez, vence en 1 hora; uno cada 2 min)
//   POST {accion:"nuevaClave", id, t, pass} → con el enlace del correo pone la contraseña nueva y entra (devuelve id, slug y token de sesión)
//   POST {accion:"perfil", id, token, email?, off?, passActual?, passNueva?} → perfil, contraseña y deshabilitar
//   POST {accion:"crear", datos}     → (antiguo) crea un regalo sin tarjeta, con link secreto de edición
//   POST {accion:"guardar"|"subir"|"borrar", id, token, ...}
//   POST {accion:"cuaderno", r:SLUG, s?, op}  → cuaderno de citas compartido (lo editan los dos con el link del regalo)
//   POST {accion:"mascota", r, s?, op:"leer", v?}  → estado compartido del Virtual Monster ({v, estado} o {v, igual:true})
//   POST {accion:"mascota", r, s?, op:"guardar", v, estado} → guarda si v es la versión actual; si no, 409 con lo último
//   POST {accion:"prefieres", r, s?, op:"leer"|"enviar"|"adivinar", quien?, k?, elige?, id?, adivina?} → ¿Qué preferirías? (datos._prefieres)
//   POST {accion:"record", r, s?, op?:"leer", quien?, juego, valor} → récords de los minijuegos (datos._records)
//   POST {accion:"admin", key, op:"entrar"|"crear"|"listar"|"estado", ...} → panel de tarjetas fabricadas (tabla amor_tarjetas, requiere ADMIN_KEY)
//   POST {accion:"preguntas", r, s?, op:"leer"|"guardar", quien?, cat?, resp?} → juego de preguntas entre los dos (datos._preguntas)
//   POST {accion:"abierto", r, s?, juegos?} → anota que quien recibe ya abrió el regalo (y si desbloqueó los juegos)
//   POST {accion:"entrarPara", r, pass} → sesión de quien recibe (si le puso contraseña a su regalo)
//   POST {accion:"clavePara", r, s?, passActual?, passNueva?, email?, quitar?} → quien recibe pone, cambia o quita su contraseña
//   POST {accion:"push", r, s?, op:"alta", sub, quien} | {op:"baja", ep} → avisos (notificaciones) en este celular
//   POST {accion:"cabina", r, s?, op:"subir"|"enviar"|"leer"|"visto", ...} → cabina telefónica del cuarto: quien recibe le manda a quien regala
//        una carta, un mensaje de voz o una foto (datos._cabina; archivos en resp/ID/ del bucket, fuera de la cuota del regalo)
//   GET  /api/regalo?precio=1 → precio vigente {monto, normal, oferta}
//   POST {accion:"pago", id, token, monto?, codigo?} → inicia el pago con Webpay para activar el regalo ({url, token}: el navegador envía token_ws a url)
//   GET  /api/regalo?vapid=1 → llave pública para las notificaciones · GET ?manifest=CODIGO → manifest de la app de ese regalo
// Avisos: inmediatos (mensaje de la mascota, lista para evolucionar, idea nueva en el cuaderno) y programados
// (la mascota calcula cuándo va a tener hambre, caca, etc. y los manda en "avisos"; /api/avisos los envía cada 10 min).
// Sesión: header "X-Sesion" en el GET y campo "s" en el POST. Con contraseña de quien recibe, el regalo, el cuaderno
// y la mascota solo se abren con la sesión de quien recibe o la de quien regala.
// Los datos privados van en llaves que parten con "_" (_priv, _mascota): nunca salen en la vista pública
// y el editor no los pisa. Toda escritura usa updated_at como control de versión para no pisar cambios simultáneos.
// Requiere SUPABASE_URL y SUPABASE_SERVICE_KEY (las mismas de /api/track).
const crypto = require("crypto");
const PUSH = require("./_push");
const W = require("./_webpay");
const CORREO = require("./_correo");
const SITIO = String(process.env.SITIO_URL || "https://consignificado.cl").replace(/\/+$/, "");
const RESET_MIN = 60, RESET_ESPERA = 2 * 60000; // el enlace vence en 1 hora; se puede pedir uno cada 2 minutos

const URL_ = String(process.env.SUPABASE_URL || "").trim().replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
const KEY = process.env.SUPABASE_SERVICE_KEY;
const BUCKET = "amor";
const CUOTA = 15 * 1048576;       // 15 MB por regalo
const MAX_ARCHIVO = 8 * 1048576;  // igual al límite del bucket
const MAX_ARCHIVOS = 45;          // 20 fotos + 20 miniaturas + voz + video + margen
const CAB_MAX = 30;               // cabina telefónica: mensajes que puede mandar quien recibe
const CAB_MAX_ARCHIVO = 6 * 1048576, CAB_CUOTA = 60 * 1048576; // por archivo y en total (resp/ID/)
const TIPOS = {
  "image/webp": "webp", "image/jpeg": "jpg",
  "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/mpeg": "mp3",
  "audio/x-m4a": "m4a", "audio/aac": "aac",
  "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov"
};

const hash = t => crypto.createHash("sha256").update(String(t)).digest("hex");
// Contraseña: scrypt con sal (se guarda en token_hash como "scrypt$sal$hash")
const passHash = p => { const sal = crypto.randomBytes(16).toString("hex"); return "scrypt$" + sal + "$" + crypto.scryptSync(String(p), sal, 32).toString("hex"); };
function passOk(p, guardado) {
  const [tipo, sal, h] = String(guardado || "").split("$");
  if (tipo !== "scrypt" || !sal || !h) return false;
  const a = Buffer.from(h, "hex"), b = crypto.scryptSync(String(p), sal, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
// Sesión firmada (sin tabla extra): s.VENCE.FIRMA. Cambiar la contraseña invalida las sesiones anteriores.
const firma = (id, vence, th) => crypto.createHmac("sha256", "amor-sesion:" + process.env.SUPABASE_SERVICE_KEY).update(id + "." + vence + "." + th).digest("hex");
const sesion = (id, th) => { const v = Date.now() + 30 * 864e5; return "s." + v + "." + firma(id, v, th); };
function sesionOk(id, token, th) {
  const [s0, v, f] = String(token).split(".");
  if (s0 !== "s" || !(+v > Date.now()) || !f) return false;
  const a = Buffer.from(f), b = Buffer.from(firma(id, +v, th));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
// Sesión de quien recibe: p.VENCE.FIRMA, firmada con el hash de su contraseña (cambiarla o quitarla cierra las sesiones)
const firmaPara = (id, vence, ph) => crypto.createHmac("sha256", "amor-para:" + process.env.SUPABASE_SERVICE_KEY).update(id + "." + vence + "." + ph).digest("hex");
const sesionPara = (id, ph) => { const v = Date.now() + 90 * 864e5; return "p." + v + "." + firmaPara(id, v, ph); };
function paraOk(id, token, ph) {
  const [p0, v, f] = String(token || "").split(".");
  if (p0 !== "p" || !ph || !(+v > Date.now()) || !f) return false;
  const a = Buffer.from(f), b = Buffer.from(firmaPara(id, +v, ph));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const privDe = d => (d && d._priv) || {};
const protegido = d => !!privDe(d).passPara;
// ¿Quién es? "de" (quien regala), "para" (quien recibe con contraseña) o null
function quienEs(fila, token) {
  token = String(token || "");
  if (!fila || !token) return null;
  if (token.startsWith("s.")) return sesionOk(fila.id, token, fila.token_hash) ? "de" : null;
  if (token.startsWith("p.")) return paraOk(fila.id, token, privDe(fila.datos).passPara) ? "para" : null;
  if (/^[0-9a-f]{48}$/.test(token)) { // link secreto antiguo
    const a = Buffer.from(fila.token_hash), b = Buffer.from(hash(token));
    return a.length === b.length && crypto.timingSafeEqual(a, b) ? "de" : null;
  }
  return null;
}
const CODIGO = /^[a-z0-9][a-z0-9-]{7,59}$/; // códigos de tarjeta: 8+ caracteres
/* Tarjetas fabricadas: con ADMIN_KEY en Vercel, solo se registran los códigos de la tabla amor_tarjetas en estado "activa"
   (se activan al venderlas desde /amor/tarjetas.html). Sin ADMIN_KEY, cualquier código válido se puede registrar (como antes). */
const ADMIN = String(process.env.ADMIN_KEY || "");
/* 2ª etapa: venta del gadget con tarjeta NFC. En true, el editor muestra "Datos de envío" a todos;
   en false solo lo ve quien ya dejó una dirección (y siempre en el modo prueba). */
const GADGET = false;
const COMUNAS = require("./_comunas.json"); // regiones y comunas de Chile (paquete @clregions/data)
const ESTADOS_DESPACHO = ["pendiente", "preparando", "enviado", "entregado", "cancelado"];
const txt = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
/* Dirección de envío del gadget: valida región y comuna contra la lista oficial */
function envioLimpio(e) {
  e = e || {};
  const o = { nombre: txt(e.nombre, 80), telefono: txt(e.telefono, 20), region: txt(e.region, 60), comuna: txt(e.comuna, 60),
    calle: txt(e.calle, 120), numero: txt(e.numero, 12), depto: txt(e.depto, 40), referencia: txt(e.referencia, 160) };
  if (o.nombre.length < 3) return { error: "Escribe el nombre de quien recibe el paquete" };
  if (String(o.telefono).replace(/\D/g, "").length < 8) return { error: "Revisa el teléfono de contacto" };
  const r = COMUNAS.find(x => x.n === o.region);
  if (!r) return { error: "Elige la región" };
  if (!r.c.includes(o.comuna)) return { error: "Elige la comuna" };
  if (o.calle.length < 3) return { error: "Escribe la calle o avenida" };
  if (!o.numero) return { error: "Escribe el número (o S/N si no tiene)" };
  return { envio: o };
}
const TERMINOS_V = "2026-12-16"; // versión de /amor/terminos.html que se acepta al registrar
const ALFA = "abcdefghjkmnpqrstuvwxyz23456789";
const nuevoCodigo = () => [...crypto.randomBytes(12)].map(x => ALFA[x % ALFA.length]).join("").replace(/(.{4})(?!$)/g, "$1-");
function adminOk(k) {
  if (!ADMIN) return false;
  const a = crypto.createHash("sha256").update(String(k || "")).digest(), b = crypto.createHash("sha256").update(ADMIN).digest();
  return crypto.timingSafeEqual(a, b);
}
async function tarjeta(slug) { // null = no existe; si no hay ADMIN_KEY, toda tarjeta cuenta como activa
  if (!ADMIN) return { estado: "activa", libre: true };
  const r = await db("amor_tarjetas?select=codigo,estado&codigo=eq." + encodeURIComponent(slug));
  return r.ok && Array.isArray(r.j) && r.j[0] || null;
}
const TXT_TARJETA = { fabricada: "Esta tarjeta todavía no está activada. Pídele a la tienda donde la compraste que la active.",
  anulada: "Esta tarjeta fue dada de baja.", nula: "Esta tarjeta no es válida." };
const publico = d => { const o = Object.assign({}, d); Object.keys(o).forEach(k => { if (k[0] === "_") delete o[k]; }); return o; };
const privados = d => Object.keys(d || {}).reduce((o, k) => (k[0] === "_" ? (o[k] = d[k], o) : o), {});
const slugOk = r => String(r || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 60);
const rand = n => crypto.randomBytes(n).toString("hex");
const esId = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(String(s || ""));
const RUTA = /^[0-9a-f-]{36}\/[a-z]+-[0-9a-f]+\.[a-z0-9]+$/;
const TEMAS = ["pasion", "pastel", "noche", "vintage", "comics", "navidad"];
const FONDOS = ["corazones", "coronas", "flores", "copas", "likes", "navidad"]; // figuras que flotan en el fondo
const CIUDADES = ["arica", "antofagasta", "laserena", "valparaiso", "santiago", "concepcion", "temuco", "puertomontt", "puntaarenas"];
const txtLugar = v => String(v || "").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 60);
// Tipo de regalo y perfiles. En familia, uno es hijo/hija y el otro padre/madre.
const TIPOS_REGALO = ["amor", "familia", "amistad"];
const HIJOS = ["hijo", "hija"], PADRES = ["padre", "madre"];
const rolesOk = (de, para) => (HIJOS.includes(de) && PADRES.includes(para)) || (PADRES.includes(de) && HIJOS.includes(para));
function tipoDe(d) {
  const tipo = TIPOS_REGALO.includes(d && d.tipo) ? d.tipo : "amor";
  if (tipo === "familia" && rolesOk(d.rolDe, d.rolPara)) return { tipo, rolDe: d.rolDe, rolPara: d.rolPara };
  return { tipo: tipo === "familia" ? "amor" : tipo, rolDe: "", rolPara: "" };
}
const tel = t => String(t || "").replace(/[^\d+ ]/g, "").slice(0, 20);

async function llamar(base, path, opt = {}) {
  const r = await fetch(URL_ + base + path, Object.assign({}, opt, {
    headers: Object.assign({ apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" }, opt.headers)
  }));
  const t = await r.text();
  let j = null;
  try { j = t ? JSON.parse(t) : null; } catch (_) { j = null; }
  return { ok: r.ok, status: r.status, j };
}
const db = (p, o) => llamar("/rest/v1/", p, o);
// 8 dic: regalos registrados con un correo (el correo vive en datos._priv.email). Un regalo por correo.
const regalosDeCorreo = async email => {
  const r = await db("amor_regalos?select=id,slug,token_hash,registrado:datos->_priv->>registrado&datos->_priv->>email=eq." + encodeURIComponent(email));
  return r.ok && Array.isArray(r.j) ? r.j : null;
};
/* 12 dic: códigos de un solo uso. El uso se anota en amor_tarjetas (codigo = W.usoCodigo(código), clave primaria: dos regalos no pueden
   anotar el mismo). Además se busca si algún regalo ya se activó con ese código, por si la tabla no existiera. */
const TXT_CODIGO_USADO = "Ese código ya se usó en otro regalo.";
async function codigoUsado(cod) {
  const k = W.usoCodigo(cod);
  const t = await db("amor_tarjetas?select=codigo&codigo=eq." + encodeURIComponent(k));
  if (t.ok && Array.isArray(t.j) && t.j.length) return true;
  const r = await db("amor_regalos?select=id&limit=1&datos->_priv->pago->>descuento=eq." + encodeURIComponent(cod));
  return !!(r.ok && Array.isArray(r.j) && r.j.length);
}
async function anotarUso(cod, slug) { // "ok" | "usado" | "sin-tabla"
  const ahora = new Date().toISOString();
  const r = await db("amor_tarjetas", { method: "POST", headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ codigo: W.usoCodigo(cod), lote: "Códigos gratis", estado: "registrada", nota: "Usado en el regalo " + slug, activada_at: ahora, registrada_at: ahora }) });
  if (r.ok) return "ok";
  if (r.status === 409) return "usado";
  console.error("Código gratis: no se pudo anotar el uso en amor_tarjetas", r.status, r.j);
  return "sin-tabla";
}
const soltarUso = cod => db("amor_tarjetas?codigo=eq." + encodeURIComponent(W.usoCodigo(cod)), { method: "DELETE" }).catch(() => {});
const TXT_CORREO_USADO = "Ya hay un regalo con este correo. Para seguir armándolo, entra con tu correo y tu contraseña.";
const st = (p, o) => llamar("/storage/v1/", p, o);

/* Cambia una fila sin pisar lo que otro guardó entremedio: lee, aplica fn y guarda solo si updated_at sigue igual.
   fn(fila) devuelve {status, j} para cortar con esa respuesta, o {cambio, ok} para guardar `cambio` y responder `ok`. */
const marca = () => new Date().toISOString().replace("Z", String(Math.floor(Math.random() * 1000)).padStart(3, "0") + "Z");
async function cambiar(filtro, fn, err) {
  for (let i = 0; i < 6; i++) {
    const r0 = await db("amor_regalos?select=id,slug,token_hash,datos,updated_at&" + filtro);
    if (!r0.ok) return { status: 502, j: { error: "No se pudo leer el regalo" } };
    const fila = Array.isArray(r0.j) && r0.j[0];
    const out = await fn(fila || null);
    if (out.status) return out;
    const r = await db("amor_regalos?select=id&id=eq." + fila.id + "&updated_at=eq." + encodeURIComponent(fila.updated_at), {
      method: "PATCH", headers: { Prefer: "return=representation" },
      body: JSON.stringify(Object.assign({}, out.cambio, { updated_at: marca() })) });
    if (!r.ok) return { status: 502, j: { error: err || "No se pudo guardar" } };
    if (Array.isArray(r.j) && r.j.length) return { status: 200, j: out.ok };
    await new Promise(ok => setTimeout(ok, 40 + Math.random() * 120)); // otro guardó justo ahora: reintenta
  }
  return { status: 409, j: { error: "Se cruzaron dos cambios; intenta otra vez" } };
}
const corta = (status, error, extra) => ({ status, j: Object.assign({ error }, extra || {}) });
// Revisa que el regalo exista, esté habilitado y que la sesión sirva si tiene contraseña de quien recibe
function revisar(fila, s) {
  if (!fila) return corta(404, "Este regalo no existe");
  if (privDe(fila.datos).off) return corta(403, "Este regalo está deshabilitado");
  const soy = quienEs(fila, s);
  if (protegido(fila.datos) && !soy) return corta(401, "Este regalo tiene contraseña", { bloqueado: true });
  return { soy };
}
// Juego de preguntas: categoría → [cantidad de preguntas, opciones por pregunta]. Debe calzar con PREGUNTAS de /amor/index.html
const PREF_N = 60; // cantidad de dilemas de ¿Qué preferirías? (PREFIERES en /amor/index.html)
const PREG_CATS = { reaccion: [6, 4], situaciones: [6, 4], descanso: [6, 4], relaciones: [6, 4], conflictos: [6, 4], viajes: [6, 2], comida: [6, 2], tech: [6, 2], metas: [6, 2], pop: [6, 2] };
const MAX_MASCOTA = 60000; // caracteres del estado de la mascota

/* Avisos */
const persona = q => q === "Él" || q === "Ella" ? q : "";
const txtAviso = (x, n) => String(x == null ? "" : x).replace(/[\u0000-\u001f]/g, " ").slice(0, n);
// Programados: [{t, txt, para}] → se guardan en datos._avisos y el más próximo en datos._prox (para buscarlos rápido)
function avisosLimpios(lista) {
  const ahora = Date.now();
  return (Array.isArray(lista) ? lista : []).slice(0, 12)
    .filter(a => a && +a.t > ahora - 60000 && +a.t < ahora + 48 * 3600000 && a.txt)
    .map(a => ({ t: Math.round(+a.t), txt: txtAviso(a.txt, 140), para: persona(a.para), k: txtAviso(a.k, 20) }))
    .sort((a, b) => a.t - b.t);
}
function conAvisos(datos, lista) {
  const d = Object.assign({}, datos);
  if (lista.length) { d._avisos = lista; d._prox = String(lista[0].t); } else { delete d._avisos; delete d._prox; }
  return d;
}
// Manda avisos y borra las suscripciones que ya no existen
async function avisar(fila, items, sin) {
  const subs = (fila && fila.datos && fila.datos._push) || [];
  if (!subs.length || !items.length) return;
  const muertas = [];
  for (const it of items.slice(0, 4)) muertas.push(...await PUSH.enviar(subs, it.aviso, it.para, sin));
  if (muertas.length) await cambiar("id=eq." + fila.id, f => f ? { cambio: { datos: Object.assign({}, f.datos, { _push: (f.datos._push || []).filter(x => !muertas.includes(x.ep)) }) }, ok: {} } : corta(404, ""));
}
const COLORES = { pasion: "#b0103a", pastel: "#e88aa8", noche: "#14123a", vintage: "#7a4b2a", comics: "#1f4fd1", navidad: "#0f5132" };
const MARCAS = { amor: "Con amor", familia: "Con cariño", amistad: "Entre amigos" };

async function duenio(id, token) {
  if (!esId(id) || !token) return null;
  const r = await db("amor_regalos?select=id,slug,token_hash,datos&id=eq." + id);
  const row = r.ok && Array.isArray(r.j) && r.j[0];
  if (!row) return null;
  if (String(token).startsWith("s.")) return sesionOk(row.id, token, row.token_hash) ? row : null;
  const a = Buffer.from(row.token_hash), b = Buffer.from(hash(token)); // link secreto antiguo
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? row : null;
}

async function archivos(id) {
  const r = await st("object/list/" + BUCKET, { method: "POST", body: JSON.stringify({ prefix: id, limit: 100, offset: 0 }) });
  return r.ok && Array.isArray(r.j) ? r.j.filter(f => f.id) : [];
}
const pesoDe = fs => fs.reduce((a, f) => a + ((f.metadata && f.metadata.size) || 0), 0);

function slugDe(d) {
  const s = [d && d.para, d && d.de]
    .map(x => String(x || "").toLowerCase().normalize("NFD").replace(/[^a-z]/g, "").slice(0, 20))
    .filter(Boolean).join("-");
  return s || "regalo";
}

const SENTIDO_T = ["flor", "gema", "constelacion", "luna", "arbol", "animal", "nudo", "origami", "amuleto", "color"];
function limpiar(d, id) {
  d = d && typeof d === "object" ? d : {};
  const txt = (s, n) => String(s == null ? "" : s).slice(0, n);
  const fecha = f => /^\d{4}-\d{2}-\d{2}$/.test(f || "") ? f : "";
  const ruta = r => typeof r === "string" && r.startsWith(id + "/") && RUTA.test(r) ? r : null;
  const num = n => Math.max(0, Math.round(+n || 0));
  const media = m => m && ruta(m.ruta) ? { ruta: m.ruta, peso: num(m.peso), orig: num(m.orig) } : null;
  const lista = (a, n) => (Array.isArray(a) ? a : []).slice(0, n).filter(x => x && typeof x === "object");
  return Object.assign(tipoDe(d), {
    de: txt(d.de, 40), para: txt(d.para, 40), fecha: fecha(d.fecha),
    cancion: txt(d.cancion, 300), yt: txt(d.yt, 300),
    carta: txt(d.carta, 5000), final: txt(d.final, 1500),
    // 8 dic: regalo con significado que sale del corazón (una categoría y una opción; la luna puede llevar su fecha)
    sentido: d.sentido && typeof d.sentido === "object" && SENTIDO_T.includes(d.sentido.t)
      ? { t: d.sentido.t, k: /^[a-z0-9]{1,30}$/.test(d.sentido.k || "") ? d.sentido.k : "", f: fecha(d.sentido.f), nota: txt(d.sentido.nota, 160) }
      : null,
    tl: lista(d.tl, 30).map(x => ({ f: fecha(x.f), t: txt(x.t, 200) })),
    qs: lista(d.qs, 10).map(x => {
      // Formato nuevo: { q, ops: [4 opciones], ok: índice }. El antiguo { q, ok: texto, no: "a|b" } se convierte.
      const ops = Array.isArray(x.ops)
        ? x.ops.slice(0, 4).map(o => txt(o, 100))
        : [x.ok, ...String(x.no || "").split("|")].map(o => txt(String(o || "").trim(), 100)).slice(0, 4);
      while (ops.length < 4) ops.push("");
      const ok = Array.isArray(x.ops) ? Math.min(3, Math.max(0, Math.round(+x.ok || 0))) : 0;
      return { q: txt(x.q, 200), ops, ok };
    }),
    telDe: tel(d.telDe), telPara: tel(d.telPara),
    tema: TEMAS.includes(d.tema) ? d.tema : "pasion",
    fondo: FONDOS.includes(d.fondo) ? d.fondo : "corazones",
    // perfil transversal (solo cambia el fondo y las figuras que flotan): navidad o verano
    temporada: ["navidad", "verano"].includes(d.temporada) ? d.temporada : "",
    // personaje que recorre el cuarto: él, ella o ninguno
    personaje: ["el", "ella"].includes(d.personaje) ? d.personaje : "",
    cielo: {
      on: !!(d.cielo && d.cielo.on),
      /* 5 dic: país, región y ciudad en texto (antes solo una clave de 9 ciudades chilenas; las claves antiguas se siguen aceptando) */
      pais: txtLugar(d.cielo && d.cielo.pais) || "Chile",
      region: txtLugar(d.cielo && d.cielo.region),
      ciudad: txtLugar(d.cielo && d.cielo.ciudad) || "Santiago",
      f: fecha(d.cielo && d.cielo.f),
      h: /^\d{2}:\d{2}$/.test((d.cielo && d.cielo.h) || "") ? d.cielo.h : "22:00"
    },
    wrapped: !!d.wrapped,
    ruleta: {
      on: !!(d.ruleta && d.ruleta.on),
      items: (Array.isArray(d.ruleta && d.ruleta.items) ? d.ruleta.items : []).slice(0, 8).map(x => txt(x, 40))
    },
    citas: (Array.isArray(d.citas) ? d.citas : []).slice(0, 15).map(x => txt(x, 80)).filter(Boolean),
    cartas: lista(d.cartas, 5).map(x => ({ t: txt(x.t, 60), x: txt(x.x, 1000) })),
    // secciones que quien regala apagó con su interruptor
    ocultas: (Array.isArray(d.ocultas) ? d.ocultas : []).filter(x => ["fotos", "razones", "cancion", "video", "voz", "carta", "cielo", "historia", "juegos", "citas", "sorpresa"].includes(x)),
    razones: lista(d.razones, 10).map(r => ({ t: txt(r.t, 160), ruta: ruta(r.ruta), peso: ruta(r.ruta) ? num(r.peso) : 0, orig: ruta(r.ruta) ? num(r.orig) : 0 })),
    fotos: lista(d.fotos, 20)
      .filter(f => ruta(f.ruta) && ruta(f.mini))
      .map(f => ({ ruta: f.ruta, mini: f.mini, cap: txt(f.cap, 120), peso: num(f.peso), orig: num(f.orig) })),
    video: media(d.video),
    voz: media(d.voz),
    // mensajes del librero del cuarto 3D: de 5 a 20, uno por libro
    mensajes: (Array.isArray(d.mensajes) ? d.mensajes : []).slice(0, 20).map(x => txt(x, 400).trim()).filter(Boolean),
    // lista de canciones del tocadiscos (Spotify o YouTube), hasta 5
    canciones: (Array.isArray(d.canciones) ? d.canciones : []).slice(0, 5).map(x => txt(x, 300).trim()).filter(Boolean),
    // estaciones del cuarto que quien regala apagó
    apagadas: (Array.isArray(d.apagadas) ? d.apagadas : []).filter(x => ["carta", "cuadro", "librero", "disco", "radio", "tv", "telescopio", "reloj", "calendario", "consola", "ventana", "corazon"].includes(x))
  });
}

/* Cuaderno de citas: lista compartida { id, t (texto), e ("p" pendiente | "h" hecha), f (fecha), n (recuerdo) }.
   Parte con las ideas que eligió quien regala; después la editan los dos desde el regalo. */
const MAX_CITAS = 40;
const fechaOk = f => /^\d{4}-\d{2}-\d{2}$/.test(f || "") ? f : "";
const citaLimpia = c => ({
  id: String(c.id || rand(4)).replace(/[^a-z0-9]/g, "").slice(0, 12) || rand(4),
  t: String(c.t || "").slice(0, 80), e: c.e === "h" ? "h" : "p", f: fechaOk(c.f), n: String(c.n || "").slice(0, 300)
});
const semilla = citas => (citas || []).map(t => citaLimpia({ t }));
const cuadernoDe = d => Array.isArray(d && d.cuaderno) ? d.cuaderno.map(citaLimpia).filter(c => c.t) : semilla(d && d.citas);
// Si quien regala cambia las ideas en el editor: agrega las nuevas y quita las pendientes que desmarcó.
function ajustarCuaderno(viejo, nuevo) {
  const cu = cuadernoDe(viejo), antes = (viejo && viejo.citas) || [], ahora = nuevo.citas || [];
  const quitadas = antes.filter(t => !ahora.includes(t));
  const out = cu.filter(c => !(c.e === "p" && quitadas.includes(c.t)));
  ahora.filter(t => !antes.includes(t) && !out.some(c => c.t === t)).forEach(t => out.push(citaLimpia({ t })));
  return out.slice(0, MAX_CITAS);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!URL_ || !KEY) { res.status(503).json({ error: "Falta configurar la base de datos" }); return; }
  try {
    const base = URL_ + "/storage/v1/object/public/" + BUCKET + "/";

    if (req.method === "GET") {
      const q = req.query || {};
      if (q.ping) { res.status(200).json({ ok: true, tarjetas: !!ADMIN }); return; } // tarjetas: solo se registran las fabricadas y activadas
      if (q.precio) {
        const pr = W.precio(Date.now(), q.codigo);
        if (pr.codigoMalo) { res.status(404).json({ error: "Ese código no existe o ya venció.", precio: W.precio() }); return; }
        if (pr.descuento && pr.descuento.unico && await codigoUsado(pr.descuento.codigo)) { res.status(404).json({ error: TXT_CODIGO_USADO, precio: W.precio() }); return; }
        res.status(200).json(pr); return;
      }
      if (q.vapid) { res.status(200).json({ publica: PUSH.llaves().publica }); return; }
      if (q.manifest != null) {
        // Manifest de la app instalable: una app por regalo, que abre ese regalo
        const slug = slugOk(q.manifest);
        let d = {};
        if (slug) { const r = await db("amor_regalos?select=datos&slug=eq." + slug); d = (r.ok && Array.isArray(r.j) && r.j[0] && r.j[0].datos) || {}; }
        const marca = MARCAS[tipoDe(d).tipo] || "Con amor", color = COLORES[d.tema] || COLORES.pasion;
        const inicio = "/amor/" + (slug ? "?r=" + slug : "");
        res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
        res.setHeader("Cache-Control", "public, max-age=300");
        res.status(200).send(JSON.stringify({
          id: inicio, name: d.para ? marca + " · " + String(d.para).slice(0, 20) : marca, short_name: marca,
          description: "Un regalo con fotos, cartas, juegos y sorpresas.",
          start_url: inicio, scope: "/amor/", display: "standalone", orientation: "portrait", lang: "es-CL",
          background_color: "#14060d", theme_color: color,
          icons: [
            { src: "/amor/icono-192.png", sizes: "192x192", type: "image/png" },
            { src: "/amor/icono-512.png", sizes: "512x512", type: "image/png" },
            { src: "/amor/icono-mask-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
          shortcuts: [] // Virtual Monster en pausa (Próximamente). Para activarlo: slug ? [{ name: "Virtual Monster", url: "/amor/mascota/?r=" + slug, icons: [{ src: "/amor/mascota/icono-192.png", sizes: "192x192" }] }] : []
        }));
        return;
      }
      if (q.r) {
        const slug = slugOk(q.r);
        const r = await db("amor_regalos?select=id,slug,token_hash,datos&slug=eq." + slug);
        if (!r.ok) { res.status(502).json({ error: "No se pudo leer el regalo" }); return; }
        const row = Array.isArray(r.j) && r.j[0];
        if (!row) {
          if (CODIGO.test(slug)) {
            const t = await tarjeta(slug);
            if (t && t.estado === "activa") { res.status(200).json({ registro: false, codigo: slug }); return; }
            res.status(200).json({ tarjeta: t ? t.estado : "nula", mensaje: TXT_TARJETA[t ? t.estado : "nula"] || TXT_TARJETA.nula }); return;
          }
          res.status(404).json({ error: "Este regalo no existe" }); return;
        }
        const d = row.datos || {};
        if (d._priv && d._priv.off) { res.status(200).json({ off: true, slug: row.slug, de: d.de || "" }); return; }
        const soy = quienEs(row, (req.headers || {})["x-sesion"]);
        /* sin pagar: quien recibe ve "lo están preparando"; quien regala sigue entrando (el cuarto lo manda al editor) */
        if (W.porPagar(d) && soy !== "de") { const t = tipoDe(d); res.status(200).json({ porPagar: true, slug: row.slug, de: d.de || "", para: d.para || "", tipo: t.tipo }); return; }
        if (protegido(d) && !soy) {
          // Con contraseña de quien recibe: solo lo justo para la pantalla del candado
          const t = tipoDe(d);
          res.status(200).json({ bloqueado: true, slug: row.slug, de: d.de || "", para: d.para || "", tipo: t.tipo, rolDe: t.rolDe, rolPara: t.rolPara, tema: d.tema || "pasion", fondo: d.fondo || "corazones" });
          return;
        }
        const ab = d._abierto || null;
        res.status(200).json({ slug: row.slug, datos: publico(d), base, soy, protegido: protegido(d), abierto: !!ab, juegos: !!(ab && ab.juegos), cabina: !!(ab && ab.cabina),
          nuevas: soy === "de" ? (d._cabina || []).filter(x => !x.visto).length : undefined });
        return;
      }
      const row = await duenio(q.id, q.k);
      if (!row) { res.status(401).json({ error: "El link de edición no es válido" }); return; }
      const pv = (row.datos && row.datos._priv) || {};
      res.status(200).json({ id: row.id, slug: row.slug, datos: publico(row.datos), base,
        perfil: { email: pv.email || "", off: !!pv.off, conClave: String(row.token_hash).startsWith("scrypt$"), paraClave: !!pv.passPara },
        pago: { necesita: W.porPagar(row.datos), pagado: !!pv.pago, at: pv.pago ? pv.pago.at : null, monto: pv.pago ? pv.pago.monto : null }, precio: W.precio(),
        abierto: !!(row.datos && row.datos._abierto), /* 9 dic: quien recibe ya lo abrió (entregado): recién ahí se ven las respuestas y los juegos */
        gadget: GADGET || !!pv.envio, envio: pv.envio || null, despacho: pv.despacho ? { estado: pv.despacho.estado, empresa: pv.despacho.empresa || "", seguimiento: pv.despacho.seguimiento || "", url: pv.despacho.url || "", at: pv.despacho.at } : null });
      return;
    }

    if (req.method !== "POST") { res.status(405).end(); return; }
    let b = req.body;
    if (typeof b === "string") { try { b = JSON.parse(b); } catch (_) { b = {}; } }
    b = b || {};

    if (b.accion === "crear") {
      const id = crypto.randomUUID(), token = rand(24);
      const datos = limpiar(b.datos, id);
      datos.cuaderno = semilla(datos.citas);
      for (let i = 0; i < 4; i++) {
        const slug = slugDe(datos) + "-" + rand(2);
        const r = await db("amor_regalos", {
          method: "POST", headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ id, slug, token_hash: hash(token), datos })
        });
        if (r.ok) { res.status(200).json({ id, slug, token }); return; }
        if (r.status !== 409) break;
      }
      res.status(502).json({ error: "No se pudo crear el regalo" });
      return;
    }

    /* Panel de tarjetas (/amor/tarjetas.html): {accion:"admin", key, op, ...}
       op crear {n, lote} · listar {lote?} · estado {codigos[], estado: activa|fabricada|anulada, nota?} */
    if (b.accion === "admin") {
      if (!ADMIN) { res.status(503).json({ error: "Falta configurar ADMIN_KEY en Vercel" }); return; }
      if (!adminOk(b.key)) { await new Promise(ok => setTimeout(ok, 1500)); res.status(401).json({ error: "Clave de administrador incorrecta" }); return; }
      if (b.op === "entrar") { res.status(200).json({ ok: true }); return; }
      if (b.op === "crear") {
        const n = Math.max(1, Math.min(500, Math.round(+b.n || 0))), lote = String(b.lote || "").trim().slice(0, 80) || "Lote " + new Date().toISOString().slice(0, 10);
        const filas = Array.from({ length: n }, () => ({ codigo: nuevoCodigo(), lote, estado: "fabricada" }));
        const r = await db("amor_tarjetas", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(filas) });
        if (!r.ok) { res.status(502).json({ error: "No se pudieron guardar los códigos (¿creaste la tabla amor_tarjetas?)" }); return; }
        res.status(200).json({ tarjetas: filas }); return;
      }
      if (b.op === "listar") {
        const f = b.lote ? "&lote=eq." + encodeURIComponent(String(b.lote)) : "";
        const r = await db("amor_tarjetas?select=codigo,lote,estado,nota,created_at,activada_at,registrada_at&order=created_at.desc&limit=2000" + f);
        if (!r.ok) { res.status(502).json({ error: "No se pudo leer la tabla amor_tarjetas (¿la creaste?)" }); return; }
        res.status(200).json({ tarjetas: r.j || [] }); return;
      }
      if (b.op === "estado") {
        const est = String(b.estado || ""), cods = (Array.isArray(b.codigos) ? b.codigos : []).map(slugOk).filter(c => CODIGO.test(c)).slice(0, 500);
        if (!["activa", "fabricada", "anulada"].includes(est) || !cods.length) { res.status(400).json({ error: "Datos no válidos" }); return; }
        const cambio = { estado: est }; if (est === "activa") cambio.activada_at = new Date().toISOString();
        if (typeof b.nota === "string") cambio.nota = b.nota.trim().slice(0, 120);
        // una tarjeta ya registrada no cambia de estado (su regalo se deshabilita desde el editor)
        const r = await db("amor_tarjetas?select=codigo,lote,estado,nota,created_at,activada_at,registrada_at&estado=neq.registrada&codigo=in.(" + cods.map(encodeURIComponent).join(",") + ")",
          { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(cambio) });
        if (!r.ok) { res.status(502).json({ error: "No se pudo cambiar el estado" }); return; }
        res.status(200).json({ tarjetas: r.j || [] }); return;
      }
      /* Usuario admin (regalo de demostración): crea uno nuevo con el código y la contraseña que escribe el administrador,
         o le cambia la contraseña si ese código ya es un usuario admin. Nunca toca el regalo de un cliente. */
      if (b.op === "usuario") {
        const cod = slugOk(b.codigo), pass = String(b.pass || "");
        if (!CODIGO.test(cod)) { res.status(400).json({ error: "El código debe tener al menos 8 letras, números o guiones" }); return; }
        if (pass.length < 8) { res.status(400).json({ error: "La contraseña debe tener al menos 8 caracteres" }); return; }
        const r0 = await db("amor_regalos?select=id,datos&slug=eq." + cod);
        if (!r0.ok) { res.status(502).json({ error: "No se pudo leer la base de datos" }); return; }
        const fila = Array.isArray(r0.j) && r0.j[0];
        if (fila) {
          const esAdmin = cod === "demo-admin" || privDe(fila.datos).plan === "admin";
          if (!esAdmin) { res.status(409).json({ error: "Ese código es el regalo de un cliente: elige otro" }); return; }
          const r = await db("amor_regalos?id=eq." + fila.id, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ token_hash: passHash(pass), updated_at: marca() }) });
          if (!r.ok) { res.status(502).json({ error: "No se pudo cambiar la contraseña" }); return; }
          res.status(200).json({ ok: true, codigo: cod, nuevo: false }); return;
        }
        const tj = await db("amor_tarjetas?select=codigo&codigo=eq." + encodeURIComponent(cod));
        if (tj.ok && Array.isArray(tj.j) && tj.j.length) { res.status(409).json({ error: "Ese código ya es una tarjeta: elige otro" }); return; }
        const id = crypto.randomUUID();
        const datos = limpiar({ tema: "pasion", wrapped: true, tipo: "amor", de: String(b.de || "Matías").slice(0, 40), para: String(b.para || "Sofía").slice(0, 40), fecha: "2024-02-14" }, id);
        datos.cuaderno = semilla(datos.citas);
        datos._priv = { email: "", registrado: new Date().toISOString(), plan: "admin", terminos: TERMINOS_V };
        const r = await db("amor_regalos", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ id, slug: cod, token_hash: passHash(pass), datos }) });
        if (!r.ok) { res.status(502).json({ error: "No se pudo crear el usuario" }); return; }
        res.status(200).json({ ok: true, codigo: cod, nuevo: true }); return;
      }
      res.status(400).json({ error: "Acción no válida" }); return;
    }

    /* Activar el regalo pagando con Webpay: crea la transacción y guarda la orden pendiente en _priv.pagos.
       session_id = código del regalo, para encontrarlo al volver (api/pago.js) */
    /* Dirección de envío del gadget (quien regala): {accion:"envio", id, token, envio:{nombre, telefono, region, comuna, calle, numero, depto?, referencia?}} */
    if (b.accion === "envio") {
      const row = await duenio(b.id, b.token);
      if (!row) { res.status(401).json({ error: "Tu sesión venció. Vuelve a entrar." }); return; }
      const v = envioLimpio(b.envio);
      if (v.error) { res.status(400).json({ error: v.error }); return; }
      const out = await cambiar("id=eq." + row.id, fila => {
        const d = fila.datos || {}, p = Object.assign({}, d._priv || {});
        if (p.despacho && ["enviado", "entregado"].includes(p.despacho.estado)) return corta(409, "El paquete ya salió: para cambiar la dirección escríbenos a contacto@consignificado.cl");
        p.envio = Object.assign(v.envio, { at: new Date().toISOString() });
        if (!p.despacho) p.despacho = { estado: "pendiente", at: p.envio.at };
        return { cambio: { datos: Object.assign({}, d, { _priv: p }) }, ok: { envio: p.envio } };
      }, "No se pudo guardar la dirección");
      res.status(out.status).json(out.j); return;
    }

    if (b.accion === "pago") {
      const row = await duenio(b.id, b.token);
      if (!row) { res.status(401).json({ error: "Tu sesión venció. Vuelve a entrar." }); return; }
      if (!W.porPagar(row.datos)) { res.status(400).json({ error: "Este regalo ya está activado." }); return; }
      const pr = W.precio(Date.now(), b.codigo);
      if (pr.codigoMalo) { res.status(404).json({ error: "Ese código de descuento no existe o ya venció.", precio: W.precio() }); return; }
      if (pr.descuento && pr.descuento.unico && await codigoUsado(pr.descuento.codigo)) { res.status(409).json({ error: TXT_CODIGO_USADO, precio: W.precio() }); return; }
      if (b.monto != null && +b.monto !== pr.monto) { res.status(409).json({ error: "El precio cambió. Revisa el nuevo valor.", precio: pr }); return; }
      /* 12 dic: código de regalo gratis (monto 0): se activa sin Webpay. Primero se anota el uso del código (si ya estaba anotado, otro
         regalo lo usó justo ahora) y después se marca el pago con monto 0. Si guardar el regalo falla, el código vuelve a quedar libre. */
      if (pr.gratis) {
        const cod = pr.descuento.codigo;
        if (pr.descuento.unico) {
          const u = await anotarUso(cod, row.slug);
          if (u === "usado") { res.status(409).json({ error: TXT_CODIGO_USADO, precio: W.precio() }); return; }
        }
        const at = new Date().toISOString(), buyOrder = ("GRATIS-" + Date.now().toString(36)).toUpperCase();
        const out = await cambiar("id=eq." + row.id, fila => {
          const d = fila.datos || {}, p = Object.assign({}, d._priv || {});
          if (p.pago) return corta(400, "Este regalo ya está activado.");
          p.pago = { at, monto: 0, buyOrder, descuento: cod, codigo: "", ambiente: "codigo" };
          p.pagos = [...(Array.isArray(p.pagos) ? p.pagos : []), { buyOrder, monto: 0, codigo: cod, at, at2: at, estado: "pagado", tipoPago: "codigo" }].slice(-10);
          return { cambio: { datos: Object.assign({}, d, { _priv: p }) }, ok: { gratis: true, monto: 0 } };
        }, "No se pudo activar el regalo");
        if (out.status !== 200 && pr.descuento.unico) await soltarUso(cod);
        res.status(out.status).json(out.j); return;
      }
      const buyOrder = W.nuevaOrden();
      let t;
      try { t = await W.crear(buyOrder, row.slug, pr.monto, W.retorno(req)); }
      catch (e) {
        console.error("Webpay create", W.MODO, e);
        /* 9 dic: el motivo corto va en la respuesta (sin claves) para poder ver qué falla desde el celular */
        res.status(502).json({ error: "No pudimos conectar con Webpay. Intenta en unos minutos.", motivo: (W.MODO + ": " + String((e && e.message) || e)).slice(0, 160) }); return;
      }
      const out = await cambiar("id=eq." + row.id, fila => {
        const d = fila.datos || {}, p = Object.assign({}, d._priv || {});
        p.pagos = [...(Array.isArray(p.pagos) ? p.pagos : []), { buyOrder, monto: pr.monto, codigo: pr.descuento ? pr.descuento.codigo : "", token: t.token, at: new Date().toISOString(), estado: "pendiente" }].slice(-10);
        return { cambio: { datos: Object.assign({}, d, { _priv: p }) }, ok: { url: t.url, token: t.token, monto: pr.monto } };
      });
      res.status(out.status).json(out.j); return;
    }

    /* 10 dic: recuperar contraseña de quien regala. Se guarda solo el hash del enlace en datos._priv.reset {h, vence, pedido}.
       Usarlo o cambiar la contraseña lo invalida. La respuesta es la misma haya o no un regalo con ese correo. */
    if (b.accion === "olvide") {
      if (!CORREO.listo()) { res.status(503).json({ error: "Todavía no podemos mandar correos. Escríbenos y te ayudamos." }); return; }
      const email = String(b.email || "").trim().toLowerCase().slice(0, 120);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { res.status(400).json({ error: "Revisa el correo" }); return; }
      const filas = (await regalosDeCorreo(email)) || [];
      const f0 = filas.sort((x, y) => String(y.registrado || "").localeCompare(String(x.registrado || "")))[0];
      if (f0) {
        const t = rand(24); let mandar = false;
        const out = await cambiar("id=eq." + f0.id, fila => {
          if (!fila) return corta(404, "");
          const pv = Object.assign({}, privDe(fila.datos)), ahora = Date.now();
          if (pv.reset && ahora - (+pv.reset.pedido || 0) < RESET_ESPERA) return { status: 200, j: {} }; // muy seguido: no manda otro
          pv.reset = { h: hash(t), vence: ahora + RESET_MIN * 60000, pedido: ahora };
          mandar = true;
          return { cambio: { datos: Object.assign({}, fila.datos, { _priv: pv }) }, ok: {} };
        });
        if (mandar && out.status === 200) {
          const c = CORREO.recuperar(SITIO + "/amor/crear/#clave=" + f0.id + "." + t, RESET_MIN);
          if (!(await CORREO.enviar({ para: email, asunto: c.asunto, html: c.html, texto: c.texto }))) {
            res.status(502).json({ error: "No pudimos mandar el correo. Intenta en unos minutos." }); return;
          }
        }
      }
      res.status(200).json({ ok: true }); return;
    }
    if (b.accion === "nuevaClave") {
      const id = String(b.id || ""), t = String(b.t || ""), pass = String(b.pass || "");
      const MALO = "Este enlace ya se usó o venció. Pide uno nuevo desde «¿Olvidaste tu contraseña?».";
      if (!esId(id) || !/^[0-9a-f]{48}$/.test(t)) { res.status(400).json({ error: MALO }); return; }
      if (pass.length < 6) { res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" }); return; }
      const out = await cambiar("id=eq." + id, fila => {
        const pv = Object.assign({}, privDe(fila && fila.datos)), r = pv.reset;
        if (!fila || !r || !(+r.vence > Date.now()) || !r.h) return corta(400, MALO);
        const a = Buffer.from(String(r.h)), c = Buffer.from(hash(t));
        if (a.length !== c.length || !crypto.timingSafeEqual(a, c)) return corta(400, MALO);
        delete pv.reset;
        const th = passHash(pass);
        return { cambio: { token_hash: th, datos: Object.assign({}, fila.datos, { _priv: pv }) }, ok: { id: fila.id, slug: fila.slug, token: sesion(fila.id, th) } };
      }, "No se pudo guardar la contraseña");
      res.status(out.status).json(out.j); return;
    }

    if (b.accion === "registrar" || b.accion === "entrar") {
      // Versión gratuita (solo QR, sin tarjeta): el código lo crea el servidor
      const gratis = b.accion === "registrar" && b.gratis === true;
      // Entrar con el correo (sirve para el regalo gratis, que no tiene tarjeta, y para el de tarjeta)
      if (b.accion === "entrar" && b.email != null && !b.r) {
        const email = String(b.email || "").trim().toLowerCase().slice(0, 120), pass = String(b.pass || "");
        const filas = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? await regalosDeCorreo(email) : [];
        if (filas === null) { res.status(502).json({ error: "No se pudo entrar. Intenta de nuevo." }); return; }
        // Si hay más de uno (regalos anteriores a la regla de uno por correo), entra al más reciente cuya contraseña coincida
        const ok = filas.filter(f => passOk(pass, f.token_hash)).sort((x, y) => String(y.registrado || "").localeCompare(String(x.registrado || "")))[0];
        if (!ok) { res.status(401).json({ error: filas.length ? "La contraseña no es correcta" : "No encontramos un regalo con ese correo" }); return; }
        res.status(200).json({ id: ok.id, slug: ok.slug, token: sesion(ok.id, ok.token_hash) }); return;
      }
      const slug = gratis ? nuevoCodigo() : String(b.r || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 60);
      const pass = String(b.pass || "");
      const r0 = await db("amor_regalos?select=id,token_hash&slug=eq." + slug);
      const fila = r0.ok && Array.isArray(r0.j) && r0.j[0];
      if (b.accion === "entrar") {
        if (!fila || !passOk(pass, fila.token_hash)) { res.status(401).json({ error: "La contraseña no es correcta" }); return; }
        res.status(200).json({ id: fila.id, slug, token: sesion(fila.id, fila.token_hash) }); return;
      }
      if (fila) { res.status(409).json({ error: "Esta tarjeta ya está registrada" }); return; }
      if (!CODIGO.test(slug)) { res.status(400).json({ error: "El código de la tarjeta no es válido" }); return; }
      const tj = gratis ? { estado: "activa" } : await tarjeta(slug);
      if (!tj || tj.estado !== "activa") { res.status(403).json({ error: TXT_TARJETA[tj ? tj.estado : "nula"] || TXT_TARJETA.nula }); return; }
      const de = b.de || {}, para = b.para || {}, email = String(de.email || "").trim().toLowerCase().slice(0, 120);
      if (!String(de.nombre || "").trim() || !String(para.nombre || "").trim()) { res.status(400).json({ error: "Faltan los nombres" }); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { res.status(400).json({ error: "Revisa el correo" }); return; }
      if (pass.length < 6) { res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" }); return; }
      if (!TIPOS_REGALO.includes(b.tipo)) { res.status(400).json({ error: "Elige el tipo de regalo" }); return; }
      if (b.tipo === "familia" && !rolesOk(b.rolDe, b.rolPara)) { res.status(400).json({ error: "Elige quién eres tú y a quién se lo regalas" }); return; }
      if (b.acepto !== true) { res.status(400).json({ error: "Para seguir, acepta los Términos y la Política de privacidad" }); return; }
      { const ya = await regalosDeCorreo(email);
        if (ya === null) { res.status(502).json({ error: "No se pudo registrar" }); return; }
        if (ya.length) { res.status(409).json({ error: TXT_CORREO_USADO, correoUsado: true }); return; } }
      const id = crypto.randomUUID(), th = passHash(pass);
      const datos = limpiar(Object.assign({ tema: "pasion", wrapped: true }, b.datos || {}, {
        de: de.nombre, para: para.nombre, telDe: de.tel, telPara: para.tel,
        tipo: b.tipo, rolDe: b.rolDe, rolPara: b.rolPara }), id);
      datos.cuaderno = semilla(datos.citas);
      datos._priv = { email, registrado: new Date().toISOString(), plan: gratis ? "gratis" : "tarjeta", terminos: TERMINOS_V };
      const r = await db("amor_regalos", { method: "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ id, slug, token_hash: th, datos }) });
      if (!r.ok) { res.status(r.status === 409 ? 409 : 502).json({ error: r.status === 409 ? "Esta tarjeta ya está registrada" : "No se pudo registrar" }); return; }
      if (ADMIN && gratis) await db("amor_tarjetas", { method: "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ codigo: slug, lote: "Gratis (QR)", estado: "registrada", nota: "Versión gratuita", activada_at: new Date().toISOString(), registrada_at: new Date().toISOString() }) });
      else if (ADMIN) await db("amor_tarjetas?codigo=eq." + encodeURIComponent(slug), { method: "PATCH", body: JSON.stringify({ estado: "registrada", registrada_at: new Date().toISOString() }) });
      res.status(200).json({ id, slug, token: sesion(id, th) });
      return;
    }

    if (b.accion === "cuaderno") {
      const slug = slugOk(b.r), op = b.op || {};
      if (op.tipo === "leer") {
        const r0 = await db("amor_regalos?select=id,token_hash,datos&slug=eq." + slug);
        const fila = r0.ok && Array.isArray(r0.j) && r0.j[0];
        const rv = revisar(fila, b.s); if (rv.status) { res.status(rv.status).json(rv.j); return; }
        res.status(200).json({ cuaderno: cuadernoDe(fila.datos) }); return;
      }
      let filaOk = null;
      const out = await cambiar("slug=eq." + slug, fila => {
        const rv = revisar(fila, b.s); if (rv.status) return rv;
        filaOk = fila;
        const cu = cuadernoDe(fila.datos), i = cu.findIndex(c => c.id === op.id);
        if (op.tipo === "agregar") {
          const t = String(op.t || "").trim().slice(0, 80);
          if (!t) return corta(400, "Escribe la cita");
          if (cu.length >= MAX_CITAS) return corta(413, "El cuaderno está lleno (40 citas)");
          cu.push(citaLimpia({ t, f: op.f }));
        } else if (op.tipo === "editar" && i >= 0) {
          const c = op.cambios || {};
          cu[i] = citaLimpia(Object.assign({}, cu[i], ["e", "f", "n"].reduce((o, k) => (k in c ? (o[k] = c[k], o) : o), {})));
        } else if (op.tipo === "borrar" && i >= 0) {
          cu.splice(i, 1);
        } else return corta(400, "Esa cita ya no existe");
        return { cambio: { datos: Object.assign({}, fila.datos, { cuaderno: cu }) }, ok: { cuaderno: cu } };
      }, "No se pudo guardar el cuaderno");
      if (out.status === 200 && op.tipo === "agregar" && filaOk) {
        const d = filaOk.datos, cupon = tipoDe(d).tipo === "familia";
        await avisar(filaOk, [{ para: "", aviso: { title: cupon ? "🎟️ Cupón nuevo" : "📒 Idea nueva en el cuaderno", body: txtAviso(op.t, 80),
          url: "/amor/?r=" + slug + "#secCuad", tag: "cuaderno-" + slug } }], String(b.ep || ""));
      }
      res.status(out.status).json(out.j);
      return;
    }

    /* Virtual Monster compartido: el estado completo lo arma el celular; el servidor guarda la versión más nueva
       y rechaza una escritura hecha sobre una versión vieja (así no se pisan los dos celulares). */
    if (b.accion === "mascota") {
      const slug = slugOk(b.r);
      if (b.op === "leer") {
        const r0 = await db("amor_regalos?select=id,token_hash,datos&slug=eq." + slug);
        if (!r0.ok) { res.status(502).json({ error: "No se pudo leer la mascota" }); return; }
        const fila = Array.isArray(r0.j) && r0.j[0];
        const rv = revisar(fila, b.s); if (rv.status) { res.status(rv.status).json(rv.j); return; }
        const m = fila.datos._mascota;
        if (!m) { res.status(200).json({ v: 0, estado: null, soy: rv.soy }); return; }
        if (b.v != null && +b.v === m.v) { res.status(200).json({ v: m.v, igual: true, soy: rv.soy }); return; }
        res.status(200).json({ v: m.v, estado: m.s, at: m.at, soy: rv.soy }); return;
      }
      if (b.op !== "guardar") { res.status(400).json({ error: "Acción desconocida" }); return; }
      const e = b.estado;
      if (!e || typeof e !== "object" || Array.isArray(e) || typeof e.fase !== "string") { res.status(400).json({ error: "Estado de la mascota no válido" }); return; }
      const txt = JSON.stringify(e);
      if (txt.length > MAX_MASCOTA) { res.status(413).json({ error: "La mascota tiene demasiados datos" }); return; }
      const prog = Array.isArray(b.avisos) ? avisosLimpios(b.avisos) : null;
      let filaOk = null;
      const out = await cambiar("slug=eq." + slug, fila => {
        const rv = revisar(fila, b.s); if (rv.status) return rv;
        filaOk = fila;
        const m = fila.datos._mascota || { v: 0 };
        if (Math.round(+b.v || 0) !== m.v) return { status: 409, j: { error: "La mascota cambió en el otro celular", conflicto: true, v: m.v, estado: m.s || null } };
        const nuevo = { v: m.v + 1, s: JSON.parse(txt), at: Date.now() };
        let datos = Object.assign({}, fila.datos, { _mascota: nuevo });
        if (prog) datos = conAvisos(datos, prog);
        return { cambio: { datos }, ok: { v: nuevo.v, at: nuevo.at } };
      }, "No se pudo guardar la mascota");
      // Avisos inmediatos que manda el celular: [{para, title, body}] (mensaje nuevo, lista para evolucionar, nació…)
      if (out.status === 200 && filaOk && Array.isArray(b.ya) && b.ya.length) {
        await avisar(filaOk, b.ya.slice(0, 3).filter(x => x && x.body).map(x => ({ para: persona(x.para),
          aviso: { title: txtAviso(x.title || "Virtual Monster", 60), body: txtAviso(x.body, 140), url: "/amor/mascota/?r=" + slug, tag: "monster-" + slug + "-" + txtAviso(x.k, 20) } })),
          String(b.ep || ""));
      }
      res.status(out.status).json(out.j);
      return;
    }

    /* Avisos en este celular: guarda o borra su suscripción (máx. 8 por regalo) */
    if (b.accion === "push") {
      const slug = slugOk(b.r);
      const nueva = b.op === "alta" ? PUSH.subLimpia(b.sub, b.quien) : null;
      if (b.op === "alta" && !nueva) { res.status(400).json({ error: "No se pudieron activar los avisos en este celular" }); return; }
      const ep = nueva ? nueva.ep : String(b.ep || "");
      const out = await cambiar("slug=eq." + slug, fila => {
        const rv = revisar(fila, b.s); if (rv.status) return rv;
        let subs = (fila.datos._push || []).filter(x => x.ep !== ep);
        if (nueva) subs = [nueva, ...subs].slice(0, PUSH.MAX_SUBS);
        return { cambio: { datos: Object.assign({}, fila.datos, { _push: subs }) }, ok: { ok: true, activos: !!nueva } };
      }, "No se pudieron guardar los avisos");
      res.status(out.status).json(out.j);
      return;
    }

    /* ¿Qué preferirías?: uno elige un dilema (k = índice en PREFIERES de /amor/index.html) y su respuesta (elige 0=A, 1=B);
       el otro adivina qué eligió. datos._prefieres = [{id, k, de:'de'|'para', elige, adivina:null|0|1, at, atR}] (máx. 80, se borran los más viejos). */
    if (b.accion === "prefieres") {
      const slug = slugOk(b.r);
      if (b.op === "leer") {
        const r0 = await db("amor_regalos?select=id,token_hash,datos&slug=eq." + slug);
        const fila = r0.ok && Array.isArray(r0.j) && r0.j[0];
        const rv = revisar(fila, b.s); if (rv.status) { res.status(rv.status).json(rv.j); return; }
        res.status(200).json({ lista: fila.datos._prefieres || [] }); return;
      }
      let filaOk = null, quien = "", aviso = null;
      const out = await cambiar("slug=eq." + slug, fila => {
        const rv = revisar(fila, b.s); if (rv.status) return rv;
        quien = rv.soy || (b.quien === "de" || b.quien === "para" ? b.quien : "");
        if (!quien) return corta(400, "Falta saber quién eres");
        const lista = (fila.datos._prefieres || []).slice(), d = fila.datos, yo = (quien === "de" ? d.de : d.para) || "Alguien";
        if (b.op === "enviar") {
          const k = Math.round(+b.k), e = Math.round(+b.elige);
          if (!(k >= 0 && k < PREF_N) || (e !== 0 && e !== 1)) return corta(400, "Pregunta no válida");
          if (lista.some(x => x.k === k && x.de === quien && x.adivina == null)) return corta(409, "Ya le mandaste esa pregunta");
          lista.push({ id: rand(4), k, de: quien, elige: e, adivina: null, at: Date.now() });
          while (lista.length > 80) lista.shift();
          aviso = { title: "🤔 " + txtAviso(yo, 30) + " te mandó un ¿Qué preferirías?", body: "Adivina qué eligió.", tag: "prefieres-" + slug };
        } else if (b.op === "adivinar") {
          const it = lista.find(x => x.id === String(b.id || ""));
          const g = Math.round(+b.adivina);
          if (!it || it.de === quien) return corta(400, "Esa pregunta no es para ti");
          if (it.adivina != null) return { status: 200, j: { lista } };
          if (g !== 0 && g !== 1) return corta(400, "Elige A o B");
          Object.assign(it, { adivina: g, atR: Date.now() });
          aviso = { title: (g === it.elige ? "✔ " : "✖ ") + txtAviso(yo, 30) + (g === it.elige ? " adivinó lo que elegiste" : " no adivinó lo que elegiste"), body: "Mira su respuesta en ¿Qué preferirías?", tag: "prefieres-r-" + slug };
        } else return corta(400, "Acción no válida");
        filaOk = fila;
        return { cambio: { datos: Object.assign({}, fila.datos, { _prefieres: lista }) }, ok: { lista } };
      }, "No se pudo guardar");
      if (out.status === 200 && filaOk && aviso)
        await avisar(filaOk, [{ para: quien === "de" ? "Ella" : "Él", aviso: Object.assign(aviso, { url: quien === "para" ? "/amor/crear/#juegos" : "/amor/cuarto/?r=" + slug + "#juego=prefieres" }) }], String(b.ep || ""));
      res.status(out.status).json(out.j);
      return;
    }

    /* Minijuegos (topo, Miso Rush, puzzle): récord de cada uno en datos._records = { de: {juego: valor}, para: {...} }.
       Topo y Miso Rush: más es mejor. Puzzle: segundos, menos es mejor. */
    if (b.accion === "record") {
      const slug = slugOk(b.r), juego = String(b.juego || ""), menos = juego === "puzzle";
      if (b.op === "leer") {
        const r0 = await db("amor_regalos?select=id,token_hash,datos&slug=eq." + slug);
        const fila = r0.ok && Array.isArray(r0.j) && r0.j[0];
        const rv = revisar(fila, b.s); if (rv.status) { res.status(rv.status).json(rv.j); return; }
        res.status(200).json({ records: fila.datos._records || { de: {}, para: {} } }); return;
      }
      if (!["topo", "miso", "puzzle"].includes(juego)) { res.status(400).json({ error: "Ese juego no existe" }); return; }
      const v = Math.round(+b.valor);
      if (!(v >= (menos ? 1 : 0) && v <= 100000)) { res.status(400).json({ error: "Puntaje no válido" }); return; }
      let filaOk = null, quien = "", nuevoTop = false;
      const out = await cambiar("slug=eq." + slug, fila => {
        const rv = revisar(fila, b.s); if (rv.status) return rv;
        quien = rv.soy || (b.quien === "de" || b.quien === "para" ? b.quien : "");
        if (!quien) return corta(400, "Falta saber quién eres");
        const rc = Object.assign({ de: {}, para: {} }, fila.datos._records || {}), ant = rc[quien][juego];
        if (ant != null && (menos ? v >= ant : v <= ant)) return { status: 200, j: { records: rc, mejor: false } };
        const otro = rc[quien === "de" ? "para" : "de"][juego];
        nuevoTop = otro != null && (menos ? v < otro : v > otro);
        rc[quien] = Object.assign({}, rc[quien], { [juego]: v });
        filaOk = fila;
        return { cambio: { datos: Object.assign({}, fila.datos, { _records: rc }) }, ok: { records: rc, mejor: true } };
      }, "No se pudo guardar el récord");
      if (out.status === 200 && filaOk && nuevoTop) {
        const d = filaOk.datos, yo = quien === "de" ? d.de : d.para, nom = { topo: "Pégale al topo", miso: "Miso Rush", puzzle: "Puzzle" }[juego];
        await avisar(filaOk, [{ para: quien === "de" ? "Ella" : "Él", aviso: { title: "🏆 " + txtAviso(yo || "Alguien", 30) + " te superó en " + nom,
          body: "Nuevo récord: " + (menos ? v + " s" : v + " puntos") + ". ¿Le ganas?", url: quien === "para" ? "/amor/crear/#juegos" : "/amor/cuarto/?r=" + slug + "#juego=minijuegos", tag: "record-" + slug + "-" + juego } }], String(b.ep || ""));
      }
      res.status(out.status).json(out.j);
      return;
    }

    /* Juego de preguntas (inspirado en SUSH): cada uno responde una categoría y, cuando los dos la terminan, se comparan.
       datos._preguntas = { de: {cat: [índices]}, para: {cat: [índices]} }. Una vez respondida, la categoría no se cambia. */
    if (b.accion === "preguntas") {
      const slug = slugOk(b.r);
      if (b.op === "leer") {
        const r0 = await db("amor_regalos?select=id,token_hash,datos&slug=eq." + slug);
        const fila = r0.ok && Array.isArray(r0.j) && r0.j[0];
        const rv = revisar(fila, b.s); if (rv.status) { res.status(rv.status).json(rv.j); return; }
        res.status(200).json({ resp: fila.datos._preguntas || { de: {}, para: {} } }); return;
      }
      const cat = String(b.cat || ""), forma = PREG_CATS[cat];
      if (!forma) { res.status(400).json({ error: "Esa categoría no existe" }); return; }
      const resp = Array.isArray(b.resp) ? b.resp.map(x => Math.round(+x)) : [];
      if (resp.length !== forma[0] || resp.some(x => !(x >= 0 && x < forma[1]))) { res.status(400).json({ error: "Faltan respuestas" }); return; }
      let filaOk = null, quien = "";
      const out = await cambiar("slug=eq." + slug, fila => {
        const rv = revisar(fila, b.s); if (rv.status) return rv;
        quien = rv.soy || (b.quien === "de" || b.quien === "para" ? b.quien : "");
        if (!quien) return corta(400, "Falta saber quién eres");
        const pr = Object.assign({ de: {}, para: {} }, fila.datos._preguntas || {});
        if (pr[quien][cat]) return { status: 200, j: { resp: pr, ya: true } };
        pr[quien] = Object.assign({}, pr[quien], { [cat]: resp });
        filaOk = fila;
        return { cambio: { datos: Object.assign({}, fila.datos, { _preguntas: pr }) }, ok: { resp: pr } };
      }, "No se pudieron guardar tus respuestas");
      if (out.status === 200 && filaOk && !out.j.ya) {
        const d = filaOk.datos, yo = quien === "de" ? d.de : d.para, otro = quien === "de" ? "para" : "de";
        const ambos = out.j.resp && out.j.resp[otro] && out.j.resp[otro][cat];
        await avisar(filaOk, [{ para: otro === "de" ? "Él" : "Ella", aviso: { title: ambos ? "💬 ¡Ya están los resultados!" : "💬 " + txtAviso(yo || "Alguien", 30) + " respondió sus preguntas",
          body: ambos ? "Miren cuántas respuestas coincidieron." : "Te toca a ti: responde y comparen.", url: otro === "de" ? "/amor/crear/#juegos" : "/amor/cuarto/?r=" + slug + "#juego=preguntas", tag: "preguntas-" + slug } }], String(b.ep || ""));
      }
      res.status(out.status).json(out.j);
      return;
    }

    /* Regalo abierto: al volver a cargarlo se muestra el menú (Ver regalo, VirPet Monster, Escape Room) en cualquier celular.
       Se guarda en datos._abierto = { at (primera vez), juegos (desbloqueó los juegos), atJuegos }. Quien regala no lo marca. */
    if (b.accion === "abierto") {
      const slug = slugOk(b.r);
      const out = await cambiar("slug=eq." + slug, fila => {
        const rv = revisar(fila, b.s); if (rv.status) return rv;
        const ab = fila.datos._abierto || null;
        if (rv.soy === "de") return { status: 200, j: { abierto: !!ab, juegos: !!(ab && ab.juegos), cabina: !!(ab && ab.cabina) } };
        const nuevo = Object.assign({ at: Date.now() }, ab || {});
        let hay = !ab;
        if (b.juegos && !nuevo.juegos) { nuevo.juegos = true; nuevo.atJuegos = Date.now(); hay = true; }
        if (b.cabina && !nuevo.cabina) { nuevo.cabina = true; nuevo.atCabina = Date.now(); hay = true; } // la cabina se desbloquea al terminar el corazón
        if (!hay) return { status: 200, j: { abierto: true, juegos: !!nuevo.juegos, cabina: !!nuevo.cabina } }; // nada nuevo: no escribe
        return { cambio: { datos: Object.assign({}, fila.datos, { _abierto: nuevo }) }, ok: { abierto: true, juegos: !!nuevo.juegos, cabina: !!nuevo.cabina } };
      }, "No se pudo guardar");
      res.status(out.status).json(out.j);
      return;
    }

    /* Cabina telefónica del cuarto: quien recibe le responde a quien regala con una carta, un mensaje de voz o una foto.
       datos._cabina = [{id, k:"carta"|"voz"|"foto", t (carta o pie de foto), pl (plantilla), ruta, at, visto}] (privado: nunca sale en la vista pública).
       Los archivos van en resp/ID/ del bucket: no gastan la cuota de 15 MB de quien regala. Solo quien regala lee el contenido. */
    if (b.accion === "cabina") {
      const slug = slugOk(b.r), op = String(b.op || "");
      const CAB_TIPOS = { voz: ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/x-m4a", "audio/aac"], foto: ["image/webp", "image/jpeg"] };
      if (op === "subir") {
        const r0 = await db("amor_regalos?select=id,token_hash,datos&slug=eq." + slug);
        const fila = r0.ok && Array.isArray(r0.j) && r0.j[0];
        const rv = revisar(fila, b.s); if (rv.status) { res.status(rv.status).json(rv.j); return; }
        if (rv.soy === "de") { res.status(403).json({ error: "La cabina es para quien recibe el regalo" }); return; }
        const clase = b.clase === "voz" ? "voz" : b.clase === "foto" ? "foto" : "";
        const tipo = String(b.tipo || "").split(";")[0];
        if (!clase || !CAB_TIPOS[clase].includes(tipo)) { res.status(415).json({ error: "Ese tipo de archivo no se puede enviar" }); return; }
        const bytes = Math.round(+b.bytes || 0);
        if (bytes <= 0 || bytes > CAB_MAX_ARCHIVO) { res.status(413).json({ error: "El archivo puede pesar hasta 6 MB" }); return; }
        const r1 = await st("object/list/" + BUCKET, { method: "POST", body: JSON.stringify({ prefix: "resp/" + fila.id, limit: 100, offset: 0 }) });
        const fs = r1.ok && Array.isArray(r1.j) ? r1.j.filter(f => f.id) : [];
        if (fs.length >= CAB_MAX || pesoDe(fs) + bytes > CAB_CUOTA) { res.status(413).json({ error: "La cabina ya está llena de mensajes" }); return; }
        const ruta = "resp/" + fila.id + "/" + clase + "-" + rand(6) + "." + TIPOS[tipo];
        const r = await st("object/upload/sign/" + BUCKET + "/" + ruta, { method: "POST", body: "{}" });
        if (!r.ok || !r.j || !r.j.url) { res.status(502).json({ error: "No se pudo preparar el envío" }); return; }
        res.status(200).json({ ruta, subida: URL_ + "/storage/v1" + r.j.url });
        return;
      }
      if (op === "enviar") {
        const k = ["carta", "voz", "foto"].includes(b.k) ? b.k : "";
        if (!k) { res.status(400).json({ error: "¿Qué quieres enviar?" }); return; }
        let filaOk = null, item = null;
        const out = await cambiar("slug=eq." + slug, fila => {
          const rv = revisar(fila, b.s); if (rv.status) return rv;
          if (rv.soy === "de") return corta(403, "La cabina es para quien recibe el regalo");
          const lista = fila.datos._cabina || [];
          if (lista.length >= CAB_MAX) return corta(413, "La cabina ya está llena de mensajes");
          const t = String(b.t == null ? "" : b.t).slice(0, k === "carta" ? 3000 : 160).trim();
          if (k === "carta" && !t) return corta(400, "Escribe tu carta antes de enviarla");
          const ruta = String(b.ruta || "");
          const rutaOk = new RegExp("^resp/" + fila.id + "/" + k + "-[0-9a-f]{12}\\.[a-z0-9]{2,4}$").test(ruta);
          if (k !== "carta" && !rutaOk) return corta(400, "Falta el archivo");
          item = { id: rand(4), k, t, pl: String(b.pl || "").replace(/[^a-z0-9-]/g, "").slice(0, 20), ruta: k === "carta" ? "" : ruta, at: Date.now(), visto: false };
          filaOk = fila;
          return { cambio: { datos: Object.assign({}, fila.datos, { _cabina: [...lista, item] }) }, ok: { ok: true, n: lista.length + 1 } };
        }, "No se pudo enviar");
        if (out.status === 200 && filaOk) {
          const quien = txtAviso(filaOk.datos.para || "Alguien", 30);
          const que = { carta: "una carta ✉️", voz: "un mensaje de voz 🎙️", foto: "una foto 📷" }[k];
          await avisar(filaOk, [{ para: "", aviso: { title: "📞 " + quien + " te respondió", body: "Te mandó " + que + " desde la cabina telefónica.",
            url: "/amor/crear/#respuestas", tag: "cabina-" + slug } }], String(b.ep || ""));
        }
        res.status(out.status).json(out.j);
        return;
      }
      if (op === "leer" || op === "visto") {
        if (op === "visto") {
          const out = await cambiar("slug=eq." + slug, fila => {
            const rv = revisar(fila, b.s); if (rv.status) return rv;
            if (rv.soy !== "de") return corta(403, "Solo quien regala puede leer la cabina");
            const lista = fila.datos._cabina || [];
            if (!lista.some(x => !x.visto)) return { status: 200, j: { ok: true } };
            return { cambio: { datos: Object.assign({}, fila.datos, { _cabina: lista.map(x => Object.assign({}, x, { visto: true })) }) }, ok: { ok: true } };
          }, "No se pudo guardar");
          res.status(out.status).json(out.j);
          return;
        }
        const r0 = await db("amor_regalos?select=id,token_hash,datos&slug=eq." + slug);
        const fila = r0.ok && Array.isArray(r0.j) && r0.j[0];
        const rv = revisar(fila, b.s); if (rv.status) { res.status(rv.status).json(rv.j); return; }
        const lista = fila.datos._cabina || [];
        // quien recibe solo ve cuántos mensajes y de qué tipo mandó (sin el contenido: el link del regalo puede tenerlo alguien más)
        if (rv.soy !== "de") { res.status(200).json({ n: lista.length, enviados: lista.map(x => ({ k: x.k, at: x.at })), max: CAB_MAX }); return; }
        res.status(200).json({ n: lista.length, max: CAB_MAX, items: lista.slice().reverse().map(x => ({ id: x.id, k: x.k, t: x.t, at: x.at, visto: !!x.visto, url: x.ruta ? base + x.ruta : "" })) });
        return;
      }
      res.status(400).json({ error: "Acción desconocida" });
      return;
    }

    /* Contraseña de quien recibe (opcional): con ella, nadie más abre el regalo aunque toque la tarjeta */
    if (b.accion === "entrarPara") {
      const r0 = await db("amor_regalos?select=id,datos&slug=eq." + slugOk(b.r));
      const fila = r0.ok && Array.isArray(r0.j) && r0.j[0];
      if (!fila) { res.status(404).json({ error: "Este regalo no existe" }); return; }
      const pv = privDe(fila.datos);
      if (pv.off) { res.status(403).json({ error: "Este regalo está deshabilitado" }); return; }
      if (!pv.passPara) { res.status(400).json({ error: "Este regalo no tiene contraseña" }); return; }
      if (!passOk(String(b.pass || ""), pv.passPara)) { res.status(401).json({ error: "La contraseña no es correcta" }); return; }
      res.status(200).json({ token: sesionPara(fila.id, pv.passPara) });
      return;
    }
    if (b.accion === "clavePara") {
      const out = await cambiar("slug=eq." + slugOk(b.r), async fila => {
        if (!fila) return corta(404, "Este regalo no existe");
        const pv = Object.assign({}, privDe(fila.datos));
        if (pv.off) return corta(403, "Este regalo está deshabilitado");
        const soy = quienEs(fila, b.s);
        if (soy === "de") return corta(403, "Esta contraseña es solo de quien recibe el regalo");
        if (pv.passPara && !(soy === "para" && passOk(String(b.passActual || ""), pv.passPara))) return corta(401, "La contraseña actual no es correcta");
        let ok;
        if (b.quitar) { delete pv.passPara; delete pv.emailPara; ok = { ok: true, protegido: false }; }
        else {
          const nueva = String(b.passNueva || "");
          if (nueva.length < 6) return corta(400, "La contraseña debe tener al menos 6 caracteres");
          const email = String(b.email || "").trim().toLowerCase().slice(0, 120);
          if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return corta(400, "Revisa el correo");
          pv.passPara = passHash(nueva);
          if ("email" in b) pv.emailPara = email;
          ok = { ok: true, protegido: true, token: sesionPara(fila.id, pv.passPara) };
        }
        return { cambio: { datos: Object.assign({}, fila.datos, { _priv: pv }) }, ok };
      }, "No se pudo guardar la contraseña");
      res.status(out.status).json(out.j);
      return;
    }

    const row = await duenio(b.id, b.token);
    if (!row) { res.status(401).json({ error: "El link de edición no es válido" }); return; }

    if (b.accion === "guardar") {
      const limpio = limpiar(b.datos, row.id);
      if (JSON.stringify(limpio).length > 80000) { res.status(413).json({ error: "El regalo tiene demasiado texto" }); return; }
      const peso = pesoDe(await archivos(row.id));
      const out = await cambiar("id=eq." + row.id, fila => {
        if (!fila || quienEs(fila, b.token) !== "de") return corta(401, "El link de edición no es válido");
        const datos = Object.assign({}, limpio, privados(fila.datos)); // correo, contraseña de quien recibe y mascota: no se pisan
        datos.cuaderno = ajustarCuaderno(fila.datos, limpio); // el cuaderno lo editan los dos: no se pisa
        return { cambio: { datos, peso }, ok: { ok: true, peso } };
      });
      res.status(out.status).json(out.j);
      return;
    }

    if (b.accion === "perfil") {
      const correoNuevo = "email" in b ? String(b.email || "").trim().toLowerCase().slice(0, 120) : "";
      const otrosCorreo = correoNuevo ? (await regalosDeCorreo(correoNuevo)) || [] : [];
      const out = await cambiar("id=eq." + row.id, fila => {
        if (!fila || quienEs(fila, b.token) !== "de") return corta(401, "El link de edición no es válido");
        const pv = Object.assign({}, privDe(fila.datos)), cambio = {};
        if ("email" in b) {
          const email = String(b.email || "").trim().toLowerCase().slice(0, 120);
          if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return corta(400, "Revisa el correo");
          if (email && email !== String(pv.email || "").toLowerCase() && otrosCorreo.some(f => f.id !== fila.id)) return corta(409, "Ese correo ya tiene un regalo. Usa otro.");
          pv.email = email;
        }
        if ("off" in b) pv.off = !!b.off;
        if (b.quitarPara) { delete pv.passPara; delete pv.emailPara; } // si quien recibe olvidó su contraseña
        let th = fila.token_hash;
        if (b.passNueva != null) {
          const nueva = String(b.passNueva);
          if (nueva.length < 6) return corta(400, "La contraseña debe tener al menos 6 caracteres");
          if (String(th).startsWith("scrypt$") && !passOk(String(b.passActual || ""), th)) return corta(401, "La contraseña actual no es correcta");
          th = cambio.token_hash = passHash(nueva);
          delete pv.reset; // un enlace de "olvidé mi contraseña" pendiente deja de servir
        }
        cambio.datos = Object.assign({}, fila.datos, { _priv: pv });
        return { cambio, ok: { ok: true, perfil: { email: pv.email || "", off: !!pv.off, conClave: String(th).startsWith("scrypt$"), paraClave: !!pv.passPara },
          token: cambio.token_hash ? sesion(fila.id, th) : undefined } };
      }, "No se pudo guardar el perfil");
      res.status(out.status).json(out.j);
      return;
    }

    if (b.accion === "subir") {
      const ext = TIPOS[String(b.tipo || "").split(";")[0]];
      if (!ext) { res.status(415).json({ error: "Ese tipo de archivo no se puede subir" }); return; }
      const bytes = Math.round(+b.bytes || 0);
      if (bytes <= 0 || bytes > MAX_ARCHIVO) { res.status(413).json({ error: "Cada archivo puede pesar hasta 8 MB" }); return; }
      const fs = await archivos(row.id);
      if (fs.length >= MAX_ARCHIVOS) { res.status(413).json({ error: "Llegaste al máximo de archivos" }); return; }
      if (pesoDe(fs) + bytes > CUOTA) { res.status(413).json({ error: "Se acabó el espacio del regalo (15 MB)" }); return; }
      const clase = String(b.clase || "archivo").replace(/[^a-z]/g, "").slice(0, 10) || "archivo";
      const ruta = row.id + "/" + clase + "-" + rand(6) + "." + ext;
      const r = await st("object/upload/sign/" + BUCKET + "/" + ruta, { method: "POST", body: "{}" });
      if (!r.ok || !r.j || !r.j.url) { res.status(502).json({ error: "No se pudo preparar la subida" }); return; }
      res.status(200).json({ ruta, subida: URL_ + "/storage/v1" + r.j.url });
      return;
    }

    if (b.accion === "borrar") {
      const rutas = (Array.isArray(b.rutas) ? b.rutas : [])
        .filter(x => typeof x === "string" && x.startsWith(row.id + "/") && RUTA.test(x)).slice(0, 5);
      if (rutas.length) await st("object/" + BUCKET, { method: "DELETE", body: JSON.stringify({ prefixes: rutas }) });
      res.status(200).json({ ok: true });
      return;
    }

    res.status(400).json({ error: "Acción desconocida" });
  } catch (e) {
    console.error("REGALO_ERROR " + e.message);
    res.status(500).json({ error: "Error del servidor" });
  }
};

// Para /api/avisos (el envío programado cada 10 minutos)
module.exports.interno = { ESTADOS_DESPACHO, db: (p, o) => db(p, o), cambiar: (f, fn, e) => cambiar(f, fn, e), avisar: (f, i, s) => avisar(f, i, s), conAvisos: (d, l) => conAvisos(d, l) };

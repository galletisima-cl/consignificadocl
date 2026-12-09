// Webpay Plus (Transbank). Tres formas de cobrar, en este orden:
//   1. Claves propias: WEBPAY_ENVIRONMENT="production" + WEBPAY_COMMERCE_CODE + WEBPAY_API_KEY en Vercel (cuando ConSignificado tenga las suyas).
//   2. PUENTE (sitio publicado sin claves propias): galletisima.cl crea y confirma el pago con SUS claves
//      (app/api/webpay/consignificado en el repo galletisima-cl). Las órdenes llevan "CS-" para distinguirlas de las de la tienda.
//   3. Ambiente de integración (pruebas de Transbank): en vistas previas y en este computador.
// Precio: el regalo se arma gratis y se paga al activarlo para que quien recibe lo pueda abrir.
const { Environment, IntegrationApiKeys, IntegrationCommerceCodes, Options, WebpayPlus } = require("transbank-sdk");

const PRODUCCION = String(process.env.WEBPAY_ENVIRONMENT || "").trim() === "production";
const PUENTE = String(process.env.WEBPAY_PUENTE || "https://www.galletisima.cl/api/webpay/consignificado").trim();
const SITIO_PUBLICADO = process.env.VERCEL_ENV === "production";
const MODO = PRODUCCION ? "propio" : SITIO_PUBLICADO ? "puente" : "integracion";
const PRECIO_NORMAL = 24990;
// Oferta de Navidad: solo el regalo digital. Vence al terminar el 31 de diciembre (hora de Chile).
const OFERTA = { nombre: "Oferta de Navidad", precio: 4990, hasta: "2026-12-31T23:59:59-03:00" };
// Los regalos gratuitos (QR) registrados desde esta fecha se pagan para activarlos; los anteriores siguen gratis.
const PAGO_DESDE = "2026-12-08T00:00:00-03:00";

/* Códigos de descuento. El repositorio es público, así que el código NO se escribe aquí: solo su huella (sha256 del código en mayúsculas).
   tipo: "final" = el regalo queda en `valor` pesos · "pct" = `valor` por ciento menos · "monto" = `valor` pesos menos. hasta: vence (opcional).
   Para agregar uno: node -e "console.log(require('crypto').createHash('sha256').update('MICODIGO').digest('hex'))" */
const DESCUENTOS = [
  { h: "33341c411d0644b4ccd1de42625409f479d63240fd3b6413772a5734cc2f36dc", nombre: "Descuento de prueba", tipo: "final", valor: 200, hasta: "2027-01-31T23:59:59-03:00" },
];
const huella = c => require("crypto").createHash("sha256").update(String(c || "").trim().toUpperCase()).digest("hex");
function descuento(codigo, ahora = Date.now()) {
  if (!codigo) return null;
  const d = DESCUENTOS.find(x => x.h === huella(codigo));
  if (!d || (d.hasta && ahora > Date.parse(d.hasta))) return null;
  return d;
}
const MINIMO = 50; // nunca se cobra menos de $50
function precio(ahora = Date.now(), codigo = "") {
  const oferta = ahora <= Date.parse(OFERTA.hasta);
  const base = oferta ? OFERTA.precio : PRECIO_NORMAL;
  const out = { monto: base, normal: PRECIO_NORMAL, oferta: oferta ? { nombre: OFERTA.nombre, hasta: OFERTA.hasta } : null, descuento: null };
  if (codigo) {
    const d = descuento(codigo, ahora);
    if (!d) return Object.assign(out, { codigoMalo: true });
    const m = d.tipo === "final" ? d.valor : d.tipo === "pct" ? Math.round(base * (100 - d.valor) / 100) : base - d.valor;
    Object.assign(out, { monto: Math.max(MINIMO, Math.min(base, Math.round(m))), antes: base, descuento: { codigo: String(codigo).trim().toUpperCase(), nombre: d.nombre } });
  }
  return out;
}
function transaccion() {
  if (PRODUCCION) {
    const cc = process.env.WEBPAY_COMMERCE_CODE, key = process.env.WEBPAY_API_KEY;
    if (!cc || !key) throw new Error("Faltan WEBPAY_COMMERCE_CODE y WEBPAY_API_KEY para cobrar con Webpay.");
    return new WebpayPlus.Transaction(new Options(cc, key, Environment.Production));
  }
  return new WebpayPlus.Transaction(new Options(IntegrationCommerceCodes.WEBPAY_PLUS, IntegrationApiKeys.WEBPAY, Environment.Integration));
}
async function puente(body) {
  /* redirect "manual": si galletisima.cl redirige (www ↔ sin www) un POST, fetch lo convertiría en GET y el puente fallaría sin decir por qué */
  const r = await fetch(PUENTE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), redirect: "manual", signal: AbortSignal.timeout(15000) });
  if (r.status >= 300 && r.status < 400) throw new Error("el puente redirige (" + r.status + ") a " + (r.headers.get("location") || "?") + ": revisa WEBPAY_PUENTE");
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "el puente de pagos respondió " + r.status);
  return j;
}
/* crear y confirmar iguales en los tres modos; confirmar devuelve los campos de commit de Transbank.
   9 dic: crear siempre devuelve {url, token}; si falta alguno, error claro (antes el formulario se enviaba sin dirección y Webpay no se abría) */
async function crear(buyOrder, sessionId, monto, retorno) {
  const t = MODO === "puente" ? await puente({ op: "crear", buyOrder, sessionId, amount: monto, returnUrl: retorno })
    : await transaccion().create(buyOrder, sessionId, monto, retorno);
  const d = (t && t.data) || {};
  const url = (t && (t.url || t.redirectUrl)) || d.url, token = (t && (t.token || t.token_ws)) || d.token;
  if (!url || !token) throw new Error("Webpay no devolvió url y token (" + MODO + "): " + Object.keys(t || {}).join(",").slice(0, 80));
  return { url, token };
}
async function confirmar(token) {
  if (MODO === "puente") { const j = await puente({ op: "confirmar", token }); return Object.assign(j, { card_detail: { card_number: j.card_number || "" } }); }
  return transaccion().commit(token);
}
const nuevaOrden = () => ("CS-" + Date.now().toString(36) + require("crypto").randomBytes(3).toString("hex")).toUpperCase().slice(0, 26);
// ¿Este regalo necesita pago para que quien recibe lo abra? Solo los gratuitos (QR) nuevos; las tarjetas NFC ya vienen pagadas.
function porPagar(d) {
  const p = (d && d._priv) || {};
  if (p.plan !== "gratis" || p.pago) return false;
  const reg = Date.parse(p.registrado || "");
  return !isNaN(reg) && reg >= Date.parse(PAGO_DESDE);
}
const retorno = req => {
  const h = (req.headers || {})["x-forwarded-host"] || (req.headers || {}).host || "consignificado.cl";
  const proto = /^localhost|^127\./.test(h) ? "http" : "https";
  return proto + "://" + h + "/api/pago";
};
module.exports = { PRODUCCION, MODO, PRECIO_NORMAL, OFERTA, descuentos: () => DESCUENTOS.map(({ h, ...x }) => x), precio, transaccion, crear, confirmar, nuevaOrden, porPagar, retorno };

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
   tipo: "final" = el regalo queda en `valor` pesos · "pct" = `valor` por ciento menos · "monto" = `valor` pesos menos
         · "gratis" = se activa sin pagar y sin pasar por Webpay. hasta: vence (opcional). unico: sirve para un solo regalo.
   Para agregar uno: node -e "console.log(require('crypto').createHash('sha256').update('MICODIGO').digest('hex'))" */
const DESCUENTOS = [
  { h: "33341c411d0644b4ccd1de42625409f479d63240fd3b6413772a5734cc2f36dc", nombre: "Descuento de prueba", tipo: "final", valor: 200, hasta: "2027-01-31T23:59:59-03:00" },
  /* 12 dic: 10 códigos de regalo gratis, un solo uso cada uno (el uso queda en amor_tarjetas, lote "Códigos gratis") */
  { h: "7f786b532ebdb53e7d58db32db0313447c68e1144306682bd430cda7ffb50e2b", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "579e3655cb680355192e9b868fb6c7306bcecc12035ea1736619bf650071f10e", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "f75d6bc970b7fa40b7402b57a0a222cade8cd6bf799adb21844dc8e4ba3b2ed9", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "887c9f05486cfaaa7bf8ecc2ceda51eeb08c67b52820013f6f05fa5131f696af", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "6dbac3bf397dfa1260a3393c60721fca0f385340c709786b4e8228a89a9cc2d7", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "dd4b03b8a078e149a29b8036eb70240a62301be3c26e96e9d664bf9c2f66cb49", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "7246b9af86f3e447820c486fe578993c62346547729d6113f99ad31cf7619295", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "a0876764947490b9d7eff52e544ee74031d5e83add9338276c1e37e038cfaf4f", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "0e3460eea6013c8a018c32c9ae274d445c9bd0523b3e6711862f5b174a483bb5", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "5b49d4eb387d8f0a7a61c0f399b08dd8c2b6784b2be5036cd1aae2c86cc38dd4", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  /* 13 dic: 10 códigos gratis más para seguidores de Instagram, un solo uso cada uno (mismo lote "Códigos gratis") */
  { h: "34633abcc9d21773e5b173244ca5ad1a92d6b269e67da8330345cfa6444c7906", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "dffccd3907f3f2d75f0d648ae325efd257ddfa0e2d02c583af44a7de03adda1e", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "6e8315075455cc4c4ffefdfa6484276da4bcf256b69be67b3643b9929c459794", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "42b384f18c60cf0dff74bf79903b30cf158cfaa93623c80d911d21a1209bb25b", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "2fe2cd2ccdcb8267dc245b03f4c7d07124fef594f0a69799f8ba582100efba20", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "212605f6a27803e6416121435b05e9e2259daeb666f629aaa0c53b401bfce838", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "b01ae90a083bdf8a5e01eac71341ffcab2d41d4868d2ef0d4a80b762d3c378c3", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "3d56f85773cec8272d02e0cfe56582054e3795e19b75559d89b19cc7a2cafb2e", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "f7568d5cbe31fbf4597b0b7b0c4b7a12d9b0e0edefbc1e56f08af2bd798b7f9e", nombre: "Regalo gratis", tipo: "gratis", unico: true },
  { h: "840a412730c09df30b102f7e725b26c1981c2df5b6cfd68f7c4977772475ca00", nombre: "Regalo gratis", tipo: "gratis", unico: true },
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
    const desc = { codigo: String(codigo).trim().toUpperCase(), nombre: d.nombre };
    if (d.tipo === "gratis") return Object.assign(out, { monto: 0, antes: base, gratis: true, descuento: Object.assign(desc, { unico: !!d.unico }) });
    const m = d.tipo === "final" ? d.valor : d.tipo === "pct" ? Math.round(base * (100 - d.valor) / 100) : base - d.valor;
    Object.assign(out, { monto: Math.max(MINIMO, Math.min(base, Math.round(m))), antes: base, descuento: Object.assign(desc, { unico: !!d.unico }) });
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
/* clave con la que se anota el uso de un código de un solo uso (no guarda el código, solo parte de su huella) */
const usoCodigo = c => "uso-" + huella(c).slice(0, 24);
module.exports = { usoCodigo, PRODUCCION, MODO, PRECIO_NORMAL, OFERTA, descuentos: () => DESCUENTOS.map(({ h, ...x }) => x), precio, transaccion, crear, confirmar, nuevaOrden, porPagar, retorno };

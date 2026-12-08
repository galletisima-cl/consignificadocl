// Webpay Plus (Transbank): el mismo tipo de conexión que galletisima.cl (lib/webpay.ts), con las mismas variables de entorno.
//   WEBPAY_ENVIRONMENT = "production" para cobrar de verdad; cualquier otro valor (o sin definir) = ambiente de integración (pruebas)
//   WEBPAY_COMMERCE_CODE y WEBPAY_API_KEY = código de comercio y llave secreta (solo en producción; se configuran en Vercel, nunca en el código)
// Precio: el regalo se arma gratis y se paga al activarlo para que quien recibe lo pueda abrir.
const { Environment, IntegrationApiKeys, IntegrationCommerceCodes, Options, WebpayPlus } = require("transbank-sdk");

const PRODUCCION = String(process.env.WEBPAY_ENVIRONMENT || "").trim() === "production";
const PRECIO_NORMAL = 24990;
// Oferta de Navidad: solo el regalo digital. Vence al terminar el 31 de diciembre (hora de Chile).
const OFERTA = { nombre: "Oferta de Navidad", precio: 4990, hasta: "2026-12-31T23:59:59-03:00" };
// Los regalos gratuitos (QR) registrados desde esta fecha se pagan para activarlos; los anteriores siguen gratis.
const PAGO_DESDE = "2026-12-08T00:00:00-03:00";

function precio(ahora = Date.now()) {
  const oferta = ahora <= Date.parse(OFERTA.hasta);
  return { monto: oferta ? OFERTA.precio : PRECIO_NORMAL, normal: PRECIO_NORMAL, oferta: oferta ? { nombre: OFERTA.nombre, hasta: OFERTA.hasta } : null };
}
function transaccion() {
  if (PRODUCCION) {
    const cc = process.env.WEBPAY_COMMERCE_CODE, key = process.env.WEBPAY_API_KEY;
    if (!cc || !key) throw new Error("Faltan WEBPAY_COMMERCE_CODE y WEBPAY_API_KEY para cobrar con Webpay.");
    return new WebpayPlus.Transaction(new Options(cc, key, Environment.Production));
  }
  return new WebpayPlus.Transaction(new Options(IntegrationCommerceCodes.WEBPAY_PLUS, IntegrationApiKeys.WEBPAY, Environment.Integration));
}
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
module.exports = { PRODUCCION, precio, transaccion, porPagar, retorno };

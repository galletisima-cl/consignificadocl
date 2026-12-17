// Vuelta desde Webpay. Transbank devuelve a quien pagó a esta dirección:
//   - pago terminado (aprobado o rechazado): token_ws (por POST o GET) → se confirma (commit) y, si está AUTORIZADO, se activa el regalo
//   - pago abandonado o anulado en el formulario: TBK_TOKEN (+ TBK_ORDEN_COMPRA, TBK_ID_SESION), sin token_ws
//   - tiempo agotado: solo TBK_ORDEN_COMPRA y TBK_ID_SESION
// Después redirige al inicio de quien regala (/amor/crear/?pago=ok|rechazado|anulado|error).
const W = require("./_webpay");
const { cambiar } = require("./regalo").interno;

const leer = req => new Promise(ok => {
  if (req.body && typeof req.body === "object") return ok(req.body);
  if (typeof req.body === "string") return ok(Object.fromEntries(new URLSearchParams(req.body)));
  let t = ""; req.on("data", c => { t += c; }); req.on("end", () => ok(Object.fromEntries(new URLSearchParams(t)))); req.on("error", () => ok({}));
});
const ir = (res, estado) => { res.setHeader("Cache-Control", "no-store"); res.writeHead(303, { Location: "/amor/crear/?pago=" + estado }); res.end(); };

module.exports = async (req, res) => {
  try {
    const b = Object.assign({}, req.query || {}, req.method === "POST" ? await leer(req) : {});
    const token = String(b.token_ws || "").trim();
    if (!token) {
      /* 17 dic: se anota que la persona anuló en Webpay (o que se le acabó el tiempo), para distinguirlo de un pago que quedó en el aire */
      const slugA = String(b.TBK_ID_SESION || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 60), orden = String(b.TBK_ORDEN_COMPRA || "").slice(0, 26);
      if (slugA && orden) await cambiar("slug=eq." + slugA, fila => {
        const d = (fila && fila.datos) || {}, p = Object.assign({}, d._priv || {}), lista = (Array.isArray(p.pagos) ? p.pagos : []).map(x => Object.assign({}, x));
        const it = lista.find(x => x.buyOrder === orden && x.estado === "pendiente");
        if (!it) return { status: 404, j: {} };
        Object.assign(it, { estado: b.TBK_TOKEN ? "anulado" : "vencido", at2: new Date().toISOString() });
        return { cambio: { datos: Object.assign({}, d, { _priv: Object.assign(p, { pagos: lista }) }) }, ok: {} };
      }).catch(e => console.error("Webpay: no se pudo anotar el pago anulado", e));
      return ir(res, "anulado");
    }
    const r = await W.confirmar(token);
    const slug = String(r.session_id || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 60);
    const aprobado = r.response_code === 0 && r.status === "AUTHORIZED";
    if (!slug) return ir(res, "error");
    const out = await cambiar("slug=eq." + slug, fila => {
      if (!fila) return { status: 404, j: {} };
      const d = fila.datos || {}, p = Object.assign({}, d._priv || {});
      const lista = Array.isArray(p.pagos) ? p.pagos.slice() : [];
      const it = lista.find(x => x.buyOrder === r.buy_order);
      if (!it || it.monto !== r.amount) return { status: 409, j: {} }; // la compra no corresponde a este regalo o el monto no cuadra
      /* 17 dic: «codigo» es el código de descuento y ya no se pisa con la autorización; «respuesta» y «motivo» son los de Transbank, para saber por qué se rechazó */
      Object.assign(it, { estado: aprobado ? "pagado" : "rechazado", at2: new Date().toISOString(), autorizacion: aprobado ? r.authorization_code || "" : "", respuesta: r.response_code == null ? null : r.response_code, motivo: String(r.status || "").slice(0, 40), tarjeta: r.card_detail && r.card_detail.card_number ? "**** " + r.card_detail.card_number : "", tipoPago: r.payment_type_code || "", cuotas: r.installments_number || 0 });
      if (aprobado && !p.pago) p.pago = { at: new Date().toISOString(), monto: r.amount, buyOrder: r.buy_order, descuento: it.codigo || "", codigo: r.authorization_code || "", ambiente: W.MODO };
      p.pagos = lista.slice(-10);
      return { cambio: { datos: Object.assign({}, d, { _priv: p }) }, ok: {} };
    });
    if (out.status !== 200) return ir(res, "error");
    return ir(res, aprobado ? "ok" : "rechazado");
  } catch (e) {
    console.error("Webpay: no se pudo confirmar el pago", e);
    return ir(res, "error");
  }
};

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
    if (!token) return ir(res, "anulado");
    const r = await W.transaccion().commit(token);
    const slug = String(r.session_id || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 60);
    const aprobado = r.response_code === 0 && r.status === "AUTHORIZED";
    if (!slug) return ir(res, "error");
    const out = await cambiar("slug=eq." + slug, fila => {
      if (!fila) return { status: 404, j: {} };
      const d = fila.datos || {}, p = Object.assign({}, d._priv || {});
      const lista = Array.isArray(p.pagos) ? p.pagos.slice() : [];
      const it = lista.find(x => x.buyOrder === r.buy_order);
      if (!it || it.monto !== r.amount) return { status: 409, j: {} }; // la compra no corresponde a este regalo o el monto no cuadra
      Object.assign(it, { estado: aprobado ? "pagado" : "rechazado", at2: new Date().toISOString(), codigo: r.authorization_code || "", tarjeta: r.card_detail && r.card_detail.card_number ? "**** " + r.card_detail.card_number : "", tipoPago: r.payment_type_code || "", cuotas: r.installments_number || 0 });
      if (aprobado && !p.pago) p.pago = { at: new Date().toISOString(), monto: r.amount, buyOrder: r.buy_order, codigo: r.authorization_code || "", ambiente: W.PRODUCCION ? "produccion" : "integracion" };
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

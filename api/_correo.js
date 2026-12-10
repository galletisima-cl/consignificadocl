// Correos que manda la web (por ahora solo "recuperar contraseña"), con Resend (https://resend.com).
// Requiere RESEND_API_KEY en Vercel y el dominio consignificado.cl verificado en Resend.
// CORREO_DE (opcional) cambia el remitente; por defecto "ConSignificado.cl <contacto@consignificado.cl>".
const listo = () => !!String(process.env.RESEND_API_KEY || "").trim();
const DE = () => String(process.env.CORREO_DE || "ConSignificado.cl <contacto@consignificado.cl>").trim();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

async function enviar({ para, asunto, html, texto }) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + String(process.env.RESEND_API_KEY || "").trim(), "Content-Type": "application/json" },
    body: JSON.stringify({ from: DE(), to: [para], subject: asunto, html, text: texto })
  });
  if (!r.ok) { const t = await r.text().catch(() => ""); console.error("CORREO_ERROR " + r.status + " " + t.slice(0, 300)); }
  return r.ok;
}

/* Correo con el enlace para crear una contraseña nueva: crema #f7f2ee, ciruela #2B1B36, botón ámbar #D9731A */
function recuperar(enlace, minutos) {
  const e = esc(enlace);
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#f7f2ee;padding:28px 14px;font-family:Mulish,Helvetica,Arial,sans-serif;color:#2B1B36">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;background:#ffffff;border-radius:22px;border:1px solid #eadfd6">
<tr><td style="background:#2B1B36;border-radius:22px 22px 0 0;padding:18px 24px;font-family:Arima,Georgia,serif;font-size:20px;font-weight:700;color:#f7f2ee">Con<span style="color:#D9731A">Significado</span>.cl</td></tr>
<tr><td style="padding:26px 24px 8px">
<p style="margin:0 0 6px;font-family:Arima,Georgia,serif;font-size:24px;font-weight:700">¿Olvidaste tu contraseña?</p>
<p style="margin:0 0 20px;font-size:15px;line-height:1.55;color:#5A4B63">No te preocupes, tu regalo sigue intacto. Toca el botón para crear una contraseña nueva y seguir armándolo.</p>
<p style="margin:0 0 22px"><a href="${e}" style="display:inline-block;background:#D9731A;color:#ffffff;text-decoration:none;font-weight:800;font-size:16px;padding:14px 26px;border-radius:999px">Crear contraseña nueva</a></p>
<p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#7a6a82">El enlace sirve una sola vez y vence en ${minutos === 60 ? "1 hora" : minutos + " minutos"}. Si no lo pediste tú, ignora este correo: tu contraseña no cambia.</p>
<p style="margin:0 0 18px;font-size:12px;line-height:1.5;color:#9a8ca2;word-break:break-all">Si el botón no abre, copia este enlace: ${e}</p>
</td></tr></table>
<p style="margin:14px 0 0;font-size:12px;color:#9a8ca2">ConSignificado.cl · regalos que se abren como un cuarto</p>
</td></tr></table></body></html>`;
  const texto = `¿Olvidaste tu contraseña?\n\nAbre este enlace para crear una contraseña nueva y seguir armando tu regalo:\n${enlace}\n\nSirve una sola vez y vence en ${minutos === 60 ? "1 hora" : minutos + " minutos"}. Si no lo pediste tú, ignora este correo.\n\nConSignificado.cl`;
  return { asunto: "Crea tu contraseña nueva · ConSignificado.cl", html, texto };
}

module.exports = { listo, enviar, recuperar };

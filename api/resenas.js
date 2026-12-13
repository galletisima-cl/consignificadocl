// Reseñas de la portada.
//   GET  /api/resenas → { resenas: [{nombre, ocasion, texto, estrellas}] }: solo las visibles (se aprueban en /panelprincipal → Reseñas).
//   POST /api/resenas {nombre, ocasion?, texto, estrellas, acepto:true, web:""} → la reseña de un cliente queda pendiente (visible=false, origen="cliente")
//        hasta que se aprueba en el panel. "web" es un campo trampa para bots: si viene lleno, se responde ok y no se guarda nada.
// Si la tabla aún no existe (falta correr supabase/resenas.sql), GET responde una lista vacía y POST un error amable.
const { db } = require("./regalo").interno;

const MAX_PENDIENTES = 300; // tope de reseñas sin revisar, para que nadie llene la tabla
const txt = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, n);

module.exports = async (req, res) => {
  if (req.method === "GET") {
    try {
      const r = await db("amor_resenas?select=nombre,ocasion,texto,estrellas&visible=is.true&order=orden.asc,created_at.desc&limit=24");
      const resenas = r.ok && Array.isArray(r.j) ? r.j : [];
      res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
      res.status(200).json({ resenas });
    } catch (e) {
      console.error("resenas", e);
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ resenas: [] });
    }
    return;
  }
  if (req.method !== "POST") { res.status(405).end(); return; }
  res.setHeader("Cache-Control", "no-store");
  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    if (b.web) { res.status(200).json({ ok: true }); return; } // bot
    const fila = { nombre: txt(b.nombre, 60), ocasion: txt(b.ocasion, 60), texto: txt(b.texto, 600),
      estrellas: Math.max(1, Math.min(5, Math.round(+b.estrellas || 5))), visible: false, origen: "cliente", orden: 0 };
    if (!fila.nombre || !fila.texto) { res.status(400).json({ error: "Escribe tu nombre y tu reseña." }); return; }
    if (b.acepto !== true) { res.status(400).json({ error: "Para publicarla necesitamos tu permiso: marca la casilla." }); return; }
    const p = await db("amor_resenas?select=id&visible=is.false&origen=eq.cliente&limit=" + MAX_PENDIENTES);
    if (!p.ok) { res.status(503).json({ error: "Las reseñas todavía no están habilitadas. Intenta más tarde." }); return; }
    if (Array.isArray(p.j) && p.j.length >= MAX_PENDIENTES) { res.status(429).json({ error: "Estamos revisando muchas reseñas. Intenta en unos días." }); return; }
    const r = await db("amor_resenas", { method: "POST", body: JSON.stringify(fila), headers: { Prefer: "return=minimal" } });
    if (!r.ok) { res.status(502).json({ error: "No se pudo enviar. Intenta de nuevo." }); return; }
    res.status(200).json({ ok: true });
  } catch (e) {
    console.error("resenas POST", e);
    res.status(500).json({ error: "No se pudo enviar. Intenta de nuevo." });
  }
};

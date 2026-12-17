// Guarda en una cookie (solo en ese celular, sin base de datos) qué vales ya se canjearon.
// La pone el servidor porque Safari borra a los 7 días lo que guarda la propia página.
module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.status(405).json({ error: "Método no permitido" }); return; }
  let b = req.body;
  try { if (typeof b === "string") b = JSON.parse(b); } catch { b = null; }
  const { ruta, v } = b || {};
  if (!/^vale-[a-z0-9]{12}$/.test(String(ruta)) || !/^[a-j]\d{8}(\.[a-j]\d{8}){0,9}$/.test(String(v))) { res.status(400).json({ error: "Datos no válidos" }); return; }
  res.setHeader("Set-Cookie", `vales=${v}; Path=/${ruta}; Max-Age=34560000; Secure; SameSite=Lax`);
  res.status(200).json({ ok: true });
};

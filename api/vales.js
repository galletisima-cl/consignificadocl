// Cuponera personal (/vale-...): guarda en Supabase qué vales se canjearon, para que se vea igual en cualquier celular.
//   GET  /api/vales?ruta=vale-...       → { canjes: { a: "AAAAMMDD", ... } }
//   POST { ruta, vale: "a".."l" }       → canjea ese vale (una sola vez; si ya estaba, queda la fecha original) y devuelve { canjes }
// Tabla public.vales_canjes (ruta, vale, fecha), clave primaria (ruta, vale), RLS activo: solo la clave de servicio.
const RUTAS = ["vale-u9pmnvjkruqv", "vale-5jkky8a74s7v"]; // cuponera de la pareja (vales a–j) y la futbolera del hijo (a–l)
const URL_ = String(process.env.SUPABASE_URL || "").trim().replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
const KEY = process.env.SUPABASE_SERVICE_KEY;
const db = (p, o = {}) => fetch(URL_ + "/rest/v1/" + p, { ...o, headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json", ...(o.headers || {}) } });
const hoyChile = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Santiago" }); // AAAA-MM-DD
async function canjes(ruta) {
  const r = await db("vales_canjes?select=vale,fecha&ruta=eq." + encodeURIComponent(ruta));
  if (!r.ok) throw Error("leer " + r.status);
  const o = {};
  for (const f of await r.json()) o[f.vale] = String(f.fecha).replace(/-/g, "");
  return o;
}
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (!URL_ || !KEY) throw Error("sin Supabase");
    if (req.method === "GET") {
      const ruta = String((req.query || {}).ruta || "");
      if (!RUTAS.includes(ruta)) { res.status(404).json({ error: "No existe" }); return; }
      res.status(200).json({ canjes: await canjes(ruta) }); return;
    }
    if (req.method !== "POST") { res.status(405).json({ error: "Método no permitido" }); return; }
    let b = req.body;
    try { if (typeof b === "string") b = JSON.parse(b); } catch { b = null; }
    const { ruta, vale } = b || {};
    if (!RUTAS.includes(String(ruta)) || !/^[a-l]$/.test(String(vale))) { res.status(400).json({ error: "Datos no válidos" }); return; }
    const r = await db("vales_canjes?on_conflict=ruta,vale", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({ ruta, vale, fecha: hoyChile() }) });
    if (!r.ok) throw Error("guardar " + r.status);
    res.status(200).json({ canjes: await canjes(ruta) });
  } catch (e) {
    console.error("vales", e.message);
    res.status(500).json({ error: "No se pudo conectar" });
  }
};

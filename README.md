# ConSignificado.cl

Regalos digitales para pareja, familia y amistad: fotos, cartas, canciones, juegos entre los dos y sorpresas. Se abren con un link, un código QR o una tarjeta NFC.

- Regalo y editor: `amor/index.html` (la raíz de consignificado.cl redirige a `/amor/`)
- Términos y privacidad: `amor/terminos.html`
- Panel de tarjetas: `amor/tarjetas.html`
- Virtual Monster (en pausa): `amor/mascota/index.html`
- API: `api/regalo.js` (Supabase: tablas `amor_regalos` y `amor_tarjetas`, bucket `amor`)

Variables en Vercel: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` y `ADMIN_KEY` (opcional, activa el control de tarjetas).

Rama de trabajo: `consignificadocl`.

> `index.html` de la raíz, `api/track.js`, `api/informe.js` y `supabase/schema.sql` son de la demo antigua de perfil NFC para negocios; no los usa el regalo.

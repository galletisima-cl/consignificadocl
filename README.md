# ConSignificado.cl

Regalos digitales para pareja, familia y amistad: fotos, cartas, canciones, juegos entre los dos y sorpresas. Se abren con un link, un código QR o una tarjeta NFC.

- Portada: `index.html` · Regalo y editor: `amor/index.html`
- Términos y privacidad: `amor/terminos.html`
- Panel de tarjetas: `amor/tarjetas.html`
- Virtual Monster (en pausa): `amor/mascota/index.html`
- API: `api/regalo.js` (Supabase: tablas `amor_regalos` y `amor_tarjetas`, bucket `amor`)

Variables en Vercel: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` y `ADMIN_KEY` (opcional, activa el control de tarjetas).

Rama de trabajo: `consignificadocl`.

> La portada es `index.html`. La demo antigua de perfil NFC para negocios (demo-negocio.html, api/track.js, api/informe.js y supabase/schema.sql) se borró el 5 dic; sigue en el historial de git.

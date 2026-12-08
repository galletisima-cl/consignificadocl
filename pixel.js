/* Píxel de Meta (PixConSignificado, 2059325514732967) — solo en páginas públicas.
   No se carga dentro de un regalo ni en enlaces con códigos o claves, para que
   Meta no reciba direcciones privadas (r=, acceso=, k=, id=, token=, v=, vista=, muestra=).
   Registro completado: amor/index.html deja 'cs_px_reg' en sessionStorage y aquí se envía
   CompleteRegistration en la página siguiente (el redirect cortaría el envío). */
(function () {
  var ID = '2059325514732967';
  try {
    var p = location.pathname, q = new URLSearchParams(location.search);
    if (/^\/amor\/(cuarto|tarjetas|mascota|prueba)/.test(p)) return;
    var privados = ['r', 'acceso', 'k', 'id', 'token', 'v', 'vista', 'muestra'];
    for (var i = 0; i < privados.length; i++) if (q.has(privados[i])) return;
  } catch (e) { return; }

  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
    t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s)
  }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

  // Sin detección automática (clics, formularios ni coincidencia avanzada automática):
  // los términos prometen que nunca se envían nombre, correo ni teléfono.
  fbq('set', 'autoConfig', false, ID);
  fbq('init', ID);
  fbq('track', 'PageView');

  try {
    var reg = sessionStorage.getItem('cs_px_reg');
    if (reg) {
      sessionStorage.removeItem('cs_px_reg');
      fbq('track', 'CompleteRegistration', { content_name: reg === 'gratis' ? 'Regalo gratis (QR)' : 'Regalo con tarjeta', status: true });
    }
  } catch (e) {}
})();

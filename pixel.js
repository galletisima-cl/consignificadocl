/* Píxel de Meta (PixConSignificado, 1149472457794139) y Google Analytics 4 (G-69PQ71M8E7) — solo en páginas públicas.
   No se cargan dentro de un regalo ni en enlaces con códigos o claves, para que
   Meta y Google no reciban direcciones privadas (r=, acceso=, k=, id=, token=, v=, vista=, muestra=).
   Registro completado: amor/index.html deja 'cs_px_reg' en sessionStorage y aquí se envía
   CompleteRegistration (y sign_up en GA4) en la página siguiente (el redirect cortaría el envío).
   12 dic: modo prueba. Con ?prueba=1 no se carga nada (ni Meta ni GA4) y queda 'cs_prueba' en sessionStorage,
   así que tampoco se carga en las páginas siguientes de esa pestaña hasta que se cierre (registro de prueba de Joan). */
(function () {
  var ID = '1149472457794139';
  try {
    var p = location.pathname, q = new URLSearchParams(location.search);
    if (q.get('prueba') === '1') { try { sessionStorage.setItem('cs_prueba', '1'); } catch (e) {} return; }
    try { if (sessionStorage.getItem('cs_prueba') === '1') return; } catch (e) {}
    if (/^\/amor\/(cuarto|tarjetas|mascota|prueba)/.test(p)) return;
    var privados = ['r', 'acceso', 'k', 'id', 'token', 'v', 'vista', 'muestra'];
    for (var i = 0; i < privados.length; i++) if (q.has(privados[i])) return;
  } catch (e) { return; }

  // Google Analytics 4: solo visitas y registros completados. Sin Google Signals ni personalización
  // de anuncios, para que Google use los datos solo para nuestras estadísticas.
  var GA = 'G-69PQ71M8E7';
  try {
    var ga = document.createElement('script'); ga.async = true;
    ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
    document.head.appendChild(ga);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', GA, { allow_google_signals: false, allow_ad_personalization_signals: false });
  } catch (e) {}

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
      if (window.gtag) gtag('event', 'sign_up', { method: reg === 'gratis' ? 'Regalo gratis (QR)' : 'Regalo con tarjeta' });
    }
  } catch (e) {}
})();

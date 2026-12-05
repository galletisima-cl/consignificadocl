# Código fuente del cuarto 3D (Nuestro rincón)

React 19 + Motion + Three.js, empaquetado con esbuild en un solo HTML.

- `src/rincon3d.js` — escena Three.js: cuarto, luz según la hora, objetos (corazón, carta, tocadiscos, televisor, cuadro, librero, reloj, telescopio, calendario, consola, frasco), aura dorada, cámara (mirar, caminar, acercarse), giroscopio.
- `src/cuarto.jsx` — interfaz conectada al regalo real (`/amor/cuarto/?r=CODIGO`): carga `GET /api/regalo?r=` con la sesión del regalo y llena cada objeto.
- `src/extras4.jsx` — reloj (tiempo juntos), telescopio, planner (cuaderno de citas) y consola.
- `plantilla4.html` (cuarto) y `plantilla-editor.html` (editor) — HTML y CSS; `/*BUNDLE*/` se reemplaza por el JS.

Armar: `cd fuentes/cuarto && npm install && node armar.js` (escribe `amor/cuarto/index.html` y `amor/crear/index.html`).
Probar horas: `?hora=manana|tarde|noche|madrugada`. Atajos de prueba con `#prueba` (`window.__rincon`, `window.__accion`).

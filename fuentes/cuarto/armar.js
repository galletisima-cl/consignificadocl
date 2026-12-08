// Arma el cuarto 3D en un solo HTML: node armar.js  (antes: npm install)
// Salida: ../../amor/cuarto/index.html (conectado al regalo)
const { buildSync } = require('esbuild');
const fs = require('fs');
const js = buildSync({ entryPoints: ['src/cuarto.jsx'], bundle: true, minify: true, format: 'iife', jsx: 'automatic', write: false,
  define: { 'process.env.NODE_ENV': '"production"' } }).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const base = fs.readFileSync('plantilla4.html', 'utf8').replace('/*BUNDLE*/', () => js);
fs.writeFileSync('../../amor/cuarto/index.html', base.replace('<title>Nuestro rincón</title>', '<title>Nuestro rincón</title>\n<meta name="theme-color" content="#f6e6d6">'));
console.log('Listo: amor/cuarto/index.html');
// Editor de quien regala (React): ../../amor/crear/index.html
const jsE = buildSync({ entryPoints: ['src/editor.jsx'], bundle: true, minify: true, format: 'iife', jsx: 'automatic', write: false,
  define: { 'process.env.NODE_ENV': '"production"' } }).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
fs.mkdirSync('../../amor/crear', { recursive: true });
fs.writeFileSync('../../amor/crear/index.html', fs.readFileSync('plantilla-editor.html', 'utf8').replace('/*BUNDLE*/', () => jsE));
console.log('Listo: amor/crear/index.html');
// 8 dic: vista previa 3D del regalo con significado (el editor la muestra en un iframe): ../../amor/crear/sentido.html
const jsS = buildSync({ entryPoints: ['src/sentido-vista.js'], bundle: true, minify: true, format: 'iife', write: false }).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
fs.writeFileSync('../../amor/crear/sentido.html', `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Regalo con significado</title>
<link href="https://fonts.googleapis.com/css2?family=Arima:wght@700&family=Mulish:ital,wght@1,600&display=swap" rel="stylesheet">
<style>html,body{margin:0;height:100%;background:radial-gradient(120% 90% at 50% 30%,#4a2c57,#2B1B36);overflow:hidden}canvas{display:block;width:100%;height:100%}</style></head>
<body><canvas></canvas><script>${jsS}</script></body></html>`);
console.log('Listo: amor/crear/sentido.html');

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

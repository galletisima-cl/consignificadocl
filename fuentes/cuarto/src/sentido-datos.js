/* 8 dic: catálogo del regalo con significado (solo datos y textos, sin three.js: lo usa también el editor) */
import { clavesCielo } from './estrellas.js';

/* ---------- catálogo: lo que se ve en el editor y en la tarjeta del regalo ---------- */
/* solo: perfiles en que aparece (si no está, aparece en todos). trad: el significado es de tradición (se dice "según la tradición") */
export const SENTIDO = {
  flor: { n: 'Una flor', e: '🌸', trad: true, d: 'Cada flor tiene su propio lenguaje.', ops: [
    { k: 'rosa', n: 'Rosa roja', s: 'El amor apasionado: es el «te amo» más antiguo que existe.', solo: ['amor'] },
    { k: 'copihue', n: 'Copihue', s: 'La flor nacional de Chile. Una leyenda mapuche cuenta que nació de las lágrimas por dos enamorados: es un amor que resiste.' },
    { k: 'girasol', n: 'Girasol', s: 'Lealtad y admiración: siempre se da vuelta para mirar su luz.' },
    { k: 'tulipan', n: 'Tulipán rosado', s: 'Cariño sincero y alegría de tenerte cerca.' },
    { k: 'alstroemeria', n: 'Alstroemeria', s: 'Nació en Chile y significa amistad que dura: sus pétalos rayados dicen que nos conocemos de verdad.' },
    { k: 'peonia', n: 'Peonía', s: 'Felicidad y buena fortuna: un cariño que se nota.' },
    { k: 'lavanda', n: 'Lavanda', s: 'Calma y devoción: contigo todo está en paz.' },
    { k: 'nomeolvides', n: 'Nomeolvides', s: 'Su nombre lo dice todo: un recuerdo fiel, pase lo que pase.' },
  ] },
  gema: { n: 'Una gema', e: '💎', trad: true, d: 'Piedras que se regalan por lo que significan.', ops: [
    { k: 'diamante', n: 'Diamante', s: 'La piedra de abril. Algo que dura para siempre y no se rompe.', c: '#dfeaff', f: 'brillante' },
    { k: 'rubi', n: 'Rubí', s: 'La piedra de julio. Pasión y protección.', c: '#d0103a', f: 'oval' },
    { k: 'esmeralda', n: 'Esmeralda', s: 'La piedra de mayo. Esperanza y volver a empezar.', c: '#1aa865', f: 'esmeralda' },
    { k: 'zafiro', n: 'Zafiro', s: 'La piedra de septiembre. Fidelidad y sabiduría.', c: '#2346c8', f: 'oval' },
    { k: 'amatista', n: 'Amatista', s: 'La piedra de febrero. Calma y claridad.', c: '#9a4fd6', f: 'esmeralda' },
    { k: 'aguamarina', n: 'Aguamarina', s: 'La piedra de marzo. Serenidad, como el mar en calma.', c: '#7fd6e8', f: 'esmeralda' },
    { k: 'granate', n: 'Granate', s: 'La piedra de enero. Constancia y amistad leal.', c: '#b0122f', f: 'brillante' },
    { k: 'peridoto', n: 'Peridoto', s: 'La piedra de agosto. Luz y alegría.', c: '#9ccf2a', f: 'oval' },
    { k: 'topacio', n: 'Topacio', s: 'La piedra de noviembre. Calidez y amistad.', c: '#f2a12e', f: 'brillante' },
    { k: 'perla', n: 'Perla', s: 'La piedra de junio. Algo hermoso que se forma con paciencia.', c: '#f3ede4', f: 'perla' },
    { k: 'opalo', n: 'Ópalo', s: 'La piedra de octubre. Creatividad y esperanza: tiene todos los colores adentro.', c: '#eef3f6', f: 'cabujon' },
    { k: 'turquesa', n: 'Turquesa', s: 'La piedra de diciembre. Protección y buena suerte.', c: '#3fbfb2', f: 'cabujon' },
    { k: 'lapislazuli', n: 'Lapislázuli', s: 'La piedra nacional de Chile: azul con destellos dorados, como un cielo de noche. Verdad y amistad.', c: '#1d3b9a', f: 'cabujon' },
    { k: 'cuarzorosa', n: 'Cuarzo rosa', s: 'El cariño tierno: la piedra que acompaña y ayuda a sanar.', c: '#f2a7b8', f: 'brillante' },
  ] },
  constelacion: { n: 'Una constelación', e: '✨', d: 'Una de las que se veían en el cielo de esa noche.', ops: [
    { k: 'cruz', n: 'La Cruz del Sur', s: 'Siempre muestra dónde está el sur: eres quien me orienta.' },
    { k: 'orion', n: 'Orión', s: 'El cazador que cuida el cielo de verano; sus Tres Marías nunca se separan.' },
    { k: 'can', n: 'El Can Mayor', s: 'Ahí vive Sirio, la estrella más brillante del cielo: así te veo.' },
    { k: 'tauro', n: 'Tauro', s: 'Firmeza y constancia; Aldebarán es su ojo anaranjado.' },
    { k: 'escorpio', n: 'Escorpio', s: 'Antares es su corazón rojo: un cariño intenso.' },
    { k: 'sagitario', n: 'Sagitario', s: 'El arquero apunta al centro de la Vía Láctea: nuestras metas.' },
    { k: 'centauro', n: 'El Centauro', s: 'Alfa Centauri es la estrella más cercana al Sol: la que siempre está cerca.' },
  ] },
  luna: { n: 'La luna de esa noche', e: '🌙', d: 'La fase real de la luna en su fecha especial.', ops: [{ k: 'luna', n: 'La luna de esa noche', s: '' }] },
  arbol: { n: 'Un árbol nativo', e: '🌳', d: 'Árboles de Chile y lo que representan.', ops: [
    { k: 'araucaria', n: 'Araucaria', s: 'Sagrada para el pueblo pehuenche, puede vivir más de mil años: lo nuestro es para largo.' },
    { k: 'canelo', n: 'Canelo', s: 'El árbol sagrado mapuche, símbolo de paz: contigo hay calma.' },
    { k: 'roble', n: 'Roble', s: 'Fortaleza: eres mi refugio cuando hay tormenta.' },
    { k: 'arrayan', n: 'Arrayán', s: 'Sus troncos crecen juntos y entrelazados: unidos, aunque cada uno siga siendo quien es.' },
    { k: 'palma', n: 'Palma chilena', s: 'Crece despacio y vive siglos: las cosas buenas toman su tiempo.' },
  ] },
  animal: { n: 'Un animal guardián', e: '🦌', d: 'Animales de Chile que acompañan y cuidan.', ops: [
    { k: 'condor', n: 'Cóndor', s: 'Libertad: volar alto, sin miedo, y ver todo desde arriba.' },
    { k: 'huemul', n: 'Huemul', s: 'Está en el escudo de Chile: nobleza y valentía para cuidar a los suyos.' },
    { k: 'pudu', n: 'Pudú', s: 'Uno de los ciervos más pequeños del mundo: la ternura no se mide por el tamaño.' },
    { k: 'picaflor', n: 'Picaflor', s: 'Mensajero de alegría: llega de repente y te cambia el día.' },
    { k: 'zorro', n: 'Zorro culpeo', s: 'Astuto y compañero: mi cómplice en todo.' },
    { k: 'pinguino', n: 'Pingüino de Humboldt', s: 'Muchos vuelven cada año con la misma pareja: fidelidad.' },
  ] },
  nudo: { n: 'Un lazo', e: '🪢', d: 'Lazos que unen sin soltarse.', ops: [
    { k: 'infinito', n: 'Infinito', s: 'Sin principio ni fin: lo que siento no se acaba.' },
    { k: 'hilo', n: 'Hilo rojo', s: 'Una leyenda de Asia dice que un hilo rojo invisible une a quienes están destinados a encontrarse.' },
    { k: 'trebol', n: 'Nudo trébol', s: 'Tres vueltas que no se sueltan: lo que fuimos, lo que somos y lo que seremos.' },
    { k: 'anillos', n: 'Dos anillos', s: 'Dos caminos que se enlazan y ya no se pueden separar.', solo: ['amor'] },
  ] },
  origami: { n: 'Un origami', e: '🕊️', d: 'Papel doblado a mano, con un deseo adentro.', ops: [
    { k: 'grulla', n: 'Grulla', s: 'En Japón se dice que quien dobla mil grullas ve cumplido un deseo: esta es la primera de las mil.' },
    { k: 'barco', n: 'Barquito de papel', s: 'Un viaje que recién empieza, con la alegría de cuando éramos niños.' },
    { k: 'corazonp', n: 'Corazón de papel', s: 'Algo hecho con mis propias manos, doblado con paciencia para ti.' },
  ] },
  amuleto: { n: 'Un amuleto', e: '🗝️', d: 'Símbolos que se regalan para dar suerte y protección.', ops: [
    { k: 'llave', n: 'Llave', s: 'Tienes la llave: de mi casa, de mi confianza, de mí.' },
    { k: 'brujula', n: 'Brújula', s: 'Para que nunca te pierdas, y para que sepas que siempre vuelvo a ti.' },
    { k: 'ancla', n: 'Ancla', s: 'Estabilidad y esperanza: me mantienes firme cuando todo se mueve.' },
    { k: 'trebol4', n: 'Trébol de cuatro hojas', s: 'La suerte que se encuentra una vez entre miles: como encontrarte.' },
    { k: 'atrapasuenos', n: 'Atrapasueños', s: 'Nació en pueblos originarios de Norteamérica: atrapa los malos sueños y deja pasar los buenos.' },
  ] },
  palabra: { n: 'Una palabra', e: '💬', d: 'Palabras que no tienen traducción exacta.', ops: [
    { k: 'mamihlapinatapai', n: 'Mamihlapinatapai', o: 'yagán, Tierra del Fuego', s: 'La mirada entre dos personas que desean lo mismo y esperan que la otra dé el primer paso.', solo: ['amor'] },
    { k: 'apapachar', n: 'Apapachar', o: 'de México, del náhuatl', s: 'Abrazar con el alma: un cariño que se siente más allá de los brazos.' },
    { k: 'querencia', n: 'Querencia', o: 'español', s: 'El lugar donde uno se siente en casa y a salvo. Para mí, eres tú.' },
    { k: 'sobremesa', n: 'Sobremesa', o: 'español', s: 'Ese rato en la mesa después de comer, conversando, cuando nadie se quiere ir.' },
    { k: 'saudade', n: 'Saudade', o: 'portugués', s: 'Extrañar con cariño a alguien que está lejos o un momento que fue muy feliz.' },
    { k: 'hygge', n: 'Hygge', o: 'danés', s: 'La tibieza de estar a gusto, tranquilo y en buena compañía.' },
    { k: 'ikigai', n: 'Ikigai', o: 'japonés', s: 'Tu razón de ser: lo que te hace levantarte cada mañana.' },
  ] },
  color: { n: 'Un color', e: '🎨', trad: true, d: 'Una luz del color que mejor te describe.', ops: [
    { k: 'ambar', n: 'Ámbar', s: 'Calidez y alegría: la luz de una tarde que no se quiere terminar.', c: '#ff8c12' },
    { k: 'rojo', n: 'Rojo', s: 'Pasión y energía: lo que me haces sentir.', c: '#e8203c', solo: ['amor'] },
    { k: 'rosado', n: 'Rosado', s: 'Ternura y cuidado.', c: '#ff7fae' },
    { k: 'ciruela', n: 'Ciruela', s: 'Profundidad: lo que hay detrás de las palabras.', c: '#8b3fa8' },
    { k: 'azul', n: 'Azul noche', s: 'Calma y confianza: puedo contarte todo.', c: '#3a6cf0' },
    { k: 'verde', n: 'Verde', s: 'Esperanza y crecer juntos.', c: '#2fbf6a' },
    { k: 'dorado', n: 'Dorado', s: 'Lo valioso: así te veo.', c: '#f2c14e' },
    { k: 'blanco', n: 'Blanco', s: 'Paz y nuevos comienzos.', c: '#f4f1ea' },
  ] },
};
export const CATEGORIAS = Object.keys(SENTIDO);
export const opcionesDe = (cat, tipo = 'amor') => (SENTIDO[cat] ? SENTIDO[cat].ops : []).filter(o => !o.solo || o.solo.includes(tipo));

/* ---------- la luna: fase real de una fecha (mes sinódico desde una luna nueva conocida, 6 ene 2000 18:14 UTC) ---------- */
const MES_LUNAR = 29.530588853;
const FASES = [
  ['Luna nueva', 'Una luna nueva: el comienzo de algo. Esa noche el cielo estaba oscuro, listo para que empezara lo nuestro.'],
  ['Luna creciente', 'Una luna creciente: algo que recién empezaba a crecer.'],
  ['Cuarto creciente', 'Un cuarto creciente: la mitad iluminada, el momento de decidirse.'],
  ['Luna gibosa creciente', 'Una luna casi llena: lo bueno estaba por llegar.'],
  ['Luna llena', 'Una luna llena: plenitud, todo iluminado.'],
  ['Luna gibosa menguante', 'Una luna recién pasada la llena: tiempo de agradecer.'],
  ['Cuarto menguante', 'Un cuarto menguante: soltar lo que pesa y quedarse con lo importante.'],
  ['Luna menguante', 'Una luna menguante: la calma antes de empezar de nuevo.'],
];
export function faseLuna(fecha) {
  const f = fecha instanceof Date && !isNaN(fecha) ? fecha : new Date();
  const edad = (((f.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % MES_LUNAR + MES_LUNAR) % MES_LUNAR;
  const a = edad / MES_LUNAR, ilum = (1 - Math.cos(a * Math.PI * 2)) / 2;
  const i = Math.floor((a * 8 + 0.5)) % 8;
  return { edad, a, ilum, n: FASES[i][0], s: FASES[i][1] + ` (iluminada al ${Math.round(ilum * 100)} %)` };
}

/* lo que se muestra en la tarjeta: { cat, n, s, e, trad, o } (o = origen de la palabra) */
export function regaloDe(sen, fechaLuna) {
  if (!sen || !SENTIDO[sen.t]) return null;
  const C = SENTIDO[sen.t];
  if (sen.t === 'luna') { const L = faseLuna(fechaLuna); return { cat: 'luna', n: L.n, s: L.s, e: C.e }; }
  const o = C.ops.find(x => x.k === sen.k); if (!o) return null;
  return { cat: sen.t, k: o.k, n: o.n, s: o.s, e: C.e, trad: !!C.trad, o: o.o || '' };
}
/* las constelaciones que se pueden elegir: solo las que se veían esa noche */
export const constelacionesDe = fecha => clavesCielo(fecha instanceof Date && !isNaN(fecha) ? fecha : new Date());


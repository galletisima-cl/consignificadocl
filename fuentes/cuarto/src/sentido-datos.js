/* 8 dic: catálogo del regalo con significado (solo datos y textos, sin three.js: lo usa también el editor).
   Cada opción tiene su significado según el perfil del regalo: s = { amor, familia, amistad }.
   Familia sirve en los dos sentidos (de hijo/a a papá/mamá y al revés). */
import { clavesCielo } from './estrellas.js';

/* solo: perfiles en que aparece (si no está, aparece en todos). trad: el significado es de tradición (se dice "según la tradición").
   pre: frase que va antes del significado en los tres perfiles (por ejemplo, el mes de la piedra) */
export const SENTIDO = {
  flor: { n: 'Una flor', e: '🌸', trad: true, d: 'Cada flor tiene su propio lenguaje.', ops: [
    { k: 'rosa', n: 'Rosa roja', solo: ['amor'], s: {
      amor: 'El amor apasionado: es el «te amo» más antiguo que existe.' } },
    { k: 'copihue', n: 'Copihue', pre: 'La flor nacional de Chile.', s: {
      amor: 'Una leyenda mapuche cuenta que nació de las lágrimas por dos enamorados: es un amor que resiste.',
      familia: 'Crece aferrada y florece aunque haga frío, como el cariño de familia, que aguanta todo.',
      amistad: 'Crece firme en el bosque del sur, como una amistad que resiste los años.' } },
    { k: 'girasol', n: 'Girasol', s: {
      amor: 'Siempre se da vuelta para mirar su luz: así te busco yo.',
      familia: 'Lealtad y admiración: siempre vuelvo a mirarte, como el girasol al sol.',
      amistad: 'Lealtad y alegría: eres el sol de mis días grises.' } },
    { k: 'tulipan', n: 'Tulipán rosado', s: {
      amor: 'Un amor sincero que recién florece y no se esconde.',
      familia: 'Cariño sincero: el abrazo de familia que siempre está.',
      amistad: 'Cariño sincero y la alegría de tenerte cerca.' } },
    { k: 'alstroemeria', n: 'Alstroemeria', pre: 'Nació en Chile.', s: {
      amor: 'Habla de devoción: estar ahí, siempre, en lo bueno y en lo difícil.',
      familia: 'Significa unión duradera: la familia que se cuida.',
      amistad: 'Es la flor de la amistad: sus pétalos rayados dicen que nos conocemos de verdad.' } },
    { k: 'peonia', n: 'Peonía', s: {
      amor: 'Un amor feliz y abundante.',
      familia: 'Prosperidad y felicidad para nuestra casa.',
      amistad: 'Buena fortuna y risas compartidas.' } },
    { k: 'lavanda', n: 'Lavanda', s: {
      amor: 'Calma y devoción: contigo todo está en paz.',
      familia: 'La calma de volver a casa.',
      amistad: 'Tranquilidad: contigo puedo ser yo.' } },
    { k: 'nomeolvides', n: 'Nomeolvides', s: {
      amor: 'Amor verdadero y recuerdo fiel: no me olvides.',
      familia: 'Lo que nos une no se olvida, pase lo que pase.',
      amistad: 'Aunque pasen el tiempo y la distancia, no te olvido.' } },
  ] },
  gema: { n: 'Una gema', e: '💎', trad: true, d: 'Piedras que se regalan por lo que significan.', ops: [
    { k: 'diamante', n: 'Diamante', pre: 'La piedra de abril.', c: '#f6f9ff', f: 'brillante', s: {
      amor: 'Un amor que dura para siempre y no se rompe.', familia: 'Lo más fuerte y valioso: nuestra familia.', amistad: 'Una amistad irrompible.' } },
    { k: 'rubi', n: 'Rubí', pre: 'La piedra de julio.', c: '#c8102e', f: 'oval', s: {
      amor: 'Pasión: un corazón que late fuerte por ti.', familia: 'Protección: te cuido con todo el corazón.', amistad: 'Lealtad y valentía: siempre voy a estar de tu lado.' } },
    { k: 'esmeralda', n: 'Esmeralda', pre: 'La piedra de mayo.', c: '#0f9a5a', f: 'esmeralda', s: {
      amor: 'Esperanza y un amor que se renueva.', familia: 'Esperanza y crecer juntos.', amistad: 'Esperanza: lo mejor está por venir.' } },
    { k: 'zafiro', n: 'Zafiro', pre: 'La piedra de septiembre.', c: '#1f3fb8', f: 'oval', s: {
      amor: 'Fidelidad: mi promesa contigo.', familia: 'Sabiduría y confianza.', amistad: 'Lealtad y confianza absoluta.' } },
    { k: 'amatista', n: 'Amatista', pre: 'La piedra de febrero.', c: '#8a3fd0', f: 'esmeralda', s: {
      amor: 'Calma: un amor sereno.', familia: 'Paz en la casa y claridad para decidir.', amistad: 'Calma y buenos consejos.' } },
    { k: 'aguamarina', n: 'Aguamarina', pre: 'La piedra de marzo.', c: '#78d2e6', f: 'esmeralda', s: {
      amor: 'Serenidad, como el mar en calma a tu lado.', familia: 'Serenidad y valentía para cada viaje.', amistad: 'Valentía y aventuras compartidas.' } },
    { k: 'granate', n: 'Granate', pre: 'La piedra de enero.', c: '#a3102a', f: 'brillante', s: {
      amor: 'Constancia: te elijo todos los días.', familia: 'Constancia y lazos que no se cortan.', amistad: 'Una amistad leal y constante.' } },
    { k: 'peridoto', n: 'Peridoto', pre: 'La piedra de agosto.', c: '#96c82a', f: 'oval', s: {
      amor: 'Luz y alegría: iluminas mis días.', familia: 'Luz y alegría en la casa.', amistad: 'Alegría: contigo todo es más liviano.' } },
    { k: 'topacio', n: 'Topacio', pre: 'La piedra de noviembre.', c: '#f0982a', f: 'brillante', s: {
      amor: 'Calidez y un amor tierno.', familia: 'La calidez del hogar.', amistad: 'Calidez y amistad sincera.' } },
    { k: 'perla', n: 'Perla', pre: 'La piedra de junio.', c: '#f3ede4', f: 'perla', s: {
      amor: 'Algo hermoso que se formó con paciencia: nosotros.', familia: 'Lo que se forma con paciencia y cuidado: tú.', amistad: 'Una amistad que se formó con tiempo y paciencia.' } },
    { k: 'opalo', n: 'Ópalo', pre: 'La piedra de octubre.', c: '#eef3f6', f: 'cabujon', s: {
      amor: 'Tiene todos los colores adentro, como lo que siento por ti.', familia: 'Creatividad y esperanza: todos los colores de nuestra familia.', amistad: 'Creatividad y locura compartida: todos los colores.' } },
    { k: 'turquesa', n: 'Turquesa', pre: 'La piedra de diciembre.', c: '#3fbfb2', f: 'cabujon', s: {
      amor: 'Protección y buena suerte para los dos.', familia: 'Protección y buena suerte para ti.', amistad: 'Buena suerte en cada camino.' } },
    { k: 'lapislazuli', n: 'Lapislázuli', pre: 'La piedra nacional de Chile: azul con destellos dorados, como un cielo de noche.', c: '#1d3b9a', f: 'cabujon', s: {
      amor: 'Verdad y amor sincero.', familia: 'Verdad y la sabiduría de la familia.', amistad: 'Verdad y amistad.' } },
    { k: 'cuarzorosa', n: 'Cuarzo rosa', c: '#f2a7b8', f: 'brillante', s: {
      amor: 'El amor tierno, el que sana.', familia: 'Cariño incondicional.', amistad: 'Cariño y compañía que ayudan a sanar.' } },
  ] },
  constelacion: { n: 'Una constelación', e: '✨', d: 'Una de las que se veían en el cielo de esa noche.', ops: [
    { k: 'cruz', n: 'La Cruz del Sur', pre: 'Siempre muestra dónde está el sur.', s: {
      amor: 'Eres quien me orienta.', familia: 'Así encuentras el camino de vuelta a casa.', amistad: 'Cuando me pierdo, tú me orientas.' } },
    { k: 'orion', n: 'Orión', pre: 'Sus tres estrellas del centro, las Tres Marías, nunca se separan.', s: {
      amor: 'Como nosotros: juntos en cualquier cielo.', familia: 'Siempre juntas, como la familia.', amistad: 'Como los amigos de verdad.' } },
    { k: 'can', n: 'El Can Mayor', pre: 'Ahí vive Sirio, la estrella más brillante del cielo.', s: {
      amor: 'Así te veo: lo que más brilla.', familia: 'Así brillas tú en nuestra familia.', amistad: 'Es el perro fiel del cazador: fiel como tú.' } },
    { k: 'tauro', n: 'Tauro', pre: 'Aldebarán es su ojo anaranjado.', s: {
      amor: 'Firmeza y constancia: lo nuestro es firme.', familia: 'Fuerza y firmeza para sostener a los nuestros.', amistad: 'Firmeza: sé que puedo contar contigo.' } },
    { k: 'escorpio', n: 'Escorpio', pre: 'Antares es su corazón rojo.', s: {
      amor: 'Un amor intenso.', familia: 'Un cariño que no se apaga.', amistad: 'Una amistad intensa.' } },
    { k: 'sagitario', n: 'Sagitario', pre: 'El arquero apunta al centro de la Vía Láctea.', s: {
      amor: 'Nuestras metas, juntos.', familia: 'Siempre voy a creer en tus metas.', amistad: 'Apuntemos alto: vamos por nuestros sueños.' } },
    { k: 'centauro', n: 'El Centauro', pre: 'Alfa Centauri es la estrella más cercana al Sol.', s: {
      amor: 'La que siempre está cerca.', familia: 'Aunque estemos lejos, siempre cerca.', amistad: 'La amistad más cercana.' } },
  ] },
  luna: { n: 'La luna de esa noche', e: '🌙', d: 'La fase real de la luna en su fecha especial.', ops: [{ k: 'luna', n: 'La luna de esa noche' }] },
  arbol: { n: 'Un árbol nativo', e: '🌳', d: 'Árboles de Chile y lo que representan.', ops: [
    { k: 'araucaria', n: 'Araucaria', pre: 'Sagrada para el pueblo pehuenche, puede vivir más de mil años.', s: {
      amor: 'Lo nuestro es para largo.', familia: 'Con sus piñones alimentó a generaciones: raíces de familia.', amistad: 'Una amistad para toda la vida.' } },
    { k: 'canelo', n: 'Canelo', pre: 'El árbol sagrado mapuche, símbolo de paz.', s: {
      amor: 'Contigo hay calma.', familia: 'Paz y unión: el centro de nuestra casa.', amistad: 'Contigo no hay pelea que dure.' } },
    { k: 'roble', n: 'Roble', s: {
      amor: 'Fortaleza: mi refugio cuando hay tormenta.', familia: 'Fortaleza y protección: el pilar de la familia.', amistad: 'Fuerte y firme: el amigo que sostiene.' } },
    { k: 'arrayan', n: 'Arrayán', pre: 'Sus troncos crecen juntos y entrelazados.', s: {
      amor: 'Unidos, sin dejar de ser quienes somos.', familia: 'Así crece una familia.', amistad: 'Como los amigos de toda la vida.' } },
    { k: 'palma', n: 'Palma chilena', pre: 'Crece despacio y vive siglos.', s: {
      amor: 'El amor bueno toma su tiempo.', familia: 'Paciencia y raíces profundas.', amistad: 'Las amistades buenas también duran.' } },
  ] },
  animal: { n: 'Un animal guardián', e: '🦌', d: 'Animales de Chile que acompañan y cuidan.', ops: [
    { k: 'condor', n: 'Cóndor', s: {
      amor: 'Libertad: volar alto juntos, sin miedo.', familia: 'Vuela alto y cuida desde arriba: siempre te voy a cuidar.', amistad: 'Libertad y aventuras: volemos alto.' } },
    { k: 'huemul', n: 'Huemul', pre: 'Está en el escudo de Chile.', s: {
      amor: 'Nobleza y valentía.', familia: 'Nobleza y valentía para cuidar a los suyos.', amistad: 'Valentía: contigo me atrevo.' } },
    { k: 'pudu', n: 'Pudú', pre: 'Es uno de los ciervos más pequeños del mundo.', s: {
      amor: 'Un amor tierno que no se mide por el tamaño.', familia: 'El cariño más grande cabe en lo más chico.', amistad: 'Así son los gestos de un buen amigo: pequeños y enormes.' } },
    { k: 'picaflor', n: 'Picaflor', pre: 'Mensajero de alegría.', s: {
      amor: 'Llegaste de repente y me cambiaste el día.', familia: 'La alegría de la casa.', amistad: 'Llega volando justo cuando más se necesita.' } },
    { k: 'zorro', n: 'Zorro culpeo', s: {
      amor: 'Astuto y compañero: mi cómplice en todo.', familia: 'Astuto y protector de su madriguera.', amistad: 'Mi cómplice de travesuras.' } },
    { k: 'pinguino', n: 'Pingüino de Humboldt', s: {
      amor: 'Muchos vuelven cada año con la misma pareja: fidelidad.', familia: 'Papá y mamá cuidan los huevos por turnos: familia que se acompaña.', amistad: 'Andan siempre en grupo: nadie se queda solo.' } },
  ] },
  nudo: { n: 'Un lazo', e: '🪢', d: 'Lazos que unen sin soltarse.', ops: [
    { k: 'infinito', n: 'Infinito', pre: 'Sin principio ni fin.', s: {
      amor: 'Lo que siento no se acaba.', familia: 'Así es el amor de familia.', amistad: 'Amigos para siempre.' } },
    { k: 'hilo', n: 'Hilo rojo', pre: 'Una leyenda de Asia dice que un hilo rojo invisible une a quienes están destinados a encontrarse.', s: {
      amor: 'El nuestro nunca se cortó.', familia: 'Estábamos destinados a ser familia.', amistad: 'Estábamos destinados a ser amigos.' } },
    { k: 'trebol', n: 'Nudo trébol', pre: 'Tres vueltas que no se sueltan.', s: {
      amor: 'Lo que fuimos, lo que somos y lo que seremos.', familia: 'Los que vinieron antes, nosotros y los que vendrán.', amistad: 'Lo que ya vivimos, lo de hoy y todo lo que nos falta.' } },
    { k: 'anillos', n: 'Dos anillos', solo: ['amor'], s: {
      amor: 'Dos caminos que se enlazan y ya no se pueden separar.' } },
  ] },
  origami: { n: 'Un origami', e: '🕊️', d: 'Papel doblado a mano, con un deseo adentro.', ops: [
    { k: 'grulla', n: 'Grulla', pre: 'En Japón se dice que quien dobla mil grullas ve cumplido un deseo.', s: {
      amor: 'Esta es la primera de las mil para los dos.', familia: 'Mi deseo para ti: salud y una vida larga.', amistad: 'Esta es para tu deseo más grande.' } },
    { k: 'barco', n: 'Barquito de papel', s: {
      amor: 'Un viaje que recién empieza contigo.', familia: 'La alegría de cuando eras niño o niña: el viaje de crecer juntos.', amistad: 'Aventuras como cuando éramos niños.' } },
    { k: 'corazonp', n: 'Corazón de papel', s: {
      amor: 'Hecho con mis manos, doblado con paciencia para ti.', familia: 'Hecho con mis manos, con todo el cariño de la casa.', amistad: 'Hecho con mis manos para mi persona favorita.' } },
  ] },
  amuleto: { n: 'Un amuleto', e: '🗝️', d: 'Símbolos que se regalan para dar suerte y protección.', ops: [
    { k: 'llave', n: 'Llave', s: {
      amor: 'Tienes la llave de mi corazón.', familia: 'La llave de la casa: aquí siempre tienes un lugar.', amistad: 'Tienes la llave de mi confianza.' } },
    { k: 'brujula', n: 'Brújula', s: {
      amor: 'Para que nunca te pierdas, y sepas que siempre vuelvo a ti.', familia: 'Para que siempre encuentres el camino a casa.', amistad: 'Para que nunca te pierdas: aquí estoy para guiarte.' } },
    { k: 'ancla', n: 'Ancla', s: {
      amor: 'Me mantienes firme cuando todo se mueve.', familia: 'Nuestra familia es el ancla: firmes en cualquier tormenta.', amistad: 'Eres mi cable a tierra.' } },
    { k: 'trebol4', n: 'Trébol de cuatro hojas', pre: 'Se encuentra uno entre miles.', s: {
      amor: 'Como encontrarte a ti.', familia: 'La suerte de tenernos.', amistad: 'La suerte de ser amigos.' } },
    { k: 'atrapasuenos', n: 'Atrapasueños', pre: 'Nació en pueblos originarios de Norteamérica: atrapa los malos sueños y deja pasar los buenos.', s: {
      amor: 'Que soñemos juntos.', familia: 'Que cuide tus sueños mientras duermes.', amistad: 'Que tus sueños se cumplan.' } },
  ] },
  color: { n: 'Un color', e: '🎨', trad: true, d: 'Una luz del color que mejor te describe.', ops: [
    { k: 'ambar', n: 'Ámbar', c: '#ff8c12', s: { amor: 'La calidez de una tarde contigo que no se quiere terminar.', familia: 'La calidez del hogar.', amistad: 'Alegría y buena energía.' } },
    { k: 'rojo', n: 'Rojo', c: '#e8203c', solo: ['amor'], s: { amor: 'Pasión: lo que me haces sentir.' } },
    { k: 'rosado', n: 'Rosado', c: '#ff7fae', s: { amor: 'Ternura.', familia: 'Cuidado y cariño.', amistad: 'Ternura y complicidad.' } },
    { k: 'ciruela', n: 'Ciruela', c: '#8b3fa8', s: { amor: 'Profundidad: lo que hay detrás de las palabras.', familia: 'Sabiduría y respeto.', amistad: 'Confianza: los secretos que guardamos.' } },
    { k: 'azul', n: 'Azul noche', c: '#3a6cf0', s: { amor: 'Calma y confianza.', familia: 'Tranquilidad y protección.', amistad: 'Confianza: puedo contarte todo.' } },
    { k: 'verde', n: 'Verde', c: '#2fbf6a', s: { amor: 'Esperanza y crecer juntos.', familia: 'Crecer y florecer en familia.', amistad: 'Esperanza y crecer al lado.' } },
    { k: 'dorado', n: 'Dorado', c: '#f2c14e', s: { amor: 'Lo más valioso: tú.', familia: 'Lo más valioso que tengo.', amistad: 'Una amistad de oro.' } },
    { k: 'blanco', n: 'Blanco', c: '#f4f1ea', s: { amor: 'Paz y nuevos comienzos juntos.', familia: 'Paz en la casa.', amistad: 'Sinceridad y paz.' } },
  ] },
};
export const CATEGORIAS = Object.keys(SENTIDO);
export const PERFILES = ['amor', 'familia', 'amistad'];
const perfil = t => PERFILES.includes(t) ? t : 'amor';
export const opcionesDe = (cat, tipo = 'amor') => (SENTIDO[cat] ? SENTIDO[cat].ops : []).filter(o => !o.solo || o.solo.includes(perfil(tipo)));
/* el significado de una opción para un perfil (con su frase de antes, si tiene) */
export const significado = (o, tipo = 'amor') => { const s = o.s ? (o.s[perfil(tipo)] || o.s.amor) : ''; return [o.pre, s].filter(Boolean).join(' '); };

/* ---------- la luna: fase real de una fecha (mes sinódico desde una luna nueva conocida, 6 ene 2000 18:14 UTC) ---------- */
const MES_LUNAR = 29.530588853;
/* [nombre, amor, familia, amistad] */
const FASES = [
  ['Luna nueva', 'Una luna nueva: el comienzo de algo. Esa noche el cielo estaba oscuro, listo para que empezara lo nuestro.', 'Una luna nueva: el comienzo de algo nuevo para nuestra familia.', 'Una luna nueva: el comienzo de una gran amistad.'],
  ['Luna creciente', 'Una luna creciente: un amor que recién empezaba a crecer.', 'Una luna creciente: como tú, creciendo cada día.', 'Una luna creciente: una amistad que no ha parado de crecer.'],
  ['Cuarto creciente', 'Un cuarto creciente: la mitad iluminada, el momento de decidirse.', 'Un cuarto creciente: la mitad iluminada y la otra por descubrir juntos.', 'Un cuarto creciente: mitad y mitad, como nosotros.'],
  ['Luna gibosa creciente', 'Una luna casi llena: lo mejor estaba por llegar.', 'Una luna casi llena: lo mejor estaba por llegar.', 'Una luna casi llena: lo mejor estaba por llegar.'],
  ['Luna llena', 'Una luna llena: plenitud, todo iluminado.', 'Una luna llena: la casa completa e iluminada.', 'Una luna llena: una noche perfecta para empezar a reírnos juntos.'],
  ['Luna gibosa menguante', 'Una luna recién pasada la llena: tiempo de agradecer lo nuestro.', 'Una luna recién pasada la llena: tiempo de agradecer a la familia.', 'Una luna recién pasada la llena: tiempo de agradecer a los amigos.'],
  ['Cuarto menguante', 'Un cuarto menguante: soltar lo que pesa y quedarnos con lo importante.', 'Un cuarto menguante: soltar lo que pesa y quedarnos con lo importante.', 'Un cuarto menguante: soltar lo que pesa y quedarnos con lo importante.'],
  ['Luna menguante', 'Una luna menguante: la calma antes de empezar de nuevo, juntos.', 'Una luna menguante: la calma de la casa antes de un nuevo comienzo.', 'Una luna menguante: la calma antes de la próxima aventura.'],
];
export const FASES_LUNA = FASES;
export function faseLuna(fecha, tipo = 'amor') {
  const f = fecha instanceof Date && !isNaN(fecha) ? fecha : new Date();
  const edad = (((f.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % MES_LUNAR + MES_LUNAR) % MES_LUNAR;
  const a = edad / MES_LUNAR, ilum = (1 - Math.cos(a * Math.PI * 2)) / 2;
  const i = Math.floor((a * 8 + 0.5)) % 8, col = { amor: 1, familia: 2, amistad: 3 }[perfil(tipo)];
  return { edad, a, ilum, n: FASES[i][0], s: FASES[i][col] + ` (iluminada al ${Math.round(ilum * 100)} %)` };
}

/* lo que se muestra en la tarjeta: { cat, n, s, e, trad } según el perfil */
export function regaloDe(sen, fechaLuna, tipo = 'amor') {
  if (!sen || !SENTIDO[sen.t]) return null;
  const C = SENTIDO[sen.t];
  if (sen.t === 'luna') { const L = faseLuna(fechaLuna, tipo); return { cat: 'luna', n: L.n, s: L.s, e: C.e }; }
  const o = C.ops.find(x => x.k === sen.k); if (!o || (o.solo && !o.solo.includes(perfil(tipo)))) return null; /* p. ej. la rosa roja si el regalo pasó a ser de familia */
  return { cat: sen.t, k: o.k, n: o.n, s: significado(o, tipo), e: C.e, trad: !!C.trad };
}
/* las constelaciones que se pueden elegir: solo las que se veían esa noche */
export const constelacionesDe = fecha => clavesCielo(fecha instanceof Date && !isNaN(fecha) ? fecha : new Date());

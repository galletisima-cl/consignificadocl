/* Lugares para el cielo del telescopio (5 dic): país, región y ciudad.
   Para Chile hay lista de regiones y sus ciudades principales; para otros países, región y ciudad se escriben a mano. */
export const PAISES = ['Chile', 'Argentina', 'Perú', 'Bolivia', 'Colombia', 'Ecuador', 'Uruguay', 'Paraguay', 'Venezuela', 'México', 'España', 'Estados Unidos', 'Brasil'];

export const REGIONES_CL = [
  ['Arica y Parinacota', ['Arica', 'Putre']],
  ['Tarapacá', ['Iquique', 'Alto Hospicio', 'Pozo Almonte']],
  ['Antofagasta', ['Antofagasta', 'Calama', 'Tocopilla', 'Mejillones', 'San Pedro de Atacama']],
  ['Atacama', ['Copiapó', 'Vallenar', 'Caldera', 'Chañaral']],
  ['Coquimbo', ['La Serena', 'Coquimbo', 'Ovalle', 'Illapel', 'Vicuña']],
  ['Valparaíso', ['Valparaíso', 'Viña del Mar', 'Quilpué', 'Villa Alemana', 'San Antonio', 'Quillota', 'Los Andes', 'San Felipe', 'Concón']],
  ['Metropolitana de Santiago', ['Santiago', 'Puente Alto', 'Maipú', 'La Florida', 'Las Condes', 'San Bernardo', 'Providencia', 'Ñuñoa', 'Peñalolén', 'Pudahuel', 'Colina', 'Melipilla', 'Talagante']],
  ["Libertador General Bernardo O'Higgins", ['Rancagua', 'San Fernando', 'Rengo', 'Machalí', 'Pichilemu', 'Santa Cruz']],
  ['Maule', ['Talca', 'Curicó', 'Linares', 'Constitución', 'Cauquenes']],
  ['Ñuble', ['Chillán', 'Chillán Viejo', 'San Carlos', 'Bulnes']],
  ['Biobío', ['Concepción', 'Talcahuano', 'Los Ángeles', 'Coronel', 'San Pedro de la Paz', 'Chiguayante', 'Hualpén', 'Tomé']],
  ['La Araucanía', ['Temuco', 'Padre Las Casas', 'Villarrica', 'Pucón', 'Angol', 'Victoria']],
  ['Los Ríos', ['Valdivia', 'La Unión', 'Río Bueno', 'Panguipulli']],
  ['Los Lagos', ['Puerto Montt', 'Osorno', 'Puerto Varas', 'Castro', 'Ancud', 'Frutillar']],
  ['Aysén del General Carlos Ibáñez del Campo', ['Coyhaique', 'Puerto Aysén', 'Chile Chico']],
  ['Magallanes y de la Antártica Chilena', ['Punta Arenas', 'Puerto Natales', 'Porvenir', 'Puerto Williams']],
];

/* regalos antiguos guardaban solo una clave de ciudad chilena */
const ANTIGUAS = { arica: ['Arica', 'Arica y Parinacota'], antofagasta: ['Antofagasta', 'Antofagasta'], laserena: ['La Serena', 'Coquimbo'], valparaiso: ['Valparaíso', 'Valparaíso'], santiago: ['Santiago', 'Metropolitana de Santiago'], concepcion: ['Concepción', 'Biobío'], temuco: ['Temuco', 'La Araucanía'], puertomontt: ['Puerto Montt', 'Los Lagos'], puntaarenas: ['Punta Arenas', 'Magallanes y de la Antártica Chilena'] };

/* lee el lugar guardado (nuevo o antiguo) → { pais, region, ciudad } */
export const lugarDe = (c = {}) => {
  const ant = ANTIGUAS[c.ciudad];
  return {
    pais: (c.pais || 'Chile').trim(),
    region: (c.region || (ant ? ant[1] : !c.ciudad ? 'Metropolitana de Santiago' : '')).trim(),
    ciudad: (ant ? ant[0] : c.ciudad || 'Santiago').trim(),
  };
};

/* texto para mostrar: "Santiago, Región Metropolitana de Santiago, Chile" */
export const regionTxt = (r, pais) => !r ? '' : pais === 'Chile' && !/^regi[oó]n/i.test(r) ? 'Región ' + (r === 'Metropolitana de Santiago' ? 'Metropolitana' : r.startsWith('Libertador') ? "de O'Higgins" : r.startsWith('Aysén') ? 'de Aysén' : r.startsWith('Magallanes') ? 'de Magallanes' : /^(Biobío|Maule)$/.test(r) ? 'del ' + r : 'de ' + r) : r;
export const lugarTxt = (c) => { const L = lugarDe(c); return [L.ciudad, regionTxt(L.region, L.pais), L.pais].filter(Boolean).join(', '); };

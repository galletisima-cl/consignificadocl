/* constelaciones del cielo de Chile: cada una es una lista de trazos [[x, y], ...] en un cuadrado de 0 a 1; b = estrella destacada */
export const CONST = {
  orion: { n: 'Orión', d: 'Orión, el cazador. Sus tres estrellas del centro son las Tres Marías.', l: [[[0.22, 0.22], [0.27, 0.33], [0.22, 0.45]], [[0.36, 0.2], [0.31, 0.34], [0.37, 0.44]], [[0.27, 0.33], [0.29, 0.335], [0.31, 0.34]], [[0.22, 0.22], [0.36, 0.2]]] },
  can: { n: 'el Can Mayor', d: 'El Can Mayor, con Sirio: la estrella más brillante de todo el cielo.', b: [0.17, 0.58], l: [[[0.17, 0.58], [0.15, 0.65], [0.19, 0.72], [0.25, 0.76]], [[0.19, 0.72], [0.24, 0.68], [0.17, 0.58]]] },
  cruz: { n: 'la Cruz del Sur', d: 'La Cruz del Sur, la que siempre muestra dónde está el sur.', l: [[[0.66, 0.17], [0.67, 0.34]], [[0.6, 0.265], [0.73, 0.25]]] },
  tauro: { n: 'Tauro', d: 'Tauro, el toro, con Aldebarán: su estrella anaranjada.', b: [0.47, 0.52], l: [[[0.4, 0.44], [0.47, 0.52], [0.53, 0.45]], [[0.47, 0.52], [0.48, 0.6]]] },
  escorpio: { n: 'Escorpio', d: 'Escorpio, el escorpión, con Antares: su corazón rojo.', b: [0.33, 0.33], l: [[[0.27, 0.22], [0.31, 0.28], [0.33, 0.33], [0.35, 0.4], [0.36, 0.47], [0.34, 0.53], [0.29, 0.56], [0.25, 0.54]]] },
  sagitario: { n: 'Sagitario', d: 'Sagitario, el arquero, que apunta al centro de la Vía Láctea.', l: [[[0.45, 0.58], [0.52, 0.56], [0.55, 0.63], [0.48, 0.66], [0.45, 0.58]], [[0.52, 0.56], [0.5, 0.5]]] },
  centauro: { n: 'el Centauro', d: 'El Centauro: sus dos estrellas más brillantes apuntan a la Cruz del Sur.', b: [0.83, 0.4], l: [[[0.83, 0.4], [0.78, 0.42], [0.74, 0.47], [0.7, 0.56]]] },
};
/* según el mes se ven unas u otras (de noviembre a abril, las de verano; de mayo a octubre, las de invierno) */
export const bajar = c => ({ ...c, b: c.b && [c.b[0], 0.2 + c.b[1] * 0.78], l: c.l.map(tr => tr.map(([a, b]) => [a, 0.2 + b * 0.78])) }); /* deja espacio arriba para el título */
export const delCielo = f => { const m = f.getMonth(); return ((m >= 10 || m <= 3) ? ['cruz', 'orion', 'can', 'tauro'] : ['cruz', 'escorpio', 'sagitario', 'centauro']).map(k => bajar(CONST[k])); };
/* claves de las constelaciones que se ven en el cielo de esa fecha (para elegir una como regalo) */
export const clavesCielo = f => { const m = f.getMonth(); return (m >= 10 || m <= 3) ? ['cruz', 'orion', 'can', 'tauro'] : ['cruz', 'escorpio', 'sagitario', 'centauro']; };

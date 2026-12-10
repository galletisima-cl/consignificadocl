/* constelaciones del cielo de Chile: cada una es una lista de trazos [[x, y], ...] en un cuadrado de 0 a 1; b = estrella destacada */
export const CONST = {
  orion: { n: 'Orión', d: 'Orión, el cazador. Sus tres estrellas del centro son las Tres Marías.', l: [[[0.22, 0.22], [0.27, 0.33], [0.22, 0.45]], [[0.36, 0.2], [0.31, 0.34], [0.37, 0.44]], [[0.27, 0.33], [0.29, 0.335], [0.31, 0.34]], [[0.22, 0.22], [0.36, 0.2]]] },
  can: { n: 'el Can Mayor', d: 'El Can Mayor, con Sirio: la estrella más brillante de todo el cielo.', b: [0.17, 0.58], l: [[[0.17, 0.58], [0.15, 0.65], [0.19, 0.72], [0.25, 0.76]], [[0.19, 0.72], [0.24, 0.68], [0.17, 0.58]]] },
  cruz: { n: 'la Cruz del Sur', d: 'La Cruz del Sur, la que siempre muestra dónde está el sur.', l: [[[0.66, 0.17], [0.67, 0.34]], [[0.6, 0.265], [0.73, 0.25]]] },
  tauro: { n: 'Tauro', d: 'Tauro, el toro, con Aldebarán: su estrella anaranjada.', b: [0.47, 0.52], bc: '#ffb35a', l: [[[0.4, 0.44], [0.47, 0.52], [0.53, 0.45]], [[0.47, 0.52], [0.48, 0.6]]] },
  escorpio: { n: 'Escorpio', d: 'Escorpio, el escorpión, con Antares: su corazón rojo.', b: [0.33, 0.33], bc: '#ff6a4a', l: [[[0.27, 0.22], [0.31, 0.28], [0.33, 0.33], [0.35, 0.4], [0.36, 0.47], [0.34, 0.53], [0.29, 0.56], [0.25, 0.54]]] },
  sagitario: { n: 'Sagitario', d: 'Sagitario, el arquero, que apunta al centro de la Vía Láctea.', l: [[[0.45, 0.58], [0.52, 0.56], [0.55, 0.63], [0.48, 0.66], [0.45, 0.58]], [[0.52, 0.56], [0.5, 0.5]]] },
  /* 9 dic: más constelaciones para el regalo con significado (el telescopio sigue mostrando solo las 4 de cada temporada de delCielo).
     bc = color de su estrella destacada */
  pleyades: { n: 'las Siete Cabritas', d: 'Las Pléyades: siete hermanas que viajan juntas.', b: [0.5, 0.5], l: [[[0.4, 0.43], [0.44, 0.46], [0.5, 0.5], [0.56, 0.47], [0.6, 0.52], [0.55, 0.57], [0.5, 0.5]]] },
  geminis: { n: 'Géminis', d: 'Géminis, los gemelos Cástor y Pólux.', b: [0.47, 0.22], bc: '#ffcf8a', l: [[[0.31, 0.2], [0.33, 0.4], [0.35, 0.58], [0.33, 0.76]], [[0.47, 0.22], [0.49, 0.42], [0.52, 0.6], [0.55, 0.75]], [[0.31, 0.2], [0.47, 0.22]], [[0.33, 0.4], [0.49, 0.42]]] },
  quilla: { n: 'la Quilla', d: 'La Quilla, con Canopo: la segunda estrella más brillante.', b: [0.18, 0.3], bc: '#fff6dc', l: [[[0.18, 0.3], [0.34, 0.44], [0.5, 0.54], [0.66, 0.5], [0.78, 0.6]], [[0.5, 0.54], [0.56, 0.68], [0.7, 0.72]]] },
  leo: { n: 'Leo', d: 'Leo, el león, con Régulo en el corazón.', b: [0.3, 0.55], l: [[[0.3, 0.55], [0.31, 0.44], [0.26, 0.36], [0.29, 0.27], [0.36, 0.25]], [[0.3, 0.55], [0.56, 0.48], [0.74, 0.58], [0.54, 0.62], [0.3, 0.55]]] },
  virgo: { n: 'Virgo', d: 'Virgo, con Espiga: su estrella azul.', b: [0.52, 0.74], l: [[[0.52, 0.74], [0.48, 0.56], [0.4, 0.46], [0.28, 0.4]], [[0.48, 0.56], [0.62, 0.48], [0.74, 0.38]], [[0.4, 0.46], [0.45, 0.3], [0.52, 0.22]]] },
  lira: { n: 'la Lira', d: 'La Lira, con Vega.', b: [0.4, 0.22], l: [[[0.4, 0.22], [0.46, 0.36]], [[0.46, 0.36], [0.53, 0.34], [0.58, 0.56], [0.5, 0.58], [0.46, 0.36]]] },
  aguila: { n: 'el Águila', d: 'El Águila, con Altaír: su ojo.', b: [0.5, 0.45], l: [[[0.47, 0.39], [0.5, 0.45], [0.53, 0.51]], [[0.26, 0.34], [0.38, 0.4], [0.5, 0.45], [0.63, 0.52], [0.76, 0.56]], [[0.5, 0.45], [0.48, 0.74]]] },
  triangulo: { n: 'el Triángulo Austral', d: 'El Triángulo Austral, que solo se ve desde el sur.', b: [0.7, 0.56], bc: '#ffb35a', l: [[[0.28, 0.62], [0.7, 0.56], [0.46, 0.28], [0.28, 0.62]]] },
  pegaso: { n: 'Pegaso', d: 'Pegaso, el caballo alado, con su gran cuadrado.', l: [[[0.3, 0.3], [0.6, 0.28], [0.62, 0.58], [0.32, 0.6], [0.3, 0.3]], [[0.62, 0.58], [0.74, 0.68], [0.86, 0.66]], [[0.6, 0.28], [0.72, 0.2]]] },
  centauro: { n: 'el Centauro', d: 'El Centauro: sus dos estrellas más brillantes apuntan a la Cruz del Sur.', b: [0.83, 0.4], l: [[[0.83, 0.4], [0.78, 0.42], [0.74, 0.47], [0.7, 0.56]]] },
};
/* según el mes se ven unas u otras (de noviembre a abril, las de verano; de mayo a octubre, las de invierno) */
export const bajar = c => ({ ...c, b: c.b && [c.b[0], 0.2 + c.b[1] * 0.78], l: c.l.map(tr => tr.map(([a, b]) => [a, 0.2 + b * 0.78])) }); /* deja espacio arriba para el título */
export const delCielo = f => { const m = f.getMonth(); return ((m >= 10 || m <= 3) ? ['cruz', 'orion', 'can', 'tauro'] : ['cruz', 'escorpio', 'sagitario', 'centauro']).map(k => bajar(CONST[k])); };
/* claves de las constelaciones que se ven en el cielo de esa fecha (para elegir una como regalo).
   9 dic: cada una con los meses en que se ve de noche desde Chile (0 = enero). Las 7 primeras mantienen sus meses de antes. */
const VERANO = [10, 11, 0, 1, 2, 3], INVIERNO = [4, 5, 6, 7, 8, 9];
export const VISIBLE = {
  cruz: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], orion: VERANO, can: VERANO, tauro: VERANO, escorpio: INVIERNO, sagitario: INVIERNO, centauro: INVIERNO,
  pleyades: [9, 10, 11, 0, 1, 2], geminis: [11, 0, 1, 2, 3], quilla: [11, 0, 1, 2, 3, 4], leo: [1, 2, 3, 4, 5], virgo: [3, 4, 5, 6],
  lira: [6, 7, 8, 9], aguila: [6, 7, 8, 9, 10], triangulo: [4, 5, 6, 7, 8, 9], pegaso: [8, 9, 10, 11],
};
export const clavesCielo = f => { const m = f.getMonth(); return Object.keys(VISIBLE).filter(k => VISIBLE[k].includes(m)); };

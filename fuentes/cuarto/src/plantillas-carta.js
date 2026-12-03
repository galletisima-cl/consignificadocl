/* 10 plantillas de carta por perfil. Al elegir una, reemplaza el texto de la carta y queda editable.
   {para} y {de} se cambian por los nombres del registro (si faltan, se usa un saludo genérico). */
export const PLANTILLAS_CARTA = {
  amor: [
    { t: 'Lo que hemos caminado', x: `{para}:

Hay días en que me quedo pensando en todo lo que hemos caminado juntos. En las risas que no esperábamos, en las veces que nos tocó aprender a querernos mejor y en todos esos momentos chicos que, sin darnos cuenta, se volvieron nuestros.

Gracias por elegirme todos los días, incluso los días difíciles. Contigo todo se siente más liviano y más bonito.

Te amo,
{de}` },
    { t: 'Para cuando me extrañes', x: `{para}:

Te escribo esto para que lo leas cuando me extrañes. Para que sepas que, esté donde esté, una parte de mí siempre está pensando en ti.

Cierra los ojos un segundo y acuérdate de nuestro último abrazo. Ese abrazo sigue ahí, esperándote.

Falta poco para volver a vernos.
{de}` },
    { t: 'Gracias por elegirme', x: `{para}:

Nunca te lo digo lo suficiente, así que hoy lo dejo por escrito: gracias. Gracias por tu paciencia, por tus abrazos, por escucharme aunque hable de cosas sin importancia y por hacerme sentir en casa.

Elegirte ha sido la mejor decisión de mi vida, y lo volvería a hacer mil veces.

Con todo mi amor,
{de}` },
    { t: 'El día que te conocí', x: `{para}:

¿Te acuerdas del día en que nos conocimos? Yo me acuerdo de todo: de lo que llevabas puesto, de cómo me miraste y de lo nervioso/a que estaba.

No tenía idea de que esa persona iba a cambiarme la vida. Hoy no me imagino un solo día sin ti.

Gracias por llegar.
{de}` },
    { t: 'Lo que me gusta de ti', x: `{para}:

Me gusta cómo te ríes cuando algo te da mucha risa. Me gusta cómo me miras cuando crees que no me doy cuenta. Me gusta tu forma de cuidar a los demás y tu manera de hacerme sentir importante.

Podría seguir escribiendo toda la noche, pero mejor te lo digo en persona.

Te quiero,
{de}` },
    { t: 'Nuestro futuro', x: `{para}:

A veces me pongo a soñar con todo lo que nos falta por vivir: los viajes, las mañanas tranquilas, las metas que vamos a cumplir y hasta las discusiones tontas que después nos dan risa.

No sé exactamente cómo será el futuro, pero sé que lo quiero contigo.

Vamos por todo, juntos.
{de}` },
    { t: 'Perdón y gracias', x: `{para}:

Sé que no siempre lo hago bien. A veces me equivoco, me enojo por tonteras o no te digo lo que siento a tiempo. Perdón por esas veces.

Y gracias por quedarte, por entenderme y por seguir apostando por nosotros. Prometo seguir aprendiendo a quererte mejor.

Siempre tuyo/a,
{de}` },
    { t: 'Un aniversario más', x: `{para}:

Un año más a tu lado y sigo sintiendo lo mismo que al principio, o incluso más. Hemos crecido, hemos cambiado, pero lo nuestro sigue intacto.

Brindo por todo lo que hemos construido y por todo lo que viene.

¡Feliz aniversario, mi amor!
{de}` },
    { t: 'Mi lugar favorito', x: `{para}:

Si me preguntan cuál es mi lugar favorito en el mundo, la respuesta es fácil: tus brazos. Ahí se me olvida el cansancio, las preocupaciones y el ruido.

Gracias por ser mi refugio y mi lugar seguro.

Te amo con todo,
{de}` },
    { t: 'Corta y directa', x: `{para}:

No soy de muchas palabras, así que voy al grano: te amo, me haces feliz y no te cambiaría por nada.

Eso. Ahora ve a explorar tu regalo 😊

{de}` },
  ],
  familia: [
    { t: 'Gracias por todo', x: `{para}:

Gracias por cada cosa que hiciste por mí, incluso por las que nunca vi. Por las noches sin dormir, por los consejos que no siempre quise escuchar y por estar siempre, pase lo que pase.

Todo lo bueno que hay en mí tiene un poco de ti.

Con todo mi cariño,
{de}` },
    { t: 'Recuerdos que guardo', x: `{para}:

Hay recuerdos que guardo como tesoros: las comidas en familia, las risas en la mesa, los paseos y esos detalles chicos que hacían que todo se sintiera como hogar.

Este regalo es una forma de guardar algunos de esos recuerdos en un solo lugar, para que los tengas siempre cerca.

Te quiero mucho,
{de}` },
    { t: 'Lo que entiendo ahora', x: `{para}:

Con los años he ido entendiendo mejor todo lo que me diste. Cosas que antes no veía, hoy las valoro un montón: tu esfuerzo, tu paciencia y todo lo que dejaste de lado para que estuviéramos bien.

Gracias. De verdad.

{de}` },
    { t: 'Orgullo', x: `{para}:

Quiero que sepas lo orgulloso/a que estoy de ti. De la persona que eres, de cómo enfrentas las cosas y de todo lo que has logrado.

Nunca olvides lo mucho que vales y lo mucho que te queremos.

Con amor,
{de}` },
    { t: 'Desde que llegaste', x: `{para}:

Desde el día en que llegaste, la vida tiene otro color. Me enseñaste a querer de una forma que no conocía y a ver el mundo con otros ojos.

Ojalá este rincón te recuerde, cada vez que lo abras, cuánto te quiero.

Siempre contigo,
{de}` },
    { t: 'Lo que no te digo seguido', x: `{para}:

Hay cosas que no te digo seguido, así que te las escribo: te admiro, te agradezco y te quiero muchísimo.

A veces el día a día nos gana y se nos olvida decirlo, pero quiero que lo sepas siempre.

Un abrazo enorme,
{de}` },
    { t: 'Feliz cumpleaños', x: `{para}:

¡Feliz cumpleaños! Hoy quería regalarte algo distinto: un rincón lleno de recuerdos, fotos y mensajes, para que veas lo importante que eres para nosotros.

Que este año venga lleno de salud, alegría y momentos bonitos en familia.

Con mucho cariño,
{de}` },
    { t: 'Nuestra familia', x: `{para}:

No somos una familia perfecta, pero somos la mía, y no la cambiaría por nada. Con nuestras peleas, nuestras bromas internas y nuestras tradiciones raras.

Gracias por ser parte fundamental de esta historia.

Te quiero,
{de}` },
    { t: 'Aunque estemos lejos', x: `{para}:

Aunque no nos veamos tan seguido como quisiera, quiero que sepas que siempre estás en mis pensamientos.

Este regalo es para acortar un poquito la distancia. Cada vez que lo abras, piensa que te estoy mandando un abrazo.

Te extraño,
{de}` },
    { t: 'Corta y con cariño', x: `{para}:

Solo quería decirte que te quiero mucho y que agradezco tenerte en mi vida.

Ahora ve a recorrer tu rincón, que te preparé varias sorpresas 😊

{de}` },
  ],
  amistad: [
    { t: 'El día que nos conocimos', x: `{para}:

¿Te acuerdas del día en que nos conocimos? Yo sí. Quién iba a pensar que de esa conversación iba a salir una de las amistades más importantes de mi vida.

Gracias por aparecer y por quedarte.

Tu amigo/a,
{de}` },
    { t: 'En las buenas y en las malas', x: `{para}:

Gracias por estar en las buenas, en las malas y en las ridículas. Por contestar mis audios eternos, por reírte de mis tonteras y por decirme las cosas como son, aunque no siempre quiera escucharlas.

Eres de esas personas que hacen la vida más fácil.

{de}` },
    { t: 'Aventuras pendientes', x: `{para}:

Tengo una lista de aventuras pendientes contigo: ese viaje que siempre decimos que vamos a hacer, ese panorama que dejamos para "la próxima" y muchas tardes más de conversar sin mirar la hora.

Este año sí las cumplimos. ¿Trato?

{de}` },
    { t: 'Mi persona favorita', x: `{para}:

Si tuviera que elegir a alguien para estar en una isla desierta, sería a ti (aunque probablemente nos perderíamos el primer día).

Gracias por ser mi persona favorita para reírme, para llorar y para hablar de todo y de nada.

{de}` },
    { t: 'Gracias por escucharme', x: `{para}:

Gracias por escucharme cuando más lo necesitaba, sin juzgarme y sin apuro. No sabes lo mucho que eso significa para mí.

Quiero que sepas que yo también estoy aquí para ti, siempre.

Un abrazo gigante,
{de}` },
    { t: 'Feliz cumpleaños', x: `{para}:

¡Feliz cumpleaños! Te armé este rincón con recuerdos, fotos y canciones que me hacen pensar en ti.

Que este nuevo año venga cargado de cosas buenas, panoramas épicos y muchas risas. Yo me encargo de algunas.

¡Te quiero, amigo/a!
{de}` },
    { t: 'Aunque estemos lejos', x: `{para}:

La distancia es una lata, pero no cambia nada de lo importante. Sigues siendo de las personas que más quiero y extraño.

Cada vez que abras este regalo, acuérdate de que alguien al otro lado está contando los días para volver a verte.

{de}` },
    { t: 'Los años que llevamos', x: `{para}:

Llevamos años de amistad y han pasado mil cosas: cambios, mudanzas, risas, penas y celebraciones. Y aquí seguimos.

No todas las amistades aguantan tanto. La nuestra sí, y eso vale oro.

Por muchos años más,
{de}` },
    { t: 'Perdón por desaparecer', x: `{para}:

Sé que a veces desaparezco, contesto tarde o se me pasan las fechas importantes. Perdón por eso.

Pero quiero que sepas que te tengo siempre presente y que nuestra amistad me importa muchísimo.

Prometo estar más cerca,
{de}` },
    { t: 'Corta y directa', x: `{para}:

No te voy a escribir un testamento: eres lo máximo y te quiero mucho.

Ya, ahora ve a ver tu regalo antes de que me ponga sentimental 😄

{de}` },
  ],
};

/* texto final de una plantilla con los nombres puestos */
export function armarPlantilla(x, d) {
  const para = (d.para || '').trim(), de = (d.de || '').trim();
  return x.replace('{para}:', para ? para + ':' : 'Hola:').replace(/\{para\}/g, para).replace(/\{de\}/g, de).replace(/\n+$/, '').trim();
}

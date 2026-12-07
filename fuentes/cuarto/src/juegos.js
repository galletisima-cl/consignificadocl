/* ---------- Juegos de la consola, dentro del cuarto (7 dic) ----------
   Antes la consola saltaba a la app antigua (/amor/?r=…#preguntas), que no abría el modo prueba ni los juegos sueltos.
   Es el mismo código de esos juegos (¿Qué tanto nos conocemos?, ¿Qué preferirías? y los minijuegos), ahora en una capa
   sobre el cuarto: abrirJuego(raiz, ctx, juego) y cerrarJuego(). ctx = {slug, ses, soy, de, para, telDe, telPara, tipo, fotos:[{url}], salir} */
let CTX = {}, S = {}, SOY = null, VISTA = '', PEND = '';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tel = t => { let d = String(t || '').replace(/\D/g, ''); if (d.length === 9 && d[0] === '9') d = '56' + d; else if (d.length === 8) d = '569' + d; return d; };
const wa = (t, msg) => 'https://wa.me/' + tel(t) + '?text=' + encodeURIComponent(msg);
const slugActual = () => CTX.slug || '';
const sesVer = () => CTX.ses || '';
const P = () => ({ tipo: S.tipo || 'amor' });
async function api(b) {
  const r = await fetch('/api/regalo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No se pudo conectar. Revisa tu internet.'); return j;
}
/* lluvia de corazones al ganar */
function rain(n) {
  const sym = S.tipo === 'amistad' ? '★' : '♥';
  for (let i = 0; i < Math.min(n, 40); i++) {
    const e = document.createElement('span'); e.className = 'cj-lluvia'; e.textContent = sym;
    e.style.cssText = `left:${Math.random() * 100}vw;font-size:${14 + Math.random() * 22}px;animation-duration:${2.2 + Math.random() * 1.8}s;animation-delay:${Math.random() * 0.8}s`;
    document.body.appendChild(e); setTimeout(() => e.remove(), 5000);
  }
}
function pintar() {
  if (VISTA === 'preguntas') return renderPreguntas();
  if (VISTA === 'prefieres') return renderPrefieres();
  return renderMinis().then(() => { if (PEND && VISTA === 'minijuegos' && MJ.rec && pjYo()) { const id = PEND; PEND = ''; mjAbrir(id); } });
}
/* ---------- Juego de preguntas para los dos (inspirado en SUSH) ----------
   2 modos: "¡Adivina las respuestas!" (cada uno responde por sí mismo; ganan las que coinciden) y
   "¿Tú o Yo?" (¿quién es más probable que…?; coinciden si eligen a la misma persona).
   Las respuestas se guardan en el servidor (datos._preguntas) y solo se muestran cuando los dos terminan la categoría.
   Nivel = 1 + categorías terminadas por los dos; algunas se desbloquean con nivel. Las ids deben calzar con PREG_CATS de api/regalo.js */
const PREGUNTAS=[
 {modo:'adivina',titulo:'¡Adivina las respuestas!',sub:'Respondan cada uno por su cuenta: ganan las respuestas que coinciden.',cats:[
  {id:'reaccion',n:'Reaccionando a las acciones de otros',qs:[
   ['Alguien se te cuela en la fila del súper. ¿Qué haces?',['Le digo algo al tiro','Lo miro feo y me aguanto','Me da lo mismo','Le comento a quien está al lado']],
   ['Alguien llega 40 minutos tarde a juntarse contigo.',['Me enojo pero no digo nada','Le pido que avise la próxima','Ni me doy cuenta: yo también llego tarde','Me voy']],
   ['Te regalan algo que no te gusta.',['Pongo mi mejor cara','Digo la verdad con cariño','Se lo regalo a otra persona','Lo guardo para siempre en un cajón']],
   ['Alguien te interrumpe mientras hablas.',['Sigo hablando más fuerte','Lo dejo y retomo después','Le digo «déjame terminar»','Me callo y no cuento nada más']],
   ['Te dejan en visto por horas.',['Me da lo mismo','Reviso su última conexión','Mando otro mensaje','Le dejo en visto de vuelta']],
   ['Te hacen un cumplido delante de todos.',['Me pongo rojo/a','Respondo con otro cumplido','Hago una broma','Digo «gracias» y cambio el tema']]]},
  {id:'situaciones',n:'Manejando diferentes situaciones',qs:[
   ['Se corta la luz en la noche.',['Velas y conversación','Me duermo temprano','Celular hasta que muera la batería','Salgo a ver si es en todo el barrio']],
   ['Te pierdes en una ciudad que no conoces.',['Abro el mapa','Le pregunto a alguien','Sigo caminando a ver qué encuentro','Llamo a alguien']],
   ['Te sobran $50.000 a fin de mes.',['Los ahorro','Una buena comida','Algo para la casa','Un panorama sorpresa']],
   ['Se te olvidó un cumpleaños importante.',['Llamo al tiro a pedir perdón','Regalo atrasado, pero buenísimo','Hago como que me acordaba','Invento un panorama para compensar']],
   ['El plan del sábado se cancela a última hora.',['Pijama y serie','Armo otro plan al tiro','Siesta','Ordeno la casa']],
   ['Te toca hablar en público.',['Me encanta','Me preparo un montón','Me tiemblan las piernas','Improviso']]]},
  {id:'descanso',n:'Tu día de descanso perfecto',qs:[
   ['¿A qué hora te levantas?',['Antes de las 8','Entre 8 y 10','Cerca del almuerzo','¿Levantarme?']],
   ['¿Desayuno ideal?',['Huevos con palta y pan amasado','Café y nada más','Panqueques o waffles','Brunch afuera']],
   ['¿Dónde lo pasas?',['En la casa','En la playa','En el campo o la montaña','Paseando por la ciudad']],
   ['¿Qué haces en la tarde?',['Siesta','Deporte','Serie o película','Juntarme con gente']],
   ['¿Qué se come en la noche?',['Pizza','Asado','Sushi','Algo cocinado en casa']],
   ['¿Con qué terminas el día?',['Un buen libro','Conversando','Videos en el celular','Un baño largo']]]},
  {id:'relaciones',n:'Relaciones y conexiones',nivel:2,qs:[
   ['¿Cómo demuestras cariño?',['Con palabras','Con abrazos','Con detalles o regalos','Haciendo cosas por el otro']],
   ['¿Qué te hace sentir más querido/a?',['Que me escuchen','Que me sorprendan','Pasar tiempo juntos','Que me ayuden']],
   ['¿Cuánto te gusta hablar en el día?',['Todo el rato','Un par de mensajes','En la noche, todo de una','Cuando hay algo que contar']],
   ['¿Qué valoras más en alguien?',['Que sea honesto','Que me haga reír','Que sea leal','Que me apoye']],
   ['Una noche perfecta juntos sería…',['Cocinar algo rico','Salir a bailar','Maratón de series','Conversar hasta tarde']],
   ['¿Cómo te gusta celebrar tu cumpleaños?',['Una gran fiesta','Algo íntimo','Un viaje','Que no me hagan nada']]]},
  {id:'conflictos',n:'Manejo de conflictos',nivel:4,qs:[
   ['Después de una discusión, tú…',['Necesito espacio','Quiero hablarlo al tiro','Hago como que no pasó nada','Pido perdón primero']],
   ['¿Quién debería dar el primer paso?',['El que se equivocó','El que está más tranquilo','Cualquiera, da lo mismo','Yo, siempre']],
   ['Cuando te enojas…',['Me quedo callado/a','Hablo fuerte','Salgo a caminar','Se me salen las lágrimas']],
   ['¿Qué te ayuda a calmarte?',['Un abrazo','Estar solo/a un rato','Comer algo rico','Reírme de algo']],
   ['Una pelea por algo tonto…',['Se arregla con una broma','Hay que hablarla igual','Se olvida sola','Termina en risas']],
   ['¿Cómo prefieres que te pidan perdón?',['Con palabras','Con un detalle','Con un abrazo','Cambiando lo que pasó']]]}]},
 {modo:'tuyo',titulo:'¿Tú o Yo?',sub:'¿Quién es más probable que…? Elijan a la misma persona para que coincida.',cats:[
  {id:'viajes',n:'Viajes épicos y aventuras',qs:['…se pierda en un aeropuerto','…se olvide el carnet o el pasaporte','…se tire en paracaídas','…haga la maleta a última hora','…pruebe la comida más rara del lugar','…se haga amigo de un desconocido en el viaje']},
  {id:'comida',n:'Foodies y banquetes',qs:['…se coma lo del plato del otro','…pida siempre lo mismo','…cocine mejor','…se coma el postre antes que la comida','…le saque foto a la comida antes de comer','…asalte el refri en la madrugada']},
  {id:'tech',n:'Tech y gadgets geeks',qs:['…pase más horas en el celular','…tenga 100 pestañas abiertas','…se quede sin batería','…arregle el wifi cuando se cae','…compre algo que vio en un anuncio','…se olvide todas sus contraseñas']},
  {id:'metas',n:'Objetivos squad',nivel:3,qs:['…cumpla los propósitos de año nuevo','…se levante temprano a hacer deporte','…ahorre para algo grande','…aprenda un idioma nuevo','…organice el próximo panorama','…se haga famoso/a']},
  {id:'pop',n:'Chismes de famosos y vibra pop',nivel:6,qs:['…sepa el último chisme antes que nadie','…se sepa todas las canciones del momento','…llore con una película','…se aprenda un baile viral','…se saque una foto con un famoso','…vea un reality entero en un fin de semana']}]}];
let PJ={resp:null,modo:'adivina',err:''};
const pjCat=id=>{for(const m of PREGUNTAS)for(const c of m.cats)if(c.id===id)return Object.assign({modo:m.modo},c);return null};
const pjYo=()=>{if(SOY==='de'||SOY==='para')return SOY;let q='';try{q=localStorage.getItem('mascota-'+slugActual()+'-quien')||''}catch(e){}return q==='Él'?'de':q==='Ella'?'para':''};
const pjNom=q=>(q==='de'?S.de:S.para)||(q==='de'?'Quien regala':'Quien recibe');
const pjOtro=q=>q==='de'?'para':'de';
const pjNivel=()=>{const r=PJ.resp||{de:{},para:{}};let n=1;for(const m of PREGUNTAS)for(const c of m.cats)if(r.de[c.id]&&r.para[c.id])n++;return n};
const pjIni=q=>esc((pjNom(q)||'?').trim().charAt(0).toUpperCase());
async function pjCargar(){
  const slug=slugActual();PJ.err='';
  try{const j=await api({accion:'preguntas',r:slug,s:sesVer(slug),op:'leer'});PJ.resp=j.resp}catch(e){PJ.err=e.message}
}
function pjMarco(html){
  $('#regalo').innerHTML=`<section class="scene pj" data-modo="${PJ.modo}"><div class="pj-in">
    <button class="ghost vmenu" id="pjMenu" type="button">${esc(CTX.volverTxt || '← Volver al cuarto')}</button>${html}</div></section>`;
  $('#pjMenu').onclick=()=>CTX.salir&&CTX.salir();
}
async function renderPreguntas(){
  if(!pjYo()){pjQuien();return}
  if(!PJ.resp){pjMarco('<p class="pj-sub">Cargando…</p>');await pjCargar();if(VISTA!=='preguntas')return}
  if(PJ.err&&!PJ.resp){pjMarco(`<p class="pj-sub">${esc(PJ.err)}</p>`);return}
  const yo=pjYo(),otro=pjOtro(yo),r=PJ.resp,nv=pjNivel(),m=PREGUNTAS.find(x=>x.modo===PJ.modo);
  pjMarco(`<div class="pj-tabs">${PREGUNTAS.map(x=>`<button type="button" data-pm="${x.modo}" class="${x.modo===PJ.modo?'on':''}">${x.modo==='adivina'?'🎯 Adivina':'👉 ¿Tú o Yo?'}</button>`).join('')}</div>
    <h1 class="pj-h">${esc(m.titulo)}</h1><p class="pj-sub">${esc(m.sub)}</p><p class="pj-nivel">⭐ Nivel ${nv}</p>
    <div class="pj-lista">${m.cats.map(c=>{
      const bloq=(c.nivel||1)>nv,mio=!!r[yo][c.id],suyo=!!r[otro][c.id],listo=mio&&suyo;
      const fichas=bloq?`<span class="pj-lock">🔒<b>NIVEL ${c.nivel}</b></span>`:listo?'<span class="pj-ok">✔</span>'
        :`<span class="pj-fichas"><i class="pj-av">${pjIni(yo)}<em>${mio?'✔':'⏱'}</em></i><i class="pj-av">${pjIni(otro)}<em>${suyo?'✔':'⏱'}</em></i></span>`;
      return `<button type="button" class="pj-cat${bloq?' bloq':''}${listo?' listo':''}" data-pc="${c.id}" ${bloq?'disabled':''}><span class="pj-n">${esc(c.n)}</span>${fichas}</button>`}).join('')}</div>
    <p class="pj-ayuda">✔ ya respondió · ⏱ falta que responda. Cuando los dos terminen una categoría, se muestran los resultados y suben de nivel.</p>`);
  $('#regalo').querySelectorAll('[data-pm]').forEach(b=>b.onclick=()=>{PJ.modo=b.dataset.pm;renderPreguntas()});
  $('#regalo').querySelectorAll('[data-pc]').forEach(b=>b.onclick=()=>{const id=b.dataset.pc;
    if(r[yo][id]&&r[otro][id])pjResultado(id);else if(r[yo][id])pjEspera(id);else pjJugar(id)});
  $('#regalo .pj-lista').classList.add('unlock');
}
function pjQuien(){
  pjMarco(`<h1 class="pj-h">¿Quién eres?</h1><p class="pj-sub">Así sabemos de quién son las respuestas. Se guarda en este celular.</p>
    <div class="pj-ops"><button type="button" data-q="Él">Soy ${esc(pjNom('de'))}</button><button type="button" data-q="Ella">Soy ${esc(pjNom('para'))}</button></div>`);
  $('#regalo').querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{try{localStorage.setItem('mascota-'+slugActual()+'-quien',b.dataset.q)}catch(e){}pintar()});
}
function pjOpciones(c,i){return c.modo==='tuyo'?[pjNom(pjYo())+' (yo)',pjNom(pjOtro(pjYo()))]:c.qs[i][1]}
function pjTexto(c,i){return c.modo==='tuyo'?'¿Quién es más probable que '+c.qs[i].replace(/^…/,'')+'?':c.qs[i][0]}
function pjJugar(id){
  const c=pjCat(id),resp=[];let i=0;
  const paso=()=>{
    if(i>=c.qs.length){pjGuardar(c,resp);return}
    pjMarco(`<p class="pj-cat-t">${esc(c.n)}</p><div class="pj-barra"><i style="width:${i/c.qs.length*100}%"></i></div><p class="pj-sub">Pregunta ${i+1} de ${c.qs.length}</p>
      <div class="pj-preg"><h2>${esc(pjTexto(c,i))}</h2><div class="pj-ops${c.modo==='tuyo'?' dos':''}">${pjOpciones(c,i).map((o,j)=>`<button type="button" data-o="${j}">${esc(o)}</button>`).join('')}</div></div>
      ${i?'<button class="ghost pj-atras" id="pjAtras" type="button">← Anterior</button>':''}`);
    $('#regalo').querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{
      let v=+b.dataset.o;if(c.modo==='tuyo')v=v===0?(pjYo()==='de'?0:1):(pjYo()==='de'?1:0); // se guarda la persona: 0 = quien regala, 1 = quien recibe
      resp[i]=v;b.classList.add('elegida');setTimeout(()=>{i++;paso()},260)});
    const at=$('#pjAtras');if(at)at.onclick=()=>{i--;paso()};
  };paso();
}
async function pjGuardar(c,resp){
  pjMarco('<p class="pj-sub">Guardando tus respuestas…</p>');
  const slug=slugActual();
  try{const j=await api({accion:'preguntas',r:slug,s:sesVer(slug),op:'guardar',quien:pjYo(),cat:c.id,resp,ep:window.APP?APP.ep():''});PJ.resp=j.resp;
    if(PJ.resp[pjOtro(pjYo())][c.id])pjResultado(c.id,true);else pjEspera(c.id,true)}
  catch(e){pjMarco(`<p class="pj-sub">${esc(e.message)}</p><button class="btn pri" id="pjOtra" type="button">Intentar de nuevo</button>`);$('#pjOtra').onclick=()=>pjGuardar(c,resp)}
}
function pjEspera(id,nuevo){
  const c=pjCat(id),otro=pjOtro(pjYo()),tel=otro==='de'?S.telDe:S.telPara;
  pjMarco(`<div class="pj-fin"><p class="pj-big">⏱</p><h1 class="pj-h">${nuevo?'¡Listo!':'Ya respondiste'}</h1>
    <p class="pj-sub">Tus respuestas de «${esc(c.n)}» quedaron guardadas. Ahora le toca a ${esc(pjNom(otro))}: cuando responda, verán cuántas coincidieron.</p>
    ${tel?`<a class="btn wa" target="_blank" rel="noopener" href="${wa(tel,'Ya respondí «'+c.n+'» en nuestro juego de preguntas. ¡Te toca! '+location.origin+'/amor/cuarto/?r='+slugActual()+'#juego=preguntas')}">Avisarle por WhatsApp</a>`:''}
    <button class="btn pri" id="pjVolver" type="button">Ver las categorías</button></div>`);
  $('#pjVolver').onclick=()=>renderPreguntas();
}
function pjResultado(id,nuevo){
  const c=pjCat(id),r=PJ.resp,a=r.de[id],b=r.para[id],n=a.filter((x,i)=>x===b[i]).length,tot=c.qs.length,pct=Math.round(n/tot*100);
  const txt=(i,v)=>c.modo==='tuyo'?pjNom(v===0?'de':'para'):c.qs[i][1][v];
  const frase=pct===100?'¡Perfecto! Son tal para cual.':pct>=67?'¡Se conocen muy bien!':pct>=34?'Nada mal… pero hay cosas por descubrir.':'¡Uy! Tienen mucho de qué conversar.';
  pjMarco(`<p class="pj-cat-t">${esc(c.n)}</p><div class="pj-anillo" style="--p:${pct}"><b>${n}/${tot}</b><small>coincidencias</small></div>
    <h1 class="pj-h">${frase}</h1>
    <div class="pj-res">${c.qs.map((q,i)=>`<div class="pj-fila${a[i]===b[i]?' si':''}"><p>${esc(pjTexto(c,i))}</p>
      <div><span><i>${pjIni('de')}</i>${esc(txt(i,a[i]))}</span><span><i>${pjIni('para')}</i>${esc(txt(i,b[i]))}</span><em>${a[i]===b[i]?'✔':'✖'}</em></div></div>`).join('')}</div>
    <button class="btn pri" id="pjVolver" type="button">Ver las categorías</button>`);
  $('#pjVolver').onclick=()=>renderPreguntas();
  if(nuevo&&pct>=50)rain(50);
}

/* ---------- Minijuegos: Pégale al topo, Miso Rush y Puzzle. Récord de cada uno en el servidor (datos._records) ---------- */
const MJ_JUEGOS=[
 {id:'topo',ico:'🔨',n:'Pégale al topo',d:'Toca a los bichitos antes de que se escondan. ¡Ojo con las bombas!',u:'pts'},
 {id:'miso',ico:'🚀',n:'Miso Rush',d:'Toca para volar y pasa entre los tubos sin chocar.',u:'pts'},
 {id:'puzzle',ico:'🧩',n:'Puzzle',d:'Ordena la foto deslizando las piezas lo más rápido posible.',u:'s',menos:true}];
let MJ={rec:null,stop:null};
const mjFmt=(j,v)=>v==null?'—':j.u==='s'?mjReloj(v):v+' pts';
const mjReloj=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
async function mjCargar(){const slug=slugActual();try{const j=await api({accion:'record',r:slug,s:sesVer(slug),op:'leer'});MJ.rec=j.records}catch(e){MJ.rec=MJ.rec||{de:{},para:{}}}}
async function renderMinis(){
  if(!pjYo()){pjQuien();return}
  if(!MJ.rec){pjMarco('<p class="pj-sub">Cargando…</p>');await mjCargar();if(VISTA!=='minijuegos')return}
  const yo=pjYo(),otro=pjOtro(yo),r=MJ.rec;
  pjMarco(`<h1 class="pj-h">🕹️ Minijuegos</h1><p class="pj-sub">Jueguen y compitan por el récord: el mejor puntaje de cada uno queda guardado.</p>
    <div class="pj-lista mj-lista">${MJ_JUEGOS.map(j=>{const a=r[yo][j.id],b=r[otro][j.id];
      const gana=a!=null&&b!=null?(j.menos?(a<b?yo:b<a?otro:''):(a>b?yo:b>a?otro:'')):'';
      return `<button type="button" class="pj-cat mj-card" data-mj="${j.id}"><span class="mj-ico">${j.ico}</span><span class="mj-t"><b>${j.n}</b><small>${j.d}</small>
        <span class="mj-recs"><i class="${gana===yo?'top':''}">${gana===yo?'👑':''}${esc(pjNom(yo))}: ${mjFmt(j,a)}</i><i class="${gana===otro?'top':''}">${gana===otro?'👑':''}${esc(pjNom(otro))}: ${mjFmt(j,b)}</i></span></span></button>`}).join('')}</div>`);
  $('#regalo .pj').dataset.modo='mini';
  $('#regalo .mj-lista').classList.add('unlock');
  $('#regalo').querySelectorAll('[data-mj]').forEach(b=>b.onclick=()=>mjAbrir(b.dataset.mj));
}
function mjAbrir(id){
  const j=MJ_JUEGOS.find(x=>x.id===id);
  const ov=document.createElement('div');ov.id='mj';ov.className='mj mj-'+id;
  ov.innerHTML=`<div class="mj-hud"><b id="mjPts">0</b><span class="mj-reloj" id="mjReloj">⏱ 00:00</span><span id="mjVidas"></span><button type="button" class="mj-x" id="mjX" aria-label="Salir">✕</button></div><div class="mj-zona" id="mjZona"></div>`;
  (document.querySelector('.cj')||document.body).appendChild(ov);
  const cerrar=()=>{if(MJ.stop)MJ.stop();MJ.stop=null;ov.remove();document.body.style.overflow='';renderMinis()};
  $('#mjX').onclick=cerrar;
  const fin=async(valor,extra)=>{if(MJ.stop)MJ.stop();MJ.stop=null;
    const yo=pjYo(),ant=MJ.rec[yo][id];let mejor=ant==null||(j.menos?valor<ant:valor>ant);
    const slug=slugActual();
    if(mejor&&(j.menos||valor>0))try{const k=await api({accion:'record',r:slug,s:sesVer(slug),quien:yo,juego:id,valor,ep:window.APP?APP.ep():''});MJ.rec=k.records}catch(e){}
    const b=MJ.rec[pjOtro(yo)][id];
    const res=document.createElement('div');res.className='mj-fin';
    res.innerHTML=`<div class="mj-panel"><p class="mj-big">${extra||'¡Se acabó!'}</p><p class="mj-valor">${mjFmt(j,valor)}</p>
      <p>${mejor&&(j.menos||valor>0)?'🏆 ¡Nuevo récord personal!':'Tu récord: '+mjFmt(j,MJ.rec[yo][id])}</p>
      <p class="mj-otro">${esc(pjNom(pjOtro(yo)))}: ${mjFmt(j,b)}</p>
      <div class="mj-bts"><button class="btn pri" id="mjOtra" type="button">Jugar otra vez</button><button class="btn ghost" id="mjSal" type="button">Volver</button></div></div>`;
    ov.appendChild(res);if(mejor&&(j.menos||valor>0))rain(40);
    $('#mjOtra').onclick=()=>{ov.remove();mjAbrir(id)};$('#mjSal').onclick=cerrar};
  ({topo:mjTopo,miso:mjMiso,puzzle:mjPuzzle})[id]($('#mjZona'),fin);
}
const mjVidas=(n,ico)=>{$('#mjVidas').innerHTML=Array.from({length:3},(_,i)=>`<i class="${i<n?'':'off'}">${ico}</i>`).join('')};
/* Bichito original (nube peluda) para el topo */
const BICHO=(c1,c2,cara)=>`<svg viewBox="0 0 100 100"><g fill="${c1}" stroke="#2b1d3a" stroke-width="3">
  <path d="M18 100 V52 C10 44 14 30 24 30 C24 18 38 12 46 18 C52 8 68 10 70 22 C82 20 90 32 84 42 C92 48 90 62 82 64 V100Z"/></g>
  <circle cx="34" cy="30" r="6" fill="${c2}"/><circle cx="50" cy="22" r="6" fill="${c2}"/><circle cx="66" cy="28" r="6" fill="${c2}"/>
  ${cara||'<circle cx="38" cy="56" r="8" fill="#fff" stroke="#2b1d3a" stroke-width="3"/><circle cx="64" cy="56" r="8" fill="#fff" stroke="#2b1d3a" stroke-width="3"/><circle cx="39" cy="57" r="3.5" fill="#2b1d3a"/><circle cx="63" cy="57" r="3.5" fill="#2b1d3a"/><path d="M44 68 Q51 76 58 68" fill="#e2566b" stroke="#2b1d3a" stroke-width="3"/><circle cx="29" cy="68" r="5" fill="#f7a8a0" opacity=".8"/><circle cx="73" cy="68" r="5" fill="#f7a8a0" opacity=".8"/>'}</svg>`;
const BOMBA=`<svg viewBox="0 0 100 100"><circle cx="50" cy="62" r="30" fill="#2b2b3a" stroke="#11111a" stroke-width="3"/><rect x="42" y="24" width="16" height="12" rx="3" fill="#555"/><path d="M50 24 Q56 10 68 12" stroke="#a0703a" stroke-width="4" fill="none"/><circle cx="70" cy="11" r="6" fill="#ffb02e"/><circle cx="40" cy="54" r="7" fill="#fff"/><circle cx="60" cy="54" r="7" fill="#fff"/><circle cx="41" cy="55" r="3" fill="#000"/><circle cx="59" cy="55" r="3" fill="#000"/><path d="M38 72 L62 72" stroke="#fff" stroke-width="4"/></svg>`;
function mjTopo(z,fin){
  let pts=0,vidas=3,t=50,vivo=true;const timers=[];
  z.innerHTML=`<div class="topo-cerca"></div><div class="topo-grid">${Array.from({length:12},(_,i)=>`<div class="hoyo" data-h="${i}"><div class="hoyo-fondo"></div><div class="ventana"><div class="bicho"></div></div><div class="hoyo-borde"></div></div>`).join('')}</div>`;
  mjVidas(3,'🔨');$('#mjReloj').textContent='⏱ '+mjReloj(t);
  const hoyos=[...z.querySelectorAll('.hoyo')];
  const salir=(h)=>{const b=h.querySelector('.bicho');
    const r=Math.random(),tipo=r<.12?'bomba':r<.22?'oro':'normal';
    b.dataset.tipo=tipo;b.innerHTML=tipo==='bomba'?BOMBA:tipo==='oro'?BICHO('#ffd84a','#ff8a00'):BICHO('#eef7ff','#ff7a3d');
    b.classList.remove('golpe');b.classList.add('up');h.dataset.ocup='1';
    const dur=Math.max(550,1150-(50-t)*13);
    timers.push(setTimeout(()=>{b.classList.remove('up');setTimeout(()=>{h.dataset.ocup=''},180)},dur));
  };
  const ciclo=()=>{if(!vivo)return;const libres=hoyos.filter(h=>!h.dataset.ocup);if(libres.length)salir(libres[Math.floor(Math.random()*libres.length)]);
    if(t<35&&Math.random()<.35&&libres.length>1)salir(libres.filter(h=>!h.dataset.ocup)[0]);
    timers.push(setTimeout(ciclo,Math.max(380,900-(50-t)*11)))};
  hoyos.forEach(h=>h.addEventListener('pointerdown',e=>{const b=h.querySelector('.bicho');if(!vivo||!b.classList.contains('up')||b.classList.contains('golpe'))return;
    b.classList.add('golpe');const tipo=b.dataset.tipo,f=document.createElement('span');f.className='mj-flota';
    if(tipo==='bomba'){vidas--;mjVidas(vidas,'🔨');f.textContent='💥';z.classList.add('sacude');setTimeout(()=>z.classList.remove('sacude'),300);if(navigator.vibrate)navigator.vibrate(120)}
    else{const n=tipo==='oro'?3:1;pts+=n;$('#mjPts').textContent=pts;f.textContent='+'+n}
    h.appendChild(f);setTimeout(()=>f.remove(),700);
    setTimeout(()=>b.classList.remove('up'),160);
    if(vidas<=0){vivo=false;fin(pts,'💣 ¡Boom!')}}));
  const reloj=setInterval(()=>{t--;$('#mjReloj').textContent='⏱ '+mjReloj(Math.max(0,t));if(t<=0&&vivo){vivo=false;fin(pts,'⏱ ¡Tiempo!')}},1000);
  MJ.stop=()=>{vivo=false;clearInterval(reloj);timers.forEach(clearTimeout)};
  timers.push(setTimeout(ciclo,600));
}
function mjMiso(z,fin){
  const cv=document.createElement('canvas');z.appendChild(cv);const g=cv.getContext('2d');
  const dpr=Math.min(2,devicePixelRatio||1);let W,H;
  const tam=()=>{W=z.clientWidth;H=z.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';g.setTransform(dpr,0,0,dpr,0,0)};tam();
  const S2=Math.min(1.25,Math.max(.8,H/700)),PISO=()=>H-70;
  const yo={x:W*.3,y:H*.45,v:0,inv:0},tubos=[],estrellas=Array.from({length:40},()=>({x:Math.random(),y:Math.random()*.55,r:Math.random()*1.6+.5,f:Math.random()*6}));
  const edificios=[];for(let x=0;x<W*2+200;){const w=24+Math.random()*40;edificios.push({x,w,h:40+Math.random()*110});x+=w+4}
  let pts=0,vidas=3,vivo=true,empezo=false,dist=0,t0=performance.now(),ult=t0,raf,tiempo=0;
  mjVidas(3,'🍙');$('#mjReloj').textContent='Toca para volar';
  const salta=e=>{if(e)e.preventDefault();if(!vivo)return;empezo=true;yo.v=-430*S2};
  cv.addEventListener('pointerdown',salta);
  const nuevoTubo=x=>{const hueco=Math.max(150,205-pts*2)*S2,min=90,max=PISO()-hueco-60;tubos.push({x,y:min+Math.random()*(max-min),h:hueco,paso:false})};
  for(let i=0;i<3;i++)nuevoTubo(W+200+i*230);
  const golpe=()=>{if(yo.inv>0)return;vidas--;mjVidas(vidas,'🍙');yo.inv=1.4;if(navigator.vibrate)navigator.vibrate(100);if(vidas<=0){vivo=false;setTimeout(()=>fin(pts,'💥 ¡Chocaste!'),600)}};
  const dibujaYo=()=>{g.save();g.translate(yo.x,yo.y);g.rotate(Math.max(-.5,Math.min(.9,yo.v/700)));if(yo.inv>0&&Math.floor(yo.inv*10)%2)g.globalAlpha=.35;
    const r=22*S2;g.lineWidth=3;g.strokeStyle='#2b1d3a';
    // cola/aleta
    g.fillStyle='#ffd6a0';g.beginPath();g.ellipse(-r*1.05,0,r*.5,r*.3,Math.sin(tiempo*25)*.5,0,7);g.fill();g.stroke();
    // cuerpo arroz
    g.fillStyle='#fff';g.beginPath();g.ellipse(0,r*.25,r*1.05,r*.7,0,0,7);g.fill();g.stroke();
    // gorro salmón con rayas
    g.fillStyle='#f2735f';g.beginPath();g.ellipse(0,-r*.15,r*1.05,r*.65,0,Math.PI,0);g.closePath();g.fill();g.stroke();
    g.strokeStyle='#ffd0c4';g.lineWidth=2.5;for(const k of[-.4,0,.4]){g.beginPath();g.moveTo(r*k-4,-r*.75);g.lineTo(r*k+6,-r*.18);g.stroke()}
    // gafas
    g.strokeStyle='#2b1d3a';g.lineWidth=3;g.fillStyle='#dff3ff';for(const k of[.25,.75]){g.beginPath();g.arc(r*k,-r*.05,r*.28,0,7);g.fill();g.stroke();g.fillStyle='#2b1d3a';g.beginPath();g.arc(r*k+2,-r*.05,r*.1,0,7);g.fill();g.fillStyle='#dff3ff'}
    g.beginPath();g.arc(r*.55,r*.38,r*.14,0,Math.PI);g.stroke();
    g.restore()};
  const fondo=()=>{const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#141c33');gr.addColorStop(.5,'#4a1d6e');gr.addColorStop(1,'#8a1f8f');g.fillStyle=gr;g.fillRect(0,0,W,H);
    for(const s of estrellas){g.globalAlpha=.5+.5*Math.sin(tiempo*2+s.f);g.fillStyle='#fff';g.beginPath();g.arc(s.x*W,s.y*H,s.r,0,7);g.fill()}g.globalAlpha=1;
    // planeta con anillo
    g.save();g.translate(W*.82,H*.2);g.fillStyle='#e86be8';g.beginPath();g.arc(0,0,28,0,7);g.fill();g.strokeStyle='#ffffffaa';g.lineWidth=4;g.beginPath();g.ellipse(0,0,46,12,-.35,0,7);g.stroke();g.restore();
    // nubes
    g.fillStyle='#c78ad655';for(let i=0;i<5;i++){const x=((i*170-dist*.1)%(W+300)+W+300)%(W+300)-150;g.beginPath();g.arc(x,PISO()-150,90,Math.PI,0);g.fill()}
    // ciudad (parallax lento) con ventanas
    const off=dist*.25%(W+200);g.fillStyle='#2a0f4e';
    for(const e of edificios){const x=((e.x-off)%(W*2+200)+W*2+200)%(W*2+200)-100;g.fillRect(x,PISO()-e.h,e.w,e.h);g.fillStyle='#ffd86b88';for(let wy=PISO()-e.h+8;wy<PISO()-8;wy+=14)for(let wx=x+5;wx<x+e.w-6;wx+=10)if((wx*7+wy*3|0)%5)g.fillRect(wx,wy,4,6);g.fillStyle='#2a0f4e'}
    // piso: cuadrícula en perspectiva (synthwave)
    g.fillStyle='#200a40';g.fillRect(0,PISO(),W,H-PISO());g.strokeStyle='#b06bff66';g.lineWidth=1;
    for(let i=-10;i<=10;i++){g.beginPath();g.moveTo(W/2+i*40,PISO());g.lineTo(W/2+i*220,H);g.stroke()}
    for(let k=0;k<6;k++){const y=PISO()+Math.pow(((k+(dist*.01)%1)/6),2)*(H-PISO());g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
    // franja con rayas diagonales que avanza
    g.fillStyle='#e24fd6';g.fillRect(0,PISO()-2,W,4);};
  const tubo=(x,y,h,arriba)=>{const w=62*S2,c=72*S2;g.lineWidth=4;g.strokeStyle='#ef5fe6';const gr=g.createLinearGradient(x,0,x+w,0);gr.addColorStop(0,'#7280ff');gr.addColorStop(.25,'#dfe6ff');gr.addColorStop(.35,'#5a5ce0');gr.addColorStop(1,'#1d1fa8');g.fillStyle=gr;
    if(arriba){g.fillRect(x,-10,w,y+10);g.strokeRect(x,-10,w,y+10);g.fillRect(x-(c-w)/2,y-24,c,24);g.strokeRect(x-(c-w)/2,y-24,c,24)}
    else{g.fillRect(x,y,w,PISO()-y);g.strokeRect(x,y,w,PISO()-y);g.fillRect(x-(c-w)/2,y,c,24);g.strokeRect(x-(c-w)/2,y,c,24)}};
  const paso=ahora=>{const dt=Math.min(.033,(ahora-ult)/1000);ult=ahora;tiempo+=dt;
    if(empezo&&vivo){const vel=(165+pts*3)*S2;dist+=vel*dt;yo.v+=1350*S2*dt;yo.y+=yo.v*dt;yo.inv=Math.max(0,yo.inv-dt);
      for(const tb of tubos)tb.x-=vel*dt;
      if(tubos[0].x<-100){tubos.shift();nuevoTubo(tubos[tubos.length-1].x+230*S2)}
      const r=18*S2,w=62*S2;
      for(const tb of tubos){if(!tb.paso&&tb.x+w<yo.x){tb.paso=true;pts++;$('#mjPts').textContent=pts}
        if(yo.x+r>tb.x-5&&yo.x-r<tb.x+w+5&&(yo.y-r<tb.y||yo.y+r>tb.y+tb.h))golpe()}
      if(yo.y+r>PISO()){yo.y=PISO()-r;yo.v=-500*S2;golpe()}if(yo.y<r){yo.y=r;yo.v=0}
      $('#mjReloj').textContent='🏆 '+(MJ.rec[pjYo()].miso||0)}
    else if(!empezo){yo.y=H*.45+Math.sin(tiempo*4)*10;dist+=40*dt}
    fondo();for(const tb of tubos){tubo(tb.x,tb.y,tb.h,true);tubo(tb.x,tb.y+tb.h,tb.h,false)}dibujaYo();
    if(!empezo){g.fillStyle='#fff';g.font='700 22px Mulish,sans-serif';g.textAlign='center';g.fillText('Toca para volar',W/2,H*.62)}
    raf=requestAnimationFrame(paso)};
  raf=requestAnimationFrame(paso);addEventListener('resize',tam);
  MJ.stop=()=>{vivo=false;cancelAnimationFrame(raf);removeEventListener('resize',tam)};
}
function mjPuzzle(z,fin){
  const fotos=S.fotos.filter(f=>f.url&&!f.subiendo);
  const img=fotos.length?fotos[Math.floor(Math.random()*fotos.length)].url
    :'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5f8f"/><stop offset="1" stop-color="#6d3be8"/></linearGradient></defs><rect width="400" height="400" fill="url(#a)"/>${Array.from({length:14},(_,i)=>`<text x="${(i*97)%380+10}" y="${(i*61)%360+40}" font-size="${24+i%4*14}" opacity=".5">${['💖','⭐','🌸','🍪'][i%4]}</text>`).join('')}<text x="200" y="215" font-family="Arial" font-weight="700" font-size="44" fill="#fff" text-anchor="middle">${esc(S.de||'')} ♥ ${esc(S.para||'')}</text></svg>`);
  const N=4;let orden=[...Array(N*N).keys()],vacio=N*N-1,movs=0,seg=0,vivo=true;
  const vecinos=p=>[p-N,p+N,p%N?p-1:-1,p%N<N-1?p+1:-1].filter(x=>x>=0&&x<N*N);
  let prev=-1;for(let i=0;i<220;i++){const vs=vecinos(vacio).filter(x=>x!==prev);const v=vs[Math.floor(Math.random()*vs.length)];[orden[vacio],orden[v]]=[orden[v],orden[vacio]];prev=vacio;vacio=v}
  if(orden.every((x,i)=>x===i))return mjPuzzle(z,fin);
  z.innerHTML=`<p class="pz-t">Ordena la foto</p><div class="pz-tab" id="pzTab"></div><div class="pz-mini" style="background-image:url('${img.replace(/'/g,"%27")}')"></div><p class="pz-movs" id="pzMovs">0 movimientos</p>`;
  const tab=$('#pzTab');mjVidas(0,'');$('#mjPts').textContent='🧩';
  const pinta=()=>{tab.innerHTML=orden.map((pz,pos)=>pz===N*N-1&&vivo?`<div class="pz vacio" style="--x:${pos%N};--y:${Math.floor(pos/N)}"></div>`
    :`<button type="button" class="pz" data-pos="${pos}" style="--x:${pos%N};--y:${Math.floor(pos/N)}"><i style="background-image:url('${img.replace(/'/g,"%27")}');--cx:${pz%N};--cy:${Math.floor(pz/N)}"></i></button>`).join('')};
  pinta();
  tab.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-pos]');if(!b||!vivo)return;const pos=+b.dataset.pos;if(!vecinos(pos).includes(vacio))return;
    [orden[vacio],orden[pos]]=[orden[pos],orden[vacio]];vacio=pos;movs++;$('#pzMovs').textContent=movs+' movimiento'+(movs===1?'':'s');pinta();
    if(orden.every((x,i)=>x===i)){vivo=false;clearInterval(reloj);pinta();tab.classList.add('listo');setTimeout(()=>fin(Math.max(1,seg),'🧩 ¡Lo armaste!'),900)}});
  const reloj=setInterval(()=>{seg++;$('#mjReloj').textContent='⏱ '+mjReloj(seg)},1000);$('#mjReloj').textContent='⏱ 00:00';
  MJ.stop=()=>{vivo=false;clearInterval(reloj)};
}

/* ---------- ¿Qué preferirías? (inspirado en SUSH): uno elige un dilema y su respuesta, el otro adivina qué eligió ----------
   PREFIERES: [categoría, A, B]. SOLO AGREGAR AL FINAL (el servidor guarda el índice; PREF_N en api/regalo.js = largo). */
const PREF_CATS={div:['😂','Divertido'],prof:['🤔','Profundo'],raro:['👽','Extraño'],pic:['🌶️','Picante']};
const PREFIERES=[
 ['div','Vivir según Hakuna Matata','Vivir según YOLO'],['div','Que tu celular quede siempre con 1 % de batería','Que siempre tenga la pantalla trizada'],
 ['div','Hablar solo en rima por un día','Cantar todo lo que dices por un día'],['div','Que tu suegra lea tu historial de búsqueda','Que tu jefe lea tus chats'],
 ['div','Estornudar cada vez que alguien dice tu nombre','Hipo cada vez que te ríes'],['div','Comer completo sin mayo para siempre','Papas fritas sin sal para siempre'],
 ['div','Que todos escuchen tus pensamientos por 1 hora','Que todos vean tu galería de fotos'],['div','Bailar cueca cada vez que suena música','Aplaudir cada vez que aterriza un avión'],
 ['div','Tener una risa de foca','Tener un estornudo de trompeta'],['div','Llegar siempre 20 minutos tarde','Llegar siempre 1 hora antes'],
 ['div','Que te dejen en visto para siempre','Que te respondan solo con audios de 5 minutos'],['div','Ser el que elige la película siempre','Ser el que elige la comida siempre'],
 ['div','Andar siempre con la etiqueta de la ropa afuera','Andar siempre con un poroto en el diente'],['div','Que tu ringtone sea el reguetón más cringe','Que tu foto de perfil la elija tu mamá'],
 ['div','Vivir sin WiFi un mes','Vivir sin café un mes'],['div','Tener que gritar todo lo que dices','Tener que susurrar todo lo que dices'],
 ['div','Ser famoso por un meme tuyo','No ser famoso nunca'],['div','Que tu mascota hable pero solo para pelarte','Que tu mascota no te pesque nunca'],
 ['div','Tener que dormir con calcetines para siempre','No poder usar calcetines nunca más'],['div','Que cada foto tuya salga con los ojos cerrados','Que cada foto tuya salga movida'],
 ['prof','Saber cuándo te vas a morir','Saber cómo te vas a morir'],['prof','Volver al pasado','Ver el futuro'],
 ['prof','Ser muy rico pero sin tiempo','Tener todo el tiempo pero justo de plata'],['prof','Olvidar todos tus recuerdos','No poder hacer recuerdos nuevos'],
 ['prof','Que te quieran mucho unos pocos','Que te quieran un poco muchos'],['prof','Decir siempre la verdad','No volver a escuchar una mentira'],
 ['prof','Vivir 200 años','Vivir 80 años muy feliz'],['prof','Un trabajo que amas mal pagado','Uno que odias muy bien pagado'],
 ['prof','Perdonar todo','Que te perdonen todo'],['prof','Saber lo que piensan los demás de ti','No saberlo nunca'],
 ['prof','Ser recordado para siempre','Ser feliz y que nadie te recuerde'],['prof','Cambiar algo de tu pasado','Asegurar algo de tu futuro'],
 ['prof','Vivir en la playa','Vivir en la montaña'],['prof','Una vida tranquila','Una vida llena de aventuras'],
 ['prof','Tener un gran amor','Tener muchos grandes amigos'],['prof','Que te digan lo que piensan aunque duela','Que te cuiden con mentiras piadosas'],
 ['raro','Tener dedos de salchicha','Tener pelo de fideos'],['raro','Poder hablar con las palomas','Poder hablar con los gatos (pero te ignoran)'],
 ['raro','Sudar mayonesa','Llorar ketchup'],['raro','Tener la cara de un pudú','Tener la voz de un pato'],
 ['raro','Que tu sombra tenga vida propia','Que tu reflejo se mueva con retraso'],['raro','Teletransportarte pero solo a baños públicos','Volar pero a 3 km/h'],
 ['raro','Tener un dragón del tamaño de un hámster','Un hámster del tamaño de un dragón'],['raro','Que la lluvia sea de jugo','Que la nieve sea de algodón de azúcar'],
 ['raro','Que todo sepa a pebre','Que todo huela a sopaipilla'],['raro','Vivir dentro de un videojuego','Vivir dentro de una teleserie'],
 ['raro','Tener cola de perro que delata tus emociones','Orejas que se ponen rojas cuando mientes'],['raro','Poder pausar la vida','Poder rebobinar 10 segundos'],
 ['raro','Que tus estornudos suenen a bocina','Que tus pasos suenen a chancletas'],['raro','Ser invisible solo cuando nadie te mira','Leer mentes solo de gente dormida'],
 ['pic','Un beso de buenos días','Un beso de buenas noches'],['pic','Una cita sorpresa','Planear juntos la cita'],
 ['pic','Una noche de baile','Una noche de películas abrazados'],['pic','Que te escriban una carta de amor','Que te dediquen una canción'],
 ['pic','Un fin de semana sin celular juntos','Un viaje sorpresa de un día'],['pic','Darle un masaje','Que te den un masaje'],
 ['pic','Cucharita grande','Cucharita chica'],['pic','Celos chiquititos de vez en cuando','Cero celos, nunca'],
 ['pic','Revivir nuestra primera cita','Saltar a nuestra cita de dentro de 10 años'],['pic','Que me digas "te amo" en público','Que me lo digas solo en secreto']];
let PF={lista:null,cat:'todos',k:null,hist:[],err:''};
const pfCats=()=>Object.keys(PREF_CATS).filter(c=>c!=='pic'||P().tipo==='amor');
async function pfCargar(){const slug=slugActual();try{const j=await api({accion:'prefieres',r:slug,s:sesVer(slug),op:'leer'});PF.lista=j.lista}catch(e){PF.err=e.message;PF.lista=PF.lista||[]}}
function pfDado(){const ok=PREFIERES.map((x,i)=>i).filter(i=>pfCats().includes(PREFIERES[i][0])&&(PF.cat==='todos'||PREFIERES[i][0]===PF.cat));
  const yo=pjYo(),usadas=new Set((PF.lista||[]).filter(x=>x.de===yo).map(x=>x.k));
  const nuevas=ok.filter(i=>!usadas.has(i)&&i!==PF.k),pool=nuevas.length?nuevas:ok.filter(i=>i!==PF.k);
  if(PF.k!=null)PF.hist.push(PF.k);PF.k=pool[Math.floor(Math.random()*pool.length)]}
async function renderPrefieres(){
  if(!pjYo()){pjQuien();return}
  if(!PF.lista){pjMarco('<p class="pj-sub">Cargando…</p>');await pfCargar();if(VISTA!=='prefieres')return}
  if(PF.k==null||!pfCats().includes(PREFIERES[PF.k][0]))pfDado();
  const yo=pjYo(),otro=pjOtro(yo),L=PF.lista,q=PREFIERES[PF.k],c=PREF_CATS[q[0]];
  const pend=L.filter(x=>x.de===otro&&x.adivina==null),mias=L.filter(x=>x.de===yo).slice().reverse(),suyas=L.filter(x=>x.de===otro&&x.adivina!=null).slice().reverse();
  const ac=q=>{const r=L.filter(x=>x.de!==q&&x.adivina!=null);return r.filter(x=>x.adivina===x.elige).length+'/'+r.length};
  const AB=(x,v)=>(v===0?'A · ':'B · ')+PREFIERES[x.k][v+1];
  pjMarco(`<h1 class="pj-h">¿Qué preferirías?</h1><p class="pj-sub">Elige tu respuesta y mándasela a ${esc(pjNom(otro))}: tendrá que adivinar qué elegiste.</p>
    <div class="pf-chips">${['todos',...pfCats()].map(k=>`<button type="button" data-pf="${k}" class="${PF.cat===k?'on':''}">${k==='todos'?'TODOS':PREF_CATS[k][0]+' '+PREF_CATS[k][1].toUpperCase()}</button>`).join('')}</div>
    ${pend.length?`<h2 class="pf-h2">🎯 Te toca adivinar (${pend.length})</h2>${pend.map(x=>`<div class="pf-carta pf-adiv"><p class="pf-tag">#${PREF_CATS[PREFIERES[x.k][0]][0]} ¿QUÉ CREES QUE ELIGIÓ ${esc(pjNom(otro).toUpperCase())}?</p>
      <div class="pf-ops"><button type="button" data-adv="${x.id}" data-v="0">A · ${esc(PREFIERES[x.k][1])}</button><button type="button" data-adv="${x.id}" data-v="1">B · ${esc(PREFIERES[x.k][2])}</button></div></div>`).join('')}`:''}
    <div class="pf-carta" id="pfCarta" data-c="${q[0]}"><p class="pf-tag">#${c[0]}<br>¿QUÉ PREFERIRÍAS?</p><p class="pf-q">A • ${esc(q[1])}<br>B • ${esc(q[2])}</p></div>
    <div class="pf-ctrl"><button type="button" class="pf-atras" id="pfAtras" aria-label="Anterior" ${PF.hist.length?'':'disabled'}>↺</button><button type="button" class="pf-dado" id="pfDado" aria-label="Otra pregunta">🎲</button></div>
    <p class="pf-sub2">Yo elijo…</p><div class="pf-ops pf-mia"><button type="button" data-yo="0">A</button><button type="button" data-yo="1">B</button></div>
    <p class="pj-nivel" style="margin-top:18px">🎯 Aciertos · ${esc(pjNom(yo))} ${ac(yo)} · ${esc(pjNom(otro))} ${ac(otro)}</p>
    ${mias.length||suyas.length?`<h2 class="pf-h2">Historial</h2><div class="pf-hist">${[...mias.map(x=>({x,m:1})),...suyas.map(x=>({x,m:0}))].sort((a,b)=>(b.x.atR||b.x.at)-(a.x.atR||a.x.at)).slice(0,30).map(({x,m})=>`<div class="pj-fila${x.adivina!=null&&x.adivina===x.elige?' si':''}">
      <p>${esc(PREFIERES[x.k][1])} <i>o</i> ${esc(PREFIERES[x.k][2])}</p><div>
      <span><i>${pjIni(x.de)}</i>eligió ${esc(AB(x,x.elige))}</span>
      ${x.adivina==null?`<span>⏱ ${m?'Esperando que '+esc(pjNom(otro))+' adivine':''}</span>`:`<span><i>${pjIni(pjOtro(x.de))}</i>adivinó ${x.adivina===0?'A':'B'}</span><em>${x.adivina===x.elige?'✔':'✖'}</em>`}</div></div>`).join('')}</div>`:''}`);
  $('#regalo .pj').dataset.modo='pref';
  const R=$('#regalo');
  R.querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>{PF.cat=b.dataset.pf;PF.k=null;PF.hist=[];renderPrefieres()});
  $('#pfDado').onclick=()=>{const d=$('#pfDado');d.classList.remove('gira');void d.offsetWidth;d.classList.add('gira');$('#pfCarta').classList.add('sale');setTimeout(()=>{pfDado();renderPrefieres()},280)};
  $('#pfAtras').onclick=()=>{if(PF.hist.length){PF.k=PF.hist.pop();renderPrefieres()}};
  R.querySelectorAll('[data-yo]').forEach(b=>b.onclick=()=>pfEnviar(+b.dataset.yo,b));
  R.querySelectorAll('[data-adv]').forEach(b=>b.onclick=()=>pfAdivinar(b.dataset.adv,+b.dataset.v,b));
}
async function pfEnviar(e,b){
  const slug=slugActual();b.disabled=true;
  try{const j=await api({accion:'prefieres',r:slug,s:sesVer(slug),op:'enviar',quien:pjYo(),k:PF.k,elige:e,ep:window.APP?APP.ep():''});PF.lista=j.lista;
    const otro=pjOtro(pjYo()),tel=otro==='de'?S.telDe:S.telPara,q=PREFIERES[PF.k];
    pjMarco(`<div class="pj-fin"><p class="pj-big">📨</p><h1 class="pj-h">¡Enviado!</h1><p class="pj-sub">Elegiste <b>${e?'B':'A'} · ${esc(q[e+1])}</b>. Ahora ${esc(pjNom(otro))} tiene que adivinar qué elegiste.</p>
      ${tel?`<a class="btn wa" target="_blank" rel="noopener" href="${wa(tel,'¿Qué preferiría yo? A: '+q[1]+' o B: '+q[2]+'. ¡Adivina! '+location.origin+'/amor/cuarto/?r='+slug+'#juego=prefieres')}">Avisarle por WhatsApp</a>`:''}
      <button class="btn pri" id="pfOtra" type="button">Otra pregunta</button></div>`);
    $('#regalo .pj').dataset.modo='pref';$('#pfOtra').onclick=()=>{pfDado();renderPrefieres()}}
  catch(err){b.disabled=false;alert(err.message)}
}
async function pfAdivinar(id,v,b){
  const slug=slugActual(),carta=b.closest('.pf-adiv');carta.querySelectorAll('button').forEach(x=>x.disabled=true);
  try{const j=await api({accion:'prefieres',r:slug,s:sesVer(slug),op:'adivinar',quien:pjYo(),id,adivina:v,ep:window.APP?APP.ep():''});PF.lista=j.lista;
    const x=PF.lista.find(y=>y.id===id),ok=x&&x.adivina===x.elige;
    carta.classList.add(ok?'pf-bien':'pf-mal');
    carta.querySelector('.pf-ops').insertAdjacentHTML('afterend',`<p class="pf-rev">${ok?'✔ ¡Adivinaste!':'✖ No era'} · ${esc(pjNom(x.de))} eligió <b>${x.elige?'B':'A'} · ${esc(PREFIERES[x.k][x.elige+1])}</b></p>`);
    if(ok)rain(25);setTimeout(renderPrefieres,2200)}
  catch(err){carta.querySelectorAll('button').forEach(x=>x.disabled=false);alert(err.message)}
}
export function abrirJuego(raiz, ctx, juego) {
  CTX = ctx; S = { de: ctx.de, para: ctx.para, telDe: ctx.telDe, telPara: ctx.telPara, tipo: ctx.tipo, fotos: ctx.fotos || [] }; SOY = ctx.soy || null;
  raiz.id = 'regalo';
  PJ = { resp: null, modo: 'adivina', err: '' }; MJ = { rec: null, stop: null }; PF = { lista: null, cat: 'todos', k: null, hist: [], err: '' };
  if (['topo', 'miso', 'puzzle'].includes(juego)) { VISTA = 'minijuegos'; PEND = juego; } else { VISTA = juego === 'prefieres' ? 'prefieres' : juego === 'preguntas' ? 'preguntas' : 'minijuegos'; PEND = ''; }
  pintar();
}
export function cerrarJuego() {
  VISTA = ''; PEND = ''; if (MJ.stop) MJ.stop(); MJ.stop = null;
  const ov = document.getElementById('mj'); if (ov) ov.remove(); document.body.style.overflow = '';
}
export { PREGUNTAS, PREFIERES, PREF_CATS, MJ_JUEGOS };

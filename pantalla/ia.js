/* Economía Espejo · Cómo se ve la IA: la espera, lo que decidió cada uno, las cajas para escribir y la conexión. Qué se pregunta y qué se hace con la respuesta está en agentes/. */
'use strict';

// ───────── lo que la pantalla le enchufa a la IA (agentes/enchufe.js) ─────────
enchufaIA({
  redibuja: () => dibujaFicha(),
  avisa: texto => aviso(texto),
  frenaElTiempo() {
    if (!interfaz.play) return () => {};
    ponEnMarcha(false);
    return () => ponEnMarcha(true);
  },
  haceElCambio: (texto, donde, clave, hace) => cambio(texto, donde, clave, hace),
  juntaRespuestas: (rotulo, quienes) => responden(rotulo, quienes),
  anotaElDia: () => graba(A),
  deAUna: () => interfaz.cada === 1,
  acciones: id => actosPosibles(id),
  nombreEnElMapa,
  estaEnElMapa: id => !!Pueblo.puerta(id),
  leySancionada() {
    interfaz.tb.leyes = 'Decisiones';
  },
  entendioLugar(entendido) {
    interfaz.nac = null; // un pueblo escrito de nuevo empieza hoy, aunque antes se haya abierto un archivo
    recetaQueNoSeAbrio = '';
    interfaz.lee = entendido;
    ponLugar(entendido.L, entendido.pp);
  },
  entendioPrueba(entendido, armado) {
    interfaz.x.lee = entendido;
    if (entendido && entendido.k && entendido.k !== 'ley') Object.assign(interfaz.x, armado, { k: entendido.k });
  },
  hizoLoPedido(id, hechas) {
    // si lo elegido dejó de estar, la ficha se cierra y se cuenta qué pasó
    if (/^p\d/.test(id) && !persona(id)) interfaz.sel = null;
    else if (/^vaca/.test(id)) {
      interfaz.sel = 'lote' + loteDe(id);
      if (hechas.length) aviso(hechas[0]);
    }
    if (!interfaz.sel && hechas.length) aviso(hechas[0]);
  }
});
const pensando = () =>
  estadoIA.est
    ? `<p class="piensa" role="status">${estadoIA.est}</p><div class="act"><button data-iax="para">Frenar</button></div>`
    : estadoIA.err
      ? `<p class="mal" role="alert">${estadoIA.err}</p>`
      : '';
function renglonDeDicho(dicho) {
  const [destino, nombre] = quienDic(dicho),
    esPersona = dicho.w !== undefined,
    efectos = [
      ...(dicho.z || []),
      ...(esPersona ? [cumpleTxt(dicho.c), ...dicho.h.map(h => 'Quiere ' + iniciaEnMinuscula(cuentaH(h)))] : dicho.h.map(cuentaH)),
      ...pendTxt(dicho)
    ].filter(Boolean);
  const dijo = dicho.x ? `<br>${escapaHtml(dicho.x)}` : '',
    hizo = efectos.length ? `<br><small class="mut">${escapaHtml(efectos.join('. '))}.</small>` : '',
    noSabe = dicho.n ? `<br><small class="mut">El juego todavía no sabe hacer esto: ${escapaHtml(dicho.n.join('; '))}.</small>` : '';
  return `<li><span><button class="lk" data-ir="${destino}">${nombre}</button>${dijo}${hizo}${noSabe}</span><small class="mut">${fechaCorta(dicho.d)}</small></li>`;
}
const htmlDic = lista => `<ul class="rows dic">${lista.map(renglonDeDicho).join('')}</ul>`;
function htmlEscribirLey() {
  // la caja para escribir una ley, y la espera mientras se lee
  const caja = estadoIA.est
    ? ''
    : `<form class="form libre" data-ia="ley"><label for="ialey">Escribí la ley con tus palabras</label><textarea id="ialey" rows="6" maxlength="1200" placeholder="Por ejemplo: quien tenga más de 100 millones guardados paga 2% por año, y con eso se reparte una suma igual por cada chico."></textarea><button class="pri">Leer la ley</button></form>`;
  const espera = pensando();
  const aviso = estadoIA.est
    ? ''
    : '<p class="mut">La IA la lee y te muestra qué puede hacer cumplir el motor. Si la sancionás, cada persona, empresa y banco contesta lo que quiere, y después se pasa al juego lo que se pueda. Son varias consultas. ' +
      conQue() +
      '</p>' +
      htmlCada();
  return `${caja}${espera}${aviso}`;
}
function htmlPuntosDeLey(titulo, lista) {
  return lista.length ? `<p class="mut">${titulo}</p><ul class="puntos">${lista.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>` : '';
}
function htmlReglasDeLey(ley) {
  if (!ley.reg.length) return '<p>Nada de esto se puede hacer cumplir con el motor de hoy.</p>';
  const reglas = ley.reg
    .map(regla => `<li>${leeRegla(regla)}${aNadie(regla) ? ' <span class="mut">Hoy no alcanza a nadie.</span>' : ''}</li>`)
    .join('');
  const control = ley.ctl
    ? `<li>A quien no cumple lo descubren con ${cifra(ley.ctl)}% de probabilidad por mes, y paga ${montoEnPesos(ley.mul)}.</li>`
    : '';
  const vence = ley.meses ? `<li>Vence a los ${cifra(ley.meses)} meses.</li>` : '';
  return `<p class="mut">Esto es lo que el motor va a hacer cumplir:</p><ul class="puntos">${reglas}${control}${vence}</ul>`;
}
function htmlOtrosModos(ley) {
  return Object.entries(MODOS)
    .filter(([k]) => k !== ley.modo)
    .map(([k, x]) => `<button data-iax="modo" data-n="${k}">${x[0]}</button>`)
    .join('');
}
function htmlLeyLeida(ley) {
  const sentido = { incentiva: 'Incentiva', desalienta: 'Desalienta', obliga: 'Obliga', prohibe: 'Prohíbe' };
  const modo = ley.modo ? `<p class="mut">Así escrita, la ley ${iniciaEnMinuscula(sentido[ley.modo])}.</p>` : '',
    reglas = htmlReglasDeLey(ley),
    supuesto = htmlPuntosDeLey('Esto no estaba dicho y se supuso:', ley.sup),
    afuera = htmlPuntosDeLey('Esto queda afuera:', ley.no),
    sancionar = ley.reg.length ? '<button class="pri" data-iax="sanciona">Sancionar</button>' : '';
  return `<h4>${escapaHtml(ley.tit)}</h4>${modo}${reglas}${supuesto}${afuera}<div class="act">${sancionar}<button data-iax="edita">Cambiar el texto</button></div><p class="mut">Probar lo mismo de otra manera:</p><div class="acts">${htmlOtrosModos(ley)}</div>${pensando()}`;
}
const htmlEscribe = () => {
  const ley = estadoIA.ley;
  if (estadoIA.est || !ley) return htmlEscribirLey();
  return htmlLeyLeida(ley);
};
const aNadie = regla =>
  regla.v !== 'palanca' && ![...Motor.hogaresHabitados(A), ...LUGARES()].some(id => Motor.alcanza(A, { reg: [regla] }, id));
const cuantos = ley => {
  const partes = Object.values(ley.cp || {}),
    siempre = partes.filter(x => x >= 95).length,
    z = partes.filter(x => x <= 5).length;
  return partes.length
    ? `De ${partes.length} personas, ${siempre} ${siempre === 1 ? 'cumple' : 'cumplen'}, ${partes.length - siempre - z} a veces y ${z} no. `
    : '';
};
const htmlNor = ley => {
  const vence = ley.fin ? `, vence el ${fechaCorta(ley.fin)}` : '',
    movido = ley.mov > 0.5 ? `Ya movió ${montoEnPesos(ley.mov)}. ` : '',
    cumplen = cuantos(ley),
    multas = ley.mu ? `Multas: ${montoEnPesos(ley.mu)}. ` : '';
  const resumen = `<small class="mut">Desde el ${fechaCorta(ley.d)}${vence}. ${movido}${cumplen}${multas}${efectoDe({})}</small>`;
  const reglas = ley.reg.map(r => `<li>${leeRegla(r)}</li>`).join('');
  return `<li><span><b>${escapaHtml(ley.tit)}</b><br>${resumen}<details data-o="nor${ley.id}"><summary>Qué dispone</summary><ul class="puntos">${reglas}</ul></details></span><button data-iax="anula" data-n="${ley.id}">Derogar</button></li>`;
};
const htmlDecis = () => {
  // primero quienes hacen algo distinto; el resto se ve en la ficha de cada uno
  const dichos = (A.dic || []).filter(d => d.d >= A.day - 60),
    algo = dicho => dicho.h.length || (dicho.z && dicho.z.length),
    deGente = dichos
      .filter(d => d.w !== undefined)
      .sort((uno, otro) => (uno.c === undefined ? 100 : uno.c) - (otro.c === undefined ? 100 : otro.c) || otro.h.length - uno.h.length),
    deFirmas = dichos.filter(d => d.w === undefined && !(A.a[d.id] && A.a[d.id].k === 'hogar')).sort((a, b) => !!algo(b) - !!algo(a)),
    deCasas = dichos.filter(d => d.w === undefined && !deFirmas.includes(d)),
    armaGrupo = (clave, titulo, lista, tope) =>
      lista.length
        ? desplegable(
            clave,
            `${titulo}: ${lista.length}`,
            htmlDic(lista.slice(0, tope)) +
              (lista.length > tope ? `<p class="mut">Y ${lista.length - tope} más. Lo que decidió cada uno está en su ficha.</p>` : '')
          )
        : '';
  const espera = pensando();
  const revisar = estadoIA.est ? '' : '<div class="act"><button data-iax="revisen">Que cada uno revise lo que hace</button></div>';
  const grupos = dichos.length
    ? armaGrupo('dicp', 'Personas', deGente, 40) +
      armaGrupo('dicf', 'Empresas, bancos y Estado', deFirmas, 40) +
      armaGrupo('dicc', 'Casas donde cambió algo', deCasas, 50)
    : '<p class="mut">Todavía nadie decidió nada por su cuenta. Sancioná una ley o pedile algo a alguien desde su ficha.</p>';
  return `${espera}${revisar}${grupos}`;
};
const EJEMPLO_DE_ORDEN = {
  persona: 'Buscá la manera de ahorrar para un auto',
  hogar: 'Gasten menos y ahorren en dólares',
  empresa: 'Subile el sueldo a quien más lo necesite',
  banco: 'Prestá con más cuidado',
  gob: 'Equilibrá las cuentas sin subir impuestos',
  bc: 'Cuidá las reservas',
  iglesia: 'Compartan más entre todos'
};
function htmlQuienContesta(id, clase) {
  const j = clase === 'persona' || clase === 'hogar' ? null : aCargo(id),
    dirigida = clase === 'persona' && dirigeA(persona(id));
  if (clase === 'persona') {
    const tambien = dirigida ? ` También decide sobre la gente de ${nom(dirigida)}.` : '';
    return `Contesta ${nombreCompleto(persona(id))}, con su carácter y lo que sabe.${tambien}`;
  }
  if (clase === 'hogar') return 'Contesta la familia.';
  return j ? `Contesta ${nombreCompleto(j)}, que ${id === 'gob' ? 'gobierna' : `dirige ${nom(id)}`}.` : '';
}
function htmlRespuestaDeOrden(respuesta) {
  if (!respuesta || estadoIA.est) return '';
  const hizo = respuesta.hizo.length
    ? `<ul class="puntos">${respuesta.hizo.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>`
    : '<p class="mut">No cambió nada.</p>';
  const fallo = respuesta.falla.length ? `<p class="mut">No pudo: ${escapaHtml(respuesta.falla.join(' '))}</p>` : '';
  return `<div class="resp"><p>«${escapaHtml(respuesta.dice)}»</p>${hizo}${fallo}</div>`;
}
const htmlOrden = desde => {
  const id = oyente(desde);
  if (!id) return '';
  const respuesta = estadoIA.res[id],
    clase = tipo(id);
  const contesta = htmlQuienContesta(id, clase);
  return `<p class="mut">${contesta} Puede decir que no.</p><form class="form libre" data-ia="orden" data-a="${id}"><label for="iaord">Pedile algo o preguntale, con tus palabras</label><textarea id="iaord" rows="2" maxlength="500" placeholder="${EJEMPLO_DE_ORDEN[tipo(id)]}"></textarea><button ${estadoIA.est ? 'disabled' : ''}>Pedírselo</button></form>${pensando()}${htmlRespuestaDeOrden(respuesta)}`;
};
function htmlRecuerdos(recuerdos) {
  if (!recuerdos.length) return '';
  const renglones = recuerdos
    .map(x => {
      const dijo = x.f ? escapaHtml(x.x) : `«${escapaHtml(x.x)}»`;
      const porLaLey = x.l ? `<br><small class="mut">Por la ley ${escapaHtml(iniciaEnMinuscula(x.l))}</small>` : '';
      return `<li><span>${dijo}${porLaLey}</span><small class="mut">${fechaCorta(x.d)}</small></li>`;
    })
    .join('');
  return desplegable('mem', 'Lo que recuerda', `<ul class="rows">${renglones}</ul>`);
}
function htmlLoEscuchado(escuchado) {
  if (!escuchado.length) return '';
  const renglones = escuchado
    .map(x => {
      const quien = `<button class="lk" data-ir="p${x[0]}">${nombreCompleto(persona('p' + x[0]))}</button>`;
      return `<li><span>${quien}<br>«${escapaHtml(x[1])}»</span><small class="mut r">${x[2]}</small></li>`;
    })
    .join('');
  return desplegable('oyo', 'Lo que escuchó de su gente', `<ul class="rows">${renglones}</ul>`);
}
function htmlDichoDePersona(id) {
  const vecino = persona(id),
    j = vecino.dj || [],
    ultimo = j.find(x => !x.f);
  if (!Motor.opina(vecino)) return '';
  const animo = Motor.ficha.animo(vecino),
    recaida = Motor.ficha.recae ? Motor.ficha.recae(vecino) : '',
    recuerdos = j.filter(x => x !== ultimo),
    escuchado = (vecino.oy || []).filter(x => persona('p' + x[0]));
  const dijo = ultimo && ultimo.x ? `<p class="dijo">«${escapaHtml(ultimo.x)}» <small class="mut">${fechaCorta(ultimo.d)}</small></p>` : '',
    comoEsta = animo !== 'anda como siempre' || recaida ? `<p>${iniciaEnMayuscula(animo)}${recaida ? ' y ' + recaida : ''}.</p>` : '',
    porque = vecino.pl && vecino.pl.x ? ` <span class="mut">«${escapaHtml(vecino.pl.x)}»</span>` : '',
    quiere = vecino.pl ? `<p>Quiere ${planTxt(vecino.pl)}.${porque}</p>` : '';
  return `${dijo}${comoEsta}${quiere}${criHtml(id)}${htmlRecuerdos(recuerdos)}${htmlLoEscuchado(escuchado)}`;
}
const ultDic = id => {
  // lo último que dijo; en las personas, también cómo es y qué recuerda
  if (tipo(id) === 'persona') return htmlDichoDePersona(id);
  if (!A.a[id]) return '';
  const dicho = (A.dic || []).find(d => d.id === id && d.x);
  return dicho
    ? `<p class="dijo">«${escapaHtml(dicho.x)}» <small class="mut">${dicho.w !== undefined ? quienDic(dicho)[1] + ', ' : ''}${fechaCorta(dicho.d)}</small></p>`
    : '';
};
function tocaIA(datos) {
  const accion = datos.iax;
  if (accion === 'para') {
    if (estadoIA.ctl) estadoIA.ctl.abort();
  } else if (accion === 'sanciona') sancionar();
  else if (accion === 'edita') {
    estadoIA.txt = estadoIA.ley ? estadoIA.ley.txt : estadoIA.txt;
    estadoIA.ley = null;
    dibujaFicha();
    const caja = $('ialey');
    if (caja) caja.focus();
  } else if (accion === 'modo') leeLey(estadoIA.ley.txt, datos.n);
  else if (accion === 'revisen') revisen();
  else if (accion === 'anula') anular(+datos.n);
  else if (accion === 'saca') {
    const ley = (A.queda || []).find(l => l.id === +datos.n);
    if (ley) aviso(cambio('Vuelve a como era: ' + ley.tit, 'plaza', 'dsa' + ley.id, () => Motor.deroga(A, ley.id)));
    dibujaFicha();
  }
}
function mandaIA(formulario) {
  const texto = formulario.querySelector('textarea').value.trim();
  if (texto.length < 4) {
    aviso('Escribí un poco más.');
    return;
  }
  if (formulario.dataset.ia === 'lugar') leeLugar(texto);
  else if (formulario.dataset.ia === 'probar') {
    interfaz.x.txt = texto;
    leerProbar(texto);
  } else if (formulario.dataset.ia === 'ley') {
    estadoIA.txt = texto;
    leeLey(texto);
  } else if (formulario.dataset.ia === 'hacer') pideHacer(formulario.dataset.a, texto);
  else {
    const id = formulario.dataset.a || interfaz.sel;
    estadoIA.ord[id] = texto;
    delete estadoIA.res[id];
    ordenar(id, texto);
  }
}
const llenaIA = () => {
  const cajaLey = $('ialey'),
    cajaOrden = $('iaord'),
    cajaProbar = $('iapro');
  if (cajaProbar && !cajaProbar.value) cajaProbar.value = interfaz.x.txt || '';
  if (cajaLey && !cajaLey.value) cajaLey.value = estadoIA.txt;
  if (cajaOrden && !cajaOrden.value) cajaOrden.value = estadoIA.ord[cajaOrden.form.dataset.a] || '';
  const cajaLugar = $('ialug');
  if (cajaLugar && !cajaLugar.value) cajaLugar.value = (interfaz.lee || {}).txt || '';
  const cajaHacer = $('iahaz');
  if (cajaHacer && !cajaHacer.value) cajaHacer.value = (pedidosEscritos[cajaHacer.form.dataset.a] || {}).txt || '';
}; // lo que venías escribiendo no se pierde al redibujar

function htmlCriterioDeLaCasa(conCriterio, y) {
  // y: toda la casa dijo lo mismo
  if (!conCriterio.length) return '<p class="mut">Todavía es la regla de siempre: nadie de la casa dijo otra cosa.</p>';
  const renglones = y
    ? `<li>${leeGasto(conCriterio[0].cri)}</li>`
    : conCriterio
        .map(
          vecino => `<li><button class="lk" data-ir="p${vecino.id}">${vecino.n}</button>: ${iniciaEnMinuscula(leeGasto(vecino.cri))}</li>`
        )
        .join('');
  return `<ul class="puntos">${renglones}</ul>`;
}
function criHtml(id) {
  // con qué criterio decide hoy, leído del motor
  const cuenta = A.a[id],
    clase = tipo(id);
  if (clase === 'persona') {
    const vecino = persona(id);
    return vecino.cri
      ? desplegable(
          'cri',
          'Cómo maneja la plata',
          `<p>${leeGasto(vecino.cri)}</p><p class="mut">Lo decidió el ${fechaCorta(vecino.cri.d)}. En la casa se hace un promedio entre todos.</p>`
        )
      : '';
  }
  if (clase === 'hogar') {
    const z = Motor.gastoDe(A, cuenta),
      meta = Motor.conMeta(A, cuenta),
      conCriterio = Motor.deLaCasa(A, id).filter(p => p.cri),
      y = conCriterio.length && conCriterio.every(p => JSON.stringify(p.cri) === JSON.stringify(conCriterio[0].cri));
    const resumen = meta
      ? `Apartan ${montoEnPesos(meta.x)} por mes hasta el ${fechaCorta(meta.h)} y gastan el resto.`
      : `Hoy gastan ${montoEnPesos((z[0] * 100) / Motor.PESO)} de cada $100 que entran${z[1] ? `, y además ${cifra(z[1] * 100, 1)}% por mes de lo que tienen guardado` : ''}.`;
    return `<h3>Con qué criterio gastan</h3><p>${resumen}</p>${meta ? '' : htmlCriterioDeLaCasa(conCriterio, y)}`;
  }
  if (!Motor.tomaGente(id) || cuenta.shut) return '';
  const criterio = cuenta.cri,
    j = criterio && persona('p' + criterio.j);
  const dePersona = criterio
    ? `Es el criterio de ${j ? nombreCompleto(j) : 'quien dirige'}, desde el ${fechaCorta(criterio.d)}.`
    : 'Es la regla de siempre: quien dirige no dijo otra cosa.';
  return `<h3>Cuándo toma y despide gente</h3><p>${leePlanta(criterio || Motor.RIGE)}</p><p class="mut">${dePersona} Hoy trabaja al ${cifra((cuenta.util || 0) * 100)}%.</p>`;
}
const htmlCada = () =>
  `<div class="cada"><p class="mut">Cómo contesta cada persona</p><div class="seg" role="group"><button data-cada="0" aria-pressed="${interfaz.cada !== 1}">En grupos</button><button data-cada="1" aria-pressed="${interfaz.cada === 1}">De a una</button></div><p class="mut">${interfaz.cada === 1 ? `Una consulta por persona, con un modelo liviano. Ninguna ve lo que piensa otra: solo sabe lo que vivió y lo que le contaron en el juego.${conexionIA.e ? '' : ' Gasta más de tu cuenta.'}` : `Unas treinta personas por consulta, con familias enteras. A cada una se le pide que conteste solo con lo suyo, pero comparten el mismo texto.${conexionIA.e ? '' : ' Gasta menos.'}`}</p></div>`;

// ───────── las cajas para escribir ─────────
const quienVe = hecho =>
  hecho.ve === 'puerta'
    ? `Lo ve quien pasa por ahí (${NAME(hecho.lu)}). El resto se entera si alguien se lo cuenta.`
    : hecho.ve === 'les'
      ? `Se enteran ${nomQ(hecho.a)}. El resto, si alguien se lo cuenta.`
      : 'Se entera todo el pueblo.';
const cambiaX = () => {
  const regla = REGLA_POR_ID[interfaz.x.id],
    hoy = A.r[regla.id];
  return interfaz.x.lee.sin
    ? `<p><b>${regla.l}</b>: hoy, ${iniciaEnMinuscula(textoDelValor(regla, hoy))}. Falta decir cuánto.</p>`
    : interfaz.x.v === hoy
      ? `<p><b>${regla.l}</b>: hoy ya es así (${iniciaEnMinuscula(textoDelValor(regla, hoy))}).</p>`
      : `<p><b>Esto va a cambiar:</b> ${nomC(actual())}</p><p class="mut">${regla.h}</p>`;
};
const situaX = () => {
  const experimento = Motor.situacionArmada(interfaz.x.e);
  return `<p><b>Esto va a pasar:</b> ${experimento[1]}</p><p>${experimento[2]}</p><p class="mut">Arranca desde las reglas iniciales.</p>`;
};
function htmlLoQuePasaria(hecho) {
  const reglas = hecho.reg.map(r => `<li>${leeRegla(r)}</li>`).join('');
  const alcance = hecho.fondo ? 'Lo sabe todo el pueblo, y queda para siempre.' : quienVe(hecho);
  const dura = hecho.dias && !hecho.fondo ? `<li>Dura ${hecho.dias} ${hecho.dias > 1 ? 'días' : 'día'}.</li>` : '';
  return `<p><b>Esto va a pasar:</b> ${escapaHtml(hecho.txt)}</p><ul class="puntos">${reglas}<li>${alcance}</li>${dura}</ul>`;
}
function htmlSegunLoLeido(leido, hecho) {
  if (leido.k === 'he') return leido.falta.length ? '' : htmlLoQuePasaria(hecho);
  if (leido.k === 'num') return cambiaX();
  if (leido.k === 'sit') return situaX();
  if (leido.k === 'ley')
    return '<p>Eso es una ley nueva. Se lee y se sanciona en «Leyes».</p><div class="act"><button data-p="leyes">Ir a Leyes</button></div>';
  return '';
}
function htmlProbar() {
  // el cuadro para escribir y, abajo, qué se entendió
  const leido = interfaz.x.lee,
    hecho = interfaz.x.he,
    armaLista = (titulo, lista) =>
      lista.length ? `<p class="mut">${titulo}</p><ul class="puntos">${lista.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>` : '';
  let entendido = '';
  if (leido && !estadoIA.est) {
    const segun = htmlSegunLoLeido(leido, hecho),
      ojo = armaLista('Para tener en cuenta:', leido.ojo || []),
      falta = armaLista('Falta decir:', leido.falta),
      imposible = armaLista('Esto el juego todavía no lo sabe hacer:', leido.no);
    entendido = `${segun}${ojo}${falta}${imposible}`;
  }
  const apagado = estadoIA.est ? ' disabled' : '';
  const espera = estadoIA.leo ? pensando() : '',
    conectar = estadoIA.leo && estadoIA.err ? sinIA() : '';
  return `<form class="form libre" data-ia="probar"><label for="iapro">Escribí con tus palabras qué pasa en el pueblo</label><textarea id="iapro" rows="3" maxlength="600" placeholder="${ejemploDeHecho()}"${apagado}></textarea><button class="pri"${apagado}>Leerlo</button></form>${espera}${conectar}${entendido}`;
}
const sinIA = () =>
  !conexionIA.e || conexionIA.e.clave !== 'ok' ? '<div class="act"><button data-p="cx">Conectar una IA</button></div>' : '';
let sug = 0; // qué ejemplo se ve en la caja vacía: cambia solo, y se queda quieto apenas se escribe
function ejemploDeHecho() {
  // el que toca ahora, sin los que hablan de un lugar que este pueblo no tiene
  const conLugar = SUGIERE_CON_LUGAR.filter(([papel]) => !faltaLugar(Motor.PAPEL[papel])).map(([, texto]) => texto),
    ejemplos = [...SUGIERE, ...conLugar];
  return ejemplos[sug % ejemplos.length];
}
const cajaS = () => $('iapro') || $('ialug');
setInterval(() => {
  const caja = cajaS();
  if (!caja || caja.value || document.hidden || Pueblo.still) return;
  caja.classList.add('cam');
  setTimeout(() => {
    sug++;
    const nueva = cajaS();
    if (nueva) {
      nueva.placeholder = nueva.id === 'iapro' ? ejemploDeHecho() : SUGIEREL[sug % SUGIEREL.length];
      nueva.classList.remove('cam');
    }
  }, 400);
}, 5000);
function htmlPuntosDePedido(titulo, lista) {
  return lista && lista.length
    ? `<p class="mut">${titulo}</p><ul class="puntos">${lista.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>`
    : '';
}
function htmlLoEntendidoDelPedido(pedido) {
  if (!pedido || estadoIA.est) return '';
  let porPasar = '';
  if (pedido.hace) {
    const vaAPasar = htmlPuntosDePedido(
        'Esto va a pasar:',
        pedido.hace.map(x => x.que)
      ),
      falta = htmlPuntosDePedido('Falta decir:', pedido.falta),
      imposible = htmlPuntosDePedido('Esto el juego todavía no lo sabe hacer:', pedido.no);
    const hacerlo =
      pedido.hace.length && !pedido.falta.length
        ? `<div class="act"><button data-hz="si" class="${pedido.hace.some(x => x.d) ? 'mal' : 'pri'}">Hacerlo</button></div>`
        : '';
    const probarlo = pedido.no.length ? '<div class="act"><button data-hz="exp">Probarlo como un hecho del pueblo</button></div>' : '';
    porPasar = `${vaAPasar}${falta}${imposible}${hacerlo}${probarlo}`;
  }
  return `${porPasar}${htmlPuntosDePedido('Pasó esto:', pedido.hizo)}${htmlPuntosDePedido('No se pudo:', pedido.mal)}`;
}
function htmlAvisoAntesDeHacer(id, ley) {
  if (estadoIA.est) return '';
  const antes = ley ? 'Antes de sancionarla vas a ver qué se entendió.' : 'Antes de hacerlo vas a ver qué se entendió.';
  const decide = oyente(id) && !ley ? ' Acá pasa lo que escribas; si preferís que lo decidan, usá «Hablarle».' : '';
  return `<p class="mut">${antes}${decide} ${conQue()}</p>`;
}
function htmlHacer(id) {
  const pedido = pedidosEscritos[id],
    clase = tipo(id),
    ley = id === 'cong';
  const entendido = htmlLoEntendidoDelPedido(pedido),
    titulo = ley ? 'Escribí la ley con tus palabras' : 'Escribí con tus palabras qué querés que pase',
    apagado = estadoIA.est ? ' disabled' : '';
  return `<form class="form libre" data-ia="hacer" data-a="${id}"><label for="iahaz">${titulo}</label><textarea id="iahaz" rows="3" maxlength="600"${apagado}></textarea><p class="mut">Podés pedir, por ejemplo, ${PIDE[clase] || 'algo que le pase a este lugar'}.</p><button class="pri"${apagado}>Leerlo</button></form>${pensando()}${entendido}${htmlAvisoAntesDeHacer(id, ley)}`;
}
function tocaHacer(accion) {
  const id = interfaz.sel;
  if (accion === 'si') hazlo(id);
  else if (accion === 'exp') {
    interfaz.x.txt = (pedidosEscritos[id] || {}).txt || '';
    interfaz.x.lee = null;
    panel('exps');
    const caja = $('iapro');
    if (caja) {
      caja.value = interfaz.x.txt;
      caja.focus();
    }
  }
}
function pideHacer(id, texto) {
  if (id === 'cong') {
    estadoIA.txt = texto;
    estadoIA.ley = null;
    panel('leyes');
    leeLey(texto);
  } else {
    pedidosEscritos[id] = { txt: texto };
    leeHacer(id, texto);
  }
}
// ───────── cómo es el lugar ─────────
const RUBRON = {
  campo: 'el campo',
  industria: 'la industria',
  energia: 'la energía',
  construccion: 'la construcción',
  comercio: 'el comercio',
  servicios: 'los servicios',
  estado: 'el Estado'
};
function renglonesDeLoQueFalta(ficha) {
  // qué lugares no hay y qué pasa con cada clase
  const faltan = ficha.sin || [];
  const nombres = papeles =>
    papeles
      .map(papel => iniciaEnMinuscula(Pueblo.LABEL[Motor.PAPEL[papel]] || papel))
      .join(', ')
      .replace(/, ([^,]*)$/, ' ni $1');
  const deClase = esDeLaClase => faltan.filter(papel => papel !== 'inmobiliaria' && esDeLaClase(papel));
  const cosas = deClase(papel => Motor.TRAE.has(papel));
  const delEstado = deClase(papel => ES_DEL_ESTADO.includes(papel));
  const servicios = deClase(papel => !cosas.includes(papel) && !delEstado.includes(papel));
  return [
    cosas.length && `No hay ${nombres(cosas)}: lo que vendía se trae de afuera, en dólares y con flete`,
    servicios.length && `No hay ${nombres(servicios)}: ese servicio no se consigue, y la plata queda en manos de quien iba a gastarla`,
    delEstado.length && `No hay ${nombres(delEstado)}: el Estado no toma a nadie para eso`,
    faltan.includes('inmobiliaria') &&
      'No hay inmobiliaria: nadie alquila. Cada familia es dueña de su casa y las vacías quedan para el Estado'
  ];
}
function htmlDudasDelLugar(leido) {
  // lo que se leyó pero no se ve, no quedó claro o no se puede
  if (!leido) return '';
  const solo = leido.solo ? '<p class="mut">De qué vive el lugar y qué tan parecidos arrancan se notan en la gente que se suma: contá que viven más personas para verlo.</p>' : '';
  const dudas = (leido.duda || []).length
    ? `<p class="mut">No quedó claro:</p><ul class="puntos">${leido.duda.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>`
    : '';
  const imposible = leido.no.length
    ? `<p class="mut">${interfaz.nac ? 'Del archivo, esto quedó afuera o cambió' : 'Esto todavía no se puede'}:</p><ul class="puntos">${leido.no.map(x => `<li>${escapaHtml(x)}</li>`).join('')}</ul>`
    : '';
  return `${solo}${dudas}${imposible}`;
}
function htmlLugar() {
  // todo se cuenta con palabras: cuánta gente, de qué vive y con qué problemas empieza
  const lugar = Motor.lugar(interfaz.lug),
    leido = interfaz.lee,
    mas = Object.keys(lugar.vive).filter(k => lugar.vive[k] > 1),
    men = Object.keys(lugar.vive).filter(k => lugar.vive[k] < 1),
    enumera = claves =>
      claves
        .map(k => RUBRON[k])
        .join(', ')
        .replace(/, ([^,]*)$/, ' y $1');

  const dice = interfaz.lug
    ? [
        ...renglonesDeLoQueFalta(lugar),
        mas.length && `Pesa más ${enumera(mas)}`,
        men.length && `Pesa menos ${enumera(men)}`,
        lugar.casas && 'Las casas están hechas de otra manera que en un pueblo común',
        lugar.parejo < 45 && 'Unos pocos arrancan con mucho más que el resto',
        lugar.parejo > 55 && 'La mayoría arranca con algo parecido',
        ...(lugar.cosas || []).map(r => leeRegla({ v: 'tiene', ...r }).replace(/\.$/, ''))
      ].filter(Boolean)
    : [];
  const apagado = estadoIA.est ? ' disabled' : '';
  const entendido = dice.length ? `<ul class="puntos">${dice.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
  const conectar = estadoIA.err ? sinIA() : '';
  return `<form class="form libre" data-ia="lugar"><label for="ialug">Contá con tus palabras cómo es, o empezá con este</label><textarea id="ialug" rows="3" maxlength="600" placeholder="${SUGIEREL[sug % SUGIEREL.length]}"${apagado}></textarea><button${apagado}>Leerlo</button></form>${pensando()}${conectar}${entendido}${htmlDudasDelLugar(leido)}`;
}
// ───────── la conexión ─────────
function htmlSinServidor() {
  return `<p>El juego anda con sus reglas. Para que cada persona decida con IA hay que abrirlo con su servidor.</p><p>En una terminal, en la carpeta del proyecto:</p><pre>npm install\nnpm start</pre><p><button data-cx="mira">Volver a mirar</button></p>`;
}
function htmlSinClave(conexion) {
  const porque =
    conexion.clave === 'sin_clave'
      ? 'Todavía no hay una IA conectada. El juego anda igual, con sus reglas.'
      : FALLA[conexion.clave] || 'No se pudo comprobar la conexión.';
  return `<p>${porque}</p><p class="mut">Podés usar el proveedor que quieras. Se elige en el archivo <b>.env</b>, en la carpeta del proyecto: copiá <b>.env.ejemplo</b> con ese nombre. La clave no sale de tu computadora y no se sube al repositorio.</p>
<h3>Un proveedor por internet</h3><p>Completá <b>IA_URL</b>, <b>IA_CLAVE</b>, <b>IA_MODELO</b> e <b>IA_PRECIO</b>. Los pasos de cada proveedor están en <b>docs/CONECTAR.md</b>.</p>
<h3>Un modelo en tu computadora</h3><p>Alcanza con <b>IA_URL</b> e <b>IA_MODELO</b>. No gasta nada, pero tarda más y conviene un modelo capaz.</p><p><button class="pri" data-cx="mira">Ya está: probar</button></p>`;
}
function htmlGastoDeIA(conexion, gratis) {
  const cuantas = `${cifra(conexion.n)} ${conexion.n === 1 ? 'consulta' : 'consultas'}`,
    desde = () => conexion.desde.split('-').reverse().join('/');
  if (gratis) return `<p>${cuantas} desde el ${desde()}. No se paga: contesta tu computadora.</p>`;
  const promedio = conexion.n
    ? `<p class="mut">En promedio, ${uss(conexion.usd / conexion.n)} por consulta. La cuenta exacta la lleva tu proveedor.</p>`
    : '';
  return `<h3>Lo que va gastado</h3><p><b>${uss(conexion.usd)}</b> en ${cuantas}, desde el ${desde()}.</p>${promedio}
<form class="form" data-cx-tope><label for="cxt">Tope, en dólares</label><input id="cxt" type="number" min="0" max="1000" step="1" value="${conexion.tope}"><button>Guardar</button></form><p class="mut">Al llegar al tope no se empiezan consultas nuevas. Las que ya salieron terminan, así que puede pasarse por poco.</p>`;
}
function htmlElegirModelo(conexion, gratis) {
  const modelo = conexion.modelos.find(x => x.k === conexion.modelo),
    dicePrecio = x => `US$ ${precioCX(x.p[0])} por millón de tokens que lee y US$ ${precioCX(x.p[1])} por millón que escribe`,
    nombraModelo = x =>
      conexion.modelos.length < 2
        ? 'El que elegiste'
        : x === conexion.modelos[0]
          ? 'El más capaz'
          : x === conexion.modelos.at(-1)
            ? 'El más liviano'
            : 'El intermedio';
  const botones = conexion.modelos
    .map(x => `<button data-cx="modelo:${x.k}" aria-pressed="${x.k === conexion.modelo}">${nombraModelo(x)}</button>`)
    .join('');
  const elegir = conexion.modelos.length > 1 ? `<div class="seg" role="group" aria-label="Modelo">${botones}</div>` : '';
  return `<h3>Modelo para los grupos</h3>${elegir}<p class="mut">${nombraModelo(modelo)}${gratis ? '' : ': ' + dicePrecio(modelo)}. Con «De a una» se usa el más liviano.</p>`;
}
const htmlCX = () => {
  const conexion = conexionIA.e;
  if (!conexion) return htmlSinServidor();
  if (conexion.clave !== 'ok') return htmlSinClave(conexion);
  const gratis = gratisCX();
  return `<p>La IA está conectada. Cada persona puede decidir con IA en un experimento, ante una ley o cuando le hablás.</p>
${htmlGastoDeIA(conexion, gratis)}
${htmlElegirModelo(conexion, gratis)}
<p><button data-cx="cero">Poner la cuenta en cero</button></p>`;
};
async function tocaCX(accion) {
  if (accion === 'mira') await miraCX();
  else if (accion === 'cero') conexionIA.e = await pideCX('ia/ajustes', { cero: 1 });
  else if (accion.startsWith('modelo:')) conexionIA.e = await pideCX('ia/ajustes', { modelo: accion.slice(7) });
  else if (accion.startsWith('tope:')) {
    const tope = parseFloat(accion.slice(5));
    if (!(tope >= 0)) return;
    conexionIA.e = await pideCX('ia/ajustes', { tope: tope });
    aviso('Tope guardado.');
  }
  dibujaFicha(true);
}

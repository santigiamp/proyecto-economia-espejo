/* Economía Espejo · Quién es cada persona y cómo se vive en el pueblo: la ficha, cómo se edita y el panel de cultura.
   Lo que dice sale de motor/ficha.js; acá solo se muestra y se cambia. */
const NIVEL = ['Casi nadie', 'Pocos', 'Como hoy', 'Muchos', 'Casi todos'],
  CULT = motor => motor.LISTA_DE_PALANCAS.filter(l => l.a === 'cul');
const punto = texto => (texto ? mayus(texto) + (/[.!?]$/.test(texto) ? '' : '.') : '');
function htmlQuien(id) {
  // la ficha, en palabras. Sin puntajes
  const vecino = persona(id),
    ficha = Motor.ficha,
    retrato = vecino && ficha.cuenta(A, vecino);
  if (!retrato) return '';
  const armaRenglon = (titulo, x) => (x ? `<dt>${titulo}</dt><dd>${x}</dd>` : ''),
    enumera = lista => enFila(lista),
    enlaza = pariente => `<button class="lk" data-ir="p${pariente.id}">${nombreCompleto(pariente)}</button>`;
  const renglones = [
    armaRenglon('Hoy', punto(retrato.hoy + (retrato.recae ? ' y ' + retrato.recae : ''))),
    armaRenglon('Carácter', punto(enumera(retrato.es))),
    armaRenglon(
      'De dónde viene',
      retrato.pa.length ? `${Motor.mujer(vecino) ? 'Hija' : 'Hijo'} de ${enFila(retrato.pa.map(enlaza))}.` : punto('viene ' + retrato.de)
    ),
    armaRenglon('Gustos', punto(enumera(retrato.gusta))),
    armaRenglon('Qué piensa', [retrato.cree.map(x => `«${x}»`).join(' y '), retrato.dios].filter(Boolean).map(punto).join(' ')),
    armaRenglon(vecino.age < 13 ? 'De grande quisiera' : 'Qué quisiera', punto(retrato.sueno)),
    armaRenglon('El futuro', punto(retrato.mira)),
    armaRenglon('Se contradice', punto(retrato.contra)),
    armaRenglon('Cuando está mal', punto(retrato.mal)),
    armaRenglon('Lo que le escribiste', escapaHtml(retrato.x))
  ].join('');
  return `<dl class="quien">${renglones}</dl>${desplegable('edq', `Cambiar cómo es ${vecino.n}`, editaQuien(vecino, retrato))}`;
}
const banda = puntaje => (puntaje < 32 ? 0 : puntaje > 68 ? 2 : 1);
function editaQuien(vecino, retrato) {
  const ficha = Motor.ficha,
    opciones = ficha.opciones(vecino),
    guardado = vecino.fi,
    armaSelector = (clave, titulo, pares, elegido) =>
      `<div><label for="fq_${clave}">${titulo}</label><select id="fq_${clave}" name="${clave}" data-v="${elegido}">${opcionesHtml(
        pares.map(([a, b]) => [a, mayus(b)]),
        elegido
      )}</select></div>`,
    ninguno = [['', 'Ninguno']];
  const rasgos = Object.keys(ficha.RAS)
    .filter(k => !(vecino.fijo && k === 'norma'))
    .map(clave =>
      armaSelector(
        'r_' + clave,
        ficha.RAS[clave][0],
        [
          [0, ficha.RAS[clave][1]],
          [1, ficha.RAS[clave][2] || 'ni una cosa ni la otra'],
          [2, ficha.RAS[clave][3]]
        ],
        banda(guardado.r[clave])
      )
    )
    .join('');
  const sueno = armaSelector('s', 'Qué quisiera', opciones.s, guardado.s);
  const cuandoEstaMal =
    vecino.fijo || vecino.job === 'igl' || vecino.age < 16 ? '' : armaSelector('d', 'Cuando está mal', opciones.d, guardado.d);
  const gustos = [0, 1, 2]
    .map(i => armaSelector('g' + i, 'Gusto ' + (i + 1), ninguno.concat(opciones.g), guardado.g[i] === undefined ? '' : guardado.g[i]))
    .join('');
  const creencias =
    vecino.age < 12
      ? ''
      : [0, 1]
          .map(i => armaSelector('c' + i, 'Piensa que', ninguno.concat(opciones.c), guardado.c[i] === undefined ? '' : guardado.c[i]))
          .join('');
  const selectores = rasgos + sueno + cuandoEstaMal + gustos + creencias;
  return `<form class="form quienf" data-quien="${vecino.id}"><label for="fq_x">Con tus palabras</label><textarea id="fq_x" name="x" rows="3" maxlength="600" data-v="${escapaHtml(retrato.x)}" placeholder="Por ejemplo: está cansado de su trabajo, no se lo dice a nadie y sueña con volver al campo.">${escapaHtml(retrato.x)}</textarea><p class="mut">Lo lee la IA cuando decide por ${vecino.n}. Sin IA, cuentan solo las opciones de abajo.</p><div class="g2">${selectores}</div><button class="pri">Guardar los cambios</button></form>`;
}
function guardaQuien(formulario) {
  // solo manda lo que se tocó
  const vecino = persona('p' + formulario.dataset.quien);
  if (!vecino) return;
  const campos = [...formulario.elements].filter(e => e.name),
    cambios = { r: {} },
    cambiado = campo => campo.value !== campo.dataset.v,
    camposDe = patron => campos.filter(e => patron.test(e.name));
  let tocados = 0;
  for (const campo of campos)
    if (cambiado(campo)) {
      tocados++;
      if (campo.name.startsWith('r_')) cambios.r[campo.name.slice(2)] = [14, 50, 86][+campo.value];
      else if (campo.name === 's' || campo.name === 'd' || campo.name === 'x') cambios[campo.name] = campo.value;
    }
  if (camposDe(/^g\d$/).some(cambiado))
    cambios.g = camposDe(/^g\d$/)
      .map(e => e.value)
      .filter(v => v !== '');
  if (camposDe(/^c\d$/).some(cambiado))
    cambios.c = camposDe(/^c\d$/)
      .map(e => e.value)
      .filter(v => v !== '');
  if (!tocados) {
    aviso('No cambiaste nada.');
    return;
  }
  cambio(`Cambió cómo es ${nombreCompleto(vecino)}`, 'p' + vecino.id, 'quien' + vecino.id, () => Motor.ficha.edita(A, vecino, cambios));
  aviso(`Listo: ${vecino.n} ya es así.`);
  dibujaFicha();
}
// ───────── la cultura: lo que se comparte, aparte de las leyes ─────────
PANEL.cultura = {
  t: 'Cultura',
  html: () => `<p class="mut">Lo que en este pueblo se da por bueno. No es una ley: nadie lo controla ni lo multa. Cada persona lo toma o lo discute según cómo es.</p><h3>Cuántos viven así</h3>${CULT(
    Motor
  )
    .map(
      ley =>
        `<div class="lev cul"><label for="cu_${ley.id}">${ley.l}</label><select id="cu_${ley.id}" data-l="${ley.id}" data-w="">${opcionesHtml(
          NIVEL.map((n, i) => [i * 25, n]),
          A.r[ley.id]
        )}</select><output hidden></output><p class="mut">${ley.h}</p></div>`
    )
    .join('')}
    <h3>Con tus palabras</h3><form class="form" data-cultura="1"><label for="cux">Otras costumbres, valores o principios de esta sociedad</label><textarea id="cux" rows="4" maxlength="900" placeholder="Por ejemplo: hay más alegría en dar que en recibir. Presumir está mal visto.">${escapaHtml(A.culx || '')}</textarea><p class="mut">Lo lee cada persona cuando decide con IA. Sin IA, cuentan solo las opciones de arriba.</p><button>Guardar</button></form><p class="mut">Cada cambio se compara con la copia del pueblo que sigue como estaba. Para verlo en varias copias, elegilo en «Hacer un experimento», en el grupo «Cultura compartida».</p>`,
  din: {}
};
function guardaCultura(formulario) {
  const texto = formulario.querySelector('textarea').value.trim().slice(0, 900);
  if (texto === (A.culx || '')) {
    aviso('No cambiaste nada.');
    return;
  }
  cambio('Cambió la cultura del pueblo', 'plaza', 'culx', () => {
    if (texto) A.culx = texto;
    else delete A.culx;
    return true;
  });
  aviso('Listo. Lo van a tener en cuenta la próxima vez que decidan con IA.');
  dibujaFicha();
}

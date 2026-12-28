/* Economía Espejo · El punto de partida en pantalla: se cuenta con palabras cómo es y cómo arranca el pueblo, y después se sigue cómo va contra el mismo pueblo si no se tocaba nada. */
'use strict';

// ───── hacer nacer un pueblo ─────
const NACIDOS = new Map(),
  claveN = (condiciones, lugar) =>
    Object.keys(Motor.CONDS)
      .map(k => condiciones[k] || 0)
      .join('') + (Motor.esElLugarDeSiempre(lugar) ? '' : JSON.stringify(Motor.lugar(lugar))),
  claveDelPueblo = (condiciones, lugar, nacimiento) => claveN(condiciones, lugar) + Object.values(nacimiento).join('|'); // dos pueblos con la misma clave son el mismo
let NACE = null, // los que ya se armaron en esta pantalla, y el que se está armando
  porArmar = 0; // el que se va a armar apenas se dibuje la ficha
const seEstaArmando = () => !!(NACE || porArmar);
function dejaDeArmar() {
  // el motor tiene una sola fecha: vuelve a la del pueblo que queda en pantalla
  clearTimeout(porArmar);
  porArmar = 0;
  NACE = null;
  if (A) Motor.ponFecha(A.ep);
}
function cuna(nacimiento, lugar) {
  Motor.ponFecha(nacimiento.epoca);
  const W = Motor.creaPueblo(nacimiento.semilla, true, 'pais', lugar);
  Motor.ponMarcas(W, []);
  Motor.ponSemanas(W, []);
  return W;
}
function vive(W, condiciones, diaFinal) {
  Motor.previa(W, condiciones, diaFinal);
  Motor.pasaUnDia(W);
  Motor.olvidaLosPagos(W);
  if (W.day > diaFinal - 65 && W.day % 7 === 0) muestra(W);
}
function nacido(W, condiciones, partida) {
  Motor.previa(W, condiciones, W.day);
  Motor.doceJustos(W);
  muestra(W);
  Motor.empiezaLaPartida(W, condiciones, partida);
  return W;
}
function nacerYa(condiciones, partida) {
  const nacimiento = nacimientoPedido(),
    diaFinal = nacimiento.dia,
    W = cuna(nacimiento);
  while (W.day < diaFinal) vive(W, condiciones, diaFinal);
  return nacido(W, condiciones, partida);
}
function nacer(condiciones, partida, alTerminar, nacimiento, lugar) {
  // de a tandas cortas, para que la pantalla no se trabe
  const diaFinal = nacimiento.dia,
    W = cuna(nacimiento, lugar),
    tanda = (NACE = { W, d1: diaFinal }),
    avanza = () => {
      if (NACE !== tanda) return;
      const z = performance.now();
      while (W.day < diaFinal && performance.now() - z < 40) vive(W, condiciones, diaFinal);
      if (W.day < diaFinal) {
        refrescaPantalla();
        setTimeout(avanza);
      } else {
        NACE = null;
        alTerminar(nacido(W, condiciones, partida));
      }
    };
  setTimeout(avanza);
}
function ponPueblo(W) {
  Motor.ponFecha(W.ep);
  A = W;
  paralelos = { antes: null, nunca: null };
  separados = { antes: null, nunca: null };
  B = null;
  if (!A.viv.length) graba(A);
  Pueblo.world = A;
  Interior.world = A;
  GRAFICOS.clear();
}
const nombreP = partida => (Motor.PARTIDAS.find(p => p[0] === partida) || [0, 'Armado por vos'])[1],
  cualP = condiciones => (Motor.PARTIDAS.find(p => claveN(p[3]) === claveN(condiciones)) || ['mio'])[0];
function armaP(condiciones) {
  // arma el pueblo con esas condiciones, o trae el que ya estaba armado
  const partida = cualP(condiciones),
    lugar = interfaz.lug,
    nacimiento = nacimientoPedido(),
    clave = claveDelPueblo(condiciones, lugar, nacimiento);
  interfaz.pp = { ...condiciones };
  dejaDeArmar();
  if (A.par && claveDelPueblo(A.par.n, A.lug, nacimientoDe(A)) === clave) {
    dibujaFicha();
    return;
  }
  const listo = W => {
    NACIDOS.set(clave, W);
    if (NACIDOS.size > 4) NACIDOS.delete([...NACIDOS.keys()].find(x => x !== clave));
    ponPueblo(W);
    dibujaFicha();
  };
  if (NACIDOS.has(clave)) listo(NACIDOS.get(clave));
  else {
    porArmar = setTimeout(() => {
      porArmar = 0;
      nacer(condiciones, partida, listo, nacimiento, lugar);
      dibujaFicha();
    }, 30);
    dibujaFicha();
  }
}
function ponLugar(ficha, condiciones) {
  // la ficha se guarda solo si cambia algo del pueblo de siempre
  interfaz.lug = Motor.esElLugarDeSiempre(ficha) ? null : Motor.lugar(ficha);
  armaP(condiciones);
}
function eligeP() {
  if (!seEstaArmando()) {
    interfaz.pp = { ...(A.par ? A.par.n : {}) };
    interfaz.lug = A.lug || null;
  }
  if (A.par) NACIDOS.set(claveDelPueblo(A.par.n, A.lug, nacimientoDe(A)), A);
  interfaz.panel = 'partida';
  interfaz.sel = null;
  Interior.salir();
  dibujaFicha(true);
  $('ficha').focus({ preventScroll: true });
}

// ───── lo que se cuenta de cada condición ─────
const subeP = x =>
  Math.abs(x) < 0.5 ? 'casi no se movieron' : `${x > 0 ? 'subieron' : 'bajaron'} ${cifra(Math.abs(x), Math.abs(x) < 10 ? 1 : 0)}%`;
const HECHO = {
  tra: estado =>
    `${estado.tr} personas trabajan. ${estado.un ? `${estado.un} ${estado.un > 1 ? 'buscan' : 'busca'} trabajo.` : 'Nadie busca trabajo.'}`,
  pre: estado => `En los últimos tres meses ${subeP(estado.sube)}.`,
  dol: estado => `El Banco Central tiene ${enDolares(estado.usd)}. El dólar está a ${cotizacion(estado.tc)}.`,
  est: estado =>
    `${estado.deuda > 1 ? `Debe ${montoEnPesos(estado.deuda)}.` : 'No debe nada.'} El último mes le ${estado.res < 0 ? 'faltaron' : 'sobraron'} ${montoEnPesos(Math.abs(estado.res))}.`,
  cas: estado => `${montoEnPesos(estado.aho)} por casa, en promedio.`,
  mat: estado => `De ${estado.casas} casas, ${estado.hela} tienen heladera, ${estado.compu} computadora y ${estado.auto} auto.`
};
const SIGUE = {
  // cómo se sigue cada condición: [nombre, cuánto, formato, si es una cuenta o un porcentaje]
  tra: [
    ['Buscan trabajo', estado => estado.un, cifraEntera],
    ['Tienen trabajo', estado => estado.tr, cifraEntera],
    ['Viven en el pueblo', estado => estado.pers, cifraEntera]
  ],
  pre: [['Precios, en tres meses', estado => estado.sube, x => conSigno(x, 1) + '%']],
  dol: [
    ['Dólares del Banco Central', estado => estado.usd, enDolares],
    ['Precio del dólar', estado => estado.tc, cotizacion]
  ],
  est: [
    ['Deuda del Estado', estado => estado.deuda, montoEnPesos],
    ['Le sobra o le falta en el mes', estado => estado.res, montoEnPesos]
  ],
  cas: [['Ahorro por casa, sin inflación', estado => estado.aho, montoEnPesos]],
  mat: [
    ['Casas con heladera', estado => estado.hela, cifraEntera],
    ['Casas con computadora', estado => estado.compu, cifraEntera],
    ['Casas con auto', estado => estado.auto, cifraEntera]
  ]
};
const conProblema = () => (A.par ? Object.keys(Motor.CONDS).filter(k => A.par.n[k]) : []);

// ───── si no tocabas nada: el mismo pueblo, desde el mismo día, sin ningún cambio ─────
let SOLO = null,
  soloA = 0;
function siNada() {
  // devuelve la copia si ya está al día; si no, la pone al día de a poco
  const partida = A.par;
  if (!partida || interfaz.ini || interfaz.modo === 'libre' || !A.marks.length) return null;
  const nunca = paralelos.nunca,
    alDia = W => {
      if (W.day === A.day) return W;
      if (W.day < A.day && !soloA && !faltan) {
        soloA = 1;
        ponerse(W, () => {
          soloA = 0;
          refrescaPantalla();
        });
      }
      return null;
    };
  if (nunca && separados.nunca && !separados.nunca.lib && separados.nunca.d === A.marks[0].d && nunca.day <= A.day) return alDia(nunca);
  if (
    SOLO &&
    claveDelPueblo(SOLO.par.n, SOLO.lug, nacimientoDe(SOLO)) === claveDelPueblo(partida.n, A.lug, nacimientoDe(A)) &&
    SOLO.day <= A.day
  )
    return alDia(SOLO);
  if (!NACE && !faltan) {
    nacer(
      partida.n,
      partida.k,
      W => {
        Motor.anotaCadaPago(W, false);
        SOLO = W;
        refrescaPantalla();
      },
      nacimientoDe(A),
      A.lug
    );
  }
  return null;
}
function tablaP(claves) {
  // al empezar, hoy y si no tocabas nada
  const alEmpezar = A.par.e,
    hoy = Motor.situacion(A),
    W = siNada(),
    sinTocar = W && Motor.situacion(W),
    hayTres = interfaz.modo !== 'libre' && A.marks.length;
  return `<table class="xt"><thead><tr><th></th><th>Al empezar</th><th>Hoy</th>${hayTres ? '<th>Sin tus cambios</th>' : ''}</tr></thead><tbody>${claves
    .flatMap(k => SIGUE[k])
    .map(
      ([rotulo, mide, escribe]) =>
        `<tr><td>${rotulo}</td><td>${escribe(mide(alEmpezar))}</td><td><b>${escribe(mide(hoy))}</b></td>${hayTres ? `<td>${sinTocar ? escribe(mide(sinTocar)) : '…'}</td>` : ''}</tr>`
    )
    .join('')}</tbody></table>`;
}
function retoP(chico) {
  // el problema con el que empezó y cómo va
  const problemas = conProblema();
  if (!problemas.length) return '';
  if (chico) {
    const [rotulo, mide, escribe] = SIGUE[problemas[0]][0],
      antes = mide(A.par.e),
      hoy = mide(Motor.situacion(A));
    return `<div class="reto"><b>Empezó así: ${iniciaEnMinuscula(nombreP(A.par.k))}</b><span>${rotulo}: ${escribe(antes)} al empezar, ${escribe(hoy)} hoy.</span><button class="lk" data-p="partida">Ver cómo va</button></div>`;
  }
  return `<h3>El problema del comienzo</h3>${tablaP(problemas)}`;
}

// ───── el panel: antes de empezar se elige; después se mira cómo va ─────
PANEL.partida = {
  t: 'Punto de partida',
  html: () => {
    if (interfaz.ini) {
      const elegidas = interfaz.pp || {};
      return `${htmlLugar()}${htmlReceta()}<h3>Así empieza</h3><p>${cifraEntera(Motor.lugar(interfaz.lug).gente)} personas. Cada una es única: el juego le da familia, casa, trabajo y forma de ser.</p><ul class="conds">${Object.entries(
        Motor.CONDS
      )
        .map(
          ([condicion, [titulo, niveles]]) =>
            `<li><b>${titulo}</b><b>${niveles[elegidas[condicion] || 0]}</b><span class="mut" data-d="h_${condicion}"></span></li>`
        )
        .join(
          ''
        )}</ul>${LEX.length ? htmlGuardados() : ''}${huecoVivo('previa')}<div class="pie"><button class="pri ancho" data-pgo${NACE ? ' disabled' : ''}>${NACE ? 'Armando el pueblo…' : 'Empezar con este pueblo'}</button></div>`;
    }
    if (!A.par) return '<p>Esta partida empezó antes de que se pudiera elegir el punto de partida.</p>';
    const problemas = conProblema(),
      demas = Object.keys(Motor.CONDS).filter(k => !problemas.includes(k));
    return `<p class="xn"><b>${nombreP(A.par.k)}</b></p>${huecoVivo('reto')}${huecoVivo('resto')}${htmlAntes()}${
      A.marks.length
        ? `<h3>Lo que fuiste cambiando</h3><ul class="rows">${A.marks
            .slice(-10)
            .reverse()
            .map(m => `<li><span>${m.t}</span><span class="mut">${fechaCorta(m.d)}</span></li>`)
            .join('')}</ul>`
        : ''
    }<div class="act"><button class="pri" data-modo="exp">Hacer un experimento</button></div>${htmlReceta()}`;
  },
  din: Object.assign(
    {
      previa: () =>
        NACE
          ? `<div class="xb" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((NACE.W.day / NACE.d1) * 100)}"><i style="width:${(NACE.W.day / NACE.d1) * 100}%"></i></div><p class="mut">Pasa el año de antes: ${mesYAno(mesConParte(NACE.W.day))}</p>`
          : Motor.quePaso(interfaz.pp || {}, faltanEn(interfaz.lug)).length
            ? `<h3>Qué pasó antes</h3>${antesP(interfaz.pp, interfaz.lug)}`
            : '',
      reto: () => retoP(),
      resto: () => {
        const problemas = conProblema(),
          demas = Object.keys(Motor.CONDS).filter(k => !problemas.includes(k));
        return `<h3>${problemas.length ? 'El resto del pueblo' : 'Cómo empezó y cómo está'}</h3>${tablaP(demas)}`;
      }
    },
    Object.fromEntries(
      Object.keys(HECHO).map(condicion => ['h_' + condicion, () => (NACE ? '…' : HECHO[condicion](A.par ? A.par.e : Motor.situacion(A)))])
    )
  )
};
const faltanEn = lugar => (lugar && lugar.sin) || [];
function htmlAntes() {
  if (!Motor.quePaso(A.par.n, faltanEn(A.lug)).length) return '';
  return desplegable('pp_antes', 'Qué había pasado antes', antesP(A.par.n, A.lug));
}
const antesP = (condiciones, lugar) =>
  `<ul class="rows">${Motor.quePaso(condiciones, faltanEn(lugar))
    .map(
      ([dias, texto]) =>
        `<li><span>${texto}</span><span class="mut">${!dias ? 'anoche' : dias < 45 ? `${dias} días antes` : `${Math.round(dias / 30)} meses antes`}</span></li>`
    )
    .join('')}</ul>`;
function tocaP(datos) {
  // el botón del punto de partida; devuelve true si era ese
  if ('pgo' in datos) {
    if (!NACE) comienza();
  } else return false;
  return true;
}

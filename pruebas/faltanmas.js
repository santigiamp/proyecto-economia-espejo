/* Economía Espejo · lugares que no hay, segunda parte: lo que `faltan.js` no mira.
   Lo que tiene que cumplir: un lugar falta solo si el texto dice que falta, cite lo que cite la IA; lo que no queda claro se avisa aparte de
   lo que no se puede; nadie camina hacia la salida del pueblo porque falte un lugar y ningún camión sale de un lote vacío; la ficha de un
   lugar que no hay no trae números, solapas ni «Ver por dentro»; «Todo el pueblo» cuenta solo compras; los lotes sin estancia ni cooperativa
   no los trabaja nadie; la góndola sin súper dice «se trae de afuera»; y el pueblo de siempre sigue como estaba. Además, ninguna
   pantalla habla de un lugar que falta como si estuviera, y el título de una ley que escribe la IA nunca mete HTML.
   Uso: node pruebas/faltanmas.js [semilla]         la calle, sin pantalla: caminantes y camiones
        node pruebas/faltanmas.js --pantalla        el juego abierto en Chrome, con una IA de mentira (no gasta nada)
        node pruebas/faltanmas.js --pantalla --ver  además muestra lo que se lee en cada ficha */
'use strict';
const { abre, pueblo, juez } = require('./carga.js');
const { abreJuego } = require('./navegador.js');
const { PACIENCIA } = require('./sin-placa.js');

const ARGUMENTOS = process.argv.slice(2);
const VER = ARGUMENTOS.includes('--ver');
const SEMILLA = Number(ARGUMENTOS.find(texto => /^\d+$/.test(texto)) || 7);
const AFUERA = 'ext'; // «Resto del mundo»: la salida del pueblo
const TOPE_DE_LA_PANTALLA = 14 * 60 * 1000 * PACIENCIA; // milisegundos

const enUnRenglon = texto => String(texto).replace(/\n+/g, ' · ');
const muestra = (titulo, texto) => {
  if (VER) console.log(`      ${titulo}: ${enUnRenglon(texto).slice(0, 1600)}`);
};

// ───────── la calle, sin pantalla ─────────
const PASO_DEL_RELOJ = 0.05; // segundos de juego por cuadro, como en faltan.js
const LENTO_DE_NOCHE = 7; // de madrugada la hora dura siete segundos (`HORA` en app.js)
const APURO_DEL_PAGO = 2.6; // el mismo con que faltan.js le pasa cada pago al mapa
const PASOS_DE_UN_DIA_CON_GENTE = 1000; // menos que eso es un pueblo quieto, y la prueba no vería nada
const SIN_ADONDE_IR = ['escuela', 'bar', 'super', 'remedios', 'ropa', 'electro', 'materiales'];
const SIN_DE_DONDE_SALIR = ['materiales', 'mayorista', 'estancia'];

function pagosConHora(pagos) {
  // los pagos del día, repartidos entre las 7 y las 19
  const conHora = pagos.map((pago, i) => ({ pago, hora: 7 + (12 * ((i * 37) % pagos.length)) / Math.max(1, pagos.length) }));
  return conHora.sort((uno, otro) => uno.hora - otro.hora);
}

function pasaUnDiaDeCalle(mapa, Motor, W, mira) {
  Motor.pasaUnDia(W);
  const cola = pagosConHora(W.ev);
  W.ev = [];
  for (let hora = 0; hora < 24; ) {
    const esDeMadrugada = hora < 5 || hora >= 23.5;
    hora += PASO_DEL_RELOJ / (esDeMadrugada ? LENTO_DE_NOCHE : mapa.segHora());
    while (cola.length && cola[0].hora <= hora) mapa.feed([cola.shift().pago], false, APURO_DEL_PAGO);
    mapa.hora = hora;
    mapa.frame(PASO_DEL_RELOJ);
    mira(mapa._dbg());
  }
}

function saleDelPueblo(caminante) {
  // va a la salida o está ahí, sin estar de viaje
  if (caminante.vj || caminante.p.away) return false;
  return caminante.at === AFUERA || Boolean(caminante.path && caminante.to === AFUERA);
}

function calleDe(semilla, sin, dias) {
  // qué se vio en la calle de ese pueblo
  const { w: ventana, M: Motor } = abre(semilla, 'pueblo/figuras.js', 'pueblo/pueblo.js');
  const mapa = ventana.Pueblo,
    W = pueblo(Motor, semilla, sin.length ? { sin } : undefined);
  const faltan = sin.map(papel => Motor.PAPEL[papel]);
  const visto = { andando: 0, salen: new Set(), vanALoQueFalta: new Set(), camiones: new Map() };
  mapa.world = W;
  mapa.speed = 1;
  mapa.still = false;
  const mira = calle => {
    for (const caminante of calle.walkers) {
      if (caminante.path) visto.andando++;
      if (saleDelPueblo(caminante)) visto.salen.add(caminante.id);
      if (faltan.includes(caminante.to) || faltan.includes(caminante.at)) visto.vanALoQueFalta.add(caminante.id);
    }
    for (const camion of calle.trucks) if (!visto.camiones.has(camion)) visto.camiones.set(camion, `${camion.at} → ${camion.to}`);
  };
  for (let dia = 0; dia < dias; dia++) pasaUnDiaDeCalle(mapa, Motor, W, mira);
  return { ...visto, faltan, viajes: [...visto.camiones.values()] };
}

function pruebaLaCalle() {
  const tribunal = juez('Lugares que no hay: la calle');
  const anota = tribunal.ve;
  const sinNegocios = calleDe(SEMILLA, SIN_ADONDE_IR, 1);
  anota(
    sinNegocios.andando > PASOS_DE_UN_DIA_CON_GENTE && !sinNegocios.salen.size,
    `semilla ${SEMILLA}, sin ${SIN_ADONDE_IR.join(', ')}: en un día entero nadie sale rumbo a la salida del pueblo ` +
      `(${sinNegocios.andando} pasos de gente andando; salen ${sinNegocios.salen.size})`
  );
  anota(!sinNegocios.vanALoQueFalta.size, `semilla ${SEMILLA}: y nadie va a ninguno de los siete lugares que no hay`);

  const sinDepositos = calleDe(SEMILLA, SIN_DE_DONDE_SALIR, 3);
  const deUnLoteVacio = sinDepositos.viajes.filter(viaje => sinDepositos.faltan.some(lugar => viaje.split(' → ').includes(lugar)));
  const deAfuera = sinDepositos.viajes.filter(viaje => viaje.startsWith(AFUERA + ' '));
  anota(
    !deUnLoteVacio.length,
    `semilla ${SEMILLA}, sin ${SIN_DE_DONDE_SALIR.join(', ')}: en tres días ningún camión sale de un lote vacío ` +
      `ni va hacia uno (${sinDepositos.viajes.length} camiones${deUnLoteVacio.length ? ': ' + deUnLoteVacio.join(', ') : ''})`
  );
  anota(
    deAfuera.length > 0,
    `semilla ${SEMILLA}: lo que vendían llega desde afuera (${deAfuera.length} camiones: ${deAfuera.slice(0, 4).join(', ')})`
  );

  const completo = calleDe(SEMILLA, [], 1);
  const desdeAfuera = completo.viajes.filter(viaje => viaje.startsWith(AFUERA + ' '));
  anota(
    completo.viajes.length > 0 && !desdeAfuera.length && !completo.salen.size,
    `semilla ${SEMILLA}, pueblo completo: los camiones salen de lugares del pueblo, ninguno de afuera (${completo.viajes.join(', ')})`
  );

  const inventado = { at: 'h1', to: AFUERA, path: [1], p: {} };
  anota(
    saleDelPueblo(inventado) && !saleDelPueblo({ ...inventado, vj: {} }) && !saleDelPueblo({ ...inventado, to: 'plaza' }),
    'control: si alguien caminara a la salida sin estar de viaje, la prueba lo marcaría'
  );
  tribunal.fin();
}

// ───────── lo que se lee del texto ─────────
// Cada caso: el texto, lo que marca la IA ([clave, cita]) y qué lugares tienen que faltar
const LO_QUE_SE_PIDIO = [
  [
    'Un pueblo con un supermercado enorme y dos talleres.',
    [
      ['super', 'supermercado'],
      ['taller', 'dos talleres']
    ],
    []
  ],
  ['El pueblo tiene farmacia, pero no hay supermercado', [['remedios', 'no hay farmacia']], []],
  ['El pueblo tiene farmacia, pero no hay supermercado', [['remedios', 'farmacia']], []],
  ['No hay trabajo. El súper es caro.', [['super', 'el súper']], []],
  ['No falta farmacia', [['remedios', 'No falta farmacia']], []],
  ['Un pueblo sin súper', [['bar', 'sin súper']], []],
  [
    'Un pueblo sin súper, farmacia ni taller',
    [
      ['super', 'sin súper'],
      ['remedios', 'farmacia'],
      ['taller', 'ni taller']
    ],
    ['super', 'remedios', 'taller']
  ],
  ['No hay clínica', [['clinica', 'no hay clínica']], ['clinica']],
  ['El pueblo no tiene escuela', [['escuela', 'no tiene escuela']], ['escuela']],
  ['Le falta la farmacia', [['remedios', 'le falta la farmacia']], ['remedios']],
  ['Nunca hubo aseguradora', [['seguros', 'nunca hubo aseguradora']], ['seguros']],
  ['Tampoco hay colectivo', [['colectivo', 'tampoco hay colectivo']], ['colectivo']],
  ['Un pueblo sin salita', [['hospital', 'sin salita']], ['hospital']]
];
const FRASES_PARA_ROMPERLO = [
  ['Hay de todo: no falta ni la farmacia', [['remedios', 'ni la farmacia']], []],
  [
    'Un pueblo sin problemas, con súper y taller',
    [
      ['super', 'súper'],
      ['taller', 'taller']
    ],
    []
  ],
  ['Nadie va al bar', [['bar', 'Nadie va al bar']], []],
  [
    'Un pueblo sin súper y con farmacia',
    [
      ['super', 'sin súper'],
      ['remedios', 'farmacia']
    ],
    ['super']
  ],
  [
    'Hay súper pero no hay taller',
    [
      ['super', 'súper'],
      ['taller', 'no hay taller']
    ],
    ['taller']
  ],
  [
    'No hay ni súper ni taller ni farmacia',
    [
      ['super', 'ni súper'],
      ['taller', 'ni taller'],
      ['remedios', 'ni farmacia']
    ],
    ['super', 'taller', 'remedios']
  ],
  [
    'Un pueblo sin súper',
    [
      ['super', 'sin súper'],
      ['super', 'súper'],
      ['hospital', 'sin súper'],
      ['inmobiliaria', 'sin súper']
    ],
    ['super']
  ],
  // la cita trae la palabra que niega, pero no nombra al lugar
  ['No hay trabajo.', [['super', 'No hay trabajo']], []],
  ['Un pueblo donde falta mucho trabajo.', [['super', 'falta mucho trabajo']], []],
  ['Un pueblo sin problemas.', [['escuela', 'sin problemas']], []],
  // la negación es de otra cosa, en la misma oración
  ['No hay desempleo y el súper vende mucho', [['super', 'el súper']], []],
  ['Un pueblo sin taller mecánico, donde el súper es chico', [['super', 'súper']], []],
  ['No hay súper, hay farmacia', [['remedios', 'farmacia']], []],
  // se niega otra cosa del lugar, no que exista
  ['El súper nunca cierra', [['super', 'El súper nunca cierra']], []],
  ['El bar no tiene clientes', [['bar', 'El bar no tiene clientes']], []],
  ['Que no falte el bar', [['bar', 'no falte el bar']], []],
  // una palabra que empieza igual que el nombre de un lugar
  ['Un pueblo sin supervisión', [['super', 'sin supervisión']], []],
  // se niega cómo es el súper, con «de», «con» o «para», o se niega el «sin»
  ['No hay súper de calidad', [['super', 'No hay súper']], []],
  ['No hay súper con precios bajos', [['super', 'No hay súper']], []],
  ['No hay súper para ricos', [['super', 'No hay súper']], []],
  ['No es un pueblo sin súper', [['super', 'sin súper']], []],
  ['No es que no haya súper', [['super', 'no haya súper']], []],
  ['No hay súper donde comprar barato', [['super', 'No hay súper']], []],
  ['No hay súper barato', [['super', 'No hay súper barato']], []],
  ['No hay farmacia 24 horas', [['remedios', 'No hay farmacia']], []],
  ['No hay escuela privada', [['escuela', 'No hay escuela']], []],
  ['No hay farmacia en el centro de salud', [['remedios', 'No hay farmacia']], []],
  ['No hay internet en la escuela', [['telefonia', 'No hay internet']], []],
  ['Sin súper, 400 personas', [['super', 'Sin súper']], ['super']],
  ['No hay escuela de música', [['escuela', 'No hay escuela de música']], []],
  // lo que sigue al nombre cuenta cómo es el pueblo, no cómo es el súper
  ['Un pueblo sin súper en el centro', [['super', 'sin súper']], ['super']]
];
const LEE_EN_EL_JUEGO = '(leido => ({ sin: leido.L.sin || [], duda: leido.duda, no: leido.no }))';

function leeElTexto(juego, texto, marcas) {
  // lo que entiende el juego, sin armar ningún pueblo
  const falta = marcas.map(([clave, cita]) => ({ k: clave, n: cita }));
  return juego.evalua(`${LEE_EN_EL_JUEGO}(entiendeLugar(${JSON.stringify({ falta })}, ${JSON.stringify(texto)}))`);
}

async function pruebaLosCasos(juego, anota, casos, titulo) {
  for (const [texto, marcas, esperado] of casos) {
    const leido = await leeElTexto(juego, texto, marcas);
    const citas = marcas.map(([clave, cita]) => `${clave} «${cita}»`).join(', ');
    const debia = esperado.length ? `faltan ${esperado.join(', ')}` : 'no falta nada';
    anota(
      leido.sin.join() === esperado.join(),
      `${titulo}: «${texto}», marcando ${citas}: ${debia} (quedó sin: ${leido.sin.join(', ') || 'nada'})`
    );
  }
}

async function pruebaLasDudas(juego, anota) {
  const dudoso = await leeElTexto(juego, 'Un pueblo lindo con salita', [['hospital', 'salita']]);
  const nombraAlHospital = dudoso.duda.length === 1 && /hospital/.test(dudoso.duda[0]) && !/salita/.test(dudoso.duda[0]);
  anota(
    !dudoso.sin.length && nombraAlHospital && !dudoso.no.length,
    `lo que la IA marca y el texto no niega va a «No quedó claro», con el nombre de la pantalla (${JSON.stringify(dudoso.duda)})`
  );

  const marcas = [
    ['banco', 'sin banco'],
    ['igl', 'sin iglesia'],
    ['cine', 'ni cine'],
    ['tall', 'sin banco']
  ];
  const imposible = await leeElTexto(juego, 'Un pueblo sin banco, sin iglesia ni cine', marcas);
  const avisaDeLosTres = imposible.no.length >= 3 && imposible.no.every(aviso => /no se puede sacar/.test(aviso));
  anota(
    !imposible.sin.length && !imposible.duda.length && avisaDeLosTres,
    `lo que no es de los 25 y el texto niega va a «Esto todavía no se puede» (${JSON.stringify(imposible.no)})`
  );

  const presente = await leeElTexto(juego, 'Un pueblo con banco y cine', [
    ['banco', 'banco'],
    ['cine', 'cine']
  ]);
  anota(
    !presente.sin.length && !presente.no.length,
    `si el texto no niega el banco ni el cine, no se avisa nada (${JSON.stringify(presente.no)})`
  );
}

// Lo que no se puede sacar: el texto, qué cita la IA y cuántos avisos tiene que haber
const LO_QUE_NO_SE_SACA = [
  ['Un pueblo sin banco ni cine', ['sin banco', 'ni cine'], 2],
  ['No hay ni banco ni cine', ['ni banco', 'ni cine'], 2],
  ['No falta banco ni cine', ['No falta banco', 'ni cine'], 0],
  ['No falta banco ni cine', ['falta banco', 'ni cine'], 0],
  ['Sin desempleo. No falta banco ni cine', ['No falta banco', 'ni cine'], 0],
  ['Un pueblo sin súper, donde no falta banco ni cine', ['no falta banco', 'ni cine'], 0],
  ['Un pueblo sin súper, donde no falta banco ni cine', ['sin súper, donde no falta banco', 'ni cine'], 0],
  ['Un pueblo sin súper, donde no hace falta banco ni cine', ['no hace falta banco', 'ni cine'], 0],
  ['No hay banco. Ni cine.', ['No hay banco', 'Ni cine'], 2],
  ['Que no haya banco ni cine', ['no haya banco', 'ni cine'], 2],
  ['Un pueblo que no tenga banco ni cine', ['no tenga banco', 'ni cine'], 2]
];

async function pruebaElConsejo(juego, anota) {
  // «Escribilo así: «sin X»»: escrito así, tiene que andar en los 25
  const nombres = await juego.evalua(`Object.keys(Motor.PAPEL).map(papel => [papel, nombreDelPapel(papel)])`);
  const noAndan = [];
  for (const [papel, nombre] of nombres) {
    const leido = await leeElTexto(juego, `Un pueblo sin ${nombre}`, [[papel, `sin ${nombre}`]]);
    if (!leido.sin.includes(papel)) noAndan.push(nombre);
  }
  anota(
    nombres.length === 25 && !noAndan.length,
    `escribir «sin» y el nombre que muestra el juego saca cada lugar${noAndan.length ? ' · no saca: ' + noAndan.join(', ') : ''}`
  );
}

async function pruebaLosImposibles(juego, anota) {
  for (const [texto, citas, avisos] of LO_QUE_NO_SE_SACA) {
    const marcas = citas.map((cita, i) => [['banco', 'cine'][i], cita]);
    const leido = await leeElTexto(juego, texto, marcas);
    anota(
      leido.no.length === avisos && !leido.sin.length,
      `«${texto}», citando «${citas.join('» y «')}»: ${avisos || 'ningún'} aviso${avisos > 1 ? 's' : ''} (${JSON.stringify(leido.no)})`
    );
  }
}

// ───────── el juego abierto ─────────
async function escribeElLugar(juego, texto, respuesta) {
  // lo escribe en «Punto de partida» y espera a que el pueblo esté armado
  await juego.evalua(`window.__lug = ${JSON.stringify(respuesta)}; interfaz.lee = null; $('ialug').value = ''; $('ialug').focus(); 1`);
  await juego.escribe(texto);
  await juego.evalua(`document.querySelector('[data-ia=lugar] button').click(); 1`);
  await juego.hasta('!!interfaz.lee', 8);
  await juego.espera(300);
  return juego.hasta('!NACE && !estadoIA.est', 240);
}

async function armaElPuebloSin(juego, papeles, gente) {
  // un pueblo nuevo sin esos lugares, ya empezado y en pausa
  await juego.evalua(`reset(); $('comenzar').click(); 1`);
  await juego.espera(500);
  // con una sola palabra: si el nombre completo no se entiende, lo marca `pruebaElConsejo` y no se cae todo lo demás
  const nombres = await juego.evalua(`${JSON.stringify(papeles)}.map(papel => PALABRAS_DEL_PAPEL[papel][0])`);
  const falta = papeles.map((papel, i) => ({ k: papel, n: `sin ${nombres[i]}` }));
  const deGente = gente ? { gente, ng: `${gente} personas` } : {};
  const texto = `${gente ? `Viven ${gente} personas. ` : ''}Un pueblo sin ${nombres.join(', sin ')}.`;
  const armado = await escribeElLugar(juego, texto, { ...deGente, falta });
  const panel = await juego.evalua(`$('ficha').innerText`);
  await juego.evalua(`document.querySelector('[data-pgo]').click(); ponEnMarcha(false); 1`);
  await juego.espera(2500);
  return { armado, panel };
}

async function fichaDe(juego, id) {
  await juego.evalua(`abrir(${JSON.stringify(id)}); 1`);
  await juego.espera(300);
  return juego.evalua(`$('ficha').innerText`);
}

async function tablaDelPanel(juego, panel, solapa) {
  // los renglones de la tabla de ese panel
  await juego.evalua(`abrir(null); panel(${JSON.stringify(panel)}); 1`);
  await juego.espera(400);
  const eligeSolapa = `(boton => boton && boton.click())([...document.querySelectorAll('[data-tb]')].find(boton => ${solapa}.test(boton.innerText)))`;
  await juego.evalua(`${eligeSolapa}; 1`);
  await juego.espera(400);
  const renglones = await juego.evalua(
    `[...document.querySelectorAll('tbody tr')].map(renglon => renglon.innerText.replace(/\\s+/g, ' '))`
  );
  await juego.evalua(`panel(${JSON.stringify(panel)}); 1`);
  return renglones;
}

async function pruebaLaCaja(juego, anota) {
  // lo dudoso y lo imposible, como se leen en «Punto de partida»
  const respuesta = {
    falta: [
      { k: 'hospital', n: 'salita' },
      { k: 'banco', n: 'sin banco' },
      { k: 'cine', n: 'ni cine' }
    ]
  };
  await escribeElLugar(juego, 'Un pueblo lindo con salita, sin banco ni cine.', respuesta);
  const panel = await juego.evalua(`$('ficha').innerText`);
  muestra('punto de partida, con dudas', panel);
  const dudas = panel.indexOf('No quedó claro:'),
    imposibles = panel.indexOf('Esto todavía no se puede:');
  anota(
    dudas >= 0 && imposibles > dudas && /No quedó claro si falta hospital/.test(panel.slice(dudas, imposibles)),
    'en la caja, «No quedó claro:» va aparte de «Esto todavía no se puede:» y nombra al hospital'
  );
  const loImposible = panel.slice(imposibles);
  anota(
    /«sin banco»: eso no se puede sacar/.test(loImposible) && /«ni cine»: eso no se puede sacar/.test(loImposible),
    'y el banco y el cine quedan bajo «Esto todavía no se puede:»'
  );
  anota(
    await juego.evalua(`!interfaz.lug && !(A.lug && A.lug.sin) && !faltaLugar('hosp')`),
    'y no se saca nada: queda el pueblo de siempre'
  );
}

// Lo que corre dentro del juego: un día entero de calle, mirando cada tanto qué dice la ficha de cada persona
const DIA_DE_CALLE_EN_PANTALLA = `(() => {
  const mapa = Pueblo, malos = new Set();
  let caminando = 0, cuadro = 0;
  mapa.speed = 1; mapa.still = false;
  Motor.pasaUnDia(A);
  const pagos = A.ev; A.ev = [];
  const cola = pagos.map((pago, i) => ({ pago, hora: 7 + 12 * (i * 37 % pagos.length) / Math.max(1, pagos.length) }));
  cola.sort((uno, otro) => uno.hora - otro.hora);
  for (let hora = 0; hora < 24;) {
    hora += ${PASO_DEL_RELOJ} / (hora < 5 || hora >= 23.5 ? ${LENTO_DE_NOCHE} : mapa.segHora());
    while (cola.length && cola[0].hora <= hora) mapa.feed([cola.shift().pago], false, ${APURO_DEL_PAGO});
    mapa.hora = hora; mapa.frame(${PASO_DEL_RELOJ});
    if (cuadro++ % 150) continue;
    for (const persona of A.p) {
      const dice = haciendo(persona);
      if (/^Va a/.test(dice)) caminando++;
      if (/Resto del mundo|undefined|null|NaN/.test(dice)) malos.add(dice);
    }
  }
  return { caminando, malos: [...malos] };
})()`;
const PASAN_CUARENTA_DIAS = `(() => {
  let peor = 0;
  for (let dia = 0; dia < 40; dia++) { Motor.pasaUnDia(A); A.ev = []; peor = Math.max(peor, Math.abs(Motor.revisaLasCuentas(A))); }
  dibujaFicha(true);
  return peor;
})()`;
const FICHA_A_LA_VISTA = `(id => {
  const caja = $('ficha');
  return { id, texto: caja.innerText, solapas: caja.querySelectorAll('.tabs button').length,
    ofreceEntrar: !!caja.querySelector('[data-entra]'), tiene: Interior.tiene(id), entro: !!entrar(id) };
})`;
const CASI_TODO_AFUERA = [
  'escuela',
  'bar',
  'super',
  'remedios',
  'ropa',
  'electro',
  'materiales',
  'estancia',
  'cooperativa',
  'inmobiliaria',
  'telefonia',
  'colectivo',
  'clinica',
  'seguros'
];
const NOMBRES_DE_LOS_QUE_SE_TRAEN = `A.lug.sin.filter(papel => Motor.TRAE.has(papel))
  .map(papel => iniciaEnMinuscula(Pueblo.LABEL[Motor.PAPEL[papel]]))`;
const NO_SE_MIDE = ['terminal', 'clínica', 'aseguradora']; // como los nombra «Todo el pueblo»

function problemasDeLaFicha(ficha) {
  // una ficha de un lugar que no hay: solo dice que no hay y qué pasa
  return [
    !/En este pueblo no hay\. \S/.test(ficha.texto) && 'no dice que no hay y qué pasa',
    /\d/.test(ficha.texto) && 'trae números',
    ficha.solapas > 0 && `tiene ${ficha.solapas} solapas`,
    ficha.ofreceEntrar && 'ofrece «Ver por dentro»',
    (ficha.tiene || ficha.entro || ficha.adentro) && 'se puede entrar'
  ].filter(Boolean);
}

async function miraLaFicha(juego, id) {
  // la abre como quien toca el lugar en el mapa, y prueba entrar
  await fichaDe(juego, id);
  const ficha = await juego.evalua(`${FICHA_A_LA_VISTA}(${JSON.stringify(id)})`);
  await juego.espera(ficha.entro ? 1500 : 0);
  const adentro = await juego.evalua(`Interior.casa`);
  await juego.evalua(`Interior.salir(); 1`);
  return { ...ficha, adentro };
}

async function pruebaLaCalleEnPantalla(juego, anota) {
  const dia = await juego.evalua(DIA_DE_CALLE_EN_PANTALLA);
  anota(
    dia.caminando > 0 && !dia.malos.length,
    `en un día entero, ninguna ficha de persona dice que va o está en «Resto del mundo» ` +
      `(${dia.caminando} veces se vio a alguien yendo a algún lado${dia.malos.length ? '; dicen: ' + dia.malos.slice(0, 3).join(' | ') : ''})`
  );
  const peor = await juego.evalua(PASAN_CUARENTA_DIAS);
  anota(peor < 1e-6, `cuarenta días después la plata cerró todos los días (peor desvío ${peor.toExponential(1)})`);
}

async function pruebaLasFichas(juego, anota) {
  const fichas = [];
  for (const id of await juego.evalua(`A.lug.sin.map(papel => Motor.PAPEL[papel])`)) fichas.push(await miraLaFicha(juego, id));
  const malas = fichas.map(ficha => [ficha.id, problemasDeLaFicha(ficha)]).filter(([, problemas]) => problemas.length);
  for (const ficha of fichas) muestra('ficha de ' + ficha.id, ficha.texto);
  anota(
    fichas.length === CASI_TODO_AFUERA.length && !malas.length,
    `las ${fichas.length} fichas de lugares que no hay solo dicen que no hay y qué pasa: ` +
      `sin números, solapas ni «Ver por dentro», y no se puede entrar${malas.map(([id, problemas]) => ` · ${id}: ${problemas.join(', ')}`).join('')}`
  );
  const inmobiliaria = fichas.find(ficha => ficha.id === 'inmo');
  anota(/Nadie alquila/.test(inmobiliaria.texto), 'la de la inmobiliaria tiene su texto: nadie alquila');
  const suelta = await juego.evalua(
    `(caja => { caja.innerHTML = fichaHtml('super'); return caja.textContent; })(document.createElement('div'))`
  );
  anota(/En este pueblo no hay\./.test(suelta) && !/\d/.test(suelta), '`fichaHtml` del súper, sin abrirla, dice lo mismo');
}

async function pruebaTodoElPueblo(juego, anota) {
  const renglonDe = (ficha, nombre) => (ficha.match(new RegExp(`Se quiso comprar en ${nombre}, desde que empezaste\\n([^\\n]+)`)) || [])[1];
  const antes = await fichaDe(juego, 'plaza');
  muestra('todo el pueblo', antes);
  anota(/Lugares que no hay\nEscuela, Bar y hotel, Supermercado/.test(antes), '«Todo el pueblo» lista los lugares que no hay');
  const seTraen = await juego.evalua(NOMBRES_DE_LOS_QUE_SE_TRAEN);
  const malDichos = seTraen.filter(
    nombre => !antes.includes(`\nLo que vendía ${nombre}\nSe trae de afuera, si alcanza para pagarlo\n`) || renglonDe(antes, nombre)
  );
  anota(
    seTraen.includes('supermercado') && !malDichos.length,
    `de los ${seTraen.length} que vendían cosas dice que se traen de afuera, sin monto${malDichos.length ? ' · mal: ' + malDichos.join(', ') : ''}`
  );
  anota(
    /^\$\s?[\d.,]+(\s(mil|M))?\. No se consiguió$/.test(renglonDe(antes, 'bar y hotel') || ''),
    `lo que se quiso comprar en el bar, que no se trae, tiene un monto (${renglonDe(antes, 'bar y hotel')})`
  );
  anota(
    /No cuenta lo que habrían gastado las casas/.test(renglonDe(antes, 'internet') || ''),
    `para internet aclara que no cuenta lo que habrían gastado las casas (${renglonDe(antes, 'internet')})`
  );
  const sinMedir = NO_SE_MIDE.filter(nombre => !/^No se mide/.test(renglonDe(antes, nombre) || ''));
  anota(
    !sinMedir.length,
    `para colectivo, clínica y aseguradora, sin monto, dice que no se mide${sinMedir.length ? ' · no lo dice: ' + sinMedir : ''}`
  );

  const noSonCompras = `{ 'Sueldos': 9e5, 'Alquiler': 9e5, 'Dividendos': 9e5, 'Arriendo de tierras': 9e5 }`;
  await juego.evalua(`window.__antes = A.nohay.bar; A.nohay.bar = { ...__antes, ...${noSonCompras} }; dibujaFicha(true); 1`);
  const conSueldos = await fichaDe(juego, 'plaza');
  await juego.evalua(`A.nohay.bar = { ...__antes, 'Honorarios contables': 9e5 }; dibujaFicha(true); 1`);
  const conHonorarios = await fichaDe(juego, 'plaza');
  await juego.evalua(`A.nohay.bar = __antes; dibujaFicha(true); 1`);
  anota(
    renglonDe(conSueldos, 'bar y hotel') === renglonDe(antes, 'bar y hotel'),
    `sueldos, alquileres, dividendos y arriendos no cuentan como compras (${renglonDe(conSueldos, 'bar y hotel')})`
  );
  anota(
    renglonDe(conHonorarios, 'bar y hotel') !== renglonDe(antes, 'bar y hotel'),
    `los honorarios contables sí cuentan (${renglonDe(conHonorarios, 'bar y hotel')})`
  );
}

async function pruebaLosLotes(juego, anota) {
  const lotes = await juego.evalua(`Motor.QUIEN_TRABAJA_EL_LOTE.map((quien, i) => 'lote' + i)`);
  const malos = [];
  for (const lote of [lotes[0], lotes.at(-1)]) {
    const ficha = await fichaDe(juego, lote);
    muestra('ficha de ' + lote, ficha);
    if (!/Lo trabaja\nNadie/.test(ficha) || /Arriendo/.test(ficha)) malos.push(lote);
  }
  anota(
    !malos.length,
    `sin estancia ni cooperativa, la ficha del lote dice que no lo trabaja nadie y no muestra un arriendo${malos.length ? ' · ' + malos : ''}`
  );

  const tierras = await tablaDelPanel(juego, 'cap', '/ierra/');
  muestra('tabla de tierras', tierras.join('\n'));
  const deLotes = tierras.filter(renglon => /^Lote \d/.test(renglon));
  const sinNadie = renglon => /Nadie/.test(renglon) && /nadie lo arrienda/.test(renglon) && !/\$/.test(renglon);
  anota(
    deLotes.length === lotes.length && deLotes.every(sinNadie),
    `la tabla de «Capitales, deuda y tierras» dice lo mismo de los ${lotes.length} lotes (${deLotes.length} renglones; el primero: ${deLotes[0]})`
  );

  const gondola = await tablaDelPanel(juego, 'gond', '/Precios/');
  anota(
    gondola.length > 10 && gondola.every(renglon => /se trae de afuera/.test(renglon) && !/falta/.test(renglon)),
    `sin súper, la góndola dice «se trae de afuera» en sus ${gondola.length} renglones y nunca «falta»`
  );
}

// Lo que corre dentro del juego: la casa con más plata abre un bar en un local libre de los barrios
const ABRE_UN_BAR_DE_BARRIO = `(() => {
  const casas = Object.keys(A.a).filter(id => A.a[id].k === 'hogar' && A.a[id].np).sort((una, otra) => A.a[otra].dep - A.a[una].dep);
  const negocio = Motor.abreNegocio(A, casas[0], 'bar', Motor.lotesLibres(A)[0]);
  dibujaFicha(true);
  return negocio;
})()`;

async function pruebaLosBarrios(juego, anota) {
  const { armado } = await armaElPuebloSin(juego, ['bar', 'remedios'], 400);
  const negocio = armado && (await juego.evalua(ABRE_UN_BAR_DE_BARRIO));
  if (!negocio) {
    anota(false, 'no se pudo abrir un bar de barrio en el pueblo de 400 sin bar: esta parte no se probó');
    return;
  }
  const bar = await fichaDe(juego, 'bar'),
    farmacia = await fichaDe(juego, 'farm'),
    plaza = await fichaDe(juego, 'plaza');
  muestra('ficha del bar, con uno en los barrios', bar);
  anota(
    /hay en los barrios/.test(bar) && !/En este pueblo no hay\./.test(bar),
    `con un bar abierto en los barrios (${negocio}), la ficha del bar lo dice`
  );
  anota(
    /Bar y hotel \(hay en los barrios\)/.test(plaza) && !/Farmacia \(hay/.test(plaza) && /En este pueblo no hay\./.test(farmacia),
    'y «Todo el pueblo» también; de la farmacia, que no tiene ninguna en los barrios, no lo dice'
  );
  anota(await juego.evalua('Math.abs(Motor.revisaLasCuentas(A)) < 1e-6'), 'la plata cierra');
}

// ───────── ninguna pantalla lo nombra ─────────
const LOS_QUE_SE_SACAN = ['super', 'taller', 'cooperativa', 'colectivo'];
const LOS_NOMBRA = /.{0,40}(?:s[úu]per(?!vis|e[ns]?\b)|taller|cooperativa|colectivo|terminal).{0,30}/gi;
const TODOS_LOS_EJEMPLOS = `(() => {
  const antes = sug, vistos = new Set();
  for (sug = 0; sug < 60; sug++) vistos.add(ejemploDeHecho());
  sug = antes;
  return [...vistos];
})()`;
const FICHAS_DE_TODOS = `[...A.p.map(p => 'p' + p.id), ...Motor.QUIEN_TRABAJA_EL_LOTE.map((quien, i) => 'lote' + i), 'dist', 'estan']
  .map(id => { abrir(id); return [id, $('ficha').textContent]; })`;

const loQueNombra = texto => [...new Set(texto.match(LOS_NOMBRA) || [])];

async function textoDelPanel(juego, panel, antes = '') {
  // todo lo que trae el panel, también lo que está en otra solapa o en una lista cerrada
  await juego.evalua(`abrir(null); interfaz.panel = null; ${antes}; panel(${JSON.stringify(panel)}); 1`);
  await juego.espera(400);
  return juego.evalua(`$('ficha').textContent`);
}

async function textosDeLasPantallas(juego) {
  return {
    'libros contables': await textoDelPanel(juego, 'conta', `interfaz.emp = 'super'`),
    precios: await textoDelPanel(juego, 'gond'),
    'Todas las reglas': await textoDelPanel(juego, 'reglas'),
    'Dos mundos': await textoDelPanel(juego, 'dos'),
    'Dos mundos, si antes se miraba el súper': await textoDelPanel(juego, 'dos', `interfaz.dq = 'super'`),
    ejemplos: (await juego.evalua(TODOS_LOS_EJEMPLOS)).join('\n'),
    'fichas de personas, lotes, distribuidora y estancia': (await juego.evalua(FICHAS_DE_TODOS)).map(([, texto]) => texto).join('\n')
  };
}

async function pruebaQueNadaLosNombra(juego, anota) {
  const { armado } = await armaElPuebloSin(juego, LOS_QUE_SE_SACAN);
  anota(armado, `se arma el pueblo sin ${LOS_QUE_SE_SACAN.join(', ')}`);
  await juego.evalua(`cambio('El IVA', 'gob', 'iva', () => { Motor.ponRegla(A, 'iva', 5); return true; }); 1`);
  const textos = await textosDeLasPantallas(juego);
  await juego.evalua(`interfaz.dq = 'plaza'; abrir(null); 1`);
  for (const [pantalla, texto] of Object.entries(textos)) {
    const dichos = loQueNombra(texto);
    anota(texto.length > 100 && !dichos.length, `${pantalla}: no nombra ninguno de los cuatro${dichos.length ? ' · dice: ' + dichos.join(' | ') : ''}`);
  }
}

// Lo que corre dentro del juego: el asado sube sin que cierre el mes, y tiene que verse en la ficha y en su serie
const SUBE_EL_ASADO = `(() => {
  const mira = () => {
    const casilla = tablero('lote0').T.find(([nombre]) => nombre === 'Kilo de asado');
    return { valor: casilla[1], serie: casilla[6] && serieViva('lote0', casilla[6])(A).at(-1)[1], canasta: AHORA['Compra del mes de un adulto'](A) };
  };
  const meses = A.hist.length, precios = A.ps, antes = mira();
  A.ps = precios.map(precio => precio * 1.5);
  const despues = mira();
  A.ps = precios;
  return { antes, despues, mismoMes: meses === A.hist.length };
})()`;

async function pruebaQueSiEstanSeNombran(juego, anota) {
  const textos = await textosDeLasPantallas(juego);
  await juego.evalua(`interfaz.dq = 'plaza'; interfaz.panel = null; dibujaFicha(true); 1`);
  const mudas = ['libros contables', 'precios', 'Todas las reglas', 'Dos mundos', 'ejemplos'].filter(
    pantalla => !loQueNombra(textos[pantalla]).length
  );
  anota(!mudas.length, `con los 25 lugares, esas pantallas los siguen nombrando${mudas.length ? ' · no: ' + mudas.join(', ') : ''}`);
  const { antes, despues, mismoMes } = await juego.evalua(SUBE_EL_ASADO);
  anota(
    mismoMes && antes.valor !== despues.valor && despues.serie > antes.serie && despues.canasta > antes.canasta,
    `el kilo de asado se ve sin esperar el cierre del mes (${antes.valor} y ${despues.valor})`
  );
}

// ───────── la Bolsa, las reglas, los insumos, el hospital y un hecho ─────────
const SIN_QUIEN_VENDA_EL_GRANO = ['estancia', 'combustible', 'clinica', 'colectivo', 'super'];
const SIN_QUIEN_LO_COMPRE = ['aceitera'];
const PRECIO_DEL_GRANO = /por cada 100|El grano, contra lo que paga el puerto/g;
// Lo que corre dentro del juego. Las solapas cerradas no se dibujan: se le pide el texto a cada una
const LO_QUE_DEPENDE_DE_OTRO = `(() => {
  const leeHtml = html => Object.assign(document.createElement('div'), { innerHTML: html }).innerText;
  const fichaDel = id => { abrir(id); return $('ficha').textContent; };
  const renglones = [...Object.assign(document.createElement('div'), { innerHTML: PANEL.balanza.din.ins() }).querySelectorAll('tbody tr')];
  const comercios = Motor.firmas(A).filter(id => !A.a[id].shut && DESC[id]);
  const visto = {
    granos: leeHtml(PANEL.bolsa.din.gr()),
    bolsa: fichaDel('bolsa'),
    ofrece: actosPosibles('bolsa').some(accion => accion.id === 'futuro'),
    vende: Motor.vendeAFuturo(structuredClone(A), 6),
    reglas: leeHtml(PANEL.reglas.html()),
    ajuste: leeHtml(PANEL.aju.din.s()),
    insumos: renglones.map(renglon => renglon.textContent),
    hospital: fichaDel('hosp'),
    comercios: comercios.map(id => id + ': ' + DESC[id])
  };
  abrir(null);
  return visto;
})()`;
// Un rumor sobre dos productos, en una copia: lo que leería cada casa y lo que se le pide a quien lo pasa al juego
const LO_QUE_SE_LE_CUENTA = `(() => {
  const pueblo = A;
  A = structuredClone(A);
  try {
    Motor.ocurre(A, { tit: 'Rumor', txt: 'Se dice que va a faltar aceite.', ve: 'todos', reg: [], dias: 4 });
    A.he.g = [7, 12];
    Motor.pasaUnDia(A);
    estadoIA.he = 1;
    return pedidoPersonas(Motor.hogaresHabitados(A), null) + sabeHecho();
  } finally { A = pueblo; estadoIA.he = 0; }
})()`;
// El gráfico y la lista de «Dos mundos» después de haber elegido eso, contra los de todo el pueblo
const MIRA_EN_DOS_MUNDOS = `(elegido => {
  const mira = id => { interfaz.dq = id; interfaz.panel = null; panel('dos'); return [$('dq').value, PANEL.dos.din.graf()].join(); };
  const igual = mira(elegido) === mira('plaza');
  interfaz.panel = null; abrir(null);
  return igual;
})`;
const NOMBRA_AL_SUPER = /.{0,30}(?:AL SÚPER|al súper|del súper).{0,20}/g;

function pruebaElGrano(anota, visto, hayTrato, pueblo) {
  const precios = [...(visto.granos.match(PRECIO_DEL_GRANO) || []), ...(visto.bolsa.match(PRECIO_DEL_GRANO) || [])];
  anota(hayTrato === /por cada 100/.test(visto.granos), `${pueblo}: el panel de la Bolsa ${hayTrato ? 'da' : 'no da'} el precio del grano`);
  anota(
    hayTrato === /El grano, contra/.test(visto.bolsa),
    `${pueblo}: la ficha de la Bolsa ${hayTrato ? 'da' : 'no da'} el precio del grano${precios.length ? ' · dice: ' + precios.join(' | ') : ''}`
  );
  anota(
    visto.ofrece === hayTrato && visto.vende === hayTrato,
    `${pueblo}: la cosecha ${hayTrato ? '' : 'no '}se ofrece ni se vende por adelantado (se ofrece: ${visto.ofrece}; se vende: ${visto.vende})`
  );
}

function pruebaLoQueDependeDeOtro(anota, visto, estan, pueblo) {
  // estan: si en ese pueblo hay colectivo, hidrocarburos y clínica; cada texto tiene que nombrarlos solo entonces
  const casos = [
    ['«Todas las reglas» y las automáticas, el boleto y las regalías', [/Subsidio al boleto/g, /Regalías petroleras/g], visto.reglas],
    ['«Precio o cantidad», la clínica', [/clínica/gi], visto.ajuste],
    ['«Insumos», la clínica', [/clínica/gi], visto.insumos.join('\n')],
    ['la ficha del hospital, la clínica', [/clínica/gi], visto.hospital],
    ['las descripciones de los comercios, los colectivos', [/colectivo/gi], visto.comercios.join('\n')]
  ];
  for (const [donde, nombres, texto] of casos) {
    const veces = nombres.map(nombre => (texto.match(nombre) || []).length);
    anota(
      texto.length > 100 && veces.every(cuantas => cuantas > 0 === estan),
      `${pueblo}: ${donde}: ${estan ? 'aparecen' : 'no aparecen'} (${veces.join(' y ')} veces)`
    );
  }
}

async function pruebaElPuebloSinGrano(juego, anota) {
  const { armado } = await armaElPuebloSin(juego, SIN_QUIEN_VENDA_EL_GRANO);
  anota(armado, `se arma el pueblo sin ${SIN_QUIEN_VENDA_EL_GRANO.join(', ')}`);
  await juego.evalua(PASAN_CUARENTA_DIAS); // para que la balanza tenga un mes cerrado
  const visto = await juego.evalua(LO_QUE_DEPENDE_DE_OTRO);
  pruebaElGrano(anota, visto, false, 'sin estancia');
  pruebaLoQueDependeDeOtro(anota, visto, false, 'sin colectivo, hidrocarburos ni clínica');
  const contado = await juego.evalua(LO_QUE_SE_LE_CUENTA);
  const alSuper = contado.match(NOMBRA_AL_SUPER) || [];
  anota(
    /LES QUEDA: /.test(contado) && !alSuper.length,
    `sin súper, a nadie se le cuenta que va al súper${alSuper.length ? ' · dice: ' + alSuper.slice(0, 3).join(' | ') : ''}`
  );
  for (const elegido of ['super', 'estan', 'trans', 'p99999', 'h999'])
    anota(await juego.evalua(`${MIRA_EN_DOS_MUNDOS}('${elegido}')`), `«Dos mundos» muestra todo el pueblo si se había elegido ${elegido}, que no está`);

  await armaElPuebloSin(juego, SIN_QUIEN_LO_COMPRE);
  pruebaElGrano(anota, await juego.evalua(LO_QUE_DEPENDE_DE_OTRO), false, 'sin aceitera');
}

async function pruebaElPuebloConGrano(juego, anota) {
  // con los 25 lugares tiene que seguir todo: corre sobre el pueblo de siempre
  await juego.evalua(PASAN_CUARENTA_DIAS);
  const visto = await juego.evalua(LO_QUE_DEPENDE_DE_OTRO);
  pruebaElGrano(anota, visto, true, 'pueblo completo');
  pruebaLoQueDependeDeOtro(anota, visto, true, 'pueblo completo');
  const contado = await juego.evalua(LO_QUE_SE_LE_CUENTA);
  anota(/AL SÚPER suelen ir/.test(contado) && /va al súper un día/.test(contado), 'pueblo completo: se cuenta qué día va cada casa al súper');
  anota(!(await juego.evalua(`${MIRA_EN_DOS_MUNDOS}('super')`)), 'pueblo completo: «Dos mundos» muestra el súper si se lo eligió');
}

// ───────── las acciones y las fichas sin escuela, hospital, comisaría, instituto ni aseguradora ─────────
const SIN_LUGARES_DEL_ESTADO = ['escuela', 'hospital', 'comisaria', 'instituto', 'seguros'];
const LOS_DEL_ESTADO = /.{0,40}(?:escuela|hospital|comisar[ií]a|instituto).{0,30}/gi;
// Lo que corre dentro del juego: lo que se ofrece en el Gobierno, en una empresa y en una persona, y el renglón del seguro de cada casa
const LO_QUE_SE_OFRECE = `(() => {
  const ofrece = id => actosPosibles(id).map(accion => accion.l + '. ' + (accion.h || '')).join('\\n');
  const seguros = Motor.hogaresHabitados(A).map(id => { abrir(id); return /Seguro de la casa\\s*Sí/.test($('ficha').textContent); });
  const lazos = [...Motor.hogaresHabitados(A), ...A.p.map(persona => 'p' + persona.id)].map(id => relaciones(id)).join(' ');
  const robos = Motor.hogaresHabitados(A).flatMap(id => actosPosibles(id)).filter(accion => accion.id === 'robo' && /[Ll]o cubre/.test(accion.h));
  abrir(null);
  return { lazosDeEscuela: (lazos.match(/escuela/gi) || []).length, robosCubiertos: robos.length, gobierno: ofrece('gob'),
    empresa: ofrece('obra'), persona: ofrece('p' + A.p.find(persona => !persona.tx).id),
    casasAseguradas: seguros.filter(Boolean).length };
})()`;

function pruebaLoOfrecido(anota, visto, estan, pueblo) {
  for (const quien of ['gobierno', 'empresa', 'persona']) {
    const dichos = visto[quien].match(LOS_DEL_ESTADO) || [];
    anota(
      visto[quien].length > 100 && dichos.length > 0 === estan,
      `${pueblo}: las acciones de ${quien} ${estan ? 'los nombran' : 'no los nombran'}${dichos.length ? ' · dice: ' + dichos.join(' | ') : ''}`
    );
  }
  anota(visto.lazosDeEscuela > 0 === estan, `${pueblo}: «Relaciones» de casas y personas dice «escuela» ${visto.lazosDeEscuela} veces`);
  anota(visto.robosCubiertos > 0 === estan, `${pueblo}: «Que le roben el auto» dice que lo cubre un seguro en ${visto.robosCubiertos} casas`);
  anota(visto.casasAseguradas > 0 === estan, `${pueblo}: ${visto.casasAseguradas} casas dicen «Seguro de la casa: Sí»`);
}

async function pruebaSinLugaresDelEstado(juego, anota) {
  const { armado } = await armaElPuebloSin(juego, SIN_LUGARES_DEL_ESTADO);
  anota(armado, `se arma el pueblo sin ${SIN_LUGARES_DEL_ESTADO.join(', ')}`);
  pruebaLoOfrecido(anota, await juego.evalua(LO_QUE_SE_OFRECE), false, 'sin ellos');
}

// ───────── el título de una ley ─────────
const TITULOS_CON_CODIGO = [
  '<img src=x class=colado onerror="window.__colado = 1">Mala',
  '"><b class=colado>negrita</b>',
  '&lt;b class=colado&gt;negrita&lt;/b&gt;'
];
const SANCIONA_UNA_LEY = `(async titulo => {
  estadoIA.fn = null; // para que vuelva a pedir la IA y tome esta, de mentira
  window.claude.use = async clase => clase === 'sample'
    ? { json: async () => ({ tit: titulo, reg: [{ v: 'cierra', a: ['bar'], d: [0] }], no: [], ctl: 0, mul: 0 }) } : null;
  await leeLey('El bar cierra los domingos', '');
  interfaz.panel = null; panel('leyes');
  const alLeerla = document.querySelectorAll('.colado').length, leida = estadoIA.ley;
  if (!leida || !leida.reg.length) return null;
  cambio('Ley: ' + leida.tit, 'cong', 'nor' + A.lid, () => !!Motor.sanciona(A, leida));
  estadoIA.ley = null;
  let colados = alLeerla;
  const mira = () => { dibujaFicha(true); colados += document.querySelectorAll('.colado').length; };
  for (const cual of ['leyes', 'noti', 'evol', 'partida']) { interfaz.panel = null; panel(cual); mira(); }
  interfaz.panel = null;
  for (const id of ['plaza', 'cong', 'gob', 'bar']) { abrir(id); mira(); }
  abrir(null);
  return { colados, titulo: leida.tit, vigente: Motor.leyesHoy(A).length };
})`;

async function pruebaElTituloDeLaLey(juego, anota) {
  for (const titulo of TITULOS_CON_CODIGO) {
    const visto = await juego.evalua(`${SANCIONA_UNA_LEY}(${JSON.stringify(titulo)})`);
    await juego.espera(300);
    const corrio = await juego.evalua('!!window.__colado');
    anota(
      visto && visto.vigente > 0 && !visto.colados && !corrio,
      `una ley titulada «${titulo}» se lee, se sanciona y se ve en los paneles sin meter HTML (${JSON.stringify(visto)})`
    );
  }
  const crudo = await juego.evalua(
    `(caja => { caja.innerHTML = ${JSON.stringify(TITULOS_CON_CODIGO[1])}; return caja.querySelectorAll('.colado').length; })(document.createElement('div'))`
  );
  anota(crudo === 1, 'control: ese título, puesto sin limpiar, sí metería HTML');
}

async function pruebaElPuebloDeSiempre(juego, anota) {
  await juego.evalua(`reset(); $('comenzar').click(); 1`);
  await juego.espera(500);
  await juego.evalua(`document.querySelector('[data-pgo]').click(); ponEnMarcha(false); 1`);
  await juego.espera(2500);
  await juego.evalua(`A.a.bar.shut = 1; dibujaFicha(true); 1`);
  await juego.espera(800);
  const cerrado = await miraLaFicha(juego, 'bar'),
    adentro = cerrado.adentro;
  await juego.evalua(`delete A.a.bar.shut; dibujaFicha(true); 1`);
  anota(
    cerrado.solapas >= 5 &&
      cerrado.ofreceEntrar &&
      /\d/.test(cerrado.texto) &&
      cerrado.tiene === 'bar' &&
      cerrado.entro &&
      adentro === 'bar',
    `un lugar que cerró jugando conserva su ficha completa y se puede entrar (${cerrado.solapas} solapas; adentro de: ${adentro})`
  );
  anota(problemasDeLaFicha(cerrado).length >= 3, 'control: esa ficha, mirada como la de un lugar que no hay, no pasaría');

  const plaza = await fichaDe(juego, 'plaza'),
    lote = await fichaDe(juego, 'lote0');
  anota(!/Lugares que no hay|Se quiso comprar/.test(plaza), '«Todo el pueblo» no habla de lugares que no hay');
  anota(/Lo trabaja\nEstancia/.test(lote) && /Arriendo por mes\n/.test(lote), 'el lote lo trabaja la estancia y muestra su arriendo');
  const tierras = (await tablaDelPanel(juego, 'cap', '/ierra/')).filter(renglon => /^Lote \d/.test(renglon));
  anota(
    tierras.length > 0 && tierras.every(renglon => /Estancia|Cooperativa/.test(renglon) && !/[Nn]adie/.test(renglon)),
    `la tabla de tierras nombra a quien trabaja cada lote (${tierras.length} renglones)`
  );
  const gondola = await tablaDelPanel(juego, 'gond', '/Precios/');
  anota(
    gondola.length > 10 && gondola.every(renglon => !/se trae de afuera/.test(renglon)),
    'y la góndola muestra los días de stock del súper'
  );
}

async function pruebaLaPantalla() {
  const tribunal = juez('Lugares que no hay: lo que se lee y lo que se ve');
  const anota = tribunal.ve;
  const juego = await abreJuego();
  if (!juego) {
    console.log('Lugares que no hay, lo que se lee y lo que se ve: no se probó, falta Chrome');
    process.exit(3);
  }
  const tope = setTimeout(() => {
    anota(false, 'tardó más de catorce minutos');
    tribunal.fin();
    juego.cierra();
    process.exit(1);
  }, TOPE_DE_LA_PANTALLA);
  try {
    await juego.evalua(`$('comenzar').click(); 1`);
    await juego.espera(400);
    await pruebaLosCasos(juego, anota, LO_QUE_SE_PIDIO, 'lo pedido');
    await pruebaLosCasos(juego, anota, FRASES_PARA_ROMPERLO, 'otra frase');
    await pruebaLasDudas(juego, anota);
    await pruebaLosImposibles(juego, anota);
    await pruebaElConsejo(juego, anota);
    await pruebaLaCaja(juego, anota);

    const { armado, panel } = await armaElPuebloSin(juego, CASI_TODO_AFUERA);
    muestra('punto de partida', panel);
    const renglones = panel.split('\n').filter(renglon => /^No hay /.test(renglon));
    anota(
      armado && renglones.length === 4 && /^No hay inmobiliaria: /.test(renglones[3]),
      `se arma el pueblo sin ${CASI_TODO_AFUERA.length} lugares, y el panel lo cuenta en cuatro renglones, uno propio para la inmobiliaria`
    );
    await pruebaLaCalleEnPantalla(juego, anota);
    await pruebaLasFichas(juego, anota);
    await pruebaTodoElPueblo(juego, anota);
    await pruebaLosLotes(juego, anota);
    await pruebaLosBarrios(juego, anota);
    await pruebaQueNadaLosNombra(juego, anota);
    await pruebaElPuebloSinGrano(juego, anota);
    await pruebaSinLugaresDelEstado(juego, anota);
    await pruebaElPuebloDeSiempre(juego, anota);
    pruebaLoOfrecido(anota, await juego.evalua(LO_QUE_SE_OFRECE), true, 'pueblo completo');
    await pruebaQueSiEstanSeNombran(juego, anota);
    await pruebaElPuebloConGrano(juego, anota);
    await pruebaElTituloDeLaLey(juego, anota);
    const errores = await juego.evalua('__mal');
    anota(!errores.length, `sin errores en la consola${errores.length ? ' · ' + errores.slice(0, 3).join(' | ') : ''}`);
  } catch (error) {
    anota(false, error.message.slice(0, 600));
  }
  clearTimeout(tope);
  tribunal.fin();
  juego.cierra();
}

if (ARGUMENTOS.includes('--pantalla')) pruebaLaPantalla();
else pruebaLaCalle();

/* Economía Espejo · una obra a la que le faltó un poco para una cuota se termina igual, sin pagar de más.
   Lo que tiene que cumplir: toda obra se termina. Al terminar, lo pagado en total difiere del precio entero en no más que el pago más chico que el juego hace (0,005), y nunca se paga de más.
   Ninguna cuenta queda bajo cero, la plata cierra todos los días, y mientras la casa siga en obra su ficha («Cuotas que faltan», en `pantalla/tableros.js`) no dice «0 de 14».
   Cómo se prueba: se elige una obra que paga una sola familia y se la sigue hasta el final, primero con plata de sobra (de ahí salen los días de pago y cuánto vale la cuota entera).
   Después, en cada caso, un solo día de pago (el primero, uno del medio o el último) la familia llega al momento de pagar con la cuota menos una falta, de 1e-9 a la cuota entera, con crédito y sin él;
   los demás días le alcanza. La plata se le saca o se le da con un pago (`pagaA`) contra el Estado justo antes de que se paguen las obras, así la falta es exacta.
   Lo pagado se mide en cuotas (cada pago sobre lo que valía la cuota entera ese día, que cambia con el precio de la constructora): lo que quedó sin pagar es lo que falta de esas cuotas, al precio del último pago.
   La ficha se lee con la misma cuenta que usa la pantalla: se saca del texto de `tableros.js`, sin abrir el navegador.
   Uso: node pruebas/obrafina.js [semilla] [--gente 400] [--sin taller,super] [--todo, cada caso] [--corto: menos tamaños de falta] [--obra 1: la segunda obra que sirve, y así] */
'use strict';
const fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  { abre, pueblo, juez, RAIZ } = require('./carga.js'),
  prueba = juez('Obras, falta fina'),
  ARG = process.argv.slice(2),
  pos = [],
  opciones = {};
for (let i = 0; i < ARG.length; i++)
  if (['--gente', '--sin', '--obra'].includes(ARG[i])) opciones[ARG[i].slice(2)] = ARG[++i];
  else if (ARG[i].startsWith('--')) opciones[ARG[i].slice(2)] = 1;
  else pos.push(ARG[i]);
const semilla = +(pos[0] || 7),
  GENTE = +opciones.gente || 0,
  { M: motor, c: contexto } = abre(semilla),
  PAPEL = vm.runInContext('PAPEL', contexto),
  SIN = (opciones.sin || '').split(',').filter(k => Object.hasOwn(PAPEL, k)),
  pay = vm.runInContext('pagaA', contexto),
  concepto = 'Construcción de viviendas',
  MIN = 0.005,
  lleva = (W, quien) => (W.flu[quien] && W.flu[quien].out[concepto]) || 0; // lleva: lo que la casa lleva pagado de obras en el mes, según el motor. Un pago muy chico no queda en la lista de pagos del día, pero acá sí
const rotulo = `semilla ${semilla}${GENTE ? `, ${GENTE} personas` : ''}${SIN.length ? `, sin ${SIN.join(', ')}` : ''}`,
  casa = (W, id) => W.a[id] && W.a[id].k === 'hogar';
// la cuenta de la ficha, tal como está escrita en la pantalla
const FICHA = (() => {
  const fuente = fs.readFileSync(path.join(RAIZ, 'pantalla/tableros.js'), 'utf8'),
    cuenta = fuente.match(/anota\('Cuotas que faltan', ([^]+?)\);\s*anota\('Estado'/),
    formatos = fs.readFileSync(path.join(RAIZ, 'agentes/nombres.js'), 'utf8'),
    formato = formatos.match(/^const cifra = ([^]+?);$/m);
  if (!cuenta || !formato) return null;
  return new Function('cuenta', `const cifra = ${formato[1].replace(/;\s*$/, '')}; return ${cuenta[1]};`);
})();
// el gancho: justo antes de que el motor pague las obras del día, la prueba acomoda la plata de la familia. No cambia el motor: envuelve `avanzanLasObras` solo dentro de esta prueba
let gancho = null;
contexto.__antes = (W, original) => (gancho ? gancho(W, original) : original(W));
vm.runInContext('{ const w0 = avanzanLasObras; avanzanLasObras = function (W) { return globalThis.__antes(W, w0); }; }', contexto);
const puebloBase = pueblo(motor, semilla, { ...(SIN.length ? { sin: SIN } : {}), ...(GENTE ? { gente: GENTE } : {}) }),
  dia = W => {
    W.log = true;
    W.ev = [];
    W.tx = [];
    motor.pasaUnDia(W);
    const eventos = W.ev;
    W.ev = [];
    W.tx = [];
    return eventos;
  };
const suyas = (W, familia) => motor.hogares(W).filter(q => W.a[q].obr && W.a[q].obr.who === familia),
  deja = (W, familia, x) => {
    if (Math.abs(W.a[familia].dep - x) <= 0.01) pay(W, 'gob', familia, 10, 'Prueba: se le da');
    const sobra = W.a[familia].dep - x;
    return sobra > 0 ? pay(W, familia, 'gob', sobra, 'Prueba: se le saca') : pay(W, 'gob', familia, -sobra, 'Prueba: se le da');
  };
// la víspera del primer día en que una familia paga una obra
let vispera = null;
{
  const W = structuredClone(puebloBase);
  for (let i = 0; i < 45 && !vispera; i++) {
    const antes = structuredClone(W),
      eventos = dia(W);
    if (eventos.some(e => e.k === concepto && casa(W, e.f))) vispera = antes;
  }
}
let duro = 0;
const sale = (motivo, codigo = 3) => {
  console.log(`${codigo === 1 ? 'MAL ' : '    '}  ${rotulo}: no se probó, ${motivo}`);
  process.exitCode = codigo;
  if (codigo === 1) duro = 1;
};
if (!FICHA) sale('no se encontró en pantalla/tableros.js la cuenta de «Cuotas que faltan»', 1);
else if (!vispera) sale('en 45 días ninguna familia pagó una obra');
else {
  const candidatas = motor
      .hogares(vispera)
      .filter(
        hogar =>
          vispera.a[hogar].obr &&
          casa(vispera, vispera.a[hogar].obr.who) &&
          vispera.a[vispera.a[hogar].obr.who].np > 0 &&
          suyas(vispera, vispera.a[hogar].obr.who).length === 1 &&
          Number.isInteger(vispera.a[hogar].obr.left)
      )
      .sort(
        (una, otra) => (vispera.a[una].obr.left < 3) - (vispera.a[otra].obr.left < 3) || vispera.a[una].obr.left - vispera.a[otra].obr.left
      ),
    hogar = candidatas[+opciones.obra || 0];
  if (!hogar) sale('ninguna familia paga una sola obra');
  else {
    const familia = vispera.a[hogar].obr.who,
      faltaban = vispera.a[hogar].obr.left,
      seguida = { hogar, familia, faltaban, FAC: 0 };
    // con plata de sobra: los días de pago, la cuota de cada uno y la víspera de cada pago
    const FOTOS = []; /* FAC: qué parte de una casa común es esta obra; sale del primer pago, con el precio de ese momento */
    mideParteDeCasa(seguida);
    const holgada = sigueObra(seguida, { W: vispera, P: [], u: 0 }, () => undefined, 1, FOTOS),
      malR = holgada.P.filter(q => Math.abs(q.u - 1) > 1e-9);
    if (holgada.otra) sale(`la obra de ${familia} cambió de dueño o la familia empezó otra el día ${holgada.otra}`);
    else if (!holgada.fin || !holgada.P.length || malR.length || holgada.P.length !== faltaban) {
      const sinTerminar = holgada.fin ? '' : ', y no se terminó',
        ejemplos = malR
          .slice(0, 3)
          .map(q => `día ${q.d}: pagó ${q.p} y la cuenta daba ${q.c}`)
          .join(', ');
      sale(
        `no se pudo saber cuánto vale la cuota entera de la obra de ${familia} cada mes (${holgada.P.length} pagos para ${faltaban} cuotas${sinTerminar}; ${ejemplos})`,
        holgada.fin ? 3 : 1
      );
    } else compruebaLaObra(seguida, FOTOS, holgada);
  }
}
// justo antes de que se paguen las obras del día, con la familia del caso: le deja la plata que toque, deja pagar y anota
function pagaConGancho(seguida, caso, original) {
  const { hogar, familia, faltaban } = seguida,
    { W, corrida } = caso;
  const obra = W.a[hogar].obr;
  if (!obra || obra.who !== familia) return original(W);
  const copia = structuredClone(W);
  pay(copia, 'gob', familia, 1e5, 'Prueba: se le da');
  const enLaCopia = lleva(copia, familia);
  original(copia);
  const x = lleva(copia, familia) - enLaCopia; /* lo que pagaría hoy con plata de sobra */
  const cierre = () => {
    if (!W.a[hogar].obr && corrida.hoy === undefined) corrida.hoy = (faltaban - corrida.u) * precioDeCuota(W, obra.f) * (seguida.FAC || 1);
  };
  /* lo que quedó sin pagar, al precio del día en que se dio por terminada */ if (!(x > 0)) {
    original(W);
    return cierre();
  }
  if (caso.fotos) caso.fotos.push(null);
  const loQueFalta = corrida.g === null ? caso.falta(corrida.P.length, x, faltaban - corrida.u) : undefined;
  const cre = preparaLaPlata(familia, caso, x, loQueFalta);
  const deudaAntes = W.a[familia].loan + (W.a[familia].card || 0),
    eventosAntes = W.ev.length,
    llevabaAntes = lleva(W, familia);
  original(W);
  if (cre !== null) motor.ponRegla(W, 'cre', cre);
  if (loQueFalta !== undefined && W.a[familia].loan + (W.a[familia].card || 0) > deudaAntes + 1e-9) corrida.cubrio = 1;
  const eventos = W.ev.slice(eventosAntes).filter(e => e.f === familia && e.k === concepto),
    pago = lleva(W, familia) - llevabaAntes;
  if (!(pago > 0)) return cierre();
  anotaElPago(seguida, caso, { obra, eventos, pago, x });
  cierre();
}
// con la cuota menos la falta, y sin crédito si el caso lo dice; o con plata de sobra. Devuelve el crédito que hay que reponer
function preparaLaPlata(familia, caso, x, loQueFalta) {
  const { W, corrida } = caso;
  if (loQueFalta === undefined) {
    if (W.a[familia].dep < x + 1) pay(W, 'gob', familia, x + 1 - W.a[familia].dep + 1, 'Prueba: se le da');
    return null;
  }
  deja(W, familia, Math.max(0, x - loQueFalta));
  corrida.g = x - W.a[familia].dep;
  corrida.x = x;
  corrida.dg = W.day;
  if (caso.cred) return null;
  const cre = W.r.cre;
  motor.ponRegla(W, 'cre', 0);
  return cre;
}
function anotaElPago(seguida, caso, { obra, eventos, pago, x }) {
  const { hogar, faltaban, FAC } = seguida,
    { W, corrida } = caso;
  const obraAhora = W.a[hogar].obr,
    constructora = eventos[0] && W.a[eventos[0].t] && W.px[eventos[0].t] ? eventos[0].t : (obraAhora || obra).f,
    cuota = precioDeCuota(W, constructora) * (FAC || 1),
    debia = (faltaban - corrida.u) * cuota,
    avance = pago / cuota;
  if (FAC && pago > debia + 1e-7) corrida.de_mas.push(`el día ${W.day} pagó ${pago} y debía ${debia}`);
  corrida.u += avance;
  corrida.P.push({ d: W.day, p: pago, x, u: avance, c: cuota, f: constructora });
}
// vive un día y mira la plata. Dentro del día de pago, el gancho corre en medio de `pasaUnDia`: la foto para empezar un caso desde ahí se saca la víspera
function viveElDia(familia, caso) {
  const { W, corrida, fotos } = caso,
    previa = fotos ? structuredClone(W) : null,
    fotosAntes = fotos ? fotos.length : 0,
    pagosAntes = corrida.P.slice(),
    avanceAntes = corrida.u;
  const llevabaHoy = lleva(W, familia),
    cuantosPagos = corrida.P.length;
  dia(W);
  const desvio = Math.abs(motor.revisaLasCuentas(W)),
    pagadoHoy = lleva(W, familia) - llevabaHoy;
  if (!(desvio <= corrida.peor)) {
    corrida.peor = desvio;
    corrida.dpeor = W.day;
  }
  if (fotos && fotos.length > fotosAntes) fotos[fotos.length - 1] = { W: previa, P: pagosAntes, u: avanceAntes };
  for (const id in W.a) {
    const saldo = W.a[id].dep;
    if (typeof saldo === 'number' && !(saldo >= -1e-6) && corrida.rojo.length < 5) corrida.rojo.push(`${id} con ${saldo} el día ${W.day}`);
  }
  return { cuantosPagos, pagadoHoy };
}
// mientras la casa sigue en obra, lo que figura que falta y lo que dice la ficha
function miraLaFicha(seguida, corrida, W) {
  const { hogar, faltaban } = seguida,
    obra = W.a[hogar].obr;
  if (!Number.isFinite(obra.left) || !(obra.left > 0))
    corrida.raro.push(`el día ${W.day} figura que faltan ${obra.left} cuotas y sigue en obra`);
  let txt = '';
  try {
    txt = FICHA(W.a[hogar]);
  } catch (error) {
    txt = 'error: ' + error.message;
  }
  const cuotas = parseInt(txt, 10);
  if (!(cuotas >= 1 && cuotas <= 14) && corrida.cero.length < 3) {
    const resto = (faltaban - corrida.u) * (corrida.P.length ? corrida.P.at(-1).c : 0);
    corrida.cero.push(`el día ${W.day} la ficha dice «${txt}» y sigue en obra (le faltan ${obra.left} cuotas, ${resto} de plata)`);
  }
}
// corre un caso desde `ini` (un pueblo en la víspera de un día de pago). `falta(n, x, d)`: cuánto le falta a la familia en el pago número n (x: lo que tiene que pagar ese día; d: cuotas que debe), o nada si le alcanza
function sigueObra(seguida, ini, falta, cred, fotos) {
  const { hogar, familia, faltaban } = seguida,
    W = structuredClone(ini.W),
    corrida = {
      P: ini.P.slice(),
      u: ini.u,
      fin: 0,
      rojo: [],
      peor: 0,
      tras: 0,
      otra: 0,
      cero: [],
      de_mas: [],
      g: null,
      raro: [],
      cubrio: 0
    },
    caso = { W, corrida, falta, cred, fotos };
  let tope = (faltaban + 4) * 31 + 150,
    quieta = 0,
    post = 0;
  gancho = (otroPueblo, original) => (otroPueblo !== W ? original(otroPueblo) : pagaConGancho(seguida, caso, original));
  for (let i = 0; i < tope; i++) {
    const hay = !!W.a[hogar].obr;
    if (hay && W.a[hogar].obr.who !== familia) {
      corrida.otra = W.day;
      break;
    }
    const { cuantosPagos, pagadoHoy } = viveElDia(familia, caso);
    if (!hay) {
      if (pagadoHoy > 0 && !suyas(W, familia).length) corrida.tras += pagadoHoy;
      if (suyas(W, familia).length || ++post > 35) break;
      continue;
    }
    if (!W.a[hogar].obr) {
      corrida.fin = W.day;
      continue;
    }
    miraLaFicha(seguida, corrida, W);
    if (suyas(W, familia).length > 1) {
      corrida.otra = W.day;
      break;
    }
    if (corrida.g !== null && corrida.P.length > cuantosPagos) quieta = 0;
    else if (corrida.g !== null && ++quieta > 100) {
      corrida.trabada = W.day;
      break;
    }
  }
  gancho = null;
  corrida.cu = corrida.P.length ? corrida.P.at(-1).c : 0;
  corrida.debe = (faltaban - corrida.u) * corrida.cu;
  corrida.left = W.a[hogar].obr ? W.a[hogar].obr.left : 0;
  return corrida;
}
function precioDeCuota(W, constructora) {
  return (motor.COSTO_DE_CASA / 14) * W.px[constructora];
}
function mideParteDeCasa(seguida) {
  const { familia } = seguida,
    copia = structuredClone(vispera);
  gancho = null;
  let x = 0,
    constructora = '';
  contexto.__antes = (W, original) => {
    if (W === copia) {
      pay(copia, 'gob', familia, 1e5, 'Prueba: se le da');
      copia.log = true;
      const cuantos = copia.ev.length;
      original(copia);
      const evento = copia.ev.slice(cuantos).find(e => e.f === familia && e.k === concepto);
      if (evento && W.px[evento.t]) {
        x = evento.x;
        constructora = evento.t;
        seguida.FAC = x / precioDeCuota(copia, constructora);
      }
    } else original(W);
  };
  dia(copia);
  contexto.__antes = (W, original) => (gancho ? gancho(W, original) : original(W));
}
// los casos: en qué día de pago falta, cuánto falta y con crédito o sin él
function armaCasos(conFoto) {
  const POS = [['la primera cuota', 0], ...(conFoto >= 3 ? [['una cuota del medio', conFoto >> 1]] : []), ['la última cuota', conFoto - 1]],
    ABS = opciones.corto
      ? [1e-9, 5e-7, 1.1e-6, 1e-4, 0.003, 0.0051, 1]
      : [1e-9, 1e-8, 1e-7, 5e-7, 9.9e-7, 1.1e-6, 1e-5, 1e-4, 1e-3, 0.003, 0.0049, 0.005, 0.0051, 0.006, 0.01, 0.1, 1],
    REL = opciones.corto
      ? [
          [0.0201, 'el 2,01% de la cuota'],
          [1, 'la cuota entera']
        ]
      : [
          [0.01, 'el 1% de la cuota'],
          [0.0199, 'el 1,99%'],
          [0.02, 'el 2%'],
          [0.0201, 'el 2,01%'],
          [0.5, 'la mitad'],
          [1, 'la cuota entera']
        ],
    FIN = opciones.corto
      ? []
      : [
          [0.006, 'toda menos 0,006'],
          [0.004, 'toda menos 0,004']
        ],
    CRED = new Set([1e-9, 5e-7, 1.1e-6, 1e-4, 0.003, 0.0051, 1, 0.0201]);
  const casos = [];
  for (const [enCual, indice] of POS)
    for (const cred of [0, 1]) {
      for (const loQueFalta of ABS)
        if (!cred || CRED.has(loQueFalta))
          casos.push({ pn: enCual, pi: indice, cred, t: String(loQueFalta).replace('.', ','), f: () => loQueFalta });
      for (const [parte, texto] of REL)
        if (!cred || CRED.has(parte) || parte === 1) casos.push({ pn: enCual, pi: indice, cred, t: texto, f: x => parte * x });
      for (const [resto, texto] of FIN) if (!cred) casos.push({ pn: enCual, pi: indice, cred, t: texto, f: x => x - resto });
    }
  return { POS, casos };
}
// corre un caso y suma lo que dio a la cuenta de todos
function correYSuma(seguida, FOTOS, caso, suma) {
  const { faltaban } = seguida,
    ini = FOTOS[caso.pi],
    corrida = sigueObra(seguida, ini, (i, x) => caso.f(x), caso.cred),
    titulo = `faltó ${caso.t} en ${caso.pn}${caso.cred ? ', con crédito' : ', sin crédito'}`,
    pago = corrida.P.find(p => p.d === corrida.dg),
    falto = corrida.g === null ? '?' : corrida.g.toExponential(3),
    pagadas = `pagó ${corrida.u.toFixed(9)} cuotas de ${faltaban}`,
    det = `faltó de verdad ${falto} de ${corrida.x}; ese día pagó ${pago ? pago.p : 0}; ${corrida.P.length} pagos; ${pagadas}`;
  if (corrida.otra || corrida.g === null) {
    suma.otra++;
    if (opciones.todo)
      console.log(
        `      ${titulo}: no se probó (${corrida.otra ? 'la familia empezó otra obra o cambió el dueño' : 'no llegó el día de pago'})`
      );
    return;
  }
  suma.n++;
  suma.porPos[caso.pn] = (suma.porPos[caso.pn] || 0) + 1;
  suma.peor = Math.max(suma.peor, corrida.peor);
  if (!pago) suma.freno++;
  else if (corrida.cubrio) suma.cubrio++;
  else if (pago.p < corrida.x - 1e-12) suma.corta++;
  anotaSiTermino(corrida, titulo, det, suma);
  anotaLasFallas(corrida, titulo, suma.mal);
  if (opciones.todo) muestraCaso(corrida, titulo, det);
}
function anotaSiTermino(corrida, titulo, det, suma) {
  const { mal } = suma;
  if (!corrida.fin) {
    const traba = corrida.trabada
      ? ` (100 días sin un pago, con la familia con plata; figura que faltan ${corrida.left} cuotas, debe ${corrida.debe})`
      : '';
    mal.fin.push(`${titulo}: no se terminó${traba}; ${det}`);
    return;
  }
  suma.vistos++;
  const hoy = corrida.hoy === undefined ? NaN : corrida.hoy;
  if (corrida.debe > suma.maxViejo) {
    suma.maxViejo = corrida.debe;
    suma.cualViejo = titulo;
  }
  if (corrida.P.length && corrida.fin > corrida.P.at(-1).d) suma.sinPago++;
  if (hoy > suma.maxDebe) {
    suma.maxDebe = hoy;
    suma.cualDebe = titulo;
  }
  suma.minDebe = Math.min(suma.minDebe, corrida.debe);
  if (!(hoy <= MIN + 1e-9)) {
    const ultimoDia = corrida.P.length ? corrida.P.at(-1).d : 0,
      alUltimo = `${corrida.debe.toFixed(6)} al precio del último pago, el día ${ultimoDia}`;
    mal.precio.push(
      `${titulo}: se dio por terminada el día ${corrida.fin} debiendo ${hoy.toFixed(6)} al precio de ese día (${alUltimo}); ${det}`
    );
  }
  if (corrida.debe < -1e-6 || corrida.tras || corrida.de_mas.length) {
    const despues = corrida.tras ? `, y después de terminada pagó ${corrida.tras}` : '',
      primero = corrida.de_mas.length ? ' · ' + corrida.de_mas[0] : '';
    mal.mas.push(`${titulo}: pagó de más: ${(-corrida.debe).toFixed(6)}${despues}${primero}; ${det}`);
  }
}
function anotaLasFallas(corrida, titulo, mal) {
  if (corrida.rojo.length || !(corrida.peor < 1e-6) || corrida.raro.length) {
    const noCierra = corrida.peor < 1e-6 ? [] : [`la plata no cierra: ${corrida.peor} el día ${corrida.dpeor}`];
    mal.rojo.push(`${titulo}: ${[...corrida.rojo, ...corrida.raro.slice(0, 2), ...noCierra].join(' · ')}`);
  }
  if (corrida.cero.length) mal.ficha.push(`${titulo}: ${corrida.cero[0]}`);
}
function muestraCaso(corrida, titulo, det) {
  let comoTermino = 'no terminó';
  if (corrida.fin) {
    const hoy = (corrida.hoy === undefined ? NaN : corrida.hoy).toExponential(2);
    comoTermino = `terminó el día ${corrida.fin} debiendo ${hoy} (${corrida.debe.toExponential(2)} al precio del último pago)`;
  }
  console.log(`      ${titulo}: ${comoTermino}; ${det}`);
}
function compruebaLaObra(seguida, FOTOS, holgada) {
  const { hogar, familia, faltaban } = seguida,
    { POS, casos } = armaCasos(FOTOS.length);
  const suma = {
    mal: { fin: [], precio: [], mas: [], rojo: [], ficha: [] },
    n: 0,
    otra: 0,
    corta: 0,
    freno: 0,
    cubrio: 0,
    peor: 0,
    maxDebe: 0,
    cualDebe: '',
    minDebe: 0,
    vistos: 0,
    porPos: {},
    maxViejo: 0,
    cualViejo: '',
    sinPago: 0
  };
  for (const caso of casos) correYSuma(seguida, FOTOS, caso, suma);
  const encabezado = `${rotulo}, obra de ${familia} en ${hogar} (${faltaban} cuotas, de unos ${holgada.P[0].p.toFixed(0)})`;
  if (!suma.n || !suma.corta) {
    const porque = suma.n ? 'en ningún caso la familia llegó a pagar menos que la cuota' : 'ningún caso se pudo seguir';
    sale(`${porque} (${suma.otra} casos donde la familia empezó otra obra)`);
    return;
  }
  muestraResultados(encabezado, POS, suma);
  compruebaLaCuenta(encabezado, holgada.P.at(-1).c);
}
function muestraResultados(encabezado, POS, suma) {
  const { mal, n, otra, corta, freno, cubrio, peor, maxDebe, cualDebe, minDebe, vistos, porPos, maxViejo, cualViejo, sinPago } = suma,
    porLugar = POS.map(p => `${p[0]}: ${porPos[p[0]] || 0}`).join(', '),
    sinProbar = otra ? `; ${otra} casos sin probar porque la familia empezó otra obra` : '',
    veces = `${corta} veces pagó menos que la cuota, ${freno} no pagó ese día y ${cubrio} lo cubrió con crédito`;
  prueba.ve(
    !mal.fin.length,
    `${encabezado}: la obra se termina en los ${n} casos (${porLugar}; faltas de 1e-9 a la cuota entera; ${veces}${sinProbar})${muestraAlgunos(mal.fin)}`
  );
  const cual = cualDebe ? ` (${cualDebe})` : '';
  prueba.ve(
    vistos > 0 && !mal.precio.length,
    `${encabezado}: al terminar, lo que quedó sin pagar nunca pasa del pago más chico (${MIN}): contado al precio del día en que se dio por terminada, lo más que quedó debiendo fue ${maxDebe.toFixed(6)}${cual}${muestraAlgunos(mal.precio)}`
  );
  const cualAntes = cualViejo ? ` (${cualViejo})` : '';
  console.log(
    `      ${encabezado}: como dato, contado al precio del último pago lo más que quedó debiendo fue ${maxViejo.toFixed(6)}${cualAntes}; ${sinPago} obras se dieron por terminadas un mes después del último pago, sin pagar ese resto, porque con el precio nuevo ya era menos que ${MIN}`
  );
  prueba.ve(
    vistos > 0 && !mal.mas.length,
    `${encabezado}: nunca se paga de más ni después de terminada (lo más que se pasó: ${(-minDebe).toExponential(1)})${muestraAlgunos(mal.mas)}`
  );
  prueba.ve(
    !mal.rojo.length,
    `${encabezado}: ninguna cuenta bajo cero y la plata cierra todos los días (peor desvío ${peor.toExponential(1)})${muestraAlgunos(mal.rojo)}`
  );
  prueba.ve(
    !mal.ficha.length,
    `${encabezado}: mientras sigue en obra, la ficha dice de 1 a 14 cuotas, nunca «0 de 14»${muestraAlgunos(mal.ficha)}`
  );
}
function muestraAlgunos(lista) {
  return lista.length ? ' · ' + lista.slice(0, 4).join(' · ') + (lista.length > 4 ? ` · y ${lista.length - 4} más` : '') : '';
}
// la cuenta de la ficha, con lo mínimo que puede quedar por pagar
function compruebaLaCuenta(encabezado, cuota) {
  const lee = cuotas => {
      try {
        return FICHA({ obr: { left: cuotas } });
      } catch (error) {
        return 'error: ' + error.message;
      }
    },
    poco = (1.01 * MIN) / cuota,
    dicho = lee(poco),
    sinTecho = new Function(
      'a',
      FICHA.toString().match(/return ([^]+);\s*}$/)
        ? 'const cifra = x => Math.abs(x) < .5 ? 0 : Math.round(x); return cifra(a.obr.left) + " de 14";'
        : 'return ""'
    );
  prueba.ve(
    parseInt(dicho, 10) === 1 && parseInt(lee(2), 10) === 2 && parseInt(lee(2.4), 10) === 3 && parseInt(lee(14), 10) === 14,
    `${encabezado}: con lo mínimo que puede quedar por pagar sin que la casa se dé por terminada (${(poco * cuota).toFixed(5)}, ${poco.toExponential(1)} de cuota) la ficha dice «${dicho}»; con 2 cuotas, «${lee(2)}»; con 2,4, «${lee(2.4)}»`
  );
  prueba.ve(
    parseInt(sinTecho({ obr: { left: poco } }), 10) === 0 && !(0.006 <= MIN + 1e-9),
    '(control) si la ficha redondeara al más cercano diría «0 de 14» con ese resto, y la prueba lo vería; también una obra dada por terminada debiendo 0,006'
  );
}
{
  const sinProbar = process.exitCode === 3;
  prueba.fin();
  if (duro) process.exitCode = 1;
  else if (sinProbar && !process.exitCode) process.exitCode = 3;
}

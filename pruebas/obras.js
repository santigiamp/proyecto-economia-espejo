/* Economía Espejo · la cuota de una obra no deja a nadie con la cuenta bajo cero, y una obra avanza solo lo que se pagó.
   Lo que tiene que cumplir: una familia que paga la construcción de una casa («Construcción de viviendas») nunca queda debiendo en su cuenta por esa cuota,
   tenga mucho, poco o casi justo lo que hace falta, con crédito o sin él. Y la plata sigue cerrando.
   Si paga un poco menos que la cuota (le alcanza para el 98% o más), la obra avanza solo esa parte (así lo decidió el dueño: «nada sale de la nada»):
   la casa se termina recién cuando se pagó su precio entero, ni una cuota menos ni una de más, tampoco si lo que faltó fue en la última. Y se termina: lo que faltó se paga y la obra no queda a medio hacer para siempre.
   Esto se sigue hasta el final de una obra: cada pago se mide en cuotas (lo pagado sobre lo que valía la cuota entera ese día, que cambia con el precio de la constructora) y tienen que sumar justo las que faltaban.
   Cómo se prueba: se lleva el pueblo hasta la víspera del día en que se pagan las obras; a cada familia que paga una se la deja con una parte de la cuota
   (de 0% a 102%, más fino cerca del 100%), se hace correr ese día y se mira cómo quedó. La plata se le saca o se le da con un pago (`pagaA`) contra el Estado, no tocando el número.
   Uso: node pruebas/obras.js [semilla] [--gente 400] [--sin taller,super] [--todo, para ver cada familia y cada pago] [--corto: sin seguir la obra hasta el final]
        ... --solo "le faltó 0,0001 el primer mes"   un solo caso de la obra seguida hasta el final, con cada pago */
'use strict';
const vm = require('vm'),
  { abre, pueblo, juez } = require('./carga.js'),
  prueba = juez('Obras'),
  ARG = process.argv.slice(2),
  pos = [],
  opciones = {};
for (let i = 0; i < ARG.length; i++)
  if (['--gente', '--sin', '--solo'].includes(ARG[i])) opciones[ARG[i].slice(2)] = ARG[++i];
  else if (ARG[i].startsWith('--')) opciones[ARG[i].slice(2)] = 1;
  else pos.push(ARG[i]);
const semilla = +(pos[0] || 7),
  GENTE = +opciones.gente || 0,
  { M: motor, c: contexto } = abre(semilla),
  PAPEL = vm.runInContext('PAPEL', contexto),
  SIN = (opciones.sin || '').split(',').filter(k => Object.hasOwn(PAPEL, k)),
  pay = vm.runInContext('pagaA', contexto),
  concepto = 'Construcción de viviendas';
const rotulo = `semilla ${semilla}${GENTE ? `, ${GENTE} personas` : ''}${SIN.length ? `, sin ${SIN.join(', ')}` : ''}`,
  conDos = x => x.toFixed(2),
  comoPorciento = x => (x * 100).toFixed(1) + '%';
const puebloBase = pueblo(motor, semilla, { ...(SIN.length ? { sin: SIN } : {}), ...(GENTE ? { gente: GENTE } : {}) }),
  casa = (W, id) => W.a[id] && W.a[id].k === 'hogar',
  pagos = (eventos, familia) => motor.sumaDe(eventos.filter(e => e.f === familia && e.k === concepto).map(e => e.x));
const dia = W => {
    W.log = true;
    W.ev = [];
    W.tx = [];
    motor.pasaUnDia(W);
    const eventos = W.ev;
    W.ev = [];
    W.tx = [];
    return eventos;
  },
  deja = (W, familia, x) => {
    const sobra = W.a[familia].dep - x;
    return sobra > 0 ? pay(W, familia, 'gob', sobra, 'Prueba: se le saca') : pay(W, 'gob', familia, -sobra, 'Prueba: se le da');
  };
const suyas = (W, familia) => motor.hogares(W).filter(q => W.a[q].obr && W.a[q].obr.who === familia);
const QUIETA = 100; // si pasan tantos días sin un pago, con la familia con plata y sin terminar, la obra quedó trabada
// cada caso dice cuánto paga la familia en el pago número i (x: lo que tendría que pagar ese día; debe: cuánto falta para completar la obra, en cuotas), o nada para dejarla con plata de sobra
const CASOS = {
  'siempre con la plata': () => undefined,
  'le faltó 1% el primer mes': (i, x) => (i ? undefined : 0.99 * x),
  'le alcanzó justo para el 98% el primer mes': (i, x) => (i ? undefined : 0.98 * x * (1 + 1e-12)),
  'le faltó 1% tres meses seguidos': (i, x, debe) => (i < 3 && debe >= 1 - 1e-9 ? 0.99 * x : undefined),
  'le faltó 1% en la última cuota': (i, x, debe) => (Math.abs(debe - 1) < 1e-9 ? 0.99 * x : undefined),
  'le faltó 0,0001 el primer mes': (i, x) => (i ? undefined : x - 1e-4),
  'le faltó 0,003 en la última cuota': (i, x, debe) => (Math.abs(debe - 1) < 1e-9 ? x - 0.003 : undefined),
  'le faltó medio redondeo (1e-10) el primer mes': (i, x) => (i ? undefined : x - 1e-10)
};
// los primeros renglones de una lista de fallas, y cuántas más hay
function muestraAlgunos(lista) {
  return lista.length ? ' · ' + lista.slice(0, 4).join(' · ') + (lista.length > 4 ? ` · y ${lista.length - 4} más` : '') : '';
}
// la víspera del día en que una familia paga una obra
let vispera = null;
{
  const W = structuredClone(puebloBase);
  for (let i = 0; i < 45 && !vispera; i++) {
    const antes = structuredClone(W),
      eventos = dia(W);
    if (eventos.some(e => e.k === concepto && casa(W, e.f))) vispera = antes;
  }
}
if (!vispera) {
  console.log(`      ${rotulo}: no se probó, en 45 días ninguna familia pagó una obra`);
  process.exitCode = 3;
} else {
  const paga = [
      ...new Set(
        motor
          .hogares(vispera)
          .filter(hogar => vispera.a[hogar].obr && casa(vispera, vispera.a[hogar].obr.who) && vispera.a[vispera.a[hogar].obr.who].np > 0)
          .map(h => vispera.a[h].obr.who)
      )
    ],
    GRUESO = [...Array(10).keys()].map(i => i * 0.1),
    FINO = [...Array(15).keys()].map(i => 0.95 + i * 0.005),
    PARTES = [...GRUESO, ...FINO];
  let rojo = [],
    peor = 0,
    filo = 0,
    menos = 0,
    minP = 1,
    freno = 0,
    entera = 0,
    probados = 0,
    usadas = 0,
    regalo = [],
    medidas = 0;
  const falta = (W, familia) => motor.sumaDe(suyas(W, familia).map(h => W.a[h].obr.left));
  for (const familia of paga) {
    const holgada = structuredClone(vispera);
    pay(holgada, 'gob', familia, 1e5, 'Prueba: se le da');
    const x = pagos(dia(holgada), familia);
    if (!(x > 0)) continue;
    usadas++;
    const una = suyas(vispera, familia).length === 1 && vispera.a[suyas(vispera, familia)[0]].obr.left >= 1,
      debian = falta(vispera, familia);
    /* una: paga una sola obra, y entonces se sabe cuánto avanzó */ let tanda = { filo: 0, menos: 0, freno: 0, entera: 0, min: Infinity };
    for (const cred of [1, 0])
      for (const parte of PARTES) {
        const W = structuredClone(vispera);
        if (!cred) motor.ponRegla(W, 'cre', 0);
        deja(W, familia, parte * x);
        const desvioAntes = Math.abs(motor.revisaLasCuentas(W)),
          eventos = dia(W),
          pago = pagos(eventos, familia),
          cuenta = W.a[familia];
        probados++;
        peor = Math.max(peor, desvioAntes, Math.abs(motor.revisaLasCuentas(W)));
        tanda.min = Math.min(tanda.min, cuenta.dep);
        for (const id in W.a)
          if (W.a[id].dep < -1e-9)
            rojo.push(
              `${id} con ${W.a[id].dep.toFixed(4)} el día ${W.day}, cuando ${familia} tenía el ${comoPorciento(parte)} de una cuota de ${conDos(x)}${cred ? '' : ' y no había crédito'}${pago ? ` y pagó ${conDos(pago)}` : ''}`
            );
        if (una) {
          const avance = debian - falta(W, familia);
          medidas++;
          if (Math.abs(avance - Math.min(1, pago / x)) > 1e-9)
            regalo.push(
              `${familia} pagó ${conDos(pago)} de una cuota de ${conDos(x)} (${((pago / x) * 100).toFixed(3)}%) y la obra avanzó ${avance.toFixed(6)} de cuota${cred ? '' : ', sin crédito'}`
            );
        }
        if (!pago) {
          freno++;
          tanda.freno++;
        } else if (pago < x * (1 - 1e-9)) {
          menos++;
          tanda.menos++;
          minP = Math.min(minP, pago / x);
        } else {
          entera++;
          tanda.entera++;
        }
        if (pago && cuenta.dep < 0.02 * x) {
          filo++;
          tanda.filo++;
        }
      }
    if (opciones.todo)
      console.log(
        `      ${familia}, cuota de ${conDos(x)}: en ${2 * PARTES.length} pruebas pagó entera ${tanda.entera}, menos que la cuota ${tanda.menos}, no pagó ${tanda.freno}; quedó casi sin nada después de pagar ${tanda.filo} veces; lo mínimo en su cuenta fue ${tanda.min.toFixed(4)}`
      );
  }
  if (!usadas || !filo) {
    console.log(
      `      ${rotulo}: no se probó, ${usadas ? 'ninguna familia quedó al filo de la cuota' : 'ninguna familia pagó su obra ese día'}`
    );
    process.exitCode = 3;
  } else {
    const quienesPagan = usadas === 1 ? 'familia paga' : 'familias pagan';
    prueba.ve(
      !rojo.length,
      `${rotulo}: ${usadas} ${quienesPagan} una obra el día ${vispera.day + 1}; con cada una en ${2 * PARTES.length} situaciones (de 0% a 102% de la cuota, con crédito y sin él), ninguna cuenta queda bajo cero (${probados} días probados: pagó la cuota entera ${entera} veces, no pagó ${freno} y quedó casi sin nada después de pagar ${filo})${muestraAlgunos(rojo)}`
    );
    prueba.ve(peor < 1e-6, `${rotulo}: la plata cierra en todas (peor desvío ${peor.toExponential(1)})`);
    if (!medidas || !menos) {
      console.log(
        `      ${rotulo}: no se probó cuánto avanza la obra con una cuota pagada a medias: ${medidas ? 'ninguna familia pagó menos que la cuota entera' : 'ninguna familia paga una sola obra'}; se mira abajo, siguiendo una obra hasta el final`
      );
    } else
      prueba.ve(
        !regalo.length,
        `${rotulo}: la obra avanza solo lo que se pagó: en ${medidas} días medidos, ${menos} veces se pagó menos que la cuota entera (lo menos, el ${comoPorciento(minP)}) y la obra avanzó esa misma parte; con la cuota entera avanzó una cuota, y sin pago, nada${muestraAlgunos(regalo)}`
      );
    if (!opciones.corto) hastaElFinal();
    {
      const W = structuredClone(vispera),
        familia = paga[0],
        copia = structuredClone(vispera);
      W.a[familia].dep = -5;
      const mal = Object.keys(W.a).some(id => W.a[id].dep < -1e-9);
      copia.a[familia].dep -= 5;
      prueba.ve(
        mal && Math.abs(motor.revisaLasCuentas(copia)) > 1,
        '(control) si una cuenta quedara bajo cero o la plata no cerrara, la prueba lo vería'
      );
    }
  }
}
// ───────── una obra seguida hasta que se termina ─────────
// Se elige una familia que paga una sola obra, la que menos cuotas le faltan. Cada día en que toca pagar se mide primero, en una copia donde a la familia le sobra plata, cuánto vale ese día la cuota entera;
// después, en el pueblo de verdad, se la deja con lo que diga el caso (sin crédito ese día, para que no lo cubra un préstamo) y se anota lo que pagó. Fuera de esos días la familia tiene plata de sobra para seguir pagando.
function hastaElFinal() {
  const hogar = eligeObra();
  if (!hogar) {
    console.log(`      ${rotulo}: no se siguió ninguna obra hasta el final: ninguna familia paga una sola obra`);
    process.exitCode = 3;
    return;
  }
  const familia = vispera.a[hogar].obr.who,
    faltaban = vispera.a[hogar].obr.left,
    TOPE = (faltaban + 4) * 31 + 400,
    // la cuota entera de un día sale del precio de la constructora ese día; FAC: qué parte de una casa común es esta obra. Con el caso «siempre con la plata» se comprueba que esa cuenta da la cuota de cada mes
    FAC = parteDeCasa(hogar, familia),
    obra = { hogar, familia, faltaban, TOPE, FAC };
  if (opciones.solo && !CASOS[opciones.solo]) {
    console.log('Casos: ' + Object.keys(CASOS).join(' · '));
    return;
  }
  const diasDePago = buscaDiasDePago(obra);
  if (!diasDePago) return;
  let visto = 0;
  for (const nombre of opciones.solo ? [opciones.solo] : Object.keys(CASOS)) if (compruebaCaso(obra, diasDePago, nombre)) visto++;
  if (!visto) return;
  const ficticia = { u: faltaban - 0.01, fin: 1 };
  prueba.ve(
    !(Math.abs(ficticia.u - faltaban) < 1e-6),
    '(control) si una obra se diera por terminada con 1% de una cuota sin pagar, la prueba lo vería'
  );
}
// la casa de la obra que se va a seguir: la que menos cuotas le faltan entre las familias que pagan una sola
function eligeObra() {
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
    .sort((a, b) => vispera.a[a].obr.left - vispera.a[b].obr.left);
  return candidatas[0];
}
function precioDeCuota(W, constructora) {
  return (motor.COSTO_DE_CASA / 14) * W.px[constructora];
}
function parteDeCasa(hogar, familia) {
  const copia = structuredClone(vispera),
    constructora = copia.a[hogar].obr.f;
  pay(copia, 'gob', familia, 1e5, 'Prueba: se le da');
  return pagos(dia(copia), familia) / precioDeCuota(copia, constructora);
}
// lo que pagaría hoy con plata de sobra: la cuota entera, o lo que falte si es menos
function cuotaEnteraHoy(W, familia) {
  const copia = structuredClone(W);
  pay(copia, 'gob', familia, 1e5, 'Prueba: se le da');
  return pagos(dia(copia), familia);
}
// plata para seguir pagando, sin hacerla tan rica que empiece otra obra
function llena(W, familia, cuota) {
  if (W.a[familia].dep < 3 * cuota) pay(W, 'gob', familia, 3 * cuota, 'Prueba: se le da');
}
// Con cuánta plata tiene que amanecer la familia para pagar ese día justo `objetivo`, menos que la cuota `x`. Ese mismo día, antes de la obra, puede gastar en otras cosas: se busca en copias, sin crédito, una plata con la que pague una parte, y de ahí sale cuánto gasta antes
function paraPagar(W, familia, x, objetivo) {
  const con = y => {
    const copia = structuredClone(W);
    motor.ponRegla(copia, 'cre', 0);
    deja(copia, familia, y);
    return pagos(dia(copia), familia);
  };
  for (const primera of [
    objetivo,
    ...[...Array(50).keys()].flatMap(j => [x * (0.99 + 0.02 * j), x * (0.97 - 0.02 * j)]).filter(y => y >= 0)
  ]) {
    /* hacia arriba por si antes gasta, hacia abajo por si antes cobra */ let pago = con(primera),
      y = primera;
    if (!(pago > 0 && pago < x * (1 - 1e-13))) continue;
    for (let i = 0; i < 6 && Math.abs(pago - objetivo) > 1e-12 * x; i++) {
      const otraPlata = y + (objetivo - pago),
        otroPago = con(otraPlata);
      if (!(otroPago > 0)) break;
      y = otraPlata;
      pago = otroPago;
    }
    /* lo que gasta antes cambia un poco con lo que tiene: se afina */ return y;
  }
  return null;
}
// antes del día: deja a la familia con lo que pida el caso, o con plata de sobra. Devuelve la cuota entera de hoy (0 si no se midió) y el crédito que hay que reponer
function acomodaLaPlata(obra, caso, W, cuota) {
  const { familia, faltaban } = obra,
    { cuanto, diasDePago, corrida } = caso;
  let x = 0;
  if (diasDePago && (diasDePago.has(W.day + 1) || (W.day >= diasDePago.ult && faltaban - corrida.u >= 1 - 1e-9)))
    x = cuotaEnteraHoy(W, familia);
  const pedido = x > 0 ? cuanto(corrida.P.length, x, faltaban - corrida.u) : undefined,
    y = pedido !== undefined ? paraPagar(W, familia, x, pedido) : null;
  if (pedido !== undefined) {
    corrida.corto = W.day + 1;
    if (y === null) corrida.nopude++;
  }
  if (y === null) {
    llena(W, familia, cuota);
    return { x, cre: null };
  }
  const cre = W.r.cre;
  motor.ponRegla(W, 'cre', 0);
  deja(W, familia, y);
  return { x, cre };
}
function miraCuentas(corrida, W) {
  const desvio = Math.abs(motor.revisaLasCuentas(W));
  if (desvio > corrida.peor) corrida.peor = desvio;
  for (const id in W.a)
    if (W.a[id].dep < -1e-6 && corrida.rojo.length < 5) corrida.rojo.push(`${id} con ${W.a[id].dep.toFixed(6)} el día ${W.day}`);
}
// corre un caso. `diasDePago`: los días en que la obra se paga, que son los mismos en todos los casos (salen del caso «siempre con la plata»); la copia se hace solo esos días y, pasado el último, mientras falte una cuota entera o más
function sigueObra(obra, cuanto, diasDePago) {
  const { hogar, familia, TOPE, FAC } = obra,
    W = structuredClone(vispera),
    pagados = [],
    corrida = { P: pagados, fin: 0, rojo: [], peor: 0, tras: 0, otra: 0, u: 0, nopude: 0, corto: 0 },
    caso = { cuanto, diasDePago, corrida };
  let ref = null;
  for (let i = 0; i < TOPE; i++) {
    const hay = !!W.a[hogar].obr;
    let x = 0,
      cre = null;
    const constructora = hay ? W.a[hogar].obr.f : '',
      cuota = hay ? precioDeCuota(W, constructora) * FAC : 0;
    if (hay && W.a[hogar].obr.who !== familia) {
      corrida.otra = W.day;
      break;
    }
    if (hay) ({ x, cre } = acomodaLaPlata(obra, caso, W, cuota));
    const pago = pagos(dia(W), familia);
    if (cre !== null) motor.ponRegla(W, 'cre', cre);
    miraCuentas(corrida, W);
    if (pago > 0 && !hay) corrida.tras += pago;
    if (pago > 0 && hay) {
      const precioHoy = precioDeCuota(W, W.a[hogar].obr ? W.a[hogar].obr.f : constructora) * FAC /* el precio del día, ya corrido */,
        avance = pago / precioHoy;
      corrida.u += avance;
      pagados.push({ d: W.day, p: pago, x, u: avance, c: precioHoy });
    }
    if (hay && !W.a[hogar].obr) {
      corrida.fin = W.day;
      ref = ref || i;
    }
    if (corrida.fin && i > ref + 62) break;
    if (!corrida.fin && pagados.length && W.day - Math.max(pagados.at(-1).d, corrida.corto) > QUIETA) {
      corrida.trabada = W.day;
      break;
    }
    if (suyas(W, familia).length > (W.a[hogar].obr ? 1 : 0)) {
      corrida.otra = W.day;
      break;
    }
  }
  corrida.left = W.a[hogar].obr ? W.a[hogar].obr.left : 0;
  corrida.tot = motor.sumaDe(pagados.map(q => q.p));
  return corrida;
}
// con plata de sobra: los días en que se paga, comprobando que la cuota de cada mes sale bien. Nada si no se pudo
function buscaDiasDePago(obra) {
  const { familia } = obra,
    corrida = sigueObra(obra, CASOS['siempre con la plata'], null),
    malas = corrida.P.filter(q => Math.abs(q.u - 1) > 1e-9);
  if (corrida.otra) {
    console.log(
      `      ${rotulo}: no se siguió la obra de ${familia} hasta el final: el día ${corrida.otra} cambió de dueño o la familia empezó otra`
    );
    process.exitCode = 3;
    return null;
  }
  if (!corrida.P.length || malas.length) {
    console.log(
      `      ${rotulo}: no se siguió la obra de ${familia} hasta el final: no se pudo saber cuánto vale la cuota entera cada mes (${malas
        .slice(0, 3)
        .map(q => `día ${q.d}: pagó ${q.p.toFixed(4)} y la cuenta daba ${q.c.toFixed(4)}`)
        .join(', ')})`
    );
    process.exitCode = 3;
    return null;
  }
  const diasDePago = new Set(corrida.P.map(q => q.d));
  diasDePago.ult = Math.max(...diasDePago);
  return diasDePago;
}
// corre un caso y lo comprueba. Contesta si se pudo probar
function compruebaCaso(obra, diasDePago, nombre) {
  const { hogar, familia, faltaban } = obra,
    corrida = sigueObra(obra, CASOS[nombre], diasDePago),
    titulo = `${rotulo}, obra de ${familia} en ${hogar} (le faltaban ${faltaban} cuotas), ${nombre}`,
    corta = corrida.P.filter(q => q.u < 1 - 1e-12).length,
    det = corrida.P.map(
      pago => `día ${pago.d}: ${pago.p.toFixed(4)} (${(pago.u * 100).toFixed(5)}% de una cuota de ${pago.c.toFixed(4)})`
    ).join(', ');
  if (corrida.otra) {
    console.log(`      ${titulo}: no se probó, el día ${corrida.otra} la obra cambió de dueño o la familia empezó otra`);
    process.exitCode = 3;
    return false;
  }
  if (opciones.todo || opciones.solo) console.log(`      ${titulo}: ${det}`);
  if (nombre !== 'siempre con la plata' && !/redondeo/.test(nombre) && !corta) {
    const sinPlata = corrida.nopude ? ` (${corrida.nopude} veces no se encontró con cuánta plata dejarla)` : '';
    console.log(`      ${titulo}: no se probó, nunca llegó a pagar menos que la cuota${sinPlata} (${det})`);
    process.exitCode = 3;
    return false;
  }
  if (!corrida.fin && !corrida.trabada) {
    console.log(
      `      ${titulo}: no se probó, en ${obra.TOPE} días no llegó a terminarse y seguía pagando (${corrida.u.toFixed(6)} cuotas de ${faltaban})`
    );
    process.exitCode = 3;
    return false;
  }
  const comoTermino = corrida.fin
    ? ` (el día ${corrida.fin}, con ${corrida.P.length} pagos, ${corta} por menos que la cuota)`
    : cuentaLaTraba(corrida, faltaban);
  prueba.ve(corrida.fin > 0, `${titulo}: la obra se termina${comoTermino}`);
  if (corrida.fin) compruebaLoPagado(titulo, corrida, faltaban);
  prueba.ve(
    !corrida.rojo.length && corrida.peor < 1e-6,
    `${titulo}: ninguna cuenta bajo cero y la plata cierra todos los días (peor desvío ${corrida.peor.toExponential(1)})${corrida.rojo.length ? ' · ' + corrida.rojo.join(' · ') : ''}`
  );
  return true;
}
function cuentaLaTraba(corrida, faltaban) {
  const pagadas = corrida.u.toFixed(9),
    resto = ((faltaban - corrida.u) * (corrida.P.length ? corrida.P.at(-1).c : 0)).toFixed(6),
    ultimoDia = corrida.P.length ? corrida.P.at(-1).d : 0;
  return `: quedó trabada: pasaron ${QUIETA} días sin un pago, con la familia con plata de sobra; pagó ${pagadas} cuotas de ${faltaban}, le falta pagar ${resto} (figura que faltan ${corrida.left} cuotas) y ya no paga nada: el último pago fue el día ${ultimoDia}, de ${corrida.P.length}`;
}
function compruebaLoPagado(titulo, corrida, faltaban) {
  const justo = corrida.u - faltaban < 1e-6 && (faltaban - corrida.u) * corrida.P.at(-1).c < 0.0065 && !corrida.tras,
    pagadas = `${corrida.u.toFixed(9)} cuotas de ${faltaban} (${conDos(corrida.tot)} en total)`,
    despues = corrida.tras ? `; después de terminada siguió pagando ${conDos(corrida.tras)}` : '';
  let debiendo = '';
  if (corrida.fin && corrida.u < faltaban - 1e-6) {
    const resto = ((faltaban - corrida.u) * corrida.P.at(-1).c).toFixed(4);
    debiendo = `; se dio por terminada debiendo ${resto} (se acepta hasta medio centavo, que es lo mínimo que se puede pagar)`;
  }
  prueba.ve(justo, `${titulo}: pagó justo su precio, ni menos ni más: ${pagadas}${despues}${debiendo}`);
}
{
  const sinProbar = process.exitCode === 3;
  prueba.fin();
  if (sinProbar && !process.exitCode) process.exitCode = 3;
}

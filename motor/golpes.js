/* Economía Espejo · Lo que se puede provocar desde el mapa, y lo que el motor le muestra al resto del juego. */
'use strict';

// ───────── lo que se puede hacer tocando el mapa ─────────
const headPrice = W => HEAD * W.pc[12] * 0.62;
function cattle(W, who, how, n) {
  // el rodeo de la estancia o de la cooperativa: 'muere' (n cabezas), 'peste' (n %), 'compra' afuera, 'vende' afuera
  const a = W.a[who],
    h = W.herd[who];
  if (h === undefined || !(n > 0)) return 0;
  let k = 0;
  if (how === 'muere' || how === 'peste') {
    k = Math.min(h, how === 'peste' ? (h * n) / 100 : n);
    W.herd[who] -= k;
    news(
      W,
      who,
      how === 'peste'
        ? `Una enfermedad mató ${Math.round(k)} animales de ${a.n}.`
        : `${k < 1.5 ? 'Murió una vaca' : `Murieron ${Math.round(k)} vacas`} de ${a.n}.`,
      'mal'
    );
  } else if (how === 'compra') {
    const p = headPrice(W) * 1.1,
      x = dolaresParaImportar(W, Math.min(n * p, a.dep * 0.9));
    k = x / p;
    if (k < 0.5) return 0;
    W.imp += pay(W, who, 'ext', x, 'Compra de hacienda afuera');
    W.herd[who] += k;
    news(W, who, `${a.n} trajo ${Math.round(k)} animales de afuera.`, '');
  } else {
    k = Math.min(h, n);
    if (k < 0.5) return 0;
    W.exp += pay(W, 'ext', who, k * headPrice(W) * 0.9, 'Venta de hacienda afuera');
    W.herd[who] -= k;
    news(W, who, `${a.n} vendió ${Math.round(k)} animales afuera.`, '');
  }
  return k;
}
function assign(W, p, e) {
  // una persona pasa a trabajar en otro lugar, con lo que ahí se paga
  if (!p || !W.a[e] || W.a[e].shut || e === 'igl' || p.fijo || p.job === 'igl' || p.job === e || p.age < 18 || p.pos === 'Intendente')
    return false;
  if (p.t !== 'activo') p.t = 'activo';
  p.sick = p.sick || 0;
  const a = W.a[e];
  ocupaElPuesto(W, e, p, Math.max(HIRE[e][0] * (0.78 + (0.5 * p.edu) / 100) * subaDeSueldos(W, e), W.r.min * W.gIdx));
  if (a.op) a.op--;
  else if (STEADY.includes(e)) a.n0++;
  crafts(W);
  return true;
}
// Todos arrancan igual: se reparte lo acumulado y cada persona queda con el mismo patrimonio. No cambia quién es cada una: edad, familia, casa donde vive, oficio, estudios, empleo y gustos.
function level(W, all) {
  // all: además de la plata y las deudas, se reparten las empresas y cada hogar pasa a ser dueño de la casa donde vive
  const l = hogaresHabitados(W),
    ppl = sum(l.map(h => W.a[h].np));
  if (!ppl) return false;
  if (all) {
    for (const f in W.own) {
      const o = W.own[f],
        t = sum(hogares(W).map(h => o[h] || 0));
      if (!t) continue;
      for (const h of hogares(W)) delete o[h];
      for (const h of l) o[h] = (t * W.a[h].np) / ppl;
    }
    for (const h of hogares(W)) {
      const c = W.a[h];
      if (h === 'h19') continue;
      if (c.np) {
        c.prop = h;
        c.alq = null;
        c.owe = 0;
      } else if (W.a[c.prop] && W.a[c.prop].k === 'hogar' && !c.obr) c.prop = casera(W);
    }
    W.land.o.forEach((o, k) => {
      if (W.a[o] && W.a[o].k === 'hogar') W.land.o[k] = hay(W, PAPEL.cooperativa) ? PAPEL.cooperativa : 'gob';
    });
  }
  const fix = h => {
    const a = W.a[h];
    return (
      (a.usd || 0) * W.tc +
      (a.cash || 0) +
      (a.froz || 0) +
      (a.qb || 0) -
      a.loan -
      a.hipo -
      (a.card || 0) +
      sum(W.lent.map(z => (z.f === h ? z.x : z.t === h ? -z.x : 0))) +
      (all && h !== 'h19' ? valorDeCasa(W, h) : 0)
    );
  };
  const F = Object.fromEntries(l.map(h => [h, fix(h)])),
    pot = sum(l.map(h => W.a[h].dep)),
    at = t => sum(l.map(h => Math.max(0, t * W.a[h].np - F[h])));
  let lo = -1e6,
    hi = 1e7;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (at(m) > pot) hi = m;
    else lo = m;
  }
  const goal = Object.fromEntries(l.map(h => [h, Math.max(0, lo * W.a[h].np - F[h])])),
    more = l.filter(h => W.a[h].dep > goal[h]),
    less = l.filter(h => W.a[h].dep < goal[h]);
  let j = 0;
  for (const h of more)
    while (W.a[h].dep - goal[h] > 0.01 && j < less.length) {
      const r = less[j],
        q = goal[r] - W.a[r].dep;
      if (q < 0.005) {
        j++;
        continue;
      }
      if (!pay(W, h, r, Math.min(q, W.a[h].dep - goal[h]), 'Reparto del punto de partida')) j++;
    }
  news(
    W,
    'gob',
    all
      ? 'Todos arrancan igual: se repartieron ahorros, deudas, casas y empresas.'
      : 'Todos arrancan con lo mismo: se repartieron ahorros y deudas.',
    'regla'
  );
  return true;
}
// ───────── golpes ─────────
const SHOCKS = {
  sequia: [
    'Sequía',
    'El campo rinde 60% menos durante 3 meses',
    W => {
      W.shock.sequia = 90;
      news(W, PAPEL.cooperativa, 'Sequía: el campo rinde 60% menos por tres meses.', 'mal');
    }
  ],
  granizo: ['Granizo', SKY.granizo[1], W => weather(W, 'granizo')],
  helada: ['Helada', SKY.helada[1], W => weather(W, 'helada')],
  inundacion: ['Inundación', SKY.inundacion[1], W => weather(W, 'inundacion')],
  tormenta: ['Tormenta fuerte', SKY.tormenta[1], W => weather(W, 'tormenta')],
  deva: [
    'Devaluar 40%',
    'El dólar salta de un día para el otro',
    (W, x = 40) => {
      setTC(W, W.tc * (1 + x / 100));
      delete W.fl;
      news(W, 'bc', `El Central devaluó ${String(x).replace('.', ',')}%.`, 'mal');
    }
  ],
  bono: [
    'Bono de $500',
    'El Estado deposita $500 a cada hogar',
    (W, x = 500 * W.gIdx) => {
      for (const h of hogaresHabitados(W)) pagaElEstado(W, h, x, 'Bono extraordinario');
      news(W, 'gob', `El Gobierno repartió un bono de ${enPesosEnteros(x)} a cada hogar.`, 'bien');
    }
  ],
  bebes: [
    'Nacen ocho bebés',
    'Más bocas hoy, más trabajadores dentro de 18 años',
    W => {
      const l = W.p.filter(p => p.par !== undefined && p.age >= 20 && p.age < 46 && p.id < p.par).slice(0, 8);
      if (!l.length) return false;
      l.forEach(p => birth(W, p.h, p));
      news(W, 'gob', `Nacieron ${l.length} bebés.`, 'bien');
    }
  ],
  viejo: [
    'El pueblo envejece 10 años',
    'Todos cumplen diez años de golpe',
    W => {
      for (const p of W.p) p.mm += 120;
      news(W, 'gob', 'Pasaron diez años en un día: todos envejecieron.', 'regla');
    }
  ],
  joven: [
    'Llegan familias jóvenes',
    'Una por cada casa vacía',
    W => {
      const l = paraQuien(W);
      if (!l.length) return false;
      const f = [];
      f.force = 1;
      l.forEach((h, i) => {
        W.seed += 17;
        arrive(W, h, f);
        W.seed -= 17;
      });
    }
  ],
  exodo: [
    'Se va la mitad de los jóvenes',
    'Entre 18 y 35 años',
    W => {
      const l = W.p.filter(p => p.age >= 18 && p.age <= 35 && p.job !== 'igl' && !p.fijo).filter((p, i) => i % 2 === 0);
      let k = 0;
      l.forEach(p => {
        if (W.p.includes(p) && leave(W, p)) k++;
      });
      return k > 0;
    }
  ],
  cierran: ['Cierra el Banco Norte', 'Lo que supera la garantía queda congelado un año', W => closeBank(W, BANKS[0])],
  cierras: ['Cierra el Banco Sur', 'Lo que supera la garantía queda congelado un año', W => closeBank(W, BANKS[1])],
  petro: [
    'Se desploma el petróleo',
    'El precio internacional cae a la mitad',
    W => {
      W.r.wex = Math.max(20, W.r.wex * 0.5);
      news(W, PAPEL.combustible, 'El precio internacional del petróleo cayó a la mitad.', 'mal');
    }
  ]
};
function shock(W, k, x) {
  return SHOCKS[k][2](W, x) !== false;
} // x: cuánto, en los que lo llevan

// ───────── un guion: medidas que llegan en orden ─────────
// Una crisis en etapas, inspirada en un caso real. Los días cuentan desde que empieza.
const GUION = {
  dosmil1: [
    [
      0,
      W => {
        setRule(W, 'flo', 0);
        stir(W, 'banco', BANKS[0], 30);
        stir(W, 'dolar', '', 30);
      }
    ], // la gente saca pesos y compra dólares
    [
      10,
      W => {
        setRule(W, 'cor', 70);
        setRule(W, 'cup', 250);
      }
    ], // depósitos retenidos y tope al dólar
    [
      20,
      W => {
        setRule(W, 'bon', 40);
        setRule(W, 'clu', 1);
      }
    ], // bonos y clubes de trueque, que ya venían de antes
    [
      37,
      W => {
        shock(W, 'deva');
        setRule(W, 'flo', 1);
        setRule(W, 'par', 20);
        setRule(W, 'mov', 0);
      }
    ] // devaluación de 40%, dólar libre, y sueldos y jubilaciones que casi no se actualizan
  ]
};
function seguir(W) {
  const g = W.guion,
    l = GUION[g.k],
    n = W.day - g.d;
  while (g.i < l.length && l[g.i][0] <= n) l[g.i++][1](W);
  if (g.i >= l.length) delete W.guion;
}
const guion = (W, k) => {
  W.guion = { k, d: W.day, i: 0 };
  seguir(W);
  return true;
};

function rompeHeladera(W, h) {
  const a = W.a[h];
  if (!a.dur.hela) return false;
  delete a.dur.hela;
  if (a.al)
    GOODS.forEach((g, i) => {
      if (/Carne|Pollo|Leche|Queso|Yogur|Asado|Manteca/.test(g.n)) a.al[i] *= 0.3;
    });
  news(W, h, `Se rompió la heladera de ${a.n} y se echó a perder parte de la comida.`, 'mal');
  return true;
}
const Motor = {
  BARRIAL,
  PUBLICO,
  PROPIO,
  rubro,
  firmas,
  tasadas,
  delRubro,
  sitio,
  negocio,
  lugarVenta,
  abreNegocio,
  cierraNegocio,
  lotesLibres,
  capitalNeg,
  LOCS,
  LOC_CADA,
  LOTE0,
  donde,
  localDe,
  locales,
  cerrados,
  puesto,
  esDe,
  deSc,
  lleva,
  cosasHoy,
  cambiaTec,
  ficha: Ficha,
  mujer,
  doceJustos,
  vistazo,
  lePaso,
  brecha,
  BARRIO,
  loteo,
  asfalta,
  sinCasa,
  enBarrio,
  vecinos,
  sociosB,
  parteB,
  rindeLoteo,
  valeLoteo,
  valeAsfalto,
  casaHijo,
  plote,
  terrenosVacios,
  completa,
  ponFecha,
  arranque,
  mesDe,
  FIESTAS,
  FERIA0,
  fiestaDe,
  feriadoDe,
  feriado,
  calW,
  cuandoEs,
  gana,
  festeja,
  deMisa,
  seVienen,
  amplia,
  socio,
  presta,
  cancela,
  ahorra,
  conMeta,
  mudaPlata,
  debe,
  suelto,
  renuncia,
  buscar,
  encamina,
  reparte: daGanancia,
  compraAcc,
  vendeAcc,
  perdona,
  ayuda,
  donar,
  sinDespido,
  limpiaPlanta,
  limpiaGasto,
  RIGE,
  MIRA,
  gastoDe,
  gastaP,
  gastaTot,
  conIVA,
  tocaIVA,
  pasoIVA,
  dolar,
  deFlota,
  flota,
  avisaIVA,
  esperan,
  ELIGE,
  consumoElegido,
  quejas,
  comoEstan,
  RATOS,
  ratosDe,
  macetas,
  compraPlanta,
  rigeHoy,
  tieneCri,
  deLaCasa,
  tomaGente,
  olvida,
  mira,
  novedad,
  JUNTO,
  MIDE,
  mide,
  quien,
  conceptos,
  revisa,
  PIEZAS,
  catalogo,
  lugar,
  PAPEL,
  TRAE,
  NOCOSA,
  sinLugar,
  papelDe,
  RUBROS,
  GENTE0,
  LOTES,
  LOTE,
  talla,
  enOferta,
  esFondo,
  fondos,
  gondola,
  corte,
  andaHoy,
  sanciona,
  deroga,
  propias,
  ponePx,
  decide,
  decidenP,
  caracter,
  opina,
  alcanza,
  leLlega,
  jefe,
  jefeDe,
  aCargoDe,
  pideAumento,
  reSueldo,
  encarga,
  leManda,
  parte,
  PLANES,
  cerrado,
  marca,
  saldo,
  jornada,
  libreta,
  EXO,
  huella,
  muereVaca,
  rompeHeladera,
  urbaniza,
  diasDe,
  FIJOS,
  FIJO,
  guion,
  UTIL,
  NOMBRE_DEL_SERVICIO,
  tarU,
  casaU,
  consumoDeServicio,
  usa,
  facturas,
  falla,
  adj,
  setAdj,
  AJUSTES_POSIBLES,
  movio,
  PRICED,
  LLENO,
  CTA,
  ctn,
  costos,
  stockV,
  AVA,
  avanceTecnico,
  rendimientoTecnico,
  discover,
  sponsor,
  REG,
  regime,
  expropriate,
  expLand,
  expHome,
  privatize,
  freeCrew,
  goPublic,
  issue,
  forward,
  session,
  listed,
  fundV,
  worth,
  parity,
  risk,
  euforia: (W, x) => {
    W.bol.mood = x / 100;
    news(
      W,
      BANKS[1],
      x > 0 ? 'Corre la voz de que las acciones van a subir.' : 'Corre la voz de que las acciones van a caer.',
      x > 0 ? 'bien' : 'mal'
    );
    return true;
  },
  cupoDeCredito,
  buyDur,
  shut: closeBank,
  balance,
  wealthOf: wealth,
  tarifa,
  PESO,
  DOLAR,
  USDK,
  plataAbreviada,
  BOOK,
  weather,
  SKY,
  stir,
  rescue,
  CROWD,
  crash,
  stolen,
  sellCar,
  usedP,
  cover,
  setCover,
  setHomeCover,
  homeS,
  carQ,
  homeQ,
  COVER,
  autoAnda,
  hurtHome,
  hurtFirm,
  durP,
  level,
  headPrice,
  cattle,
  assign,
  despide,
  usual,
  wants,
  setBasket,
  setDiet,
  consumoMensual,
  community,
  commonFund,
  workers,
  wanted,
  crafts,
  craftOf,
  TASTE,
  like,
  circle,
  terrenosVacios,
  yieldH,
  back,
  brick,
  INS,
  MATS,
  KAS,
  HOUSE,
  valorDeCasa,
  costoDeObra,
  casasLibres,
  buyHome,
  startHome,
  ofertasDeObra,
  trabajoEfectivo,
  inputs,
  EXPORTACIONES,
  IMPORTACIONES,
  LIVE,
  digi,
  poliza,
  skill,
  stash,
  cashed,
  known,
  vaAMisa,
  links,
  give,
  quienesAyudan,
  contact,
  peer,
  ILL,
  PLOTS,
  plotRent,
  plotPrice,
  buyPlot,
  credit,
  invest,
  firmVal,
  market,
  abreBusqueda,
  HIRE,
  LAWP,
  LAWR,
  OPENX,
  law,
  lawName,
  pass,
  repeal,
  SECT,
  cal,
  dayOf,
  MES,
  DIA,
  VIA,
  plan,
  tripCost,
  cardMax,
  dolaresGuardados,
  DUR,
  hogaresHabitados,
  place,
  chair,
  wealth,
  rentOf,
  durP,
  teleCost,
  prepCost,
  GOODS,
  FAMILIES,
  NODES,
  FIRMS,
  BANKS,
  HOGARES_INICIALES,
  hogares,
  OWN,
  LEVERS,
  SHOCKS,
  SCOPES,
  GROUPS,
  BORDERS,
  DIETS,
  life,
  basket,
  canastaRecordada,
  encarecimiento,
  subaDeSueldos,
  reglaPara,
  setRule,
  PRECIO_DE_PRODUCTOR,
  TC0,
  create,
  step,
  audit,
  patrimonioFinanciero,
  shock,
  defaults,
  basic,
  rent,
  tasaPrestamo,
  tasaDeposito,
  empleadosDe,
  clamp,
  sum,
  budget
};
globalThis.Motor = Motor;

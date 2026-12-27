/* Economía Espejo · Qué consume cada uno, nacer, enfermarse, aprender, viajar, mudarse, morir y heredar. */
'use strict';

const partePorEdad = edad => (edad < 4 ? 0.4 : edad < 14 ? 0.65 : edad < 65 ? 1 : 0.8); // cuánto consume cada edad, en adultos
// ───────── comportamiento humano ─────────
const DIETAS = {
  // multiplica la cantidad habitual de cada producto (por posición en GOODS)
  nor: ['La de siempre', {}],
  veg: ['Vegetariana, sin carne', { 12: 0, 13: 0, 14: 5, 11: 1.6, 10: 1.4, 6: 1.4, 7: 1.4, 2: 1.3, 20: 0, 25: 0, 24: 1.4 }],
  sano: [
    'Saludable: más verduras, menos azúcar',
    { 16: 0.3, 0: 0.7, 3: 0.7, 12: 0.7, 7: 2.2, 6: 1.8, 8: 1.8, 14: 3, 20: 2, 21: 1.5, 24: 1.8, 25: 0.3, 27: 0.5, 28: 0.3 }
  ],
  local: [
    'Solo lo que se produce acá',
    {
      2: 0.3,
      3: 0.3,
      14: 0.3,
      15: 0.5,
      16: 0.5,
      17: 0.6,
      18: 0.6,
      19: 0.6,
      0: 1.2,
      1: 1.5,
      4: 1.4,
      20: 0.2,
      21: 0.3,
      22: 0.5,
      24: 1.4,
      25: 0.3,
      27: 0.6,
      28: 0.4
    }
  ]
};
// Cada persona tiene su canasta: la cantidad habitual, según la edad, la dieta, el gusto propio y lo que se le haya cambiado a mano
const DIETA_POR_EDAD = {
  Leche: [2.6, 1.7, 1.1, 1.1],
  Yerba: [0, 0.1, 1.1, 1.2],
  Café: [0, 0, 1.15, 1.1],
  'Galletitas y dulces': [1, 1.8, 0.95, 0.8],
  Bebidas: [0.3, 1, 1.05, 0.8],
  Carne: [0.6, 1, 1.05, 0.8],
  Fiambre: [0.2, 1, 1.05, 0.8],
  Banana: [1.5, 1.3, 0.95, 1.1],
  Lechuga: [0.2, 0.7, 1.05, 1.1],
  Cebolla: [0.4, 0.8, 1.05, 1]
};
const gustoPropio = (persona, i) => {
  let huella = Math.imul(persona.id + 11, 2654435761) ^ Math.imul(i + 3, 1597334677);
  huella ^= huella >>> 15;
  huella = Math.imul(huella, 2246822507);
  huella ^= huella >>> 13;
  return 0.65 + (0.7 * (huella >>> 0)) / 4294967295;
};
const consumoDeSiempre = (persona, i) => {
  const deLaDieta = DIETAS[persona.diet || 'nor'][1][i],
    porEdad = DIETA_POR_EDAD[PRODUCTOS_DEL_PUEBLO[i].n];
  return (
    partePorEdad(persona.age) *
    (deLaDieta === undefined ? 1 : deLaDieta) *
    (porEdad ? porEdad[persona.age < 4 ? 0 : persona.age < 14 ? 1 : persona.age < 65 ? 2 : 3] : 1) *
    gustoPropio(persona, i)
  );
}; // en veces la cantidad habitual de un adulto
const consumoQueQuiere = (persona, i) => consumoDeSiempre(persona, i) * (persona.can && persona.can[i] !== undefined ? persona.can[i] : 1);
function cambiaConsumoDe(W, persona, i, veces) {
  // cuánto consume una persona de un producto, en veces lo suyo de siempre; null lo vuelve atrás
  if (veces === null || veces === 1) {
    if (persona.can) {
      delete persona.can[i];
      if (!Object.keys(persona.can).length) delete persona.can;
    }
  } else (persona.can = persona.can || {})[i] = acotaEntre(veces, 0, 20);
  actualizaHogar(W, persona.h);
}
function cambiaLaDieta(W, personas, x) {
  for (const persona of personas)
    if (persona.fijo) continue;
    else if (x === 'nor') delete persona.diet;
    else persona.diet = x;
  for (const casa of new Set(personas.map(p => p.h))) actualizaHogar(W, casa);
}
const consumoMensual = (cuenta, i) => PRODUCTOS_DEL_PUEBLO[i].q * (cuenta.bk ? cuenta.bk[i] : cuenta.ae) * (cuenta.ah || 1); // consumo mensual del hogar: la suma de las canastas de quienes viven ahí
const costoDeLaCanasta = (W, cuenta) => sumaDe(PRODUCTOS_DEL_PUEBLO.map((g, i) => consumoMensual(cuenta, i) * W.ps[i]));
const gastoEnCuidados = (W, id) =>
  sumaDe(
    deCasa(W, id)
      .slice()
      .map(persona => (preguntas.estaEnfermo(persona) ? 75 : 0) + 6 + (persona.age >= 80 ? 90 : persona.age >= 65 ? 28 : 0))
  ) * W.px[PAPEL.remedios]; // enfermedad y vejez
const actualizaHogar = (W, id) => {
  W.a[id].np = deCasa(W, id).slice().length;
  const habitantes = deCasa(W, id).slice();
  W.a[id].ae = sumaDe(habitantes.map(p => partePorEdad(p.age)));
  W.a[id].bk = PRODUCTOS_DEL_PUEBLO.map((g, i) => +sumaDe(habitantes.map(p => consumoQueQuiere(p, i))).toFixed(4));
};
function destinos(W, destino) {
  // '' todos · grupo · hogar · 'p3' persona
  if (/^p\d+$/.test(destino)) {
    const persona = W.p.find(q => q.id === +destino.slice(1));
    return persona ? { hh: [persona.h], pp: [persona] } : { hh: [], pp: [] };
  }
  const todas = hogaresHabitados(W),
    susCasas = !destino ? todas : W.a[destino] ? todas.filter(h => h === destino) : todas.filter(h => GRUPOS[destino][1](W, h));
  return { hh: susCasas, pp: W.p.filter(p => susCasas.includes(p.h)) };
}
function cambiaLaCanasta(W, { casas, personas, nombre, x }) {
  cambiaLaDieta(W, personas.length ? personas : W.p.filter(p => casas.includes(p.h)), x);
  anotaNovedad(W, casas[0], `${nombre}: cambio en la canasta, ${DIETAS[x][0].toLowerCase()}.`, 'regla');
}
function dejaElTrabajo(W, { tipo, personas }) {
  const persona = personas[0];
  if (personas.length !== 1 || persona.job === 'igl' || persona.fijo) return false;
  if (tipo === 'jubila') {
    if (persona.t !== 'activo' && persona.t !== 'inactivo') return false;
    seJubila(W, persona);
  } else if (tipo === 'despide') {
    if (!persona.job) return false;
    const empresa = persona.job;
    despide(W, empresa, persona);
    if (STEADY.includes(empresa)) abreBusqueda(W, empresa, 1);
  } else return persona.age >= 18 && seVaDelPueblo(W, persona);
}
function reparteDineroNuevo(W, { casas, varias, nombre, x }) {
  // el Central crea el dinero y lo acredita en cada cuenta
  for (const casa of casas) pagaA(W, 'bc', casa, x, 'Dinero nuevo del Central');
  anotaNovedad(
    W,
    'bc',
    `El Central creó $${plataAbreviada(Math.round(x * casas.length))} y los repartió: ${varias ? 'a ' + casas.length + ' hogares' : nombre}.`,
    'regla'
  );
}
function ganaLaLoto(W, { casas, personas, nombre, x }) {
  if (casas.length !== 1) return false;
  pagaA(W, 'ext', casas[0], x, 'Premio del loto', personas.length === 1 ? personas[0].n : '');
  anotaNovedad(
    W,
    casas[0],
    `${personas.length === 1 ? personas[0].n + ' ' + personas[0].ap : nombre} ganó $${plataAbreviada(Math.round(x))} en el loto.`,
    'bien'
  );
}
function entregaCompus(W, { casas }) {
  // la paga el Estado
  let cuantas = 0;
  for (const casa of casas)
    if (!W.a[casa].dur.compu) {
      const costo = precioDelDurable(W, 'compu'),
        hayTienda = hay(W, PAPEL.electro);
      if (!hayTienda && dolaresParaImportar(W, costo) < costo * 0.95) break;
      pagaElEstado(W, PAPEL.electro, costo, 'Entrega de computadoras', W.a[casa].n);
      if (hayTienda) W.a[PAPEL.electro].iva += (costo * W.r.iva) / (100 + W.r.iva);
      compraEquiposAfuera(W, costo);
      W.a[casa].dur.compu = DURABLES.compu[2];
      W.a[casa].net = true;
      cuantas++;
    }
  if (!cuantas) return false;
  anotaNovedad(W, 'gob', `El Gobierno entregó ${cuantas === 1 ? 'una computadora' : cuantas + ' computadoras'} con internet.`, 'bien');
}
function incendiaLaCasa(W, { casas, nombre, x }) {
  if (casas.length !== 1) return false;
  const costo = costoDeObra(W) * (x || 0.15);
  danaCasa(W, casas[0], costo);
  anotaNovedad(W, casas[0], `Se incendió la casa de ${nombre}: arreglarla cuesta $${plataAbreviada(Math.round(costo))}.`, 'mal');
}
function adelantaCompras(W, { casas, nombre }) {
  for (const casa of casas) W.a[casa].aco = 60;
  anotaNovedad(W, casas[0], `${nombre} sale a adelantar compras.`, 'mal');
}
function cambiaElAnimo(W, { tipo, casas, destino, nombre, x }) {
  const id = tipo === 'vicio' ? 'vic' : 'expe';
  if (!destino) ponRegla(W, id, x);
  else ponRegla(W, id, x, /^p\d/.test(destino) ? casas[0] : destino);
  anotaNovedad(
    W,
    casas[0],
    tipo === 'vicio'
      ? `${nombre}: ${x}% del ingreso se va en vicios.`
      : `${nombre}: ${x < 0 ? 'crece el miedo al futuro' : x > 0 ? 'crece la confianza en el futuro' : 'expectativas normales'}.`,
    x > 0 && tipo === 'futuro' ? 'bien' : 'mal'
  );
}
// qué se le puede hacer pasar a alguien desde afuera; cada uno devuelve false si no se pudo
const SUCESOS_DE_VIDA = {
  enfermo: enfermaVecinos,
  trata: mandaATratarse,
  hijo: naceUnHijo,
  canasta: cambiaLaCanasta,
  muerte: muereOSeAccidenta,
  accidente: muereOSeAccidenta,
  jubila: dejaElTrabajo,
  despide: dejaElTrabajo,
  seva: dejaElTrabajo,
  plata: reparteDineroNuevo,
  loto: ganaLaLoto,
  compu: entregaCompus,
  choque: (W, { casas, x }) => casas.length === 1 && chocaElAuto(W, casas[0], x || 0.5),
  robo: (W, { casas }) => casas.length === 1 && leRobanElAuto(W, casas[0]),
  vendeauto: (W, { casas }) => casas.length === 1 && vendeAuto(W, casas[0]),
  incendio: incendiaLaCasa,
  acopio: adelantaCompras,
  vicio: cambiaElAnimo,
  futuro: cambiaElAnimo
};
function pasaEnLaVida(W, tipo, destino, x) {
  const { hh: casas, pp: personas } = destinos(W, destino || ''),
    varias = casas.length > 1,
    nombre = varias ? (destino ? GRUPOS[destino][0] : 'Todo el pueblo') : casas.length ? W.a[casas[0]].n : '';
  if (!casas.length) return false;
  if (!Object.hasOwn(SUCESOS_DE_VIDA, tipo)) return true;
  const salio = SUCESOS_DE_VIDA[tipo](W, { tipo, destino, casas, personas, varias, nombre, x });
  return salio === undefined ? true : salio;
}
const usados = W => new Set([...W.p, ...W.dead].map(p => p.n + ' ' + p.ap)); // para que nadie se llame igual que otro
function creaPersona(W, casa, nombre, apellido, edad, situacion, puesto, x = {}) {
  // x: { mu, ge, edu, pa: [de quiénes es hijo], f: su ficha si ya viene hecha }
  const persona = {
    id: W.nid++,
    h: casa,
    n: nombre,
    ap: apellido,
    age: edad,
    t: situacion,
    job: null,
    w: 0,
    b: 1,
    k: 1,
    edu: x.edu !== undefined ? x.edu : situacion === 'menor' ? Math.max(0, edad - 5) * 4 : 35,
    pos: puesto,
    since: W.day,
    mm: 0
  };
  if (x.mu !== undefined) persona.mu = x.mu;
  if (x.ge) persona.ge = x.ge;
  W.p.push(persona);
  Ficha.nueva(W, persona, x.pa, x.f);
  actualizaHogar(W, casa);
  return persona;
}
function seJubila(W, persona) {
  const empresa = persona.job;
  if (empresa) persona.ex = persona.pos;
  persona.t = 'jubilado';
  dejaElPuesto(W, persona, 'Jubilado/a');
  anotaNovedad(W, persona.h, `${persona.n} ${persona.ap} se jubiló${empresa ? ' y deja su puesto en ' + W.a[empresa].n : ''}.`, 'bien');
}
function fallece(W, persona, motivo) {
  if (persona.fijo) return;
  Ficha.pierde(W, persona);
  const casa = persona.h,
    cuenta = W.a[casa];
  W.dead.unshift({ n: persona.n, ap: persona.ap, age: persona.age, d: W.day, why: motivo });
  W.dead.length = Math.min(W.dead.length, 80);
  W.p = W.p.filter(q => q !== persona);
  if (persona.job) dejaElPuesto(W, persona, '');
  const pareja = W.p.find(q => q.id === persona.par);
  if (pareja) {
    delete pareja.par;
    if (pareja.job) pareja.leave = Math.max(pareja.leave || 0, 10);
  }
  anotaNovedad(W, casa, `Murió ${persona.n} ${persona.ap}, a los ${persona.age} años${motivo ? ', ' + motivo : ''}.`, 'mal');
  actualizaHogar(W, casa);
  const x = pagaA(W, casa, 'igl', Math.min(260 * W.gIdx, cuenta.dep * 0.25), 'Sepelio', persona.n);
  W.cons += x;
  if (!deCasa(W, casa).some(q => q.age >= 18)) reparteHerencia(W, casa);
}
function reparteHerencia(W, casa) {
  // el hogar se quedó sin adultos: pasa todo a los parientes o, si no hay, al Estado
  const cuenta = W.a[casa],
    conAdultos = hogaresHabitados(W).filter(x => x !== casa && deCasa(W, x).some(q => q.age >= 18)),
    heredero =
      W.pro.reg === 'nada' ? 'gob' : conAdultos.includes(cuenta.kin) ? cuenta.kin : conAdultos.find(x => W.a[x].kin === casa) || 'gob',
    nombre = cuenta.n;
  const chicos = deCasa(W, casa).slice();
  if (chicos.length) {
    const tutor = heredero !== 'gob' ? heredero : conAdultos.slice().sort((x, y) => W.a[y].dep / W.a[y].np - W.a[x].dep / W.a[x].np)[0];
    if (!tutor) return;
    chicos.forEach(k => {
      k.h = tutor;
    });
    mudo(W);
    actualizaHogar(W, tutor);
    anotaNovedad(
      W,
      tutor,
      `${chicos.map(k => k.n).join(' y ')} ${chicos.length > 1 ? 'quedan' : 'queda'} al cuidado de ${W.a[tutor].n}.`,
      'mal'
    );
  }
  guardaBilletesEnCasa(W, casa, -(cuenta.cash || 0));
  cuenta.dep += cuenta.froz || 0;
  cuenta.froz = cuenta.cz = 0;
  if (cuenta.qb) {
    const bonos = cuenta.qb;
    cuenta.qb = 0;
    W.qb -= bonos;
    cuenta.cum -= bonos;
    W.a.gob.cum += bonos;
  }
  if (cuenta.usd > 0) compraDolaresParaAhorrar(W, casa, -cuenta.usd * W.tc);
  cuenta.usd = 0;
  devuelveCredito(W, casa, cuenta.card, 'card');
  W.trips = W.trips.filter(t => t.h !== casa);
  devuelveCredito(W, casa, cuenta.loan, 'loan');
  devuelveCredito(W, casa, cuenta.hipo, 'hipo');
  daPorPerdido(W, casa);
  perdonaLoQueDebe(W, casa);
  if (heredero !== 'gob') pagaA(W, casa, 'gob', (cuenta.dep * W.r.her) / 100, 'Impuesto a la herencia');
  const x = pagaA(W, casa, heredero, cuenta.dep, 'Herencia');
  let acciones = 0;
  for (const empresa in W.own)
    if (W.own[empresa][casa]) {
      W.own[empresa][heredero] = (W.own[empresa][heredero] || 0) + W.own[empresa][casa];
      delete W.own[empresa][casa];
      acciones++;
      armaElDirectorio(W, empresa);
    }
  for (const otra of hogares(W))
    if (W.a[otra].prop === casa) {
      W.a[otra].prop = heredero;
      if (W.a[otra].alq) W.a[otra].alq = heredero === otra ? null : heredero;
    }
  W.land.o = W.land.o.map(o => (o === casa ? heredero : o));
  anotaNovedad(
    W,
    heredero,
    `${W.a[heredero].n} ${heredero === 'gob' ? 'recibe, por falta de herederos,' : 'hereda'} $${plataAbreviada(Math.round(x))}${acciones ? ' y acciones de ' + acciones + (acciones > 1 ? ' empresas' : ' empresa') : ''} de ${nombre}.`,
    ''
  );
  desocupaCasa(W, casa);
}
function instalaUnaFamilia(W, casa, nombre, corto, pariente) {
  const cuenta = W.a[casa];
  cuenta.al = null;
  Object.assign(cuenta, {
    n: nombre,
    s: corto,
    kin: pariente,
    mem: W.ps.slice(),
    mem1: null,
    cov: 1,
    piE: 0,
    piW: 0,
    alq: cuenta.prop === pariente ? null : cuenta.prop,
    cat: W.com === 'todos' ? 1 : 0,
    fc: 0,
    fcs: 0,
    am: cuenta.pub ? 0.5 : cuenta.niv === 'bajo' ? 0.6 : 1,
    y: 0
  });
  if (cuenta.prop === casa || cuenta.sin) cuenta.alq = null;
}
const seLleva = (W, x) => (esNacional(W) ? Math.max(0, Math.min(x, W.a.bc.usd * W.tc)) : x); // quien se va cambia sus ahorros a dólares: nunca más de los que el Banco Central tiene
function ausentes(W) {
  const total = sumaDe(BANKS.map(b => ausB(W, b))),
    x = total > 0.005 ? seLleva(W, total) : 0;
  if (!(x > 0)) return;
  for (const banco of BANKS) {
    const suParte = (x * ausB(W, banco)) / total;
    if (!suParte) continue;
    W.aus[banco] -= suParte;
    W.a[banco].deps -= suParte;
    W.a[banco].res -= suParte;
    W.a.bc.usd -= suParte / W.tc;
  }
  W.ausS = (W.ausS || 0) + x;
} // cuando vuelve a haber dólares, sale lo que había quedado, repartido entre los bancos
function rindeAus(W) {
  const concepto = 'Intereses de depósitos';
  for (const banco of BANKS) {
    const x = ausB(W, banco) * tasaDeposito(W, banco);
    if (!(x > 0)) continue;
    W.aus[banco] += x;
    W.a[banco].deps += x;
    W.a[banco].cum -= x;
    W.a.ext.cum += x;
    const salidas = W.flu[banco].out;
    salidas[concepto] = (salidas[concepto] || 0) + x;
    if (W.lib) anota(W, banco, concepto, x, false);
  }
} // lo que dejó quien se fue rinde como cualquier depósito: el banco se lo suma a su cuenta
function sacaDelPueblo(W, quienes) {
  for (const persona of quienes) {
    if (persona.job) dejaElPuesto(W, persona, '');
    const pareja = W.p.find(z => z.id === persona.par);
    if (pareja) delete pareja.par;
  }
  W.p = W.p.filter(q => !quienes.includes(q));
  W.gone += quienes.length;
}
// quien tiene empresa o casas para alquilar se queda
const tieneAlgoQueLoAta = (W, casa, persona) =>
  Object.keys(W.own).some(f => W.own[f][casa] && !W.pro.wk[f] && !(cotizaEnBolsa(W, f) && W.own[f][casa] <= 0.1)) ||
  hogares(W).some(k => k !== casa && W.a[k].prop === casa) ||
  W.land.o.includes(casa) ||
  casa === 'h19' ||
  persona.fijo;
function vendeLaCasaAlIrse(W, casa) {
  // paga quien se queda con la casa
  const cuenta = W.a[casa];
  if (cuenta.prop === casa) {
    const comprador = (cuenta.prop = casera(W));
    if (comprador === 'gob') pagaElEstado(W, casa, 0.5 * valorDeCasa(W, casa), 'Compra de casa');
    else pagaA(W, comprador, casa, Math.min(W.a[comprador].dep * 0.5, 0.5 * valorDeCasa(W, casa)), 'Compra de casa');
  }
}
function cierraLasCuentas(W, casa) {
  // cobra, paga lo que debe y se lleva lo que queda
  const cuenta = W.a[casa];
  guardaBilletesEnCasa(W, casa, -(cuenta.cash || 0));
  cuenta.dep += cuenta.froz || 0;
  cuenta.froz = cuenta.cz = 0;
  if (cuenta.qb) {
    const bonos = cuenta.qb;
    cuenta.qb = 0;
    W.qb -= bonos;
    cuenta.cum -= bonos;
    W.a.gob.cum += bonos;
  }
  if (cuenta.usd > 0) compraDolaresParaAhorrar(W, casa, -cuenta.usd * W.tc);
  cuenta.usd = 0;
  for (const campo of ['card', 'loan', 'hipo']) devuelveCredito(W, casa, cuenta[campo], campo);
  daPorPerdido(W, casa);
  perdonaLoQueDebe(W, casa);
  pagaA(W, casa, 'ext', seLleva(W, cuenta.dep), 'Ahorros que se llevan');
  // lo que no se pudo cambiar a dólares queda en el banco a nombre de quien se fue: deja de ser de la casa
  if (cuenta.dep > 0) {
    const resto = cuenta.dep,
      quedados = W.aus || (W.aus = {});
    cuenta.dep = 0;
    cuenta.cum -= resto;
    W.a.ext.cum += resto;
    quedados[cuenta.bank] = (quedados[cuenta.bank] || 0) + resto;
  }
  W.trips = W.trips.filter(t => t.h !== casa);
}
function seVaDelPueblo(W, persona) {
  // se va del pueblo: solo, o toda la casa si no queda otro adulto
  const casa = persona.h,
    cuenta = W.a[casa],
    todos = deCasa(W, casa).slice(),
    otrosAdultos = todos.filter(q => q !== persona && q.age >= 18);
  if (otrosAdultos.length) {
    pagaA(W, casa, 'ext', persona.hu ? 0 : seLleva(W, Math.min(cuenta.dep * 0.2, 600 * W.gIdx)), 'Ahorros que se llevan', persona.n);
    sacaDelPueblo(W, [persona]);
    actualizaHogar(W, casa);
    anotaNovedad(W, casa, `${persona.n} ${persona.ap} se fue del pueblo.`, 'mal');
    return true;
  }
  if (tieneAlgoQueLoAta(W, casa, persona)) return false;
  vendeLoQueTiene(W, casa);
  vendeLaCasaAlIrse(W, casa);
  cierraLasCuentas(W, casa);
  const nombre = cuenta.n;
  sacaDelPueblo(W, todos);
  desocupaCasa(W, casa);
  anotaNovedad(W, casa, `${nombre} se fue del pueblo.`, 'mal');
  return true;
}
function desocupaCasa(W, casa) {
  W.a[casa].vaca = W.a[casa].tuvo = 0;
  for (const id in W.ov) ponRegla(W, id, null, casa);
  actualizaHogar(W, casa);
  Object.assign(W.a[casa], {
    n: 'Casa vacía',
    s: '',
    y: 0,
    wPrev: 0,
    alq: null,
    dur: {},
    prep: false,
    net: false,
    owe: 0,
    late: 0,
    kin: null,
    fc: 0,
    fcs: 0,
    aco: 0,
    fre: 0,
    da: 0,
    dc: 0,
    cb: null,
    ch: null,
    ran: 0,
    piE: 0
  });
}
function eligeDondeAhorrar(W, casa) {
  // compara el plazo fijo con lo que espera que suban los precios o el dólar
  const cuenta = W.a[casa];
  cuenta.dE += (W.tc / W.tcM - 1 - cuenta.dE) * 0.4;
  if (W.r.tru) return;
  const ganancia = Math.max(cuenta.piE, cuenta.dE) - tasaDeposito(W, cuenta.bank),
    quiere =
      Math.max(acotaEntre(W.r.s_dol * ganancia, 0, 0.6), reglaPara(W, 'dol', casa) / 100, 0.25 * W.fear) * (cuenta.dep + cuenta.usd * W.tc),
    cambio = (quiere - cuenta.usd * W.tc) * 0.35;
  if (cuenta.usd > 0 && cuenta.dep < (cuenta.fijo || 0) * 0.3)
    return compraDolaresParaAhorrar(W, casa, -Math.min(cuenta.usd * W.tc, (cuenta.fijo || 0) * 0.5));
  if (cambio > 10) {
    const x = Math.min(cambio, cupoDeDolares(W, casa, cambio), cuenta.dep - (cuenta.fijo || 0) * 0.8);
    if (x > 5) {
      compraDolaresParaAhorrar(W, casa, x);
      cuenta.cq = Math.max(0, cuenta.cq - x / W.tc);
      if (W.r.rec) cobraImpuesto(W, casa, Math.min((x * W.r.rec) / 100, cuenta.dep), 'Recargo al dólar');
    }
  } else if (cambio < -10) compraDolaresParaAhorrar(W, casa, Math.max(cambio, -cuenta.usd * W.tc));
}
function semanaDeClinica(W) {
  // turnos de la semana: atiende el que tiene lugar; quien no consigue turno espera
  const atienden = filtro => W.p.filter(p => filtro(p) && vaATrabajar(p)).length,
    lugares = {
      hospital: Math.floor(atienden(p => p.job === 'gob' && place(p) === PAPEL.hospital) * 1.5),
      clinica: atienden(p => p.job === PAPEL.clinica) * 2
    };
  for (const persona of preguntas.esperanTurno(W)) preguntas.fueAlMedico(W, persona, consigueTurno(W, persona, lugares));
}
function consigueTurno(W, persona, lugares) {
  // ocupa un lugar, paga y devuelve dónde lo atendieron
  const cuenta = W.a[persona.h],
    costo = 130 * W.px[PAPEL.clinica];
  if (cuenta.prep && lugares.clinica) {
    lugares.clinica--;
    vendeAlHogar(W, persona.h, PAPEL.clinica, Math.min(costo * 0.2, cuenta.dep), 'Tratamiento médico', persona.n);
    return PAPEL.clinica;
  }
  if (lugares.hospital) {
    lugares.hospital--;
    pagaElEstado(W, PAPEL.remedios, 45 * W.px[PAPEL.remedios], 'Insumos del hospital');
    return PAPEL.hospital;
  }
  if (lugares.clinica && (cuenta.dep > costo * 1.5 || pideAyuda(W, persona.h, costo * 1.2, 'pagar un tratamiento') >= costo)) {
    lugares.clinica--;
    vendeAlHogar(W, persona.h, PAPEL.clinica, costo, 'Tratamiento médico', persona.n);
    return PAPEL.clinica;
  }
  return null;
}
function midenElHospitalYLaEscuela(W) {
  // cuánto dan abasto, según cuántos trabajan ahí y a cuántos atienden
  const personalEn = lugar => W.p.filter(p => p.job === 'gob' && place(p) === lugar && vaATrabajar(p)).length,
    chicos = W.p.filter(p => p.t === 'menor' && p.age >= 5).length;
  W.hosp = acotaEntre(personalEn(PAPEL.hospital) / (W.p.length / 44), 0.3, 1.3);
  W.escu = acotaEntre(personalEn(PAPEL.escuela) / Math.max(1, chicos / 9), 0.3, 1.3);
}
function indemnizaPorAccidente(W, persona, meses) {
  const empresa = W.a[persona.job],
    x = persona.w * meses,
    y = tieneCuentaPropia(empresa)
      ? pagaA(W, persona.job, persona.h, reunePlata(W, persona.job, x), 'Indemnización por accidente', persona.n)
      : persona.job === 'gob'
        ? pagaElEstado(W, persona.h, x, 'Indemnización por accidente', persona.n)
        : pagaA(W, persona.job, persona.h, x, 'Indemnización por accidente', persona.n);
  if (tieneCuentaPropia(empresa) && empresa.asg) pagaElSeguro(W, persona.job, y * 0.9, 'Accidente de trabajo');
  return y;
}

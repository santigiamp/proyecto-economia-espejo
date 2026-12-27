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
      .map(p => (p.sick ? 75 : 0) + 6 + (p.age >= 80 ? 90 : p.age >= 65 ? 28 : 0))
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
function enfermaVecinos(W, { casas, personas, x }) {
  // en un grupo se enferma cerca de la mitad
  let enfermos = personas;
  if (personas.length > 1) {
    enfermos = personas.filter(p => azarFijo(W, 'e' + p.id) > 0);
    if (!enfermos.length) enfermos = [personas[0]];
  }
  enfermos.forEach(persona => {
    persona.sick = Math.max(Math.round(x * 30), persona.tx ? persona.sick : 0);
    persona.acc = 0;
  });
  anotaNovedad(
    W,
    casas[0],
    enfermos.length === 1 ? `${enfermos[0].n} se enfermó y no puede trabajar ni estudiar.` : `Se enfermaron ${enfermos.length} vecinos.`,
    'mal'
  );
}
function mandaATratarse(W, { casas, personas, x }) {
  // una persona, o la primera adulta del hogar elegido
  const persona = personas.length === 1 ? personas[0] : casas.length === 1 ? personas.find(p => p.age >= 18) : null;
  if (!persona || persona.tx) return false;
  persona.acc = 0;
  empiezaTratamiento(W, persona, undefined, x);
}
function naceUnHijo(W, { casas, nombre }) {
  let nacidos = 0;
  for (const casa of casas) {
    const adultos = deCasa(W, casa).filter(p => p.age >= 18 && p.age < 50);
    if (!adultos.length) continue;
    nacimiento(W, casa, adultos.find(p => p.par !== undefined) || adultos[0]);
    nacidos++;
  }
  if (!nacidos) return false;
  anotaNovedad(
    W,
    casas[0],
    nacidos === 1 ? `Nació ${W.p[W.p.length - 1].n} en la ${nombre}.` : `Nacieron ${nacidos} bebés en el pueblo.`,
    'bien'
  );
}
function cambiaLaCanasta(W, { casas, personas, nombre, x }) {
  cambiaLaDieta(W, personas.length ? personas : W.p.filter(p => casas.includes(p.h)), x);
  anotaNovedad(W, casas[0], `${nombre}: cambio en la canasta, ${DIETAS[x][0].toLowerCase()}.`, 'regla');
}
function muereOSeAccidenta(W, { tipo, personas }) {
  // de a una persona
  if (personas.length !== 1) return false;
  if (personas[0].fijo) return false;
  if (tipo === 'muerte') fallece(W, personas[0], '');
  else if (personas[0].job) accidenteDeTrabajo(W, personas[0], 0.6);
  else return false;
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
function nacimiento(W, casa, padre) {
  // sale a sus padres en la cara y en parte del carácter; el resto es suyo
  const trabaja = padre && padre.job ? padre : null;
  if (trabaja) trabaja.leave = 90;
  const semilla = (W.seed || 1) ^ (W.az || 0),
    clave = 'nace' + W.nid,
    esMujer = Ficha.az(semilla, clave) < 0.5,
    apellido = padre ? padre.ap : '',
    existentes = usados(W),
    nombre = Ficha.nombre(semilla, clave, 0, esMujer, n => existentes.has(n + ' ' + apellido) || deCasa(W, casa).some(q => q.n === n));
  W.born++;
  return creaPersona(W, casa, nombre, apellido, 0, 'menor', 'Bebé', {
    mu: esMujer ? 1 : 0,
    pa: padre ? [padre.id, ...(padre.par !== undefined ? [padre.par] : [])] : []
  });
}
function seJubila(W, persona) {
  const empresa = persona.job;
  if (empresa) persona.ex = persona.pos;
  persona.t = 'jubilado';
  dejaElPuesto(W, persona, 'Jubilado/a');
  anotaNovedad(W, persona.h, `${persona.n} ${persona.ap} se jubiló${empresa ? ' y deja su puesto en ' + W.a[empresa].n : ''}.`, 'bien');
}
function cumplenAños(W) {
  for (const persona of W.p.slice()) {
    persona.mm += W.r.env;
    while (persona.mm >= 12) {
      persona.mm -= 12;
      if (persona.fijo) continue;
      persona.age++;
      if (persona.age === 4) persona.pos = 'Estudiante';
      if (persona.t === 'menor' && persona.age >= 18) {
        persona.t = 'activo';
        persona.pos = 'Busca trabajo';
        anotaNovedad(W, persona.h, `${persona.n} ${persona.ap} cumplió 18 y sale a buscar trabajo.`, 'bien');
      }
    }
    if ((persona.t === 'activo' || persona.t === 'inactivo') && persona.age >= W.r.jubi && persona.job !== 'igl' && !persona.fijo)
      seJubila(W, persona);
    actualizaHogar(W, persona.h);
  }
}
// ───────── vida, muerte y herencia ─────────
const riesgoDeMorir = (W, persona) => {
  // probabilidad mensual de morir: crece con la edad y empeora si está enfermo, si no completa su compra habitual y con un hospital flojo
  const cuenta = W.a[persona.h],
    chance =
      FIJO.mBas *
      Math.exp(FIJO.mEda * persona.age) *
      (persona.tx ? (persona.tx.at ? 4 : 9) : persona.sick ? 3 : 1) *
      (cuenta.cov < 0.7 ? 1.5 : 1) *
      (cuenta.prep ? 0.75 : 1) *
      (1.5 - 0.5 * W.hosp);
  return Math.min(0.5, ((chance / 12) * W.r.env * W.r.s_mor) / 100);
};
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
function mudanzasDelMes(W) {
  // casas vacías: se mudan los jóvenes con trabajo; si no hay, llega gente de afuera
  const casa = paraQuien(W)[0] || (!W.a.h19.np && 'h19');
  if (!casa || tiraDado(W, 'mudanza') > 0.4) return;
  const vacantes = sumaDe([...firmas(W), ...BANKS].map(e => W.a[e].op || 0)),
    sinTrabajo = W.p.filter(p => p.t === 'activo' && !p.job).length;
  if (vacantes > 1 && sinTrabajo < 3 && W.r.lle) return ocupanCasaNueva(W, casa, []); // faltan brazos: corre la voz y vienen de afuera
  ocupanCasaNueva(
    W,
    casa,
    W.p
      .filter(
        persona =>
          persona.age >= 22 &&
          persona.age <= 40 &&
          persona.job &&
          persona.job !== 'igl' &&
          persona.par === undefined &&
          deCasa(W, persona.h).filter(q => q.age >= 18).length >= 3
      )
      .sort((x, y) => W.a[y.h].dep - W.a[x.h].dep)
  );
}
function mudaALosJovenes(W, casaNueva, listos) {
  // el primero de la lista se va a vivir solo, o en pareja si hay con quién
  const primera = listos[0],
    esCercano = x => x.h !== primera.h && Math.abs(x.age - primera.age) < 9,
    pareja = listos.find(x => esCercano(x) && mujer(x) !== mujer(primera)) || listos.find(esCercano),
    origen = primera.h,
    origenPareja = pareja && pareja.h;
  for (const x of [primera, pareja]) if (x) for (const z of W.p) if (z.h === x.h && z !== x) W.fam.push([x.id, z.id]);
  instalaUnaFamilia(
    W,
    casaNueva,
    pareja ? `Casa de ${primera.n} y ${pareja.n}` : `Casa de ${primera.n} ${primera.ap}`,
    pareja ? `${primera.n} y ${pareja.n}` : `${primera.n} ${primera.ap}`,
    origen
  );
  primera.h = casaNueva;
  if (pareja) {
    pareja.h = casaNueva;
    primera.par = pareja.id;
    pareja.par = primera.id;
  }
  mudo(W);
  for (const casa of [origen, origenPareja])
    if (casa) {
      actualizaHogar(W, casa);
      pagaA(W, casa, casaNueva, Math.min(W.a[casa].dep * 0.15, 700 * W.gIdx), 'Ayuda para mudarse');
    }
  actualizaHogar(W, casaNueva);
  W.a[casaNueva].y = sumaDe(
    deCasa(W, casaNueva)
      .slice()
      .map(x => x.w * 0.9)
  );
  anotaNovedad(
    W,
    casaNueva,
    `${primera.n}${pareja ? ' y ' + pareja.n + ' se fueron' : ' se fue'} a vivir ${pareja ? 'juntos' : 'por su cuenta'}.`,
    'bien'
  );
}
function llegaUnaFamilia(W, casaNueva) {
  // de afuera, en busca de trabajo
  const familia = Ficha.familia((W.seed || 1) ^ (W.az || 0), 'llega' + W.nid, {
      ya: usados(W),
      max: 16,
      busca: 1,
      nv: tiraDado(W, 'nivel') < 0.7 ? 1 : tiraDado(W, 'nivel2') < 0.5 ? 0 : 2,
      tipo: tiraDado(W, 'tipo') < 0.56 ? 'hijos' : tiraDado(W, 'tipo2') < 0.6 ? 'pareja' : tiraDado(W, 'tipo3') < 0.5 ? 'solo' : 'uno'
    }),
    apellido = familia.ap,
    gente = [];
  instalaUnaFamilia(W, casaNueva, familia.l.length > 1 ? 'Familia ' + apellido : `Casa de ${familia.l[0].n} ${apellido}`, apellido, null);
  for (const miembro of familia.l)
    gente.push(
      creaPersona(
        W,
        casaNueva,
        miembro.n,
        apellido,
        miembro.edad,
        miembro.edad < 18 ? 'menor' : 'activo',
        miembro.edad < 4 ? 'Bebé' : miembro.edad < 18 ? 'Estudiante' : 'Busca trabajo',
        { mu: miembro.mu, ge: miembro.ge, edu: miembro.edu, pa: miembro.pa.map(i => gente[i].id), f: miembro.f }
      )
    );
  if (familia.l[1] && familia.l[1].rol === 'b') {
    gente[0].par = gente[1].id;
    gente[1].par = gente[0].id;
  }
  W.a[casaNueva].y = 300 * W.gIdx;
  pagaA(W, 'ext', casaNueva, 500 * W.gIdx, 'Ahorros que traen');
  anotaNovedad(
    W,
    casaNueva,
    familia.l.length > 1 ? `Llegó la familia ${apellido} en busca de trabajo.` : `Llegó ${gente[0].n} ${apellido} en busca de trabajo.`,
    'bien'
  );
}
function ocupanCasaNueva(W, casaNueva, listos) {
  if (listos.length) mudaALosJovenes(W, casaNueva, listos);
  else if (
    listos.force ||
    tiraDado(W, 'llegan') < (W.r.lle / 12 / 0.4) * (W.p.filter(p => p.t === 'activo' && !p.job).length > 5 ? 0.3 : 1)
  )
    llegaUnaFamilia(W, casaNueva);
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
function accidenteDeTrabajo(W, persona, gravedad) {
  // gravedad: 0 fatal … 1 leve
  const empresa = W.a[persona.job],
    indemniza = meses => {
      const x = persona.w * meses,
        y = tieneCuentaPropia(empresa)
          ? pagaA(W, persona.job, persona.h, reunePlata(W, persona.job, x), 'Indemnización por accidente', persona.n)
          : persona.job === 'gob'
            ? pagaElEstado(W, persona.h, x, 'Indemnización por accidente', persona.n)
            : pagaA(W, persona.job, persona.h, x, 'Indemnización por accidente', persona.n);
      if (tieneCuentaPropia(empresa) && empresa.asg) pagaElSeguro(W, persona.job, y * 0.9, 'Accidente de trabajo');
      return y;
    };
  empresa.accs = (empresa.accs || 0) + 1;
  if (persona.fijo) gravedad = Math.max(gravedad, 0.5);
  if (gravedad < 0.05) {
    indemniza(10);
    fallece(W, persona, `en un accidente de trabajo en ${empresa.n}`);
  } else if (gravedad < 0.16) {
    indemniza(6);
    anotaNovedad(
      W,
      persona.job,
      `${persona.n} ${persona.ap} tuvo un accidente grave en ${empresa.n} y no va a poder volver a trabajar.`,
      'mal'
    );
    persona.t = 'jubilado';
    dejaElPuesto(W, persona, 'Pensión por incapacidad');
    persona.sick = 60;
    persona.acc = 1;
  } else {
    indemniza(1);
    persona.sick = 30 + Math.round(gravedad * 110);
    persona.acc = 1;
    anotaNovedad(W, persona.job, `${persona.n} ${persona.ap} tuvo un accidente de trabajo en ${empresa.n}.`, 'mal');
    if (gravedad < 0.4) empiezaTratamiento(W, persona, 1);
  }
}
// Enfermedades que no se curan solas: [nombre, semanas de tratamiento]
const ENFERMEDADES = [
  ['una neumonía', 2],
  ['una operación', 3],
  ['un problema del corazón', 6],
  ['un tratamiento oncológico', 14]
];
function empiezaTratamiento(W, persona, enfermedad, semanas) {
  const i = enfermedad === undefined ? Math.min(3, Math.floor(tiraDado(W, 'mal' + persona.id) * (persona.age > 50 ? 4 : 3))) : enfermedad;
  persona.tx = { k: i, n: semanas || ENFERMEDADES[i][1], w: 0, at: null };
  persona.sick = Math.max(persona.sick || 0, persona.tx.n * 7 + 10);
  anotaNovedad(W, persona.h, `${persona.n} ${persona.ap} necesita atención por ${ENFERMEDADES[i][0]}.`, 'mal');
}
function semanaDeClinica(W) {
  // turnos de la semana: atiende el que tiene lugar; quien no consigue turno espera sin mejorar
  const disponibles = filtro => W.p.filter(p => filtro(p) && !p.sick && !p.leave && !p.vac).length;
  let enHospital = Math.floor(disponibles(p => p.job === 'gob' && place(p) === PAPEL.hospital) * 1.5),
    enClinica = disponibles(p => p.job === PAPEL.clinica) * 2;
  for (const persona of W.p.filter(p => p.tx && !p.away).sort((x, y) => y.tx.w - x.tx.w)) {
    const cuenta = W.a[persona.h],
      tratamiento = persona.tx,
      costo = 130 * W.px[PAPEL.clinica],
      estaba = tratamiento.at;
    tratamiento.at = null;
    if (cuenta.prep && enClinica) {
      enClinica--;
      tratamiento.at = PAPEL.clinica;
      vendeAlHogar(W, persona.h, PAPEL.clinica, Math.min(costo * 0.2, cuenta.dep), 'Tratamiento médico', persona.n);
    } else if (enHospital) {
      enHospital--;
      tratamiento.at = PAPEL.hospital;
      pagaElEstado(W, PAPEL.remedios, 45 * W.px[PAPEL.remedios], 'Insumos del hospital');
    } else if (enClinica && (cuenta.dep > costo * 1.5 || pideAyuda(W, persona.h, costo * 1.2, 'pagar un tratamiento') >= costo)) {
      enClinica--;
      tratamiento.at = PAPEL.clinica;
      vendeAlHogar(W, persona.h, PAPEL.clinica, costo, 'Tratamiento médico', persona.n);
    }
    if (!tratamiento.at) {
      tratamiento.w++;
      if (tratamiento.w === 1 || estaba)
        anotaNovedad(W, persona.h, `${persona.n} ${persona.ap} no consiguió turno para su tratamiento y sigue esperando.`, 'mal');
    } else if ((tratamiento.n -= 1 + 0.7 * avanceTecnico(W, 'trata')) <= 0) {
      delete persona.tx;
      persona.sick = 10;
      anotaNovedad(
        W,
        persona.h,
        `${persona.n} ${persona.ap} terminó su tratamiento ${tratamiento.at === PAPEL.hospital ? 'en el hospital' : 'en la clínica'}.`,
        'bien'
      );
      continue;
    }
    persona.sick = Math.max(persona.sick, Math.ceil(tratamiento.n) * 7 + 10);
  }
}
function saludDelMes(W) {
  // enfermedades, accidentes, muertes y nacimientos del mes
  const personalEn = lugar => W.p.filter(p => p.job === 'gob' && place(p) === lugar && !p.sick && !p.leave && !p.vac).length,
    chicos = W.p.filter(p => p.t === 'menor' && p.age >= 5).length;
  W.hosp = acotaEntre(personalEn(PAPEL.hospital) / (W.p.length / 44), 0.3, 1.3);
  W.escu = acotaEntre(personalEn(PAPEL.escuela) / Math.max(1, chicos / 9), 0.3, 1.3);
  for (const persona of W.p.slice()) {
    const cuenta = W.a[persona.h],
      riesgo = GASTO_EN_SEGURIDAD[persona.job];
    if (
      riesgo &&
      !persona.sick &&
      !persona.leave &&
      tiraDado(W, 'acc' + persona.id) <
        (((riesgo * (1.6 - (1.2 * reglaPara(W, 'segu', persona.job)) / 100)) / Math.sqrt(W.infra)) * W.r.s_acc) / 100
    ) {
      accidenteDeTrabajo(W, persona, tiraDado(W, 'sev' + persona.id));
      continue;
    }
    if (
      !persona.sick &&
      tiraDado(W, 'enf' + persona.id) <
        ((FIJO.enf *
          (persona.age > 60 ? 2.5 : 1) *
          (cuenta.cov < 0.7 ? 1.7 : 1) *
          sano(W) *
          (W.a[persona.h].sin ? FIJO.vClo : 1) *
          W.r.s_enf) /
          100) *
          (1 + ((0.5 * W.r.s_est) / 100) * ondaAnual(fechaDelDia(W.day).m, 6))
    ) {
      persona.sick = Math.round((20 + 60 * tiraDado(W, 'dura' + persona.id)) * (cuenta.prep ? 0.6 : 1.4 - 0.4 * W.hosp));
      persona.acc = 0;
      if (tiraDado(W, 'trt' + persona.id) < W.r.s_trt / 100) empiezaTratamiento(W, persona);
    }
    if (tiraDado(W, 'fin' + persona.id) < riesgoDeMorir(W, persona)) fallece(W, persona, persona.sick ? 'después de una enfermedad' : '');
  }
  for (const casa of hogaresHabitados(W)) {
    const pareja = deCasa(W, casa).filter(p => p.par !== undefined && p.age >= 20 && p.age <= 41);
    if (
      pareja.length === 2 &&
      mujer(pareja[0]) !== mujer(pareja[1]) &&
      deCasa(W, casa).filter(p => p.t === 'menor').length < 3 &&
      tiraDado(W, 'nace' + casa) < Math.min(0.6, (((0.1 / 12) * W.r.env * W.r.s_nac) / 100) * (1 + reglaPara(W, 'expe', casa) / 150))
    ) {
      const bebe = nacimiento(W, casa, pareja.find(mujer));
      anotaNovedad(W, casa, `Nació ${bebe.n} en ${W.a[casa].n}.`, 'bien');
    }
  }
}
function estudian(W) {
  // lo que sabe cada uno: la computadora con internet es la diferencia
  for (const persona of W.p) {
    const cuenta = W.a[persona.h],
      conectado = cuenta.dur.compu && cuenta.net;
    let suma = 0;
    if (persona.t === 'menor' && persona.age >= 5)
      suma = (0.34 * W.escu + (conectado ? (0.22 * W.r.s_apr) / 100 : 0)) * (cuenta.cov < 0.7 ? 0.6 : 1) * W.r.env;
    else if (persona.t === 'activo') suma = 0.02 + (conectado ? (0.14 * W.r.s_apr) / 100 : 0) + (persona.job ? 0.02 : -0.05);
    const sabe = acotaEntre(persona.edu + suma, 5, 100),
      ganancia = sabe - persona.edu;
    persona.edu = sabe;
    if (persona.job && ganancia > 0) {
      const factor = 1 + ganancia * 0.004;
      persona.k *= factor;
      persona.b *= factor;
      persona.w *= factor;
    } // sabe más, rinde más y cobra más
  }
}
// ───────── viajes y ahorro en dólares ─────────
const VIA = { avion: ['Avión', 130, 26], bus: ['Ómnibus', 35, 13], auto: ['Auto', 12, 13] }; // pasaje y gasto por persona y por día, a precios iniciales
const costoDelViaje = (W, cuantos, dias, medio) => (cuantos * (VIA[medio][1] + VIA[medio][2] * dias) * W.tc) / TC0;
function plan(W, casa, ids, desde, hasta, medio) {
  // reserva un viaje; se paga al salir y durante la estadía
  if (!(hasta > desde) || desde <= W.day || !VIA[medio] || (medio === 'auto' && !autoAnda(W.a[casa]))) return false;
  ids =
    ids && ids.length
      ? ids
      : deCasa(W, casa)
          .slice()
          .map(p => p.id);
  if (!ids.length) return false;
  W.trips.push({ id: W.tid++, h: casa, ids, from: desde, to: Math.min(hasta, desde + 90), via: medio });
  return true;
}
function terminaElViaje(W, viaje, viajan, motivo) {
  viajan.forEach(p => {
    p.away = 0;
    p.vac = 0;
  });
  W.trips = W.trips.filter(x => x !== viaje);
  if (motivo) anotaNovedad(W, viaje.h, motivo, 'mal');
}
function saleDeViaje(W, viaje, viajan, nombre) {
  // paga el pasaje y parte; dice si pudo
  const cuenta = W.a[viaje.h],
    cuantos = viajan.length,
    termina = motivo => terminaElViaje(W, viaje, viajan, motivo);
  const pasaje = (cuantos * VIA[viaje.via][1] * W.tc) / TC0,
    semana = (cuantos * VIA[viaje.via][2] * 7 * W.tc) / TC0;
  if (viajan.some(p => p.sick) || (viaje.via !== 'auto' && cupoDeDolares(W, viaje.h, pasaje + semana) < (pasaje + semana) * 0.5)) {
    termina(viajan.some(p => p.sick) ? `${nombre} suspendió el viaje por enfermedad.` : `${nombre} no pudo viajar: no consiguió dólares.`);
    return false;
  }
  if (cuenta.dep < pasaje + semana) pagaConTarjeta(W, viaje.h, pasaje + semana - cuenta.dep);
  if (cuenta.dep < pasaje) {
    termina(`${nombre} suspendió el viaje: no le alcanzó la plata.`);
    return false;
  }
  if (viaje.via === 'bus' && !hay(W, PAPEL.colectivo)) {
    termina(`${nombre} no pudo viajar: no hay colectivo.`);
    return false;
  }
  if (viaje.via === 'avion') gastaAfuera(W, viaje.h, pasaje, 'Pasajes');
  else
    vendeAlHogar(
      W,
      viaje.h,
      viaje.via === 'bus' ? PAPEL.colectivo : PAPEL.combustible,
      pasaje,
      viaje.via === 'bus' ? 'Pasajes' : 'Nafta y gasoil'
    );
  viaje.on = 1;
  cuenta.trip = W.day;
  viajan.forEach(p => {
    p.away = 1;
    if (p.job) p.vac = 1;
  });
  anotaNovedad(W, viaje.h, `${nombre} salió de viaje en ${VIA[viaje.via][0].toLowerCase()}.`, 'bien');
  return true;
}
function pagaLaEstadia(W, viaje, viajan, nombre) {
  // una semana de gastos; si no alcanza, vuelven antes
  const cuenta = W.a[viaje.h],
    cuantos = viajan.length,
    termina = motivo => terminaElViaje(W, viaje, viajan, motivo);
  const gasto = (cuantos * VIA[viaje.via][2] * Math.min(7, viaje.to - W.day) * W.tc) / TC0;
  if (cuenta.dep < gasto) pagaConTarjeta(W, viaje.h, gasto - cuenta.dep);
  const x = gastaAfuera(W, viaje.h, Math.min(gasto, cuenta.dep), 'Gastos de viaje');
  if (x < gasto * 0.4) termina(`${nombre} volvió antes: ${cuenta.dep < gasto * 0.5 ? 'se quedó sin plata' : 'llegó al tope de dólares'}.`);
}
function salenDeViaje(W) {
  const viajeros = viaje => W.p.filter(p => viaje.ids.includes(p.id) && p.h === viaje.h);
  for (const viaje of W.trips.slice()) {
    if (W.day < viaje.from) continue;
    const viajan = viajeros(viaje),
      cuenta = W.a[viaje.h];
    if (!viajan.length) {
      terminaElViaje(W, viaje, viajan);
      continue;
    }
    const nombre = viajan.length === 1 ? viajan[0].n + ' ' + viajan[0].ap : cuenta.n;
    if (!viaje.on && !saleDeViaje(W, viaje, viajan, nombre)) continue;
    if (W.day >= viaje.to) {
      terminaElViaje(W, viaje, viajan);
      anotaNovedad(W, viaje.h, `${nombre} volvió del viaje.`, '');
      continue;
    }
    if ((W.day - viaje.from) % 7 === 0) pagaLaEstadia(W, viaje, viajan, nombre);
  }
}
function planeanVacaciones(W, casas) {
  // al empezar enero, febrero y julio cada hogar mira si puede
  const fecha = fechaDelDia(W.day);
  if (![0, 1, 6].includes(fecha.m)) return;
  for (const casa of casas) {
    const cuenta = W.a[casa],
      cuantos = cuenta.np,
      dias = 7 + Math.floor(tiraDado(W, 'largo' + casa) * 8);
    if (
      W.day - cuenta.trip < 270 ||
      W.trips.some(t => t.h === casa) ||
      casa === 'h19' ||
      casa === FIJA ||
      tiraDado(W, 'viaje' + casa) >
        (((fecha.m === 6 ? 0.3 : 0.45) * W.r.s_via) / 100) * gustoDeLaCasa(W, cuenta, 'via') * (1 + reglaPara(W, 'expe', casa) / 100)
    )
      continue;
    const medio = cuenta.dep > 3.2 * costoDelViaje(W, cuantos, dias, 'avion') ? 'avion' : cuenta.dur.auto ? 'auto' : 'bus';
    if (cuenta.dep < 2.2 * costoDelViaje(W, cuantos, dias, medio) || cuenta.y < (cuenta.fijo || 1e9) * 1.7) continue;
    const desde = W.day + (fecha.m === 6 ? 9 : 2) + Math.floor(tiraDado(W, 'sale' + casa) * (fecha.m === 6 ? 6 : 14));
    plan(W, casa, null, desde, desde + dias, medio);
  }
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

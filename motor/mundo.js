/* Economía Espejo · Crea un pueblo nuevo a partir de una semilla. */
'use strict';

// ───────── creación del mundo ─────────
function creaPueblo(seed, log, border, lugarPedido) {
  // lugarPedido: la ficha del lugar (poblacion.js). Si no se dice, el pueblo del comienzo
  const datos = lugar(lugarPedido),
    CASAS0 = censo0(datos, seed || 7),
    escala = CASAS0.reduce((t, f) => t + f[4].length, 0) / GENTE0;
  const W = { ...puebloSinSuministros(), ...puebloSinSociedad(), ...puebloSinProductos(), ...puebloSinCuentas(seed, log, border) };
  const NOHAY = lugaresSin(datos);
  if (NOHAY.size) W.lug = datos;
  if (escala > 1) W.hh = CASAS0.map(f => f[0]);
  if (datos.cosas) {
    W.queda = [{ id: 0, d: 1, tit: 'Punto de partida', reg: datos.cosas.map(c => ({ v: 'tiene', ...c })), cum: {} }];
    W.lug = datos;
  }
  for (const id in NODES) W.a[id] = { id, k: NODES[id][0], n: NODES[id][1], cum: 0 };
  const adultos = creaLasCasasDelPueblo(W, CASAS0);
  preparaLosHogares(W);
  const cajas = capitalizaLasEmpresas(W, datos, escala);
  for (const empresa of [...Object.keys(cajas), ...W.neg, ...BANKS, 'bc']) W.a[empresa].n0 = W.p.filter(p => p.job === empresa).length;
  llenaLasGondolas(W);
  for (const firma of NOHAY) if (W.a[firma] && W.a[firma].k === 'empresa') nuncaAbrio(W, firma);
  abreLaPlataDelEstadoYLosBancos(W, escala);
  arrancaLasCuentas(W, adultos);
  return W;
}

function puebloSinSuministros() {
  return {
    v: 11,
    ep: EPOCH,
    bar: BAR0(),
    fer: { ...FERIA0 },
    aj: {},
    dmd: {},
    rat: {},
    falS: {},
    luz: { emb: 0.72, per: 0, cut: 0, mc: 0, n: 0, imp: 0, rot: 0, lin: 0, ps: 0, vende: 0 },
    agua: { cut: 0, q: 1, mc: 0, mq: 0, n: 0, rot: 0, suc: 0 },
    gnl: { st: 1300, d: 850, cut: 0, nave: 0, tra: 0 },
    sci: { k: 0, meta: 26, foco: '', fund: 0, av: {}, l: [], g: 0 }
  };
}
function puebloSinSociedad() {
  return {
    pro: { reg: 'priv', wk: {}, exr: 0, pre: null },
    bol: {
      on: Object.fromEntries(COT.map(f => [f, 1])),
      p: {},
      p0: {},
      n: {},
      h: {},
      o: {},
      ops: [],
      vm: 0,
      mood: 0,
      gr: { p: 1, h: [], fwd: null }
    },
    eh: {},
    ph: {},
    yl: { [PAPEL.cooperativa]: 1, [PAPEL.estancia]: 1 },
    pend: [],
    runs: {},
    past: [],
    sky: null,
    ins: 1,
    qb: 0,
    qv: 1,
    corP: 0,
    fear: 0,
    club: { n: 0, vol: 0, l: [] },
    lent: [],
    fam: [],
    fr: [],
    own: JSON.parse(JSON.stringify(DUEÑOS_INICIALES)),
    nid: 0,
    dead: [],
    born: 0,
    gone: 0,
    fmi: { left: 0, wait: 0, grace: 0, quota: 0, bad: 0 },
    land: {
      o: QUIEN_TRABAJA_EL_LOTE.map((e, k) => (k < 12 ? PAPEL.estancia : k === 12 ? PAPEL.cooperativa : 'gob')),
      p: 17000,
      r: 0,
      n: 0
    },
    infra: 1,
    laws: [],
    lid: 1,
    acts: []
  };
}
function puebloSinProductos() {
  return {
    sale: Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    brt: Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    hp: 21500,
    hs: 0,
    built: 0,
    matl: MATS.map(() => 0),
    matx: MATS.map(() => 0),
    brv: Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    loc: Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    mk: Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    dn: 0,
    tcM: TC0,
    trips: [],
    tid: 0,
    silo: 0,
    herd: { [PAPEL.estancia]: 230, [PAPEL.cooperativa]: 110 },
    pcm: PRECIO_DE_PRODUCTOR[12],
    hosp: 1,
    escu: 1,
    oil: 0,
    px: Object.fromEntries(AJUSTAN_PRECIO.map(f => [f, 1]))
  };
}
function puebloSinCuentas(seed, log, border) {
  return {
    border: border || 'pais',
    ov: {},
    nat: 0,
    pairN: {},
    pairs: {},
    seed: seed || 7,
    log: !!log,
    day: 0,
    tc: TC0,
    r: reglasIniciales(),
    auto: [],
    shock: {},
    a: {},
    p: [],
    tx: [],
    ev: [],
    news: [],
    hist: [],
    flu: {},
    piE: 0,
    cpi: 100,
    cpiP: 100,
    gIdx: 1,
    alqIdx: 1,
    alqN: 0,
    newCred: 0,
    emi: 0,
    usd0: 5000,
    ps: PRODUCTOS_DEL_PUEBLO.map(g => g.p),
    pd: PRECIO_DE_PRODUCTOR.map(p => p * (1 + MD0)),
    pc: PRECIO_DE_PRODUCTOR.slice(),
    pf: PF0,
    scar: Array(CANTIDAD_DE_PRODUCTOS).fill(1),
    frozen: null,
    dem: Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    miss: Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    expAcc: 0,
    made: 0,
    fuelLeft: 0,
    exp: 0,
    imp: 0,
    cons: 0,
    gw: 0
  };
}
function creaLasCasasDelPueblo(W, censo) {
  // cada casa con su gente, sus cosas y su cuenta. Devuelve cuántos adultos equivalentes hay en el pueblo
  let adultos = 0;
  for (const [id, apellido, bank, opciones, miembros] of censo) {
    const { adultosCasa, y, integrantes } = creaLosIntegrantes(W, id, apellido, opciones, miembros);
    enlazaLaFamilia(integrantes, opciones);
    adultos += adultosCasa;
    const duran = reparteLasCosas(id, opciones, miembros);
    W.a[id] = abreLaCuentaDeCasa(id, apellido, bank, opciones, miembros, { adultosCasa, y, duran });
    conectaLaCasa(W, id, duran);
  }
  return adultos;
}
function creaLosIntegrantes(W, id, apellido, opciones, miembros) {
  let adultosCasa = 0,
    y = 0;
  const integrantes = [];
  miembros.forEach(([nombre, edad, oficio, sueldo, cargo, extra]) => {
    adultosCasa += partePorEdad(edad);
    const persona = creaLaPersona(W, id, apellido, opciones, { nombre, edad, oficio, sueldo, cargo });
    y += persona.t === 'menor' ? 40 : persona.t === 'jubilado' ? 230 : oficio ? sueldo * 0.9 : persona.t === 'activo' ? 150 : 0;
    persona.mm = (persona.id * 5 + 3) % 12;
    integrantes.push(persona);
    W.p.push(persona);
    if (extra) {
      const { pa: padres, ...resto } = extra;
      Object.assign(persona, resto);
      persona.an = { v: 0, w: '', d: W.day };
      if (padres.length) persona.hp = padres;
    }
  });
  return { adultosCasa, y, integrantes };
}
function creaLaPersona(W, id, apellido, opciones, datos) {
  const { nombre, edad, oficio, sueldo, cargo } = datos;
  const etapa = edad < 18 ? 'menor' : edad >= 65 ? 'jubilado' : oficio === false ? 'inactivo' : 'activo';
  return {
    id: W.nid++,
    h: id,
    n: nombre,
    ap: opciones.par === null ? '' : apellido,
    age: edad,
    t: etapa,
    job: oficio || null,
    w: sueldo || 0,
    b: sueldo || 1,
    k: 1,
    edu:
      etapa === 'menor' ? Math.max(0, edad - 5) * 4 : acotaEntre(oficio ? 30 + (sueldo - 300) / 8 : etapa === 'jubilado' ? 40 : 35, 15, 95),
    pos: cargo || (etapa === 'menor' ? (edad < 4 ? 'Bebé' : 'Estudiante') : etapa === 'jubilado' ? 'Jubilado/a' : 'Busca trabajo'),
    since: 0
  };
}
function enlazaLaFamilia(integrantes, opciones) {
  for (const persona of integrantes)
    if (persona.hp) {
      persona.pa = persona.hp.map(i => integrantes[i].id);
      delete persona.hp;
    }
  if (opciones.par) {
    integrantes[opciones.par[0]].par = integrantes[opciones.par[1]].id;
    integrantes[opciones.par[1]].par = integrantes[opciones.par[0]].id;
  }
}
function reparteLasCosas(id, opciones, miembros) {
  const tiene = opciones.dur || '',
    duran = {};
  for (const [letra, cosa] of [
    ['h', 'hela'],
    ['c', 'compu'],
    ['a', 'auto']
  ])
    if (tiene.includes(letra))
      duran[cosa] = Math.round(
        DURABLES[cosa][2] * (0.25 + (0.7 * ((id.charCodeAt(1) * 7 + id.length * 13 + cosa.length * 5 + miembros.length * 3) % 10)) / 10)
      );
  return duran;
}
function abreLaCuentaDeCasa(id, apellido, bank, opciones, miembros, datos) {
  const { adultosCasa, y, duran } = datos;
  const tiene = opciones.dur || '';
  return {
    id,
    k: 'hogar',
    lot: opciones.lot || 0,
    n:
      opciones.lot === 2
        ? 'Casa de fin de semana'
        : opciones.lot
          ? 'Terreno'
          : !miembros.length
            ? 'Casa vacía'
            : opciones.par === null
              ? apellido
              : 'Familia ' + apellido,
    s: apellido,
    np: miembros.length,
    niv: opciones.niv,
    sin: opciones.sin || 0,
    bank,
    dep: opciones.dep,
    loan: 0,
    hipo: opciones.hipo || 0,
    cum: 0,
    ae: adultosCasa,
    y,
    alq: opciones.alq || null,
    am: opciones.am || 1,
    prop: opciones.prop || opciones.alq || id,
    dur: duran,
    prep: tiene.includes('p'),
    net: !!duran.compu,
    kin: null,
    cov: 1,
    piE: 0,
    piW: 0,
    mem: PRODUCTOS_DEL_PUEBLO.map(g => g.p),
    late: 0,
    wPrev: 0,
    owe: 0,
    froz: 0,
    card: 0,
    cl: 0,
    usd: 0,
    dE: 0,
    trip: -400
  };
}
function conectaLaCasa(W, id, duran) {
  if (!quierePc(W, id)) delete duran.compu;
  W.a[id].net = !!duran.compu || conectan(W, id) > 0;
  W.a[id].wPrev = sumaDe(
    deCasa(W, id)
      .filter(p => p.job)
      .map(p => p.w)
  );
}
function preparaLosHogares(W) {
  for (const [i, casa] of hogares(W).entries()) {
    const cuenta = W.a[casa];
    actualizaHogar(W, casa);
    if (cuenta.np) despensa(W, casa, i % 7 || 7);
    cuenta.cat = cuenta.cat0 = 0;
    cuenta.fc = cuenta.fcs = 0;
    cuenta.gus = Object.fromEntries(GUSTOS_DE_LA_CASA.map(k => [k, +(1 + 0.4 * azarFijo(W, k + casa)).toFixed(2)]));
  }
  W.com = 'algunos';
  Object.assign(deCasa(W, FIJA)[0], { fijo: 1, diet: 'veg' });
  actualizaHogar(W, FIJA);
  W.a[FIJA].n = W.a[FIJA].s = 'Santino Giampietro';
  abreLocales(W);
  armaAmistades(W);
  Ficha.pon(W);
  nucleo(W);
  for (const casa of hogares(W)
    .filter(casa => W.a[casa].np && !W.a[casa].lot && deCasa(W, casa).some(p => p.job === PAPEL.cooperativa || p.job === PAPEL.estancia))
    .slice(0, 5))
    W.a[casa].vaca = 1;
}
function capitalizaLasEmpresas(W, datos, escala) {
  const cajas = Object.fromEntries(Object.entries(CAJA0).map(([f, v]) => [f, [...v]]));
  if (escala > 1) {
    W.esc = escala;
    W.lug = datos;
    W.usd0 *= escala;
    W.gnl.st *= escala;
    W.gnl.d *= escala;
    for (const firma in W.herd) W.herd[firma] *= escala;
    for (const firma in cajas) cajas[firma][1] *= escala;
  }
  for (const firma in cajas)
    Object.assign(W.a[firma], {
      bank: cajas[firma][0],
      dep: cajas[firma][1],
      loan: 0,
      hipo: 0,
      costM: cajas[firma][1] * 0.8,
      prof: cajas[firma][1] * 0.1,
      rev: cajas[firma][1],
      iva: firma === PAPEL.super ? 2000 : firma === PAPEL.combustible ? 220 : 0,
      bad: 0,
      util: 0.85,
      strain: 0,
      piE: 0,
      oi: 1,
      vac: 0,
      maq: 1,
      pol: 'normal',
      acta: [],
      late: 0
    });
  capitalLocales(W);
  return cajas;
}
function llenaLasGondolas(W) {
  PRODUCTOS_DEL_PUEBLO.forEach((producto, i) => {
    W.dem[i] = (producto.q * sumaDe(hogares(W).map(h => W.a[h].bk[i])) * 1.45) / 30;
  });
  for (const firma of [PAPEL.mayorista, PAPEL.cooperativa]) W.a[firma].dem = W.dem.slice();
  W.a[PAPEL.super].cost = PRECIO_DE_PRODUCTOR.map(p => p * (1 + MD0));
  W.a[PAPEL.mayorista].cost = PRECIO_DE_PRODUCTOR.slice();
  W.a[PAPEL.super].st = W.dem.map(d => d * 13);
  W.a[PAPEL.mayorista].st = W.dem.map(d => d * 13);
  W.a[PAPEL.cooperativa].st = W.dem.map((d, i) => (PRODUCTOS_DEL_PUEBLO[i].o === 'L' ? d * 9 : 0));
}
function abreLaPlataDelEstadoYLosBancos(W, escala) {
  Object.assign(W.a.gob, { cta: 5200 * escala, adel: 3000 * escala });
  Object.assign(W.a.bc, { usd: W.usd0 });
  for (const banco of BANKS) {
    let depositos = 0,
      prestamos = 0;
    for (const id in W.a)
      if (W.a[id].bank === banco) {
        depositos += W.a[id].dep;
        prestamos += W.a[id].loan + W.a[id].hipo;
      }
    Object.assign(W.a[banco], { deps: depositos, loans: prestamos, bonos: 4000 * escala, red: 0, res: 0 });
    W.a[banco].res = depositos - prestamos + 500 * escala;
  }
  W.a.ext.cta = 0;
  W.a.ext.n = FRONTERAS[W.border][4];
  if (W.border !== 'pais') Object.assign(W.r, { tas: 3, cop: W.border === 'provincia' ? 25 : 32 });
}
function arrancaLasCuentas(W, adultos) {
  for (const id in W.a) {
    W.a[id].cum = patrimonioFinanciero(W, id);
    W.flu[id] = { in: {}, out: {} };
  }
  W.a.gob.opd = 0;
  W.prev = JSON.parse(JSON.stringify(W.flu));
  W.ae = adultos;
  for (const firma in W.own) armaElDirectorio(W, firma);
  for (const firma in W.bol.on) W.bol.p[firma] = W.bol.p0[firma] = valorDelFondo(W, firma);
  abreLibros(W);
}

// Un papel que nadie cumple: el lugar no abrió nunca. Queda como una empresa cerrada, sin gente, sin dueños y sin plata, y el motor lo trata igual que a una que cerró jugando
function nuncaAbrio(W, firma) {
  const cuenta = W.a[firma];
  Object.assign(cuenta, { shut: 1, nunca: 1, dep: 0, costM: 0, prof: 0, rev: 0, iva: 0, n0: 0, op: 0 });
  if (cuenta.st) cuenta.st = cuenta.st.map(() => 0);
  W.own[firma] = {};
  delete W.bol.on[firma];
  if (W.herd[firma]) W.herd[firma] = 0;
  W.land.o = W.land.o.map(o => (o === firma ? 'gob' : o));
}
const lotes0 = W => QUIEN_TRABAJA_EL_LOTE.map(f => (hay(W, f) ? f : 'gob')); // quién trabaja cada lote del campo; el de un lugar que no está queda para el Estado
const hay = (W, firma) => !!(W.a[firma] && !W.a[firma].shut); // ¿ese lugar existe y está abierto?
// Qué pasa con lo que vendía un lugar que no hay. Una sola regla para todos: lo que es una cosa se trae de afuera, pagando en dólares y con flete; lo que es un servicio no se consigue, y la plata queda en manos de quien iba a pagar
const FLETE = 1.25; // cuánto encarece traer algo de afuera (estimado, el mismo que usan los insumos). Qué papeles venden cosas está en `TRAE`, en datos.js
const papelDe = id => {
  for (const papel in PAPEL) if (PAPEL[papel] === id) return papel;
}; // qué papel cumple ese lugar
const seTrae = (W, id) => !hay(W, id) && TRAE.has(papelDe(id)); // no está, y lo que vendía se puede traer
const precioAfuera = (W, i) => ((precioDeAfueraSinArancel(W, i) || (PRECIO_DE_PRODUCTOR[i] * W.tc) / TC0) * W.r.wal) / 100; // lo que vale un producto fuera del pueblo, al por mayor

// ───────── índices ─────────
const empleadosDe = (W, empresa) => W.p.filter(p => p.job === empresa);
const trabajanHoy = (W, empresa) => empleadosDe(W, empresa).filter(p => !p.sick && !p.leave && !p.vac); // los que hoy están trabajando
const gente = (W, empresa) => {
  let activa = 0,
    falta = 0;
  for (const persona of empleadosDe(W, empresa)) {
    const fuerza = persona.k * Ficha.brio(W, persona);
    if (persona.sick || persona.leave || persona.vac) falta += fuerza;
    else activa += fuerza;
  }
  return activa + (empresa === PAPEL.combustible || empresa === 'luz' || empresa === 'agua' ? 1 : FIJO.cub) * Math.min(falta, activa * 0.5);
}; // a quien falta un tiempo lo cubren en parte los compañeros; un pozo, la represa y la planta de agua siguen andando
const trabajoEfectivo = (W, empresa) =>
  gente(W, empresa) *
  habiles(W, empresa) *
  W.a[empresa].maq *
  W.infra *
  rindePorInsumos(W, empresa) *
  rindeSegunElDueño(W, empresa) *
  rendimientoTecnico(W, empresa) *
  parteQueNoSeCorta(W, empresa) *
  (W.r.tru ? 0.7 + 0.3 * chanceDeTrueque(W) : 1); // trabajo efectivo: gente, lo que sabe, máquinas, calles e insumos

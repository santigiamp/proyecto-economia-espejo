/* Economía Espejo · Crea un pueblo nuevo a partir de una semilla. */
'use strict';

// ───────── creación del mundo ─────────
function create(seed, log, border, L) {
  // L: la ficha del lugar (poblacion.js). Si no se dice, el pueblo del comienzo
  const L1 = lugar(L),
    CASAS0 = censo0(L1, seed || 7),
    k0 = CASAS0.reduce((t, f) => t + f[4].length, 0) / GENTE0;
  const W = {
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
    sci: { k: 0, meta: 26, foco: '', fund: 0, av: {}, l: [], g: 0 },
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
    own: JSON.parse(JSON.stringify(OWN)),
    nid: 0,
    dead: [],
    born: 0,
    gone: 0,
    fmi: { left: 0, wait: 0, grace: 0, quota: 0, bad: 0 },
    land: { o: PLOTS.map((e, k) => (k < 12 ? PAPEL.estancia : k === 12 ? PAPEL.cooperativa : 'gob')), p: 17000, r: 0, n: 0 },
    infra: 1,
    laws: [],
    lid: 1,
    acts: [],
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
    px: Object.fromEntries(PRICED.map(f => [f, 1])),
    border: border || 'pais',
    ov: {},
    nat: 0,
    pairN: {},
    pairs: {},
    seed: seed || 7,
    log: !!log,
    day: 0,
    tc: TC0,
    r: defaults(),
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
    ps: GOODS.map(g => g.p),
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
  const NOHAY = lugaresSin(L1);
  if (NOHAY.size) W.lug = L1;
  if (k0 > 1) W.hh = CASAS0.map(f => f[0]);
  if (L1.cosas) {
    W.queda = [{ id: 0, d: 1, tit: 'Punto de partida', reg: L1.cosas.map(c => ({ v: 'tiene', ...c })), cum: {} }];
    W.lug = L1;
  }
  for (const id in NODES) W.a[id] = { id, k: NODES[id][0], n: NODES[id][1], cum: 0 };
  let AE = 0;
  for (const [id, n, bank, o, pp] of CASAS0) {
    let ae = 0,
      y = 0;
    const ids = [];
    pp.forEach(([nm, age, job, w, pos, mas]) => {
      const t = age < 18 ? 'menor' : age >= 65 ? 'jubilado' : job === false ? 'inactivo' : 'activo';
      ae += adult(age);
      y += t === 'menor' ? 40 : t === 'jubilado' ? 230 : job ? w * 0.9 : t === 'activo' ? 150 : 0;
      const p = {
        id: W.nid++,
        h: id,
        n: nm,
        ap: o.par === null ? '' : n,
        age,
        t,
        job: job || null,
        w: w || 0,
        b: w || 1,
        k: 1,
        edu: t === 'menor' ? Math.max(0, age - 5) * 4 : clamp(job ? 30 + (w - 300) / 8 : t === 'jubilado' ? 40 : 35, 15, 95),
        pos: pos || (t === 'menor' ? (age < 4 ? 'Bebé' : 'Estudiante') : t === 'jubilado' ? 'Jubilado/a' : 'Busca trabajo'),
        since: 0
      };
      p.mm = (p.id * 5 + 3) % 12;
      ids.push(p);
      W.p.push(p);
      if (mas) {
        const { pa, ...q } = mas;
        Object.assign(p, q);
        p.an = { v: 0, w: '', d: W.day };
        if (pa.length) p.hp = pa;
      }
    });
    for (const p of ids)
      if (p.hp) {
        p.pa = p.hp.map(i => ids[i].id);
        delete p.hp;
      }
    if (o.par) {
      ids[o.par[0]].par = ids[o.par[1]].id;
      ids[o.par[1]].par = ids[o.par[0]].id;
    }
    AE += ae;
    const D = o.dur || '',
      dur = {};
    for (const [c, k] of [
      ['h', 'hela'],
      ['c', 'compu'],
      ['a', 'auto']
    ])
      if (D.includes(c))
        dur[k] = Math.round(
          DUR[k][2] * (0.25 + (0.7 * ((id.charCodeAt(1) * 7 + id.length * 13 + k.length * 5 + pp.length * 3) % 10)) / 10)
        );
    W.a[id] = {
      id,
      k: 'hogar',
      lot: o.lot || 0,
      n: o.lot === 2 ? 'Casa de fin de semana' : o.lot ? 'Terreno' : !pp.length ? 'Casa vacía' : o.par === null ? n : 'Familia ' + n,
      s: n,
      np: pp.length,
      niv: o.niv,
      sin: o.sin || 0,
      bank,
      dep: o.dep,
      loan: 0,
      hipo: o.hipo || 0,
      cum: 0,
      ae,
      y,
      alq: o.alq || null,
      am: o.am || 1,
      prop: o.prop || o.alq || id,
      dur,
      prep: D.includes('p'),
      net: !!dur.compu,
      kin: null,
      cov: 1,
      piE: 0,
      piW: 0,
      mem: GOODS.map(g => g.p),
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
    if (!quierePc(W, id)) delete dur.compu;
    W.a[id].net = !!dur.compu || conectan(W, id) > 0;
    W.a[id].wPrev = sum(
      deCasa(W, id)
        .filter(p => p.job)
        .map(p => p.w)
    );
  }
  for (const [i, h] of hogares(W).entries()) {
    const a = W.a[h];
    actualizaHogar(W, h);
    if (a.np) despensa(W, h, i % 7 || 7);
    a.cat = a.cat0 = 0;
    a.fc = a.fcs = 0;
    a.gus = Object.fromEntries(TASTE.map(k => [k, +(1 + 0.4 * noise(W, k + h)).toFixed(2)]));
  }
  W.com = 'algunos';
  Object.assign(deCasa(W, FIJA)[0], { fijo: 1, diet: 'veg' });
  actualizaHogar(W, FIJA);
  W.a[FIJA].n = W.a[FIJA].s = 'Santino Giampietro';
  abreLocales(W);
  friends0(W);
  Ficha.pon(W);
  nucleo(W);
  for (const h of hogares(W)
    .filter(h => W.a[h].np && !W.a[h].lot && deCasa(W, h).some(p => p.job === PAPEL.cooperativa || p.job === PAPEL.estancia))
    .slice(0, 5))
    W.a[h].vaca = 1;
  const F = Object.fromEntries(Object.entries(CAJA0).map(([f, v]) => [f, [...v]]));
  if (k0 > 1) {
    W.esc = k0;
    W.lug = L1;
    W.usd0 *= k0;
    W.gnl.st *= k0;
    W.gnl.d *= k0;
    for (const f in W.herd) W.herd[f] *= k0;
    for (const f in F) F[f][1] *= k0;
  }
  for (const f in F)
    Object.assign(W.a[f], {
      bank: F[f][0],
      dep: F[f][1],
      loan: 0,
      hipo: 0,
      costM: F[f][1] * 0.8,
      prof: F[f][1] * 0.1,
      rev: F[f][1],
      iva: f === PAPEL.super ? 2000 : f === PAPEL.combustible ? 220 : 0,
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
  for (const e of [...Object.keys(F), ...W.neg, ...BANKS, 'bc']) W.a[e].n0 = W.p.filter(p => p.job === e).length;
  GOODS.forEach((g, i) => {
    W.dem[i] = (g.q * sum(hogares(W).map(h => W.a[h].bk[i])) * 1.45) / 30;
  });
  for (const f of [PAPEL.mayorista, PAPEL.cooperativa]) W.a[f].dem = W.dem.slice();
  W.a[PAPEL.super].cost = PRECIO_DE_PRODUCTOR.map(p => p * (1 + MD0));
  W.a[PAPEL.mayorista].cost = PRECIO_DE_PRODUCTOR.slice();
  W.a[PAPEL.super].st = W.dem.map(d => d * 13);
  W.a[PAPEL.mayorista].st = W.dem.map(d => d * 13);
  W.a[PAPEL.cooperativa].st = W.dem.map((d, i) => (GOODS[i].o === 'L' ? d * 9 : 0));
  for (const f of NOHAY) if (W.a[f] && W.a[f].k === 'empresa') nuncaAbrio(W, f);
  Object.assign(W.a.gob, { cta: 5200 * k0, adel: 3000 * k0 });
  Object.assign(W.a.bc, { usd: W.usd0 });
  for (const b of BANKS) {
    let d = 0,
      l = 0;
    for (const id in W.a)
      if (W.a[id].bank === b) {
        d += W.a[id].dep;
        l += W.a[id].loan + W.a[id].hipo;
      }
    Object.assign(W.a[b], { deps: d, loans: l, bonos: 4000 * k0, red: 0, res: 0 });
    W.a[b].res = d - l + 500 * k0;
  }
  W.a.ext.cta = 0;
  W.a.ext.n = BORDERS[W.border][4];
  if (W.border !== 'pais') Object.assign(W.r, { tas: 3, cop: W.border === 'provincia' ? 25 : 32 });
  for (const id in W.a) {
    W.a[id].cum = patrimonioFinanciero(W, id);
    W.flu[id] = { in: {}, out: {} };
  }
  W.a.gob.opd = 0;
  W.prev = JSON.parse(JSON.stringify(W.flu));
  W.ae = AE;
  for (const f in W.own) board(W, f);
  for (const f in W.bol.on) W.bol.p[f] = W.bol.p0[f] = fundV(W, f);
  abreLibros(W);
  return W;
}

// Un papel que nadie cumple: el lugar no abrió nunca. Queda como una empresa cerrada, sin gente, sin dueños y sin plata, y el motor lo trata igual que a una que cerró jugando
function nuncaAbrio(W, f) {
  const a = W.a[f];
  Object.assign(a, { shut: 1, nunca: 1, dep: 0, costM: 0, prof: 0, rev: 0, iva: 0, n0: 0, op: 0 });
  if (a.st) a.st = a.st.map(() => 0);
  W.own[f] = {};
  delete W.bol.on[f];
  if (W.herd[f]) W.herd[f] = 0;
  W.land.o = W.land.o.map(o => (o === f ? 'gob' : o));
}
const lotes0 = W => PLOTS.map(f => (hay(W, f) ? f : 'gob')); // quién trabaja cada lote del campo; el de un lugar que no está queda para el Estado
const hay = (W, f) => !!(W.a[f] && !W.a[f].shut); // ¿ese lugar existe y está abierto?
// Qué pasa con lo que vendía un lugar que no hay. Una sola regla para todos: lo que es una cosa se trae de afuera, pagando en dólares y con flete; lo que es un servicio no se consigue, y la plata queda en manos de quien iba a pagar
const FLETE = 1.25; // cuánto encarece traer algo de afuera (estimado, el mismo que usan los insumos). Qué papeles venden cosas está en `TRAE`, en datos.js
const papelDe = id => {
  for (const k in PAPEL) if (PAPEL[k] === id) return k;
}; // qué papel cumple ese lugar
const seTrae = (W, id) => !hay(W, id) && TRAE.has(papelDe(id)); // no está, y lo que vendía se puede traer
const precioAfuera = (W, i) => ((world(W, i) || (PRECIO_DE_PRODUCTOR[i] * W.tc) / TC0) * W.r.wal) / 100; // lo que vale un producto fuera del pueblo, al por mayor

// ───────── índices ─────────
const empleadosDe = (W, e) => W.p.filter(p => p.job === e);
const trabajanHoy = (W, e) => empleadosDe(W, e).filter(p => !p.sick && !p.leave && !p.vac); // los que hoy están trabajando
const gente = (W, e) => {
  let v = 0,
    f = 0;
  for (const p of empleadosDe(W, e)) {
    const k = p.k * Ficha.brio(W, p);
    if (p.sick || p.leave || p.vac) f += k;
    else v += k;
  }
  return v + (e === PAPEL.combustible || e === 'luz' || e === 'agua' ? 1 : FIJO.cub) * Math.min(f, v * 0.5);
}; // a quien falta un tiempo lo cubren en parte los compañeros; un pozo, la represa y la planta de agua siguen andando
const trabajoEfectivo = (W, e) =>
  gente(W, e) *
  habiles(W, e) *
  W.a[e].maq *
  W.infra *
  inputs(W, e) *
  zeal(W, e) *
  rendimientoTecnico(W, e) *
  grid(W, e) *
  (W.r.tru ? 0.7 + 0.3 * chanceDeTrueque(W) : 1); // trabajo efectivo: gente, lo que sabe, máquinas, calles e insumos

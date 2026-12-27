/* Economía Espejo · Qué consume cada uno, nacer, enfermarse, aprender, viajar, mudarse, morir y heredar. */
'use strict';

const adult = age => (age < 4 ? 0.4 : age < 14 ? 0.65 : age < 65 ? 1 : 0.8); // cuánto consume cada edad, en adultos
// ───────── comportamiento humano ─────────
const DIETS = {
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
const BYAGE = {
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
const taste = (p, i) => {
  let h = Math.imul(p.id + 11, 2654435761) ^ Math.imul(i + 3, 1597334677);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return 0.65 + (0.7 * (h >>> 0)) / 4294967295;
};
const usual = (p, i) => {
  const m = DIETS[p.diet || 'nor'][1][i],
    b = BYAGE[GOODS[i].n];
  return adult(p.age) * (m === undefined ? 1 : m) * (b ? b[p.age < 4 ? 0 : p.age < 14 ? 1 : p.age < 65 ? 2 : 3] : 1) * taste(p, i);
}; // en veces la cantidad habitual de un adulto
const wants = (p, i) => usual(p, i) * (p.can && p.can[i] !== undefined ? p.can[i] : 1);
function setBasket(W, p, i, k) {
  // cuánto consume una persona de un producto, en veces lo suyo de siempre; null lo vuelve atrás
  if (k === null || k === 1) {
    if (p.can) {
      delete p.can[i];
      if (!Object.keys(p.can).length) delete p.can;
    }
  } else (p.can = p.can || {})[i] = clamp(k, 0, 20);
  actualizaHogar(W, p.h);
}
function setDiet(W, l, x) {
  for (const p of l)
    if (p.fijo) continue;
    else if (x === 'nor') delete p.diet;
    else p.diet = x;
  for (const h of new Set(l.map(p => p.h))) actualizaHogar(W, h);
}
const consumoMensual = (a, i) => GOODS[i].q * (a.bk ? a.bk[i] : a.ae) * (a.ah || 1); // consumo mensual del hogar: la suma de las canastas de quienes viven ahí
const basket = (W, a) => sum(GOODS.map((g, i) => consumoMensual(a, i) * W.ps[i]));
const gastoEnCuidados = (W, id) =>
  sum(
    deCasa(W, id)
      .slice()
      .map(p => (p.sick ? 75 : 0) + 6 + (p.age >= 80 ? 90 : p.age >= 65 ? 28 : 0))
  ) * W.px[PAPEL.remedios]; // enfermedad y vejez
const actualizaHogar = (W, id) => {
  W.a[id].np = deCasa(W, id).slice().length;
  const l = deCasa(W, id).slice();
  W.a[id].ae = sum(l.map(p => adult(p.age)));
  W.a[id].bk = GOODS.map((g, i) => +sum(l.map(p => wants(p, i))).toFixed(4));
};
function destinos(W, who) {
  // '' todos · grupo · hogar · 'p3' persona
  if (/^p\d+$/.test(who)) {
    const p = W.p.find(q => q.id === +who.slice(1));
    return p ? { hh: [p.h], pp: [p] } : { hh: [], pp: [] };
  }
  const l = hogaresHabitados(W),
    hh = !who ? l : W.a[who] ? l.filter(h => h === who) : l.filter(h => GROUPS[who][1](W, h));
  return { hh, pp: W.p.filter(p => hh.includes(p.h)) };
}
function life(W, type, who, x) {
  const { hh, pp } = destinos(W, who || ''),
    many = hh.length > 1,
    name = many ? (who ? GROUPS[who][0] : 'Todo el pueblo') : hh.length ? W.a[hh[0]].n : '';
  if (!hh.length) return false;
  if (type === 'enfermo') {
    // en un grupo se enferma cerca de la mitad
    let l = pp;
    if (pp.length > 1) {
      l = pp.filter(p => noise(W, 'e' + p.id) > 0);
      if (!l.length) l = [pp[0]];
    }
    l.forEach(p => {
      p.sick = Math.max(Math.round(x * 30), p.tx ? p.sick : 0);
      p.acc = 0;
    });
    news(W, hh[0], l.length === 1 ? `${l[0].n} se enfermó y no puede trabajar ni estudiar.` : `Se enfermaron ${l.length} vecinos.`, 'mal');
  } else if (type === 'trata') {
    // una persona, o la primera adulta del hogar elegido
    const p = pp.length === 1 ? pp[0] : hh.length === 1 ? pp.find(p => p.age >= 18) : null;
    if (!p || p.tx) return false;
    p.acc = 0;
    treatment(W, p, undefined, x);
  } else if (type === 'hijo') {
    let k = 0;
    for (const h of hh) {
      const ad = deCasa(W, h).filter(p => p.age >= 18 && p.age < 50);
      if (!ad.length) continue;
      birth(W, h, ad.find(p => p.par !== undefined) || ad[0]);
      k++;
    }
    if (!k) return false;
    news(W, hh[0], k === 1 ? `Nació ${W.p[W.p.length - 1].n} en la ${name}.` : `Nacieron ${k} bebés en el pueblo.`, 'bien');
  } else if (type === 'canasta') {
    setDiet(W, pp.length ? pp : W.p.filter(p => hh.includes(p.h)), x);
    news(W, hh[0], `${name}: cambio en la canasta, ${DIETS[x][0].toLowerCase()}.`, 'regla');
  } else if (type === 'muerte' || type === 'accidente') {
    // de a una persona
    if (pp.length !== 1) return false;
    if (pp[0].fijo) return false;
    if (type === 'muerte') die(W, pp[0], '');
    else if (pp[0].job) accident(W, pp[0], 0.6);
    else return false;
  } else if (type === 'jubila' || type === 'despide' || type === 'seva') {
    const p = pp[0];
    if (pp.length !== 1 || p.job === 'igl' || p.fijo) return false;
    if (type === 'jubila') {
      if (p.t !== 'activo' && p.t !== 'inactivo') return false;
      retire(W, p);
    } else if (type === 'despide') {
      if (!p.job) return false;
      const e = p.job;
      despide(W, e, p);
      if (STEADY.includes(e)) abreBusqueda(W, e, 1);
    } else return p.age >= 18 && leave(W, p);
  } else if (type === 'plata') {
    // el Central crea el dinero y lo acredita en cada cuenta
    for (const h of hh) pay(W, 'bc', h, x, 'Dinero nuevo del Central');
    news(
      W,
      'bc',
      `El Central creó $${plataAbreviada(Math.round(x * hh.length))} y los repartió: ${many ? 'a ' + hh.length + ' hogares' : name}.`,
      'regla'
    );
  } else if (type === 'loto') {
    if (hh.length !== 1) return false;
    pay(W, 'ext', hh[0], x, 'Premio del loto', pp.length === 1 ? pp[0].n : '');
    news(W, hh[0], `${pp.length === 1 ? pp[0].n + ' ' + pp[0].ap : name} ganó $${plataAbreviada(Math.round(x))} en el loto.`, 'bien');
  } else if (type === 'compu') {
    // la paga el Estado
    let k = 0;
    for (const h of hh)
      if (!W.a[h].dur.compu) {
        const c = durP(W, 'compu'),
          hayE = hay(W, PAPEL.electro);
        if (!hayE && dolaresParaImportar(W, c) < c * 0.95) break;
        pagaElEstado(W, PAPEL.electro, c, 'Entrega de computadoras', W.a[h].n);
        if (hayE) W.a[PAPEL.electro].iva += (c * W.r.iva) / (100 + W.r.iva);
        equip(W, c);
        W.a[h].dur.compu = DUR.compu[2];
        W.a[h].net = true;
        k++;
      }
    if (!k) return false;
    news(W, 'gob', `El Gobierno entregó ${k === 1 ? 'una computadora' : k + ' computadoras'} con internet.`, 'bien');
  } else if (type === 'choque') return hh.length === 1 && crash(W, hh[0], x || 0.5);
  else if (type === 'robo') return hh.length === 1 && stolen(W, hh[0]);
  else if (type === 'vendeauto') return hh.length === 1 && sellCar(W, hh[0]);
  else if (type === 'incendio') {
    if (hh.length !== 1) return false;
    const c = costoDeObra(W) * (x || 0.15);
    hurtHome(W, hh[0], c);
    news(W, hh[0], `Se incendió la casa de ${name}: arreglarla cuesta $${plataAbreviada(Math.round(c))}.`, 'mal');
  } else if (type === 'acopio') {
    for (const h of hh) W.a[h].aco = 60;
    news(W, hh[0], `${name} sale a adelantar compras.`, 'mal');
  } else if (type === 'vicio' || type === 'futuro') {
    const id = type === 'vicio' ? 'vic' : 'expe';
    if (!who) setRule(W, id, x);
    else setRule(W, id, x, /^p\d/.test(who) ? hh[0] : who);
    news(
      W,
      hh[0],
      type === 'vicio'
        ? `${name}: ${x}% del ingreso se va en vicios.`
        : `${name}: ${x < 0 ? 'crece el miedo al futuro' : x > 0 ? 'crece la confianza en el futuro' : 'expectativas normales'}.`,
      x > 0 && type === 'futuro' ? 'bien' : 'mal'
    );
  }
  return true;
}
const usados = W => new Set([...W.p, ...W.dead].map(p => p.n + ' ' + p.ap)); // para que nadie se llame igual que otro
function person(W, h, n, ap, age, t, pos, x = {}) {
  // x: { mu, ge, edu, pa: [de quiénes es hijo], f: su ficha si ya viene hecha }
  const p = {
    id: W.nid++,
    h,
    n,
    ap,
    age,
    t,
    job: null,
    w: 0,
    b: 1,
    k: 1,
    edu: x.edu !== undefined ? x.edu : t === 'menor' ? Math.max(0, age - 5) * 4 : 35,
    pos,
    since: W.day,
    mm: 0
  };
  if (x.mu !== undefined) p.mu = x.mu;
  if (x.ge) p.ge = x.ge;
  W.p.push(p);
  Ficha.nueva(W, p, x.pa, x.f);
  actualizaHogar(W, h);
  return p;
}
function birth(W, h, par) {
  // sale a sus padres en la cara y en parte del carácter; el resto es suyo
  const c = par && par.job ? par : null;
  if (c) c.leave = 90;
  const s = (W.seed || 1) ^ (W.az || 0),
    k = 'nace' + W.nid,
    mu = Ficha.az(s, k) < 0.5,
    ap = par ? par.ap : '',
    ya = usados(W),
    n = Ficha.nombre(s, k, 0, mu, n => ya.has(n + ' ' + ap) || deCasa(W, h).some(q => q.n === n));
  W.born++;
  return person(W, h, n, ap, 0, 'menor', 'Bebé', { mu: mu ? 1 : 0, pa: par ? [par.id, ...(par.par !== undefined ? [par.par] : [])] : [] });
}
function retire(W, p) {
  const e = p.job;
  if (e) p.ex = p.pos;
  p.t = 'jubilado';
  dejaElPuesto(W, p, 'Jubilado/a');
  news(W, p.h, `${p.n} ${p.ap} se jubiló${e ? ' y deja su puesto en ' + W.a[e].n : ''}.`, 'bien');
}
function birthdays(W) {
  for (const p of W.p.slice()) {
    p.mm += W.r.env;
    while (p.mm >= 12) {
      p.mm -= 12;
      if (p.fijo) continue;
      p.age++;
      if (p.age === 4) p.pos = 'Estudiante';
      if (p.t === 'menor' && p.age >= 18) {
        p.t = 'activo';
        p.pos = 'Busca trabajo';
        news(W, p.h, `${p.n} ${p.ap} cumplió 18 y sale a buscar trabajo.`, 'bien');
      }
    }
    if ((p.t === 'activo' || p.t === 'inactivo') && p.age >= W.r.jubi && p.job !== 'igl' && !p.fijo) retire(W, p);
    actualizaHogar(W, p.h);
  }
}
// ───────── vida, muerte y herencia ─────────
const mortal = (W, p) => {
  // probabilidad mensual de morir: crece con la edad y empeora si está enfermo, si no completa su compra habitual y con un hospital flojo
  const a = W.a[p.h],
    q =
      FIJO.mBas *
      Math.exp(FIJO.mEda * p.age) *
      (p.tx ? (p.tx.at ? 4 : 9) : p.sick ? 3 : 1) *
      (a.cov < 0.7 ? 1.5 : 1) *
      (a.prep ? 0.75 : 1) *
      (1.5 - 0.5 * W.hosp);
  return Math.min(0.5, ((q / 12) * W.r.env * W.r.s_mor) / 100);
};
function die(W, p, why) {
  if (p.fijo) return;
  Ficha.pierde(W, p);
  const h = p.h,
    a = W.a[h];
  W.dead.unshift({ n: p.n, ap: p.ap, age: p.age, d: W.day, why });
  W.dead.length = Math.min(W.dead.length, 80);
  W.p = W.p.filter(q => q !== p);
  if (p.job) dejaElPuesto(W, p, '');
  const w = W.p.find(q => q.id === p.par);
  if (w) {
    delete w.par;
    if (w.job) w.leave = Math.max(w.leave || 0, 10);
  }
  news(W, h, `Murió ${p.n} ${p.ap}, a los ${p.age} años${why ? ', ' + why : ''}.`, 'mal');
  actualizaHogar(W, h);
  const x = pay(W, h, 'igl', Math.min(260 * W.gIdx, a.dep * 0.25), 'Sepelio', p.n);
  W.cons += x;
  if (!deCasa(W, h).some(q => q.age >= 18)) succession(W, h);
}
function succession(W, h) {
  // el hogar se quedó sin adultos: pasa todo a los parientes o, si no hay, al Estado
  const a = W.a[h],
    l = hogaresHabitados(W).filter(x => x !== h && deCasa(W, x).some(q => q.age >= 18)),
    heir = W.pro.reg === 'nada' ? 'gob' : l.includes(a.kin) ? a.kin : l.find(x => W.a[x].kin === h) || 'gob',
    name = a.n;
  const kids = deCasa(W, h).slice();
  if (kids.length) {
    const to = heir !== 'gob' ? heir : l.slice().sort((x, y) => W.a[y].dep / W.a[y].np - W.a[x].dep / W.a[x].np)[0];
    if (!to) return;
    kids.forEach(k => {
      k.h = to;
    });
    mudo(W);
    actualizaHogar(W, to);
    news(W, to, `${kids.map(k => k.n).join(' y ')} ${kids.length > 1 ? 'quedan' : 'queda'} al cuidado de ${W.a[to].n}.`, 'mal');
  }
  stash(W, h, -(a.cash || 0));
  a.dep += a.froz || 0;
  a.froz = a.cz = 0;
  if (a.qb) {
    const q = a.qb;
    a.qb = 0;
    W.qb -= q;
    a.cum -= q;
    W.a.gob.cum += q;
  }
  if (a.usd > 0) trade(W, h, -a.usd * W.tc);
  a.usd = 0;
  repay(W, h, a.card, 'card');
  W.trips = W.trips.filter(t => t.h !== h);
  repay(W, h, a.loan, 'loan');
  repay(W, h, a.hipo, 'hipo');
  writeOff(W, h);
  unlend(W, h);
  if (heir !== 'gob') pay(W, h, 'gob', (a.dep * W.r.her) / 100, 'Impuesto a la herencia');
  const x = pay(W, h, heir, a.dep, 'Herencia');
  let sh = 0;
  for (const f in W.own)
    if (W.own[f][h]) {
      W.own[f][heir] = (W.own[f][heir] || 0) + W.own[f][h];
      delete W.own[f][h];
      sh++;
      board(W, f);
    }
  for (const k of hogares(W))
    if (W.a[k].prop === h) {
      W.a[k].prop = heir;
      if (W.a[k].alq) W.a[k].alq = heir === k ? null : heir;
    }
  W.land.o = W.land.o.map(o => (o === h ? heir : o));
  news(
    W,
    heir,
    `${W.a[heir].n} ${heir === 'gob' ? 'recibe, por falta de herederos,' : 'hereda'} $${plataAbreviada(Math.round(x))}${sh ? ' y acciones de ' + sh + (sh > 1 ? ' empresas' : ' empresa') : ''} de ${name}.`,
    ''
  );
  vacate(W, h);
}
function settle(W, v, n, s, kin) {
  const a = W.a[v];
  a.al = null;
  Object.assign(a, {
    n,
    s,
    kin,
    mem: W.ps.slice(),
    mem1: null,
    cov: 1,
    piE: 0,
    piW: 0,
    alq: a.prop === kin ? null : a.prop,
    cat: W.com === 'todos' ? 1 : 0,
    fc: 0,
    fcs: 0,
    am: a.pub ? 0.5 : a.niv === 'bajo' ? 0.6 : 1,
    y: 0
  });
  if (a.prop === v || a.sin) a.alq = null;
}
function moves(W) {
  // casas vacías: se mudan los jóvenes con trabajo; si no hay, llega gente de afuera
  const v = paraQuien(W)[0] || (!W.a.h19.np && 'h19');
  if (!v || dice(W, 'mudanza') > 0.4) return;
  const vac = sum([...firmas(W), ...BANKS].map(e => W.a[e].op || 0)),
    un = W.p.filter(p => p.t === 'activo' && !p.job).length;
  if (vac > 1 && un < 3 && W.r.lle) return arrive(W, v, []); // faltan brazos: corre la voz y vienen de afuera
  arrive(
    W,
    v,
    W.p
      .filter(
        p =>
          p.age >= 22 &&
          p.age <= 40 &&
          p.job &&
          p.job !== 'igl' &&
          p.par === undefined &&
          deCasa(W, p.h).filter(q => q.age >= 18).length >= 3
      )
      .sort((x, y) => W.a[y.h].dep - W.a[x.h].dep)
  );
}
function arrive(W, v, ready) {
  if (ready.length) {
    const p = ready[0],
      cer = x => x.h !== p.h && Math.abs(x.age - p.age) < 9,
      q = ready.find(x => cer(x) && mujer(x) !== mujer(p)) || ready.find(cer),
      from = p.h,
      g = q && q.h;
    for (const x of [p, q]) if (x) for (const z of W.p) if (z.h === x.h && z !== x) W.fam.push([x.id, z.id]);
    settle(W, v, q ? `Casa de ${p.n} y ${q.n}` : `Casa de ${p.n} ${p.ap}`, q ? `${p.n} y ${q.n}` : `${p.n} ${p.ap}`, from);
    p.h = v;
    if (q) {
      q.h = v;
      p.par = q.id;
      q.par = p.id;
    }
    mudo(W);
    for (const h of [from, g])
      if (h) {
        actualizaHogar(W, h);
        pay(W, h, v, Math.min(W.a[h].dep * 0.15, 700 * W.gIdx), 'Ayuda para mudarse');
      }
    actualizaHogar(W, v);
    W.a[v].y = sum(
      deCasa(W, v)
        .slice()
        .map(x => x.w * 0.9)
    );
    news(W, v, `${p.n}${q ? ' y ' + q.n + ' se fueron' : ' se fue'} a vivir ${q ? 'juntos' : 'por su cuenta'}.`, 'bien');
  } else if (ready.force || dice(W, 'llegan') < (W.r.lle / 12 / 0.4) * (W.p.filter(p => p.t === 'activo' && !p.job).length > 5 ? 0.3 : 1)) {
    const F = Ficha.familia((W.seed || 1) ^ (W.az || 0), 'llega' + W.nid, {
        ya: usados(W),
        max: 16,
        busca: 1,
        nv: dice(W, 'nivel') < 0.7 ? 1 : dice(W, 'nivel2') < 0.5 ? 0 : 2,
        tipo: dice(W, 'tipo') < 0.56 ? 'hijos' : dice(W, 'tipo2') < 0.6 ? 'pareja' : dice(W, 'tipo3') < 0.5 ? 'solo' : 'uno'
      }),
      ap = F.ap,
      l = [];
    settle(W, v, F.l.length > 1 ? 'Familia ' + ap : `Casa de ${F.l[0].n} ${ap}`, ap, null);
    for (const q of F.l)
      l.push(
        person(
          W,
          v,
          q.n,
          ap,
          q.edad,
          q.edad < 18 ? 'menor' : 'activo',
          q.edad < 4 ? 'Bebé' : q.edad < 18 ? 'Estudiante' : 'Busca trabajo',
          { mu: q.mu, ge: q.ge, edu: q.edu, pa: q.pa.map(i => l[i].id), f: q.f }
        )
      );
    if (F.l[1] && F.l[1].rol === 'b') {
      l[0].par = l[1].id;
      l[1].par = l[0].id;
    }
    W.a[v].y = 300 * W.gIdx;
    pay(W, 'ext', v, 500 * W.gIdx, 'Ahorros que traen');
    news(W, v, F.l.length > 1 ? `Llegó la familia ${ap} en busca de trabajo.` : `Llegó ${l[0].n} ${ap} en busca de trabajo.`, 'bien');
  }
}
const seLleva = (W, x) => (esNacional(W) ? Math.max(0, Math.min(x, W.a.bc.usd * W.tc)) : x); // quien se va cambia sus ahorros a dólares: nunca más de los que el Banco Central tiene
function ausentes(W) {
  const T = sum(BANKS.map(b => ausB(W, b))),
    x = T > 0.005 ? seLleva(W, T) : 0;
  if (!(x > 0)) return;
  for (const b of BANKS) {
    const s = (x * ausB(W, b)) / T;
    if (!s) continue;
    W.aus[b] -= s;
    W.a[b].deps -= s;
    W.a[b].res -= s;
    W.a.bc.usd -= s / W.tc;
  }
  W.ausS = (W.ausS || 0) + x;
} // cuando vuelve a haber dólares, sale lo que había quedado, repartido entre los bancos
function rindeAus(W) {
  const k = 'Intereses de depósitos';
  for (const b of BANKS) {
    const x = ausB(W, b) * tasaDeposito(W, b);
    if (!(x > 0)) continue;
    W.aus[b] += x;
    W.a[b].deps += x;
    W.a[b].cum -= x;
    W.a.ext.cum += x;
    const o = W.flu[b].out;
    o[k] = (o[k] || 0) + x;
    if (W.lib) anota(W, b, k, x, false);
  }
} // lo que dejó quien se fue rinde como cualquier depósito: el banco se lo suma a su cuenta
function leave(W, p) {
  // se va del pueblo: solo, o toda la casa si no queda otro adulto
  const h = p.h,
    a = W.a[h],
    al = deCasa(W, h).slice(),
    rest = al.filter(q => q !== p && q.age >= 18),
    go = l => {
      for (const q of l) {
        if (q.job) dejaElPuesto(W, q, '');
        const w = W.p.find(z => z.id === q.par);
        if (w) delete w.par;
      }
      W.p = W.p.filter(q => !l.includes(q));
      W.gone += l.length;
    };
  if (rest.length) {
    pay(W, h, 'ext', p.hu ? 0 : seLleva(W, Math.min(a.dep * 0.2, 600 * W.gIdx)), 'Ahorros que se llevan', p.n);
    go([p]);
    actualizaHogar(W, h);
    news(W, h, `${p.n} ${p.ap} se fue del pueblo.`, 'mal');
    return true;
  }
  if (
    Object.keys(W.own).some(f => W.own[f][h] && !W.pro.wk[f] && !(listed(W, f) && W.own[f][h] <= 0.1)) ||
    hogares(W).some(k => k !== h && W.a[k].prop === h) ||
    W.land.o.includes(h) ||
    h === 'h19' ||
    p.fijo
  )
    return false; // quien tiene empresa o casas para alquilar se queda
  sellOut(W, h);
  if (a.prop === h) {
    const q = (a.prop = casera(W));
    if (q === 'gob') pagaElEstado(W, h, 0.5 * valorDeCasa(W, h), 'Compra de casa');
    else pay(W, q, h, Math.min(W.a[q].dep * 0.5, 0.5 * valorDeCasa(W, h)), 'Compra de casa');
  }
  /* paga quien se queda con la casa */ stash(W, h, -(a.cash || 0));
  a.dep += a.froz || 0;
  a.froz = a.cz = 0;
  if (a.qb) {
    const q = a.qb;
    a.qb = 0;
    W.qb -= q;
    a.cum -= q;
    W.a.gob.cum += q;
  }
  if (a.usd > 0) trade(W, h, -a.usd * W.tc);
  a.usd = 0;
  for (const k of ['card', 'loan', 'hipo']) repay(W, h, a[k], k);
  writeOff(W, h);
  unlend(W, h);
  pay(W, h, 'ext', seLleva(W, a.dep), 'Ahorros que se llevan');
  if (a.dep > 0) {
    const r = a.dep,
      U = W.aus || (W.aus = {});
    a.dep = 0;
    a.cum -= r;
    W.a.ext.cum += r;
    U[a.bank] = (U[a.bank] || 0) + r;
  }
  /* lo que no se pudo cambiar a dólares queda en el banco a nombre de quien se fue: deja de ser de la casa */ W.trips = W.trips.filter(
    t => t.h !== h
  );
  const n = a.n;
  go(al);
  vacate(W, h);
  news(W, h, `${n} se fue del pueblo.`, 'mal');
  return true;
}
function vacate(W, h) {
  W.a[h].vaca = W.a[h].tuvo = 0;
  for (const id in W.ov) setRule(W, id, null, h);
  actualizaHogar(W, h);
  Object.assign(W.a[h], {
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
function accident(W, p, sev) {
  // sev: 0 fatal … 1 leve
  const e = W.a[p.job],
    comp = n => {
      const x = p.w * n,
        y = tieneCuentaPropia(e)
          ? pay(W, p.job, p.h, reunePlata(W, p.job, x), 'Indemnización por accidente', p.n)
          : p.job === 'gob'
            ? pagaElEstado(W, p.h, x, 'Indemnización por accidente', p.n)
            : pay(W, p.job, p.h, x, 'Indemnización por accidente', p.n);
      if (tieneCuentaPropia(e) && e.asg) claim(W, p.job, y * 0.9, 'Accidente de trabajo');
      return y;
    };
  e.accs = (e.accs || 0) + 1;
  if (p.fijo) sev = Math.max(sev, 0.5);
  if (sev < 0.05) {
    comp(10);
    die(W, p, `en un accidente de trabajo en ${e.n}`);
  } else if (sev < 0.16) {
    comp(6);
    news(W, p.job, `${p.n} ${p.ap} tuvo un accidente grave en ${e.n} y no va a poder volver a trabajar.`, 'mal');
    p.t = 'jubilado';
    dejaElPuesto(W, p, 'Pensión por incapacidad');
    p.sick = 60;
    p.acc = 1;
  } else {
    comp(1);
    p.sick = 30 + Math.round(sev * 110);
    p.acc = 1;
    news(W, p.job, `${p.n} ${p.ap} tuvo un accidente de trabajo en ${e.n}.`, 'mal');
    if (sev < 0.4) treatment(W, p, 1);
  }
}
// Enfermedades que no se curan solas: [nombre, semanas de tratamiento]
const ILL = [
  ['una neumonía', 2],
  ['una operación', 3],
  ['un problema del corazón', 6],
  ['un tratamiento oncológico', 14]
];
function treatment(W, p, k, n) {
  const i = k === undefined ? Math.min(3, Math.floor(dice(W, 'mal' + p.id) * (p.age > 50 ? 4 : 3))) : k;
  p.tx = { k: i, n: n || ILL[i][1], w: 0, at: null };
  p.sick = Math.max(p.sick || 0, p.tx.n * 7 + 10);
  news(W, p.h, `${p.n} ${p.ap} necesita atención por ${ILL[i][0]}.`, 'mal');
}
function clinicWeek(W) {
  // turnos de la semana: atiende el que tiene lugar; quien no consigue turno espera sin mejorar
  const on = f => W.p.filter(p => f(p) && !p.sick && !p.leave && !p.vac).length;
  let hosp = Math.floor(on(p => p.job === 'gob' && place(p) === PAPEL.hospital) * 1.5),
    clin = on(p => p.job === PAPEL.clinica) * 2;
  for (const p of W.p.filter(p => p.tx && !p.away).sort((x, y) => y.tx.w - x.tx.w)) {
    const a = W.a[p.h],
      t = p.tx,
      c = 130 * W.px[PAPEL.clinica],
      was = t.at;
    t.at = null;
    if (a.prep && clin) {
      clin--;
      t.at = PAPEL.clinica;
      vendeAlHogar(W, p.h, PAPEL.clinica, Math.min(c * 0.2, a.dep), 'Tratamiento médico', p.n);
    } else if (hosp) {
      hosp--;
      t.at = PAPEL.hospital;
      pagaElEstado(W, PAPEL.remedios, 45 * W.px[PAPEL.remedios], 'Insumos del hospital');
    } else if (clin && (a.dep > c * 1.5 || pideAyuda(W, p.h, c * 1.2, 'pagar un tratamiento') >= c)) {
      clin--;
      t.at = PAPEL.clinica;
      vendeAlHogar(W, p.h, PAPEL.clinica, c, 'Tratamiento médico', p.n);
    }
    if (!t.at) {
      t.w++;
      if (t.w === 1 || was) news(W, p.h, `${p.n} ${p.ap} no consiguió turno para su tratamiento y sigue esperando.`, 'mal');
    } else if ((t.n -= 1 + 0.7 * avanceTecnico(W, 'trata')) <= 0) {
      delete p.tx;
      p.sick = 10;
      news(W, p.h, `${p.n} ${p.ap} terminó su tratamiento ${t.at === PAPEL.hospital ? 'en el hospital' : 'en la clínica'}.`, 'bien');
      continue;
    }
    p.sick = Math.max(p.sick, Math.ceil(t.n) * 7 + 10);
  }
}
function health(W) {
  // enfermedades, accidentes, muertes y nacimientos del mes
  const at = k => W.p.filter(p => p.job === 'gob' && place(p) === k && !p.sick && !p.leave && !p.vac).length,
    kids = W.p.filter(p => p.t === 'menor' && p.age >= 5).length;
  W.hosp = clamp(at(PAPEL.hospital) / (W.p.length / 44), 0.3, 1.3);
  W.escu = clamp(at(PAPEL.escuela) / Math.max(1, kids / 9), 0.3, 1.3);
  for (const p of W.p.slice()) {
    const a = W.a[p.h],
      rk = RISK[p.job];
    if (
      rk &&
      !p.sick &&
      !p.leave &&
      dice(W, 'acc' + p.id) < (((rk * (1.6 - (1.2 * reglaPara(W, 'segu', p.job)) / 100)) / Math.sqrt(W.infra)) * W.r.s_acc) / 100
    ) {
      accident(W, p, dice(W, 'sev' + p.id));
      continue;
    }
    if (
      !p.sick &&
      dice(W, 'enf' + p.id) <
        ((FIJO.enf * (p.age > 60 ? 2.5 : 1) * (a.cov < 0.7 ? 1.7 : 1) * sano(W) * (W.a[p.h].sin ? FIJO.vClo : 1) * W.r.s_enf) / 100) *
          (1 + ((0.5 * W.r.s_est) / 100) * ondaAnual(cal(W.day).m, 6))
    ) {
      p.sick = Math.round((20 + 60 * dice(W, 'dura' + p.id)) * (a.prep ? 0.6 : 1.4 - 0.4 * W.hosp));
      p.acc = 0;
      if (dice(W, 'trt' + p.id) < W.r.s_trt / 100) treatment(W, p);
    }
    if (dice(W, 'fin' + p.id) < mortal(W, p)) die(W, p, p.sick ? 'después de una enfermedad' : '');
  }
  for (const h of hogaresHabitados(W)) {
    const c = deCasa(W, h).filter(p => p.par !== undefined && p.age >= 20 && p.age <= 41);
    if (
      c.length === 2 &&
      mujer(c[0]) !== mujer(c[1]) &&
      deCasa(W, h).filter(p => p.t === 'menor').length < 3 &&
      dice(W, 'nace' + h) < Math.min(0.6, (((0.1 / 12) * W.r.env * W.r.s_nac) / 100) * (1 + reglaPara(W, 'expe', h) / 150))
    ) {
      const b = birth(W, h, c.find(mujer));
      news(W, h, `Nació ${b.n} en ${W.a[h].n}.`, 'bien');
    }
  }
}
function learn(W) {
  // lo que sabe cada uno: la computadora con internet es la diferencia
  for (const p of W.p) {
    const a = W.a[p.h],
      on = a.dur.compu && a.net;
    let d = 0;
    if (p.t === 'menor' && p.age >= 5) d = (0.34 * W.escu + (on ? (0.22 * W.r.s_apr) / 100 : 0)) * (a.cov < 0.7 ? 0.6 : 1) * W.r.env;
    else if (p.t === 'activo') d = 0.02 + (on ? (0.14 * W.r.s_apr) / 100 : 0) + (p.job ? 0.02 : -0.05);
    const n = clamp(p.edu + d, 5, 100),
      g = n - p.edu;
    p.edu = n;
    if (p.job && g > 0) {
      const k = 1 + g * 0.004;
      p.k *= k;
      p.b *= k;
      p.w *= k;
    } // sabe más, rinde más y cobra más
  }
}
// ───────── viajes y ahorro en dólares ─────────
const VIA = { avion: ['Avión', 130, 26], bus: ['Ómnibus', 35, 13], auto: ['Auto', 12, 13] }; // pasaje y gasto por persona y por día, a precios iniciales
const tripCost = (W, n, days, via) => (n * (VIA[via][1] + VIA[via][2] * days) * W.tc) / TC0;
function plan(W, h, ids, from, to, via) {
  // reserva un viaje; se paga al salir y durante la estadía
  if (!(to > from) || from <= W.day || !VIA[via] || (via === 'auto' && !autoAnda(W.a[h]))) return false;
  ids =
    ids && ids.length
      ? ids
      : deCasa(W, h)
          .slice()
          .map(p => p.id);
  if (!ids.length) return false;
  W.trips.push({ id: W.tid++, h, ids, from, to: Math.min(to, from + 90), via });
  return true;
}
function travel(W) {
  const who = t => W.p.filter(p => t.ids.includes(p.id) && p.h === t.h);
  for (const t of W.trips.slice()) {
    if (W.day < t.from) continue;
    const l = who(t),
      a = W.a[t.h],
      end = why => {
        l.forEach(p => {
          p.away = 0;
          p.vac = 0;
        });
        W.trips = W.trips.filter(x => x !== t);
        if (why) news(W, t.h, why, 'mal');
      };
    if (!l.length) {
      end();
      continue;
    }
    const n = l.length,
      name = n === 1 ? l[0].n + ' ' + l[0].ap : a.n;
    if (!t.on) {
      const c = (n * VIA[t.via][1] * W.tc) / TC0,
        one = (n * VIA[t.via][2] * 7 * W.tc) / TC0;
      if (l.some(p => p.sick) || (t.via !== 'auto' && quota(W, t.h, c + one) < (c + one) * 0.5)) {
        end(l.some(p => p.sick) ? `${name} suspendió el viaje por enfermedad.` : `${name} no pudo viajar: no consiguió dólares.`);
        continue;
      }
      if (a.dep < c + one) charge(W, t.h, c + one - a.dep);
      if (a.dep < c) {
        end(`${name} suspendió el viaje: no le alcanzó la plata.`);
        continue;
      }
      if (t.via === 'bus' && !hay(W, PAPEL.colectivo)) {
        end(`${name} no pudo viajar: no hay colectivo.`);
        continue;
      }
      if (t.via === 'avion') abroad(W, t.h, c, 'Pasajes');
      else vendeAlHogar(W, t.h, t.via === 'bus' ? PAPEL.colectivo : PAPEL.combustible, c, t.via === 'bus' ? 'Pasajes' : 'Nafta y gasoil');
      t.on = 1;
      a.trip = W.day;
      l.forEach(p => {
        p.away = 1;
        if (p.job) p.vac = 1;
      });
      news(W, t.h, `${name} salió de viaje en ${VIA[t.via][0].toLowerCase()}.`, 'bien');
    }
    if (W.day >= t.to) {
      end();
      news(W, t.h, `${name} volvió del viaje.`, '');
      continue;
    }
    if ((W.day - t.from) % 7 === 0) {
      const c = (n * VIA[t.via][2] * Math.min(7, t.to - W.day) * W.tc) / TC0;
      if (a.dep < c) charge(W, t.h, c - a.dep);
      const x = abroad(W, t.h, Math.min(c, a.dep), 'Gastos de viaje');
      if (x < c * 0.4) end(`${name} volvió antes: ${a.dep < c * 0.5 ? 'se quedó sin plata' : 'llegó al tope de dólares'}.`);
    }
  }
}
function holidays(W, HL) {
  // al empezar enero, febrero y julio cada hogar mira si puede
  const c = cal(W.day);
  if (![0, 1, 6].includes(c.m)) return;
  for (const h of HL) {
    const a = W.a[h],
      n = a.np,
      len = 7 + Math.floor(dice(W, 'largo' + h) * 8);
    if (
      W.day - a.trip < 270 ||
      W.trips.some(t => t.h === h) ||
      h === 'h19' ||
      h === FIJA ||
      dice(W, 'viaje' + h) > (((c.m === 6 ? 0.3 : 0.45) * W.r.s_via) / 100) * like(W, a, 'via') * (1 + reglaPara(W, 'expe', h) / 100)
    )
      continue;
    const via = a.dep > 3.2 * tripCost(W, n, len, 'avion') ? 'avion' : a.dur.auto ? 'auto' : 'bus';
    if (a.dep < 2.2 * tripCost(W, n, len, via) || a.y < (a.fijo || 1e9) * 1.7) continue;
    const from = W.day + (c.m === 6 ? 9 : 2) + Math.floor(dice(W, 'sale' + h) * (c.m === 6 ? 6 : 14));
    plan(W, h, null, from, from + len, via);
  }
}
function hoard(W, h) {
  // compara el plazo fijo con lo que espera que suban los precios o el dólar
  const a = W.a[h];
  a.dE += (W.tc / W.tcM - 1 - a.dE) * 0.4;
  if (W.r.tru) return;
  const gain = Math.max(a.piE, a.dE) - tasaDeposito(W, a.bank),
    want = Math.max(clamp(W.r.s_dol * gain, 0, 0.6), reglaPara(W, 'dol', h) / 100, 0.25 * W.fear) * (a.dep + a.usd * W.tc),
    d = (want - a.usd * W.tc) * 0.35;
  if (a.usd > 0 && a.dep < (a.fijo || 0) * 0.3) return trade(W, h, -Math.min(a.usd * W.tc, (a.fijo || 0) * 0.5));
  if (d > 10) {
    const x = Math.min(d, quota(W, h, d), a.dep - (a.fijo || 0) * 0.8);
    if (x > 5) {
      trade(W, h, x);
      a.cq = Math.max(0, a.cq - x / W.tc);
      if (W.r.rec) cobraImpuesto(W, h, Math.min((x * W.r.rec) / 100, a.dep), 'Recargo al dólar');
    }
  } else if (d < -10) trade(W, h, Math.max(d, -a.usd * W.tc));
}

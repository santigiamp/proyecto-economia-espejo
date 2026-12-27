/* Economía Espejo · De quién es cada cosa y quién decide en cada empresa. */
'use strict';

// ───────── propiedad: de quién son las empresas, los bancos, la tierra y las casas ─────────
const REG = {
  priv: ['Propiedad privada', 'Empresas, bancos, tierra y casas pueden tener dueños particulares.'],
  estado: [
    'Medios de producción del Estado',
    'Empresas, bancos, tierra y casas en alquiler son del Estado. La casa donde uno vive, el auto y los ahorros siguen siendo privados.'
  ],
  trab: [
    'Medios de producción de quienes trabajan',
    'Cada empresa y cada banco es de quienes trabajan ahí, en partes iguales. La tierra es de quien la trabaja y la casa, de quien la habita.'
  ],
  nada: [
    'Sin propiedad privada',
    'Todo es del Estado, también las casas. Nadie paga alquiler, no se compra ni se vende, y nada se hereda. Cada hogar conserva su plata para consumir.'
  ]
};
const EXI = 'Indemnización por expropiación';
function crew(W, f) {
  const l = empleadosDe(W, f).filter(p => p.h),
    O = {};
  for (const p of l) O[p.h] = (O[p.h] || 0) + 1 / l.length;
  return l.length ? O : { gob: 1 };
} // partes iguales entre quienes trabajan hoy
function comp(W, o, x) {
  return !(x > 0) || o === 'gob' ? 0 : pagaElEstado(W, o, o === 'ext' ? dolaresDisponibles(W, x) : x, EXI);
}
function take1(W, f, to, pc) {
  // pasa una empresa o un banco al Estado o a quienes trabajan ahí, y paga pc% de lo que vale
  const O = W.own[f],
    a = W.a[f];
  if (!O || a.shut) return 0;
  if (to === 'trab' ? W.pro.wk[f] : (O.gob || 0) > 0.999 && !W.pro.wk[f]) return 0;
  const v = firmVal(W, f);
  let lost = 0;
  for (const o in O)
    if (o !== 'gob' && !W.pro.wk[f]) {
      const w = v * O[o];
      lost += w - comp(W, o, (w * pc) / 100);
    }
  if (to === 'trab') {
    W.pro.wk[f] = 1;
    W.own[f] = crew(W, f);
  } else {
    delete W.pro.wk[f];
    W.own[f] = { gob: 1 };
  }
  if (W.bol.on[f]) {
    delete W.bol.on[f];
    delete W.bol.p[f];
  }
  board(W, f);
  return Math.max(0.01, lost / Math.max(1, v));
}
const scare = (W, x) => {
  W.pro.exr = Math.min(1, W.pro.exr + x);
};
function expropriate(W, f, to, pc) {
  const n = W.a[f] && W.a[f].n,
    x = W.pro.reg === 'priv' ? take1(W, f, to, pc) : 0;
  if (!x) return false;
  scare(W, 0.35 * x);
  news(
    W,
    f,
    `${n} pasó a ${to === 'trab' ? 'quienes trabajan ahí' : 'manos del Estado'}${pc > 0 ? `. Los dueños cobraron ${pc}% de lo que vale` : ', sin pago a sus dueños'}.`,
    'regla'
  );
  return true;
}
function expLand(W, k, to, pc) {
  const o = W.land.o[k],
    w = to === 'trab' ? lotes0(W)[k] : 'gob';
  if (W.pro.reg !== 'priv' || o === w) return false;
  const y = comp(W, o, (W.land.p * pc) / 100);
  W.land.o[k] = w;
  if (o !== 'gob') scare(W, 0.12 * (1 - y / Math.max(1, W.land.p)));
  news(W, w, `El lote ${k + 1} pasó de ${W.a[o].n} a ${W.a[w].n}.`, 'regla');
  return true;
}
function expHome(W, h, to, pc) {
  const c = W.a[h],
    o = c.prop;
  if (!c.np || o === h || (o === 'gob' && to === 'gob') || W.pro.reg !== 'priv') return false;
  const v = valorDeCasa(W, h),
    y = comp(W, o, (v * pc) / 100);
  if (to === 'trab') {
    c.prop = h;
    c.alq = null;
    c.owe = 0;
  } else {
    c.prop = c.alq = 'gob';
  }
  if (o !== 'gob') scare(W, 0.08 * (1 - y / v));
  news(W, h, `La casa de ${c.n} pasó de ${W.a[o].n} a ${to === 'trab' ? 'quienes viven ahí' : 'manos del Estado'}.`, 'regla');
  return true;
}
function privatize(W, f) {
  // vende la parte del Estado a quien pueda pagarla
  const O = W.own[f],
    s = O && O.gob;
  if (!(s > 0.005) || W.pro.reg !== 'priv' || W.a[f].shut) return false;
  const p = firmVal(W, f),
    y = place1(W, f, s, p, (b, x) => pay(W, b, 'gob', x, 'Venta de empresas del Estado', W.a[f].n));
  if (y < 0.005) return false;
  O.gob -= y;
  if (O.gob < 0.001) delete O.gob;
  fixOwn(W, f);
  board(W, f);
  news(W, f, `El Estado vendió ${Math.round(y * 100)}% de ${W.a[f].n}.`, 'regla');
  return true;
}
function freeCrew(W, f) {
  if (!W.pro.wk[f] || W.pro.reg !== 'priv') return false;
  delete W.pro.wk[f];
  news(W, f, `${W.a[f].n} vuelve a tener acciones que se pueden vender: quedan para quienes trabajan hoy.`, 'regla');
  return true;
}
const landlords = W => hogares(W).filter(h => h !== 'h19' && !W.a[h].obr && !W.a[h].lot); // casas terminadas para vivir
function regime(W, r, pc, how) {
  // cambia la regla de propiedad para todo el pueblo
  const P = W.pro;
  if (r === P.reg || !REG[r]) return false;
  pc = pc || 0;
  const ALLF = [...firmas(W), ...BANKS].filter(f => !W.a[f].shut);
  if (P.reg === 'priv')
    P.pre = JSON.parse(
      JSON.stringify({
        own: W.own,
        land: W.land.o,
        on: W.bol.on,
        wk: P.wk,
        prop: Object.fromEntries(hogares(W).map(h => [h, W.a[h].prop]))
      })
    );
  if (r === 'priv') {
    const old = P.pre,
      ok = o => W.a[o] && (W.a[o].k !== 'hogar' || W.a[o].np);
    P.reg = r;
    P.wk = {};
    if (how === 'todos') {
      const l = hogaresHabitados(W),
        n = sum(l.map(h => W.a[h].np));
      for (const f of ALLF) W.own[f] = Object.fromEntries(l.map(h => [h, W.a[h].np / n]));
      W.land.o = lotes0(W);
      for (const h of landlords(W)) {
        const c = W.a[h];
        c.prop = c.np ? h : casera(W);
        c.alq = null;
        c.owe = 0;
      }
    } else {
      for (const f of ALLF) {
        const O = {};
        for (const o in old.own[f]) {
          const q = ok(o) ? o : 'gob';
          O[q] = (O[q] || 0) + old.own[f][o];
        }
        W.own[f] = O;
        if (old.wk[f]) P.wk[f] = 1;
      }
      W.land.o = old.land.map(o => (ok(o) ? o : 'gob'));
      for (const h of hogares(W)) {
        const c = W.a[h];
        if (c.obr || c.lot === 1 || c.lot === 3 || h === 'h19') continue;
        const o = ok(old.prop[h]) ? old.prop[h] : 'gob';
        c.prop = o;
        c.alq = c.np && o !== h ? o : null;
        if (!c.np && o === h) c.prop = casera(W);
      }
    }
    for (const f in old.on)
      if (!W.a[f].shut) {
        W.bol.on[f] = 1;
        W.bol.p[f] = fundV(W, f);
      }
    P.pre = null;
  } else {
    let lost = 0;
    if (P.reg === 'priv') for (const f of ALLF) lost += take1(W, f, r === 'trab' ? 'trab' : 'estado', pc);
    else for (const f of ALLF) take1(W, f, r === 'trab' ? 'trab' : 'estado', 0);
    W.land.o.forEach((o, k) => {
      const w = r === 'trab' ? lotes0(W)[k] : 'gob';
      if (o !== w) {
        if (P.reg === 'priv') comp(W, o, (W.land.p * pc) / 100);
        W.land.o[k] = w;
      }
    });
    for (const h of hogares(W)) {
      const c = W.a[h],
        o = c.prop;
      if (c.lot === 1 || c.obr || h === 'h19') continue;
      const mine = c.np && o === h,
        held = W.a[o] && W.a[o].k === 'hogar';
      if (r === 'nada') {
        if (held && P.reg === 'priv') comp(W, o, (valorDeCasa(W, h) * pc) / 100);
        c.prop = 'gob';
        c.alq = null;
        c.owe = 0;
      } else if (P.reg === 'nada') {
        c.prop = c.np ? h : 'gob';
        c.alq = null;
      } else if (!mine && held && c.lot !== 2) {
        if (P.reg === 'priv') comp(W, o, (valorDeCasa(W, h) * pc) / 100);
        if (r === 'trab' && c.np) {
          c.prop = h;
          c.alq = null;
          c.owe = 0;
        } else {
          c.prop = 'gob';
          c.alq = c.np ? 'gob' : null;
        }
      }
    }
    P.reg = r;
    scare(W, 1 - pc / 100);
  }
  tenure(W);
  for (const f of ALLF) board(W, f);
  news(W, 'gob', `Nueva regla de propiedad: ${REG[r][0].toLowerCase()}.`, 'regla');
  return true;
}
function tenure(W) {
  // una vez por mes: quién es dueño, según la regla que rige
  const P = W.pro,
    r = P.reg;
  for (const f in P.wk)
    if (W.a[f].shut) delete P.wk[f];
    else W.own[f] = crew(W, f);
  if (r === 'priv') return;
  if (r !== 'trab')
    for (const f of [...firmas(W), ...BANKS])
      if (!W.a[f].shut) W.own[f] = { gob: 1 };
      else
        W.land.o.forEach((o, k) => {
          if (r !== 'trab') W.land.o[k] = 'gob';
        });
  for (const h of hogares(W)) {
    const c = W.a[h];
    if (h === 'h19' || c.lot === 1 || c.obr) continue;
    if (r === 'nada') {
      c.prop = 'gob';
      c.alq = null;
      c.owe = 0;
    } else if (!c.np && c.lot !== 2 && W.a[c.prop].k === 'hogar') c.prop = 'gob';
  }
}
const zeal = (W, f) => (W.pro.wk[f] ? W.r.ren_t / 100 : W.own[f] && (W.own[f].gob || 0) > 0.5 ? W.r.ren_e / 100 : 1) * jornada(W, f); // cuánto rinde el trabajo según de quién es el lugar
function sellOut(W, h) {
  for (const f in W.own) {
    const s = W.own[f][h];
    if (s && listed(W, f) && s <= 0.1) {
      pay(W, 'ext', h, s * W.bol.p[f], 'Compra de acciones', W.a[f].n);
      W.own[f].ext = (W.own[f].ext || 0) + s;
      delete W.own[f][h];
    } else if (s && W.pro.wk[f]) delete W.own[f][h];
  }
}
const plotRent = (W, k) => {
  const e = PLOTS[k];
  return (e === PAPEL.cooperativa ? 0.035 : 0.02) * (W.a[e].rev || 0);
}; // arriendo mensual, atado a lo que factura quien lo trabaja
const plotPrice = W => W.land.p; // sale de lo que rinde un arriendo comparado con dejar la plata en el banco
function landMarket(W) {
  const L = W.land,
    rent = sum(PLOTS.map((e, k) => plotRent(W, k))) / PLOTS.length;
  L.r += (rent - L.r) * 0.15;
  const real = (tasaDeposito(W) - W.cpi / W.cpiP + 1) * 12,
    t = (L.r * 12) / clamp(0.06 + 0.5 * real, 0.03, 0.25);
  L.p += (t - L.p) * 0.12;
  if (W.pro.reg === 'priv' && dice(W, 'tierra') < 0.12) {
    const r = hogaresHabitados(W)
        .filter(h => W.a[h].dep > L.p * 1.7 && h !== 'h19')
        .sort((x, y) => W.a[y].dep - W.a[x].dep)[0],
      sell = PLOTS.map((e, k) => k).filter(
        k => W.a[L.o[k]].k !== 'gob' && L.o[k] !== r && L.o[k] !== 'ext' && (L.o[k][0] !== 'h' || W.a[L.o[k]].dep < W.a[L.o[k]].fijo * 0.5)
      );
    if (r && sell.length) buyPlot(W, sell[Math.floor(dice(W, 'lote') * sell.length * 0.999)], r);
  }
}
function buyPlot(W, k, who) {
  const L = W.land,
    o = L.o[k],
    p = L.p,
    a = W.a[who];
  if (W.pro.reg !== 'priv' || !o || !a || o === who || (who === 'ext' && W.r.tie) || (who !== 'ext' && (a.dep || a.cta || 0) < p))
    return false;
  pay(W, who, o, p, o === 'gob' ? 'Venta de tierra fiscal' : 'Compra de tierra', 'lote ' + (k + 1));
  L.o[k] = who;
  L.n++;
  news(
    W,
    who,
    `${who === 'ext' ? 'Un inversor de afuera' : a.n} compró el lote ${k + 1} a ${W.a[o].n} por $${plataAbreviada(Math.round(p))}.`,
    'regla'
  );
  return true;
}
function closeBank(W, b) {
  // el otro banco absorbe clientes, préstamos y reservas; los dueños pierden sus acciones
  const o = BANKS.find(x => x !== b),
    A = W.a[b],
    O = W.a[o];
  if (A.shut || O.shut) return false;
  let fz = 0;
  for (const id in W.a) {
    const a = W.a[id];
    if (a.bank !== b) continue;
    const x = Math.max(0, a.dep - W.r.gar * W.gIdx);
    a.dep -= x;
    a.froz = (a.froz || 0) + x;
    a.fq = a.froz / 12;
    a.bank = o;
    fz += x;
  }
  W.fear = Math.max(W.fear, 0.5);
  for (const k of ['deps', 'loans', 'bonos', 'res', 'red', 'cum']) {
    O[k] += A[k];
    A[k] = 0;
  }
  if (ausB(W, b)) {
    W.aus[o] = ausB(W, o) + W.aus[b];
    W.aus[b] = 0;
  }
  A.shut = 1;
  A.n0 = 0;
  if (W.lib) W.lib[o].abs = 1;
  A.dir = [];
  W.own[b] = {};
  for (const p of empleadosDe(W, b)) {
    p.job = null;
    p.w = 0;
    p.pos = 'Busca trabajo';
  }
  news(W, b, `Cerró el ${A.n}. Sus clientes pasan al ${O.n} y quedan $${plataAbreviada(Math.round(fz))} congelados.`, 'mal');
  return true;
}
function board(W, f) {
  // cada dueño manda a alguien; el de afuera, a quien más gana en la empresa; el Estado, a quien gobierna
  const O = W.own[f],
    out = [],
    top = Math.max(...Object.values(O));
  for (const o of Object.keys(O).sort((a, b) => O[b] - O[a])) {
    if (O[o] < Math.min(0.1, top * 0.5)) break;
    const l =
      o === 'ext'
        ? empleadosDe(W, f).sort((a, b) => b.w - a.w)
        : o === 'gob'
          ? W.p.filter(p => p.pos === 'Intendente')
          : deCasa(W, o)
              .filter(p => p.age >= 21)
              .sort((a, b) => b.edu + (b.job === f ? 40 : 0) - a.edu - (a.job === f ? 40 : 0));
    const p = l.find(q => !out.some(x => x[0] === q.id));
    if (p) out.push([p.id, o]);
    if (out.length > 4) break;
  }
  W.a[f].dir = out;
}
const back = (W, f) => {
  const a = W.a[f];
  return clamp((a.util - 0.85) / 0.25, 0, 1) * clamp((1.2 * a.prof) / Math.max(1, a.costM), 0, 0.4);
}; // lo que esperan ganar por año con cada peso puesto en máquinas: nada si les sobra lugar
const brick = (W, f) => (yieldH(W) * W.r.s_lad) / 100;
const chair = (W, f) => W.a[f].dir[0] && W.p.find(p => p.id === W.a[f].dir[0][0]);
function meet(W, f) {
  // reunión mensual: mira solo los números de su empresa y el ánimo de quien preside
  const a = W.a[f],
    c = chair(W, f),
    mood = (c ? reglaPara(W, 'expe', c.h) / 100 : 0) - (W.pro.reg === 'priv' && !(W.own[f].gob > 0.5) ? risk(W) : 0),
    spare = a.dep - a.iva - a.loan - a.costM;
  let pol = 'normal',
    t = '';
  if (a.prof < 0 && a.dep < a.costM * 0.8) {
    pol = 'caja';
    t = 'Cuidar la caja: no repartir ganancias ni contratar.';
  } else if (a.util > 0.9 - 0.2 * mood && spare > a.costM * 0.15 && a.maq < 1.35 && mood > -0.5 && back(W, f) >= brick(W, f)) {
    pol = 'invertir';
    t = 'Comprar máquinas: están trabajando cerca del tope.';
  } else if (
    a.dep > 0.15 * W.hp + costoDeObra(W) / 6 + 0.4 * a.costM &&
    a.prof > costoDeObra(W) / 7 &&
    dice(W, 'ladrillo' + f) < 0.05 &&
    mood > -0.5 &&
    W.pro.reg === 'priv' &&
    brick(W, f) > Math.max(back(W, f), tasaDeposito(W, a.bank) * 12 + 0.03) &&
    casasLibres(W).length < 3 &&
    !hogares(W).some(h => W.a[h].obr && W.a[h].obr.who === f) &&
    terrenosVacios(W).length
  ) {
    startHome(W, terrenosVacios(W)[0], f);
    t = `Construir una casa para alquilar: esperan ganar ${Math.round(brick(W, f) * 100)}% por año, contra ${Math.round(back(W, f) * 100)}% de ampliar la empresa.`;
  } else t = a.prof > 0 ? `Repartir ${reglaPara(W, 'div', f)}% de lo que sobra entre los dueños.` : 'Esperar: el mes no dejó ganancia.';
  if (a.dep < a.costM * 0.3) {
    let x = 0;
    for (const o in W.own[f]) {
      if (o !== 'gob' && W.own[f][o] < 0.1) continue;
      const m = a.costM * 0.5 * W.own[f][o];
      if (o === 'gob' && W.own[f].gob > 0.5) x += pagaElEstado(W, f, m, 'Aporte de los dueños');
      const y = o === 'ext' ? m : o === 'gob' ? 0 : Math.min(m, Math.max(0, W.a[o].dep - (W.a[o].fijo || 0)) * 0.4);
      x += pay(W, o, f, y, 'Aporte de los dueños');
    }
    if (x > a.costM * 0.1) t = 'Pedir plata a los dueños para seguir funcionando.';
  }
  if (a.acta[0] && a.acta[0].t === t) a.acta[0].n = (a.acta[0].n || 1) + 1;
  else a.acta.unshift({ d: W.day, t, q: c ? `${c.n} ${c.ap}` : '' });
  a.acta.length = Math.min(a.acta.length, 6);
  a.pol = a.enca && W.day < a.enca.h ? a.enca.p : pol;
}

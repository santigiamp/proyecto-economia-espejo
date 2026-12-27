/* Economía Espejo · Cómo gasta un hogar: presupuesto, súper, compras grandes y trueque. */
'use strict';

const durP = (W, k) => DUR[k][1] * W.px[PAPEL.electro]; // precio de hoy en la vidriera
function equip(W, x) {
  const e = elec(W),
    c = ((x / (1 + W.r.iva / 100)) * 0.6 * e) / (0.3 + 0.7 * e),
    y = pay(W, PAPEL.electro, 'ext', dolaresParaImportar(W, Math.min(c, W.a[PAPEL.electro].dep)), 'Importación de equipos');
  W.imp += y;
  cobraImpuesto(W, PAPEL.electro, Math.min((y * W.r.ara) / 100, W.a[PAPEL.electro].dep), 'Arancel');
} // el local repone lo que vendió
function buyDur(W, h, k) {
  // compra a mano: con lo que tiene y, si no le alcanza, en cuotas
  const a = W.a[h];
  if (!a || !a.np || a.dur[k]) return false;
  const p = durP(W, k);
  if (!hay(W, PAPEL.electro) && dolaresDisponibles(W, p) < p * 0.95) return false;
  /* habría que traerlo de afuera y no hay dólares */ if (
    a.dep - p < a.y * 0.4 &&
    (cardMax(W, a) >= p ? charge(W, h, p) : borrow(W, h, p)) < p * 0.95 &&
    a.dep < p
  )
    return false;
  const x = vendeAlHogar(W, h, PAPEL.electro, Math.min(p, a.dep), 'Compra de ' + DUR[k][0].toLowerCase());
  equip(W, x);
  a.dur[k] = DUR[k][2];
  if (k === 'auto') a.da = 0;
  news(W, h, `${a.n} compró ${k === 'auto' ? 'un auto' : k === 'hela' ? 'una heladera nueva' : 'una computadora con internet'}.`, 'bien');
  return true;
}
const quierePc = (W, h) => h === FIJA || !conectan(W, h) || fija(W, 'pc' + h) < FIJO.pcs;
function durables(W, h) {
  // una compra grande por mes, si la puede pagar
  if (W.r.tru && dice(W, 'tru' + h) > chanceDeTrueque(W, h) * 0.5) return;
  if (conMeta(W, W.a[h]) && W.a[h].dur.hela) return;
  const a = W.a[h],
    line = a.fijo || 1e9;
  if ((esNacional(W) && W.a.bc.usd < W.usd0 * 0.2) || W.r.aut < 20) return;
  for (const k of ['hela', 'compu', 'auto']) {
    if (a.dur[k]) continue;
    if (k === 'compu' && (!quierePc(W, h) || !deCasa(W, h).some(p => p.t !== 'jubilado'))) continue;
    const p = durP(W, k),
      rich = a.y > line * (k === 'auto' ? 3.2 : k === 'compu' ? 1.8 : 1.5);
    if (!hay(W, PAPEL.electro) && dolaresDisponibles(W, p) < p * 0.95) continue;
    if (a.dep - p < a.y * (k === 'auto' ? 1.6 : 0.8)) {
      if (
        !rich ||
        reglaPara(W, 'expe', h) < -40 ||
        a.loan > a.y * 0.5 ||
        p > a.y * 1.7 ||
        (cardMax(W, a) >= p ? charge(W, h, p) : borrow(W, h, p)) < p * 0.95
      )
        continue;
    } // si no le alcanza, en cuotas
    const x = vendeAlHogar(W, h, PAPEL.electro, Math.min(p, a.dep), 'Compra de ' + DUR[k][0].toLowerCase());
    equip(W, x);
    a.dur[k] = DUR[k][2];
    if (k !== 'hela') news(W, h, `${a.n} compró ${k === 'auto' ? 'un auto' : 'una computadora con internet'}.`, 'bien');
    return;
  }
}
// Información local: cada actor decide con lo que ve. Los promedios (W.cpi, W.wi) son solo estadística
// oficial: los usan el Estado para actualizar montos y los contratos de alquiler, nadie más.
function subaDeSueldos(W, id) {
  const l = empleadosDe(W, id);
  if (l.length) W.a[id].oi = sum(l.map(p => p.w / p.b)) / l.length;
  return W.a[id].oi || 1;
} // cuánto subieron MIS sueldos
const canastaRecordada = a => sum(GOODS.map((g, i) => consumoMensual(a, i) * a.mem[i])); // mi canasta, a los precios que recuerdo
const encarecimiento = a => canastaRecordada(a) / Math.max(0.01, sum(GOODS.map((g, i) => consumoMensual(a, i) * g.p))); // cuánto se encareció para mí
const fridge = W => {
  for (const h of hogares(W)) W.a[h].ah = W.a[h].dur.hela ? 1 - W.r.s_hel / 100 : 1;
};
function look(W, id) {
  // en el súper: actualiza la memoria de precios y la inflación que percibe
  const a = W.a[id],
    old = canastaRecordada(a);
  a.mem = W.ps.slice();
  const now = canastaRecordada(a),
    wk = now / old - 1;
  a.piW += ((wk * 30) / 7 - a.piW) * 0.35;
  a.piE += ((a.piW - a.piE) * W.r.s_mem) / 100;
  const l = hogaresHabitados(W),
    o = l[Math.floor(dice(W, 'charla' + id) * (l.length - 0.01))];
  if (o !== id) a.piE += ((W.a[o].piE - a.piE) * W.r.s_cha) / 100; // charla con un vecino
}
const basic = W => sum(GOODS.map((g, i) => g.q * W.ps[i])); // canasta por adulto
const rent = W => W.r.alq * W.alqIdx;
const rentOf = (W, a) => (a.alq ? rent(W) * a.am : 0);
const cold = W => 1 + ((0.35 * W.r.s_est) / 100) * ondaAnual(cal(W.day).m, 6) + (W.shock.helada ? 0.2 : 0);
const teleCost = (W, a) =>
    hay(W, PAPEL.telefonia) ? (4.5 * Math.min(4, conectan(W, a.id)) + (a.dur.compu ? 12 : 0)) * W.px[PAPEL.telefonia] : 0,
  prepCost = (W, a) => (hay(W, PAPEL.clinica) ? 48 * a.np * W.px[PAPEL.clinica] : 0); // lo que nadie ofrece no entra en las cuentas de la casa
const digi = (W, a) => (a.net ? (11 * W.tc) / TC0 : 0),
  poliza = (W, a) => carQ(W, a) + homeQ(W, a);
const riders = (W, h) =>
  autoAnda(W.a[h]) || !hay(W, PAPEL.colectivo) ? 0 : deCasa(W, h).filter(p => p.job || (p.t === 'menor' && p.age >= 12)).length;
const TASTE = ['rop', 'bar', 'tec', 'obr', 'via'],
  like = (W, a, k) => ((a.gus ? a.gus[k] : 1) * reglaPara(W, 'p_' + k, a.id)) / 100; // el gusto propio de cada hogar por la regla que se haya tocado
const lleno = (x, bas) => {
  const a = 1.3 * bas,
    b = (FIJO.mesa - 1.3) * bas;
  return x <= a ? x : a + b * (1 - Math.exp(-(x - a) / b));
}; // hasta un tercio más que la canasta se gasta todo; de ahí en más cada vez menos, sin pasar el tope
function budget(W, a) {
  // plan mensual de gasto del hogar
  const [mpc, usa] = gastoDe(W, a); // con el criterio de cada uno, o la regla de siempre
  const total = (mpc * a.y + usa * (a.dep + (a.cash || 0))) * (a.fre ? 0.72 : 1),
    fix =
      rentOf(W, a) +
      facturas(W, a) +
      (autoAnda(a) ? 5 : 0) * W.pf +
      teleCost(W, a) +
      (a.prep ? prepCost(W, a) : 0) +
      digi(W, a) +
      poliza(W, a) +
      riders(W, a.id) * 26 * W.px[PAPEL.colectivo] * (1 - W.r.bol / 100) +
      (a.y * reglaPara(W, 'vic', a.id)) / 100 +
      Ficha.seLeVa(W, a.id) +
      gastoEnCuidados(W, a.id);
  const bas = canastaRecordada(a),
    disc = total - fix,
    extra = Math.max(0, disc - bas);
  const tcr = ((W.tc / TC0) * (1 + W.r.ara / 100)) / 1.1 / encarecimiento(a);
  const far = Math.pow(tcr, -0.8),
    ext = extra * clamp(0.03 * far, 0.005, 0.2),
    sc =
      1 / Math.max(1, (0.085 * like(W, a, 'tec') + 0.12 * like(W, a, 'rop') + 0.14 * like(W, a, 'bar') + 0.09 * like(W, a, 'obr')) / 0.62),
    tec = extra * clamp(0.051 * far, 0.01, 0.3) * like(W, a, 'tec') * sc,
    rop = (Math.min(24 * a.ae * W.px[PAPEL.ropa], extra * 0.45) + extra * 0.05) * like(W, a, 'rop') * sc,
    bar = extra * 0.14 * like(W, a, 'bar') * sc,
    obr = extra * 0.09 * like(W, a, 'obr') * sc,
    pel = Math.min(bas * 0.12, extra * 0.1),
    lim = extra * (extra > bas * 0.8 ? 0.09 : 0),
    tal = a.dur.auto ? 10 * W.px[PAPEL.taller] : 0,
    out = ext + tec + rop + bar + obr + pel + lim + tal;
  const quiere = Math.max(disc - out, Math.min(bas, a.y * 0.95 - fix + a.dep * 0.5), 0),
    food = lleno(quiere, bas),
    sobra = quiere - food,
    g = ext + tec + rop + bar + obr,
    k = g ? 1 + (sobra * FIJO.otr) / g : 1; // en la mesa entra hasta un punto: de lo que sobra, una parte se va en otras cosas y el resto queda guardado
  return {
    total,
    bas,
    out: out + g * (k - 1),
    ext: ext * k,
    tec: tec * k,
    rop: rop * k,
    bar: bar * k,
    obr: obr * k,
    pel,
    lim,
    tal,
    extra,
    food,
    queda: sobra - g * (k - 1)
  };
}

// ───────── la despensa ─────────
const falta = (W, id) => {
  const o = deCasa(W, id).filter(p => p.away).length;
  return 1 - (0.8 * o) / Math.max(1, W.a[id].np);
}; // cuánto se come en la casa si parte de la familia está de viaje
function despensa(W, id, d = 7) {
  const a = W.a[id];
  a.rit = GOODS.map((g, i) => consumoMensual(a, i) / 30);
  a.al = a.rit.map(x => x * d);
} // d: días que faltan para la próxima compra
// ───────── la vaca de la casa: la tienen algunas familias que trabajan en el campo. Da leche para la mesa y lo que sobra se vende ─────────
const LECHE = GOODS.findIndex(g => g[0] === 'Leche' || g.n === 'Leche');
function vacas(W, HL, mes) {
  // la leche entra todos los días; una vez por semana se vende la que sobró y se paga el forraje
  for (const h of HL) {
    const a = W.a[h];
    if (!a.vaca || !a.al) continue;
    a.lech = (a.lech || 0) + 9;
    const t = Math.max(0, (a.rit ? a.rit[LECHE] : 1) * 3 - a.al[LECHE]),
      x = Math.min(t, a.lech);
    a.al[LECHE] += x;
    a.lech -= x;
    if (W.day % 7 === 3 && a.lech > 1) {
      const S = W.a[PAPEL.super],
        y = pay(W, PAPEL.super, h, Math.min(a.lech * W.ps[LECHE] * 0.55, S.dep * 0.1), 'Leche de su vaca');
      if (y) S.st[LECHE] += a.lech * 0.9;
      a.lech = 0;
      pay(W, h, PAPEL.cooperativa, Math.min(y * 0.25, a.dep), 'Forraje');
    }
  }
  if (mes)
    for (const h of HL) {
      const a = W.a[h],
        p = headPrice(W) * 1.3;
      if (a.tuvo && !a.vaca && a.dep > 1.5 * (a.fijo || 400) + p && alcanzaA(W, h, PAPEL.cooperativa, p) >= p * 0.95) {
        pay(W, h, PAPEL.cooperativa, p, 'Compra de una vaca');
        W.herd[PAPEL.cooperativa] = Math.max(0, W.herd[PAPEL.cooperativa] - 1);
        a.vaca = 1;
        news(W, h, `${a.n} compró otra vaca.`, 'bien');
      }
    }
}
function muereVaca(W, h) {
  const a = W.a[h];
  if (!a.vaca) return false;
  a.vaca = 0;
  a.tuvo = 1;
  news(W, h, `Se murió la vaca de ${a.n}.`, 'mal');
  return true;
}
function comer(W) {
  // cada día se gasta un poco de lo que hay en la casa; lo que se terminó, falta hasta la compra siguiente
  for (const h of hogares(W)) {
    const a = W.a[h];
    if (!a.np || !a.al) continue;
    const k = falta(W, h);
    a.al = a.al.map((x, i) => Math.max(0, x - a.rit[i] * k));
  }
}
const diasDe = (a, i) => (a.rit && a.rit[i] > 1e-6 ? a.al[i] / a.rit[i] : 0); // para cuántos días alcanza lo que hay de ese producto
const vencida = (W, G, i) => !!W.he && W.he.g.includes(i) && !(G && G.d && G.d[i]); // pensaba llevar de más por una oferta que ya no está
// ───────── decisiones diarias ─────────
function shop(W, id) {
  const out = deCasa(W, id).filter(p => p.away).length;
  if (out && out === W.a[id].np) return; // no hay nadie en casa
  const a = W.a[id],
    S = W.a[PAPEL.super],
    hayS = hay(W, PAPEL.super),
    B = budget(W, a),
    wk = (7 / 30) * (1 + 0.06 * noise(W, id));
  if (a.cash && a.dep < B.food * wk * 1.2) stash(W, id, a.dep - B.food * wk * 1.2);
  let m =
    B.food *
    wk *
    (0.5 + 0.5 * chanceDeTrueque(W, id)) *
    (1 - (0.8 * out) / a.np) *
    mesa(W, a) *
    (a.aco > 30 ? 1.7 : 1) *
    consumoElegido(W, id, PAPEL.super);
  if (!a.al) despensa(W, id, 0);
  const min = B.bas * wk;
  if (a.dep < Math.min(m, min)) {
    const q = min - a.dep;
    if (charge(W, id, q) < q * 0.95) borrow(W, id, Math.max(0, min - a.dep));
  }
  let cl = 0;
  if (a.club) {
    cl = Math.min(m * 0.7, a.club * 0.7);
    m -= cl;
    a.club *= 0.5;
  }
  m = Math.min(m, Math.min(a.dep * 1.9, a.dep + (a.qb || 0) * W.qv) * 0.9);
  if (m < 1) {
    a.cov = a.cov * 0.7;
    return;
  }
  look(W, id); // llega con un plan hecho a precios viejos y recién ahí ve los nuevos
  const G = hayS ? gondola(W, id) : null,
    ratio = clamp(m / Math.max(0.01, canastaRecordada(a) * wk), 0.2, 6),
    q = GOODS.map(
      (g, i) => consumoMensual(a, i) * wk * Math.pow(ratio, g.el) * Math.pow((G ? G.p[i] : W.ps[i]) / g.p / encarecimiento(a), -0.4)
    );
  if (G)
    q.forEach((x, i) => {
      if (!G.mx[i]) q[i] = 0;
    });
  const vg = vigilia(W, a);
  if (vg) {
    for (const i of CARNES) q[i] *= 1 - vg;
    q[PEZ] *= 1 + 6 * vg;
    q[10] *= 1 + vg;
    q[11] *= 1 + vg;
  }
  const come = falta(W, id),
    sirve = hayS ? andaHoy(W, PAPEL.super) : 1,
    got = [],
    sc = m / Math.max(0.01, sum(q.map((x, i) => x * (G ? G.p[i] : W.ps[i])))),
    det = [],
    O = hechoHoy(W),
    J = W.ojo && W.day <= W.ojo.d1 ? W.ojo : null;
  let sob = Math.max(0, a.dep * 0.95 - m);
  if (O) enGondola(W, id);
  let tot = 0,
    cov = 0,
    wt = 0,
    ti = 0,
    su = 0;
  q.forEach((x, i) => {
    x *= sc;
    if (G) x = Math.min(x, G.mx[i]);
    const hay = a.al[i],
      pl = x / (a.aco > 30 ? 1.7 : 1);
    if (!(a.aco > 30)) x = Math.max(0, x - hay);
    /* lo que sobró en casa no se vuelve a comprar */ const pz = W.ps[i] * (G && G.d ? 1 - G.d[i] : 1);
    if (a.ll && a.ll[i] && !vencida(W, G, i)) {
      const pv = G ? G.p[i] : W.ps[i],
        e = Math.min(a.ll[i], sob / (pv || 1));
      x += e;
      sob -= e * pv;
    }
    W.dayDem[i] += x;
    const y = hayS ? Math.min(x * sirve, S.st[i]) : x;
    if (y < x * 0.8) W.miss[i]++;
    if (hayS) S.st[i] -= y;
    else got.push([i, y]);
    W.sale[i] += y;
    tot += y * pz;
    if (G) {
      ti += y * pz * G.t[i];
      su += y * pz * G.s[i];
    }
    if (J && J.g.includes(i)) J.q[J.g.indexOf(i)] += y;
    a.al[i] = hay + y;
    a.rit[i] = pl / 7 / come;
    if (y > 0.005) det.push([i, +y.toFixed(2), +pz.toFixed(2)]);
  });
  if (!hayS) {
    const y = pay(W, id, PAPEL.super, tot, 'Comida comprada afuera', det),
      k = tot > 0 ? y / tot : 0;
    if (k < 0.999)
      for (const [i, q] of got) {
        a.al[i] -= q * (1 - k);
        W.sale[i] -= q * (1 - k);
      }
    tot = y;
  } // sin quien venda comida en el pueblo, se compra afuera: llega lo que se pudo pagar
  GOODS.forEach((g, i) => {
    const nd = consumoMensual(a, i);
    if (nd) {
      const w = nd * GOODS[i].p;
      wt += w;
      cov += w * Math.min(1, a.al[i] / (nd * wk * 0.85));
    }
  });
  if (hayS) pay(W, id, PAPEL.super, tot - su, 'Compra en el súper', det);
  if (su) pagaElEstado(W, PAPEL.super, su, 'Subsidio a los productos');
  if (ti) pay(W, id, 'gob', ti, 'Impuesto a los productos');
  if (hayS) S.iva += (tot * W.r.iva) / (100 + W.r.iva);
  W.cons += tot;
  W.conS = (W.conS || 0) + tot;
  W.volS += sum(det.map(d => d[1] * GOODS[d[0]].p));
  if (J) {
    J.x += tot;
    J.h[id] = (J.h[id] || 0) + 1;
  }
  if (O) O.van.push([W.day, id, +tot.toFixed(2), a.fu ? 1 : 0]);
  delete a.fu;
  delete a.ll;
  a.cov = a.cov * 0.5 + Math.max(cov / wt, Math.min(1, cov / wt + cl / Math.max(1, min))) * 0.5;
}
// Club de trueque: lo que sabe hacer cada uno
const HAZ0 = ['ropa arreglada', 'pan casero', 'tejidos', 'dulces', 'tortas', 'juguetes'];
const skill = (W, h) => {
  const p = deCasa(W, h)
    .filter(p => p.age >= 18)
    .sort((x, y) => (y.t === 'activo') - (x.t === 'activo'))[0];
  if (!p) return HAZ0[0];
  const e = p.job && place(p),
    z = e && HAZ.find(z => z[0].test(e));
  return z && noise(W, 'haz' + p.id) > -0.5 ? z[1] : HAZ0[Math.floor(((noise(W, 'hz' + p.id) + 1) / 2) * 5.99)];
};
function club(W, HL) {
  const m = [];
  for (const h of HL) {
    const a = W.a[h],
      ad = deCasa(W, h).filter(p => p.age >= 18 && !p.sick && !p.away),
      un = ad.filter(p => !p.job && p.t !== 'jubilado').length;
    if (!ad.length || !(W.r.tru || un || a.cov < 0.97 || a.dep < 0.5 * (a.fijo || 400) || a.cr > 5)) continue;
    const n = (faltanteDeComida(W, h) * 7) / 30 + (0.3 * (a.fijo || 400) * 7) / 30;
    m.push({ h, a, o: (un * 30 + (ad.length - un) * 9) * W.gIdx, n, g: 0, s: skill(W, h) });
  }
  let vol = 0;
  const L = [],
    deal = (x, y, q, cr) => {
      x.o -= q;
      y.n -= q;
      y.g += q;
      vol += q;
      if (cr) {
        x.a.cr = (x.a.cr || 0) + q;
        y.a.cr = (y.a.cr || 0) - q;
      }
    };
  m.sort((x, y) => dice(W, 'cl' + x.h) - dice(W, 'cl' + y.h));
  for (let i = 0; i < m.length; i++)
    for (let j = i + 1; j < m.length; j++) {
      const x = m[i],
        y = m[j],
        q = Math.min(x.o, y.o, x.n, y.n, 40 * W.gIdx);
      if (x.s === y.s || q < 3 || dice(W, 'cb' + x.h + y.h) > 0.5) continue;
      deal(x, y, q);
      deal(y, x, q);
      L.push({ f: x.h, t: y.h, x: q, n: `${x.s} por ${y.s}` });
    }
  for (const y of m)
    for (const x of m) {
      const q = Math.min(x.o, y.n, (y.a.cr || 0) + 60 * W.gIdx, 30 * W.gIdx);
      if (x === y || x.s === y.s || q < 3 || dice(W, 'cc' + x.h + y.h) > 0.4) continue;
      deal(x, y, q, 1);
      L.push({ f: x.h, t: y.h, x: q, n: `${x.s} a cambio de créditos` });
    }
  for (const x of m) {
    x.a.club = x.g;
    if (x.a.cov < 1) x.a.cov += (1 - x.a.cov) * Math.min(1, x.g / Math.max(1, (faltanteDeComida(W, x.h) * 7) / 30)) * 0.6;
  }
  W.club.n = m.length;
  W.club.vol = W.club.vol * 0.75 + vol;
  if (L.length) W.club.l = L.slice(0, 12).map(l => ({ ...l, d: W.day }));
  if (W.log)
    for (const l of L.slice(0, 4)) {
      const t = { d: W.day, f: l.f, t: l.t, x: l.x, k: 'Cambio en el club de trueque' };
      W.tx.push({ ...t, det: l.n });
      W.ev.push({ ...t, n: l.n });
    }
}

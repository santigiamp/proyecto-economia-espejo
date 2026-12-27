/* Economía Espejo · Acciones y granos. */
'use strict';

// ───────── Bolsa de Comercio: acciones y granos ─────────
// Una rueda por semana. Cada hogar le pone su propio valor a cada empresa con lo que ve: lo que tiene, lo que gana, lo que paga su banco, si viene subiendo y su ánimo. El precio se mueve según quién aparece más: compradores o vendedores.
const fundV = (W, f) =>
  W.a[f].k === 'banco'
    ? Math.max(0.03 * W.a[f].deps, patrimonioFinanciero(W, f)) * 1.1
    : Math.max(W.a[f].costM * 0.8, patrimonioFinanciero(W, f) + 14 * Math.max(0, W.a[f].avp || 0)); // lo que tiene más 14 meses de ganancia
const listed = (W, f) => !!(W.bol && W.bol.on[f] && !W.a[f].shut),
  firmVal = (W, f) => (listed(W, f) ? W.bol.p[f] : fundV(W, f));
const spare = a => Math.max(0, a.dep - 2 * (a.fijo || 400)),
  risk = W => Math.min(1, (W.pro.exr * W.r.s_exp) / 100); // cuánto pesa el miedo a otra expropiación
function worth(W, h, f) {
  // lo que vale la empresa entera para ese hogar
  const a = W.a[h],
    H = W.bol.h[f] || [],
    p = W.bol.p[f] || fundV(W, f),
    up = H.length > 8 ? clamp(p / H[H.length - 9] - 1, -0.4, 0.4) : 0,
    real = (tasaDeposito(W, a.bank) - (a.piE || 0)) * 12;
  return (
    fundV(W, f) *
    Math.sqrt(0.1 / clamp(0.1 + real, 0.03, 0.5)) *
    Math.max(
      0.2,
      1 +
        reglaPara(W, 'expe', h) / 500 +
        (up * 0.8 * W.r.s_mom) / 100 +
        (fija(W, 'acc' + h + f) - 0.5) * 0.4 +
        (dice(W, 'rueda' + h + f) - 0.5) * 0.1 +
        W.bol.mood
    ) *
    (1 - 0.5 * risk(W)) *
    (1 - 0.4 * W.fear)
  );
}
function trade1(W, f) {
  // la rueda de una empresa: junta órdenes, cruza lo que coincide y mueve el precio
  const B = W.bol,
    a = W.a[f],
    O = W.own[f],
    p = B.p[f],
    buy = [],
    sell = [];
  for (const h of hogaresHabitados(W)) {
    if (h === 'h19') continue;
    const x = W.a[h],
      s = O[h] || 0,
      v = worth(W, h, f),
      sp = spare(x);
    if (s > 0.001 && x.dep < 0.35 * (x.fijo || 400)) sell.push([h, s * p * 0.3]);
    else if (v > p * 1.03 && sp > 20) buy.push([h, sp * Math.min(0.12, 0.5 * (v / p - 1))]);
    else if (v < p * 0.97 && s > 0.001 && s <= 0.3) sell.push([h, s * p * clamp((p / v - 1) * 0.6, 0.03, 0.3)]);
  }
  const vx =
      fundV(W, f) * Math.max(0.2, 1 + W.bol.mood + (W.tc / W.tcM - 1) * -0.5 + (dice(W, 'afuera' + f) - 0.5) * 0.14) * (1 - 0.6 * risk(W)),
    se = O.ext || 0;
  if (vx > p * 1.05 && W.r.ied > 0) buy.push(['ext', p * 0.006 * Math.min(2, W.r.ied / 100)]);
  else if (vx < p * 0.95 && se > 0.01) sell.push(['ext', (dolaresDisponibles(W, Math.min(se, 0.015) * p) * W.r.cue) / 100]);
  const b = sum(buy.map(x => x[1])),
    s = sum(sell.map(x => x[1])),
    x = Math.min(b, s);
  let n = 0;
  if (x > 1) {
    const L = buy.map(q => [q[0], (q[1] * x) / b]).sort((q, r) => r[1] - q[1]),
      R = sell.map(q => [q[0], (q[1] * x) / s]).sort((q, r) => r[1] - q[1]);
    let i = 0,
      j = 0;
    while (i < L.length && j < R.length) {
      const m = Math.min(L[i][1], R[j][1]),
        [c] = L[i],
        [v] = R[j];
      if (m > 0.5 && c !== v) {
        const y = pay(W, c, v, W.a[c].k === 'hogar' ? Math.min(m, W.a[c].dep) : m, 'Compra de acciones', a.n),
          q = Math.min(O[v] || 0, y / p);
        O[v] -= q;
        if (O[v] < 1e-6) {
          O[c] = (O[c] || 0) + O[v];
          delete O[v];
        }
        O[c] = (O[c] || 0) + q;
        n += y;
        B.ops.unshift({ d: W.day, f, b: c, s: v, x: y, q });
      }
      L[i][1] -= m;
      R[j][1] -= m;
      if (L[i][1] < 0.01) i++;
      if (R[j] && R[j][1] < 0.01) j++;
    }
  }
  B.p[f] = Math.max(1, p * (1 + (0.05 * (b - s)) / (b + s + 0.002 * p + 1)));
  B.vm += n;
  (B.h[f] = B.h[f] || []).push(+B.p[f].toFixed(1));
  if (B.h[f].length > 160) B.h[f].shift();
  B.o[f] = [Math.round(b), Math.round(s)];
}
const parity = W => ((((W.tc / TC0) * W.r.wal) / 100) * (1 - W.r.ret / 100)) / 0.95; // lo que queda por vender el grano afuera, después de retenciones y puerto
function grains(W) {
  // la pizarra: el campo no vende por menos que exportar; la aceitera paga más cuando hay poco grano para lo que puede moler
  const G = W.bol.gr,
    P = parity(W),
    lo = 0.93 * P,
    hi = 1.25 * P,
    cap = trabajoEfectivo(W, PAPEL.aceitera) * 1900,
    w = chair(W, PAPEL.estancia),
    wait = clamp(w ? W.a[w.h].dE || 0 : 0, 0, 0.5);
  let a = lo,
    b = hi;
  for (let i = 0; i < 24; i++) {
    const p = (a + b) / 2,
      dem = Math.min(cap, 3200) * clamp(((hi - p) / (hi - lo)) * 1.3, 0, 1),
      of = (W.silo + 900) * clamp((0.5 + 4 * (p / P - 1)) * (1 - wait), 0.05, 1);
    if (dem > of) a = p;
    else b = p;
  } // hasta que lo pedido iguale a lo ofrecido
  G.p += ((a + b) / 2 - G.p) * 0.5;
  G.h.push(+G.p.toFixed(4));
  if (G.h.length > 160) G.h.shift();
}
function session(W) {
  const B = W.bol;
  grains(W);
  B.mood *= 0.93;
  if (W.pro.reg !== 'priv' || W.r.tru) return;
  for (const f in B.on) if (listed(W, f)) trade1(W, f);
  B.ops.length = Math.min(B.ops.length, 40);
}
function place1(W, f, sh, p, get) {
  // ofrece una parte de la empresa: primero a los hogares que la ven barata, después a los de afuera. Devuelve cuánto se vendió
  const O = W.own[f],
    n0 = W.a[f].n,
    L = hogaresHabitados(W)
      .filter(h => h !== 'h19' && spare(W.a[h]) > 20)
      .map(h => [h, worth(W, h, f)])
      .filter(x => x[1] > p * 0.9)
      .sort((x, y) => y[1] - x[1]);
  let left = sh;
  for (const [h] of L) {
    if (left < 0.002) break;
    if (O[h] > 0.3) continue;
    const x = Math.min(left * p, spare(W.a[h]) * 0.4);
    if (x < 5) continue;
    const y = get(h, x);
    O[h] = (O[h] || 0) + y / p;
    left -= y / p;
  }
  if (left > 0.002 && W.r.ied > 0) {
    const s = left * (1 - risk(W)),
      y = get('ext', s * p);
    O.ext = (O.ext || 0) + y / p;
    left -= y / p;
  }
  return sh - left;
}
function goPublic(W, f, pct) {
  // los dueños ofrecen una parte y la empresa empieza a cotizar
  const B = W.bol,
    a = W.a[f],
    O = W.own[f];
  if (!O || a.shut || B.on[f] || W.pro.reg !== 'priv' || W.pro.wk[f] || !(pct > 0)) return false;
  const p = fundV(W, f),
    old = Object.entries(O),
    k = pct / 100;
  const s = place1(W, f, k, p, (b, x) => {
    let y = 0;
    for (const [o, q] of old) if (o !== b) y += pay(W, b, o, x * q, 'Compra de acciones', a.n);
    return y;
  });
  if (s < 0.01) return false;
  for (const [o, q] of old) {
    O[o] -= s * q;
    if (O[o] < 1e-6) delete O[o];
  }
  fixOwn(W, f);
  B.on[f] = 1;
  B.n[f] = 1e4;
  B.p[f] = p;
  B.h[f] = [+p.toFixed(1)];
  B.p0[f] = p;
  board(W, f);
  news(W, f, `${a.n} empezó a cotizar en la Bolsa: sus dueños vendieron ${Math.round(s * 100)}%.`, 'regla');
  return true;
}
function issue(W, f, pct) {
  // acciones nuevas: la plata entra a la empresa y los dueños de antes quedan con una parte más chica
  const a = W.a[f],
    O = W.own[f];
  if (!listed(W, f) || a.k !== 'empresa' || W.pro.reg !== 'priv') return false;
  const p = firmVal(W, f),
    k = pct / 100;
  let got = 0;
  const before = { ...O };
  const s = place1(W, f, k, p, (b, x) => {
    const y = pay(W, b, f, x, 'Emisión de acciones', a.n);
    got += y;
    return y;
  });
  if (s < 0.005) return false;
  const t = 1 + s;
  for (const o in O) O[o] /= t;
  fixOwn(W, f);
  W.bol.p[f] = p + got;
  W.bol.n[f] = (W.bol.n[f] || 1e4) * t;
  grow(W, f, got);
  board(W, f);
  news(W, f, `${a.n} emitió acciones nuevas y juntó $${plataAbreviada(Math.round(got))} para crecer.`, 'bien');
  return true;
}
const fixOwn = (W, f) => {
  const O = W.own[f],
    t = sum(Object.values(O));
  if (t > 0) for (const o in O) O[o] /= t;
};
function grow(W, f, x) {
  // usa plata nueva para máquinas, obras y gente
  const a = W.a[f],
    y =
      pay(W, f, PAPEL.fabrica, f === PAPEL.fabrica ? 0 : x * 0.3, 'Compra de máquinas') +
      pay(W, f, winner(W), CONSTRUCTORAS.includes(f) ? 0 : x * 0.2, 'Obras en la empresa'),
    z = pay(W, f, 'ext', dolaresParaImportar(W, x * 0.2), 'Importación de máquinas');
  W.imp += z;
  a.maq *= 1 + Math.min(0.4, (0.1 * (y + z)) / (a.costM || 1));
  abreBusqueda(W, f, 1, ' por la ampliación');
  if (STEADY.includes(f)) a.n0++;
}
function forward(W, n) {
  if (W.bol.gr.fwd || !(n > 0)) return false;
  W.bol.gr.fwd = { p: W.bol.gr.p, left: n, n };
  news(W, PAPEL.estancia, `La estancia le vendió a la aceitera la cosecha de los próximos ${n} meses al precio de hoy.`, 'regla');
  return true;
}
const ixB = W => {
  const l = Object.keys(W.bol.on).filter(f => listed(W, f));
  return l.length ? (sum(l.map(f => W.bol.p[f] / W.bol.p0[f])) / l.length) * 100 : 0;
};

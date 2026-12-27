/* Economía Espejo · Préstamos internacionales, inversión de afuera y tierras. */
'use strict';

// ───────── crédito internacional, inversión extranjera y tierras ─────────
const FMI = 'Préstamo del organismo internacional',
  FMIC = 'Devolución del préstamo internacional';
function credit(W, usd) {
  // pide dólares para el Estado: llegan en cuatro cuotas trimestrales, si se cumple la meta fiscal
  if (!esNacional(W) || !(usd > 0) || W.fmi.bad) return false;
  W.fmi.left += usd;
  W.fmi.step = W.fmi.left / 4;
  W.fmi.wait = 0;
  news(
    W,
    'gob',
    `Acuerdo por US$ ${Math.round(usd * USDK).toLocaleString('es-AR')} con el organismo de crédito internacional, en cuatro desembolsos.`,
    'regla'
  );
  tranche(W, true);
  return true;
}
function tranche(W, first) {
  const F = W.fmi,
    G = W.a.gob,
    H = W.hist.slice(-3),
    res = H.length ? sum(H.map(h => h.resP)) / H.length : 0;
  F.wait = 3;
  if (!first && res < W.r.f_met) {
    news(
      W,
      'gob',
      `El organismo no desembolsó: el resultado fiscal fue ${res.toFixed(1)}% del producto y la meta es ${W.r.f_met}%.`,
      'mal'
    );
    return;
  }
  const u = Math.min(F.step, F.left),
    x = pay(W, 'ext', 'gob', u * W.tc, FMI);
  F.left -= u;
  G.fx = (G.fx || 0) + u;
  G.cum -= x;
  W.a.ext.cum += x;
  F.quota = G.fx / Math.max(1, W.r.f_pla - 12);
  F.grace = Math.max(F.grace, first ? 12 : 0);
  news(W, 'gob', `Entraron US$ ${Math.round(u * USDK).toLocaleString('es-AR')} del organismo internacional.`, 'bien');
}
function serve(W) {
  // cada mes: intereses y, pasado el año de gracia, capital
  const F = W.fmi,
    G = W.a.gob;
  if (F.left > 0.5 && --F.wait <= 0) tranche(W);
  if (!(G.fx > 0.01)) {
    F.quota = 0;
    return;
  }
  const i = (G.fx * W.r.f_tas) / 1200,
    c = F.grace > 0 ? 0 : Math.min(F.quota, G.fx);
  if (F.grace > 0) F.grace--;
  const can = Math.max(0, W.a.bc.usd - W.usd0 * 0.05);
  if (can < i + c) {
    F.bad = (F.bad || 0) + 1;
    if (F.bad === 1)
      news(W, 'gob', 'El Estado no consiguió dólares para pagarle al organismo internacional: entró en atraso y no le prestan más.', 'mal');
    return;
  }
  if (F.bad) {
    F.bad = 0;
    news(W, 'gob', 'El Estado se puso al día con el organismo internacional.', 'bien');
  }
  pagaElEstado(W, 'ext', i * W.tc, 'Intereses de la deuda externa');
  const x = pagaElEstado(W, 'ext', c * W.tc, FMIC);
  G.fx = Math.max(0, G.fx - x / W.tc);
  G.cum += x;
  W.a.ext.cum -= x;
}
function invest(W, f, kind, usd) {
  // capital de afuera: 'compra' les paga a los dueños de hoy; 'amplia' pone plata nueva en la empresa
  const o = W.own[f],
    a = W.a[f];
  if (!o || a.shut || !(usd > 0) || W.pro.reg !== 'priv' || W.pro.wk[f]) return false;
  const v = firmVal(W, f),
    x = usd * W.tc;
  if (kind === 'compra') {
    const loc = 1 - (o.ext || 0),
      s = Math.min(loc, x / v);
    if (s < 0.01) return false;
    for (const k of Object.keys(o))
      if (k !== 'ext') {
        const y = (o[k] / loc) * s;
        pay(W, 'ext', k, y * v, 'Inversión extranjera directa', 'compra de acciones de ' + a.n);
        o[k] -= y;
        if (o[k] < 0.001) {
          o.ext = (o.ext || 0) + o[k];
          delete o[k];
        }
      }
    o.ext = (o.ext || 0) + s;
    news(W, f, `Capitales de afuera compraron ${Math.round(s * 100)}% de ${a.n}. La plata fue a sus dueños.`, 'regla');
  } else {
    pay(W, 'ext', f, x, 'Inversión extranjera directa', 'ampliación de ' + a.n);
    const s = x / (v + x);
    for (const k in o) o[k] *= 1 - s;
    o.ext = (o.ext || 0) + s;
    grow(W, f, x);
    if (listed(W, f)) W.bol.p[f] += x;
    news(
      W,
      f,
      `Capitales de afuera pusieron US$ ${Math.round(usd * USDK).toLocaleString('es-AR')} para ampliar ${a.n} y se quedaron con ${Math.round(s * 100)}%.`,
      'bien'
    );
  }
  board(W, f);
  return true;
}

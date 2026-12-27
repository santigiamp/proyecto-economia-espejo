/* Economía Espejo · El instituto y sus avances. */
'use strict';

// ───────── ciencia: un instituto público que a veces descubre algo ─────────
// Lo que se investiga se acumula todos los meses según cuánta gente trabaja y con qué equipos. Cuándo llega un avance no se sabe de antemano. Después tarda en llegar a todos.
const avanceTecnico = (W, k) => ((W.sci.av[k] || 0) * W.r.s_ava) / 100,
  rendimientoTecnico = (W, f) => {
    let x = 1;
    for (const k in W.sci.av) x += (AVA[k][2][f] || 0) * avanceTecnico(W, k);
    return x * cambiaTec(W, f, 'rinde');
  };
function discover(W, k) {
  const S = W.sci;
  if (!AVA[k] || S.av[k] !== undefined) return false;
  S.av[k] = 0.02;
  S.l.push({ k, d: W.day });
  S.k = 0;
  S.meta = 26 * (0.6 + 0.8 * dice(W, 'meta' + S.l.length));
  if (S.foco === k) S.foco = '';
  news(W, 'gob', `Avance del instituto: ${AVA[k][0].toLowerCase()}. De a poco lo van a ir usando todos.`, 'bien');
  return true;
}
function science(W) {
  const S = W.sci,
    t = W.p.filter(p => place(p) === PAPEL.instituto && !p.sick && !p.leave && !p.vac),
    n = sum(t.map(p => p.k)),
    left = Object.keys(AVA).filter(k => S.av[k] === undefined),
    want = W.r.cie * W.gIdx + Math.min(S.fund, 900 * W.gIdx);
  let g = 0;
  for (const k in S.av) S.av[k] = Math.min(1, S.av[k] + ((0.03 + 0.16 * S.av[k]) * W.r.s_dif) / 100);
  if (n > 0 && left.length && want > 1) {
    const c = want * 0.4;
    govFund(W, want);
    const a = pagaElEstado(W, PAPEL.electro, c, 'Equipos de investigación');
    if (hay(W, PAPEL.electro)) W.a[PAPEL.electro].iva += (a * W.r.iva) / (100 + W.r.iva);
    equip(W, a);
    const b = pagaElEstado(W, 'ext', dolaresParaImportar(W, want - c), 'Equipos de laboratorio');
    W.imp += b;
    g = a + b;
    S.fund = Math.max(0, S.fund - Math.max(0, g - W.r.cie * W.gIdx));
  }
  S.g = g;
  if (!left.length) return;
  S.k += n * (0.35 + 0.65 * Math.sqrt(Math.min(4, g / (400 * W.gIdx))));
  if (S.k >= S.meta) discover(W, S.foco || left[Math.floor(dice(W, 'hallazgo') * left.length)]);
}
function sponsor(W, f, x, k) {
  const y = pay(W, f, 'gob', Math.min(x, Math.max(0, W.a[f].dep * 0.8)), 'Aporte a la investigación', W.a[f].n);
  if (y < 1) return false;
  W.sci.fund += y;
  if (k && W.sci.av[k] === undefined) W.sci.foco = k;
  news(W, f, `${W.a[f].n} puso $${plataAbreviada(Math.round(y))} para investigar.`, 'bien');
  return true;
}

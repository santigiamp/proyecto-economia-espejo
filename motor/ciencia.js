/* Economía Espejo · El instituto y sus avances. */
'use strict';

// ───────── ciencia: un instituto público que a veces descubre algo ─────────
// Lo que se investiga se acumula todos los meses según cuánta gente trabaja y con qué equipos. Cuándo llega un avance no se sabe de antemano. Después tarda en llegar a todos.
const AVA = {
  semilla: ['Semillas que rinden más y aguantan la sequía', 'El campo produce 15% más con el mismo trabajo y pierde menos si no llueve.', { coop: .15, estan: .15 }],
  maquina: ['Máquinas que hacen más con el mismo trabajo', 'La industria, la cantera y las constructoras rinden 12% más.', { fab: .12, acei: .12, hidro: .12, cant: .12, obra: .12, obr2: .12 }],
  prog: ['Programas que ordenan el trabajo', 'Comercios y servicios rinden 10% más.', { luz: .05, agua: .05, super: .1, dist: .1, tecno: .1, tele: .1, ropa: .1, farm: .1, clin: .1, trans: .1, tall: .1, estu: .1, aseg: .1, corr: .1, inmo: .1 }],
  trata: ['Un tratamiento médico nuevo', 'Los tratamientos necesitan cerca de 40% menos semanas.', {}],
  mater: ['Materiales de acá que reemplazan importados', 'Para producir hace falta comprar 35% menos afuera.', {}]
};
const av = (W, k) => (W.sci.av[k] || 0) * W.r.s_ava / 100, tec = (W, f) => { let x = 1; for (const k in W.sci.av) x += (AVA[k][2][f] || 0) * av(W, k); return x * cambiaTec(W, f, 'rinde'); };
function discover(W, k) { const S = W.sci; if (!AVA[k] || S.av[k] !== undefined) return false; S.av[k] = .02; S.l.push({ k, d: W.day }); S.k = 0; S.meta = 26 * (.6 + .8 * dice(W, 'meta' + S.l.length)); if (S.foco === k) S.foco = ''; news(W, 'gob', `Avance del instituto: ${AVA[k][0].toLowerCase()}. De a poco lo van a ir usando todos.`, 'bien'); return true; }
function science(W) {
  const S = W.sci, t = W.p.filter(p => place(p) === 'inst' && !p.sick && !p.leave && !p.vac), n = sum(t.map(p => p.k)), left = Object.keys(AVA).filter(k => S.av[k] === undefined), want = W.r.cie * W.gIdx + Math.min(S.fund, 900 * W.gIdx); let g = 0;
  for (const k in S.av) S.av[k] = Math.min(1, S.av[k] + (.03 + .16 * S.av[k]) * W.r.s_dif / 100);
  if (n > 0 && left.length && want > 1) { const c = want * .4; govFund(W, want); const a = gpay(W, 'tecno', c, 'Equipos de investigación'); W.a.tecno.iva += a * W.r.iva / (100 + W.r.iva); equip(W, a); const b = gpay(W, 'ext', fxi(W, want - c), 'Equipos de laboratorio'); W.imp += b; g = a + b; S.fund = Math.max(0, S.fund - Math.max(0, g - W.r.cie * W.gIdx)); }
  S.g = g; if (!left.length) return; S.k += n * (.35 + .65 * Math.sqrt(Math.min(4, g / (400 * W.gIdx)))); if (S.k >= S.meta) discover(W, S.foco || left[Math.floor(dice(W, 'hallazgo') * left.length)]);
}
function sponsor(W, f, x, k) { const y = pay(W, f, 'gob', Math.min(x, Math.max(0, W.a[f].dep * .8)), 'Aporte a la investigación', W.a[f].n); if (y < 1) return false; W.sci.fund += y; if (k && W.sci.av[k] === undefined) W.sci.foco = k; news(W, f, `${W.a[f].n} puso $${N$(Math.round(y))} para investigar.`, 'bien'); return true; }

/* Economía Espejo · papeles vacíos: el mismo pueblo, cada vez sin uno de los lugares que el motor espera encontrar. Uso: node pruebas/vacios.js [semilla] [papel] [--todo]
   Un pueblo sin taller, sin aseguradora o sin súper tiene que andar igual: nadie trabaja ahí, nadie le paga, la plata cierra y los números existen. Qué pasa con lo que ese lugar hacía está en docs/PLAN.md, etapa 7. */
'use strict';
const { abre, juez } = require('./carga.js'), J = juez('Papeles vacíos'), arg = process.argv.slice(2).filter(a => !a.startsWith('--')), s = +(arg[0] || 7), SOLO = arg[1], TODO = process.argv.includes('--todo'), DIAS = 400;
const raro = o => { const v = []; const anda = (x, k, n) => { if (typeof x === 'number') { if (!Number.isFinite(x)) v.push(k); } else if (x && typeof x === 'object' && n < 4) for (const q in x) anda(x[q], k + '.' + q, n + 1); }; anda(o, '', 0); return v; };
const { M, c } = abre(s), PAPEL = require('vm').runInContext('PAPEL', c), claveL = require('vm').runInContext('claveL', c), [ep] = M.arranque(new Date(2026, 11, 24, 12)); M.ponFecha(ep);
const vive = (L, id, dias = DIAS) => { const W = M.create(s, true, 'pais', L), P = {}, T = {}; for (let i = 0; i < dias; i++) { M.step(W); for (const e of W.ev) if (e.t === 'ext' && e.k !== 'Arancel') T[e.k] = (T[e.k] || 0) + e.x; else if (e.x > .01 && (e.f === id || e.t === id)) { const q = `${e.f === id ? 'paga' : 'cobra'} «${e.k}»`; P[q] = (P[q] || 0) + e.x; } W.ev = []; } W.trajo = T; W.pagos = Object.entries(P).sort((a, b) => b[1] - a[1]).map(([q, x]) => `${q} ${x.toFixed(0)}`); return W; };
const TRAE = require('vm').runInContext('TRAE', c), come = W => { const l = M.live(W); return M.sum(l.map(h => W.a[h].cov)) / l.length; };
const B = vive(), ocup = W => W.p.filter(p => p.job).length / W.p.filter(p => p.t === 'activo' || p.job).length;
for (const k of Object.keys(PAPEL)) {
  if (SOLO && k !== SOLO) continue; const id = PAPEL[k]; let W;
  try { W = vive({ sin: [k] }, id); } catch (e) { J.ve(false, `sin ${k} (${id}): se rompe · ${e.message} · ${(e.stack.split('\n')[1] || '').trim()}`); continue; }
  const a = Math.abs(M.audit(W)), v = raro(W), A = W.a[id], gente = W.p.filter(p => claveL(p) === id).length, pagos = W.pagos;
  J.ve(a < 1e-6, `sin ${k}: la plata cierra (${a.toExponential(1)})`); J.ve(!v.length, `sin ${k}: todos los números existen${v.length ? ': ' + v.slice(0, 5).join(', ') : ''}`);
  J.ve(!gente, `sin ${k}: nadie trabaja ahí${gente ? ` (${gente})` : ''}`); if (A) J.ve(!pagos.length, `sin ${k}: nadie le paga ni le cobra${pagos.length ? ': ' + pagos.slice(0, 6).join('; ') : ''}`);
  if (A) { const q = W.nohay && W.nohay[id] || {}, quiso = M.sum(Object.values(q)), vino = M.sum(Object.keys(q).map(x => W.trajo[x] || 0) );
    if (TRAE.has(k)) J.ve(!quiso || vino > quiso * .3, `sin ${k}: lo que vendía se trae de afuera (${quiso ? (vino / quiso * 100).toFixed(0) : 0}% de lo que se quiso comprar)`); else J.ve(Object.keys(q).every(x => !(W.trajo[x] > (B.trajo[x] || 0) + 1)), `sin ${k}: lo que hacía no se consigue en otro lado`); }
  J.ve(come(W) > come(B) - .12, `sin ${k}: la gente come (${(come(W) * 100).toFixed(0)}% de lo que necesita; con todo, ${(come(B) * 100).toFixed(0)}%)`);
  if (TODO && W.nohay && W.nohay[id]) console.log(`      sin ${k}: no se pudo comprar · ${Object.entries(W.nohay[id]).sort((x, y) => y[1] - x[1]).map(([q, x]) => `${q} ${x.toFixed(0)}`).join(' · ')}`);
  if (TODO) console.log(`      sin ${k}: ${W.p.length} personas (con todo, ${B.p.length}), con trabajo ${(ocup(W) * 100).toFixed(0)}% (${(ocup(B) * 100).toFixed(0)}%), precios ${(W.cpi / B.cpi * 100).toFixed(0)}, dólar ${(W.tc / B.tc * 100).toFixed(0)}`);
}
J.fin();

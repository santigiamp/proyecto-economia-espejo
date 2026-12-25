/* Economía Espejo · pruebas del motor: un año entero, con varias semillas. Uso: node pruebas/motor.js [semilla] */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'), J = juez('Motor'), SEM = process.argv[2] ? [+process.argv[2]] : [7, 11];
const corre = (M, W, n) => { for (let i = 0; i < n; i++) { M.step(W); W.ev = []; } return W; }, p1 = x => (x * 100).toFixed(1) + '%', raro = o => { const v = []; const anda = (x, k, n) => { if (typeof x === 'number') { if (!Number.isFinite(x)) v.push(k); } else if (x && typeof x === 'object' && n < 4) for (const q in x) anda(x[q], k + '.' + q, n + 1); }; anda(o, '', 0); return v; };
for (const s of SEM) {
  const { M } = abre(s), W0 = pueblo(M, s), casos = {
    'sin cambios': () => 0,
    'sin IVA, con las reglas': W => M.setRule(W, 'iva', 0),
    'sin IVA, nadie toca sus precios': W => { M.setRule(W, 'iva', 0); M.avisaIVA(W); M.esperan(W); },
    'sin IVA, todos lo pasan entero': W => { M.setRule(W, 'iva', 0); M.avisaIVA(W); M.esperan(W); for (const f of M.FIRMS) if (M.tocaIVA(W, f)) M.decide(W, f, { iva: 100, dice: 'x' }); },
    'todos compran menos en el bar': W => M.decidenP(W, W.p.filter(p => p.age > 12).map(p => ({ id: p.id, dice: 'x', compra: [{ id: 'bar', x: 0 }], reclamo: [{ id: 'bar', x: 'que baje los precios' }], rato: ['musica'], plantas: 1 }))),
    'sin IVA, dólar fijo que nadie mueve': W => { M.setRule(W, 'iva', 0); M.avisaIVA(W); M.esperan(W); M.dolar(W, 'fijo'); W.a.bc.li = 1e9; },
    'el Central lo fija en 2.500': W => M.decide(W, 'bc', { dolar: 2500, dice: 'x' }),
  }, R = {}, R4 = {}; // R4: a los cuatro meses. Más adelante puede haber una devaluación, y ahí los precios se mueven por otra cosa
  for (const k in casos) { const W = structuredClone(W0); casos[k](W); corre(M, W, 120); R4[k] = structuredClone(W); corre(M, W, 245); R[k] = W; const a = Math.abs(M.audit(W)); J.ve(a < 1e-6, `semilla ${s}, ${k}: la plata cierra (${a.toExponential(1)})`); const v = raro(W); J.ve(!v.length, `semilla ${s}, ${k}: todos los números existen${v.length ? ': ' + v.slice(0, 4).join(', ') : ''}`); }
  for (const k in R) console.log(`      semilla ${s}, ${k}: precios ${(R[k].cpi / R['sin cambios'].cpi * 100).toFixed(0)}, dólar ${(R[k].tc / R['sin cambios'].tc * 100).toFixed(0)}, reservas ${R[k].a.bc.usd | 0}`); const px = k => M.comoEstan(R4[k], R4['sin cambios'], 'super'), v = k => R[k].a.bar.rev / R['sin cambios'].a.bar.rev - 1;
  J.ve(Math.abs(px('sin IVA, nadie toca sus precios')) < .02, `semilla ${s}: si nadie decide, los precios del súper quedan casi igual (${p1(px('sin IVA, nadie toca sus precios'))})`);
  J.ve(px('sin IVA, todos lo pasan entero') < -.12, `semilla ${s}: si lo pasan entero, bajan (${p1(px('sin IVA, todos lo pasan entero'))})`);
  J.ve(v('todos compran menos en el bar') < -.4, `semilla ${s}: si la gente deja de ir al bar, el bar vende menos (${p1(v('todos compran menos en el bar'))})`);
  const dol = W => W.tc / M.TC0 * M.DOLAR, F = R['sin IVA, dólar fijo que nadie mueve']; J.ve(M.deFlota(W0) && Math.abs(dol(W0) / M.DOLAR - 1) < .35, `semilla ${s}: el dólar arranca flotando ($ ${dol(W0).toFixed(0)})`);
  J.ve(Math.abs(dol(F) - dol(W0)) < 1 && F.a.bc.usd >= 0, `semilla ${s}: si lo decide el Central y no lo mueve, no salta solo (reservas ${F.a.bc.usd | 0})`); J.ve(Math.abs(dol(R['el Central lo fija en 2.500']) - 2500) < 1, `semilla ${s}: el Central puede ponerle precio`);
  { const g = q => { const W = structuredClone(W0); W.fl = { u: 5000, t: W.tc, m: 5000 * q }; W.a.bc.usd = 5000 * q; for (let i = 0; i < 200; i++) M.flota(W); return Math.log(W.tc / W0.tc); }; J.ve(Math.abs(g(.5) + g(2)) < .02 && g(.5) > .15, `semilla ${s}: flotando, sube y baja con la misma fuerza`); }
  const a = corre(M, structuredClone(W0), 60), M2 = abre(s).M, W2 = pueblo(M2, s), b = corre(M2, W2, 60); J.ve(JSON.stringify(a.a) === JSON.stringify(b.a), `semilla ${s}: la misma semilla da lo mismo`); { const g = structuredClone(a), x = JSON.stringify(g); M.completa(g, g); J.ve(JSON.stringify(g) === x, 'abrir una partida guardada no le cambia nada'); }
}
J.fin();

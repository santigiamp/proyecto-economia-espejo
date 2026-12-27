/* Economía Espejo · la cuota de una obra no deja a nadie con la cuenta bajo cero.
   Lo que tiene que cumplir: una familia que paga la construcción de una casa («Construcción de viviendas») nunca queda debiendo en su cuenta por esa cuota,
   tenga mucho, poco o casi justo lo que hace falta, con crédito o sin él. Y la plata sigue cerrando.
   Cómo se prueba: se lleva el pueblo hasta la víspera del día en que se pagan las obras; a cada familia que paga una se la deja con una parte de la cuota
   (de 0% a 102%, más fino cerca del 100%), se hace correr ese día y se mira cómo quedó. La plata se le saca o se le da con un pago (`pay`) contra el Estado, no tocando el número.
   Uso: node pruebas/obras.js [semilla] [--gente 400] [--sin taller,super] [--todo, para ver cada familia] */
'use strict';
const vm = require('vm'), { abre, pueblo, juez } = require('./carga.js'), J = juez('Obras'), ARG = process.argv.slice(2), pos = [], op = {};
for (let i = 0; i < ARG.length; i++) if (['--gente', '--sin'].includes(ARG[i])) op[ARG[i].slice(2)] = ARG[++i]; else if (ARG[i].startsWith('--')) op[ARG[i].slice(2)] = 1; else pos.push(ARG[i]);
const s = +(pos[0] || 7), GENTE = +op.gente || 0, { M, c } = abre(s), PAPEL = vm.runInContext('PAPEL', c), SIN = (op.sin || '').split(',').filter(k => Object.hasOwn(PAPEL, k)), pay = vm.runInContext('pay', c), K = 'Construcción de viviendas';
const T = `semilla ${s}${GENTE ? `, ${GENTE} personas` : ''}${SIN.length ? `, sin ${SIN.join(', ')}` : ''}`, f2 = x => x.toFixed(2), p1 = x => (x * 100).toFixed(1) + '%';
const W0 = pueblo(M, s, { ...(SIN.length ? { sin: SIN } : {}), ...(GENTE ? { gente: GENTE } : {}) }), casa = (W, id) => W.a[id] && W.a[id].k === 'hogar', pagos = (ev, k) => M.sum(ev.filter(e => e.f === k && e.k === K).map(e => e.x));
const dia = W => { W.log = true; W.ev = []; W.tx = []; M.step(W); const ev = W.ev; W.ev = []; W.tx = []; return ev; }, deja = (W, k, x) => { const d = W.a[k].dep - x; return d > 0 ? pay(W, k, 'gob', d, 'Prueba: se le saca') : pay(W, 'gob', k, -d, 'Prueba: se le da'); };
// la víspera del día en que una familia paga una obra
let E = null; { const W = structuredClone(W0); for (let i = 0; i < 45 && !E; i++) { const antes = structuredClone(W), ev = dia(W); if (ev.some(e => e.k === K && casa(W, e.f))) E = antes; } }
if (!E) { console.log(`      ${T}: no se probó, en 45 días ninguna familia pagó una obra`); process.exitCode = 3; } else {
  const paga = [...new Set(M.hogares(E).filter(h => E.a[h].obr && casa(E, E.a[h].obr.who) && E.a[E.a[h].obr.who].np > 0).map(h => E.a[h].obr.who))], FR = [...Array(10).keys()].map(i => i * .1), FINO = [...Array(15).keys()].map(i => .95 + i * .005), PARTES = [...FR, ...FINO];
  let rojo = [], peor = 0, filo = 0, menos = 0, minP = 1, freno = 0, entera = 0, n = 0, usadas = 0;
  for (const k of paga) {
    const R = structuredClone(E); pay(R, 'gob', k, 1e5, 'Prueba: se le da'); const x = pagos(dia(R), k); if (!(x > 0)) continue; usadas++; let q = { filo: 0, menos: 0, freno: 0, entera: 0, min: Infinity };
    for (const cred of [1, 0]) for (const f of PARTES) { const W = structuredClone(E); if (!cred) M.setRule(W, 'cre', 0); deja(W, k, f * x); const a0 = Math.abs(M.audit(W)), ev = dia(W), p = pagos(ev, k), a = W.a[k]; n++; peor = Math.max(peor, a0, Math.abs(M.audit(W))); q.min = Math.min(q.min, a.dep);
      for (const id in W.a) if (W.a[id].dep < -1e-9) rojo.push(`${id} con ${W.a[id].dep.toFixed(4)} el día ${W.day}, cuando ${k} tenía el ${p1(f)} de una cuota de ${f2(x)}${cred ? '' : ' y no había crédito'}${p ? ` y pagó ${f2(p)}` : ''}`);
      if (!p) { freno++; q.freno++; } else if (p < x * (1 - 1e-9)) { menos++; q.menos++; minP = Math.min(minP, p / x); } else { entera++; q.entera++; } if (p && a.dep < .02 * x) { filo++; q.filo++; } }
    if (op.todo) console.log(`      ${k}, cuota de ${f2(x)}: en ${2 * PARTES.length} pruebas pagó entera ${q.entera}, menos que la cuota ${q.menos}, no pagó ${q.freno}; quedó casi sin nada después de pagar ${q.filo} veces; lo mínimo en su cuenta fue ${q.min.toFixed(4)}`);
  }
  if (!usadas || !filo) { console.log(`      ${T}: no se probó, ${usadas ? 'ninguna familia quedó al filo de la cuota' : 'ninguna familia pagó su obra ese día'}`); process.exitCode = 3; } else {
    J.ve(!rojo.length, `${T}: ${usadas} ${usadas === 1 ? 'familia paga' : 'familias pagan'} una obra el día ${E.day + 1}; con cada una en ${2 * PARTES.length} situaciones (de 0% a 102% de la cuota, con crédito y sin él), ninguna cuenta queda bajo cero (${n} días probados: pagó la cuota entera ${entera} veces, no pagó ${freno} y quedó casi sin nada después de pagar ${filo})${rojo.length ? ' · ' + rojo.slice(0, 4).join(' · ') + (rojo.length > 4 ? ` · y ${rojo.length - 4} más` : '') : ''}`);
    J.ve(peor < 1e-6, `${T}: la plata cierra en todas (peor desvío ${peor.toExponential(1)})`);
    console.log(`      ${T}: ${menos ? `${menos} veces la cuota se dio por pagada con menos plata que la cuota entera; lo menos fue el ${p1(minP)}` : 'la cuota nunca se dio por pagada con menos que la cuota entera'}`);
    { const W = structuredClone(E), k = paga[0], V = structuredClone(E); W.a[k].dep = -5; const mal = Object.keys(W.a).some(id => W.a[id].dep < -1e-9); V.a[k].dep -= 5; J.ve(mal && Math.abs(M.audit(V)) > 1, '(control) si una cuenta quedara bajo cero o la plata no cerrara, la prueba lo vería'); }
  }
}
{ const sp = process.exitCode === 3; J.fin(); if (sp && !process.exitCode) process.exitCode = 3; }

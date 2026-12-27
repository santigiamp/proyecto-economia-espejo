/* Economía Espejo · pruebas del punto de partida: cada problema sale de lo que pasó antes, y la plata cierra igual. Uso: node pruebas/partida.js [semilla] */
'use strict';
const { abre, juez } = require('./carga.js'),
  J = juez('Partida'),
  s = +(process.argv[2] || 7);
const nace = (n, d = 0) => {
  const { M } = abre(s),
    [ep, d1] = M.arranque(new Date(2026, 11, 24, 12));
  M.ponFecha(ep);
  const W = M.create(s, true, 'pais');
  while (W.day < d1 + d) {
    if (W.day < d1) M.previa(W, n, d1);
    M.step(W);
    W.ev = [];
    if (W.day === d1) M.previa(W, n, d1);
  }
  if (!d) M.doceJustos(W);
  return [M, W, M.situacion(W)];
};
const [M, W0, e0] = nace({}),
  nivel = k => ({ [k]: 2 }),
  E = {};
J.ve(
  e0.un <= 3 && Math.abs(e0.sube) < 6 && e0.deuda < 1,
  `semilla ${s}: el pueblo que anda, anda (${e0.un} sin trabajo, precios ${e0.sube.toFixed(1)}%, deuda ${e0.deuda.toFixed(0)})`
);
for (const k in M.CONDS) {
  const [N, W, e] = nace(nivel(k));
  E[k] = e;
  const a = Math.abs(N.audit(W));
  J.ve(a < 1e-6, `semilla ${s}, ${k}: la plata cierra (${a.toExponential(1)})`);
  J.ve(Object.values(e).every(Number.isFinite), `semilla ${s}, ${k}: todos los números existen`);
}
J.ve(E.tra.un > 12, `semilla ${s}: falta trabajo (${E.tra.un} buscan de ${E.tra.act})`);
J.ve(E.pre.sube > 6 && E.pre.sube > e0.sube + 6, `semilla ${s}: suben los precios (${E.pre.sube.toFixed(1)}% en tres meses)`);
J.ve(E.dol.usd < e0.usd * 0.2, `semilla ${s}: casi no hay dólares (${E.dol.usd | 0} contra ${e0.usd | 0})`);
J.ve(E.est.deuda > 5000, `semilla ${s}: el Estado debe (${E.est.deuda | 0})`);
J.ve(E.cas.aho < e0.aho * 0.7, `semilla ${s}: las casas ahorraron poco (${E.cas.aho | 0} contra ${e0.aho | 0})`);
J.ve(
  E.mat.hela < e0.hela * 0.5 && E.mat.auto < e0.auto * 0.5 && E.mat.compu < e0.compu * 0.6,
  `semilla ${s}: faltan cosas (de ${E.mat.casas} casas, ${E.mat.hela} heladeras, ${E.mat.compu} computadoras, ${E.mat.auto} autos)`
);
{
  const [N, W] = nace(M.PARTIDAS.find(p => p[0] === 'junto')[3]);
  J.ve(Math.abs(N.audit(W)) < 1e-6, `semilla ${s}, todo junto: la plata cierra`);
}
{
  const [, , a] = nace(nivel('tra'));
  J.ve(JSON.stringify(a) === JSON.stringify(E.tra), `semilla ${s}: el mismo punto de partida da siempre lo mismo`);
}
{
  const [, , a] = nace(nivel('mat'), 90);
  J.ve(
    a.hela > E.mat.hela + 5,
    `semilla ${s}: a los tres meses las casas ya repusieron parte (${a.hela} heladeras, ${a.compu} computadoras, ${a.auto} autos)`
  );
}
J.fin();

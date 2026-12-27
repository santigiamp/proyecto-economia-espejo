/* Economía Espejo · pruebas de un hecho cualquiera, con un cartel de descuento, un regalo y un rumor: lo ve quien pasa o va, el resto se entera si se lo cuentan, y sin una decisión nadie cambia su día. Uso: node pruebas/hecho.js [semilla] */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  J = juez('Hecho'),
  s = +(process.argv[2] || 7),
  { M } = abre(s),
  W0 = pueblo(M, s),
  paso = (W, n = 1) => {
    for (let i = 0; i < n; i++) {
      M.step(W);
      W.ev = [];
    }
  },
  casas = W => Object.keys(W.ojo.h).sort().join();
const con = () => {
    const W = structuredClone(W0);
    M.ocurre(W, {
      tit: 'Cartel',
      txt: '30% menos en asado y pollo.',
      ve: 'puerta',
      lu: 'super',
      dias: 5,
      reg: [M.revisa(W, { v: 'oferta', g: [12, 13], x: 30 })],
      paso: W.p
        .filter(p => p.job)
        .slice(0, 10)
        .map(p => p.id)
    });
    M.contar(W, [12, 13], 5);
    return W;
  },
  sin = structuredClone(W0);
M.contar(sin, [12, 13], 5);
paso(sin, 8);
{
  const W = con();
  paso(W, 8);
  const v = Object.values(W.he.v);
  J.ve(casas(W) === casas(sin), 'sin decisiones, van las mismas casas los mismos días');
  J.ve(
    v.length > 5 && v.every(z => ['puerta', 'super', 'trabaja'].includes(z.de)),
    `lo ve solo quien pasa, compra o trabaja ahí (${v.length} de ${W.p.length})`
  );
  J.ve(W.ojo.q[0] > sin.ojo.q[0], `quien va aprovecha (asado: ${W.ojo.q[0].toFixed(1)} contra ${sin.ojo.q[0].toFixed(1)})`);
  J.ve(Math.abs(M.audit(W)) < 1e-6, 'la plata cierra');
  J.ve(!M.hechoHoy(W) && !W.nor.length, 'se termina, y el precio vuelve');
}
{
  const W = con();
  paso(W, 2);
  const p = M.recienVen(W).find(p => p.age > 25 && W.a[p.h].us !== W.day && W.p.filter(q => q.h === p.h && q.age > 12).length > 1),
    n0 = Object.keys(W.he.v).length,
    d0 = W.a[p.h].dep,
    al0 = W.a[p.h].al[12];
  M.decidenP(W, [{ id: p.id, dice: 'x', super: 0, lleva: [{ i: 12, x: 2 }], cuenta: ['casa'] }]);
  J.ve(W.a[p.h].us === W.day && W.he.van.some(z => z[1] === p.h && z[3]), 'quien dijo «voy hoy» va hoy');
  J.ve(W.a[p.h].al[12] > al0 + 1 && W.a[p.h].dep < d0, 'lleva de más y lo paga');
  J.ve(Object.keys(W.he.v).length > n0, 'y en su casa se enteran');
  J.ve(Math.abs(M.audit(W)) < 1e-6, 'la plata cierra después de decidir');
}
{
  const W = con();
  paso(W);
  M.weather(W, 'tormenta');
  const n = Object.keys(W.he.v).length;
  paso(W);
  J.ve(Object.keys(W.he.v).length === n, 'con tormenta no pasa nadie por la puerta');
}
{
  const W = structuredClone(W0),
    h = M.hogaresHabitados(W).slice(0, 5),
    s0 = structuredClone(W0);
  M.ocurre(W, {
    tit: 'Regalo',
    txt: 'La iglesia le da 50 mil pesos a cinco casas.',
    ve: 'les',
    a: h,
    reg: [M.revisa(W, { v: 'pago', de: ['gob'], a: h, u: '$', x: 50000, n: 'vez' })]
  });
  paso(W, 2);
  paso(s0, 2);
  J.ve(
    h.every(x => W.a[x].dep > s0.a[x].dep + 1),
    'un pago único les llega a esas casas'
  );
  J.ve(
    Object.keys(W.he.v).every(i => h.includes(W.p.find(p => p.id === +i).h)) && Object.keys(W.he.v).length > 0,
    'y se enteran solo ellas'
  );
  J.ve(Math.abs(M.audit(W)) < 1e-6, 'la plata cierra con el pago');
}
{
  const W = structuredClone(W0);
  M.ocurre(W, { tit: 'Rumor', txt: 'Se dice que va a faltar aceite.', ve: 'todos', reg: [] });
  paso(W, 1);
  J.ve(
    Object.keys(W.he.v).length === W.p.filter(p => p.age >= 13 && !p.away).length && !(W.nor || []).length,
    'un rumor lo sabe todo el pueblo y no cambia nada material'
  );
}
{
  const lleva = (W, i, x) => {
      const p = M.recienVen(W).find(p => p.age > 25 && W.a[p.h].us !== W.day);
      M.decidenP(W, [{ id: p.id, dice: 'x', lleva: [{ i, x }] }]);
      return p.h;
    },
    va = (W, h) => {
      for (let i = 0; i < 12 && W.a[h].ll; i++) paso(W);
      return !W.a[h].ll;
    };
  const R = structuredClone(W0);
  M.ocurre(R, { tit: 'Rumor', txt: 'Se dice que va a faltar aceite.', ve: 'todos', reg: [], dias: 3 });
  paso(R);
  const h = lleva(R, 7, 2);
  J.ve(va(R, h) && Math.abs(M.audit(R)) < 1e-6, 'con un rumor, sin cartel ni ley, se puede llevar de más');
  const C = con();
  paso(C, 2);
  const c = lleva(C, 12, 3),
    D = structuredClone(C);
  delete D.a[c].ll;
  C.he.d1 = D.he.d1 = C.day;
  for (const W of [C, D]) W.nor = [];
  const s0 = C.a[c].al[12];
  let igual = 1;
  for (let i = 0; i < 12; i++) {
    paso(C);
    paso(D);
    if (Math.abs(C.a[c].al[12] - D.a[c].al[12]) > 1e-9) igual = 0;
  }
  J.ve(!C.a[c].ll && igual && s0 >= 0, 'si la oferta terminó antes de ir, no lleva de más por ella');
}
J.fin();

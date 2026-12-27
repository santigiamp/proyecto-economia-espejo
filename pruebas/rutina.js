/* Economía Espejo · pruebas de la rutina: cada casa sale su día, y si hay tormenta lo deja para otro. Uso: node pruebas/rutina.js [semilla] */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  J = juez('Rutina'),
  s = +(process.argv[2] || 7),
  { M } = abre(s),
  W = pueblo(M, s),
  d0 = W.day,
  DIAS = 150;
W.log = true;
const T = { super: /^Compra en el súper/, ropa: /^(Celulares|Ropa)/, oficios: /^(Taller mec|Peluq|Limpieza y)/, remedios: /^Remedios/ },
  casa = e => W.a[e.f] && W.a[e.f].k === 'hogar',
  van = (ev, r) => new Set(ev.filter(e => r.test(e.k) && casa(e)).map(e => e.f));
const C = Object.fromEntries(Object.keys(T).map(k => [k, []])),
  ult = {},
  hueco = [];
let n = 0;
const paso = X => {
    M.step(X);
    const ev = X.ev;
    X.ev = [];
    return ev;
  },
  W1 = structuredClone(W);
W1.log = true;
while (W.day < d0 + DIAS) {
  const ev = paso(W);
  for (const k in T) C[k].push(van(ev, T[k]).size);
  for (const h of van(ev, T.super)) {
    if (ult[h]) hueco.push(W.day - ult[h]);
    ult[h] = W.day;
  }
  n = M.HOGARES_INICIALES.filter(h => W.a[h].np).length;
}
for (const k in T) {
  const m = Math.max(...C[k]);
  J.ve(m < n * 0.4, `semilla ${s}, ${k}: nunca van todos juntos (hasta ${m} de ${n} casas en un día)`);
}
const mes = C.ropa.reduce((a, b) => a + b, 0) / n / (DIAS / 30.4);
J.ve(mes > 0.8 && mes < 1.3, `semilla ${s}: cada casa sale de compras una vez por mes (${mes.toFixed(2)})`);
const med = hueco.reduce((a, b) => a + b, 0) / hueco.length,
  lejos = hueco.filter(x => x > 10).length;
J.ve(
  med > 6 && med < 8 && lejos < hueco.length * 0.03,
  `semilla ${s}: al súper, cada ${med.toFixed(1)} días (${lejos} veces de ${hueco.length} pasaron más de diez)`
);
{
  // el mismo pueblo, con y sin tormenta
  const A = structuredClone(W1),
    B = structuredClone(W1);
  A.log = B.log = true;
  for (let i = 0; i < 25; i++) {
    paso(A);
    paso(B);
  }
  M.weather(B, 'tormenta');
  const a = [],
    b = [];
  for (let i = 0; i < 9; i++) {
    a.push(van(paso(A), T.super).size);
    b.push(van(paso(B), T.super).size);
  }
  J.ve(a[0] > 0 && b[0] === 0, `semilla ${s}: con tormenta nadie va al súper ese día (iban a ir ${a[0]})`);
  J.ve(Math.max(...b) < n * 0.5, `semilla ${s}: después se reparten, no van todos juntos (${b.join(', ')}; sin tormenta, ${a.join(', ')})`);
  J.ve(Math.abs(M.audit(B)) < 1e-6, `semilla ${s}: la plata cierra`);
}
J.fin();

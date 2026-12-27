/* Economía Espejo · El libro de alguien, para seguir la plata de punta a punta: qué cobró, a quién le pagó y si las cuentas cierran.
   Uso: node pruebas/libro.js [quién: super, gob, bn, h1…] [días] [semilla]. Sin nada, el súper a los dos meses con la semilla 7. La misma semilla da siempre lo mismo. */
'use strict';
const { abre, pueblo } = require('./carga.js'),
  id = process.argv[2] || 'super',
  dias = Math.max(1, +process.argv[3] || 60),
  s = +process.argv[4] || 7,
  { M } = abre(s),
  W = pueblo(M, s),
  $ = x => '$ ' + Math.round(x * M.PESO).toLocaleString('es');
if (!W.a[id]) {
  console.log(`No hay nadie que se llame «${id}». Se puede: ${Object.keys(W.a).join(', ')}`);
  process.exit(1);
}
const T = { i: {}, o: {} },
  suma = (o, k, q, x) => {
    const z = o[k] || (o[k] = { x: 0, q: new Set() });
    z.x += x;
    z.q.add(q);
  },
  n0 = M.patrimonioFinanciero(W, id),
  d0 = W.day;
let peor = 0,
  pagos = 0;
W.log = true;
for (let d = 0; d < dias; d++) {
  W.tx = [];
  M.step(W);
  W.ev = [];
  for (const t of W.tx) {
    if (t.d !== W.day) continue;
    pagos++;
    if (t.t === id) suma(T.i, t.k, t.f, t.x);
    if (t.f === id) suma(T.o, t.k, t.t, t.x);
  }
  peor = Math.max(peor, Math.abs(M.audit(W)));
}
const tabla = (t, o) => {
  const l = Object.entries(o).sort((a, b) => b[1].x - a[1].x),
    nom = q => (W.a[q] ? W.a[q].n : q);
  console.log(`\n${t}: ${$(l.reduce((z, x) => z + x[1].x, 0))}`);
  for (const [k, z] of l)
    console.log(`  ${$(z.x).padStart(16)}  ${k} (${z.q.size > 3 ? z.q.size + ' distintos' : [...z.q].map(nom).join(', ')})`);
};
console.log(`${W.a[id].n}, ${dias} días desde el día ${d0}, semilla ${s}`);
tabla('Entró', T.i);
tabla('Salió', T.o);
console.log(`\nLo que tiene menos lo que debe: ${$(n0)} al empezar, ${$(M.patrimonioFinanciero(W, id))} al terminar`);
console.log(
  `En todo el pueblo hubo ${pagos.toLocaleString('es')} pagos. El mayor desvío entre lo que tiene cada uno y sus movimientos fue de ${(peor * M.PESO).toExponential(1)} pesos`
);

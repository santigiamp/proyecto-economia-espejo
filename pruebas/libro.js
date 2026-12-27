/* Economía Espejo · El libro de alguien, para seguir la plata de punta a punta: qué cobró, a quién le pagó y si las cuentas cierran.
   Uso: node pruebas/libro.js [quién: super, gob, bn, h1…] [días] [semilla]. Sin nada, el súper a los dos meses con la semilla 7. La misma semilla da siempre lo mismo. */
'use strict';
const { abre, pueblo } = require('./carga.js'),
  id = process.argv[2] || 'super',
  dias = Math.max(1, +process.argv[3] || 60),
  semilla = +process.argv[4] || 7,
  { M: Motor } = abre(semilla),
  W = pueblo(Motor, semilla),
  $ = x => '$ ' + Math.round(x * Motor.PESO).toLocaleString('es');
if (!W.a[id]) {
  console.log(`No hay nadie que se llame «${id}». Se puede: ${Object.keys(W.a).join(', ')}`);
  process.exit(1);
}
const movimientos = { i: {}, o: {} },
  suma = (grupo, concepto, quien, x) => {
    const z = grupo[concepto] || (grupo[concepto] = { x: 0, q: new Set() });
    z.x += x;
    z.q.add(quien);
  },
  patrimonioInicial = Motor.patrimonioFinanciero(W, id),
  primerDia = W.day;
let peor = 0,
  pagos = 0;
W.log = true;
for (let dia = 0; dia < dias; dia++) {
  W.tx = [];
  Motor.pasaUnDia(W);
  W.ev = [];
  for (const pago of W.tx) {
    if (pago.d !== W.day) continue;
    pagos++;
    if (pago.t === id) suma(movimientos.i, pago.k, pago.f, pago.x);
    if (pago.f === id) suma(movimientos.o, pago.k, pago.t, pago.x);
  }
  peor = Math.max(peor, Math.abs(Motor.revisaLasCuentas(W)));
}
const tabla = (titulo, grupo) => {
  const filas = Object.entries(grupo).sort((a, b) => b[1].x - a[1].x),
    nom = quien => (W.a[quien] ? W.a[quien].n : quien);
  console.log(`\n${titulo}: ${$(filas.reduce((z, x) => z + x[1].x, 0))}`);
  for (const [concepto, z] of filas)
    console.log(`  ${$(z.x).padStart(16)}  ${concepto} (${z.q.size > 3 ? z.q.size + ' distintos' : [...z.q].map(nom).join(', ')})`);
};
console.log(`${W.a[id].n}, ${dias} días desde el día ${primerDia}, semilla ${semilla}`);
tabla('Entró', movimientos.i);
tabla('Salió', movimientos.o);
console.log(`\nLo que tiene menos lo que debe: ${$(patrimonioInicial)} al empezar, ${$(Motor.patrimonioFinanciero(W, id))} al terminar`);
console.log(
  `En todo el pueblo hubo ${pagos.toLocaleString('es')} pagos. El mayor desvío entre lo que tiene cada uno y sus movimientos fue de ${(peor * Motor.PESO).toExponential(1)} pesos`
);

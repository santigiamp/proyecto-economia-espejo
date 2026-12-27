/* Economía Espejo · pruebas de la rutina: cada casa sale su día, y si hay tormenta lo deja para otro. Uso: node pruebas/rutina.js [semilla] */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  prueba = juez('Rutina'),
  semilla = +(process.argv[2] || 7),
  { M: motor } = abre(semilla),
  W = pueblo(motor, semilla),
  primerDia = W.day,
  DIAS = 150;
W.log = true;
const compras = {
    super: /^Compra en el súper/,
    ropa: /^(Celulares|Ropa)/,
    oficios: /^(Taller mec|Peluq|Limpieza y)/,
    remedios: /^Remedios/
  },
  casa = evento => W.a[evento.f] && W.a[evento.f].k === 'hogar',
  van = (pagos, patron) => new Set(pagos.filter(e => patron.test(e.k) && casa(e)).map(e => e.f));
const idasPorDia = Object.fromEntries(Object.keys(compras).map(k => [k, []])),
  ult = {},
  hueco = [];
let casas = 0;
const paso = pueblo => {
    motor.pasaUnDia(pueblo);
    const pagos = pueblo.ev;
    pueblo.ev = [];
    return pagos;
  },
  alEmpezar = structuredClone(W);
alEmpezar.log = true;
while (W.day < primerDia + DIAS) {
  const pagos = paso(W);
  for (const compra in compras) idasPorDia[compra].push(van(pagos, compras[compra]).size);
  for (const hogar of van(pagos, compras.super)) {
    if (ult[hogar]) hueco.push(W.day - ult[hogar]);
    ult[hogar] = W.day;
  }
  casas = motor.HOGARES_INICIALES.filter(h => W.a[h].np).length;
}
for (const compra in compras) {
  const maximo = Math.max(...idasPorDia[compra]);
  prueba.ve(maximo < casas * 0.4, `semilla ${semilla}, ${compra}: nunca van todos juntos (hasta ${maximo} de ${casas} casas en un día)`);
}
const mes = idasPorDia.ropa.reduce((a, b) => a + b, 0) / casas / (DIAS / 30.4);
prueba.ve(mes > 0.8 && mes < 1.3, `semilla ${semilla}: cada casa sale de compras una vez por mes (${mes.toFixed(2)})`);
const med = hueco.reduce((a, b) => a + b, 0) / hueco.length,
  lejos = hueco.filter(x => x > 10).length;
prueba.ve(
  med > 6 && med < 8 && lejos < hueco.length * 0.03,
  `semilla ${semilla}: al súper, cada ${med.toFixed(1)} días (${lejos} veces de ${hueco.length} pasaron más de diez)`
);
{
  // el mismo pueblo, con y sin tormenta
  const A = structuredClone(alEmpezar),
    B = structuredClone(alEmpezar);
  A.log = B.log = true;
  for (let i = 0; i < 25; i++) {
    paso(A);
    paso(B);
  }
  motor.cambiaElClima(B, 'tormenta');
  const sinTormenta = [],
    conTormenta = [];
  for (let i = 0; i < 9; i++) {
    sinTormenta.push(van(paso(A), compras.super).size);
    conTormenta.push(van(paso(B), compras.super).size);
  }
  prueba.ve(
    sinTormenta[0] > 0 && conTormenta[0] === 0,
    `semilla ${semilla}: con tormenta nadie va al súper ese día (iban a ir ${sinTormenta[0]})`
  );
  prueba.ve(
    Math.max(...conTormenta) < casas * 0.5,
    `semilla ${semilla}: después se reparten, no van todos juntos (${conTormenta.join(', ')}; sin tormenta, ${sinTormenta.join(', ')})`
  );
  prueba.ve(Math.abs(motor.revisaLasCuentas(B)) < 1e-6, `semilla ${semilla}: la plata cierra`);
}
prueba.fin();

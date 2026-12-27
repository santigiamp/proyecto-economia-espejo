/* Economía Espejo · Veinte situaciones que nadie previó. Cada una está armada a mano con las piezas que hay hoy: el motor comprueba que las acepte, corre unos días con eso y sin eso, y mira que algo cambie y que la plata cierre. Lo que no se puede armar dice qué pieza general falta.
   Las eligió y las armó una persona con ayuda de una IA: dice qué puede el motor, no si la IA del juego lo va a encontrar sola. Uso: node pruebas/situaciones.js [semilla] */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  J = juez('Situaciones'),
  s = +(process.argv[2] || 7),
  { M } = abre(s),
  W0 = pueblo(M, s),
  TODA = [0, 1, 2, 3, 4, 5, 6];
const FALTA = {
  // las piezas generales que faltan
  cosas: 'Cosas con dueño y lugar, que se dan, se pierden o se rompen',
  negocio: 'Vender algo nuevo: un puesto, un oficio o un producto que no existía',
  juntarse: 'Ponerse de acuerdo entre varios y hacer algo juntos',
  tiempo: 'Usar el tiempo de otra manera: ir a un lugar, faltar, trabajar unos días',
  promesa: 'Prometer y deber entre dos personas, sin un banco',
  uso: 'Permitir o prohibir el uso de una cosa'
};
// [qué pasa, quién se entera, días, piezas de hoy, qué falta]. Sin piezas ni faltantes: es solo algo que se sabe, y alcanza
const S = [
  ['Durante tres días no salen los colectivos.', 'todos', 3, [{ v: 'cierra', a: ['trans'], d: TODA }], []],
  ['Corre el rumor de que el Banco Sur no va a poder devolver los depósitos.', 'todos', 7, [], []],
  [
    'Una casa cobra una herencia de un pariente de afuera: 20 millones de pesos.',
    'les',
    5,
    [{ v: 'pago', de: ['ext'], a: ['h1'], u: '$', x: 20e6, n: 'vez' }],
    []
  ],
  [
    'Por dos meses, la clínica les devuelve a las casas con jubilados la mitad de la prepaga.',
    'todos',
    60,
    [{ v: 'pago', de: ['clin'], a: ['hogares'], u: '%', x: 50, m: 'paga:Prepaga', s: 'cobra', si: [{ m: 'mayores', o: '>', x: 0 }] }],
    []
  ],
  ['Un derrumbe corta la ruta y por diez días no entra mercadería de afuera.', 'todos', 10, [{ v: 'palanca', id: 'aut', x: 0 }], []],
  [
    'Se rompe la heladera del súper: se pierde toda la carne y por cuatro días no se vende.',
    'todos',
    4,
    [
      { v: 'pierde', a: ['super'], g: [12, 13], x: 100 },
      { v: 'prod', g: [12, 13], c: 'prohibe' }
    ],
    []
  ],
  [
    'Quienes trabajan en la metalúrgica se ponen de acuerdo y no van por dos días.',
    'todos',
    2,
    [{ v: 'cierra', a: ['fab'], d: TODA }],
    ['juntarse', 'tiempo']
  ],
  [
    'Se filma una película por dos semanas y les pagan 300 mil pesos a las casas de la villa.',
    'todos',
    14,
    [{ v: 'pago', de: ['ext'], a: ['villa'], u: '$', x: 300000, n: 'vez' }],
    ['tiempo']
  ],
  ['Un chico se pierde una tarde y piden ayuda para buscarlo.', 'todos', 1, [], ['tiempo', 'juntarse']],
  ['En la puerta de la iglesia piden ropa usada para las casas de la villa.', 'igl', 10, [], ['cosas']],
  ['Alguien encuentra en la plaza una billetera con 200 mil pesos.', 'les', 3, [], ['cosas']],
  ['El súper regala al cerrar el pan que no se vendió.', 'super', 10, [], ['cosas']],
  ['Los sábados hay una feria de verduras en la plaza.', 'plaza', 30, [], ['negocio', 'tiempo']],
  ['Dos amigos quieren abrir una carpintería.', 'les', 30, [], ['negocio', 'juntarse']],
  ['Se pone de moda tejer, y alguien empieza a vender bufandas.', 'todos', 60, [], ['negocio']],
  ['Un vecino da clases de guitarra en su casa a cambio de verduras.', 'les', 30, [], ['negocio', 'cosas']],
  ['El bar deja pagar a fin de mes a quien conoce.', 'bar', 30, [], ['promesa']],
  ['A una casa se le vuela el techo y los vecinos se juntan a arreglarlo.', 'todos', 5, [], ['juntarse', 'cosas', 'tiempo']],
  ['La represa se descompone y por diez días hay luz solo cuatro horas.', 'todos', 10, [{ v: 'capacidad', a: ['luz'], x: 17 }], []],
  ['Los domingos no se puede andar en auto por el centro.', 'todos', 30, [], ['uso']]
];
const foto = W =>
    JSON.stringify([
      M.hogaresHabitados(W).map(h => Math.round(W.a[h].dep)),
      Object.keys(W.a)
        .filter(k => !/^h\d/.test(k))
        .map(k => Math.round(W.a[k].dep || 0))
    ]),
  corre = (W, n) => {
    for (let i = 0; i < n; i++) {
      M.step(W);
      W.ev = [];
    }
    return W;
  },
  C = { entera: 0, parte: 0, no: 0 },
  F = {};
const sin = {}; // el mismo pueblo sin nada, una vez por cada duración
for (const [txt, ve, dias, ef, falta] of S) {
  const W = structuredClone(W0),
    reg = ef.map(e => M.revisa(W, e)),
    mal = reg.filter(r => typeof r === 'string'),
    puerta = !['todos', 'les'].includes(ve),
    n = ef.length ? 32 : Math.min(dias + 2, 32),
    /* un mes entero: hay cosas que se cobran una sola vez por mes */ k = falta.length ? (ef.length ? 'parte' : 'no') : 'entera';
  C[k]++;
  for (const f of falta) F[f] = (F[f] || 0) + 1;
  const ok =
    !mal.length &&
    M.ocurre(W, {
      tit: txt.slice(0, 60),
      txt,
      ve: puerta ? 'puerta' : ve,
      lu: puerta ? ve : '',
      a: ve === 'les' ? ['h1'] : [],
      dias,
      reg,
      paso: W.p
        .filter(p => p.job)
        .slice(0, 20)
        .map(p => p.id)
    });
  corre(W, n);
  if (ef.length && !sin[n]) sin[n] = foto(corre(structuredClone(W0), n));
  const sabe = Object.keys(W.he ? W.he.v : {}).length,
    cambia = !ef.length || foto(W) !== sin[n],
    cierra = Math.abs(M.audit(W)) < 1e-6;
  J.ve(
    ok && sabe > 0 && cambia && cierra,
    `${{ entera: 'se arma  ', parte: 'en parte ', no: 'solo se cuenta' }[k]} · ${txt}${falta.length ? ` Falta: ${falta.join(', ')}.` : ''}${mal.length ? ` (${mal.join('; ')})` : ''}${ok ? '' : ' (no ocurre)'}${sabe ? '' : ' (no se entera nadie)'}${cambia ? '' : ' (no cambia nada)'}${cierra ? '' : ' (la plata no cierra)'}`
  );
}
J.ve(
  S.length === 20 && S.every(x => x[4].every(f => FALTA[f])),
  `son veinte: ${C.entera} se arman enteras, ${C.parte} en parte y ${C.no} solo se pueden contar`
);
{
  // cerrar unos días saca lo de esos días, caiga cuando caiga
  const pierde = tarde => {
      const A = corre(structuredClone(W0), tarde),
        B = structuredClone(A);
      M.ocurre(A, { tit: 'x', txt: 'x', ve: 'todos', a: [], dias: 3, reg: [M.revisa(A, { v: 'cierra', a: ['trans'], d: TODA })] });
      const cobros = W => {
          const t = [];
          let u = v(W);
          for (let i = 0; i < 32; i++) {
            corre(W, 1);
            const x = v(W);
            if (x > u + 1) t.push(x - u);
            u = x;
          }
          return t;
        },
        v = W => W.flu.trans.in['Boletos de colectivo'] || 0;
      const a = cobros(A),
        b = cobros(B);
      return b.reduce((s, y, i) => s + 1 - (a[i] || 0) / y, 0);
    },
    x = [0, 5, 10, 15].map(pierde);
  J.ve(
    x.every(v => v > 0.06 && v < 0.15),
    `cerrar tres días saca cerca de un décimo de los boletos del mes, caiga cuando caiga (${x.map(v => (v * 100).toFixed(1) + '%').join(', ')})`
  );
  J.ve(
    typeof M.revisa(W0, { v: 'pago', de: ['gob'], a: ['hogares'], u: '%', x: 10, m: 'paga:arcoíris', s: 'cobra' }) === 'string',
    'un pago que nadie hace no se acepta en silencio'
  );
}
console.log('\nQué piezas faltan, y en cuántas:');
for (const [f, n] of Object.entries(F).sort((a, b) => b[1] - a[1])) console.log(`  ${n}  ${FALTA[f]}`);
J.fin();

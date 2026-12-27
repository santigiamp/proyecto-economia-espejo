/* Economía Espejo · pruebas de un hecho cualquiera, con un cartel de descuento, un regalo y un rumor: lo ve quien pasa o va, el resto se entera si se lo cuentan, y sin una decisión nadie cambia su día. Uso: node pruebas/hecho.js [semilla] */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  informe = juez('Hecho'),
  semilla = +(process.argv[2] || 7),
  { M: Motor } = abre(semilla),
  inicial = pueblo(Motor, semilla),
  paso = (W, veces = 1) => {
    for (let i = 0; i < veces; i++) {
      Motor.pasaUnDia(W);
      W.ev = [];
    }
  },
  casas = W => Object.keys(W.ojo.h).sort().join();
const con = () => {
    const W = structuredClone(inicial);
    Motor.ocurre(W, {
      tit: 'Cartel',
      txt: '30% menos en asado y pollo.',
      ve: 'puerta',
      lu: 'super',
      dias: 5,
      reg: [Motor.revisa(W, { v: 'oferta', g: [12, 13], x: 30 })],
      paso: W.p
        .filter(p => p.job)
        .slice(0, 10)
        .map(p => p.id)
    });
    Motor.contar(W, [12, 13], 5);
    return W;
  },
  sin = structuredClone(inicial);
Motor.contar(sin, [12, 13], 5);
paso(sin, 8);
{
  const W = con();
  paso(W, 8);
  const vieron = Object.values(W.he.v);
  informe.ve(casas(W) === casas(sin), 'sin decisiones, van las mismas casas los mismos días');
  informe.ve(
    vieron.length > 5 && vieron.every(z => ['puerta', 'super', 'trabaja'].includes(z.de)),
    `lo ve solo quien pasa, compra o trabaja ahí (${vieron.length} de ${W.p.length})`
  );
  informe.ve(W.ojo.q[0] > sin.ojo.q[0], `quien va aprovecha (asado: ${W.ojo.q[0].toFixed(1)} contra ${sin.ojo.q[0].toFixed(1)})`);
  informe.ve(Math.abs(Motor.revisaLasCuentas(W)) < 1e-6, 'la plata cierra');
  informe.ve(!Motor.hechoHoy(W) && !W.nor.length, 'se termina, y el precio vuelve');
}
{
  const W = con();
  paso(W, 2);
  const quien = Motor.recienVen(W).find(
      persona => persona.age > 25 && W.a[persona.h].us !== W.day && W.p.filter(q => q.h === persona.h && q.age > 12).length > 1
    ),
    sabianAntes = Object.keys(W.he.v).length,
    plataAntes = W.a[quien.h].dep,
    al0 = W.a[quien.h].al[12];
  Motor.decidenP(W, [{ id: quien.id, dice: 'x', super: 0, lleva: [{ i: 12, x: 2 }], cuenta: ['casa'] }]);
  informe.ve(W.a[quien.h].us === W.day && W.he.van.some(z => z[1] === quien.h && z[3]), 'quien dijo «voy hoy» va hoy');
  informe.ve(W.a[quien.h].al[12] > al0 + 1 && W.a[quien.h].dep < plataAntes, 'lleva de más y lo paga');
  informe.ve(Object.keys(W.he.v).length > sabianAntes, 'y en su casa se enteran');
  informe.ve(Math.abs(Motor.revisaLasCuentas(W)) < 1e-6, 'la plata cierra después de decidir');
}
{
  const W = con();
  paso(W);
  Motor.cambiaElClima(W, 'tormenta');
  const sabian = Object.keys(W.he.v).length;
  paso(W);
  informe.ve(Object.keys(W.he.v).length === sabian, 'con tormenta no pasa nadie por la puerta');
}
{
  const W = structuredClone(inicial),
    elegidas = Motor.hogaresHabitados(W).slice(0, 5),
    sinRegalo = structuredClone(inicial);
  Motor.ocurre(W, {
    tit: 'Regalo',
    txt: 'La iglesia le da 50 mil pesos a cinco casas.',
    ve: 'les',
    a: elegidas,
    reg: [Motor.revisa(W, { v: 'pago', de: ['gob'], a: elegidas, u: '$', x: 50000, n: 'vez' })]
  });
  paso(W, 2);
  paso(sinRegalo, 2);
  informe.ve(
    elegidas.every(x => W.a[x].dep > sinRegalo.a[x].dep + 1),
    'un pago único les llega a esas casas'
  );
  informe.ve(
    Object.keys(W.he.v).every(i => elegidas.includes(W.p.find(p => p.id === +i).h)) && Object.keys(W.he.v).length > 0,
    'y se enteran solo ellas'
  );
  informe.ve(Math.abs(Motor.revisaLasCuentas(W)) < 1e-6, 'la plata cierra con el pago');
}
{
  const W = structuredClone(inicial);
  Motor.ocurre(W, { tit: 'Rumor', txt: 'Se dice que va a faltar aceite.', ve: 'todos', reg: [] });
  paso(W, 1);
  informe.ve(
    Object.keys(W.he.v).length === W.p.filter(p => p.age >= 13 && !p.away).length && !(W.nor || []).length,
    'un rumor lo sabe todo el pueblo y no cambia nada material'
  );
}
{
  const lleva = (W, i, x) => {
      const persona = Motor.recienVen(W).find(p => p.age > 25 && W.a[p.h].us !== W.day);
      Motor.decidenP(W, [{ id: persona.id, dice: 'x', lleva: [{ i, x }] }]);
      return persona.h;
    },
    fueAComprar = (W, casa) => {
      for (let i = 0; i < 12 && W.a[casa].ll; i++) paso(W);
      return !W.a[casa].ll;
    };
  const conRumor = structuredClone(inicial);
  Motor.ocurre(conRumor, { tit: 'Rumor', txt: 'Se dice que va a faltar aceite.', ve: 'todos', reg: [], dias: 3 });
  paso(conRumor);
  const casa = lleva(conRumor, 7, 2);
  informe.ve(
    fueAComprar(conRumor, casa) && Math.abs(Motor.revisaLasCuentas(conRumor)) < 1e-6,
    'con un rumor, sin cartel ni ley, se puede llevar de más'
  );
  const conCartel = con();
  paso(conCartel, 2);
  const casaDelCartel = lleva(conCartel, 12, 3),
    sinEncargo = structuredClone(conCartel);
  delete sinEncargo.a[casaDelCartel].ll;
  conCartel.he.d1 = sinEncargo.he.d1 = conCartel.day;
  for (const W of [conCartel, sinEncargo]) W.nor = [];
  const teniaAntes = conCartel.a[casaDelCartel].al[12];
  let igual = 1;
  for (let i = 0; i < 12; i++) {
    paso(conCartel);
    paso(sinEncargo);
    if (Math.abs(conCartel.a[casaDelCartel].al[12] - sinEncargo.a[casaDelCartel].al[12]) > 1e-9) igual = 0;
  }
  informe.ve(!conCartel.a[casaDelCartel].ll && igual && teniaAntes >= 0, 'si la oferta terminó antes de ir, no lleva de más por ella');
}
informe.fin();

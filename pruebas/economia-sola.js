/* Economía Espejo · La economía sola: corre el motor sin la vida ni el clima. Nadie nace, se enferma ni festeja, y la plata tiene que cerrar igual.
   Uso: node pruebas/economia-sola.js [semilla] [gente] */
'use strict';
const vm = require('vm');
const { abreLasPartes, pueblo, juez } = require('./carga.js'),
  semilla = +(process.argv[2] || 7),
  cuantaGente = +(process.argv[3] || 157),
  prueba = juez(`Economía sola, semilla ${semilla}`);

const ANO = 365,
  UN_CENTAVO = 0.01,
  SOBRA = 1e-3, // lo que se acepta por redondeo en todas las cuentas juntas
  PUEDEN_DEBER = new Set(['gob', 'bc', 'ext']); // el Estado, el Central y el exterior llevan su cuenta de otra manera
const opciones = cuantaGente > 157 ? { gente: cuantaGente } : undefined;

function corre({ M: motor }, W, dias) {
  // cada día mira que la plata cierre y que nadie gaste lo que no tiene. Quien necesita más, pide un préstamo
  const visto = { desvio: 0, enRojo: new Set() };
  for (let dia = 0; dia < dias; dia++) {
    motor.pasaUnDia(W);
    W.ev = [];
    visto.desvio = Math.max(visto.desvio, Math.abs(motor.revisaLasCuentas(W)));
    for (const id in W.a) if (!PUEDEN_DEBER.has(id) && !motor.BANKS.includes(id) && W.a[id].dep < -UN_CENTAVO) visto.enRojo.add(id);
  }
  return visto;
}

// ───── un año sin nada enchufado ─────
const sola = abreLasPartes(['motor'], semilla),
  W = pueblo(sola.M, semilla, opciones),
  alEmpezar = W.p.map(p => p.id).join(),
  visto = corre(sola, W, ANO),
  ultimo = W.hist.at(-1);
prueba.ve(visto.desvio < SOBRA, `la plata cierra todos los días de un año (lo peor, ${visto.desvio.toExponential(1)})`);
prueba.ve(!visto.enRojo.size, `nadie queda en rojo sin un préstamo${visto.enRojo.size ? ': ' + [...visto.enRojo].join(', ') : ''}`);
prueba.ve(W.p.map(p => p.id).join() === alEmpezar, `la población queda quieta: ${W.p.length} personas`);
prueba.ve(ultimo.gdp > 0 && W.p.some(p => p.job) && W.cons >= 0, 'se produce, se trabaja y se compra');
prueba.ve(Number.isFinite(W.cpi) && W.cpi > 50 && W.cpi < 200, `los precios no se disparan ni se derrumban (índice ${W.cpi.toFixed(1)})`);

// ───── el azar de cada parte es suyo ─────
const MES = 30,
  conDados = abreLasPartes(['motor'], semilla),
  sinDados = abreLasPartes(['motor'], semilla);
vm.runInContext("enchufa({ empiezaElDia: W => { for (let i = 0; i < 500; i++) tiraDado(W, 'otra parte' + i); } })", conDados.c);
const [uno, otro] = [conDados, sinDados].map(partes => {
  const suyo = pueblo(partes.M, semilla);
  corre(partes, suyo, MES);
  return JSON.stringify(suyo);
});
prueba.ve(uno === otro, 'si una parte tira más dados, a las demás les tocan los mismos números');

// ───── de a una ─────
for (const parte of ['vida', 'clima']) {
  const partes = abreLasPartes(['motor', parte], semilla),
    conUna = corre(partes, pueblo(partes.M, semilla, opciones), MES * 4);
  prueba.ve(conUna.desvio < SOBRA && !conUna.enRojo.size, `con el motor y solo ${parte === 'vida' ? 'la vida' : 'el clima'}, también cierra`);
}
prueba.fin();

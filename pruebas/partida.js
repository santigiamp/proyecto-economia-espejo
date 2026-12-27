/* Economía Espejo · pruebas del punto de partida: cada problema sale de lo que pasó antes, y la plata cierra igual. Uso: node pruebas/partida.js [semilla] */
'use strict';
const { abre, juez } = require('./carga.js'),
  prueba = juez('Partida'),
  semilla = +(process.argv[2] || 7);
const nace = (niveles, dias = 0) => {
  const { M: motor } = abre(semilla),
    [epoca, primerDia] = motor.arranque(new Date(2026, 11, 24, 12));
  motor.ponFecha(epoca);
  const W = motor.creaPueblo(semilla, true, 'pais');
  while (W.day < primerDia + dias) {
    if (W.day < primerDia) motor.previa(W, niveles, primerDia);
    motor.pasaUnDia(W);
    W.ev = [];
    if (W.day === primerDia) motor.previa(W, niveles, primerDia);
  }
  if (!dias) motor.doceJustos(W);
  return [motor, W, motor.situacion(W)];
};
const [motor, puebloBase, base] = nace({}),
  nivel = caso => ({ [caso]: 2 }),
  porCaso = {};
prueba.ve(
  base.un <= 3 && Math.abs(base.sube) < 6 && base.deuda < 1,
  `semilla ${semilla}: el pueblo que anda, anda (${base.un} sin trabajo, precios ${base.sube.toFixed(1)}%, deuda ${base.deuda.toFixed(0)})`
);
for (const caso in motor.CONDS) {
  const [motorCaso, W, situacion] = nace(nivel(caso));
  porCaso[caso] = situacion;
  const desvio = Math.abs(motorCaso.revisaLasCuentas(W));
  prueba.ve(desvio < 1e-6, `semilla ${semilla}, ${caso}: la plata cierra (${desvio.toExponential(1)})`);
  prueba.ve(Object.values(situacion).every(Number.isFinite), `semilla ${semilla}, ${caso}: todos los números existen`);
}
prueba.ve(porCaso.tra.un > 12, `semilla ${semilla}: falta trabajo (${porCaso.tra.un} buscan de ${porCaso.tra.act})`);
prueba.ve(
  porCaso.pre.sube > 6 && porCaso.pre.sube > base.sube + 6,
  `semilla ${semilla}: suben los precios (${porCaso.pre.sube.toFixed(1)}% en tres meses)`
);
prueba.ve(porCaso.dol.usd < base.usd * 0.2, `semilla ${semilla}: casi no hay dólares (${porCaso.dol.usd | 0} contra ${base.usd | 0})`);
prueba.ve(porCaso.est.deuda > 5000, `semilla ${semilla}: el Estado debe (${porCaso.est.deuda | 0})`);
prueba.ve(porCaso.cas.aho < base.aho * 0.7, `semilla ${semilla}: las casas ahorraron poco (${porCaso.cas.aho | 0} contra ${base.aho | 0})`);
prueba.ve(
  porCaso.mat.hela < base.hela * 0.5 && porCaso.mat.auto < base.auto * 0.5 && porCaso.mat.compu < base.compu * 0.6,
  `semilla ${semilla}: faltan cosas (de ${porCaso.mat.casas} casas, ${porCaso.mat.hela} heladeras, ${porCaso.mat.compu} computadoras, ${porCaso.mat.auto} autos)`
);
{
  const [motorJunto, W] = nace(motor.PARTIDAS.find(p => p[0] === 'junto')[3]);
  prueba.ve(Math.abs(motorJunto.revisaLasCuentas(W)) < 1e-6, `semilla ${semilla}, todo junto: la plata cierra`);
}
{
  const [, , repetida] = nace(nivel('tra'));
  prueba.ve(JSON.stringify(repetida) === JSON.stringify(porCaso.tra), `semilla ${semilla}: el mismo punto de partida da siempre lo mismo`);
}
{
  const [, , despues] = nace(nivel('mat'), 90);
  prueba.ve(
    despues.hela > porCaso.mat.hela + 5,
    `semilla ${semilla}: a los tres meses las casas ya repusieron parte (${despues.hela} heladeras, ${despues.compu} computadoras, ${despues.auto} autos)`
  );
}
prueba.fin();

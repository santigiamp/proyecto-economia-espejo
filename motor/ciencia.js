/* Economía Espejo · El instituto y sus avances. */
'use strict';

// ───────── ciencia: un instituto público que a veces descubre algo ─────────
// Lo que se investiga se acumula todos los meses según cuánta gente trabaja y con qué equipos. Cuándo llega un avance no se sabe de antemano. Después tarda en llegar a todos.
const avanceTecnico = (W, avance) => ((W.sci.av[avance] || 0) * W.r.s_ava) / 100,
  rendimientoTecnico = (W, empresa) => {
    let x = 1;
    for (const avance in W.sci.av) x += (AVA[avance][2][empresa] || 0) * avanceTecnico(W, avance);
    return x * cambiaTec(W, empresa, 'rinde');
  };
function descubreAlgo(W, avance) {
  const ciencia = W.sci;
  if (!AVA[avance] || ciencia.av[avance] !== undefined) return false;
  ciencia.av[avance] = 0.02;
  ciencia.l.push({ k: avance, d: W.day });
  ciencia.k = 0;
  ciencia.meta = 26 * (0.6 + 0.8 * tiraDado(W, 'meta' + ciencia.l.length));
  if (ciencia.foco === avance) ciencia.foco = '';
  anotaNovedad(W, 'gob', `Avance del instituto: ${AVA[avance][0].toLowerCase()}. De a poco lo van a ir usando todos.`, 'bien');
  return true;
}
function trabajaLaCiencia(W) {
  const ciencia = W.sci,
    equipo = W.p.filter(p => place(p) === PAPEL.instituto && !p.sick && !p.leave && !p.vac),
    saber = sumaDe(equipo.map(p => p.k)),
    pendientes = Object.keys(AVA).filter(k => ciencia.av[k] === undefined),
    presupuesto = W.r.cie * W.gIdx + Math.min(ciencia.fund, 900 * W.gIdx);
  let gastado = 0;
  for (const avance in ciencia.av)
    ciencia.av[avance] = Math.min(1, ciencia.av[avance] + ((0.03 + 0.16 * ciencia.av[avance]) * W.r.s_dif) / 100);
  if (saber > 0 && pendientes.length && presupuesto > 1) {
    const paraEquipos = presupuesto * 0.4;
    consiguePlataElEstado(W, presupuesto);
    const pagadoAca = pagaElEstado(W, PAPEL.electro, paraEquipos, 'Equipos de investigación');
    if (hay(W, PAPEL.electro)) W.a[PAPEL.electro].iva += (pagadoAca * W.r.iva) / (100 + W.r.iva);
    compraEquiposAfuera(W, pagadoAca);
    const pagadoAfuera = pagaElEstado(W, 'ext', dolaresParaImportar(W, presupuesto - paraEquipos), 'Equipos de laboratorio');
    W.imp += pagadoAfuera;
    gastado = pagadoAca + pagadoAfuera;
    ciencia.fund = Math.max(0, ciencia.fund - Math.max(0, gastado - W.r.cie * W.gIdx));
  }
  ciencia.g = gastado;
  if (!pendientes.length) return;
  ciencia.k += saber * (0.35 + 0.65 * Math.sqrt(Math.min(4, gastado / (400 * W.gIdx))));
  if (ciencia.k >= ciencia.meta) descubreAlgo(W, ciencia.foco || pendientes[Math.floor(tiraDado(W, 'hallazgo') * pendientes.length)]);
}
function financiaCiencia(W, empresa, x, avance) {
  const y = pagaA(W, empresa, 'gob', Math.min(x, Math.max(0, W.a[empresa].dep * 0.8)), 'Aporte a la investigación', W.a[empresa].n);
  if (y < 1) return false;
  W.sci.fund += y;
  if (avance && W.sci.av[avance] === undefined) W.sci.foco = avance;
  anotaNovedad(W, empresa, `${W.a[empresa].n} puso $${plataAbreviada(Math.round(y))} para investigar.`, 'bien');
  return true;
}

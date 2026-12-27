/* Economía Espejo · Un lugar de cualquier tamaño: que cada persona sea única, que haya casa, trabajo y cuentas para todos, que la plata cierre y que la economía aguante. Uso: node pruebas/poblacion.js [personas] [semilla] */
'use strict';
const { abre, juez } = require('./carga.js'),
  prueba = juez('Población'),
  personas = +(process.argv[2] || 500),
  semilla = +(process.argv[3] || 7),
  { M: motor } = abre(semilla),
  [epoca] = motor.arranque(new Date(2026, 11, 24, 12));
motor.ponFecha(epoca);
const nace = ficha => motor.creaPueblo(semilla, true, 'pais', ficha),
  porc = (W, rubro) => {
    const empleados = W.p.filter(p => p.job);
    return (empleados.filter(p => motor.RUBROS[rubro].includes(p.job)).length / empleados.length) * 100;
  },
  pobre = W => {
    const ahorros = motor
        .hogaresHabitados(W)
        .filter(h => !motor.HOGARES_INICIALES.includes(h))
        .map(h => W.a[h].dep)
        .sort((a, b) => b - a),
      total = motor.sumaDe(ahorros);
    return (motor.sumaDe(ahorros.slice(0, Math.ceil(ahorros.length / 10))) / total) * 100;
  };
const base = nace(),
  originales = JSON.stringify(base.p.map(p => [p.n, p.ap, p.job])),
  W = nace({ gente: personas });
prueba.ve(base.p.length === 157 || base.p.length === 158, `sin decir nada nace el pueblo de siempre (${base.p.length} personas)`);
prueba.ve(
  W.p.length === personas && JSON.stringify(W.p.slice(0, base.p.length).map(p => [p.n, p.ap, p.job])) === originales,
  `con ${personas}, los del comienzo siguen siendo los mismos`
);
prueba.ve(
  new Set(W.p.map(p => p.n + ' ' + p.ap)).size === personas && new Set(W.p.map(p => JSON.stringify(p.fi))).size === personas,
  'nadie se repite: ni el nombre ni la forma de ser'
);
prueba.ve(
  W.p.every(p => W.a[p.h] && p.fi && (!p.job || (W.a[p.job] && !W.a[p.job].shut))) &&
    W.p.every(hijo => !hijo.pa || hijo.pa.every(i => W.p.some(q => q.id === i && q.h === hijo.h && q.age > hijo.age))),
  'todos tienen casa y ficha; quien trabaja, trabaja en un lugar que existe y está abierto; los padres viven con sus hijos'
);
prueba.ve(
  motor.hogaresHabitados(W).length > motor.hogaresHabitados(base).length + (personas - base.p.length) / 5 &&
    W.p.every(p => motor.hogaresHabitados(W).includes(p.h)),
  `las ${motor.hogaresHabitados(W).length} casas con gente cuentan para la economía`
);
prueba.ve(
  Math.abs(motor.revisaLasCuentas(W)) < 1e-6 && W.p.filter(p => p.fe === 2).length <= 12,
  'la plata cierra al nacer y la comunidad sigue empezando con doce'
);
{
  const rural = nace({ gente: personas, vive: { campo: 4, industria: 0 } }),
    i = nace({ gente: personas, vive: { industria: 4, campo: 0 } });
  prueba.ve(
    porc(rural, 'campo') > porc(i, 'campo') * 2 && porc(i, 'industria') > porc(rural, 'industria') * 2,
    `de qué vive cambia los trabajos: en el campo ${porc(rural, 'campo').toFixed(0)}% contra ${porc(i, 'campo').toFixed(0)}%; en la industria ${porc(rural, 'industria').toFixed(0)}% contra ${porc(i, 'industria').toFixed(0)}%`
  );
}
{
  const desparejo = nace({ gente: personas, parejo: 0 }),
    parejo = nace({ gente: personas, parejo: 100 });
  prueba.ve(
    pobre(desparejo) > pobre(parejo) + 5,
    `qué tan parejo arranca se nota: entre las familias nuevas, la décima parte con más ahorros tiene ${pobre(desparejo).toFixed(0)}% de todo, o ${pobre(parejo).toFixed(0)}%`
  );
}
{
  const inicio = performance.now();
  let dias = 0,
    peor = 0,
    bajo = 0;
  while (dias < 90) {
    motor.pasaUnDia(W);
    W.ev = [];
    dias++;
    peor = Math.max(peor, Math.abs(motor.revisaLasCuentas(W)));
    if (W.a.bc.usd < -1e-6 || Object.values(W.a).some(a => a.dep < -0.01)) bajo = bajo || W.day;
  }
  const mes = W.hist.at(-1);
  prueba.ve(peor < 1e-6, `la plata cierra cada uno de los ${dias} días (peor desvío ${peor.toExponential(1)})`);
  prueba.ve(!bajo, `ninguna cuenta ni las reservas quedan bajo cero${bajo ? ` (día ${bajo})` : ''}`);
  prueba.ve(
    Math.abs(motor.revisaLasCuentas(W)) < 1e-6 &&
      motor.EMPRESAS.every(f => !W.a[f].shut) &&
      mes.un < 15 &&
      mes.gdp / W.p.length > 300 &&
      W.luz.cut < 0.05 &&
      W.agua.cut < 0.05,
    `a los tres meses la plata cierra, no cerró nadie, hay luz y agua y busca trabajo ${mes.un.toFixed(1)}% (${((performance.now() - inicio) / dias).toFixed(0)} ms por día)`
  );
}
{
  const ficha = motor.lugar({ gente: 1e9, vive: { campo: 'x', industria: -3 }, parejo: 400 });
  prueba.ve(
    ficha.gente === 1000 && ficha.vive.campo === 1 && ficha.vive.industria === 0 && ficha.parejo === 100,
    'una ficha con cualquier cosa queda dentro de lo que se puede'
  );
}
prueba.fin();

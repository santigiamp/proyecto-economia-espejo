/* Economía Espejo · Un lugar de cualquier tamaño: que cada persona sea única, que haya casa, trabajo y cuentas para todos, que la plata cierre y que la economía aguante. Uso: node pruebas/poblacion.js [personas] [semilla] */
'use strict';
const { abre, juez } = require('./carga.js'),
  J = juez('Población'),
  n = +(process.argv[2] || 500),
  s = +(process.argv[3] || 7),
  { M } = abre(s),
  [ep] = M.arranque(new Date(2026, 11, 24, 12));
M.ponFecha(ep);
const nace = L => M.create(s, true, 'pais', L),
  porc = (W, k) => {
    const l = W.p.filter(p => p.job);
    return (l.filter(p => M.RUBROS[k].includes(p.job)).length / l.length) * 100;
  },
  pobre = W => {
    const l = M.hogaresHabitados(W)
        .filter(h => !M.HOGARES_INICIALES.includes(h))
        .map(h => W.a[h].dep)
        .sort((a, b) => b - a),
      T = M.sum(l);
    return (M.sum(l.slice(0, Math.ceil(l.length / 10))) / T) * 100;
  };
const base = nace(),
  c0 = JSON.stringify(base.p.map(p => [p.n, p.ap, p.job])),
  W = nace({ gente: n });
J.ve(base.p.length === 157 || base.p.length === 158, `sin decir nada nace el pueblo de siempre (${base.p.length} personas)`);
J.ve(
  W.p.length === n && JSON.stringify(W.p.slice(0, base.p.length).map(p => [p.n, p.ap, p.job])) === c0,
  `con ${n}, los del comienzo siguen siendo los mismos`
);
J.ve(
  new Set(W.p.map(p => p.n + ' ' + p.ap)).size === n && new Set(W.p.map(p => JSON.stringify(p.fi))).size === n,
  'nadie se repite: ni el nombre ni la forma de ser'
);
J.ve(
  W.p.every(p => W.a[p.h] && p.fi && (!p.job || (W.a[p.job] && !W.a[p.job].shut))) &&
    W.p.every(p => !p.pa || p.pa.every(i => W.p.some(q => q.id === i && q.h === p.h && q.age > p.age))),
  'todos tienen casa y ficha; quien trabaja, trabaja en un lugar que existe y está abierto; los padres viven con sus hijos'
);
J.ve(
  M.hogaresHabitados(W).length > M.hogaresHabitados(base).length + (n - base.p.length) / 5 &&
    W.p.every(p => M.hogaresHabitados(W).includes(p.h)),
  `las ${M.hogaresHabitados(W).length} casas con gente cuentan para la economía`
);
J.ve(
  Math.abs(M.audit(W)) < 1e-6 && W.p.filter(p => p.fe === 2).length <= 12,
  'la plata cierra al nacer y la comunidad sigue empezando con doce'
);
{
  const c = nace({ gente: n, vive: { campo: 4, industria: 0 } }),
    i = nace({ gente: n, vive: { industria: 4, campo: 0 } });
  J.ve(
    porc(c, 'campo') > porc(i, 'campo') * 2 && porc(i, 'industria') > porc(c, 'industria') * 2,
    `de qué vive cambia los trabajos: en el campo ${porc(c, 'campo').toFixed(0)}% contra ${porc(i, 'campo').toFixed(0)}%; en la industria ${porc(c, 'industria').toFixed(0)}% contra ${porc(i, 'industria').toFixed(0)}%`
  );
}
{
  const a = nace({ gente: n, parejo: 0 }),
    b = nace({ gente: n, parejo: 100 });
  J.ve(
    pobre(a) > pobre(b) + 5,
    `qué tan parejo arranca se nota: entre las familias nuevas, la décima parte con más ahorros tiene ${pobre(a).toFixed(0)}% de todo, o ${pobre(b).toFixed(0)}%`
  );
}
{
  const t = performance.now();
  let d = 0,
    peor = 0,
    bajo = 0;
  while (d < 90) {
    M.step(W);
    W.ev = [];
    d++;
    peor = Math.max(peor, Math.abs(M.audit(W)));
    if (W.a.bc.usd < -1e-6 || Object.values(W.a).some(a => a.dep < -0.01)) bajo = bajo || W.day;
  }
  const h = W.hist.at(-1);
  J.ve(peor < 1e-6, `la plata cierra cada uno de los ${d} días (peor desvío ${peor.toExponential(1)})`);
  J.ve(!bajo, `ninguna cuenta ni las reservas quedan bajo cero${bajo ? ` (día ${bajo})` : ''}`);
  J.ve(
    Math.abs(M.audit(W)) < 1e-6 &&
      M.FIRMS.every(f => !W.a[f].shut) &&
      h.un < 15 &&
      h.gdp / W.p.length > 300 &&
      W.luz.cut < 0.05 &&
      W.agua.cut < 0.05,
    `a los tres meses la plata cierra, no cerró nadie, hay luz y agua y busca trabajo ${h.un.toFixed(1)}% (${((performance.now() - t) / d).toFixed(0)} ms por día)`
  );
}
{
  const L = M.lugar({ gente: 1e9, vive: { campo: 'x', industria: -3 }, parejo: 400 });
  J.ve(
    L.gente === 1000 && L.vive.campo === 1 && L.vive.industria === 0 && L.parejo === 100,
    'una ficha con cualquier cosa queda dentro de lo que se puede'
  );
}
J.fin();

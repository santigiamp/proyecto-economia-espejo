/* Economía Espejo · Los lugares de barrio: que con más gente se abran lugares de trabajo y no solo casas; que los negocios tengan dueño, caja y libros propios; que cada lugar tenga su gente y sus clientes; que se pueda abrir y cerrar uno con la partida en marcha; que la plata cierre y que una copia del pueblo dé lo mismo. Uso: node pruebas/locales.js [personas] [semilla] */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  J = juez('Locales'),
  n = +(process.argv[2] || 600),
  s = +(process.argv[3] || 7);
const arma = (g, mapa) => {
  const { M, w } = mapa ? abre(s, 'pueblo/figuras.js', 'pueblo/pueblo.js') : abre(s);
  return { M, w, W: pueblo(M, s, g ? { gente: g } : undefined) };
};
const foto = (M, W) =>
  JSON.stringify([W.sed, W.sedc, W.neg, W.p.map(p => p.sd || 0), M.locales(W).map(l => [l.id, l.emp, l.casas, Math.round(l.mes)])]);
{
  const { M, W } = arma(0, 1);
  J.ve(
    !Object.keys(W.sed).length &&
      !W.neg.length &&
      !M.locales(W).length &&
      M.firmas(W) === M.FIRMS &&
      W.p.every(p => !p.job || M.puesto(W, p) === M.place(p)),
    'el pueblo del comienzo no abre ningún lugar: cada uno trabaja donde siempre y las empresas son las de siempre'
  );
}
const { M, W, w } = arma(n, 1),
  clave = p => (p.job === 'gob' ? M.place(p) : p.job),
  ab = Object.keys(W.sed).filter(id => !W.sedc[id]),
  casas = M.hogaresHabitados(W).filter(h => W.a[h].np && !W.a[h].lot),
  rub = [...new Set(Object.values(W.sed).map(M.rubro))],
  pub = rub.filter(r => M.PUBLICO[r]),
  deRubro = r => (M.PUBLICO[r] ? [r] : M.delRubro(W, r)),
  lug = r => deRubro(r).flatMap(f => M.locales(W, f));
J.ve(
  ab.length >= 3 && ab.length <= M.LOCS && Object.values(W.sed).every(f => M.PUBLICO[f] || (M.BARRIAL[M.rubro(f)] && W.a[f])),
  `con ${W.p.length} personas hay ${ab.length} lugares abiertos en los barrios, de ${rub.length} clases: ${W.neg.length} negocios con dueño, ${ab.filter(id => M.PUBLICO[W.sed[id]]).length} del Estado y ${ab.filter(id => M.BARRIAL[W.sed[id]]).length} locales de empresas del centro`
);
J.ve(
  Object.keys(W.sed).every(id => W.sedx && W.sedx[id]),
  'el pueblo sabe dónde queda cada lugar'
);
J.ve(
  W.neg.length >= 1 &&
    Object.values(W.sed).filter(f => M.PROPIO.includes(M.rubro(f))).length >= 2 &&
    W.neg.every(f => {
      const a = W.a[f],
        o = Object.keys(W.own[f]).filter(h => h !== 'ext');
      return (
        a.k === 'empresa' &&
        W.sed[a.lug] === f &&
        o.length >= 1 &&
        o.every(h => W.a[h].k === 'hogar') &&
        W.px[f] > 0 &&
        W.lib[f] &&
        W.flu[f] &&
        M.sitio(W, f) === a.lug &&
        M.PROPIO.includes(M.rubro(f))
      );
    }),
  'cada negocio de barrio es una empresa aparte: tiene su local, su dueño, su precio y sus libros (se abrieron dos o más; alguno pudo cerrar por pérdidas en el año de antes)'
);
J.ve(
  W.p.every(p => {
    if (!p.job) return true;
    const z = M.puesto(W, p);
    return z === M.place(p) || (ab.includes(z) && W.sed[z] === clave(p));
  }),
  'cada uno tiene su lugar de trabajo: el de siempre, su negocio o un lugar abierto de su empresa o de su oficio'
);
J.ve(
  rub.every(
    r =>
      M.sum(lug(r).map(l => l.emp)) === W.p.filter(p => p.job && deRubro(r).includes(clave(p))).length &&
      M.sum(lug(r).map(l => l.casas)) === casas.length
  ),
  'entre todos los lugares de cada rubro suman a todos los que trabajan de eso, y cada casa va a uno solo'
);
J.ve(
  pub.length >= 1 &&
    pub.every(r =>
      M.locales(W, r)
        .filter(l => !l.centro)
        .every(l => l.emp >= 1)
    ),
  `los lugares del Estado en los barrios tienen su gente (${pub.map(r => M.PUBLICO[r].toLowerCase()).join(', ')})`
);
{
  const lej = Object.keys(W.sed).filter(id => !W.sedc[id] && casas.some(h => M.localDe(W, M.rubro(W.sed[id]), h) === id)).length;
  J.ve(lej >= ab.length * 0.7, `a ${lej} de los ${ab.length} lugares va alguna casa`);
}
{
  for (let d = 0; d < 7; d++) M.step(W);
  const c = W.tx.filter(
      x =>
        W.a[x.f].k === 'hogar' &&
        W.a[x.t].k === 'empresa' &&
        M.PROPIO.includes(M.rubro(x.t)) &&
        !/^(Aporte|Sueldo|Compra de acciones)/.test(x.k)
    ),
    mal = c.filter(x => x.t !== M.negocio(W, M.rubro(x.t), x.f));
  W.ev = [];
  J.ve(
    c.some(x => x.t !== M.rubro(x.t)) && !mal.length,
    `lo que una casa compra en un rubro de barrio entra en la caja del negocio que le queda más cerca (${c.length} compras de una semana${mal.length ? '; mal: ' + [...new Set(mal.map(x => x.k + ' a ' + x.t))].join(', ') : ''})`
  );
}
{
  const c0 = foto(M, W),
    C = JSON.parse(JSON.stringify(W));
  for (let d = 0; d < 62; d++) {
    M.step(W);
    W.ev = [];
    M.step(C);
    C.ev = [];
  }
  J.ve(
    c0 !== foto(M, W) && foto(M, W) === foto(M, C),
    'una copia del pueblo, dos meses después, tiene los mismos lugares, la misma gente en cada uno y las mismas ventas'
  );
  J.ve(Math.abs(M.audit(W)) < 1e-6 && Math.abs(M.audit(C)) < 1e-6, 'la plata cierra');
  const v = M.locales(W, 'super');
  J.ve(
    v.length < 2 || (M.sum(v.map(l => l.antes)) > 0 && v.filter(l => l.antes > 0).length > 1),
    'lo que se vende queda anotado en el local donde se compró'
  );
  const vivos = W.neg.filter(f => M.empleadosDe(W, f).length);
  J.ve(
    vivos.length >= 1 && vivos.every(f => W.a[f].rev > 0 && (W.prev[f].out.Sueldo || 0) > 0 && (W.locu[W.a[f].lug] || 0) > 0),
    `los ${vivos.length} negocios con gente vendieron y pagaron sueldos ese mes`
  );
  J.ve(
    M.cerrados(W).every(
      c =>
        !M.locales(W).some(l => l.id === c.id) &&
        !W.p.some(p => M.puesto(W, p) === c.id) &&
        !casas.some(h => M.localDe(W, M.rubro(c.f), h) === c.id)
    ),
    `en un lugar cerrado no trabaja ni compra nadie (cerraron ${M.cerrados(W).length})`
  );
}
{
  let L = M.lotesLibres(W)[0],
    cerro = null;
  if (!L && W.neg.length) {
    cerro = W.neg[0];
    M.cierraNegocio(W, cerro);
    L = M.lotesLibres(W)[0];
  }
  J.ve(
    !cerro ||
      (W.a[cerro].shut &&
        !W.neg.includes(cerro) &&
        !M.empleadosDe(W, cerro).length &&
        W.a[cerro].dep < 1e-6 &&
        Math.abs(M.audit(W)) < 1e-6),
    'al cerrar un negocio su gente queda buscando trabajo, la caja vuelve al dueño y la plata cierra'
  );
  const h = casas.slice().sort((a, b) => W.a[b].dep - W.a[a].dep)[0],
    d0 = W.a[h].dep,
    K = M.capitalNeg(W, 'pelu'),
    id = L && M.abreNegocio(W, h, 'pelu', L),
    pobre = casas.slice().sort((a, b) => W.a[a].dep - W.a[b].dep)[0];
  J.ve(
    id &&
      W.neg.includes(id) &&
      W.sed[L] === id &&
      !W.sedc[L] &&
      W.own[id][h] === 1 &&
      Math.abs(d0 - W.a[h].dep - K) < 1e-6 &&
      Math.abs(W.a[id].dep - K) < 1e-6 &&
      W.a[id].op + M.empleadosDe(W, id).length === 2 &&
      W.lib[id] &&
      Math.abs(M.audit(W)) < 1e-6,
    'una casa abre un negocio en un local libre: pone la plata, queda como dueña y sale a buscar gente'
  );
  J.ve(
    !M.abreNegocio(W, h, 'pelu', L) &&
      !M.abreNegocio(W, pobre, 'bar') === (W.a[pobre].dep - (W.a[pobre].fijo || 0) < M.capitalNeg(W, 'bar') || !M.lotesLibres(W).length) &&
      !M.abreNegocio(W, h, 'super'),
    'no se abre en un local ocupado, sin la plata o en un rubro que no es de barrio'
  );
  for (let d = 0; d < 45; d++) {
    M.step(W);
    W.ev = [];
  }
  J.ve(
    id && Math.abs(M.audit(W)) < 1e-6 && (W.a[id].shut || W.a[id].rev > 0 || !M.empleadosDe(W, id).length),
    'el negocio nuevo entra en las cuentas de todos los días: un mes y medio después la plata sigue cerrando'
  );
}
{
  const a = arma(n, 0),
    b = arma(n, 0);
  J.ve(Object.keys(a.W.sed).length > 0 && foto(a.M, a.W) === foto(b.M, b.W), 'sin mapa también se arman, y la misma semilla da lo mismo');
}
J.fin();

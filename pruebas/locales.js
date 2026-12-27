/* Economía Espejo · Los lugares de barrio: que con más gente se abran lugares de trabajo y no solo casas; que los negocios tengan dueño, caja y libros propios; que cada lugar tenga su gente y sus clientes; que se pueda abrir y cerrar uno con la partida en marcha; que la plata cierre y que una copia del pueblo dé lo mismo. Uso: node pruebas/locales.js [personas] [semilla] */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  informe = juez('Locales'),
  personas = +(process.argv[2] || 600),
  semilla = +(process.argv[3] || 7);
const arma = (gente, mapa) => {
  const { M: Motor, w: ventana } = mapa ? abre(semilla, 'pueblo/figuras.js', 'pueblo/pueblo.js') : abre(semilla);
  return { M: Motor, w: ventana, W: pueblo(Motor, semilla, gente ? { gente: gente } : undefined) };
};
const foto = (Motor, W) =>
  JSON.stringify([W.sed, W.sedc, W.neg, W.p.map(p => p.sd || 0), Motor.locales(W).map(l => [l.id, l.emp, l.casas, Math.round(l.mes)])]);
{
  const { M: Motor, W } = arma(0, 1);
  informe.ve(
    !Object.keys(W.sed).length &&
      !W.neg.length &&
      !Motor.locales(W).length &&
      Motor.firmas(W) === Motor.EMPRESAS &&
      W.p.every(p => !p.job || Motor.puesto(W, p) === Motor.place(p)),
    'el pueblo del comienzo no abre ningún lugar: cada uno trabaja donde siempre y las empresas son las de siempre'
  );
}
const { M: Motor, W, w: ventana } = arma(personas, 1),
  clave = persona => (persona.job === 'gob' ? Motor.place(persona) : persona.job),
  abiertos = Object.keys(W.sed).filter(id => !W.sedc[id]),
  casas = Motor.hogaresHabitados(W).filter(h => W.a[h].np && !W.a[h].lot),
  rubros = [...new Set(Object.values(W.sed).map(Motor.rubro))],
  publicos = rubros.filter(r => Motor.PUBLICO[r]),
  deRubro = rubro => (Motor.PUBLICO[rubro] ? [rubro] : Motor.delRubro(W, rubro)),
  localesDelRubro = rubro => deRubro(rubro).flatMap(f => Motor.locales(W, f));
const delEstado = abiertos.filter(id => Motor.PUBLICO[W.sed[id]]).length,
  delCentro = abiertos.filter(id => Motor.BARRIAL[W.sed[id]]).length;
informe.ve(
  abiertos.length >= 3 &&
    abiertos.length <= Motor.LOCS &&
    Object.values(W.sed).every(f => Motor.PUBLICO[f] || (Motor.BARRIAL[Motor.rubro(f)] && W.a[f])),
  `con ${W.p.length} personas hay ${abiertos.length} lugares abiertos en los barrios, de ${rubros.length} clases: ${W.neg.length} negocios con dueño, ${delEstado} del Estado y ${delCentro} locales de empresas del centro`
);
informe.ve(
  Object.keys(W.sed).every(id => W.sedx && W.sedx[id]),
  'el pueblo sabe dónde queda cada lugar'
);
informe.ve(
  W.neg.length >= 1 &&
    Object.values(W.sed).filter(f => Motor.PROPIO.includes(Motor.rubro(f))).length >= 2 &&
    W.neg.every(negocio => {
      const cuenta = W.a[negocio],
        dueños = Object.keys(W.own[negocio]).filter(h => h !== 'ext');
      return (
        cuenta.k === 'empresa' &&
        W.sed[cuenta.lug] === negocio &&
        dueños.length >= 1 &&
        dueños.every(h => W.a[h].k === 'hogar') &&
        W.px[negocio] > 0 &&
        W.lib[negocio] &&
        W.flu[negocio] &&
        Motor.sitio(W, negocio) === cuenta.lug &&
        Motor.PROPIO.includes(Motor.rubro(negocio))
      );
    }),
  'cada negocio de barrio es una empresa aparte: tiene su local, su dueño, su precio y sus libros (se abrieron dos o más; alguno pudo cerrar por pérdidas en el año de antes)'
);
informe.ve(
  W.p.every(persona => {
    if (!persona.job) return true;
    const z = Motor.puesto(W, persona);
    return z === Motor.place(persona) || (abiertos.includes(z) && W.sed[z] === clave(persona));
  }),
  'cada uno tiene su lugar de trabajo: el de siempre, su negocio o un lugar abierto de su empresa o de su oficio'
);
informe.ve(
  rubros.every(
    rubro =>
      Motor.sumaDe(localesDelRubro(rubro).map(l => l.emp)) === W.p.filter(p => p.job && deRubro(rubro).includes(clave(p))).length &&
      Motor.sumaDe(localesDelRubro(rubro).map(l => l.casas)) === casas.length
  ),
  'entre todos los lugares de cada rubro suman a todos los que trabajan de eso, y cada casa va a uno solo'
);
informe.ve(
  publicos.length >= 1 &&
    publicos.every(rubro =>
      Motor.locales(W, rubro)
        .filter(l => !l.centro)
        .every(l => l.emp >= 1)
    ),
  `los lugares del Estado en los barrios tienen su gente (${publicos.map(r => Motor.PUBLICO[r].toLowerCase()).join(', ')})`
);
{
  const conClientes = Object.keys(W.sed).filter(
    id => !W.sedc[id] && casas.some(h => Motor.localDe(W, Motor.rubro(W.sed[id]), h) === id)
  ).length;
  informe.ve(conClientes >= abiertos.length * 0.7, `a ${conClientes} de los ${abiertos.length} lugares va alguna casa`);
}
{
  for (let dia = 0; dia < 7; dia++) Motor.pasaUnDia(W);
  const compras = W.tx.filter(
      x =>
        W.a[x.f].k === 'hogar' &&
        W.a[x.t].k === 'empresa' &&
        Motor.PROPIO.includes(Motor.rubro(x.t)) &&
        !/^(Aporte|Sueldo|Compra de acciones)/.test(x.k)
    ),
    mal = compras.filter(x => x.t !== Motor.negocio(W, Motor.rubro(x.t), x.f));
  W.ev = [];
  informe.ve(
    compras.some(x => x.t !== Motor.rubro(x.t)) && !mal.length,
    `lo que una casa compra en un rubro de barrio entra en la caja del negocio que le queda más cerca (${compras.length} compras de una semana${mal.length ? '; mal: ' + [...new Set(mal.map(x => x.k + ' a ' + x.t))].join(', ') : ''})`
  );
}
{
  const antes = foto(Motor, W),
    copia = JSON.parse(JSON.stringify(W));
  for (let dia = 0; dia < 62; dia++) {
    Motor.pasaUnDia(W);
    W.ev = [];
    Motor.pasaUnDia(copia);
    copia.ev = [];
  }
  informe.ve(
    antes !== foto(Motor, W) && foto(Motor, W) === foto(Motor, copia),
    'una copia del pueblo, dos meses después, tiene los mismos lugares, la misma gente en cada uno y las mismas ventas'
  );
  informe.ve(Math.abs(Motor.revisaLasCuentas(W)) < 1e-6 && Math.abs(Motor.revisaLasCuentas(copia)) < 1e-6, 'la plata cierra');
  const ventas = Motor.locales(W, 'super');
  informe.ve(
    ventas.length < 2 || (Motor.sumaDe(ventas.map(l => l.antes)) > 0 && ventas.filter(l => l.antes > 0).length > 1),
    'lo que se vende queda anotado en el local donde se compró'
  );
  const vivos = W.neg.filter(f => Motor.empleadosDe(W, f).length);
  informe.ve(
    vivos.length >= 1 &&
      vivos.every(negocio => W.a[negocio].rev > 0 && (W.prev[negocio].out.Sueldo || 0) > 0 && (W.locu[W.a[negocio].lug] || 0) > 0),
    `los ${vivos.length} negocios con gente vendieron y pagaron sueldos ese mes`
  );
  informe.ve(
    Motor.cerrados(W).every(
      cerrado =>
        !Motor.locales(W).some(l => l.id === cerrado.id) &&
        !W.p.some(p => Motor.puesto(W, p) === cerrado.id) &&
        !casas.some(h => Motor.localDe(W, Motor.rubro(cerrado.f), h) === cerrado.id)
    ),
    `en un lugar cerrado no trabaja ni compra nadie (cerraron ${Motor.cerrados(W).length})`
  );
}
{
  let lote = Motor.lotesLibres(W)[0],
    cerro = null;
  if (!lote && W.neg.length) {
    cerro = W.neg[0];
    Motor.cierraNegocio(W, cerro);
    lote = Motor.lotesLibres(W)[0];
  }
  informe.ve(
    !cerro ||
      (W.a[cerro].shut &&
        !W.neg.includes(cerro) &&
        !Motor.empleadosDe(W, cerro).length &&
        W.a[cerro].dep < 1e-6 &&
        Math.abs(Motor.revisaLasCuentas(W)) < 1e-6),
    'al cerrar un negocio su gente queda buscando trabajo, la caja vuelve al dueño y la plata cierra'
  );
  const casa = casas.slice().sort((a, b) => W.a[b].dep - W.a[a].dep)[0],
    plataAntes = W.a[casa].dep,
    capital = Motor.capitalNeg(W, 'pelu'),
    id = lote && Motor.abreNegocio(W, casa, 'pelu', lote),
    pobre = casas.slice().sort((a, b) => W.a[a].dep - W.a[b].dep)[0];
  informe.ve(
    id &&
      W.neg.includes(id) &&
      W.sed[lote] === id &&
      !W.sedc[lote] &&
      W.own[id][casa] === 1 &&
      Math.abs(plataAntes - W.a[casa].dep - capital) < 1e-6 &&
      Math.abs(W.a[id].dep - capital) < 1e-6 &&
      W.a[id].op + Motor.empleadosDe(W, id).length === 2 &&
      W.lib[id] &&
      Math.abs(Motor.revisaLasCuentas(W)) < 1e-6,
    'una casa abre un negocio en un local libre: pone la plata, queda como dueña y sale a buscar gente'
  );
  informe.ve(
    !Motor.abreNegocio(W, casa, 'pelu', lote) &&
      !Motor.abreNegocio(W, pobre, 'bar') ===
        (W.a[pobre].dep - (W.a[pobre].fijo || 0) < Motor.capitalNeg(W, 'bar') || !Motor.lotesLibres(W).length) &&
      !Motor.abreNegocio(W, casa, 'super'),
    'no se abre en un local ocupado, sin la plata o en un rubro que no es de barrio'
  );
  for (let dia = 0; dia < 45; dia++) {
    Motor.pasaUnDia(W);
    W.ev = [];
  }
  informe.ve(
    id && Math.abs(Motor.revisaLasCuentas(W)) < 1e-6 && (W.a[id].shut || W.a[id].rev > 0 || !Motor.empleadosDe(W, id).length),
    'el negocio nuevo entra en las cuentas de todos los días: un mes y medio después la plata sigue cerrando'
  );
}
{
  const uno = arma(personas, 0),
    otro = arma(personas, 0);
  informe.ve(
    Object.keys(uno.W.sed).length > 0 && foto(uno.M, uno.W) === foto(otro.M, otro.W),
    'sin mapa también se arman, y la misma semilla da lo mismo'
  );
}
informe.fin();

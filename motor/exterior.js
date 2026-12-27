/* Economía Espejo · Préstamos internacionales, inversión de afuera y tierras. */
'use strict';

// ───────── crédito internacional, inversión extranjera y tierras ─────────
const FMI = 'Préstamo del organismo internacional',
  FMIC = 'Devolución del préstamo internacional';
function pideAlFMI(W, usd) {
  // pide dólares para el Estado: llegan en cuatro cuotas trimestrales, si se cumple la meta fiscal
  if (!esNacional(W) || !(usd > 0) || W.fmi.bad) return false;
  W.fmi.left += usd;
  W.fmi.step = W.fmi.left / 4;
  W.fmi.wait = 0;
  anotaNovedad(
    W,
    'gob',
    `Acuerdo por US$ ${Math.round(usd * USDK).toLocaleString('es-AR')} con el organismo de crédito internacional, en cuatro desembolsos.`,
    'regla'
  );
  cobraTramoDelFMI(W, true);
  return true;
}
function cobraTramoDelFMI(W, first) {
  const prestamo = W.fmi,
    estado = W.a.gob,
    meses = W.hist.slice(-3),
    res = meses.length ? sumaDe(meses.map(h => h.resP)) / meses.length : 0;
  prestamo.wait = 3;
  if (!first && res < W.r.f_met) {
    anotaNovedad(
      W,
      'gob',
      `El organismo no desembolsó: el resultado fiscal fue ${res.toFixed(1)}% del producto y la meta es ${W.r.f_met}%.`,
      'mal'
    );
    return;
  }
  const tramo = Math.min(prestamo.step, prestamo.left),
    x = pagaA(W, 'ext', 'gob', tramo * W.tc, FMI);
  prestamo.left -= tramo;
  estado.fx = (estado.fx || 0) + tramo;
  estado.cum -= x;
  W.a.ext.cum += x;
  prestamo.quota = estado.fx / Math.max(1, W.r.f_pla - 12);
  prestamo.grace = Math.max(prestamo.grace, first ? 12 : 0);
  anotaNovedad(W, 'gob', `Entraron US$ ${Math.round(tramo * USDK).toLocaleString('es-AR')} del organismo internacional.`, 'bien');
}
function pagaAlFMI(W) {
  // cada mes: intereses y, pasado el año de gracia, capital
  const prestamo = W.fmi,
    estado = W.a.gob;
  if (prestamo.left > 0.5 && --prestamo.wait <= 0) cobraTramoDelFMI(W);
  if (!(estado.fx > 0.01)) {
    prestamo.quota = 0;
    return;
  }
  const i = (estado.fx * W.r.f_tas) / 1200,
    capital = prestamo.grace > 0 ? 0 : Math.min(prestamo.quota, estado.fx);
  if (prestamo.grace > 0) prestamo.grace--;
  const disponible = Math.max(0, W.a.bc.usd - W.usd0 * 0.05);
  if (disponible < i + capital) {
    prestamo.bad = (prestamo.bad || 0) + 1;
    if (prestamo.bad === 1)
      anotaNovedad(
        W,
        'gob',
        'El Estado no consiguió dólares para pagarle al organismo internacional: entró en atraso y no le prestan más.',
        'mal'
      );
    return;
  }
  if (prestamo.bad) {
    prestamo.bad = 0;
    anotaNovedad(W, 'gob', 'El Estado se puso al día con el organismo internacional.', 'bien');
  }
  pagaElEstado(W, 'ext', i * W.tc, 'Intereses de la deuda externa');
  const x = pagaElEstado(W, 'ext', capital * W.tc, FMIC);
  estado.fx = Math.max(0, estado.fx - x / W.tc);
  estado.cum += x;
  W.a.ext.cum -= x;
}
function invierteDesdeAfuera(W, empresa, kind, usd) {
  // capital de afuera: 'compra' les paga a los dueños de hoy; 'amplia' pone plata nueva en la empresa
  const dueños = W.own[empresa],
    cuenta = W.a[empresa];
  if (!dueños || cuenta.shut || !(usd > 0) || W.pro.reg !== 'priv' || W.pro.wk[empresa]) return false;
  const valor = valorDeEmpresa(W, empresa),
    x = usd * W.tc;
  if (kind === 'compra') {
    const parteLocal = 1 - (dueños.ext || 0),
      parte = Math.min(parteLocal, x / valor);
    if (parte < 0.01) return false;
    for (const dueño of Object.keys(dueños))
      if (dueño !== 'ext') {
        const y = (dueños[dueño] / parteLocal) * parte;
        pagaA(W, 'ext', dueño, y * valor, 'Inversión extranjera directa', 'compra de acciones de ' + cuenta.n);
        dueños[dueño] -= y;
        if (dueños[dueño] < 0.001) {
          dueños.ext = (dueños.ext || 0) + dueños[dueño];
          delete dueños[dueño];
        }
      }
    dueños.ext = (dueños.ext || 0) + parte;
    anotaNovedad(
      W,
      empresa,
      `Capitales de afuera compraron ${Math.round(parte * 100)}% de ${cuenta.n}. La plata fue a sus dueños.`,
      'regla'
    );
  } else {
    pagaA(W, 'ext', empresa, x, 'Inversión extranjera directa', 'ampliación de ' + cuenta.n);
    const parteNueva = x / (valor + x);
    for (const dueño in dueños) dueños[dueño] *= 1 - parteNueva;
    dueños.ext = (dueños.ext || 0) + parteNueva;
    inviertePlataNueva(W, empresa, x);
    if (cotizaEnBolsa(W, empresa)) W.bol.p[empresa] += x;
    anotaNovedad(
      W,
      empresa,
      `Capitales de afuera pusieron US$ ${Math.round(usd * USDK).toLocaleString('es-AR')} para ampliar ${cuenta.n} y se quedaron con ${Math.round(parteNueva * 100)}%.`,
      'bien'
    );
  }
  armaElDirectorio(W, empresa);
  return true;
}

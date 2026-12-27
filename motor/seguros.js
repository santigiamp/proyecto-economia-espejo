/* Economía Espejo · El auto, los seguros y los arreglos: qué cubre cada póliza, quién paga lo que se rompió y cuánto vale un usado. */
'use strict';

const autoAnda = cuenta => !!cuenta.dur.auto && !(cuenta.da > 1); // tiene auto y anda
const COVER = ['Sin seguro', 'Contra terceros', 'Todo riesgo'];
function seguroDelAuto(W, cuenta) {
  // qué seguro lleva el auto: lo que se eligió a mano, o lo que decide según su bolsillo y el control
  if (!cuenta.dur.auto || !hay(W, PAPEL.seguros)) return 0;
  if (cuenta.cb !== undefined && cuenta.cb !== null) return cuenta.cb;
  const sorteo = fija(W, 'seg' + cuenta.id),
    gastoFijo = cuenta.fijo || 400;
  return cuenta.dep > gastoFijo * (2.2 + 2.6 * sorteo)
    ? 2
    : sorteo * 100 < W.r.sob || (cuenta.dep > gastoFijo && cuenta.cov > 0.95)
      ? 1
      : 0;
}
const tarifa = W => ((W.px[PAPEL.seguros] * W.r.tar) / 100) * (W.a[PAPEL.seguros].tar || 1);
const carQ = (W, cuenta) => (W.a[PAPEL.seguros].shut ? 0 : [0, 12, 28][seguroDelAuto(W, cuenta)] * tarifa(W));
const homeS = (W, cuenta) =>
  hay(W, PAPEL.seguros) &&
  (cuenta.ch !== undefined && cuenta.ch !== null
    ? !!cuenta.ch
    : cuenta.prop === cuenta.id &&
      !!cuenta.np &&
      !cuenta.lot &&
      (cuenta.hipo > 1 || cuenta.dep > (cuenta.fijo || 400) * (1.4 + 2 * fija(W, 'cas' + cuenta.id))));
const homeQ = (W, cuenta) => (W.a[PAPEL.seguros].shut || !homeS(W, cuenta) ? 0 : 8 * (KAS[cuenta.niv] || 1) * tarifa(W));
function pagaElSeguro(W, id, x, motivo) {
  // paga lo que puede; lo que no llega a cubrir queda en espera
  const A = W.a[PAPEL.seguros];
  if (A.shut || !(x > 0.5)) return 0;
  const reaseguro = pagaA(W, 'ext', PAPEL.seguros, (x * W.r.rea) / 100, 'Reaseguro cobrado');
  W.exp += reaseguro;
  const y = pagaA(W, PAPEL.seguros, id, reunePlata(W, PAPEL.seguros, x), 'Siniestro pagado', motivo);
  A.sq = (A.sq || 0) + y - reaseguro;
  if (y < x - 1) {
    if (!W.pend.length)
      anotaNovedad(
        W,
        PAPEL.seguros,
        'A la Aseguradora no le alcanza la plata para pagar todos los siniestros: quedan reclamos en espera.',
        'mal'
      );
    W.pend.push({ h: id, x: x - y, w: motivo });
  }
  return y;
}
const cobraPatente = (W, casa) => {
  const cuenta = W.a[casa];
  if (cuenta.dur.auto) pagaA(W, casa, 'gob', Math.min(reglaPara(W, 'pat', casa) * W.gIdx, cuenta.dep * 0.2), 'Patente del auto');
};
function aseguraEmpresas(W) {
  // devuelve lo que entró en primas
  const A = W.a[PAPEL.seguros];
  let primas = 0;
  for (const empresa of [...firmas(W), ...BANKS]) {
    const cuenta = W.a[empresa];
    if (cuenta.shut || empresa === PAPEL.seguros) continue;
    cuenta.asg = !tieneCuentaPropia(cuenta) || cuenta.dep > cuenta.costM * 0.15;
    if (!cuenta.asg) continue;
    const x =
        (((0.0045 + (FALLAS_DE_MAS[empresa] || 0)) * (tieneCuentaPropia(cuenta) ? cuenta.costM : 6000) +
          0.02 * sumaDe(empleadosDe(W, empresa).map(p => p.w))) *
          (W.a[PAPEL.seguros].tar || 1) *
          W.r.tar) /
        100,
      y = pagaA(W, empresa, PAPEL.seguros, tieneCuentaPropia(cuenta) ? Math.min(x, cuenta.dep * 0.2) : x, 'Seguros de la empresa');
    A.iva += (y * W.r.iva) / (100 + W.r.iva);
    primas += y;
  }
  return primas;
}
function aseguraHogares(W, primas) {
  // suma sobre lo que ya entró de las empresas y devuelve el total
  for (const casa of hogaresHabitados(W)) {
    const cuenta = W.a[casa],
      x = poliza(W, cuenta);
    if (x) primas += vendeAlHogar(W, casa, PAPEL.seguros, Math.min(x, cuenta.dep * 0.3), 'Seguros del hogar y del auto');
    cobraPatente(W, casa);
  }
  return primas;
}
function ajustaTarifa(W, primas) {
  // cubre sus gastos, el promedio de siniestros y repone reservas
  const A = W.a[PAPEL.seguros];
  const gastos = 1.35 * sumaDe(empleadosDe(W, PAPEL.seguros).map(p => p.w)) + A.sm * 0.06,
    suba =
      ((1.15 * gastos) / 0.85 / Math.max(1, primas / (1 + W.r.iva / 100))) *
      acotaEntre(1 + 0.04 * (4 - (A.dep - A.iva) / Math.max(1, gastos)), 0.85, 1.3);
  A.tar = acotaEntre((A.tar || 1) * (1 + 0.12 * acotaEntre(suba - 1, -0.4, 1)), 0.6, 3);
}
function paganReclamosEnEspera(W) {
  const A = W.a[PAPEL.seguros];
  while (W.pend.length && A.dep > A.costM) {
    const reclamo = W.pend[0],
      y = W.a[reclamo.h].shut
        ? reclamo.x
        : pagaA(W, PAPEL.seguros, reclamo.h, Math.min(reclamo.x, A.dep - A.costM), 'Siniestro pagado', reclamo.w);
    reclamo.x -= y;
    if (reclamo.x > 1) break;
    W.pend.shift();
  }
}
function cobraSeguros(W) {
  // el día del vencimiento de las pólizas
  const A = W.a[PAPEL.seguros];
  if (A.shut) {
    // sin aseguradora no hay pólizas, pero la patente se paga igual
    for (const casa of hogaresHabitados(W)) cobraPatente(W, casa);
    return;
  }
  const primas = aseguraHogares(W, aseguraEmpresas(W));
  A.pq = (A.pq || 0) * 0.94 + primas;
  A.sm = (A.sm || 0) * 0.94 + (A.sq || 0);
  A.sqm = (A.sqm || 0) * 0.6 + 0.4 * (A.sq || 0);
  A.sq = 0;
  const reasegurado = pagaA(
    W,
    PAPEL.seguros,
    'ext',
    dolaresDisponibles(W, Math.min(((primas * W.r.rea) / 100) * 0.8, A.dep)),
    'Reaseguro pagado'
  );
  W.imp += reasegurado;
  ajustaTarifa(W, primas);
  paganReclamosEnEspera(W);
}
function pagaArreglos(W) {
  // arreglos pendientes: cada uno paga lo que puede
  for (const casa of hogaresHabitados(W)) {
    const cuenta = W.a[casa];
    for (const [campo, concepto] of [
      ['da', 'Arreglo del auto'],
      ['dc', 'Arreglo de la casa dañada']
    ]) {
      if (!(cuenta[campo] > 1)) {
        cuenta[campo] = 0;
        continue;
      }
      if (campo === 'da' && !cuenta.dur.auto) {
        cuenta.da = 0;
        continue;
      }
      const pagador = campo === 'dc' && cuenta.prop !== casa && cuenta.prop ? cuenta.prop : casa,
        cuentaPagadora = W.a[pagador],
        x =
          pagador === 'gob'
            ? cuenta[campo]
            : cuentaPagadora.shut
              ? 0
              : Math.min(cuenta[campo], Math.max(0, cuentaPagadora.dep - 0.25 * (cuentaPagadora.fijo || cuentaPagadora.costM || 400))),
        arregla = campo === 'da' ? PAPEL.taller : constructoraElegida(W, casa);
      if (W.a[arregla].shut) continue;
      cuenta[campo] -=
        pagador === 'gob'
          ? pagaElEstado(W, arregla, x, concepto, cuenta.n)
          : (y => {
              W.cons += y;
              W.a[arregla].iva += (y * W.r.iva) / (100 + W.r.iva);
              return y;
            })(pagaA(W, pagador, arregla, x, concepto, cuenta.n));
    }
  }
}
function danaAuto(W, casa, x, propio) {
  const cuenta = W.a[casa];
  if (!cuenta.dur.auto) return 0;
  cuenta.da = (cuenta.da || 0) + x;
  if (propio && seguroDelAuto(W, cuenta) === 2) pagaElSeguro(W, casa, x * 0.92, 'Auto de ' + cuenta.n);
  return x;
} // la franquicia queda a cargo del dueño
function danaCasa(W, casa, x) {
  const cuenta = W.a[casa];
  if (cuenta.lot) return 0;
  cuenta.dc = (cuenta.dc || 0) + x;
  if (homeS(W, cuenta)) pagaElSeguro(W, casa, x * 0.92, 'Casa de ' + cuenta.n);
  return x;
}
function danaEmpresa(W, empresa, x, motivo) {
  const cuenta = W.a[empresa];
  if (cuenta.shut) return 0;
  if (cuenta.asg !== false && empresa !== PAPEL.seguros) pagaElSeguro(W, empresa, x * 0.85, motivo || cuenta.n);
  const y = pagaA(W, empresa, ganadorDeLaObra(W), reunePlata(W, empresa, x), 'Arreglos por daños', motivo);
  cuenta.maq = Math.max(0.6, cuenta.maq * (1 - (0.5 * (x - y)) / Math.max(1, cuenta.costM)));
  return x;
}
const precioDeUsado = (W, cuenta) =>
  ((precioDelDurable(W, 'auto') * 0.75 * (cuenta.dur.auto || 0)) / DURABLES.auto[2]) * (cuenta.da > 1 ? 0.6 : 1);
function vendeAuto(W, casa) {
  // a otro hogar del pueblo que no tenga y pueda pagarlo al contado
  const cuenta = W.a[casa],
    precio = precioDeUsado(W, cuenta);
  if (!cuenta.dur.auto) return false;
  const compradores = hogaresHabitados(W)
    .filter(
      otra =>
        otra !== casa &&
        !W.a[otra].dur.auto &&
        W.a[otra].dep > precio + (W.a[otra].fijo || 400) * 0.8 &&
        deCasa(W, otra).some(q => q.age >= 18 && q.age < 80)
    )
    .sort((x, y) => W.a[y].dep - W.a[x].dep);
  if (!compradores.length) return false;
  const compradora = compradores[0];
  pagaA(W, compradora, casa, precio, 'Venta de un auto usado');
  Object.assign(W.a[compradora].dur, { auto: cuenta.dur.auto });
  W.a[compradora].da = cuenta.da || 0;
  delete cuenta.dur.auto;
  cuenta.da = 0;
  cuenta.cb = null;
  anotaNovedad(W, casa, `${cuenta.n} le vendió el auto usado a ${W.a[compradora].n}.`, 'regla');
  return true;
}
function pierdeElAuto(W, casa, motivo) {
  // se queda sin auto; se lo paga el seguro si era contra todo. Devuelve qué seguro tenía
  const cuenta = W.a[casa],
    valor = precioDeUsado(W, cuenta) / 0.75,
    seguro = seguroDelAuto(W, cuenta);
  delete cuenta.dur.auto;
  cuenta.da = 0;
  if (seguro === 2) pagaElSeguro(W, casa, valor, motivo);
  return seguro;
}
function pagaUnChoque(W, casa, otra, gravedad) {
  // los arreglos del auto propio y del otro, si lo hay. gravedad: 0 un raspón … 1 destrucción total. Devuelve qué seguro tenía
  const valor = precioDelDurable(W, 'auto'),
    seguro = seguroDelAuto(W, W.a[casa]);
  if (gravedad > 0.95) pierdeElAuto(W, casa, 'Destrucción total');
  else danaAuto(W, casa, valor * (0.05 + 0.45 * gravedad * gravedad), 1);
  if (!otra) return seguro;
  const arreglo = valor * (0.04 + 0.3 * gravedad * gravedad);
  danaAuto(W, otra, arreglo);
  if (seguro) pagaElSeguro(W, otra, arreglo, 'Daño a terceros');
  else pagaA(W, casa, otra, reunePlata(W, casa, arreglo), 'Daños del choque');
  return seguro;
}

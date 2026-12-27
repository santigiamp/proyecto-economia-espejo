/* Economía Espejo · El criterio con que gasta cada persona. Lo que hace la casa sale de todos los que viven ahí; quien no dijo nada sigue la regla de siempre. */
'use strict';

// Lo que una casa sabe de sí misma y puede poner como condición: [cómo se le explica, cuenta, mínimo, máximo]
const MIRA = {
  guardado: ['cuántos meses de sus gastos tiene guardados', (W, cuenta) => saldo(W, cuenta.id) / Math.max(1, cuenta.fijo || 400), 0, 60],
  entra: [
    'cuánto por ciento más o menos entra que de costumbre',
    (W, cuenta) => (cuenta.y / Math.max(1, cuenta.y12 || cuenta.y) - 1) * 100,
    -90,
    200
  ],
  precios: ['cuánto por ciento por mes siente que suben los precios', (W, cuenta) => cuenta.piE * 100, -5, 50],
  banco: [
    'cuántos puntos por mes paga el banco por encima de lo que siente que suben los precios',
    (W, cuenta) => (tasaDeposito(W, cuenta.bank) - cuenta.piE) * 100,
    -20,
    20
  ],
  deuda: ['cuántos meses de sus gastos debe', (W, cuenta) => mide(W, cuenta.id, 'deuda') / Math.max(1, cuenta.fijo || 400), 0, 120],
  buscan: ['cuántas personas de la casa buscan trabajo', (W, cuenta) => mide(W, cuenta.id, 'desocupados'), 0, 6]
};
const tieneCri = persona => persona.age >= 13,
  deLaCasa = (W, casa) => deCasa(W, casa).filter(p => tieneCri(p)); // desde los 13 opina sobre cuánto se gasta
function limpiaGasto(W, casa, dicho) {
  // deja pasar solo lo que el motor sabe cumplir
  if (!dicho || typeof dicho !== 'object') return null;
  const gasta = numeroEntre(dicho.de100, 30, 130);
  if (gasta === undefined) return null;
  const ahorros = numeroEntre(dicho.ahorros, 0, 30),
    criterio = { g: gasta, u: ahorros === undefined ? RIGE.usa : ahorros, si: [] };
  for (const condicion of enLista(dicho.si).slice(0, 3)) {
    const mirada = condicion && Object.hasOwn(MIRA, condicion.m) && MIRA[condicion.m],
      x = mirada && numeroEntre(condicion.x, mirada[2], mirada[3]),
      y = mirada && numeroEntre(condicion.de100, 30, 130),
      ahorrosSi = mirada && numeroEntre(condicion.ahorros, 0, 30);
    if (!mirada || x === undefined || y === undefined) continue;
    criterio.si.push({ m: condicion.m, o: condicion.o === '<' ? '<' : '>', x, g: y, u: ahorrosSi === undefined ? criterio.u : ahorrosSi });
  }
  const fiestas = numeroEntre(dicho.fiestas, 0, 250);
  if (fiestas !== undefined) criterio.f = fiestas;
  criterio.b = [reglaPara(W, 'mpc', casa), reglaPara(W, 'expe', casa)];
  criterio.d = W.day;
  return criterio;
}
const rigeHoy = (W, cuenta, criterio) =>
  criterio.si.find(condicion => {
    const visto = MIRA[condicion.m][1](W, cuenta);
    return condicion.o === '<' ? visto < condicion.x : visto > condicion.x;
  }) || criterio; // vale la primera condición que se cumple
const deSiempre = (W, cuenta) => gastoComun(W, cuenta, Ficha.gasto(W, cuenta.id));
function gastaP(W, cuenta, persona) {
  // qué parte de lo que entra y de lo guardado gastaría esa persona. Si quien juega mueve la regla después, el criterio se corre lo mismo
  const criterio = persona.cri;
  if (!criterio) return [deSiempre(W, cuenta), RIGE.usa / 100];
  const vale = rigeHoy(W, cuenta, criterio);
  return [
    acotaEntre(
      (vale.g + reglaPara(W, 'mpc', cuenta.id) - criterio.b[0]) / 100 + (0.15 * (reglaPara(W, 'expe', cuenta.id) - criterio.b[1])) / 100,
      0.3,
      1.3
    ),
    vale.u / 100
  ];
}
function gastaYGuarda(W, cuenta) {
  // lo que hace la casa sale de lo que quiere cada uno de los que viven ahí
  const opinan = W.cri ? deLaCasa(W, cuenta.id) : [],
    pesoTotal = sumaDe(opinan.map(peso));
  if (!opinan.some(p => p.cri)) return [deSiempre(W, cuenta), RIGE.usa / 100];
  let gasta = 0,
    ahorros = 0;
  for (const persona of opinan) {
    const z = gastaP(W, cuenta, persona),
      parte = peso(persona) / pesoTotal;
    gasta += z[0] * parte;
    ahorros += z[1] * parte;
  }
  return [gasta, ahorros];
}
function cambiaSuCriterioDeGasto(W, id, pedido, cambios) {
  const cuenta = W.a[id];
  if (pedido.gasto && cuenta.k === 'hogar') {
    const gastoAntes = gastaTot(cuenta, gastoDe(W, cuenta));
    for (const persona of deLaCasa(W, id)) {
      const criterio = limpiaGasto(W, id, pedido.gasto);
      if (criterio) {
        persona.cri = criterio;
        W.cri = 1;
      }
    }
    const gastoAhora = gastaTot(cuenta, gastoDe(W, cuenta));
    if (Math.abs(gastoAhora - gastoAntes) >= 0.5) cambios.push(['Cuánto gasta', gastoAntes, gastoAhora, 'gto']);
  }
}

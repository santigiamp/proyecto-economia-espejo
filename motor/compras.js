/* Economía Espejo · Cómo gasta un hogar: presupuesto, súper, compras grandes y trueque. */
'use strict';

const precioDelDurable = (W, bien) => DURABLES[bien][1] * W.px[PAPEL.electro]; // precio de hoy en la vidriera
function compraEquiposAfuera(W, x) {
  const electricidad = precioDeLoElectronico(W),
    costo = ((x / (1 + W.r.iva / 100)) * 0.6 * electricidad) / (0.3 + 0.7 * electricidad),
    y = pagaA(W, PAPEL.electro, 'ext', dolaresParaImportar(W, Math.min(costo, W.a[PAPEL.electro].dep)), 'Importación de equipos');
  W.imp += y;
  cobraImpuesto(W, PAPEL.electro, Math.min((y * W.r.ara) / 100, W.a[PAPEL.electro].dep), 'Arancel');
} // el local repone lo que vendió
function compraDurable(W, casa, bien) {
  // compra a mano: con lo que tiene y, si no le alcanza, en cuotas
  const cuenta = W.a[casa];
  if (!cuenta || !cuenta.np || cuenta.dur[bien]) return false;
  const precio = precioDelDurable(W, bien);
  if (!hay(W, PAPEL.electro) && dolaresDisponibles(W, precio) < precio * 0.95) return false;
  /* habría que traerlo de afuera y no hay dólares */ if (
    cuenta.dep - precio < cuenta.y * 0.4 &&
    (cupoDeTarjeta(W, cuenta) >= precio ? pagaConTarjeta(W, casa, precio) : pideAlBanco(W, casa, precio)) < precio * 0.95 &&
    cuenta.dep < precio
  )
    return false;
  const x = vendeAlHogar(W, casa, PAPEL.electro, Math.min(precio, cuenta.dep), 'Compra de ' + DURABLES[bien][0].toLowerCase());
  compraEquiposAfuera(W, x);
  cuenta.dur[bien] = DURABLES[bien][2];
  if (bien === 'auto') cuenta.da = 0;
  anotaNovedad(
    W,
    casa,
    `${cuenta.n} compró ${bien === 'auto' ? 'un auto' : bien === 'hela' ? 'una heladera nueva' : 'una computadora con internet'}.`,
    'bien'
  );
  return true;
}
const quierePc = (W, casa) => casa === FIJA || !conectan(W, casa) || fija(W, 'pc' + casa) < FIJO.pcs;
function compraGrandeDelMes(W, casa) {
  // una compra grande por mes, si la puede pagar
  if (W.r.tru && tiraDado(W, 'tru' + casa) > chanceDeTrueque(W, casa) * 0.5) return;
  if (conMeta(W, W.a[casa]) && W.a[casa].dur.hela) return;
  const cuenta = W.a[casa],
    gastoFijo = cuenta.fijo || 1e9;
  if ((esNacional(W) && W.a.bc.usd < W.usd0 * 0.2) || W.r.aut < 20) return;
  for (const bien of ['hela', 'compu', 'auto']) {
    if (cuenta.dur[bien]) continue;
    if (bien === 'compu' && (!quierePc(W, casa) || !deCasa(W, casa).some(p => p.t !== 'jubilado'))) continue;
    const precio = precioDelDurable(W, bien),
      holgada = cuenta.y > gastoFijo * (bien === 'auto' ? 3.2 : bien === 'compu' ? 1.8 : 1.5);
    if (!hay(W, PAPEL.electro) && dolaresDisponibles(W, precio) < precio * 0.95) continue;
    if (cuenta.dep - precio < cuenta.y * (bien === 'auto' ? 1.6 : 0.8)) {
      if (
        !holgada ||
        reglaPara(W, 'expe', casa) < -40 ||
        cuenta.loan > cuenta.y * 0.5 ||
        precio > cuenta.y * 1.7 ||
        (cupoDeTarjeta(W, cuenta) >= precio ? pagaConTarjeta(W, casa, precio) : pideAlBanco(W, casa, precio)) < precio * 0.95
      )
        continue;
    } // si no le alcanza, en cuotas
    const x = vendeAlHogar(W, casa, PAPEL.electro, Math.min(precio, cuenta.dep), 'Compra de ' + DURABLES[bien][0].toLowerCase());
    compraEquiposAfuera(W, x);
    cuenta.dur[bien] = DURABLES[bien][2];
    if (bien !== 'hela')
      anotaNovedad(W, casa, `${cuenta.n} compró ${bien === 'auto' ? 'un auto' : 'una computadora con internet'}.`, 'bien');
    return;
  }
}
// Información local: cada actor decide con lo que ve. Los promedios (W.cpi, W.wi) son solo estadística
// oficial: los usan el Estado para actualizar montos y los contratos de alquiler, nadie más.
function subaDeSueldos(W, id) {
  const empleados = empleadosDe(W, id);
  if (empleados.length) W.a[id].oi = sumaDe(empleados.map(p => p.w / p.b)) / empleados.length;
  return W.a[id].oi || 1;
} // cuánto subieron MIS sueldos
const canastaRecordada = cuenta => sumaDe(PRODUCTOS_DEL_PUEBLO.map((g, i) => consumoMensual(cuenta, i) * cuenta.mem[i])); // mi canasta, a los precios que recuerdo
const encarecimiento = cuenta =>
  canastaRecordada(cuenta) / Math.max(0.01, sumaDe(PRODUCTOS_DEL_PUEBLO.map((g, i) => consumoMensual(cuenta, i) * g.p))); // cuánto se encareció para mí
const seRompeLaHeladera = W => {
  for (const casa of hogares(W)) W.a[casa].ah = W.a[casa].dur.hela ? 1 - W.r.s_hel / 100 : 1;
};
function miraPrecios(W, id) {
  // en el súper: actualiza la memoria de precios y la inflación que percibe
  const cuenta = W.a[id],
    antes = canastaRecordada(cuenta);
  cuenta.mem = W.ps.slice();
  const ahora = canastaRecordada(cuenta),
    suba = ahora / antes - 1;
  cuenta.piW += ((suba * 30) / 7 - cuenta.piW) * 0.35;
  cuenta.piE += ((cuenta.piW - cuenta.piE) * W.r.s_mem) / 100;
  const casas = hogaresHabitados(W),
    vecino = casas[Math.floor(tiraDado(W, 'charla' + id) * (casas.length - 0.01))];
  if (vecino !== id) cuenta.piE += ((W.a[vecino].piE - cuenta.piE) * W.r.s_cha) / 100; // charla con un vecino
}
const canastaBasica = W => sumaDe(PRODUCTOS_DEL_PUEBLO.map((g, i) => g.q * W.ps[i])); // canasta por adulto
const alquilerComun = W => W.r.alq * W.alqIdx;
const alquilerDe = (W, cuenta) => (cuenta.alq ? alquilerComun(W) * cuenta.am : 0);
const gastoPorFrio = W => 1 + ((0.35 * W.r.s_est) / 100) * ondaAnual(fechaDelDia(W.day).m, 6) + (W.shock.helada ? 0.2 : 0);
const costoDeTelefono = (W, cuenta) =>
    hay(W, PAPEL.telefonia) ? (4.5 * Math.min(4, conectan(W, cuenta.id)) + (cuenta.dur.compu ? 12 : 0)) * W.px[PAPEL.telefonia] : 0,
  costoDePrepago = (W, cuenta) => (hay(W, PAPEL.clinica) ? 48 * cuenta.np * W.px[PAPEL.clinica] : 0); // lo que nadie ofrece no entra en las cuentas de la casa
const digi = (W, cuenta) => (cuenta.net ? (11 * W.tc) / TC0 : 0),
  poliza = (W, cuenta) => carQ(W, cuenta) + homeQ(W, cuenta);
const pasajerosDe = (W, casa) =>
  autoAnda(W.a[casa]) || !hay(W, PAPEL.colectivo) ? 0 : deCasa(W, casa).filter(p => p.job || (p.t === 'menor' && p.age >= 12)).length;
const GUSTOS_DE_LA_CASA = ['rop', 'bar', 'tec', 'obr', 'via'],
  gustoDeLaCasa = (W, cuenta, gusto) => ((cuenta.gus ? cuenta.gus[gusto] : 1) * reglaPara(W, 'p_' + gusto, cuenta.id)) / 100; // el gusto propio de cada hogar por la regla que se haya tocado
const lleno = (x, canasta) => {
  const corte = 1.3 * canasta,
    margen = (FIJO.mesa - 1.3) * canasta;
  return x <= corte ? x : corte + margen * (1 - Math.exp(-(x - corte) / margen));
}; // hasta un tercio más que la canasta se gasta todo; de ahí en más cada vez menos, sin pasar el tope
function gastosFijos(W, cuenta) {
  // lo que se le va a la casa antes de elegir en qué gastar
  return (
    alquilerDe(W, cuenta) +
    facturas(W, cuenta) +
    (autoAnda(cuenta) ? 5 : 0) * W.pf +
    costoDeTelefono(W, cuenta) +
    (cuenta.prep ? costoDePrepago(W, cuenta) : 0) +
    digi(W, cuenta) +
    poliza(W, cuenta) +
    pasajerosDe(W, cuenta.id) * 26 * W.px[PAPEL.colectivo] * (1 - W.r.bol / 100) +
    (cuenta.y * reglaPara(W, 'vic', cuenta.id)) / 100 +
    sumaDe(preguntas.gastosPropios(W, cuenta.id).map(gasto => gasto[0])) +
    gastoEnCuidados(W, cuenta.id)
  );
}
function presupuestoDeCasa(W, cuenta) {
  // plan mensual de gasto del hogar
  const [delIngreso, delAhorro] = gastoDe(W, cuenta); // con el criterio de cada uno, o la regla de siempre
  const total = (delIngreso * cuenta.y + delAhorro * (cuenta.dep + (cuenta.cash || 0))) * (cuenta.fre ? 0.72 : 1);
  const fijos = gastosFijos(W, cuenta);
  const canasta = canastaRecordada(cuenta),
    libre = total - fijos,
    extra = Math.max(0, libre - canasta);
  const cambioReal = ((W.tc / TC0) * (1 + W.r.ara / 100)) / 1.1 / encarecimiento(cuenta);
  const atraccion = Math.pow(cambioReal, -0.8),
    importados = extra * acotaEntre(0.03 * atraccion, 0.005, 0.2),
    ajuste =
      1 /
      Math.max(
        1,
        (0.085 * gustoDeLaCasa(W, cuenta, 'tec') +
          0.12 * gustoDeLaCasa(W, cuenta, 'rop') +
          0.14 * gustoDeLaCasa(W, cuenta, 'bar') +
          0.09 * gustoDeLaCasa(W, cuenta, 'obr')) /
          0.62
      ),
    tec = extra * acotaEntre(0.051 * atraccion, 0.01, 0.3) * gustoDeLaCasa(W, cuenta, 'tec') * ajuste,
    rop = (Math.min(24 * cuenta.ae * W.px[PAPEL.ropa], extra * 0.45) + extra * 0.05) * gustoDeLaCasa(W, cuenta, 'rop') * ajuste,
    bar = extra * 0.14 * gustoDeLaCasa(W, cuenta, 'bar') * ajuste,
    obr = extra * 0.09 * gustoDeLaCasa(W, cuenta, 'obr') * ajuste,
    pel = Math.min(canasta * 0.12, extra * 0.1),
    lim = extra * (extra > canasta * 0.8 ? 0.09 : 0),
    tal = cuenta.dur.auto ? 10 * W.px[PAPEL.taller] : 0,
    aparte = importados + tec + rop + bar + obr + pel + lim + tal;
  const quiere = Math.max(libre - aparte, Math.min(canasta, cuenta.y * 0.95 - fijos + cuenta.dep * 0.5), 0),
    mesaPlan = lleno(quiere, canasta),
    sobra = quiere - mesaPlan,
    gustos = importados + tec + rop + bar + obr,
    estira = gustos ? 1 + (sobra * FIJO.otr) / gustos : 1; // en la mesa entra hasta un punto: de lo que sobra, una parte se va en otras cosas y el resto queda guardado
  return {
    total,
    bas: canasta,
    out: aparte + gustos * (estira - 1),
    ext: importados * estira,
    tec: tec * estira,
    rop: rop * estira,
    bar: bar * estira,
    obr: obr * estira,
    pel,
    lim,
    tal,
    extra,
    food: mesaPlan,
    queda: sobra - gustos * (estira - 1)
  };
}

// ───────── la despensa ─────────
const falta = (W, id) => {
  const ausentes = deCasa(W, id).filter(preguntas.estaDeViaje).length;
  return 1 - (0.8 * ausentes) / Math.max(1, W.a[id].np);
}; // cuánto se come en la casa si parte de la familia está de viaje
function despensa(W, id, dias = 7) {
  const cuenta = W.a[id];
  cuenta.rit = PRODUCTOS_DEL_PUEBLO.map((g, i) => consumoMensual(cuenta, i) / 30);
  cuenta.al = cuenta.rit.map(x => x * dias);
} // d: días que faltan para la próxima compra
// ───────── la vaca de la casa: la tienen algunas familias que trabajan en el campo. Da leche para la mesa y lo que sobra se vende ─────────
const LECHE = PRODUCTOS_DEL_PUEBLO.findIndex(g => g[0] === 'Leche' || g.n === 'Leche');
function vacas(W, casas, mes) {
  // la leche entra todos los días; una vez por semana se vende la que sobró y se paga el forraje
  for (const casa of casas) {
    const cuenta = W.a[casa];
    if (!cuenta.vaca || !cuenta.al) continue;
    cuenta.lech = (cuenta.lech || 0) + 9;
    const faltaLeche = Math.max(0, (cuenta.rit ? cuenta.rit[LECHE] : 1) * 3 - cuenta.al[LECHE]),
      x = Math.min(faltaLeche, cuenta.lech);
    cuenta.al[LECHE] += x;
    cuenta.lech -= x;
    if (W.day % 7 === 3 && cuenta.lech > 1) {
      const elSuper = W.a[PAPEL.super],
        y = pagaA(W, PAPEL.super, casa, Math.min(cuenta.lech * W.ps[LECHE] * 0.55, elSuper.dep * 0.1), 'Leche de su vaca');
      if (y) elSuper.st[LECHE] += cuenta.lech * 0.9;
      cuenta.lech = 0;
      pagaA(W, casa, PAPEL.cooperativa, Math.min(y * 0.25, cuenta.dep), 'Forraje');
    }
  }
  if (mes)
    for (const casa of casas) {
      const cuenta = W.a[casa],
        precio = precioPorCabeza(W) * 1.3;
      if (
        cuenta.tuvo &&
        !cuenta.vaca &&
        cuenta.dep > 1.5 * (cuenta.fijo || 400) + precio &&
        alcanzaA(W, casa, PAPEL.cooperativa, precio) >= precio * 0.95
      ) {
        pagaA(W, casa, PAPEL.cooperativa, precio, 'Compra de una vaca');
        W.herd[PAPEL.cooperativa] = Math.max(0, W.herd[PAPEL.cooperativa] - 1);
        cuenta.vaca = 1;
        anotaNovedad(W, casa, `${cuenta.n} compró otra vaca.`, 'bien');
      }
    }
}
function muereVaca(W, casa) {
  const cuenta = W.a[casa];
  if (!cuenta.vaca) return false;
  cuenta.vaca = 0;
  cuenta.tuvo = 1;
  anotaNovedad(W, casa, `Se murió la vaca de ${cuenta.n}.`, 'mal');
  return true;
}
function comer(W) {
  // cada día se gasta un poco de lo que hay en la casa; lo que se terminó, falta hasta la compra siguiente
  for (const casa of hogares(W)) {
    const cuenta = W.a[casa];
    if (!cuenta.np || !cuenta.al) continue;
    const parte = falta(W, casa);
    cuenta.al = cuenta.al.map((x, i) => Math.max(0, x - cuenta.rit[i] * parte));
  }
}
const diasDe = (cuenta, i) => (cuenta.rit && cuenta.rit[i] > 1e-6 ? cuenta.al[i] / cuenta.rit[i] : 0); // para cuántos días alcanza lo que hay de ese producto
const vencida = (W, estante, i) => !!W.he && W.he.g.includes(i) && !(estante && estante.d && estante.d[i]); // pensaba llevar de más por una oferta que ya no está
// ───────── decisiones diarias ─────────
function montoParaElSuper(W, id, cuenta, plan, semana, ausentes) {
  return (
    plan.food *
    semana *
    (0.5 + 0.5 * chanceDeTrueque(W, id)) *
    (1 - (0.8 * ausentes) / cuenta.np) *
    preguntas.comeDeMas(W, cuenta) *
    (cuenta.aco > 30 ? 1.7 : 1) *
    consumoElegido(W, id, PAPEL.super)
  );
}
function listaDeCompras(W, cuenta, monto, semana, estante) {
  // cuánto querría llevar de cada producto, según los precios que encuentra
  const ratio = acotaEntre(monto / Math.max(0.01, canastaRecordada(cuenta) * semana), 0.2, 6),
    encarecio = encarecimiento(cuenta),
    pedidos = PRODUCTOS_DEL_PUEBLO.map(
      (producto, i) =>
        consumoMensual(cuenta, i) *
        semana *
        Math.pow(ratio, producto.el) *
        Math.pow((estante ? estante.p[i] : W.ps[i]) / producto.p / encarecio, -0.4)
    );
  if (estante)
    pedidos.forEach((x, i) => {
      if (!estante.mx[i]) pedidos[i] = 0;
    });
  preguntas.cambiaSuLista(W, cuenta, pedidos);
  return pedidos;
}
function llenaElChango(W, id, cuenta, pedidos, monto, estante, sobrante, ojo) {
  // toma de la góndola lo que hay, lo guarda en la despensa y devuelve cuánto sale
  const elSuper = W.a[PAPEL.super],
    haySuper = hay(W, PAPEL.super),
    comen = falta(W, id),
    sirve = haySuper ? andaHoy(W, PAPEL.super) : 1,
    escala = monto / Math.max(0.01, sumaDe(pedidos.map((x, i) => x * (estante ? estante.p[i] : W.ps[i])))),
    compra = { total: 0, impuesto: 0, subsidio: 0, detalle: [], traidos: [] };
  pedidos.forEach((cantidad, i) => {
    cantidad *= escala;
    if (estante) cantidad = Math.min(cantidad, estante.mx[i]);
    const quedaba = cuenta.al[i],
      consumoPlan = cantidad / (cuenta.aco > 30 ? 1.7 : 1);
    if (!(cuenta.aco > 30)) cantidad = Math.max(0, cantidad - quedaba); // lo que sobró en casa no se vuelve a comprar
    const precio = W.ps[i] * (estante && estante.d ? 1 - estante.d[i] : 1);
    if (cuenta.ll && cuenta.ll[i] && !vencida(W, estante, i)) {
      const precioEstante = estante ? estante.p[i] : W.ps[i],
        llevaDeMas = Math.min(cuenta.ll[i], sobrante / (precioEstante || 1));
      cantidad += llevaDeMas;
      sobrante -= llevaDeMas * precioEstante;
    }
    W.dayDem[i] += cantidad;
    const llega = haySuper ? Math.min(cantidad * sirve, elSuper.st[i]) : cantidad;
    if (llega < cantidad * 0.8) W.miss[i]++;
    if (haySuper) elSuper.st[i] -= llega;
    else compra.traidos.push([i, llega]);
    W.sale[i] += llega;
    compra.total += llega * precio;
    if (estante) {
      compra.impuesto += llega * precio * estante.t[i];
      compra.subsidio += llega * precio * estante.s[i];
    }
    if (ojo && ojo.g.includes(i)) ojo.q[ojo.g.indexOf(i)] += llega;
    cuenta.al[i] = quedaba + llega;
    cuenta.rit[i] = consumoPlan / 7 / comen;
    if (llega > 0.005) compra.detalle.push([i, +llega.toFixed(2), +precio.toFixed(2)]);
  });
  return compra;
}
function compraAfuera(W, id, cuenta, compra) {
  // sin quien venda comida en el pueblo, se compra afuera: llega lo que se pudo pagar
  const y = pagaA(W, id, PAPEL.super, compra.total, 'Comida comprada afuera', compra.detalle),
    pagado = compra.total > 0 ? y / compra.total : 0;
  if (pagado < 0.999)
    for (const [i, llego] of compra.traidos) {
      cuenta.al[i] -= llego * (1 - pagado);
      W.sale[i] -= llego * (1 - pagado);
    }
  compra.total = y;
}
function parteCubierta(cuenta, semana) {
  // cuánto de lo que la casa come hasta la compra que viene quedó en la despensa, pesando cada producto por lo que vale
  let cubierto = 0,
    pesoTotal = 0;
  PRODUCTOS_DEL_PUEBLO.forEach((producto, i) => {
    const necesita = consumoMensual(cuenta, i);
    if (necesita) {
      const pesa = necesita * PRODUCTOS_DEL_PUEBLO[i].p;
      pesoTotal += pesa;
      cubierto += pesa * Math.min(1, cuenta.al[i] / (necesita * semana * 0.85));
    }
  });
  return cubierto / pesoTotal;
}
function pagaLaCompra(W, id, compra) {
  const haySuper = hay(W, PAPEL.super),
    { total, impuesto, subsidio, detalle } = compra;
  if (haySuper) pagaA(W, id, PAPEL.super, total - subsidio, 'Compra en el súper', detalle);
  if (subsidio) pagaElEstado(W, PAPEL.super, subsidio, 'Subsidio a los productos');
  if (impuesto) pagaA(W, id, 'gob', impuesto, 'Impuesto a los productos');
  if (haySuper) W.a[PAPEL.super].iva += (total * W.r.iva) / (100 + W.r.iva);
  W.cons += total;
  W.conS = (W.conS || 0) + total;
  W.volS += sumaDe(detalle.map(d => d[1] * PRODUCTOS_DEL_PUEBLO[d[0]].p));
}
function compraEnElSuper(W, id) {
  const ausentes = deCasa(W, id).filter(preguntas.estaDeViaje).length;
  if (ausentes && ausentes === W.a[id].np) return; // no hay nadie en casa
  const cuenta = W.a[id],
    haySuper = hay(W, PAPEL.super),
    plan = presupuestoDeCasa(W, cuenta),
    semana = (7 / 30) * (1 + 0.06 * azarFijo(W, id));
  if (cuenta.cash && cuenta.dep < plan.food * semana * 1.2) guardaBilletesEnCasa(W, id, cuenta.dep - plan.food * semana * 1.2);
  let monto = montoParaElSuper(W, id, cuenta, plan, semana, ausentes);
  if (!cuenta.al) despensa(W, id, 0);
  const minimo = plan.bas * semana;
  if (cuenta.dep < Math.min(monto, minimo)) {
    const faltaPlata = minimo - cuenta.dep;
    if (pagaConTarjeta(W, id, faltaPlata) < faltaPlata * 0.95) pideAlBanco(W, id, Math.max(0, minimo - cuenta.dep));
  }
  let delClub = 0;
  if (cuenta.club) {
    delClub = Math.min(monto * 0.7, cuenta.club * 0.7);
    monto -= delClub;
    cuenta.club *= 0.5;
  }
  monto = Math.min(monto, Math.min(cuenta.dep * 1.9, cuenta.dep + (cuenta.qb || 0) * W.qv) * 0.9);
  if (monto < 1) {
    cuenta.cov = cuenta.cov * 0.7;
    return;
  }
  miraPrecios(W, id); // llega con un plan hecho a precios viejos y recién ahí ve los nuevos
  const estante = haySuper ? gondola(W, id) : null,
    pedidos = listaDeCompras(W, cuenta, monto, semana, estante),
    hechoDeHoy = hechoHoy(W),
    ojo = W.ojo && W.day <= W.ojo.d1 ? W.ojo : null,
    sobrante = Math.max(0, cuenta.dep * 0.95 - monto);
  preguntas.vioLaGondola(W, id);
  const compra = llenaElChango(W, id, cuenta, pedidos, monto, estante, sobrante, ojo);
  if (!haySuper) compraAfuera(W, id, cuenta, compra);
  const cubierta = parteCubierta(cuenta, semana);
  pagaLaCompra(W, id, compra);
  if (ojo) {
    ojo.x += compra.total;
    ojo.h[id] = (ojo.h[id] || 0) + 1;
  }
  if (hechoDeHoy) hechoDeHoy.van.push([W.day, id, +compra.total.toFixed(2), cuenta.fu ? 1 : 0]);
  delete cuenta.fu;
  delete cuenta.ll;
  cuenta.cov = cuenta.cov * 0.5 + Math.max(cubierta, Math.min(1, cubierta + delClub / Math.max(1, minimo))) * 0.5;
}
// Club de trueque: lo que sabe hacer cada uno
const HAZ0 = ['ropa arreglada', 'pan casero', 'tejidos', 'dulces', 'tortas', 'juguetes'];
const loQueSabeHacer = (W, casa) => {
  const persona = deCasa(W, casa)
    .filter(p => p.age >= 18)
    .sort((x, y) => (y.t === 'activo') - (x.t === 'activo'))[0];
  if (!persona) return HAZ0[0];
  const empleo = persona.job && place(persona),
    z = empleo && HAZ.find(z => z[0].test(empleo));
  return z && azarFijo(W, 'haz' + persona.id) > -0.5 ? z[1] : HAZ0[Math.floor(((azarFijo(W, 'hz' + persona.id) + 1) / 2) * 5.99)];
};
function club(W, casas) {
  const socios = [];
  for (const casa of casas) {
    const cuenta = W.a[casa],
      adultos = quedan(W, casa).filter(p => p.age >= 18 && !preguntas.estaEnfermo(p)),
      parados = adultos.filter(p => !p.job && p.t !== 'jubilado').length;
    if (!adultos.length || !(W.r.tru || parados || cuenta.cov < 0.97 || cuenta.dep < 0.5 * (cuenta.fijo || 400) || cuenta.cr > 5)) continue;
    const necesita = (faltanteDeComida(W, casa) * 7) / 30 + (0.3 * (cuenta.fijo || 400) * 7) / 30;
    socios.push({
      h: casa,
      a: cuenta,
      o: (parados * 30 + (adultos.length - parados) * 9) * W.gIdx,
      n: necesita,
      g: 0,
      s: loQueSabeHacer(W, casa)
    });
  }
  let volumen = 0;
  const cambios = [],
    trueca = (x, y, cantidad, conCredito) => {
      x.o -= cantidad;
      y.n -= cantidad;
      y.g += cantidad;
      volumen += cantidad;
      if (conCredito) {
        x.a.cr = (x.a.cr || 0) + cantidad;
        y.a.cr = (y.a.cr || 0) - cantidad;
      }
    };
  socios.sort((x, y) => tiraDado(W, 'cl' + x.h) - tiraDado(W, 'cl' + y.h));
  for (let i = 0; i < socios.length; i++)
    for (let j = i + 1; j < socios.length; j++) {
      const x = socios[i],
        y = socios[j],
        cantidad = Math.min(x.o, y.o, x.n, y.n, 40 * W.gIdx);
      if (x.s === y.s || cantidad < 3 || tiraDado(W, 'cb' + x.h + y.h) > 0.5) continue;
      trueca(x, y, cantidad);
      trueca(y, x, cantidad);
      cambios.push({ f: x.h, t: y.h, x: cantidad, n: `${x.s} por ${y.s}` });
    }
  for (const y of socios)
    for (const x of socios) {
      const cantidad = Math.min(x.o, y.n, (y.a.cr || 0) + 60 * W.gIdx, 30 * W.gIdx);
      if (x === y || x.s === y.s || cantidad < 3 || tiraDado(W, 'cc' + x.h + y.h) > 0.4) continue;
      trueca(x, y, cantidad, 1);
      cambios.push({ f: x.h, t: y.h, x: cantidad, n: `${x.s} a cambio de créditos` });
    }
  for (const x of socios) {
    x.a.club = x.g;
    if (x.a.cov < 1) x.a.cov += (1 - x.a.cov) * Math.min(1, x.g / Math.max(1, (faltanteDeComida(W, x.h) * 7) / 30)) * 0.6;
  }
  W.club.n = socios.length;
  W.club.vol = W.club.vol * 0.75 + volumen;
  if (cambios.length) W.club.l = cambios.slice(0, 12).map(l => ({ ...l, d: W.day }));
  if (W.log)
    for (const cambio of cambios.slice(0, 4)) {
      const pase = { d: W.day, f: cambio.f, t: cambio.t, x: cambio.x, k: 'Cambio en el club de trueque' };
      W.tx.push({ ...pase, det: cambio.n });
      W.ev.push({ ...pase, n: cambio.n });
    }
}
// ───── las plantas de la casa ─────
const deFabrica = (W, casa) => {
    const nivel = W.a[casa].niv;
    return nivel === 'villa' ? 0 : nivel === 'country' ? 2 : 1;
  },
  macetas = (W, casa) => deFabrica(W, casa) + (W.a[casa].mac || 0),
  MACMAX = 4; // con cuántas plantas se arma cada casa, más las que compraron
const PLANTA = 4.3; // una planta en maceta, unos $15.000: estimado
function compraPlanta(W, casa, cuantas) {
  // la paga en Ropa y hogar; devuelve cuántas pudo comprar
  const cuenta = W.a[casa],
    tienda = cuenta && cuenta.np ? negocio(W, PAPEL.ropa, casa) : PAPEL.ropa;
  if (!cuenta || !cuenta.np || W.a[tienda].shut) return 0;
  const precio = PLANTA * W.px[tienda],
    compra = Math.min(Math.round(cuantas), MACMAX - macetas(W, casa), Math.floor((cuenta.dep * 0.2) / precio));
  if (!(compra > 0)) return 0;
  const y = pagaA(W, casa, tienda, compra * precio, 'Plantas y macetas');
  if (y < compra * precio * 0.99) return 0;
  W.cons += y;
  W.a[tienda].iva += (y * W.r.iva) / (100 + W.r.iva);
  cuenta.mac = (cuenta.mac || 0) + compra;
  return compra;
}

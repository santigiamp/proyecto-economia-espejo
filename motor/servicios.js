/* Economía Espejo · Luz, agua y gas, y la regla que decide si un faltante se ajusta por precio o por cantidad. */
'use strict';

// ───────── luz, agua y gas ─────────
const UTIL = ['luz', 'agua', 'gas'],
  NOMBRE_DEL_SERVICIO = { luz: 'Electricidad', agua: 'Agua y cloacas', gas: 'Gas' },
  SUBSIDIO_DEL_SERVICIO = { luz: 'Subsidio a la luz', agua: 'Subsidio al agua', gas: 'Subsidio al gas' };
const usa0 = empresa => USA[empresa] || [18, 9, 2],
  usa = (W, empresa, i) => usa0(empresa)[i] * cambiaTec(W, empresa, UTIL[i]),
  invierno = W => Math.max(0, gastoPorFrio(W) - 0.8);
const consumoDeServicio = (W, cuenta, i) =>
  [8 + 6.5 * cuenta.ae, 4 + 4 * cuenta.ae, (4 + 5 * cuenta.ae) * gastoPorFrio(W)][i] *
  (cuenta.sin ? [1, FIJO.vAgu, FIJO.vGas][i] : 1) *
  cambiaTec(W, cuenta.id, UTIL[i]); // un hogar por mes
const tarU = (W, servicio) => W.px[servicio] * (servicio === 'gas' ? 1 : W.r['tar_' + servicio] / 100),
  casaU = (W, servicio) => tarU(W, servicio) * (1 - W.r['sub_' + servicio] / 100); // tarifa entera y lo que paga una casa
const facturas = (W, cuenta) =>
  UTIL.reduce(
    (total, servicio, i) =>
      total +
      consumoDeServicio(W, cuenta, i) * (cuenta.sin ? (servicio === 'gas' ? tarU(W, servicio) * FIJO.vGar : 0) : casaU(W, servicio)),
    0
  ); // sin conexión propia: cuelgan la luz, el agua sale de una canilla que paga el Gobierno y el gas se compra en garrafa
const parteQueNoSeCorta = (W, empresa, mensual = PORMES.has(empresa)) =>
  empresa === 'luz' || !W.luz
    ? 1
    : Math.max(
        0.2,
        1 -
          (W.r.s_red / 100) *
            ((CORTES.luz[empresa] || 0.6) * corte(W, 'luz', mensual) +
              (CORTES.agua[rubro(empresa)] || (empresa === 'agua' ? 0 : 0.08)) * corte(W, 'agua', mensual) +
              (CORTES.gas[rubro(empresa)] || 0) * corte(W, 'gas', mensual))
      );
const sano = W => 1 + 3 * (1 - W.agua.q) + 1.5 * corte(W, 'agua') + 1.2 * corte(W, 'gas') * invierno(W); // agua mala o sin calefacción: más enfermos
const pedido = W => {
  let total = usa(W, 'gob', 0) + usa(W, 'igl', 0);
  for (const casa of hogaresHabitados(W)) total += consumoDeServicio(W, W.a[casa], 0);
  for (const empresa of [...firmas(W), ...BANKS]) if (!W.a[empresa].shut) total += usa(W, empresa, 0);
  return total * (1 + ((0.12 * W.r.s_est) / 100) * Math.abs(ondaAnual(fechaDelDia(W.day).m, 0)));
};
const LLENO = FIJO.emb; // lo que entra en el embalse, en la misma medida que el consumo de un mes (cerca de 1.900)
const servU = W => (0.45 * casaU(W, 'luz')) / 0.85 + (0.22 * casaU(W, 'agua')) / 0.85 + 0.33 * casaU(W, 'gas');
function llueveEnElEmbalse(W, semana, tamaño) {
  const luz = W.luz,
    esteMes = fechaDelDia(W.day).m;
  luz.emb = Math.min(
    1,
    luz.emb +
      (((FIJO.llu * semana * W.r.s_llu) / 100) *
        (1 + ((0.3 * W.r.s_est) / 100) * ondaAnual(esteMes, 1)) *
        (0.75 + 0.5 * tiraDado(W, 'llu')) *
        (W.shock.sequia ? 0.25 : 1)) /
        (LLENO * tamaño)
  );
}
function generaEnLaRepresa(W, demanda, semana, tamaño) {
  // devuelve lo generado con el río y lo que sale de otra fuente
  const luz = W.luz;
  const capacidad =
      Math.min(1.25, empleadosDe(W, 'luz').length ? 0.45 + (0.55 * trabajoEfectivo(W, 'luz')) / (1.7 * tamaño) : 0.2) *
      2500 *
      tamaño *
      semana *
      (luz.rot ? 0.4 : 1) *
      Math.min(1, luz.emb / 0.3),
    embalsada = Math.max(0, luz.emb - 0.04) * (LLENO * tamaño),
    sobra = luz.emb > 0.85 && !luz.lin ? (luz.emb - 0.85) * (LLENO * tamaño) : 0,
    otra = demanda * Math.min(1, cambiaTec(W, 'luz', 'genera') - 1) /* lo que sale de otra fuente, sin el río */,
    generado = Math.min(capacidad, embalsada, demanda - otra + sobra);
  luz.emb -= generado / (LLENO * tamaño);
  return { generado, otra };
}
function compraEnergiaQueFalta(W, falta) {
  // afuera, en dólares; devuelve cuánto consiguió
  const luz = W.luz,
    cuenta = W.a.luz;
  if (!(falta > 0 && !luz.lin)) return 0;
  const costo = (falta * 0.9 * W.tc) / TC0;
  if (W.own.luz.gob > 0.5 && cuenta.dep < costo) pagaElEstado(W, 'luz', costo - cuenta.dep, 'Aporte a empresas públicas');
  const x = pagaA(W, 'luz', 'ext', reunePlata(W, 'luz', dolaresParaImportar(W, costo)), 'Energía comprada afuera');
  W.imp += x;
  return costo ? (falta * x) / costo : 0;
}
function anotaLaLuz(W, falta, demanda, comprado, producido, semana) {
  const luz = W.luz;
  const corteAntes = luz.cut,
    embalseAntes = luz.e0 === undefined ? 1 : luz.e0;
  luz.cut = falta / demanda < 0.01 ? 0 : falta / demanda;
  luz.mc += luz.cut;
  luz.n++;
  luz.imp = comprado / demanda;
  luz.ps += (luz.imp - luz.ps) * 0.3;
  luz.gen = producido / semana;
  luz.dem = demanda / semana;
  luz.e0 = luz.emb;
  if (luz.cut > 0.05 && corteAntes <= 0.05)
    anotaNovedad(W, 'luz', `Cortes de luz: falta el ${Math.round(luz.cut * 100)}% de la electricidad.`, 'mal');
  if (corteAntes > 0.05 && luz.cut <= 0.05) anotaNovedad(W, 'luz', 'Volvió la luz en todo el pueblo.', 'bien');
  if (luz.emb < 0.25 && embalseAntes >= 0.25)
    anotaNovedad(W, 'luz', 'El embalse bajó a un cuarto de su capacidad: hay que comprar energía afuera.', 'mal');
}
function cuidaPlantaDeAgua(W, tamaño) {
  // el agua sale del río: hace falta gente, luz, químicos y bombas que anden
  const planta = W.agua,
    cuentaAgua = W.a.agua,
    luz = W.luz,
    calidadAntes = planta.q,
    faltaAntes = planta.cut;
  if (planta.rot) planta.rot = Math.max(0, planta.rot - 7);
  if (planta.suc) planta.suc = Math.max(0, planta.suc - 7);
  const personal = empleadosDe(W, 'agua').length ? 0.4 + (0.6 * trabajoEfectivo(W, 'agua')) / (1.7 * tamaño) : 0.3;
  planta.cut = acotaEntre(1 - 1.55 * Math.min(1, personal) * (1 - 0.8 * luz.cut) * (planta.rot ? 0.5 : 1), 0, 1);
  planta.q = acotaEntre(
    1 -
      0.5 * (1 - Math.min(1, W.ins)) -
      (cuentaAgua.dep < 60 * tamaño ? 0.15 : 0) -
      (planta.suc ? 0.3 : 0) -
      Math.max(0, 0.95 - cuentaAgua.maq) * 1.5,
    0.2,
    1
  );
  planta.mc += planta.cut;
  planta.mq += planta.q;
  planta.n++;
  if (planta.q < 0.8 && calidadAntes >= 0.8) anotaNovedad(W, 'agua', 'El agua sale mal: se enferma más gente.', 'mal');
  if (planta.q >= 0.9 && calidadAntes < 0.9) anotaNovedad(W, 'agua', 'El agua volvió a salir bien.', 'bien');
  if (planta.cut > 0.1 && faltaAntes <= 0.1)
    anotaNovedad(W, 'agua', `Falta agua: llega el ${Math.round((1 - planta.cut) * 100)}% de lo que se usa.`, 'mal');
}
function represa(W) {
  // una vez por semana: llueve, se genera, y lo que falta se compra afuera o se corta
  const tamaño = talla(W),
    luz = W.luz,
    semana = 7 / 30.42,
    demanda = Math.max(0.001, pedido(W) * semana * andaHoy(W, 'luz'));
  if (luz.rot) luz.rot = Math.max(0, luz.rot - 7);
  if (luz.lin) luz.lin = Math.max(0, luz.lin - 7);
  llueveEnElEmbalse(W, semana, tamaño);
  const { generado, otra } = generaEnLaRepresa(W, demanda, semana, tamaño);
  let falta = Math.max(0, demanda - otra - generado);
  const comprado = compraEnergiaQueFalta(W, falta);
  falta -= comprado;
  if (generado + otra > demanda + 1e-9) {
    const y = pagaA(W, 'ext', 'luz', ((generado + otra - demanda) * 0.35 * W.tc) / TC0, 'Venta de energía afuera');
    W.exp += y;
  }
  anotaLaLuz(W, falta, demanda, comprado, generado + otra, semana);
  cuidaPlantaDeAgua(W, tamaño);
}
function barco(W) {
  // el gas llega en contenedores por el puerto y se paga en dólares
  const gnl = W.gnl;
  if (gnl.nave > 0) {
    gnl.nave -= 30;
    anotaNovedad(W, 'gas', 'El barco con el gas no llegó este mes.', 'mal');
    return;
  }
  const precio = (((0.26 * W.tc) / TC0) * W.r.wgn) / 100,
    cantidad = Math.max(0, 1.7 * gnl.d * gastoPorFrio(W) - gnl.st),
    costo = cantidad * precio;
  if (costo < 1) {
    gnl.tra = 0;
    return;
  }
  const y = pagaA(W, 'gas', 'ext', reunePlata(W, 'gas', dolaresParaImportar(W, costo)), 'Importación de gas licuado');
  W.imp += y;
  gnl.tra = y / precio;
  gnl.st += gnl.tra;
  if (y < costo * 0.6)
    anotaNovedad(
      W,
      'gas',
      W.a.gas.dep < 5 ? 'La empresa de gas no tuvo plata para llenar los tanques.' : 'No hubo dólares para traer todo el gas.',
      'mal'
    );
}
function reparteElGas(W, casas, reaccion) {
  // cuánto se pide entre todos y qué parte llega con lo que hay en los tanques
  let demanda = usa(W, 'gob', 2) + usa(W, 'igl', 2);
  for (const casa of casas) demanda += consumoDeServicio(W, W.a[casa], 2) * reaccion('gas', W.a[casa]);
  for (const empresa of [...firmas(W), ...BANKS])
    if (!W.a[empresa].shut) demanda += usa(W, empresa, 2) * Math.pow(W.px.gas / subaDeSueldos(W, 'gas'), -0.3);
  const sinParo = 1 - paro(W, 'gas'),
    parte = Math.min(1, W.gnl.st / Math.max(0.001, demanda * sinParo)),
    corteAntes = W.gnl.cut;
  W.gnl.d = demanda / gastoPorFrio(W);
  W.gnl.cut = parte > 0.98 ? 0 : 1 - parte;
  W.gnl.st = Math.max(0, W.gnl.st - demanda * sinParo * parte);
  if (W.gnl.cut > 0.05 && corteAntes <= 0.05) anotaNovedad(W, 'gas', `No alcanza el gas: falta el ${Math.round(W.gnl.cut * 100)}%.`, 'mal');
  return parte * sinParo;
}
function cobraServicioALasCasas(W, i, casas, reaccion, llega) {
  const reglas = W.r,
    servicio = UTIL[i],
    tarifa = tarU(W, servicio),
    subsidio = reglas['sub_' + servicio] / 100;
  for (const casa of casas) {
    const cuenta = W.a[casa],
      suSubsidio = cuenta.sin ? 0 : subsidio,
      consumo = consumoDeServicio(W, cuenta, i) * reaccion(servicio, cuenta) * llega[servicio];
    if (cuenta.sin && i === 0) {
      W.luz.per += consumo * tarifa;
      continue;
    }
    if (cuenta.sin && i === 1) {
      const y = pagaElEstado(W, servicio, consumo * tarifa, NOMBRE_DEL_SERVICIO[servicio]);
      W.a[servicio].iva += (y * reglas.iva) / (100 + reglas.iva);
      continue;
    }
    const factura = consumo * tarifa * (cuenta.sin ? FIJO.vGar : 1 - suSubsidio),
      y = factura > 0.01 ? vendeAlHogar(W, casa, servicio, reunePlata(W, casa, factura), NOMBRE_DEL_SERVICIO[servicio]) : 0;
    if (suSubsidio)
      pagaElEstado(W, servicio, consumo * tarifa * suSubsidio * (factura > 0.01 ? y / factura : 1), SUBSIDIO_DEL_SERVICIO[servicio]);
    if (servicio === 'luz') {
      cuenta.sl = factura > 1 && y < factura * 0.5 ? (cuenta.sl || 0) + 1 : 0;
      if (cuenta.sl >= 3) cuenta.net = false;
    }
  }
}
function cobraServicioAlResto(W, i, llega) {
  // empresas, bancos, la iglesia y el Estado
  const reglas = W.r,
    servicio = UTIL[i],
    tarifa = tarU(W, servicio);
  for (const empresa of [...firmas(W), ...BANKS, 'igl']) {
    const z = W.a[empresa];
    if (empresa === servicio || z.shut) continue;
    const x = usa(W, empresa, i) * tarifa * llega[servicio],
      cobro = tieneCuentaPropia(z) ? Math.min(x, z.dep * 0.3) : x;
    if (cobro < 0.01) continue;
    const y = pagaA(W, empresa, servicio, cobro, NOMBRE_DEL_SERVICIO[servicio]);
    W.a[servicio].iva += (y * reglas.iva) / (100 + reglas.iva);
  }
  const y = pagaElEstado(W, servicio, usa(W, 'gob', i) * tarifa * llega[servicio], NOMBRE_DEL_SERVICIO[servicio]);
  W.a[servicio].iva += (y * reglas.iva) / (100 + reglas.iva);
}
function cuentasU(W, casas) {
  // las tres facturas del mes
  const luz = W.luz,
    agua = W.agua,
    llega = {
      luz: (1 - (luz.n ? luz.mc / luz.n : 0)) * (1 - paro(W, 'luz')),
      agua: (1 - (agua.n ? agua.mc / agua.n : 0)) * (1 - paro(W, 'agua'))
    },
    reaccion = (servicio, cuenta) =>
      Math.pow(Math.max(0.05, casaU(W, servicio)) / encarecimiento(cuenta), servicio === 'gas' ? FIJO.eGas : FIJO.eLuz);
  llega.gas = reparteElGas(W, casas, reaccion);
  luz.per = 0;
  UTIL.forEach((servicio, i) => {
    cobraServicioALasCasas(W, i, casas, reaccion, llega);
    cobraServicioAlResto(W, i, llega);
  });
  luz.mv = 1 - llega.luz;
  agua.mv = 1 - llega.agua;
  agua.qv = agua.n ? agua.mq / agua.n : 1;
  luz.mc = luz.n = agua.mc = agua.mq = agua.n = 0;
}
const AJUSTES_POSIBLES = {
  goods: () => PRODUCTOS_DEL_PUEBLO.map((g, i) => ['g' + i, g.n]),
  serv: () => Object.keys(DATOS_DE_EMPRESA).filter(f => DATOS_DE_EMPRESA[f].prod || f === 'gas' || f === 'luz')
}; // en qué se puede elegir
function movio(W, clave, otroMundo) {
  // qué cambió en un producto o servicio: precio, cantidad, lo que faltó y lo que vino de afuera. otroMundo: la copia para comparar; si no hay, tres meses antes
  const hoy = W.hist.at(-1),
    antes = otroMundo && otroMundo.hist.length ? otroMundo.hist.at(-1) : W.hist[Math.max(0, W.hist.length - 4)];
  if (!hoy || !antes || !hoy.sv || !antes.sv) return null;
  const cambio = (x, y) => (y > 0.01 ? (x / y - 1) * 100 : 0);
  if (clave[0] === 'g' && !isNaN(clave.slice(1))) {
    const i = +clave.slice(1);
    return {
      p: cambio(hoy.gp[i], antes.gp[i]),
      q: cambio(hoy.gq[i], antes.gq[i]),
      f: hoy.gmi ? hoy.gmi[i] : 0,
      m: hoy.gi[i] - antes.gi[i],
      im: hoy.gq[i] > 1 ? (hoy.gi[i] / hoy.gq[i]) * 100 : 0
    };
  }
  const actual = hoy.sv[clave],
    previo = antes.sv[clave];
  return actual && previo ? { p: cambio(actual[0], previo[0]), q: cambio(actual[1], previo[1]), f: actual[2], fp: 1 } : null;
}
function falla(W, cual) {
  // accidentes que se pueden provocar
  if (cual === 'turbina') {
    W.luz.rot = 45;
    danaEmpresa(W, 'luz', W.a.luz.costM * 0.4, 'Rotura de una turbina');
    anotaNovedad(W, 'luz', 'Se rompió una turbina: la represa genera menos de la mitad.', 'mal');
  } else if (cual === 'linea') {
    W.luz.lin = 35;
    anotaNovedad(W, 'luz', 'Se cayó la línea que trae energía de afuera.', 'mal');
  } else if (cual === 'bomba') {
    W.agua.rot = 35;
    danaEmpresa(W, 'agua', W.a.agua.costM * 0.4, 'Rotura de una bomba');
    anotaNovedad(W, 'agua', 'Se rompió una bomba: llega la mitad del agua.', 'mal');
  } else if (cual === 'rio') {
    W.agua.suc = 45;
    anotaNovedad(W, 'agua', 'El río viene contaminado y la planta no alcanza a limpiarlo.', 'mal');
  } else if (cual === 'barco') {
    W.gnl.nave = 60;
    anotaNovedad(W, 'gas', 'El barco con el gas se demora dos meses.', 'mal');
  } else return false;
  return true;
}
// ───────── por precio o por cantidad ─────────
// 0: el precio no reacciona y lo que falta no se vende. 100: el precio se mueve hasta que alcanza. 50: un poco de cada cosa
const ajusteDe = (W, clave) => (W.aj[clave] === undefined ? 50 : W.aj[clave]);
function ponAjuste(W, clave, nivel) {
  if (nivel === 50) delete W.aj[clave];
  else W.aj[clave] = acotaEntre(nivel, 0, 100);
  return true;
}

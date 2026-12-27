/* Economía Espejo · Tasas, crédito, tarjeta, billetes, impuestos y ventas. */
'use strict';

// ───────── tasas y crédito ─────────
const tasaMensual = anual => Math.pow(1 + anual / 100, 1 / 12) - 1;
const tasaPrestamo = (W, banco) => tasaMensual(W.r.tasa + reglaPara(W, 'spr', banco));
const parteInmovilizada = (W, banco) => acotaEntre((reglaPara(W, 'enc', banco) - 10) / 90, 0, 1); // qué parte de los depósitos queda guardada sin poder prestarse, por encima del encaje habitual
const tasaDeposito = (W, banco) =>
  tasaMensual(W.r.tasa * 0.6) *
  (1 - (banco ? parteInmovilizada(W, banco) : (parteInmovilizada(W, BANKS[0]) + parteInmovilizada(W, BANKS[1])) / 2)); // con encaje del 100% el banco solo guarda la plata: no paga interés
const cupoDeCredito = (W, banco) => {
  const B = W.a[banco],
    encaje = reglaPara(W, 'enc', banco) / 100;
  return Math.max(0, (B.res - B.red - encaje * B.deps) / Math.max(0.01, encaje) + (1 - encaje) * B.deps);
}; // cuánto puede prestar creando depósitos; con 100%, solo su plata propia
function topeDeDeuda(W, cuenta) {
  const real = tasaPrestamo(W, cuenta.bank) - (cuenta.piE || 0),
    ease = reglaPara(W, 'cre', cuenta.bank) / 100;
  const base = cuenta.k === 'hogar' ? 2 * cuenta.y : 1.2 * cuenta.costM;
  return base * acotaEntre(1.15 - W.r.s_crd * real, 0.1, 1.8) * ease;
}
const liquidezDelBanco = banco =>
  acotaEntre(1.2 - banco.red / Math.max(1, 0.2 * banco.deps), 0, 1) *
  acotaEntre((1.7 * banco.deps) / (banco.dr || banco.deps || 1) - 0.6, 0.1, 1); // un banco que pierde depósitos, o que vive de lo que le presta el Central, corta el crédito
function pideAlBanco(W, id, x) {
  if (id === 'igl' || id === 'h19' || W.a[id].shut) return 0; // la parroquia y el sacerdote no se endeudan

  if (W.r.tru) return 0;
  const cuenta = W.a[id],
    banco = W.a[cuenta.bank],
    respaldo = patrimonioFinanciero(W, cuenta.bank) / Math.max(1, banco.loans + banco.bonos);
  const presta = acotaEntre(
    Math.min(x, cupoDeCredito(W, cuenta.bank), topeDeDeuda(W, cuenta) * liquidezDelBanco(banco) * (1 - 0.6 * W.fear) - cuenta.loan),
    0,
    x
  );
  if (presta < 1 || respaldo < 0.06) return 0;
  cuenta.loan += presta;
  cuenta.dep += presta;
  banco.loans += presta;
  banco.deps += presta;
  anota(W, id, 'Préstamo nuevo', presta, true); // el préstamo crea el depósito
  W.newCred += presta;
  if (W.log) {
    W.tx.push({ d: W.day, f: cuenta.bank, t: id, x: presta, k: 'Préstamo nuevo' });
    W.ev.push({ d: W.day, f: cuenta.bank, t: id, x: presta, k: 'Préstamo nuevo' });
  }
  return presta;
}
function daPorPerdido(W, id) {
  const cuenta = W.a[id],
    x = cuenta.loan + cuenta.hipo + (cuenta.card || 0);
  if (x > 0) {
    cuenta.loan = cuenta.hipo = cuenta.card = 0;
    cuenta.cum += x;
    W.a[cuenta.bank].loans -= x;
    W.a[cuenta.bank].cum -= x;
  }
  return x;
}
function devuelveCredito(W, id, x, clase) {
  const cuenta = W.a[id],
    banco = W.a[cuenta.bank];
  x = Math.min(x, cuenta[clase], cuenta.dep);
  if (x <= 0) return 0;
  cuenta[clase] -= x;
  cuenta.dep -= x;
  banco.loans -= x;
  banco.deps -= x;
  anota(W, id, 'Cuota de capital', x, false);
  if (W.log && x > 0.5) {
    const pago = { d: W.day, f: id, t: cuenta.bank, x, k: 'Cuota de capital' };
    W.tx.push(pago);
    W.ev.push(pago);
  }
  return x;
}
const cupoDeTarjeta = (W, cuenta) =>
  cuenta.k !== 'hogar' || cuenta.nocard || W.r.tru
    ? 0
    : Math.max(0, reglaPara(W, 'tli', cuenta.bank) * cuenta.y * Math.min(1, reglaPara(W, 'cre', cuenta.bank) / 100) - (cuenta.card || 0)); // cupo que le queda
function pagaConTarjeta(W, id, x) {
  if (id === 'igl' || id === 'h19') return 0; // paga con tarjeta: el banco adelanta la plata y anota la deuda
  const cuenta = W.a[id],
    banco = W.a[cuenta.bank],
    y = Math.min(x, cupoDeTarjeta(W, cuenta), cupoDeCredito(W, cuenta.bank));
  if (y < 1 || patrimonioFinanciero(W, cuenta.bank) < 0.04 * banco.loans) return 0;
  cuenta.card = (cuenta.card || 0) + y;
  cuenta.dep += y;
  banco.loans += y;
  banco.deps += y;
  W.newCred += y;
  if (W.log) {
    const pago = { d: W.day, f: cuenta.bank, t: id, x: y, k: 'Pago con tarjeta' };
    W.tx.push(pago);
    W.ev.push(pago);
  }
  return y;
}
function compraDolaresParaAhorrar(W, casa, x) {
  // x>0 compra dólares para ahorrar, x<0 vende
  const cuenta = W.a[casa],
    B = W.a.bc;
  if (x > 0) {
    pagaA(W, casa, 'bc', x, 'Compra de dólares para ahorrar');
    cuenta.cum += x;
    B.cum -= x;
  } else {
    pagaA(W, 'bc', casa, -x, 'Venta de dólares ahorrados');
    cuenta.cum += x;
    B.cum -= x;
  }
  cuenta.usd += x / W.tc;
  B.usd -= x / W.tc;
}
function guardaBilletesEnCasa(W, casa, x) {
  // x>0 saca billetes del banco y los guarda en casa; x<0 los vuelve a depositar
  const cuenta = W.a[casa],
    banco = W.a[cuenta.bank];
  x = x > 0 ? Math.min(x, cuenta.dep, W.runs.banco && !W.runs.banco.help ? Math.max(0, banco.res) : 1e15) : -Math.min(-x, cuenta.cash || 0);
  if (!x) return;
  cuenta.dep -= x;
  cuenta.cash = (cuenta.cash || 0) + x;
  banco.deps -= x;
  banco.res -= x;
  const minimo = (banco.deps * reglaPara(W, 'enc', cuenta.bank)) / 100;
  if (banco.res < minimo && !(W.runs.banco && !W.runs.banco.help)) {
    banco.red += minimo - banco.res;
    banco.res = minimo;
  }
  if (W.log && Math.abs(x) > 1) {
    const pago = {
      d: W.day,
      f: x > 0 ? cuenta.bank : casa,
      t: x > 0 ? casa : cuenta.bank,
      x: Math.abs(x),
      k: x > 0 ? 'Retiro de efectivo' : 'Depósito de efectivo'
    };
    W.tx.push(pago);
    W.ev.push(pago);
  }
}
const chanceDeTrueque = (W, id) =>
  !W.r.tru ? 1 : acotaEntre((W.r.s_tru / 100) * (id && W.a[id].k === 'hogar' ? 0.75 + 0.06 * (W.a[id].nt || 4) : 1), 0.05, 1); // trueque: chance de que el otro quiera lo que uno ofrece
function reunePlata(W, id, x) {
  const cuenta = W.a[id],
    alcanza = x - 1e-6;
  /* si falta menos que eso es redondeo, no una falta de plata: no se saca la tarjeta ni se pide un préstamo */ if (
    cuenta.dep < alcanza &&
    cuenta.cash
  )
    guardaBilletesEnCasa(W, id, cuenta.dep - x);
  if (cuenta.dep < alcanza) pagaConTarjeta(W, id, x - cuenta.dep);
  if (cuenta.dep < alcanza) pideAlBanco(W, id, (x - cuenta.dep) * 1.05 + 1);
  return Math.max(0, Math.min(x, cuenta.dep));
}
function consiguePlataElEstado(W, x) {
  const estado = W.a.gob;
  if (estado.cta >= x) return;
  let falta = x - estado.cta + 100,
    emite = esNacional(W) ? (falta * W.r.emi) / 100 : 0,
    bonos = falta - emite;
  const libre = BANKS.map(banco => Math.max(0, W.a[banco].res - (W.a[banco].deps * reglaPara(W, 'enc', banco)) / 100) * 0.7),
    totalLibre = sumaDe(libre);
  const vendido = Math.min(bonos, totalLibre);
  BANKS.forEach((banco, i) => {
    const compra = totalLibre ? (vendido * libre[i]) / totalLibre : 0;
    W.a[banco].res -= compra;
    W.a[banco].bonos += compra;
    estado.cta += compra;
    if (W.log && compra > 1) {
      const pago = { d: W.day, f: banco, t: 'gob', x: compra, k: 'Compra de bonos' };
      W.tx.push(pago);
      W.ev.push(pago);
    }
  });
  emite += bonos - vendido;
  estado.adel += emite;
  estado.cta += emite;
  if (!esNacional(W)) W.a.ext.cta -= emite;
  W.emi += emite;
  if (W.log && emite > 1) {
    const pago = {
      d: W.day,
      f: esNacional(W) ? 'bc' : 'ext',
      t: 'gob',
      x: emite,
      k: esNacional(W) ? 'Emisión para el Tesoro' : 'Auxilio financiero'
    };
    W.tx.push(pago);
    W.ev.push(pago);
  }
}
const pagaElEstado = (W, quien, x, concepto, detalle) => {
  consiguePlataElEstado(W, x);
  return pagaA(W, 'gob', quien, x, concepto, detalle);
};
// impuestos nacionales: quedan adentro si sos gobierno nacional; si no, se van y vuelve una parte
function cobraImpuesto(W, quien, x, concepto) {
  if (esNacional(W)) return pagaA(W, quien, 'gob', x, concepto);
  const y = pagaA(W, quien, 'ext', x, concepto);
  W.nat += y;
  return y;
}
const consumoElegido = (W, casa, rubro) => {
  const cuenta = W.a[casa];
  return cuenta && cuenta.va && cuenta.va[rubro] !== undefined ? cuenta.va[rubro] : 1;
}; // dónde puede cada casa comprar más o menos, y cuánto decidió: 1 es como siempre
function vendeAlHogar(W, casa, rubro, x, concepto) {
  const firma = negocio(W, rubro, casa);
  if (!hay(W, firma)) {
    const y = pagaA(
      W,
      casa,
      firma,
      x * chanceDeTrueque(W, casa) * (ELIGE.includes(rubro) && !/^Compra de /.test(concepto) ? consumoElegido(W, casa, rubro) : 1),
      concepto
    );
    W.cons += y;
    return y;
  }
  /* no lo hay: `pagaA` lo trae de afuera si es una cosa, y si no, no se compra */ if (firma !== rubro)
    x = Math.min(x * (W.px[firma] / W.px[rubro]), Math.max(0, W.a[casa].dep));
  /* el negocio de barrio puede cobrar más que el del centro: nunca más de lo que la casa tiene */ x *=
    chanceDeTrueque(W, casa) *
    rindePorInsumos(W, firma) *
    vende(W, firma, concepto) *
    (ELIGE.includes(rubro) && !/^Compra de /.test(concepto) ? consumoElegido(W, casa, rubro) : 1);
  if (DATOS_DE_EMPRESA[firma] && DATOS_DE_EMPRESA[firma].prod) {
    const demanda = (W.dmd[firma] = W.dmd[firma] || [0, 0]),
      raciona = W.rat[firma] === undefined ? 1 : W.rat[firma];
    demanda[0] += x;
    x *= raciona;
    demanda[1] += x;
  }
  const y = pagaA(W, casa, firma, x, concepto);
  W.cons += y;
  if (!SINIVA.includes(rubro)) W.a[firma].iva += (y * W.r.iva) / (100 + W.r.iva);
  return y;
} // venta de un servicio a un hogar. `rubro`: le compra al negocio de ese rubro que le queda más cerca (`negocio`), al precio de ese negocio
const alcanzaA = (W, quien, lugar, x) =>
  hay(W, lugar)
    ? x
    : !seTrae(W, lugar)
      ? 0
      : quien === 'gob'
        ? dolaresParaImportar(W, x)
        : Math.min(W.a[quien].k === 'hogar' ? dolaresDisponibles(W, x) : dolaresParaImportar(W, x), W.a[quien].dep / (1 + W.r.ara / 100)); // cuánto de x se le puede comprar hoy a ese lugar: todo si está abierto; si no, lo que dejen traer los dólares y el arancel; nada si era un servicio
function deAfuera(W, quien, x, concepto, detalle) {
  // lo que no vende nadie en el pueblo y se puede traer: se paga afuera, mientras haya dólares, y con el arancel de toda importación
  const cuenta = W.a[quien],
    arancel = W.r.ara / 100,
    y = pagaA(
      W,
      quien,
      'ext',
      quien === 'gob'
        ? dolaresParaImportar(W, x)
        : Math.min(cuenta.k === 'hogar' ? dolaresDisponibles(W, x) : dolaresParaImportar(W, x), cuenta.dep / (1 + arancel)),
      concepto,
      detalle
    );
  W.imp += y;
  if (quien !== 'gob' && arancel > 0) cobraImpuesto(W, quien, Math.min(y * arancel, cuenta.dep), 'Arancel');
  return y;
}
const pagaPrestacion = (W, quien, x, concepto, detalle) =>
  esNacional(W) ? pagaElEstado(W, quien, x, concepto, detalle) : pagaA(W, 'ext', quien, x, concepto, detalle);
const cupoDeDolares = (W, casa, x) => {
  const cuenta = W.a[casa],
    cupo = reglaPara(W, 'cup', casa) >= 1000 ? 1e12 : cuenta.cq === undefined ? 1e12 : cuenta.cq * W.tc;
  return Math.min(dolaresDisponibles(W, x), cupo / (1 + 0));
};
function gastaAfuera(W, casa, x, concepto, detalle) {
  // gasto en dólares de un hogar: descuenta del cupo y paga el recargo
  const cuenta = W.a[casa],
    y = pagaA(W, casa, 'ext', Math.min(cupoDeDolares(W, casa, x), cuenta.dep / (1 + W.r.rec / 100)), concepto, detalle);
  if (cuenta.cq !== undefined) cuenta.cq = Math.max(0, cuenta.cq - y / W.tc);
  W.imp += y;
  W.cons += y;
  if (W.r.rec) cobraImpuesto(W, casa, Math.min((y * W.r.rec) / 100, cuenta.dep), 'Recargo al dólar');
  return y;
}
// qué parte de su actividad necesita insumos o mercadería de afuera
const rindePorInsumos = (W, firma) => 1 - (((DEPENDE_DE_INSUMOS[firma] || 0) * W.r.s_ins) / 100) * (1 - (W.ins === undefined ? 1 : W.ins));
// Las dos constructoras compiten: a igual calidad gana la que pide menos, y la que tiene poco trabajo baja el precio
const ofertasDeObra = W =>
  CONSTRUCTORAS.filter(f => !W.a[f].shut && trabajanHoy(W, f).length)
    .map(firma => [
      firma,
      W.px[firma] * (1 + 0.04 * azarFijo(W, 'oferta' + firma)) * (1 + 0.1 * acotaEntre((W.a[firma].util || 0.8) - 1, 0, 1))
    ])
    .sort((x, y) => x[1] - y[1]);
const ganadorDeLaObra = W => (ofertasDeObra(W)[0] || CONSTRUCTORAS)[0];
const constructoraElegida = (W, casa) => {
  const ofertas = ofertasDeObra(W);
  return !ofertas[1]
    ? ganadorDeLaObra(W)
    : tiraDado(W, 'presu' + casa) < 1 / (1 + Math.pow(ofertas[0][1] / ofertas[1][1], 5))
      ? ofertas[0][0]
      : ofertas[1][0];
}; // un hogar pide dos presupuestos y casi siempre elige el más barato
function compraMaterialesEInsumos(W, firma, base) {
  // compra lo que necesita para producir: a alguien del pueblo si le conviene, y si no, afuera
  const cuenta = W.a[firma],
    insumos = INS[firma];
  if (!insumos || cuenta.shut || !(base > 1)) return;
  const total = base * sumaDe(insumos.map(l => l[1])),
    escala = Math.min(1, (cuenta.dep * 0.5) / total),
    precioAfuera = (((1 + W.r.ara / 100) / 1.1) * W.tc) / TC0;
  let importado = 0;
  const porTraer = [];
  for (const [nombre, porUnidad, proveedor, recargo] of insumos) {
    const x = base * porUnidad * escala * cambiaTec(W, firma, 'insumos') * (proveedor === 'ext' ? 1 - 0.35 * avanceTecnico(W, 'mater') : 1),
      i = MATS.findIndex(m => m[0] === nombre);
    let parteAfuera = 1;
    if (proveedor !== 'ext' && !W.a[proveedor].shut && empleadosDe(W, proveedor).length)
      parteAfuera = parteQueSeTraeDeAfuera(
        W,
        W.px[proveedor] || (proveedor === PAPEL.mayorista ? W.pd[18] / (PRECIO_DE_PRODUCTOR[18] * (1 + MD0)) : subaDeSueldos(W, proveedor)),
        precioAfuera * (recargo || 1.25)
      );
    if (parteAfuera < 1) {
      const y = pagaA(W, firma, proveedor, Math.min(x * (1 - parteAfuera), cuenta.dep), 'Insumos del pueblo', nombre);
      W.matl[i] += y;
    }
    if (parteAfuera > 0.001) porTraer.push([i, x * parteAfuera, nombre]);
  }
  const pedido = sumaDe(porTraer.map(z => z[1])),
    parte = pedido ? Math.min(dolaresParaImportar(W, pedido), cuenta.dep) / pedido : 0;
  if (parte > 0) {
    importado = pagaA(
      W,
      firma,
      'ext',
      pedido * parte,
      'Insumos importados',
      porTraer
        .slice()
        .sort((x, y) => y[1] - x[1])
        .slice(0, 2)
        .map(z => z[2])
        .join(' y ')
    );
    W.imp += importado;
    for (const z of porTraer) W.matx[z[0]] += z[1] * parte;
  }
}
const dolaresParaImportar = (W, x) => (dolaresDisponibles(W, x) * W.r.aut) / 100; // importaciones de empresas
const dolaresDisponibles = (W, x) => {
  if (!esNacional(W)) return x;
  const tope = W.a.bc.usd * W.tc,
    piso = W.usd0 * 0.25;
  return W.a.bc.usd > piso
    ? x
    : acotaEntre(x, 0, x * Math.max(0, W.a.bc.usd / piso)) && Math.min(x * Math.max(0, W.a.bc.usd / piso), tope * 0.3);
};

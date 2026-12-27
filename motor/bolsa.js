/* Economía Espejo · Acciones y granos. */
'use strict';

// ───────── Bolsa de Comercio: acciones y granos ─────────
// Una rueda por semana. Cada hogar le pone su propio valor a cada empresa con lo que ve: lo que tiene, lo que gana, lo que paga su banco, si viene subiendo y su ánimo. El precio se mueve según quién aparece más: compradores o vendedores.
const valorDelFondo = (W, empresa) =>
  W.a[empresa].k === 'banco'
    ? Math.max(0.03 * W.a[empresa].deps, patrimonioFinanciero(W, empresa)) * 1.1
    : Math.max(W.a[empresa].costM * 0.8, patrimonioFinanciero(W, empresa) + 14 * Math.max(0, W.a[empresa].avp || 0)); // lo que tiene más 14 meses de ganancia
const cotizaEnBolsa = (W, empresa) => !!(W.bol && W.bol.on[empresa] && !W.a[empresa].shut),
  valorDeEmpresa = (W, empresa) => (cotizaEnBolsa(W, empresa) ? W.bol.p[empresa] : valorDelFondo(W, empresa));
const plataDeSobra = cuenta => Math.max(0, cuenta.dep - 2 * (cuenta.fijo || 400)),
  miedoAExpropiacion = W => Math.min(1, (W.pro.exr * W.r.s_exp) / 100); // cuánto pesa el miedo a otra expropiación
function valorParaElHogar(W, casa, empresa) {
  // lo que vale la empresa entera para ese hogar
  const cuenta = W.a[casa],
    historia = W.bol.h[empresa] || [],
    precio = W.bol.p[empresa] || valorDelFondo(W, empresa),
    suba = historia.length > 8 ? acotaEntre(precio / historia[historia.length - 9] - 1, -0.4, 0.4) : 0,
    real = (tasaDeposito(W, cuenta.bank) - (cuenta.piE || 0)) * 12;
  return (
    valorDelFondo(W, empresa) *
    Math.sqrt(0.1 / acotaEntre(0.1 + real, 0.03, 0.5)) *
    Math.max(
      0.2,
      1 +
        reglaPara(W, 'expe', casa) / 500 +
        (suba * 0.8 * W.r.s_mom) / 100 +
        (fija(W, 'acc' + casa + empresa) - 0.5) * 0.4 +
        (tiraDado(W, 'rueda' + casa + empresa) - 0.5) * 0.1 +
        W.bol.mood
    ) *
    (1 - 0.5 * miedoAExpropiacion(W)) *
    (1 - 0.4 * W.fear)
  );
}
function juntaOrdenesDeCasas(W, empresa, compras, ventas) {
  const socios = W.own[empresa],
    precio = W.bol.p[empresa];
  for (const casa of hogaresHabitados(W)) {
    if (casa === 'h19') continue;
    const x = W.a[casa],
      tiene = socios[casa] || 0,
      vale = valorParaElHogar(W, casa, empresa),
      sobra = plataDeSobra(x);
    if (tiene > 0.001 && x.dep < 0.35 * (x.fijo || 400)) ventas.push([casa, tiene * precio * 0.3]);
    else if (vale > precio * 1.03 && sobra > 20) compras.push([casa, sobra * Math.min(0.12, 0.5 * (vale / precio - 1))]);
    else if (vale < precio * 0.97 && tiene > 0.001 && tiene <= 0.3)
      ventas.push([casa, tiene * precio * acotaEntre((precio / vale - 1) * 0.6, 0.03, 0.3)]);
  }
}
function sumaOrdenDeAfuera(W, empresa, compras, ventas) {
  // los de afuera miran además el precio del dólar
  const socios = W.own[empresa],
    precio = W.bol.p[empresa];
  const valorAfuera =
      valorDelFondo(W, empresa) *
      Math.max(0.2, 1 + W.bol.mood + (W.tc / W.tcM - 1) * -0.5 + (tiraDado(W, 'afuera' + empresa) - 0.5) * 0.14) *
      (1 - 0.6 * miedoAExpropiacion(W)),
    parteAfuera = socios.ext || 0;
  if (valorAfuera > precio * 1.05 && W.r.ied > 0) compras.push(['ext', precio * 0.006 * Math.min(2, W.r.ied / 100)]);
  else if (valorAfuera < precio * 0.95 && parteAfuera > 0.01)
    ventas.push(['ext', (dolaresDisponibles(W, Math.min(parteAfuera, 0.015) * precio) * W.r.cue) / 100]);
}
function cruzaOrdenes(W, empresa, compras, ventas, cruzado, pedido, ofrecido) {
  // de la orden más grande a la más chica, cada comprador le paga a cada vendedor. Devuelve la plata que cambió de manos
  const B = W.bol,
    cuenta = W.a[empresa],
    socios = W.own[empresa],
    precio = B.p[empresa];
  let operado = 0;
  const compradores = compras.map(q => [q[0], (q[1] * cruzado) / pedido]).sort((q, r) => r[1] - q[1]),
    vendedores = ventas.map(q => [q[0], (q[1] * cruzado) / ofrecido]).sort((q, r) => r[1] - q[1]);
  let i = 0,
    j = 0;
  while (i < compradores.length && j < vendedores.length) {
    const monto = Math.min(compradores[i][1], vendedores[j][1]),
      [comprador] = compradores[i],
      [vendedor] = vendedores[j];
    if (monto > 0.5 && comprador !== vendedor) {
      const y = pagaA(
          W,
          comprador,
          vendedor,
          W.a[comprador].k === 'hogar' ? Math.min(monto, W.a[comprador].dep) : monto,
          'Compra de acciones',
          cuenta.n
        ),
        parte = Math.min(socios[vendedor] || 0, y / precio);
      socios[vendedor] -= parte;
      if (socios[vendedor] < 1e-6) {
        socios[comprador] = (socios[comprador] || 0) + socios[vendedor];
        delete socios[vendedor];
      }
      socios[comprador] = (socios[comprador] || 0) + parte;
      operado += y;
      B.ops.unshift({ d: W.day, f: empresa, b: comprador, s: vendedor, x: y, q: parte });
    }
    compradores[i][1] -= monto;
    vendedores[j][1] -= monto;
    if (compradores[i][1] < 0.01) i++;
    if (vendedores[j] && vendedores[j][1] < 0.01) j++;
  }
  return operado;
}
function operaUnaAccion(W, empresa) {
  // la rueda de una empresa: junta órdenes, cruza lo que coincide y mueve el precio
  const B = W.bol,
    precio = B.p[empresa],
    compras = [],
    ventas = [];
  juntaOrdenesDeCasas(W, empresa, compras, ventas);
  sumaOrdenDeAfuera(W, empresa, compras, ventas);
  const pedido = sumaDe(compras.map(x => x[1])),
    ofrecido = sumaDe(ventas.map(x => x[1])),
    cruzado = Math.min(pedido, ofrecido);
  const operado = cruzado > 1 ? cruzaOrdenes(W, empresa, compras, ventas, cruzado, pedido, ofrecido) : 0;
  B.p[empresa] = Math.max(1, precio * (1 + (0.05 * (pedido - ofrecido)) / (pedido + ofrecido + 0.002 * precio + 1)));
  B.vm += operado;
  (B.h[empresa] = B.h[empresa] || []).push(+B.p[empresa].toFixed(1));
  if (B.h[empresa].length > 160) B.h[empresa].shift();
  B.o[empresa] = [Math.round(pedido), Math.round(ofrecido)];
}
const paridadDeExportacion = W => ((((W.tc / TC0) * W.r.wal) / 100) * (1 - W.r.ret / 100)) / 0.95; // lo que queda por vender el grano afuera, después de retenciones y puerto
function fijaPrecioDelGrano(W) {
  // la pizarra: el campo no vende por menos que exportar; la aceitera paga más cuando hay poco grano para lo que puede moler
  const grano = W.bol.gr,
    paridad = paridadDeExportacion(W),
    piso = 0.93 * paridad,
    techo = 1.25 * paridad,
    molienda = trabajoEfectivo(W, PAPEL.aceitera) * 1900,
    jefe = quienPresideLaEmpresa(W, PAPEL.estancia),
    espera = acotaEntre(jefe ? W.a[jefe.h].dE || 0 : 0, 0, 0.5);
  let desde = piso,
    hasta = techo;
  for (let i = 0; i < 24; i++) {
    const precio = (desde + hasta) / 2,
      demanda = Math.min(molienda, 3200) * acotaEntre(((techo - precio) / (techo - piso)) * 1.3, 0, 1),
      oferta = (W.silo + 900) * acotaEntre((0.5 + 4 * (precio / paridad - 1)) * (1 - espera), 0.05, 1);
    if (demanda > oferta) desde = precio;
    else hasta = precio;
  } // hasta que lo pedido iguale a lo ofrecido
  grano.p += ((desde + hasta) / 2 - grano.p) * 0.5;
  grano.h.push(+grano.p.toFixed(4));
  if (grano.h.length > 160) grano.h.shift();
}
function ruedaDeBolsa(W) {
  const B = W.bol;
  fijaPrecioDelGrano(W);
  B.mood *= 0.93;
  if (W.pro.reg !== 'priv' || W.r.tru) return;
  for (const empresa in B.on) if (cotizaEnBolsa(W, empresa)) operaUnaAccion(W, empresa);
  B.ops.length = Math.min(B.ops.length, 40);
}
function colocaAcciones(W, empresa, parte, precio, cobra) {
  // ofrece una parte de la empresa: primero a los hogares que la ven barata, después a los de afuera. Devuelve cuánto se vendió
  const socios = W.own[empresa],
    nombre = W.a[empresa].n,
    interesados = hogaresHabitados(W)
      .filter(h => h !== 'h19' && plataDeSobra(W.a[h]) > 20)
      .map(h => [h, valorParaElHogar(W, h, empresa)])
      .filter(x => x[1] > precio * 0.9)
      .sort((x, y) => y[1] - x[1]);
  let resta = parte;
  for (const [casa] of interesados) {
    if (resta < 0.002) break;
    if (socios[casa] > 0.3) continue;
    const x = Math.min(resta * precio, plataDeSobra(W.a[casa]) * 0.4);
    if (x < 5) continue;
    const y = cobra(casa, x);
    socios[casa] = (socios[casa] || 0) + y / precio;
    resta -= y / precio;
  }
  if (resta > 0.002 && W.r.ied > 0) {
    const paraAfuera = resta * (1 - miedoAExpropiacion(W)),
      y = cobra('ext', paraAfuera * precio);
    socios.ext = (socios.ext || 0) + y / precio;
    resta -= y / precio;
  }
  return parte - resta;
}
function empiezaACotizar(W, empresa, porciento) {
  // los dueños ofrecen una parte y la empresa empieza a cotizar
  const B = W.bol,
    cuenta = W.a[empresa],
    socios = W.own[empresa];
  if (!socios || cuenta.shut || B.on[empresa] || W.pro.reg !== 'priv' || W.pro.wk[empresa] || !(porciento > 0)) return false;
  const precio = valorDelFondo(W, empresa),
    antes = Object.entries(socios),
    parte = porciento / 100;
  const vendido = colocaAcciones(W, empresa, parte, precio, (comprador, x) => {
    let y = 0;
    for (const [socio, suParte] of antes)
      if (socio !== comprador) y += pagaA(W, comprador, socio, x * suParte, 'Compra de acciones', cuenta.n);
    return y;
  });
  if (vendido < 0.01) return false;
  for (const [socio, suParte] of antes) {
    socios[socio] -= vendido * suParte;
    if (socios[socio] < 1e-6) delete socios[socio];
  }
  emparejaPartes(W, empresa);
  B.on[empresa] = 1;
  B.n[empresa] = 1e4;
  B.p[empresa] = precio;
  B.h[empresa] = [+precio.toFixed(1)];
  B.p0[empresa] = precio;
  armaElDirectorio(W, empresa);
  anotaNovedad(W, empresa, `${cuenta.n} empezó a cotizar en la Bolsa: sus dueños vendieron ${Math.round(vendido * 100)}%.`, 'regla');
  return true;
}
function emiteAcciones(W, empresa, porciento) {
  // acciones nuevas: la plata entra a la empresa y los dueños de antes quedan con una parte más chica
  const cuenta = W.a[empresa],
    socios = W.own[empresa];
  if (!cotizaEnBolsa(W, empresa) || cuenta.k !== 'empresa' || W.pro.reg !== 'priv') return false;
  const precio = valorDeEmpresa(W, empresa),
    parte = porciento / 100;
  let juntado = 0;
  const before = { ...socios };
  const vendido = colocaAcciones(W, empresa, parte, precio, (comprador, x) => {
    const y = pagaA(W, comprador, empresa, x, 'Emisión de acciones', cuenta.n);
    juntado += y;
    return y;
  });
  if (vendido < 0.005) return false;
  const factor = 1 + vendido;
  for (const socio in socios) socios[socio] /= factor;
  emparejaPartes(W, empresa);
  W.bol.p[empresa] = precio + juntado;
  W.bol.n[empresa] = (W.bol.n[empresa] || 1e4) * factor;
  inviertePlataNueva(W, empresa, juntado);
  armaElDirectorio(W, empresa);
  anotaNovedad(W, empresa, `${cuenta.n} emitió acciones nuevas y juntó $${plataAbreviada(Math.round(juntado))} para crecer.`, 'bien');
  return true;
}
const emparejaPartes = (W, empresa) => {
  const socios = W.own[empresa],
    total = sumaDe(Object.values(socios));
  if (total > 0) for (const socio in socios) socios[socio] /= total;
};
function inviertePlataNueva(W, empresa, x) {
  // usa plata nueva para máquinas, obras y gente
  const cuenta = W.a[empresa],
    y =
      pagaA(W, empresa, PAPEL.fabrica, empresa === PAPEL.fabrica ? 0 : x * 0.3, 'Compra de máquinas') +
      pagaA(W, empresa, ganadorDeLaObra(W), CONSTRUCTORAS.includes(empresa) ? 0 : x * 0.2, 'Obras en la empresa'),
    z = pagaA(W, empresa, 'ext', dolaresParaImportar(W, x * 0.2), 'Importación de máquinas');
  W.imp += z;
  cuenta.maq *= 1 + Math.min(0.4, (0.1 * (y + z)) / (cuenta.costM || 1));
  abreBusqueda(W, empresa, 1, ' por la ampliación');
  if (STEADY.includes(empresa)) cuenta.n0++;
}
function vendeAFuturo(W, meses) {
  if (W.bol.gr.fwd || !(meses > 0) || !hay(W, PAPEL.estancia) || !hay(W, PAPEL.aceitera)) return false;
  W.bol.gr.fwd = { p: W.bol.gr.p, left: meses, n: meses };
  anotaNovedad(
    W,
    PAPEL.estancia,
    `La estancia le vendió a la aceitera la cosecha de los próximos ${meses} meses al precio de hoy.`,
    'regla'
  );
  return true;
}
const indiceDeLaBolsa = W => {
  const cotizadas = Object.keys(W.bol.on).filter(f => cotizaEnBolsa(W, f));
  return cotizadas.length ? (sumaDe(cotizadas.map(f => W.bol.p[f] / W.bol.p0[f])) / cotizadas.length) * 100 : 0;
};

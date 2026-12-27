/* Economía Espejo · Construir, comprar, alquilar. */
'use strict';

// ───────── viviendas ─────────
const CHICA = 0.6; // la casa chica de un hijo, contra una común
const valorDeCasa = (W, casa) =>
  W.hp * (KAS[W.a[casa].niv] || 1) * (W.a[casa].chi ? CHICA : 1) * (W.bar.cal < 2 && BARRIO.includes(casa) ? 0.92 : 1);
const costoDeObra = W => (COSTO_DE_CASA * W.px[ganadorDeLaObra(W)]) / 1; // lo que sale construir hoy una casa común
const terrenosVacios = W => hogares(W).filter(h => W.a[h].lot === 1 && !W.a[h].obr); // terrenos donde todavía no hay nada
const casasLibres = W => hogares(W).filter(h => !W.a[h].np && !W.a[h].lot && h !== 'h19');
const paraQuien = W => casasLibres(W).filter(h => W.a[h].niv !== 'country'); // adonde puede mudarse quien recién empieza
function urbaniza(W) {
  // el Estado lleva luz, agua, gas y cloacas, abre calles y entrega la escritura a quien vive ahí
  const villa = hogares(W).filter(h => W.a[h].sin);
  if (!villa.length || villa.some(h => W.a[h].urb)) return false;
  for (const casa of villa) W.a[casa].urb = 12;
  anotaNovedad(W, 'gob', 'Empieza la urbanización de la villa: un año de obras.', 'bien');
  return true;
}
function prestaParaVivienda(W, casa, x) {
  // el banco crea la plata y la deuda queda atada a la casa
  const cuenta = W.a[casa],
    banco = W.a[cuenta.bank],
    tasa = reglaPara(W, 'thi', cuenta.bank),
    credito = reglaPara(W, 'cre', cuenta.bank) / 100;
  if (
    W.r.tru ||
    W.r.cor ||
    W.fear > 0.3 ||
    credito < 0.3 ||
    tasa < W.r.tasa * 0.6 + 1 ||
    liquidezDelBanco(banco) < 0.5 ||
    cupoDeCredito(W, cuenta.bank) < x ||
    patrimonioFinanciero(W, cuenta.bank) / Math.max(1, banco.loans + banco.bonos + x) < 0.08
  )
    return 0;
  const cuota = Math.max(26, x / 180);
  if (x * tasaMensual(tasa) + cuota + cuenta.loan * 0.1 > 0.3 * cuenta.y) return 0;
  cuenta.hipo += x;
  cuenta.hq = Math.max(cuenta.hq || 26, cuota);
  cuenta.dep += x;
  banco.loans += x;
  banco.deps += x;
  W.newCred += x;
  if (W.log) {
    const asiento = { d: W.day, f: cuenta.bank, t: casa, x, k: 'Crédito para vivienda' };
    W.tx.push(asiento);
    W.ev.push(asiento);
  }
  return x;
}
function compraUnaCasa(W, id, comprador) {
  // compra de una casa: la que alquila, o una vacía para alquilarla
  const cuentaCasa = W.a[id],
    cuenta = W.a[comprador],
    precio = valorDeCasa(W, id),
    dueño = cuentaCasa.prop;
  if (
    W.pro.reg === 'nada' ||
    (W.pro.reg !== 'priv' && id !== comprador) ||
    !cuentaCasa ||
    !cuenta ||
    cuentaCasa.lot ||
    dueño === comprador ||
    cuenta.k !== 'hogar' ||
    !cuenta.np ||
    (cuentaCasa.np && cuentaCasa.prop === id)
  )
    return false;
  const colchon = 0.8 * (cuenta.fijo || 400),
    falta = precio * 1.03 + colchon - cuenta.dep;
  if (falta > 0 && (id !== comprador || falta > 0.8 * precio || !prestaParaVivienda(W, comprador, falta))) return false;
  pagaA(W, comprador, dueño, precio, 'Compra de casa');
  pagaA(W, comprador, PAPEL.inmobiliaria, Math.min(precio * 0.03, cuenta.dep), 'Comisión inmobiliaria');
  cuentaCasa.prop = comprador;
  if (cuentaCasa.np) cuentaCasa.alq = id === comprador ? null : comprador;
  if (id === comprador) {
    cuentaCasa.owe = 0;
    cuentaCasa.dueno = 1;
  }
  W.hs++;
  anotaNovedad(
    W,
    comprador,
    `${cuenta.n} compró ${id === comprador ? 'la casa que alquilaba' : cuentaCasa.np ? 'la casa donde vive ' + cuentaCasa.n : 'una casa para alquilar'} por $${plataAbreviada(Math.round(precio))}.`,
    'bien'
  );
  return true;
}
function empiezaUnaObra(W, id, encargante, finde, destinatario) {
  // empieza una obra en un terreno libre
  const terreno = W.a[id],
    cuenta = W.a[encargante];
  if (
    !terreno ||
    terreno.lot !== 1 ||
    terreno.obr ||
    !cuenta ||
    (encargante !== 'gob' && (W.pro.reg === 'nada' || (W.pro.reg !== 'priv' && !finde)))
  )
    return false;
  const precioLote = precioDelLote(W, terreno);
  if (encargante !== 'gob' && (cuenta.dep || 0) < precioLote + (costoDeObra(W) / 6) * (destinatario === undefined ? 1 : CHICA))
    return false;
  if (encargante !== terreno.prop)
    (encargante === 'gob' ? (pueblo, pagador, cobrador, ...z) => pagaElEstado(pueblo, cobrador, ...z) : pagaA)(
      W,
      encargante,
      terreno.prop,
      precioLote,
      terreno.prop === 'gob' ? 'Venta de tierra fiscal' : 'Compra de tierra',
      'terreno para una casa'
    );
  terreno.prop = encargante;
  terreno.obr = { who: encargante, left: 14, f: ganadorDeLaObra(W), fin: finde ? 1 : 0, para: destinatario };
  terreno.n = 'Obra en construcción';
  const duenoFuturo =
    destinatario === undefined
      ? encargante === 'gob'
        ? 'el Gobierno, que la va a alquilar a mitad de precio'
        : cuenta.n
      : `${(W.p.find(p => p.id === destinatario) || cuenta).n}, que hasta ahora vive en ${cuenta.n}`;
  anotaNovedad(
    W,
    terreno.obr.f,
    `${W.a[terreno.obr.f].n} empieza una casa ${finde ? 'de fin de semana ' : ''}para ${duenoFuturo}.`,
    'bien'
  );
  return true;
}
function terminaLaObra(W, casa, cuentaObra) {
  const cuenta = W.a[casa],
    obra = cuenta.obr;
  delete cuenta.obr;
  cuenta.lot = obra.fin ? 2 : 0;
  cuenta.n = obra.fin ? 'Casa de fin de semana' : 'Casa vacía';
  cuenta.s = '';
  if (obra.who === 'gob') cuenta.pub = 1;
  cuenta.chi = obra.para !== undefined ? 1 : 0;
  W.built++;
  const hijo = sinCasa(W).find(p => p.id === obra.para);
  anotaNovedad(
    W,
    obra.f,
    `${W.a[obra.f].n} terminó una casa ${obra.fin ? 'de fin de semana' : 'nueva'} para ${obra.who === 'gob' ? 'el Gobierno' : cuentaObra.n}.`,
    'bien'
  );
  if (hijo && hijo.h === obra.who) preguntas.hayCasaPara(W, casa, [hijo, ...sinCasa(W).filter(p => p.h !== hijo.h)]);
}
function avanzaLaObra(W, casa) {
  const cuenta = W.a[casa],
    obra = cuenta.obr;
  if (!obra) return;
  let cuentaObra = W.a[obra.who];
  if (cuentaObra.k === 'hogar' && !cuentaObra.np) {
    obra.who = cuenta.prop = 'gob';
    cuentaObra = W.a.gob;
  }
  if (W.a[obra.f].shut || !trabajanHoy(W, obra.f).length) obra.f = ganadorDeLaObra(W);
  if (!trabajanHoy(W, obra.f).length) return;
  const porMes = (COSTO_DE_CASA / 14) * W.px[obra.f] * (obra.fin ? 0.6 : obra.para !== undefined ? CHICA : 1),
    x = porMes * Math.min(1, obra.left);
  let avance = 1;
  /* la obra avanza lo que se pagó */ if (obra.who === 'gob') pagaElEstado(W, obra.f, x, 'Construcción de viviendas');
  else if (reunePlata(W, obra.who, x) < x * 0.98) {
    if (!obra.st) anotaNovedad(W, obra.who, `Se frenó la obra de ${cuentaObra.n}: no llega a pagarla.`, 'mal');
    obra.st = 1;
    return;
  } else
    avance =
      (pagaA(W, obra.who, obra.f, Math.min(x, Math.max(0, cuentaObra.dep)), 'Construcción de viviendas') / x) *
      Math.min(1, obra.left); /* si juntó casi toda la cuota, paga lo que tiene y la obra avanza esa parte */
  obra.st = 0;
  obra.left -= avance;
  // si lo que falta es menos que el pago más chico que existe, la casa está paga
  if (obra.left * porMes <= 0.005) terminaLaObra(W, casa, cuentaObra);
}
function urbanizaLaVilla(W) {
  for (const casa of hogares(W)) {
    const cuenta = W.a[casa];
    if (!cuenta.urb) continue;
    const constructora = ganadorDeLaObra(W);
    if (!trabajanHoy(W, constructora).length) continue;
    pagaElEstado(W, constructora, ((COSTO_DE_CASA * FIJO.vUrb) / 12) * W.px[constructora], 'Obra pública', 'urbanización de la villa');
    if (--cuenta.urb > 0) continue;
    delete cuenta.urb;
    cuenta.sin = 0;
    cuenta.niv = 'bajo';
    cuenta.am = 0.6;
    cuenta.prop = W.pro.reg === 'nada' ? 'gob' : cuenta.np ? casa : 'gob';
    if (!hogares(W).some(k => W.a[k].sin))
      anotaNovedad(W, 'gob', 'Terminó la urbanización: la villa tiene luz, agua, gas y escrituras.', 'bien');
  }
}
function avanzanLasObras(W) {
  // avance de las obras: se paga por mes y, si no hay plata o no hay constructora, se frena
  urbanizaLaVilla(W);
  for (const casa of hogares(W)) avanzaLaObra(W, casa);
}
const yieldH = W => (12 * W.r.alq * W.alqIdx * 0.8) / Math.max(W.hp, costoDeObra(W)); // lo que rinde por año una casa alquilada, sobre lo que cuesta
function mercadoDeViviendas(W) {
  // una vez por mes: precio, compras y obras nuevas
  const vacias = casasLibres(W).length,
    renta = (W.r.alq * W.alqIdx * 12 * 0.8) / (W.r.tasa * 0.0023 + 0.023),
    precioJusto = Math.sqrt(1.15 * costoDeObra(W) * acotaEntre(renta, 1000, 1e9)) * acotaEntre(1.12 - 0.06 * vacias, 0.8, 1.12);
  W.hp += (precioJusto - W.hp) * 0.06;
  const casas = hogaresHabitados(W).filter(h => h !== 'h19');
  for (const casa of casas)
    if (
      W.a[casa].alq &&
      W.a[W.a[casa].prop].k !== 'gob' &&
      tiraDado(W, 'casa' + casa) < 0.12 &&
      (W.a[W.a[casa].prop].k !== 'hogar' || tiraDado(W, 'vende' + casa) < 0.3)
    )
      compraUnaCasa(W, casa, casa);
  const y = yieldH(W),
    alDeposito = tasaDeposito(W) * 12,
    rico = casas.filter(h => W.a[h].dep > 1.6 * W.hp && reglaPara(W, 'expe', h) > -40).sort((p, q) => W.a[q].dep - W.a[p].dep)[0];
  if (rico && y > (alDeposito + 0.04) * 0.385) {
    const libres = casasLibres(W).filter(h => W.a[h].prop === PAPEL.inmobiliaria);
    if (libres.length && tiraDado(W, 'inversor') < 0.15) compraUnaCasa(W, libres[0], rico);
    else if (
      vacias <= 2 &&
      hogares(W).filter(h => W.a[h].obr).length < 1 + Math.min(2, Math.floor(sinCasa(W).length / 8)) &&
      W.hp > costoDeObra(W) * 1.02 &&
      tiraDado(W, 'obra') < 0.2
    ) {
      const lote = terrenosVacios(W)[0];
      if (lote) empiezaUnaObra(W, lote, rico);
    }
  }
  const fs = casas.find(
    casa =>
      W.a[casa].dep > 0.7 * costoDeObra(W) + 0.15 * W.hp + 2.5 * (W.a[casa].fijo || 400) &&
      reglaPara(W, 'expe', casa) > -20 &&
      !hogares(W).some(k => W.a[k].prop === casa && (W.a[k].lot === 2 || W.a[k].obr)) &&
      tiraDado(W, 'finde' + casa) < (W.r.s_fin / 100) * 0.05
  );
  if (fs) {
    const lote = terrenosVacios(W).pop();
    if (lote) empiezaUnaObra(W, lote, fs, 1);
  }
  for (const casa of hogares(W)) {
    const cuenta = W.a[casa],
      cuentaDueño = W.a[cuenta.prop];
    if (cuenta.lot === 2 && cuentaDueño && cuentaDueño.k === 'hogar' && cuentaDueño.np) {
      const constructora = constructoraElegida(W, casa);
      W.cons += pagaA(W, cuenta.prop, constructora, Math.min(0.0015 * W.hp, cuentaDueño.dep * 0.1), 'Arreglos de la casa');
    }
  }
  W.vv = (W.vv || 0) + W.r.viv / 12;
  if (W.vv >= 1) {
    const lote = terrenosVacios(W).find(h => W.a[h].prop === 'gob') || terrenosVacios(W)[0];
    if (lote) empiezaUnaObra(W, lote, 'gob');
    W.vv -= 1;
  }
}

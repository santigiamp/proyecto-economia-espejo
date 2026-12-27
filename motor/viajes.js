/* Economía Espejo · Los viajes: quién planea irse, cuándo sale y cuándo vuelve. */
'use strict';

// ───────── viajes y ahorro en dólares ─────────
const VIA = { avion: ['Avión', 130, 26], bus: ['Ómnibus', 35, 13], auto: ['Auto', 12, 13] }; // pasaje y gasto por persona y por día, a precios iniciales
const costoDelViaje = (W, cuantos, dias, medio) => (cuantos * (VIA[medio][1] + VIA[medio][2] * dias) * W.tc) / TC0;
function plan(W, casa, ids, desde, hasta, medio) {
  // reserva un viaje; se paga al salir y durante la estadía
  if (!(hasta > desde) || desde <= W.day || !VIA[medio] || (medio === 'auto' && !autoAnda(W.a[casa]))) return false;
  ids =
    ids && ids.length
      ? ids
      : deCasa(W, casa)
          .slice()
          .map(p => p.id);
  if (!ids.length) return false;
  W.trips.push({ id: W.tid++, h: casa, ids, from: desde, to: Math.min(hasta, desde + 90), via: medio });
  return true;
}
function terminaElViaje(W, viaje, viajan, motivo) {
  viajan.forEach(p => {
    p.away = 0;
    p.vac = 0;
  });
  W.trips = W.trips.filter(x => x !== viaje);
  if (motivo) anotaNovedad(W, viaje.h, motivo, 'mal');
}
function saleDeViaje(W, viaje, viajan, nombre) {
  // paga el pasaje y parte; dice si pudo
  const cuenta = W.a[viaje.h],
    cuantos = viajan.length,
    termina = motivo => terminaElViaje(W, viaje, viajan, motivo);
  const pasaje = (cuantos * VIA[viaje.via][1] * W.tc) / TC0,
    semana = (cuantos * VIA[viaje.via][2] * 7 * W.tc) / TC0;
  if (viajan.some(p => p.sick) || (viaje.via !== 'auto' && cupoDeDolares(W, viaje.h, pasaje + semana) < (pasaje + semana) * 0.5)) {
    termina(viajan.some(p => p.sick) ? `${nombre} suspendió el viaje por enfermedad.` : `${nombre} no pudo viajar: no consiguió dólares.`);
    return false;
  }
  if (cuenta.dep < pasaje + semana) pagaConTarjeta(W, viaje.h, pasaje + semana - cuenta.dep);
  if (cuenta.dep < pasaje) {
    termina(`${nombre} suspendió el viaje: no le alcanzó la plata.`);
    return false;
  }
  if (viaje.via === 'bus' && !hay(W, PAPEL.colectivo)) {
    termina(`${nombre} no pudo viajar: no hay colectivo.`);
    return false;
  }
  if (viaje.via === 'avion') gastaAfuera(W, viaje.h, pasaje, 'Pasajes');
  else
    vendeAlHogar(
      W,
      viaje.h,
      viaje.via === 'bus' ? PAPEL.colectivo : PAPEL.combustible,
      pasaje,
      viaje.via === 'bus' ? 'Pasajes' : 'Nafta y gasoil'
    );
  viaje.on = 1;
  cuenta.trip = W.day;
  viajan.forEach(p => {
    p.away = 1;
    if (p.job) p.vac = 1;
  });
  anotaNovedad(W, viaje.h, `${nombre} salió de viaje en ${VIA[viaje.via][0].toLowerCase()}.`, 'bien');
  return true;
}
function pagaLaEstadia(W, viaje, viajan, nombre) {
  // una semana de gastos; si no alcanza, vuelven antes
  const cuenta = W.a[viaje.h],
    cuantos = viajan.length,
    termina = motivo => terminaElViaje(W, viaje, viajan, motivo);
  const gasto = (cuantos * VIA[viaje.via][2] * Math.min(7, viaje.to - W.day) * W.tc) / TC0;
  if (cuenta.dep < gasto) pagaConTarjeta(W, viaje.h, gasto - cuenta.dep);
  const x = gastaAfuera(W, viaje.h, Math.min(gasto, cuenta.dep), 'Gastos de viaje');
  if (x < gasto * 0.4) termina(`${nombre} volvió antes: ${cuenta.dep < gasto * 0.5 ? 'se quedó sin plata' : 'llegó al tope de dólares'}.`);
}
function salenDeViaje(W) {
  const viajeros = viaje => W.p.filter(p => viaje.ids.includes(p.id) && p.h === viaje.h);
  for (const viaje of W.trips.slice()) {
    if (W.day < viaje.from) continue;
    const viajan = viajeros(viaje),
      cuenta = W.a[viaje.h];
    if (!viajan.length) {
      terminaElViaje(W, viaje, viajan);
      continue;
    }
    const nombre = viajan.length === 1 ? viajan[0].n + ' ' + viajan[0].ap : cuenta.n;
    if (!viaje.on && !saleDeViaje(W, viaje, viajan, nombre)) continue;
    if (W.day >= viaje.to) {
      terminaElViaje(W, viaje, viajan);
      anotaNovedad(W, viaje.h, `${nombre} volvió del viaje.`, '');
      continue;
    }
    if ((W.day - viaje.from) % 7 === 0) pagaLaEstadia(W, viaje, viajan, nombre);
  }
}
function planeanVacaciones(W, casas) {
  // al empezar enero, febrero y julio cada hogar mira si puede
  const fecha = fechaDelDia(W.day);
  if (![0, 1, 6].includes(fecha.m)) return;
  for (const casa of casas) {
    const cuenta = W.a[casa],
      cuantos = cuenta.np,
      dias = 7 + Math.floor(tiraDado(W, 'largo' + casa) * 8);
    if (
      W.day - cuenta.trip < 270 ||
      W.trips.some(t => t.h === casa) ||
      casa === 'h19' ||
      casa === FIJA ||
      tiraDado(W, 'viaje' + casa) >
        (((fecha.m === 6 ? 0.3 : 0.45) * W.r.s_via) / 100) * gustoDeLaCasa(W, cuenta, 'via') * (1 + reglaPara(W, 'expe', casa) / 100)
    )
      continue;
    const medio = cuenta.dep > 3.2 * costoDelViaje(W, cuantos, dias, 'avion') ? 'avion' : cuenta.dur.auto ? 'auto' : 'bus';
    if (cuenta.dep < 2.2 * costoDelViaje(W, cuantos, dias, medio) || cuenta.y < (cuenta.fijo || 1e9) * 1.7) continue;
    const desde = W.day + (fecha.m === 6 ? 9 : 2) + Math.floor(tiraDado(W, 'sale' + casa) * (fecha.m === 6 ? 6 : 14));
    plan(W, casa, null, desde, desde + dias, medio);
  }
}

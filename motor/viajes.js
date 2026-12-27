/* Economía Espejo · Los viajes: quién planea irse, cuándo sale y cuándo vuelve. */
'use strict';

// ───────── viajes y ahorro en dólares ─────────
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
  const problema = viajan.some(p => p.sick)
    ? 'suspendió el viaje por enfermedad'
    : compraPasajes(W, viaje.h, viajan.length, viaje.via);
  if (problema) {
    terminaElViaje(W, viaje, viajan, `${nombre} ${problema}.`);
    return false;
  }
  viaje.on = 1;
  W.a[viaje.h].trip = W.day;
  viajan.forEach(p => {
    p.away = 1;
    if (p.job) p.vac = 1;
  });
  anotaNovedad(W, viaje.h, `${nombre} salió de viaje en ${VIA[viaje.via][0].toLowerCase()}.`, 'bien');
  return true;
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
    if ((W.day - viaje.from) % 7) continue;
    // cada semana paga la que viene; si no alcanza, vuelven antes
    const problema = pagaLaEstadia(W, viaje.h, viajan.length, viaje.via, Math.min(7, viaje.to - W.day));
    if (problema) terminaElViaje(W, viaje, viajan, `${nombre} volvió antes: ${problema}.`);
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

/* Economía Espejo · Lo que cuesta viajar: el pasaje y la estadía. Quién viaja y cuándo lo decide la vida. */
'use strict';

const VIA = { avion: ['Avión', 130, 26], bus: ['Ómnibus', 35, 13], auto: ['Auto', 12, 13] }; // pasaje y gasto por persona y por día, a precios iniciales
const costoDelViaje = (W, cuantos, dias, medio) => (cuantos * (VIA[medio][1] + VIA[medio][2] * dias) * W.tc) / TC0;
function compraPasajes(W, casa, cuantos, medio) {
  // paga el pasaje. Devuelve por qué no pudo, o nada si pudo
  const cuenta = W.a[casa],
    pasaje = (cuantos * VIA[medio][1] * W.tc) / TC0,
    semana = (cuantos * VIA[medio][2] * 7 * W.tc) / TC0;
  if (medio !== 'auto' && cupoDeDolares(W, casa, pasaje + semana) < (pasaje + semana) * 0.5) return 'no pudo viajar: no consiguió dólares';
  if (cuenta.dep < pasaje + semana) pagaConTarjeta(W, casa, pasaje + semana - cuenta.dep);
  if (cuenta.dep < pasaje) return 'suspendió el viaje: no le alcanzó la plata';
  if (medio === 'bus' && !hay(W, PAPEL.colectivo)) return 'no pudo viajar: no hay colectivo';
  if (medio === 'avion') gastaAfuera(W, casa, pasaje, 'Pasajes');
  else if (medio === 'bus') vendeAlHogar(W, casa, PAPEL.colectivo, pasaje, 'Pasajes');
  else vendeAlHogar(W, casa, PAPEL.combustible, pasaje, 'Nafta y gasoil');
}
function pagaLaEstadia(W, casa, cuantos, medio, dias) {
  // los gastos de esos días. Devuelve por qué no alcanzó, o nada si alcanzó
  const cuenta = W.a[casa],
    gasto = (cuantos * VIA[medio][2] * dias * W.tc) / TC0;
  if (cuenta.dep < gasto) pagaConTarjeta(W, casa, gasto - cuenta.dep);
  const pagado = gastaAfuera(W, casa, Math.min(gasto, cuenta.dep), 'Gastos de viaje');
  if (pagado < gasto * 0.4) return cuenta.dep < gasto * 0.5 ? 'se quedó sin plata' : 'llegó al tope de dólares';
}

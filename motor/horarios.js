/* Economía Espejo · A qué hora sale cada casa a hacer lo suyo. No cambia la economía: lo usa el mapa. */
'use strict';

const horaSalida = (W, casa, salida) => {
  // a qué hora: quien trabaja, a la salida o el sábado; los demás, a la mañana o a la tarde
  const costumbre = fija(W, 'rh' + salida + casa),
    ruido = tiraDado(W, 'rh' + salida + casa) * 0.8;
  if (salida === 'bar') return 20.4 + costumbre * 1.4 + ruido * 0.5;
  if (salida === 'don') return 11.6 + costumbre * 0.8;
  const diaSemana = fechaDelDia(W.day).wd;
  return trabajanTodos(W, casa) && diaSemana > 0 && diaSemana < 6
    ? 16.4 + costumbre * 2 + ruido
    : costumbre < 0.6
      ? 8.8 + costumbre * 4.6 + ruido
      : 15.8 + (costumbre - 0.6) * 6 + ruido;
};

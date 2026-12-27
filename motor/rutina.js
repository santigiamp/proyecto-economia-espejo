/* Economía Espejo · La rutina de cada casa: qué día sale a cada cosa. Depende de si todos trabajan, de la plata que queda y de sus costumbres. Si llueve fuerte o está cerrado, lo deja para otro día, cada una el que le quede bien. */
'use strict';

const quedan = (W, casa) => deCasa(W, casa).filter(p => !p.away),
  trabajanTodos = (W, casa) => {
    const adultos = quedan(W, casa).filter(p => p.age >= 18);
    return adultos.length > 0 && adultos.every(p => p.job);
  };
const malTiempo = W => {
  const cielo = W.sky;
  return (
    !!cielo &&
    !cielo.one &&
    cielo.k !== 'sequia' &&
    cielo.k !== 'helada' &&
    W.day - cielo.d <= (cielo.k === 'inundacion' ? 2 : 1) &&
    W.day >= cielo.d
  );
}; // ese día y el siguiente nadie sale a hacer mandados
const elige = (W, clave, opciones) => {
  let x = fija(W, clave);
  for (const [dia, peso] of opciones) if ((x -= peso) < 0) return dia;
  return opciones[0][0];
}; // siempre lo mismo para la misma casa
const diaSuper = (W, casa) =>
  elige(
    W,
    'rsup' + casa,
    trabajanTodos(W, casa)
      ? [
          [6, 0.3],
          [5, 0.18],
          [1, 0.12],
          [2, 0.12],
          [3, 0.12],
          [4, 0.12],
          [0, 0.04]
        ]
      : [
          [1, 0.18],
          [2, 0.18],
          [3, 0.18],
          [4, 0.18],
          [5, 0.16],
          [6, 0.12]
        ]
  );
const noche = (W, casa) =>
  elige(W, 'rbar' + casa, [
    [6, 0.32],
    [5, 0.28],
    [4, 0.14],
    [0, 0.1],
    [3, 0.08],
    [2, 0.08]
  ]); // qué noche sale cada casa
function vaAlSuper(W, casa) {
  // una vez por semana, su día. Si no pudo, vuelve cuando puede, y no espera a quedarse sin nada
  const cuenta = W.a[casa];
  if (cuenta.sp !== undefined && W.day >= cuenta.sp) {
    if (cerrado(W, PAPEL.super) || malTiempo(W) || !quedan(W, casa).length) return false;
    delete cuenta.sp;
    cuenta.us = W.day;
    cuenta.fu = 1;
    return true;
  } /* dijo que iba este día */
  const dias = cuenta.us === undefined ? 5 : W.day - cuenta.us;
  if (dias < 4 || (fechaDelDia(W.day).wd !== diaSuper(W, casa) && dias < 7)) return false;
  if (cerrado(W, PAPEL.super) || malTiempo(W) || !quedan(W, casa).length) return false;
  if (dias < 9 && tiraDado(W, 'rsup' + casa) > (dias > 7 ? 0.55 : 0.92)) return false;
  cuenta.us = W.day;
  return true;
}
function saleA(W, casa, salida) {
  // ¿hoy esta casa sale a esto? Una vez por mes, desde el día que acostumbra
  const [x, y, lugar] = SALIDAS[salida],
    fecha = calW(W, W.day),
    esteMes = fecha.y * 12 + fecha.m,
    cuenta = W.a[casa],
    agenda = (cuenta.ag = cuenta.ag || {});
  if (agenda[salida] === esteMes) return false;
  if (!fecha.last) {
    if (
      fecha.d < x + Math.floor(fija(W, 'r' + salida + casa) * (y - x + 1)) ||
      malTiempo(W) ||
      (lugar && cerrado(W, lugar)) ||
      !quedan(W, casa).some(p => p.age > 13 && (salida === 'rem' || !p.sick))
    )
      return false;
    if (
      salida === 'don'
        ? fecha.wd !== 0
        : fecha.wd === 0 ||
          tiraDado(W, 'r' + salida + casa) >
            (trabajanTodos(W, casa) ? (fecha.wd === 6 ? 0.75 : 0.3) : fecha.wd === 6 ? 0.3 : 0.6) *
              (cuenta.dep < (cuenta.fijo || 400) * 0.15 ? 0.3 : 1)
    )
      return false;
  }
  agenda[salida] = esteMes;
  return true;
}
function alBar(W, casa) {
  // su noche de la semana; si llueve fuerte, la que sigue
  const cuenta = W.a[casa];
  if (fechaDelDia(W.day).wd !== noche(W, casa) && !cuenta.bp) return false;
  if (malTiempo(W)) {
    cuenta.bp = 1;
    return false;
  }
  delete cuenta.bp;
  return quedan(W, casa).length > 0;
}
function conRutina(W) {
  // una partida que venía de antes, cuando salían todos el mismo día: lo de este mes que ya se hizo no se repite
  if (W.rut) return;
  W.rut = 1;
  const fecha = fechaDelDia(W.day),
    desde = { com: 22, ofi: 11, rem: 14, dur: 23, don: 5 };
  hogares(W).forEach((casa, i) => {
    const cuenta = W.a[casa];
    if (!cuenta) return;
    cuenta.ag = {};
    for (const salida in desde) if (fecha.d >= desde[salida]) cuenta.ag[salida] = fecha.y * 12 + fecha.m;
    if (W.day > 7) cuenta.us = W.day - (((W.day % 7) - (i % 7) + 7) % 7);
    delete cuenta.pnd;
  });
}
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

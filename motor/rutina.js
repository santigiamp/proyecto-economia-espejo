/* Economía Espejo · La rutina de cada casa: qué día sale a cada cosa. Depende de si todos trabajan, de la plata que queda y de sus costumbres. Si llueve fuerte o está cerrado, lo deja para otro día, cada una el que le quede bien. */
'use strict';

const quedan = (W, h) => deCasa(W, h).filter(p => !p.away),
  trabajanTodos = (W, h) => {
    const l = quedan(W, h).filter(p => p.age >= 18);
    return l.length > 0 && l.every(p => p.job);
  };
const malTiempo = W => {
  const s = W.sky;
  return !!s && !s.one && s.k !== 'sequia' && s.k !== 'helada' && W.day - s.d <= (s.k === 'inundacion' ? 2 : 1) && W.day >= s.d;
}; // ese día y el siguiente nadie sale a hacer mandados
const elige = (W, k, l) => {
  let x = fija(W, k);
  for (const [d, q] of l) if ((x -= q) < 0) return d;
  return l[0][0];
}; // siempre lo mismo para la misma casa
const diaSuper = (W, h) =>
  elige(
    W,
    'rsup' + h,
    trabajanTodos(W, h)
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
const noche = (W, h) =>
  elige(W, 'rbar' + h, [
    [6, 0.32],
    [5, 0.28],
    [4, 0.14],
    [0, 0.1],
    [3, 0.08],
    [2, 0.08]
  ]); // qué noche sale cada casa
function vaAlSuper(W, h) {
  // una vez por semana, su día. Si no pudo, vuelve cuando puede, y no espera a quedarse sin nada
  const a = W.a[h];
  if (a.sp !== undefined && W.day >= a.sp) {
    if (cerrado(W, PAPEL.super) || malTiempo(W) || !quedan(W, h).length) return false;
    delete a.sp;
    a.us = W.day;
    a.fu = 1;
    return true;
  } /* dijo que iba este día */
  const n = a.us === undefined ? 5 : W.day - a.us;
  if (n < 4 || (cal(W.day).wd !== diaSuper(W, h) && n < 7)) return false;
  if (cerrado(W, PAPEL.super) || malTiempo(W) || !quedan(W, h).length) return false;
  if (n < 9 && dice(W, 'rsup' + h) > (n > 7 ? 0.55 : 0.92)) return false;
  a.us = W.day;
  return true;
}
function saleA(W, h, k) {
  // ¿hoy esta casa sale a esto? Una vez por mes, desde el día que acostumbra
  const [x, y, f] = SALIDAS[k],
    C = calW(W, W.day),
    m = C.y * 12 + C.m,
    a = W.a[h],
    g = (a.ag = a.ag || {});
  if (g[k] === m) return false;
  if (!C.last) {
    if (
      C.d < x + Math.floor(fija(W, 'r' + k + h) * (y - x + 1)) ||
      malTiempo(W) ||
      (f && cerrado(W, f)) ||
      !quedan(W, h).some(p => p.age > 13 && (k === 'rem' || !p.sick))
    )
      return false;
    if (
      k === 'don'
        ? C.wd !== 0
        : C.wd === 0 ||
          dice(W, 'r' + k + h) >
            (trabajanTodos(W, h) ? (C.wd === 6 ? 0.75 : 0.3) : C.wd === 6 ? 0.3 : 0.6) * (a.dep < (a.fijo || 400) * 0.15 ? 0.3 : 1)
    )
      return false;
  }
  g[k] = m;
  return true;
}
function alBar(W, h) {
  // su noche de la semana; si llueve fuerte, la que sigue
  const a = W.a[h];
  if (cal(W.day).wd !== noche(W, h) && !a.bp) return false;
  if (malTiempo(W)) {
    a.bp = 1;
    return false;
  }
  delete a.bp;
  return quedan(W, h).length > 0;
}
function conRutina(W) {
  // una partida que venía de antes, cuando salían todos el mismo día: lo de este mes que ya se hizo no se repite
  if (W.rut) return;
  W.rut = 1;
  const C = cal(W.day),
    V = { com: 22, ofi: 11, rem: 14, dur: 23, don: 5 };
  hogares(W).forEach((h, i) => {
    const a = W.a[h];
    if (!a) return;
    a.ag = {};
    for (const k in V) if (C.d >= V[k]) a.ag[k] = C.y * 12 + C.m;
    if (W.day > 7) a.us = W.day - (((W.day % 7) - (i % 7) + 7) % 7);
    delete a.pnd;
  });
}
const horaSalida = (W, h, k) => {
  // a qué hora: quien trabaja, a la salida o el sábado; los demás, a la mañana o a la tarde
  const c = fija(W, 'rh' + k + h),
    u = dice(W, 'rh' + k + h) * 0.8;
  if (k === 'bar') return 20.4 + c * 1.4 + u * 0.5;
  if (k === 'don') return 11.6 + c * 0.8;
  const wd = cal(W.day).wd;
  return trabajanTodos(W, h) && wd > 0 && wd < 6 ? 16.4 + c * 2 + u : c < 0.6 ? 8.8 + c * 4.6 + u : 15.8 + (c - 0.6) * 6 + u;
};

/* Economía Espejo · La libreta del pueblo: lo que lleva anotado para que alguien lo mire después. No cambia la economía: sin esto, los números dan lo mismo.
   Viaja con el pueblo porque los experimentos guardados lo traen adentro. Quien mira dice qué anotar, y acá se guarda. */
'use strict';
const TOPE_DE_MARCAS = 60, // cambios que se recuerdan
  TOPE_DE_SEMANAS = 130, // fotos de una por semana
  SEMANAS_ESPACIADAS = 70, // de ahí para atrás queda una de cada dos
  TOPE_DE_INSTANTES = 240, // fotos dentro del día
  INSTANTES_QUE_QUEDAN = 200,
  DIAS_DEL_MISMO_CAMBIO = 5; // tocar otra vez lo mismo en estos días es el mismo cambio

// ───── los pagos del día ─────
const anotaCadaPago = (W, anota) => {
  W.log = anota; // con esto, cada pago queda en W.ev con su explicación
};
const olvidaLosPagos = W => {
  W.ev = [];
};
const olvidaLosPagosConHora = W => {
  W.evh = null;
};
function ponHoraALosPagos(W, horaDe, guarda) {
  // horaDe: a qué hora se ve cada uno. guarda: si queda una copia con las horas
  const cantidad = W.ev.length;
  W.ev.forEach((pago, i) => {
    pago.h = horaDe(pago, i, cantidad);
  });
  W.ev.sort((uno, otro) => uno.h - otro.h);
  W.evh = guarda ? W.ev.map(({ f, t, x, k, h }) => ({ f, t, x, k, h })) : null;
}
const numeraLosPagos = W =>
  W.ev.forEach((pago, i) => {
    pago.i = i + 1; // cuál es, de cuántos hubo ese día
    pago.de = W.ev.length;
  });
function cuentaDesdeHoy(W) {
  // lo que cada uno cobra y paga se suma desde hoy. Devuelve cómo volver a la cuenta anterior
  const cuentaAnterior = [W.ac, W.ac0];
  W.ac = {};
  W.ac0 = W.day;
  return () => {
    [W.ac, W.ac0] = cuentaAnterior;
  };
}

// ───── los cambios que se fueron haciendo ─────
const ponMarcas = (W, marcas) => {
  W.marks = marcas;
};
function anotaMarca(W, clave, texto) {
  const ultima = W.marks.at(-1),
    fecha = fechaDelDia(W.day);
  if (ultima && ultima.key === clave && W.day - ultima.d <= DIAS_DEL_MISMO_CAMBIO) ultima.t = texto;
  else W.marks.push({ m: fecha.n + (fecha.d - 1) / 31, d: W.day, key: clave, t: texto });
  if (W.marks.length > TOPE_DE_MARCAS) W.marks.shift();
}
const nombraLaUltimaMarca = (W, texto) => {
  W.marks.at(-1).t = texto;
};

// ───── cómo venía todo ─────
const ponSemanas = (W, semanas) => {
  W.sem = semanas;
};
function anotaSemana(W, foto) {
  W.sem = (W.sem || []).filter(una => una.d !== W.day);
  W.sem.push(foto);
  if (W.sem.length > TOPE_DE_SEMANAS) W.sem = W.sem.filter((una, i) => i > SEMANAS_ESPACIADAS || i % 2);
}
const raleaLista = (lista, tope) => {
  while (lista.length > tope) {
    const corte = lista.length - Math.floor(tope / 3);
    lista = lista.filter((x, i) => i === 0 || i >= corte || i % 2 === 0);
  }
  return lista;
}; // lo viejo queda más espaciado
function anotaInstante(W, foto) {
  W.viv = (W.viv || []).filter(una => una.t < foto.t - 1e-6);
  W.viv.push(foto);
  if (W.viv.length > TOPE_DE_INSTANTES) W.viv = raleaLista(W.viv, INSTANTES_QUE_QUEDAN);
}
Object.assign(Motor, {
  anotaCadaPago,
  olvidaLosPagos,
  olvidaLosPagosConHora,
  ponHoraALosPagos,
  numeraLosPagos,
  cuentaDesdeHoy,
  ponMarcas,
  anotaMarca,
  nombraLaUltimaMarca,
  ponSemanas,
  anotaSemana,
  anotaInstante
});

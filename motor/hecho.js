/* Economía Espejo · Un hecho cualquiera del pueblo: qué pasa, dónde se ve, quién se entera, cuánto dura y qué cambia en lo material. Lo material sale de las mismas piezas que las leyes (`revisa`), combinadas. Qué hace cada uno al enterarse no está escrito acá: lo decide cada persona, con IA. */
'use strict';

const hechoHoy = W => (W.he && W.day >= W.he.d0 && W.day <= W.he.d1 ? W.he : null);
const leyesHoy = W => (W.nor || []).filter(l => !l.he),
  contar = (W, productos, dias) => {
    W.ojo = { g: productos, d1: W.day + dias, q: productos.map(() => 0), x: 0, h: {} };
  }; // contar: lleva la cuenta de lo que vende el súper mientras dura, con el hecho o sin él
function ocurre(W, hecho) {
  // hecho: { txt, tit, lu, ve, a, dias, reg, paso }. ve: 'puerta' (quien pasa por lu), 'todos' o 'les' (a quienes les toca, en a). paso: quiénes pasan por esa puerta en su camino de todos los días
  if (hechoHoy(W) || !hecho.txt || (hecho.ve === 'puerta' && W.a[hecho.lu] && W.a[hecho.lu].shut)) return false;
  const reg = enLista(hecho.reg),
    duracion = acotaEntre(Math.round(hecho.dias || 7), 1, 60),
    productos = enOferta(reg);
  W.he = {
    txt: String(hecho.txt).slice(0, 300),
    lu: hecho.lu || '',
    ve: hecho.ve,
    a: enLista(hecho.a),
    g: productos,
    dura: reg.some(r => !deUna(r)) ? 1 : 0,
    d: W.day,
    d0: W.day + 1,
    d1: W.day + duracion,
    paso: enLista(hecho.paso).slice(),
    v: {},
    cu: [],
    van: []
  };
  if (reg.length) sanciona(W, { tit: hecho.tit, txt: hecho.txt, reg, he: 1, fo: hecho.fondo ? 1 : 0, dias: W.he.dura ? duracion + 1 : 0 });
  anotaNovedad(W, hecho.lu && W.a[hecho.lu] ? hecho.lu : 'gob', W.he.txt, 'regla');
  return true;
}
const esFondo = reg => enLista(reg).some(r => r.queda) && enLista(reg).every(deUna),
  fondos = W => (W.queda || []).filter(q => q.fo); // un cambio de fondo: algo que llega y queda, como una técnica nueva. Lo sabe todo el pueblo
function vanYa(W, casas) {
  for (const casa of casas) {
    const cuenta = W.a[casa];
    if (cuenta.sp !== W.day || cerrado(W, PAPEL.super) || preguntas.hayMalTiempo(W) || !quedan(W, casa).length) continue;
    delete cuenta.sp;
    cuenta.us = W.day;
    cuenta.fu = 1;
    compraEnElSuper(W, casa);
  }
} // quien dijo «hoy», va hoy

/* Economía Espejo · Cosas que tiene la gente: que casi todos tengan celular, que los menores de 16 no, que muchos anden en bicicleta. Sirve para cualquier cosa que alguien lleve encima o use todos los días. No mueve plata: si alguien la compra, la regala o la paga, eso va con otra pieza. */
'use strict';

pieza('tiene', {
  ia: '{"v":"tiene","c":"la cosa, en singular","a":[hogares, grupos o casas],"desde":edad mínima,"hasta":edad máxima (130 si no hay),"x":qué parte de esas personas la tiene, de 0 a 100,"da":"internet" si con eso alcanza para conectarse,"queda":1 si es así de ahora en más; sin "queda" vale mientras dure la ley o el hecho}: qué cosas lleva encima o usa todos los días la gente. "casi todos" es 95, "nadie" es 0. A quien no entra en esas edades no le cambia nada: «solo desde los 16» son dos reglas, una para los mayores y otra con 0 para los menores. No mueve plata: si alguien la compra o la regala, eso va en otra regla.',
  falta: 'cuántos la tienen',
  queda: 1,
  limpia(W, r, o) {
    const z = limpiaCosa(r);
    return typeof z === 'string' ? z : !quien(W, o.a).some(id => W.a[id].k === 'hogar') ? 'eso vale para personas' : { ...o, ...z };
  },
  dice: (r, T) =>
    `${T.Q}: ${r.x >= 100 ? 'todos tienen' : r.x <= 0 ? 'nadie tiene' : `${T.nf(r.x)} de cada 100 tienen`} ${r.c}${r.desde > 0 && r.hasta < 130 ? `, entre los ${r.desde} y los ${r.hasta} años` : r.desde > 0 ? `, desde los ${r.desde} años` : r.hasta < 130 ? `, hasta los ${r.hasta} años` : ''}${T.s}.`,
  lleva: 1
});

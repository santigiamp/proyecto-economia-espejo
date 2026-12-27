/* Economía Espejo · Se pierde mercadería: se rompe una heladera, se inunda un depósito, se echa a perder la comida de una casa. Pasa una vez. La plata no se mueve: quien la perdió ya la había pagado, y reponerla la paga de nuevo. */
'use strict';

pieza('pierde', {
  ia: '{"v":"pierde","a":[quiénes: super, dist, coop o casas],"g":[números de producto] o ["todos"],"x":%}: por única vez se echa a perder esa parte de la mercadería que tienen guardada. "todo" es 100.',
  falta: 'qué parte se pierde',
  deUna: () => true,
  limpia(W, r, o, x) {
    const g = productos(r.g);
    if (!g.length) return 'no se sabe qué producto';
    if (!(x > 0)) return 'no se sabe qué parte se pierde';
    return quien(W, o.a).some(id => W.a[id].st || W.a[id].al) ? { ...o, g, x: Math.min(100, x) } : 'ahí no se guarda mercadería';
  },
  dice: (r, T) =>
    `${T.Q}: se pierde${r.x < 100 ? ` ${T.nf(r.x)}% de` : ''} lo que hay guardado de ${T.prods(r.g, 'todos los productos')}${T.s}.`,
  unaVez(W, r) {
    for (const id of quien(W, r.a, r.si)) {
      const s = W.a[id].st || W.a[id].al;
      if (Array.isArray(s)) for (const i of r.g) s[i] *= 1 - r.x / 100;
    }
  }
});

/* Economía Espejo · Se pierde mercadería: se rompe una heladera, se inunda un depósito, se echa a perder la comida de una casa. Pasa una vez. La plata no se mueve: quien la perdió ya la había pagado, y reponerla la paga de nuevo. */
'use strict';

pieza('pierde', {
  ia: '{"v":"pierde","a":[quiénes: super, dist, coop o casas],"g":[números de producto] o ["todos"],"x":%}: por única vez se echa a perder esa parte de la mercadería que tienen guardada. "todo" es 100.',
  falta: 'qué parte se pierde',
  deUna: () => true,
  limpia(W, regla, armada, x) {
    const elegidos = productos(regla.g);
    if (!elegidos.length) return 'no se sabe qué producto';
    if (!(x > 0)) return 'no se sabe qué parte se pierde';
    return quien(W, armada.a).some(id => W.a[id].st || W.a[id].al)
      ? { ...armada, g: elegidos, x: Math.min(100, x) }
      : 'ahí no se guarda mercadería';
  },
  dice: (regla, textos) =>
    `${textos.Q}: se pierde${regla.x < 100 ? ` ${textos.nf(regla.x)}% de` : ''} lo que hay guardado de ${textos.prods(regla.g, 'todos los productos')}${textos.s}.`,
  unaVez(W, regla) {
    for (const id of quien(W, regla.a, regla.si)) {
      const guardado = W.a[id].st || W.a[id].al;
      if (Array.isArray(guardado)) for (const i of regla.g) guardado[i] *= 1 - regla.x / 100;
    }
  }
});

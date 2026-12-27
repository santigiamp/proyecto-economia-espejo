/* Economía Espejo · Un lugar que anda a medias: una máquina rota, media jornada de luz, un paro que no es total. Si es la luz, el agua o el gas, a todo el pueblo le llega menos y cada lugar rinde menos según cuánto lo use. */
'use strict';

pieza('capacidad', {
  ia: '{"v":"capacidad","a":[lugares que trabajan],"x":%}: mientras dura, ese lugar puede hacer solo esa parte de lo que hace siempre: vende y produce menos. 0 es nada. En la represa, la planta de agua o el gas es la parte que le llega al pueblo («hay luz 6 horas por día» es 25).',
  falta: 'qué parte puede seguir haciendo',
  lugares: 1,
  limpia: (W, regla, armada, x) => (x >= 0 && x < 100 ? { ...armada, x } : 'no se sabe qué parte puede hacer'),
  dice(regla, textos) {
    const plural = regla.a.length > 1 || JUNTO[regla.a[0]] ? 'n' : '';
    return `${textos.Q}: puede${plural} hacer ${textos.nf(regla.x)}% de lo que hace${plural} siempre${textos.s}.`;
  },
  anda: (W, regla, ley, lugar) => (quien(W, regla.a, regla.si).includes(lugar) ? regla.x / 100 : 1)
});

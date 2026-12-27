/* Economía Espejo · Un lugar que anda a medias: una máquina rota, media jornada de luz, un paro que no es total. Si es la luz, el agua o el gas, a todo el pueblo le llega menos y cada lugar rinde menos según cuánto lo use. */
'use strict';

pieza('capacidad', {
  ia: '{"v":"capacidad","a":[lugares que trabajan],"x":%}: mientras dura, ese lugar puede hacer solo esa parte de lo que hace siempre: vende y produce menos. 0 es nada. En la represa, la planta de agua o el gas es la parte que le llega al pueblo («hay luz 6 horas por día» es 25).',
  falta: 'qué parte puede seguir haciendo',
  lugares: 1,
  limpia: (W, r, o, x) => (x >= 0 && x < 100 ? { ...o, x } : 'no se sabe qué parte puede hacer'),
  dice: (r, T) =>
    `${T.Q}: puede${r.a.length > 1 || JUNTO[r.a[0]] ? 'n' : ''} hacer ${T.nf(r.x)}% de lo que hace${r.a.length > 1 || JUNTO[r.a[0]] ? 'n' : ''} siempre${T.s}.`,
  anda: (W, r, l, f) => (quien(W, r.a, r.si).includes(f) ? r.x / 100 : 1)
});

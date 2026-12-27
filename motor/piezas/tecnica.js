/* Economía Espejo · Un cambio técnico: una máquina que hace rendir más el trabajo, lámparas que gastan menos luz, un envase que ahorra insumos, paneles que generan sin el río. Llega de a poco, según cuánto tarde en usarse. No mueve plata: comprar las máquinas va con otra pieza. */
'use strict';

const TECN = {
  rinde: ['rinde el trabajo', 'lugares'],
  luz: ['luz usa'],
  agua: ['agua usa'],
  gas: ['gas usa'],
  insumos: ['insumos usa', 'lugares'],
  nafta: ['nafta usa', 'lugares'],
  genera: ['genera']
}; // en qué puede cambiar: [cómo se cuenta, si vale solo para lugares que trabajan]
pieza('tecnica', {
  ia: '{"v":"tecnica","a":[lugares que trabajan, hogares o casas],"c":"rinde"|"luz"|"agua"|"gas"|"insumos"|"nafta"|"genera","x":%,"tarda":meses hasta que lo usan todos (0 si es de un día para el otro),"queda":1 si es así de ahora en más; sin "queda" vale mientras dure la ley o el hecho}: un cambio técnico. "rinde": con el mismo trabajo se hace x% más (negativo, menos). "luz", "agua", "gas", "insumos", "nafta": ese lugar o esa casa usa x% más, o menos si es negativo. "genera": x% de la luz que usa el pueblo sale de otra fuente, sin el río (paneles, molinos); va con "a":["luz"]. Una misma novedad puede llevar varias. No mueve plata: si hay que comprar equipos, va además un pago.',
  falta: 'cuánto cambia',
  queda: 1,
  limpia(W, r, o, x) {
    const t = TECN[r.c];
    if (!t) return 'no se sabe qué cambia';
    if (!Number.isFinite(x) || !x) return 'no se sabe cuánto cambia';
    const l = quien(W, o.a);
    if (r.c === 'genera') {
      if (!(x > 0)) return 'no se sabe cuánta luz genera';
      o = { ...o, a: ['luz'] };
    } else if (t[1] && !l.some(id => W.a[id].k !== 'hogar')) return 'eso vale para lugares que trabajan';
    return {
      ...o,
      c: r.c,
      x: clamp(x, -90, r.c === 'genera' ? 100 : 400),
      ...(aNumero(r.tarda) > 0 ? { tarda: Math.min(120, Math.round(aNumero(r.tarda))) } : {})
    };
  },
  dice(r, T) {
    const n = T.nf(Math.abs(r.x)),
      d = r.tarda ? ` Se llega de a poco, en ${T.nf(r.tarda)} ${r.tarda > 1 ? 'meses' : 'mes'}.` : '';
    return r.c === 'genera'
      ? `${n}% de la luz del pueblo sale de otra fuente, sin el río.${d}`
      : r.c === 'rinde'
        ? `${T.Q}: con el mismo trabajo se hace ${n}% ${r.x > 0 ? 'más' : 'menos'}${T.s}.${d}`
        : `${T.Q}: ${n}% ${r.x > 0 ? 'más' : 'menos'} de ${r.c}${T.s}.${d}`;
  },
  tecnica: (W, r, l, id, c) =>
    r.c === c && tocaHoy(W, r, id) ? 1 + (r.x / 100) * (r.tarda ? clamp((W.day - l.d) / (r.tarda * 30.4), 0, 1) : 1) : 1
});

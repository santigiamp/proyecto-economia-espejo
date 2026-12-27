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
  limpia(W, regla, armada, x) {
    const cambio = TECN[regla.c];
    if (!cambio) return 'no se sabe qué cambia';
    if (!Number.isFinite(x) || !x) return 'no se sabe cuánto cambia';
    const quienes = quien(W, armada.a);
    if (regla.c === 'genera') {
      if (!(x > 0)) return 'no se sabe cuánta luz genera';
      armada = { ...armada, a: ['luz'] };
    } else if (cambio[1] && !quienes.some(id => W.a[id].k !== 'hogar')) return 'eso vale para lugares que trabajan';
    return {
      ...armada,
      c: regla.c,
      x: acotaEntre(x, -90, regla.c === 'genera' ? 100 : 400),
      ...(aNumero(regla.tarda) > 0 ? { tarda: Math.min(120, Math.round(aNumero(regla.tarda))) } : {})
    };
  },
  dice(regla, textos) {
    const cuanto = textos.nf(Math.abs(regla.x)),
      demora = regla.tarda ? ` Se llega de a poco, en ${textos.nf(regla.tarda)} ${regla.tarda > 1 ? 'meses' : 'mes'}.` : '';
    return regla.c === 'genera'
      ? `${cuanto}% de la luz del pueblo sale de otra fuente, sin el río.${demora}`
      : regla.c === 'rinde'
        ? `${textos.Q}: con el mismo trabajo se hace ${cuanto}% ${regla.x > 0 ? 'más' : 'menos'}${textos.s}.${demora}`
        : `${textos.Q}: ${cuanto}% ${regla.x > 0 ? 'más' : 'menos'} de ${regla.c}${textos.s}.${demora}`;
  },
  tecnica: (W, regla, ley, id, clase) =>
    regla.c === clase && tocaHoy(W, regla, id)
      ? 1 + (regla.x / 100) * (regla.tarda ? acotaEntre((W.day - ley.d) / (regla.tarda * 30.4), 0, 1) : 1)
      : 1
});

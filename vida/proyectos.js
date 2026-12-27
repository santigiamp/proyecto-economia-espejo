/* Economía Espejo · Los proyectos de vida de cada persona: cambiar de trabajo, estudiar, viajar, tener un hijo. */
'use strict';

const PLANES = {
  // proyectos de vida: [cómo se dice, qué hace el motor con eso]
  trabajo: ['cambiar de trabajo', 'se postula en ese lugar cada vez que buscan gente'],
  estudiar: ['estudiar', 'aprende más rápido mientras siga con eso, y con el tiempo cobra más'],
  auto: ['tener un auto', 'su casa lo compra cuando junta la plata'],
  viaje: ['irse de vacaciones', 'viaja la casa entera cuando junta la plata'],
  hijo: ['tener un hijo', 'llega a los nueve meses si lo mantiene'],
  jubila: ['jubilarse', 'deja su puesto en un par de meses; desde los 60'],
  irse: ['irse del pueblo', 'se va a los dos meses si no cambia de idea']
};
const busca = (persona, empresa) => !!persona.pl && persona.pl.k === 'trabajo' && persona.pl.e === empresa;
function planea(W, persona, pedido) {
  // toma o deja un proyecto; solo lo que esa persona puede encarar
  if (!pedido || typeof pedido !== 'object') return true;
  if (pedido.k === 'nada') {
    delete persona.pl;
    return true;
  }
  const hogar = W.a[persona.h],
    puede = {
      trabajo: () =>
        persona.age >= 18 &&
        persona.age < 70 &&
        !persona.fijo &&
        persona.job !== 'igl' &&
        persona.pos !== 'Intendente' &&
        W.a[pedido.e] &&
        ALCANCES.emp.includes(pedido.e) &&
        pedido.e !== 'igl' &&
        pedido.e !== persona.job &&
        !W.a[pedido.e].shut,
      estudiar: () => persona.age >= 14,
      auto: () => persona.age >= 18 && !hogar.dur.auto,
      viaje: () => persona.age >= 18,
      hijo: () =>
        persona.age >= 18 &&
        persona.age < 45 &&
        !persona.fijo &&
        persona.job !== 'igl' &&
        deCasa(W, persona.h).some(x => x.par !== undefined && x.id !== persona.id),
      jubila: () => persona.age >= 60 && persona.t === 'activo' && !persona.fijo && persona.job !== 'igl',
      irse: () => persona.age >= 18 && !persona.fijo && persona.job !== 'igl'
    }[pedido.k];
  if (!puede || !puede()) return false;
  if (persona.pl && persona.pl.k === pedido.k && persona.pl.e === (pedido.k === 'trabajo' ? pedido.e : undefined)) {
    if (pedido.x) persona.pl.x = String(pedido.x).slice(0, 90);
    return true;
  }
  persona.pl = { k: pedido.k, x: String(pedido.x || '').slice(0, 90), d: W.day };
  if (pedido.k === 'trabajo') persona.pl.e = pedido.e;
  return true;
}
function proyectos(W) {
  // una vez por mes, cada uno avanza con lo suyo
  for (const persona of W.p.slice()) {
    const proyecto = persona.pl;
    if (!proyecto || !W.p.includes(persona)) continue;
    const cuenta = W.a[persona.h],
      pasaron = W.day - proyecto.d,
      gastoFijo = cuenta.fijo || 400;
    let hecho = '';
    if (proyecto.k === 'trabajo') {
      if (persona.job === proyecto.e) hecho = `Empezó a trabajar en ${W.a[proyecto.e].n}`;
      else if (!W.a[proyecto.e] || W.a[proyecto.e].shut) delete persona.pl;
    } else if (proyecto.k === 'estudiar') {
      const nuevoNivel = Math.min(100, persona.edu + 0.3),
        mejora = nuevoNivel - persona.edu;
      persona.edu = nuevoNivel;
      if (persona.job && persona.w) {
        const factor = 1 + mejora * 0.004;
        persona.k *= factor;
        persona.b *= factor;
        persona.w *= factor;
      }
      if (pasaron > 730) hecho = 'Terminó de estudiar';
    } else if (proyecto.k === 'auto') {
      if (cuenta.dur.auto) hecho = 'Ya tiene auto en su casa';
      else if (cuenta.dep > precioDelDurable(W, 'auto') + gastoFijo && compraDurable(W, persona.h, 'auto')) hecho = 'Se compró el auto';
    } else if (proyecto.k === 'viaje') {
      if (
        pasaron > 20 &&
        cuenta.dep > gastoFijo * 3 &&
        !W.trips.some(z => z.h === persona.h) &&
        plan(W, persona.h, null, W.day + 8, W.day + 18, 'avion')
      )
        hecho = 'Se fue de vacaciones';
    } else if (proyecto.k === 'hijo') {
      if (pasaron >= 260 && pasaEnLaVida(W, 'hijo', persona.h)) hecho = 'Tuvo un hijo';
    } else if (proyecto.k === 'jubila') {
      if (pasaron >= 50 && pasaEnLaVida(W, 'jubila', 'p' + persona.id)) hecho = 'Se jubiló';
    } else if (proyecto.k === 'irse') {
      if (pasaron >= 55 && !pasaEnLaVida(W, 'seva', 'p' + persona.id)) delete persona.pl;
    }
    if (hecho) {
      persona.dj = [{ d: W.day, x: hecho, l: '', f: 1 }, ...(persona.dj || [])].slice(0, 5);
      delete persona.pl;
    }
  }
}

/* Economía Espejo · Las cosas que la gente lleva encima o usa todos los días. El motor no conoce ninguna por su nombre: hay una lista de reglas que dicen quién tiene qué, y se cambia jugando (pieza «tiene») o al elegir el punto de partida.
   Una regla: { c: nombre, a: a quiénes, si, desde y hasta: edades, x: qué parte de esas personas (0 a 100), da: 'internet' si con eso alcanza para conectarse }. Vale la última que le toca a cada persona. */
'use strict';

const COSAS0 = [{ c: 'celular', a: ['hogares'], desde: 13, hasta: 130, x: 95, da: 'internet' }]; // cómo empieza. Hoy, en el mundo, tienen celular 84 de cada 100 personas desde los 10 años: itu.int/itu-d/reports/statistics/2026/10/13/ff26-mobile-phone-ownership
const DAN = ['internet'],
  limpiaCosa = regla => {
    const nombre = String(regla.c || '')
        .toLowerCase()
        .replace(/[^a-záéíóúüñ ]/g, '')
        .trim()
        .slice(0, 30),
      edad = (x, y) => (Number.isFinite(aNumero(x)) ? acotaEntre(Math.round(aNumero(x)), 0, 130) : y),
      desde = edad(regla.desde, 0),
      hasta = edad(regla.hasta, 130),
      x = aNumero(regla.x);
    return !nombre
      ? 'no se sabe qué cosa'
      : hasta < desde
        ? 'las edades están al revés'
        : !(x >= 0 && x <= 100)
          ? 'no se sabe cuántos la tienen'
          : { c: nombre, desde, hasta, x, ...(DAN.includes(regla.da) ? { da: regla.da } : {}) };
  };
const cosasHoy = W => [...COSAS0.map(r => [r]), ...rigen(W).flatMap(l => l.reg.filter(r => suPieza(r).lleva).map(r => [r, l]))]; // las reglas que valen hoy: cómo empieza cualquier pueblo, y encima lo que dura mientras dure y lo que quedó
function lleva(W, persona) {
  // { cosa: lo que da } de esa persona, hoy
  const tiene = {};
  for (const [regla, ley] of cosasHoy(W)) {
    if (persona.age < regla.desde || persona.age > regla.hasta || !tocaHoy(W, regla, persona.h)) continue;
    if (ley && cumplimiento(ley, persona.h) < 0.5) continue;
    if (fija(W, regla.c + persona.id) * 100 < regla.x) tiene[regla.c] = regla.da || '';
    else delete tiene[regla.c];
  }
  return tiene;
}
const conectan = (W, casa) => deCasa(W, casa).filter(p => Object.values(lleva(W, p)).includes('internet')).length; // cuántos de la casa se conectan con algo suyo

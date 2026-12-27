/* Economía Espejo · Las cosas que la gente lleva encima o usa todos los días. El motor no conoce ninguna por su nombre: hay una lista de reglas que dicen quién tiene qué, y se cambia jugando (pieza «tiene») o al elegir el punto de partida.
   Una regla: { c: nombre, a: a quiénes, si, desde y hasta: edades, x: qué parte de esas personas (0 a 100), da: 'internet' si con eso alcanza para conectarse }. Vale la última que le toca a cada persona. */
'use strict';

const COSAS0 = [{ c: 'celular', a: ['hogares'], desde: 13, hasta: 130, x: 95, da: 'internet' }]; // cómo empieza. Hoy, en el mundo, tienen celular 84 de cada 100 personas desde los 10 años: itu.int/itu-d/reports/statistics/2026/10/13/ff26-mobile-phone-ownership
const DAN = ['internet'],
  limpiaCosa = r => {
    const c = String(r.c || '')
        .toLowerCase()
        .replace(/[^a-záéíóúüñ ]/g, '')
        .trim()
        .slice(0, 30),
      n = (x, y) => (Number.isFinite(aNumero(x)) ? clamp(Math.round(aNumero(x)), 0, 130) : y),
      desde = n(r.desde, 0),
      hasta = n(r.hasta, 130),
      x = aNumero(r.x);
    return !c
      ? 'no se sabe qué cosa'
      : hasta < desde
        ? 'las edades están al revés'
        : !(x >= 0 && x <= 100)
          ? 'no se sabe cuántos la tienen'
          : { c, desde, hasta, x, ...(DAN.includes(r.da) ? { da: r.da } : {}) };
  };
const cosasHoy = W => [...COSAS0.map(r => [r]), ...rigen(W).flatMap(l => l.reg.filter(r => suPieza(r).lleva).map(r => [r, l]))]; // las reglas que valen hoy: cómo empieza cualquier pueblo, y encima lo que dura mientras dure y lo que quedó
function lleva(W, p) {
  // { cosa: lo que da } de esa persona, hoy
  const o = {};
  for (const [r, l] of cosasHoy(W)) {
    if (p.age < r.desde || p.age > r.hasta || !tocaHoy(W, r, p.h)) continue;
    if (l && cumplimiento(l, p.h) < 0.5) continue;
    if (fija(W, r.c + p.id) * 100 < r.x) o[r.c] = r.da || '';
    else delete o[r.c];
  }
  return o;
}
const conectan = (W, h) => deCasa(W, h).filter(p => Object.values(lleva(W, p)).includes('internet')).length; // cuántos de la casa se conectan con algo suyo

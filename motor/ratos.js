/* Economía Espejo · Con qué pasa el rato cada uno en su casa. Sale de los gustos de su ficha y de lo que dijo que hace; no mueve la economía, salvo lo que compra. */
'use strict';

// Qué se puede hacer en casa: [cómo se dice, cómo se lo ve, desde qué edad]
const RATOS = {
  musica: ['escuchar música', 'Escuchando música', 5],
  baila: ['bailar', 'Bailando', 4],
  guitarra: ['tocar la guitarra', 'Tocando la guitarra', 9],
  teje: ['coser o tejer', 'Tejiendo', 10],
  riega: ['regar y cuidar las plantas', 'Regando las plantas', 6],
  lee: ['leer', 'Leyendo', 6],
  dibuja: ['dibujar o escribir', 'Dibujando', 3],
  postre: ['cocinar algo rico', 'Cocinando algo rico', 10],
  siesta: ['dormir la siesta', 'Durmiendo la siesta', 3],
  juegos: ['jugar a los videojuegos', 'Con los videojuegos', 6],
  arma: ['armar o arreglar algo con las manos', 'Arreglando algo', 8],
  series: ['mirar series o la tele', 'Mirando una serie', 3],
  mates: ['tomar mate', 'Tomando mate', 12]
};
const RATO_DE = {
  'escuchar la radio': ['musica', 'Escuchando la radio'],
  'el folclore': ['musica', 'Escuchando folclore'],
  'el rock': ['musica', 'Escuchando rock'],
  'la cumbia': ['musica', 'Escuchando cumbia'],
  'los tangos': ['musica', 'Escuchando tangos'],
  cantar: ['musica', 'Cantando con la radio'],
  bailar: ['baila'],
  'tocar la guitarra': ['guitarra'],
  'coser y tejer': ['teje'],
  'las plantas del patio': ['riega'],
  'la huerta': ['riega'],
  'leer novelas': ['lee', 'Leyendo una novela'],
  'las historietas': ['lee', 'Leyendo historietas'],
  'la historia': ['lee', 'Leyendo sobre historia'],
  dibujar: ['dibuja'],
  cocinar: ['postre'],
  'hacer postres': ['postre', 'Haciendo un postre'],
  'dormir la siesta': ['siesta'],
  'los videojuegos': ['juegos'],
  'armar cosas con las manos': ['arma', 'Armando algo'],
  'la carpintería': ['arma', 'Trabajando la madera'],
  'arreglar motores': ['arma', 'Arreglando un motor'],
  'mirar series': ['series'],
  'tomar mate con alguien': ['mates']
};
function ratosDe(W, p) {
  // [qué hace, cómo se lo ve]: lo que dijo hace poco va primero, después lo que le gusta
  const o = [],
    pon = (k, t) => {
      if (RATOS[k] && p.age >= RATOS[k][2] && !(k === 'riega' && !macetas(W, p.h)) && !o.some(x => x[0] === k))
        o.push([k, t || RATOS[k][1]]);
    },
    g = (p.fi ? p.fi.g : []).map(i => RATO_DE[Ficha.GUS[i][0]]).filter(Boolean);
  for (const k of p.rat && W.day - p.rat.d < 90 ? p.rat.k : []) pon(k, (g.find(z => z[0] === k) || [])[1]);
  for (const z of g) pon(...z);
  return o;
}
const deFabrica = (W, h) => {
    const k = W.a[h].niv;
    return k === 'villa' ? 0 : k === 'country' ? 2 : 1;
  },
  macetas = (W, h) => deFabrica(W, h) + (W.a[h].mac || 0),
  MACMAX = 4; // con cuántas plantas se arma cada casa, más las que compraron
const PLANTA = 4.3; // una planta en maceta, unos $15.000: estimado
function compraPlanta(W, h, n) {
  // la paga en Ropa y hogar; devuelve cuántas pudo comprar
  const a = W.a[h],
    f = a && a.np ? negocio(W, PAPEL.ropa, h) : PAPEL.ropa;
  if (!a || !a.np || W.a[f].shut) return 0;
  const c = PLANTA * W.px[f],
    t = Math.min(Math.round(n), MACMAX - macetas(W, h), Math.floor((a.dep * 0.2) / c));
  if (!(t > 0)) return 0;
  const y = pay(W, h, f, t * c, 'Plantas y macetas');
  if (y < t * c * 0.99) return 0;
  W.cons += y;
  W.a[f].iva += (y * W.r.iva) / (100 + W.r.iva);
  a.mac = (a.mac || 0) + t;
  return t;
}
function suRato(W, p, d) {
  // lo que dijo que hace en su casa; devuelve lo que compró
  const k = enLista(d.rato)
    .filter(k => RATOS[k] && p.age >= RATOS[k][2])
    .slice(0, 3);
  if (k.length) p.rat = { k, d: W.day };
  const n = aNumero(d.plantas);
  if (!(n > 0) || p.age < 13) return [];
  const t = compraPlanta(W, p.h, clamp(n, 1, 3));
  return [t ? `Compró ${t > 1 ? t + ' plantas' : 'una planta'}` : 'Quiso comprar una planta y no pudo'];
}

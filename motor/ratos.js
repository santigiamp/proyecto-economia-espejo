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
function ratosDe(W, persona) {
  // [qué hace, cómo se lo ve]: lo que dijo hace poco va primero, después lo que le gusta
  const lista = [],
    pon = (rato, como) => {
      if (RATOS[rato] && persona.age >= RATOS[rato][2] && !(rato === 'riega' && !macetas(W, persona.h)) && !lista.some(x => x[0] === rato))
        lista.push([rato, como || RATOS[rato][1]]);
    },
    gustos = (persona.fi ? persona.fi.g : []).map(i => RATO_DE[Ficha.GUS[i][0]]).filter(Boolean);
  for (const pasados of persona.rat && W.day - persona.rat.d < 90 ? persona.rat.k : [])
    pon(pasados, (gustos.find(z => z[0] === pasados) || [])[1]);
  for (const z of gustos) pon(...z);
  return lista;
}
const deFabrica = (W, casa) => {
    const nivel = W.a[casa].niv;
    return nivel === 'villa' ? 0 : nivel === 'country' ? 2 : 1;
  },
  macetas = (W, casa) => deFabrica(W, casa) + (W.a[casa].mac || 0),
  MACMAX = 4; // con cuántas plantas se arma cada casa, más las que compraron
const PLANTA = 4.3; // una planta en maceta, unos $15.000: estimado
function compraPlanta(W, casa, cuantas) {
  // la paga en Ropa y hogar; devuelve cuántas pudo comprar
  const cuenta = W.a[casa],
    tienda = cuenta && cuenta.np ? negocio(W, PAPEL.ropa, casa) : PAPEL.ropa;
  if (!cuenta || !cuenta.np || W.a[tienda].shut) return 0;
  const precio = PLANTA * W.px[tienda],
    compra = Math.min(Math.round(cuantas), MACMAX - macetas(W, casa), Math.floor((cuenta.dep * 0.2) / precio));
  if (!(compra > 0)) return 0;
  const y = pagaA(W, casa, tienda, compra * precio, 'Plantas y macetas');
  if (y < compra * precio * 0.99) return 0;
  W.cons += y;
  W.a[tienda].iva += (y * W.r.iva) / (100 + W.r.iva);
  cuenta.mac = (cuenta.mac || 0) + compra;
  return compra;
}
function suRato(W, persona, decision) {
  // lo que dijo que hace en su casa; devuelve lo que compró
  const elegidos = enLista(decision.rato)
    .filter(k => RATOS[k] && persona.age >= RATOS[k][2])
    .slice(0, 3);
  if (elegidos.length) persona.rat = { k: elegidos, d: W.day };
  const plantas = aNumero(decision.plantas);
  if (!(plantas > 0) || persona.age < 13) return [];
  const compradas = compraPlanta(W, persona.h, acotaEntre(plantas, 1, 3));
  return [compradas ? `Compró ${compradas > 1 ? compradas + ' plantas' : 'una planta'}` : 'Quiso comprar una planta y no pudo'];
}

/* Economía Espejo · Lo que sanciona y deroga el Congreso. */
'use strict';

// ───────── leyes ─────────
// Sobre un producto: max y min fijan el precio de góndola, sos el que cobra el productor, open deja entrar lo importado a v% del precio local inicial.
// Las demás cambian una regla existente y la devuelven como estaba al derogarse: [título, qué dice, palanca, valor]
const LAWP = {
  max: ['Precio máximo', 'Nadie puede venderlo más caro en góndola.'],
  min: ['Precio mínimo', 'Nadie puede venderlo más barato en góndola.'],
  sos: ['Precio sostén al productor', 'La distribuidora no puede pagarle menos al campo.'],
  open: ['Apertura de importaciones', 'Se puede traer de afuera y compite con lo local.']
};
const LAWR = {
  giro: ['Prohibir girar ganancias al exterior', 'Los dueños de afuera no pueden llevarse dividendos.', 'cue', 0],
  cepo: ['Prohibir la compra de dólares a las personas', 'Ni viajes, ni compras afuera, ni ahorro en dólares.', 'cup', 0],
  cong: ['Congelar todos los precios de góndola', 'Ningún precio del súper puede subir.', 'tope', 1],
  here: ['Impuesto a la herencia del 30%', 'Sobre la plata que deja un hogar cuando se queda sin nadie.', 'her', 30],
  tier: ['Prohibir la venta de tierras a extranjeros', 'Nadie de afuera puede comprar un lote.', 'tie', 1],
  sind: ['Derogar el salario mínimo', 'Cada sueldo se arregla sin piso legal.', 'min', 0],
  agui: ['Eliminar el aguinaldo', 'No se paga más el medio sueldo extra de junio y diciembre.', 'sac', 0],
  repa: ['Obligar a reinvertir las ganancias', 'Las empresas no pueden repartir ganancias a sus dueños.', 'div', 0]
};
const OPENX = {
  elec: ['Electrónica, electrodomésticos y autos', 'Ya vienen de afuera: abarata lo que vende Electro y autos.'],
  maq: ['Máquinas para empresas', 'Compiten con las que fabrica la metalúrgica.']
};
const law = (W, t, g) => W.laws.find(l => l.t === t && l.g === g);
const lawName = l =>
  l.t === 'rule'
    ? LAWR[l.g][0]
    : `${LAWP[l.t][0]}: ${OPENX[l.g] ? OPENX[l.g][0].toLowerCase() : GOODS[l.g].n.toLowerCase()}${l.t === 'open' ? ` al ${l.v}% del precio local` : ` $${plataAbreviada(+l.v)}`}`;
function pass(W, t, g, v) {
  if (
    t === 'rule'
      ? !LAWR[g] || law(W, t, g)
      : !LAWP[t] || !(v > 0) || !((t === 'open' && OPENX[g]) || GOODS[g]) || (t === 'sos' && GOODS[g].o !== 'L')
  )
    return false;
  const old = law(W, t, g),
    o = (t === 'max' && law(W, 'min', g)) || (t === 'min' && law(W, 'max', g));
  if (o && (t === 'max' ? v < o.v : v > o.v)) return false;
  const l = { t, g, v, d: W.day, id: W.lid++ };
  if (t === 'rule') {
    const [, , k, x] = LAWR[g];
    l.old = W.r[k];
    l.ov = W.ov[k];
    delete W.ov[k];
    W.r[k] = l.set = x;
  }
  if (old) W.laws = W.laws.filter(x => x !== old);
  W.laws.push(l);
  if (t === 'max') W.ps[g] = Math.min(W.ps[g], v);
  if (t === 'min') W.ps[g] = Math.max(W.ps[g], v);
  if (t === 'sos') W.pc[g] = Math.max(W.pc[g], v);
  W.acts.unshift({ d: W.day, on: 1, x: lawName(l) });
  W.acts.length = Math.min(W.acts.length, 60);
  news(W, 'gob', `El Congreso sancionó: ${lawName(l)}.`, 'regla');
  return l;
}
function repeal(W, id) {
  const l = W.laws.find(x => x.id === id);
  if (!l) return false;
  W.laws = W.laws.filter(x => x !== l);
  if (l.t === 'rule') {
    const k = LAWR[l.g][2];
    if (W.r[k] === l.set) {
      W.r[k] = l.old;
      if (l.ov) W.ov[k] = l.ov;
    }
  } // si la tocaste a mano después, queda como la dejaste
  W.acts.unshift({ d: W.day, on: 0, x: lawName(l) });
  W.acts.length = Math.min(W.acts.length, 60);
  news(W, 'gob', `El Congreso derogó: ${lawName(l)}.`, 'regla');
  return true;
}
const world = (W, i) => {
  const l = law(W, 'open', i);
  return l ? (((PRECIO_DE_PRODUCTOR[i] * l.v) / 100) * W.tc) / TC0 : 0;
}; // precio de afuera sin arancel; 0 si no se puede traer
const share = (W, loc, imp) => 1 / (1 + Math.pow(imp / loc, W.r.s_imp)); // qué parte se compra afuera: a igual precio, la mitad

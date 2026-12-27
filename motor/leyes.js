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
const law = (W, tipo, sobre) => W.laws.find(l => l.t === tipo && l.g === sobre);
const lawName = ley => {
  if (ley.t === 'rule') return LAWR[ley.g][0];
  const sobre = OPENX[ley.g] ? OPENX[ley.g][0].toLowerCase() : GOODS[ley.g].n.toLowerCase();
  const cuanto = ley.t === 'open' ? ` al ${ley.v}% del precio local` : ` $${plataAbreviada(+ley.v)}`;
  return `${LAWP[ley.t][0]}: ${sobre}${cuanto}`;
};
function pass(W, tipo, sobre, valor) {
  if (
    tipo === 'rule'
      ? !LAWR[sobre] || law(W, tipo, sobre)
      : !LAWP[tipo] || !(valor > 0) || !((tipo === 'open' && OPENX[sobre]) || GOODS[sobre]) || (tipo === 'sos' && GOODS[sobre].o !== 'L')
  )
    return false;
  const old = law(W, tipo, sobre),
    opuesta = (tipo === 'max' && law(W, 'min', sobre)) || (tipo === 'min' && law(W, 'max', sobre));
  if (opuesta && (tipo === 'max' ? valor < opuesta.v : valor > opuesta.v)) return false;
  const ley = { t: tipo, g: sobre, v: valor, d: W.day, id: W.lid++ };
  if (tipo === 'rule') {
    const [, , palanca, x] = LAWR[sobre];
    ley.old = W.r[palanca];
    ley.ov = W.ov[palanca];
    delete W.ov[palanca];
    W.r[palanca] = ley.set = x;
  }
  if (old) W.laws = W.laws.filter(x => x !== old);
  W.laws.push(ley);
  if (tipo === 'max') W.ps[sobre] = Math.min(W.ps[sobre], valor);
  if (tipo === 'min') W.ps[sobre] = Math.max(W.ps[sobre], valor);
  if (tipo === 'sos') W.pc[sobre] = Math.max(W.pc[sobre], valor);
  W.acts.unshift({ d: W.day, on: 1, x: lawName(ley) });
  W.acts.length = Math.min(W.acts.length, 60);
  news(W, 'gob', `El Congreso sancionó: ${lawName(ley)}.`, 'regla');
  return ley;
}
function repeal(W, id) {
  const ley = W.laws.find(x => x.id === id);
  if (!ley) return false;
  W.laws = W.laws.filter(x => x !== ley);
  if (ley.t === 'rule') {
    const palanca = LAWR[ley.g][2];
    if (W.r[palanca] === ley.set) {
      W.r[palanca] = ley.old;
      if (ley.ov) W.ov[palanca] = ley.ov;
    }
  } // si la tocaste a mano después, queda como la dejaste
  W.acts.unshift({ d: W.day, on: 0, x: lawName(ley) });
  W.acts.length = Math.min(W.acts.length, 60);
  news(W, 'gob', `El Congreso derogó: ${lawName(ley)}.`, 'regla');
  return true;
}
const world = (W, i) => {
  const ley = law(W, 'open', i);
  return ley ? (((PRECIO_DE_PRODUCTOR[i] * ley.v) / 100) * W.tc) / TC0 : 0;
}; // precio de afuera sin arancel; 0 si no se puede traer
const share = (W, loc, imp) => 1 / (1 + Math.pow(imp / loc, W.r.s_imp)); // qué parte se compra afuera: a igual precio, la mitad

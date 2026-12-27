/* Economía Espejo · Lo que sanciona y deroga el Congreso. */
'use strict';

// ───────── leyes ─────────
// Sobre un producto: max y min fijan el precio de góndola, sos el que cobra el productor, open deja entrar lo importado a v% del precio local inicial.
// Las demás cambian una regla existente y la devuelven como estaba al derogarse: [título, qué dice, palanca, valor]
const LEYES_DE_PRODUCTO = {
  max: ['Precio máximo', 'Nadie puede venderlo más caro en góndola.'],
  min: ['Precio mínimo', 'Nadie puede venderlo más barato en góndola.'],
  sos: ['Precio sostén al productor', 'Quien compra al por mayor no puede pagarle menos al campo.'],
  open: ['Apertura de importaciones', 'Se puede traer de afuera y compite con lo local.']
};
const LEYES_DE_REGLA = {
  giro: ['Prohibir girar ganancias al exterior', 'Los dueños de afuera no pueden llevarse dividendos.', 'cue', 0],
  cepo: ['Prohibir la compra de dólares a las personas', 'Ni viajes, ni compras afuera, ni ahorro en dólares.', 'cup', 0],
  cong: ['Congelar todos los precios de góndola', 'Ningún precio de góndola puede subir.', 'tope', 1],
  here: ['Impuesto a la herencia del 30%', 'Sobre la plata que deja un hogar cuando se queda sin nadie.', 'her', 30],
  tier: ['Prohibir la venta de tierras a extranjeros', 'Nadie de afuera puede comprar un lote.', 'tie', 1],
  sind: ['Derogar el salario mínimo', 'Cada sueldo se arregla sin piso legal.', 'min', 0],
  agui: ['Eliminar el aguinaldo', 'No se paga más el medio sueldo extra de junio y diciembre.', 'sac', 0],
  repa: ['Obligar a reinvertir las ganancias', 'Las empresas no pueden repartir ganancias a sus dueños.', 'div', 0]
};
const RUBROS_QUE_SE_ABREN = {
  elec: ['Electrónica, electrodomésticos y autos', 'Ya vienen de afuera: abarata lo que vende Electro y autos.'],
  maq: ['Máquinas para empresas', 'Compiten con las que fabrica la metalúrgica.']
};
const hayLey = (W, tipo, sobre) => W.laws.find(l => l.t === tipo && l.g === sobre);
const nombreDeLey = ley => {
  if (ley.t === 'rule') return LEYES_DE_REGLA[ley.g][0];
  const sobre = RUBROS_QUE_SE_ABREN[ley.g] ? RUBROS_QUE_SE_ABREN[ley.g][0].toLowerCase() : PRODUCTOS_DEL_PUEBLO[ley.g].n.toLowerCase();
  const cuanto = ley.t === 'open' ? ` al ${ley.v}% del precio local` : ` $${plataAbreviada(+ley.v)}`;
  return `${LEYES_DE_PRODUCTO[ley.t][0]}: ${sobre}${cuanto}`;
};
function sancionaUnaLey(W, tipo, sobre, valor) {
  if (
    tipo === 'rule'
      ? !LEYES_DE_REGLA[sobre] || hayLey(W, tipo, sobre)
      : !LEYES_DE_PRODUCTO[tipo] ||
        !(valor > 0) ||
        !((tipo === 'open' && RUBROS_QUE_SE_ABREN[sobre]) || PRODUCTOS_DEL_PUEBLO[sobre]) ||
        (tipo === 'sos' && PRODUCTOS_DEL_PUEBLO[sobre].o !== 'L')
  )
    return false;
  const old = hayLey(W, tipo, sobre),
    opuesta = (tipo === 'max' && hayLey(W, 'min', sobre)) || (tipo === 'min' && hayLey(W, 'max', sobre));
  if (opuesta && (tipo === 'max' ? valor < opuesta.v : valor > opuesta.v)) return false;
  const ley = { t: tipo, g: sobre, v: valor, d: W.day, id: W.lid++ };
  if (tipo === 'rule') {
    const [, , palanca, x] = LEYES_DE_REGLA[sobre];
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
  W.acts.unshift({ d: W.day, on: 1, x: nombreDeLey(ley) });
  W.acts.length = Math.min(W.acts.length, 60);
  anotaNovedad(W, 'gob', `El Congreso sancionó: ${nombreDeLey(ley)}.`, 'regla');
  return ley;
}
function derogaUnaLey(W, id) {
  const ley = W.laws.find(x => x.id === id);
  if (!ley) return false;
  W.laws = W.laws.filter(x => x !== ley);
  if (ley.t === 'rule') {
    const palanca = LEYES_DE_REGLA[ley.g][2];
    if (W.r[palanca] === ley.set) {
      W.r[palanca] = ley.old;
      if (ley.ov) W.ov[palanca] = ley.ov;
    }
  } // si la tocaste a mano después, queda como la dejaste
  W.acts.unshift({ d: W.day, on: 0, x: nombreDeLey(ley) });
  W.acts.length = Math.min(W.acts.length, 60);
  anotaNovedad(W, 'gob', `El Congreso derogó: ${nombreDeLey(ley)}.`, 'regla');
  return true;
}
const precioDeAfueraSinArancel = (W, i) => {
  const ley = hayLey(W, 'open', i);
  return ley ? (((PRECIO_DE_PRODUCTOR[i] * ley.v) / 100) * W.tc) / TC0 : 0;
}; // precio de afuera sin arancel; 0 si no se puede traer
const parteQueSeTraeDeAfuera = (W, loc, imp) => 1 / (1 + Math.pow(imp / loc, W.r.s_imp)); // qué parte se compra afuera: a igual precio, la mitad

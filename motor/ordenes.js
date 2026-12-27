/* Economía Espejo · Lo que quien juega le hace hacer a alguien con su plata: invertir, ahorrar, pedir un crédito, pagar lo que debe.
   Se hace hasta donde alcanza la plata o presta el banco. Cada función devuelve cuánto se movió de verdad y deja anotado qué pasó. */
'use strict';

const enPesosEnteros = x => '$' + plataAbreviada(Math.round(x)),
  corto = (x, y) => (y < x * 0.98 ? ` Se buscaba llegar a ${enPesosEnteros(x)}.` : '');
function consigue(W, id, x, como) {
  // junta la plata: de lo propio o con un crédito
  const a = W.a[id];
  if (!(x > 0) || a.shut) return 0;
  if (como === 'cred') {
    const y = borrow(W, id, x);
    return y < 20 ? 0 : y;
  }
  if (a.k === 'hogar' && a.dep < x && a.cash) stash(W, id, a.dep - x);
  return Math.min(x, a.dep) < 20 ? 0 : Math.min(x, a.dep);
}
const deDonde = (W, id, como) => (como === 'cred' ? `con un crédito del ${W.a[W.a[id].bank].n}` : 'con plata propia');
const rinde = f => (f === PAPEL.fabrica ? 0 : 0.3) + (CONSTRUCTORAS.includes(f) ? 0 : 0.2) + 0.2; // qué parte de lo que recibe gasta «grow»
function amplia(W, f, x, como) {
  // máquinas, obras y una persona más
  const a = W.a[f];
  if (a.k !== 'empresa' || a.shut) return 0;
  const y = consigue(W, f, x, como);
  if (!y) return 0;
  const d0 = a.dep,
    m0 = a.maq;
  grow(W, f, y / rinde(f));
  const z = d0 - a.dep;
  news(
    W,
    f,
    `${a.n} puso ${enPesosEnteros(z)} para ampliarse, ${deDonde(W, f, como)}. Con sus máquinas ahora puede hacer ${Math.round((a.maq / m0 - 1) * 100)}% más, y busca a una persona.${corto(x, z)}`,
    'bien'
  );
  return z;
}
function socio(W, h, f, x, como) {
  // una casa pone plata en una empresa y se queda con una parte
  const o = W.own[f],
    a = W.a[f];
  if (!o || a.shut || a.k !== 'empresa' || W.pro.reg !== 'priv' || W.pro.wk[f]) return 0;
  const v = firmVal(W, f),
    z = consigue(W, h, x, como);
  if (!z) return 0;
  const y = pay(W, h, f, z, 'Compra de acciones', 'ampliación de ' + a.n),
    s = y / (v + y);
  for (const k in o) o[k] *= 1 - s;
  o[h] = (o[h] || 0) + s;
  grow(W, f, Math.min(y, a.dep) / rinde(f));
  if (listed(W, f)) W.bol.p[f] += y;
  board(W, f);
  news(
    W,
    h,
    `${W.a[h].n} puso ${enPesosEnteros(y)} en ${a.n}, ${deDonde(W, h, como)}, y se quedó con ${(s * 100).toFixed(1).replace('.', ',')}%. La empresa usa esa plata para ampliarse.${corto(x, y)}`,
    'bien'
  );
  return y;
}
function presta(W, id, x) {
  const y = consigue(W, id, x, 'cred');
  if (y)
    news(
      W,
      id,
      `El ${W.a[W.a[id].bank].n} le prestó ${enPesosEnteros(y)} a ${W.a[id].n}. Lo devuelve de a poco, con intereses.${corto(x, y)}`,
      'regla'
    );
  return y;
}
const debe = a => (a.card || 0) + (a.loan || 0) + (a.hipo || 0);
function cancela(W, id, x) {
  const a = W.a[id];
  let y = 0;
  for (const f of ['card', 'loan', 'hipo']) if (a[f] > 0) y += repay(W, id, x - y, f);
  if (y < 1) return 0;
  news(
    W,
    id,
    `${a.n} pagó ${enPesosEnteros(y)} de lo que debía. ${debe(a) > 1 ? `Le queda una deuda de ${enPesosEnteros(debe(a))}` : 'Ya no debe nada'}.`,
    'bien'
  );
  return y;
}
function ahorra(W, h, x, meses) {
  // todos los meses aparta esa plata antes de gastar; primero come y paga las cuentas
  const a = W.a[h];
  if (!(x > 0)) {
    const t = !!a.meta;
    delete a.meta;
    if (t) news(W, h, `${a.n} vuelve a gastar según su criterio.`, 'regla');
    return t;
  }
  a.meta = { x, d: W.day, h: W.day + Math.round(meses * 30.4) };
  news(
    W,
    h,
    `${a.n} va a apartar ${enPesosEnteros(x)} por mes durante ${meses} ${meses > 1 ? 'meses' : 'mes'}. Primero come y paga las cuentas.`,
    'regla'
  );
  return true;
}
const conMeta = (W, a) => (a.meta && W.day < a.meta.h ? a.meta : null);
function mudaPlata(W, h, x, a1) {
  // cambia dónde tiene lo ahorrado: dólares, efectivo o banco
  const a = W.a[h];
  if (!(x > 0)) return 0;
  let y = 0,
    t = '';
  if (a1 === 'usd') {
    if (W.r.tru) return 0;
    if (a.dep < x && a.cash) stash(W, h, a.dep - x);
    y = Math.min(x, quota(W, h, x), a.dep / (1 + W.r.rec / 100));
    if (y < 1) return 0;
    trade(W, h, y);
    if (a.cq !== undefined) a.cq = Math.max(0, a.cq - y / W.tc);
    if (W.r.rec) cobraImpuesto(W, h, Math.min((y * W.r.rec) / 100, a.dep), 'Recargo al dólar');
    t = 'pasó a dólares';
  } // el mismo cupo y el mismo recargo que para cualquiera
  else if (a1 === 'cash') {
    if (W.r.tru || W.r.cor || W.a[a.bank].seco) return 0;
    const c = a.cash || 0;
    stash(W, h, x);
    y = (a.cash || 0) - c;
    t = 'sacó del banco y guardó en la casa';
  } else {
    y = Math.min(x, (a.cash || 0) + a.usd * W.tc);
    const c = Math.min(y, a.cash || 0);
    if (c > 0) stash(W, h, -c);
    if (y - c > 1) trade(W, h, -(y - c));
    t = 'pasó al banco';
  }
  if (y < 1) return 0;
  news(W, h, `${a.n} ${t} ${enPesosEnteros(y)}.${corto(x, y)}`, 'regla');
  return y;
}
// ───────── trabajo ─────────
const suelto = p => !p.fijo && p.job !== 'igl' && p.pos !== 'Intendente';
function renuncia(W, p) {
  if (!p.job || !suelto(p)) return false;
  const e = p.job;
  dejaElPuesto(W, p, 'Busca trabajo');
  recuerda(W, p, `Renunció a su trabajo en ${W.a[e].n}`);
  news(W, p.h, `${p.n} ${p.ap} renunció a su trabajo en ${W.a[e].n} y busca otro.`, 'regla');
  return true;
}
function buscar(W, p, si) {
  // salir a buscar trabajo, o dejar de buscarlo
  if (p.job || !suelto(p) || p.age < 18 || (si ? p.t === 'activo' : p.t !== 'activo')) return false;
  p.t = si ? 'activo' : 'inactivo';
  p.pos = si ? 'Busca trabajo' : 'En casa';
  p.un = 0;
  news(W, p.h, `${p.n} ${p.ap} ${si ? 'sale a buscar trabajo' : 'dejó de buscar trabajo'}.`, 'regla');
  return true;
}
// ───────── empresas ─────────
const POLIT = {
  invertir: 'poner en máquinas lo que sobra',
  caja: 'cuidar la caja: no repartir ni contratar',
  normal: 'repartir la ganancia entre los dueños'
};
function encamina(W, f, pol, meses) {
  const a = W.a[f];
  if (a.k !== 'empresa' || a.shut || !POLIT[pol]) return false;
  a.enca = { p: pol, h: W.day + Math.round(meses * 30.4) };
  a.pol = pol;
  news(W, f, `${a.n} va a ${POLIT[pol]} durante ${meses} ${meses > 1 ? 'meses' : 'mes'}.`, 'regla');
  return true;
}
function daGanancia(W, f, x) {
  // ganancias a los dueños, ahora; lo que se va afuera respeta el cupo de dólares y la parte que se puede girar
  const a = W.a[f],
    O = W.own[f];
  if (a.k !== 'empresa' || a.shut || !O) return 0;
  const t = Math.min(x, a.dep - (a.iva || 0));
  if (t < 5) return 0;
  let y = 0;
  for (const o in O) {
    let z = t * O[o];
    if (o === 'ext') z = (dolaresDisponibles(W, z) * reglaPara(W, 'cue', f)) / 100;
    y += pay(W, f, o, z, 'Dividendos');
  }
  if (y < 1) return 0;
  news(W, f, `${a.n} repartió ${enPesosEnteros(y)} entre sus dueños.${corto(x, y)}`, 'regla');
  return y;
}
// ───────── acciones de empresas que cotizan ─────────
function compraAcc(W, h, f, x) {
  // les compra a quienes no esperan mucho más que el precio de hoy; pedir de golpe lo hace subir
  if (!listed(W, f) || W.pro.reg !== 'priv') return 0;
  const B = W.bol,
    O = W.own[f],
    p = B.p[f] * 1.03;
  let left = Math.min(x, W.a[h].dep),
    y = 0;
  for (const [o, q] of Object.entries(O).sort((a, b) => b[1] - a[1])) {
    if (left < 1) break;
    if (o === h || o === 'h19') continue;
    const k = W.a[o].k === 'hogar' ? (worth(W, o, f) <= p ? 0.3 : 0) : 0.1,
      z = Math.min(left, q * k * p);
    if (z < 1) continue;
    const g = pay(W, h, o, z, 'Compra de acciones', W.a[f].n);
    O[o] -= g / p;
    if (O[o] < 1e-6) delete O[o];
    O[h] = (O[h] || 0) + g / p;
    left -= g;
    y += g;
  }
  if (y < 1) return 0;
  fixOwn(W, f);
  B.p[f] = p;
  board(W, f);
  news(W, h, `${W.a[h].n} compró ${enPesosEnteros(y)} en acciones de ${W.a[f].n}.${corto(x, y)}`, 'regla');
  return y;
}
function vendeAcc(W, h, f, x) {
  // se las ofrece a quien las vea baratas; vender de golpe hace bajar el precio
  const B = W.bol,
    O = W.own[f];
  if (!listed(W, f) || W.pro.reg !== 'priv' || !(O[h] > 0)) return 0;
  const p = B.p[f] * 0.97,
    q = Math.min(O[h], x / p);
  let y = 0;
  const s = place1(W, f, q, p, (b, z) => {
    if (b === h) return 0;
    const g = pay(W, b, h, z, 'Compra de acciones', W.a[f].n);
    y += g;
    return g;
  });
  if (y < 1) return 0;
  O[h] -= s;
  if (O[h] < 1e-6) delete O[h];
  fixOwn(W, f);
  B.p[f] = p;
  board(W, f);
  news(W, h, `${W.a[h].n} vendió ${enPesosEnteros(y)} en acciones de ${W.a[f].n}.${corto(Math.min(x, q * p), y)}`, 'regla');
  return y;
}
// ───────── bancos, Estado y parroquia ─────────
function perdona(W, id, x) {
  // la pérdida es del banco
  const a = W.a[id],
    b = W.a[a.bank];
  let y = 0;
  for (const f of ['card', 'loan', 'hipo']) {
    const z = Math.min(a[f] || 0, x - y);
    if (z > 0) {
      a[f] -= z;
      a.cum += z;
      b.loans -= z;
      b.cum -= z;
      y += z;
    }
  }
  if (y < 1) return 0;
  news(W, a.bank, `El ${b.n} le perdonó ${enPesosEnteros(y)} de deuda a ${a.n}. La pérdida es del banco.`, 'regla');
  return y;
}
function ayuda(W, de, a1, x) {
  // el Estado o la parroquia le dan plata a alguien
  const t = W.a[a1];
  if (!t || t.shut || !(x > 0)) return 0;
  const y =
    de === 'gob'
      ? pagaElEstado(W, a1, x, t.k === 'hogar' ? 'Ayuda del Estado' : 'Subsidio del Estado')
      : pay(W, de, a1, Math.min(x, W.a[de].dep), 'Ayuda de la parroquia');
  if (y < 1) return 0;
  news(W, de, `${de === 'gob' ? 'El Estado' : 'La parroquia'} le dio ${enPesosEnteros(y)} a ${t.n}.${corto(x, y)}`, 'regla');
  return y;
}
function donar(W, h, x) {
  if (h === 'h19') return 0;
  const y = pay(W, h, 'igl', Math.min(x, W.a[h].dep), 'Donativo a la iglesia');
  if (y < 1) return 0;
  W.cons += y;
  news(W, h, `${W.a[h].n} donó ${enPesosEnteros(y)} a la parroquia.${corto(x, y)}`, 'regla');
  return y;
}

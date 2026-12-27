/* Economía Espejo · Todo pago pasa por acá. Cada peso que sale de un lado entra en otro; las empresas llevan partida doble. */
'use strict';

// ───────── contabilidad ─────────
const NOCOSA = /tierra|Compra de casa|Arriendo|Alquiler|Aporte|Comisión|acciones|Dividendos|Honorarios|Sueldo/; // pagos que no son la compra de una cosa: si el lugar no está, no se hacen ni se traen de afuera
const ausB = (W, b) => (W.aus && W.aus[b]) || 0; // lo que dejó en ese banco gente que se fue y no pudo cambiar a dólares: es plata de afuera, de nadie del pueblo; para el banco es un depósito como cualquier otro
const tieneCuentaPropia = a => a.k === 'hogar' || a.k === 'empresa' || a.k === 'iglesia';
function move(W, id, x) {
  // x>0 acredita, x<0 debita
  const a = W.a[id];
  a.cum += x;
  if (tieneCuentaPropia(a)) {
    a.dep += x;
    const b = W.a[a.bank];
    b.deps += x;
    b.res += x;
  } else if (a.k === 'banco') a.res += x;
  else if (a.k === 'gob') a.cta += x;
  else if (a.k === 'ext') {
    if (esNacional(W)) W.a.bc.usd -= x / W.tc;
    else a.cta += x;
  }
}
function pay(W, f, t, x, k, det) {
  if (!(x > 0.005)) return 0;
  if (W.a[t].shut && W.a[t].k === 'empresa') {
    const n = W.nohay || (W.nohay = {}),
      q = n[t] || (n[t] = {});
    q[k] = (q[k] || 0) + x;
    return f !== 'ext' && seTrae(W, t) && !NOCOSA.test(k) ? deAfuera(W, f, x, k, det) : 0;
  } // queda anotado qué se quiso comprar y no se pudo (W.nohay) · a un lugar que cerró o que nunca abrió nadie le paga: lo que no se le compra queda en manos de quien iba a pagar
  const A = W.a[f],
    T = W.a[t];
  vendeLocal(W, f, t, x);
  let y = 0; // parte en bonos, si el que paga tiene y el otro los toma
  if (
    A.qb > 0.5 &&
    W.qb &&
    ((t === 'gob' && f !== 'gob') || (tieneCuentaPropia(T) && /^Compra (en|may)|IVA|Alquiler|Remedios|Bar|Peluq|Ropa|Combust/.test(k)))
  ) {
    const v = t === 'gob' ? 1 : W.qv;
    y = Math.min(x * (t === 'gob' ? 0.8 : 0.5), A.qb * v);
    const z = y / v;
    A.qb -= z;
    A.cum -= z;
    if (t === 'gob') W.qb -= z;
    else T.qb = (T.qb || 0) + z;
    T.cum += z;
  }
  move(W, f, y - x);
  move(W, t, x - y);
  const o = W.flu[f].out,
    i = W.flu[t].in;
  o[k] = (o[k] || 0) + x;
  i[k] = (i[k] || 0) + x;
  if (W.ac) {
    const p = W.ac[f] || (W.ac[f] = { i: {}, o: {} }),
      q = W.ac[t] || (W.ac[t] = { i: {}, o: {} });
    p.o[k] = (p.o[k] || 0) + x;
    q.i[k] = (q.i[k] || 0) + x;
  }
  if (W.lib) {
    anota(W, f, k, x, false);
    anota(W, t, k, x, true);
  }
  if (W.log) {
    const q = f + '|' + t,
      z = W.pairN[q];
    if (!z) W.pairN[q] = { f, t, x, k, m: x };
    else {
      z.x += x;
      if (x > z.m) {
        z.m = x;
        z.k = k;
      }
    }
    W.tx.push({ d: W.day, f, t, x, k, det });
    if (W.tx.length > 1600) W.tx.splice(0, 400);
    W.ev.push({ f, t, x, k, d: W.day, n: typeof det === 'string' ? det : '', q: Array.isArray(det) ? sum(det.map(d => d[1])) : 0 });
    if (W.ev.length > 5000) W.ev.splice(0, 1000);
  }
  return x;
}
const cashed = W => {
  let x = 0;
  for (const h of hogares(W)) x += W.a[h].cash || 0;
  return x;
}; // billetes en las casas
const peer = (W, id) => {
  let x = 0;
  for (const l of W.lent) {
    if (l.f === id) x += l.x;
    if (l.t === id) x -= l.x;
  }
  return x;
}; // lo que le deben otros hogares menos lo que debe
function patrimonioFinanciero(W, id) {
  const a = W.a[id];
  if (tieneCuentaPropia(a))
    return peer(W, id) + (a.qb || 0) + (a.cash || 0) + a.dep + (a.froz || 0) + (a.usd || 0) * W.tc - a.loan - a.hipo - (a.card || 0);
  if (a.k === 'banco') return a.res + a.loans + a.bonos - a.deps - a.red;
  if (a.k === 'gob') return a.cta - W.qb - W.a[BANKS[0]].bonos - W.a[BANKS[1]].bonos - a.adel - (a.fx || 0) * W.tc;
  if (a.k === 'bc')
    return (
      a.usd * W.tc +
      (esNacional(W) ? W.a.gob.adel : -W.a.ext.cta) +
      W.a[BANKS[0]].red +
      W.a[BANKS[1]].red -
      W.a[BANKS[0]].res -
      W.a[BANKS[1]].res -
      W.a.gob.cta -
      cashed(W)
    );
  return (
    ausB(W, BANKS[0]) +
    ausB(W, BANKS[1]) -
    (W.a.bc.usd + dolaresGuardados(W)) * W.tc +
    (W.a.gob.fx || 0) * W.tc +
    (esNacional(W) ? 0 : W.a.ext.cta + W.a.gob.adel)
  );
}
// El rastro de un cambio: A y B son el mismo pueblo con y sin él, y W.ac guarda lo que cada uno cobró y pagó desde ese día
const NOCTA = /^(Préstamo|Cuota|Devoluci|Depósito|Compra de dólares|Venta de dólares)/;
function huella(A, B) {
  // para cada uno: cuánto se separó, contra lo que mueve en un mes, y por qué pagos
  const R = {},
    V = { i: {}, o: {} };
  for (const id in A.a) {
    const p = (A.ac || {})[id] || V,
      q = (B.ac || {})[id] || V,
      l = [];
    let mv = 0;
    for (const s of ['i', 'o'])
      for (const k of new Set([...Object.keys(p[s]), ...Object.keys(q[s])])) {
        const d = (p[s][k] || 0) - (q[s][k] || 0);
        if (!NOCTA.test(k)) mv += q[s][k] || 0;
        if (Math.abs(d) > 1) l.push([s, k, d]);
      }
    if (!l.length) continue;
    l.sort((x, y) => Math.abs(y[2]) - Math.abs(x[2]));
    const F = B.prev && B.prev[id],
      mes = F ? Math.max(sum(Object.values(F.in)), sum(Object.values(F.out))) : 0,
      di = sum(l.filter(x => x[0] === 'i').map(x => x[2])),
      dd = sum(l.filter(x => x[0] === 'o').map(x => x[2])),
      g = Math.max(Math.abs(di), Math.abs(dd)),
      n = Math.max(1, (B.day - (B.ac0 || B.day)) / 30);
    R[id] = { l, di, dd, z: g / Math.max(60, mes) / n, g, mv };
  } // z: parte de lo que mueve en un mes, por mes
  return R;
}
function audit(W) {
  // cada peso tiene contrapartida: devuelve el mayor desvío encontrado
  let e = 0,
    s = 0;
  for (const id in W.a) {
    const n = patrimonioFinanciero(W, id);
    s += n;
    e = Math.max(e, Math.abs(n - W.a[id].cum));
  }
  for (const b of BANKS) {
    let d = 0,
      l = 0;
    for (const id in W.a)
      if (W.a[id].bank === b) {
        d += W.a[id].dep + (W.a[id].froz || 0);
        l += W.a[id].loan + W.a[id].hipo + (W.a[id].card || 0);
      }
    d += ausB(W, b);
    e = Math.max(e, Math.abs(d - W.a[b].deps), Math.abs(l - W.a[b].loans));
  }
  return Math.max(e, Math.abs(s));
}
function setTC(W, v) {
  const k = v - W.tc,
    d = W.a.bc.usd * k;
  W.a.bc.cum += d;
  W.a.ext.cum -= d;
  for (const h of hogares(W)) {
    const x = (W.a[h].usd || 0) * k;
    W.a[h].cum += x;
    W.a.ext.cum -= x;
  }
  if (W.a.gob.fx) {
    const x = W.a.gob.fx * k;
    W.a.gob.cum -= x;
    W.a.ext.cum += x;
  }
  W.tc = v;
}
function news(W, n, t, tone) {
  if (W.log) {
    W.news.unshift({ d: W.day, n, t, tone });
    W.news.length = Math.min(W.news.length, 40);
  }
}

// ───────── libros de cada empresa: partida doble ─────────
// Cada cobro o pago entra dos veces: de dónde sale y a dónde va. A fin de mes se cuentan las existencias, se descuenta el desgaste y se arma el balance. Los saldos salen solo de los asientos; después se comparan con lo que la empresa tiene de verdad.
const CTA = {
  // cuenta: [nombre, grupo] · AC activo corriente, AN no corriente, PA pasivo, PN patrimonio, IN ingresos, GA gastos
  ban: ['Caja y banco', 'AC'],
  mer: ['Mercaderías', 'AC'],
  bie: ['Máquinas e instalaciones', 'AN'],
  inm: ['Casas para alquilar', 'AN'],
  tie: ['Tierras', 'AN'],
  pre: ['Préstamos a clientes', 'AC'],
  bon: ['Bonos públicos', 'AC'],
  loa: ['Préstamos bancarios', 'PA'],
  iva: ['IVA a pagar', 'PA'],
  dep: ['Depósitos de clientes', 'PA'],
  red: ['Adelantos del Banco Central', 'PA'],
  cap: ['Capital', 'PN'],
  acu: ['Resultados de meses anteriores', 'PN'],
  div: ['Ganancias repartidas', 'PN'],
  ven: ['Ventas', 'IN'],
  exi: ['Lo que crecieron el rodeo y las existencias', 'IN'],
  oin: ['Otros ingresos', 'IN'],
  ten: ['Cambio de valor de casas y tierras', 'IN'],
  cmv: ['Costo de lo vendido', 'GA'],
  exp: ['Retenciones, regalías y aranceles', 'GA'],
  sue: ['Sueldos y dirección', 'GA'],
  ene: ['Energía', 'GA'],
  ser: ['Servicios contratados', 'GA'],
  man: ['Mantenimiento y arreglos', 'GA'],
  amo: ['Desgaste de máquinas e instalaciones', 'GA'],
  imp: ['Tasas', 'GA'],
  fin: ['Intereses y comisiones', 'GA'],
  inc: ['Préstamos que no se cobran', 'GA'],
  otr: ['Diferencias y redondeos', 'GA'],
  iga: ['Impuesto a las ganancias', 'GA']
};
const ctn = (f, c) => (CTN[c] && CTN[c][f]) || CTA[c][0],
  VAR = f => (CONENE.includes(f) ? ['cmv', 'exp', 'ene'] : ['cmv', 'exp']),
  memoC = {};
function ctaDe(k, ent, bank) {
  // contra qué cuenta va cada cobro (ent) o pago
  const q = (ent ? '+' : '-') + (bank ? 'b' : '') + k;
  if (memoC[q] !== undefined) return memoC[q];
  const r = x => (memoC[q] = x);
  if (/^Rescate de bonos|^Compra de bonos/.test(k)) return r('');
  if (ent)
    return r(
      /^Aporte de los|^Emisión de acc|^Inversión extr|^Rescate bancario/.test(k)
        ? 'cap'
        : k === 'Préstamo nuevo'
          ? 'loa'
          : /^Compra de casa/.test(k)
            ? 'inm'
            : /tierra/.test(k) && !/Arriendo/.test(k)
              ? 'tie'
              : !bank && /^Intereses|Siniestro|Reaseguro|empresas públicas/.test(k)
                ? 'oin'
                : 'ven'
    );
  return r(
    k === 'Cuota de capital'
      ? 'loa'
      : k === 'IVA'
        ? 'iva'
        : k === 'Dividendos'
          ? 'div'
          : /^Compra de máq|^Obras en la|^Importación de máq/.test(k)
            ? 'bie'
            : /viviend|^Compra de casa/.test(k)
              ? 'inm'
              : /tierra/.test(k) && !/Arriendo/.test(k)
                ? 'tie'
                : bank && /Intereses/.test(k)
                  ? 'cmv'
                  : /^Compra |^Importación|^Energía comprada|Insumos|^Materiales|Siniestro|Reaseguro/.test(k)
                    ? 'cmv'
                    : /^Sueldo|Aguinaldo|directorio/.test(k)
                      ? 'sue'
                      : /Nafta|Electricidad|^Gas$|^Agua y/.test(k)
                        ? 'ene'
                        : /las ganancias/.test(k)
                          ? 'iga'
                          : /Reten|Regal|Arancel/.test(k)
                            ? 'exp'
                            : /Tasa local|Impuesto|Patente/.test(k)
                              ? 'imp'
                              : /Intereses|Comisiones banc/.test(k)
                                ? 'fin'
                                : /Mantenim|Arreglo|Reparac|Indemniz/.test(k)
                                  ? 'man'
                                  : 'ser'
  );
}
function asiento(W, f, k, c, x, d = W.day) {
  // c: [debe, haber]; suma con el asiento igual del mismo día
  const L = W.lib[f];
  if (Math.abs(x) < 1e-6) return;
  if (x < 0) {
    c = [c[1], c[0]];
    x = -x;
  }
  const s = L.s;
  s[c[0]] = (s[c[0]] || 0) + x;
  s[c[1]] = (s[c[1]] || 0) - x;
  const m = L.m;
  for (let i = m.length - 1; i >= 0 && m[i][0] === d; i--)
    if (m[i][1] === k && m[i][2] === c[0] && m[i][3] === c[1]) {
      m[i][4] += x;
      return;
    }
  m.push([d, k, c[0], c[1], x]);
}
function anota(W, id, k, x, ent) {
  const L = W.lib && W.lib[id];
  if (!L) return;
  const c = ctaDe(k, ent, W.a[id].k === 'banco');
  if (c) asiento(W, id, k, ent ? ['ban', c] : [c, 'ban'], x);
}
const stockV = (W, f) =>
  f === PAPEL.super
    ? sum(W.a[PAPEL.super].st.map((q, i) => q * W.pd[i]))
    : f === PAPEL.mayorista
      ? sum(W.a[PAPEL.mayorista].st.map((q, i) => q * W.a[PAPEL.mayorista].cost[i]))
      : f === PAPEL.cooperativa
        ? sum(W.a[PAPEL.cooperativa].st.map((q, i) => q * W.pc[i] * 0.8)) + W.herd[PAPEL.cooperativa] * headPrice(W)
        : f === PAPEL.estancia
          ? W.herd[PAPEL.estancia] * headPrice(W) + W.silo * W.bol.gr.p
          : 0; // al costo
const casasV = (W, f) => sum(hogares(W).map(h => (W.a[h].prop === f && W.a[h].lot !== 1 && !W.a[h].obr ? valorDeCasa(W, h) : 0))),
  tieV = (W, f) => W.land.o.filter(o => o === f).length * W.land.p,
  cajaV = a => (a.k === 'banco' ? a.res : a.dep + (a.froz || 0) + (a.qb || 0));
function abreLibros(W) {
  W.lib = {};
  for (const f of [...firmas(W), ...BANKS]) abreLibro(W, f);
}
function abreLibro(W, f) {
  {
    const a = W.a[f],
      b = a.k === 'banco',
      s = b
        ? { ban: a.res, pre: a.loans, bon: a.bonos, dep: -a.deps, red: -a.red, bie: 6000 }
        : {
            ban: cajaV(a),
            mer: stockV(W, f),
            bie: a.costM * (BIE[f] || 2.5),
            inm: casasV(W, f),
            tie: tieV(W, f),
            loa: -a.loan,
            iva: -a.iva
          };
    s.cap = -sum(Object.values(s));
    W.lib[f] = { s, i: { ...s }, m: [], p: null, h: [] };
  }
}
function cierraLibros(W) {
  // fin de mes: ajustes, resultado y balance
  for (const f in W.lib) {
    const a = W.a[f],
      L = W.lib[f],
      s = L.s,
      bk = a.k === 'banco',
      d = W.day;
    if (a.shut) {
      delete W.lib[f];
      continue;
    }
    if (bk) {
      const nc = a.loans - (s.pre || 0),
        fl = k => -(s[k] || 0),
        pn0 =
          -(s.cap || 0) -
          (s.acu || 0) -
          (s.div || 0) +
          sum(
            Object.keys(s)
              .filter(k => /IN|GA/.test(CTA[k][1]))
              .map(k => -s[k])
          ) -
          (s.bie || 0),
        los = pn0 - (a.res + a.loans + a.bonos - a.deps - a.red);
      if (L.abs) {
        asiento(W, f, 'Absorbe al otro banco', ['pre', 'cap'], -los);
        asiento(W, f, 'Clientes que se suman', ['pre', 'dep'], nc + los);
        L.abs = 0;
      } else {
        asiento(W, f, 'Créditos dados menos cuotas cobradas', ['pre', 'dep'], nc + los);
        asiento(W, f, 'Préstamos que no se cobran', ['inc', 'pre'], los);
      }
      asiento(W, f, 'Compra o cobro de bonos', ['bon', 'ban'], a.bonos - (s.bon || 0));
      asiento(W, f, 'Adelantos del Banco Central', ['ban', 'red'], a.red - fl('red'));
      asiento(W, f, 'Movimiento de las cuentas de clientes', ['ban', 'dep'], a.deps - fl('dep'));
    } else {
      asiento(W, f, 'IVA incluido en las ventas', ['ven', 'iva'], a.iva + (s.iva || 0));
      asiento(
        W,
        f,
        'Recuento de existencias',
        ['mer', f === PAPEL.cooperativa || f === PAPEL.estancia ? 'exi' : 'cmv'],
        stockV(W, f) - (s.mer || 0)
      );
      asiento(W, f, 'Nuevo valor de las casas', ['inm', 'ten'], casasV(W, f) - (s.inm || 0));
      asiento(W, f, 'Nuevo valor de las tierras', ['tie', 'ten'], tieV(W, f) - (s.tie || 0));
      asiento(W, f, 'Deuda que el banco dio por perdida', ['loa', 'oin'], -(a.loan + (s.loa || 0)));
      if (W.qb > 0 || W.r.bon) W.qbx = 1;
      if (W.qbx) asiento(W, f, 'Diferencia por usar bonos', ['ban', 'otr'], cajaV(a) - s.ban);
    }
    asiento(W, f, 'Desgaste del mes', ['amo', 'bie'], (s.bie || 0) * FIJO.desC);
    const r = {},
      may = {};
    for (const k in s) if (/IN|GA/.test(CTA[k][1])) r[k] = -s[k];
    const R = sum(Object.values(r));
    for (const k of new Set([...Object.keys(L.i), ...Object.keys(s)])) {
      const D = sum(L.m.filter(m => m[2] === k).map(m => m[4])),
        H = sum(L.m.filter(m => m[3] === k).map(m => m[4])),
        i = L.i[k] || 0;
      if (Math.abs(i) + D + H > 0.01) may[k] = [i, D, H, i + D - H];
    }
    const bal = {};
    for (const k in s) if (!/IN|GA/.test(CTA[k][1]) && Math.abs(s[k]) > 0.005) bal[k] = s[k];
    const G = -sum(
      Object.keys(r)
        .filter(k => CTA[k][1] === 'GA' && !['cmv', 'iga'].includes(k))
        .map(k => r[k])
    );
    L.p = {
      d,
      asi: L.m.map(m => [m[0], m[1], m[2], m[3], +m[4].toFixed(2)]),
      may,
      r,
      R,
      bal,
      dif: Math.max(Math.abs(sum(Object.values(bal)) - R), Math.abs(s.ban - cajaV(a)))
    };
    L.h.push([W.day, r.ven || 0, -(r.cmv || 0), G, R, -(s.cap || 0) - (s.acu || 0) - (s.div || 0) + R].map(x => +x.toFixed(1)));
    if (L.h.length > 36) L.h.shift();
    for (const k in r) delete s[k];
    s.acu = (s.acu || 0) + (s.div || 0) - R;
    delete s.div;
    L.i = { ...s };
    L.m = [];
  }
}
function costos(W, f) {
  // qué parte de lo que gasta depende de cuánto vende y cuánto tiene que vender para no perder
  const L = W.lib && W.lib[f],
    p = L && L.p;
  if (!p) return null;
  const r = p.r,
    v = r.ven || 0,
    V = VAR(f),
    va = -sum(V.map(k => r[k] || 0)),
    fi = -sum(
      Object.keys(r)
        .filter(k => CTA[k][1] === 'GA' && !V.includes(k) && !['iga', 'inc', 'otr'].includes(k))
        .map(k => r[k])
    ),
    mc = v > 1 ? 1 - va / v : 0;
  return { v, va, fi, mc, eq: mc > 0.01 ? fi / mc : null, R: p.R };
}

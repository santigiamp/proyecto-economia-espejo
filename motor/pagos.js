/* Economía Espejo · Tasas, crédito, tarjeta, billetes, impuestos y ventas. */
'use strict';

// ───────── tasas y crédito ─────────
const tasaMensual = r => Math.pow(1 + r / 100, 1 / 12) - 1;
const tasaPrestamo = (W, b) => tasaMensual(W.r.tasa + reglaPara(W, 'spr', b));
const parteInmovilizada = (W, b) => clamp((reglaPara(W, 'enc', b) - 10) / 90, 0, 1); // qué parte de los depósitos queda guardada sin poder prestarse, por encima del encaje habitual
const tasaDeposito = (W, b) =>
  tasaMensual(W.r.tasa * 0.6) * (1 - (b ? parteInmovilizada(W, b) : (parteInmovilizada(W, BANKS[0]) + parteInmovilizada(W, BANKS[1])) / 2)); // con encaje del 100% el banco solo guarda la plata: no paga interés
const cupoDeCredito = (W, b) => {
  const B = W.a[b],
    e = reglaPara(W, 'enc', b) / 100;
  return Math.max(0, (B.res - B.red - e * B.deps) / Math.max(0.01, e) + (1 - e) * B.deps);
}; // cuánto puede prestar creando depósitos; con 100%, solo su plata propia
function limit(W, a) {
  const real = tasaPrestamo(W, a.bank) - (a.piE || 0),
    ease = reglaPara(W, 'cre', a.bank) / 100;
  const base = a.k === 'hogar' ? 2 * a.y : 1.2 * a.costM;
  return base * clamp(1.15 - W.r.s_crd * real, 0.1, 1.8) * ease;
}
const liquidezDelBanco = b =>
  clamp(1.2 - b.red / Math.max(1, 0.2 * b.deps), 0, 1) * clamp((1.7 * b.deps) / (b.dr || b.deps || 1) - 0.6, 0.1, 1); // un banco que pierde depósitos, o que vive de lo que le presta el Central, corta el crédito
function borrow(W, id, x) {
  if (id === 'igl' || id === 'h19' || W.a[id].shut) return 0; // la parroquia y el sacerdote no se endeudan

  if (W.r.tru) return 0;
  const a = W.a[id],
    b = W.a[a.bank],
    cap = patrimonioFinanciero(W, a.bank) / Math.max(1, b.loans + b.bonos);
  const ok = clamp(Math.min(x, cupoDeCredito(W, a.bank), limit(W, a) * liquidezDelBanco(b) * (1 - 0.6 * W.fear) - a.loan), 0, x);
  if (ok < 1 || cap < 0.06) return 0;
  a.loan += ok;
  a.dep += ok;
  b.loans += ok;
  b.deps += ok;
  anota(W, id, 'Préstamo nuevo', ok, true); // el préstamo crea el depósito
  W.newCred += ok;
  if (W.log) {
    W.tx.push({ d: W.day, f: a.bank, t: id, x: ok, k: 'Préstamo nuevo' });
    W.ev.push({ d: W.day, f: a.bank, t: id, x: ok, k: 'Préstamo nuevo' });
  }
  return ok;
}
function writeOff(W, id) {
  const a = W.a[id],
    x = a.loan + a.hipo + (a.card || 0);
  if (x > 0) {
    a.loan = a.hipo = a.card = 0;
    a.cum += x;
    W.a[a.bank].loans -= x;
    W.a[a.bank].cum -= x;
  }
  return x;
}
function repay(W, id, x, f) {
  const a = W.a[id],
    b = W.a[a.bank];
  x = Math.min(x, a[f], a.dep);
  if (x <= 0) return 0;
  a[f] -= x;
  a.dep -= x;
  b.loans -= x;
  b.deps -= x;
  anota(W, id, 'Cuota de capital', x, false);
  if (W.log && x > 0.5) {
    const t = { d: W.day, f: id, t: a.bank, x, k: 'Cuota de capital' };
    W.tx.push(t);
    W.ev.push(t);
  }
  return x;
}
const cardMax = (W, a) =>
  a.k !== 'hogar' || a.nocard || W.r.tru
    ? 0
    : Math.max(0, reglaPara(W, 'tli', a.bank) * a.y * Math.min(1, reglaPara(W, 'cre', a.bank) / 100) - (a.card || 0)); // cupo que le queda
function charge(W, id, x) {
  if (id === 'igl' || id === 'h19') return 0; // paga con tarjeta: el banco adelanta la plata y anota la deuda
  const a = W.a[id],
    b = W.a[a.bank],
    y = Math.min(x, cardMax(W, a), cupoDeCredito(W, a.bank));
  if (y < 1 || patrimonioFinanciero(W, a.bank) < 0.04 * b.loans) return 0;
  a.card = (a.card || 0) + y;
  a.dep += y;
  b.loans += y;
  b.deps += y;
  W.newCred += y;
  if (W.log) {
    const t = { d: W.day, f: a.bank, t: id, x: y, k: 'Pago con tarjeta' };
    W.tx.push(t);
    W.ev.push(t);
  }
  return y;
}
function trade(W, h, x) {
  // x>0 compra dólares para ahorrar, x<0 vende
  const a = W.a[h],
    B = W.a.bc;
  if (x > 0) {
    pay(W, h, 'bc', x, 'Compra de dólares para ahorrar');
    a.cum += x;
    B.cum -= x;
  } else {
    pay(W, 'bc', h, -x, 'Venta de dólares ahorrados');
    a.cum += x;
    B.cum -= x;
  }
  a.usd += x / W.tc;
  B.usd -= x / W.tc;
}
function stash(W, h, x) {
  // x>0 saca billetes del banco y los guarda en casa; x<0 los vuelve a depositar
  const a = W.a[h],
    b = W.a[a.bank];
  x = x > 0 ? Math.min(x, a.dep, W.runs.banco && !W.runs.banco.help ? Math.max(0, b.res) : 1e15) : -Math.min(-x, a.cash || 0);
  if (!x) return;
  a.dep -= x;
  a.cash = (a.cash || 0) + x;
  b.deps -= x;
  b.res -= x;
  const q = (b.deps * reglaPara(W, 'enc', a.bank)) / 100;
  if (b.res < q && !(W.runs.banco && !W.runs.banco.help)) {
    b.red += q - b.res;
    b.res = q;
  }
  if (W.log && Math.abs(x) > 1) {
    const t = {
      d: W.day,
      f: x > 0 ? a.bank : h,
      t: x > 0 ? h : a.bank,
      x: Math.abs(x),
      k: x > 0 ? 'Retiro de efectivo' : 'Depósito de efectivo'
    };
    W.tx.push(t);
    W.ev.push(t);
  }
}
const chanceDeTrueque = (W, id) =>
  !W.r.tru ? 1 : clamp((W.r.s_tru / 100) * (id && W.a[id].k === 'hogar' ? 0.75 + 0.06 * (W.a[id].nt || 4) : 1), 0.05, 1); // trueque: chance de que el otro quiera lo que uno ofrece
function reunePlata(W, id, x) {
  const a = W.a[id],
    m = x - 1e-6;
  /* si falta menos que eso es redondeo, no una falta de plata: no se saca la tarjeta ni se pide un préstamo */ if (a.dep < m && a.cash)
    stash(W, id, a.dep - x);
  if (a.dep < m) charge(W, id, x - a.dep);
  if (a.dep < m) borrow(W, id, (x - a.dep) * 1.05 + 1);
  return Math.max(0, Math.min(x, a.dep));
}
function govFund(W, x) {
  const g = W.a.gob;
  if (g.cta >= x) return;
  let need = x - g.cta + 100,
    em = esNacional(W) ? (need * W.r.emi) / 100 : 0,
    bo = need - em;
  const free = BANKS.map(b => Math.max(0, W.a[b].res - (W.a[b].deps * reglaPara(W, 'enc', b)) / 100) * 0.7),
    tot = sum(free);
  const sold = Math.min(bo, tot);
  BANKS.forEach((b, i) => {
    const s = tot ? (sold * free[i]) / tot : 0;
    W.a[b].res -= s;
    W.a[b].bonos += s;
    g.cta += s;
    if (W.log && s > 1) {
      const t = { d: W.day, f: b, t: 'gob', x: s, k: 'Compra de bonos' };
      W.tx.push(t);
      W.ev.push(t);
    }
  });
  em += bo - sold;
  g.adel += em;
  g.cta += em;
  if (!esNacional(W)) W.a.ext.cta -= em;
  W.emi += em;
  if (W.log && em > 1) {
    const t = {
      d: W.day,
      f: esNacional(W) ? 'bc' : 'ext',
      t: 'gob',
      x: em,
      k: esNacional(W) ? 'Emisión para el Tesoro' : 'Auxilio financiero'
    };
    W.tx.push(t);
    W.ev.push(t);
  }
}
const pagaElEstado = (W, t, x, k, det) => {
  govFund(W, x);
  return pay(W, 'gob', t, x, k, det);
};
// impuestos nacionales: quedan adentro si sos gobierno nacional; si no, se van y vuelve una parte
function cobraImpuesto(W, f, x, k) {
  if (esNacional(W)) return pay(W, f, 'gob', x, k);
  const y = pay(W, f, 'ext', x, k);
  W.nat += y;
  return y;
}
const consumoElegido = (W, h, f) => {
  const a = W.a[h];
  return a && a.va && a.va[f] !== undefined ? a.va[f] : 1;
}; // dónde puede cada casa comprar más o menos, y cuánto decidió: 1 es como siempre
function vendeAlHogar(W, h, r, x, k) {
  const f = negocio(W, r, h);
  if (!hay(W, f)) {
    const y = pay(W, h, f, x * chanceDeTrueque(W, h) * (ELIGE.includes(r) && !/^Compra de /.test(k) ? consumoElegido(W, h, r) : 1), k);
    W.cons += y;
    return y;
  }
  /* no lo hay: `pay` lo trae de afuera si es una cosa, y si no, no se compra */ if (f !== r)
    x = Math.min(x * (W.px[f] / W.px[r]), Math.max(0, W.a[h].dep));
  /* el negocio de barrio puede cobrar más que el del centro: nunca más de lo que la casa tiene */ x *=
    chanceDeTrueque(W, h) * inputs(W, f) * vende(W, f, k) * (ELIGE.includes(r) && !/^Compra de /.test(k) ? consumoElegido(W, h, r) : 1);
  if (DATOS_DE_EMPRESA[f] && DATOS_DE_EMPRESA[f].prod) {
    const D = (W.dmd[f] = W.dmd[f] || [0, 0]),
      g = W.rat[f] === undefined ? 1 : W.rat[f];
    D[0] += x;
    x *= g;
    D[1] += x;
  }
  const y = pay(W, h, f, x, k);
  W.cons += y;
  if (!SINIVA.includes(r)) W.a[f].iva += (y * W.r.iva) / (100 + W.r.iva);
  return y;
} // venta de un servicio a un hogar. `r` es el rubro: le compra al negocio de ese rubro que le queda más cerca (`negocio`), al precio de ese negocio
const alcanzaA = (W, f, t, x) =>
  hay(W, t)
    ? x
    : !seTrae(W, t)
      ? 0
      : f === 'gob'
        ? dolaresParaImportar(W, x)
        : Math.min(W.a[f].k === 'hogar' ? dolaresDisponibles(W, x) : dolaresParaImportar(W, x), W.a[f].dep / (1 + W.r.ara / 100)); // cuánto de x se le puede comprar hoy a ese lugar: todo si está abierto; si no, lo que dejen traer los dólares y el arancel; nada si era un servicio
function deAfuera(W, f, x, k, det) {
  // lo que no vende nadie en el pueblo y se puede traer: se paga afuera, mientras haya dólares, y con el arancel de toda importación
  const a = W.a[f],
    ara = W.r.ara / 100,
    y = pay(
      W,
      f,
      'ext',
      f === 'gob'
        ? dolaresParaImportar(W, x)
        : Math.min(a.k === 'hogar' ? dolaresDisponibles(W, x) : dolaresParaImportar(W, x), a.dep / (1 + ara)),
      k,
      det
    );
  W.imp += y;
  if (f !== 'gob' && ara > 0) cobraImpuesto(W, f, Math.min(y * ara, a.dep), 'Arancel');
  return y;
}
const social = (W, t, x, k, det) => (esNacional(W) ? pagaElEstado(W, t, x, k, det) : pay(W, 'ext', t, x, k, det));
const quota = (W, h, x) => {
  const a = W.a[h],
    q = reglaPara(W, 'cup', h) >= 1000 ? 1e12 : a.cq === undefined ? 1e12 : a.cq * W.tc;
  return Math.min(dolaresDisponibles(W, x), q / (1 + 0));
};
function abroad(W, h, x, k, det) {
  // gasto en dólares de un hogar: descuenta del cupo y paga el recargo
  const a = W.a[h],
    y = pay(W, h, 'ext', Math.min(quota(W, h, x), a.dep / (1 + W.r.rec / 100)), k, det);
  if (a.cq !== undefined) a.cq = Math.max(0, a.cq - y / W.tc);
  W.imp += y;
  W.cons += y;
  if (W.r.rec) cobraImpuesto(W, h, Math.min((y * W.r.rec) / 100, a.dep), 'Recargo al dólar');
  return y;
}
// qué parte de su actividad necesita insumos o mercadería de afuera
const inputs = (W, f) => 1 - (((NEED[f] || 0) * W.r.s_ins) / 100) * (1 - (W.ins === undefined ? 1 : W.ins));
// Las dos constructoras compiten: a igual calidad gana la que pide menos, y la que tiene poco trabajo baja el precio
const ofertasDeObra = W =>
  CONSTRUCTORAS.filter(f => !W.a[f].shut && trabajanHoy(W, f).length)
    .map(f => [f, W.px[f] * (1 + 0.04 * noise(W, 'oferta' + f)) * (1 + 0.1 * clamp((W.a[f].util || 0.8) - 1, 0, 1))])
    .sort((x, y) => x[1] - y[1]);
const winner = W => (ofertasDeObra(W)[0] || CONSTRUCTORAS)[0];
const contractor = (W, h) => {
  const l = ofertasDeObra(W);
  return !l[1] ? winner(W) : dice(W, 'presu' + h) < 1 / (1 + Math.pow(l[0][1] / l[1][1], 5)) ? l[0][0] : l[1][0];
}; // un hogar pide dos presupuestos y casi siempre elige el más barato
function supplies(W, f, base) {
  // compra lo que necesita para producir: a alguien del pueblo si le conviene, y si no, afuera
  const a = W.a[f],
    L = INS[f];
  if (!L || a.shut || !(base > 1)) return;
  const t = base * sum(L.map(l => l[1])),
    k = Math.min(1, (a.dep * 0.5) / t),
    away = (((1 + W.r.ara / 100) / 1.1) * W.tc) / TC0;
  let ex = 0;
  const im = [];
  for (const [n, s, p, fl] of L) {
    const x = base * s * k * cambiaTec(W, f, 'insumos') * (p === 'ext' ? 1 - 0.35 * avanceTecnico(W, 'mater') : 1),
      i = MATS.findIndex(m => m[0] === n);
    let h = 1;
    if (p !== 'ext' && !W.a[p].shut && empleadosDe(W, p).length)
      h = share(
        W,
        W.px[p] || (p === PAPEL.mayorista ? W.pd[18] / (PRECIO_DE_PRODUCTOR[18] * (1 + MD0)) : subaDeSueldos(W, p)),
        away * (fl || 1.25)
      );
    if (h < 1) {
      const y = pay(W, f, p, Math.min(x * (1 - h), a.dep), 'Insumos del pueblo', n);
      W.matl[i] += y;
    }
    if (h > 0.001) im.push([i, x * h, n]);
  }
  const want = sum(im.map(z => z[1])),
    q = want ? Math.min(dolaresParaImportar(W, want), a.dep) / want : 0;
  if (q > 0) {
    ex = pay(
      W,
      f,
      'ext',
      want * q,
      'Insumos importados',
      im
        .slice()
        .sort((x, y) => y[1] - x[1])
        .slice(0, 2)
        .map(z => z[2])
        .join(' y ')
    );
    W.imp += ex;
    for (const z of im) W.matx[z[0]] += z[1] * q;
  }
}
const dolaresParaImportar = (W, x) => (dolaresDisponibles(W, x) * W.r.aut) / 100; // importaciones de empresas
const dolaresDisponibles = (W, x) => {
  if (!esNacional(W)) return x;
  const lim = W.a.bc.usd * W.tc,
    low = W.usd0 * 0.25;
  return W.a.bc.usd > low ? x : clamp(x, 0, x * Math.max(0, W.a.bc.usd / low)) && Math.min(x * Math.max(0, W.a.bc.usd / low), lim * 0.3);
};

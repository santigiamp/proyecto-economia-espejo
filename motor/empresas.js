/* Economía Espejo · Campo, distribuidora, bar, cómo se fija cada precio. */
'use strict';

function kitchen(W) {
  // el bar cocina con mercadería de la distribuidora
  for (const b of delRubro(W, PAPEL.bar)) {
    const B = W.a[b],
      D = W.a[PAPEL.mayorista],
      L = [
        [0, 0.15],
        [4, 0.1],
        [10, 0.2],
        [12, 0.4],
        [13, 0.15]
      ],
      m = Math.min((0.26 * (B.rev || 0) * 7) / 30, B.dep * 0.3),
      det = [];
    let c = 0;
    if (!hay(W, PAPEL.mayorista)) {
      pay(W, b, PAPEL.mayorista, m, 'Compra mayorista');
      continue;
    } // sin distribuidora, la comida del bar también llega de afuera
    for (const [i, s] of L) {
      const x = Math.min((m * s) / W.pd[i], D.st[i]);
      D.st[i] -= x;
      c += x * W.pd[i];
      if (x > 0.01) det.push([i, +x.toFixed(1), +W.pd[i].toFixed(2)]);
    }
    pay(W, b, PAPEL.mayorista, c, 'Compra mayorista', det);
    W.volD += sum(det.map(q => q[1] * PRECIO_DE_PRODUCTOR[q[0]] * (1 + MD0)));
  }
}
function restock(W) {
  // el súper le compra a la distribuidora
  const S = W.a[PAPEL.super],
    D = W.a[PAPEL.mayorista],
    det = [],
    hayD = hay(W, PAPEL.mayorista),
    ara = 1 + W.r.ara / 100;
  if (!hay(W, PAPEL.super)) return;
  let want = W.dem.map((d, i) => {
    // sin distribuidora, el súper trae todo de afuera
    let x = Math.max(0, d * 13 - S.st[i]);
    if ((W.r.tope || law(W, 'max', i)) && W.ps[i] < W.pd[i] * (1 + W.r.iva / 100) * 1.08) x *= 0.2;
    D.dem[i] += (x / 3 - D.dem[i]) * 0.06;
    S.cost[i] = hayD ? W.pd[i] : W.pd[i] * ara;
    return hayD ? Math.min(x, D.st[i]) : x;
  });
  {
    const pers = f => trabajanHoy(W, f).length / Math.max(1, empleadosDe(W, f).length),
      s = clamp(0.35 + 0.65 * (hayD ? (pers(PAPEL.mayorista) + pers(PAPEL.super)) / 2 : pers(PAPEL.super)), 0.35, 1);
    want = want.map(x => x * s * (0.4 + 0.6 * chanceDeTrueque(W)));
  } // sin personal se reparte menos
  const cost = sum(want.map((x, i) => x * W.pd[i])),
    k0 = !cost ? 0 : Math.min(1, reunePlata(W, PAPEL.super, hayD ? cost : cost * ara) / (hayD ? cost : cost * ara)),
    k = hayD || !cost ? k0 : pay(W, PAPEL.super, PAPEL.mayorista, cost * k0, 'Compra mayorista') / cost; // de afuera entra solo lo que se llegó a pagar
  want.forEach((x, i) => {
    x *= k;
    S.st[i] += x;
    if (hayD) D.st[i] -= x;
    else {
      W.brt[i] += x;
      W.brv[i] += x * W.pd[i];
    }
    if (x > 0.01) det.push([i, +x.toFixed(1), +W.pd[i].toFixed(2)]);
  });
  if (hayD) pay(W, PAPEL.super, PAPEL.mayorista, cost * k, 'Compra mayorista', det);
  W.volD += sum(want.map((x, i) => x * PRECIO_DE_PRODUCTOR[i] * (1 + MD0)));
}
function supply(W) {
  // la distribuidora le compra al campo y afuera, lo que le convenga
  const D = W.a[PAPEL.mayorista],
    C = W.a[PAPEL.cooperativa],
    dl = [],
    dx = [],
    ara = 1 + W.r.ara / 100,
    hayC = hay(W, PAPEL.cooperativa),
    L = GOODS.map(g => g.o === 'L' && hayC);
  if (!hay(W, PAPEL.mayorista)) return; // sin campo propio, todo se trae de afuera
  const ord = D.dem.map((d, i) => Math.max(0, d * 14 - D.st[i]) * (0.4 + 0.6 * chanceDeTrueque(W))),
    op = ord.map((x, i) => L[i] && world(W, i) > 0),
    px = ord.map((x, i) =>
      !L[i]
        ? W.pc[i]
        : op[i]
          ? (world(W, i) * W.r.wal) / 100
          : W.r.fal
            ? (((1.35 * PRECIO_DE_PRODUCTOR[i] * W.tc) / TC0) * W.r.wal) / 100
            : 0
    ),
    xs = Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    ls = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  ord.forEach((x, i) => {
    const fa = W.r.fal / 100,
      h = !L[i] ? 1 : op[i] ? share(W, W.pc[i], px[i] * ara) : px[i] ? clamp((W.pc[i] / (px[i] * ara) - 1) * 3, 0, 1) * fa : 0;
    ls[i] = x * (1 - h);
    xs[i] = x * h;
    if (L[i]) {
      C.dem[i] += (ls[i] / 5 - C.dem[i]) * 0.1;
      const q = Math.min(ls[i], C.st[i]);
      if (px[i]) xs[i] += (ls[i] - q) * (op[i] ? 1 : fa);
      ls[i] = q;
    }
  }); // si falta local y se puede importar, se completa con lo de afuera
  const cl = sum(ls.map((x, i) => x * W.pc[i])),
    cx = sum(xs.map((x, i) => x * px[i])),
    nor = sum(xs.map((x, i) => (x > 0 ? W.dem[i] * 5.3 * px[i] : 0))),
    aq = cx ? dolaresParaImportar(W, cx) / cx : 0,
    lim = aq < 0.999 && cx ? Math.min(1, (aq * nor) / cx) : aq,
    need = cl + cx * lim * ara,
    k = need ? Math.min(1, reunePlata(W, PAPEL.mayorista, need) / need) : 0;
  ord.forEach((x, i) => {
    const a = ls[i] * k,
      b = xs[i] * k * lim;
    D.st[i] += a + b;
    if (L[i]) C.st[i] -= a;
    W.brt[i] += b;
    W.brv[i] += b * px[i];
    W.loc[i] += L[i] ? a : 0;
    if (a > 0.01) dl.push([i, +a.toFixed(1), +W.pc[i].toFixed(2)]);
    if (b > 0.01) dx.push([i, +b.toFixed(1), +px[i].toFixed(2)]);
    D.cost[i] = L[i]
      ? a + b > 0.01 && px[i]
        ? (a * W.pc[i] + b * px[i] * ara) / (a + b)
        : px[i]
          ? D.cost[i]
          : W.pc[i]
      : (W.pc[i] * ara) / 1.1;
  });
  pay(W, PAPEL.mayorista, PAPEL.cooperativa, cl * k, 'Compra de cosecha', dl);
  pay(W, PAPEL.mayorista, 'ext', cx * k * lim, 'Importación', dx);
  W.imp += cx * k * lim;
  cobraImpuesto(W, PAPEL.mayorista, cx * k * lim * (ara - 1), 'Arancel');
  if (lim < 0.7 && cx > 1 && !W.shock.fxw) {
    W.shock.fxw = 30;
    news(W, 'bc', 'Faltan dólares: el Central raciona las importaciones y empiezan a faltar productos de afuera.', 'mal');
  }
}
const harvest = W => (W.r.pro / 100) * (W.shock.sequia ? 0.4 + 0.35 * avanceTecnico(W, 'semilla') : 1) * W.yl[PAPEL.cooperativa];
const HEAD = 190; // kilos de carne por animal
function ranch(W) {
  // la carne sale del rodeo: no se puede apurar
  const C = W.a[PAPEL.cooperativa],
    hayC = hay(W, PAPEL.cooperativa),
    up = clamp((W.pc[12] / W.pcm - 1) * 6, 0, 1),
    tot = W.herd[PAPEL.estancia] + W.herd[PAPEL.cooperativa];
  if (tot < 1) return;
  const heads = Math.min(hayC ? Math.max(0, C.dem[12] * 11 - C.st[12]) / HEAD : 1e9, tot * 0.0011 * (1 - (up * W.r.s_ret) / 100));
  if (heads <= 0) return;
  if (hayC) {
    C.st[12] += heads * HEAD;
    W.mk[12] += heads * HEAD;
  } // sin quien la compre acá, la hacienda se vende afuera
  const e = (heads * W.herd[PAPEL.estancia]) / tot;
  W.herd[PAPEL.estancia] -= e;
  W.herd[PAPEL.cooperativa] -= heads - e;
  W.sold = (W.sold || 0) + e * HEAD * (hayC ? W.pc[12] : precioAfuera(W, 12)) * 0.62;
  W.head = (W.head || 0) + heads;
}
function breed(W) {
  // pariciones del mes, según el campo disponible y la lluvia
  const K = { [PAPEL.estancia]: (900 * talla(W) * W.r.cam) / 100, [PAPEL.cooperativa]: 200 * talla(W) };
  for (const f in K) {
    const n = W.herd[f];
    W.herd[f] = Math.max(0, n + n * 0.045 * (1 - n / Math.max(1, K[f])) * (W.shock.sequia ? -0.6 : 1));
  }
  W.pcm += (W.pc[12] - W.pcm) * 0.15;
}
function produce(W) {
  const C = W.a[PAPEL.cooperativa],
    cap = trabajoEfectivo(W, PAPEL.cooperativa) * 41 * harvest(W);
  ranch(W);
  const gap = C.dem.map((d, i) => (GOODS[i].o === 'L' && i !== 12 ? Math.max(0, d * 11 - C.st[i]) : 0)),
    val = sum(gap.map((g, i) => (g * PRECIO_DE_PRODUCTOR[i]) / factorDeTemporada(W, i)));
  const k = val ? Math.min(1, cap / val) : 0;
  gap.forEach((g, i) => {
    C.st[i] += g * k;
    W.mk[i] += g * k;
  });
  const used = Math.min(cap, val);
  C.capA += cap;
  C.useA += Math.min(val, cap * 1.3);
  const worth = ((((W.tc / TC0) * W.r.wal) / 100) * (1 - W.r.ret / 100)) / subaDeSueldos(W, PAPEL.cooperativa);
  W.expAcc += (cap - used) * clamp((worth - 0.55) * 1.6, 0, 0.8);
  W.made += used;
}
// Cuando cambia el IVA, el precio no se mueve solo: cada empresa decide qué parte traslada, según cómo le va, y va remarcando de a poco.
// a.ti: el IVA que hoy tiene metido en sus precios; a.tk: hasta dónde piensa llevarlo; a.t0: el que tenía antes del cambio; a.tm: su marca ese día; a.tx: qué parte del cambio decidió pasar quien dirige.
// Si no decidió: con a.tp (deciden los agentes) el precio queda quieto hasta que quien dirige diga otra cosa; sin eso, vale la regla.
const carga = (W, f) =>
  EXENTAS.includes(rubro(f)) ? 1 : (100 + (UTIL.includes(f) || W.a[f].ti === undefined ? W.r.iva : W.a[f].ti)) / (100 + IVA0 * 100); // en luz, agua y gas la tarifa la fija el Estado y el cambio pasa entero
function veIVA(W, f, mudo) {
  // se entera de que cambió el IVA; devuelve false si a este lugar no le toca
  const a = W.a[f],
    v = W.r.iva;
  if (EXENTAS.includes(rubro(f)) || UTIL.includes(f) || a.shut) return false;
  if (a.ti === undefined) a.ti = a.tk = a.tv = W.iv0 === undefined ? v : W.iv0;
  if (a.tv !== v) {
    const baja = v < a.tv,
      u = a.ud || a.util || 0.85,
      k = baja
        ? clamp(FIJO.tBaj + clamp((0.85 - u) * 1.2, -0.2, 0.35) - (a.dep < a.costM ? 0.2 : 0) + 0.2 * noise(W, 'tras' + f), 0.1, 1)
        : clamp(FIJO.tSub + 0.1 * noise(W, 'tras' + f), 0.5, 1);
    a.t0 = a.ti;
    a.tm = marca(W, f);
    a.tx = undefined;
    a.tp = 0;
    a.tv = v;
    a.tk = a.ti + (v - a.ti) * k;
    if (!mudo && AVISAN.includes(f))
      news(
        W,
        f,
        `${a.n}: ${baja ? `le bajan el IVA y piensa pasar a los precios ${Math.round(k * 100)} de cada 100 pesos` : `le suben el IVA y piensa cargar en los precios ${Math.round(k * 100)} de cada 100 pesos`}.`,
        baja ? 'bien' : 'mal'
      );
  }
  return true;
}
function traslado(W, f) {
  // una vez por semana, cada una en su día
  if (!veIVA(W, f)) return;
  const a = W.a[f],
    v = W.r.iva;
  if (a.tx === undefined && a.tp) a.tk = a.ti;
  else if (a.tx === undefined) a.tk += (v - a.tk) * FIJO.tCom;
  else a.tk = a.t0 + ((v - a.t0) * a.tx) / 100;
  a.ti += (a.tk - a.ti) * (a.tk < a.ti ? 0.2 : 0.45); // la competencia va gastando lo que se guardó
}
const conIVA = f => !EXENTAS.includes(rubro(f)) && ![PAPEL.mayorista, PAPEL.cooperativa].includes(f); // los que venden al por mayor lo cobran aparte
const tocaIVA = (W, f) => {
  const a = W.a[f];
  return !!a && a.k === 'empresa' && ponePx(f) && conIVA(f) && a.t0 !== undefined && a.tv === W.r.iva && Math.abs(a.t0 - a.tv) > 0.5;
}; // le cambió el IVA de lo que vende y puede elegir cuánto pasa a sus precios
const pasoIVA = (W, f) => {
  const a = W.a[f],
    d = a.tv - a.t0;
  return {
    antes: a.t0,
    hoy: a.tv,
    todo: ((100 + a.tv) / (100 + a.t0) - 1) * 100,
    ya: ((a.ti - a.t0) / d) * 100,
    va: ((a.tk - a.t0) / d) * 100,
    movio: ((((100 + a.ti) / (100 + a.t0)) * marca(W, f)) / (a.tm || marca(W, f)) - 1) * 100,
    queda: (a.rev || 0) * (1 - ((100 + a.tv) * (a.tm || marca(W, f))) / ((100 + a.ti) * marca(W, f)))
  };
}; // cuánto pasó ya, hasta dónde piensa llegar y cuánto movió su precio por decisión suya y cuánta plata por mes le deja (o le saca) lo que no pasó
const avisaIVA = W =>
  firmas(W).filter(f => veIVA(W, f, 1) && tocaIVA(W, f) && W.a[f].tx === undefined && Math.abs(W.a[f].ti - W.a[f].t0) < 1e-9); // el día del cambio: a quiénes les toca decidir antes de que se mueva un precio
const esperan = W => {
  for (const f of firmas(W))
    if (tocaIVA(W, f)) {
      const a = W.a[f];
      a.tp = 1;
      if (a.tx === undefined) a.tk = a.ti;
    }
}; // desde ahora el precio de cada lugar lo mueve solo quien lo dirige
// Cada empresa remarca en su propio día y mirando solo sus facturas, sus sueldos y su depósito.
const PRICE = {
  [PAPEL.combustible](W) {
    const t = hay(W, PAPEL.combustible)
        ? PF0 *
          (0.35 * subaDeSueldos(W, PAPEL.combustible) + (((0.65 * W.tc) / TC0) * W.r.wex) / 100) *
          (1 - W.r.des / 100) *
          carga(W, PAPEL.combustible) *
          marca(W, PAPEL.combustible)
        : ((((PF0 * W.tc) / TC0) * W.r.wex) / 100) * FLETE,
      p = W.pf;
    W.pf += ((t - p) * W.r.s_rem) / 100;
    return W.pf / p;
  },
  [PAPEL.cooperativa](W) {
    const C = W.a[PAPEL.cooperativa],
      hayC = hay(W, PAPEL.cooperativa),
      wi = subaDeSueldos(W, PAPEL.cooperativa) / rendimientoTecnico(W, PAPEL.cooperativa),
      fi = W.pf / PF0,
      out = ((((W.tc / TC0) * W.r.wal) / 100) * (1 - W.r.ret / 100)) / 0.95;
    let p0 = 0,
      p1 = 0;
    GOODS.forEach((g, i) => {
      p0 += W.pc[i];
      if (g.o === 'X' || !hayC)
        W.pc[i] += ((precioAfuera(W, i) * (g.o === 'X' ? 1 : FLETE) - W.pc[i]) * W.r.s_rem) / 100; // precio de lista del importador
      else {
        const c = C.st[i] / Math.max(0.01, C.dem[i] * 11);
        W.scar[i] = clamp(W.scar[i] * (1 + clamp((0.6 - c) * 0.12, 0, 0.06)) + (1 - W.scar[i]) * 0.08, 0.85, 3);
        W.pc[i] +=
          (((PRECIO_DE_PRODUCTOR[i] *
            marca(W, PAPEL.cooperativa) *
            (0.55 * wi + 0.1 * fi + 0.35 * out) *
            Math.pow(W.scar[i], adj(W, 'g' + i) / 50)) /
            factorDeTemporada(W, i, 0.6) -
            W.pc[i]) *
            W.r.s_rem) /
          100;
        const lo = law(W, 'sos', i);
        if (lo) W.pc[i] = Math.max(W.pc[i], lo.v);
      }
      p1 += W.pc[i];
    });
    return p1 / p0;
  },
  [PAPEL.mayorista](W) {
    const D = W.a[PAPEL.mayorista],
      wi = subaDeSueldos(W, PAPEL.mayorista) / rendimientoTecnico(W, PAPEL.mayorista),
      fi = W.pf / PF0,
      m = reglaPara(W, 'md', PAPEL.mayorista) / 100,
      p0 = sum(W.pd);
    if (!hay(W, PAPEL.mayorista)) {
      GOODS.forEach((g, i) => {
        W.pd[i] += ((precioAfuera(W, i) * (1 + MD0) * FLETE - W.pd[i]) * W.r.s_rem) / 100;
      });
      return sum(W.pd) / p0;
    }
    GOODS.forEach((g, i) => {
      W.pd[i] +=
        (((D.cost[i] + m * (0.55 * PRECIO_DE_PRODUCTOR[i] * wi + 0.15 * PRECIO_DE_PRODUCTOR[i] * fi + 0.3 * D.cost[i])) *
          marca(W, PAPEL.mayorista) -
          W.pd[i]) *
          W.r.s_rem) /
        100;
    });
    return sum(W.pd) / p0;
  },
  [PAPEL.super](W) {
    const S = W.a[PAPEL.super],
      wi = subaDeSueldos(W, PAPEL.super) / rendimientoTecnico(W, PAPEL.super),
      fi = W.pf / PF0,
      m = W.r.ms / 100,
      p0 = sum(W.ps);
    if (!hay(W, PAPEL.super)) {
      GOODS.forEach((g, i) => {
        W.ps[i] += ((precioAfuera(W, i) * (1 + MD0) * (1 + MS0) * (1 + IVA0) * FLETE - W.ps[i]) * W.r.s_rem) / 100;
      });
      return sum(W.ps) / p0;
    } // sin quien venda acá, el precio es el de un negocio de afuera más el viaje
    GOODS.forEach((g, i) => {
      const b = PRECIO_DE_PRODUCTOR[i] * (1 + MD0),
        empty = clamp(1 - S.st[i] / Math.max(0.01, W.dem[i] * 5), 0, 1),
        t =
          (S.cost[i] + m * (0.6 * b * wi + 0.1 * b * fi + 0.3 * S.cost[i])) *
          (1 + IVA0) *
          carga(W, PAPEL.super) *
          marca(W, PAPEL.super) *
          (1 + ((0.25 * empty * adj(W, 'g' + i)) / 50) * (adj(W, 'g' + i) > 50 ? 2 : 1));
      const p = W.ps[i] + ((t - W.ps[i]) * W.r.s_rem) / 100;
      const hi = law(W, 'max', i),
        lo = law(W, 'min', i);
      W.ps[i] = clamp(W.r.tope ? Math.min(p, W.ps[i]) : p, lo ? lo.v : 0, hi ? hi.v : 1e12);
    });
    return sum(W.ps) / p0;
  }
};
const elec = W => {
  const l = law(W, 'open', 'elec');
  return l ? l.v / 100 : 1;
};
function services(W) {
  for (const f of tasadas(W)) {
    const [w, e, x] = DATOS_DE_EMPRESA[f].w,
      t =
        (w * subaDeSueldos(W, f)) / rendimientoTecnico(W, f) +
        ((e * W.pf) / PF0) * cambiaTec(W, f, 'nafta') +
        (((x * cambiaTec(W, f, 'insumos') * (f === PAPEL.electro ? elec(W) : f === 'gas' ? W.r.wgn / 100 : 1) * W.tc) / TC0) *
          (1 + W.r.ara / 100)) /
          1.1,
      u = W.a[f].ud === undefined ? W.a[f].util || 0.85 : W.a[f].ud,
      K = adj(W, rubro(f)) / 50,
      p = W.px[f],
      z = DATOS_DE_EMPRESA[f].prod
        ? 1 +
          (CONSTRUCTORAS.includes(f) ? 0.15 * clamp((W.a[f].util || 0.8) - 0.8, -0.8, 0.6) * Math.min(1, K) : 0) +
          0.5 * K * K * Math.max(0, u - 1.05)
        : f === 'gas'
          ? 1 + 1.2 * K * K * W.gnl.cut
          : f === 'luz'
            ? 1 + 0.4 * W.luz.ps
            : 1;
    W.px[f] = Math.min(p + ((t * z * carga(W, f) * marca(W, f) * (seTrae(W, f) ? FLETE : 1) - p) * W.r.s_rem) / 100, topePx(W, f));
    const a = W.a[f];
    a.piE += (((W.px[f] / p - 1) * 30) / 7 - a.piE) * 0.15;
  }
}
function reprice(W, f) {
  const a = W.a[f],
    k = PRICE[f](W) - 1;
  a.piE += ((k * 30) / 7 - a.piE) * 0.15;
} // lo que espera de los precios sale de los suyos
function scrip(W, h, x, d) {
  // sueldo pagado con bonos: nace una deuda del gobierno que circula como moneda
  if (!(x > 0)) return;
  const a = W.a[h],
    g = W.a.gob;
  a.qb = (a.qb || 0) + x;
  a.cum += x;
  W.qb += x;
  g.cum -= x;
  const o = W.flu.gob.out,
    i = W.flu[h].in,
    k = 'Sueldo en bonos';
  o[k] = (o[k] || 0) + x;
  i[k] = (i[k] || 0) + x;
  if (W.log) {
    const t = { d: W.day, f: 'gob', t: h, x, k, det: d };
    W.tx.push(t);
    W.ev.push({ ...t, n: d });
  }
}

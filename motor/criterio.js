/* Economía Espejo · El criterio de cada uno: con qué regla propia decide cuánto gasta una persona y cuándo una empresa toma o despide.
   Lo deja quien decide y el motor lo cumple hasta que lo cambie. Quien no dejó ninguno sigue con la regla de siempre. */
'use strict';

const RIGE = { gasta: 80, usa: 7, toma: { uso: 102, meses: 2, caja: 0.4 }, echa: { uso: 58, meses: 3 }, repone: 70, aguanta: 3 }; // la regla de siempre, para leerla con las mismas palabras
// Lo que una casa sabe de sí misma y puede poner como condición: [cómo se le explica, cuenta, mínimo, máximo]
const MIRA = {
  guardado: ['cuántos meses de sus gastos tiene guardados', (W, a) => saldo(W, a.id) / Math.max(1, a.fijo || 400), 0, 60],
  entra: ['cuánto por ciento más o menos entra que de costumbre', (W, a) => (a.y / Math.max(1, a.y12 || a.y) - 1) * 100, -90, 200],
  precios: ['cuánto por ciento por mes siente que suben los precios', (W, a) => a.piE * 100, -5, 50],
  banco: [
    'cuántos puntos por mes paga el banco por encima de lo que siente que suben los precios',
    (W, a) => (tasaDeposito(W, a.bank) - a.piE) * 100,
    -20,
    20
  ],
  deuda: ['cuántos meses de sus gastos debe', (W, a) => mide(W, a.id, 'deuda') / Math.max(1, a.fijo || 400), 0, 120],
  buscan: ['cuántas personas de la casa buscan trabajo', (W, a) => mide(W, a.id, 'desocupados'), 0, 6]
};
const tieneCri = p => p.age >= 13,
  deLaCasa = (W, h) => deCasa(W, h).filter(p => tieneCri(p)); // desde los 13 opina sobre cuánto se gasta
const numeroEntre = (x, a, b) => (Number.isFinite(aNumero(x)) ? clamp(aNumero(x), a, b) : undefined);
function limpiaGasto(W, h, d) {
  // deja pasar solo lo que el motor sabe cumplir
  if (!d || typeof d !== 'object') return null;
  const g = numeroEntre(d.de100, 30, 130);
  if (g === undefined) return null;
  const u = numeroEntre(d.ahorros, 0, 30),
    c = { g, u: u === undefined ? RIGE.usa : u, si: [] };
  for (const s of enLista(d.si).slice(0, 3)) {
    const m = s && Object.hasOwn(MIRA, s.m) && MIRA[s.m],
      x = m && numeroEntre(s.x, m[2], m[3]),
      y = m && numeroEntre(s.de100, 30, 130),
      v = m && numeroEntre(s.ahorros, 0, 30);
    if (!m || x === undefined || y === undefined) continue;
    c.si.push({ m: s.m, o: s.o === '<' ? '<' : '>', x, g: y, u: v === undefined ? c.u : v });
  }
  const f = numeroEntre(d.fiestas, 0, 250);
  if (f !== undefined) c.f = f;
  c.b = [reglaPara(W, 'mpc', h), reglaPara(W, 'expe', h)];
  c.d = W.day;
  return c;
}
const rigeHoy = (W, a, c) =>
  c.si.find(s => {
    const v = MIRA[s.m][1](W, a);
    return s.o === '<' ? v < s.x : v > s.x;
  }) || c; // vale la primera condición que se cumple
const deSiempre = (W, a) =>
  clamp(
    reglaPara(W, 'mpc', a.id) / 100 +
      (0.15 * reglaPara(W, 'expe', a.id)) / 100 -
      clamp(W.r.s_aho * (tasaDeposito(W, a.bank) - a.piE), -0.06, 0.18) +
      Ficha.gasto(W, a.id),
    0.4,
    1.15
  );
function gastaP(W, a, p) {
  // qué parte de lo que entra y de lo guardado gastaría esa persona. Si quien juega mueve la regla después, el criterio se corre lo mismo
  const c = p.cri;
  if (!c) return [deSiempre(W, a), RIGE.usa / 100];
  const s = rigeHoy(W, a, c);
  return [
    clamp((s.g + reglaPara(W, 'mpc', a.id) - c.b[0]) / 100 + (0.15 * (reglaPara(W, 'expe', a.id) - c.b[1])) / 100, 0.3, 1.3),
    s.u / 100
  ];
}
function gastoDe(W, a) {
  // lo que hace la casa sale de lo que quiere cada uno de los que viven ahí
  const m = conMeta(W, a);
  if (m) return [clamp((a.y - m.x) / Math.max(1, a.y), 0.1, 1.1), 0]; // si le pidieron ahorrar tanto por mes, gasta el resto
  const l = W.cri ? deLaCasa(W, a.id) : [],
    t = sum(l.map(peso));
  if (!l.some(p => p.cri)) return [deSiempre(W, a), RIGE.usa / 100];
  let g = 0,
    u = 0;
  for (const p of l) {
    const z = gastaP(W, a, p),
      k = peso(p) / t;
    g += z[0] * k;
    u += z[1] * k;
  }
  return [g, u];
}
const gastaTot = (a, z) => ((z[0] * a.y + z[1] * (a.dep + (a.cash || 0))) / Math.max(1, a.y)) * 100; // todo lo que gasta, también lo que saca de lo guardado, por cada $100 que entran: la misma cuenta que budget
// ───────── cuándo toma gente un lugar ─────────
const tomaGente = f => FIRMS.includes(rubro(f)) && !STEADY.includes(f);
function limpiaPlanta(W, f, d) {
  if (!d || typeof d !== 'object' || !tomaGente(f)) return null;
  const j = jefe(W, f);
  if (!j) return null;
  const v = W.a[f].cri || RIGE,
    no = x => x === 'nunca' || x === null || x === 0;
  const T = d.toma,
    E = d.despide,
    t = no(T) ? 0 : T ? { uso: numeroEntre(T.uso, 20, 200), meses: numeroEntre(T.meses, 1, 24), caja: numeroEntre(T.caja, 0, 24) } : v.toma,
    e = no(E) ? 0 : E ? { uso: numeroEntre(E.uso, 0, 100), meses: numeroEntre(E.meses, 1, 24) } : v.echa,
    D = { toma: RIGE.toma, echa: RIGE.echa };
  if (T === undefined && E === undefined && d.repone === undefined && d.aguanta === undefined) return null;
  for (const [o, k] of [
    [t, 'toma'],
    [e, 'echa']
  ])
    if (o)
      for (const q in D[k]) {
        if (o[q] === undefined) o[q] = D[k][q];
        if (q === 'meses') o[q] = Math.round(o[q]);
      }
  if (t && e && e.uso >= t.uso) e.uso = Math.max(0, t.uso - 5);
  const r = numeroEntre(d.repone, 0, 200),
    q = numeroEntre(d.aguanta, 1, 12); // no puede tomar y despedir con el mismo trabajo
  return {
    toma: t && { ...t },
    echa: e && { ...e },
    repone: r === undefined ? v.repone : r,
    aguanta: q === undefined ? v.aguanta : Math.round(q),
    b: [W.r.s_aum, W.r.s_des],
    j: j.id,
    d: W.day,
    hi: 0,
    lo: 0
  };
}
const repone = (W, e) => {
  const a = W.a[e];
  return (a.util || 0) * 100 > (a.cri ? a.cri.repone : RIGE.repone);
};
function planta(W, f) {
  // una vez por mes hace lo que dice su criterio; si cambió quien dirige, el de antes ya no vale
  const a = W.a[f],
    c = a.cri;
  if (!c) return false;
  const j = jefe(W, f);
  if (!j || j.id !== c.j) {
    delete a.cri;
    return false;
  }
  a.strain = 0;
  const u = (a.util || 0) * 100;
  c.hi = c.toma && u > c.toma.uso + W.r.s_aum - c.b[0] ? c.hi + 1 : 0;
  c.lo = c.echa && u < c.echa.uso + W.r.s_des - c.b[1] ? c.lo + 1 : 0;
  if (a.bad >= c.aguanta) {
    a.op = 0;
    despide(W, f);
    a.bad = 0;
    c.hi = c.lo = 0;
  } else if (c.toma && c.hi >= c.toma.meses && !a.op && a.dep > a.costM * c.toma.caja) {
    abreBusqueda(W, f, 1, ': no da abasto');
    c.hi = 0;
  } else if (c.echa && c.lo >= c.echa.meses) {
    a.op = 0;
    despide(W, f);
    c.lo = 0;
  }
  return true;
}
function olvida(W, id) {
  // vuelve a la regla de siempre
  const a = W.a[id];
  if (!a) return false;
  if (a.k !== 'hogar') {
    const t = !!a.cri;
    delete a.cri;
    return t;
  }
  let n = 0;
  for (const p of W.p)
    if (p.h === id && p.cri) {
      delete p.cri;
      n++;
    }
  return n > 0;
}
// ───────── si le pasó algo desde la última vez que lo pensó ─────────
const fotoP = (W, p) => {
    const a = W.a[p.h];
    return { d: W.day, y: a.y, k: canastaRecordada(a), j: p.job || '', n: a.np };
  },
  fotoF = (W, f) => {
    const a = W.a[f],
      j = jefe(W, f);
    return { d: W.day, y: a.rev || 0, c: a.dep || 0, j: j ? j.id : -1, p: W.cpi };
  };
const mira = (W, x) => {
  if (typeof x === 'string') W.a[x].mir = fotoF(W, x);
  else x.mir = fotoP(W, x);
};
function novedad(W, x) {
  // qué cambió; vacío si nada, null si nunca lo pensó
  const n = [],
    s = typeof x === 'string' ? W.a[x].mir : x.mir;
  if (!s) return null;
  if (typeof x === 'string') {
    const h = fotoF(W, x),
      r = s.y ? h.y / s.y / (h.p / s.p) - 1 : 0;
    if (h.j !== s.j) n.push('cambió quien dirige');
    if (Math.abs(r) > 0.15) n.push(`vende ${Math.round(Math.abs(r) * 100)}% ${r > 0 ? 'más' : 'menos'}, descontando los precios`);
    if (h.c < s.c * 0.6) n.push('le queda mucha menos plata en caja');
  } else {
    const h = fotoP(W, x),
      c = h.k / s.k - 1,
      r = h.y / s.y / (h.k / s.k) - 1;
    if (h.j !== s.j) n.push(!h.j ? 'dejó de tener trabajo' : s.j ? 'cambió de trabajo' : 'consiguió trabajo');
    if (h.n !== s.n) n.push(h.n > s.n ? 'hay más gente en la casa' : 'hay menos gente en la casa');
    if (Math.abs(c) > 0.1) n.push(`su compra de siempre ${c > 0 ? 'subió' : 'bajó'} ${Math.round(Math.abs(c) * 100)}%`);
    if (Math.abs(r) > 0.1) n.push(`lo que entra en su casa le alcanza para ${Math.round(Math.abs(r) * 100)}% ${r > 0 ? 'más' : 'menos'}`);
  }
  const v = (typeof x === 'string' ? W.a[x] : x).vol;
  if (v && W.day >= v.d) n.push(`había dicho que para esta fecha volvía a mirarlo: «${v.x}»`);
  if (W.day - s.d >= 365) n.push('pasó un año');
  return n;
}
// ───────── en un experimento: a quién le pasó algo que lo haga pensar ─────────
// V es la copia sin el cambio: lo que también pasa ahí, como el aguinaldo o las vacaciones, no es novedad
const brecha = (W, V, h) => {
  const a = W.a[h],
    b = V.a[h];
  return b && a.k === 'hogar' ? (a.y - (b.y * W.cpi) / V.cpi) / Math.max(1, b.y) : 0;
}; // cuánto más o menos le rinde lo que entra
const brechaF = (W, V, f) => {
  const a = W.a[f],
    b = V.a[f];
  return b && b.rev > 0 ? (a.rev || 0) / W.cpi / (b.rev / V.cpi) - 1 : 0;
};
const vistazo = (W, V, x) =>
  x === 'bc'
    ? {
        d: W.day,
        g: (W.a.bc.usd - V.a.bc.usd) / W.usd0,
        u: W.a.bc.usd / W.usd0,
        j: (j => (j ? j.id : -1))(jefe(W, x)),
        v: -1,
        t: W.tc / V.tc,
        tc: W.tc
      }
    : typeof x === 'string'
      ? { d: W.day, g: brechaF(W, V, x), j: (j => (j ? j.id : -1))(jefe(W, x)), v: tocaIVA(W, x) ? W.r.iva : -1, t: W.tc / V.tc, tc: W.tc }
      : { d: W.day, g: brecha(W, V, x.h), j: x.job || '', n: W.a[x.h].np, h: x.h, t: W.tc / V.tc, tc: W.tc };
const quejas = (W, f, d) => (W.a[f].qj || []).filter(q => q.d >= d); // lo que le reclamaron desde ese día
const comoEstan = (W, V, f, a) => {
  const c = W =>
    f === PAPEL.super
      ? sum(GOODS.map((g, i) => W.ps[i] * (a ? consumoMensual(a, i) : 1)))
      : f === PAPEL.combustible
        ? W.pf
        : W.px[f] === undefined
          ? W.px[rubro(f)]
          : W.px[f];
  return c(W) / c(V) - 1;
}; // cuánto más caro o más barato vende un lugar, comparado con cómo vendería sin el cambio
const enPesos = tc => Math.round((tc / TC0) * DOLAR);
const PIENSA = { casa: 0.05, lugar: 0.12, calma: 90, dolar: 0.1, reservas: 0.15, poco: 0.25 }; // desde qué diferencia se da cuenta, y cuántos días pasan hasta que vuelve a hacer cuentas
function lePaso(W, V, x, s) {
  // qué le pasó desde la última vez que lo pensó: [motivo, contado]
  const f = typeof x === 'string',
    h = vistazo(W, V, x),
    r = [],
    v = (f ? W.a[x] : x).vol;
  if (v && W.day >= v.d)
    r.push(['cita', `${f ? '' : x.n + ' '}había dicho ${v.si ? '' : 'que para esta fecha volvía a mirarlo: '}«${v.x}»`]);
  if (!s) return r;
  if (f) {
    if (h.v !== s.v && h.v >= 0) r.push(['iva', 'cambió el IVA de lo que vende']);
    if (h.j !== s.j) r.push(['jefe', 'cambió quien está a cargo']);
    if (quejas(W, x, s.d).length > 2) r.push(['queja', 'clientes le reclamaron']);
  } else {
    if (h.j !== s.j)
      r.push(['trabajo', !h.j ? `${x.n} dejó de tener trabajo` : s.j ? `${x.n} cambió de trabajo` : `${x.n} consiguió trabajo`]);
    if (h.h !== s.h) r.push(['casa', `${x.n} se mudó`]);
    else if (h.n !== s.n) r.push(['casa', h.n > s.n ? 'hay más gente en la casa' : 'hay menos gente en la casa']);
  }
  if (!f && s.d0 && W.day - s.d >= 28 && W.r.iva !== V.r.iva) r.push(['precios', 'ya hizo un mes de compras desde que cambió el IVA']);
  if (s.t && Math.abs(h.t / s.t - 1) > PIENSA.dolar) r.push(['dolar', `el dólar pasó de $ ${enPesos(s.tc)} a $ ${enPesos(h.tc)}`]); // lo sabe todo el mundo
  if (x === 'bc') {
    if (Math.abs(h.g - s.g) > PIENSA.reservas)
      r.push(['reservas', 'cambió cuántos dólares hay en reservas, comparado con los que habría sin el cambio']);
    else if (h.u < PIENSA.poco && W.day - s.d >= 28)
      r.push(['reservas', 'quedan pocos dólares: ya no alcanza para todo lo que se quiere importar']);
    return r;
  }
  const c = h.g - s.g;
  if (W.day - s.d >= PIENSA.calma || s.d0)
    if (Math.abs(c) > (f ? PIENSA.lugar : PIENSA.casa))
      r.push([
        'plata',
        f
          ? 'cambió lo que vende, comparado con lo que vendería sin el cambio'
          : 'cambió lo que le rinde la plata, comparado con cómo sería sin el cambio'
      ]);
  return r;
}

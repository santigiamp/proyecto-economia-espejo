/* Economía Espejo · Corridas y otros comportamientos que se contagian. Retención de depósitos. */
'use strict';

// ───────── comportamientos masivos: cada hogar mira a los que conoce y decide ─────────
const CROWD = {
  banco: ['Corrida bancaria', 'sacar la plata del banco'],
  dolar: ['Corrida al dólar', 'comprar dólares'],
  super: ['Compras de pánico', 'vaciar el súper'],
  gasto: ['Nadie gasta', 'guardar la plata y no comprar']
};
function stir(W, k, b, n = 10) {
  // empieza un rumor: lo cree al principio n% de los hogares
  if (!CROWD[k] || W.runs[k]) return false;
  const l = hogaresHabitados(W).filter(h => k !== 'banco' || (W.a[h].bank === b && W.a[h].dep > 50));
  if (!l.length || (k === 'banco' && W.a[b].shut)) return false;
  const r = (W.runs[k] = {
    k,
    b: b || '',
    d: W.day,
    s: W.day,
    l: {},
    out: 0,
    q: 0,
    tot: hogaresHabitados(W).length,
    D0: Object.fromEntries(BANKS.map(b => [b, Math.max(1, W.a[b].deps)])),
    dia: [],
    caja: Object.fromEntries(
      BANKS.map(b => [b, Math.max(0, W.a[b].deps * (W.r.s_caj / 100 + (1 - W.r.s_caj / 100) * parteInmovilizada(W, b)))])
    )
  });
  news(
    W,
    b || 'gob',
    k === 'banco' ? `Corre un rumor: que el ${W.a[b].n} no tiene plata.` : `Corre un rumor y algunos salen a ${CROWD[k][1]}.`,
    'mal'
  );
  l.sort((x, y) => fija(W, k + x) - fija(W, k + y))
    .slice(0, Math.max(1, Math.round((l.length * n) / 100)))
    .forEach(h => join(W, r, h));
  return true;
}
function join(W, r, h) {
  if (h === FIJA) return; // se suma a la corrida
  const a = W.a[h];
  r.l[h] = W.day;
  r.s = W.day;
  if (r.k === 'banco') {
    a.ran = W.day;
    draw(W, r, h);
  } else if (r.k === 'super') a.aco = Math.max(a.aco || 0, 45);
  else if (r.k === 'gasto') a.fre = 75;
  else {
    const x = Math.min(quota(W, h, a.dep), Math.max(0, a.dep - (a.fijo || 0) * 0.3)) * 0.8;
    if (x > 5) {
      trade(W, h, x);
      if (a.cq !== undefined) a.cq = Math.max(0, a.cq - x / W.tc);
      r.out += x;
    }
  }
}
function draw(W, r, h) {
  // en la ventanilla: el banco entrega hasta donde tiene
  const a = W.a[h],
    b = a.bank,
    B = W.a[b],
    want = Math.max(0, a.dep) * (0.6 + 0.35 * fija(W, 'saca' + h)),
    x = r.help ? want : Math.min(want, Math.max(0, r.caja[b]), Math.max(0, B.res));
  if (x > 0.5) {
    r.caja[b] -= x;
    a.dep -= x;
    a.cash = (a.cash || 0) + x;
    B.deps -= x;
    B.res -= x;
    r.out += x;
    r.q += x;
    if (W.log) {
      const t = { d: W.day, f: b, t: h, x, k: 'Retiro de efectivo' };
      W.tx.push(t);
      W.ev.push(t);
    }
  }
  if (x < want - 1) {
    (r.wait = r.wait || {})[h] = want - x;
    if (!B.seco) {
      B.seco = W.day;
      news(W, b, `El ${B.n} se quedó sin billetes: hay gente que no puede sacar su plata.`, 'mal');
    }
  }
}
function crowds(W) {
  for (const f in W.yl) W.yl[f] += (1 - W.yl[f]) * 0.012;
  for (const k in W.runs) {
    const r = W.runs[k],
      HL = hogaresHabitados(W),
      all = Object.keys(r.l).filter(h => HL.includes(h)).length / HL.length,
      job = {};
    for (const h in r.l) for (const p of W.p) if (p.h === h && p.job) (job[puesto(W, p)] = job[puesto(W, p)] || new Set()).add(h);
    r.tot = HL.length;
    r.q *= 0.75;
    let n = 0;
    for (const h of HL) {
      if (r.l[h] || h === FIJA) continue;
      const a = W.a[h],
        t = quienesAyudan(W, h).map(z => z.h),
        co = new Set();
      for (const p of W.p) if (p.h === h && p.job) for (const g of job[puesto(W, p)] || []) if (g !== h) co.add(g);
      const sh = (t.filter(g => r.l[g]).length + 0.6 * co.size) / Math.max(2, t.length + 0.6 * co.size),
        B = W.a[a.bank],
        see =
          k === 'banco'
            ? clamp(r.q / (0.25 * r.D0[a.bank]), 0, 1) * (a.bank === r.b ? 1 : 0.4) + (B.seco ? 0.5 : 0)
            : k === 'dolar'
              ? clamp((W.tc / W.tcM - 1) * 3, 0, 1)
              : k === 'super'
                ? clamp(W.missP.filter((x, i) => W.miss[i] > x + 0.5).length / 10, 0, 1)
                : all;
      const pr =
          (((0.62 * sh + 0.4 * see + 0.2 * all + 0.2 * W.fear) * W.r.s_cgo) / 100) * Math.exp((r.d - W.day) / 60) * (r.help ? 0.55 : 1),
        th =
          0.16 +
          0.78 * fija(W, 'umb' + h) +
          (k === 'banco' ? (a.dep <= W.r.gar * W.gIdx ? 0.14 : 0) + (a.dep < 60 ? 2 : 0) : a.dep < 60 ? 2 : 0);
      if (pr > th && dice(W, 'corre' + k + h) < 0.45) {
        join(W, r, h);
        n++;
      }
    }
    if (k === 'banco') {
      for (const b of BANKS) r.caja[b] += 0.008 * r.D0[b];
      for (const h in r.wait || {})
        if (HL.includes(h) && W.a[h].dep > 1 && (r.help || r.caja[W.a[h].bank] > 1)) {
          delete r.wait[h];
          draw(W, r, h);
        }
      W.fear = Math.max(W.fear, 0.55 * all);
    }
    r.dia.push(+(all * 100).toFixed(0));
    const dry = BANKS.some(b => W.a[b].seco);
    if (W.day - r.s > 14 && !(k === 'banco' && dry && !r.help)) {
      news(W, r.b || 'gob', `Se calmó: ${Object.keys(r.l).length} de ${r.tot} hogares salieron a ${CROWD[k][1]}.`, 'bien');
      W.past.unshift({ k, b: r.b, d: r.d, e: W.day, n: Object.keys(r.l).length, tot: r.tot, out: r.out });
      W.past.length = Math.min(W.past.length, 12);
      if (k === 'banco') for (const b of BANKS) W.a[b].seco = 0;
      delete W.runs[k];
    }
  }
}
function rescue(W, b, how) {
  // qué hacer con un banco que se quedó sin billetes
  const r = W.runs.banco;
  if (how === 'presta') {
    if (!r) return false;
    r.help = 1;
    for (const x of BANKS) W.a[x].seco = 0;
    news(W, 'bc', `El Banco Central le presta al ${W.a[b].n} todo lo que haga falta para que nadie se quede sin su plata.`, 'bien');
  } else if (how === 'retiene') {
    W.r.cor = Math.max(W.r.cor, 70);
    for (const x of BANKS) W.a[x].seco = 0;
    if (r) endRun(W, r);
  } else if (how === 'cierra') {
    if (!closeBank(W, b)) return false;
    W.a[b].seco = 0;
    if (r) {
      r.wait = {};
      r.b = BANKS.find(x => x !== b);
      r.s = W.day;
      r.D0[r.b] = Math.max(1, W.a[r.b].deps);
    }
  } else return false;
  return true;
}
const endRun = (W, r) => {
  W.past.unshift({ k: r.k, b: r.b, d: r.d, e: W.day, n: Object.keys(r.l).length, tot: r.tot, out: r.out });
  delete W.runs[r.k];
};
const setCover = (W, h, k) => {
    W.a[h].cb = k;
  },
  setHomeCover = (W, h, k) => {
    W.a[h].ch = k;
  };
function corral(W) {
  // retención de depósitos
  const c = W.r.cor,
    p = W.corP;
  if (c === p) return;
  W.corP = c;
  for (const h of [...HOGARES_INICIALES, ...firmas(W)]) {
    const a = W.a[h],
      k = a.k === 'hogar' ? 1 : 0.33;
    if (c > p) {
      const x = (Math.max(0, a.dep) * k * (c - p)) / (100 - p);
      a.dep -= x;
      a.froz = (a.froz || 0) + x;
      a.cz = (a.cz || 0) + x;
    } else if (a.cz) {
      a.cz *= c / p;
      a.fq = (a.froz - a.cz) / 6;
    }
  }
  if (c > p) {
    W.fear = Math.max(W.fear, c / 100);
    news(W, 'bc', `Los bancos retienen el ${c}% de los ahorros. La gente empieza a desconfiar.`, 'mal');
  } else
    news(
      W,
      'bc',
      c ? `Baja al ${c}% la parte retenida de los depósitos.` : 'Se levanta la retención: los ahorros se devuelven en seis meses.',
      'bien'
    );
}

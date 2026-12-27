/* Economía Espejo · Cierre de mes: índices, balanza, sectores y reglas automáticas. */
'use strict';

// ───────── cierre de mes ─────────
const wealth = (W, h) =>
  patrimonioFinanciero(W, h) +
  sum(
    Object.keys(W.own).map(f =>
      W.pro.wk[f] ? 0 : (W.own[f][h] || 0) * (listed(W, f) ? W.bol.p[f] : Math.max(0, patrimonioFinanciero(W, f)))
    )
  ) +
  W.land.o.filter(o => o === h).length * W.land.p +
  sum(hogares(W).map(k => (W.a[k].prop === h && W.a[k].lot !== 1 && W.a[k].lot !== 3 ? valorDeCasa(W, k) : 0))); // plata menos deudas, más su parte de las empresas, la tierra y las casas
function rich(W, l) {
  const s = l.map(h => Math.max(0, wealth(W, h))).sort((a, b) => b - a),
    t = sum(s);
  return t ? (sum(s.slice(0, Math.max(1, Math.round(l.length / 5)))) / t) * 100 : 0;
}
// Comercio con el exterior. Bienes y servicios que se venden y se compran afuera; el tercer dato dice si es un servicio
const EXPORTACIONES = [
  ['Exportación de petróleo', 'Petróleo y gas'],
  ['Exportación de aceite', 'Aceite'],
  ['Exportación de granos', 'Granos sin procesar'],
  ['Exportación agrícola', 'Verdura, fruta, lácteos y pan que sobran'],
  ['Exportación industrial', 'Máquinas'],
  ['Exportación de piedra y arena', 'Piedra y arena'],
  ['Venta de hacienda afuera', 'Animales en pie'],
  ['Exportación de software', 'Software', 1],
  ['Reaseguro cobrado', 'Reaseguro: lo que devuelve por siniestros', 1],
  ['Turistas', 'Turismo que llega', 1],
  ['Venta de energía afuera', 'Electricidad que sobra']
];
const IMPORTACIONES = [
  ['Importación', 'Productos del súper'],
  ['Insumos importados', 'Insumos para producir y mercadería de los comercios'],
  ['Insumos de escuelas y oficinas', 'Útiles y muebles para escuela y oficinas'],
  ['Compra de hacienda afuera', 'Animales en pie'],
  ['Importación de equipos', 'Electro, celulares y autos'],
  ['Importación de máquinas', 'Máquinas para empresas'],
  ['Equipos de laboratorio', 'Equipos de laboratorio'],
  ['Importación de gas licuado', 'Gas licuado'],
  ['Energía comprada afuera', 'Electricidad'],
  ['Elementos de seguridad', 'Elementos de seguridad'],
  ['Compras fuera del pueblo', 'Compras de los hogares fuera del pueblo'],
  ['Gastos de viaje', 'Gastos de viaje', 1],
  ['Pasajes', 'Pasajes de avión', 1],
  ['Servicios digitales', 'Series, música y aplicaciones', 1],
  ['Reaseguro pagado', 'Reaseguro: la aseguradora se cubre afuera', 1],
  ['Software y fletes', 'Software y fletes de las empresas', 1],
  ['Apuestas y vicios', 'Apuestas y vicios', 1]
];
function balance(W) {
  const E = W.flu.ext,
    r = x => +x.toFixed(1),
    sp = {};
  for (const h of hogares(W)) for (const k in W.flu[h].out) sp[k] = (sp[k] || 0) + W.flu[h].out[k];
  const imp = f => {
    const F = W.flu[f];
    let i = 0,
      o = 0;
    for (const k in F.in) if (!EXO.has(k) && k !== 'Préstamo nuevo') i += F.in[k];
    for (const k of [
      'Insumos importados',
      'Importación de gas licuado',
      'Energía comprada afuera',
      'Importación de equipos',
      'Software y fletes',
      'Elementos de seguridad'
    ])
      o += F.out[k] || 0;
    return i > 1 ? Math.min(1, o / i) : 0;
  };
  return {
    x: EXPORTACIONES.map(k => r(E.out[k[0]] || 0)),
    m: IMPORTACIONES.map(k => r(E.in[k[0]] || 0)),
    v: W.brv.map(r),
    l: W.loc.map(r),
    k: W.mk.map(r),
    a: W.matl.map(r),
    b: W.matx.map(r),
    s: LIVE.map(([n, ks, f]) => {
      const t = sum(ks.map(k => sp[k] || 0));
      return [r(t), r(f === 'ext' ? sum(ks.map(k => E.in[k] || 0)) : t * imp(f))];
    })
  };
}
function circle(W, l) {
  // un grupo de hogares: cuántos son, ingreso por adulto, diferencia entre el quinto que más gana y el que menos gana, ahorro y compra completada
  if (!l.length) return [0, 0, 0, 0, 0];
  const v = l.map(h => W.a[h].y / Math.max(0.3, W.a[h].ae)).sort((a, b) => a - b),
    k = Math.max(1, Math.round(l.length / 5));
  return [
    l.length,
    Math.round(sum(v) / l.length),
    +(sum(v.slice(-k)) / Math.max(1, sum(v.slice(0, k)))).toFixed(2),
    Math.round(sum(l.map(h => W.a[h].dep)) / l.length),
    +((sum(l.map(h => W.a[h].cov)) / l.length) * 100).toFixed(1)
  ];
}
function matrix(W) {
  // valor agregado: lo que cada sector vende menos lo que les compra a otros; en el Estado, los sueldos
  const o = {};
  for (const k in SECT) {
    let v = 0;
    for (const f of SECT[k]) {
      const F = W.flu[f];
      if (k === 'Estado' || f === 'igl') v += (F.out.Sueldo || 0) + (F.out.Aguinaldo || 0);
      else {
        for (const q in F.in) if (!/Dividendos|depósitos|Rescate|Ahorro|Aporte|Inversión|tierra$/.test(q)) v += F.in[q];
        for (const q in F.out)
          if (
            /compra|Compra|Import|Insumos|Nafta|Electricidad|^Gas$|^Agua y|Internet|Manten|Honorarios contables|Limpieza|Reparación|Obras|Elementos|Arriendo|Intereses de dep|redesc/.test(
              q
            )
          )
            v -= F.out[q];
      }
    }
    o[k] = v;
  }
  return o;
}
const pull = (W, e, p) => {
  const z = W.tra && p && p.job !== 'igl' && W.tra[craftOf(p.job, p)],
    q = z ? ((z.p * W.r.s_sal) / 100) * (z.p < 0 ? 1 : 0.3) : 0;
  const s = W.r.s_sal / 100,
    c = clamp(0.22 - (e.cv === undefined ? 0.22 : e.cv), -0.15, 0.22) * s * 0.6;
  return q + c + (e.op && e.of ? clamp(e.of / subaDeSueldos(W, e.id) - 1, 0, 0.3) * 0.15 * Math.min(1, s * 25) : 0);
}; // un sueldo casi nunca baja en pesos, pero sube si falta gente
// la libreta de cada uno: un renglón por mes, con lo que importa según qué es
const BOOK = {
  hogar: ['dep', 'in', 'out', 'cov', 'deu', 'pat'],
  empresa: ['dep', 'rev', 'cos', 'emp', 'uso', 'res'],
  banco: ['deps', 'loans', 'enc', 'tom', 'emp', 'res'],
  gob: ['cta', 'in', 'out', 'deu', 'emp', 'res'],
  bc: ['usd', 'tc', 'pre', 'emp'],
  ext: ['exp', 'imp', 'neto'],
  iglesia: ['dep', 'in', 'out', 'fam', 'fon']
};
const redondeaCentavos = x => Math.round(x * 100) / 100,
  totF = o =>
    sum(
      Object.entries(o)
        .filter(x => !EXO.has(x[0]) && !/Préstamo|Devolución entre|Dólares|dólares|FMI/.test(x[0]))
        .map(x => x[1])
    );
function libreta(W, id) {
  // cómo viene en lo que va del mes
  const a = W.a[id],
    F = W.flu[id];
  if (!F || (a.k === 'hogar' && !a.np)) return null;
  const i = totF(F.in),
    o = totF(F.out),
    n = empleadosDe(W, id).length;
  return a.k === 'hogar'
    ? [a.dep + (a.cash || 0) + a.usd * W.tc, i, o, a.cov * 100, a.loan + a.hipo + a.card, wealth(W, id)]
    : a.k === 'empresa'
      ? [a.dep, i, o, n, Math.min(3, a.util || 0) * 100, i - o]
      : a.k === 'banco'
        ? [a.deps, a.loans, a.res, a.red, n, i - o]
        : a.k === 'gob'
          ? [a.cta, i, o, W.a[BANKS[0]].bonos + W.a[BANKS[1]].bonos + a.adel, n, i - o]
          : a.k === 'bc'
            ? [a.usd, W.tc, W.a[BANKS[0]].red + W.a[BANKS[1]].red, n]
            : a.k === 'ext'
              ? [W.exp, W.imp, W.exp - W.imp]
              : [a.dep, i, o, a.fam || 0, W.fon ? W.fon.x : 0];
}
function diary(W) {
  for (const id in W.a) {
    const a = W.a[id],
      v = libreta(W, id);
    if (!v) {
      if (a.k === 'hogar') delete W.eh[id];
      continue;
    }
    if (a.k === 'empresa') v[1] = a.rev || 0;
    (W.eh[id] = W.eh[id] || []).push(v.map(redondeaCentavos));
    if (W.eh[id].length > 60) W.eh[id].shift();
  }
  const g = {};
  for (const p of W.p) {
    const l = W.ph[p.id] || [];
    l.push([redondeaCentavos(p.w), redondeaCentavos(p.edu), p.sick ? 1 : 0]);
    if (l.length > 60) l.shift();
    g[p.id] = l;
  }
  W.ph = g;
}
function cierraMes(W) {
  tenure(W);
  mesLocales(W);
  W.pro.exr *= 0.985;
  breed(W);
  birthdays(W);
  health(W);
  mishaps(W);
  learn(W);
  moves(W);
  Ficha.animos(W);
  const HL = hogaresHabitados(W);
  const R = W.r,
    act = W.p.filter(p => p.t === 'activo'),
    un = act.filter(p => !p.job).length / Math.max(1, act.length);
  // precios
  const food = basic(W) / sum(GOODS.map(g => g.q * g.p)),
    cpi = 100 * (FIJO.cAli * food + (FIJO.cNaf * W.pf) / PF0 + FIJO.cSer * servU(W) + (FIJO.cAlq * W.alqIdx * R.alq) / 140),
    pi = cpi / W.cpi - 1;
  W.cpiP = W.cpi;
  W.cpi = cpi;
  W.gIdx *= 1 + (pi * R.mov) / 100;
  if (++W.alqN >= R.aju) {
    W.alqN = 0;
    W.alqIdx = Math.max(W.alqIdx, cpi / 100);
  }
  // sueldos
  const w0 = W.wi || 1,
    emp = act.filter(p => p.job && p.w),
    w1 = sum(emp.map(p => p.w));
  for (const p of emp) {
    // cada uno negocia con la inflación que ve en su casa; el empleador cede más si no consigue gente
    const a = W.a[p.h],
      e = W.a[p.job],
      home = deCasa(W, p.h).some(q => q.t === 'activo' && !q.job),
      pi1 = a.mem1 ? canastaRecordada(a) / sum(GOODS.map((g, i) => consumoMensual(a, i) * a.mem1[i])) - 1 : 0; // misma canasta, precios de hoy contra los del mes pasado
    p.w = Math.max(
      p.w *
        (1 +
          ((pi1 * Math.max(0, reglaPara(W, 'par', p.job) + trato(W, p))) / 100) * (pi1 > 0 ? 1 : 0.2) +
          pull(W, e, p) -
          (home ? 0.002 : 0)),
      R.min * W.gIdx
    );
  }
  for (const h of HL) W.a[h].mem1 = W.a[h].mem.slice();
  W.wi = w0 * (w1 ? sum(emp.map(p => p.w)) / w1 : 1);
  // hogares
  const inc = [];
  for (const h of HL) {
    const a = W.a[h],
      x =
        sum(Object.values(W.flu[h].in)) -
        (W.flu[h].out['Impuesto a los ingresos'] || 0) -
        (W.flu[h].in.Herencia || 0) -
        (W.flu[h].in['Premio del loto'] || 0) -
        (W.flu[h].in['Dinero nuevo del Central'] || 0) -
        (W.flu[h].in['Venta de dólares ahorrados'] || 0) -
        (W.flu[h].in['Compra de tierra'] || 0) -
        (W.flu[h].in['Compra de acciones'] || 0) -
        (W.flu[h].in[EXI] || 0) -
        (W.flu[h].in['Compra de casa'] || 0) -
        (W.flu[h].in['Inversión extranjera directa'] || 0) -
        (W.flu[h].in['Indemnización por accidente'] || 0) -
        (W.flu[h].in['Ayuda para mudarse'] || 0);
    const x1 = x - (W.flu[h].out['Aporte al fondo común'] || 0);
    a.y += (x1 - a.y) * 0.4;
    a.fcs = (a.fcs || 0) + ((a.fc || 0) - (a.fcs || 0)) * 0.4;
    a.ing = x1;
    a.wPrev = W.flu[h].in.Sueldo || 0;
    a.y12 = (a.y12 || a.y) * 0.92 + a.y * 0.08;
    a.fijo = canastaRecordada(a) + gastoEnCuidados(W, h) + facturas(W, a) + rentOf(W, a); // lo que le sale su compra de siempre y sus gastos fijos
    for (const k in a.dur)
      if (--a.dur[k] <= 0) {
        delete a.dur[k];
        if (k === 'compu' && !conectan(W, h)) a.net = false;
        if (k === 'auto') a.da = 0;
      }
    inc.push(a.y / Math.max(0.3, a.ae));
  }
  // empresas
  for (const f of firmas(W)) {
    const a = W.a[f],
      F = W.flu[f];
    let i = 0,
      o = 0;
    for (const k in F.in) if (!EXO.has(k)) i += F.in[k];
    for (const k in F.out) if (!EXO.has(k)) o += F.out[k];
    a.prof = i - o;
    a.avp = (a.avp === undefined ? a.prof : a.avp) * 0.85 + a.prof * 0.15;
    a.costM += (o - a.costM) * 0.4;
    a.rev = i;
    if (a.warn) a.warn--;
    if (a.prof < 0 && a.dep < a.costM * 0.5) a.bad++;
    else a.bad = Math.max(0, a.bad - 1);
  }
  const C = W.a[PAPEL.cooperativa],
    S = W.a[PAPEL.super],
    D = W.a[PAPEL.mayorista];
  C.util = C.useA / Math.max(1, C.capA);
  S.util = W.volS / (Math.max(0.6, trabajoEfectivo(W, PAPEL.super)) * FIJO.capSup);
  D.util = W.volD / (Math.max(0.6, trabajoEfectivo(W, PAPEL.mayorista)) * FIJO.capDis);
  D.volR = clamp(W.volD / (13000 * talla(W)), 0.3, 2);
  W.a[PAPEL.combustible].util = (R.ext / 100) * 0.85;
  W.a[PAPEL.inmobiliaria].util = 0.8;
  for (const f of deT(W, DATOS_DE_EMPRESA))
    if (DATOS_DE_EMPRESA[f].prod) W.a[f].util = W.a[f].rev / (Math.max(0.6, trabajoEfectivo(W, f)) * DATOS_DE_EMPRESA[f].prod * W.px[f]);
    else if (f === PAPEL.telefonia || f === PAPEL.colectivo) W.a[f].util = 0.85;
  W.a.luz.util = W.luz.gen ? W.luz.gen / (2500 * talla(W)) : 0.8;
  W.a.agua.util = clamp(0.8 / Math.max(0.3, 1 - corte(W, 'agua')), 0, 1.5);
  W.a.gas.util = 0.8;
  for (const f of deT(W, DATOS_DE_EMPRESA))
    if (DATOS_DE_EMPRESA[f].prod) {
      const a = W.a[f],
        D = W.dmd[f] || [0, 0],
        c = Math.max(0.6, trabajoEfectivo(W, f)) * DATOS_DE_EMPRESA[f].prod * W.px[f];
      a.ud = (a.rev + D[0] - D[1]) / c;
      W.falS[f] = D[0] > 1 ? 1 - D[1] / D[0] : 0;
      const q = Math.min(1, 1.1 / Math.max(0.01, a.ud)),
        k = adj(W, rubro(f)) / 100;
      W.rat[f] = k >= 1 ? 1 : k <= 0 ? q : 1 - (1 - q) * (1 - k);
    }
  W.dmd = {};
  W.infra = clamp(W.infra + (R.obp / 3300 - 1) * FIJO.inf, 0.8, 1.2);
  for (const f of [...firmas(W), ...BANKS]) {
    if (W.a[f].shut) continue;
    board(W, f);
    if (W.a[f].k === 'empresa') meet(W, f);
  }
  if (!empleadosDe(W, 'igl').length) contrata(W, 'igl');
  for (const b of BANKS) {
    // un banco agranda o achica su planta según el tamaño de su negocio
    const a = W.a[b];
    if (a.shut) continue;
    const v = ((a.deps + a.loans) / cpi) * 100;
    if (!a.v0) {
      a.v0 = v;
      a.n00 = a.n0;
    }
    const t = Math.max(1, Math.round(a.n00 * Math.pow(v / a.v0, 0.6)));
    a.strain = Math.sign(t - a.n0) * (Math.sign(a.strain) === Math.sign(t - a.n0) ? Math.abs(a.strain) + 1 : 1);
    if (t !== a.n0 && Math.abs(a.strain) >= 4) {
      a.n0 += Math.sign(t - a.n0);
      a.strain = 0;
    }
  }
  const pub = empleadosDe(W, 'gob').length,
    G0 = W.a.gob;
  G0.op = Math.max(0, Math.min(1, R.car + reglaPara(W, 'pla', 'gob') - pub));
  if (G0.op && !G0.of) G0.of = 1;
  if (!G0.op) {
    G0.opd = 0;
    G0.of = subaDeSueldos(W, 'gob');
  }
  if (pub > R.car + reglaPara(W, 'pla', 'gob')) despide(W, 'gob');
  for (const e of STEADY) {
    const a = W.a[e];
    if (a.shut) continue;
    const t = Math.max(1, a.n0 + reglaPara(W, 'pla', e)),
      n = empleadosDe(W, e).length,
      k = t - n;
    if (k > (a.op || 0)) abreBusqueda(W, e, k - (a.op || 0));
    else a.op = Math.max(0, k);
    if (k < 0 && !W.pro.wk[e]) despide(W, e);
  }
  for (const f of firmas(W)) {
    const a = W.a[f];
    if (STEADY.includes(f)) continue;
    const x = reglaPara(W, 'pla', f) - (a.plx || 0);
    if (x > 0) {
      abreBusqueda(W, f, x);
      a.plx = (a.plx || 0) + x;
    } else if (x < 0) {
      if (a.op > 0) a.op--;
      else despide(W, f);
      a.plx = (a.plx || 0) - 1;
    }
    if (!empleadosDe(W, f).length && !a.op) {
      abreBusqueda(W, f, 1);
      continue;
    }
    if (a.cri) {
      if (planta(W, f)) continue;
    }
    if (a.bad >= 3) {
      a.op = 0;
      despide(W, f);
      a.bad = 0;
      a.strain = 0;
      continue;
    }
    const need = a.util > R.s_aum / 100 ? 1 : a.util < R.s_des / 100 ? -1 : 0;
    a.strain = need ? (Math.sign(a.strain) === need ? a.strain + need : need) : 0;
    if (a.strain >= 2 && !a.op && a.pol !== 'caja' && a.dep > a.costM * 0.4) {
      abreBusqueda(W, f, 1, ': no da abasto');
      a.strain = 0;
    }
    if (a.strain <= -3) {
      a.op = 0;
      despide(W, f);
      a.strain = 0;
    }
  }
  market(W);
  landMarket(W);
  if (esNacional(W)) serve(W);
  tenure(W);
  if (W.hist.length === 11) for (const f in W.bol.on) W.bol.p0[f] = W.bol.p[f];
  if (dice(W, 'ied') < ((FIJO.ied * (1 - risk(W)) * R.ied) / 100) * (0.25 + (0.75 * R.cue) / 100)) {
    const l = FIRMS.filter(f => (W.a[f].avp || 0) > 60 && (W.own[f].ext || 0) < 0.9)
      .sort((a, b) => W.a[b].avp / firmVal(W, b) - W.a[a].avp / firmVal(W, a))
      .slice(0, 4);
    if (l.length) {
      const f = l[Math.floor(dice(W, 'cual') * l.length * 0.999)];
      invest(W, f, dice(W, 'modo') < 0.5 ? 'compra' : 'amplia', (firmVal(W, f) / W.tc) * (0.15 + 0.35 * dice(W, 'monto')));
    }
  }
  if (!W.p.some(p => p.pos === 'Intendente')) {
    const p = empleadosDe(W, 'gob').sort((a, b) => (place(b) === 'gob') - (place(a) === 'gob') || b.edu - a.edu)[0];
    if (p) {
      p.pos = 'Intendente';
      news(W, 'gob', `${p.n} ${p.ap} asume la intendencia.`, 'regla');
    }
  }
  // Estado
  const G = W.flu.gob,
    gin = sum(Object.values(G.in)) - (G.in[FMI] || 0) - (G.in['Venta de tierra fiscal'] || 0) - (G.in['Venta de empresas del Estado'] || 0),
    gout = sum(Object.values(G.out)) - (G.out[FMIC] || 0),
    res = gin - gout,
    A = W.a.gob;
  let sur = A.cta - gout * 0.5;
  if (sur > 0) {
    const x = Math.min(A.adel, sur * 0.5);
    A.adel -= x;
    A.cta -= x;
    if (!esNacional(W)) W.a.ext.cta += x;
    sur -= x;
    for (const b of BANKS) {
      const y = Math.min(W.a[b].bonos, sur * 0.4);
      W.a[b].bonos -= y;
      W.a[b].res += y;
      A.cta -= y;
    }
  }
  // indicadores
  const s = inc.slice().sort((a, b) => a - b),
    gi = sum(s.map((x, i) => (2 * (i + 1) - s.length - 1) * x)) / (s.length * sum(s));
  const sf = (f, l) => sum(l.map(k => W.flu[f].out[k] || 0)),
    ki =
      sum(
        firmas(W).map(f => sf(f, ['Compra de máquinas', 'Obras en la empresa', 'Importación de máquinas', 'Mantenimiento de máquinas']))
      ) +
      sum(hogares(W).map(h => sf(h, ['Construcción de viviendas', 'Asfalto de la calle']))) +
      sf('gob', [
        'Obra pública',
        'Construcción de viviendas',
        'Piedra y arena para las calles',
        'Insumos de escuelas y oficinas',
        'Insumos del hospital',
        'Limpieza',
        'Internet y teléfono',
        'Nafta y gasoil',
        'Electricidad',
        'Agua y cloacas',
        'Gas',
        'Reparación de vehículos'
      ]); // lo que se construye o equipa, y las compras del Estado
  const gdp = W.cons + W.gw + ki + W.exp - W.imp,
    wage = sum(act.map(p => p.w)) / Math.max(1, act.filter(p => p.job && p.w).length);
  const H = {
    m: cal(W.day).n,
    neto: W.exp - W.imp,
    cpi,
    pi: pi * 100,
    gdp,
    gdpR:
      (W.conS || 0) / food +
      (W.cons - (W.conS || 0) + ki) / (sum(Object.values(W.px)) / Object.keys(W.px).length) +
      W.gw / W.wi +
      ((W.exp - W.imp) * TC0) / W.tc, // cada componente con su propio precio
    un: un * 100,
    wr: (wage / cpi) * 100,
    res,
    resP: (res / gdp) * 100,
    gin,
    gout,
    base: W.a[BANKS[0]].res + W.a[BANKS[1]].res + cashed(W),
    m2: W.a[BANKS[0]].deps + W.a[BANKS[1]].deps,
    cred: W.a[BANKS[0]].loans + W.a[BANKS[1]].loans,
    fx: A.fx || 0,
    lp: W.land.p,
    le: W.land.o.filter(o => o === 'ext').length,
    own: (sum(firmas(W).map(f => W.own[f].ext || 0)) / firmas(W).length) * 100,
    deuda: W.a[BANKS[0]].bonos + W.a[BANKS[1]].bonos + A.adel,
    usd: W.a.bc.usd,
    tc: W.tc,
    gini: gi,
    tasa: R.tasa,
    emi: W.emi,
    exp: W.exp,
    imp: W.imp,
    pers: W.p.length,
    falt: W.miss.filter(x => x > 10).length,
    edu: sum(act.map(p => p.edu)) / Math.max(1, act.length),
    compu: (HL.filter(h => W.a[h].dur.compu && W.a[h].net).length / HL.length) * 100,
    top: rich(W, HL),
    mu: W.dead.length,
    vac: sum([...firmas(W), ...BANKS, 'bc', 'gob'].map(e => W.a[e].op || 0)),
    ed: [
      sum(W.p.map(p => p.t === 'menor')),
      sum(W.p.map(p => p.t === 'activo' || p.t === 'inactivo')),
      sum(W.p.map(p => p.t === 'jubilado'))
    ],
    sick: W.p.filter(p => p.sick).length,
    trt: W.p.filter(p => p.tx && p.tx.at).length,
    inv: sum(
      firmas(W).map(
        f =>
          (W.flu[f].out['Compra de máquinas'] || 0) +
          (W.flu[f].out['Obras en la empresa'] || 0) +
          (W.flu[f].out['Importación de máquinas'] || 0)
      )
    ),
    nc: W.newCred,
    efe: cashed(W),
    qb: W.qb,
    qv: W.qv * 100,
    club: W.club.vol,
    froz: sum([...HOGARES_INICIALES, ...firmas(W)].map(h => W.a[h].froz || 0)),
    esp: W.p.filter(p => p.tx && !p.tx.at && p.tx.w).length,
    lent: sum(W.lent.map(l => l.x)),
    gp: W.ps.map(x => +x.toFixed(2)),
    gq: W.sale.map(x => +x.toFixed(1)),
    gi: W.brt.map(x => +x.toFixed(1)),
    tb: balance(W),
    tra: Object.fromEntries(Object.entries(W.tra || {}).map(([k, z]) => [k, [z.n, z.u, z.v, Math.round(z.w)]])),
    co: [true, false].map(k =>
      circle(
        W,
        HL.filter(h => vaAMisa(W, h) === k)
      )
    ),
    fon: W.fon ? Math.round(W.fon.x) : 0,
    hp: W.hp,
    viv: hogares(W).filter(h => !W.a[h].lot).length,
    own1: (hogaresHabitados(W).filter(h => !W.a[h].alq).length / hogaresHabitados(W).length) * 100,
    hs: W.hs,
    herd: W.herd[PAPEL.estancia] + W.herd[PAPEL.cooperativa],
    va: matrix(W),
    card: sum(HL.map(h => W.a[h].card)),
    usdh: dolaresGuardados(W),
    giro:
      Object.entries(W.flu.ext.in).reduce(
        (s, [k, v]) => s + (/Import|Insumos|Elementos|Software|digitales|seguro$|Compras fuera|vicios/.test(k) ? 0 : v),
        0
      ) / W.tc
  };
  Object.assign(H, {
    aut: HL.filter(h => W.a[h].dur.auto).length,
    sin: sum([...HL, ...firmas(W), ...BANKS].map(f => (W.flu[f] ? W.flu[f].in['Siniestro pagado'] || 0 : 0))),
    pri: sum(
      Object.entries(W.flu[PAPEL.seguros].in)
        .filter(x => /^Seguros/.test(x[0]))
        .map(x => x[1])
    ),
    dan: sum(HL.map(h => (W.a[h].da || 0) + (W.a[h].dc || 0))),
    miedo: W.fear * 100,
    ix: ixB(W),
    gra: W.bol.gr.p,
    vb: W.bol.vm,
    ava: Object.keys(W.sci.av).length,
    emb: W.luz.emb * 100,
    lcut: (W.luz.mv || 0) * 100,
    aq: (W.agua.qv === undefined ? 1 : W.agua.qv) * 100,
    acut: (W.agua.mv || 0) * 100,
    gcut: corte(W, 'gas') * 100,
    gst: W.gnl.st / Math.max(1, W.gnl.d),
    sv: Object.fromEntries(
      PRICED.map(f => [
        f,
        [
          +(UTIL.includes(f) ? tarU(W, f) : W.px[f]).toFixed(3),
          Math.round((W.a[f].rev || 0) / Math.max(0.05, UTIL.includes(f) ? tarU(W, f) : W.px[f])),
          +((f === 'luz' ? W.luz.mv || 0 : f === 'agua' ? W.agua.mv || 0 : f === 'gas' ? corte(W, 'gas') : W.falS[f] || 0) * 100).toFixed(1)
        ]
      ])
    ),
    gmi: W.miss.map(x => Math.round(x)),
    gem: [...firmas(W), ...BANKS].filter(f => (W.own[f].gob || 0) > 0.5).length
  });
  W.bol.v = W.bol.vm;
  W.bol.vm = 0;
  H.aho = (sum(HL.map(h => W.a[h].dep + (W.a[h].cash || 0) + (W.a[h].froz || 0) + (W.a[h].usd || 0) * W.tc)) / HL.length / cpi) * 100;
  H.com = (W.conS || 0) / food;
  H.gan = (sum(firmas(W).map(f => W.a[f].prof || 0)) / cpi) * 100; // sin inflación: ahorro medio, compras en el súper y ganancias
  W.hist.push(H);
  if (W.hist.length > 360) W.hist.shift();
  diary(W);
  if (W.log) {
    const L = W.hist[W.hist.length - 2];
    if (pi > 0.1 && (!L || L.pi <= 10)) news(W, PAPEL.super, `Los precios subieron ${(pi * 100).toFixed(0)}% en un mes.`, 'mal');
    if (H.falt >= 4 && (!L || L.falt < 4)) news(W, PAPEL.super, `Góndolas vacías: faltan ${H.falt} productos.`, 'mal');
  }
  cierraLibros(W);
  W.pairs = W.pairN;
  W.pairN = {};
  W.missP = W.miss;
  W.sale = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  W.brt = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  W.brv = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  W.loc = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  W.mk = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  W.matl = MATS.map(() => 0);
  W.matx = MATS.map(() => 0);
  W.hs = 0;
  W.miss = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  W.prev = W.flu;
  W.flu = {};
  for (const id in W.a) W.flu[id] = { in: {}, out: {} };
  for (const h of HL)
    W.a[h].cons = sum(
      Object.entries(W.prev[h].out)
        .filter(x => !/Impuesto|Interes|Herencia|Ayuda|ahorrar|Aporte|tierra|acciones|empresas del/.test(x[0]))
        .map(x => x[1])
    );
  W.cons = W.conS = W.gw = W.exp = W.imp = W.emi = W.newCred = W.made = 0;
  // reglas automáticas: si [indicador] [>|<] [valor] → [palanca] [sube|baja|fija] [monto]
  for (const q of W.auto) {
    const v = H[q.i],
      l = LEVERS.find(l => l.id === q.l);
    if (!l || !(q.c === '>' ? v > q.v : v < q.v)) continue;
    const cur = q.a && W.ov[q.l] && W.ov[q.l][q.a] !== undefined ? W.ov[q.l][q.a] : R[q.l],
      n = clamp(q.o === '=' ? q.x : cur + (q.o === '+' ? q.x : -q.x), l.min, l.max);
    if (n !== cur) {
      setRule(W, q.l, n, q.a);
      q.n = (q.n || 0) + 1;
      news(W, W.a[l.a] ? l.a : 'gob', `Regla automática: ${l.l} pasa a ${+n.toFixed(1)} ${l.u}.`, 'regla');
    }
  }
}

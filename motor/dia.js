/* Economía Espejo · Lo que pasa en un día, en orden. */
'use strict';

const EXO = new Set([
  'Compra de casa',
  'Inversión extranjera directa',
  'Compra de tierra',
  'Venta de tierra fiscal',
  'Aporte de los dueños',
  'Dividendos',
  'Impuesto a las ganancias',
  'Compra de acciones',
  'Emisión de acciones',
  'Venta de empresas del Estado',
  EXI
]);
const deFlota = W => !!W.r.flo && !W.r.cra; // una suba programada también es ponerle precio
function flota(W) {
  // el precio lo hacen los dólares que hay: si vienen faltando sube, si vienen sobrando baja, con la misma fuerza para los dos lados
  const u = Math.max(1, W.a.bc.usd),
    f = (W.fl = W.fl || { u: Math.max(u, W.usd0 * 0.6), t: W.tc, m: u });
  f.m += (u - f.m) / FIJO.dMem;
  const t = f.t * Math.pow(f.u / Math.max(f.m, f.u * 0.02), FIJO.dFlo);
  setTC(W, W.tc * (1 + clamp((t / W.tc - 1) * 0.04, -0.02, 0.02)));
}
function dolar(W, k, x) {
  // cómo se maneja el dólar: k es 'flota', 'fijo' (x: a cuántos pesos; vacío, al de hoy) o 'sube' (x: % por mes)
  const v0 = (W.tc / TC0) * DOLAR;
  if (k === 'flota') {
    if (deFlota(W)) return false;
    setRule(W, 'flo', 1);
    setRule(W, 'cra', 0);
    delete W.fl;
    news(W, 'bc', 'El dólar pasa a flotar: su precio sale de cuántos dólares entran y salen.', 'regla');
    return true;
  }
  if (k === 'sube') {
    const c = clamp(aNumero(x), 0.5, 20);
    setRule(W, 'flo', 0);
    setRule(W, 'cra', c);
    news(W, 'bc', `El dólar va a subir ${c}% por mes.`, 'regla');
    return true;
  }
  const v = Number.isFinite(aNumero(x)) && aNumero(x) > 0 ? clamp(aNumero(x), v0 * 0.3, v0 * 5) : v0;
  setRule(W, 'flo', 0);
  setRule(W, 'cra', 0);
  if (Math.abs(v / v0 - 1) > 1e-4) setTC(W, (v / DOLAR) * TC0);
  W.shock.dev = 0;
  news(W, 'bc', `El Banco Central fija el dólar en $ ${Math.round(v)}.`, v > v0 * 1.01 ? 'mal' : 'regla');
  return true;
}
function step(W) {
  conRutina(W);
  W.day++;
  const C = calW(W, W.day),
    d = C.d,
    R = W.r,
    to = C.last ? 31 : C.hab ? d : 0,
    from = W.dn + 1,
    due = n => n >= from && n <= to;
  if (to) W.dn = to; // due(n): hoy toca lo que vencía el día n
  if (W.he) hechoDia(W);
  if (W.guion) seguir(W);
  fridge(W);
  const HL = hogaresHabitados(W),
    ALL = [...HL, ...firmas(W), 'igl'];
  for (const f of ['gob', ...BANKS]) if (d === 1) subaDeSueldos(W, f);
  if (d === 1) {
    W.volS = 0;
    W.volD = 0;
    W.a[PAPEL.cooperativa].capA = 0;
    W.a[PAPEL.cooperativa].useA = 0;
  }
  W.dayDem = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  if (!deFlota(W)) {
    delete W.fl;
    if (R.cra) setTC(W, W.tc * Math.pow(1 + R.cra / 100, 1 / 30));
  } else if (esNacional(W)) flota(W);
  if (!deFlota(W) && esNacional(W) && !W.shock.dev && !(W.a.bc.li >= W.day) && W.a.bc.usd < W.usd0 * FIJO.dPis) {
    setTC(W, W.tc * FIJO.dSal);
    W.shock.dev = 60;
    news(W, 'bc', 'Se agotaron las reservas: el Central no pudo sostener el dólar y devaluó 35%.', 'mal');
  } // si lo decide quien dirige el Central (a.li: hasta qué día), no salta solo
  if (d === 1) {
    for (const h of HL) W.a[h].cq = reglaPara(W, 'cup', h) * deCasa(W, h).filter(p => p.age >= 18).length;
    holidays(W, HL);
  }
  if (W.trips.length) travel(W);
  fiestasDia(W, HL);
  produce(W);
  if (W.day % 3 === 0) restock(W);
  if (W.day % 5 === 0) supply(W);
  firmas(W).forEach((f, i) => {
    if (W.day % 7 === i % 7) traslado(W, f);
  });
  {
    const f = { 1: PAPEL.combustible, 2: PAPEL.cooperativa, 4: PAPEL.mayorista, 6: PAPEL.super }[W.day % 7];
    if (f) reprice(W, f);
    else if (W.day % 7 === 5) services(W);
    else if (W.day % 7 === 3) kitchen(W);
  }
  normasDia(W, due);
  anotaParo(W);
  if (due(12)) proyectos(W);
  comer(W);
  for (const h of hogares(W)) if (W.a[h].np && vaAlSuper(W, h)) shop(W, h);
  // demanda suavizada (cada hogar compra una vez por semana)
  W.dem = W.dem.map((x, i) => x + (W.dayDem[i] - x) * 0.035);

  if (due(1)) ausentes(W);
  if (due(1))
    for (const id in W.a) {
      const a = W.a[id];
      if (a.froz > 0) {
        const x = Math.min(a.froz - (a.cz || 0), a.fq || 0);
        a.froz -= x;
        a.dep += x;
      }
    }
  if (due(1))
    for (const p of W.p) {
      if (p.t === 'jubilado') social(W, p.h, reglaPara(W, 'jub', p.h) * W.gIdx, 'Jubilación', p.n);
      else if (p.t === 'menor') social(W, p.h, reglaPara(W, 'auh', p.h) * W.gIdx, 'Asignación por hijo', p.n);
      else if (p.t === 'activo' && !p.job) social(W, p.h, reglaPara(W, 'seg', p.h) * W.gIdx, 'Seguro de desempleo', p.n);
    }
  if (due(2)) {
    payroll(W);
    if (esNacional(W)) pagaElEstado(W, 'bc', sum(empleadosDe(W, 'bc').map(p => p.w)), 'Presupuesto del Banco Central');
  }
  if (due(18) && R.sac && (C.m === 5 || C.m === 11))
    for (const p of W.p.slice())
      if (p.job) {
        const x = p.w / 2,
          d1 = p.n;
        if (p.job === 'gob') {
          pagaElEstado(W, p.h, x, 'Aguinaldo', d1);
          W.gw += x;
        } else if (tieneCuentaPropia(W.a[p.job])) pay(W, p.job, p.h, reunePlata(W, p.job, x), 'Aguinaldo', d1);
        else pay(W, p.job, p.h, x, 'Aguinaldo', d1);
      }
  if (due(19))
    for (const h of HL) {
      hoard(W, h);
      const a = W.a[h],
        c = a.cash || 0,
        k =
          R.tru || R.cor || W.a[a.bank].seco
            ? 0
            : Math.max(reglaPara(W, 'col', h) / 100, 0.5 * W.fear, a.ran && W.day - a.ran < 75 ? 0.7 : 0),
        w = k * Math.max(0, a.dep + c - 0.8 * (a.fijo || 400)),
        x = (w - c) * (w > c ? 0.5 : 1);
      if (Math.abs(x) > 5) stash(W, h, x);
    }
  if (due(20)) {
    const x = pay(
      W,
      'ext',
      PAPEL.bar,
      ((((420 * R.tur) / 100) * (C.m < 2 || C.m === 6 ? 2 : 0.7) * visitas(W) * W.tc) / TC0) * Math.pow(W.tc / TC0 / W.px[PAPEL.bar], 0.8),
      'Turistas'
    );
    W.exp += x;
    W.a[PAPEL.bar].iva += (x * R.iva) / (100 + R.iva);
  }
  if (due(3))
    for (const h of HL) {
      const a = W.a[h],
        v = reglaPara(W, 'vic', h);
      if (v) {
        abroad(W, h, Math.min((a.y * v) / 100, a.dep * 0.8), 'Apuestas y vicios');
      }
      for (const [x, f, k] of Ficha.tapa(W, h)) {
        const y = Math.min(x, a.dep * 0.5);
        if (f === 'ext') abroad(W, h, y, k);
        else vendeAlHogar(W, h, f, y, k);
      }
    }
  for (const h of HL)
    if (saleA(W, h, 'rem')) {
      const c = gastoEnCuidados(W, h);
      if (c) vendeAlHogar(W, h, PAPEL.remedios, reunePlata(W, h, c), 'Remedios y cuidados');
    }
  if (C.wd === 3) clinicWeek(W);
  if (C.wd === 4) session(W);
  if (due(10)) {
    bonds(W);
    seAcercan(W);
    for (const h of HL) W.a[h].nt = quienesAyudan(W, h).length;
    helping(
      W,
      HL.filter(h => W.a[h].np)
    );
  }
  if (due(4) && !sinLugar(W, PAPEL.hospital)) pagaElEstado(W, PAPEL.remedios, 90 * W.px[PAPEL.remedios], 'Insumos del hospital');
  for (const b of BANKS) {
    const z = W.a[b];
    z.dr = z.dr ? z.dr + (z.deps - z.dr) * 0.002 : z.deps;
  }
  crowds(W);
  corral(W);
  W.fear *= FIJO.mie;
  if (C.wd === 6) {
    if (R.clu) club(W, HL);
    else if (W.club.n) {
      W.club = { n: 0, vol: 0, l: [] };
      for (const h of HL) W.a[h].club = 0;
    }
  }
  if (due(25) && W.qb > 1) {
    const g = W.cons + W.gw;
    W.qv += (clamp(1.02 - (0.55 * W.qb) / Math.max(1, g), 0.35, 1) - W.qv) * 0.5;
    if (!R.bon)
      for (const id in W.a) {
        const a = W.a[id];
        if (a.qb > 0.01) {
          const x = a.qb < 5 ? a.qb : a.qb * 0.15;
          pagaElEstado(W, id, x, 'Rescate de bonos');
          a.qb -= x;
          a.cum -= x;
          W.qb -= x;
          W.a.gob.cum += x;
        }
      }
  }
  for (const h of HL)
    if (saleA(W, h, 'don')) {
      const a = W.a[h],
        x = pay(
          W,
          h,
          'igl',
          Math.min(
            ((dona(W, h) * Ficha.mano(W, h) * reglaPara(W, 'sol', h)) / 100) *
              a.y *
              (W.a.igl.dep > 4 * austero(W) ? 0.15 : 1) *
              (a.cov < 0.9 ? 0.3 : 1),
            Math.max(0, a.dep - 0.1 * (a.fijo || 400)) * 0.3
          ),
          'Donativo a la iglesia'
        );
      W.cons += x;
    }
  if (due(6))
    commonFund(
      W,
      HL.filter(h => W.a[h].np)
    );
  if (C.wd === 5) sustento(W);
  if (C.wd === 6) parish(W, HL);
  if (due(7)) {
    // abonos: el que no paga se queda sin internet o sin prepaga
    for (const h of HL) {
      const a = W.a[h],
        c = teleCost(W, a),
        x = vendeAlHogar(W, h, PAPEL.telefonia, Math.min(c, a.dep), 'Internet y teléfono');
      a.net = c > 0 && x > c * 0.9;
      const q = prepCost(W, a),
        B = budget(W, a);
      a.prep = hay(W, PAPEL.clinica) && a.dep > q * 2 && (a.prep ? B.extra > 0 : B.extra > q * 2.2);
      if (a.prep) vendeAlHogar(W, h, PAPEL.clinica, q, 'Prepaga');
    }
    for (const f of [...firmas(W), ...BANKS])
      if (f !== PAPEL.telefonia && !W.a[f].shut) {
        const x = 24 * W.px[PAPEL.telefonia],
          y = pay(W, f, PAPEL.telefonia, tieneCuentaPropia(W.a[f]) ? Math.min(x, W.a[f].dep) : x, 'Internet y teléfono');
        W.a[PAPEL.telefonia].iva += (y * R.iva) / (100 + R.iva);
      }
    pagaElEstado(W, PAPEL.telefonia, 60 * W.px[PAPEL.telefonia], 'Internet y teléfono');
  }
  if (due(9))
    for (const h of HL) {
      const a = W.a[h],
        g = digi(W, a);
      if (g) abroad(W, h, Math.min(g, a.dep * 0.3), 'Servicios digitales');
    }
  if (due(9)) insure(W);
  if (C.wd === 2) mend(W);
  if (due(9)) {
    let n = 0;
    const p = 26 * W.px[PAPEL.colectivo];
    for (const h of HL) {
      const k = riders(W, h);
      if (!k) continue;
      n += k;
      vendeAlHogar(W, h, PAPEL.colectivo, Math.min(k * p * (1 - R.bol / 100), W.a[h].dep), 'Boletos de colectivo');
    }
    pagaElEstado(W, PAPEL.colectivo, (n * p * R.bol) / 100, 'Subsidio al boleto');
  }
  for (const h of HL)
    if (alBar(W, h)) vendeAlHogar(W, h, PAPEL.bar, Math.min((budget(W, W.a[h]).bar * 7) / 30, W.a[h].dep * 0.3), 'Bar y salidas');
  if (due(13)) {
    // el campo le vende granos a la aceitera
    const m = 1 + (GRAIN[C.m] - 1) * Math.min(1, R.s_est / 100),
      cap = trabajoEfectivo(W, PAPEL.aceitera) * 1900,
      P = parity(W),
      G = W.bol.gr,
      F = G.fwd,
      pz = F ? F.p : G.p;
    W.silo +=
      ((trabajoEfectivo(W, PAPEL.estancia) * 1000 * m * (1 - R.cam / 100)) / 0.55) *
      (W.shock.sequia ? 0.4 + 0.35 * avanceTecnico(W, 'semilla') : 1) *
      W.yl[PAPEL.estancia];
    const trae = !hay(W, PAPEL.estancia),
      q = Math.min(trae ? 1e9 : W.silo, cap, 3200),
      w = q * pz;
    /* sin campo que venda granos, la aceitera los trae de afuera */ if (F && --F.left <= 0) {
      G.fwd = null;
      news(W, PAPEL.estancia, 'Terminó la venta adelantada de granos: vuelven a venderse al precio del día.', '');
    }
    const x = reunePlata(W, PAPEL.aceitera, w);
    const yg = pay(W, PAPEL.aceitera, PAPEL.estancia, x, 'Compra de granos');
    W.oil = w ? (q * (trae ? yg : x)) / w : 0;
    if (!trae) W.silo -= W.oil;
    const e0 = Math.max(0, W.silo - 6000);
    W.silo -= e0;
    const e = e0 * P; // lo que no entra en los silos se exporta sin procesar
    pay(W, 'ext', PAPEL.estancia, e, 'Exportación de granos');
    W.exp += e;
    W.a[PAPEL.aceitera].util = W.oil / Math.max(1, cap);
    W.a[PAPEL.estancia].util = 0.85;
  }
  if (due(5) && W.sold > 1) {
    const x = hay(W, PAPEL.cooperativa)
      ? pay(W, PAPEL.cooperativa, PAPEL.estancia, reunePlata(W, PAPEL.cooperativa, W.sold), 'Compra de hacienda')
      : pay(W, 'ext', PAPEL.estancia, W.sold, 'Venta de hacienda afuera');
    if (!hay(W, PAPEL.cooperativa)) {
      W.exp += x;
      cobraImpuesto(W, PAPEL.estancia, (x * W.r.ret) / 100, 'Retenciones');
    }
    W.sold -= x;
    if (W.sold > x) W.sold = x;
  }
  if (due(15))
    for (const f of [...firmas(W), ...BANKS]) {
      // honorarios de quienes dirigen
      const a = W.a[f],
        n = a.dir.length;
      if (!n || a.pol === 'caja') continue;
      const x = Math.min(
        reglaPara(W, 'dir', f) * W.gIdx,
        tieneCuentaPropia(a) ? (Math.max(0, a.prof) * 0.25) / n : 1e9,
        tieneCuentaPropia(a) ? (a.dep * 0.3) / n : 1e9
      );
      for (const [id] of a.dir) {
        const p = W.p.find(q => q.id === id);
        if (p) pay(W, f, p.h, x, 'Honorarios de directorio', p.n);
      }
    }
  for (const h of HL)
    if (saleA(W, h, 'ofi')) {
      const a = W.a[h],
        B = budget(W, a),
        v = (f, x, k) => vendeAlHogar(W, h, f, Math.min(x, a.dep * 0.2), k);
      for (const [f, b, k] of OFIMES) v(f, B[b], k);
      v(
        PAPEL.limpieza,
        B.lim +
          (a.niv === 'country' ? FIJO.vExp * W.px[PAPEL.limpieza] : 0) +
          deCasa(W, h).filter(p => p.age >= 80).length * 45 * W.px[PAPEL.limpieza],
        'Limpieza y cuidados'
      );
      const un = deCasa(W, h).filter(p => p.t === 'activo' && !p.job && !p.sick).length;
      if (un && !W.a[PAPEL.fabrica].shut && a.dep < (a.fijo || 400) * 0.8)
        pay(
          W,
          PAPEL.fabrica,
          h,
          Math.min(un * FIJO.vCar * W.gIdx, Math.max(0, W.a[PAPEL.fabrica].dep) * 0.04),
          'Compra de cartón y chatarra'
        );
    }
  if (due(11)) {
    // oficios y servicios de las empresas
    for (const f of [...firmas(W), ...BANKS]) {
      const a = W.a[f];
      if (a.shut) continue;
      const b = tieneCuentaPropia(a) ? a.costM : 5000,
        buy = (r, x, k) => {
          if (rubro(f) === r) return;
          const t = negocio(W, r, sitio(W, f));
          if (t !== r) x *= W.px[t] / W.px[r];
          const y = pay(W, f, t, tieneCuentaPropia(a) ? Math.min(x, a.dep * 0.2) : x, k);
          W.a[t].iva += (y * R.iva) / (100 + R.iva);
        };
      buy(PAPEL.contable, (18 + Math.min(110, b * 0.01)) * W.px[PAPEL.contable], 'Honorarios contables');
      buy(PAPEL.limpieza, Math.min(60, b * 0.008) * W.px[PAPEL.limpieza], 'Limpieza');
      if (FLOTA[f]) buy(PAPEL.taller, FLOTA[f] * W.px[PAPEL.taller], 'Reparación de vehículos');
    }
    pagaElEstado(W, PAPEL.limpieza, 180 * W.px[PAPEL.limpieza], 'Limpieza');
    pagaElEstado(W, PAPEL.taller, 50 * W.px[PAPEL.taller], 'Reparación de vehículos');
  }
  if (due(16)) science(W);
  if (due(17) && R.obp) {
    // la obra grande y la chica: quien ya ganó la primera tiene menos lugar y pide más
    const l = [];
    for (const k of [0.62, 0.38]) {
      const B = ofertasDeObra(W)
          .map(([f, p]) => [f, R.obp * talla(W) * k * p * (l.some(z => z.w === f) ? 1.15 : 1)])
          .sort((x, y) => x[1] - y[1]),
        f = (B[0] || CONSTRUCTORAS)[0],
        x = B[0] ? B[0][1] : R.obp * talla(W) * k;
      l.push({ w: f, o: B });
      pagaElEstado(W, f, x, 'Obra pública', k > 0.5 ? 'obra grande' : 'obra chica');
    }
    W.lic = { d: W.day, l };
  }
  if (due(21)) {
    // la parroquia reparte lo que le sobra
    const a = W.a.igl;
    a.nay = 0;
    const w = h =>
        faltanteDeComida(W, h) +
        0.3 * Math.max(0, (W.a[h].fijo || 400) - W.a[h].dep) +
        (deCasa(W, h).some(p => p.tx && !p.tx.at) ? 120 * W.px[PAPEL.clinica] : 0),
      l = priest(W) ? HL.filter(h => h !== 'h19' && w(h) > 5 && known(W, h)) : [],
      t = sum(l.map(w)),
      ex = Math.max(0, a.dep - 1.3 * austero(W)) * 0.8,
      da = (h, x, k) => {
        if (pay(W, 'igl', h, x, k) > 1) {
          if (W.a[h].ayu !== W.day) a.nay++;
          W.a[h].ayu = W.day;
        }
      };
    if (t) for (const h of l) da(h, Math.min(w(h), (ex * w(h)) / t), 'Ayuda de la parroquia');
    const re = Math.max(0, a.dep - 1.3 * austero(W)) * 0.6,
      m = !priest(W)
        ? []
        : HL.filter(h => h !== 'h19' && h !== FIJA && known(W, h) && W.a[h].dep < 3 * (W.a[h].fijo || 400))
            .sort((x, y) => ingresoPorAdulto(W, x) - ingresoPorAdulto(W, y))
            .slice(0, 6);
    if (re > 10) m.forEach((h, i) => da(h, (re * (6 - i)) / 21, 'Ayuda de la parroquia')); // con lo que queda, a los que menos entra por persona de los que conoce
  }
  for (const h of HL) if (saleA(W, h, 'dur')) durables(W, h);
  vacas(W, HL, due(26));
  if (due(24))
    for (const f of firmas(W)) {
      // mantenimiento y máquinas nuevas
      const a = W.a[f],
        m = Math.min(0.02 * a.costM, a.dep * 0.3);
      const pm = f !== PAPEL.fabrica ? pay(W, f, PAPEL.fabrica, m, 'Mantenimiento de máquinas') : 0;
      a.maq = Math.max(0.8, a.maq * (f === PAPEL.fabrica || (hay(W, PAPEL.fabrica) ? m : pm) > 0.012 * a.costM ? 0.999 : FIJO.desM));
      if (a.pol === 'invertir' || (a.pol !== 'caja' && a.maq < 1.1)) {
        const big = a.pol === 'invertir' ? 1 : 0.15;
        const own1 = (a.dep - a.iva - a.loan - a.costM) * 0.5,
          x =
            Math.min(
              a.costM * 0.22 * big,
              own1 * big + (own1 > 0 && a.loan < 0.3 * a.costM && tasaPrestamo(W, a.bank) < 0.025 ? borrow(W, f, a.costM * 0.08 * big) : 0)
            ) * chanceDeTrueque(W);
        if (x > 20) {
          const om = law(W, 'open', 'maq'),
            l =
              f === PAPEL.fabrica
                ? 0
                : 0.4 * (om ? 1 - share(W, W.px[PAPEL.fabrica], (((om.v / 100) * W.tc) / TC0) * (1 + R.ara / 100)) : 1),
            o = CONSTRUCTORAS.includes(f) ? 0 : 0.2;
          let y = pay(W, f, PAPEL.fabrica, x * l, 'Compra de máquinas') + pay(W, f, winner(W), x * o, 'Obras en la empresa');
          const z = pay(W, f, 'ext', dolaresParaImportar(W, x * (1 - l - o)), 'Importación de máquinas');
          W.imp += z;
          y += z;
          a.maq *= 1 + (0.1 * y) / (a.costM || 1);
        }
      }
    }
  for (const p of W.p) {
    if (p.sick && !--p.sick) news(W, p.h, `${p.n} se recuperó.`, 'bien');
    if (p.leave) p.leave--;
  }
  for (const h of HL) {
    const a = W.a[h];
    if (a.aco) a.aco--;
    if (a.fre) a.fre--;
  }
  if (due(4))
    for (const h of HL) {
      const a = W.a[h];
      if (a.alq) {
        const w = rentOf(W, a) + a.owe,
          x = reunePlata(W, h, w);
        pay(W, h, a.alq, x, 'Alquiler');
        W.cons += x;
        if (a.owe < 1 && w - x > 1) news(W, h, `${a.n} no pudo pagar todo el alquiler.`, 'mal');
        a.owe = w - x;
      }
    }
  if (due(8))
    for (const id of ALL) {
      // cuotas
      const a = W.a[id];
      if (a.card > 0.5) {
        // resumen: paga todo si le sobra; si no, intereses y un mínimo
        const full = a.dep > a.card + (a.fijo || a.y) * 0.5,
          i = full ? 0 : a.card * tasaMensual(R.tasa + reglaPara(W, 'spr', a.bank) + reglaPara(W, 'tta', a.bank)),
          m = full ? a.card : a.card * 0.15;
        if (a.dep < i + m * 0.5) {
          if (++a.cl >= 4) {
            const x = a.card;
            a.card = 0;
            a.cl = 0;
            a.nocard = 12;
            a.cum += x;
            W.a[a.bank].loans -= x;
            W.a[a.bank].cum -= x;
            news(
              W,
              id,
              `${a.n} dejó de pagar la tarjeta: el ${W.a[a.bank].n} perdió $${plataAbreviada(Math.round(x))} y se la cortó.`,
              'mal'
            );
          }
        } else a.cl = 0;
        pay(W, id, a.bank, Math.min(i, a.dep), 'Intereses de la tarjeta');
        repay(W, id, m, 'card');
      }
      if (a.nocard) a.nocard--;
      if (a.loan + a.hipo < 0.01) continue;
      const i = a.loan * tasaPrestamo(W, a.bank) + a.hipo * tasaMensual(reglaPara(W, 'thi', a.bank)),
        c = a.loan * 0.1 + Math.min(a.hipo, a.hq || 26);
      if (a.dep < i + c * 0.5) {
        a.late++;
        if (a.late >= 3 && a.loan > 1) {
          const x = a.loan;
          a.loan = 0;
          a.late = 0;
          a.cum += x;
          W.a[a.bank].loans -= x;
          W.a[a.bank].cum -= x;
          news(W, id, `${a.n} no pudo pagar y el ${W.a[a.bank].n} perdió $${plataAbreviada(Math.round(x))}.`, 'mal');
        }
      } else a.late = Math.max(0, a.late - 1);
      pay(W, id, a.bank, Math.min(i, a.dep), 'Intereses de préstamos');
      repay(W, id, a.loan * 0.1, 'loan');
      repay(W, id, a.hq || 26, 'hipo');
    }
  if (due(6))
    for (const id of ALL) {
      if (id === 'igl') continue;
      const a = W.a[id];
      pay(
        W,
        id,
        a.bank,
        Math.min(a.k === 'hogar' ? 26 * subaDeSueldos(W, a.bank) : 15 * subaDeSueldos(W, a.bank) + 0.024 * a.costM, a.dep),
        'Comisiones bancarias'
      );
    }
  if (due(10)) {
    for (const h of HL) {
      const a = W.a[h],
        x = Math.min((a.wPrev * reglaPara(W, 'gan', h)) / 100, a.dep);
      cobraImpuesto(W, h, x, 'Impuesto a los ingresos');
    }
    for (const f of firmas(W)) {
      cobraImpuesto(W, f, Math.min((Math.max(0, W.a[f].prof) * reglaPara(W, 'soc', f)) / 100, W.a[f].dep), 'Impuesto a las ganancias');
      pay(W, f, 'gob', Math.min(((W.a[f].rev || 0) * reglaPara(W, 'tas', f)) / 100, W.a[f].dep), 'Tasa local');
    }
  }
  if (due(1))
    for (const f of ['luz', 'agua', 'gas'])
      if ((W.own[f].gob || 0) > 0.5) {
        const a = W.a[f],
          x = sum(empleadosDe(W, f).map(p => p.w)) * 1.15 + a.iva - a.dep;
        if (x > 1) pagaElEstado(W, f, x, 'Aporte a empresas públicas');
      }
  if (C.wd === 1) represa(W);
  if (due(3)) barco(W);
  if (due(12)) {
    // nafta, y después luz, agua y gas
    let u = 0;
    const hayN = hay(W, PAPEL.combustible),
      sell = (id, q) => {
        const x0 = reunePlata(W, id, q * W.pf),
          y = pay(W, id, PAPEL.combustible, x0, 'Nafta y gasoil'),
          x = hayN ? x0 : y;
        u += x / W.pf;
        return x;
      };
    for (const h of HL)
      if (autoAnda(W.a[h])) {
        const x = sell(h, 5 * Math.pow(W.pf / PF0 / encarecimiento(W.a[h]), -0.3));
        W.cons += x;
        if (hayN) W.a[PAPEL.combustible].iva += (x * R.iva) / (100 + R.iva);
      }
    const tk = f => cambiaTec(W, f, 'nafta');
    const vR = W.a[PAPEL.mayorista].volR;
    if (vR !== undefined) sell(PAPEL.mayorista, 20 * vR * tk(PAPEL.mayorista));
    /* el primer mes todavía no se midió cuánto reparte la distribuidora */ sell(
      PAPEL.cooperativa,
      2.6 * empleadosDe(W, PAPEL.cooperativa).length * tk(PAPEL.cooperativa)
    );
    sell(PAPEL.super, 3 * tk(PAPEL.super));
    for (const f of deT(W, DATOS_DE_EMPRESA)) sell(f, DATOS_DE_EMPRESA[f].fuel * tk(f));
    govFund(W, 5 * W.pf);
    u += pay(W, 'gob', PAPEL.combustible, 5 * W.pf, 'Nafta y gasoil') / W.pf;
    if (vR !== undefined) W.fuelUsed = u;
    cuentasU(W, HL); /* hasta que se mida, el motor usa lo normal (`W.fuelUsed || 130`) */
  }
  if (due(16)) {
    // exportaciones, insumos y regalías
    {
      const q = dolaresParaImportar(W, 1000) / 1000,
        p = W.ins;
      W.ins += (q - p) * 0.35;
      if (W.ins < 0.7 && p >= 0.7) news(W, 'bc', 'Faltan insumos importados: las empresas empiezan a producir y vender menos.', 'mal');
      if (W.ins >= 0.9 && p < 0.9) news(W, 'bc', 'Las empresas vuelven a conseguir insumos de afuera.', 'bien');
    }
    const cap = (trabajoEfectivo(W, PAPEL.combustible) * CAPH * R.ext) / 100,
      q = Math.max(0, cap - (W.fuelUsed || 130 * talla(W))),
      pw = (((PF0 * W.tc) / TC0) * R.wex) / 100,
      x = q * pw;
    pay(W, 'ext', PAPEL.combustible, x, 'Exportación de petróleo');
    cobraImpuesto(W, PAPEL.combustible, (x * R.ret) / 100, 'Retenciones');
    {
      const y = Math.min((cap * pw * R.reg) / 100, W.a[PAPEL.combustible].dep);
      W.border === 'municipio' ? cobraImpuesto(W, PAPEL.combustible, y, 'Regalías') : pay(W, PAPEL.combustible, 'gob', y, 'Regalías');
    }
    const e = (((W.expAcc * W.tc) / TC0) * R.wal) / 100;
    W.expAcc = 0;
    pay(W, 'ext', PAPEL.cooperativa, e, 'Exportación agrícola');
    cobraImpuesto(W, PAPEL.cooperativa, (e * R.ret) / 100, 'Retenciones');
    W.exp += x + e;
    PLOTS.forEach((e, k) => {
      const o = W.land.o[k];
      if (o !== e) pay(W, e, o, Math.min(plotRent(W, k), W.a[e].dep * 0.1), 'Arriendo de tierras', 'lote ' + (k + 1));
    });
    {
      const o = ((((W.oil || 0) * 2.3 * W.tc) / TC0) * R.wal) / 100;
      pay(W, 'ext', PAPEL.aceitera, o, 'Exportación de aceite');
      cobraImpuesto(W, PAPEL.aceitera, (o * R.ret) / 100, 'Retenciones');
      W.exp += o;
    }
    {
      const o =
        (trabajoEfectivo(W, PAPEL.fabrica) *
          1050 *
          0.55 *
          clamp((W.tc / TC0 / subaDeSueldos(W, PAPEL.fabrica)) * 1.4 - 0.4, 0, 1.2) *
          W.tc) /
        TC0;
      pay(W, 'ext', PAPEL.fabrica, o, 'Exportación industrial');
      W.exp += o;
    }
    {
      const l = trabajanHoy(W, PAPEL.telefonia).filter(p => p.fijo),
        x = ((sum(l.map(p => p.w)) * 1.55 * W.tc) / TC0 / subaDeSueldos(W, PAPEL.telefonia)) * (W.a[PAPEL.telefonia].shut ? 0 : 1);
      W.exp += pay(W, 'ext', PAPEL.telefonia, x, 'Exportación de software');
    }
    for (const f of deT(W, INS))
      supplies(
        W,
        f,
        f === PAPEL.combustible
          ? (cap * PF0 * W.tc) / TC0
          : f === PAPEL.cooperativa
            ? (W.a[PAPEL.cooperativa].capA * W.tc) / TC0
            : W.a[f].rev || 0
      );
    {
      const c = PAPEL.piedra,
        o = (trabajoEfectivo(W, c) * 560 * clamp((W.tc / TC0 / W.px[c]) * 1.4 - 0.4, 0, 1.3) * W.tc) / TC0;
      pay(W, 'ext', c, o, 'Exportación de piedra y arena');
      W.exp += o;
    }
    pagaElEstado(W, PAPEL.piedra, R.obp * talla(W) * 0.1 * W.px[PAPEL.piedra], 'Piedra y arena para las calles');
    {
      const x = dolaresParaImportar(W, (80 * talla(W) * W.tc) / TC0);
      govFund(W, x);
      W.imp += pay(W, 'gob', 'ext', x, 'Insumos de escuelas y oficinas');
    }
    for (const f of [...firmas(W), ...BANKS]) {
      const a = W.a[f];
      if (a.shut) continue;
      const y = pay(
        W,
        f,
        'ext',
        dolaresParaImportar(W, tieneCuentaPropia(a) ? Math.min(0.005 * a.costM, a.dep * 0.2) : (30 * W.tc) / TC0),
        'Software y fletes'
      );
      W.imp += y;
    }
    for (const f of deT(W, RISK))
      if (f !== PAPEL.colectivo) {
        const y = pay(
          W,
          f,
          'ext',
          dolaresDisponibles(W, Math.min((reglaPara(W, 'segu', f) / 100) * 0.03 * sum(empleadosDe(W, f).map(p => p.w)), W.a[f].dep * 0.2)),
          'Elementos de seguridad'
        );
        W.imp += y;
      }
  }
  if (due(18))
    for (const f of firmas(W)) {
      const x = Math.min(W.a[f].iva, W.a[f].dep);
      W.a[f].iva -= cobraImpuesto(W, f, x, 'IVA');
    }
  if (due(19) && !esNacional(W)) {
    pay(W, 'ext', 'gob', (W.nat * R.cop) / 100, 'Coparticipación');
    W.nat = 0;
  }
  if (due(20)) {
    for (const f of firmas(W)) {
      const a = W.a[f],
        ex =
          (Math.max(
            0,
            a.dep -
              a.iva -
              a.loan -
              (RESERVA[f] || 0.75) * a.costM -
              (hogares(W).some(h => W.a[h].obr && W.a[h].obr.who === f) ? costoDeObra(W) / 5 : 0)
          ) *
            reglaPara(W, 'div', f)) /
          100;
      if (ex > 5 && a.pol !== 'caja')
        for (const o in W.own[f]) {
          let x = ex * W.own[f][o];
          if (o === 'ext') x = (dolaresDisponibles(W, x) * reglaPara(W, 'cue', f)) / 100;
          pay(W, f, o, x, 'Dividendos');
        }
    }
    let pot = 0;
    for (const f of firmas(W))
      if ((W.own[f].gob || 0) > 0.5 && (W.pro.reg !== 'priv' || !UTIL.includes(f))) pot += W.flu[f].out.Dividendos || 0;
    for (const b of BANKS) {
      const e = patrimonioFinanciero(W, b),
        ex = Math.max(0, e - FIJO.bCap * (W.a[b].loans + W.a[b].bonos) - FIJO.bDep * W.a[b].deps) * 0.25;
      if (ex > 5) for (const o in W.own[b]) pay(W, b, o, ex * W.own[b][o], 'Dividendos');
      if ((W.own[b].gob || 0) > 0.5) pot += W.flu[b].out.Dividendos || 0;
    }
    pot = (Math.min(pot, W.flu.gob.in.Dividendos || 0) * R.gan_e) / 100;
    if (pot > 5) {
      const n = sum(HL.map(h => W.a[h].np));
      for (const h of HL) pagaElEstado(W, h, (pot * W.a[h].np) / n, 'Reparto de ganancias del Estado');
    }
  }
  for (const h of HL)
    if (saleA(W, h, 'com')) {
      // compras afuera y crédito al consumo
      const a = W.a[h],
        real = tasaPrestamo(W, a.bank) - a.piE,
        goal =
          (a.y * clamp(0.75 - 1.55 * W.r.s_crd * real, 0, 1.6) * (1 + reglaPara(W, 'expe', h) / 100) * reglaPara(W, 'cre', a.bank)) / 100;
      if (a.loan < goal) borrow(W, h, (goal - a.loan) * 0.15);
      const B = budget(W, a);
      abroad(W, h, Math.min(B.ext / (1 + R.rec / 100), a.dep * 0.4), 'Compras fuera del pueblo');
      equip(
        W,
        vendeAlHogar(
          W,
          h,
          PAPEL.electro,
          Math.min(B.tec * (1 + ((C.m === 1 ? 0.2 : 0) * R.s_est) / 100), a.dep * 0.3),
          'Celulares y electro'
        )
      );
      vendeAlHogar(
        W,
        h,
        PAPEL.ropa,
        Math.min(B.rop * (1 + ((C.m === 4 ? 0.2 : 0) * R.s_est) / 100), a.dep * 0.3),
        'Ropa y cosas para la casa'
      );
      vendeAlHogar(W, h, contractor(W, h), Math.min(B.obr * 0.65, a.dep * 0.2), 'Arreglos de la casa');
      vendeAlHogar(W, h, PAPEL.materiales, Math.min(B.obr * 0.35, a.dep * 0.1), 'Materiales para la casa');
    }
  if (due(26)) {
    housing(W);
    works(W);
    barrioMes(W);
  }
  if (due(27)) {
    for (const id of ALL) if (id !== 'igl') pay(W, W.a[id].bank, id, W.a[id].dep * tasaDeposito(W, W.a[id].bank), 'Intereses de depósitos');
    rindeAus(W);
    for (const b of BANKS) {
      const a = W.a[b];
      pagaElEstado(W, b, a.bonos * tasaMensual(R.tasa + 3), 'Intereses de la deuda');
      const ex = Math.max(0, a.res - (a.deps * reglaPara(W, 'enc', b)) / 100);
      pay(W, 'bc', b, ex * tasaMensual(R.tasa) * 0.8, 'Intereses de pases');
      pay(W, b, 'bc', a.red * tasaMensual(R.tasa * 0.7), 'Intereses de redescuentos');
    }
  }
  for (const b of BANKS) {
    // liquidez diaria
    const a = W.a[b],
      req = (a.deps * reglaPara(W, 'enc', b)) / 100;
    if (W.runs.banco && !W.runs.banco.help) {
      if (a.res < 0) {
        a.red -= a.res;
        a.res = 0;
      }
    } else if (a.res < req) {
      const x = req - a.res;
      a.res += x;
      a.red += x;
    } else if (a.red > 0) {
      const x = Math.min(a.red, a.res - req);
      a.res -= x;
      a.red -= x;
    }
  }
  for (const k in W.shock)
    if (W.shock[k] > 0 && --W.shock[k] <= 0) {
      delete W.shock[k];
      if (k === 'sequia') news(W, PAPEL.cooperativa, 'Volvió la lluvia: el campo recupera su rinde.', 'bien');
    }
  if (due(28))
    for (const b of BANKS) {
      const e = patrimonioFinanciero(W, b),
        A = W.a[b];
      if (e < 0.01 * A.deps) {
        pay(W, 'bc', b, 0.05 * A.deps - e, 'Rescate bancario');
        news(W, b, `El Central tuvo que rescatar al ${A.n}.`, 'mal');
      }
    }
  if (C.last) {
    W.dn = 0;
    cierraMes(W);
    W.tcM = W.tc;
  }
}

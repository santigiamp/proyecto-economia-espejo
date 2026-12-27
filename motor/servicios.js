/* Economía Espejo · Luz, agua y gas, y la regla que decide si un faltante se ajusta por precio o por cantidad. */
'use strict';

// ───────── luz, agua y gas ─────────
const UTIL = ['luz', 'agua', 'gas'],
  NOMBRE_DEL_SERVICIO = { luz: 'Electricidad', agua: 'Agua y cloacas', gas: 'Gas' },
  SUBSIDIO_DEL_SERVICIO = { luz: 'Subsidio a la luz', agua: 'Subsidio al agua', gas: 'Subsidio al gas' };
const usa0 = f => USA[f] || [18, 9, 2],
  usa = (W, f, i) => usa0(f)[i] * cambiaTec(W, f, UTIL[i]),
  invierno = W => Math.max(0, cold(W) - 0.8);
const consumoDeServicio = (W, a, i) =>
  [8 + 6.5 * a.ae, 4 + 4 * a.ae, (4 + 5 * a.ae) * cold(W)][i] * (a.sin ? [1, FIJO.vAgu, FIJO.vGas][i] : 1) * cambiaTec(W, a.id, UTIL[i]); // un hogar por mes
const tarU = (W, f) => W.px[f] * (f === 'gas' ? 1 : W.r['tar_' + f] / 100),
  casaU = (W, f) => tarU(W, f) * (1 - W.r['sub_' + f] / 100); // tarifa entera y lo que paga una casa
const facturas = (W, a) =>
  UTIL.reduce((t, f, i) => t + consumoDeServicio(W, a, i) * (a.sin ? (f === 'gas' ? tarU(W, f) * FIJO.vGar : 0) : casaU(W, f)), 0); // sin conexión propia: cuelgan la luz, el agua sale de una canilla que paga el Gobierno y el gas se compra en garrafa
const grid = (W, e, m = PORMES.has(e)) =>
  e === 'luz' || !W.luz
    ? 1
    : Math.max(
        0.2,
        1 -
          (W.r.s_red / 100) *
            ((CORTES.luz[e] || 0.6) * corte(W, 'luz', m) +
              (CORTES.agua[rubro(e)] || (e === 'agua' ? 0 : 0.08)) * corte(W, 'agua', m) +
              (CORTES.gas[rubro(e)] || 0) * corte(W, 'gas', m))
      );
const sano = W => 1 + 3 * (1 - W.agua.q) + 1.5 * corte(W, 'agua') + 1.2 * corte(W, 'gas') * invierno(W); // agua mala o sin calefacción: más enfermos
const pedido = W => {
  let d = usa(W, 'gob', 0) + usa(W, 'igl', 0);
  for (const h of hogaresHabitados(W)) d += consumoDeServicio(W, W.a[h], 0);
  for (const f of [...firmas(W), ...BANKS]) if (!W.a[f].shut) d += usa(W, f, 0);
  return d * (1 + ((0.12 * W.r.s_est) / 100) * Math.abs(ondaAnual(cal(W.day).m, 0)));
};
const LLENO = FIJO.emb; // lo que entra en el embalse, en la misma medida que el consumo de un mes (cerca de 1.900)
const servU = W => (0.45 * casaU(W, 'luz')) / 0.85 + (0.22 * casaU(W, 'agua')) / 0.85 + 0.33 * casaU(W, 'gas');
function represa(W) {
  // una vez por semana: llueve, se genera, y lo que falta se compra afuera o se corta
  const z = talla(W),
    L = W.luz,
    k = 7 / 30.42,
    dem = Math.max(0.001, pedido(W) * k * andaHoy(W, 'luz')),
    m = cal(W.day).m,
    w = W.a.luz;
  if (L.rot) L.rot = Math.max(0, L.rot - 7);
  if (L.lin) L.lin = Math.max(0, L.lin - 7);
  L.emb = Math.min(
    1,
    L.emb +
      (((FIJO.llu * k * W.r.s_llu) / 100) *
        (1 + ((0.3 * W.r.s_est) / 100) * ondaAnual(m, 1)) *
        (0.75 + 0.5 * dice(W, 'llu')) *
        (W.shock.sequia ? 0.25 : 1)) /
        (LLENO * z)
  );
  const cap =
      Math.min(1.25, empleadosDe(W, 'luz').length ? 0.45 + (0.55 * trabajoEfectivo(W, 'luz')) / (1.7 * z) : 0.2) *
      2500 *
      z *
      k *
      (L.rot ? 0.4 : 1) *
      Math.min(1, L.emb / 0.3),
    agua = Math.max(0, L.emb - 0.04) * (LLENO * z),
    sobra = L.emb > 0.85 && !L.lin ? (L.emb - 0.85) * (LLENO * z) : 0,
    otra = dem * Math.min(1, cambiaTec(W, 'luz', 'genera') - 1) /* lo que sale de otra fuente, sin el río */,
    gen = Math.min(cap, agua, dem - otra + sobra);
  L.emb -= gen / (LLENO * z);
  let falta = Math.max(0, dem - otra - gen),
    comp = 0;
  if (falta > 0 && !L.lin) {
    const c = (falta * 0.9 * W.tc) / TC0;
    if (W.own.luz.gob > 0.5 && w.dep < c) pagaElEstado(W, 'luz', c - w.dep, 'Aporte a empresas públicas');
    const x = pay(W, 'luz', 'ext', reunePlata(W, 'luz', dolaresParaImportar(W, c)), 'Energía comprada afuera');
    W.imp += x;
    comp = c ? (falta * x) / c : 0;
  }
  falta -= comp;
  if (gen + otra > dem + 1e-9) {
    const y = pay(W, 'ext', 'luz', ((gen + otra - dem) * 0.35 * W.tc) / TC0, 'Venta de energía afuera');
    W.exp += y;
  }
  const c0 = L.cut,
    e0 = L.e0 === undefined ? 1 : L.e0;
  L.cut = falta / dem < 0.01 ? 0 : falta / dem;
  L.mc += L.cut;
  L.n++;
  L.imp = comp / dem;
  L.ps += (L.imp - L.ps) * 0.3;
  L.gen = (gen + otra) / k;
  L.dem = dem / k;
  L.e0 = L.emb;
  if (L.cut > 0.05 && c0 <= 0.05) news(W, 'luz', `Cortes de luz: falta el ${Math.round(L.cut * 100)}% de la electricidad.`, 'mal');
  if (c0 > 0.05 && L.cut <= 0.05) news(W, 'luz', 'Volvió la luz en todo el pueblo.', 'bien');
  if (L.emb < 0.25 && e0 >= 0.25) news(W, 'luz', 'El embalse bajó a un cuarto de su capacidad: hay que comprar energía afuera.', 'mal');
  // el agua sale del río: hace falta gente, luz, químicos y bombas que anden
  const G = W.agua,
    a = W.a.agua,
    q0 = G.q,
    g0 = G.cut;
  if (G.rot) G.rot = Math.max(0, G.rot - 7);
  if (G.suc) G.suc = Math.max(0, G.suc - 7);
  const n = empleadosDe(W, 'agua').length ? 0.4 + (0.6 * trabajoEfectivo(W, 'agua')) / (1.7 * z) : 0.3;
  G.cut = clamp(1 - 1.55 * Math.min(1, n) * (1 - 0.8 * L.cut) * (G.rot ? 0.5 : 1), 0, 1);
  G.q = clamp(
    1 - 0.5 * (1 - Math.min(1, W.ins)) - (a.dep < 60 * z ? 0.15 : 0) - (G.suc ? 0.3 : 0) - Math.max(0, 0.95 - a.maq) * 1.5,
    0.2,
    1
  );
  G.mc += G.cut;
  G.mq += G.q;
  G.n++;
  if (G.q < 0.8 && q0 >= 0.8) news(W, 'agua', 'El agua sale mal: se enferma más gente.', 'mal');
  if (G.q >= 0.9 && q0 < 0.9) news(W, 'agua', 'El agua volvió a salir bien.', 'bien');
  if (G.cut > 0.1 && g0 <= 0.1) news(W, 'agua', `Falta agua: llega el ${Math.round((1 - G.cut) * 100)}% de lo que se usa.`, 'mal');
}
function barco(W) {
  // el gas llega en contenedores por el puerto y se paga en dólares
  const G = W.gnl;
  if (G.nave > 0) {
    G.nave -= 30;
    news(W, 'gas', 'El barco con el gas no llegó este mes.', 'mal');
    return;
  }
  const u = (((0.26 * W.tc) / TC0) * W.r.wgn) / 100,
    q = Math.max(0, 1.7 * G.d * cold(W) - G.st),
    c = q * u;
  if (c < 1) {
    G.tra = 0;
    return;
  }
  const y = pay(W, 'gas', 'ext', reunePlata(W, 'gas', dolaresParaImportar(W, c)), 'Importación de gas licuado');
  W.imp += y;
  G.tra = y / u;
  G.st += G.tra;
  if (y < c * 0.6)
    news(
      W,
      'gas',
      W.a.gas.dep < 5 ? 'La empresa de gas no tuvo plata para llenar los tanques.' : 'No hubo dólares para traer todo el gas.',
      'mal'
    );
}
function cuentasU(W, HL) {
  // las tres facturas del mes
  const R = W.r,
    L = W.luz,
    G = W.agua,
    av = { luz: (1 - (L.n ? L.mc / L.n : 0)) * (1 - paro(W, 'luz')), agua: (1 - (G.n ? G.mc / G.n : 0)) * (1 - paro(W, 'agua')) },
    el = (f, a) => Math.pow(Math.max(0.05, casaU(W, f)) / encarecimiento(a), f === 'gas' ? FIJO.eGas : FIJO.eLuz);
  {
    let d = usa(W, 'gob', 2) + usa(W, 'igl', 2);
    for (const h of HL) d += consumoDeServicio(W, W.a[h], 2) * el('gas', W.a[h]);
    for (const f of [...firmas(W), ...BANKS]) if (!W.a[f].shut) d += usa(W, f, 2) * Math.pow(W.px.gas / subaDeSueldos(W, 'gas'), -0.3);
    const z = 1 - paro(W, 'gas'),
      r = Math.min(1, W.gnl.st / Math.max(0.001, d * z)),
      c0 = W.gnl.cut;
    W.gnl.d = d / cold(W);
    W.gnl.cut = r > 0.98 ? 0 : 1 - r;
    W.gnl.st = Math.max(0, W.gnl.st - d * z * r);
    av.gas = r * z;
    if (W.gnl.cut > 0.05 && c0 <= 0.05) news(W, 'gas', `No alcanza el gas: falta el ${Math.round(W.gnl.cut * 100)}%.`, 'mal');
  }
  L.per = 0;
  UTIL.forEach((f, i) => {
    const T = tarU(W, f),
      s0 = R['sub_' + f] / 100;
    for (const h of HL) {
      const a = W.a[h],
        s = a.sin ? 0 : s0,
        q = consumoDeServicio(W, a, i) * el(f, a) * av[f];
      if (a.sin && i === 0) {
        W.luz.per += q * T;
        continue;
      }
      if (a.sin && i === 1) {
        const y = pagaElEstado(W, f, q * T, NOMBRE_DEL_SERVICIO[f]);
        W.a[f].iva += (y * R.iva) / (100 + R.iva);
        continue;
      }
      const p = q * T * (a.sin ? FIJO.vGar : 1 - s),
        y = p > 0.01 ? vendeAlHogar(W, h, f, reunePlata(W, h, p), NOMBRE_DEL_SERVICIO[f]) : 0;
      if (s) pagaElEstado(W, f, q * T * s * (p > 0.01 ? y / p : 1), SUBSIDIO_DEL_SERVICIO[f]);
      if (f === 'luz') {
        a.sl = p > 1 && y < p * 0.5 ? (a.sl || 0) + 1 : 0;
        if (a.sl >= 3) a.net = false;
      }
    }
    for (const e of [...firmas(W), ...BANKS, 'igl']) {
      const z = W.a[e];
      if (e === f || z.shut) continue;
      const x = usa(W, e, i) * T * av[f],
        x1 = tieneCuentaPropia(z) ? Math.min(x, z.dep * 0.3) : x;
      if (x1 < 0.01) continue;
      const y = pay(W, e, f, x1, NOMBRE_DEL_SERVICIO[f]);
      W.a[f].iva += (y * R.iva) / (100 + R.iva);
    }
    const y = pagaElEstado(W, f, usa(W, 'gob', i) * T * av[f], NOMBRE_DEL_SERVICIO[f]);
    W.a[f].iva += (y * R.iva) / (100 + R.iva);
  });
  L.mv = 1 - av.luz;
  G.mv = 1 - av.agua;
  G.qv = G.n ? G.mq / G.n : 1;
  L.mc = L.n = G.mc = G.mq = G.n = 0;
}
const AJUSTES_POSIBLES = {
  goods: () => GOODS.map((g, i) => ['g' + i, g.n]),
  serv: () => Object.keys(DATOS_DE_EMPRESA).filter(f => DATOS_DE_EMPRESA[f].prod || f === 'gas' || f === 'luz')
}; // en qué se puede elegir
function movio(W, k, U0) {
  // qué cambió en un producto o servicio: precio, cantidad, lo que faltó y lo que vino de afuera. U0: el otro mundo; si no hay, tres meses antes
  const h = W.hist.at(-1),
    o = U0 && U0.hist.length ? U0.hist.at(-1) : W.hist[Math.max(0, W.hist.length - 4)];
  if (!h || !o || !h.sv || !o.sv) return null;
  const d = (x, y) => (y > 0.01 ? (x / y - 1) * 100 : 0);
  if (k[0] === 'g' && !isNaN(k.slice(1))) {
    const i = +k.slice(1);
    return {
      p: d(h.gp[i], o.gp[i]),
      q: d(h.gq[i], o.gq[i]),
      f: h.gmi ? h.gmi[i] : 0,
      m: h.gi[i] - o.gi[i],
      im: h.gq[i] > 1 ? (h.gi[i] / h.gq[i]) * 100 : 0
    };
  }
  const a = h.sv[k],
    b = o.sv[k];
  return a && b ? { p: d(a[0], b[0]), q: d(a[1], b[1]), f: a[2], fp: 1 } : null;
}
function falla(W, k) {
  // accidentes que se pueden provocar
  if (k === 'turbina') {
    W.luz.rot = 45;
    hurtFirm(W, 'luz', W.a.luz.costM * 0.4, 'Rotura de una turbina');
    news(W, 'luz', 'Se rompió una turbina: la represa genera menos de la mitad.', 'mal');
  } else if (k === 'linea') {
    W.luz.lin = 35;
    news(W, 'luz', 'Se cayó la línea que trae energía de afuera.', 'mal');
  } else if (k === 'bomba') {
    W.agua.rot = 35;
    hurtFirm(W, 'agua', W.a.agua.costM * 0.4, 'Rotura de una bomba');
    news(W, 'agua', 'Se rompió una bomba: llega la mitad del agua.', 'mal');
  } else if (k === 'rio') {
    W.agua.suc = 45;
    news(W, 'agua', 'El río viene contaminado y la planta no alcanza a limpiarlo.', 'mal');
  } else if (k === 'barco') {
    W.gnl.nave = 60;
    news(W, 'gas', 'El barco con el gas se demora dos meses.', 'mal');
  } else return false;
  return true;
}
// ───────── por precio o por cantidad ─────────
// 0: el precio no reacciona y lo que falta no se vende. 100: el precio se mueve hasta que alcanza. 50: un poco de cada cosa
const adj = (W, k) => (W.aj[k] === undefined ? 50 : W.aj[k]);
function setAdj(W, k, v) {
  if (v === 50) delete W.aj[k];
  else W.aj[k] = clamp(v, 0, 100);
  return true;
}

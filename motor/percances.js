/* Economía Espejo · Autos, seguros, siniestros y clima. */
'use strict';

// ───────── autos, seguros y siniestros ─────────
const fija = (W, k) => {
  let h = W.seed ^ 77;
  for (const c of k) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}; // un rasgo de cada hogar que no cambia
const autoAnda = a => !!a.dur.auto && !(a.da > 1); // tiene auto y anda
const COVER = ['Sin seguro', 'Contra terceros', 'Todo riesgo'];
function cover(W, a) {
  // qué seguro lleva el auto: lo que se eligió a mano, o lo que decide según su bolsillo y el control
  if (!a.dur.auto || !hay(W, PAPEL.seguros)) return 0;
  if (a.cb !== undefined && a.cb !== null) return a.cb;
  const u = fija(W, 'seg' + a.id),
    f = a.fijo || 400;
  return a.dep > f * (2.2 + 2.6 * u) ? 2 : u * 100 < W.r.sob || (a.dep > f && a.cov > 0.95) ? 1 : 0;
}
const tarifa = W => ((W.px[PAPEL.seguros] * W.r.tar) / 100) * (W.a[PAPEL.seguros].tar || 1);
const carQ = (W, a) => (W.a[PAPEL.seguros].shut ? 0 : [0, 12, 28][cover(W, a)] * tarifa(W));
const homeS = (W, a) =>
  a.ch !== undefined && a.ch !== null
    ? !!a.ch
    : a.prop === a.id && !!a.np && !a.lot && (a.hipo > 1 || a.dep > (a.fijo || 400) * (1.4 + 2 * fija(W, 'cas' + a.id)));
const homeQ = (W, a) => (W.a[PAPEL.seguros].shut || !homeS(W, a) ? 0 : 8 * (KAS[a.niv] || 1) * tarifa(W));
function claim(W, id, x, why) {
  // paga lo que puede; lo que no llega a cubrir queda en espera
  const A = W.a[PAPEL.seguros];
  if (A.shut || !(x > 0.5)) return 0;
  const r = pay(W, 'ext', PAPEL.seguros, (x * W.r.rea) / 100, 'Reaseguro cobrado');
  W.exp += r;
  const y = pay(W, PAPEL.seguros, id, reunePlata(W, PAPEL.seguros, x), 'Siniestro pagado', why);
  A.sq = (A.sq || 0) + y - r;
  if (y < x - 1) {
    if (!W.pend.length)
      news(W, PAPEL.seguros, 'A la Aseguradora no le alcanza la plata para pagar todos los siniestros: quedan reclamos en espera.', 'mal');
    W.pend.push({ h: id, x: x - y, w: why });
  }
  return y;
}
function insure(W) {
  // el día del vencimiento de las pólizas
  const A = W.a[PAPEL.seguros];
  let q = 0;
  if (A.shut) {
    for (const h of hogaresHabitados(W)) {
      const a = W.a[h];
      if (a.dur.auto) pay(W, h, 'gob', Math.min(reglaPara(W, 'pat', h) * W.gIdx, a.dep * 0.2), 'Patente del auto');
    }
    return;
  }
  /* sin aseguradora no hay pólizas, pero la patente se paga igual */ for (const f of [...firmas(W), ...BANKS]) {
    const a = W.a[f];
    if (a.shut || f === PAPEL.seguros) continue;
    a.asg = !tieneCuentaPropia(a) || a.dep > a.costM * 0.15;
    if (!a.asg) continue;
    const x =
        (((0.0045 + (FALLAS_DE_MAS[f] || 0)) * (tieneCuentaPropia(a) ? a.costM : 6000) + 0.02 * sum(empleadosDe(W, f).map(p => p.w))) *
          (W.a[PAPEL.seguros].tar || 1) *
          W.r.tar) /
        100,
      y = pay(W, f, PAPEL.seguros, tieneCuentaPropia(a) ? Math.min(x, a.dep * 0.2) : x, 'Seguros de la empresa');
    A.iva += (y * W.r.iva) / (100 + W.r.iva);
    q += y;
  }
  for (const h of hogaresHabitados(W)) {
    const a = W.a[h],
      x = poliza(W, a);
    if (x) q += vendeAlHogar(W, h, PAPEL.seguros, Math.min(x, a.dep * 0.3), 'Seguros del hogar y del auto');
    if (a.dur.auto) pay(W, h, 'gob', Math.min(reglaPara(W, 'pat', h) * W.gIdx, a.dep * 0.2), 'Patente del auto');
  }
  A.pq = (A.pq || 0) * 0.94 + q;
  A.sm = (A.sm || 0) * 0.94 + (A.sq || 0);
  A.sqm = (A.sqm || 0) * 0.6 + 0.4 * (A.sq || 0);
  A.sq = 0;
  const c = pay(W, PAPEL.seguros, 'ext', dolaresDisponibles(W, Math.min(((q * W.r.rea) / 100) * 0.8, A.dep)), 'Reaseguro pagado');
  W.imp += c;
  {
    const g = 1.35 * sum(empleadosDe(W, PAPEL.seguros).map(p => p.w)) + A.sm * 0.06,
      need =
        ((1.15 * g) / 0.85 / Math.max(1, q / (1 + W.r.iva / 100))) * clamp(1 + 0.04 * (4 - (A.dep - A.iva) / Math.max(1, g)), 0.85, 1.3);
    A.tar = clamp((A.tar || 1) * (1 + 0.12 * clamp(need - 1, -0.4, 1)), 0.6, 3);
  } // cubre sus gastos, el promedio de siniestros y repone reservas
  while (W.pend.length && A.dep > A.costM) {
    const p = W.pend[0],
      y = W.a[p.h].shut ? p.x : pay(W, PAPEL.seguros, p.h, Math.min(p.x, A.dep - A.costM), 'Siniestro pagado', p.w);
    p.x -= y;
    if (p.x > 1) break;
    W.pend.shift();
  }
}
function mend(W) {
  // arreglos pendientes: cada uno paga lo que puede
  for (const h of hogaresHabitados(W)) {
    const a = W.a[h];
    for (const [k, w] of [
      ['da', 'Arreglo del auto'],
      ['dc', 'Arreglo de la casa dañada']
    ]) {
      if (!(a[k] > 1)) {
        a[k] = 0;
        continue;
      }
      if (k === 'da' && !a.dur.auto) {
        a.da = 0;
        continue;
      }
      const o = k === 'dc' && a.prop !== h && a.prop ? a.prop : h,
        O = W.a[o],
        x = o === 'gob' ? a[k] : O.shut ? 0 : Math.min(a[k], Math.max(0, O.dep - 0.25 * (O.fijo || O.costM || 400))),
        t = k === 'da' ? PAPEL.taller : contractor(W, h);
      if (W.a[t].shut) continue;
      a[k] -=
        o === 'gob'
          ? pagaElEstado(W, t, x, w, a.n)
          : (y => {
              W.cons += y;
              W.a[t].iva += (y * W.r.iva) / (100 + W.r.iva);
              return y;
            })(pay(W, o, t, x, w, a.n));
    }
  }
}
function hurtCar(W, h, x, own) {
  const a = W.a[h];
  if (!a.dur.auto) return 0;
  a.da = (a.da || 0) + x;
  if (own && cover(W, a) === 2) claim(W, h, x * 0.92, 'Auto de ' + a.n);
  return x;
} // la franquicia queda a cargo del dueño
function hurtHome(W, h, x) {
  const a = W.a[h];
  if (a.lot) return 0;
  a.dc = (a.dc || 0) + x;
  if (homeS(W, a)) claim(W, h, x * 0.92, 'Casa de ' + a.n);
  return x;
}
function hurtFirm(W, f, x, why) {
  const a = W.a[f];
  if (a.shut) return 0;
  if (a.asg !== false && f !== PAPEL.seguros) claim(W, f, x * 0.85, why || a.n);
  const y = pay(W, f, winner(W), reunePlata(W, f, x), 'Arreglos por daños', why);
  a.maq = Math.max(0.6, a.maq * (1 - (0.5 * (x - y)) / Math.max(1, a.costM)));
  return x;
}
const usedP = (W, a) => ((durP(W, 'auto') * 0.75 * (a.dur.auto || 0)) / DUR.auto[2]) * (a.da > 1 ? 0.6 : 1);
function sellCar(W, h) {
  // a otro hogar del pueblo que no tenga y pueda pagarlo al contado
  const a = W.a[h],
    p = usedP(W, a);
  if (!a.dur.auto) return false;
  const l = hogaresHabitados(W)
    .filter(
      g => g !== h && !W.a[g].dur.auto && W.a[g].dep > p + (W.a[g].fijo || 400) * 0.8 && deCasa(W, g).some(q => q.age >= 18 && q.age < 80)
    )
    .sort((x, y) => W.a[y].dep - W.a[x].dep);
  if (!l.length) return false;
  const b = l[0];
  pay(W, b, h, p, 'Venta de un auto usado');
  Object.assign(W.a[b].dur, { auto: a.dur.auto });
  W.a[b].da = a.da || 0;
  delete a.dur.auto;
  a.da = 0;
  a.cb = null;
  news(W, h, `${a.n} le vendió el auto usado a ${W.a[b].n}.`, 'regla');
  return true;
}
function crash(W, h, s) {
  // s: 0 un raspón … 1 destrucción total
  const a = W.a[h];
  if (!autoAnda(a)) return false;
  const v = durP(W, 'auto'),
    c = cover(W, a),
    l = hogaresHabitados(W).filter(g => g !== h && autoAnda(W.a[g])),
    o = l.length && dice(W, 'choca' + h) < 0.55 ? l[Math.floor(dice(W, 'conq' + h) * l.length * 0.999)] : null;
  let t = `${a.n} chocó ${o ? 'con el auto de ' + W.a[o].n : 'en la calle'}`;
  if (s > 0.95) {
    const x = usedP(W, a) / 0.75;
    delete a.dur.auto;
    a.da = 0;
    if (c === 2) claim(W, h, x, 'Destrucción total');
    t += ' y el auto quedó destruido';
  } else hurtCar(W, h, v * (0.05 + 0.45 * s * s), 1);
  if (o) {
    const x = v * (0.04 + 0.3 * s * s);
    hurtCar(W, o, x);
    if (c) claim(W, o, x, 'Daño a terceros');
    else pay(W, h, o, reunePlata(W, h, x), 'Daños del choque');
  }
  if (s > 0.7) {
    const q = deCasa(W, h).filter(p => p.age >= 18 && !p.away),
      p = q[Math.floor(dice(W, 'mane' + h) * q.length * 0.999)];
    if (p) {
      p.sick = Math.round(20 + 90 * s);
      p.acc = 1;
      if (s > 0.8) treatment(W, p, 1);
      t += `; ${p.n} quedó con heridas`;
    }
  }
  news(W, h, t + (c === 2 ? '. Tenía todo riesgo.' : c ? '. Tenía seguro contra terceros.' : '. No tenía seguro.'), 'mal');
  return true;
}
function stolen(W, h) {
  const a = W.a[h];
  if (!a.dur.auto) return false;
  const x = usedP(W, a) / 0.75,
    c = cover(W, a);
  delete a.dur.auto;
  a.da = 0;
  if (c === 2) claim(W, h, x, 'Robo del auto');
  news(W, h, `Le robaron el auto a ${a.n}${c === 2 ? '; lo cubre el seguro' : ' y no lo cubre ningún seguro'}.`, 'mal');
  return true;
}
function mishaps(W) {
  // percances del mes
  const pol = W.p.filter(p => p.job === 'gob' && place(p) === PAPEL.comisaria && !p.sick && !p.leave && !p.vac).length;
  for (const h of hogaresHabitados(W)) {
    const a = W.a[h];
    if (autoAnda(a) && dice(W, 'cho' + h) < ((0.014 / Math.sqrt(W.infra)) * W.r.s_cho) / 100) crash(W, h, dice(W, 'gol' + h));
    if (a.dur.auto && dice(W, 'rob' + h) < (0.0035 * (pol ? 1 / Math.sqrt(pol) : 2.2) * W.r.s_rob) / 100) stolen(W, h);
    if (dice(W, 'inc' + h) < (0.004 * W.r.s_sin) / 100) {
      const x = costoDeObra(W) * (0.008 + 0.07 * Math.pow(dice(W, 'gra' + h), 2));
      hurtHome(W, h, x);
      news(
        W,
        h,
        `${dice(W, 'cual' + h) < 0.5 ? 'Hubo un principio de incendio' : 'Se rompió un caño'} en la casa de ${a.s || a.n}: arreglarla cuesta $${plataAbreviada(Math.round(x))}.`,
        'mal'
      );
    }
    if (autoAnda(a) && a.cov < 0.92 && a.dep < 0.15 * (a.fijo || 400)) sellCar(W, h);
  }
  for (const f of firmas(W))
    if (!W.a[f].shut && dice(W, 'inf' + f) < (0.008 * W.r.s_sin) / 100) {
      const x = W.a[f].costM * (0.05 + 0.3 * Math.pow(dice(W, 'grf' + f), 2));
      hurtFirm(W, f, x, 'Incendio o rotura');
      news(W, f, `Un incendio dañó ${W.a[f].n}: arreglar cuesta $${plataAbreviada(Math.round(x))}.`, 'mal');
    }
  if (W.r.cli) {
    const u = dice(W, 'cielo');
    if (u < W.r.cli / 12) weather(W, SKY0[Math.floor(dice(W, 'tipo') * 3.999)]);
  }
}
// ───────── clima ─────────
const SKY = {
    granizo: ['Granizo', 'Rompe cultivos, techos y autos'],
    helada: ['Helada', 'Quema verdura y fruta, y hay que calefaccionar más'],
    inundacion: ['Inundación', 'Crece el río: casas de la costa, calles, puerto y animales'],
    tormenta: ['Tormenta fuerte', 'Vuela techos, corta internet y daña calles'],
    sequia: ['Sequía', 'El campo rinde 60% menos durante 3 meses']
  },
  SKY0 = ['granizo', 'helada', 'inundacion', 'tormenta'],
  SHORE = ['h30', 'h31', 'h32', 'h41', 'h20', 'h21', 'h22', 'h29', 'h39', 'h40'];
function weather(W, k, lot) {
  // lot: solo ese lote del campo
  if (!SKY[k]) return false;
  const n = id => PLOTS.filter(e => e === id).length,
    one = lot !== undefined && lot !== null && k !== 'inundacion' && k !== 'tormenta',
    L = { d: W.day, k, one, lot, campo: 0, casas: 0, autos: 0, emp: 0, cub: 0 },
    s0 = W.a[PAPEL.seguros].sq || 0;
  if (k === 'sequia') {
    W.shock.sequia = 90;
    news(W, PAPEL.cooperativa, 'Sequía: el campo rinde 60% menos por tres meses.', 'mal');
    W.sky = L;
    return true;
  }
  const hit = CLIMA[k];
  for (const f in hit) {
    if (one && PLOTS[lot] !== f) continue;
    const x = hit[f] * (one ? 1.6 / Math.max(1, n(f)) : 1),
      v = x * W.yl[f] * (W.a[f].rev || 0) * 1.6;
    W.yl[f] *= 1 - x;
    L.campo += v;
    if (W.a[f].asg !== false) claim(W, f, v * 0.6, 'Cosecha perdida por ' + SKY[k][0].toLowerCase());
  }
  if (!one) {
    const P = {
      granizo: [0.35, 0.005, 0.012, 0.55, 0.1],
      helada: [0, 0, 0, 0, 0],
      inundacion: [0.6, 0.025, 0.05, 0.3, 0.2],
      tormenta: [0.3, 0.005, 0.02, 0.2, 0.12]
    }[k];
    for (const h of hogaresHabitados(W)) {
      if (k === 'inundacion' && !SHORE.includes(h)) continue;
      if (dice(W, 'techo' + h) < P[0]) L.casas += hurtHome(W, h, costoDeObra(W) * (P[1] + P[2] * dice(W, 'cu' + h)));
      if (dice(W, 'chapa' + h) < P[3]) L.autos += hurtCar(W, h, durP(W, 'auto') * (0.03 + P[4] * dice(W, 'ch' + h)), 1);
    }
    if (k === 'inundacion') {
      W.luz.emb = Math.min(1, W.luz.emb + 0.3);
      W.agua.suc = Math.max(W.agua.suc, 21);
      L.emp += hurtFirm(W, 'agua', W.a.agua.costM * 0.2, 'Inundación');
      W.infra *= 0.92;
      for (const f of INUNDA) L.emp += hurtFirm(W, f, W.a[f].costM * 0.18, 'Inundación');
      for (const f of DELCAMPO) W.herd[f] *= 0.94;
    }
    if (k === 'tormenta') {
      W.luz.lin = Math.max(W.luz.lin, 10);
      W.infra *= 0.97;
      L.emp += hurtFirm(W, PAPEL.telefonia, W.a[PAPEL.telefonia].costM * 0.25, 'Tormenta');
      for (const h of hogaresHabitados(W)) if (dice(W, 'red' + h) < 0.5) W.a[h].net = false;
    }
    if (k === 'granizo') for (const f of GRANIZA) L.emp += hurtFirm(W, f, W.a[f].costM * 0.05, 'Granizo');
    if (k === 'helada') W.shock.helada = 25;
  }
  L.cub = (W.a[PAPEL.seguros].sq || 0) - s0;
  W.sky = L;
  news(
    W,
    PAPEL.cooperativa,
    `${SKY[k][0]}${one ? ' sobre el lote ' + (lot + 1) : ' en todo el pueblo'}: pérdidas por $${plataAbreviada(Math.round(L.campo + L.casas + L.autos + L.emp))}.`,
    'mal'
  );
  return true;
}

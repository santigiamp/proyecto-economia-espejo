/* Economía Espejo · Construir, comprar, alquilar. */
'use strict';

// ───────── viviendas ─────────
const CHICA = 0.6; // la casa chica de un hijo, contra una común
const valorDeCasa = (W, h) => W.hp * (KAS[W.a[h].niv] || 1) * (W.a[h].chi ? CHICA : 1) * (W.bar.cal < 2 && BARRIO.includes(h) ? 0.92 : 1);
const costoDeObra = W => (HOUSE * W.px[winner(W)]) / 1; // lo que sale construir hoy una casa común
const terrenosVacios = W => hogares(W).filter(h => W.a[h].lot === 1 && !W.a[h].obr); // terrenos donde todavía no hay nada
const casasLibres = W => hogares(W).filter(h => !W.a[h].np && !W.a[h].lot && h !== 'h19');
const paraQuien = W => casasLibres(W).filter(h => W.a[h].niv !== 'country'); // adonde puede mudarse quien recién empieza
function urbaniza(W) {
  // el Estado lleva luz, agua, gas y cloacas, abre calles y entrega la escritura a quien vive ahí
  const l = hogares(W).filter(h => W.a[h].sin);
  if (!l.length || l.some(h => W.a[h].urb)) return false;
  for (const h of l) W.a[h].urb = 12;
  news(W, 'gob', 'Empieza la urbanización de la villa: un año de obras.', 'bien');
  return true;
}
function mortgage(W, h, x) {
  // el banco crea la plata y la deuda queda atada a la casa
  const a = W.a[h],
    b = W.a[a.bank],
    th = reglaPara(W, 'thi', a.bank),
    cr = reglaPara(W, 'cre', a.bank) / 100;
  if (
    W.r.tru ||
    W.r.cor ||
    W.fear > 0.3 ||
    cr < 0.3 ||
    th < W.r.tasa * 0.6 + 1 ||
    liquidezDelBanco(b) < 0.5 ||
    cupoDeCredito(W, a.bank) < x ||
    patrimonioFinanciero(W, a.bank) / Math.max(1, b.loans + b.bonos + x) < 0.08
  )
    return 0;
  const q = Math.max(26, x / 180);
  if (x * tasaMensual(th) + q + a.loan * 0.1 > 0.3 * a.y) return 0;
  a.hipo += x;
  a.hq = Math.max(a.hq || 26, q);
  a.dep += x;
  b.loans += x;
  b.deps += x;
  W.newCred += x;
  if (W.log) {
    const t = { d: W.day, f: a.bank, t: h, x, k: 'Crédito para vivienda' };
    W.tx.push(t);
    W.ev.push(t);
  }
  return x;
}
function buyHome(W, id, who) {
  // compra de una casa: la que alquila, o una vacía para alquilarla
  const c = W.a[id],
    a = W.a[who],
    P = valorDeCasa(W, id),
    o = c.prop;
  if (
    W.pro.reg === 'nada' ||
    (W.pro.reg !== 'priv' && id !== who) ||
    !c ||
    !a ||
    c.lot ||
    o === who ||
    a.k !== 'hogar' ||
    !a.np ||
    (c.np && c.prop === id)
  )
    return false;
  const keep = 0.8 * (a.fijo || 400),
    miss = P * 1.03 + keep - a.dep;
  if (miss > 0 && (id !== who || miss > 0.8 * P || !mortgage(W, who, miss))) return false;
  pay(W, who, o, P, 'Compra de casa');
  pay(W, who, PAPEL.inmobiliaria, Math.min(P * 0.03, a.dep), 'Comisión inmobiliaria');
  c.prop = who;
  if (c.np) c.alq = id === who ? null : who;
  if (id === who) {
    c.owe = 0;
    c.dueno = 1;
  }
  W.hs++;
  news(
    W,
    who,
    `${a.n} compró ${id === who ? 'la casa que alquilaba' : c.np ? 'la casa donde vive ' + c.n : 'una casa para alquilar'} por $${plataAbreviada(Math.round(P))}.`,
    'bien'
  );
  return true;
}
function startHome(W, id, who, fin, para) {
  // empieza una obra en un terreno libre
  const c = W.a[id],
    a = W.a[who];
  if (!c || c.lot !== 1 || c.obr || !a || (who !== 'gob' && (W.pro.reg === 'nada' || (W.pro.reg !== 'priv' && !fin)))) return false;
  const l = plote(W, c);
  if (who !== 'gob' && (a.dep || 0) < l + (costoDeObra(W) / 6) * (para === undefined ? 1 : CHICA)) return false;
  if (who !== c.prop)
    (who === 'gob' ? (w, f, t, ...z) => pagaElEstado(w, t, ...z) : pay)(
      W,
      who,
      c.prop,
      l,
      c.prop === 'gob' ? 'Venta de tierra fiscal' : 'Compra de tierra',
      'terreno para una casa'
    );
  c.prop = who;
  c.obr = { who, left: 14, f: winner(W), fin: fin ? 1 : 0, para };
  c.n = 'Obra en construcción';
  news(
    W,
    c.obr.f,
    `${W.a[c.obr.f].n} empieza una casa ${fin ? 'de fin de semana ' : ''}para ${para === undefined ? (who === 'gob' ? 'el Gobierno, que la va a alquilar a mitad de precio' : a.n) : `${(W.p.find(p => p.id === para) || a).n}, que hasta ahora vive en ${a.n}`}.`,
    'bien'
  );
  return true;
}
function works(W) {
  // avance de las obras: se paga por mes y, si no hay plata o no hay constructora, se frena
  for (const h of hogares(W)) {
    const c = W.a[h];
    if (!c.urb) continue;
    const f = winner(W);
    if (!trabajanHoy(W, f).length) continue;
    pagaElEstado(W, f, ((HOUSE * FIJO.vUrb) / 12) * W.px[f], 'Obra pública', 'urbanización de la villa');
    if (--c.urb > 0) continue;
    delete c.urb;
    c.sin = 0;
    c.niv = 'bajo';
    c.am = 0.6;
    c.prop = W.pro.reg === 'nada' ? 'gob' : c.np ? h : 'gob';
    if (!hogares(W).some(k => W.a[k].sin)) news(W, 'gob', 'Terminó la urbanización: la villa tiene luz, agua, gas y escrituras.', 'bien');
  }
  for (const h of hogares(W)) {
    const c = W.a[h],
      o = c.obr;
    if (!o) continue;
    let a = W.a[o.who];
    if (a.k === 'hogar' && !a.np) {
      o.who = c.prop = 'gob';
      a = W.a.gob;
    }
    if (W.a[o.f].shut || !trabajanHoy(W, o.f).length) o.f = winner(W);
    if (!trabajanHoy(W, o.f).length) continue;
    const xc = (HOUSE / 14) * W.px[o.f] * (o.fin ? 0.6 : o.para !== undefined ? CHICA : 1),
      x = xc * Math.min(1, o.left);
    let av = 1;
    /* la obra avanza lo que se pagó */ if (o.who === 'gob') pagaElEstado(W, o.f, x, 'Construcción de viviendas');
    else if (reunePlata(W, o.who, x) < x * 0.98) {
      if (!o.st) news(W, o.who, `Se frenó la obra de ${a.n}: no llega a pagarla.`, 'mal');
      o.st = 1;
      continue;
    } else
      av =
        (pay(W, o.who, o.f, Math.min(x, Math.max(0, a.dep)), 'Construcción de viviendas') / x) *
        Math.min(1, o.left); /* si juntó casi toda la cuota, paga lo que tiene y la obra avanza esa parte */
    o.st = 0;
    o.left -= av;
    if (o.left * xc <= 0.005) {
      /* lo que falta es menos que el pago más chico que existe: la casa está paga */ delete c.obr;
      c.lot = o.fin ? 2 : 0;
      c.n = o.fin ? 'Casa de fin de semana' : 'Casa vacía';
      c.s = '';
      if (o.who === 'gob') c.pub = 1;
      c.chi = o.para !== undefined ? 1 : 0;
      W.built++;
      const hj = sinCasa(W).find(p => p.id === o.para);
      news(
        W,
        o.f,
        `${W.a[o.f].n} terminó una casa ${o.fin ? 'de fin de semana' : 'nueva'} para ${o.who === 'gob' ? 'el Gobierno' : a.n}.`,
        'bien'
      );
      if (hj && hj.h === o.who) arrive(W, h, [hj, ...sinCasa(W).filter(p => p.h !== hj.h)]);
    }
  }
}
const yieldH = W => (12 * W.r.alq * W.alqIdx * 0.8) / Math.max(W.hp, costoDeObra(W)); // lo que rinde por año una casa alquilada, sobre lo que cuesta
function housing(W) {
  // una vez por mes: precio, compras y obras nuevas
  const em = casasLibres(W).length,
    rn = (W.r.alq * W.alqIdx * 12 * 0.8) / (W.r.tasa * 0.0023 + 0.023),
    t = Math.sqrt(1.15 * costoDeObra(W) * clamp(rn, 1000, 1e9)) * clamp(1.12 - 0.06 * em, 0.8, 1.12);
  W.hp += (t - W.hp) * 0.06;
  const HL = hogaresHabitados(W).filter(h => h !== 'h19');
  for (const h of HL)
    if (
      W.a[h].alq &&
      W.a[W.a[h].prop].k !== 'gob' &&
      dice(W, 'casa' + h) < 0.12 &&
      (W.a[W.a[h].prop].k !== 'hogar' || dice(W, 'vende' + h) < 0.3)
    )
      buyHome(W, h, h);
  const y = yieldH(W),
    R0 = tasaDeposito(W) * 12,
    rich = HL.filter(h => W.a[h].dep > 1.6 * W.hp && reglaPara(W, 'expe', h) > -40).sort((p, q) => W.a[q].dep - W.a[p].dep)[0];
  if (rich && y > (R0 + 0.04) * 0.385) {
    const v = casasLibres(W).filter(h => W.a[h].prop === PAPEL.inmobiliaria);
    if (v.length && dice(W, 'inversor') < 0.15) buyHome(W, v[0], rich);
    else if (
      em <= 2 &&
      hogares(W).filter(h => W.a[h].obr).length < 1 + Math.min(2, Math.floor(sinCasa(W).length / 8)) &&
      W.hp > costoDeObra(W) * 1.02 &&
      dice(W, 'obra') < 0.2
    ) {
      const l = terrenosVacios(W)[0];
      if (l) startHome(W, l, rich);
    }
  }
  const fs = HL.find(
    h =>
      W.a[h].dep > 0.7 * costoDeObra(W) + 0.15 * W.hp + 2.5 * (W.a[h].fijo || 400) &&
      reglaPara(W, 'expe', h) > -20 &&
      !hogares(W).some(k => W.a[k].prop === h && (W.a[k].lot === 2 || W.a[k].obr)) &&
      dice(W, 'finde' + h) < (W.r.s_fin / 100) * 0.05
  );
  if (fs) {
    const l = terrenosVacios(W).pop();
    if (l) startHome(W, l, fs, 1);
  }
  for (const h of hogares(W)) {
    const c = W.a[h],
      a = W.a[c.prop];
    if (c.lot === 2 && a && a.k === 'hogar' && a.np) {
      const f = contractor(W, h);
      W.cons += pay(W, c.prop, f, Math.min(0.0015 * W.hp, a.dep * 0.1), 'Arreglos de la casa');
    }
  }
  W.vv = (W.vv || 0) + W.r.viv / 12;
  if (W.vv >= 1) {
    const l = terrenosVacios(W).find(h => W.a[h].prop === 'gob') || terrenosVacios(W)[0];
    if (l) startHome(W, l, 'gob');
    W.vv -= 1;
  }
}

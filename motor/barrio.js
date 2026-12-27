/* Economía Espejo · El barrio nuevo: quién abre terrenos cuando faltan, quién asfalta la calle y cómo una familia le hace la casa a un hijo.
   Nada aparece solo: cada terreno, cada cuadra y cada casa tienen a alguien que los encargó, a alguien que los pagó y una constructora que los hizo. */
'use strict';

const BARRIO = ['h53', 'h54', 'h55', 'h56', 'h57', 'h58', 'h59', 'h60', 'h61', 'h62', 'h63', 'h64']; // campo hasta que alguien lo abre, de a cuatro terrenos
const BAR0 = () => ({ k: 0, ob: null, cal: 0, rec: 0, pav: null, pide: 0 }); // k: tandas abiertas; cal: 0 no hay calle, 1 de tierra, 2 de asfalto; rec: meses de reclamo; pide: meses sin terrenos
const sinCasa = W => {
  const n = {};
  for (const p of W.p) if (p.age >= 18) n[p.h] = (n[p.h] || 0) + 1;
  return W.p.filter(p => p.age >= 22 && p.age <= 40 && p.job && p.job !== 'igl' && p.par === undefined && !p.fijo && n[p.h] >= 3);
}; // jóvenes con trabajo que siguen en la casa de los padres
const enBarrio = W => BARRIO.filter(h => W.a[h].np);
const valeLoteo = W => 4 * HOUSE * FIJO.vUrb * W.px[winner(W)],
  valeAsfalto = W => HOUSE * FIJO.vAsf * W.px[winner(W)];
const plote = (W, c) => (c.prop === 'gob' ? 0.15 : 0.3) * W.hp; // un terreno con servicios: el del Estado sale la mitad que el de un privado
const campoB = W => 0.1 * W.land.p; // la tierra pelada para cuatro terrenos y su calle, a precio de campo: un décimo de un lote
const rindeLoteo = W => (4 * 0.3 * W.hp) / (valeLoteo(W) + campoB(W));
const parteB = W => (campoB(W) + valeLoteo(W)) / 4;
function sociosB(W) {
  // quiénes podrían abrir un barrio con su plata: cada uno pone una parte y se queda con un terreno para vender. Puede ser uno solo o hasta cuatro
  const x = parteB(W) * 1.1,
    C = [
      ...firmas(W)
        .filter(f => !W.a[f].shut && !W.pro.wk[f])
        .map(f => [f, W.a[f].dep - 0.5 * (W.a[f].costM || 0)]),
      ...hogaresHabitados(W)
        .filter(h => h !== 'h19' && h !== FIJA && reglaPara(W, 'expe', h) > -40)
        .map(h => [h, W.a[h].dep - 4 * (W.a[h].fijo || 400)])
    ],
    L = [];
  for (let k = 0; k < 4; k++) {
    const c = C.sort((p, q) => q[1] - p[1])[0];
    if (!c || c[1] < x) return null;
    c[1] -= x;
    L.push(c[0]);
  }
  return L;
}
const gana2 = W => {
  const l = ofertasDeObra(W);
  return l[1]
    ? `Se presentaron las dos constructoras y ganó ${W.a[l[0][0]].n}, que pidió ${Math.max(1, Math.round((l[1][1] / l[0][1] - 1) * 100))}% menos.`
    : l[0]
      ? `Se presentó solo ${W.a[l[0][0]].n}.`
      : '';
};
const nomL = (W, L) => {
  const n = [...new Set(L)].map(x => W.a[x].n);
  return n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + ' y ' + n.at(-1);
};
function loteo(W, L) {
  // empieza a abrir cuatro terrenos: calle de tierra, luz, agua, gas y cloacas. L: los cuatro dueños, o nada si lo hace el Gobierno
  const B = W.bar;
  if (B.k >= 3 || B.ob || !ofertasDeObra(W).length) return false;
  if (L) {
    if (W.pro.reg !== 'priv') return false;
    for (const o of L) pay(W, o, 'gob', campoB(W) / 4, 'Compra de tierra', 'tierra para un barrio nuevo');
  }
  B.ob = { who: L || Array(4).fill('gob'), left: 4, f: winner(W) };
  B.pide = 0;
  const u = L && new Set(L).size;
  news(
    W,
    L ? L[0] : 'gob',
    L
      ? `${nomL(W, L)} ${u > 1 ? 'se asociaron y compraron' : 'compró'} tierra sobre la ruta para abrir un barrio y vender los terrenos.`
      : `El Gobierno licitó un barrio nuevo sobre la ruta. ${gana2(W)}`,
    'regla'
  );
  return true;
}
function asfalta(W, L) {
  // L: casas que lo pagan entre todas, en doce cuotas, o nada si lo paga el Gobierno
  const B = W.bar;
  if (B.cal !== 1 || B.pav || !ofertasDeObra(W).length || (L && !L.length)) return false;
  const f = winner(W),
    n = L ? enBarrio(W).length - L.length : 0;
  if (L)
    news(
      W,
      f,
      `${L.length} familias del barrio nuevo se pusieron de acuerdo y pagan el asfalto de la calle en doce cuotas.${n > 0 ? ` ${n === 1 ? 'Una no pone, pero la va' : n + ' no ponen, pero la van'} a usar igual.` : ''}`,
      'bien'
    );
  else news(W, 'gob', `El Gobierno licitó el asfalto del barrio nuevo. ${gana2(W)}`, 'regla');
  B.pav = { L: L || null, f, x: valeAsfalto(W), va: 0, c: L ? 12 : 2 };
  return true;
}
function vecinos(W) {
  // quiénes ponen: a quien le entra la cuota y no es de guardarse todo. Si se bajan muchos, a cada uno le toca más y puede que no salga
  let L = enBarrio(W).filter(h => reglaPara(W, 'expe', h) > -40 && dice(W, 'pone' + h) < 0.8);
  const x = valeAsfalto(W) / 12;
  for (;;) {
    const q = L.filter(h => x / L.length < 0.12 * W.a[h].y && W.a[h].dep > (x / L.length) * 2);
    if (q.length === L.length) break;
    L = q;
  }
  return L.length >= 3 && L.length * 2 >= enBarrio(W).length ? L : null;
}
function barrioMes(W) {
  // una vez por mes: obras en marcha, reclamos y quién se anima
  const B = W.bar,
    R = W.r;
  if (B.ob) {
    const o = B.ob,
      x = valeLoteo(W) / 16;
    o.who = o.who.map(w => (w !== 'gob' && (W.a[w].shut || (W.a[w].k === 'hogar' && !W.a[w].np)) ? 'gob' : w));
    if (!trabajanHoy(W, o.f).length) o.f = winner(W);
    const va = trabajanHoy(W, o.f).length > 0 && o.who.every(w => w === 'gob' || reunePlata(W, w, x) >= x * 0.98);
    if (va) {
      for (const w of o.who)
        if (w === 'gob') pagaElEstado(W, o.f, x, 'Obra pública', 'barrio nuevo');
        else pay(W, w, o.f, x, W.a[w].k === 'hogar' ? 'Construcción de viviendas' : 'Obras en la empresa', 'barrio nuevo');
    }
    if (va && --o.left <= 0) {
      BARRIO.slice(B.k * 4, B.k * 4 + 4).forEach((h, i) => {
        W.a[h].lot = 1;
        W.a[h].prop = o.who[i];
      });
      B.k++;
      B.cal = B.cal || 1;
      B.ob = null;
      news(
        W,
        o.who[0],
        `Ya hay cuatro terrenos nuevos sobre la ruta, con luz, agua, gas y cloacas${B.cal === 1 ? '. La calle es de tierra' : ''}.`,
        'bien'
      );
    }
  }
  if (B.pav) {
    const v = B.pav;
    if (!trabajanHoy(W, v.f).length) v.f = winner(W);
    if (trabajanHoy(W, v.f).length) {
      if (!v.L) {
        pagaElEstado(W, v.f, v.x / 2, 'Obra pública', 'asfalto del barrio nuevo');
        v.va += v.x / 2;
      } else {
        const L = v.L.filter(h => W.a[h].np);
        if (!L.length) {
          v.L = null;
        }
        for (const h of L)
          v.va += pay(W, h, v.f, Math.min(v.x / v.L.length / 12, W.a[h].dep * 0.5), 'Asfalto de la calle', 'cuota entre vecinos');
      }
      if (v.va >= v.x * 0.995) {
        B.pav = null;
        B.cal = 2;
        B.rec = 0;
        news(W, 'gob', 'La calle del barrio nuevo ya es de asfalto.', 'bien');
      }
    }
  }
  const J = sinCasa(W).length;
  if (!terrenosVacios(W).length && !casasLibres(W).length && J >= 3) {
    B.pide++;
    if (B.pide === 1 && !(W.day - B.avi < 365)) {
      B.avi = W.day;
      news(W, PAPEL.inmobiliaria, `No quedan terrenos: ${J} jóvenes con trabajo no tienen adónde mudarse.`, 'mal');
    }
  } else B.pide = 0;
  if (B.pide > 1 && !B.ob && B.k < 3) {
    const q = W.pro.reg === 'priv' && rindeLoteo(W) > 1.15 && dice(W, 'lotea') < 0.12 && sociosB(W);
    if (q) loteo(W, q);
    if (!B.ob && R.obp > 0 && dice(W, 'abre') < Math.min(0.5, 0.04 * B.pide) * Math.min(1.5, R.obp / 3300)) loteo(W);
  }
  const V = enBarrio(W).length;
  if (B.cal === 1 && !B.pav && V >= 3) {
    B.rec++;
    if (B.rec === 1) news(W, 'gob', `${V} familias del barrio nuevo piden que se asfalte la calle.`, '');
    if (R.obp > 0 && dice(W, 'asfa') < Math.min(0.3, 0.02 * B.rec) * Math.min(1.5, R.obp / 3300)) asfalta(W);
    else if (B.rec >= 6 && dice(W, 'junta') < 0.2) {
      const L = vecinos(W);
      if (L) asfalta(W, L);
      else if (!B.nov) {
        B.nov = 1;
        news(W, 'gob', 'Los vecinos del barrio nuevo se juntaron para pagar el asfalto, pero no les alcanza.', 'mal');
      }
    }
  }
  hijos(W, J);
}
function hijos(W) {
  // los padres le hacen una casa chica al hijo que ya trabaja, con lo ahorrado y, si hace falta, un crédito
  const C = {};
  for (const p of sinCasa(W)) if (!C[p.h] || p.age > C[p.h].age) C[p.h] = p;
  for (const h in C) {
    const l = terrenosVacios(W)[0];
    if (!l || casasLibres(W).length) return;
    if (h === 'h19' || hogares(W).some(k => W.a[k].obr && W.a[k].obr.who === h) || dice(W, 'casita' + h) > 0.1) continue;
    casaHijo(W, h, C[h], l);
  }
}
function casaHijo(W, h, p, l) {
  const a = W.a[h],
    x = plote(W, W.a[l]) + CHICA * costoDeObra(W),
    miss = x + 2 * (a.fijo || 400) - a.dep;
  if (miss > 0 && (miss > 0.8 * x || !mortgage(W, h, miss))) return false;
  return startHome(W, l, h, 0, p.id);
}
function completa(W, ref) {
  // una partida guardada antes de que existiera el barrio: se le agregan los terrenos que faltan
  if (!W.bar) W.bar = BAR0();
  Ficha.pon(W, ref);
  if (HOGARES_INICIALES.every(h => W.a[h])) return;
  const Z = create(W.seed, false, W.border);
  for (const h of HOGARES_INICIALES)
    if (!W.a[h])
      for (const k in W) {
        const o = W[k];
        if (o && typeof o === 'object' && !Array.isArray(o) && Z[k] && Z[k][h] !== undefined && o[h] === undefined)
          o[h] = structuredClone(Z[k][h]);
      }
}

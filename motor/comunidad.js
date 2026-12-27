/* Economía Espejo · Vínculos entre personas, ayuda, fondo común e iglesia. */
'use strict';

// ───────── vínculos entre personas ─────────
const KIN = [
  ['h20', 'Yésica', 'h21', 'Ramona'],
  ['h18', 'Omar', 'h9', 'Esteban'],
  ['h4', 'Carla', 'h2', 'Raúl'],
  ['h29', 'Dora', 'h22', 'Nancy'],
  ['h26', 'Lorena', 'h24', 'Teresa'],
  ['h25', 'Juana', 'h24', 'Ramón'],
  ['h10', 'Gabriela', 'h15', 'Norma'],
  ['h16', 'Adriana', 'h14', 'Cecilia'],
  ['h28', 'Rubén', 'h27', 'Karina'],
  ['h1', 'Marta', 'h3', 'Nélida'],
  ['h7', 'Sofía', 'h6', 'Daniel'],
  ['h5', 'Beatriz', 'h13', 'Gustavo'],
  ['h11', 'Graciela', 'h12', 'Valeria'],
  ['h8', 'Federico', 'h17', 'Liliana'],
  ['h33', 'Susana', 'h22', 'Oscar'],
  ['h34', 'Claudia', 'h14', 'Ramiro'],
  ['h35', 'Romina', 'h34', 'Marcelo']
];
const near = (W, p, q) =>
  p.job && q.job
    ? puesto(W, p) === puesto(W, q)
      ? 2
      : 0
    : p.t === 'menor' && q.t === 'menor' && p.age >= 5 && q.age >= 5 && Math.abs(p.age - q.age) < 3
      ? 2
      : 0; // comparten lugar de trabajo o curso
function friends0(W) {
  // amistades de partida: compañeros, chicos del mismo curso y vecinos de edad parecida
  for (const [h, n, g, m] of KIN) {
    const p = deCasa(W, h).find(p => p.n === n),
      q = deCasa(W, g).find(p => p.n === m);
    W.fam.push([p.id, q.id]);
    W.a[h].kin = g;
  }
  const c = {},
    add = (p, q) => {
      W.fr.push([p.id, q.id]);
      ya.add(cl(p.id, q.id));
      c[p.id] = (c[p.id] || 0) + 1;
      c[q.id] = (c[q.id] || 0) + 1;
    },
    base = (p, q) => near(W, p, q) + (W.a[p.h].niv === W.a[q.h].niv ? 1 : 0) - Math.abs(p.age - q.age) / 15;
  const ya = new Set(),
    cl = (a, b) => (a < b ? a + '_' + b : b + '_' + a);
  for (const f of W.fam) ya.add(cl(f[0], f[1]));
  for (const p of W.p)
    if (p.age >= 5) {
      let u = null,
        v = null; // los dos más afines. El azar suma uno como mucho: a quien ni así llega no hace falta mirarlo más
      for (const q of W.p) {
        if (q.h === p.h || q.age < 5 || q.age < 18 !== p.age < 18 || (c[q.id] || 0) >= 4) continue;
        const b = base(p, q);
        if (v && b + 1 <= v[1]) continue;
        if (ya.has(cl(p.id, q.id))) continue;
        const x = b + noise(W, 'am' + p.id + '_' + q.id);
        if (!u || x > u[1]) {
          v = u;
          u = [q, x];
        } else if (!v || x > v[1]) v = [q, x];
      }
      for (const z of [u, v]) if (z && (c[p.id] || 0) < 3 && (z[1] > 0.8 || !c[p.id])) add(p, z[0]);
    }
}
function bonds(W) {
  // una vez por mes: nacen amistades donde la gente se cruza y se enfrían las que ya no comparten nada
  const m = new Map(W.p.map(p => [p.id, p])),
    ok = f => m.has(f[0]) && m.has(f[1]),
    c = {};
  W.fam = W.fam.filter(ok);
  W.fr = W.fr.filter(f => ok(f) && (near(W, m.get(f[0]), m.get(f[1])) || dice(W, 'af' + f[0] + '_' + f[1]) > 0.006));
  const has = new Set([...W.fam, ...W.fr].map(f => Math.min(...f) + '_' + Math.max(...f)));
  for (const f of W.fr) for (const i of f) c[i] = (c[i] || 0) + 1;
  W.p.forEach((p, i) => {
    if (p.age >= 5)
      for (let j = i + 1; j < W.p.length; j++) {
        const q = W.p[j];
        if (q.h === p.h || (c[p.id] || 0) > 4 || (c[q.id] || 0) > 4) continue;
        const k = near(W, p, q)
          ? 0.01
          : W.a[p.h].niv === W.a[q.h].niv && p.age >= 18 && q.age >= 18 && Math.abs(p.age - q.age) < 12
            ? 0.0008
            : 0;
        if (k && !has.has(Math.min(p.id, q.id) + '_' + Math.max(p.id, q.id)) && dice(W, 'na' + p.id + '_' + q.id) < k) {
          W.fr.push([p.id, q.id]);
          c[p.id] = (c[p.id] || 0) + 1;
          c[q.id] = (c[q.id] || 0) + 1;
        }
      }
  });
}
const GID = new WeakMap(),
  porId = W => {
    let z = GID.get(W.p);
    if (!z || z.n !== W.p.length) GID.set(W.p, (z = { n: W.p.length, m: new Map(W.p.map(p => [p.id, p])) }));
    return z.m;
  };
function quienesAyudan(W, h) {
  // hogares a los que se les puede pedir una mano: primero parientes, después amigos
  const o = {},
    m = porId(W);
  for (const [l, k] of [
    [W.fam, 1],
    [W.fr, 0]
  ])
    for (const f of l) {
      const p = m.get(f[0]),
        q = m.get(f[1]);
      if (!p || !q || p.h === q.h) continue;
      const g = p.h === h ? q.h : q.h === h ? p.h : null;
      if (g && !(o[g] >= k) && (k || (p.age >= 18 && q.age >= 18))) o[g] = k;
    }
  return Object.entries(o)
    .map(([g, k]) => ({ h: g, kin: !!k }))
    .sort((x, y) => y.kin - x.kin || W.a[y.h].dep - W.a[x.h].dep);
}
function give(W, f, t, x, loan, kin) {
  // plata de un hogar a otro, regalada o prestada
  const a = W.a[f],
    b = W.a[t];
  if (!a || !b || f === t || !a.np || !b.np) return 0;
  if (kin === undefined) kin = quienesAyudan(W, f).some(z => z.h === t && z.kin);
  x = pay(W, f, t, Math.min(x, a.dep), `${loan ? 'Préstamo' : 'Regalo'} entre ${kin ? 'familiares' : 'amigos'}`);
  if (!x || !loan) return x;
  a.cum += x;
  b.cum -= x;
  const l = W.lent.find(l => l.f === f && l.t === t);
  if (l) l.x += x;
  else W.lent.push({ f, t, x, d: W.day, kin });
  return x;
}
function pideAyuda(W, h, x, why) {
  // pide ayuda: cada uno da según lo que le sobra
  let got = 0;
  const a = W.a[h],
    from = [];
  if (sum(W.lent.filter(l => l.t === h).map(l => l.x)) > 1.5 * (a.fijo || 400)) return 0;
  for (const z of quienesAyudan(W, h)) {
    if (got >= x - 1) break;
    const L = W.a[z.h],
      sp =
        ((Math.max(0, L.dep - 1.3 * (L.fijo || 400)) * reglaPara(W, 'mano', z.h)) / 100) * (z.kin ? 0.5 : 0.25) * Ficha.mano(W, z.h, z.kin),
      y = Math.min(x - got, sp);
    if (y < 20) continue;
    const g = give(W, z.h, h, y, !(z.kin && y < 0.06 * L.dep), z.kin);
    if (g) {
      got += g;
      from.push(L.n);
    }
  }
  if (got) news(W, h, `${a.n} recibió $${plataAbreviada(Math.round(got))} de ${from.slice(0, 2).join(' y ')} para ${why}.`, '');
  return got;
}
// ───────── la iglesia: acá no se compra ni se presta, no hay precios, intereses ni impuestos ─────────
const priest = W => W.p.find(p => p.job === 'igl' && !p.sick && !p.away); // sin sacerdote nadie reparte
const vaAMisa = (W, h) => !!W.a[h].cat; // hogares que forman la comunidad católica
// La comunidad la forman personas, no casas. p.fe: 2 los que están siempre, 1 los que se acercaron, 0 el resto. Un hogar es de la comunidad si va alguien de la casa.
const NUCLEO = 12,
  creer = (W, h) => {
    W.a[h].cat = h === 'h19' || deCasa(W, h).some(p => p.fe) ? 1 : 0;
  },
  puede = p => p.age >= 14 && p.job !== 'igl';
function nucleo(W) {
  // los que están desde el comienzo, uno por casa
  Ficha.doce(
    W.p,
    p => p.h,
    p => p.age,
    p => p.h === FIJA,
    p => noise(W, 'fe' + p.h) + noise(W, 'fp' + p.id) / 1e3
  );
  alDia(W);
}
function alDia(W) {
  for (const h of hogares(W)) {
    creer(W, h);
    W.a[h].cat0 = W.a[h].cat;
  }
}
function doceJustos(W) {
  // al empezar a jugar son doce: los del comienzo y, si falta alguno, otro en su lugar
  let n = 0;
  for (const p of W.p)
    if (p.fe === 2 && n < NUCLEO) n++;
    else p.fe = 0;
  if (n < NUCLEO)
    for (const p of W.p
      .filter(p => puede(p) && p.age >= 18 && !p.fe)
      .sort((x, y) => noise(W, 'fe' + y.id) - noise(W, 'fe' + x.id))
      .slice(0, NUCLEO - n))
      p.fe = 2;
  alDia(W);
}
function seAcercan(W) {
  // una vez por mes: la fe se contagia por los vínculos y por la ayuda recibida; quien se acercó puede dejar de ir. Los de siempre se quedan
  if (W.com !== 'todos' && W.com !== 'nadie') {
    const m = new Map(W.p.map(p => [p.id, p])),
      v = {},
      cura = !!priest(W),
      hay = new Set(W.p.filter(p => p.fe).map(p => p.h));
    for (const f of [...W.fam, ...W.fr]) {
      const p = m.get(f[0]),
        q = m.get(f[1]);
      if (!p || !q) continue;
      if (p.fe) v[q.id] = (v[q.id] || 0) + 1;
      if (q.fe) v[p.id] = (v[p.id] || 0) + 1;
    }
    for (const p of W.p) {
      if (!puede(p) || p.fe === 2) continue;
      const d = dice(W, 'fe' + p.id),
        a = W.a[p.h];
      if (p.fe) {
        if (d < (cura ? 0.07 : 0.25)) p.fe = 0;
      } else if (cura && d < 0.004 * Math.min(3, v[p.id] || 0) + (hay.has(p.h) ? 0.02 : 0) + (W.day - (a.ayu || -999) < 60 ? 0.03 : 0))
        p.fe = 1;
    }
    const n = W.p.filter(p => p.fe === 2).length;
    if (n < NUCLEO) for (const p of W.p.filter(p => p.fe === 1).slice(0, NUCLEO - n)) p.fe = 2; // si falta alguno de los de siempre, ocupa su lugar quien ya venía
  } else if (W.com === 'todos') for (const p of W.p) if (puede(p) && !p.fe) p.fe = 1;
  for (const h of hogares(W)) creer(W, h);
}
function community(W, m) {
  // quiénes la forman: 'algunos' (los del comienzo), 'todos', 'nadie', o un hogar que entra o sale
  if (m === FIJA || m === 'h19') return;
  const fijo = p => p.h === FIJA;
  if (W.a[m]) {
    const on = !W.a[m].cat;
    for (const p of W.p) if (p.h === m && puede(p)) p.fe = on ? 1 : 0;
    creer(W, m);
    W.com = 'elegidos';
    news(W, m, `${W.a[m].n} ${on ? 'entró a' : 'dejó'} la comunidad católica.`, 'regla');
    return;
  }
  W.com = m;
  if (m === 'algunos') nucleo(W);
  else for (const p of W.p) if (!fijo(p)) p.fe = m === 'todos' && puede(p) ? p.fe || 1 : 0;
  for (const h of hogares(W)) creer(W, h);
  news(
    W,
    'igl',
    m === 'todos'
      ? 'Todo el pueblo entró a la comunidad católica.'
      : m === 'nadie'
        ? 'La iglesia se quedó casi sin gente.'
        : 'La comunidad católica vuelve a ser la del comienzo.',
    'regla'
  );
}
const austero = W => Math.max(60, W.a.h19.fijo || 200); // lo mínimo del mes en la casa parroquial: comida, luz, agua, gas y remedios
function sustento(W) {
  // el sacerdote no cobra sueldo: una vez por semana sale de las donaciones lo justo para comer y sostener la casa. Si no hay donaciones, no hay
  const c = W.a.h19;
  if (c.np && W.a.igl.dep > 0) pay(W, 'igl', 'h19', Math.min(W.a.igl.dep, Math.max(0, 0.6 * austero(W) - c.dep)), 'Sustento del sacerdote');
}
const dona = (W, h) => (h === 'h19' ? 0 : vaAMisa(W, h) ? 1 : quienesAyudan(W, h).some(z => vaAMisa(W, z.h) && z.h !== FIJA) ? 0.3 : 0); // quien no va pone algo si va alguien cercano
const ingresoPorAdulto = (W, h) => (W.a[h].y - (W.a[h].fcs || 0)) / Math.max(0.3, W.a[h].ae); // ingreso por persona adulta, sin contar el fondo
function commonFund(W, HL) {
  // cada mes: los que ganan más que el promedio de la comunidad aportan una parte de esa diferencia, y se reparte entre los que ganan menos, según cuánto les falta para llegar al promedio
  const l = HL.filter(h => h !== 'h19' && vaAMisa(W, h) && W.a[h].np),
    t = W.r.fon / 100;
  W.fon = { n: l.length, x: 0, put: 0, get: 0 };
  for (const h of HL) W.a[h].fc = 0;
  if (!t || l.length < 2) return;
  const m = sum(l.map(h => ingresoPorAdulto(W, h) * W.a[h].ae)) / sum(l.map(h => W.a[h].ae)),
    gap = h => (ingresoPorAdulto(W, h) - m) * W.a[h].ae;
  let pot = 0;
  for (const h of l)
    if (gap(h) > 1) {
      const a = W.a[h],
        x = pay(W, h, 'igl', Math.min(gap(h) * t, Math.max(0, a.dep - 0.3 * (a.fijo || 400))), 'Aporte al fondo común');
      if (x) {
        pot += x;
        a.fc = -x;
        W.fon.put++;
      }
    }
  const nd = l.filter(h => gap(h) < -1),
    tot = -sum(nd.map(gap));
  if (!tot || !pot) {
    W.fon.x = pot;
    return;
  }
  for (const h of nd) {
    const x = pay(W, 'igl', h, (pot * -gap(h)) / tot, 'Ayuda del fondo común');
    W.a[h].fc = x;
    W.fon.get++;
  }
  W.fon.x = pot;
}
const known = (W, h) => vaAMisa(W, h) || !!W.a[h].sin || quienesAyudan(W, h).some(z => vaAMisa(W, z.h)); // el sacerdote conoce a los que van, a los parientes y amigos de ellos, y recorre la villa
const faltanteDeComida = (W, h) => {
  const a = W.a[h];
  return a.np && a.cov < 0.95 ? (1 - a.cov) * sum(GOODS.map((g, i) => consumoMensual(a, i) * W.ps[i])) : 0;
};
function parish(W, HL) {
  // los sábados: cada uno acerca comida según lo que puede y el sacerdote la reparte según lo que falta
  const I = W.a.igl,
    S = W.a[PAPEL.super],
    st = I.st || (I.st = Array(CANTIDAD_DE_PRODUCTOS).fill(0));
  let val = 0;
  for (const h of HL) {
    const a = W.a[h],
      k = vaAMisa(W, h) ? reglaPara(W, 'sol', h) / 100 : 0;
    if (!k || a.cov < 0.95 || a.dep < 1.5 * (a.fijo || 400)) continue;
    let x = 0;
    GOODS.forEach((g, i) => {
      const q = st[i] > g.q * 8 ? 0 : Math.min(((consumoMensual(a, i) * 7) / 30) * k * 1.5, S.st[i] * 0.02);
      S.st[i] -= q;
      st[i] += q;
      W.sale[i] += q;
      x += q * W.ps[i];
    });
    pay(W, h, PAPEL.super, x, 'Comida para donar');
    S.iva += (x * W.r.iva) / (100 + W.r.iva);
    W.cons += x;
    val += x;
  }
  I.don = (I.don || 0) * 0.75 + val;
  if (!priest(W)) return;
  const l = HL.filter(h => faltanteDeComida(W, h) > 0 && known(W, h)),
    nd = GOODS.map((g, i) => sum(l.map(h => ((consumoMensual(W.a[h], i) * 7) / 30) * (1 - W.a[h].cov)))),
    f = nd.map((n, i) => (n ? Math.min(1, st[i] / n) : 0));
  for (const h of l) {
    const a = W.a[h];
    let got = 0,
      t = 0;
    GOODS.forEach((g, i) => {
      const n = ((consumoMensual(a, i) * 7) / 30) * (1 - a.cov);
      st[i] -= n * f[i];
      if (a.al) a.al[i] += n * f[i];
      got += n * f[i] * g.p;
      t += n * g.p;
    });
    if (t && got > 1) {
      a.cov += ((1 - a.cov) * 0.5 * got) / t;
      a.vian = W.day;
    }
  }
  I.fam = l.length;
  for (let i = 0; i < CANTIDAD_DE_PRODUCTOS; i++) st[i] *= 0.93; // lo fresco no dura
}
function helping(W, HL) {
  // primero devuelve el que puede; después pide el que no llega
  for (const l of W.lent) {
    const b = W.a[l.t],
      sp = b.dep - 0.9 * (b.fijo || 400),
      y = pay(
        W,
        l.t,
        l.f,
        Math.min(l.x, Math.max(0, sp), Math.max(40, l.x * 0.34) * Ficha.palabra(W, l.t)),
        `Devolución entre ${l.kin ? 'familiares' : 'amigos'}`
      );
    if (y) {
      l.x -= y;
      W.a[l.f].cum -= y;
      b.cum += y;
      l.p = W.day;
    }
  }
  if (W.r.cu_per > 50)
    for (const l of W.lent)
      if (
        l.x > 0.5 &&
        W.day - (l.p || l.d) > 90 &&
        W.a[l.f].dep > (W.a[l.f].fijo || 400) * 0.8 &&
        W.a[l.t].dep < (W.a[l.t].fijo || 400) &&
        dice(W, 'per' + l.f + l.t) < 0.25 * Ficha.perdon(W, l.f)
      ) {
        news(W, l.f, `${W.a[l.f].n} le perdonó a ${W.a[l.t].n} los $${plataAbreviada(Math.round(l.x))} que le debía.`, 'bien');
        perdonaPrestamo(W, l);
      }
  for (const l of W.lent)
    if (l.x > 0.5 && W.day - (l.p || l.d) > 540) {
      perdonaPrestamo(W, l);
      news(
        W,
        l.f,
        `${W.a[l.f].n} dio por perdida la plata que le prestó a ${W.a[l.t].n}${l.kin ? '' : ', y se terminó la amistad'}.`,
        'mal'
      );
      if (!l.kin) {
        const m = new Map(W.p.map(p => [p.id, p.h]));
        W.fr = W.fr.filter(f => !(f.some(i => m.get(i) === l.f) && f.some(i => m.get(i) === l.t)));
      }
    }
  W.lent = W.lent.filter(l => {
    if (l.x > 0.5) return true;
    perdonaPrestamo(W, l);
    return false;
  });
  for (const h of HL) {
    const a = W.a[h],
      f = a.fijo || 400;
    if (a.cov < 0.88 && a.dep < f * 0.7) pideAyuda(W, h, (1 - a.cov) * 0.8 * f, 'completar la compra');
    else if (a.dep < 0.06 * f) pideAyuda(W, h, 0.25 * f, 'llegar a fin de mes');
  }
}
const perdonaPrestamo = (W, l) => {
  W.a[l.f].cum -= l.x;
  W.a[l.t].cum += l.x;
  l.x = 0;
};
function unlend(W, h) {
  for (const l of W.lent)
    if (l.t === h) {
      const y = pay(W, h, l.f, Math.min(l.x, W.a[h].dep), `Devolución entre ${l.kin ? 'familiares' : 'amigos'}`);
      l.x -= y;
      W.a[l.f].cum -= y;
      W.a[h].cum += y;
    }
  for (const l of W.lent) if (l.t === h || l.f === h) perdonaPrestamo(W, l);
  W.lent = W.lent.filter(l => l.x > 0);
}
function contact(W, e, p) {
  return W.p.find(
    q =>
      q.job === e &&
      q !== p &&
      (q.h === p.h || W.fr.some(f => f.includes(p.id) && f.includes(q.id)) || W.fam.some(f => f.includes(p.id) && f.includes(q.id)))
  );
}
function links(W) {
  // todos los vínculos entre personas: [id, id, tipo, detalle]
  const L = [],
    by = {},
    rep = h => {
      const l = deCasa(W, h).filter(p => p.age >= 18);
      return l.sort((x, y) => y.w - x.w)[0];
    },
    add = (p, q, t, d) => {
      if (p && q && p !== q) L.push([p.id, q.id, t, d]);
    },
    m = new Map(W.p.map(p => [p.id, p])),
    J = new Map(W.p.filter(p => p.job).map(p => [p, jefeDe(W, p)]));
  W.p.forEach((p, i) => {
    for (let j = i + 1; j < W.p.length; j++) {
      const q = W.p[j];
      if (p.h === q.h) add(p, q, 'fam', p.par === q.id ? 'Pareja' : 'Viven juntos');
      if (p.job && q.job && puesto(W, p) === puesto(W, q))
        add(p, q, 'tra', J.get(q) === p ? `${p.n} dirige a ${q.n}` : J.get(p) === q ? `${q.n} dirige a ${p.n}` : 'Trabajan juntos');
      if (p.t === 'menor' && q.t === 'menor' && p.age >= 5 && q.age >= 5 && p.h !== q.h && Math.abs(p.age - q.age) < 3)
        add(p, q, 'esc', 'Van juntos a la escuela');
    }
  });
  for (const f of W.fam)
    if (m.has(f[0]) && m.has(f[1]) && m.get(f[0]).h !== m.get(f[1]).h) add(m.get(f[0]), m.get(f[1]), 'fam', 'Son parientes');
  for (const f of W.fr) if (m.has(f[0]) && m.has(f[1])) add(m.get(f[0]), m.get(f[1]), 'ami', 'Son amigos');
  for (const h of hogaresHabitados(W)) {
    const o = W.a[h].alq;
    if (o && W.a[o].k === 'hogar') add(rep(h), rep(o), 'alq', 'Inquilino y dueño de la casa');
  }
  for (const f in W.own) {
    const o = Object.keys(W.own[f])
      .filter(h => W.a[h].k === 'hogar' && W.own[f][h] > 0.08)
      .map(rep)
      .filter(Boolean);
    o.forEach((p, i) => {
      for (const q of o.slice(i + 1)) add(p, q, 'soc', 'Son socios en ' + W.a[f].n);
      for (const q of W.p) if (q.job === f && q.h !== p.h) add(p, q, 'soc', 'Dueño y empleado de ' + W.a[f].n);
    });
  }
  for (const [q, j] of J) if (j && place(j) !== place(q)) add(j, q, 'tra', `${j.n} dirige a ${q.n}`);
  for (const l of W.lent)
    if (l.x > 0.5) add(rep(l.f), rep(l.t), 'pre', `${W.a[l.t].s} le debe $${plataAbreviada(Math.round(l.x))} a ${W.a[l.f].s}`);
  return L;
}

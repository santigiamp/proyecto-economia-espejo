/* Economía Espejo · pruebas del motor: un año entero, con varias semillas. Uso: node pruebas/motor.js [semilla]
   La plata, los números y las reservas se miran todos los días del año, no solo el último. */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  J = juez('Motor'),
  SEM = process.argv[2] ? [+process.argv[2]] : [7, 11];
const corre = (M, W, n) => {
    for (let i = 0; i < n; i++) {
      M.step(W);
      W.ev = [];
    }
    return W;
  },
  p1 = x => (x * 100).toFixed(1) + '%',
  raro = o => {
    const v = [];
    const anda = (x, k, n) => {
      if (typeof x === 'number') {
        if (!Number.isFinite(x)) v.push(k);
      } else if (x && typeof x === 'object' && n < 4) for (const q in x) anda(x[q], k + '.' + q, n + 1);
    };
    anda(o, '', 0);
    return v;
  };
// lo que se mira cada día: el mayor desvío de la plata y su día, y la primera vez que un número no existe o queda bajo cero donde no puede
const anual = () => ({ a: 0, d: 0, v: {} }),
  mira = (M, W, Z) => {
    const a = Math.abs(M.audit(W));
    if (!(a <= Z.a)) {
      Z.a = a;
      Z.d = W.day;
    }
    const pon = k => {
      Z.v[k] = Z.v[k] || W.day;
    };
    for (const k of raro(W)) pon('no es un número ' + k);
    if (W.a.bc.usd < -1e-6) pon('reservas bajo cero');
    if (!(W.tc > 0 && W.cpi > 0)) pon('dólar o precios en cero');
    for (const id in W.a) {
      const A = W.a[id];
      if (A.dep < -0.01) pon(id + ' con la cuenta bajo cero');
      for (const q of ['st', 'al']) if (A[q] && A[q].some(x => x < -1e-6)) pon(id + ' con mercadería bajo cero');
    }
  },
  vive = (M, W, n, Z) => {
    for (let i = 0; i < n; i++) {
      M.step(W);
      W.ev = [];
      mira(M, W, Z);
    }
    return W;
  },
  cuales = Z =>
    Object.entries(Z.v)
      .slice(0, 4)
      .map(([k, d]) => `${k} (día ${d})`)
      .join(', ');
for (const s of SEM) {
  const { M } = abre(s),
    W0 = pueblo(M, s),
    casos = {
      'sin cambios': () => 0,
      'sin IVA, con las reglas': W => M.setRule(W, 'iva', 0),
      'sin IVA, nadie toca sus precios': W => {
        M.setRule(W, 'iva', 0);
        M.avisaIVA(W);
        M.esperan(W);
      },
      'sin IVA, todos lo pasan entero': W => {
        M.setRule(W, 'iva', 0);
        M.avisaIVA(W);
        M.esperan(W);
        for (const f of M.FIRMS) if (M.tocaIVA(W, f)) M.decide(W, f, { iva: 100, dice: 'x' });
      },
      'todos compran menos en el bar': W =>
        M.decidenP(
          W,
          W.p
            .filter(p => p.age > 12)
            .map(p => ({
              id: p.id,
              dice: 'x',
              compra: [{ id: 'bar', x: 0 }],
              reclamo: [{ id: 'bar', x: 'que baje los precios' }],
              rato: ['musica'],
              plantas: 1
            }))
        ),
      'sin IVA, dólar fijo que nadie mueve': W => {
        M.setRule(W, 'iva', 0);
        M.avisaIVA(W);
        M.esperan(W);
        M.dolar(W, 'fijo');
        W.a.bc.li = 1e9;
      },
      'el Central lo fija en 2.500': W => M.decide(W, 'bc', { dolar: 2500, dice: 'x' }),
      'IVA al máximo': W => M.setRule(W, 'iva', 100),
      'importaciones prohibidas': W => M.setRule(W, 'aut', 0),
      'arancel 100% y sin cupo de dólares': W => {
        M.setRule(W, 'ara', 100);
        M.setRule(W, 'cup', 0);
      }
    },
    R = {},
    R4 = {}; // R4: a los cuatro meses. Más adelante puede haber una devaluación, y ahí los precios se mueven por otra cosa
  for (const k in casos) {
    const W = structuredClone(W0);
    const Z = anual();
    casos[k](W);
    mira(M, W, Z);
    vive(M, W, 120, Z);
    R4[k] = structuredClone(W);
    vive(M, W, 245, Z);
    R[k] = W;
    J.ve(Z.a < 1e-6, `semilla ${s}, ${k}: la plata cierra todos los días del año (peor desvío ${Z.a.toExponential(1)}, el día ${Z.d})`);
    J.ve(
      !Object.keys(Z.v).length,
      `semilla ${s}, ${k}: todos los días los números existen y ninguno queda bajo cero donde no puede${Object.keys(Z.v).length ? ': ' + cuales(Z) : ''}`
    );
  }
  for (const k in R)
    console.log(
      `      semilla ${s}, ${k}: precios ${((R[k].cpi / R['sin cambios'].cpi) * 100).toFixed(0)}, dólar ${((R[k].tc / R['sin cambios'].tc) * 100).toFixed(0)}, reservas ${R[k].a.bc.usd | 0}`
    );
  const px = k => M.comoEstan(R4[k], R4['sin cambios'], 'super'),
    v = k => R[k].a.bar.rev / R['sin cambios'].a.bar.rev - 1;
  J.ve(
    Math.abs(px('sin IVA, nadie toca sus precios')) < 0.02,
    `semilla ${s}: si nadie decide, los precios del súper quedan casi igual (${p1(px('sin IVA, nadie toca sus precios'))})`
  );
  J.ve(
    px('sin IVA, todos lo pasan entero') < -0.12,
    `semilla ${s}: si lo pasan entero, bajan (${p1(px('sin IVA, todos lo pasan entero'))})`
  );
  J.ve(
    v('todos compran menos en el bar') < -0.4,
    `semilla ${s}: si la gente deja de ir al bar, el bar vende menos (${p1(v('todos compran menos en el bar'))})`
  );
  const dol = W => (W.tc / M.TC0) * M.DOLAR,
    F = R['sin IVA, dólar fijo que nadie mueve'];
  J.ve(M.deFlota(W0) && Math.abs(dol(W0) / M.DOLAR - 1) < 0.35, `semilla ${s}: el dólar arranca flotando ($ ${dol(W0).toFixed(0)})`);
  J.ve(
    Math.abs(dol(F) - dol(W0)) < 1 && F.a.bc.usd >= 0,
    `semilla ${s}: si lo decide el Central y no lo mueve, no salta solo (reservas ${F.a.bc.usd | 0})`
  );
  J.ve(Math.abs(dol(R['el Central lo fija en 2.500']) - 2500) < 1, `semilla ${s}: el Central puede ponerle precio`);
  {
    const g = q => {
      const W = structuredClone(W0);
      W.fl = { u: 5000, t: W.tc, m: 5000 * q };
      W.a.bc.usd = 5000 * q;
      for (let i = 0; i < 200; i++) M.flota(W);
      return Math.log(W.tc / W0.tc);
    };
    J.ve(Math.abs(g(0.5) + g(2)) < 0.02 && g(0.5) > 0.15, `semilla ${s}: flotando, sube y baja con la misma fuerza`);
  }
  const a = corre(M, structuredClone(W0), 60),
    M2 = abre(s).M,
    W2 = pueblo(M2, s),
    b = corre(M2, W2, 60);
  J.ve(JSON.stringify(a.a) === JSON.stringify(b.a), `semilla ${s}: la misma semilla da lo mismo`);
  {
    const g = structuredClone(a),
      x = JSON.stringify(g);
    M.completa(g, g);
    J.ve(JSON.stringify(g) === x, 'abrir una partida guardada no le cambia nada');
  }
  {
    const N = abre(s).M,
      [ep] = N.arranque(new Date(2026, 11, 24, 12));
    N.ponFecha(ep);
    const W = N.create(s, true, 'pais'),
      Z = anual();
    mira(N, W, Z);
    vive(N, W, 60, Z);
    J.ve(
      Z.a < 1e-6 && !Object.keys(Z.v).length,
      `semilla ${s}: el pueblo recién creado también cierra y tiene todos sus números, desde el primer día${Object.keys(Z.v).length ? ': ' + cuales(Z) : ''}`
    );
  }
  {
    const N = abre(s).M,
      [ep, d1] = N.arranque(new Date(2026, 11, 24, 12));
    N.ponFecha(ep);
    const W = N.create(s, true, 'pais');
    while (W.day < d1) {
      N.previa(W, { dol: 2 }, d1);
      N.step(W);
      W.ev = [];
      if (W.day === d1) N.previa(W, { dol: 2 }, d1);
    }
    const u0 = W.a.bc.usd;
    N.shock(W, 'exodo');
    const u1 = W.a.bc.usd,
      Z = anual();
    vive(N, W, 60, Z);
    J.ve(
      u1 > -1e-6 && !Z.v['reservas bajo cero'] && Z.a < 1e-6,
      `semilla ${s}: casi sin dólares, si se va la mitad de los jóvenes el Banco Central no entrega dólares que no tiene (reservas: ${u0.toFixed(0)} antes y ${u1.toFixed(0)} después)`
    );
  }
}
J.fin();

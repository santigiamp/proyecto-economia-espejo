/* Economía Espejo · papeles vacíos: el mismo pueblo, sin uno o varios de los lugares que el motor espera encontrar (docs/PLAN.md, etapa 7).
   Lo que tiene que cumplir, mirado TODOS los días y no solo al final: la plata cierra; los números existen y no hay negativos donde no puede haberlos; nadie trabaja en el lugar que no está;
   nadie le paga ni le cobra; ese lugar no tiene plata, mercadería, tierra, casas, dueños ni deudas, tampoco después de una ley, un golpe o un cambio de régimen; lo que es una cosa se trae de afuera
   y entra solo lo que se pagó; lo que es un servicio no se consigue; y el Banco Central no entrega dólares que no tiene.
   Uso: node pruebas/vacios.js [semilla]                       las cuatro partes
        node pruebas/vacios.js [semilla] --cada                cada papel por separado, 400 días (con --cosas o --servicios, solo esa mitad)
        node pruebas/vacios.js [semilla] --juntos              varios a la vez, y un pueblo de 400
        node pruebas/vacios.js [semilla] --escasez             sin dólares o sin permiso de importar: lo que entra contra lo que se pagó
        node pruebas/vacios.js [semilla] --cambios             leyes, golpes y cambios de régimen en un pueblo al que le faltan lugares
        node pruebas/vacios.js 7 taller,seguros [--gente 400] [--dias 400]   un solo pueblo, con cada falla y su día (para repetir un problema)
   Lo que también le pasa al pueblo que tiene todo se dice una sola vez, en el renglón «con todo», y no se repite en cada pueblo.
   Con --todo cuenta además cómo quedó cada pueblo. */
'use strict';
const vm = require('vm'),
  { abre, juez } = require('./carga.js'),
  J = juez('Papeles vacíos'),
  ARG = process.argv.slice(2),
  pos = [],
  op = {};
for (let i = 0; i < ARG.length; i++)
  if (ARG[i] === '--gente' || ARG[i] === '--dias') op[ARG[i].slice(2)] = +ARG[++i];
  else if (ARG[i].startsWith('--')) op[ARG[i].slice(2)] = 1;
  else pos.push(ARG[i]);
const s = +(pos[0] || 7),
  SOLO = pos[1],
  TODO = op.todo,
  DIAS = op.dias || 400,
  PARTES = ['cada', 'juntos', 'escasez', 'cambios'],
  va = k => !SOLO && (op[k] || !PARTES.some(q => op[q]));
const { M, c } = abre(s),
  PAPEL = vm.runInContext('PAPEL', c),
  TRAE = vm.runInContext('TRAE', c),
  [ep, D1] = M.arranque(new Date(2026, 11, 24, 12));
M.ponFecha(ep);
const COSAS = Object.keys(PAPEL).filter(k => TRAE.has(k)),
  SERV = Object.keys(PAPEL).filter(k => !TRAE.has(k)),
  LECHE = M.GOODS.findIndex(g => g.n === 'Leche' || g[0] === 'Leche');
const nace = (sin, gente) => M.create(s, true, 'pais', { ...(sin && sin.length ? { sin } : {}), ...(gente ? { gente } : {}) }),
  ids = sin => (sin || []).map(k => PAPEL[k]);
const raro = o => {
  const v = [];
  const anda = (x, k, n) => {
    if (typeof x === 'number') {
      if (!Number.isFinite(x)) v.push(k);
    } else if (x && typeof x === 'object' && n < 5) for (const q in x) anda(x[q], k + '.' + q, n + 1);
  };
  anda(o, '', 0);
  return v;
};

// Lo que se mira cada día. F: los lugares que no hay; ev: los pagos de ese día. Devuelve { clase: [textos] }
function mira(W, F, ev) {
  const v = { plata: [], numeros: [], reservas: [], gente: [], pagos: [], tiene: [] },
    a = Math.abs(M.audit(W));
  if (!(a < 1e-6)) v.plata.push(`desvío ${a.toExponential(1)}`);
  for (const k of raro(W)) v.numeros.push('no es un número: ' + k);
  if (!(W.tc > 0)) v.numeros.push('dólar ' + W.tc);
  if (!(W.cpi > 0)) v.numeros.push('precios ' + W.cpi);
  W.ps.forEach((x, i) => {
    if (!(x > 0)) v.numeros.push(`precio del producto ${i}: ${x}`);
  });
  for (const f in W.px) if (!(W.px[f] > 0)) v.numeros.push(`precio de ${f}: ${W.px[f]}`);
  for (const id in W.a) {
    const A = W.a[id];
    if (A.dep < -0.01) v.numeros.push(`${id} tiene ${A.dep.toFixed(2)} en la cuenta`);
    if (A.loan < -0.01) v.numeros.push(`${id} debe ${A.loan.toFixed(2)}`);
    if (A.res < -0.01) v.numeros.push(`${id} tiene reservas de ${A.res.toFixed(2)}`);
    for (const q of ['st', 'al'])
      if (A[q])
        A[q].forEach((x, i) => {
          if (x < -1e-6) v.numeros.push(`${id} tiene ${x.toFixed(3)} del producto ${i}`);
        });
  }
  if (W.a.bc.usd < -1e-6) v.reservas.push(`reservas de ${W.a.bc.usd.toFixed(1)} dólares`);
  for (const p of W.p) if (p.job && (!W.a[p.job] || W.a[p.job].nunca)) v.gente.push(`la persona ${p.id} trabaja en ${p.job}`);
  for (const f of F) {
    const A = W.a[f];
    if (!A) continue;
    const t = x => v.tiene.push(`${f} ${x}`);
    const g = W.p.filter(p => p.job === f || (p.job === 'gob' && M.place(p) === f) || M.puesto(W, p) === f).length;
    if (g) v.gente.push(`${g} trabajan en ${f}`);
    if (A.op > 0 || A.vac > 0) v.gente.push(`${f} busca gente`);
    for (const e of ev)
      if (e.x > 0.005 && (e.f === f || e.t === f)) v.pagos.push(`${f} ${e.f === f ? 'paga' : 'cobra'} «${e.k}» ${e.x.toFixed(2)}`);
    if (!A.shut) t('está abierto');
    if (Math.abs(A.dep) > 1e-6) t(`tiene ${A.dep.toFixed(2)} en la cuenta`);
    if (Math.abs(A.cum) > 1e-6 || Math.abs(M.patrimonioFinanciero(W, f)) > 1e-6)
      t(`tiene un saldo de ${M.patrimonioFinanciero(W, f).toFixed(2)}`);
    for (const [k, n] of [
      ['loan', 'un préstamo'],
      ['hipo', 'una hipoteca'],
      ['card', 'tarjeta'],
      ['iva', 'IVA por pagar'],
      ['qb', 'bonos'],
      ['cash', 'billetes'],
      ['usd', 'dólares'],
      ['froz', 'plata congelada']
    ])
      if (Math.abs(A[k] || 0) > 1e-6) t(`tiene ${n}: ${A[k].toFixed(2)}`);
    if (A.st && A.st.some(x => Math.abs(x) > 1e-6)) t(`tiene mercadería: ${M.sum(A.st).toFixed(2)}`);
    if (Object.keys(W.own[f] || {}).length) t('tiene dueños');
    for (const e in W.own) if (W.own[e] && W.own[e][f] > 1e-9) t(`es dueño de ${e}`);
    if (W.land.o.includes(f)) t('tiene tierra');
    if (W.herd[f] > 1e-6) t(`tiene hacienda: ${W.herd[f]}`);
    if (W.bol.on[f]) t('cotiza en la bolsa');
    if ((W.lent || []).some(z => z.f === f || z.t === f)) t('prestó o le prestaron');
    for (const h of M.hogares(W)) {
      if (W.a[h].prop === f) t(`es dueño de la casa ${h}`);
      if (W.a[h].alq === f) t(`le alquila a ${h}`);
    }
  }
  return v;
}
// junta lo de todos los días: de cada falla distinta queda la primera vez, con su día, y cuántas veces pasó
const libro = () => ({ plata: {}, numeros: {}, reservas: {}, gente: {}, pagos: {}, tiene: {} }),
  anota = (R, W, v) => {
    for (const k in v)
      for (const t of v[k]) {
        const q = t.replace(/-?\d+(\.\d+)?(e[-+]?\d+)?/g, '#'),
          z = R[k][q] || (R[k][q] = { t, d: W.day, n: 0 });
        z.n++;
      }
  };
const dice = (R, k) => {
    const l = Object.values(R[k]);
    return l.length
      ? ': ' +
          l
            .slice(0, 5)
            .map(z => `${z.t} (día ${z.d}${z.n > 1 ? `, ${z.n} días` : ''})`)
            .join('; ') +
          (l.length > 5 ? `; y ${l.length - 5} más` : '')
      : '';
  },
  limpio = (R, k) => !Object.keys(R[k]).length;
// un pueblo que vive `dias`, mirado cada día. `cada(W, ev)` es para que quien llama junte lo suyo
function vive(W, F, dias, cada) {
  const R = libro();
  anota(R, W, mira(W, F, []));
  R.peor = 0;
  for (let i = 0; i < dias; i++) {
    M.step(W);
    const ev = W.ev;
    W.ev = [];
    R.peor = Math.max(R.peor, Math.abs(M.audit(W)));
    anota(R, W, mira(W, F, ev));
    if (cada) cada(W, ev);
  }
  return R;
}
const come = W => {
    const l = M.hogaresHabitados(W).filter(h => W.a[h].al);
    return M.sum(l.map(h => W.a[h].cov)) / l.length;
  },
  ocup = W => W.p.filter(p => p.job).length / Math.max(1, W.p.filter(p => p.t === 'activo' || p.job).length),
  pc = x => (x * 100).toFixed(0) + '%';
const cinco = (t, R, F) => {
  // las cinco cosas que valen para cualquier pueblo al que le falta algo
  J.ve(limpio(R, 'plata'), `${t}: la plata cierra todos los días (peor desvío ${R.peor.toExponential(1)})${dice(R, 'plata')}`);
  J.ve(limpio(R, 'numeros'), `${t}: todos los números existen y ninguno queda bajo cero donde no puede${dice(R, 'numeros')}`);
  J.ve(limpio(R, 'reservas'), `${t}: el Banco Central no entrega dólares que no tiene${dice(R, 'reservas')}`);
  J.ve(limpio(R, 'gente'), `${t}: nadie trabaja en un lugar que no está${dice(R, 'gente')}`);
  if (F.length) {
    J.ve(limpio(R, 'pagos'), `${t}: nadie le paga ni le cobra${dice(R, 'pagos')}`);
    J.ve(limpio(R, 'tiene'), `${t}: lo que no está no tiene plata, mercadería, tierra, casas, dueños ni deudas${dice(R, 'tiene')}`);
  }
};
const quita = (R, B) => {
  for (const k in B) if (R[k] && typeof B[k] === 'object') for (const q in B[k]) delete R[k][q];
  return R;
}; // lo que ya le pasa al pueblo que tiene todo no es de este
const cuenta = (t, W, B) => {
  if (TODO)
    console.log(
      `      ${t}: ${W.p.length} personas${B ? ` (con todo, ${B.p.length})` : ''}, con trabajo ${pc(ocup(W))}, comen ${pc(come(W))}, precios ${W.cpi.toFixed(0)}, dólar ${W.tc.toFixed(2)}, reservas ${W.a.bc.usd | 0}`
    );
};

if (SOLO) {
  // un solo pueblo, para repetir un problema: cada falla con su día
  const sin = SOLO.split(',').filter(k => Object.hasOwn(PAPEL, k)),
    W = nace(sin, op.gente),
    R = vive(W, ids(sin), DIAS);
  cinco(`semilla ${s}, sin ${sin.join(', ') || 'nada'}${op.gente ? `, ${W.p.length} personas` : ''}, ${DIAS} días`, R, ids(sin));
  cuenta('quedó', W);
  if (W.nohay)
    for (const f in W.nohay)
      console.log(
        `      a ${f} se le quiso comprar · ${Object.entries(W.nohay[f])
          .sort((x, y) => y[1] - x[1])
          .map(([q, x]) => `${q} ${x.toFixed(0)}`)
          .join(' · ')}`
      );
}

if (va('cada')) {
  const trae = (L, id) => {
      const W = nace(L),
        T = {};
      const R = vive(W, id ? [id] : [], DIAS, (W, ev) => {
        for (const e of ev) if (e.t === 'ext' && e.k !== 'Arancel') T[e.k] = (T[e.k] || 0) + e.x;
      });
      W.trajo = T;
      return [W, R];
    },
    [B, R0] = trae();
  cinco(`semilla ${s}, con todo`, R0, []);
  J.ve(!B.nohay && M.firmas(B).every(f => !B.a[f].nunca), 'con todo, no falta nada: a nadie se le quiso comprar sin poder');
  {
    const x = nace([]),
      y = nace();
    J.ve(
      JSON.stringify(x.a) === JSON.stringify(y.a) && JSON.stringify(x.p) === JSON.stringify(y.p),
      'una ficha con la lista de faltantes vacía da el pueblo de siempre'
    );
    const mal = M.lugar({ sin: ['taller', 'no existe', 7, 'taller'] });
    J.ve(JSON.stringify(mal.sin) === '["taller"]', 'un papel que no existe o repetido no entra en la ficha');
  }
  for (const k of Object.keys(PAPEL)) {
    if ((op.cosas && !TRAE.has(k)) || (op.servicios && TRAE.has(k))) continue;
    const id = PAPEL[k];
    let W, R;
    try {
      [W, R] = trae([k], id);
      quita(R, R0);
    } catch (e) {
      J.ve(false, `sin ${k} (${id}): se rompe · ${e.message} · ${(e.stack.split('\n')[1] || '').trim()}`);
      continue;
    }
    cinco(`sin ${k}`, R, [id]);
    const q = (W.nohay && W.nohay[id]) || {},
      quiso = M.sum(Object.values(q)),
      vino = M.sum(Object.keys(q).map(x => W.trajo[x] || 0));
    if (TRAE.has(k))
      J.ve(
        (!quiso || vino > quiso * 0.3) && vino <= quiso * 1.0001,
        `sin ${k}: lo que vendía se trae de afuera, y no más de lo que se quiso comprar (${quiso ? pc(vino / quiso) + ' de lo que se quiso' : 'nadie le quiso comprar nada'})`
      );
    else
      J.ve(
        Object.keys(q).every(x => !(W.trajo[x] > (B.trajo[x] || 0) + 1)),
        `sin ${k}: lo que hacía no se consigue en otro lado`
      );
    J.ve(come(W) > come(B) - 0.12, `sin ${k}: la gente come (${pc(come(W))} de lo que necesita; con todo, ${pc(come(B))})`);
    cuenta(`sin ${k}`, W, B);
    if (TODO && W.nohay && W.nohay[id])
      console.log(
        `      sin ${k}: se quiso comprar · ${Object.entries(W.nohay[id])
          .sort((x, y) => y[1] - x[1])
          .map(([n, x]) => `${n} ${x.toFixed(0)}`)
          .join(' · ')}`
      );
  }
  {
    const dos = () => {
      const W = nace(['taller', 'super']);
      for (let i = 0; i < 90; i++) {
        M.step(W);
        W.ev = [];
      }
      return JSON.stringify([W.a, W.p.map(p => [p.id, p.job, p.w]), W.tc, W.cpi, W.nohay]);
    };
    J.ve(dos() === dos(), 'el mismo pueblo sin taller ni súper, con la misma semilla, da lo mismo');
  }
}

if (va('juntos')) {
  const L = [
    ['sin súper ni distribuidora', ['super', 'mayorista']],
    ['sin campo', ['cooperativa', 'estancia']],
    ['sin nadie que venda cosas', COSAS],
    ['sin ningún servicio', SERV],
    ['sin ninguno de los 25', Object.keys(PAPEL)],
    ['400 personas sin taller, seguros ni súper', ['taller', 'seguros', 'super'], 400],
    ['400 personas sin ningún servicio', SERV, 400]
  ];
  const R0 = vive(nace(), [], DIAS);
  cinco(`semilla ${s}, con todo`, R0, []);
  for (const [t, sin, gente] of L) {
    let W, R;
    try {
      W = nace(sin, gente);
      R = quita(vive(W, ids(sin), DIAS), R0);
    } catch (e) {
      J.ve(false, `${t}: se rompe el día ${W ? W.day : 0} · ${e.message} · ${(e.stack.split('\n')[1] || '').trim()}`);
      continue;
    }
    cinco(t, R, ids(sin));
    cuenta(t, W);
  }
}

if (va('escasez')) {
  // solo llega lo que se pudo pagar. Se compara, casa por casa y día por día, lo que entró con lo que se pagó afuera
  const hasta = (W, n) => {
    while (W.day < D1) {
      if (n) M.previa(W, n, D1);
      M.step(W);
      W.ev = [];
      if (W.day === D1 && n) M.previa(W, n, D1);
    }
    return W;
  };
  const mide = (k, prepara, antes) => {
    const W = hasta(nace([k]), antes),
      id = PAPEL[k],
      K = k === 'super' ? 'Comida comprada afuera' : 'Compra mayorista',
      q0 = (W.nohay && W.nohay[id] && W.nohay[id][K]) || 0,
      Z = { pag: 0, rec: 0, gratis: [] };
    if (prepara) prepara(W);
    const foto = () =>
      k === 'super'
        ? Object.fromEntries(
            M.hogaresHabitados(W)
              .filter(h => W.a[h].al)
              .map(h => [h, W.a[h].al.slice()])
          )
        : { [PAPEL.super]: W.a[PAPEL.super].st.slice() };
    let a = foto(),
      ps = (k === 'super' ? W.ps : W.pd).slice();
    Z.R = vive(W, [id], 120, (W, ev) => {
      const b = foto();
      for (const h in a) {
        if (!b[h]) continue;
        const p = M.sum(ev.filter(e => e.f === h && e.t === 'ext' && e.k === K).map(e => e.x));
        let r = 0;
        a[h].forEach((x, i) => {
          if (i !== LECHE && b[h][i] > x + 1e-9) r += (b[h][i] - x) * ps[i];
        });
        /* la leche puede ser de la vaca de la casa */ Z.pag += p;
        Z.rec += r;
        if (r > 1 && p < 0.01) Z.gratis.push(`${h} el día ${W.day}, por ${r.toFixed(1)}`);
      }
      a = b;
      ps = (k === 'super' ? W.ps : W.pd).slice();
    });
    Z.quiso = ((W.nohay && W.nohay[id] && W.nohay[id][K]) || 0) - q0;
    Z.come = come(W);
    Z.W = W;
    return Z;
  };
  const t = Z => `quiso ${Z.quiso | 0}, pagó afuera ${Z.pag | 0}, entró por ${Z.rec | 0}`,
    entra = (n, Z) => {
      J.ve(
        !Z.gratis.length && Z.rec <= Z.pag * 1.02 + 1,
        `${n}: no entra nada que no se haya pagado (${t(Z)})${Z.gratis.length ? ': ' + Z.gratis.slice(0, 4).join('; ') : ''}`
      );
      cinco(n, Z.R, []);
    };
  const A = mide('super'),
    B = mide('super', null, { dol: 2 });
  entra('sin súper', A);
  entra('sin súper y casi sin dólares', B);
  J.ve(
    A.pag > 1000 && A.rec > A.pag * 0.7,
    `sin súper: lo que se paga afuera llega a las casas (${pc(A.rec / A.pag)} de lo pagado, a los precios de acá)`
  );
  J.ve(
    B.pag / B.quiso < A.pag / A.quiso - 0.1 && B.come < A.come - 0.1,
    `casi sin dólares se trae menos y se come menos: se pagó ${pc(B.pag / B.quiso)} de lo que se quiso (con dólares, ${pc(A.pag / A.quiso)}) y se come ${pc(B.come)} (con dólares, ${pc(A.come)})`
  );
  const C = mide('mayorista'),
    D = mide('mayorista', W => M.setRule(W, 'aut', 0));
  entra('sin distribuidora', C);
  entra('sin distribuidora y con las importaciones prohibidas', D);
  J.ve(
    C.pag > 1000 && D.pag < 1 && D.rec < 1 && D.come < C.come - 0.3,
    `con las importaciones prohibidas el súper no trae nada y la góndola se vacía: pagó ${D.pag | 0} y entró ${D.rec | 0}; se come ${pc(D.come)} (pudiendo importar, ${pc(C.come)})`
  );
  if (TODO)
    for (const [n, Z] of [
      ['sin súper', A],
      ['sin súper y casi sin dólares', B],
      ['sin distribuidora', C],
      ['sin distribuidora, sin importar', D]
    ])
      cuenta(n, Z.W);
}

if (va('cambios')) {
  // leyes, golpes, órdenes y cambios de régimen: el lugar que no está sigue sin recibir nada
  const SIN = ['taller', 'super', 'inmobiliaria', 'electro'],
    F = ids(SIN),
    W0 = nace(SIN);
  while (W0.day < D1) {
    M.step(W0);
    W0.ev = [];
  }
  const TODA = [0, 1, 2, 3, 4, 5, 6],
    ley = (W, ...reg) => {
      const R = reg.map(r => M.revisa(W, r));
      return R.some(r => typeof r === 'string') ? false : !!M.sanciona(W, { tit: 'x', txt: 'x', reg: R });
    },
    alguien = W => W.p.find(p => p.t === 'activo' && p.age > 20 && !p.fijo);
  const G = {
      'cambios de régimen': {},
      golpes: {},
      'acciones sobre el lugar que no está': {},
      leyes: {},
      'reglas llevadas al extremo': {},
      'dos cambios a la vez': {}
    },
    debe = new Set(); // debe: los que tienen que haberse hecho, o la prueba no prueba nada
  for (const r of ['estado', 'trab', 'nada']) {
    G['cambios de régimen'][r] = W => M.regime(W, r, 0);
    G['cambios de régimen'][r + ' y vuelta como antes'] = W => M.regime(W, r, 50) && 'v';
    G['cambios de régimen'][r + ' y vuelta repartido entre todos'] = W => M.regime(W, r, 0) && 't';
  }
  for (const k of Object.keys(G['cambios de régimen'])) debe.add(k);
  for (const k of Object.keys(M.SHOCKS)) G.golpes[k] = W => M.shock(W, k);
  for (const k of ['sequia', 'deva', 'bono', 'exodo', 'cierran', 'petro']) debe.add(k);
  for (const f of F)
    Object.assign(G['acciones sobre el lugar que no está'], {
      ['expropiar ' + f]: W => M.expropriate(W, f, 'gob', 0),
      ['dárselo a quienes trabajan ' + f]: W => M.expropriate(W, f, 'trab', 50),
      ['privatizar ' + f]: W => M.privatize(W, f),
      ['bolsa ' + f]: W => M.goPublic(W, f, 30),
      ['acciones nuevas ' + f]: W => M.issue(W, f, 30),
      ['capital de afuera ' + f]: W => M.invest(W, f, 'amplia', 100),
      ['comprar acciones de ' + f]: W => M.compraAcc(W, M.hogaresHabitados(W)[0], f, 100),
      ['mandar gente a ' + f]: W => M.assign(W, alguien(W), f),
      ['préstamo a ' + f]: W => M.presta(W, f, 500),
      ['subsidio a ' + f]: W => M.ayuda(W, 'gob', f, 500),
      ['daño en ' + f]: W => M.hurtFirm(W, f, 100),
      ['aporte a la ciencia de ' + f]: W => M.sponsor(W, f, 100)
    });
  for (const f of F)
    Object.assign(G.leyes, {
      ['el Estado le paga a ' + f]: W => ley(W, { v: 'pago', de: ['gob'], a: [f], u: '$', x: 5e6, n: 'mes' }),
      [f + ' les paga a las casas']: W => ley(W, { v: 'pago', de: [f], a: ['hogares'], u: '$', x: 5e4, n: 'mes' }),
      ['cierra ' + f]: W => ley(W, { v: 'cierra', a: [f], d: TODA }),
      ['deuda de ' + f]: W => ley(W, { v: 'deuda', a: [f], x: 50 }),
      ['técnica en ' + f]: W => ley(W, { v: 'tecnica', a: [f], c: 'rinde', x: 50, queda: 1 })
    });
  Object.assign(G.leyes, {
    'subsidio a todas las empresas': W => ley(W, { v: 'pago', de: ['gob'], a: ['empresas'], u: '$', x: 2e6, n: 'mes' }),
    'las empresas pagan 5% de lo que venden': W =>
      ley(W, { v: 'pago', de: ['empresas'], a: ['gob'], u: '%', x: 5, m: 'ventas', s: 'paga' }),
    'todos arrancan igual': W => M.level(W, true),
    'la tierra, para quien la trabaja': W => W.land.o.map((x, k) => M.expLand(W, k, 'trab', 0)).some(Boolean),
    'las casas alquiladas, para el Estado': W =>
      M.hogaresHabitados(W)
        .map(h => M.expHome(W, h, 'gob', 0))
        .some(Boolean)
  });
  for (const k of ['subsidio a todas las empresas', 'las empresas pagan 5% de lo que venden', 'todos arrancan igual']) debe.add(k);
  Object.assign(G['reglas llevadas al extremo'], {
    'IVA 0': W => M.setRule(W, 'iva', 0),
    'importaciones prohibidas': W => M.setRule(W, 'aut', 0),
    'arancel 100%': W => M.setRule(W, 'ara', 100),
    'sin cupo de dólares': W => M.setRule(W, 'cup', 0),
    'dólar fijo': W => M.dolar(W, 'fijo')
  });
  Object.assign(G['dos cambios a la vez'], {
    'régimen de quienes trabajan y devaluación': W => {
      M.regime(W, 'trab', 0);
      M.shock(W, 'deva');
    },
    'sequía e importaciones prohibidas': W => {
      M.shock(W, 'sequia');
      M.setRule(W, 'aut', 0);
    },
    'se cierra un banco y se va la mitad de los jóvenes': W => {
      M.shock(W, 'cierran');
      M.shock(W, 'exodo');
    }
  });
  const corre = fn => {
    const W = structuredClone(W0),
      R = libro();
    let r,
      porLey = 0;
    R.peor = 0;
    r = fn(W);
    anota(R, W, mira(W, F, []));
    for (let d = 0; d < 40; d++) {
      if (d === 15 && (r === 'v' || r === 't')) r = M.regime(W, 'priv', 0, r === 't' ? 'todos' : undefined);
      M.step(W);
      const ev = W.ev;
      W.ev = [];
      for (const e of ev) if (/^Ley/.test(e.k)) porLey += e.x;
      R.peor = Math.max(R.peor, Math.abs(M.audit(W)));
      anota(R, W, mira(W, F, ev));
    }
    return [R, r, porLey];
  };
  const [N] = corre(() => 0);
  cinco(`sin ${SIN.join(', ')}, sin tocar nada`, N, F);
  const usd = [];
  for (const g in G) {
    const mal = [],
      nohizo = [];
    let n = 0;
    for (const k in G[g]) {
      n++;
      let R, r, porLey;
      try {
        [R, r, porLey] = corre(G[g][k]);
      } catch (e) {
        mal.push(`${k}: se rompe · ${e.message} · ${(e.stack.split('\n')[1] || '').trim()}`);
        continue;
      }
      if (debe.has(k) && (r === false || r === 0 || (/^(subsidio a todas|las empresas pagan)/.test(k) && !(porLey > 1)))) nohizo.push(k);
      if (!limpio(R, 'reservas')) usd.push(`${k}${dice(R, 'reservas')}`);
      const l = ['plata', 'numeros', 'gente', 'pagos', 'tiene'].filter(
        q => !limpio(R, q) && JSON.stringify(Object.keys(R[q])) !== JSON.stringify(Object.keys(N[q]))
      );
      /* lo que ya pasaba sin tocar nada se dijo arriba, una sola vez */ if (l.length) mal.push(`${k}${l.map(q => dice(R, q)).join('')}`);
    }
    J.ve(
      !mal.length,
      `${g} (${n}): la plata cierra cada día, los números existen y lo que no está sigue sin gente, sin pagos y sin nada${mal.length ? ' · ' + mal.slice(0, 6).join(' · ') : ''}`
    );
    if (nohizo.length) J.ve(false, `${g}: no se llegó a probar, el motor no lo hizo: ${nohizo.join(', ')}`);
  }
  J.ve(
    !usd.length,
    `después de cualquiera de esos cambios, el Banco Central no entrega dólares que no tiene${usd.length ? ' · ' + usd.slice(0, 5).join(' · ') : ''}`
  );
}
J.fin();

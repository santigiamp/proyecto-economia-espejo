/* Economía Espejo · lo que deja en el banco quien se va del pueblo.
   Lo que tiene que cumplir: quien se va se lleva de sus ahorros solo lo que los dólares del Banco Central permiten; el resto queda en su cuenta, a su nombre,
   y sale cuando vuelve a haber dólares. Sigue siendo de quien se fue: no es de ninguna casa ni de nadie del pueblo (no figura en ningún patrimonio, no paga leyes, no se hereda).
   Para el banco es un depósito como cualquier otro: cuenta para prestar, para el encaje y para comprar bonos (así lo decidió el dueño: «lo que pasa en la realidad»). Ese resto no está en la cuenta de la casa: es un monto por banco (`W.aus[banco]`), y lo que fue saliendo se suma en `W.ausS`.
   Y rinde como cualquier depósito (también lo decidió el dueño: «recomiendo que cobre» · «sí»): el día en que el banco paga «Intereses de depósitos», el resto crece con la misma tasa que cobra cualquier cliente de ese banco,
   ese interés se suma al resto, lo paga el banco (le figura entre sus intereses pagados) y no es de ninguna casa; con un encaje del 100% no rinde, como ningún depósito; y cuando vuelven los dólares sale también lo que rindió.
   Se mira TODOS los días: las reservas nunca quedan bajo cero, la plata cierra, los libros de cada banco cierran, cada banco debe lo mismo que suman las cuentas de sus clientes más el resto que guarda,
   el resto solo sube el día en que alguien se va o por ese interés (ni más ni menos) y solo baja por lo que sale hacia afuera (lo mismo que suma `W.ausS`), sin figurar como pago de ninguna casa.
   Uso: node pruebas/ausentes.js [semilla] [--gente 400] [--sin taller,super] [--dias 365]
        ... --solo "éxodo y cierra un banco"     un solo caso, con cada falla y su día (para repetir un problema)
        ... --corto                               solo los siete casos principales (para un pueblo grande, que tarda)
        ... --todo                                cuenta además cómo quedó cada pueblo
   Las reservas se vacían con un pago del Estado hacia afuera (`pay`), no tocando el número: así la plata sigue cerrando. */
'use strict';
const vm = require('vm'),
  { abre, juez } = require('./carga.js'),
  J = juez('Ahorros de quien se va'),
  ARG = process.argv.slice(2),
  pos = [],
  op = {};
for (let i = 0; i < ARG.length; i++)
  if (['--gente', '--dias', '--sin', '--solo'].includes(ARG[i])) op[ARG[i].slice(2)] = ARG[++i];
  else if (ARG[i].startsWith('--')) op[ARG[i].slice(2)] = 1;
  else pos.push(ARG[i]);
const s = +(pos[0] || 7),
  DIAS = +op.dias || 365,
  GENTE = +op.gente || 0,
  { M, c } = abre(s),
  PAPEL = vm.runInContext('PAPEL', c),
  SIN = (op.sin || '').split(',').filter(k => Object.hasOwn(PAPEL, k));
const I = vm.runInContext('({ pay, leave, arrive, ausentes, succession, closeBank, die, deCasa })', c),
  [ep, D1] = M.arranque(new Date(2026, 11, 24, 12));
M.ponFecha(ep);
const T = `semilla ${s}${GENTE ? `, ${GENTE} personas` : ''}${SIN.length ? `, sin ${SIN.join(', ')}` : ''}`,
  K = 'Ahorros que se llevan',
  B = M.BANKS,
  f1 = x => x.toFixed(1);
const nace = () => {
  const W = M.create(s, true, 'pais', { ...(SIN.length ? { sin: SIN } : {}), ...(GENTE ? { gente: GENTE } : {}) });
  while (W.day < D1) {
    M.step(W);
    W.ev = [];
  }
  M.doceJustos(W);
  return W;
};
const aus = (W, b) => (W.aus && W.aus[b]) || 0,
  resto = W => M.sum(B.map(b => aus(W, b))),
  restos = W => Object.fromEntries(B.filter(b => aus(W, b)).map(b => [b, aus(W, b)]));
// el mismo pueblo si ese resto nunca hubiera estado en el banco: sale de lo que el banco debe y de lo que tiene guardado, y la plata sigue cerrando
const sinResto = W => {
  for (const b of B) {
    const x = aus(W, b);
    if (!x) continue;
    W.aus[b] = 0;
    W.a[b].deps -= x;
    W.a[b].res -= x;
    W.a.bc.cum += x;
    W.a.ext.cum -= x;
  }
  return W;
};
const seca = (W, deja = 0) => {
    const x = (W.a.bc.usd - deja) * W.tc;
    return x > 0.01 ? I.pay(W, 'gob', 'ext', x, 'Prueba: se van los dólares') : 0;
  },
  vuelven = (W, usd) => I.pay(W, 'ext', 'gob', usd * W.tc, 'Prueba: vuelven los dólares');
const raro = o => {
  const v = [];
  const anda = (x, k, n) => {
    if (typeof x === 'number') {
      if (!Number.isFinite(x)) v.push(k);
    } else if (x && typeof x === 'object' && n < 4) for (const q in x) anda(x[q], k + '.' + q, n + 1);
  };
  anda(o, '', 0);
  return v;
};

// Lo que se mira cada día. Z junta la primera vez de cada falla, con su día. a0: el resto de cada casa antes de ese día; ev: los pagos del día
const libro = () => ({ v: {}, rojo: {}, peor: 0, min: Infinity, dmin: 0, hubo: 0, salio: 0, rindio: 0, dias: 0, floja: 0 }),
  ROJO = [],
  KI = 'Intereses de depósitos'; // rojo: cuentas bajo cero. Se cuentan aparte, al final: no son del resto de quien se fue
// La tasa que cada banco les pagó ese día a sus clientes: lo que cobró cada uno sobre lo que tenía justo antes de cobrar (se rehace hacia atrás con los pagos del día). Se toma la del medio; ig: cuántos cobraron esa misma. Si ese día no pagó intereses, 0
const tasas = (W, ev) => {
  const R = {};
  for (const b of B) {
    const l = [];
    ev.forEach((e, i) => {
      if (e.k !== KI || e.f !== b || !W.a[e.t]) return;
      let d = W.a[e.t].dep - e.x;
      for (let j = ev.length - 1; j > i; j--) {
        const q = ev[j];
        d -=
          q.k === 'Retiro de efectivo'
            ? q.t === e.t
              ? -q.x
              : 0
            : q.k === 'Depósito de efectivo'
              ? q.f === e.t
                ? q.x
                : 0
              : (q.t === e.t ? q.x : 0) - (q.f === e.t ? q.x : 0);
      }
      if (d > 1) l.push(e.x / d);
    });
    l.sort((x, y) => x - y);
    const r = l.length ? l[l.length >> 1] : 0;
    R[b] = {
      r,
      n: l.length,
      ig: l.filter(x => Math.abs(x / r - 1) < 1e-9).length,
      pago: M.sum(ev.filter(e => e.k === KI && e.f === b).map(e => e.x))
    };
  }
  return R;
};
function mira(W, Z, a0, ev) {
  const pon = t => {
      const q = t.replace(/-?\d+(\.\d+)?(e[-+]?\d+)?/g, '#'),
        z = Z.v[q] || (Z.v[q] = { t, d: W.day, n: 0 });
      z.n++;
    },
    a = Math.abs(M.audit(W));
  if (a > Z.peor) Z.peor = a;
  if (!(a < 1e-6)) pon(`la plata no cierra: desvío ${a.toExponential(1)}`);
  if (W.a.bc.usd < Z.min) {
    Z.min = W.a.bc.usd;
    Z.dmin = W.day;
  }
  if (!(W.a.bc.usd >= -1e-6)) pon(`reservas de ${W.a.bc.usd.toFixed(2)} dólares`);
  for (const k of raro(W)) pon('no es un número: ' + k);
  if (!(W.tc > 0 && W.cpi > 0)) pon('dólar o precios en cero');
  for (const b of B) {
    let d = aus(W, b);
    for (const id in W.a) if (W.a[id].bank === b) d += W.a[id].dep + (W.a[id].froz || 0);
    if (Math.abs(d - W.a[b].deps) > 1e-6)
      pon(`el banco ${b} debe ${W.a[b].deps.toFixed(2)} y las cuentas de sus clientes más el resto suman ${d.toFixed(2)}`);
    if (W.a[b].res < -0.01) pon(`el banco ${b} tiene reservas de ${W.a[b].res.toFixed(2)}`);
    if (!(aus(W, b) >= -1e-9)) pon(`en el banco ${b} quedó un resto de ${aus(W, b)}`);
    if (W.a[b].shut && aus(W, b) > 1e-9) pon(`el banco ${b}, que cerró, guarda un resto de ${aus(W, b).toFixed(2)}`);
    const L = W.lib && W.lib[b];
    if (L && L.p && L.p.d === W.day && !(L.p.dif < 1e-4)) pon(`los libros del banco ${b} no cierran: diferencia de ${L.p.dif.toFixed(4)}`);
  }
  if (!((W.ausS || 0) >= 0)) pon(`lo que salió suma ${W.ausS}`);
  for (const id in W.a) {
    const A = W.a[id];
    if (A.dep < -0.01) {
      const z = Z.rojo[id] || (Z.rojo[id] = { t: `${id} con ${A.dep.toFixed(2)}`, d: W.day, n: 0 });
      z.n++;
    }
    if (A.aus) pon(`${id} tiene en su cuenta un resto de ${A.aus}`);
  }
  if (a0) {
    const sal = (W.ausS || 0) - a0.s,
      ent = resto(W) - a0.t + sal;
    /* sal: lo que salió hoy; ent: lo que entró hoy al resto */ if (sal < -1e-9) pon(`lo que salió bajó ${(-sal).toFixed(2)}`);
    else Z.salio += sal;
    // esp: lo que tenía que rendir hoy el resto, con la tasa que cobraron los clientes de cada banco. Si ese día además salió una parte, vale haber rendido antes o después de salir
    const r = tasas(W, ev),
      e1 = M.sum(B.map(b => a0.b[b] * r[b].r)),
      e2 = M.sum(B.map(b => (aus(W, b) * r[b].r) / (1 + r[b].r))),
      esp = Math.abs(ent - e2) < Math.abs(ent - e1) ? e2 : e1,
      tol = 1e-6 + 1e-9 * a0.t,
      fue = W.gone > a0.g,
      f4 = x => x.toFixed(4);
    if (B.some(b => r[b].n && r[b].ig * 2 < r[b].n)) Z.floja++;
    if (ent < -1e-6) pon(`el resto bajó ${(-ent).toFixed(2)} más de lo que salió hacia afuera`);
    else if (ent - esp > tol) {
      if (fue) Z.hubo += ent - esp;
      else
        pon(
          `el resto subió ${f4(ent)} un día en que nadie se fue, y con la tasa que cobraron los clientes del banco le tocaban ${f4(esp)} de interés`
        );
    } else if (ent - esp < -tol) pon(`el resto rindió ${f4(ent)} y con la tasa que cobraron los clientes del banco le tocaban ${f4(esp)}`);
    if (esp > 1e-9 && ent > 1e-9) {
      Z.rindio += Math.min(ent, esp);
      Z.dias++;
    }
    if (!fue && sal < 1e-9 && ev.length <= 4000)
      for (const b of B) {
        const fl = W.flu === a0.F ? W.flu : W.prev /* si hoy cerró el mes, lo pagado quedó en el mes cerrado */,
          df = ((fl && fl[b] && fl[b].out[KI]) || 0) - a0.f[b],
          cr = aus(W, b) - a0.b[b];
        if (df >= 0 && !W.a[b].shut && (df > 0 || cr > 1e-6) && Math.abs(df - r[b].pago - cr) > 1e-6)
          pon(
            `al banco ${b} le figuran ${f4(df)} de intereses de depósitos pagados hoy, y son ${f4(r[b].pago)} a sus clientes más ${f4(cr)} al resto`
          );
      }
    if (sal > 1e-6 && W.gone === a0.g && ev.some(e => e.k === K))
      pon(`la salida del resto figura como un pago de ${ev.find(e => e.k === K).f}`);
  }
}
const foto = W => ({
  t: resto(W),
  s: W.ausS || 0,
  g: W.gone,
  F: W.flu,
  b: Object.fromEntries(B.map(b => [b, aus(W, b)])),
  f: Object.fromEntries(B.map(b => [b, (W.flu[b] && W.flu[b].out[KI]) || 0]))
});
// un pueblo que vive `dias`, mirado cada día; `cada(W, i)` hace algo antes de cada día
function vive(W, dias, Z = libro(), cada) {
  mira(W, Z, null, []);
  let ult = W.day;
  /* ult: el último día en que el resto bajó, o no había resto, o no había dólares */ for (let i = 0; i < dias; i++) {
    if (cada) cada(W, i);
    const a0 = foto(W),
      s0 = Z.salio,
      u0 = W.a.bc.usd * W.tc;
    M.step(W);
    const ev = W.ev;
    W.ev = [];
    mira(W, Z, a0, ev);
    if (Z.salio > s0 || resto(W) < 0.01 || u0 < 1 || W.a.bc.usd * W.tc < 1) ult = W.day;
    else if (W.day - ult > 35 && !Z.duerme) Z.duerme = W.day;
  }
  return Z;
}
// el pueblo vive sin dólares, mirado cada día; `cada(a0, ev, V)` recibe la foto de antes, los pagos del día y cómo quedó
function seco(V, dias, Z, cada) {
  mira(V, Z, null, []);
  for (let i = 0; i < dias; i++) {
    seca(V);
    const a0 = foto(V);
    M.step(V);
    const ev = V.ev;
    V.ev = [];
    mira(V, Z, a0, ev);
    if (cada) cada(a0, ev, V);
  }
  return Z;
}
const fallas = Z => Object.values(Z.v),
  dice = Z =>
    fallas(Z).length
      ? ': ' +
        fallas(Z)
          .slice(0, 5)
          .map(z => `${z.t} (día ${z.d}${z.n > 1 ? `, ${z.n} días` : ''})`)
          .join('; ') +
        (fallas(Z).length > 5 ? `; y ${fallas(Z).length - 5} más` : '')
      : '';

const W0 = nace(),
  exodo = W => M.shock(W, 'exodo');
// ───────── casos de un año: qué se le hace al pueblo el día que empieza ─────────
const CASOS = {
  'sin tocar nada': { haz: () => 0, sobra: 1 },
  'éxodo, con los dólares que haya': {
    haz: W => {
      exodo(W);
    },
    sobra: 1
  },
  'casi sin dólares y éxodo': {
    haz: W => {
      seca(W, 20);
      exodo(W);
    }
  },
  'sin un dólar y éxodo': {
    haz: W => {
      seca(W);
      exodo(W);
    }
  },
  'sin un dólar cuatro meses, éxodo dos veces y todo desocupado se va': {
    haz: W => {
      seca(W);
      exodo(W);
      M.setRule(W, 'ida', 100);
    },
    cada: (W, i) => {
      if (i < 120) seca(W);
      if (i === 60) exodo(W);
    },
    quieto: 120
  },
  'éxodo y cierra un banco': {
    haz: W => {
      seca(W, 5);
      exodo(W);
      M.shock(W, 'cierran');
    }
  },
  'cierra un banco y después éxodo': {
    haz: W => {
      seca(W, 5);
      M.shock(W, 'cierras');
      exodo(W);
    }
  },
  'éxodo, y al mes cierra el banco donde quedó el resto': {
    haz: W => {
      seca(W);
      exodo(W);
    },
    cada: (W, i) => {
      if (i < 45) seca(W);
      if (i === 30) {
        const b = Object.keys(restos(W))[0];
        if (b) I.closeBank(W, b);
      }
    },
    quieto: 45
  },
  'éxodo y corrida al banco donde quedó el resto': {
    haz: W => {
      seca(W);
      exodo(W);
    },
    cada: (W, i) => {
      if (i < 20) seca(W);
      if (i === 1) {
        const b = Object.keys(restos(W))[0];
        if (b) M.stir(W, 'banco', b, 60);
      }
    },
    quieto: 20
  },
  'corralito y éxodo': {
    haz: W => {
      M.setRule(W, 'cor', 70);
      M.step(W);
      W.ev = [];
      seca(W, 5);
      exodo(W);
    }
  },
  'éxodo y después corralito': {
    haz: W => {
      seca(W, 5);
      exodo(W);
      M.setRule(W, 'cor', 70);
    },
    cada: (W, i) => {
      if (i === 90) M.setRule(W, 'cor', 0);
    }
  },
  'éxodo y todo pasa al Estado': {
    haz: W => {
      seca(W, 5);
      exodo(W);
      M.regime(W, 'estado', 0);
    }
  },
  'éxodo y todo pasa a quienes trabajan, y vuelta': {
    haz: W => {
      seca(W, 5);
      exodo(W);
      M.regime(W, 'trab', 0);
    },
    cada: (W, i) => {
      if (i === 40) M.regime(W, 'priv', 0, 'todos');
    }
  },
  'éxodo y sin propiedad': {
    haz: W => {
      seca(W, 5);
      exodo(W);
      M.regime(W, 'nada', 0);
    }
  },
  'éxodo y todos arrancan igual': {
    haz: W => {
      seca(W, 5);
      exodo(W);
      M.level(W, true);
    }
  },
  'dólar fijo, sin dólares y éxodo': {
    haz: W => {
      M.dolar(W, 'fijo');
      seca(W);
      exodo(W);
    }
  },
  'sin un dólar, éxodo y encaje del 0%': {
    haz: W => {
      M.setRule(W, 'enc', 0);
      seca(W);
      exodo(W);
    }
  },
  'sin un dólar, éxodo y encaje del 100%': {
    haz: W => {
      M.setRule(W, 'enc', 100);
      seca(W);
      exodo(W);
    }
  },
  'sin un dólar dos meses, éxodo, crédito al máximo y encaje del 0%': {
    haz: W => {
      M.setRule(W, 'enc', 0);
      M.setRule(W, 'cre', 250);
      seca(W);
      exodo(W);
    },
    cada: (W, i) => {
      if (i < 60) seca(W);
    },
    quieto: 60
  },
  'devaluación, importaciones al máximo y éxodo': {
    haz: W => {
      M.shock(W, 'deva');
      M.setRule(W, 'ara', 0);
      seca(W, 1);
      exodo(W);
    }
  }
};
const corre = k => {
  const C = CASOS[k],
    W = structuredClone(W0),
    Z = libro();
  C.haz(W);
  W.ev = [];
  Z.r0 = resto(W);
  Z.casas0 = Object.keys(restos(W)).length;
  Z.W = W;
  Z.q = 0;
  vive(W, DIAS, Z, (W, i) => {
    if (C.cada) C.cada(W, i);
    if (C.quieto && i === C.quieto) Z.q = Z.salio;
  });
  Z.fin = resto(W);
  return Z;
};
const CORTO = [
    'sin tocar nada',
    'sin un dólar y éxodo',
    'éxodo y cierra un banco',
    'éxodo y corrida al banco donde quedó el resto',
    'corralito y éxodo',
    'éxodo y después corralito',
    'éxodo y todo pasa al Estado'
  ],
  lista = op.solo ? [op.solo] : op.corto ? CORTO : Object.keys(CASOS);
if (op.solo && !CASOS[op.solo]) {
  console.log('Casos: ' + Object.keys(CASOS).join(' · '));
  process.exit(2);
}
const R = {};
for (const k of lista) {
  let Z;
  try {
    Z = R[k] = corre(k);
  } catch (e) {
    J.ve(false, `${T}, ${k}: se rompe · ${e.message} · ${(e.stack.split('\n')[1] || '').trim()}`);
    continue;
  }
  for (const z of Object.values(Z.rojo)) ROJO.push(`${k}: ${z.t} el día ${z.d}${z.n > 1 ? `, ${z.n} días` : ''}`);
  J.ve(
    !fallas(Z).length,
    `${T}, ${k}: ${DIAS} días con reservas sobre cero, la plata cerrada, los bancos al día y el resto quieto (reservas mínimas ${Z.min < 0 ? Z.min.toExponential(1) : f1(Z.min)} el día ${Z.dmin}; peor desvío ${Z.peor.toExponential(1)}; quedó un resto de ${f1(Z.r0)} en ${Z.casas0} banco${Z.casas0 === 1 ? '' : 's'}, rindió ${Z.rindio.toFixed(2)} en ${Z.dias} ${Z.dias === 1 ? 'día' : 'días'} de intereses, llegó a salir ${f1(Z.salio)} y al final quedan ${Z.fin.toFixed(3)})${Z.floja ? ` · ${Z.floja} días la tasa de los clientes no se pudo medir bien` : ''}${dice(Z)}`
  );
  if (CASOS[k].sobra && !SIN.length)
    J.ve(Z.hubo === 0 && Z.r0 === 0, `${T}, ${k}: con dólares de sobra nadie deja nada en el banco (${f1(Z.hubo + Z.r0)})`);
  else if (CASOS[k].sobra)
    console.log(
      `      ${T}, ${k}: a este pueblo no le sobran dólares (tenía ${f1(W0.a.bc.usd)}); sin vaciarle las reservas quedó un resto de ${f1(Z.hubo + Z.r0)}`
    );
  else if (!(Z.r0 + Z.hubo > 1)) {
    console.log(`      ${T}, ${k}: no se probó, nadie dejó un resto`);
    if (!op.solo) process.exitCode = 3;
  } else if (DIAS < (CASOS[k].quieto || 0) + 40) console.log(`      ${T}, ${k}: con ${DIAS} días no se llega a ver si el resto sale`);
  else
    J.ve(
      !Z.duerme && Z.salio > 1,
      `${T}, ${k}: cuando vuelve a haber dólares, el resto sale: nunca pasó más de un mes con dólares en el Central y el resto quieto${Z.duerme ? ` (pasó el día ${Z.duerme})` : ''} (salieron ${f1(Z.salio)}; quedan ${Z.fin.toFixed(3)}, con reservas de ${f1(Z.W.a.bc.usd)} dólares)${CASOS[k].quieto ? ` · en los ${CASOS[k].quieto} días sin dólares había salido ${f1(Z.q)}` : ''}`
    );
  if (op.todo)
    console.log(
      `      ${k}: ${Z.W.p.length} personas, precios ${Z.W.cpi.toFixed(0)}, dólar ${Z.W.tc.toFixed(2)}, reservas ${Z.W.a.bc.usd | 0}`
    );
}
J.ve(
  !ROJO.length,
  `${T}: en ninguno de esos casos una casa o un lugar queda con la cuenta bajo cero${ROJO.length ? ' · ' + ROJO.slice(0, 6).join(' · ') + (ROJO.length > 6 ? ` · y ${ROJO.length - 6} más` : '') : ''}`
);
if (!op.solo) {
  const k = 'casi sin dólares y éxodo',
    a = R[k],
    b = corre(k);
  if (a)
    J.ve(
      JSON.stringify([a.W.a, a.W.p, a.W.tc]) === JSON.stringify([b.W.a, b.W.p, b.W.tc]),
      `${T}: el mismo pueblo, con la misma semilla, da lo mismo`
    );
  if (a) {
    const g = structuredClone(a.W),
      x = JSON.stringify(g);
    M.completa(g, g);
    J.ve(JSON.stringify(g) === x, `${T}: abrir un pueblo guardado no le cambia nada`);
  }
}

// ───────── paso a paso: una casa entera se va sin dólares, y después se intenta gastar lo que dejó ─────────
if (!op.solo) {
  const W = structuredClone(W0);
  seca(W);
  let h = null,
    x0 = 0;
  for (const p of W.p.slice()) {
    if (
      !(p.age >= 18) ||
      p.fijo ||
      p.job === 'igl' ||
      !W.p.includes(p) ||
      I.deCasa(W, p.h).filter(q => q.age >= 18).length !== 1 ||
      !(W.a[p.h].dep > 50)
    )
      continue;
    const k = p.h,
      d = W.a[k].dep + (W.a[k].froz || 0) + (W.a[k].cash || 0),
      r0 = resto(W);
    if (I.leave(W, p) && resto(W) - r0 > 1 && W.a[k].np === 0) {
      h = k;
      x0 = d;
      break;
    }
  }
  if (!h) {
    console.log(`      ${T}: no se probó el paso a paso, ninguna casa pudo irse entera`);
    process.exitCode = 3;
  } else {
    const a = W.a[h],
      X = resto(W),
      b0 = a.bank,
      o0 = B.find(q => q !== b0),
      ok = Q => Math.abs(M.audit(Q || W)) < 1e-6,
      igual = () => Math.abs(resto(W) - X) < 1e-9 && ok();
    W.ev = [];
    J.ve(
      a.dep === 0 && !a.aus && X > 1 && Math.abs(aus(W, b0) - X) < 1e-9 && W.a.bc.usd > -1e-9 && ok(),
      `${T}: la casa ${h} se fue sin dólares en el Central: no se llevó nada, y en el banco ${b0} quedaron ${f1(X)} a su nombre, fuera de la cuenta de la casa (tenía ${f1(x0)}; reservas ${W.a.bc.usd.toFixed(2)})`
    );
    {
      const V = structuredClone(W),
        r = I.closeBank(V, b0);
      J.ve(
        r && Math.abs(aus(V, o0) - X) < 1e-9 && aus(V, b0) === 0 && !(V.a[h].froz > 0) && ok(V),
        `${T}: si cierra su banco, el resto pasa entero al otro banco: ni se pierde ni se duplica (${f1(aus(V, o0))} en ${o0}, ${f1(aus(V, b0))} en ${b0})`
      );
      vuelven(V, (X / V.tc) * 1.5 + 10);
      I.ausentes(V);
      J.ve(resto(V) < 1e-9 && ok(V), `${T}: y con el banco cerrado, cuando vuelven los dólares, sale igual (queda ${resto(V).toFixed(3)})`);
    }
    // el resto repartido entre los dos bancos: 30% en uno y 70% en el otro
    {
      const parte = () => {
          const V = structuredClone(W),
            m = X * 0.7;
          V.aus[b0] -= m;
          V.a[b0].deps -= m;
          V.a[b0].res -= m;
          V.aus[o0] = aus(V, o0) + m;
          V.a[o0].deps += m;
          V.a[o0].res += m;
          return V;
        },
        V = parte(),
        V2 = parte(),
        ok0 = ok(V);
      vuelven(V, (X * 0.4) / V.tc);
      const u = V.a.bc.usd * V.tc,
        ss = V.ausS || 0;
      I.ausentes(V);
      const q0 = aus(V, b0) / (X * 0.3),
        q1 = aus(V, o0) / (X * 0.7);
      J.ve(
        ok0 &&
          ok(V) &&
          V.a.bc.usd > -1e-9 &&
          Math.abs(X - resto(V) - u) < 1e-6 &&
          Math.abs(q0 - q1) < 1e-9 &&
          Math.abs((V.ausS || 0) - ss - u) < 1e-6,
        `${T}: con el resto en los dos bancos y dólares para una parte, sale esa parte repartida entre los bancos (salieron ${f1(X - resto(V))} de ${f1(X)}; a cada banco le queda el ${(q0 * 100).toFixed(1)}% y el ${(q1 * 100).toFixed(1)}% de lo suyo)`
      );
      const r = I.closeBank(V2, o0);
      J.ve(
        r && Math.abs(aus(V2, b0) - X) < 1e-9 && aus(V2, o0) === 0 && ok(V2),
        `${T}: con el resto en los dos bancos, si uno cierra, el otro queda con los dos restos sumados (${f1(aus(V2, b0))})`
      );
    }
    for (const [n, fn] of [
      ['todo pasa al Estado', V => M.regime(V, 'estado', 0)],
      ['sin propiedad', V => M.regime(V, 'nada', 0)],
      ['todo pasa a quienes trabajan', V => M.regime(V, 'trab', 0)],
      ['todos arrancan igual', V => M.level(V, true)],
      [
        'corralito',
        V => {
          M.setRule(V, 'cor', 70);
          M.step(V);
        }
      ],
      [
        'una ley que perdona deudas y cobra 50% del ahorro',
        V => {
          const L = [{ v: 'pago', de: ['hogares'], a: ['gob'], u: '%', x: 50, m: 'ahorro', s: 'paga', n: 'mes' }].map(r => M.revisa(V, r));
          M.sanciona(V, { tit: 'x', txt: 'x', reg: L });
          return seco(V, 35, libro());
        }
      ]
    ]) {
      const V = structuredClone(W),
        Z = fn(V),
        rin = Z && Z.rindio ? Z.rindio : 0;
      seca(V);
      J.ve(
        Math.abs(resto(V) - X - rin) < 1e-6 && ok(V) && !(Z && Z.v && fallas(Z).length),
        `${T}: ${n}: el resto de esa casa sigue igual (${f1(resto(V))}${rin ? `, que son los ${f1(X)} más ${rin.toFixed(2)} de intereses de 35 días` : ''})${Z && Z.v ? dice(Z) : ''}`
      );
    }
    // una familia nueva ocupa esa casa
    I.arrive(W, h, Object.assign([], { force: 1 }));
    const lleg = a.dep,
      n1 = a.np;
    seca(W);
    J.ve(
      n1 > 0 && igual() && lleg > 0 && !a.aus,
      `${T}: llega una familia nueva a esa casa con ${f1(lleg)}: el resto de quien se fue sigue aparte (${f1(resto(W))})`
    );
    {
      const V = sinResto(structuredClone(W)),
        ids = Object.keys(W.a).filter(id => ['hogar', 'empresa', 'iglesia'].includes(W.a[id].k)),
        sinR = M.wealth(V, h),
        conR = M.wealth(W, h),
        peor = Math.max(...ids.map(id => Math.abs(M.wealth(W, id) - M.wealth(V, id)))),
        tot = M.sum(M.hogares(W).map(k => M.wealth(W, k)));
      J.ve(
        ok(V) && Math.abs(conR - sinR) < 0.01 && peor < 0.01,
        `${T}: el resto no figura en el patrimonio de nadie del pueblo, tampoco en el de la familia nueva (figura con ${f1(conR)}; sin el resto ajeno serían ${f1(sinR)}; entre ${ids.length} casas y lugares, la mayor diferencia es ${peor.toFixed(3)}; todas las casas juntas tienen ${f1(tot)})`
      );
    }
    {
      const V = structuredClone(W),
        L = [M.revisa(V, { v: 'pago', de: [h], a: ['gob'], u: '%', x: 10, m: 'patrimonio', s: 'paga', n: 'mes' })],
        V2 = sinResto(structuredClone(W)),
        cuanto = Q => (typeof L[0] === 'string' ? NaN : M.leLlega(Q, { reg: L, cum: {}, ctl: 100, mul: 0 }, h).paga.mes),
        c1 = cuanto(V),
        c2 = cuanto(V2);
      if (typeof L[0] === 'string' || !Number.isFinite(+c1))
        console.log(
          `      ${T}: no se probó cuánto le cobra una ley sobre el patrimonio (${typeof L[0] === 'string' ? L[0] : JSON.stringify(c1)})`
        );
      else
        J.ve(
          c2 > 0 && Math.abs(c1 - c2) < 0.01,
          `${T}: una ley que cobra 10% del patrimonio no le cobra a la familia nueva por el resto ajeno (le cobraría ${f1(c1)} por mes; sin el resto serían ${f1(c2)})`
        );
    }
    // para el banco el resto es un depósito más. Se compara con el mismo pueblo sin el resto (`sinResto`) y con el mismo pueblo donde esa plata es el depósito de una casa cliente del mismo banco
    const vecino = V => {
      const b = Object.keys(restos(V))[0],
        x = aus(V, b),
        k = M.hogaresHabitados(V).find(q => V.a[q].bank === b && q !== h) || M.hogaresHabitados(V).find(q => V.a[q].bank === b);
      if (!k) return null;
      V.aus[b] = 0;
      V.a[k].dep += x;
      V.a[k].cum += x;
      V.a.ext.cum -= x;
      return V;
    };
    {
      const V = structuredClone(W),
        b = Object.keys(restos(V))[0],
        r1 = M.cupoDeCredito(V, b),
        V3 = vecino(structuredClone(W)),
        r3 = V3 ? M.cupoDeCredito(V3, b) : NaN;
      sinResto(V);
      const r2 = M.cupoDeCredito(V, b);
      J.ve(
        V3 && ok(V3) && Math.abs(r1 - r3) < 0.01 && r1 > r2 + 0.01,
        `${T}: para prestar, el banco cuenta el resto como cualquier depósito (puede prestar ${f1(r1)}; si esa plata fuera el depósito de un vecino, ${f1(r3)}; si no estuviera, ${f1(r2)})`
      );
      const V4 = structuredClone(W);
      M.setRule(V4, 'enc', 100);
      const q1 = M.cupoDeCredito(V4, b);
      sinResto(V4);
      const q2 = M.cupoDeCredito(V4, b);
      J.ve(
        Math.abs(q1 - q2) < 0.01,
        `${T}: con un encaje del 100% el resto se guarda entero, como todo depósito: no deja prestar más (puede prestar ${f1(q1)}; sin el resto, ${f1(q2)})`
      );
    }
    // dos pueblos iguales, uno con el resto en el banco y otro sin él, los dos sin dólares: si el banco lo usa como un depósito más, con el encaje de siempre le sobran más reservas (el Central se las paga, «Intereses de pases») y no compra menos bonos, y con un encaje muy alto presta más o le pide menos al Central (cuánto puede prestar se mira aparte, con `room`)
    const usaResto = (V1, V2) => {
      const d = {},
        DT = Math.min(35, DIAS),
        ZU = libro();
      let dia = 0,
        rmin = Infinity;
      for (let i = 0; i < DT; i++) {
        const E = {};
        for (const [sg, Q] of [
          [1, V1],
          [-1, V2]
        ]) {
          seca(Q);
          const a0 = sg === 1 ? foto(Q) : null;
          M.step(Q);
          if (a0) mira(Q, ZU, a0, Q.ev);
          for (const e of Q.ev)
            if (e.f === 'bc' || e.t === 'bc' || /bonos|Préstamo nuevo/.test(e.k)) {
              if (B.includes(e.f) || B.includes(e.t)) E[e.k] = (E[e.k] || 0) + sg * e.x * (e.f === b0 || e.t === b0 ? 1 : 0);
            }
          Q.ev = [];
        }
        for (const k in E)
          if (Math.abs(E[k]) > 1e-6) {
            d[k] = (d[k] || 0) + E[k];
            if (!dia) dia = V1.day;
          }
        rmin = Math.min(rmin, ...B.flatMap(b => [V1.a[b].res, V2.a[b].res]));
      }
      const dif = k => V1.a[b0][k] - V2.a[b0][k];
      return {
        DT,
        dia,
        rmin,
        entero: Math.abs(resto(V1) - X - ZU.rindio) < 1e-6 && !fallas(ZU).length,
        rin: ZU.rindio,
        bonos: dif('bonos'),
        presto: dif('loans'),
        red: dif('red'),
        pases: d['Intereses de pases'] || 0,
        cierra: ok(V1) && ok(V2),
        txt: `tiene ${dif('bonos').toFixed(2)} más en bonos del Estado, prestó ${dif('loans').toFixed(2)} más y le debe ${dif('red').toFixed(2)} más al Central${
          Object.keys(d).length
            ? '; ' +
              Object.entries(d)
                .map(([k, x]) => `«${k}» ${x >= 0 ? '+' : ''}${x.toFixed(2)}`)
                .join(', ')
            : ''
        }`
      };
    };
    for (const [n, enc] of [
      ['con el encaje de siempre', 0],
      ['con un encaje del 97%', 97]
    ]) {
      const V1 = structuredClone(W);
      if (enc) M.setRule(V1, 'enc', enc);
      const u = usaResto(V1, sinResto(structuredClone(V1)));
      const si = enc ? u.presto + u.bonos - u.red > 0.5 * (1 - enc / 100) * X : u.pases > 0.01 && u.bonos > -0.01;
      /* con ese encaje le queda libre el 3% del resto: se mira que lo use, prestando, comprando bonos o pidiéndole menos al Central */ if (
        u.DT < 35
      ) {
        console.log(`      ${T}: no se probó si el banco usa el resto, ${n}: hacen falta 35 días`);
        continue;
      }
      J.ve(
        u.entero && u.cierra && si && u.rmin > -0.01,
        `${T}: el banco usa el resto como un depósito más, ${n}: en ${u.DT} días sin dólares el resto sigue entero (${f1(X)}, más ${u.rin.toFixed(2)} de intereses), y con él el banco ${b0} ${enc ? 'usa la parte que el encaje le deja libre: presta más, compra más bonos o le debe menos al Central que si no lo tuviera' : 'cobra más por las reservas que le sobran y no compra menos bonos'} (desde el día ${u.dia}: ${u.txt}); ningún banco quedó sin reservas (mínimo ${f1(u.rmin)})`
      );
    }
    {
      const V1 = sinResto(structuredClone(W)),
        u = usaResto(V1, structuredClone(V1));
      J.ve(
        !(u.pases > 0.01) && !(u.presto + u.bonos - u.red > 0.015 * X),
        `(control) si el banco hiciera lo mismo con el resto que sin él, la prueba lo vería (diferencias ${u.pases.toFixed(2)} y ${u.presto.toFixed(2)})`
      );
    }
    {
      const V = structuredClone(W),
        Z = libro();
      vive(V, 28, Z, V => seca(V));
      J.ve(
        Math.abs(resto(V) - X - Z.rindio) < 1e-6 && !fallas(Z).length,
        `${T}: la familia nueva vive un mes sin dólares en el pueblo: el resto no se toca (${f1(resto(V))}${Z.rindio ? `, que son los ${f1(X)} más ${Z.rindio.toFixed(2)} de intereses` : ''})${dice(Z)}`
      );
    }
    {
      const V = structuredClone(W),
        d0 = V.a[h].dep,
        R0 = resto(V),
        D = M.sum(B.map(b => V.a[b].deps));
      vuelven(V, (R0 / V.tc) * 1.5 + 10);
      const u = V.a.bc.usd,
        fl = JSON.stringify(V.flu),
        nev = V.ev.length,
        deps = JSON.stringify(Object.keys(V.a).map(id => V.a[id].dep));
      I.ausentes(V);
      J.ve(
        resto(V) < 1e-9 &&
          Math.abs(V.a[h].dep - d0) < 1e-9 &&
          Math.abs((u - V.a.bc.usd) * V.tc - R0) < 1e-6 &&
          Math.abs(D - M.sum(B.map(b => V.a[b].deps)) - R0) < 1e-6 &&
          Math.abs((V.ausS || 0) - (W.ausS || 0) - R0) < 1e-6 &&
          ok(V),
        `${T}: vuelven los dólares: sale justo el resto (${f1(R0)}), de las reservas y de los bancos, y la familia nueva queda con lo suyo (${f1(V.a[h].dep)})`
      );
      J.ve(
        JSON.stringify(V.flu) === fl && V.ev.length === nev && JSON.stringify(Object.keys(V.a).map(id => V.a[id].dep)) === deps,
        `${T}: esa salida no queda anotada como gasto ni ingreso de ninguna casa ni lugar, y no le mueve la cuenta a nadie`
      );
    }
    {
      const V = structuredClone(W),
        R0 = resto(V);
      vuelven(V, (R0 / V.tc) * 0.4);
      const u = V.a.bc.usd;
      I.ausentes(V);
      J.ve(
        V.a.bc.usd > -1e-9 && Math.abs(resto(V) - (R0 - u * V.tc)) < 1e-6 && ok(V),
        `${T}: si vuelven menos dólares que el resto, sale solo esa parte y el Central no queda bajo cero (salieron ${f1(R0 - resto(V))} de ${f1(R0)}; reservas ${V.a.bc.usd.toFixed(4)})`
      );
    }
    {
      const V = structuredClone(W),
        ad = I.deCasa(V, h)
          .filter(q => q.age >= 18)
          .slice();
      for (const p of ad) I.die(V, p, '');
      seca(V);
      J.ve(
        Math.abs(resto(V) - X) < 1e-9 && ok(V),
        `${T}: mueren los adultos de la familia nueva: ni los herederos ni el Estado reciben el resto (${f1(resto(V))}; la herencia fue de ${f1(M.sum(V.ev.filter(e => e.k === 'Herencia').map(e => e.x)))})`
      );
    }
    {
      const V = structuredClone(W);
      for (const p of I.deCasa(V, h)
        .filter(q => q.age >= 18)
        .slice())
        if (V.p.includes(p)) I.leave(V, p);
      J.ve(
        V.a[h].np > 0 || (resto(V) >= X - 1e-9 && V.a[h].dep === 0 && ok(V)),
        `${T}: la familia nueva también se va sin dólares: lo suyo se suma al resto (${f1(resto(V))}) y no se pierde nada`
      );
    }
    // el resto rinde como un depósito más
    const DR = Math.min(95, DIAS);
    if (DR < 95) console.log(`      ${T}: no se probó si el resto rinde: hacen falta 95 días`);
    else {
      const V = structuredClone(W),
        Z = libro();
      let C = null,
        tasa = 0;
      seco(V, DR, Z, (a0, ev, Q) => {
        if (!C && Q.gone === a0.g && ev.some(e => e.k === KI) && resto(Q) > a0.t + 1e-6) {
          C = { a0, ev, V: structuredClone(Q), cerro: Q.flu !== a0.F };
          tasa = tasas(Q, ev)[b0];
        }
      });
      const X1 = resto(V);
      J.ve(
        Z.dias >= 3 && Math.abs(X1 - X - Z.rindio) < 1e-6 && X1 > X && !fallas(Z).length && !Z.floja && ok(V),
        `${T}: lo que dejó quien se fue rinde como cualquier depósito: en ${DR} días sin dólares cobró intereses ${Z.dias} veces, cada vez con la misma tasa que los clientes de su banco${tasa ? ` (la primera, ${(tasa.r * 100).toFixed(4)}% en el mes, la misma que cobraron ${tasa.ig} de ${tasa.n} clientes)` : ''}, y pasó de ${f1(X)} a ${X1.toFixed(2)}; el interés se sumó al resto, lo pagó el banco y la plata cierra${dice(Z)}`
      );
      {
        const V2 = sinResto(structuredClone(V)),
          ids = Object.keys(V.a).filter(id => ['hogar', 'empresa', 'iglesia'].includes(V.a[id].k)),
          peor = Math.max(...ids.map(id => Math.abs(M.wealth(V, id) - M.wealth(V2, id))));
        J.ve(
          ok(V2) && peor < 0.01 && !ids.some(id => V.a[id].aus),
          `${T}: lo que rindió tampoco es de nadie del pueblo: sacando el resto con sus intereses, el patrimonio de ${ids.length} casas y lugares no cambia (mayor diferencia ${peor.toFixed(3)})`
        );
      }
      {
        const V2 = structuredClone(V),
          ss = V2.ausS || 0;
        vuelven(V2, (X1 / V2.tc) * 1.5 + 10);
        const u = V2.a.bc.usd;
        I.ausentes(V2);
        J.ve(
          resto(V2) < 1e-9 && Math.abs((u - V2.a.bc.usd) * V2.tc - X1) < 1e-6 && Math.abs((V2.ausS || 0) - ss - X1) < 1e-6 && ok(V2),
          `${T}: cuando vuelven los dólares sale también lo que rindió: salen ${((u - V2.a.bc.usd) * V2.tc).toFixed(2)}, que son los ${f1(X)} que quedaron más ${(X1 - X).toFixed(2)} de intereses (queda ${resto(V2).toFixed(3)})`
        );
      }
      {
        const V4 = structuredClone(W),
          Z4 = libro();
        let cob = 0;
        M.setRule(V4, 'enc', 100);
        seco(V4, 65, Z4, (a0, ev) => {
          cob += ev.filter(e => e.k === KI).length;
        });
        J.ve(
          Math.abs(resto(V4) - X) < 1e-9 && Z4.rindio === 0 && cob === 0 && !fallas(Z4).length,
          `${T}: con un encaje del 100% el resto no rinde, como ningún depósito: en 65 días sigue en ${resto(V4).toFixed(4)} y ningún cliente cobró intereses (${cob})${dice(Z4)}`
        );
      }
      if (!C) {
        console.log(`      ${T}: no se probaron los controles del interés: no hubo un día limpio de intereses`);
        process.exitCode = 3;
      } else {
        const otra = fn => {
            const Q = structuredClone(C.V),
              Z = libro(),
              d = aus(Q, b0) - C.a0.b[b0];
            fn(Q, d);
            mira(Q, Z, { ...C.a0, F: C.cerro ? null : Q.flu }, C.ev);
            return [
              fallas(Z)
                .map(z => z.t)
                .join(' · '),
              ok(Q)
            ];
          },
          limpio = otra(() => 0)[0];
        const [n1, c1] = otra((Q, d) => {
            Q.aus[b0] -= d;
            Q.a[b0].deps -= d;
            Q.a[b0].cum += d;
            Q.a.ext.cum -= d;
          }),
          [n2, c2] = otra((Q, d) => {
            Q.aus[b0] += d;
            Q.a[b0].deps += d;
            Q.a[b0].cum -= d;
            Q.a.ext.cum += d;
          }),
          kc = M.hogaresHabitados(C.V).find(q => C.V.a[q].bank === b0),
          [n3, c3] = kc
            ? otra((Q, d) => {
                Q.aus[b0] -= d;
                Q.a[kc].dep += d;
                Q.a[kc].cum += d;
                Q.a.ext.cum -= d;
              })
            : ['', false],
          [n4] = otra((Q, d) => {
            const fl = C.cerro ? Q.prev : Q.flu;
            fl[b0].out[KI] -= d;
          });
        J.ve(
          !limpio && c1 && /le tocaban/.test(n1) && c2 && /le tocaban/.test(n2) && c3 && /le tocaban/.test(n3) && /le figuran/.test(n4),
          `(control) con la plata cerrando igual, la prueba vería que el resto no rindiera, que rindiera el doble, que el interés fuera a parar a una casa (${kc}) o que el banco no lo anotara entre sus intereses pagados (día ${C.V.day})${limpio ? ' · sin tocar nada ya falla: ' + limpio : ''}`
        );
      }
    }
    {
      const V = structuredClone(W);
      V.aus[b0] = 0;
      J.ve(
        Math.abs(M.audit(V)) > 1,
        `(control) si el resto desapareciera, la prueba lo vería: la plata dejaría de cerrar por ${f1(Math.abs(M.audit(V)))}`
      );
      const Z = libro(),
        V2 = structuredClone(W),
        a0 = foto(V2);
      V2.aus[b0] -= 10;
      V2.a[h].dep += 10;
      mira(V2, Z, a0, []);
      J.ve(fallas(Z).length > 0, `(control) si la familia nueva se quedara con 10 del resto, la prueba lo vería`);
      const V3 = structuredClone(W),
        w0 = M.wealth(V3, h);
      V3.a[h].dep += X;
      V3.aus[b0] = 0;
      J.ve(
        M.wealth(V3, h) - w0 > X - 0.01,
        `(control) si el resto volviera a la cuenta de la casa, figuraría en el patrimonio de la familia nueva`
      );
    }
  }
}
{
  const sp = process.exitCode === 3;
  J.fin();
  if (sp && !process.exitCode) process.exitCode = 3;
}

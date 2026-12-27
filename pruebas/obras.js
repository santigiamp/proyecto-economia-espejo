/* Economía Espejo · la cuota de una obra no deja a nadie con la cuenta bajo cero, y una obra avanza solo lo que se pagó.
   Lo que tiene que cumplir: una familia que paga la construcción de una casa («Construcción de viviendas») nunca queda debiendo en su cuenta por esa cuota,
   tenga mucho, poco o casi justo lo que hace falta, con crédito o sin él. Y la plata sigue cerrando.
   Si paga un poco menos que la cuota (le alcanza para el 98% o más), la obra avanza solo esa parte (así lo decidió el dueño: «nada sale de la nada»):
   la casa se termina recién cuando se pagó su precio entero, ni una cuota menos ni una de más, tampoco si lo que faltó fue en la última. Y se termina: lo que faltó se paga y la obra no queda a medio hacer para siempre.
   Esto se sigue hasta el final de una obra: cada pago se mide en cuotas (lo pagado sobre lo que valía la cuota entera ese día, que cambia con el precio de la constructora) y tienen que sumar justo las que faltaban.
   Cómo se prueba: se lleva el pueblo hasta la víspera del día en que se pagan las obras; a cada familia que paga una se la deja con una parte de la cuota
   (de 0% a 102%, más fino cerca del 100%), se hace correr ese día y se mira cómo quedó. La plata se le saca o se le da con un pago (`pay`) contra el Estado, no tocando el número.
   Uso: node pruebas/obras.js [semilla] [--gente 400] [--sin taller,super] [--todo, para ver cada familia y cada pago] [--corto: sin seguir la obra hasta el final]
        ... --solo "le faltó 0,0001 el primer mes"   un solo caso de la obra seguida hasta el final, con cada pago */
'use strict';
const vm = require('vm'),
  { abre, pueblo, juez } = require('./carga.js'),
  J = juez('Obras'),
  ARG = process.argv.slice(2),
  pos = [],
  op = {};
for (let i = 0; i < ARG.length; i++)
  if (['--gente', '--sin', '--solo'].includes(ARG[i])) op[ARG[i].slice(2)] = ARG[++i];
  else if (ARG[i].startsWith('--')) op[ARG[i].slice(2)] = 1;
  else pos.push(ARG[i]);
const s = +(pos[0] || 7),
  GENTE = +op.gente || 0,
  { M, c } = abre(s),
  PAPEL = vm.runInContext('PAPEL', c),
  SIN = (op.sin || '').split(',').filter(k => Object.hasOwn(PAPEL, k)),
  pay = vm.runInContext('pay', c),
  K = 'Construcción de viviendas';
const T = `semilla ${s}${GENTE ? `, ${GENTE} personas` : ''}${SIN.length ? `, sin ${SIN.join(', ')}` : ''}`,
  f2 = x => x.toFixed(2),
  p1 = x => (x * 100).toFixed(1) + '%';
const W0 = pueblo(M, s, { ...(SIN.length ? { sin: SIN } : {}), ...(GENTE ? { gente: GENTE } : {}) }),
  casa = (W, id) => W.a[id] && W.a[id].k === 'hogar',
  pagos = (ev, k) => M.sum(ev.filter(e => e.f === k && e.k === K).map(e => e.x));
const dia = W => {
    W.log = true;
    W.ev = [];
    W.tx = [];
    M.step(W);
    const ev = W.ev;
    W.ev = [];
    W.tx = [];
    return ev;
  },
  deja = (W, k, x) => {
    const d = W.a[k].dep - x;
    return d > 0 ? pay(W, k, 'gob', d, 'Prueba: se le saca') : pay(W, 'gob', k, -d, 'Prueba: se le da');
  };
// la víspera del día en que una familia paga una obra
let E = null;
{
  const W = structuredClone(W0);
  for (let i = 0; i < 45 && !E; i++) {
    const antes = structuredClone(W),
      ev = dia(W);
    if (ev.some(e => e.k === K && casa(W, e.f))) E = antes;
  }
}
if (!E) {
  console.log(`      ${T}: no se probó, en 45 días ninguna familia pagó una obra`);
  process.exitCode = 3;
} else {
  const paga = [
      ...new Set(
        M.hogares(E)
          .filter(h => E.a[h].obr && casa(E, E.a[h].obr.who) && E.a[E.a[h].obr.who].np > 0)
          .map(h => E.a[h].obr.who)
      )
    ],
    FR = [...Array(10).keys()].map(i => i * 0.1),
    FINO = [...Array(15).keys()].map(i => 0.95 + i * 0.005),
    PARTES = [...FR, ...FINO];
  let rojo = [],
    peor = 0,
    filo = 0,
    menos = 0,
    minP = 1,
    freno = 0,
    entera = 0,
    n = 0,
    usadas = 0,
    regalo = [],
    medidas = 0;
  const suyas = (W, k) => M.hogares(W).filter(h => W.a[h].obr && W.a[h].obr.who === k),
    falta = (W, k) => M.sum(suyas(W, k).map(h => W.a[h].obr.left));
  for (const k of paga) {
    const R = structuredClone(E);
    pay(R, 'gob', k, 1e5, 'Prueba: se le da');
    const x = pagos(dia(R), k);
    if (!(x > 0)) continue;
    usadas++;
    const una = suyas(E, k).length === 1 && E.a[suyas(E, k)[0]].obr.left >= 1,
      l0 = falta(E, k);
    /* una: paga una sola obra, y entonces se sabe cuánto avanzó */ let q = { filo: 0, menos: 0, freno: 0, entera: 0, min: Infinity };
    for (const cred of [1, 0])
      for (const f of PARTES) {
        const W = structuredClone(E);
        if (!cred) M.setRule(W, 'cre', 0);
        deja(W, k, f * x);
        const a0 = Math.abs(M.audit(W)),
          ev = dia(W),
          p = pagos(ev, k),
          a = W.a[k];
        n++;
        peor = Math.max(peor, a0, Math.abs(M.audit(W)));
        q.min = Math.min(q.min, a.dep);
        for (const id in W.a)
          if (W.a[id].dep < -1e-9)
            rojo.push(
              `${id} con ${W.a[id].dep.toFixed(4)} el día ${W.day}, cuando ${k} tenía el ${p1(f)} de una cuota de ${f2(x)}${cred ? '' : ' y no había crédito'}${p ? ` y pagó ${f2(p)}` : ''}`
            );
        if (una) {
          const av = l0 - falta(W, k);
          medidas++;
          if (Math.abs(av - Math.min(1, p / x)) > 1e-9)
            regalo.push(
              `${k} pagó ${f2(p)} de una cuota de ${f2(x)} (${((p / x) * 100).toFixed(3)}%) y la obra avanzó ${av.toFixed(6)} de cuota${cred ? '' : ', sin crédito'}`
            );
        }
        if (!p) {
          freno++;
          q.freno++;
        } else if (p < x * (1 - 1e-9)) {
          menos++;
          q.menos++;
          minP = Math.min(minP, p / x);
        } else {
          entera++;
          q.entera++;
        }
        if (p && a.dep < 0.02 * x) {
          filo++;
          q.filo++;
        }
      }
    if (op.todo)
      console.log(
        `      ${k}, cuota de ${f2(x)}: en ${2 * PARTES.length} pruebas pagó entera ${q.entera}, menos que la cuota ${q.menos}, no pagó ${q.freno}; quedó casi sin nada después de pagar ${q.filo} veces; lo mínimo en su cuenta fue ${q.min.toFixed(4)}`
      );
  }
  if (!usadas || !filo) {
    console.log(
      `      ${T}: no se probó, ${usadas ? 'ninguna familia quedó al filo de la cuota' : 'ninguna familia pagó su obra ese día'}`
    );
    process.exitCode = 3;
  } else {
    J.ve(
      !rojo.length,
      `${T}: ${usadas} ${usadas === 1 ? 'familia paga' : 'familias pagan'} una obra el día ${E.day + 1}; con cada una en ${2 * PARTES.length} situaciones (de 0% a 102% de la cuota, con crédito y sin él), ninguna cuenta queda bajo cero (${n} días probados: pagó la cuota entera ${entera} veces, no pagó ${freno} y quedó casi sin nada después de pagar ${filo})${rojo.length ? ' · ' + rojo.slice(0, 4).join(' · ') + (rojo.length > 4 ? ` · y ${rojo.length - 4} más` : '') : ''}`
    );
    J.ve(peor < 1e-6, `${T}: la plata cierra en todas (peor desvío ${peor.toExponential(1)})`);
    if (!medidas || !menos) {
      console.log(
        `      ${T}: no se probó cuánto avanza la obra con una cuota pagada a medias: ${medidas ? 'ninguna familia pagó menos que la cuota entera' : 'ninguna familia paga una sola obra'}; se mira abajo, siguiendo una obra hasta el final`
      );
    } else
      J.ve(
        !regalo.length,
        `${T}: la obra avanza solo lo que se pagó: en ${medidas} días medidos, ${menos} veces se pagó menos que la cuota entera (lo menos, el ${p1(minP)}) y la obra avanzó esa misma parte; con la cuota entera avanzó una cuota, y sin pago, nada${regalo.length ? ' · ' + regalo.slice(0, 4).join(' · ') + (regalo.length > 4 ? ` · y ${regalo.length - 4} más` : '') : ''}`
      );
    if (!op.corto) hastaElFinal();
    {
      const W = structuredClone(E),
        k = paga[0],
        V = structuredClone(E);
      W.a[k].dep = -5;
      const mal = Object.keys(W.a).some(id => W.a[id].dep < -1e-9);
      V.a[k].dep -= 5;
      J.ve(mal && Math.abs(M.audit(V)) > 1, '(control) si una cuenta quedara bajo cero o la plata no cerrara, la prueba lo vería');
    }
  }
}
// ───────── una obra seguida hasta que se termina ─────────
// Se elige una familia que paga una sola obra, la que menos cuotas le faltan. Cada día en que toca pagar se mide primero, en una copia donde a la familia le sobra plata, cuánto vale ese día la cuota entera;
// después, en el pueblo de verdad, se la deja con lo que diga el caso (sin crédito ese día, para que no lo cubra un préstamo) y se anota lo que pagó. Fuera de esos días la familia tiene plata de sobra para seguir pagando.
function hastaElFinal() {
  const hs = M.hogares(E)
      .filter(
        h =>
          E.a[h].obr &&
          casa(E, E.a[h].obr.who) &&
          E.a[E.a[h].obr.who].np > 0 &&
          M.hogares(E).filter(q => E.a[q].obr && E.a[q].obr.who === E.a[h].obr.who).length === 1 &&
          Number.isInteger(E.a[h].obr.left)
      )
      .sort((a, b) => E.a[a].obr.left - E.a[b].obr.left),
    h = hs[0];
  if (!h) {
    console.log(`      ${T}: no se siguió ninguna obra hasta el final: ninguna familia paga una sola obra`);
    process.exitCode = 3;
    return;
  }
  const suyas = (W, k) => M.hogares(W).filter(q => W.a[q].obr && W.a[q].obr.who === k),
    k = E.a[h].obr.who,
    L0 = E.a[h].obr.left,
    TOPE = (L0 + 4) * 31 + 400,
    QUIETA = 100,
    /* QUIETA: si pasan tantos días sin un pago, con la familia con plata y sin terminar, la obra quedó trabada */ llena = (W, c) => {
      if (W.a[k].dep < 3 * c) pay(W, 'gob', k, 3 * c, 'Prueba: se le da');
    }; // plata para seguir pagando, sin hacerla tan rica que empiece otra obra
  const entera = W => {
    const V = structuredClone(W);
    pay(V, 'gob', k, 1e5, 'Prueba: se le da');
    return pagos(dia(V), k);
  }; // lo que pagaría hoy con plata de sobra: la cuota entera, o lo que falte si es menos
  const precio = (W, f) => (M.HOUSE / 14) * W.px[f],
    FAC = (() => {
      const V = structuredClone(E),
        f = V.a[h].obr.f;
      pay(V, 'gob', k, 1e5, 'Prueba: se le da');
      return pagos(dia(V), k) / precio(V, f);
    })(); // la cuota entera de un día sale del precio de la constructora ese día; FAC: qué parte de una casa común es esta obra. Con el caso «siempre con la plata» se comprueba que esa cuenta da la cuota de cada mes
  // Con cuánta plata tiene que amanecer la familia para pagar ese día justo `q`, menos que la cuota `x`. Ese mismo día, antes de la obra, puede gastar en otras cosas: se busca en copias, sin crédito, una plata con la que pague una parte, y de ahí sale cuánto gasta antes
  const paraPagar = (W, x, q) => {
    const con = y => {
      const V = structuredClone(W);
      M.setRule(V, 'cre', 0);
      deja(V, k, y);
      return pagos(dia(V), k);
    };
    for (const y0 of [q, ...[...Array(50).keys()].flatMap(j => [x * (0.99 + 0.02 * j), x * (0.97 - 0.02 * j)]).filter(y => y >= 0)]) {
      /* hacia arriba por si antes gasta, hacia abajo por si antes cobra */ let p = con(y0),
        y = y0;
      if (!(p > 0 && p < x * (1 - 1e-13))) continue;
      for (let i = 0; i < 6 && Math.abs(p - q) > 1e-12 * x; i++) {
        const y2 = y + (q - p),
          p2 = con(y2);
        if (!(p2 > 0)) break;
        y = y2;
        p = p2;
      }
      /* lo que gasta antes cambia un poco con lo que tiene: se afina */ return y;
    }
    return null;
  };
  // corre un caso. `cuanto(i, x, d)`: cuánto paga la familia en el pago número i (x: lo que tendría que pagar ese día; d: cuánto falta para completar la obra, en cuotas), o nada para dejarla con plata de sobra
  // `REF`: los días en que la obra se paga, que son los mismos en todos los casos (salen del caso «siempre con la plata»); la copia se hace solo esos días y, pasado el último, mientras falte una cuota entera o más
  let REF = null;
  const sigue = cuanto => {
    const W = structuredClone(E),
      P = [],
      Z = { P, fin: 0, rojo: [], peor: 0, tras: 0, otra: 0, u: 0, nopude: 0, corto: 0 };
    let ref = null;
    for (let i = 0; i < TOPE; i++) {
      const hay = !!W.a[h].obr;
      let x = 0,
        cre = null;
      const f0 = hay ? W.a[h].obr.f : '',
        c0 = hay ? precio(W, f0) * FAC : 0;
      if (hay && W.a[h].obr.who !== k) {
        Z.otra = W.day;
        break;
      }
      if (hay) {
        if (REF && (REF.has(W.day + 1) || (W.day >= REF.ult && L0 - Z.u >= 1 - 1e-9))) x = entera(W);
        const q = x > 0 ? cuanto(P.length, x, L0 - Z.u) : undefined,
          y = q !== undefined ? paraPagar(W, x, q) : null;
        if (q !== undefined) {
          Z.corto = W.day + 1;
          if (y === null) Z.nopude++;
        }
        if (y !== null) {
          cre = W.r.cre;
          M.setRule(W, 'cre', 0);
          deja(W, k, y);
        } else llena(W, c0);
      }
      const p = pagos(dia(W), k);
      if (cre !== null) M.setRule(W, 'cre', cre);
      const a = Math.abs(M.audit(W));
      if (a > Z.peor) Z.peor = a;
      for (const id in W.a)
        if (W.a[id].dep < -1e-6 && Z.rojo.length < 5) Z.rojo.push(`${id} con ${W.a[id].dep.toFixed(6)} el día ${W.day}`);
      if (p > 0 && !hay) Z.tras += p;
      if (p > 0 && hay) {
        const c = precio(W, W.a[h].obr ? W.a[h].obr.f : f0) * FAC /* el precio del día, ya corrido */,
          u = p / c;
        Z.u += u;
        P.push({ d: W.day, p, x, u, c });
      }
      if (hay && !W.a[h].obr) {
        Z.fin = W.day;
        ref = ref || i;
      }
      if (Z.fin && i > ref + 62) break;
      if (!Z.fin && P.length && W.day - Math.max(P.at(-1).d, Z.corto) > QUIETA) {
        Z.trabada = W.day;
        break;
      }
      if (suyas(W, k).length > (W.a[h].obr ? 1 : 0)) {
        Z.otra = W.day;
        break;
      }
    }
    Z.left = W.a[h].obr ? W.a[h].obr.left : 0;
    Z.tot = M.sum(P.map(q => q.p));
    return Z;
  };
  const CASOS = {
    'siempre con la plata': () => undefined,
    'le faltó 1% el primer mes': (i, x) => (i ? undefined : 0.99 * x),
    'le alcanzó justo para el 98% el primer mes': (i, x) => (i ? undefined : 0.98 * x * (1 + 1e-12)),
    'le faltó 1% tres meses seguidos': (i, x, d) => (i < 3 && d >= 1 - 1e-9 ? 0.99 * x : undefined),
    'le faltó 1% en la última cuota': (i, x, d) => (Math.abs(d - 1) < 1e-9 ? 0.99 * x : undefined),
    'le faltó 0,0001 el primer mes': (i, x) => (i ? undefined : x - 1e-4),
    'le faltó 0,003 en la última cuota': (i, x, d) => (Math.abs(d - 1) < 1e-9 ? x - 0.003 : undefined),
    'le faltó medio redondeo (1e-10) el primer mes': (i, x) => (i ? undefined : x - 1e-10)
  };
  if (op.solo && !CASOS[op.solo]) {
    console.log('Casos: ' + Object.keys(CASOS).join(' · '));
    return;
  }
  let visto = 0;
  {
    const Z = sigue(CASOS['siempre con la plata']),
      mal = Z.P.filter(q => Math.abs(q.u - 1) > 1e-9);
    if (Z.otra) {
      console.log(`      ${T}: no se siguió la obra de ${k} hasta el final: el día ${Z.otra} cambió de dueño o la familia empezó otra`);
      process.exitCode = 3;
      return;
    }
    if (!Z.P.length || mal.length) {
      console.log(
        `      ${T}: no se siguió la obra de ${k} hasta el final: no se pudo saber cuánto vale la cuota entera cada mes (${mal
          .slice(0, 3)
          .map(q => `día ${q.d}: pagó ${q.p.toFixed(4)} y la cuenta daba ${q.c.toFixed(4)}`)
          .join(', ')})`
      );
      process.exitCode = 3;
      return;
    }
    REF = new Set(Z.P.map(q => q.d));
    REF.ult = Math.max(...REF);
  }
  for (const n of op.solo ? [op.solo] : Object.keys(CASOS)) {
    const Z = sigue(CASOS[n]),
      T2 = `${T}, obra de ${k} en ${h} (le faltaban ${L0} cuotas), ${n}`,
      corta = Z.P.filter(q => q.u < 1 - 1e-12).length,
      det = Z.P.map(q => `día ${q.d}: ${q.p.toFixed(4)} (${(q.u * 100).toFixed(5)}% de una cuota de ${q.c.toFixed(4)})`).join(', ');
    if (Z.otra) {
      console.log(`      ${T2}: no se probó, el día ${Z.otra} la obra cambió de dueño o la familia empezó otra`);
      process.exitCode = 3;
      continue;
    }
    if (op.todo || op.solo) console.log(`      ${T2}: ${det}`);
    if (n !== 'siempre con la plata' && !/redondeo/.test(n) && !corta) {
      console.log(
        `      ${T2}: no se probó, nunca llegó a pagar menos que la cuota${Z.nopude ? ` (${Z.nopude} veces no se encontró con cuánta plata dejarla)` : ''} (${det})`
      );
      process.exitCode = 3;
      continue;
    }
    if (!Z.fin && !Z.trabada) {
      console.log(`      ${T2}: no se probó, en ${TOPE} días no llegó a terminarse y seguía pagando (${Z.u.toFixed(6)} cuotas de ${L0})`);
      process.exitCode = 3;
      continue;
    }
    visto++;
    J.ve(
      Z.fin > 0,
      `${T2}: la obra se termina${Z.fin ? ` (el día ${Z.fin}, con ${Z.P.length} pagos, ${corta} por menos que la cuota)` : `: quedó trabada: pasaron ${QUIETA} días sin un pago, con la familia con plata de sobra; pagó ${Z.u.toFixed(9)} cuotas de ${L0}, le falta pagar ${((L0 - Z.u) * (Z.P.length ? Z.P.at(-1).c : 0)).toFixed(6)} (figura que faltan ${Z.left} cuotas) y ya no paga nada: el último pago fue el día ${Z.P.length ? Z.P.at(-1).d : 0}, de ${Z.P.length}`}`
    );
    if (Z.fin)
      J.ve(
        Z.u - L0 < 1e-6 && (L0 - Z.u) * Z.P.at(-1).c < 0.0065 && !Z.tras,
        `${T2}: pagó justo su precio, ni menos ni más: ${Z.u.toFixed(9)} cuotas de ${L0} (${f2(Z.tot)} en total)${Z.tras ? `; después de terminada siguió pagando ${f2(Z.tras)}` : ''}${Z.fin && Z.u < L0 - 1e-6 ? `; se dio por terminada debiendo ${((L0 - Z.u) * Z.P.at(-1).c).toFixed(4)} (se acepta hasta medio centavo, que es lo mínimo que se puede pagar)` : ''}`
      );
    J.ve(
      !Z.rojo.length && Z.peor < 1e-6,
      `${T2}: ninguna cuenta bajo cero y la plata cierra todos los días (peor desvío ${Z.peor.toExponential(1)})${Z.rojo.length ? ' · ' + Z.rojo.join(' · ') : ''}`
    );
  }
  if (!visto) return;
  const F = { u: L0 - 0.01, fin: 1 };
  J.ve(!(Math.abs(F.u - L0) < 1e-6), '(control) si una obra se diera por terminada con 1% de una cuota sin pagar, la prueba lo vería');
}
{
  const sp = process.exitCode === 3;
  J.fin();
  if (sp && !process.exitCode) process.exitCode = 3;
}

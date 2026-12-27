/* Economía Espejo · compara el motor de dos carpetas, día por día, con la misma semilla.
   Sirve para medir un cambio del motor contra la versión anterior: la otra carpeta es una copia aparte (`git worktree add --detach /otra/carpeta <commit>`, que después se borra),
   o una copia de `motor/` e `index.html` con un solo cambio deshecho, para saber cuál de varios cambios mueve el pueblo.
   Dice si los dos pueblos son idénticos o desde qué día se separan, cuál es el primer pago distinto de ese día y qué cuentas quedaron distintas,
   y cuánto se movió al final: precios, dólar, reservas, empleo, plata de las casas y de las empresas. Se mira también el año ya vivido antes de empezar la partida.
   Uso: node pruebas/compara.js carpetaBase carpeta1 [carpeta2 ...] [--semilla 7] [--gente 400] [--sin taller,super] [--dias 365]
        «.» es este repositorio. Cada carpeta se compara contra la base. Sale con 1 si alguna se separa (no es un error: es el dato).
        --control: comprueba que la comparación puede fallar (la base contra sí misma da idéntico, y con un peso movido a mano se nota). */
'use strict';
const fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  { RAIZ } = require('./carga.js'),
  ARG = process.argv.slice(2),
  pos = [],
  op = {};
for (let i = 0; i < ARG.length; i++)
  if (['--gente', '--dias', '--sin', '--semilla'].includes(ARG[i])) op[ARG[i].slice(2)] = ARG[++i];
  else if (ARG[i].startsWith('--')) op[ARG[i].slice(2)] = 1;
  else pos.push(ARG[i]);
const s = +(op.semilla || 7),
  DIAS = +op.dias || 365,
  GENTE = +op.gente || 0,
  SIN = (op.sin || '').split(',').filter(Boolean);
if (op.control) pos.splice(0, pos.length, '.', '.');
if (pos.length < 2) {
  console.log('Uso: node pruebas/compara.js carpetaBase carpeta1 [carpeta2 ...] [--semilla 7] [--gente 400] [--sin a,b] [--dias 365]');
  process.exit(2);
}
// abre el motor de una carpeta cualquiera, igual que `abre` en carga.js
const abreEn = raiz => {
  let z = s * 7919 + 1;
  const Mt = Object.create(null);
  for (const k of Object.getOwnPropertyNames(Math)) Mt[k] = Math[k];
  Mt.random = () => (z = (z * 16807) % 2147483647) / 2147483647;
  const w = {},
    c = { window: w, console, Math: Mt, Intl, Date, performance, setTimeout, structuredClone };
  c.globalThis = c;
  vm.createContext(c);
  const l = [...fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)]
    .map(m => m[1])
    .filter(f => f.startsWith('motor/'));
  vm.runInContext(l.map(f => fs.readFileSync(path.join(raiz, f), 'utf8')).join('\n;\n') + '\n;window.Motor = Motor;', c, {
    filename: 'motor'
  });
  return w.Motor;
};
const T = `semilla ${s}${GENTE ? `, ${GENTE} personas` : ''}${SIN.length ? `, sin ${SIN.join(', ')}` : ''}`,
  pq = r => (r === 0 ? '0%' : Math.abs(r) >= 1e-5 ? (r * 100).toFixed(4) + '%' : (r * 100).toExponential(1) + '%'),
  pc = (a, b) => (b ? pq(a / b - 1) : a === b ? '0%' : 'sin base'),
  n2 = x => x.toLocaleString('es', { maximumFractionDigits: 2 });
const V = pos.map(d => {
  const raiz = d === '.' ? RAIZ : path.resolve(d),
    M = abreEn(raiz),
    [ep, d1] = M.arranque(new Date(2026, 11, 24, 12));
  M.ponFecha(ep);
  const W = M.create(s, true, 'pais', { ...(SIN.length ? { sin: SIN } : {}), ...(GENTE ? { gente: GENTE } : {}) });
  return { d, M, W, d1, ev: [], sep: null, peor: {}, aud: 0, daud: 0 };
});
const foto = v => JSON.stringify([v.W.a, v.W.tc, v.W.cpi, v.W.p.length, v.W.aus || 0, v.W.px]),
  mide = v => {
    const W = v.W,
      M = v.M,
      ad = W.p.filter(p => p.age >= 18 && p.age < 65),
      fi = (M.firmas ? M.firmas(W) : M.FIRMS).filter(f => W.a[f] && !W.a[f].shut);
    return {
      precios: W.cpi,
      dolar: W.tc,
      reservas: W.a.bc.usd,
      'gente con trabajo': W.p.filter(p => p.job).length,
      'de 18 a 64 sin trabajo': ad.filter(p => !p.job).length,
      personas: W.p.length,
      'plata de las casas': M.sum(M.hogares(W).map(h => W.a[h].dep)),
      'plata de las empresas': M.sum(fi.map(f => W.a[f].dep)),
      'préstamos de los bancos': M.sum(M.BANKS.map(b => W.a[b].loans)),
      'lo que dejó quien se fue': M.sum(M.BANKS.map(b => (W.aus && W.aus[b]) || 0))
    };
  };
const paso = v => {
  const W = v.W;
  W.log = true;
  W.ev = [];
  W.tx = [];
  v.M.step(W);
  v.ev = W.ev;
  W.ev = [];
  W.tx = [];
  if (W.day === v.d1) v.M.doceJustos(W);
  const a = Math.abs(v.M.audit(W));
  if (!(a <= v.aud)) {
    v.aud = a;
    v.daud = W.day;
  }
};
const pago = e => (e ? `${e.f} → ${e.t}, ${e.x.toFixed(6)}, «${e.k}»${e.n ? ' (' + e.n + ')' : ''}` : 'ninguno'),
  campos = (A, B) => {
    const l = [];
    for (const id of new Set([...Object.keys(A.a), ...Object.keys(B.a)])) {
      const p = A.a[id] || {},
        q = B.a[id] || {};
      for (const k of new Set([...Object.keys(p), ...Object.keys(q)]))
        if (typeof p[k] !== 'object' && typeof q[k] !== 'object' && p[k] !== q[k]) l.push(`${id}.${k}: ${p[k]} y ${q[k]}`);
    }
    return l;
  };
const B = V[0],
  FIN = B.d1 + DIAS;
if (op.control) V[1].d = '. (otra vez)';
console.log(
  `${T}: la partida empieza el día ${B.d1}; se compara desde que se crea el pueblo hasta el día ${FIN} (${DIAS} días de partida)`
);
while (B.W.day < FIN) {
  for (const v of V) paso(v);
  const f0 = foto(B);
  for (const v of V.slice(1)) {
    if (!v.sep && foto(v) !== f0) {
      let i = 0;
      while (i < B.ev.length && i < v.ev.length && JSON.stringify(B.ev[i]) === JSON.stringify(v.ev[i])) i++;
      const c = campos(B.W, v.W);
      v.sep = { d: B.W.day, i, a: B.ev[i], b: v.ev[i], n: [B.ev.length, v.ev.length], c };
    }
    if (v.sep) {
      const a = mide(B),
        b = mide(v);
      for (const k of ['precios', 'dolar', 'reservas', 'plata de las casas', 'plata de las empresas']) {
        const r = a[k] ? Math.abs(b[k] / a[k] - 1) : 0;
        if (!(r <= (v.peor[k] || [0])[0])) v.peor[k] = [r, B.W.day];
      }
    }
  }
}
if (op.control) {
  const v = V[1],
    k = v.M.hogares(v.W)[0];
  const limpio = !v.sep;
  v.W.a[k].dep += 1;
  const ve = foto(v) !== foto(B);
  console.log(
    `${limpio && ve ? 'bien' : 'MAL '}  (control) ${T}: el motor contra sí mismo da idéntico en ${DIAS} días, y con un peso movido a mano en ${k} la comparación lo ve`
  );
  process.exit(limpio && ve ? 0 : 1);
}
let dist = 0;
const m0 = mide(B);
console.log(`      base ${B.d}: mayor desvío de la plata ${B.aud.toExponential(1)} (día ${B.daud})`);
for (const v of V.slice(1)) {
  const m = mide(v);
  if (!v.sep) {
    console.log(`igual  ${T}: ${v.d} contra ${B.d}: idénticos todos los días, cuenta por cuenta`);
    continue;
  }
  dist++;
  const z = v.sep;
  console.log(
    `DISTINTO  ${T}: ${v.d} contra ${B.d}: se separan el día ${z.d} (${z.d < B.d1 ? `${B.d1 - z.d} días antes de empezar la partida` : `día ${z.d - B.d1} de la partida`})`
  );
  console.log(
    `      primer pago distinto de ese día (el número ${z.i + 1} de ${z.n[0]} y ${z.n[1]}): en ${B.d}: ${pago(z.a)} · en ${v.d}: ${pago(z.b)}`
  );
  console.log(
    `      ${z.c.length} datos de cuentas distintos al terminar ese día${z.c.length ? ': ' + z.c.slice(0, 6).join(' · ') + (z.c.length > 6 ? ' · …' : '') : ''}`
  );
  console.log(
    `      al final (día ${FIN}), ${B.d} y ${v.d}: ` +
      Object.keys(m0)
        .map(
          k =>
            `${k} ${n2(m0[k])} y ${n2(m[k])} (${m[k] === m0[k] ? 'igual' : `${m[k] > m0[k] ? '+' : ''}${(m[k] - m0[k]).toPrecision(3)}, ${pc(m[k], m0[k])}`})`
        )
        .join(' · ')
  );
  console.log(
    `      lo más que se separaron en el camino: ` +
      Object.entries(v.peor)
        .map(([k, [r, d]]) => `${k} ${pq(r)} (día ${d})`)
        .join(' · ') +
      ` · mayor desvío de la plata en ${v.d}: ${v.aud.toExponential(1)} (día ${v.daud})`
  );
}
process.exitCode = dist ? 1 : 0;

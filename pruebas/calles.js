/* Economía Espejo · pruebas de la calle: corre días enteros y mide, con el lugar, el giro y el tamaño con que se dibuja cada uno, si alguien se toca o se queda trabado.
   Uso: node pruebas/calles.js [semilla] [días] [cuánta gente, para probar también las manzanas que crecen] */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  SEM = +process.argv[2] || 7,
  DIAS = +process.argv[3] || 1,
  GENTE = +process.argv[4] || 0,
  J = juez(`Calle, semilla ${SEM}${GENTE ? ', ' + GENTE + ' personas' : ''}`),
  DT = 0.05;
const { w, M } = abre(SEM, 'pueblo/figuras.js', 'pueblo/pueblo.js'),
  P = w.Pueblo,
  W = pueblo(M, SEM, GENTE ? { gente: GENTE } : undefined);
P.world = W;
P.speed = 1;
P.still = false;
const D = P.datos3(),
  G = P._dbg();
const toca = (a, b) => {
  const d = [b.x - a.x, b.z - a.z];
  if (Math.hypot(...d) > 14) return 0;
  let m = 9;
  for (const e of [a.u, a.n, b.u, b.n]) {
    const lado = q => q.L * Math.abs(q.u[0] * e[0] + q.u[1] * e[1]) + q.A * Math.abs(q.n[0] * e[0] + q.n[1] * e[1]);
    m = Math.min(m, lado(a) + lado(b) - Math.abs(d[0] * e[0] + d[1] * e[1]));
    if (m <= 0) return 0;
  }
  return m;
}; // cuántos metros se meten uno en el otro
const caja = b => ({ x: b.x, z: b.y, u: [b.c, b.s], n: [-b.s, b.c], L: b.L, A: b.A }),
  vivos = new Map(),
  R = {};
let trabados = 0,
  viajes = 0,
  rapido = 0,
  n = 0;
for (let d = 0; d < DIAS; d++) {
  M.step(W);
  const ev = W.ev;
  W.ev = [];
  const q = ev.map((e, i) => ({ e, h: 7 + (12 * ((i * 37) % ev.length)) / Math.max(1, ev.length) })).sort((a, b) => a.h - b.h);
  for (let h = 0; h < 24; ) {
    h += DT / (h < 5 || h >= 23.5 ? 7 : P.segHora());
    while (q.length && q[0].h <= h) P.feed([q.shift().e], false, 2.6);
    P.hora = h;
    P.frame(DT);
    const v = P.vivos3(),
      V = [],
      ve = new Set();
    for (const o of v.walkers.concat(v.trucks)) {
      if (o.path && !o.hold && (o.car || !o.p) && !(o.fade < 1)) {
        const b = G.caja(o);
        if (o.x9 && o.tr === o.t9) rapido = Math.max(rapido, Math.hypot(b.x - o.x9[0], b.y - o.x9[1]) / DT);
        else if (o.x9) viajes++;
        o.x9 = [b.x, b.y];
        o.t9 = o.tr;
        o.k9 = o.k9 || 'v' + ++n;
        V.push({ k: o.k9, t: o.car ? 'auto' : o.bus ? 'colectivo' : 'camión', b: caja(b) });
      }
      if (o.fade < 1 && !o.f9) {
        o.f9 = 1;
        if (o.car || !o.p) trabados++;
      } else if (!(o.fade < 1)) o.f9 = 0;
    }
    for (const c in W.a)
      if (D.PLACES[c] && W.a[c].dur && W.a[c].dur.auto) {
        const b = D.parked(c);
        if (b) V.push({ k: 'e' + c, t: 'estacionado', b: caja(b) });
      }
    const A = v.walkers
      .concat(v.foras)
      .filter(o => o.path && !o.car && !o.hold && o.X !== undefined)
      .map(o => ({ k: 'p' + o.id, t: 'gente', b: caja({ x: o.X, y: o.Y, c: 1, s: 0, L: 0.2, A: 0.2 }) }));
    const par = (a, b) => {
      const g = toca(a.b, b.b);
      if (g <= 0.02) return;
      const k = a.k + '|' + b.k;
      ve.add(k);
      let e = vivos.get(k);
      if (!e) {
        e = { h, m: 0 };
        vivos.set(k, e);
        const t = [a.t, b.t].sort().join(' con ');
        (R[t] = R[t] || []).push(e);
      }
      e.m = Math.max(e.m, g);
    };
    for (let i = 0; i < V.length; i++) {
      for (let j = i + 1; j < V.length; j++) if (V[i].t !== 'estacionado' || V[j].t !== 'estacionado') par(V[i], V[j]);
      if (V[i].t !== 'estacionado') for (const g of A) par(V[i], g);
    }
    for (const k of vivos.keys()) if (!ve.has(k)) vivos.delete(k);
  }
}
{
  const z = G.zonas(),
    todos = [];
  let r = 7,
    igual = true;
  const az = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 600; i++) {
    const o = { i, x: az() * 900 - 450, y: az() * 600 - 300 };
    todos.push(o);
    z.pon(o, o.x, o.y);
  }
  for (let i = 0; i < 300; i++) {
    const x = az() * 900 - 450,
      y = az() * 600 - 300,
      d = az() * 70,
      f = o => Math.abs(o.x - x) < d && Math.abs(o.y - y) < d;
    if (
      z
        .de(x, y, d)
        .filter(f)
        .map(o => o.i)
        .join() !==
      todos
        .filter(f)
        .map(o => o.i)
        .join()
    )
      igual = false;
  }
  J.ve(igual, 'mirar solo la zona da lo mismo que mirar a todos, y en el mismo orden');
} // la base de que el pueblo pueda crecer: cada uno pregunta por lo que tiene cerca
const l = Object.entries(R).map(([t, e]) => `${t} ×${e.length}, hasta ${Math.max(...e.map(x => x.m)).toFixed(2)} m`);
J.ve(viajes > 0, `hubo ${viajes} viajes en ${DIAS} ${DIAS > 1 ? 'días' : 'día'}`);
J.ve(!l.length, `nadie se toca${l.length ? ': ' + l.join('; ') : ''}`);
J.ve(!trabados, `ningún viaje se corta por quedar trabado (${trabados})`);
J.ve(rapido < 16, `ningún vehículo pega un salto (hasta ${rapido.toFixed(1)} m/s)`);
J.fin();

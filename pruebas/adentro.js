/* Economía Espejo · pruebas de las casas por dentro: un día entero en cada una. Nadie atraviesa muebles ni paredes, y desde la puerta se llega a todo. */
'use strict';
const fs = require('fs'),
  path = require('path'),
  { abre, pueblo, juez, RAIZ } = require('./carga.js'),
  J = juez('Casas por dentro');
const { w, c, M } = abre(7, 'pueblo/figuras.js', 'pueblo/edificios.js'),
  W = pueblo(M, 7),
  LUG = {};
for (const m of fs.readFileSync(path.join(RAIZ, 'pueblo/pueblo.js'), 'utf8').matchAll(/\b(h\d+): [A-Z]?[^\n]{0,160}?'(country|villa)'/g))
  LUG[m[1]] = { k: m[2] };
let hora = 6;
const afuera = new Set();
w.Pueblo = c.Pueblo = {
  PLACES: LUG,
  get hora() {
    return hora;
  },
  dentro: h => W.p.filter(p => p.h === h && !p.away && !afuera.has(p.id)),
  que: () => null
};
require('vm').runInContext(fs.readFileSync(path.join(RAIZ, 'pueblo/interior.js'), 'utf8'), c, { filename: 'interior.js' });
const I = w.Interior,
  T = { mueble: 0, pared: 0, roce: 0, pasos: 0 },
  ej = {},
  sin = [];
I.world = W;
const suma = (k, d) => {
  T[k]++;
  ej[k + ' ' + d] = (ej[k + ' ' + d] || 0) + 1;
};
function casa(h, dia) {
  const p = I._t.pon(h),
    mira = (k, a) => {
      const r = I._t.camino(p, p.entrada, a),
        z = r && r[r.length - 2];
      if (!r || Math.hypot(z[0] - a[0], z[1] - a[1]) > 0.4) sin.push(h + ' ' + k);
    };
  for (const k in p.sl) for (const s of p.sl[k]) mira(k, s.ap || [s.x, s.y]);
  for (const id in p.cama) mira('cama', p.cama[id].ap);
  if (p.L.filter(o => o.n === 'planta').length < M.macetas(W, h)) sin.push(h + ' le falta una planta');
  if (!dia) return;
  const DT = 0.05,
    SEG = 12;
  hora = 6;
  for (let n = 0; n < (24 * SEG) / DT; n++) {
    hora = (6 + (n * DT) / SEG) % 24;
    if (n % 600 === 0) {
      afuera.clear();
      for (const q of W.p) if (q.h === h && q.age > 5 && (q.id * 31 + n) % 5 === 0) afuera.add(q.id);
    }
    I._t.mueve(DT);
    const g = [...I._g().values()];
    g.forEach((a, i) => {
      T.pasos++;
      const quieto = a.st && !a.w && a.mz > 0 && (a.st.ap || a.st.cama);
      if (!quieto) {
        for (const o of p.L)
          if (
            !o.piso &&
            !['silla', 'dorso', 'pata', 'tele'].includes(o.n) &&
            a.x > o.x + 0.02 &&
            a.x < o.x + o.w - 0.02 &&
            a.y > o.y + 0.02 &&
            a.y < o.y + o.d - 0.02
          )
            suma('mueble', `${h} ${o.n} ${a.k}`);
        if (a.x0 !== undefined)
          for (const m of p.mur) {
            if (m[0] === m[2]) {
              if ((a.x0 - m[0]) * (a.x - m[0]) < 0 && a.y < p.yi) suma('pared', `${h} ${a.k}`);
            } else if ((a.y0 - p.yi) * (a.y - p.yi) < 0 && !p.puertas.some(d => a.x > d[0] && a.x < d[1])) suma('pared', `${h} ${a.k}`);
          }
      }
      a.x0 = a.x;
      a.y0 = a.y;
      for (let j = i + 1; j < g.length; j++) {
        const b = g[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) < 0.26 && !(a.st && b.st && a.st.cama && b.st.cama)) suma('roce', `${h} ${a.k}/${b.k}`);
      }
    });
  }
}
for (const h of M.hogaresHabitados(W)) casa(h, true);
for (const h of M.hogaresHabitados(W)) {
  W.a[h].mac = 4 - M.macetas(W, h);
  casa(h, false);
}
const mas = k => {
    const l = Object.entries(ej)
      .filter(x => x[0].startsWith(k))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    return l.length ? ': ' + l.map(x => `${x[0].slice(k.length + 1)} ×${x[1]}`).join(', ') : '';
  },
  pc = k => ((T[k] / T.pasos) * 100).toFixed(3) + '% de los pasos';
J.ve(!sin.length, `se llega a todo, también con cuatro plantas por casa${sin.length ? ': falla en ' + sin.slice(0, 8).join(', ') : ''}`);
J.ve(!T.mueble, `nadie pasa por un mueble (${T.mueble})${mas('mueble')}`);
J.ve(!T.pared, `nadie pasa por una pared (${T.pared})${mas('pared')}`);
J.ve(T.roce / T.pasos < 0.002, `casi no se rozan (${pc('roce')})${mas('roce')}`);
J.fin();

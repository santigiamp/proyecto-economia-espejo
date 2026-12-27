/* Economía Espejo · pruebas: abre el motor y el mapa sin pantalla, con el azar fijo para que la misma semilla dé siempre lo mismo. */
'use strict';
const fs = require('fs'),
  path = require('path'),
  vm = require('vm'),
  RAIZ = path.join(__dirname, '..');
exports.RAIZ = RAIZ;
exports.scripts = () =>
  [...fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)]
    .map(m => m[1])
    .filter(f => !/^http/.test(f));
exports.abre = (semilla = 7, ...mas) => {
  // mas: qué archivos de pueblo/ se suman al motor
  let s = semilla * 7919 + 1;
  const M = Object.create(null);
  for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k];
  M.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const w = {},
    c = { window: w, console, Math: M, Intl, Date, performance, setTimeout, structuredClone };
  c.globalThis = c;
  vm.createContext(c);
  const corre = f => vm.runInContext(fs.readFileSync(path.join(RAIZ, f), 'utf8'), c, { filename: f }),
    l = exports.scripts();
  vm.runInContext(
    l
      .filter(f => f.startsWith('motor/'))
      .map(f => fs.readFileSync(path.join(RAIZ, f), 'utf8'))
      .join('\n;\n') + '\n;window.Motor = Motor;',
    c,
    { filename: 'motor' }
  );
  c.Motor = w.Motor;
  for (const f of l.filter(f => mas.includes(f))) {
    corre(f);
    for (const k in w) if (!(k in c)) c[k] = w[k];
  }
  return { w, c, M: w.Motor };
};
exports.pueblo = (M, semilla, L) => {
  const [ep, d1] = M.arranque(new Date(2026, 11, 24, 12));
  M.ponFecha(ep);
  const W = M.create(semilla, true, 'pais', L);
  while (W.day < d1) {
    M.step(W);
    W.ev = [];
  }
  M.doceJustos(W);
  return W;
}; // el pueblo del día en que empieza la partida
exports.juez = nombre => {
  let mal = 0;
  return {
    ve(ok, t) {
      if (!ok) mal++;
      console.log(`${ok ? 'bien' : 'MAL '}  ${t}`);
    },
    fin() {
      console.log(mal ? `${nombre}: ${mal} mal` : `${nombre}: todo bien`);
      process.exitCode = mal ? 1 : 0;
    }
  };
};

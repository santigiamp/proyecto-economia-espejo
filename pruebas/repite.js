/* Economía Espejo · Repite un experimento guardado, sin abrir el juego: corre los dos pueblos con las reglas y dice si da lo mismo que en el archivo.
   Uso: node pruebas/repite.js archivo.json. Las corridas con decisiones de la gente se repiten en el juego, con «Abrir un experimento guardado».
   El archivo se lee como datos: no se ejecuta nada de lo que trae. */
'use strict';
const fs = require('fs'),
  { abre } = require('./carga.js'),
  f = process.argv[2];
if (!f) {
  console.log('Uso: node pruebas/repite.js archivo.json');
  process.exit(1);
}
let o;
try {
  o = JSON.parse(fs.readFileSync(f, 'utf8'));
} catch (e) {
  console.log('Ese archivo no se pudo leer: ' + e.message);
  process.exit(1);
}
if (o.juego !== 'Economía Espejo' || !o.con || !o.sin || !Array.isArray(o.corridas)) {
  console.log('Ese archivo no es un experimento de este juego.');
  process.exit(1);
}
const { M } = abre(7),
  c = o.corridas.find(z => z.como === 'reglas' && z.fin),
  $ = x => '$ ' + Math.round(x * M.PESO).toLocaleString('es'),
  limpio = t => String(t).replace(/[\x00-\x1f\x7f-\x9f]/g, ' ');
M.ponFecha(o.con.ep);
const corre = (W, fin) => {
    let peor = 0;
    W = structuredClone(W);
    M.completa(W, W);
    while (W.day < fin) {
      M.step(W);
      W.ev = [];
      peor = Math.max(peor, Math.abs(M.audit(W)));
    }
    return [W, peor];
  },
  ce = (x, y) => Math.abs((x || 0) - (y || 0)) <= 1e-6 * Math.max(1, Math.abs(x || 0)) + 1e-4;
console.log(
  `${limpio(o.n)}\n${o.con.p.length} personas, ${o.corridas[0].fin - o.con.day} días, ${o.corridas.length} ${o.corridas.length > 1 ? 'corridas' : 'corrida'} en el archivo\n`
);
let mal = 0;
const mira = (t, W0, z) => {
  if (!z) {
    console.log(`${t}: el archivo no trae esa corrida`);
    return;
  }
  const [W, peor] = corre(W0, z.fin),
    d = Object.keys(z.cta).filter(k => !W.a[k] || !ce(W.a[k].dep, z.cta[k])),
    m = z.m.filter(h => {
      const q = W.hist.find(x => x.m === h.m);
      return !q || Object.keys(h).some(k => !ce(h[k], q[k]));
    });
  if (d.length || m.length) mal = 1;
  console.log(
    `${t}: ${d.length || m.length ? `NO dio lo mismo (${d.length} de ${Object.keys(z.cta).length} cuentas y ${m.length} de ${z.m.length} meses distintos)` : `dio lo mismo en ${Object.keys(z.cta).length} cuentas y ${z.m.length} ${z.m.length === 1 ? 'mes' : 'meses'}`}. Mayor desvío de las cuentas: ${(peor * M.PESO).toExponential(1)} pesos`
  );
  return W;
};
const S = mira('Sin el cambio', o.sin, o.base),
  C = mira('Con el cambio y las reglas del juego', o.con, c);
if (S && C && S.hist.length && C.hist.length) {
  const a = S.hist.at(-1),
    b = C.hist.at(-1);
  console.log(
    `\nÚltimo mes cerrado, sin el cambio y con él\n  Producto: ${$(a.gdpR)} y ${$(b.gdpR)}\n  Desempleo: ${a.un.toFixed(1)}% y ${b.un.toFixed(1)}%\n  Precios (índice): ${a.cpi.toFixed(1)} y ${b.cpi.toFixed(1)}`
  );
}
process.exitCode = mal;

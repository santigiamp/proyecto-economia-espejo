/* Economía Espejo · Repite un experimento guardado, sin abrir el juego: corre los dos pueblos con las reglas y dice si da lo mismo que en el archivo.
   Uso: node pruebas/repite.js archivo.json. Las corridas con decisiones de la gente se repiten en el juego, con «Abrir un experimento guardado».
   El archivo se lee como datos: no se ejecuta nada de lo que trae. */
'use strict';
const fs = require('fs'),
  { abre } = require('./carga.js'),
  archivo = process.argv[2];
if (!archivo) {
  console.log('Uso: node pruebas/repite.js archivo.json');
  process.exit(1);
}
let guardado;
try {
  guardado = JSON.parse(fs.readFileSync(archivo, 'utf8'));
} catch (error) {
  console.log('Ese archivo no se pudo leer: ' + error.message);
  process.exit(1);
}
if (guardado.juego !== 'Economía Espejo' || !guardado.con || !guardado.sin || !Array.isArray(guardado.corridas)) {
  console.log('Ese archivo no es un experimento de este juego.');
  process.exit(1);
}
const { M: motor } = abre(7),
  conReglas = guardado.corridas.find(z => z.como === 'reglas' && z.fin),
  $ = x => '$ ' + Math.round(x * motor.PESO).toLocaleString('es'),
  limpio = texto => String(texto).replace(/[\x00-\x1f\x7f-\x9f]/g, ' ');
motor.ponFecha(guardado.con.ep);
const corre = (W, fin) => {
    let peor = 0;
    W = structuredClone(W);
    motor.completa(W, W);
    while (W.day < fin) {
      motor.pasaUnDia(W);
      W.ev = [];
      peor = Math.max(peor, Math.abs(motor.revisaLasCuentas(W)));
    }
    return [W, peor];
  },
  casiIgual = (x, y) => Math.abs((x || 0) - (y || 0)) <= 1e-6 * Math.max(1, Math.abs(x || 0)) + 1e-4;
const nombreDelExperimento = limpio(guardado.n),
  personas = guardado.con.p.length,
  dias = guardado.corridas[0].fin - guardado.con.day,
  corridas = guardado.corridas.length;
console.log(
  `${nombreDelExperimento}\n${personas} personas, ${dias} días, ${corridas} ${corridas > 1 ? 'corridas' : 'corrida'} en el archivo\n`
);
let mal = 0;
const mira = (titulo, partida, z) => {
  if (!z) {
    console.log(`${titulo}: el archivo no trae esa corrida`);
    return;
  }
  const [W, peor] = corre(partida, z.fin),
    distintas = Object.keys(z.cta).filter(k => !W.a[k] || !casiIgual(W.a[k].dep, z.cta[k])),
    meses = z.m.filter(mes => {
      const mismo = W.hist.find(x => x.m === mes.m);
      return !mismo || Object.keys(mes).some(k => !casiIgual(mes[k], mismo[k]));
    });
  if (distintas.length || meses.length) mal = 1;
  const cuentas = Object.keys(z.cta).length,
    veredicto =
      distintas.length || meses.length
        ? `NO dio lo mismo (${distintas.length} de ${cuentas} cuentas y ${meses.length} de ${z.m.length} meses distintos)`
        : `dio lo mismo en ${cuentas} cuentas y ${z.m.length} ${z.m.length === 1 ? 'mes' : 'meses'}`;
  console.log(`${titulo}: ${veredicto}. Mayor desvío de las cuentas: ${(peor * motor.PESO).toExponential(1)} pesos`);
  return W;
};
const sinCambio = mira('Sin el cambio', guardado.sin, guardado.base),
  conCambio = mira('Con el cambio y las reglas del juego', guardado.con, conReglas);
if (sinCambio && conCambio && sinCambio.hist.length && conCambio.hist.length) {
  const mesSin = sinCambio.hist.at(-1),
    mesCon = conCambio.hist.at(-1);
  console.log(
    `\nÚltimo mes cerrado, sin el cambio y con él\n  Producto: ${$(mesSin.gdpR)} y ${$(mesCon.gdpR)}\n  Desempleo: ${mesSin.un.toFixed(1)}% y ${mesCon.un.toFixed(1)}%\n  Precios (índice): ${mesSin.cpi.toFixed(1)} y ${mesCon.cpi.toFixed(1)}`
  );
}
process.exitCode = mal;

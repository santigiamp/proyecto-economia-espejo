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
  let azar = semilla * 7919 + 1;
  const matematica = Object.create(null);
  for (const clave of Object.getOwnPropertyNames(Math)) matematica[clave] = Math[clave];
  matematica.random = () => (azar = (azar * 16807) % 2147483647) / 2147483647;
  const ventana = {},
    contexto = { window: ventana, console, Math: matematica, Intl, Date, performance, setTimeout, structuredClone };
  contexto.globalThis = contexto;
  vm.createContext(contexto);
  const corre = archivo => vm.runInContext(fs.readFileSync(path.join(RAIZ, archivo), 'utf8'), contexto, { filename: archivo }),
    scripts = exports.scripts();
  vm.runInContext(
    scripts
      .filter(f => f.startsWith('motor/'))
      .map(f => fs.readFileSync(path.join(RAIZ, f), 'utf8'))
      .join('\n;\n') + '\n;window.Motor = Motor;',
    contexto,
    { filename: 'motor' }
  );
  contexto.Motor = ventana.Motor;
  for (const archivo of scripts.filter(f => mas.includes(f))) {
    corre(archivo);
    for (const clave in ventana) if (!(clave in contexto)) contexto[clave] = ventana[clave];
  }
  return { w: ventana, c: contexto, M: ventana.Motor };
};
exports.pueblo = (Motor, semilla, opciones) => {
  const [fecha, primerDia] = Motor.arranque(new Date(2026, 11, 24, 12));
  Motor.ponFecha(fecha);
  const W = Motor.creaPueblo(semilla, true, 'pais', opciones);
  while (W.day < primerDia) {
    Motor.pasaUnDia(W);
    W.ev = [];
  }
  Motor.doceJustos(W);
  return W;
}; // el pueblo del día en que empieza la partida
exports.juez = nombre => {
  let mal = 0;
  return {
    ve(cumple, texto) {
      if (!cumple) mal++;
      console.log(`${cumple ? 'bien' : 'MAL '}  ${texto}`);
    },
    fin() {
      console.log(mal ? `${nombre}: ${mal} mal` : `${nombre}: todo bien`);
      process.exitCode = mal ? 1 : 0;
    }
  };
};

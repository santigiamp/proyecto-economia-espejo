/* Economía Espejo · La receta de un pueblo: pasa por el archivo, se abre en otra computadora (otro proceso, con otra hora local y otro azar) y tiene que salir el mismo pueblo, al nacer y tiempo después.
   También, que un archivo ajeno solo aporte lo que existe. Uso: node pruebas/receta.js [días después de empezar] */
'use strict';
const vm = require('vm'),
  { spawnSync } = require('child_process'),
  { createHash } = require('crypto'),
  { abre, juez } = require('./carga.js');
const HUSOS = ['Etc/GMT+11', 'Etc/GMT-13'], // dos horas locales casi a un día una de la otra
  DIAS_DESPUES = +(process.argv[2] || 60);

function abreLaReceta(azar) {
  const { M: motor, c: contexto } = abre(azar, 'agentes/nombres.js', 'pantalla/textos.js', 'pantalla/receta.js');
  return { motor, corre: codigo => vm.runInContext(codigo, contexto), contexto };
}

// ───── la otra computadora: recibe el archivo, hace nacer el pueblo y devuelve cómo quedó ─────
const huella = W => createHash('sha256').update(JSON.stringify(W)).digest('hex');
function haceElPueblo(texto, azar) {
  const { motor, contexto, corre } = abreLaReceta(azar);
  contexto.archivo = texto;
  const { nacimiento, condiciones, lugar } = corre('leeReceta(archivo)'),
    primerDia = nacimiento.dia,
    huellas = [];
  motor.ponFecha(nacimiento.epoca);
  const W = motor.creaPueblo(nacimiento.semilla, true, 'pais', lugar);
  huellas.push(huella(W));
  while (W.day < primerDia) {
    motor.previa(W, condiciones, primerDia);
    motor.pasaUnDia(W);
    motor.olvidaLosPagos(W);
  }
  motor.previa(W, condiciones, primerDia);
  motor.doceJustos(W);
  huellas.push(huella(W));
  while (W.day < primerDia + DIAS_DESPUES) motor.pasaUnDia(W);
  huellas.push(huella(W));
  return { huellas, personas: W.p.length, error: Math.abs(motor.revisaLasCuentas(W)) };
}
if (process.env.RECETA) {
  console.log(JSON.stringify(haceElPueblo(process.env.RECETA, +process.env.AZAR)));
  process.exit(0);
}

// ───── de ida y vuelta ─────
const prueba = juez('Receta'),
  { corre, contexto } = abreLaReceta(1);
const escribe = (semilla, fecha, condiciones, lugar) => {
  Object.assign(contexto, { semilla, fecha, condiciones, lugar });
  return JSON.stringify(
    corre(`escribeReceta({ texto: 'Un pueblo', nacimiento: nacimientoDelDia(leeElDia(fecha), semilla), condiciones, lugar })`)
  );
};
const CASOS = [
  ['el pueblo de siempre', escribe(7, '2026-12-28', {}, null)],
  ['otra semilla y otra fecha, con problemas', escribe(41, '2024-03-01', { tra: 2, pre: 1 }, { sin: ['taller'], parejo: 80, vive: { campo: 4 } })],
  ['1.000 personas', escribe(12, '2026-07-15', {}, { gente: 1000, vive: { campo: 3, industria: 0 }, parejo: 20, casas: { ladrillo: 4, moderna: 0 } })]
];
const distintas = new Set();
for (const [nombre, texto] of CASOS) {
  const [aca, alla] = HUSOS.map((huso, i) => {
    const salida = spawnSync(process.execPath, [__filename, DIAS_DESPUES], {
      env: { ...process.env, TZ: huso, RECETA: texto, AZAR: i + 5 },
      encoding: 'utf8'
    });
    if (salida.status) throw new Error(salida.stderr);
    return JSON.parse(salida.stdout);
  });
  distintas.add(aca.huellas[0]);
  prueba.ve(aca.huellas[0] === alla.huellas[0], `${nombre}: nace igual (${aca.personas} personas, el archivo pesa ${texto.length} letras)`);
  prueba.ve(aca.huellas[1] === alla.huellas[1], `${nombre}: es igual el día en que se empieza a jugar`);
  prueba.ve(aca.huellas[2] === alla.huellas[2], `${nombre}: sigue igual ${DIAS_DESPUES} días después`);
  prueba.ve(aca.error < 1e-6, `${nombre}: la plata cierra`);
}

prueba.ve(distintas.size === CASOS.length, 'recetas distintas dan pueblos distintos');

// ───── un archivo ajeno ─────
const lee = cambios => {
    contexto.archivo = typeof cambios === 'string' ? cambios : JSON.stringify({ ...JSON.parse(CASOS[0][1]), ...cambios });
    return corre('leeReceta(archivo)');
  },
  noSeAbre = cambios => typeof lee(cambios) === 'string';
prueba.ve(['', 'hola', '[]', 'null', '7', '{}'].every(noSeAbre), 'lo que no es un pueblo no se abre');
prueba.ve(
  [{ tipo: 'otro' }, { version: 2 }, { semilla: 'x' }, { semilla: 0 }, { empieza: '2026-02-31' }, { empieza: 'ayer' }, { lugar: 7 }].every(noSeAbre),
  'si falta algo o no se entiende, no se abre'
);
{
  const texto = CASOS[0][1].replace('"lugar":{', '"__proto__":{"x":1},"mas":"<b>","lugar":{"__proto__":{"gente":900},"nada":1,'),
    limpia = lee(texto);
  prueba.ve(
    limpia.lugar.gente === lee({}).lugar.gente && !JSON.stringify(limpia.lugar).includes('nada') && !('x' in limpia),
    'lo que el juego no conoce no entra'
  );
  const exagerado = { gente: 5000, vive: { magia: 2, campo: 99 }, sin: ['magia'], parejo: 300 },
    pasada = lee({ arranca: { tra: 9, magia: 1 }, genet: 3, lugar: exagerado });
  prueba.ve(
    pasada.lugar.gente === 1000 && pasada.lugar.vive.campo === 10 && !pasada.lugar.sin && !Object.keys(pasada.condiciones).length,
    'lo que se pasa de lo posible queda en el límite'
  );
  prueba.ve(pasada.avisos.length === 8, `y todo eso se avisa (${pasada.avisos.length}): ${pasada.avisos.join('; ')}`);
  const raro = { toString: 1 },
    MAL_ESCRITOS = [
      { gente: '300' },
      { gente: raro },
      { vive: raro },
      { vive: { campo: raro } },
      { vive: ['campo'] },
      { casas: { adobe: 3 } },
      { casas: raro },
      { parejo: null },
      { sin: 'taller' },
      { sin: [raro] },
      { cosas: [null] },
      { cosas: raro },
      { cosas: null },
      { cosas: [{ c: raro, x: 5 }] },
      { cosas: [{ c: 'libro', x: 5, desde: 'a' }] },
      { constructor: 1 }
    ];
  prueba.ve(
    MAL_ESCRITOS.every(lugar => lee({ lugar }).avisos.length > 0) && lee({ arranca: [1] }).avisos.length === 1,
    'un dato mal escrito no rompe nada, y se avisa'
  );
}
prueba.fin();

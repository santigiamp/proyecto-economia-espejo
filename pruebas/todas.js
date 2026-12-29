/* Economía Espejo · corre todas las pruebas a la vez. Uso: node pruebas/todas.js. Muestra solo lo que está mal; con --todo, cada renglón.
   Con --logica corre solo las que no abren un navegador; con --pantalla, solo las que lo abren (SIN_PLACA=1 si la máquina no tiene placa de video).
   Las de `SOLAS` abren el juego en un navegador y tienen un tope de tiempo propio: corren cuando las demás terminaron, para que la carga de todas a la vez no las haga tardar de más. */
'use strict';
const { spawn } = require('child_process'),
  fs = require('fs'),
  path = require('path'),
  { RAIZ, scripts } = require('./carga.js'),
  TODO = process.argv.includes('--todo'),
  SOLO_LOGICA = process.argv.includes('--logica'),
  SOLO_PANTALLA = process.argv.includes('--pantalla'),
  comienzo = Date.now();
const PRUEBAS = [
    ['mapa.js', '--revisa'],
    ['lugar.js'],
    ['motor.js', '7'],
    ['motor.js', '11'],
    ['motor.js', '23'],
    ['economia-sola.js', '7'],
    ['economia-sola.js', '11'],
    ['economia-sola.js', '23'],
    ['economia-sola.js', '7', '400'],
    ['partida.js', '7'],
    ['partida.js', '3'],
    ['rutina.js', '7'],
    ['indices.js', '7'],
    ['ia-sin-pantalla.js', '7'],
    ['hecho.js', '7'],
    ['calles.js', '7'],
    ['arbolado.js', '7'],
    ['casas-comunes.js', '7'],
    ['edificios.js', '7'],
    ['adentro.js'],
    ['servidor.js'],
    ['situaciones.js', '7'],
    ['piezas.js', '7'],
    ['poblacion.js', '400'],
    ['receta.js'],
    ['vacios.js', '7', '--cada', '--cosas'],
    ['vacios.js', '7', '--cada', '--servicios'],
    ['vacios.js', '11', '--juntos'],
    ['vacios.js', '7', '--escasez'],
    ['vacios.js', '23', '--cambios'],
    ['locales.js', '400'],
    ['ausentes.js', '7'],
    ['ausentes.js', '11', '--gente', '400', '--dias', '70', '--corto'],
    ['ausentes.js', '23', '--sin', 'taller,super,inmobiliaria,electro', '--dias', '200'],
    ['obras.js', '11'],
    ['obras.js', '23', '--gente', '400', '--corto'],
    ['obrafina.js', '11', '--corto'],
    ['obrafina.js', '23', '--gente', '400', '--corto'],
    ['justo.js', '11', '--gente', '400', '--corto'],
    ['compara.js', '--control', '--dias', '30'],
    ['nolugar.js', '7'],
    ['nolugar.js', '11'],
    ['nolugar.js', '23'],
    ['faltan.js', '7'],
    ['faltan.js', '11'],
    ['faltan.js', '23'],
    ['faltanmas.js', '7'],
    ['faltanmas.js', '11'],
    ['faltanmas.js', '23']
  ],
  SOLAS = [['capturas.js'], ['mallas.js'], ['pantalla.js'], ['faltan.js', '--pantalla'], ['faltanmas.js', '--pantalla']],
  uno = (argumentos, ops = []) =>
    new Promise(sigue => {
      const proceso = spawn(process.execPath, [...ops, ...argumentos], { cwd: RAIZ });
      let salida = '';
      proceso.stdout.on('data', d => {
        salida += d;
      });
      proceso.stderr.on('data', d => {
        salida += d;
      });
      proceso.on('close', c => sigue([c, salida]));
    });
(async () => {
  let mal = 0;
  const archivos = [
    ...scripts(),
    'pantalla/futuros.js',
    ...fs
      .readdirSync(path.join(RAIZ, 'tres'))
      .filter(f => f.endsWith('.js'))
      .map(f => 'tres/' + f)
  ];
  await Promise.all(
    archivos.map(async archivo => {
      const [codigo, salida] = archivo.startsWith('tres/')
        ? await new Promise(sigue => {
            const proceso = spawn(process.execPath, ['--check', '--input-type=module'], { cwd: RAIZ });
            let errores = '';
            proceso.stderr.on('data', d => {
              errores += d;
            });
            proceso.on('close', c => sigue([c, errores]));
            fs.createReadStream(path.join(RAIZ, archivo)).pipe(proceso.stdin);
          })
        : await uno([archivo], ['--check']);
      if (codigo) {
        mal++;
        console.log(`MAL  ${archivo}\n${salida}`);
      }
    })
  );
  console.log(`${archivos.length} archivos leídos`);
  const corre = async orden => {
    const [codigo, salida] = await uno(['pruebas/' + orden[0], ...orden.slice(1)]);
    if (codigo && codigo !== 3) mal++;
    const renglones = salida.trim().split('\n');
    const comoSalio = codigo === 3 ? 'SIN PROBAR' : codigo ? 'MAL ' : 'bien',
      aMostrar = TODO || (codigo === 1 && orden[0] === 'mapa.js') ? renglones : renglones.filter(x => /^MAL|Error|no se probó/.test(x));
    console.log(`\n${comoSalio}  ${orden.join(' ')}\n${aMostrar.join('\n')}`.trimEnd());
  };
  if (!SOLO_PANTALLA) await Promise.all(PRUEBAS.map(corre));
  if (!SOLO_LOGICA) for (const sola of SOLAS) await corre(sola);
  console.log(`\n${mal ? `Hay ${mal} mal` : 'Todo bien'}, en ${Math.round((Date.now() - comienzo) / 1000)} segundos`);
  process.exitCode = mal ? 1 : 0;
})();

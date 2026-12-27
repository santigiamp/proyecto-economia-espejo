/* Economía Espejo · corre todas las pruebas a la vez. Uso: node pruebas/todas.js. Muestra solo lo que está mal; con --todo, cada renglón.
   Las de `SOLAS` abren el juego en un navegador y tienen un tope de tiempo propio: corren cuando las demás terminaron, para que la carga de todas a la vez no las haga tardar de más. */
'use strict';
const { spawn } = require('child_process'),
  fs = require('fs'),
  path = require('path'),
  { RAIZ, scripts } = require('./carga.js'),
  TODO = process.argv.includes('--todo'),
  t0 = Date.now();
const L = [
    ['mapa.js', '--revisa'],
    ['lugar.js'],
    ['motor.js', '7'],
    ['motor.js', '11'],
    ['motor.js', '23'],
    ['partida.js', '7'],
    ['partida.js', '3'],
    ['rutina.js', '7'],
    ['hecho.js', '7'],
    ['calles.js', '7'],
    ['adentro.js'],
    ['servidor.js'],
    ['situaciones.js', '7'],
    ['piezas.js', '7'],
    ['poblacion.js', '400'],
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
  SOLAS = [['pantalla.js'], ['faltan.js', '--pantalla'], ['faltanmas.js', '--pantalla']],
  uno = (a, ops = []) =>
    new Promise(r => {
      const p = spawn(process.execPath, [...ops, ...a], { cwd: RAIZ });
      let s = '';
      p.stdout.on('data', d => {
        s += d;
      });
      p.stderr.on('data', d => {
        s += d;
      });
      p.on('close', c => r([c, s]));
    });
(async () => {
  let mal = 0;
  const js = [
    ...scripts(),
    'pantalla/futuros.js',
    ...fs
      .readdirSync(path.join(RAIZ, 'tres'))
      .filter(f => f.endsWith('.js'))
      .map(f => 'tres/' + f)
  ];
  await Promise.all(
    js.map(async f => {
      const [c, s] = f.startsWith('tres/')
        ? await new Promise(r => {
            const p = spawn(process.execPath, ['--check', '--input-type=module'], { cwd: RAIZ });
            let e = '';
            p.stderr.on('data', d => {
              e += d;
            });
            p.on('close', c => r([c, e]));
            fs.createReadStream(path.join(RAIZ, f)).pipe(p.stdin);
          })
        : await uno([f], ['--check']);
      if (c) {
        mal++;
        console.log(`MAL  ${f}\n${s}`);
      }
    })
  );
  console.log(`${js.length} archivos leídos`);
  const corre = async a => {
    const [c, s] = await uno(['pruebas/' + a[0], ...a.slice(1)]);
    if (c && c !== 3) mal++;
    const l = s.trim().split('\n');
    console.log(
      `\n${c === 3 ? 'SIN PROBAR' : c ? 'MAL ' : 'bien'}  ${a.join(' ')}\n${(TODO || (c === 1 && a[0] === 'mapa.js') ? l : l.filter(x => /^MAL|Error|no se probó/.test(x))).join('\n')}`.trimEnd()
    );
  };
  await Promise.all(L.map(corre));
  for (const a of SOLAS) await corre(a);
  console.log(`\n${mal ? `Hay ${mal} mal` : 'Todo bien'}, en ${Math.round((Date.now() - t0) / 1000)} segundos`);
  process.exitCode = mal ? 1 : 0;
})();

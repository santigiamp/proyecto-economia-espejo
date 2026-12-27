/* Economía Espejo · cuánto del pueblo queda mezclado en el motor. Cuenta las veces que un archivo del motor nombra a una empresa o un lugar de este pueblo, fuera de datos.js, que es donde tienen que estar.
   Uso: node pruebas/lugar.js            el resumen, y falla si el motor vuelve a nombrar a un lugar
        node pruebas/lugar.js bar        dónde se nombra a ese lugar
        node pruebas/lugar.js --todo     archivo por archivo
   «tablas» son datos sueltos, que se mudan a datos.js sin cambiar nada. «código» es conducta escrita con nombre propio: ahí hay que cambiar el nombre por lo que ese lugar es o hace. */
'use strict';
const procesos = require('child_process'),
  fs = require('fs'),
  path = require('path');
if (!process.execArgv.includes('--expose-internals'))
  process.exit(
    procesos.spawnSync(process.execPath, ['--expose-internals', '--no-warnings', __filename, ...process.argv.slice(2)], {
      stdio: 'inherit'
    }).status
  );
let acorn, walk;
try {
  acorn = require('internal/deps/acorn/acorn/dist/acorn');
  walk = require('internal/deps/acorn/acorn-walk/dist/walk');
} catch (error) {
  console.log('no se probó: esta versión de Node no trae el lector de JavaScript');
  process.exit(3);
}
const { RAIZ, juez } = require('./carga.js'),
  prueba = juez('Lugar'),
  PIDE = process.argv.slice(2).find(a => !a.startsWith('--')),
  TODO = process.argv.includes('--todo');
const NO_SON = { bar: 12, super: 4, obra: 1, esc: 1, hosp: 1 }; // la misma palabra usada para otra cosa, que no es el lugar: «bar» es también un gusto de cada persona y una salida; «super», un tipo de corrida; «obra», la etiqueta de un sorteo; «esc», un vínculo entre chicos; «hosp», cuánto da abasto el hospital
const DEL_PUEBLO = ['datos.js', 'supuestos.js']; // lo que es de este pueblo y puede nombrar a quien quiera
const ctx = {};
require('vm').runInNewContext(fs.readFileSync(path.join(RAIZ, 'motor/datos.js'), 'utf8') + '\n;this.N = NODES; this.P = PUB;', ctx);
const ESTADO = new Set(['gob', 'bc', 'ext', 'igl', 'luz', 'agua', 'gas']), // lo que el motor trae en cualquier pueblo: el Estado, el Banco Central, el exterior, la iglesia (lo único fijo del juego) y las tres redes, que el motor simula por dentro (la represa, la planta de agua, los barcos de gas)
  IDS = new Set([...Object.keys(ctx.N).filter(k => !ESTADO.has(k)), ...ctx.P.map(p => p[0]).filter(k => !ESTADO.has(k))]);
const archivos = carpeta =>
    fs
      .readdirSync(path.join(RAIZ, carpeta))
      .filter(f => f.endsWith('.js') && !DEL_PUEBLO.includes(f))
      .map(f => carpeta + '/' + f),
  delMotor = ['motor', 'motor/piezas', 'vida', 'clima'].flatMap(archivos);
const nombra = x =>
    x.type === 'Literal' && typeof x.value === 'string'
      ? x.value
      : x.type === 'Property' && !x.computed && x.key.type === 'Identifier'
        ? x.key.name
        : x.type === 'MemberExpression' &&
            !x.computed &&
            x.object.type === 'MemberExpression' &&
            !x.object.computed &&
            POR.has(x.object.property.name)
          ? x.property.name
          : null,
  POR = new Set(['a', 'px', 'herd', 'yl', 'own', 'flu']); // 'bar', { bar: 1 }, W.a.bar, W.px.bar
const veces = { tablas: 0, codigo: 0 },
  porArchivo = {},
  quien = {},
  donde = [];
for (const archivo of delMotor) {
  const texto = fs.readFileSync(path.join(RAIZ, archivo), 'utf8'),
    raiz = acorn.parse(texto, { ecmaVersion: 'latest', locations: true }),
    cuentas = (porArchivo[archivo] = { tablas: 0, codigo: 0 });
  const cuenta = (nodo, clase) =>
      walk.full(nodo, x => {
        const nombre = nombra(x);
        if (!nombre || !IDS.has(nombre)) return;
        cuentas[clase]++;
        quien[nombre] = (quien[nombre] || 0) + 1;
        if (nombre === PIDE) donde.push(`${archivo}:${x.loc.start.line}`);
      }),
    suelta = nodo => {
      let funciones = 0;
      walk.full(nodo, x => {
        if (/Function/.test(x.type)) funciones++;
      });
      return !funciones && /^(Object|Array|New)Expression$/.test(nodo.type);
    };
  for (const nodo of raiz.body)
    if (nodo.type === 'VariableDeclaration') {
      for (const declaracion of nodo.declarations)
        if (declaracion.init) cuenta(declaracion.init, suelta(declaracion.init) ? 'tablas' : 'codigo');
    } else cuenta(nodo, 'codigo');
  veces.tablas += cuentas.tablas;
  veces.codigo += cuentas.codigo;
}
const total = veces.tablas + veces.codigo;
if (PIDE) {
  console.log(
    IDS.has(PIDE)
      ? `«${PIDE}» aparece ${donde.length} veces fuera de datos.js${donde.length ? ':\n  ' + [...new Set(donde)].join('\n  ') : ''}`
      : `«${PIDE}» no es un lugar de este pueblo. Los que hay: ${[...IDS].join(', ')}`
  );
  process.exit(0);
}
if (TODO)
  for (const [archivo, cuentas] of Object.entries(porArchivo).sort((a, b) => b[1].codigo + b[1].tablas - a[1].codigo - a[1].tablas))
    if (cuentas.tablas + cuentas.codigo)
      console.log(
        `      ${archivo.padEnd(26)} tablas ${String(cuentas.tablas).padStart(3)}   código ${String(cuentas.codigo).padStart(3)}`
      );
console.log(
  `      El motor nombra a lugares de este pueblo ${total} veces: ${veces.tablas} en tablas sueltas y ${veces.codigo} dentro del código`
);
console.log(
  `      Los más nombrados: ${Object.entries(quien)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k, n]) => `${k} ${n}`)
    .join(', ')}`
);
const sobran = [...IDS].filter(id => (quien[id] || 0) > (NO_SON[id] || 0));
prueba.ve(
  !sobran.length,
  sobran.length
    ? `el motor nombra por su cuenta a: ${sobran.map(id => `${id} (node pruebas/lugar.js ${id})`).join(', ')}. Va en datos.js, y en el código se pregunta por su papel`
    : `ningún lugar de este pueblo está nombrado fuera de datos.js (${total} veces aparece la misma palabra, para otra cosa)`
);
prueba.fin();

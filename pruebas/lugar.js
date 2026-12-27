/* Economía Espejo · cuánto del pueblo queda mezclado en el motor. Cuenta las veces que un archivo del motor nombra a una empresa o un lugar de este pueblo, fuera de datos.js, que es donde tienen que estar.
   Uso: node pruebas/lugar.js            el resumen, y falla si el motor vuelve a nombrar a un lugar
        node pruebas/lugar.js bar        dónde se nombra a ese lugar
        node pruebas/lugar.js --todo     archivo por archivo
   «tablas» son datos sueltos, que se mudan a datos.js sin cambiar nada. «código» es conducta escrita con nombre propio: ahí hay que cambiar el nombre por lo que ese lugar es o hace. */
'use strict';
const cp = require('child_process'),
  fs = require('fs'),
  path = require('path');
if (!process.execArgv.includes('--expose-internals'))
  process.exit(
    cp.spawnSync(process.execPath, ['--expose-internals', '--no-warnings', __filename, ...process.argv.slice(2)], { stdio: 'inherit' })
      .status
  );
let acorn, walk;
try {
  acorn = require('internal/deps/acorn/acorn/dist/acorn');
  walk = require('internal/deps/acorn/acorn-walk/dist/walk');
} catch (e) {
  console.log('no se probó: esta versión de Node no trae el lector de JavaScript');
  process.exit(3);
}
const { RAIZ, juez } = require('./carga.js'),
  J = juez('Lugar'),
  PIDE = process.argv.slice(2).find(a => !a.startsWith('--')),
  TODO = process.argv.includes('--todo');
const NO_SON = { bar: 12, super: 3, obra: 1, esc: 1, hosp: 1 }; // la misma palabra usada para otra cosa, que no es el lugar: «bar» es también un gusto de cada persona y una salida; «super», un tipo de corrida; «obra», la etiqueta de un sorteo; «esc», un vínculo entre chicos; «hosp», cuánto da abasto el hospital
const DEL_PUEBLO = ['datos.js', 'supuestos.js']; // lo que es de este pueblo y puede nombrar a quien quiera
const ctx = {};
require('vm').runInNewContext(fs.readFileSync(path.join(RAIZ, 'motor/datos.js'), 'utf8') + '\n;this.N = NODES; this.P = PUB;', ctx);
const ESTADO = new Set(['gob', 'bc', 'ext', 'igl', 'luz', 'agua', 'gas']), // lo que el motor trae en cualquier pueblo: el Estado, el Banco Central, el exterior, la iglesia (lo único fijo del juego) y las tres redes, que el motor simula por dentro (la represa, la planta de agua, los barcos de gas)
  IDS = new Set([...Object.keys(ctx.N).filter(k => !ESTADO.has(k)), ...ctx.P.map(p => p[0]).filter(k => !ESTADO.has(k))]);
const archivos = d =>
    fs
      .readdirSync(path.join(RAIZ, d))
      .filter(f => f.endsWith('.js') && !DEL_PUEBLO.includes(f))
      .map(f => d + '/' + f),
  F = [...archivos('motor'), ...archivos('motor/piezas')];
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
const T = { tablas: 0, codigo: 0 },
  por = {},
  quien = {},
  donde = [];
for (const f of F) {
  const t = fs.readFileSync(path.join(RAIZ, f), 'utf8'),
    raiz = acorn.parse(t, { ecmaVersion: 'latest', locations: true }),
    c = (por[f] = { tablas: 0, codigo: 0 });
  const cuenta = (n, k) =>
      walk.full(n, x => {
        const v = nombra(x);
        if (!v || !IDS.has(v)) return;
        c[k]++;
        quien[v] = (quien[v] || 0) + 1;
        if (v === PIDE) donde.push(`${f}:${x.loc.start.line}`);
      }),
    suelta = n => {
      let fn = 0;
      walk.full(n, x => {
        if (/Function/.test(x.type)) fn++;
      });
      return !fn && /^(Object|Array|New)Expression$/.test(n.type);
    };
  for (const n of raiz.body)
    if (n.type === 'VariableDeclaration') {
      for (const d of n.declarations) if (d.init) cuenta(d.init, suelta(d.init) ? 'tablas' : 'codigo');
    } else cuenta(n, 'codigo');
  T.tablas += c.tablas;
  T.codigo += c.codigo;
}
const total = T.tablas + T.codigo;
if (PIDE) {
  console.log(
    IDS.has(PIDE)
      ? `«${PIDE}» aparece ${donde.length} veces fuera de datos.js${donde.length ? ':\n  ' + [...new Set(donde)].join('\n  ') : ''}`
      : `«${PIDE}» no es un lugar de este pueblo. Los que hay: ${[...IDS].join(', ')}`
  );
  process.exit(0);
}
if (TODO)
  for (const [f, c] of Object.entries(por).sort((a, b) => b[1].codigo + b[1].tablas - a[1].codigo - a[1].tablas))
    if (c.tablas + c.codigo)
      console.log(`      ${f.padEnd(26)} tablas ${String(c.tablas).padStart(3)}   código ${String(c.codigo).padStart(3)}`);
console.log(`      El motor nombra a lugares de este pueblo ${total} veces: ${T.tablas} en tablas sueltas y ${T.codigo} dentro del código`);
console.log(
  `      Los más nombrados: ${Object.entries(quien)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k, n]) => `${k} ${n}`)
    .join(', ')}`
);
const sobran = [...IDS].filter(id => (quien[id] || 0) > (NO_SON[id] || 0));
J.ve(
  !sobran.length,
  sobran.length
    ? `el motor nombra por su cuenta a: ${sobran.map(id => `${id} (node pruebas/lugar.js ${id})`).join(', ')}. Va en datos.js, y en el código se pregunta por su papel`
    : `ningún lugar de este pueblo está nombrado fuera de datos.js (${total} veces aparece la misma palabra, para otra cosa)`
);
J.fin();

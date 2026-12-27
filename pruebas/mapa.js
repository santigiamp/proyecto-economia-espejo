/* Economía Espejo · mapa del código: dónde está cada cosa, quién la usa y qué usa ella.
   No guarda nada: lee los archivos cada vez, así que siempre está al día. No hay que instalar nada, usa el lector de JavaScript que trae Node.
   Desde la raíz:
     node pruebas/mapa.js pasoIVA          dónde se define, quién la usa y qué usa
     node pruebas/mapa.js pasoIVA 3        además, quién usa a quienes la usan, hasta 3 pasos: hasta dónde llega un cambio
     node pruebas/mapa.js .tx              dónde se lee y dónde se escribe un dato, como a.tx o W.ep
     node pruebas/mapa.js motor/pagos.js   qué define un archivo, qué toma de otros y quién lo usa
     node pruebas/mapa.js --revisa         nombres repetidos, cosas que nadie usa y nombres que no existen */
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
  console.error('Esta versión de Node no trae el lector de JavaScript que usa el mapa.');
  process.exit(2);
}

const { escriturasDeAfuera } = require('./escrituras.js');
const RAIZ = path.join(__dirname, '..'),
  lee = archivo => fs.readFileSync(path.join(RAIZ, archivo), 'utf8');
const clasicos = [...lee('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !/^http/.test(f)),
  modulos = fs
    .readdirSync(path.join(RAIZ, 'tres'))
    .filter(f => f.endsWith('.js'))
    .map(f => 'tres/' + f),
  sueltos = ['pantalla/futuros.js'];
const DEF = new Map(),
  USO = [],
  CAMPO = [],
  REP = []; // lo que se define arriba de todo en cada archivo, cada vez que se usa y cada dato que se lee o se escribe

const nombres = patron =>
  !patron
    ? []
    : patron.type === 'Identifier'
      ? [patron]
      : patron.type === 'ObjectPattern'
        ? patron.properties.flatMap(x => nombres(x.type === 'RestElement' ? x.argument : x.value))
        : patron.type === 'ArrayPattern'
          ? patron.elements.flatMap(nombres)
          : patron.type === 'AssignmentPattern'
            ? nombres(patron.left)
            : patron.type === 'RestElement'
              ? nombres(patron.argument)
              : [];
const esFn = nodo => /Function/.test(nodo.type),
  hijos = function* (nodo) {
    for (const clave in nodo) {
      if (clave === 'type' || clave === 'loc' || clave === 'start' || clave === 'end') continue;
      const hijo = nodo[clave];
      if (Array.isArray(hijo)) {
        for (const x of hijo) if (x && x.type) yield x;
      } else if (hijo && hijo.type) yield hijo;
    }
  };

function declara(cuerpo, A, hondo) {
  // los nombres que nacen en un bloque
  for (const crudo of cuerpo) {
    const nodo = crudo.type === 'ExportNamedDeclaration' && crudo.declaration ? crudo.declaration : crudo,
      exp = nodo !== crudo;
    if (nodo.type === 'VariableDeclaration') {
      if (!hondo || nodo.kind === 'var')
        for (const declarado of nodo.declarations) for (const i of nombres(declarado.id)) A.set(i.name, { id: i, de: declarado, exp });
    } else if (nodo.type === 'FunctionDeclaration' || nodo.type === 'ClassDeclaration') {
      if (!hondo && nodo.id) A.set(nodo.id.name, { id: nodo.id, de: nodo, exp });
    } else if (nodo.type === 'ImportDeclaration')
      for (const especificador of nodo.specifiers)
        A.set(especificador.local.name, {
          id: especificador.local,
          de: nodo,
          viene: especificador.imported ? especificador.imported.name : '*',
          desde: nodo.source.value
        });
  }
  return A;
}
// en los archivos que son una sola función que se llama a sí misma, lo de arriba es lo de adentro
function cuerposQueSeLlamanSolos(cuerpo) {
  const cuerpos = [];
  for (const nodo of cuerpo) {
    const expresiones =
      nodo.type === 'VariableDeclaration'
        ? nodo.declarations.map(d => d.init)
        : nodo.type === 'ExpressionStatement'
          ? [nodo.expression.type === 'AssignmentExpression' ? nodo.expression.right : nodo.expression]
          : [];
    for (let x of expresiones) {
      while (x && x.type === 'UnaryExpression') x = x.argument;
      if (x && x.type === 'CallExpression' && esFn(x.callee) && x.callee.body.type === 'BlockStatement') cuerpos.push(x.callee.body);
    }
  }
  return cuerpos;
}
function anotaDefinicion({ archivo, mod }, nombre, declaracion, dentro) {
  const x = {
    n: nombre,
    f: archivo,
    l: declaracion.id.loc.start.line,
    c: declaracion.id.loc.start.column,
    dentro,
    mod,
    de: declaracion.de,
    exp: declaracion.exp,
    viene: declaracion.viene,
    desde: declaracion.desde,
    usos: []
  };
  if (declaracion.viene) return x;
  if (!dentro && !mod && DEF.has(nombre) && DEF.get(nombre).some(y => !y.mod && !y.dentro)) REP.push(x);
  (DEF.get(nombre) || DEF.set(nombre, []).get(nombre)).push(x);
  return x;
}
function lector(archivo, mod) {
  const texto = lee(archivo),
    raiz = acorn.parse(texto, {
      ecmaVersion: 'latest',
      sourceType: mod ? 'module' : 'script',
      locations: true,
      allowAwaitOutsideFunction: true
    }),
    arriba = declara(raiz.body, new Map());
  const propio = new Map();
  for (const cuerpo of cuerposQueSeLlamanSolos(raiz.body)) {
    const suyos = declara(cuerpo.body, new Map());
    propio.set(cuerpo, suyos);
  }
  const MIO = new Map(),
    lectura = { archivo, mod, texto, propio, MIO };
  for (const [nombre, declaracion] of arriba) MIO.set(declaracion, anotaDefinicion(lectura, nombre, declaracion, false));
  for (const suyos of propio.values())
    for (const [nombre, declaracion] of suyos) MIO.set(declaracion, anotaDefinicion(lectura, nombre, declaracion, true));
  for (const nodo of raiz.body) anda(lectura, nodo, [arriba], null, raiz);
}
function anotaUso({ archivo, texto, MIO }, nodo, A, quien, papa) {
  let declaracion;
  for (const alcance of A) if ((declaracion = alcance.get(nodo.name))) break;
  if (declaracion && declaracion.id === nodo) return;
  USO.push({
    n: nodo.name,
    f: archivo,
    l: nodo.loc.start.line,
    c: nodo.start,
    t: texto,
    quien,
    d: declaracion ? MIO.get(declaracion) : undefined,
    local: !!declaracion && !MIO.has(declaracion),
    escribe: papa && ((papa.type === 'AssignmentExpression' && papa.left === nodo) || papa.type === 'UpdateExpression'),
    tipo: papa && papa.type === 'UnaryExpression' && papa.operator === 'typeof'
  });
}
function anotaDato(lectura, nodo, A, quien, papa) {
  const { archivo, texto } = lectura;
  anda(lectura, nodo.object, A, quien, nodo);
  if (nodo.computed) anda(lectura, nodo.property, A, quien, nodo);
  if (!nodo.computed || (nodo.property.type === 'Literal' && typeof nodo.property.value === 'string')) {
    const clave = nodo.computed ? nodo.property.value : nodo.property.name;
    CAMPO.push({
      n: clave,
      de:
        nodo.object.type === 'Identifier'
          ? nodo.object.name
          : nodo.object.type === 'MemberExpression' && nodo.object.object.type === 'Identifier' && nodo.object.object.name === 'window'
            ? nodo.object.property.name
            : '',
      f: archivo,
      l: nodo.loc.start.line,
      c: nodo.property.start,
      t: texto,
      quien,
      escribe:
        papa &&
        ((papa.type === 'AssignmentExpression' && papa.left === nodo) ||
          papa.type === 'UpdateExpression' ||
          (papa.type === 'UnaryExpression' && papa.operator === 'delete'))
    });
  }
}
function anotaPropiedad(lectura, nodo, A, quien, papa) {
  if (nodo.computed) anda(lectura, nodo.key, A, quien, nodo);
  else if (papa && papa.type === 'ObjectExpression')
    CAMPO.push({
      n: nodo.key.name || String(nodo.key.value),
      de: '',
      f: lectura.archivo,
      l: nodo.loc.start.line,
      c: nodo.key.start,
      t: lectura.texto,
      quien,
      escribe: true,
      arma: true
    });
  anda(lectura, nodo.value, A, quien, nodo);
}
// de quién es lo que hay adentro de este nodo: si define algo anotado, de eso
function quienDefine({ MIO }, nodo, A, quien) {
  let quienNuevo = quien;
  if (nodo.type === 'VariableDeclarator') {
    for (const i of nombres(nodo.id)) {
      for (const alcance of A) {
        const declaracion = alcance.get(i.name);
        if (declaracion && declaracion.id === i && MIO.has(declaracion)) {
          quienNuevo = MIO.get(declaracion);
          break;
        }
      }
    }
  } else if (nodo.type === 'FunctionDeclaration' && nodo.id) {
    for (const alcance of A) {
      const declaracion = alcance.get(nodo.id.name);
      if (declaracion && declaracion.id === nodo.id && MIO.has(declaracion)) quienNuevo = MIO.get(declaracion);
    }
  }
  return quienNuevo;
}
function nombresDeFuncion(nodo) {
  const vistos = new Map();
  for (const parametro of nodo.params) for (const i of nombres(parametro)) vistos.set(i.name, { id: i });
  if (nodo.type === 'FunctionExpression' && nodo.id) vistos.set(nodo.id.name, { id: nodo.id });
  const juntaLosVar = x => {
    for (const hijo of hijos(x)) {
      if (esFn(hijo)) continue;
      if (hijo.type === 'VariableDeclaration' && hijo.kind === 'var')
        for (const declarador of hijo.declarations) for (const i of nombres(declarador.id)) vistos.set(i.name, { id: i });
      juntaLosVar(hijo);
    }
  };
  juntaLosVar(nodo.body);
  return vistos;
}
// los nombres que quedan a la vista dentro de este nodo, si abre alguno
function nombresQueAbre({ propio }, nodo) {
  if (esFn(nodo)) return nombresDeFuncion(nodo);
  if (nodo.type === 'BlockStatement') return propio.get(nodo) || declara(nodo.body, new Map());
  if (nodo.type === 'SwitchStatement')
    return declara(
      nodo.cases.flatMap(c => c.consequent),
      new Map()
    );
  if (/^For/.test(nodo.type)) {
    const i = nodo.init || nodo.left;
    if (i && i.type === 'VariableDeclaration') return declara([i], new Map());
  } else if (nodo.type === 'CatchClause' && nodo.param) {
    const vistos = new Map();
    for (const i of nombres(nodo.param)) vistos.set(i.name, { id: i });
    return vistos;
  }
  return null;
}
// recorre el árbol anotando usos y datos. A: los nombres a la vista, del más cercano al más lejano
function anda(lectura, nodo, A, quien, papa) {
  if (!nodo) return;
  if (nodo.type === 'Identifier') return anotaUso(lectura, nodo, A, quien, papa);
  if (nodo.type === 'MemberExpression') return anotaDato(lectura, nodo, A, quien, papa);
  if (nodo.type === 'Property' || nodo.type === 'PropertyDefinition' || nodo.type === 'MethodDefinition')
    return anotaPropiedad(lectura, nodo, A, quien, papa);
  if (
    nodo.type === 'ImportDeclaration' ||
    nodo.type === 'ExportSpecifier' ||
    (nodo.type === 'LabeledStatement' && anda(lectura, nodo.body, A, quien, nodo)) ||
    nodo.type === 'MetaProperty' ||
    nodo.type === 'BreakStatement' ||
    nodo.type === 'ContinueStatement'
  )
    return;
  const quienNuevo = quienDefine(lectura, nodo, A, quien),
    nuevos = nombresQueAbre(lectura, nodo),
    B = nuevos && nuevos.size ? [nuevos, ...A] : A;
  for (const hijo of hijos(nodo)) anda(lectura, hijo, B, quienNuevo, nodo);
}
for (const archivo of clasicos) lector(archivo, false);
for (const archivo of sueltos) lector(archivo, true);
for (const archivo of modulos) lector(archivo, true);

const NAV = new Set(
  'window document localStorage indexedDB requestAnimationFrame Image FileReader Worker self importScripts location matchMedia innerWidth innerHeight devicePixelRatio addEventListener getComputedStyle HTMLElement history alert confirm prompt screen Option DOMParser XMLSerializer ResizeObserver IntersectionObserver Path2D OffscreenCanvas arguments undefined postMessage onmessage createImageBitmap HTMLCanvasElement ImageData scrollTo claude MutationObserver WorkerGlobalScope cancelAnimationFrame requestIdleCallback Element Node visualViewport'.split(
    ' '
  )
); // lo que pone el navegador

// ───── cada uso, con lo que nombra ─────
const libre = nombre => (DEF.get(nombre) || []).find(d => !d.mod && !d.dentro),
  deMod = (archivo, nombre) => (DEF.get(nombre) || []).find(d => d.f === archivo && !d.dentro),
  sinDefinir = new Map();
const DEL_MOTOR = /^(motor|vida|clima)\//, // la vida y el clima suman lo suyo a `Motor`
  EXP = new Map();
for (const [objeto, patron] of [
  ['Motor', DEL_MOTOR],
  ['M', DEL_MOTOR],
  ['Pueblo', /^pueblo\/pueblo/],
  ['Pb', /^pueblo\/pueblo/],
  ['Interior', /^pueblo\/interior/],
  ['Edificios', /^pueblo\/edificios/],
  ['Ficha', /^vida\/ficha/]
])
  EXP.set(objeto, patron);
const une = (uso, definicion) => {
  if (definicion && definicion !== uso.quien) definicion.usos.push(uso);
  uso.va = definicion;
};
for (const uso of USO) {
  if (uso.local) continue;
  let definicion = uso.d;
  if (definicion && definicion.viene)
    definicion = definicion.viene === '*' ? null : deMod(path.posix.join('tres', definicion.desde), definicion.viene);
  else if (!definicion) definicion = libre(uso.n);
  if (!definicion && !uso.d && !uso.tipo && !(uso.n in globalThis))
    (sinDefinir.get(uso.n) || sinDefinir.set(uso.n, []).get(uso.n)).push(uso);
  une(uso, definicion);
}
for (const campo of CAMPO)
  if (campo.de && EXP.has(campo.de)) {
    const candidatas = (DEF.get(campo.n) || []).filter(d => EXP.get(campo.de).test(d.f) && !d.viene);
    if (candidatas.length === 1) une(campo, candidatas[0]);
    else if (candidatas.length) une(campo, candidatas.find(d => !d.dentro) || candidatas[0]);
  }

// ───── lo que se muestra ─────
const dice = texto => console.log(texto),
  donde = uso => `${uso.f}:${uso.l}`,
  trozo = uso => {
    const desde = Math.max(0, uso.c - 45),
      pedazo = uso.t.slice(desde, uso.c + uso.n.length + 55).replace(/\s+/g, ' ');
    return pedazo;
  },
  junta = usos => {
    const grupos = new Map();
    for (const uso of usos) {
      const clave = uso.quien ? uso.quien.n + '\0' + donde(uso.quien) : '\0' + uso.f;
      (grupos.get(clave) || grupos.set(clave, []).get(clave)).push(uso);
    }
    return [...grupos].map(([k, us]) => ({ q: us[0].quien, us }));
  };
const nom = quien => (quien ? `${quien.n} (${donde(quien)})` : 'suelto en el archivo');
function pinta(usos, tope = 40) {
  const grupos = junta(usos);
  for (const grupo of grupos.slice(0, tope))
    dice(
      `  ${grupo.q ? nom(grupo.q) : 'suelto en ' + grupo.us[0].f}${grupo.us.length > 1 ? `, ${grupo.us.length} veces` : ''}\n      …${trozo(grupo.us[0])}…`
    );
  if (grupos.length > tope) dice(`  y ${grupos.length - tope} más`);
}

function crucesDeLaEconomia() {
  // el motor es solo la economía: no sabe que hay una pantalla, una IA, una vida ni un clima. La vida y el clima usan el motor, y no se conocen
  const PUEDE_USAR = { motor: ['motor'], vida: ['vida', 'motor'], clima: ['clima', 'motor'] },
    COMO_SE_DICE = { motor: 'el motor', vida: 'la vida', clima: 'el clima' },
    DEL_NAVEGADOR = /^(document|window|localStorage|fetch|navigator|location)$/,
    parteDe = archivo => archivo.split('/')[0],
    cruces = [];
  for (const uso of USO.concat(CAMPO)) {
    const parte = parteDe(uso.f),
      deOtro = uso.va && PUEDE_USAR[parte] && !PUEDE_USAR[parte].includes(parteDe(uso.va.f));
    if (deOtro) cruces.push(`${donde(uso)}: ${COMO_SE_DICE[parte]} usa «${uso.n}», que es de ${uso.va.f}`);
  }
  for (const uso of USO) {
    const suelto = PUEDE_USAR[parteDe(uso.f)] && !uso.va && !uso.local;
    if (suelto && DEL_NAVEGADOR.test(uso.n))
      cruces.push(`${donde(uso)}: ${COMO_SE_DICE[parteDe(uso.f)]} usa «${uso.n}», que es del navegador`);
  }
  return cruces;
}
function fronteras() {
  // los agentes no dibujan ni usan nada de la pantalla ni del mapa; la copia que corre aparte abre los mismos archivos
  const faltas = new Set(crucesDeLaEconomia()),
    ESCRIBEN = archivo => DEL_MOTOR.test(archivo), // los que pueden cambiar el pueblo
    LO_QUE_SE_VE = /^(pantalla|pueblo|tres)\//,
    DEL_MAPA = new Set(['Pueblo', 'Interior', 'Edificios']),
    TAG = /<\/?(p|b|div|button|form|h[1-6]|li|ul|small|span|label|input|textarea|select|dl|dt|dd|pre)\b[^>]*>/;
  const deAgentes = uso => uso.f.startsWith('agentes/');
  for (const uso of USO.concat(CAMPO).filter(deAgentes))
    if (uso.va && LO_QUE_SE_VE.test(uso.va.f)) faltas.add(`${donde(uso)}: los agentes usan «${uso.n}», que es de ${uso.va.f}`);
  for (const uso of USO.filter(deAgentes))
    if (!uso.local && DEL_MAPA.has(uso.n)) faltas.add(`${donde(uso)}: los agentes usan «${uso.n}», que es del mapa`);
  for (const archivo of clasicos.filter(f => f.startsWith('agentes/')))
    lee(archivo)
      .split('\n')
      .forEach((renglon, i) => {
        const hallado = TAG.exec(renglon) || /\$\('|\bdocument\./.exec(renglon);
        if (hallado) faltas.add(`${archivo}:${i + 1}: los agentes no dibujan («${hallado[0].slice(0, 40)}»)`);
      });
  const deAfuera = [...clasicos.filter(archivo => !ESCRIBEN(archivo)), ...sueltos, ...modulos];
  for (const { f, l } of escriturasDeAfuera(acorn, RAIZ, deAfuera))
    faltas.add(`${f}:${l}: escribe en el pueblo desde afuera del motor. Va en una función de motor/ (cambios.js o libreta.js)`);
  const A = clasicos.filter(ESCRIBEN).join(),
    B = [...(/importScripts\(\s*\.\.\.\[([^\]]+)\]/.exec(lee('pantalla/futuros.js')) || ['', ''])[1].matchAll(/'([^']+)'/g)]
      .map(m => m[1] + '.js')
      .join();
  if (A !== B) faltas.add('index.html y pantalla/futuros.js no abren los mismos archivos del motor, la vida y el clima, en el mismo orden');
  return [...faltas];
}
const [que, hondo] = process.argv.slice(2);
if (!que || que === '--ayuda') dice(fs.readFileSync(__filename, 'utf8').split('*/')[0].slice(3));
else if (que === '--revisa') {
  const nadie = [...DEF.values()].flat().filter(d => !d.usos.length && !d.viene && !d.exp),
    enVentana = new Set(CAMPO.filter(c => c.de === 'window' && c.escribe).map(c => c.n)),
    falta = [...sinDefinir].filter(([n]) => !NAV.has(n) && !enVentana.has(n));
  dice(`Nombres repetidos entre archivos que comparten todo: ${REP.length ? '' : 'ninguno'}`);
  for (const repetido of REP)
    dice(
      `  ${repetido.n}: ${DEF.get(repetido.n)
        .filter(d => !d.mod && !d.dentro)
        .map(donde)
        .join(', ')}`
    );
  dice(`\nNombres que se usan y no están en ningún lado: ${falta.length ? '' : 'ninguno'}`);
  for (const [nombre, usos] of falta) dice(`  ${nombre}: ${[...new Set(usos.map(donde))].slice(0, 5).join(', ')}`);
  dice(`\nCosas que nadie usa (${nadie.length}):`);
  for (const definicion of nadie) dice(`  ${definicion.n} (${donde(definicion)})`);
  const cruces = fronteras();
  dice(`\nFronteras entre las partes: ${cruces.length ? '' : 'todas en orden'}`);
  for (const x of cruces) dice('  ' + x);
  process.exitCode = REP.length || falta.length || cruces.length ? 1 : 0;
} else if (que[0] === '.') {
  const dato = que.slice(1),
    campos = CAMPO.filter(c => c.n === dato);
  if (!campos.length) {
    dice(`Nadie usa «${que}».`);
    process.exit(1);
  }
  const escritos = campos.filter(c => c.escribe),
    leidos = campos.filter(c => !c.escribe);
  dice(`${que}: se escribe ${escritos.length} veces y se lee ${leidos.length}.\n\nLo escriben:`);
  pinta(escritos);
  dice('\nLo leen:');
  pinta(leidos);
} else if (/\.js$/.test(que)) {
  const definidas = [...DEF.values()].flat().filter(d => d.f === que && !d.viene);
  if (!definidas.length) {
    dice(`No está «${que}».`);
    process.exit(1);
  }
  const todos = USO.concat(CAMPO),
    toma = new Map(),
    dan = new Map();
  for (const uso of todos) {
    if (!uso.va) continue;
    if (uso.f === que && uso.va.f !== que) (toma.get(uso.va.f) || toma.set(uso.va.f, new Set()).get(uso.va.f)).add(uso.va.n);
    if (uso.f !== que && uso.va.f === que) (dan.get(uso.f) || dan.set(uso.f, new Set()).get(uso.f)).add(uso.va.n);
  }
  dice(`${que} define ${definidas.length} cosas:`);
  for (const definicion of definidas) dice(`  ${definicion.n} (línea ${definicion.l}), la usan ${junta(definicion.usos).length}`);
  const muestraGrupos = grupos => {
    for (const [archivo, nombres] of [...grupos].sort((a, b) => b[1].size - a[1].size)) dice(`  ${archivo}: ${[...nombres].join(', ')}`);
  };
  dice('\nToma de otros:');
  muestraGrupos(toma);
  dice('\nLo usan:');
  muestraGrupos(dan);
} else {
  const definiciones = (DEF.get(que) || []).filter(d => !d.viene);
  if (!definiciones.length) {
    const veces = CAMPO.filter(c => c.n === que).length;
    dice(
      `No hay nada llamado «${que}» arriba de todo en ningún archivo.${veces ? ` Es un dato que se usa ${veces} veces: probá «.${que}».` : ''}`
    );
    process.exit(1);
  }
  for (const definicion of definiciones) {
    dice(`${definicion.n}, en ${donde(definicion)}${definicion.dentro ? ' (adentro de una función que la encierra)' : ''}`);
    const usa = new Set(
      USO.concat(CAMPO)
        .filter(u => u.quien === definicion && u.va && u.va !== definicion)
        .map(u => u.va)
    );
    if (usa.size) dice(`Usa: ${[...usa].map(x => x.n + (x.f === definicion.f ? '' : ` (${x.f})`)).join(', ')}`);
    dice(`La usan (${junta(definicion.usos).length}):`);
    pinta(definicion.usos);
    if (+hondo > 1) {
      const vistas = new Set([definicion]);
      let ola = [definicion];
      for (let i = 1; i <= +hondo && ola.length; i++) {
        const siguientes = new Set();
        for (const x of ola)
          if (!EXP.has(x.n))
            for (const uso of x.usos)
              if (uso.quien && !vistas.has(uso.quien)) {
                vistas.add(uso.quien);
                siguientes.add(uso.quien);
              }
        ola = [...siguientes];
        if (ola.length) dice(`\nA ${i} ${i > 1 ? 'pasos' : 'paso'}: ${ola.map(x => `${x.n} (${x.f})`).join(', ')}`);
      }
    }
    dice('');
  }
}

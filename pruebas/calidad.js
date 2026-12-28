/* Economía Espejo · calidad del código: que lo nuevo no sume nombres cortos, líneas apretadas ni funciones enormes.
   No exige arreglar lo viejo: compara contra lo anotado en calidad.json y falla solo si una carpeta empeora.
   Mover código dentro de una misma carpeta no cuenta como empeorar. Las reglas están en docs/CODIGO.md. Desde la raíz:
     node pruebas/calidad.js                     compara contra lo anotado
     node pruebas/calidad.js motor/pagos.js      lista cada problema de un archivo, con su renglón
     node pruebas/calidad.js --anota             guarda la medida de hoy; no deja subir ninguna
     node pruebas/calidad.js --anota --sube      la guarda aunque suba (solo si lo pide el usuario) */
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// El lector de JavaScript es el que trae Node, como en mapa.js: hay que volver a arrancar con este permiso
if (!process.execArgv.includes('--expose-internals')) {
  const opciones = ['--expose-internals', '--no-warnings', __filename, ...process.argv.slice(2)];
  process.exit(spawnSync(process.execPath, opciones, { stdio: 'inherit' }).status ?? 1);
}
const acorn = require('internal/deps/acorn/acorn/dist/acorn');

const RAIZ = path.join(__dirname, '..');
const ARCHIVO_ANOTADO = path.join(__dirname, 'calidad.json');
const CARPETAS = ['motor', 'vida', 'clima', 'agentes', 'pantalla', 'pueblo', 'tres', 'servidor', 'pruebas'];

const AJENAS = new Set(['tres/biblioteca']); // código que no se escribió acá: no se mide

const LARGO_LINEA = 140; // letras de código por renglón, sin contar los textos entre comillas ni los comentarios
const LARGO_FUNCION = 2500; // letras; en renglones no se puede medir, porque hay funciones enteras en uno solo
const LARGO_FLECHA_CORTA = 80; // en `lista.map(h => h.id)` un nombre de una letra se entiende
const NOMBRES_PERMITIDOS = new Set(['W', 'A', 'B', 'id', 'x', 'y', 'z', 'i', 'j', '$', '_', 'fs', 'vm']);
const CLASES = { linea: 'líneas apretadas', nombre: 'nombres cortos', funcion: 'funciones enormes' };

const esFuncion = nodo => /Function/.test(nodo.type);
const esNodo = valor => Boolean(valor && typeof valor.type === 'string');
const hijosDe = nodo => Object.values(nodo).flat().filter(esNodo);

function archivosDe(carpeta) {
  const ruta = path.join(RAIZ, carpeta);
  if (!fs.existsSync(ruta)) return [];
  return fs.readdirSync(ruta, { withFileTypes: true }).flatMap(entrada => {
    const relativa = `${carpeta}/${entrada.name}`;
    if (entrada.isDirectory()) return AJENAS.has(relativa) ? [] : archivosDe(relativa);
    return /\.m?js$/.test(entrada.name) ? [relativa] : [];
  });
}

function nombresDe(patron) { // los nombres que crea una declaración, también al desarmar un objeto o una lista
  if (!patron) return [];
  if (patron.type === 'Identifier') return [patron];
  if (patron.type === 'AssignmentPattern') return nombresDe(patron.left);
  if (patron.type === 'RestElement') return nombresDe(patron.argument);
  if (patron.type === 'ArrayPattern') return patron.elements.flatMap(nombresDe);
  // en `const { id } = casa` el nombre viene dado por el dato: solo cuenta si se lo cambia
  if (patron.type === 'ObjectPattern') return patron.properties.filter(p => !p.shorthand).flatMap(p => nombresDe(p.value || p.argument));
  return [];
}

function lineasApretadas(texto, tramosSinCodigo) {
  const renglones = texto.split('\n');
  const descuento = new Array(renglones.length + 1).fill(0);
  for (const { loc } of tramosSinCodigo) {
    for (let linea = loc.start.line; linea <= loc.end.line; linea++) {
      const desde = linea === loc.start.line ? loc.start.column : 0;
      const hasta = linea === loc.end.line ? loc.end.column : renglones[linea - 1].length;
      descuento[linea] += hasta - desde;
    }
  }
  return renglones.flatMap((renglon, indice) => {
    const largo = renglon.trim().length - descuento[indice + 1];
    return largo > LARGO_LINEA ? [{ clase: 'linea', linea: indice + 1, detalle: `${largo} letras de código` }] : [];
  });
}

function problemasDe(archivo) {
  const texto = fs.readFileSync(path.join(RAIZ, archivo), 'utf8');
  const esModulo = archivo.startsWith('tres/') || archivo.endsWith('.mjs');
  const tramosSinCodigo = [];
  const problemas = [];
  const arbol = acorn.parse(texto, {
    ecmaVersion: 'latest', sourceType: esModulo ? 'module' : 'script', locations: true, allowAwaitOutsideFunction: true, allowHashBang: true,
    onComment: (bloque, contenido, inicio, fin, desde, hasta) => tramosSinCodigo.push({ loc: { start: desde, end: hasta } })
  });

  const revisaNombre = identificador => {
    if (identificador.name.length > 2 || NOMBRES_PERMITIDOS.has(identificador.name)) return;
    problemas.push({ clase: 'nombre', linea: identificador.loc.start.line, detalle: identificador.name });
  };
  const revisaFuncion = (nodo, padre) => {
    const largo = nodo.end - nodo.start;
    const esEnvoltorio = padre.type === 'CallExpression' && padre.callee === nodo; // (() => { … })(): es el archivo, no una función
    if (largo > LARGO_FUNCION && !esEnvoltorio) {
      const nombre = nodo.id?.name || padre.id?.name || padre.key?.name || 'sin nombre';
      problemas.push({ clase: 'funcion', linea: nodo.loc.start.line, detalle: `${nombre}, ${largo} letras` });
    }
    const esFlechaCorta = nodo.type === 'ArrowFunctionExpression' && padre.type === 'CallExpression' && largo <= LARGO_FLECHA_CORTA;
    if (!esFlechaCorta) nodo.params.flatMap(nombresDe).forEach(revisaNombre);
  };
  const recorre = (nodo, padre) => {
    const esTexto = nodo.type === 'TemplateElement' || (nodo.type === 'Literal' && typeof nodo.value === 'string');
    if (esTexto) tramosSinCodigo.push(nodo);
    if (nodo.type === 'VariableDeclarator') nombresDe(nodo.id).forEach(revisaNombre);
    if (nodo.type === 'FunctionDeclaration' && nodo.id) revisaNombre(nodo.id);
    if (esFuncion(nodo)) revisaFuncion(nodo, padre);
    for (const hijo of hijosDe(nodo)) recorre(hijo, nodo);
  };
  recorre(arbol, arbol);
  return [...problemas, ...lineasApretadas(texto, tramosSinCodigo)].sort((uno, otro) => uno.linea - otro.linea);
}

function cuenta(problemas) {
  const total = { linea: 0, nombre: 0, funcion: 0 };
  for (const problema of problemas) total[problema.clase]++;
  return total;
}

function midePorArchivo() {
  return Object.fromEntries(CARPETAS.flatMap(archivosDe).sort().map(archivo => [archivo, cuenta(problemasDe(archivo))]));
}

function sumaPorCarpeta(medida) {
  const suma = Object.fromEntries(CARPETAS.map(carpeta => [carpeta, { linea: 0, nombre: 0, funcion: 0 }]));
  for (const [archivo, total] of Object.entries(medida)) {
    const carpeta = archivo.split('/')[0];
    if (!suma[carpeta]) continue;
    for (const clase of Object.keys(CLASES)) suma[carpeta][clase] += total[clase];
  }
  return suma;
}

function compara(antes, hoy) { // qué subió en cada carpeta, y en qué archivos
  const sumaAntes = sumaPorCarpeta(antes), sumaHoy = sumaPorCarpeta(hoy);
  const subas = [];
  let bajas = 0;
  for (const carpeta of CARPETAS) {
    for (const clase of Object.keys(CLASES)) {
      const diferencia = sumaHoy[carpeta][clase] - sumaAntes[carpeta][clase];
      if (diferencia < 0) bajas -= diferencia;
      if (diferencia <= 0) continue;
      const subio = archivo => hoy[archivo][clase] > (antes[archivo]?.[clase] || 0);
      const culpables = Object.keys(hoy).filter(archivo => archivo.startsWith(carpeta + '/') && subio(archivo));
      subas.push(`MAL  ${carpeta}/: ${diferencia} más en ${CLASES[clase]} (${culpables.join(', ')})`);
    }
  }
  return { subas, bajas };
}

function muestraArchivo(archivo) {
  const problemas = problemasDe(archivo);
  for (const { clase, linea, detalle } of problemas) console.log(`${archivo}:${linea}  ${CLASES[clase]}: ${detalle}`);
  console.log(`${archivo}: ${problemas.length} en total`);
}

function principal(argumentos) {
  const archivo = argumentos.find(argumento => !argumento.startsWith('--'));
  if (archivo) return muestraArchivo(path.relative(RAIZ, path.resolve(archivo)).split(path.sep).join('/'));

  const hoy = midePorArchivo();
  const hayAnotado = fs.existsSync(ARCHIVO_ANOTADO);
  if (!hayAnotado && !argumentos.includes('--anota')) {
    console.log('MAL  falta pruebas/calidad.json: se crea con node pruebas/calidad.js --anota');
    process.exitCode = 1;
    return;
  }
  const { subas, bajas } = hayAnotado ? compara(JSON.parse(fs.readFileSync(ARCHIVO_ANOTADO, 'utf8')), hoy) : { subas: [], bajas: 0 };
  const puedeSubir = argumentos.includes('--sube');
  if (subas.length && !puedeSubir) {
    console.log(subas.join('\n'));
    console.log('Para ver los renglones: node pruebas/calidad.js <archivo>');
    process.exitCode = 1;
    return;
  }
  if (argumentos.includes('--anota')) {
    const renglones = Object.entries(hoy).map(([nombre, total]) => `  ${JSON.stringify(nombre)}: ${JSON.stringify(total)}`);
    fs.writeFileSync(ARCHIVO_ANOTADO, `{\n${renglones.join(',\n')}\n}\n`);
    console.log('bien  medida anotada en pruebas/calidad.json');
  } else {
    console.log(`bien  el código no empeoró${bajas ? `; mejoró en ${bajas}: conviene correr --anota` : ''}`);
  }
}

principal(process.argv.slice(2));

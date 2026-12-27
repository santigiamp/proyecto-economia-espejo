/* Economía Espejo · Quién escribe en el pueblo. Busca, fuera de motor/, los renglones que cambian un dato de `A`, `B`, `W` o un pueblo paralelo, o de algo que salió de ahí: una persona, una cuenta, una lista.
   Sigue los nombres: si `cuenta = A.a[id]`, cambiar `cuenta.dep` es cambiar el pueblo, también adentro de otra función a la que se le pasa. Lo que se guarda en otro objeto y se saca después solo lo ve si el dato es de los que tiene un pueblo y nadie más.
   Lo usa `node pruebas/mapa.js --revisa`. */
'use strict';
const fs = require('fs'),
  path = require('path');
const DEL_PUEBLO = 1, // un pedazo del pueblo: escribir ahí es cambiarlo
  LISTA_NUEVA = 2; // una lista recién armada con pedazos del pueblo: se la puede ordenar, pero lo de adentro es del pueblo
const PUEBLOS = new Set(['A', 'B', 'W']),
  COPIAN = new Set(['copia', 'copiaDe', 'structuredClone']),
  TOCAN = new Set(['push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'fill', 'set', 'add', 'delete', 'clear']),
  DEVUELVEN_OTRA = new Set(['filter', 'slice', 'concat', 'flat', 'toSorted']),
  DEVUELVEN_UNO = new Set(['find', 'at', 'pop', 'shift', 'get', 'findLast']),
  RECORREN = new Set(['forEach', 'map', 'filter', 'find', 'some', 'every', 'flatMap', 'sort', 'findIndex', 'findLast']),
  LISTAS_DEL_MOTOR = new Set(['deLaCasa', 'amigosDe', 'leyesHoy', 'delRubro']),
  PIEZAS_DEL_MOTOR = new Set(['jefe', 'sanciona', 'aCargo']);

// datos que solo tiene un pueblo: escribir ahí es cambiarlo aunque no se sepa de dónde salió
const SOLO_DE_UN_PUEBLO = new Set('az ep ev evh log marks sem viv hist news laws nor dic auto par sed'.split(' '));

const esFuncion = nodo => /Function/.test(nodo.type);
function* hijosDe(nodo) {
  for (const clave in nodo) {
    if (clave === 'loc') continue;
    for (const hijo of [].concat(nodo[clave])) if (hijo && typeof hijo.type === 'string') yield hijo;
  }
}
const nombreDeLlamada = nodo =>
  nodo.callee.type === 'Identifier' ? nodo.callee.name : nodo.callee.type === 'MemberExpression' ? nodo.callee.property.name : '';

// los nombres que se conocen en un bloque; lo que no está ahí se busca en el de afuera
class Alcance {
  constructor(afuera) {
    this.afuera = afuera;
    this.suyos = new Map();
  }
  donde(nombre) {
    return this.suyos.has(nombre) ? this : this.afuera && this.afuera.donde(nombre);
  }
  has(nombre) {
    return !!this.donde(nombre);
  }
  get(nombre) {
    const alcance = this.donde(nombre);
    return alcance && alcance.suyos.get(nombre);
  }
  set(nombre, marca) {
    this.suyos.set(nombre, marca);
  }
  suma(nombre, marca) {
    const { suyos } = this.donde(nombre);
    suyos.set(nombre, suyos.get(nombre) || marca);
  }
}

class Lectura {
  constructor(raices) {
    this.raices = raices; // [archivo, árbol]
    this.funciones = new Map(); // las de arriba de todo, por su nombre
    this.deFuncion = new Map(); // de qué parámetros se sabe que les llega el pueblo
    this.devuelve = new Map();
    this.hallados = new Map();
    for (const [archivo, raiz] of raices)
      for (const crudo of raiz.body) {
        this.archivo = archivo;
        const nodo = crudo.type === 'ExportNamedDeclaration' && crudo.declaration ? crudo.declaration : crudo;
        if (nodo.type === 'FunctionDeclaration') this.funciones.set(this.apodo(nodo.id.name), nodo);
        if (nodo.type !== 'VariableDeclaration') continue;
        for (const una of nodo.declarations)
          if (una.init && esFuncion(una.init) && una.id.type === 'Identifier') this.funciones.set(this.apodo(una.id.name), una.init);
      }
  }
  apodo(nombre) {
    // los archivos de tres/ son módulos: cada uno tiene sus propios nombres
    return this.archivo.startsWith('tres/') ? `${this.archivo} ${nombre}` : nombre;
  }
  anotaParametro(nombre, lugar, marca) {
    const clave = nombre + ' ' + lugar;
    if (!marca || this.deFuncion.has(clave)) return;
    this.deFuncion.set(clave, marca);
    this.cambio = true;
  }
  anotaRetorno(nombre, marca) {
    if (!marca || this.devuelve.has(nombre)) return;
    this.devuelve.set(nombre, marca);
    this.cambio = true;
  }
  corre() {
    do {
      this.cambio = false;
      for (const [archivo, raiz] of this.raices) {
        this.archivo = archivo;
        this.anda(raiz, new Alcance());
      }
    } while (this.cambio);
    return [...this.hallados.values()];
  }
  // qué es una expresión: del pueblo, una lista nueva con cosas del pueblo, o nada que importe
  marca(nodo, sabe) {
    if (!nodo) return 0;
    const como = 'es' + nodo.type;
    return this[como] ? this[como](nodo, sabe) : 0;
  }
  esIdentifier(nodo, sabe) {
    if (sabe.has(nodo.name)) return sabe.get(nodo.name);
    return this.esPueblo(nodo.name) ? DEL_PUEBLO : 0;
  }
  esPueblo(nombre) {
    // en tres/, `A` y `B` son otra cosa: listas de puntos
    return this.archivo.startsWith('tres/') ? nombre === 'W' : PUEBLOS.has(nombre);
  }
  esMemberExpression(nodo, sabe) {
    if (nodo.object.type === 'Identifier' && nodo.object.name === 'paralelos') return DEL_PUEBLO;
    if (!nodo.computed && nodo.property.name === 'world') return DEL_PUEBLO; // el que muestra el mapa
    return this.marca(nodo.object, sabe) ? DEL_PUEBLO : 0;
  }
  esChainExpression(nodo, sabe) {
    return this.marca(nodo.expression, sabe);
  }
  esLogicalExpression(nodo, sabe) {
    return this.marca(nodo.left, sabe) || this.marca(nodo.right, sabe);
  }
  esConditionalExpression(nodo, sabe) {
    return this.marca(nodo.consequent, sabe) || this.marca(nodo.alternate, sabe);
  }
  esAssignmentExpression(nodo, sabe) {
    return this.marca(nodo.right, sabe);
  }
  esArrayExpression(nodo, sabe) {
    return nodo.elements.some(x => x && this.marca(x.type === 'SpreadElement' ? x.argument : x, sabe)) ? LISTA_NUEVA : 0;
  }
  esCallExpression(nodo, sabe) {
    const nombre = nombreDeLlamada(nodo);
    if (COPIAN.has(nombre)) return nodo.arguments[0] ? this.marca(nodo.arguments[0], sabe) : 0;
    if (nodo.callee.type === 'Identifier') return this.devuelve.get(this.apodo(nombre)) || 0;
    const dueno = nodo.callee.object;
    if (dueno && dueno.type === 'Identifier' && dueno.name === 'Motor')
      return PIEZAS_DEL_MOTOR.has(nombre) ? DEL_PUEBLO : LISTAS_DEL_MOTOR.has(nombre) ? LISTA_NUEVA : 0;
    if (dueno && dueno.type === 'Identifier' && dueno.name === 'Object' && /^(values|entries)$/.test(nombre))
      return this.marca(nodo.arguments[0], sabe) ? LISTA_NUEVA : 0;
    const suya = this.marca(dueno, sabe);
    if (!suya) return 0;
    if (DEVUELVEN_UNO.has(nombre)) return DEL_PUEBLO;
    if (nombre === 'sort' || nombre === 'reverse') return suya;
    if (nombre === 'map' || nombre === 'flatMap') return this.marcaDeVuelta(nodo.arguments[0], sabe) ? LISTA_NUEVA : 0;
    return DEVUELVEN_OTRA.has(nombre) ? LISTA_NUEVA : 0;
  }
  marcaDeVuelta(funcion, sabe) {
    if (!funcion || funcion.type !== 'ArrowFunctionExpression' || funcion.body.type === 'BlockStatement') return 0;
    const adentro = new Alcance(sabe);
    this.ponNombres(funcion.params[0], DEL_PUEBLO, adentro);
    return this.marca(funcion.body, adentro);
  }
  ponNombres(patron, marca, sabe) {
    if (!patron) return;
    if (patron.type === 'Identifier') sabe.set(patron.name, marca);
    else if (patron.type === 'ObjectPattern')
      for (const x of patron.properties) this.ponNombres(x.value || x.argument, marca ? DEL_PUEBLO : 0, sabe);
    else if (patron.type === 'ArrayPattern') for (const x of patron.elements) this.ponNombres(x, marca ? DEL_PUEBLO : 0, sabe);
    else if (patron.type === 'AssignmentPattern') this.ponNombres(patron.left, marca || this.marca(patron.right, sabe), sabe);
    else if (patron.type === 'RestElement') this.ponNombres(patron.argument, marca ? LISTA_NUEVA : 0, sabe);
  }
  halla(nodo, marca) {
    if (marca !== DEL_PUEBLO) return;
    const { line, column } = nodo.loc.start;
    this.hallados.set(`${this.archivo}:${line}:${column}`, { f: this.archivo, l: line });
  }
  // ───── recorrer el código ─────
  anda(nodo, sabe) {
    const como = 'pasa' + nodo.type;
    if (esFuncion(nodo)) this.pasaFuncion(nodo, sabe, nodo.type === 'FunctionDeclaration' ? nodo.id.name : '');
    else if (this[como]) this[como](nodo, sabe);
    else this.andaHijos(nodo, sabe);
  }
  andaHijos(nodo, sabe) {
    for (const hijo of hijosDe(nodo)) this.anda(hijo, sabe);
  }
  pasaBlockStatement(nodo, sabe) {
    this.andaHijos(nodo, new Alcance(sabe));
  }
  pasaFuncion(nodo, sabe, nombre, delPrimero = 0) {
    const adentro = new Alcance(sabe),
      suApodo = this.apodo(nombre),
      conocida = nombre && this.funciones.get(suApodo) === nodo;
    nodo.params.forEach((parametro, i) => {
      const llega = (conocida && this.deFuncion.get(suApodo + ' ' + i)) || (i < 2 && delPrimero) || 0;
      const suNombre = parametro.type === 'AssignmentPattern' ? parametro.left : parametro;
      this.ponNombres(parametro, llega || (this.esPueblo(suNombre.name) ? DEL_PUEBLO : 0), adentro);
    });
    adentro.set(' marco', conocida ? suApodo : '');
    if (conocida && nodo.body.type !== 'BlockStatement') this.anotaRetorno(suApodo, this.marca(nodo.body, adentro));
    if (nodo.body.type === 'BlockStatement') this.andaHijos(nodo.body, adentro);
    else this.anda(nodo.body, adentro);
  }
  pasaReturnStatement(nodo, sabe) {
    if (sabe.get(' marco')) this.anotaRetorno(sabe.get(' marco'), this.marca(nodo.argument, sabe));
    this.andaHijos(nodo, sabe);
  }
  pasaVariableDeclarator(nodo, sabe) {
    if (!nodo.init) return this.ponNombres(nodo.id, 0, sabe);
    if (esFuncion(nodo.init)) return this.pasaFuncion(nodo.init, sabe, nodo.id.name);
    this.anda(nodo.init, sabe);
    const marca = this.marca(nodo.init, sabe);
    if (!(nodo.id.type === 'Identifier' && this.esPueblo(nodo.id.name))) this.ponNombres(nodo.id, marca, sabe);
  }
  pasaForOfStatement(nodo, sabe) {
    const adentro = new Alcance(sabe),
      marca = this.marca(nodo.right, sabe) ? DEL_PUEBLO : 0;
    this.anda(nodo.right, sabe);
    if (nodo.left.type === 'VariableDeclaration') this.ponNombres(nodo.left.declarations[0].id, marca, adentro);
    this.anda(nodo.body, adentro);
  }
  pasaAssignmentExpression(nodo, sabe) {
    const destinos = nodo.left.type === 'ArrayPattern' ? nodo.left.elements : [nodo.left];
    for (const destino of destinos) if (destino && destino.type === 'MemberExpression') this.halla(nodo, this.escribeEn(destino, sabe));
    if (nodo.left.type === 'Identifier' && !this.esPueblo(nodo.left.name) && sabe.has(nodo.left.name))
      sabe.suma(nodo.left.name, this.marca(nodo.right, sabe));
    this.andaHijos(nodo, sabe);
  }
  escribeEn(destino, sabe) {
    if (!destino.computed && SOLO_DE_UN_PUEBLO.has(destino.property.name)) return DEL_PUEBLO;
    return this.marca(destino.object, sabe); // cambiar qué pueblo hay en `paralelos` no es escribir en él
  }
  pasaUpdateExpression(nodo, sabe) {
    if (nodo.argument.type === 'MemberExpression') this.halla(nodo, this.escribeEn(nodo.argument, sabe));
    this.andaHijos(nodo, sabe);
  }
  pasaUnaryExpression(nodo, sabe) {
    if (nodo.operator === 'delete' && nodo.argument.type === 'MemberExpression') this.halla(nodo, this.escribeEn(nodo.argument, sabe));
    this.andaHijos(nodo, sabe);
  }
  pasaCallExpression(nodo, sabe) {
    const nombre = nombreDeLlamada(nodo),
      dueno = nodo.callee.type === 'MemberExpression' ? nodo.callee.object : null,
      suya = dueno ? this.marca(dueno, sabe) : 0;
    if (dueno && TOCAN.has(nombre)) this.halla(nodo, suya);
    if (dueno && dueno.name === 'Object' && nombre === 'assign') this.halla(nodo, this.marca(nodo.arguments[0], sabe));
    if (dueno) this.anda(dueno, sabe);
    nodo.arguments.forEach((argumento, i) => {
      if (!dueno && this.funciones.has(this.apodo(nombre))) this.anotaParametro(this.apodo(nombre), i, this.marca(argumento, sabe));
      if (esFuncion(argumento)) this.pasaFuncion(argumento, sabe, '', suya && RECORREN.has(nombre) ? DEL_PUEBLO : 0);
      else this.anda(argumento, sabe);
    });
  }
}
function escriturasDeAfuera(acorn, raiz, archivos) {
  // acorn: el lector de JavaScript que trae Node y que abre mapa.js
  const arboles = archivos.map(archivo => [
    archivo,
    acorn.parse(fs.readFileSync(path.join(raiz, archivo), 'utf8'), {
      ecmaVersion: 'latest',
      sourceType: archivo.startsWith('tres/') ? 'module' : 'script',
      locations: true,
      allowAwaitOutsideFunction: true
    })
  ]);
  return new Lectura(arboles).corre().sort((una, otra) => una.f.localeCompare(otra.f) || una.l - otra.l);
}
module.exports = { escriturasDeAfuera };

/* Economía Espejo · pasa las personas de Microsoft Rocketbox al esqueleto del juego.
   Deja en modelos/personas/ los cuerpos vestidos y las cabezas, cada uno con su .glb y dos imágenes (color y relieve), y lista.json, que dice cómo es cada uno.
   No lo usa el juego: se corre a mano, y solo si cambian las tablas de abajo o la forma de convertir.
     1. Bajar rocketbox-threejs-mid.zip de https://github.com/ch-bas/rocketbox-threejs/releases y descomprimirlo.
     2. En una carpeta aparte: npm i @gltf-transform/core @gltf-transform/extensions meshoptimizer sharp
     3. Correr desde esa carpeta: node hacer-personas.mjs <carpeta de los .glb> <carpeta de salida> [ids separados por comas] */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const pide = createRequire(join(process.cwd(), 'nada.js')); // las bibliotecas están en la carpeta desde donde se corre
const { NodeIO, Document } = pide('@gltf-transform/core'),
  { ALL_EXTENSIONS, EXTMeshoptCompression } = pide('@gltf-transform/extensions'),
  { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = pide('meshoptimizer'),
  sharp = pide('sharp');

// Las personas de un mismo sexo tienen los mismos huesos en el mismo lugar: cualquier cabeza va con cualquier cuerpo.
// Así cada uno conserva su cara cuando se cambia de ropa, y con pocos modelos salen muchas personas distintas.

/* id: [archivo de origen, esqueleto, edad desde, edad hasta, oficios que lo usan, qué ropa se puede teñir, qué piel queda a la vista].
   Con oficios, solo se la pone quien trabaja de eso. La ropa: 'a' arriba, 'b' abajo.
   La piel, además de las manos: 'a' antebrazos, 'b' brazos, 'c' los brazos desde donde termina la manga corta, 'e' escote y cuello,
   'v' solo el triángulo de una camisa abierta, 'p' piernas; con 'g', guantes, ni las manos. Sin decirlo, una tela rosada o beige pasa por piel. */
const CUERPOS = {
  'ropa-mujer-01': ['Female_Adult_01', 'F', 13, 60, ' pijama', 'ab', 'av'],
  'ropa-mujer-02': ['Female_Adult_02', 'F', 25, 110, '', 'ab', 'p'],
  'ropa-mujer-03': ['Female_Adult_03', 'F', 17, 50, '', 'ab', 'abe'],
  'ropa-mujer-04': ['Female_Adult_04', 'F', 25, 65, '', 'ab', 'ae'],
  'ropa-mujer-05': ['Female_Adult_05', 'F', 20, 80, '', 'ab'],
  'ropa-mujer-06': ['Female_Adult_07', 'F', 25, 70, '', 'ab', 'e'],
  'ropa-mujer-07': ['Female_Adult_08', 'F', 13, 45, '', '', 'abe'],
  'ropa-mujer-08': ['Female_Adult_09', 'F', 30, 110, '', ''],
  'ropa-mujer-09': ['Female_Adult_11', 'F', 25, 75, '', '', 'ep'],
  'ropa-mujer-10': ['Female_Adult_12', 'F', 13, 28, '', '', 'p'],
  'ropa-mujer-11': ['Female_Adult_13', 'F', 20, 75, '', 'b', 'abe'],
  'ropa-mujer-12': ['Female_Adult_14', 'F', 30, 110, '', 'ab'],
  'ropa-mujer-13': ['Female_Adult_15', 'F', 22, 70, '', 'ab', 'p'],
  'ropa-mujer-14': ['Female_Adult_17', 'F', 13, 45, ' pijama', 'ab', 'abe'],
  'saco-mujer-01': ['Business_Female_01', 'F', 18, 110, 'oficina docente', ''],
  'saco-mujer-02': ['Business_Female_02', 'F', 18, 110, 'oficina docente', 'ab'],
  'saco-mujer-03': ['Business_Female_03', 'F', 18, 110, 'oficina docente', 'ab', 'p'],
  'saco-mujer-04': ['Business_Female_04', 'F', 18, 110, 'oficina', '', 'e'],
  'salud-mujer-01': ['Medical_Female_01', 'F', 16, 110, 'salud', '', 'abe'],
  'salud-mujer-02': ['Medical_Female_02', 'F', 16, 110, 'salud docente', ''],
  'cocina-mujer-01': ['Chef_Female_01', 'F', 16, 110, 'cocina', '', 'a'],
  'obra-mujer-01': ['Construction_Female_01', 'F', 16, 110, 'obra taller limpieza', '', 'g'],
  'policia-mujer-01': ['Security_Female_01', 'F', 16, 110, 'policia', ''],
  'ropa-hombre-01': ['Male_Adult_01', 'M', 13, 60, '', 'ab', 'abp'],
  'ropa-hombre-02': ['Male_Adult_02', 'M', 20, 110, '', 'ab'],
  'ropa-hombre-03': ['Male_Adult_03', 'M', 45, 110, '', 'ab'],
  'ropa-hombre-04': ['Male_Adult_04', 'M', 13, 35, '', 'b'],
  'ropa-hombre-05': ['Male_Adult_05', 'M', 30, 85, '', 'b'],
  'ropa-hombre-06': ['Male_Adult_06', 'M', 15, 60, ' pijama', 'ab', 'a'],
  'ropa-hombre-07': ['Male_Adult_07', 'M', 25, 80, '', 'ab'],
  'ropa-hombre-08': ['Male_Adult_08', 'M', 18, 90, '', 'ab', 'a'],
  'ropa-hombre-09': ['Male_Adult_09', 'M', 13, 50, '', 'ab', 'ab'],
  'ropa-hombre-10': ['Male_Adult_10', 'M', 13, 50, '', 'ab'],
  'ropa-hombre-11': ['Male_Adult_11', 'M', 18, 75, '', 'ab', 'ab'],
  'ropa-hombre-12': ['Male_Adult_12', 'M', 15, 60, '', 'ab'],
  'ropa-hombre-13': ['Male_Adult_13', 'M', 35, 90, '', 'b'],
  'ropa-hombre-14': ['Male_Adult_14', 'M', 40, 110, '', 'ab'],
  'ropa-hombre-15': ['Male_Adult_16', 'M', 13, 50, '', 'ab', 'ab'],
  'ropa-hombre-16': ['Male_Adult_17', 'M', 13, 32, '', 'b'],
  'ropa-hombre-17': ['Male_Adult_20', 'M', 15, 55, '', 'ab', 'a'],
  'ropa-hombre-18': ['Business_Male_07', 'M', 40, 110, '', 'ab'],
  'ropa-hombre-19': ['Delivery_Male_01', 'M', 18, 75, ' chofer campo', 'ab'],
  'saco-hombre-01': ['Business_Male_01', 'M', 18, 110, 'oficina', ''],
  'saco-hombre-02': ['Business_Male_02', 'M', 18, 110, 'oficina', ''],
  'saco-hombre-03': ['Business_Male_03', 'M', 18, 110, 'oficina', ''],
  'saco-hombre-04': ['Business_Male_04', 'M', 30, 110, 'oficina docente', ''],
  'saco-hombre-05': ['Business_Male_05', 'M', 18, 110, 'oficina', ''],
  'saco-hombre-06': ['Business_Male_06', 'M', 18, 110, 'oficina docente chofer cocina', 'b'],
  'salud-hombre-01': ['Medical_Male_01', 'M', 16, 110, 'salud docente', ''],
  'salud-hombre-02': ['Medical_Male_03', 'M', 16, 110, 'salud', ''],
  'obra-hombre-01': ['Construction_Male_02', 'M', 16, 110, 'obra taller', ''],
  'obra-hombre-02': ['Construction_Male_03', 'M', 16, 110, 'obra', ''],
  'obra-hombre-03': ['Construction_Male_04', 'M', 16, 110, 'obra taller', '', 'ac'],
  'obra-hombre-04': ['Construction_Male_07', 'M', 16, 110, 'obra limpieza', ''],
  'obra-hombre-05': ['Construction_Male_08', 'M', 16, 110, 'obra limpieza', ''],
  'cura-hombre-01': ['Male_Adult_14', 'M', 18, 110, 'cura', 'ab'],
  'campo-hombre-01': ['Gardener_Male_01', 'M', 16, 110, 'campo', ''],
  'campo-hombre-02': ['Wood_Male_01', 'M', 16, 110, 'campo chofer', 'ab'],
  'policia-hombre-01': ['Police_Male_01', 'M', 16, 110, 'policia', ''],
  'policia-hombre-02': ['Security_Male_01', 'M', 16, 110, 'policia', ''],
  'ropa-nena-01': ['Female_Child_01', 'nena', 0, 12, '', 'ab'],
  'ropa-nene-01': ['Male_Child_01', 'nene', 0, 12, '', 'ab'],
  'ropa-nene-02': ['Male_Child_02', 'nene', 0, 12, '', 'ab', 'abep']
};

/* id: [archivo de origen, esqueleto, edad desde, edad hasta, peinado, barba].
   El peinado, con las palabras de Figuras.aspecto. No están las cabezas con la gorra pegada al pelo, ni la que trae su marca en la frente. */
const CABEZAS = {
  'cara-mujer-01': ['Female_Adult_01', 'F', 18, 48, 'cola', 0],
  'cara-mujer-02': ['Female_Adult_02', 'F', 25, 60, 'cola', 0],
  'cara-mujer-03': ['Female_Adult_03', 'F', 18, 50, 'melena', 0],
  'cara-mujer-04': ['Female_Adult_04', 'F', 28, 110, 'corto', 0],
  'cara-mujer-05': ['Female_Adult_05', 'F', 20, 55, 'melena', 0],
  'cara-mujer-06': ['Female_Adult_07', 'F', 22, 60, 'cola', 0],
  'cara-mujer-07': ['Female_Adult_08', 'F', 13, 45, 'largo', 0],
  'cara-mujer-08': ['Female_Adult_09', 'F', 28, 110, 'rodete', 0],
  'cara-mujer-09': ['Female_Adult_11', 'F', 22, 110, 'rodete', 0],
  'cara-mujer-10': ['Female_Adult_12', 'F', 13, 28, 'cola', 0],
  'cara-mujer-11': ['Female_Adult_13', 'F', 30, 110, 'melena', 0],
  'cara-mujer-12': ['Female_Adult_14', 'F', 30, 110, 'melena', 0],
  'cara-mujer-13': ['Female_Adult_15', 'F', 16, 48, 'largo', 0],
  'cara-mujer-14': ['Female_Adult_17', 'F', 13, 38, 'rodete', 0],
  'cara-mujer-15': ['Business_Female_01', 'F', 20, 60, 'melena', 0],
  'cara-mujer-16': ['Business_Female_02', 'F', 40, 110, 'largo', 0],
  'cara-mujer-17': ['Business_Female_03', 'F', 35, 110, 'melena', 0],
  'cara-mujer-18': ['Business_Female_04', 'F', 18, 50, 'cola', 0],
  'cara-hombre-01': ['Male_Adult_01', 'M', 13, 45, 'corto', 0],
  'cara-hombre-02': ['Male_Adult_02', 'M', 16, 50, 'rulos', 0],
  'cara-hombre-03': ['Male_Adult_03', 'M', 56, 110, 'corto', 0],
  'cara-hombre-04': ['Male_Adult_04', 'M', 18, 55, 'rulos', 1],
  'cara-hombre-05': ['Male_Adult_05', 'M', 52, 110, 'corto', 1],
  'cara-hombre-06': ['Male_Adult_06', 'M', 13, 42, 'rulos', 0],
  'cara-hombre-07': ['Male_Adult_07', 'M', 18, 50, 'corto', 0],
  'cara-hombre-08': ['Male_Adult_08', 'M', 18, 55, 'corto', 0],
  'cara-hombre-09': ['Male_Adult_09', 'M', 16, 42, 'raya', 0],
  'cara-hombre-10': ['Male_Adult_10', 'M', 13, 45, 'corto', 0],
  'cara-hombre-11': ['Male_Adult_11', 'M', 16, 55, 'raya', 0],
  'cara-hombre-12': ['Male_Adult_12', 'M', 14, 70, 'corto', 0],
  'cara-hombre-13': ['Male_Adult_13', 'M', 38, 80, 'raya', 0],
  'cara-hombre-14': ['Male_Adult_14', 'M', 45, 110, 'pelado', 0],
  'cara-hombre-15': ['Male_Adult_16', 'M', 13, 45, 'corto', 0],
  'cara-hombre-16': ['Male_Adult_20', 'M', 16, 50, 'corto', 0],
  'cara-hombre-17': ['Business_Male_07', 'M', 50, 110, 'pelado', 0],
  'cara-hombre-18': ['Business_Male_01', 'M', 18, 55, 'raya', 0],
  'cara-hombre-19': ['Business_Male_02', 'M', 20, 55, 'corto', 0],
  'cara-hombre-20': ['Business_Male_03', 'M', 25, 60, 'corto', 0],
  'cara-hombre-21': ['Business_Male_04', 'M', 30, 110, 'pelado', 0],
  'cara-hombre-22': ['Business_Male_05', 'M', 22, 60, 'corto', 1],
  'cara-hombre-23': ['Business_Male_06', 'M', 25, 65, 'corto', 0],
  'cara-hombre-24': ['Medical_Male_01', 'M', 20, 52, 'raya', 1],
  'cara-hombre-25': ['Medical_Male_03', 'M', 42, 110, 'pelado', 1],
  'cara-hombre-26': ['Construction_Male_02', 'M', 48, 110, 'pelado', 0],
  'cara-hombre-27': ['Police_Male_01', 'M', 26, 65, 'raya', 1],
  'cara-nena-01': ['Female_Child_01', 'nena', 0, 12, 'cola', 0],
  'cara-nene-01': ['Male_Child_01', 'nene', 0, 12, 'corto', 0],
  'cara-nene-02': ['Male_Child_02', 'nene', 0, 12, 'corto', 0]
};

// un rubio que se confunde con la piel: al teñirlo quedaría a parches
const PELO_SIN_TENIR = ['cara-mujer-01', 'cara-mujer-04', 'cara-mujer-11', 'cara-mujer-14', 'cara-mujer-16', 'cara-nena-01'];

const CADERA = 0,
  COLUMNA = 1,
  PECHO = 2,
  CUELLO = 3,
  CABEZA = 4,
  PELO = 21,
  HUESOS = 23,
  LADO = 1024, // píxeles de cada baldosa de la imagen: cuerpo, cabeza y pelo suelto
  CORRIDO = 0.032, // metros: lo más que se corre un punto de la cara
  // cuántos quedan a media distancia y de lejos; de cerca van todos. Si con esos se nota en la silueta, van más
  TRIANGULOS = { cuerpo: [1500, 320], cabeza: [800, 140] };

// a cuál de los 23 huesos del juego va cada uno de los 80 de origen
function huesoPropio(nombre) {
  const corto = nombre.replace(/^Bip01 ?/, '');
  if (corto === '' || corto === 'Pelvis') return CADERA;
  if (corto === 'Spine') return COLUMNA;
  if (/^Spine\d|Clavicle/.test(corto)) return PECHO;
  if (corto === 'Neck') return CUELLO;
  const lado = /^([LR]) (Thigh|Calf|Foot|Toe|UpperArm|Forearm|Hand|Finger)/.exec(corto);
  if (!lado) return CABEZA; // la cara entera
  const corre = lado[1] === 'R' ? 4 : 0,
    propio = { UpperArm: 5, Forearm: 6, Hand: 7, Finger: 8, Thigh: 13, Calf: 14, Foot: 15, Toe: 16 }[lado[2]];
  return (lado[2] === 'Finger' && /Finger0/.test(corto) ? 7 : propio) + corre; // el pulgar va con la palma
}

const redondea = lista => lista.map(x => +x.toFixed(4));

// dónde queda cada hueso del juego en esta persona
function mideReposo(huesos) {
  const lugar = nombre => huesos.find(h => h.getName() === 'Bip01 ' + nombre).getWorldTranslation(),
    medio = puntos => [0, 1, 2].map(i => puntos.reduce((suma, p) => suma + p[i], 0) / puntos.length),
    reposo = Array.from({ length: HUESOS }, () => [0, 0, 0]);
  reposo[CADERA] = lugar('Pelvis');
  reposo[COLUMNA] = lugar('Spine');
  reposo[PECHO] = lugar('Spine1');
  reposo[CUELLO] = lugar('Neck');
  reposo[CABEZA] = lugar('Head');
  reposo[PELO] = lugar('Head');
  ['L', 'R'].forEach((lado, i) => {
    const primero = 5 + i * 4;
    reposo[primero] = lugar(lado + ' UpperArm');
    reposo[primero + 1] = lugar(lado + ' Forearm');
    reposo[primero + 2] = lugar(lado + ' Hand');
    reposo[primero + 3] = medio(['1', '2', '3', '4'].map(dedo => lugar(`${lado} Finger${dedo}`)));
    reposo[primero + 8] = lugar(lado + ' Thigh');
    reposo[primero + 9] = lugar(lado + ' Calf');
    reposo[primero + 10] = lugar(lado + ' Foot');
    const punta = lugar(lado + ' Toe0');
    reposo[primero + 11] = [punta[0], 0.02, punta[2]];
  });
  return reposo.map(redondea);
}

const multiplica = (A, B) => {
  const producto = new Array(16).fill(0);
  for (let columna = 0; columna < 4; columna++)
    for (let fila = 0; fila < 4; fila++)
      for (let i = 0; i < 4; i++) producto[columna * 4 + fila] += A[i * 4 + fila] * B[columna * 4 + i];
  return producto;
};
// `corre` es 1 para un punto y 0 para una dirección, que no se traslada
const aplica = (A, [x, y, z], corre) => [0, 1, 2].map(i => A[i] * x + A[4 + i] * y + A[8 + i] * z + A[12 + i] * corre);
const normaliza = vector => vector.map(x => x / (Math.hypot(...vector) || 1));

// los gestos que usa el juego, de los 67 que trae cada cara
const GESTOS = [[/^AK_(09|10)_/], [/^AA_VI_10_/], [/^AK_(44|45)_/]].map(([patron]) => patron); // parpadeo, boca abierta y sonrisa

// junta los pedazos de una persona en una sola malla, en metros y con los pesos sumados por hueso del juego
function juntaMalla(documento) {
  const raiz = documento.getRoot(),
    malla = { posicion: [], normal: [], uv: [], hueso: [], peso: [], gesto: [[], [], []], parte: [], indices: [] };
  const imagenes = {};
  for (const nodo of raiz.listNodes()) {
    if (!nodo.getMesh()) continue;
    const huesos = nodo.getSkin().listJoints(),
      inversas = nodo.getSkin().getInverseBindMatrices(), // cada malla trae las suyas, con su propia escala
      matrices = huesos.map((hueso, i) => multiplica(hueso.getWorldMatrix(), inversas.getElement(i, []))),
      propios = huesos.map(hueso => huesoPropio(hueso.getName()));
    const nombres = nodo.getMesh().getExtras().targetNames || [];
    for (const pedazo of nodo.getMesh().listPrimitives()) juntaPedazo({ malla, pedazo, nombres, matrices, propios, imagenes });
  }
  return { malla, imagenes, reposo: mideReposo(raiz.listSkins()[0].listJoints()) };
}

// Cada material tiene su imagen. Las herramientas y las armas colgadas del cinturón no van: el juego le pone en la mano lo que usa
const PARTES = [
  [/opacity/, 'pelo'],
  [/head/, 'cabeza'],
  [/helmet|hat/, 'casco'],
  [/body/, 'cuerpo']
];
const parteDe = material => (PARTES.find(([patron]) => patron.test(material)) || [])[1];

function juntaPedazo({ malla, pedazo, nombres, matrices, propios, imagenes }) {
  const material = pedazo.getMaterial(),
    parte = parteDe(material.getName()),
    desde = malla.posicion.length / 3,
    lee = clave => pedazo.getAttribute(clave),
    gestos = GESTOS.map(patron => pedazo.listTargets().filter((_, i) => patron.test(nombres[i] || '')));
  if (!parte) return;
  imagenes[parte] = material;
  for (let i = 0; i < lee('POSITION').getCount(); i++) {
    const cuales = lee('JOINTS_0').getElement(i, []),
      pesos = lee('WEIGHTS_0').getElement(i, []),
      suma = pesos.reduce((a, b) => a + b, 0) || 1,
      matriz = new Array(16).fill(0),
      porHueso = new Map();
    cuales.forEach((cual, orden) => {
      const peso = pesos[orden] / suma;
      if (!peso) return;
      for (let casilla = 0; casilla < 16; casilla++) matriz[casilla] += matrices[cual][casilla] * peso;
      porHueso.set(propios[cual], (porHueso.get(propios[cual]) || 0) + peso);
    });
    const orden = [...porHueso].sort((a, b) => b[1] - a[1]).slice(0, 4);
    while (orden.length < 4) orden.push([0, 0]);
    malla.posicion.push(...aplica(matriz, lee('POSITION').getElement(i, []), 1));
    malla.normal.push(...normaliza(aplica(matriz, lee('NORMAL').getElement(i, []), 0)));
    malla.uv.push(...lee('TEXCOORD_0').getElement(i, []));
    malla.hueso.push(...orden.map(par => par[0]));
    malla.peso.push(...orden.map(par => par[1]));
    malla.parte.push(parte);
    gestos.forEach((blancos, cual) => {
      const corre = [0, 0, 0];
      for (const blanco of blancos)
        aplica(matriz, blanco.getAttribute('POSITION').getElement(i, []), 0).forEach((x, eje) => (corre[eje] += x));
      malla.gesto[cual].push(...corre);
    });
  }
  for (const indice of pedazo.getIndices().getArray()) malla.indices.push(indice + desde);
}

const clavePunto = (malla, i) => malla.parte[i] + [0, 1, 2].map(eje => Math.round(malla.posicion[i * 3 + eje] * 5000)).join();

// las gorras son un pedazo suelto, arriba de los ojos, pintado en la imagen de la cabeza: van con el uniforme
function separaGorro(malla, reposo) {
  const deQuien = new Map(),
    primero = clave => {
      while (deQuien.get(clave) !== clave) clave = deQuien.get(clave);
      return clave;
    };
  malla.parte.forEach((_, i) => deQuien.set(clavePunto(malla, i), clavePunto(malla, i)));
  for (let desde = 0; desde < malla.indices.length; desde += 3)
    for (const otro of [1, 2])
      deQuien.set(primero(clavePunto(malla, malla.indices[desde + otro])), primero(clavePunto(malla, malla.indices[desde])));
  const mitad = reposo[CABEZA][1] + 0.105, // la altura de la frente: las gorras empiezan más arriba, los ojos y el pelo no
    piso = new Map();
  malla.parte.forEach((_, i) => {
    const pedazo = primero(clavePunto(malla, i));
    piso.set(pedazo, Math.min(piso.get(pedazo) ?? 9, malla.posicion[i * 3 + 1]));
  });
  malla.parte = malla.parte.map((parte, i) => (parte === 'cabeza' && piso.get(primero(clavePunto(malla, i))) > mitad ? 'gorro' : parte));
}

// se queda solo con unas partes de la persona
function recorta(malla, partes) {
  const lugar = new Map(),
    queda = [];
  malla.parte.forEach((parte, i) => {
    if (!partes.includes(parte)) return;
    lugar.set(i, queda.length);
    queda.push(i);
  });
  const toma = (datos, ancho) => queda.flatMap(i => datos.slice(i * ancho, i * ancho + ancho)),
    indices = [];
  for (let desde = 0; desde < malla.indices.length; desde += 3) {
    const esquinas = malla.indices.slice(desde, desde + 3).map(i => lugar.get(i));
    if (esquinas.every(i => i !== undefined)) indices.push(...esquinas);
  }
  return {
    posicion: toma(malla.posicion, 3),
    normal: toma(malla.normal, 3),
    uv: toma(malla.uv, 2),
    hueso: toma(malla.hueso, 4),
    peso: toma(malla.peso, 4),
    gesto: malla.gesto.map(gesto => toma(gesto, 3)),
    parte: queda.map(i => malla.parte[i]),
    indices
  };
}

// ───── las imágenes ─────
async function abreImagen(textura, canales) {
  const lector = sharp(textura.getImage()).resize(LADO, LADO, { fit: 'fill' });
  const { data } = await (canales === 4 ? lector.ensureAlpha() : lector.removeAlpha()).raw().toBuffer({ resolveWithObject: true });
  return data;
}

// ───── qué es piel, qué es tela y qué es otra cosa ─────
const mediana = lista => [...lista].sort((uno, otro) => uno - otro)[Math.floor(lista.length / 2)];
const medianaColor = colores => (colores.length > 20 ? [0, 1, 2].map(canal => mediana(colores.map(color => color[canal]))) : null);

// Cuánto se aparta un color de otro sin contar que esté más claro o más oscuro, hasta cierto punto: una arruga no es otra tela
function seAparta(color, muestra, oscuro, claro) {
  const suma = color[0] + color[1] + color[2] + 1,
    sumaMuestra = muestra[0] + muestra[1] + muestra[2] + 1,
    parte = Math.max(oscuro, Math.min(claro, suma / sumaMuestra));
  return Math.hypot(...color.map((canal, i) => canal - muestra[i] * parte)) / (sumaMuestra * parte + 40);
}
const sumaCanales = color => color[0] + color[1] + color[2];
const esPiel = (color, piel) => seAparta(color, piel, 0.35, 1.6) < 0.062;
// Una tela marrón se parece a la piel en sombra, y una rosada, a la piel: en el cuerpo tiene que parecerse más a la piel que a la ropa de arriba,
// y no ser más oscura que el punto medio entre las dos
function esPielDelCuerpo(color, piel, arriba) {
  const claro = sumaCanales(color) / sumaCanales(piel);
  if (!arriba) return esPiel(color, piel) && claro > 0.5;
  const parecida = seAparta(arriba, piel, 0.05, 3) < 0.12, // de un color parecido, solo las separa lo claro
    medio = Math.sqrt(sumaCanales(arriba) / sumaCanales(piel));
  if (parecida && medio < 0.9) return esPiel(color, piel) && claro > medio;
  const dePiel = seAparta(color, piel, 0.3, 1.6);
  return claro > 0.35 && dePiel < 0.08 && dePiel < seAparta(color, arriba, 0.45, 1.8);
}

const ZONA = { nada: 0, tela: 1, pelo: 3, suelto: 4 }; // suelto: los mechones recortados con transparencia
// qué se puede teñir en cada punto. Las manos, los pies y la cara no
function repartoZonas(malla, reposo) {
  const [, altoCabeza, fondoCabeza] = reposo[CABEZA],
    ojos = altoCabeza + 0.1; // los ojos quedan diez centímetros arriba de la base de la cabeza
  return malla.parte.map((parte, i) => {
    if (parte === 'pelo') return ZONA.suelto;
    const hueso = malla.hueso[i * 4],
      y = malla.posicion[i * 3 + 1],
      z = malla.posicion[i * 3 + 2] - fondoCabeza;
    if (parte === 'cabeza') {
      const porEncima = z > 0.06 ? 0.07 : 0.02; // adelante, el pelo empieza después de la frente
      return hueso === CABEZA && (y > ojos + porEncima || z < 0.01) ? ZONA.pelo : ZONA.nada;
    }
    const sinTela = parte !== 'cuerpo' || [8, 12, 15, 16, 19, 20].includes(hueso);
    return sinTela ? ZONA.nada : ZONA.tela;
  });
}

// los colores de la imagen en los puntos de la malla que cumplen una condición
// el color de la imagen en un punto de la malla, o nada si ahí es transparente
function colorDelLugar(baldosa, [aLoAncho, aLoAlto]) {
  const datos = baldosa.color,
    columna = Math.min(LADO - 1, Math.floor(aLoAncho * LADO)),
    fila = Math.min(LADO - 1, Math.floor(aLoAlto * LADO)),
    casilla = (fila * LADO + columna) * 4;
  return datos[casilla + 3] > 127 ? [datos[casilla], datos[casilla + 1], datos[casilla + 2]] : null;
}
const colorDelPunto = (malla, baldosas, i) => colorDelLugar(baldosas[malla.parte[i]], [malla.uv[i * 2], malla.uv[i * 2 + 1]]);
function colorea(malla, baldosas, cumple) {
  const colores = [];
  for (let i = 0; i < malla.parte.length; i++) {
    const color = cumple(i) && colorDelPunto(malla, baldosas, i);
    if (color) colores.push(color);
  }
  return colores;
}

const BALDOSAS = ['cuerpo', 'casco', 'gorro', 'cabeza', 'pelo'];
async function abreBaldosas(imagenes) {
  const baldosas = {};
  for (const parte of BALDOSAS) {
    const material = imagenes[parte === 'gorro' ? 'cabeza' : parte];
    if (!material) continue;
    baldosas[parte] = {
      color: Buffer.from(await abreImagen(material.getBaseColorTexture(), 4)),
      relieve: material.getNormalTexture() && (await abreImagen(material.getNormalTexture(), 3)),
      aspereza: material.getMetallicRoughnessTexture() && (await abreImagen(material.getMetallicRoughnessTexture(), 3))
    };
  }
  return baldosas;
}

// Recorre cada punto de la imagen que usa la malla y le pasa el punto del cuerpo que le toca: altura, fondo, cuánto se aparta del medio y de qué hueso es
function recorreImagen(malla, parte, visita) {
  for (let desde = 0; desde < malla.indices.length; desde += 3) {
    const esquinas = malla.indices.slice(desde, desde + 3);
    if (malla.parte[esquinas[0]] !== parte) continue;
    const [uno, dos, tres] = esquinas.map(i => [malla.uv[i * 2] * LADO, malla.uv[i * 2 + 1] * LADO]),
      area = (dos[0] - uno[0]) * (tres[1] - uno[1]) - (tres[0] - uno[0]) * (dos[1] - uno[1]);
    if (!area) continue;
    const mezcla = (eje, segundo, tercero) => {
        const [desdeUno, desdeDos, desdeTres] = esquinas.map(i => malla.posicion[i * 3 + eje]);
        return desdeUno + (desdeDos - desdeUno) * segundo + (desdeTres - desdeUno) * tercero;
      },
      limite = (cual, hacia) => Math[hacia](uno[cual], dos[cual], tres[cual]);
    for (let y = Math.max(0, Math.floor(limite(1, 'min'))); y <= Math.min(LADO - 1, limite(1, 'max')); y++)
      for (let x = Math.max(0, Math.floor(limite(0, 'min'))); x <= Math.min(LADO - 1, limite(0, 'max')); x++) {
        const segundo = ((x - uno[0]) * (tres[1] - uno[1]) - (tres[0] - uno[0]) * (y - uno[1])) / area,
          tercero = ((dos[0] - uno[0]) * (y - uno[1]) - (x - uno[0]) * (dos[1] - uno[1])) / area,
          afuera = -0.15; // un borde de más, para que al achicar la imagen no se mezcle con el fondo
        if (segundo < afuera || tercero < afuera || segundo + tercero > 1 - afuera) continue;
        const cerca = segundo > 0.5 ? 1 : tercero > 0.5 ? 2 : 0;
        visita(y * LADO + x, {
          altura: mezcla(1, segundo, tercero),
          fondo: mezcla(2, segundo, tercero),
          lado: Math.abs(mezcla(0, segundo, tercero)),
          hueso: malla.hueso[esquinas[cerca] * 4],
          mano: malla.mano[esquinas[cerca]]
        });
      }
  }
}

const CON_PIEL = 128,
  SIN_PIEL = 255,
  DE_ARRIBA = 255, // en la transparencia del relieve: la ropa de arriba (en la cabeza, el pelo), la de abajo o ninguna, que queda en el medio
  DE_NINGUNA = 144,
  DE_ABAJO = 32;

const suaviza = async datos =>
  sharp(datos, { raw: { width: LADO, height: LADO, channels: 1 } }).median(5).blur(1.2).extractChannel(0).raw().toBuffer();

// la parte de la cabeza que tiene pelo aunque se parezca a la piel, como el de los rubios: arriba de la frente y atrás de las orejas
function esCabelludo(reposo, altura, fondo, esCola) {
  const sobreLosOjos = altura - reposo[CABEZA][1] - 0.1,
    adelante = fondo - reposo[CABEZA][2],
    cuelgaAtras = esCola && adelante < -0.11; // la cola de caballo, más atrás que el cuello
  return cuelgaAtras || sobreLosOjos > (adelante > 0.04 ? 0.085 : 0.03) || (adelante < -0.03 && sobreLosOjos > -0.05);
}

// el flequillo, las patillas y el pelo largo: fuera de los ojos, y de un color parecido al del pelo
function puedeSerPelo(reposo, { altura, fondo, lado }, { tapaOrejas, esCola }, muyOscuro) {
  const sobreLosOjos = altura - reposo[CABEZA][1] - 0.1,
    adelante = fondo - reposo[CABEZA][2],
    alCostado = lado > 0.052 && sobreLosOjos > (tapaOrejas ? -0.4 : -0.02),
    porAtras = adelante < (tapaOrejas || muyOscuro ? 0.05 : -0.03) && sobreLosOjos > (tapaOrejas ? -0.4 : -0.12);
  return sobreLosOjos > (muyOscuro ? 0.03 : 0.045) || porAtras || alCostado || (esCola && muyOscuro && adelante < -0.07);
}

// Qué puntos son de una mano: los del pedazo de imagen que tiene dedos. El puño de la manga lo mueve el mismo hueso, pero es otro pedazo
const DEDOS = [8, 12];
function buscaManos(malla) {
  const jefe = new Map(), // de cada lugar de la imagen, otro de su mismo pedazo
    lugar = i => malla.uv[i * 2].toFixed(4) + ' ' + malla.uv[i * 2 + 1].toFixed(4) + malla.parte[i],
    pedazo = clave => {
      while (jefe.has(clave)) clave = jefe.get(clave);
      return clave;
    };
  for (let desde = 0; desde < malla.indices.length; desde += 3) {
    const [uno, ...otros] = [0, 1, 2].map(esquina => pedazo(lugar(malla.indices[desde + esquina])));
    for (const otro of otros) if (pedazo(otro) !== pedazo(uno)) jefe.set(pedazo(otro), pedazo(uno));
  }
  const conDedos = new Set(malla.parte.flatMap((_, i) => (DEDOS.includes(malla.hueso[i * 4]) ? [pedazo(lugar(i))] : [])));
  return malla.parte.map((_, i) => conDedos.has(pedazo(lugar(i))));
}

// lo que no cubre la ropa: las manos y lo que diga la tabla de cuerpos. El cuello viene con la cabeza: el del cuerpo es piel solo si hay escote o brazos al aire
const ANCHO_DEL_CUELLO = 0.075; // metros del medio al costado: más afuera, ya es el hombro
const MEDIA_CAMISA = 0.035, // metros del medio al costado hasta donde llega una camisa abierta
  LARGO_DE_LA_CAMISA = 0.128; // y desde la base del cuello para abajo
function estaDesnudo(reposo, desnudo, { altura, hueso, lado, fondo, mano }) {
  if ([7, 8, 11, 12].includes(hueso)) return (mano && !desnudo.includes('g')) || desnudo.includes('a');
  if ([CUELLO, CABEZA].includes(hueso)) return desnudo.includes('b') || (desnudo.includes('e') && lado < ANCHO_DEL_CUELLO);
  if (hueso === 6 || hueso === 10) return desnudo.includes('a');
  if (hueso === 5 || hueso === 9) {
    const mitadDelBrazo = (Math.abs(reposo[5][0]) + Math.abs(reposo[6][0])) / 2;
    return desnudo.includes('b') || (desnudo.includes('c') && lado > mitadDelBrazo);
  }
  if (altura > reposo[PECHO][1]) {
    const enLaAbertura = lado < MEDIA_CAMISA && fondo > 0 && altura > reposo[CUELLO][1] - LARGO_DE_LA_CAMISA;
    return desnudo.includes('e') || (desnudo.includes('v') && enLaAbertura);
  }
  return desnudo.includes('p') && altura < reposo[14][1] + 0.03;
}

function marcaCabeza(malla, parte, colorDe, muestras, reposo, marcaPiel, marcaRopa) {
  const { piel, pelo, conPelo, esCola } = muestras;
  recorreImagen(malla, parte, (i, punto) => {
    const color = colorDe(i),
      // más cerca de lo oscuro del pelo que de la piel; con un pelo claro no se puede saber, y se mira el lugar
      aclarado = pelo ? (sumaCanales(color) - sumaCanales(pelo)) / Math.max(1, sumaCanales(piel) - sumaCanales(pelo)) : 1,
      muyOscuro = aclarado < 0.15, // la oreja hace sombra, pero no tan oscura como el pelo
      cabelludo = conPelo && esCabelludo(reposo, punto.altura, punto.fondo, esCola),
      esPelo = cabelludo || (aclarado < 0.42 && puedeSerPelo(reposo, punto, muestras, muyOscuro));
    if (pelo && esPelo) marcaRopa[i] = DE_ARRIBA;
    else if (esPiel(color, piel)) marcaPiel[i] = CON_PIEL;
  });
}

const OTRA_TELA = 0.16; // desde cuánta diferencia de color ya no es la misma prenda: botones, cinturones, dibujos
function marcaCuerpo(malla, parte, colorDe, muestras, reposo, marcaPiel, marcaRopa) {
  const { piel, arriba, abajo, desnudo } = muestras,
    cintura = reposo[CADERA][1] + 0.1,
    entrepierna = reposo[13][1] - 0.06,
    rodilla = reposo[14][1];
  recorreImagen(malla, parte, (i, punto) => {
    const color = colorDe(i),
      esBrazo = [5, 6, 7, 9, 10, 11].includes(punto.hueso);
    if (estaDesnudo(reposo, desnudo, punto) && esPielDelCuerpo(color, piel, desnudo.includes('v') ? null : arriba)) {
      marcaPiel[i] = CON_PIEL;
      return;
    }
    if (desnudo.includes('p') && punto.altura < rodilla - 0.06) return; // con pollera o bermuda, de ahí para abajo van medias y botas
    const lejos = [arriba, abajo].map(muestra => (muestra ? seAparta(color, muestra, 0.45, 1.8) : 9));
    if (esBrazo || punto.altura > cintura) lejos[1] = 9;
    // en las piernas manda el pantalón: la ropa de arriba solo si es un vestido o un saco largo, de un color bien distinto
    else if (punto.altura < entrepierna && lejos[1] < 0.22) lejos[0] = 9;
    if (Math.min(...lejos) < OTRA_TELA) marcaRopa[i] = lejos[0] < lejos[1] ? DE_ARRIBA : DE_ABAJO;
  });
}

// el cuello blanco del cura: lo único que no se tiñe de negro
function pintaAlzacuello(malla, baldosa, reposo, marcaRopa) {
  const altura = reposo[CUELLO][1] - 0.035;
  recorreImagen(malla, 'cuerpo', (i, punto) => {
    if (punto.lado > 0.02 || punto.fondo < 0.02 || Math.abs(punto.altura - altura) > 0.018) return;
    baldosa.color.fill(236, i * 4, i * 4 + 3);
    marcaRopa[i] = DE_NINGUNA;
  });
}

// una marca por cada punto de la imagen: si es piel, y de qué ropa es
async function marcaImagen(malla, parte, baldosa, muestras, reposo) {
  const marcaPiel = Buffer.alloc(LADO * LADO, SIN_PIEL),
    marcaRopa = Buffer.alloc(LADO * LADO, DE_NINGUNA),
    colorDe = i => [baldosa.color[i * 4], baldosa.color[i * 4 + 1], baldosa.color[i * 4 + 2]];
  if (parte === 'cabeza') marcaCabeza(malla, parte, colorDe, muestras, reposo, marcaPiel, marcaRopa);
  if (parte === 'cuerpo') marcaCuerpo(malla, parte, colorDe, muestras, reposo, marcaPiel, marcaRopa);
  if (parte === 'cuerpo' && muestras.alzacuello) pintaAlzacuello(malla, baldosa, reposo, marcaRopa);
  return [await suaviza(marcaPiel), await suaviza(marcaRopa)];
}

// una tira con las baldosas una al lado de la otra. La transparencia del color marca la piel, salvo en el pelo suelto, que es transparencia de verdad
async function guardaImagenes(malla, baldosas, muestras, reposo, ruta) {
  const partes = BALDOSAS.filter(parte => baldosas[parte]),
    ancho = LADO * partes.length,
    color = Buffer.alloc(ancho * LADO * 4),
    relieve = Buffer.alloc(ancho * LADO * 4);
  for (const [puesto, parte] of partes.entries()) {
    const baldosa = baldosas[parte],
      [marcaPiel, marcaRopa] = await marcaImagen(malla, parte, baldosa, muestras, reposo);
    for (let i = 0; i < LADO * LADO; i++) {
      const hasta = (Math.floor(i / LADO) * ancho + puesto * LADO + (i % LADO)) * 4,
        alfa = parte === 'pelo' ? baldosa.color[i * 4 + 3] : marcaPiel[i],
        bulto = baldosa.relieve ? [baldosa.relieve[i * 3], baldosa.relieve[i * 3 + 1]] : [128, 128];
      color.set([...baldosa.color.subarray(i * 4, i * 4 + 3), alfa], hasta);
      relieve.set([...bulto, baldosa.aspereza ? baldosa.aspereza[i * 3 + 1] : 190, marcaRopa[i]], hasta);
    }
  }
  const raw = { width: ancho, height: LADO, channels: 4 };
  await sharp(color, { raw })
    .webp({ quality: 82, alphaQuality: 70, smartSubsample: true, effort: 5 })
    .toFile(ruta + '.color.webp');
  await sharp(relieve, { raw })
    .webp({ quality: 74, alphaQuality: 60, effort: 5 })
    .toFile(ruta + '.relieve.webp');
  return partes;
}

// ───── la malla ─────
function simplifica(malla, cuantos) {
  const indices = new Uint32Array(malla.indices);
  const puntos = malla.parte.length,
    acompana = new Float32Array(puntos * 5);
  for (let i = 0; i < puntos; i++)
    acompana.set([malla.normal[i * 3], malla.normal[i * 3 + 1], malla.normal[i * 3 + 2], malla.uv[i * 2], malla.uv[i * 2 + 1]], i * 5);
  const posicion = new Float32Array(malla.posicion);
  return MeshoptSimplifier.simplifyWithAttributes(
    indices, posicion, 3, acompana, 5, [0.25, 0.25, 0.25, 0.6, 0.6], null, cuantos * 3, 0.3, ['Prune']
  )[0];
}

// lo que asoma la figura hacia cada lado, cada tres centímetros de altura
const FRANJA = 0.03;
function mideSilueta(malla, indices) {
  const silueta = new Map(),
    anota = (clave, valor) => silueta.set(clave, Math.max(silueta.get(clave) ?? -9, valor));
  for (let desde = 0; desde < indices.length; desde += 3)
    for (let paso = 0; paso <= 12; paso++) {
      const punta = paso % 4,
        tramo = Math.floor(paso / 4) % 3,
        uno = indices[desde + tramo] * 3,
        otro = indices[desde + ((tramo + 1) % 3)] * 3,
        [x, y, z] = [0, 1, 2].map(eje => malla.posicion[uno + eje] + ((malla.posicion[otro + eje] - malla.posicion[uno + eje]) * punta) / 4),
        franja = Math.round(y / FRANJA);
      anota(franja + 'x' + (x > 0), Math.abs(x));
      anota(franja + 'z' + (z > 0), Math.abs(z));
    }
  return silueta;
}

// de lejos se nota si una pollera se afina o desaparecen las botas: se agregan triángulos hasta que la figura quede casi igual
const SE_NOTA = 0.012; // metros, en promedio
function simplificaSinDeformar(malla, tope) {
  const entera = mideSilueta(malla, malla.indices);
  for (let cuantos = tope; ; cuantos = Math.round(cuantos * 1.25)) {
    const indices = simplifica(malla, cuantos),
      silueta = mideSilueta(malla, indices);
    let falta = 0;
    for (const [clave, valor] of entera) falta += Math.min(0.1, Math.abs(valor - (silueta.get(clave) ?? 0)));
    if (falta / entera.size < SE_NOTA || cuantos * 3 > malla.indices.length) return indices;
  }
}

async function guardaMalla(lector, malla, partes, zonas, medios, ruta) {
  const documento = new Document(),
    deposito = documento.createBuffer();
  documento
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const dato = (tipo, datos, parejo = false) =>
    documento.createAccessor().setType(tipo).setArray(datos).setNormalized(parejo).setBuffer(deposito);
  const octeto = x => Math.max(-127, Math.min(127, Math.round(x * 127)));
  const enImagen = new Uint16Array(malla.uv.length);
  malla.parte.forEach((parte, i) => {
    enImagen[i * 2] = Math.round(((partes.indexOf(parte) + Math.min(1, Math.max(0, malla.uv[i * 2]))) / partes.length) * 65535);
    enImagen[i * 2 + 1] = Math.round(Math.min(1, Math.max(0, malla.uv[i * 2 + 1])) * 65535);
  });
  const gestos = malla.gesto.map(() => new Int8Array(zonas.length * 4)),
    peso = new Uint8Array(zonas.length * 4);
  for (let i = 0; i < zonas.length; i++) {
    malla.gesto.forEach((gesto, cual) => gestos[cual].set([0, 1, 2].map(eje => octeto(gesto[i * 3 + eje] / CORRIDO)), i * 4));
    // la zona va en el lugar que sobra del parpadeo, para no gastar un atributo más
    gestos[0][i * 4 + 3] = zonas[i] * 30;
    let queda = 255;
    for (let j = 3; j > 0; j--) queda -= peso[i * 4 + j] = Math.round(malla.peso[i * 4 + j] * 255);
    peso[i * 4] = queda;
  }
  const atributos = {
    POSITION: dato('VEC3', new Float32Array(malla.posicion)),
    NORMAL: dato('VEC3', new Float32Array(malla.normal)),
    TEXCOORD_0: dato('VEC2', enImagen, true),
    _HUESO: dato('VEC4', new Uint8Array(malla.hueso)),
    _PESO: dato('VEC4', peso, true),
    _PARPADO: dato('VEC4', gestos[0], true),
    _BOCA: dato('VEC4', gestos[1], true),
    _SONRISA: dato('VEC4', gestos[2], true)
  };
  const escena = documento.createScene(),
    cuantos = [];
  [null, ...medios].forEach((tope, nivel) => {
    const indices = tope ? simplificaSinDeformar(malla, tope) : malla.indices,
      pedazo = documento.createPrimitive().setIndices(dato('SCALAR', new Uint16Array(indices)));
    cuantos.push(indices.length / 3);
    for (const clave in atributos) if (nivel < 1 || !/BOCA|SONRISA/.test(clave)) pedazo.setAttribute(clave, atributos[clave]);
    escena.addChild(documento.createNode('nivel_' + nivel).setMesh(documento.createMesh('nivel_' + nivel).addPrimitive(pedazo)));
  });
  await lector.write(ruta + '.glb', documento);
  return cuantos;
}

// La piel del cuello termina en un borde pensado para la ropa que esa persona traía: con un escote más grande se vería el revés de la tela.
// Desde ese borde se agrega una pechera, hacia los hombros y para abajo, que va por dentro de cualquier otra ropa.
// En la nuca, quien traía un cuello alto tiene la piel cortada más arriba: primero sigue derecho hasta la base del cuello y recién ahí se abre
const PECHERA = { costado: 0.05, fondo: 0.006, baja: 0.042 }, // metros
  NUCA = { alto: 0.07, radio: 0.085 }, // metros: hasta cuánto por encima de la base del cuello, y hasta cuánto de su centro, se busca el borde
  HACIA_ADENTRO = [0.35, 0.6, 0.85, 1]; // el color se toma un poco antes del borde, que en la foto ya viene mezclado con la ropa o el fondo
function bordesDelCuello(malla, esDelCuello) {
  const lugar = i => [0, 1, 2].map(eje => malla.posicion[i * 3 + eje].toFixed(5)).join(),
    bordes = new Map();
  for (let desde = 0; desde < malla.indices.length; desde += 3) {
    const esquinas = malla.indices.slice(desde, desde + 3);
    for (const [uno, dos, tres] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]].map(orden => orden.map(cual => esquinas[cual]))) {
      const alReves = lugar(dos) + '|' + lugar(uno);
      // un lado que comparten dos triángulos no es borde
      if (bordes.has(alReves)) bordes.delete(alReves);
      else bordes.set(lugar(uno) + '|' + lugar(dos), [uno, dos, tres]);
    }
  }
  return [...bordes.values()].filter(([uno, dos]) => esDelCuello(uno) && esDelCuello(dos));
}

// de dónde toma el color cada tramo: el lugar de la imagen, cerca del borde, que más se parece a la piel. `dif` es cuánto se aparta
function colorDelBorde(malla, baldosas, piel, [uno, dos, tres]) {
  const entre = (i, cuanto) => [0, 1].map(eje => malla.uv[i * 2 + eje] + (malla.uv[tres * 2 + eje] - malla.uv[i * 2 + eje]) * cuanto),
    seAleja = lugar => {
      const color = colorDelLugar(baldosas.cabeza, lugar);
      return color ? Math.abs(Math.log(sumaCanales(color) / sumaCanales(piel))) + (esPiel(color, piel) ? 0 : 1) : 9;
    },
    opciones = HACIA_ADENTRO.map(cuanto => {
      const lugares = [entre(uno, cuanto), entre(dos, cuanto)],
        medio = [0, 1].map(eje => (lugares[0][eje] + lugares[1][eje]) / 2);
      return { lugares, dif: Math.max(...[...lugares, medio].map(seAleja)) };
    });
  return opciones.reduce((mejor, otra) => (otra.dif < mejor.dif - 0.15 ? otra : mejor));
}

// repite un punto del borde: más abajo, en la base del cuello, y además `afuera`, hacia el hombro
function copiaPuntoDelCuello(malla, [, altoCuello, fondoCuello], i, { enLaImagen, bajaHastaLaBase, afuera }) {
  const [x, alto, z] = malla.posicion.slice(i * 3, i * 3 + 3),
    largo = Math.hypot(x, z - fondoCuello) || 1,
    desde = bajaHastaLaBase ? Math.min(alto, altoCuello) : alto;
  malla.posicion.push(
    x + (x / largo) * PECHERA.costado * afuera,
    desde - PECHERA.baja * afuera,
    z + ((z - fondoCuello) / largo) * PECHERA.fondo * afuera
  );
  malla.normal.push(...malla.normal.slice(i * 3, i * 3 + 3));
  malla.uv.push(...enLaImagen);
  malla.hueso.push(...malla.hueso.slice(i * 4, i * 4 + 4));
  malla.peso.push(...malla.peso.slice(i * 4, i * 4 + 4));
  for (const gesto of malla.gesto) gesto.push(0, 0, 0);
  return malla.parte.push('cabeza') - 1;
}

const SE_PARECE = 0.6; // hasta acá, el color de un tramo pasa por piel, aunque esté a la sombra
function agregaPechera(malla, baldosas, piel, reposo) {
  const [, altoCuello, fondoCuello] = reposo[CUELLO],
    centro = i => [malla.posicion[i * 3], malla.posicion[i * 3 + 2] - fondoCuello],
    esDelCuello = i => {
      const sube = malla.posicion[i * 3 + 1] - altoCuello;
      if (malla.parte[i] !== 'cabeza' || sube > NUCA.alto) return false;
      const color = colorDelPunto(malla, baldosas, i);
      // en la nuca puede haber pelo o un resto de la ropa que traía; más abajo, lo que no es piel es un mechón
      return (color && esPielDelCuerpo(color, piel)) || (sube > -0.02 && Math.hypot(...centro(i)) < NUCA.radio);
    };
  const tramos = bordesDelCuello(malla, esDelCuello).map(borde => ({ borde, ...colorDelBorde(malla, baldosas, piel, borde) })),
    dePiel = tramos.filter(tramo => tramo.dif < SE_PARECE),
    donde = (tramo, eje) => malla.posicion[tramo.borde[0] * 3 + eje],
    lejos = (uno, otro) => Math.hypot(...[0, 1, 2].map(eje => donde(uno, eje) - donde(otro, eje)));
  if (!dePiel.length) return;
  for (const tramo of tramos) {
    // donde no hay piel de la que copiar, va la del tramo más cercano: si el tramo es de piel, es él mismo
    const [uno, dos] = tramo.borde,
      { lugares } = dePiel.reduce((cerca, otro) => (lejos(otro, tramo) < lejos(cerca, tramo) ? otro : cerca)),
      renglones = [[false, 0], [true, 0], [true, 1]],
      pares = renglones.map(([bajaHastaLaBase, afuera]) =>
        [uno, dos].map((i, cual) => copiaPuntoDelCuello(malla, reposo[CUELLO], i, { enLaImagen: lugares[cual], bajaHastaLaBase, afuera }))
      );
    for (const renglon of [0, 1]) {
      const [[arribaUno, arribaDos], [abajoUno, abajoDos]] = [pares[renglon], pares[renglon + 1]];
      malla.indices.push(arribaDos, arribaUno, abajoUno, arribaDos, abajoUno, abajoDos);
    }
  }
}

// lo común a un cuerpo y a una cabeza: abre la persona, separa su parte y mide la piel
async function abrePersona(lector, archivo, partes, origen) {
  const documento = await lector.read(join(origen, archivo + '.mid.glb')),
    { malla, imagenes, reposo } = juntaMalla(documento),
    baldosas = await abreBaldosas(imagenes);
  separaGorro(malla, reposo);
  // la piel se mide en la nariz y los pómulos: adelante de la cara, a la altura de los ojos o un poco más abajo
  const cabeza = reposo[CABEZA],
    enLaCara = i =>
      malla.parte[i] === 'cabeza' &&
      malla.hueso[i * 4] === CABEZA &&
      malla.posicion[i * 3 + 2] > cabeza[2] + 0.075 &&
      Math.abs(malla.posicion[i * 3 + 1] - cabeza[1] - 0.065) < 0.022;
  const deLaCara = medianaColor(colorea(malla, baldosas, enLaCara)),
    alturas = malla.parte.flatMap((parte, i) => (parte === 'cabeza' ? [malla.posicion[i * 3 + 1]] : [])),
    escote = +Math.min(...alturas).toFixed(3), // hasta dónde baja la piel del cuello: un cuerpo más escotado que la cabeza deja un hueco
    // y hasta dónde llega hacia los costados: una remera de cuello ancho, con un cuello angosto, deja un hueco negro. El pelo largo no tapa nada
    delCuello = malla.parte.flatMap((parte, i) => {
      if (parte !== 'cabeza' || malla.posicion[i * 3 + 1] >= reposo[CUELLO][1]) return [];
      const color = colorDelPunto(malla, baldosas, i);
      return color && esPielDelCuerpo(color, deLaCara) ? [Math.abs(malla.posicion[i * 3])] : [];
    }),
    ancho = +Math.max(0, ...delCuello).toFixed(3),
    parte = recorta(malla, partes);
  parte.mano = buscaManos(parte);
  for (const nombre in baldosas) if (!parte.parte.includes(nombre)) delete baldosas[nombre];
  return { parte, baldosas, deLaCara, escote, ancho, reposo };
}

const redondeaColor = color => (color ? redondea(color.map(v => v / 255)) : null);

async function guardaPersona(lector, { parte, baldosas, reposo }, muestras, medios, ruta) {
  const zonas = repartoZonas(parte, reposo),
    partes = await guardaImagenes(parte, baldosas, muestras, reposo, ruta),
    triangulos = await guardaMalla(lector, parte, partes, zonas, medios, ruta);
  return { partes: partes.length, triangulos };
}

const PARTE_LISA = 0.62; // cuánto de una prenda tiene que ser de un mismo color para poder teñirla

// hasta dónde llega el cuerpo hacia adelante, cada siete centímetros desde un poco más abajo de la cadera: ahí no pueden meterse las manos
const PASO_FRENTE = 0.07;
function mideFrente({ parte, reposo }) {
  const frente = Array(8).fill(0);
  parte.parte.forEach((nombre, i) => {
    const [x, y, z] = parte.posicion.slice(i * 3, i * 3 + 3),
      nivel = Math.round((y - reposo[CADERA][1] + 0.1) / PASO_FRENTE);
    if (Math.abs(x) < 0.12 && parte.hueso[i * 4] < 3 && nivel in frente) frente[nivel] = Math.max(frente[nivel], +z.toFixed(3));
  });
  return frente;
}

// los colores de un cuerpo: el de sus manos, si no lleva guantes, y los de cada ropa
function muestrasDeCuerpo({ parte, baldosas, deLaCara, reposo }, desnudo) {
  const deHueso = (...cuales) => i => parte.parte[i] === 'cuerpo' && cuales.includes(parte.hueso[i * 4]),
    alto = i => parte.posicion[i * 3 + 1],
    manos = medianaColor(colorea(parte, baldosas, deHueso(7, 8, 11, 12))),
    piel = manos && !desnudo.includes('g') && seAparta(manos, deLaCara, 0.35, 1.8) < 0.1 ? manos : deLaCara,
    lado = i => Math.abs(parte.posicion[i * 3]),
    // el forro del cuello, a la sombra, no cuenta para saber de qué color es la prenda
    esForro = i => alto(i) > reposo[CUELLO][1] - 0.02 && lado(i) < ANCHO_DEL_CUELLO,
    punto = i => ({ altura: alto(i), hueso: parte.hueso[i * 4], lado: lado(i), fondo: parte.posicion[i * 3 + 2], mano: parte.mano[i] }),
    seVe = i => estaDesnudo(reposo, desnudo, punto(i)),
    vestido = i => !esForro(i) && !seVe(i),
    tela = (cumple, tapado = vestido) => {
      const colores = colorea(parte, baldosas, i => cumple(i) && tapado(i)),
        color = medianaColor(colores);
      if (!color) return { color, liso: false };
      // un estampado de varios colores no se tiñe: quedaría manchado
      return { color, liso: colores.filter(otro => seAparta(otro, color, 0.45, 1.8) < 0.11).length > colores.length * PARTE_LISA };
    },
    esTorso = deHueso(COLUMNA, PECHO),
    esPierna = deHueso(13, 14, 17, 18),
    rodilla = reposo[14][1];
  const enTorso = i => esTorso(i) && alto(i) > reposo[CADERA][1] + 0.2,
    todo = tela(enTorso),
    // con escote quedan pocos puntos para medir. Los de los costados son tela, y hacen falta si se parece a la piel
    costados = tela(i => enTorso(i) && lado(i) > ANCHO_DEL_CUELLO, () => true),
    arriba = !todo.color && costados.color && seAparta(costados.color, piel, 0.05, 3) < 0.065 ? costados : todo,
    abajo = tela(i => esPierna(i) && alto(i) > rodilla - 0.12 && alto(i) < rodilla + 0.3);
  return { piel, desnudo, arriba: arriba.color, abajo: abajo.color, lisas: (arriba.liso ? 'a' : '') + (abajo.liso ? 'b' : '') };
}

async function convierteCuerpo(lector, id, origen, salida) {
  const [archivo, esqueleto, desde, hasta, oficios, tela, desnudo = ''] = CUERPOS[id],
    persona = await abrePersona(lector, archivo, ['cuerpo', 'gorro', 'casco'], origen),
    muestras = { ...muestrasDeCuerpo(persona, desnudo), alzacuello: oficios === 'cura' },
    guardado = await guardaPersona(lector, persona, muestras, TRIANGULOS.cuerpo, join(salida, id));
  lista.reposo[esqueleto] = persona.reposo;
  lista.cuerpos[id] = {
    origen: archivo,
    esqueleto,
    edad: [desde, hasta],
    oficios: oficios.split(' '),
    tela: [...tela].filter(letra => muestras.lisas.includes(letra)).join(''),
    frente: mideFrente(persona),
    escote: persona.escote,
    ancho: persona.ancho,
    gorro: persona.parte.parte.some(parte => parte === 'gorro' || parte === 'casco'),
    piel: redondeaColor(muestras.piel),
    arriba: redondeaColor(muestras.arriba),
    abajo: redondeaColor(muestras.abajo),
    ...guardado
  };
}

async function convierteCabeza(lector, id, origen, salida) {
  const [archivo, esqueleto, desde, hasta, corte, barba] = CABEZAS[id],
    persona = await abrePersona(lector, archivo, ['cabeza', 'pelo'], origen),
    { parte, baldosas, deLaCara, reposo } = persona;
  agregaPechera(parte, baldosas, deLaCara, reposo);
  const // la coronilla, y los mechones sueltos
    esPelo = i =>
      parte.parte[i] === 'pelo' ||
      (parte.hueso[i * 4] === CABEZA && esCabelludo(reposo, parte.posicion[i * 3 + 1] - 0.02, parte.posicion[i * 3 + 2])),
    pelo = corte === 'pelado' ? null : medianaColor(colorea(parte, baldosas, esPelo)),
    muestras = {
      piel: deLaCara,
      pelo,
      conPelo: !['pelado', 'raya'].includes(corte),
      tapaOrejas: ['largo', 'melena'].includes(corte),
      esCola: corte === 'cola'
    },
    guardado = await guardaPersona(lector, persona, muestras, TRIANGULOS.cabeza, join(salida, id));
  lista.cabezas[id] = {
    origen: archivo,
    esqueleto,
    edad: [desde, hasta],
    corte,
    barba,
    seTine: !PELO_SIN_TENIR.includes(id),
    escote: persona.escote,
    ancho: persona.ancho,
    piel: redondeaColor(deLaCara),
    pelo: redondeaColor(pelo),
    ...guardado
  };
}

const [, , origen, salida, unos] = process.argv;
if (!origen || !salida) {
  console.error('uso: node hacer-personas.mjs <carpeta de los .glb> <carpeta de salida> [ids]');
  process.exit(1);
}
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
MeshoptSimplifier.useExperimentalFeatures = true; // para poder descartar los pedacitos sueltos que de lejos no se ven
const lector = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
mkdirSync(salida, { recursive: true });
const rutaLista = join(salida, 'lista.json'),
  lista = existsSync(rutaLista) ? JSON.parse(readFileSync(rutaLista, 'utf8')) : { corrido: CORRIDO, reposo: {}, cuerpos: {}, cabezas: {} };
for (const id of unos ? unos.split(',') : [...Object.keys(CUERPOS), ...Object.keys(CABEZAS)]) {
  await (CUERPOS[id] ? convierteCuerpo : convierteCabeza)(lector, id, origen, salida);
  console.log(JSON.stringify([id, lista.cuerpos[id] || lista.cabezas[id]]));
}
writeFileSync(rutaLista, JSON.stringify(lista).replace(/("[a-z]+-[a-z]+-\d\d":)/g, '\n$1') + '\n');

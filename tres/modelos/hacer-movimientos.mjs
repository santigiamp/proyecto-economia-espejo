// Hace movimientos.bin: cómo se para, camina, habla y escucha una persona de verdad.
// Sale de los movimientos grabados de Microsoft Rocketbox (MIT), en la versión que trae «Sin señal» (docs/CREDITOS.md).
// Las caminatas salen de los mismos movimientos en la versión de rocketbox-threejs, que además trae la de paseo.
// Uso, desde una carpeta con @gltf-transform/core, @gltf-transform/extensions y meshoptimizer instalados:
//   node hacer-movimientos.mjs <carpeta datos/personas de Sin señal> <carpeta del paquete three> <carpeta con rocketbox-anims-male.glb y -female.glb>
// Cada cuadro se pasa a las palancas de una pose de gente.js: giros del tronco y la cabeza, y hacia dónde va cada tramo de los brazos.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [, , entrada, carpetaThree, caminatas] = process.argv;
const pide = createRequire(path.join(process.cwd(), 'nada.js')); // las bibliotecas están en la carpeta desde donde se corre
const { NodeIO } = pide('@gltf-transform/core'),
  { ALL_EXTENSIONS } = pide('@gltf-transform/extensions'),
  { MeshoptDecoder } = pide('meshoptimizer');
const THREE = await import(pathToFileURL(path.resolve(carpetaThree, 'build/three.module.js')).href);
const SALIDA = new URL('./movimientos.bin', import.meta.url);

// nombre en el juego, según sea hombre (M) o mujer (F), y de qué grabación sale
const SACA = {
  M: {
    parado: ['m_idle_neutral_01', 'm_idle_neutral_03', 'm_idle_breathe_01'],
    habla: ['m_gestic_talk_neutral_01', 'm_gestic_talk_relaxed_01'],
    escucha: ['m_gestic_listen_neutral_01'],
    camina: ['walk', 'stroll']
  },
  F: {
    parado: ['f_idle_neutral_01', 'f_idle_neutral_03'],
    habla: ['f_gestic_talk_neutral_01', 'f_gestic_talk_relaxed_01'],
    escucha: ['f_gestic_listen_neutral_01'],
    camina: ['walk', 'stroll']
  }
};
const CUERPO = { M: 'teo', F: 'nora' },
  ARCHIVO = { M: 'rocketbox-anims-male.glb', F: 'rocketbox-anims-female.glb' };
const PALANCAS = ['cad', 'roll', 'pec', 'ap', 'rp', 'cab', 'ac', 'rc', 'sx'];
const POR_BRAZO = 13; // codo, antebrazo, pulgar y mano, de a tres, y cuánto cierra la mano
const ESCALA = 80; // un giro de 1 radián, o una dirección, se guarda como 80: entra hasta 1,58 en un byte

// los archivos de Sin señal: el largo del índice, el índice en JSON y después los datos
function abre(nombre) {
  const bytes = fs.readFileSync(path.join(entrada, nombre)),
    largo = bytes.readUInt32LE(0),
    indice = JSON.parse(bytes.subarray(4, 4 + largo)),
    lee = clave => {
      const [, desde, cantidad] = indice.bloques[clave],
        inicio = 4 + largo + desde;
      return new Int16Array(bytes.buffer.slice(bytes.byteOffset + inicio, bytes.byteOffset + inicio + cantidad * 2));
    };
  return { indice, lee };
}

function armaEsqueleto(cuerpo) {
  const { indice } = abre(cuerpo + '.bin'),
    raiz = new THREE.Bone();
  raiz.position.fromArray(indice.raiz.t);
  raiz.quaternion.fromArray(indice.raiz.q);
  const huesos = indice.huesos.map(({ n, t, q }) => {
    const hueso = new THREE.Bone();
    hueso.name = n;
    hueso.position.fromArray(t);
    hueso.quaternion.fromArray(q);
    return hueso;
  });
  indice.huesos.forEach(({ p }, i) => (p < 0 ? raiz : huesos[p]).add(huesos[i]));
  raiz.updateMatrixWorld(true);
  const esqueleto = Object.fromEntries(huesos.map(hueso => [hueso.name.replace('Bip01_', ''), hueso]));
  return { ...esqueleto, raiz };
}

const lugar = hueso => new THREE.Vector3().setFromMatrixPosition(hueso.matrixWorld),
  rumbo = hueso => hueso.getWorldQuaternion(new THREE.Quaternion()),
  desdeHasta = (desde, hasta) => lugar(hasta).sub(lugar(desde)).normalize();

// cuánto giró un hueso desde la postura derecha: de costado, hacia adelante y ladeado
function giroDesde(hueso, derecho) {
  const giro = rumbo(hueso).multiply(derecho.clone().invert());
  return { giro, partes: new THREE.Euler().setFromQuaternion(giro, 'YXZ') };
}

// las direcciones de un brazo vistas desde el pecho; la x siempre va hacia afuera
function leeBrazo(huesos, letra, giroPecho) {
  const lado = letra === 'L' ? 1 : -1,
    [hombro, codo, muneca, pulgar, medio, falange] = ['UpperArm', 'Forearm', 'Hand', 'Finger0', 'Finger2', 'Finger21'].map(
      nombre => huesos[letra + '_' + nombre]
    ),
    alPecho = giroPecho.clone().invert(),
    antebrazo = desdeHasta(codo, muneca),
    mano = desdeHasta(muneca, medio),
    haciaPulgar = desdeHasta(muneca, pulgar);
  haciaPulgar.addScaledVector(mano, -haciaPulgar.dot(mano)).normalize();
  const dedos = desdeHasta(medio, falange).angleTo(desdeHasta(falange, huesos[letra + '_Finger22']));
  const direcciones = [desdeHasta(hombro, codo), antebrazo, haciaPulgar, mano].flatMap(direccion => {
    direccion.applyQuaternion(alPecho);
    return [direccion.x * lado, direccion.y, direccion.z];
  });
  return [...direcciones, dedos];
}

function leeCuadro(huesos, derechos) {
  const cadera = giroDesde(huesos.Pelvis, derechos.Pelvis).partes,
    pecho = giroDesde(huesos.Spine2, derechos.Spine2),
    cabeza = giroDesde(huesos.Head, derechos.Head).partes;
  return [
    cadera.y,
    cadera.z,
    pecho.partes.y,
    pecho.partes.x,
    pecho.partes.z,
    cabeza.y - pecho.partes.y * 0.5, // la cabeza de gente.js ya acompaña la mitad del giro del pecho
    cabeza.x,
    cabeza.z,
    huesos.raiz.position.x / 100,
    ...leeBrazo(huesos, 'L', pecho.giro),
    ...leeBrazo(huesos, 'R', pecho.giro)
  ];
}

function leeClip(movimientos, sexo, nombre) {
  const { indice, giros, corridas } = movimientos,
    [desde, cuantos, dura] = indice.clips[nombre],
    huesos = armaEsqueleto(CUERPO[sexo]),
    derechos = Object.fromEntries(['Pelvis', 'Spine2', 'Head'].map(clave => [clave, rumbo(huesos[clave])])),
    cuadros = [];
  for (let cuadro = 0; cuadro < cuantos; cuadro++) {
    indice.huesos.forEach((nombreHueso, i) => {
      const hueso = nombreHueso === 'Bip01' ? huesos.raiz : huesos[nombreHueso.replace('Bip01_', '')],
        lugarGiro = ((desde + cuadro) * indice.huesos.length + i) * 4;
      if (hueso) hueso.quaternion.set(...giros.subarray(lugarGiro, lugarGiro + 4)).normalize();
    });
    huesos.raiz.position.fromArray(corridas, (desde + cuadro) * 3).divideScalar(100);
    huesos.raiz.updateMatrixWorld(true);
    cuadros.push(leeCuadro(huesos, derechos));
  }
  return { cuadros, dura };
}

// ───── las caminatas ─────
const CUADROS = 32, // en cuántos cuadros iguales se reparte un paso completo
  PLANTA = { tobillo: 0.09, punta: 0.135, talon: -0.045 }, // metros: el mismo pie que supone `plantaPie` en gente.js
  EN_EL_AIRE = 0.014, // metros que se separa del piso para contar como levantado
  POR_PIE = 3; // cuánto avanzó en el aire, cuánto se levanta (por diez) y cómo cabecea

await MeshoptDecoder.ready;
const lector = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

async function abreCaminatas(sexo) {
  const raizDelArchivo = (await lector.read(path.join(caminatas, ARCHIVO[sexo]))).getRoot(),
    objetos = new Map(),
    escena = new THREE.Object3D();
  const copia = nodo => {
    const objeto = new THREE.Object3D();
    objeto.position.fromArray(nodo.getTranslation());
    objeto.quaternion.fromArray(nodo.getRotation());
    objeto.scale.fromArray(nodo.getScale());
    objetos.set(nodo, objeto);
    for (const hijo of nodo.listChildren()) objeto.add(copia(hijo));
    return objeto;
  };
  for (const nodo of raizDelArchivo.listScenes()[0].listChildren()) escena.add(copia(nodo));
  escena.updateMatrixWorld(true);
  const huesos = { raiz: escena };
  for (const [nodo, objeto] of objetos) huesos[nodo.getName().replace(/^Bip01[ _]/, '').replaceAll(' ', '_')] = objeto;
  return { huesos, objetos, movimientos: raizDelArchivo.listAnimations() };
}

// cada canal de una grabación, listo para pedirle un momento cualquiera
function abreCanales({ objetos, movimientos }, nombre) {
  const canales = movimientos
    .find(movimiento => movimiento.getName() === nombre)
    .listChannels()
    .filter(canal => canal.getTargetPath() !== 'scale')
    .map(canal => {
      const muestras = canal.getSampler(),
        salida = muestras.getOutput(),
        tiempos = Float32Array.from(muestras.getInput().getArray()),
        datos = Float32Array.from([...tiempos].flatMap((_, i) => salida.getElement(i, []))),
        esGiro = canal.getTargetPath() === 'rotation',
        Mezcla = esGiro ? THREE.QuaternionLinearInterpolant : THREE.LinearInterpolant;
      return { objeto: objetos.get(canal.getTargetNode())[esGiro ? 'quaternion' : 'position'], entre: new Mezcla(tiempos, datos, salida.getElementSize()) };
    });
  return { dura: Math.max(...canales.map(({ entre }) => entre.parameterPositions.at(-1))), canales };
}

// cómo está un pie: cuánto cabecea, cuánto se separa del piso la parte más baja y hasta dónde avanzó
function leePie(huesos, letra, derecho) {
  const pie = huesos[letra + '_Foot'],
    cabecea = giroDesde(pie, derecho.giro).partes.x,
    { tobillo, punta, talon } = PLANTA,
    eje = cabecea > 0 ? punta : talon,
    { y, z } = lugar(pie);
  return {
    cabecea,
    alza: Math.max(0, y - derecho.alto - (tobillo * (Math.cos(cabecea) - 1) + eje * Math.sin(cabecea))),
    avanza: z - (eje - eje * Math.cos(cabecea) + tobillo * Math.sin(cabecea))
  };
}

const mezcla = (desde, hasta, parte) => desde + (hasta - desde) * parte;
const enRonda = (lista, avance) => {
  const punto = (((avance % 1) + 1) % 1) * lista.length,
    este = Math.floor(punto) % lista.length;
  return { este, otro: (este + 1) % lista.length, parte: punto - Math.floor(punto) };
};
const entreDos = (lista, avance, clave) => {
  const { este, otro, parte } = enRonda(lista, avance);
  return mezcla(lista[este][clave], lista[otro][clave], parte);
};

// en qué momentos del paso el pie toca el piso y en cuáles lo deja
function buscaApoyo(pies) {
  const enElAire = pies.map(({ alza }) => alza > EN_EL_AIRE),
    masAlto = pies.reduce((mejor, { alza }, i) => (alza > pies[mejor].alza ? i : mejor), 0),
    total = pies.length;
  let toca = masAlto,
    deja = masAlto;
  while (enElAire[toca % total]) toca++;
  while (enElAire[(deja + total) % total]) deja--;
  return { toca: (toca % total) / total, apoyado: (((deja + 1 - toca) % total) + total) % total / total };
}

const FINOS = 240; // en cuántos momentos se mira la grabación para saber cuándo pisa

function poneMomento({ huesos }, { dura, canales }, avance) {
  for (const { objeto, entre } of canales) objeto.fromArray(entre.evaluate((((avance % 1) + 1) % 1) * dura));
  huesos.raiz.updateMatrixWorld(true);
}

// el recorrido de los dos pies y de la cadera durante un paso completo
function recorrePaso(abierta, grabacion) {
  const { huesos } = abierta,
    altoCadera = lugar(huesos.Pelvis).y,
    derechos = ['L', 'R'].map(letra => ({ giro: rumbo(huesos[letra + '_Foot']), alto: lugar(huesos[letra + '_Foot']).y })),
    pies = [[], []],
    cadera = [];
  for (let i = 0; i < FINOS; i++) {
    poneMomento(abierta, grabacion, i / FINOS);
    ['L', 'R'].forEach((letra, cual) => pies[cual].push(leePie(huesos, letra, derechos[cual])));
    const { x, y, z } = lugar(huesos.Pelvis);
    cadera.push({ x, z, baja: altoCadera - y });
  }
  poneMomento(abierta, grabacion, 1 - 1e-6);
  return { pies, cadera, largo: lugar(huesos.Pelvis).z - cadera[0].z };
}

/* cuánto lleva recorrido el pie en el aire, de 0 donde despegó a 1 donde apoya.
   Apoyado no se usa: vuelve de a poco a 0, para que no haya saltos entre cuadros. */
function avanceEnElAire(momentos, { toca, apoyado: suyo }, largo, apoyado, ciclo) {
  if (ciclo <= apoyado) return 1 - ciclo / apoyado;
  const lugarDelPie = parte => {
    const punto = (toca + parte) * FINOS,
      este = Math.floor(punto),
      avanza = i => momentos[i % FINOS].avanza + Math.floor(i / FINOS) * largo;
    return mezcla(avanza(este), avanza(este + 1), punto - este);
  };
  const desde = lugarDelPie(suyo),
    ahora = lugarDelPie(mezcla(suyo, 1, (ciclo - apoyado) / (1 - apoyado)));
  return (ahora - desde) / (lugarDelPie(1) - desde);
}

// los dos pies se promedian: en el juego los dos dan el mismo paso
async function leeCaminata(sexo, nombre) {
  const abierta = await abreCaminatas(sexo),
    { huesos } = abierta,
    grabacion = abreCanales(abierta, nombre),
    derechos = Object.fromEntries(['Pelvis', 'Spine2', 'Head'].map(clave => [clave, rumbo(huesos[clave])])),
    { pies, cadera, largo } = recorrePaso(abierta, grabacion),
    medioX = cadera.reduce((suma, { x }) => suma + x, 0) / FINOS,
    apoyos = pies.map(buscaApoyo),
    apoyado = (apoyos[0].apoyado + apoyos[1].apoyado) / 2,
    promedia = cuenta => (cuenta(pies[0], apoyos[0]) + cuenta(pies[1], apoyos[1])) / 2;
  const cuadros = Array.from({ length: CUADROS }, (_, i) => {
    const ciclo = i / CUADROS;
    poneMomento(abierta, grabacion, apoyos[0].toca + ciclo);
    const cuadro = leeCuadro(huesos, derechos);
    cuadro[PALANCAS.indexOf('sx')] = lugar(huesos.Pelvis).x - medioX;
    return [
      ...cuadro,
      promedia((momentos, apoyo) => avanceEnElAire(momentos, apoyo, largo, apoyado, ciclo)),
      promedia((momentos, { toca }) => entreDos(momentos, toca + ciclo, 'alza')) * 10,
      promedia((momentos, { toca }) => entreDos(momentos, toca + ciclo, 'cabecea')),
      entreDos(cadera, apoyos[0].toca + ciclo, 'baja') * 10
    ];
  });
  return { dura: grabacion.dura, largo: +largo.toFixed(3), apoyado: +apoyado.toFixed(3), cuadros };
}

/* El tronco y los brazos son los de cada grabación; las piernas, siempre las de una sola. En las demás el talón se levanta antes de tiempo:
   con el paso del juego, la rodilla de atrás quedaba doblada más de 50 grados y parecía que caminaban agachados. */
const PIERNAS = ['M', 'stroll'];
async function armaCaminata(sexo, nombre) {
  const suya = await leeCaminata(sexo, nombre),
    { cuadros, largo, apoyado } = await leeCaminata(...PIERNAS),
    cambiaPiernas = (cuadro, i) => [...cuadro.slice(0, -POR_PIE - 1), ...cuadros[i].slice(-POR_PIE - 1)];
  return { dura: suya.dura, largo, apoyado, cuadros: suya.cuadros.map(cambiaPiernas) };
}

const abierto = abre('movimientos.bin'),
  movimientos = { indice: abierto.indice, giros: abierto.lee('q'), corridas: abierto.lee('r') },
  indice = { palancas: PALANCAS, porBrazo: POR_BRAZO, porPie: POR_PIE, escala: ESCALA, clips: {} },
  valores = [];
for (const [sexo, clases] of Object.entries(SACA)) {
  indice.clips[sexo] = {};
  for (const [clase, nombres] of Object.entries(clases)) {
    indice.clips[sexo][clase] = [];
    for (const nombre of nombres) {
      const { cuadros, ...ficha } = clase === 'camina' ? await armaCaminata(sexo, nombre) : leeClip(movimientos, sexo, nombre),
        desde = valores.length;
      for (const cuadro of cuadros) valores.push(...cuadro.map(valor => Math.round(Math.max(-127, Math.min(127, valor * ESCALA)))));
      indice.clips[sexo][clase].push({ desde, cuadros: cuadros.length, ...ficha });
    }
  }
}
let cabecera = JSON.stringify(indice);
cabecera += ' '.repeat((4 - (cabecera.length % 4)) % 4);
const largo = Buffer.alloc(4);
largo.writeUInt32LE(cabecera.length);
fs.writeFileSync(SALIDA, Buffer.concat([largo, Buffer.from(cabecera), Buffer.from(new Int8Array(valores).buffer)]));
console.log('movimientos.bin', Math.round(fs.statSync(SALIDA).size / 1000), 'KB');

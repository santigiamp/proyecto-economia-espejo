// Hace movimientos.bin: cómo se para, camina, habla y escucha una persona de verdad.
// Sale de los movimientos grabados de Microsoft Rocketbox (MIT), en la versión que trae «Sin señal» (docs/CREDITOS.md).
// Uso: node tres/modelos/hacer-movimientos.mjs <carpeta datos/personas de Sin señal> <carpeta del paquete three>
// Cada cuadro se pasa a las palancas de una pose de gente.js: giros del tronco y la cabeza, y hacia dónde va cada tramo de los brazos.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , entrada, carpetaThree] = process.argv;
const THREE = await import(pathToFileURL(path.resolve(carpetaThree, 'build/three.module.js')).href);
const SALIDA = new URL('./movimientos.bin', import.meta.url);

// nombre en el juego, según sea hombre (M) o mujer (F), y de qué grabación sale
const SACA = {
  M: {
    parado: ['m_idle_neutral_01', 'm_idle_neutral_03', 'm_idle_breathe_01'],
    habla: ['m_gestic_talk_neutral_01', 'm_gestic_talk_relaxed_01'],
    escucha: ['m_gestic_listen_neutral_01'],
    camina: ['m_walk_neutral_01']
  },
  F: {
    parado: ['f_idle_neutral_01', 'f_idle_neutral_03'],
    habla: ['f_gestic_talk_neutral_01', 'f_gestic_talk_relaxed_01'],
    escucha: ['f_gestic_listen_neutral_01'],
    camina: ['f_walk_neutral_01']
  }
};
const CUERPO = { M: 'teo', F: 'nora' };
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
    cuadros = [],
    adelanta = [];
  for (let cuadro = 0; cuadro < cuantos; cuadro++) {
    indice.huesos.forEach((nombreHueso, i) => {
      const hueso = nombreHueso === 'Bip01' ? huesos.raiz : huesos[nombreHueso.replace('Bip01_', '')],
        lugarGiro = ((desde + cuadro) * indice.huesos.length + i) * 4;
      if (hueso) hueso.quaternion.set(...giros.subarray(lugarGiro, lugarGiro + 4)).normalize();
    });
    huesos.raiz.position.fromArray(corridas, (desde + cuadro) * 3).divideScalar(100);
    huesos.raiz.updateMatrixWorld(true);
    cuadros.push(leeCuadro(huesos, derechos));
    adelanta.push(lugar(huesos.L_Foot).z - lugar(huesos.R_Foot).z);
  }
  return { cuadros, dura, adelanta };
}

// el paso empieza cuando apoya el pie izquierdo, igual que `fase` en gente.js
function empiezaEnElPie({ cuadros, dura, adelanta }) {
  const apoya = adelanta.indexOf(Math.max(...adelanta));
  return { dura, cuadros: [...cuadros.slice(apoya), ...cuadros.slice(0, apoya)] };
}

const abierto = abre('movimientos.bin'),
  movimientos = { indice: abierto.indice, giros: abierto.lee('q'), corridas: abierto.lee('r') },
  indice = { palancas: PALANCAS, porBrazo: POR_BRAZO, escala: ESCALA, clips: {} },
  valores = [];
for (const [sexo, clases] of Object.entries(SACA)) {
  indice.clips[sexo] = {};
  for (const [clase, nombres] of Object.entries(clases))
    indice.clips[sexo][clase] = nombres.map(nombre => {
      const leido = leeClip(movimientos, sexo, nombre),
        { cuadros, dura } = clase === 'camina' ? empiezaEnElPie(leido) : leido,
        desde = valores.length;
      for (const cuadro of cuadros) valores.push(...cuadro.map(valor => Math.round(Math.max(-127, Math.min(127, valor * ESCALA)))));
      if (process.env.VER) console.log(nombre, cuadros[0].map(valor => valor.toFixed(2)).join(' '));
      return { desde, cuadros: cuadros.length, dura };
    });
}
let cabecera = JSON.stringify(indice);
cabecera += ' '.repeat((4 - (cabecera.length % 4)) % 4);
const largo = Buffer.alloc(4);
largo.writeUInt32LE(cabecera.length);
fs.writeFileSync(SALIDA, Buffer.concat([largo, Buffer.from(cabecera), Buffer.from(new Int8Array(valores).buffer)]));
console.log('movimientos.bin', Math.round(fs.statSync(SALIDA).size / 1000), 'KB');

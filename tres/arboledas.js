/* Economía Espejo en 3D · Las cortinas de árboles del campo, que se ven de lejos y cierran el horizonte. No las usa nadie más: se pueden sacar sin tocar el resto. */
import * as THREE from 'three';
import { METROS, Malla, azar, lienzo } from './util.js';

const ANCHO_DE_LAMINA = 1024,
  ALTO_DE_LAMINA = 256,
  VARIANTES = 2; // dibujos distintos, uno arriba del otro en la misma lámina
const LARGO = 46, // metros que cubre cada tramo de cortina
  ALTO = 11.5,
  PARTE_CON_ARBOLES = 0.9; // más arriba el dibujo está vacío, y en el borde se colaba el pasto del pie del otro
const PASO_X = 7.4 * 2, // van sobre los bordes de las quintas que pinta suelo.js, de a dos
  PASO_Y = 5.6 * 2;
const PUEBLO = { x0: -30, x1: 66, y0: -36 }; // hasta acá llegan las calles y los loteos: adentro no se pone ninguna
const CAMPO = { x0: -150, x1: 200, y0: -130, y1: 150 };
const MARGEN = 3; // casillas libres alrededor de un lugar o de la ruta
const RUTA = 9;

// una copa: muchas pinceladas cortas, oscuras abajo y claras arriba
function pintaCopa(pincel, tira, centro, base, ancho, alto) {
  for (let i = 0; i < 620; i++) {
    const angulo = tira() * 6.283,
      radio = Math.sqrt(tira()),
      x = centro + Math.cos(angulo) * radio * ancho,
      parte = 0.5 - Math.sin(angulo) * radio * 0.5,
      claro = 38 + (1 - parte) * 44 + tira() * 22;
    pincel.fillStyle = `rgb(${claro * 0.86},${claro},${claro * 0.42})`;
    pincel.beginPath();
    pincel.ellipse(x, base - alto * (1 - parte), 3 + tira() * 5, 2 + tira() * 3, tira() * 3, 0, 7);
    pincel.fill();
  }
}

function pintaCortina(pincel, tira, piso) {
  for (let x = 40; x < ANCHO_DE_LAMINA - 30; x += 34 + tira() * 46) {
    const alto = 105 + tira() * 120,
      copa = alto * (0.6 + tira() * 0.2);
    pincel.fillStyle = '#3f372b';
    pincel.fillRect(x - 3, piso - alto * 0.5, 6, alto * 0.5);
    pintaCopa(pincel, tira, x, piso - alto + copa, 24 + tira() * 26, copa);
  }
  // el yuyo del pie, para que no se vea el corte contra el suelo
  for (let i = 0; i < 900; i++) {
    const claro = 44 + tira() * 34;
    pincel.fillStyle = `rgb(${claro * 0.95},${claro},${claro * 0.45})`;
    pincel.fillRect(20 + tira() * (ANCHO_DE_LAMINA - 40), piso - tira() * tira() * 46, 3, 8);
  }
}

function creaMaterial() {
  const tira = azar(31);
  const lamina = new THREE.CanvasTexture(
    lienzo(ANCHO_DE_LAMINA, ALTO_DE_LAMINA * VARIANTES, pincel => {
      for (let i = 1; i <= VARIANTES; i++) pintaCortina(pincel, tira, ALTO_DE_LAMINA * i);
    })
  );
  lamina.colorSpace = THREE.SRGBColorSpace;
  lamina.anisotropy = 4;
  const material = new THREE.MeshLambertMaterial({ map: lamina, alphaTest: 0.4, side: THREE.DoubleSide });
  // Three.js da vuelta la luz en la cara de atrás: acá las dos caras miran al cielo, para que ninguna quede negra
  material.onBeforeCompile = programa => {
    programa.fragmentShader = programa.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;'
    );
  };
  material.customProgramCacheKey = () => 'arboledas';
  return material;
}

// ¿ese tramo cae en campo abierto, lejos del pueblo, de la ruta, del río y de cualquier lugar?
function hayCampo(datos, x, y) {
  if (x > PUEBLO.x0 && x < PUEBLO.x1 && y > PUEBLO.y0 && y < datos.lejos(x)) return false;
  if (Math.abs(y - RUTA) < MARGEN) return false;
  if (y > datos.orilla(x) - MARGEN * 2 && y < datos.lejos(x) + MARGEN * 2) return false;
  return Object.values(datos.PLACES).every(
    lugar => x < lugar.x - MARGEN * 2 || x > lugar.x + lugar.w + MARGEN * 2 || y < lugar.y - MARGEN * 2 || y > lugar.y + lugar.d + MARGEN * 2
  );
}

// una lámina parada, con la luz pareja como si mirara al cielo
function ponTramo(malla, [x, suelo, z], angulo, variante, escala) {
  const medioX = (Math.cos(angulo) * LARGO * escala) / 2,
    medioZ = (Math.sin(angulo) * LARGO * escala) / 2,
    abajo = variante / VARIANTES,
    esquinas = [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1]
    ].map(([lado, arriba]) =>
      malla.v(
        x + medioX * lado,
        suelo - 0.3 + arriba * PARTE_CON_ARBOLES * ALTO * escala,
        z + medioZ * lado,
        0,
        1,
        0,
        (lado + 1) / 2,
        abajo + (arriba * PARTE_CON_ARBOLES) / VARIANTES,
        [1, 1, 1]
      )
    );
  malla.i.push(esquinas[0], esquinas[1], esquinas[2], esquinas[0], esquinas[2], esquinas[3]);
}

export function arboledas(datos, terreno) {
  const tira = azar(77),
    malla = new Malla(),
    tramo = LARGO / METROS;
  const planta = (x, y, angulo) => {
    if (!hayCampo(datos, x, y)) return;
    const [metrosX, , metrosZ] = terreno.m3(x, y),
      variante = tira() < 0.5 ? 0 : 1,
      escala = 0.8 + tira() * 0.45;
    ponTramo(malla, [metrosX, terreno.fondoDe(x, y), metrosZ], angulo + (tira() - 0.5) * 0.08, variante, escala);
  };
  for (let x = CAMPO.x0; x < CAMPO.x1; x += PASO_X)
    for (let y = CAMPO.y0; y < CAMPO.y1; y += PASO_Y) {
      const suerte = tira();
      if (suerte < 0.3) for (let i = 0; i < 2; i++) planta(x + (i + 0.5) * tramo, y, 0);
      else if (suerte < 0.45) planta(x, y + tramo / 2, Math.PI / 2);
    }
  const cortinas = new THREE.Mesh(malla.geo(), creaMaterial());
  cortinas.name = 'arboledas';
  return cortinas;
}

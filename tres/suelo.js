/* Economía Espejo en 3D · El suelo: terreno con el cauce del río, calles, veredas, plaza, campos, puerto y represa.
   Sale de los datos de `pueblo.js` (`Pueblo.datos3()`): si allá se mueve una calle, acá también. */
import * as THREE from 'three';
import { METROS, Malla, manchas, azar, acota, lin, lienzo, pideFoto, pideLamina, relieve, suave, textura } from './util.js';
import { CAIDAS_DECLARA, caidasEnElSuelo, creaHojarasca, reparteHojarasca } from './hojarasca.js';
import { ALTO_EN_LA_PUERTA, avanceHaciaLaPuerta, frentesDeComercios } from './frentes.js';

export const AGUA = -1.15,
  FONDO = -3.2;
const ZONA = [-22, -11.5, 66, 38],
  PUNTOS_POR_CASILLA = 31; // la parte que se pinta con detalle: x, y, ancho y fondo, en casillas, y cuántos puntos por casilla
const LEJOS = [-64, -46, 172, 122]; // las quintas de alrededor

const GRIS_VEREDA = lin('#d8d4ca'),
  GRIS_CORDON = lin('#b4aea1'),
  GRIS_CUNETA = lin('#8d8a82'),
  AMARILLO = lin('#e9d9a0'),
  BLANCO = lin('#ecebe4');
const ALTO_VEREDA = 0.14,
  ALTO_ASFALTO = 0.02,
  ALTO_PINTURA = 0.035;
// en metros: ancho del cordón, radio de la esquina y ancho de la cuneta. Las medidas de cada calle salen de CORTE, en pueblo.js
const ANCHO_CORDON = 0.16,
  RADIO_ESQUINA = 3,
  ANCHO_CUNETA = 0.32,
  LADO_CAZUELA = 0.9;
const SENDERO = '#b39b78';
const COLOR_DE_LOTE = [
  '#7d8f38',
  '#97923b',
  '#b59a48',
  '#a07a43',
  '#80613f',
  '#74593b',
  '#6b7d3c',
  '#6f8c3c',
  '#7c983e',
  '#8fa142',
  '#ada04a',
  '#c0a354'
];

// ───── las texturas que se pintan acá ─────
// puntitos grises al azar, para que ninguna superficie sea lisa
function pintaGrano(azarDe, pincel, lado, cantidad, desde, hasta, opacidad = 0.16, chico = 1, grande = 4) {
  for (let i = 0; i < cantidad; i++) {
    const tono = (desde + (hasta - desde) * azarDe()) | 0;
    pincel.fillStyle = `rgba(${tono},${tono},${tono},${opacidad})`;
    const tamaño = chico + azarDe() * (grande - chico);
    pincel.fillRect(azarDe() * lado, azarDe() * lado, tamaño, tamaño);
  }
}

// dibuja también del otro lado de cada borde, para que la textura se repita sin costura
function pintaRepetido(pincel, lado, x, y, dibuja) {
  for (const i of [0, lado])
    for (const j of [0, lado]) {
      pincel.save();
      pincel.translate(x - i, y - j);
      dibuja();
      pincel.restore();
    }
}

function pintaMatasDeColor(azarDe, pincel, lado) {
  for (let i = 0; i < 150; i++) {
    const x = azarDe() * lado,
      y = azarDe() * lado,
      radio = 40 + azarDe() * 90,
      color = ['#4d6c2c', '#6b883f', '#567530', '#74893f', '#476428'][(azarDe() * 5) | 0];
    pintaRepetido(pincel, lado, x, y, () => {
      const degrade = pincel.createRadialGradient(0, 0, 0, 0, 0, radio);
      degrade.addColorStop(0, color + '70');
      degrade.addColorStop(1, color + '00');
      pincel.fillStyle = degrade;
      pincel.fillRect(-radio, -radio, radio * 2, radio * 2);
    });
  }
}

// hojitas cortas: abajo las oscuras, arriba las que toca el sol
function pintaHojitas(azarDe, pincel, lado) {
  for (let capa = 0; capa < 14; capa++) {
    const color = [
      '#3b5620',
      '#456326',
      '#33501c',
      '#54742f',
      '#4b6a2a',
      '#5f8036',
      '#6c8c3e',
      '#587a31',
      '#7b9748',
      '#64843a',
      '#8a9f52',
      '#70903f',
      '#97a860',
      '#7f9a4b'
    ][capa];
    pincel.strokeStyle = color;
    pincel.globalAlpha = 0.62 - capa * 0.012;
    pincel.lineWidth = 1.1 + azarDe() * 0.7;
    pincel.beginPath();
    for (let i = 0; i < 6200; i++) {
      const x = azarDe() * lado,
        y = azarDe() * lado,
        largo = 4 + azarDe() * 8,
        angulo = azarDe() * 6.283;
      pincel.moveTo(x, y);
      pincel.lineTo(x + Math.cos(angulo) * largo, y + Math.sin(angulo) * largo);
    }
    pincel.stroke();
  }
}

function texturaDePasto(azarDe) {
  return textura(
    1024,
    (pincel, lado) => {
      pincel.fillStyle = '#5c7a35';
      pincel.fillRect(0, 0, lado, lado);
      pintaMatasDeColor(azarDe, pincel, lado);
      pintaHojitas(azarDe, pincel, lado);
      pincel.globalAlpha = 0.5;
      for (let i = 0; i < 900; i++) {
        pincel.fillStyle = azarDe() < 0.6 ? '#a99f63' : '#8b7a4c';
        pincel.fillRect(azarDe() * lado, azarDe() * lado, 1 + azarDe() * 2, 1 + azarDe() * 3);
      }
      pincel.globalAlpha = 1;
    },
    { k: 4 }
  );
}

function texturaDeCesped(pasto) {
  return textura(
    512,
    (pincel, lado) => {
      pincel.drawImage(pasto.image, 0, 0, lado, lado);
      pincel.fillStyle = 'rgba(92,126,54,.42)';
      pincel.fillRect(0, 0, lado, lado);
    },
    { k: 2.6 }
  );
}

function texturaDeTierra(azarDe) {
  return textura(
    512,
    (pincel, lado) => {
      pincel.fillStyle = '#a58d6d';
      pincel.fillRect(0, 0, lado, lado);
      pintaGrano(azarDe, pincel, lado, 9000, 70, 235, 0.14);
      for (let i = 0; i < 420; i++) {
        const radio = 1 + azarDe() * 4,
          tono = (120 + azarDe() * 90) | 0;
        pincel.fillStyle = `rgb(${tono},${(tono * 0.92) | 0},${(tono * 0.8) | 0})`;
        pincel.beginPath();
        pincel.ellipse(azarDe() * lado, azarDe() * lado, radio, radio * 0.7, azarDe() * 3, 0, 7);
        pincel.fill();
      }
    },
    { k: 3 }
  );
}

function pintaRajaduras(azarDe, pincel, lado) {
  pincel.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    let x = azarDe() * lado,
      y = azarDe() * lado,
      angulo = azarDe() * 6.28;
    pincel.strokeStyle = 'rgba(28,28,30,.55)';
    pincel.lineWidth = 1 + azarDe() * 1.6;
    pincel.beginPath();
    pincel.moveTo(x, y);
    for (let j = 0; j < 22; j++) {
      angulo += (azarDe() - 0.5) * 0.9;
      x += Math.cos(angulo) * 9;
      y += Math.sin(angulo) * 9;
      pincel.lineTo(x, y);
    }
    pincel.stroke();
  }
}

function texturaDeAsfalto(azarDe) {
  return textura(
    1024,
    (pincel, lado) => {
      pincel.fillStyle = '#5a5b5c';
      pincel.fillRect(0, 0, lado, lado);
      pintaGrano(azarDe, pincel, lado, 60000, 40, 170, 0.22, 1, 3);
      for (let i = 0; i < 16; i++) {
        const x = azarDe() * lado,
          y = azarDe() * lado,
          radio = 60 + azarDe() * 130;
        pintaRepetido(pincel, lado, x, y, () => {
          const degrade = pincel.createRadialGradient(0, 0, 0, 0, 0, radio),
            tono = azarDe() < 0.5 ? '40,40,42' : '120,120,118';
          degrade.addColorStop(0, `rgba(${tono},.16)`);
          degrade.addColorStop(1, `rgba(${tono},0)`);
          pincel.fillStyle = degrade;
          pincel.fillRect(-radio, -radio, radio * 2, radio * 2);
        });
      }
      pintaRajaduras(azarDe, pincel, lado);
    },
    { k: 7 }
  );
}

// las juntas de una grilla de m por m losas
function pintaJuntas(pincel, lado, losas) {
  const ancho = lado / losas;
  for (let i = 0; i <= losas; i++) {
    pincel.beginPath();
    pincel.moveTo(i * ancho, 0);
    pincel.lineTo(i * ancho, lado);
    pincel.moveTo(0, i * ancho);
    pincel.lineTo(lado, i * ancho);
    pincel.stroke();
  }
}

function texturaDeVereda(azarDe) {
  return textura(
    512,
    (pincel, lado) => {
      const losas = 4,
        ancho = lado / losas;
      for (let i = 0; i < losas; i++)
        for (let j = 0; j < losas; j++) {
          const tono = 176 + azarDe() * 26;
          pincel.fillStyle = `rgb(${tono | 0},${(tono * 0.975) | 0},${(tono * 0.93) | 0})`;
          pincel.fillRect(i * ancho, j * ancho, ancho, ancho);
        }
      pintaGrano(azarDe, pincel, lado, 9000, 90, 235, 0.12, 1, 3);
      pincel.strokeStyle = 'rgba(80,76,68,.8)';
      pincel.lineWidth = 3;
      pintaJuntas(pincel, lado, losas);
    },
    { k: 2.4 }
  );
}

function texturaDeHormigon(azarDe) {
  return textura(
    512,
    (pincel, lado) => {
      pincel.fillStyle = '#b9b6ae';
      pincel.fillRect(0, 0, lado, lado);
      pintaGrano(azarDe, pincel, lado, 12000, 80, 240, 0.1);
      for (let i = 0; i < 26; i++) {
        const x = azarDe() * lado,
          largo = 40 + azarDe() * 200;
        const degrade = pincel.createLinearGradient(0, 0, 0, largo);
        degrade.addColorStop(0, 'rgba(70,66,58,.2)');
        degrade.addColorStop(1, 'rgba(70,66,58,0)');
        pincel.fillStyle = degrade;
        pincel.fillRect(x, 0, 3 + azarDe() * 14, largo);
      }
    },
    { k: 4 }
  );
}

// paños de hormigón de cuatro metros y medio, con sus juntas
function texturaDePlataforma(azarDe) {
  return textura(
    1024,
    (pincel, lado) => {
      const losas = 3,
        ancho = lado / losas;
      for (let i = 0; i < losas; i++)
        for (let j = 0; j < losas; j++) {
          const tono = 172 + azarDe() * 16;
          pincel.fillStyle = `rgb(${tono | 0},${(tono * 0.99) | 0},${(tono * 0.955) | 0})`;
          pincel.fillRect(i * ancho, j * ancho, ancho, ancho);
        }
      pintaGrano(azarDe, pincel, lado, 26000, 90, 235, 0.1, 1, 3);
      for (let i = 0; i < 18; i++) {
        const x = azarDe() * lado,
          y = azarDe() * lado,
          radio = 30 + azarDe() * 120;
        pintaRepetido(pincel, lado, x, y, () => {
          const degrade = pincel.createRadialGradient(0, 0, 0, 0, 0, radio);
          degrade.addColorStop(0, 'rgba(74,72,66,.13)');
          degrade.addColorStop(1, 'rgba(74,72,66,0)');
          pincel.fillStyle = degrade;
          pincel.fillRect(-radio, -radio, radio * 2, radio * 2);
        });
      }
      pincel.strokeStyle = 'rgba(66,64,58,.7)';
      pincel.lineWidth = 4;
      pintaJuntas(pincel, lado, losas);
    },
    { k: 13.5 }
  );
}

// el relieve del agua: muchas ondas sumadas, guardadas como normales
function texturaDeOlas(azarDe) {
  return textura(
    512,
    (pincel, lado) => {
      const imagen = pincel.createImageData(lado, lado),
        ondas = Array.from({ length: 48 }, () => {
          const frecuencia = 1.5 + azarDe() * 14,
            angulo = azarDe() * 6.28;
          return [
            Math.round(Math.cos(angulo) * frecuencia),
            Math.round(Math.sin(angulo) * frecuencia),
            azarDe() * 6.28,
            1 / (1 + frecuencia * 0.55)
          ];
        });
      for (const onda of ondas) onda[4] = Float32Array.from({ length: lado }, (_, i) => Math.cos((i / lado) * 6.2832 + onda[2]) * onda[3]);
      for (let j = 0; j < lado; j++)
        for (let i = 0; i < lado; i++) {
          let pendienteX = 0,
            pendienteY = 0;
          for (const onda of ondas) {
            const alto = onda[4][(onda[0] * i + onda[1] * j) & (lado - 1)];
            pendienteX += alto * onda[0];
            pendienteY += alto * onda[1];
          }
          const punto = (j * lado + i) * 4,
            norma = Math.hypot(pendienteX * 0.035, pendienteY * 0.035, 1);
          imagen.data[punto] = (((pendienteX * 0.035) / norma) * 0.5 + 0.5) * 255;
          imagen.data[punto + 1] = (((pendienteY * 0.035) / norma) * 0.5 + 0.5) * 255;
          imagen.data[punto + 2] = ((1 / norma) * 0.5 + 0.5) * 255;
          imagen.data[punto + 3] = 255;
        }
      pincel.putImageData(imagen, 0, 0);
    },
    { dato: 1 }
  );
}

export function texturas() {
  const azarDe = azar(91);
  const pasto = texturaDePasto(azarDe);
  const cesped = texturaDeCesped(pasto),
    tierra = texturaDeTierra(azarDe);
  const asfalto = texturaDeAsfalto(azarDe);
  const vereda = texturaDeVereda(azarDe);
  const hormigon = texturaDeHormigon(azarDe);
  const plataf = texturaDePlataforma(azarDe);
  const olas = texturaDeOlas(azarDe);
  return { pasto, cesped, tierra, asfalto, vereda, hormigon, plataf, olas, manchas: manchas() };
}

// ───── las cuentas del mapa ─────
// obra: lo que se va levantando. `bolsa` junta las piezas por material hasta que se arman las mallas
function puntoEnMetros(datos, x, y, altura = 0) {
  const [este, sur] = datos.doblar(x, y);
  return [este * METROS, altura, sur * METROS];
}

function puntoEnLugar(datos, id, x, y, altura = 0) {
  const [este, sur] = datos.enc3(id, x, y);
  return [este * METROS, altura, sur * METROS];
}

const pieza = (obra, clave) => obra.bolsa[clave] || (obra.bolsa[clave] = new Malla());

// ───── cuánto mide el terreno en cada punto ─────
const esMuelle = x => x > 16.3 && x < 23.7;

function alturaDelTerreno(datos, x, y) {
  const desdeOrilla = y - datos.orilla(x),
    hastaOrilla = datos.lejos(x) - y;
  if (desdeOrilla < -0.12 && hastaOrilla > 0) return 0;
  const rampa = esMuelle(x) ? 0.06 : 0.95;
  let altura = hastaOrilla > 0 ? -suave(-0.1, rampa, desdeOrilla) * -FONDO : -suave(-0.35, 0.8, hastaOrilla) * -FONDO;
  if (desdeOrilla > 0 && hastaOrilla > 0)
    altura = Math.max(-suave(-0.1, rampa, desdeOrilla), -suave(-0.35, 0.8, hastaOrilla) * 0 - suave(-0.1, rampa, desdeOrilla)) * -FONDO;
  if (hastaOrilla < 1.2) altura = Math.max(altura, FONDO * suave(-0.3, 1.2, hastaOrilla));
  for (const [islaX, islaY, radioX, radioY] of datos.ISLAS) {
    const adentro = 1 - Math.sqrt(((x - islaX) / (radioX * 1.08)) ** 2 + ((y - islaY) / (radioY * 1.12)) ** 2);
    if (adentro > -0.35) altura = Math.max(altura, AGUA + acota(adentro * 5.5, -2, 1.25));
  }
  return altura;
}

function columnasDelTerreno() {
  const columnas = [];
  for (let x = -190; x < -48; x += 9) columnas.push(x);
  for (let x = -46; x <= 80; x += 0.5) columnas.push(x);
  for (let x = 81; x < 104; x++) columnas.push(x);
  for (let x = 104; x < 240; x += 9) columnas.push(x);
  return columnas;
}

// una fila a cada lado de cada calle, donde la cuadrícula se estira
function filasDeBase(datos) {
  const filas = [];
  for (const y of [-190, -140, -100, -74, -54, -40, -30]) filas.push(y);
  for (let y = -24; y <= 21; y += 2.5) filas.push(y);
  for (const y of datos.YS) filas.push(y - 0.5, y + 0.5);
  return [...new Set(filas)].sort((a, b) => a - b);
}

// en cada columna las filas se aprietan contra las dos orillas del río
function filasDeColumna(datos, base, x) {
  const orilla = datos.orilla(x),
    enfrente = Math.max(orilla + 7, datos.lejos(x)),
    filas = base.map((y, i) => Math.min(y, orilla - 1.25 - (base.length - 1 - i) * 0.2));
  for (const corrida of [-1.1, -0.6, -0.3, -0.12, 0, 0.12, 0.28, 0.5, 0.75, 1.05, 1.5]) filas.push(orilla + corrida);
  const partes = 24,
    desde = orilla + 1.5,
    hasta = enfrente - 1.3;
  for (let i = 1; i < partes; i++) filas.push(desde + ((hasta - desde) * i) / partes);
  for (const corrida of [-1.3, -0.9, -0.5, -0.2, 0.1, 0.4, 1, 2.5, 6, 14, 30, 60, 110, 190]) filas.push(enfrente + corrida);
  return filas;
}

function geometriaDelTerreno(datos) {
  const columnas = columnasDelTerreno(),
    base = filasDeBase(datos);
  const porColumna = filasDeColumna(datos, base, 0).length,
    puntos = [],
    are = [],
    uvs = [];
  for (const x of columnas)
    for (const y of filasDeColumna(datos, base, x)) {
      const [metrosX, , metrosZ] = puntoEnMetros(datos, x, y),
        altura = alturaDelTerreno(datos, x, y),
        desdeOrilla = y - datos.orilla(x),
        hastaOrilla = datos.lejos(x) - y,
        playa = 0.16 + 0.55 * acota(Math.sin(x * 0.33 + 2.4) * 1.6, 0, 1) + 0.06 * Math.sin(x * 3.1);
      puntos.push(metrosX, altura, metrosZ);
      are.push(
        altura < -0.04 || (!esMuelle(x) && desdeOrilla > -playa && desdeOrilla < 1) ? 1 : hastaOrilla < 0.3 && hastaOrilla > -0.4 ? 0.8 : 0
      );
      uvs.push(x, y);
    }
  const indices = [];
  for (let i = 0; i + 1 < columnas.length; i++)
    for (let j = 0; j + 1 < porColumna; j++) {
      const primero = i * porColumna + j,
        segundo = primero + porColumna;
      indices.push(primero, primero + 1, segundo, segundo, primero + 1, segundo + 1);
    }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3));
  geometria.setAttribute('aArena', new THREE.Float32BufferAttribute(are, 1));
  geometria.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometria.setIndex(indices);
  geometria.computeVertexNormals();
  return geometria;
}

function ponTerreno(obra) {
  const geometria = geometriaDelTerreno(obra.datos);
  const terreno = new THREE.Mesh(geometria, creaMaterialDelSuelo(obra));
  terreno.receiveShadow = true;
  terreno.name = 'terreno';
  terreno.renderOrder = 8;
  obra.grupo.add(terreno);
}

// ───── lo que se pinta arriba del pasto: huellas, canteros, tierra arada ─────
// quintas y potreros sin dueño en el juego: solo paisaje
function pintaQuintas(datos, azarDe, pincel) {
  pincel.scale(9, 9);
  pincel.translate(-LEJOS[0], -LEJOS[1]);
  const colores = ['#6a7d3f', '#8a9150', '#5f7439', '#b0a062', '#75803f', '#8b7650', '#a39a58', '#6d8142'];
  let cuenta = 0;
  for (let x = LEJOS[0]; x < LEJOS[0] + LEJOS[2]; x += 7.4)
    for (let y = LEJOS[1]; y < 24; y += 5.6) {
      cuenta++;
      const ancho = 6.7 + (cuenta % 3) * 0.3,
        fondo = 5 - (cuenta % 4) * 0.25;
      if (
        (x + ancho > -8.2 && x < 40 && y + fondo > -2.2) ||
        (x + ancho > 22.2 && x < 22.5 + datos.QX && y + fondo > -9.8 + datos.QY && y < -1) ||
        (y < 10 && y + fondo > 8) ||
        y + fondo > datos.orilla(x) - 1.6 ||
        y + fondo > datos.orilla(x + ancho) - 1.6 ||
        (cuenta * 7) % 6 === 0 ||
        (x + ancho > 33 && y + fondo > 14.6 && y < 21)
      )
        continue;
      pincel.globalAlpha = 0.82;
      pincel.fillStyle = colores[(cuenta * 5 + (cuenta >> 3)) % 8];
      pincel.fillRect(x, y, ancho, fondo);
      pincel.globalAlpha = 0.2;
      if (cuenta % 3)
        for (let i = 0.15; i < fondo; i += 0.34) {
          pincel.fillStyle = cuenta % 2 ? '#22300f' : '#d9e6a0';
          pincel.fillRect(x, y + i, ancho, 0.15);
        }
      pincel.globalAlpha = 0.7;
      pincel.strokeStyle = '#56663a';
      pincel.lineWidth = 0.16;
      pincel.strokeRect(x, y, ancho, fondo);
    }
  pincel.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 90; i++) {
    pincel.globalAlpha = 0.1;
    pincel.fillStyle = azarDe() < 0.6 ? '#3c5626' : '#9aa75a';
    pincel.beginPath();
    pincel.ellipse(LEJOS[0] + azarDe() * LEJOS[2], LEJOS[1] + azarDe() * LEJOS[3], 2 + azarDe() * 6, 1 + azarDe() * 3, azarDe() * 3, 0, 7);
    pincel.fill();
  }
  pincel.globalAlpha = 1;
}

function creaLienzos(obra) {
  const azarDe = azar(5);
  const afuera = (obra.afuera = new THREE.CanvasTexture(lienzo(LEJOS[2] * 9, LEJOS[3] * 9, g => pintaQuintas(obra.datos, azarDe, g))));
  afuera.colorSpace = THREE.SRGBColorSpace;
  afuera.anisotropy = 8;
  const cerca = (obra.cerca = Object.assign(document.createElement('canvas'), {
    width: ZONA[2] * PUNTOS_POR_CASILLA,
    height: ZONA[3] * PUNTOS_POR_CASILLA
  }));
  cerca.getContext('2d', { willReadFrequently: true });
  /* en memoria común: en la placa, lo primero que se pinta mientras carga todo se puede perder */ const texturaCerca = (obra.texturaCerca =
    new THREE.CanvasTexture(cerca));
  texturaCerca.colorSpace = THREE.SRGBColorSpace;
  texturaCerca.anisotropy = 8;
}

const TERRENO_COLOR = `
        float dc=distance(vW,cameraPosition);vec2 w=vW.xz;float g1=texture2D(tR,w*.0015).r,g2=texture2D(tR,w*.0069+.3).r;
        vec3 p0=texture2D(tP,w/2.6).rgb,p1=texture2D(tP,w.yx/17.+.3).rgb,p=mix(p0,p1,.30+.45*smoothstep(18.,120.,dc));p=mix(vec3(.150,.186,.060),p,.85-.35*smoothstep(10.,70.,dc));p*=1.-.18*smoothstep(15.,60.,dc);float lu=dot(p,vec3(.35,.5,.15));
        p*=mix(vec3(.90,.94,.62),vec3(1.40,1.18,.80),g1*.75+g2*.35);p=mix(p,vec3(dot(p,vec3(.3,.6,.1)))*vec3(1.02,1.06,.62),.16);p=mix(p,vec3(.40,.33,.17)*(.55+lu*2.1),smoothstep(.70,.90,g2)*.22+seco*.6);
        vec3 t=texture2D(tT,w/3.).rgb;float lt=dot(t,vec3(.34));
        vec2 ul=(vC-vec2(${LEJOS[0]}.,${LEJOS[1]}.))/vec2(${LEJOS[2]}.,${LEJOS[3]}.);if(ul.x>0.&&ul.x<1.&&ul.y>0.&&ul.y<1.){vec4 l=texture2D(tL,vec2(ul.x,1.-ul.y));float e=l.a*smoothstep(0.,.04,min(min(ul.x,1.-ul.x),min(ul.y,1.-ul.y)));p=mix(p,l.rgb/max(l.a,.01)*(.42+lu*2.6),e*.8*(1.-vir));}
        p*=mix(vec3(.46,.60,.34),vec3(1.),smoothstep(24.,190.,dc));
        vec2 uc=(vC-vec2(${ZONA[0].toFixed(1)},${ZONA[1].toFixed(1)}))/vec2(${ZONA[2]}.,${ZONA[3]}.);float moj=0.;if(uc.x>0.&&uc.x<1.&&uc.y>0.&&uc.y<1.){vec4 c=texture2D(tC,vec2(uc.x,1.-uc.y));float a=smoothstep(.18,.82,c.a+(texture2D(tR,w*.13).g-.5)*.6*step(.02,c.a));p=mix(p,c.rgb/max(c.a,.01)*(.5+lt*1.75),a);}
        vec3 ar=vec3(.62,.53,.37)*(.62+lt*1.35);float hu=smoothstep(-.35,-1.25,vW.y+g2*.25);ar*=mix(vec3(1.),vec3(.42,.42,.40),hu);float sa=smoothstep(.25,.75,vA+(g2-.45)*.7);p=mix(p,ar,sa);p=mix(p,vec3(.10,.115,.085),smoothstep(-1.4,-2.8,vW.y));
        diffuseColor.rgb*=p;`;
const TERRENO_NORMAL = `if(dc<90.){float k=1.-smoothstep(30.,90.,dc);vec2 e=vec2(.02,0.);float h0=dot(texture2D(tP,w/5.).rgb,vec3(.34)),hx=dot(texture2D(tP,(w+e.xy)/5.).rgb,vec3(.34)),hz=dot(texture2D(tP,(w+e.yx)/5.).rgb,vec3(.34));normal=normalize(normal+(viewMatrix*vec4((h0-hx)*.8*k,0.,(h0-hz)*.8*k,0.)).xyz);}`;

function creaMaterialDelSuelo(obra) {
  creaLienzos(obra);
  const { tex } = obra;
  const material = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 });
  material.userData.u = {
    tP: { value: tex.pasto },
    tT: { value: tex.tierra },
    tL: { value: obra.afuera },
    tC: { value: obra.texturaCerca },
    tR: { value: tex.manchas },
    seco: { value: 0 },
    vir: { value: 0 },
    moja: { value: 0 }
  };
  material.onBeforeCompile = programa => {
    Object.assign(programa.uniforms, material.userData.u, obra.hojarasca.uniformes);
    programa.vertexShader =
      'attribute float aArena;varying float vA;varying vec2 vC;varying vec3 vW;\n' +
      programa.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=aArena;vC=uv;vW=position;');
    programa.fragmentShader =
      'uniform sampler2D tP,tT,tL,tC,tR;uniform float seco,vir;varying float vA;varying vec2 vC;varying vec3 vW;\n' +
      CAIDAS_DECLARA +
      programa.fragmentShader.replace('#include <map_fragment>', TERRENO_COLOR + caidasEnElSuelo('vW', 'dc')).replace('#include <normal_fragment_maps>', TERRENO_NORMAL);
  };
  material.customProgramCacheKey = () => 'suelo7';
  obra.mat.suelo = material;
  return material;
}

// ───── lo que se pinta sobre el terreno de cerca. Puntos en casillas ─────
function pintaRaya(pincel, puntos, ancho, color) {
  pincel.strokeStyle = color;
  pincel.lineWidth = ancho;
  pincel.beginPath();
  puntos.forEach((p, i) => (i ? pincel.lineTo(...p) : pincel.moveTo(...p)));
  pincel.stroke();
}

function pintaPoligono(pincel, puntos, color) {
  pincel.fillStyle = color;
  pincel.beginPath();
  puntos.forEach((p, i) => (i ? pincel.lineTo(...p) : pincel.moveTo(...p)));
  pincel.closePath();
  pincel.fill();
}

// un rectángulo pegado a un lugar, que se corre y gira con él
function pintaEnLugar(datos, pincel, id, x, y, ancho, fondo, color) {
  const esquinaDe = (casillaX, casillaY) => datos.plano(...datos.enc3(id, casillaX, casillaY));
  pintaPoligono(pincel, [esquinaDe(x, y), esquinaDe(x + ancho, y), esquinaDe(x + ancho, y + fondo), esquinaDe(x, y + fondo)], color);
}

// una huella de tierra que se desvanece en las dos puntas
function pintaHuella(pincel, desde, hasta, ancho, corrido, color) {
  const vertical = desde[0] === hasta[0];
  const degrade = pincel.createLinearGradient(desde[0], desde[1], hasta[0], hasta[1]);
  degrade.addColorStop(0, `rgba(${color},0)`);
  degrade.addColorStop(0.2, `rgba(${color},1)`);
  degrade.addColorStop(0.8, `rgba(${color},1)`);
  degrade.addColorStop(1, `rgba(${color},0)`);
  pintaRaya(
    pincel,
    vertical
      ? [
          [desde[0] + corrido, desde[1]],
          [hasta[0] + corrido, hasta[1]]
        ]
      : [
          [desde[0], desde[1] + corrido],
          [hasta[0], hasta[1] + corrido]
        ],
    ancho,
    degrade
  );
}

function pintaSendero(azarDe, pincel, desde, hasta) {
  const vertical = desde[0] === hasta[0];
  pintaHuella(pincel, desde, hasta, 0.66, 0, '146,124,92');
  pintaHuella(pincel, desde, hasta, 0.1, -0.14, '122,101,73');
  pintaHuella(pincel, desde, hasta, 0.1, 0.14, '122,101,73');
  for (let i = 0; i < 70; i++) {
    const parte = 0.1 + azarDe() * 0.8,
      costado = (azarDe() - 0.5) * 0.8,
      x = desde[0] + (hasta[0] - desde[0]) * parte + (vertical ? costado : 0),
      y = desde[1] + (hasta[1] - desde[1]) * parte + (vertical ? 0 : costado);
    pincel.fillStyle = azarDe() < 0.55 ? 'rgba(112,94,66,.28)' : 'rgba(176,154,118,.3)';
    pincel.beginPath();
    pincel.ellipse(x, y, 0.05 + azarDe() * 0.22, 0.04 + azarDe() * 0.12, vertical ? 1.57 : 0, 0, 7);
    pincel.fill();
  }
}

// al empezar de cero solo hay senderos y el suelo de la iglesia
function pintaArranque(datos, azarDe, pincel) {
  const i = datos.PLACES.igl;
  pintaEnLugar(datos, pincel, 'igl', i.x - 0.26, i.y - 0.24, i.w + 0.52, i.d + 0.48, 'rgba(158,140,106,.75)');
  for (const [desde, hasta] of datos.TRAZA) pintaSendero(azarDe, pincel, desde, hasta);
  pintaRaya(pincel, datos.CAMI, 0.3, SENDERO);
  pintaRaya(pincel, datos.CAMI, 0.1, 'rgba(120,98,70,.5)');
}

function pintaPatios(datos, pincel, W) {
  for (const id in datos.PLACES) {
    const lugar = datos.PLACES[id];
    if (datos.campo(id) || datos.away(id)) continue;
    const esCasa = lugar.t === 'casa',
      cuenta = W.a[id];
    if (esCasa) {
      const enObra = cuenta && cuenta.obr;
      if (enObra || (cuenta && cuenta.lot === 1))
        pintaEnLugar(
          datos,
          pincel,
          id,
          lugar.x - 0.22,
          lugar.y - 0.2,
          lugar.w + 0.44,
          lugar.d + 0.5,
          enObra ? '#a08562' : 'rgba(150,128,92,.55)'
        );
      else if (lugar.k === 'villa')
        pintaEnLugar(datos, pincel, id, lugar.x - 0.3, lugar.y - 0.28, lugar.w + 0.6, lugar.d + 0.6, 'rgba(158,132,98,.85)');
      else if (lugar.k === 'bajo')
        pintaEnLugar(datos, pincel, id, lugar.x - 0.2, lugar.y + lugar.d - 0.05, lugar.w + 0.4, 0.3, 'rgba(150,130,95,.5)');
    } else if (['cant', 'hidro', 'corr', 'obra', 'obr2', 'puerto', 'gas'].includes(lugar.t))
      pintaEnLugar(
        datos,
        pincel,
        id,
        lugar.x - 0.35,
        lugar.y - 0.3,
        lugar.w + 0.7,
        lugar.d + 0.75,
        lugar.t === 'cant' ? '#b59a74' : '#9d8f78'
      );
  }
}

function pintaCaminosDeTierra(datos, azarDe, pincel, W) {
  const camV = [[36.2, datos.TIE], ...datos.SENDA.slice(0, 2), [23.4, 20.42]];
  for (let i = 0; i < 60; i++) {
    pincel.fillStyle = 'rgba(156,132,100,.28)';
    pincel.beginPath();
    pincel.ellipse(28.4 + azarDe() * 7.4, 21.6 + azarDe() * 2.7, 0.3 + azarDe() * 0.7, 0.2 + azarDe() * 0.4, azarDe() * 3, 0, 7);
    pincel.fill();
  }
  if (W.a.h47 && W.a.h47.sin) {
    pintaRaya(pincel, camV, 0.62, '#9f8462');
    pintaRaya(pincel, camV, 0.12, '#80694c');
  }
  pintaRaya(
    pincel,
    [
      [-7.5, 22.4],
      [-7.8, 23.1],
      [-11.2, 23.55]
    ],
    0.5,
    SENDERO
  ); // camino a la represa
}

function pintaBosta(azarDe, pincel, lote) {
  for (let i = 0; i < 7; i++) {
    pincel.fillStyle = 'rgba(134,112,80,.4)';
    pincel.beginPath();
    pincel.ellipse(
      lote.x + 0.4 + azarDe() * (lote.w - 0.8),
      lote.y + 0.4 + azarDe() * (lote.d - 0.8),
      0.1 + azarDe() * 0.25,
      0.08 + azarDe() * 0.14,
      0,
      0,
      7
    );
    pincel.fill();
  }
}

function pintaLotes(datos, azarDe, pincel, mes, dry) {
  datos.LOTS.forEach((lote, numero) => {
    const uso = datos.lotUse(numero),
      color = uso === 'vacas' ? (dry ? '#a3935a' : '#7f9a4c') : uso === 'huerta' ? '#6b4f35' : dry ? '#a99359' : COLOR_DE_LOTE[mes];
    pincel.globalAlpha = uso === 'vacas' ? 0.45 : 1;
    pincel.fillStyle = color;
    pincel.fillRect(lote.x, lote.y, lote.w, lote.d);
    pincel.globalAlpha = 1;
    if (uso !== 'vacas')
      for (let i = 0.06; i < lote.d; i += uso === 'huerta' ? 0.24 : 0.13) {
        pincel.fillStyle = 'rgba(50,34,18,.35)';
        pincel.fillRect(lote.x, lote.y + i, lote.w, uso === 'huerta' ? 0.09 : 0.045);
      }
    pintaRaya(
      pincel,
      [
        [lote.x - 0.1, lote.y - 0.1],
        [lote.x + lote.w + 0.1, lote.y - 0.1],
        [lote.x + lote.w + 0.1, lote.y + lote.d + 0.1],
        [lote.x - 0.1, lote.y + lote.d + 0.1],
        [lote.x - 0.1, lote.y - 0.1]
      ],
      0.16,
      'rgba(150,126,90,.75)'
    );
    if (uso === 'vacas') pintaBosta(azarDe, pincel, lote);
  });
}

function pintaOvalo(pincel, centroX, centroY, radioX, radioY, color) {
  pincel.fillStyle = color;
  pincel.beginPath();
  for (let i = 0; i < 40; i++) {
    const angulo = (i / 40) * 6.2832,
      borde = 1 + 0.12 * Math.sin(angulo * 3 + 1) + 0.06 * Math.sin(angulo * 5);
    pincel[i ? 'lineTo' : 'moveTo'](centroX + Math.cos(angulo) * radioX * borde, centroY + Math.sin(angulo) * radioY * borde);
  }
  pincel.fill();
}

// cancha del country
function pintaCancha(datos, pincel) {
  const corridoX = datos.QX,
    corridoY = datos.QY;
  pintaOvalo(pincel, 6.8 + corridoX, -3.3 + corridoY, 1.65, 0.95, '#7fa14a');
  pintaOvalo(pincel, 6.2 + corridoX, -3.4 + corridoY, 0.62, 0.4, '#93b45c');
  pintaOvalo(pincel, 5.6 + corridoX, -2.6 + corridoY, 0.34, 0.2, '#d9c79a');
  pintaOvalo(pincel, 8.4 + corridoX, -3.1 + corridoY, 1.02, 0.66, '#a29a78');
}

// borde de las calles gastado
function pintaBordesGastados(datos, azarDe, pincel) {
  const { RX: callesX, RY: callesY, WEST, HW: medioAncho } = datos;
  for (let i = 0; i < 260; i++) {
    const vertical = i % 2,
      calle = vertical ? callesX[(i >> 1) % callesX.length] : callesY[(i >> 1) % callesY.length],
      tramo = vertical ? -0.8 + azarDe() * 23 : WEST + azarDe() * 44;
    if (!vertical && tramo > WEST + medioAncho(calle)) continue;
    const costado = azarDe() < 0.5 ? -0.56 : 0.56;
    pincel.fillStyle = 'rgba(150,132,98,.35)';
    pincel.beginPath();
    pincel.ellipse(
      vertical ? calle + costado : tramo,
      vertical ? tramo : calle + costado,
      0.06 + azarDe() * 0.12,
      0.05 + azarDe() * 0.1,
      0,
      0,
      7
    );
    pincel.fill();
  }
}

// cambia con el mes, la sequía, los terrenos y el barrio nuevo
function pinta(obra, W) {
  crece(obra);
  const { datos, cerca } = obra;
  const pincel = cerca.getContext('2d');
  pincel.setTransform(1, 0, 0, 1, 0, 0);
  pincel.clearRect(0, 0, cerca.width, cerca.height);
  pincel.setTransform(PUNTOS_POR_CASILLA, 0, 0, PUNTOS_POR_CASILLA, -ZONA[0] * PUNTOS_POR_CASILLA, -ZONA[1] * PUNTOS_POR_CASILLA);
  pincel.lineJoin = pincel.lineCap = 'round';
  const azarDe = azar(17);
  obra.mat.suelo.userData.u.vir.value = obra.virgen ? 1 : 0;
  if (obra.virgen) {
    pintaArranque(datos, azarDe, pincel);
    obra.texturaCerca.needsUpdate = true;
    return;
  }
  pintaPatios(datos, pincel, W);
  pintaCaminosDeTierra(datos, azarDe, pincel, W);
  const mes = datos.month(),
    dry = W.shock && W.shock.sequia;
  pintaLotes(datos, azarDe, pincel, mes, dry);
  pintaCancha(datos, pincel);
  pintaBordesGastados(datos, azarDe, pincel);
  obra.texturaCerca.needsUpdate = true;
  obra.mat.suelo.userData.u.seco.value = dry ? 0.8 : 0;
}

// ───── losas que siguen la curva de las calles ─────
// en `malla`, de alto h0 a h1; con `id`, las coordenadas son las del lugar
function losaEn(obra, malla, desdeX, desdeY, ancho, fondo, base, tope, col = [1, 1, 1], id) {
  const punto = id
      ? (x, y, altura) => puntoEnLugar(obra.datos, id, x, y, altura)
      : (x, y, altura) => puntoEnMetros(obra.datos, x, y, altura),
    columnas = Math.max(1, Math.ceil(ancho / 0.8)),
    filas = Math.max(1, Math.ceil(fondo / 0.8));
  for (let i = 0; i < columnas; i++)
    for (let j = 0; j < filas; j++) {
      const oeste = desdeX + (ancho * i) / columnas,
        este = desdeX + (ancho * (i + 1)) / columnas,
        norte = desdeY + (fondo * j) / filas,
        sur = desdeY + (fondo * (j + 1)) / filas;
      malla.cara(punto(oeste, sur, tope), punto(este, sur, tope), punto(este, norte, tope), punto(oeste, norte, tope), col);
      if (base < tope) {
        if (!i) malla.cara(punto(oeste, norte, base), punto(oeste, sur, base), punto(oeste, sur, tope), punto(oeste, norte, tope), col);
        if (i === columnas - 1)
          malla.cara(punto(este, sur, base), punto(este, norte, base), punto(este, norte, tope), punto(este, sur, tope), col);
        if (!j) malla.cara(punto(este, norte, base), punto(oeste, norte, base), punto(oeste, norte, tope), punto(este, norte, tope), col);
        if (j === filas - 1)
          malla.cara(punto(oeste, sur, base), punto(este, sur, base), punto(este, sur, tope), punto(oeste, sur, tope), col);
      }
    }
}

const ponLosa = (obra, clave, ...resto) => losaEn(obra, pieza(obra, clave), ...resto);

// ───── las calles ─────
// los tramos entre `a` y `b` que quedan al sacar cada cruce, que ocupa `margen(c)` para cada lado
function partes(desde, hasta, cortes, margen) {
  const tramos = [];
  let inicio = desde;
  for (const cruce of cortes.slice().sort((x, y) => x - y)) {
    const hueco = margen(cruce);
    if (cruce + hueco <= inicio || cruce - hueco >= hasta) continue;
    if (cruce - hueco > inicio) tramos.push([inicio, cruce - hueco]);
    inicio = cruce + hueco;
  }
  if (inicio < hasta) tramos.push([inicio, hasta]);
  return tramos;
}

const ponAcera = (obra, x, y, ancho, fondo) => {
  ponLosa(obra, 'vereda', x, y, ancho, fondo, 0, ALTO_VEREDA, GRIS_VEREDA);
};
const ponCordon = (obra, x, y, ancho, fondo) => ponLosa(obra, 'hormigon', x, y, ancho, fondo, 0, ALTO_VEREDA + 0.012, GRIS_CORDON);
// cordón y, al lado, la cuneta
function ponBorde(obra, x, y, ancho, fondo, cuneta) {
  ponCordon(obra, x, y, ancho, fondo);
  const franja = cuneta;
  ponLosa(obra, 'hormigon', franja[0], franja[1], franja[2], franja[3], 0, ALTO_ASFALTO + 0.008, GRIS_CUNETA);
}

// distancias desde el eje de la calle que pasa por `r`: hasta el asfalto, el cordón, la cuneta y la esquina
const hastaAsfalto = (datos, calle) => datos.desde(calle, datos.corte(calle).as),
  hastaCordon = (datos, calle) => datos.desde(calle, datos.corte(calle).as + ANCHO_CORDON),
  hastaCuneta = (datos, calle) => datos.desde(calle, datos.corte(calle).as - ANCHO_CUNETA),
  hastaEsquina = (datos, calle) => datos.desde(calle, datos.corte(calle).as + RADIO_ESQUINA),
  faja = (eje, lado, cerca, lejos) => (lado < 0 ? eje - lejos : eje + cerca), // una franja a lo largo de la calle, entre dos distancias al eje
  anchoLinea = (datos, calle) => datos.desde(calle, 0.07),
  ultimaCalle = datos => datos.RX[datos.RX.length - 1];

// boca de tormenta: la reja en la cuneta y la entrada abierta en el cordón. v: 1 si la calle va a lo largo de y
function ponReja(obra, x, y, lado, vertical) {
  const { datos } = obra;
  const separado = vertical ? datos.desde(x, datos.corte(x).as - 0.24) : datos.desde(y, datos.corte(y).as - 0.24),
    centro = vertical ? puntoEnMetros(datos, x + lado * separado, y) : puntoEnMetros(datos, x, y + lado * separado),
    adelante = vertical ? puntoEnMetros(datos, x + lado * separado, y + 0.1) : puntoEnMetros(datos, x + 0.1, y + lado * separado),
    angulo = -Math.atan2(adelante[2] - centro[2], adelante[0] - centro[0]),
    aLoLargo = [Math.cos(angulo), -Math.sin(angulo)],
    haciaAfuera = vertical ? [lado, 0] : [0, lado],
    negro = lin('#15171a'),
    fierro = lin('#4b4f52'),
    rejas = pieza(obra, 'fierro');
  pieza(obra, 'goma').caja(centro[0], ALTO_ASFALTO, centro[2], 0.96, 0.014, 0.4, negro, angulo);
  for (const borde of [-0.19, 0.19])
    rejas.caja(centro[0] + haciaAfuera[0] * borde, ALTO_ASFALTO, centro[2] + haciaAfuera[1] * borde, 0.98, 0.034, 0.035, fierro, angulo);
  for (let i = 0; i < 9; i++) {
    const puesto = (i / 8 - 0.5) * 0.94;
    rejas.caja(centro[0] + aLoLargo[0] * puesto, ALTO_ASFALTO, centro[2] + aLoLargo[1] * puesto, 0.036, 0.032, 0.4, fierro, angulo);
  }
  pieza(obra, 'goma').caja(
    centro[0] + haciaAfuera[0] * 0.245,
    ALTO_ASFALTO + 0.02,
    centro[2] + haciaAfuera[1] * 0.245,
    0.84,
    0.085,
    0.02,
    negro,
    angulo
  );
}

// los puntos de una esquina: en arco (el asfalto y el cordón) o entre el arco y la recta (la vereda), y cuánto sube el cordón
function medidasDeEsquina(obra, x, y, ladoX, ladoY) {
  const { datos } = obra;
  const bordeX = datos.corte(x).as + RADIO_ESQUINA,
    bordeY = datos.corte(y).as + RADIO_ESQUINA,
    veredaX = bordeX - datos.corte(x).ac,
    veredaY = bordeY - datos.corte(y).ac,
    punto = (haciaX, haciaY, altura) =>
      puntoEnMetros(datos, x + ladoX * datos.desde(x, bordeX - haciaX), y + ladoY * datos.desde(y, bordeY - haciaY), altura),
    arco = (radio, angulo, altura) => punto(radio * Math.cos(angulo), radio * Math.sin(angulo), altura),
    ele = (radio, angulo, altura, radioY = radio) => {
      const coseno = Math.cos(angulo) / radio,
        seno = Math.sin(angulo) / radioY,
        largo = 1 / Math.max(coseno, seno);
      return punto(largo * Math.cos(angulo), largo * Math.sin(angulo), altura);
    },
    alt = parte => {
      const rebaje = suave(0.08, 0.3, parte) * suave(0.08, 0.3, 1 - parte);
      return (ALTO_VEREDA + 0.012) * (1 - rebaje) + 0.05 * rebaje;
    },
    ponCara = (clave, uno, dos, tres, cuatro, col) =>
      ladoX * ladoY > 0 ? pieza(obra, clave).cara(cuatro, tres, dos, uno, col) : pieza(obra, clave).cara(uno, dos, tres, cuatro, col);
  return { ex: veredaX, ey: veredaY, arco, ele, alt, cu: ponCara };
}

// esquina redondeada, con el cordón rebajado donde se cruza
function ponEsquina(obra, x, y, ladoX, ladoY, tramos) {
  const { ex: veredaX, ey: veredaY, arco, ele, alt, cu: ponCara } = medidasDeEsquina(obra, x, y, ladoX, ladoY);
  const cordonAlAsfalto = ALTO_ASFALTO,
    enCuneta = ALTO_ASFALTO + 0.008;
  for (let i = 0; i < tramos; i++) {
    const parte = i / tramos,
      sigue = (i + 1) / tramos,
      angulo = (parte * Math.PI) / 2,
      proximo = (sigue * Math.PI) / 2,
      altura = alt(parte),
      j = alt(sigue),
      interior = RADIO_ESQUINA - ANCHO_CORDON,
      radio = RADIO_ESQUINA;
    ponCara(
      'asfalto',
      ele(radio, angulo, cordonAlAsfalto),
      ele(radio, proximo, cordonAlAsfalto),
      arco(radio, proximo, cordonAlAsfalto),
      arco(radio, angulo, cordonAlAsfalto),
      [1, 1, 1]
    );
    ponCara(
      'hormigon',
      arco(radio + ANCHO_CUNETA * Math.sin(2 * angulo) + 0.0001, angulo, enCuneta),
      arco(radio + ANCHO_CUNETA * Math.sin(2 * proximo) + 0.0001, proximo, enCuneta),
      arco(radio, proximo, enCuneta),
      arco(radio, angulo, enCuneta),
      GRIS_CUNETA
    );
    ponCara('hormigon', arco(radio, angulo, 0), arco(radio, proximo, 0), arco(radio, proximo, j), arco(radio, angulo, altura), GRIS_CORDON);
    ponCara(
      'hormigon',
      arco(radio, angulo, altura),
      arco(radio, proximo, j),
      arco(interior, proximo, j),
      arco(interior, angulo, altura),
      GRIS_CORDON
    );
    ponCara(
      'vereda',
      arco(interior, angulo, altura - 0.008),
      arco(interior, proximo, j - 0.008),
      ele(veredaX, proximo, ALTO_VEREDA, veredaY),
      ele(veredaX, angulo, ALTO_VEREDA, veredaY),
      GRIS_VEREDA
    );
  }
}

// senda peatonal que cruza la calle `r` al lado del cruce con `q`
function ponSenda(obra, calle, cruce, vertical, lado) {
  const { datos } = obra;
  const desde = datos.desde(cruce, datos.corte(cruce).pe - 1.3),
    hasta = datos.desde(cruce, datos.corte(cruce).pe + 1.3),
    media = datos.corte(calle).as - 0.5;
  for (let avance = -media; avance + 0.5 <= media + 0.01; avance += 1.03) {
    const medida = metros => Math.sign(metros) * datos.desde(calle, Math.abs(metros)),
      centro = calle + medida(avance),
      ancho = medida(avance + 0.5) - medida(avance);
    vertical
      ? ponLosa(obra, 'pintura', centro, faja(cruce, lado, desde, hasta), ancho, hasta - desde, ALTO_PINTURA, ALTO_PINTURA, BLANCO)
      : ponLosa(obra, 'pintura', faja(cruce, lado, desde, hasta), centro, hasta - desde, ancho, ALTO_PINTURA, ALTO_PINTURA, BLANCO);
  }
}

// cuáles calles abiertas se cruzan, y hacia qué lados siguen. red: { rx, ry }, desde dónde hasta dónde va cada una
function seCruzan(red, x, y) {
  const tramoX = red.rx[x],
    tramoY = red.ry[y];
  return y > tramoX[0] - 0.01 && y < tramoX[1] + 0.01 && x > tramoY[0] - 0.01 && x < tramoY[1] + 0.01;
}
// llega y sube: si la calle que cruza sigue para ese lado
const llega = (red, x, y, ladoX) => (ladoX < 0 ? red.ry[y][0] < x - 0.3 : red.ry[y][1] > x + 0.3),
  sube = (red, x, y, ladoY) => (ladoY < 0 ? red.rx[x][0] < y - 0.3 : red.rx[x][1] > y + 0.3);

// una calle que va de norte a sur
function ponCalleLarga(obra, red, x) {
  const { datos } = obra;
  const { YL: callesY, rx: tramosX } = red;
  const [norte, sur] = tramosX[x],
    asfalto = hastaAsfalto(datos, x),
    cordon = hastaCordon(datos, x),
    cuneta = hastaCuneta(datos, x),
    cruces = callesY.filter(y => seCruzan(red, x, y)),
    desde = norte - hastaAsfalto(datos, norte),
    hasta = datos.YS.includes(sur) ? sur + hastaAsfalto(datos, sur) : sur;
  ponLosa(obra, 'asfalto', x - asfalto, desde, asfalto * 2, hasta - desde, 0, ALTO_ASFALTO);
  for (const lado of [-1, 1])
    for (const [inicio, fin] of partes(
      norte - 0.5,
      datos.YS.includes(sur) ? sur + 0.5 : sur,
      cruces.filter(y => llega(red, x, y, lado)),
      r => hastaEsquina(datos, r)
    )) {
      ponAcera(obra, faja(x, lado, cordon, 0.5), inicio, 0.5 - cordon, fin - inicio);
      const desdeBorde = Math.max(inicio, norte - hastaCordon(datos, norte)),
        hastaBorde = datos.YS.includes(sur) ? Math.min(fin, sur + hastaCordon(datos, sur)) : fin;
      ponBorde(obra, faja(x, lado, asfalto, cordon), desdeBorde, cordon - asfalto, hastaBorde - desdeBorde, [
        faja(x, lado, cuneta, asfalto),
        desdeBorde,
        asfalto - cuneta,
        hastaBorde - desdeBorde
      ]);
    }
  const linea = anchoLinea(datos, x);
  for (let y = desde + 0.2; y < hasta - 0.4; y += 0.7)
    if (!cruces.some(q => Math.abs(q - y - 0.18) < 0.9))
      ponLosa(obra, 'pintura', x - linea, y, linea * 2, 0.36, ALTO_PINTURA, ALTO_PINTURA, AMARILLO);
}

// una calle que va de oeste a este
function ponCalleAncha(obra, red, y) {
  const { datos } = obra;
  const { XL: callesX, ry: tramosY } = red;
  const [oeste, este] = tramosY[y],
    asfalto = hastaAsfalto(datos, y),
    cordon = hastaCordon(datos, y),
    cuneta = hastaCuneta(datos, y),
    cruces = callesX.filter(x => seCruzan(red, x, y)),
    fin = datos.XS.includes(este) ? este + hastaCordon(datos, este) : este;
  for (const [inicio, hasta] of partes(oeste, este, cruces, r => hastaAsfalto(datos, r)))
    ponLosa(obra, 'asfalto', inicio, y - asfalto, hasta - inicio, asfalto * 2, 0, ALTO_ASFALTO);
  for (const lado of [-1, 1])
    for (const [inicio, hasta] of partes(
      oeste - hastaCordon(datos, oeste),
      fin,
      cruces.filter(x => sube(red, x, y, lado)),
      r => hastaEsquina(datos, r)
    )) {
      ponAcera(obra, inicio, faja(y, lado, cordon, 0.5), hasta - inicio, 0.5 - cordon);
      ponBorde(obra, inicio, faja(y, lado, asfalto, cordon), hasta - inicio, cordon - asfalto, [
        inicio,
        faja(y, lado, cuneta, asfalto),
        hasta - inicio,
        asfalto - cuneta
      ]);
    }
  if (y !== 9)
    for (let x = oeste + 0.3; x < Math.min(44, este) - 0.4; x += 0.7)
      if (!cruces.some(q => Math.abs(q - x - 0.18) < 0.9))
        ponLosa(obra, 'pintura', x, y - anchoLinea(datos, y), 0.36, anchoLinea(datos, y) * 2, ALTO_PINTURA, ALTO_PINTURA, AMARILLO);
}

// esquinas, bocas de tormenta y sendas de un cruce
function ponCruce(obra, red, x, y) {
  const { datos } = obra;
  const enElCentro = datos.RX.includes(x) && datos.RY.includes(y); // las bocas de tormenta, solo en el centro
  for (const ladoX of [-1, 1])
    for (const ladoY of [-1, 1])
      if (llega(red, x, y, ladoX) && sube(red, x, y, ladoY)) {
        ponEsquina(obra, x, y, ladoX, ladoY, enElCentro ? 14 : 8);
        if (enElCentro) {
          ponReja(obra, x, y + ladoY * datos.desde(y, datos.corte(y).as + RADIO_ESQUINA + 1), ladoX, 1);
          if (ladoX * ladoY > 0) ponReja(obra, x + ladoX * datos.desde(x, datos.corte(x).as + RADIO_ESQUINA + 1), y, ladoY, 0);
        }
      }
  for (const lado of [-1, 1]) {
    if (sube(red, x, y, lado)) ponSenda(obra, x, y, 1, lado);
    if (llega(red, x, y, lado)) ponSenda(obra, y, x, 0, lado);
  }
}

// la ruta sigue para los dos lados
function ponRuta(obra, red) {
  const { datos } = obra;
  const mitad = datos.desde(9, 4.4),
    oeste = red.ry[9][0],
    empalme = oeste - 2.6;
  ponLosa(obra, 'asfalto', -64, 9 - mitad, empalme + 64, mitad * 2, 0, ALTO_ASFALTO);
  ponLosa(
    obra,
    'asfalto',
    empalme,
    9 - hastaAsfalto(datos, 9),
    2.6 - hastaAsfalto(datos, oeste),
    hastaAsfalto(datos, 9) * 2,
    0,
    ALTO_ASFALTO
  );
  ponLosa(obra, 'asfalto', datos.WEST + 52, 9 - mitad, 60, mitad * 2, 0, ALTO_ASFALTO);
  const linea = anchoLinea(datos, 9);
  for (let x = -62; x < empalme - 0.5; x += 0.9)
    ponLosa(obra, 'pintura', x, 9 - linea, 0.45, linea * 2, ALTO_PINTURA, ALTO_PINTURA, BLANCO);
  for (let x = 35.6; x < 104; x += 0.9) ponLosa(obra, 'pintura', x, 9 - linea, 0.45, linea * 2, ALTO_PINTURA, ALTO_PINTURA, BLANCO);
}

// dónde se estaciona, contra el cordón
function ponEstacionamientos(obra) {
  const { datos } = obra;
  for (const sitio of datos.sitios3()) {
    const calle = sitio.q,
      desde = datos.desde(calle, datos.corte(calle).es - 1.1),
      hasta = datos.desde(calle, datos.corte(calle).as - 0.32),
      borde = faja(calle, sitio.s, desde, hasta);
    for (const marca of sitio.u)
      sitio.v
        ? ponLosa(obra, 'pintura', borde, marca - 0.008, hasta - desde, 0.016, ALTO_PINTURA, ALTO_PINTURA, BLANCO)
        : ponLosa(obra, 'pintura', marca - 0.008, borde, 0.016, hasta - desde, ALTO_PINTURA, ALTO_PINTURA, BLANCO);
  }
}

// el cantero del medio de la avenida, cortado en cada esquina
function ponCanteroDelMedio(obra, red) {
  const { datos } = obra;
  const cruces = red.XL.filter(x => seCruzan(red, x, 9)),
    ancho = datos.desde(9, 0.5),
    angosto = datos.desde(9, 0.34);
  for (const [x, largo] of [...cruces.slice(0, -1).map((x, i) => [x + 0.8, cruces[i + 1] - x - 1.6]), [ultimaCalle(datos) + 0.8, 11]]) {
    ponLosa(obra, 'hormigon', x, 9 - ancho, largo, ancho * 2, 0, 0.2, GRIS_CORDON);
    ponLosa(obra, 'cantero', x + 0.03, 9 - angosto, largo - 0.06, angosto * 2, 0.2, 0.23);
  }
}

// baja suave desde la vereda hasta el piso del comercio
function ponVeredaHastaLaPuerta(obra, frente) {
  const [oeste, norte, este, sur] = frente,
    tramos = Math.max(1, Math.ceil((este - oeste) / 0.8)),
    punto = (x, y) =>
      puntoEnMetros(obra.datos, x, y, ALTO_VEREDA + (ALTO_EN_LA_PUERTA - ALTO_VEREDA) * avanceHaciaLaPuerta([frente], x, y)),
    malla = pieza(obra, 'vereda');
  for (let i = 0; i < tramos; i++) {
    const desde = oeste + ((este - oeste) * i) / tramos,
      hasta = i === tramos - 1 ? este : oeste + ((este - oeste) * (i + 1)) / tramos;
    malla.cara(punto(desde, sur), punto(hasta, sur), punto(hasta, norte), punto(desde, norte), GRIS_VEREDA);
  }
  // los costados, para que no se vea el hueco de abajo
  const bajo = (x, y) => puntoEnMetros(obra.datos, x, y, 0),
    esquinas = [
      [oeste, sur],
      [este, sur],
      [este, norte],
      [oeste, norte]
    ];
  esquinas.forEach((esquina, i) => {
    const otra = esquinas[(i + 1) % 4];
    malla.cara(bajo(...esquina), bajo(...otra), punto(...otra), punto(...esquina), GRIS_VEREDA);
  });
}

// el cuadrado de tierra al pie de un árbol de la vereda, con su borde de cemento
function ponCazuela(obra, [x, y], red) {
  const { datos } = obra,
    enCalle = red.YL.some(calle => Math.abs(calle - y) < 0.5) || red.XL.some(calle => Math.abs(calle - x) < 0.5);
  if (!enCalle) return;
  const [metrosX, , metrosZ] = puntoEnMetros(datos, x, y),
    tierra = lin('#7f7566');
  pieza(obra, 'hormigon').caja(metrosX, ALTO_VEREDA - 0.02, metrosZ, LADO_CAZUELA + 0.16, 0.035, LADO_CAZUELA + 0.16, GRIS_CORDON);
  pieza(obra, 'tierra').caja(metrosX, ALTO_VEREDA, metrosZ, LADO_CAZUELA, 0.022, LADO_CAZUELA, tierra);
}

// todas las calles abiertas, las del centro y las de las manzanas donde ya vive alguien: asfalto, veredas, cordón y cuneta,
// esquinas, pintura y canteros. Se hacen de nuevo cuando se abre una
function ponCalles(obra, red) {
  const { XL: callesX, YL: callesY } = red;
  for (const x of callesX) ponCalleLarga(obra, red, x);
  for (const y of callesY) ponCalleAncha(obra, red, y);
  for (const x of callesX) for (const y of callesY) if (seCruzan(red, x, y)) ponCruce(obra, red, x, y);
  ponRuta(obra, red);
  ponEstacionamientos(obra);
  ponCanteroDelMedio(obra, red);
  for (const frente of frentesDeComercios(obra.datos)) ponVeredaHastaLaPuerta(obra, frente);
  for (const arbol of obra.datos.TREES) if (arbol[4]) ponCazuela(obra, arbol, red);
}

// ───── lo fijo ─────
// country: su calle, con la entrada sobre la última calle del pueblo
function ponCalleDelCountry(obra) {
  const { datos } = obra;
  const { CAL: calleCountry } = datos;
  const medidas = datos.CORTE.privada,
    asfalto = datos.desde(calleCountry, medidas.as),
    cordon = datos.desde(calleCountry, medidas.as + ANCHO_CORDON),
    vereda = datos.desde(calleCountry, medidas.ac),
    desde = ultimaCalle(datos) + 1.2,
    hasta = 20.8 + datos.QX;
  ponLosa(obra, 'asfalto', desde, calleCountry - asfalto, hasta - desde, asfalto * 2, 0, ALTO_ASFALTO);
  for (const lado of [-1, 1]) {
    ponAcera(obra, desde, faja(calleCountry, lado, cordon, vereda), hasta - desde, vereda - cordon);
    ponCordon(obra, desde, faja(calleCountry, lado, asfalto, cordon), hasta - desde, cordon - asfalto);
  }
}

function ponLago(obra) {
  const { datos } = obra;
  const lago = pieza(obra, 'agua0'),
    orilla = [],
    centroX = 8.4 + datos.QX,
    centroY = -3.1 + datos.QY;
  for (let i = 0; i <= 40; i++) {
    const angulo = (i / 40) * 6.2832,
      borde = 1 + 0.12 * Math.sin(angulo * 3 + 1) + 0.06 * Math.sin(angulo * 5);
    orilla.push(puntoEnMetros(datos, centroX + Math.cos(angulo) * 0.9 * borde, centroY + Math.sin(angulo) * 0.56 * borde, 0.05));
  }
  const centro = puntoEnMetros(datos, centroX, centroY, 0.05);
  for (let i = 0; i < 40; i++) lago.cara(centro, orilla[i + 1], orilla[i], centro);
}

// un sendero de la plaza, en tramos para que siga la curva
function ponBanda(obra, desde, hasta, ancho) {
  const largo = Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1]),
    tramos = Math.ceil(largo * 1.5),
    costadoX = (-(hasta[1] - desde[1]) / largo) * ancho,
    costadoY = ((hasta[0] - desde[0]) / largo) * ancho;
  for (let i = 0; i < tramos; i++) {
    const inicio = i / tramos,
      fin = (i + 1) / tramos,
      punto = (parte, lado) =>
        puntoEnMetros(
          obra.datos,
          desde[0] + (hasta[0] - desde[0]) * parte + costadoX * lado,
          desde[1] + (hasta[1] - desde[1]) * parte + costadoY * lado,
          ALTO_VEREDA + 0.05
        );
    pieza(obra, 'vereda').cara(punto(inicio, 1), punto(fin, 1), punto(fin, -1), punto(inicio, -1), GRIS_VEREDA);
  }
}

function ponRedondel(obra, centroX, centroY) {
  const centro = puntoEnMetros(obra.datos, centroX, centroY, ALTO_VEREDA + 0.058),
    radio = 7.2;
  for (let i = 0; i < 48; i++) {
    const uno = (i / 48) * 6.2832,
      otro = ((i + 1) / 48) * 6.2832;
    pieza(obra, 'vereda').cara(
      centro,
      [centro[0] + Math.sin(uno) * radio, centro[1], centro[2] + Math.cos(uno) * radio],
      [centro[0] + Math.sin(otro) * radio, centro[1], centro[2] + Math.cos(otro) * radio],
      centro,
      GRIS_VEREDA
    );
  }
}

// el borde de piedra de la pileta: un anillo de radio r0 a r1 y de alto y0 a y1
function ponAnillo(piedra, centro, radioAdentro, radioAfuera, base, tope, tramos = 40) {
  for (let i = 0; i < tramos; i++) {
    const uno = (i / tramos) * 6.2832,
      otro = ((i + 1) / tramos) * 6.2832,
      punto = (angulo, radio, y) => [centro[0] + Math.sin(angulo) * radio, y, centro[2] + Math.cos(angulo) * radio],
      color = lin('#cfc8b8');
    piedra.cara(
      punto(uno, radioAfuera, base),
      punto(otro, radioAfuera, base),
      punto(otro, radioAfuera, tope),
      punto(uno, radioAfuera, tope),
      color
    );
    piedra.cara(
      punto(otro, radioAdentro, base),
      punto(uno, radioAdentro, base),
      punto(uno, radioAdentro, tope),
      punto(otro, radioAdentro, tope),
      color
    );
    piedra.cara(
      punto(uno, radioAfuera, tope),
      punto(otro, radioAfuera, tope),
      punto(otro, radioAdentro, tope),
      punto(uno, radioAdentro, tope),
      color
    );
  }
}

// el agua quieta de cada plato
function ponEspejo(obra, centro, radio, y) {
  const espejo = pieza(obra, 'agua0'),
    tramos = 32;
  for (let i = 0; i < tramos; i++) {
    const uno = (i / tramos) * 6.2832,
      otro = ((i + 1) / tramos) * 6.2832;
    espejo.cara(
      [centro[0], y, centro[2]],
      [centro[0] + Math.sin(uno) * radio, y, centro[2] + Math.cos(uno) * radio],
      [centro[0] + Math.sin(otro) * radio, y, centro[2] + Math.cos(otro) * radio],
      [centro[0], y, centro[2]]
    );
  }
}

function ponFuente(obra, centroX, centroY) {
  const centro = puntoEnMetros(obra.datos, centroX, centroY),
    piedra = pieza(obra, 'piedra');
  ponAnillo(piedra, centro, 2.45, 2.85, ALTO_VEREDA, 0.62);
  ponAnillo(piedra, centro, 2.4, 2.95, 0.62, 0.7);
  piedra.tubo([centro[0], ALTO_VEREDA, centro[2]], [centro[0], 1.5, centro[2]], 0.34, 0.22, 14, lin('#cfc8b8'));
  piedra.tubo([centro[0], 1.42, centro[2]], [centro[0], 1.62, centro[2]], 0.3, 1.05, 24, lin('#cfc8b8'));
  piedra.tubo([centro[0], 1.6, centro[2]], [centro[0], 2.3, centro[2]], 0.14, 0.1, 10, lin('#cfc8b8'));
  piedra.tubo([centro[0], 2.25, centro[2]], [centro[0], 2.36, centro[2]], 0.12, 0.5, 18, lin('#cfc8b8'));
  ponEspejo(obra, centro, 2.45, 0.52);
  ponEspejo(obra, centro, 0.98, 1.6);
  obra.grupo.userData.fuente = [centro[0], 2.36, centro[2]];
}

function ponBancosDePlaza(obra, centroX, centroY) {
  for (const [x, y, angulo] of [
    [-1.3, -0.75, 0.7],
    [1.3, 0.75, 0.7],
    [-1.3, 0.75, -0.7],
    [1.3, -0.75, -0.7],
    [-0.5, -1.3, 0],
    [0.5, -1.3, 0],
    [-0.5, 1.3, 0],
    [0.5, 1.3, 0],
    [-2.6, -0.34, 0],
    [2.6, -0.34, 0],
    [-2.6, 0.34, 0],
    [2.6, 0.34, 0],
    [-3.9, -0.34, 0],
    [3.9, 0.34, 0],
    [-0.36, -2.6, 1.5708],
    [0.36, 2.6, 1.5708],
    [-0.36, 2.6, 1.5708],
    [0.36, -2.6, 1.5708]
  ].map(z => [centroX + z[0], centroY + z[1], z[2]]))
    ponBanco(obra, ...puntoEnMetros(obra.datos, x, y, ALTO_VEREDA).filter((_, i) => i !== 1), angulo, ALTO_VEREDA);
}

// plaza: borde, canteros con pasto, senderos en cruz y la fuente
function ponPlaza(obra) {
  const [desdeX, desdeY, hastaX, hastaY] = obra.datos.PZR,
    borde = 0.24;
  ponLosa(obra, 'vereda', desdeX, desdeY, hastaX - desdeX, hastaY - desdeY, 0, ALTO_VEREDA, GRIS_VEREDA);
  const centroX = (desdeX + hastaX) / 2,
    centroY = (desdeY + hastaY) / 2;
  ponLosa(
    obra,
    'cantero',
    desdeX + borde,
    desdeY + borde,
    hastaX - desdeX - 2 * borde,
    hastaY - desdeY - 2 * borde,
    ALTO_VEREDA,
    ALTO_VEREDA + 0.03
  );
  ponBanda(obra, [desdeX + borde, desdeY + borde], [hastaX - borde, hastaY - borde], 0.2);
  ponBanda(obra, [hastaX - borde, desdeY + borde], [desdeX + borde, hastaY - borde], 0.2);
  ponBanda(obra, [centroX, desdeY + borde], [centroX, hastaY - borde], 0.18);
  ponBanda(obra, [desdeX + borde, centroY], [hastaX - borde, centroY], 0.18);
  ponRedondel(obra, centroX, centroY);
  ponFuente(obra, centroX, centroY);
  ponBancosDePlaza(obra, centroX, centroY);
}

// al empezar de cero, los terrenos frente a la plaza ya están marcados: estacas con hilo
function ponEstacas(obra) {
  const madera = pieza(obra, 'madera'),
    hilo = pieza(obra, 'alambre'),
    color = lin('#c9a878'),
    blanco = lin('#e8e2d2'),
    punto = (x, y) => puntoEnMetros(obra.datos, x, y),
    lote = (x, y, ancho, fondo) => {
      const puntas = [punto(x, y), punto(x + ancho, y), punto(x + ancho, y + fondo), punto(x, y + fondo)];
      puntas.forEach((punta, i) => {
        const sigue = puntas[(i + 1) % 4];
        madera.caja(punta[0], 0, punta[2], 0.06, 0.62, 0.06, color);
        hilo.tubo([punta[0], 0.5, punta[2]], [sigue[0], 0.5, sigue[2]], 0.008, 0.008, 3, blanco, 0);
      });
    };
  for (let i = 0; i < 3; i++) {
    lote(9 + i * 1.45, -2.95, 1.25, 1.3);
    lote(9 + i * 1.45, 9.65, 1.25, 1.3);
    lote(17.75, 2.2 + i * 1.3, 1.5, 1.1);
  }
}

function ponBanco(obra, x, z, angulo, y = 0) {
  const madera = pieza(obra, 'madera'),
    fierro = pieza(obra, 'fierro'),
    coseno = Math.cos(angulo),
    seno = Math.sin(angulo),
    punto = (largo, hondo) => [x + largo * coseno + hondo * seno, z - largo * seno + hondo * coseno],
    color = lin('#8d5f3c'),
    negro = lin('#2d3133');
  for (let i = 0; i < 4; i++) {
    const [puntoX, puntoZ] = punto(0, -0.17 + i * 0.115);
    madera.caja(puntoX, y + 0.43, puntoZ, 1.7, 0.035, 0.09, color, angulo);
  }
  for (let i = 0; i < 3; i++) {
    const [puntoX, puntoZ] = punto(0, -0.25 - i * 0.03);
    madera.caja(puntoX, y + 0.55 + i * 0.13, puntoZ, 1.7, 0.09, 0.03, color, angulo);
  }
  for (const lado of [-0.68, 0.68]) {
    let [puntoX, puntoZ] = punto(lado, 0);
    fierro.caja(puntoX, y, puntoZ, 0.06, 0.43, 0.4, negro, angulo);
    [puntoX, puntoZ] = punto(lado, -0.25);
    fierro.caja(puntoX, y, puntoZ, 0.06, 0.9, 0.05, negro, angulo);
  }
}

// costanera: paseo con baranda y bancos mirando el agua
function ponCostanera(obra) {
  const { datos } = obra;
  let previo = null;
  const paseo = pieza(obra, 'vereda'),
    baranda = pieza(obra, 'fierro'),
    claro = lin('#e0d8c6'),
    oscuro = lin('#3b4144');
  for (let x = -7; x < 11.2; x += 0.4) {
    const y = datos.orilla(x) - 1.02 - Math.max(0, x - 9.6) * 0.5,
      fila = [puntoEnMetros(datos, x, y - 0.22, 0.07), puntoEnMetros(datos, x, y + 0.22, 0.07), puntoEnMetros(datos, x, y + 0.3, 0)];
    if (previo) {
      paseo.cara(previo[1], fila[1], fila[0], previo[0], claro);
      baranda.tubo([previo[2][0], 0.95, previo[2][2]], [fila[2][0], 0.95, fila[2][2]], 0.03, 0.03, 6, oscuro, 0);
      baranda.tubo([previo[2][0], 0.5, previo[2][2]], [fila[2][0], 0.5, fila[2][2]], 0.018, 0.018, 5, oscuro, 0);
    }
    baranda.tubo([fila[2][0], 0, fila[2][2]], [fila[2][0], 1, fila[2][2]], 0.035, 0.03, 6, oscuro);
    previo = fila;
  }
  for (let x = -5.6; x < 9.5; x += 3.1) {
    const [metrosX, , metrosZ] = puntoEnMetros(datos, x, datos.orilla(x) - 1.26);
    ponBanco(obra, metrosX, metrosZ, 0, 0.02);
  }
}

// muelle del puerto
function ponMuelle(obra) {
  const { datos } = obra;
  ponLosa(obra, 'hormigon', 16.45, 22.25, 7.1, 0.72, FONDO, 0.12, lin('#b5b2a8'));
  for (let i = 0; i < 9; i++) {
    const [x, , z] = puntoEnMetros(datos, 16.9 + i * 0.78, 22.86);
    pieza(obra, 'fierro').tubo([x, 0.12, z], [x, 0.5, z], 0.15, 0.19, 10, lin('#2f3437'));
  }
  for (let i = 0; i < 14; i++) {
    const [x, , z] = puntoEnMetros(datos, 16.6 + i * 0.52, 22.985);
    pieza(obra, 'goma').caja(x, -1.3, z, 0.4, 1.25, 0.16, lin('#24272a'));
  }
}

// represa: el muro de lado a lado, con sus compuertas
function ponRepresa(obra) {
  const { datos: datos, grupo } = obra;
  const muro = -12.1,
    ancho = 0.8,
    desde = datos.orilla(muro) - 1.1,
    hasta = datos.lejos(muro) + 0.8,
    vanos = 9,
    vano = (hasta - desde) / vanos,
    color = lin('#c9c6bc'),
    hormigon = pieza(obra, 'hormigon');
  ponLosa(obra, 'hormigon', muro, desde, ancho, hasta - desde, FONDO, 1.6, color);
  ponLosa(obra, 'hormigon', muro + 0.02, desde, 0.05, hasta - desde, 1.6, 2.6, color);
  ponLosa(obra, 'hormigon', muro + ancho - 0.07, desde, 0.05, hasta - desde, 1.6, 2.6, color);
  for (let i = 0; i <= vanos; i++) ponLosa(obra, 'hormigon', muro + ancho, desde + i * vano - 0.1, 0.42, 0.2, FONDO, 1.9, lin('#bdbab0'));
  for (let i = 2; i < 7; i++) {
    const [x, , z] = puntoEnMetros(datos, muro + 0.4, desde + (i + 0.5) * vano);
    hormigon.caja(x, 1.6, z, 2.2, 3, 3, lin('#7d97a3'));
    hormigon.caja(x, 4.6, z, 2.7, 0.18, 3.5, lin('#5c6a70'));
    const [metrosX, , metrosZ] = puntoEnMetros(datos, muro + ancho + 0.05, desde + (i + 0.5) * vano);
    pieza(obra, 'fierro').caja(metrosX, -1.4, metrosZ, 0.16, 1.9, vano * METROS * 0.62, lin('#50666f'));
  }
  grupo.userData.salida = [2, 3, 4, 5, 6].map(i => puntoEnMetros(datos, muro + ancho + 0.2, desde + (i + 0.5) * vano, AGUA + 0.06));
  grupo.userData.pasoSalida = vano * METROS * 0.6;
}

// aeropuerto: pista, plataforma y sus marcas
function ponAeropuerto(obra) {
  const A = (clave, x, y, ancho, fondo, z, color) =>
    ponLosa(obra, clave, x, y, ancho, fondo, z === undefined ? 0 : z, z === undefined ? ALTO_ASFALTO + 0.01 : z, color, 'aero');
  const claro = lin('#d6d5ce'),
    alto = 0.045;
  A('asfalto', 40.2, 15.6, 58, 2.6);
  A('asfalto', 41, 18.2, 1.2, 1.4);
  A('asfalto', 40.2, 19.6, 2, 1.2);
  A('plataf', 35.2, 15.6, 5, 6, undefined, claro);
  A('plataf', 30.15, 18.52, 5.05, 0.55, undefined, claro);
  for (let x = 43.6; x < 96; x += 2.4) A('pintura', x, 16.875, 1.3, 0.05, alto, BLANCO);
  for (const y of [15.68, 18.09]) A('pintura', 40.4, y, 57.6, 0.03, alto, BLANCO);
  for (const x of [40.5, 97]) for (let i = 0; i < 8; i++) A('pintura', x, 15.86 + i * 0.28, 0.9, 0.12, alto, BLANCO);
  for (const x of [48, 88]) for (const y of [16.1, 17.4]) A('pintura', x, y, 1.6, 0.3, alto, BLANCO);
  for (const y of [17.2, 20.2]) {
    A('pintura', 36.1, y - 0.012, 4.1, 0.024, alto, AMARILLO);
    A('pintura', 36.1, y - 0.4, 0.024, 0.8, alto, AMARILLO);
  }
  A('pintura', 40.2, 20.188, 1.4, 0.024, alto, AMARILLO);
  A('pintura', 41.588, 17, 0.024, 3.2, alto, AMARILLO);
  for (const y of [18.56, 18.96]) A('pintura', 30.4, y, 4.8, 0.02, alto, BLANCO);
}

function ponPlayasDeAutos(obra) {
  for (const [x, y, ancho, fondo, cantidad] of [
    [11.7, 7.6, 3, 0.8, 6],
    [17.6, 12.95, 3.1, 0.5, 6]
  ]) {
    ponLosa(obra, 'asfalto', x, y, ancho, fondo, 0, ALTO_ASFALTO);
    for (let i = 0; i < cantidad; i++)
      ponLosa(
        obra,
        'pintura',
        x + 0.06 + (i * ancho) / cantidad,
        y + 0.04,
        0.02,
        Math.min(0.5, fondo - 0.1),
        ALTO_PINTURA,
        ALTO_PINTURA,
        BLANCO
      );
  }
}

function ponMuro(obra, desde, hasta, grosor, alto, color, clave = 'hormigon') {
  const punta = puntoEnMetros(obra.datos, ...desde),
    otra = puntoEnMetros(obra.datos, ...hasta),
    largo = Math.hypot(otra[0] - punta[0], otra[2] - punta[2]);
  pieza(obra, clave).caja(
    (punta[0] + otra[0]) / 2,
    0,
    (punta[2] + otra[2]) / 2,
    largo + grosor,
    alto,
    grosor,
    color,
    -Math.atan2(otra[2] - punta[2], otra[0] - punta[0])
  );
}

function ponCementerio(obra) {
  const piedra = pieza(obra, 'piedra'),
    azarDe = azar(8),
    color = lin('#d5d2c9');
  for (let i = 0; i < 12; i++) {
    const [x, , z] = puntoEnMetros(obra.datos, -0.22 + (i % 4) * 0.24, 5.15 + ((i / 4) | 0) * 0.62),
      angulo = (azarDe() - 0.5) * 0.12;
    piedra.caja(x, 0, z, 0.5, 0.08, 1.5, color, angulo);
    piedra.caja(x, 0.08, z - 0.7, 0.09, 0.95, 0.09, color, angulo);
    piedra.caja(x, 0.6, z - 0.7, 0.45, 0.09, 0.09, color, angulo);
  }
  const puntas = [
    [-0.42, 6.95],
    [-0.42, 4.85],
    [0.6, 4.85],
    [0.6, 6.95]
  ];
  for (let i = 0; i < 3; i++) ponMuro(obra, puntas[i], puntas[i + 1], 0.22, 0.9, lin('#d9d5c8'));
}

// la entrada del country: garita y barrera
function ponGarita(obra) {
  const { datos } = obra;
  const { CAL: calleCountry, CO: country } = datos;
  const garitaX = country[0] + 0.5,
    [x, , z] = puntoEnMetros(datos, garitaX + 0.1, calleCountry - datos.desde(calleCountry, 6.4)),
    garita = pieza(obra, 'hormigon');
  garita.caja(x, 0, z, 2.6, 2.6, 3, lin('#e9e2d2'));
  garita.caja(x, 2.6, z, 3.4, 0.22, 3.8, lin('#4d5458'));
  pieza(obra, 'vidrio').caja(x, 1.05, z + 1.52, 1.7, 1, 0.04);
  pieza(obra, 'vidrio').caja(x - 1.32, 1.05, z, 0.04, 1, 2.1);
  const [posteX, , posteZ] = puntoEnMetros(datos, garitaX, calleCountry - datos.desde(calleCountry, 3.9)),
    [topeX, , topeZ] = puntoEnMetros(datos, garitaX, calleCountry + datos.desde(calleCountry, 3.3));
  pieza(obra, 'fierro').caja(posteX, 0, posteZ, 0.3, 1.1, 0.3, lin('#d9b23a'));
  for (let i = 0; i < 6; i++)
    pieza(obra, 'fierro').caja(
      posteX + ((topeX - posteX) * (i + 0.5)) / 6,
      0.95,
      posteZ + ((topeZ - posteZ) * (i + 0.5)) / 6,
      0.09,
      0.09,
      Math.abs(topeZ - posteZ) / 6,
      lin(i % 2 ? '#efece4' : '#b93a2c')
    );
}

// el cerco del country: dónde va cada mata, para que la plante verde.js
function ubicaSetos(obra) {
  const { datos: datos, seto } = obra;
  const { CAL: calleCountry } = datos;
  const [x, y, ancho, fondo] = datos.CO,
    cercos = [
      [
        [x, calleCountry - 0.42],
        [x, y],
        [x + ancho, y],
        [x + ancho, y + fondo],
        [x, y + fondo],
        [x, calleCountry + 0.42]
      ]
    ];
  for (const cerco of cercos)
    for (let i = 0; i + 1 < cerco.length; i++) {
      const desde = puntoEnMetros(datos, ...cerco[i]),
        hasta = puntoEnMetros(datos, ...cerco[i + 1]),
        matas = Math.ceil(Math.hypot(hasta[0] - desde[0], hasta[2] - desde[2]) / 1.5);
      for (let j = 0; j < matas; j++)
        seto.push([
          desde[0] + ((hasta[0] - desde[0]) * (j + 0.5)) / matas,
          desde[2] + ((hasta[2] - desde[2]) * (j + 0.5)) / matas,
          1.7,
          1.9,
          1.1
        ]);
    }
}

// alambrado de cada lote: los postes los planta verde.js
function ponAlambrados(obra) {
  const { datos: datos, poste } = obra;
  datos.LOTS.forEach(lote => {
    const puntas = [
        [lote.x - 0.04, lote.y - 0.04],
        [lote.x + lote.w + 0.04, lote.y - 0.04],
        [lote.x + lote.w + 0.04, lote.y + lote.d + 0.04],
        [lote.x - 0.04, lote.y + lote.d + 0.04]
      ],
      alambre = pieza(obra, 'alambre');
    for (let i = 0; i < 4; i++) {
      const desde = puntoEnMetros(datos, ...puntas[i]),
        hasta = puntoEnMetros(datos, ...puntas[(i + 1) % 4]),
        cantidad = Math.round(Math.hypot(hasta[0] - desde[0], hasta[2] - desde[2]) / 2.9);
      for (let j = 0; j < cantidad; j++)
        poste.push([desde[0] + ((hasta[0] - desde[0]) * j) / cantidad, desde[2] + ((hasta[2] - desde[2]) * j) / cantidad, 1.25]);
      for (const y of [0.35, 0.72, 1.08]) {
        const color = lin('#8b8d8c');
        alambre.tubo([desde[0], y, desde[2]], [hasta[0], y, hasta[2]], 0.012, 0.012, 3, color, 0);
      }
    }
  });
}

function ponCable(obra, desde, hasta, caida = 0.5) {
  const tramos = 8,
    alambre = pieza(obra, 'alambre'),
    color = lin('#26292b');
  let previo = desde;
  for (let i = 1; i <= tramos; i++) {
    const parte = i / tramos,
      punto = [
        desde[0] + (hasta[0] - desde[0]) * parte,
        desde[1] + (hasta[1] - desde[1]) * parte - 4 * caida * parte * (1 - parte),
        desde[2] + (hasta[2] - desde[2]) * parte
      ];
    alambre.tubo(previo, punto, 0.016, 0.016, 3, color, 0);
    previo = punto;
  }
}

// una torre de alta tensión: cuatro patas, diagonales y dos crucetas
function ponTorre(fierro, x, z) {
  const color = lin('#8c9396');
  for (const [ladoX, ladoZ] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ])
    fierro.tubo([x + ladoX * 1.1, 0, z + ladoZ * 1.1], [x + ladoX * 0.22, 13, z + ladoZ * 0.22], 0.07, 0.05, 5, color, 0);
  for (let i = 0; i < 6; i++) {
    const base = i * 2.1,
      tope = base + 2.1,
      anchoBase = 1.1 - base * 0.068,
      anchoTope = 1.1 - tope * 0.068;
    for (const [ladoX, ladoZ, ladoX2, ladoZ2] of [
      [-1, -1, 1, -1],
      [1, -1, 1, 1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1]
    ])
      fierro.tubo(
        [x + ladoX * anchoBase, base, z + ladoZ * anchoBase],
        [x + ladoX2 * anchoTope, tope, z + ladoZ2 * anchoTope],
        0.03,
        0.03,
        4,
        color,
        0
      );
  }
  for (const y of [10, 12]) fierro.caja(x, y, z, 5, 0.12, 0.16, color);
}

function ponLineaDeAltaTension(obra) {
  const lugares = [
      [-11.3, 20.9],
      [-8.4, 20.6]
    ],
    fierro = pieza(obra, 'fierro'),
    torres = lugares.map(p => puntoEnMetros(obra.datos, ...p));
  for (const [x, , z] of torres) ponTorre(fierro, x, z);
  for (let i = 0; i + 1 < torres.length; i++)
    for (const [brazo, y] of [
      [-2.4, 9.8],
      [2.4, 9.8],
      [-2.4, 11.8],
      [2.4, 11.8]
    ])
      ponCable(obra, [torres[i][0] + brazo, y, torres[i][2]], [torres[i + 1][0] + brazo, y, torres[i + 1][2]], 1.1);
}

function ponPostesDeLuz(obra) {
  const postes = obra.datos.POSTES.map(p => puntoEnMetros(obra.datos, ...p));
  for (const [x, , z] of postes) pieza(obra, 'madera').tubo([x, 0, z], [x, 7, z], 0.13, 0.09, 7, lin('#6d5138'));
  for (let i = 0; i + 1 < postes.length; i++)
    for (const baja of [0, 0.35])
      ponCable(obra, [postes[i][0], 6.8 - baja, postes[i][2]], [postes[i + 1][0], 6.8 - baja, postes[i + 1][2]], 0.7);
}

// cada cosa en la bolsa de cuándo se ve: siempre, la plaza, o solo al empezar de cero
function levantaLoFijo(obra, siempre, deLaPlaza, deArranque) {
  ponCalleDelCountry(obra);
  ponLago(obra);
  obra.bolsa = deLaPlaza;
  ponPlaza(obra);
  obra.bolsa = deArranque;
  ponEstacas(obra);
  obra.bolsa = siempre;
  ponCostanera(obra);
  ponMuelle(obra);
  ponRepresa(obra);
  ponAeropuerto(obra);
  ponPlayasDeAutos(obra);
  ponCementerio(obra);
  ponGarita(obra);
  // cercos de cada casa, alambrados del campo, bebederos y torres de la represa
  ubicaSetos(obra);
  ponAlambrados(obra);
  ponLineaDeAltaTension(obra);
  ponPostesDeLuz(obra);
}

// ───── materiales ─────
// remiendos con su junta de alquitrán y grietas, solo cerca: de lejos no se distinguen. `vWp` es el lugar en metros
const REMIENDOS_Y_GRIETAS = `
if(pisoConDetalle>.5&&lejosDelOjo<60.){
  float cerca=1.-smoothstep(25.,60.,lejosDelOjo);
  vec2 cuadro=vWp.xz/vec2(13.,7.),numero=floor(cuadro),dentro=(fract(cuadro)-.5)*vec2(13.,7.);
  float suerteDelCuadro=dadoDeCaidas(numero+3.);
  if(suerteDelCuadro<.5){
    vec2 medio=vec2(.7,.45)+vec2(2.2,.9)*vec2(dadoDeCaidas(numero+11.),dadoDeCaidas(numero+23.)),
      falta=abs(dentro-(vec2(dadoDeCaidas(numero+31.),dadoDeCaidas(numero+41.))-.5)*vec2(5.,3.))-medio;
    float borde=max(falta.x,falta.y)+(ge.g-.5)*.05;
    diffuseColor.rgb*=mix(1.,mix(.72,1.12,step(.32,suerteDelCuadro)),(1.-smoothstep(0.,.02,borde))*cerca);
    diffuseColor.rgb*=1.-.55*(1.-smoothstep(.02,.045,abs(borde)))*cerca;
  }
  vec2 enGrieta=vWp.xz*.021+.13;
  float valor=texture2D(tR,enGrieta).r,alEste=texture2D(tR,enGrieta+vec2(.0042,0.)).r,alSur=texture2D(tR,enGrieta+vec2(0.,.0042)).r;
  float quiebre=(texture2D(tR,vWp.xz*.23).g-.5)*.055+(texture2D(tR,vWp.zx*.9).g-.5)*.02; // sin esto la grieta es una curva prolija
  float hastaLaGrieta=abs(valor+quiebre-.5)/max(length(vec2(alEste-valor,alSur-valor))/.2,.07);
  float grieta=(1.-smoothstep(.004,.018,hastaLaGrieta))*smoothstep(.45,.6,ge.g);
  diffuseColor.rgb*=1.-.5*grieta*cerca;
}`;

// el uso: manchas grandes, parches más oscuros y partes más lisas, para que la calle no sea un gris parejo.
// `junta` dice cuánta hojarasca se acumula ahí, y `encima`, lo propio de cada superficie
function desgasta(material, obra, { manchas, parches, lisas, junta = 1, encima = '' }) {
  material.onBeforeCompile = programa => {
    Object.assign(programa.uniforms, { tR: { value: obra.tex.manchas }, pisoConDetalle: obra.pisoConDetalle }, obra.hojarasca.uniformes);
    programa.vertexShader =
      'varying vec3 vWp;\n' +
      programa.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    programa.fragmentShader =
      'uniform sampler2D tR;uniform float pisoConDetalle;varying vec3 vWp;\n' +
      CAIDAS_DECLARA +
      programa.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
vec2 gd=texture2D(tR,vWp.xz*.0093).rg,ge=texture2D(tR,vWp.zx*.041+.37).rg;
float g1=gd.r*.6+ge.r*.4-.5,g2=smoothstep(.56,.80,ge.g*.6+gd.g*.4),lejosDelOjo=distance(vWp,cameraPosition);
diffuseColor.rgb*=1.+g1*${manchas.toFixed(2)};
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.78,.74),g2*${parches.toFixed(2)});${encima}`
        )
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + caidasEnElSuelo('vWp', 'lejosDelOjo', junta))
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-g1*${lisas.toFixed(2)}+g2*.05,.45,1.);`
        );
  };
  material.customProgramCacheKey = () => 'dg' + [manchas, parches, lisas, junta, encima ? material.name || material.uuid : ''];
}
// la pintura saltada, por donde pasan las ruedas
const PINTURA_SALTADA = 'diffuseColor.rgb*=mix(1.,.34,smoothstep(.50,.62,ge.g+(texture2D(tR,vWp.xz*.9).g-.5)*.5));';

function creaMateriales(tex) {
  const std = (opciones = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, ...opciones }),
    con = (textura, fuerza, opciones) => std({ map: textura, normalMap: relieve(textura, fuerza), ...opciones });
  const olitas = tex.olas.clone();
  olitas.repeat.set(0.28, 0.28);
  return {
    asfalto: con(tex.asfalto, 1.6, { roughness: 0.92, color: 0xfff3e4 }),
    vereda: con(tex.vereda, 1.6, { roughness: 0.9 }),
    hormigon: con(tex.hormigon, 1.4, { roughness: 0.9 }),
    plataf: con(tex.plataf, 0.8, { roughness: 0.92 }),
    piedra: con(tex.hormigon, 2, { roughness: 0.8 }),
    pintura: std({ roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    cantero: std({ map: tex.cesped, roughness: 1, color: 0xc9bfa4 }),
    tierra: std({ map: tex.tierra, roughness: 1 }),
    madera: std({ roughness: 0.75 }),
    fierro: std({ roughness: 0.5, metalness: 0.5 }),
    goma: std({ roughness: 0.95 }),
    alambre: std({ roughness: 0.6, metalness: 0.4 }),
    vidrio: std({ roughness: 0.08, metalness: 0.6, color: 0x4d6470 }),
    agua0: std({ roughness: 0.06, metalness: 0.1, color: 0x3d6664, normalMap: olitas, normalScale: new THREE.Vector2(0.16, 0.16) })
  };
}

// una malla por material; las de `cuando` dicen cuándo se ven
function armaMallas(obra, bolsa, cuando) {
  for (const clave in bolsa) {
    const malla = new THREE.Mesh(bolsa[clave].geo(), obra.mat[clave]);
    malla.userData.cu = cuando;
    if (cuando === 'solo') malla.visible = false;
    malla.receiveShadow = true;
    malla.castShadow = !['asfalto', 'vereda', 'plataf', 'pintura', 'cantero', 'agua0', 'alambre'].includes(clave);
    malla.name = clave;
    malla.renderOrder = ['asfalto', 'vereda', 'plataf', 'cantero', 'hormigon'].includes(clave) ? 6 : clave === 'pintura' ? 7 : 1;
    obra.grupo.add(malla);
  }
}

// ───── el río ─────
function geometriaDelRio(datos, desde, hasta) {
  const puntos = [],
    indices = [],
    tramos = Math.ceil((hasta - desde) / 1.5);
  for (let i = 0; i <= tramos; i++) {
    const x = desde + ((hasta - desde) * i) / tramos;
    puntos.push(
      ...puntoEnMetros(datos, x, datos.orilla(x) - 0.4),
      ...puntoEnMetros(datos, x, datos.lejos(x) + (x < -60 || x > 90 ? 1 : 1.6))
    );
    if (i < tramos) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3));
  geometria.setIndex(indices);
  geometria.computeVertexNormals();
  return geometria;
}

// dos tramos: el de abajo de la represa y el embalse, más alto
function ponRio(obra) {
  const { datos: datos, tex } = obra;
  const agua = new THREE.Mesh(
    (() => {
      const plano = new THREE.PlaneGeometry(260 * METROS, 40 * METROS, 1, 1).rotateX(-Math.PI / 2);
      return plano;
    })(),
    matAgua(tex)
  );
  {
    const [x, , z] = puntoEnMetros(datos, 38, 37);
    agua.position.set(x, AGUA, z + 20);
    agua.geometry = geometriaDelRio(datos, -11.35, 118);
    agua.position.set(0, AGUA, 0);
  }
  const emb = new THREE.Mesh(geometriaDelRio(datos, -190, -12.05), agua.material);
  emb.position.y = AGUA + 0.75;
  agua.receiveShadow = emb.receiveShadow = true;
  obra.grupo.add(agua, emb);
  return { agua, emb };
}

function muestraSoloArranque(obra, rio, soloArranque) {
  const { agua, emb } = rio;
  obra.virgen = soloArranque;
  for (const objeto of obra.grupo.children)
    if (objeto.name !== 'terreno' && objeto !== agua && objeto !== emb && objeto.userData.cu !== 'plaza')
      objeto.visible = objeto.userData.cu === 'solo' ? soloArranque : !soloArranque;
  emb.position.y = AGUA + (soloArranque ? 0 : 0.75);
}

// ───── las calles: se hacen todas las que están abiertas (D.red) y se rehacen cuando se abre otra, porque en una manzana empezó a
// vivir alguien. Donde hay manzanas habitadas ya no hay quintas ─────
// lo que ocupan, para que no les crezca pasto encima
function viasAbiertas(datos) {
  const red = datos.red(),
    vias = [];
  for (const x of red.XL) {
    const [norte, sur] = red.rx[x];
    vias.push([x - 0.52, norte - 0.52, x + 0.52, datos.YS.includes(sur) ? sur + 0.52 : sur + 0.03]);
  }
  for (const y of red.YL) {
    const [oeste, este] = red.ry[y];
    vias.push([oeste - 0.52, y - 0.52, datos.XS.includes(este) ? este + 0.52 : este, y + 0.52]);
  }
  vias.push([-60, 8.74, red.ry[9][0], 9.26], [ultimaCalle(datos) + 1, datos.CAL - 0.4, 20.8 + datos.QX, datos.CAL + 0.4]);
  return vias;
}

// borra las quintas de las manzanas abiertas, partiendo siempre del dibujo limpio
function borraQuintas(obra, abiertas) {
  const lienzo = obra.afuera.image,
    pincel = lienzo.getContext('2d');
  if (!obra.limpio) {
    obra.limpio = document.createElement('canvas');
    obra.limpio.width = lienzo.width;
    obra.limpio.height = lienzo.height;
    obra.limpio.getContext('2d').drawImage(lienzo, 0, 0);
  }
  pincel.save();
  pincel.setTransform(1, 0, 0, 1, 0, 0);
  pincel.globalCompositeOperation = 'source-over';
  pincel.globalAlpha = 1;
  pincel.clearRect(0, 0, lienzo.width, lienzo.height);
  pincel.drawImage(obra.limpio, 0, 0);
  for (const clave of abiertas) {
    const manzana = obra.datos.MANZ[clave];
    pincel.clearRect(
      (manzana.xw - 0.8 - LEJOS[0]) * 9,
      (manzana.N - 0.8 - LEJOS[1]) * 9,
      (manzana.xe - manzana.xw + 1.6) * 9,
      (manzana.S - manzana.N + 1.6) * 9
    );
  }
  pincel.restore();
  obra.afuera.needsUpdate = true;
}

function mallasDeCalles(obra, bolsa) {
  const grupo = new THREE.Group();
  for (const clave in bolsa) {
    const malla = new THREE.Mesh(bolsa[clave].geo(), obra.mat[clave]);
    malla.receiveShadow = true;
    malla.castShadow = !['asfalto', 'vereda', 'pintura', 'cantero'].includes(clave);
    malla.name = clave;
    malla.renderOrder = ['asfalto', 'vereda', 'cantero', 'hormigon'].includes(clave) ? 6 : clave === 'pintura' ? 7 : 1;
    grupo.add(malla);
  }
  return grupo;
}

function crece(obra) {
  const red = obra.datos.red(1);
  const hay = red.k + '|' + frentesDeComercios(obra.datos).join(); // un comercio que abre en una manzana ya habitada también cambia la vereda
  if (hay === obra.hay) return;
  obra.hay = hay;
  if (obra.huellas) {
    obra.grupo.remove(obra.huellas);
    obra.huellas.traverse(o => o.geometry && o.geometry.dispose());
    obra.huellas = null;
  }
  borraQuintas(obra, red.ab);
  const siempre = obra.bolsa,
    nueva = {};
  obra.bolsa = nueva;
  ponCalles(obra, red);
  obra.bolsa = siempre;
  obra.huellas = mallasDeCalles(obra, nueva);
  obra.huellas.visible = !obra.virgen;
  obra.grupo.add(obra.huellas);
}

export function suelo(datos, tex) {
  const siempre = {},
    deLaPlaza = {}, // está desde el comienzo
    deArranque = {}; // lo que se ve solo al empezar de cero
  const obra = {
    datos: datos,
    tex,
    grupo: new THREE.Group(),
    mat: {},
    bolsa: siempre,
    cerca: null,
    texturaCerca: null,
    afuera: null,
    virgen: false,
    seto: [],
    poste: [],
    hay: null,
    huellas: null,
    limpio: null,
    hojarasca: creaHojarasca(),
    pisoConDetalle: { value: 1 } // en la calidad más baja, el asfalto va sin remiendos ni grietas
  };
  const { grupo, mat, seto, poste } = obra;
  ponTerreno(obra);
  levantaLoFijo(obra, siempre, deLaPlaza, deArranque);
  Object.assign(mat, creaMateriales(tex));
  desgasta(mat.asfalto, obra, { manchas: 0.6, parches: 0.55, lisas: 0.36, encima: REMIENDOS_Y_GRIETAS });
  desgasta(mat.vereda, obra, { manchas: 0.5, parches: 0.75, lisas: 0.18 });
  desgasta(mat.hormigon, obra, { manchas: 0.5, parches: 0.8, lisas: 0.18, junta: 1.6 });
  desgasta(mat.plataf, obra, { manchas: 0.24, parches: 0.35, lisas: 0.18 });
  desgasta(mat.tierra, obra, { manchas: 0.5, parches: 0.4, lisas: 0 });
  desgasta(mat.cantero, obra, { manchas: 0.6, parches: 0.4, lisas: 0 });
  desgasta(mat.pintura, obra, { manchas: 0.3, parches: 0.6, lisas: 0, junta: 0.8, encima: PINTURA_SALTADA });
  armaMallas(obra, siempre, '');
  armaMallas(obra, deLaPlaza, 'plaza');
  armaMallas(obra, deArranque, 'solo');
  const rio = ponRio(obra);
  return {
    vias: () => viasAbiertas(datos),
    caeDeLosArboles: (arboles, mes) => reparteHojarasca(obra.hojarasca, arboles, mes),
    crece: () => crece(obra),
    calidad: nivel => {
      obra.pisoConDetalle.value = nivel > 0 ? 1 : 0;
    },
    grupo,
    solo: soloArranque => muestraSoloArranque(obra, rio, soloArranque),
    mat,
    agua: rio.agua,
    emb: rio.emb,
    seto,
    poste,
    m3: (x, y, altura) => puntoEnMetros(datos, x, y, altura),
    enR: (id, x, y, altura) => puntoEnLugar(datos, id, x, y, altura),
    losa: (clave, ...resto) => ponLosa(obra, clave, ...resto),
    pinta: W => pinta(obra, W),
    fondoDe: (x, y) => alturaDelTerreno(datos, x, y),
    texturas: tex
  };
}

// cambia las superficies pintadas por las reales. Si no llegan, quedan las pintadas
export async function calzaSuperficies(terreno) {
  try {
    const [asfalto, vereda, cesped, tierra] = await Promise.all([
      pideFoto('asfalto', 4),
      pideFoto('vereda', 2.4),
      pideFoto('pasto', 1.7),
      pideLamina('tierra', 'color', 1) // el terreno usa solo el color
    ]);
    Object.assign(terreno.mat.asfalto, asfalto, { roughness: 1 });
    Object.assign(terreno.mat.vereda, vereda, { roughness: 1 });
    terreno.mat.asfalto.needsUpdate = terreno.mat.vereda.needsUpdate = true;
    Object.assign(terreno.mat.cantero, cesped, { color: new THREE.Color(1.25, 0.86, 0.6) });
    terreno.mat.cantero.needsUpdate = true;
    const { tP, tT } = terreno.mat.suelo.userData.u;
    tP.value = cesped.map;
    tT.value = tierra;
  } catch (error) {
    console.warn('No llegaron las superficies del suelo', error);
  }
}

function matAgua(tex) {
  // dos capas de olas que corren con la corriente, más clara y transparente cerca de la orilla
  const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.1,
      metalness: 0,
      transparent: true,
      envMapIntensity: 1.15
    }),
    uniformes = (material.userData.u = { t: { value: 0 }, tO: { value: tex.olas }, tR: { value: tex.manchas } });
  material.onBeforeCompile = programa => {
    Object.assign(programa.uniforms, uniformes);
    programa.vertexShader =
      'varying vec3 vW;\n' +
      programa.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    programa.fragmentShader =
      'uniform float t;uniform sampler2D tO,tR;varying vec3 vW;\n' +
      programa.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      vec2 w=vW.xz;float dc=distance(vW,cameraPosition),q=texture2D(tR,w*.0025+vec2(-t*.0025,0.)).r,r=texture2D(tR,w*.0008).r;vec3 hondo=mix(vec3(.105,.135,.10),vec3(.17,.165,.105),r);diffuseColor.rgb=mix(hondo,hondo*1.35,q);diffuseColor.a=.93;`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `{vec3 a=texture2D(tO,w/9.+vec2(-t*.045,t*.008)).xyz*2.-1.,b=texture2D(tO,w.yx/23.+vec2(t*.012,-t*.02)).xyz*2.-1.,c=texture2D(tO,w/71.+vec2(-t*.008,0.)).xyz*2.-1.;float k=mix(.34,.11,smoothstep(30.,420.,dc));vec2 n=(a.xy*.55+b.xy*.6+c.xy*.5)*k*(.6+.8*q);normal=normalize((viewMatrix*vec4(n.x,1.,n.y,0.)).xyz);}`
        );
  };
  material.customProgramCacheKey = () => 'rio3';
  return material;
}

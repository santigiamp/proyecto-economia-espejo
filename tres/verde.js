/* Economía Espejo en 3D · Lo que crece: árboles por especie y estación, cercos, pasto que acompaña a la cámara y cultivos. */
import * as THREE from 'three';
import { METROS, Malla, azar, acota, lin, lienzo, pideFoto, relieve, textura } from './util.js';
import { frentesDeComercios } from './frentes.js';
import { curvaDeRama, ponRama, ponTronco, rumboEntre } from './ramaje.js';

const LADO_DE_PASTO = 64,
  MATAS = 46000,
  CELDAS = 214;
// el rectángulo que cubre la máscara del pasto, en metros, y cuántos puntos tiene cada metro
const MASCARA_X = -410,
  MASCARA_Z = -240,
  MASCARA_ANCHO = 720,
  MASCARA_FONDO = 420,
  MASCARA_PUNTOS = 4;
const APAGA = {
  '#8a6fc4': '#a48cdc',
  '#4f8f48': '#6d8a4a',
  '#e07aa6': '#d79ab0',
  '#5b9a45': '#718c48',
  '#d9a02e': '#cfa045',
  '#4b9445': '#6b8a44',
  '#a9ad3a': '#9a9f58',
  '#3f8343': '#68834a',
  '#7fae4c': '#94a75a',
  '#2f6b4b': '#4f6c48',
  '#4a8f4a': '#7a8f50'
};
const ALTO = [1, 1.05, 1.05, 0.95, 0.4, 0.16, 0.22, 0.32, 0.45, 0.6, 0.75, 0.9],
  TONO = [
    '#7c8b3c',
    '#98935a',
    '#b3a163',
    '#a99058',
    '#a08455',
    '#9a8258',
    '#6f8140',
    '#6c8a3f',
    '#72913f',
    '#86983f',
    '#a29a48',
    '#b3a163'
  ];
const FORMA = {
  // alto del tronco, alto total, radio de la copa, racimos, ancho de tarjeta, color de la corteza
  fresno: [2.3, 7.4, 2.5, 13, 0.46, '#c4b7a6'],
  tipa: [2.9, 8.8, 4.3, 18, 0.5, '#a59380'],
  jacaranda: [2.6, 7.8, 4.6, 26, 0.38, '#bba995'],
  lapacho: [2.4, 7.2, 2.7, 13, 0.46, '#b9a792'],
  pino: [1.1, 9.6, 1.9, 0, 0.5, '#a08672'],
  sauce: [2.3, 7, 3.4, 0, 0.6, '#a79781'],
  palmera: [6.4, 8.5, 2.6, 0, 1, '#85776a']
};
const entre = (suerte, desde, hasta) => desde + (hasta - desde) * suerte.tira();
const nuevoVector = (x, y, z) => new THREE.Vector3(x, y, z);

function texturaDeHojas(suerte, lado, cantidad, largoMinimo, largoMaximo, anchura) {
  return textura(lado, (pincel, ancho) => {
    pincel.clearRect(0, 0, ancho, ancho);
    for (let i = 0; i < cantidad; i++) {
      const angulo = suerte.tira() * 6.283,
        radio = Math.sqrt(suerte.tira()) * ancho * 0.41,
        x = ancho / 2 + Math.cos(angulo) * radio,
        y = ancho / 2 + Math.sin(angulo) * radio,
        largo = entre(suerte, largoMinimo, largoMaximo),
        tono = entre(suerte, 140, 255) | 0;
      pincel.save();
      pincel.translate(x, y);
      pincel.rotate(suerte.tira() * 6.283);
      pincel.fillStyle = `rgb(${tono},${tono},${(tono * 0.9) | 0})`;
      pincel.beginPath();
      pincel.moveTo(-largo, 0);
      pincel.quadraticCurveTo(0, -largo * anchura, largo, 0);
      pincel.quadraticCurveTo(0, largo * anchura, -largo, 0);
      pincel.fill();
      pincel.strokeStyle = 'rgba(50,60,25,.4)';
      pincel.lineWidth = 1;
      pincel.beginPath();
      pincel.moveTo(-largo, 0);
      pincel.lineTo(largo, 0);
      pincel.stroke();
      pincel.restore();
    }
  });
}

function texturaDeSauce(suerte) {
  return textura(512, (pincel, lado) => {
    pincel.clearRect(0, 0, lado, lado);
    for (let i = 0; i < 17; i++) {
      const x = 18 + i * 29 + entre(suerte, -9, 9),
        largo = entre(suerte, lado * 0.6, lado - 8);
      pincel.strokeStyle = '#9a9a66';
      pincel.lineWidth = 2;
      pincel.beginPath();
      pincel.moveTo(x, 0);
      pincel.lineTo(x + 5, largo);
      pincel.stroke();
      for (let y = 4; y < largo; y += 8)
        for (const costado of [-1, 1]) {
          const tono = entre(suerte, 150, 255) | 0;
          pincel.fillStyle = `rgb(${tono},${tono},${(tono * 0.82) | 0})`;
          pincel.save();
          pincel.translate(x + (y / largo) * 5, y);
          pincel.rotate(1.57 - costado * 0.5);
          pincel.beginPath();
          pincel.ellipse(9, 0, 11, 2.7, 0, 0, 7);
          pincel.fill();
          pincel.restore();
        }
    }
  });
}

function texturaDePalma(suerte) {
  return textura(512, (pincel, lado) => {
    pincel.clearRect(0, 0, lado, lado);
    pincel.strokeStyle = '#d8d6b0';
    pincel.lineWidth = 9;
    pincel.beginPath();
    pincel.moveTo(lado / 2, lado);
    pincel.lineTo(lado / 2, 14);
    pincel.stroke();
    for (let i = 0; i < 38; i++) {
      const y = lado - 8 - i * 12.6,
        largo = Math.min(Math.sin(((i + 6) / 46) * Math.PI) * lado * 0.47, y / 0.8),
        tono = entre(suerte, 160, 255) | 0;
      pincel.strokeStyle = `rgb(${tono},${tono},${(tono * 0.84) | 0})`;
      pincel.lineWidth = 5.4;
      for (const costado of [-1, 1]) {
        pincel.beginPath();
        pincel.moveTo(lado / 2, y);
        pincel.lineTo(lado / 2 + costado * largo * 0.55, y - largo * 0.55);
        pincel.lineTo(lado / 2 + costado * largo, y - largo * 0.82);
        pincel.stroke();
      }
    }
  });
}

function texturaDeYuyo(suerte) {
  return textura(256, (pincel, lado) => {
    pincel.clearRect(0, 0, lado, lado);
    for (let i = 0; i < 46; i++) {
      const x = entre(suerte, 20, lado - 20),
        alto = entre(suerte, 90, 238),
        vuelco = entre(suerte, -46, 46),
        tono = entre(suerte, 135, 255) | 0,
        ancho = entre(suerte, 3, 5.5);
      pincel.fillStyle = `rgb(${tono},${tono},${(tono * 0.78) | 0})`;
      pincel.beginPath();
      pincel.moveTo(x - ancho, lado);
      pincel.quadraticCurveTo(x - 2 + vuelco * 0.3, lado - alto * 0.6, x + vuelco, lado - alto);
      pincel.quadraticCurveTo(x + ancho * 0.7 + vuelco * 0.3, lado - alto * 0.6, x + ancho, lado);
      pincel.fill();
    }
  });
}

function texturaDeCorteza(suerte) {
  return textura(
    256,
    (pincel, lado) => {
      pincel.fillStyle = '#9a8f80';
      pincel.fillRect(0, 0, lado, lado);
      for (let i = 0; i < 520; i++) {
        const x = suerte.tira() * lado,
          y = suerte.tira() * lado,
          largo = entre(suerte, 10, 60),
          tono = entre(suerte, 40, 210) | 0;
        pincel.strokeStyle = `rgba(${tono},${(tono * 0.93) | 0},${(tono * 0.84) | 0},.35)`;
        pincel.lineWidth = entre(suerte, 1, 5);
        pincel.beginPath();
        pincel.moveTo(x, y);
        pincel.quadraticCurveTo(x + entre(suerte, -5, 5), y + largo / 2, x + entre(suerte, -4, 4), y + largo);
        pincel.stroke();
      }
    },
    { k: 1.1 }
  );
}

// La luz que atraviesa la hoja, amarilla si es verde y de su color si es una flor: algo siempre, más del lado de la sombra, y mucho más si se mira hacia el sol a través de la copa
const LUZ_A_TRAVES_DE_LA_HOJA = `
#if NUM_DIR_LIGHTS>0
vec3 haciaElSol=directionalLights[0].direction;
float aContraluz=pow(max(0.,dot(-normalize(vViewPosition),haciaElSol)),4.);
vec3 filtra=mix(vec3(1.),vec3(1.1,1.15,.5),smoothstep(0.,.06,diffuseColor.g-diffuseColor.b));
vec3 atraviesa=filtra*(.35+max(0.,dot(-normal,haciaElSol)))+vec3(1.1,1.05,.95)*1.1*aContraluz;
outgoingLight+=diffuseColor.rgb*.13*directionalLights[0].color*atraviesa;
#endif`;

function creaFollaje(aire, textura, fuerza, opciones = {}) {
  const material = new THREE.MeshLambertMaterial({
    map: textura,
    side: THREE.DoubleSide,
    vertexColors: true,
    alphaTest: 0.3,
    alphaToCoverage: true,
    ...opciones
  });
  material.defines = { HOJA: 1 };
  material.onBeforeCompile = programa => {
    programa.uniforms.uT = aire.viento;
    programa.uniforms.uAm = aire.ambiente;
    programa.vertexShader =
      'uniform float uT;\n' +
      programa.vertexShader.replace(
        '#include <project_vertex>',
        `vec3 wB=vec3(0.);\n#ifdef USE_INSTANCING\nwB=instanceMatrix[3].xyz;\n#endif\nfloat ra=.55+.45*sin(uT*.37+wB.x*.02+wB.z*.013);transformed.x+=(sin(uT*1.3+wB.x*.3+position.y*1.4)+.4*sin(uT*3.1+position.x*4.+position.z*3.))*${fuerza}*ra;transformed.z+=cos(uT*1.1+wB.z*.3+position.x*1.7)*${fuerza}*ra;\n#include <project_vertex>`
      );
    programa.fragmentShader =
      'uniform vec3 uAm;\n' +
      programa.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;'
        )
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight+=diffuseColor.rgb*uAm*(.62+.38*normal.y);' + LUZ_A_TRAVES_DE_LA_HOJA + '\n#include <opaque_fragment>'
        );
  };
  material.customProgramCacheKey = () => 'hojas' + fuerza;
  return material;
}

// la foto de la corteza es pareja: acá se hunden las grietas, se separan las placas y aparecen el gris y el musgo del lado de la sombra
function marcaLosSurcos(corteza) {
  corteza.onBeforeCompile = programa => {
    programa.vertexShader = programa.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTronco;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTronco=position;');
    programa.fragmentShader = programa.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vTronco;
float dadoDeCorteza(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ruidoDeCorteza(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(dadoDeCorteza(i),dadoDeCorteza(i+vec2(1.,0.)),f.x),mix(dadoDeCorteza(i+vec2(0.,1.)),dadoDeCorteza(i+1.),f.x),f.y);}`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
#ifdef USE_MAP
float brilloDeCorteza=dot(diffuseColor.rgb,vec3(.3,.6,.1)),
  placas=ruidoDeCorteza(vMapUv*vec2(11.,2.2)),
  musgo=smoothstep(.5,.8,ruidoDeCorteza(vTronco.xy*2.3+vTronco.z*1.7))*smoothstep(3.2,.4,vTronco.y);
diffuseColor.rgb*=mix(.5,1.5,smoothstep(.1,.42,brilloDeCorteza))*mix(.72,1.2,placas);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,1.02,.74),musgo*.7);
#endif`
      );
  };
  corteza.customProgramCacheKey = () => 'surcosDeCorteza';
}

function creaMaterialesDeHoja(suerte, aire) {
  const tHoja = texturaDeHojas(suerte, 512, 620, 8, 17, 0.62),
    tAguja = texturaDeHojas(suerte, 512, 520, 18, 40, 0.13);
  const tSauce = texturaDeSauce(suerte);
  const tPalma = texturaDePalma(suerte);
  const tYuyo = texturaDeYuyo(suerte);
  const tCorteza = texturaDeCorteza(suerte);
  const corteza = new THREE.MeshStandardMaterial({ map: tCorteza, normalMap: relieve(tCorteza, 3), vertexColors: true, roughness: 1 }),
    hojasDe = {
      hoja: creaFollaje(aire, tHoja, '.045'),
      aguja: creaFollaje(aire, tAguja, '.02'),
      sauce: creaFollaje(aire, tSauce, '.11*clamp(6.-position.y,0.,4.)*.3'),
      palma: creaFollaje(aire, tPalma, '.05'),
      yuyo: null
    };
  marcaLosSurcos(corteza);
  pideFoto('corteza', 1).then(
    foto => {
      Object.assign(corteza, foto);
      corteza.normalScale.set(1.7, 1.7);
      corteza.needsUpdate = true;
    },
    error => console.warn('No llegó la corteza', error) // queda la dibujada
  );
  return { corteza, hojasDe, tYuyo };
}

const hojaDeEspecie = (hojasDe, especie) =>
  especie === 'pino' ? hojasDe.aguja : especie === 'sauce' ? hojasDe.sauce : especie === 'palmera' ? hojasDe.palma : hojasDe.hoja;

// ───── un racimo de hojas: tarjetas que miran para todos lados, más oscuras adentro ─────
function racimo(suerte, malla, centroRacimo, radioX, radioY, radioZ, cantidad, tamaño, centro) {
  const claro = entre(suerte, 0.78, 1.24); // cada racimo tiene su tono: una copa pareja parece pintada
  for (let i = 0; i < cantidad; i++) {
    const y = 1 - (2 * (i + 0.5)) / cantidad,
      giro = i * 2.39996 + suerte.tira(),
      plano = Math.sqrt(1 - y * y),
      hondo = 0.42 + 0.6 * Math.pow(suerte.tira(), 0.5),
      afuera = nuevoVector(Math.cos(giro) * plano, y, Math.sin(giro) * plano),
      punto = nuevoVector(
        centroRacimo[0] + afuera.x * radioX * hondo,
        centroRacimo[1] + afuera.y * radioY * hondo,
        centroRacimo[2] + afuera.z * radioZ * hondo
      ),
      lateral = nuevoVector(suerte.tira() - 0.5, suerte.tira() - 0.5, suerte.tira() - 0.5)
        .cross(afuera)
        .normalize(),
      cruzado = nuevoVector(0, 0, 0)
        .crossVectors(afuera, lateral)
        .addScaledVector(afuera, entre(suerte, -0.6, 0.6))
        .normalize(),
      medida = tamaño * entre(suerte, 0.75, 1.2),
      normal = nuevoVector(punto.x - centro[0], (punto.y - centro[1]) * 1.15 + radioY * 0.3, punto.z - centro[2]).normalize(),
      sombra = acota(0.5 + (0.45 * (hondo - 0.42)) / 0.6 + 0.3 * (y * 0.5 + 0.5), 0.4, 1.2) * entre(suerte, 0.82, 1.14) * claro,
      base = malla.p.length / 3;
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ])
      malla.v(
        punto.x + (lateral.x * x + cruzado.x * z) * medida,
        punto.y + (lateral.y * x + cruzado.y * z) * medida,
        punto.z + (lateral.z * x + cruzado.z * z) * medida,
        normal.x,
        normal.y,
        normal.z,
        (x + 1) / 2,
        (z + 1) / 2,
        [sombra, sombra, sombra]
      );
    malla.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

// una rama en q tramos, que se comba un poco
function rama(suerte, tronco, desde, hasta, grosorDesde, grosorHasta, color, caras = 6, tramos = 3, comba = 0.12) {
  let previo = desde;
  const largo = Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1], hasta[2] - desde[2]),
    combaX = entre(suerte, -1, 1) * comba * largo,
    combaZ = entre(suerte, -1, 1) * comba * largo;
  for (let i = 1; i <= tramos; i++) {
    const parte = i / tramos,
      panza = 4 * parte * (1 - parte),
      punta = [
        desde[0] + (hasta[0] - desde[0]) * parte + combaX * panza,
        desde[1] + (hasta[1] - desde[1]) * parte,
        desde[2] + (hasta[2] - desde[2]) * parte + combaZ * panza
      ];
    {
      const separado = Math.hypot(punta[0] - previo[0], punta[1] - previo[1], punta[2] - previo[2]) || 1,
        z = ((grosorDesde + ((grosorHasta - grosorDesde) * (i - 1)) / tramos) * 0.8) / separado;
      if (i > 1)
        previo = [previo[0] - (punta[0] - previo[0]) * z, previo[1] - (punta[1] - previo[1]) * z, previo[2] - (punta[2] - previo[2]) * z];
    }
    tronco.tubo(
      previo,
      punta,
      grosorDesde + ((grosorHasta - grosorDesde) * (i - 1)) / tramos,
      grosorDesde + (grosorHasta - grosorDesde) * parte,
      caras,
      color,
      0
    );
    previo = punta;
  }
}

// una hoja de palmera: tramos que se van doblando hacia abajo
function armaPenca(arbol, top, i, cantidad) {
  const { suerte, altoTronco, hojas, cerca } = arbol;
  const angulo = i * 2.39996,
    caida = 1.15 - (i / cantidad) * 1.75,
    largo = entre(suerte, 2.3, 2.9),
    anchura = cerca ? 0.55 : 0.75,
    tramos = cerca ? 5 : 3;
  let punto = [top[0], altoTronco, top[2]];
  const coseno = Math.cos(angulo),
    seno = Math.sin(angulo);
  let caidaDelTramo = caida;
  for (let j = 0; j < tramos; j++) {
    const paso = largo / tramos,
      anchoDesde = anchura * (cerca ? 0.8 : 1),
      anchoHasta = anchoDesde,
      proximo = [
        punto[0] + coseno * Math.cos(caidaDelTramo) * paso,
        punto[1] + Math.sin(caidaDelTramo) * paso,
        punto[2] + seno * Math.cos(caidaDelTramo) * paso
      ],
      base = hojas.p.length / 3,
      sombra = 0.7 + 0.4 * (1 - i / cantidad),
      normal = [coseno * 0.35, 0.9, seno * 0.35];
    hojas.v(punto[0] - seno * anchoDesde, punto[1] - 0.08, punto[2] + coseno * anchoDesde, ...normal, 0, j / tramos, [
      sombra,
      sombra,
      sombra
    ]);
    hojas.v(punto[0] + seno * anchoDesde, punto[1] - 0.08, punto[2] - coseno * anchoDesde, ...normal, 1, j / tramos, [
      sombra,
      sombra,
      sombra
    ]);
    hojas.v(proximo[0] + seno * anchoHasta, proximo[1] - 0.08, proximo[2] - coseno * anchoHasta, ...normal, 1, (j + 1) / tramos, [
      sombra,
      sombra,
      sombra
    ]);
    hojas.v(proximo[0] - seno * anchoHasta, proximo[1] - 0.08, proximo[2] + coseno * anchoHasta, ...normal, 0, (j + 1) / tramos, [
      sombra,
      sombra,
      sombra
    ]);
    hojas.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    punto = proximo;
    caidaDelTramo -= 0.42;
  }
}

function armaPalmera(arbol) {
  const { suerte, altoTronco, color, tronco, cerca, lado } = arbol;
  rama(
    suerte,
    tronco,
    [0, -0.2, 0],
    [entre(suerte, -0.3, 0.3), altoTronco, entre(suerte, -0.3, 0.3)],
    0.27,
    0.17,
    color,
    lado,
    cerca ? 5 : 2,
    0.03
  );
  const top = tronco.p.slice(-3),
    cantidad = cerca ? 24 : 11;
  for (let i = 0; i < cantidad; i++) armaPenca(arbol, top, i, cantidad);
}

function armaPino(arbol) {
  const { suerte, altoTronco, altoTotal, radioCopa, color, tronco, hojas, cerca, lado, tamaño } = arbol;
  rama(suerte, tronco, [0, -0.2, 0], [0, altoTotal * 0.92, 0], 0.24, 0.04, color, lado, 3, 0.01);
  const pisos = cerca ? 13 : 6;
  for (let i = 0; i < pisos; i++) {
    const parte = i / (pisos - 1),
      y = altoTronco + (altoTotal - altoTronco - 0.3) * parte,
      radio = radioCopa * (1 - parte * 0.93) * entre(suerte, 0.88, 1.08);
    racimo(
      suerte,
      hojas,
      [0, y, 0],
      radio,
      0.5 + radio * 0.16,
      radio,
      Math.ceil((cerca ? 30 : 10) * (1.12 - parte)),
      tamaño * (0.55 + 0.6 * (1 - parte)),
      [0, y - radio * 0.5, 0]
    );
  }
}

// una tira que cuelga del sauce: cuatro puntos que salen hacia afuera y caen
function armaTira(arbol, i, tir, anchoTira, radioRama, centroX, centroZ, centroY) {
  const { suerte, radioCopa, hojas } = arbol;
  const angulo = i * 2.39996 + suerte.tira(),
    coseno = Math.cos(angulo),
    seno = Math.sin(angulo),
    salida = Math.sqrt((i + 0.5) / tir),
    largo = entre(suerte, 1.6, 3.9),
    sombra = (0.55 + 0.5 * salida) * entre(suerte, 0.78, 1.12),
    ancho = anchoTira * entre(suerte, 0.7, 1.2),
    puntos = [
      [0.12 * radioRama, 0.06, 0.95],
      [radioRama * salida * 0.62, -0.02 - 0.12 * salida, 0.7],
      [radioRama * salida, -0.55, 0.42],
      [radioRama * salida * 1.08, -0.55 - largo, 0]
    ],
    base = hojas.p.length / 3;
  puntos.forEach(([afuera, y, alto], punto) => {
    const altura = Math.max(0.55, centroY + y),
      normalX = coseno * (0.25 + punto * 0.2) + (centroX / radioCopa) * 0.5,
      normalZ = seno * (0.25 + punto * 0.2) + (centroZ / radioCopa) * 0.5,
      normalY = 0.95 - punto * 0.22,
      norma = Math.hypot(normalX, normalY, normalZ),
      tono = sombra * (punto === 3 ? 0.82 : 1),
      medio = punto ? ancho : ancho * 0.5;
    for (const costado of [-1, 1])
      hojas.v(
        centroX + coseno * afuera - seno * costado * medio,
        altura,
        centroZ + seno * afuera + coseno * costado * medio,
        normalX / norma,
        normalY / norma,
        normalZ / norma,
        (costado + 1) / 2,
        alto,
        [tono, tono, tono * 0.92]
      );
  });
  for (let punto = 0; punto < 3; punto++) {
    const z = base + punto * 2;
    hojas.i.push(z, z + 1, z + 3, z, z + 3, z + 2);
  }
}

function armaSauce(arbol) {
  const { suerte, altoTronco, altoTotal, radioCopa, color, tronco, cerca, medio, lado } = arbol;
  const inclinado = entre(suerte, -0.3, 0.3);
  rama(suerte, tronco, [0, -0.25, 0], [inclinado, altoTronco, 0], 0.36, 0.25, color, lado, 3, 0.05);
  const ramas = 7;
  for (let i = 0; i < ramas; i++) {
    const angulo = (i / ramas) * 6.283 + suerte.tira() * 0.5,
      largo = entre(suerte, 1.2, 2);
    rama(
      suerte,
      tronco,
      [inclinado, altoTronco - 0.15, 0],
      [Math.cos(angulo) * largo, altoTotal - entre(suerte, 0.9, 1.6), Math.sin(angulo) * largo],
      0.16,
      0.05,
      color,
      5,
      3,
      0.15
    );
  }
  const copos = 10,
    tiras = cerca ? (medio ? 13 : 22) : 7,
    anchoTira = cerca ? (medio ? 0.42 : 0.3) : 0.62;
  for (let j = 0; j < copos; j++) {
    const angulo = j * 2.39996,
      radio = radioCopa * 0.66 * Math.sqrt(j / copos),
      centroX = Math.cos(angulo) * radio,
      centroZ = Math.sin(angulo) * radio,
      centroY = altoTotal - 0.1 - (radio / radioCopa) ** 2 * 1.9 + entre(suerte, -0.45, 0.35),
      radioRama = entre(suerte, 1, 1.5);
    for (let i = 0; i < tiras; i++) armaTira(arbol, i, tiras, anchoTira, radioRama, centroX, centroZ, centroY);
  }
}

// cómo es el tronco de cada una: radio al pie y arriba, cuántos surcos y raíces, y cuánto se inclina (en metros)
const TRONCO = {
  fresno: { radioPie: 0.23, radioCabeza: 0.17, surcos: 5, raices: 4, inclina: 0.16 },
  tipa: { radioPie: 0.38, radioCabeza: 0.28, surcos: 6, raices: 5, inclina: 0.5 },
  jacaranda: { radioPie: 0.27, radioCabeza: 0.2, surcos: 5, raices: 5, inclina: 0.42 },
  lapacho: { radioPie: 0.24, radioCabeza: 0.18, surcos: 4, raices: 4, inclina: 0.2 }
};
const RAMAS_GRUESAS = 4,
  SALTO_DE_SEMILLA = 62710561; // separa las semillas seguidas: sin esto los primeros números de cada racimo salen iguales

// el tronco se inclina para un lado y vuelve: ninguno crece derecho
function armaTronco(arbol, especie) {
  const { suerte, altoTronco, color, tronco, cerca, medio } = arbol,
    forma = TRONCO[especie],
    haciaDonde = suerte.tira() * 6.283,
    cuanto = forma.inclina * entre(suerte, 0.55, 1),
    giro = suerte.tira() * 6.283,
    cabeza = [Math.cos(haciaDonde) * cuanto, altoTronco, Math.sin(haciaDonde) * cuanto],
    anillos = medio ? 7 : cerca ? 14 : 4,
    puntos = [];
  for (let i = 0; i <= anillos; i++) {
    const parte = Math.pow(i / anillos, 1.35), // más anillos al pie, donde se abren las raíces
      corrido = parte * parte * (3 - 2 * parte) - 0.16 * Math.sin(parte * 6.283);
    puntos.push([cabeza[0] * corrido, -0.12 + (altoTronco + 0.12) * parte, cabeza[2] * corrido]);
  }
  const rumbo = rumboEntre(puntos[anillos - 1], puntos[anillos]);
  puntos.push(cabeza.map((valor, eje) => valor + rumbo[eje] * forma.radioCabeza * 0.7));
  ponTronco(tronco, puntos, { ...forma, giro, color, caras: medio ? 9 : cerca ? 12 : 5 });
  return { cabeza, rumbo, radio: forma.radioCabeza };
}

// las ramas gruesas: nacen adentro del tronco, siguen su rumbo un trecho y recién ahí se abren
function abreHorquetas(arbol, fuste) {
  const { suerte, altoTronco, altoTotal, radioCopa, color, tronco, cerca, medio } = arbol,
    { cabeza, rumbo, radio } = fuste,
    horquetas = [];
  for (let i = 0; i < RAMAS_GRUESAS; i++) {
    const angulo = ((i + entre(suerte, -0.22, 0.22)) / RAMAS_GRUESAS) * 6.283,
      lejos = radioCopa * entre(suerte, 0.3, 0.46),
      altura = altoTronco + (altoTotal - altoTronco) * entre(suerte, 0.2, 0.36),
      afuera = [Math.cos(angulo), 0, Math.sin(angulo)],
      punto = [cabeza[0] + afuera[0] * lejos, altura, cabeza[2] + afuera[2] * lejos],
      nace = cabeza.map((valor, eje) => valor - rumbo[eje] * radio * entre(suerte, 0.7, 2.2) + afuera[eje] * radio * 0.38),
      sale = rumbo.map((valor, eje) => valor * 0.8 + afuera[eje] * 0.45),
      puntos = curvaDeRama(nace, sale, punto, medio ? 4 : cerca ? 8 : 2);
    ponRama(tronco, puntos, radio * 0.72, radio * 0.44, medio ? 6 : cerca ? 10 : 4, color);
    horquetas.push({ punto, rumbo: rumboEntre(puntos[puntos.length - 2], punto), radio: radio * 0.44 });
  }
  return horquetas;
}
function masCercana(horquetas, punto) {
  const lejos = ({ punto: otro }) => Math.hypot(otro[0] - punto[0], otro[2] - punto[2]);
  return horquetas.reduce((mejor, otra) => (lejos(otra) < lejos(mejor) ? otra : mejor));
}

// de la horqueta a un racimo, con las ramitas que se ven entre las hojas
function ponGajo(arbol, suerte, horqueta, punta, medida) {
  const { color, tronco, cerca, medio } = arbol,
    detallado = cerca && !medio,
    puntos = curvaDeRama(horqueta.punto, horqueta.rumbo, punta, detallado ? 5 : cerca ? 3 : 1);
  ponRama(tronco, puntos, horqueta.radio, 0.024, detallado ? 6 : cerca ? 4 : 3, color);
  if (!detallado) return;
  const rumbo = rumboEntre(puntos[puntos.length - 2], punta);
  for (let i = 0; i < 2; i++) {
    const angulo = suerte.tira() * 6.283,
      largo = medida * entre(suerte, 0.6, 0.95),
      final = [punta[0] + Math.cos(angulo) * largo, punta[1] + medida * entre(suerte, 0, 0.45), punta[2] + Math.sin(angulo) * largo];
    ponRama(tronco, curvaDeRama(punta, rumbo, final, 2), 0.026, 0.008, 3, color);
  }
}

// los demás: tronco, ramas gruesas y ramas finas que terminan en un racimo
function armaFrondoso(arbol, especie) {
  const { altoTronco, altoTotal, radioCopa, racimos, hojas, centroCopa, cerca, densidad, tamaño, semilla } = arbol;
  const horquetas = abreHorquetas(arbol, armaTronco(arbol, especie)),
    plano = especie === 'tipa' ? 0.5 : especie === 'jacaranda' ? 0.55 : 0.95,
    achatado = especie === 'jacaranda' ? 0.56 : 0.72;
  for (let i = 0; i < racimos; i++) {
    // cada racimo tiene su propio dado: así cae en el mismo lugar en la versión de cerca y en la de lejos
    const suerte = { tira: azar(1 + (((semilla * 101 + i) * SALTO_DE_SEMILLA) % 2147483646)) },
      angulo = i * 2.39996 + suerte.tira() * 0.5,
      parte = Math.sqrt((i + 0.35) / racimos),
      radio = radioCopa * 0.78 * parte,
      altura = altoTronco + 1.1 + (altoTotal - altoTronco - 2.1) * (1 - parte * parte * plano) * entre(suerte, 0.72, 1),
      medida = radioCopa * entre(suerte, 0.3, 0.44) * (1.12 - parte * 0.25),
      punto = [Math.cos(angulo) * radio, altura, Math.sin(angulo) * radio],
      punta = [punto[0] * 0.95, punto[1] - 0.05, punto[2] * 0.95];
    if (cerca || i < 5) ponGajo(arbol, suerte, masCercana(horquetas, punto), punta, medida);
    racimo(
      suerte,
      hojas,
      punto,
      medida,
      medida * achatado,
      medida,
      Math.round((especie === 'jacaranda' ? 34 : 42) * densidad),
      tamaño * entre(suerte, 0.9, 1.1),
      centroCopa
    );
  }
}

// una planta entera: [tronco, copa]
function planta(semilla, especie, detalle) {
  const suerte = { tira: azar(semilla) };
  const cerca = detalle > 0,
    medio = detalle === 1;
  const [altoTronco, altoTotal, radioCopa, racimos, anchoTarjeta, colorCorteza] = FORMA[especie],
    color = lin(colorCorteza),
    tronco = new Malla(),
    hojas = new Malla(),
    centroCopa = [0, (altoTronco + altoTotal) / 2 + 0.1, 0],
    lado = medio ? 5 : cerca ? 8 : 4,
    densidad = medio ? 0.46 : cerca ? 1 : 0.17,
    tamaño = medio ? anchoTarjeta * 1.42 : cerca ? anchoTarjeta : anchoTarjeta * 2.05;
  const arbol = {
    semilla,
    suerte,
    altoTronco,
    altoTotal,
    radioCopa,
    racimos,
    color,
    tronco,
    hojas,
    centroCopa,
    cerca,
    medio,
    lado,
    densidad,
    tamaño
  };
  if (especie === 'palmera') armaPalmera(arbol);
  else if (especie === 'pino') armaPino(arbol);
  else if (especie === 'sauce') armaSauce(arbol);
  else armaFrondoso(arbol, especie);
  return [tronco.geo(), hojas.geo()];
}

// ───── plantar: dos versiones de cada especie, la de cerca y la de lejos ─────
// u: los que plantó el pueblo; al empezar de cero están solo los de la plaza y los del monte
function listaDeArboles(datos, terreno) {
  return datos.TREES.map(([x, y, especie, escala], i) => {
    const [metrosX, , metrosZ] = terreno.m3(x, y),
      tamaño = (escala || 1) * (0.86 + ((i * 7919) % 100) / 330),
      chico = Math.min(Math.abs(y - 9), 9) < 0.1 ? 0.82 : 1;
    return {
      x: metrosX,
      z: metrosZ,
      y: terreno.fondoDe(x, y),
      k: especie || 'fresno',
      e: tamaño * chico,
      g: (i * 2.399) % 6.283,
      t: ((i * 37) % 17) / 17,
      v: i % 2,
      u: !datos.monte([x, y]) && !datos.enPlaza([x, y])
    };
  }).sort((a, b) => a.u - b.u);
}

// las tres definiciones de una especie, todas sembradas con la misma semilla
function creaDetalles(vivero, especie, variante, cuantos) {
  const { hojasDe, corteza, grupo } = vivero;
  const semilla = especie.charCodeAt(1) * 7 + variante + 1;
  return [2, 1, 0]
    .map(detalle => planta(semilla, especie, detalle))
    .map((partes, definicion) =>
      partes.map((geometria, i) => {
        const copias = new THREE.InstancedMesh(geometria, i ? hojaDeEspecie(hojasDe, especie) : corteza, cuantos);
        copias.castShadow = !i && definicion < 2;
        copias.receiveShadow = true;
        copias.frustumCulled = false;
        copias.count = 0;
        if (i) copias.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cuantos * 3), 3);
        grupo.add(copias);
        return copias;
      })
    );
}

// la sombra sale siempre de la versión liviana
function creaSombraLiviana(vivero, geometria, especie, arboles) {
  const sombra = new THREE.InstancedMesh(geometria, hojaDeEspecie(vivero.hojasDe, especie), arboles.length);
  arboles.forEach((o, i) => sombra.setMatrixAt(i, o.m));
  sombra.castShadow = true;
  sombra.frustumCulled = false;
  const naturales = arboles.filter(o => !o.u).length;
  sombra.onBeforeShadow = () => {
    sombra.count = vivero.estado.solo ? naturales : arboles.length;
  };
  sombra.onBeforeRender = () => {
    sombra.count = 0;
  };
  vivero.grupo.add(sombra);
}

function plantaArboles(vivero, lista) {
  const especies = [],
    giro = new THREE.Quaternion(),
    angulos = new THREE.Euler(),
    posicion = new THREE.Vector3(),
    escala = new THREE.Vector3();
  for (const especie in FORMA)
    for (const variante of [0, 1]) {
      const arboles = lista.filter(o => o.k === especie && o.v === variante);
      if (!arboles.length) continue;
      const par = creaDetalles(vivero, especie, variante, arboles.length);
      for (const arbol of arboles) {
        arbol.m = new THREE.Matrix4().compose(
          posicion.set(arbol.x, arbol.y, arbol.z),
          giro.setFromEuler(angulos.set(0, arbol.g, 0)),
          escala.setScalar(arbol.e)
        );
      }
      creaSombraLiviana(vivero, par[2][1].geometry, especie, arboles);
      especies.push({ k: especie, l: arboles, par, col: [] });
    }
  return especies;
}

function tiñeHojas(especies, datos, mes) {
  for (const especie of especies) {
    const color = lin(APAGA[datos.leafCol(especie.k, mes)] || '#6d8a4a');
    especie.col = especie.l.map(arbol => {
      const brillo = 0.82 + arbol.t * 0.4,
        corrido = (arbol.t - 0.5) * 0.18;
      return [color[0] * brillo * (1 + corrido), color[1] * brillo, color[2] * brillo * (1 - corrido)];
    });
  }
}

// cada árbol de una especie va a la definición que le toca según lo lejos que está
function repartePorDistancia(especie, cam, alcance, solo, color) {
  const x = cam.x,
    z = cam.z,
    cupos = [0, 0, 0];
  especie.l.forEach((arbol, i) => {
    if (solo && arbol.u) return;
    const distancia = Math.hypot(arbol.x - x, arbol.z - z, cam.y - 4),
      definicion = distancia < alcance * 0.5 ? 0 : distancia < alcance * 1.7 ? 1 : 2,
      j = cupos[definicion]++,
      [tronco, copa] = especie.par[definicion];
    tronco.setMatrixAt(j, arbol.m);
    copa.setMatrixAt(j, arbol.m);
    tronco.setColorAt(j, color.setRGB(0.8 + arbol.t * 0.4, 0.8 + arbol.t * 0.4, 0.8 + arbol.t * 0.4));
    copa.instanceColor.setXYZ(j, ...especie.col[i]);
  });
  for (const definicion of [0, 1, 2])
    for (const copias of especie.par[definicion]) {
      copias.count = cupos[definicion];
      copias.visible = cupos[definicion] > 0;
      copias.instanceMatrix.needsUpdate = true;
      if (copias.instanceColor) copias.instanceColor.needsUpdate = true;
    }
}

// vuelve a repartir solo cuando la cámara se movió bastante; el color cambia con el mes
function creaReparto(datos, especies, estado) {
  const color = new THREE.Color();
  let mes = -1;
  const tinta = () => {
    const hoy = datos.month();
    if (hoy === mes) return;
    mes = hoy;
    tiñeHojas(especies, datos, hoy);
    estado.junto = null;
  };
  return (cam, alcance) => {
    tinta();
    const x = cam.x,
      z = cam.z,
      junto = estado.junto;
    if (junto && Math.hypot(junto[0] - x, junto[1] - z) < 6 && Math.abs(junto[2] - cam.y) < 10 && junto[3] === alcance) return;
    estado.junto = [x, z, cam.y, alcance];
    for (const especie of especies) repartePorDistancia(especie, cam, alcance, estado.solo, color);
  };
}

// ───── cercos podados y postes del campo ─────
function creaCercos(vivero, terreno) {
  const { suerte, hojasDe, corteza, grupo } = vivero;
  const matriz = new THREE.Matrix4(),
    color = new THREE.Color(),
    giro = new THREE.Quaternion(),
    angulos = new THREE.Euler(),
    posicion = new THREE.Vector3(),
    escala = new THREE.Vector3();
  const malla = new Malla();
  racimo(suerte, malla, [0, 0.5, 0], 0.62, 0.58, 0.62, 34, 0.27, [0, 0.3, 0]);
  const setos = terreno.seto,
    copias = new THREE.InstancedMesh(malla.geo(), hojasDe.hoja, setos.length);
  setos.forEach(([x, z, ancho, alto, fondo], i) => {
    copias.setMatrixAt(
      i,
      matriz.compose(posicion.set(x, 0, z), giro.setFromEuler(angulos.set(0, i * 2.4, 0)), escala.set(ancho, alto * 0.95, ancho))
    );
    copias.setColorAt(i, color.set('#5f7d42').multiplyScalar(0.9 + (i % 5) * 0.06));
  });
  copias.castShadow = copias.receiveShadow = true;
  copias.frustumCulled = false;
  copias.userData.sinAo = 1;
  grupo.add(copias);
  const poste = new Malla();
  poste.tubo([0, -0.1, 0], [0, 1, 0], 0.07, 0.055, 6);
  const postes = new THREE.InstancedMesh(poste.geo(), corteza, terreno.poste.length);
  terreno.poste.forEach(([x, z, alto], i) => {
    postes.setMatrixAt(
      i,
      matriz.compose(posicion.set(x, 0, z), giro.setFromEuler(angulos.set((((i * 13) % 7) - 3) * 0.012, i, 0)), escala.set(1, alto, 1))
    );
    postes.setColorAt(i, color.set('#8b7862'));
  });
  postes.castShadow = true;
  grupo.add(postes);
  return [copias, postes];
}

// ───── máscara: dónde puede haber pasto y cuánto ─────
function creaMascara() {
  const lienzoMascara = Object.assign(document.createElement('canvas'), {
      width: MASCARA_ANCHO * MASCARA_PUNTOS,
      height: MASCARA_FONDO * MASCARA_PUNTOS
    }),
    pincel = lienzoMascara.getContext('2d', { willReadFrequently: true }),
    textura = new THREE.CanvasTexture(lienzoMascara);
  textura.minFilter = THREE.LinearFilter;
  textura.generateMipmaps = false;
  textura.flipY = false;
  return { pincel, textura };
}

function pintaPoligono(pincel, puntos, color) {
  pincel.fillStyle = color;
  pincel.beginPath();
  puntos.forEach((p, i) => pincel[i ? 'lineTo' : 'moveTo'](p[0], p[2]));
  pincel.closePath();
  pincel.fill();
}

// una franja sin pasto a lo largo de puntos del mapa
function pintaFranja(pincel, terreno, puntos, ancho, color = '#000') {
  pincel.strokeStyle = color;
  pincel.lineWidth = ancho;
  pincel.lineJoin = 'round';
  pincel.beginPath();
  puntos.forEach((punto, i) => {
    const metros = terreno.m3(...punto);
    pincel[i ? 'lineTo' : 'moveTo'](metros[0], metros[2]);
  });
  pincel.stroke();
}

function pintaRio(pincel, datos, terreno, color) {
  const ribera = [],
    enfrente = [];
  for (let x = -30; x < 54; x += 0.5) {
    ribera.push(terreno.m3(x, datos.orilla(x) - 0.28));
    enfrente.unshift(terreno.m3(x, datos.lejos(x) + 0.3));
  }
  pintaPoligono(pincel, [...ribera, ...enfrente], color);
}

// al empezar de cero: el río, la iglesia, los caminos y la plaza
function mascaraDeArranque(pincel, datos, terreno) {
  const esquina = (x, y) => terreno.enR('igl', x, y),
    i = datos.PLACES.igl;
  pintaRio(pincel, datos, terreno, '#000');
  pintaPoligono(
    pincel,
    [
      esquina(i.x - 0.3, i.y - 0.3),
      esquina(i.x + i.w + 0.3, i.y - 0.3),
      esquina(i.x + i.w + 0.3, i.y + i.d + 0.3),
      esquina(i.x - 0.3, i.y + i.d + 0.3)
    ],
    '#000'
  );
  pintaFranja(pincel, terreno, datos.CAMI, 2);
  for (const [desde, hasta] of datos.TRAZA) {
    const entre = (uno, otro, parte) => [uno[0] + (otro[0] - uno[0]) * parte, uno[1] + (otro[1] - uno[1]) * parte],
      tramo = [];
    for (let i = 0; i <= 14; i++) tramo.push(entre(desde, hasta, 0.14 + (0.72 * i) / 14));
    pintaFranja(pincel, terreno, tramo, 3.4);
  }
  {
    const borde = [],
      partes = 12,
      A = 5.5,
      B = 10.5,
      norte = 4.5,
      sur = 8.5;
    for (let i = 0; i <= partes; i++) borde.push(terreno.m3(A + ((B - A) * i) / partes, norte));
    for (let i = 0; i <= partes; i++) borde.push(terreno.m3(B, norte + ((sur - norte) * i) / partes));
    for (let i = 0; i <= partes; i++) borde.push(terreno.m3(B - ((B - A) * i) / partes, sur));
    for (let i = 0; i <= partes; i++) borde.push(terreno.m3(A, sur - ((sur - norte) * i) / partes));
    pintaPoligono(pincel, borde, '#000');
  }
}

function pintaVia(pincel, terreno, desdeX, desdeY, hastaX, hastaY) {
  const unBorde = [],
    otroBorde = [],
    vertical = hastaX - desdeX < hastaY - desdeY,
    tramos = Math.ceil((vertical ? hastaY - desdeY : hastaX - desdeX) * 1.5);
  for (let i = 0; i <= tramos; i++) {
    const parte = i / tramos;
    if (vertical) {
      const y = desdeY + (hastaY - desdeY) * parte;
      unBorde.push(terreno.m3(desdeX, y));
      otroBorde.unshift(terreno.m3(hastaX, y));
    } else {
      const x = desdeX + (hastaX - desdeX) * parte;
      unBorde.push(terreno.m3(x, desdeY));
      otroBorde.unshift(terreno.m3(x, hastaY));
    }
  }
  pintaPoligono(pincel, [...unBorde, ...otroBorde], '#000');
}

// calles, sendas y río
function mascaraDeCaminos(pincel, datos, terreno) {
  pintaVia(pincel, terreno, datos.WEST + 52, 8.74, 110, 9.26);
  for (const via of terreno.vias()) pintaVia(pincel, terreno, ...via);
  for (const [oeste, norte, este, sur] of frentesDeComercios(datos)) pintaVia(pincel, terreno, oeste, norte, este, sur);
  pintaFranja(pincel, terreno, [[36.2, datos.TIE], ...datos.SENDA.slice(0, 2), [23.4, 20.42]], 3.6);
  pintaFranja(
    pincel,
    terreno,
    [
      [-7.5, 22.4],
      [-7.8, 23.1],
      [-11.2, 23.55]
    ],
    3
  );
  const ribera = [];
  for (let x = -7.2; x < 11.4; x += 0.5) ribera.push([x, datos.orilla(x) - 1.02 - Math.max(0, x - 9.6) * 0.5]);
  pintaFranja(pincel, terreno, ribera, 3.2);
  pintaRio(pincel, datos, terreno, '#000');
}

function mascaraDeLugares(pincel, datos, terreno, W) {
  for (const id in datos.PLACES) {
    const lugar = datos.PLACES[id];
    if (lugar.t === 'ext' || (datos.away(id) && !datos.campo(id))) continue;
    if (datos.campo(id)) continue;
    const cuenta = W.a[id],
      margen = lugar.t === 'plaza' ? 0.45 : lugar.t === 'casa' ? 0.06 : 0.32,
      esquina = (x, y) => (lugar.t === 'plaza' ? terreno.m3(x, y) : terreno.enR(id, x, y));
    if (lugar.t === 'casa' && cuenta && cuenta.lot === 1 && !cuenta.obr) continue;
    pintaPoligono(
      pincel,
      [
        esquina(lugar.x - margen, lugar.y - margen),
        esquina(lugar.x + lugar.w + margen, lugar.y - margen),
        esquina(lugar.x + lugar.w + margen, lugar.y + lugar.d + margen),
        esquina(lugar.x - margen, lugar.y + lugar.d + margen)
      ],
      '#000'
    );
    for (const camino of [lugar.acc, lugar.coch])
      if (camino && camino.length > 1) pintaFranja(pincel, terreno, camino, camino === lugar.coch ? 2.8 : 1.6);
  }
}

// aeropuerto, rincones sueltos, lotes y la quinta
function mascaraDelResto(pincel, datos, terreno) {
  for (const [x, y, ancho, fondo] of [
    [30, 18.4, 5.3, 0.8],
    [35.1, 15.5, 5.2, 6.2],
    [40, 15.5, 58.3, 2.8],
    [40.9, 18, 1.4, 2.9],
    [40, 19.5, 2.2, 1.4]
  ])
    pintaPoligono(
      pincel,
      [
        [x, y],
        [x + ancho, y],
        [x + ancho, y + fondo],
        [x, y + fondo]
      ].map(p => terreno.enR('aero', ...p)),
      '#000'
    );
  for (const [x, y, ancho, fondo] of [
    [11.7, 7.6, 3, 0.8],
    [17.6, 12.95, 3.1, 0.5],
    [16.3, 21.9, 7.4, 1.2]
  ])
    pintaPoligono(pincel, [terreno.m3(x, y), terreno.m3(x + ancho, y), terreno.m3(x + ancho, y + fondo), terreno.m3(x, y + fondo)], '#000');
  datos.LOTS.forEach((lote, numero) =>
    pintaPoligono(
      pincel,
      [
        terreno.m3(lote.x, lote.y),
        terreno.m3(lote.x + lote.w, lote.y),
        terreno.m3(lote.x + lote.w, lote.y + lote.d),
        terreno.m3(lote.x, lote.y + lote.d)
      ],
      datos.lotUse(numero) === 'vacas' ? '#aaaaaa' : '#000'
    )
  );
  pintaPoligono(
    pincel,
    [
      terreno.m3(5.2 + datos.QX, -4.2 + datos.QY),
      terreno.m3(9.6 + datos.QX, -4.2 + datos.QY),
      terreno.m3(9.6 + datos.QX, -2.2 + datos.QY),
      terreno.m3(5.2 + datos.QX, -2.2 + datos.QY)
    ],
    '#555'
  );
}

// el césped de la plaza: bajo, y sobre el cantero. Lo que el rojo le lleva al azul es cuántos metros se levanta del piso
const CESPED_DE_PLAZA = 'rgb(117,117,74)',
  MEDIO_SENDERO = 0.23, // en casillas, con un respiro para que las hojas no pisen el sendero
  RADIO_DE_LA_FUENTE = 7.5; // en metros
function mascaraDeLaPlaza(pincel, datos, terreno) {
  const [desdeX, desdeY, hastaX, hastaY] = datos.PZR,
    borde = 0.3,
    [oeste, este, norte, sur] = [desdeX + borde, hastaX - borde, desdeY + borde, hastaY - borde],
    centroX = (desdeX + hastaX) / 2,
    centroY = (desdeY + hastaY) / 2;
  const contorno = [terreno.m3(oeste, norte), terreno.m3(este, norte), terreno.m3(este, sur), terreno.m3(oeste, sur)];
  pintaPoligono(pincel, contorno, CESPED_DE_PLAZA);
  for (const sendero of [
    [[desdeX, desdeY], [hastaX, hastaY]],
    [[hastaX, desdeY], [desdeX, hastaY]],
    [[centroX, desdeY], [centroX, hastaY]],
    [[desdeX, centroY], [hastaX, centroY]]
  ])
    pintaFranja(pincel, terreno, sendero, MEDIO_SENDERO * 2 * METROS);
  const [fuenteX, , fuenteZ] = terreno.m3(centroX, centroY);
  pincel.fillStyle = '#000';
  pincel.beginPath();
  pincel.arc(fuenteX, fuenteZ, RADIO_DE_LA_FUENTE, 0, Math.PI * 2);
  pincel.fill();
}

function pintaMascara(mascara, datos, terreno, W, solo) {
  const { pincel, textura } = mascara;
  pincel.setTransform(MASCARA_PUNTOS, 0, 0, MASCARA_PUNTOS, -MASCARA_X * MASCARA_PUNTOS, -MASCARA_Z * MASCARA_PUNTOS);
  pincel.fillStyle = '#ffffff';
  pincel.fillRect(MASCARA_X, MASCARA_Z, MASCARA_ANCHO, MASCARA_FONDO);
  if (solo) mascaraDeArranque(pincel, datos, terreno);
  else {
    mascaraDeCaminos(pincel, datos, terreno);
    mascaraDeLugares(pincel, datos, terreno, W);
    mascaraDelResto(pincel, datos, terreno);
    mascaraDeLaPlaza(pincel, datos, terreno);
  }
  textura.needsUpdate = true;
}

// ───── pasto: el mismo manojo de matas se corre con la cámara ─────
// n tarjetas cruzadas, más oscuras abajo
function creaCruz(cantidad, radio) {
  const malla = new Malla();
  for (let i = 0; i < cantidad; i++) {
    const angulo = (i / cantidad) * Math.PI,
      coseno = Math.cos(angulo) * radio,
      seno = Math.sin(angulo) * radio,
      base = malla.p.length / 3,
      oscuro = [0.62, 0.62, 0.62],
      claro = [1.12, 1.12, 1.12];
    malla.v(-coseno, 0, -seno, 0, 1, 0, 0, 0, oscuro);
    malla.v(coseno, 0, seno, 0, 1, 0, 1, 0, oscuro);
    malla.v(coseno, 1, seno, 0, 1, 0, 1, 1, claro);
    malla.v(-coseno, 1, -seno, 0, 1, 0, 0, 1, claro);
    malla.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return malla.geo();
}

// corre cada mata para que siga a la cámara, y le da el alto y el piso que dice la máscara
const LUGAR_DE_CADA_MATA = `
    vec2 o=instanceMatrix[3].xz;vec2 w=o+floor((uC-o)/${LADO_DE_PASTO}.+.5)*${LADO_DE_PASTO}.;vec4 mm=texture2D(tM,(w-vec2(${MASCARA_X}.,${MASCARA_Z}.))/vec2(${MASCARA_ANCHO}.,${MASCARA_FONDO}.));float ma=mm.r;float d=distance(w,uC),ca=1.-smoothstep(${LADO_DE_PASTO}.*.16,${LADO_DE_PASTO}.*.5,d);float al=(.72+.5*texture2D(tM,vec2(0.)).r*h1(floor(w*.5)))*ma*ca*uH;al*=step(.12,al);vL=1.-ca;al*=step(h1(o*1.7),ca*1.5);
    vec3 q=vec3(transformed.x,0.,transformed.z)*mat3(instanceMatrix)*1.;float hh=transformed.y;vec3 pw=vec3(w.x+transformed.x*instanceMatrix[0].x+transformed.z*instanceMatrix[2].x,hh*instanceMatrix[1].y*al,w.y+transformed.x*instanceMatrix[0].z+transformed.z*instanceMatrix[2].z);pw.x+=hh*hh*(.07*sin(uT*1.7+w.x*.35+w.y*.2)+.03*sin(uT*4.+w.y))*al;pw.y+=max(0.,mm.r-mm.b);if(al<=0.)pw.y=-50.;vQ=h1(floor(w*.2))*.35+uS;
    vec4 mvPosition=viewMatrix*vec4(pw,1.);gl_Position=projectionMatrix*mvPosition;`;

function creaMaterialDePasto(tYuyo, uniformes) {
  const material = new THREE.MeshLambertMaterial({
    map: tYuyo,
    side: THREE.DoubleSide,
    vertexColors: true,
    alphaTest: 0.3,
    alphaToCoverage: true
  });
  material.defines = { HOJA: 1 };
  material.onBeforeCompile = programa => {
    Object.assign(programa.uniforms, uniformes);
    programa.vertexShader =
      'uniform float uT,uS,uH;uniform vec2 uC;uniform sampler2D tM;varying float vQ,vL;\nfloat h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n' +
      programa.vertexShader
        .replace(
          '#include <project_vertex>',
          LUGAR_DE_CADA_MATA
        )
        .replace(
          '#include <worldpos_vertex>',
          '#if defined(USE_ENVMAP)||defined(DISTANCE)||defined(USE_SHADOWMAP)||defined(USE_TRANSMISSION)||NUM_SPOT_LIGHT_COORDS>0\nvec4 worldPosition=vec4(pw,1.);\n#endif'
        )
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;');
    programa.fragmentShader =
      'varying float vQ,vL;uniform vec3 uAm;\n' +
      programa.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;'
        )
        .replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*uAm;\n#include <opaque_fragment>')
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.),vec3(1.34,1.08,.8),clamp(vQ,0.,1.));\n// lejos se aclara hasta el tono del suelo, para que no se vea dónde termina\ndiffuseColor.rgb*=mix(vec3(1.),vec3(1.35,1.25,1.5),vL);'
        );
  };
  material.customProgramCacheKey = () => 'pasto4';
  return material;
}

function siembraMatas(suerte, matas) {
  const matriz = new THREE.Matrix4(),
    color = new THREE.Color(),
    giro = new THREE.Quaternion(),
    angulos = new THREE.Euler(),
    posicion = new THREE.Vector3(),
    escala = new THREE.Vector3(),
    verdes = ['#748f4b', '#7f9a52', '#688543', '#8f9e5c'].map(lin);
  for (let i = 0; i < MATAS; i++) {
    const ancho = entre(suerte, 0.45, 0.8),
      angulo = suerte.tira() * 6.28,
      tono = verdes[(suerte.tira() * 4) | 0],
      brillo = entre(suerte, 0.85, 1.15);
    const celda = (i * 7919) % (CELDAS * CELDAS);
    matas.setMatrixAt(
      i,
      matriz.compose(
        posicion.set(
          (((celda % CELDAS) + suerte.tira()) / CELDAS - 0.5) * LADO_DE_PASTO,
          0,
          ((Math.floor(celda / CELDAS) + suerte.tira()) / CELDAS - 0.5) * LADO_DE_PASTO
        ),
        giro.setFromEuler(angulos.set(0, angulo, 0)),
        escala.set(ancho, entre(suerte, 0.13, 0.31), ancho)
      )
    );
    matas.setColorAt(i, color.setRGB(tono[0] * brillo, tono[1] * brillo, tono[2] * brillo));
  }
}

function creaPasto(suerte, tYuyo, aire, mascara) {
  const uniformes = {
    uT: aire.viento,
    uC: { value: new THREE.Vector2() },
    tM: { value: mascara },
    uS: { value: 0 },
    uH: { value: 1 },
    uAm: aire.ambiente
  };
  const matas = new THREE.InstancedMesh(creaCruz(2, 0.5), creaMaterialDePasto(tYuyo, uniformes), MATAS);
  siembraMatas(suerte, matas);
  matas.receiveShadow = true;
  matas.frustumCulled = false;
  matas.userData.sinAo = 1;
  return { matas, uniformes };
}

// ───── cultivos: surcos que crecen y se cosechan según el mes ─────
function creaCultivos(aire, tYuyo) {
  const material = creaFollaje(aire, tYuyo, '.09*position.y'),
    cultivo = new THREE.InstancedMesh(creaCruz(2, 0.5), material, 15000);
  cultivo.castShadow = false;
  cultivo.receiveShadow = true;
  cultivo.frustumCulled = false;
  cultivo.userData.sinAo = 1;
  return cultivo;
}

// pone las plantas de todos los lotes sembrados y devuelve cuántas quedaron
function siembraLotes(suerte, cultivo, datos, terreno, mes, sequia) {
  const matriz = new THREE.Matrix4(),
    color = new THREE.Color(),
    giro = new THREE.Quaternion(),
    angulos = new THREE.Euler(),
    posicion = new THREE.Vector3(),
    escala = new THREE.Vector3();
  let cantidad = 0;
  datos.LOTS.forEach((lote, numero) => {
    const uso = datos.lotUse(numero);
    if (uso === 'vacas') return;
    const huerta = uso === 'huerta',
      surco = huerta ? 0.24 : 0.13,
      paso = huerta ? 0.085 : 0.078,
      tono = lin(huerta ? '#5f8238' : sequia ? '#a5905c' : TONO[mes]);
    for (let y = lote.y + surco * 0.7; y < lote.y + lote.d - 0.05; y += surco)
      for (let x = lote.x + 0.08; x < lote.x + lote.w - 0.05 && cantidad < 15000; x += paso) {
        const [metrosX, , metrosZ] = terreno.m3(x + entre(suerte, -0.015, 0.015), y + entre(suerte, -0.01, 0.01)),
          alto = (huerta ? entre(suerte, 0.25, 0.5) : ALTO[mes] * entre(suerte, 0.85, 1.12)) * (sequia ? 0.65 : 1),
          brillo = entre(suerte, 0.85, 1.15),
          ancho = huerta ? 0.6 : 0.55;
        cultivo.setMatrixAt(
          cantidad,
          matriz.compose(
            posicion.set(metrosX, 0, metrosZ),
            giro.setFromEuler(angulos.set(0, suerte.tira() * 3, 0)),
            escala.set(ancho, alto, ancho)
          )
        );
        cultivo.setColorAt(cantidad++, color.setRGB(tono[0] * brillo, tono[1] * brillo, tono[2] * brillo));
      }
  });
  return cantidad;
}

// un árbol suelto de cerca, con las hojas apagadas
function creaArbolSuelto(vivero, especie) {
  const { suerte, hojasDe, corteza } = vivero;
  const grupo = new THREE.Group();
  planta(especie.charCodeAt(1) * 7 + 1, especie, 2).forEach((geometria, i) => {
    if (i) {
      const colores = geometria.attributes.color,
        apagado = lin('#4c6f48');
      for (let j = 0; j < colores.count; j++)
        colores.setXYZ(j, colores.getX(j) * apagado[0], colores.getY(j) * apagado[1], colores.getZ(j) * apagado[2]);
    }
    const malla = new THREE.Mesh(geometria, i ? hojaDeEspecie(hojasDe, especie) : corteza);
    malla.castShadow = malla.receiveShadow = true;
    grupo.add(malla);
  });
  return grupo;
}

export function verde(datos, terreno) {
  const grupo = new THREE.Group(),
    aire = { viento: { value: 0 }, ambiente: { value: new THREE.Color() } },
    suerte = { tira: azar(41) };
  const { corteza, hojasDe, tYuyo } = creaMaterialesDeHoja(suerte, aire);
  const vivero = { suerte, hojasDe, corteza, grupo: grupo, estado: { solo: false, junto: null } };
  const { estado } = vivero;
  const lista = listaDeArboles(datos, terreno);
  const reparte = creaReparto(datos, plantaArboles(vivero, lista), estado);
  const cercos = creaCercos(vivero, terreno);
  const mascara = creaMascara();
  const { matas, uniformes } = creaPasto(suerte, tYuyo, aire, mascara.textura);
  grupo.add(matas);
  const cultivo = creaCultivos(aire, tYuyo);
  grupo.add(cultivo);

  function campos(W) {
    if (estado.solo) {
      cultivo.count = 0;
      return;
    }
    const mes = datos.month(),
      sequia = W.shock && W.shock.sequia;
    cultivo.count = siembraLotes(suerte, cultivo, datos, terreno, mes, sequia);
    cultivo.instanceMatrix.needsUpdate = true;
    if (cultivo.instanceColor) cultivo.instanceColor.needsUpdate = true;
    uniformes.uS.value = sequia ? 0.6 : 0;
  }

  return {
    ambiente: aire.ambiente.value,
    nueva: especie => creaArbolSuelto(vivero, especie),
    grupo: grupo,
    lista,
    solo(vacio) {
      estado.solo = vacio;
      estado.junto = null;
      for (const cerco of cercos) cerco.visible = !vacio;
    },
    mascara(W) {
      pintaMascara(mascara, datos, terreno, W, estado.solo);
      terreno.caeDeLosArboles(estado.solo ? lista.filter(arbol => !arbol.u) : lista, datos.month());
    },
    campos,
    pasto: matas,
    cultivo: cultivo,
    calidad: nivel => {
      matas.userData.n = [9000, 24000, MATAS][nivel];
    },
    cuadro(reloj, cam, alcance = 75) {
      aire.viento.value = reloj;
      uniformes.uC.value.set(cam.x + (cam.dx || 0), cam.z + (cam.dz || 0));
      const hay = estado.solo ? 1 - acota((cam.y - 7) / 8, 0, 1) : 1;
      uniformes.uH.value = hay;
      matas.visible = cam.y < 60 && hay > 0.1;
      matas.count = Math.round((matas.userData.n || MATAS) * acota(1.5 - cam.y / 45, 0.2, 1));
      reparte(cam, alcance);
    },
    corteza,
    hoja: hojasDe.hoja
  };
}

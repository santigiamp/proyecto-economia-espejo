/* Economía Espejo · vehículos y vacas en 3D.
   const v = vehiculos(T, { max: 120 }); escena.add(v.grupo);
   v.pon(lista)        cada cuadro: [{ id, tipo, x, y, z, rumbo, v, color, carga, colorCarga, freno, guino, sirena, cabeceo, alabeo }]. Metros; rumbo = atan2(dz, dx): 0 mira al este, π/2 al sur. x, z: el centro del vehículo.
     tipo: auto (elige solo entre sedan, compacto y suv), camioneta, furgon, patrullero, ambulancia, colectivo, camion (carga: caja, tolva o cisterna), tractor, barco (y = nivel del agua), avion, vaca (pose: pasta, parada o camina).
     guino: 1 izquierda, -1 derecha. freno y guino se deducen del andar si no se dicen. sirena: prende la barra de luces.
   v.cuadro(dt, cam)   después de pon. Las ruedas giran con la distancia recorrida y doblan con la curva.
   v.noche(k)          0 de día, 1 de noche: faros, luces de atrás y ventanas.
   v.de(choque)        lo que devuelve un Raycaster → el id, o null.   v.medidas[tipo] = [largo, ancho, alto].   v.listo: promesa.
   La chapa refleja escena.environment: sin eso los autos se ven opacos. Los modelos se rehacen con modelos/hacer_vehiculos.py. */
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { armaMaterial, armaSombra } from './gente.js';
import { azar, pieza, lineal } from './esqueleto.js';
const acota = (x, minimo, maximo) => Math.max(minimo, Math.min(maximo, x)),
  mix = (desde, hasta, parte) => desde + (hasta - desde) * parte,
  suave = (desde, hasta, x) => {
    x = acota((x - desde) / (hasta - desde), 0, 1);
    return x * x * (3 - 2 * x);
  },
  MEDIA_VUELTA = Math.PI;

export const COLORES = [
  '#d9dad8',
  '#b4b7ba',
  '#6b6f74',
  '#1c1e21',
  '#2a3a55',
  '#7a1f1e',
  '#e6e5e0',
  '#8d9196',
  '#3c4a42',
  '#51606e',
  '#a39a88',
  '#5a2a2a'
];
const TIPOS = {
  // geometría, largo, ancho y alto, ejes, radio y trocha de las ruedas
  sedan: { g: 'sedan', m: [4.46, 1.78, 1.46], e: [1.36, -1.3], r: 0.318, t: 0.775 },
  compacto: { g: 'compacto', m: [3.92, 1.72, 1.5], e: [1.24, -1.24], r: 0.305, t: 0.748 },
  suv: { g: 'suv', m: [4.42, 1.84, 1.66], e: [1.33, -1.32], r: 0.352, t: 0.8 },
  camioneta: { g: 'camioneta', m: [5.24, 1.88, 1.76], e: [1.62, -1.55], r: 0.378, t: 0.815 },
  furgon: { g: 'furgon', m: [5.45, 1.98, 2.3], e: [1.8, -1.65], r: 0.352, t: 0.86 },
  patrullero: { g: 'sedan', m: [4.46, 1.78, 1.46], e: [1.36, -1.3], r: 0.318, t: 0.775, b: [1.455, -0.1], c: '#e2e4e4' },
  ambulancia: { g: 'furgon', m: [5.45, 1.98, 2.3], e: [1.8, -1.65], r: 0.352, t: 0.86, b: [2.29, 0.55], c: '#eceae4' },
  colectivo: { g: 'colectivo', m: [11, 2.5, 3.2], e: [3.15, -2.55], r: 0.48, t: 1.06, w: 'ruedac', dob: 1 },
  camion: { g: 'cabina', m: [8.2, 2.45, 3.4], e: [3.02, -2.2], r: 0.48, t: 1.0, w: 'ruedac', dob: 1 },
  tractor: { g: 'tractor', m: [3.9, 2.4, 2.7], e: [1.35, -0.72], r: 0.52, t: 0.86, w: 'ruedat' },
  barco: { g: 'barco', m: [41, 8, 14] },
  avion: { g: 'avion', m: [15.9, 15.6, 4.4], esc: 0.62 },
  vaca: { m: [2.6, 0.7, 1.6] }
};
const elige = (tipo, semilla) =>
  tipo === 'auto' || !TIPOS[tipo] ? ['sedan', 'compacto', 'suv', 'compacto', 'sedan'][Math.floor(azar(semilla + 31) * 5)] : tipo;

// ───── lo que va pintado sobre la chapa: vidrios, juntas de puertas, luces y plásticos ─────
// Cuatro vistas en una misma hoja. Rojo: sombra de las juntas; verde: vidrio; azul: luz; alfa: plástico negro. S: píxeles por metro
const LADO_HOJA = 1024,
  BASE = { sedan: 0.99, compacto: 1.02, suv: 1.13, camioneta: 1.16, furgon: 1.3 }; // altura donde nace el parabrisas
const CARROCERIA = {
  // lo propio de cada carrocería, en metros: ventanas de costado, puertas, manijas, parabrisas, luneta, luces, patente
  sedan: {
    vl: [
      [
        [0.8, 0.975],
        [0.7, 0.975],
        [0.235, 1.345],
        [-0.245, 1.375],
        [-0.245, 0.985]
      ],
      [
        [-0.31, 0.987],
        [-0.31, 1.375],
        [-0.62, 1.365],
        [-1.08, 1.155],
        [-1.32, 1.01],
        [-1.25, 0.995]
      ]
    ],
    pu: [
      [
        [0.86, 0.955],
        [0.92, 0.6],
        [0.86, 0.3]
      ],
      [
        [-0.28, 1.42],
        [-0.28, 0.28]
      ],
      [
        [-1.17, 1.02],
        [-1.12, 0.74],
        [-0.92, 0.56],
        [-0.84, 0.3]
      ],
      [
        [0.86, 0.3],
        [-0.84, 0.3]
      ]
    ],
    ma: [
      [-0.14, 0.86],
      [-1.02, 0.875]
    ],
    par: [
      [0.98, 0.7],
      [0.3, 0.535]
    ],
    lun: [
      [-1.68, 0.645],
      [-0.8, 0.5]
    ],
    capo: 2.05,
    fz: 1.0,
    luz: [
      [0.46, 0.6],
      [0.8, 0.625],
      [0.84, 0.73],
      [0.52, 0.715]
    ],
    ll: [
      [2.24, 0.615],
      [1.88, 0.7],
      [1.92, 0.765],
      [2.24, 0.725]
    ],
    tras: [
      [0.4, 0.79],
      [0.86, 0.75],
      [0.86, 0.9],
      [0.44, 0.9]
    ],
    tl: [
      [-2.24, 0.755],
      [-1.93, 0.8],
      [-1.96, 0.895],
      [-2.24, 0.9]
    ],
    pat: 0.8,
    bau: 1
  },
  compacto: {
    vl: [
      [
        [0.9, 1.005],
        [0.78, 1.005],
        [0.3, 1.39],
        [-0.235, 1.415],
        [-0.235, 1.015]
      ],
      [
        [-0.3, 1.017],
        [-0.3, 1.415],
        [-0.92, 1.405],
        [-1.2, 1.07],
        [-1.18, 1.03]
      ],
      [
        [-1.28, 1.1],
        [-1.05, 1.375],
        [-1.42, 1.34],
        [-1.56, 1.13]
      ]
    ],
    pu: [
      [
        [0.94, 0.985],
        [0.98, 0.6],
        [0.92, 0.3]
      ],
      [
        [-0.27, 1.46],
        [-0.27, 0.28]
      ],
      [
        [-1.25, 1.06],
        [-1.05, 0.78],
        [-0.86, 0.56],
        [-0.8, 0.3]
      ],
      [
        [0.92, 0.3],
        [-0.8, 0.3]
      ]
    ],
    ma: [
      [-0.13, 0.9],
      [-1.0, 0.915]
    ],
    par: [
      [1.02, 0.68],
      [0.36, 0.53]
    ],
    capo: 1.8,
    fz: 1.04,
    luz: [
      [0.42, 0.62],
      [0.78, 0.66],
      [0.81, 0.81],
      [0.55, 0.76]
    ],
    ll: [
      [1.97, 0.64],
      [1.62, 0.74],
      [1.6, 0.84],
      [1.97, 0.78]
    ],
    tras: [
      [0.58, 0.8],
      [0.84, 0.78],
      [0.8, 1.02],
      [0.62, 1.04]
    ],
    tl: [
      [-1.97, 0.8],
      [-1.74, 0.82],
      [-1.72, 1.03],
      [-1.97, 1.02]
    ],
    luna: [
      [-0.55, 1.09],
      [0.55, 1.09],
      [0.47, 1.4],
      [-0.47, 1.4]
    ],
    pat: 0.7
  },
  suv: {
    vl: [
      [
        [0.94, 1.1],
        [0.82, 1.1],
        [0.42, 1.535],
        [-0.255, 1.565],
        [-0.255, 1.115]
      ],
      [
        [-0.32, 1.117],
        [-0.32, 1.565],
        [-1.08, 1.555],
        [-1.28, 1.135]
      ],
      [
        [-1.36, 1.15],
        [-1.17, 1.545],
        [-1.62, 1.5],
        [-1.8, 1.18]
      ]
    ],
    pu: [
      [
        [0.98, 1.08],
        [1.0, 0.68],
        [0.9, 0.38]
      ],
      [
        [-0.29, 1.61],
        [-0.29, 0.36]
      ],
      [
        [-1.32, 1.14],
        [-1.22, 0.86],
        [-0.98, 0.66],
        [-0.9, 0.38]
      ],
      [
        [0.9, 0.38],
        [-0.9, 0.38]
      ]
    ],
    ma: [
      [-0.15, 0.98],
      [-1.08, 0.99]
    ],
    par: [
      [1.08, 0.72],
      [0.5, 0.57]
    ],
    capo: 2.02,
    fz: 1.12,
    luz: [
      [0.46, 0.76],
      [0.82, 0.79],
      [0.87, 0.91],
      [0.54, 0.89]
    ],
    ll: [
      [2.21, 0.78],
      [1.9, 0.86],
      [1.88, 0.94],
      [2.21, 0.9]
    ],
    tras: [
      [0.6, 0.92],
      [0.9, 0.9],
      [0.86, 1.16],
      [0.66, 1.16]
    ],
    tl: [
      [-2.21, 0.92],
      [-1.98, 0.94],
      [-1.96, 1.16],
      [-2.21, 1.15]
    ],
    luna: [
      [-0.62, 1.19],
      [0.62, 1.19],
      [0.53, 1.55],
      [-0.53, 1.55]
    ],
    pat: 0.8,
    zoc: 0.42
  },
  camioneta: {
    vl: [
      [
        [1.3, 1.13],
        [1.2, 1.13],
        [0.82, 1.59],
        [0.26, 1.635],
        [0.26, 1.14]
      ],
      [
        [0.2, 1.14],
        [0.2, 1.635],
        [-0.36, 1.645],
        [-0.62, 1.6],
        [-0.68, 1.145]
      ]
    ],
    pu: [
      [
        [1.33, 1.11],
        [1.36, 0.72],
        [1.26, 0.44]
      ],
      [
        [0.23, 1.7],
        [0.23, 0.42]
      ],
      [
        [-0.7, 1.14],
        [-0.72, 0.44]
      ],
      [
        [1.26, 0.44],
        [-0.72, 0.44]
      ],
      [
        [-0.84, 1.1],
        [-0.84, 0.42]
      ]
    ],
    ma: [
      [0.34, 1.01],
      [-0.58, 1.015]
    ],
    par: [
      [1.46, 0.74],
      [0.9, 0.59]
    ],
    capo: 2.45,
    fz: 1.5,
    luz: [
      [0.5, 0.8],
      [0.86, 0.82],
      [0.89, 0.97],
      [0.56, 0.96]
    ],
    ll: [
      [2.62, 0.82],
      [2.34, 0.87],
      [2.32, 0.98],
      [2.62, 0.96]
    ],
    tras: [
      [0.76, 0.74],
      [0.93, 0.74],
      [0.93, 1.05],
      [0.76, 1.05]
    ],
    tl: [
      [-2.61, 0.74],
      [-2.5, 0.74],
      [-2.5, 1.05],
      [-2.61, 1.05]
    ],
    luna: [
      [-0.6, 1.18],
      [0.6, 1.18],
      [0.53, 1.62],
      [-0.53, 1.62]
    ],
    pat: 0.62,
    porton: 1,
    zoc: 0.48
  },
  furgon: {
    vl: [
      [
        [1.8, 1.26],
        [1.66, 1.26],
        [1.2, 1.88],
        [0.72, 1.92],
        [0.72, 1.27]
      ]
    ],
    pu: [
      [
        [1.8, 1.22],
        [1.42, 0.7],
        [1.24, 0.42]
      ],
      [
        [0.64, 2.1],
        [0.64, 0.38]
      ],
      [
        [-0.62, 2.1],
        [-0.62, 0.38]
      ],
      [
        [1.24, 0.42],
        [-0.62, 0.42]
      ],
      [
        [0.64, 1.18],
        [-2.4, 1.18]
      ]
    ],
    ma: [
      [0.8, 1.06],
      [0.5, 1.06]
    ],
    par: [
      [1.98, 0.82],
      [1.36, 0.72]
    ],
    capo: 2.55,
    fz: 2.02,
    luz: [
      [0.52, 0.82],
      [0.86, 0.9],
      [0.88, 1.1],
      [0.62, 1.02]
    ],
    ll: [
      [2.71, 0.84],
      [2.4, 0.96],
      [2.42, 1.1],
      [2.71, 1.04]
    ],
    tras: [
      [0.84, 0.8],
      [0.96, 0.8],
      [0.96, 1.34],
      [0.84, 1.34]
    ],
    tl: [
      [-2.7, 0.8],
      [-2.6, 0.8],
      [-2.6, 1.34],
      [-2.7, 1.34]
    ],
    luna: [
      [-0.72, 1.32],
      [-0.06, 1.32],
      [-0.06, 1.88],
      [-0.72, 1.88]
    ],
    luna2: [
      [0.06, 1.32],
      [0.72, 1.32],
      [0.72, 1.88],
      [0.06, 1.88]
    ],
    pat: 0.62,
    zoc: 0.46
  }
};
const alturaParabrisas = tipo => BASE[TIPOS[tipo].g];
// las cuatro vistas de la hoja: cómo pasa cada una de metros a píxeles (x, y), su escala (s) y su recorte (r)
function creaVistas({ largo, A, alto, pxLado, pxFrente, baseFrente }) {
  return {
    lado: {
      x: z => 4 + (largo / 2 + 0.03 - z) * pxLado,
      y: y => 2 + (alto - y) * pxLado,
      s: pxLado,
      r: [0, 0, LADO_HOJA, 4 + alto * pxLado]
    },
    arriba: {
      x: z => 4 + (largo / 2 + 0.03 - z) * pxLado,
      y: x => 6 + alto * pxLado + (x + A / 2) * pxLado,
      s: pxLado,
      r: [0, 5 + alto * pxLado, LADO_HOJA, A * pxLado + 4]
    },
    frente: {
      x: x => 2 + (x + A / 2 + 0.02) * pxFrente,
      y: y => baseFrente + (alto - y) * pxFrente,
      s: pxFrente,
      r: [0, baseFrente - 2, LADO_HOJA / 2, LADO_HOJA]
    },
    atras: {
      x: x => LADO_HOJA / 2 + 2 + (x + A / 2 + 0.02) * pxFrente,
      y: y => baseFrente + (alto - y) * pxFrente,
      s: pxFrente,
      r: [LADO_HOJA / 2, baseFrente - 2, LADO_HOJA / 2, LADO_HOJA]
    }
  };
}

function creaLienzos() {
  return [0, 1, 2, 3].map(i => {
    const hoja = document.createElement('canvas');
    hoja.width = hoja.height = LADO_HOJA;
    const pincel = hoja.getContext('2d', { willReadFrequently: true });
    pincel.fillStyle = i ? '#000' : '#fff';
    pincel.fillRect(0, 0, LADO_HOJA, LADO_HOJA);
    pincel.lineJoin = pincel.lineCap = 'round';
    return pincel;
  });
}

// dibuja en una capa sin salirse de la vista
function dentroDe({ lienzos, VISTAS }, mirada, capa, dibuja) {
  const pincel = lienzos[capa],
    marco = VISTAS[mirada];
  pincel.save();
  pincel.beginPath();
  pincel.rect(...marco.r);
  pincel.clip();
  dibuja(pincel, marco);
  pincel.restore();
}

// espejo: -1 para repetir del otro lado
function ubicaPunto({ VISTAS }, mirada, espejo, [horizontal, vertical]) {
  const marco = VISTAS[mirada];
  return mirada === 'arriba'
    ? [marco.x(horizontal), marco.y(vertical * espejo)]
    : mirada === 'lado'
      ? [marco.x(horizontal), marco.y(vertical)]
      : [marco.x(horizontal * espejo), marco.y(vertical)];
}

// una figura rellena con las puntas redondeadas
function dibujaForma(hojas, mirada, capa, puntos, { r: curva = 0.03, op: opaco = 1, esp = 0, negro = 0 } = {}) {
  for (const espejo of esp ? [1, -1] : [1])
    dentroDe(hojas, mirada, capa, (pincel, marco) => {
      const trazo = puntos.map(c => ubicaPunto(hojas, mirada, espejo, c)),
        cuantos = trazo.length;
      pincel.fillStyle = negro ? `rgba(0,0,0,${opaco})` : `rgba(255,255,255,${opaco})`;
      pincel.beginPath();
      for (let i = 0; i < cuantos; i++) {
        const antes = trazo[(i + cuantos - 1) % cuantos],
          aca = trazo[i],
          despues = trazo[(i + 1) % cuantos],
          haciaAntes = Math.hypot(antes[0] - aca[0], antes[1] - aca[1]) || 1,
          haciaDespues = Math.hypot(despues[0] - aca[0], despues[1] - aca[1]) || 1,
          corte = Math.min(curva * marco.s, haciaAntes * 0.45, haciaDespues * 0.45);
        const x = aca[0] + ((antes[0] - aca[0]) / haciaAntes) * corte,
          y = aca[1] + ((antes[1] - aca[1]) / haciaAntes) * corte;
        if (i) pincel.lineTo(x, y);
        else pincel.moveTo(x, y);
        pincel.quadraticCurveTo(
          aca[0],
          aca[1],
          aca[0] + ((despues[0] - aca[0]) / haciaDespues) * corte,
          aca[1] + ((despues[1] - aca[1]) / haciaDespues) * corte
        );
      }
      pincel.closePath();
      pincel.fill();
    });
}
function dibujaRaya(hojas, mirada, puntos, { k: capa = 0, a: grosor = 0.01, op: opaco = 0.85, esp = 0, col } = {}) {
  for (const espejo of esp ? [1, -1] : [1])
    dentroDe(hojas, mirada, capa, (pincel, marco) => {
      pincel.strokeStyle = col || (capa ? `rgba(255,255,255,${opaco})` : `rgba(0,0,0,${opaco})`);
      pincel.lineWidth = Math.max(1.1, grosor * marco.s);
      pincel.beginPath();
      puntos.forEach((punto, i) => {
        const [x, y] = ubicaPunto(hojas, mirada, espejo, punto);
        if (i) pincel.lineTo(x, y);
        else pincel.moveTo(x, y);
      });
      pincel.stroke();
    });
}
function agrandaForma(puntos, margen) {
  const equis = puntos.map(punto => punto[0]),
    yes = puntos.map(punto => punto[1]),
    centroX = (Math.min(...equis) + Math.max(...equis)) / 2,
    centroY = (Math.min(...yes) + Math.max(...yes)) / 2,
    medioAncho = Math.max(...equis) - centroX,
    medioAlto = Math.max(...yes) - centroY;
  return puntos.map(punto => [
    centroX + (punto[0] - centroX) * (1 + margen / medioAncho),
    centroY + (punto[1] - centroY) * (1 + margen / medioAlto)
  ]);
}

const armaRect = (desdeX, desdeY, hastaX, hastaY) => [
    [desdeX, desdeY],
    [hastaX, desdeY],
    [hastaX, hastaY],
    [desdeX, hastaY]
  ],
  armaArco = (z, y, radio, desde, hasta, tramos = 20) =>
    Array.from({ length: tramos + 1 }, (_, i) => {
      const angulo = mix(desde, hasta, i / tramos);
      return [z + Math.cos(angulo) * radio, y + Math.sin(angulo) * radio];
    }),
  cierraForma = puntos => [...puntos, puntos[0]];

function escribeRotulo(hojas, mirada, letras, horizontal, vertical, alto, capa = 0) {
  dentroDe(hojas, mirada, capa, (pincel, marco) => {
    pincel.fillStyle = capa ? '#fff' : '#101010';
    pincel.font = `700 ${alto * marco.s}px "Arial Narrow", Arial, sans-serif`;
    pincel.textAlign = 'center';
    pincel.textBaseline = 'middle';
    pincel.fillText(letras, marco.x(horizontal), marco.y(vertical));
  });
}

// con qué se pinta una hoja
function creaPintor(hojas) {
  const forma = (mirada, capa, puntos, opciones) => dibujaForma(hojas, mirada, capa, puntos, opciones),
    raya = (mirada, puntos, opciones) => dibujaRaya(hojas, mirada, puntos, opciones),
    texto = (mirada, letras, horizontal, vertical, alto, capa) => escribeRotulo(hojas, mirada, letras, horizontal, vertical, alto, capa);
  // un vidrio con su burlete
  const vid = (mirada, puntos, opciones) => {
    forma(mirada, 3, agrandaForma(puntos, 0.022), { r: 0.05, ...opciones });
    forma(mirada, 1, puntos, { r: 0.04, ...opciones });
  };
  const patente = (mirada, y) => {
    forma(mirada, 3, armaRect(-0.27, y - 0.075, 0.27, y + 0.075), { r: 0.02 });
    forma(mirada, 3, armaRect(-0.255, y - 0.06, 0.255, y + 0.06), { r: 0.015, negro: 1 });
    for (const capa of [1, 2]) forma(mirada, capa, armaRect(-0.255, y - 0.06, 0.255, y + 0.06), { r: 0.015 });
    for (let i = 0; i < 6; i++)
      if (i !== 3)
        raya(
          mirada,
          [
            [-0.19 + i * 0.075, y - 0.03],
            [-0.19 + i * 0.075, y + 0.03]
          ],
          { a: 0.028, op: 0.8 }
        );
  };
  return { forma, raya, texto, vid, patente };
}

function pintaCostado({ forma, raya, vid }, auto, caja) {
  const { largo, zocalo, ejeAdelante, ejeAtras, radio, fur } = caja;
  for (const vidrio of auto.vl) vid('lado', vidrio);
  for (const junta of auto.pu) raya('lado', junta, { a: 0.009 });
  for (const [z, y] of auto.ma) {
    forma('lado', 0, armaRect(z - 0.1, y - 0.012, z + 0.1, y + 0.026), { r: 0.018, op: 0.35, negro: 1 });
    raya(
      'lado',
      [
        [z - 0.09, y - 0.018],
        [z + 0.09, y - 0.018]
      ],
      { op: 0.6 }
    );
  }
  forma('lado', 3, armaRect(ejeAdelante - radio * 1.14, 0, ejeAtras + radio * 1.14, zocalo - 0.03), { r: 0.02 });
  if (auto.zoc)
    for (const eje of [ejeAdelante, ejeAtras])
      raya('lado', armaArco(eje, radio, radio * 1.22, -0.3, MEDIA_VUELTA + 0.3), { k: 3, a: 0.075, op: 1 });
  for (const luz of [auto.ll, auto.tl]) {
    forma('lado', 2, luz, { r: 0.025 });
    raya('lado', cierraForma(luz), { a: 0.007 });
  }
  raya(
    'lado',
    [
      [largo / 2, auto.ll[0][1] - 0.06],
      [ejeAdelante + radio * 1.18, auto.ll[0][1] - 0.03]
    ],
    { a: 0.008, op: 0.7 }
  );
  raya(
    'lado',
    [
      [-largo / 2, auto.tl[0][1] - 0.05],
      [ejeAtras - radio * 1.18, auto.tl[0][1] - 0.05]
    ],
    { a: 0.008, op: 0.7 }
  );
  if (!fur) {
    const tapaZ = ejeAtras - 0.1,
      tapaY = auto.tl[0][1] + 0.1;
    raya('lado', cierraForma(armaRect(tapaZ - 0.07, tapaY - 0.07, tapaZ + 0.07, tapaY + 0.07)), { a: 0.006, op: 0.6 });
  }
}

function pintaTecho({ raya, vid }, auto, { largo, medio }) {
  // desde arriba
  const [bajo, arriba] = auto.par;
  vid('arriba', [
    [bajo[0], -bajo[1]],
    [arriba[0], -arriba[1]],
    [arriba[0], arriba[1]],
    [bajo[0], bajo[1]]
  ]);
  if (auto.lun) {
    const [lunaBaja, lunaAlta] = auto.lun;
    vid('arriba', [
      [lunaBaja[0], -lunaBaja[1]],
      [lunaAlta[0], -lunaAlta[1]],
      [lunaAlta[0], lunaAlta[1]],
      [lunaBaja[0], lunaBaja[1]]
    ]);
  }
  raya(
    'arriba',
    [
      [auto.fz + 0.1, medio * 0.82],
      [auto.capo - 0.35, medio * 0.8],
      [auto.capo, medio * 0.62],
      [auto.capo + 0.06, 0]
    ],
    { esp: 1 }
  );
  raya(
    'arriba',
    [
      [auto.fz + 0.02, -medio * 0.8],
      [auto.fz + 0.06, 0],
      [auto.fz + 0.02, medio * 0.8]
    ],
    { k: 3, a: 0.07, op: 1 }
  );
  for (const lado of [0.18, -0.26])
    raya(
      'arriba',
      [
        [auto.fz + 0.05, lado],
        [auto.fz - 0.13, lado + 0.46]
      ],
      { a: 0.016, op: 0.9, k: 3 }
    );
  if (auto.bau)
    raya(
      'arriba',
      [
        [-1.74, 0.7],
        [-2.12, 0.66],
        [-2.18, 0]
      ],
      { esp: 1 }
    );
  raya(
    'arriba',
    [
      [arriba[0] - 0.05, medio * 0.52],
      [-largo / 2 + (auto.bau ? 1.5 : auto.porton ? 1.95 : 0.3), medio * 0.5]
    ],
    { esp: 1, a: 0.012, op: 0.35 }
  );
}

function pintaTrompa({ forma, raya, vid, patente }, auto, caja) {
  const { alto, zocalo, medio, yParabrisas } = caja,
    [bajo, arriba] = auto.par;
  // de frente
  vid('frente', [
    [-bajo[1], yParabrisas - 0.05],
    [bajo[1], yParabrisas - 0.05],
    [arriba[1], alto - 0.11],
    [-arriba[1], alto - 0.11]
  ]);
  forma('frente', 2, auto.luz, { esp: 1 });
  raya('frente', cierraForma(auto.luz), { esp: 1, a: 0.008 });
  const xFaro = auto.luz[0][0],
    yFaro = auto.luz[0][1],
    yAltoFaro = auto.luz[3][1],
    yBajo = zocalo + 0.05;
  forma('frente', 3, [
    [-xFaro + 0.04, yFaro - 0.015],
    [xFaro - 0.04, yFaro - 0.015],
    [xFaro - 0.02, yAltoFaro - 0.01],
    [-xFaro + 0.02, yAltoFaro - 0.01]
  ]);
  for (let i = 1; i < 4; i++)
    raya(
      'frente',
      [
        [-xFaro + 0.07, mix(yFaro, yAltoFaro, i / 4)],
        [xFaro - 0.07, mix(yFaro, yAltoFaro, i / 4)]
      ],
      { k: 3, a: 0.006, col: 'rgba(0,0,0,.5)' }
    );
  forma(
    'frente',
    3,
    [
      [-medio * 0.62, yBajo],
      [medio * 0.62, yBajo],
      [medio * 0.54, yFaro - 0.11],
      [-medio * 0.54, yFaro - 0.11]
    ],
    { r: 0.04 }
  );
  forma('frente', 3, armaRect(medio * 0.7, yBajo + 0.01, medio * 0.9, yBajo + 0.1), { esp: 1 });
  forma('frente', 2, armaRect(medio * 0.75, yBajo + 0.03, medio * 0.85, yBajo + 0.08), { esp: 1, op: 0.7 });
  raya(
    'frente',
    [
      [-medio, yFaro - 0.07],
      [-xFaro, yFaro - 0.05],
      [xFaro, yFaro - 0.05],
      [medio, yFaro - 0.07]
    ],
    { a: 0.008, op: 0.7 }
  );
  patente('frente', yFaro - 0.125);
  forma('frente', 3, armaRect(-medio, 0, medio, zocalo - 0.04), { r: 0.01 });
}

function pintaCola({ forma, raya, vid, patente }, auto, { alto, zocalo, medio }) {
  // de atrás
  forma('atras', 2, auto.tras, { esp: 1 });
  raya('atras', cierraForma(auto.tras), { esp: 1, a: 0.008 });
  if (auto.luna) vid('atras', auto.luna);
  if (auto.luna2) {
    vid('atras', auto.luna2);
    raya(
      'atras',
      [
        [0, 2.1],
        [0, 0.5]
      ],
      { a: 0.014 }
    );
  }
  if (auto.lun)
    vid('atras', [
      [-0.63, 1.02],
      [0.63, 1.02],
      [0.5, 1.36],
      [-0.5, 1.36]
    ]);
  const yPiloto = auto.tras[0][1];
  raya(
    'atras',
    [
      [-medio * 0.78, alto * 0.93],
      [-medio * 0.8, yPiloto + 0.1],
      [-medio * 0.74, zocalo + 0.22],
      [medio * 0.74, zocalo + 0.22],
      [medio * 0.8, yPiloto + 0.1],
      [medio * 0.78, alto * 0.93]
    ],
    { op: 0.8 }
  );
  raya(
    'atras',
    [
      [-medio, zocalo + 0.28],
      [medio, zocalo + 0.28]
    ],
    { a: 0.009, op: 0.6 }
  );
  patente('atras', auto.pat);
  forma('atras', 3, [
    [-medio * 0.8, 0],
    [medio * 0.8, 0],
    [medio * 0.72, zocalo + 0.09],
    [-medio * 0.72, zocalo + 0.09]
  ]);
  if (auto.porton) {
    raya(
      'atras',
      [
        [-0.74, 1.08],
        [-0.74, 0.6],
        [0.74, 0.6],
        [0.74, 1.08]
      ],
      { a: 0.012 }
    );
    forma('atras', 3, armaRect(-0.1, 0.93, 0.1, 1.0), { r: 0.02 });
  }
  forma('atras', 2, armaRect(medio * 0.66, zocalo + 0.13, medio * 0.66 + 0.14, zocalo + 0.17), { esp: 1, r: 0.01 });
}

function pintaCarroceria(pintor, auto, tipo, { largo, A, alto }) {
  const caja = {
    largo,
    alto,
    zocalo: auto.zoc || 0.3,
    medio: A / 2,
    ejeAdelante: TIPOS[tipo].e[0],
    ejeAtras: TIPOS[tipo].e[1],
    radio: TIPOS[tipo].r,
    fur: TIPOS[tipo].g === 'furgon',
    yParabrisas: BASE[TIPOS[tipo].g]
  };
  pintaCostado(pintor, auto, caja);
  pintaTecho(pintor, auto, caja);
  pintaTrompa(pintor, auto, caja);
  pintaCola(pintor, auto, caja);
}

function pintaCostadoColectivo({ forma, raya, vid }) {
  for (let i = 0; i < 6; i++) vid('lado', armaRect(3.55 - i * 1.42 - 1.32, 1.42, 3.55 - i * 1.42, 2.55), { r: 0.07 });
  vid(
    'lado',
    [
      [5.02, 1.18],
      [3.78, 1.3],
      [3.78, 2.55],
      [4.95, 2.55]
    ],
    { r: 0.08 }
  );
  for (const z of [4.42, -0.12]) {
    raya('lado', cierraForma(armaRect(z - 0.58, 0.42, z + 0.58, 2.62)), { a: 0.02 });
    raya(
      'lado',
      [
        [z, 0.42],
        [z, 2.62]
      ],
      { a: 0.02 }
    );
    vid('lado', armaRect(z - 0.5, 0.62, z - 0.05, 2.5));
    vid('lado', armaRect(z + 0.05, 0.62, z + 0.5, 2.5));
  }
  for (let z = -5; z < 5; z += 1.25)
    raya(
      'lado',
      [
        [z, 0.5],
        [z, 1.3]
      ],
      { a: 0.008, op: 0.35 }
    );
  raya(
    'lado',
    [
      [-5.4, 1.3],
      [5.4, 1.3]
    ],
    { a: 0.012, op: 0.5 }
  );
  forma('lado', 3, armaRect(-5.5, 0.2, 5.5, 0.42));
  forma('lado', 2, armaRect(-5.5, 0.95, -5.36, 1.3));
  forma('lado', 2, armaRect(5.32, 0.82, 5.5, 1.02));
  for (const z of [5.0, 2.2, -0.9, -4.6]) forma('lado', 2, armaRect(z - 0.05, 0.62, z + 0.05, 0.67), { op: 0.8 });
}

function pintaPuntasColectivo({ forma, raya, vid, texto, patente }) {
  vid(
    'frente',
    [
      [-1.12, 1.25],
      [1.12, 1.25],
      [1.04, 2.42],
      [-1.04, 2.42]
    ],
    { r: 0.1 }
  );
  forma('frente', 3, armaRect(-0.92, 2.5, 0.92, 2.8), { r: 0.05 });
  texto('frente', '12  CENTRO', 0, 2.645, 0.2, 2);
  forma('frente', 2, armaRect(0.72, 0.8, 1.1, 1.02), { esp: 1, r: 0.06 });
  forma('frente', 3, armaRect(-0.55, 0.74, 0.55, 1.0), { r: 0.04 });
  forma('frente', 3, armaRect(-1.2, 0.2, 1.2, 0.46));
  patente('frente', 0.6);
  raya(
    'frente',
    [
      [-1.2, 0.7],
      [1.2, 0.7]
    ],
    { a: 0.012 }
  );
  for (const lado of [-0.45, 0.45])
    raya(
      'frente',
      [
        [lado, 1.22],
        [lado + 0.5, 1.95]
      ],
      { k: 3, a: 0.03, op: 1 }
    );
  vid('atras', armaRect(-0.85, 1.75, 0.85, 2.55), { r: 0.1 });
  forma('atras', 2, armaRect(0.94, 0.9, 1.14, 1.4), { esp: 1, r: 0.04 });
  for (let i = 0; i < 7; i++)
    raya(
      'atras',
      [
        [-0.7, 0.8 + i * 0.09],
        [0.7, 0.8 + i * 0.09]
      ],
      { a: 0.022, op: 0.7 }
    );
  raya('atras', cierraForma(armaRect(-0.82, 0.7, 0.82, 1.5)), { a: 0.012 });
  patente('atras', 1.6);
  forma('atras', 3, armaRect(-1.2, 0.2, 1.2, 0.52), { r: 0.02 });
}

function pintaCostadoCamion({ forma, raya, vid }) {
  vid(
    'lado',
    [
      [3.78, 1.6],
      [3.66, 2.35],
      [2.72, 2.35],
      [2.72, 1.52],
      [3.4, 1.52]
    ],
    { r: 0.06 }
  );
  raya(
    'lado',
    cierraForma([
      [3.94, 1.5],
      [3.76, 2.45],
      [2.62, 2.45],
      [2.62, 1.15],
      [2.72, 0.98],
      [3.62, 1.1],
      [3.94, 1.4]
    ]),
    { a: 0.014 }
  );
  forma('lado', 3, armaRect(2.7, 1.32, 2.95, 1.38), { r: 0.02 });
  forma('lado', 3, armaRect(2.2, 0, 4.1, 0.56));
  forma('lado', 2, [
    [4.1, 0.74],
    [3.86, 0.74],
    [3.88, 0.92],
    [4.1, 0.94]
  ]);
  raya('lado', [
    [4.1, 1.02],
    [3.66, 1.02]
  ]);
  forma('lado', 2, armaRect(3.8, 1.18, 3.88, 1.24));
}

function pintaTrompaCamion({ forma, raya, vid, patente }) {
  vid(
    'frente',
    [
      [-1.05, 1.52],
      [1.05, 1.52],
      [0.97, 2.4],
      [-0.97, 2.4]
    ],
    { r: 0.08 }
  );
  forma(
    'frente',
    3,
    [
      [-0.8, 0.98],
      [0.8, 0.98],
      [0.86, 1.4],
      [-0.86, 1.4]
    ],
    { r: 0.05 }
  );
  for (let i = 1; i < 5; i++)
    raya(
      'frente',
      [
        [-0.76, 0.98 + i * 0.085],
        [0.76, 0.98 + i * 0.085]
      ],
      { k: 3, a: 0.012, col: 'rgba(0,0,0,.65)' }
    );
  forma(
    'frente',
    2,
    [
      [0.66, 0.7],
      [1.1, 0.72],
      [1.12, 0.93],
      [0.72, 0.9]
    ],
    { esp: 1, r: 0.04 }
  );
  forma('frente', 3, armaRect(-0.6, 0.46, 0.6, 0.92), { r: 0.04 });
  patente('frente', 0.62);
  forma('frente', 3, armaRect(-1.2, 0.3, 1.2, 0.5));
  for (const lado of [-0.55, 0, 0.55])
    raya(
      'frente',
      [
        [lado, 1.5],
        [lado + 0.42, 1.95]
      ],
      { k: 3, a: 0.026, op: 1 }
    );
  for (const lado of [-0.7, -0.25, 0.25, 0.7]) forma('frente', 2, armaRect(lado - 0.05, 2.58, lado + 0.05, 2.63), { op: 0.7 });
}

function pintaTractor({ forma, raya, vid }) {
  vid(
    'lado',
    [
      [0.44, 1.52],
      [0.38, 2.42],
      [-0.62, 2.44],
      [-0.78, 1.5],
      [-0.6, 1.22],
      [0.36, 1.22]
    ],
    { r: 0.06 }
  );
  raya(
    'lado',
    [
      [-0.18, 2.5],
      [-0.18, 1.1]
    ],
    { k: 3, a: 0.05, op: 1 }
  );
  for (let i = 0; i < 6; i++)
    raya(
      'lado',
      [
        [1.75, 1.02 + i * 0.055],
        [1.05, 1.05 + i * 0.06]
      ],
      { a: 0.022, op: 0.75 }
    );
  vid('frente', armaRect(-0.6, 1.58, 0.6, 2.44), { r: 0.06 });
  vid('atras', armaRect(-0.62, 1.4, 0.62, 2.44), { r: 0.06 });
  forma('frente', 3, armaRect(-0.27, 0.86, 0.27, 1.32), { r: 0.05 });
  for (let i = 1; i < 6; i++)
    raya(
      'frente',
      [
        [-0.25, 0.86 + i * 0.078],
        [0.25, 0.86 + i * 0.078]
      ],
      { k: 3, col: 'rgba(0,0,0,.6)' }
    );
  forma('frente', 2, armaRect(0.13, 1.14, 0.25, 1.28), { esp: 1, r: 0.04 });
  forma('atras', 2, armaRect(0.74, 1.52, 0.88, 1.6), { esp: 1, r: 0.02 });
  raya(
    'lado',
    [
      [1.95, 1.28],
      [0.6, 1.42]
    ],
    { a: 0.012 }
  );
}

// lo propio de cada vehículo de trabajo
function pintaDeTrabajo(pintor, tipo) {
  const { texto } = pintor;
  if (tipo === 'patrullero') texto('lado', 'POLICÍA', 0.3, 0.735, 0.17);
  if (tipo === 'ambulancia') {
    texto('lado', 'AMBULANCIA', -1.45, 1.52, 0.25);
    texto('atras', 'AMBULANCIA', 0, 2.06, 0.13);
  }
  if (tipo === 'colectivo') {
    pintaCostadoColectivo(pintor);
    pintaPuntasColectivo(pintor);
  }
  if (tipo === 'camion') {
    pintaCostadoCamion(pintor);
    pintaTrompaCamion(pintor);
  }
  if (tipo === 'tractor') pintaTractor(pintor);
}

// cada lienzo va en un canal de la misma textura
function juntaCapas(THREE, lienzos) {
  const capas = lienzos.map(g => g.getImageData(0, 0, LADO_HOJA, LADO_HOJA).data),
    mezcla = new Uint8Array(LADO_HOJA * LADO_HOJA * 4);
  for (let i = 0; i < LADO_HOJA * LADO_HOJA * 4; i += 4) {
    mezcla[i] = capas[0][i];
    mezcla[i + 1] = capas[1][i];
    mezcla[i + 2] = capas[2][i];
    mezcla[i + 3] = capas[3][i];
  }
  const textura = new THREE.DataTexture(mezcla, LADO_HOJA, LADO_HOJA, THREE.RGBAFormat);
  textura.generateMipmaps = true;
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  textura.magFilter = THREE.LinearFilter;
  textura.anisotropy = 8;
  textura.needsUpdate = true;
  return textura;
}

function hoja(THREE, tipo) {
  const [largo, A, alto] = TIPOS[tipo].m,
    pxLado = Math.min(1016 / (largo + 0.06), 340 / alto, 360 / A),
    pxFrente = Math.min(505 / (A + 0.04), (LADO_HOJA - pxLado * alto - pxLado * A - 24) / alto),
    baseFrente = 14 + alto * pxLado + A * pxLado;
  const hojas = { lienzos: creaLienzos(), VISTAS: creaVistas({ largo, A, alto, pxLado, pxFrente, baseFrente }) },
    pintor = creaPintor(hojas),
    auto = CARROCERIA[TIPOS[tipo].g];
  if (auto) pintaCarroceria(pintor, auto, tipo, { largo, A, alto });
  pintaDeTrabajo(pintor, tipo);
  const textura = juntaCapas(THREE, hojas.lienzos);
  return {
    t: textura,
    l: auto ? (auto.luz[1][1] + auto.luz[2][1]) / 2 : { colectivo: 0.91, camion: 0.81 }[tipo] || 1.2,
    S: pxLado,
    SF: pxFrente,
    L: largo,
    A,
    H: alto,
    Y1: baseFrente,
    C: [
      auto ? alturaParabrisas(tipo) - 0.02 : 99,
      auto && auto.lun ? alturaParabrisas(tipo) + 0.01 : 99,
      ...(tipo === 'patrullero' ? [0.3, 0.42, 0.735] : tipo === 'ambulancia' ? [-1.45, 0.86, 1.52] : [0, -1, 0])
    ]
  };
}

// ───── sombreado ─────
// aCol: color de la chapa y sirena. aEst: freno, guiño, semilla y segundo color guardado en un solo número
const DECL = 'varying vec3 vRe; varying vec3 vNr; varying vec4 vDa; flat varying vec4 vCol; flat varying vec4 vEst;';
const LIBREA = {
  // 1 patrullero, 2 ambulancia, 3 colectivo
  1: 'float pu = clamp(step(.90, R.z) + step(R.z, -1.17), 0., 1.); vec3 az = vec3(.012, .030, .085); co = mix(co, az, pu * step(R.y, R.z > 1. || R.z < -1.7 ? 2. : .985)); if (R.y > .50 && R.y < .56 && pu < .5) co = az;',
  2: 'float fb = ban(R.y, 1.20, 1.36) * step(R.z, 1.15); float ch = step(.5, fract(R.z * 1.1 + step(1.28, R.y) * .5)); if (abs(vNr.y) < .6) { co = mix(co, mix(vec3(.55, .03, .02), vec3(.78, .55, .05), ch), fb); co = mix(co, vec3(.55, .03, .02), ban(R.y, 1.08, 1.13)); } if (abs(vNr.x) > .6) { vec2 u = vec2(R.z + 1.45, R.y - 1.92); float cr = max(step(abs(u.x), .055) * step(abs(u.y), .17), step(abs(u.y), .055) * step(abs(u.x), .17)); co = mix(co, vec3(.02, .14, .42), cr); }',
  3: 'co = mix(co, vec3(.72, .71, .66), smoothstep(1.28, 1.30, R.y) * (1. - smoothstep(2.66, 2.68, R.y))); co = mix(co, vCol.rgb * .45, ban(R.y, 1.10, 1.22));'
};
const BARCO = `if (zi == 0) { co = R.y < .25 ? vec3(.16, .030, .022) : vCol.rgb; co = mix(co, vec3(.62), ban(R.y, .25, .38)); float ox = hh(floor(vec2(R.z * 3., 1.))) * smoothstep(3.4, .4, R.y) * hh(floor(vec2(R.z * 11., 4.))); co = mix(co, vec3(.13, .05, .02), ox * .55); co *= 1. - .22 * ban(fract(R.z / 2.4), 0., .012) - .18 * ban(fract(R.y / 1.25), 0., .02); asp_ = .55; met_ = 0.; bar_ = 0.; }
  if (zi == 6) { vec2 u = abs(vNr.x) > .7 ? vec2(R.z, R.y) : vec2(R.x, R.y); float ve = 0.; if (abs(vNr.y) < .4 && R.y > 2.6 && R.y < 9.2 && R.z < -12.) { bool pu = R.y > 6.85; float yy = pu ? (R.y - 8.35) / .42 : (R.y - (R.y < 4.55 ? 3.75 : 6.15)) / .26, xx = fract(u.x / (pu ? .92 : 1.15)) - .5; xx *= pu ? 2.3 : 4.4; ve = step(abs(yy), 1.) * step(abs(xx), 1.); luz_ += vec3(1., .78, .48) * ve * uNoche * step(.45, hh(floor(vec2(u.x / 1.15, R.y / 2.4)))) * .9 * (pu ? .15 : 1.); } co = mix(co, vec3(.012, .016, .02), ve); asp_ = mix(asp_, .05, ve); }`;
const AVION = `if (zi == 6 && abs(R.x) < 1.5) { float w = step(abs(R.y - 2.78), .165) * step(abs(fract(R.z / .82) - .5) * .82, .115) * ban(R.z, -7.6, 8.4); float cab = step(2.62, R.y) * step(R.y, 3.02 - max(0., R.z - 10.6) * .15) * ban(R.z, 10.15, 11.75) * step(.05, abs(fract(R.z * 1.15 + .1) - .5)) * step(.03, abs(R.x)); float po = ban(R.z, 8.75, 9.55) * ban(R.y, 1.75, 3.35), junta_ = po * (1. - ban(R.z, 8.79, 9.51) * ban(R.y, 1.79, 3.31)); co = mix(co, c2, ban(R.y, 2.10, 2.32) * step(abs(R.z), 11.) * step(.2, abs(vNr.x))); co *= 1. - .6 * junta_; float v = max(w, cab); co = mix(co, vec3(.03), v); asp_ = mix(asp_, .05, v); luz_ += vec3(1., .82, .55) * w * uNoche * .8; }`;
// ───── los trozos del sombreado de la chapa ─────
// busca en la hoja pintada qué hay en este punto de la carrocería
const GLSL_LEE_HOJA = `vec3 an = abs(vNr); bool la = an.x > .60, ar = !la && (an.y > an.z * .9 || (R.z > 0. && R.y > uC.x) || (R.z < 0. && R.y > uC.y)); if (la && R.x < 0. && abs(R.z - uC.z) < uC.w && abs(R.y - uL.y) < .17) R.z = 2. * uC.z - R.z; if (R.z < 0. && !la && !ar) R.x = -R.x; float s = uM.w; vec2 q = la ? vec2(R.z, R.y) * s : ar ? vec2(R.z, R.x) * s : vec2(R.x, R.y) * uF.x, p = la ? vec2(4. + (uM.x * .5 + .03 - R.z) * s, 2. + (uM.z - R.y) * s) : ar ? vec2(4. + (uM.x * .5 + .03 - R.z) * s, 6. + (uM.z + R.x + uM.y * .5) * s) : vec2((R.z > 0. ? 2. : 514.) + (R.x + uM.y * .5 + .02) * uF.x, uF.y + (uM.z - R.y) * uF.x); vec3 da = dFdx(vRe) / 1024., db = dFdy(vRe) / 1024.; vec2 dx = la ? da.zy * s : ar ? da.zx * s : da.xy * uF.x, dy = la ? db.zy * s : ar ? db.zx * s : db.xy * uF.x; vec4 t = textureGrad(tHoja, p / 1024., dx, dy); if (vNr.y < -.7) t = vec4(1., 0., 0., 1.); R = vRe; float pl = min(t.g, t.b); t.g -= pl; t.b -= pl;`;
// las zonas que no son chapa: gomas, cromados, vidrios, balizas, cargas
const GLSL_OTRAS_ZONAS = `      else if (zi == 1) { co = vec3(.024); asp_ = .88; } else if (zi == 2) { co = vec3(.40, .41, .42); met_ = .75; asp_ = .34; } else if (zi == 3) { co = vec3(.022); asp_ = .7; } else if (zi == 4) { co = vec3(.012); asp_ = .04; bar_ = 1.; }
      else if (zi == 5) { float iz = step(0., R.x); vec3 a = iz > .5 ? vec3(.02, .05, .50) : vec3(.50, .015, .015); co = a; asp_ = .12; luz_ += a * 9. * vCol.w * step(.5, fract(uT * 2.2 + iz * .5)) * step(.35, fract(uT * 9.)); }
      else if (zi == 6) { co = vec3(.70, .71, .70); asp_ = .42; bar_ = .5; } else if (zi == 7) { co = c2; asp_ = .5; bar_ = .25; } else if (zi == 9) { co = vec3(.17, .085, .06) * (.8 + .4 * hh(floor(R.xz * 3.))); asp_ = .8; } else if (zi == 10) { co = R.y > 5. ? vec3(.75, .22, .03) : vec3(.42, .29, .11) * (.7 + .6 * hh(floor(R.xz * 40.))); asp_ = .95; } else if (zi == 11) { co = vec3(.42, .43, .44); met_ = .5; asp_ = .36; }`;

const declaraChapa = hojaAuto => `#include <common>
${DECL} uniform float uNoche, uT; ${hojaAuto ? 'uniform sampler2D tHoja; uniform vec4 uM; uniform vec2 uF; uniform vec4 uC; uniform vec2 uL;' : ''} float asp_, met_, luzp, bar_; vec3 luz_;
float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } vec3 des(float v) { return vec3(floor(v / 65536.), floor(mod(v, 65536.) / 256.), mod(v, 256.)) / 255.; } float ban(float x, float a, float b) { float w = fwidth(x) + 1e-5; return smoothstep(a - w, a + w, x) * (1. - smoothstep(b - w, b + w, x)); }`;

// la zona 0: la pintura, las juntas, los vidrios y los plásticos
const pintaPintura = lib => `      if (zi == 0) { bar_ = 1.; met_ = .25; asp_ = .38; ${LIBREA[lib] || ''}
        co *= mix(.10, 1., t.r) * mix(vec3(1.), vec3(.80, .74, .66), smoothstep(.75, .15, R.y) * .45); asp_ = mix(asp_, .75, smoothstep(.7, .2, R.y) * .5);
        co = mix(co, vec3(.62), pl); met_ *= 1. - pl; co = mix(co, vec3(.020), t.a); met_ *= 1. - t.a; asp_ = mix(asp_, .62, t.a); bar_ *= 1. - t.a;
        co = mix(co, vec3(.012, .015, .018), t.g); asp_ = mix(asp_, .03, t.g); met_ *= 1. - t.g; bar_ = max(bar_, t.g); ${lib === 3 ? 'luz_ += vec3(1., .80, .52) * t.g * uNoche * .5 * step(.6, abs(vNr.x));' : ''}`;

// faros, pilotos y guiños
const pintaLamparas = (
  hojaAuto,
  lib
) => `        if (t.b > .02) { bool de = R.z > 0., le = ${lib === 3 ? 'de && R.y > 2.3' : 'false'}; float ex = abs(R.x) / ${hojaAuto ? '(uM.y * .5)' : '1.'}, gi = step(.5, abs(vEst.y)) * step(0., R.x * vEst.y) * bl * step(.80, ex); vec3 cr = le ? vec3(.5, .25, .04) : de ? vec3(.62, .64, .66) * (.12 + .88 * ${hojaAuto ? 'smoothstep(.058, .030, length(vec2(abs(R.x) - uM.y * .36, R.y - uL.x + .02)))' : '1.'}) : vec3(.34, .012, .010); co = mix(co, cr, t.b); asp_ = mix(asp_, .08, t.b); met_ *= 1. - t.b; bar_ = max(bar_, t.b);
          luz_ += t.b * (le ? vec3(1., .5, .08) * (.4 + uNoche) : de ? vec3(1., .93, .80) * uNoche * 3.2 * step(.35, ex) : vec3(1., .03, .015) * (uNoche * .7 + vEst.x * 1.8)); luz_ += t.b * vec3(1., .42, .03) * gi * 2.2; } }`;

const pintaChapa = (hojaAuto, lib) => `
      int zi = int(vDa.x * 255. + .5); luzp = mix(vDa.y, sqrt(vDa.y), .5); vec3 co = vCol.rgb, R = vRe; asp_ = .45; met_ = 0.; bar_ = 0.; luz_ = vec3(0.); vec3 c2 = des(vEst.w); float bl = step(.5, fract(uT * 1.5));
      ${hojaAuto ? GLSL_LEE_HOJA : 'vec4 t = vec4(1., 0., 0., 0.); float pl = 0.;'}
${pintaPintura(lib)}
${pintaLamparas(hojaAuto, lib)}
${GLSL_OTRAS_ZONAS}
      ${lib === 5 ? BARCO : lib === 6 ? AVION : ''}
      if (!gl_FrontFacing) co *= .35; diffuseColor.rgb = co * mix(luzp, 1., .3);`;

// lo que el programa de la placa necesita saber de este vehículo
function valoresDeHoja(THREE, hojaAuto) {
  if (!hojaAuto) return {};
  return {
    tHoja: { value: hojaAuto.t },
    uM: { value: new THREE.Vector4(hojaAuto.L, hojaAuto.A, hojaAuto.H, hojaAuto.S) },
    uF: { value: new THREE.Vector2(hojaAuto.SF, hojaAuto.Y1) },
    uL: { value: new THREE.Vector2(hojaAuto.l, hojaAuto.C[4]) },
    uC: { value: new THREE.Vector4(...hojaAuto.C.slice(0, 4)) }
  };
}

function material(THREE, comunes, hojaAuto, lib, lejos) {
  const material = lejos
    ? new THREE.MeshStandardMaterial({ roughness: 0.4 })
    : new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.06 });
  material.side = THREE.DoubleSide;
  material.shadowSide = THREE.FrontSide;
  material.customProgramCacheKey = () => 'vehiculo' + (hojaAuto ? 1 : 0) + lib + (lejos ? 'l' : '');
  material.onBeforeCompile = sombreado => {
    Object.assign(sombreado.uniforms, comunes, valoresDeHoja(THREE, hojaAuto));
    sombreado.vertexShader = sombreado.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 _dato; attribute vec4 aCol; attribute vec4 aEst;' + DECL)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRe = position; vNr = normal; vDa = _dato; vCol = aCol; vEst = aEst;');
    sombreado.fragmentShader = sombreado.fragmentShader
      .replace('#include <common>', declaraChapa(hojaAuto))
      .replace('#include <color_fragment>', pintaChapa(hojaAuto, lib))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = asp_;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met_;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += luz_;')
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= bar_;\n#endif'
      )
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= luzp; reflectedLight.indirectSpecular *= luzp;');
  };
  return material;
}
// la vaca usa el mismo esqueleto en textura que la gente
const PINTA_V = `
  vec4 q0 = texelFetch(tH, ivec2(69, int(vFi + .5)), 0), q1 = texelFetch(tH, ivec2(70, int(vFi + .5)), 0); vec3 co = q0.rgb, R = vRe; float ax = abs(R.x), luzp = vDa.y, asp_ = .80, met_ = 0., alt_ = 0., sem = q0.w * 40.;
  int zi = R.y < .080 ? 2 : R.z > 1.425 + (R.y - 1.2) * .4 && R.y < 1.32 ? 1 : R.y > 1.487 && ax > .06 && R.z > 1. ? 3 : R.y < .72 && abs(R.z + .42) < .17 && ax < .115 ? 1 : 0;
  vec3 p = R * vec3(2.1, 1.9, 1.7) + sem; vec2 a1 = p.xy + p.z * vec2(.7, .4), a2 = p.zy * vec2(1.1, .9) + p.x * vec2(.5, -.6); // manchas con borde de pelo, no de compás
  float pe = ruidito(vec2(R.z * 34. + R.y * 9., R.y * 210. + R.x * 160.)) * .6 + ruidito(vec2(R.z * 90. + R.x * 60., R.y * 420.)) * .4, n = ruidito(a1) + ruidito(a2 + 7.) - 1. + (ruidito(a2 * 3.1) - .5) * .42 + (ruidito(a1 * 9.) - .5) * .13 + (pe - .5) * .10, um = (q1.w - .3) * .55, w = fwidth(n) + .015, ma = smoothstep(um - w, um + w, n) * smoothstep(.50, .62, R.y + (pe - .5) * .1);
  if (q1.w > .9 && q1.w < 5.) { float bo = (pe - .5) * .10 + (ruidito(a2 * 4.) - .5) * .10; ma = max(smoothstep(1.02, 1.07, R.z + bo + (R.y - 1.36) * .25) * smoothstep(1.52, 1.48, R.y + bo * .3), smoothstep(.86, .80, R.y + bo * .8 - smoothstep(.55, .8, R.z) * .12) * smoothstep(.55, .66, R.y + bo) * step(ax, .2)); ma = max(ma, smoothstep(.36, .32, R.y + bo * .5)); }
  else if (R.z > 1.10) { float es = smoothstep(.034, .020, ax + (pe - .5) * .02 - smoothstep(1.40, 1.46, R.y) * .015) * smoothstep(1.18, 1.23, R.y); ma = es; } if (q1.w > 5.) ma = 0.; if (q1.w < .9) ma = max(ma, smoothstep(.42, .36, R.y + (pe - .5) * .08) * step(.3, fract(sem * 3.7))); co = mix(co, q1.rgb, ma);
  if (R.y < .66 && R.z < -.93) co = mix(co, q1.w > 5. ? co : q1.rgb, .7);
  co *= (.72 + .52 * pe) * (.88 + .24 * ruidito(a2 * 2.3 + 3.)); co = mix(co, co * vec3(1.35, 1.05, .8), smoothstep(1.2, 1.42, R.y) * .22 * (1. - ma)); // el lomo, quemado por el sol
  float ba = smoothstep(.62, .08, R.y + (ruidito(R.xz * 22. + R.y * 17.) - .5) * .35); co = mix(co, vec3(.10, .072, .045), ba * .50); co *= 1. - .30 * smoothstep(.030, .0, abs(R.y - .985 - .02 * sin(R.z * 9.)) ) * step(R.y, .9);
  vec3 ro = q1.w > 5. || (q1.w < .9 && fract(sem) < .55) ? vec3(.035, .030, .030) : vec3(.40, .225, .19);
  if (zi == 1) { bool ub = R.z < .5; co = ub ? vec3(.46, .29, .24) : mix(ro, vec3(.05, .04, .04), smoothstep(.55, .75, ruidito(R.xy * 60. + sem)) * .6); co *= .85 + .3 * ruidito(R.xy * 240.); asp_ = ub ? .62 : .34; float na = length(vec2(ax - .042, (R.y - 1.198) * 1.25)); if (!ub) { co *= smoothstep(.009, .019, na) * .9 + .1; co *= 1. - .7 * smoothstep(.005, .001, abs(R.y - 1.128)); } alt_ = ruidito(R.xy * 260.) * .25; }
  if (zi == 2) { co = mix(vec3(.055, .045, .038), vec3(.13, .10, .07), ruidito(vec2(R.y * 160., R.x * 30.)) * .6); asp_ = .5; }
  if (zi == 3) { co = mix(vec3(.50, .44, .34), vec3(.09, .075, .065), smoothstep(1.555, 1.605, R.y)) * (.85 + .3 * ruidito(vec2(R.y * 130., R.x * 60.))); asp_ = .42; }
  if (R.z > .98 && R.z < 1.12 && ax > .145 && R.y > 1.33 && R.y < 1.47 && dot(vNr, vec3(0., .1, 1.)) > .25) co = mix(co, vec3(.30, .17, .14), .55); // adentro de la oreja
  { vec2 oj = vec2(R.y - 1.385, R.z - 1.19); float d = length(oj * vec2(1.25, .9)); if (ax > .075) { co = mix(co, co * .28, smoothstep(.034, .021, d)); if (d < .0185) { co = mix(vec3(.030, .016, .009), vec3(.004), smoothstep(.013, .009, d)); asp_ = .05; } } }
  #ifdef CERCA
  if (zi == 0) alt_ = pe * .55 + ruidito(vec2(R.z * 14., R.y * 40.)) * .25;
  #endif
  if (!gl_FrontFacing) co *= .5; diffuseColor.rgb = co * mix(luzp, 1., .3);`;

// ───── las piezas y lo que comparten ─────
const VERT_PISO =
  'varying vec2 u; void main() { u = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position.x, 0., -position.y, 1.); }';
const FRAG_SOMBRA =
  'varying vec2 u; varying float w; void main() { vec2 q = max(abs(u) - vec2(.24, .33), 0.) / vec2(.26, .17); float a = 1. - smoothstep(0., 1., length(q)); gl_FragColor = vec4(0., 0., 0., a * a * .62 * w); }';
const FRAG_FARO =
  'uniform float k; varying vec2 u; void main() { float z = .5 - u.y, x = abs(u.x); float a = smoothstep(0., .10, z) * pow(1. - z, 1.6) * (exp(-pow((x - .13) / (.05 + z * .16), 2.)) + .3 * exp(-x * x * 33.)); gl_FragColor = vec4(vec3(1., .88, .66) * a * smoothstep(.5, .3, x) * k * .75, 1.); }';
const VERT_HALO =
  'attribute vec4 aL; varying vec2 u; varying vec3 c; varying float f; void main() { vec4 p = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.); vec3 ha = normalize((modelViewMatrix * instanceMatrix * vec4(0., 0., 1., 0.)).xyz); f = clamp(dot(ha, normalize(-p.xyz)) * 1.4 + .1, 0., 1.); u = uv - .5; p.xy += u * aL.w * (1. - p.z * .012); p.xyz += normalize(-p.xyz) * .25; c = aL.rgb; gl_Position = projectionMatrix * p; }';
const FRAG_HALO =
  'uniform float k; varying vec2 u; varying vec3 c; varying float f; void main() { float r = length(u) * 2.; float a = pow(max(0., 1. - r), 3.) + .8 * pow(max(0., 1. - r * 3.), 2.); gl_FragColor = vec4(c * a * f * k, 1.); }';
const LIB = { patrullero: 1, ambulancia: 2, colectivo: 3, barco: 5, avion: 6 };
const MAX_VACAS = 60;
// la vaca: largo del paso y parte del paso en que cada pata está apoyada
const ZANCADA_VACA = 0.95,
  APOYO_VACA = 0.68;

// una pieza repetida, con color y estado por vehículo
function creaPiezaPintada(THREE, grupo, geo, mat, maximo) {
  const malla = pieza(THREE, geo, mat, null, maximo),
    colores = new THREE.InstancedBufferAttribute(new Float32Array(maximo * 4), 4),
    estados = new THREE.InstancedBufferAttribute(new Float32Array(maximo * 4), 4),
    cierraBase = malla.cierra;
  malla.castShadow = true;
  malla.onBeforeShadow = () => {
    malla.count = malla.ns;
  };
  malla.onAfterShadow = () => {
    malla.count = malla.n;
  };
  colores.setUsage(THREE.DynamicDrawUsage);
  estados.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aCol', colores);
  geo.setAttribute('aEst', estados);
  malla.mete = (matriz, ficha) => {
    if (malla.ns >= maximo) return;
    const puesto = malla.ns;
    malla.suma(matriz.elements, 0);
    colores.array.set(ficha.col, puesto * 4);
    estados.array.set(ficha.est, puesto * 4);
  };
  malla.cierra = () => {
    cierraBase();
    if (malla.ns)
      for (const atributo of [colores, estados]) {
        atributo.clearUpdateRanges();
        atributo.addUpdateRange(0, malla.ns * 4);
        atributo.needsUpdate = true;
      }
  };
  grupo.add(malla);
  return malla;
}

// la geometría de una pieza; si no hay una para ese nivel de detalle, la del anterior
function buscaGeometria(geometrias, nombre, nivel) {
  for (let i = nivel; i >= 0; i--) if (geometrias[nombre + '_' + i]) return geometrias[nombre + '_' + i];
}

// comparte los datos pero no los atributos por instancia
function clonaGeometria(THREE, geometria) {
  const copia = new THREE.BufferGeometry();
  for (const atributo in geometria.attributes) copia.setAttribute(atributo, geometria.attributes[atributo]);
  copia.setIndex(geometria.index);
  return copia;
}

// cada carrocería en tres niveles de detalle, con su hoja pintada
function armaCarrocerias(flota, geometrias) {
  const { THREE, grupo, comunes, max, piezas } = flota;
  for (const tipo in TIPOS) {
    if (tipo === 'vaca') continue;
    const modelo = TIPOS[tipo],
      grande = tipo === 'barco' || tipo === 'avion',
      hojaAuto = grande ? null : hoja(THREE, tipo),
      mats = [0, 1].map(k => material(THREE, comunes, hojaAuto, LIB[tipo] || 0, k));
    piezas[tipo] = [0, 1, 2].map(nivel => {
      const copia = clonaGeometria(THREE, buscaGeometria(geometrias, modelo.g, nivel));
      const geo = modelo.esc ? copia.scale(modelo.esc, modelo.esc, modelo.esc) : copia;
      return creaPiezaPintada(THREE, grupo, geo, mats[nivel ? 1 : 0], grande ? 12 : max);
    });
  }
}

// ruedas, chasis, cargas y barra de luces
function armaAccesorios(flota, geometrias, liso) {
  const { THREE, grupo, max, piezas } = flota;
  for (const nombre of ['rueda', 'ruedac', 'ruedat', 'chasis', 'caja', 'tolva', 'cisterna', 'barral'])
    piezas[nombre] = [0, 1, 2].map(nivel => {
      const geo = clonaGeometria(THREE, buscaGeometria(geometrias, nombre, nivel)),
        maximo = nombre === 'ruedac' ? max * 6 : nombre.startsWith('rueda') ? max * 4 : max;
      return creaPiezaPintada(THREE, grupo, geo, liso[nivel ? 1 : 0], maximo);
    });
}

function armaVacas(flota, geometrias) {
  const { THREE, grupo, texHuesos } = flota,
    extra = { pinta: PINTA_V, clave: 'vaca' },
    mats = [armaMaterial(THREE, texHuesos, extra, 1), armaMaterial(THREE, texHuesos, extra, 0)],
    sombra = armaSombra(THREE, texHuesos, extra);
  flota.piezas.vaca = [0, 1, 2].map(nivel => {
    const malla = pieza(THREE, geometrias['vaca_' + nivel], mats[nivel ? 1 : 0], sombra, MAX_VACAS);
    grupo.add(malla);
    return malla;
  });
}

function armaPiezas(flota, gltf) {
  const { THREE, comunes } = flota,
    geometrias = {};
  gltf.scene.traverse(o => {
    if (o.isMesh) geometrias[o.name] = o.geometry;
  });
  flota.piezas = {};
  const liso = [0, 1].map(k => material(THREE, comunes, null, 0, k));
  armaCarrocerias(flota, geometrias);
  armaAccesorios(flota, geometrias, liso);
  flota.huesos = gltf.scene.userData.vaca || gltf.parser.json.scenes[0].extras.vaca;
  armaVacas(flota, geometrias);
}

// ───── sombra de contacto, luz de los faros en el piso y resplandor de cada lámpara ─────
function creaMaterialPiso(THREE, opciones) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
    uniforms: { k: { value: 0 } },
    vertexShader: VERT_PISO,
    ...opciones
  });
}

// sombra de contacto, luz de los faros en el piso y resplandor de cada lámpara
function creaPlanos(THREE, grupo, geometria, material, maximo, orden) {
  const malla = new THREE.InstancedMesh(geometria.clone(), material, maximo);
  malla.frustumCulled = false;
  malla.count = 0;
  malla.visible = false;
  malla.raycast = () => {};
  malla.renderOrder = orden;
  malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  grupo.add(malla);
  return malla;
}

function creaLuces(THREE, grupo, max) {
  const plano = new THREE.PlaneGeometry(1, 1);
  const mSo = creaMaterialPiso(THREE, {
      vertexShader: VERT_PISO.replace('varying vec2 u;', 'varying vec2 u; varying float w;').replace(
        'u = uv - .5;',
        'u = uv - .5; w = length(instanceMatrix[1].xyz);'
      ),
      fragmentShader: FRAG_SOMBRA
    }),
    mLu = creaMaterialPiso(THREE, { blending: THREE.AdditiveBlending, fragmentShader: FRAG_FARO });
  const mHa = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { k: { value: 0 } },
    vertexShader: VERT_HALO,
    fragmentShader: FRAG_HALO
  });
  const iSo = creaPlanos(THREE, grupo, plano, mSo, max, 1),
    iLu = creaPlanos(THREE, grupo, plano, mLu, max, 2),
    iHa = creaPlanos(THREE, grupo, plano, mHa, max * 4, 3),
    datosHalo = new THREE.InstancedBufferAttribute(new Float32Array(max * 16), 4);
  iHa.geometry.setAttribute('aL', datosHalo);
  return { iSo, iLu, iHa, datosHalo, mLu, mHa };
}

// ───── la lista de cada cuadro ─────
function pintaFicha(THREE, ficha, pedido) {
  const modelo = TIPOS[ficha.tipo],
    carga = new THREE.Color(pedido.colorCarga || (ficha.tipo === 'avion' ? '#28466b' : ficha.tipo === 'barco' ? '#8f5a34' : '#cfd0cc'));
  ficha.cc = pedido.color;
  ficha.k2 = pedido.colorCarga;
  ficha.est[3] = Math.round(carga.r * 255) * 65536 + Math.round(carga.g * 255) * 256 + Math.round(carga.b * 255);
  ficha.col = [
    ...lineal(
      THREE,
      modelo.c ||
        pedido.color ||
        (ficha.tipo === 'camion'
          ? ['#e4e3de', '#c9ccd0', '#7d2b27', '#33485f'][ficha.s % 4]
          : { tractor: '#2f5f34', barco: '#22334a', colectivo: '#b5532a' }[ficha.tipo] ||
            COLORES[Math.floor(azar(ficha.s + 2) * COLORES.length)])
    ),
    0
  ];
}

function escribeColor(datos, desde, i, color, extra) {
  datos[desde + i * 4] = color[0];
  datos[desde + i * 4 + 1] = color[1];
  datos[desde + i * 4 + 2] = color[2];
  datos[desde + i * 4 + 3] = extra;
}

// el color de fondo y el de las manchas de cada vaca
function pintaPelaje({ THREE, datos }, ficha) {
  const desde = (ficha.fila * 80 + 69) * 4,
    sorteo = azar(ficha.s + 5);
  if (sorteo < 0.4) {
    escribeColor(datos, desde, 0, lineal(THREE, '#2a2523'), azar(ficha.s));
    escribeColor(datos, desde, 1, lineal(THREE, '#d6cfbf'), mix(0.05, 0.5, azar(ficha.s + 1)));
  } else if (sorteo < 0.7) {
    escribeColor(datos, desde, 0, lineal(THREE, '#7a4228'), azar(ficha.s));
    escribeColor(datos, desde, 1, lineal(THREE, '#d3c8b2'), 1);
  } else {
    escribeColor(datos, desde, 0, lineal(THREE, sorteo < 0.82 ? '#241f1c' : sorteo < 0.92 ? '#8a5a36' : '#b08c5e'), azar(ficha.s));
    escribeColor(datos, desde, 1, [0, 0, 0], 9);
  }
}

function creaFicha(flota, pedido) {
  const semilla =
    typeof pedido.id === 'number' ? pedido.id + 1 : [...String(pedido.id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const ficha = {
    id: pedido.id,
    s: semilla,
    tipo: elige(pedido.tipo, semilla),
    ux: pedido.x,
    uz: pedido.z,
    vel: 0,
    ac: 0,
    giro: 0,
    rod: 0,
    rum: pedido.rumbo || 0,
    est: [0, 0, azar(semilla), 0],
    fase: azar(semilla),
    cc: null
  };
  if (ficha.tipo === 'vaca') {
    ficha.fila = flota.filas.pop();
    pintaPelaje(flota, ficha);
  }
  return ficha;
}

function anotaPedidos(flota, lista) {
  const { fichas, filas } = flota;
  flota.orden++;
  for (const pedido of lista) {
    let ficha = fichas.get(pedido.id);
    if (!ficha) {
      if (pedido.tipo === 'vaca' && !filas.length) continue;
      ficha = creaFicha(flota, pedido);
      fichas.set(pedido.id, ficha);
    }
    ficha.o = flota.orden;
    ficha.r = pedido;
    if (ficha.cc !== pedido.color || ficha.k2 !== pedido.colorCarga) pintaFicha(flota.THREE, ficha, pedido);
  }
  for (const [id, ficha] of fichas)
    if (ficha.o !== flota.orden) {
      if (ficha.fila !== undefined) filas.push(ficha.fila);
      fichas.delete(id);
    }
}

// ───── la vaca: cada pata apoyada retrocede lo mismo que avanza el cuerpo ─────
function creaGiro({ THREE, giros }, y, x, z = 0) {
  return new THREE.Matrix4().makeRotationFromEuler(giros.set(x, y, z));
}

function escribeHueso({ huesos, datos }, ficha, i, matriz) {
  const reposo = huesos.rest[i],
    elementos = matriz.elements,
    desde = (ficha.fila * 80 + i * 3) * 4;
  for (let fila = 0; fila < 3; fila++) {
    const x = elementos[fila],
      y = elementos[4 + fila],
      z = elementos[8 + fila];
    datos[desde + fila * 4] = x;
    datos[desde + fila * 4 + 1] = y;
    datos[desde + fila * 4 + 2] = z;
    datos[desde + fila * 4 + 3] = elementos[12 + fila] - x * reposo[0] - y * reposo[1] - z * reposo[2];
  }
}

// dónde queda la articulación j cuando el hueso i lleva esa matriz
function uneHuesos({ THREE, huesos }, matriz, i, j) {
  const reposo = huesos.rest;
  return new THREE.Vector3(reposo[j][0] - reposo[i][0], reposo[j][1] - reposo[i][1], reposo[j][2] - reposo[i][2]).applyMatrix4(matriz);
}

// lomo, pecho, cuello, cabeza y cola; devuelve las matrices de las que cuelgan las patas
function poseaTroncoVaca(flota, ficha, tiempo) {
  const THREE = flota.THREE,
    reposo = flota.huesos.rest,
    pasta = ficha.pa,
    fase = 2 * MEDIA_VUELTA * ficha.fase,
    andando = ficha.and;
  const cuerpo = new THREE.Matrix4()
      .makeRotationZ(Math.sin(fase) * 0.02 * andando)
      .setPosition(reposo[0][0], reposo[0][1] + Math.sin(fase * 2) * 0.008 * andando, reposo[0][2]),
    pecho = new THREE.Matrix4().makeRotationZ(Math.sin(fase + 1.6) * 0.025 * andando).setPosition(uneHuesos(flota, cuerpo, 0, 1)),
    cuello = creaGiro(
      flota,
      Math.sin(tiempo * 0.4) * 0.1 * (1 - pasta) + Math.sin(tiempo * 0.7) * 0.16 * pasta,
      pasta * 1.02 + andando * (0.1 + Math.sin(fase * 2) * 0.035)
    ).setPosition(uneHuesos(flota, pecho, 1, 2)),
    cabeza = creaGiro(
      flota,
      Math.sin(tiempo * 0.33) * 0.14 * (1 - pasta),
      pasta * 0.7 + Math.sin(tiempo * 5) * 0.035 * pasta - 0.05
    ).setPosition(uneHuesos(flota, cuello, 2, 3));
  escribeHueso(flota, ficha, 0, cuerpo);
  escribeHueso(flota, ficha, 1, pecho);
  escribeHueso(flota, ficha, 2, cuello);
  escribeHueso(flota, ficha, 3, cabeza);
  const cola = creaGiro(flota, 0, 0.04, Math.sin(tiempo * 1.4 + Math.sin(tiempo * 0.3) * 3) * 0.28);
  escribeHueso(flota, ficha, 12, cola.setPosition(uneHuesos(flota, cuerpo, 0, 12)));
  return { cuerpo, pecho };
}

// i: pata, i + 1: caña. sentido: hacia dónde dobla (1 las manos, -1 las patas de atrás)
function poseaPata(flota, ficha, i, desfase, sentido, madre, huesoMadre) {
  const THREE = flota.THREE,
    reposo = flota.huesos.rest,
    andando = ficha.and,
    j = i + 1,
    parte = (ficha.fase + desfase) % 1;
  let adelante,
    alzada = 0;
  if (parte < APOYO_VACA) adelante = ZANCADA_VACA * (APOYO_VACA / 2 - parte);
  else {
    const vuelo = (parte - APOYO_VACA) / (1 - APOYO_VACA);
    adelante = mix((-ZANCADA_VACA * APOYO_VACA) / 2, (ZANCADA_VACA * APOYO_VACA) / 2, suave(0, 1, vuelo));
    alzada = Math.sin(MEDIA_VUELTA * vuelo) * 0.1 * andando;
  }
  adelante *= andando;
  const cadera = uneHuesos(flota, madre, huesoMadre, i),
    muslo = [reposo[j][1] - reposo[i][1], reposo[j][2] - reposo[i][2]],
    canilla = [0.09 - reposo[j][1], (sentido > 0 ? 0.5 : -0.7) - reposo[j][2]],
    largoMuslo = Math.hypot(...muslo),
    largoCanilla = Math.hypot(...canilla),
    haciaY = 0.09 + alzada - cadera.y,
    haciaZ = (sentido > 0 ? 0.5 : -0.7) + adelante - cadera.z,
    alcance = Math.min(Math.hypot(haciaY, haciaZ), (largoMuslo + largoCanilla) * 0.9995),
    angulo =
      Math.atan2(haciaZ, -haciaY) +
      sentido *
        Math.acos(acota((largoMuslo * largoMuslo + alcance * alcance - largoCanilla * largoCanilla) / (2 * largoMuslo * alcance), -1, 1)),
    pata = new THREE.Matrix4().makeRotationX(Math.atan2(muslo[1], -muslo[0]) - angulo).setPosition(cadera);
  escribeHueso(flota, ficha, i, pata);
  const rodilla = uneHuesos(flota, pata, i, j);
  escribeHueso(
    flota,
    ficha,
    j,
    new THREE.Matrix4()
      .makeRotationX(Math.atan2(canilla[1], -canilla[0]) - Math.atan2(cadera.z + haciaZ - rodilla.z, rodilla.y - cadera.y - haciaY))
      .setPosition(rodilla)
  );
}

function mueveVaca(flota, ficha, segundos, dist) {
  const tiempo = flota.reloj + (ficha.s % 97),
    and = ficha.vel > 0.05;
  ficha.and = mix(ficha.and || 0, and ? 1 : 0, 1 - Math.exp(-segundos * 5));
  ficha.fase = (ficha.fase + dist / ZANCADA_VACA) % 1;
  const ciclo = Math.sin(tiempo * 0.11 + ficha.s) + (ficha.r.pose === 'pasta' ? 2 : ficha.r.pose === 'parada' ? -2 : 0);
  ficha.pa = mix(ficha.pa || 0, and ? 0 : suave(-0.1, 0.3, ciclo), 1 - Math.exp(-segundos * 1.6));
  const { cuerpo, pecho } = poseaTroncoVaca(flota, ficha, tiempo);
  for (const [i, desfase, sentido, madre, huesoMadre] of [
    [4, 0.25, 1, pecho, 1],
    [6, 0.75, 1, pecho, 1],
    [8, 0, -1, cuerpo, 0],
    [10, 0.5, -1, cuerpo, 0]
  ])
    poseaPata(flota, ficha, i, desfase, sentido, madre, huesoMadre);
}

// ───── cada cuadro ─────
// de lo que se movió salen el rumbo, la velocidad, el volante y el giro de las ruedas; devuelve cuánto avanzó
function sigueAndar(ficha, segundos) {
  const pedido = ficha.r,
    modelo = TIPOS[ficha.tipo];
  let pasoX = pedido.x - ficha.ux,
    pasoZ = pedido.z - ficha.uz;
  const sal = Math.hypot(pasoX, pasoZ) > 6;
  if (sal) pasoX = pasoZ = 0;
  ficha.ux = pedido.x;
  ficha.uz = pedido.z;
  const paso = Math.hypot(pasoX, pasoZ);
  let doblo =
    (((pedido.rumbo === undefined ? ficha.rum : pedido.rumbo) - ficha.rum + MEDIA_VUELTA * 5) % (2 * MEDIA_VUELTA)) - MEDIA_VUELTA;
  if (ficha.tipo === 'vaca') doblo *= 1 - Math.exp(-segundos * 4);
  else if (!sal && modelo.e) doblo *= 1 - Math.exp(-segundos * 10);
  ficha.rum += doblo;
  const sig = pasoX * Math.cos(ficha.rum) + pasoZ * Math.sin(ficha.rum) < 0 ? -1 : 1,
    velAntes = ficha.vel;
  if (segundos > 0) ficha.vel = mix(ficha.vel, (paso / segundos) * sig, 1 - Math.exp(-segundos * 8));
  ficha.ac = mix(ficha.ac, segundos > 0 && !sal ? acota((ficha.vel - velAntes) / segundos, -5, 4) : 0, 1 - Math.exp(-segundos * 5));
  if (modelo.e && paso > 0.002)
    ficha.giro = mix(
      ficha.giro,
      acota(Math.atan(((modelo.e[0] - modelo.e[1]) * doblo) / paso) * sig, -0.62, 0.62),
      1 - Math.exp(-segundos * 9)
    );
  if (modelo.r) ficha.rod = (ficha.rod + (paso * sig) / modelo.r) % (2 * MEDIA_VUELTA);
  return paso;
}

function apuntaCamara(flota, cam) {
  flota.lente = 1e9;
  flota.ojo = null;
  if (!cam) return;
  cam.updateMatrixWorld();
  flota.campo.setFromProjectionMatrix(flota.matrizRueda.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  flota.lente = (1 / Math.tan(((cam.fov || 45) * MEDIA_VUELTA) / 360)) * (cam.zoom || 1);
  flota.ojo = cam.matrixWorld.elements;
}

// el nivel de detalle según cuánto se ve de grande, o -1 si no hace falta ni para la sombra. Anota en flota.seVe si está a la vista
function eligeNivel(flota, ficha, cam) {
  const { esfera, campo, ojo } = flota,
    pedido = ficha.r,
    modelo = TIPOS[ficha.tipo],
    y = pedido.y || 0;
  const lejania = ojo ? Math.hypot(pedido.x - ojo[12], y + 1 - ojo[13], pedido.z - ojo[14]) : 10,
    tamaño = (flota.lente * (modelo.m[0] / 4.4)) / Math.max(0.5, lejania),
    radio = modelo.m[0] * 0.62;
  esfera.center.set(pedido.x, y + modelo.m[2] / 2, pedido.z);
  esfera.radius = radio;
  flota.seVe = !cam || campo.intersectsSphere(esfera);
  if (!flota.seVe) {
    esfera.radius = radio + 9;
    if (lejania > flota.sombra || !campo.intersectsSphere(esfera)) return -1;
  }
  return tamaño > 0.1 ? 0 : tamaño > 0.026 ? 1 : 2;
}

function ubicaMatriz(flota, ficha) {
  const { matriz, giros, reloj } = flota,
    pedido = ficha.r;
  matriz.compose(
    flota.posicion.set(pedido.x, pedido.y || 0, pedido.z),
    flota.cuaterno.setFromEuler(giros.set(-(pedido.cabeceo || 0), MEDIA_VUELTA / 2 - ficha.rum, pedido.alabeo || 0)),
    flota.escalaUno
  );
  // el barco se mece
  if (ficha.tipo === 'barco')
    matriz.multiply(
      flota.matrizCaja.makeRotationFromEuler(giros.set(Math.sin(reloj * 0.5 + ficha.s) * 0.004, 0, Math.sin(reloj * 0.62 + ficha.s) * 0.01))
    );
}

// la sombra de contacto: `perfil` dice cuánto se aplana y cuánto se corre
function ponSombra(flota, ancho, largo, perfil) {
  if (flota.sombras >= flota.max) return;
  flota.matrizAux
    .makeScale(ancho, perfil.alto, largo)
    .setPosition(0, 0.02, perfil.z)
    .premultiply(flota.matriz)
    .toArray(flota.iSo.instanceMatrix.array, flota.sombras++ * 16);
}
const SOMBRA_VACA = { alto: 0.42, z: -0.1 },
  SOMBRA_AUTO = { alto: 1, z: 0 };

// las vacas fuera de la vista solo dan sombra: se anotan aparte para ir al final de la lista
function ponVaca(flota, ficha, nivel) {
  const malla = flota.piezas.vaca[nivel];
  if (!flota.seVe) {
    flota.fuera.push([malla, flota.matriz.clone(), ficha, 1]);
    return;
  }
  malla.suma(flota.matriz.elements, ficha.fila);
  ponSombra(flota, 1.1, 2.4, SOMBRA_VACA);
}

// freno, guiño y sirena: lo que se pide, o lo que se deduce del andar
function prendeSeñales(flota, ficha) {
  const pedido = ficha.r,
    modelo = TIPOS[ficha.tipo];
  ficha.est[0] =
    pedido.freno !== undefined
      ? +pedido.freno
      : ficha.ac < -0.6 || (modelo.e && Math.abs(ficha.vel) < 0.05 && flota.noche > 0.3 && !pedido.apagado)
        ? 1
        : 0;
  ficha.est[1] = pedido.guino !== undefined ? pedido.guino : Math.abs(ficha.giro) > 0.16 ? Math.sign(-ficha.giro) : 0;
  ficha.col[3] = pedido.sirena ? 1 : 0;
}

function agregaPieza(flota, ficha, malla, matriz) {
  if (flota.seVe) malla.mete(matriz, ficha);
  else flota.fuera.push([malla, matriz.clone(), ficha]);
}

function ponCarroceria(flota, ficha, nivel) {
  const { piezas, matriz, matrizCaja, giros } = flota,
    modelo = TIPOS[ficha.tipo];
  // la caja cabecea al frenar y se inclina en las curvas; el chasis y las ruedas no
  if (modelo.e)
    matrizCaja
      .makeRotationFromEuler(giros.set(acota(ficha.ac * -0.008, -0.03, 0.035), 0, acota(ficha.giro * ficha.vel * 0.012, -0.035, 0.035)))
      .premultiply(matriz);
  else matrizCaja.copy(matriz);
  agregaPieza(flota, ficha, piezas[ficha.tipo][nivel], matrizCaja);
  if (ficha.tipo === 'camion') {
    const carga = ['tolva', 'cisterna'].includes(ficha.r.carga) ? ficha.r.carga : 'caja';
    agregaPieza(flota, ficha, piezas[carga][nivel], matrizCaja);
    agregaPieza(flota, ficha, piezas.chasis[nivel], matriz);
  }
  if (modelo.b)
    agregaPieza(flota, ficha, piezas.barral[nivel], flota.matrizAux.makeTranslation(0, modelo.b[0], modelo.b[1]).premultiply(matrizCaja));
}

// una rueda del eje anotado en flota.eje, a `x` del medio; `vuelta` la da vuelta (la de adentro de las dobles)
function ponRueda(flota, ficha, lado, x, vuelta) {
  const { matrizRueda, matrizAux, eje } = flota,
    haciaAfuera = lado < 0 !== !!vuelta;
  matrizRueda
    .makeRotationY(eje.volante + (haciaAfuera ? MEDIA_VUELTA : 0))
    .multiply(matrizAux.makeRotationX(haciaAfuera ? -eje.rodado : eje.rodado))
    .multiply(matrizAux.makeScale(eje.angosta, eje.grosor, eje.grosor))
    .setPosition(lado * x, eje.radio, eje.z)
    .premultiply(flota.matriz);
  agregaPieza(flota, ficha, eje.malla, matrizRueda);
}

function ponRuedas(flota, ficha, nivel) {
  const modelo = TIPOS[ficha.tipo],
    esTractor = modelo.w === 'ruedat',
    eje = flota.eje;
  eje.malla = flota.piezas[modelo.w || 'rueda'][nivel];
  for (let numero = 0; numero < modelo.e.length; numero++) {
    eje.z = modelo.e[numero];
    eje.radio = esTractor && numero ? 0.82 : modelo.r;
    eje.grosor = eje.radio / (modelo.w === 'ruedac' ? 0.48 : esTractor ? 0.82 : 0.32);
    eje.rodado = (ficha.rod * modelo.r) / eje.radio;
    eje.volante = numero ? 0 : -ficha.giro;
    eje.angosta = esTractor && !numero ? 0.75 : 1;
    for (const lado of [1, -1]) {
      if (modelo.dob && numero) {
        ponRueda(flota, ficha, lado, modelo.t + 0.06, 1);
        if (nivel < 2) ponRueda(flota, ficha, lado, modelo.t - 0.27, 0);
      } else ponRueda(flota, ficha, lado, modelo.t + (esTractor && !numero ? -0.08 : 0), 0);
    }
  }
}

function ponHalo(flota, x, y, z, atras, color, tamaño) {
  if (flota.halos >= flota.max * 4) return;
  flota.matrizAux
    .makeRotationY(atras ? MEDIA_VUELTA : 0)
    .setPosition(x, y, z)
    .premultiply(flota.matriz)
    .toArray(flota.iHa.instanceMatrix.array, flota.halos * 16);
  flota.datosHalo.array.set([...color, tamaño], flota.halos * 4);
  flota.halos++;
}

// la luz en el piso y el resplandor de faros y pilotos
function prendeFaros(flota, ficha) {
  const modelo = TIPOS[ficha.tipo],
    A = modelo.m[1] / 2,
    frente = modelo.m[0] / 2,
    altoFaro = modelo.m[2] > 2.6 || modelo.g === 'camioneta' || modelo.g === 'suv' ? 0.86 : modelo.g === 'furgon' ? 0.95 : 0.69;
  if (flota.luces < flota.max)
    flota.matrizAux
      .makeScale(7, 1, 17)
      .setPosition(0, 0.035, frente + 8.6)
      .premultiply(flota.matriz)
      .toArray(flota.iLu.instanceMatrix.array, flota.luces++ * 16);
  for (const lado of [1, -1]) {
    ponHalo(flota, lado * A * 0.76, altoFaro, frente, 0, [1, 0.9, 0.72], 0.95);
    ponHalo(flota, lado * A * 0.82, modelo.m[2] > 2.6 ? 1.1 : 0.85, -frente, 1, [1, 0.05, 0.03], 0.42 + ficha.est[0] * 0.35);
  }
}

function dibujaFicha(flota, ficha, segundos, cam) {
  const paso = sigueAndar(ficha, segundos),
    nivel = eligeNivel(flota, ficha, cam);
  if (nivel < 0) return;
  ubicaMatriz(flota, ficha);
  if (ficha.tipo === 'vaca') {
    mueveVaca(flota, ficha, segundos, paso);
    ponVaca(flota, ficha, nivel);
    return;
  }
  const modelo = TIPOS[ficha.tipo];
  prendeSeñales(flota, ficha);
  ponCarroceria(flota, ficha, nivel);
  if (modelo.e) ponRuedas(flota, ficha, nivel);
  if (!flota.seVe || !modelo.e) return;
  ponSombra(flota, modelo.m[1] * 1.45, modelo.m[0] * 1.18, SOMBRA_AUTO);
  if (flota.noche > 0.02 && !ficha.r.apagado) prendeFaros(flota, ficha);
}

// primero quedan las que se ven (n) y después se agregan las que solo dan sombra
function cierraCuadro(flota) {
  const { piezas, iSo, iLu, iHa } = flota;
  for (const nombre in piezas) for (const malla of piezas[nombre]) malla.n = malla.ns;
  for (const [malla, matriz, ficha, esVaca] of flota.fuera)
    if (esVaca) malla.suma(matriz.elements, ficha.fila);
    else malla.mete(matriz, ficha);
  for (const nombre in piezas) for (const malla of piezas[nombre]) malla.cierra();
  for (const [malla, cuantos] of [
    [iSo, flota.sombras],
    [iLu, flota.luces],
    [iHa, flota.halos]
  ]) {
    malla.count = cuantos;
    malla.visible = cuantos > 0;
    malla.instanceMatrix.needsUpdate = true;
  }
  flota.datosHalo.needsUpdate = true;
  flota.texHuesos.needsUpdate = true;
}

function dibujaCuadro(flota, segundos, cam) {
  segundos = Math.min(segundos, 0.1);
  flota.reloj += segundos;
  flota.comunes.uT.value = flota.reloj;
  const piezas = flota.piezas;
  if (!piezas) return;
  for (const nombre in piezas) for (const malla of piezas[nombre]) malla.n = malla.ns = 0;
  apuntaCamara(flota, cam);
  flota.sombras = flota.luces = flota.halos = 0;
  flota.fuera = [];
  for (const ficha of flota.fichas.values()) dibujaFicha(flota, ficha, segundos, cam);
  cierraCuadro(flota);
}

// ───── tocar un vehículo: la caja que ocupa ─────
function creaToque(THREE, fichas) {
  const toca = new THREE.Object3D(),
    choque = new THREE.Vector3(),
    inversa = new THREE.Matrix4(),
    rayo = new THREE.Ray(),
    cajaRayo = new THREE.Box3();
  toca.name = 'tocar vehiculos';
  toca.raycast = (rayoCamara, lista) => {
    for (const ficha of fichas.values()) {
      const medida = TIPOS[ficha.tipo].m,
        matriz = new THREE.Matrix4().makeRotationY(MEDIA_VUELTA / 2 - ficha.rum).setPosition(ficha.r.x, ficha.r.y || 0, ficha.r.z);
      rayo.copy(rayoCamara.ray).applyMatrix4(inversa.copy(matriz).invert());
      cajaRayo.min.set(-medida[1] / 2, 0, -medida[0] / 2);
      cajaRayo.max.set(medida[1] / 2, medida[2], medida[0] / 2);
      if (rayo.intersectBox(cajaRayo, choque)) {
        choque.applyMatrix4(matriz);
        const distancia = rayoCamara.ray.origin.distanceTo(choque);
        if (distancia >= rayoCamara.near && distancia <= rayoCamara.far)
          lista.push({ distance: distancia, point: choque.clone(), object: toca, vehiculo: ficha.id });
      }
    }
  };
  return toca;
}

function buscaVehiculo(choques) {
  if (Array.isArray(choques)) choques = choques.find(x => x.vehiculo !== undefined);
  return choques && choques.vehiculo !== undefined ? choques.vehiculo : null;
}

// las matrices y demás que se reusan en cada cuadro
function creaAuxiliares(THREE) {
  return {
    matriz: new THREE.Matrix4(),
    matrizAux: new THREE.Matrix4(),
    matrizCaja: new THREE.Matrix4(),
    matrizRueda: new THREE.Matrix4(),
    campo: new THREE.Frustum(),
    esfera: new THREE.Sphere(),
    giros: new THREE.Euler(0, 0, 0, 'YXZ'),
    cuaterno: new THREE.Quaternion(),
    posicion: new THREE.Vector3(),
    escalaUno: new THREE.Vector3(1, 1, 1),
    eje: { malla: null, z: 0, radio: 0, grosor: 0, rodado: 0, volante: 0, angosta: 1 }
  };
}

export function vehiculos(THREE, { max = 100, sombra = 90, ruta = new URL('./modelos/vehiculos.glb', import.meta.url).href } = {}) {
  const grupo = new THREE.Group();
  grupo.name = 'vehiculos';
  const comunes = { uNoche: { value: 0 }, uT: { value: 0 } },
    fichas = new Map(),
    datos = new Float32Array(80 * MAX_VACAS * 4),
    texHuesos = new THREE.DataTexture(datos, 80, MAX_VACAS, THREE.RGBAFormat, THREE.FloatType),
    filas = Array.from({ length: MAX_VACAS }, (_, i) => MAX_VACAS - 1 - i),
    flota = { THREE, max, sombra, grupo, comunes, fichas, datos, texHuesos, filas, ...creaAuxiliares(THREE) };
  Object.assign(flota, { piezas: null, huesos: null, reloj: 0, noche: 0, orden: 0 });
  const listo = new GLTFLoader().loadAsync(ruta).then(gltf => {
    armaPiezas(flota, gltf);
    return api;
  });
  Object.assign(flota, creaLuces(THREE, grupo, max));
  grupo.add(creaToque(THREE, fichas));
  const api = {
    grupo,
    pon: lista => anotaPedidos(flota, lista),
    cuadro: (segundos, cam) => dibujaCuadro(flota, segundos, cam),
    de: buscaVehiculo,
    listo,
    noche: x => {
      flota.noche = x;
      comunes.uNoche.value = x;
      flota.mLu.uniforms.k.value = x;
      flota.mHa.uniforms.k.value = x;
    },
    medidas: { ...Object.fromEntries(Object.entries(TIPOS).map(([t, d]) => [t, d.m])), auto: [4.46, 1.84, 1.66] }
  };
  return api;
}

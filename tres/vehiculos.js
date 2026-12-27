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
import { azar, armaMaterial, armaSombra, pieza, lineal } from './gente.js';
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  suave = (a, b, x) => {
    x = cl((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  },
  PI = Math.PI;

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
const elige = (t, s) => (t === 'auto' || !TIPOS[t] ? ['sedan', 'compacto', 'suv', 'compacto', 'sedan'][Math.floor(azar(s + 31) * 5)] : t);

// ───── lo que va pintado sobre la chapa: vidrios, juntas de puertas, luces y plásticos ─────
// Cuatro vistas en una misma hoja. Rojo: sombra de las juntas; verde: vidrio; azul: luz; alfa: plástico negro. S: píxeles por metro
const N = 1024,
  BASE = { sedan: 0.99, compacto: 1.02, suv: 1.13, camioneta: 1.16, furgon: 1.3 }; // altura donde nace el parabrisas
const AU = {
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
const yp_ = t => BASE[TIPOS[t].g];
function hoja(T, tipo) {
  const [L, A, H] = TIPOS[tipo].m,
    S = Math.min(1016 / (L + 0.06), 340 / H, 360 / A),
    SF = Math.min(505 / (A + 0.04), (N - S * H - S * A - 24) / H),
    Y1 = 14 + H * S + A * S;
  const lienzos = [0, 1, 2, 3].map(i => {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = i ? '#000' : '#fff';
    g.fillRect(0, 0, N, N);
    g.lineJoin = g.lineCap = 'round';
    return g;
  });
  const VI = {
    lado: { x: z => 4 + (L / 2 + 0.03 - z) * S, y: y => 2 + (H - y) * S, s: S, r: [0, 0, N, 4 + H * S] },
    arriba: { x: z => 4 + (L / 2 + 0.03 - z) * S, y: x => 6 + H * S + (x + A / 2) * S, s: S, r: [0, 5 + H * S, N, A * S + 4] },
    frente: { x: x => 2 + (x + A / 2 + 0.02) * SF, y: y => Y1 + (H - y) * SF, s: SF, r: [0, Y1 - 2, N / 2, N] },
    atras: { x: x => N / 2 + 2 + (x + A / 2 + 0.02) * SF, y: y => Y1 + (H - y) * SF, s: SF, r: [N / 2, Y1 - 2, N / 2, N] }
  };
  const en = (v, k, f) => {
    const g = lienzos[k],
      q = VI[v];
    g.save();
    g.beginPath();
    g.rect(...q.r);
    g.clip();
    f(g, q);
    g.restore();
  };
  const vista = (v, m, [a, b]) => {
    const q = VI[v];
    return v === 'arriba' ? [q.x(a), q.y(b * m)] : v === 'lado' ? [q.x(a), q.y(b)] : [q.x(a * m), q.y(b)];
  };
  const forma = (v, k, p, { r = 0.03, op = 1, esp = 0, negro = 0 } = {}) => {
    for (const m of esp ? [1, -1] : [1])
      en(v, k, (g, q) => {
        const P = p.map(c => vista(v, m, c)),
          n = P.length;
        g.fillStyle = negro ? `rgba(0,0,0,${op})` : `rgba(255,255,255,${op})`;
        g.beginPath();
        for (let i = 0; i < n; i++) {
          const a = P[(i + n - 1) % n],
            b = P[i],
            c = P[(i + 1) % n],
            l1 = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
            l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1,
            d = Math.min(r * q.s, l1 * 0.45, l2 * 0.45);
          const x = b[0] + ((a[0] - b[0]) / l1) * d,
            y = b[1] + ((a[1] - b[1]) / l1) * d;
          if (i) g.lineTo(x, y);
          else g.moveTo(x, y);
          g.quadraticCurveTo(b[0], b[1], b[0] + ((c[0] - b[0]) / l2) * d, b[1] + ((c[1] - b[1]) / l2) * d);
        }
        g.closePath();
        g.fill();
      });
  };
  const raya = (v, p, { k = 0, a = 0.01, op = 0.85, esp = 0, col } = {}) => {
    for (const m of esp ? [1, -1] : [1])
      en(v, k, (g, q) => {
        g.strokeStyle = col || (k ? `rgba(255,255,255,${op})` : `rgba(0,0,0,${op})`);
        g.lineWidth = Math.max(1.1, a * q.s);
        g.beginPath();
        p.forEach((c, i) => {
          const [x, y] = vista(v, m, c);
          if (i) g.lineTo(x, y);
          else g.moveTo(x, y);
        });
        g.stroke();
      });
  };
  const agranda = (p, d) => {
    const xs = p.map(q => q[0]),
      ys = p.map(q => q[1]),
      cx = (Math.min(...xs) + Math.max(...xs)) / 2,
      cy = (Math.min(...ys) + Math.max(...ys)) / 2,
      w = Math.max(...xs) - cx,
      h = Math.max(...ys) - cy;
    return p.map(q => [cx + (q[0] - cx) * (1 + d / w), cy + (q[1] - cy) * (1 + d / h)]);
  };
  const vid = (v, p, o) => {
    forma(v, 3, agranda(p, 0.022), { r: 0.05, ...o });
    forma(v, 1, p, { r: 0.04, ...o });
  };
  const rect = (a, b, c, d) => [
      [a, b],
      [c, b],
      [c, d],
      [a, d]
    ],
    arco = (z, y, r, a, b, n = 20) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = mix(a, b, i / n);
        return [z + Math.cos(t) * r, y + Math.sin(t) * r];
      }),
    cierra = p => [...p, p[0]];
  const texto = (v, t, a, b, alto, k = 0) =>
    en(v, k, (g, q) => {
      g.fillStyle = k ? '#fff' : '#101010';
      g.font = `700 ${alto * q.s}px "Arial Narrow", Arial, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(t, q.x(a), q.y(b));
    });
  const patente = (v, y) => {
    forma(v, 3, rect(-0.27, y - 0.075, 0.27, y + 0.075), { r: 0.02 });
    forma(v, 3, rect(-0.255, y - 0.06, 0.255, y + 0.06), { r: 0.015, negro: 1 });
    for (const c of [1, 2]) forma(v, c, rect(-0.255, y - 0.06, 0.255, y + 0.06), { r: 0.015 });
    for (let i = 0; i < 6; i++)
      if (i !== 3)
        raya(
          v,
          [
            [-0.19 + i * 0.075, y - 0.03],
            [-0.19 + i * 0.075, y + 0.03]
          ],
          { a: 0.028, op: 0.8 }
        );
  };
  const k = AU[TIPOS[tipo].g];
  if (k) {
    const zo = k.zoc || 0.3,
      med = A / 2,
      [e1, e2] = TIPOS[tipo].e,
      r = TIPOS[tipo].r,
      fur = TIPOS[tipo].g === 'furgon',
      yp = BASE[TIPOS[tipo].g];
    for (const p of k.vl) vid('lado', p);
    for (const p of k.pu) raya('lado', p, { a: 0.009 });
    for (const [z, y] of k.ma) {
      forma('lado', 0, rect(z - 0.1, y - 0.012, z + 0.1, y + 0.026), { r: 0.018, op: 0.35, negro: 1 });
      raya(
        'lado',
        [
          [z - 0.09, y - 0.018],
          [z + 0.09, y - 0.018]
        ],
        { op: 0.6 }
      );
    }
    forma('lado', 3, rect(e1 - r * 1.14, 0, e2 + r * 1.14, zo - 0.03), { r: 0.02 });
    if (k.zoc) for (const e of [e1, e2]) raya('lado', arco(e, r, r * 1.22, -0.3, PI + 0.3), { k: 3, a: 0.075, op: 1 });
    for (const p of [k.ll, k.tl]) {
      forma('lado', 2, p, { r: 0.025 });
      raya('lado', cierra(p), { a: 0.007 });
    }
    raya(
      'lado',
      [
        [L / 2, k.ll[0][1] - 0.06],
        [e1 + r * 1.18, k.ll[0][1] - 0.03]
      ],
      { a: 0.008, op: 0.7 }
    );
    raya(
      'lado',
      [
        [-L / 2, k.tl[0][1] - 0.05],
        [e2 - r * 1.18, k.tl[0][1] - 0.05]
      ],
      { a: 0.008, op: 0.7 }
    );
    if (!fur) {
      const a = e2 - 0.1,
        b = k.tl[0][1] + 0.1;
      raya('lado', cierra(rect(a - 0.07, b - 0.07, a + 0.07, b + 0.07)), { a: 0.006, op: 0.6 });
    }
    // desde arriba
    const [b0, b1] = k.par;
    vid('arriba', [
      [b0[0], -b0[1]],
      [b1[0], -b1[1]],
      [b1[0], b1[1]],
      [b0[0], b0[1]]
    ]);
    if (k.lun) {
      const [c0, c1] = k.lun;
      vid('arriba', [
        [c0[0], -c0[1]],
        [c1[0], -c1[1]],
        [c1[0], c1[1]],
        [c0[0], c0[1]]
      ]);
    }
    raya(
      'arriba',
      [
        [k.fz + 0.1, med * 0.82],
        [k.capo - 0.35, med * 0.8],
        [k.capo, med * 0.62],
        [k.capo + 0.06, 0]
      ],
      { esp: 1 }
    );
    raya(
      'arriba',
      [
        [k.fz + 0.02, -med * 0.8],
        [k.fz + 0.06, 0],
        [k.fz + 0.02, med * 0.8]
      ],
      { k: 3, a: 0.07, op: 1 }
    );
    for (const q of [0.18, -0.26])
      raya(
        'arriba',
        [
          [k.fz + 0.05, q],
          [k.fz - 0.13, q + 0.46]
        ],
        { a: 0.016, op: 0.9, k: 3 }
      );
    if (k.bau)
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
        [b1[0] - 0.05, med * 0.52],
        [-L / 2 + (k.bau ? 1.5 : k.porton ? 1.95 : 0.3), med * 0.5]
      ],
      { esp: 1, a: 0.012, op: 0.35 }
    );
    // de frente
    vid('frente', [
      [-b0[1], yp - 0.05],
      [b0[1], yp - 0.05],
      [b1[1], H - 0.11],
      [-b1[1], H - 0.11]
    ]);
    forma('frente', 2, k.luz, { esp: 1 });
    raya('frente', cierra(k.luz), { esp: 1, a: 0.008 });
    const xl = k.luz[0][0],
      yl = k.luz[0][1],
      ya = k.luz[3][1],
      yb = zo + 0.05;
    forma('frente', 3, [
      [-xl + 0.04, yl - 0.015],
      [xl - 0.04, yl - 0.015],
      [xl - 0.02, ya - 0.01],
      [-xl + 0.02, ya - 0.01]
    ]);
    for (let i = 1; i < 4; i++)
      raya(
        'frente',
        [
          [-xl + 0.07, mix(yl, ya, i / 4)],
          [xl - 0.07, mix(yl, ya, i / 4)]
        ],
        { k: 3, a: 0.006, col: 'rgba(0,0,0,.5)' }
      );
    forma(
      'frente',
      3,
      [
        [-med * 0.62, yb],
        [med * 0.62, yb],
        [med * 0.54, yl - 0.11],
        [-med * 0.54, yl - 0.11]
      ],
      { r: 0.04 }
    );
    forma('frente', 3, rect(med * 0.7, yb + 0.01, med * 0.9, yb + 0.1), { esp: 1 });
    forma('frente', 2, rect(med * 0.75, yb + 0.03, med * 0.85, yb + 0.08), { esp: 1, op: 0.7 });
    raya(
      'frente',
      [
        [-med, yl - 0.07],
        [-xl, yl - 0.05],
        [xl, yl - 0.05],
        [med, yl - 0.07]
      ],
      { a: 0.008, op: 0.7 }
    );
    patente('frente', yl - 0.125);
    forma('frente', 3, rect(-med, 0, med, zo - 0.04), { r: 0.01 });
    // de atrás
    forma('atras', 2, k.tras, { esp: 1 });
    raya('atras', cierra(k.tras), { esp: 1, a: 0.008 });
    if (k.luna) vid('atras', k.luna);
    if (k.luna2) {
      vid('atras', k.luna2);
      raya(
        'atras',
        [
          [0, 2.1],
          [0, 0.5]
        ],
        { a: 0.014 }
      );
    }
    if (k.lun)
      vid('atras', [
        [-0.63, 1.02],
        [0.63, 1.02],
        [0.5, 1.36],
        [-0.5, 1.36]
      ]);
    const yt = k.tras[0][1];
    raya(
      'atras',
      [
        [-med * 0.78, H * 0.93],
        [-med * 0.8, yt + 0.1],
        [-med * 0.74, zo + 0.22],
        [med * 0.74, zo + 0.22],
        [med * 0.8, yt + 0.1],
        [med * 0.78, H * 0.93]
      ],
      { op: 0.8 }
    );
    raya(
      'atras',
      [
        [-med, zo + 0.28],
        [med, zo + 0.28]
      ],
      { a: 0.009, op: 0.6 }
    );
    patente('atras', k.pat);
    forma('atras', 3, [
      [-med * 0.8, 0],
      [med * 0.8, 0],
      [med * 0.72, zo + 0.09],
      [-med * 0.72, zo + 0.09]
    ]);
    if (k.porton) {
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
      forma('atras', 3, rect(-0.1, 0.93, 0.1, 1.0), { r: 0.02 });
    }
    forma('atras', 2, rect(med * 0.66, zo + 0.13, med * 0.66 + 0.14, zo + 0.17), { esp: 1, r: 0.01 });
  }
  if (tipo === 'patrullero') texto('lado', 'POLICÍA', 0.3, 0.735, 0.17);
  if (tipo === 'ambulancia') {
    texto('lado', 'AMBULANCIA', -1.45, 1.52, 0.25);
    texto('atras', 'AMBULANCIA', 0, 2.06, 0.13);
  }
  if (tipo === 'colectivo') {
    for (let i = 0; i < 6; i++) vid('lado', rect(3.55 - i * 1.42 - 1.32, 1.42, 3.55 - i * 1.42, 2.55), { r: 0.07 });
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
      raya('lado', cierra(rect(z - 0.58, 0.42, z + 0.58, 2.62)), { a: 0.02 });
      raya(
        'lado',
        [
          [z, 0.42],
          [z, 2.62]
        ],
        { a: 0.02 }
      );
      vid('lado', rect(z - 0.5, 0.62, z - 0.05, 2.5));
      vid('lado', rect(z + 0.05, 0.62, z + 0.5, 2.5));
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
    forma('lado', 3, rect(-5.5, 0.2, 5.5, 0.42));
    forma('lado', 2, rect(-5.5, 0.95, -5.36, 1.3));
    forma('lado', 2, rect(5.32, 0.82, 5.5, 1.02));
    for (const z of [5.0, 2.2, -0.9, -4.6]) forma('lado', 2, rect(z - 0.05, 0.62, z + 0.05, 0.67), { op: 0.8 });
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
    forma('frente', 3, rect(-0.92, 2.5, 0.92, 2.8), { r: 0.05 });
    texto('frente', '12  CENTRO', 0, 2.645, 0.2, 2);
    forma('frente', 2, rect(0.72, 0.8, 1.1, 1.02), { esp: 1, r: 0.06 });
    forma('frente', 3, rect(-0.55, 0.74, 0.55, 1.0), { r: 0.04 });
    forma('frente', 3, rect(-1.2, 0.2, 1.2, 0.46));
    patente('frente', 0.6);
    raya(
      'frente',
      [
        [-1.2, 0.7],
        [1.2, 0.7]
      ],
      { a: 0.012 }
    );
    for (const q of [-0.45, 0.45])
      raya(
        'frente',
        [
          [q, 1.22],
          [q + 0.5, 1.95]
        ],
        { k: 3, a: 0.03, op: 1 }
      );
    vid('atras', rect(-0.85, 1.75, 0.85, 2.55), { r: 0.1 });
    forma('atras', 2, rect(0.94, 0.9, 1.14, 1.4), { esp: 1, r: 0.04 });
    for (let i = 0; i < 7; i++)
      raya(
        'atras',
        [
          [-0.7, 0.8 + i * 0.09],
          [0.7, 0.8 + i * 0.09]
        ],
        { a: 0.022, op: 0.7 }
      );
    raya('atras', cierra(rect(-0.82, 0.7, 0.82, 1.5)), { a: 0.012 });
    patente('atras', 1.6);
    forma('atras', 3, rect(-1.2, 0.2, 1.2, 0.52), { r: 0.02 });
  }
  if (tipo === 'camion') {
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
      cierra([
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
    forma('lado', 3, rect(2.7, 1.32, 2.95, 1.38), { r: 0.02 });
    forma('lado', 3, rect(2.2, 0, 4.1, 0.56));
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
    forma('lado', 2, rect(3.8, 1.18, 3.88, 1.24));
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
    forma('frente', 3, rect(-0.6, 0.46, 0.6, 0.92), { r: 0.04 });
    patente('frente', 0.62);
    forma('frente', 3, rect(-1.2, 0.3, 1.2, 0.5));
    for (const q of [-0.55, 0, 0.55])
      raya(
        'frente',
        [
          [q, 1.5],
          [q + 0.42, 1.95]
        ],
        { k: 3, a: 0.026, op: 1 }
      );
    for (const q of [-0.7, -0.25, 0.25, 0.7]) forma('frente', 2, rect(q - 0.05, 2.58, q + 0.05, 2.63), { op: 0.7 });
  }
  if (tipo === 'tractor') {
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
    vid('frente', rect(-0.6, 1.58, 0.6, 2.44), { r: 0.06 });
    vid('atras', rect(-0.62, 1.4, 0.62, 2.44), { r: 0.06 });
    forma('frente', 3, rect(-0.27, 0.86, 0.27, 1.32), { r: 0.05 });
    for (let i = 1; i < 6; i++)
      raya(
        'frente',
        [
          [-0.25, 0.86 + i * 0.078],
          [0.25, 0.86 + i * 0.078]
        ],
        { k: 3, col: 'rgba(0,0,0,.6)' }
      );
    forma('frente', 2, rect(0.13, 1.14, 0.25, 1.28), { esp: 1, r: 0.04 });
    forma('atras', 2, rect(0.74, 1.52, 0.88, 1.6), { esp: 1, r: 0.02 });
    raya(
      'lado',
      [
        [1.95, 1.28],
        [0.6, 1.42]
      ],
      { a: 0.012 }
    );
  }
  const D = lienzos.map(g => g.getImageData(0, 0, N, N).data),
    o = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N * 4; i += 4) {
    o[i] = D[0][i];
    o[i + 1] = D[1][i];
    o[i + 2] = D[2][i];
    o[i + 3] = D[3][i];
  }
  const t = new T.DataTexture(o, N, N, T.RGBAFormat);
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return {
    t,
    l: k ? (k.luz[1][1] + k.luz[2][1]) / 2 : { colectivo: 0.91, camion: 0.81 }[tipo] || 1.2,
    S,
    SF,
    L,
    A,
    H,
    Y1,
    C: [
      k ? yp_(tipo) - 0.02 : 99,
      k && k.lun ? yp_(tipo) + 0.01 : 99,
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
function material(T, U, h, lib, lejos) {
  const m = lejos
    ? new T.MeshStandardMaterial({ roughness: 0.4 })
    : new T.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.06 });
  m.side = T.DoubleSide;
  m.shadowSide = T.FrontSide;
  m.customProgramCacheKey = () => 'vehiculo' + (h ? 1 : 0) + lib + (lejos ? 'l' : '');
  m.onBeforeCompile = s => {
    Object.assign(
      s.uniforms,
      U,
      h
        ? {
            tHoja: { value: h.t },
            uM: { value: new T.Vector4(h.L, h.A, h.H, h.S) },
            uF: { value: new T.Vector2(h.SF, h.Y1) },
            uL: { value: new T.Vector2(h.l, h.C[4]) },
            uC: { value: new T.Vector4(...h.C.slice(0, 4)) }
          }
        : {}
    );
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 _dato; attribute vec4 aCol; attribute vec4 aEst;' + DECL)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRe = position; vNr = normal; vDa = _dato; vCol = aCol; vEst = aEst;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
${DECL} uniform float uNoche, uT; ${h ? 'uniform sampler2D tHoja; uniform vec4 uM; uniform vec2 uF; uniform vec4 uC; uniform vec2 uL;' : ''} float asp_, met_, luzp, bar_; vec3 luz_;
float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } vec3 des(float v) { return vec3(floor(v / 65536.), floor(mod(v, 65536.) / 256.), mod(v, 256.)) / 255.; } float ban(float x, float a, float b) { float w = fwidth(x) + 1e-5; return smoothstep(a - w, a + w, x) * (1. - smoothstep(b - w, b + w, x)); }`
      )
      .replace(
        '#include <color_fragment>',
        `
      int zi = int(vDa.x * 255. + .5); luzp = mix(vDa.y, sqrt(vDa.y), .5); vec3 co = vCol.rgb, R = vRe; asp_ = .45; met_ = 0.; bar_ = 0.; luz_ = vec3(0.); vec3 c2 = des(vEst.w); float bl = step(.5, fract(uT * 1.5));
      ${h ? `vec3 an = abs(vNr); bool la = an.x > .60, ar = !la && (an.y > an.z * .9 || (R.z > 0. && R.y > uC.x) || (R.z < 0. && R.y > uC.y)); if (la && R.x < 0. && abs(R.z - uC.z) < uC.w && abs(R.y - uL.y) < .17) R.z = 2. * uC.z - R.z; if (R.z < 0. && !la && !ar) R.x = -R.x; float s = uM.w; vec2 q = la ? vec2(R.z, R.y) * s : ar ? vec2(R.z, R.x) * s : vec2(R.x, R.y) * uF.x, p = la ? vec2(4. + (uM.x * .5 + .03 - R.z) * s, 2. + (uM.z - R.y) * s) : ar ? vec2(4. + (uM.x * .5 + .03 - R.z) * s, 6. + (uM.z + R.x + uM.y * .5) * s) : vec2((R.z > 0. ? 2. : 514.) + (R.x + uM.y * .5 + .02) * uF.x, uF.y + (uM.z - R.y) * uF.x); vec3 da = dFdx(vRe) / 1024., db = dFdy(vRe) / 1024.; vec2 dx = la ? da.zy * s : ar ? da.zx * s : da.xy * uF.x, dy = la ? db.zy * s : ar ? db.zx * s : db.xy * uF.x; vec4 t = textureGrad(tHoja, p / 1024., dx, dy); if (vNr.y < -.7) t = vec4(1., 0., 0., 1.); R = vRe; float pl = min(t.g, t.b); t.g -= pl; t.b -= pl;` : 'vec4 t = vec4(1., 0., 0., 0.); float pl = 0.;'}
      if (zi == 0) { bar_ = 1.; met_ = .25; asp_ = .38; ${LIBREA[lib] || ''}
        co *= mix(.10, 1., t.r) * mix(vec3(1.), vec3(.80, .74, .66), smoothstep(.75, .15, R.y) * .45); asp_ = mix(asp_, .75, smoothstep(.7, .2, R.y) * .5);
        co = mix(co, vec3(.62), pl); met_ *= 1. - pl; co = mix(co, vec3(.020), t.a); met_ *= 1. - t.a; asp_ = mix(asp_, .62, t.a); bar_ *= 1. - t.a;
        co = mix(co, vec3(.012, .015, .018), t.g); asp_ = mix(asp_, .03, t.g); met_ *= 1. - t.g; bar_ = max(bar_, t.g); ${lib === 3 ? 'luz_ += vec3(1., .80, .52) * t.g * uNoche * .5 * step(.6, abs(vNr.x));' : ''}
        if (t.b > .02) { bool de = R.z > 0., le = ${lib === 3 ? 'de && R.y > 2.3' : 'false'}; float ex = abs(R.x) / ${h ? '(uM.y * .5)' : '1.'}, gi = step(.5, abs(vEst.y)) * step(0., R.x * vEst.y) * bl * step(.80, ex); vec3 cr = le ? vec3(.5, .25, .04) : de ? vec3(.62, .64, .66) * (.12 + .88 * ${h ? 'smoothstep(.058, .030, length(vec2(abs(R.x) - uM.y * .36, R.y - uL.x + .02)))' : '1.'}) : vec3(.34, .012, .010); co = mix(co, cr, t.b); asp_ = mix(asp_, .08, t.b); met_ *= 1. - t.b; bar_ = max(bar_, t.b);
          luz_ += t.b * (le ? vec3(1., .5, .08) * (.4 + uNoche) : de ? vec3(1., .93, .80) * uNoche * 3.2 * step(.35, ex) : vec3(1., .03, .015) * (uNoche * .7 + vEst.x * 1.8)); luz_ += t.b * vec3(1., .42, .03) * gi * 2.2; } }
      else if (zi == 1) { co = vec3(.024); asp_ = .88; } else if (zi == 2) { co = vec3(.40, .41, .42); met_ = .75; asp_ = .34; } else if (zi == 3) { co = vec3(.022); asp_ = .7; } else if (zi == 4) { co = vec3(.012); asp_ = .04; bar_ = 1.; }
      else if (zi == 5) { float iz = step(0., R.x); vec3 a = iz > .5 ? vec3(.02, .05, .50) : vec3(.50, .015, .015); co = a; asp_ = .12; luz_ += a * 9. * vCol.w * step(.5, fract(uT * 2.2 + iz * .5)) * step(.35, fract(uT * 9.)); }
      else if (zi == 6) { co = vec3(.70, .71, .70); asp_ = .42; bar_ = .5; } else if (zi == 7) { co = c2; asp_ = .5; bar_ = .25; } else if (zi == 9) { co = vec3(.17, .085, .06) * (.8 + .4 * hh(floor(R.xz * 3.))); asp_ = .8; } else if (zi == 10) { co = R.y > 5. ? vec3(.75, .22, .03) : vec3(.42, .29, .11) * (.7 + .6 * hh(floor(R.xz * 40.))); asp_ = .95; } else if (zi == 11) { co = vec3(.42, .43, .44); met_ = .5; asp_ = .36; }
      ${lib === 5 ? BARCO : lib === 6 ? AVION : ''}
      if (!gl_FrontFacing) co *= .35; diffuseColor.rgb = co * mix(luzp, 1., .3);`
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = asp_;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met_;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += luz_;')
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= bar_;\n#endif'
      )
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= luzp; reflectedLight.indirectSpecular *= luzp;');
  };
  return m;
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

export function vehiculos(T, { max = 100, sombra = 90, ruta = new URL('./modelos/vehiculos.glb', import.meta.url).href } = {}) {
  const grupo = new T.Group();
  grupo.name = 'vehiculos';
  const U = { uNoche: { value: 0 }, uT: { value: 0 } },
    G = new Map(),
    M = new T.Matrix4(),
    mv = new T.Matrix4(),
    mb = new T.Matrix4(),
    mc = new T.Matrix4(),
    fr = new T.Frustum(),
    es = new T.Sphere(),
    eu = new T.Euler(0, 0, 0, 'YXZ'),
    qu = new T.Quaternion(),
    po = new T.Vector3(),
    un = new T.Vector3(1, 1, 1);
  let P = null,
    H = null,
    reloj = 0,
    noche = 0,
    orden = 0;
  const mV = 60,
    datos = new Float32Array(80 * mV * 4),
    tH = new T.DataTexture(datos, 80, mV, T.RGBAFormat, T.FloatType),
    filas = Array.from({ length: mV }, (_, i) => mV - 1 - i),
    LIB = { patrullero: 1, ambulancia: 2, colectivo: 3, barco: 5, avion: 6 };
  const hace = (geo, mat, n) => {
    // una pieza repetida, con color y estado por vehículo
    const m = pieza(T, geo, mat, null, n),
      c = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4),
      e = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4),
      ci = m.cierra;
    m.castShadow = true;
    m.onBeforeShadow = () => {
      m.count = m.ns;
    };
    m.onAfterShadow = () => {
      m.count = m.n;
    };
    c.setUsage(T.DynamicDrawUsage);
    e.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('aCol', c);
    geo.setAttribute('aEst', e);
    m.mete = (X, p) => {
      if (m.ns >= n) return;
      const k = m.ns;
      m.suma(X.elements, 0);
      c.array.set(p.col, k * 4);
      e.array.set(p.est, k * 4);
    };
    m.cierra = () => {
      ci();
      if (m.ns)
        for (const a of [c, e]) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, m.ns * 4);
          a.needsUpdate = true;
        }
    };
    grupo.add(m);
    return m;
  };
  const listo = new GLTFLoader().loadAsync(ruta).then(g => {
    const ge = {};
    g.scene.traverse(o => {
      if (o.isMesh) ge[o.name] = o.geometry;
    });
    const lee = (n, k) => {
        for (let i = k; i >= 0; i--) if (ge[n + '_' + i]) return ge[n + '_' + i];
      },
      clon = q => {
        const c = new T.BufferGeometry();
        for (const a in q.attributes) c.setAttribute(a, q.attributes[a]);
        c.setIndex(q.index);
        return c;
      };
    P = {};
    const liso = [0, 1].map(k => material(T, U, null, 0, k));
    for (const t in TIPOS) {
      if (t === 'vaca') continue;
      const d = TIPOS[t],
        grande = t === 'barco' || t === 'avion',
        h = grande ? null : hoja(T, t),
        mats = [0, 1].map(k => material(T, U, h, LIB[t] || 0, k));
      P[t] = [0, 1, 2].map(k =>
        hace(d.esc ? clon(lee(d.g, k)).scale(d.esc, d.esc, d.esc) : clon(lee(d.g, k)), mats[k ? 1 : 0], grande ? 12 : max)
      );
    }
    for (const n of ['rueda', 'ruedac', 'ruedat', 'chasis', 'caja', 'tolva', 'cisterna', 'barral'])
      P[n] = [0, 1, 2].map(k => hace(clon(lee(n, k)), liso[k ? 1 : 0], n === 'ruedac' ? max * 6 : n.startsWith('rueda') ? max * 4 : max));
    H = g.scene.userData.vaca || g.parser.json.scenes[0].extras.vaca;
    const ex = { pinta: PINTA_V, clave: 'vaca' },
      mm = [armaMaterial(T, tH, ex, 1), armaMaterial(T, tH, ex, 0)],
      ms = armaSombra(T, tH, ex);
    P.vaca = [0, 1, 2].map(k => {
      const m = pieza(T, ge['vaca_' + k], mm[k ? 1 : 0], ms, mV);
      grupo.add(m);
      return m;
    });
    return api;
  });
  // sombra de contacto, luz de los faros en el piso y resplandor de cada lámpara
  const plano = new T.PlaneGeometry(1, 1),
    VP =
      'varying vec2 u; void main() { u = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position.x, 0., -position.y, 1.); }',
    piso = o =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        side: T.DoubleSide,
        uniforms: { k: { value: 0 } },
        vertexShader: VP,
        ...o
      });
  const mSo = piso({
      vertexShader: VP.replace('varying vec2 u;', 'varying vec2 u; varying float w;').replace(
        'u = uv - .5;',
        'u = uv - .5; w = length(instanceMatrix[1].xyz);'
      ),
      fragmentShader:
        'varying vec2 u; varying float w; void main() { vec2 q = max(abs(u) - vec2(.24, .33), 0.) / vec2(.26, .17); float a = 1. - smoothstep(0., 1., length(q)); gl_FragColor = vec4(0., 0., 0., a * a * .62 * w); }'
    }),
    mLu = piso({
      blending: T.AdditiveBlending,
      fragmentShader:
        'uniform float k; varying vec2 u; void main() { float z = .5 - u.y, x = abs(u.x); float a = smoothstep(0., .10, z) * pow(1. - z, 1.6) * (exp(-pow((x - .13) / (.05 + z * .16), 2.)) + .3 * exp(-x * x * 33.)); gl_FragColor = vec4(vec3(1., .88, .66) * a * smoothstep(.5, .3, x) * k * .75, 1.); }'
    });
  const mHa = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { k: { value: 0 } },
    vertexShader:
      'attribute vec4 aL; varying vec2 u; varying vec3 c; varying float f; void main() { vec4 p = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.); vec3 ha = normalize((modelViewMatrix * instanceMatrix * vec4(0., 0., 1., 0.)).xyz); f = clamp(dot(ha, normalize(-p.xyz)) * 1.4 + .1, 0., 1.); u = uv - .5; p.xy += u * aL.w * (1. - p.z * .012); p.xyz += normalize(-p.xyz) * .25; c = aL.rgb; gl_Position = projectionMatrix * p; }',
    fragmentShader:
      'uniform float k; varying vec2 u; varying vec3 c; varying float f; void main() { float r = length(u) * 2.; float a = pow(max(0., 1. - r), 3.) + .8 * pow(max(0., 1. - r * 3.), 2.); gl_FragColor = vec4(c * a * f * k, 1.); }'
  });
  const llano = (m, n, o) => {
      const q = new T.InstancedMesh(plano.clone(), m, n);
      q.frustumCulled = false;
      q.count = 0;
      q.visible = false;
      q.raycast = () => {};
      q.renderOrder = o;
      q.instanceMatrix.setUsage(T.DynamicDrawUsage);
      grupo.add(q);
      return q;
    },
    iSo = llano(mSo, max, 1),
    iLu = llano(mLu, max, 2),
    iHa = llano(mHa, max * 4, 3),
    aL = new T.InstancedBufferAttribute(new Float32Array(max * 16), 4);
  iHa.geometry.setAttribute('aL', aL);

  const pinta = (p, r) => {
    const d = TIPOS[p.tipo],
      c = new T.Color(r.colorCarga || (p.tipo === 'avion' ? '#28466b' : p.tipo === 'barco' ? '#8f5a34' : '#cfd0cc'));
    p.cc = r.color;
    p.k2 = r.colorCarga;
    p.est[3] = Math.round(c.r * 255) * 65536 + Math.round(c.g * 255) * 256 + Math.round(c.b * 255);
    p.col = [
      ...lineal(
        T,
        d.c ||
          r.color ||
          (p.tipo === 'camion'
            ? ['#e4e3de', '#c9ccd0', '#7d2b27', '#33485f'][p.s % 4]
            : { tractor: '#2f5f34', barco: '#22334a', colectivo: '#b5532a' }[p.tipo] || COLORES[Math.floor(azar(p.s + 2) * COLORES.length)])
      ),
      0
    ];
  };
  const pelaje = p => {
    const b = (p.fila * 80 + 69) * 4,
      t = azar(p.s + 5),
      s = (i, c, w) => {
        datos[b + i * 4] = c[0];
        datos[b + i * 4 + 1] = c[1];
        datos[b + i * 4 + 2] = c[2];
        datos[b + i * 4 + 3] = w;
      };
    if (t < 0.4) {
      s(0, lineal(T, '#2a2523'), azar(p.s));
      s(1, lineal(T, '#d6cfbf'), mix(0.05, 0.5, azar(p.s + 1)));
    } else if (t < 0.7) {
      s(0, lineal(T, '#7a4228'), azar(p.s));
      s(1, lineal(T, '#d3c8b2'), 1);
    } else {
      s(0, lineal(T, t < 0.82 ? '#241f1c' : t < 0.92 ? '#8a5a36' : '#b08c5e'), azar(p.s));
      s(1, [0, 0, 0], 9);
    }
  };
  function pon(lista) {
    orden++;
    for (const r of lista) {
      let p = G.get(r.id);
      if (!p) {
        if (r.tipo === 'vaca' && !filas.length) continue;
        const s = typeof r.id === 'number' ? r.id + 1 : [...String(r.id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
        p = {
          id: r.id,
          s,
          tipo: elige(r.tipo, s),
          ux: r.x,
          uz: r.z,
          vel: 0,
          ac: 0,
          giro: 0,
          rod: 0,
          rum: r.rumbo || 0,
          est: [0, 0, azar(s), 0],
          fase: azar(s),
          cc: null
        };
        if (p.tipo === 'vaca') {
          p.fila = filas.pop();
          pelaje(p);
        }
        G.set(r.id, p);
      }
      p.o = orden;
      p.r = r;
      if (p.cc !== r.color || p.k2 !== r.colorCarga) pinta(p, r);
    }
    for (const [id, p] of G)
      if (p.o !== orden) {
        if (p.fila !== undefined) filas.push(p.fila);
        G.delete(id);
      }
  }

  // ───── la vaca: cada pata apoyada retrocede lo mismo que avanza el cuerpo ─────
  const R4 = (y, x, z = 0) => new T.Matrix4().makeRotationFromEuler(eu.set(x, y, z)),
    hue = (p, i, X) => {
      const r = H.rest[i],
        e = X.elements,
        b = (p.fila * 80 + i * 3) * 4;
      for (let f = 0; f < 3; f++) {
        const x = e[f],
          y = e[4 + f],
          z = e[8 + f];
        datos[b + f * 4] = x;
        datos[b + f * 4 + 1] = y;
        datos[b + f * 4 + 2] = z;
        datos[b + f * 4 + 3] = e[12 + f] - x * r[0] - y * r[1] - z * r[2];
      }
    };
  function vaca(p, dt, dist) {
    const t = reloj + (p.s % 97),
      R = H.rest,
      and = p.vel > 0.05,
      L = 0.95,
      D = 0.68,
      une = (X, i, j) => new T.Vector3(R[j][0] - R[i][0], R[j][1] - R[i][1], R[j][2] - R[i][2]).applyMatrix4(X);
    p.and = mix(p.and || 0, and ? 1 : 0, 1 - Math.exp(-dt * 5));
    p.fase = (p.fase + dist / L) % 1;
    const ci = Math.sin(t * 0.11 + p.s) + (p.r.pose === 'pasta' ? 2 : p.r.pose === 'parada' ? -2 : 0);
    p.pa = mix(p.pa || 0, and ? 0 : suave(-0.1, 0.3, ci), 1 - Math.exp(-dt * 1.6));
    const g = p.pa,
      w = 2 * PI * p.fase,
      a = p.and;
    const cu = new T.Matrix4().makeRotationZ(Math.sin(w) * 0.02 * a).setPosition(R[0][0], R[0][1] + Math.sin(w * 2) * 0.008 * a, R[0][2]),
      pe = new T.Matrix4().makeRotationZ(Math.sin(w + 1.6) * 0.025 * a).setPosition(une(cu, 0, 1)),
      q = R4(Math.sin(t * 0.4) * 0.1 * (1 - g) + Math.sin(t * 0.7) * 0.16 * g, g * 1.02 + a * (0.1 + Math.sin(w * 2) * 0.035)).setPosition(
        une(pe, 1, 2)
      ),
      ca = R4(Math.sin(t * 0.33) * 0.14 * (1 - g), g * 0.7 + Math.sin(t * 5) * 0.035 * g - 0.05).setPosition(une(q, 2, 3));
    hue(p, 0, cu);
    hue(p, 1, pe);
    hue(p, 2, q);
    hue(p, 3, ca);
    hue(p, 12, R4(0, 0.04, Math.sin(t * 1.4 + Math.sin(t * 0.3) * 3) * 0.28).setPosition(une(cu, 0, 12)));
    for (const [i, f, d, X, xi] of [
      [4, 0.25, 1, pe, 1],
      [6, 0.75, 1, pe, 1],
      [8, 0, -1, cu, 0],
      [10, 0.5, -1, cu, 0]
    ]) {
      // i: pata, i + 1: caña
      const j = i + 1,
        u = (p.fase + f) % 1;
      let ad,
        al = 0;
      if (u < D) ad = L * (D / 2 - u);
      else {
        const s = (u - D) / (1 - D);
        ad = mix((-L * D) / 2, (L * D) / 2, suave(0, 1, s));
        al = Math.sin(PI * s) * 0.1 * a;
      }
      ad *= a;
      const h = une(X, xi, i),
        r1 = [R[j][1] - R[i][1], R[j][2] - R[i][2]],
        r2 = [0.09 - R[j][1], (d > 0 ? 0.5 : -0.7) - R[j][2]],
        l1 = Math.hypot(...r1),
        l2 = Math.hypot(...r2),
        ty = 0.09 + al - h.y,
        tz = (d > 0 ? 0.5 : -0.7) + ad - h.z,
        dd = Math.min(Math.hypot(ty, tz), (l1 + l2) * 0.9995),
        an = Math.atan2(tz, -ty) + d * Math.acos(cl((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1)),
        M1 = new T.Matrix4().makeRotationX(Math.atan2(r1[1], -r1[0]) - an).setPosition(h);
      hue(p, i, M1);
      const k = une(M1, i, j);
      hue(p, j, new T.Matrix4().makeRotationX(Math.atan2(r2[1], -r2[0]) - Math.atan2(h.z + tz - k.z, k.y - h.y - ty)).setPosition(k));
    }
  }

  function cuadro(dt, cam) {
    dt = Math.min(dt, 0.1);
    reloj += dt;
    U.uT.value = reloj;
    if (!P) return;
    for (const n in P) for (const m of P[n]) m.n = m.ns = 0;
    let k = 1e9,
      ce = null;
    if (cam) {
      cam.updateMatrixWorld();
      fr.setFromProjectionMatrix(mc.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      k = (1 / Math.tan(((cam.fov || 45) * PI) / 360)) * (cam.zoom || 1);
      ce = cam.matrixWorld.elements;
    }
    let nS = 0,
      nL = 0,
      nH = 0;
    const fuera = [];
    const halo = (x, y, z, atras, c, t) => {
      if (nH >= max * 4) return;
      mv.makeRotationY(atras ? PI : 0)
        .setPosition(x, y, z)
        .premultiply(M)
        .toArray(iHa.instanceMatrix.array, nH * 16);
      aL.array.set([...c, t], nH * 4);
      nH++;
    };
    for (const p of G.values()) {
      const r = p.r,
        d = TIPOS[p.tipo],
        y = r.y || 0,
        vaq = p.tipo === 'vaca';
      let dx = r.x - p.ux,
        dz = r.z - p.uz;
      const sal = Math.hypot(dx, dz) > 6;
      if (sal) dx = dz = 0;
      p.ux = r.x;
      p.uz = r.z;
      const di = Math.hypot(dx, dz);
      let dr = (((r.rumbo === undefined ? p.rum : r.rumbo) - p.rum + PI * 5) % (2 * PI)) - PI;
      if (vaq) dr *= 1 - Math.exp(-dt * 4);
      else if (!sal && d.e) dr *= 1 - Math.exp(-dt * 10);
      p.rum += dr;
      const sig = dx * Math.cos(p.rum) + dz * Math.sin(p.rum) < 0 ? -1 : 1,
        v0 = p.vel;
      if (dt > 0) p.vel = mix(p.vel, (di / dt) * sig, 1 - Math.exp(-dt * 8));
      p.ac = mix(p.ac, dt > 0 && !sal ? cl((p.vel - v0) / dt, -5, 4) : 0, 1 - Math.exp(-dt * 5));
      if (d.e && di > 0.002) p.giro = mix(p.giro, cl(Math.atan(((d.e[0] - d.e[1]) * dr) / di) * sig, -0.62, 0.62), 1 - Math.exp(-dt * 9));
      if (d.r) p.rod = (p.rod + (di * sig) / d.r) % (2 * PI);
      const ds = ce ? Math.hypot(r.x - ce[12], y + 1 - ce[13], r.z - ce[14]) : 10,
        g = (k * (d.m[0] / 4.4)) / Math.max(0.5, ds),
        ra = d.m[0] * 0.62;
      es.center.set(r.x, y + d.m[2] / 2, r.z);
      es.radius = ra;
      const ve = !cam || fr.intersectsSphere(es);
      if (!ve) {
        es.radius = ra + 9;
        if (ds > sombra || !fr.intersectsSphere(es)) continue;
      }
      const n = g > 0.1 ? 0 : g > 0.026 ? 1 : 2;
      M.compose(po.set(r.x, y, r.z), qu.setFromEuler(eu.set(-(r.cabeceo || 0), PI / 2 - p.rum, r.alabeo || 0)), un);
      if (p.tipo === 'barco')
        M.multiply(mb.makeRotationFromEuler(eu.set(Math.sin(reloj * 0.5 + p.s) * 0.004, 0, Math.sin(reloj * 0.62 + p.s) * 0.01)));
      if (vaq) {
        vaca(p, dt, di);
        if (ve) {
          P.vaca[n].suma(M.elements, p.fila);
          if (nS < max)
            mv.makeScale(1.1, 0.42, 2.4)
              .setPosition(0, 0.02, -0.1)
              .premultiply(M)
              .toArray(iSo.instanceMatrix.array, nS++ * 16);
        } else fuera.push([P.vaca[n], M.clone(), p, 1]);
        continue;
      }
      p.est[0] = r.freno !== undefined ? +r.freno : p.ac < -0.6 || (d.e && Math.abs(p.vel) < 0.05 && noche > 0.3 && !r.apagado) ? 1 : 0;
      p.est[1] = r.guino !== undefined ? r.guino : Math.abs(p.giro) > 0.16 ? Math.sign(-p.giro) : 0;
      p.col[3] = r.sirena ? 1 : 0;
      const mete = (m, X) => (ve ? m.mete(X, p) : fuera.push([m, X.clone(), p]));
      if (d.e)
        mb.makeRotationFromEuler(eu.set(cl(p.ac * -0.008, -0.03, 0.035), 0, cl(p.giro * p.vel * 0.012, -0.035, 0.035))).premultiply(M);
      else mb.copy(M);
      mete(P[p.tipo][n], mb);
      if (p.tipo === 'camion') {
        mete(P[['tolva', 'cisterna'].includes(r.carga) ? r.carga : 'caja'][n], mb);
        mete(P.chasis[n], M);
      }
      if (d.b) mete(P.barral[n], mv.makeTranslation(0, d.b[0], d.b[1]).premultiply(mb));
      if (d.e) {
        const R = P[d.w || 'rueda'][n],
          tr = d.w === 'ruedat';
        d.e.forEach((z, e) => {
          const ry = tr && e ? 0.82 : d.r,
            s = ry / (d.w === 'ruedac' ? 0.48 : tr ? 0.82 : 0.32),
            ro = (p.rod * d.r) / ry;
          for (const l of [1, -1]) {
            const pone = (x, vuelta) => {
              const cara = l < 0 !== !!vuelta;
              mc.makeRotationY((e ? 0 : -p.giro) + (cara ? PI : 0))
                .multiply(mv.makeRotationX(cara ? -ro : ro))
                .multiply(mv.makeScale(tr && !e ? 0.75 : 1, s, s))
                .setPosition(l * x, ry, z)
                .premultiply(M);
              mete(R, mc);
            };
            if (d.dob && e) {
              pone(d.t + 0.06, 1);
              if (n < 2) pone(d.t - 0.27, 0);
            } else pone(d.t + (tr && !e ? -0.08 : 0), 0);
          }
        });
      }
      if (!ve) continue;
      if (d.e && nS < max)
        mv.makeScale(d.m[1] * 1.45, 1, d.m[0] * 1.18)
          .setPosition(0, 0.02, 0)
          .premultiply(M)
          .toArray(iSo.instanceMatrix.array, nS++ * 16);
      if (noche > 0.02 && d.e && !r.apagado) {
        const A = d.m[1] / 2,
          f = d.m[0] / 2,
          hy = d.m[2] > 2.6 || d.g === 'camioneta' || d.g === 'suv' ? 0.86 : d.g === 'furgon' ? 0.95 : 0.69;
        if (nL < max)
          mv.makeScale(7, 1, 17)
            .setPosition(0, 0.035, f + 8.6)
            .premultiply(M)
            .toArray(iLu.instanceMatrix.array, nL++ * 16);
        for (const l of [1, -1]) {
          halo(l * A * 0.76, hy, f, 0, [1, 0.9, 0.72], 0.95);
          halo(l * A * 0.82, d.m[2] > 2.6 ? 1.1 : 0.85, -f, 1, [1, 0.05, 0.03], 0.42 + p.est[0] * 0.35);
        }
      }
    }
    for (const n in P) for (const m of P[n]) m.n = m.ns;
    for (const [m, X, p, v] of fuera)
      if (v) m.suma(X.elements, p.fila);
      else m.mete(X, p);
    for (const n in P) for (const m of P[n]) m.cierra();
    for (const [m, n] of [
      [iSo, nS],
      [iLu, nL],
      [iHa, nH]
    ]) {
      m.count = n;
      m.visible = n > 0;
      m.instanceMatrix.needsUpdate = true;
    }
    aL.needsUpdate = true;
    tH.needsUpdate = true;
  }
  const toca = new T.Object3D(),
    pa = new T.Vector3(),
    iv = new T.Matrix4(),
    rayo = new T.Ray(),
    bo = new T.Box3();
  toca.name = 'tocar vehiculos';
  grupo.add(toca);
  toca.raycast = (rc, l) => {
    for (const p of G.values()) {
      const m = TIPOS[p.tipo].m,
        b = new T.Matrix4().makeRotationY(PI / 2 - p.rum).setPosition(p.r.x, p.r.y || 0, p.r.z);
      rayo.copy(rc.ray).applyMatrix4(iv.copy(b).invert());
      bo.min.set(-m[1] / 2, 0, -m[0] / 2);
      bo.max.set(m[1] / 2, m[2], m[0] / 2);
      if (rayo.intersectBox(bo, pa)) {
        pa.applyMatrix4(b);
        const d = rc.ray.origin.distanceTo(pa);
        if (d >= rc.near && d <= rc.far) l.push({ distance: d, point: pa.clone(), object: toca, vehiculo: p.id });
      }
    }
  };
  const de = h => {
    if (Array.isArray(h)) h = h.find(x => x.vehiculo !== undefined);
    return h && h.vehiculo !== undefined ? h.vehiculo : null;
  };
  const api = {
    grupo,
    pon,
    cuadro,
    de,
    listo,
    noche: x => {
      noche = x;
      U.uNoche.value = x;
      mLu.uniforms.k.value = x;
      mHa.uniforms.k.value = x;
    },
    medidas: { ...Object.fromEntries(Object.entries(TIPOS).map(([t, d]) => [t, d.m])), auto: [4.46, 1.84, 1.66] }
  };
  return api;
}

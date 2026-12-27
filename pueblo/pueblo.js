/* Economía Espejo · el pueblo en marcha: dónde queda cada cosa, por dónde se camina y se maneja, adónde va cada persona a cada hora,
   los autos, los camiones, los aviones y los barcos. No dibuja: quien dibuja es `tres/`, que en cada cuadro lee `datos3()` y `vivos3()`.
   La ubicación de cada lugar es un dato: para sumar uno, se agrega en PLACES. */
(function () {
  'use strict';
  const RX = [-7, 5, 17, 23],
    RY = [-1, 9, 19],
    RUR = 14; // las calles del centro: van de norte a sur las de RX y de este a oeste las de RY. El resto del pueblo sigue esa misma cuadrícula (TRAZADO). RUR: la calle de las fábricas, que sale de la 17 hacia el campo
  const ROOF = ['#b5432e', '#5d6f86', '#8c4a34', '#c06a35', '#3f5a52', '#7b4a63', '#a7552f', '#4f6379'],
    WALL = ['#f3e3c3', '#f5d9c0', '#f7efe0', '#dfe7ea', '#fbf3e4', '#e7e3cf', '#f4e0d2', '#f2ead9'];
  let hn = 0;
  const r2 = v => Math.round(v * 100) / 100;
  const CAL = -6,
    QX = 20,
    QY = -0.8,
    TIE = 22.98,
    SENDA = [
      [28.3, 22.98],
      [28.3, 20.42],
      [23, 20.42]
    ]; // la calle del country, afuera del pueblo, al noreste (QX y QY: cuánto está corrido su predio), y la de tierra de la villa, al sur, con el camino que la une al pueblo
  // casa: x, y, calle a la que sale, tipo (medio | alto | bajo | campo)
  const H = (x, y, road, k = 'medio', an = 0) => {
    const i = hn++,
      qu = k === 'country',
      vi = k === 'villa',
      big = k === 'alto' || qu,
      w = an ? an : qu ? 2.9 : big ? 2.2 : vi ? 1.25 : k === 'bajo' ? 1.5 : 1.7;
    return {
      x,
      y,
      road,
      w,
      d: qu ? 1.8 : big ? 1.6 : vi ? 1 : 1.35,
      h: qu ? 1.7 : big ? 1.75 : vi ? 0.72 : k === 'bajo' ? 0.95 : 1.15,
      t: 'casa',
      k,
      i,
      roof: ROOF[(i * 5 + 2) % 8],
      wall: k === 'bajo' ? ['#d9b48f', '#c9a27e', '#d5c0a6'][i % 3] : WALL[(i * 3 + 1) % 8],
      acc: [
        [x + w + 0.3, y + 0.8],
        [x + w + 0.3, road]
      ],
      lab: big ? 2.6 : 1.95
    };
  };
  const B = (x, y, w, d, h, t, road, o = {}) => ({
    x,
    y,
    w,
    d,
    h,
    t,
    acc: [
      [x + w / 2, y + d + 0.25],
      [x + w / 2, road]
    ],
    lab: h + 0.95,
    ...o
  });
  // un edificio puesto por su frente: q dice hacia dónde mira (0 al sur, 1 al oeste, 2 al norte, 3 al este), road es la calle a la que da, a es dónde queda su centro a lo largo de esa calle y ret, a cuánto del eje de la calle queda el frente
  const G = (q, road, a, w, d, h, t, o = {}, ret = 0.9) => {
    const f = ret + d / 2,
      cx = q === 1 ? road + f : q === 3 ? road - f : a,
      cy = q === 0 ? road - f : q === 2 ? road + f : a,
      k = d / 2 + 0.25,
      p = q === 0 ? [cx, cy + k] : q === 1 ? [cx - k, cy] : q === 2 ? [cx, cy - k] : [cx + k, cy];
    return {
      x: r2(cx - w / 2),
      y: r2(cy - d / 2),
      w,
      d,
      h,
      t,
      q,
      road,
      acc: [p, q & 1 ? [road, p[1]] : [p[0], road]],
      lab: h + 0.95,
      ...o
    };
  };
  const caj = b => {
    const cx = b.x + b.w / 2,
      cy = b.y + b.d / 2,
      v = b.q & 1,
      hw = (v ? b.d : b.w) / 2,
      hd = (v ? b.w : b.d) / 2;
    return [cx - hw, cy - hd, cx + hw, cy + hd];
  }; // lo que ocupa de verdad en la cuadrícula: quien mira al este o al oeste está girado un cuarto de vuelta
  const PLACES = {
    h1: H(0.35, 0.35, 4),
    h2: H(2.75, 0.35, 4),
    h3: H(0.35, 2.2, 4),
    h4: H(2.75, 2.2, 4),
    h6: H(0.35, 10.1, 14),
    h7: H(2.75, 10.1, 14),
    h8: H(0.35, 11.9, 14),
    h9: H(2.75, 11.9, 14),
    h10: H(0.35, 15.1, 19),
    h14: H(2.75, 15.1, 19),
    h15: H(0.35, 16.9, 19),
    h16: H(2.75, 16.9, 19),
    h5: H(5.7, 14.7, 19, 'alto'),
    h11: H(8.2, 14.7, 19, 'alto'),
    h12: H(5.7, 16.8, 19, 'alto'),
    h13: H(8.2, 16.8, 19, 'alto'),
    h17: H(11.85, 15.1, 19),
    h18: H(14.3, 15.1, 19),
    h27: H(11.85, 16.9, 19),
    h28: H(14.3, 16.9, 19),
    h20: H(0.35, 20, 19, 'bajo'),
    h21: H(2.8, 20, 19, 'bajo'),
    h22: H(0.35, 21.7, 19, 'bajo'),
    h29: H(2.8, 21.7, 19, 'bajo'),
    h30: H(5.8, 20, 19, 'bajo'),
    h31: H(8.3, 20, 19),
    h32: H(5.8, 21.7, 19),
    h19: H(0.35, 7.1, 9),
    h23: H(31.6, 10.2, 14, 'alto'),
    h24: H(25, 14.8, 14, 'campo'),
    h25: H(27.6, 14.8, 14, 'campo'),
    h26: H(34.4, 11.6, 14, 'campo'),
    h33: H(-3.9, 12.1, 14),
    h34: H(-6.35, 11.9, 14, 'alto'),
    h35: H(-3.9, 15, 14),
    h36: H(-6.35, 15, 14),
    h37: H(-3.9, 16.9, 19),
    h38: H(-6.35, 16.9, 19),
    h39: H(-3.9, 20.4, 19),
    h40: H(-6.35, 20.4, 19),
    h41: H(8.3, 21.7, 19),
    h42: H(5 + QX, -8.3 + QY, CAL, 'country'),
    h43: H(9 + QX, -8.3 + QY, CAL, 'country'),
    h44: H(13 + QX, -8.3 + QY, CAL, 'country'),
    h45: H(17 + QX, -8.3 + QY, CAL, 'country'),
    h46: H(14 + QX, -4.15 + QY, CAL, 'country'),
    h47: H(28.9, 21.62, TIE, 'villa'),
    h48: H(30.5, 21.72, TIE, 'villa'),
    h49: H(32.1, 21.6, TIE, 'villa'),
    h50: H(33.7, 21.7, TIE, 'villa'),
    h51: H(29.9, 23.32, TIE, 'villa'),
    h52: H(32.7, 23.3, TIE, 'villa'),
    gob: G(0, -1, 10.2, 3.6, 1.9, 1.75, 'gob', { lab: 3.6 }),
    bolsa: G(1, 17, 2.9, 1.35, 1.75, 1.9, 'bolsa', { lab: 3.4 }),
    inst: B(31.4, 14.75, 2.5, 1.4, 1.35, 'inst', 14, { lab: 2.6 }),
    cong: G(0, -1, 14.4, 3.5, 1.9, 1.5, 'cong', { lab: 3.7 }),
    bc: G(0, -1, 6.8, 2, 1.9, 1.9, 'bc', { lab: 3.1 }),
    bn: G(1, 17, 0.9, 1.4, 1.4, 1.9, 'banco', { c: '#c9d8df', s: '#1c6b74' }),
    bs: G(1, 17, 4.6, 1.4, 1.4, 1.9, 'banco', { c: '#e6d3c6', s: '#9c3f2a' }),
    super: G(2, 9, 11.5, 2.7, 2, 1.1, 'super'),
    dist: B(18, 5.6, 2.9, 2.1, 1.25, 'dist', 9),
    aseg: G(3, 23, 5.4, 1.3, 1.1, 1.5, 'local', { c: '#e3e7f2', s: '#1f4e8c', lab: 2.3 }),
    farm: B(21.2, 6.6, 1.3, 1.1, 1.05, 'farm', 9, { lab: 2.2 }),
    igl: B(-1.05, 4.55, 5.25, 2.85, 2.55, 'igl', 9, {
      acc: [
        [4.62, 5.97],
        [5, 5.97]
      ],
      lab: 13,
      esc: 1.5
    }),
    plaza: {
      x: 6,
      y: 0,
      w: 10,
      d: 8,
      h: 0.1,
      t: 'plaza',
      acc: [
        [11, 6.6],
        [11, 9]
      ],
      lab: 1.7
    },
    pelu: G(2, 9, 6.4, 1.2, 1.1, 1, 'local', { c: '#f0b7c4', s: '#a1305a' }),
    estu: G(2, 9, 7.85, 1.2, 1.1, 1.5, 'local', { c: '#d9d3c2', s: '#3d5a3c' }),
    limp: G(2, 9, 9.25, 1.1, 1.1, 1, 'local', { c: '#bfe0e2', s: '#1d6f86' }),
    esc: G(1, 5, 12.9, 2.5, 1.4, 1.05, 'esc'),
    hosp: G(1, 5, 15.6, 1.8, 1.6, 1.7, 'hosp'),
    inmo: G(2, 9, 13.9, 1.3, 1.1, 1.15, 'inmo'),
    tele: G(2, 9, 15.5, 1.2, 1.1, 1.3, 'tele', { lab: 2.5 }),
    clin: G(3, 17, 12.6, 1.4, 1.2, 1.6, 'clin'),
    ropa: B(17.9, 9.8, 1.5, 1.1, 1.1, 'local', 9, {
      c: '#f2d7a6',
      s: '#c4572b',
      acc: [
        [19.6, 10.3],
        [19.6, 9]
      ]
    }),
    tecno: G(0, 19, 11, 2.3, 1.4, 1.2, 'tecno'),
    bar: G(3, 17, 15.2, 2, 1.4, 1.5, 'bar'),
    trans: B(17.8, 11.4, 2.7, 1.5, 1, 'trans', 14),
    comi: B(21, 11.9, 1.4, 1.3, 1.2, 'local', 14, { c: '#dfe6ee', s: '#1f3f7a' }),
    censo: B(21, 9.8, 1.4, 1.1, 1.3, 'local', 9, {
      c: '#efe2bf',
      s: '#5a4a8a',
      acc: [
        [20.7, 10.3],
        [20.7, 9]
      ]
    }),
    fab: B(17.7, 14.8, 2.7, 1.5, 1.2, 'fab', 14, {
      lab: 2.5,
      acc: [
        [20.6, 15.4],
        [20.6, 14]
      ]
    }),
    obra: B(21, 14.9, 1.4, 1.3, 1, 'obra', 14, {
      acc: [
        [20.7, 15.4],
        [20.7, 14]
      ],
      lab: 2.4
    }),
    tall: B(17.8, 17, 1.8, 1.2, 1.05, 'tall', 19),
    obr2: B(20.4, 16.9, 1.6, 1.3, 1, 'obr2', 19, { lab: 2 }),
    acei: B(11.9, 20, 3.8, 1.7, 1.3, 'acei', 19, {
      acc: [
        [15.9, 20.6],
        [15.9, 19]
      ],
      lab: 3
    }),
    hidro: G(0, 9, -9.4, 3.4, 2.6, 1, 'hidro', { lab: 3 }),
    cant: G(2, 9, -9.8, 4.2, 2.5, 0.9, 'cant', { lab: 2.5 }),
    corr: G(2, 9, -3.2, 2.6, 1.5, 1.1, 'corr', { lab: 2.1 }),
    coop: B(24.5, 11.4, 2.3, 1.5, 1.2, 'coop', 14, {
      lab: 2.7,
      acc: [
        [27.2, 12.4],
        [27.2, 14]
      ]
    }),
    estan: B(28.6, 11.4, 2.3, 1.5, 1.2, 'estan', 14, { lab: 2.9 }),
    luz: B(-10.3, 21.5, 2.3, 1.4, 1.15, 'luz', 19, {
      lab: 2.4,
      acc: [
        [-7.75, 22.2],
        [-7, 22.2]
      ]
    }),
    agua: B(11.7, 22.35, 3.6, 1.5, 0.8, 'agua', 19, {
      lab: 2.1,
      acc: [
        [15.75, 23.2],
        [15.75, 19]
      ]
    }),
    gas: B(24.6, 21.1, 2.7, 1.5, 0.9, 'gas', 19, {
      lab: 2.2,
      acc: [
        [23.9, 21.8],
        [23.9, 19]
      ]
    }),
    aero: B(31, 16.9, 3.4, 1.6, 1, 'aero', 14, {
      acc: [
        [30.6, 17.9],
        [30.6, 14]
      ],
      lab: 2.8
    }),
    puerto: B(18.2, 20.3, 3.2, 1.6, 0.3, 'puerto', 19, {
      acc: [
        [17.8, 21],
        [17.8, 19]
      ],
      lab: 2.9
    }),
    ext: { x: 36.2, y: 8.2, w: 0.3, d: 1.6, h: 1.4, t: 'ext', acc: [[36.6, 9]], lab: 2.6 }
  };
  const PZ = PLACES.plaza,
    PZR = [PZ.x - 0.38, PZ.y - 0.38, PZ.x + PZ.w + 0.38, PZ.y + PZ.d + 0.38]; // la plaza ocupa su manzana entera: de dónde a dónde llega su vereda
  const cl01 = v => Math.max(0, Math.min(1, v)),
    orilla = x => {
      const n =
          24.75 +
          0.34 * Math.sin(x * 0.55 + 1) +
          0.2 * Math.sin(x * 1.27) +
          0.1 * Math.sin(x * 2.9) -
          0.2 * Math.max(0, -10 - x) -
          0.1 * Math.max(0, x - 42),
        q = cl01((x - 16.1) / 0.35) * cl01((23.9 - x) / 0.35);
      return n + (22.95 - n) * q;
    };
  const lejos = x =>
    39.5 -
    7.2 * Math.exp(-(((x + 11.8) / 4.6) ** 2)) +
    1.8 * Math.sin(x * 0.19 + 2) +
    0.9 * Math.sin(x * 0.53) +
    0.35 * Math.sin(x * 1.4) -
    0.16 * Math.max(0, -10 - x) -
    0.1 * Math.max(0, x - 42);
  const TREES = [
    [-1.9, 20.6],
    [-0.1, 22.4],
    [4.3, 7.9, 'lapacho'],
    [3.2, 8.2, 'lapacho'],
    [4.3, 4, 'lapacho'],
    [16.4, 20.2],
    [16.5, 22.4],
    [10.9, 21.9],
    [36.9, 4],
    [36.9, 1.6],
    [36.9, 6.6],
    [27.5, 10.6],
    [30.9, 10],
    [33.6, 13],
    [24.4, 16.2],
    [30.6, 16],
    [34.4, 16.4],
    [36.8, 15.4],
    [-9.4, 20.6],
    [-5.4, 10.5],
    [38.6, 11],
    [40, 7],
    [41.5, 13],
    [24.3, 21],
    [27, 21.4],
    [36, 19],
    [38, 17.6]
  ];
  const M6 = 6; // una casilla son seis metros
  // Las medidas de cada calle, en metros desde el eje: por dónde van los autos, dónde se estaciona, hasta dónde hay asfalto, hasta dónde hay vereda y por dónde camina la gente
  const CORTE = {
      calle: { ca: 1.7, es: 4.3, as: 5.4, ac: 7.4, pe: 6.7 },
      avenida: { ca: 2.3, es: 5.1, as: 6.2, ac: 8.6, pe: 7.6 },
      privada: { ca: 1.7, es: 0, as: 3.5, ac: 5, pe: 4.4 },
      barrio: { ca: 1.3, es: 0, as: 2.7, ac: 4.2, pe: 3.4 }
    },
    corte = r => (r === 9 ? CORTE.avenida : r === RUR ? CORTE.barrio : CORTE.calle);
  const ANCHO = r => corte(r).ac / M6 - 0.5,
    desde = (r, m) => {
      const a = ANCHO(r),
        k = m / M6;
      return k <= 0.5 + a ? k / (1 + 2 * a) : k - a;
    }; // desde: a cuántas casillas del eje queda ese metro. En la cuadrícula la vereda siempre termina a media casilla
  const ens = (v, rs) => {
    let s = 0;
    for (const r of rs) s += ANCHO(r) * Math.max(-1, Math.min(1, (v - r) * 2));
    return s;
  };
  // El pueblo crece en damero, con manzanas grandes: una calle cada doce casillas a lo ancho y cada diez a lo largo, y casas en los cuatro frentes, con los fondos en el corazón de la manzana. Todas las calles siguen derecho, con su mismo ancho, hacia el oeste y hacia el norte (al sur está el río y al este el campo). Nada está puesto a mano: TRAZADO dice cada cuánto hay una calle y cuántas se pueden abrir, y de ahí salen las calles (XS las que van de norte a sur, YS las que cruzan), las manzanas (MANZ) y los lotes. En cada manzana se mira qué parte de cada frente quedó libre (`fr`: lo que no ocupan la iglesia, la plaza ni los edificios puestos a mano) y ahí van las casas, cada una mirando a su calle (q: 0 al sur, 1 al oeste, 2 al norte, 3 al este). Se llenan enteras, de la plaza hacia afuera y por anillos, así el pueblo no deja huecos: primero las casas del comienzo (FIJAS) y después los lotes nuevos, que son campo hasta que vive alguien (cuántos y de qué tipo: LOTES y LOTE, en motor/poblacion.js; los doce primeros son los del loteo, motor/barrio.js). Para que entre más gente alcanza con subir `oeste` o `norte`
  const TRAZADO = {
      ox: 12,
      oy: 10,
      oeste: 4,
      norte: 3,
      frente: 0.75,
      fondo: 2,
      luz: 0.08,
      margen: 0.08,
      centro: [11, 4],
      an: { alto: 2.2, medio: 1.55, bajo: 1.5 },
      local: [1.3, 1.1, 1]
    },
    XS = [],
    YS = [],
    MANZ = {};
  const ORDEN = [],
    FIJAS = [
      'h1',
      'h2',
      'h3',
      'h4',
      'h6',
      'h7',
      'h8',
      'h9',
      'h10',
      'h14',
      'h15',
      'h16',
      'h5',
      'h11',
      'h12',
      'h13',
      'h17',
      'h18',
      'h27',
      'h28',
      'h19',
      'h33',
      'h34',
      'h35',
      'h36',
      'h37',
      'h38'
    ]; // las manzanas, de la plaza hacia afuera, y las casas del comienzo que van en ellas
  const lugarEn = (m, q, t, w, d) => {
    const f = TRAZADO.frente + d / 2,
      cx = q === 1 ? m.xw + f : q === 3 ? m.xe - f : t,
      cy = q === 0 ? m.S - f : q === 2 ? m.N + f : t;
    return { x: r2(cx - w / 2), y: r2(cy - d / 2), q, road: [m.S, m.xw, m.N, m.xe][q], vx: 1, mz: m.k };
  }; // dónde queda una casa de ese ancho y ese fondo, a la altura t del frente q de la manzana
  {
    const Z = TRAZADO,
      n0 = hn + 13,
      YB = [],
      P = Z.fondo;
    for (let i = Z.oeste; i >= 1; i--) XS.push(RX[0] - i * Z.ox);
    XS.push(...RX);
    for (let j = Z.norte; j >= 1; j--) YB.push(RY[0] - j * Z.oy);
    YB.push(...RY);
    YS.push(...new Set([...YB, RUR, CAL]));
    YS.sort((a, b) => a - b); // YB: las calles que arman manzanas. La de las fábricas y la del country son calles sueltas
    const OB = [];
    for (const id in PLACES) {
      const b = PLACES[id];
      if (!b.w || FIJAS.includes(id)) continue;
      OB.push(id === 'plaza' ? PZR : caj(b));
      for (let i = 0; i + 1 < b.acc.length; i++) {
        const p = b.acc[i],
          q = b.acc[i + 1];
        OB.push([Math.min(p[0], q[0]) - 0.1, Math.min(p[1], q[1]) - 0.1, Math.max(p[0], q[0]) + 0.1, Math.max(p[1], q[1]) + 0.1]);
      }
    } // lo que ya ocupa lugar: cada edificio y el camino a su puerta
    const libres = (m, q) => {
      const v = q & 1,
        a0 = (v ? m.N + 0.5 + P : m.xw + 0.5) + Z.margen,
        a1 = (v ? m.S - 0.5 - P : m.xe - 0.5) - Z.margen,
        R =
          q === 0
            ? [a0, m.S - 0.5 - P, a1, m.S - 0.5]
            : q === 2
              ? [a0, m.N + 0.5, a1, m.N + 0.5 + P]
              : q === 1
                ? [m.xw + 0.5, a0, m.xw + 0.5 + P, a1]
                : [m.xe - 0.5 - P, a0, m.xe - 0.5, a1];
      let L = [[a0, a1]];
      for (const o of OB) {
        if (o[2] <= R[0] + 0.01 || o[0] >= R[2] - 0.01 || o[3] <= R[1] + 0.01 || o[1] >= R[3] - 0.01) continue;
        const c0 = o[v ? 1 : 0] - 0.2,
          c1 = o[v ? 3 : 2] + 0.2;
        L = L.flatMap(([a, b]) =>
          c1 <= a || c0 >= b
            ? [[a, b]]
            : [
                [a, c0],
                [c1, b]
              ]
        ).filter(([a, b]) => b - a > 1.6);
      }
      return L.filter(([a, b]) => b - a > 1.6).map(([s, e]) => ({ q, s, e }));
    }; // los tramos de ese frente donde entra una casa
    // El terreno de cada casa (lg): la manzana entera se reparte entre sus casas, así el corazón son los fondos, cada uno con su medianera. Las del medio de las cuadras de arriba y de abajo llegan hasta la mitad de la manzana; las de los costados, hasta donde empiezan esas; las de las esquinas tienen el terreno corto
    const terrenos = m => {
      const X0 = m.xw + 0.5,
        X1 = m.xe - 0.5,
        Y0 = m.N + 0.5,
        Y1 = m.S - 0.5,
        an = X1 - X0,
        fino = an < 8,
        C = m.ids.map(id => PLACES[id]),
        borde = (q, x) =>
          C.filter(b => b.q === q)
            .flatMap(b => b.lu)
            .reduce((z, v) => (Math.abs(v - x) < Math.abs(z - x) ? v : z), x),
        bw = [borde(0, X0 + an / 3), 0, borde(2, X0 + an / 3)],
        be = [borde(0, X1 - an / 3), 0, borde(2, X1 - an / 3)],
        dw = fino ? X0 + an / 2 : Math.min(bw[0], bw[2]),
        de = fino ? X0 + an / 2 : Math.max(be[0], be[2]),
        my = (Y0 + Y1) / 2;
      for (const b of C) {
        const [u0, u1] = b.lu,
          q = b.q,
          hondo = !fino && !(q & 1) && u0 >= bw[q] - 0.01 && u1 <= be[q] + 0.01,
          r =
            q === 0
              ? [u0, hondo ? my : Y1 - P, u1, Y1]
              : q === 2
                ? [u0, Y0, u1, hondo ? my : Y0 + P]
                : q === 1
                  ? [X0, u0, dw, u1]
                  : [de, u0, X1, u1],
          c = caj(b),
          i = [1, 2, 3, 0][q],
          sg = q === 0 || q === 3 ? 1 : -1,
          tope = [c[1] - 0.15, c[2] + 0.15, c[3] + 0.15, c[0] - 0.15][q],
          toca = () => OB.some(o => o[0] < r[2] - 0.05 && o[2] > r[0] + 0.05 && o[1] < r[3] - 0.05 && o[3] > r[1] + 0.05);
        if ((tope - r[i]) * sg < 0) r[i] = tope;
        while (toca() && (tope - r[i]) * sg > 0) r[i] = sg > 0 ? Math.min(tope, r[i] + 0.2) : Math.max(tope, r[i] - 0.2);
        b.lg = r.map(r2);
        delete b.lu;
      }
    }; // si atrás hay un edificio, el fondo llega hasta ahí
    const ms = [];
    for (let i = 0; i + 1 < XS.length; i++)
      for (let j = 0; j + 1 < YB.length; j++) {
        const xw = XS[i],
          xe = XS[i + 1],
          N = YB[j],
          S = YB[j + 1];
        if (xw >= RX[RX.length - 2] && N >= RY[1]) continue;
        let rio = 1e9;
        for (let x = xw; x <= xe; x++) rio = Math.min(rio, orilla(x));
        if (rio < S + 1.4) continue; // la franja de las fábricas está puesta a mano; y no entra una manzana si su calle de abajo queda en el agua
        const u = Math.max(0, Math.round((RX[0] - xw) / Z.ox)),
          v = Math.max(0, Math.round((RY[0] - N) / Z.oy)),
          m = {
            k: xw + '|' + N,
            xw,
            xe,
            N,
            S,
            ids: [],
            lo: [],
            lc: [],
            D: Math.max(u, v) * 100 + Math.hypot((xw + xe) / 2 - Z.centro[0], ((N + S) / 2 - Z.centro[1]) * 1.2)
          };
        m.fr = [0, 2, 1, 3].flatMap(q => libres(m, q));
        if (m.fr.length) ms.push(m);
      }
    ms.sort((a, b) => a.D - b.D);
    const T = Motor.LOTES,
      NF = FIJAS.length;
    let n = 0,
      nl = 0,
      fi = 0,
      mas = 2; // dos manzanas de más, para que el loteo siempre tenga dónde abrirse
    for (const m of ms) {
      if (n >= T && fi >= NF && !mas--) break;
      MANZ[m.k] = m;
      ORDEN.push(m);
      for (const { q, s, e } of m.fr) {
        let a = s;
        if (n < T && nl < Motor.LOCS && n + 2 >= nl * Motor.LOC_CADA + Motor.LOC_CADA / 2 && e - a > Z.local[0] + 2) {
          const id = 'L' + nl++,
            [w, d, h] = Z.local;
          PLACES[id] = G(q, [m.S, m.xw, m.N, m.xe][q], r2(a + w / 2), w, d, h, 'local', { vx: 1, lc: 1, mz: m.k }, Z.frente + 0.05);
          m.lc.push(id);
          a += w + 2 * Z.luz;
        } /* en ese tramo, el comienzo queda para un local (uno cada tantas casas, motor/locales.js) */
        const L = e - a,
          f = [],
          sig = k => {
            if (k < NF - fi) {
              const id = FIJAS[fi + k],
                b = PLACES[id];
              return { id, w: b.w, d: b.d };
            }
            const j = n + k - (NF - fi);
            if (j >= T) return null;
            const t = Motor.LOTE(j);
            return { t, w: Z.an[t], d: t === 'alto' ? 1.6 : 1.35 };
          };
        let u = 0;
        for (;;) {
          const c = sig(f.length);
          if (!c || u + (f.length ? Z.luz : 0) + c.w > L) break;
          u += (f.length ? Z.luz : 0) + c.w;
          f.push(c);
        } // los que entran en ese tramo, uno al lado del otro
        const hu = (L - f.reduce((z, c) => z + c.w, 0)) / (f.length || 1);
        let t = a + hu / 2;
        f.forEach((c, i) => {
          const g = lugarEn(m, q, t + c.w / 2, c.w, c.d);
          g.lu = [i ? t - hu / 2 : a, i === f.length - 1 ? e : t + c.w + hu / 2];
          t += c.w + hu;
          if (c.id) {
            Object.assign(PLACES[c.id], g);
            m.ids.push(c.id);
            fi++;
          } else {
            const id = 'h' + (n0 + n);
            PLACES[id] = { ...H(0, 0, g.road, c.t, c.w), ...g };
            m.ids.push(id);
            n++;
          }
        });
      }
      terrenos(m);
    }
    if (n < T || fi < NF) console.warn('trazado: entran ' + n + ' lotes y el motor espera ' + T);
  }
  // El loteo (los doce terrenos que alguien abre cuando faltan casas, motor/barrio.js) no tiene un lugar fijo: va en las dos primeras manzanas que todavía son campo, o sea en el borde del pueblo, sea del tamaño que sea
  let LOT = '';
  function loteoEn(ms) {
    const w = TRAZADO.an.medio,
      Q = [];
    for (const m of ORDEN) m.lo = [];
    LOT = ms.map(m => m.k).join(';');
    for (const m of ms) {
      let k = 0;
      for (const { q, s, e } of m.fr) {
        const c = Math.min(3, 6 - k, Math.floor((e - s) / (w + 0.3)));
        for (let i = 0; i < c; i++) Q.push([m, q, s + ((e - s) / c) * (i + 0.5)]);
        k += c;
        if (k >= 6) break;
      }
    }
    Motor.BARRIO.forEach((id, i) => {
      const z = Q[Math.min(i, Q.length - 1)];
      if (!z) return;
      const [m, q, t] = z,
        b = PLACES[id] || (PLACES[id] = { ...H(0, 0, 0, 'medio', w), vx: 1 });
      Object.assign(b, lugarEn(m, q, t, b.w, b.d));
      m.lo.push(id);
    });
  }
  loteoEn(ORDEN.filter(m => !m.ids.some(id => FIJAS.includes(id))).slice(0, 2));
  Motor.donde(
    Object.fromEntries(
      Object.entries(PLACES)
        .filter(([id, b]) => b.w && !Motor.BARRIO.includes(id))
        .map(([id, b]) => [id, [r2(b.x + b.w / 2), r2(b.y + b.d / 2)]])
    )
  ); // el motor no sabe de mapas: se le cuenta dónde queda cada lugar, para que cada casa compre en el local que tiene cerca
  // catorce lotes de campo: los primeros ocho los trabaja la estancia y el resto la cooperativa
  const LOTS = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) LOTS.push({ x: 24 + i * 3.1, y: 0.3 + j * 2.75, w: 2.9, d: 2.5 });
  LOTS.push({ x: 24, y: 17.3, w: 2.9, d: 2.5 }, { x: 27.1, y: 17.3, w: 2.9, d: 2.5 });
  const LABEL = {
    gob: 'Casa de Gobierno',
    cong: 'Congreso',
    bolsa: 'Bolsa de Comercio',
    inst: 'Instituto de investigación',
    bc: 'Banco Central',
    bn: 'Banco Norte',
    bs: 'Banco Sur',
    super: 'Supermercado',
    dist: 'Distribuidora',
    hidro: 'Hidrocarburos',
    luz: 'Represa',
    agua: 'Potabilizadora',
    gas: 'Gas importado',
    coop: 'Cooperativa',
    inmo: 'Inmobiliaria',
    esc: 'Escuela',
    hosp: 'Hospital',
    comi: 'Comisaría',
    censo: 'Censo',
    igl: 'Iglesia',
    plaza: 'Plaza',
    tecno: 'Electro y autos',
    tele: 'Internet',
    clin: 'Clínica',
    farm: 'Farmacia',
    ropa: 'Tienda de ropa',
    bar: 'Bar y hotel',
    obra: 'Constructora Moreno',
    obr2: 'Constructora Rivas',
    corr: 'Corralón',
    cant: 'Cantera',
    trans: 'Terminal',
    acei: 'Aceitera',
    estan: 'Estancia',
    fab: 'Metalúrgica',
    tall: 'Taller',
    pelu: 'Peluquería',
    aseg: 'Aseguradora',
    estu: 'Estudio contable',
    limp: 'Limpieza',
    aero: 'Aeropuerto',
    puerto: 'Puerto',
    ext: 'Resto del mundo'
  };

  let W,
    time = 0,
    inset = [0, 0];
  let sel = null,
    hover = null,
    hoverP = null,
    trucks = [],
    walkers = [],
    rides = [],
    cows = [],
    fallen = [],
    onPick = () => {},
    onHover = () => {},
    onMenu = () => {},
    onDoble = () => false,
    still = false,
    speed = 1;
  const month = () => (W ? Motor.calW(W, Math.max(1, W.day)).m : 0);

  // ───── terreno: PLACES está en una cuadrícula cómoda para calcular recorridos; acá se dobla para que las calles se curven y las avenidas sean más anchas.
  // Los edificios, autos y camiones no se deforman: cada uno tiene su propio marco (`marco`), girado para acompañar la calle.
  const CUX = 0.1,
    CUY = 0.12; // terreno llano: las calles apenas dejan de ser una regla
  const DX = y => CUX * Math.sin(y * 0.15 + 0.4),
    DY = x => CUY * Math.sin(x * 0.115 - 0.25),
    ESTE = x => (x > 23.9 ? Math.min(x - 23.9, 12.6) * 0.3 : 0);
  const KX = ens(8, XS) + 2 * ANCHO(RX[1]),
    KY = ens(6.5, YS) - ens(6.5, [RY[1], RUR]); // para que abrir calles hacia afuera no corra de lugar el centro
  const doblar = (x, y) => {
    const a = x + ens(x, XS) - KX + ESTE(x),
      b = y + ens(y, YS) - KY;
    return [a + DX(b), b + DY(a)];
  };
  function deshace(a, rs) {
    let k = 0;
    for (const r of rs) k -= ANCHO(r);
    for (const r of rs) {
      const A = ANCHO(r),
        c = r + k + A;
      if (a < c - 0.5 - A) return a - k;
      if (a <= c + 0.5 + A) return r + (a - c) / (1 + 2 * A);
      k += 2 * A;
    }
    return a - k;
  }
  function plano(u, v) {
    let a = u,
      b = v;
    for (let i = 0; i < 12; i++) {
      const n = u - DX(b);
      b = v - DY(a);
      a = n;
    }
    let x = deshace(a + KX, XS);
    if (x > 23.9) x = x > 40.28 ? x - 3.78 : (x + 0.3 * 23.9) / 1.3;
    return [x, deshace(b + KY, YS)];
  } // del terreno a la cuadrícula
  function marco(x, y, eje, j = 0) {
    const [X, Y] = doblar(x, y),
      e = 0.02,
      q =
        eje !== 1 &&
        (() => {
          const a = X - DX(Y - DY(X)),
            k = CUY * 0.115 * Math.cos(a * 0.115 - 0.25);
          return Math.atan(k);
        })(),
      s = eje !== 0 && -Math.atan(CUX * 0.15 * Math.cos((Y - DY(X)) * 0.15 + 0.4)),
      t = (eje === 0 ? q : eje === 1 ? s : (q + s) / 2) + j;
    return { x, y, X, Y, c: Math.cos(t), s: Math.sin(t) };
  } // eje 0: acompaña las calles a lo largo de x; 1: a lo largo de y; sin eje: promedio
  for (const h of ['h23', 'h34']) PLACES[h].pil = 1;
  for (const id in PLACES) {
    const b = PLACES[id];
    if (!b.lg) continue;
    const cx = b.x + b.w / 2,
      cy = b.y + b.d / 2,
      o = doblar(cx, cy),
      d = [
        (doblar(cx, b.lg[3])[1] - o[1]) * M6,
        (o[0] - doblar(b.lg[0], cy)[0]) * M6,
        (o[1] - doblar(cx, b.lg[1])[1]) * M6,
        (doblar(b.lg[2], cy)[0] - o[0]) * M6
      ],
      q = b.q;
    b.lt = [d[(q + 1) % 4], d[(q + 3) % 4], d[(q + 2) % 4]].map(r2);
  } // lt: el terreno en metros, visto desde la casa: cuánto hay hasta el borde a su izquierda, a su derecha y al fondo
  // por dónde se entra a cada casa: la gente por la puerta, el auto por la cochera. Si la casa tiene la calle al frente, cada uno sale derecho; si no, pasan por el costado
  function accesos(ids) {
    const en1 = (id, x, y) => plano(...enc3(id, x, y));
    for (const id of ids || Object.keys(PLACES)) {
      const b = PLACES[id];
      if (b.t !== 'casa') continue;
      const Y = b.y + b.d,
        R1 = b.road;
      if (b.k === 'villa') {
        const s = b.y < TIE,
          p = s ? en1(id, b.x + b.w * 0.45, Y + 0.06) : en1(id, b.x + b.w + 0.07, b.y + b.d * 0.5);
        b.acc = s ? [p, [p[0], TIE], ...SENDA] : [p, [p[0] + 0.12, p[1]], [p[0] + 0.12, TIE], ...SENDA];
        continue;
      }
      const g = b.x + b.w - 0.33,
        p = en1(id, b.x + b.w * 0.42 + 0.15, Y + 0.06),
        a = en1(id, g, Y - 0.42),
        z = en1(id, g, Y + 0.1),
        libre = R1 > Y && !Object.values(PLACES).some(o => o !== b && o.y > Y - 0.1 && o.y < R1 && o.x < b.x + b.w && o.x + o.w > b.x),
        fin = R1 === CAL ? [[RX[RX.length - 1], CAL]] : [];
      b.gx = z[0];
      if (b.q & 1) {
        b.acc = [p, [R1, p[1]]];
        b.coch = [
          [a[0], z[1]],
          [R1, z[1]]
        ];
        continue;
      }
      if (libre || b.q !== undefined) {
        b.acc = [p, [p[0], R1], ...fin];
        b.coch = [[z[0], a[1]], [z[0], R1], ...fin];
        continue;
      }
      const l = Y + 0.23,
        s = b.x + b.w + 0.3,
        angosto = Object.values(PLACES).some(o => o !== b && o.y > Y - 0.1 && o.y < R1 && o.x < s + 0.15 && o.x + o.w > s - 0.15),
        q = RX.find(k => Math.abs(k - s) < 0.62) || (angosto && RX.find(k => Math.abs(k - b.x + 0.3) < 0.62)),
        sale = q ? [[q, l]] : [[s, l], [s, R1], ...fin];
      b.acc = [p, [p[0], l], ...sale];
      b.coch = [[z[0], a[1]], [z[0], l], ...sale];
    }
  }
  const RIG = {},
    rig = id => {
      const b = PLACES[id];
      RIG[id] = marco(
        b.x + b.w / 2,
        b.y + b.d / 2,
        undefined,
        (b.t === 'casa' ? (((b.i * 37) % 11) - 5) * (b.k === 'villa' ? 0.025 : b.vx ? 0.004 : 0.011) : 0) + ((b.q || 0) * Math.PI) / 2
      );
    };
  for (const id in PLACES) rig(id);
  const enc3 = (id, x, y) => {
    const r = RIG[id],
      u = x - r.x,
      v = y - r.y;
    return [r.X + u * r.c - v * r.s, r.Y + u * r.s + v * r.c];
  }; // un punto del lugar, ya girado con él
  accesos();

  // Recorrido del barco: entra por el lado opuesto a la represa, se arrima de costado al muelle, y recién al irse se separa, gira en el lugar y vuelve por donde vino
  const RUTA = (() => {
    const lee = K => {
      const l = [];
      for (let i = 0; i < K.length - 1; i++) {
        const a = K[Math.max(0, i - 1)],
          b = K[i],
          d = K[i + 1],
          e = K[Math.min(K.length - 1, i + 2)];
        for (let j = 0; j < 40; j++) {
          const t = j / 40,
            f = k =>
              0.5 *
              (2 * b[k] +
                (d[k] - a[k]) * t +
                (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t +
                (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t);
          l.push([f(0), f(1)]);
        }
      }
      l.push(K[K.length - 1]);
      const s = [0];
      for (let i = 1; i < l.length; i++) s.push(s[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
      const T = s[s.length - 1],
        en = x => {
          x = Math.max(0, Math.min(T, x));
          let i = 1;
          while (i < s.length - 1 && s[i] < x) i++;
          const t = (x - s[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]),
            p = l[i - 1],
            q = l[i];
          return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        };
      return k => {
        const p = en(k * T),
          m = en(k * T - 1.1),
          n = en(k * T + 1.1);
        return [...p, Math.atan2(n[1] - m[1], n[0] - m[0])];
      };
    };
    const M = [19.9, 23.62],
      A = 26.1,
      ida = lee([
        [70, 28.2],
        [54, 28.2],
        [40, 28],
        [30, 26.6],
        [24, A],
        [19.9, A]
      ]),
      G = 26.85,
      vuelta = lee([
        [19.9, G],
        [25, 27.1],
        [32, 27.9],
        [40, 28.2],
        [54, 28.2],
        [70, 28.2]
      ]),
      rumbo = vuelta(0)[2],
      suave = t => t * t * (3 - 2 * t);
    return u => {
      if (u < 0.32) {
        const t = u / 0.32,
          [x, y, a] = ida(1 - Math.pow(1 - t, 1.8));
        return [x, y, a, 1 - t];
      }
      if (u < 0.39) return [M[0], A + (M[1] - A) * suave((u - 0.32) / 0.07), Math.PI, 0];
      if (u < 0.52) return [...M, Math.PI, 0];
      if (u < 0.6) return [M[0], M[1] + (G - M[1]) * suave((u - 0.52) / 0.08), Math.PI, 0];
      if (u < 0.75) return [M[0], G, Math.PI + (rumbo - Math.PI) * suave((u - 0.6) / 0.15), 0];
      const t = (u - 0.75) / 0.25,
        [x, y, a] = vuelta(0.12 * t + 0.88 * Math.pow(t, 2.2));
      return [x, y, a, Math.min(1, t * 1.5)];
    };
  })();

  // ───── árboles: cada especie tiene su forma y cambia con la estación ─────
  const SPECIES = ['fresno', 'fresno', 'jacaranda', 'tipa', 'lapacho', 'pino', 'sauce', 'palmera'];
  function leafCol(k, m) {
    return k === 'jacaranda'
      ? m === 10 || m === 11
        ? '#8a6fc4'
        : '#4f8f48'
      : k === 'lapacho'
        ? m === 7 || m === 8
          ? '#e07aa6'
          : '#5b9a45'
        : k === 'fresno'
          ? m >= 4 && m <= 6
            ? '#d9a02e'
            : '#4b9445'
          : k === 'tipa'
            ? m === 10 || m === 11
              ? '#a9ad3a'
              : '#3f8343'
            : k === 'sauce'
              ? '#7fae4c'
              : k === 'pino'
                ? '#2f6b4b'
                : '#4a8f4a';
  }

  // ───── suelo ─────
  // río ancho con orilla irregular, muelle de hormigón frente al puerto e islas bajas enfrente
  const ISLAS = [
    [3, 33.6, 7, 1.7],
    [-5.6, 31.4, 3, 0.9],
    [20.5, 32, 5.4, 1.35],
    [37, 34, 7, 1.7],
    [-27, 32.5, 5, 1.6],
    [11.5, 36.9, 3.4, 0.7],
    [52, 31, 5, 1.2]
  ];
  const enIsla = (x, y, m = 0) => ISLAS.some(([a, b, u, v]) => ((x - a) / (u + m)) ** 2 + ((y - b) / (v + m)) ** 2 < 1);
  const WEST = -7.6,
    HW = y => (y === 9 ? 73 : y === 14 ? 37.2 : 23.2) - WEST,
    VY = 23.4;
  const lotUse = k => {
    if (!W) return 'granos';
    const n = Math.round((8 * W.r.cam) / 100);
    return k < 8 ? (k < n ? 'vacas' : 'granos') : k < 10 ? 'vacas' : 'huerta';
  };
  const CO = [4.3 + QX, -9 + QY, 17.2, 7.1]; // el predio del country: x, y, ancho, fondo
  const POSTES = [
    [24.8, 20.75],
    [28.66, 20.8],
    [28.7, 22.6],
    [31.75, 22.62],
    [35, 22.66]
  ];
  TREES.forEach((t, i) => {
    if (!t[2]) t[2] = SPECIES[(i * 5 + 2) % 8] === 'sauce' ? 'fresno' : SPECIES[(i * 5 + 2) % 8];
  });
  {
    // sauces en la ribera, arbolado de las veredas, jacarandás en el cantero de la avenida y montes en las afueras
    let s = 29;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647,
      S3 = [0.7, 0.85, 1, 1.15],
      lib = (x, y, m = 0.5) =>
        !Object.values(PLACES).some(b => {
          const c = caj(b);
          return x > c[0] - m && x < c[2] + m + 0.3 && y > c[1] - m && y < c[3] + m;
        }) && !LOTS.some(l => x > l.x - 0.3 && x < l.x + l.w + 0.3 && y > l.y - 0.3 && y < l.y + l.d + 0.3);
    for (let x = -30; x < 70; x += 1.3 + rnd() * 2.6)
      if ((x < 11 && (x < -12.6 || x > -7)) || x > 27.6) {
        const y = orilla(x) - 0.45 - rnd() * 0.35;
        if (lib(x, y, 0.25)) TREES.push([x, y, rnd() < 0.72 ? 'sauce' : 'fresno', S3[(1 + rnd() * 3) | 0]]);
      }
    for (const [x, l] of [
      [-6.2, 9.6],
      [6.2, 9.6],
      [18.2, 3.6],
      [24.4, 9.6]
    ])
      for (let i = 0; i <= l; i += 1.8) TREES.push([x + i, 9, (i / 1.8) % 3 === 2 ? 'palmera' : 'jacaranda', 0.7]);
    {
      const [x0, y0, x1, y1] = PZR,
        cx = (x0 + x1) / 2,
        cy = (y0 + y1) / 2,
        an = x1 - x0,
        al = y1 - y0,
        hi = Math.hypot(an, al),
        ES = ['jacaranda', 'tipa', 'lapacho', 'palmera'],
        paso = (x, y) =>
          Math.abs((x - x0) * al - (y - y0) * an) / hi < 0.55 ||
          Math.abs((x - x0) * al - (y1 - y) * an) / hi < 0.55 ||
          Math.abs(x - cx) < 0.5 ||
          Math.abs(y - cy) < 0.5 ||
          Math.hypot(x - cx, y - cy) < 1.6;
      let k = 0; // la plaza: una hilera de árboles en el borde y otros sueltos en los canteros, sin pisar los senderos ni la fuente
      for (let x = x0 + 0.55; x < x1 - 0.5; x += 1.37)
        for (const y of [y0 + 0.55, y1 - 0.55]) if (!paso(x, y)) TREES.push([x, y, ES[k++ % 4], 1]);
      for (let y = y0 + 1.9; y < y1 - 1.8; y += 1.37)
        for (const x of [x0 + 0.55, x1 - 0.55]) if (!paso(x, y)) TREES.push([x, y, ES[k++ % 4], 1]);
      for (let i = 0; i < 30; i++) {
        const x = x0 + 1.5 + rnd() * (an - 3),
          y = y0 + 1.5 + rnd() * (al - 3);
        if (!paso(x, y) && !TREES.some(t => Math.hypot(t[0] - x, t[1] - y) < 1.1)) TREES.push([x, y, ES[k++ % 4], S3[(1 + rnd() * 3) | 0]]);
      }
    }
    for (const m of ORDEN)
      for (let i = 0; i < 7; i++) {
        const g = TRAZADO.fondo + 1,
          x = m.xw + g + rnd() * (m.xe - m.xw - 2 * g),
          y = m.N + g + rnd() * (m.S - m.N - 2 * g);
        if (m.xe - m.xw > 2 * g + 1 && lib(x, y, 0.6) && !TREES.some(t => Math.hypot(t[0] - x, t[1] - y) < 0.9))
          TREES.push([x, y, ['fresno', 'tipa', 'lapacho', 'fresno', 'jacaranda'][i % 5], S3[(rnd() * 4) | 0]]);
      } // y en el corazón de cada manzana, los árboles de los fondos
    const pasa = (x, y) => Object.values(PLACES).some(b => b.acc.some(([p, q]) => Math.abs(p - x) < 0.4 && Math.abs(q - y) < 0.8));
    for (const y of RY)
      if (y !== 9)
        for (let x = -6.8; x < 22.4; x += 1.45)
          for (const o of [-1, 1].map(s => s * desde(y, corte(y).as + 0.55)))
            if (rnd() < 0.38 && !RX.some(q => Math.abs(q - x) < 0.9) && !pasa(x, y + o))
              TREES.push([x, y + o, ['fresno', 'tipa', 'lapacho'][(rnd() * 3) | 0], S3[(rnd() * 2) | 0]]);
    for (const q of RX)
      for (let y = -0.4; y < 21.5; y += 1.45)
        for (const o of [-1, 1].map(s => s * desde(q, 5.95)))
          if (
            rnd() < 0.3 &&
            !RY.some(k => Math.abs(k - y) < 0.9) &&
            !(q >= RX[RX.length - 2] && Math.abs(y - RUR) < 0.9) &&
            !(q === 5 && y > 4.5 && y < 7.5) &&
            !pasa(q + o, y)
          )
            TREES.push([q + o, y, ['fresno', 'jacaranda', 'lapacho'][(rnd() * 3) | 0], S3[(rnd() * 2) | 0]]);
    for (let i = 0; i < 70; i++) {
      const x = -32 + rnd() * 100,
        y = -22 + rnd() * 44,
        k = (2 + rnd() * 6) | 0;
      if ((x > -9.5 && x < 38 && y > -1.6) || (x > XS[0] - 3 && x < 24 && y > YS[0] - 3)) continue;
      for (let j = 0; j < k; j++) {
        const u = x + (rnd() - 0.5) * 2.4,
          v = y + (rnd() - 0.5) * 1.8;
        if (
          Math.abs(v - 9) < 1 ||
          v > orilla(u) - 0.7 ||
          (x > 23 && x < 40 && v > -0.6 && u < 40) ||
          (u > 3.6 + QX && u < 22.2 + QX && v > -10.6 && v < -1.4) ||
          (u > XS[0] - 1 && u < 24 && v > YS[0] - 1) ||
          !lib(u, v)
        )
          continue;
        TREES.push([u, v, ['fresno', 'tipa', 'pino', 'fresno'][(i + (j > 3)) % 4], S3[(rnd() * 4) | 0]]);
      }
    }
    for (const [a, b, u, v] of ISLAS)
      for (let i = 0; i < u * 1.7; i++) {
        const t = rnd() * 6.28,
          k = 0.5 + rnd() * 0.35;
        TREES.push([a + Math.cos(t) * u * k, b + Math.sin(t) * v * k, rnd() < 0.7 ? 'sauce' : 'tipa', S3[(rnd() * 3) | 0]]);
      }
    for (let i = 0; i < 40; i++) {
      const x = -36 + rnd() * 100;
      TREES.push([x, lejos(x) + 0.5 + rnd() * 3, 'sauce', S3[(rnd() * 4) | 0]]);
    }
  }
  {
    // nada plantado donde se pasa, y el arbolado del country
    for (const [x, y, k] of [
      [4.8, -8.7],
      [8.6, -8.7],
      [12.6, -8.7],
      [16.6, -8.7],
      [21, -8.6],
      [21.1, -6.6],
      [4.7, -6.2],
      [4.9, -4.2, 'palmera'],
      [9.9, -2.4, 'palmera'],
      [7.4, -2.3],
      [9.8, -4.2],
      [12.4, -4.2, 'palmera'],
      [18.4, -4.2],
      [19.8, -2.5],
      [21, -4.2],
      [20.9, -2.3, 'jacaranda'],
      [12.9, -2.4],
      [17.9, -2.5, 'jacaranda'],
      [28.2, 24.1, 'sauce'],
      [35.2, 24, 'sauce'],
      [35.6, 21.9]
    ])
      TREES.push(y < 0 ? [x + QX, y + QY, k || 'pino', k ? 0.85 : 0.7] : [x, y, k || 'pino', k ? 0.85 : 0.7]);
    const cerca = (x, y, q, m) =>
        q.some(([a, b], i) => {
          const z = q[i + 1];
          if (!z) return false;
          const u = z[0] - a,
            v = z[1] - b,
            t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
          return Math.hypot(a + u * t - x, b + v * t - y) < m;
        }),
      pisa = (x, y) =>
        Object.values(PLACES).some(b => {
          const c = caj(b);
          return b.t !== 'casa'
            ? b.t !== 'plaza' && x > c[0] - 0.2 && x < c[2] + 0.2 && y > c[1] - 0.2 && y < c[3] + 0.2
            : (x > c[0] - 0.15 && x < c[2] + 0.15 && y > c[1] - 0.1 && y < c[3] + 0.1) ||
                [b.acc, b.coch].some(
                  q =>
                    q &&
                    cerca(
                      x,
                      y,
                      q.length > 4
                        ? q.slice(0, 3)
                        : q.map((z, i) =>
                            i === q.length - 1 && b.road !== CAL
                              ? [z[0], z[1] + (z[1] > q[i - 1][1] ? -0.3 : z[1] < q[i - 1][1] ? 0.3 : 0)]
                              : z
                          ),
                      0.27
                    )
                );
        }) ||
        cerca(x, y, [[36.2, TIE], ...SENDA], 0.42) ||
        (y > CAL - 0.5 && y < CAL + 0.5 && x > 23 && x < 20.8 + QX);
    const libreA = (x, y) => {
      const q = [
        [34.6, 14.9],
        [112, 14.9],
        [112, 21.9],
        [34.6, 21.9]
      ].map(z => plano(...enc3('aero', ...z)));
      return x < q[0][0] || x > q[1][0] || y < Math.min(q[0][1], q[1][1]) || y > Math.max(q[2][1], q[3][1]);
    };
    for (let i = TREES.length; i--; ) if (pisa(TREES[i][0], TREES[i][1]) || !libreA(TREES[i][0], TREES[i][1])) TREES.splice(i, 1);
  }
  const LAMPS = [];
  for (const x of [6.6, 9.6, 12.4, 15.6, 18.8]) LAMPS.push([x + QX, CAL - desde(CAL, 5.3)]);
  for (let x = -6.8; x < 10; x += 3.1) LAMPS.push([x, orilla(x) - 1.3]);
  for (const x of RX) for (const y of RY) LAMPS.push([x + desde(x, 7.15), y + desde(y, corte(y).ac - 0.25)]);
  for (const y of RY) for (const x of [8, 11, 14, 20, 2, -1, -4]) LAMPS.push([x + 0.3, y - desde(y, corte(y).as + 0.5)]);
  for (const x of RX) for (const y of [1.5, 4, 6.5, 11.5, 16.5]) LAMPS.push([x + desde(x, corte(x).as + 0.5), y + 0.3]);
  for (const x of XS)
    for (const y of YS) if (!(RX.includes(x) && RY.includes(y))) LAMPS.push([x + desde(x, 7.15), y + desde(y, corte(y).ac - 0.25), x, y]); // uno por esquina; los de las calles que todavía no existen quedan guardados (el tercero y el cuarto dicen de qué esquina son)

  function asienta() {
    const l = ORDEN.filter(m => !m.ids.some(id => W && W.a[id]) && !m.lc.some(id => W && W.sed && W.sed[id])).slice(0, 2),
      k = l.map(m => m.k).join(';');
    if (l.length < 2 || k === LOT) return;
    loteoEn(l);
    for (const id of Motor.BARRIO) rig(id);
    accesos(Motor.BARRIO);
    RED = null;
  } // se fija dónde queda el borde en este pueblo y pone ahí el loteo
  // ───── la red de calles: las del centro están siempre; las demás se abren donde ya vive alguien en la manzana. De cada calle se sabe de dónde a dónde llega (rx: las que van de norte a sur; ry: las que cruzan) ─────
  let RED = null;
  const SUR = 22.4,
    ESTE0 = RX[RX.length - 1],
    finE = y => (y === CAL ? ESTE0 + 1.2 : RY.includes(y) || y === RUR ? WEST + Math.min(HW(y), 52) : ESTE0 + 0.2);
  function red(ya) {
    const d = W ? W.day : -1;
    if (RED && !ya && RED.W === W && RED.d === d && RED.solo === solo) return RED;
    const rx = {},
      ry = {},
      ab = [],
      une = (o, q, a, b) => {
        const z = o[q];
        if (!z) o[q] = [a, b];
        else {
          z[0] = Math.min(z[0], a);
          z[1] = Math.max(z[1], b);
        }
      };
    for (const x of RX) une(rx, x, RY[0], SUR);
    for (const y of RY) une(ry, y, RX[0], finE(y));
    une(ry, RUR, RX[RX.length - 2], finE(RUR));
    une(rx, ESTE0, CAL, SUR);
    une(ry, CAL, ESTE0, finE(CAL)); // la última calle sube hasta la entrada del country
    if (W && !solo)
      for (const k in MANZ) {
        const m = MANZ[k];
        if (m.ids.every(campo) && m.lo.every(campo) && m.lc.every(campo)) continue;
        ab.push(k);
        une(rx, m.xw, m.N, m.S);
        une(rx, m.xe, m.N, m.S);
        for (const y of [m.N, m.S]) une(ry, y, m.xw, m.xe > ESTE0 - 0.01 ? finE(y) : m.xe);
      }
    return (RED = { W, d, solo, rx, ry, ab, k: ab.join(), XL: XS.filter(x => rx[x]), YL: YS.filter(y => ry[y]) });
  }
  const enX = (R, x, y) => {
      const z = R.rx[x];
      return !!z && y > z[0] - 0.01 && y < z[1] + 0.01;
    },
    enY = (R, y, x) => {
      const z = R.ry[y];
      return !!z && x > z[0] - (y === 9 ? 3 : 0.01) && x < z[1] + 0.01;
    },
    cruce = (R, x, y) => enX(R, x, y) && enY(R, y, x);
  const enRed = (R, p, q) =>
    (Math.abs(p[0] - q[0]) < 0.01 && enX(R, p[0], p[1]) && enX(R, p[0], q[1])) ||
    (Math.abs(p[1] - q[1]) < 0.01 && enY(R, p[1], p[0]) && enY(R, p[1], q[0])); // ¿hay calle derecho de un punto al otro?
  const esquinas = (R, s, e, m) => {
    const l = [],
      x0 = Math.min(s[0], e[0]) - m,
      x1 = Math.max(s[0], e[0]) + m,
      y0 = Math.min(s[1], e[1]) - m,
      y1 = Math.max(s[1], e[1]) + m;
    for (const x of R.XL) if (x > x0 && x < x1) for (const y of R.YL) if (y > y0 && y < y1 && cruce(R, x, y)) l.push([x, y]);
    return l;
  }; // las esquinas entre dos puntos, con m casillas de margen
  // ───── caminatas por la grilla de calles ─────
  function route(a, b) {
    const A = PLACES[a].acc,
      B = PLACES[b].acc,
      s = A[A.length - 1],
      e = B[B.length - 1],
      ig = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01,
      R = red();
    if (a !== b && ig(s, e) && A.length > 2 && B.length > 2) {
      let i = A.length - 1,
        j = B.length - 1;
      while (i > 2 && j > 2 && ig(A[i - 1], B[j - 1])) {
        i--;
        j--;
      }
      const p = A[i - 1],
        q = B[j - 1],
        c = A[i],
        rec =
          (Math.abs(p[0] - c[0]) < 0.01 && Math.abs(q[0] - c[0]) < 0.01) || (Math.abs(p[1] - c[1]) < 0.01 && Math.abs(q[1] - c[1]) < 0.01);
      return [...A.slice(0, i), ...(rec ? [] : [c]), ...B.slice(0, j).reverse()];
    } // dos casas que salen por la misma calle no van hasta la esquina y vuelven
    let mid = [s, e];
    for (const m of [6.2, 1e3]) {
      const nodes = [s, e, ...esquinas(R, s, e, m)],
        D = nodes.map(() => 1e9),
        pr = [],
        done = [];
      D[0] = 0; // primero con las esquinas que quedan de camino; si no alcanza, con todas
      for (;;) {
        let u = -1;
        D.forEach((d, i) => {
          if (!done[i] && d < 1e9 && (u < 0 || d < D[u])) u = i;
        });
        if (u < 0 || u === 1) break;
        done[u] = 1;
        nodes.forEach((n, v) => {
          if (v !== u && enRed(R, nodes[u], n)) {
            const d = D[u] + Math.hypot(n[0] - nodes[u][0], n[1] - nodes[u][1]);
            if (d < D[v]) {
              D[v] = d;
              pr[v] = u;
            }
          }
        });
      }
      if (D[1] < 1e9) {
        mid = [];
        for (let v = 1; v !== undefined; v = pr[v]) mid.unshift(nodes[v]);
        break;
      }
    }
    if (PLACES[a].k === 'villa' && PLACES[b].k === 'villa') {
      const i = A.length - 4,
        j = B.length - 4;
      return [...A.slice(0, i + 1), ...B.slice(0, j + 1).reverse()];
    }
    return [...A, ...mid.slice(1), ...B.slice(0, -1).reverse()];
  }
  // ───── autos, camiones y gente a pie: cada uno sigue una curva en metros, y con ese mismo lugar y ese mismo giro se dibuja y se mira si toca a otro ─────
  // Los autos son de cada hogar: están en su casa, en la calle con quien maneja, o estacionados donde los dejó.
  let garage = {},
    cruces = {},
    nv = 0;
  const KOL = h => ['#c8402c', '#eceae3', '#3b5f8a', '#2f3b40', '#d9a02e', '#5a8f7a', '#9aa1a4', '#7a3b4a'][(+h.slice(1) * 5) % 8];
  const MED = {
    auto: [4.46, 1.84, 1.3, 1.3],
    furgon: [5.45, 1.98, 1.8, 1.65],
    camion: [8.2, 2.45, 3.02, 2.2],
    colectivo: [11, 2.5, 3.15, 2.55]
  }; // largo, ancho y a qué distancia del centro van los ejes
  const FRENO = 2.2,
    ENTRA = 8,
    met = (x, y) => {
      const q = doblar(x, y);
      return [q[0] * M6, q[1] * M6];
    },
    liso = t => ((t = cl01(t)), t * t * (3 - 2 * t));
  const flete = o => {
    const a = o.at === 'ext' || o.at === 'puerto' ? o.to : o.at,
      b = o.to;
    return a === 'gas' || a === 'hidro'
      ? ['camion', 'cisterna']
      : /^(estan|coop|acei|cant)$/.test(a)
        ? ['camion', 'tolva']
        : /^(farm|ropa|tele|pelu|clin|limp|tall|hosp)$/.test(a) || /^(farm|ropa|bar|clin|pelu|hosp)$/.test(b)
          ? ['furgon']
          : ['camion', 'caja'];
  }; // qué vehículo va según de dónde sale
  function tramo(a, b) {
    // por qué calle va ese tramo. v: 1 si va a lo largo de y; c: sus medidas; t: es de tierra
    if (Math.abs(a[0] - b[0]) < 0.01) {
      if (XS.includes(a[0])) return { v: 1, q: a[0], c: corte(a[0]) };
      if (a[0] === SENDA[0][0]) return { v: 1, t: 1 };
    }
    if (Math.abs(a[1] - b[1]) < 0.01) {
      if (YS.includes(a[1])) return { v: 0, q: a[1], c: a[1] === CAL && Math.max(a[0], b[0]) > ESTE0 + 1.3 ? CORTE.privada : corte(a[1]) };
      if (a[1] === TIE || a[1] === SENDA[1][1]) return { v: 0, t: 1, q: a[1] };
    }
    return null;
  }
  const NUDOS = [];
  for (const x of XS)
    for (const y of YS)
      if (!(y === RUR && x < RX[RX.length - 2]) && !(y === CAL && x < ESTE0))
        NUDOS.push({ k: x + '_' + y, m: met(x, y), r: y === 9 ? 10.6 : 9.8 });
  function traza(nodos, auto, mano = 1, corre = 0, ini = null, fin = null) {
    // de la lista de esquinas a la curva: los vehículos por su carril, la gente por la vereda. ini y fin: si sale o llega a un lugar para estacionar
    const N = [nodos[0]];
    for (const n of nodos) {
      const p = N[N.length - 1];
      if (Math.hypot(n[0] - p[0], n[1] - p[1]) > 0.004) N.push(n);
    }
    if (N.length < 2) N.push([N[0][0] + 0.02, N[0][1]]);
    const R = [];
    for (let i = 0; i + 1 < N.length; i++) {
      const a = N[i],
        b = N[i + 1],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        t = tramo(a, b),
        m = !t ? 0 : auto ? (t.t ? t.ca || 1 : t.c.ca) : mano * ((t.t ? t.pe || (t.q === TIE ? 0.7 : 2) : t.c.pe) + corre),
        g = Math.sign(m) * (t && !t.t ? desde(t.q, Math.abs(m)) : Math.abs(m) / M6),
        o = [-d[1] * g, d[0] * g],
        z = R[R.length - 1];
      if (z && z.d[0] * d[0] + z.d[1] * d[1] > 0.9999 && Math.hypot(z.o[0] - o[0], z.o[1] - o[1]) < 0.001) {
        z.b = b;
        continue;
      }
      R.push({ a, b, d, o, t, ca: m });
    }
    const V = [{ p: [R[0].a[0] + R[0].o[0], R[0].a[1] + R[0].o[1]] }];
    for (let i = 1; i < R.length; i++) {
      const A = R[i - 1],
        B = R[i],
        x = A.d[0] * B.d[1] - A.d[1] * B.d[0],
        p = [A.b[0] + A.o[0], A.b[1] + A.o[1]],
        q = [B.a[0] + B.o[0], B.a[1] + B.o[1]];
      if (Math.abs(x) < 0.03) {
        if (auto && A.d[0] * B.d[0] + A.d[1] * B.d[1] < 0) V.push({ u: 1, p, q, n: B.a, A });
        else V.push({ p, T: 0.3 }, { p: q, T: 0.3 });
        continue;
      }
      const t = ((q[0] - p[0]) * B.d[1] - (q[1] - p[1]) * B.d[0]) / x,
        ca = A.t && B.t;
      V.push({
        p: [p[0] + A.d[0] * t, p[1] + A.d[1] * t],
        T: !auto ? 0.6 : !ca ? (A.t || B.t ? 4.5 : 3) : A.t.t || B.t.t || (!A.t.c.es && !B.t.c.es) ? 4 : 6.7,
        ma: auto && !ca
      });
    }
    {
      const z = R[R.length - 1];
      V.push({ p: [z.b[0] + z.o[0], z.b[1] + z.o[1]] });
    }
    const P = [],
      ma = [],
      paso = auto ? 1.2 : 5,
      pone = q => {
        const z = P[P.length - 1];
        if (!z || Math.hypot(q[0] - z[0], q[1] - z[1]) > 0.02) P.push(q);
      };
    for (const v of V) {
      v.m = met(...v.p);
      if (v.u) {
        const n = met(...v.n),
          d = [v.A.d[0], v.A.d[1]],
          r = [-d[1], d[0]],
          w = 4.7,
          c = v.A.ca,
          L = 10;
        v.pts = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8,
            k = c + (w - c) * liso(t);
          v.pts.push([n[0] + r[0] * k - d[0] * L * (1 - t), n[1] + r[1] * k - d[1] * L * (1 - t)]);
        }
        for (let i = 1; i < 14; i++) {
          const a = (i / 14) * Math.PI;
          v.pts.push([n[0] + r[0] * w * Math.cos(a) + d[0] * w * Math.sin(a), n[1] + r[1] * w * Math.cos(a) + d[1] * w * Math.sin(a)]);
        }
        for (let i = 8; i >= 0; i--) {
          const t = i / 8,
            k = c + (w - c) * liso(t);
          v.pts.push([n[0] - r[0] * k - d[0] * L * (1 - t), n[1] - r[1] * k - d[1] * L * (1 - t)]);
        }
      }
    }
    const ent = v => (v.u ? v.pts[0] : v.m),
      sal = v => (v.u ? v.pts[v.pts.length - 1] : v.m),
      nl = V.length - 1;
    const largo = V.slice(1).map((v, i) => {
      const a = sal(V[i]),
        b = ent(v);
      return Math.hypot(b[0] - a[0], b[1] - a[1]);
    });
    pone(V[0].m);
    for (let i = 1; i <= nl; i++) {
      const v = V[i],
        w = V[i - 1],
        a = sal(w),
        b = ent(v),
        l = largo[i - 1] || 1e-6,
        u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        T1 = i === nl || v.u ? 0 : Math.min(v.T, l * (i === 1 ? 0.95 : 0.48), largo[i] * (i === nl - 1 ? 0.95 : 0.48)),
        T0 = w.T1 || 0,
        g0 = w.u ? null : w.p,
        k = Math.max(1, Math.ceil(l / paso));
      for (let j = 1; j < k; j++) {
        const t = j / k;
        if (t * l <= T0 + 0.05 || t * l >= l - T1 - 0.05) continue;
        pone(g0 && !v.u ? met(w.p[0] + (v.p[0] - w.p[0]) * t, w.p[1] + (v.p[1] - w.p[1]) * t) : [a[0] + u[0] * l * t, a[1] + u[1] * l * t]);
      }
      if (v.u) {
        const s = P.length;
        v.pts.forEach(pone);
        ma.push([s, P.length - 1]);
      } else if (i === nl) pone(b);
      else {
        v.T1 = T1;
        const c = V[i + 1],
          e = ent(c),
          le = largo[i] || 1e-6,
          z = [(e[0] - b[0]) / le, (e[1] - b[1]) / le],
          p0 = [b[0] - u[0] * T1, b[1] - u[1] * T1],
          p3 = [b[0] + z[0] * T1, b[1] + z[1] * T1],
          K = 0.5523,
          n = auto ? 12 : 3,
          s = P.length;
        for (let j = 0; j <= n; j++) {
          const t = j / n,
            f = 1 - t,
            A = f * f * f,
            B = 3 * f * f * t,
            C = 3 * f * t * t,
            D = t * t * t;
          pone([0, 1].map(h => A * p0[h] + B * (p0[h] + u[h] * T1 * K) + C * (p3[h] - z[h] * T1 * K) + D * p3[h]));
        }
        if (v.ma) ma.push([s, P.length - 1]);
      }
    }
    const mide = () => {
      const s = [0];
      for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      return s;
    };
    let s = mide();
    const L0 = s[s.length - 1],
      tg = i => {
        const a = P[Math.max(0, i - 1)],
          b = P[Math.min(P.length - 1, i + 1)],
          m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [(b[0] - a[0]) / m, (b[1] - a[1]) / m];
      };
    if (ini || fin) {
      const n = P.map((_, i) => tg(i)),
        z0 = ini ? corte(ini.q) : null,
        z1 = fin ? corte(fin.q) : null;
      P.forEach((p, i) => {
        let k = 0;
        if (ini) k += (z0.es - z0.ca) * (1 - liso(s[i] / ENTRA));
        if (fin) k += (z1.es - z1.ca) * (1 - liso((L0 - s[i]) / ENTRA));
        if (k) {
          p[0] -= n[i][1] * k;
          p[1] += n[i][0] * k;
        }
      });
      s = mide();
    }
    const tr = { p: P, s, L: s[s.length - 1] };
    if (!auto) return tr;
    tr.ma = ma.map(([a, b]) => [s[a] - 4, s[b] + 2]);
    if (ini) tr.ma.push([0, ENTRA + 1]);
    if (fin) tr.ma.push([tr.L - ENTRA - 3, tr.L]);
    tr.v = P.map((p, i) => {
      if (!i || i === P.length - 1) return 9;
      const a = tg(i - 1),
        b = tg(Math.min(P.length - 1, i + 1)),
        g =
          Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) /
          Math.max(0.3, s[Math.min(P.length - 1, i + 1)] - s[i - 1]);
      return Math.max(2, Math.sqrt(1.9 / Math.max(0.02, g)));
    });
    tr.cr = [];
    let bx0 = 1e9,
      bx1 = -1e9,
      by0 = 1e9,
      by1 = -1e9;
    for (const p of P) {
      if (p[0] < bx0) bx0 = p[0];
      if (p[0] > bx1) bx1 = p[0];
      if (p[1] < by0) by0 = p[1];
      if (p[1] > by1) by1 = p[1];
    }
    for (const c of NUDOS) {
      if (c.m[0] < bx0 - c.r || c.m[0] > bx1 + c.r || c.m[1] < by0 - c.r || c.m[1] > by1 + c.r) continue;
      let z = null;
      P.forEach((p, i) => {
        if (Math.hypot(p[0] - c.m[0], p[1] - c.m[1]) < c.r) {
          if (!z) {
            z = { k: c.k, a: s[i], b: s[i] };
            tr.cr.push(z);
          }
          z.b = s[i];
        } else z = null;
      });
    }
    tr.cr.sort((a, b) => a.a - b.a);
    return tr;
  }
  function en(tr, x) {
    // el punto de la curva a esa distancia; antes y después de las puntas sigue derecho
    const { p, s } = tr,
      n = p.length - 1;
    let a = 0,
      b = n;
    if (x <= 0) b = 1;
    else if (x >= tr.L) a = n - 1;
    else
      while (b - a > 1) {
        const m = (a + b) >> 1;
        s[m] <= x ? (a = m) : (b = m);
      }
    const k = (x - s[a]) / Math.max(1e-6, s[b] - s[a]);
    return [p[a][0] + (p[b][0] - p[a][0]) * k, p[a][1] + (p[b][1] - p[a][1]) * k];
  }
  const tipoDe = o => (o.car ? 'auto' : o.bus ? 'colectivo' : o.tipo || 'camion'),
    caja3 = (x, y, r, L, A) => ({ x, y, c: Math.cos(r), s: Math.sin(r), r, L: L / 2, A: A / 2 });
  function caja(o, s = o.s) {
    const m = MED[tipoDe(o)],
      f = en(o.tr, s + m[2]),
      t = en(o.tr, s - m[3]),
      k = m[3] / (m[2] + m[3]);
    return caja3(t[0] + (f[0] - t[0]) * k, t[1] + (f[1] - t[1]) * k, Math.atan2(f[1] - t[1], f[0] - t[0]), m[0], m[1]);
  } // los dos ejes van sobre la curva, como un auto de verdad
  function tapa(a, b, m = 0) {
    // ¿se tocan? m: cuánto aire se les pide
    const x = b.x - a.x,
      y = b.y - a.y,
      h = a.L + a.A + b.L + b.A + m;
    if (x > h || x < -h || y > h || y < -h) return false;
    const c = Math.abs(a.c * b.c + a.s * b.s),
      s = Math.abs(a.c * b.s - a.s * b.c);
    return (
      Math.abs(x * a.c + y * a.s) < a.L + b.L * c + b.A * s + m &&
      Math.abs(y * a.c - x * a.s) < a.A + b.L * s + b.A * c + m &&
      Math.abs(x * b.c + y * b.s) < b.L + a.L * c + a.A * s + m &&
      Math.abs(y * b.c - x * b.s) < b.A + a.L * s + a.A * c + m
    );
  }
  const pie = (X, Y) => ({ x: X, y: Y, c: 1, s: 0, L: 0.25, A: 0.25 }),
    CANT = [34.4]; // dónde se puede pegar la vuelta en la avenida, después de las puntas del cantero
  const LUG = {};
  let SITIOS = null; // todos los lugares junto al cordón donde se puede estacionar. d: para qué lado queda mirando; v: 1 si la calle va a lo largo de y; q: qué calle; s: de qué lado; u: a qué altura
  function sitios() {
    if (SITIOS) return SITIOS;
    SITIOS = [];
    const E = [];
    for (const k in PLACES) {
      const b = PLACES[k],
        A = b.coch || (b.t === 'casa' ? null : b.acc);
      if (!A || A.length < 2) continue;
      const z = A.findIndex((n, i) => i && tramoDe(n));
      if (z > 0) E.push([A[z - 1], A[z]]);
    }
    for (const v of [0, 1])
      for (const q of v ? RX : RY)
        for (const s of [1, -1]) {
          const d = v ? -s : s,
            K = v ? RY : RX;
          for (let i = 0; i + 1 < K.length; i++)
            for (let u = K[i] + (d > 0 ? 1.8 : 1.4); u <= K[i + 1] - (d > 0 ? 1.4 : 1.8) + 0.001; u += 0.1) {
              if (v && q >= RX[RX.length - 2] && Math.abs(u - RUR) < 1.8) continue;
              if (
                E.some(
                  ([w, z]) =>
                    Math.abs(z[v ? 0 : 1] - q) < 0.01 && Math.abs(z[v ? 1 : 0] - u) < (Math.sign(w[v ? 0 : 1] - q) === s ? 1 : 1.3)
                )
              )
                continue;
              /* nadie estaciona delante de una salida de autos, ni justo enfrente: quien sale doblando necesita ese lugar */ const o =
                s * desde(q, corte(q).es);
              SITIOS.push({ v, q, s, d, u, x: v ? q + o : u, y: v ? u : q + o });
            }
        }
    return SITIOS;
  }
  function sitios3() {
    // las rayas que separan un lugar de otro, por cuadra y por lado de la calle
    const o = {};
    for (const l of sitios()) {
      const i = (l.v ? RY : RX).findIndex(k => k > l.u),
        k = [l.v, l.q, l.s, i].join(),
        z = (o[k] = o[k] || { v: l.v, q: l.q, s: l.s, u: [], n: [] });
      z.n.push(l.u);
    }
    for (const k in o) {
      const z = o[k];
      z.n.sort((a, b) => a - b);
      let a = z.n[0],
        p = a;
      const fin = b => {
        const L = b - a + 0.95,
          n = Math.max(1, Math.floor(L / 0.95));
        for (let i = 0; i <= n; i++) z.u.push(a - 0.475 + (L * i) / n);
      };
      for (const u of z.n) {
        if (u - p > 0.15) {
          fin(p);
          a = u;
        }
        p = u;
      }
      fin(p);
    }
    return Object.values(o);
  }
  const tramoDe = n => RX.some(q => Math.abs(q - n[0]) < 0.01) || RY.some(q => Math.abs(q - n[1]) < 0.01);
  function lugares(id) {
    if (LUG[id]) return LUG[id];
    const A = PLACES[id].acc,
      e = A[A.length - 1],
      p = A[0],
      f = l => Math.abs(l.x - e[0]) + Math.abs(l.y - e[1]) + 0.4 * Math.hypot(l.x - p[0], l.y - p[1]);
    return (LUG[id] = sitios()
      .filter(l => Math.abs(l.x - e[0]) + Math.abs(l.y - e[1]) < 6)
      .sort((a, b) => f(a) - f(b)));
  }
  const vecino = (a, b) => a.v === b.v && a.q === b.q && a.s === b.s && Math.abs(a.u - b.u) < 1.9,
    hueco = (id, h) =>
      lugares(id).find(
        l => !Object.keys(garage).some(k => k !== h && [garage[k].slot, garage[k].res].some(z => z && z.x !== undefined && vecino(z, l)))
      );
  const quieto = z => {
    const m = marco(z.x, z.y, z.v),
      r = Math.atan2(m.s, m.c) + (z.v ? Math.PI / 2 : 0) + (z.d < 0 ? Math.PI : 0);
    return caja3(m.X * M6, m.Y * M6, r, MED.auto[0], MED.auto[1]);
  };
  function parked(h) {
    // dónde está estacionado el auto de esa casa, en metros. En su cochera no se ve
    const G = garage[h] || { at: h },
      b = PLACES[h];
    if (G.on != null || !b) return null;
    if (G.at !== h && G.slot) return G.slot.b || (G.slot.b = quieto(G.slot));
    if (b.k !== 'villa') return null;
    const m = RIG[h],
      [X, Y] = enc3(h, b.x + 0.56, b.y < TIE ? b.y + b.d + 0.29 : b.y - 0.25);
    return caja3(X * M6, Y * M6, Math.atan2(m.s, m.c), MED.auto[0], MED.auto[1]);
  }
  function calles(s, e, da, db, vuelta, todas) {
    // el camino más corto por la grilla, sin dar la vuelta en el lugar; da y db: en qué sentido se sale y se llega (0: cualquiera), porque el cantero no se cruza
    const R = red(),
      nodes = [s, e, [CANT[0], 9], [R.ry[9][0] - 1.6, 9], ...esquinas(R, s, e, todas ? 1e3 : 12.2)],
      D = {},
      pr = {},
      ya = {},
      on = (p, q) => enRed(R, p, q),
      sen = (p, q) => (Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) ? (q[0] > p[0] ? 1 : 3) : q[1] > p[1] ? 2 : 4),
      sg = g => (g < 3 ? 1 : -1);
    D['0_0'] = 0;
    if (Math.hypot(s[0] - e[0], s[1] - e[1]) < 0.01) return { l: 0, mid: [s] };
    for (;;) {
      let u = null;
      for (const k in D) if (!ya[k] && (u === null || D[k] < D[u])) u = k;
      if (u === null) return todas ? null : calles(s, e, da, db, vuelta, 1);
      ya[u] = 1;
      const [i, g0] = u.split('_').map(Number);
      if (i === 1) {
        const mid = [];
        for (let k = u; k; k = pr[k]) mid.unshift(nodes[+k.split('_')[0]]);
        return { l: D[u], mid };
      }
      nodes.forEach((n, v) => {
        if (v === i || !v || !on(nodes[i], n) || Math.hypot(n[0] - nodes[i][0], n[1] - nodes[i][1]) < 0.01) return;
        const g = sen(nodes[i], n);
        if (g0 && Math.abs(g - g0) === 2 && !vuelta && !(i > 1 && i < 4)) return;
        if ((i === 0 && da && sg(g) !== da) || (v === 1 && db && sg(g) !== db)) return;
        const d = D[u] + Math.hypot(n[0] - nodes[i][0], n[1] - nodes[i][1]) + (g0 && g !== g0 ? 0.3 : 0) + (i > 1 && i < 4 ? 1 : 0),
          k = v + '_' + g;
        if (D[k] === undefined || d < D[k]) {
          D[k] = d;
          pr[k] = u;
        }
      });
    }
  }
  function viaje(a, b, h, slot) {
    // recorrido de un vehículo, desde donde está parado hasta donde va a quedar
    const ac = (id, sl) => {
        if (sl) return { d: sl.d, q: [sl.v ? [sl.q, sl.u] : [sl.u, sl.q]] };
        const B = PLACES[id],
          q = id === h && B.coch ? B.coch : B.acc,
          e = q[q.length - 1],
          p = q[q.length - 2] || e;
        return { d: e[1] === 9 && Math.abs(e[0] - p[0]) < 0.6 ? Math.sign(p[1] - 9) : 0, q };
      },
      sa = a === h ? null : (garage[h] || {}).slot,
      z = ac(a, sa),
      w = ac(b, slot),
      A = z.q,
      B = w.q,
      s = A[A.length - 1],
      e = B[B.length - 1],
      r = calles(s, e, z.d, w.d) || (sa || slot ? null : calles(s, e, 0, 0) || calles(s, e, 0, 0, 1));
    if (!r) return null;
    return { path: [...A, ...r.mid.slice(1), ...B.slice(0, -1).reverse()], ini: sa || null, fin: slot || null };
  }
  let VE = [],
    PI = [],
    ES = [],
    QU = []; // vehículos, gente a pie, autos estacionados y gente parada de este cuadro
  // Cada uno mira solo lo que tiene cerca. Lo que hay en la calle se anota por zonas una vez por cuadro, y quien pregunta recibe lo de su zona y las de al lado, en el mismo orden en que se anotó: da lo mismo que revisar a todos, pero sumar gente o barrios no cambia cuánto mira cada uno. Lo que se mueve en el cuadro se pide con un par de metros de más
  const NADIE = [],
    zonas = (lado = 16) => {
      const m = new Map(),
        F = Math.floor;
      let n = 0;
      return {
        limpia() {
          m.clear();
          n = 0;
        },
        pon(w, x, y) {
          w.nz = n++;
          const q = (F(x / lado) + 8192) * 16384 + F(y / lado) + 8192,
            l = m.get(q);
          if (l) l.push(w);
          else m.set(q, [w]);
        },
        de(x, y, r) {
          let s = null,
            v = 0;
          for (let a = F((x - r) / lado), a1 = F((x + r) / lado); a <= a1; a++)
            for (let b = F((y - r) / lado), b1 = F((y + r) / lado); b <= b1; b++) {
              const l = m.get((a + 8192) * 16384 + b + 8192);
              if (!l) continue;
              if (!s) s = l;
              else {
                if (!v) {
                  s = s.slice();
                  v = 1;
                }
                for (const w of l) s.push(w);
              }
            }
          return !s ? NADIE : v ? s.sort((p, q) => p.nz - q.nz) : s;
        }
      };
    };
  const zV = zonas(),
    zP = zonas(),
    zE = zonas(),
    zQ = zonas();
  let cuadroN = 0;
  const ZONA = 150; // las zonas de VE, PI, ES y QU, y el número de cuadro, para saber si un vehículo está andando en este
  const rueda = o => !!o.path && !o.hold && !(o.fade < 1) && (!!o.car || !o.p),
    PASOF = 1.1,
    cercaDe = (a, b, d) => Math.abs(a.x - b.x) < d && Math.abs(a.y - b.y) < d;
  function futuro(o, D) {
    const l = [];
    for (let k = 1; k * PASOF <= D && o.s + (k - 1) * PASOF < o.tr.L; k++) {
      const s = Math.min(o.tr.L, o.s + k * PASOF);
      l.push({ d: k * PASOF, b: caja(o, s) });
    }
    return l;
  } // por dónde va a pasar su carrocería en los próximos metros
  const enGiro = o => o.tr.ma.some(([a, b]) => o.s + 9 > a && o.s < b);
  function destraba(dt) {
    // si dos o más se frenan entre sí, uno retrocede por donde vino y deja pasar. Primero el que no tiene la esquina; si atrás no hay lugar, el otro, y le cede el turno
    for (const o of VE)
      if (o.atras) {
        const a = o.atras,
          w = a.w;
        if (
          (a.t += dt) > 9 ||
          a.s0 - o.s > 7 ||
          o.s < 0.1 ||
          w.enV !== cuadroN ||
          (a.t > 0.5 && o.sp === 0) ||
          (a.s0 - o.s > 0.8 && !w.fu.some(f => tapa(f.b, o.b, 0.45)))
        ) {
          o.atras = null;
          o.sp = 0;
          o.espera = 7;
          o.quieto = 0;
        }
      }
    for (const o of VE) {
      if (!(o.quieto > 3) || o.atras || o.espera > 0) continue;
      const C = [o];
      let c = o.por;
      while (c && c.tr && c.enV === cuadroN && !C.includes(c) && C.length < 7) {
        C.push(c);
        c = c.por;
      }
      if (c !== o || C.some(w => w.atras || w.espera > 0 || !(w.quieto > 2))) continue;
      const due = w => {
          for (const k in cruces) if (cruces[k].o === w) return k;
          return null;
        },
        sitio = w => {
          for (let d = 0.6; d <= 3; d += 0.6) {
            if (w.s < d) return false;
            const b = caja(w, w.s - d);
            if (
              zV.de(b.x, b.y, 17).some(e => e !== w && pega(e.b, b, w.b)) ||
              zP.de(b.x, b.y, 10).some(e => pega(b, e.b, w.b)) ||
              zE.de(b.x, b.y, 12).some(e => !(w.p && e.h === w.p.h) && pega(e.b, b, w.b))
            )
              return false;
          }
          return true;
        };
      const r = C.filter(sitio).sort((a, b) => !!due(a) - !!due(b) || a.pri - b.pri)[0];
      if (!r) continue;
      const w = C.find(w => w.por === r) || r.por,
        k = due(r);
      r.atras = { w, t: 0, s0: r.s };
      if (k) delete cruces[k];
    }
  }
  function traffic(dt) {
    // cada conductor mira por dónde va a pasar su auto: frena por lo que está ahí y le da el paso a quien ya viene por su calle
    const T = walkers.filter(o => o.car && o.path).concat(trucks.filter(o => o.path));
    ES = [];
    for (const h in garage) if (garage[h].at !== h && garage[h].slot && garage[h].on == null) ES.push({ h, b: parked(h) });
    PI = walkers.concat(foras).filter(o => !o.car && o.path && o.X !== undefined && !o.hold);
    for (const o of PI) o.b = pie(o.X, o.Y);
    QU = walkers.filter(o => !o.path && o.stay > 0 && o.pos && o.X !== undefined && !o.vj);
    cuadroN++;
    zE.limpia();
    for (const e of ES) zE.pon(e, e.b.x, e.b.y);
    zP.limpia();
    for (const o of PI) zP.pon(o, o.X, o.Y);
    zQ.limpia();
    for (const o of QU) zQ.pon(o, o.X, o.Y);
    VE = T.filter(rueda);
    const prep = o => {
      o.b = caja(o);
      o.m = enGiro(o);
      o.fu = futuro(o, (o.sp * o.sp) / 2 / FRENO + o.sp * 0.5 + 7);
      o.pri = (o.m ? 0 : 2) + (o.quieto > 5 ? 1 : 0) + 1 / (2 + o.nv);
      o.enV = cuadroN;
    };
    zV.limpia();
    for (const o of VE) {
      prep(o);
      zV.pon(o, o.b.x, o.b.y);
    }
    for (const k in cruces) {
      const c = cruces[k];
      if (c.o.enV !== cuadroN || c.o.tr !== c.tr || c.o.s - c.o.b.L > c.z.b) delete cruces[k];
    }
    for (const o of T)
      if (o.hold) {
        o.hold += dt;
        const [x0, y0] = en(o.tr, 0),
          Vz = zV.de(x0, y0, ZONA),
          lleno = Vz.length >= 12 || (!o.car && Vz.filter(w => !w.car).length >= 4);
        /* sale si en su zona no hay ya demasiados andando: el tope es por zona, no de todo el pueblo */ if (lleno) {
          o.hold = Math.min(o.hold, 12);
          continue;
        }
        o.s = 0;
        o.sp = 0;
        o.atras = null;
        o.espera = 0;
        o.esq = null;
        o.turno = 0;
        o.tope = null;
        o.pideT = 0;
        o.b = caja(o);
        const fu = [{ d: 0, b: o.b }, ...futuro(o, 13)],
          z = o.tr.cr.find(z => z.a < o.b.L + 12),
          /* si sale a la calle pegado a una esquina, espera adentro a que esté libre: frenado ahí taparía el carril */ mio = e =>
            o.p && e.h === o.p.h,
          Vc = zV.de(o.b.x, o.b.y, 64),
          Ec = zE.de(o.b.x, o.b.y, 34),
          Pc = zP.de(o.b.x, o.b.y, 28);
        if (
          (z && (cruces[z.k] || Vc.some(w => w.esq === z.k && w.turno > 3))) ||
          fu.some(
            f =>
              Vc.some(w => tapa(f.b, w.b, 0.4) || w.fu.some(g => tapa(f.b, g.b, 0.3))) ||
              Ec.some(e => !mio(e) && tapa(f.b, e.b, 0.05)) ||
              (f.d < 5 && Pc.some(w => tapa(f.b, w.b, 0.3)))
          )
        )
          continue;
        o.hold = 0;
        o.quieto = 0;
        o.nv = ++nv;
        if (z) cruces[z.k] = { o, z, tr: o.tr };
        prep(o);
        VE.push(o);
        zV.pon(o, o.b.x, o.b.y);
        if (o.car) garage[o.p.h].on = o.id;
      }
    destraba(dt);
    for (const o of VE) {
      const L = o.b.L,
        tr = o.tr,
        Vc = zV.de(o.b.x, o.b.y, 64),
        want = o === hoverP ? 0 : o.car ? 6.6 : 5.8;
      let lim = Math.min(want, Math.sqrt(2 * 1.6 * Math.max(0, tr.L - o.s)) + 0.35),
        por = null;
      const frena = (d, q) => {
        const v = Math.sqrt(2 * FRENO * Math.max(0, d));
        if (v < lim) {
          lim = v;
          por = q;
        }
      };
      for (let i = 0; i < tr.s.length; i++) {
        const d = tr.s[i] - o.s;
        if (d < -1) continue;
        if (d > 14) break;
        lim = Math.min(lim, Math.sqrt(tr.v[i] ** 2 + 2 * FRENO * Math.max(0, d)));
      }
      const esq = o.esq;
      o.esq = null;
      for (const z of tr.cr) {
        const c = cruces[z.k];
        if (o.s - L > z.b || (c && c.o === o)) continue;
        const d = z.a - o.s - L;
        if (d > (o.sp * o.sp) / 2 / FRENO + 4) break;
        const s1 = Math.min(tr.L, z.b + L + 0.5),
          sale = caja(o, s1),
          lleno = zV.de(sale.x, sale.y, 17).some(w => w !== o && w.sp < 0.6 && tapa(sale, w.b, 0.8)),
          antes = Vc.find(w => w !== o && w.esq === z.k && !w.lleno && w.turno > (esq === z.k ? o.turno : 0) + 0.3);
        o.lleno = lleno;
        if (!c && !lleno && !antes) cruces[z.k] = { o, z, tr };
        else if (d > -1.5) {
          frena(d - 0.3, c ? c.o : antes || null);
          if (d < 2.5) {
            o.turno = esq === z.k ? o.turno + dt : 0;
            o.esq = z.k;
          }
        }
        break;
      } // en cada esquina pasa uno por vez, primero el que más esperó, y entra solo si tiene lugar para salir
      const G = (l, m, f) => {
        for (const w of l) {
          if (w === o || (w.h && o.p && w.h === o.p.h) || !cercaDe(w.b, o.b, 34) || tapa(o.b, w.b, 0.02)) continue;
          const j = tapa(w.b, o.b, m) ? 0.06 : m,
            k = o.fu.find(z => tapa(z.b, w.b, j));
          if (k) f(k.d - PASOF, w);
        }
      };
      G(Vc, 0.3, (d, w) => frena(d - 0.9, w));
      G(zE.de(o.b.x, o.b.y, 36), 0.05, (d, w) => frena(d - 0.4, w));
      G(zP.de(o.b.x, o.b.y, 36), 0.35, (d, w) => frena(d - 0.5, w));
      for (const w of Vc)
        if (w !== o && w.pri > o.pri && w.por !== o && cercaDe(w.b, o.b, 40) && w.sp + w.fu.length > 0) {
          const D = w.sp * 2.4 + 3,
            fu = w.fu.filter(z => z.d <= D);
          if (fu.some(z => tapa(z.b, o.b, 0.1))) continue;
          const k = o.fu.find(z => fu.some(y => tapa(z.b, y.b, 0.25)));
          if (k) frena(k.d - PASOF - 0.6, w);
        }
      const tp = o.tope;
      if (tp && (!tapa(o.b, tp.b, 1) || (tp.h && !tp.p && !zE.de(tp.b.x, tp.b.y, 2).some(e => e.h === tp.h)))) o.tope = null; // lo que lo frenó ya se fue
      o.por = por = o.tope && !(o.sp > 0.3) ? o.tope : por;
      if (o.atras) {
        o.sp = Math.max(-1.3, o.sp - 1.5 * dt);
        continue;
      }
      if (o.espera > 0) {
        o.espera -= dt;
        lim = 0;
      }
      o.sp = Math.max(0, o.sp + Math.max(-7 * dt, Math.min(1.9 * dt, lim - o.sp)));
      if ((o.sp < 0.06 || o.tope) && !hoverP) o.quieto = (o.quieto || 0) + dt;
      else if (o.sp > 0.5) o.quieto = 0;
      if (por && zP.de(por.X, por.Y, 2).includes(por) && o.quieto > 2) o.pideT = 6;
      o.pide = (o.pideT = Math.max(0, (o.pideT || 0) - dt)) > 0;
      if (o.quieto > 90) o.fade = 0.99; // si aun así quedó trabado, termina el viaje sin atravesar a nadie
    }
    const deId = new Map();
    for (const o of walkers) if (!deId.has(o.id)) deId.set(o.id, o);
    for (const h in garage) {
      const G = garage[h],
        w = deId.get(G.on != null ? G.on : G.by),
        z = G.res && deId.get(G.pide);
      if (G.res && !(z && z.car && z.path)) G.res = null;
      if (G.on != null ? !(w && w.car && w.path) : G.at !== h && !(z && z.car && z.path) && (!w || w.p.h !== h || w.at === h))
        garage[h] = { at: h };
    }
  }
  const largoDe = p => {
    let l = 0;
    for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    return l;
  };
  function aPie(path, id) {
    const c = (((id * 7) % 5) - 2) * 0.24,
      a = traza(path, 0, 1, c),
      b = traza(path, 0, -1, c);
    return Math.abs(a.L - b.L) < 1 ? (id % 2 ? a : b) : a.L < b.L ? a : b;
  } // por la vereda que le quede mejor
  function parte(o, path, tr) {
    const [X, Y] = en(tr, 0);
    Object.assign(o, {
      path,
      tr,
      s: 0,
      X,
      Y,
      r: 0,
      lt: 0,
      cede: 0,
      lad: 0,
      esp: 0,
      va: null,
      fila: 0,
      mt: 0,
      mk: 1,
      kk: 1,
      topa: 0,
      piensa: 0,
      vx: 0,
      vy: 0,
      fade: 1,
      quieto: 0,
      sp: 0,
      pos: path[0]
    });
  }
  function go(o, to) {
    // sale caminando o, si queda lejos y el auto está ahí, manejando
    o.car = null;
    o.hold = 0;
    let r = null;
    if (o.p) {
      const path = route(o.at, to),
        l = largoDe(path),
        h = o.p.h,
        G = garage[h] || (garage[h] = { at: h }),
        z = to === h ? null : hueco(to, h);
      if (
        o.p.age >= 18 &&
        G.on == null &&
        !G.res &&
        G.at === o.at &&
        W.a[h] &&
        Motor.autoAnda(W.a[h]) &&
        (l > 7 || (G.at !== h && G.by === o.id)) &&
        (z || to === h)
      ) {
        r = viaje(o.at, to, h, z);
        if (r) {
          o.car = KOL(h);
          o.hold = 0.01;
          G.res = z || { v: 9 };
          G.pide = o.id;
        }
      }
      if (!r) {
        parte(o, path, aPie(path, o.id));
        o.hold = 0.01;
        o.fila = 0.01;
      }
    } else {
      r = viaje(o.at, to);
      o.to = to;
      if (!o.bus) [o.tipo, o.carga] = flete(o);
      o.hold = 0.01;
    }
    if (r) parte(o, r.path, traza(r.path, 1, 1, 0, r.ini, r.fin));
    o.to = to;
  }
  const busy = () => !still && (walkers.some(o => o.err && o.err.s) || trucks.some(o => o.s)); // en pausa, quien salió por la última transacción termina su viaje
  const viene = (b, p) =>
      zV
        .de(b.x, b.y, 19)
        .some(
          w =>
            cercaDe(w.b, b, 16) &&
            w.fu.some(f => f.d <= w.sp * 1.3 + (w.pide ? 7 : 0.3) && tapa(f.b, b, 0.55)) &&
            !(p && w.fu.some(f => f.d <= w.sp * 1.3 + (w.pide ? 7 : 0.3) && tapa(f.b, p, 0.5)))
        ),
    leja = (w, b, b0) => (w.x - b.x) ** 2 + (w.y - b.y) ** 2 > (w.x - b0.x) ** 2 + (w.y - b0.y) ** 2,
    pega = (w, b, b0) => tapa(w, b, 0.03) && !(tapa(w, b0, 0.03) && leja(w, b, b0)),
    ocupa = (o, b, b0) =>
      zV.de(b.x, b.y, 17).some(w => pega(w.b, b, b0)) ||
      zE.de(b.x, b.y, 12).some(w => pega(w.b, b, b0)) ||
      ((o.clav || 0) < 20 && (o.ced || []).some(w => pega(w.b, b, b0))),
    encima = b => zV.de(b.x, b.y, 17).some(w => tapa(w.b, b, -0.1)) || zE.de(b.x, b.y, 12).some(w => tapa(w.b, b, -0.1)); // pega: ese paso lo haría tocar a otro, salvo que se esté apartando
  const bordea = (o, q) => {
    const toca = w => tapa(w.b, q.b, 0.03),
      w = zV.de(q.b.x, q.b.y, 17).find(toca) || zE.de(q.b.x, q.b.y, 12).find(toca);
    if (!w) return 1;
    const nx = -Math.sin(o.r),
      ny = Math.cos(o.r),
      k = (w.b.x - o.X) * nx + (w.b.y - o.Y) * ny;
    return k > 0 ? -1 : 1;
  }; // por el lado en que el auto termina antes
  const llega = o => {
    if (o.p && o.car) [o.X, o.Y] = met(...PLACES[o.to].acc[0]);
    o.path = null;
    o.at = o.to;
    return true;
  };
  let FI = null;
  const fijos = () => {
    const n = LAMPS.length + TREES.length;
    if (!FI || FI.n !== n || ((time - FI.t > 3 || time < FI.t) && ((FI.t = time), FI.k !== Object.keys(PLACES).length)))
      FI = {
        n,
        t: time,
        k: Object.keys(PLACES).length,
        ed: Object.entries(PLACES)
          .filter(([id, b]) => id !== 'plaza' && b.w)
          .map(([id, b]) => {
            const r = RIG[id];
            return { id, b: { x: r.X * M6, y: r.Y * M6, c: r.c, s: r.s, L: (b.w * M6) / 2, A: (b.d * M6) / 2 } };
          }),
        ar: TREES.concat(LAMPS).map(t => met(t[0], t[1]))
      };
    if (!FI.ze) {
      FI.ze = zonas(32);
      FI.za = zonas();
      FI.rm = 0;
      for (const w of FI.ed) {
        FI.ze.pon(w, w.b.x, w.b.y);
        FI.rm = Math.max(FI.rm, Math.hypot(w.b.L, w.b.A));
      }
      for (const t of FI.ar) FI.za.pon(t, t[0], t[1]);
    }
    return FI;
  }; // lo que no se mueve: edificios, árboles y faroles
  const TS = [0.35, 0.7, 1.05, 1.4, 1.8, 2.2, 2.7, 3.3],
    AIRE = 0.78; // cuándo mira, en segundos, y cuánto lugar deja entre su centro y el del otro
  function mira(o, V) {
    // elige por dónde seguir: prueba correrse a un lado, al otro o aflojar el paso, y se queda con lo que menos molesta en los próximos tres segundos
    const cerca = (x, y, r) => Math.abs(x - o.X) < r && Math.abs(y - o.Y) < r,
      F = fijos(),
      au = [...zE.de(o.X, o.Y, 11), ...zV.de(o.X, o.Y, 13).filter(w => w.sp < 0.3)]
        .filter(w => cerca(w.b.x, w.b.y, 10))
        .map(w => [w.b, 0.42]),
      lejos_ = !o.ced || o.cF !== F || o.cT !== o.tr || !cerca(o.cX, o.cY, 3);
    if (lejos_) {
      o.cF = F;
      o.cT = o.tr;
      o.cX = o.X;
      o.cY = o.Y;
      o.ced = F.ze
        .de(o.X, o.Y, 10.6 + F.rm)
        .filter(w => w.id !== o.at && w.id !== o.to && cerca(w.b.x, w.b.y, 10.5 + Math.hypot(w.b.L, w.b.A)));
      o.arb = F.za.de(o.X, o.Y, 10.1).filter(t => cerca(t[0], t[1], 10));
    } // lo fijo se vuelve a mirar cada tres metros
    o.jun = [];
    for (const l of [zP.de(o.X, o.Y, 9), zQ.de(o.X, o.Y, 8)])
      for (const w of l) if (w !== o && Math.abs(w.X - o.X) < 7 && Math.abs(w.Y - o.Y) < 7) o.jun.push(w);
    const S = au.concat(o.ced.filter(w => cerca(w.b.x, w.b.y, 7.5 + Math.hypot(w.b.L, w.b.A))).map(w => [w.b, 0.3])).map(([q, m]) => {
        const dx = o.X - q.x,
          dy = o.Y - q.y;
        return [q, m, Math.abs(dx * q.c + dy * q.s) < q.L + 0.34 && Math.abs(dy * q.c - dx * q.s) < q.A + 0.34 ? 0.275 : 0.32];
      }),
      ar = o.arb.filter(t => cerca(t[0], t[1], 7)),
      G = o.jun.map(w => (w.path ? [w.X, w.Y, w.vx || 0, w.vy || 0] : [w.X, w.Y, 0, 0]));
    if (!S.length && !G.length && !ar.length) {
      o.mt = 0;
      o.mk = 1;
      return;
    }
    const C = [0, o.lt, o.mt];
    const fino = (o.clav || 0) > 1.5;
    for (let c = fino ? 0.2 : 0.35; c < (au.length ? 6.4 : 1.6); c += fino ? 0.2 : c < 1.5 ? 0.35 : 0.6) C.push(c, -c);
    let mejor = 1e9,
      mt = 0,
      mk = 1;
    const tope = 0.5 + (o.tr.L - o.s) * 0.6;
    const frena = (o.clav || 0) < 6 && zV.de(o.X, o.Y, 13).some(w => w.sp < 0.3 && !(w.quieto > 3) && cerca(w.b.x, w.b.y, 10));
    for (const k of au.length ? [1, 0.6, 0.2, 0] : [1, 0.6, 0.2]) {
      const punto = s => {
          if (s > o.tr.L + 0.3) return null;
          const a = en(o.tr, s),
            z = en(o.tr, s + 0.4),
            m = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1;
          return [a[0], a[1], -(z[1] - a[1]) / m, (z[0] - a[0]) / m];
        },
        B = TS.map(t => punto(o.s + V * k * t)),
        Z = au.length && k < 1 ? [0.9, 1.8, 2.7].map(e => punto(o.s + V * k * 3.3 + e)) : []; // Z: si va despacio, que igual le quede salida adelante
      for (const c of C) {
        if ((c !== o.lt && Math.abs(c) > tope) || (!k && !frena && Math.abs(c - o.lt) < 0.1)) continue;
        let x = Math.abs(c) * 0.22 + Math.abs(c - o.lt) * 0.1 + Math.abs(c - o.mt) * 0.14 + (k ? 1 - k : 1.6) * 1.7 - c * 0.03,
          roto = false;
        for (const b of Z)
          if (b && x < mejor) {
            const X = b[0] + b[2] * c,
              Y = b[1] + b[3] * c;
            for (const [q] of S) {
              const dx = X - q.x,
                dy = Y - q.y;
              if (Math.abs(dx * q.c + dy * q.s) < q.L + 0.27 && Math.abs(dy * q.c - dx * q.s) < q.A + 0.27) {
                x += 2.2;
                break;
              }
            }
          }
        for (let i = 0; i < TS.length && x < mejor; i++) {
          const b = B[i];
          if (!b) break;
          const t = TS[i],
            p = 1 - t / 4.4,
            l = o.lt + Math.max(-V * 0.5 * t, Math.min(V * 0.5 * t, c - o.lt)),
            X = b[0] + b[2] * l,
            Y = b[1] + b[3] * l;
          if (!roto)
            for (const [q, m, m0] of S) {
              const dx = X - q.x,
                dy = Y - q.y,
                e = i < 3 ? m0 : m;
              /* m0: si ya está pegado, puede despegarse */ if (
                Math.abs(dx * q.c + dy * q.s) < q.L + e &&
                Math.abs(dy * q.c - dx * q.s) < q.A + e
              ) {
                roto = true;
                break;
              }
            }
          if (roto) x += 2.6 * p;
          /* algo sólido le corta el paso: de ahí en más ese camino no sirve */ for (const q of ar)
            if ((q[0] - X) ** 2 + (q[1] - Y) ** 2 < 0.3) x += 1.6 * p;
          for (const q of G) {
            const r = Math.hypot(q[0] + q[2] * t - X, q[1] + q[3] * t - Y);
            if (r < AIRE) x += ((AIRE - r) / AIRE) * 5 * p;
          }
        }
        if (x < mejor) {
          mejor = x;
          mt = c;
          mk = k;
        }
      }
    }
    o.mt = mt;
    o.mk = mk;
  }
  function avanza(o, d, dt) {
    // un paso de d metros, solo si el lugar está libre; devuelve true cuando llegó
    if (o.fila) {
      const [x, y] = en(o.tr, 0);
      const b = pie(x, y);
      if (zV.de(b.x, b.y, 20).some(w => tapa(w.b, b, 0.4) || w.fu.some(f => f.d < 6 && tapa(f.b, b, 0.3)))) return false;
      const junto = w => w !== o && Math.hypot(w.X - x, w.Y - y) < (w.path && w.tr && o.fila < 6 ? 2.6 : 0.7);
      if ((o.fila += dt) < 14 && (zP.de(x, y, 5).some(junto) || zQ.de(x, y, 4).some(junto))) return false;
      o.fila = 0;
      o.hold = 0;
      o.b = pie(o.X, o.Y);
      PI.push(o);
      zP.pon(o, o.X, o.Y);
      return false;
    } // de una puerta sale de a uno
    if (o.hold) {
      if (o.hold > 25) {
        o.hold = 0;
        o.car = null;
        o.path = null;
        if (o.p) {
          const G = garage[o.p.h];
          if (G) G.res = null;
          o.wait = 6;
          return false;
        }
        return true;
      }
      return false;
    }
    if (o.fade < 1) {
      o.fade -= dt * 1.6;
      if (o.fade > 0) return false;
      o.fade = 1;
      return llega(o);
    }
    if (!o.p || o.car) {
      const s = Math.min(o.tr.L, o.s + d),
        b = caja(o, s),
        b0 = o.b || b,
        mal = w => w !== o && pega(w.b, b, b0) && !tapa(b0, w.b, -0.1);
      const t =
        zV.de(b.x, b.y, 17).find(mal) || zP.de(b.x, b.y, 10).find(mal) || zE.de(b.x, b.y, 12).find(w => !(o.p && w.h === o.p.h) && mal(w));
      if (t) {
        o.sp = 0;
        o.tope = t;
        return false;
      }
      if (Math.abs(d) > 1e-4) o.tope = null;
      o.s = Math.max(0, s);
      o.b = b;
      o.X = b.x;
      o.Y = b.y;
      o.r = b.r;
      o.pos = plano(b.x / M6, b.y / M6);
      return s >= o.tr.L - 0.05 ? llega(o) : false;
    }
    const pon = (s, lt) => {
        const a = en(o.tr, s),
          z = en(o.tr, s + 0.4),
          m = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1,
          u = [(z[0] - a[0]) / m, (z[1] - a[1]) / m];
        return { s, lt, r: Math.atan2(u[1], u[0]), b: pie(a[0] - u[1] * lt, a[1] + u[0] * lt) };
      },
      va = q => {
        const f = Math.min(1, dt * 6);
        o.vx += ((q.b.x - o.X) / Math.max(dt, 1e-4) - o.vx) * f;
        o.vy += ((q.b.y - o.Y) / Math.max(dt, 1e-4) - o.vy) * f;
        o.s = q.s;
        o.lt = q.lt;
        o.r = q.r;
        o.X = q.b.x;
        o.Y = q.b.y;
        o.b = q.b;
        o.pos = plano(q.b.x / M6, q.b.y / M6);
      },
      s = Math.min(o.tr.L, o.s + d),
      p0 = pie(o.X, o.Y),
      ya = encima(p0);
    const tr = zV.de(p0.x, p0.y, 23).filter(w => w.pide && cercaDe(w.b, p0, 20));
    if (tr.length && !ya) {
      // hay un auto frenado esperando: se corre de por donde va a pasar
      const Z = tr.flatMap(w => [w.b, ...w.fu.filter(f => f.d < 7.3).map(f => f.b)]),
        aire = p =>
          Math.min(
            ...Z.map(z => {
              const x = p.x - z.x,
                y = p.y - z.y,
                a = Math.abs(x * z.c + y * z.s) - z.L,
                b = Math.abs(y * z.c - x * z.s) - z.A;
              return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b);
            })
          ),
        a0 = aire(p0);
      if (a0 < 0.78) {
        const paso = (k, l) => {
            const n = Math.hypot(k, l),
              e = Math.min(1, d / n);
            return pon(o.s + k * e, o.lt + l * e);
          },
          libre = (k, l) => {
            const n = Math.hypot(k, l);
            for (let i = 0.3; i < n + 0.3; i += 0.3) {
              const e = Math.min(1, i / n);
              if (ocupa(o, pon(o.s + k * e, o.lt + l * e).b, p0)) return false;
            }
            return true;
          };
        let g = o.va;
        if (g && (Math.hypot(g[0] - o.s, g[1] - o.lt) < 0.05 || aire(pon(g[0], g[1]).b) < 0.8 || !libre(g[0] - o.s, g[1] - o.lt))) g = null; // busca el lugar libre más cercano y camina hasta ahí
        for (let R = 0.4; !g && R <= 6; R += 0.4) {
          let ma = 0.8;
          for (let i = 0; i < 12; i++) {
            const k = R * Math.cos((i * Math.PI) / 6),
              l = R * Math.sin((i * Math.PI) / 6);
            if (o.s + k < 0 || o.s + k > o.tr.L || Math.abs(o.lt + l) > 7) continue;
            const a = aire(pon(o.s + k, o.lt + l).b);
            if (a >= ma && libre(k, l)) {
              g = [o.s + k, o.lt + l];
              ma = a + 1e-6;
            }
          }
        }
        o.va = g;
        if (g) {
          va(paso(g[0] - o.s, g[1] - o.lt));
          return false;
        }
      }
    }
    if (o.cl && Math.hypot(o.X - o.cl[0], o.Y - o.cl[1]) < 0.5) o.clav += dt;
    else if (!o.cl || o.clav < 20 || Math.hypot(o.X - o.cl[0], o.Y - o.cl[1]) > 2) {
      o.cl = [o.X, o.Y];
      o.clav = 0;
    } // clav: hace cuánto que no avanza; a los veinte segundos se abre paso
    const V = d / Math.max(dt, 1e-4);
    if ((o.piensa = (o.piensa || 0) - dt) <= 0) {
      o.piensa = 0.22 + (o.id % 5) * 0.012;
      mira(o, V);
    }
    o.kk = (o.kk === undefined ? 1 : o.kk) + (o.mk - (o.kk === undefined ? 1 : o.kk)) * Math.min(1, dt * 4);
    const dl = Math.max(-d * 0.5, Math.min(d * 0.5, o.mt - o.lt)),
      ds = o.kk * Math.sqrt(d * d - dl * dl),
      afl = o.topa > 6 ? 0.2 : o.topa > 2.5 ? 0.36 : 0.5,
      choca = b =>
        ya
          ? null
          : (o.jun || []).find(w => {
              if (!w.path && !(w.stay > 0)) return false;
              const r = Math.hypot(w.X - b.x, w.Y - b.y);
              return r < afl && r < Math.hypot(w.X - p0.x, w.Y - p0.y) - 1e-6;
            });
    let q = pon(Math.min(o.tr.L, o.s + ds), o.lt + dl);
    const w = choca(q.b);
    if (w) {
      o.topa = (o.topa || 0) + dt;
      o.piensa = Math.min(o.piensa, 0.05);
      if (o.tr.L - o.s < 1.2) return llega(o);
      const z = [pon(o.s, o.lt + dl), pon(o.s, o.lt - d * 0.5), pon(o.s, o.lt + d * 0.5)].find(
        z => z.lt !== o.lt && !choca(z.b) && !ocupa(o, z.b, p0)
      );
      if (z && !viene(z.b, p0)) va(z);
      return false;
    }
    o.topa = Math.max(0, (o.topa || 0) - dt);
    if (!ya && ocupa(o, q.b, p0)) {
      // quedó contra algo que no vio venir: da el paso al costado que ya eligió, y si no puede lo bordea pegado
      if (o.piensa > 0.06) o.piensa = 0.06;
      const e = o.mt - o.lt;
      if (Math.abs(e) > 0.04) {
        const l = o.lt + Math.sign(e) * Math.min(d * 0.85, Math.abs(e));
        for (const z of [pon(Math.min(o.tr.L, o.s + d * 0.5), l), pon(o.s, l)])
          if (
            !ocupa(o, z.b, p0) &&
            !choca(z.b) &&
            !zV.de(z.b.x, z.b.y, 24).some(w => w.sp > 0.4 && w.fu.some(f => f.d < w.sp * 1.3 + 0.3 && tapa(f.b, z.b, 0.3)))
          ) {
            va(z);
            return false;
          }
      }
      if ((o.cede += dt) > 0.3 && !zV.de(q.b.x, q.b.y, 14).some(w => !(w.quieto > 6) && pega(w.b, q.b, p0))) {
        if (!o.lad) o.lad = bordea(o, q);
        const z = pon(o.s, o.lt + o.lad * d);
        if (ocupa(o, z.b, p0) || Math.abs(z.lt) > 7) o.lad = -o.lad;
        else va(z);
      }
      return false;
    }
    if (!ya && viene(q.b, p0) && (o.esp += dt) < (tr.length ? 20 : o.to === 'igl' ? 4 : 12)) return false;
    if (o.esp && !viene(q.b, null)) o.esp = 0;
    o.cede = Math.max(0, o.cede - dt * 0.5);
    if (!o.cede) o.lad = 0;
    va(q);
    return q.s >= o.tr.L - 0.02 ? llega(o) : false;
  }
  const CLOTH = ['#d8402c', '#257de0', '#f2a600', '#6a4ce2', '#00a888', '#e24d8b', '#f4f1e8', '#24454b', '#f47230', '#8c5a2b'];
  const born = p => ({ id: p.id, p, at: p.h, wait: Math.random() * 9, pos: null, c: CLOTH[(p.id * 7 + 3) % 10] });
  function people() {
    walkers = W.p.map(born);
    garage = {};
    cruces = {};
    VE = [];
    PI = [];
    ES = [];
  }
  function census() {
    // altas, bajas y mudanzas: cada caminante sigue a su persona por id
    const m = new Map(W.p.map(p => [p.id, p]));
    if (walkers.length === m.size && walkers.every(o => m.get(o.id) === o.p)) return;
    const k = new Set();
    walkers = walkers.filter(o => {
      const p = m.get(o.id);
      if (!p) return false;
      o.p = p;
      k.add(o.id);
      return true;
    });
    for (const p of W.p) if (!k.has(p.id)) walkers.push(born(p));
  }
  let hora = 12; // el reloj del pueblo, de 0 a 24
  const turno = (o, l, k = 0) => l[(o.id + W.day + k) % l.length]; // cada uno va alternando sus lugares de siempre, de un día para el otro
  const duenoL = id => (typeof id === 'string' && W && W.sed && W.sed[id]) || id,
    suLocal = (o, id) => {
      if (!W.sed || typeof id !== 'string') return id;
      if (W.a[id] && W.a[id].lug) return W.a[id].lug;
      if (!Motor.BARRIAL[id] && !Motor.PUBLICO[id]) return id;
      const p = o.p;
      return p.job && (p.job === 'gob' ? Motor.place(p) : p.job) === id ? Motor.puesto(W, p) : Motor.localDe(W, id, p.h);
    }; // de quién es un lugar de barrio, y a cuál de los lugares de un rubro va cada uno: donde trabaja, o el que le queda cerca de la casa
  let APODO = [],
    NEG0 = null;
  function apoda() {
    for (const id of APODO) delete PLACES[id];
    APODO = [];
    NEG0 = (W && W.neg) || null;
    for (const id of NEG0 || []) {
      const b = PLACES[W.a[id].lug];
      if (b) {
        Object.defineProperty(PLACES, id, { value: b, configurable: true });
        APODO.push(id);
      }
    }
  } // un negocio de barrio se encuentra también por su nombre de cuenta: es el mismo lugar que su lote, y no se cuenta dos veces al recorrer el mapa
  function next(o) {
    // lo mismo que en las cuentas: donde la ley manda cerrar no va nadie, y los proyectos de cada uno se ven en la calle
    const p = o.p,
      home = p.h,
      z = rumbo(o),
      zf = duenoL(z),
      d = z !== home && W.a[zf] && Motor.cerrado(W, zf) ? home : z,
      C = Motor.calW(W, Math.max(1, W.day)),
      h = hora,
      en = (x, y) => h >= x + ((o.id * 7) % 17) * 0.11 && h < y + ((o.id * 5) % 13) * 0.13;
    if (d !== home && d !== 'plaza') return d;
    if (p.sick || p.age < 14 || o.err || o.bag || (p.tx && p.tx.at) || p.job === 'igl') return d;
    const u = W.acts && W.acts[0];
    if (u && u.on && W.day - u.d <= 1 && p.age > 17 && o.id % 5 === W.day % 5 && en(9, 18.5) && PLACES.cong) return 'cong'; // cuando se sanciona una ley, parte del pueblo va a escuchar
    if (!C.hab || !p.pl || d !== home) return d;
    if (p.pl.k === 'estudiar' && !C.rec && p.age > 17 && en(18.4, 20.8)) return 'esc';
    const e = p.pl.e;
    if (p.pl.k === 'trabajo' && W.a[e] && W.a[e].op > 0 && PLACES[e] && !Motor.cerrado(W, e) && en(16.2, 17.2)) return e;
    return d;
  }
  const MISA = 11; // los domingos y las fiestas de guardar a las once, y dura una hora
  const deFamilia = () => W.r.fie > 0 && Motor.fiestaDe(W.day).some(f => f === 'nav' || f === 'pas' || f === 'ano');
  let ANF = {};
  function anfitrion(h) {
    // en las fiestas grandes los parientes comen juntos: recibe siempre la misma casa
    if (ANF.d !== W.day) ANF = { d: W.day };
    if (ANF[h]) return ANF[h];
    ANF[h] = h;
    const k = Motor.quienesAyudan(W, h)
      .filter(z => z.kin && z.h < h && PLACES[z.h] && W.a[z.h].np && !W.p.some(p => p.h === z.h && p.away))
      .map(z => z.h)
      .sort()
      .find(z => anfitrion(z) === z);
    return (ANF[h] = k || h);
  }
  const ritmo = o => 0.93 + ((o.id * 13) % 8) * 0.02; // cada uno tiene su paso
  let TRE = {};
  const TRECHO0 = 19;
  function trecho() {
    // cuánto más lejos queda el trabajo que en el pueblo del comienzo: la mitad de la gente camina por lo menos eso. Se mira una vez por día
    if (!W) return 1;
    const k = W.day + '|' + W.p.length;
    if (TRE.k === k) return TRE.v;
    const l = [];
    for (const p of W.p) {
      if (!p.job || p.away) continue;
      const a = PLACES[p.h],
        b = PLACES[real(Motor.puesto(W, p))];
      if (a && b && a !== b) l.push(Math.abs(a.x + a.w / 2 - b.x - b.w / 2) + Math.abs(a.y + a.d / 2 - b.y - b.d / 2));
    }
    l.sort((x, y) => x - y);
    TRE = { k, d: l.length ? l[l.length >> 1] : 0, v: 1 };
    TRE.v = Math.max(1, Math.min(2.5, TRE.d / TRECHO0));
    return TRE.v;
  }
  const segHora = () => (W && hora >= 5 && hora < MISA && Motor.deMisa(W.day) ? 45 : 28) * trecho(); // cuántos segundos dura una hora del pueblo. La mañana de misa va más despacio, así quien vive lejos llega caminando. En un pueblo más grande las horas duran más (`trecho`): si no, con el mismo paso nadie llegaría a ningún lado
  function apuro(o) {
    // quien vive lejos camina más ligero para no llegar tarde
    if (o.to !== 'igl')
      return o.p.fe === 2 && o.to === o.p.h && (hora > 19 ? Motor.deMisa(W.day + 1) : hora < MISA && Motor.deMisa(W.day)) ? 1.2 : 1;
    if (hora >= MISA) return 1;
    const l = (o.tr.L - o.s) / M6,
      t = Math.max(0.5, (MISA - 0.3 - hora) * segHora());
    return Math.max(1, Math.min(1.25, l / PASO / t));
  }
  let FM = {};
  function lugarMisa(o) {
    // en qué orden llega cada uno: primero los de cerca y al final los de lejos, de a uno
    const k = W.day + '|' + W.p.filter(p => p.fe).length;
    if (FM.k !== k) {
      const l = walkers
        .filter(w => w.p.fe && w.p.job !== 'igl' && PLACES[w.p.h])
        .map(w => [w.id, aPie(route(w.p.h, 'igl'), w.id).L])
        .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      FM = { k, n: l.length, m: new Map(l.map((x, i) => [x[0], i])) };
    }
    return [FM.m.get(o.id) || 0, Math.max(1, FM.n)];
  }
  function saleMisa(o) {
    // cada uno sale según su turno para llegar y lo que tarda desde donde está. Los turnos van de las nueve menos cuarto a las diez y media
    if (o.at === 'igl' || (o.p.fe === 2 && o.at !== o.p.h && hora > 4)) return 0;
    if (!o.mi || o.mi[0] !== o.at) {
      o.mi = [o.at, aPie(route(o.at, 'igl'), o.id).L / M6];
    }
    const [i, n] = lugarMisa(o);
    return Math.max(5.6, MISA - 0.45 - 1.8 * (1 - (i + 1) / n) - o.mi[1] / PASO / segHora());
  }
  const vuelveMisa = o => {
    const [i, n] = lugarMisa(o);
    return MISA + 1 + i * Math.min(0.16, 2 / n);
  }; // a la salida se quedan charlando y se van de a uno
  function paseo(o) {
    // la mañana de un domingo o un feriado: unos salen a caminar, a tomar algo o a ver a los suyos, cada uno a su hora, y muchos se quedan en casa
    if (!o.pa || o.pa.d !== W.day) {
      const p = o.p,
        k = (o.id * 37 + W.day * 11) % 100,
        g = Motor.quienesAyudan(W, p.h)
          .map(z => z.h)
          .filter(h => PLACES[h] && W.a[h].np),
        a = k < 14 ? 'plaza' : k < 24 ? 'bar' : k < 48 && g.length ? g[(o.id + W.day) % g.length] : p.h,
        sale = 7.6 + (((o.id * 53 + W.day * 7) % 97) / 97) * 3.6;
      o.pa = { d: W.day, a: p.age < 14 ? p.h : a, x: sale, y: sale + 2.4 + (o.id % 7) * 0.2 };
    }
    return hora >= o.pa.x && hora < o.pa.y ? o.pa.a : o.p.h;
  }
  function rumbo(o) {
    // dónde tiene que estar a esta hora: trabajo o escuela, los mandados y la casa. Sin sorpresas
    const p = o.p,
      home = p.h,
      a = W.a[home],
      C = Motor.calW(W, Math.max(1, W.day)),
      h = hora,
      en = (x, y) => h >= x + ((o.id * 7) % 17) * 0.11 && h < y + ((o.id * 5) % 13) * 0.13;
    if (o.at === home && !o.err) o.bag = 0;
    if (p.tx && p.tx.at) return en(9, 13) ? p.tx.at : home;
    if (p.sick || p.age < 4) return home;
    const w = p.job && Motor.puesto(W, p),
      va = C.hab && w && p.vac !== 1 && !p.leave && en(7.2, 16);
    if (p.job === 'igl') return (Motor.deMisa(W.day) ? h >= 8 && h < 13 : en(8, 13)) || en(17, 19) ? 'igl' : home;
    if (va) return w;
    if (p.fe && h < 15 && Motor.deMisa(W.day) && (h < MISA + 1 || o.at === 'igl') && h < vuelveMisa(o))
      return h >= saleMisa(o) ? 'igl' : home;
    if (o.err) return o.err.to;
    if (o.bag && o.at !== home) return home; // los mandados, a la salida
    if (p.fe === 2 && h > 19 && Motor.deMisa(W.day + 1)) return home; // la víspera de misa vuelven temprano
    if (en(12.6, 18) && deFamilia()) {
      const g = anfitrion(home);
      if (g !== home) return g;
    }
    if (Motor.malTiempo(W)) return home;
    if (p.t === 'activo' && p.age > 17 && en(20.3, 22.8)) {
      if (Motor.noche(W, home) === C.wd) return turno(o, ['bar', 'bar', home]);
      if (C.wd === 5 || C.wd === 6) return turno(o, [home, home, 'plaza', home]);
    }
    if (!C.hab && h < 14 && !p.fe) return paseo(o);
    if (!C.hab) return en(15, 18) ? turno(o, ['plaza', home, 'plaza', 'bar']) : home;
    if (p.t === 'menor') return !C.rec && p.age > 4 && en(7.2, 12.5) ? 'esc' : en(16, 18.5) ? turno(o, ['plaza', home]) : home;
    if (p.t === 'jubilado')
      return en(9.5, 11.5)
        ? turno(o, ['plaza', 'farm', p.fe ? 'igl' : 'plaza', 'super'])
        : en(16, 18)
          ? turno(o, ['plaza', home], 1)
          : home;
    if (p.t === 'inactivo') return en(9.5, 11.5) ? turno(o, ['super', 'esc', 'plaza', home]) : home;
    if (p.t === 'activo' && !p.job && en(8.5, 13)) {
      const l = Object.keys(W.a).filter(f => W.a[f].op && PLACES[f]);
      return turno(o, l.length ? [...l, 'gob'] : ['gob', 'plaza']);
    }
    return home; // quien busca trabajo recorre los lugares que toman gente
  }

  // ───── aeropuerto: todo sale de un pago. «Turistas» trae un avión con gente de afuera, que va al hotel y vuelve; «Pasajes» lleva a la familia que viaja, y a la vuelta la trae ─────
  // Las posiciones de los aviones van en el marco de la terminal (RIG.aero). La pista es de a uno: los demás esperan su turno.
  let aviones = [],
    pista = null,
    viajes = [],
    foras = [],
    diaV = -1,
    tDia = -99,
    nForas = 0; // foras: visitantes, son solo dibujo y no están en W.p
  const YP = 16.9,
    PUESTO = { A: [37.4, 20.2], B: [37.4, 17.2] },
    enAero = (x, y) => plano(...enc3('aero', x, y));
  const pistaA = s => {
    const [x, y] = PUESTO[s];
    return [
      [x - 0.8, y + 0.3],
      [x - 1.7, y + 0.3],
      [x - 2.1, 18.76],
      [30.35, 18.76]
    ].map(q => enAero(...q));
  }; // de la puerta del avión al costado de la terminal
  function limpiaAero() {
    // al cargar un pueblo o al pasar un mes de golpe: nadie en camino y un avión esperando
    for (const g of viajes)
      if (g.k === 'fam')
        for (const o of g.l) {
          o.vj = null;
          o.path = null;
          o.car = null;
          o.hold = 0;
          o.at = o.p.h;
          o.stay = 0;
        }
    trucks = trucks.filter(o => !viajes.some(g => g.m === o));
    viajes = [];
    foras = [];
    pista = null;
    aviones = [{ s: 'A', f: 'pie', x: PUESTO.A[0], y: PUESTO.A[1], z: 0, a: Math.PI, al: 1 }];
  }
  const suave = k => k * k * (3 - 2 * k);
  function maniobra(av, llega) {
    // los tramos de un aterrizaje o un despegue: [segundos, dónde está]. Baja del lado del campo y sale para el mismo lado, así nunca pasa por encima de la terminal
    const [xs, ys] = PUESTO[av.s],
      V = 7,
      G = 1.2,
      S = Math.PI,
      XT = 41.6,
      R = 1.2,
      set = (x, y, z, a, inc = 0, al = 1) => Object.assign(av, { x, y, z, a, inc, al }),
      recta = (x0, y0, x1, y1, a) => [Math.hypot(x1 - x0, y1 - y0) / G + 0.05, k => set(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 0, a)],
      ida = [],
      cu = (R * S) / 2 / G;
    av.t = 0;
    if (av.s === 'A')
      ida.push(
        [
          cu,
          k => {
            const f = (k * S) / 2;
            set(XT + R * (1 - Math.sin(f)), YP + R * (1 - Math.cos(f)), 0, S - f);
          }
        ],
        recta(XT, YP + R, XT, ys - R, S / 2),
        [
          cu,
          k => {
            const f = (k * S) / 2;
            set(XT - R * (1 - Math.cos(f)), ys - R * (1 - Math.sin(f)), 0, S / 2 + f);
          }
        ],
        recta(XT - R, ys, xs, ys, S)
      );
    else
      ida.push(
        [
          3.4,
          k => {
            const q = 6 * k * (1 - k);
            set(XT + R - 3.4 * k, YP + (ys - YP) * suave(k), 0, S - Math.atan2((ys - YP) * q, 3.4));
          }
        ],
        recta(XT + R - 3.4, ys, xs, ys, S)
      );
    if (llega) {
      const x0 = 86,
        a = 0.62,
        T = (V - G) / a,
        x1 = x0 - V * T + (a * T * T) / 2;
      av.seg = [
        [5.5, k => set(x0 + V * 5.5 * (1 - k), YP, 6 * Math.pow(1 - k, 1.35), S, k > 0.72 ? 0.09 : -0.03, Math.min(1, k * 6))],
        [
          T,
          k => {
            const t = k * T;
            set(x0 - V * t + (a * t * t) / 2, YP, 0, S, 0.09 * Math.max(0, 1 - k * 5));
          }
        ],
        recta(x1, YP, XT + R, YP, S),
        ...ida
      ];
    } else {
      const D = 8,
        a = 1.05,
        vf = a * D,
        x1 = XT + R + (a * D * D) / 2,
        vuelta = ida.reverse().map(([s, f]) => [
          s,
          k => {
            f(1 - k);
            av.a += S;
          }
        ]);
      av.seg = [
        [1.2, () => {}],
        [3.2, k => set(xs, ys, 0, S + S * suave(k))],
        ...vuelta,
        [1, () => {}],
        [
          D,
          k => {
            const t = k * D;
            set(XT + R + (a * t * t) / 2, YP, 0, 0, k > 0.85 ? (k - 0.85) * 0.9 : 0);
          }
        ],
        [
          7,
          k => {
            const t = k * 7,
              w = 0.07;
            set(
              x1 + (vf / w) * Math.sin(w * t),
              YP - (vf / w) * (1 - Math.cos(w * t)),
              0.16 * t * t,
              -w * t,
              0.135 + 0.1 * Math.min(1, k * 4),
              Math.min(1, (1 - k) * 5)
            );
          }
        ]
      ];
    }
  }
  function trae(g, orden) {
    // pide que baje un avión a un puesto libre; si no hay, el que está sin nadie se va
    const s = orden.find(s => !aviones.some(a => a.s === s));
    if (s) {
      const av = { s, f: 'cola', q: 'llega', g, x: 0, y: 0, z: 9, a: 0, al: 0 };
      aviones.push(av);
      return av;
    }
    const v = aviones.find(a => a.f === 'pie' && !a.g && !a.q);
    if (v) v.q = 'sale';
    return null;
  }
  function camina(o, path, i) {
    parte(o, path, aPie(path, 0));
    o.car = null;
    o.hold = 0.01;
    o.tar = i * 1.5;
  } // sale a pie, uno atrás del otro
  function lleva(g, a, b) {
    // la familia va junta: en su auto si lo tiene ahí; si no, a pie cuando queda cerca o en micro
    g.a = a;
    g.b = b;
    g.t = 0;
    g.m = null;
    for (const o of g.l)
      if (o.p.age >= 18) {
        go(o, b);
        if (o.car) {
          g.m = o;
          o.val = 0;
          return;
        }
        o.path = null;
        o.hold = 0;
      }
    const r = route(a, b);
    let l = 0;
    for (let i = 1; i < r.length; i++) l += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]);
    if (l < 24) {
      g.l.forEach((o, i) => {
        camina(o, r, i);
        o.to = b;
        o.val = i < 3;
      });
      return;
    }
    g.m = { own: 'trans', at: a, bus: 1 };
    go(g.m, b);
    trucks.push(g.m);
  }
  function llego(g) {
    // ¿terminó el viaje por la calle?
    const m = g.m;
    if (g.t > 260) return true;
    if (!m) return g.l.every(o => !o.path);
    if (m.bus ? trucks.includes(m) : m.path) return false;
    if (m.at === g.b) return true;
    g.m = { own: 'trans', at: g.a, bus: 1 };
    go(g.m, g.b);
    trucks.push(g.m);
    return false;
  }
  function viajan(h) {
    // salió el pago de los pasajes: esa familia deja la casa
    const l = walkers.filter(o => o.p.h === h && o.p.away && !o.vj);
    if (!l.length) return;
    const g = { k: 'fam', h, l, f: 'camino', t: 0 };
    for (const o of l) {
      o.vj = g;
      o.err = null;
      o.bag = 0;
      o.stay = 0;
      o.path = null;
      o.car = null;
      o.hold = 0;
      o.at = h;
    }
    viajes.push(g);
    lleva(g, h, 'aero');
  }
  function llegan(x) {
    // cuántos se dibujan depende de lo que gastan: de uno a cuatro
    if (viajes.some(g => g.k === 'tur')) return;
    const n = Math.max(1, Math.min(4, Math.round(x / (W.tc / Motor.TC0) / 170))),
      l = [];
    for (let i = 0; i < n; i++) {
      const k = nForas++;
      l.push({
        id: 90000 + k * 37,
        p: { id: 90000 + k * 37, n: ['Ana', 'Pedro', 'Marta', 'Juan'][k % 4], h: '', t: 'visita', age: [34, 41, 66, 27, 52][k % 5] },
        val: 1,
        at: 'aero',
        path: null
      });
    }
    viajes.push({ k: 'tur', l, f: 'llega', t: 0 });
  }
  function aeropuerto(dt) {
    if (W.day !== diaV) {
      const golpe = diaV >= 0 && time - tDia < 20;
      diaV = W.day;
      tDia = time;
      if (golpe) limpiaAero();
      for (const t of W.trips || [])
        if (t.on && t.via === 'avion' && W.a[t.h] && W.a[t.h].trip !== W.day && !viajes.some(g => g.h === t.h)) {
          const l = walkers.filter(o => o.p.h === t.h && o.p.away && !o.vj);
          if (l.length) {
            const g = { k: 'fam', h: t.h, l, f: 'vuela', t: 0 };
            for (const o of l) {
              o.vj = g;
              o.path = null;
              o.car = null;
              o.hold = 0;
              o.at = 'aero';
            }
            viajes.push(g);
          }
        }
    }
    if (pista) {
      const av = pista;
      av.t += dt;
      let s;
      while ((s = av.seg[0]) && av.t >= s[0]) {
        av.t -= s[0];
        s[1](1);
        av.seg.shift();
      }
      if (s) s[1](av.t / s[0]);
      else {
        pista = null;
        if (av.f === 'llega') {
          av.f = 'pie';
          av.a = Math.PI;
        } else aviones = aviones.filter(a => a !== av);
      }
    } else {
      const av = aviones.find(a => a.q);
      if (av) {
        pista = av;
        av.f = av.q;
        av.q = null;
        maniobra(av, av.f === 'llega');
      }
    }
    for (const o of [...foras, ...walkers])
      if (o.tar !== undefined && o.path && !o.car && (o.vj || !o.p.h)) {
        if ((o.tar -= dt) <= 0) {
          o.hold = 0;
          o.tar = undefined;
        }
      }
    for (const o of foras) if (o.path && avanza(o, dt * PASO * M6, dt)) o.path = null;
    for (const g of viajes.slice()) {
      g.t += dt;
      const pie = g.av && g.av.f === 'pie',
        quietos = g.l.every(o => !o.path),
        fin = () => {
          if (g.av && g.av.g === g) g.av.g = null;
          for (const o of g.l)
            if (o.vj === g) {
              o.vj = null;
              o.tar = undefined;
              o.val = 0;
              o.hold = 0;
            }
          viajes = viajes.filter(v => v !== g);
        },
        baja = pasa =>
          g.l.forEach((o, i) => {
            const q = pistaA(g.av.s);
            camina(o, pasa ? [...q, ...pasa] : [...q, PLACES.aero.acc[0]], i);
            o.at = o.to = 'aero';
            o.val = 1;
          }),
        sube = desde =>
          g.l.forEach((o, i) => {
            camina(o, [...desde, ...pistaA(g.av.s).reverse()], i);
            o.at = o.to = 'aero';
            o.val = 1;
          });
      if (g.k === 'fam') {
        g.l = g.l.filter(o => walkers.includes(o));
        if (!g.l.length) {
          fin();
          continue;
        }
        const aca = g.l.every(o => !o.p.away);
        if (g.f === 'camino') {
          if (llego(g)) {
            for (const o of g.l) {
              o.path = null;
              o.car = null;
              o.at = 'aero';
              o.hold = 0;
            }
            g.f = 'espera';
          }
        } else if (g.f === 'espera') {
          if (aca) {
            g.f = 'vuelve';
            lleva(g, 'aero', g.h);
            continue;
          }
          if (!g.av) {
            const a = aviones.find(a => a.f === 'pie' && !a.g && !a.q);
            if (a) {
              a.g = g;
              g.av = a;
            } else g.av = trae(g, ['A', 'B']);
          } else if (pie) {
            g.f = 'sube';
            sube([PLACES.aero.acc[0]]);
          }
        } else if (g.f === 'sube') {
          if (quietos) {
            g.f = 'vuela';
            g.av.q = 'sale';
            g.av = null;
          }
        } else if (g.f === 'vuela') {
          if (aca && !g.av) g.av = trae(g, ['A', 'B']);
          if (g.av && pie) {
            g.f = 'baja';
            baja();
          }
        } else if (g.f === 'baja') {
          if (quietos) {
            g.av.g = null;
            g.av = null;
            g.f = 'vuelve';
            lleva(g, 'aero', g.h);
          }
        } else if (llego(g)) {
          for (const o of g.l) {
            o.path = null;
            o.car = null;
            o.at = g.h;
            o.wait = 2;
          }
          fin();
        }
      } else if (g.f === 'llega') {
        if (!g.av) g.av = trae(g, ['B', 'A']);
        else if (pie) {
          g.f = 'va';
          foras.push(...g.l);
          baja(route('aero', 'bar'));
        }
      } else if (g.f === 'va') {
        if (quietos) {
          g.f = 'hotel';
          g.t = 0;
        }
      } else if (g.f === 'hotel') {
        if (g.t > 150 && hora > 8.5 && hora < 18) {
          g.f = 'vuelve';
          sube(route('bar', 'aero'));
        }
      } else if (quietos) {
        g.av.q = 'sale';
        foras = foras.filter(o => !g.l.includes(o));
        g.av = null;
        fin();
      }
    }
  }

  // ───── transacciones: un camión que sale, una persona que va, y la plata arriba de quien paga y de quien cobra ─────
  const FREIGHT = {
    'Importación de gas licuado': ['puerto', 'gas', '#d8402c'],
    'Compra mayorista': ['dist', 0, '#2f5f66'],
    'Compra de cosecha': ['coop', 'dist', '#6fae44'],
    Importación: ['puerto', 'dist', '#8a5aa8'],
    'Exportación de petróleo': ['hidro', 'ext', '#26333a'],
    'Exportación agrícola': ['coop', 'puerto', '#c9a94e'],
    'Compra de granos': ['estan', 'acei', '#c9a94e'],
    'Compra de hacienda': ['estan', 'coop', '#8a5a36'],
    'Importación de equipos': ['puerto', 'tecno', '#35c3b0'],
    'Obra pública': [0, 'gob', '#e8862e'],
    'Exportación industrial': ['fab', 'puerto', '#6d7678'],
    'Exportación de granos': ['estan', 'puerto', '#d9b04a'],
    'Exportación de aceite': ['acei', 'puerto', '#e0c23a'],
    'Exportación de piedra y arena': ['cant', 'ext', '#b99a68'],
    'Construcción de viviendas': ['corr', 0, '#b56a48'],
    'Piedra y arena para las calles': ['cant', 'gob', '#b99a68'],
    'Materiales para la casa': ['corr', 1, '#b56a48'],
    'Insumos importados': ['puerto', 1, '#7d8a8c'],
    'Venta de hacienda afuera': [0, 'ext', '#8a5a36'],
    'Compra de hacienda afuera': ['ext', 1, '#8a5a36']
  };
  let floats = [];
  const money = x => '$' + Motor.plataAbreviada(x);
  function float(at, t, neg) {
    if (!still && floats.length < 34) {
      const n = floats.filter(f => f.at === at && f.u < 0.5).length;
      floats.push({ at, t, neg, u: -0.22 * n });
    }
  }
  const headOf = o => (o.pos && !o.hold && (o.path || o.stay > 0) ? o : null);
  function where(id, name) {
    // de un hogar: la persona que esté a la vista; si no, su casa
    if (PLACES[id] && PLACES[id].t === 'casa') {
      const l = walkers.filter(o => o.p.h === id && (!name || name.startsWith(o.p.n)));
      return l.find(o => headOf(o) && o.p.age > 13) || id;
    }
    return id;
  }
  function ride(t) {
    if (!still && !rides.some(r => r.t === t)) rides.push({ t, u: 0 });
  }
  function mandaCamion(pago, flete) {
    // el camión de un pago que mueve mercadería: de dónde sale y adónde va
    const [origenFijo, destinoFijo, color] = flete;
    const origen = origenFijo || (pago.k === 'Obra pública' ? pago.t : pago.f);
    const destino = destinoFijo === 1 ? pago.f : destinoFijo || (pago.k === 'Construcción de viviendas' ? pago.t : pago.f);
    const esDelSuper = pago.k === 'Compra mayorista' && pago.f === 'super';
    const desdeDondeLlega = lugar => (noHay(lugar) ? 'ext' : lugar); // lo que vendía un lugar que no hay llega de afuera
    send(desdeDondeLlega(origen), desdeDondeLlega(destino), color, esDelSuper ? pago.q : 0);
  }
  function send(from, to, c, q, s) {
    if (from === to || !PLACES[from] || !PLACES[to] || trucks.length >= 10) return false;
    const o = { own: from === 'puerto' || from === 'ext' ? to : from, at: from, c, q, s };
    go(o, to);
    trucks.push(o);
    return true;
  }
  const VISIT =
    /^(Compra en el súper|Ropa|Bar y|Peluq|Remedios|Tratamiento|Compra de (heladera|computadora|auto)|Celulares|Materiales para la casa|Taller mec|Donativo|Regalos)/;
  function feed(ev, quiet, one) {
    // one: modo lento, una sola transacción bien visible
    if (still || quiet) return;
    const m = ev.length > 40 ? Math.ceil(ev.length / 24) : 1,
      big = {};
    ev.forEach((e0, i) => {
      const sf = Motor.sitio(W, e0.f),
        st = Motor.sitio(W, e0.t),
        e = sf !== e0.f || st !== e0.t ? { ...e0, f: sf, t: st } : e0,
        T = FREIGHT[e.k],
        home = PLACES[e.f] && PLACES[e.f].t === 'casa';
      if (e.k === 'Pasajes') {
        if (e.t === 'ext') viajan(e.f);
        else {
          const o = { own: 'trans', at: 'trans', bus: 1 };
          go(o, 'ext');
          trucks.push(o);
        }
      }
      if (e.k === 'Turistas') llegan(e.x);
      if (
        e.k === 'Importación de gas licuado' ||
        e.k === 'Exportación de aceite' ||
        e.k === 'Exportación de granos' ||
        (e.k === 'Importación' && Math.random() < 0.3)
      )
        ride('barco');
      if (T) mandaCamion(e, T);
      const kid = PLACES[e.t] && PLACES[e.t].t === 'casa';
      if ((e.k === 'Retiro de efectivo' && kid) || (e.k === 'Compra de dólares para ahorrar' && home && W.runs.dolar)) {
        const h = kid ? e.t : e.f,
          b = kid ? e.f : real('bc'),
          o = walkers.find(o => o.p.h === h && o.p.age > 17 && !o.err && !o.p.away && !o.p.sick);
        if (o && !o.path && o.at === h) {
          o.err = { to: b, get: kid, e: one ? e : null };
          o.wait = 0;
          if (one) return;
        }
      }
      if (home && VISIT.test(e.k) && PLACES[e.t] && e.t !== 'ext' /* lo que se trae de afuera no se va a buscar a pie */) {
        const L = walkers.filter(o => o.p.h === e.f && o.p.age > 13 && !o.err && !o.p.away && !o.p.sick),
          o = L.find(o => o.at === e.f && !o.path) || L.find(o => !o.path || o.to !== e.f);
        if (o) {
          o.err = { to: Motor.lugarVenta(W, e.t, e.f), k: e.k, e: one ? e : null };
          if (o.at === e.f && !o.path) o.wait = 0;
          if (one) return;
        }
      } // va quien está en casa; si no hay nadie, alguien pasa a la vuelta del trabajo
      if (one) {
        paga(e);
        return;
      }
      if (i % m && !one) return;
      const nm = /^Sueldo|Aguinaldo/.test(e.k) ? (e.n || '').split(',')[0] : '';
      for (const [id, s] of [
        [e.f, -1],
        [cobraEn(e), 1]
      ]) {
        if (!PLACES[real(id)]) continue;
        const at = where(id, s > 0 ? nm : '');
        if (typeof at === 'object') float(at, (s < 0 ? '−' : '+') + money(e.x), s < 0);
        else {
          const k = at + s;
          (big[k] = big[k] || { at, s, x: 0 }).x += e.x;
        }
      }
    });
    for (const b of Object.values(big)) float(b.at, (b.s < 0 ? '−' : '+') + money(b.x), b.s < 0);
  }
  const cobraEn = e => (PLACES[e.f] && PLACES[e.f].t === 'casa' ? Motor.lugarVenta(W, e.t, e.f) : e.t); // lo que paga una casa se cobra en el local donde compra
  function paga(e) {
    // la plata cambia de manos: un menos arriba de quien paga y un más arriba de quien cobra
    if (e.k === 'Compra en el súper' && e.q) {
      float('stock', `−${Math.round(e.q).toLocaleString('es-AR')} u.`, 1);
    }
    const nm = /^Sueldo|Aguinaldo/.test(e.k) ? (e.n || '').split(',')[0] : '';
    for (const [id, s] of [
      [e.f, -1],
      [cobraEn(e), 1]
    ])
      if (PLACES[real(id)]) float(where(id, s > 0 ? nm : ''), (s < 0 ? '−' : '+') + money(e.x), s < 0);
  }
  function arrive(o) {
    // quien llega paga y se lleva lo que compró
    const e = o.err;
    if (!e || o.at !== e.to) return;
    o.err = null;
    if (e.e) paga(e.e);
    o.bag = e.get ? 0 : 1;
    o.stay = e.get ? 5 : 2;
  }
  // si no sos gobierno nacional, el Banco Central y el Congreso no están en el pueblo
  let solo = false; // al empezar de cero: solo el territorio, la iglesia y quienes adoran
  const monte = ([x, y]) =>
      Math.abs(y - 9) > 0.8 &&
      !(x > 4 && x < 15 && y > 3 && y < 9) &&
      !(x > 4 + QX && x < 21.6 + QX && y < -1.6 + QY && y > -9.4 + QY) &&
      !(y > -2 && y < 23 && RX.some(q => Math.abs(q - x) < 0.8)) &&
      !(x > WEST && x < 40 && RY.some(q => Math.abs(q - y) < 0.8)),
    fieles = () => W.p.filter(p => p.fe === 2 || p.job === 'igl');
  const campo = id =>
      !solo && !!W && (W.a[id] ? W.a[id].lot === 3 : PLACES[id] && PLACES[id].lc ? !(W.sed && W.sed[id]) : !!(PLACES[id] && PLACES[id].vx)),
    noHay = id => !!W && typeof id === 'string' && (!!(W.a[id] && W.a[id].nunca) || Motor.sinLugar(W, id)),
    /* un lugar que este pueblo no tiene: queda el terreno */ away = id =>
      solo ? id !== 'igl' : ((id === 'bc' || id === 'cong') && W && W.border !== 'pais') || campo(id) || noHay(id),
    real = id => (away(id) ? 'ext' : (W && W.a[id] && W.a[id].lug) || id);

  // ───── el sol: sale por el este, al mediodía está al norte y se pone por el oeste; en verano el día es más largo ─────
  function sol() {
    // a esta hora: color de la luz, cuánta noche hay, hacia dónde cae la sombra y cuánto mide
    const m = Motor.calW(W, Math.max(1, W.day)).m,
      largo = 12 + 2.2 * Math.cos((m / 6) * Math.PI),
      s0 = 13 - largo / 2,
      s1 = 13 + largo / 2,
      h = hora,
      N = [74, 90, 150],
      K = [
        [0, N],
        [s0 - 1.2, N],
        [s0 - 0.3, [168, 146, 184]],
        [s0 + 0.5, [255, 208, 172]],
        [s0 + 2.2, [255, 250, 240]],
        [13, [255, 255, 255]],
        [s1 - 1.8, [255, 246, 228]],
        [s1 - 0.4, [255, 192, 142]],
        [s1 + 0.3, [186, 138, 168]],
        [s1 + 1.3, N],
        [24, N]
      ];
    let i = 0;
    while (i < K.length - 2 && h > K[i + 1][0]) i++;
    const t = Math.max(0, Math.min(1, (h - K[i][0]) / (K[i + 1][0] - K[i][0] || 1))),
      c = K[i][1].map((v, j) => v + (K[i + 1][1][j] - v) * t),
      u = (h - s0) / largo,
      dia = u > 0 && u < 1,
      e = dia ? Math.sin(u * Math.PI) : 0,
      r = (a, b) => Math.max(0, Math.min(1, (h - a) / (b - a)));
    return {
      c,
      n: h > 13 ? r(s1 - 0.3, s1 + 0.6) : 1 - r(s0 - 0.5, s0 + 0.2),
      a: dia ? 0.25 * Math.min(1, e * 4) : 0,
      x: dia ? -Math.cos(u * Math.PI) : 0,
      y: dia ? 0.25 + 0.3 * e : 0,
      l: Math.min(2.6, 0.5 / Math.max(0.16, e))
    };
  }
  const TODA = ['hosp', 'clin', 'comi', 'luz', 'agua', 'gas', 'acei', 'puerto', 'aero'],
    prende = id => {
      // quién tiene la luz prendida a esta hora
      if (solo) return id === 'igl';
      const b = PLACES[id],
        h = hora,
        z = b.i || id.charCodeAt(0) + id.length;
      if (b.t === 'casa')
        return (
          !!W.a[id] &&
          W.a[id].np > 0 &&
          !W.p.some(p => p.h === id && p.away) &&
          (h > 12 ? h < 22.6 + ((z * 7) % 12) * 0.11 : h > 5.6 + ((z * 5) % 10) * 0.1)
        );
      return TODA.includes(id) || (id === 'bar' ? h > 12 || h < 1 : id === 'igl' ? h > 12 && h < 22 : h > 12 ? h < 20.6 : h > 6.6);
    };
  let sinLuz = [0, 0];
  const falta3 = () => {
      const k = W.day * 100 + (W.nor || []).length;
      if (sinLuz[0] !== k) sinLuz = [k, Motor.corte(W, 'luz')];
      return sinLuz[1];
    },
    conLuz = (x, y) => {
      const c = falta3();
      return !(c > 0.05 && Math.abs(Math.sin(x * 7 + y * 3)) < c * 1.6);
    }; // con cortes, algunos faroles quedan apagados
  const PASO = 0.22;
  let oculto = false; // la gente camina despacio, para poder elegirla. Mientras se mira una casa por dentro, el pueblo sigue andando pero no se dibuja
  function frame(dt) {
    // un paso del pueblo: se mueven las vacas, la gente, los autos, los camiones y los aviones
    if (!W) return;
    if ((W.neg || null) !== NEG0) apoda();
    census();
    if (solo) cows = [];
    else {
      const g = LOTS.map((l, i) => i).filter(i => lotUse(i) === 'vacas'),
        n = Math.min(90, Math.round((W.herd.estan + W.herd.coop) / 8));
      cows = [];
      for (let i = 0; i < n && g.length; i++) {
        const lk = g[i % g.length],
          l = LOTS[lk],
          t = still ? 0 : time * 0.02,
          x = l.x + 0.3 + (l.w - 0.6) * (0.5 + 0.5 * Math.sin(i * 12.9 + t)),
          y = l.y + 0.35 + (l.d - 0.6) * (0.5 + 0.5 * Math.sin(i * 7.3 + t * 1.3));
        cows.push([x, y, lk, i]);
      }
      fallen = fallen.filter(o => (o.u += dt) < 9);
    }
    const v = 1.5 * Math.min(3, Math.sqrt(speed || 0) + 0.2);
    if (still && viajes.length) limpiaAero();
    if (!still && (speed || busy())) {
      traffic(dt);
      if (speed) aeropuerto(dt);
      for (const o of walkers) {
        if (o === hoverP || (!speed && !(o.err && o.err.s))) continue;
        if (o.path) {
          if (avanza(o, dt * (o.car ? o.sp || 0 : PASO * M6 * apuro(o) * ritmo(o)), dt)) {
            if (o.car) {
              const G = garage[o.p.h];
              garage[o.p.h] = { at: o.at, by: o.id, slot: G && G.res && G.res.v !== 9 ? G.res : null };
            }
            o.car = null;
            o.wait = o.at === 'plaza' || Motor.rubro(duenoL(o.at)) === 'bar' ? 12 + ((o.id * 13) % 53) : 2 + (o.id % 3);
            arrive(o);
            /* quien llega a la plaza o al bar se queda un rato, cada uno el suyo: si no, pegan todos la vuelta juntos */ if (
              o.at === o.p.h
            )
              o.bag = 0;
          }
        } else if (o.vj) {
          o.stay = 0;
        } else if (o.p.away) {
          o.at = o.p.h;
        } else if (o.stay > 0) o.stay -= dt;
        else if ((o.wait -= dt) < 0) {
          const destino = suLocal(o, next(o)),
            t = noHay(destino) ? null : real(destino);
          /* si el lugar adonde iría no existe, se queda */ if (t && PLACES[t] && PLACES[o.at] && t !== o.at) go(o, t);
          else {
            if (o.err && o.err.to === o.at) arrive(o);
            o.wait = 1.2 + (o.id % 4) * 0.4;
          }
        }
      }
      trucks = trucks.filter(o => {
        if (!speed && !o.s) return true;
        if (!avanza(o, dt * (o.sp || 0), dt)) return true;
        if (o.q) float('stock', `+${Math.round(o.q).toLocaleString('es-AR')} u.`);
        return false;
      });
      if (speed) rides = rides.filter(o => (o.u += dt * 0.026 * Math.min(2, v)) < 1);
    }
    floats = floats.filter(f => (f.u += dt / 2.1) < 1);
    nube(dt);
    if (V3 && !oculto) V3.cuadro(dt);
  }
  let cloud = null,
    seen = null; // lo que cae del cielo cuando se manda o toca una inclemencia
  function nube(dt) {
    const k = W.sky;
    if (k && k !== seen) {
      if (seen !== null || W.day - k.d < 2) cloud = { k: k.k, lot: k.one ? k.lot : null, u: 0 };
      seen = k;
    }
    if (!cloud) return;
    cloud.u += dt / 9;
    if (cloud.u >= 1) cloud = null;
  }
  const ARBOL = [8.95, 5.95],
    hayArbol = () => {
      const c = Motor.cal(Math.max(1, W.day));
      return W.r.fie > 0 && ((c.m === 11 && c.d >= 8) || (c.m === 0 && c.d <= 6));
    }; // del 8 de diciembre al 6 de enero
  function tratos(W, id) {
    // con quién movió más plata el mes pasado, hasta doce. a y b: el lugar que se puede tocar en cada punta
    if (!id || !W.pairs) return [];
    const G = {},
      en1 = (z, k) => (z === 'ext' ? (/^(Pasajes|Turistas|Gastos de viaje)/.test(k) ? 'aero' : 'puerto') : z);
    for (const p of Object.values(W.pairs))
      if ((p.f === id || p.t === id) && p.f !== p.t && PLACES[p.f] && PLACES[p.t]) {
        const a = en1(p.f, p.k),
          b = en1(p.t, p.k);
        if (a === b) continue;
        const g = (G[a + '>' + b] = G[a + '>' + b] || { f: p.f, t: p.t, a, b, x: 0, l: [] });
        g.x += p.x;
        g.l.push(p);
      }
    const l = Object.values(G)
      .sort((a, b) => b.x - a.x)
      .slice(0, 12);
    for (const g of l) g.l.sort((a, b) => b.x - a.x);
    return l;
  }

  // ───── cámara: la maneja la vista en 3D ─────
  let sigo = null; // a quién sigue la cámara
  const look = (id, near) => V3 && V3.look(id, near),
    whole = () => V3 && V3.whole();
  function sueloDe(gx, gy) {
    // qué hay en ese punto cuando no se tocó gente, autos ni edificios
    if (solo) return null;
    if (gx < -11.2 && gy > orilla(gx) - 1.2 && gy < lejos(gx) + 0.8) return 'luz';
    const k = LOTS.findIndex(l => gx > l.x && gx < l.x + l.w && gy > l.y && gy < l.y + l.d);
    if (k >= 0) return 'lote' + k;
    if (enPlaza([gx, gy])) return 'plaza';
    if (gy > orilla(gx) - 0.2 && gy < lejos(gx)) return 'puerto';
    const R = red();
    if (
      R.XL.some(q => Math.abs(q - gx) < 0.5 && enX(R, q, gy)) ||
      R.YL.some(q => Math.abs(q - gy) < 0.5 && enY(R, q, gx)) ||
      (Math.abs(gy - CAL) < 0.5 && gx > ESTE0 && gx < 20.8 + QX) ||
      (Math.abs(gy - TIE) < 0.35 && gx > 28 && gx < 36.2)
    )
      return 'calle';
    return null;
  }
  function init(on) {
    onPick = on.pick;
    onHover = on.hover || onHover;
    onMenu = on.menu || onMenu;
    onDoble = on.doble || onDoble;
  }
  function fall(id) {
    const w = cows.find(w => w[3] === +id.split('_')[1]);
    if (w) fallen.push({ x: w[0], y: w[1], i: w[3], u: 0 });
  }
  let V3 = null; // la vista en 3D: dibuja lo que decide este archivo y se queda con la cámara
  const CAMI = [
      [4.3, 5.97],
      [5, 5.98],
      [5.75, 6.12]
    ],
    TRAZA = [
      [
        [5, -2.4],
        [5, 12]
      ],
      [
        [17, -2],
        [17, 11.6]
      ],
      [
        [2.2, -1],
        [19.2, -1]
      ],
      [
        [1, 9],
        [19.8, 9]
      ]
    ],
    enPlaza = ([x, y]) => x > PZR[0] - 0.02 && x < PZR[2] + 0.02 && y > PZR[1] - 0.02 && y < PZR[3] + 0.02; // al empezar de cero: la huella de la puerta de la iglesia a la plaza, y las primeras calles, marcadas en la tierra
  const datos3 = () => ({
      solo,
      monte,
      enPlaza,
      PZR,
      RUR,
      caj,
      CAMI,
      TRAZA,
      W,
      PLACES,
      RIG,
      LOTS,
      TREES,
      LAMPS,
      POSTES,
      ISLAS,
      RX,
      RY,
      XS,
      YS,
      CAL,
      QX,
      QY,
      TIE,
      SENDA,
      TRAZADO,
      MANZ,
      red,
      loteo: () => LOT,
      local: id => (W && W.sed && W.sed[id] ? { f: Motor.rubro(W.sed[id]), cer: !!W.sedc[id] } : null),
      esquina: (x, y) => cruce(red(), x, y),
      WEST,
      VY,
      CO,
      HW,
      orilla,
      lejos,
      enIsla,
      doblar,
      plano,
      enAero,
      RUTA,
      KOL,
      ARBOL,
      hayArbol,
      conLuz,
      prende,
      away,
      campo,
      lotUse,
      parked,
      MED,
      sitios3,
      tipoDe,
      sueloDe,
      headOf,
      corte,
      desde,
      CORTE,
      real,
      sol,
      month,
      leafCol,
      enc3
    }),
    vivos3 = () => ({
      W,
      ...(solo
        ? { walkers: [], trucks: [], garage: {}, aviones: [], foras: [], rides: [], cows: [], fallen: [], floats: [] }
        : { walkers, trucks, garage, aviones, foras, rides, cows, fallen, floats }),
      time,
      still,
      speed,
      sel: (W && W.a[sel] && W.a[sel].lug) || sel,
      hover,
      hora,
      inset,
      cloud,
      V: 1
    });
  window.Pueblo = {
    trecho: () => (trecho(), TRE),
    puerta: id => (PLACES[id] ? PLACES[id].acc[0] : null),
    camino: (a, b) => (PLACES[a] && PLACES[b] ? route(a, b) : null),
    segHora,
    datos3,
    vivos3,
    avisos3: () => ({
      pick: (id, ...q) => onPick(duenoL(id), ...q),
      hover: (id, ...q) => onHover(duenoL(id), ...q),
      menu: (id, ...q) => onMenu(duenoL(id), ...q),
      doble: (id, ...q) => (PLACES[id] && PLACES[id].lc && !(W && W.sed && W.sed[id] && !W.sedc[id]) ? false : onDoble(id, ...q)),
      toca: o => {
        hoverP = o;
      },
      hover3: id => {
        hover = id;
      }
    }),
    set vista3(v) {
      V3 = v;
    },
    get vista3() {
      return V3;
    },
    sol,
    get solo() {
      return solo;
    },
    set solo(v) {
      solo = !!v;
      sel = hover = null;
    },
    en: id =>
      solo
        ? id === 'igl'
          ? fieles()
          : []
        : walkers.filter(o => o.at === real(id) && (!o.path || o.hold) && !o.p.away && !o.vj).map(o => o.p),
    dentro: h => walkers.filter(o => o.p.h === h && o.at === h && (!o.path || o.hold) && !o.p.away && !o.vj).map(o => o.p),
    set oculto(v) {
      oculto = v;
    },
    get inset() {
      return inset;
    },
    _dbg: () => ({
      aviones,
      pista,
      viajes,
      foras,
      viajan,
      llegan,
      walkers,
      trucks,
      garage,
      VE,
      PI,
      ES,
      caja,
      pie,
      tapa,
      traza,
      viaje,
      route,
      sitios,
      lugares,
      cruces,
      met,
      zonas,
      W
    }),
    autoDe: h => {
      const w = walkers.find(o => o.p.h === h && o.car && o.path),
        G = garage[h];
      return w ? { drv: w.p, to: w.to } : { at: G ? G.at : h };
    },
    init,
    busy,
    frame: dt => {
      time += dt;
      frame(dt);
    },
    feed,
    LABEL,
    PLACES,
    look,
    whole,
    fall,
    float,
    setZoom: f => V3 && V3.zoom(f),
    lotUse,
    set inset(v) {
      inset = v;
    },
    person: id => walkers.find(o => o.id === id),
    que: id => {
      const o = walkers.find(o => o.id === id);
      return (
        o && {
          at: o.at,
          to: o.path && !o.hold ? o.to : o.vj && o.vj.f === 'vuelve' ? o.vj.h : null,
          car: !!o.car,
          bag: !!o.bag,
          err: o.err && o.err.to,
          away: o.p.away
        }
      );
    },
    trae: h => {
      const o = walkers.find(o => o.p.h === h && ((o.err && o.err.k === 'Compra en el súper') || o.bag));
      return o ? (o.bag ? 'viene en camino' : o.path && o.to === o.err.to ? 'yendo a hacerla' : 'pendiente') : '';
    },
    set hora(v) {
      hora = v;
    },
    get hora() {
      return hora;
    },
    get sigue() {
      return sigo;
    },
    set sigue(v) {
      sigo = v;
      if (V3) V3.sigue(v);
    },
    set world(w) {
      W = w;
      apoda();
      asienta();
      people();
      trucks = [];
      floats = [];
      rides = [];
      fallen = [];
      diaV = -1;
      limpiaAero();
      cloud = null;
      seen = w.sky || 0;
    },
    set sel(v) {
      sel = v;
    },
    get sel() {
      return sel;
    },
    set still(v) {
      still = v;
    },
    set speed(v) {
      speed = v;
    },
    tratos
  };
})();

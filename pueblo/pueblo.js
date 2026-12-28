/* Economía Espejo · el pueblo en marcha: dónde queda cada cosa, por dónde se camina y se maneja, adónde va cada persona a cada hora,
   los autos, los camiones, los aviones y los barcos. No dibuja: quien dibuja es `tres/`, que en cada cuadro lee `datos3()` y `vivos3()`.
   La ubicación de cada lugar es un dato: para sumar uno, se agrega en PLACES. */
(function () {
  'use strict';
  const CENTRO_NS = [-7, 5, 17, 23],
    CENTRO_EO = [-1, 9, 19],
    CALLE_RURAL = 14; // las calles del centro: van de norte a sur las de CENTRO_NS y de este a oeste las de CENTRO_EO. El resto del pueblo sigue esa misma cuadrícula (TRAZADO). CALLE_RURAL: la calle de las fábricas, que sale de la 17 hacia el campo
  const TECHOS = ['#b5432e', '#5d6f86', '#8c4a34', '#c06a35', '#3f5a52', '#7b4a63', '#a7552f', '#4f6379'],
    PAREDES = ['#f3e3c3', '#f5d9c0', '#f7efe0', '#dfe7ea', '#fbf3e4', '#e7e3cf', '#f4e0d2', '#f2ead9'];
  let cuantasCasas = 0;
  const redondea = valor => Math.round(valor * 100) / 100;
  const CAL = -6,
    COUNTRY_X = 20,
    COUNTRY_Y = -0.8,
    TIE = 22.98,
    SENDA = [
      [28.3, 22.98],
      [28.3, 20.42],
      [23, 20.42]
    ]; // la calle del country, afuera del pueblo, al noreste (COUNTRY_X y COUNTRY_Y: cuánto está corrido su predio), y la de tierra de la villa, al sur, con el camino que la une al pueblo
  // casa: x, y, calle a la que sale, tipo (medio | alto | bajo | campo)
  const creaCasa = (x, y, road, clase = 'medio', anchoPedido = 0) => {
    const i = cuantasCasas++,
      esCountry = clase === 'country',
      esVilla = clase === 'villa',
      big = clase === 'alto' || esCountry,
      ancho = anchoPedido ? anchoPedido : esCountry ? 2.9 : big ? 2.2 : esVilla ? 1.25 : clase === 'bajo' ? 1.5 : 1.7;
    return {
      x,
      y,
      road,
      w: ancho,
      d: esCountry ? 1.8 : big ? 1.6 : esVilla ? 1 : 1.35,
      h: esCountry ? 1.7 : big ? 1.75 : esVilla ? 0.72 : clase === 'bajo' ? 0.95 : 1.15,
      t: 'casa',
      k: clase,
      i,
      roof: TECHOS[(i * 5 + 2) % 8],
      wall: clase === 'bajo' ? ['#d9b48f', '#c9a27e', '#d5c0a6'][i % 3] : PAREDES[(i * 3 + 1) % 8],
      acc: [
        [x + ancho + 0.3, y + 0.8],
        [x + ancho + 0.3, road]
      ],
      lab: big ? 2.6 : 1.95
    };
  };
  const B = (x, y, ancho, fondo, alto, tipo, road, extra = {}) => ({
    x,
    y,
    w: ancho,
    d: fondo,
    h: alto,
    t: tipo,
    acc: [
      [x + ancho / 2, y + fondo + 0.25],
      [x + ancho / 2, road]
    ],
    lab: alto + 0.95,
    ...extra
  });
  // un edificio puesto por su frente: mira dice hacia dónde da (0 al sur, 1 al oeste, 2 al norte, 3 al este), road es la calle a la que da, centroCalle es dónde queda su centro a lo largo de esa calle y ret, a cuánto del eje de la calle queda el frente
  const creaPorFrente = (mira, road, centroCalle, ancho, fondo, alto, tipo, extra = {}, ret = 0.9) => {
    const hastaCentro = ret + fondo / 2,
      centroX = mira === 1 ? road + hastaCentro : mira === 3 ? road - hastaCentro : centroCalle,
      centroY = mira === 0 ? road - hastaCentro : mira === 2 ? road + hastaCentro : centroCalle,
      hastaPuerta = fondo / 2 + 0.25,
      puerta =
        mira === 0
          ? [centroX, centroY + hastaPuerta]
          : mira === 1
            ? [centroX - hastaPuerta, centroY]
            : mira === 2
              ? [centroX, centroY - hastaPuerta]
              : [centroX + hastaPuerta, centroY];
    return {
      x: redondea(centroX - ancho / 2),
      y: redondea(centroY - fondo / 2),
      w: ancho,
      d: fondo,
      h: alto,
      t: tipo,
      q: mira,
      road,
      acc: [puerta, mira & 1 ? [road, puerta[1]] : [puerta[0], road]],
      lab: alto + 0.95,
      ...extra
    };
  };
  const huellaDe = edificio => {
    const centroX = edificio.x + edificio.w / 2,
      centroY = edificio.y + edificio.d / 2,
      girado = edificio.q & 1,
      medioAncho = (girado ? edificio.d : edificio.w) / 2,
      medioFondo = (girado ? edificio.w : edificio.d) / 2;
    return [centroX - medioAncho, centroY - medioFondo, centroX + medioAncho, centroY + medioFondo];
  }; // lo que ocupa de verdad en la cuadrícula: quien mira al este o al oeste está girado un cuarto de vuelta
  const PLACES = {
    h1: creaCasa(0.35, 0.35, 4),
    h2: creaCasa(2.75, 0.35, 4),
    h3: creaCasa(0.35, 2.2, 4),
    h4: creaCasa(2.75, 2.2, 4),
    h6: creaCasa(0.35, 10.1, 14),
    h7: creaCasa(2.75, 10.1, 14),
    h8: creaCasa(0.35, 11.9, 14),
    h9: creaCasa(2.75, 11.9, 14),
    h10: creaCasa(0.35, 15.1, 19),
    h14: creaCasa(2.75, 15.1, 19),
    h15: creaCasa(0.35, 16.9, 19),
    h16: creaCasa(2.75, 16.9, 19),
    h5: creaCasa(5.7, 14.7, 19, 'alto'),
    h11: creaCasa(8.2, 14.7, 19, 'alto'),
    h12: creaCasa(5.7, 16.8, 19, 'alto'),
    h13: creaCasa(8.2, 16.8, 19, 'alto'),
    h17: creaCasa(11.85, 15.1, 19),
    h18: creaCasa(14.3, 15.1, 19),
    h27: creaCasa(11.85, 16.9, 19),
    h28: creaCasa(14.3, 16.9, 19),
    h20: creaCasa(0.35, 20, 19, 'bajo'),
    h21: creaCasa(2.8, 20, 19, 'bajo'),
    h22: creaCasa(0.35, 21.7, 19, 'bajo'),
    h29: creaCasa(2.8, 21.7, 19, 'bajo'),
    h30: creaCasa(5.8, 20, 19, 'bajo'),
    h31: creaCasa(8.3, 20, 19),
    h32: creaCasa(5.8, 21.7, 19),
    h19: creaCasa(0.35, 7.1, 9),
    h23: creaCasa(31.6, 10.2, 14, 'alto'),
    h24: creaCasa(25, 14.8, 14, 'campo'),
    h25: creaCasa(27.6, 14.8, 14, 'campo'),
    h26: creaCasa(34.4, 11.6, 14, 'campo'),
    h33: creaCasa(-3.9, 12.1, 14),
    h34: creaCasa(-6.35, 11.9, 14, 'alto'),
    h35: creaCasa(-3.9, 15, 14),
    h36: creaCasa(-6.35, 15, 14),
    h37: creaCasa(-3.9, 16.9, 19),
    h38: creaCasa(-6.35, 16.9, 19),
    h39: creaCasa(-3.9, 20.4, 19),
    h40: creaCasa(-6.35, 20.4, 19),
    h41: creaCasa(8.3, 21.7, 19),
    h42: creaCasa(5 + COUNTRY_X, -8.3 + COUNTRY_Y, CAL, 'country'),
    h43: creaCasa(9 + COUNTRY_X, -8.3 + COUNTRY_Y, CAL, 'country'),
    h44: creaCasa(13 + COUNTRY_X, -8.3 + COUNTRY_Y, CAL, 'country'),
    h45: creaCasa(17 + COUNTRY_X, -8.3 + COUNTRY_Y, CAL, 'country'),
    h46: creaCasa(14 + COUNTRY_X, -4.15 + COUNTRY_Y, CAL, 'country'),
    h47: creaCasa(28.9, 21.62, TIE, 'villa'),
    h48: creaCasa(30.5, 21.72, TIE, 'villa'),
    h49: creaCasa(32.1, 21.6, TIE, 'villa'),
    h50: creaCasa(33.7, 21.7, TIE, 'villa'),
    h51: creaCasa(29.9, 23.32, TIE, 'villa'),
    h52: creaCasa(32.7, 23.3, TIE, 'villa'),
    gob: creaPorFrente(0, -1, 10.2, 3.6, 1.9, 1.75, 'gob', { lab: 3.6 }),
    bolsa: creaPorFrente(1, 17, 2.9, 1.35, 1.75, 1.9, 'bolsa', { lab: 3.4 }),
    inst: B(31.4, 14.75, 2.5, 1.4, 1.35, 'inst', 14, {
      lab: 2.6,
      acc: [
        [31.1, 16.25],
        [31.1, 14]
      ]
    }),
    cong: creaPorFrente(0, -1, 14.4, 3.5, 1.9, 1.5, 'cong', { lab: 3.7 }),
    bc: creaPorFrente(0, -1, 6.8, 2, 1.9, 1.9, 'bc', { lab: 3.1 }),
    bn: creaPorFrente(1, 17, 0.9, 1.4, 1.4, 1.9, 'banco', { c: '#c9d8df', s: '#1c6b74' }),
    bs: creaPorFrente(1, 17, 4.6, 1.4, 1.4, 1.9, 'banco', { c: '#e6d3c6', s: '#9c3f2a' }),
    super: creaPorFrente(2, 9, 11.5, 2.7, 2, 1.1, 'super'),
    dist: B(18, 5.6, 2.9, 2.1, 1.25, 'dist', 9),
    aseg: creaPorFrente(3, 23, 5.4, 1.3, 1.1, 1.5, 'local', { c: '#e3e7f2', s: '#1f4e8c', lab: 2.3 }),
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
    pelu: creaPorFrente(2, 9, 6.4, 1.2, 1.1, 1, 'local', { c: '#f0b7c4', s: '#a1305a' }),
    estu: creaPorFrente(2, 9, 7.85, 1.2, 1.1, 1.5, 'local', { c: '#d9d3c2', s: '#3d5a3c' }),
    limp: creaPorFrente(2, 9, 9.25, 1.1, 1.1, 1, 'local', { c: '#bfe0e2', s: '#1d6f86' }),
    esc: creaPorFrente(1, 5, 12.9, 2.5, 1.4, 1.05, 'esc'),
    hosp: creaPorFrente(1, 5, 15.6, 1.8, 1.6, 1.7, 'hosp'),
    inmo: creaPorFrente(2, 9, 13.9, 1.3, 1.1, 1.15, 'inmo'),
    tele: creaPorFrente(2, 9, 15.5, 1.2, 1.1, 1.3, 'tele', { lab: 2.5 }),
    clin: creaPorFrente(3, 17, 12.6, 1.4, 1.2, 1.6, 'clin'),
    ropa: B(17.9, 9.8, 1.5, 1.1, 1.1, 'local', 9, {
      c: '#f2d7a6',
      s: '#c4572b',
      acc: [
        [19.6, 10.3],
        [19.6, 9]
      ]
    }),
    tecno: creaPorFrente(0, 19, 11, 2.3, 1.4, 1.2, 'tecno'),
    bar: creaPorFrente(3, 17, 15.2, 2, 1.4, 1.5, 'bar'),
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
    hidro: creaPorFrente(0, 9, -9.4, 3.4, 2.6, 1, 'hidro', { lab: 3 }),
    cant: creaPorFrente(2, 9, -9.8, 4.2, 2.5, 0.9, 'cant', { lab: 2.5 }),
    corr: creaPorFrente(2, 9, -3.2, 2.6, 1.5, 1.1, 'corr', { lab: 2.1 }),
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
  const PLAZA = PLACES.plaza,
    PZR = [PLAZA.x - 0.38, PLAZA.y - 0.38, PLAZA.x + PLAZA.w + 0.38, PLAZA.y + PLAZA.d + 0.38]; // la plaza ocupa su manzana entera: de dónde a dónde llega su vereda
  const entre0y1 = valor => Math.max(0, Math.min(1, valor)),
    orilla = x => {
      const base =
          24.75 +
          0.34 * Math.sin(x * 0.55 + 1) +
          0.2 * Math.sin(x * 1.27) +
          0.1 * Math.sin(x * 2.9) -
          0.2 * Math.max(0, -10 - x) -
          0.1 * Math.max(0, x - 42),
        enPuerto = entre0y1((x - 16.1) / 0.35) * entre0y1((23.9 - x) / 0.35);
      return base + (22.95 - base) * enPuerto;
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
  const POR_CASILLA = 6; // una casilla son seis metros
  // Las medidas de cada calle, en metros desde el eje: por dónde van los autos, dónde se estaciona, hasta dónde hay asfalto, hasta dónde hay vereda y por dónde camina la gente
  const CORTE = {
      calle: { ca: 1.7, es: 4.3, as: 5.4, ac: 7.4, pe: 6.7 },
      avenida: { ca: 2.3, es: 5.1, as: 6.2, ac: 8.6, pe: 7.6 },
      privada: { ca: 1.7, es: 0, as: 3.5, ac: 5, pe: 4.4 },
      barrio: { ca: 1.3, es: 0, as: 2.7, ac: 4.2, pe: 3.4 }
    },
    corte = calle => (calle === 9 ? CORTE.avenida : calle === CALLE_RURAL ? CORTE.barrio : CORTE.calle);
  const ANCHO = calle => corte(calle).ac / POR_CASILLA - 0.5,
    desde = (calle, metros) => {
      const medio = ANCHO(calle),
        casillas = metros / POR_CASILLA;
      return casillas <= 0.5 + medio ? casillas / (1 + 2 * medio) : casillas - medio;
    }; // desde: a cuántas casillas del eje queda ese metro. En la cuadrícula la vereda siempre termina a media casilla
  const ensancheHasta = (valor, calles) => {
    let total = 0;
    for (const calle of calles) total += ANCHO(calle) * Math.max(-1, Math.min(1, (valor - calle) * 2));
    return total;
  };
  // El pueblo crece en damero, con manzanas grandes: una calle cada doce casillas a lo ancho y cada diez a lo largo, y casas en los cuatro frentes, con los fondos en el corazón de la manzana. Todas las calles siguen derecho, con su mismo ancho, hacia el oeste y hacia el norte (al sur está el río y al este el campo). Nada está puesto a mano: TRAZADO dice cada cuánto hay una calle y cuántas se pueden abrir, y de ahí salen las calles (POSIBLES_NS las que van de norte a sur, POSIBLES_EO las que cruzan), las manzanas (MANZANAS) y los lotes. En cada manzana se mira qué parte de cada frente quedó libre (`fr`: lo que no ocupan la iglesia, la plaza ni los edificios puestos a mano) y ahí van las casas, cada una mirando a su calle (q: 0 al sur, 1 al oeste, 2 al norte, 3 al este). Se llenan enteras, de la plaza hacia afuera y por anillos, así el pueblo no deja huecos: primero las casas del comienzo (FIJAS) y después los lotes nuevos, que son campo hasta que vive alguien (cuántos y de qué tipo: LOTES y LOTE, en motor/poblacion.js; los doce primeros son los del loteo, motor/barrio.js). Para que entre más gente alcanza con subir `oeste` o `norte`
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
    POSIBLES_NS = [],
    POSIBLES_EO = [],
    MANZANAS = {};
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
  const lugarEn = (manzana, frente, centro, ancho, fondo) => {
    const hastaCentro = TRAZADO.frente + fondo / 2,
      centroX = frente === 1 ? manzana.xw + hastaCentro : frente === 3 ? manzana.xe - hastaCentro : centro,
      centroY = frente === 0 ? manzana.S - hastaCentro : frente === 2 ? manzana.N + hastaCentro : centro;
    return {
      x: redondea(centroX - ancho / 2),
      y: redondea(centroY - fondo / 2),
      q: frente,
      road: [manzana.S, manzana.xw, manzana.N, manzana.xe][frente],
      vx: 1,
      mz: manzana.k
    };
  }; // dónde queda una casa de ese ancho y ese fondo, a la altura centro del frente de la manzana
  {
    const trazado = TRAZADO,
      primerNumero = cuantasCasas + 13,
      callesManzana = [],
      HONDO = trazado.fondo;
    for (let i = trazado.oeste; i >= 1; i--) POSIBLES_NS.push(CENTRO_NS[0] - i * trazado.ox);
    POSIBLES_NS.push(...CENTRO_NS);
    for (let j = trazado.norte; j >= 1; j--) callesManzana.push(CENTRO_EO[0] - j * trazado.oy);
    callesManzana.push(...CENTRO_EO);
    POSIBLES_EO.push(...new Set([...callesManzana, CALLE_RURAL, CAL]));
    POSIBLES_EO.sort((a, b) => a - b); // callesManzana: las calles que arman manzanas. La de las fábricas y la del country son calles sueltas
    const ocupado = [];
    for (const id in PLACES) {
      const edificio = PLACES[id];
      if (!edificio.w || FIJAS.includes(id)) continue;
      ocupado.push(id === 'plaza' ? PZR : huellaDe(edificio));
      for (let i = 0; i + 1 < edificio.acc.length; i++) {
        const punto = edificio.acc[i],
          siguiente = edificio.acc[i + 1];
        ocupado.push([
          Math.min(punto[0], siguiente[0]) - 0.1,
          Math.min(punto[1], siguiente[1]) - 0.1,
          Math.max(punto[0], siguiente[0]) + 0.1,
          Math.max(punto[1], siguiente[1]) + 0.1
        ]);
      }
    } // lo que ya ocupa lugar: cada edificio y el camino a su puerta
    const libres = (manzana, frente) => {
      const vertical = frente & 1,
        desde = (vertical ? manzana.N + 0.5 + HONDO : manzana.xw + 0.5) + trazado.margen,
        hasta = (vertical ? manzana.S - 0.5 - HONDO : manzana.xe - 0.5) - trazado.margen,
        franja =
          frente === 0
            ? [desde, manzana.S - 0.5 - HONDO, hasta, manzana.S - 0.5]
            : frente === 2
              ? [desde, manzana.N + 0.5, hasta, manzana.N + 0.5 + HONDO]
              : frente === 1
                ? [manzana.xw + 0.5, desde, manzana.xw + 0.5 + HONDO, hasta]
                : [manzana.xe - 0.5 - HONDO, desde, manzana.xe - 0.5, hasta];
      let tramos = [[desde, hasta]];
      for (const ocupada of ocupado) {
        if (
          ocupada[2] <= franja[0] + 0.01 ||
          ocupada[0] >= franja[2] - 0.01 ||
          ocupada[3] <= franja[1] + 0.01 ||
          ocupada[1] >= franja[3] - 0.01
        )
          continue;
        const tapaDesde = ocupada[vertical ? 1 : 0] - 0.2,
          tapaHasta = ocupada[vertical ? 3 : 2] + 0.2;
        tramos = tramos
          .flatMap(([desdeT, hastaT]) =>
            tapaHasta <= desdeT || tapaDesde >= hastaT
              ? [[desdeT, hastaT]]
              : [
                  [desdeT, tapaDesde],
                  [tapaHasta, hastaT]
                ]
          )
          .filter(([a, b]) => b - a > 1.6);
      }
      return tramos.filter(([a, b]) => b - a > 1.6).map(([s, e]) => ({ q: frente, s, e }));
    }; // los tramos de ese frente donde entra una casa
    // El terreno de cada casa (lg): la manzana entera se reparte entre sus casas, así el corazón son los fondos, cada uno con su medianera. Las del medio de las cuadras de arriba y de abajo llegan hasta la mitad de la manzana; las de los costados, hasta donde empiezan esas; las de las esquinas tienen el terreno corto
    const terrenos = manzana => {
      const desdeX = manzana.xw + 0.5,
        hastaX = manzana.xe - 0.5,
        desdeY = manzana.N + 0.5,
        hastaY = manzana.S - 0.5,
        ancho = hastaX - desdeX,
        angosta = ancho < 8,
        suyas = manzana.ids.map(id => PLACES[id]),
        borde = (frente, x) =>
          suyas
            .filter(b => b.q === frente)
            .flatMap(b => b.lu)
            .reduce((z, v) => (Math.abs(v - x) < Math.abs(z - x) ? v : z), x),
        bordeOeste = [borde(0, desdeX + ancho / 3), 0, borde(2, desdeX + ancho / 3)],
        bordeEste = [borde(0, hastaX - ancho / 3), 0, borde(2, hastaX - ancho / 3)],
        fondoOeste = angosta ? desdeX + ancho / 2 : Math.min(bordeOeste[0], bordeOeste[2]),
        fondoEste = angosta ? desdeX + ancho / 2 : Math.max(bordeEste[0], bordeEste[2]),
        mitadY = (desdeY + hastaY) / 2;
      for (const edificio of suyas) {
        const [desde, hasta] = edificio.lu,
          mira = edificio.q,
          hondo = !angosta && !(mira & 1) && desde >= bordeOeste[mira] - 0.01 && hasta <= bordeEste[mira] + 0.01,
          terreno =
            mira === 0
              ? [desde, hondo ? mitadY : hastaY - HONDO, hasta, hastaY]
              : mira === 2
                ? [desde, desdeY, hasta, hondo ? mitadY : desdeY + HONDO]
                : mira === 1
                  ? [desdeX, desde, fondoOeste, hasta]
                  : [fondoEste, desde, hastaX, hasta],
          huella = huellaDe(edificio),
          i = [1, 2, 3, 0][mira],
          sentido = mira === 0 || mira === 3 ? 1 : -1,
          tope = [huella[1] - 0.15, huella[2] + 0.15, huella[3] + 0.15, huella[0] - 0.15][mira],
          toca = () =>
            ocupado.some(
              ocupada =>
                ocupada[0] < terreno[2] - 0.05 &&
                ocupada[2] > terreno[0] + 0.05 &&
                ocupada[1] < terreno[3] - 0.05 &&
                ocupada[3] > terreno[1] + 0.05
            );
        if ((tope - terreno[i]) * sentido < 0) terreno[i] = tope;
        while (toca() && (tope - terreno[i]) * sentido > 0)
          terreno[i] = sentido > 0 ? Math.min(tope, terreno[i] + 0.2) : Math.max(tope, terreno[i] - 0.2);
        edificio.lg = terreno.map(redondea);
        delete edificio.lu;
      }
    }; // si atrás hay un edificio, el fondo llega hasta ahí
    const candidatas = [];
    for (let i = 0; i + 1 < POSIBLES_NS.length; i++)
      for (let j = 0; j + 1 < callesManzana.length; j++) {
        const oeste = POSIBLES_NS[i],
          este = POSIBLES_NS[i + 1],
          norte = callesManzana[j],
          sur = callesManzana[j + 1];
        if (oeste >= CENTRO_NS[CENTRO_NS.length - 2] && norte >= CENTRO_EO[1]) continue;
        let rio = 1e9;
        for (let x = oeste; x <= este; x++) rio = Math.min(rio, orilla(x));
        if (rio < sur + 1.4) continue; // la franja de las fábricas está puesta a mano; y no entra una manzana si su calle de abajo queda en el agua
        const alOeste = Math.max(0, Math.round((CENTRO_NS[0] - oeste) / trazado.ox)),
          alNorte = Math.max(0, Math.round((CENTRO_EO[0] - norte) / trazado.oy)),
          manzana = {
            k: oeste + '|' + norte,
            xw: oeste,
            xe: este,
            N: norte,
            S: sur,
            ids: [],
            lo: [],
            lc: [],
            D:
              Math.max(alOeste, alNorte) * 100 +
              Math.hypot((oeste + este) / 2 - trazado.centro[0], ((norte + sur) / 2 - trazado.centro[1]) * 1.2)
          };
        manzana.fr = [0, 2, 1, 3].flatMap(q => libres(manzana, q));
        if (manzana.fr.length) candidatas.push(manzana);
      }
    candidatas.sort((a, b) => a.D - b.D);
    const cuantosLotes = Motor.LOTES,
      cuantasFijas = FIJAS.length;
    let lotesPuestos = 0,
      localesPuestos = 0,
      fijasPuestas = 0,
      demas = 2; // dos manzanas de más, para que el loteo siempre tenga dónde abrirse
    for (const manzana of candidatas) {
      if (lotesPuestos >= cuantosLotes && fijasPuestas >= cuantasFijas && !demas--) break;
      MANZANAS[manzana.k] = manzana;
      ORDEN.push(manzana);
      for (const { q: frente, s: desde, e: hasta } of manzana.fr) {
        let inicio = desde;
        if (
          lotesPuestos < cuantosLotes &&
          localesPuestos < Motor.LOCS &&
          lotesPuestos + 2 >= localesPuestos * Motor.LOC_CADA + Motor.LOC_CADA / 2 &&
          hasta - inicio > trazado.local[0] + 2
        ) {
          const id = 'L' + localesPuestos++,
            [anchoLocal, fondoLocal, altoLocal] = trazado.local;
          PLACES[id] = creaPorFrente(
            frente,
            [manzana.S, manzana.xw, manzana.N, manzana.xe][frente],
            redondea(inicio + anchoLocal / 2),
            anchoLocal,
            fondoLocal,
            altoLocal,
            'local',
            { vx: 1, lc: 1, mz: manzana.k },
            trazado.frente + 0.05
          );
          manzana.lc.push(id);
          inicio += anchoLocal + 2 * trazado.luz;
        } /* en ese tramo, el comienzo queda para un local (uno cada tantas casas, motor/locales.js) */
        const largo = hasta - inicio,
          fila = [],
          siguienteCasa = puesto => {
            if (puesto < cuantasFijas - fijasPuestas) {
              const id = FIJAS[fijasPuestas + puesto],
                edificio = PLACES[id];
              return { id, w: edificio.w, d: edificio.d };
            }
            const j = lotesPuestos + puesto - (cuantasFijas - fijasPuestas);
            if (j >= cuantosLotes) return null;
            const tipo = Motor.LOTE(j);
            return { t: tipo, w: trazado.an[tipo], d: tipo === 'alto' ? 1.6 : 1.35 };
          };
        let usado = 0;
        for (;;) {
          const proxima = siguienteCasa(fila.length);
          if (!proxima || usado + (fila.length ? trazado.luz : 0) + proxima.w > largo) break;
          usado += (fila.length ? trazado.luz : 0) + proxima.w;
          fila.push(proxima);
        } // los que entran en ese tramo, uno al lado del otro
        const sobra = (largo - fila.reduce((z, c) => z + c.w, 0)) / (fila.length || 1);
        let cursor = inicio + sobra / 2;
        fila.forEach((casa, i) => {
          const lugar = lugarEn(manzana, frente, cursor + casa.w / 2, casa.w, casa.d);
          lugar.lu = [i ? cursor - sobra / 2 : inicio, i === fila.length - 1 ? hasta : cursor + casa.w + sobra / 2];
          cursor += casa.w + sobra;
          if (casa.id) {
            Object.assign(PLACES[casa.id], lugar);
            manzana.ids.push(casa.id);
            fijasPuestas++;
          } else {
            const id = 'h' + (primerNumero + lotesPuestos);
            PLACES[id] = { ...creaCasa(0, 0, lugar.road, casa.t, casa.w), ...lugar };
            manzana.ids.push(id);
            lotesPuestos++;
          }
        });
      }
      terrenos(manzana);
    }
    if (lotesPuestos < cuantosLotes || fijasPuestas < cuantasFijas)
      console.warn('trazado: entran ' + lotesPuestos + ' lotes y el motor espera ' + cuantosLotes);
  }
  // El loteo (los doce terrenos que alguien abre cuando faltan casas, motor/barrio.js) no tiene un lugar fijo: va en las dos primeras manzanas que todavía son campo, o sea en el borde del pueblo, sea del tamaño que sea
  let claveLoteo = '';
  function loteoEn(manzanas) {
    const ancho = TRAZADO.an.medio,
      terrenos = [];
    for (const manzana of ORDEN) manzana.lo = [];
    claveLoteo = manzanas.map(m => m.k).join(';');
    for (const manzana of manzanas) {
      let puestos = 0;
      for (const { q: frente, s: desde, e: hasta } of manzana.fr) {
        const caben = Math.min(3, 6 - puestos, Math.floor((hasta - desde) / (ancho + 0.3)));
        for (let i = 0; i < caben; i++) terrenos.push([manzana, frente, desde + ((hasta - desde) / caben) * (i + 0.5)]);
        puestos += caben;
        if (puestos >= 6) break;
      }
    }
    Motor.BARRIO.forEach((id, i) => {
      const z = terrenos[Math.min(i, terrenos.length - 1)];
      if (!z) return;
      const [manzana, frente, centro] = z,
        edificio = PLACES[id] || (PLACES[id] = { ...creaCasa(0, 0, 0, 'medio', ancho), vx: 1 });
      Object.assign(edificio, lugarEn(manzana, frente, centro, edificio.w, edificio.d));
      manzana.lo.push(id);
    });
  }
  loteoEn(ORDEN.filter(m => !m.ids.some(id => FIJAS.includes(id))).slice(0, 2));
  Motor.donde(
    Object.fromEntries(
      Object.entries(PLACES)
        .filter(([id, b]) => b.w && !Motor.BARRIO.includes(id))
        .map(([id, b]) => [id, [redondea(b.x + b.w / 2), redondea(b.y + b.d / 2)]])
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
  const CURVA_X = 0.1,
    CURVA_Y = 0.12; // terreno llano: las calles apenas dejan de ser una regla
  const desvioX = y => CURVA_X * Math.sin(y * 0.15 + 0.4),
    desvioY = x => CURVA_Y * Math.sin(x * 0.115 - 0.25),
    ensanchaEste = x => (x > 23.9 ? Math.min(x - 23.9, 12.6) * 0.3 : 0);
  const CORRE_X = ensancheHasta(8, POSIBLES_NS) + 2 * ANCHO(CENTRO_NS[1]),
    CORRE_Y = ensancheHasta(6.5, POSIBLES_EO) - ensancheHasta(6.5, [CENTRO_EO[1], CALLE_RURAL]); // para que abrir calles hacia afuera no corra de lugar el centro
  const doblar = (x, y) => {
    const corridoX = x + ensancheHasta(x, POSIBLES_NS) - CORRE_X + ensanchaEste(x),
      corridoY = y + ensancheHasta(y, POSIBLES_EO) - CORRE_Y;
    return [corridoX + desvioX(corridoY), corridoY + desvioY(corridoX)];
  };
  function deshace(valor, calles) {
    let corrido = 0;
    for (const calle of calles) corrido -= ANCHO(calle);
    for (const calle of calles) {
      const A = ANCHO(calle),
        eje = calle + corrido + A;
      if (valor < eje - 0.5 - A) return valor - corrido;
      if (valor <= eje + 0.5 + A) return calle + (valor - eje) / (1 + 2 * A);
      corrido += 2 * A;
    }
    return valor - corrido;
  }
  function plano(terrenoX, terrenoY) {
    let quietoX = terrenoX,
      quietoY = terrenoY;
    for (let i = 0; i < 12; i++) {
      const probado = terrenoX - desvioX(quietoY);
      quietoY = terrenoY - desvioY(quietoX);
      quietoX = probado;
    }
    let x = deshace(quietoX + CORRE_X, POSIBLES_NS);
    if (x > 23.9) x = x > 40.28 ? x - 3.78 : (x + 0.3 * 23.9) / 1.3;
    return [x, deshace(quietoY + CORRE_Y, POSIBLES_EO)];
  } // del terreno a la cuadrícula
  function marco(x, y, eje, j = 0) {
    const [mundoX, mundoY] = doblar(x, y),
      paso = 0.02,
      giroNS =
        eje !== 1 &&
        (() => {
          const derecho = mundoX - desvioX(mundoY - desvioY(mundoX)),
            pendiente = CURVA_Y * 0.115 * Math.cos(derecho * 0.115 - 0.25);
          return Math.atan(pendiente);
        })(),
      giroEO = eje !== 0 && -Math.atan(CURVA_X * 0.15 * Math.cos((mundoY - desvioY(mundoX)) * 0.15 + 0.4)),
      giro = (eje === 0 ? giroNS : eje === 1 ? giroEO : (giroNS + giroEO) / 2) + j;
    return { x, y, X: mundoX, Y: mundoY, c: Math.cos(giro), s: Math.sin(giro) };
  } // eje 0: acompaña las calles a lo largo de x; 1: a lo largo de y; sin eje: promedio
  for (const casa of ['h23', 'h34']) PLACES[casa].pil = 1;
  for (const id in PLACES) {
    const edificio = PLACES[id];
    if (!edificio.lg) continue;
    const centroX = edificio.x + edificio.w / 2,
      centroY = edificio.y + edificio.d / 2,
      centro = doblar(centroX, centroY),
      hastaBorde = [
        (doblar(centroX, edificio.lg[3])[1] - centro[1]) * POR_CASILLA,
        (centro[0] - doblar(edificio.lg[0], centroY)[0]) * POR_CASILLA,
        (centro[1] - doblar(centroX, edificio.lg[1])[1]) * POR_CASILLA,
        (doblar(edificio.lg[2], centroY)[0] - centro[0]) * POR_CASILLA
      ],
      giroCasa = edificio.q;
    edificio.lt = [hastaBorde[(giroCasa + 1) % 4], hastaBorde[(giroCasa + 3) % 4], hastaBorde[(giroCasa + 2) % 4]].map(redondea);
  } // lt: el terreno en metros, visto desde la casa: cuánto hay hasta el borde a su izquierda, a su derecha y al fondo
  // A qué distancia del medio del frente está dibujada la puerta de cada lugar de trabajo, en partes del ancho y a la derecha de quien sale.
  // Tiene que coincidir con la puerta de tres/edificios.js: lo compara pruebas/edificios.js
  const PUERTA_DE_LOCAL = 0.31,
    PUERTA_CORRIDA = {
      bolsa: 0.438,
      inst: -0.073,
      bn: 0.27,
      bs: 0.27,
      super: 0.22,
      dist: 0.431,
      farm: PUERTA_DE_LOCAL,
      esc: 0,
      hosp: 0,
      inmo: PUERTA_DE_LOCAL,
      tele: PUERTA_DE_LOCAL,
      clin: 0,
      tecno: 0.3,
      bar: 0,
      trans: 0,
      censo: 0,
      fab: 0.375,
      obra: -0.036,
      tall: 0.38,
      obr2: -0.406,
      acei: -0.184,
      hidro: 0.333,
      cant: 0.341,
      corr: -0.192,
      coop: -0.217,
      estan: -0.246,
      luz: 0.413,
      agua: -0.38,
      gas: 0.377
    },
    ANTE_LA_PUERTA = 0.1; // hasta dónde llega quien entra, en casillas desde el frente
  // Quien tiene la calle al frente sale derecho; si la calle está a la espalda, rodea por el costado que ya usaba
  const aCuadricula = (id, x, y) => plano(...enMarco(id, x, y));
  function accesoAlTrabajo(id) {
    const lugar = PLACES[id],
      corrida = PUERTA_CORRIDA[id] ?? (lugar.t === 'local' ? PUERTA_DE_LOCAL : undefined);
    if (corrida === undefined) return lugar.acc;
    const puerta = aCuadricula(id, lugar.x + lugar.w * (0.5 + corrida), lugar.y + lugar.d + ANTE_LA_PUERTA),
      [primero] = lugar.acc,
      ultimo = lugar.acc.at(-1),
      alFrente = lugar.q === undefined ? ultimo[1] > lugar.y + lugar.d : 1;
    if (lugar.q & 1) return [puerta, [ultimo[0], puerta[1]]];
    if (alFrente) return [puerta, [puerta[0], ultimo[1]]];
    if (primero[1] === ultimo[1]) return [puerta, [ultimo[0], puerta[1]]];
    return [puerta, [ultimo[0], puerta[1]], ultimo];
  }
  // por dónde se entra a cada casa: la gente por la puerta, el auto por la cochera. Si la casa tiene la calle al frente, cada uno sale derecho; si no, pasan por el costado
  function accesos(ids) {
    for (const id of ids || Object.keys(PLACES)) {
      const casa = PLACES[id];
      if (casa.t !== 'casa') {
        casa.acc = accesoAlTrabajo(id);
        continue;
      }
      const frenteY = casa.y + casa.d,
        calle = casa.road;
      if (casa.k === 'villa') {
        const alSur = casa.y < TIE,
          puerta = alSur
            ? aCuadricula(id, casa.x + casa.w * 0.45, frenteY + 0.06)
            : aCuadricula(id, casa.x + casa.w + 0.07, casa.y + casa.d * 0.5);
        casa.acc = alSur
          ? [puerta, [puerta[0], TIE], ...SENDA]
          : [puerta, [puerta[0] + 0.12, puerta[1]], [puerta[0] + 0.12, TIE], ...SENDA];
        continue;
      }
      const cocheraX = casa.x + casa.w - 0.33,
        puerta = aCuadricula(id, casa.x + casa.w * 0.42 + 0.15, frenteY + 0.06),
        porton = aCuadricula(id, cocheraX, frenteY - 0.42),
        z = aCuadricula(id, cocheraX, frenteY + 0.1),
        libre =
          calle > frenteY &&
          !Object.values(PLACES).some(
            otra => otra !== casa && otra.y > frenteY - 0.1 && otra.y < calle && otra.x < casa.x + casa.w && otra.x + otra.w > casa.x
          ),
        fin = calle === CAL ? [[CENTRO_NS[CENTRO_NS.length - 1], CAL]] : [];
      casa.gx = z[0];
      if (casa.q & 1) {
        casa.acc = [puerta, [calle, puerta[1]]];
        casa.coch = [
          [porton[0], z[1]],
          [calle, z[1]]
        ];
        continue;
      }
      if (libre || casa.q !== undefined) {
        casa.acc = [puerta, [puerta[0], calle], ...fin];
        casa.coch = [[z[0], porton[1]], [z[0], calle], ...fin];
        continue;
      }
      const pasilloY = frenteY + 0.23,
        costadoX = casa.x + casa.w + 0.3,
        angosto = Object.values(PLACES).some(
          otra => otra !== casa && otra.y > frenteY - 0.1 && otra.y < calle && otra.x < costadoX + 0.15 && otra.x + otra.w > costadoX - 0.15
        ),
        cruza = CENTRO_NS.find(k => Math.abs(k - costadoX) < 0.62) || (angosto && CENTRO_NS.find(k => Math.abs(k - casa.x + 0.3) < 0.62)),
        sale = cruza ? [[cruza, pasilloY]] : [[costadoX, pasilloY], [costadoX, calle], ...fin];
      casa.acc = [puerta, [puerta[0], pasilloY], ...sale];
      casa.coch = [[z[0], porton[1]], [z[0], pasilloY], ...sale];
    }
  }
  const MARCOS = {},
    enmarca = id => {
      const lugar = PLACES[id];
      MARCOS[id] = marco(
        lugar.x + lugar.w / 2,
        lugar.y + lugar.d / 2,
        undefined,
        (lugar.t === 'casa' ? (((lugar.i * 37) % 11) - 5) * (lugar.k === 'villa' ? 0.025 : lugar.vx ? 0.004 : 0.011) : 0) +
          ((lugar.q || 0) * Math.PI) / 2
      );
    };
  for (const id in PLACES) enmarca(id);
  const enMarco = (id, x, y) => {
    const marcoLugar = MARCOS[id],
      difX = x - marcoLugar.x,
      difY = y - marcoLugar.y;
    return [marcoLugar.X + difX * marcoLugar.c - difY * marcoLugar.s, marcoLugar.Y + difX * marcoLugar.s + difY * marcoLugar.c];
  }; // un punto del lugar, ya girado con él
  accesos();

  // Recorrido del barco: entra por el lado opuesto a la represa, se arrima de costado al muelle, y recién al irse se separa, gira en el lugar y vuelve por donde vino
  const rutaBarco = (() => {
    const lee = nudos => {
      const puntos = [];
      for (let i = 0; i < nudos.length - 1; i++) {
        const anterior = nudos[Math.max(0, i - 1)],
          desde = nudos[i],
          hasta = nudos[i + 1],
          despues = nudos[Math.min(nudos.length - 1, i + 2)];
        for (let j = 0; j < 40; j++) {
          const parte = j / 40,
            curva = eje =>
              0.5 *
              (2 * desde[eje] +
                (hasta[eje] - anterior[eje]) * parte +
                (2 * anterior[eje] - 5 * desde[eje] + 4 * hasta[eje] - despues[eje]) * parte * parte +
                (3 * desde[eje] - anterior[eje] - 3 * hasta[eje] + despues[eje]) * parte * parte * parte);
          puntos.push([curva(0), curva(1)]);
        }
      }
      puntos.push(nudos[nudos.length - 1]);
      const distancias = [0];
      for (let i = 1; i < puntos.length; i++)
        distancias.push(distancias[i - 1] + Math.hypot(puntos[i][0] - puntos[i - 1][0], puntos[i][1] - puntos[i - 1][1]));
      const largo = distancias[distancias.length - 1],
        puntoA = x => {
          x = Math.max(0, Math.min(largo, x));
          let i = 1;
          while (i < distancias.length - 1 && distancias[i] < x) i++;
          const parte = (x - distancias[i - 1]) / Math.max(1e-6, distancias[i] - distancias[i - 1]),
            desde = puntos[i - 1],
            hasta = puntos[i];
          return [desde[0] + (hasta[0] - desde[0]) * parte, desde[1] + (hasta[1] - desde[1]) * parte];
        };
      return parte => {
        const punto = puntoA(parte * largo),
          antes = puntoA(parte * largo - 1.1),
          despues = puntoA(parte * largo + 1.1);
        return [...punto, Math.atan2(despues[1] - antes[1], despues[0] - antes[0])];
      };
    };
    const ATRAQUE = [19.9, 23.62],
      A = 26.1,
      ida = lee([
        [70, 28.2],
        [54, 28.2],
        [40, 28],
        [30, 26.6],
        [24, A],
        [19.9, A]
      ]),
      CARRIL_VUELTA = 26.85,
      vuelta = lee([
        [19.9, CARRIL_VUELTA],
        [25, 27.1],
        [32, 27.9],
        [40, 28.2],
        [54, 28.2],
        [70, 28.2]
      ]),
      rumbo = vuelta(0)[2],
      suave = parte => parte * parte * (3 - 2 * parte);
    return parte => {
      if (parte < 0.32) {
        const avance = parte / 0.32,
          [x, y, angulo] = ida(1 - Math.pow(1 - avance, 1.8));
        return [x, y, angulo, 1 - avance];
      }
      if (parte < 0.39) return [ATRAQUE[0], A + (ATRAQUE[1] - A) * suave((parte - 0.32) / 0.07), Math.PI, 0];
      if (parte < 0.52) return [...ATRAQUE, Math.PI, 0];
      if (parte < 0.6) return [ATRAQUE[0], ATRAQUE[1] + (CARRIL_VUELTA - ATRAQUE[1]) * suave((parte - 0.52) / 0.08), Math.PI, 0];
      if (parte < 0.75) return [ATRAQUE[0], CARRIL_VUELTA, Math.PI + (rumbo - Math.PI) * suave((parte - 0.6) / 0.15), 0];
      const avance = (parte - 0.75) / 0.25,
        [x, y, angulo] = vuelta(0.12 * avance + 0.88 * Math.pow(avance, 2.2));
      return [x, y, angulo, Math.min(1, avance * 1.5)];
    };
  })();

  // ───── árboles: cada especie tiene su forma y cambia con la estación ─────
  const SPECIES = ['fresno', 'fresno', 'jacaranda', 'tipa', 'lapacho', 'pino', 'sauce', 'palmera'];
  function leafCol(especie, numeroMes) {
    return especie === 'jacaranda'
      ? numeroMes === 10 || numeroMes === 11
        ? '#8a6fc4'
        : '#4f8f48'
      : especie === 'lapacho'
        ? numeroMes === 7 || numeroMes === 8
          ? '#e07aa6'
          : '#5b9a45'
        : especie === 'fresno'
          ? numeroMes >= 4 && numeroMes <= 6
            ? '#d9a02e'
            : '#4b9445'
          : especie === 'tipa'
            ? numeroMes === 10 || numeroMes === 11
              ? '#a9ad3a'
              : '#3f8343'
            : especie === 'sauce'
              ? '#7fae4c'
              : especie === 'pino'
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
  const enIsla = (x, y, margen = 0) =>
    ISLAS.some(([islaX, islaY, radioX, radioY]) => ((x - islaX) / (radioX + margen)) ** 2 + ((y - islaY) / (radioY + margen)) ** 2 < 1);
  const BORDE_OESTE = -7.6,
    largoCalle = y => (y === 9 ? 73 : y === 14 ? 37.2 : 23.2) - BORDE_OESTE,
    BORDE_SUR = 23.4;
  const lotUse = lote => {
    if (!W) return 'granos';
    const conVacas = Math.round((8 * W.r.cam) / 100);
    return lote < 8 ? (lote < conVacas ? 'vacas' : 'granos') : lote < 10 ? 'vacas' : 'huerta';
  };
  const PREDIO = [4.3 + COUNTRY_X, -9 + COUNTRY_Y, 17.2, 7.1]; // el predio del country: x, y, ancho, fondo
  const POSTES = [
    [24.8, 20.75],
    [28.66, 20.8],
    [28.7, 22.6],
    [31.75, 22.62],
    [35, 22.66]
  ];
  const FAROLES_DE_CUADRA = [8, 11, 14, 20, 2, -1, -4]; // en qué x hay un farol a mitad de cuadra, en las calles de oeste a este
  TREES.forEach((arbol, i) => {
    if (!arbol[2]) arbol[2] = SPECIES[(i * 5 + 2) % 8] === 'sauce' ? 'fresno' : SPECIES[(i * 5 + 2) % 8];
  });
  {
    // sauces en la ribera, arbolado de las veredas, jacarandás en el cantero de la avenida y montes en las afueras
    let semilla = 29;
    const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647,
      TAMAÑOS = [0.7, 0.85, 1, 1.15],
      estaLibre = (x, y, margen = 0.5) =>
        !Object.values(PLACES).some(edificio => {
          const huella = huellaDe(edificio);
          return x > huella[0] - margen && x < huella[2] + margen + 0.3 && y > huella[1] - margen && y < huella[3] + margen;
        }) && !LOTS.some(lote => x > lote.x - 0.3 && x < lote.x + lote.w + 0.3 && y > lote.y - 0.3 && y < lote.y + lote.d + 0.3);
    for (let x = -30; x < 70; x += 1.3 + azar() * 2.6)
      if ((x < 11 && (x < -12.6 || x > -7)) || x > 27.6) {
        const y = orilla(x) - 0.45 - azar() * 0.35;
        if (estaLibre(x, y, 0.25)) TREES.push([x, y, azar() < 0.72 ? 'sauce' : 'fresno', TAMAÑOS[(1 + azar() * 3) | 0]]);
      }
    for (const [x, largo] of [
      [-6.2, 9.6],
      [6.2, 9.6],
      [18.2, 3.6],
      [24.4, 9.6]
    ])
      for (let i = 0; i <= largo; i += 1.8) TREES.push([x + i, 9, (i / 1.8) % 3 === 2 ? 'palmera' : 'jacaranda', 0.95]);
    {
      const [desdeX, desdeY, hastaX, hastaY] = PZR,
        centroX = (desdeX + hastaX) / 2,
        centroY = (desdeY + hastaY) / 2,
        ancho = hastaX - desdeX,
        fondo = hastaY - desdeY,
        diagonal = Math.hypot(ancho, fondo),
        ESPECIES_PLAZA = ['jacaranda', 'tipa', 'lapacho', 'palmera'],
        esSendero = (x, y) =>
          Math.abs((x - desdeX) * fondo - (y - desdeY) * ancho) / diagonal < 0.55 ||
          Math.abs((x - desdeX) * fondo - (hastaY - y) * ancho) / diagonal < 0.55 ||
          Math.abs(x - centroX) < 0.5 ||
          Math.abs(y - centroY) < 0.5 ||
          Math.hypot(x - centroX, y - centroY) < 1.6;
      let plantados = 0; // la plaza: una hilera de árboles en el borde y otros sueltos en los canteros, sin pisar los senderos ni la fuente
      for (let x = desdeX + 0.55; x < hastaX - 0.5; x += 1.37)
        for (const y of [desdeY + 0.55, hastaY - 0.55]) if (!esSendero(x, y)) TREES.push([x, y, ESPECIES_PLAZA[plantados++ % 4], 1]);
      for (let y = desdeY + 1.9; y < hastaY - 1.8; y += 1.37)
        for (const x of [desdeX + 0.55, hastaX - 0.55]) if (!esSendero(x, y)) TREES.push([x, y, ESPECIES_PLAZA[plantados++ % 4], 1]);
      for (let i = 0; i < 30; i++) {
        const x = desdeX + 1.5 + azar() * (ancho - 3),
          y = desdeY + 1.5 + azar() * (fondo - 3);
        if (!esSendero(x, y) && !TREES.some(t => Math.hypot(t[0] - x, t[1] - y) < 1.1))
          TREES.push([x, y, ESPECIES_PLAZA[plantados++ % 4], TAMAÑOS[(1 + azar() * 3) | 0]]);
      }
    }
    for (const manzana of ORDEN)
      for (let i = 0; i < 7; i++) {
        const margen = TRAZADO.fondo + 1,
          x = manzana.xw + margen + azar() * (manzana.xe - manzana.xw - 2 * margen),
          y = manzana.N + margen + azar() * (manzana.S - manzana.N - 2 * margen);
        if (manzana.xe - manzana.xw > 2 * margen + 1 && estaLibre(x, y, 0.6) && !TREES.some(t => Math.hypot(t[0] - x, t[1] - y) < 0.9))
          TREES.push([x, y, ['fresno', 'tipa', 'lapacho', 'fresno', 'jacaranda'][i % 5], TAMAÑOS[(azar() * 4) | 0]]);
      } // y en el corazón de cada manzana, los árboles de los fondos
    const EN_LA_VEREDA = 1; // el quinto dato de un árbol: lleva su cazuela de tierra
    const esPaso = (x, y) => Object.values(PLACES).some(b => b.acc.some(([p, q]) => Math.abs(p - x) < 0.4 && Math.abs(q - y) < 0.8));
    for (const y of CENTRO_EO)
      if (y !== 9)
        for (let x = -6.8; x < 22.4; x += 1.45)
          for (const corrido of [-1, 1].map(s => s * desde(y, corte(y).as + 0.55)))
            if (azar() < 0.38 && !CENTRO_NS.some(q => Math.abs(q - x) < 0.9) && !esPaso(x, y + corrido))
              TREES.push([x, y + corrido, ['fresno', 'tipa', 'lapacho'][(azar() * 3) | 0], TAMAÑOS[(azar() * 2) | 0], EN_LA_VEREDA]);
    // la avenida va arbolada pareja de los dos lados, sin tapar puertas, esquinas ni faroles
    const hastaElArbol = desde(9, corte(9).as + 0.55),
      hayOtroCerca = (x, y) => TREES.some(arbol => arbol[4] && Math.hypot(arbol[0] - x, arbol[1] - y) < 0.8), // en casillas: casi cinco metros
      hayFarol = x => FAROLES_DE_CUADRA.some(farol => Math.abs(farol + 0.3 - x) < 0.45);
    const CORRIDOS = [0, 0.4, -0.4], // si justo ahí hay una puerta o un farol, el árbol va un poco al costado
      sePuedePlantar = (x, y) =>
        !CENTRO_NS.some(q => Math.abs(q - x) < 1) && !esPaso(x, y) && !(y < 9 && hayFarol(x)) && !hayOtroCerca(x, y);
    let deLaAvenida = 0;
    for (let casilla = -6.8; casilla < 22.4; casilla += 1.3)
      for (const y of [9 - hastaElArbol, 9 + hastaElArbol]) {
        const corrido = CORRIDOS.find(alCostado => sePuedePlantar(casilla + alCostado, y));
        if (corrido === undefined) continue;
        TREES.push([casilla + corrido, y, deLaAvenida % 5 === 3 ? 'fresno' : 'jacaranda', TAMAÑOS[1 + (deLaAvenida % 3)], EN_LA_VEREDA]);
        deLaAvenida++;
      }
    for (const calle of CENTRO_NS)
      for (let y = -0.4; y < 21.5; y += 1.45)
        for (const corrido of [-1, 1].map(s => s * desde(calle, 5.95)))
          if (
            azar() < 0.3 &&
            !CENTRO_EO.some(k => Math.abs(k - y) < 0.9) &&
            !(calle >= CENTRO_NS[CENTRO_NS.length - 2] && Math.abs(y - CALLE_RURAL) < 0.9) &&
            !(calle === 5 && y > 4.5 && y < 7.5) &&
            !esPaso(calle + corrido, y)
          )
            TREES.push([calle + corrido, y, ['fresno', 'jacaranda', 'lapacho'][(azar() * 3) | 0], TAMAÑOS[(azar() * 2) | 0], EN_LA_VEREDA]);
    for (let i = 0; i < 70; i++) {
      const x = -32 + azar() * 100,
        y = -22 + azar() * 44,
        cuantos = (2 + azar() * 6) | 0;
      if ((x > -9.5 && x < 38 && y > -1.6) || (x > POSIBLES_NS[0] - 3 && x < 24 && y > POSIBLES_EO[0] - 3)) continue;
      for (let j = 0; j < cuantos; j++) {
        const arbolX = x + (azar() - 0.5) * 2.4,
          arbolY = y + (azar() - 0.5) * 1.8;
        if (
          Math.abs(arbolY - 9) < 1 ||
          arbolY > orilla(arbolX) - 0.7 ||
          (x > 23 && x < 40 && arbolY > -0.6 && arbolX < 40) ||
          (arbolX > 3.6 + COUNTRY_X && arbolX < 22.2 + COUNTRY_X && arbolY > -10.6 && arbolY < -1.4) ||
          (arbolX > POSIBLES_NS[0] - 1 && arbolX < 24 && arbolY > POSIBLES_EO[0] - 1) ||
          !estaLibre(arbolX, arbolY)
        )
          continue;
        TREES.push([arbolX, arbolY, ['fresno', 'tipa', 'pino', 'fresno'][(i + (j > 3)) % 4], TAMAÑOS[(azar() * 4) | 0]]);
      }
    }
    for (const [islaX, islaY, radioX, radioY] of ISLAS)
      for (let i = 0; i < radioX * 1.7; i++) {
        const angulo = azar() * 6.28,
          alejado = 0.5 + azar() * 0.35;
        TREES.push([
          islaX + Math.cos(angulo) * radioX * alejado,
          islaY + Math.sin(angulo) * radioY * alejado,
          azar() < 0.7 ? 'sauce' : 'tipa',
          TAMAÑOS[(azar() * 3) | 0]
        ]);
      }
    for (let i = 0; i < 40; i++) {
      const x = -36 + azar() * 100;
      TREES.push([x, lejos(x) + 0.5 + azar() * 3, 'sauce', TAMAÑOS[(azar() * 4) | 0]]);
    }
  }
  {
    // nada plantado donde se pasa, y el arbolado del country
    for (const [x, y, especie] of [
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
      TREES.push(
        y < 0 ? [x + COUNTRY_X, y + COUNTRY_Y, especie || 'pino', especie ? 0.85 : 0.7] : [x, y, especie || 'pino', especie ? 0.85 : 0.7]
      );
    const cerca = (x, y, camino, margen) =>
        camino.some(([desdeX, desdeY], i) => {
          const z = camino[i + 1];
          if (!z) return false;
          const tramoX = z[0] - desdeX,
            tramoY = z[1] - desdeY,
            parte = Math.max(0, Math.min(1, ((x - desdeX) * tramoX + (y - desdeY) * tramoY) / (tramoX * tramoX + tramoY * tramoY || 1)));
          return Math.hypot(desdeX + tramoX * parte - x, desdeY + tramoY * parte - y) < margen;
        }),
      estorba = (x, y) =>
        Object.values(PLACES).some(edificio => {
          const huella = huellaDe(edificio);
          return edificio.t !== 'casa'
            ? edificio.t !== 'plaza' && x > huella[0] - 0.2 && x < huella[2] + 0.2 && y > huella[1] - 0.2 && y < huella[3] + 0.2
            : (x > huella[0] - 0.15 && x < huella[2] + 0.15 && y > huella[1] - 0.1 && y < huella[3] + 0.1) ||
                [edificio.acc, edificio.coch].some(
                  camino =>
                    camino &&
                    cerca(
                      x,
                      y,
                      camino.length > 4
                        ? camino.slice(0, 3)
                        : camino.map((z, i) =>
                            i === camino.length - 1 && edificio.road !== CAL
                              ? [z[0], z[1] + (z[1] > camino[i - 1][1] ? -0.3 : z[1] < camino[i - 1][1] ? 0.3 : 0)]
                              : z
                          ),
                      0.27
                    )
                );
        }) ||
        cerca(x, y, [[36.2, TIE], ...SENDA], 0.42) ||
        (y > CAL - 0.5 && y < CAL + 0.5 && x > 23 && x < 20.8 + COUNTRY_X);
    const libreA = (x, y) => {
      const rincones = [
        [34.6, 14.9],
        [112, 14.9],
        [112, 21.9],
        [34.6, 21.9]
      ].map(z => plano(...enMarco('aero', ...z)));
      return (
        x < rincones[0][0] ||
        x > rincones[1][0] ||
        y < Math.min(rincones[0][1], rincones[1][1]) ||
        y > Math.max(rincones[2][1], rincones[3][1])
      );
    };
    for (let i = TREES.length; i--;) if (estorba(TREES[i][0], TREES[i][1]) || !libreA(TREES[i][0], TREES[i][1])) TREES.splice(i, 1);
  }
  const LAMPS = [];
  for (const x of [6.6, 9.6, 12.4, 15.6, 18.8]) LAMPS.push([x + COUNTRY_X, CAL - desde(CAL, 5.3)]);
  for (let x = -6.8; x < 10; x += 3.1) LAMPS.push([x, orilla(x) - 1.3]);
  for (const x of CENTRO_NS) for (const y of CENTRO_EO) LAMPS.push([x + desde(x, 7.15), y + desde(y, corte(y).ac - 0.25)]);
  for (const y of CENTRO_EO) for (const x of FAROLES_DE_CUADRA) LAMPS.push([x + 0.3, y - desde(y, corte(y).as + 0.5)]);
  for (const x of CENTRO_NS) for (const y of [1.5, 4, 6.5, 11.5, 16.5]) LAMPS.push([x + desde(x, corte(x).as + 0.5), y + 0.3]);
  for (const x of POSIBLES_NS)
    for (const y of POSIBLES_EO)
      if (!(CENTRO_NS.includes(x) && CENTRO_EO.includes(y))) LAMPS.push([x + desde(x, 7.15), y + desde(y, corte(y).ac - 0.25), x, y]); // uno por esquina; los de las calles que todavía no existen quedan guardados (el tercero y el cuarto dicen de qué esquina son)

  function asienta() {
    const libres = ORDEN.filter(manzana => !manzana.ids.some(id => W && W.a[id]) && !manzana.lc.some(id => W && W.sed && W.sed[id])).slice(
        0,
        2
      ),
      clave = libres.map(m => m.k).join(';');
    if (libres.length < 2 || clave === claveLoteo) return;
    loteoEn(libres);
    for (const id of Motor.BARRIO) enmarca(id);
    accesos(Motor.BARRIO);
    redGuardada = null;
  } // se fija dónde queda el borde en este pueblo y pone ahí el loteo
  // ───── la red de calles: las del centro están siempre; las demás se abren donde ya vive alguien en la manzana. De cada calle se sabe de dónde a dónde llega (rx: las que van de norte a sur; ry: las que cruzan) ─────
  let redGuardada = null;
  const FIN_SUR = 22.4,
    ESTE0 = CENTRO_NS[CENTRO_NS.length - 1],
    finEste = y =>
      y === CAL ? ESTE0 + 1.2 : CENTRO_EO.includes(y) || y === CALLE_RURAL ? BORDE_OESTE + Math.min(largoCalle(y), 52) : ESTE0 + 0.2;
  function red(forzar) {
    const dia = W ? W.day : -1;
    if (redGuardada && !forzar && redGuardada.W === W && redGuardada.d === dia && redGuardada.solo === solo) return redGuardada;
    const tramosNS = {},
      tramosEO = {},
      abiertas = [],
      uneTramo = (tramos, calle, desde, hasta) => {
        const z = tramos[calle];
        if (!z) tramos[calle] = [desde, hasta];
        else {
          z[0] = Math.min(z[0], desde);
          z[1] = Math.max(z[1], hasta);
        }
      };
    for (const x of CENTRO_NS) uneTramo(tramosNS, x, CENTRO_EO[0], FIN_SUR);
    for (const y of CENTRO_EO) uneTramo(tramosEO, y, CENTRO_NS[0], finEste(y));
    uneTramo(tramosEO, CALLE_RURAL, CENTRO_NS[CENTRO_NS.length - 2], finEste(CALLE_RURAL));
    uneTramo(tramosNS, ESTE0, CAL, FIN_SUR);
    uneTramo(tramosEO, CAL, ESTE0, finEste(CAL)); // la última calle sube hasta la entrada del country
    if (W && !solo)
      for (const clave in MANZANAS) {
        const manzana = MANZANAS[clave];
        if (manzana.ids.every(campo) && manzana.lo.every(campo) && manzana.lc.every(campo)) continue;
        abiertas.push(clave);
        uneTramo(tramosNS, manzana.xw, manzana.N, manzana.S);
        uneTramo(tramosNS, manzana.xe, manzana.N, manzana.S);
        for (const y of [manzana.N, manzana.S]) uneTramo(tramosEO, y, manzana.xw, manzana.xe > ESTE0 - 0.01 ? finEste(y) : manzana.xe);
      }
    return (redGuardada = {
      W,
      d: dia,
      solo,
      rx: tramosNS,
      ry: tramosEO,
      ab: abiertas,
      k: abiertas.join(),
      XL: POSIBLES_NS.filter(x => tramosNS[x]),
      YL: POSIBLES_EO.filter(y => tramosEO[y])
    });
  }
  const hayCalleNS = (calles, x, y) => {
      const z = calles.rx[x];
      return !!z && y > z[0] - 0.01 && y < z[1] + 0.01;
    },
    hayCalleEO = (calles, y, x) => {
      const z = calles.ry[y];
      return !!z && x > z[0] - (y === 9 ? 3 : 0.01) && x < z[1] + 0.01;
    },
    cruce = (calles, x, y) => hayCalleNS(calles, x, y) && hayCalleEO(calles, y, x);
  const enRed = (calles, desde, hasta) =>
    (Math.abs(desde[0] - hasta[0]) < 0.01 && hayCalleNS(calles, desde[0], desde[1]) && hayCalleNS(calles, desde[0], hasta[1])) ||
    (Math.abs(desde[1] - hasta[1]) < 0.01 && hayCalleEO(calles, desde[1], desde[0]) && hayCalleEO(calles, desde[1], hasta[0])); // ¿hay calle derecho de un punto al otro?
  const esquinas = (calles, salida, llegada, margen) => {
    const lista = [],
      desdeX = Math.min(salida[0], llegada[0]) - margen,
      hastaX = Math.max(salida[0], llegada[0]) + margen,
      desdeY = Math.min(salida[1], llegada[1]) - margen,
      hastaY = Math.max(salida[1], llegada[1]) + margen;
    for (const x of calles.XL)
      if (x > desdeX && x < hastaX) for (const y of calles.YL) if (y > desdeY && y < hastaY && cruce(calles, x, y)) lista.push([x, y]);
    return lista;
  }; // las esquinas entre dos puntos, con margen casillas de más
  // ───── caminatas por la grilla de calles ─────
  function route(origen, destino) {
    const A = PLACES[origen].acc,
      B = PLACES[destino].acc,
      salida = A[A.length - 1],
      llegada = B[B.length - 1],
      mismoPunto = (uno, otro) => Math.hypot(uno[0] - otro[0], uno[1] - otro[1]) < 0.01,
      mapaCalles = red();
    if (origen !== destino && mismoPunto(salida, llegada) && A.length > 2 && B.length > 2) {
      let i = A.length - 1,
        j = B.length - 1;
      while (i > 2 && j > 2 && mismoPunto(A[i - 1], B[j - 1])) {
        i--;
        j--;
      }
      const previoA = A[i - 1],
        previoB = B[j - 1],
        comun = A[i],
        rec =
          (Math.abs(previoA[0] - comun[0]) < 0.01 && Math.abs(previoB[0] - comun[0]) < 0.01) ||
          (Math.abs(previoA[1] - comun[1]) < 0.01 && Math.abs(previoB[1] - comun[1]) < 0.01);
      return [...A.slice(0, i), ...(rec ? [] : [comun]), ...B.slice(0, j).reverse()];
    } // dos casas que salen por la misma calle no van hasta la esquina y vuelven
    let mid = [salida, llegada];
    for (const margen of [6.2, 1e3]) {
      const nodes = [salida, llegada, ...esquinas(mapaCalles, salida, llegada, margen)],
        distancia = nodes.map(() => 1e9),
        anterior = [],
        done = [];
      distancia[0] = 0; // primero con las esquinas que quedan de camino; si no alcanza, con todas
      for (;;) {
        let actual = -1;
        distancia.forEach((valor, i) => {
          if (!done[i] && valor < 1e9 && (actual < 0 || valor < distancia[actual])) actual = i;
        });
        if (actual < 0 || actual === 1) break;
        done[actual] = 1;
        nodes.forEach((nodo, vecino) => {
          if (vecino !== actual && enRed(mapaCalles, nodes[actual], nodo)) {
            const nueva = distancia[actual] + Math.hypot(nodo[0] - nodes[actual][0], nodo[1] - nodes[actual][1]);
            if (nueva < distancia[vecino]) {
              distancia[vecino] = nueva;
              anterior[vecino] = actual;
            }
          }
        });
      }
      if (distancia[1] < 1e9) {
        mid = [];
        for (let paso = 1; paso !== undefined; paso = anterior[paso]) mid.unshift(nodes[paso]);
        break;
      }
    }
    if (PLACES[origen].k === 'villa' && PLACES[destino].k === 'villa') {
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
    salidas = 0;
  const colorDeAuto = casa =>
    ['#c8402c', '#eceae3', '#3b5f8a', '#2f3b40', '#d9a02e', '#5a8f7a', '#9aa1a4', '#7a3b4a'][(+casa.slice(1) * 5) % 8];
  const MEDIDAS = {
    auto: [4.46, 1.84, 1.3, 1.3],
    furgon: [5.45, 1.98, 1.8, 1.65],
    camion: [8.2, 2.45, 3.02, 2.2],
    colectivo: [11, 2.5, 3.15, 2.55]
  }; // largo, ancho y a qué distancia del centro van los ejes
  const FRENO = 2.2,
    ENTRA = 8,
    aMetros = (x, y) => {
      const punto = doblar(x, y);
      return [punto[0] * POR_CASILLA, punto[1] * POR_CASILLA];
    },
    suaviza = parte => ((parte = entre0y1(parte)), parte * parte * (3 - 2 * parte));
  const flete = viajero => {
    const desde = viajero.at === 'ext' || viajero.at === 'puerto' ? viajero.to : viajero.at,
      hasta = viajero.to;
    return desde === 'gas' || desde === 'hidro'
      ? ['camion', 'cisterna']
      : /^(estan|coop|acei|cant)$/.test(desde)
        ? ['camion', 'tolva']
        : /^(farm|ropa|tele|pelu|clin|limp|tall|hosp)$/.test(desde) || /^(farm|ropa|bar|clin|pelu|hosp)$/.test(hasta)
          ? ['furgon']
          : ['camion', 'caja'];
  }; // qué vehículo va según de dónde sale
  function tramo(desde, hasta) {
    // por qué calle va ese tramo. v: 1 si va a lo largo de y; c: sus medidas; t: es de tierra
    if (Math.abs(desde[0] - hasta[0]) < 0.01) {
      if (POSIBLES_NS.includes(desde[0])) return { v: 1, q: desde[0], c: corte(desde[0]) };
      if (desde[0] === SENDA[0][0]) return { v: 1, t: 1 };
    }
    if (Math.abs(desde[1] - hasta[1]) < 0.01) {
      if (POSIBLES_EO.includes(desde[1]))
        return { v: 0, q: desde[1], c: desde[1] === CAL && Math.max(desde[0], hasta[0]) > ESTE0 + 1.3 ? CORTE.privada : corte(desde[1]) };
      if (desde[1] === TIE || desde[1] === SENDA[1][1]) return { v: 0, t: 1, q: desde[1] };
    }
    return null;
  }
  const NUDOS = [];
  for (const x of POSIBLES_NS)
    for (const y of POSIBLES_EO)
      if (!(y === CALLE_RURAL && x < CENTRO_NS[CENTRO_NS.length - 2]) && !(y === CAL && x < ESTE0))
        NUDOS.push({ k: x + '_' + y, m: aMetros(x, y), r: y === 9 ? 10.6 : 9.8 });
  function limpiaNodos(nodos) {
    const limpios = [nodos[0]];
    for (const nodo of nodos) {
      const previo = limpios[limpios.length - 1];
      if (Math.hypot(nodo[0] - previo[0], nodo[1] - previo[1]) > 0.004) limpios.push(nodo);
    }
    if (limpios.length < 2) limpios.push([limpios[0][0] + 0.02, limpios[0][1]]);
    return limpios;
  }
  function armaRectas(limpios, auto, mano, corre) {
    const rectas = [];
    for (let i = 0; i + 1 < limpios.length; i++) {
      const extremoA = limpios[i],
        extremoB = limpios[i + 1],
        longitud = Math.hypot(extremoB[0] - extremoA[0], extremoB[1] - extremoA[1]),
        rumbo = [(extremoB[0] - extremoA[0]) / longitud, (extremoB[1] - extremoA[1]) / longitud],
        calle = tramo(extremoA, extremoB),
        corrimiento = !calle
          ? 0
          : auto
            ? calle.t
              ? calle.ca || 1
              : calle.c.ca
            : mano * ((calle.t ? calle.pe || (calle.q === TIE ? 0.7 : 2) : calle.c.pe) + corre),
        enCasillas =
          Math.sign(corrimiento) * (calle && !calle.t ? desde(calle.q, Math.abs(corrimiento)) : Math.abs(corrimiento) / POR_CASILLA),
        costado = [-rumbo[1] * enCasillas, rumbo[0] * enCasillas],
        z = rectas[rectas.length - 1];
      if (z && z.d[0] * rumbo[0] + z.d[1] * rumbo[1] > 0.9999 && Math.hypot(z.o[0] - costado[0], z.o[1] - costado[1]) < 0.001) {
        z.b = extremoB;
        continue;
      }
      rectas.push({ a: extremoA, b: extremoB, d: rumbo, o: costado, t: calle, ca: corrimiento });
    }
    return rectas;
  } // los tramos derechos, cada uno corrido a su carril o a su vereda
  function armaVertices(rectas, auto) {
    const vertices = [{ p: [rectas[0].a[0] + rectas[0].o[0], rectas[0].a[1] + rectas[0].o[1]] }];
    for (let i = 1; i < rectas.length; i++) {
      const A = rectas[i - 1],
        B = rectas[i],
        x = A.d[0] * B.d[1] - A.d[1] * B.d[0],
        finAnterior = [A.b[0] + A.o[0], A.b[1] + A.o[1]],
        inicioNuevo = [B.a[0] + B.o[0], B.a[1] + B.o[1]];
      if (Math.abs(x) < 0.03) {
        if (auto && A.d[0] * B.d[0] + A.d[1] * B.d[1] < 0) vertices.push({ u: 1, p: finAnterior, q: inicioNuevo, n: B.a, A });
        else vertices.push({ p: finAnterior, T: 0.3 }, { p: inicioNuevo, T: 0.3 });
        continue;
      }
      const avanza = ((inicioNuevo[0] - finAnterior[0]) * B.d[1] - (inicioNuevo[1] - finAnterior[1]) * B.d[0]) / x,
        ambasCalles = A.t && B.t;
      vertices.push({
        p: [finAnterior[0] + A.d[0] * avanza, finAnterior[1] + A.d[1] * avanza],
        T: !auto ? 0.6 : !ambasCalles ? (A.t || B.t ? 4.5 : 3) : A.t.t || B.t.t || (!A.t.c.es && !B.t.c.es) ? 4 : 6.7,
        ma: auto && !ambasCalles
      });
    }
    const z = rectas[rectas.length - 1];
    vertices.push({ p: [z.b[0] + z.o[0], z.b[1] + z.o[1]] });
    return vertices;
  } // dónde dobla (o pega la vuelta) entre un tramo y el siguiente
  function armaVuelta(vertice) {
    const nudo = aMetros(...vertice.n),
      rumbo = [vertice.A.d[0], vertice.A.d[1]],
      costado = [-rumbo[1], rumbo[0]],
      radio = 4.7,
      carril = vertice.A.ca,
      recta = 10;
    vertice.pts = [];
    for (let i = 0; i <= 8; i++) {
      const parte = i / 8,
        apartado = carril + (radio - carril) * suaviza(parte);
      vertice.pts.push([
        nudo[0] + costado[0] * apartado - rumbo[0] * recta * (1 - parte),
        nudo[1] + costado[1] * apartado - rumbo[1] * recta * (1 - parte)
      ]);
    }
    for (let i = 1; i < 14; i++) {
      const angulo = (i / 14) * Math.PI;
      vertice.pts.push([
        nudo[0] + costado[0] * radio * Math.cos(angulo) + rumbo[0] * radio * Math.sin(angulo),
        nudo[1] + costado[1] * radio * Math.cos(angulo) + rumbo[1] * radio * Math.sin(angulo)
      ]);
    }
    for (let i = 8; i >= 0; i--) {
      const parte = i / 8,
        apartado = carril + (radio - carril) * suaviza(parte);
      vertice.pts.push([
        nudo[0] - costado[0] * apartado - rumbo[0] * recta * (1 - parte),
        nudo[1] - costado[1] * apartado - rumbo[1] * recta * (1 - parte)
      ]);
    }
  } // la vuelta en U: se abre, gira y vuelve a su carril
  const entradaDe = vertice => (vertice.u ? vertice.pts[0] : vertice.m),
    salidaDe = vertice => (vertice.u ? vertice.pts[vertice.pts.length - 1] : vertice.m);
  function agregaPunto(puntos, punto) {
    const z = puntos[puntos.length - 1];
    if (!z || Math.hypot(punto[0] - z[0], punto[1] - z[1]) > 0.02) puntos.push(punto);
  }
  function agregaRecta(puntos, previo, vertice, curvaSale, longitud, cadaCuanto) {
    const extremoA = salidaDe(previo),
      extremoB = entradaDe(vertice),
      rumbo = [(extremoB[0] - extremoA[0]) / longitud, (extremoB[1] - extremoA[1]) / longitud],
      curvaEntra = previo.T1 || 0,
      origen = previo.u ? null : previo.p,
      pedazos = Math.max(1, Math.ceil(longitud / cadaCuanto));
    for (let j = 1; j < pedazos; j++) {
      const parte = j / pedazos;
      if (parte * longitud <= curvaEntra + 0.05 || parte * longitud >= longitud - curvaSale - 0.05) continue;
      agregaPunto(
        puntos,
        origen && !vertice.u
          ? aMetros(previo.p[0] + (vertice.p[0] - previo.p[0]) * parte, previo.p[1] + (vertice.p[1] - previo.p[1]) * parte)
          : [extremoA[0] + rumbo[0] * longitud * parte, extremoA[1] + rumbo[1] * longitud * parte]
      );
    }
  } // el tramo derecho entre dos vértices, sin las curvas de las puntas
  function agregaCurva(puntos, previo, vertice, proximo, longitud, largoSig, curvaSale, auto) {
    const extremoA = salidaDe(previo),
      extremoB = entradaDe(vertice),
      rumbo = [(extremoB[0] - extremoA[0]) / longitud, (extremoB[1] - extremoA[1]) / longitud],
      llegada = entradaDe(proximo),
      z = [(llegada[0] - extremoB[0]) / largoSig, (llegada[1] - extremoB[1]) / largoSig],
      comienzo = [extremoB[0] - rumbo[0] * curvaSale, extremoB[1] - rumbo[1] * curvaSale],
      remate = [extremoB[0] + z[0] * curvaSale, extremoB[1] + z[1] * curvaSale],
      MANDO = 0.5523,
      pasos = auto ? 12 : 3;
    for (let j = 0; j <= pasos; j++) {
      const parte = j / pasos,
        resto = 1 - parte,
        A = resto * resto * resto,
        B = 3 * resto * resto * parte,
        peso2 = 3 * resto * parte * parte,
        peso3 = parte * parte * parte;
      agregaPunto(
        puntos,
        [0, 1].map(
          eje =>
            A * comienzo[eje] +
            B * (comienzo[eje] + rumbo[eje] * curvaSale * MANDO) +
            peso2 * (remate[eje] - z[eje] * curvaSale * MANDO) +
            peso3 * remate[eje]
        )
      );
    }
  }
  function dibujaPuntos(vertices, auto) {
    // los puntos de la curva, y entre cuáles se está maniobrando
    const puntos = [],
      maniobras = [],
      cadaCuanto = auto ? 1.2 : 5;
    for (const vertice of vertices) {
      vertice.m = aMetros(...vertice.p);
      if (vertice.u) armaVuelta(vertice);
    }
    const ultimo = vertices.length - 1;
    const largo = vertices.slice(1).map((vertice, i) => {
      const extremoA = salidaDe(vertices[i]),
        extremoB = entradaDe(vertice);
      return Math.hypot(extremoB[0] - extremoA[0], extremoB[1] - extremoA[1]);
    });
    agregaPunto(puntos, vertices[0].m);
    for (let i = 1; i <= ultimo; i++) {
      const vertice = vertices[i],
        previo = vertices[i - 1],
        longitud = largo[i - 1] || 1e-6,
        curvaSale =
          i === ultimo || vertice.u
            ? 0
            : Math.min(vertice.T, longitud * (i === 1 ? 0.95 : 0.48), largo[i] * (i === ultimo - 1 ? 0.95 : 0.48));
      agregaRecta(puntos, previo, vertice, curvaSale, longitud, cadaCuanto);
      if (vertice.u) {
        const primero = puntos.length;
        vertice.pts.forEach(punto => agregaPunto(puntos, punto));
        maniobras.push([primero, puntos.length - 1]);
      } else if (i === ultimo) agregaPunto(puntos, entradaDe(vertice));
      else {
        vertice.T1 = curvaSale;
        const primero = puntos.length;
        agregaCurva(puntos, previo, vertice, vertices[i + 1], longitud, largo[i] || 1e-6, curvaSale, auto);
        if (vertice.ma) maniobras.push([primero, puntos.length - 1]);
      }
    }
    return { puntos, maniobras };
  }
  function mideCurva(puntos) {
    const distancias = [0];
    for (let i = 1; i < puntos.length; i++)
      distancias.push(distancias[i - 1] + Math.hypot(puntos[i][0] - puntos[i - 1][0], puntos[i][1] - puntos[i - 1][1]));
    return distancias;
  }
  function tangenteEn(puntos, i) {
    const antes = puntos[Math.max(0, i - 1)],
      despues = puntos[Math.min(puntos.length - 1, i + 1)],
      modulo = Math.hypot(despues[0] - antes[0], despues[1] - antes[1]) || 1;
    return [(despues[0] - antes[0]) / modulo, (despues[1] - antes[1]) / modulo];
  }
  function arrimaAlCordon(puntos, distancias, ini, fin) {
    // cambia los puntos: en las puntas donde estaciona, va del carril al cordón
    const largoAntes = distancias[distancias.length - 1],
      tangentes = puntos.map((_, i) => tangenteEn(puntos, i)),
      medidasIni = ini ? corte(ini.q) : null,
      medidasFin = fin ? corte(fin.q) : null;
    puntos.forEach((punto, i) => {
      let apartado = 0;
      if (ini) apartado += (medidasIni.es - medidasIni.ca) * (1 - suaviza(distancias[i] / ENTRA));
      if (fin) apartado += (medidasFin.es - medidasFin.ca) * (1 - suaviza((largoAntes - distancias[i]) / ENTRA));
      if (apartado) {
        punto[0] -= tangentes[i][1] * apartado;
        punto[1] += tangentes[i][0] * apartado;
      }
    });
  }
  function velocidadesMaximas(puntos, distancias) {
    // cuanto más cerrada la curva, más despacio
    return puntos.map((punto, i) => {
      if (!i || i === puntos.length - 1) return 9;
      const antes = tangenteEn(puntos, i - 1),
        despues = tangenteEn(puntos, Math.min(puntos.length - 1, i + 1)),
        curvatura =
          Math.abs(Math.atan2(antes[0] * despues[1] - antes[1] * despues[0], antes[0] * despues[0] + antes[1] * despues[1])) /
          Math.max(0.3, distancias[Math.min(puntos.length - 1, i + 1)] - distancias[i - 1]);
      return Math.max(2, Math.sqrt(1.9 / Math.max(0.02, curvatura)));
    });
  }
  function esquinasDeCurva(puntos, distancias) {
    // por qué esquinas pasa, y de qué distancia a cuál
    const pasa = [];
    let bx0 = 1e9,
      bx1 = -1e9,
      by0 = 1e9,
      by1 = -1e9;
    for (const punto of puntos) {
      if (punto[0] < bx0) bx0 = punto[0];
      if (punto[0] > bx1) bx1 = punto[0];
      if (punto[1] < by0) by0 = punto[1];
      if (punto[1] > by1) by1 = punto[1];
    }
    for (const nudoCalle of NUDOS) {
      if (
        nudoCalle.m[0] < bx0 - nudoCalle.r ||
        nudoCalle.m[0] > bx1 + nudoCalle.r ||
        nudoCalle.m[1] < by0 - nudoCalle.r ||
        nudoCalle.m[1] > by1 + nudoCalle.r
      )
        continue;
      let z = null;
      puntos.forEach((punto, i) => {
        if (Math.hypot(punto[0] - nudoCalle.m[0], punto[1] - nudoCalle.m[1]) < nudoCalle.r) {
          if (!z) {
            z = { k: nudoCalle.k, a: distancias[i], b: distancias[i] };
            pasa.push(z);
          }
          z.b = distancias[i];
        } else z = null;
      });
    }
    pasa.sort((a, b) => a.a - b.a);
    return pasa;
  }
  function traza(nodos, auto, mano = 1, corre = 0, ini = null, fin = null) {
    // de la lista de esquinas a la curva: los vehículos por su carril, la gente por la vereda. ini y fin: si sale o llega a un lugar para estacionar
    const rectas = armaRectas(limpiaNodos(nodos), auto, mano, corre),
      { puntos, maniobras } = dibujaPuntos(armaVertices(rectas, auto), auto);
    let distancias = mideCurva(puntos);
    if (ini || fin) {
      arrimaAlCordon(puntos, distancias, ini, fin);
      distancias = mideCurva(puntos);
    }
    const curva = { p: puntos, s: distancias, L: distancias[distancias.length - 1] };
    if (!auto) return curva;
    curva.ma = maniobras.map(([a, b]) => [distancias[a] - 4, distancias[b] + 2]);
    if (ini) curva.ma.push([0, ENTRA + 1]);
    if (fin) curva.ma.push([curva.L - ENTRA - 3, curva.L]);
    curva.v = velocidadesMaximas(puntos, distancias);
    curva.cr = esquinasDeCurva(puntos, distancias);
    return curva;
  }
  function puntoEn(curva, x) {
    // el punto de la curva a esa distancia; antes y después de las puntas sigue derecho
    const { p: puntos, s: distancias } = curva,
      ultimo = puntos.length - 1;
    let desde = 0,
      hasta = ultimo;
    if (x <= 0) hasta = 1;
    else if (x >= curva.L) desde = ultimo - 1;
    else
      while (hasta - desde > 1) {
        const medio = (desde + hasta) >> 1;
        distancias[medio] <= x ? (desde = medio) : (hasta = medio);
      }
    const parte = (x - distancias[desde]) / Math.max(1e-6, distancias[hasta] - distancias[desde]);
    return [
      puntos[desde][0] + (puntos[hasta][0] - puntos[desde][0]) * parte,
      puntos[desde][1] + (puntos[hasta][1] - puntos[desde][1]) * parte
    ];
  }
  const tipoDe = vehiculo => (vehiculo.car ? 'auto' : vehiculo.bus ? 'colectivo' : vehiculo.tipo || 'camion'),
    caja3 = (x, y, giro, largo, A) => ({ x, y, c: Math.cos(giro), s: Math.sin(giro), r: giro, L: largo / 2, A: A / 2 });
  function cajaDeAuto(vehiculo, distancia = vehiculo.s) {
    const medidas = MEDIDAS[tipoDe(vehiculo)],
      delante = puntoEn(vehiculo.tr, distancia + medidas[2]),
      detras = puntoEn(vehiculo.tr, distancia - medidas[3]),
      parte = medidas[3] / (medidas[2] + medidas[3]);
    return caja3(
      detras[0] + (delante[0] - detras[0]) * parte,
      detras[1] + (delante[1] - detras[1]) * parte,
      Math.atan2(delante[1] - detras[1], delante[0] - detras[0]),
      medidas[0],
      medidas[1]
    );
  } // los dos ejes van sobre la curva, como un auto de verdad
  function seTocan(uno, otro, aire = 0) {
    // ¿se tocan? aire: cuánto lugar se les pide de más
    const x = otro.x - uno.x,
      y = otro.y - uno.y,
      alcance = uno.L + uno.A + otro.L + otro.A + aire;
    if (x > alcance || x < -alcance || y > alcance || y < -alcance) return false;
    const coseno = Math.abs(uno.c * otro.c + uno.s * otro.s),
      seno = Math.abs(uno.c * otro.s - uno.s * otro.c);
    return (
      Math.abs(x * uno.c + y * uno.s) < uno.L + otro.L * coseno + otro.A * seno + aire &&
      Math.abs(y * uno.c - x * uno.s) < uno.A + otro.L * seno + otro.A * coseno + aire &&
      Math.abs(x * otro.c + y * otro.s) < otro.L + uno.L * coseno + uno.A * seno + aire &&
      Math.abs(y * otro.c - x * otro.s) < otro.A + uno.L * seno + uno.A * coseno + aire
    );
  }
  const cajaPie = (enX, enY) => ({ x: enX, y: enY, c: 1, s: 0, L: 0.25, A: 0.25 }),
    RETORNOS = [34.4]; // dónde se puede pegar la vuelta en la avenida, después de las puntas del cantero
  const cacheLugares = {};
  let SITIOS = null; // todos los lugares junto al cordón donde se puede estacionar. d: para qué lado queda mirando; v: 1 si la calle va a lo largo de y; q: qué calle; s: de qué lado; u: a qué altura
  function sitios() {
    if (SITIOS) return SITIOS;
    SITIOS = [];
    const salidasAuto = [];
    for (const id in PLACES) {
      const lugar = PLACES[id],
        A = lugar.coch || (lugar.t === 'casa' ? null : lugar.acc);
      if (!A || A.length < 2) continue;
      const z = A.findIndex((n, i) => i && tramoDe(n));
      if (z > 0) salidasAuto.push([A[z - 1], A[z]]);
    }
    for (const vertical of [0, 1])
      for (const calle of vertical ? CENTRO_NS : CENTRO_EO)
        for (const lado of [1, -1]) {
          const sentido = vertical ? -lado : lado,
            cortes = vertical ? CENTRO_EO : CENTRO_NS;
          for (let i = 0; i + 1 < cortes.length; i++)
            for (
              let altura = cortes[i] + (sentido > 0 ? 1.8 : 1.4);
              altura <= cortes[i + 1] - (sentido > 0 ? 1.4 : 1.8) + 0.001;
              altura += 0.1
            ) {
              if (vertical && calle >= CENTRO_NS[CENTRO_NS.length - 2] && Math.abs(altura - CALLE_RURAL) < 1.8) continue;
              if (
                salidasAuto.some(
                  ([antes, z]) =>
                    Math.abs(z[vertical ? 0 : 1] - calle) < 0.01 &&
                    Math.abs(z[vertical ? 1 : 0] - altura) < (Math.sign(antes[vertical ? 0 : 1] - calle) === lado ? 1 : 1.3)
                )
              )
                continue;
              /* nadie estaciona delante de una salida de autos, ni justo enfrente: quien sale doblando necesita ese lugar */ const corrido =
                lado * desde(calle, corte(calle).es);
              SITIOS.push({
                v: vertical,
                q: calle,
                s: lado,
                d: sentido,
                u: altura,
                x: vertical ? calle + corrido : altura,
                y: vertical ? altura : calle + corrido
              });
            }
        }
    return SITIOS;
  }
  function sitios3() {
    // las rayas que separan un lugar de otro, por cuadra y por lado de la calle
    const filas = {};
    for (const sitio of sitios()) {
      const i = (sitio.v ? CENTRO_EO : CENTRO_NS).findIndex(k => k > sitio.u),
        clave = [sitio.v, sitio.q, sitio.s, i].join(),
        z = (filas[clave] = filas[clave] || { v: sitio.v, q: sitio.q, s: sitio.s, u: [], n: [] });
      z.n.push(sitio.u);
    }
    for (const clave in filas) {
      const z = filas[clave];
      z.n.sort((a, b) => a - b);
      let desde = z.n[0],
        previo = desde;
      const fin = hasta => {
        const largo = hasta - desde + 0.95,
          lugaresHay = Math.max(1, Math.floor(largo / 0.95));
        for (let i = 0; i <= lugaresHay; i++) z.u.push(desde - 0.475 + (largo * i) / lugaresHay);
      };
      for (const altura of z.n) {
        if (altura - previo > 0.15) {
          fin(previo);
          desde = altura;
        }
        previo = altura;
      }
      fin(previo);
    }
    return Object.values(filas);
  }
  const tramoDe = punto => CENTRO_NS.some(q => Math.abs(q - punto[0]) < 0.01) || CENTRO_EO.some(q => Math.abs(q - punto[1]) < 0.01);
  function lugares(id) {
    if (cacheLugares[id]) return cacheLugares[id];
    const A = PLACES[id].acc,
      salida = A[A.length - 1],
      puerta = A[0],
      lejania = sitio =>
        Math.abs(sitio.x - salida[0]) + Math.abs(sitio.y - salida[1]) + 0.4 * Math.hypot(sitio.x - puerta[0], sitio.y - puerta[1]);
    return (cacheLugares[id] = sitios()
      .filter(l => Math.abs(l.x - salida[0]) + Math.abs(l.y - salida[1]) < 6)
      .sort((a, b) => lejania(a) - lejania(b)));
  }
  const vecino = (uno, otro) => uno.v === otro.v && uno.q === otro.q && uno.s === otro.s && Math.abs(uno.u - otro.u) < 1.9,
    hueco = (id, casa) =>
      lugares(id).find(
        sitio =>
          !Object.keys(garage).some(
            otraCasa =>
              otraCasa !== casa && [garage[otraCasa].slot, garage[otraCasa].res].some(z => z && z.x !== undefined && vecino(z, sitio))
          )
      );
  const quieto = z => {
    const marcoSitio = marco(z.x, z.y, z.v),
      giro = Math.atan2(marcoSitio.s, marcoSitio.c) + (z.v ? Math.PI / 2 : 0) + (z.d < 0 ? Math.PI : 0);
    return caja3(marcoSitio.X * POR_CASILLA, marcoSitio.Y * POR_CASILLA, giro, MEDIDAS.auto[0], MEDIDAS.auto[1]);
  };
  function parked(casa) {
    // dónde está estacionado el auto de esa casa, en metros. En su cochera no se ve
    const coche = garage[casa] || { at: casa },
      lugar = PLACES[casa];
    if (coche.on != null || !lugar) return null;
    if (coche.at !== casa && coche.slot) return coche.slot.b || (coche.slot.b = quieto(coche.slot));
    if (lugar.k !== 'villa') return null;
    const marcoCasa = MARCOS[casa],
      [enX, enY] = enMarco(casa, lugar.x + 0.56, lugar.y < TIE ? lugar.y + lugar.d + 0.29 : lugar.y - 0.25);
    return caja3(enX * POR_CASILLA, enY * POR_CASILLA, Math.atan2(marcoCasa.s, marcoCasa.c), MEDIDAS.auto[0], MEDIDAS.auto[1]);
  }
  function calles(salida, llegada, sentidoSale, sentidoLlega, vuelta, todas) {
    // el camino más corto por la grilla, sin dar la vuelta en el lugar; sentidoSale y sentidoLlega: en qué sentido se sale y se llega (0: cualquiera), porque el cantero no se cruza
    const mapaCalles = red(),
      nodes = [
        salida,
        llegada,
        [RETORNOS[0], 9],
        [mapaCalles.ry[9][0] - 1.6, 9],
        ...esquinas(mapaCalles, salida, llegada, todas ? 1e3 : 12.2)
      ],
      costo = {},
      anterior = {},
      vistos = {},
      hayPaso = (uno, otro) => enRed(mapaCalles, uno, otro),
      sen = (uno, otro) =>
        Math.abs(otro[0] - uno[0]) > Math.abs(otro[1] - uno[1]) ? (otro[0] > uno[0] ? 1 : 3) : otro[1] > uno[1] ? 2 : 4,
      manoDe = rumbo => (rumbo < 3 ? 1 : -1);
    costo['0_0'] = 0;
    if (Math.hypot(salida[0] - llegada[0], salida[1] - llegada[1]) < 0.01) return { l: 0, mid: [salida] };
    for (;;) {
      let actual = null;
      for (const clave in costo) if (!vistos[clave] && (actual === null || costo[clave] < costo[actual])) actual = clave;
      if (actual === null) return todas ? null : calles(salida, llegada, sentidoSale, sentidoLlega, vuelta, 1);
      vistos[actual] = 1;
      const [i, rumboPrevio] = actual.split('_').map(Number);
      if (i === 1) {
        const mid = [];
        for (let clave = actual; clave; clave = anterior[clave]) mid.unshift(nodes[+clave.split('_')[0]]);
        return { l: costo[actual], mid };
      }
      nodes.forEach((nodo, vecino) => {
        if (vecino === i || !vecino || !hayPaso(nodes[i], nodo) || Math.hypot(nodo[0] - nodes[i][0], nodo[1] - nodes[i][1]) < 0.01) return;
        const rumbo = sen(nodes[i], nodo);
        if (rumboPrevio && Math.abs(rumbo - rumboPrevio) === 2 && !vuelta && !(i > 1 && i < 4)) return;
        if ((i === 0 && sentidoSale && manoDe(rumbo) !== sentidoSale) || (vecino === 1 && sentidoLlega && manoDe(rumbo) !== sentidoLlega))
          return;
        const nuevo =
            costo[actual] +
            Math.hypot(nodo[0] - nodes[i][0], nodo[1] - nodes[i][1]) +
            (rumboPrevio && rumbo !== rumboPrevio ? 0.3 : 0) +
            (i > 1 && i < 4 ? 1 : 0),
          clave = vecino + '_' + rumbo;
        if (costo[clave] === undefined || nuevo < costo[clave]) {
          costo[clave] = nuevo;
          anterior[clave] = actual;
        }
      });
    }
  }
  function viaje(origen, destino, casa, slot) {
    // recorrido de un vehículo, desde donde está parado hasta donde va a quedar
    const acceso = (id, sitio) => {
        if (sitio) return { d: sitio.d, q: [sitio.v ? [sitio.q, sitio.u] : [sitio.u, sitio.q]] };
        const B = PLACES[id],
          puntos = id === casa && B.coch ? B.coch : B.acc,
          ultimo = puntos[puntos.length - 1],
          penultimo = puntos[puntos.length - 2] || ultimo;
        return { d: ultimo[1] === 9 && Math.abs(ultimo[0] - penultimo[0]) < 0.6 ? Math.sign(penultimo[1] - 9) : 0, q: puntos };
      },
      sitioSale = origen === casa ? null : (garage[casa] || {}).slot,
      z = acceso(origen, sitioSale),
      arribo = acceso(destino, slot),
      A = z.q,
      B = arribo.q,
      salida = A[A.length - 1],
      llegada = B[B.length - 1],
      camino =
        calles(salida, llegada, z.d, arribo.d) ||
        (sitioSale || slot ? null : calles(salida, llegada, 0, 0) || calles(salida, llegada, 0, 0, 1));
    if (!camino) return null;
    return { path: [...A, ...camino.mid.slice(1), ...B.slice(0, -1).reverse()], ini: sitioSale || null, fin: slot || null };
  }
  let vehiculos = [],
    peatones = [],
    estacionados = [],
    parados = []; // vehículos, gente a pie, autos estacionados y gente parada de este cuadro
  // Cada uno mira solo lo que tiene cerca. Lo que hay en la calle se anota por zonas una vez por cuadro, y quien pregunta recibe lo de su zona y las de al lado, en el mismo orden en que se anotó: da lo mismo que revisar a todos, pero sumar gente o barrios no cambia cuánto mira cada uno. Lo que se mueve en el cuadro se pide con un par de metros de más
  const NADIE = [],
    zonas = (lado = 16) => {
      const celdas = new Map(),
        piso = Math.floor;
      let anotados = 0;
      return {
        limpia() {
          celdas.clear();
          anotados = 0;
        },
        pon(cosa, x, y) {
          cosa.nz = anotados++;
          const clave = (piso(x / lado) + 8192) * 16384 + piso(y / lado) + 8192,
            celda = celdas.get(clave);
          if (celda) celda.push(cosa);
          else celdas.set(clave, [cosa]);
        },
        de(x, y, radio) {
          let hallados = null,
            copiado = 0;
          for (let celdaX = piso((x - radio) / lado), ultimaX = piso((x + radio) / lado); celdaX <= ultimaX; celdaX++)
            for (let celdaY = piso((y - radio) / lado), ultimaY = piso((y + radio) / lado); celdaY <= ultimaY; celdaY++) {
              const celda = celdas.get((celdaX + 8192) * 16384 + celdaY + 8192);
              if (!celda) continue;
              if (!hallados) hallados = celda;
              else {
                if (!copiado) {
                  hallados = hallados.slice();
                  copiado = 1;
                }
                for (const cosa of celda) hallados.push(cosa);
              }
            }
          return !hallados ? NADIE : copiado ? hallados.sort((p, q) => p.nz - q.nz) : hallados;
        }
      };
    };
  const zonaVehiculos = zonas(),
    zonaPeatones = zonas(),
    zonaAutos = zonas(),
    zonaParados = zonas();
  let cuadroN = 0;
  const ZONA = 150; // las zonas de vehiculos, peatones, estacionados y parados, y el número de cuadro, para saber si un vehículo está andando en este
  const rueda = vehiculo => !!vehiculo.path && !vehiculo.hold && !(vehiculo.fade < 1) && (!!vehiculo.car || !vehiculo.p),
    PASOF = 1.1,
    cercaDe = (uno, otro, cuanto) => Math.abs(uno.x - otro.x) < cuanto && Math.abs(uno.y - otro.y) < cuanto;
  function futuro(vehiculo, alcance) {
    const pasos = [];
    for (let paso = 1; paso * PASOF <= alcance && vehiculo.s + (paso - 1) * PASOF < vehiculo.tr.L; paso++) {
      const distancia = Math.min(vehiculo.tr.L, vehiculo.s + paso * PASOF);
      pasos.push({ d: paso * PASOF, b: cajaDeAuto(vehiculo, distancia) });
    }
    return pasos;
  } // por dónde va a pasar su carrocería en los próximos metros
  const enGiro = vehiculo => vehiculo.tr.ma.some(([a, b]) => vehiculo.s + 9 > a && vehiculo.s < b);
  function destraba(segundos) {
    // si dos o más se frenan entre sí, uno retrocede por donde vino y deja pasar. Primero el que no tiene la esquina; si atrás no hay lugar, el otro, y le cede el turno
    for (const vehiculo of vehiculos)
      if (vehiculo.atras) {
        const retroceso = vehiculo.atras,
          esperado = retroceso.w;
        if (
          (retroceso.t += segundos) > 9 ||
          retroceso.s0 - vehiculo.s > 7 ||
          vehiculo.s < 0.1 ||
          esperado.enV !== cuadroN ||
          (retroceso.t > 0.5 && vehiculo.sp === 0) ||
          (retroceso.s0 - vehiculo.s > 0.8 && !esperado.fu.some(f => seTocan(f.b, vehiculo.b, 0.45)))
        ) {
          vehiculo.atras = null;
          vehiculo.sp = 0;
          vehiculo.espera = 7;
          vehiculo.quieto = 0;
        }
      }
    for (const vehiculo of vehiculos) {
      if (!(vehiculo.quieto > 3) || vehiculo.atras || vehiculo.espera > 0) continue;
      const ronda = [vehiculo];
      let frena = vehiculo.por;
      while (frena && frena.tr && frena.enV === cuadroN && !ronda.includes(frena) && ronda.length < 7) {
        ronda.push(frena);
        frena = frena.por;
      }
      if (frena !== vehiculo || ronda.some(w => w.atras || w.espera > 0 || !(w.quieto > 2))) continue;
      const due = vehiculo => {
          for (const clave in cruces) if (cruces[clave].o === vehiculo) return clave;
          return null;
        },
        sitio = vehiculo => {
          for (let atras = 0.6; atras <= 3; atras += 0.6) {
            if (vehiculo.s < atras) return false;
            const cuerpo = cajaDeAuto(vehiculo, vehiculo.s - atras);
            if (
              zonaVehiculos.de(cuerpo.x, cuerpo.y, 17).some(e => e !== vehiculo && chocaria(e.b, cuerpo, vehiculo.b)) ||
              zonaPeatones.de(cuerpo.x, cuerpo.y, 10).some(e => chocaria(cuerpo, e.b, vehiculo.b)) ||
              zonaAutos.de(cuerpo.x, cuerpo.y, 12).some(e => !(vehiculo.p && e.h === vehiculo.p.h) && chocaria(e.b, cuerpo, vehiculo.b))
            )
              return false;
          }
          return true;
        };
      const elQueCede = ronda.filter(sitio).sort((a, b) => !!due(a) - !!due(b) || a.pri - b.pri)[0];
      if (!elQueCede) continue;
      const elQuePasa = ronda.find(w => w.por === elQueCede) || elQueCede.por,
        esquina = due(elQueCede);
      elQueCede.atras = { w: elQuePasa, t: 0, s0: elQueCede.s };
      if (esquina) delete cruces[esquina];
    }
  }
  function anotaLaCalle() {
    // quién está estacionado, quién camina y quién está parado en este cuadro, por zonas
    estacionados = [];
    for (const casa in garage)
      if (garage[casa].at !== casa && garage[casa].slot && garage[casa].on == null) estacionados.push({ h: casa, b: parked(casa) });
    peatones = walkers.concat(foras).filter(o => !o.car && o.path && o.X !== undefined && !o.hold);
    for (const andante of peatones) andante.b = cajaPie(andante.X, andante.Y);
    parados = walkers.filter(o => !o.path && o.stay > 0 && o.pos && o.X !== undefined && !o.vj);
    cuadroN++;
    zonaAutos.limpia();
    for (const auto of estacionados) zonaAutos.pon(auto, auto.b.x, auto.b.y);
    zonaPeatones.limpia();
    for (const andante of peatones) zonaPeatones.pon(andante, andante.X, andante.Y);
    zonaParados.limpia();
    for (const andante of parados) zonaParados.pon(andante, andante.X, andante.Y);
  }
  function preparaVehiculo(vehiculo) {
    vehiculo.b = cajaDeAuto(vehiculo);
    vehiculo.m = enGiro(vehiculo);
    vehiculo.fu = futuro(vehiculo, (vehiculo.sp * vehiculo.sp) / 2 / FRENO + vehiculo.sp * 0.5 + 7);
    vehiculo.pri = (vehiculo.m ? 0 : 2) + (vehiculo.quieto > 5 ? 1 : 0) + 1 / (2 + vehiculo.nv);
    vehiculo.enV = cuadroN;
  }
  function anotaVehiculos(todos) {
    vehiculos = todos.filter(rueda);
    zonaVehiculos.limpia();
    for (const vehiculo of vehiculos) {
      preparaVehiculo(vehiculo);
      zonaVehiculos.pon(vehiculo, vehiculo.b.x, vehiculo.b.y);
    }
  }
  function sueltaEsquinas() {
    // quien ya pasó (o cambió de recorrido) deja libre su esquina
    for (const clave in cruces) {
      const turnoEsq = cruces[clave];
      if (turnoEsq.o.enV !== cuadroN || turnoEsq.o.tr !== turnoEsq.tr || turnoEsq.o.s - turnoEsq.o.b.L > turnoEsq.z.b) delete cruces[clave];
    }
  }
  function hayDondeSalir(vehiculo, z) {
    // si nada de lo que hay cerca tapa los primeros metros, ni está tomada la esquina z
    const porPasar = [{ d: 0, b: vehiculo.b }, ...futuro(vehiculo, 13)],
      mio = auto => vehiculo.p && auto.h === vehiculo.p.h,
      autosCerca = zonaVehiculos.de(vehiculo.b.x, vehiculo.b.y, 64),
      quietosCerca = zonaAutos.de(vehiculo.b.x, vehiculo.b.y, 34),
      genteCerca = zonaPeatones.de(vehiculo.b.x, vehiculo.b.y, 28);
    return !(
      (z && (cruces[z.k] || autosCerca.some(w => w.esq === z.k && w.turno > 3))) ||
      porPasar.some(
        tramoFut =>
          autosCerca.some(otro => seTocan(tramoFut.b, otro.b, 0.4) || otro.fu.some(g => seTocan(tramoFut.b, g.b, 0.3))) ||
          quietosCerca.some(e => !mio(e) && seTocan(tramoFut.b, e.b, 0.05)) ||
          (tramoFut.d < 5 && genteCerca.some(w => seTocan(tramoFut.b, w.b, 0.3)))
      )
    );
  }
  function saleALaCalle(vehiculo, segundos) {
    vehiculo.hold += segundos;
    const [salidaX, salidaY] = puntoEn(vehiculo.tr, 0),
      cercanos = zonaVehiculos.de(salidaX, salidaY, ZONA),
      lleno = cercanos.length >= 12 || (!vehiculo.car && cercanos.filter(w => !w.car).length >= 4);
    /* sale si en su zona no hay ya demasiados andando: el tope es por zona, no de todo el pueblo */ if (lleno) {
      vehiculo.hold = Math.min(vehiculo.hold, 12);
      return;
    }
    vehiculo.s = 0;
    vehiculo.sp = 0;
    vehiculo.atras = null;
    vehiculo.espera = 0;
    vehiculo.esq = null;
    vehiculo.turno = 0;
    vehiculo.tope = null;
    vehiculo.pideT = 0;
    vehiculo.b = cajaDeAuto(vehiculo);
    /* si sale a la calle pegado a una esquina, espera adentro a que esté libre: frenado ahí taparía el carril */
    const z = vehiculo.tr.cr.find(z => z.a < vehiculo.b.L + 12);
    if (!hayDondeSalir(vehiculo, z)) return;
    vehiculo.hold = 0;
    vehiculo.quieto = 0;
    vehiculo.nv = ++salidas;
    if (z) cruces[z.k] = { o: vehiculo, z, tr: vehiculo.tr };
    preparaVehiculo(vehiculo);
    vehiculos.push(vehiculo);
    zonaVehiculos.pon(vehiculo, vehiculo.b.x, vehiculo.b.y);
    if (vehiculo.car) garage[vehiculo.p.h].on = vehiculo.id;
  }
  function frenaPor(marcha, metros, quien) {
    // marcha: hasta qué velocidad puede ir (tope) y quién lo obliga (culpable)
    const velocidad = Math.sqrt(2 * FRENO * Math.max(0, metros));
    if (velocidad < marcha.tope) {
      marcha.tope = velocidad;
      marcha.culpable = quien;
    }
  }
  function frenaEnCurvas(marcha, vehiculo) {
    const curva = vehiculo.tr;
    for (let i = 0; i < curva.s.length; i++) {
      const metros = curva.s[i] - vehiculo.s;
      if (metros < -1) continue;
      if (metros > 14) break;
      marcha.tope = Math.min(marcha.tope, Math.sqrt(curva.v[i] ** 2 + 2 * FRENO * Math.max(0, metros)));
    }
  }
  function pideEsquina(marcha, vehiculo, autosCerca, segundos) {
    // en cada esquina pasa uno por vez, primero el que más esperó, y entra solo si tiene lugar para salir
    const medio = vehiculo.b.L,
      curva = vehiculo.tr,
      esquinaAntes = vehiculo.esq;
    vehiculo.esq = null;
    for (const z of curva.cr) {
      const tomada = cruces[z.k];
      if (vehiculo.s - medio > z.b || (tomada && tomada.o === vehiculo)) continue;
      const metros = z.a - vehiculo.s - medio;
      if (metros > (vehiculo.sp * vehiculo.sp) / 2 / FRENO + 4) break;
      const despues = Math.min(curva.L, z.b + medio + 0.5),
        sale = cajaDeAuto(vehiculo, despues),
        lleno = zonaVehiculos.de(sale.x, sale.y, 17).some(w => w !== vehiculo && w.sp < 0.6 && seTocan(sale, w.b, 0.8)),
        antes = autosCerca.find(
          otro => otro !== vehiculo && otro.esq === z.k && !otro.lleno && otro.turno > (esquinaAntes === z.k ? vehiculo.turno : 0) + 0.3
        );
      vehiculo.lleno = lleno;
      if (!tomada && !lleno && !antes) cruces[z.k] = { o: vehiculo, z, tr: curva };
      else if (metros > -1.5) {
        frenaPor(marcha, metros - 0.3, tomada ? tomada.o : antes || null);
        if (metros < 2.5) {
          vehiculo.turno = esquinaAntes === z.k ? vehiculo.turno + segundos : 0;
          vehiculo.esq = z.k;
        }
      }
      break;
    }
  }
  function cedeA(vehiculo, lista, margen, frenar) {
    // lo que está donde va a pasar su auto
    for (const otro of lista) {
      if (
        otro === vehiculo ||
        (otro.h && vehiculo.p && otro.h === vehiculo.p.h) ||
        !cercaDe(otro.b, vehiculo.b, 34) ||
        seTocan(vehiculo.b, otro.b, 0.02)
      )
        continue;
      const j = seTocan(otro.b, vehiculo.b, margen) ? 0.06 : margen,
        choque = vehiculo.fu.find(z => seTocan(z.b, otro.b, j));
      if (choque) frenar(choque.d - PASOF, otro);
    }
  }
  function cedeElPaso(marcha, vehiculo, autosCerca) {
    // a quien ya viene y tiene prioridad
    for (const otro of autosCerca)
      if (
        otro !== vehiculo &&
        otro.pri > vehiculo.pri &&
        otro.por !== vehiculo &&
        cercaDe(otro.b, vehiculo.b, 40) &&
        otro.sp + otro.fu.length > 0
      ) {
        const alcance = otro.sp * 2.4 + 3,
          porPasar = otro.fu.filter(z => z.d <= alcance);
        if (porPasar.some(z => seTocan(z.b, vehiculo.b, 0.1))) continue;
        const choque = vehiculo.fu.find(z => porPasar.some(y => seTocan(z.b, y.b, 0.25)));
        if (choque) frenaPor(marcha, choque.d - PASOF - 0.6, otro);
      }
  }
  function olvidaTraba(vehiculo) {
    const traba = vehiculo.tope;
    if (
      traba &&
      (!seTocan(vehiculo.b, traba.b, 1) || (traba.h && !traba.p && !zonaAutos.de(traba.b.x, traba.b.y, 2).some(e => e.h === traba.h)))
    )
      vehiculo.tope = null; // lo que lo frenó ya se fue
  }
  function mueveVelocidad(vehiculo, marcha, segundos) {
    const culpable = marcha.culpable;
    if (vehiculo.atras) {
      vehiculo.sp = Math.max(-1.3, vehiculo.sp - 1.5 * segundos);
      return;
    }
    if (vehiculo.espera > 0) {
      vehiculo.espera -= segundos;
      marcha.tope = 0;
    }
    vehiculo.sp = Math.max(0, vehiculo.sp + Math.max(-7 * segundos, Math.min(1.9 * segundos, marcha.tope - vehiculo.sp)));
    if ((vehiculo.sp < 0.06 || vehiculo.tope) && !hoverP) vehiculo.quieto = (vehiculo.quieto || 0) + segundos;
    else if (vehiculo.sp > 0.5) vehiculo.quieto = 0;
    if (culpable && zonaPeatones.de(culpable.X, culpable.Y, 2).includes(culpable) && vehiculo.quieto > 2) vehiculo.pideT = 6;
    vehiculo.pide = (vehiculo.pideT = Math.max(0, (vehiculo.pideT || 0) - segundos)) > 0;
    if (vehiculo.quieto > 90) vehiculo.fade = 0.99; // si aun así quedó trabado, termina el viaje sin atravesar a nadie
  }
  function conduce(vehiculo, segundos) {
    const curva = vehiculo.tr,
      autosCerca = zonaVehiculos.de(vehiculo.b.x, vehiculo.b.y, 64),
      deseada = vehiculo === hoverP ? 0 : vehiculo.car ? 6.6 : 5.8;
    const marcha = { tope: Math.min(deseada, Math.sqrt(2 * 1.6 * Math.max(0, curva.L - vehiculo.s)) + 0.35), culpable: null };
    frenaEnCurvas(marcha, vehiculo);
    pideEsquina(marcha, vehiculo, autosCerca, segundos);
    cedeA(vehiculo, autosCerca, 0.3, (d, w) => frenaPor(marcha, d - 0.9, w));
    cedeA(vehiculo, zonaAutos.de(vehiculo.b.x, vehiculo.b.y, 36), 0.05, (d, w) => frenaPor(marcha, d - 0.4, w));
    cedeA(vehiculo, zonaPeatones.de(vehiculo.b.x, vehiculo.b.y, 36), 0.35, (d, w) => frenaPor(marcha, d - 0.5, w));
    cedeElPaso(marcha, vehiculo, autosCerca);
    olvidaTraba(vehiculo);
    vehiculo.por = marcha.culpable = vehiculo.tope && !(vehiculo.sp > 0.3) ? vehiculo.tope : marcha.culpable;
    mueveVelocidad(vehiculo, marcha, segundos);
  }
  function ordenaCocheras() {
    // el auto que quedó sin quien lo maneje o sin el lugar que había pedido
    const andanteDe = new Map();
    for (const andante of walkers) if (!andanteDe.has(andante.id)) andanteDe.set(andante.id, andante);
    for (const casa in garage) {
      const coche = garage[casa],
        andante = andanteDe.get(coche.on != null ? coche.on : coche.by),
        z = coche.res && andanteDe.get(coche.pide);
      if (coche.res && !(z && z.car && z.path)) coche.res = null;
      if (
        coche.on != null
          ? !(andante && andante.car && andante.path)
          : coche.at !== casa && !(z && z.car && z.path) && (!andante || andante.p.h !== casa || andante.at === casa)
      )
        garage[casa] = { at: casa };
    }
  }
  function traffic(segundos) {
    // cada conductor mira por dónde va a pasar su auto: frena por lo que está ahí y le da el paso a quien ya viene por su calle
    const todos = walkers.filter(o => o.car && o.path).concat(trucks.filter(o => o.path));
    anotaLaCalle();
    anotaVehiculos(todos);
    sueltaEsquinas();
    for (const vehiculo of todos) if (vehiculo.hold) saleALaCalle(vehiculo, segundos);
    destraba(segundos);
    for (const vehiculo of vehiculos) conduce(vehiculo, segundos);
    ordenaCocheras();
  }
  const largoDe = puntos => {
    let largo = 0;
    for (let i = 1; i < puntos.length; i++) largo += Math.hypot(puntos[i][0] - puntos[i - 1][0], puntos[i][1] - puntos[i - 1][1]);
    return largo;
  };
  function porVereda(path, id) {
    const corre = (((id * 7) % 5) - 2) * 0.24,
      porUnLado = traza(path, 0, 1, corre),
      porOtro = traza(path, 0, -1, corre);
    return Math.abs(porUnLado.L - porOtro.L) < 1 ? (id % 2 ? porUnLado : porOtro) : porUnLado.L < porOtro.L ? porUnLado : porOtro;
  } // por la vereda que le quede mejor
  function parte(andante, path, curva) {
    const [enX, enY] = puntoEn(curva, 0);
    Object.assign(andante, {
      path,
      tr: curva,
      s: 0,
      X: enX,
      Y: enY,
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
  function vaHacia(andante, destino) {
    // sale caminando o, si queda lejos y el auto está ahí, manejando
    andante.car = null;
    andante.hold = 0;
    let recorrido = null;
    if (andante.p) {
      const path = route(andante.at, destino),
        largo = largoDe(path),
        casa = andante.p.h,
        coche = garage[casa] || (garage[casa] = { at: casa }),
        z = destino === casa ? null : hueco(destino, casa);
      if (
        andante.p.age >= 18 &&
        coche.on == null &&
        !coche.res &&
        coche.at === andante.at &&
        W.a[casa] &&
        Motor.autoAnda(W.a[casa]) &&
        (largo > 7 || (coche.at !== casa && coche.by === andante.id)) &&
        (z || destino === casa)
      ) {
        recorrido = viaje(andante.at, destino, casa, z);
        if (recorrido) {
          andante.car = colorDeAuto(casa);
          andante.hold = 0.01;
          coche.res = z || { v: 9 };
          coche.pide = andante.id;
        }
      }
      if (!recorrido) {
        parte(andante, path, porVereda(path, andante.id));
        andante.hold = 0.01;
        andante.fila = 0.01;
      }
    } else {
      recorrido = viaje(andante.at, destino);
      andante.to = destino;
      if (!andante.bus) [andante.tipo, andante.carga] = flete(andante);
      andante.hold = 0.01;
    }
    if (recorrido) parte(andante, recorrido.path, traza(recorrido.path, 1, 1, 0, recorrido.ini, recorrido.fin));
    andante.to = destino;
  }
  const busy = () => !still && (walkers.some(o => o.err && o.err.s) || trucks.some(o => o.s)); // en pausa, quien salió por la última transacción termina su viaje
  const viene = (cuerpo, cuerpoHoy) =>
      zonaVehiculos
        .de(cuerpo.x, cuerpo.y, 19)
        .some(
          vehiculo =>
            cercaDe(vehiculo.b, cuerpo, 16) &&
            vehiculo.fu.some(
              tramoFut => tramoFut.d <= vehiculo.sp * 1.3 + (vehiculo.pide ? 7 : 0.3) && seTocan(tramoFut.b, cuerpo, 0.55)
            ) &&
            !(
              cuerpoHoy &&
              vehiculo.fu.some(
                tramoFut => tramoFut.d <= vehiculo.sp * 1.3 + (vehiculo.pide ? 7 : 0.3) && seTocan(tramoFut.b, cuerpoHoy, 0.5)
              )
            )
        ),
    seAleja = (cosa, paso, antes) => (cosa.x - paso.x) ** 2 + (cosa.y - paso.y) ** 2 > (cosa.x - antes.x) ** 2 + (cosa.y - antes.y) ** 2,
    chocaria = (cosa, paso, antes) => seTocan(cosa, paso, 0.03) && !(seTocan(cosa, antes, 0.03) && seAleja(cosa, paso, antes)),
    ocupa = (andante, paso, antes) =>
      zonaVehiculos.de(paso.x, paso.y, 17).some(w => chocaria(w.b, paso, antes)) ||
      zonaAutos.de(paso.x, paso.y, 12).some(w => chocaria(w.b, paso, antes)) ||
      ((andante.clav || 0) < 20 && (andante.ced || []).some(w => chocaria(w.b, paso, antes))),
    encima = cuerpo =>
      zonaVehiculos.de(cuerpo.x, cuerpo.y, 17).some(w => seTocan(w.b, cuerpo, -0.1)) ||
      zonaAutos.de(cuerpo.x, cuerpo.y, 12).some(w => seTocan(w.b, cuerpo, -0.1)); // pega: ese paso lo haría tocar a otro, salvo que se esté apartando
  const bordea = (andante, intento) => {
    const toca = cosa => seTocan(cosa.b, intento.b, 0.03),
      estorbo = zonaVehiculos.de(intento.b.x, intento.b.y, 17).find(toca) || zonaAutos.de(intento.b.x, intento.b.y, 12).find(toca);
    if (!estorbo) return 1;
    const ladoX = -Math.sin(andante.r),
      ladoY = Math.cos(andante.r),
      cuanto = (estorbo.b.x - andante.X) * ladoX + (estorbo.b.y - andante.Y) * ladoY;
    return cuanto > 0 ? -1 : 1;
  }; // por el lado en que el auto termina antes
  const llega = viajero => {
    if (viajero.p && viajero.car) [viajero.X, viajero.Y] = aMetros(...PLACES[viajero.to].acc[0]);
    viajero.path = null;
    viajero.at = viajero.to;
    return true;
  };
  let fijosGuardados = null;
  const fijos = () => {
    const cuantos = LAMPS.length + TREES.length;
    if (
      !fijosGuardados ||
      fijosGuardados.n !== cuantos ||
      ((time - fijosGuardados.t > 3 || time < fijosGuardados.t) &&
        ((fijosGuardados.t = time), fijosGuardados.k !== Object.keys(PLACES).length))
    )
      fijosGuardados = {
        n: cuantos,
        t: time,
        k: Object.keys(PLACES).length,
        ed: Object.entries(PLACES)
          .filter(([id, b]) => id !== 'plaza' && b.w)
          .map(([id, edificio]) => {
            const marcoLugar = MARCOS[id];
            return {
              id,
              b: {
                x: marcoLugar.X * POR_CASILLA,
                y: marcoLugar.Y * POR_CASILLA,
                c: marcoLugar.c,
                s: marcoLugar.s,
                L: (edificio.w * POR_CASILLA) / 2,
                A: (edificio.d * POR_CASILLA) / 2
              }
            };
          }),
        ar: TREES.concat(LAMPS).map(t => aMetros(t[0], t[1]))
      };
    if (!fijosGuardados.ze) {
      fijosGuardados.ze = zonas(32);
      fijosGuardados.za = zonas();
      fijosGuardados.rm = 0;
      for (const edificio of fijosGuardados.ed) {
        fijosGuardados.ze.pon(edificio, edificio.b.x, edificio.b.y);
        fijosGuardados.rm = Math.max(fijosGuardados.rm, Math.hypot(edificio.b.L, edificio.b.A));
      }
      for (const arbol of fijosGuardados.ar) fijosGuardados.za.pon(arbol, arbol[0], arbol[1]);
    }
    return fijosGuardados;
  }; // lo que no se mueve: edificios, árboles y faroles
  const MIRADAS = [0.35, 0.7, 1.05, 1.4, 1.8, 2.2, 2.7, 3.3],
    AIRE = 0.78; // cuándo mira, en segundos, y cuánto lugar deja entre su centro y el del otro
  const estaCerca = (andante, x, y, radio) => Math.abs(x - andante.X) < radio && Math.abs(y - andante.Y) < radio;
  function miraLoFijo(andante, inmoviles) {
    // lo fijo se vuelve a mirar cada tres metros
    const tocaMirar =
      !andante.ced || andante.cF !== inmoviles || andante.cT !== andante.tr || !estaCerca(andante, andante.cX, andante.cY, 3);
    if (!tocaMirar) return;
    andante.cF = inmoviles;
    andante.cT = andante.tr;
    andante.cX = andante.X;
    andante.cY = andante.Y;
    andante.ced = inmoviles.ze
      .de(andante.X, andante.Y, 10.6 + inmoviles.rm)
      .filter(
        edificio =>
          edificio.id !== andante.at &&
          edificio.id !== andante.to &&
          estaCerca(andante, edificio.b.x, edificio.b.y, 10.5 + Math.hypot(edificio.b.L, edificio.b.A))
      );
    andante.arb = inmoviles.za.de(andante.X, andante.Y, 10.1).filter(t => estaCerca(andante, t[0], t[1], 10));
  }
  function juntaGente(andante) {
    andante.jun = [];
    for (const lista of [zonaPeatones.de(andante.X, andante.Y, 9), zonaParados.de(andante.X, andante.Y, 8)])
      for (const otro of lista)
        if (otro !== andante && Math.abs(otro.X - andante.X) < 7 && Math.abs(otro.Y - andante.Y) < 7) andante.jun.push(otro);
  }
  function solidosCerca(andante, autos) {
    // autos y edificios, cada uno con cuánto aire se le deja
    return autos
      .concat(andante.ced.filter(w => estaCerca(andante, w.b.x, w.b.y, 7.5 + Math.hypot(w.b.L, w.b.A))).map(w => [w.b, 0.3]))
      .map(([cuerpo, margen]) => {
        const difX = andante.X - cuerpo.x,
          difY = andante.Y - cuerpo.y;
        return [
          cuerpo,
          margen,
          Math.abs(difX * cuerpo.c + difY * cuerpo.s) < cuerpo.L + 0.34 && Math.abs(difY * cuerpo.c - difX * cuerpo.s) < cuerpo.A + 0.34
            ? 0.275
            : 0.32
        ];
      });
  }
  function corridosAProbar(andante, hayAutos) {
    const corridos = [0, andante.lt, andante.mt];
    const afinado = (andante.clav || 0) > 1.5;
    for (let corrido = afinado ? 0.2 : 0.35; corrido < (hayAutos ? 6.4 : 1.6); corrido += afinado ? 0.2 : corrido < 1.5 ? 0.35 : 0.6)
      corridos.push(corrido, -corrido);
    return corridos;
  }
  function puntoDelCamino(andante, distancia) {
    // dónde queda y hacia dónde es el costado, a esa distancia de su recorrido
    if (distancia > andante.tr.L + 0.3) return null;
    const aqui = puntoEn(andante.tr, distancia),
      z = puntoEn(andante.tr, distancia + 0.4),
      modulo = Math.hypot(z[0] - aqui[0], z[1] - aqui[1]) || 1;
    return [aqui[0], aqui[1], -(z[1] - aqui[1]) / modulo, (z[0] - aqui[0]) / modulo];
  }
  function sumaSalidaTapada(x, mejor, corrido, masAdelante, solidos) {
    for (const lugar of masAdelante)
      if (lugar && x < mejor) {
        const enX = lugar[0] + lugar[2] * corrido,
          enY = lugar[1] + lugar[3] * corrido;
        for (const [cuerpo] of solidos) {
          const difX = enX - cuerpo.x,
            difY = enY - cuerpo.y;
          if (
            Math.abs(difX * cuerpo.c + difY * cuerpo.s) < cuerpo.L + 0.27 &&
            Math.abs(difY * cuerpo.c - difX * cuerpo.s) < cuerpo.A + 0.27
          ) {
            x += 2.2;
            break;
          }
        }
      }
    return x;
  }
  function tocaSolido(enX, enY, i, solidos) {
    for (const [cuerpo, margen, margenYa] of solidos) {
      const difX = enX - cuerpo.x,
        difY = enY - cuerpo.y,
        holgura = i < 3 ? margenYa : margen;
      /* margenYa: si ya está pegado, puede despegarse */ if (
        Math.abs(difX * cuerpo.c + difY * cuerpo.s) < cuerpo.L + holgura &&
        Math.abs(difY * cuerpo.c - difX * cuerpo.s) < cuerpo.A + holgura
      )
        return true;
    }
    return false;
  }
  function sumaTropiezos(x, mejor, corrido, prueba) {
    // cuánto molesta ese corrido en cada momento que mira
    const { andante, velocidad, lugares, solidos, arboles, gente } = prueba;
    let cortado = false;
    for (let i = 0; i < MIRADAS.length && x < mejor; i++) {
      const lugar = lugares[i];
      if (!lugar) break;
      const momento = MIRADAS[i],
        peso = 1 - momento / 4.4,
        corrida = andante.lt + Math.max(-velocidad * 0.5 * momento, Math.min(velocidad * 0.5 * momento, corrido - andante.lt)),
        enX = lugar[0] + lugar[2] * corrida,
        enY = lugar[1] + lugar[3] * corrida;
      if (!cortado) cortado = tocaSolido(enX, enY, i, solidos);
      if (cortado) x += 2.6 * peso;
      /* algo sólido le corta el paso: de ahí en más ese camino no sirve */ for (const arbol of arboles)
        if ((arbol[0] - enX) ** 2 + (arbol[1] - enY) ** 2 < 0.3) x += 1.6 * peso;
      for (const otro of gente) {
        const distancia = Math.hypot(otro[0] + otro[2] * momento - enX, otro[1] + otro[3] * momento - enY);
        if (distancia < AIRE) x += ((AIRE - distancia) / AIRE) * 5 * peso;
      }
    }
    return x;
  }
  function eligeCorrido(andante, velocidad, autos, solidos, arboles, gente) {
    const corridos = corridosAProbar(andante, autos.length);
    let mejor = 1e9,
      mejorCorrido = 0,
      mejorPaso = 1;
    const maximo = 0.5 + (andante.tr.L - andante.s) * 0.6;
    const frena =
      (andante.clav || 0) < 6 &&
      zonaVehiculos.de(andante.X, andante.Y, 13).some(w => w.sp < 0.3 && !(w.quieto > 3) && estaCerca(andante, w.b.x, w.b.y, 10));
    for (const freno of autos.length ? [1, 0.6, 0.2, 0] : [1, 0.6, 0.2]) {
      const lugares = MIRADAS.map(t => puntoDelCamino(andante, andante.s + velocidad * freno * t)),
        masAdelante =
          autos.length && freno < 1 ? [0.9, 1.8, 2.7].map(e => puntoDelCamino(andante, andante.s + velocidad * freno * 3.3 + e)) : [], // masAdelante: si va despacio, que igual le quede salida adelante
        prueba = { andante, velocidad, lugares, solidos, arboles, gente };
      for (const corrido of corridos) {
        if ((corrido !== andante.lt && Math.abs(corrido) > maximo) || (!freno && !frena && Math.abs(corrido - andante.lt) < 0.1)) continue;
        let x =
          Math.abs(corrido) * 0.22 +
          Math.abs(corrido - andante.lt) * 0.1 +
          Math.abs(corrido - andante.mt) * 0.14 +
          (freno ? 1 - freno : 1.6) * 1.7 -
          corrido * 0.03;
        x = sumaSalidaTapada(x, mejor, corrido, masAdelante, solidos);
        x = sumaTropiezos(x, mejor, corrido, prueba);
        if (x < mejor) {
          mejor = x;
          mejorCorrido = corrido;
          mejorPaso = freno;
        }
      }
    }
    andante.mt = mejorCorrido;
    andante.mk = mejorPaso;
  }
  function buscaPaso(andante, velocidad) {
    // elige por dónde seguir: prueba correrse a un lado, al otro o aflojar el paso, y se queda con lo que menos molesta en los próximos tres segundos
    const inmoviles = fijos(),
      autos = [...zonaAutos.de(andante.X, andante.Y, 11), ...zonaVehiculos.de(andante.X, andante.Y, 13).filter(w => w.sp < 0.3)]
        .filter(w => estaCerca(andante, w.b.x, w.b.y, 10))
        .map(w => [w.b, 0.42]);
    miraLoFijo(andante, inmoviles);
    juntaGente(andante);
    const solidos = solidosCerca(andante, autos),
      arboles = andante.arb.filter(t => estaCerca(andante, t[0], t[1], 7)),
      gente = andante.jun.map(w => (w.path ? [w.X, w.Y, w.vx || 0, w.vy || 0] : [w.X, w.Y, 0, 0]));
    if (!solidos.length && !gente.length && !arboles.length) {
      andante.mt = 0;
      andante.mk = 1;
      return;
    }
    eligeCorrido(andante, velocidad, autos, solidos, arboles, gente);
  }
  function saleDeLaPuerta(andante, segundos) {
    // de una puerta sale de a uno
    const [x, y] = puntoEn(andante.tr, 0);
    const cuerpo = cajaPie(x, y);
    if (
      zonaVehiculos
        .de(cuerpo.x, cuerpo.y, 20)
        .some(otro => seTocan(otro.b, cuerpo, 0.4) || otro.fu.some(f => f.d < 6 && seTocan(f.b, cuerpo, 0.3)))
    )
      return;
    const junto = otro => otro !== andante && Math.hypot(otro.X - x, otro.Y - y) < (otro.path && otro.tr && andante.fila < 6 ? 2.6 : 0.7);
    if ((andante.fila += segundos) < 14 && (zonaPeatones.de(x, y, 5).some(junto) || zonaParados.de(x, y, 4).some(junto))) return;
    andante.fila = 0;
    andante.hold = 0;
    andante.b = cajaPie(andante.X, andante.Y);
    peatones.push(andante);
    zonaPeatones.pon(andante, andante.X, andante.Y);
  }
  function esperaParaSalir(andante) {
    // si esperó demasiado deja el viaje; devuelve true cuando lo da por llegado
    if (andante.hold > 25) {
      andante.hold = 0;
      andante.car = null;
      andante.path = null;
      if (andante.p) {
        const coche = garage[andante.p.h];
        if (coche) coche.res = null;
        andante.wait = 6;
        return false;
      }
      return true;
    }
    return false;
  }
  function desvanece(andante, segundos) {
    andante.fade -= segundos * 1.6;
    if (andante.fade > 0) return false;
    andante.fade = 1;
    return llega(andante);
  }
  function avanzaVehiculo(andante, metros) {
    const avance = Math.min(andante.tr.L, andante.s + metros),
      cuerpo = cajaDeAuto(andante, avance),
      antes = andante.b || cuerpo,
      mal = otro => otro !== andante && chocaria(otro.b, cuerpo, antes) && !seTocan(antes, otro.b, -0.1);
    const traba =
      zonaVehiculos.de(cuerpo.x, cuerpo.y, 17).find(mal) ||
      zonaPeatones.de(cuerpo.x, cuerpo.y, 10).find(mal) ||
      zonaAutos.de(cuerpo.x, cuerpo.y, 12).find(w => !(andante.p && w.h === andante.p.h) && mal(w));
    if (traba) {
      andante.sp = 0;
      andante.tope = traba;
      return false;
    }
    if (Math.abs(metros) > 1e-4) andante.tope = null;
    andante.s = Math.max(0, avance);
    andante.b = cuerpo;
    andante.X = cuerpo.x;
    andante.Y = cuerpo.y;
    andante.r = cuerpo.r;
    andante.pos = plano(cuerpo.x / POR_CASILLA, cuerpo.y / POR_CASILLA);
    return avance >= andante.tr.L - 0.05 ? llega(andante) : false;
  }
  function pruebaPaso(andante, avance, corrido) {
    // cómo quedaría a pie en esa distancia de su recorrido y corrido ese tanto al costado
    const aqui = puntoEn(andante.tr, avance),
      z = puntoEn(andante.tr, avance + 0.4),
      modulo = Math.hypot(z[0] - aqui[0], z[1] - aqui[1]) || 1,
      rumbo = [(z[0] - aqui[0]) / modulo, (z[1] - aqui[1]) / modulo];
    return {
      s: avance,
      lt: corrido,
      r: Math.atan2(rumbo[1], rumbo[0]),
      b: cajaPie(aqui[0] - rumbo[1] * corrido, aqui[1] + rumbo[0] * corrido)
    };
  }
  function mueveA(andante, intento, segundos) {
    const mezcla = Math.min(1, segundos * 6);
    andante.vx += ((intento.b.x - andante.X) / Math.max(segundos, 1e-4) - andante.vx) * mezcla;
    andante.vy += ((intento.b.y - andante.Y) / Math.max(segundos, 1e-4) - andante.vy) * mezcla;
    andante.s = intento.s;
    andante.lt = intento.lt;
    andante.r = intento.r;
    andante.X = intento.b.x;
    andante.Y = intento.b.y;
    andante.b = intento.b;
    andante.pos = plano(intento.b.x / POR_CASILLA, intento.b.y / POR_CASILLA);
  }
  function aireHasta(cuerpo, zonaAuto) {
    // cuánto le falta a ese cuerpo para tocar por donde va a pasar el auto
    return Math.min(
      ...zonaAuto.map(z => {
        const x = cuerpo.x - z.x,
          y = cuerpo.y - z.y,
          largoLibre = Math.abs(x * z.c + y * z.s) - z.L,
          anchoLibre = Math.abs(y * z.c - x * z.s) - z.A;
        return largoLibre > 0 && anchoLibre > 0 ? Math.hypot(largoLibre, anchoLibre) : Math.max(largoLibre, anchoLibre);
      })
    );
  }
  function caminoLibre(andante, adelante, alCostado, cuerpoAhora) {
    const modulo = Math.hypot(adelante, alCostado);
    for (let i = 0.3; i < modulo + 0.3; i += 0.3) {
      const parte = Math.min(1, i / modulo);
      if (ocupa(andante, pruebaPaso(andante, andante.s + adelante * parte, andante.lt + alCostado * parte).b, cuerpoAhora)) return false;
    }
    return true;
  }
  function buscaRefugio(andante, zonaAuto, cuerpoAhora) {
    // busca el lugar libre más cercano; sigue con el que ya había elegido si todavía sirve
    const aire = cuerpo => aireHasta(cuerpo, zonaAuto),
      libre = (adelante, alCostado) => caminoLibre(andante, adelante, alCostado, cuerpoAhora);
    let meta = andante.va;
    if (
      meta &&
      (Math.hypot(meta[0] - andante.s, meta[1] - andante.lt) < 0.05 ||
        aire(pruebaPaso(andante, meta[0], meta[1]).b) < 0.8 ||
        !libre(meta[0] - andante.s, meta[1] - andante.lt))
    )
      meta = null;
    for (let radio = 0.4; !meta && radio <= 6; radio += 0.4) {
      let mejorAire = 0.8;
      for (let i = 0; i < 12; i++) {
        const adelante = radio * Math.cos((i * Math.PI) / 6),
          alCostado = radio * Math.sin((i * Math.PI) / 6);
        if (andante.s + adelante < 0 || andante.s + adelante > andante.tr.L || Math.abs(andante.lt + alCostado) > 7) continue;
        const espacio = aire(pruebaPaso(andante, andante.s + adelante, andante.lt + alCostado).b);
        if (espacio >= mejorAire && libre(adelante, alCostado)) {
          meta = [andante.s + adelante, andante.lt + alCostado];
          mejorAire = espacio + 1e-6;
        }
      }
    }
    return meta;
  }
  function seCorreDelAuto(andante, metros, segundos, cuerpoAhora, pidenPaso) {
    // hay un auto frenado esperando: se corre de por donde va a pasar. Devuelve true si dio ese paso
    const zonaAuto = pidenPaso.flatMap(w => [w.b, ...w.fu.filter(f => f.d < 7.3).map(f => f.b)]),
      aireAhora = aireHasta(cuerpoAhora, zonaAuto);
    if (!(aireAhora < 0.78)) return false;
    const meta = buscaRefugio(andante, zonaAuto, cuerpoAhora);
    andante.va = meta;
    if (!meta) return false;
    const adelante = meta[0] - andante.s,
      alCostado = meta[1] - andante.lt,
      modulo = Math.hypot(adelante, alCostado),
      parte = Math.min(1, metros / modulo);
    mueveA(andante, pruebaPaso(andante, andante.s + adelante * parte, andante.lt + alCostado * parte), segundos);
    return true;
  }
  function cuentaAtasco(andante, segundos) {
    // clav: hace cuánto que no avanza; a los veinte segundos se abre paso
    if (andante.cl && Math.hypot(andante.X - andante.cl[0], andante.Y - andante.cl[1]) < 0.5) andante.clav += segundos;
    else if (!andante.cl || andante.clav < 20 || Math.hypot(andante.X - andante.cl[0], andante.Y - andante.cl[1]) > 2) {
      andante.cl = [andante.X, andante.Y];
      andante.clav = 0;
    }
  }
  function piensaElPaso(andante, metros, segundos) {
    const velocidad = metros / Math.max(segundos, 1e-4);
    if ((andante.piensa = (andante.piensa || 0) - segundos) <= 0) {
      andante.piensa = 0.22 + (andante.id % 5) * 0.012;
      buscaPaso(andante, velocidad);
    }
    andante.kk =
      (andante.kk === undefined ? 1 : andante.kk) + (andante.mk - (andante.kk === undefined ? 1 : andante.kk)) * Math.min(1, segundos * 4);
  }
  function esquivaPersona(andante, metros, segundos, alCostado, paso) {
    // alguien en el camino: se corre al costado sin avanzar
    const { choca, cuerpoAhora } = paso;
    andante.topa = (andante.topa || 0) + segundos;
    andante.piensa = Math.min(andante.piensa, 0.05);
    if (andante.tr.L - andante.s < 1.2) return llega(andante);
    const z = [
      pruebaPaso(andante, andante.s, andante.lt + alCostado),
      pruebaPaso(andante, andante.s, andante.lt - metros * 0.5),
      pruebaPaso(andante, andante.s, andante.lt + metros * 0.5)
    ].find(z => z.lt !== andante.lt && !choca(z.b) && !ocupa(andante, z.b, cuerpoAhora));
    if (z && !viene(z.b, cuerpoAhora)) mueveA(andante, z, segundos);
    return false;
  }
  function bordeaEstorbo(andante, metros, segundos, intento, paso) {
    // quedó contra algo que no vio venir: da el paso al costado que ya eligió, y si no puede lo bordea pegado
    const { choca, cuerpoAhora } = paso;
    if (andante.piensa > 0.06) andante.piensa = 0.06;
    const falta = andante.mt - andante.lt;
    if (Math.abs(falta) > 0.04) {
      const corrido = andante.lt + Math.sign(falta) * Math.min(metros * 0.85, Math.abs(falta));
      for (const z of [
        pruebaPaso(andante, Math.min(andante.tr.L, andante.s + metros * 0.5), corrido),
        pruebaPaso(andante, andante.s, corrido)
      ])
        if (
          !ocupa(andante, z.b, cuerpoAhora) &&
          !choca(z.b) &&
          !zonaVehiculos
            .de(z.b.x, z.b.y, 24)
            .some(otro => otro.sp > 0.4 && otro.fu.some(f => f.d < otro.sp * 1.3 + 0.3 && seTocan(f.b, z.b, 0.3)))
        ) {
          mueveA(andante, z, segundos);
          return;
        }
    }
    if (
      (andante.cede += segundos) > 0.3 &&
      !zonaVehiculos.de(intento.b.x, intento.b.y, 14).some(w => !(w.quieto > 6) && chocaria(w.b, intento.b, cuerpoAhora))
    ) {
      if (!andante.lad) andante.lad = bordea(andante, intento);
      const z = pruebaPaso(andante, andante.s, andante.lt + andante.lad * metros);
      if (ocupa(andante, z.b, cuerpoAhora) || Math.abs(z.lt) > 7) andante.lad = -andante.lad;
      else mueveA(andante, z, segundos);
    }
  }
  function daUnPaso(andante, metros, segundos) {
    // el paso de quien va a pie
    const cuerpoAhora = cajaPie(andante.X, andante.Y),
      encimado = encima(cuerpoAhora);
    const pidenPaso = zonaVehiculos.de(cuerpoAhora.x, cuerpoAhora.y, 23).filter(w => w.pide && cercaDe(w.b, cuerpoAhora, 20));
    if (pidenPaso.length && !encimado && seCorreDelAuto(andante, metros, segundos, cuerpoAhora, pidenPaso)) return false;
    cuentaAtasco(andante, segundos);
    piensaElPaso(andante, metros, segundos);
    const alCostado = Math.max(-metros * 0.5, Math.min(metros * 0.5, andante.mt - andante.lt)),
      adelante = andante.kk * Math.sqrt(metros * metros - alCostado * alCostado),
      afl = andante.topa > 6 ? 0.2 : andante.topa > 2.5 ? 0.36 : 0.5,
      choca = cuerpo =>
        encimado
          ? null
          : (andante.jun || []).find(cerca => {
              if (!cerca.path && !(cerca.stay > 0)) return false;
              const distancia = Math.hypot(cerca.X - cuerpo.x, cerca.Y - cuerpo.y);
              return distancia < afl && distancia < Math.hypot(cerca.X - cuerpoAhora.x, cerca.Y - cuerpoAhora.y) - 1e-6;
            }),
      paso = { choca, cuerpoAhora };
    const intento = pruebaPaso(andante, Math.min(andante.tr.L, andante.s + adelante), andante.lt + alCostado);
    if (choca(intento.b)) return esquivaPersona(andante, metros, segundos, alCostado, paso);
    andante.topa = Math.max(0, (andante.topa || 0) - segundos);
    if (!encimado && ocupa(andante, intento.b, cuerpoAhora)) {
      bordeaEstorbo(andante, metros, segundos, intento, paso);
      return false;
    }
    if (!encimado && viene(intento.b, cuerpoAhora) && (andante.esp += segundos) < (pidenPaso.length ? 20 : andante.to === 'igl' ? 4 : 12))
      return false;
    if (andante.esp && !viene(intento.b, null)) andante.esp = 0;
    andante.cede = Math.max(0, andante.cede - segundos * 0.5);
    if (!andante.cede) andante.lad = 0;
    mueveA(andante, intento, segundos);
    return intento.s >= andante.tr.L - 0.02 ? llega(andante) : false;
  }
  function avanza(andante, metros, segundos) {
    // un paso de esos metros, solo si el lugar está libre; devuelve true cuando llegó
    if (andante.fila) {
      saleDeLaPuerta(andante, segundos);
      return false;
    }
    if (andante.hold) return esperaParaSalir(andante);
    if (andante.fade < 1) return desvanece(andante, segundos);
    if (!andante.p || andante.car) return avanzaVehiculo(andante, metros);
    return daUnPaso(andante, metros, segundos);
  }
  const CLOTH = ['#d8402c', '#257de0', '#f2a600', '#6a4ce2', '#00a888', '#e24d8b', '#f4f1e8', '#24454b', '#f47230', '#8c5a2b'];
  const naceAndante = persona => ({
    id: persona.id,
    p: persona,
    at: persona.h,
    wait: Math.random() * 9,
    pos: null,
    c: CLOTH[(persona.id * 7 + 3) % 10]
  });
  function people() {
    walkers = W.p.map(naceAndante);
    garage = {};
    cruces = {};
    vehiculos = [];
    peatones = [];
    estacionados = [];
  }
  function census() {
    // altas, bajas y mudanzas: cada caminante sigue a su persona por id
    const porId = new Map(W.p.map(p => [p.id, p]));
    if (walkers.length === porId.size && walkers.every(o => porId.get(o.id) === o.p)) return;
    const yaEstan = new Set();
    walkers = walkers.filter(andante => {
      const persona = porId.get(andante.id);
      if (!persona) return false;
      andante.p = persona;
      yaEstan.add(andante.id);
      return true;
    });
    for (const persona of W.p) if (!yaEstan.has(persona.id)) walkers.push(naceAndante(persona));
  }
  let hora = 12; // el reloj del pueblo, de 0 a 24
  const turno = (andante, lista, corre = 0) => lista[(andante.id + W.day + corre) % lista.length]; // cada uno va alternando sus lugares de siempre, de un día para el otro
  const duenoL = id => (typeof id === 'string' && W && W.sed && W.sed[id]) || id,
    suLocal = (andante, id) => {
      if (!W.sed || typeof id !== 'string') return id;
      if (W.a[id] && W.a[id].lug) return W.a[id].lug;
      if (!Motor.BARRIAL[id] && !Motor.PUBLICO[id]) return id;
      const persona = andante.p;
      return persona.job && (persona.job === 'gob' ? Motor.place(persona) : persona.job) === id
        ? Motor.puesto(W, persona)
        : Motor.localDe(W, id, persona.h);
    }; // de quién es un lugar de barrio, y a cuál de los lugares de un rubro va cada uno: donde trabaja, o el que le queda cerca de la casa
  let APODO = [],
    negociosVistos = null;
  function apoda() {
    for (const id of APODO) delete PLACES[id];
    APODO = [];
    negociosVistos = (W && W.neg) || null;
    for (const id of negociosVistos || []) {
      const edificio = PLACES[W.a[id].lug];
      if (edificio) {
        Object.defineProperty(PLACES, id, { value: edificio, configurable: true });
        APODO.push(id);
      }
    }
  } // un negocio de barrio se encuentra también por su nombre de cuenta: es el mismo lugar que su lote, y no se cuenta dos veces al recorrer el mapa
  function proximoLugar(andante) {
    // lo mismo que en las cuentas: donde la ley manda cerrar no va nadie, y los proyectos de cada uno se ven en la calle
    const persona = andante.p,
      home = persona.h,
      z = rumbo(andante),
      dueño = duenoL(z),
      elegido = z !== home && W.a[dueño] && Motor.cerrado(W, dueño) ? home : z,
      fecha = Motor.calW(W, Math.max(1, W.day)),
      ahora = hora,
      esEntre = (x, y) => ahora >= x + ((andante.id * 7) % 17) * 0.11 && ahora < y + ((andante.id * 5) % 13) * 0.13;
    if (elegido !== home && elegido !== 'plaza') return elegido;
    if (persona.sick || persona.age < 14 || andante.err || andante.bag || (persona.tx && persona.tx.at) || persona.job === 'igl')
      return elegido;
    const ultimaLey = W.acts && W.acts[0];
    if (
      ultimaLey &&
      ultimaLey.on &&
      W.day - ultimaLey.d <= 1 &&
      persona.age > 17 &&
      andante.id % 5 === W.day % 5 &&
      esEntre(9, 18.5) &&
      PLACES.cong
    )
      return 'cong'; // cuando se sanciona una ley, parte del pueblo va a escuchar
    if (!fecha.hab || !persona.pl || elegido !== home) return elegido;
    if (persona.pl.k === 'estudiar' && !fecha.rec && persona.age > 17 && esEntre(18.4, 20.8)) return 'esc';
    const empresa = persona.pl.e;
    if (
      persona.pl.k === 'trabajo' &&
      W.a[empresa] &&
      W.a[empresa].op > 0 &&
      PLACES[empresa] &&
      !Motor.cerrado(W, empresa) &&
      esEntre(16.2, 17.2)
    )
      return empresa;
    return elegido;
  }
  const MISA = 11; // los domingos y las fiestas de guardar a las once, y dura una hora
  const deFamilia = () => W.r.fie > 0 && Motor.fiestaDe(W.day).some(f => f === 'nav' || f === 'pas' || f === 'ano');
  let anfitriones = {};
  function anfitrion(casa) {
    // en las fiestas grandes los parientes comen juntos: recibe siempre la misma casa
    if (anfitriones.d !== W.day) anfitriones = { d: W.day };
    if (anfitriones[casa]) return anfitriones[casa];
    anfitriones[casa] = casa;
    const mayor = Motor.quienesAyudan(W, casa)
      .filter(z => z.kin && z.h < casa && PLACES[z.h] && W.a[z.h].np && !W.p.some(p => p.h === z.h && p.away))
      .map(z => z.h)
      .sort()
      .find(z => anfitrion(z) === z);
    return (anfitriones[casa] = mayor || casa);
  }
  const ritmo = andante => 0.93 + ((andante.id * 13) % 8) * 0.02; // cada uno tiene su paso
  let trechoDeHoy = {};
  const TRECHO0 = 19;
  function trecho() {
    // cuánto más lejos queda el trabajo que en el pueblo del comienzo: la mitad de la gente camina por lo menos eso. Se mira una vez por día
    if (!W) return 1;
    const clave = W.day + '|' + W.p.length;
    if (trechoDeHoy.k === clave) return trechoDeHoy.v;
    const distancias = [];
    for (const persona of W.p) {
      if (!persona.job || persona.away) continue;
      const casa = PLACES[persona.h],
        trabajo = PLACES[lugarReal(Motor.puesto(W, persona))];
      if (casa && trabajo && casa !== trabajo)
        distancias.push(
          Math.abs(casa.x + casa.w / 2 - trabajo.x - trabajo.w / 2) + Math.abs(casa.y + casa.d / 2 - trabajo.y - trabajo.d / 2)
        );
    }
    distancias.sort((x, y) => x - y);
    trechoDeHoy = { k: clave, d: distancias.length ? distancias[distancias.length >> 1] : 0, v: 1 };
    trechoDeHoy.v = Math.max(1, Math.min(2.5, trechoDeHoy.d / TRECHO0));
    return trechoDeHoy.v;
  }
  const segHora = () => (W && hora >= 5 && hora < MISA && Motor.deMisa(W.day) ? 45 : 28) * trecho(); // cuántos segundos dura una hora del pueblo. La mañana de misa va más despacio, así quien vive lejos llega caminando. En un pueblo más grande las horas duran más (`trecho`): si no, con el mismo paso nadie llegaría a ningún lado
  function apuro(andante) {
    // quien vive lejos camina más ligero para no llegar tarde
    if (andante.to !== 'igl')
      return andante.p.fe === 2 && andante.to === andante.p.h && (hora > 19 ? Motor.deMisa(W.day + 1) : hora < MISA && Motor.deMisa(W.day))
        ? 1.2
        : 1;
    if (hora >= MISA) return 1;
    const falta = (andante.tr.L - andante.s) / POR_CASILLA,
      tiempo = Math.max(0.5, (MISA - 0.3 - hora) * segHora());
    return Math.max(1, Math.min(1.25, falta / PASO / tiempo));
  }
  let filaMisa = {};
  function lugarMisa(andante) {
    // en qué orden llega cada uno: primero los de cerca y al final los de lejos, de a uno
    const clave = W.day + '|' + W.p.filter(p => p.fe).length;
    if (filaMisa.k !== clave) {
      const fieles = walkers
        .filter(w => w.p.fe && w.p.job !== 'igl' && PLACES[w.p.h])
        .map(w => [w.id, porVereda(route(w.p.h, 'igl'), w.id).L])
        .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      filaMisa = { k: clave, n: fieles.length, m: new Map(fieles.map((x, i) => [x[0], i])) };
    }
    return [filaMisa.m.get(andante.id) || 0, Math.max(1, filaMisa.n)];
  }
  function saleMisa(andante) {
    // cada uno sale según su turno para llegar y lo que tarda desde donde está. Los turnos van de las nueve menos cuarto a las diez y media
    if (andante.at === 'igl' || (andante.p.fe === 2 && andante.at !== andante.p.h && hora > 4)) return 0;
    if (!andante.mi || andante.mi[0] !== andante.at) {
      andante.mi = [andante.at, porVereda(route(andante.at, 'igl'), andante.id).L / POR_CASILLA];
    }
    const [i, cuantos] = lugarMisa(andante);
    return Math.max(5.6, MISA - 0.45 - 1.8 * (1 - (i + 1) / cuantos) - andante.mi[1] / PASO / segHora());
  }
  const vuelveMisa = andante => {
    const [i, cuantos] = lugarMisa(andante);
    return MISA + 1 + i * Math.min(0.16, 2 / cuantos);
  }; // a la salida se quedan charlando y se van de a uno
  function paseo(andante) {
    // la mañana de un domingo o un feriado: unos salen a caminar, a tomar algo o a ver a los suyos, cada uno a su hora, y muchos se quedan en casa
    if (!andante.pa || andante.pa.d !== W.day) {
      const persona = andante.p,
        suerte = (andante.id * 37 + W.day * 11) % 100,
        parientes = Motor.quienesAyudan(W, persona.h)
          .map(z => z.h)
          .filter(h => PLACES[h] && W.a[h].np),
        destino =
          suerte < 14
            ? 'plaza'
            : suerte < 24
              ? 'bar'
              : suerte < 48 && parientes.length
                ? parientes[(andante.id + W.day) % parientes.length]
                : persona.h,
        sale = 7.6 + (((andante.id * 53 + W.day * 7) % 97) / 97) * 3.6;
      andante.pa = { d: W.day, a: persona.age < 14 ? persona.h : destino, x: sale, y: sale + 2.4 + (andante.id % 7) * 0.2 };
    }
    return hora >= andante.pa.x && hora < andante.pa.y ? andante.pa.a : andante.p.h;
  }
  function sinObligaciones(andante, fecha, esEntre) {
    // adónde va en su tiempo libre, según quién es y qué día es
    const persona = andante.p,
      home = persona.h,
      ahora = hora;
    if (persona.t === 'activo' && persona.age > 17 && esEntre(20.3, 22.8)) {
      if (Motor.noche(W, home) === fecha.wd) return turno(andante, ['bar', 'bar', home]);
      if (fecha.wd === 5 || fecha.wd === 6) return turno(andante, [home, home, 'plaza', home]);
    }
    if (!fecha.hab && ahora < 14 && !persona.fe) return paseo(andante);
    if (!fecha.hab) return esEntre(15, 18) ? turno(andante, ['plaza', home, 'plaza', 'bar']) : home;
    if (persona.t === 'menor')
      return !fecha.rec && persona.age > 4 && esEntre(7.2, 12.5) ? 'esc' : esEntre(16, 18.5) ? turno(andante, ['plaza', home]) : home;
    if (persona.t === 'jubilado')
      return esEntre(9.5, 11.5)
        ? turno(andante, ['plaza', 'farm', persona.fe ? 'igl' : 'plaza', 'super'])
        : esEntre(16, 18)
          ? turno(andante, ['plaza', home], 1)
          : home;
    if (persona.t === 'inactivo') return esEntre(9.5, 11.5) ? turno(andante, ['super', 'esc', 'plaza', home]) : home;
    if (persona.t === 'activo' && !persona.job && esEntre(8.5, 13)) {
      const empresas = Object.keys(W.a).filter(f => W.a[f].op && PLACES[f]);
      return turno(andante, empresas.length ? [...empresas, 'gob'] : ['gob', 'plaza']);
    }
    return home; // quien busca trabajo recorre los lugares que toman gente
  }
  function rumbo(andante) {
    // dónde tiene que estar a esta hora: trabajo o escuela, los mandados y la casa. Sin sorpresas
    const persona = andante.p,
      home = persona.h,
      cuenta = W.a[home],
      fecha = Motor.calW(W, Math.max(1, W.day)),
      ahora = hora,
      esEntre = (x, y) => ahora >= x + ((andante.id * 7) % 17) * 0.11 && ahora < y + ((andante.id * 5) % 13) * 0.13;
    if (andante.at === home && !andante.err) andante.bag = 0;
    if (persona.tx && persona.tx.at) return esEntre(9, 13) ? persona.tx.at : home;
    if (persona.sick || persona.age < 4) return home;
    const trabajo = persona.job && Motor.puesto(W, persona),
      vaATrabajar = fecha.hab && trabajo && persona.vac !== 1 && !persona.leave && esEntre(7.2, 16);
    if (persona.job === 'igl') return (Motor.deMisa(W.day) ? ahora >= 8 && ahora < 13 : esEntre(8, 13)) || esEntre(17, 19) ? 'igl' : home;
    if (vaATrabajar) return trabajo;
    if (persona.fe && ahora < 15 && Motor.deMisa(W.day) && (ahora < MISA + 1 || andante.at === 'igl') && ahora < vuelveMisa(andante))
      return ahora >= saleMisa(andante) ? 'igl' : home;
    if (andante.err) return andante.err.to;
    if (andante.bag && andante.at !== home) return home; // los mandados, a la salida
    if (persona.fe === 2 && ahora > 19 && Motor.deMisa(W.day + 1)) return home; // la víspera de misa vuelven temprano
    if (esEntre(12.6, 18) && deFamilia()) {
      const anfitrionHoy = anfitrion(home);
      if (anfitrionHoy !== home) return anfitrionHoy;
    }
    if (Motor.malTiempo(W)) return home;
    return sinObligaciones(andante, fecha, esEntre);
  }
  // ───── aeropuerto: todo sale de un pago. «Turistas» trae un avión con gente de afuera, que va al hotel y vuelve; «Pasajes» lleva a la familia que viaja, y a la vuelta la trae ─────
  // Las posiciones de los aviones van en el marco de la terminal (MARCOS.aero). La pista es de a uno: los demás esperan su turno.
  let aviones = [],
    pista = null,
    viajes = [],
    foras = [],
    diaVisto = -1,
    momentoDia = -99,
    nForas = 0; // foras: visitantes, son solo dibujo y no están en W.p
  const PISTA_Y = 16.9,
    PUESTO = { A: [37.4, 20.2], B: [37.4, 17.2] },
    enAero = (x, y) => plano(...enMarco('aero', x, y));
  const pistaA = puesto => {
    const [x, y] = PUESTO[puesto];
    return [
      [x - 0.8, y + 0.3],
      [x - 1.7, y + 0.3],
      [x - 2.1, 18.76],
      [30.35, 18.76]
    ].map(q => enAero(...q));
  }; // de la puerta del avión al costado de la terminal
  function limpiaAero() {
    // al cargar un pueblo o al pasar un mes de golpe: nadie en camino y un avión esperando
    for (const grupo of viajes)
      if (grupo.k === 'fam')
        for (const andante of grupo.l) {
          andante.vj = null;
          andante.path = null;
          andante.car = null;
          andante.hold = 0;
          andante.at = andante.p.h;
          andante.stay = 0;
        }
    trucks = trucks.filter(o => !viajes.some(g => g.m === o));
    viajes = [];
    foras = [];
    pista = null;
    aviones = [{ s: 'A', f: 'pie', x: PUESTO.A[0], y: PUESTO.A[1], z: 0, a: Math.PI, al: 1 }];
  }
  const suave = parte => parte * parte * (3 - 2 * parte);
  const SALIDA_PISTA = 41.6,
    RADIO_GIRO = 1.2,
    RODAJE = 1.2; // en casillas: dónde deja la pista, con qué radio dobla y a cuánto rueda por segundo
  const ubicador =
    avion =>
    (x, y, z, angulo, inc = 0, opacidad = 1) =>
      Object.assign(avion, { x, y, z, a: angulo, inc, al: opacidad });
  const tramoRecto = (ubica, desdeX, desdeY, hastaX, hastaY, angulo) => [
    Math.hypot(hastaX - desdeX, hastaY - desdeY) / RODAJE + 0.05,
    parte => ubica(desdeX + (hastaX - desdeX) * parte, desdeY + (hastaY - desdeY) * parte, 0, angulo)
  ];
  function rodajeAlPuesto(avion, ubica) {
    // los tramos desde que deja la pista hasta que queda en su puesto
    const [puestoX, puestoY] = PUESTO[avion.s],
      MEDIA = Math.PI,
      cuarto = (RADIO_GIRO * MEDIA) / 2 / RODAJE;
    if (avion.s === 'A')
      return [
        [
          cuarto,
          parte => {
            const giro = (parte * MEDIA) / 2;
            ubica(SALIDA_PISTA + RADIO_GIRO * (1 - Math.sin(giro)), PISTA_Y + RADIO_GIRO * (1 - Math.cos(giro)), 0, MEDIA - giro);
          }
        ],
        tramoRecto(ubica, SALIDA_PISTA, PISTA_Y + RADIO_GIRO, SALIDA_PISTA, puestoY - RADIO_GIRO, MEDIA / 2),
        [
          cuarto,
          parte => {
            const giro = (parte * MEDIA) / 2;
            ubica(SALIDA_PISTA - RADIO_GIRO * (1 - Math.cos(giro)), puestoY - RADIO_GIRO * (1 - Math.sin(giro)), 0, MEDIA / 2 + giro);
          }
        ],
        tramoRecto(ubica, SALIDA_PISTA - RADIO_GIRO, puestoY, puestoX, puestoY, MEDIA)
      ];
    return [
      [
        3.4,
        parte => {
          const curva = 6 * parte * (1 - parte);
          ubica(
            SALIDA_PISTA + RADIO_GIRO - 3.4 * parte,
            PISTA_Y + (puestoY - PISTA_Y) * suave(parte),
            0,
            MEDIA - Math.atan2((puestoY - PISTA_Y) * curva, 3.4)
          );
        }
      ],
      tramoRecto(ubica, SALIDA_PISTA + RADIO_GIRO - 3.4, puestoY, puestoX, puestoY, MEDIA)
    ];
  }
  function aterrizaje(ubica, tramos) {
    const rapidez = 7,
      MEDIA = Math.PI,
      desdeX = 86,
      frenado = 0.62,
      cuanto = (rapidez - RODAJE) / frenado,
      finX = desdeX - rapidez * cuanto + (frenado * cuanto * cuanto) / 2;
    return [
      [
        5.5,
        parte =>
          ubica(
            desdeX + rapidez * 5.5 * (1 - parte),
            PISTA_Y,
            6 * Math.pow(1 - parte, 1.35),
            MEDIA,
            parte > 0.72 ? 0.09 : -0.03,
            Math.min(1, parte * 6)
          )
      ],
      [
        cuanto,
        parte => {
          const tiempo = parte * cuanto;
          ubica(desdeX - rapidez * tiempo + (frenado * tiempo * tiempo) / 2, PISTA_Y, 0, MEDIA, 0.09 * Math.max(0, 1 - parte * 5));
        }
      ],
      tramoRecto(ubica, finX, PISTA_Y, SALIDA_PISTA + RADIO_GIRO, PISTA_Y, MEDIA),
      ...tramos
    ];
  }
  function despegue(avion, ubica, tramos) {
    // el mismo rodaje al revés, y la carrera
    const [puestoX, puestoY] = PUESTO[avion.s],
      MEDIA = Math.PI,
      cuanto = 8,
      empuje = 1.05,
      alDespegar = empuje * cuanto,
      despegueX = SALIDA_PISTA + RADIO_GIRO + (empuje * cuanto * cuanto) / 2,
      vuelta = tramos.reverse().map(([segundos, hace]) => [
        segundos,
        parte => {
          hace(1 - parte);
          avion.a += MEDIA;
        }
      ]);
    return [
      [1.2, () => {}],
      [3.2, parte => ubica(puestoX, puestoY, 0, MEDIA + MEDIA * suave(parte))],
      ...vuelta,
      [1, () => {}],
      [
        cuanto,
        parte => {
          const tiempo = parte * cuanto;
          ubica(SALIDA_PISTA + RADIO_GIRO + (empuje * tiempo * tiempo) / 2, PISTA_Y, 0, 0, parte > 0.85 ? (parte - 0.85) * 0.9 : 0);
        }
      ],
      [
        7,
        parte => {
          const tiempo = parte * 7,
            curvaAlSubir = 0.07;
          ubica(
            despegueX + (alDespegar / curvaAlSubir) * Math.sin(curvaAlSubir * tiempo),
            PISTA_Y - (alDespegar / curvaAlSubir) * (1 - Math.cos(curvaAlSubir * tiempo)),
            0.16 * tiempo * tiempo,
            -curvaAlSubir * tiempo,
            0.135 + 0.1 * Math.min(1, parte * 4),
            Math.min(1, (1 - parte) * 5)
          );
        }
      ]
    ];
  }
  function maniobra(avion, llega) {
    // los tramos de un aterrizaje o un despegue: [segundos, dónde está]. Baja del lado del campo y sale para el mismo lado, así nunca pasa por encima de la terminal
    const ubica = ubicador(avion),
      tramos = rodajeAlPuesto(avion, ubica);
    avion.t = 0;
    avion.seg = llega ? aterrizaje(ubica, tramos) : despegue(avion, ubica, tramos);
  }
  function traeAvion(grupo, orden) {
    // pide que baje un avión a un puesto libre; si no hay, el que está sin nadie se va
    const puesto = orden.find(s => !aviones.some(a => a.s === s));
    if (puesto) {
      const avion = { s: puesto, f: 'cola', q: 'llega', g: grupo, x: 0, y: 0, z: 9, a: 0, al: 0 };
      aviones.push(avion);
      return avion;
    }
    const vacio = aviones.find(a => a.f === 'pie' && !a.g && !a.q);
    if (vacio) vacio.q = 'sale';
    return null;
  }
  function camina(andante, path, i) {
    parte(andante, path, porVereda(path, 0));
    andante.car = null;
    andante.hold = 0.01;
    andante.tar = i * 1.5;
  } // sale a pie, uno atrás del otro
  function lleva(grupo, origen, destino) {
    // la familia va junta: en su auto si lo tiene ahí; si no, a pie cuando queda cerca o en micro
    grupo.a = origen;
    grupo.b = destino;
    grupo.t = 0;
    grupo.m = null;
    for (const andante of grupo.l)
      if (andante.p.age >= 18) {
        vaHacia(andante, destino);
        if (andante.car) {
          grupo.m = andante;
          andante.val = 0;
          return;
        }
        andante.path = null;
        andante.hold = 0;
      }
    const camino = route(origen, destino);
    let largo = 0;
    for (let i = 1; i < camino.length; i++) largo += Math.hypot(camino[i][0] - camino[i - 1][0], camino[i][1] - camino[i - 1][1]);
    if (largo < 24) {
      grupo.l.forEach((andante, i) => {
        camina(andante, camino, i);
        andante.to = destino;
        andante.val = i < 3;
      });
      return;
    }
    grupo.m = { own: 'trans', at: origen, bus: 1 };
    vaHacia(grupo.m, destino);
    trucks.push(grupo.m);
  }
  function llego(grupo) {
    // ¿terminó el viaje por la calle?
    const vehiculo = grupo.m;
    if (grupo.t > 260) return true;
    if (!vehiculo) return grupo.l.every(o => !o.path);
    if (vehiculo.bus ? trucks.includes(vehiculo) : vehiculo.path) return false;
    if (vehiculo.at === grupo.b) return true;
    grupo.m = { own: 'trans', at: grupo.a, bus: 1 };
    vaHacia(grupo.m, grupo.b);
    trucks.push(grupo.m);
    return false;
  }
  function viajan(casa) {
    // salió el pago de los pasajes: esa familia deja la casa
    const familia = walkers.filter(o => o.p.h === casa && o.p.away && !o.vj);
    if (!familia.length) return;
    const grupo = { k: 'fam', h: casa, l: familia, f: 'camino', t: 0 };
    for (const andante of familia) {
      andante.vj = grupo;
      andante.err = null;
      andante.bag = 0;
      andante.stay = 0;
      andante.path = null;
      andante.car = null;
      andante.hold = 0;
      andante.at = casa;
    }
    viajes.push(grupo);
    lleva(grupo, casa, 'aero');
  }
  function llegan(x) {
    // cuántos se dibujan depende de lo que gastan: de uno a cuatro
    if (viajes.some(g => g.k === 'tur')) return;
    const cuantos = Math.max(1, Math.min(4, Math.round(x / (W.tc / Motor.TC0) / 170))),
      turistas = [];
    for (let i = 0; i < cuantos; i++) {
      const numero = nForas++;
      turistas.push({
        id: 90000 + numero * 37,
        p: {
          id: 90000 + numero * 37,
          n: ['Ana', 'Pedro', 'Marta', 'Juan'][numero % 4],
          h: '',
          t: 'visita',
          age: [34, 41, 66, 27, 52][numero % 5]
        },
        val: 1,
        at: 'aero',
        path: null
      });
    }
    viajes.push({ k: 'tur', l: turistas, f: 'llega', t: 0 });
  }
  function anotaViajesEnCurso() {
    // las familias que ya estaban de viaje: las trae el avión
    for (const viaje of W.trips || [])
      if (viaje.on && viaje.via === 'avion' && W.a[viaje.h] && W.a[viaje.h].trip !== W.day && !viajes.some(g => g.h === viaje.h)) {
        const familia = walkers.filter(o => o.p.h === viaje.h && o.p.away && !o.vj);
        if (familia.length) {
          const grupo = { k: 'fam', h: viaje.h, l: familia, f: 'vuela', t: 0 };
          for (const andante of familia) {
            andante.vj = grupo;
            andante.path = null;
            andante.car = null;
            andante.hold = 0;
            andante.at = 'aero';
          }
          viajes.push(grupo);
        }
      }
  }
  function revisaElDia() {
    if (W.day === diaVisto) return;
    const golpe = diaVisto >= 0 && time - momentoDia < 20;
    diaVisto = W.day;
    momentoDia = time;
    if (golpe) limpiaAero();
    anotaViajesEnCurso();
  }
  function usaLaPista(segundos) {
    // la pista es de a uno
    if (!pista) {
      const avion = aviones.find(a => a.q);
      if (avion) {
        pista = avion;
        avion.f = avion.q;
        avion.q = null;
        maniobra(avion, avion.f === 'llega');
      }
      return;
    }
    const avion = pista;
    avion.t += segundos;
    let tramoAvion;
    while ((tramoAvion = avion.seg[0]) && avion.t >= tramoAvion[0]) {
      avion.t -= tramoAvion[0];
      tramoAvion[1](1);
      avion.seg.shift();
    }
    if (tramoAvion) tramoAvion[1](avion.t / tramoAvion[0]);
    else {
      pista = null;
      if (avion.f === 'llega') {
        avion.f = 'pie';
        avion.a = Math.PI;
      } else aviones = aviones.filter(a => a !== avion);
    }
  }
  function saleEnFila(segundos) {
    for (const andante of [...foras, ...walkers])
      if (andante.tar !== undefined && andante.path && !andante.car && (andante.vj || !andante.p.h)) {
        if ((andante.tar -= segundos) <= 0) {
          andante.hold = 0;
          andante.tar = undefined;
        }
      }
  }
  function terminaViaje(grupo) {
    if (grupo.av && grupo.av.g === grupo) grupo.av.g = null;
    for (const andante of grupo.l)
      if (andante.vj === grupo) {
        andante.vj = null;
        andante.tar = undefined;
        andante.val = 0;
        andante.hold = 0;
      }
    viajes = viajes.filter(v => v !== grupo);
  }
  function bajaDelAvion(grupo, pasa) {
    grupo.l.forEach((andante, i) => {
      const camino = pistaA(grupo.av.s);
      camina(andante, pasa ? [...camino, ...pasa] : [...camino, PLACES.aero.acc[0]], i);
      andante.at = andante.to = 'aero';
      andante.val = 1;
    });
  }
  function subeAlAvion(grupo, desde) {
    grupo.l.forEach((andante, i) => {
      camina(andante, [...desde, ...pistaA(grupo.av.s).reverse()], i);
      andante.at = andante.to = 'aero';
      andante.val = 1;
    });
  }
  function esperaAvion(grupo, enPuesto, volvieron) {
    // la familia está en la terminal: si ya pasó el viaje se vuelve; si no, consigue avión y sube
    if (volvieron) {
      grupo.f = 'vuelve';
      lleva(grupo, 'aero', grupo.h);
      return;
    }
    if (!grupo.av) {
      const libre = aviones.find(a => a.f === 'pie' && !a.g && !a.q);
      if (libre) {
        libre.g = grupo;
        grupo.av = libre;
      } else grupo.av = traeAvion(grupo, ['A', 'B']);
    } else if (enPuesto) {
      grupo.f = 'sube';
      subeAlAvion(grupo, [PLACES.aero.acc[0]]);
    }
  }
  function vuelveACasa(grupo) {
    for (const andante of grupo.l) {
      andante.path = null;
      andante.car = null;
      andante.at = grupo.h;
      andante.wait = 2;
    }
    terminaViaje(grupo);
  }
  function llegaAlAeropuerto(grupo) {
    for (const andante of grupo.l) {
      andante.path = null;
      andante.car = null;
      andante.at = 'aero';
      andante.hold = 0;
    }
    grupo.f = 'espera';
  }
  function avanzaFamilia(grupo, enPuesto, quietos) {
    grupo.l = grupo.l.filter(o => walkers.includes(o));
    if (!grupo.l.length) {
      terminaViaje(grupo);
      return;
    }
    const volvieron = grupo.l.every(o => !o.p.away);
    if (grupo.f === 'camino') {
      if (llego(grupo)) llegaAlAeropuerto(grupo);
    } else if (grupo.f === 'espera') esperaAvion(grupo, enPuesto, volvieron);
    else if (grupo.f === 'sube') {
      if (quietos) {
        grupo.f = 'vuela';
        grupo.av.q = 'sale';
        grupo.av = null;
      }
    } else if (grupo.f === 'vuela') {
      if (volvieron && !grupo.av) grupo.av = traeAvion(grupo, ['A', 'B']);
      if (grupo.av && enPuesto) {
        grupo.f = 'baja';
        bajaDelAvion(grupo);
      }
    } else if (grupo.f === 'baja') {
      if (quietos) {
        grupo.av.g = null;
        grupo.av = null;
        grupo.f = 'vuelve';
        lleva(grupo, 'aero', grupo.h);
      }
    } else if (llego(grupo)) vuelveACasa(grupo);
  }
  function avanzaTuristas(grupo, enPuesto, quietos) {
    if (grupo.f === 'llega') {
      if (!grupo.av) grupo.av = traeAvion(grupo, ['B', 'A']);
      else if (enPuesto) {
        grupo.f = 'va';
        foras.push(...grupo.l);
        bajaDelAvion(grupo, route('aero', 'bar'));
      }
    } else if (grupo.f === 'va') {
      if (quietos) {
        grupo.f = 'hotel';
        grupo.t = 0;
      }
    } else if (grupo.f === 'hotel') {
      if (grupo.t > 150 && hora > 8.5 && hora < 18) {
        grupo.f = 'vuelve';
        subeAlAvion(grupo, route('bar', 'aero'));
      }
    } else if (quietos) {
      grupo.av.q = 'sale';
      foras = foras.filter(o => !grupo.l.includes(o));
      grupo.av = null;
      terminaViaje(grupo);
    }
  }
  function aeropuerto(segundos) {
    revisaElDia();
    usaLaPista(segundos);
    saleEnFila(segundos);
    for (const andante of foras) if (andante.path && avanza(andante, segundos * PASO * POR_CASILLA, segundos)) andante.path = null;
    for (const grupo of viajes.slice()) {
      grupo.t += segundos;
      const enPuesto = grupo.av && grupo.av.f === 'pie',
        quietos = grupo.l.every(o => !o.path);
      if (grupo.k === 'fam') avanzaFamilia(grupo, enPuesto, quietos);
      else avanzaTuristas(grupo, enPuesto, quietos);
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
  function float(donde, texto, neg) {
    if (!still && floats.length < 34) {
      const apilados = floats.filter(f => f.at === donde && f.u < 0.5).length;
      floats.push({ at: donde, t: texto, neg, u: -0.22 * apilados });
    }
  }
  const headOf = andante => (andante.pos && !andante.hold && (andante.path || andante.stay > 0) ? andante : null);
  function where(id, name) {
    // de un hogar: la persona que esté a la vista; si no, su casa
    if (PLACES[id] && PLACES[id].t === 'casa') {
      const familia = walkers.filter(o => o.p.h === id && (!name || name.startsWith(o.p.n)));
      return familia.find(o => headOf(o) && o.p.age > 13) || id;
    }
    return id;
  }
  function pasaBarco(pago) {
    if (!still && !rides.some(r => r.t === pago)) rides.push({ t: pago, u: 0 });
  }
  function mandaCamion(pago, flete) {
    // el camión de un pago que mueve mercadería: de dónde sale y adónde va
    const [origenFijo, destinoFijo, color] = flete;
    const origen = origenFijo || (pago.k === 'Obra pública' ? pago.t : pago.f);
    const destino = destinoFijo === 1 ? pago.f : destinoFijo || (pago.k === 'Construcción de viviendas' ? pago.t : pago.f);
    const esDelSuper = pago.k === 'Compra mayorista' && pago.f === 'super';
    const desdeDondeLlega = lugar => (noHay(lugar) ? 'ext' : lugar); // lo que vendía un lugar que no hay llega de afuera
    mandaViaje(desdeDondeLlega(origen), desdeDondeLlega(destino), color, esDelSuper ? pago.q : 0);
  }
  function mandaViaje(from, destino, color, unidades, distancia) {
    if (from === destino || !PLACES[from] || !PLACES[destino] || trucks.length >= 10) return false;
    const camion = { own: from === 'puerto' || from === 'ext' ? destino : from, at: from, c: color, q: unidades, s: distancia };
    vaHacia(camion, destino);
    trucks.push(camion);
    return true;
  }
  const VISIT = new RegExp(
    '^(Compra en el súper|Ropa|Bar y|Peluq|Remedios|Tratamiento|Compra de (heladera|computadora|auto)|' +
      'Celulares|Materiales para la casa|Taller mec|Donativo|Regalos)'
  );
  function viajaOTraeGente(pago) {
    // lo que mueve aviones, micros y barcos
    if (pago.k === 'Pasajes') {
      if (pago.t === 'ext') viajan(pago.f);
      else {
        const micro = { own: 'trans', at: 'trans', bus: 1 };
        vaHacia(micro, 'ext');
        trucks.push(micro);
      }
    }
    if (pago.k === 'Turistas') llegan(pago.x);
    if (
      pago.k === 'Importación de gas licuado' ||
      pago.k === 'Exportación de aceite' ||
      pago.k === 'Exportación de granos' ||
      (pago.k === 'Importación' && Math.random() < 0.3)
    )
      pasaBarco('barco');
  }
  function mandaPorEfectivo(pago, kid, one) {
    // alguien va a sacar plata o a comprar dólares. Devuelve true si salió (o va a salir) en persona a la vista
    const casa = kid ? pago.t : pago.f,
      adonde = kid ? pago.f : lugarReal('bc'),
      andante = walkers.find(o => o.p.h === casa && o.p.age > 17 && !o.err && !o.p.away && !o.p.sick);
    if (andante && !andante.path && andante.at === casa) {
      andante.err = { to: adonde, get: kid, e: one ? pago : null };
      andante.wait = 0;
      return true;
    }
    return false;
  }
  function mandaDeCompras(pago, one) {
    // va quien está en casa; si no hay nadie, alguien pasa a la vuelta del trabajo
    const libres = walkers.filter(o => o.p.h === pago.f && o.p.age > 13 && !o.err && !o.p.away && !o.p.sick),
      andante = libres.find(o => o.at === pago.f && !o.path) || libres.find(o => !o.path || o.to !== pago.f);
    if (andante) {
      andante.err = { to: Motor.lugarVenta(W, pago.t, pago.f), k: pago.k, e: one ? pago : null };
      if (andante.at === pago.f && !andante.path) andante.wait = 0;
      return true;
    }
    return false;
  }
  function flotaPago(pago, sumas) {
    // el menos de quien paga y el más de quien cobra; lo que no se le ve a una persona se suma por lugar
    const nombre = /^Sueldo|Aguinaldo/.test(pago.k) ? (pago.n || '').split(',')[0] : '';
    for (const [id, signo] of [
      [pago.f, -1],
      [cobraEn(pago), 1]
    ]) {
      if (!PLACES[lugarReal(id)]) continue;
      const donde = where(id, signo > 0 ? nombre : '');
      if (typeof donde === 'object') float(donde, (signo < 0 ? '−' : '+') + money(pago.x), signo < 0);
      else {
        const clave = donde + signo;
        (sumas[clave] = sumas[clave] || { at: donde, s: signo, x: 0 }).x += pago.x;
      }
    }
  }
  function reparteUno(original, one, flotar) {
    // lo que se ve en la calle por un pago; flotar: si además le toca mostrar el número
    const sitioPaga = Motor.sitio(W, original.f),
      sitioCobra = Motor.sitio(W, original.t),
      pago = sitioPaga !== original.f || sitioCobra !== original.t ? { ...original, f: sitioPaga, t: sitioCobra } : original,
      flete = FREIGHT[pago.k],
      home = PLACES[pago.f] && PLACES[pago.f].t === 'casa';
    viajaOTraeGente(pago);
    if (flete) mandaCamion(pago, flete);
    const kid = PLACES[pago.t] && PLACES[pago.t].t === 'casa';
    if ((pago.k === 'Retiro de efectivo' && kid) || (pago.k === 'Compra de dólares para ahorrar' && home && W.runs.dolar)) {
      if (mandaPorEfectivo(pago, kid, one) && one) return;
    }
    if (home && VISIT.test(pago.k) && PLACES[pago.t] && pago.t !== 'ext' /* lo que se trae de afuera no se va a buscar a pie */) {
      if (mandaDeCompras(pago, one) && one) return;
    }
    if (one) {
      muestraPago(pago);
      return;
    }
    if (flotar) flotaPago(pago, flotar);
  }
  function reparte(pagos, quiet, one) {
    // one: modo lento, una sola transacción bien visible
    if (still || quiet) return;
    const salteo = pagos.length > 40 ? Math.ceil(pagos.length / 24) : 1,
      sumas = {};
    pagos.forEach((original, i) => reparteUno(original, one, i % salteo && !one ? null : sumas));
    for (const suma of Object.values(sumas)) float(suma.at, (suma.s < 0 ? '−' : '+') + money(suma.x), suma.s < 0);
  }
  const cobraEn = pago => (PLACES[pago.f] && PLACES[pago.f].t === 'casa' ? Motor.lugarVenta(W, pago.t, pago.f) : pago.t); // lo que paga una casa se cobra en el local donde compra
  function muestraPago(pago) {
    // la plata cambia de manos: un menos arriba de quien paga y un más arriba de quien cobra
    if (pago.k === 'Compra en el súper' && pago.q) {
      float('stock', `−${Math.round(pago.q).toLocaleString('es-AR')} u.`, 1);
    }
    const nombre = /^Sueldo|Aguinaldo/.test(pago.k) ? (pago.n || '').split(',')[0] : '';
    for (const [id, signo] of [
      [pago.f, -1],
      [cobraEn(pago), 1]
    ])
      if (PLACES[lugarReal(id)]) float(where(id, signo > 0 ? nombre : ''), (signo < 0 ? '−' : '+') + money(pago.x), signo < 0);
  }
  function arrive(andante) {
    // quien llega paga y se lleva lo que compró
    const mandado = andante.err;
    if (!mandado || andante.at !== mandado.to) return;
    andante.err = null;
    if (mandado.e) muestraPago(mandado.e);
    andante.bag = mandado.get ? 0 : 1;
    andante.stay = mandado.get ? 5 : 2;
  }
  // si no sos gobierno nacional, el Banco Central y el Congreso no están en el pueblo
  let solo = false; // al empezar de cero: solo el territorio, la iglesia y quienes adoran
  const monte = ([x, y]) =>
      Math.abs(y - 9) > 0.8 &&
      !(x > 4 && x < 15 && y > 3 && y < 9) &&
      !(x > 4 + COUNTRY_X && x < 21.6 + COUNTRY_X && y < -1.6 + COUNTRY_Y && y > -9.4 + COUNTRY_Y) &&
      !(y > -2 && y < 23 && CENTRO_NS.some(q => Math.abs(q - x) < 0.8)) &&
      !(x > BORDE_OESTE && x < 40 && CENTRO_EO.some(q => Math.abs(q - y) < 0.8)),
    fieles = () => W.p.filter(p => p.fe === 2 || p.job === 'igl');
  const campo = id =>
      !solo && !!W && (W.a[id] ? W.a[id].lot === 3 : PLACES[id] && PLACES[id].lc ? !(W.sed && W.sed[id]) : !!(PLACES[id] && PLACES[id].vx)),
    noHay = id => !!W && typeof id === 'string' && (!!(W.a[id] && W.a[id].nunca) || Motor.sinLugar(W, id)),
    /* un lugar que este pueblo no tiene: queda el terreno */ noEsta = id =>
      solo ? id !== 'igl' : ((id === 'bc' || id === 'cong') && W && W.border !== 'pais') || campo(id) || noHay(id),
    lugarReal = id => (noEsta(id) ? 'ext' : (W && W.a[id] && W.a[id].lug) || id);

  // ───── el sol: sale por el este, al mediodía está al norte y se pone por el oeste; en verano el día es más largo ─────
  function luzDelDia() {
    // a esta hora: color de la luz, cuánta noche hay, hacia dónde cae la sombra y cuánto mide
    const numeroMes = Motor.calW(W, Math.max(1, W.day)).m,
      largo = 12 + 2.2 * Math.cos((numeroMes / 6) * Math.PI),
      amanece = 13 - largo / 2,
      atardece = 13 + largo / 2,
      ahora = hora,
      NOCHE = [74, 90, 150],
      tonos = [
        [0, NOCHE],
        [amanece - 1.2, NOCHE],
        [amanece - 0.3, [168, 146, 184]],
        [amanece + 0.5, [255, 208, 172]],
        [amanece + 2.2, [255, 250, 240]],
        [13, [255, 255, 255]],
        [atardece - 1.8, [255, 246, 228]],
        [atardece - 0.4, [255, 192, 142]],
        [atardece + 0.3, [186, 138, 168]],
        [atardece + 1.3, NOCHE],
        [24, NOCHE]
      ];
    let i = 0;
    while (i < tonos.length - 2 && ahora > tonos[i + 1][0]) i++;
    const mezcla = Math.max(0, Math.min(1, (ahora - tonos[i][0]) / (tonos[i + 1][0] - tonos[i][0] || 1))),
      color = tonos[i][1].map((v, j) => v + (tonos[i + 1][1][j] - v) * mezcla),
      recorrido = (ahora - amanece) / largo,
      dia = recorrido > 0 && recorrido < 1,
      altura = dia ? Math.sin(recorrido * Math.PI) : 0,
      rampa = (desde, hasta) => Math.max(0, Math.min(1, (ahora - desde) / (hasta - desde)));
    return {
      c: color,
      n: ahora > 13 ? rampa(atardece - 0.3, atardece + 0.6) : 1 - rampa(amanece - 0.5, amanece + 0.2),
      a: dia ? 0.25 * Math.min(1, altura * 4) : 0,
      x: dia ? -Math.cos(recorrido * Math.PI) : 0,
      y: dia ? 0.25 + 0.3 * altura : 0,
      l: Math.min(2.6, 0.5 / Math.max(0.16, altura))
    };
  }
  const SIEMPRE_CON_LUZ = ['hosp', 'clin', 'comi', 'luz', 'agua', 'gas', 'acei', 'puerto', 'aero'],
    prende = id => {
      // quién tiene la luz prendida a esta hora
      if (solo) return id === 'igl';
      const edificio = PLACES[id],
        ahora = hora,
        z = edificio.i || id.charCodeAt(0) + id.length;
      if (edificio.t === 'casa')
        return (
          !!W.a[id] &&
          W.a[id].np > 0 &&
          !W.p.some(p => p.h === id && p.away) &&
          (ahora > 12 ? ahora < 22.6 + ((z * 7) % 12) * 0.11 : ahora > 5.6 + ((z * 5) % 10) * 0.1)
        );
      return (
        SIEMPRE_CON_LUZ.includes(id) ||
        (id === 'bar' ? ahora > 12 || ahora < 1 : id === 'igl' ? ahora > 12 && ahora < 22 : ahora > 12 ? ahora < 20.6 : ahora > 6.6)
      );
    };
  let sinLuz = [0, 0];
  const falta3 = () => {
      const clave = W.day * 100 + (W.nor || []).length;
      if (sinLuz[0] !== clave) sinLuz = [clave, Motor.corte(W, 'luz')];
      return sinLuz[1];
    },
    conLuz = (x, y) => {
      const cuanto = falta3();
      return !(cuanto > 0.05 && Math.abs(Math.sin(x * 7 + y * 3)) < cuanto * 1.6);
    }; // con cortes, algunos faroles quedan apagados
  const PASO = 0.22;
  let oculto = false; // la gente camina despacio, para poder elegirla. Mientras se mira una casa por dentro, el pueblo sigue andando pero no se dibuja
  function mueveVacas(segundos) {
    const potreros = LOTS.map((l, i) => i).filter(i => lotUse(i) === 'vacas'),
      cuantas = Math.min(90, Math.round((W.herd.estan + W.herd.coop) / 8));
    cows = [];
    for (let i = 0; i < cuantas && potreros.length; i++) {
      const numLote = potreros[i % potreros.length],
        lote = LOTS[numLote],
        tiempo = still ? 0 : time * 0.02,
        x = lote.x + 0.3 + (lote.w - 0.6) * (0.5 + 0.5 * Math.sin(i * 12.9 + tiempo)),
        y = lote.y + 0.35 + (lote.d - 0.6) * (0.5 + 0.5 * Math.sin(i * 7.3 + tiempo * 1.3));
      cows.push([x, y, numLote, i]);
    }
    fallen = fallen.filter(o => (o.u += segundos) < 9);
  }
  function terminaDeLlegar(andante) {
    if (andante.car) {
      const coche = garage[andante.p.h];
      garage[andante.p.h] = { at: andante.at, by: andante.id, slot: coche && coche.res && coche.res.v !== 9 ? coche.res : null };
    }
    andante.car = null;
    andante.wait =
      andante.at === 'plaza' || Motor.rubro(duenoL(andante.at)) === 'bar' ? 12 + ((andante.id * 13) % 53) : 2 + (andante.id % 3);
    arrive(andante);
    /* quien llega a la plaza o al bar se queda un rato, cada uno el suyo: si no, pegan todos la vuelta juntos */ if (
      andante.at === andante.p.h
    )
      andante.bag = 0;
  }
  function saleAlSiguiente(andante) {
    const destino = suLocal(andante, proximoLugar(andante)),
      adonde = noHay(destino) ? null : lugarReal(destino);
    /* si el lugar adonde iría no existe, se queda */ if (adonde && PLACES[adonde] && PLACES[andante.at] && adonde !== andante.at)
      vaHacia(andante, adonde);
    else {
      if (andante.err && andante.err.to === andante.at) arrive(andante);
      andante.wait = 1.2 + (andante.id % 4) * 0.4;
    }
  }
  function mueveAndante(andante, segundos) {
    if (andante === hoverP || (!speed && !(andante.err && andante.err.s))) return;
    if (andante.path) {
      const metros = segundos * (andante.car ? andante.sp || 0 : PASO * POR_CASILLA * apuro(andante) * ritmo(andante));
      if (avanza(andante, metros, segundos)) terminaDeLlegar(andante);
    } else if (andante.vj) {
      andante.stay = 0;
    } else if (andante.p.away) {
      andante.at = andante.p.h;
    } else if (andante.stay > 0) andante.stay -= segundos;
    else if ((andante.wait -= segundos) < 0) saleAlSiguiente(andante);
  }
  function mueveElPueblo(segundos) {
    // tránsito, aviones, gente, camiones y barcos
    const rapidez = 1.5 * Math.min(3, Math.sqrt(speed || 0) + 0.2);
    traffic(segundos);
    if (speed) aeropuerto(segundos);
    for (const andante of walkers) mueveAndante(andante, segundos);
    trucks = trucks.filter(camion => {
      if (!speed && !camion.s) return true;
      if (!avanza(camion, segundos * (camion.sp || 0), segundos)) return true;
      if (camion.q) float('stock', `+${Math.round(camion.q).toLocaleString('es-AR')} u.`);
      return false;
    });
    if (speed) rides = rides.filter(o => (o.u += segundos * 0.026 * Math.min(2, rapidez)) < 1);
  }
  function frame(segundos) {
    // un paso del pueblo: se mueven las vacas, la gente, los autos, los camiones y los aviones
    if (!W) return;
    if ((W.neg || null) !== negociosVistos) apoda();
    census();
    if (solo) cows = [];
    else mueveVacas(segundos);
    if (still && viajes.length) limpiaAero();
    if (!still && (speed || busy())) mueveElPueblo(segundos);
    floats = floats.filter(f => (f.u += segundos / 2.1) < 1);
    pasaNube(segundos);
    if (vista3d && !oculto) vista3d.cuadro(segundos);
  }
  let cloud = null,
    cieloVisto = null; // lo que cae del cielo cuando se manda o toca una inclemencia
  function pasaNube(segundos) {
    const cielo = W.sky;
    if (cielo && cielo !== cieloVisto) {
      if (cieloVisto !== null || W.day - cielo.d < 2) cloud = { k: cielo.k, lot: cielo.one ? cielo.lot : null, u: 0 };
      cieloVisto = cielo;
    }
    if (!cloud) return;
    cloud.u += segundos / 9;
    if (cloud.u >= 1) cloud = null;
  }
  const ARBOL = [8.95, 5.95],
    hayArbol = () => {
      const fecha = Motor.fechaDelDia(Math.max(1, W.day));
      return W.r.fie > 0 && ((fecha.m === 11 && fecha.d >= 8) || (fecha.m === 0 && fecha.d <= 6));
    }; // del 8 de diciembre al 6 de enero
  function tratos(W, id) {
    // con quién movió más plata el mes pasado, hasta doce. a y b: el lugar que se puede tocar en cada punta
    if (!id || !W.pairs) return [];
    const grupos = {},
      lugarDe = (z, clave) => (z === 'ext' ? (/^(Pasajes|Turistas|Gastos de viaje)/.test(clave) ? 'aero' : 'puerto') : z);
    for (const par of Object.values(W.pairs))
      if ((par.f === id || par.t === id) && par.f !== par.t && PLACES[par.f] && PLACES[par.t]) {
        const desde = lugarDe(par.f, par.k),
          hasta = lugarDe(par.t, par.k);
        if (desde === hasta) continue;
        const grupo = (grupos[desde + '>' + hasta] = grupos[desde + '>' + hasta] || {
          f: par.f,
          t: par.t,
          a: desde,
          b: hasta,
          x: 0,
          l: []
        });
        grupo.x += par.x;
        grupo.l.push(par);
      }
    const mayores = Object.values(grupos)
      .sort((a, b) => b.x - a.x)
      .slice(0, 12);
    for (const grupo of mayores) grupo.l.sort((a, b) => b.x - a.x);
    return mayores;
  }

  // ───── cámara: la maneja la vista en 3D ─────
  let aQuienSigue = null; // a quién sigue la cámara
  const look = (id, near) => vista3d && vista3d.look(id, near),
    whole = () => vista3d && vista3d.whole();
  function sueloDe(enX, enY) {
    // qué hay en ese punto cuando no se tocó gente, autos ni edificios
    if (solo) return null;
    if (enX < -11.2 && enY > orilla(enX) - 1.2 && enY < lejos(enX) + 0.8) return 'luz';
    const lote = LOTS.findIndex(l => enX > l.x && enX < l.x + l.w && enY > l.y && enY < l.y + l.d);
    if (lote >= 0) return 'lote' + lote;
    if (enPlaza([enX, enY])) return 'plaza';
    if (enY > orilla(enX) - 0.2 && enY < lejos(enX)) return 'puerto';
    const mapaCalles = red();
    if (
      mapaCalles.XL.some(q => Math.abs(q - enX) < 0.5 && hayCalleNS(mapaCalles, q, enY)) ||
      mapaCalles.YL.some(q => Math.abs(q - enY) < 0.5 && hayCalleEO(mapaCalles, q, enX)) ||
      (Math.abs(enY - CAL) < 0.5 && enX > ESTE0 && enX < 20.8 + COUNTRY_X) ||
      (Math.abs(enY - TIE) < 0.35 && enX > 28 && enX < 36.2)
    )
      return 'calle';
    return null;
  }
  function conecta(avisos) {
    onPick = avisos.pick;
    onHover = avisos.hover || onHover;
    onMenu = avisos.menu || onMenu;
    onDoble = avisos.doble || onDoble;
  }
  function tumbaVaca(id) {
    const vaca = cows.find(w => w[3] === +id.split('_')[1]);
    if (vaca) fallen.push({ x: vaca[0], y: vaca[1], i: vaca[3], u: 0 });
  }
  let vista3d = null; // la vista en 3D: dibuja lo que decide este archivo y se queda con la cámara
  const HUELLA_IGLESIA = [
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
  // de qué manera está hecha cada casa común. El número de casa recorre las maneras con el salto de la proporción áurea, que
  // reparte parejo: respeta cuánto hay de cada una y dos vecinas casi nunca salen iguales
  const SALTO_AUREO = 0.6180339887,
    SALTO_DE_PUEBLO = 0.754877666; // otra semilla, otro comienzo
  const maneraDeLaCasa = id => {
    const comunes = Motor.MANERAS_DE_CONSTRUIR,
      pedidas = (W.lug && W.lug.casas) || {},
      peso = manera => comunes[manera] * (pedidas[manera] === undefined ? 1 : pedidas[manera]),
      maneras = Object.keys(comunes).filter(manera => peso(manera) > 0),
      total = maneras.reduce((suma, manera) => suma + peso(manera), 0);
    let resto = (((PLACES[id].i || 0) * SALTO_AUREO + W.seed * SALTO_DE_PUEBLO) % 1) * total;
    for (const manera of maneras) if ((resto -= peso(manera)) < 0) return manera;
    return maneras.at(-1);
  };
  const datos3 = () => ({
      solo,
      monte,
      enPlaza,
      PZR,
      RUR: CALLE_RURAL,
      caj: huellaDe,
      CAMI: HUELLA_IGLESIA,
      TRAZA,
      W,
      PLACES,
      RIG: MARCOS,
      LOTS,
      TREES,
      LAMPS,
      POSTES,
      ISLAS,
      RX: CENTRO_NS,
      RY: CENTRO_EO,
      XS: POSIBLES_NS,
      YS: POSIBLES_EO,
      CAL,
      QX: COUNTRY_X,
      QY: COUNTRY_Y,
      TIE,
      SENDA,
      TRAZADO,
      MANZ: MANZANAS,
      red,
      loteo: () => claveLoteo,
      local: id => (W && W.sed && W.sed[id] ? { f: Motor.rubro(W.sed[id]), cer: !!W.sedc[id] } : null),
      manera: maneraDeLaCasa,
      esquina: (x, y) => cruce(red(), x, y),
      WEST: BORDE_OESTE,
      VY: BORDE_SUR,
      CO: PREDIO,
      HW: largoCalle,
      orilla,
      lejos,
      enIsla,
      doblar,
      plano,
      enAero,
      RUTA: rutaBarco,
      KOL: colorDeAuto,
      ARBOL,
      hayArbol,
      conLuz,
      prende,
      away: noEsta,
      campo,
      lotUse,
      parked,
      MED: MEDIDAS,
      sitios3,
      tipoDe,
      sueloDe,
      headOf,
      corte,
      desde,
      CORTE,
      real: lugarReal,
      sol: luzDelDia,
      month,
      leafCol,
      enc3: enMarco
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
    trecho: () => (trecho(), trechoDeHoy),
    puerta: id => (PLACES[id] ? PLACES[id].acc[0] : null),
    camino: (origen, destino) => (PLACES[origen] && PLACES[destino] ? route(origen, destino) : null),
    segHora,
    datos3,
    vivos3,
    avisos3: () => ({
      pick: (id, ...extra) => onPick(duenoL(id), ...extra),
      hover: (id, ...extra) => onHover(duenoL(id), ...extra),
      menu: (id, ...extra) => onMenu(duenoL(id), ...extra),
      doble: (id, ...extra) => (PLACES[id] && PLACES[id].lc && !(W && W.sed && W.sed[id] && !W.sedc[id]) ? false : onDoble(id, ...extra)),
      toca: andante => {
        hoverP = andante;
      },
      hover3: id => {
        hover = id;
      }
    }),
    set vista3(vista) {
      vista3d = vista;
    },
    get vista3() {
      return vista3d;
    },
    sol: luzDelDia,
    get solo() {
      return solo;
    },
    set solo(valor) {
      solo = !!valor;
      sel = hover = null;
    },
    en: id =>
      solo
        ? id === 'igl'
          ? fieles()
          : []
        : walkers.filter(o => o.at === lugarReal(id) && (!o.path || o.hold) && !o.p.away && !o.vj).map(o => o.p),
    dentro: casa =>
      walkers
        .filter(andante => andante.p.h === casa && andante.at === casa && (!andante.path || andante.hold) && !andante.p.away && !andante.vj)
        .map(o => o.p),
    set oculto(valor) {
      oculto = valor;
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
      VE: vehiculos,
      PI: peatones,
      ES: estacionados,
      caja: cajaDeAuto,
      pie: cajaPie,
      tapa: seTocan,
      traza,
      viaje,
      route,
      sitios,
      lugares,
      cruces,
      met: aMetros,
      zonas,
      W
    }),
    autoDe: casa => {
      const andante = walkers.find(o => o.p.h === casa && o.car && o.path),
        coche = garage[casa];
      return andante ? { drv: andante.p, to: andante.to } : { at: coche ? coche.at : casa };
    },
    init: conecta,
    busy,
    frame: segundos => {
      time += segundos;
      frame(segundos);
    },
    feed: reparte,
    LABEL,
    PLACES,
    look,
    whole,
    fall: tumbaVaca,
    float,
    setZoom: factor => vista3d && vista3d.zoom(factor),
    lotUse,
    set inset(valor) {
      inset = valor;
    },
    person: id => walkers.find(o => o.id === id),
    que: id => {
      const andante = walkers.find(o => o.id === id);
      return (
        andante && {
          at: andante.at,
          to: andante.path && !andante.hold ? andante.to : andante.vj && andante.vj.f === 'vuelve' ? andante.vj.h : null,
          car: !!andante.car,
          bag: !!andante.bag,
          err: andante.err && andante.err.to,
          away: andante.p.away
        }
      );
    },
    trae: casa => {
      const andante = walkers.find(o => o.p.h === casa && ((o.err && o.err.k === 'Compra en el súper') || o.bag));
      return andante
        ? andante.bag
          ? 'viene en camino'
          : andante.path && andante.to === andante.err.to
            ? 'yendo a hacerla'
            : 'pendiente'
        : '';
    },
    set hora(valor) {
      hora = valor;
    },
    get hora() {
      return hora;
    },
    get sigue() {
      return aQuienSigue;
    },
    set sigue(valor) {
      aQuienSigue = valor;
      if (vista3d) vista3d.sigue(valor);
    },
    set world(mundo) {
      W = mundo;
      apoda();
      asienta();
      people();
      trucks = [];
      floats = [];
      rides = [];
      fallen = [];
      diaVisto = -1;
      limpiaAero();
      cloud = null;
      cieloVisto = mundo.sky || 0;
    },
    set sel(valor) {
      sel = valor;
    },
    get sel() {
      return sel;
    },
    set still(valor) {
      still = valor;
    },
    set speed(valor) {
      speed = valor;
    },
    tratos
  };
})();

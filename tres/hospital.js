/* Economía Espejo en 3D · El hospital. Un pabellón de cuatro plantas de líneas rectas: la escalera en una torre vidriada, las salas en tiras de ventanas
   con parteluces, el zócalo de piedra y la guardia bajo una losa. La puerta queda en el medio del frente: por ahí entra la gente. */
import {
  ponBolardo,
  ponJuntas,
  ponMarquesina,
  ponNervios,
  ponPasamanos,
  ponTanqueDeOxigeno,
  ponVentanaCorrida,
  vanosDeEscalera
} from './piezas-de-edificio.js';

const ALTO = 13.2,
  ALTO_BAJO = 3.5,
  ALTO_PISO = 3.2,
  PISOS = [0, 1, 2].map(piso => ALTO_BAJO + 0.95 + piso * ALTO_PISO),
  ALTO_VENTANA = 1.55;
const PARED = '#e2e0d7',
  HORMIGON = '#efede5',
  SOMBRA = '#a9aaa4',
  ZOCALO = '#8d9291',
  CORTINA = '#d8d3c2',
  ALUMINIO = '#dfe2df',
  ROJO = '#a33a32';
// la torre de la escalera: ocupa el costado izquierdo del frente y sobresale
const TORRE = { w: 2.9, d: 3.2, sale: 0.45, alto: 15.1 };

// cada tira de ventanas de una cara: su centro y su ancho
const tiraDeVanos = (centro, ancho) => PISOS.map(y => ({ x: centro, y, w: ancho, h: ALTO_VENTANA }));
const comoVentana = vano => ({
  k: 'ventana',
  ...vano,
  hojas: Math.max(1, Math.round(vano.w / 1.05)),
  tipo: 2,
  marco: ALUMINIO,
  mmat: 'metal',
  alf: 0
});

const pabellon = (taller, { ancho, fondo }, construye) => {
  const tiras = {
    s: tiraDeVanos((TORRE.w - 0.2) / 2, ancho - TORRE.w - 1.1),
    e: tiraDeVanos(0, fondo - 2.2),
    o: tiraDeVanos(-1.2, fondo - TORRE.d - 1.6),
    n: tiraDeVanos(1.1, ancho - 3.8)
  };
  const { datosPuerta, datosVentana } = construye;
  construye.cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: ALTO,
    col: PARED,
    tope: 0.9,
    zoc: { h: ALTO_BAJO, mat: 'piedra', col: ZOCALO },
    s: [
      datosPuerta(0, 3.2, 2.75, { tipo: 'vidrio', piso: 2, hojas: 4, marco: '#5a6467' }),
      datosVentana(3.55, 0.75, 2.5, 2, { tipo: 2, hojas: 3, marco: ALUMINIO, mmat: 'metal', trav: [0.72] }),
      ...tiras.s.map(comoVentana)
    ],
    e: [-2.6, 0, 2.6]
      .map(x => datosVentana(x, 1.3, 1.6, 1.3, { tipo: 2, hojas: 2, marco: ALUMINIO, mmat: 'metal' }))
      .concat(tiras.e.map(comoVentana)),
    o: [datosVentana(-1.2, 1.3, 3, 1.3, { tipo: 2, hojas: 3, marco: ALUMINIO, mmat: 'metal' }), ...tiras.o.map(comoVentana)],
    n: [datosPuerta(-3.6, 1.7, 2.4, { col: '#8a9492', mat: 'liso', hojas: 2 }), ...tiras.n.map(comoVentana)]
  });
  const pintura = { col: HORMIGON, colParteluz: '#d3d3cc', colCortina: CORTINA };
  for (const [cara, vanos] of Object.entries(tiras))
    taller.lado(cara, ancho, fondo, () => {
      const largo = cara === 's' || cara === 'n' ? ancho : fondo;
      for (const vano of vanos) ponVentanaCorrida(taller, vano, pintura);
      ponJuntas(
        taller,
        {
          desde: -largo / 2,
          hasta: largo / 2,
          alturas: [1, 2].map(piso => ALTO_BAJO + piso * ALTO_PISO),
          cortes: [largo / 2 - 0.5],
          y0: ALTO_BAJO,
          y1: ALTO
        },
        SOMBRA
      );
    });
};

const losas = (taller, { ancho, fondo }) => {
  const canto = (sale, alto) => [
    [0, 0],
    [sale, 0],
    [sale, alto],
    [0, alto + 0.03]
  ];
  taller.cornisa(ancho, fondo, ALTO_BAJO - 0.05, canto(0.14, 0.24), { col: HORMIGON, mat: 'hormigon' });
  taller.cornisa(ancho, fondo, ALTO - 0.05, canto(0.55, 0.26), { col: HORMIGON, mat: 'hormigon' });
};

const torreDeLaEscalera = (taller, { ancho, fondo }, construye) => {
  const x = -ancho / 2 + TORRE.w / 2 - 0.02,
    z = fondo / 2 - TORRE.d / 2 + TORRE.sale,
    desdeVidrio = ALTO_BAJO + 0.5,
    altoVidrio = ALTO - desdeVidrio - 0.1,
    anchoVidrio = TORRE.w - 0.7;
  construye.cuerpo(taller, {
    w: TORRE.w,
    d: TORRE.d,
    h: TORRE.alto,
    x,
    z,
    col: HORMIGON,
    sin: 'n',
    tope: 0.9,
    zoc: { h: ALTO_BAJO, mat: 'piedra', col: ZOCALO },
    s: vanosDeEscalera(3, anchoVidrio, desdeVidrio, altoVidrio, ALUMINIO)
  });
  taller.lado(
    's',
    TORRE.w,
    TORRE.d,
    () => {
      ponNervios(taller, 3, anchoVidrio, desdeVidrio - 0.15, altoVidrio + 0.3, HORMIGON);
      taller.dibujo('cruz', 0, TORRE.alto - 0.95, 0.03, 1.15, ROJO);
      taller.caja('metal', 0, 1.35, 0.03, 1.5, 0.85, 0.05, { col: '#4f5a5d', sin: 'n' });
      taller.letras('HOSPITAL', 0, 1.6, 0.06, 0.34, '#efeadf', { w: 1.4 });
    },
    0,
    x,
    z
  );
  taller.en(x, TORRE.alto, z, 0, () => {
    taller.caja('hormigon', 0, 0, 0, TORRE.w + 0.3, 0.16, TORRE.d + 0.3, { col: HORMIGON, piso: 1, fijo: 1 });
    construye.antena(taller, 0.8, 0.16, -0.8, 2.4);
  });
  // la pared de atrás de la torre, que asoma por encima del techo
  taller.lado('n', TORRE.w, TORRE.d, () => taller.muro(TORRE.w, TORRE.alto - ALTO, [], { col: HORMIGON }), ALTO, x, z);
};

const entradaDeLaGuardia = (taller, { fondo }) => {
  taller.lado('s', 0, fondo, () => {
    ponMarquesina(taller, { x: 0.9, y: 2.95, w: 6.2, sale: 2.3 }, HORMIGON);
    taller.caja('metal', 0.9, 3.0, 2.34, 3.1, 0.62, 0.07, { col: ROJO, fijo: 1, piso: 1 });
    taller.letras('GUARDIA', 0.9, 3.08, 2.385, 0.46, '#f3efe4', { w: 2.5 });
  });
  for (const x of [-1.95, 3.75]) taller.cil('hormigon', x, 0.06, fondo / 2 + 1.85, 0.13, 2.9, 12, { col: '#cfcec6', tapa: 0, fijo: 1 });
  if (!taller.d) return;
  ponPasamanos(taller, [
    [2.1, 0.06, fondo / 2 + 0.35],
    [2.1, 0.06, fondo / 2 + 1.1],
    [2.1, 0.06, fondo / 2 + 1.7]
  ]);
  for (const x of [-4.4, -3.2, 4.7]) ponBolardo(taller, x, 0.06, fondo / 2 + 2.1);
};

const techo = (taller, { ancho, fondo }, construye) => {
  construye.azotea(taller, ancho, fondo, ALTO + 0.2, { p: 0.55, col: PARED, cop: HORMIGON, piso: 'hormigon', cpiso: '#a9a79f' });
  const y = ALTO + 0.25;
  taller.caja('revoque', 1.2, y, -2.4, 3.4, 2.3, 2.8, { col: PARED, fijo: 1 });
  taller.caja('hormigon', 1.2, y + 2.3, -2.4, 3.7, 0.13, 3.1, { col: HORMIGON, piso: 1, fijo: 1 });
  taller.lado(
    's',
    3.4,
    2.8,
    () => taller.hoja(construye.datosPuerta(-0.9, 0.9, 2, { mat: 'metal', col: '#7f8a8a', prof: 0 })),
    y,
    1.2,
    -2.4
  );
  construye.equipo(taller, 3.3, y, 1.4, 2.2, 1.3, 1.4, 2);
  construye.equipo(taller, 0.4, y, 1.8, 1.5, 1, 1.2);
  construye.tanque(taller, 4.2, y, -1.2, 0.6, '#dcdad2');
};

const fondoDelHospital = (taller, { ancho, fondo }, construye) => {
  ponTanqueDeOxigeno(taller, -ancho / 2 + 1, 0.06, -fondo / 2 - 0.85);
  if (!taller.d) return;
  taller.lado('n', ancho, fondo, () => {
    for (const y of PISOS) construye.aire(taller, -ancho / 2 + 0.7, y);
  });
  for (const x of [-ancho / 2 + 0.12, ancho / 2 - 0.12])
    taller.tubo(
      'metal',
      [
        [x, ALTO - 0.1, -fondo / 2 - 0.08],
        [x, 0.1, -fondo / 2 - 0.08]
      ],
      0.05,
      6,
      { col: '#b9bdba' }
    );
};

const veredaDelHospital = (taller, { fondo }, construye) => {
  if (!taller.d) return;
  construye.cantero(taller, 4.3, 0.06, fondo / 2 + 0.45, 1.9, 0.6, '#c9c7bf');
  construye.banco(taller, -3.7, 0.06, fondo / 2 + 1.05);
};

export function hospital(taller, lote, construye) {
  const medidas = { ancho: lote.w * construye.METROS, fondo: lote.d * construye.METROS };
  construye.pisoVereda(taller, medidas.ancho + 0.6, medidas.fondo + 2.6);
  taller.puerta = [0, medidas.fondo / 2 + 0.5];
  pabellon(taller, medidas, construye);
  losas(taller, medidas);
  torreDeLaEscalera(taller, medidas, construye);
  entradaDeLaGuardia(taller, medidas);
  techo(taller, medidas, construye);
  fondoDelHospital(taller, medidas, construye);
  veredaDelHospital(taller, medidas, construye);
}

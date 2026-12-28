/* Economía Espejo en 3D · El comercio de la cuadra. El oficio trae sus colores, su cartel y lo que vende; la manera de construir, el frente:
   antiguo (pilastras y cornisa), ladrillo, racional (losa corrida y líneas rectas) o moderno (vidrio, listones y hierro negro).
   La vidriera va a la izquierda y la puerta a la derecha, siempre en el mismo lugar: por ahí entra la gente. */
import { HONDO_VIDRIERA, ponVidriera } from './mercaderia.js';
import { ponMarquesina, ponVentanaCorrida } from './piezas-de-edificio.js';
import { ponMedidorDeGas, ponReja } from './piezas-de-casa.js';
const { min, round, PI } = Math;

const ALTO_BAJO = 4.1,
  ALTO_VIDRIERA = 2.95, // hasta dónde llega el vidrio
  LUZ_DE_LOCAL = 0.2, // de 0 a 1: cuanto más bajo, más temprano se prende. Un negocio no deja la vidriera a oscuras
  HIERRO = '#2b2f31',
  HUESO = '#d9d2c2',
  PIEDRA = '#8f887c';

// ───── la vidriera y la puerta ─────
const poneVidriera = (taller, { rubro, vidriera, marco, cerrado }) =>
  cerrado ? bajaLaCortina(taller, vidriera) : ponVidriera(taller, vidriera, rubro.vende || 'escritorio', marco);
// un comercio cerrado: la cortina abajo, con un cartel de alquiler
function bajaLaCortina(taller, { x, y, w: ancho, h: alto }) {
  taller.poli(
    'chapa',
    [
      [x - ancho / 2, y, 0.04],
      [x + ancho / 2, y, 0.04],
      [x + ancho / 2, y + alto, 0.04],
      [x - ancho / 2, y + alto, 0.04]
    ],
    { col: '#8f9391', giro: 1 }
  );
  if (!taller.d) return;
  for (const lado of [-1, 1]) taller.caja('metal', x + (lado * ancho) / 2, y, 0.05, 0.08, alto, 0.08, { col: '#6d7271', sin: 'n' });
  taller.caja('metal', x, y, 0.06, ancho, 0.1, 0.06, { col: '#5f6463', sin: 'n' });
  taller.caja('liso', x, y + 1.15, 0.07, 1.3, 0.62, 0.02, { col: '#e8e4d8', sin: 'n' });
  taller.letras('SE ALQUILA', x, y + 1.32, 0.085, 0.28, '#8a3b2e', { w: 1.1 });
}

// ───── el cartel ─────
function poneCartelSaliente(taller, local) {
  const { rubro, ancho } = local;
  if (!taller.d) return;
  const x = -ancho / 2 + 0.22,
    y = 3.35;
  taller.caja('metal', x, y + 0.72, 0.5, 0.035, 0.035, 0.95, { col: HIERRO });
  for (const hondo of [0.3, 0.86]) taller.caja('metal', x, y + 0.6, hondo, 0.012, 0.13, 0.012, { col: HIERRO });
  taller.caja('metal', x, y, 0.58, 0.07, 0.6, 0.78, { col: local.colorCartel, piso: 1 });
  for (const lado of [-1, 1])
    taller.en(x + lado * 0.037, y + 0.21, 0.58, (lado * PI) / 2, () =>
      taller.letras(rubro.tx, 0, 0, 0, 0.17, rubro.ct || '#efeadc', { w: 0.7 })
    );
}
function poneLetrero(taller, local, { y, z, alto = 0.5 }) {
  const { rubro, ancho } = local;
  taller.letras(rubro.tx, rubro.lx || 0, y, z, alto, rubro.ct || '#efeadc', { w: rubro.lw || min(alto * 5.6, ancho * 0.6) });
}
function luzDelCartel(taller, x, y, z) {
  if (!taller.d) return;
  taller.tubo(
    'metal',
    [
      [x, y, z],
      [x, y + 0.13, z + 0.16],
      [x, y + 0.1, z + 0.4]
    ],
    0.014,
    5,
    { col: HIERRO }
  );
  taller.torno(
    'metal',
    x,
    y - 0.02,
    z + 0.42,
    [
      [0.13, 0],
      [0.05, 0.09],
      [0, 0.13]
    ],
    9,
    { col: HIERRO }
  );
  taller.cil('lampara', x, y - 0.03, z + 0.42, 0.075, 0.03, 8, { col: '#f4e6c4' });
}

// ───── cuatro maneras de hacer el frente: cada una dice qué ventanas lleva arriba y cómo termina ─────
const pilastras = (taller, local, material, col, sale = 0.12) => {
  const { ancho, puertaX, vidriera } = local,
    entrePuertaYVidriera = (vidriera.x + vidriera.w / 2 + puertaX - 0.62) / 2;
  for (const x of [-ancho / 2 + 0.2, entrePuertaYVidriera, ancho / 2 - 0.2]) {
    taller.caja(material, x, 0.45, sale / 2, 0.36, 2.6, sale, { col, sin: 'n', fijo: 1 });
    if (!taller.d) continue;
    taller.caja('piedra', x, 0, sale / 2 + 0.02, 0.44, 0.45, sale + 0.05, { col: PIEDRA, sin: 'n' });
    taller.caja('liso', x, 2.95, sale / 2 + 0.03, 0.46, 0.09, sale + 0.08, { col: HUESO, sin: 'n', piso: 1 });
  }
};
const toldoDelLocal = (taller, local, construye, liso) => {
  const { vidriera, colorCartel, rubro } = local;
  if (rubro.toldo) construye.toldo(taller, vidriera.x, 3.04, vidriera.w + 0.24, { col: colorCartel, liso, s: 1.15, c: 0.42 });
};
const balconFrances = (taller, construye, x, y, ancho) => {
  taller.caja('hormigon', x, y - 0.14, 0.24, ancho + 0.5, 0.12, 0.48, { col: HUESO, sin: 'n', piso: 1 });
  construye.baranda(taller, x - ancho / 2 - 0.2, x + ancho / 2 + 0.2, y - 0.02, 0.44);
};

const MANERAS_DE_LOCAL = {
  antiguo: {
    altoPretil: 0.85,
    conPilastras: 1,
    altas: (local, { datosVentana, fila }) =>
      fila(3, -local.ancho * 0.31, local.ancho * 0.31, x =>
        datosVentana(x, ALTO_BAJO + 0.42, 1.05, 2.25, { tipo: 2, trav: [0.74], marco: '#e6e2d8', guarda: HUESO, dintel: HUESO, alf: 0 })
      ),
    frente(taller, local, construye) {
      const { ancho, fondo, alto, colorPared, colorCartel, dosPisos } = local;
      pilastras(taller, local, 'revoque', colorPared);
      taller.caja('madera', 0, 3.1, 0.07, ancho - 0.1, 0.72, 0.14, { col: colorCartel, sin: 'n', piso: 1, fijo: 1 });
      if (taller.d)
        for (const altura of [3.08, 3.8]) taller.caja('madera', 0, altura, 0.09, ancho, 0.05, 0.2, { col: colorCartel, sin: 'n', piso: 1 });
      poneLetrero(taller, local, { y: 3.2, z: 0.145 });
      toldoDelLocal(taller, local, construye, 0);
      if (dosPisos && taller.d)
        for (const x of [-ancho * 0.31, 0, ancho * 0.31]) balconFrances(taller, construye, x, ALTO_BAJO + 0.42, 1.05);
      taller.en(0, 0, -fondo / 2, 0, () =>
        taller.cornisa(
          ancho,
          fondo,
          alto - 0.12,
          [
            [0, 0],
            [0.08, 0.05],
            [0.12, 0.18],
            [0.3, 0.3],
            [0.36, 0.4],
            [0.36, 0.5],
            [0, 0.54]
          ],
          { col: HUESO }
        )
      );
      frontisDelPretil(taller, local);
    }
  },
  ladrillo: {
    altoPretil: 0.7,
    conPilastras: 1,
    material: 'ladrillo',
    altas: (local, { datosVentana, fila }) =>
      fila(3, -local.ancho * 0.31, local.ancho * 0.31, x =>
        datosVentana(x, ALTO_BAJO + 0.85, 1.15, 1.75, { tipo: 2, arco: 'rebajado', marco: '#e6e2d8', guarda: HUESO, clave: 1 })
      ),
    frente(taller, local, construye) {
      const { ancho, alto, colorCartel } = local;
      pilastras(taller, local, 'ladrillo', '#ffffff', 0.1);
      taller.caja('metal', 0, 3.06, 0.08, ancho - 0.04, 0.16, 0.16, { col: HIERRO, sin: 'n', piso: 1, fijo: 1 });
      taller.caja('madera', 0, 3.26, 0.05, ancho * 0.72, 0.62, 0.08, { col: colorCartel, sin: 'n', piso: 1, fijo: 1 });
      poneLetrero(taller, local, { y: 3.33, z: 0.095, alto: 0.46 });
      for (const x of [-ancho * 0.24, ancho * 0.24]) luzDelCartel(taller, x, 3.94, 0.03);
      toldoDelLocal(taller, local, construye, 1);
      dentellones(taller, ancho, alto);
    }
  },
  racional: {
    altoPretil: 0.6,
    zocalo: { h: 1.05, mat: 'losa' },
    altas: (local, { datosVentana }) => [
      datosVentana(0, ALTO_BAJO + 0.95, local.ancho - 1.5, 1.45, {
        tipo: 2,
        hojas: round((local.ancho - 1.5) / 1.05),
        marco: '#dfe2df',
        mmat: 'metal',
        alf: 0
      })
    ],
    frente(taller, local) {
      const { ancho, alto, dosPisos, colorPared, colorCartel } = local;
      ponMarquesina(taller, { x: 0, y: 3.08, w: ancho + 0.1, sale: 0.95, alto: 0.24 }, '#e6e3d9');
      // las letras van paradas sobre la losa, con una varilla atrás
      taller.caja('metal', 0, 3.4, 0.86, ancho * 0.7, 0.62, 0.05, { col: colorCartel, piso: 1, fijo: 1 });
      if (taller.d) for (const x of [-ancho * 0.3, ancho * 0.3]) taller.caja('metal', x, 3.3, 0.83, 0.05, 0.7, 0.04, { col: HIERRO });
      poneLetrero(taller, local, { y: 3.47, z: 0.89, alto: 0.48 });
      if (dosPisos)
        ponVentanaCorrida(
          taller,
          { x: 0, y: ALTO_BAJO + 0.95, w: ancho - 1.5, h: 1.45 },
          { col: '#ece9e0', colCortina: '#d8d3c2', sale: 0.16 }
        );
      for (let i = 0; i < 3; i++)
        taller.caja('revoque', 0, alto + 0.08 + i * 0.17, 0.02, ancho - 0.3, 0.07, 0.05, { col: colorPared, sin: 'n', piso: 1 });
    }
  },
  moderno: {
    altoPretil: 0.9,
    zocalo: { h: 0.16, mat: 'metal', col: '#3a3f42' },
    altas: (local, { datosVentana }) => [
      datosVentana(0, ALTO_BAJO + 0.5, local.ancho - 0.9, 2.3, {
        tipo: 2,
        hojas: round((local.ancho - 0.9) / 1.2),
        marco: '#2f3436',
        mmat: 'metal',
        alf: 0
      })
    ],
    frente(taller, local) {
      const { ancho, alto, dosPisos, colorCartel } = local,
        altoListones = 0.98;
      if (taller.d) {
        taller.caja('liso', 0, 3.06, 0.02, ancho, altoListones, 0.03, { col: '#2b2622', sin: 'n' });
        const listones = round(ancho / 0.13);
        for (let i = 0; i < listones; i++)
          taller.caja('madera', -ancho / 2 + (ancho * (i + 0.5)) / listones, 3.06, 0.07, 0.075, altoListones, 0.07, {
            col: '#a9794c',
            sin: 'nt',
            piso: 1
          });
      } else taller.caja('madera', 0, 3.06, 0.05, ancho, altoListones, 0.1, { col: '#7d5a3a', sin: 'n', fijo: 1 });
      taller.caja('metal', -ancho * 0.06, 3.22, 0.16, ancho * 0.66, 0.66, 0.12, { col: colorCartel, piso: 1, fijo: 1 });
      poneLetrero(taller, { ...local, rubro: { lx: -ancho * 0.06, ...local.rubro } }, { y: 3.3, z: 0.225 });
      taller.caja('metal', local.puertaX, 2.98, 0.5, 1.75, 0.08, 1, { col: HIERRO, sin: 'n', piso: 1 });
      if (!dosPisos) return;
      for (const lado of [-1, 1])
        taller.caja('metal', lado * (ancho / 2 - 0.2), ALTO_BAJO, 0.14, 0.1, alto - ALTO_BAJO + 0.9, 0.28, { col: colorCartel, fijo: 1 });
      if (taller.d)
        for (let i = 1; i < 6; i++)
          taller.caja('metal', 0, ALTO_BAJO + 0.5 + i * 0.4, 0.2, ancho - 0.6, 0.03, 0.12, { col: '#c5cac9', sin: 'n', piso: 1 });
    }
  }
};
const ORDEN_DE_MANERAS = ['antiguo', 'racional', 'ladrillo', 'moderno'];

// el remate del medio, con sus copones: lo que se ve recortado contra el cielo
function frontisDelPretil(taller, { ancho, alto, colorPared }) {
  const y = alto + 0.4;
  taller.caja('revoque', 0, y, -0.1, ancho * 0.42, 1.05, 0.24, { col: colorPared, fijo: 1 });
  taller.caja('liso', 0, y + 1.05, -0.1, ancho * 0.46, 0.13, 0.38, { col: HUESO, piso: 1, fijo: 1 });
  if (!taller.d) return;
  taller.caja('liso', 0, y + 0.2, 0.03, ancho * 0.3, 0.62, 0.03, { col: HUESO, sin: 'n' });
  taller.caja('revoque', 0, y + 0.26, 0.045, ancho * 0.3 - 0.12, 0.5, 0.02, { col: colorPared, sin: 'n' });
  for (const lado of [-1, 1])
    taller.torno(
      'liso',
      lado * (ancho / 2 - 0.25),
      y + 0.5,
      -0.1,
      [
        [0.18, 0],
        [0.1, 0.12],
        [0.21, 0.36],
        [0.09, 0.56],
        [0.05, 0.62],
        [0, 0.7]
      ],
      9,
      { col: HUESO, suave: 1 }
    );
}
// hilada de ladrillos salientes bajo la tapa del pretil
function dentellones(taller, ancho, alto) {
  taller.caja('ladrillo', 0, alto + 0.42, 0.06, ancho + 0.1, 0.2, 0.14, { col: '#ffffff', sin: 'n', piso: 1, fijo: 1 });
  if (!taller.d) return;
  const cuantos = round(ancho / 0.26);
  for (let i = 0; i < cuantos; i++)
    taller.caja('ladrillo', -ancho / 2 + (ancho * (i + 0.5)) / cuantos, alto + 0.22, 0.05, 0.12, 0.2, 0.1, {
      col: '#ffffff',
      sin: 'n',
      piso: 1
    });
}

// ───── las otras paredes ─────
// lo que se ve adentro por el vidrio: estantes donde se vende, escritorios donde se atiende
const SIN_ESTANTES = ['escritorio', 'avisos', 'redes', 'peinados'],
  fondoDelLocal = rubro => (SIN_ESTANTES.includes(rubro.vende || 'escritorio') ? 2 : 1);
function paredesDelLocal(taller, local, construye) {
  const { rubro, ancho, fondo, alto, dosPisos, colorPared, marco, vidriera, puertaX, manera, material, cerrado } = local,
    { datosVentana, datosPuerta } = construye,
    altaDeCostado = [-fondo * 0.22, fondo * 0.22].map(x => datosVentana(x, ALTO_BAJO + 1, 1.05, 1.5, { tipo: 2, marco }));
  const zocalo = { h: 0.45, mat: 'piedra', col: PIEDRA, ...manera.zocalo, ...rubro.zoc };
  construye.cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    col: colorPared,
    mat: material,
    zoc: zocalo,
    tope: 1,
    s: [
      // de lejos, un local cerrado es solo la cortina: el vidrio quedaría pegado a ella
      ...(cerrado && !taller.d
        ? []
        : [
            datosVentana(vidriera.x, vidriera.y, vidriera.w, vidriera.h, {
              tipo: cerrado ? 4 : fondoDelLocal(rubro),
              prof: cerrado ? 0.17 : HONDO_VIDRIERA,
              luz: LUZ_DE_LOCAL,
              sinMarco: 1,
              marco,
              hojas: 1,
              alf: 0,
              cjamba: '#d8d3c6',
              jamba: 'liso'
            })
          ]),
      datosPuerta(puertaX, 1.25, 2.75, {
        tipo: rubro.puerta || 'vidrio',
        piso: fondoDelLocal(rubro),
        luz: LUZ_DE_LOCAL,
        hojas: 1,
        marco,
        col: rubro.cp,
        prof: 0.42,
        mm: 'metal'
      }),
      ...(dosPisos ? manera.altas(local, construye) : [])
    ],
    e: dosPisos ? altaDeCostado : [datosVentana(-fondo * 0.12, 1.9, 1.5, 0.9, { tipo: 2, marco, reja: HIERRO })],
    o: dosPisos ? altaDeCostado : [],
    n: [
      datosPuerta(-ancho * 0.25, 1, 2.2, { col: '#6b7072', mat: 'liso' }),
      datosVentana(ancho * 0.2, 1.7, 1.2, 0.8, { marco, reja: HIERRO }),
      ...(dosPisos ? [-ancho * 0.2, ancho * 0.2].map(x => datosVentana(x, ALTO_BAJO + 1.2, 1, 1.2, { marco })) : [])
    ]
  });
}
function cosasDelFrente(taller, local, construye) {
  const { puertaX, vidriera, rubro, manera } = local;
  taller.caja('piedra', puertaX, 0.06, 0.12, 1.5, 0.1, 0.36, { col: '#a59d8f', sin: 'n' });
  if (!taller.d) return;
  if (!manera.conPilastras) ponMedidorDeGas(taller, (vidriera.x + vidriera.w / 2 + puertaX - 0.62) / 2);
  taller.caja('metal', puertaX + 0.85, 1.95, 0.02, 0.24, 0.16, 0.03, { col: '#33507e', sin: 'n' });
  if (rubro.reja) ponReja(taller, vidriera, 'recta', HIERRO);
  if (rubro.farol) construye.farol(taller, puertaX - 0.85, 2.4);
}
function cosasDelTecho(taller, { ancho, fondo, alto }, construye) {
  construye.equipo(taller, ancho * 0.18, alto + 0.05, -fondo * 0.22, 1.3, 0.8, 0.9);
  construye.tanque(taller, -ancho * 0.3, alto + 0.05, -fondo * 0.28, 0.5, '#b9b3a4');
  if (!taller.d) return;
  taller.lado('o', ancho, fondo, () => construye.aire(taller, -fondo * 0.2, 2.6));
  taller.lado('n', ancho, fondo, () => {
    construye.aire(taller, ancho * 0.38, 2.4);
    construye.bajada(taller, -ancho / 2 + 0.15, 0, alto, 0.1);
  });
}

export function localComercial(taller, lote, rubro, construye) {
  const ancho = lote.w * construye.METROS,
    fondo = lote.d * construye.METROS,
    dosPisos = rubro.pisos === 2,
    // el número del lugar reparte las maneras entre los que no traen una propia
    clase = rubro.manera || ORDEN_DE_MANERAS[(+String(taller.id).replace(/\D/g, '') || 0) % ORDEN_DE_MANERAS.length],
    manera = MANERAS_DE_LOCAL[clase],
    antepecho = clase === 'moderno' ? 0.18 : 0.5;
  const local = {
    rubro,
    ancho,
    fondo,
    dosPisos,
    manera,
    cerrado: rubro.cerrado,
    alto: dosPisos ? 7.4 : ALTO_BAJO + 0.1,
    material: manera.material || 'revoque',
    colorPared: manera.material ? '#ffffff' : rubro.col,
    colorCartel: rubro.sc,
    marco: rubro.marco || '#33383b',
    puertaX: ancho * 0.31,
    vidriera: { x: -ancho * 0.17, y: antepecho, w: ancho * 0.52, h: ALTO_VIDRIERA - antepecho }
  };
  taller.puerta = [local.puertaX, fondo / 2 + 0.3];
  construye.pisoVereda(taller, ancho + 0.3, fondo + 1.2);
  paredesDelLocal(taller, local, construye);
  construye.azotea(taller, ancho, fondo, local.alto, { p: manera.altoPretil, col: local.colorPared, mat: local.material, cop: HUESO });
  taller.lado('s', ancho, fondo, () => {
    poneVidriera(taller, local);
    manera.frente(taller, local, construye);
    cosasDelFrente(taller, local, construye);
    if (!rubro.cerrado) poneCartelSaliente(taller, local);
  });
  cosasDelTecho(taller, local, construye);
}

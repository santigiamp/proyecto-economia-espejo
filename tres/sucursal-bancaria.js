/* Economía Espejo en 3D · Las dos sucursales de banco. La del sur es de piedra, con pilastras de dos pisos, cornisa y reja: el banco de antes.
   La del norte es de vidrio, con la planta alta colgada sobre la entrada y parasoles de metal. La puerta queda siempre en el mismo lugar del frente. */
import { ponJuntas, ponMarquesina } from './piezas-de-edificio.js';
const { round } = Math;

const HIERRO = '#2b2f31';
const PIEDRA = '#d3bda4',
  PIEDRA_CLARA = '#e6d8c3',
  BORDO = '#7d3b2d',
  BRONCE = '#8a6a3c';
const PANEL = '#c3cccd',
  PETROLEO = '#2b5d66',
  ACERO = '#cdd3d3';
const PARTE_DE_LA_PUERTA = 0.27, // a qué parte del ancho queda la puerta, contando desde el medio
  ALTO_BAJO = 4.2;

// ───── lo que tiene cualquier sucursal en la vereda ─────
function ponCajeroYBolardos(taller, { ancho, fondo }, { x, w: anchoCajero, sale }, col) {
  if (!taller.d) return;
  taller.lado('s', ancho, fondo, () => {
    taller.caja('metal', x, 0.75, sale / 2, anchoCajero, 1.55, sale, { col, sin: 'n', piso: 1 });
    taller.caja('lampara', x, 1.55, sale + 0.005, anchoCajero * 0.64, 0.36, 0.01, { col: '#7fa3ad', sin: 'n' });
    taller.caja('metal', x, 1.2, sale + 0.03, anchoCajero * 0.58, 0.2, 0.1, { col: '#9aa1a1', sin: 'n', piso: 1 });
    taller.caja('liso', x, 2.36, sale / 2 + 0.05, anchoCajero + 0.06, 0.16, sale + 0.12, { col, sin: 'n', piso: 1 });
  });
  for (const x of [-3, -1.6, -0.2]) taller.cil('metal', x, 0.06, fondo / 2 + 0.75, 0.06, 0.85, 8, { col: '#b9bdbb' });
}

// ───── el del sur ─────
function pilastrasDelSur(taller, largo, puestos, alto) {
  for (const x of puestos) {
    taller.caja('piedra', x, 0, 0.12, 0.72, 0.95, 0.24, { col: '#9a8b7a', sin: 'n', fijo: 1 });
    taller.caja('liso', x, 0.95, 0.09, 0.56, alto - 1.75, 0.18, { col: PIEDRA_CLARA, sin: 'nt', fijo: 1 });
    if (!taller.d) continue;
    for (const lado of [-1, 0, 1]) taller.caja('liso', x + lado * 0.15, 1.35, 0.185, 0.06, alto - 2.7, 0.02, { col: PIEDRA, sin: 'n' });
    taller.caja('liso', x, 0.95, 0.12, 0.66, 0.2, 0.26, { col: PIEDRA_CLARA, sin: 'n' });
    for (const [subida, vuela] of [
      [0, 0.62],
      [0.22, 0.7],
      [0.42, 0.8]
    ])
      taller.caja('liso', x, alto - 0.98 + subida, 0.12, vuela, 0.16, 0.2 + subida * 0.3, { col: PIEDRA_CLARA, sin: 'n', piso: 1 });
  }
}
const perfilDeCornisa = [
  [0, 0],
  [0.1, 0.05],
  [0.16, 0.22],
  [0.46, 0.42],
  [0.54, 0.56],
  [0.54, 0.7],
  [0, 0.76]
];
function frentesDelSur(taller, { ancho, fondo, alto, ejes, puertaX }, construye) {
  const entreEjes = ancho * PARTE_DE_LA_PUERTA;
  taller.lado('s', ancho, fondo, () => {
    pilastrasDelSur(
      taller,
      ancho,
      [-1.72, -0.5, 0.5, 1.72].map(parte => Math.max(-ancho / 2 + 0.36, Math.min(ancho / 2 - 0.36, parte * entreEjes))),
      alto
    );
    taller.caja('liso', 0, ALTO_BAJO + 0.02, 0.13, ancho, 0.62, 0.26, { col: PIEDRA_CLARA, sin: 'n', piso: 1, fijo: 1 });
    taller.letras('BANCO SUR', 0, ALTO_BAJO + 0.1, 0.265, 0.46, BORDO, { w: 2.7 });
    if (!taller.d) return;
    for (const x of ejes) construye.baranda(taller, x - 0.72, x + 0.72, 5.02, 0.32, { h: 0.7, col: BRONCE });
    for (const x of ejes) taller.caja('liso', x, 4.86, 0.2, 1.6, 0.16, 0.4, { col: PIEDRA_CLARA, sin: 'n', piso: 1 });
    for (const lado of [-1, 1]) construye.farol(taller, puertaX + lado * 0.98, 2.7);
    taller.caja('piedra', puertaX, 0.06, 0.24, 2.1, 0.12, 0.6, { col: '#b0a08d', sin: 'n' });
  });
  for (const cara of ['e', 'o'])
    taller.lado(cara, ancho, fondo, () => {
      pilastrasDelSur(taller, fondo, [-fondo / 2 + 0.36, -fondo * 0.15, fondo * 0.15, fondo / 2 - 0.36], alto);
      taller.caja('liso', 0, ALTO_BAJO + 0.02, 0.13, fondo, 0.62, 0.26, { col: PIEDRA_CLARA, sin: 'n', piso: 1, fijo: 1 });
    });
}
export function bancoSur(taller, { ancho, fondo }, construye) {
  const alto = 9.4,
    { datosVentana, datosPuerta, fila } = construye,
    puertaX = ancho * PARTE_DE_LA_PUERTA,
    ejes = [-ancho * PARTE_DE_LA_PUERTA, 0, puertaX],
    pie = { tipo: 2, marco: BRONCE, mmat: 'metal', guarda: PIEDRA_CLARA },
    baja = x => datosVentana(x, 1.1, 1.45, 2.6, { ...pie, arco: 'medio', clave: 1, reja: HIERRO }),
    alta = x => datosVentana(x, 5.2, 1.3, 2.35, { ...pie, dintel: PIEDRA_CLARA, trav: [0.72] }),
    deCostado = fila(3, -fondo * 0.3, fondo * 0.3, x => [baja(x), alta(x)]);
  construye.cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    mat: 'piedra',
    col: PIEDRA,
    tope: 1,
    zoc: { h: 0.95, mat: 'piedra', col: '#9a8b7a' },
    s: [
      baja(ejes[0]),
      baja(ejes[1]),
      datosPuerta(puertaX, 1.6, 3.5, { arco: 'medio', hojas: 2, col: '#4a3222', marco: PIEDRA_CLARA, prof: 0.4 }),
      ...ejes.map(alta)
    ],
    e: deCostado,
    o: deCostado,
    n: [datosPuerta(1.5, 1, 2.2, { col: '#5a6164', mat: 'liso' }), ...ejes.map(alta)]
  });
  frentesDelSur(taller, { ancho, fondo, alto, ejes, puertaX }, construye);
  taller.cornisa(ancho, fondo, alto - 0.1, perfilDeCornisa, { col: PIEDRA_CLARA });
  dentellonesDeLaCornisa(taller, ancho, fondo, alto);
  construye.azotea(taller, ancho, fondo, alto + 0.5, { p: 0.75, mat: 'liso', col: PIEDRA_CLARA, cop: PIEDRA_CLARA });
  relojDelFrente(taller, { fondo, alto });
  construye.equipo(taller, 1.8, alto + 0.55, -1.6, 1.5, 1, 1.1);
  // el cajero sale más que la pilastra de la esquina, y la tapa abajo
  ponCajeroYBolardos(taller, { ancho, fondo }, { x: -3.32, w: 0.6, sale: 0.36 }, BORDO);
}
function dentellonesDeLaCornisa(taller, ancho, fondo, alto) {
  if (!taller.d) return;
  for (const [cara, largo] of [
    ['s', ancho],
    ['e', fondo],
    ['o', fondo]
  ])
    taller.lado(cara, ancho, fondo, () => {
      const cuantos = round(largo / 0.36);
      for (let i = 0; i < cuantos; i++)
        taller.caja('liso', -largo / 2 + (largo * (i + 0.5)) / cuantos, alto + 0.06, 0.2, 0.17, 0.17, 0.2, {
          col: PIEDRA_CLARA,
          sin: 'n',
          piso: 1
        });
    });
}
function relojDelFrente(taller, { fondo, alto }) {
  const y = alto + 0.6;
  taller.caja('liso', 0, y, fondo / 2 - 0.2, 2.6, 1.75, 0.5, { col: PIEDRA_CLARA, fijo: 1 });
  taller.caja('liso', 0, y + 1.75, fondo / 2 - 0.2, 3, 0.18, 0.8, { col: PIEDRA_CLARA, piso: 1, fijo: 1 });
  taller.caja('liso', 0, y + 1.93, fondo / 2 - 0.2, 1.6, 0.26, 0.55, { col: PIEDRA_CLARA, fijo: 1 });
  taller.dibujo('reloj', 0, y + 0.95, fondo / 2 + 0.065, 1.25);
}

// ───── el del norte ─────
const VUELO = 0.7; // cuánto avanza la planta alta sobre la vereda
function plantaAltaDelNorte(taller, { ancho, fondo, alto, vidriado }, construye) {
  const pared = largo =>
    construye.datosVentana(0, 0.45, largo - 0.7, alto - ALTO_BAJO - 1.1, { ...vidriado, hojas: round(largo / 1.05), trav: [0.44, 0.56] });
  taller.en(0, ALTO_BAJO, VUELO / 2, 0, () => {
    const hondo = fondo + VUELO;
    taller.poli(
      'liso',
      [
        [-ancho / 2, 0, hondo / 2 - VUELO - 0.1],
        [ancho / 2, 0, hondo / 2 - VUELO - 0.1],
        [ancho / 2, 0, hondo / 2],
        [-ancho / 2, 0, hondo / 2]
      ],
      { col: '#8b9698' }
    );
    construye.cuerpo(taller, {
      w: ancho,
      d: hondo,
      h: alto - ALTO_BAJO,
      col: PANEL,
      mat: 'liso',
      tope: 1,
      s: [pared(ancho)],
      e: [pared(hondo)],
      o: [pared(hondo)],
      n: [1, 4].map(y => construye.datosVentana(0, y, ancho - 2, 1.4, { ...vidriado, hojas: 5 }))
    });
    for (const [cara, largo] of [
      ['s', ancho],
      ['e', hondo],
      ['o', hondo]
    ])
      taller.lado(cara, ancho, hondo, () => parasolesDelNorte(taller, largo, alto - ALTO_BAJO));
    taller.lado('s', ancho, hondo, () => {
      taller.caja('metal', 0, -0.12, 0.05, ancho + 0.2, 0.56, 0.12, { col: PETROLEO, sin: 'n', piso: 1, fijo: 1 });
      taller.letras('BANCO NORTE', 0, -0.06, 0.12, 0.42, '#f0ede2', { w: 3.1 });
    });
  });
}
export function bancoNorte(taller, { ancho, fondo }, construye) {
  const alto = 10.2,
    { datosVentana, datosPuerta } = construye,
    vidriado = { tipo: 2, marco: HIERRO, mmat: 'metal', alf: 0 },
    puertaX = ancho * PARTE_DE_LA_PUERTA;
  construye.cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: ALTO_BAJO,
    col: PANEL,
    zoc: { h: 0.4, mat: 'piedra', col: '#5d6466' },
    s: [
      datosVentana(-ancho * 0.13, 0.45, ancho * 0.44, 3.1, { ...vidriado, hojas: 3 }),
      datosPuerta(puertaX, 2, 3.2, { tipo: 'vidrio', piso: 2, marco: HIERRO })
    ],
    e: [datosVentana(-0.8, 0.45, 5, 3.1, { ...vidriado, hojas: 4 })],
    n: [datosPuerta(1.5, 1, 2.2, { col: '#5a6164', mat: 'liso' })]
  });
  plantaAltaDelNorte(taller, { ancho, fondo, alto, vidriado }, construye);
  taller.lado('s', ancho, fondo, () => {
    ponMarquesina(taller, { x: puertaX, y: 3.45, w: 2.5, sale: 1.3, alto: 0.14 }, '#5d6466');
    ponJuntas(taller, { desde: -ancho / 2, hasta: ancho / 2, cortes: [-ancho * 0.37, ancho * 0.12], y0: 0.4, y1: ALTO_BAJO }, '#8b9698');
  });
  taller.caja('liso', ancho / 2 - 0.55, 0, fondo / 2 + 0.36, 0.5, alto + 1.6, 1.6, { col: PETROLEO, fijo: 1 });
  construye.azotea(taller, ancho, fondo, alto, { p: 0.6, mat: 'liso', col: PANEL, cop: PETROLEO });
  taller.caja('metal', -1.2, alto, -0.8, 3.1, 1.7, 2.8, { col: ACERO, fijo: 1 });
  construye.equipo(taller, 1.8, alto + 0.05, -1.6, 1.5, 1, 1.1);
  ponCajeroYBolardos(taller, { ancho, fondo }, { x: -ancho * 0.41, w: 0.8, sale: 0.14 }, PETROLEO);
}
// láminas de acero de canto, delante del vidrio: dan sombra y ritmo a la caja
function parasolesDelNorte(taller, largo, alto) {
  for (const y of [0.32, alto - 0.68]) taller.caja('metal', 0, y, 0.2, largo, 0.1, 0.4, { col: ACERO, sin: 'n', piso: 1, fijo: 1 });
  if (!taller.d) return;
  const cuantas = round(largo / 0.52);
  for (let i = 0; i <= cuantas; i++)
    taller.caja('metal', -largo / 2 + 0.06 + ((largo - 0.12) * i) / cuantas, 0.42, 0.2, 0.05, alto - 1.1, 0.34, { col: ACERO, sin: 'nt' });
}

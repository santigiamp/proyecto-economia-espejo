/* Economía Espejo en 3D · Los edificios de las dos constructoras. La oficina muestra lo que sabe hacer: hormigón, ladrillo y vidrio.
   El galpón es de chapa, con su portón. El terreno, la grúa y las máquinas de cada una se arman en edificios.js. */
import { ponMarquesina, ponVentanaCorrida } from './piezas-de-edificio.js';

const HORMIGON = '#bdb8ad',
  NARANJA = '#b9602b',
  OSCURO = '#2f3436',
  CLARO = '#e3ddcf';

// ───── la oficina: esqueleto de hormigón a la vista, ladrillo entre las vigas y vidrio abajo ─────
const LOSAS = [2.72, 5.3],
  ALTO_LOSA = 0.32;

function esqueletoDeHormigon(taller, ancho, fondo) {
  const saliente = 0.35;
  for (const y of LOSAS)
    taller.caja('hormigon', 0, y, 0.1, ancho + 0.4, ALTO_LOSA, fondo + 0.2 + saliente, { col: HORMIGON, fijo: 1, piso: 1 });
  for (const cara of ['s', 'n'])
    taller.lado(cara, ancho, fondo, () => {
      for (const lado of [-1, 1])
        taller.caja('hormigon', lado * (ancho / 2 - 0.14), 0, 0.07, 0.28, LOSAS[1], 0.14, { col: HORMIGON, sin: 'n' });
    });
}
function frenteDeLaOficina(taller, ancho, fondo) {
  taller.lado('s', ancho, fondo, () => {
    // la columna del medio está solo abajo: arriba la ventana va de lado a lado
    taller.caja('hormigon', 0.62, 0, 0.07, 0.28, LOSAS[0], 0.14, { col: HORMIGON, sin: 'n' });
    ponVentanaCorrida(taller, { x: 0, y: 3.75, w: 3.9, h: 1.3 }, { col: CLARO, colCortina: '#d9d2c2', material: 'metal', sale: 0.24 });
    taller.caja('metal', -0.3, LOSAS[0] - 0.02, 0.4, 3.9, 0.62, 0.08, { col: NARANJA, fijo: 1, piso: 1 });
    taller.letras('CONSTRUCTORA', -0.3, LOSAS[0] + 0.05, 0.45, 0.5, '#f4efe2', { w: 3.5 });
    if (!taller.d) return;
    taller.caja('lampara', 1.4, LOSAS[0] - 0.03, 0.25, 0.5, 0.03, 0.12, { col: '#f3ecd8', piso: 1 });
    taller.caja('metal', 2.13, 1.3, 0.03, 0.24, 0.3, 0.05, { col: NARANJA, sin: 'n' });
  });
}
export function oficinaDeLaConstructora(taller, { ancho, fondo }, construye) {
  const { datosVentana, datosPuerta } = construye,
    alto = LOSAS[1] + ALTO_LOSA,
    vidrio = { marco: OSCURO, mmat: 'metal', tipo: 2 },
    arriba = { x: 0, y: 3.75, w: 3.9, h: 1.3 };
  construye.cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: alto,
    mat: 'ladrillo',
    col: '#ffffff',
    tope: 1,
    zoc: { h: 0.3, mat: 'hormigon', col: '#a5a198' },
    s: [
      datosVentana(-0.95, 0.42, 2.7, 2.1, { ...vidrio, hojas: 3, trav: [0.75], alf: 0 }),
      datosPuerta(1.4, 1, 2.35, { tipo: 'vidrio', piso: 2, hojas: 1, marco: OSCURO }),
      datosVentana(arriba.x, arriba.y, arriba.w, arriba.h, { ...vidrio, hojas: 4, alf: 0 })
    ],
    e: [datosVentana(0, 3.75, 2, 1.3, { ...vidrio, hojas: 2 })],
    o: [datosVentana(0, 1, 1.6, 1.3, { ...vidrio, hojas: 2 }), datosVentana(0, 3.75, 2, 1.3, { ...vidrio, hojas: 2 })],
    n: [datosPuerta(1.4, 0.95, 2.1, { col: '#6b7072', mat: 'liso' }), datosVentana(-1, 3.9, 1.6, 1, { ...vidrio, hojas: 2 })]
  });
  esqueletoDeHormigon(taller, ancho, fondo);
  frenteDeLaOficina(taller, ancho, fondo);
  construye.equipo(taller, -1, alto + 0.02, -0.3, 1.2, 0.8, 0.9);
  if (taller.d) construye.baranda(taller, -ancho / 2, ancho / 2, alto, fondo / 2 + 0.2);
}

// ───── el galpón: chapa pintada, esquineros claros, cartel de tablero y alero sobre el portón ─────
const PORTON_DEL_GALPON = { x: 0.9, w: 3, h: 3 };

function escaleraApoyada(taller, x, alto) {
  const pie = 0.75;
  for (const lado of [-0.2, 0.2])
    taller.tubo(
      'metal',
      [
        [x + lado, 0, pie],
        [x + lado, alto, 0.05]
      ],
      0.025,
      5,
      { col: '#b9bdbb' }
    );
  const peldaños = Math.round(alto / 0.3);
  for (let i = 1; i < peldaños; i++) {
    const parte = i / peldaños;
    taller.caja('metal', x, alto * parte, pie + (0.05 - pie) * parte, 0.4, 0.03, 0.04, { col: '#b9bdbb', piso: 1 });
  }
}
export function frenteDeLaConstructora(taller, { ancho, fondo, alto }) {
  const { x, w: anchoPorton, h: altoPorton } = PORTON_DEL_GALPON;
  taller.lado('s', ancho, fondo, () => {
    taller.caja('metal', 0.35, 3.42, 0.05, 4.1, 0.76, 0.08, { col: '#26394b', sin: 'n', fijo: 1 });
    taller.letras('CONSTRUCTORA', 0.35, 3.5, 0.1, 0.6, '#f0ebdd', { w: 3.7 });
    ponMarquesina(taller, { x, y: altoPorton + 0.12, w: anchoPorton + 0.4, sale: 0.8, alto: 0.12 }, '#8d9798');
    if (!taller.d) return;
    for (const lado of [-1, 1])
      taller.caja('metal', x + lado * (anchoPorton / 2 + 0.12), 0, 0.06, 0.12, altoPorton + 0.12, 0.12, { col: '#d9b23c', sin: 'n' });
    escaleraApoyada(taller, -0.95, 2.9);
  });
  if (!taller.d) return;
  for (const cara of ['s', 'n'])
    taller.lado(cara, ancho, fondo, () => {
      for (const lado of [-1, 1])
        taller.caja('metal', lado * (ancho / 2 - 0.05), 0.5, 0.025, 0.16, alto - 0.5, 0.05, { col: CLARO, sin: 'n' });
    });
}

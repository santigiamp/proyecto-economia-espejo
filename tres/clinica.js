/* Economía Espejo en 3D · La clínica. Tres plantas claras con tiras de ventanas, una banda de listones de madera, la escalera en un paño de vidrio
   y la cruz en una pantalla alta que se ve de lejos. La puerta queda en el medio del frente. */
import { ponJuntas, ponMarquesina, ponPasamanos, ponVentanaCorrida } from './piezas-de-edificio.js';
const { round } = Math;

const ALTO = 10.4,
  PISOS = [4.35, 7.4],
  ALTO_VENTANA = 1.6,
  PARED = '#e4ebe8',
  BLANCO = '#f1f2ec',
  VERDE = '#2f6d66',
  ALUMINIO = '#dfe2df',
  PANTALLA = { w: 1.3, sale: 0.55 };

const comoVentana = vano => ({ k: 'ventana', ...vano, hojas: round(vano.w / 1.05), tipo: 2, marco: ALUMINIO, mmat: 'metal', alf: 0 });
const tiraDeVanos = (x, ancho) => PISOS.map(y => ({ x, y, w: ancho, h: ALTO_VENTANA }));

function pantallaDeLaCruz(taller, ancho) {
  const x = ancho / 2 - PANTALLA.w / 2 + 0.1;
  taller.caja('liso', x, 0, PANTALLA.sale / 2, PANTALLA.w, ALTO + 1.7, PANTALLA.sale, { col: VERDE, fijo: 1 });
  taller.dibujo('cruz', x, ALTO + 0.3, PANTALLA.sale + 0.01, 1, '#eef0ea');
  taller.en(0, 0, PANTALLA.sale, 0, () =>
    ponJuntas(taller, { desde: x - PANTALLA.w / 2, hasta: x + PANTALLA.w / 2, alturas: [3.4, 6.5, 9.4] }, '#1f4f49')
  );
}
function listonesDeLaClinica(taller, ancho) {
  // entre las dos tiras de ventanas, una banda de madera a listones
  const desde = -ancho / 2 + 0.15,
    hasta = ancho / 2 - PANTALLA.w - 0.1,
    y = PISOS[0] + ALTO_VENTANA + 0.16,
    alto = PISOS[1] - ALTO_VENTANA - PISOS[0] - 0.34;
  taller.caja('liso', (desde + hasta) / 2, y, 0.03, hasta - desde, alto, 0.05, { col: '#6b4c31', sin: 'n', fijo: 1 });
  if (!taller.d) return;
  const cuantos = round((hasta - desde) / 0.16);
  for (let i = 0; i < cuantos; i++)
    taller.caja('madera', desde + ((hasta - desde) * (i + 0.5)) / cuantos, y, 0.09, 0.09, alto, 0.08, {
      col: '#b98a5a',
      sin: 'nt',
      piso: 1
    });
}
function frentesDeLaClinica(taller, { ancho, fondo, tiras }) {
  for (const [cara, vanos] of Object.entries(tiras))
    taller.lado(cara, ancho, fondo, () => {
      for (const vano of vanos) ponVentanaCorrida(taller, vano, { col: BLANCO, colParteluz: '#d5dcd8', colCortina: '#dde3dc', sale: 0.16 });
      const medio = (cara === 'n' ? ancho : fondo) / 2;
      if (cara !== 's') ponJuntas(taller, { desde: -medio, hasta: medio, alturas: [3.5, 6.7] }, '#aab5b1');
    });
  taller.lado('s', ancho, fondo, () => {
    listonesDeLaClinica(taller, ancho);
    ponMarquesina(taller, { x: -0.55, y: 3.05, w: 5.4, sale: 1.7, alto: 0.24 }, BLANCO);
    taller.letras('CLÍNICA', -0.55, 3.42, 1.5, 0.56, VERDE);
    if (taller.d) for (const x of [-1.5, 0.4]) taller.caja('metal', x, 3.3, 1.48, 0.04, 0.3, 0.03, { col: ALUMINIO });
    pantallaDeLaCruz(taller, ancho);
  });
}
export function clinica(taller, lote, construye) {
  const ancho = lote.w * construye.METROS,
    fondo = lote.d * construye.METROS,
    { datosVentana, datosPuerta } = construye,
    anchoTira = ancho - PANTALLA.w - 0.75,
    tiras = {
      s: tiraDeVanos(-ancho / 2 + 0.3 + anchoTira / 2, anchoTira),
      e: tiraDeVanos(0, fondo - 1.6),
      o: tiraDeVanos(0, fondo - 1.6),
      n: tiraDeVanos(0, ancho - 2)
    },
    planta = { tipo: 2, marco: ALUMINIO, mmat: 'metal', trav: [0.7] };
  construye.pisoVereda(taller, ancho + 0.5, fondo + 1.3);
  taller.puerta = [0, fondo / 2 + 0.4];
  construye.cuerpo(taller, {
    w: ancho,
    d: fondo,
    h: ALTO,
    col: PARED,
    tope: 1,
    zoc: { h: 1, mat: 'losa', col: '#8fb0a8' },
    s: [
      datosVentana(-2.65, 1, 2.3, 1.95, { ...planta, hojas: 3 }),
      datosPuerta(0, 2.1, 2.8, { tipo: 'vidrio', piso: 2, marco: VERDE }),
      datosVentana(2, 1, 1.2, 1.95, planta),
      ...tiras.s.map(comoVentana)
    ],
    e: [datosVentana(0.6, 1.3, fondo - 3, 1.5, { ...planta, hojas: 4 }), ...tiras.e.map(comoVentana)],
    o: tiras.o.map(comoVentana),
    n: [datosPuerta(2, 1, 2.2, { col: '#8a9492', mat: 'liso' }), ...tiras.n.map(comoVentana)]
  });
  frentesDeLaClinica(taller, { ancho, fondo, tiras });
  for (const x of [-3, 1.9]) taller.cil('metal', x, 0.06, fondo / 2 + 1.5, 0.07, 3, 10, { col: ALUMINIO });
  taller.cornisa(
    ancho,
    fondo,
    ALTO - 0.05,
    [
      [0, 0],
      [0.34, 0],
      [0.34, 0.2],
      [0, 0.22]
    ],
    { col: BLANCO }
  );
  construye.azotea(taller, ancho, fondo, ALTO + 0.1, { p: 0.55, col: PARED, cop: '#e3e8e4', piso: 'hormigon', cpiso: '#b0aea6' });
  construye.equipo(taller, -1.6, ALTO + 0.15, -1.2, 2.2, 1.2, 1.3, 2);
  if (!taller.d) return;
  ponPasamanos(taller, [
    [1.25, 0.06, fondo / 2 + 0.2],
    [1.25, 0.06, fondo / 2 + 1.3]
  ]);
  construye.cantero(taller, -2.75, 0.06, fondo / 2 + 0.55, 2, 0.5, '#8fb0a8', ['#5d7a43', '#7a8f4a']);
}

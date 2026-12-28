/* Economía Espejo en 3D · Las piezas con que se arman los edificios grandes: tiras de ventanas, escaleras vidriadas, marquesinas y lo que hay en la entrada.
   Cada una se dibuja sola y no sabe en qué edificio está: las que van en una pared usan su marco (x a la derecha, y hacia arriba, z hacia afuera),
   las que van en el piso, el del terreno. En metros. Reciben el `taller` de edificios.js. De lejos dibujan solo lo que cambia la silueta. */
import { ponPersiana } from './piezas-de-casa.js';
const { max, round } = Math;

const caño = (taller, puntos, col, radio = 0.022) => taller.tubo('metal', puntos, radio, 5, { col });

// ───── ventanas ─────
// una tira de ventanas dentro de un marco de hormigón que sobresale, con parteluces hondos entre una y otra
export function ponVentanaCorrida(
  taller,
  { x, y, w: ancho, h: alto },
  { col, colParteluz = col, colCortina, material = 'revoque', sale = 0.2, paso = 1.05 }
) {
  const grueso = 0.12,
    paños = max(1, round(ancho / paso)),
    anchoPaño = ancho / paños;
  taller.caja(material, x, y - grueso, sale / 2, ancho + 2 * grueso, grueso, sale + 0.06, { col, sin: 'n', piso: 1, fijo: 1 });
  taller.caja(material, x, y + alto, sale / 2, ancho + 2 * grueso, grueso, sale, { col, sin: 'n', piso: 1, fijo: 1 });
  for (const lado of [-1, 1])
    taller.caja(material, x + lado * (ancho / 2 + grueso / 2), y, sale / 2, grueso, alto, sale, { col, sin: 'nt', fijo: 1 });
  if (!taller.d) return;
  for (let i = 0; i < paños; i++) {
    const centro = x - ancho / 2 + anchoPaño * (i + 0.5);
    if (i) taller.caja(material, centro - anchoPaño / 2, y, sale / 2 - 0.06, 0.13, alto, sale + 0.08, { col: colParteluz, sin: 'nt' });
    ponPersiana(taller, { x: centro, y, w: anchoPaño - 0.15, h: alto }, taller.uno([0, 0, 0.2, 0.35, 0.35, 0.6]), colCortina);
  }
}

// paños de vidrio de piso a techo, partidos en vidrios chicos, con nervios que sobresalen entre uno y otro
export function vanosDeEscalera(cuantos, ancho, y, alto, marco) {
  const paso = ancho / cuantos;
  return Array.from({ length: cuantos }, (_, i) => ({
    k: 'ventana',
    x: -ancho / 2 + paso * (i + 0.5),
    y,
    w: paso - 0.26,
    h: alto,
    hojas: 2,
    trav: Array.from({ length: round(alto / 0.55) - 1 }, (_, j) => (j + 1) / round(alto / 0.55)),
    tipo: 2,
    marco,
    alf: 0,
    prof: 0.2
  }));
}
export function ponNervios(taller, cuantos, ancho, y, alto, col) {
  for (let i = 0; i <= cuantos; i++)
    taller.caja('revoque', -ancho / 2 + (ancho * i) / cuantos, y, 0.09, 0.2, alto, 0.18, { col, sin: 'n', fijo: 1 });
}

// las juntas entre paños de revoque: rayas finas y oscuras que le dan la medida a una pared lisa
export function ponJuntas(taller, { desde, hasta, alturas = [], cortes = [], y0 = 0, y1 = 0 }, col) {
  if (!taller.d) return;
  for (const altura of alturas) taller.caja('liso', (desde + hasta) / 2, altura, 0.002, hasta - desde, 0.025, 0.006, { col, sin: 'neotb' });
  for (const corte of cortes) taller.caja('liso', corte, y0, 0.002, 0.025, y1 - y0, 0.006, { col, sin: 'neotb' });
}

// ───── techos y entradas ─────
// losa que vuela sobre la entrada, con su borde de chapa, su cielo claro y sus luces
export function ponMarquesina(taller, { x, y, w: ancho, sale, alto = 0.32 }, col) {
  taller.caja('hormigon', x, y, sale / 2, ancho, alto, sale, { col, sin: 'n', fijo: 1, piso: 1 });
  if (!taller.d) return;
  taller.caja('metal', x, y + alto, sale / 2, ancho + 0.08, 0.05, sale + 0.04, { col: '#8b9192', sin: 'n', piso: 1 });
  const luces = max(2, round(ancho / 1.6));
  for (let i = 0; i < luces; i++)
    taller.caja('lampara', x - ancho / 2 + (ancho * (i + 0.5)) / luces, y - 0.025, sale * 0.6, 0.34, 0.03, 0.34, {
      col: '#f3ecd8',
      piso: 1
    });
}
// baranda de dos caños que acompaña una rampa o un desnivel
export function ponPasamanos(taller, puntos, col = '#c3c8c8') {
  if (!taller.d) return;
  for (const alto of [0.55, 0.92])
    caño(
      taller,
      puntos.map(([x, y, z]) => [x, y + alto, z]),
      col
    );
  for (const [x, y, z] of puntos)
    caño(
      taller,
      [
        [x, y, z],
        [x, y + 0.92, z]
      ],
      col
    );
}
export function ponBolardo(taller, x, y, z, col = '#e4e3dc', faja = '#a33a32') {
  if (!taller.d) return;
  taller.cil('metal', x, y, z, 0.075, 0.78, 9, { col });
  taller.cil('metal', x, y + 0.56, z, 0.08, 0.1, 9, { col: faja, tapa: 0 });
}
// camión de tubos de oxígeno y tanque con su reja: lo que un hospital tiene en el fondo
export function ponTanqueDeOxigeno(taller, x, y, z) {
  taller.torno(
    'liso',
    x,
    y + 0.5,
    z,
    [
      [0, 0],
      [0.5, 0.12],
      [0.6, 0.4],
      [0.6, 2.5],
      [0.45, 2.85],
      [0, 3]
    ],
    14,
    { col: '#e9ebe8', suave: 1, fijo: 1 }
  );
  if (!taller.d) return;
  for (const lado of [-0.4, 0.4])
    for (const hondo of [-0.4, 0.4]) taller.caja('metal', x + lado, y, z + hondo, 0.08, 0.75, 0.08, { col: '#8b9192' });
  taller.torno(
    'metal',
    x,
    y + 1.5,
    z,
    [
      [0.61, 0],
      [0.61, 0.18]
    ],
    14,
    { col: '#3f7f94' }
  );
}

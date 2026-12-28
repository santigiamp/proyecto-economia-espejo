/* Economía Espejo en 3D · Las piezas con que se arma el frente de una casa: persianas, rejas, puertas, portones, aleros, cercos y lo que cuelga.
   Cada una se dibuja sola en el marco de una pared (x a la derecha, y hacia arriba, z hacia afuera, en metros) y no sabe en qué casa está.
   Reciben el `taller` de edificios.js. De lejos dibujan solo lo que cambia la silueta. */
const { PI, sin: seno, cos: coseno, max, round } = Math;

export const HIERRO_DE_REJA = ['#1f2224', '#2c3a33', '#d9d6cc', '#4a2f26'];

const cara = (taller, material, [desdeX, desdeY], [hastaX, hastaY], z, opciones) =>
  taller.poli(
    material,
    [
      [desdeX, desdeY, z],
      [hastaX, desdeY, z],
      [hastaX, hastaY, z],
      [desdeX, hastaY, z]
    ],
    opciones
  );
const varilla = (taller, puntos, col, radio = 0.011) => taller.tubo('metal', puntos, radio, 3, { col });

// ───── lo que cierra o cuida una ventana ─────
// persiana de enrollar: «baja» dice qué parte del vidrio tapa
export function ponPersiana(taller, { x, y, w: ancho, h: alto }, baja, col) {
  if (!taller.d || baja <= 0) return;
  const desde = y + alto * (1 - baja);
  const tablillas = max(2, round((alto * baja) / 0.085)),
    paso = (alto * baja) / tablillas;
  cara(taller, 'liso', [x - ancho / 2, desde], [x + ancho / 2, y + alto], -0.075, { col, f: 0.5 });
  for (let i = 0; i < tablillas; i++)
    cara(taller, 'liso', [x - ancho / 2, desde + i * paso + 0.014], [x + ancho / 2, desde + (i + 1) * paso], -0.06, { col });
  taller.caja('metal', x, desde, -0.05, ancho, 0.05, 0.04, { col, sin: 'neo' });
}

// celosía: dos hojas de tablillas a cada lado, abiertas contra la pared
export function ponCelosias(taller, { x, y, w: ancho, h: alto }, col) {
  const hoja = ancho * 0.48;
  for (const lado of [-1, 1]) {
    const centro = x + lado * (ancho / 2 + hoja / 2 + 0.05);
    taller.caja('madera', centro, y - 0.02, 0.035, hoja, alto + 0.04, 0.05, { col, sin: 'n', fijo: 1 });
    if (!taller.d) continue;
    const tablillas = round(alto / 0.14);
    for (let i = 0; i < tablillas; i++)
      taller.caja('liso', centro, y + 0.06 + (i * (alto - 0.12)) / tablillas, 0.066, hoja - 0.14, 0.05, 0.02, { col, sin: 'neob' });
  }
}

function rejaRecta(taller, { x, y, w: ancho, h: alto }, col, saca = 0.07) {
  const barrotes = max(3, round(ancho / 0.13));
  for (let i = 0; i <= barrotes; i++) {
    const corre = x - ancho / 2 + (ancho * i) / barrotes;
    varilla(
      taller,
      [
        [corre, y, saca],
        [corre, y + alto, saca]
      ],
      col
    );
  }
  for (const parte of [0.04, 0.96]) taller.caja('metal', x, y + alto * parte - 0.015, saca, ancho + 0.05, 0.03, 0.014, { col, sin: 'eon' });
}
// los hierros se cruzan y hacen rombos
function rejaDeRombos(taller, { x, y, w: ancho, h: alto }, col, saca = 0.07) {
  const paso = 0.24,
    columnas = max(2, round(ancho / paso)),
    filas = max(2, round(alto / paso)),
    lugar = (columna, fila) => [x - ancho / 2 + (ancho * columna) / columnas, y + (alto * fila) / filas, saca];
  for (let suma = 1 - filas; suma < columnas; suma++) {
    const desde = max(0, -suma),
      hasta = Math.min(filas, columnas - suma);
    if (hasta <= desde) continue;
    varilla(taller, [lugar(suma + desde, desde), lugar(suma + hasta, hasta)], col, 0.009);
    varilla(taller, [lugar(columnas - suma - desde, desde), lugar(columnas - suma - hasta, hasta)], col, 0.009);
  }
  marcoDeReja(taller, { x, y, w: ancho, h: alto }, col, saca);
}
function marcoDeReja(taller, { x, y, w: ancho, h: alto }, col, saca) {
  for (const altura of [0, alto - 0.03]) taller.caja('metal', x, y + altura, saca, ancho + 0.04, 0.03, 0.02, { col, sin: 'n' });
  for (const lado of [-1, 1]) taller.caja('metal', x + (lado * ancho) / 2, y, saca, 0.03, alto, 0.02, { col, sin: 'ntb' });
}
// barrotes con una fila de aros arriba, como las de herrero
function rejaDeAros(taller, vano, col, saca = 0.08) {
  const { x, y, w: ancho, h: alto } = vano,
    cantidad = max(2, round(ancho / 0.26)),
    radio = ancho / cantidad / 2 - 0.012,
    altoRecto = alto - radio * 2 - 0.04;
  rejaRecta(taller, { x, y, w: ancho, h: altoRecto }, col, saca);
  for (let i = 0; i < cantidad; i++) {
    const centroX = x - ancho / 2 + (ancho * (i + 0.5)) / cantidad,
      centroY = y + altoRecto + radio + 0.01,
      aro = Array.from({ length: 9 }, (_, j) => [centroX + coseno((j * PI) / 4) * radio, centroY + seno((j * PI) / 4) * radio, saca]);
    varilla(taller, aro, col, 0.009);
  }
  marcoDeReja(taller, vano, col, saca);
}
// barrotes horizontales, de los años de líneas rectas
function rejaDeLineas(taller, vano, col, saca = 0.07) {
  const { x, y, w: ancho, h: alto } = vano,
    filas = max(3, round(alto / 0.16));
  for (let i = 1; i < filas; i++)
    varilla(
      taller,
      [
        [x - ancho / 2, y + (alto * i) / filas, saca],
        [x + ancho / 2, y + (alto * i) / filas, saca]
      ],
      col
    );
  marcoDeReja(taller, vano, col, saca);
}
const REJAS = { recta: rejaRecta, rombos: rejaDeRombos, aros: rejaDeAros, lineas: rejaDeLineas };
export function ponReja(taller, vano, clase, col) {
  if (taller.d && REJAS[clase]) REJAS[clase](taller, vano, col);
}

// ───── aleros y toldos ─────
// losa de hormigón que vuela sobre la puerta o todo el frente
export function ponLosaVolada(taller, x, y, ancho, sale, col) {
  taller.caja('hormigon', x, y, sale / 2, ancho, 0.13, sale, { col, piso: 1, fijo: 1, sin: 'n' });
}
// el alero de chapa que tapa el borde del techo en los frentes chatos
export function ponAleroDeChapa(taller, x, y, ancho, alto, sale, col) {
  const medio = ancho / 2,
    punta = lado => [
      [x + lado * medio, y, 0.02],
      [x + lado * medio, y, sale],
      [x + lado * medio, y + alto, 0.1]
    ];
  taller.poli(
    'chapa',
    [
      [x - medio, y, sale],
      [x + medio, y, sale],
      [x + medio, y + alto, 0.1],
      [x - medio, y + alto, 0.1]
    ],
    { col }
  );
  taller.poli('liso', punta(1).reverse(), { col });
  taller.poli('liso', punta(-1), { col });
  if (!taller.d) return;
  taller.poli(
    'madera',
    [
      [x - medio, y, 0.02],
      [x + medio, y, 0.02],
      [x + medio, y, sale],
      [x - medio, y, sale]
    ],
    { col: '#b99f7b', f: 0.6 }
  );
  taller.caja('liso', x, y - 0.05, sale, ancho + 0.04, 0.14, 0.04, { col, sin: 'n' });
}

// el escuadra de madera que sostiene un techo que sobresale: «sale» es cuánto
export function ponMensula(taller, x, y, sale, col) {
  if (!taller.d) return;
  taller.caja('madera', x, y - 0.6, 0.05, 0.1, 0.6, 0.1, { col, sin: 'n' });
  taller.caja('madera', x, y - 0.1, sale / 2, 0.1, 0.1, sale, { col, sin: 'n' });
  taller.tubo(
    'liso',
    [
      [x, y - 0.52, 0.08],
      [x, y - 0.08, sale - 0.06]
    ],
    0.045,
    4,
    { col }
  );
}

// ───── portones ─────
// tablas acostadas con una luz entre una y otra
export function ponPortonDeLamas(taller, { x, y = 0, w: ancho, h: alto }, col) {
  if (!taller.d) return;
  const lamas = round(alto / 0.16);
  for (let i = 0; i < lamas; i++)
    taller.caja('madera', x, y + 0.03 + (i * (alto - 0.1)) / lamas, -0.09, ancho - 0.16, (alto - 0.1) / lamas - 0.025, 0.04, {
      col,
      sin: 'neo'
    });
}
// la hilera de vidrios chicos en lo alto de un portón pintado
export function ponVidriosDePorton(taller, { x, w: ancho, h: alto }, cuantos = 4) {
  if (!taller.d) return;
  const paso = (ancho - 0.3) / cuantos;
  for (let i = 0; i < cuantos; i++) {
    const centro = x - (ancho - 0.3) / 2 + paso * (i + 0.5);
    taller.cristal(centro, alto - 0.55, paso - 0.16, 0.34, -0.085, { luz: 0.2 });
  }
}

// ───── el frente del terreno ─────
// un tramo de cerco entre dos lugares de la línea de la vereda
const CERCOS = {
  pared(taller, desde, hasta, z, { material, col }) {
    taller.caja(material, (desde + hasta) / 2, 0, z, hasta - desde, 0.62, 0.18, { col, fijo: 1 });
    taller.caja('hormigon', (desde + hasta) / 2, 0.62, z, hasta - desde + 0.06, 0.06, 0.26, { col: '#c9c2b4', piso: 1 });
  },
  reja(taller, desde, hasta, z, datos) {
    CERCOS.pared(taller, desde, hasta, z, datos);
    if (!taller.d) return;
    const vano = { x: (desde + hasta) / 2, y: 0.7, w: hasta - desde - 0.08, h: 0.95 };
    rejaRecta(taller, vano, datos.hierro, z);
  },
  ligustro(taller, desde, hasta, z) {
    const matas = max(1, round((hasta - desde) / 0.5));
    for (let i = 0; i < matas; i++)
      taller.mata(desde + ((hasta - desde) * (i + 0.5)) / matas, 0, z - 0.05, 0.42, taller.entre(0.85, 1), '#46683a', 7, 0.3);
  }
};
export function ponCerco(taller, clase, tramos, z, datos) {
  if (!CERCOS[clase]) return;
  for (const [desde, hasta] of tramos) {
    if (hasta - desde < 0.25) continue;
    CERCOS[clase](taller, desde, hasta, z, datos);
    if (clase === 'ligustro') continue;
    for (const x of [desde, hasta])
      taller.caja(datos.material, x, 0, z, 0.3, clase === 'reja' ? 1.72 : 0.86, 0.3, { col: datos.col, fijo: 1 });
  }
}

// pilar de la luz, con su medidor y el caño por donde entra el cable
export function ponPilarDeLuz(taller, x, z, material, col) {
  if (!taller.d) return;
  taller.caja(material, x, 0, z, 0.46, 1.75, 0.34, { col });
  taller.caja('hormigon', x, 1.75, z, 0.54, 0.07, 0.42, { col: '#c9c2b4', piso: 1 });
  taller.caja('metal', x, 1.05, z + 0.17, 0.26, 0.38, 0.05, { col: '#a7adab', sin: 'n' });
  varilla(
    taller,
    [
      [x, 1.8, z],
      [x, 2.9, z],
      [x, 3.02, z + 0.1],
      [x, 2.92, z + 0.18]
    ],
    '#8f9694',
    0.022
  );
}
// la puertita del medidor de gas, al ras de la pared
export function ponMedidorDeGas(taller, x) {
  if (!taller.d) return;
  taller.caja('metal', x, 0.35, 0.02, 0.42, 0.56, 0.03, { col: '#d5d3cb', sin: 'n' });
  taller.caja('metal', x, 0.6, 0.04, 0.12, 0.03, 0.01, { col: '#6f7674', sin: 'n' });
}

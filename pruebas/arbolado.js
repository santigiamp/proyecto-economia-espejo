/* Economía Espejo · pruebas del arbolado de la avenida: que esté de los dos lados y no tape puertas, esquinas ni faroles.
   Uso: node pruebas/arbolado.js [semilla] */
'use strict';
const { abre, pueblo, juez } = require('./carga.js'),
  SEMILLA = +process.argv[2] || 7,
  AVENIDA = 9,
  MINIMO_POR_LADO = 8, // unas dos cuadras con un árbol cada ocho metros
  LIBRE_EN_LA_PUERTA = 0.35, // en casillas, a cada lado: entra una persona con lugar de sobra
  LIBRE_EN_LA_ESQUINA = 0.9,
  LIBRE_DEL_FAROL = 0.3,
  ENTRE_ARBOLES = 0.75,
  informe = juez(`Arbolado, semilla ${SEMILLA}`),
  { w: ventana, M: Motor } = abre(SEMILLA, 'pueblo/figuras.js', 'pueblo/pueblo.js'),
  mapa = ventana.Pueblo;
mapa.world = pueblo(Motor, SEMILLA);
const datos = mapa.datos3(),
  enLaVereda = datos.TREES.filter(arbol => arbol[4] && Math.abs(arbol[1] - AVENIDA) < 0.5),
  puertas = Object.values(datos.PLACES)
    .filter(lugar => lugar.road === AVENIDA && lugar.acc)
    .map(lugar => lugar.acc[0]);

const alNorte = enLaVereda.filter(arbol => arbol[1] < AVENIDA).length,
  alSur = enLaVereda.length - alNorte;
informe.ve(Math.min(alNorte, alSur) >= MINIMO_POR_LADO, `hay árboles de los dos lados de la avenida (${alNorte} y ${alSur})`);
informe.ve(
  !enLaVereda.some(([x, y]) => puertas.some(puerta => Math.abs(puerta[0] - x) < LIBRE_EN_LA_PUERTA && Math.abs(puerta[1] - y) < 0.8)),
  'ninguno tapa una puerta'
);
informe.ve(!enLaVereda.some(([x]) => datos.XS.some(calle => Math.abs(calle - x) < LIBRE_EN_LA_ESQUINA)), 'ninguno está en una esquina');
informe.ve(
  !enLaVereda.some(([x, y]) => datos.LAMPS.some(farol => Math.hypot(farol[0] - x, farol[1] - y) < LIBRE_DEL_FAROL)),
  'ninguno está pegado a un farol'
);
informe.ve(
  !enLaVereda.some((arbol, i) => enLaVereda.slice(i + 1).some(otro => Math.hypot(otro[0] - arbol[0], otro[1] - arbol[1]) < ENTRE_ARBOLES)),
  'ninguno está encima de otro'
);
informe.fin();

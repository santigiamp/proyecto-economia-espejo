/* Economía Espejo · pruebas de las casas comunes: que cada una salga siempre igual, que las vecinas no se repitan, que la receta mande y que nada tape la entrada.
   Uso: node pruebas/casas-comunes.js [semilla] */
'use strict';
const fs = require('fs'),
  path = require('path'),
  { abre, pueblo, juez } = require('./carga.js'),
  SEMILLA = +process.argv[2] || 7,
  METROS = 6, // una casilla del mapa
  PASO_DE_LA_PUERTA = 0.5, // metros a cada lado del medio que tienen que quedar libres para entrar
  PASO_DEL_AUTO = 1.3,
  informe = juez(`Casas comunes, semilla ${SEMILLA}`);

function abreElMapa(casas) {
  const { w: ventana, M: Motor } = abre(SEMILLA, 'pueblo/figuras.js', 'pueblo/pueblo.js'),
    W = pueblo(Motor, SEMILLA);
  if (casas) W.lug = Motor.lugar({ casas });
  ventana.Pueblo.world = W;
  const datos = ventana.Pueblo.datos3(),
    comunes = Object.keys(datos.PLACES).filter(id => datos.PLACES[id].t === 'casa' && datos.PLACES[id].k === 'medio');
  return { Motor, datos, comunes, manera: Object.fromEntries(comunes.map(id => [id, datos.manera(id)])) };
}
// un taller que no dibuja: anota las cajas que se ponen delante del frente
function tallerQueAnota(semilla, detalle = 1) {
  let dado = semilla * 7919 + 1;
  const cajas = [],
    nada = () => {};
  let deFrente = false;
  const azar = () => (dado = (dado * 16807) % 2147483647) / 2147483647,
    taller = {
      d: detalle,
      R: azar,
      uno: lista => lista[Math.floor(azar() * lista.length)],
      entre: (desde, hasta) => desde + azar() * (hasta - desde)
    };
  taller.lado = (cara, ancho, fondo, dibuja) => {
    deFrente = cara === 's';
    dibuja();
    deFrente = false;
  };
  taller.en = (x, y, z, giro, dibuja) => dibuja();
  taller.caja = (material, x, y, z, ancho, alto, fondo, pintura = {}) =>
    deFrente && cajas.push({ x, y, z: z + fondo / 2, ancho, alto, material, col: pintura.col });
  taller.mata = (x, y, z, radio, alto) => deFrente && cajas.push({ x, y, z, ancho: radio * 2, alto });
  for (const trazo of ['poli', 'tubo', 'cristal']) taller[trazo] = nada;
  return { taller, cajas };
}
// las dos partes son módulos del navegador, sin nada de 3D adentro: acá se juntan en uno solo para que Node los abra
function traeElDibujo() {
  const [piezas, casa] = ['piezas-de-casa.js', 'casa-de-barrio.js'].map(archivo =>
    fs.readFileSync(path.join(__dirname, '../tres', archivo), 'utf8')
  );
  const juntas = piezas + casa.replace(/^import \{[\s\S]*?\} from .*;$/m, '').replace(/^const \{.*\} = Math;$/m, '');
  return import('data:text/javascript,' + encodeURIComponent(juntas));
}
const estorba = (caja, medio, paso) => caja.z > 0.13 && caja.y < 2 && caja.alto > 0.12 && Math.abs(caja.x - medio) < caja.ancho / 2 + paso;

const normal = abreElMapa(),
  otraVez = abreElMapa(),
  maneras = Object.keys(normal.Motor.MANERAS_DE_CONSTRUIR),
  cuantas = mapa => maneras.map(manera => mapa.comunes.filter(id => mapa.manera[id] === manera).length);
informe.ve(JSON.stringify(normal.manera) === JSON.stringify(otraVez.manera), 'la misma semilla da las mismas casas');
informe.ve(
  cuantas(normal).every(cantidad => cantidad > 0),
  `hay casas de todas las maneras (${maneras.map((manera, i) => `${manera} ${cuantas(normal)[i]}`).join(', ')})`
);
{
  const { PLACES } = normal.datos,
    lindan = (una, otra) => una.q === otra.q && una.road === otra.road && Math.hypot(una.x - otra.x, una.y - otra.y) < 2,
    pares = normal.comunes
      .flatMap((id, i) => normal.comunes.slice(i + 1).map(otro => [id, otro]))
      .filter(([a, b]) => lindan(PLACES[a], PLACES[b])),
    iguales = pares.filter(([a, b]) => normal.manera[a] === normal.manera[b]).length;
  informe.ve(pares.length > 20 && iguales < pares.length * 0.12, `pocas vecinas son de la misma manera (${iguales} de ${pares.length})`);
}
{
  const deLadrillo = abreElMapa({ ladrillo: 10, moderna: 0 }),
    [antes, ahora] = [normal, deLadrillo].map(mapa => cuantas(mapa)[maneras.indexOf('ladrillo')]);
  informe.ve(ahora > antes * 2, `si la receta pide ladrillo, abunda (${antes} → ${ahora})`);
  informe.ve(cuantas(deLadrillo)[maneras.indexOf('moderna')] === 0, 'y la manera que la receta saca no aparece');
}
(async () => {
  const { casaDeBarrio } = await traeElDibujo(),
    construye = { METROS };
  for (const cuerpo of ['cuerpo', 'azotea', 'dosAguas', 'cuatroAguas', 'balaustrada', 'tanque', 'chimenea', 'antena', 'farol', 'aire'])
    construye[cuerpo] = taller => taller.d && taller.R(); // de cerca, los cuerpos tiran más dados que de lejos
  const tapadas = [],
    cambiadas = [];
  for (const id of normal.comunes)
    for (const manera of maneras) {
      const lote = normal.datos.PLACES[id],
        medidas = {
          w: lote.w * METROS,
          d: lote.d * METROS,
          i: lote.i || 0,
          px: (lote.w * 0.42 + 0.15 - lote.w / 2) * METROS,
          gx: (lote.w / 2 - 0.33) * METROS
        },
        { taller, cajas } = tallerQueAnota(+id.replace(/\D/g, '') || 1);
      casaDeBarrio(taller, lote, medidas, { manera }, construye);
      if (cajas.some(caja => estorba(caja, medidas.px, PASO_DE_LA_PUERTA) || estorba(caja, medidas.gx, PASO_DEL_AUTO)))
        tapadas.push(`${id} ${manera}`);
      const lejos = tallerQueAnota(+id.replace(/\D/g, '') || 1, 0),
        deCerca = new Set(cajas.map(caja => JSON.stringify(caja)));
      casaDeBarrio(lejos.taller, lote, medidas, { manera }, construye);
      if (!lejos.cajas.every(caja => !caja.material || deCerca.has(JSON.stringify(caja)))) cambiadas.push(`${id} ${manera}`);
    }
  informe.ve(
    !tapadas.length,
    `nada tapa la puerta ni la cochera${tapadas.length ? `: ${tapadas.length}, como ${tapadas.slice(0, 5).join('; ')}` : ''}`
  );
  informe.ve(
    !cambiadas.length,
    `de lejos es la misma casa que de cerca${cambiadas.length ? `: ${cambiadas.length} cambian, como ${cambiadas.slice(0, 5).join('; ')}` : ''}`
  );
  informe.fin();
})();

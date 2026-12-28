/* Economía Espejo · prueba de los edificios: arma cada lugar de verdad, sin navegador, y mira que se pueda entrar, que de lejos sea el mismo y que salga siempre igual.
   Uso: node pruebas/edificios.js [semilla] */
'use strict';
const { registerHooks } = require('module'),
  { pathToFileURL } = require('url'),
  path = require('path'),
  { abre, pueblo, juez } = require('./carga.js'),
  SEMILLA = +process.argv[2] || 7,
  MEDIO_PASO = 0.4, // metros libres a cada lado del medio de la puerta
  CABEZA = 1.9,
  ESCALON = 0.85, // hasta acá es umbral o escalinata
  DETRAS = 0.27, // la pared está por lo menos a esto de donde se para quien entra
  DETRAS_DE_LA_CASILLA = 0.18, // en la planta de gas se entra pegado a la hoja
  DELANTE = 0.35, // y hacia la vereda
  PASO_DE_MUESTRA = 0.15,
  METROS = 6, // una casilla del mapa
  SIN_PUERTA_A_LA_VISTA = ['cong', 'puerto'], // la del Congreso está arriba de la escalinata; el muelle no tiene
  OTRA_ENTRADA = ['igl', 'aero', 'puerto'], // a la iglesia se entra desde la plaza; al avión y al barco, por el costado
  CERCA_DE_LA_PUERTA = 1, // en metros: hasta cuánto al costado de la hoja puede llegar quien entra
  informe = juez(`Edificios, semilla ${SEMILLA}`);

// lo único de Three.js que usan los edificios: guardar números y pasar un color a claridad pareja
const TRES_DE_MENTIRA = `
  export const SRGBColorSpace = 'srgb';
  export class TextureLoader {}
  export class Color { set(hex) { const entero = parseInt(String(hex).slice(1), 16);
      [this.r, this.g, this.b] = [entero >> 16, (entero >> 8) & 255, entero & 255].map(parte => (parte / 255) ** 2.2); return this; }
    getHSL(hsl) { return Object.assign(hsl, { h: this.r, s: this.g, l: this.b }); } setHSL(...partes) { [this.r, this.g, this.b] = partes; return this; } }
  export class Float32BufferAttribute { constructor(array, itemSize) { Object.assign(this, { array, itemSize, count: array.length / itemSize }); } }
  export class BufferGeometry { constructor() { this.attributes = {}; } setAttribute(nombre, dato) { this.attributes[nombre] = dato; return this; }
    setIndex(indice) { this.index = indice; return this; } computeBoundingSphere() {} computeBoundingBox() {} }`;
registerHooks({
  resolve: (nombre, donde, sigue) =>
    nombre === 'three' ? { url: 'data:text/javascript,' + encodeURIComponent(TRES_DE_MENTIRA), shortCircuit: true } : sigue(nombre, donde),
  load: (url, donde, sigue) => sigue(url, url.includes('/tres/') ? { ...donde, format: 'module' } : donde)
});

const largoDe = (desde, hasta) => Math.hypot(...desde.map((lugar, eje) => lugar - hasta[eje]));
// los puntos de un triángulo, a menos de PASO_DE_MUESTRA uno de otro
function* puntosDelTriangulo(una, otra, ultima) {
  const largo = Math.max(largoDe(una, otra), largoDe(otra, ultima), largoDe(ultima, una)),
    partes = Math.min(60, Math.ceil(largo / PASO_DE_MUESTRA));
  for (let i = 0; i <= partes; i++)
    for (let j = 0; j <= partes - i; j++)
      yield una.map((lugar, eje) => lugar + ((otra[eje] - lugar) * i) / partes + ((ultima[eje] - lugar) * j) / partes);
}
function* triangulosDe({ geo }) {
  const lugar = geo.attributes.position.array,
    orden = Array.from(geo.index.array || geo.index),
    punto = i => [lugar[i * 3], lugar[i * 3 + 1], lugar[i * 3 + 2]];
  for (let i = 0; i < orden.length; i += 3) yield orden.slice(i, i + 3).map(punto);
}
// qué material hay en el lugar donde se para quien está por entrar
function queTapaLaEntrada({ piezas, puerta }, id, fondo) {
  const [x, z] = puerta,
    detras = id === 'gas' ? DETRAS_DE_LA_CASILLA : Math.min(Math.max(DETRAS, z - fondo / 2 - 0.03), 0.6),
    miraAlEste = Math.abs(x) > Math.abs(z) && !z, // la iglesia da a la plaza
    enElPaso = ([puntoX, alto, puntoZ]) => {
      const [costado, frente] = miraAlEste ? [puntoZ - z, puntoX - x] : [puntoX - x, puntoZ - z];
      return Math.abs(costado) < MEDIO_PASO && alto > ESCALON && alto < CABEZA && frente > -detras && frente < DELANTE;
    };
  for (const pieza of piezas)
    for (const triangulo of triangulosDe(pieza)) {
      const cerca = [0, 2].every(eje => {
        const lados = triangulo.map(punto => punto[eje]);
        return Math.min(...lados) < puerta[eje / 2] + 1 && Math.max(...lados) > puerta[eje / 2] - 1;
      });
      if (!cerca) continue;
      for (const punto of puntosDelTriangulo(...triangulo)) if (enElPaso(punto)) return pieza.mat;
    }
  return null;
}
// a cuántos metros del medio del frente, hacia la derecha de quien sale, manda el mapa a la gente que entra
function dondeEntraLaGente({ PLACES, RIG, doblar }, id) {
  const [x, y] = doblar(...PLACES[id].acc[0]),
    marco = RIG[id];
  return ((x - marco.X) * marco.c + (y - marco.Y) * marco.s) * METROS;
}
const cuentaTriangulos = ({ piezas }) => piezas.reduce((suma, { geo }) => suma + (geo.index.array || geo.index).length / 3, 0),
  numerosDe = ({ piezas }) => piezas.flatMap(({ geo }) => Object.values(geo.attributes).flatMap(({ array }) => Array.from(array))),
  resume = (mal, dice) => (mal.length ? `${dice}: ${mal.length} no, como ${mal.slice(0, 6).join('; ')}` : dice);

(async () => {
  const { edificio } = await import(pathToFileURL(path.join(__dirname, '../tres/edificios.js'))),
    { w: ventana, M: Motor } = abre(SEMILLA, 'pueblo/figuras.js', 'pueblo/pueblo.js');
  ventana.Pueblo.world = pueblo(Motor, SEMILLA);
  const mapa = ventana.Pueblo.datos3(),
    { PLACES } = mapa,
    // la plaza y lo que no tiene paredes se arman en otro lado
    trabajos = Object.keys(PLACES).filter(id => !['casa', 'plaza', 'ext'].includes(PLACES[id].t) && id !== 'plaza' && id !== 'ext');
  const rotos = [],
    tapados = [],
    distintos = [],
    pesados = [],
    cambian = [],
    lejosDeLaPuerta = [];
  const revisa = (id, opciones, nombre) => {
    const arma = detalle => edificio(id, PLACES[id], { semilla: 5, detalle, ...opciones }),
      cerca = arma(1),
      lejos = arma(0),
      numeros = numerosDe(cerca);
    if (!numeros.length || !numeros.every(Number.isFinite)) return rotos.push(nombre);
    if (cerca.puerta) {
      const estorbo = !SIN_PUERTA_A_LA_VISTA.includes(id) && queTapaLaEntrada(cerca, id, PLACES[id].d * METROS);
      if (estorbo) tapados.push(`${nombre} (${estorbo})`);
      if (String(cerca.puerta) !== String(lejos.puerta)) distintos.push(`${nombre}, la puerta`);
    }
    if (Math.abs(cerca.alto - lejos.alto) > cerca.alto * 0.25)
      distintos.push(`${nombre}, el alto (${cerca.alto.toFixed(1)} y ${lejos.alto.toFixed(1)})`);
    if (cuentaTriangulos(lejos) > cuentaTriangulos(cerca) * 0.5) pesados.push(nombre);
    if (JSON.stringify(numerosDe(arma(1))) !== JSON.stringify(numeros)) cambian.push(nombre);
  };
  for (const id of trabajos) revisa(id, {}, id);
  const unLocal = trabajos.find(id => /^L\d/.test(id));
  if (unLocal) {
    for (const oficio of ['super', 'bar', 'tall', 'clin', 'tecno', 'esc', 'hosp', 'farm', 'uno que no existe'])
      revisa(unLocal, { rubro: oficio }, `local de ${oficio}`);
    revisa(unLocal, { cerrado: 1 }, 'local cerrado');
  }
  for (const id of trabajos.filter(lugar => !OTRA_ENTRADA.includes(lugar))) {
    const { puerta } = edificio(id, PLACES[id], { semilla: 5, detalle: 0 }),
      corrida = Math.abs(dondeEntraLaGente(mapa, id) - puerta[0]);
    if (corrida > CERCA_DE_LA_PUERTA) lejosDeLaPuerta.push(`${id} (${corrida.toFixed(1)} m)`);
  }
  informe.ve(!lejosDeLaPuerta.length, resume(lejosDeLaPuerta, 'la gente llega a la puerta que se ve'));
  informe.ve(trabajos.length > 30 && !rotos.length, resume(rotos, `se arman los ${trabajos.length} lugares`));
  informe.ve(!tapados.length, resume(tapados, 'nada tapa la entrada'));
  informe.ve(!distintos.length, resume(distintos, 'de lejos tiene la misma puerta y casi el mismo alto'));
  informe.ve(!pesados.length, resume(pesados, 'de lejos pesa menos de la mitad'));
  informe.ve(!cambian.length, resume(cambian, 'sale siempre igual'));
  informe.fin();
})();

/* Economía Espejo · la gente en 3D.
   const g = gente(T, { max: 400 }); escena.add(g.grupo);
   g.pon(lista)        cada cuadro: [{ id, x, y, z, rumbo, v, pose, asp, oficio, bolsa, valija, mochila, casa }]. Metros; rumbo = atan2(dz, dx): 0 mira al este, π/2 al sur.
                       Adentro de una casa además: asiento (alto), mira ([x, z] adónde mira), lecho (alto del colchón) y duerme. x, z es entonces donde apoya la cabeza.
                       Poses: parado, camina, charla, sentado, reza, trabaja, come, mate, lee, teclea, cocina, barre, dientes, piso, acuesta.
   g.cuadro(dt, cam)   después de pon: mueve los cuerpos y elige cuánto detalle lleva cada uno según la cámara.
   g.de(choque)        lo que devuelve un Raycaster sobre g.grupo → el id de la persona, o null.
   g.listo             promesa: se cumple cuando cargaron los cuerpos de respaldo y las caras. Hasta entonces no se ve a nadie.
   La distancia que recorre cada uno es la que mueve sus piernas: el pie que apoya queda clavado en el piso hasta que despega.
   Las caras: rostros.js mezcla los rasgos de cada uno y los deja en una textura; el sombreado corre los puntos de la cabeza, el pelo, las cejas y la barba.
   Los modelos se rehacen con modelos/hacer_gente.py. */
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { rostros } from './rostros.js';
import { copiaMovimiento, cuantoApoya, cuantosMovimientos, duraMovimiento, pideMovimientos, pisadaGrabada } from './movimientos.js';
import { creaPersonas } from './personas.js';
import { HUESOS, ANCHO, PROP, azar, lineal, pieza, luzDelCuerpo, GLSL_HUESOS, GLSL_PROPIO } from './esqueleto.js';

const acota = (x, minimo, maximo) => Math.max(minimo, Math.min(maximo, x)),
  mix = (desde, hasta, parte) => desde + (hasta - desde) * parte,
  suave = (desde, hasta, x) => {
    x = acota((x - desde) / (hasta - desde), 0, 1);
    return x * x * (3 - 2 * x);
  },
  MEDIA_VUELTA = Math.PI;
const SENT = new Set(['sentado', 'sienta', 'come', 'mate', 'lee', 'celu', 'teclea', 'piso', 'guitarra', 'teje', 'dibuja', 'arma', 'oye']); // poses en las que está sentado
const talla = edad => (edad >= 17 ? 1 : edad < 1 ? 0.4 : 0.47 + edad * 0.0312);

// ───── matrices de 3 × 3, por filas ─────
const giro = (y, x, z = 0) => {
  const cosY = Math.cos(y),
    senY = Math.sin(y),
    cosX = Math.cos(x),
    senX = Math.sin(x),
    cosZ = Math.cos(z),
    senZ = Math.sin(z);
  return [
    cosY * cosZ + senY * senX * senZ,
    -cosY * senZ + senY * senX * cosZ,
    senY * cosX,
    cosX * senZ,
    cosX * cosZ,
    -senX,
    -senY * cosZ + cosY * senX * senZ,
    senY * senZ + cosY * senX * cosZ,
    cosY * cosX
  ];
}; // Y · X · Z
const por = (A, B) => {
  const producto = new Array(9);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) producto[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j];
  return producto;
};
const aplica = (A, vector) => [
  A[0] * vector[0] + A[1] * vector[1] + A[2] * vector[2],
  A[3] * vector[0] + A[4] * vector[1] + A[5] * vector[2],
  A[6] * vector[0] + A[7] * vector[1] + A[8] * vector[2]
];
const mas = (uno, otro) => [uno[0] + otro[0], uno[1] + otro[1], uno[2] + otro[2]],
  men = (uno, otro) => [uno[0] - otro[0], uno[1] - otro[1], uno[2] - otro[2]],
  esc = (vector, factor) => [vector[0] * factor, vector[1] * factor, vector[2] * factor],
  pun = (uno, otro) => uno[0] * otro[0] + uno[1] * otro[1] + uno[2] * otro[2],
  lar = vector => Math.hypot(vector[0], vector[1], vector[2]),
  uni = vector => {
    const largoVector = lar(vector) || 1;
    return [vector[0] / largoVector, vector[1] / largoVector, vector[2] / largoVector];
  };
const cruz = (uno, otro) => [uno[1] * otro[2] - uno[2] * otro[1], uno[2] * otro[0] - uno[0] * otro[2], uno[0] * otro[1] - uno[1] * otro[0]];
const base = (eje, frente) => {
  frente = uni(men(frente, esc(eje, pun(frente, eje))));
  const costado = cruz(eje, frente);
  return [costado[0], eje[0], frente[0], costado[1], eje[1], frente[1], costado[2], eje[2], frente[2]];
}; // columnas: costado, a lo largo, adelante
const porT = (A, B) => {
  const producto = new Array(9);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) producto[i * 3 + j] = A[i * 3] * B[j * 3] + A[i * 3 + 1] * B[j * 3 + 1] + A[i * 3 + 2] * B[j * 3 + 2];
  return producto;
};

// ───── qué se pone cada uno ─────
const OFICIO = [
  ['cura', /p[áa]rroco|sacerdot|cura\b/i],
  ['policia', /polic|agente de seg|sereno|seguridad/i],
  ['salud', /m[ée]dic[oa]\b|enferm|farmac|veterin|odont|bioqu|laborat|cirug|pediatr|cl[íi]nic/i],
  ['docente', /maestr|docent|profesor|director[a]? de escuela|preceptor/i],
  [
    'obra',
    new RegExp(
      String.raw`alba[ñn]il|obra|constru|cantera|ladrill|electricist|estibador|operari|` +
        String.raw`petr[óo]le|perfor|soldador|planta|gru[íi]st|arquitect|ingenier|redes`,
      'i'
    )
  ],
  ['taller', /mec[áa]nic|chapist|torner|herrer|metal/i],
  ['limpieza', /barrend|limpieza|recolector|reciclad/i],
  ['campo', /pe[óo]n|rural|campo|agric|granj|tambero|tractor|hacienda|estancier|horticult|quint/i],
  ['cocina', /coc?iner|mozo|moza|panader|bar\b|pizzer|carnicer|verduler|almacen|feriant/i],
  ['tienda', /repositor|cajer|vendedor|s[úu]per|corral[óo]n|mostrador/i],
  ['chofer', /chofer|flet|colectiv|camioner|repartid|remis|taxi/i],
  [
    'oficina',
    new RegExp(
      String.raw`econom|contab|contador|administrat|abogad|gerent|banc|cuentas|juez|diputad|senador|president|` +
        String.raw`ministr|secretari|due[ñn]|empresar|inmobil|corredor|seguros|director|notari|escriban`,
      'i'
    )
  ]
];
const rubro = texto => {
  if (texto) for (const [clave, patron] of OFICIO) if (patron.test(texto)) return clave;
  return '';
};
const TELAS = [
  '#8a3b34',
  '#33566e',
  '#b08a4a',
  '#4d6449',
  '#5d4f6b',
  '#c9c4b8',
  '#2c3c55',
  '#8b4a5d',
  '#3f6663',
  '#a86a4c',
  '#7d8790',
  '#ded9cf',
  '#3a3d42',
  '#6b5a48'
];
const VESTIR = {
  azul: '#2f4258',
  gris: '#5c6266',
  caqui: '#8b7c5e',
  blanco: '#e6e6e1',
  negro: '#1d1e21',
  marino: '#20293a',
  celeste: '#a9bccc',
  jean: '#3a4a60',
  verde: '#4a5a44'
};
const claridadDe = color => {
  const numero = parseInt(color.slice(1), 16);
  return ((numero >> 16) * 0.3 + ((numero >> 8) & 255) * 0.55 + (numero & 255) * 0.15) / 255;
};
// quién es: con qué se sortea y la ropa todavía sin elegir
function arrancaRopa(persona) {
  const A = persona.asp || {},
    edad = A.edad === undefined ? 30 : A.edad,
    mujer = persona.mujer !== undefined ? persona.mujer : A.falda || ['largo', 'cola', 'rodete', 'melena'].includes(A.corte),
    id = typeof persona.id === 'number' ? persona.id : [...String(persona.id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7),
    sorteo = vez => azar(id * 131 + vez),
    uno = (lista, vez) => lista[Math.floor(sorteo(vez) * lista.length)],
    rubroOficio = edad < 16 ? '' : rubro(persona.oficio),
    nino = edad < 13,
    sexo = mujer && !nino ? 'F' : 'M';
  const ropa = {
    S: sexo,
    mujer,
    nino,
    a: edad,
    piezas: [],
    tono: A.piel || '#e2b088',
    pelo: A.pelo || '#4a2f1c',
    c1: A.arriba || uno(TELAS, 1),
    c2: A.abajo || '#2c3e5a',
    c3: '#c9c4b8',
    zap: A.zap || '#2b2b2e',
    dibujo: 0,
    denim: 0,
    barba: A.barba && !mujer ? 1 : !mujer && edad > 17 && sorteo(2) < 0.35 ? 0.45 : 0,
    r: rubroOficio,
    apaga: 1,
    luz: claridadDe(A.piel || '#e2b088')
  };
  return {
    persona,
    A,
    edad,
    mujer,
    nino,
    sexo,
    rubroOficio,
    sorteo,
    uno,
    ropa,
    piezas: ropa.piezas,
    som: '',
    arriba: '',
    abajo: '',
    pie: ''
  };
}

// la cara, el sombrero, el peinado y la barba
function ponePeloYGorro(caso) {
  const { A, edad, mujer, rubroOficio, sorteo, uno, ropa, piezas } = caso;
  piezas.push(
    'cab',
    'ceja' + (A.ceja !== undefined ? A.ceja : uno(mujer ? [0, 1, 3, 4, 7, 5] : [0, 3, 4, 5, 6, 7], 21)),
    'pesta' + (mujer && edad > 13 ? 1 : 0)
  );
  const corte = A.corte || 'corto',
    som =
      rubroOficio === 'obra'
        ? sorteo(3) < 0.7 && 'casco'
        : rubroOficio === 'policia'
          ? 'gorra'
          : rubroOficio === 'campo'
            ? sorteo(3) < 0.6 && 'sombrero'
            : rubroOficio === 'limpieza' || rubroOficio === 'chofer'
              ? sorteo(3) < 0.4 && 'gorra'
              : '';
  if (som) piezas.push(som);
  caso.som = som;
  const pelada = corte === 'pelado',
    PEINADOS = {
      corto: ['short02', 'short01', 'short04', 'short02'],
      raya: ['short03', 'short04', 'short04'],
      rulos: [claridadDe(ropa.tono) < 0.3 ? 'afro01' : 'short01', 'short01'],
      largo: ['long01'],
      melena: ['bob02', 'bob01', 'bob02'],
      cola: ['ponytail01', 'ponytail01', 'braid01'],
      rodete: ['rodete']
    };
  ropa.pelada = pelada;
  if ((edad >= 1 || sorteo(4) < 0.3) && !pelada) {
    const peinado = A.peinado || uno(PEINADOS[corte] || PEINADOS.corto, 22);
    piezas.push('pelo_' + (som && /afro|short01|bob|rodete/.test(peinado) ? (mujer && edad > 12 ? 'ponytail01' : 'short04') : peinado));
  }
  ropa.estilo = !mujer && edad > 17 ? (A.barba ? 1 + Math.floor(sorteo(23) * 3) : sorteo(24) < 0.14 && A.sombra === undefined ? 4 : 0) : 0;
  if (A.bigote) ropa.estilo = 5;
  if (ropa.estilo) piezas.push('barba');
  ropa.sombra = !mujer && edad > 16 ? (A.sombra !== undefined ? A.sombra : 0.08 + sorteo(25) * 0.5) : 0;
}

function dejaLisa(ropa) {
  ropa.dibujo = 0;
  ropa.apaga = 0;
}

// la ropa de entrecasa, la que se cambia después según el oficio
function sorteaPrendas(caso) {
  const { A, edad, mujer, nino, sorteo, ropa } = caso;
  caso.arriba = A.larga ? (sorteo(5) < 0.55 && edad > 4 ? 'campera' : 'camisa') : edad > 20 && sorteo(5) < 0.3 ? 'camisa' : 'remera';
  caso.abajo = A.falda && mujer && !nino ? 'pollera' : !A.larga && nino && sorteo(6) < 0.6 ? 'bermuda' : 'pantalon';
  caso.pie = 'zapato';
  ropa.denim = sorteo(7) < 0.55 ? 1 : 0;
  ropa.dibujo =
    caso.arriba === 'remera'
      ? sorteo(8) < 0.22
        ? 1
        : sorteo(8) < 0.4
          ? 3
          : 0
      : caso.arriba === 'camisa'
        ? sorteo(8) < 0.3
          ? 2
          : sorteo(8) < 0.45
            ? 1
            : 0
        : 0;
  if (A.ropa === 'buzo') {
    caso.arriba = 'campera';
    ropa.dibujo = 0;
  }
}

function vesteCura(caso) {
  const { ropa, piezas } = caso;
  piezas.push('sotanaM');
  ropa.c1 = VESTIR.negro;
  ropa.S = 'M';
  dejaLisa(ropa);
  caso.arriba = caso.abajo = '';
  ropa.zap = '#17171a';
}

function vestePolicia(caso) {
  const { A, ropa, piezas, sexo } = caso;
  caso.arriba = A.larga ? 'camisa' : 'remera';
  caso.abajo = 'pantalon';
  ropa.c1 = '#33435c';
  ropa.c2 = VESTIR.marino;
  ropa.c3 = VESTIR.marino;
  ropa.zap = '#141518';
  caso.pie = 'bota';
  piezas.push('cinto' + sexo);
  dejaLisa(ropa);
  ropa.denim = 0;
}

function vesteSalud(caso) {
  const { sorteo, ropa } = caso;
  caso.arriba = 'guardapolvo';
  caso.abajo = 'pantalon';
  ropa.c1 = VESTIR.blanco;
  ropa.c2 = sorteo(9) < 0.5 ? '#5d7f8c' : '#d5d9d8';
  ropa.zap = '#dcdcd6';
  dejaLisa(ropa);
  ropa.denim = 0;
}

function vesteDocente(caso) {
  const { sorteo, ropa } = caso;
  caso.arriba = sorteo(9) < 0.55 ? 'guardapolvo' : caso.arriba;
  if (caso.arriba === 'guardapolvo') {
    ropa.c1 = VESTIR.blanco;
    dejaLisa(ropa);
  }
}

function vesteObra(caso) {
  const { rubroOficio, sorteo, uno, ropa, piezas, sexo, som } = caso;
  caso.arriba = 'camisa';
  caso.abajo = 'pantalon';
  caso.pie = 'bota';
  ropa.c1 = uno([VESTIR.azul, VESTIR.gris, '#7c7f78', '#41576b'], 9);
  ropa.c2 = rubroOficio === 'taller' ? ropa.c1 : uno([VESTIR.azul, VESTIR.caqui, VESTIR.jean], 10);
  ropa.c3 = som === 'casco' ? uno(['#d9b23a', '#dfe0dc', '#d9b23a', '#b9502f'], 11) : '#c96a2b';
  ropa.zap = '#4a3728';
  if (rubroOficio === 'obra' && sorteo(12) < 0.65) piezas.push('chaleco' + sexo);
  dejaLisa(ropa);
}

function vesteLimpieza(caso) {
  const { ropa, piezas, sexo } = caso;
  caso.arriba = 'camisa';
  caso.abajo = 'pantalon';
  caso.pie = 'bota';
  ropa.c1 = '#4b6350';
  ropa.c2 = '#3c4d42';
  ropa.c3 = '#c96a2b';
  piezas.push('chaleco' + sexo);
  ropa.zap = '#26272a';
  dejaLisa(ropa);
  ropa.denim = 0;
}

function vesteCampo(caso) {
  const { sorteo, uno, ropa } = caso;
  caso.arriba = 'camisa';
  caso.abajo = 'pantalon';
  caso.pie = 'bota';
  ropa.dibujo = sorteo(8) < 0.5 ? 2 : 0;
  ropa.c1 = uno(['#8c9aa3', '#a79a80', '#7b4b42', '#5f6f5a', '#d6d0c2'], 9);
  ropa.c2 = uno([VESTIR.jean, VESTIR.caqui, '#54483a'], 10);
  ropa.c3 = '#c2a878';
  ropa.zap = '#3d2c20';
}

function vesteCocina(caso) {
  const { A, rubroOficio, uno, ropa, piezas, sexo } = caso;
  caso.arriba = A.larga || rubroOficio === 'cocina' ? 'camisa' : 'remera';
  ropa.c1 = rubroOficio === 'cocina' ? VESTIR.blanco : uno(['#52705e', '#6d3f3b', '#3c5268'], 9);
  caso.abajo = 'pantalon';
  ropa.c2 = rubroOficio === 'cocina' ? '#2a2b2f' : ropa.c2;
  ropa.c3 = rubroOficio === 'cocina' ? uno(['#26282c', '#6b2f2c', '#e2dfd6'], 9) : '#2f3a36';
  piezas.push('delantal' + sexo);
  dejaLisa(ropa);
}

function vesteChofer(caso) {
  const { ropa } = caso;
  caso.arriba = 'camisa';
  caso.abajo = 'pantalon';
  ropa.c1 = VESTIR.celeste;
  ropa.c2 = VESTIR.marino;
  ropa.c3 = VESTIR.marino;
  ropa.zap = '#1c1c20';
  dejaLisa(ropa);
  ropa.denim = 0;
}

function vesteOficina(caso) {
  const { sorteo, uno, ropa } = caso;
  if (sorteo(9) < 0.7) {
    caso.arriba = 'saco';
    ropa.c1 = uno(['#262b36', '#3a3b3f', '#4a4237', '#2c3442'], 10);
    ropa.c2 = caso.abajo === 'pollera' ? ropa.c1 : sorteo(11) < 0.6 ? ropa.c1 : '#34363b';
    ropa.c3 = uno(['#6b2b2f', '#2b3f5e', '#3f5648', '#4b4453'], 12);
    dejaLisa(ropa);
    ropa.denim = 0;
  } else caso.arriba = 'camisa';
  if (caso.abajo === 'bermuda') caso.abajo = 'pantalon';
  ropa.zap = '#1e1a18';
}

const UNIFORMES = {
  cura: vesteCura,
  policia: vestePolicia,
  salud: vesteSalud,
  docente: vesteDocente,
  obra: vesteObra,
  taller: vesteObra,
  limpieza: vesteLimpieza,
  campo: vesteCampo,
  cocina: vesteCocina,
  tienda: vesteCocina,
  chofer: vesteChofer,
  oficina: vesteOficina
};

// lo que pisa al oficio y las piezas que salen de lo elegido
function terminaPrendas(caso) {
  const { persona, edad, nino, sexo, rubroOficio, sorteo, uno, ropa, piezas } = caso;
  if (nino && persona.mochila) {
    caso.arriba = 'guardapolvo';
    ropa.c1 = VESTIR.blanco;
    dejaLisa(ropa);
  }
  if (persona.mochila) piezas.push('mochila');
  if (persona.oficio === 'pijama') {
    caso.arriba = sorteo(9) < 0.5 ? 'camisa' : 'remera';
    caso.abajo = 'pantalon';
    caso.pie = 'zapato';
    dejaLisa(ropa);
    ropa.denim = 0;
    ropa.c1 = uno(['#8fa6b5', '#c3a9a4', '#a9b39a', '#d8d2c2', '#7f8ba3', '#b9a3b8'], 9);
    ropa.c2 = sorteo(10) < 0.6 ? ropa.c1 : '#8c8f98';
    ropa.dibujo = sorteo(11) < 0.5 ? 1 : 0;
    ropa.zap = '#8a7468';
    ropa.apaga = 1;
  }
  if (caso.arriba === 'guardapolvo' && /pollera|bermuda/.test(caso.abajo)) {
    caso.abajo = null;
    piezas.push('piernas' + sexo);
  } // el guardapolvo la tapa entera
  ropa.larga = !/remera/.test(caso.arriba) || rubroOficio === 'cura';
  if (caso.arriba) piezas.push(caso.arriba + sexo);
  if (caso.abajo) piezas.push(caso.abajo + sexo);
  if (caso.abajo === 'pollera' || caso.abajo === 'bermuda') piezas.push('piernas' + sexo);
  if (rubroOficio !== 'cura' && caso.pie === 'bota' && caso.abajo !== 'pantalon') caso.pie = 'zapato';
  piezas.push('brazos' + ropa.S, caso.pie + ropa.S);
  if (persona.valija) piezas.push('valija');
  else if (persona.bolsa) piezas.push('bolsa');
  else if (edad > 74 && sorteo(13) < 0.55) piezas.push((ropa.cosa = 'baston'));
  if (persona.valija) ropa.cosa = 'valija';
  else if (persona.bolsa) ropa.cosa = 'bolsa';
  ropa.lejos = caso.abajo === 'pollera' ? 'lejosP' : sexo === 'F' ? 'lejosF' : 'lejosM';
}

export function vestir(persona) {
  // qué piezas lleva y de qué color. persona: { id, asp, oficio, mochila, casa }
  const caso = arrancaRopa(persona);
  ponePeloYGorro(caso);
  sorteaPrendas(caso);
  UNIFORMES[caso.rubroOficio]?.(caso);
  terminaPrendas(caso);
  return caso.ropa;
}

// ───── textura propia: el tejido ─────
const lienzo = (THREE, ancho, alto, pintar, color) => {
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  pintar(lienzo.getContext('2d', { willReadFrequently: true }), ancho, alto);
  const textura = new THREE.CanvasTexture(lienzo);
  if (color) textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 8;
  return textura;
};
function tejido(THREE) {
  // alturas repetibles: rojo, trama; verde, arrugas grandes; azul, ruido
  const LADO = 256,
    textura = lienzo(THREE, LADO, LADO, pincel => {
      const imagen = pincel.createImageData(LADO, LADO),
        hilos = Array.from({ length: 26 }, (_, i) => [
          Math.round(azar(i) * 6 - 3),
          Math.round(azar(i + 50) * 7 - 3.5),
          azar(i + 90) * 6.28
        ]),
        arrugas = Array.from({ length: 40 }, (_, i) => [
          Math.round(azar(i + 200) * 50 - 25),
          Math.round(azar(i + 250) * 50 - 25),
          azar(i + 290) * 6.28
        ]);
      for (let y = 0; y < LADO; y++)
        for (let x = 0; x < LADO; x++) {
          let trama = 0,
            ruido = 0;
          for (const onda of hilos) trama += 1 - Math.abs(Math.sin(((x * onda[0] + y * onda[1]) / LADO) * MEDIA_VUELTA + onda[2])) * 1.6;
          for (const onda of arrugas) ruido += Math.sin(((x * onda[0] + y * onda[1]) / LADO) * 2 * MEDIA_VUELTA + onda[2]);
          const i = (y * LADO + x) * 4,
            tejidoCruz = (x + y) % 8 < 4 ? 1 : 0;
          imagen.data[i] = 90 + 110 * tejidoCruz * (0.6 + 0.4 * Math.sin((x * MEDIA_VUELTA) / 2)) + ruido * 3;
          imagen.data[i + 1] = 128 + trama * 9;
          imagen.data[i + 2] = 128 + ruido * 9;
          imagen.data[i + 3] = 255;
        }
      pincel.putImageData(imagen, 0, 0);
    });
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
  return textura;
}

// ───── sombreado: mueve los huesos en la placa y pinta cada tela ─────
const VERT = `
attribute vec4 _hueso; attribute vec4 _peso; attribute vec4 _dato; attribute vec4 _liga; attribute vec4 _lw; attribute float fila; uniform sampler2D tH; uniform highp sampler2DArray tR; varying vec3 vCa;${GLSL_HUESOS}
vec3 cor_(float i, int q, int c) { int k = int(i + .5); return texelFetch(tR, ivec3(k % 1600, k / 1600 + q * FILAS_R, c), 0).xyz; }
void cara_(inout vec3 p, inout vec3 n) {
  vCa = vec3(uv, _lw.w); if (_lw.x <= 0.) return; int r = int(fila + .5); vec4 q4 = texelFetch(tH, ivec2(${HUESOS * 3 + 4}, r), 0), q9 = texelFetch(tH, ivec2(${HUESOS * 3 + 9}, r), 0), q10 = texelFetch(tH, ivec2(${HUESOS * 3 + 10}, r), 0); int c = int(q9.x + .02); float so = (q9.x - float(c)) * 2.5; vec3 d = vec3(0.), m = vec3(0.);
  for (int k = 0; k < 3; k++) { float w = _lw[k]; if (w < .003) continue; float i = _liga[k]; d += cor_(i, 0, c) * w; m += cor_(i, 1, c) * w; if (q4.w > .01) d += cor_(i, 0, CAPA_C) * w * q4.w; if (q10.z > .01) d += cor_(i, 0, CAPA_A) * w * q10.z; if (so > .02) d += cor_(i, 0, CAPA_A + 1) * w * so; }
  float ti = _dato.w * 255.; if (ti > 31.5 && ti < 32.5) { float e = _lw.w * q10.x * _dato.z; d += n * e * (.6 + .4 * _dato.z); d.y -= e * e * 14. * smoothstep(-.05, -.09, p.y - 1.627); }
  p += d; n = normalize(n + m); }
vec3 panza_(vec3 p, vec3 n) { float ti = _dato.w * 255.; if (abs(_dato.x * 255. - 3.) < .1 && p.y > 1.64 && mod(texelFetch(tH, ivec2(${HUESOS * 3 + 7}, int(fila + .5)), 0).w, 2.) > .5) { vec3 c = vec3(0., 1.655, -.004), q = p - c; p = c + q * mix(1., .86, smoothstep(0., .03, q.y)); } if (abs(ti - 2.) < .1) { float w = texelFetch(tH, ivec2(${HUESOS * 3 + 7}, int(fila + .5)), 0).w, F = texelFetch(tH, ivec2(${HUESOS * 3 + 7}, int(fila + .5)), 0).z > 1.03 ? .932 : 1.; return p - n * .014 * (w > 1.5 ? smoothstep(.90, .915, p.y / F) : smoothstep(1.195, 1.215, p.y / F)); } if (ti < 2.5 || ti > 12.5) return p; float k = texelFetch(tH, ivec2(${HUESOS * 3 + 7}, int(fila + .5)), 0).x, y = p.y - 1.06; p.z += k * exp(-y * y * 42.) * smoothstep(-.02, .1, p.z); return p; }`;
const FRAG = `
varying vec3 vRe; varying vec3 vNr; flat varying float vFi; varying vec4 vDa; varying vec3 vCa; uniform sampler2D tH, tTela; uniform highp sampler2DArray tPiel, tPelo; float piel_ = 0.; vec3 cuero_ = vec3(0.);${GLSL_PROPIO}
float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruidito(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1., 0.)), f.x), mix(hh(i + vec2(0., 1.)), hh(i + vec2(1.)), f.x), f.y); }
vec3 tezD(vec4 k) { vec3 a = texture(tPiel, vec3(vCa.xy, k.y)).rgb; if (k.w > .01) a = mix(a, texture(tPiel, vec3(vCa.xy, k.z)).rgb, k.w); a = pow(a, vec3(2.2)) * 2.5; float l = dot(a, vec3(.35, .5, .15)); return mix(vec3(l), a, k.y > 5.5 ? .45 : .9); }
float barba_(vec3 q, float es) { float x = abs(q.x), y = q.y, an = atan(x, q.z + .012); float li = an < .45 ? mix(-.036, -.043, smoothstep(.25, .45, an)) : an < .75 ? mix(-.043, -.052, (an - .45) / .3) : an < 1.05 ? mix(-.052, -.030, (an - .75) / .3) : mix(-.030, .005, smoothstep(1.05, 1.3, an)); float lab = length(vec2(x / .0265, (y + .0560) / .0088)), b = smoothstep(-.003, .012, li - y) * smoothstep(-.150, -.118, y) * smoothstep(1.42, 1.30, an) * smoothstep(.95, 1.25, lab);
  if (es > 1.5) { float bi = smoothstep(-.0545, -.0500, y) * smoothstep(.036, .028, x), me = smoothstep(.036, .024, x) * smoothstep(-.055, -.062, y); if (es < 2.5) b *= 1.; else if (es < 3.5) b *= max(max(bi, me), smoothstep(.0225, .027, x) * smoothstep(.037, .030, x) * smoothstep(-.035, -.045, y)); else b *= bi; } return b; }
float linea(float x, float a) { float w = fwidth(x); return 1. - smoothstep(a, a + max(w, a * .6), abs(x)); }`;
// _dato: x material, y luz que le llega, w tipo de pieza. Devuelve color, aspereza y relieve
const PINTA = `
  float za = vDa.x * 255., luzp = vDa.y, ti = floor(vDa.w * 255. + .5), asp_ = .85, met_ = 0., alt_ = 0., brillo_ = 0.; int zi = int(za + .5); vec3 co; vec3 R = vRe; bool atras = !gl_FrontFacing;
  vec2 ut = abs(vNr.x) > abs(vNr.z) ? R.zy : R.xy; vec4 te = vec4(.5);
  #ifdef CERCA
  te = texture2D(tTela, ut * 26.); vec4 te2 = texture2D(tTela, ut * 2.3 + .37);
  #endif
  if (zi <= 1 || zi == 13) { vec4 q = pr(0); co = q.rgb; asp_ = .56; piel_ = 1.; cuero_ = q.rgb;
    if (zi >= 1) { vec4 p1 = pr(1), p6 = pr(6), p9 = pr(9), p10 = pr(10), p11 = pr(11); vec3 h = R - vec3(0., 1.627, .012), d = vec3(1.); float ax = abs(h.x), fr = smoothstep(.0, .04, h.z);
      if (zi == 1) d = mix(tezD(p9), vec3(1.), smoothstep(-.105, -.150, h.y)); float ld = dot(d, vec3(.35, .5, .15));
      float cap = smoothstep(.72, .40, ld) * max(smoothstep(.055, .085, h.y), smoothstep(.055, .03, h.z)) * step(-.10, h.y) * smoothstep(-.02, .02, h.y + .05 - h.z * .4); d = mix(d, vec3(1.02), min(1., p11.w * 1.3) * smoothstep(-.02, .05, h.y - h.z * .4) * smoothstep(.074, .070, ax)); co *= d; co = mix(co, p1.rgb * .55, cap * .5 * (1. - p11.w)); { float bo = h.y - mix(-.045, .090, smoothstep(-.06, .045, h.z)), nu = smoothstep(.0, .014, bo) * smoothstep(.074, .070, ax); co = mix(co, p11.w > .1 ? co * .9 + p1.rgb * .1 : p1.rgb * .5, nu * (p11.w > .1 ? smoothstep(.085, .02, h.y) * (.45 + .4 * ruidito(vCa.xy * vec2(700., 1270.))) : .94)); }
      float lab = smoothstep(1.18, 1.55, d.r / max(d.g, .05)) * smoothstep(1.25, .85, length(vec2(ax / .031, (h.y + .0575) / .0165))) * step(.04, h.z); if (p9.y > 5.5) lab = smoothstep(1.05, .80, length(vec2(ax / .0265, (h.y + .0570) / .0100))); co = mix(co, co * vec3(.90, .60, .58), lab * .35); co = mix(co, p6.rgb * (.5 + .5 * ld), lab * p6.w); asp_ = mix(asp_, .38, lab);
      float zt = smoothstep(.030, .010, ax) * smoothstep(-.045, -.02, h.y) * fr; asp_ -= zt * .07;
      co *= mix(vec3(1.), vec3(1.07, .86, .82), (smoothstep(.022, .0, length(vec2(ax - .043, h.y + .022))) * .5 + smoothstep(.016, .0, length(vec2(ax, h.y + .030))) * .6 + smoothstep(.062, .074, ax) * smoothstep(.04, .0, abs(h.y + .005)) * .7) * fr * p11.z + smoothstep(.066, .074, ax) * .3);
      float bb = barba_(h, 1.); co = mix(co, mix(co * vec3(.62, .66, .70), p1.rgb, .35), bb * p11.y * (.55 + .45 * ruidito(vCa.xy * vec2(1500., 2700.))) ); if (p11.x > .5) co = mix(co, p1.rgb * .7, barba_(h, p11.x) * .55);
      if (p10.w > .01) { vec2 g = vCa.xy * vec2(150., 275.), i = floor(g); float az = hh(i + 3.1); vec2 c = vec2(hh(i), hh(i + 7.7)) * .6 + .2; float pe = smoothstep(.30 * az, .08 * az, length(fract(g) - c)) * step(.35, az) * smoothstep(.062, .02, length(vec2(ax * .75, h.y + .012))) * fr; co = mix(co, co * vec3(.72, .52, .40), pe * p10.w); }
      for (int k = 0; k < 3; k++) { vec2 c = vec2(hh(vec2(p11.z * 91. + float(k), p9.x * 0. + p10.y * 57.)), hh(vec2(p10.y * 33. + float(k) * 5., p11.z * 17.))) * vec2(.12, .09) - vec2(.06, .075); float dd = length(h.xy - c); co = mix(co, co * vec3(.34, .24, .20), smoothstep(.0013, .0006, dd) * fr * step(.72, hh(c * 99.)) * step(.0, p11.x)); }
      #ifdef CERCA
      alt_ = (dot(tezD(p9), vec3(.35, .5, .15)) - 1.) * (zi == 1 ? 1. : 0.) * mix(.30, .85, q.w) * (1. - cap) + (ruidito(vCa.xy * vec2(900., 1640.)) + ruidito(vCa.xy * vec2(420., 770.) + 9.) - 1.) * .035 * smoothstep(3., 1., length(vViewPosition)) * (zi == 1 ? 1. : 0.); alt_ *= 1. - lab * .4;
      #endif
      co *= 1. - q.w * .04;
    } else { co *= mix(vec3(1.), vec3(1.07, .86, .82), smoothstep(.80, .70, R.y) * .5); }
    luzp = mix(luzp, sqrt(luzp), .55); }
  else if (zi == 2) { vec4 e = pr(5), p4 = pr(4); vec2 d = vec2(abs(R.x) - .0291, R.y - 1.635); float sx = sign(R.x); d.x -= e.w * sx - .0004; float r = length(d), w = fwidth(r) + .0002, an = atan(d.y, d.x); co = mix(vec3(.74, .71, .68), vec3(.60, .36, .32), smoothstep(.0075, .0150, abs(d.x)) * .55); co *= 1. - .10 * ruidito(vec2(an * 9., r * 900.)) * smoothstep(.007, .013, r);
    float fi = ruidito(vec2(an * 22., r * 500.)) * .6 + ruidito(vec2(an * 47., 3.)) * .4, ri = .0066; vec3 iris = e.rgb * (.45 + 1.0 * fi) * mix(1.25, .75, smoothstep(.0022, .0062, r)); iris = mix(iris, iris * vec3(1.5, 1.15, .7) + vec3(.03, .015, 0.), smoothstep(.0042, .0024, r) * .5); iris *= 1. - .75 * smoothstep(ri - .0012, ri, r); iris *= .75 + .7 * smoothstep(.004, -.005, d.y); co = mix(iris, co, smoothstep(ri - w, ri + w, r)); co = mix(vec3(.006), co, smoothstep(.0026 - w, .0026 + w, r)); co *= .38 + .62 * smoothstep(.0085, .0010, d.y); asp_ = .06; luzp = max(luzp, .75); }
  else if (zi == 3 || zi == 12) { vec4 p1 = pr(1), p10 = pr(10); vec2 tx = texture(tPelo, vec3(vCa.xy, zi == 12 ? 10. : floor(vDa.z * 255. + .5))).rg; float L = tx.r * tx.r * 4.;
    #ifdef PELITO
    diffuseColor.a = clamp(tx.g * (vDa.z > .002 ? 1.15 : .35 + p10.y * 1.3), 0., 1.); co = vDa.z > .002 ? vec3(.012, .009, .008) : p1.rgb * .42; if (pr(0).w > .55 && vDa.z < .002) co = mix(co, p1.rgb * .8, .6); asp_ = .8;
    #else
    float al = tx.g; al = (al - .42) / max(fwidth(al), .001) + .5; if (al < .5) discard; L = clamp(L, .05, 3.2); L = L * 1.4 / (1. + .4 * L); co = p1.rgb * (.36 + .92 * L) * (.94 + .12 * ruidito(vCa.xy * vec2(700., 60.))); asp_ = .50 - .10 * clamp(L - 1., 0., 1.); if (atras) co *= .55;
    #endif
    #ifdef CERCA
    if (zi == 3) alt_ = clamp(L, 0., 2.) * .55;
    #endif
  }
  else if (zi == 14) { vec4 p1 = pr(1), p10 = pr(10), p11 = pr(11); vec3 h = R - vec3(0., 1.627, .012); float b = barba_(h, p11.x), e = vCa.z; vec2 g = vCa.xy * vec2(640., 1170.) + vec2(e * 1.1, 0.), i = floor(g); float al = hh(i), dd = length(fract(g) - .5 - (vec2(hh(i + 4.), hh(i + 9.)) - .5) * .5); if (al * smoothstep(.0, .75, b) < e * .92 + .06 || dd > .62 * (1.05 - e)) discard; co = p1.rgb * (.45 + .75 * e) * (.8 + .4 * hh(i + 2.)); asp_ = .62; }
  else if (zi == 10) { co = vec3(.12, .025, .022); asp_ = .4; luzp *= .5; }
  else if (zi == 11) { co = vec3(.62, .58, .50); asp_ = .25; luzp *= .6; }
  else if (zi == 6) { co = pr(4).rgb; asp_ = .5; if (ti > 25.5) { co = vec3(.30, .17, .085) * (.8 + .5 * te.b); asp_ = .6; } if (ti > 29.5) co = vec3(.018); 
    #ifdef CERCA
    alt_ = te.b * .22; if (ti < 14.5) { float cz = linea(fract(R.z * 62.) - .5, .16) * step(.04, R.y) * step(.0, R.z) * step(R.z, .066) * step(length(vec2(abs(R.x) - .102, 0.)), .015); co = mix(co, mix(co, vec3(.6), .55), cz); }
    #endif
  }
  else if (zi == 7) { co = ti > 13.5 && ti < 14.5 ? vec3(.025) : dot(pr(4).rgb, vec3(.33)) > .25 ? vec3(.62) : mix(pr(4).rgb * .5, vec3(.05), .6); if (ti > 24.) co = vec3(.03); asp_ = .8; }
  else if (zi == 8) { co = ti < 20.5 ? pr(3).rgb : mix(vec3(.07, .10, .14), vec3(.26, .05, .05), step(.5, pr(3).w)); asp_ = .32; }
  else if (zi == 9) { co = vec3(.42); met_ = .85; asp_ = .42; }
  else { vec4 a1 = pr(2), a2 = pr(3), p3 = pr(8), p7 = pr(7); bool ab = zi == 5; co = ab ? p3.rgb : ti == 12. ? (fract(a2.r * 37.) > .4 ? vec3(.78, .20, .03) : vec3(.55, .62, .04)) : (ti > 10.5 && ti < 11.5) || (ti > 20.5 && ti < 22.5) ? a2.rgb : a1.rgb; float dib = ti == 3. || ti == 4. ? a1.w : 0.; float esY = p7.z; vec3 r = R; r.y = R.y * esY; float x = r.x, ax = abs(r.x), y = r.y; bool del = r.z > 0.; float se = 0., oj = 0.; asp_ = .88;
    if (ti == 23.) { co = mix(vec3(.30, .06, .05), vec3(.04, .08, .16), step(.5, a2.w)); co = mix(co, co * .45, linea(y - 1.32 , .002)); } if (ti == 24.) { co = mix(vec3(.80, .78, .73), vec3(.16, .34, .13), smoothstep(.002, 0., abs(R.y + .29) - .055) * smoothstep(.002, 0., abs(R.z) - .075) * .85); asp_ = .6; } if (ti == 27.) co = vec3(.50, .38, .17) * (.7 + .5 * te.b);
    #ifdef CERCA
    if (dib > .5) { float f = dib < 1.5 ? step(.5, fract(y * 21.)) : 0.; vec3 c2 = mix(co * .42, vec3(.78, .76, .70), step(dot(co, vec3(.33)), .16)); if (dib < 1.5) co = mix(co, c2, f * .85); else if (dib < 2.5) { vec2 g = vec2(abs(vNr.x) > .7 ? r.z : x, y) * 26.; float a = step(.55, fract(g.x)), b = step(.55, fract(g.y)); co = mix(co, c2, (a + b) * .32); co *= 1. - .25 * linea(fract(g.x) - .27, .04) - .25 * linea(fract(g.y) - .27, .04); } else if (del && ax < .085 && abs(y - 1.27) < .055) { float t = step(.45, hh(floor(vec2(x * 60., y * 45.)))); co = mix(co, c2, step(abs(y - 1.27) + ax * .25, .05) * .7 * (.4 + .6 * t)); } }
    #endif
    if (ab) { if (a2.w > .5) { float ga = smoothstep(.12, .0, abs(ax - .1)) * (del ? 1. : .55) * (smoothstep(.45, .62, y) * smoothstep(.92, .75, y) + .55 * smoothstep(.10, .03, abs(y - .47))); co = mix(co, co * 1.9 + .035, ga * .38); }
      #ifdef CERCA
      if (ti == 8. || ti == 28.) { se += linea(R.z + .004, .0010) * step(.11, ax) ; se += linea(ax, .0012) * step(.80, y) * (del ? 1. : 1.); if (del) se += linea(length(vec2(ax - .150, y - .985)) - .052, .0012) * step(ax, .15) * step(y, .985); else se += (linea(abs(ax - .075) - .048, .0012) * step(abs(y - .905), .058) + linea(abs(y - .905) - .058, .0012) * step(abs(ax - .075), .048)); }
      #endif
    } else {
      #ifdef CERCA
      if (ti == 4. || ti == 6.) { if (del) { se += linea(x - .014, .0008) * step(y, 1.47); float b = length(vec2(x - .002, (fract(y / .088) - .5) * .088)); oj = smoothstep(.0062, .0050, b) * step(y, 1.44); if (ti == 4.) se += (linea(abs(x - .085) - .045, .0009) * step(abs(y - 1.275), .052) + linea(y - 1.223, .0009) * step(abs(x - .085), .045) + linea(y - 1.312, .0009) * step(abs(x - .085), .045)); else se += linea(abs(ax - .115) - .062, .0010) * step(abs(y - .87), .07) + linea(y - .94, .0016) * step(abs(ax - .115), .062); } co = mix(co, mix(co * .35, vec3(.75), step(.5, dot(co, vec3(.33))) * .6), oj); alt_ += oj * 1.4; }
      if (ti == 5.) { float ci = linea(x, .0045); if (del) { co = mix(co, co * .35, ci); met_ = ci * step(.5, fract(y * 260.)) * .8; se += linea(ax - .012, .0009) + linea(ax - .135 + (y - .98) * .35, .0016) * step(abs(y - 1.0), .062); } float el = smoothstep(.93, .915, y); alt_ += el * sin(atan(r.x, r.z) * 190.) * .5; co *= 1. - el * .18; }
      if (ti == 3.) { se += linea(y - .902, .0009) + linea(length(R.xz - vec2(sign(R.x) * .2, 0.)) * 0. + y - 9., .001); }
      if (ti == 11.) { se += linea(abs(x) - .085, .0010) * step(abs(y - .87), .08) * step(.0, r.z) + linea(y - .95, .0014) * step(ax, .085); }
      if (ti == 10. && del) { float b = length(vec2(x, (fract(y / .055) - .5) * .055)); oj = smoothstep(.0065, .0050, b); alt_ += oj * 1.6; se += linea(x - .012, .0008); }
      #endif
      if (ti == 7. && del) { float v = ax - (y - 1.13) * .235; float cuel = step(1.452, y) * step(length(r.xz + vec2(0., .03)), .098); if ((v < 0. && y > 1.12) || cuel > .5) { float an = mix(.034, .020, smoothstep(1.14, 1.42, y)); bool cor = ax < an && p7.y < .5 && cuel < .5; co = cor ? a2.rgb : vec3(.72, .73, .72); if (cor) { asp_ = .5; co *= .82 + .36 * step(.5, fract((x + y) * 38.)); } } 
        #ifdef CERCA
        else { float bt = length(vec2(x - .018, y - 1.085)); bt = min(bt, length(vec2(x - .018, y - .985))); oj = smoothstep(.0095, .008, bt); co = mix(co, co * .4, oj); alt_ += oj * 1.4; se += linea(ax - .11, .05) * linea(y - .985, .0016) + linea(x, .0012) * step(y, 1.13); }
        #endif
      }
      if (ti == 12.) { float fr = smoothstep(.028, .024, abs(y - .965)) + smoothstep(.028, .024, abs(y - 1.10)) + smoothstep(.024, .020, abs(ax - .118)) * step(1.12, y); fr = min(fr, 1.); co = mix(co, vec3(.62, .64, .62), fr); asp_ = mix(asp_, .35, fr); brillo_ = 0.; }
      if (ti == 22.) { co *= .8 + .4 * te.r; float cin = smoothstep(.004, 0., abs(R.y - 1.703) - .012) * step(length(R.xz), .125); co = mix(co, vec3(.05, .035, .03), cin); }
      if (ti == 20.) asp_ = .3;
    }
    #ifdef CERCA
    float grueso = ti == 5. || ti == 6. ? .5 : 1.; alt_ += te.r * (ab && a2.w > .5 ? .42 : .22) * grueso + te2.g * 1.1 - se * .9; co *= 1. - min(se, 1.) * .30; co *= .90 + te.r * .16 + (te.b - .5) * .10; if (ab && a2.w > .5) co *= .93 + te2.b * .14;
    #endif
    if (atras) { co *= .28; }
  }
  luzp = mix(1., luzp, .92); diffuseColor.rgb = co * mix(luzp, 1., .35);`;
// la trama y las arrugas de cerca doblan la normal
const GLSL_RELIEVE =
  'if (alt_ != 0.) { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float de = dot(sx, r1); vec2 dh = vec2(dFdx(alt_), dFdy(alt_)) * .0011 * smoothstep(9., 2., length(vViewPosition)); vec3 gr = sign(de) * (dh.x * r1 + dh.y * r2); normal = normalize(abs(de) * normal + gr); }';

function ponVertices(sombreado, extra, propio) {
  sombreado.vertexShader = sombreado.vertexShader
    .replace(
      '#include <common>',
      '#include <common>\n' + (extra.vert || VERT) + '\nvarying vec3 vRe; varying vec3 vNr; flat varying float vFi; varying vec4 vDa;'
    )
    .replace(
      '#include <beginnormal_vertex>',
      (propio ? 'vec3 pC_ = position, nC_ = normal; cara_(pC_, nC_); ' : 'vec3 pC_ = position, nC_ = normal; ') +
        'mat4 mH_ = cuerpo_(); vec3 objectNormal = normalize(mat3(mH_) * nC_); vRe = position; vNr = normal; vFi = fila; vDa = _dato;'
    )
    .replace('#include <begin_vertex>', 'vec3 transformed = (mH_ * vec4(panza_(pC_, nC_), 1.)).xyz;');
}

function ponFragmentos(THREE, sombreado, extra, cerca, propio) {
  sombreado.fragmentShader = sombreado.fragmentShader
    .replace('#include <common>', '#include <common>\n' + (extra.frag || FRAG))
    .replace('#include <color_fragment>', extra.pinta || PINTA)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = asp_;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met_;')
    .replace('#include <normal_fragment_maps>', cerca ? GLSL_RELIEVE : '')
    .replace(
      '#include <lights_physical_fragment>',
      '#include <lights_physical_fragment>\n#ifdef PELITO\nmaterial.specularColor *= .1;\n#endif' +
        (propio ? '\nif (zi == 3) material.specularColor *= .6;' : '')
    )
    .replace(
      '#include <lights_physical_pars_fragment>',
      luzDelCuerpo(THREE, propio)
    )
    .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= luzp; reflectedLight.indirectSpecular *= luzp * luzp;');
}

export function armaMaterial(THREE, texHuesos, extra, cerca, pelito) {
  // material con esqueleto en textura; lo usan también los animales
  const comunes = { tH: { value: texHuesos }, ...extra.uniforms },
    material = new THREE.MeshStandardMaterial({
      roughness: 0.85,
      metalness: 0,
      side: extra.dos === false ? THREE.FrontSide : THREE.DoubleSide,
      shadowSide: THREE.FrontSide
    });
  if (cerca) material.defines = { ...material.defines, CERCA: 1 };
  if (pelito) {
    material.defines = { ...material.defines, PELITO: 1 };
    material.transparent = true;
    material.depthWrite = false;
    material.polygonOffset = true;
    material.polygonOffsetFactor = -1;
  }
  const propio = !!extra.cupo;
  material.defines = { ...material.defines, FILAS_R: 3, CAPA_C: extra.cupo || 1, CAPA_A: (extra.cupo || 1) + 1 };
  material.onBeforeCompile = sombreado => {
    Object.assign(sombreado.uniforms, comunes);
    ponVertices(sombreado, extra, propio);
    ponFragmentos(THREE, sombreado, extra, cerca, propio);
  };
  material.customProgramCacheKey = () => (extra.clave || 'gente') + (cerca ? 1 : 0) + (pelito ? 'p' : '');
  return material;
}
export function armaSombra(THREE, texHuesos, extra) {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  material.defines = { ...material.defines, FILAS_R: 3, CAPA_C: extra.cupo || 1, CAPA_A: (extra.cupo || 1) + 1 };
  material.onBeforeCompile = sombreado => {
    sombreado.uniforms.tH = { value: texHuesos };
    if (extra.uniforms) Object.assign(sombreado.uniforms, extra.uniforms);
    sombreado.vertexShader = sombreado.vertexShader
      .replace('#include <common>', '#include <common>\n' + (extra.vert || VERT))
      .replace(
        '#include <begin_vertex>',
        (!extra.cupo ? 'vec3 pC_ = position, nC_ = normal; ' : 'vec3 pC_ = position, nC_ = normal; cara_(pC_, nC_); ') +
          'mat4 mH_ = cuerpo_(); vec3 transformed = (mH_ * vec4(panza_(pC_, nC_) - nC_ * .004, 1.)).xyz;'
      );
  };
  material.customProgramCacheKey = () => (extra.clave || 'gente') + 's';
  return material;
}
const apaga = (THREE, color, cuanto = 0.3) => {
  const tono = new THREE.Color(color),
    hsl = {};
  tono.getHSL(hsl);
  tono.setHSL(hsl.h, hsl.s * (1 - cuanto), hsl.l * 0.92);
  return [tono.r, tono.g, tono.b];
}; // las telas de verdad son menos chillonas que un dibujo

let unico = null; // las caras se comparten entre la calle y las casas
// en el modelo, la ropa del antebrazo quedó soldada a la de la cadera, porque los brazos cuelgan pegados al cuerpo. Se separan: cada punto se queda con el lado que más pesa y los triángulos que cruzaban se repiten, uno para cerrar cada lado
const esBrazo = i => (i > 5 && i < 9) || (i > 9 && i < 13),
  esTronco = i => i < 3 || (i > 12 && i < 21);

// qué puntos del antebrazo quedan cerca del hueso, hacia dónde miran y cuántos son de manga larga
function mideMangas({ REPOSO, cuantos, A, pesa, posiciones, normales }) {
  // manga larga: la tela que mira hacia afuera del antebrazo es manga y la que lo mira de frente es del cuerpo
  const cerca = [];
  let largas = 0;
  if (normales)
    for (let i = 0; i < cuantos; i++) {
      const x = posiciones.getX(i);
      if (Math.abs(x) < 0.13) continue;
      const hueso = x > 0 ? 6 : 10,
        desde = REPOSO[hueso],
        hasta = REPOSO[hueso + 1],
        tramo = [hasta[0] - desde[0], hasta[1] - desde[1], hasta[2] - desde[2]],
        punto = [x - desde[0], posiciones.getY(i) - desde[1], posiciones.getZ(i) - desde[2]],
        parte =
          (tramo[0] * punto[0] + tramo[1] * punto[1] + tramo[2] * punto[2]) /
          (tramo[0] * tramo[0] + tramo[1] * tramo[1] + tramo[2] * tramo[2]);
      if (parte < 0.1 || parte > 1.15) continue;
      const afuera = [punto[0] - tramo[0] * parte, punto[1] - tramo[1] * parte, punto[2] - tramo[2] * parte],
        distancia = Math.hypot(...afuera) || 1;
      if (distancia > 0.085) continue;
      let peso = 0;
      for (let casilla = i * 4; casilla < i * 4 + 4; casilla++) if (esBrazo(A[casilla])) peso += pesa[casilla];
      if (parte > 0.6 && peso > 127) largas++;
      cerca.push([i, hueso, (normales.getX(i) * afuera[0] + normales.getY(i) * afuera[1] + normales.getZ(i) * afuera[2]) / distancia]);
    }
  return { cerca, largas };
}

function arreglaMangas(cerca, A, pesa) {
  for (const [i, hueso, mira] of cerca) {
    if (Math.abs(mira) < 0.4) continue;
    const casilla = i * 4;
    let brazo = 0,
      tronco = 0,
      total = 0;
    for (let cada = casilla; cada < casilla + 4; cada++) {
      total += pesa[cada];
      if (esBrazo(A[cada])) brazo += pesa[cada];
      else if (esTronco(A[cada])) tronco += pesa[cada];
    }
    if (mira > 0 ? brazo >= tronco : tronco >= brazo) continue;
    const queda = mira > 0 ? esBrazo : esTronco,
      suma = mira > 0 ? brazo : tronco;
    if (suma) {
      for (let cada = casilla; cada < casilla + 4; cada++) pesa[cada] = queda(A[cada]) ? (pesa[cada] * total) / suma : 0;
    } else {
      A[casilla] = mira > 0 ? hueso : 0;
      pesa[casilla] = total;
      pesa[casilla + 1] = pesa[casilla + 2] = pesa[casilla + 3] = 0;
    }
  }
}

// ningún punto queda repartido entre un brazo y el tronco
function separaBrazoDeTronco({ cuantos, A, pesa }, lado) {
  for (let i = 0; i < cuantos; i++) {
    let brazo = 0,
      tronco = 0;
    for (let casilla = i * 4; casilla < i * 4 + 4; casilla++) {
      if (esBrazo(A[casilla])) brazo += pesa[casilla];
      else if (esTronco(A[casilla])) tronco += pesa[casilla];
    }
    lado[i] = brazo > tronco ? 1 : tronco > brazo ? 2 : 0;
    if (!brazo || !tronco) continue;
    const fuera = brazo > tronco ? esTronco : esBrazo,
      inicio = i * 4;
    let total = 0,
      resto = 0;
    for (let casilla = inicio; casilla < inicio + 4; casilla++) total += pesa[casilla];
    for (let casilla = inicio; casilla < inicio + 4; casilla++)
      if (fuera(A[casilla])) pesa[casilla] = 0;
      else resto += pesa[casilla];
    for (let casilla = inicio; casilla < inicio + 4; casilla++) pesa[casilla] = (pesa[casilla] * total) / resto;
  }
}

// los triángulos que unían brazo con tronco se parten: cada lado se lleva su copia de los puntos
function duplicaEsquinas(triangulos, lado, cuantos) {
  const nue = [],
    tri = [],
    copias = new Map(),
    otro = (punto, dueño) => {
      const clave = punto + '|' + dueño;
      if (!copias.has(clave)) {
        copias.set(clave, cuantos + nue.length);
        nue.push([punto, dueño]);
      }
      return copias.get(clave);
    };
  for (let primera = 0; primera < triangulos.length; primera += 3) {
    const esquinas = [triangulos[primera], triangulos[primera + 1], triangulos[primera + 2]],
      delBrazo = esquinas.find(i => lado[i] === 1),
      delTronco = esquinas.find(i => lado[i] === 2);
    if (delBrazo === undefined || delTronco === undefined) {
      tri.push(...esquinas);
      continue;
    }
    tri.push(...esquinas.map(i => (lado[i] === 2 ? otro(i, delBrazo) : i)), ...esquinas.map(i => (lado[i] === 1 ? otro(i, delTronco) : i)));
  }
  return { nue, tri };
}

function copiaAtributos(THREE, geometria, cuantos, nue) {
  for (const nombre in geometria.attributes) {
    const atributo = geometria.attributes[nombre],
      tamaño = atributo.itemSize,
      datosNuevos = new atributo.array.constructor((cuantos + nue.length) * tamaño);
    datosNuevos.set(atributo.array.subarray(0, cuantos * tamaño));
    nue.forEach(([punto, dueño], j) => {
      const origen = nombre === '_hueso' || nombre === '_peso' ? dueño : punto;
      for (let casilla = 0; casilla < tamaño; casilla++)
        datosNuevos[(cuantos + j) * tamaño + casilla] = atributo.array[origen * tamaño + casilla];
    });
    geometria.setAttribute(nombre, new THREE.BufferAttribute(datosNuevos, tamaño, atributo.normalized));
  }
}

function despega(THREE, geometria, REPOSO) {
  const huesos = geometria.attributes._hueso,
    pesos = geometria.attributes._peso,
    indices = geometria.index;
  if (!huesos || !pesos || !indices || huesos.isInterleavedBufferAttribute || pesos.isInterleavedBufferAttribute) return;
  const cuantos = huesos.count,
    A = huesos.array,
    pesa = pesos.array,
    lado = new Int8Array(cuantos),
    triangulos = indices.array,
    posiciones = geometria.attributes.position,
    normales = geometria.attributes.normal;
  const { cerca, largas } = mideMangas({ REPOSO, cuantos, A, pesa, posiciones, normales });
  if (largas > 9) arreglaMangas(cerca, A, pesa);
  separaBrazoDeTronco({ cuantos, A, pesa }, lado);
  const { nue, tri } = duplicaEsquinas(triangulos, lado, cuantos);
  if (!nue.length) return;
  copiaAtributos(THREE, geometria, cuantos, nue);
  geometria.setIndex(tri);
}

// ───── los modelos ─────
function armaPieza(THREE, mundo, objeto, materiales) {
  const { matCerca, matLejos, matSombra, matPelito } = materiales,
    { max } = mundo;
  if (!objeto.isMesh) return;
  const esLejos = objeto.name.startsWith('lejos'),
    nivel = esLejos ? 2 : +objeto.name.slice(-1);
  if (!esLejos) despega(THREE, objeto.geometry, /F_\d$/.test(objeto.name) ? mundo.esqueleto.F : mundo.esqueleto.M);
  const fino = /^(ceja|pesta)/.test(objeto.name),
    cerca = nivel === 0 || nivel === 3,
    malla = pieza(
      THREE,
      objeto.geometry,
      fino ? matPelito[cerca ? 0 : 1] : cerca ? matCerca : matLejos,
      cerca || fino || objeto.name === 'barba_1' ? null : matSombra,
      nivel === 3 ? 24 : nivel === 0 ? Math.min(max, 60) : max
    );
  if (fino) malla.renderOrder = 2;
  malla.name = objeto.name;
  mundo.piezas[objeto.name] = malla;
  mundo.grupo.add(malla);
}

function armaModelos(THREE, mundo, gltf, extra) {
  const { texHuesos } = mundo;
  const datos = gltf.scene.userData.huesos ? gltf.scene.userData : gltf.parser.json.scenes[0].extras;
  mundo.esqueleto = { n: datos.huesos, i: Object.fromEntries(datos.huesos.map((h, i) => [h, i])), M: datos.M, F: datos.F };
  const matCerca = armaMaterial(THREE, texHuesos, extra, 1),
    matLejos = armaMaterial(THREE, texHuesos, extra, 0),
    matSombra = armaSombra(THREE, texHuesos, extra),
    matPelito = [1, 0].map(k => armaMaterial(THREE, texHuesos, extra, k, 1));
  mundo.piezas = {};
  const materiales = { matCerca, matLejos, matSombra, matPelito };
  gltf.scene.traverse(objeto => armaPieza(THREE, mundo, objeto, materiales));
  for (const persona of mundo.gentes.values()) viste(mundo, persona);
}

// lo que comparten todas las funciones de una misma gente
function creaMundo(THREE, max, sombra, ruta) {
  const grupo = new THREE.Group();
  grupo.name = 'gente';
  const datos = new Float32Array(ANCHO * max * 4),
    texHuesos = new THREE.DataTexture(datos, ANCHO, max, THREE.RGBAFormat, THREE.FloatType);
  texHuesos.needsUpdate = true;
  return {
    THREE,
    max,
    sombra,
    grupo,
    datos,
    texHuesos,
    gentes: new Map(),
    libres: Array.from({ length: max }, (_, i) => max - 1 - i),
    piezas: null,
    esqueleto: null,
    calidad: 2,
    personas: null, // las de personas.js; sin ellas, todos llevan el cuerpo de gente.glb
    reloj: 0,
    cuadros: 0,
    caras: unico || (unico = rostros(THREE, ruta)),
    ahora: {},
    matrizCuerpo: new Float32Array(16),
    campo: new THREE.Frustum(),
    matrizCampo: new THREE.Matrix4(),
    esfera: new THREE.Sphere(),
    cuenta: { cerca: 0, medio: 0, lejos: 0 }
  };
}

// las medidas generales: alto, largo de piernas y torso, gordura
function mideProporciones(persona, REPOSO) {
  const ropa = persona.ropa,
    edad = ropa.a,
    mujer = ropa.S === 'F',
    j = suave(0, 1, acota((17 - edad) / 15, 0, 1)) * 0.45 + acota((17 - edad) / 15, 0, 1) * 0.55,
    W = persona.asp && persona.asp.ancho ? persona.asp.ancho : 1,
    viejo = suave(62, 82, edad),
    altoAdulto = (ropa.mujer ? 1.62 : 1.74) * mix(1, 0.97, viejo) * (1 + (azar(persona.sem + 9) - 0.5) * 0.075),
    alto = mix(altoAdulto, 1.74, j) * (edad < 1 ? 0.42 : talla(edad)),
    hip = REPOSO[0][1],
    cue = REPOSO[3][1];
  const escalaCabeza = (ropa.mujer ? mix(0.955, 1, j) : 1) * (1 - 0.15 * j) * (edad < 1 ? 0.86 : 1),
    cab = 0.295 * escalaCabeza,
    piernas = alto * (0.532 - 0.095 * j),
    tor = alto - piernas - cab,
    escalaPierna = piernas / hip,
    escalaTorso = tor / (cue - hip),
    escala = alto / (mujer ? 1.64 : 1.76),
    anchoTorso = mix(1, 0.58, j) * mix(1, W, 0.85),
    fondoTorso = mix(1, 0.66, j) * mix(1, W, 0.9),
    grosor = mix(1, 0.6, j) * mix(1, W, 0.7),
    largoBrazo = escala * mix(1, 0.95, j);
  return {
    ropa,
    edad,
    mujer,
    j,
    W,
    viejo,
    alto,
    escalaCabeza,
    piernas,
    tor,
    hip,
    cue,
    escalaPierna,
    escalaTorso,
    escala,
    anchoTorso,
    fondoTorso,
    grosor,
    largoBrazo
  };
}

// una persona de personas.js ya trae sus proporciones: se la lleva entera a su altura, y apenas más ancha o más angosta
function mideModelo(persona, REPOSO, altoModelo) {
  const medida = mideProporciones(persona, REPOSO),
    { alto, edad, W } = medida,
    escala = alto / altoModelo,
    ancho = escala * mix(1, W, 0.6),
    cabezon = edad < 9 ? 1 + (9 - edad) * 0.035 : 1; // el modelo tiene unos diez años: a los más chicos les falta cabeza
  return {
    ...medida,
    j: 0,
    talle: medida.escala,
    escala,
    escalaCabeza: escala * cabezon,
    escalaPierna: escala,
    escalaTorso: escala,
    anchoTorso: ancho,
    fondoTorso: ancho,
    grosor: ancho,
    largoBrazo: escala
  };
}

// cuánto se estira cada hueso
function escalaHuesos(nombres, medida) {
  const { j, escalaCabeza, escalaPierna, escalaTorso, escala, anchoTorso, fondoTorso, grosor, largoBrazo } = medida;
  return nombres.map(nombre =>
    /cadera|columna|pecho/.test(nombre)
      ? [anchoTorso, escalaTorso, fondoTorso]
      : /cuello|cabeza|pelo/.test(nombre)
        ? [escalaCabeza, escalaCabeza, escalaCabeza]
        : /brazo|ante/.test(nombre)
          ? [grosor, largoBrazo, grosor]
          : /mano|dedos/.test(nombre)
            ? [largoBrazo * mix(1, 1.08, j), largoBrazo, largoBrazo * mix(1, 1.08, j)]
            : /muslo|pierna/.test(nombre)
              ? [grosor, escalaPierna, grosor]
              : [escala, escala, escala]
  );
}

// Cuánto levanta el pecho en la cama para que la cabeza quede sobre la almohada. La almohada es igual para todos:
// a un chico, con la espalda más finita y el cuerpo más corto, le toca levantarse más
const ALTO_ALMOHADA = 0.075, // metros sobre el colchón, ya hundida
  NUCA = 0.09; // metros del hueso de la cabeza a la nuca, en un adulto
function cuantoSeRecuesta(molde, escalas, { talle, escalaCabeza, escalaTorso }) {
  const altoCadera = LOMO * escalas[0][2] * Math.min(1, talle + 0.1),
    altoCabeza = ALTO_ALMOHADA + NUCA * escalaCabeza - molde[4][2] * escalaCabeza,
    largo = (molde[4][1] - molde[0][1]) * escalaTorso;
  return acota((altoCabeza - altoCadera) / largo, 0.03, 0.5);
}

function armaFicha(persona, medida, escalas, REPOSO, molde) {
  const { edad, mujer, j, W, viejo, alto, escalaCabeza, escalaPierna, escala } = medida;
  persona.C = {
    S: escalas,
    RE: REPOSO,
    molde, // de dónde cuelgan el cuello, la cabeza y lo que lleva en la mano
    F: mujer,
    r: medida.talle || escala,
    sy: escalaPierna,
    hs: escalaCabeza,
    fondo: medida.fondoTorso,
    alto,
    viejo,
    j,
    W,
    pierna: REPOSO[13][1] * escalaPierna,
    largo1: 0,
    largo2: 0,
    tob: REPOSO[15][1] * escala,
    pie: escala,
    recuesta: persona.visto ? cuantoSeRecuesta(molde, escalas, medida) : Math.max(0, -molde[4][2]) / (molde[4][1] - REPOSO[0][1]),
    // a los más chicos no les llega la rodilla al borde del asiento: se sientan más adelante
    adelanta: 0,
    sep: (mujer ? 0.062 : 0.078) * mix(1, 0.75, j) * W,
    panza: (acota(W - 1, 0, 0.2) * 0.3 + (edad > 40 && !mujer ? azar(persona.sem + 4) * 0.035 : 0)) * (1 - j)
  };
}

const LOMO = 0.105; // metros de la cadera a la espalda, acostado
const HASTA_EL_BORDE = 0.36; // metros de la cadera al borde del asiento
// largo y dirección de cada tramo del esqueleto, ya a la medida
function mideTramos(molde, medidas, escalas, REPOSO, escalaCabeza) {
  const hueso = (i, hasta) => {
    const factor = escalas[i];
    return [
      (REPOSO[hasta][0] - REPOSO[i][0]) * factor[0],
      (REPOSO[hasta][1] - REPOSO[i][1]) * factor[1],
      (REPOSO[hasta][2] - REPOSO[i][2]) * factor[2]
    ];
  };
  medidas.v = {
    cc: hueso(0, 1),
    cp: hueso(1, 2),
    pn: hueso(2, 3),
    nc: esc(men(molde[4], molde[3]), escalaCabeza),
    pel: esc(men(molde[21], molde[4]), escalaCabeza),
    bI: hueso(2, 5),
    aI: hueso(5, 6),
    mI: hueso(6, 7),
    dI: hueso(7, 8),
    mu: hueso(0, 13),
    pi: hueso(13, 14),
    ti: hueso(14, 15),
    pu: hueso(15, 16)
  };
  medidas.largo1 = lar(medidas.v.pi);
  medidas.largo2 = lar(medidas.v.ti);
  const adelante = [0, 0, 1];
  medidas.B = [
    base(uni(medidas.v.aI), adelante),
    base(uni(medidas.v.mI), adelante),
    base(uni(medidas.v.pi), adelante),
    base(uni(medidas.v.ti), adelante)
  ];
  medidas.lb1 = lar(medidas.v.aI);
  medidas.lb2 = lar(medidas.v.mI);
}

// ───── proporciones: un chico no es un adulto achicado ─────
function cuerpo(mundo, persona) {
  const { esqueleto, personas } = mundo,
    { visto } = persona,
    REPOSO = visto ? visto.reposo : esqueleto[persona.ropa.S],
    molde = visto ? visto.reposo : esqueleto.M,
    medida = visto ? mideModelo(persona, REPOSO, personas.altoDe(REPOSO)) : mideProporciones(persona, REPOSO),
    escalas = escalaHuesos(esqueleto.n, medida);
  armaFicha(persona, medida, escalas, REPOSO, molde);
  mideTramos(molde, persona.C, escalas, REPOSO, medida.escalaCabeza);
  if (visto) persona.C.adelanta = Math.max(0, HASTA_EL_BORDE - persona.C.largo1);
}

// la piel, el pelo, la ropa, los zapatos, los ojos y los labios
function pintaColores(THREE, pone, persona, tela) {
  const ropa = persona.ropa,
    edad = ropa.a;
  pone(
    0,
    apaga(THREE, ropa.tono, 0.12).map(v => v * 0.95),
    suave(38, 78, edad)
  );
  pone(
    1,
    apaga(THREE, ropa.pelo, 0.28).map(v => v * 0.8),
    edad < 17 || ropa.mujer ? 0 : ropa.barba
  );
  pone(2, tela(ropa.c1), ropa.dibujo);
  pone(3, lineal(THREE, ropa.c3), azar(persona.sem + 3));
  pone(4, lineal(THREE, ropa.zap), 0);
  pone(
    5,
    lineal(
      THREE,
      (persona.asp && persona.asp.ojos) ||
        (ropa.luz < 0.5
          ? ['#2a1a10', '#3b2415']
          : ['#2e1c10', '#3b2415', '#3b2415', '#4a2d18', '#5f4022', '#5f4022', '#665735', '#56664c', '#566f82', '#6b7f8a'])[
          Math.floor(azar(persona.sem + 5) * (ropa.luz < 0.5 ? 2 : ropa.luz < 0.68 ? 8 : 10))
        ]
    ),
    0
  );
  pone(
    6,
    lineal(THREE, ['#8a3b3a', '#a14f4a', '#7c2f38'][persona.sem % 3]),
    ropa.mujer && edad > 16 && azar(persona.sem + 16) < 0.6 ? 0.15 + azar(persona.sem + 6) * 0.55 : 0
  );
}

// los rasgos que mezcla rostros.js y lo que la cara lleva pintado
function pintaRasgos(mundo, pone, persona) {
  const ropa = persona.ropa,
    edad = ropa.a;
  const oscuro = ropa.luz < 0.45,
    base = ropa.mujer ? 3 : 0,
    capas = edad < 18 ? [3, 3, 0] : edad < 45 ? [base, base + 1, suave(24, 45, edad)] : [base + 1, base + 2, suave(45, 72, edad)],
    azarDe = vez => azar(persona.sem * 17 + vez);
  persona.genes = {
    sem: persona.sem,
    edad: edad,
    mujer: !!ropa.mujer,
    tono: ropa.luz,
    ancho: persona.asp && persona.asp.ancho,
    padres: persona.asp && persona.asp.padres,
    rasgos: persona.asp && persona.asp.rasgos,
    tipos: persona.asp && persona.asp.tipos
  };
  persona.rostro = null;
  mundo.caras.suelta(persona);
  pone(9, [0, oscuro ? (ropa.mujer ? 7 : 6) : capas[0], oscuro ? base + 2 : capas[1]], oscuro ? suave(50, 80, edad) * 0.45 : capas[2]);
  const A = persona.asp || {};
  pone(
    10,
    [
      [0, 0.0055, 0.01, 0.006, 0.0022, 0.0014][ropa.estilo],
      A.cejas !== undefined ? A.cejas : (ropa.mujer ? 0.25 : 0.5) + azarDe(3) * 0.5,
      0
    ],
    !oscuro && azarDe(4) < 0.22 ? 0.3 + azarDe(5) * 0.6 : 0
  );
  pone(
    11,
    [
      ropa.estilo === 1 || ropa.estilo === 2 ? 1 : ropa.estilo === 3 ? 3 : ropa.estilo === 4 ? 1 : ropa.estilo,
      ropa.sombra,
      0.2 + azarDe(6) * 0.8
    ],
    ropa.pelada ? 0.85 : 0
  );
}

function viste(mundo, persona) {
  const { THREE, datos, piezas, esqueleto } = mundo;
  const ropa = vestir(persona);
  if (!esqueleto) {
    persona.ropa = ropa;
    return;
  }
  if (!buscaModelo(mundo, persona, ropa)) return;
  cuerpo(mundo, persona);
  persona.p0 = ropa.piezas.map(n => piezas[n + '_0']).filter(Boolean);
  persona.p3 = ropa.piezas.map(n => piezas[n + '_3'] || piezas[n + '_0']).filter(Boolean);
  persona.p1 = ropa.piezas.map(n => piezas[n + '_1']).filter(Boolean);
  persona.p2 = [piezas[ropa.lejos]];
  if (persona.visto) ponModelo(piezas, persona);
  const base = (persona.fila * ANCHO + PROP) * 4,
    pone = (i, color, extra) => {
      datos[base + i * 4] = color[0];
      datos[base + i * 4 + 1] = color[1];
      datos[base + i * 4 + 2] = color[2];
      datos[base + i * 4 + 3] = extra;
    },
    tela = color => (ropa.apaga ? apaga(THREE, color) : lineal(THREE, color));
  pintaColores(THREE, pone, persona, tela);
  pintaRasgos(mundo, pone, persona);
  pone(
    7,
    [persona.C.panza, ropa.nino ? 2 : ropa.mujer ? 1 : 0, ropa.S === 'F' ? 1.073 : 1],
    ropa.piezas.some(n => /casco|gorra|sombrero/.test(n)) + 2 * ropa.larga
  );
  pone(
    8,
    ropa.denim ? lineal(THREE, ['#33435a', '#3d4f68', '#26303f', '#55677e'][Math.floor(azar(persona.sem + 7) * 4)]) : tela(ropa.c2),
    0
  );
  datos[base + 3 * 4 + 3] = azar(persona.sem + 3); // el jean va aparte
  datos[base + 3 * 4 + 3] = ropa.denim && !ropa.lejosP ? 1 : 0;
  if (persona.visto) pintaModelo(mundo.personas.colores(persona, persona.visto, tela), pone);
}

// Le busca cuerpo y cabeza en personas.js. Devuelve si hay que vestirla ahora: mientras baja la ropa nueva, sigue con la que tenía puesta
function buscaModelo(mundo, persona, ropa) {
  const antes = persona.ropa;
  persona.ropa = ropa;
  const visto = mundo.personas ? mundo.personas.busca(persona) : { hay: false },
    llego = !!(visto.cuerpo && visto.cabeza);
  persona.espera = visto.hay && !llego;
  if (persona.espera && persona.visto) {
    persona.ropa = antes;
    return false;
  }
  persona.visto = llego ? visto : null;
  return true;
}

// La mochila está hecha para la espalda del cuerpo de respaldo: se copia a la medida de cada esqueleto de personas.js,
// que además es más angosto y más chato: sin ajustarla, las tiras quedan en el aire
const ANGOSTA = 0.85,
  CHATA = 0.72,
  APOYO = -0.143; // metros: dónde toca la espalda, en el modelo
const PECHO = 2,
  CUELLO = 3;
function mideMochilas(THREE, mundo, reposos) {
  const { piezas, esqueleto, max } = mundo,
    espalda = reposo => reposo[CUELLO][1] - reposo[PECHO][1],
    [, altoPecho, fondoPecho] = esqueleto.M[PECHO];
  for (const nombre in reposos)
    for (const nivel of [0, 1]) {
      const original = piezas['mochila_' + nivel],
        [, alto, fondo] = reposos[nombre][PECHO],
        escala = espalda(reposos[nombre]) / espalda(esqueleto.M),
        geometria = original.geometry.clone();
      const apoyaEn = fondo + (APOYO - fondoPecho) * escala * 0.85;
      geometria
        .translate(0, -altoPecho, -APOYO)
        .scale(escala * ANGOSTA, escala, escala * CHATA)
        .translate(0, alto, apoyaEn);
      const malla = pieza(THREE, geometria, original.material, original.customDepthMaterial, max);
      malla.name = `mochila_${nombre}_${nivel}`;
      piezas[malla.name] = malla;
      mundo.grupo.add(malla);
    }
}

// lo que lleva encima sigue siendo de gente.glb; el resto es el modelo entero
function ponModelo(piezas, persona) {
  const { cuerpo: ropaPuesta, cabeza, esqueleto } = persona.visto,
    sueltasDe = mallas =>
      mallas
        .filter(malla => /^(mochila|bolsa|valija|baston)_/.test(malla.name))
        .map(malla => piezas[malla.name.replace('mochila_', `mochila_${esqueleto}_`)]),
    sueltas = sueltasDe(persona.p1);
  const deCerca = sueltasDe(persona.p0);
  persona.p0 = [...deCerca, ropaPuesta.piezas[0], cabeza.piezas[0]];
  persona.p3 = [...deCerca, ropaPuesta.piezas[3], cabeza.piezas[3]];
  persona.p1 = [...sueltas, ropaPuesta.piezas[1], cabeza.piezas[1]];
  persona.p2 = [...sueltas, ropaPuesta.piezas[2], cabeza.piezas[2]];
}

function pintaModelo(colores, pone) {
  const { piel, pelo, arriba, abajo, manos, cara, gorro } = colores;
  pone(0, piel, 0);
  pone(1, ...pelo);
  pone(2, ...arriba);
  pone(3, arriba[0], 0);
  pone(8, ...abajo);
  pone(9, [0, 0, 0], 0);
  pone(12, manos, 0);
  pone(13, cara, gorro);
}

// al llegar un modelo, se viste quien lo estaba esperando
function visteALosQueEsperan(mundo) {
  for (const persona of mundo.gentes.values()) if (persona.espera) viste(mundo, persona);
}

// ───── lista del cuadro ─────
const claveDe = pedido =>
  `${pedido.oficio || ''}|${pedido.bolsa || pedido.pose === 'con bolsa' ? 1 : 0}|${pedido.valija ? 1 : 0}|${pedido.mochila ? 1 : 0}|${pedido.mujer}`;

function creaPersona(pedido, fila) {
  const sem = typeof pedido.id === 'number' ? pedido.id + 1 : [...String(pedido.id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  return {
    id: pedido.id,
    sem,
    fila,
    x: pedido.x,
    y: pedido.y || 0,
    z: pedido.z,
    rum: pedido.rumbo || 0,
    ux: pedido.x,
    uz: pedido.z,
    fase: azar(sem) < 0.5 ? 0.12 : 0.62,
    vel: 0,
    anda: 0,
    A: null,
    pies: null,
    t0: azar(sem + 1) * 100,
    girov: 0
  };
}

function actualizaPersona(mundo, persona, pedido) {
  persona.esta = true;
  const firma = claveDe(pedido);
  if (persona.asp !== pedido.asp || persona.k !== firma) {
    persona.asp = pedido.asp;
    persona.k = firma;
    persona.oficio = pedido.oficio;
    persona.bolsa = pedido.bolsa || pedido.pose === 'con bolsa';
    persona.valija = pedido.valija;
    persona.mochila = pedido.mochila;
    persona.mujer = pedido.mujer;
    viste(mundo, persona);
  }
  persona.x = pedido.x;
  persona.y = pedido.y || 0;
  persona.z = pedido.z;
  if (pedido.rumbo !== undefined) persona.rq = pedido.rumbo;
  persona.v = pedido.v || 0;
  persona.pose = pedido.pose || 'parado';
  persona.asiento = pedido.asiento;
  persona.mira = pedido.mira;
  persona.lecho = pedido.lecho;
  persona.duerme = pedido.duerme;
}

function ponLista(mundo, lista) {
  const { gentes, libres, caras } = mundo;
  for (const persona of gentes.values()) persona.esta = false;
  for (const pedido of lista) {
    let persona = gentes.get(pedido.id);
    if (!persona) {
      if (!libres.length) continue;
      persona = creaPersona(pedido, libres.pop());
      gentes.set(pedido.id, persona);
    }
    actualizaPersona(mundo, persona, pedido);
  }
  for (const [id, persona] of gentes)
    if (!persona.esta) {
      caras.suelta(persona);
      libres.push(persona.fila);
      gentes.delete(id);
    }
}

// ───── el movimiento ─────
// cómo camina cada uno: cuál de las caminatas grabadas copia, cuánto alarga el paso y cuánto se mueve
const eligeCaminata = persona => ({
  cual: Math.floor(azar(persona.sem + 41) * cuantosMovimientos(sexoDe(persona), 'camina')),
  alarga: 0.94 + azar(persona.sem + 42) * 0.12,
  mueve: 0.85 + azar(persona.sem + 43) * 0.25
});
const zancada = persona => {
  const escala = Math.sqrt(persona.C.pierna / 0.92),
    velocidad = persona.vel / escala,
    alarga = persona.marcha ? persona.marcha.alarga : 1;
  // como la gente: al apurarse alarga el paso, pero sobre todo da más pasos
  return acota(1.17 * Math.sqrt(velocidad), 0.5, 1.75) * escala * escala * mix(1, 0.84, persona.C.viejo) * alarga;
};
const vuelta = x => Math.atan2(Math.sin(x), Math.cos(x)); // el giro más corto
const huella = (persona, lado, adelante, angulo) => {
  const seno = Math.sin(angulo),
    coseno = Math.cos(angulo),
    x = lado * (persona.C.sep + (persona.anda < 0.5 ? 0.018 : 0)),
    desvio = persona.anda ? persona.mr : 0,
    senoDesvio = Math.sin(angulo + desvio),
    cosDesvio = Math.cos(angulo + desvio);
  return [persona.x + senoDesvio * adelante + coseno * x, persona.z + cosDesvio * adelante - seno * x];
}; // en el piso, a `adelante` metros. angulo: giro sobre el eje vertical; persona.mr: hacia dónde camina respecto de adonde mira
const acerca = (pie, destino, tol, max, parte) => {
  const x = pie.x - destino[0],
    z = pie.z - destino[1],
    distancia = Math.hypot(x, z);
  if (distancia > tol) {
    const queda = Math.min(max, tol + (distancia - tol) * parte) / distancia;
    pie.x = destino[0] + x * queda;
    pie.z = destino[1] + z * queda;
  }
}; // un pie apoyado no se va más lejos de lo que da la pierna
// el pie no mira más lejos que `tope` de donde apunta el cuerpo
function giraPie(pie, angulo, desde, tope) {
  const desvio = vuelta(pie.an - angulo - desde);
  if (Math.abs(desvio) > tope) pie.an = angulo + desde + Math.sign(desvio) * tope;
  else pie.an = angulo + desde + desvio;
}

// empieza o deja de caminar
function cambiaMarcha(persona, quiere, angulo) {
  if (quiere && !persona.anda) {
    persona.anda = 1;
    persona.marcha = eligeCaminata(persona);
    persona.marcha.lleva = 0;
    persona.marcha.apoyado = cuantoApoya(sexoDe(persona), persona.marcha.cual);
    const seno = Math.sin(angulo + persona.mr),
      coseno = Math.cos(angulo + persona.mr),
      adelante = persona.pies.map(f => (f.x - persona.x) * seno + (f.z - persona.z) * coseno);
    persona.fase = persona.marcha.apoyado - (adelante[0] < adelante[1] ? 0 : 0.5);
    for (const pie of persona.pies) pie.u = -1;
  } else if (!quiere && persona.anda) {
    persona.anda = 0;
    for (const pie of persona.pies)
      if (pie.u >= 0) {
        pie.u = 0;
        pie.dx = pie.x;
        pie.dz = pie.z;
        pie.da = pie.an;
        pie.desdeAlto = pie.alza;
      }
  }
}

// el pie apoyado no se mueve de donde pisó: solo rueda del talón a la punta
function apoyaPie(persona, pie, paso, ciclo, angulo, suaviza) {
  pie.u = -1;
  acerca(pie, huella(persona, pie.l, paso * (persona.marcha.apoyado / 2 - ciclo), angulo), 0.05, 0.16, 1 - suaviza);
  giraPie(pie, angulo, pie.l * 0.07, 0.45);
}

// el pie en el aire, camino a donde va a apoyar
function vuelaPie(persona, pie, paso, ciclo, angulo, avance) {
  const { apoyado } = persona.marcha,
    vuelo = (ciclo - apoyado) / (1 - apoyado);
  if (pie.u < 0) {
    // en este cuadro la persona ya avanzó: ese tramo se devuelve, porque abajo se descuenta
    const recien = paso * (1 - apoyado) * vuelo;
    pie.dx = pie.x - persona.x + Math.sin(angulo + persona.mr) * recien;
    pie.dz = pie.z - persona.z + Math.cos(angulo + persona.mr) * recien;
    pie.da = vuelta(pie.an - angulo);
  }
  pie.u = vuelo;
  const destino = huella(persona, pie.l, (paso * apoyado) / 2 + (1 - vuelo) * (1 - apoyado) * paso, angulo),
    corre = paso * (1 - apoyado) * vuelo,
    correX = Math.sin(angulo + persona.mr) * corre,
    correZ = Math.cos(angulo + persona.mr) * corre;
  pie.x = mix(persona.x + pie.dx - correX, destino[0], avance);
  pie.z = mix(persona.z + pie.dz - correZ, destino[1], avance);
  pie.an = angulo + mix(pie.da, pie.l * 0.07, avance);
}

// quieto: si el lugar del pie quedó lejos, da un pasito
function acomodaPie(persona, i, angulo, sent, segundos, suaviza) {
  const pie = persona.pies[i],
    sen = persona.A ? persona.A.sen : 0;
  const abre = pie.l * 0.1,
    falta = acota(vuelta((persona.rq === undefined ? persona.rum : persona.rq) - persona.rum), -0.7, 0.7),
    anguloPie = angulo - falta,
    destino = huella(
      persona,
      pie.l,
      sent + (persona.pose === 'parado' && sen < 0.1 ? pie.l * (azar(persona.sem + 8) - 0.5) * 0.1 : 0),
      anguloPie
    ),
    distancia = Math.hypot(destino[0] - pie.x, destino[1] - pie.z),
    desvio = Math.abs(vuelta(anguloPie + abre - pie.an)),
    otro = persona.pies[1 - i],
    dur = distancia > 0.25 ? 0.36 : distancia > 0.15 || desvio > 0.5 ? 0.28 : 0.4;
  if (pie.u < 0 && (otro.u < 0 || otro.u > 0.55) && (distancia > 0.06 || desvio > 0.35)) {
    pie.u = 0;
    pie.dx = pie.x;
    pie.dz = pie.z;
    pie.da = pie.an;
    pie.desdeAlto = pie.alza;
  }
  if (pie.u >= 0) {
    pie.u = Math.min(1, pie.u + segundos / dur);
    const avance = suave(0, 1, pie.u);
    pie.x = mix(pie.dx, destino[0], avance);
    pie.z = mix(pie.dz, destino[1], avance);
    pie.an = pie.da + vuelta(anguloPie + abre - pie.da) * avance;
    pie.cab *= Math.exp(-segundos * 10);
    const largo = Math.hypot(destino[0] - pie.dx, destino[1] - pie.dz);
    pie.alza = Math.sin(MEDIA_VUELTA * avance) * (0.03 + largo * 0.09) + (pie.desdeAlto || 0) * (1 - avance);
    pie.plano = 0;
    if (pie.u >= 1) {
      pie.u = -1;
      pie.alza = 0;
    }
  } else {
    acerca(pie, destino, 0.45, 0.55, 1 - suaviza); // al frenar queda donde pisó hasta que le toca dar el pasito
    pie.cab *= Math.exp(-segundos * 10);
    pie.alza *= Math.exp(-segundos * 10);
    pie.plano = 1;
  }
  giraPie(pie, angulo, abre, 0.8);
}

function mueveUnPie(persona, i, paso, angulo, sent, segundos, suaviza) {
  if (!persona.anda) return acomodaPie(persona, i, angulo, sent, segundos, suaviza);
  const pie = persona.pies[i],
    ciclo = (persona.fase + (i ? 0.5 : 0)) % 1,
    { apoyado, cual } = persona.marcha,
    { avanza, alza, cabecea } = pisadaGrabada(sexoDe(persona), cual, ciclo),
    impulso = acota(paso / 1.2, 0.35, 1.1);
  // al arrancar, el talón se levanta de a poco
  const arranca = suave(0, 0.2, persona.marcha.lleva);
  pie.cab = mix(pie.cab, cabecea * impulso, arranca);
  pie.alza = mix(pie.alza, alza * impulso * persona.C.pierna, arranca);
  pie.plano = ciclo < apoyado ? 1 : 1 - suave(0, 0.35, (ciclo - apoyado) / (1 - apoyado));
  if (ciclo < apoyado) apoyaPie(persona, pie, paso, ciclo, angulo, suaviza);
  else {
    // la grabación tiene pocos cuadros: el despegue cae entre dos, y sin esto el pie saltaría hacia adelante
    const alDespegar = pisadaGrabada(sexoDe(persona), cual, apoyado).avanza;
    vuelaPie(persona, pie, paso, ciclo, angulo, Math.max(0, (avanza - alDespegar) / (1 - alDespegar)));
  }
}

function pies(persona, segundos, angulo, dist) {
  const sen = persona.A ? persona.A.sen : 0,
    sentado = SENT.has(persona.pose),
    quiere = persona.vel > (persona.anda ? 0.06 : 0.12) && !sentado && sen < 0.35 && persona.pose !== 'acuesta' && persona.ropa.a >= 1,
    girando = Math.min(1, Math.abs(persona.gv || 0) / 4),
    paso = zancada(persona) * (1 - 0.45 * girando),
    ade = persona.C.largo1 * (persona.pose === 'piso' ? 1.3 : 0.92),
    sent = sentado ? ade : ade * sen;
  if (!persona.pies || persona.salto)
    persona.pies = [1, -1].map(lado => {
      const punto = huella(persona, lado, sent, angulo);
      return { l: lado, x: punto[0], z: punto[1], an: angulo + lado * 0.06, u: -1, dx: 0, dz: 0, cab: 0, alza: 0 };
    });
  cambiaMarcha(persona, quiere, angulo);
  if (persona.anda) {
    persona.fase = (persona.fase + (dist + Math.abs(persona.gv || 0) * segundos * 0.22) / paso + 1) % 1;
    persona.marcha.lleva += segundos;
  }
  persona.L = paso;
  const suaviza = 1 - Math.exp(-segundos * 11);
  persona.pies.forEach((pie, i) => mueveUnPie(persona, i, paso, angulo, sent, segundos, suaviza));
}

// ───── adónde van tronco, cabeza y brazos ─────
// Los brazos: dirección de cada tramo respecto del pecho (x hacia afuera), hacia dónde mira el pulgar y cuánto cierra la mano
const ABRE_NORMAL = 0.09;
const abreBrazos = persona => ABRE_NORMAL + (persona.C.W - 1) * 0.5 + (persona.ropa.r === 'policia' ? 0.1 : 0);
const cuelgaBrazo = abre => ({ u: [Math.sin(abre), -1, 0.04], a: [0.02, -1, 0.2], p: [-0.25, 0, 1], c: 0.35 });

const sexoDe = persona => (persona.ropa.mujer ? 'F' : 'M');
const separaMas = persona => abreBrazos(persona) - ABRE_NORMAL;

const ESTIRA_LAS_PIERNAS = 0.006; // metros: con la cadera un centímetro más baja, la rodilla ya queda doblada unos 18 grados
function poseCamina(pose, persona) {
  const { cual, mueve } = persona.marcha,
    fuerza = acota(persona.vel / 1.1, 0.3, 1.15) * mix(1, 0.7, persona.C.viejo) * mueve;
  pose.cab *= 0.5;
  pose.baja -= ESTIRA_LAS_PIERNAS;
  copiaMovimiento(pose, {
    sexo: sexoDe(persona),
    clase: 'camina',
    cual,
    avance: persona.fase,
    fuerza,
    abre: separaMas(persona),
    paso: (persona.L * 0.9) / persona.C.pierna // la pierna de las grabaciones mide 0,9
  });
}

// de a ratos habla y de a ratos escucha; cada rato dura lo que la grabación
function ratoDeCharla(persona, tiempo) {
  const ratos = tiempo / duraMovimiento(sexoDe(persona), 'escucha', 0) + azar(persona.sem + 21);
  return { ratos, suerte: azar(persona.sem + Math.floor(ratos) * 31) };
}
const leTocaHablar = (persona, tiempo) => ratoDeCharla(persona, tiempo).suerte < 0.5;

function poseCharla(pose, persona, tiempo) {
  const sexo = sexoDe(persona),
    { ratos, suerte } = ratoDeCharla(persona, tiempo);
  const clase = leTocaHablar(persona, tiempo) ? 'habla' : 'escucha',
    cual = Math.floor(suerte * 2 * cuantosMovimientos(sexo, clase)) % cuantosMovimientos(sexo, clase);
  copiaMovimiento(pose, { sexo, clase, cual, avance: ratos, abre: separaMas(persona) });
}

function poseReza(pose, persona, tiempo, vaiven) {
  pose.ac = 0.38 + vaiven(0.5, 2) * 0.02;
  pose.cab = 0;
  pose.rc = 0;
  pose.ap += 0.06;
  for (const i of [0, 1])
    pose.B[i] = { ik: [0.012, -0.075, 0.235], u: [0.3, -1, 0.1], p: [-0.05, 0.75, -0.55], d: [-0.06, 0.85, 0.5], c: 0.05 };
}

function poseArrodilla(pose, persona, tiempo, vaiven) {
  const medidas = persona.C;
  const semilla = persona.sem;
  const variante = azar(semilla + 21);
  pose.rod = 1;
  pose.ap = 0.05 + medidas.viejo * 0.1 + vaiven(0.24, 3) * 0.012;
  pose.ac = 0.08 + variante * 0.2 + vaiven(0.17, 2) * 0.03;
  pose.cab = vaiven(0.13, 1) * 0.05;
  pose.rc = 0;
  for (const i of [0, 1])
    pose.B[i] = {
      ik: [0.01, -0.13 - variante * 0.03, 0.285],
      u: [0.62, -1, 0.22],
      p: [-0.05, 0.75, -0.55],
      d: [-0.06, 0.85, 0.5],
      c: variante > 0.6 ? 0.75 : 0.05
    };
}

function poseAcuesta(pose, persona, tiempo) {
  const semilla = persona.sem;
  pose.yace = 1;
  pose.ap = persona.C.recuesta;
  pose.ac = 0.16;
  pose.cab = (azar(semilla + 14) - 0.5) * 0.7;
  pose.rc = 0;
  const respira = Math.sin(tiempo * 1.3 + semilla) * 0.01;
  pose.B[0] = { u: [0.22, -1, 0.06], a: [-0.42, -1, 0.34 + respira], p: [-0.7, 0.2, 0.7], c: 0.35 };
  pose.B[1] =
    azar(semilla + 15) < 0.5
      ? { u: [0.24, -1, 0.02], a: [0.1, -1, 0.05], p: [-0.2, 0, 1], c: 0.4 }
      : { u: [0.24, -1, 0.06], a: [-0.5, -1, 0.3 + respira], p: [-0.7, 0.2, 0.7], c: 0.35 };
}

function posePiso(pose, persona, tiempo, vaiven) {
  pose.sent = 1;
  pose.ap = 0.16;
  pose.ai = -0.05;
  pose.cab = vaiven(0.4, 1) * 0.4;
  pose.ac = 0.3 + vaiven(0.3, 2) * 0.06;
  for (const i of [0, 1])
    pose.B[i] = {
      ik: [0.1 + vaiven(1.1, i * 5) * 0.05, -0.36 + Math.max(0, vaiven(0.9, i * 7)) * 0.1, 0.36 + vaiven(0.8, i * 3) * 0.05],
      u: [0.45, -1, 0.1],
      p: [-0.6, 0.7, 0.2],
      d: [-0.2, -0.4, 1],
      c: 0.5
    };
}

function poseCome(pose, persona, tiempo, vaiven) {
  const semilla = persona.sem;
  const bocado = suave(0.15, 0.9, Math.sin(tiempo * 1.15 + semilla)),
    enMesa = i => ({ ik: [0.13, -0.285, 0.31], u: [0.42, -1, 0.05], p: [-0.7, 0.6, 0.2], d: [-0.3, -0.1, 1], c: 0.8 });
  pose.sent = 1;
  pose.ap = 0.09 + bocado * 0.04;
  pose.ai = -0.04;
  pose.ac = 0.18 - bocado * 0.06;
  pose.cab = vaiven(0.25, 1) * 0.22 * (1 - bocado);
  pose.B = [enMesa(0), enMesa(1)];
  pose.B[0].ik = [mix(0.13, 0.02, bocado), mix(-0.27, 0.015, bocado), mix(0.33, 0.185, bocado)];
  pose.B[0].d = [mix(-0.3, -0.7, bocado), mix(-0.1, 0.45, bocado), mix(1, -0.2, bocado)];
}

function poseMate(pose, persona, tiempo, vaiven) {
  const semilla = persona.sem;
  const sorbo = suave(0.55, 0.98, Math.sin(tiempo * 0.62 + semilla));
  pose.sent = 1;
  pose.ap = 0.02;
  pose.ai = -0.1;
  pose.cab = vaiven(0.3, 1) * 0.35 * (1 - sorbo);
  pose.ac = 0.06 + sorbo * 0.1;
  pose.B[0] = {
    ik: [mix(0.12, 0.015, sorbo), mix(-0.26, -0.035, sorbo), mix(0.27, 0.205, sorbo)],
    u: [0.42, -1, 0.08],
    p: [-0.5, 0.8, 0],
    d: [mix(-0.3, -0.8, sorbo), 0.1, mix(1, 0.3, sorbo)],
    c: 1
  };
  pose.B[1] = { ik: [0.085, -0.4, 0.3], u: [0.35, -1, 0.1], p: [-0.8, 0.3, 0.4], d: [-0.12, -0.25, 1], c: 0.22 };
}

function poseLee(pose, persona, tiempo, vaiven) {
  const semilla = persona.sem;
  const vuelta = Math.max(0, vaiven(0.23, 9) - 0.75) * 4;
  pose.sent = 1;
  pose.ap = 0.03;
  pose.ai = -0.12;
  pose.ac = 0.36 + vaiven(0.15, 2) * 0.03;
  pose.cab = Math.sin(tiempo * 0.8 + semilla) * 0.07;
  pose.B[0] = {
    ik: [0.085 - vuelta * 0.06, -0.2 + vuelta * 0.03, 0.285],
    u: [0.4, -1, 0.02],
    p: [-0.2, 0.9, 0.35],
    d: [-0.35, 0.35, 1],
    c: 0.75
  };
  pose.B[1] = { ik: [0.085, -0.2, 0.285], u: [0.4, -1, 0.02], p: [-0.2, 0.9, 0.35], d: [-0.35, 0.35, 1], c: 0.75 };
}

function poseCelu(pose, persona, tiempo, vaiven) {
  const tecleo = Math.max(0, vaiven(2.6, 5)) * 0.01;
  pose.sent = 1;
  pose.ap = 0.05;
  pose.ai = -0.08;
  pose.ac = 0.4 + vaiven(0.15, 2) * 0.03;
  pose.cab = vaiven(0.2, 1) * 0.1;
  pose.B[0] = { ik: [0.045 + tecleo, -0.2 + tecleo, 0.27], u: [0.42, -1, 0.02], p: [-0.2, 0.9, 0.35], d: [-0.35, 0.35, 1], c: 0.7 };
  pose.B[1] = { ik: [0.06, -0.215, 0.265], u: [0.4, -1, 0.02], p: [-0.2, 0.9, 0.35], d: [-0.35, 0.35, 1], c: 0.8 };
}

function poseTeclea(pose, persona, tiempo, vaiven) {
  pose.sent = 1;
  pose.ap = 0.07;
  pose.ai = -0.03;
  pose.ac = 0.05 + vaiven(0.3, 2) * 0.04;
  pose.cab = vaiven(0.35, 1) * 0.14;
  for (const i of [0, 1])
    pose.B[i] = {
      ik: [0.085 + vaiven(1.3, i * 5) * 0.018, -0.285 + vaiven(6.5, i * 7) * 0.01, 0.375 + vaiven(1.7, i * 3) * 0.012],
      u: [0.32, -1, -0.02],
      p: [-0.9, 0.4, 0.1],
      d: [-0.12, -0.1, 1],
      c: 0.5 + vaiven(7.5, i) * 0.16
    };
}

function poseGuitarra(pose, persona, tiempo, vaiven) {
  const semilla = persona.sem;
  const compas = tiempo * 5.2 + semilla,
    rasgueo = Math.sin(compas) * 0.035;
  pose.sent = 1;
  pose.ap = 0.06;
  pose.ai = -0.06;
  pose.ac = 0.16 + vaiven(0.3, 2) * 0.05;
  pose.cab = 0.22 + vaiven(0.35, 1) * 0.16;
  pose.rc = vaiven(0.5, 4) * 0.05;
  pose.B[0] = { ik: [0.1, -0.27 + rasgueo, 0.27], u: [0.62, -1, 0.02], p: [-0.3, 0.8, 0.3], d: [-0.75, -0.35, 0.5], c: 0.45 };
  pose.B[1] = {
    ik: [0.3, -0.13 + vaiven(0.7, 5) * 0.015, 0.33 + vaiven(0.6, 6) * 0.02],
    u: [0.55, -1, 0.15],
    p: [-0.2, 0.6, -0.6],
    d: [-0.1, 0.75, 0.4],
    c: 0.85 + vaiven(2.2, 7) * 0.2
  };
}

function poseTeje(pose, persona, tiempo, vaiven) {
  pose.sent = 1;
  pose.ap = 0.07;
  pose.ai = -0.06;
  pose.ac = 0.34 + vaiven(0.2, 2) * 0.04;
  pose.cab = vaiven(0.25, 1) * 0.1;
  for (const i of [0, 1])
    pose.B[i] = {
      ik: [0.06 + vaiven(3.1, i * 5) * 0.012, -0.255 + vaiven(3.7, i * 7) * 0.014, 0.285 + vaiven(2.9, i * 3) * 0.012],
      u: [0.42, -1, 0.02],
      p: [-0.4, 0.85, 0.2],
      d: [-0.55, 0.15, 0.8],
      c: 0.95
    };
}

function poseDibuja(pose, persona, tiempo, vaiven) {
  const semilla = persona.sem;
  const trazo = tiempo * 3.1 + semilla;
  pose.sent = 1;
  pose.ap = 0.14;
  pose.ai = -0.03;
  pose.ac = 0.3 + vaiven(0.2, 2) * 0.04;
  pose.cab = vaiven(0.3, 1) * 0.12;
  pose.B[0] = {
    ik: [0.05 + Math.cos(trazo) * 0.03, -0.29, 0.35 + Math.sin(trazo * 1.3) * 0.025],
    u: [0.42, -1, 0.05],
    p: [-0.5, 0.75, 0.1],
    d: [-0.35, -0.35, 1],
    c: 0.95
  };
  pose.B[1] = { ik: [0.12, -0.295, 0.32], u: [0.42, -1, 0.05], p: [-0.9, 0.4, 0.1], d: [-0.45, -0.1, 1], c: 0.25 };
}

function poseArma(pose, persona, tiempo, vaiven) {
  pose.sent = 1;
  pose.ap = 0.13;
  pose.ai = -0.03;
  pose.ac = 0.32 + vaiven(0.25, 2) * 0.05;
  pose.cab = vaiven(0.35, 1) * 0.14;
  for (const i of [0, 1])
    pose.B[i] = {
      ik: [0.075 + vaiven(1.5, i * 5) * 0.025, -0.255 + vaiven(1.9, i * 7) * 0.02, 0.35 + vaiven(1.2, i * 3) * 0.02],
      u: [0.42, -1, 0.05],
      p: [-0.6, 0.7, 0.1],
      d: [-0.45, -0.25, 1],
      c: 0.85 + vaiven(2.4, i) * 0.2
    };
}

function poseOye(pose, persona, tiempo, vaiven) {
  const semilla = persona.sem;
  const golpe = Math.sin(tiempo * 5.6 + semilla);
  pose.sent = 1;
  pose.ap = 0.01;
  pose.ai = -0.1;
  pose.ac = 0.05 + golpe * 0.035;
  pose.cab = vaiven(0.3, 1) * 0.28;
  pose.rc = Math.sin(tiempo * 2.8 + semilla) * 0.04;
  for (const i of [0, 1])
    pose.B[i] = {
      ik: [0.085, -0.4 + (i ? 0 : Math.max(0, golpe) * 0.018), 0.3],
      u: [0.35, -1, 0.1],
      p: [-0.8, 0.3, 0.4],
      d: [-0.12, -0.25, 1],
      c: 0.22
    };
}

function poseRiega(pose, persona, tiempo, vaiven) {
  pose.ap = 0.13;
  pose.ac = 0.22;
  pose.cab = vaiven(0.3, 1) * 0.1;
  pose.B[0] = { ik: [0.05, -0.2 + vaiven(0.5, 5) * 0.015, 0.37], u: [0.4, -1, 0.05], p: [-0.5, 0.8, 0.1], d: [-0.1, -0.2, 1], c: 1.3 };
}

function poseBaila(pose, persona, tiempo) {
  const semilla = persona.sem;
  const compas = tiempo * 5.6 + semilla,
    vaivenA = Math.sin(compas / 2),
    vaivenB = Math.cos(compas);
  pose.roll = vaivenA * 0.085;
  pose.sx = vaivenA * 0.04;
  pose.cad = vaivenA * 0.1;
  pose.pec = -vaivenA * 0.12;
  pose.baja = 0.022 + vaivenB * 0.014;
  pose.ac = 0.02 + vaivenB * 0.03;
  pose.cab = -vaivenA * 0.1;
  pose.B[0] = {
    ik: [0.15 + vaivenA * 0.04, -0.2 + vaivenB * 0.03, 0.25 + vaivenA * 0.05],
    u: [0.62, -1, 0.02],
    p: [-0.6, 0.5, 0.3],
    d: [-0.3, 0.35, 1],
    c: 0.75
  };
  pose.B[1] = {
    ik: [0.15 - vaivenA * 0.04, -0.2 - vaivenB * 0.03, 0.25 - vaivenA * 0.05],
    u: [0.62, -1, 0.02],
    p: [-0.6, 0.5, 0.3],
    d: [-0.3, 0.35, 1],
    c: 0.75
  };
}

function poseDientes(pose, persona, tiempo, vaiven) {
  const cepillo = Math.sin(tiempo * 15) * 0.016;
  pose.ap = 0.1;
  pose.ac = 0.1;
  pose.cab = vaiven(0.5, 1) * 0.1;
  pose.B[0] = { ik: [0.045 + cepillo, 0.005, 0.185], u: [0.75, -1, 0.1], p: [-0.3, 0.9, 0.1], d: [-1, 0.25, 0.2], c: 1.1 };
}

function poseCocina(pose, persona, tiempo, vaiven) {
  const semilla = persona.sem;
  pose.ap = 0.1 + vaiven(0.6, 3) * 0.02;
  pose.ac = 0.26 + vaiven(0.4, 2) * 0.05;
  pose.cab = vaiven(0.45, 1) * 0.16;
  const vuelta = tiempo * 2.4 + semilla;
  pose.B[0] = {
    ik: [0.05 + Math.cos(vuelta) * 0.035, -0.22, 0.35 + Math.sin(vuelta) * 0.035],
    u: [0.45, -1, 0.05],
    p: [-0.5, 0.8, 0.1],
    d: [-0.3, -0.3, 1],
    c: 1
  };
  pose.B[1] = {
    ik: [0.12 + vaiven(0.9, 5) * 0.03, -0.25 + vaiven(1.3, 7) * 0.02, 0.32],
    u: [0.35, -1, 0.05],
    p: [-0.7, 0.7, 0.1],
    d: [-0.25, -0.25, 1],
    c: 0.6
  };
}

function poseSentado(pose, persona, tiempo, vaiven) {
  const medidas = persona.C;
  pose.sent = 1;
  pose.ap = 0.02 + medidas.viejo * 0.1;
  pose.ai = -0.1;
  pose.cab = vaiven(0.3, 1) * 0.3;
  pose.ac = 0.05 + vaiven(0.2, 2) * 0.06;
  for (const i of [0, 1]) pose.B[i] = { ik: [0.085, -0.4, 0.3], u: [0.35, -1, 0.1], p: [-0.8, 0.3, 0.4], d: [-0.12, -0.25, 1], c: 0.22 };
}

// barrer, carpir o palear: las dos manos en el mango
function poseConHerramienta(pose, tarea, seno, coseno) {
  pose.herr = tarea === 'limpieza' ? 'escoba' : 'pala';
  pose.ap = 0.26 + seno * 0.06;
  pose.ac = 0.2;
  pose.cab = -0.12 + seno * 0.06;
  pose.pec = seno * 0.16;
  pose.baja = 0.035;
  pose.B[0] = { ik: [0.02 + seno * 0.06, -0.16 + coseno * 0.02, 0.3], u: [0.4, -1, 0.1], p: [-0.3, 1, 0.1], d: [-0.5, -0.3, 0.8], c: 1.25 };
  pose.B[1] = { ik: [0.1 - seno * 0.07, -0.4, 0.3], u: [0.5, -1, 0], p: [-0.3, 0.8, 0.4], d: [0.1, -0.7, 0.7], c: 1.25 };
}

// el trabajo de mesa o de mostrador
function poseDeMesa(pose, vaiven) {
  pose.ap += 0.12 + vaiven(0.6, 3) * 0.02;
  pose.ac = 0.24 + vaiven(0.4, 2) * 0.05;
  pose.cab = vaiven(0.45, 1) * 0.16;
  for (const i of [0, 1])
    pose.B[i] = {
      ik: [0.1 + vaiven(1.5, i * 5) * 0.035, -0.235 + vaiven(2.3, i * 7) * 0.025, 0.34 + vaiven(1.2, i * 3) * 0.03],
      u: [0.35, -1, 0.05],
      p: [-0.7, 0.7, 0.1],
      d: [-0.25, -0.25, 1],
      c: 0.55 + vaiven(2.9, i) * 0.15
    };
}

function poseTrabaja(pose, persona, tiempo, vaiven) {
  const semilla = persona.sem;
  const nombre = persona.pose;
  const tarea = nombre === 'barre' ? 'limpieza' : persona.ropa.r,
    fase = tiempo * 2.1 + semilla,
    seno = Math.sin(fase),
    coseno = Math.cos(fase);
  if (tarea === 'limpieza' || tarea === 'campo' || tarea === 'obra') poseConHerramienta(pose, tarea, seno, coseno);
  else poseDeMesa(pose, vaiven);
}

// parada, cuánto de la inclinación grabada de la cadera: entera, una de las rodillas queda muy adelantada
const LADEA_LA_CADERA = 0.25;

function poseParado(pose, persona, tiempo) {
  const semilla = persona.sem,
    edad = persona.ropa.a,
    sexo = sexoDe(persona),
    cual = Math.floor(azar(semilla + 22) * cuantosMovimientos(sexo, 'parado')),
    avance = tiempo / duraMovimiento(sexo, 'parado', cual) + azar(semilla + 23);
  copiaMovimiento(pose, { sexo, clase: 'parado', cual, avance, abre: separaMas(persona) });
  pose.roll *= LADEA_LA_CADERA;
  const gesto = azar(semilla + 12);
  if (gesto < 0.22 && edad > 14 && !persona.ropa.cosa) {
    for (const i of [0, 1])
      pose.B[i] = { ik: [0.018, -0.335, 0.175], u: [0.3, -1, 0.02], p: [-0.6, 0.75, 0.1], d: [-0.7, -0.4, 0.5], c: 0.45 };
  }
}

const POR_POSE = {
  charla: poseCharla,
  reza: poseReza,
  arrodilla: poseArrodilla,
  acuesta: poseAcuesta,
  piso: posePiso,
  come: poseCome,
  mate: poseMate,
  lee: poseLee,
  celu: poseCelu,
  teclea: poseTeclea,
  guitarra: poseGuitarra,
  teje: poseTeje,
  dibuja: poseDibuja,
  arma: poseArma,
  oye: poseOye,
  riega: poseRiega,
  baila: poseBaila,
  dientes: poseDientes,
  cocina: poseCocina,
  sentado: poseSentado,
  sienta: poseSentado,
  trabaja: poseTrabaja,
  barre: poseTrabaja
};

// un bebé: acostado de espaldas con los brazos para arriba
function poseBebe(pose, vaiven) {
  pose.sent = 2;
  pose.B[0] = { u: [0.72, -0.62, 0.62], a: [-0.12, 0.02 + vaiven(1.4, 1) * 0.4, 1], p: [0, 1, 0], c: 0.5 };
  pose.B[1] = { u: [0.72, -0.62, 0.62], a: [-0.12, -0.02 + vaiven(1.7, 3) * 0.4, 1], p: [0, 1, 0], c: 0.5 };
}

// lo que lleva en la mano derecha
function poseConCosa(pose, persona) {
  const medidas = persona.C,
    nombre = persona.pose;
  const cosa = persona.ropa.cosa;
  if (cosa && !pose.sent && nombre !== 'reza') {
    if (cosa === 'bolsa') {
      pose.B[1] = { u: [0.16 + (medidas.W - 1), -1, (pose.B[1].u[2] || 0) * 0.3], a: [0.1, -1, 0.06], p: [-0.1, 0, 1], c: 1.35 };
      pose.rp += 0.025;
    } else if (cosa === 'valija') pose.B[1] = { u: [0.2, -1, -0.42], a: [0.12, -1, -0.22], p: [0.35, 0, 1], c: 1.35 };
    else {
      const balanceo = persona.anda > 0.5 ? Math.cos(2 * MEDIA_VUELTA * persona.fase) * 0.16 : 0;
      pose.B[1] = { u: [0.2, -1, 0.1 + balanceo], a: [0.05, -1, 0.62 + balanceo], p: [0.0, 0.6, 0.8], c: 1.3 };
    }
  }
}

function creaPose(persona, tiempo) {
  const medidas = persona.C,
    semilla = persona.sem,
    vaiven = (ritmo, desfase) =>
      Math.sin(tiempo * ritmo + semilla * 1.7 + desfase) * 0.6 + Math.sin(tiempo * ritmo * 1.63 + semilla * 0.9 + desfase * 2.1) * 0.4,
    pose = {
      cad: 0,
      roll: 0,
      sx: 0,
      baja: 0,
      ai: 0,
      pec: 0,
      ap: 0.03 + medidas.viejo * 0.2,
      rp: 0,
      cab: vaiven(0.35, 1) * 0.28,
      ac: medidas.viejo * -0.02 + vaiven(0.27, 2) * 0.05,
      rc: vaiven(0.3, 4) * 0.04,
      B: null
    };
  const abre = abreBrazos(persona);
  pose.B = [cuelgaBrazo(abre), cuelgaBrazo(abre)];
  const porPose = persona.anda > 0.5 ? poseCamina : POR_POSE[persona.pose] || poseParado;
  porPose(pose, persona, tiempo, vaiven);
  if (persona.ropa.a < 1) poseBebe(pose, vaiven);
  poseConCosa(pose, persona);
  pose.ap += Math.sin(tiempo * 1.5 + semilla) * 0.005;
  return pose;
}

// escribe en la textura la matriz de un hueso
function escribeHueso(datos, persona, i, A, j, rest) {
  const desde = (persona.fila * ANCHO + i * 3) * 4,
    escala = persona.C.S[i];
  for (let fila = 0; fila < 3; fila++) {
    const x = A[fila * 3] * escala[0],
      y = A[fila * 3 + 1] * escala[1],
      z = A[fila * 3 + 2] * escala[2];
    datos[desde + fila * 4] = x;
    datos[desde + fila * 4 + 1] = y;
    datos[desde + fila * 4 + 2] = z;
    datos[desde + fila * 4 + 3] = j[fila] - x * rest[0] - y * rest[1] - z * rest[2];
  }
}

// ───── el cuerpo, hueso por hueso ─────
const ADELANTE = [0, 0, 1];
const haciaElPecho = (giroPecho, vector, lado) => aplica(giroPecho, [vector[0] * lado, vector[1], vector[2]]);
const espejaBase = (B, i) => (i ? [B[0], -B[1], -B[2], -B[3], B[4], B[5], -B[6], B[7], B[8]] : B);
const espejaPunto = (vector, lado) => [vector[0] * lado, vector[1], vector[2]];
const llevaPie = (pie, clave, hasta, cuanto) => {
  pie[clave] = mix(pie[clave], hasta, cuanto);
};

// cuánto avanzó y cómo va girando; deja en `ahora` hacia dónde queda mirando
function avanzaPersona(ahora) {
  const { persona, segundos } = ahora;
  let pasoX = persona.x - persona.ux,
    pasoZ = persona.z - persona.uz;
  persona.salto = persona.deGolpe || Math.hypot(pasoX, pasoZ) > 2.5;
  persona.deGolpe = false;
  if (persona.salto) pasoX = pasoZ = 0;
  persona.ux = persona.x;
  persona.uz = persona.z;
  const dist = Math.hypot(pasoX, pasoZ);
  if (segundos > 0) persona.vel = mix(persona.vel, Math.min(dist / segundos, 4), 1 - Math.exp(-segundos * (dist > 0 ? 9 : 14)));
  {
    let falta =
      (((persona.rq === undefined ? persona.rum : persona.rq) - persona.rum + MEDIA_VUELTA * 5) % (2 * MEDIA_VUELTA)) - MEDIA_VUELTA;
    const tope = segundos * (persona.anda ? 5 : 3.4),
      vira = persona.salto ? falta : acota(falta * (1 - Math.exp(-segundos * 9)), -tope, tope);
    persona.rum += vira;
    if (segundos > 0)
      persona.gv = persona.salto ? 0 : (persona.gv || 0) + (vira / segundos - (persona.gv || 0)) * (1 - Math.exp(-segundos * 12));
  }
  const angulo = MEDIA_VUELTA / 2 - persona.rum,
    senoAn = Math.sin(angulo),
    cosAn = Math.cos(angulo);
  {
    const desvio = persona.vel > 0.1 && dist > 1e-5 ? acota(vuelta(Math.atan2(pasoX, pasoZ) - angulo), -1.3, 1.3) : 0;
    persona.mr = (persona.mr || 0) + (desvio - (persona.mr || 0)) * (1 - Math.exp(-segundos * 10));
  }
  ahora.dist = dist;
  ahora.angulo = angulo;
  ahora.senoAn = senoAn;
  ahora.cosAn = cosAn;
}

function miraHacia(persona, pose, angulo) {
  if (persona.mira && !pose.yace) {
    const haciaMira = Math.atan2(persona.mira[0] - persona.x, persona.mira[1] - persona.z) - angulo;
    pose.cab = acota(Math.atan2(Math.sin(haciaMira), Math.cos(haciaMira)), -1.15, 1.15) * 0.85 + pose.cab * 0.15;
  }
}

const poseInicial = pose => ({
  cad: 0,
  roll: 0,
  sx: 0,
  baja: 0,
  ai: 0,
  pec: 0,
  ap: 0,
  rp: 0,
  cab: 0,
  ac: 0,
  rc: 0,
  sen: pose.sent ? 1 : 0,
  yac: pose.yace ? 1 : 0,
  B: [0, 1].map(() => ({ u: [0, -1, 0], a: [0, -1, 0.2], p: [0, 0, 1], m: [0, -1, 0.2], c: 0.3 }))
});

// la pose pasa de a poco de la que tenía a la que pide
function suavizaPose(ahora) {
  const { persona, segundos, pose } = ahora;
  let actual = persona.A;
  const parte = !actual || persona.salto ? 1 : 1 - Math.exp(-segundos * (persona.anda > 0.5 ? 14 : 6));
  if (!actual) actual = persona.A = poseInicial(pose);
  for (const clave of ['cad', 'roll', 'sx', 'ai', 'pec', 'ap', 'rp', 'cab', 'ac', 'rc'])
    actual[clave] += (pose[clave] - actual[clave]) * parte;
  // caminando, la cadera sube y baja junto con el paso: si llega tarde, las rodillas quedan dobladas
  actual.baja += (pose.baja - actual.baja) * (persona.anda > 0.5 && !persona.salto ? 1 - Math.exp(-segundos * 45) : parte);
  if (actual.sl === undefined) actual.sl = actual.sen;
  actual.sl += acota((pose.sent ? 1 : 0) - actual.sl, -segundos / 0.85, segundos / 0.95);
  if (persona.salto) actual.sl = pose.sent ? 1 : 0;
  actual.sen = suave(0, 1, actual.sl);
  actual.inc = Math.sin(MEDIA_VUELTA * actual.sen) * 0.5;
  if (persona.salto) {
    actual.yac = pose.yace ? 1 : 0;
    actual.rod = pose.rod ? 1 : 0;
  }
  actual.rod = (actual.rod || 0) + acota((pose.rod ? 1 : 0) - (actual.rod || 0), -segundos / 1.2, segundos / 1.2);
  const rodilla = suave(0, 1, actual.rod);
  actual.yac += acota((pose.yace ? 1 : 0) - actual.yac, -segundos / 1.5, segundos / 1.5);
  const yace = suave(0, 1, actual.yac),
    dobla = Math.sin(MEDIA_VUELTA * yace);
  ahora.actual = actual;
  ahora.parte = parte;
  ahora.rodilla = rodilla;
  ahora.yace = yace;
  ahora.dobla = dobla;
}

// pies en el marco de la persona y altura de la cadera: la que dejan las piernas
function plantaPie(pie, persona, medidas, angulo, senoAn, cosAn) {
  const x = pie.x - persona.x,
    z = pie.z - persona.z,
    tobillo = medidas.tob,
    cabeceo = pie.cab,
    giroPie = pie.an - angulo,
    senoGiro = Math.sin(giroPie),
    cosGiro = Math.cos(giroPie),
    eje = (cabeceo > 0 ? 0.135 : -0.045) * medidas.pie,
    avanza = eje + -eje * Math.cos(cabeceo) + tobillo * Math.sin(cabeceo),
    sube = tobillo * Math.cos(cabeceo) + eje * Math.sin(cabeceo) + (pie.alza || 0);
  return {
    x: cosAn * x - senoAn * z + senoGiro * avanza,
    z: senoAn * x + cosAn * z + cosGiro * avanza,
    y: sube,
    g: giroPie,
    c: cabeceo,
    plano: pie.plano
  };
}

// acostado, sentado en alto o de rodillas los pies van a otro lado
function reubicaPies(ahora) {
  const { persona, medidas, actual, rodilla, yace, dobla, tob } = ahora;
  if (yace > 0.001)
    tob.forEach((pie, i) => {
      const lado = i ? -1 : 1,
        cuanto = Math.min(1, yace * 2);
      llevaPie(pie, 'x', lado * (medidas.sep + 0.01), cuanto);
      llevaPie(pie, 'z', 0.01 + dobla * 0.42 * medidas.pierna, cuanto);
      llevaPie(pie, 'y', medidas.tob + dobla * 0.42 * medidas.pierna, cuanto);
      llevaPie(pie, 'g', lado * 0.28, cuanto);
      llevaPie(pie, 'c', 0, cuanto);
    });
  if (actual.sen > 0.01 && persona.pose !== 'piso') {
    const cuelga = (persona.asiento || 0.45) + 0.05 - medidas.largo2 - medidas.tob;
    if (cuelga > 0)
      tob.forEach(pie => {
        pie.y += cuelga * actual.sen;
        pie.z += medidas.adelanta * actual.sen;
      });
  }
  if (rodilla > 0.001)
    tob.forEach((pie, i) => {
      const lado = i ? -1 : 1;
      llevaPie(pie, 'x', lado * (medidas.sep + 0.015), rodilla);
      llevaPie(pie, 'z', -medidas.largo2 * 0.97, rodilla);
      llevaPie(pie, 'y', (persona.asiento || 0) + 0.058 * medidas.r, rodilla);
      llevaPie(pie, 'g', lado * 0.04, rodilla);
      llevaPie(pie, 'c', 1.22, rodilla);
      pie.plano = mix(pie.plano === undefined ? 1 : pie.plano, 1, rodilla);
    }); // de rodillas: la pierna hacia atrás y la punta del pie en el piso
}

// a qué altura va la cadera con las piernas derechas. A algunos, sobre todo chicos, el molde los deja más bajos de lo que miden sus piernas
function caderaDerecha({ medidas, tramos, REPOSO }, largo) {
  const delMolde = medidas.pierna + (REPOSO[0][1] - REPOSO[13][1]) * medidas.sy;
  return Math.max(delMolde, medidas.tob + largo - tramos.mu[1]);
}

// la altura de la cadera: la que dejan las piernas
function mideCadera(ahora) {
  const { persona, segundos, medidas, tramos, REPOSO, actual, rodilla, yace, tob } = ahora;
  // a los más chicos les cuelgan los pies
  const giroCadera = giro(actual.cad, actual.ai * actual.sen, actual.roll),
    camina = persona.anda > 0.5,
    // parada, la pierna que sostiene va casi derecha; caminando afloja antes, para no estirarse de golpe
    margen = camina ? 0.02 : 0.003,
    l12 = (medidas.largo1 + medidas.largo2) * (camina ? 0.996 : 0.9995);
  let altura = caderaDerecha(ahora, l12) - actual.baja * medidas.r;
  const muslos = [aplica(giroCadera, tramos.mu), aplica(giroCadera, [-tramos.mu[0], tramos.mu[1], tramos.mu[2]])],
    tope = altura - 0.15 * medidas.pierna;
  if (rodilla < 0.001 && yace < 0.001)
    tob.forEach((pie, i) => {
      const lado = i ? -1 : 1;
      if (lado * pie.x < 0.02) pie.x = lado * 0.02;
      if (actual.sen > 0.001) return;
      const baseX = muslos[i][0] + actual.sx,
        baseZ = muslos[i][2],
        alto = tope + muslos[i][1] - pie.y,
        alcance = Math.sqrt(Math.max(0.01, l12 * l12 - alto * alto)),
        x = pie.x - baseX,
        z = pie.z - baseZ,
        distancia = Math.hypot(x, z);
      if (distancia > alcance) {
        pie.x = baseX + (x * alcance) / distancia;
        pie.z = baseZ + (z * alcance) / distancia;
      }
    });
  tob.forEach((pie, i) => {
    const distancia = Math.hypot(pie.x - muslos[i][0] - actual.sx, pie.z - muslos[i][2]),
      top = pie.y + Math.sqrt(Math.max(0.02, l12 * l12 - distancia * distancia)) - muslos[i][1];
    const sobra = altura - top;
    if (sobra > -margen) altura = Math.min(altura, top) - Math.max(0, margen - Math.abs(sobra)) ** 2 / (4 * margen);
  });
  if (rodilla > 0.001)
    altura = mix(altura, (persona.asiento || 0) + 0.058 * medidas.r + medidas.largo1 * 0.995 - (muslos[0][1] + muslos[1][1]) / 2, rodilla);
  if (actual.sen > 0.001)
    altura = mix(
      altura,
      persona.ropa.a < 1 ? 0.09 : (persona.asiento || 0.45 * Math.min(1, medidas.r * 1.05)) + 0.09 * medidas.S[0][2],
      actual.sen
    );
  const apuro = camina ? 60 : 26; // caminando sigue de cerca a las piernas
  if (actual.hy === undefined || persona.salto) actual.hy = altura;
  else actual.hy += (altura - actual.hy) * (1 - Math.exp(-segundos * apuro));
  ahora.giroCadera = giroCadera;
  ahora.muslos = muslos;
}

function poneTronco(ahora) {
  const { persona, datos, M, medidas, tramos, REPOSO, actual, giroCadera } = ahora;
  const enSilla = persona.pose === 'piso' ? 0 : actual.sen,
    cad = [actual.sx * medidas.r, actual.hy, actual.sen * -0.05 + enSilla * medidas.adelanta];
  const inclinaElPecho = actual.ap + (actual.inc || 0),
    giroPecho = giro(actual.pec, inclinaElPecho, actual.rp),
    giroMedio = giro((actual.cad + actual.pec) / 2, inclinaElPecho * 0.5 + actual.ai * actual.sen * 0.4, (actual.roll + actual.rp) / 2),
    giroCabeza = giro(actual.pec * 0.5 + actual.cab, actual.ac, actual.rc),
    giroCuello = giro(actual.pec * 0.7 + actual.cab * 0.45, mix(actual.ap + 0.02, actual.ac, 0.45), actual.rc * 0.5);
  const col = mas(cad, aplica(giroCadera, tramos.cc)),
    pec = mas(col, aplica(giroMedio, tramos.cp)),
    cue = mas(pec, aplica(giroPecho, tramos.pn)),
    cab = mas(cue, aplica(giroCuello, tramos.nc));
  escribeHueso(datos, persona, 0, giroCadera, cad, REPOSO[0]);
  escribeHueso(datos, persona, 1, giroMedio, col, REPOSO[1]);
  escribeHueso(datos, persona, 2, giroPecho, pec, REPOSO[2]);
  escribeHueso(datos, persona, 3, giroCuello, cue, M[3]);
  escribeHueso(datos, persona, 4, giroCabeza, cab, M[4]);
  escribeHueso(
    datos,
    persona,
    21,
    giro(actual.pec * 0.75 + actual.cab * 0.25, actual.ap * 0.8 + actual.ac * 0.15 - 0.02, actual.rp * 0.5),
    mas(cab, aplica(giroCabeza, tramos.pel)),
    M[21]
  );
  ahora.cad = cad;
  ahora.pec = pec;
  ahora.giroPecho = giroPecho;
}

// si la mano quedaría adentro del cuerpo, el antebrazo la lleva hacia adelante. `frente` es hasta dónde llega el cuerpo cada siete centímetros
function apartaDeLaPanza(ahora, codoHacia, antebrazo) {
  const { medidas, tramos, REPOSO, persona } = ahora,
    { frente } = persona.visto.cuerpo.ficha,
    largo = medidas.lb2 + 0.07, // con la palma
    [x, y, z] = [0, 1, 2].map(j => tramos.bI[j] + codoHacia[j] * medidas.lb1 + antebrazo[j] * largo),
    altura = REPOSO[2][1] + y / medidas.hs,
    nivel = Math.round((altura - REPOSO[0][1] + 0.1) / 0.07);
  if (x > 0.17 || !(nivel in frente)) return antebrazo;
  const falta = (frente[nivel] - REPOSO[2][2]) * medidas.fondo + 0.035 - z;
  return falta > 0 ? uni([antebrazo[0], antebrazo[1], antebrazo[2] + falta / largo]) : antebrazo;
}

// hasta dónde dobla el codo para que la mano llegue adonde se pide
function doblaBrazo(ahora, pedido, lado) {
  const { medidas, tramos } = ahora;
  let codoHacia = uni(pedido.u),
    antebrazo;
  if (pedido.ik) {
    const largo = medidas.lb1 + medidas.lb2,
      achica = largo / 0.56,
      meta = [pedido.ik[0] * lado, pedido.ik[1] * achica, pedido.ik[2] * achica],
      hasta = men(meta, [tramos.bI[0] * lado, tramos.bI[1] - tramos.pn[1], tramos.bI[2]]);
    hasta[0] *= lado;
    let distancia = Math.min(lar(hasta), largo * 0.985);
    const direccion = uni(hasta),
      coseno = acota(
        (medidas.lb1 * medidas.lb1 + distancia * distancia - medidas.lb2 * medidas.lb2) / (2 * medidas.lb1 * distancia),
        -1,
        1
      ),
      seno = Math.sqrt(1 - coseno * coseno),
      aCostado = uni(men(pedido.u, esc(direccion, pun(pedido.u, direccion))));
    codoHacia = mas(esc(direccion, coseno), esc(aCostado, seno));
    antebrazo = uni(men(esc(direccion, distancia), esc(codoHacia, medidas.lb1)));
  } else antebrazo = uni(pedido.a);
  if (ahora.persona.visto) antebrazo = apartaDeLaPanza(ahora, codoHacia, antebrazo);
  ahora.codoHacia = codoHacia;
  ahora.antebrazo = antebrazo;
}

// brazos
function mueveBrazo(ahora, i) {
  const { persona, datos, medidas, tramos, REPOSO, pose, actual, parte, pec, giroPecho } = ahora;
  const lado = i ? -1 : 1,
    pedido = pose.B[i],
    brazo = actual.B[i],
    hombro = mas(pec, aplica(giroPecho, [tramos.bI[0] * lado, tramos.bI[1], tramos.bI[2]]));
  doblaBrazo(ahora, pedido, lado);
  const { codoHacia, antebrazo } = ahora;
  for (const [clave, vector] of [
    ['u', codoHacia],
    ['a', antebrazo],
    ['p', pedido.p],
    ['m', pedido.d ? uni(pedido.d) : antebrazo]
  ])
    for (let j = 0; j < 3; j++) brazo[clave][j] += (vector[j] - brazo[clave][j]) * parte;
  brazo.c += (pedido.c - brazo.c) * parte;
  const haciaBrazo = haciaElPecho(giroPecho, uni(brazo.u), lado),
    haciaAnte = haciaElPecho(giroPecho, uni(brazo.a), lado),
    pulgar = haciaElPecho(giroPecho, brazo.p, lado),
    haciaMano = haciaElPecho(giroPecho, uni(brazo.m), lado),
    baseBrazo = medidas.B[0],
    baseAnte = medidas.B[1];
  const doblez = men(haciaAnte, esc(haciaBrazo, pun(haciaBrazo, haciaAnte))),
    giroBrazo = porT(base(haciaBrazo, mas(doblez, esc(aplica(giroPecho, ADELANTE), 0.12))), espejaBase(baseBrazo, i)),
    cod = mas(hombro, aplica(giroBrazo, [tramos.aI[0] * lado, tramos.aI[1], tramos.aI[2]])),
    giroAnte = porT(base(haciaAnte, pulgar), espejaBase(baseAnte, i)),
    mun = mas(cod, aplica(giroAnte, [tramos.mI[0] * lado, tramos.mI[1], tramos.mI[2]])),
    giroMano = porT(base(haciaMano, pulgar), espejaBase(baseAnte, i)),
    nud = mas(mun, aplica(giroMano, [tramos.dI[0] * lado, tramos.dI[1], tramos.dI[2]])),
    primero = 5 + i * 4;
  escribeHueso(datos, persona, primero, giroBrazo, hombro, espejaPunto(REPOSO[5], lado));
  escribeHueso(datos, persona, primero + 1, giroAnte, cod, espejaPunto(REPOSO[6], lado));
  escribeHueso(datos, persona, primero + 2, giroMano, mun, espejaPunto(REPOSO[7], lado));
  escribeHueso(datos, persona, primero + 3, por(giroMano, giro(0, 0, -lado * brazo.c)), nud, espejaPunto(REPOSO[8], lado));
  ahora.mano[i] = mas(nud, aplica(giroMano, [-0.022 * lado * medidas.r, -0.018 * medidas.r, 0]));
}

// piernas
function muevePierna(ahora, pie, i) {
  const { persona, datos, medidas, tramos, REPOSO, actual, cad, muslos } = ahora;
  const lado = i ? -1 : 1,
    cadera = mas(cad, muslos[i]),
    tobillo = [pie.x, pie.y, pie.z],
    hasta = men(tobillo, cadera),
    distancia = acota(lar(hasta), 0.05, (medidas.largo1 + medidas.largo2) * 0.9995),
    direccion = uni(hasta),
    coseno = acota((medidas.largo1 ** 2 + distancia * distancia - medidas.largo2 ** 2) / (2 * medidas.largo1 * distancia), -1, 1),
    seno = Math.sqrt(1 - coseno * coseno),
    giroRodilla = pie.g * 0.55 + actual.cad * 0.3 + lado * 0.03 + lado * actual.sen * 0.12,
    pol = [Math.sin(giroRodilla), actual.sen * 0.9, Math.cos(giroRodilla)],
    aCostado = uni(men(pol, esc(direccion, pun(pol, direccion)))),
    muslo = mas(esc(direccion, coseno), esc(aCostado, seno)),
    rodilla = mas(cadera, esc(muslo, medidas.largo1)),
    canilla = uni(men(tobillo, rodilla)),
    frente = mas(aCostado, esc(direccion, -0.0001)),
    giroMuslo = porT(base(muslo, frente), espejaBase(medidas.B[2], i)),
    giroCanilla = porT(base(canilla, frente), espejaBase(medidas.B[3], i)),
    giroPie = giro(pie.g, pie.c),
    primero = 13 + i * 4;
  escribeHueso(datos, persona, primero, giroMuslo, cadera, espejaPunto(REPOSO[13], lado));
  escribeHueso(datos, persona, primero + 1, giroCanilla, rodilla, espejaPunto(REPOSO[14], lado));
  escribeHueso(datos, persona, primero + 2, giroPie, tobillo, espejaPunto(REPOSO[15], lado));
  escribeHueso(
    datos,
    persona,
    primero + 3,
    giro(pie.g, pie.c > 0 ? pie.c * (1 - pie.plano) : pie.c),
    mas(tobillo, aplica(giroPie, espejaPunto(tramos.pu, lado))),
    espejaPunto(REPOSO[16], lado)
  );
}

// lo que lleva en la mano
function poneEnLaMano(ahora) {
  const { persona, datos, M, medidas, pose, mano } = ahora;
  persona.herr = pose.herr || '';
  const cosa = persona.herr || persona.ropa.cosa;
  if (cosa) {
    let orienta = giro(0, 0, 0),
      j = mano[1];
    persona.C.S[22] = [1, 1, 1];
    if (cosa === 'bolsa') {
      const vaiven = persona.anda > 0.5 ? Math.cos(2 * MEDIA_VUELTA * persona.fase) * 0.07 : 0;
      orienta = giro((MEDIA_VUELTA / 2) * 0 + 0.06, -vaiven, 0);
      j = mas(j, [0, 0.004, 0]);
      persona.C.S[22] = [medidas.r, medidas.r, medidas.r];
    } else if (cosa === 'valija') {
      const y = j[1],
        escala = Math.min(1, medidas.r);
      const inc = Math.acos(acota(y / (0.8 * escala), 0.2, 1));
      orienta = giro(0, inc, 0);
      persona.C.S[22] = [escala, escala, escala];
    } else if (cosa === 'baston') {
      const vaiven = persona.anda > 0.5 ? Math.cos(2 * MEDIA_VUELTA * persona.fase) * 0.13 : 0.03;
      orienta = giro(0, -vaiven, 0.02);
      const largo = j[1] / Math.cos(vaiven);
      persona.C.S[22] = [1, largo / 0.868, 1];
    } else {
      const direccion = uni(men(mano[0], mano[1]));
      orienta = porT(base(direccion, [0, 0, 1]), base([0, 1, 0], ADELANTE));
      const baja = j[1] / Math.max(0.3, direccion[1]);
      j = mas(mano[1], esc(direccion, 0.02));
      persona.C.S[22] = [1, acota(baja / (persona.herr === 'escoba' ? 0.96 : 0.96), 0.7, 1.25), 1];
    }
    escribeHueso(datos, persona, 22, orienta, j, M[22]);
  }
}

// párpados, boca, sonrisa y hacia dónde van los ojos
function mueveCara(ahora) {
  const { persona, segundos, datos, pose, tiempo } = ahora;
  const parpadeo = ((tiempo * 0.9 + persona.sem * 1.7) % (3.1 + azar(persona.sem + 18) * 2.4)) / 0.2,
    boca =
      persona.pose === 'charla'
        ? acota(Math.sin(tiempo * 9.1 + persona.sem) * 0.5 + Math.sin(tiempo * 5.3 + persona.sem * 2) * 0.4, 0, 1) *
          (leTocaHablar(persona, tiempo) ? 1 : 0) *
          0.42
        : persona.pose === 'come'
          ? suave(0.7, 0.98, Math.sin(tiempo * 1.15 + persona.sem)) * 0.4
          : 0;
  datos[(persona.fila * ANCHO + PROP + 4) * 4 + 3] =
    persona.duerme || persona.pose === 'reza' ? 1 : parpadeo < 1 ? Math.sin(MEDIA_VUELTA * parpadeo) : 0;
  datos[(persona.fila * ANCHO + PROP + 10) * 4 + 2] = boca;
  {
    const sonrie =
      persona.duerme || persona.pose === 'reza'
        ? 0
        : persona.pose === 'charla'
          ? 0.35 + 0.45 * suave(-0.2, 0.7, Math.sin(tiempo * 0.37 + persona.sem * 2.3))
          : 0.5 * suave(0.8, 0.97, Math.sin(tiempo * 0.21 + persona.sem * 3.1));
    persona.sonr = (persona.sonr || 0) + (sonrie - (persona.sonr || 0)) * Math.min(1, segundos * 3);
  }
  datos[(persona.fila * ANCHO + PROP + 5) * 4 + 3] = acota(pose.cab, -0.2, 0.2) * 0.004;
}

// dónde va el cuerpo entero en el mundo
function orientaCuerpo(ahora, matrizCuerpo) {
  const { persona, medidas, actual, senoAn, cosAn, yace } = ahora;
  if (yace > 0.001) {
    // para acostarse se inclina todo el cuerpo hacia atrás, girando sobre la cadera
    const acostado = (yace * MEDIA_VUELTA) / 2,
      cosAtras = Math.cos(acostado),
      senAtras = Math.sin(acostado),
      altoDeCadera = actual.hy,
      corrido = medidas.alto - (medidas.pierna + 0.02) - 0.16 * medidas.r,
      centroX = mix(persona.x, persona.x + senoAn * corrido, yace),
      centroZ = mix(persona.z, persona.z + cosAn * corrido, yace),
      centroY = mix(
        persona.y + altoDeCadera,
        persona.y + (persona.lecho || 0.43) + LOMO * medidas.S[0][2] * Math.min(1, medidas.r + 0.1),
        yace
      ),
      arriba = [-senAtras * senoAn, cosAtras, -senAtras * cosAn];
    matrizCuerpo.set([
      cosAn,
      0,
      -senoAn,
      0,
      arriba[0],
      arriba[1],
      arriba[2],
      0,
      cosAtras * senoAn,
      senAtras,
      cosAtras * cosAn,
      0,
      centroX - arriba[0] * altoDeCadera,
      centroY - arriba[1] * altoDeCadera,
      centroZ - arriba[2] * altoDeCadera,
      1
    ]);
  } else matrizCuerpo.set([cosAn, 0, -senoAn, 0, 0, 1, 0, 0, senoAn, 0, cosAn, 0, persona.x, persona.y, persona.z, 1]);
}

// `ahora` se arma una sola vez y lleva lo que van necesitando las partes de un movimiento
function mueve(mundo, persona, segundos) {
  const { ahora } = mundo;
  const medidas = persona.C,
    tiempo = mundo.reloj + persona.t0;
  ahora.persona = persona;
  ahora.segundos = segundos;
  ahora.medidas = medidas;
  ahora.tramos = medidas.v;
  ahora.REPOSO = medidas.RE;
  ahora.tiempo = tiempo;
  ahora.datos = mundo.datos;
  ahora.M = medidas.molde;
  avanzaPersona(ahora);
  const { angulo, senoAn, cosAn, dist } = ahora;
  pies(persona, segundos, angulo, dist);
  const pose = (ahora.pose = creaPose(persona, tiempo));
  miraHacia(persona, pose, angulo);
  suavizaPose(ahora);
  const tob = (ahora.tob = persona.pies.map(pie => plantaPie(pie, persona, medidas, angulo, senoAn, cosAn)));
  reubicaPies(ahora);
  mideCadera(ahora);
  poneTronco(ahora);
  const mano = (ahora.mano = [0, 0]);
  for (const i of [0, 1]) mueveBrazo(ahora, i);
  tob.forEach((pie, i) => muevePierna(ahora, pie, i));
  poneEnLaMano(ahora);
  mueveCara(ahora);
  orientaCuerpo(ahora, mundo.matrizCuerpo);
  persona.manos = mano;
}

// ───── cada cuadro ─────
// el campo de visión de la cámara; devuelve cuánto agranda
function enfoca(mundo, cam) {
  const { campo, matrizCampo } = mundo;
  let lente = 1e9;
  if (cam) {
    cam.updateMatrixWorld();
    campo.setFromProjectionMatrix(matrizCampo.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    lente = 1 / Math.tan(((cam.fov || 45) * MEDIA_VUELTA) / 360) / (cam.zoom ? 1 / cam.zoom : 1);
  }
  return lente;
}

// si se ve y de cuán cerca; a quien haga falta se le rehace la pose
function atiendePersona(mundo, persona, cam, ojo, lente, segundos, grupos, soloSombra) {
  const { campo, esfera, sombra } = mundo;
  const distancia = ojo ? Math.hypot(persona.x - ojo[12], persona.y + 1 - ojo[13], persona.z - ojo[14]) : 5,
    tamaño = lente / Math.max(0.3, distancia);
  persona.g = tamaño;
  esfera.center.set(persona.x, persona.y + 0.9, persona.z);
  esfera.radius = 1.3;
  const seVe = !cam || campo.intersectsSphere(esfera);
  persona.ve = seVe;
  if (!seVe) {
    esfera.radius = 9;
    if (distancia > sombra * 1.6 || !campo.intersectsSphere(esfera)) {
      persona.ux = persona.x;
      persona.uz = persona.z;
      if (persona.rq !== undefined) persona.rum = persona.rq;
      persona.pies = null;
      persona.vA = 0;
      return;
    }
  }
  persona.dtA = (persona.dtA || 0) + segundos;
  if (persona.M && persona.vA && !persona.lecho && tamaño < 0.08 && (mundo.cuadros + persona.fila) % (tamaño < 0.04 ? 3 : 2)) {
    persona.M[12] = persona.x;
    persona.M[13] = persona.y;
    persona.M[14] = persona.z;
  } else {
    mueve(mundo, persona, Math.min(persona.dtA, 0.1));
    persona.dtA = 0;
    persona.M = persona.M || new Float32Array(16);
    persona.M.set(mundo.matrizCuerpo);
  }
  persona.vA = 1; // de lejos la pose se rehace cuadro por medio
  if (!seVe) soloSombra.push(persona);
  else grupos[tamaño > 0.125 ? 0 : tamaño > 0.052 ? 1 : 2].push(persona);
}

const herramienta = (piezas, persona, i) => (persona.herr ? piezas[persona.herr + '_' + i] : null);

function pideCapa(mundo, persona) {
  const casilla = (persona.fila * ANCHO + PROP + 9) * 4,
    sonrisa = persona.sonr || 0;
  mundo.datos[casilla] = persona.visto ? sonrisa : mundo.caras.pide(persona, persona.g > 0.3) + sonrisa * 0.4;
}

// reparte los cuerpos en las mallas según la distancia
function cargaMallas(mundo, grupos, soloSombra) {
  const { piezas } = mundo;
  let conDetalle = 0;
  for (const persona of grupos[0]) pideCapa(mundo, persona);
  for (const persona of grupos[1]) pideCapa(mundo, persona);
  for (const persona of grupos[1]) {
    for (const malla of persona.p1) malla.suma(persona.M, persona.fila);
    const cosa = herramienta(piezas, persona, 1);
    if (cosa) cosa.suma(persona.M, persona.fila);
  }
  for (const persona of grupos[0]) {
    // con la calidad baja, nadie lleva el detalle fino
    const llevaDetalle = mundo.calidad > 1 && persona.g > MUY_CERCA && conDetalle++ < 16;
    for (const malla of llevaDetalle ? persona.p3 : persona.p0) malla.suma(persona.M, persona.fila);
    const cosa = herramienta(piezas, persona, 0);
    if (cosa) cosa.suma(persona.M, persona.fila);
  }
  for (const persona of grupos[2]) for (const malla of persona.p2) malla.suma(persona.M, persona.fila);
  for (const nombre in piezas) piezas[nombre].n = piezas[nombre].ns;
  for (const grupo of [grupos[0], soloSombra])
    for (const persona of grupo) {
      for (const malla of persona.p1) malla.suma(persona.M, persona.fila);
      const cosa = herramienta(piezas, persona, 1);
      if (cosa) cosa.suma(persona.M, persona.fila);
    }
  for (const nombre in piezas) piezas[nombre].cierra();
}

const MUY_CERCA = 0.42; // qué parte del alto de la pantalla ocupa alguien para que haga falta todo el detalle
function cuadro(mundo, segundos, cam) {
  segundos = Math.min(segundos, 0.1);
  mundo.reloj += segundos;
  mundo.cuadros++;
  mundo.caras.turno();
  const { piezas, gentes, cuenta } = mundo;
  if (!piezas) return;
  for (const nombre in piezas) {
    piezas[nombre].n = piezas[nombre].ns = 0;
  }
  const lente = enfoca(mundo, cam);
  const ojo = cam ? cam.matrixWorld.elements : null,
    grupos = [[], [], []],
    soloSombra = [];
  cuenta.cerca = cuenta.medio = cuenta.lejos = 0;
  for (const persona of gentes.values()) atiendePersona(mundo, persona, cam, ojo, lente, segundos, grupos, soloSombra);
  if (grupos[0].length > 45) {
    grupos[0].sort((uno, otro) => otro.g - uno.g);
    grupos[1].push(...grupos[0].splice(45));
  }
  grupos[0].sort((a, b) => b.g - a.g);
  if (mundo.personas) mundo.personas.acerca(grupos[0].filter(persona => persona.visto && persona.g > MUY_CERCA));
  cargaMallas(mundo, grupos, soloSombra);
  cuenta.cerca = grupos[0].length;
  cuenta.medio = grupos[1].length;
  cuenta.lejos = grupos[2].length;
  mundo.texHuesos.needsUpdate = true;
}

// ───── tocar a alguien: una cápsula por persona ─────
function creaToque(THREE, mundo) {
  const toca = new THREE.Object3D();
  toca.name = 'tocar gente';
  const piePersona = new THREE.Vector3(),
    copete = new THREE.Vector3(),
    enRayo = new THREE.Vector3(),
    enCuerpo = new THREE.Vector3();
  toca.raycast = (rayoCamara, lista) => {
    for (const persona of mundo.gentes.values()) {
      const alto = persona.C ? persona.C.alto : 1.7;
      piePersona.set(persona.x, persona.y + 0.1, persona.z);
      copete.set(persona.x, persona.y + alto, persona.z);
      if (rayoCamara.ray.distanceSqToSegment(piePersona, copete, enRayo, enCuerpo) < 0.34 * 0.34) {
        const distancia = rayoCamara.ray.origin.distanceTo(enRayo);
        if (distancia >= rayoCamara.near && distancia <= rayoCamara.far)
          lista.push({ distance: distancia, point: enRayo.clone(), object: toca, persona: persona.id });
      }
    }
  };
  return toca;
}

const buscaId = choques => {
  if (Array.isArray(choques)) choques = choques.find(x => x.persona !== undefined);
  return choques && choques.persona !== undefined ? choques.persona : null;
};
const enMundo = (persona, punto, matrizCuerpo) => {
  const matriz = persona.M || matrizCuerpo;
  return [
    matriz[0] * punto[0] + matriz[4] * punto[1] + matriz[8] * punto[2] + matriz[12],
    matriz[1] * punto[0] + matriz[5] * punto[1] + matriz[9] * punto[2] + matriz[13],
    matriz[2] * punto[0] + matriz[6] * punto[1] + matriz[10] * punto[2] + matriz[14]
  ];
};

// lo que se pregunta desde afuera sobre una persona
function creaConsultas(mundo) {
  return {
    manos: id => {
      const persona = mundo.gentes.get(id);
      return persona && persona.manos && persona.M && persona.vA
        ? {
            d: enMundo(persona, persona.manos[0], mundo.matrizCuerpo),
            i: enMundo(persona, persona.manos[1], mundo.matrizCuerpo),
            rumbo: persona.rum
          }
        : null;
    },
    materiales: () => (mundo.piezas ? [...new Set(Object.values(mundo.piezas).map(m => m.material))] : []),
    alto: id => {
      const persona = mundo.gentes.get(id);
      return persona && persona.C ? persona.C.alto : null;
    },
    _pies: id => {
      const persona = mundo.gentes.get(id);
      return persona && persona.pies ? persona.pies.map(f => ({ x: f.x, z: f.z, apoya: f.u < 0 })) : null;
    }
  };
}

const opcionesDePersonas = mundo => ({
  texHuesos: mundo.texHuesos,
  max: mundo.max,
  nivel: mundo.calidad,
  alta: malla => {
    mundo.piezas[malla.name] = malla;
    mundo.grupo.add(malla);
  },
  llego: () => visteALosQueEsperan(mundo)
});

export function gente(THREE, { max = 300, sombra = 45, ruta = new URL('./modelos/gente.glb', import.meta.url).href } = {}) {
  const mundo = creaMundo(THREE, max, sombra, ruta),
    { grupo, caras, cuenta } = mundo,
    extra = { cupo: caras.CUPO, uniforms: { ...caras.uniforms, tTela: { value: tejido(THREE) } } };
  // sin los movimientos grabados, la gente aparece igual, con los brazos quietos
  const movimientos = pideMovimientos().catch(error => console.warn('movimientos', error.message));
  const listo = Promise.all([new GLTFLoader().loadAsync(ruta), caras.listo, movimientos]).then(([gltf]) => {
    armaModelos(THREE, mundo, gltf, extra);
    return api;
  });
  // las personas nuevas van llegando aparte: si faltan, el pueblo se ve igual con los cuerpos de siempre
  Promise.all([creaPersonas(THREE, opcionesDePersonas(mundo)), listo])
    .then(([personas]) => {
      mundo.personas = personas;
      mideMochilas(THREE, mundo, personas.reposos);
      for (const persona of mundo.gentes.values()) viste(mundo, persona);
    })
    .catch(error => console.warn('personas', error.message));
  grupo.add(creaToque(THREE, mundo));
  const api = {
    grupo,
    pon: lista => ponLista(mundo, lista),
    cuadro: (segundos, cam) => cuadro(mundo, segundos, cam),
    de: buscaId,
    // al pasar de la calle a una casa ya están como tienen que estar: nadie se acuesta atravesando la frazada
    cambiaDeLugar: () => mundo.gentes.forEach(persona => (persona.deGolpe = true)),
    calidad: nivel => {
      mundo.calidad = nivel;
      if (mundo.personas) mundo.personas.calidad(nivel);
    },
    // cuántos modelos faltan bajar; mientras no se sabe cuáles hacen falta, null
    faltan: () => (mundo.personas ? mundo.personas.faltan() : null),
    listo,
    cuenta,
    ...creaConsultas(mundo)
  };
  return api;
}

/* Economía Espejo · las caras. Hay una sola cabeza (modelos/caras.bin) y unos 180 rasgos: cada uno dice cuánto se corre cada punto.
   const R = rostros(T, ruta); await R.listo;
   R.pide(p)      le da una cara a p si todavía no la tiene en la placa. Devuelve el renglón; 0 es la cara promedio.
   R.mezcla(q)    los rasgos de una persona: { nombre: cuánto }. q: { sem, edad, mujer, tono, ancho, padres, rasgos }. La misma persona da siempre lo mismo.
   R.uniforms     lo que lee el sombreado de la gente: tR (desplazamientos), tPiel y tPelo.
   Entran CUPO caras a la vez: las que hace más que no se ven dejan su lugar. */
import { azar } from './esqueleto.js';
const acota = (x, minimo, maximo) => Math.max(minimo, Math.min(maximo, x)),
  ANCHO_RASGOS = 1600,
  CUPO = 110,
  PELOS = 11,
  PIELES = 8;
// rasgo, cuánto varía entre la gente y si cambia el nombre de cada lado. «a|b»: a para menos, b para más
const VARIA = [
  ['base-down|base-up', 0.5, 'nose'],
  ['curve-concave|curve-convex', 0.55, 'nose'],
  ['flaring-decr|flaring-incr', 0.5, 'nose'],
  ['greek-decr|greek-incr', 0.45, 'nose'],
  ['hump-decr|hump-incr', 0.6, 'nose'],
  ['nostrils-width-decr|nostrils-width-incr', 0.45, 'nose'],
  ['point-down|point-up', 0.55, 'nose'],
  ['point-width-decr|point-width-incr', 0.6, 'nose'],
  ['scale-depth-decr|scale-depth-incr', 0.4, 'nose'],
  ['scale-horiz-decr|scale-horiz-incr', 0.45, 'nose'],
  ['scale-vert-decr|scale-vert-incr', 0.45, 'nose'],
  ['septumangle-decr|septumangle-incr', 0.4, 'nose'],
  ['volume-decr|volume-incr', 0.45, 'nose'],
  ['width1-decr|width1-incr', 0.45, 'nose'],
  ['width2-decr|width2-incr', 0.45, 'nose'],
  ['width3-decr|width3-incr', 0.5, 'nose'],
  ['angles-down|angles-up', 0.25, 'mouth'],
  ['cupidsbow-decr|cupidsbow-incr', 0.5, 'mouth'],
  ['lowerlip-height-decr|lowerlip-height-incr', 0.5, 'mouth'],
  ['lowerlip-volume-decr|lowerlip-volume-incr', 0.5, 'mouth'],
  ['upperlip-height-decr|upperlip-height-incr', 0.5, 'mouth'],
  ['upperlip-volume-decr|upperlip-volume-incr', 0.5, 'mouth'],
  ['philtrum-volume-decr|philtrum-volume-incr', 0.4, 'mouth'],
  ['scale-horiz-decr|scale-horiz-incr', 0.5, 'mouth'],
  ['trans-down|trans-up', 0.35, 'mouth'],
  ['bones-decr|bones-incr', 0.5, 'chin'],
  ['cleft-decr|cleft-incr', 0.4, 'chin'],
  ['height-decr|height-incr', 0.5, 'chin'],
  ['jaw-drop-decr|jaw-drop-incr', 0.4, 'chin'],
  ['prognathism-decr|prognathism-incr', 0.3, 'chin'],
  ['prominent-decr|prominent-incr', 0.45, 'chin'],
  ['width-decr|width-incr', 0.55, 'chin'],
  ['nubian-decr|nubian-incr', 0.25, 'forehead'],
  ['temple-decr|temple-incr', 0.5, 'forehead'],
  ['trans-backward|trans-forward', 0.3, 'forehead'],
  ['scale-vert-decr|scale-vert-incr', 0.4, 'forehead'],
  ['angle-down|angle-up', 0.35, 'eyebrows'],
  ['trans-down|trans-up', 0.45, 'eyebrows'],
  ['trans-backward|trans-forward', 0.35, 'eyebrows'],
  ['eye-bag-decr|eye-bag-incr', 0.4],
  ['eye-corner1-down|eye-corner1-up', 0.45],
  ['eye-corner2-down|eye-corner2-up', 0.5],
  ['eye-epicanthus-in|eye-epicanthus-out', 0.4],
  ['eye-eyefold-angle-down|eye-eyefold-angle-up', 0.5],
  ['eye-eyefold-concave|eye-eyefold-convex', 0.5],
  ['eye-eyefold-down|eye-eyefold-up', 0.5],
  ['eye-height1-decr|eye-height1-incr', 0.35],
  ['eye-height2-decr|eye-height2-incr', 0.35],
  ['eye-height3-decr|eye-height3-incr', 0.35],
  ['eye-push1-in|eye-push1-out', 0.3],
  ['eye-scale-decr|eye-scale-incr', 0.35],
  ['eye-trans-in|eye-trans-out', 0.45],
  ['eye-trans-down|eye-trans-up', 0.3],
  ['cheek-bones-decr|cheek-bones-incr', 0.55],
  ['cheek-inner-decr|cheek-inner-incr', 0.45],
  ['cheek-trans-down|cheek-trans-up', 0.4],
  ['cheek-volume-decr|cheek-volume-incr', 0.5],
  ['ear-lobe-decr|ear-lobe-incr', 0.5],
  ['ear-scale-decr|ear-scale-incr', 0.35],
  ['ear-wing-decr|ear-wing-incr', 0.5],
  ['ear-rot-backward|ear-rot-forward', 0.4]
];
const FORMA = ['head-diamond', 'head-invertedtriangular', 'head-oval', 'head-rectangular', 'head-round', 'head-square', 'head-triangular'];
const ANIMO = {
  'eyebrowsangle-down': 0.22,
  'mouthangles-down': 0.22,
  'eyebrowstrans-down': 0.16,
  'undefinedeye-height2-decr': -0.18,
  'undefinedeye-height3-decr': 0.1
}; // en reposo, el gesto es tranquilo
const nombre = (rasgo, grupo) => (grupo ? grupo + '-' + rasgo : rasgo);
const campana = semilla => {
  const sorteoA = Math.max(1e-6, azar(semilla)),
    sorteoB = azar(semilla + 77777);
  return acota(Math.sqrt(-2 * Math.log(sorteoA)) * Math.cos(6.28318 * sorteoB), -2.2, 2.2);
}; // casi todos cerca del medio, pocos en las puntas

// de dónde vienen sus rasgos: se mezclan tres tipos, más o menos según el tono de piel
function mezclaTipos(pon, genes, edad, vejez) {
  const niñez = edad >= 24 ? 0 : edad <= 11 ? 1 : 1 - (edad - 11) / 13,
    juventud = 1 - vejez - niñez,
    sexo = genes.mujer ? 'f' : 'm';
  const tono = genes.tono || 0.5,
    sorteoA = azar(genes.sem * 31 + 5),
    sorteoB = azar(genes.sem * 31 + 6),
    africano = acota((0.42 - tono) * 2.2, 0, 0.85) + sorteoA * 0.12,
    asiatico = (1 - africano) * (sorteoB < 0.25 ? 0.25 + sorteoA * 0.4 : sorteoB * 0.22),
    tipos = genes.tipos
      ? { ca: genes.tipos[0], as: genes.tipos[1], af: genes.tipos[2] }
      : { ca: Math.max(0, 1 - africano - asiatico), as: asiatico, af: africano };
  for (const tipo in tipos)
    for (const [etapa, peso] of [
      ['child', niñez],
      ['young', juventud],
      ['old', vejez]
    ])
      pon(`${tipo}-${sexo}-${etapa}`, tipos[tipo] * peso);
}

// cada rasgo suelto sale del azar de la persona o, si tiene padres, sobre todo del de ellos
function mezclaSueltos(pon, genes, edad) {
  const [padre, madre] = genes.padres || [],
    gen = (numero, semilla = genes.sem) => campana(semilla * 389 + numero * 7 + 13),
    propio = numero =>
      padre !== undefined && madre !== undefined ? (gen(numero, padre) + gen(numero, madre)) * 0.5 + gen(numero) * 0.62 : gen(numero);
  const suaviza = edad < 13 ? 0.4 : 0.72;
  VARIA.forEach(([par, varia, grupo], i) => {
    const cuanto = acota(
        acota(propio(i + 1) * varia, -0.95, 0.95) * suaviza + (ANIMO[grupo + par.split('|')[0]] || 0),
        par === 'angle-down|angle-up' || par === 'angles-down|angles-up' ? -0.04 : -0.95,
        0.95
      ),
      [menos, mas] = par.split('|');
    pon(nombre(cuanto < 0 ? menos : mas, grupo), Math.abs(cuanto));
  });
}

// la forma de la cabeza: una principal y a veces un poco de otra
function mezclaForma(pon, genes) {
  const forma = Math.floor(azar(genes.sem * 31 + 9) * 7),
    otra = Math.floor(azar(genes.sem * 31 + 10) * 7);
  pon(FORMA[forma], 0.25 + azar(genes.sem * 31 + 11) * 0.5);
  if (otra !== forma) pon(FORMA[otra], azar(genes.sem * 31 + 12) * 0.35);
}

// lo que cambia con el peso, los años y el sexo
function mezclaContextura(pon, genes, edad, vejez) {
  const W = (genes.ancho || 1) - 1 + campana(genes.sem * 31 + 14) * 0.03;
  if (W > 0) {
    pon('head-fat-incr', acota(W * 3.4, 0, 0.8));
    pon('neck-double-incr', acota(W * 3 + vejez * 0.15, 0, 0.8));
  } else pon('head-fat-decr', acota(-W * 5, 0, 0.6));
  if (vejez > 0.3) {
    pon('ear-scale-incr', vejez * 0.35);
    pon('eye-bag-incr', vejez * 0.3);
  }
  if (edad < 4) {
    pon('head-round', 0.5);
    pon('cheek-volume-incr', 0.7);
    pon('eye-scale-incr', 0.3);
  }
  if (!genes.mujer && edad > 16) pon('chin-bones-incr', 0.15);
}

// lo que se pide a mano pisa lo sorteado; «=grupo» borra antes todo ese grupo
function aplicaPedidos(rasgos, pedidos) {
  for (const rasgo in pedidos) {
    if (rasgo[0] === '=') {
      for (const clave in rasgos) if (clave.startsWith(rasgo.slice(1))) delete rasgos[clave];
    } else rasgos[rasgo] = pedidos[rasgo];
  }
}

export function mezcla(genes) {
  const rasgos = {},
    edad = genes.edad,
    pon = (nombre, cuanto) => {
      if (cuanto) rasgos[nombre] = (rasgos[nombre] || 0) + cuanto;
    };
  // edad: de chico a joven y de joven a viejo
  const vejez = edad <= 25 ? 0 : acota((edad - 25) / 58, 0, 1) ** 1.15;
  mezclaTipos(pon, genes, edad, vejez);
  mezclaSueltos(pon, genes, edad);
  mezclaForma(pon, genes);
  mezclaContextura(pon, genes, edad, vejez);
  pon('@sonrie', acota(0.3 + campana(genes.sem * 31 + 15) * 0.12, 0.06, 0.55));
  if (genes.rasgos) aplicaPedidos(rasgos, genes.rasgos);
  return rasgos;
}

function creaTexturaBlanca(THREE, ancho, alto, capas, canales, formato) {
  const textura = new THREE.DataArrayTexture(new Uint8Array(ancho * alto * capas * canales).fill(170), ancho, alto, capas);
  textura.format = formato;
  textura.type = THREE.UnsignedByteType;
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  textura.magFilter = THREE.LinearFilter;
  textura.generateMipmaps = true;
  textura.anisotropy = 8;
  textura.unpackAlignment = 1;
  textura.needsUpdate = true;
  return textura;
}

// los desplazamientos arrancan vacíos: toman su tamaño cuando llega caras.bin
function creaTexturaRasgos(THREE) {
  const textura = new THREE.DataArrayTexture(new Uint16Array(4), 1, 1, 1);
  textura.format = THREE.RGBAFormat;
  textura.type = THREE.HalfFloatType;
  textura.minFilter = textura.magFilter = THREE.NearestFilter;
  return textura;
}

// la dirección que mira la piel en cada punto, sumando la de sus triángulos
function calculaNormales({ cuantos, tri }, posiciones) {
  const sumas = new Float32Array(cuantos * 3);
  for (let i = 0; i < tri.length; i += 3) {
    const uno = tri[i] * 3,
      dos = tri[i + 1] * 3,
      tres = tri[i + 2] * 3,
      ladoAx = posiciones[dos] - posiciones[uno],
      ladoAy = posiciones[dos + 1] - posiciones[uno + 1],
      ladoAz = posiciones[dos + 2] - posiciones[uno + 2],
      ladoBx = posiciones[tres] - posiciones[uno],
      ladoBy = posiciones[tres + 1] - posiciones[uno + 1],
      ladoBz = posiciones[tres + 2] - posiciones[uno + 2],
      x = ladoAy * ladoBz - ladoAz * ladoBy,
      y = ladoAz * ladoBx - ladoAx * ladoBz,
      z = ladoAx * ladoBy - ladoAy * ladoBx;
    for (const vertice of [uno, dos, tres]) {
      sumas[vertice] += x;
      sumas[vertice + 1] += y;
      sumas[vertice + 2] += z;
    }
  }
  for (let i = 0; i < sumas.length; i += 3) {
    const largo = Math.hypot(sumas[i], sumas[i + 1], sumas[i + 2]) || 1;
    sumas[i] /= largo;
    sumas[i + 1] /= largo;
    sumas[i + 2] /= largo;
  }
  return sumas;
}

// corre los puntos de la cabeza promedio según cuánto tiene de cada rasgo
function aplicaRasgos(desvios, rasgos, posiciones) {
  for (const rasgo in rasgos) {
    const desvio = desvios[rasgo],
      cuanto = rasgos[rasgo];
    if (!desvio || !cuanto) continue;
    const escala = (desvio.e / 32767) * cuanto,
      indices = desvio.i,
      saltos = desvio.d;
    for (let punto = 0; punto < indices.length; punto++) {
      const j = indices[punto] * 3;
      posiciones[j] += saltos[punto * 3] * escala;
      posiciones[j + 1] += saltos[punto * 3 + 1] * escala;
      posiciones[j + 2] += saltos[punto * 3 + 2] * escala;
    }
  }
  return posiciones;
}

// escribe en un renglón de la textura la cara que resulta de esos rasgos
function subeCara(THREE, texRasgos, cabeza, rasgos, capa) {
  const { cuantos, alto, base, normalBase } = cabeza,
    posiciones = aplicaRasgos(cabeza.desvios, rasgos, base.slice()),
    nuevas = calculaNormales(cabeza, posiciones),
    A = texRasgos.image.data,
    desdeForma = capa * ANCHO_RASGOS * alto * 2 * 4,
    desdeNormal = desdeForma + ANCHO_RASGOS * alto * 4;
  for (let i = 0; i < cuantos; i++)
    for (let eje = 0; eje < 3; eje++) {
      A[desdeForma + i * 4 + eje] = THREE.DataUtils.toHalfFloat(posiciones[i * 3 + eje] - base[i * 3 + eje]);
      A[desdeNormal + i * 4 + eje] = THREE.DataUtils.toHalfFloat(nuevas[i * 3 + eje] - normalBase[i * 3 + eje]);
    }
  texRasgos.addLayerUpdate(capa);
  texRasgos.needsUpdate = true;
}

// caras.bin: el largo del índice, el índice en JSON y después los datos
function leeCaras(bytes, cabeza) {
  const largo = new DataView(bytes).getUint32(0, true),
    indice = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, largo))),
    desde = 4 + largo;
  cabeza.cuantos = indice.n;
  for (const [clave, cantidad, escala, lugar] of indice.l) {
    if (clave === '@P') cabeza.base = new Float32Array(bytes.slice(desde + lugar, desde + lugar + cabeza.cuantos * 12));
    else if (clave === '@T') cabeza.tri = new Uint16Array(bytes.slice(desde + lugar, desde + lugar + cantidad * 6));
    else if (clave !== '@O')
      cabeza.desvios[clave] = {
        e: escala,
        i: new Uint16Array(bytes, desde + lugar, cantidad),
        d: new Int16Array(bytes, desde + lugar + cantidad * 2, cantidad * 3)
      };
  }
  cabeza.alto = Math.ceil(cabeza.cuantos / ANCHO_RASGOS);
}

async function traeImagen(ruta, archivo, ancho, alto, pone) {
  const imagen = await createImageBitmap(await (await fetch(new URL(archivo, ruta))).blob(), {
      colorSpaceConversion: 'none',
      premultiplyAlpha: 'none'
    }),
    lienzo = new OffscreenCanvas(ancho, alto),
    pincel = lienzo.getContext('2d', { willReadFrequently: true });
  pincel.drawImage(imagen, 0, 0);
  imagen.close();
  pone(pincel.getImageData(0, 0, ancho, alto).data);
}

// las pieles llegan todas juntas y los pelos de a uno; hasta entonces las texturas son grises
async function cargaImagenes(ruta, tPiel, tPelo) {
  await Promise.all(
    Array.from({ length: PIELES }, (_, capa) =>
      traeImagen(ruta, `piel${capa}.webp`, 640, 1216, datos => {
        const A = tPiel.image.data,
          fila = 640 * 4;
        for (let y = 0; y < 1216; y++) A.set(datos.subarray(y * fila, y * fila + fila), (capa * 1216 + 1215 - y) * fila);
      })
    )
  );
  tPiel.needsUpdate = true;
  for (let capa = 0; capa < PELOS; capa++)
    await traeImagen(ruta, `pelo${capa}.webp`, 2048, 1024, datos => {
      const A = tPelo.image.data;
      for (let y = 0; y < 1024; y++)
        for (let x = 0, destino = (capa * 1024 + 1023 - y) * 2048, i = y * 8192; x < 1024; x++, destino += 2, i += 4) {
          A[destino] = datos[i];
          A[destino + 1] = datos[i + 4096];
        }
    });
  tPelo.needsUpdate = true;
}

// un renglón libre o, si no hay, el que hace más que no se ve; 0 si todos se usaron recién
function buscaCapa(capas, reloj) {
  let capa = 0,
    viejo = reloj - 2;
  for (let i = 1; i < CUPO; i++) {
    if (!capas[i]) {
      capa = i;
      break;
    }
    if (capas[i].capaT < viejo) {
      viejo = capas[i].capaT;
      capa = i;
    }
  }
  return capa;
}

// quién ocupa cada renglón de la textura de caras; `sube` escribe la cara en el renglón
function reparteCapas(sube) {
  const capas = new Array(CUPO).fill(null);
  let reloj = 0,
    hechas = 0;
  return {
    turno() {
      reloj++;
      hechas = 0;
    },
    suelta(persona) {
      if (persona.capa) {
        capas[persona.capa] = null;
        persona.capa = 0;
      }
    },
    pide(persona, apuro) {
      if (persona.capa && capas[persona.capa] === persona) {
        persona.capaT = reloj;
        return persona.capa;
      }
      if (hechas >= (apuro ? 12 : 4)) return 0;
      const capa = buscaCapa(capas, reloj);
      if (!capa) return 0;
      if (capas[capa]) capas[capa].capa = 0;
      hechas++;
      capas[capa] = persona;
      persona.capa = capa;
      persona.capaT = reloj;
      sube(persona.rostro || (persona.rostro = mezcla(persona.genes)), capa);
      return capa;
    }
  };
}

export function rostros(THREE, ruta) {
  const cabeza = { cuantos: 0, alto: 1, base: null, normalBase: null, tri: null, desvios: {} },
    texRasgos = creaTexturaRasgos(THREE),
    fijas = [CUPO, CUPO + 1, CUPO + 2],
    tPiel = creaTexturaBlanca(THREE, 640, 1216, PIELES, 4, THREE.RGBAFormat),
    tPelo = creaTexturaBlanca(THREE, 1024, 1024, PELOS, 2, THREE.RGFormat),
    uniforms = { tR: { value: texRasgos }, tPiel: { value: tPiel }, tPelo: { value: tPelo } },
    sube = (rasgos, capa) => subeCara(THREE, texRasgos, cabeza, rasgos, capa),
    reparto = reparteCapas(sube);
  const listo = fetch(new URL('caras.bin', ruta))
    .then(r => r.arrayBuffer())
    .then(bytes => {
      leeCaras(bytes, cabeza);
      texRasgos.image = {
        data: new Uint16Array(ANCHO_RASGOS * cabeza.alto * 2 * 4 * (CUPO + 3)),
        width: ANCHO_RASGOS,
        height: cabeza.alto * 2,
        depth: CUPO + 3
      };
      cabeza.normalBase = calculaNormales(cabeza, cabeza.base);
      fijas.forEach((capa, i) => sube([{ '@cierra': 1 }, { '@abre': 1 }, { '@sonrie': 1, 'eye-height3-decr': 0.25 }][i], capa));
      texRasgos.clearLayerUpdates();
      texRasgos.needsUpdate = true;
      api.AL = cabeza.alto;
      api.listas = true;
      cargaImagenes(ruta, tPiel, tPelo);
      return api;
    });
  const api = {
    uniforms,
    listo,
    AN: ANCHO_RASGOS,
    CUPO,
    mezcla,
    listas: false,
    turno: reparto.turno,
    suelta: reparto.suelta,
    pide(persona, apuro) {
      return api.listas ? reparto.pide(persona, apuro) : 0;
    }
  };
  return api;
}

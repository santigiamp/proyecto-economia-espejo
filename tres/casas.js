/* Economía Espejo en 3D · Pone cada edificio en su terreno. Junta por material todo lo de una misma zona, así se dibuja rápido, y rehace solo la zona que cambió. */
import * as THREE from 'three';
import { METROS, acota, lin, suave } from './util.js';
import { materiales } from './materiales.js';
import { edificio } from './edificios.js';

const SIN_EDIFICIO = ['plaza', 'ext'],
  LADO_ZONA = 62;
const ubica = (datos, suelo, id, lugar) => {
  const giro = datos.RIG[id],
    [x, , z] = suelo.enR(id, lugar.x + lugar.w / 2, lugar.y + lugar.d / 2);
  return new THREE.Matrix4().set(giro.c, 0, -giro.s, x, 0, 1, 0, 0, giro.s, 0, giro.c, z, 0, 0, 0, 1);
};
const avanceDeObra = obra => acota(1 - (obra.left || 0) / 14, 0, 1);
// lo que se ve distinto de un edificio: si no cambia, no hay que rehacerlo
const firmaDeEdificio = (datos, id, W) => {
  const cuenta = W.a[id];
  if (SIN_EDIFICIO.includes(datos.PLACES[id].t)) return null;
  if (datos.away(id)) return null;
  const obra = cuenta && cuenta.obr,
    local = datos.PLACES[id].lc ? datos.local(id) : null;
  return [
    cuenta && cuenta.lot === 1 && !obra ? 'libre' : '',
    obra ? Math.min(4, Math.floor(avanceDeObra(obra) * 5)) : '',
    cuenta && cuenta.dc > 20 ? 'sol' : '',
    local ? local.f : '',
    local && local.cer ? 1 : '',
    datos.PLACES[id].t === 'casa' ? datos.manera(id) : ''
  ].join();
};
// que el umbral y los canteros no pisen la calle
const cortaElFrente = (datos, id) => {
  const lugar = datos.PLACES[id];
  if (lugar.t !== 'casa' || lugar.k === 'villa' || lugar.vx) return lugar;
  const frente = lugar.y + lugar.d,
    libre = Math.min(...datos.RY.filter(q => q > frente).map(q => q - 0.52 - frente), 9);
  return libre < 0.22 ? { ...lugar, d: lugar.d - (0.22 - libre) } : lugar;
};

function poneEdificio(pueblo, id) {
  const lugar = cortaElFrente(pueblo.datos, id);
  if (SIN_EDIFICIO.includes(lugar.t)) return;
  const ubicacion = ubica(pueblo.datos, pueblo.suelo, id, lugar),
    centro = pueblo.punto.setFromMatrixPosition(ubicacion),
    clave = Math.floor(centro.x / LADO_ZONA) + '|' + Math.floor(centro.z / LADO_ZONA);
  pueblo.fichas[id] = {
    id,
    b: lugar,
    M: ubicacion,
    I: ubicacion.clone().invert(),
    x: centro.x,
    z: centro.z,
    k: clave,
    w: (lugar.w * METROS) / 2,
    d: (lugar.d * METROS) / 2,
    alto: lugar.h * 2.6
  };
  if (!pueblo.zonas.has(clave)) pueblo.zonas.set(clave, { ids: [], g: [null, null], c: null });
  pueblo.zonas.get(clave).ids.push(id);
}

function centraZona(fichas, zona) {
  const miembros = zona.ids.map(i => fichas[i]);
  zona.c = [miembros.reduce((s, e) => s + e.x, 0) / miembros.length, miembros.reduce((s, e) => s + e.z, 0) / miembros.length];
}

function construye(ficha, detalle) {
  const [lote, obra, , rubro, cerrado, manera] = ficha.f.split(','),
    id = ficha.id;
  return edificio(id, ficha.b, {
    obra: obra !== '' ? (+obra + 0.5) / 5 : undefined,
    lote: lote || undefined,
    rubro: rubro || undefined,
    cerrado: !!cerrado,
    manera: manera || undefined,
    semilla: +id.replace(/\D/g, '') || id.length * 31 + id.charCodeAt(0),
    detalle: detalle
  });
}

// cuánto ocupa de verdad en el suelo, con lo que sobresale
function mideEdificio(ficha, obraHecha) {
  ficha.alto = obraHecha.alto || ficha.alto;
  ficha.puerta = obraHecha.puerta;
  const caja = (ficha.caja = [-ficha.w, ficha.w, -ficha.d, ficha.d]),
    ALERO = 2.4;
  for (const pieza of obraHecha.piezas) {
    if (!pieza.geo || !pieza.geo.attributes.position) continue;
    pieza.geo.computeBoundingBox();
    const { min: minimo, max: maximo } = pieza.geo.boundingBox;
    caja[0] = Math.min(caja[0], Math.max(minimo.x, -ficha.w - ALERO));
    caja[1] = Math.max(caja[1], Math.min(maximo.x, ficha.w + ALERO));
    caja[2] = Math.min(caja[2], Math.max(minimo.z, -ficha.d - ALERO));
    caja[3] = Math.max(caja[3], Math.min(maximo.z, ficha.d + ALERO));
  }
}

function piezasPorMaterial(fichas, zona, detalle) {
  const porMaterial = new Map();
  for (const id of zona.ids) {
    const ficha = fichas[id];
    if (ficha.f === null || ficha.f === undefined) continue;
    const obraHecha = construye(ficha, detalle);
    if (detalle) mideEdificio(ficha, obraHecha);
    for (const pieza of obraHecha.piezas) {
      if (!pieza.geo || !pieza.geo.attributes.position) continue;
      if (!porMaterial.has(pieza.mat)) porMaterial.set(pieza.mat, []);
      porMaterial.get(pieza.mat).push([pieza.geo, ficha]);
    }
  }
  return porMaterial;
}

// copia los atributos de un trozo, ya ubicado en su terreno, a partir de `desdePunto`
function copiaAtributos(destino, atributos, trozo, ubicacion, desdePunto, punto) {
  const puntos = trozo.attributes.position.count;
  for (const [atributo, paso] of atributos) {
    const origen = trozo.attributes[atributo];
    if (!origen) continue;
    if (atributo === 'position' || atributo === 'normal')
      for (let i = 0; i < puntos; i++) {
        punto.fromBufferAttribute(origen, i);
        if (atributo === 'position') punto.applyMatrix4(ubicacion);
        else punto.transformDirection(ubicacion);
        punto.toArray(destino[atributo], (desdePunto + i) * 3);
      }
    else if (origen.isInterleavedBufferAttribute || origen.normalized)
      for (let i = 0; i < puntos; i++)
        for (let j = 0; j < paso; j++) destino[atributo][(desdePunto + i) * paso + j] = origen.getComponent(i, j);
    else destino[atributo].set(origen.array.subarray(0, puntos * paso), desdePunto * paso);
  }
}

// todas las piezas de un material en una sola geometría
function juntaGeometrias(lista, grupoZona, punto) {
  let cuantosPuntos = 0,
    cuantosIndices = 0;
  const atributos = new Map();
  for (const [trozo] of lista) {
    cuantosPuntos += trozo.attributes.position.count;
    cuantosIndices += trozo.index ? trozo.index.count : trozo.attributes.position.count;
    for (const atributo in trozo.attributes) atributos.set(atributo, trozo.attributes[atributo].itemSize);
  }
  const geometria = new THREE.BufferGeometry(),
    B = {};
  for (const [atributo, paso] of atributos) B[atributo] = new Float32Array(cuantosPuntos * paso).fill(atributo === 'color' ? 1 : 0);
  const indices = new (cuantosPuntos > 65535 ? Uint32Array : Uint16Array)(cuantosIndices);
  let desdePunto = 0,
    desdeIndice = 0;
  for (const [trozo, ficha] of lista) {
    const puntos = trozo.attributes.position.count;
    copiaAtributos(B, atributos, trozo, ficha.M, desdePunto, punto);
    if (atributos.has('aLuz')) grupoZona.userData.luz.push([ficha.id, geometria, desdePunto, puntos]);
    if (trozo.index) for (let i = 0; i < trozo.index.count; i++) indices[desdeIndice++] = trozo.index.array[i] + desdePunto;
    else for (let i = 0; i < puntos; i++) indices[desdeIndice++] = desdePunto + i;
    desdePunto += puntos;
  }
  for (const [atributo, paso] of atributos) geometria.setAttribute(atributo, new THREE.BufferAttribute(B[atributo], paso));
  geometria.setIndex(new THREE.BufferAttribute(indices, 1));
  if (B.aLuz) geometria.userData.aLuz = B.aLuz.slice();
  return { geometria, posiciones: B.position, indices };
}

// la sombra de toda la zona es un solo bulto, que no se ve
function bultoDeSombra(sombras, materialSombra) {
  const geometria = new THREE.BufferGeometry(),
    largoPuntos = sombras.reduce((s, q) => s + q[0].length, 0),
    largoIndices = sombras.reduce((s, q) => s + q[1].length, 0),
    puntos = new Float32Array(largoPuntos),
    indices = new Uint32Array(largoIndices);
  let desdePunto = 0,
    desdeIndice = 0;
  for (const [suyos, susIndices] of sombras) {
    puntos.set(suyos, desdePunto);
    const primero = desdePunto / 3;
    for (let i = 0; i < susIndices.length; i++) indices[desdeIndice++] = susIndices[i] + primero;
    desdePunto += suyos.length;
  }
  geometria.setAttribute('position', new THREE.BufferAttribute(puntos, 3));
  geometria.setIndex(new THREE.BufferAttribute(indices, 1));
  const malla = new THREE.Mesh(geometria, materialSombra);
  malla.castShadow = true;
  malla.onBeforeShadow = () => {
    geometria.drawRange.count = Infinity;
  };
  malla.onBeforeRender = () => {
    geometria.drawRange.count = 0;
  };
  return malla;
}

// todas las piezas de la zona, una malla por material
function juntaZona(pueblo, zona, detalle) {
  const porMaterial = piezasPorMaterial(pueblo.fichas, zona, detalle);
  const grupoZona = new THREE.Group(),
    sombras = [];
  grupoZona.userData.luz = [];
  for (const [claveMaterial, lista] of porMaterial) {
    const material = typeof claveMaterial === 'string' ? pueblo.catalogo[claveMaterial] : claveMaterial;
    if (!material) {
      console.warn('sin material', claveMaterial);
      continue;
    }
    const { geometria, posiciones, indices } = juntaGeometrias(lista, grupoZona, pueblo.punto);
    const malla = new THREE.Mesh(geometria, material);
    malla.receiveShadow = true;
    grupoZona.add(malla);
    if (!(material.transparent || material.alphaTest > 0 || material.userData.sinSombra)) sombras.push([posiciones, indices]);
    else if (!material.userData.sinSombra && !material.transparent) malla.castShadow = true;
  }
  if (sombras.length) grupoZona.add(bultoDeSombra(sombras, pueblo.materialSombra));
  return grupoZona;
}

function sacaZona(grupo, grupoZona) {
  if (!grupoZona) return;
  grupo.remove(grupoZona);
  grupoZona.children.forEach(m => m.geometry.dispose());
}

// prende o apaga las ventanas de un edificio (o de todos) en la malla de su zona
function pintaLuces(prendidas, grupoZona, id) {
  for (const [i, geometria, desde, cantidad] of grupoZona.userData.luz) {
    if (id && i !== id) continue;
    const atributo = geometria.attributes.aLuz;
    for (let j = desde; j < desde + cantidad; j++) atributo.array[j] = prendidas[i] ? geometria.userData.aLuz[j] : 1;
    atributo.needsUpdate = true;
  }
}

function mudaElLoteo(pueblo) {
  const { fichas, zonas, cola } = pueblo;
  for (const id of window.Motor.BARRIO) {
    const clave = fichas[id].k,
      zona = zonas.get(clave);
    zona.ids.splice(zona.ids.indexOf(id), 1);
    if (!cola.includes(clave)) cola.push(clave);
    poneEdificio(pueblo, id);
    centraZona(fichas, zonas.get(fichas[id].k));
  }
}

// las zonas en las que algún edificio cambió de aspecto
function anotaCambios(pueblo, W) {
  const { datos, fichas } = pueblo,
    sucias = new Set();
  for (const id in fichas) {
    const estado = firmaDeEdificio(datos, id, W);
    if (estado !== fichas[id].f) {
      fichas[id].f = estado;
      sucias.add(fichas[id].k);
    }
  }
  return sucias;
}

// la primera vez se arman todas de una; después, de a una por cuadro
function rehaceZonas(pueblo, sucias, primera) {
  const { zonas, cola, grupo } = pueblo;
  for (const clave of sucias) {
    const zona = zonas.get(clave);
    if (primera) {
      zona.g.forEach((vieja, i) => {
        sacaZona(grupo, vieja);
        zona.g[i] = juntaZona(pueblo, zona, i);
        grupo.add(zona.g[i]);
        zona.g[i].visible = false;
      });
    } else if (!cola.includes(clave)) cola.push(clave);
  }
  if (cola.length) {
    const zona = zonas.get(cola.shift());
    zona.g.forEach((vieja, i) => {
      const nueva = juntaZona(pueblo, zona, i);
      nueva.visible = vieja ? vieja.visible : false;
      sacaZona(grupo, vieja);
      zona.g[i] = nueva;
      grupo.add(nueva);
      for (const id of zona.ids) pintaLuces(pueblo.prendidas, nueva, id);
    });
  }
}

function prendeVentanas(pueblo) {
  const { datos, fichas, zonas, prendidas } = pueblo;
  for (const id in fichas) {
    const prendida = !!datos.prende(id);
    if (prendida !== prendidas[id]) {
      prendidas[id] = prendida;
      for (const grupoZona of zonas.get(fichas[id].k).g) pintaLuces(prendidas, grupoZona, id);
    }
  }
}

function revisaPueblo(pueblo, W, datosNuevos, noche) {
  pueblo.datos = datosNuevos;
  if (pueblo.datos.loteo() !== pueblo.lot) {
    pueblo.lot = pueblo.datos.loteo();
    mudaElLoteo(pueblo);
  }
  const primera = !Object.values(pueblo.fichas).some(e => e.f !== undefined);
  rehaceZonas(pueblo, anotaCambios(pueblo, W), primera);
  if (noche > 0.01) prendeVentanas(pueblo);
}

// de cerca se ve cada zona con detalle; de lejos, la versión simple
function muestraSegunDistancia(zonas, camara) {
  const radioDetalle = camara.position.y > 120 ? 0 : 135;
  for (const zona of zonas.values()) {
    const distancia = Math.hypot(zona.c[0] - camara.position.x, zona.c[1] - camara.position.z, camara.position.y * 0.8),
      cerca = distancia < radioDetalle ? 1 : 0;
    if (zona.g[0]) {
      zona.g[0].visible = !cerca;
      zona.g[1].visible = !!cerca;
    }
  }
}

// a qué distancia la mirada entra en la caja del edificio, o null si pasa de largo
function distanciaAlEdificio(pueblo, id, rayoMirada) {
  const ficha = pueblo.fichas[id];
  const origen = pueblo.punto.copy(rayoMirada.origin).applyMatrix4(ficha.I),
    direccion = pueblo.rumbo.copy(rayoMirada.direction).transformDirection(ficha.I);
  let entra = 0,
    sale = 1e9;
  for (const [eje, desde, hasta] of [
    ['x', -ficha.w, ficha.w],
    ['y', 0, id === 'igl' ? 9 : Math.max(ficha.alto, 1.5)],
    ['z', -ficha.d, ficha.d]
  ]) {
    if (Math.abs(direccion[eje]) < 1e-9) {
      if (origen[eje] < desde || origen[eje] > hasta) sale = -1;
      continue;
    }
    let entraEje = (desde - origen[eje]) / direccion[eje],
      saleEje = (hasta - origen[eje]) / direccion[eje];
    if (entraEje > saleEje) [entraEje, saleEje] = [saleEje, entraEje];
    entra = Math.max(entra, entraEje);
    sale = Math.min(sale, saleEje);
  }
  return sale > entra ? entra : null;
}

function buscaEdificio(pueblo, rayoMirada) {
  let mejor = null;
  for (const id in pueblo.fichas) {
    if (pueblo.fichas[id].f === null) continue;
    const entra = distanciaAlEdificio(pueblo, id, rayoMirada);
    if (entra !== null && (!mejor || entra < mejor.d)) mejor = { id, d: entra };
  }
  return mejor;
}

function puertasDe(pueblo) {
  const { fichas, punto, prendidas } = pueblo;
  return Object.values(fichas)
    .filter(e => e.f !== null)
    .map(ficha => {
      const puerta = punto
        .set(ficha.puerta ? ficha.puerta[0] : 0, 0, (ficha.puerta ? ficha.puerta[1] : ficha.d) + 0.8)
        .applyMatrix4(ficha.M);
      return [puerta.x, puerta.z, prendidas[ficha.id] ? 1 : 0, ficha.b.t === 'casa' ? 6 : 9];
    });
}

function ubicacionDe(pueblo, id) {
  const { datos, suelo } = pueblo;
  if (id === 'plaza') {
    const centro = suelo.m3((datos.PZR[0] + datos.PZR[2]) / 2, (datos.PZR[1] + datos.PZR[3]) / 2);
    return { x: centro[0], y: 0, z: centro[2], alto: 4 };
  }
  if (id === 'ext') id = 'puerto';
  const ficha = pueblo.fichas[id];
  return ficha && { x: ficha.x, y: 0, z: ficha.z, alto: ficha.alto, e: ficha };
}

// lo que mundo.js usa para dibujar y preguntar por los edificios
function manejoDeCasas(pueblo) {
  const { catalogo, fichas, zonas, grupo, cola, punto } = pueblo;
  return {
    mats: catalogo,
    E: fichas,
    grupo: grupo,
    falta: () => cola.length,
    revisa(W, datosNuevos, noche) {
      revisaPueblo(pueblo, W, datosNuevos, noche);
    },
    hora: catalogo.hora,
    noche(noche) {
      if (catalogo.noche) catalogo.noche(noche);
    },
    cuadro(segundos, camara, reloj) {
      muestraSegunDistancia(zonas, camara);
      if (catalogo.cuadro) catalogo.cuadro(segundos, reloj);
    },
    choca([x, y, z]) {
      for (const id in fichas) {
        const ficha = fichas[id];
        if (ficha.f === null || Math.abs(x - ficha.x) + Math.abs(z - ficha.z) > 45 || y > ficha.alto + 0.6) continue;
        punto.set(x, 0, z).applyMatrix4(ficha.I);
        if (Math.abs(punto.x) < ficha.w + 0.5 && Math.abs(punto.z) < ficha.d + 0.5) return true;
      }
      return false;
    },
    adentro(id, x, z) {
      const ficha = fichas[id];
      if (!ficha || ficha.f === null) return false;
      punto.set(x, 0, z).applyMatrix4(ficha.I);
      return Math.abs(punto.x) < ficha.w - 0.1 && Math.abs(punto.z) < ficha.d - 0.1;
    },
    rayo: rayoMirada => buscaEdificio(pueblo, rayoMirada),
    puertas: () => puertasDe(pueblo),
    donde: id => ubicacionDe(pueblo, id)
  };
}

export async function casas(renderizador, escena, datosIniciales, suelo) {
  const catalogo = await materiales(renderizador);
  for (const nombre in catalogo)
    if (catalogo[nombre] && catalogo[nombre].isMaterial && catalogo[nombre].alphaTest > 0) catalogo[nombre].alphaToCoverage = true;
  const materialSombra = new THREE.MeshBasicMaterial(),
    grupo = new THREE.Group();
  escena.add(grupo);
  const pueblo = {
    datos: datosIniciales,
    suelo,
    catalogo,
    materialSombra,
    grupo,
    zonas: new Map(),
    fichas: {},
    prendidas: {}, // qué edificios tienen las ventanas prendidas
    cola: [], // zonas que falta rehacer
    punto: new THREE.Vector3(),
    rumbo: new THREE.Vector3()
  };
  for (const id in pueblo.datos.PLACES) poneEdificio(pueblo, id);
  for (const zona of pueblo.zonas.values()) centraZona(pueblo.fichas, zona);
  pueblo.lot = pueblo.datos.loteo(); // lot: dónde está el loteo, que cambia de lugar con el tamaño del pueblo
  return manejoDeCasas(pueblo);
}

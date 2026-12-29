/* Economía Espejo en 3D · Una sola malla por material para todo el pueblo. Cada malla es un pedido a la placa de video, y cientos de pedidos
   chicos tardan más que uno grande con los mismos triángulos. Acá se guardan los trozos (lo de una zona, de cerca o de lejos), se elige
   cuáles se ven y se rehace solo la lista de triángulos. No sabe de edificios: a los trozos los arma casas.js.
   Un trozo es { material, datos: { atributo: números }, pasos: { atributo: cuántos por punto }, indices, puntos }. */
import * as THREE from 'three';

const LUGAR_DE_SOBRA = 1.15; // para que una obra que crece no obligue a mudar todo
const VALOR_SI_FALTA = { color: 1 }; // un trozo sin color es blanco; lo demás que falte va en cero

function creaUnion(material, grupo) {
  const malla = new THREE.Mesh(new THREE.BufferGeometry(), material);
  malla.receiveShadow = true;
  // la sombra de lo macizo la da el bulto de su zona; acá, solo lo calado: hojas y letras
  malla.castShadow = material.alphaTest > 0 && !material.transparent && !material.userData.sinSombra;
  malla.frustumCulled = false; // ocupa todo el pueblo: siempre hay algo a la vista
  malla.matrixAutoUpdate = false;
  grupo.add(malla);
  return { malla, trozos: new Set(), pasos: {}, capacidad: 0, llegaronTrozos: false, cambioLoQueSeVe: false };
}

// el primer hueco donde entran esos puntos, o -1 si no hay
function buscaHueco(union, puntos) {
  const ubicados = [...union.trozos].filter(trozo => trozo.desde >= 0).sort((uno, otro) => uno.desde - otro.desde);
  let libre = 0;
  for (const trozo of ubicados) {
    if (trozo.desde - libre >= puntos) return libre;
    libre = trozo.desde + trozo.puntos;
  }
  return union.capacidad - libre >= puntos ? libre : -1;
}

function copiaTrozo(union, trozo, desde) {
  const { attributes: atributos } = union.malla.geometry;
  for (const nombre in union.pasos) {
    const paso = union.pasos[nombre],
      destino = atributos[nombre];
    if (trozo.datos[nombre]) destino.array.set(trozo.datos[nombre], desde * paso);
    else destino.array.fill(VALOR_SI_FALTA[nombre] || 0, desde * paso, (desde + trozo.puntos) * paso);
    destino.addUpdateRange(desde * paso, trozo.puntos * paso);
    destino.needsUpdate = true;
  }
  trozo.desde = desde;
  trozo.datos = null; // ya está en la malla: no se guarda dos veces
}

// lo que el trozo tiene en la malla, para poder mudarlo
function recuperaDatos(union, trozo) {
  const datos = {};
  for (const nombre in union.pasos) {
    const paso = union.pasos[nombre];
    datos[nombre] = union.malla.geometry.attributes[nombre].array.slice(trozo.desde * paso, (trozo.desde + trozo.puntos) * paso);
  }
  return datos;
}

// arma la malla de nuevo, con lugar para todos los trozos y un poco más
function agranda(union) {
  for (const trozo of union.trozos) if (!trozo.datos) trozo.datos = recuperaDatos(union, trozo);
  let puntos = 0,
    indices = 0;
  for (const trozo of union.trozos) {
    puntos += trozo.puntos;
    indices += trozo.indices.length;
    Object.assign(union.pasos, trozo.pasos);
  }
  union.capacidad = Math.ceil(puntos * LUGAR_DE_SOBRA);
  union.malla.geometry.dispose();
  const geometria = (union.malla.geometry = new THREE.BufferGeometry());
  for (const nombre in union.pasos) {
    const paso = union.pasos[nombre];
    geometria.setAttribute(nombre, new THREE.BufferAttribute(new Float32Array(union.capacidad * paso), paso));
  }
  geometria.setIndex(new THREE.BufferAttribute(new Uint32Array(Math.ceil(indices * LUGAR_DE_SOBRA)), 1));
  let desde = 0;
  for (const trozo of union.trozos) {
    copiaTrozo(union, trozo, desde);
    desde += trozo.puntos;
  }
  union.cambioLoQueSeVe = true;
}

function ubicaLosQueLlegaron(union) {
  union.llegaronTrozos = false;
  const lugarParaIndices = union.malla.geometry.index ? union.malla.geometry.index.count : 0;
  let indices = 0;
  for (const trozo of union.trozos) indices += trozo.indices.length;
  if (indices > lugarParaIndices) return agranda(union);
  for (const trozo of union.trozos) {
    if (!trozo.datos) continue;
    const hueco = buscaHueco(union, trozo.puntos);
    if (hueco < 0 || Object.keys(trozo.pasos).some(nombre => !union.pasos[nombre])) return agranda(union);
    copiaTrozo(union, trozo, hueco);
  }
}

// la lista de triángulos, solo con los trozos que se ven
function rehaceIndice(union) {
  union.cambioLoQueSeVe = false;
  const { geometry: geometria } = union.malla,
    { index: indice } = geometria;
  if (!indice) return; // el único trozo se sacó antes de llegar a dibujarse
  let cuantos = 0;
  for (const trozo of union.trozos) {
    if (!trozo.visible) continue;
    for (let i = 0; i < trozo.indices.length; i++) indice.array[cuantos++] = trozo.indices[i] + trozo.desde;
  }
  indice.clearUpdateRanges();
  indice.addUpdateRange(0, cuantos);
  indice.needsUpdate = true;
  geometria.setDrawRange(0, cuantos);
  union.malla.visible = cuantos > 0;
}

export function mallasUnidas(grupo) {
  const uniones = new Map();
  return {
    pone(trozo) {
      if (!uniones.has(trozo.material)) uniones.set(trozo.material, creaUnion(trozo.material, grupo));
      const union = uniones.get(trozo.material);
      trozo.desde = -1;
      trozo.visible = false;
      union.trozos.add(trozo);
      union.llegaronTrozos = true;
    },
    saca(trozo) {
      const union = uniones.get(trozo.material);
      union.trozos.delete(trozo);
      if (trozo.visible) union.cambioLoQueSeVe = true;
    },
    muestra(trozo, seVe) {
      if (trozo.visible === seVe) return;
      trozo.visible = seVe;
      uniones.get(trozo.material).cambioLoQueSeVe = true;
    },
    // cambia un atributo en parte de un trozo; `valorDe(i)` recibe el número de punto adentro del trozo
    repinta(trozo, nombre, desde, cantidad, valorDe) {
      if (trozo.datos) {
        for (let i = desde; i < desde + cantidad; i++) trozo.datos[nombre][i] = valorDe(i);
        return;
      }
      const atributo = uniones.get(trozo.material).malla.geometry.attributes[nombre];
      for (let i = desde; i < desde + cantidad; i++) atributo.array[trozo.desde + i] = valorDe(i);
      atributo.addUpdateRange(trozo.desde + desde, cantidad);
      atributo.needsUpdate = true;
    },
    // una vez por cuadro, antes de dibujar: pasa a las mallas lo que cambió
    asienta() {
      for (const union of uniones.values()) {
        if (union.llegaronTrozos) ubicaLosQueLlegaron(union);
        if (union.cambioLoQueSeVe) rehaceIndice(union);
      }
    }
  };
}

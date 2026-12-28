/* Economía Espejo en 3D · Herramientas comunes: azar con semilla, texturas dibujadas por código y mallas que se juntan por material. */
import * as THREE from 'three';
export const METROS = 6; // metros que mide cada casilla del mapa
export const acota = (x, minimo, maximo) => Math.max(minimo, Math.min(maximo, x)),
  suave = (desde, hasta, x) => {
    x = acota((x - desde) / (hasta - desde), 0, 1);
    return x * x * (3 - 2 * x);
  },
  mezcla = (desde, hasta, parte) => desde + (hasta - desde) * parte;
export const azar =
  (semilla = 7) =>
  () => {
    semilla = (semilla * 16807) % 2147483647;
    return semilla / 2147483647;
  };
const colorAuxiliar = new THREE.Color();
export const lin = color => {
  colorAuxiliar.set(color);
  return [colorAuxiliar.r, colorAuxiliar.g, colorAuxiliar.b];
};
export function lienzo(ancho, alto, dibuja) {
  const lamina = document.createElement('canvas');
  lamina.width = ancho;
  lamina.height = alto;
  dibuja(lamina.getContext('2d'), ancho, alto);
  return lamina;
}
export function textura(lado, dibuja, opciones = {}) {
  // o.k: metros que cubre una repetición; o.dato: no es un color
  const mapa = new THREE.CanvasTexture(lienzo(lado, lado, dibuja));
  mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping;
  mapa.anisotropy = 8;
  if (!opciones.dato) mapa.colorSpace = THREE.SRGBColorSpace;
  if (opciones.k) mapa.repeat.set(1 / opciones.k, 1 / opciones.k);
  return mapa;
}
export function relieve(tex, fuerza = 2) {
  // el mapa de normales sale de la claridad de la textura
  const imagen = tex.image,
    lado = imagen.width,
    pixeles = imagen.getContext('2d').getImageData(0, 0, lado, lado).data,
    claridad = new Float32Array(lado * lado);
  for (let i = 0; i < lado * lado; i++) claridad[i] = (pixeles[i * 4] * 0.5 + pixeles[i * 4 + 1] * 0.4 + pixeles[i * 4 + 2] * 0.1) / 255;
  const normales = textura(
    lado,
    x => {
      const datos = x.createImageData(lado, lado),
        claridadEn = (i, j) => claridad[((j + lado) % lado) * lado + ((i + lado) % lado)];
      for (let j = 0; j < lado; j++)
        for (let i = 0; i < lado; i++) {
          const bajaX = (claridadEn(i - 1, j) - claridadEn(i + 1, j)) * fuerza,
            bajaY = (claridadEn(i, j - 1) - claridadEn(i, j + 1)) * fuerza,
            largo = Math.hypot(bajaX, bajaY, 1),
            punto = (j * lado + i) * 4;
          datos.data[punto] = ((bajaX / largo) * 0.5 + 0.5) * 255;
          datos.data[punto + 1] = ((-bajaY / largo) * 0.5 + 0.5) * 255;
          datos.data[punto + 2] = ((1 / largo) * 0.5 + 0.5) * 255;
          datos.data[punto + 3] = 255;
        }
      x.putImageData(datos, 0, 0);
    },
    { dato: 1 }
  );
  normales.repeat.copy(tex.repeat);
  return normales;
}
export class Malla {
  // junta caras de a poco y termina en una sola geometría
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.i = [];
  }
  v(x, y, z, normalX, normalY, normalZ, texX, texY, color) {
    this.p.push(x, y, z);
    this.n.push(normalX, normalY, normalZ);
    this.u.push(texX, texY);
    this.c.push(color[0], color[1], color[2]);
    return this.p.length / 3 - 1;
  }
  cara(esquinaA, esquinaB, esquinaC, esquinaD, color = [1, 1, 1], texturas) {
    // cuatro puntos en sentido antihorario mirados de afuera
    const bordeX = esquinaB[0] - esquinaA[0],
      bordeY = esquinaB[1] - esquinaA[1],
      bordeZ = esquinaB[2] - esquinaA[2],
      opuesta = esquinaD[0] === esquinaA[0] && esquinaD[1] === esquinaA[1] && esquinaD[2] === esquinaA[2] ? esquinaC : esquinaD,
      otroX = opuesta[0] - esquinaA[0],
      otroY = opuesta[1] - esquinaA[1],
      otroZ = opuesta[2] - esquinaA[2];
    let normal = [bordeY * otroZ - bordeZ * otroY, bordeZ * otroX - bordeX * otroZ, bordeX * otroY - bordeY * otroX];
    const largo = Math.hypot(...normal) || 1;
    normal = normal.map(q => q / largo);
    const anchoCara = Math.hypot(bordeX, bordeY, bordeZ),
      altoCara = Math.hypot(otroX, otroY, otroZ),
      esPlana = Math.abs(normal[1]) > 0.6,
      uvs =
        texturas ||
        (esPlana
          ? [esquinaA, esquinaB, esquinaC, esquinaD].map(z => [z[0], -z[2]])
          : [
              [0, 0],
              [anchoCara, 0],
              [anchoCara, altoCara],
              [0, altoCara]
            ]),
      indices = [esquinaA, esquinaB, esquinaC, esquinaD].map((z, i) =>
        this.v(z[0], z[1], z[2], normal[0], normal[1], normal[2], uvs[i][0], uvs[i][1], color)
      );
    this.i.push(indices[0], indices[1], indices[2], indices[0], indices[2], indices[3]);
  }
  caja(centroX, base, centroZ, ancho, alto, fondo, color = [1, 1, 1], angulo = 0, sinPiso = 1) {
    // apoyada en y0
    const coseno = Math.cos(angulo),
      seno = Math.sin(angulo),
      punto = (x, y, z) => [centroX + x * coseno + z * seno, base + y, centroZ - x * seno + z * coseno],
      x = ancho / 2,
      z = fondo / 2;
    this.cara(punto(-x, 0, z), punto(x, 0, z), punto(x, alto, z), punto(-x, alto, z), color);
    this.cara(punto(x, 0, -z), punto(-x, 0, -z), punto(-x, alto, -z), punto(x, alto, -z), color);
    this.cara(punto(x, 0, z), punto(x, 0, -z), punto(x, alto, -z), punto(x, alto, z), color);
    this.cara(punto(-x, 0, -z), punto(-x, 0, z), punto(-x, alto, z), punto(-x, alto, -z), color);
    this.cara(punto(-x, alto, z), punto(x, alto, z), punto(x, alto, -z), punto(-x, alto, -z), color);
    if (!sinPiso) this.cara(punto(-x, 0, -z), punto(x, 0, -z), punto(x, 0, z), punto(-x, 0, z), color);
  }
  tubo(desde, hasta, radioDesde, radioHasta, gajos, color = [1, 1, 1], tapa = 1) {
    // de un punto a otro
    const eje = new THREE.Vector3(hasta[0] - desde[0], hasta[1] - desde[1], hasta[2] - desde[2]),
      largo = eje.length() || 1;
    eje.divideScalar(largo);
    const apoyo = Math.abs(eje.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0),
      costado = apoyo.clone().cross(eje).normalize(),
      otroCostado = eje.clone().cross(costado),
      primero = this.p.length / 3;
    for (let i = 0; i <= gajos; i++) {
      const angulo = (i / gajos) * Math.PI * 2,
        x = Math.cos(angulo),
        y = Math.sin(angulo),
        normal = [costado.x * x + otroCostado.x * y, costado.y * x + otroCostado.y * y, costado.z * x + otroCostado.z * y];
      this.v(
        desde[0] + normal[0] * radioDesde,
        desde[1] + normal[1] * radioDesde,
        desde[2] + normal[2] * radioDesde,
        ...normal,
        (i / gajos) * radioDesde * 6.28,
        0,
        color
      );
      this.v(
        hasta[0] + normal[0] * radioHasta,
        hasta[1] + normal[1] * radioHasta,
        hasta[2] + normal[2] * radioHasta,
        ...normal,
        (i / gajos) * radioDesde * 6.28,
        largo,
        color
      );
    }
    for (let i = 0; i < gajos; i++) {
      const base = primero + i * 2;
      this.i.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
    if (tapa && radioHasta > 0.001) {
      const centro = this.v(...hasta, eje.x, eje.y, eje.z, 0, 0, color),
        borde = this.p.length / 3;
      for (let i = 0; i <= gajos; i++) {
        const angulo = (i / gajos) * Math.PI * 2,
          x = Math.cos(angulo),
          y = Math.sin(angulo);
        this.v(
          hasta[0] + (costado.x * x + otroCostado.x * y) * radioHasta,
          hasta[1] + (costado.y * x + otroCostado.y * y) * radioHasta,
          hasta[2] + (costado.z * x + otroCostado.z * y) * radioHasta,
          eje.x,
          eje.y,
          eje.z,
          x * radioHasta,
          y * radioHasta,
          color
        );
      }
      for (let i = 0; i < gajos; i++) this.i.push(centro, borde + i, borde + i + 1);
    }
  }
  suma(geo, matriz, tinte) {
    // agrega otra geometría ya ubicada
    const primero = this.p.length / 3,
      posiciones = geo.attributes.position,
      normales = geo.attributes.normal,
      uvs = geo.attributes.uv,
      colores = geo.attributes.color,
      punto = new THREE.Vector3(),
      matrizNormal = new THREE.Matrix3().getNormalMatrix(matriz);
    for (let i = 0; i < posiciones.count; i++) {
      punto.fromBufferAttribute(posiciones, i).applyMatrix4(matriz);
      this.p.push(punto.x, punto.y, punto.z);
      punto.fromBufferAttribute(normales, i).applyMatrix3(matrizNormal).normalize();
      this.n.push(punto.x, punto.y, punto.z);
      this.u.push(uvs ? uvs.getX(i) : 0, uvs ? uvs.getY(i) : 0);
      const tono = tinte || [1, 1, 1];
      this.c.push(
        (colores ? colores.getX(i) : 1) * tono[0],
        (colores ? colores.getY(i) : 1) * tono[1],
        (colores ? colores.getZ(i) : 1) * tono[2]
      );
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.i.push(primero + geo.index.getX(i));
    else for (let i = 0; i < posiciones.count; i++) this.i.push(primero + i);
  }
  geo() {
    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    geometria.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    geometria.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    geometria.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    geometria.setIndex(this.i);
    return geometria;
  }
}
export function manchas(lado = 256) {
  // ruido suave que se repite sin que se note la costura: en rojo manchas grandes, en verde finas
  const suerte = azar(77),
    octava = (celdas, peso) => {
      const valores = Array.from({ length: celdas * celdas }, suerte),
        capa = new Float32Array(lado * lado);
      for (let j = 0; j < lado; j++)
        for (let i = 0; i < lado; i++) {
          const x = (i / lado) * celdas,
            y = (j / lado) * celdas,
            celdaX = x | 0,
            celdaY = y | 0,
            restoX = x - celdaX,
            restoY = y - celdaY,
            suaveX = restoX * restoX * (3 - 2 * restoX),
            suaveY = restoY * restoY * (3 - 2 * restoY),
            valorEn = (corrido, bajado) => valores[((celdaY + bajado) % celdas) * celdas + ((celdaX + corrido) % celdas)];
          capa[j * lado + i] =
            peso *
            ((valorEn(0, 0) * (1 - suaveX) + valorEn(1, 0) * suaveX) * (1 - suaveY) +
              (valorEn(0, 1) * (1 - suaveX) + valorEn(1, 1) * suaveX) * suaveY);
        }
      return capa;
    },
    A = [octava(8, 0.5), octava(17, 0.27), octava(34, 0.15), octava(67, 0.08)],
    B = [octava(23, 0.5), octava(46, 0.3), octava(91, 0.2)],
    datos = new Uint8Array(lado * lado * 4);
  for (let i = 0; i < lado * lado; i++) {
    datos[i * 4] = A.reduce((s, q) => s + q[i], 0) * 255;
    datos[i * 4 + 1] = B.reduce((s, q) => s + q[i], 0) * 255;
    datos[i * 4 + 3] = 255;
  }
  const mapa = new THREE.DataTexture(datos, lado, lado);
  mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping;
  mapa.magFilter = THREE.LinearFilter;
  mapa.minFilter = THREE.LinearMipmapLinearFilter;
  mapa.generateMipmaps = true;
  mapa.needsUpdate = true;
  return mapa;
}
export const RUIDO =
  'float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return nn(p)*.5+nn(p*2.03+7.1)*.27+nn(p*4.1+3.7)*.15+nn(p*8.3)*.08;}\n';

// una superficie real, de texturas/: color, relieve y aspecto (sombra de rendijas en el rojo, rugosidad en el verde)
const cargadorDeFotos = new THREE.TextureLoader();
export async function pideLamina(clave, lamina, metros) {
  const foto = await cargadorDeFotos.loadAsync(new URL(`./texturas/${clave}.${lamina}.webp`, import.meta.url).href);
  foto.wrapS = foto.wrapT = THREE.RepeatWrapping;
  foto.repeat.set(1 / metros, 1 / metros);
  foto.anisotropy = 8;
  if (lamina === 'color') foto.colorSpace = THREE.SRGBColorSpace;
  return foto;
}
export async function pideFoto(clave, metros) {
  const [map, normalMap, roughnessMap] = await Promise.all(['color', 'relieve', 'aspecto'].map(lamina => pideLamina(clave, lamina, metros)));
  return { map, normalMap, roughnessMap };
}

// de qué trabaja, para saber qué ropa ponerle: lo que diga su figura, su puesto y dónde trabaja
export function oficioDe(persona, W) {
  const porFigura = window.Figuras.oficio ? window.Figuras.oficio(persona) || '' : '',
    puesto = persona.puesto || persona.pos || '',
    empresa = (W.a[persona.job] || {}).n || '';
  return `${porFigura} ${puesto} ${empresa}`;
}

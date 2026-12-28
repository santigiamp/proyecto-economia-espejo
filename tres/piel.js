/* Economía Espejo en 3D · El detalle fino de quien está cerca: poros en la piel, trama en la tela, ojos húmedos y labios con algo de brillo.
   La idea, y los lugares de los ojos y los labios en la imagen, vienen de «Sin señal», de Ginés Salusso (docs/CREDITOS.md). */
import { azar } from './esqueleto.js';

// Un relieve chico que se repite. En el rojo y el verde va para dónde se inclina la superficie; en el azul, la altura
function creaRelieve(THREE, lado, alturas) {
  const altura = (x, y) => alturas[((y + lado) % lado) * lado + ((x + lado) % lado)],
    aByte = valor => Math.round(255 * Math.max(0, Math.min(1, valor))),
    datos = new Uint8Array(lado * lado * 4);
  for (let y = 0; y < lado; y++)
    for (let x = 0; x < lado; x++) {
      const i = (y * lado + x) * 4;
      datos[i] = aByte(0.5 + (altura(x - 1, y) - altura(x + 1, y)) / 2);
      datos[i + 1] = aByte(0.5 + (altura(x, y - 1) - altura(x, y + 1)) / 2);
      datos[i + 2] = aByte(altura(x, y));
      datos[i + 3] = 255;
    }
  const textura = new THREE.DataTexture(datos, lado, lado);
  textura.wrapS = textura.wrapT = THREE.RepeatWrapping;
  textura.magFilter = THREE.LinearFilter;
  textura.minFilter = THREE.LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.anisotropy = 4;
  textura.needsUpdate = true;
  return textura;
}

const LADO_POROS = 256,
  CUANTOS_POROS = 1500,
  LADO_TRAMA = 128,
  HILO = 8; // píxeles de ancho de cada hilo

function alturaDeLosPoros() {
  const alturas = new Float32Array(LADO_POROS * LADO_POROS).fill(1);
  for (let poro = 0; poro < CUANTOS_POROS; poro++) {
    const centroX = Math.floor(azar(poro * 4) * LADO_POROS),
      centroY = Math.floor(azar(poro * 4 + 1) * LADO_POROS),
      radio = 2 + azar(poro * 4 + 2) * 3.5,
      hondo = 0.25 + azar(poro * 4 + 3) * 0.5;
    for (let j = -6; j <= 6; j++)
      for (let i = -6; i <= 6; i++) {
        const lejos = Math.hypot(i, j) / radio,
          punto = ((centroY + j + LADO_POROS) % LADO_POROS) * LADO_POROS + ((centroX + i + LADO_POROS) % LADO_POROS);
        if (lejos < 1) alturas[punto] -= hondo * (1 - lejos * lejos);
      }
  }
  return alturas;
}

// los hilos pasan uno por arriba y uno por abajo
function alturaDeLaTrama() {
  const alturas = new Float32Array(LADO_TRAMA * LADO_TRAMA);
  for (let y = 0; y < LADO_TRAMA; y++)
    for (let x = 0; x < LADO_TRAMA; x++) {
      const pasaArriba = (Math.floor(x / HILO) + Math.floor(y / HILO)) % 2;
      alturas[y * LADO_TRAMA + x] = Math.abs(Math.sin(((pasaArriba ? x : y) / HILO) * Math.PI)) * 0.9;
    }
  return alturas;
}

export function creaDetalle(THREE) {
  return {
    poros: { value: creaRelieve(THREE, LADO_POROS, alturaDeLosPoros()) },
    trama: { value: creaRelieve(THREE, LADO_TRAMA, alturaDeLaTrama()) }
  };
}

// `casilla_`: el lugar dentro de la imagen de la cara o del cuerpo, de 0 a 1. Todas las caras usan el mismo molde
export const DETALLE_DATOS = `
uniform sampler2D poros, trama; vec3 poro_, poroFino_, hilo_; float tela_, ojo_;`;

export const DETALLE_ASPEREZA = `
	vec2 medida_ = vec2(textureSize(map, 0)), casilla_ = vMapUv * vec2(medida_.x / medida_.y, 1.);
	float enLaCara_ = esCabeza * step(casilla_.x, 1.), cuerpo_f = 1. - esCabeza;
	tela_ = cuerpo_f * (1. - esPiel_) * vZona.x;
	poro_ = texture2D(poros, casilla_ * mix(26., 11., esCabeza)).xyz;
	poroFino_ = texture2D(poros, casilla_ * mix(47., 25., esCabeza)).xyz;
	hilo_ = texture2D(trama, casilla_ * 46.).xyz;
	ojo_ = enLaCara_ * smoothstep(.054, .046, distance(casilla_, vec2(.262, .932)));
	vec2 aLosLabios_ = (casilla_ - vec2(.5, .405)) / vec2(.05, .022);
	float labios_ = enLaCara_ * smoothstep(1.2, .6, length(aLosLabios_));
	roughnessFactor += (.75 - poro_.z) * .2 * esPiel_ - .14 * labios_;
	roughnessFactor = mix(roughnessFactor, .07, ojo_);
	diffuseColor.rgb *= mix(1., .84 + .28 * hilo_.z, tela_);`;

export const DETALLE_RELIEVE = `
	mapN.xy += ((poro_.xy - .5) * .42 + (poroFino_.xy - .5) * .34) * esPiel_ * (1. - ojo_) + (hilo_.xy - .5) * .9 * tela_;`;

// la pelusa de la tela y el vello de la piel se encienden un poco en el contorno
export const DETALLE_CONTORNO = `
	float contorno_ = 1. - saturate(dot(normal, normalize(vViewPosition)));
	vec3 llega_ = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	reflectedLight.directDiffuse += llega_ * (vec3(.13, .06, .04) * esPiel_ * (1. - ojo_) * contorno_ * contorno_ + .45 * tela_ * pow(contorno_, 3.));`;

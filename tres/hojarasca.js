/* Economía Espejo en 3D · Lo que cae de los árboles y queda en el piso: las flores del jacarandá y del lapacho y las hojas del fresno.
   Una lámina vista de arriba dice cuánto cayó en cada lugar, y cada material del suelo dibuja encima los pétalos. */
import * as THREE from 'three';
import { lin } from './util.js';

// la parte del mapa que cubre la lámina, en metros, y cuántos puntos tiene cada metro
const DESDE_X = -335,
  DESDE_Z = -255,
  ANCHO = 500,
  FONDO = 430,
  PUNTOS_POR_METRO = 2;
// en qué meses cae algo, de qué especie y de qué color
const CAE = [
  { meses: [10, 11], especie: 'jacaranda', color: '#9d8cc4' },
  { meses: [7, 8], especie: 'lapacho', color: '#d98bb0' },
  { meses: [4, 5, 6], especie: 'fresno', color: '#b98a3a' }
];
const ALCANCE = 4.6; // hasta dónde caen, en metros, de un árbol de tamaño 1

export function creaHojarasca() {
  const lienzo = Object.assign(document.createElement('canvas'), { width: ANCHO * PUNTOS_POR_METRO, height: FONDO * PUNTOS_POR_METRO }),
    lamina = new THREE.CanvasTexture(lienzo);
  lamina.flipY = false;
  return {
    pincel: lienzo.getContext('2d', { willReadFrequently: true }),
    uniformes: { tCaidas: { value: lamina }, colorCaidas: { value: new THREE.Color() }, hayCaidas: { value: 0 } }
  };
}

export function reparteHojarasca(hojarasca, arboles, mes) {
  const { pincel, uniformes } = hojarasca,
    cae = CAE.find(({ meses }) => meses.includes(mes));
  uniformes.hayCaidas.value = cae ? 1 : 0;
  if (!cae) return;
  uniformes.colorCaidas.value.setRGB(...lin(cae.color));
  pincel.setTransform(1, 0, 0, 1, 0, 0);
  pincel.fillStyle = '#000';
  pincel.fillRect(0, 0, ANCHO * PUNTOS_POR_METRO, FONDO * PUNTOS_POR_METRO);
  pincel.setTransform(PUNTOS_POR_METRO, 0, 0, PUNTOS_POR_METRO, -DESDE_X * PUNTOS_POR_METRO, -DESDE_Z * PUNTOS_POR_METRO);
  for (const arbol of arboles) {
    if (arbol.k !== cae.especie) continue;
    const radio = ALCANCE * arbol.e * (0.85 + arbol.t * 0.4),
      mancha = pincel.createRadialGradient(arbol.x, arbol.z, 0, arbol.x, arbol.z, radio);
    mancha.addColorStop(0, 'rgba(255,255,255,.95)');
    mancha.addColorStop(0.6, 'rgba(255,255,255,.55)');
    mancha.addColorStop(1, 'rgba(255,255,255,0)');
    pincel.fillStyle = mancha;
    pincel.fillRect(arbol.x - radio, arbol.z - radio, radio * 2, radio * 2);
  }
  uniformes.tCaidas.value.needsUpdate = true;
}

export const CAIDAS_DECLARA = `
uniform sampler2D tCaidas;uniform vec3 colorCaidas;uniform float hayCaidas;
float dadoDeCaidas(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// una capa de pétalos: uno por casillero como mucho, corrido y girado al azar
float capaDeCaidas(vec2 lugar,float lado,float cuanto,float capa){
  lugar=mat2(cos(capa+.6),sin(capa+.6),-sin(capa+.6),cos(capa+.6))*lugar; // cada capa torcida a su manera: si no, se ven filas
  vec2 casillero=floor(lugar/lado),dentro=fract(lugar/lado)-.5;
  float suerte=dadoDeCaidas(casillero+capa),giro=suerte*40.;
  dentro-=(vec2(dadoDeCaidas(casillero+capa+7.),dadoDeCaidas(casillero+capa+19.))-.5)*.45;
  dentro=mat2(cos(giro),sin(giro),-sin(giro),cos(giro))*dentro;
  return step(suerte,cuanto)*(1.-smoothstep(.2,.3,length(dentro*vec2(1.,1.9))));
}
`;
// `lugar3` es la variable con el lugar en metros. Pinta sobre diffuseColor, solo en lo que mira para arriba. De lejos, donde un pétalo es menos que un punto de la pantalla, queda el color promedio
export const caidasEnElSuelo = (lugar3, distancia, junta = 1) => {
  const lugar = lugar3 + '.xz';
  return `
if(hayCaidas>.5){
  vec2 enLamina=(${lugar}-vec2(${DESDE_X}.,${DESDE_Z}.))/vec2(${ANCHO}.,${FONDO}.);
  float cuanto=texture2D(tCaidas,enLamina).r*${junta.toFixed(2)},miraArriba=abs(normalize(cross(dFdx(${lugar3}),dFdy(${lugar3}))).y);
  if(cuanto>.01&&miraArriba>.6&&enLamina.x>0.&&enLamina.x<1.&&enLamina.y>0.&&enLamina.y<1.){
    cuanto*=.25+1.5*smoothstep(.35,.7,texture2D(tR,${lugar}*.11).g); // se juntan en manchones
    float deLejos=smoothstep(7.,22.,${distancia}),
      petalos=max(capaDeCaidas(${lugar},.075,cuanto,0.),capaDeCaidas(${lugar}+.031,.052,cuanto*.7,53.)),
      tono=.7+.6*dadoDeCaidas(floor(${lugar}/.075));
    diffuseColor.rgb=mix(diffuseColor.rgb,colorCaidas*mix(tono,1.,deLejos),mix(petalos,min(.6,cuanto*.32),deLejos));
  }
}`;
};

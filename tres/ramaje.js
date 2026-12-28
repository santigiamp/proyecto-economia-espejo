/* Economía Espejo en 3D · Troncos y ramas: un solo cuerpo de corteza que se curva, se ensancha al pie y se afina hacia la punta. */
import * as THREE from 'three';

const METROS_DE_CORTEZA = 0.62; // cuánto tronco cubre la foto: con más, las placas quedan chicas y parece un poste liso
const ALTO_DE_RAICES = 0.34; // en metros: a esa altura el ensanche del pie ya se redujo a un tercio

const sumaEscalado = (punto, direccion, cuanto) => punto.map((valor, i) => valor + direccion[i] * cuanto);

// una curva que sale de un punto hacia donde apunta «rumbo» y termina en otro
export function curvaDeRama(desde, rumbo, hasta, cuantos) {
  const largo = Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1], hasta[2] - desde[2]),
    medio = sumaEscalado(desde, rumbo, largo * 0.45),
    puntos = [];
  for (let i = 0; i <= cuantos; i++) {
    const parte = i / cuantos,
      falta = 1 - parte;
    puntos.push(desde.map((valor, eje) => falta * falta * valor + 2 * falta * parte * medio[eje] + parte * parte * hasta[eje]));
  }
  return puntos;
}

export function rumboEntre(desde, hasta) {
  const rumbo = new THREE.Vector3(hasta[0] - desde[0], hasta[1] - desde[1], hasta[2] - desde[2]).normalize();
  return [rumbo.x, rumbo.y, rumbo.z];
}

// los dos ejes de cada anillo, llevados de uno al siguiente para que la corteza no se retuerza
function ejesDeAnillos(puntos) {
  const ejes = [];
  let costado = null;
  puntos.forEach((punto, i) => {
    const anterior = puntos[Math.max(0, i - 1)],
      siguiente = puntos[Math.min(puntos.length - 1, i + 1)],
      rumbo = new THREE.Vector3(...rumboEntre(anterior, siguiente));
    if (!costado) costado = new THREE.Vector3(Math.abs(rumbo.x) > 0.9 ? 0 : 1, 0, Math.abs(rumbo.x) > 0.9 ? 1 : 0);
    costado = costado.clone().addScaledVector(rumbo, -costado.dot(rumbo)).normalize();
    ejes.push([costado, rumbo.clone().cross(costado)]);
  });
  return ejes;
}

// la malla de un tallo. «corte(angulo, i)» da el radio de cada anillo y «tinte(angulo, i)», cuánta luz le llega
export function ponTallo(malla, puntos, caras, color, corte, tinte = () => 1) {
  const ejes = ejesDeAnillos(puntos),
    primero = malla.p.length / 3,
    vueltas = Math.max(1, Math.round((corte(0, puntos.length >> 1) * 6.283) / METROS_DE_CORTEZA)),
    metrosPorVuelta = (corte(0, puntos.length >> 1) * 6.283) / vueltas;
  let recorrido = 0;
  puntos.forEach((punto, i) => {
    if (i) recorrido += Math.hypot(...punto.map((valor, eje) => valor - puntos[i - 1][eje]));
    const [costado, otroCostado] = ejes[i];
    for (let j = 0; j <= caras; j++) {
      const angulo = ((j % caras) / caras) * 6.283185,
        radio = corte(angulo, i),
        luz = tinte(angulo, i),
        afuera = costado.clone().multiplyScalar(Math.cos(angulo)).addScaledVector(otroCostado, Math.sin(angulo));
      malla.v(
        punto[0] + afuera.x * radio,
        punto[1] + afuera.y * radio,
        punto[2] + afuera.z * radio,
        afuera.x,
        afuera.y,
        afuera.z,
        (j / caras) * vueltas,
        recorrido / metrosPorVuelta,
        color.map(valor => valor * luz)
      );
    }
  });
  const ancho = caras + 1;
  for (let i = 0; i < puntos.length - 1; i++)
    for (let j = 0; j < caras; j++) {
      const base = primero + i * ancho + j;
      malla.i.push(base, base + 1, base + ancho, base + 1, base + ancho + 1, base + ancho);
    }
  acomodaNormales(malla, primero, puntos.length, caras);
}

// las normales salen de la forma ya hecha: si fueran las de un caño, los surcos y las raíces no tomarían sombra
function acomodaNormales(malla, primero, anillos, caras) {
  const ancho = caras + 1,
    punto = (i, j) => new THREE.Vector3().fromArray(malla.p, (primero + i * ancho + ((j + caras) % caras)) * 3);
  for (let i = 0; i < anillos; i++)
    for (let j = 0; j <= caras; j++) {
      const alrededor = punto(i, j + 1).sub(punto(i, j - 1)),
        aLoLargo = punto(Math.min(anillos - 1, i + 1), j).sub(punto(Math.max(0, i - 1), j)),
        normal = alrededor.cross(aLoLargo).normalize();
      if (normal.lengthSq() > 0.5) normal.toArray(malla.n, (primero + i * ancho + j) * 3);
    }
}

// el tronco: raíces que se abren en el pie, surcos a lo largo y un cierre redondeado donde nacen las ramas
export function ponTronco(malla, puntos, forma) {
  const { caras, color, radioPie, radioCabeza, surcos, raices, giro } = forma,
    ultimo = puntos.length - 1,
    pie = i => Math.exp(-Math.max(0, puntos[i][1]) / ALTO_DE_RAICES),
    raiz = angulo => Math.pow(Math.max(0, Math.cos(angulo * raices + giro)), 1.4),
    surco = (angulo, i) => Math.cos(angulo * surcos + giro * 3 + i * 0.35) * 0.6 + Math.cos(angulo * 2 - giro + i * 0.5) * 0.4;
  ponTallo(
    malla,
    puntos,
    caras,
    color,
    (angulo, i) => {
      if (i === ultimo) return 0.004;
      const radio = radioPie + (radioCabeza - radioPie) * Math.pow(i / ultimo, 0.8);
      return radio * (1 + 0.09 * surco(angulo, i) + pie(i) * (0.22 + 0.85 * raiz(angulo)));
    },
    // la tierra que salpica la lluvia oscurece el pie, y el fondo de los surcos recibe menos luz
    (angulo, i) => (1 + 0.16 * surco(angulo, i)) * (1 - 0.34 * pie(i) * (1 - 0.6 * raiz(angulo)))
  );
}

// una rama que nace gruesa, con el cuello que la une al tronco, y se afina
export function ponRama(malla, puntos, radioDesde, radioHasta, caras, color) {
  const ultimo = puntos.length - 1;
  ponTallo(malla, puntos, caras, color, (angulo, i) => {
    const parte = i / ultimo;
    return (radioDesde + (radioHasta - radioDesde) * Math.sqrt(parte)) * (1 + 0.07 * Math.cos(angulo * 2 + i * 1.3));
  });
}

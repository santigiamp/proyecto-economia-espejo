/* Economía Espejo en 3D · Los movimientos grabados de personas: estar parado, hablar, escuchar y caminar.
   Cada cuadro dice cómo van el tronco, la cabeza y los brazos; las piernas las resuelve `gente.js`, para que los pies pisen donde corresponde.
   El archivo sale de modelos/hacer-movimientos.mjs. */
let grabado = null;

async function bajaMovimientos() {
  const respuesta = await fetch(new URL('./modelos/movimientos.bin', import.meta.url));
  if (!respuesta.ok) throw new Error('no se pudo bajar movimientos.bin: ' + respuesta.status);
  const bytes = await respuesta.arrayBuffer(),
    largo = new DataView(bytes).getUint32(0, true),
    indice = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, largo))),
    porCuadro = indice.palancas.length + indice.porBrazo * 2,
    valores = Float32Array.from(new Int8Array(bytes, 4 + largo), valor => valor / indice.escala);
  for (const clases of Object.values(indice.clips))
    for (const clip of Object.values(clases).flat()) clip.medio = calculaElMedio(valores, clip, porCuadro);
  return { ...indice, valores, porCuadro, cuadro: new Float32Array(porCuadro) };
}

// el cuadro promedio de una grabación: caminando despacio, el cuerpo se aparta menos de él
function calculaElMedio(valores, clip, porCuadro) {
  const medio = new Float32Array(porCuadro);
  for (let i = 0; i < clip.cuadros * porCuadro; i++) medio[i % porCuadro] += valores[clip.desde + i] / clip.cuadros;
  return medio;
}

let pedido = null;
export const pideMovimientos = () => (pedido ||= bajaMovimientos().then(leido => (grabado = leido)));

// si el archivo no llegó, hay un solo movimiento, de ocho segundos, que deja la pose como estaba
export const cuantosMovimientos = (sexo, clase) => (grabado ? grabado.clips[sexo][clase].length : 1);
export const duraMovimiento = (sexo, clase, cual) => (grabado ? grabado.clips[sexo][clase][cual].dura : 8);

/* Pone en `pose` un momento de una grabación. `avance` va de 0 a 1 y vuelve a empezar; `fuerza`, de 0 a 1, es cuánto se aparta del promedio.
   `abre` separa un poco más los brazos de quien es más ancho. */
export function copiaMovimiento(pose, { sexo, clase, cual = 0, avance, fuerza = 1, abre = 0 }) {
  if (!grabado) return;
  const { valores, porCuadro, cuadro, palancas, porBrazo } = grabado,
    clip = grabado.clips[sexo][clase][cual],
    punto = (avance - Math.floor(avance)) * clip.cuadros,
    este = Math.floor(punto) % clip.cuadros,
    parte = punto - Math.floor(punto),
    desdeEste = clip.desde + este * porCuadro,
    desdeOtro = clip.desde + ((este + 1) % clip.cuadros) * porCuadro;
  for (let i = 0; i < porCuadro; i++) {
    const valor = valores[desdeEste + i] * (1 - parte) + valores[desdeOtro + i] * parte;
    cuadro[i] = clip.medio[i] + (valor - clip.medio[i]) * fuerza;
  }
  palancas.forEach((palanca, i) => (pose[palanca] += cuadro[i]));
  for (const brazo of [0, 1]) pose.B[brazo] = leeBrazoGrabado(cuadro, palancas.length + brazo * porBrazo, abre);
}

// codo, antebrazo, pulgar y mano, de a tres números, y al final cuánto cierra la mano
function leeBrazoGrabado(cuadro, desde, abre) {
  const direccion = cual => [0, 1, 2].map(eje => cuadro[desde + cual * 3 + eje]),
    codo = direccion(0);
  codo[0] += abre;
  return { u: codo, a: direccion(1), p: direccion(2), d: direccion(3), c: cuadro[desde + 12] };
}

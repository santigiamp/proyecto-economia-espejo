/* Economía Espejo en 3D · Los movimientos grabados de personas: estar parado, hablar, escuchar y caminar.
   Cada cuadro dice cómo van el tronco, la cabeza y los brazos. Los de caminar dicen además cómo se levanta, avanza y pisa cada pie, y cuánto baja la cadera;
   `gente.js` decide dónde pisa cada uno, para que los pies no patinen.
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
    for (const [clase, clips] of Object.entries(clases))
      for (const clip of clips) {
        clip.porCuadro = porCuadro + (clase === 'camina' ? indice.porPie + 1 : 0);
        clip.medio = calculaElMedio(valores, clip);
      }
  return { ...indice, valores, porCuadro, cuadro: new Float32Array(porCuadro + indice.porPie + 1) };
}

// el cuadro promedio de una grabación: caminando despacio, el cuerpo se aparta menos de él
function calculaElMedio(valores, clip) {
  const { porCuadro } = clip,
    medio = new Float32Array(porCuadro);
  for (let i = 0; i < clip.cuadros * porCuadro; i++) medio[i % porCuadro] += valores[clip.desde + i] / clip.cuadros;
  return medio;
}

let pedido = null;
export const pideMovimientos = () => (pedido ||= bajaMovimientos().then(leido => (grabado = leido)));

// si el archivo no llegó, hay un solo movimiento, de ocho segundos, que deja la pose como estaba
export const cuantosMovimientos = (sexo, clase) => (grabado ? grabado.clips[sexo][clase].length : 1);
export const duraMovimiento = (sexo, clase, cual) => (grabado ? grabado.clips[sexo][clase][cual].dura : 8);

/* Pone en `pose` un momento de una grabación. `avance` va de 0 a 1 y vuelve a empezar; `fuerza`, de 0 a 1, es cuánto se aparta del promedio.
   `abre` separa un poco más los brazos de quien es más ancho. `paso`, en metros: la cadera baja menos si el paso es más corto que el grabado. */
export function copiaMovimiento(pose, { sexo, clase, cual = 0, avance, fuerza = 1, abre = 0, paso = 1 }) {
  if (!grabado) return;
  const { cuadro, palancas, porBrazo } = grabado,
    clip = grabado.clips[sexo][clase][cual];
  leeMomento(clip, avance, 0, clip.porCuadro);
  if (clase === 'camina') pose.baja += (cuadro[clip.porCuadro - 1] / 10) * Math.min(1, paso / clip.largo) ** 2;
  for (let i = 0; i < clip.porCuadro; i++) cuadro[i] = clip.medio[i] + (cuadro[i] - clip.medio[i]) * fuerza;
  palancas.forEach((palanca, i) => (pose[palanca] += cuadro[i]));
  for (const brazo of [0, 1]) pose.B[brazo] = leeBrazoGrabado(cuadro, palancas.length + brazo * porBrazo, abre);
}

// qué parte del paso pasa cada pie apoyado
export const cuantoApoya = (sexo, cual) => (grabado ? grabado.clips[sexo].camina[cual].apoyado : 0.6);

/* Cómo va un pie en ese momento de su paso, que empieza cuando apoya: `avanza`, de 0 donde despegó a 1 donde vuelve a apoyar; `alza`, metros que se separa
   del piso; `cabecea`, cuánto baja la punta. */
export function pisadaGrabada(sexo, cual, ciclo) {
  if (!grabado) {
    const vuelo = Math.max(0, (ciclo - 0.6) / 0.4),
      empuja = Math.max(0, (ciclo - 0.4) / 0.2);
    return { avanza: vuelo, alza: Math.sin(Math.PI * vuelo) * 0.05, cabecea: vuelo ? 0.7 - vuelo : empuja * 0.7 };
  }
  const clip = grabado.clips[sexo].camina[cual];
  leeMomento(clip, ciclo, grabado.porCuadro, grabado.porPie);
  const [avanza, alza, cabecea] = grabado.cuadro;
  return { avanza, alza: alza / 10, cabecea };
}

// deja en `cuadro` una parte de la grabación, entre los dos cuadros más cercanos
function leeMomento(clip, avance, primero, cuantos) {
  const { valores, cuadro } = grabado,
    { porCuadro } = clip,
    punto = (avance - Math.floor(avance)) * clip.cuadros,
    este = Math.floor(punto) % clip.cuadros,
    parte = punto - Math.floor(punto),
    desdeEste = clip.desde + este * porCuadro,
    desdeOtro = clip.desde + ((este + 1) % clip.cuadros) * porCuadro;
  for (let i = 0; i < cuantos; i++) cuadro[i] = valores[desdeEste + primero + i] * (1 - parte) + valores[desdeOtro + primero + i] * parte;
}

// codo, antebrazo, pulgar y mano, de a tres números, y al final cuánto cierra la mano
function leeBrazoGrabado(cuadro, desde, abre) {
  const direccion = cual => [0, 1, 2].map(eje => cuadro[desde + cual * 3 + eje]),
    codo = direccion(0);
  codo[0] += abre;
  return { u: codo, a: direccion(1), p: direccion(2), d: direccion(3), c: cuadro[desde + 12] };
}

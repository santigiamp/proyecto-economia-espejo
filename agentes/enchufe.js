/* Economía Espejo · Dónde se enchufa la IA. Acá están el pueblo que se juega y sus copias, y lo que la IA le avisa a quien la esté usando.
   Sin nada enchufado, la IA anda igual: pregunta, entiende y decide, y los avisos no le llegan a nadie. La pantalla enchufa lo suyo en pantalla/ia.js. */
'use strict';

const copiaDe = objeto => JSON.parse(JSON.stringify(objeto));
let A = null,
  B = null; // A: tu pueblo · B: el que siguió igual (null si todavía no cambiaste nada)
let paralelos = { antes: null, nunca: null },
  separados = { antes: null, nunca: null }; // los pueblos paralelos y el día en que se separó cada uno
const copia = W => {
  const copiaSinHistoria = copiaDe({ ...W, ev: [], tx: [], news: [], marks: [] });
  Motor.anotaCadaPago(copiaSinHistoria, false);
  return copiaSinHistoria;
};

const enchufesIA = {
  // avisos: algo que se muestra cambió, o hay algo corto para decir
  redibuja() {},
  avisa() {},
  // el tiempo: se frena mientras se piensa. Devuelve cómo volver a ponerlo en marcha
  frenaElTiempo: () => () => {},
  // todo cambio al pueblo pasa por acá. Quien lo enchufa puede guardar cómo venía todo. Devuelve false si no se pudo
  haceElCambio: (texto, donde, clave, hace) => {
    const logrado = hace();
    return logrado === false || logrado === 0 ? false : texto;
  },
  // de dónde salen las respuestas de la gente: de la IA, o de lo que ya contestó si se repite un experimento
  juntaRespuestas: (rotulo, quienes) => piensan(null, rotulo, quienes),
  anotaElDia() {},
  // cómo se prefiere preguntar: a cada persona aparte, o en grupos
  deAUna: () => false,
  // qué se le puede hacer a cada uno, con sus datos. Sin nada enchufado, solo lo que cada uno decide
  acciones: () => [],
  // el mapa: cómo se llama un lugar y si está
  nombreEnElMapa: () => '',
  estaEnElMapa: id => id === 'plaza' || !!A.a[id],
  // lo que se entendió de lo escrito, para mostrarlo antes de hacerlo
  leySancionada() {},
  entendioLugar() {},
  entendioPrueba() {},
  hizoLoPedido() {}
};
const enchufaIA = loSuyo => Object.assign(enchufesIA, loSuyo);

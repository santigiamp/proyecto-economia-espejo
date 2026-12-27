/* Economía Espejo · corre aparte, sin trabar el juego: repite el mismo cambio en varias copias del pueblo, con la misma gente y otra suerte.
   Recibe las dos fotos del momento del cambio (con y sin él) y devuelve los datos de cada mes de los dos mundos. */
importScripts(
  ...[
    'motor/datos',
    'motor/supuestos',
    'motor/preguntas',
    'motor/base',
    'motor/leyes',
    'motor/cuentas',
    'motor/pagos',
    'motor/comunidad',
    'motor/servicios',
    'motor/personas',
    'motor/pasajes',
    'motor/compras',
    'motor/rutina',
    'motor/hecho',
    'motor/trabajo',
    'motor/empresas',
    'motor/viviendas',
    'motor/barrio',
    'motor/propiedad',
    'motor/bolsa',
    'motor/ciencia',
    'motor/exterior',
    'motor/seguros',
    'motor/multitudes',
    'motor/mundo',
    'motor/dia',
    'motor/mes',
    'motor/libre',
    'motor/catalogo',
    'motor/piezas/basicas',
    'motor/piezas/capacidad',
    'motor/piezas/pierde',
    'motor/piezas/tiene',
    'motor/piezas/tecnica',
    'motor/cosas',
    'motor/poblacion',
    'motor/locales',
    'motor/criterio',
    'motor/ordenes',
    'motor/golpes',
    'motor/partida',
    'motor/cambios',
    'motor/libreta',
    'clima/clima',
    'vida/ficha',
    'vida/vinculos',
    'vida/fe',
    'vida/salud',
    'vida/crecer',
    'vida/viajes',
    'vida/horarios',
    'vida/enterarse',
    'vida/percances',
    'vida/fiestas',
    'vida/proyectos',
    'vida/decisiones',
    'vida/gasto-propio',
    'vida/ratos',
    'vida/sucesos',
    'vida/situaciones',
    'vida/enchufa'
  ].map(x => `../${x}.js`)
);
let copiasPedidas = [],
  fin = 0,
  andando = false,
  claves = [],
  mesDelCambio = 0;
const rastro = (conCambio, sinCambio) => {
  if (!conCambio.ac || !sinCambio.ac) return null;
  const huella = Motor.huella(conCambio, sinCambio),
    tocados = {};
  for (const id in huella) if (huella[id].z > 0.01) tocados[id] = [Math.round(huella[id].di), Math.round(huella[id].dd), huella[id].z];
  return tocados;
}; // a quién le cambió en esta copia
const lee = W => W.hist.filter(h => h.m > mesDelCambio).map(h => Object.fromEntries(['m', ...claves].map(k => [k, h[k]])));
onmessage = evento => {
  const pedido = evento.data;
  if (pedido.mu) {
    ponFecha(pedido.T.find(Boolean).ep);
    mesDelCambio = pedido.m0;
    claves = pedido.claves;
    for (const [i, suerte] of pedido.mu) {
      const mundo = structuredClone(pedido.T[i]);
      if (suerte) Motor.cambiaLaSuerte(mundo, suerte * 7919);
      while (mundo.day < pedido.hasta) {
        Motor.pasaUnDia(mundo);
        Motor.olvidaLosPagos(mundo);
      }
      postMessage({ mu: { i, s: suerte, a: lee(mundo) } });
    }
    return;
  }
  if (pedido.con) {
    ponFecha(pedido.con.ep);
    claves = pedido.claves;
    mesDelCambio = pedido.m0;
    copiasPedidas = pedido.az.map(azar => {
      const [con, sin] = [pedido.con, pedido.sin].map(foto => {
        const copiado = structuredClone(foto);
        Motor.cambiaLaSuerte(copiado, azar);
        Motor.anotaCadaPago(copiado, false);
        return copiado;
      });
      return { az: azar, a: con, b: sin };
    });
  }
  fin = pedido.hasta;
  if (!andando) {
    andando = true;
    sigue();
  }
};
function sigue() {
  // de a tandas cortas, para poder escuchar si piden más días
  const z = copiasPedidas.find(z => z.a.day < fin);
  if (!z) {
    andando = false;
    return;
  }
  for (let i = 0; i < 10 && z.a.day < fin; i++)
    for (const mundo of [z.a, z.b]) {
      Motor.pasaUnDia(mundo);
      Motor.olvidaLosPagos(mundo);
    }
  if (z.a.day >= fin) postMessage({ az: z.az, dia: z.a.day, a: lee(z.a), b: lee(z.b), hu: rastro(z.a, z.b) });
  setTimeout(sigue);
}

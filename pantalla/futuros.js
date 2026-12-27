/* Economía Espejo · corre aparte, sin trabar el juego: repite el mismo cambio en varias copias del pueblo, con la misma gente y otra suerte.
   Recibe las dos fotos del momento del cambio (con y sin él) y devuelve los datos de cada mes de los dos mundos. */
importScripts(
  ...[
    'datos',
    'supuestos',
    'preguntas',
    'base',
    'leyes',
    'cuentas',
    'pagos',
    'comunidad',
    'servicios',
    'personas',
    'pasajes',
    'compras',
    'rutina',
    'hecho',
    'trabajo',
    'empresas',
    'viviendas',
    'barrio',
    'propiedad',
    'bolsa',
    'ciencia',
    'exterior',
    'seguros',
    'multitudes',
    'mundo',
    'dia',
    'mes',
    'libre',
    'catalogo',
    'piezas/basicas',
    'piezas/capacidad',
    'piezas/pierde',
    'piezas/tiene',
    'piezas/tecnica',
    'cosas',
    'poblacion',
    'locales',
    'criterio',
    'ordenes',
    'golpes',
    'partida',
    'cambios',
    'libreta',
    'clima',
    'ficha',
    'vinculos',
    'fe',
    'salud',
    'crecer',
    'viajes',
    'horarios',
    'enterarse',
    'percances',
    'fiestas',
    'proyectos',
    'decisiones',
    'gasto-propio',
    'ratos',
    'sucesos',
    'situaciones',
    'enchufa'
  ].map(x => `../motor/${x}.js`)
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

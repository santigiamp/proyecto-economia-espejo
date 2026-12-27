/* Economía Espejo · corre aparte, sin trabar el juego: repite el mismo cambio en varias copias del pueblo, con la misma gente y otra suerte.
   Recibe las dos fotos del momento del cambio (con y sin él) y devuelve los datos de cada mes de los dos mundos. */
importScripts(
  ...[
    'datos',
    'supuestos',
    'base',
    'leyes',
    'cuentas',
    'pagos',
    'comunidad',
    'servicios',
    'personas',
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
    'percances',
    'multitudes',
    'mundo',
    'fiestas',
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
    'ficha',
    'poblacion',
    'locales',
    'criterio',
    'ratos',
    'ordenes',
    'golpes',
    'partida'
  ].map(x => `../motor/${x}.js`)
);
let L = [],
  fin = 0,
  andando = false,
  claves = [],
  m0 = 0;
const rastro = (a, b) => {
  if (!a.ac || !b.ac) return null;
  const H = Motor.huella(a, b),
    o = {};
  for (const id in H) if (H[id].z > 0.01) o[id] = [Math.round(H[id].di), Math.round(H[id].dd), H[id].z];
  return o;
}; // a quién le cambió en esta copia
const lee = W => W.hist.filter(h => h.m > m0).map(h => Object.fromEntries(['m', ...claves].map(k => [k, h[k]])));
onmessage = e => {
  const d = e.data;
  if (d.mu) {
    ponFecha(d.T.find(Boolean).ep);
    m0 = d.m0;
    claves = d.claves;
    for (const [i, s] of d.mu) {
      const w = structuredClone(d.T[i]);
      if (s) w.az = s * 7919;
      while (w.day < d.hasta) {
        Motor.step(w);
        w.ev = [];
      }
      postMessage({ mu: { i, s, a: lee(w) } });
    }
    return;
  }
  if (d.con) {
    ponFecha(d.con.ep);
    claves = d.claves;
    m0 = d.m0;
    L = d.az.map(az => {
      const [a, b] = [d.con, d.sin].map(w => {
        const c = structuredClone(w);
        c.az = az;
        c.log = false;
        return c;
      });
      return { az, a, b };
    });
  }
  fin = d.hasta;
  if (!andando) {
    andando = true;
    sigue();
  }
};
function sigue() {
  // de a tandas cortas, para poder escuchar si piden más días
  const z = L.find(z => z.a.day < fin);
  if (!z) {
    andando = false;
    return;
  }
  for (let i = 0; i < 10 && z.a.day < fin; i++)
    for (const w of [z.a, z.b]) {
      Motor.step(w);
      w.ev = [];
    }
  if (z.a.day >= fin) postMessage({ az: z.az, dia: z.a.day, a: lee(z.a), b: lee(z.b), hu: rastro(z.a, z.b) });
  setTimeout(sigue);
}

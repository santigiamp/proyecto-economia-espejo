/* Economía Espejo · los números en vivo.
   Cada hora del pueblo se anota cómo está cada agente. El motor resuelve el día entero de una vez; acá se descuentan los pagos que todavía no se vieron en el mapa, para que el gráfico se mueva con cada uno. */
const ahora = () => (reloj === 99 ? A.day : A.day - 1 + Math.min(24, reloj) / 24); // el día 10 a las 12 es 9,5
const FUERA = concepto => Motor.EXO.has(concepto) || /Préstamo|Devolución entre|Dólares|dólares|FMI/.test(concepto);
const MUTA = { hogar: [0, 1, 2], empresa: [0, 1, 2, 5], gob: [0, 1, 2, 5], iglesia: [0, 1, 2] }; // cuáles cambian con cada pago: caja, lo que entró, lo que salió y la diferencia
// lo que es de todo el pueblo y se conoce sin esperar el cierre del mes
const GENTE = W => W.p.filter(p => p.t === 'activo');
const AHORA = {
  'Precio del dólar': W => W.tc,
  'Precio de una casa común': W => W.hp,
  'Casas nuevas y viejas': W => Motor.hogares(W).filter(h => !W.a[h].lot).length,
  'Agua en el embalse': W => W.luz.emb * 100,
  'Calidad del agua': W => W.agua.q * 100,
  'Gas en los tanques, en meses de uso': W => W.gnl.st / Math.max(1, W.gnl.d),
  'Tasa anual': W => W.r.tasa,
  'Cabezas de ganado del pueblo': W => W.herd.estan + W.herd.coop,
  'Kilo de asado en el súper': W => W.ps[Motor.PRODUCTOS_DEL_PUEBLO.findIndex(g => /Asado/.test(g.n))],
  'Precio de un lote': W => W.land.p,
  'Personas enfermas': W => W.p.filter(p => p.sick).length,
  'Esperando turno': W => W.p.filter(p => p.tx && !p.tx.at && p.tx.w).length,
  'Autos en el pueblo': W => Motor.hogaresHabitados(W).filter(h => W.a[h].dur.auto).length,
  Habitantes: W => W.p.length,
  'Hogares con computadora e internet': W => {
    const casas = Motor.hogaresHabitados(W);
    return (casas.filter(h => W.a[h].dur.compu && W.a[h].net).length / casas.length) * 100;
  },
  Desempleo: W => {
    const activos = GENTE(W);
    return (activos.filter(p => !p.job).length / Math.max(1, activos.length)) * 100;
  },
  'Dinero en cuentas': W => W.a.bn.deps + W.a.bs.deps,
  'Compra de un adulto en el súper': W => Motor.canastaBasica(W),
  'Avances en uso o en camino': W => Object.keys(W.sci.av).length,
  'Daños sin arreglar en casas y autos': W => Motor.sumaDe(Motor.hogaresHabitados(W).map(h => (W.a[h].da || 0) + (W.a[h].dc || 0)))
};
function vector(W, id, hora = reloj) {
  // la libreta de un agente a esta hora
  const libreta = Motor.libreta(W, id);
  if (!libreta) return null;
  const mutan = MUTA[W.a[id].k];
  if (!mutan || !W.evh || hora > 23.99) return libreta;
  let i = 0,
    salio = 0,
    neto = 0;
  for (const pago of W.evh) {
    if (pago.h <= hora || (pago.f !== id && pago.t !== id) || pago.f === pago.t) continue;
    const x = FUERA(pago.k) ? 0 : pago.x;
    if (pago.t === id) {
      i += x;
      neto += pago.x;
    } else {
      salio += x;
      neto -= pago.x;
    }
  }
  libreta[0] -= neto;
  libreta[1] = Math.max(0, libreta[1] - i);
  libreta[2] = Math.max(0, libreta[2] - salio);
  if (mutan[3]) libreta[5] = libreta[1] - libreta[2];
  return libreta;
}
const pulso = W => {
  const agentes = {},
    sueldos = {},
    pueblo = {};
  for (const id in W.a) {
    const libreta = vector(W, id);
    if (libreta) agentes[id] = libreta.map(x => Math.round(x * 10) / 10);
  }
  for (const persona of W.p) if (persona.age >= 18) sueldos[persona.id] = Math.round(persona.w);
  for (const clave in AHORA) pueblo[clave] = Math.round(AHORA[clave](W) * 100) / 100;
  return { t: ahora(), e: agentes, p: sueldos, g: pueblo };
};
const raleo = (lista, tope) => {
  while (lista.length > tope) {
    const corte = lista.length - Math.floor(tope / 3);
    lista = lista.filter((x, i) => i === 0 || i >= corte || i % 2 === 0);
  }
  return lista;
}; // lo viejo queda más espaciado
function graba(W) {
  if (!W) return;
  const z = pulso(W);
  W.viv = (W.viv || []).filter(x => x.t < z.t - 1e-6);
  W.viv.push(z);
  if (W.viv.length > 240) W.viv = raleo(W.viv, 200);
}
const enVivo = () => !B || interfaz.modo === 'libre' || interfaz.x.paso === 'vivo',
  inicio = () =>
    B && separados[interfaz.vs]
      ? separados[interfaz.vs].z === undefined
        ? separados[interfaz.vs].d
        : separados[interfaz.vs].z
      : A.v0 === undefined
        ? A.day
        : A.v0; // desde cuándo se dibuja: desde que se empezó a jugar o desde el cambio
const serieViva = (id, serie) => W => {
  const desde = inicio(),
    valorDe = z => (serie.g ? z.g[serie.g] : serie.p !== undefined ? z.p[serie.p] : (z.e[id] || [])[serie.i]),
    anotadas = (W.viv || []).filter(z => z.t >= desde - 1e-6).map(z => [z.t, valorDe(z)]),
    instante = ahora(),
    actual = serie.g
      ? AHORA[serie.g](W)
      : serie.p !== undefined
        ? (W.p.find(p => p.id === serie.p) || {}).w
        : (vector(W, id) || [])[serie.i],
    puntos = anotadas.filter(p => p[1] !== undefined && p[0] < instante - 1e-6);
  if (actual !== undefined) puntos.push([instante, actual]);
  return puntos;
};
let horaG = -1;
const late = () => {
  const hora = Math.floor(ahora() * 24);
  if (hora !== horaG) {
    horaG = hora;
    graba(A);
    if (B && B.day === A.day) graba(B);
  }
}; // una anotación por hora del pueblo

/* Economía Espejo · los números en vivo.
   Cada hora del pueblo se anota cómo está cada agente. El motor resuelve el día entero de una vez; acá se descuentan los pagos que todavía no se vieron en el mapa, para que el gráfico se mueva con cada uno. */
const ahora = () => (reloj === 99 ? A.day : A.day - 1 + Math.min(24, reloj) / 24); // el día 10 a las 12 es 9,5
const FUERA = k => Motor.EXO.has(k) || /Préstamo|Devolución entre|Dólares|dólares|FMI/.test(k);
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
  'Kilo de asado en el súper': W => W.ps[Motor.GOODS.findIndex(g => /Asado/.test(g.n))],
  'Precio de un lote': W => W.land.p,
  'Personas enfermas': W => W.p.filter(p => p.sick).length,
  'Esperando turno': W => W.p.filter(p => p.tx && !p.tx.at && p.tx.w).length,
  'Autos en el pueblo': W => Motor.hogaresHabitados(W).filter(h => W.a[h].dur.auto).length,
  Habitantes: W => W.p.length,
  'Hogares con computadora e internet': W => {
    const l = Motor.hogaresHabitados(W);
    return (l.filter(h => W.a[h].dur.compu && W.a[h].net).length / l.length) * 100;
  },
  Desempleo: W => {
    const l = GENTE(W);
    return (l.filter(p => !p.job).length / Math.max(1, l.length)) * 100;
  },
  'Dinero en cuentas': W => W.a.bn.deps + W.a.bs.deps,
  'Compra de un adulto en el súper': W => Motor.basic(W),
  'Avances en uso o en camino': W => Object.keys(W.sci.av).length,
  'Daños sin arreglar en casas y autos': W => Motor.sum(Motor.hogaresHabitados(W).map(h => (W.a[h].da || 0) + (W.a[h].dc || 0)))
};
function vector(W, id, h = reloj) {
  // la libreta de un agente a esta hora
  const v = Motor.libreta(W, id);
  if (!v) return null;
  const m = MUTA[W.a[id].k];
  if (!m || !W.evh || h > 23.99) return v;
  let i = 0,
    o = 0,
    c = 0;
  for (const e of W.evh) {
    if (e.h <= h || (e.f !== id && e.t !== id) || e.f === e.t) continue;
    const x = FUERA(e.k) ? 0 : e.x;
    if (e.t === id) {
      i += x;
      c += e.x;
    } else {
      o += x;
      c -= e.x;
    }
  }
  v[0] -= c;
  v[1] = Math.max(0, v[1] - i);
  v[2] = Math.max(0, v[2] - o);
  if (m[3]) v[5] = v[1] - v[2];
  return v;
}
const pulso = W => {
  const e = {},
    p = {},
    g = {};
  for (const id in W.a) {
    const v = vector(W, id);
    if (v) e[id] = v.map(x => Math.round(x * 10) / 10);
  }
  for (const q of W.p) if (q.age >= 18) p[q.id] = Math.round(q.w);
  for (const k in AHORA) g[k] = Math.round(AHORA[k](W) * 100) / 100;
  return { t: ahora(), e, p, g };
};
const raleo = (l, n) => {
  while (l.length > n) {
    const c = l.length - Math.floor(n / 3);
    l = l.filter((x, i) => i === 0 || i >= c || i % 2 === 0);
  }
  return l;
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
const serieViva = (id, l) => W => {
  const d = inicio(),
    f = z => (l.g ? z.g[l.g] : l.p !== undefined ? z.p[l.p] : (z.e[id] || [])[l.i]),
    a = (W.viv || []).filter(z => z.t >= d - 1e-6).map(z => [z.t, f(z)]),
    t = ahora(),
    v = l.g ? AHORA[l.g](W) : l.p !== undefined ? (W.p.find(p => p.id === l.p) || {}).w : (vector(W, id) || [])[l.i],
    r = a.filter(p => p[1] !== undefined && p[0] < t - 1e-6);
  if (v !== undefined) r.push([t, v]);
  return r;
};
let horaG = -1;
const late = () => {
  const h = Math.floor(ahora() * 24);
  if (h !== horaG) {
    horaG = h;
    graba(A);
    if (B && B.day === A.day) graba(B);
  }
}; // una anotación por hora del pueblo

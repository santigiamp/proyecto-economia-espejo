/* Economía Espejo · Utilidades: calendario, estaciones y azar reproducible (sale de semilla, día y clave). */
'use strict';

const plataAbreviada = x => {
  const v = x * PESO,
    a = Math.abs(v);
  return a >= 1e6
    ? (v / 1e6).toLocaleString('es-AR', { maximumFractionDigits: a < 1e7 ? 1 : 0 }) + ' M'
    : a >= 1e4
      ? Math.round(v / 1e3) + ' mil'
      : Math.round(v).toLocaleString('es-AR');
}; // plata en pesos, abreviada
const CASA = new WeakMap(); // quiénes viven en cada casa, para no recorrer a todo el pueblo cada vez. Se rehace si alguien nace, llega, se va o se muda
function deCasa(W, h) {
  let z = CASA.get(W.p);
  if (!z || z.n !== W.p.length) {
    z = { n: W.p.length, m: new Map() };
    for (const p of W.p) {
      const l = z.m.get(p.h);
      if (l) l.push(p);
      else z.m.set(p.h, [p]);
    }
    CASA.set(W.p, z);
  }
  return z.m.get(h) || [];
}
const mudo = W => CASA.delete(W.p); // alguien cambió de casa
const hogares = W => W.hh || HOGARES_INICIALES; // las casas que hay en este lugar
const hogaresHabitados = W => hogares(W).filter(h => W.a[h].np > 0); // hogares habitados
const dolaresGuardados = W => sum(hogares(W).map(h => W.a[h].usd || 0)); // dólares en manos de los hogares
const esNacional = W => W.border === 'pais';
// ───────── calendario: el día 1 es siempre el primero de un mes. Se empieza a jugar en el día de hoy, con el año anterior ya vivido, y cada pueblo recuerda su fecha en W.ep ─────────
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const EPO0 = Date.UTC(2027, 0, 1),
  DAY = 864e5,
  calMemo = new Map();
let EPOCH = EPO0,
  ANO0 = 2027,
  MES0 = 0;
function ponFecha(ms) {
  const t = new Date(Number.isFinite(ms) ? ms : EPO0);
  EPOCH = +t;
  ANO0 = t.getUTCFullYear();
  MES0 = t.getUTCMonth();
  calMemo.clear();
  if (typeof fieMemo !== 'undefined') {
    fieMemo.clear();
    ferM.clear();
  }
}
function arranque(hoy = new Date()) {
  // [desde cuándo hay que hacer andar el pueblo, qué día se empieza a jugar]: hoy, con un año entero vivido antes
  const f = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()),
    d = new Date(f - 365 * DAY),
    e = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  return [e, Math.round((f - e) / DAY) + 1];
}
const mesDe = n => {
  const k = MES0 + Math.floor(n) - 1;
  return { y: ANO0 + Math.floor(k / 12), m: ((k % 12) + 12) % 12 };
}; // de número de mes a mes y año
function easter(y) {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    g = Math.floor((8 * b + 13) / 25),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    n = h + l - 7 * m + 114;
  return Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}
function cal(day) {
  let c = calMemo.get(day);
  if (c) return c;
  const t = new Date(EPOCH + (day - 1) * DAY),
    y = t.getUTCFullYear(),
    m = t.getUTCMonth(),
    d = t.getUTCDate(),
    wd = t.getUTCDay(),
    ea = Math.round((t - easter(y)) / DAY);
  const rec = m < 2 || (m === 11 && d >= 20) ? 'Vacaciones de verano' : m === 6 && d >= 10 && d <= 23 ? 'Vacaciones de invierno' : '';
  c = {
    y,
    m,
    d,
    wd,
    ea,
    fer: '',
    rec,
    fin: wd === 0 || wd === 6,
    hab: wd > 0 && wd < 6,
    last: new Date(+t + DAY).getUTCDate() === 1,
    n: (y - ANO0) * 12 + m - MES0 + 1
  };
  if (calMemo.size > 4000) calMemo.clear();
  calMemo.set(day, c);
  return c;
}
const dayOf = iso => Math.round((Date.parse(iso + 'T00:00:00Z') - EPOCH) / DAY) + 1;
const ondaAnual = (m, peak) => Math.cos(((m - peak) / 6) * Math.PI); // 1 en el mes pico, -1 seis meses después
const SEAS = { 4: [2, 0.15], 5: [11, 0.15], 6: [0, 0.35], 7: [9, 0.2], 8: [6, 0.35], 9: [9, 0.1] }; // productos con temporada: [mes pico, cuánto varía]
const factorDeTemporada = (W, i, k = 1) => (SEAS[i] ? 1 + ((k * SEAS[i][1] * W.r.s_est) / 100) * ondaAnual(cal(W.day).m, SEAS[i][0]) : 1);
const GRAIN = [0.5, 0.5, 1.3, 2.4, 1.9, 0.7, 0.5, 0.4, 0.4, 0.5, 0.9, 2]; // cosecha gruesa en otoño, trigo en diciembre
const defaults = () => Object.fromEntries(LEVERS.map(l => [l.id, l.def]));

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sum = a => a.reduce((s, x) => s + x, 0);
function noise(W, key) {
  // ruido determinista en [-1,1]
  let h = W.seed ^ (W.az || 0) ^ Math.imul(W.day + 1, 2654435761); /* az: otra suerte para el mismo pueblo, con la misma gente */
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

const dice = (W, key) => (noise(W, key) + 1) / 2; // en [0,1]

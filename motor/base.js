/* Economía Espejo · Utilidades: calendario, estaciones y azar reproducible (sale de semilla, día y clave). */
'use strict';

const plataAbreviada = x => {
  const pesos = x * PESO,
    magnitud = Math.abs(pesos);
  return magnitud >= 1e6
    ? (pesos / 1e6).toLocaleString('es-AR', { maximumFractionDigits: magnitud < 1e7 ? 1 : 0 }) + ' M'
    : magnitud >= 1e4
      ? Math.round(pesos / 1e3) + ' mil'
      : Math.round(pesos).toLocaleString('es-AR');
}; // plata en pesos, abreviada
const CASA = new WeakMap(); // quiénes viven en cada casa, para no recorrer a todo el pueblo cada vez. Se rehace si alguien nace, llega, se va o se muda
function deCasa(W, casa) {
  let z = CASA.get(W.p);
  if (!z || z.n !== W.p.length) {
    z = { n: W.p.length, m: new Map() };
    for (const persona of W.p) {
      const habitantes = z.m.get(persona.h);
      if (habitantes) habitantes.push(persona);
      else z.m.set(persona.h, [persona]);
    }
    CASA.set(W.p, z);
  }
  return z.m.get(casa) || [];
}
const mudo = W => CASA.delete(W.p); // alguien cambió de casa
const hogares = W => W.hh || HOGARES_INICIALES; // las casas que hay en este lugar
const hogaresHabitados = W => hogares(W).filter(h => W.a[h].np > 0); // hogares habitados
const dolaresGuardados = W => sumaDe(hogares(W).map(h => W.a[h].usd || 0)); // dólares en manos de los hogares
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
function ponFecha(momento) {
  const fecha = new Date(Number.isFinite(momento) ? momento : EPO0);
  EPOCH = +fecha;
  ANO0 = fecha.getUTCFullYear();
  MES0 = fecha.getUTCMonth();
  calMemo.clear();
  preguntas.cambioElAlmanaque();
}
function arranque(hoy = new Date()) {
  // [desde cuándo hay que hacer andar el pueblo, qué día se empieza a jugar]: hoy, con un año entero vivido antes
  const hoyUTC = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()),
    anoAntes = new Date(hoyUTC - 365 * DAY),
    comienzo = Date.UTC(anoAntes.getUTCFullYear(), anoAntes.getUTCMonth(), 1);
  return [comienzo, Math.round((hoyUTC - comienzo) / DAY) + 1];
}
const mesDe = numero => {
  const corrido = MES0 + Math.floor(numero) - 1;
  return { y: ANO0 + Math.floor(corrido / 12), m: ((corrido % 12) + 12) % 12 };
}; // de número de mes a mes y año
function domingoDePascua(y) {
  const cicloLunar = y % 19,
    siglo = Math.floor(y / 100),
    anoDelSiglo = y % 100,
    bisiestos = Math.floor(siglo / 4),
    restoSiglo = siglo % 4,
    correccion = Math.floor((8 * siglo + 13) / 25),
    epacta = (19 * cicloLunar + siglo - bisiestos - correccion + 15) % 30,
    i = Math.floor(anoDelSiglo / 4),
    restoAno = anoDelSiglo % 4,
    hastaDomingo = (32 + 2 * restoSiglo + 2 * i - epacta - restoAno) % 7,
    ajuste = Math.floor((cicloLunar + 11 * epacta + 22 * hastaDomingo) / 451),
    mesYDia = epacta + hastaDomingo - 7 * ajuste + 114;
  return Date.UTC(y, Math.floor(mesYDia / 31) - 1, (mesYDia % 31) + 1);
}
function fechaDelDia(day) {
  let fecha = calMemo.get(day);
  if (fecha) return fecha;
  const instante = new Date(EPOCH + (day - 1) * DAY),
    y = instante.getUTCFullYear(),
    mes = instante.getUTCMonth(),
    diaDelMes = instante.getUTCDate(),
    diaSemana = instante.getUTCDay(),
    dePascua = Math.round((instante - domingoDePascua(y)) / DAY);
  const receso =
    mes < 2 || (mes === 11 && diaDelMes >= 20)
      ? 'Vacaciones de verano'
      : mes === 6 && diaDelMes >= 10 && diaDelMes <= 23
        ? 'Vacaciones de invierno'
        : '';
  fecha = {
    y,
    m: mes,
    d: diaDelMes,
    wd: diaSemana,
    ea: dePascua,
    fer: '',
    rec: receso,
    fin: diaSemana === 0 || diaSemana === 6,
    hab: diaSemana > 0 && diaSemana < 6,
    last: new Date(+instante + DAY).getUTCDate() === 1,
    n: (y - ANO0) * 12 + mes - MES0 + 1
  };
  if (calMemo.size > 4000) calMemo.clear();
  calMemo.set(day, fecha);
  return fecha;
}
const diaDeLaFecha = iso => Math.round((Date.parse(iso + 'T00:00:00Z') - EPOCH) / DAY) + 1;
const ondaAnual = (mes, peak) => Math.cos(((mes - peak) / 6) * Math.PI); // 1 en el mes pico, -1 seis meses después
const TEMPORADA_DE_PRODUCTO = { 4: [2, 0.15], 5: [11, 0.15], 6: [0, 0.35], 7: [9, 0.2], 8: [6, 0.35], 9: [9, 0.1] }; // productos con temporada: [mes pico, cuánto varía]
const factorDeTemporada = (W, i, intensidad = 1) =>
  TEMPORADA_DE_PRODUCTO[i]
    ? 1 + ((intensidad * TEMPORADA_DE_PRODUCTO[i][1] * W.r.s_est) / 100) * ondaAnual(fechaDelDia(W.day).m, TEMPORADA_DE_PRODUCTO[i][0])
    : 1;
const PRECIO_DEL_GRANO_POR_MES = [0.5, 0.5, 1.3, 2.4, 1.9, 0.7, 0.5, 0.4, 0.4, 0.5, 0.9, 2]; // cosecha gruesa en otoño, trigo en diciembre
const reglasIniciales = () => Object.fromEntries(LISTA_DE_PALANCAS.map(l => [l.id, l.def]));

const acotaEntre = (x, minimo, maximo) => Math.min(maximo, Math.max(minimo, x));
const sumaDe = lista => lista.reduce((s, x) => s + x, 0);
function azarFijo(W, clave) {
  // ruido determinista en [-1,1]
  let mezcla = W.seed ^ (W.az || 0) ^ Math.imul(W.day + 1, 2654435761); /* az: otra suerte para el mismo pueblo, con la misma gente */
  for (let i = 0; i < clave.length; i++) mezcla = Math.imul(mezcla ^ clave.charCodeAt(i), 16777619);
  mezcla ^= mezcla >>> 15;
  mezcla = Math.imul(mezcla, 2246822507);
  mezcla ^= mezcla >>> 13;
  return ((mezcla >>> 0) / 4294967295) * 2 - 1;
}

const tiraDado = (W, clave) => (azarFijo(W, clave) + 1) / 2; // en [0,1]
const fija = (W, clave) => {
  let huella = W.seed ^ 77;
  for (const letra of clave) huella = Math.imul(huella ^ letra.charCodeAt(0), 16777619);
  huella ^= huella >>> 15;
  huella = Math.imul(huella, 2246822507);
  return ((huella ^ (huella >>> 13)) >>> 0) / 4294967296;
}; // un rasgo de cada hogar que no cambia
const calW = (W, day) => {
  const fecha = fechaDelDia(day),
    fer = preguntas.esFeriado(W, day);
  return fer ? { ...fecha, fer, hab: false } : fecha;
}; // el almanaque con los feriados que rigen en ese pueblo
const habiles = (W, empresa) => (ABRE.has(rubro(empresa)) ? 1 : 1 - preguntas.feriadosDelMes(W) / 22); // un feriado en día de semana es un día menos de los veintidós que se trabajan
const azarDeLaClave = (semilla, clave) => {
  let mezcla = Math.imul((semilla | 0) + 77, 2654435761);
  for (let i = 0; i < clave.length; i++) mezcla = Math.imul(mezcla ^ clave.charCodeAt(i), 16777619);
  mezcla ^= mezcla >>> 15;
  mezcla = Math.imul(mezcla, 2246822507);
  mezcla ^= mezcla >>> 13;
  mezcla = Math.imul(mezcla, 3266489909);
  mezcla ^= mezcla >>> 16;
  return (mezcla >>> 0) / 4294967296;
}; // azar en [0,1): depende de la semilla y de la clave, nunca del día

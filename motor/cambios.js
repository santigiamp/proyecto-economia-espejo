/* Economía Espejo · Lo que se le puede cambiar al pueblo desde afuera y no tiene un lugar propio en otro archivo. Quien muestra el pueblo o le pregunta a la gente no escribe en él: llama a una función del motor. Lo que se anota solo para mostrarse está en motor/libreta.js. */
'use strict';

// ───── el punto de partida ─────
function valorDePartida(W, regla) {
  // con cuánto arrancó esa regla en este pueblo
  if (W.par && regla in W.par.r) return W.par.r[regla];
  const iniciales = reglasIniciales();
  if (W.border !== 'pais') {
    iniciales.tas = 3;
    iniciales.cop = W.border === 'provincia' ? 25 : 32;
  }
  return iniciales[regla];
}
function empiezaLaPartida(W, condiciones, partida) {
  // desde hoy se juega: de acá parten las reglas y lo que se compara
  W.v0 = W.day;
  W.viv = [];
  W.news = [];
  delete W.nohay; // lo que no se consiguió se cuenta desde que empieza la partida
  W.par = {
    k: partida,
    n: { ...condiciones },
    d0: W.day,
    e: situacion(W),
    r: JSON.parse(JSON.stringify(W.r)),
    ov: JSON.parse(JSON.stringify(W.ov))
  };
}
function vuelveALasReglasDePartida(W) {
  for (const ley of W.laws.slice()) derogaUnaLey(W, ley.id);
  W.r = W.par ? { ...reglasIniciales(), ...W.par.r } : reglasIniciales();
  W.fer = { ...FERIA0 };
  for (const regla of ['tas', 'cop']) W.r[regla] = valorDePartida(W, regla);
  W.ov = W.par ? JSON.parse(JSON.stringify(W.par.ov)) : {};
  W.aj = {};
  W.auto = [];
  if (W.pro.reg !== 'priv') cambiaElRegimen(W, 'priv', 0, 'antes');
}
const nombraLaFrontera = W => {
  W.a.ext.n = FRONTERAS[W.border][4];
};

const cambiaLaSuerte = (W, azar) => {
  W.az = azar; // de acá en más, otro azar: para saber qué fue casualidad
};

// ───── reglas y costumbres ─────
const cambiaElCongelamiento = W => {
  W.r.tope = W.r.tope ? 0 : 1; // congela los precios de góndola, o los suelta
};
const agregaReglaAutomatica = (W, regla) => W.auto.push(regla),
  sacaReglaAutomatica = (W, cual) => W.auto.splice(cual, 1);
function escribeLaCultura(W, texto) {
  if (texto) W.culx = texto;
  else delete W.culx;
}
const eligeQueInvestigar = (W, tema) => {
  W.sci.foco = tema;
};
const dejaElDolarAlBancoCentral = (W, hasta) => {
  W.a.bc.li = hasta; // hasta ese día lo maneja quien dirige el Banco Central, y no salta solo
};

// ───── las personas ─────
function curaA(persona) {
  persona.sick = 0;
  delete persona.tx;
}
function vuelveASuCanasta(W, persona) {
  delete persona.can;
  cambiaConsumoDe(W, persona, 0, null);
}

// ───── lo que se probó y lo que decidió la gente ─────
const olvidaElHecho = W => {
  delete W.he;
};
function anotaQueLoPensaron(W, personas) {
  // a quién se le preguntó hoy por el hecho: no se le vuelve a preguntar
  for (const persona of personas) W.he.v[persona.id].q = W.day;
}
const anotaRespuestaALaLey = (ley, respuesta) => {
  ley.res = respuesta; // cuántos contestaron, cuántos cambiaron algo y a cuántos se les preguntó
};
function anotaLoQueHizo(W, persona, hechas) {
  // completa la última decisión con lo que se llegó a hacer
  W.dic[0].z = hechas;
  if (persona && persona.dj) persona.dj[0].l = '';
}
Object.assign(Motor, {
  valorDePartida,
  empiezaLaPartida,
  vuelveALasReglasDePartida,
  nombraLaFrontera,
  cambiaLaSuerte,
  cambiaElCongelamiento,
  agregaReglaAutomatica,
  sacaReglaAutomatica,
  escribeLaCultura,
  eligeQueInvestigar,
  dejaElDolarAlBancoCentral,
  curaA,
  vuelveASuCanasta,
  olvidaElHecho,
  anotaQueLoPensaron,
  anotaRespuestaALaLey,
  anotaLoQueHizo
});

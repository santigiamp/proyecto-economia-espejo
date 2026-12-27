/* Economía Espejo · Lo que el motor pregunta y lo que avisa. El motor es solo la economía: no sabe qué es una enfermedad, una amistad, una fiesta ni una tormenta. Lo pregunta acá.
   Cada pregunta tiene su respuesta simple, la que vale si no hay nada enchufado: así la economía anda sola.
   Quien sabe la respuesta la enchufa con `enchufa`. Un aviso no contesta nada: es el momento del día o del mes en que lo enchufado hace lo suyo. */
'use strict';

const preguntas = {
  // ── ¿quién puede trabajar hoy? Todos los que tienen trabajo ──
  estaEnfermo: () => false,
  estaDeLicencia: () => false,
  estaDeVacaciones: () => false,
  estaDeViaje: () => false,
  dejoElPuesto() {},
  pasanLosReposos() {},
  // quiénes necesitan un turno esta semana, por orden, y adónde fue cada uno (nada, si no consiguió)
  esperanTurno: () => [],
  fueAlMedico() {},
  esperaTurno: () => false,
  sigueEsperandoTurno: () => false, // ya lo pidió por lo menos una semana y no lo consiguió
  estaEnTratamiento: () => false
};
const enchufa = loSuyo => Object.assign(preguntas, loSuyo);
const faltaConPermiso = persona => preguntas.estaEnfermo(persona) || preguntas.estaDeLicencia(persona); // no va, pero el puesto sigue siendo suyo
const vaATrabajar = persona => !faltaConPermiso(persona) && !preguntas.estaDeVacaciones(persona);

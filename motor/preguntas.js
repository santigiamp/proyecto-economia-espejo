/* Economía Espejo · Lo que el motor pregunta y lo que avisa. El motor es solo la economía: no sabe qué es una enfermedad, una amistad, una fiesta ni una tormenta. Lo pregunta acá.
   Cada pregunta tiene su respuesta simple, la que vale si no hay nada enchufado: así la economía anda sola.
   Quien sabe la respuesta la enchufa con `enchufa`. Un aviso no contesta nada: es el momento del día o del mes en que lo enchufado hace lo suyo. */
'use strict';

const familiaSencilla = (semilla, clave, { nv: nivel }) => {
  // una pareja con un hijo, sin nada propio más que el nombre
  const persona = (nombre, edad, esMujer, rol, padres) => ({ n: nombre + ' ' + clave, ap: 'Vecinos', edad, mu: esMujer, rol, pa: padres });
  const gente = [persona('Ana', 35, 1, 'a', []), persona('Juan', 37, 0, 'b', []), persona('Luz', 10, 1, 'hijo', [0, 1])];
  return { ap: 'Vecinos', nv: nivel, l: gente };
};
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
  estaEnTratamiento: () => false,

  // ── ¿qué quiere consumir esta casa? La canasta de siempre, según las edades ──
  comeDeMas: () => 1, // cuántas veces más grande es la compra de esta semana
  cambiaSuLista() {}, // corrige, en el lugar, cuánto pensaba llevar de cada producto
  gastosPropios: () => [], // lo que se le va cada mes por ser quienes son: [cuánto, a quién se le paga, con qué nombre]
  vioLaGondola() {},

  // ── ¿cuánto gasta y cuánto guarda? El promedio de todos ──
  gastaYGuarda: (W, cuenta) => [gastoComun(W, cuenta, 0), RIGE.usa / 100], // [parte de lo que entra, parte de lo guardado]
  cambiaSuGasto() {}, // lo pidió con sus palabras: se anota en `cambios`

  // ── ¿quién ayuda a esta casa si no llega? Nadie ──
  quienesAyudan: () => [], // [{ h: casa, kin: si son parientes }]
  cuantoDaDeMas: () => 1,
  cumpleSuPalabra: () => 1, // con cuántas ganas devuelve lo que le prestaron
  perdonaDeudas: () => 1,
  seTerminaLaAmistad() {},
  esDeLaParroquia: () => false,
  donaALaParroquia: () => 0,
  loConoceElSacerdote: () => false,
  pasaElMesEntreVecinos() {},

  // ── ¿a quién conoce quien busca trabajo? A nadie: se toma al que mejor cumple ──
  tieneUnConocidoAhi: () => false,
  seEnteraDeMas: () => 1, // de cuántas búsquedas se entera, en veces lo común
  quiereEntrarAhi: () => false,
  // cómo es cada uno al hablar de plata
  razonesDelTrato: () => [], // [puntos que suma o resta al sueldo, por qué]
  razonesDeQuienDirige: () => [], // cuánto suma o resta cada una a la chance de un aumento

  // ── ¿hoy se trabaja? De lunes a viernes ──
  esFeriado: () => '', // cómo se llama el feriado de ese día
  feriadosDelMes: () => 0, // cuántos días de trabajo se pierden
  feriadosDeSiempre: () => ({}),
  cuantosVisitan: () => 1, // cuántas veces más gente de afuera viene este mes
  hayMalTiempo: () => false, // si llueve tan fuerte que nadie sale a la calle
  haceCaer: () => false, // que caiga granizo, una helada, una sequía… Dice si se pudo
  cambioElAlmanaque() {}, // quien recuerda en qué fecha cae algo, lo olvida

  // ── la gente: sin nadie enchufado, la población queda quieta ──
  conQueGanasTrabaja: () => 1, // cuánto rinde hoy, en veces lo suyo
  familiaNueva: familiaSencilla,
  seCansaDeBuscar: () => false, // hace más de medio año que no consigue trabajo: ¿se va del pueblo?
  hayCasaPara() {}, // se terminó una casa y hay quien la espera
  llegoAlguien() {},
  empiezaElPueblo() {},
  completaLaGente() {}, // al abrir una partida guardada

  // ── avisos: el día y el mes ──
  correLaVoz() {},
  empiezaElDia() {},
  avanzanLosProyectos() {},
  // al cerrar el mes, en este orden
  creceLaGente() {},
  cambiaElClimaDelMes() {},
  seMudaLaGente() {}
};
const enchufa = loSuyo => Object.assign(preguntas, loSuyo);
const faltaConPermiso = persona => preguntas.estaEnfermo(persona) || preguntas.estaDeLicencia(persona); // no va, pero el puesto sigue siendo suyo
const vaATrabajar = persona => !faltaConPermiso(persona) && !preguntas.estaDeVacaciones(persona);

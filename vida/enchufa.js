/* Economía Espejo · La vida contesta lo que el motor pregunta (motor/preguntas.js) y hace lo suyo cuando el motor le avisa. */
'use strict';

enchufa({
  estaEnfermo: persona => !!persona.sick,
  estaDeLicencia: persona => !!persona.leave,
  estaDeVacaciones: persona => !!persona.vac,
  estaDeViaje: persona => !!persona.away,
  dejoElPuesto: persona => {
    persona.vac = 0;
  },
  pasanLosReposos,
  esperanTurno,
  fueAlMedico,
  esperaTurno: persona => !!persona.tx && !persona.tx.at,
  sigueEsperandoTurno: persona => !!persona.tx && !persona.tx.at && persona.tx.w > 0,
  estaEnTratamiento: persona => !!persona.tx && !!persona.tx.at,

  comeDeMas: mesa,
  cambiaSuLista: sinCarneEnCuaresma,
  gastosPropios: Ficha.tapa,
  vioLaGondola: enGondola,

  gastaYGuarda,
  cambiaSuGasto: cambiaSuCriterioDeGasto,

  quienesAyudan,
  cuantoDaDeMas: Ficha.mano,
  cumpleSuPalabra: Ficha.palabra,
  perdonaDeudas: Ficha.perdon,
  seTerminaLaAmistad,
  esDeLaParroquia: vaAMisa,
  donaALaParroquia: dona,
  loConoceElSacerdote: known,
  pasaElMesEntreVecinos: W => {
    cambianAmistades(W);
    seAcercan(W);
  },

  tieneUnConocidoAhi: conocidoEnLaEmpresa,
  seEnteraDeMas: Ficha.ganas,
  quiereEntrarAhi: busca,
  razonesDelTrato,
  razonesDeQuienDirige,

  esFeriado: feriadoDe,
  feriadosDelMes: perdidos,
  feriadosDeSiempre: () => FERIA0,
  cuantosVisitan: visitas,
  cambioElAlmanaque: olvidaEnQueFechaCaen,

  conQueGanasTrabaja: Ficha.brio,
  familiaNueva: Ficha.familia,
  seCansaDeBuscar,
  hayCasaPara: ocupanCasaNueva,
  llegoAlguien: Ficha.nueva,
  empiezaElPueblo: W => {
    for (const persona of W.p) if (persona.fi) persona.an = { v: 0, w: '', d: W.day };
    armaAmistades(W);
    Ficha.pon(W);
    nucleo(W);
  },
  completaLaGente: Ficha.pon,

  correLaVoz: hechoDia,
  empiezaElDia: (W, casas) => {
    if (fechaDelDia(W.day).d === 1) planeanVacaciones(W, casas);
    if (W.trips.length) salenDeViaje(W);
    fiestasDia(W, casas);
  },
  avanzanLosProyectos: proyectos,
  creceLaGente: W => {
    cumplenAños(W);
    saludDelMes(W);
    percancesDelMes(W);
  },
  seMudaLaGente: W => {
    estudian(W);
    mudanzasDelMes(W);
    Ficha.animos(W);
  }
});
// Lo que se usa desde afuera, con los mismos nombres de siempre
Object.assign(Motor, {
  ficha: Ficha,
  doceJustos,
  FIESTAS,
  FERIA0,
  fiestaDe,
  feriadoDe,
  feriado,
  cuandoEs,
  gana,
  festeja,
  deMisa,
  seVienen,
  limpiaGasto,
  MIRA,
  gastaP,
  RATOS,
  ratosDe,
  rigeHoy,
  tieneCri,
  deLaCasa,
  decidenP,
  caracter,
  opina,
  PLANES,
  chocaElAuto,
  leRobanElAuto,
  cambiaLaComunidadDe,
  known,
  vaAMisa,
  todosLosVinculos,
  quienesAyudan,
  conocidoEnLaEmpresa,
  ENFERMEDADES,
  plan,
  pasaEnLaVida,
  SITUACIONES,
  situacionArmada,
  recienVen,
  ACUENTA,
  horaSalida,
  curaA
});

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
  estaEnTratamiento: persona => !!persona.tx && !!persona.tx.at
});

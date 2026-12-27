/* Economía Espejo · La salud: enfermarse, accidentarse, tratarse y el riesgo de morir. Los turnos y lo que se cobra son del motor. */
'use strict';

function enfermaVecinos(W, { casas, personas, x }) {
  // en un grupo se enferma cerca de la mitad
  let enfermos = personas;
  if (personas.length > 1) {
    enfermos = personas.filter(p => azarFijo(W, 'e' + p.id) > 0);
    if (!enfermos.length) enfermos = [personas[0]];
  }
  enfermos.forEach(persona => {
    persona.sick = Math.max(Math.round(x * 30), persona.tx ? persona.sick : 0);
    persona.acc = 0;
  });
  anotaNovedad(
    W,
    casas[0],
    enfermos.length === 1 ? `${enfermos[0].n} se enfermó y no puede trabajar ni estudiar.` : `Se enfermaron ${enfermos.length} vecinos.`,
    'mal'
  );
}
function mandaATratarse(W, { casas, personas, x }) {
  // una persona, o la primera adulta del hogar elegido
  const persona = personas.length === 1 ? personas[0] : casas.length === 1 ? personas.find(p => p.age >= 18) : null;
  if (!persona || persona.tx) return false;
  persona.acc = 0;
  empiezaTratamiento(W, persona, undefined, x);
}
function muereOSeAccidenta(W, { tipo, personas }) {
  // de a una persona
  if (personas.length !== 1) return false;
  if (personas[0].fijo) return false;
  if (tipo === 'muerte') fallece(W, personas[0], '');
  else if (personas[0].job) accidenteDeTrabajo(W, personas[0], 0.6);
  else return false;
}
// ───────── vida, muerte y herencia ─────────
const riesgoDeMorir = (W, persona) => {
  // probabilidad mensual de morir: crece con la edad y empeora si está enfermo, si no completa su compra habitual y con un hospital flojo
  const cuenta = W.a[persona.h],
    chance =
      FIJO.mBas *
      Math.exp(FIJO.mEda * persona.age) *
      (persona.tx ? (persona.tx.at ? 4 : 9) : persona.sick ? 3 : 1) *
      (cuenta.cov < 0.7 ? 1.5 : 1) *
      (cuenta.prep ? 0.75 : 1) *
      (1.5 - 0.5 * W.hosp);
  return Math.min(0.5, ((chance / 12) * W.r.env * W.r.s_mor) / 100);
};
function accidenteDeTrabajo(W, persona, gravedad) {
  // gravedad: 0 fatal … 1 leve
  const empresa = W.a[persona.job];
  empresa.accs = (empresa.accs || 0) + 1;
  if (persona.fijo) gravedad = Math.max(gravedad, 0.5);
  if (gravedad < 0.05) {
    indemnizaPorAccidente(W, persona, 10);
    fallece(W, persona, `en un accidente de trabajo en ${empresa.n}`);
  } else if (gravedad < 0.16) {
    indemnizaPorAccidente(W, persona, 6);
    anotaNovedad(
      W,
      persona.job,
      `${persona.n} ${persona.ap} tuvo un accidente grave en ${empresa.n} y no va a poder volver a trabajar.`,
      'mal'
    );
    persona.t = 'jubilado';
    dejaElPuesto(W, persona, 'Pensión por incapacidad');
    persona.sick = 60;
    persona.acc = 1;
  } else {
    indemnizaPorAccidente(W, persona, 1);
    persona.sick = 30 + Math.round(gravedad * 110);
    persona.acc = 1;
    anotaNovedad(W, persona.job, `${persona.n} ${persona.ap} tuvo un accidente de trabajo en ${empresa.n}.`, 'mal');
    if (gravedad < 0.4) empiezaTratamiento(W, persona, 1);
  }
}
// Enfermedades que no se curan solas: [nombre, semanas de tratamiento]
const ENFERMEDADES = [
  ['una neumonía', 2],
  ['una operación', 3],
  ['un problema del corazón', 6],
  ['un tratamiento oncológico', 14]
];
function empiezaTratamiento(W, persona, enfermedad, semanas) {
  const i = enfermedad === undefined ? Math.min(3, Math.floor(tiraDado(W, 'mal' + persona.id) * (persona.age > 50 ? 4 : 3))) : enfermedad;
  persona.tx = { k: i, n: semanas || ENFERMEDADES[i][1], w: 0, at: null };
  persona.sick = Math.max(persona.sick || 0, persona.tx.n * 7 + 10);
  anotaNovedad(W, persona.h, `${persona.n} ${persona.ap} necesita atención por ${ENFERMEDADES[i][0]}.`, 'mal');
}
function saludDelMes(W) {
  // enfermedades, accidentes, muertes y nacimientos del mes
  midenElHospitalYLaEscuela(W);
  for (const persona of W.p.slice()) {
    const cuenta = W.a[persona.h],
      riesgo = GASTO_EN_SEGURIDAD[persona.job];
    if (
      riesgo &&
      !persona.sick &&
      !persona.leave &&
      tiraDado(W, 'acc' + persona.id) <
        (((riesgo * (1.6 - (1.2 * reglaPara(W, 'segu', persona.job)) / 100)) / Math.sqrt(W.infra)) * W.r.s_acc) / 100
    ) {
      accidenteDeTrabajo(W, persona, tiraDado(W, 'sev' + persona.id));
      continue;
    }
    if (
      !persona.sick &&
      tiraDado(W, 'enf' + persona.id) <
        ((FIJO.enf *
          (persona.age > 60 ? 2.5 : 1) *
          (cuenta.cov < 0.7 ? 1.7 : 1) *
          sano(W) *
          (W.a[persona.h].sin ? FIJO.vClo : 1) *
          W.r.s_enf) /
          100) *
          (1 + ((0.5 * W.r.s_est) / 100) * ondaAnual(fechaDelDia(W.day).m, 6))
    ) {
      persona.sick = Math.round((20 + 60 * tiraDado(W, 'dura' + persona.id)) * (cuenta.prep ? 0.6 : 1.4 - 0.4 * W.hosp));
      persona.acc = 0;
      if (tiraDado(W, 'trt' + persona.id) < W.r.s_trt / 100) empiezaTratamiento(W, persona);
    }
    if (tiraDado(W, 'fin' + persona.id) < riesgoDeMorir(W, persona)) fallece(W, persona, persona.sick ? 'después de una enfermedad' : '');
  }
  for (const casa of hogaresHabitados(W)) {
    const pareja = deCasa(W, casa).filter(p => p.par !== undefined && p.age >= 20 && p.age <= 41);
    if (
      pareja.length === 2 &&
      mujer(pareja[0]) !== mujer(pareja[1]) &&
      deCasa(W, casa).filter(p => p.t === 'menor').length < 3 &&
      tiraDado(W, 'nace' + casa) < Math.min(0.6, (((0.1 / 12) * W.r.env * W.r.s_nac) / 100) * (1 + reglaPara(W, 'expe', casa) / 150))
    ) {
      const bebe = nacimiento(W, casa, pareja.find(mujer));
      anotaNovedad(W, casa, `Nació ${bebe.n} en ${W.a[casa].n}.`, 'bien');
    }
  }
}

// ───── las personas ─────
function curaA(persona) {
  persona.sick = 0;
  delete persona.tx;
}

// ───── el tratamiento y el reposo ─────
const esperanTurno = W => W.p.filter(p => p.tx && !p.away).sort((x, y) => y.tx.w - x.tx.w); // primero, quien más esperó
function fueAlMedico(W, persona, lugar) {
  // una semana de tratamiento si lo atendieron; si no, espera sin mejorar
  const tratamiento = persona.tx,
    estaba = tratamiento.at;
  tratamiento.at = lugar;
  if (!lugar) {
    tratamiento.w++;
    if (tratamiento.w === 1 || estaba)
      anotaNovedad(W, persona.h, `${persona.n} ${persona.ap} no consiguió turno para su tratamiento y sigue esperando.`, 'mal');
  } else if ((tratamiento.n -= 1 + 0.7 * avanceTecnico(W, 'trata')) <= 0) {
    delete persona.tx;
    persona.sick = 10;
    anotaNovedad(
      W,
      persona.h,
      `${persona.n} ${persona.ap} terminó su tratamiento ${lugar === PAPEL.hospital ? 'en el hospital' : 'en la clínica'}.`,
      'bien'
    );
    return;
  }
  persona.sick = Math.max(persona.sick, Math.ceil(tratamiento.n) * 7 + 10);
}
function pasanLosReposos(W) {
  for (const persona of W.p) {
    if (persona.sick && !--persona.sick) anotaNovedad(W, persona.h, `${persona.n} se recuperó.`, 'bien');
    if (persona.leave) persona.leave--;
  }
}
function fallece(W, persona, motivo) {
  if (persona.fijo) return;
  Ficha.pierde(W, persona);
  const pareja = W.p.find(q => q.id === persona.par);
  if (pareja && pareja.job) pareja.leave = Math.max(pareja.leave || 0, 10);
  cierraUnaVida(W, persona, motivo);
}

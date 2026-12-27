/* Economía Espejo · Choques, robos y roturas: qué le pasa a cada uno. Los seguros y los arreglos son del motor. */
'use strict';

function chocaElAuto(W, casa, gravedad) {
  // gravedad: 0 un raspón … 1 destrucción total
  const cuenta = W.a[casa];
  if (!autoAnda(cuenta)) return false;
  const valor = precioDelDurable(W, 'auto'),
    seguro = seguroDelAuto(W, cuenta),
    conAuto = hogaresHabitados(W).filter(g => g !== casa && autoAnda(W.a[g])),
    otra =
      conAuto.length && tiraDado(W, 'choca' + casa) < 0.55
        ? conAuto[Math.floor(tiraDado(W, 'conq' + casa) * conAuto.length * 0.999)]
        : null;
  let texto = `${cuenta.n} chocó ${otra ? 'con el auto de ' + W.a[otra].n : 'en la calle'}`;
  if (gravedad > 0.95) {
    const x = precioDeUsado(W, cuenta) / 0.75;
    delete cuenta.dur.auto;
    cuenta.da = 0;
    if (seguro === 2) pagaElSeguro(W, casa, x, 'Destrucción total');
    texto += ' y el auto quedó destruido';
  } else danaAuto(W, casa, valor * (0.05 + 0.45 * gravedad * gravedad), 1);
  if (otra) {
    const x = valor * (0.04 + 0.3 * gravedad * gravedad);
    danaAuto(W, otra, x);
    if (seguro) pagaElSeguro(W, otra, x, 'Daño a terceros');
    else pagaA(W, casa, otra, reunePlata(W, casa, x), 'Daños del choque');
  }
  if (gravedad > 0.7) {
    const adultos = deCasa(W, casa).filter(p => p.age >= 18 && !p.away),
      persona = adultos[Math.floor(tiraDado(W, 'mane' + casa) * adultos.length * 0.999)];
    if (persona) {
      persona.sick = Math.round(20 + 90 * gravedad);
      persona.acc = 1;
      if (gravedad > 0.8) empiezaTratamiento(W, persona, 1);
      texto += `; ${persona.n} quedó con heridas`;
    }
  }
  anotaNovedad(
    W,
    casa,
    texto + (seguro === 2 ? '. Tenía todo riesgo.' : seguro ? '. Tenía seguro contra terceros.' : '. No tenía seguro.'),
    'mal'
  );
  return true;
}
function leRobanElAuto(W, casa) {
  const cuenta = W.a[casa];
  if (!cuenta.dur.auto) return false;
  const x = precioDeUsado(W, cuenta) / 0.75,
    seguro = seguroDelAuto(W, cuenta);
  delete cuenta.dur.auto;
  cuenta.da = 0;
  if (seguro === 2) pagaElSeguro(W, casa, x, 'Robo del auto');
  anotaNovedad(
    W,
    casa,
    `Le robaron el auto a ${cuenta.n}${seguro === 2 ? '; lo cubre el seguro' : ' y no lo cubre ningún seguro'}.`,
    'mal'
  );
  return true;
}
function percancesDelMes(W) {
  // percances del mes
  const policias = W.p.filter(
    persona => persona.job === 'gob' && place(persona) === PAPEL.comisaria && !persona.sick && !persona.leave && !persona.vac
  ).length;
  for (const casa of hogaresHabitados(W)) {
    const cuenta = W.a[casa];
    if (autoAnda(cuenta) && tiraDado(W, 'cho' + casa) < ((0.014 / Math.sqrt(W.infra)) * W.r.s_cho) / 100)
      chocaElAuto(W, casa, tiraDado(W, 'gol' + casa));
    if (cuenta.dur.auto && tiraDado(W, 'rob' + casa) < (0.0035 * (policias ? 1 / Math.sqrt(policias) : 2.2) * W.r.s_rob) / 100)
      leRobanElAuto(W, casa);
    if (tiraDado(W, 'inc' + casa) < (0.004 * W.r.s_sin) / 100) {
      const x = costoDeObra(W) * (0.008 + 0.07 * Math.pow(tiraDado(W, 'gra' + casa), 2));
      danaCasa(W, casa, x);
      anotaNovedad(
        W,
        casa,
        `${tiraDado(W, 'cual' + casa) < 0.5 ? 'Hubo un principio de incendio' : 'Se rompió un caño'} en la casa de ${cuenta.s || cuenta.n}: arreglarla cuesta $${plataAbreviada(Math.round(x))}.`,
        'mal'
      );
    }
    if (autoAnda(cuenta) && cuenta.cov < 0.92 && cuenta.dep < 0.15 * (cuenta.fijo || 400)) vendeAuto(W, casa);
  }
  for (const empresa of firmas(W))
    if (!W.a[empresa].shut && tiraDado(W, 'inf' + empresa) < (0.008 * W.r.s_sin) / 100) {
      const x = W.a[empresa].costM * (0.05 + 0.3 * Math.pow(tiraDado(W, 'grf' + empresa), 2));
      danaEmpresa(W, empresa, x, 'Incendio o rotura');
      anotaNovedad(W, empresa, `Un incendio dañó ${W.a[empresa].n}: arreglar cuesta $${plataAbreviada(Math.round(x))}.`, 'mal');
    }
  if (W.r.cli) {
    const sorteo = tiraDado(W, 'cielo');
    if (sorteo < W.r.cli / 12) cambiaElClima(W, SKY0[Math.floor(tiraDado(W, 'tipo') * 3.999)]);
  }
}

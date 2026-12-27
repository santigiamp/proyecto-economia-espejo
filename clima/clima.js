/* Economía Espejo · El clima: qué cae, a quién le toca y si se puede salir a la calle. */
'use strict';

// ───────── clima ─────────
const CLIMAS = {
    granizo: ['Granizo', 'Rompe cultivos, techos y autos'],
    helada: ['Helada', 'Quema verdura y fruta, y hay que calefaccionar más'],
    inundacion: ['Inundación', 'Crece el río: casas de la costa, calles, puerto y animales'],
    tormenta: ['Tormenta fuerte', 'Vuela techos, corta internet y daña calles'],
    sequia: ['Sequía', 'El campo rinde 60% menos durante 3 meses']
  },
  SKY0 = ['granizo', 'helada', 'inundacion', 'tormenta'],
  SHORE = ['h30', 'h31', 'h32', 'h41', 'h20', 'h21', 'h22', 'h29', 'h39', 'h40'];
function pierdeCosechas(W, clima, lote, unLote, informe) {
  const lotesDe = id => QUIEN_TRABAJA_EL_LOTE.filter(e => e === id).length,
    golpe = CLIMA[clima];
  for (const cultivo in golpe) {
    if (unLote && QUIEN_TRABAJA_EL_LOTE[lote] !== cultivo) continue;
    const parte = golpe[cultivo] * (unLote ? 1.6 / Math.max(1, lotesDe(cultivo)) : 1);
    informe.campo += pierdeLaCosecha(W, cultivo, parte, CLIMAS[clima][0].toLowerCase());
  }
}
const RIESGO_POR_CLIMA = {
  // [chance de dañar la casa, daño fijo, daño al azar (partes de la obra), chance de dañar el auto, daño al azar (parte del auto)]
  granizo: [0.35, 0.005, 0.012, 0.55, 0.1],
  helada: [0, 0, 0, 0, 0],
  inundacion: [0.6, 0.025, 0.05, 0.3, 0.2],
  tormenta: [0.3, 0.005, 0.02, 0.2, 0.12]
};
function danaCasasYAutos(W, clima, informe) {
  const riesgo = RIESGO_POR_CLIMA[clima];
  for (const casa of hogaresHabitados(W)) {
    if (clima === 'inundacion' && !SHORE.includes(casa)) continue;
    if (tiraDado(W, 'techo' + casa) < riesgo[0])
      informe.casas += danaCasa(W, casa, costoDeObra(W) * (riesgo[1] + riesgo[2] * tiraDado(W, 'cu' + casa)));
    if (tiraDado(W, 'chapa' + casa) < riesgo[3])
      informe.autos += danaAuto(W, casa, precioDelDurable(W, 'auto') * (0.03 + riesgo[4] * tiraDado(W, 'ch' + casa)), 1);
  }
}
function danaElPueblo(W, clima, informe) {
  // lo que rompe cada clima además de casas y autos
  if (clima === 'inundacion') {
    W.luz.emb = Math.min(1, W.luz.emb + 0.3);
    W.agua.suc = Math.max(W.agua.suc, 21);
    informe.emp += danaEmpresa(W, 'agua', W.a.agua.costM * 0.2, 'Inundación');
    W.infra *= 0.92;
    for (const empresa of INUNDA) informe.emp += danaEmpresa(W, empresa, W.a[empresa].costM * 0.18, 'Inundación');
    for (const empresa of DELCAMPO) W.herd[empresa] *= 0.94;
  }
  if (clima === 'tormenta') {
    W.luz.lin = Math.max(W.luz.lin, 10);
    W.infra *= 0.97;
    informe.emp += danaEmpresa(W, PAPEL.telefonia, W.a[PAPEL.telefonia].costM * 0.25, 'Tormenta');
    for (const casa of hogaresHabitados(W)) if (tiraDado(W, 'red' + casa) < 0.5) W.a[casa].net = false;
  }
  if (clima === 'granizo') for (const empresa of GRANIZA) informe.emp += danaEmpresa(W, empresa, W.a[empresa].costM * 0.05, 'Granizo');
  if (clima === 'helada') W.shock.helada = 25;
}
function cambiaElClima(W, clima, lote) {
  // lote: solo ese lote del campo
  if (!CLIMAS[clima]) return false;
  const unLote = lote !== undefined && lote !== null && clima !== 'inundacion' && clima !== 'tormenta',
    informe = { d: W.day, k: clima, one: unLote, lot: lote, campo: 0, casas: 0, autos: 0, emp: 0, cub: 0 },
    pagadoAntes = W.a[PAPEL.seguros].sq || 0;
  if (clima === 'sequia') {
    empiezaUnaSequia(W);
    W.sky = informe;
    return true;
  }
  pierdeCosechas(W, clima, lote, unLote, informe);
  if (!unLote) {
    danaCasasYAutos(W, clima, informe);
    danaElPueblo(W, clima, informe);
  }
  informe.cub = (W.a[PAPEL.seguros].sq || 0) - pagadoAntes;
  W.sky = informe;
  anotaNovedad(
    W,
    PAPEL.cooperativa,
    `${CLIMAS[clima][0]}${unLote ? ' sobre el lote ' + (lote + 1) : ' en todo el pueblo'}: pérdidas por $${plataAbreviada(Math.round(informe.campo + informe.casas + informe.autos + informe.emp))}.`,
    'mal'
  );
  return true;
}
const malTiempo = W => {
  const cielo = W.sky;
  return (
    !!cielo &&
    !cielo.one &&
    cielo.k !== 'sequia' &&
    cielo.k !== 'helada' &&
    W.day - cielo.d <= (cielo.k === 'inundacion' ? 2 : 1) &&
    W.day >= cielo.d
  );
}; // ese día y el siguiente nadie sale a hacer mandados
function cambiaElClimaDelMes(W) {
  if (tiraDado(W, 'cielo') < W.r.cli / 12) cambiaElClima(W, SKY0[Math.floor(tiraDado(W, 'tipo') * 3.999)]);
}
// ───── lo que contesta y lo que se usa desde afuera ─────
Object.assign(SACUDIDAS, {
  granizo: ['Granizo', CLIMAS.granizo[1], W => cambiaElClima(W, 'granizo')],
  helada: ['Helada', CLIMAS.helada[1], W => cambiaElClima(W, 'helada')],
  inundacion: ['Inundación', CLIMAS.inundacion[1], W => cambiaElClima(W, 'inundacion')],
  tormenta: ['Tormenta fuerte', CLIMAS.tormenta[1], W => cambiaElClima(W, 'tormenta')]
});
enchufa({ hayMalTiempo: malTiempo, haceCaer: cambiaElClima, cambiaElClimaDelMes });
Object.assign(Motor, { cambiaElClima, CLIMAS, malTiempo });

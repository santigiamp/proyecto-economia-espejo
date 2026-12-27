/* Economía Espejo · Autos, seguros, siniestros y clima. */
'use strict';

// ───────── autos, seguros y siniestros ─────────
const fija = (W, clave) => {
  let huella = W.seed ^ 77;
  for (const letra of clave) huella = Math.imul(huella ^ letra.charCodeAt(0), 16777619);
  huella ^= huella >>> 15;
  huella = Math.imul(huella, 2246822507);
  return ((huella ^ (huella >>> 13)) >>> 0) / 4294967296;
}; // un rasgo de cada hogar que no cambia
const autoAnda = cuenta => !!cuenta.dur.auto && !(cuenta.da > 1); // tiene auto y anda
const COVER = ['Sin seguro', 'Contra terceros', 'Todo riesgo'];
function seguroDelAuto(W, cuenta) {
  // qué seguro lleva el auto: lo que se eligió a mano, o lo que decide según su bolsillo y el control
  if (!cuenta.dur.auto || !hay(W, PAPEL.seguros)) return 0;
  if (cuenta.cb !== undefined && cuenta.cb !== null) return cuenta.cb;
  const sorteo = fija(W, 'seg' + cuenta.id),
    gastoFijo = cuenta.fijo || 400;
  return cuenta.dep > gastoFijo * (2.2 + 2.6 * sorteo)
    ? 2
    : sorteo * 100 < W.r.sob || (cuenta.dep > gastoFijo && cuenta.cov > 0.95)
      ? 1
      : 0;
}
const tarifa = W => ((W.px[PAPEL.seguros] * W.r.tar) / 100) * (W.a[PAPEL.seguros].tar || 1);
const carQ = (W, cuenta) => (W.a[PAPEL.seguros].shut ? 0 : [0, 12, 28][seguroDelAuto(W, cuenta)] * tarifa(W));
const homeS = (W, cuenta) =>
  hay(W, PAPEL.seguros) &&
  (cuenta.ch !== undefined && cuenta.ch !== null
    ? !!cuenta.ch
    : cuenta.prop === cuenta.id &&
      !!cuenta.np &&
      !cuenta.lot &&
      (cuenta.hipo > 1 || cuenta.dep > (cuenta.fijo || 400) * (1.4 + 2 * fija(W, 'cas' + cuenta.id))));
const homeQ = (W, cuenta) => (W.a[PAPEL.seguros].shut || !homeS(W, cuenta) ? 0 : 8 * (KAS[cuenta.niv] || 1) * tarifa(W));
function pagaElSeguro(W, id, x, motivo) {
  // paga lo que puede; lo que no llega a cubrir queda en espera
  const A = W.a[PAPEL.seguros];
  if (A.shut || !(x > 0.5)) return 0;
  const reaseguro = pagaA(W, 'ext', PAPEL.seguros, (x * W.r.rea) / 100, 'Reaseguro cobrado');
  W.exp += reaseguro;
  const y = pagaA(W, PAPEL.seguros, id, reunePlata(W, PAPEL.seguros, x), 'Siniestro pagado', motivo);
  A.sq = (A.sq || 0) + y - reaseguro;
  if (y < x - 1) {
    if (!W.pend.length)
      anotaNovedad(
        W,
        PAPEL.seguros,
        'A la Aseguradora no le alcanza la plata para pagar todos los siniestros: quedan reclamos en espera.',
        'mal'
      );
    W.pend.push({ h: id, x: x - y, w: motivo });
  }
  return y;
}
const cobraPatente = (W, casa) => {
  const cuenta = W.a[casa];
  if (cuenta.dur.auto) pagaA(W, casa, 'gob', Math.min(reglaPara(W, 'pat', casa) * W.gIdx, cuenta.dep * 0.2), 'Patente del auto');
};
function aseguraEmpresas(W) {
  // devuelve lo que entró en primas
  const A = W.a[PAPEL.seguros];
  let primas = 0;
  for (const empresa of [...firmas(W), ...BANKS]) {
    const cuenta = W.a[empresa];
    if (cuenta.shut || empresa === PAPEL.seguros) continue;
    cuenta.asg = !tieneCuentaPropia(cuenta) || cuenta.dep > cuenta.costM * 0.15;
    if (!cuenta.asg) continue;
    const x =
        (((0.0045 + (FALLAS_DE_MAS[empresa] || 0)) * (tieneCuentaPropia(cuenta) ? cuenta.costM : 6000) +
          0.02 * sumaDe(empleadosDe(W, empresa).map(p => p.w))) *
          (W.a[PAPEL.seguros].tar || 1) *
          W.r.tar) /
        100,
      y = pagaA(W, empresa, PAPEL.seguros, tieneCuentaPropia(cuenta) ? Math.min(x, cuenta.dep * 0.2) : x, 'Seguros de la empresa');
    A.iva += (y * W.r.iva) / (100 + W.r.iva);
    primas += y;
  }
  return primas;
}
function aseguraHogares(W, primas) {
  // suma sobre lo que ya entró de las empresas y devuelve el total
  for (const casa of hogaresHabitados(W)) {
    const cuenta = W.a[casa],
      x = poliza(W, cuenta);
    if (x) primas += vendeAlHogar(W, casa, PAPEL.seguros, Math.min(x, cuenta.dep * 0.3), 'Seguros del hogar y del auto');
    cobraPatente(W, casa);
  }
  return primas;
}
function ajustaTarifa(W, primas) {
  // cubre sus gastos, el promedio de siniestros y repone reservas
  const A = W.a[PAPEL.seguros];
  const gastos = 1.35 * sumaDe(empleadosDe(W, PAPEL.seguros).map(p => p.w)) + A.sm * 0.06,
    suba =
      ((1.15 * gastos) / 0.85 / Math.max(1, primas / (1 + W.r.iva / 100))) *
      acotaEntre(1 + 0.04 * (4 - (A.dep - A.iva) / Math.max(1, gastos)), 0.85, 1.3);
  A.tar = acotaEntre((A.tar || 1) * (1 + 0.12 * acotaEntre(suba - 1, -0.4, 1)), 0.6, 3);
}
function paganReclamosEnEspera(W) {
  const A = W.a[PAPEL.seguros];
  while (W.pend.length && A.dep > A.costM) {
    const reclamo = W.pend[0],
      y = W.a[reclamo.h].shut
        ? reclamo.x
        : pagaA(W, PAPEL.seguros, reclamo.h, Math.min(reclamo.x, A.dep - A.costM), 'Siniestro pagado', reclamo.w);
    reclamo.x -= y;
    if (reclamo.x > 1) break;
    W.pend.shift();
  }
}
function cobraSeguros(W) {
  // el día del vencimiento de las pólizas
  const A = W.a[PAPEL.seguros];
  if (A.shut) {
    // sin aseguradora no hay pólizas, pero la patente se paga igual
    for (const casa of hogaresHabitados(W)) cobraPatente(W, casa);
    return;
  }
  const primas = aseguraHogares(W, aseguraEmpresas(W));
  A.pq = (A.pq || 0) * 0.94 + primas;
  A.sm = (A.sm || 0) * 0.94 + (A.sq || 0);
  A.sqm = (A.sqm || 0) * 0.6 + 0.4 * (A.sq || 0);
  A.sq = 0;
  const reasegurado = pagaA(
    W,
    PAPEL.seguros,
    'ext',
    dolaresDisponibles(W, Math.min(((primas * W.r.rea) / 100) * 0.8, A.dep)),
    'Reaseguro pagado'
  );
  W.imp += reasegurado;
  ajustaTarifa(W, primas);
  paganReclamosEnEspera(W);
}
function pagaArreglos(W) {
  // arreglos pendientes: cada uno paga lo que puede
  for (const casa of hogaresHabitados(W)) {
    const cuenta = W.a[casa];
    for (const [campo, concepto] of [
      ['da', 'Arreglo del auto'],
      ['dc', 'Arreglo de la casa dañada']
    ]) {
      if (!(cuenta[campo] > 1)) {
        cuenta[campo] = 0;
        continue;
      }
      if (campo === 'da' && !cuenta.dur.auto) {
        cuenta.da = 0;
        continue;
      }
      const pagador = campo === 'dc' && cuenta.prop !== casa && cuenta.prop ? cuenta.prop : casa,
        cuentaPagadora = W.a[pagador],
        x =
          pagador === 'gob'
            ? cuenta[campo]
            : cuentaPagadora.shut
              ? 0
              : Math.min(cuenta[campo], Math.max(0, cuentaPagadora.dep - 0.25 * (cuentaPagadora.fijo || cuentaPagadora.costM || 400))),
        arregla = campo === 'da' ? PAPEL.taller : constructoraElegida(W, casa);
      if (W.a[arregla].shut) continue;
      cuenta[campo] -=
        pagador === 'gob'
          ? pagaElEstado(W, arregla, x, concepto, cuenta.n)
          : (y => {
              W.cons += y;
              W.a[arregla].iva += (y * W.r.iva) / (100 + W.r.iva);
              return y;
            })(pagaA(W, pagador, arregla, x, concepto, cuenta.n));
    }
  }
}
function danaAuto(W, casa, x, propio) {
  const cuenta = W.a[casa];
  if (!cuenta.dur.auto) return 0;
  cuenta.da = (cuenta.da || 0) + x;
  if (propio && seguroDelAuto(W, cuenta) === 2) pagaElSeguro(W, casa, x * 0.92, 'Auto de ' + cuenta.n);
  return x;
} // la franquicia queda a cargo del dueño
function danaCasa(W, casa, x) {
  const cuenta = W.a[casa];
  if (cuenta.lot) return 0;
  cuenta.dc = (cuenta.dc || 0) + x;
  if (homeS(W, cuenta)) pagaElSeguro(W, casa, x * 0.92, 'Casa de ' + cuenta.n);
  return x;
}
function danaEmpresa(W, empresa, x, motivo) {
  const cuenta = W.a[empresa];
  if (cuenta.shut) return 0;
  if (cuenta.asg !== false && empresa !== PAPEL.seguros) pagaElSeguro(W, empresa, x * 0.85, motivo || cuenta.n);
  const y = pagaA(W, empresa, ganadorDeLaObra(W), reunePlata(W, empresa, x), 'Arreglos por daños', motivo);
  cuenta.maq = Math.max(0.6, cuenta.maq * (1 - (0.5 * (x - y)) / Math.max(1, cuenta.costM)));
  return x;
}
const precioDeUsado = (W, cuenta) =>
  ((precioDelDurable(W, 'auto') * 0.75 * (cuenta.dur.auto || 0)) / DURABLES.auto[2]) * (cuenta.da > 1 ? 0.6 : 1);
function vendeAuto(W, casa) {
  // a otro hogar del pueblo que no tenga y pueda pagarlo al contado
  const cuenta = W.a[casa],
    precio = precioDeUsado(W, cuenta);
  if (!cuenta.dur.auto) return false;
  const compradores = hogaresHabitados(W)
    .filter(
      otra =>
        otra !== casa &&
        !W.a[otra].dur.auto &&
        W.a[otra].dep > precio + (W.a[otra].fijo || 400) * 0.8 &&
        deCasa(W, otra).some(q => q.age >= 18 && q.age < 80)
    )
    .sort((x, y) => W.a[y].dep - W.a[x].dep);
  if (!compradores.length) return false;
  const compradora = compradores[0];
  pagaA(W, compradora, casa, precio, 'Venta de un auto usado');
  Object.assign(W.a[compradora].dur, { auto: cuenta.dur.auto });
  W.a[compradora].da = cuenta.da || 0;
  delete cuenta.dur.auto;
  cuenta.da = 0;
  cuenta.cb = null;
  anotaNovedad(W, casa, `${cuenta.n} le vendió el auto usado a ${W.a[compradora].n}.`, 'regla');
  return true;
}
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
    const x = golpe[cultivo] * (unLote ? 1.6 / Math.max(1, lotesDe(cultivo)) : 1),
      perdida = x * W.yl[cultivo] * (W.a[cultivo].rev || 0) * 1.6;
    W.yl[cultivo] *= 1 - x;
    informe.campo += perdida;
    if (W.a[cultivo].asg !== false) pagaElSeguro(W, cultivo, perdida * 0.6, 'Cosecha perdida por ' + CLIMAS[clima][0].toLowerCase());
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
    W.shock.sequia = 90;
    anotaNovedad(W, PAPEL.cooperativa, 'Sequía: el campo rinde 60% menos por tres meses.', 'mal');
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

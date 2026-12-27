/* Economía Espejo · De quién es cada cosa y quién decide en cada empresa. */
'use strict';

// ───────── propiedad: de quién son las empresas, los bancos, la tierra y las casas ─────────
const REG = {
  priv: ['Propiedad privada', 'Empresas, bancos, tierra y casas pueden tener dueños particulares.'],
  estado: [
    'Medios de producción del Estado',
    'Empresas, bancos, tierra y casas en alquiler son del Estado. La casa donde uno vive, el auto y los ahorros siguen siendo privados.'
  ],
  trab: [
    'Medios de producción de quienes trabajan',
    'Cada empresa y cada banco es de quienes trabajan ahí, en partes iguales. La tierra es de quien la trabaja y la casa, de quien la habita.'
  ],
  nada: [
    'Sin propiedad privada',
    'Todo es del Estado, también las casas. Nadie paga alquiler, no se compra ni se vende, y nada se hereda. Cada hogar conserva su plata para consumir.'
  ]
};
const EXI = 'Indemnización por expropiación';
function partesDeQuienesTrabajan(W, empresa) {
  const trabajan = empleadosDe(W, empresa).filter(p => p.h),
    partes = {};
  for (const persona of trabajan) partes[persona.h] = (partes[persona.h] || 0) + 1 / trabajan.length;
  return trabajan.length ? partes : { gob: 1 };
} // partes iguales entre quienes trabajan hoy
function pagaIndemnizacion(W, dueño, x) {
  return !(x > 0) || dueño === 'gob' ? 0 : pagaElEstado(W, dueño, dueño === 'ext' ? dolaresDisponibles(W, x) : x, EXI);
}
function expropiaUna(W, empresa, destino, porciento) {
  // pasa una empresa o un banco al Estado o a quienes trabajan ahí, y paga pc% de lo que vale
  const dueños = W.own[empresa],
    cuenta = W.a[empresa];
  if (!dueños || cuenta.shut) return 0;
  if (destino === 'trab' ? W.pro.wk[empresa] : (dueños.gob || 0) > 0.999 && !W.pro.wk[empresa]) return 0;
  const valor = valorDeEmpresa(W, empresa);
  let perdido = 0;
  for (const dueño in dueños)
    if (dueño !== 'gob' && !W.pro.wk[empresa]) {
      const suParte = valor * dueños[dueño];
      perdido += suParte - pagaIndemnizacion(W, dueño, (suParte * porciento) / 100);
    }
  if (destino === 'trab') {
    W.pro.wk[empresa] = 1;
    W.own[empresa] = partesDeQuienesTrabajan(W, empresa);
  } else {
    delete W.pro.wk[empresa];
    W.own[empresa] = { gob: 1 };
  }
  if (W.bol.on[empresa]) {
    delete W.bol.on[empresa];
    delete W.bol.p[empresa];
  }
  armaElDirectorio(W, empresa);
  return Math.max(0.01, perdido / Math.max(1, valor));
}
const sumaMiedoAExpropiacion = (W, x) => {
  W.pro.exr = Math.min(1, W.pro.exr + x);
};
function expropiaEmpresa(W, empresa, destino, porciento) {
  const nombre = W.a[empresa] && W.a[empresa].n,
    x = W.pro.reg === 'priv' ? expropiaUna(W, empresa, destino, porciento) : 0;
  if (!x) return false;
  sumaMiedoAExpropiacion(W, 0.35 * x);
  anotaNovedad(
    W,
    empresa,
    `${nombre} pasó a ${destino === 'trab' ? 'quienes trabajan ahí' : 'manos del Estado'}${porciento > 0 ? `. Los dueños cobraron ${porciento}% de lo que vale` : ', sin pago a sus dueños'}.`,
    'regla'
  );
  return true;
}
function expropiaLote(W, lote, destino, porciento) {
  const dueño = W.land.o[lote],
    nuevoDueño = destino === 'trab' ? lotes0(W)[lote] : 'gob';
  if (W.pro.reg !== 'priv' || dueño === nuevoDueño) return false;
  const y = pagaIndemnizacion(W, dueño, (W.land.p * porciento) / 100);
  W.land.o[lote] = nuevoDueño;
  if (dueño !== 'gob') sumaMiedoAExpropiacion(W, 0.12 * (1 - y / Math.max(1, W.land.p)));
  anotaNovedad(W, nuevoDueño, `El lote ${lote + 1} pasó de ${W.a[dueño].n} a ${W.a[nuevoDueño].n}.`, 'regla');
  return true;
}
function expropiaCasa(W, casa, destino, porciento) {
  const cuenta = W.a[casa],
    dueño = cuenta.prop;
  if (!cuenta.np || dueño === casa || (dueño === 'gob' && destino === 'gob') || W.pro.reg !== 'priv') return false;
  const valor = valorDeCasa(W, casa),
    y = pagaIndemnizacion(W, dueño, (valor * porciento) / 100);
  if (destino === 'trab') {
    cuenta.prop = casa;
    cuenta.alq = null;
    cuenta.owe = 0;
  } else {
    cuenta.prop = cuenta.alq = 'gob';
  }
  if (dueño !== 'gob') sumaMiedoAExpropiacion(W, 0.08 * (1 - y / valor));
  anotaNovedad(
    W,
    casa,
    `La casa de ${cuenta.n} pasó de ${W.a[dueño].n} a ${destino === 'trab' ? 'quienes viven ahí' : 'manos del Estado'}.`,
    'regla'
  );
  return true;
}
function privatizaEmpresa(W, empresa) {
  // vende la parte del Estado a quien pueda pagarla
  const dueños = W.own[empresa],
    delEstado = dueños && dueños.gob;
  if (!(delEstado > 0.005) || W.pro.reg !== 'priv' || W.a[empresa].shut) return false;
  const precio = valorDeEmpresa(W, empresa),
    y = colocaAcciones(W, empresa, delEstado, precio, (b, x) => pagaA(W, b, 'gob', x, 'Venta de empresas del Estado', W.a[empresa].n));
  if (y < 0.005) return false;
  dueños.gob -= y;
  if (dueños.gob < 0.001) delete dueños.gob;
  emparejaPartes(W, empresa);
  armaElDirectorio(W, empresa);
  anotaNovedad(W, empresa, `El Estado vendió ${Math.round(y * 100)}% de ${W.a[empresa].n}.`, 'regla');
  return true;
}
function liberaLasAcciones(W, empresa) {
  if (!W.pro.wk[empresa] || W.pro.reg !== 'priv') return false;
  delete W.pro.wk[empresa];
  anotaNovedad(W, empresa, `${W.a[empresa].n} vuelve a tener acciones que se pueden vender: quedan para quienes trabajan hoy.`, 'regla');
  return true;
}
const casasTerminadas = W => hogares(W).filter(h => h !== 'h19' && !W.a[h].obr && !W.a[h].lot); // casas terminadas para vivir
function guardaRepartoDeAntes(W) {
  // para poder volver: de quién era cada cosa antes de sacar la propiedad privada
  const propiedad = W.pro;
  propiedad.pre = JSON.parse(
    JSON.stringify({
      own: W.own,
      land: W.land.o,
      on: W.bol.on,
      wk: propiedad.wk,
      prop: Object.fromEntries(hogares(W).map(h => [h, W.a[h].prop]))
    })
  );
}
const puedeSerDueño = (W, dueño) => W.a[dueño] && (W.a[dueño].k !== 'hogar' || W.a[dueño].np);
function reparteATodos(W, empresas) {
  // cada casa habitada se lleva su parte, según cuántos son
  const habitadas = hogaresHabitados(W),
    gente = sumaDe(habitadas.map(h => W.a[h].np));
  for (const empresa of empresas) W.own[empresa] = Object.fromEntries(habitadas.map(h => [h, W.a[h].np / gente]));
  W.land.o = lotes0(W);
  for (const casa of casasTerminadas(W)) {
    const cuenta = W.a[casa];
    cuenta.prop = cuenta.np ? casa : casera(W);
    cuenta.alq = null;
    cuenta.owe = 0;
  }
}
function devuelveASusDueños(W, empresas, antes) {
  const propiedad = W.pro;
  for (const empresa of empresas) {
    const dueños = {};
    for (const dueño in antes.own[empresa]) {
      const heredero = puedeSerDueño(W, dueño) ? dueño : 'gob';
      dueños[heredero] = (dueños[heredero] || 0) + antes.own[empresa][dueño];
    }
    W.own[empresa] = dueños;
    if (antes.wk[empresa]) propiedad.wk[empresa] = 1;
  }
  W.land.o = antes.land.map(o => (puedeSerDueño(W, o) ? o : 'gob'));
  for (const casa of hogares(W)) {
    const cuenta = W.a[casa];
    if (cuenta.obr || cuenta.lot === 1 || cuenta.lot === 3 || casa === 'h19') continue;
    const dueño = puedeSerDueño(W, antes.prop[casa]) ? antes.prop[casa] : 'gob';
    cuenta.prop = dueño;
    cuenta.alq = cuenta.np && dueño !== casa ? dueño : null;
    if (!cuenta.np && dueño === casa) cuenta.prop = casera(W);
  }
}
function vuelveALaPrivada(W, como, empresas) {
  const propiedad = W.pro,
    antes = propiedad.pre;
  propiedad.reg = 'priv';
  propiedad.wk = {};
  if (como === 'todos') reparteATodos(W, empresas);
  else devuelveASusDueños(W, empresas, antes);
  for (const empresa in antes.on)
    if (!W.a[empresa].shut) {
      W.bol.on[empresa] = 1;
      W.bol.p[empresa] = valorDelFondo(W, empresa);
    }
  propiedad.pre = null;
}
function quitaEmpresasYTierras(W, nueva, porciento, empresas) {
  const propiedad = W.pro,
    destino = nueva === 'trab' ? 'trab' : 'estado',
    pago = propiedad.reg === 'priv' ? porciento : 0; // solo se paga a quien era dueño particular
  for (const empresa of empresas) expropiaUna(W, empresa, destino, pago);
  W.land.o.forEach((dueño, lote) => {
    const nuevoDueño = nueva === 'trab' ? lotes0(W)[lote] : 'gob';
    if (dueño !== nuevoDueño) {
      if (propiedad.reg === 'priv') pagaIndemnizacion(W, dueño, (W.land.p * porciento) / 100);
      W.land.o[lote] = nuevoDueño;
    }
  });
}
function quitaCasa(W, casa, nueva, porciento) {
  const propiedad = W.pro,
    cuenta = W.a[casa],
    dueño = cuenta.prop;
  if (cuenta.lot === 1 || cuenta.obr || casa === 'h19') return;
  const propia = cuenta.np && dueño === casa,
    deParticular = W.a[dueño] && W.a[dueño].k === 'hogar';
  if (nueva === 'nada') {
    if (deParticular && propiedad.reg === 'priv') pagaIndemnizacion(W, dueño, (valorDeCasa(W, casa) * porciento) / 100);
    cuenta.prop = 'gob';
    cuenta.alq = null;
    cuenta.owe = 0;
  } else if (propiedad.reg === 'nada') {
    cuenta.prop = cuenta.np ? casa : 'gob';
    cuenta.alq = null;
  } else if (!propia && deParticular && cuenta.lot !== 2) {
    if (propiedad.reg === 'priv') pagaIndemnizacion(W, dueño, (valorDeCasa(W, casa) * porciento) / 100);
    if (nueva === 'trab' && cuenta.np) {
      cuenta.prop = casa;
      cuenta.alq = null;
      cuenta.owe = 0;
    } else {
      cuenta.prop = 'gob';
      cuenta.alq = cuenta.np ? 'gob' : null;
    }
  }
}
function cambiaElRegimen(W, nueva, porciento, como) {
  // cambia la regla de propiedad para todo el pueblo
  const propiedad = W.pro;
  if (nueva === propiedad.reg || !REG[nueva]) return false;
  porciento = porciento || 0;
  const empresas = [...firmas(W), ...BANKS].filter(f => !W.a[f].shut);
  if (propiedad.reg === 'priv') guardaRepartoDeAntes(W);
  if (nueva === 'priv') vuelveALaPrivada(W, como, empresas);
  else {
    quitaEmpresasYTierras(W, nueva, porciento, empresas);
    for (const casa of hogares(W)) quitaCasa(W, casa, nueva, porciento);
    propiedad.reg = nueva;
    sumaMiedoAExpropiacion(W, 1 - porciento / 100);
  }
  revisaLaPropiedad(W);
  for (const empresa of empresas) armaElDirectorio(W, empresa);
  anotaNovedad(W, 'gob', `Nueva regla de propiedad: ${REG[nueva][0].toLowerCase()}.`, 'regla');
  return true;
}
function revisaLaPropiedad(W) {
  // una vez por mes: quién es dueño, según la regla que rige
  const propiedad = W.pro,
    vigente = propiedad.reg;
  for (const empresa in propiedad.wk)
    if (W.a[empresa].shut) delete propiedad.wk[empresa];
    else W.own[empresa] = partesDeQuienesTrabajan(W, empresa);
  if (vigente === 'priv') return;
  if (vigente !== 'trab')
    for (const empresa of [...firmas(W), ...BANKS])
      if (!W.a[empresa].shut) W.own[empresa] = { gob: 1 };
      else
        W.land.o.forEach((o, k) => {
          if (vigente !== 'trab') W.land.o[k] = 'gob';
        });
  for (const casa of hogares(W)) {
    const cuenta = W.a[casa];
    if (casa === 'h19' || cuenta.lot === 1 || cuenta.obr) continue;
    if (vigente === 'nada') {
      cuenta.prop = 'gob';
      cuenta.alq = null;
      cuenta.owe = 0;
    } else if (!cuenta.np && cuenta.lot !== 2 && W.a[cuenta.prop].k === 'hogar') cuenta.prop = 'gob';
  }
}
const rindeSegunElDueño = (W, empresa) =>
  (W.pro.wk[empresa] ? W.r.ren_t / 100 : W.own[empresa] && (W.own[empresa].gob || 0) > 0.5 ? W.r.ren_e / 100 : 1) * jornada(W, empresa); // cuánto rinde el trabajo según de quién es el lugar
function vendeLoQueTiene(W, casa) {
  for (const empresa in W.own) {
    const acciones = W.own[empresa][casa];
    if (acciones && cotizaEnBolsa(W, empresa) && acciones <= 0.1) {
      pagaA(W, 'ext', casa, acciones * W.bol.p[empresa], 'Compra de acciones', W.a[empresa].n);
      W.own[empresa].ext = (W.own[empresa].ext || 0) + acciones;
      delete W.own[empresa][casa];
    } else if (acciones && W.pro.wk[empresa]) delete W.own[empresa][casa];
  }
}
const arriendoDelLote = (W, lote) => {
  const empresa = QUIEN_TRABAJA_EL_LOTE[lote];
  return (empresa === PAPEL.cooperativa ? 0.035 : 0.02) * (W.a[empresa].rev || 0);
}; // arriendo mensual, atado a lo que factura quien lo trabaja
const precioDelCampo = W => W.land.p; // sale de lo que rinde un arriendo comparado con dejar la plata en el banco
function mercadoDeTierras(W) {
  const tierra = W.land,
    arriendo = sumaDe(QUIEN_TRABAJA_EL_LOTE.map((e, k) => arriendoDelLote(W, k))) / QUIEN_TRABAJA_EL_LOTE.length;
  tierra.r += (arriendo - tierra.r) * 0.15;
  const tasaReal = (tasaDeposito(W) - W.cpi / W.cpiP + 1) * 12,
    precioJusto = (tierra.r * 12) / acotaEntre(0.06 + 0.5 * tasaReal, 0.03, 0.25);
  tierra.p += (precioJusto - tierra.p) * 0.12;
  if (W.pro.reg === 'priv' && tiraDado(W, 'tierra') < 0.12) {
    const comprador = hogaresHabitados(W)
        .filter(h => W.a[h].dep > tierra.p * 1.7 && h !== 'h19')
        .sort((x, y) => W.a[y].dep - W.a[x].dep)[0],
      enVenta = QUIEN_TRABAJA_EL_LOTE.map((e, k) => k).filter(
        lote =>
          W.a[tierra.o[lote]].k !== 'gob' &&
          tierra.o[lote] !== comprador &&
          tierra.o[lote] !== 'ext' &&
          (tierra.o[lote][0] !== 'h' || W.a[tierra.o[lote]].dep < W.a[tierra.o[lote]].fijo * 0.5)
      );
    if (comprador && enVenta.length) compraLote(W, enVenta[Math.floor(tiraDado(W, 'lote') * enVenta.length * 0.999)], comprador);
  }
}
function compraLote(W, lote, comprador) {
  const tierra = W.land,
    dueño = tierra.o[lote],
    precio = tierra.p,
    cuenta = W.a[comprador];
  if (
    W.pro.reg !== 'priv' ||
    !dueño ||
    !cuenta ||
    dueño === comprador ||
    (comprador === 'ext' && W.r.tie) ||
    (comprador !== 'ext' && (cuenta.dep || cuenta.cta || 0) < precio)
  )
    return false;
  pagaA(W, comprador, dueño, precio, dueño === 'gob' ? 'Venta de tierra fiscal' : 'Compra de tierra', 'lote ' + (lote + 1));
  tierra.o[lote] = comprador;
  tierra.n++;
  anotaNovedad(
    W,
    comprador,
    `${comprador === 'ext' ? 'Un inversor de afuera' : cuenta.n} compró el lote ${lote + 1} a ${W.a[dueño].n} por $${plataAbreviada(Math.round(precio))}.`,
    'regla'
  );
  return true;
}
function cierraBanco(W, banco) {
  // el otro banco absorbe clientes, préstamos y reservas; los dueños pierden sus acciones
  const otro = BANKS.find(x => x !== banco),
    A = W.a[banco],
    cuentaOtro = W.a[otro];
  if (A.shut || cuentaOtro.shut) return false;
  let congelado = 0;
  for (const id in W.a) {
    const cuenta = W.a[id];
    if (cuenta.bank !== banco) continue;
    const x = Math.max(0, cuenta.dep - W.r.gar * W.gIdx);
    cuenta.dep -= x;
    cuenta.froz = (cuenta.froz || 0) + x;
    cuenta.fq = cuenta.froz / 12;
    cuenta.bank = otro;
    congelado += x;
  }
  W.fear = Math.max(W.fear, 0.5);
  for (const campo of ['deps', 'loans', 'bonos', 'res', 'red', 'cum']) {
    cuentaOtro[campo] += A[campo];
    A[campo] = 0;
  }
  if (ausB(W, banco)) {
    W.aus[otro] = ausB(W, otro) + W.aus[banco];
    W.aus[banco] = 0;
  }
  A.shut = 1;
  A.n0 = 0;
  if (W.lib) W.lib[otro].abs = 1;
  A.dir = [];
  W.own[banco] = {};
  for (const persona of empleadosDe(W, banco)) {
    persona.job = null;
    persona.w = 0;
    persona.pos = 'Busca trabajo';
  }
  anotaNovedad(
    W,
    banco,
    `Cerró el ${A.n}. Sus clientes pasan al ${cuentaOtro.n} y quedan $${plataAbreviada(Math.round(congelado))} congelados.`,
    'mal'
  );
  return true;
}
function armaElDirectorio(W, empresa) {
  // cada dueño manda a alguien; el de afuera, a quien más gana en la empresa; el Estado, a quien gobierna
  const dueños = W.own[empresa],
    mesa = [],
    mayor = Math.max(...Object.values(dueños));
  for (const dueño of Object.keys(dueños).sort((a, b) => dueños[b] - dueños[a])) {
    if (dueños[dueño] < Math.min(0.1, mayor * 0.5)) break;
    const candidatos =
      dueño === 'ext'
        ? empleadosDe(W, empresa).sort((uno, otro) => otro.w - uno.w)
        : dueño === 'gob'
          ? W.p.filter(p => p.pos === 'Intendente')
          : deCasa(W, dueño)
              .filter(p => p.age >= 21)
              .sort((uno, otro) => otro.edu + (otro.job === empresa ? 40 : 0) - uno.edu - (uno.job === empresa ? 40 : 0));
    const elegido = candidatos.find(q => !mesa.some(x => x[0] === q.id));
    if (elegido) mesa.push([elegido.id, dueño]);
    if (mesa.length > 4) break;
  }
  W.a[empresa].dir = mesa;
}
const gananciaEsperadaPorMaquinas = (W, empresa) => {
  const cuenta = W.a[empresa];
  return acotaEntre((cuenta.util - 0.85) / 0.25, 0, 1) * acotaEntre((1.2 * cuenta.prof) / Math.max(1, cuenta.costM), 0, 0.4);
}; // lo que esperan ganar por año con cada peso puesto en máquinas: nada si les sobra lugar
const gananciaEsperadaPorLadrillos = (W, empresa) => (yieldH(W) * W.r.s_lad) / 100;
const quienPresideLaEmpresa = (W, empresa) => W.a[empresa].dir[0] && W.p.find(p => p.id === W.a[empresa].dir[0][0]);
function planDeLaReunion(W, empresa, animo, sobrante) {
  const cuenta = W.a[empresa];
  if (cuenta.prof < 0 && cuenta.dep < cuenta.costM * 0.8) {
    return { politica: 'caja', texto: 'Cuidar la caja: no repartir ganancias ni contratar.' };
  } else if (
    cuenta.util > 0.9 - 0.2 * animo &&
    sobrante > cuenta.costM * 0.15 &&
    cuenta.maq < 1.35 &&
    animo > -0.5 &&
    gananciaEsperadaPorMaquinas(W, empresa) >= gananciaEsperadaPorLadrillos(W, empresa)
  ) {
    return { politica: 'invertir', texto: 'Comprar máquinas: están trabajando cerca del tope.' };
  } else if (
    cuenta.dep > 0.15 * W.hp + costoDeObra(W) / 6 + 0.4 * cuenta.costM &&
    cuenta.prof > costoDeObra(W) / 7 &&
    tiraDado(W, 'ladrillo' + empresa) < 0.05 &&
    animo > -0.5 &&
    W.pro.reg === 'priv' &&
    gananciaEsperadaPorLadrillos(W, empresa) >
      Math.max(gananciaEsperadaPorMaquinas(W, empresa), tasaDeposito(W, cuenta.bank) * 12 + 0.03) &&
    casasLibres(W).length < 3 &&
    !hogares(W).some(h => W.a[h].obr && W.a[h].obr.who === empresa) &&
    terrenosVacios(W).length
  ) {
    empiezaUnaObra(W, terrenosVacios(W)[0], empresa);
    const texto = `Construir una casa para alquilar: esperan ganar ${Math.round(gananciaEsperadaPorLadrillos(W, empresa) * 100)}% por año, contra ${Math.round(gananciaEsperadaPorMaquinas(W, empresa) * 100)}% de ampliar la empresa.`;
    return { politica: 'normal', texto };
  }
  const texto =
    cuenta.prof > 0 ? `Repartir ${reglaPara(W, 'div', empresa)}% de lo que sobra entre los dueños.` : 'Esperar: el mes no dejó ganancia.';
  return { politica: 'normal', texto };
}
function pideAporteALosDueños(W, empresa) {
  // si la caja está floja, ponen; dice si lo que entró vale la pena anotarlo
  const cuenta = W.a[empresa];
  if (!(cuenta.dep < cuenta.costM * 0.3)) return false;
  let x = 0;
  for (const dueño in W.own[empresa]) {
    if (dueño !== 'gob' && W.own[empresa][dueño] < 0.1) continue;
    const monto = cuenta.costM * 0.5 * W.own[empresa][dueño];
    if (dueño === 'gob' && W.own[empresa].gob > 0.5) x += pagaElEstado(W, empresa, monto, 'Aporte de los dueños');
    const y = dueño === 'ext' ? monto : dueño === 'gob' ? 0 : Math.min(monto, Math.max(0, W.a[dueño].dep - (W.a[dueño].fijo || 0)) * 0.4);
    x += pagaA(W, dueño, empresa, y, 'Aporte de los dueños');
  }
  return x > cuenta.costM * 0.1;
}
function reuneAlDirectorio(W, empresa) {
  // reunión mensual: mira solo los números de su empresa y el ánimo de quien preside
  const cuenta = W.a[empresa],
    quienPreside = quienPresideLaEmpresa(W, empresa),
    animo =
      (quienPreside ? reglaPara(W, 'expe', quienPreside.h) / 100 : 0) -
      (W.pro.reg === 'priv' && !(W.own[empresa].gob > 0.5) ? miedoAExpropiacion(W) : 0),
    sobrante = cuenta.dep - cuenta.iva - cuenta.loan - cuenta.costM;
  const plan = planDeLaReunion(W, empresa, animo, sobrante),
    politica = plan.politica;
  let texto = plan.texto;
  if (pideAporteALosDueños(W, empresa)) texto = 'Pedir plata a los dueños para seguir funcionando.';
  if (cuenta.acta[0] && cuenta.acta[0].t === texto) cuenta.acta[0].n = (cuenta.acta[0].n || 1) + 1;
  else cuenta.acta.unshift({ d: W.day, t: texto, q: quienPreside ? `${quienPreside.n} ${quienPreside.ap}` : '' });
  cuenta.acta.length = Math.min(cuenta.acta.length, 6);
  cuenta.pol = cuenta.enca && W.day < cuenta.enca.h ? cuenta.enca.p : politica;
}

/* Economía Espejo · Corridas y otros comportamientos que se contagian. Retención de depósitos. */
'use strict';

// ───────── comportamientos masivos: cada hogar mira a los que conoce y decide ─────────
const CORRIDAS = {
  banco: ['Corrida bancaria', 'sacar la plata del banco'],
  dolar: ['Corrida al dólar', 'comprar dólares'],
  super: ['Compras de pánico', 'vaciar el súper'],
  gasto: ['Nadie gasta', 'guardar la plata y no comprar']
};
function empiezaRumor(W, tipo, banco, porCiento = 10) {
  // empieza un rumor: lo cree al principio porCiento% de los hogares
  if (!CORRIDAS[tipo] || W.runs[tipo]) return false;
  const candidatas = hogaresHabitados(W).filter(h => tipo !== 'banco' || (W.a[h].bank === banco && W.a[h].dep > 50));
  if (!candidatas.length || (tipo === 'banco' && W.a[banco].shut)) return false;
  const corrida = (W.runs[tipo] = {
    k: tipo,
    b: banco || '',
    d: W.day,
    s: W.day,
    l: {},
    out: 0,
    q: 0,
    tot: hogaresHabitados(W).length,
    D0: Object.fromEntries(BANKS.map(banco => [banco, Math.max(1, W.a[banco].deps)])),
    dia: [],
    caja: Object.fromEntries(
      BANKS.map(banco => [banco, Math.max(0, W.a[banco].deps * (W.r.s_caj / 100 + (1 - W.r.s_caj / 100) * parteInmovilizada(W, banco)))])
    )
  });
  anotaNovedad(
    W,
    banco || 'gob',
    tipo === 'banco' ? `Corre un rumor: que el ${W.a[banco].n} no tiene plata.` : `Corre un rumor y algunos salen a ${CORRIDAS[tipo][1]}.`,
    'mal'
  );
  candidatas
    .sort((x, y) => fija(W, tipo + x) - fija(W, tipo + y))
    .slice(0, Math.max(1, Math.round((candidatas.length * porCiento) / 100)))
    .forEach(h => sumaALaCorrida(W, corrida, h));
  return true;
}
function sumaALaCorrida(W, corrida, casa) {
  if (casa === FIJA) return; // se suma a la corrida
  const cuenta = W.a[casa];
  corrida.l[casa] = W.day;
  corrida.s = W.day;
  if (corrida.k === 'banco') {
    cuenta.ran = W.day;
    retiraDeposito(W, corrida, casa);
  } else if (corrida.k === 'super') cuenta.aco = Math.max(cuenta.aco || 0, 45);
  else if (corrida.k === 'gasto') cuenta.fre = 75;
  else {
    const x = Math.min(cupoDeDolares(W, casa, cuenta.dep), Math.max(0, cuenta.dep - (cuenta.fijo || 0) * 0.3)) * 0.8;
    if (x > 5) {
      compraDolaresParaAhorrar(W, casa, x);
      if (cuenta.cq !== undefined) cuenta.cq = Math.max(0, cuenta.cq - x / W.tc);
      corrida.out += x;
    }
  }
}
function retiraDeposito(W, corrida, casa) {
  // en la ventanilla: el banco entrega hasta donde tiene
  const cuenta = W.a[casa],
    banco = cuenta.bank,
    B = W.a[banco],
    pide = Math.max(0, cuenta.dep) * (0.6 + 0.35 * fija(W, 'saca' + casa)),
    x = corrida.help ? pide : Math.min(pide, Math.max(0, corrida.caja[banco]), Math.max(0, B.res));
  if (x > 0.5) {
    corrida.caja[banco] -= x;
    cuenta.dep -= x;
    cuenta.cash = (cuenta.cash || 0) + x;
    B.deps -= x;
    B.res -= x;
    corrida.out += x;
    corrida.q += x;
    if (W.log) {
      const retiro = { d: W.day, f: banco, t: casa, x, k: 'Retiro de efectivo' };
      W.tx.push(retiro);
      W.ev.push(retiro);
    }
  }
  if (x < pide - 1) {
    (corrida.wait = corrida.wait || {})[casa] = pide - x;
    if (!B.seco) {
      B.seco = W.day;
      anotaNovedad(W, banco, `El ${B.n} se quedó sin billetes: hay gente que no puede sacar su plata.`, 'mal');
    }
  }
}
function muevenLasCorridas(W) {
  for (const firma in W.yl) W.yl[firma] += (1 - W.yl[firma]) * 0.012;
  for (const tipo in W.runs) {
    const corrida = W.runs[tipo],
      casas = hogaresHabitados(W),
      todos = Object.keys(corrida.l).filter(h => casas.includes(h)).length / casas.length,
      puestos = juntaPuestosDeLaCorrida(W, corrida);
    corrida.tot = casas.length;
    corrida.q *= 0.75;
    contagiaLaCorrida(W, corrida, tipo, casas, todos, puestos);
    if (tipo === 'banco') atiendeLaCorridaBancaria(W, corrida, casas, todos);
    corrida.dia.push(+(todos * 100).toFixed(0));
    calmaLaCorrida(W, corrida, tipo);
  }
}
function juntaPuestosDeLaCorrida(W, corrida) {
  // en qué puestos trabajan los que ya se sumaron
  const puestos = {};
  for (const casa in corrida.l)
    for (const persona of W.p)
      if (persona.h === casa && persona.job) (puestos[puesto(W, persona)] = puestos[puesto(W, persona)] || new Set()).add(casa);
  return puestos;
}
function contagiaLaCorrida(W, corrida, tipo, casas, todos, puestos) {
  for (const casa of casas) {
    if (corrida.l[casa] || casa === FIJA) continue;
    const cuenta = W.a[casa],
      ayudan = quienesAyudan(W, casa).map(z => z.h),
      colegas = new Set();
    for (const persona of W.p)
      if (persona.h === casa && persona.job) for (const otra of puestos[puesto(W, persona)] || []) if (otra !== casa) colegas.add(otra);
    const contagio = (ayudan.filter(g => corrida.l[g]).length + 0.6 * colegas.size) / Math.max(2, ayudan.length + 0.6 * colegas.size),
      banco = W.a[cuenta.bank],
      seVe = mideLoQueSeVe(W, corrida, tipo, cuenta, banco, todos);
    const presion =
        (((0.62 * contagio + 0.4 * seVe + 0.2 * todos + 0.2 * W.fear) * W.r.s_cgo) / 100) *
        Math.exp((corrida.d - W.day) / 60) *
        (corrida.help ? 0.55 : 1),
      aguante =
        0.16 +
        0.78 * fija(W, 'umb' + casa) +
        (tipo === 'banco' ? (cuenta.dep <= W.r.gar * W.gIdx ? 0.14 : 0) + (cuenta.dep < 60 ? 2 : 0) : cuenta.dep < 60 ? 2 : 0);
    if (presion > aguante && tiraDado(W, 'corre' + tipo + casa) < 0.45) sumaALaCorrida(W, corrida, casa);
  }
}
function mideLoQueSeVe(W, corrida, tipo, cuenta, banco, todos) {
  // cuánto se nota en la calle lo que se rumorea
  if (tipo === 'banco')
    return acotaEntre(corrida.q / (0.25 * corrida.D0[cuenta.bank]), 0, 1) * (cuenta.bank === corrida.b ? 1 : 0.4) + (banco.seco ? 0.5 : 0);
  if (tipo === 'dolar') return acotaEntre((W.tc / W.tcM - 1) * 3, 0, 1);
  if (tipo === 'super') return acotaEntre(W.missP.filter((x, i) => W.miss[i] > x + 0.5).length / 10, 0, 1);
  return todos;
}
function atiendeLaCorridaBancaria(W, corrida, casas, todos) {
  for (const banco of BANKS) corrida.caja[banco] += 0.008 * corrida.D0[banco];
  for (const casa in corrida.wait || {})
    if (casas.includes(casa) && W.a[casa].dep > 1 && (corrida.help || corrida.caja[W.a[casa].bank] > 1)) {
      delete corrida.wait[casa];
      retiraDeposito(W, corrida, casa);
    }
  W.fear = Math.max(W.fear, 0.55 * todos);
}
function calmaLaCorrida(W, corrida, tipo) {
  const sinBilletes = BANKS.some(b => W.a[b].seco);
  if (W.day - corrida.s > 14 && !(tipo === 'banco' && sinBilletes && !corrida.help)) {
    anotaNovedad(
      W,
      corrida.b || 'gob',
      `Se calmó: ${Object.keys(corrida.l).length} de ${corrida.tot} hogares salieron a ${CORRIDAS[tipo][1]}.`,
      'bien'
    );
    W.past.unshift({ k: tipo, b: corrida.b, d: corrida.d, e: W.day, n: Object.keys(corrida.l).length, tot: corrida.tot, out: corrida.out });
    W.past.length = Math.min(W.past.length, 12);
    if (tipo === 'banco') for (const banco of BANKS) W.a[banco].seco = 0;
    delete W.runs[tipo];
  }
}
function rescataAlBanco(W, banco, como) {
  // qué hacer con un banco que se quedó sin billetes
  const corrida = W.runs.banco;
  if (como === 'presta') {
    if (!corrida) return false;
    corrida.help = 1;
    for (const x of BANKS) W.a[x].seco = 0;
    anotaNovedad(
      W,
      'bc',
      `El Banco Central le presta al ${W.a[banco].n} todo lo que haga falta para que nadie se quede sin su plata.`,
      'bien'
    );
  } else if (como === 'retiene') {
    W.r.cor = Math.max(W.r.cor, 70);
    for (const x of BANKS) W.a[x].seco = 0;
    if (corrida) terminaCorrida(W, corrida);
  } else if (como === 'cierra') {
    if (!cierraBanco(W, banco)) return false;
    W.a[banco].seco = 0;
    if (corrida) {
      corrida.wait = {};
      corrida.b = BANKS.find(x => x !== banco);
      corrida.s = W.day;
      corrida.D0[corrida.b] = Math.max(1, W.a[corrida.b].deps);
    }
  } else return false;
  return true;
}
const terminaCorrida = (W, corrida) => {
  W.past.unshift({
    k: corrida.k,
    b: corrida.b,
    d: corrida.d,
    e: W.day,
    n: Object.keys(corrida.l).length,
    tot: corrida.tot,
    out: corrida.out
  });
  delete W.runs[corrida.k];
};
const cambiaCobertura = (W, casa, clave) => {
    W.a[casa].cb = clave;
  },
  cambiaSeguroDeCasa = (W, casa, clave) => {
    W.a[casa].ch = clave;
  };
function retieneDepositos(W) {
  // retención de depósitos
  const retenido = W.r.cor,
    antes = W.corP;
  if (retenido === antes) return;
  W.corP = retenido;
  for (const casa of [...HOGARES_INICIALES, ...firmas(W)]) {
    const cuenta = W.a[casa],
      parte = cuenta.k === 'hogar' ? 1 : 0.33;
    if (retenido > antes) {
      const x = (Math.max(0, cuenta.dep) * parte * (retenido - antes)) / (100 - antes);
      cuenta.dep -= x;
      cuenta.froz = (cuenta.froz || 0) + x;
      cuenta.cz = (cuenta.cz || 0) + x;
    } else if (cuenta.cz) {
      cuenta.cz *= retenido / antes;
      cuenta.fq = (cuenta.froz - cuenta.cz) / 6;
    }
  }
  if (retenido > antes) {
    W.fear = Math.max(W.fear, retenido / 100);
    anotaNovedad(W, 'bc', `Los bancos retienen el ${retenido}% de los ahorros. La gente empieza a desconfiar.`, 'mal');
  } else
    anotaNovedad(
      W,
      'bc',
      retenido
        ? `Baja al ${retenido}% la parte retenida de los depósitos.`
        : 'Se levanta la retención: los ahorros se devuelven en seis meses.',
      'bien'
    );
}

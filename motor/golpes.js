/* Economía Espejo · Lo que se puede provocar desde el mapa, y lo que el motor le muestra al resto del juego. */
'use strict';

// ───────── lo que se puede hacer tocando el mapa ─────────
const precioPorCabeza = W => HEAD * W.pc[12] * 0.62;
function mueveElRodeo(W, empresa, modo, cantidad) {
  // el rodeo de la estancia o de la cooperativa: 'muere' (cantidad en cabezas), 'peste' (cantidad en %), 'compra' afuera, 'vende' afuera
  const cuenta = W.a[empresa],
    rodeo = W.herd[empresa];
  if (rodeo === undefined || !(cantidad > 0)) return 0;
  let cabezas = 0;
  if (modo === 'muere' || modo === 'peste') {
    cabezas = Math.min(rodeo, modo === 'peste' ? (rodeo * cantidad) / 100 : cantidad);
    W.herd[empresa] -= cabezas;
    anotaNovedad(
      W,
      empresa,
      modo === 'peste'
        ? `Una enfermedad mató ${Math.round(cabezas)} animales de ${cuenta.n}.`
        : `${cabezas < 1.5 ? 'Murió una vaca' : `Murieron ${Math.round(cabezas)} vacas`} de ${cuenta.n}.`,
      'mal'
    );
  } else if (modo === 'compra') {
    const precio = precioPorCabeza(W) * 1.1,
      x = dolaresParaImportar(W, Math.min(cantidad * precio, cuenta.dep * 0.9));
    cabezas = x / precio;
    if (cabezas < 0.5) return 0;
    W.imp += pagaA(W, empresa, 'ext', x, 'Compra de hacienda afuera');
    W.herd[empresa] += cabezas;
    anotaNovedad(W, empresa, `${cuenta.n} trajo ${Math.round(cabezas)} animales de afuera.`, '');
  } else {
    cabezas = Math.min(rodeo, cantidad);
    if (cabezas < 0.5) return 0;
    W.exp += pagaA(W, 'ext', empresa, cabezas * precioPorCabeza(W) * 0.9, 'Venta de hacienda afuera');
    W.herd[empresa] -= cabezas;
    anotaNovedad(W, empresa, `${cuenta.n} vendió ${Math.round(cabezas)} animales afuera.`, '');
  }
  return cabezas;
}
function pasaAOtroTrabajo(W, persona, empresa) {
  // una persona pasa a trabajar en otro lugar, con lo que ahí se paga
  if (
    !persona ||
    !W.a[empresa] ||
    W.a[empresa].shut ||
    empresa === 'igl' ||
    persona.fijo ||
    persona.job === 'igl' ||
    persona.job === empresa ||
    persona.age < 18 ||
    persona.pos === 'Intendente'
  )
    return false;
  if (persona.t !== 'activo') persona.t = 'activo';
  persona.sick = persona.sick || 0;
  const cuenta = W.a[empresa];
  ocupaElPuesto(
    W,
    empresa,
    persona,
    Math.max(PUESTO_POR_EMPRESA[empresa][0] * (0.78 + (0.5 * persona.edu) / 100) * subaDeSueldos(W, empresa), W.r.min * W.gIdx)
  );
  if (cuenta.op) cuenta.op--;
  else if (STEADY.includes(empresa)) cuenta.n0++;
  fotoDeOficios(W);
  return true;
}
// las empresas se reparten según cuánta gente vive en cada casa, y cada hogar queda dueño de la casa donde vive
function repartePropiedades(W, casas, personas) {
  for (const empresa in W.own) {
    const dueños = W.own[empresa],
      total = sumaDe(hogares(W).map(h => dueños[h] || 0));
    if (!total) continue;
    for (const casa of hogares(W)) delete dueños[casa];
    for (const casa of casas) dueños[casa] = (total * W.a[casa].np) / personas;
  }
  for (const casa of hogares(W)) {
    const cuenta = W.a[casa];
    if (casa === 'h19') continue;
    if (cuenta.np) {
      cuenta.prop = casa;
      cuenta.alq = null;
      cuenta.owe = 0;
    } else if (W.a[cuenta.prop] && W.a[cuenta.prop].k === 'hogar' && !cuenta.obr) cuenta.prop = casera(W);
  }
  W.land.o.forEach((dueño, lote) => {
    if (W.a[dueño] && W.a[dueño].k === 'hogar') W.land.o[lote] = hay(W, PAPEL.cooperativa) ? PAPEL.cooperativa : 'gob';
  });
}
// Todos arrancan igual: se reparte lo acumulado y cada persona queda con el mismo patrimonio. No cambia quién es cada una: edad, familia, casa donde vive, oficio, estudios, empleo y gustos.
function reparteTodoIgual(W, todo) {
  // todo: además de la plata y las deudas, se reparten las empresas y cada hogar pasa a ser dueño de la casa donde vive
  const casas = hogaresHabitados(W),
    personas = sumaDe(casas.map(h => W.a[h].np));
  if (!personas) return false;
  if (todo) repartePropiedades(W, casas, personas);
  const patrimonioDe = casa => {
    const cuenta = W.a[casa];
    return (
      (cuenta.usd || 0) * W.tc +
      (cuenta.cash || 0) +
      (cuenta.froz || 0) +
      (cuenta.qb || 0) -
      cuenta.loan -
      cuenta.hipo -
      (cuenta.card || 0) +
      sumaDe(W.lent.map(z => (z.f === casa ? z.x : z.t === casa ? -z.x : 0))) +
      (todo && casa !== 'h19' ? valorDeCasa(W, casa) : 0)
    );
  };
  const patrimonios = Object.fromEntries(casas.map(h => [h, patrimonioDe(h)])),
    pozo = sumaDe(casas.map(h => W.a[h].dep)),
    faltaPara = nivel => sumaDe(casas.map(h => Math.max(0, nivel * W.a[h].np - patrimonios[h])));
  let minimo = -1e6,
    maximo = 1e7;
  for (let i = 0; i < 80; i++) {
    const medio = (minimo + maximo) / 2;
    if (faltaPara(medio) > pozo) maximo = medio;
    else minimo = medio;
  }
  const meta = Object.fromEntries(casas.map(h => [h, Math.max(0, minimo * W.a[h].np - patrimonios[h])])),
    sobran = casas.filter(h => W.a[h].dep > meta[h]),
    faltan = casas.filter(h => W.a[h].dep < meta[h]);
  let j = 0;
  for (const casa of sobran)
    while (W.a[casa].dep - meta[casa] > 0.01 && j < faltan.length) {
      const receptora = faltan[j],
        falta = meta[receptora] - W.a[receptora].dep;
      if (falta < 0.005) {
        j++;
        continue;
      }
      if (!pagaA(W, casa, receptora, Math.min(falta, W.a[casa].dep - meta[casa]), 'Reparto del punto de partida')) j++;
    }
  anotaNovedad(
    W,
    'gob',
    todo
      ? 'Todos arrancan igual: se repartieron ahorros, deudas, casas y empresas.'
      : 'Todos arrancan con lo mismo: se repartieron ahorros y deudas.',
    'regla'
  );
  return true;
}
// ───────── golpes ─────────
const SACUDIDAS = {
  sequia: [
    'Sequía',
    'El campo rinde 60% menos durante 3 meses',
    W => {
      W.shock.sequia = 90;
      anotaNovedad(W, PAPEL.cooperativa, 'Sequía: el campo rinde 60% menos por tres meses.', 'mal');
    }
  ],
  granizo: ['Granizo', CLIMAS.granizo[1], W => cambiaElClima(W, 'granizo')],
  helada: ['Helada', CLIMAS.helada[1], W => cambiaElClima(W, 'helada')],
  inundacion: ['Inundación', CLIMAS.inundacion[1], W => cambiaElClima(W, 'inundacion')],
  tormenta: ['Tormenta fuerte', CLIMAS.tormenta[1], W => cambiaElClima(W, 'tormenta')],
  deva: [
    'Devaluar 40%',
    'El dólar salta de un día para el otro',
    (W, x = 40) => {
      ponPrecioDelDolar(W, W.tc * (1 + x / 100));
      delete W.fl;
      anotaNovedad(W, 'bc', `El Central devaluó ${String(x).replace('.', ',')}%.`, 'mal');
    }
  ],
  bono: [
    'Bono de $500',
    'El Estado deposita $500 a cada hogar',
    (W, x = 500 * W.gIdx) => {
      for (const casa of hogaresHabitados(W)) pagaElEstado(W, casa, x, 'Bono extraordinario');
      anotaNovedad(W, 'gob', `El Gobierno repartió un bono de ${enPesosEnteros(x)} a cada hogar.`, 'bien');
    }
  ],
  bebes: [
    'Nacen ocho bebés',
    'Más bocas hoy, más trabajadores dentro de 18 años',
    W => {
      const parejas = W.p.filter(p => p.par !== undefined && p.age >= 20 && p.age < 46 && p.id < p.par).slice(0, 8);
      if (!parejas.length) return false;
      parejas.forEach(p => nacimiento(W, p.h, p));
      anotaNovedad(W, 'gob', `Nacieron ${parejas.length} bebés.`, 'bien');
    }
  ],
  viejo: [
    'El pueblo envejece 10 años',
    'Todos cumplen diez años de golpe',
    W => {
      for (const persona of W.p) persona.mm += 120;
      anotaNovedad(W, 'gob', 'Pasaron diez años en un día: todos envejecieron.', 'regla');
    }
  ],
  joven: [
    'Llegan familias jóvenes',
    'Una por cada casa vacía',
    W => {
      const vacias = paraQuien(W);
      if (!vacias.length) return false;
      const listos = [];
      listos.force = 1;
      vacias.forEach((casa, i) => {
        W.seed += 17;
        ocupanCasaNueva(W, casa, listos);
        W.seed -= 17;
      });
    }
  ],
  exodo: [
    'Se va la mitad de los jóvenes',
    'Entre 18 y 35 años',
    W => {
      const jovenes = W.p.filter(p => p.age >= 18 && p.age <= 35 && p.job !== 'igl' && !p.fijo).filter((p, i) => i % 2 === 0);
      let idos = 0;
      jovenes.forEach(p => {
        if (W.p.includes(p) && seVaDelPueblo(W, p)) idos++;
      });
      return idos > 0;
    }
  ],
  cierran: ['Cierra el Banco Norte', 'Lo que supera la garantía queda congelado un año', W => cierraBanco(W, BANKS[0])],
  cierras: ['Cierra el Banco Sur', 'Lo que supera la garantía queda congelado un año', W => cierraBanco(W, BANKS[1])],
  petro: [
    'Se desploma el petróleo',
    'El precio internacional cae a la mitad',
    W => {
      W.r.wex = Math.max(20, W.r.wex * 0.5);
      anotaNovedad(W, PAPEL.combustible, 'El precio internacional del petróleo cayó a la mitad.', 'mal');
    }
  ]
};
function sacude(W, clave, x) {
  return SACUDIDAS[clave][2](W, x) !== false;
} // x: cuánto, en los que lo llevan

// ───────── un guion: medidas que llegan en orden ─────────
// Una crisis en etapas, inspirada en un caso real. Los días cuentan desde que empieza.
const GUION = {
  dosmil1: [
    [
      0,
      W => {
        ponRegla(W, 'flo', 0);
        empiezaRumor(W, 'banco', BANKS[0], 30);
        empiezaRumor(W, 'dolar', '', 30);
      }
    ], // la gente saca pesos y compra dólares
    [
      10,
      W => {
        ponRegla(W, 'cor', 70);
        ponRegla(W, 'cup', 250);
      }
    ], // depósitos retenidos y tope al dólar
    [
      20,
      W => {
        ponRegla(W, 'bon', 40);
        ponRegla(W, 'clu', 1);
      }
    ], // bonos y clubes de trueque, que ya venían de antes
    [
      37,
      W => {
        sacude(W, 'deva');
        ponRegla(W, 'flo', 1);
        ponRegla(W, 'par', 20);
        ponRegla(W, 'mov', 0);
      }
    ] // devaluación de 40%, dólar libre, y sueldos y jubilaciones que casi no se actualizan
  ]
};
function seguir(W) {
  const guion = W.guion,
    etapas = GUION[guion.k],
    pasados = W.day - guion.d;
  while (guion.i < etapas.length && etapas[guion.i][0] <= pasados) etapas[guion.i++][1](W);
  if (guion.i >= etapas.length) delete W.guion;
}
const guion = (W, clave) => {
  W.guion = { k: clave, d: W.day, i: 0 };
  seguir(W);
  return true;
};

function rompeHeladera(W, casa) {
  const cuenta = W.a[casa];
  if (!cuenta.dur.hela) return false;
  delete cuenta.dur.hela;
  if (cuenta.al)
    PRODUCTOS_DEL_PUEBLO.forEach((producto, i) => {
      if (/Carne|Pollo|Leche|Queso|Yogur|Asado|Manteca/.test(producto.n)) cuenta.al[i] *= 0.3;
    });
  anotaNovedad(W, casa, `Se rompió la heladera de ${cuenta.n} y se echó a perder parte de la comida.`, 'mal');
  return true;
}
const Motor = {
  BARRIAL,
  PUBLICO,
  PROPIO,
  rubro,
  firmas,
  tasadas,
  delRubro,
  sitio,
  negocio,
  lugarVenta,
  abreNegocio,
  cierraNegocio,
  lotesLibres,
  capitalNeg,
  LOCS,
  LOC_CADA,
  LOTE0,
  donde,
  localDe,
  locales,
  cerrados,
  puesto,
  esDe,
  deSc,
  lleva,
  cosasHoy,
  cambiaTec,
  ficha: Ficha,
  mujer,
  doceJustos,
  vistazo,
  lePaso,
  brecha,
  BARRIO,
  loteo,
  asfalta,
  sinCasa,
  enBarrio,
  vecinos,
  sociosDelBarrio,
  aporteDeCadaSocio,
  rindeLoteo,
  valeLoteo,
  valeAsfalto,
  casaHijo,
  precioDelLote,
  terrenosVacios,
  completa,
  ponFecha,
  arranque,
  mesDe,
  FIESTAS,
  FERIA0,
  fiestaDe,
  feriadoDe,
  feriado,
  calW,
  cuandoEs,
  gana,
  festeja,
  deMisa,
  seVienen,
  amplia,
  socio,
  presta,
  cancela,
  ahorra,
  conMeta,
  mudaPlata,
  debe,
  suelto,
  renuncia,
  buscar,
  encamina,
  reparte: daGanancia,
  compraAcc,
  vendeAcc,
  perdona,
  ayuda,
  donar,
  sinDespido,
  limpiaPlanta,
  limpiaGasto,
  RIGE,
  MIRA,
  gastoDe,
  gastaP,
  gastaTot,
  conIVA,
  tocaIVA,
  pasoIVA,
  dolar,
  deFlota,
  flota,
  avisaIVA,
  esperan,
  ELIGE,
  consumoElegido,
  quejas,
  comoEstan,
  RATOS,
  ratosDe,
  macetas,
  compraPlanta,
  rigeHoy,
  tieneCri,
  deLaCasa,
  tomaGente,
  olvida,
  mira,
  novedad,
  JUNTO,
  MIDE,
  mide,
  quien,
  conceptos,
  revisa,
  PIEZAS,
  catalogo,
  lugar,
  PAPEL,
  TRAE,
  NOCOSA,
  sinLugar,
  papelDe,
  RUBROS,
  GENTE0,
  LOTES,
  LOTE,
  talla,
  enOferta,
  esFondo,
  fondos,
  gondola,
  corte,
  andaHoy,
  sanciona,
  deroga,
  propias,
  ponePx,
  decide,
  decidenP,
  caracter,
  opina,
  alcanza,
  leLlega,
  jefe,
  jefeDe,
  aCargoDe,
  pideAumento,
  reSueldo,
  encarga,
  leManda,
  parte,
  PLANES,
  cerrado,
  marca,
  saldo,
  jornada,
  libreta,
  EXO,
  huella,
  muereVaca,
  rompeHeladera,
  urbaniza,
  diasDe,
  FIJOS,
  FIJO,
  guion,
  UTIL,
  NOMBRE_DEL_SERVICIO,
  tarU,
  casaU,
  consumoDeServicio,
  usa,
  facturas,
  falla,
  ajusteDe,
  ponAjuste,
  AJUSTES_POSIBLES,
  movio,
  AJUSTAN_PRECIO,
  LLENO,
  CTA,
  ctn,
  costos,
  stockV,
  AVA,
  avanceTecnico,
  rendimientoTecnico,
  descubreAlgo,
  financiaCiencia,
  REG,
  cambiaElRegimen,
  expropiaEmpresa,
  expropiaLote,
  expropiaCasa,
  privatizaEmpresa,
  liberaLasAcciones,
  empiezaACotizar,
  emiteAcciones,
  vendeAFuturo,
  ruedaDeBolsa,
  cotizaEnBolsa,
  valorDelFondo,
  valorParaElHogar,
  paridadDeExportacion,
  miedoAExpropiacion,
  euforia: (W, x) => {
    W.bol.mood = x / 100;
    anotaNovedad(
      W,
      BANKS[1],
      x > 0 ? 'Corre la voz de que las acciones van a subir.' : 'Corre la voz de que las acciones van a caer.',
      x > 0 ? 'bien' : 'mal'
    );
    return true;
  },
  cupoDeCredito,
  compraDurable,
  shut: cierraBanco,
  balanzaComercial,
  wealthOf: patrimonioTotal,
  tarifa,
  PESO,
  DOLAR,
  USDK,
  plataAbreviada,
  BOOK,
  cambiaElClima,
  CLIMAS,
  empiezaRumor,
  rescataAlBanco,
  CORRIDAS,
  chocaElAuto,
  leRobanElAuto,
  vendeAuto,
  precioDeUsado,
  seguroDelAuto,
  cambiaCobertura,
  cambiaSeguroDeCasa,
  homeS,
  carQ,
  homeQ,
  COVER,
  autoAnda,
  danaCasa,
  danaEmpresa,
  precioDelDurable,
  reparteTodoIgual,
  precioPorCabeza,
  mueveElRodeo,
  pasaAOtroTrabajo,
  despide,
  consumoDeSiempre,
  consumoQueQuiere,
  cambiaConsumoDe,
  cambiaLaDieta,
  consumoMensual,
  cambiaLaComunidadDe,
  fondoComun,
  traeGenteDeOficio,
  buscanGenteDeOficio,
  fotoDeOficios,
  oficioDelPuesto,
  GUSTOS_DE_LA_CASA,
  gustoDeLaCasa,
  resumenDeGrupo,
  terrenosVacios,
  yieldH,
  gananciaEsperadaPorMaquinas,
  gananciaEsperadaPorLadrillos,
  INS,
  MATS,
  KAS,
  COSTO_DE_CASA,
  valorDeCasa,
  costoDeObra,
  casasLibres,
  compraUnaCasa,
  empiezaUnaObra,
  ofertasDeObra,
  trabajoEfectivo,
  rindePorInsumos,
  EXPORTACIONES,
  IMPORTACIONES,
  LIVE,
  digi,
  poliza,
  loQueSabeHacer,
  guardaBilletesEnCasa,
  billetesEnCasas,
  known,
  vaAMisa,
  todosLosVinculos,
  daPlataAOtraCasa,
  quienesAyudan,
  conocidoEnLaEmpresa,
  saldoEntreCasas,
  ENFERMEDADES,
  QUIEN_TRABAJA_EL_LOTE,
  arriendoDelLote,
  precioDelCampo,
  compraLote,
  pideAlFMI,
  invierteDesdeAfuera,
  valorDeEmpresa,
  mercadoLaboral,
  abreBusqueda,
  PUESTO_POR_EMPRESA,
  LEYES_DE_PRODUCTO,
  LEYES_DE_REGLA,
  RUBROS_QUE_SE_ABREN,
  hayLey,
  nombreDeLey,
  sancionaUnaLey,
  derogaUnaLey,
  SECT,
  fechaDelDia,
  diaDeLaFecha,
  MES,
  DIA,
  VIA,
  plan,
  costoDelViaje,
  cupoDeTarjeta,
  dolaresGuardados,
  DURABLES,
  hogaresHabitados,
  place,
  quienPresideLaEmpresa,
  patrimonioTotal,
  alquilerDe,
  precioDelDurable,
  costoDeTelefono,
  costoDePrepago,
  PRODUCTOS_DEL_PUEBLO,
  FAMILIAS,
  NODES,
  EMPRESAS,
  BANKS,
  HOGARES_INICIALES,
  hogares,
  DUEÑOS_INICIALES,
  LISTA_DE_PALANCAS,
  SACUDIDAS,
  ALCANCES,
  GRUPOS,
  FRONTERAS,
  DIETAS,
  pasaEnLaVida,
  costoDeLaCanasta,
  canastaRecordada,
  encarecimiento,
  subaDeSueldos,
  reglaPara,
  ponRegla,
  PRECIO_DE_PRODUCTOR,
  TC0,
  creaPueblo,
  pasaUnDia,
  revisaLasCuentas,
  patrimonioFinanciero,
  sacude,
  reglasIniciales,
  canastaBasica,
  alquilerComun,
  tasaPrestamo,
  tasaDeposito,
  empleadosDe,
  acotaEntre,
  sumaDe,
  presupuestoDeCasa,
  SITUACIONES,
  situacionArmada
};
globalThis.Motor = Motor;

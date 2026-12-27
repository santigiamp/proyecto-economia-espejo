/* Economía Espejo · Cierre de mes: índices, balanza, sectores y reglas automáticas. */
'use strict';

// ───────── cierre de mes ─────────
const patrimonioTotal = (W, casa) =>
  patrimonioFinanciero(W, casa) +
  sumaDe(
    Object.keys(W.own).map(firma =>
      W.pro.wk[firma]
        ? 0
        : (W.own[firma][casa] || 0) * (cotizaEnBolsa(W, firma) ? W.bol.p[firma] : Math.max(0, patrimonioFinanciero(W, firma)))
    )
  ) +
  W.land.o.filter(o => o === casa).length * W.land.p +
  sumaDe(hogares(W).map(otra => (W.a[otra].prop === casa && W.a[otra].lot !== 1 && W.a[otra].lot !== 3 ? valorDeCasa(W, otra) : 0))); // plata menos deudas, más su parte de las empresas, la tierra y las casas
function parteDeLosMasRicos(W, grupo) {
  const bienes = grupo.map(h => Math.max(0, patrimonioTotal(W, h))).sort((a, b) => b - a),
    total = sumaDe(bienes);
  return total ? (sumaDe(bienes.slice(0, Math.max(1, Math.round(grupo.length / 5)))) / total) * 100 : 0;
}
// Comercio con el exterior. Bienes y servicios que se venden y se compran afuera; el tercer dato dice si es un servicio
const EXPORTACIONES = [
  ['Exportación de petróleo', 'Petróleo y gas'],
  ['Exportación de aceite', 'Aceite'],
  ['Exportación de granos', 'Granos sin procesar'],
  ['Exportación agrícola', 'Verdura, fruta, lácteos y pan que sobran'],
  ['Exportación industrial', 'Máquinas'],
  ['Exportación de piedra y arena', 'Piedra y arena'],
  ['Venta de hacienda afuera', 'Animales en pie'],
  ['Exportación de software', 'Software', 1],
  ['Reaseguro cobrado', 'Reaseguro: lo que devuelve por siniestros', 1],
  ['Turistas', 'Turismo que llega', 1],
  ['Venta de energía afuera', 'Electricidad que sobra']
];
const IMPORTACIONES = [
  ['Importación', 'Productos de góndola'],
  ['Insumos importados', 'Insumos para producir y mercadería de los comercios'],
  ['Insumos de escuelas y oficinas', 'Útiles y muebles para el Estado'],
  ['Compra de hacienda afuera', 'Animales en pie'],
  ['Importación de equipos', 'Electro, celulares y autos'],
  ['Importación de máquinas', 'Máquinas para empresas'],
  ['Equipos de laboratorio', 'Equipos de laboratorio'],
  ['Importación de gas licuado', 'Gas licuado'],
  ['Energía comprada afuera', 'Electricidad'],
  ['Elementos de seguridad', 'Elementos de seguridad'],
  ['Compras fuera del pueblo', 'Compras de los hogares fuera del pueblo'],
  ['Gastos de viaje', 'Gastos de viaje', 1],
  ['Pasajes', 'Pasajes de avión', 1],
  ['Servicios digitales', 'Series, música y aplicaciones', 1],
  ['Reaseguro pagado', 'Reaseguro: seguros que se cubren afuera', 1],
  ['Software y fletes', 'Software y fletes de las empresas', 1],
  ['Apuestas y vicios', 'Apuestas y vicios', 1]
];
function balanzaComercial(W) {
  const afuera = W.flu.ext,
    redondea = x => +x.toFixed(1),
    gastos = {};
  for (const casa of hogares(W)) for (const clave in W.flu[casa].out) gastos[clave] = (gastos[clave] || 0) + W.flu[casa].out[clave];
  const imp = firma => {
    const flujo = W.flu[firma];
    let i = 0,
      insumos = 0;
    for (const clave in flujo.in) if (!EXO.has(clave) && clave !== 'Préstamo nuevo') i += flujo.in[clave];
    for (const clave of [
      'Insumos importados',
      'Importación de gas licuado',
      'Energía comprada afuera',
      'Importación de equipos',
      'Software y fletes',
      'Elementos de seguridad'
    ])
      insumos += flujo.out[clave] || 0;
    return i > 1 ? Math.min(1, insumos / i) : 0;
  };
  return {
    x: EXPORTACIONES.map(k => redondea(afuera.out[k[0]] || 0)),
    m: IMPORTACIONES.map(k => redondea(afuera.in[k[0]] || 0)),
    v: W.brv.map(redondea),
    l: W.loc.map(redondea),
    k: W.mk.map(redondea),
    a: W.matl.map(redondea),
    b: W.matx.map(redondea),
    s: LIVE.map(([nombre, claves, deQuien]) => {
      const total = sumaDe(claves.map(k => gastos[k] || 0));
      return [redondea(total), redondea(deQuien === 'ext' ? sumaDe(claves.map(k => afuera.in[k] || 0)) : total * imp(deQuien))];
    })
  };
}
function resumenDeGrupo(W, grupo) {
  // un grupo de hogares: cuántos son, ingreso por adulto, diferencia entre el quinto que más gana y el que menos gana, ahorro y compra completada
  if (!grupo.length) return [0, 0, 0, 0, 0];
  const ingresos = grupo.map(h => W.a[h].y / Math.max(0.3, W.a[h].ae)).sort((a, b) => a - b),
    quinto = Math.max(1, Math.round(grupo.length / 5));
  return [
    grupo.length,
    Math.round(sumaDe(ingresos) / grupo.length),
    +(sumaDe(ingresos.slice(-quinto)) / Math.max(1, sumaDe(ingresos.slice(0, quinto)))).toFixed(2),
    Math.round(sumaDe(grupo.map(h => W.a[h].dep)) / grupo.length),
    +((sumaDe(grupo.map(h => W.a[h].cov)) / grupo.length) * 100).toFixed(1)
  ];
}
// lo que un sector les paga a otros: se le resta a lo que vende
const COMPRAS_QUE_RESTAN_VALOR = new RegExp(
  [
    'compra',
    'Compra',
    'Import',
    'Insumos',
    'Nafta',
    'Electricidad',
    '^Gas$',
    '^Agua y',
    'Internet',
    'Manten',
    'Honorarios contables',
    'Limpieza',
    'Reparación',
    'Obras',
    'Elementos',
    'Arriendo',
    'Intereses de dep',
    'redesc'
  ].join('|')
);
function valorPorSector(W) {
  // valor agregado: lo que cada sector vende menos lo que les compra a otros; en el Estado, los sueldos
  const porSector = {};
  for (const sector in SECT) {
    let agregado = 0;
    for (const firma of SECT[sector]) {
      const flujo = W.flu[firma];
      if (sector === 'Estado' || firma === 'igl') agregado += (flujo.out.Sueldo || 0) + (flujo.out.Aguinaldo || 0);
      else {
        for (const clave in flujo.in)
          if (!/Dividendos|depósitos|Rescate|Ahorro|Aporte|Inversión|tierra$/.test(clave)) agregado += flujo.in[clave];
        for (const clave in flujo.out) if (COMPRAS_QUE_RESTAN_VALOR.test(clave)) agregado -= flujo.out[clave];
      }
    }
    porSector[sector] = agregado;
  }
  return porSector;
}
const tironDeSueldos = (W, empresa, persona) => {
  const z = W.tra && persona && persona.job !== 'igl' && W.tra[oficioDelPuesto(persona.job, persona)],
    porOficio = z ? ((z.p * W.r.s_sal) / 100) * (z.p < 0 ? 1 : 0.3) : 0;
  const fuerza = W.r.s_sal / 100,
    porVacantes = acotaEntre(0.22 - (empresa.cv === undefined ? 0.22 : empresa.cv), -0.15, 0.22) * fuerza * 0.6;
  return (
    porOficio +
    porVacantes +
    (empresa.op && empresa.of ? acotaEntre(empresa.of / subaDeSueldos(W, empresa.id) - 1, 0, 0.3) * 0.15 * Math.min(1, fuerza * 25) : 0)
  );
}; // un sueldo casi nunca baja en pesos, pero sube si falta gente
// la libreta de cada uno: un renglón por mes, con lo que importa según qué es
const BOOK = {
  hogar: ['dep', 'in', 'out', 'cov', 'deu', 'pat'],
  empresa: ['dep', 'rev', 'cos', 'emp', 'uso', 'res'],
  banco: ['deps', 'loans', 'enc', 'tom', 'emp', 'res'],
  gob: ['cta', 'in', 'out', 'deu', 'emp', 'res'],
  bc: ['usd', 'tc', 'pre', 'emp'],
  ext: ['exp', 'imp', 'neto'],
  iglesia: ['dep', 'in', 'out', 'fam', 'fon']
};
const redondeaCentavos = x => Math.round(x * 100) / 100,
  totF = flujos =>
    sumaDe(
      Object.entries(flujos)
        .filter(x => !EXO.has(x[0]) && !/Préstamo|Devolución entre|Dólares|dólares|FMI/.test(x[0]))
        .map(x => x[1])
    );
function libreta(W, id) {
  // cómo viene en lo que va del mes
  const cuenta = W.a[id],
    flujo = W.flu[id];
  if (!flujo || (cuenta.k === 'hogar' && !cuenta.np)) return null;
  const i = totF(flujo.in),
    salidas = totF(flujo.out),
    cuantos = empleadosDe(W, id).length;
  return cuenta.k === 'hogar'
    ? [
        cuenta.dep + (cuenta.cash || 0) + cuenta.usd * W.tc,
        i,
        salidas,
        cuenta.cov * 100,
        cuenta.loan + cuenta.hipo + cuenta.card,
        patrimonioTotal(W, id)
      ]
    : cuenta.k === 'empresa'
      ? [cuenta.dep, i, salidas, cuantos, Math.min(3, cuenta.util || 0) * 100, i - salidas]
      : cuenta.k === 'banco'
        ? [cuenta.deps, cuenta.loans, cuenta.res, cuenta.red, cuantos, i - salidas]
        : cuenta.k === 'gob'
          ? [cuenta.cta, i, salidas, W.a[BANKS[0]].bonos + W.a[BANKS[1]].bonos + cuenta.adel, cuantos, i - salidas]
          : cuenta.k === 'bc'
            ? [cuenta.usd, W.tc, W.a[BANKS[0]].red + W.a[BANKS[1]].red, cuantos]
            : cuenta.k === 'ext'
              ? [W.exp, W.imp, W.exp - W.imp]
              : [cuenta.dep, i, salidas, cuenta.fam || 0, W.fon ? W.fon.x : 0];
}
function anotaLibretas(W) {
  for (const id in W.a) {
    const cuenta = W.a[id],
      renglon = libreta(W, id);
    if (!renglon) {
      if (cuenta.k === 'hogar') delete W.eh[id];
      continue;
    }
    if (cuenta.k === 'empresa') renglon[1] = cuenta.rev || 0;
    (W.eh[id] = W.eh[id] || []).push(renglon.map(redondeaCentavos));
    if (W.eh[id].length > 60) W.eh[id].shift();
  }
  const historias = {};
  for (const persona of W.p) {
    const historia = W.ph[persona.id] || [];
    historia.push([redondeaCentavos(persona.w), redondeaCentavos(persona.edu), preguntas.estaEnfermo(persona) ? 1 : 0]);
    if (historia.length > 60) historia.shift();
    historias[persona.id] = historia;
  }
  W.ph = historias;
}
function cierraMes(W) {
  pasaElMesDeLaGente(W);
  const casas = hogaresHabitados(W);
  const activos = W.p.filter(p => p.t === 'activo'),
    parados = activos.filter(p => !p.job).length / Math.max(1, activos.length);
  const { comida, indice, inflacion } = actualizaPreciosDelMes(W);
  negociaSueldosDelMes(W, activos, casas);
  const ingresos = cierraCuentasDeLasCasas(W, casas);
  cierraCuentasDeLasFirmas(W);
  mideUsoDeCapacidad(W);
  racionaLoQueNoAlcanza(W);
  W.infra = acotaEntre(W.infra + (W.r.obp / 3300 - 1) * FIJO.inf, 0.8, 1.2);
  revisaDirectoriosDeLasFirmas(W);
  ajustaPlantaDeLosBancos(W, indice);
  ajustaPlantaDelEstado(W);
  ajustaPlantaDeLosServicios(W);
  ajustaPlantaDeLasFirmas(W);
  mercadoLaboral(W);
  mercadoDeTierras(W);
  if (esNacional(W)) pagaAlFMI(W);
  revisaLaPropiedad(W);
  if (W.hist.length === 11) for (const firma in W.bol.on) W.bol.p0[firma] = W.bol.p[firma];
  traeInversionDeAfuera(W);
  nombraIntendenteSiFalta(W);
  const caja = cierraCajaDelEstado(W);
  const delMes = { casas, activos, parados, comida, indice, inflacion, ingresos, ...caja };
  const ficha = armaFichaDelMes(W, delMes);
  publicaElMes(W, ficha, inflacion);
  vaciaContadoresDelMes(W, casas);
  aplicaReglasAutomaticas(W, ficha);
}
function pasaElMesDeLaGente(W) {
  revisaLaPropiedad(W);
  mesLocales(W);
  W.pro.exr *= 0.985;
  nacenTerneros(W);
  cumplenAños(W);
  saludDelMes(W);
  percancesDelMes(W);
  estudian(W);
  mudanzasDelMes(W);
  Ficha.animos(W);
}
function actualizaPreciosDelMes(W) {
  const reglas = W.r;
  const comida = canastaBasica(W) / sumaDe(PRODUCTOS_DEL_PUEBLO.map(g => g.q * g.p)),
    indice = 100 * (FIJO.cAli * comida + (FIJO.cNaf * W.pf) / PF0 + FIJO.cSer * servU(W) + (FIJO.cAlq * W.alqIdx * reglas.alq) / 140),
    inflacion = indice / W.cpi - 1;
  W.cpiP = W.cpi;
  W.cpi = indice;
  W.gIdx *= 1 + (inflacion * reglas.mov) / 100;
  if (++W.alqN >= reglas.aju) {
    W.alqN = 0;
    W.alqIdx = Math.max(W.alqIdx, indice / 100);
  }
  return { comida, indice, inflacion };
}
function negociaSueldosDelMes(W, activos, casas) {
  const reglas = W.r;
  const antes = W.wi || 1,
    empleados = activos.filter(p => p.job && p.w),
    pagaban = sumaDe(empleados.map(p => p.w));
  for (const persona of empleados) {
    // cada uno negocia con la inflación que ve en su casa; el empleador cede más si no consigue gente
    const cuenta = W.a[persona.h],
      empresa = W.a[persona.job],
      hayParado = deCasa(W, persona.h).some(q => q.t === 'activo' && !q.job),
      suya = cuenta.mem1
        ? canastaRecordada(cuenta) / sumaDe(PRODUCTOS_DEL_PUEBLO.map((g, i) => consumoMensual(cuenta, i) * cuenta.mem1[i])) - 1
        : 0; // misma canasta, precios de hoy contra los del mes pasado
    persona.w = Math.max(
      persona.w *
        (1 +
          ((suya * Math.max(0, reglaPara(W, 'par', persona.job) + trato(W, persona))) / 100) * (suya > 0 ? 1 : 0.2) +
          tironDeSueldos(W, empresa, persona) -
          (hayParado ? 0.002 : 0)),
      reglas.min * W.gIdx
    );
  }
  for (const casa of casas) W.a[casa].mem1 = W.a[casa].mem.slice();
  W.wi = antes * (pagaban ? sumaDe(empleados.map(p => p.w)) / pagaban : 1);
}
function cierraCuentasDeLasCasas(W, casas) {
  const ingresos = [];
  for (const casa of casas) {
    const cuenta = W.a[casa],
      x =
        sumaDe(Object.values(W.flu[casa].in)) -
        (W.flu[casa].out['Impuesto a los ingresos'] || 0) -
        (W.flu[casa].in.Herencia || 0) -
        (W.flu[casa].in['Premio del loto'] || 0) -
        (W.flu[casa].in['Dinero nuevo del Central'] || 0) -
        (W.flu[casa].in['Venta de dólares ahorrados'] || 0) -
        (W.flu[casa].in['Compra de tierra'] || 0) -
        (W.flu[casa].in['Compra de acciones'] || 0) -
        (W.flu[casa].in[EXI] || 0) -
        (W.flu[casa].in['Compra de casa'] || 0) -
        (W.flu[casa].in['Inversión extranjera directa'] || 0) -
        (W.flu[casa].in['Indemnización por accidente'] || 0) -
        (W.flu[casa].in['Ayuda para mudarse'] || 0);
    const propio = x - (W.flu[casa].out['Aporte al fondo común'] || 0);
    cuenta.y += (propio - cuenta.y) * 0.4;
    cuenta.fcs = (cuenta.fcs || 0) + ((cuenta.fc || 0) - (cuenta.fcs || 0)) * 0.4;
    cuenta.ing = propio;
    cuenta.wPrev = W.flu[casa].in.Sueldo || 0;
    cuenta.y12 = (cuenta.y12 || cuenta.y) * 0.92 + cuenta.y * 0.08;
    cuenta.fijo = canastaRecordada(cuenta) + gastoEnCuidados(W, casa) + facturas(W, cuenta) + alquilerDe(W, cuenta); // lo que le sale su compra de siempre y sus gastos fijos
    for (const cosa in cuenta.dur)
      if (--cuenta.dur[cosa] <= 0) {
        delete cuenta.dur[cosa];
        if (cosa === 'compu' && !conectan(W, casa)) cuenta.net = false;
        if (cosa === 'auto') cuenta.da = 0;
      }
    ingresos.push(cuenta.y / Math.max(0.3, cuenta.ae));
  }
  return ingresos;
}
function cierraCuentasDeLasFirmas(W) {
  for (const firma of firmas(W)) {
    const cuenta = W.a[firma],
      flujo = W.flu[firma];
    let i = 0,
      salidas = 0;
    for (const clave in flujo.in) if (!EXO.has(clave)) i += flujo.in[clave];
    for (const clave in flujo.out) if (!EXO.has(clave)) salidas += flujo.out[clave];
    cuenta.prof = i - salidas;
    cuenta.avp = (cuenta.avp === undefined ? cuenta.prof : cuenta.avp) * 0.85 + cuenta.prof * 0.15;
    cuenta.costM += (salidas - cuenta.costM) * 0.4;
    cuenta.rev = i;
    if (cuenta.warn) cuenta.warn--;
    if (cuenta.prof < 0 && cuenta.dep < cuenta.costM * 0.5) cuenta.bad++;
    else cuenta.bad = Math.max(0, cuenta.bad - 1);
  }
}
function mideUsoDeCapacidad(W) {
  const reglas = W.r;
  const campo = W.a[PAPEL.cooperativa],
    tienda = W.a[PAPEL.super],
    reparto = W.a[PAPEL.mayorista];
  campo.util = campo.useA / Math.max(1, campo.capA);
  tienda.util = W.volS / (Math.max(0.6, trabajoEfectivo(W, PAPEL.super)) * FIJO.capSup);
  reparto.util = W.volD / (Math.max(0.6, trabajoEfectivo(W, PAPEL.mayorista)) * FIJO.capDis);
  reparto.volR = acotaEntre(W.volD / (13000 * talla(W)), 0.3, 2);
  W.a[PAPEL.combustible].util = (reglas.ext / 100) * 0.85;
  W.a[PAPEL.inmobiliaria].util = 0.8;
  for (const firma of deT(W, DATOS_DE_EMPRESA))
    if (DATOS_DE_EMPRESA[firma].prod)
      W.a[firma].util = W.a[firma].rev / (Math.max(0.6, trabajoEfectivo(W, firma)) * DATOS_DE_EMPRESA[firma].prod * W.px[firma]);
    else if (firma === PAPEL.telefonia || firma === PAPEL.colectivo) W.a[firma].util = 0.85;
  W.a.luz.util = W.luz.gen ? W.luz.gen / (2500 * talla(W)) : 0.8;
  W.a.agua.util = acotaEntre(0.8 / Math.max(0.3, 1 - corte(W, 'agua')), 0, 1.5);
  W.a.gas.util = 0.8;
}
function racionaLoQueNoAlcanza(W) {
  for (const firma of deT(W, DATOS_DE_EMPRESA))
    if (DATOS_DE_EMPRESA[firma].prod) {
      const cuenta = W.a[firma],
        demanda = W.dmd[firma] || [0, 0],
        capacidad = Math.max(0.6, trabajoEfectivo(W, firma)) * DATOS_DE_EMPRESA[firma].prod * W.px[firma];
      cuenta.ud = (cuenta.rev + demanda[0] - demanda[1]) / capacidad;
      W.falS[firma] = demanda[0] > 1 ? 1 - demanda[1] / demanda[0] : 0;
      const alcanza = Math.min(1, 1.1 / Math.max(0.01, cuenta.ud)),
        parte = ajusteDe(W, rubro(firma)) / 100;
      W.rat[firma] = parte >= 1 ? 1 : parte <= 0 ? alcanza : 1 - (1 - alcanza) * (1 - parte);
    }
  W.dmd = {};
}
function revisaDirectoriosDeLasFirmas(W) {
  for (const firma of [...firmas(W), ...BANKS]) {
    if (W.a[firma].shut) continue;
    armaElDirectorio(W, firma);
    if (W.a[firma].k === 'empresa') reuneAlDirectorio(W, firma);
  }
  if (!empleadosDe(W, 'igl').length) contrata(W, 'igl');
}
function ajustaPlantaDeLosBancos(W, indice) {
  for (const banco of BANKS) {
    // un banco agranda o achica su planta según el tamaño de su negocio
    const cuenta = W.a[banco];
    if (cuenta.shut) continue;
    const tamaño = ((cuenta.deps + cuenta.loans) / indice) * 100;
    if (!cuenta.v0) {
      cuenta.v0 = tamaño;
      cuenta.n00 = cuenta.n0;
    }
    const planta = Math.max(1, Math.round(cuenta.n00 * Math.pow(tamaño / cuenta.v0, 0.6)));
    cuenta.strain =
      Math.sign(planta - cuenta.n0) * (Math.sign(cuenta.strain) === Math.sign(planta - cuenta.n0) ? Math.abs(cuenta.strain) + 1 : 1);
    if (planta !== cuenta.n0 && Math.abs(cuenta.strain) >= 4) {
      cuenta.n0 += Math.sign(planta - cuenta.n0);
      cuenta.strain = 0;
    }
  }
}
function ajustaPlantaDelEstado(W) {
  const reglas = W.r;
  const estatales = empleadosDe(W, 'gob').length,
    estado = W.a.gob;
  estado.op = Math.max(0, Math.min(1, reglas.car + reglaPara(W, 'pla', 'gob') - estatales));
  if (estado.op && !estado.of) estado.of = 1;
  if (!estado.op) {
    estado.opd = 0;
    estado.of = subaDeSueldos(W, 'gob');
  }
  if (estatales > reglas.car + reglaPara(W, 'pla', 'gob')) despide(W, 'gob');
}
function ajustaPlantaDeLosServicios(W) {
  for (const empresa of STEADY) {
    const cuenta = W.a[empresa];
    if (cuenta.shut) continue;
    const planta = Math.max(1, cuenta.n0 + reglaPara(W, 'pla', empresa)),
      cuantos = empleadosDe(W, empresa).length,
      faltan = planta - cuantos;
    if (faltan > (cuenta.op || 0)) abreBusqueda(W, empresa, faltan - (cuenta.op || 0));
    else cuenta.op = Math.max(0, faltan);
    if (faltan < 0 && !W.pro.wk[empresa]) despide(W, empresa);
  }
}
function ajustaPlantaDeLasFirmas(W) {
  const reglas = W.r;
  for (const firma of firmas(W)) {
    const cuenta = W.a[firma];
    if (STEADY.includes(firma)) continue;
    const x = reglaPara(W, 'pla', firma) - (cuenta.plx || 0);
    if (x > 0) {
      abreBusqueda(W, firma, x);
      cuenta.plx = (cuenta.plx || 0) + x;
    } else if (x < 0) {
      if (cuenta.op > 0) cuenta.op--;
      else despide(W, firma);
      cuenta.plx = (cuenta.plx || 0) - 1;
    }
    if (!empleadosDe(W, firma).length && !cuenta.op) {
      abreBusqueda(W, firma, 1);
      continue;
    }
    if (cuenta.cri) {
      if (planta(W, firma)) continue;
    }
    if (cuenta.bad >= 3) {
      cuenta.op = 0;
      despide(W, firma);
      cuenta.bad = 0;
      cuenta.strain = 0;
      continue;
    }
    const tira = cuenta.util > reglas.s_aum / 100 ? 1 : cuenta.util < reglas.s_des / 100 ? -1 : 0;
    cuenta.strain = tira ? (Math.sign(cuenta.strain) === tira ? cuenta.strain + tira : tira) : 0;
    if (cuenta.strain >= 2 && !cuenta.op && cuenta.pol !== 'caja' && cuenta.dep > cuenta.costM * 0.4) {
      abreBusqueda(W, firma, 1, ': no da abasto');
      cuenta.strain = 0;
    }
    if (cuenta.strain <= -3) {
      cuenta.op = 0;
      despide(W, firma);
      cuenta.strain = 0;
    }
  }
}
function traeInversionDeAfuera(W) {
  const reglas = W.r;
  if (tiraDado(W, 'ied') < ((FIJO.ied * (1 - miedoAExpropiacion(W)) * reglas.ied) / 100) * (0.25 + (0.75 * reglas.cue) / 100)) {
    const elegidas = EMPRESAS.filter(f => (W.a[f].avp || 0) > 60 && (W.own[f].ext || 0) < 0.9)
      .sort((a, b) => W.a[b].avp / valorDeEmpresa(W, b) - W.a[a].avp / valorDeEmpresa(W, a))
      .slice(0, 4);
    if (elegidas.length) {
      const firma = elegidas[Math.floor(tiraDado(W, 'cual') * elegidas.length * 0.999)];
      invierteDesdeAfuera(
        W,
        firma,
        tiraDado(W, 'modo') < 0.5 ? 'compra' : 'amplia',
        (valorDeEmpresa(W, firma) / W.tc) * (0.15 + 0.35 * tiraDado(W, 'monto'))
      );
    }
  }
}
function nombraIntendenteSiFalta(W) {
  if (!W.p.some(p => p.pos === 'Intendente')) {
    const persona = empleadosDe(W, 'gob').sort((a, b) => (place(b) === 'gob') - (place(a) === 'gob') || b.edu - a.edu)[0];
    if (persona) {
      persona.pos = 'Intendente';
      anotaNovedad(W, 'gob', `${persona.n} ${persona.ap} asume la intendencia.`, 'regla');
    }
  }
}
function cierraCajaDelEstado(W) {
  const flujoEstado = W.flu.gob,
    entro =
      sumaDe(Object.values(flujoEstado.in)) -
      (flujoEstado.in[FMI] || 0) -
      (flujoEstado.in['Venta de tierra fiscal'] || 0) -
      (flujoEstado.in['Venta de empresas del Estado'] || 0),
    salio = sumaDe(Object.values(flujoEstado.out)) - (flujoEstado.out[FMIC] || 0),
    saldo = entro - salio,
    A = W.a.gob;
  let sobra = A.cta - salio * 0.5;
  if (sobra > 0) {
    const x = Math.min(A.adel, sobra * 0.5);
    A.adel -= x;
    A.cta -= x;
    if (!esNacional(W)) W.a.ext.cta += x;
    sobra -= x;
    for (const banco of BANKS) {
      const y = Math.min(W.a[banco].bonos, sobra * 0.4);
      W.a[banco].bonos -= y;
      W.a[banco].res += y;
      A.cta -= y;
    }
  }
  return { entro, salio, saldo };
}
function mideInversionDelMes(W) {
  const sumaSalidas = (firma, claves) => sumaDe(claves.map(k => W.flu[firma].out[k] || 0)),
    inversion =
      sumaDe(
        firmas(W).map(empresa =>
          sumaSalidas(empresa, ['Compra de máquinas', 'Obras en la empresa', 'Importación de máquinas', 'Mantenimiento de máquinas'])
        )
      ) +
      sumaDe(hogares(W).map(h => sumaSalidas(h, ['Construcción de viviendas', 'Asfalto de la calle']))) +
      sumaSalidas('gob', [
        'Obra pública',
        'Construcción de viviendas',
        'Piedra y arena para las calles',
        'Insumos de escuelas y oficinas',
        'Insumos del hospital',
        'Limpieza',
        'Internet y teléfono',
        'Nafta y gasoil',
        'Electricidad',
        'Agua y cloacas',
        'Gas',
        'Reparación de vehículos'
      ]); // lo que se construye o equipa, y las compras del Estado
  return inversion;
}
function armaFichaDelMes(W, delMes) {
  const { casas, activos, comida, indice, ingresos } = delMes;
  const ordenados = ingresos.slice().sort((a, b) => a - b),
    desigualdad = sumaDe(ordenados.map((x, i) => (2 * (i + 1) - ordenados.length - 1) * x)) / (ordenados.length * sumaDe(ordenados));
  const inversion = mideInversionDelMes(W);
  const producto = W.cons + W.gw + inversion + W.exp - W.imp,
    sueldoMedio = sumaDe(activos.map(p => p.w)) / Math.max(1, activos.filter(p => p.job && p.w).length);
  const ficha = {
    ...anotaLaEconomia(W, { ...delMes, inversion, producto, sueldoMedio, desigualdad }),
    ...anotaLaGente(W, casas, activos),
    ...anotaBienes(W, casas)
  };
  Object.assign(ficha, anotaSeguros(W, casas), anotaServiciosDelMes(W));
  W.bol.v = W.bol.vm;
  W.bol.vm = 0;
  ficha.aho =
    (sumaDe(casas.map(casa => W.a[casa].dep + (W.a[casa].cash || 0) + (W.a[casa].froz || 0) + (W.a[casa].usd || 0) * W.tc)) /
      casas.length /
      indice) *
    100;
  ficha.com = (W.conS || 0) / comida;
  ficha.gan = (sumaDe(firmas(W).map(f => W.a[f].prof || 0)) / indice) * 100; // sin inflación: ahorro medio, compras en el súper y ganancias
  return ficha;
}
function anotaLaEconomia(W, datos) {
  const { parados, comida, indice, inflacion, entro, salio, saldo, inversion, producto, sueldoMedio, desigualdad } = datos;
  const reglas = W.r,
    A = W.a.gob;
  return {
    m: fechaDelDia(W.day).n,
    neto: W.exp - W.imp,
    cpi: indice,
    pi: inflacion * 100,
    gdp: producto,
    gdpR:
      (W.conS || 0) / comida +
      (W.cons - (W.conS || 0) + inversion) / (sumaDe(Object.values(W.px)) / Object.keys(W.px).length) +
      W.gw / W.wi +
      ((W.exp - W.imp) * TC0) / W.tc, // cada componente con su propio precio
    un: parados * 100,
    wr: (sueldoMedio / indice) * 100,
    res: saldo,
    resP: (saldo / producto) * 100,
    gin: entro,
    gout: salio,
    base: W.a[BANKS[0]].res + W.a[BANKS[1]].res + billetesEnCasas(W),
    m2: W.a[BANKS[0]].deps + W.a[BANKS[1]].deps,
    cred: W.a[BANKS[0]].loans + W.a[BANKS[1]].loans,
    fx: A.fx || 0,
    lp: W.land.p,
    le: W.land.o.filter(o => o === 'ext').length,
    own: (sumaDe(firmas(W).map(f => W.own[f].ext || 0)) / firmas(W).length) * 100,
    deuda: W.a[BANKS[0]].bonos + W.a[BANKS[1]].bonos + A.adel,
    usd: W.a.bc.usd,
    tc: W.tc,
    gini: desigualdad,
    tasa: reglas.tasa,
    emi: W.emi,
    exp: W.exp,
    imp: W.imp
  };
}
function anotaLaGente(W, casas, activos) {
  return {
    pers: W.p.length,
    falt: W.miss.filter(x => x > 10).length,
    edu: sumaDe(activos.map(p => p.edu)) / Math.max(1, activos.length),
    compu: (casas.filter(h => W.a[h].dur.compu && W.a[h].net).length / casas.length) * 100,
    top: parteDeLosMasRicos(W, casas),
    mu: W.dead.length,
    vac: sumaDe([...firmas(W), ...BANKS, 'bc', 'gob'].map(e => W.a[e].op || 0)),
    ed: [
      sumaDe(W.p.map(p => p.t === 'menor')),
      sumaDe(W.p.map(p => p.t === 'activo' || p.t === 'inactivo')),
      sumaDe(W.p.map(p => p.t === 'jubilado'))
    ],
    sick: W.p.filter(preguntas.estaEnfermo).length,
    trt: W.p.filter(preguntas.estaEnTratamiento).length,
    inv: sumaDe(
      firmas(W).map(
        firma =>
          (W.flu[firma].out['Compra de máquinas'] || 0) +
          (W.flu[firma].out['Obras en la empresa'] || 0) +
          (W.flu[firma].out['Importación de máquinas'] || 0)
      )
    ),
    nc: W.newCred,
    efe: billetesEnCasas(W),
    qb: W.qb,
    qv: W.qv * 100,
    club: W.club.vol
  };
}
function anotaBienes(W, casas) {
  return {
    froz: sumaDe([...HOGARES_INICIALES, ...firmas(W)].map(h => W.a[h].froz || 0)),
    esp: W.p.filter(preguntas.sigueEsperandoTurno).length,
    lent: sumaDe(W.lent.map(l => l.x)),
    gp: W.ps.map(x => +x.toFixed(2)),
    gq: W.sale.map(x => +x.toFixed(1)),
    gi: W.brt.map(x => +x.toFixed(1)),
    tb: balanzaComercial(W),
    tra: Object.fromEntries(Object.entries(W.tra || {}).map(([k, z]) => [k, [z.n, z.u, z.v, Math.round(z.w)]])),
    co: [true, false].map(clave =>
      resumenDeGrupo(
        W,
        casas.filter(h => preguntas.esDeLaParroquia(W, h) === clave)
      )
    ),
    fon: W.fon ? Math.round(W.fon.x) : 0,
    hp: W.hp,
    viv: hogares(W).filter(h => !W.a[h].lot).length,
    own1: (hogaresHabitados(W).filter(h => !W.a[h].alq).length / hogaresHabitados(W).length) * 100,
    hs: W.hs,
    herd: W.herd[PAPEL.estancia] + W.herd[PAPEL.cooperativa],
    va: valorPorSector(W),
    card: sumaDe(casas.map(h => W.a[h].card)),
    usdh: dolaresGuardados(W),
    giro:
      Object.entries(W.flu.ext.in).reduce(
        (suma, [clave, monto]) =>
          suma + (/Import|Insumos|Elementos|Software|digitales|seguro$|Compras fuera|vicios/.test(clave) ? 0 : monto),
        0
      ) / W.tc
  };
}
function anotaSeguros(W, casas) {
  return {
    aut: casas.filter(h => W.a[h].dur.auto).length,
    sin: sumaDe([...casas, ...firmas(W), ...BANKS].map(f => (W.flu[f] ? W.flu[f].in['Siniestro pagado'] || 0 : 0))),
    pri: sumaDe(
      Object.entries(W.flu[PAPEL.seguros].in)
        .filter(x => /^Seguros/.test(x[0]))
        .map(x => x[1])
    ),
    dan: sumaDe(casas.map(h => (W.a[h].da || 0) + (W.a[h].dc || 0))),
    miedo: W.fear * 100
  };
}
function anotaServiciosDelMes(W) {
  return {
    ix: indiceDeLaBolsa(W),
    gra: W.bol.gr.p,
    vb: W.bol.vm,
    ava: Object.keys(W.sci.av).length,
    emb: W.luz.emb * 100,
    lcut: (W.luz.mv || 0) * 100,
    aq: (W.agua.qv === undefined ? 1 : W.agua.qv) * 100,
    acut: (W.agua.mv || 0) * 100,
    gcut: corte(W, 'gas') * 100,
    gst: W.gnl.st / Math.max(1, W.gnl.d),
    sv: Object.fromEntries(
      AJUSTAN_PRECIO.map(firma => [
        firma,
        [
          +(UTIL.includes(firma) ? tarU(W, firma) : W.px[firma]).toFixed(3),
          Math.round((W.a[firma].rev || 0) / Math.max(0.05, UTIL.includes(firma) ? tarU(W, firma) : W.px[firma])),
          +(
            (firma === 'luz' ? W.luz.mv || 0 : firma === 'agua' ? W.agua.mv || 0 : firma === 'gas' ? corte(W, 'gas') : W.falS[firma] || 0) *
            100
          ).toFixed(1)
        ]
      ])
    ),
    gmi: W.miss.map(x => Math.round(x)),
    gem: [...firmas(W), ...BANKS].filter(f => (W.own[f].gob || 0) > 0.5).length
  };
}
function publicaElMes(W, ficha, inflacion) {
  W.hist.push(ficha);
  if (W.hist.length > 360) W.hist.shift();
  anotaLibretas(W);
  if (W.log) {
    const anterior = W.hist[W.hist.length - 2];
    if (inflacion > 0.1 && (!anterior || anterior.pi <= 10))
      anotaNovedad(W, PAPEL.super, `Los precios subieron ${(inflacion * 100).toFixed(0)}% en un mes.`, 'mal');
    if (ficha.falt >= 4 && (!anterior || anterior.falt < 4))
      anotaNovedad(W, PAPEL.super, `Góndolas vacías: faltan ${ficha.falt} productos.`, 'mal');
  }
  cierraLibros(W);
}
function vaciaContadoresDelMes(W, casas) {
  W.pairs = W.pairN;
  W.pairN = {};
  W.missP = W.miss;
  W.sale = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  W.brt = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  W.brv = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  W.loc = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  W.mk = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  W.matl = MATS.map(() => 0);
  W.matx = MATS.map(() => 0);
  W.hs = 0;
  W.miss = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  W.prev = W.flu;
  W.flu = {};
  for (const id in W.a) W.flu[id] = { in: {}, out: {} };
  for (const casa of casas)
    W.a[casa].cons = sumaDe(
      Object.entries(W.prev[casa].out)
        .filter(x => !/Impuesto|Interes|Herencia|Ayuda|ahorrar|Aporte|tierra|acciones|empresas del/.test(x[0]))
        .map(x => x[1])
    );
  W.cons = W.conS = W.gw = W.exp = W.imp = W.emi = W.newCred = W.made = 0;
}
function aplicaReglasAutomaticas(W, ficha) {
  const reglas = W.r;
  // reglas automáticas: si [indicador] [>|<] [valor] → [palanca] [sube|baja|fija] [monto]
  for (const regla of W.auto) {
    const medido = ficha[regla.i],
      palanca = LISTA_DE_PALANCAS.find(l => l.id === regla.l);
    if (!palanca || !(regla.c === '>' ? medido > regla.v : medido < regla.v)) continue;
    const actual = regla.a && W.ov[regla.l] && W.ov[regla.l][regla.a] !== undefined ? W.ov[regla.l][regla.a] : reglas[regla.l],
      nuevo = acotaEntre(regla.o === '=' ? regla.x : actual + (regla.o === '+' ? regla.x : -regla.x), palanca.min, palanca.max);
    if (nuevo !== actual) {
      ponRegla(W, regla.l, nuevo, regla.a);
      regla.n = (regla.n || 0) + 1;
      anotaNovedad(
        W,
        W.a[palanca.a] ? palanca.a : 'gob',
        `Regla automática: ${palanca.l} pasa a ${+nuevo.toFixed(1)} ${palanca.u}.`,
        'regla'
      );
    }
  }
}

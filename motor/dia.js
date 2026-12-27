/* Economía Espejo · Lo que pasa en un día, en orden. */
'use strict';

const EXO = new Set([
  'Compra de casa',
  'Inversión extranjera directa',
  'Compra de tierra',
  'Venta de tierra fiscal',
  'Aporte de los dueños',
  'Dividendos',
  'Impuesto a las ganancias',
  'Compra de acciones',
  'Emisión de acciones',
  'Venta de empresas del Estado',
  EXI
]);
const deFlota = W => !!W.r.flo && !W.r.cra; // una suba programada también es ponerle precio
function flota(W) {
  // el precio lo hacen los dólares que hay: si vienen faltando sube, si vienen sobrando baja, con la misma fuerza para los dos lados
  const dolares = Math.max(1, W.a.bc.usd),
    flote = (W.fl = W.fl || { u: Math.max(dolares, W.usd0 * 0.6), t: W.tc, m: dolares });
  flote.m += (dolares - flote.m) / FIJO.dMem;
  const meta = flote.t * Math.pow(flote.u / Math.max(flote.m, flote.u * 0.02), FIJO.dFlo);
  ponPrecioDelDolar(W, W.tc * (1 + acotaEntre((meta / W.tc - 1) * 0.04, -0.02, 0.02)));
}
function dolar(W, modo, x) {
  // cómo se maneja el dólar: k es 'flota', 'fijo' (x: a cuántos pesos; vacío, al de hoy) o 'sube' (x: % por mes)
  const alDeHoy = (W.tc / TC0) * DOLAR;
  if (modo === 'flota') {
    if (deFlota(W)) return false;
    ponRegla(W, 'flo', 1);
    ponRegla(W, 'cra', 0);
    delete W.fl;
    anotaNovedad(W, 'bc', 'El dólar pasa a flotar: su precio sale de cuántos dólares entran y salen.', 'regla');
    return true;
  }
  if (modo === 'sube') {
    const porMes = acotaEntre(aNumero(x), 0.5, 20);
    ponRegla(W, 'flo', 0);
    ponRegla(W, 'cra', porMes);
    anotaNovedad(W, 'bc', `El dólar va a subir ${porMes}% por mes.`, 'regla');
    return true;
  }
  const fijado = Number.isFinite(aNumero(x)) && aNumero(x) > 0 ? acotaEntre(aNumero(x), alDeHoy * 0.3, alDeHoy * 5) : alDeHoy;
  ponRegla(W, 'flo', 0);
  ponRegla(W, 'cra', 0);
  if (Math.abs(fijado / alDeHoy - 1) > 1e-4) ponPrecioDelDolar(W, (fijado / DOLAR) * TC0);
  W.shock.dev = 0;
  anotaNovedad(W, 'bc', `El Banco Central fija el dólar en $ ${Math.round(fijado)}.`, fijado > alDeHoy * 1.01 ? 'mal' : 'regla');
  return true;
}
function empiezaElMes(W, hoy) {
  const { dia } = hoy;
  for (const entidad of ['gob', ...BANKS]) if (dia === 1) subaDeSueldos(W, entidad);
  if (dia === 1) {
    W.volS = 0;
    W.volD = 0;
    W.a[PAPEL.cooperativa].capA = 0;
    W.a[PAPEL.cooperativa].useA = 0;
  }
}
function mueveElDolar(W, hoy) {
  const { reglas } = hoy;
  if (!deFlota(W)) {
    delete W.fl;
    if (reglas.cra) ponPrecioDelDolar(W, W.tc * Math.pow(1 + reglas.cra / 100, 1 / 30));
  } else if (esNacional(W)) flota(W);
  if (!deFlota(W) && esNacional(W) && !W.shock.dev && !(W.a.bc.li >= W.day) && W.a.bc.usd < W.usd0 * FIJO.dPis) {
    ponPrecioDelDolar(W, W.tc * FIJO.dSal);
    W.shock.dev = 60;
    anotaNovedad(W, 'bc', 'Se agotaron las reservas: el Central no pudo sostener el dólar y devaluó 35%.', 'mal');
  } // si lo decide quien dirige el Central (a.li: hasta qué día), no salta solo
}
function renuevaCupos(W, hoy) {
  const { dia, casas } = hoy;
  if (dia === 1) {
    for (const casa of casas) W.a[casa].cq = reglaPara(W, 'cup', casa) * deCasa(W, casa).filter(p => p.age >= 18).length;
    planeanVacaciones(W, casas);
  }
}
// el campo produce, se reponen las góndolas y a quien le toca cambia precios
function abasteceElPueblo(W) {
  produce(W);
  if (W.day % 3 === 0) abasteceElSuper(W);
  if (W.day % 5 === 0) abasteceLaDistribuidora(W);
  firmas(W).forEach((f, i) => {
    if (W.day % 7 === i % 7) traslado(W, f);
  });
  const empresa = { 1: PAPEL.combustible, 2: PAPEL.cooperativa, 4: PAPEL.mayorista, 6: PAPEL.super }[W.day % 7];
  if (empresa) cambiaPrecios(W, empresa);
  else if (W.day % 7 === 5) ajustaPreciosDeServicios(W);
  else if (W.day % 7 === 3) cocinaElBar(W);
}
function liberaDepositos(W) {
  for (const id in W.a) {
    const cuenta = W.a[id];
    if (cuenta.froz > 0) {
      const x = Math.min(cuenta.froz - (cuenta.cz || 0), cuenta.fq || 0);
      cuenta.froz -= x;
      cuenta.dep += x;
    }
  }
}
function pagaAsignaciones(W) {
  for (const persona of W.p) {
    if (persona.t === 'jubilado') pagaPrestacion(W, persona.h, reglaPara(W, 'jub', persona.h) * W.gIdx, 'Jubilación', persona.n);
    else if (persona.t === 'menor') pagaPrestacion(W, persona.h, reglaPara(W, 'auh', persona.h) * W.gIdx, 'Asignación por hijo', persona.n);
    else if (persona.t === 'activo' && !persona.job)
      pagaPrestacion(W, persona.h, reglaPara(W, 'seg', persona.h) * W.gIdx, 'Seguro de desempleo', persona.n);
  }
}
function pagaSueldos(W) {
  pagaLaNomina(W);
  if (esNacional(W)) pagaElEstado(W, 'bc', sumaDe(empleadosDe(W, 'bc').map(p => p.w)), 'Presupuesto del Banco Central');
}
function pagaAguinaldos(W) {
  for (const persona of W.p.slice())
    if (persona.job) {
      const x = persona.w / 2,
        nombre = persona.n;
      if (persona.job === 'gob') {
        pagaElEstado(W, persona.h, x, 'Aguinaldo', nombre);
        W.gw += x;
      } else if (tieneCuentaPropia(W.a[persona.job])) pagaA(W, persona.job, persona.h, reunePlata(W, persona.job, x), 'Aguinaldo', nombre);
      else pagaA(W, persona.job, persona.h, x, 'Aguinaldo', nombre);
    }
}
function guardaAhorros(W, hoy) {
  const { reglas, casas } = hoy;
  for (const casa of casas) {
    eligeDondeAhorrar(W, casa);
    const cuenta = W.a[casa],
      efectivo = cuenta.cash || 0,
      parte =
        reglas.tru || reglas.cor || W.a[cuenta.bank].seco
          ? 0
          : Math.max(reglaPara(W, 'col', casa) / 100, 0.5 * W.fear, cuenta.ran && W.day - cuenta.ran < 75 ? 0.7 : 0),
      quiere = parte * Math.max(0, cuenta.dep + efectivo - 0.8 * (cuenta.fijo || 400)),
      x = (quiere - efectivo) * (quiere > efectivo ? 0.5 : 1);
    if (Math.abs(x) > 5) guardaBilletesEnCasa(W, casa, x);
  }
}
function recibeTuristas(W, hoy) {
  const { fecha, reglas } = hoy;
  const x = pagaA(
    W,
    'ext',
    PAPEL.bar,
    ((((420 * reglas.tur) / 100) * (fecha.m < 2 || fecha.m === 6 ? 2 : 0.7) * visitas(W) * W.tc) / TC0) *
      Math.pow(W.tc / TC0 / W.px[PAPEL.bar], 0.8),
    'Turistas'
  );
  W.exp += x;
  W.a[PAPEL.bar].iva += (x * reglas.iva) / (100 + reglas.iva);
}
function gastaEnGustos(W, hoy) {
  const { casas } = hoy;
  for (const casa of casas) {
    const cuenta = W.a[casa],
      vicio = reglaPara(W, 'vic', casa);
    if (vicio) {
      gastaAfuera(W, casa, Math.min((cuenta.y * vicio) / 100, cuenta.dep * 0.8), 'Apuestas y vicios');
    }
    for (const [x, comercio, concepto] of Ficha.tapa(W, casa)) {
      const y = Math.min(x, cuenta.dep * 0.5);
      if (comercio === 'ext') gastaAfuera(W, casa, y, concepto);
      else vendeAlHogar(W, casa, comercio, y, concepto);
    }
  }
}
function compraRemedios(W, hoy) {
  const { casas } = hoy;
  for (const casa of casas)
    if (saleA(W, casa, 'rem')) {
      const costo = gastoEnCuidados(W, casa);
      if (costo) vendeAlHogar(W, casa, PAPEL.remedios, reunePlata(W, casa, costo), 'Remedios y cuidados');
    }
}
function juntaVecinos(W, hoy) {
  const { casas } = hoy;
  cambianAmistades(W);
  seAcercan(W);
  for (const casa of casas) W.a[casa].nt = quienesAyudan(W, casa).length;
  ayudasEntreCasas(
    W,
    casas.filter(h => W.a[h].np)
  );
}
function recuerdaDepositos(W) {
  for (const banco of BANKS) {
    const z = W.a[banco];
    z.dr = z.dr ? z.dr + (z.deps - z.dr) * 0.002 : z.deps;
  }
}
function mueveElClub(W, hoy) {
  const { fecha, reglas, casas } = hoy;
  if (fecha.wd === 6) {
    if (reglas.clu) club(W, casas);
    else if (W.club.n) {
      W.club = { n: 0, vol: 0, l: [] };
      for (const casa of casas) W.a[casa].club = 0;
    }
  }
}
function rescataBonos(W, hoy) {
  const { reglas } = hoy;
  const actividad = W.cons + W.gw;
  W.qv += (acotaEntre(1.02 - (0.55 * W.qb) / Math.max(1, actividad), 0.35, 1) - W.qv) * 0.5;
  if (!reglas.bon)
    for (const id in W.a) {
      const cuenta = W.a[id];
      if (cuenta.qb > 0.01) {
        const x = cuenta.qb < 5 ? cuenta.qb : cuenta.qb * 0.15;
        pagaElEstado(W, id, x, 'Rescate de bonos');
        cuenta.qb -= x;
        cuenta.cum -= x;
        W.qb -= x;
        W.a.gob.cum += x;
      }
    }
}
function donanALaIglesia(W, hoy) {
  const { casas } = hoy;
  for (const casa of casas)
    if (saleA(W, casa, 'don')) {
      const cuenta = W.a[casa],
        x = pagaA(
          W,
          casa,
          'igl',
          Math.min(
            ((dona(W, casa) * Ficha.mano(W, casa) * reglaPara(W, 'sol', casa)) / 100) *
              cuenta.y *
              (W.a.igl.dep > 4 * austero(W) ? 0.15 : 1) *
              (cuenta.cov < 0.9 ? 0.3 : 1),
            Math.max(0, cuenta.dep - 0.1 * (cuenta.fijo || 400)) * 0.3
          ),
          'Donativo a la iglesia'
        );
      W.cons += x;
    }
}
function cobraAbonos(W, hoy) {
  const { reglas, casas } = hoy;
  // abonos: el que no paga se queda sin internet o sin prepaga
  for (const casa of casas) {
    const cuenta = W.a[casa],
      costo = costoDeTelefono(W, cuenta),
      x = vendeAlHogar(W, casa, PAPEL.telefonia, Math.min(costo, cuenta.dep), 'Internet y teléfono');
    cuenta.net = costo > 0 && x > costo * 0.9;
    const prepaga = costoDePrepago(W, cuenta),
      B = presupuestoDeCasa(W, cuenta);
    cuenta.prep = hay(W, PAPEL.clinica) && cuenta.dep > prepaga * 2 && (cuenta.prep ? B.extra > 0 : B.extra > prepaga * 2.2);
    if (cuenta.prep) vendeAlHogar(W, casa, PAPEL.clinica, prepaga, 'Prepaga');
  }
  for (const empresa of [...firmas(W), ...BANKS])
    if (empresa !== PAPEL.telefonia && !W.a[empresa].shut) {
      const x = 24 * W.px[PAPEL.telefonia],
        y = pagaA(W, empresa, PAPEL.telefonia, tieneCuentaPropia(W.a[empresa]) ? Math.min(x, W.a[empresa].dep) : x, 'Internet y teléfono');
      W.a[PAPEL.telefonia].iva += (y * reglas.iva) / (100 + reglas.iva);
    }
  pagaElEstado(W, PAPEL.telefonia, 60 * W.px[PAPEL.telefonia], 'Internet y teléfono');
}
function pagaDigitales(W, hoy) {
  const { casas } = hoy;
  for (const casa of casas) {
    const cuenta = W.a[casa],
      gasto = digi(W, cuenta);
    if (gasto) gastaAfuera(W, casa, Math.min(gasto, cuenta.dep * 0.3), 'Servicios digitales');
  }
}
function vendeBoletos(W, hoy) {
  const { reglas, casas } = hoy;
  let pasajes = 0;
  const boleto = 26 * W.px[PAPEL.colectivo];
  for (const casa of casas) {
    const viajes = pasajerosDe(W, casa);
    if (!viajes) continue;
    pasajes += viajes;
    vendeAlHogar(W, casa, PAPEL.colectivo, Math.min(viajes * boleto * (1 - reglas.bol / 100), W.a[casa].dep), 'Boletos de colectivo');
  }
  pagaElEstado(W, PAPEL.colectivo, (pasajes * boleto * reglas.bol) / 100, 'Subsidio al boleto');
}
function tomaEnElBar(W, hoy) {
  const { casas } = hoy;
  for (const casa of casas)
    if (alBar(W, casa))
      vendeAlHogar(W, casa, PAPEL.bar, Math.min((presupuestoDeCasa(W, W.a[casa]).bar * 7) / 30, W.a[casa].dep * 0.3), 'Bar y salidas');
}
function vendeGranos(W, hoy) {
  const { fecha, reglas } = hoy;
  // el campo le vende granos a la aceitera
  const estacion = 1 + (PRECIO_DEL_GRANO_POR_MES[fecha.m] - 1) * Math.min(1, reglas.s_est / 100),
    capacidad = trabajoEfectivo(W, PAPEL.aceitera) * 1900,
    paridad = paridadDeExportacion(W),
    granos = W.bol.gr,
    adelantada = granos.fwd,
    precio = adelantada ? adelantada.p : granos.p;
  W.silo +=
    ((trabajoEfectivo(W, PAPEL.estancia) * 1000 * estacion * (1 - reglas.cam / 100)) / 0.55) *
    (W.shock.sequia ? 0.4 + 0.35 * avanceTecnico(W, 'semilla') : 1) *
    W.yl[PAPEL.estancia];
  const trae = !hay(W, PAPEL.estancia),
    cantidad = Math.min(trae ? 1e9 : W.silo, capacidad, 3200),
    importe = cantidad * precio;
  /* sin campo que venda granos, la aceitera los trae de afuera */ if (adelantada && --adelantada.left <= 0) {
    granos.fwd = null;
    anotaNovedad(W, PAPEL.estancia, 'Terminó la venta adelantada de granos: vuelven a venderse al precio del día.', '');
  }
  const x = reunePlata(W, PAPEL.aceitera, importe);
  const pagado = pagaA(W, PAPEL.aceitera, PAPEL.estancia, x, 'Compra de granos');
  W.oil = importe ? (cantidad * (trae ? pagado : x)) / importe : 0;
  if (!trae) W.silo -= W.oil;
  const sobrante = Math.max(0, W.silo - 6000);
  W.silo -= sobrante;
  const exportado = sobrante * paridad; // lo que no entra en los silos se exporta sin procesar
  pagaA(W, 'ext', PAPEL.estancia, exportado, 'Exportación de granos');
  W.exp += exportado;
  W.a[PAPEL.aceitera].util = W.oil / Math.max(1, capacidad);
  W.a[PAPEL.estancia].util = 0.85;
}
function vendeHacienda(W) {
  const x = hay(W, PAPEL.cooperativa)
    ? pagaA(W, PAPEL.cooperativa, PAPEL.estancia, reunePlata(W, PAPEL.cooperativa, W.sold), 'Compra de hacienda')
    : pagaA(W, 'ext', PAPEL.estancia, W.sold, 'Venta de hacienda afuera');
  if (!hay(W, PAPEL.cooperativa)) {
    W.exp += x;
    cobraImpuesto(W, PAPEL.estancia, (x * W.r.ret) / 100, 'Retenciones');
  }
  W.sold -= x;
  if (W.sold > x) W.sold = x;
}
function pagaHonorarios(W) {
  for (const entidad of [...firmas(W), ...BANKS]) {
    // honorarios de quienes dirigen
    const cuenta = W.a[entidad],
      cantidad = cuenta.dir.length;
    if (!cantidad || cuenta.pol === 'caja') continue;
    const x = Math.min(
      reglaPara(W, 'dir', entidad) * W.gIdx,
      tieneCuentaPropia(cuenta) ? (Math.max(0, cuenta.prof) * 0.25) / cantidad : 1e9,
      tieneCuentaPropia(cuenta) ? (cuenta.dep * 0.3) / cantidad : 1e9
    );
    for (const [id] of cuenta.dir) {
      const persona = W.p.find(q => q.id === id);
      if (persona) pagaA(W, entidad, persona.h, x, 'Honorarios de directorio', persona.n);
    }
  }
}
function contratanLasCasas(W, hoy) {
  const { casas } = hoy;
  for (const casa of casas)
    if (saleA(W, casa, 'ofi')) {
      const cuenta = W.a[casa],
        B = presupuestoDeCasa(W, cuenta),
        compra = (comercio, x, detalle) => vendeAlHogar(W, casa, comercio, Math.min(x, cuenta.dep * 0.2), detalle);
      for (const [comercio, concepto, detalle] of OFIMES) compra(comercio, B[concepto], detalle);
      compra(
        PAPEL.limpieza,
        B.lim +
          (cuenta.niv === 'country' ? FIJO.vExp * W.px[PAPEL.limpieza] : 0) +
          deCasa(W, casa).filter(p => p.age >= 80).length * 45 * W.px[PAPEL.limpieza],
        'Limpieza y cuidados'
      );
      const sinTrabajo = deCasa(W, casa).filter(p => p.t === 'activo' && !p.job && !p.sick).length;
      if (sinTrabajo && !W.a[PAPEL.fabrica].shut && cuenta.dep < (cuenta.fijo || 400) * 0.8)
        pagaA(
          W,
          PAPEL.fabrica,
          casa,
          Math.min(sinTrabajo * FIJO.vCar * W.gIdx, Math.max(0, W.a[PAPEL.fabrica].dep) * 0.04),
          'Compra de cartón y chatarra'
        );
    }
}
function contratanLasEmpresas(W, hoy) {
  const { reglas } = hoy;
  // oficios y servicios de las empresas
  for (const empresa of [...firmas(W), ...BANKS]) {
    const cuenta = W.a[empresa];
    if (cuenta.shut) continue;
    const movimiento = tieneCuentaPropia(cuenta) ? cuenta.costM : 5000,
      contrata = (oficio, x, detalle) => {
        if (rubro(empresa) === oficio) return;
        const proveedor = negocio(W, oficio, sitio(W, empresa));
        if (proveedor !== oficio) x *= W.px[proveedor] / W.px[oficio];
        const y = pagaA(W, empresa, proveedor, tieneCuentaPropia(cuenta) ? Math.min(x, cuenta.dep * 0.2) : x, detalle);
        W.a[proveedor].iva += (y * reglas.iva) / (100 + reglas.iva);
      };
    contrata(PAPEL.contable, (18 + Math.min(110, movimiento * 0.01)) * W.px[PAPEL.contable], 'Honorarios contables');
    contrata(PAPEL.limpieza, Math.min(60, movimiento * 0.008) * W.px[PAPEL.limpieza], 'Limpieza');
    if (FLOTA[empresa]) contrata(PAPEL.taller, FLOTA[empresa] * W.px[PAPEL.taller], 'Reparación de vehículos');
  }
  pagaElEstado(W, PAPEL.limpieza, 180 * W.px[PAPEL.limpieza], 'Limpieza');
  pagaElEstado(W, PAPEL.taller, 50 * W.px[PAPEL.taller], 'Reparación de vehículos');
}
function licitaObraPublica(W, hoy) {
  const { reglas } = hoy;
  // la obra grande y la chica: quien ya ganó la primera tiene menos lugar y pide más
  const obras = [];
  for (const parte of [0.62, 0.38]) {
    const B = ofertasDeObra(W)
        .map(([oferente, pide]) => [oferente, reglas.obp * talla(W) * parte * pide * (obras.some(z => z.w === oferente) ? 1.15 : 1)])
        .sort((x, y) => x[1] - y[1]),
      empresa = (B[0] || CONSTRUCTORAS)[0],
      x = B[0] ? B[0][1] : reglas.obp * talla(W) * parte;
    obras.push({ w: empresa, o: B });
    pagaElEstado(W, empresa, x, 'Obra pública', parte > 0.5 ? 'obra grande' : 'obra chica');
  }
  W.lic = { d: W.day, l: obras };
}
function reparteLaParroquia(W, hoy) {
  const { casas } = hoy;
  // la parroquia reparte lo que le sobra
  const cuenta = W.a.igl;
  cuenta.nay = 0;
  const apuroDe = casa =>
      faltanteDeComida(W, casa) +
      0.3 * Math.max(0, (W.a[casa].fijo || 400) - W.a[casa].dep) +
      (deCasa(W, casa).some(p => p.tx && !p.tx.at) ? 120 * W.px[PAPEL.clinica] : 0),
    apurados = elSacerdote(W) ? casas.filter(h => h !== 'h19' && apuroDe(h) > 5 && known(W, h)) : [],
    total = sumaDe(apurados.map(apuroDe)),
    sobra = Math.max(0, cuenta.dep - 1.3 * austero(W)) * 0.8,
    entrega = (casa, x, concepto) => {
      if (pagaA(W, 'igl', casa, x, concepto) > 1) {
        if (W.a[casa].ayu !== W.day) cuenta.nay++;
        W.a[casa].ayu = W.day;
      }
    };
  if (total) for (const casa of apurados) entrega(casa, Math.min(apuroDe(casa), (sobra * apuroDe(casa)) / total), 'Ayuda de la parroquia');
  const resto = Math.max(0, cuenta.dep - 1.3 * austero(W)) * 0.6,
    humildes = !elSacerdote(W)
      ? []
      : casas
          .filter(casa => casa !== 'h19' && casa !== FIJA && known(W, casa) && W.a[casa].dep < 3 * (W.a[casa].fijo || 400))
          .sort((x, y) => ingresoPorAdulto(W, x) - ingresoPorAdulto(W, y))
          .slice(0, 6);
  if (resto > 10) humildes.forEach((h, i) => entrega(h, (resto * (6 - i)) / 21, 'Ayuda de la parroquia')); // con lo que queda, a los que menos entra por persona de los que conoce
}
function mantienenMaquinas(W, hoy) {
  const { reglas } = hoy;
  for (const empresa of firmas(W)) {
    // mantenimiento y máquinas nuevas
    const cuenta = W.a[empresa],
      arreglo = Math.min(0.02 * cuenta.costM, cuenta.dep * 0.3);
    const arreglado = empresa !== PAPEL.fabrica ? pagaA(W, empresa, PAPEL.fabrica, arreglo, 'Mantenimiento de máquinas') : 0;
    cuenta.maq = Math.max(
      0.8,
      cuenta.maq * (empresa === PAPEL.fabrica || (hay(W, PAPEL.fabrica) ? arreglo : arreglado) > 0.012 * cuenta.costM ? 0.999 : FIJO.desM)
    );
    if (cuenta.pol === 'invertir' || (cuenta.pol !== 'caja' && cuenta.maq < 1.1)) {
      const impulso = cuenta.pol === 'invertir' ? 1 : 0.15;
      const propio = (cuenta.dep - cuenta.iva - cuenta.loan - cuenta.costM) * 0.5,
        x =
          Math.min(
            cuenta.costM * 0.22 * impulso,
            propio * impulso +
              (propio > 0 && cuenta.loan < 0.3 * cuenta.costM && tasaPrestamo(W, cuenta.bank) < 0.025
                ? pideAlBanco(W, empresa, cuenta.costM * 0.08 * impulso)
                : 0)
          ) * chanceDeTrueque(W);
      if (x > 20) {
        const apertura = hayLey(W, 'open', 'maq'),
          local =
            empresa === PAPEL.fabrica
              ? 0
              : 0.4 *
                (apertura
                  ? 1 - parteQueSeTraeDeAfuera(W, W.px[PAPEL.fabrica], (((apertura.v / 100) * W.tc) / TC0) * (1 + reglas.ara / 100))
                  : 1),
          enObras = CONSTRUCTORAS.includes(empresa) ? 0 : 0.2;
        let y =
          pagaA(W, empresa, PAPEL.fabrica, x * local, 'Compra de máquinas') +
          pagaA(W, empresa, ganadorDeLaObra(W), x * enObras, 'Obras en la empresa');
        const z = pagaA(W, empresa, 'ext', dolaresParaImportar(W, x * (1 - local - enObras)), 'Importación de máquinas');
        W.imp += z;
        y += z;
        cuenta.maq *= 1 + (0.1 * y) / (cuenta.costM || 1);
      }
    }
  }
}
function pasanLosReposos(W, hoy) {
  const { casas } = hoy;
  for (const persona of W.p) {
    if (persona.sick && !--persona.sick) anotaNovedad(W, persona.h, `${persona.n} se recuperó.`, 'bien');
    if (persona.leave) persona.leave--;
  }
  for (const casa of casas) {
    const cuenta = W.a[casa];
    if (cuenta.aco) cuenta.aco--;
    if (cuenta.fre) cuenta.fre--;
  }
}
function cobraAlquileres(W, hoy) {
  const { casas } = hoy;
  for (const casa of casas) {
    const cuenta = W.a[casa];
    if (cuenta.alq) {
      const debido = alquilerDe(W, cuenta) + cuenta.owe,
        x = reunePlata(W, casa, debido);
      pagaA(W, casa, cuenta.alq, x, 'Alquiler');
      W.cons += x;
      if (cuenta.owe < 1 && debido - x > 1) anotaNovedad(W, casa, `${cuenta.n} no pudo pagar todo el alquiler.`, 'mal');
      cuenta.owe = debido - x;
    }
  }
}
function cobraCuotas(W, hoy) {
  const { reglas, todos } = hoy;
  for (const id of todos) {
    // cuotas
    const cuenta = W.a[id];
    if (cuenta.card > 0.5) {
      // resumen: paga todo si le sobra; si no, intereses y un mínimo
      const completo = cuenta.dep > cuenta.card + (cuenta.fijo || cuenta.y) * 0.5,
        i = completo ? 0 : cuenta.card * tasaMensual(reglas.tasa + reglaPara(W, 'spr', cuenta.bank) + reglaPara(W, 'tta', cuenta.bank)),
        minimo = completo ? cuenta.card : cuenta.card * 0.15;
      if (cuenta.dep < i + minimo * 0.5) {
        if (++cuenta.cl >= 4) {
          const x = cuenta.card;
          cuenta.card = 0;
          cuenta.cl = 0;
          cuenta.nocard = 12;
          cuenta.cum += x;
          W.a[cuenta.bank].loans -= x;
          W.a[cuenta.bank].cum -= x;
          anotaNovedad(
            W,
            id,
            `${cuenta.n} dejó de pagar la tarjeta: el ${W.a[cuenta.bank].n} perdió $${plataAbreviada(Math.round(x))} y se la cortó.`,
            'mal'
          );
        }
      } else cuenta.cl = 0;
      pagaA(W, id, cuenta.bank, Math.min(i, cuenta.dep), 'Intereses de la tarjeta');
      devuelveCredito(W, id, minimo, 'card');
    }
    if (cuenta.nocard) cuenta.nocard--;
    if (cuenta.loan + cuenta.hipo < 0.01) continue;
    const i = cuenta.loan * tasaPrestamo(W, cuenta.bank) + cuenta.hipo * tasaMensual(reglaPara(W, 'thi', cuenta.bank)),
      cuota = cuenta.loan * 0.1 + Math.min(cuenta.hipo, cuenta.hq || 26);
    if (cuenta.dep < i + cuota * 0.5) {
      cuenta.late++;
      if (cuenta.late >= 3 && cuenta.loan > 1) {
        const x = cuenta.loan;
        cuenta.loan = 0;
        cuenta.late = 0;
        cuenta.cum += x;
        W.a[cuenta.bank].loans -= x;
        W.a[cuenta.bank].cum -= x;
        anotaNovedad(W, id, `${cuenta.n} no pudo pagar y el ${W.a[cuenta.bank].n} perdió $${plataAbreviada(Math.round(x))}.`, 'mal');
      }
    } else cuenta.late = Math.max(0, cuenta.late - 1);
    pagaA(W, id, cuenta.bank, Math.min(i, cuenta.dep), 'Intereses de préstamos');
    devuelveCredito(W, id, cuenta.loan * 0.1, 'loan');
    devuelveCredito(W, id, cuenta.hq || 26, 'hipo');
  }
}
function cobraComisiones(W, hoy) {
  const { todos } = hoy;
  for (const id of todos) {
    if (id === 'igl') continue;
    const cuenta = W.a[id];
    pagaA(
      W,
      id,
      cuenta.bank,
      Math.min(
        cuenta.k === 'hogar' ? 26 * subaDeSueldos(W, cuenta.bank) : 15 * subaDeSueldos(W, cuenta.bank) + 0.024 * cuenta.costM,
        cuenta.dep
      ),
      'Comisiones bancarias'
    );
  }
}
function cobraImpuestosDirectos(W, hoy) {
  const { casas } = hoy;
  for (const casa of casas) {
    const cuenta = W.a[casa],
      x = Math.min((cuenta.wPrev * reglaPara(W, 'gan', casa)) / 100, cuenta.dep);
    cobraImpuesto(W, casa, x, 'Impuesto a los ingresos');
  }
  for (const empresa of firmas(W)) {
    cobraImpuesto(
      W,
      empresa,
      Math.min((Math.max(0, W.a[empresa].prof) * reglaPara(W, 'soc', empresa)) / 100, W.a[empresa].dep),
      'Impuesto a las ganancias'
    );
    pagaA(W, empresa, 'gob', Math.min(((W.a[empresa].rev || 0) * reglaPara(W, 'tas', empresa)) / 100, W.a[empresa].dep), 'Tasa local');
  }
}
function cubreEmpresasPublicas(W) {
  for (const empresa of ['luz', 'agua', 'gas'])
    if ((W.own[empresa].gob || 0) > 0.5) {
      const cuenta = W.a[empresa],
        x = sumaDe(empleadosDe(W, empresa).map(p => p.w)) * 1.15 + cuenta.iva - cuenta.dep;
      if (x > 1) pagaElEstado(W, empresa, x, 'Aporte a empresas públicas');
    }
}
function cargaCombustible(W, hoy) {
  const { reglas, casas } = hoy;
  // nafta, y después luz, agua y gas
  let litros = 0;
  const hayNafta = hay(W, PAPEL.combustible),
    vendeNafta = (id, pedidos) => {
      const pagado = reunePlata(W, id, pedidos * W.pf),
        y = pagaA(W, id, PAPEL.combustible, pagado, 'Nafta y gasoil'),
        x = hayNafta ? pagado : y;
      litros += x / W.pf;
      return x;
    };
  for (const casa of casas)
    if (autoAnda(W.a[casa])) {
      const x = vendeNafta(casa, 5 * Math.pow(W.pf / PF0 / encarecimiento(W.a[casa]), -0.3));
      W.cons += x;
      if (hayNafta) W.a[PAPEL.combustible].iva += (x * reglas.iva) / (100 + reglas.iva);
    }
  const porTecnica = empresa => cambiaTec(W, empresa, 'nafta');
  const repartido = W.a[PAPEL.mayorista].volR;
  if (repartido !== undefined) vendeNafta(PAPEL.mayorista, 20 * repartido * porTecnica(PAPEL.mayorista));
  /* el primer mes todavía no se midió cuánto reparte la distribuidora */ vendeNafta(
    PAPEL.cooperativa,
    2.6 * empleadosDe(W, PAPEL.cooperativa).length * porTecnica(PAPEL.cooperativa)
  );
  vendeNafta(PAPEL.super, 3 * porTecnica(PAPEL.super));
  for (const empresa of deT(W, DATOS_DE_EMPRESA)) vendeNafta(empresa, DATOS_DE_EMPRESA[empresa].fuel * porTecnica(empresa));
  consiguePlataElEstado(W, 5 * W.pf);
  litros += pagaA(W, 'gob', PAPEL.combustible, 5 * W.pf, 'Nafta y gasoil') / W.pf;
  if (repartido !== undefined) W.fuelUsed = litros;
  cuentasU(W, casas); /* hasta que se mida, el motor usa lo normal (`W.fuelUsed || 130`) */
}
function revisaInsumos(W) {
  const acceso = dolaresParaImportar(W, 1000) / 1000,
    antes = W.ins;
  W.ins += (acceso - antes) * 0.35;
  if (W.ins < 0.7 && antes >= 0.7)
    anotaNovedad(W, 'bc', 'Faltan insumos importados: las empresas empiezan a producir y vender menos.', 'mal');
  if (W.ins >= 0.9 && antes < 0.9) anotaNovedad(W, 'bc', 'Las empresas vuelven a conseguir insumos de afuera.', 'bien');
}
// vende afuera lo que no se usa y cobra retenciones y regalías
function exportaPetroleo(W, reglas) {
  const capacidad = (trabajoEfectivo(W, PAPEL.combustible) * CAPH * reglas.ext) / 100,
    sobrante = Math.max(0, capacidad - (W.fuelUsed || 130 * talla(W))),
    precio = (((PF0 * W.tc) / TC0) * reglas.wex) / 100,
    x = sobrante * precio;
  pagaA(W, 'ext', PAPEL.combustible, x, 'Exportación de petróleo');
  cobraImpuesto(W, PAPEL.combustible, (x * reglas.ret) / 100, 'Retenciones');
  const y = Math.min((capacidad * precio * reglas.reg) / 100, W.a[PAPEL.combustible].dep);
  W.border === 'municipio' ? cobraImpuesto(W, PAPEL.combustible, y, 'Regalías') : pagaA(W, PAPEL.combustible, 'gob', y, 'Regalías');
  return { capacidad, venta: x };
}
function exportaCosecha(W, reglas) {
  const cosecha = (((W.expAcc * W.tc) / TC0) * reglas.wal) / 100;
  W.expAcc = 0;
  pagaA(W, 'ext', PAPEL.cooperativa, cosecha, 'Exportación agrícola');
  cobraImpuesto(W, PAPEL.cooperativa, (cosecha * reglas.ret) / 100, 'Retenciones');
  return cosecha;
}
function cobraArriendos(W) {
  QUIEN_TRABAJA_EL_LOTE.forEach((propio, lote) => {
    const dueño = W.land.o[lote];
    if (dueño !== propio)
      pagaA(W, propio, dueño, Math.min(arriendoDelLote(W, lote), W.a[propio].dep * 0.1), 'Arriendo de tierras', 'lote ' + (lote + 1));
  });
}
function exportaAceite(W, reglas) {
  const aceite = ((((W.oil || 0) * 2.3 * W.tc) / TC0) * reglas.wal) / 100;
  pagaA(W, 'ext', PAPEL.aceitera, aceite, 'Exportación de aceite');
  cobraImpuesto(W, PAPEL.aceitera, (aceite * reglas.ret) / 100, 'Retenciones');
  W.exp += aceite;
}
function exportaIndustria(W) {
  const industria =
    (trabajoEfectivo(W, PAPEL.fabrica) *
      1050 *
      0.55 *
      acotaEntre((W.tc / TC0 / subaDeSueldos(W, PAPEL.fabrica)) * 1.4 - 0.4, 0, 1.2) *
      W.tc) /
    TC0;
  pagaA(W, 'ext', PAPEL.fabrica, industria, 'Exportación industrial');
  W.exp += industria;
}
function exportaSoftware(W) {
  const informaticos = trabajanHoy(W, PAPEL.telefonia).filter(p => p.fijo),
    x =
      ((sumaDe(informaticos.map(p => p.w)) * 1.55 * W.tc) / TC0 / subaDeSueldos(W, PAPEL.telefonia)) * (W.a[PAPEL.telefonia].shut ? 0 : 1);
  W.exp += pagaA(W, 'ext', PAPEL.telefonia, x, 'Exportación de software');
}
function reponeInsumos(W, capacidad) {
  for (const empresa of deT(W, INS))
    compraMaterialesEInsumos(
      W,
      empresa,
      empresa === PAPEL.combustible
        ? (capacidad * PF0 * W.tc) / TC0
        : empresa === PAPEL.cooperativa
          ? (W.a[PAPEL.cooperativa].capA * W.tc) / TC0
          : W.a[empresa].rev || 0
    );
}
function exportaPiedra(W) {
  const cantera = PAPEL.piedra,
    piedra = (trabajoEfectivo(W, cantera) * 560 * acotaEntre((W.tc / TC0 / W.px[cantera]) * 1.4 - 0.4, 0, 1.3) * W.tc) / TC0;
  pagaA(W, 'ext', cantera, piedra, 'Exportación de piedra y arena');
  W.exp += piedra;
}
function importaParaEscuelas(W) {
  const x = dolaresParaImportar(W, (80 * talla(W) * W.tc) / TC0);
  consiguePlataElEstado(W, x);
  W.imp += pagaA(W, 'gob', 'ext', x, 'Insumos de escuelas y oficinas');
}
function importaSoftwareYFletes(W) {
  for (const empresa of [...firmas(W), ...BANKS]) {
    const cuenta = W.a[empresa];
    if (cuenta.shut) continue;
    const y = pagaA(
      W,
      empresa,
      'ext',
      dolaresParaImportar(W, tieneCuentaPropia(cuenta) ? Math.min(0.005 * cuenta.costM, cuenta.dep * 0.2) : (30 * W.tc) / TC0),
      'Software y fletes'
    );
    W.imp += y;
  }
}
function importaSeguridad(W) {
  for (const empresa of deT(W, GASTO_EN_SEGURIDAD))
    if (empresa !== PAPEL.colectivo) {
      const y = pagaA(
        W,
        empresa,
        'ext',
        dolaresDisponibles(
          W,
          Math.min((reglaPara(W, 'segu', empresa) / 100) * 0.03 * sumaDe(empleadosDe(W, empresa).map(p => p.w)), W.a[empresa].dep * 0.2)
        ),
        'Elementos de seguridad'
      );
      W.imp += y;
    }
}
function exportaEImporta(W, hoy) {
  const { reglas } = hoy;
  // exportaciones, insumos y regalías
  revisaInsumos(W);
  const { capacidad, venta } = exportaPetroleo(W, reglas),
    cosecha = exportaCosecha(W, reglas);
  W.exp += venta + cosecha;
  cobraArriendos(W);
  exportaAceite(W, reglas);
  exportaIndustria(W);
  exportaSoftware(W);
  reponeInsumos(W, capacidad);
  exportaPiedra(W);
  pagaElEstado(W, PAPEL.piedra, reglas.obp * talla(W) * 0.1 * W.px[PAPEL.piedra], 'Piedra y arena para las calles');
  importaParaEscuelas(W);
  importaSoftwareYFletes(W);
  importaSeguridad(W);
}
function liquidaIVA(W) {
  for (const empresa of firmas(W)) {
    const x = Math.min(W.a[empresa].iva, W.a[empresa].dep);
    W.a[empresa].iva -= cobraImpuesto(W, empresa, x, 'IVA');
  }
}
function cobraCoparticipacion(W, hoy) {
  const { reglas } = hoy;
  pagaA(W, 'ext', 'gob', (W.nat * reglas.cop) / 100, 'Coparticipación');
  W.nat = 0;
}
function repartenDividendos(W, hoy) {
  const { reglas, casas } = hoy;
  for (const empresa of firmas(W)) {
    const cuenta = W.a[empresa],
      excedente =
        (Math.max(
          0,
          cuenta.dep -
            cuenta.iva -
            cuenta.loan -
            (RESERVA[empresa] || 0.75) * cuenta.costM -
            (hogares(W).some(h => W.a[h].obr && W.a[h].obr.who === empresa) ? costoDeObra(W) / 5 : 0)
        ) *
          reglaPara(W, 'div', empresa)) /
        100;
    if (excedente > 5 && cuenta.pol !== 'caja')
      for (const dueño in W.own[empresa]) {
        let x = excedente * W.own[empresa][dueño];
        if (dueño === 'ext') x = (dolaresDisponibles(W, x) * reglaPara(W, 'cue', empresa)) / 100;
        pagaA(W, empresa, dueño, x, 'Dividendos');
      }
  }
  let pozo = 0;
  for (const empresa of firmas(W))
    if ((W.own[empresa].gob || 0) > 0.5 && (W.pro.reg !== 'priv' || !UTIL.includes(empresa))) pozo += W.flu[empresa].out.Dividendos || 0;
  for (const banco of BANKS) {
    const patrimonio = patrimonioFinanciero(W, banco),
      excedente = Math.max(0, patrimonio - FIJO.bCap * (W.a[banco].loans + W.a[banco].bonos) - FIJO.bDep * W.a[banco].deps) * 0.25;
    if (excedente > 5) for (const dueño in W.own[banco]) pagaA(W, banco, dueño, excedente * W.own[banco][dueño], 'Dividendos');
    if ((W.own[banco].gob || 0) > 0.5) pozo += W.flu[banco].out.Dividendos || 0;
  }
  pozo = (Math.min(pozo, W.flu.gob.in.Dividendos || 0) * reglas.gan_e) / 100;
  if (pozo > 5) {
    const cantidad = sumaDe(casas.map(h => W.a[h].np));
    for (const casa of casas) pagaElEstado(W, casa, (pozo * W.a[casa].np) / cantidad, 'Reparto de ganancias del Estado');
  }
}
function compranAfuera(W, hoy) {
  const { fecha, reglas, casas } = hoy;
  for (const casa of casas)
    if (saleA(W, casa, 'com')) {
      // compras afuera y crédito al consumo
      const cuenta = W.a[casa],
        tasaReal = tasaPrestamo(W, cuenta.bank) - cuenta.piE,
        meta =
          (cuenta.y *
            acotaEntre(0.75 - 1.55 * W.r.s_crd * tasaReal, 0, 1.6) *
            (1 + reglaPara(W, 'expe', casa) / 100) *
            reglaPara(W, 'cre', cuenta.bank)) /
          100;
      if (cuenta.loan < meta) pideAlBanco(W, casa, (meta - cuenta.loan) * 0.15);
      const B = presupuestoDeCasa(W, cuenta);
      gastaAfuera(W, casa, Math.min(B.ext / (1 + reglas.rec / 100), cuenta.dep * 0.4), 'Compras fuera del pueblo');
      compraEquiposAfuera(
        W,
        vendeAlHogar(
          W,
          casa,
          PAPEL.electro,
          Math.min(B.tec * (1 + ((fecha.m === 1 ? 0.2 : 0) * reglas.s_est) / 100), cuenta.dep * 0.3),
          'Celulares y electro'
        )
      );
      vendeAlHogar(
        W,
        casa,
        PAPEL.ropa,
        Math.min(B.rop * (1 + ((fecha.m === 4 ? 0.2 : 0) * reglas.s_est) / 100), cuenta.dep * 0.3),
        'Ropa y cosas para la casa'
      );
      vendeAlHogar(W, casa, constructoraElegida(W, casa), Math.min(B.obr * 0.65, cuenta.dep * 0.2), 'Arreglos de la casa');
      vendeAlHogar(W, casa, PAPEL.materiales, Math.min(B.obr * 0.35, cuenta.dep * 0.1), 'Materiales para la casa');
    }
}
function pagaIntereses(W, hoy) {
  const { reglas, todos } = hoy;
  for (const id of todos)
    if (id !== 'igl') pagaA(W, W.a[id].bank, id, W.a[id].dep * tasaDeposito(W, W.a[id].bank), 'Intereses de depósitos');
  rindeAus(W);
  for (const banco of BANKS) {
    const cuenta = W.a[banco];
    pagaElEstado(W, banco, cuenta.bonos * tasaMensual(reglas.tasa + 3), 'Intereses de la deuda');
    const excedente = Math.max(0, cuenta.res - (cuenta.deps * reglaPara(W, 'enc', banco)) / 100);
    pagaA(W, 'bc', banco, excedente * tasaMensual(reglas.tasa) * 0.8, 'Intereses de pases');
    pagaA(W, banco, 'bc', cuenta.red * tasaMensual(reglas.tasa * 0.7), 'Intereses de redescuentos');
  }
}
function cubreElEncaje(W) {
  for (const banco of BANKS) {
    // liquidez diaria
    const cuenta = W.a[banco],
      encaje = (cuenta.deps * reglaPara(W, 'enc', banco)) / 100;
    if (W.runs.banco && !W.runs.banco.help) {
      if (cuenta.res < 0) {
        cuenta.red -= cuenta.res;
        cuenta.res = 0;
      }
    } else if (cuenta.res < encaje) {
      const x = encaje - cuenta.res;
      cuenta.res += x;
      cuenta.red += x;
    } else if (cuenta.red > 0) {
      const x = Math.min(cuenta.red, cuenta.res - encaje);
      cuenta.res -= x;
      cuenta.red -= x;
    }
  }
}
function pasanLosGolpes(W) {
  for (const clave in W.shock)
    if (W.shock[clave] > 0 && --W.shock[clave] <= 0) {
      delete W.shock[clave];
      if (clave === 'sequia') anotaNovedad(W, PAPEL.cooperativa, 'Volvió la lluvia: el campo recupera su rinde.', 'bien');
    }
}
function rescataBancos(W) {
  for (const banco of BANKS) {
    const patrimonio = patrimonioFinanciero(W, banco),
      A = W.a[banco];
    if (patrimonio < 0.01 * A.deps) {
      pagaA(W, 'bc', banco, 0.05 * A.deps - patrimonio, 'Rescate bancario');
      anotaNovedad(W, banco, `El Central tuvo que rescatar al ${A.n}.`, 'mal');
    }
  }
}
// el almanaque del mes, el dólar, los viajes y las fiestas
function abreElDia(W, hoy) {
  const { casas } = hoy;
  empiezaElMes(W, hoy);
  W.dayDem = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  mueveElDolar(W, hoy);
  renuevaCupos(W, hoy);
  if (W.trips.length) salenDeViaje(W);
  fiestasDia(W, casas);
}
// normas, paro, proyectos, comida y compra en el súper
function viveLaGente(W, hoy) {
  const { toca } = hoy;
  normasDia(W, toca);
  anotaParo(W);
  if (toca(12)) proyectos(W);
  comer(W);
  for (const casa of hogares(W)) if (W.a[casa].np && vaAlSuper(W, casa)) compraEnElSuper(W, casa);
  // demanda suavizada (cada hogar compra una vez por semana)
  W.dem = W.dem.map((x, i) => x + (W.dayDem[i] - x) * 0.035);
}
// jubilaciones, sueldos, aguinaldo y lo que cada casa guarda
function cobranLasCasas(W, hoy) {
  const { fecha, reglas, toca } = hoy;
  if (toca(1)) ausentes(W);
  if (toca(1)) liberaDepositos(W);
  if (toca(1)) pagaAsignaciones(W);
  if (toca(2)) pagaSueldos(W);
  if (toca(18) && reglas.sac && (fecha.m === 5 || fecha.m === 11)) pagaAguinaldos(W);
  if (toca(19)) guardaAhorros(W, hoy);
}
// turistas, vicios, remedios, médicos y vecinos
function gastanLasCasas(W, hoy) {
  const { fecha, toca } = hoy;
  if (toca(20)) recibeTuristas(W, hoy);
  if (toca(3)) gastaEnGustos(W, hoy);
  compraRemedios(W, hoy);
  if (fecha.wd === 3) semanaDeClinica(W);
  if (fecha.wd === 4) ruedaDeBolsa(W);
  if (toca(10)) juntaVecinos(W, hoy);
  if (toca(4) && !sinLugar(W, PAPEL.hospital)) pagaElEstado(W, PAPEL.remedios, 90 * W.px[PAPEL.remedios], 'Insumos del hospital');
}
// bancos, gentío, trueque, bonos, donativos y parroquia
function mueveElBarrio(W, hoy) {
  const { fecha, toca, casas } = hoy;
  recuerdaDepositos(W);
  muevenLasCorridas(W);
  retieneDepositos(W);
  W.fear *= FIJO.mie;
  mueveElClub(W, hoy);
  if (toca(25) && W.qb > 1) rescataBonos(W, hoy);
  donanALaIglesia(W, hoy);
  if (toca(6))
    fondoComun(
      W,
      casas.filter(h => W.a[h].np)
    );
  if (fecha.wd === 5) sustento(W);
  if (fecha.wd === 6) reparteLaComidaDeLaParroquia(W, casas);
}
// teléfono, servicios digitales, seguros, colectivo y bar
function pagaAbonosYViajes(W, hoy) {
  const { fecha, toca } = hoy;
  if (toca(7)) cobraAbonos(W, hoy);
  if (toca(9)) pagaDigitales(W, hoy);
  if (toca(9)) cobraSeguros(W);
  if (fecha.wd === 2) pagaArreglos(W);
  if (toca(9)) vendeBoletos(W, hoy);
  tomaEnElBar(W, hoy);
}
// campo, honorarios, oficios, obras, parroquia e inversiones
function trabajaElPueblo(W, hoy) {
  const { reglas, toca, casas } = hoy;
  if (toca(13)) vendeGranos(W, hoy);
  if (toca(5) && W.sold > 1) vendeHacienda(W);
  if (toca(15)) pagaHonorarios(W);
  contratanLasCasas(W, hoy);
  if (toca(11)) contratanLasEmpresas(W, hoy);
  if (toca(16)) trabajaLaCiencia(W);
  if (toca(17) && reglas.obp) licitaObraPublica(W, hoy);
  if (toca(21)) reparteLaParroquia(W, hoy);
  for (const casa of casas) if (saleA(W, casa, 'dur')) compraGrandeDelMes(W, casa);
  vacas(W, casas, toca(26));
  if (toca(24)) mantienenMaquinas(W, hoy);
}
// alquileres, tarjetas, préstamos, comisiones e impuestos
function cobranLasCuentas(W, hoy) {
  const { fecha, toca } = hoy;
  pasanLosReposos(W, hoy);
  if (toca(4)) cobraAlquileres(W, hoy);
  if (toca(8)) cobraCuotas(W, hoy);
  if (toca(6)) cobraComisiones(W, hoy);
  if (toca(10)) cobraImpuestosDirectos(W, hoy);
  if (toca(1)) cubreEmpresasPublicas(W);
  if (fecha.wd === 1) represa(W);
  if (toca(3)) barco(W);
}
// combustible, exportaciones e insumos
function comerciaConAfuera(W, hoy) {
  const { toca } = hoy;
  if (toca(12)) cargaCombustible(W, hoy);
  if (toca(16)) exportaEImporta(W, hoy);
}
// IVA, coparticipación, dividendos y compras afuera
function repartenGanancias(W, hoy) {
  const { toca } = hoy;
  if (toca(18)) liquidaIVA(W);
  if (toca(19) && !esNacional(W)) cobraCoparticipacion(W, hoy);
  if (toca(20)) repartenDividendos(W, hoy);
  compranAfuera(W, hoy);
}
// intereses, liquidez de los bancos, golpes que pasan y fin de mes
function cierraElDia(W, hoy) {
  const { fecha, toca } = hoy;
  if (toca(26)) {
    mercadoDeViviendas(W);
    avanzanLasObras(W);
    barrioMes(W);
  }
  if (toca(27)) pagaIntereses(W, hoy);
  cubreElEncaje(W);
  pasanLosGolpes(W);
  if (toca(28)) rescataBancos(W);
  if (fecha.last) {
    W.dn = 0;
    cierraMes(W);
    W.tcM = W.tc;
  }
}
function pasaUnDia(W) {
  conRutina(W);
  W.day++;
  const fecha = calW(W, W.day),
    dia = fecha.d,
    reglas = W.r,
    hasta = fecha.last ? 31 : fecha.hab ? dia : 0,
    desde = W.dn + 1,
    toca = vence => vence >= desde && vence <= hasta;
  if (hasta) W.dn = hasta; // toca(n): hoy toca lo que vencía el día n
  if (W.he) hechoDia(W);
  if (W.guion) seguir(W);
  seRompeLaHeladera(W);
  const casas = hogaresHabitados(W),
    todos = [...casas, ...firmas(W), 'igl'];
  const hoy = { fecha, dia, reglas, toca, casas, todos };
  abreElDia(W, hoy);
  abasteceElPueblo(W);
  viveLaGente(W, hoy);
  cobranLasCasas(W, hoy);
  gastanLasCasas(W, hoy);
  mueveElBarrio(W, hoy);
  pagaAbonosYViajes(W, hoy);
  trabajaElPueblo(W, hoy);
  cobranLasCuentas(W, hoy);
  comerciaConAfuera(W, hoy);
  repartenGanancias(W, hoy);
  cierraElDia(W, hoy);
}

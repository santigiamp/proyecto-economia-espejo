/* Economía Espejo · Campo, distribuidora, bar, cómo se fija cada precio. */
'use strict';

function cocinaElBar(W) {
  // el bar cocina con mercadería de la distribuidora
  for (const bar of delRubro(W, PAPEL.bar)) {
    const B = W.a[bar],
      distribuidora = W.a[PAPEL.mayorista],
      receta = [
        [0, 0.15],
        [4, 0.1],
        [10, 0.2],
        [12, 0.4],
        [13, 0.15]
      ],
      presupuesto = Math.min((0.26 * (B.rev || 0) * 7) / 30, B.dep * 0.3),
      detalle = [];
    let costo = 0;
    if (!hay(W, PAPEL.mayorista)) {
      pagaA(W, bar, PAPEL.mayorista, presupuesto, 'Compra mayorista');
      continue;
    } // sin distribuidora, la comida del bar también llega de afuera
    for (const [i, parte] of receta) {
      const x = Math.min((presupuesto * parte) / W.pd[i], distribuidora.st[i]);
      distribuidora.st[i] -= x;
      costo += x * W.pd[i];
      if (x > 0.01) detalle.push([i, +x.toFixed(1), +W.pd[i].toFixed(2)]);
    }
    pagaA(W, bar, PAPEL.mayorista, costo, 'Compra mayorista', detalle);
    W.volD += sumaDe(detalle.map(q => q[1] * PRECIO_DE_PRODUCTOR[q[0]] * (1 + MD0)));
  }
}
function abasteceElSuper(W) {
  // el súper le compra a la distribuidora
  const supermercado = W.a[PAPEL.super],
    distribuidora = W.a[PAPEL.mayorista],
    detalle = [],
    hayMayorista = hay(W, PAPEL.mayorista),
    arancel = 1 + W.r.ara / 100;
  if (!hay(W, PAPEL.super)) return;
  let pedido = W.dem.map((demanda, i) => {
    // sin distribuidora, el súper trae todo de afuera
    let x = Math.max(0, demanda * 13 - supermercado.st[i]);
    if ((W.r.tope || hayLey(W, 'max', i)) && W.ps[i] < W.pd[i] * (1 + W.r.iva / 100) * 1.08) x *= 0.2;
    distribuidora.dem[i] += (x / 3 - distribuidora.dem[i]) * 0.06;
    supermercado.cost[i] = hayMayorista ? W.pd[i] : W.pd[i] * arancel;
    return hayMayorista ? Math.min(x, distribuidora.st[i]) : x;
  });
  {
    const asistencia = empresa => trabajanHoy(W, empresa).length / Math.max(1, empleadosDe(W, empresa).length),
      ritmo = acotaEntre(
        0.35 + 0.65 * (hayMayorista ? (asistencia(PAPEL.mayorista) + asistencia(PAPEL.super)) / 2 : asistencia(PAPEL.super)),
        0.35,
        1
      );
    pedido = pedido.map(x => x * ritmo * (0.4 + 0.6 * chanceDeTrueque(W)));
  } // sin personal se reparte menos
  const costo = sumaDe(pedido.map((x, i) => x * W.pd[i])),
    partePagable = !costo
      ? 0
      : Math.min(1, reunePlata(W, PAPEL.super, hayMayorista ? costo : costo * arancel) / (hayMayorista ? costo : costo * arancel)),
    parte =
      hayMayorista || !costo ? partePagable : pagaA(W, PAPEL.super, PAPEL.mayorista, costo * partePagable, 'Compra mayorista') / costo; // de afuera entra solo lo que se llegó a pagar
  pedido.forEach((x, i) => {
    x *= parte;
    supermercado.st[i] += x;
    if (hayMayorista) distribuidora.st[i] -= x;
    else {
      W.brt[i] += x;
      W.brv[i] += x * W.pd[i];
    }
    if (x > 0.01) detalle.push([i, +x.toFixed(1), +W.pd[i].toFixed(2)]);
  });
  if (hayMayorista) pagaA(W, PAPEL.super, PAPEL.mayorista, costo * parte, 'Compra mayorista', detalle);
  W.volD += sumaDe(pedido.map((x, i) => x * PRECIO_DE_PRODUCTOR[i] * (1 + MD0)));
}
// cuánto de cada producto se le pide al campo y cuánto afuera, según precios y lo que el campo tiene
function reparteEntreCampoYAfuera(W, { pedido, esLocal, importable, precioImportado, arancel }) {
  const cooperativa = W.a[PAPEL.cooperativa],
    importado = Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    delCampo = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
  pedido.forEach((x, i) => {
    const apertura = W.r.fal / 100,
      parteImportada = !esLocal[i]
        ? 1
        : importable[i]
          ? parteQueSeTraeDeAfuera(W, W.pc[i], precioImportado[i] * arancel)
          : precioImportado[i]
            ? acotaEntre((W.pc[i] / (precioImportado[i] * arancel) - 1) * 3, 0, 1) * apertura
            : 0;
    delCampo[i] = x * (1 - parteImportada);
    importado[i] = x * parteImportada;
    if (esLocal[i]) {
      cooperativa.dem[i] += (delCampo[i] / 5 - cooperativa.dem[i]) * 0.1;
      const disponible = Math.min(delCampo[i], cooperativa.st[i]);
      if (precioImportado[i]) importado[i] += (delCampo[i] - disponible) * (importable[i] ? 1 : apertura);
      delCampo[i] = disponible;
    }
  }); // si falta local y se puede importar, se completa con lo de afuera
  return { delCampo, importado };
}
// entra al depósito lo que se llegó a pagar; devuelve el detalle de las dos facturas
function recibeMercaderia(W, { pedido, esLocal, delCampo, importado, precioImportado, arancel, parte, limite }) {
  const distribuidora = W.a[PAPEL.mayorista],
    cooperativa = W.a[PAPEL.cooperativa],
    detalleLocal = [],
    detalleImportado = [];
  pedido.forEach((x, i) => {
    const llegaLocal = delCampo[i] * parte,
      llegaImportado = importado[i] * parte * limite;
    distribuidora.st[i] += llegaLocal + llegaImportado;
    if (esLocal[i]) cooperativa.st[i] -= llegaLocal;
    W.brt[i] += llegaImportado;
    W.brv[i] += llegaImportado * precioImportado[i];
    W.loc[i] += esLocal[i] ? llegaLocal : 0;
    if (llegaLocal > 0.01) detalleLocal.push([i, +llegaLocal.toFixed(1), +W.pc[i].toFixed(2)]);
    if (llegaImportado > 0.01) detalleImportado.push([i, +llegaImportado.toFixed(1), +precioImportado[i].toFixed(2)]);
    distribuidora.cost[i] = esLocal[i]
      ? llegaLocal + llegaImportado > 0.01 && precioImportado[i]
        ? (llegaLocal * W.pc[i] + llegaImportado * precioImportado[i] * arancel) / (llegaLocal + llegaImportado)
        : precioImportado[i]
          ? distribuidora.cost[i]
          : W.pc[i]
      : (W.pc[i] * arancel) / 1.1;
  });
  return { detalleLocal, detalleImportado };
}
function abasteceLaDistribuidora(W) {
  // la distribuidora le compra al campo y afuera, lo que le convenga
  const distribuidora = W.a[PAPEL.mayorista],
    arancel = 1 + W.r.ara / 100,
    hayCampo = hay(W, PAPEL.cooperativa),
    esLocal = PRODUCTOS_DEL_PUEBLO.map(g => g.o === 'L' && hayCampo);
  if (!hay(W, PAPEL.mayorista)) return; // sin campo propio, todo se trae de afuera
  const pedido = distribuidora.dem.map((demanda, i) => Math.max(0, demanda * 14 - distribuidora.st[i]) * (0.4 + 0.6 * chanceDeTrueque(W))),
    importable = pedido.map((x, i) => esLocal[i] && precioDeAfueraSinArancel(W, i) > 0),
    precioImportado = pedido.map((x, i) =>
      !esLocal[i]
        ? W.pc[i]
        : importable[i]
          ? (precioDeAfueraSinArancel(W, i) * W.r.wal) / 100
          : W.r.fal
            ? (((1.35 * PRECIO_DE_PRODUCTOR[i] * W.tc) / TC0) * W.r.wal) / 100
            : 0
    ),
    { delCampo, importado } = reparteEntreCampoYAfuera(W, { pedido, esLocal, importable, precioImportado, arancel });
  const costoLocal = sumaDe(delCampo.map((x, i) => x * W.pc[i])),
    costoImportado = sumaDe(importado.map((x, i) => x * precioImportado[i])),
    normal = sumaDe(importado.map((x, i) => (x > 0 ? W.dem[i] * 5.3 * precioImportado[i] : 0))),
    conDolares = costoImportado ? dolaresParaImportar(W, costoImportado) / costoImportado : 0,
    limite = conDolares < 0.999 && costoImportado ? Math.min(1, (conDolares * normal) / costoImportado) : conDolares,
    necesario = costoLocal + costoImportado * limite * arancel,
    parte = necesario ? Math.min(1, reunePlata(W, PAPEL.mayorista, necesario) / necesario) : 0;
  const llegada = { pedido, esLocal, delCampo, importado, precioImportado, arancel, parte, limite },
    { detalleLocal, detalleImportado } = recibeMercaderia(W, llegada);
  pagaA(W, PAPEL.mayorista, PAPEL.cooperativa, costoLocal * parte, 'Compra de cosecha', detalleLocal);
  pagaA(W, PAPEL.mayorista, 'ext', costoImportado * parte * limite, 'Importación', detalleImportado);
  W.imp += costoImportado * parte * limite;
  cobraImpuesto(W, PAPEL.mayorista, costoImportado * parte * limite * (arancel - 1), 'Arancel');
  if (limite < 0.7 && costoImportado > 1 && !W.shock.fxw) {
    W.shock.fxw = 30;
    anotaNovedad(W, 'bc', 'Faltan dólares: el Central raciona las importaciones y empiezan a faltar productos de afuera.', 'mal');
  }
}
const rindeDeLaCosecha = W => (W.r.pro / 100) * (W.shock.sequia ? 0.4 + 0.35 * avanceTecnico(W, 'semilla') : 1) * W.yl[PAPEL.cooperativa];
const HEAD = 190; // kilos de carne por animal
function mandaHaciendaAFaena(W) {
  // la carne sale del rodeo: no se puede apurar
  const cooperativa = W.a[PAPEL.cooperativa],
    hayCampo = hay(W, PAPEL.cooperativa),
    subaCarne = acotaEntre((W.pc[12] / W.pcm - 1) * 6, 0, 1),
    rodeo = W.herd[PAPEL.estancia] + W.herd[PAPEL.cooperativa];
  if (rodeo < 1) return;
  const heads = Math.min(
    hayCampo ? Math.max(0, cooperativa.dem[12] * 11 - cooperativa.st[12]) / HEAD : 1e9,
    rodeo * 0.0011 * (1 - (subaCarne * W.r.s_ret) / 100)
  );
  if (heads <= 0) return;
  if (hayCampo) {
    cooperativa.st[12] += heads * HEAD;
    W.mk[12] += heads * HEAD;
  } // sin quien la compre acá, la hacienda se vende afuera
  const deEstancia = (heads * W.herd[PAPEL.estancia]) / rodeo;
  W.herd[PAPEL.estancia] -= deEstancia;
  W.herd[PAPEL.cooperativa] -= heads - deEstancia;
  W.sold = (W.sold || 0) + deEstancia * HEAD * (hayCampo ? W.pc[12] : precioAfuera(W, 12)) * 0.62;
  W.head = (W.head || 0) + heads;
}
function nacenTerneros(W) {
  // pariciones del mes, según el campo disponible y la lluvia
  const capacidad = { [PAPEL.estancia]: (900 * talla(W) * W.r.cam) / 100, [PAPEL.cooperativa]: 200 * talla(W) };
  for (const empresa in capacidad) {
    const cabezas = W.herd[empresa];
    W.herd[empresa] = Math.max(
      0,
      cabezas + cabezas * 0.045 * (1 - cabezas / Math.max(1, capacidad[empresa])) * (W.shock.sequia ? -0.6 : 1)
    );
  }
  W.pcm += (W.pc[12] - W.pcm) * 0.15;
}
function produce(W) {
  const cooperativa = W.a[PAPEL.cooperativa],
    capacidad = trabajoEfectivo(W, PAPEL.cooperativa) * 41 * rindeDeLaCosecha(W);
  mandaHaciendaAFaena(W);
  const falta = cooperativa.dem.map((demanda, i) =>
      PRODUCTOS_DEL_PUEBLO[i].o === 'L' && i !== 12 ? Math.max(0, demanda * 11 - cooperativa.st[i]) : 0
    ),
    valorFalta = sumaDe(falta.map((g, i) => (g * PRECIO_DE_PRODUCTOR[i]) / factorDeTemporada(W, i)));
  const parte = valorFalta ? Math.min(1, capacidad / valorFalta) : 0;
  falta.forEach((g, i) => {
    cooperativa.st[i] += g * parte;
    W.mk[i] += g * parte;
  });
  const usado = Math.min(capacidad, valorFalta);
  cooperativa.capA += capacidad;
  cooperativa.useA += Math.min(valorFalta, capacidad * 1.3);
  const worth = ((((W.tc / TC0) * W.r.wal) / 100) * (1 - W.r.ret / 100)) / subaDeSueldos(W, PAPEL.cooperativa);
  W.expAcc += (capacidad - usado) * acotaEntre((worth - 0.55) * 1.6, 0, 0.8);
  W.made += usado;
}
// Cuando cambia el IVA, el precio no se mueve solo: cada empresa decide qué parte traslada, según cómo le va, y va remarcando de a poco.
// cuenta.ti: el IVA que hoy tiene metido en sus precios; cuenta.tk: hasta dónde piensa llevarlo; cuenta.t0: el que tenía antes del cambio; cuenta.tm: su marca ese día; cuenta.tx: qué parte del cambio decidió pasar quien dirige.
// Si no decidió: con cuenta.tp (deciden los agentes) el precio queda quieto hasta que quien dirige diga otra cosa; sin eso, vale la regla.
const carga = (W, empresa) =>
  EXENTAS.includes(rubro(empresa))
    ? 1
    : (100 + (UTIL.includes(empresa) || W.a[empresa].ti === undefined ? W.r.iva : W.a[empresa].ti)) / (100 + IVA0 * 100); // en luz, agua y gas la tarifa la fija el Estado y el cambio pasa entero
function veIVA(W, empresa, mudo) {
  // se entera de que cambió el IVA; devuelve false si a este lugar no le toca
  const cuenta = W.a[empresa],
    iva = W.r.iva;
  if (EXENTAS.includes(rubro(empresa)) || UTIL.includes(empresa) || cuenta.shut) return false;
  if (cuenta.ti === undefined) cuenta.ti = cuenta.tk = cuenta.tv = W.iv0 === undefined ? iva : W.iv0;
  if (cuenta.tv !== iva) {
    const baja = iva < cuenta.tv,
      uso = cuenta.ud || cuenta.util || 0.85,
      parte = baja
        ? acotaEntre(
            FIJO.tBaj +
              acotaEntre((0.85 - uso) * 1.2, -0.2, 0.35) -
              (cuenta.dep < cuenta.costM ? 0.2 : 0) +
              0.2 * azarFijo(W, 'tras' + empresa),
            0.1,
            1
          )
        : acotaEntre(FIJO.tSub + 0.1 * azarFijo(W, 'tras' + empresa), 0.5, 1);
    cuenta.t0 = cuenta.ti;
    cuenta.tm = marca(W, empresa);
    cuenta.tx = undefined;
    cuenta.tp = 0;
    cuenta.tv = iva;
    cuenta.tk = cuenta.ti + (iva - cuenta.ti) * parte;
    if (!mudo && AVISAN.includes(empresa))
      anotaNovedad(
        W,
        empresa,
        `${cuenta.n}: ${baja ? `le bajan el IVA y piensa pasar a los precios ${Math.round(parte * 100)} de cada 100 pesos` : `le suben el IVA y piensa cargar en los precios ${Math.round(parte * 100)} de cada 100 pesos`}.`,
        baja ? 'bien' : 'mal'
      );
  }
  return true;
}
function traslado(W, empresa) {
  // una vez por semana, cada una en su día
  if (!veIVA(W, empresa)) return;
  const cuenta = W.a[empresa],
    iva = W.r.iva;
  if (cuenta.tx === undefined && cuenta.tp) cuenta.tk = cuenta.ti;
  else if (cuenta.tx === undefined) cuenta.tk += (iva - cuenta.tk) * FIJO.tCom;
  else cuenta.tk = cuenta.t0 + ((iva - cuenta.t0) * cuenta.tx) / 100;
  cuenta.ti += (cuenta.tk - cuenta.ti) * (cuenta.tk < cuenta.ti ? 0.2 : 0.45); // la competencia va gastando lo que se guardó
}
const conIVA = empresa => !EXENTAS.includes(rubro(empresa)) && ![PAPEL.mayorista, PAPEL.cooperativa].includes(empresa); // los que venden al por mayor lo cobran aparte
const tocaIVA = (W, empresa) => {
  const cuenta = W.a[empresa];
  return (
    !!cuenta &&
    cuenta.k === 'empresa' &&
    ponePx(empresa) &&
    conIVA(empresa) &&
    cuenta.t0 !== undefined &&
    cuenta.tv === W.r.iva &&
    Math.abs(cuenta.t0 - cuenta.tv) > 0.5
  );
}; // le cambió el IVA de lo que vende y puede elegir cuánto pasa a sus precios
const pasoIVA = (W, empresa) => {
  const cuenta = W.a[empresa],
    cambio = cuenta.tv - cuenta.t0;
  return {
    antes: cuenta.t0,
    hoy: cuenta.tv,
    todo: ((100 + cuenta.tv) / (100 + cuenta.t0) - 1) * 100,
    ya: ((cuenta.ti - cuenta.t0) / cambio) * 100,
    va: ((cuenta.tk - cuenta.t0) / cambio) * 100,
    movio: ((((100 + cuenta.ti) / (100 + cuenta.t0)) * marca(W, empresa)) / (cuenta.tm || marca(W, empresa)) - 1) * 100,
    queda: (cuenta.rev || 0) * (1 - ((100 + cuenta.tv) * (cuenta.tm || marca(W, empresa))) / ((100 + cuenta.ti) * marca(W, empresa)))
  };
}; // cuánto pasó ya, hasta dónde piensa llegar y cuánto movió su precio por decisión suya y cuánta plata por mes le deja (o le saca) lo que no pasó
const avisaIVA = W =>
  firmas(W).filter(
    empresa =>
      veIVA(W, empresa, 1) && tocaIVA(W, empresa) && W.a[empresa].tx === undefined && Math.abs(W.a[empresa].ti - W.a[empresa].t0) < 1e-9
  ); // el día del cambio: a quiénes les toca decidir antes de que se mueva un precio
const esperan = W => {
  for (const empresa of firmas(W))
    if (tocaIVA(W, empresa)) {
      const cuenta = W.a[empresa];
      cuenta.tp = 1;
      if (cuenta.tx === undefined) cuenta.tk = cuenta.ti;
    }
}; // desde ahora el precio de cada lugar lo mueve solo quien lo dirige
// Cada empresa remarca en su propio día y mirando solo sus facturas, sus sueldos y su depósito.
const PRICE = {
  [PAPEL.combustible](W) {
    const meta = hay(W, PAPEL.combustible)
        ? PF0 *
          (0.35 * subaDeSueldos(W, PAPEL.combustible) + (((0.65 * W.tc) / TC0) * W.r.wex) / 100) *
          (1 - W.r.des / 100) *
          carga(W, PAPEL.combustible) *
          marca(W, PAPEL.combustible)
        : ((((PF0 * W.tc) / TC0) * W.r.wex) / 100) * FLETE,
      antes = W.pf;
    W.pf += ((meta - antes) * W.r.s_rem) / 100;
    return W.pf / antes;
  },
  [PAPEL.cooperativa](W) {
    const cooperativa = W.a[PAPEL.cooperativa],
      hayCampo = hay(W, PAPEL.cooperativa),
      porSueldos = subaDeSueldos(W, PAPEL.cooperativa) / rendimientoTecnico(W, PAPEL.cooperativa),
      porNafta = W.pf / PF0,
      porExportar = ((((W.tc / TC0) * W.r.wal) / 100) * (1 - W.r.ret / 100)) / 0.95;
    let sumaAntes = 0,
      sumaDespues = 0;
    PRODUCTOS_DEL_PUEBLO.forEach((producto, i) => {
      sumaAntes += W.pc[i];
      if (producto.o === 'X' || !hayCampo)
        W.pc[i] += ((precioAfuera(W, i) * (producto.o === 'X' ? 1 : FLETE) - W.pc[i]) * W.r.s_rem) / 100; // precio de lista del importador
      else {
        const cobertura = cooperativa.st[i] / Math.max(0.01, cooperativa.dem[i] * 11);
        W.scar[i] = acotaEntre(W.scar[i] * (1 + acotaEntre((0.6 - cobertura) * 0.12, 0, 0.06)) + (1 - W.scar[i]) * 0.08, 0.85, 3);
        W.pc[i] +=
          (((PRECIO_DE_PRODUCTOR[i] *
            marca(W, PAPEL.cooperativa) *
            (0.55 * porSueldos + 0.1 * porNafta + 0.35 * porExportar) *
            Math.pow(W.scar[i], ajusteDe(W, 'g' + i) / 50)) /
            factorDeTemporada(W, i, 0.6) -
            W.pc[i]) *
            W.r.s_rem) /
          100;
        const sosten = hayLey(W, 'sos', i);
        if (sosten) W.pc[i] = Math.max(W.pc[i], sosten.v);
      }
      sumaDespues += W.pc[i];
    });
    return sumaDespues / sumaAntes;
  },
  [PAPEL.mayorista](W) {
    const distribuidora = W.a[PAPEL.mayorista],
      porSueldos = subaDeSueldos(W, PAPEL.mayorista) / rendimientoTecnico(W, PAPEL.mayorista),
      porNafta = W.pf / PF0,
      margen = reglaPara(W, 'md', PAPEL.mayorista) / 100,
      sumaAntes = sumaDe(W.pd);
    if (!hay(W, PAPEL.mayorista)) {
      PRODUCTOS_DEL_PUEBLO.forEach((producto, i) => {
        W.pd[i] += ((precioAfuera(W, i) * (1 + MD0) * FLETE - W.pd[i]) * W.r.s_rem) / 100;
      });
      return sumaDe(W.pd) / sumaAntes;
    }
    PRODUCTOS_DEL_PUEBLO.forEach((producto, i) => {
      W.pd[i] +=
        (((distribuidora.cost[i] +
          margen * (0.55 * PRECIO_DE_PRODUCTOR[i] * porSueldos + 0.15 * PRECIO_DE_PRODUCTOR[i] * porNafta + 0.3 * distribuidora.cost[i])) *
          marca(W, PAPEL.mayorista) -
          W.pd[i]) *
          W.r.s_rem) /
        100;
    });
    return sumaDe(W.pd) / sumaAntes;
  },
  [PAPEL.super](W) {
    const supermercado = W.a[PAPEL.super],
      porSueldos = subaDeSueldos(W, PAPEL.super) / rendimientoTecnico(W, PAPEL.super),
      porNafta = W.pf / PF0,
      margen = W.r.ms / 100,
      sumaAntes = sumaDe(W.ps);
    if (!hay(W, PAPEL.super)) {
      PRODUCTOS_DEL_PUEBLO.forEach((producto, i) => {
        W.ps[i] += ((precioAfuera(W, i) * (1 + MD0) * (1 + MS0) * (1 + IVA0) * FLETE - W.ps[i]) * W.r.s_rem) / 100;
      });
      return sumaDe(W.ps) / sumaAntes;
    } // sin quien venda acá, el precio es el de un negocio de afuera más el viaje
    PRODUCTOS_DEL_PUEBLO.forEach((producto, i) => {
      const base = PRECIO_DE_PRODUCTOR[i] * (1 + MD0),
        empty = acotaEntre(1 - supermercado.st[i] / Math.max(0.01, W.dem[i] * 5), 0, 1),
        meta =
          (supermercado.cost[i] + margen * (0.6 * base * porSueldos + 0.1 * base * porNafta + 0.3 * supermercado.cost[i])) *
          (1 + IVA0) *
          carga(W, PAPEL.super) *
          marca(W, PAPEL.super) *
          (1 + ((0.25 * empty * ajusteDe(W, 'g' + i)) / 50) * (ajusteDe(W, 'g' + i) > 50 ? 2 : 1));
      const precio = W.ps[i] + ((meta - W.ps[i]) * W.r.s_rem) / 100;
      const techo = hayLey(W, 'max', i),
        piso = hayLey(W, 'min', i);
      W.ps[i] = acotaEntre(W.r.tope ? Math.min(precio, W.ps[i]) : precio, piso ? piso.v : 0, techo ? techo.v : 1e12);
    });
    return sumaDe(W.ps) / sumaAntes;
  }
};
const precioDeLoElectronico = W => {
  const ley = hayLey(W, 'open', 'elec');
  return ley ? ley.v / 100 : 1;
};
function ajustaPreciosDeServicios(W) {
  for (const empresa of tasadas(W)) {
    const [pesoSueldos, pesoNafta, x] = DATOS_DE_EMPRESA[empresa].w,
      meta =
        (pesoSueldos * subaDeSueldos(W, empresa)) / rendimientoTecnico(W, empresa) +
        ((pesoNafta * W.pf) / PF0) * cambiaTec(W, empresa, 'nafta') +
        (((x *
          cambiaTec(W, empresa, 'insumos') *
          (empresa === PAPEL.electro ? precioDeLoElectronico(W) : empresa === 'gas' ? W.r.wgn / 100 : 1) *
          W.tc) /
          TC0) *
          (1 + W.r.ara / 100)) /
          1.1,
      uso = W.a[empresa].ud === undefined ? W.a[empresa].util || 0.85 : W.a[empresa].ud,
      ajuste = ajusteDe(W, rubro(empresa)) / 50,
      antes = W.px[empresa],
      z = DATOS_DE_EMPRESA[empresa].prod
        ? 1 +
          (CONSTRUCTORAS.includes(empresa) ? 0.15 * acotaEntre((W.a[empresa].util || 0.8) - 0.8, -0.8, 0.6) * Math.min(1, ajuste) : 0) +
          0.5 * ajuste * ajuste * Math.max(0, uso - 1.05)
        : empresa === 'gas'
          ? 1 + 1.2 * ajuste * ajuste * W.gnl.cut
          : empresa === 'luz'
            ? 1 + 0.4 * W.luz.ps
            : 1;
    W.px[empresa] = Math.min(
      antes + ((meta * z * carga(W, empresa) * marca(W, empresa) * (seTrae(W, empresa) ? FLETE : 1) - antes) * W.r.s_rem) / 100,
      topePx(W, empresa)
    );
    const cuenta = W.a[empresa];
    cuenta.piE += (((W.px[empresa] / antes - 1) * 30) / 7 - cuenta.piE) * 0.15;
  }
}
function cambiaPrecios(W, empresa) {
  const cuenta = W.a[empresa],
    cambio = PRICE[empresa](W) - 1;
  cuenta.piE += ((cambio * 30) / 7 - cuenta.piE) * 0.15;
} // lo que espera de los precios sale de los suyos
function pagaEnBonos(W, casa, x, detalle) {
  // sueldo pagado con bonos: nace una deuda del gobierno que circula como moneda
  if (!(x > 0)) return;
  const cuenta = W.a[casa],
    estado = W.a.gob;
  cuenta.qb = (cuenta.qb || 0) + x;
  cuenta.cum += x;
  W.qb += x;
  estado.cum -= x;
  const salidas = W.flu.gob.out,
    i = W.flu[casa].in,
    concepto = 'Sueldo en bonos';
  salidas[concepto] = (salidas[concepto] || 0) + x;
  i[concepto] = (i[concepto] || 0) + x;
  if (W.log) {
    const pago = { d: W.day, f: 'gob', t: casa, x, k: concepto, det: detalle };
    W.tx.push(pago);
    W.ev.push({ ...pago, n: detalle });
  }
}
function empiezaUnaSequia(W) {
  W.shock.sequia = 90;
  anotaNovedad(W, PAPEL.cooperativa, 'Sequía: el campo rinde 60% menos por tres meses.', 'mal');
}
function pierdeLaCosecha(W, empresa, parte, porQue) {
  // se pierde esa parte de lo sembrado; el seguro cubre algo. Devuelve cuánto valía
  const cuenta = W.a[empresa],
    perdida = parte * W.yl[empresa] * (cuenta.rev || 0) * 1.6;
  W.yl[empresa] *= 1 - parte;
  if (cuenta.asg !== false) pagaElSeguro(W, empresa, perdida * 0.6, 'Cosecha perdida por ' + porQue);
  return perdida;
}

/* Economía Espejo · El criterio de cada uno: con qué regla propia decide cuánto gasta una persona y cuándo una empresa toma o despide.
   Lo deja quien decide y el motor lo cumple hasta que lo cambie. Quien no dejó ninguno sigue con la regla de siempre. */
'use strict';

const RIGE = { gasta: 80, usa: 7, toma: { uso: 102, meses: 2, caja: 0.4 }, echa: { uso: 58, meses: 3 }, repone: 70, aguanta: 3 }; // la regla de siempre, para leerla con las mismas palabras
// Lo que una casa sabe de sí misma y puede poner como condición: [cómo se le explica, cuenta, mínimo, máximo]
const MIRA = {
  guardado: ['cuántos meses de sus gastos tiene guardados', (W, cuenta) => saldo(W, cuenta.id) / Math.max(1, cuenta.fijo || 400), 0, 60],
  entra: [
    'cuánto por ciento más o menos entra que de costumbre',
    (W, cuenta) => (cuenta.y / Math.max(1, cuenta.y12 || cuenta.y) - 1) * 100,
    -90,
    200
  ],
  precios: ['cuánto por ciento por mes siente que suben los precios', (W, cuenta) => cuenta.piE * 100, -5, 50],
  banco: [
    'cuántos puntos por mes paga el banco por encima de lo que siente que suben los precios',
    (W, cuenta) => (tasaDeposito(W, cuenta.bank) - cuenta.piE) * 100,
    -20,
    20
  ],
  deuda: ['cuántos meses de sus gastos debe', (W, cuenta) => mide(W, cuenta.id, 'deuda') / Math.max(1, cuenta.fijo || 400), 0, 120],
  buscan: ['cuántas personas de la casa buscan trabajo', (W, cuenta) => mide(W, cuenta.id, 'desocupados'), 0, 6]
};
const tieneCri = persona => persona.age >= 13,
  deLaCasa = (W, casa) => deCasa(W, casa).filter(p => tieneCri(p)); // desde los 13 opina sobre cuánto se gasta
const numeroEntre = (x, minimo, maximo) => (Number.isFinite(aNumero(x)) ? acotaEntre(aNumero(x), minimo, maximo) : undefined);
function limpiaGasto(W, casa, dicho) {
  // deja pasar solo lo que el motor sabe cumplir
  if (!dicho || typeof dicho !== 'object') return null;
  const gasta = numeroEntre(dicho.de100, 30, 130);
  if (gasta === undefined) return null;
  const ahorros = numeroEntre(dicho.ahorros, 0, 30),
    criterio = { g: gasta, u: ahorros === undefined ? RIGE.usa : ahorros, si: [] };
  for (const condicion of enLista(dicho.si).slice(0, 3)) {
    const mirada = condicion && Object.hasOwn(MIRA, condicion.m) && MIRA[condicion.m],
      x = mirada && numeroEntre(condicion.x, mirada[2], mirada[3]),
      y = mirada && numeroEntre(condicion.de100, 30, 130),
      ahorrosSi = mirada && numeroEntre(condicion.ahorros, 0, 30);
    if (!mirada || x === undefined || y === undefined) continue;
    criterio.si.push({ m: condicion.m, o: condicion.o === '<' ? '<' : '>', x, g: y, u: ahorrosSi === undefined ? criterio.u : ahorrosSi });
  }
  const fiestas = numeroEntre(dicho.fiestas, 0, 250);
  if (fiestas !== undefined) criterio.f = fiestas;
  criterio.b = [reglaPara(W, 'mpc', casa), reglaPara(W, 'expe', casa)];
  criterio.d = W.day;
  return criterio;
}
const rigeHoy = (W, cuenta, criterio) =>
  criterio.si.find(condicion => {
    const visto = MIRA[condicion.m][1](W, cuenta);
    return condicion.o === '<' ? visto < condicion.x : visto > condicion.x;
  }) || criterio; // vale la primera condición que se cumple
const deSiempre = (W, cuenta) =>
  acotaEntre(
    reglaPara(W, 'mpc', cuenta.id) / 100 +
      (0.15 * reglaPara(W, 'expe', cuenta.id)) / 100 -
      acotaEntre(W.r.s_aho * (tasaDeposito(W, cuenta.bank) - cuenta.piE), -0.06, 0.18) +
      Ficha.gasto(W, cuenta.id),
    0.4,
    1.15
  );
function gastaP(W, cuenta, persona) {
  // qué parte de lo que entra y de lo guardado gastaría esa persona. Si quien juega mueve la regla después, el criterio se corre lo mismo
  const criterio = persona.cri;
  if (!criterio) return [deSiempre(W, cuenta), RIGE.usa / 100];
  const vale = rigeHoy(W, cuenta, criterio);
  return [
    acotaEntre(
      (vale.g + reglaPara(W, 'mpc', cuenta.id) - criterio.b[0]) / 100 + (0.15 * (reglaPara(W, 'expe', cuenta.id) - criterio.b[1])) / 100,
      0.3,
      1.3
    ),
    vale.u / 100
  ];
}
function gastoDe(W, cuenta) {
  // lo que hace la casa sale de lo que quiere cada uno de los que viven ahí
  const meta = conMeta(W, cuenta);
  if (meta) return [acotaEntre((cuenta.y - meta.x) / Math.max(1, cuenta.y), 0.1, 1.1), 0]; // si le pidieron ahorrar tanto por mes, gasta el resto
  const opinan = W.cri ? deLaCasa(W, cuenta.id) : [],
    pesoTotal = sumaDe(opinan.map(peso));
  if (!opinan.some(p => p.cri)) return [deSiempre(W, cuenta), RIGE.usa / 100];
  let gasta = 0,
    ahorros = 0;
  for (const persona of opinan) {
    const z = gastaP(W, cuenta, persona),
      parte = peso(persona) / pesoTotal;
    gasta += z[0] * parte;
    ahorros += z[1] * parte;
  }
  return [gasta, ahorros];
}
const gastaTot = (cuenta, z) => ((z[0] * cuenta.y + z[1] * (cuenta.dep + (cuenta.cash || 0))) / Math.max(1, cuenta.y)) * 100; // todo lo que gasta, también lo que saca de lo guardado, por cada $100 que entran: la misma cuenta que budget
// ───────── cuándo toma gente un lugar ─────────
const tomaGente = empresa => EMPRESAS.includes(rubro(empresa)) && !STEADY.includes(empresa);
function limpiaPlanta(W, empresa, dicho) {
  if (!dicho || typeof dicho !== 'object' || !tomaGente(empresa)) return null;
  const j = jefe(W, empresa);
  if (!j) return null;
  const anterior = W.a[empresa].cri || RIGE,
    esNunca = x => x === 'nunca' || x === null || x === 0;
  const pideToma = dicho.toma,
    pideEchar = dicho.despide,
    toma = esNunca(pideToma)
      ? 0
      : pideToma
        ? { uso: numeroEntre(pideToma.uso, 20, 200), meses: numeroEntre(pideToma.meses, 1, 24), caja: numeroEntre(pideToma.caja, 0, 24) }
        : anterior.toma,
    echa = esNunca(pideEchar)
      ? 0
      : pideEchar
        ? { uso: numeroEntre(pideEchar.uso, 0, 100), meses: numeroEntre(pideEchar.meses, 1, 24) }
        : anterior.echa,
    porDefecto = { toma: RIGE.toma, echa: RIGE.echa };
  if (pideToma === undefined && pideEchar === undefined && dicho.repone === undefined && dicho.aguanta === undefined) return null;
  for (const [regla, clave] of [
    [toma, 'toma'],
    [echa, 'echa']
  ])
    if (regla)
      for (const campo in porDefecto[clave]) {
        if (regla[campo] === undefined) regla[campo] = porDefecto[clave][campo];
        if (campo === 'meses') regla[campo] = Math.round(regla[campo]);
      }
  if (toma && echa && echa.uso >= toma.uso) echa.uso = Math.max(0, toma.uso - 5);
  const reponeDicho = numeroEntre(dicho.repone, 0, 200),
    aguantaDicho = numeroEntre(dicho.aguanta, 1, 12); // no puede tomar y despedir con el mismo trabajo
  return {
    toma: toma && { ...toma },
    echa: echa && { ...echa },
    repone: reponeDicho === undefined ? anterior.repone : reponeDicho,
    aguanta: aguantaDicho === undefined ? anterior.aguanta : Math.round(aguantaDicho),
    b: [W.r.s_aum, W.r.s_des],
    j: j.id,
    d: W.day,
    hi: 0,
    lo: 0
  };
}
const repone = (W, empresa) => {
  const cuenta = W.a[empresa];
  return (cuenta.util || 0) * 100 > (cuenta.cri ? cuenta.cri.repone : RIGE.repone);
};
function planta(W, empresa) {
  // una vez por mes hace lo que dice su criterio; si cambió quien dirige, el de antes ya no vale
  const cuenta = W.a[empresa],
    criterio = cuenta.cri;
  if (!criterio) return false;
  const j = jefe(W, empresa);
  if (!j || j.id !== criterio.j) {
    delete cuenta.cri;
    return false;
  }
  cuenta.strain = 0;
  const uso = (cuenta.util || 0) * 100;
  criterio.hi = criterio.toma && uso > criterio.toma.uso + W.r.s_aum - criterio.b[0] ? criterio.hi + 1 : 0;
  criterio.lo = criterio.echa && uso < criterio.echa.uso + W.r.s_des - criterio.b[1] ? criterio.lo + 1 : 0;
  if (cuenta.bad >= criterio.aguanta) {
    cuenta.op = 0;
    despide(W, empresa);
    cuenta.bad = 0;
    criterio.hi = criterio.lo = 0;
  } else if (criterio.toma && criterio.hi >= criterio.toma.meses && !cuenta.op && cuenta.dep > cuenta.costM * criterio.toma.caja) {
    abreBusqueda(W, empresa, 1, ': no da abasto');
    criterio.hi = 0;
  } else if (criterio.echa && criterio.lo >= criterio.echa.meses) {
    cuenta.op = 0;
    despide(W, empresa);
    criterio.lo = 0;
  }
  return true;
}
function olvida(W, id) {
  // vuelve a la regla de siempre
  const cuenta = W.a[id];
  if (!cuenta) return false;
  if (cuenta.k !== 'hogar') {
    const tenia = !!cuenta.cri;
    delete cuenta.cri;
    return tenia;
  }
  let borrados = 0;
  for (const persona of W.p)
    if (persona.h === id && persona.cri) {
      delete persona.cri;
      borrados++;
    }
  return borrados > 0;
}
// ───────── si le pasó algo desde la última vez que lo pensó ─────────
const fotoP = (W, persona) => {
    const cuenta = W.a[persona.h];
    return { d: W.day, y: cuenta.y, k: canastaRecordada(cuenta), j: persona.job || '', n: cuenta.np };
  },
  fotoF = (W, lugar) => {
    const cuenta = W.a[lugar],
      j = jefe(W, lugar);
    return { d: W.day, y: cuenta.rev || 0, c: cuenta.dep || 0, j: j ? j.id : -1, p: W.cpi };
  };
const mira = (W, x) => {
  if (typeof x === 'string') W.a[x].mir = fotoF(W, x);
  else x.mir = fotoP(W, x);
};
function novedad(W, x) {
  // qué cambió; vacío si nada, null si nunca lo pensó
  const cambios = [],
    antes = typeof x === 'string' ? W.a[x].mir : x.mir;
  if (!antes) return null;
  if (typeof x === 'string') {
    const hoy = fotoF(W, x),
      ventas = antes.y ? hoy.y / antes.y / (hoy.p / antes.p) - 1 : 0;
    if (hoy.j !== antes.j) cambios.push('cambió quien dirige');
    if (Math.abs(ventas) > 0.15)
      cambios.push(`vende ${Math.round(Math.abs(ventas) * 100)}% ${ventas > 0 ? 'más' : 'menos'}, descontando los precios`);
    if (hoy.c < antes.c * 0.6) cambios.push('le queda mucha menos plata en caja');
  } else {
    const hoy = fotoP(W, x),
      costo = hoy.k / antes.k - 1,
      alcanza = hoy.y / antes.y / (hoy.k / antes.k) - 1;
    if (hoy.j !== antes.j) cambios.push(!hoy.j ? 'dejó de tener trabajo' : antes.j ? 'cambió de trabajo' : 'consiguió trabajo');
    if (hoy.n !== antes.n) cambios.push(hoy.n > antes.n ? 'hay más gente en la casa' : 'hay menos gente en la casa');
    if (Math.abs(costo) > 0.1) cambios.push(`su compra de siempre ${costo > 0 ? 'subió' : 'bajó'} ${Math.round(Math.abs(costo) * 100)}%`);
    if (Math.abs(alcanza) > 0.1)
      cambios.push(`lo que entra en su casa le alcanza para ${Math.round(Math.abs(alcanza) * 100)}% ${alcanza > 0 ? 'más' : 'menos'}`);
  }
  const cita = (typeof x === 'string' ? W.a[x] : x).vol;
  if (cita && W.day >= cita.d) cambios.push(`había dicho que para esta fecha volvía a mirarlo: «${cita.x}»`);
  if (W.day - antes.d >= 365) cambios.push('pasó un año');
  return cambios;
}
// ───────── en un experimento: a quién le pasó algo que lo haga pensar ─────────
// sinCambio es la copia sin el cambio: lo que también pasa ahí, como el aguinaldo o las vacaciones, no es novedad
const brecha = (W, sinCambio, casa) => {
  const cuenta = W.a[casa],
    otra = sinCambio.a[casa];
  return otra && cuenta.k === 'hogar' ? (cuenta.y - (otra.y * W.cpi) / sinCambio.cpi) / Math.max(1, otra.y) : 0;
}; // cuánto más o menos le rinde lo que entra
const brechaF = (W, sinCambio, lugar) => {
  const cuenta = W.a[lugar],
    otra = sinCambio.a[lugar];
  return otra && otra.rev > 0 ? (cuenta.rev || 0) / W.cpi / (otra.rev / sinCambio.cpi) - 1 : 0;
};
const vistazo = (W, sinCambio, x) =>
  x === 'bc'
    ? {
        d: W.day,
        g: (W.a.bc.usd - sinCambio.a.bc.usd) / W.usd0,
        u: W.a.bc.usd / W.usd0,
        j: (j => (j ? j.id : -1))(jefe(W, x)),
        v: -1,
        t: W.tc / sinCambio.tc,
        tc: W.tc
      }
    : typeof x === 'string'
      ? {
          d: W.day,
          g: brechaF(W, sinCambio, x),
          j: (j => (j ? j.id : -1))(jefe(W, x)),
          v: tocaIVA(W, x) ? W.r.iva : -1,
          t: W.tc / sinCambio.tc,
          tc: W.tc
        }
      : { d: W.day, g: brecha(W, sinCambio, x.h), j: x.job || '', n: W.a[x.h].np, h: x.h, t: W.tc / sinCambio.tc, tc: W.tc };
const quejas = (W, lugar, desde) => (W.a[lugar].qj || []).filter(q => q.d >= desde); // lo que le reclamaron desde ese día
const comoEstan = (W, sinCambio, lugar, cuenta) => {
  const precioEn = W =>
    lugar === PAPEL.super
      ? sumaDe(PRODUCTOS_DEL_PUEBLO.map((g, i) => W.ps[i] * (cuenta ? consumoMensual(cuenta, i) : 1)))
      : lugar === PAPEL.combustible
        ? W.pf
        : W.px[lugar] === undefined
          ? W.px[rubro(lugar)]
          : W.px[lugar];
  return precioEn(W) / precioEn(sinCambio) - 1;
}; // cuánto más caro o más barato vende un lugar, comparado con cómo vendería sin el cambio
const enPesos = dolar => Math.round((dolar / TC0) * DOLAR);
const PIENSA = { casa: 0.05, lugar: 0.12, calma: 90, dolar: 0.1, reservas: 0.15, poco: 0.25 }; // desde qué diferencia se da cuenta, y cuántos días pasan hasta que vuelve a hacer cuentas
function lePaso(W, sinCambio, x, antes) {
  // qué le pasó desde la última vez que lo pensó: [motivo, contado]
  const esLugar = typeof x === 'string',
    hoy = vistazo(W, sinCambio, x),
    motivos = [],
    cita = (esLugar ? W.a[x] : x).vol;
  if (cita && W.day >= cita.d)
    motivos.push(['cita', `${esLugar ? '' : x.n + ' '}había dicho ${cita.si ? '' : 'que para esta fecha volvía a mirarlo: '}«${cita.x}»`]);
  if (!antes) return motivos;
  if (esLugar) {
    if (hoy.v !== antes.v && hoy.v >= 0) motivos.push(['iva', 'cambió el IVA de lo que vende']);
    if (hoy.j !== antes.j) motivos.push(['jefe', 'cambió quien está a cargo']);
    if (quejas(W, x, antes.d).length > 2) motivos.push(['queja', 'clientes le reclamaron']);
  } else {
    if (hoy.j !== antes.j)
      motivos.push([
        'trabajo',
        !hoy.j ? `${x.n} dejó de tener trabajo` : antes.j ? `${x.n} cambió de trabajo` : `${x.n} consiguió trabajo`
      ]);
    if (hoy.h !== antes.h) motivos.push(['casa', `${x.n} se mudó`]);
    else if (hoy.n !== antes.n) motivos.push(['casa', hoy.n > antes.n ? 'hay más gente en la casa' : 'hay menos gente en la casa']);
  }
  if (!esLugar && antes.d0 && W.day - antes.d >= 28 && W.r.iva !== sinCambio.r.iva)
    motivos.push(['precios', 'ya hizo un mes de compras desde que cambió el IVA']);
  if (antes.t && Math.abs(hoy.t / antes.t - 1) > PIENSA.dolar)
    motivos.push(['dolar', `el dólar pasó de $ ${enPesos(antes.tc)} a $ ${enPesos(hoy.tc)}`]); // lo sabe todo el mundo
  if (x === 'bc') {
    if (Math.abs(hoy.g - antes.g) > PIENSA.reservas)
      motivos.push(['reservas', 'cambió cuántos dólares hay en reservas, comparado con los que habría sin el cambio']);
    else if (hoy.u < PIENSA.poco && W.day - antes.d >= 28)
      motivos.push(['reservas', 'quedan pocos dólares: ya no alcanza para todo lo que se quiere importar']);
    return motivos;
  }
  const diferencia = hoy.g - antes.g;
  if (W.day - antes.d >= PIENSA.calma || antes.d0)
    if (Math.abs(diferencia) > (esLugar ? PIENSA.lugar : PIENSA.casa))
      motivos.push([
        'plata',
        esLugar
          ? 'cambió lo que vende, comparado con lo que vendería sin el cambio'
          : 'cambió lo que le rinde la plata, comparado con cómo sería sin el cambio'
      ]);
  return motivos;
}

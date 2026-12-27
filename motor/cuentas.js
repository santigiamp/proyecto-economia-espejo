/* Economía Espejo · Todo pago pasa por acá. Cada peso que sale de un lado entra en otro; las empresas llevan partida doble. */
'use strict';

// ───────── contabilidad ─────────
const NOCOSA = /tierra|Compra de casa|Arriendo|Alquiler|Aporte|Comisión|acciones|Dividendos|Honorarios|Sueldo/; // pagos que no son la compra de una cosa: si el lugar no está, no se hacen ni se traen de afuera
const ausB = (W, banco) => (W.aus && W.aus[banco]) || 0; // lo que dejó en ese banco gente que se fue y no pudo cambiar a dólares: es plata de afuera, de nadie del pueblo; para el banco es un depósito como cualquier otro
const tieneCuentaPropia = cuenta => cuenta.k === 'hogar' || cuenta.k === 'empresa' || cuenta.k === 'iglesia';
function mueveSaldo(W, id, x) {
  // x>0 acredita, x<0 debita
  const cuenta = W.a[id];
  cuenta.cum += x;
  if (tieneCuentaPropia(cuenta)) {
    cuenta.dep += x;
    const banco = W.a[cuenta.bank];
    banco.deps += x;
    banco.res += x;
  } else if (cuenta.k === 'banco') cuenta.res += x;
  else if (cuenta.k === 'gob') cuenta.cta += x;
  else if (cuenta.k === 'ext') {
    if (esNacional(W)) W.a.bc.usd -= x / W.tc;
    else cuenta.cta += x;
  }
}
function pagaAUnLugarCerrado(W, quienPaga, quienCobra, x, concepto, detalle) {
  // queda anotado qué se quiso comprar y no se pudo (W.nohay) · a un lugar que cerró o que nunca abrió nadie le paga: lo que no se le compra queda en manos de quien iba a pagar
  const noHubo = W.nohay || (W.nohay = {}),
    pedido = noHubo[quienCobra] || (noHubo[quienCobra] = {});
  pedido[concepto] = (pedido[concepto] || 0) + x;
  return quienPaga !== 'ext' && seTrae(W, quienCobra) && !NOCOSA.test(concepto) ? deAfuera(W, quienPaga, x, concepto, detalle) : 0;
}
function pagaParteEnBonos(W, quienPaga, quienCobra, x, concepto) {
  // si el que paga tiene bonos y el otro los toma, esa parte se paga con bonos. Devuelve cuánto se cubrió así
  const cuentaPaga = W.a[quienPaga],
    cuentaCobra = W.a[quienCobra];
  let enBonos = 0; // parte en bonos, si el que paga tiene y el otro los toma
  if (
    cuentaPaga.qb > 0.5 &&
    W.qb &&
    ((quienCobra === 'gob' && quienPaga !== 'gob') ||
      (tieneCuentaPropia(cuentaCobra) && /^Compra (en|may)|IVA|Alquiler|Remedios|Bar|Peluq|Ropa|Combust/.test(concepto)))
  ) {
    const valorBono = quienCobra === 'gob' ? 1 : W.qv;
    enBonos = Math.min(x * (quienCobra === 'gob' ? 0.8 : 0.5), cuentaPaga.qb * valorBono);
    const bonos = enBonos / valorBono;
    cuentaPaga.qb -= bonos;
    cuentaPaga.cum -= bonos;
    if (quienCobra === 'gob') W.qb -= bonos;
    else cuentaCobra.qb = (cuentaCobra.qb || 0) + bonos;
    cuentaCobra.cum += bonos;
  }
  return enBonos;
}
function anotaEnAcumulado(W, quienPaga, quienCobra, x, concepto) {
  // lo que cada uno cobró y pagó desde el cambio (W.ac)
  const libroPaga = W.ac[quienPaga] || (W.ac[quienPaga] = { i: {}, o: {} }),
    libroCobra = W.ac[quienCobra] || (W.ac[quienCobra] = { i: {}, o: {} });
  libroPaga.o[concepto] = (libroPaga.o[concepto] || 0) + x;
  libroCobra.i[concepto] = (libroCobra.i[concepto] || 0) + x;
}
function registraMovimiento(W, quienPaga, quienCobra, x, concepto, detalle) {
  const par = quienPaga + '|' + quienCobra,
    junto = W.pairN[par];
  if (!junto) W.pairN[par] = { f: quienPaga, t: quienCobra, x, k: concepto, m: x };
  else {
    junto.x += x;
    if (x > junto.m) {
      junto.m = x;
      junto.k = concepto;
    }
  }
  W.tx.push({ d: W.day, f: quienPaga, t: quienCobra, x, k: concepto, det: detalle });
  if (W.tx.length > 1600) W.tx.splice(0, 400);
  W.ev.push({
    f: quienPaga,
    t: quienCobra,
    x,
    k: concepto,
    d: W.day,
    n: typeof detalle === 'string' ? detalle : '',
    q: Array.isArray(detalle) ? sumaDe(detalle.map(d => d[1])) : 0
  });
  if (W.ev.length > 5000) W.ev.splice(0, 1000);
}
function pagaA(W, quienPaga, quienCobra, x, concepto, detalle) {
  if (!(x > 0.005)) return 0;
  if (W.a[quienCobra].shut && W.a[quienCobra].k === 'empresa') return pagaAUnLugarCerrado(W, quienPaga, quienCobra, x, concepto, detalle);
  vendeLocal(W, quienPaga, quienCobra, x);
  const enBonos = pagaParteEnBonos(W, quienPaga, quienCobra, x, concepto);
  mueveSaldo(W, quienPaga, enBonos - x);
  mueveSaldo(W, quienCobra, x - enBonos);
  const salidas = W.flu[quienPaga].out,
    entradas = W.flu[quienCobra].in;
  salidas[concepto] = (salidas[concepto] || 0) + x;
  entradas[concepto] = (entradas[concepto] || 0) + x;
  if (W.ac) anotaEnAcumulado(W, quienPaga, quienCobra, x, concepto);
  if (W.lib) {
    anota(W, quienPaga, concepto, x, false);
    anota(W, quienCobra, concepto, x, true);
  }
  if (W.log) registraMovimiento(W, quienPaga, quienCobra, x, concepto, detalle);
  return x;
}
const billetesEnCasas = W => {
  let x = 0;
  for (const casa of hogares(W)) x += W.a[casa].cash || 0;
  return x;
}; // billetes en las casas
const saldoEntreCasas = (W, id) => {
  let x = 0;
  for (const deuda of W.lent) {
    if (deuda.f === id) x += deuda.x;
    if (deuda.t === id) x -= deuda.x;
  }
  return x;
}; // lo que le deben otros hogares menos lo que debe
function patrimonioFinanciero(W, id) {
  const cuenta = W.a[id];
  if (tieneCuentaPropia(cuenta))
    return (
      saldoEntreCasas(W, id) +
      (cuenta.qb || 0) +
      (cuenta.cash || 0) +
      cuenta.dep +
      (cuenta.froz || 0) +
      (cuenta.usd || 0) * W.tc -
      cuenta.loan -
      cuenta.hipo -
      (cuenta.card || 0)
    );
  if (cuenta.k === 'banco') return cuenta.res + cuenta.loans + cuenta.bonos - cuenta.deps - cuenta.red;
  if (cuenta.k === 'gob') return cuenta.cta - W.qb - W.a[BANKS[0]].bonos - W.a[BANKS[1]].bonos - cuenta.adel - (cuenta.fx || 0) * W.tc;
  if (cuenta.k === 'bc')
    return (
      cuenta.usd * W.tc +
      (esNacional(W) ? W.a.gob.adel : -W.a.ext.cta) +
      W.a[BANKS[0]].red +
      W.a[BANKS[1]].red -
      W.a[BANKS[0]].res -
      W.a[BANKS[1]].res -
      W.a.gob.cta -
      billetesEnCasas(W)
    );
  return (
    ausB(W, BANKS[0]) +
    ausB(W, BANKS[1]) -
    (W.a.bc.usd + dolaresGuardados(W)) * W.tc +
    (W.a.gob.fx || 0) * W.tc +
    (esNacional(W) ? 0 : W.a.ext.cta + W.a.gob.adel)
  );
}
// El rastro de un cambio: A y B son el mismo pueblo con y sin él, y W.ac guarda lo que cada uno cobró y pagó desde ese día
const NOCTA = /^(Préstamo|Cuota|Devoluci|Depósito|Compra de dólares|Venta de dólares)/;
function huella(A, B) {
  // para cada uno: cuánto se separó, contra lo que mueve en un mes, y por qué pagos
  const rastros = {},
    vacio = { i: {}, o: {} };
  for (const id in A.a) {
    const con = (A.ac || {})[id] || vacio,
      sin = (B.ac || {})[id] || vacio,
      pagos = [];
    let movido = 0;
    for (const lado of ['i', 'o'])
      for (const concepto of new Set([...Object.keys(con[lado]), ...Object.keys(sin[lado])])) {
        const difer = (con[lado][concepto] || 0) - (sin[lado][concepto] || 0);
        if (!NOCTA.test(concepto)) movido += sin[lado][concepto] || 0;
        if (Math.abs(difer) > 1) pagos.push([lado, concepto, difer]);
      }
    if (!pagos.length) continue;
    pagos.sort((x, y) => Math.abs(y[2]) - Math.abs(x[2]));
    const previo = B.prev && B.prev[id],
      mensual = previo ? Math.max(sumaDe(Object.values(previo.in)), sumaDe(Object.values(previo.out))) : 0,
      difEntradas = sumaDe(pagos.filter(x => x[0] === 'i').map(x => x[2])),
      difSalidas = sumaDe(pagos.filter(x => x[0] === 'o').map(x => x[2])),
      mayor = Math.max(Math.abs(difEntradas), Math.abs(difSalidas)),
      meses = Math.max(1, (B.day - (B.ac0 || B.day)) / 30);
    rastros[id] = { l: pagos, di: difEntradas, dd: difSalidas, z: mayor / Math.max(60, mensual) / meses, g: mayor, mv: movido };
  } // z: parte de lo que mueve en un mes, por mes
  return rastros;
}
function revisaLasCuentas(W) {
  // cada peso tiene contrapartida: devuelve el mayor desvío encontrado
  let desvio = 0,
    suma = 0;
  for (const id in W.a) {
    const patrimonio = patrimonioFinanciero(W, id);
    suma += patrimonio;
    desvio = Math.max(desvio, Math.abs(patrimonio - W.a[id].cum));
  }
  for (const banco of BANKS) {
    let depositos = 0,
      prestamos = 0;
    for (const id in W.a)
      if (W.a[id].bank === banco) {
        depositos += W.a[id].dep + (W.a[id].froz || 0);
        prestamos += W.a[id].loan + W.a[id].hipo + (W.a[id].card || 0);
      }
    depositos += ausB(W, banco);
    desvio = Math.max(desvio, Math.abs(depositos - W.a[banco].deps), Math.abs(prestamos - W.a[banco].loans));
  }
  return Math.max(desvio, Math.abs(suma));
}
function ponPrecioDelDolar(W, nuevo) {
  const suba = nuevo - W.tc,
    delCentral = W.a.bc.usd * suba;
  W.a.bc.cum += delCentral;
  W.a.ext.cum -= delCentral;
  for (const casa of hogares(W)) {
    const x = (W.a[casa].usd || 0) * suba;
    W.a[casa].cum += x;
    W.a.ext.cum -= x;
  }
  if (W.a.gob.fx) {
    const x = W.a.gob.fx * suba;
    W.a.gob.cum -= x;
    W.a.ext.cum += x;
  }
  W.tc = nuevo;
}
function anotaNovedad(W, quien, texto, tono) {
  if (W.log) {
    W.news.unshift({ d: W.day, n: quien, t: texto, tone: tono });
    W.news.length = Math.min(W.news.length, 40);
  }
}

// ───────── libros de cada empresa: partida doble ─────────
// Cada cobro o pago entra dos veces: de dónde sale y a dónde va. A fin de mes se cuentan las existencias, se descuenta el desgaste y se arma el balance. Los saldos salen solo de los asientos; después se comparan con lo que la empresa tiene de verdad.
const CTA = {
  // cuenta: [nombre, grupo] · AC activo corriente, AN no corriente, PA pasivo, PN patrimonio, IN ingresos, GA gastos
  ban: ['Caja y banco', 'AC'],
  mer: ['Mercaderías', 'AC'],
  bie: ['Máquinas e instalaciones', 'AN'],
  inm: ['Casas para alquilar', 'AN'],
  tie: ['Tierras', 'AN'],
  pre: ['Préstamos a clientes', 'AC'],
  bon: ['Bonos públicos', 'AC'],
  loa: ['Préstamos bancarios', 'PA'],
  iva: ['IVA a pagar', 'PA'],
  dep: ['Depósitos de clientes', 'PA'],
  red: ['Adelantos del Banco Central', 'PA'],
  cap: ['Capital', 'PN'],
  acu: ['Resultados de meses anteriores', 'PN'],
  div: ['Ganancias repartidas', 'PN'],
  ven: ['Ventas', 'IN'],
  exi: ['Lo que crecieron el rodeo y las existencias', 'IN'],
  oin: ['Otros ingresos', 'IN'],
  ten: ['Cambio de valor de casas y tierras', 'IN'],
  cmv: ['Costo de lo vendido', 'GA'],
  exp: ['Retenciones, regalías y aranceles', 'GA'],
  sue: ['Sueldos y dirección', 'GA'],
  ene: ['Energía', 'GA'],
  ser: ['Servicios contratados', 'GA'],
  man: ['Mantenimiento y arreglos', 'GA'],
  amo: ['Desgaste de máquinas e instalaciones', 'GA'],
  imp: ['Tasas', 'GA'],
  fin: ['Intereses y comisiones', 'GA'],
  inc: ['Préstamos que no se cobran', 'GA'],
  otr: ['Diferencias y redondeos', 'GA'],
  iga: ['Impuesto a las ganancias', 'GA']
};
const ctn = (empresa, codigo) => (CTN[codigo] && CTN[codigo][empresa]) || CTA[codigo][0],
  VAR = empresa => (CONENE.includes(empresa) ? ['cmv', 'exp', 'ene'] : ['cmv', 'exp']),
  memoC = {};
function ctaDe(concepto, esCobro, esBanco) {
  // contra qué cuenta va cada cobro (esCobro) o pago
  const clave = (esCobro ? '+' : '-') + (esBanco ? 'b' : '') + concepto;
  if (memoC[clave] !== undefined) return memoC[clave];
  const recuerda = x => (memoC[clave] = x);
  if (/^Rescate de bonos|^Compra de bonos/.test(concepto)) return recuerda('');
  if (esCobro)
    return recuerda(
      /^Aporte de los|^Emisión de acc|^Inversión extr|^Rescate bancario/.test(concepto)
        ? 'cap'
        : concepto === 'Préstamo nuevo'
          ? 'loa'
          : /^Compra de casa/.test(concepto)
            ? 'inm'
            : /tierra/.test(concepto) && !/Arriendo/.test(concepto)
              ? 'tie'
              : !esBanco && /^Intereses|Siniestro|Reaseguro|empresas públicas/.test(concepto)
                ? 'oin'
                : 'ven'
    );
  return recuerda(
    concepto === 'Cuota de capital'
      ? 'loa'
      : concepto === 'IVA'
        ? 'iva'
        : concepto === 'Dividendos'
          ? 'div'
          : /^Compra de máq|^Obras en la|^Importación de máq/.test(concepto)
            ? 'bie'
            : /viviend|^Compra de casa/.test(concepto)
              ? 'inm'
              : /tierra/.test(concepto) && !/Arriendo/.test(concepto)
                ? 'tie'
                : esBanco && /Intereses/.test(concepto)
                  ? 'cmv'
                  : /^Compra |^Importación|^Energía comprada|Insumos|^Materiales|Siniestro|Reaseguro/.test(concepto)
                    ? 'cmv'
                    : /^Sueldo|Aguinaldo|directorio/.test(concepto)
                      ? 'sue'
                      : /Nafta|Electricidad|^Gas$|^Agua y/.test(concepto)
                        ? 'ene'
                        : /las ganancias/.test(concepto)
                          ? 'iga'
                          : /Reten|Regal|Arancel/.test(concepto)
                            ? 'exp'
                            : /Tasa local|Impuesto|Patente/.test(concepto)
                              ? 'imp'
                              : /Intereses|Comisiones banc/.test(concepto)
                                ? 'fin'
                                : /Mantenim|Arreglo|Reparac|Indemniz/.test(concepto)
                                  ? 'man'
                                  : 'ser'
  );
}
function asiento(W, empresa, concepto, partida, x, dia = W.day) {
  // partida: [debe, haber]; suma con el asiento igual del mismo día
  const libro = W.lib[empresa];
  if (Math.abs(x) < 1e-6) return;
  if (x < 0) {
    partida = [partida[1], partida[0]];
    x = -x;
  }
  const saldos = libro.s;
  saldos[partida[0]] = (saldos[partida[0]] || 0) + x;
  saldos[partida[1]] = (saldos[partida[1]] || 0) - x;
  const asientos = libro.m;
  for (let i = asientos.length - 1; i >= 0 && asientos[i][0] === dia; i--)
    if (asientos[i][1] === concepto && asientos[i][2] === partida[0] && asientos[i][3] === partida[1]) {
      asientos[i][4] += x;
      return;
    }
  asientos.push([dia, concepto, partida[0], partida[1], x]);
}
function anota(W, id, concepto, x, esCobro) {
  const libro = W.lib && W.lib[id];
  if (!libro) return;
  const codigo = ctaDe(concepto, esCobro, W.a[id].k === 'banco');
  if (codigo) asiento(W, id, concepto, esCobro ? ['ban', codigo] : [codigo, 'ban'], x);
}
const stockV = (W, empresa) =>
  empresa === PAPEL.super
    ? sumaDe(W.a[PAPEL.super].st.map((q, i) => q * W.pd[i]))
    : empresa === PAPEL.mayorista
      ? sumaDe(W.a[PAPEL.mayorista].st.map((q, i) => q * W.a[PAPEL.mayorista].cost[i]))
      : empresa === PAPEL.cooperativa
        ? sumaDe(W.a[PAPEL.cooperativa].st.map((q, i) => q * W.pc[i] * 0.8)) + W.herd[PAPEL.cooperativa] * precioPorCabeza(W)
        : empresa === PAPEL.estancia
          ? W.herd[PAPEL.estancia] * precioPorCabeza(W) + W.silo * W.bol.gr.p
          : 0; // al costo
const casasV = (W, empresa) =>
    sumaDe(hogares(W).map(casa => (W.a[casa].prop === empresa && W.a[casa].lot !== 1 && !W.a[casa].obr ? valorDeCasa(W, casa) : 0))),
  tieV = (W, empresa) => W.land.o.filter(o => o === empresa).length * W.land.p,
  cajaV = cuenta => (cuenta.k === 'banco' ? cuenta.res : cuenta.dep + (cuenta.froz || 0) + (cuenta.qb || 0));
function abreLibros(W) {
  W.lib = {};
  for (const empresa of [...firmas(W), ...BANKS]) abreLibro(W, empresa);
}
function abreLibro(W, empresa) {
  {
    const cuenta = W.a[empresa],
      esBanco = cuenta.k === 'banco',
      saldos = esBanco
        ? { ban: cuenta.res, pre: cuenta.loans, bon: cuenta.bonos, dep: -cuenta.deps, red: -cuenta.red, bie: 6000 }
        : {
            ban: cajaV(cuenta),
            mer: stockV(W, empresa),
            bie: cuenta.costM * (BIE[empresa] || 2.5),
            inm: casasV(W, empresa),
            tie: tieV(W, empresa),
            loa: -cuenta.loan,
            iva: -cuenta.iva
          };
    saldos.cap = -sumaDe(Object.values(saldos));
    W.lib[empresa] = { s: saldos, i: { ...saldos }, m: [], p: null, h: [] };
  }
}
function asientosDeFinDeMesDeBanco(W, empresa) {
  const cuenta = W.a[empresa],
    libro = W.lib[empresa],
    saldos = libro.s;
  const creditosNuevos = cuenta.loans - (saldos.pre || 0),
    aPagar = clave => -(saldos[clave] || 0),
    netoAntes =
      -(saldos.cap || 0) -
      (saldos.acu || 0) -
      (saldos.div || 0) +
      sumaDe(
        Object.keys(saldos)
          .filter(k => /IN|GA/.test(CTA[k][1]))
          .map(k => -saldos[k])
      ) -
      (saldos.bie || 0),
    perdidas = netoAntes - (cuenta.res + cuenta.loans + cuenta.bonos - cuenta.deps - cuenta.red);
  if (libro.abs) {
    asiento(W, empresa, 'Absorbe al otro banco', ['pre', 'cap'], -perdidas);
    asiento(W, empresa, 'Clientes que se suman', ['pre', 'dep'], creditosNuevos + perdidas);
    libro.abs = 0;
  } else {
    asiento(W, empresa, 'Créditos dados menos cuotas cobradas', ['pre', 'dep'], creditosNuevos + perdidas);
    asiento(W, empresa, 'Préstamos que no se cobran', ['inc', 'pre'], perdidas);
  }
  asiento(W, empresa, 'Compra o cobro de bonos', ['bon', 'ban'], cuenta.bonos - (saldos.bon || 0));
  asiento(W, empresa, 'Adelantos del Banco Central', ['ban', 'red'], cuenta.red - aPagar('red'));
  asiento(W, empresa, 'Movimiento de las cuentas de clientes', ['ban', 'dep'], cuenta.deps - aPagar('dep'));
}
function asientosDeFinDeMesDeEmpresa(W, empresa) {
  const cuenta = W.a[empresa],
    saldos = W.lib[empresa].s;
  asiento(W, empresa, 'IVA incluido en las ventas', ['ven', 'iva'], cuenta.iva + (saldos.iva || 0));
  asiento(
    W,
    empresa,
    'Recuento de existencias',
    ['mer', empresa === PAPEL.cooperativa || empresa === PAPEL.estancia ? 'exi' : 'cmv'],
    stockV(W, empresa) - (saldos.mer || 0)
  );
  asiento(W, empresa, 'Nuevo valor de las casas', ['inm', 'ten'], casasV(W, empresa) - (saldos.inm || 0));
  asiento(W, empresa, 'Nuevo valor de las tierras', ['tie', 'ten'], tieV(W, empresa) - (saldos.tie || 0));
  asiento(W, empresa, 'Deuda que el banco dio por perdida', ['loa', 'oin'], -(cuenta.loan + (saldos.loa || 0)));
  if (W.qb > 0 || W.r.bon) W.qbx = 1;
  if (W.qbx) asiento(W, empresa, 'Diferencia por usar bonos', ['ban', 'otr'], cajaV(cuenta) - saldos.ban);
}
function armaBalanceDelMes(W, empresa) {
  // saca el resultado y el balance, los guarda y deja los saldos listos para el mes que empieza
  const cuenta = W.a[empresa],
    libro = W.lib[empresa],
    saldos = libro.s,
    dia = W.day;
  const resultados = {},
    mayor = {};
  for (const clave in saldos) if (/IN|GA/.test(CTA[clave][1])) resultados[clave] = -saldos[clave];
  const ganancia = sumaDe(Object.values(resultados));
  for (const clave of new Set([...Object.keys(libro.i), ...Object.keys(saldos)])) {
    const debe = sumaDe(libro.m.filter(m => m[2] === clave).map(m => m[4])),
      haber = sumaDe(libro.m.filter(m => m[3] === clave).map(m => m[4])),
      i = libro.i[clave] || 0;
    if (Math.abs(i) + debe + haber > 0.01) mayor[clave] = [i, debe, haber, i + debe - haber];
  }
  const balance = {};
  for (const clave in saldos) if (!/IN|GA/.test(CTA[clave][1]) && Math.abs(saldos[clave]) > 0.005) balance[clave] = saldos[clave];
  const gastosFijos = -sumaDe(
    Object.keys(resultados)
      .filter(k => CTA[k][1] === 'GA' && !['cmv', 'iga'].includes(k))
      .map(k => resultados[k])
  );
  libro.p = {
    d: dia,
    asi: libro.m.map(m => [m[0], m[1], m[2], m[3], +m[4].toFixed(2)]),
    may: mayor,
    r: resultados,
    R: ganancia,
    bal: balance,
    dif: Math.max(Math.abs(sumaDe(Object.values(balance)) - ganancia), Math.abs(saldos.ban - cajaV(cuenta)))
  };
  libro.h.push(
    [
      W.day,
      resultados.ven || 0,
      -(resultados.cmv || 0),
      gastosFijos,
      ganancia,
      -(saldos.cap || 0) - (saldos.acu || 0) - (saldos.div || 0) + ganancia
    ].map(x => +x.toFixed(1))
  );
  if (libro.h.length > 36) libro.h.shift();
  for (const clave in resultados) delete saldos[clave];
  saldos.acu = (saldos.acu || 0) + (saldos.div || 0) - ganancia;
  delete saldos.div;
  libro.i = { ...saldos };
  libro.m = [];
}
function cierraLibros(W) {
  // fin de mes: ajustes, resultado y balance
  for (const empresa in W.lib) {
    const cuenta = W.a[empresa],
      saldos = W.lib[empresa].s;
    if (cuenta.shut) {
      delete W.lib[empresa];
      continue;
    }
    if (cuenta.k === 'banco') asientosDeFinDeMesDeBanco(W, empresa);
    else asientosDeFinDeMesDeEmpresa(W, empresa);
    asiento(W, empresa, 'Desgaste del mes', ['amo', 'bie'], (saldos.bie || 0) * FIJO.desC);
    armaBalanceDelMes(W, empresa);
  }
}
function costos(W, empresa) {
  // qué parte de lo que gasta depende de cuánto vende y cuánto tiene que vender para no perder
  const libro = W.lib && W.lib[empresa],
    cierre = libro && libro.p;
  if (!cierre) return null;
  const resultados = cierre.r,
    ventas = resultados.ven || 0,
    variables = VAR(empresa),
    gastoVariable = -sumaDe(variables.map(k => resultados[k] || 0)),
    gastoFijo = -sumaDe(
      Object.keys(resultados)
        .filter(clave => CTA[clave][1] === 'GA' && !variables.includes(clave) && !['iga', 'inc', 'otr'].includes(clave))
        .map(k => resultados[k])
    ),
    margen = ventas > 1 ? 1 - gastoVariable / ventas : 0;
  return { v: ventas, va: gastoVariable, fi: gastoFijo, mc: margen, eq: margen > 0.01 ? gastoFijo / margen : null, R: cierre.R };
}

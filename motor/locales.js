/* Economía Espejo · Los lugares de barrio: negocios con dueño propio, locales de una empresa del centro y lugares del Estado. Quién trabaja en cada uno y dónde compra cada casa.
   Con más gente no alcanza con sumar casas: cada oficio necesita su lugar. Cada tantas casas nuevas (`LOC_CADA`) hay un lote para un lugar de trabajo, y qué va en cada uno sale de cuánta gente trabaja en cada cosa.
   Hay tres clases. Un **negocio propio** (`PROPIO`: bar, peluquería, taller, tienda, farmacia, estudio) es una empresa más del motor: tiene dueño, caja, precio, sueldos, impuestos y libros suyos, y pasa por las mismas cuentas que las del centro. Su nombre de cuenta es el rubro y un número (`bar_0`); `rubro(id)` dice de qué es y `W.neg` cuáles hay en este pueblo.
   Un **local** de una empresa del centro (almacén, consultorio, electrodomésticos) es un lugar más de esa empresa: en las cuentas sigue siendo una sola, y de cada local se sabe quién trabaja, qué casas le compran y cuánto vendió.
   Un **lugar del Estado** (`PUBLICO`: escuela, salita, destacamento) es donde trabajan los empleados públicos de ese oficio que viven cerca, y adonde van los chicos del barrio.
   Dónde queda cada lote lo sabe el mapa, que se lo cuenta al motor con `donde`. Sin mapa vale el orden de los lotes, que van de la plaza hacia afuera. */
'use strict';

const NEG_MAX = 20,
  RUB = {};
for (const propio of PROPIO) for (let i = 0; i < NEG_MAX; i++) RUB[propio + '_' + i] = propio; // los nombres de cuenta que puede haber para los negocios de barrio (PROPIO, en datos.js)
const rubro = id => RUB[id] || id; // de qué rubro es una empresa: el suyo, o el de la del centro a la que se parece
for (const tabla of [
  NODES,
  PUESTO_POR_EMPRESA,
  DATOS_DE_EMPRESA,
  INS,
  GASTO_EN_SEGURIDAD,
  DEPENDE_DE_INSUMOS,
  BIE,
  USA,
  ...Object.values(AVA).map(a => a[2])
])
  for (const id in RUB)
    if (tabla[RUB[id]] !== undefined)
      Object.defineProperty(tabla, id, {
        value: tabla[RUB[id]]
      }); /* lo que el motor sabe de cada rubro (cuánto factura por persona, qué insumos usa, qué sueldo paga) vale igual para sus negocios de barrio. No se cuentan al recorrer la tabla */
const FIRMAS = new WeakMap(),
  firmas = W => {
    const negocios = W.neg;
    if (!negocios || !negocios.length) return EMPRESAS;
    let todas = FIRMAS.get(negocios);
    if (!todas) FIRMAS.set(negocios, (todas = [...EMPRESAS, ...negocios]));
    return todas;
  }; // las empresas de este pueblo: las de siempre y sus negocios de barrio. `W.neg` no se toca: se reemplaza
const tasadas = W => (W.neg && W.neg.length ? [...AJUSTAN_PRECIO, ...W.neg] : AJUSTAN_PRECIO),
  deT = (W, tabla) => (W.neg && W.neg.length ? [...Object.keys(tabla), ...W.neg.filter(f => tabla[f] !== undefined)] : Object.keys(tabla)),
  delRubro = (W, suRubro) => (W.neg && W.neg.length ? [suRubro, ...W.neg.filter(f => RUB[f] === suRubro)] : [suRubro]); // quiénes ponen precio, quiénes están en una tabla del motor y quiénes son de un rubro
const sitio = (W, firma) => (W.a[firma] && W.a[firma].lug) || firma; // en qué lugar del mapa está una empresa
const LOC_CADA = 12,
  LOCS = Math.floor(LOTES / LOC_CADA),
  LOTE0 = Math.max(...FAMILIAS.map(f => +f[0].slice(1))) + 1; // un lote para un lugar de trabajo cada doce casas nuevas; LOTE0: el número de la primera casa nueva
const MAPA_L = {},
  donde = sitios => {
    Object.assign(MAPA_L, sitios);
  }; // dónde queda cada lugar en el mapa: { id: [x, y] }
const ordenL = id => {
  const casa = /^h(\d+)$/.exec(id),
    lote = /^L(\d+)$/.exec(id);
  return lote ? +lote[1] * LOC_CADA + LOC_CADA / 2 : casa && +casa[1] >= LOTE0 ? +casa[1] - LOTE0 : -40;
};
const cuadrasL = (W, uno, otro) => {
  const mapa = W.sedx,
    desde = mapa && mapa[uno],
    hasta = mapa && mapa[otro];
  return desde && hasta ? Math.abs(desde[0] - hasta[0]) + Math.abs(desde[1] - hasta[1]) : Math.abs(ordenL(uno) - ordenL(otro)) / 2;
}; // cuánto hay de un lugar a otro, más o menos. El pueblo guarda dónde quedaba cada lugar cuando se armó (`W.sedx`), así sus copias dan lo mismo aunque corran sin mapa
const claveL = persona => (persona.job === 'gob' ? place(persona) : persona.job); // de qué lugar con sedes es cada uno: su empresa, o su oficio si es empleado público
const SEDES = new WeakMap(),
  sedes = W => {
    let indice = SEDES.get(W.sed);
    if (!indice) {
      indice = { f: {}, r: {}, c: new Map() };
      for (const id in W.sed) {
        const firma = W.sed[id],
          suRubro = rubro(firma),
          abierto = !W.sedc[id];
        indice.f[suRubro] = indice.f[suRubro] || [suRubro];
        indice.r[suRubro] = indice.r[suRubro] || [suRubro];
        if (abierto) indice.r[suRubro].push(id);
        if (firma !== suRubro) indice.f[firma] = abierto ? [id] : [];
        else if (abierto) indice.f[suRubro].push(id);
      }
      SEDES.set(W.sed, indice);
    }
    return indice;
  }; // `f`: los lugares abiertos de cada empresa (el del centro y sus locales; un negocio propio tiene uno solo). `r`: todos los lugares abiertos de un rubro, sean de quien sean
const puesto = (W, persona) => {
  if (!W.sed) return place(persona);
  const cuenta = W.a[persona.job];
  if (cuenta && cuenta.lug) return cuenta.lug;
  const clave = claveL(persona);
  return persona.sd && persona.sd[0] === clave && W.sed[persona.sd[1]] === clave && !W.sedc[persona.sd[1]] ? persona.sd[1] : place(persona);
}; // dónde trabaja esa persona: su negocio, su local si sigue abierto, o el lugar de siempre
const masCerca = (W, lugares, casa) => lugares.reduce((a, b) => (cuadrasL(W, casa, b) < cuadrasL(W, casa, a) - 1e-9 ? b : a));
function localDe(W, suRubro, casa) {
  // a cuál de los lugares de ese rubro va esa casa (o esa empresa): el que le queda más cerca
  if (!W.sed) return suRubro;
  const indice = sedes(W);
  let lugares = indice.r[suRubro];
  if (!lugares) return suRubro;
  if (lugares.length > 1 && !hay(W, suRubro)) lugares = lugares.filter(x => x !== suRubro);
  /* si el del centro no está, va a uno de barrio */ const clave = suRubro + '|' + casa;
  let z = indice.c.get(clave);
  if (!z) indice.c.set(clave, (z = masCerca(W, lugares, casa)));
  return z;
}
const negocio = (W, suRubro, casa) => {
  const z = localDe(W, suRubro, casa);
  return z === suRubro ? suRubro : W.sed[z];
}; // a qué empresa le compra: la del centro (también si va a uno de sus locales) o el negocio de su barrio
function abreLocales(W) {
  // al armar el pueblo: un lugar de trabajo por cada lote que ya tiene casas habitadas al lado
  W.sed = {};
  W.sedc = {};
  W.locv = {};
  W.locu = {};
  W.sedx = null;
  W.neg = [];
  const gente = {},
    abiertos = {},
    mapa = {};
  for (const id in MAPA_L)
    if (W.a[id] || BARRIAL[id] || PUBLICO[id] || id[0] === 'L') {
      mapa[id] = MAPA_L[id];
      W.sedx = mapa;
    }
  for (const persona of W.p) {
    const clave = claveL(persona);
    if (BARRIAL[clave] || PUBLICO[clave]) gente[clave] = (gente[clave] || 0) + 1;
  }
  for (let j = 0; j < LOCS; j++) {
    if (!W.a['h' + (LOTE0 + j * LOC_CADA + LOC_CADA / 2)]) continue;
    let elegido = null,
      mejor = 0;
    for (const clave of [...Object.keys(BARRIAL), ...Object.keys(PUBLICO)]) {
      const puntaje = ((((gente[clave] || 0) * (1 - (DEFUERA[clave] || 0) * 0.6)) / (2 + (abiertos[clave] || 0))) * 2) / (MINL[clave] || 2);
      if (puntaje < 2 || (PROPIO.includes(clave) && (abiertos[clave] || 0) >= NEG_MAX)) continue;
      const lejos = Math.min(...[clave, ...Object.keys(W.sed).filter(x => W.sed[x] === clave)].map(x => cuadrasL(W, 'L' + j, x))),
        vale = puntaje * Math.min(1, lejos / 13);
      if (vale > mejor + 1e-9) {
        mejor = vale;
        elegido = clave;
      }
    }
    if (!elegido) break;
    W.sed['L' + j] = elegido;
    abiertos[elegido] = (abiertos[elegido] || 0) + 1;
  } // el rubro que más gente tiene por lugar y que no tiene otro igual a la vuelta; ninguno abre si no le tocan al menos dos personas
  ubica(W);
  const neg = [];
  for (let j = 0; j < LOCS; j++) {
    const lote = 'L' + j,
      suRubro = W.sed[lote];
    if (!PROPIO.includes(suRubro)) continue;
    const equipo = W.p.filter(p => p.job === suRubro && p.sd && p.sd[1] === lote);
    if (!equipo.length) {
      delete W.sed[lote];
      continue;
    }
    fundaNegocio(W, suRubro + '_' + neg.filter(x => RUB[x] === suRubro).length, lote, equipo, neg);
  } // en esos rubros, cada lote es un negocio aparte: de quien más gana entre los que trabajan ahí
  W.neg = neg;
  W.sed = { ...W.sed };
}
function fundaNegocio(W, id, lote, equipo, neg) {
  // la cuenta de un negocio nuevo, su dueño y su gente. La plata se la pone `capitalLocales` al armar el pueblo, o su dueño si abre después
  const dueño = equipo.slice().sort((a, b) => b.w - a.w || a.id - b.id)[0],
    suRubro = RUB[id];
  W.a[id] = { id, k: 'empresa', n: `${BARRIAL[suRubro]} ${W.a[dueño.h].s || W.a[dueño.h].n}`, cum: 0, lug: lote };
  W.own[id] = { [dueño.h]: 1 };
  W.px[id] = W.px[suRubro] || 1;
  for (const persona of equipo) {
    persona.job = id;
    delete persona.sd;
  }
  W.sed[lote] = id;
  neg.push(id);
  return dueño;
}
function capitalLocales(W) {
  // lo que había para cada rubro se reparte entre el del centro y los negocios de barrio según su gente: en total es lo mismo, cambia de quién es
  for (const suRubro of PROPIO) {
    const barriales = (W.neg || []).filter(f => RUB[f] === suRubro);
    if (!barriales.length) continue;
    const centro = W.a[suRubro],
      delCentro = empleadosDe(W, suRubro).length,
      porNegocio = barriales.map(f => empleadosDe(W, f).length),
      totalGente = Math.max(1, delCentro + sumaDe(porNegocio)),
      antes = { dep: centro.dep, costM: centro.costM, prof: centro.prof, rev: centro.rev };
    barriales.forEach((firma, i) => {
      const parte = porNegocio[i] / totalGente;
      Object.assign(W.a[firma], {
        bank: W.a[Object.keys(W.own[firma])[0]].bank,
        dep: antes.dep * parte,
        loan: 0,
        hipo: 0,
        costM: antes.costM * parte,
        prof: antes.prof * parte,
        rev: antes.rev * parte,
        iva: 0,
        bad: 0,
        util: 0.85,
        strain: 0,
        piE: 0,
        oi: 1,
        vac: 0,
        maq: 1,
        pol: 'normal',
        acta: [],
        late: 0
      });
    });
    for (const clave in antes) centro[clave] = (antes[clave] * delCentro) / totalGente;
  }
}
function ubica(W) {
  // a cada uno, su lugar de trabajo: quien ya tiene queda; los demás van al más cercano a su casa que tenga lugar. A cada lugar le toca gente según las casas que le quedan cerca
  if (!W.sed) return;
  const indice = sedes(W),
    casas = hogares(W).filter(h => W.a[h].np && !W.a[h].lot);
  for (const clave in indice.f) {
    const lugares = indice.f[clave];
    if (RUB[clave] || lugares.length < 2) continue;
    const equipo = W.p.filter(p => claveL(p) === clave),
      puestos = {},
      vecinas = {},
      falta = [];
    for (const casa of casas) {
      const z = masCerca(W, lugares, casa);
      vecinas[z] = (vecinas[z] || 0) + 1;
    }
    const afuera = DEFUERA[clave] || 0,
      tope = x =>
        Math.max(
          2,
          Math.round(equipo.length * (((1 - afuera) * (vecinas[x] || 0)) / Math.max(1, casas.length) + (x === clave ? afuera : 0)))
        );
    for (const persona of equipo) {
      if (persona.sd && persona.sd[0] === clave && lugares.includes(persona.sd[1]))
        puestos[persona.sd[1]] = (puestos[persona.sd[1]] || 0) + 1;
      else if (ordenL(persona.h) < 0) {
        persona.sd = [clave, clave];
        puestos[clave] = (puestos[clave] || 0) + 1;
      } else falta.push(persona);
    } // la gente del comienzo sigue en el lugar de siempre
    for (const persona of falta) {
      const conLugar = lugares.filter(x => (puestos[x] || 0) < tope(x)),
        z = conLugar.length
          ? masCerca(W, conLugar, persona.h)
          : lugares.reduce((a, b) => ((puestos[b] || 0) / tope(b) < (puestos[a] || 0) / tope(a) ? b : a));
      persona.sd = [clave, z];
      puestos[z] = (puestos[z] || 0) + 1;
    }
  }
}
function locales(W, soloDe) {
  // qué pasa en cada lugar de esa empresa o de ese oficio (o de todos): quién trabaja, cuántas casas van y cuánto vendió
  if (!W.sed) return [];
  const indice = sedes(W),
    filas = [],
    casas = hogares(W).filter(h => W.a[h].np && !W.a[h].lot);
  for (const clave in indice.f) {
    if (soloDe && clave !== soloDe) continue;
    const suRubro = rubro(clave);
    for (const id of indice.f[clave])
      filas.push({
        id,
        f: clave,
        n: RUB[clave] || id === clave ? (W.a[clave] || {}).n || PUBLICO[clave] : BARRIAL[clave] || PUBLICO[clave],
        centro: id === clave,
        emp: W.p.filter(p => p.job && claveL(p) === clave && puesto(W, p) === id).length,
        casas: casas.filter(h => localDe(W, suRubro, h) === id).length,
        mes: W.locv[id] || 0,
        antes: W.locu[id] || 0
      });
  }
  return filas;
}
const cerrados = W =>
  W.sed ? Object.keys(W.sedc).map(id => ({ id, f: W.sed[id], n: BARRIAL[rubro(W.sed[id])] || PUBLICO[W.sed[id]], dia: W.sedc[id] })) : []; // los lugares que cerraron, y qué día
const lugarVenta = (W, empresa, casa) => {
  if (!W.sed) return empresa;
  const cuenta = W.a[empresa];
  if (cuenta && cuenta.lug) return cuenta.lug;
  if (!BARRIAL[empresa]) return empresa;
  const lugar = localDe(W, empresa, casa);
  return W.sed[lugar] && W.sed[lugar] !== empresa ? empresa : lugar;
}; // en qué lugar se hace una compra a esa empresa: su negocio, o el local suyo que le queda más cerca a quien compra
const vendeLocal = (W, quien, empresa, x) => {
  if (!W.sed || W.a[quien].k !== 'hogar' || !BARRIAL[rubro(empresa)]) return;
  const lugar = lugarVenta(W, empresa, quien);
  W.locv[lugar] = (W.locv[lugar] || 0) + x;
}; // cada compra de una casa queda anotada en el lugar donde se hizo
function mesLocales(W) {
  // al cerrar el mes: se guarda lo vendido, se ubica a quien cambió de trabajo, y la empresa o el oficio que se achicó cierra el local que quedó sin gente (el edificio queda, cerrado) o reabre uno si volvió a crecer
  if (!W.sed) return;
  W.locu = W.locv;
  W.locv = {};
  ubica(W);
  let cambio = false;
  for (const firma of new Set(Object.values(W.sed))) {
    if (RUB[firma]) continue;
    const lugares = sedes(W).f[firma] || [firma],
      equipo = W.p.filter(p => claveL(p) === firma),
      enEl = x => equipo.filter(p => p.sd && p.sd[1] === x),
      cerrado = Object.keys(W.sed).filter(id => W.sed[id] === firma && W.sedc[id]);
    for (const x of lugares) {
      if (x === firma || enEl(x).length) continue;
      const sobrado = lugares.filter(y => enEl(y).length > 1).sort((a, b) => enEl(b).length - enEl(a).length)[0],
        persona =
          sobrado &&
          enEl(sobrado)
            .filter(p => ordenL(p.h) >= 0)
            .sort((a, b) => cuadrasL(W, a.h, x) - cuadrasL(W, b.h, x) || a.id - b.id)[0];
      if (persona) persona.sd = [firma, x];
      else {
        W.sedc[x] = W.day;
        cambio = true;
      }
    } // antes de cerrar, manda a alguien de un local donde sobra
    if (cerrado.length && !cambio && lugares.every(x => enEl(x).length >= 4)) {
      delete W.sedc[cerrado[0]];
      cambio = true;
    }
  }
  if (cambio) {
    W.sed = { ...W.sed };
    ubica(W);
  }
  for (const firma of [...(W.neg || [])]) {
    const cuenta = W.a[firma],
      cuantos = empleadosDe(W, firma).length;
    cuenta.roj = !cuantos || (cuenta.prof < 0 && cuenta.dep < cuenta.costM * 0.5) ? (cuenta.roj || 0) + 1 : 0;
    if (cuenta.roj >= (cuantos ? 6 : 3)) cierraNegocio(W, firma);
  } // respaldo sin IA: medio año perdiendo plata y sin caja, o tres meses sin nadie que atienda, y el dueño cierra
  buscaLocal(W);
}
// ───────── abrir y cerrar un negocio mientras se juega ─────────
const lotesLibres = W => {
  const libres = [];
  if (W.sed)
    for (let j = 0; j < LOCS; j++) {
      const lote = 'L' + j;
      if (W.a['h' + (LOTE0 + j * LOC_CADA + LOC_CADA / 2)] && (!W.sed[lote] || (W.sedc[lote] && RUB[W.sed[lote]]))) libres.push(lote);
    }
  return libres;
}; // los locales de barrio que nadie ocupa: los que nunca abrieron y los de un negocio que cerró
const capitalNeg = (W, suRubro) =>
  Math.max(PUESTO_POR_EMPRESA[suRubro][0] * 4, (4 * (W.a[suRubro].costM || 0)) / Math.max(1, empleadosDe(W, suRubro).length)); // con qué se abre: dos meses de gastos de un negocio de dos personas, a lo que le cuesta hoy al del centro (estimado)
const primeroN = (W, casa, suRubro) => {
  const adultos = deCasa(W, casa).filter(
    persona =>
      persona.age >= 18 &&
      !preguntas.estaDeViaje(persona) &&
      !persona.fijo &&
      persona.job !== 'igl' &&
      (persona.t === 'activo' || persona.job)
  );
  return (
    adultos.filter(p => !p.job && p.t === 'activo').sort((a, b) => b.edu - a.edu || a.id - b.id)[0] ||
    adultos
      .filter(persona => persona.job && rubro(persona.job) === suRubro && !(W.own[persona.job] && W.own[persona.job][casa] > 0.1))
      .sort((a, b) => a.id - b.id)[0] ||
    null
  );
}; // quién de la casa lo atiende: quien busca trabajo, o quien ya trabaja de eso para otro
function abreNegocio(W, casa, suRubro, lote) {
  // una casa abre un negocio en un local libre: pone la plata, queda como dueña y sale a buscar gente. Devuelve el nombre de cuenta, o false si no se puede
  const hogar = W.a[casa];
  if (!W.sed || !PROPIO.includes(suRubro) || !hogar || hogar.k !== 'hogar' || !hogar.np) return false;
  const libres = lotesLibres(W);
  if (!lote) lote = libres.length ? masCerca(W, libres, casa) : null;
  if (!lote || !libres.includes(lote)) return false;
  let i = 0;
  while (i < NEG_MAX && W.a[suRubro + '_' + i]) i++;
  const id = suRubro + '_' + i,
    capital = capitalNeg(W, suRubro);
  if (i >= NEG_MAX || hogar.dep - (hogar.fijo || 0) < capital) return false;
  const persona = primeroN(W, casa, suRubro);
  W.a[id] = {
    id,
    k: 'empresa',
    n: `${BARRIAL[suRubro]} ${hogar.s || hogar.n}`,
    cum: 0,
    lug: lote,
    bank: hogar.bank,
    dep: 0,
    loan: 0,
    hipo: 0,
    costM: capital / 2,
    prof: 0,
    rev: 0,
    iva: 0,
    bad: 0,
    util: 0.85,
    strain: 0,
    piE: 0,
    oi: W.a[suRubro].oi || 1,
    vac: 0,
    maq: 1,
    pol: 'normal',
    acta: [],
    late: 0,
    n0: 2,
    nace: W.day
  };
  W.flu[id] = { in: {}, out: {} };
  if (W.prev) W.prev[id] = { in: {}, out: {} };
  W.own[id] = { [casa]: 1 };
  W.px[id] = W.px[suRubro] || 1;
  delete W.sedc[lote];
  W.sed = { ...W.sed, [lote]: id };
  W.neg = [...(W.neg || []), id];
  if (W.lib) abreLibro(W, id);
  pagaA(W, casa, id, capital, 'Aporte de los dueños');
  armaElDirectorio(W, id);
  if (persona) ocupaElPuesto(W, id, persona, PUESTO_POR_EMPRESA[suRubro][0] * (W.a[suRubro].oi || 1));
  abreBusqueda(W, id, persona ? 1 : 2, ' para abrir');
  anotaNovedad(W, id, `${hogar.n} abrió un negocio: ${W.a[id].n}.`, 'bien');
  return id;
}
function cierraNegocio(W, firma) {
  // el dueño baja la persiana: paga lo que debe con lo que hay, se queda con el resto y su gente sale a buscar trabajo. El local queda vacío, para quien quiera abrir otro
  const cuenta = W.a[firma];
  if (!cuenta || !RUB[firma] || cuenta.shut || !W.neg.includes(firma)) return false;
  const casa = Object.keys(W.own[firma])
    .filter(o => W.a[o] && W.a[o].k === 'hogar')
    .sort((x, y) => W.own[firma][y] - W.own[firma][x])[0];
  for (const persona of empleadosDe(W, firma)) {
    persona.rw = persona.w * 0.97;
    persona.un = 0;
    persona.job = null;
    persona.w = 0;
    persona.pos = 'Busca trabajo';
  }
  if (cuenta.iva > 0) cuenta.iva -= cobraImpuesto(W, firma, Math.min(cuenta.iva, cuenta.dep), 'IVA');
  if (cuenta.loan > 0) {
    if (casa && cuenta.dep < cuenta.loan)
      pagaA(W, casa, firma, Math.min(cuenta.loan - cuenta.dep, Math.max(0, W.a[casa].dep - (W.a[casa].fijo || 0))), 'Aporte de los dueños');
    devuelveCredito(W, firma, cuenta.loan, 'loan');
  }
  if (casa && cuenta.dep > 0) pagaA(W, firma, casa, cuenta.dep, 'Retiro por cierre');
  {
    const heredero = casa || 'gob';
    for (const otra of hogares(W)) {
      const suCuenta = W.a[otra];
      if (suCuenta.prop === firma) {
        suCuenta.prop = heredero;
        if (suCuenta.alq === firma) suCuenta.alq = heredero === otra ? null : heredero;
      }
      if (suCuenta.obr && suCuenta.obr.who === firma) suCuenta.obr.who = heredero;
    }
    W.land.o = W.land.o.map(o => (o === firma ? heredero : o));
  } // sus casas, sus obras y su tierra pasan al dueño
  cuenta.shut = 1;
  cuenta.op = 0;
  W.sedc[cuenta.lug] = W.day;
  W.neg = W.neg.filter(x => x !== firma);
  W.sed = { ...W.sed };
  anotaNovedad(W, firma, `Cerró ${cuenta.n}.`, 'mal');
  return true;
}
function buscaLocal(W) {
  // respaldo sin IA: si hay un local libre y un rubro que no da abasto, la casa de la zona que tiene con qué abre uno. Uno por mes como mucho
  const libres = lotesLibres(W);
  if (!libres.length) return false;
  let mejor = null;
  for (const suRubro of PROPIO) {
    const abiertas = delRubro(W, suRubro).filter(f => !W.a[f].shut),
      uso = sumaDe(abiertas.map(f => (W.a[f].ud === undefined ? W.a[f].util || 0 : W.a[f].ud))) / abiertas.length;
    if (!(uso > 1.05)) continue;
    for (const lote of libres) {
      const lejos = Math.min(...(sedes(W).r[suRubro] || [suRubro]).map(x => cuadrasL(W, lote, x))),
        vale = uso * Math.min(1, lejos / 13);
      if (lejos >= 6 && (!mejor || vale > mejor.v + 1e-9)) mejor = { r: suRubro, L: lote, v: vale };
    }
  }
  if (!mejor) return false;
  const capital = capitalNeg(W, mejor.r),
    casa = hogares(W)
      .filter(
        casa =>
          W.a[casa].np &&
          !W.a[casa].lot &&
          cuadrasL(W, casa, mejor.L) < 14 &&
          W.a[casa].dep - (W.a[casa].fijo || 0) > capital * 1.5 &&
          primeroN(W, casa, mejor.r)
      )
      .sort((a, b) => W.a[b].dep - W.a[a].dep || (a < b ? -1 : 1))[0];
  return casa ? abreNegocio(W, casa, mejor.r, mejor.L) : false;
}

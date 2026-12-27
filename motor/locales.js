/* Economía Espejo · Los lugares de barrio: negocios con dueño propio, locales de una empresa del centro y lugares del Estado. Quién trabaja en cada uno y dónde compra cada casa.
   Con más gente no alcanza con sumar casas: cada oficio necesita su lugar. Cada tantas casas nuevas (`LOC_CADA`) hay un lote para un lugar de trabajo, y qué va en cada uno sale de cuánta gente trabaja en cada cosa.
   Hay tres clases. Un **negocio propio** (`PROPIO`: bar, peluquería, taller, tienda, farmacia, estudio) es una empresa más del motor: tiene dueño, caja, precio, sueldos, impuestos y libros suyos, y pasa por las mismas cuentas que las del centro. Su nombre de cuenta es el rubro y un número (`bar_0`); `rubro(id)` dice de qué es y `W.neg` cuáles hay en este pueblo.
   Un **local** de una empresa del centro (almacén, consultorio, electrodomésticos) es un lugar más de esa empresa: en las cuentas sigue siendo una sola, y de cada local se sabe quién trabaja, qué casas le compran y cuánto vendió.
   Un **lugar del Estado** (`PUBLICO`: escuela, salita, destacamento) es donde trabajan los empleados públicos de ese oficio que viven cerca, y adonde van los chicos del barrio.
   Dónde queda cada lote lo sabe el mapa, que se lo cuenta al motor con `donde`. Sin mapa vale el orden de los lotes, que van de la plaza hacia afuera. */
'use strict';

const NEG_MAX = 20,
  RUB = {};
for (const r of PROPIO) for (let i = 0; i < NEG_MAX; i++) RUB[r + '_' + i] = r; // los nombres de cuenta que puede haber para los negocios de barrio (PROPIO, en datos.js)
const rubro = id => RUB[id] || id; // de qué rubro es una empresa: el suyo, o el de la del centro a la que se parece
for (const T of [NODES, HIRE, DATOS_DE_EMPRESA, INS, RISK, NEED, BIE, USA, ...Object.values(AVA).map(a => a[2])])
  for (const id in RUB)
    if (T[RUB[id]] !== undefined)
      Object.defineProperty(T, id, {
        value: T[RUB[id]]
      }); /* lo que el motor sabe de cada rubro (cuánto factura por persona, qué insumos usa, qué sueldo paga) vale igual para sus negocios de barrio. No se cuentan al recorrer la tabla */
const FIRMAS = new WeakMap(),
  firmas = W => {
    const n = W.neg;
    if (!n || !n.length) return FIRMS;
    let l = FIRMAS.get(n);
    if (!l) FIRMAS.set(n, (l = [...FIRMS, ...n]));
    return l;
  }; // las empresas de este pueblo: las de siempre y sus negocios de barrio. `W.neg` no se toca: se reemplaza
const tasadas = W => (W.neg && W.neg.length ? [...PRICED, ...W.neg] : PRICED),
  deT = (W, T) => (W.neg && W.neg.length ? [...Object.keys(T), ...W.neg.filter(f => T[f] !== undefined)] : Object.keys(T)),
  delRubro = (W, r) => (W.neg && W.neg.length ? [r, ...W.neg.filter(f => RUB[f] === r)] : [r]); // quiénes ponen precio, quiénes están en una tabla del motor y quiénes son de un rubro
const sitio = (W, f) => (W.a[f] && W.a[f].lug) || f; // en qué lugar del mapa está una empresa
const LOC_CADA = 12,
  LOCS = Math.floor(LOTES / LOC_CADA),
  LOTE0 = Math.max(...FAMILIES.map(f => +f[0].slice(1))) + 1; // un lote para un lugar de trabajo cada doce casas nuevas; LOTE0: el número de la primera casa nueva
const MAPA_L = {},
  donde = o => {
    Object.assign(MAPA_L, o);
  }; // dónde queda cada lugar en el mapa: { id: [x, y] }
const ordenL = id => {
  const h = /^h(\d+)$/.exec(id),
    l = /^L(\d+)$/.exec(id);
  return l ? +l[1] * LOC_CADA + LOC_CADA / 2 : h && +h[1] >= LOTE0 ? +h[1] - LOTE0 : -40;
};
const cuadrasL = (W, a, b) => {
  const D = W.sedx,
    p = D && D[a],
    q = D && D[b];
  return p && q ? Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) : Math.abs(ordenL(a) - ordenL(b)) / 2;
}; // cuánto hay de un lugar a otro, más o menos. El pueblo guarda dónde quedaba cada lugar cuando se armó (`W.sedx`), así sus copias dan lo mismo aunque corran sin mapa
const claveL = p => (p.job === 'gob' ? place(p) : p.job); // de qué lugar con sedes es cada uno: su empresa, o su oficio si es empleado público
const SEDES = new WeakMap(),
  sedes = W => {
    let s = SEDES.get(W.sed);
    if (!s) {
      s = { f: {}, r: {}, c: new Map() };
      for (const id in W.sed) {
        const f = W.sed[id],
          r = rubro(f),
          ab = !W.sedc[id];
        s.f[r] = s.f[r] || [r];
        s.r[r] = s.r[r] || [r];
        if (ab) s.r[r].push(id);
        if (f !== r) s.f[f] = ab ? [id] : [];
        else if (ab) s.f[r].push(id);
      }
      SEDES.set(W.sed, s);
    }
    return s;
  }; // `f`: los lugares abiertos de cada empresa (el del centro y sus locales; un negocio propio tiene uno solo). `r`: todos los lugares abiertos de un rubro, sean de quien sean
const puesto = (W, p) => {
  if (!W.sed) return place(p);
  const a = W.a[p.job];
  if (a && a.lug) return a.lug;
  const k = claveL(p);
  return p.sd && p.sd[0] === k && W.sed[p.sd[1]] === k && !W.sedc[p.sd[1]] ? p.sd[1] : place(p);
}; // dónde trabaja esa persona: su negocio, su local si sigue abierto, o el lugar de siempre
const masCerca = (W, l, h) => l.reduce((a, b) => (cuadrasL(W, h, b) < cuadrasL(W, h, a) - 1e-9 ? b : a));
function localDe(W, r, h) {
  // a cuál de los lugares de ese rubro va esa casa (o esa empresa): el que le queda más cerca
  if (!W.sed) return r;
  const s = sedes(W);
  let l = s.r[r];
  if (!l) return r;
  if (l.length > 1 && !hay(W, r)) l = l.filter(x => x !== r);
  /* si el del centro no está, va a uno de barrio */ const k = r + '|' + h;
  let z = s.c.get(k);
  if (!z) s.c.set(k, (z = masCerca(W, l, h)));
  return z;
}
const negocio = (W, r, h) => {
  const z = localDe(W, r, h);
  return z === r ? r : W.sed[z];
}; // a qué empresa le compra: la del centro (también si va a uno de sus locales) o el negocio de su barrio
function abreLocales(W) {
  // al armar el pueblo: un lugar de trabajo por cada lote que ya tiene casas habitadas al lado
  W.sed = {};
  W.sedc = {};
  W.locv = {};
  W.locu = {};
  W.sedx = null;
  W.neg = [];
  const e = {},
    n = {},
    D = {};
  for (const id in MAPA_L)
    if (W.a[id] || BARRIAL[id] || PUBLICO[id] || id[0] === 'L') {
      D[id] = MAPA_L[id];
      W.sedx = D;
    }
  for (const p of W.p) {
    const k = claveL(p);
    if (BARRIAL[k] || PUBLICO[k]) e[k] = (e[k] || 0) + 1;
  }
  for (let j = 0; j < LOCS; j++) {
    if (!W.a['h' + (LOTE0 + j * LOC_CADA + LOC_CADA / 2)]) continue;
    let f = null,
      m = 0;
    for (const k of [...Object.keys(BARRIAL), ...Object.keys(PUBLICO)]) {
      const c = ((((e[k] || 0) * (1 - (DEFUERA[k] || 0) * 0.6)) / (2 + (n[k] || 0))) * 2) / (MINL[k] || 2);
      if (c < 2 || (PROPIO.includes(k) && (n[k] || 0) >= NEG_MAX)) continue;
      const d = Math.min(...[k, ...Object.keys(W.sed).filter(x => W.sed[x] === k)].map(x => cuadrasL(W, 'L' + j, x))),
        v = c * Math.min(1, d / 13);
      if (v > m + 1e-9) {
        m = v;
        f = k;
      }
    }
    if (!f) break;
    W.sed['L' + j] = f;
    n[f] = (n[f] || 0) + 1;
  } // el rubro que más gente tiene por lugar y que no tiene otro igual a la vuelta; ninguno abre si no le tocan al menos dos personas
  ubica(W);
  const neg = [];
  for (let j = 0; j < LOCS; j++) {
    const L = 'L' + j,
      r = W.sed[L];
    if (!PROPIO.includes(r)) continue;
    const G = W.p.filter(p => p.job === r && p.sd && p.sd[1] === L);
    if (!G.length) {
      delete W.sed[L];
      continue;
    }
    fundaNegocio(W, r + '_' + neg.filter(x => RUB[x] === r).length, L, G, neg);
  } // en esos rubros, cada lote es un negocio aparte: de quien más gana entre los que trabajan ahí
  W.neg = neg;
  W.sed = { ...W.sed };
}
function fundaNegocio(W, id, L, G, neg) {
  // la cuenta de un negocio nuevo, su dueño y su gente. La plata se la pone `capitalLocales` al armar el pueblo, o su dueño si abre después
  const d = G.slice().sort((a, b) => b.w - a.w || a.id - b.id)[0],
    r = RUB[id];
  W.a[id] = { id, k: 'empresa', n: `${BARRIAL[r]} ${W.a[d.h].s || W.a[d.h].n}`, cum: 0, lug: L };
  W.own[id] = { [d.h]: 1 };
  W.px[id] = W.px[r] || 1;
  for (const p of G) {
    p.job = id;
    delete p.sd;
  }
  W.sed[L] = id;
  neg.push(id);
  return d;
}
function capitalLocales(W) {
  // lo que había para cada rubro se reparte entre el del centro y los negocios de barrio según su gente: en total es lo mismo, cambia de quién es
  for (const r of PROPIO) {
    const l = (W.neg || []).filter(f => RUB[f] === r);
    if (!l.length) continue;
    const C = W.a[r],
      nc = empleadosDe(W, r).length,
      n = l.map(f => empleadosDe(W, f).length),
      t = Math.max(1, nc + sum(n)),
      C0 = { dep: C.dep, costM: C.costM, prof: C.prof, rev: C.rev };
    l.forEach((f, i) => {
      const s = n[i] / t;
      Object.assign(W.a[f], {
        bank: W.a[Object.keys(W.own[f])[0]].bank,
        dep: C0.dep * s,
        loan: 0,
        hipo: 0,
        costM: C0.costM * s,
        prof: C0.prof * s,
        rev: C0.rev * s,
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
    for (const k in C0) C[k] = (C0[k] * nc) / t;
  }
}
function ubica(W) {
  // a cada uno, su lugar de trabajo: quien ya tiene queda; los demás van al más cercano a su casa que tenga lugar. A cada lugar le toca gente según las casas que le quedan cerca
  if (!W.sed) return;
  const s = sedes(W),
    H = hogares(W).filter(h => W.a[h].np && !W.a[h].lot);
  for (const k in s.f) {
    const l = s.f[k];
    if (RUB[k] || l.length < 2) continue;
    const G = W.p.filter(p => claveL(p) === k),
      c = {},
      cs = {},
      falta = [];
    for (const h of H) {
      const z = masCerca(W, l, h);
      cs[z] = (cs[z] || 0) + 1;
    }
    const fu = DEFUERA[k] || 0,
      tope = x => Math.max(2, Math.round(G.length * (((1 - fu) * (cs[x] || 0)) / Math.max(1, H.length) + (x === k ? fu : 0))));
    for (const p of G) {
      if (p.sd && p.sd[0] === k && l.includes(p.sd[1])) c[p.sd[1]] = (c[p.sd[1]] || 0) + 1;
      else if (ordenL(p.h) < 0) {
        p.sd = [k, k];
        c[k] = (c[k] || 0) + 1;
      } else falta.push(p);
    } // la gente del comienzo sigue en el lugar de siempre
    for (const p of falta) {
      const hay = l.filter(x => (c[x] || 0) < tope(x)),
        z = hay.length ? masCerca(W, hay, p.h) : l.reduce((a, b) => ((c[b] || 0) / tope(b) < (c[a] || 0) / tope(a) ? b : a));
      p.sd = [k, z];
      c[z] = (c[z] || 0) + 1;
    }
  }
}
function locales(W, f) {
  // qué pasa en cada lugar de esa empresa o de ese oficio (o de todos): quién trabaja, cuántas casas van y cuánto vendió
  if (!W.sed) return [];
  const s = sedes(W),
    R = [],
    H = hogares(W).filter(h => W.a[h].np && !W.a[h].lot);
  for (const k in s.f) {
    if (f && k !== f) continue;
    const r = rubro(k);
    for (const id of s.f[k])
      R.push({
        id,
        f: k,
        n: RUB[k] || id === k ? (W.a[k] || {}).n || PUBLICO[k] : BARRIAL[k] || PUBLICO[k],
        centro: id === k,
        emp: W.p.filter(p => p.job && claveL(p) === k && puesto(W, p) === id).length,
        casas: H.filter(h => localDe(W, r, h) === id).length,
        mes: W.locv[id] || 0,
        antes: W.locu[id] || 0
      });
  }
  return R;
}
const cerrados = W =>
  W.sed ? Object.keys(W.sedc).map(id => ({ id, f: W.sed[id], n: BARRIAL[rubro(W.sed[id])] || PUBLICO[W.sed[id]], dia: W.sedc[id] })) : []; // los lugares que cerraron, y qué día
const lugarVenta = (W, t, h) => {
  if (!W.sed) return t;
  const a = W.a[t];
  if (a && a.lug) return a.lug;
  if (!BARRIAL[t]) return t;
  const l = localDe(W, t, h);
  return W.sed[l] && W.sed[l] !== t ? t : l;
}; // en qué lugar se hace una compra a esa empresa: su negocio, o el local suyo que le queda más cerca a quien compra
const vendeLocal = (W, f, t, x) => {
  if (!W.sed || W.a[f].k !== 'hogar' || !BARRIAL[rubro(t)]) return;
  const l = lugarVenta(W, t, f);
  W.locv[l] = (W.locv[l] || 0) + x;
}; // cada compra de una casa queda anotada en el lugar donde se hizo
function mesLocales(W) {
  // al cerrar el mes: se guarda lo vendido, se ubica a quien cambió de trabajo, y la empresa o el oficio que se achicó cierra el local que quedó sin gente (el edificio queda, cerrado) o reabre uno si volvió a crecer
  if (!W.sed) return;
  W.locu = W.locv;
  W.locv = {};
  ubica(W);
  let cambio = false;
  for (const f of new Set(Object.values(W.sed))) {
    if (RUB[f]) continue;
    const l = sedes(W).f[f] || [f],
      G = W.p.filter(p => claveL(p) === f),
      de = x => G.filter(p => p.sd && p.sd[1] === x),
      cerr = Object.keys(W.sed).filter(id => W.sed[id] === f && W.sedc[id]);
    for (const x of l) {
      if (x === f || de(x).length) continue;
      const d = l.filter(y => de(y).length > 1).sort((a, b) => de(b).length - de(a).length)[0],
        p =
          d &&
          de(d)
            .filter(p => ordenL(p.h) >= 0)
            .sort((a, b) => cuadrasL(W, a.h, x) - cuadrasL(W, b.h, x) || a.id - b.id)[0];
      if (p) p.sd = [f, x];
      else {
        W.sedc[x] = W.day;
        cambio = true;
      }
    } // antes de cerrar, manda a alguien de un local donde sobra
    if (cerr.length && !cambio && l.every(x => de(x).length >= 4)) {
      delete W.sedc[cerr[0]];
      cambio = true;
    }
  }
  if (cambio) {
    W.sed = { ...W.sed };
    ubica(W);
  }
  for (const f of [...(W.neg || [])]) {
    const a = W.a[f],
      n = empleadosDe(W, f).length;
    a.roj = !n || (a.prof < 0 && a.dep < a.costM * 0.5) ? (a.roj || 0) + 1 : 0;
    if (a.roj >= (n ? 6 : 3)) cierraNegocio(W, f);
  } // respaldo sin IA: medio año perdiendo plata y sin caja, o tres meses sin nadie que atienda, y el dueño cierra
  buscaLocal(W);
}
// ───────── abrir y cerrar un negocio mientras se juega ─────────
const lotesLibres = W => {
  const l = [];
  if (W.sed)
    for (let j = 0; j < LOCS; j++) {
      const L = 'L' + j;
      if (W.a['h' + (LOTE0 + j * LOC_CADA + LOC_CADA / 2)] && (!W.sed[L] || (W.sedc[L] && RUB[W.sed[L]]))) l.push(L);
    }
  return l;
}; // los locales de barrio que nadie ocupa: los que nunca abrieron y los de un negocio que cerró
const capitalNeg = (W, r) => Math.max(HIRE[r][0] * 4, (4 * (W.a[r].costM || 0)) / Math.max(1, empleadosDe(W, r).length)); // con qué se abre: dos meses de gastos de un negocio de dos personas, a lo que le cuesta hoy al del centro (estimado)
const primeroN = (W, h, r) => {
  const G = W.p.filter(p => p.h === h && p.age >= 18 && !p.away && !p.fijo && p.job !== 'igl' && (p.t === 'activo' || p.job));
  return (
    G.filter(p => !p.job && p.t === 'activo').sort((a, b) => b.edu - a.edu || a.id - b.id)[0] ||
    G.filter(p => p.job && rubro(p.job) === r && !(W.own[p.job] && W.own[p.job][h] > 0.1)).sort((a, b) => a.id - b.id)[0] ||
    null
  );
}; // quién de la casa lo atiende: quien busca trabajo, o quien ya trabaja de eso para otro
function abreNegocio(W, h, r, L) {
  // una casa abre un negocio en un local libre: pone la plata, queda como dueña y sale a buscar gente. Devuelve el nombre de cuenta, o false si no se puede
  const H = W.a[h];
  if (!W.sed || !PROPIO.includes(r) || !H || H.k !== 'hogar' || !H.np) return false;
  const libres = lotesLibres(W);
  if (!L) L = libres.length ? masCerca(W, libres, h) : null;
  if (!L || !libres.includes(L)) return false;
  let i = 0;
  while (i < NEG_MAX && W.a[r + '_' + i]) i++;
  const id = r + '_' + i,
    K = capitalNeg(W, r);
  if (i >= NEG_MAX || H.dep - (H.fijo || 0) < K) return false;
  const p = primeroN(W, h, r);
  W.a[id] = {
    id,
    k: 'empresa',
    n: `${BARRIAL[r]} ${H.s || H.n}`,
    cum: 0,
    lug: L,
    bank: H.bank,
    dep: 0,
    loan: 0,
    hipo: 0,
    costM: K / 2,
    prof: 0,
    rev: 0,
    iva: 0,
    bad: 0,
    util: 0.85,
    strain: 0,
    piE: 0,
    oi: W.a[r].oi || 1,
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
  W.own[id] = { [h]: 1 };
  W.px[id] = W.px[r] || 1;
  delete W.sedc[L];
  W.sed = { ...W.sed, [L]: id };
  W.neg = [...(W.neg || []), id];
  if (W.lib) abreLibro(W, id);
  pay(W, h, id, K, 'Aporte de los dueños');
  board(W, id);
  if (p) ocupaElPuesto(W, id, p, HIRE[r][0] * (W.a[r].oi || 1));
  abreBusqueda(W, id, p ? 1 : 2, ' para abrir');
  news(W, id, `${H.n} abrió un negocio: ${W.a[id].n}.`, 'bien');
  return id;
}
function cierraNegocio(W, f) {
  // el dueño baja la persiana: paga lo que debe con lo que hay, se queda con el resto y su gente sale a buscar trabajo. El local queda vacío, para quien quiera abrir otro
  const a = W.a[f];
  if (!a || !RUB[f] || a.shut || !W.neg.includes(f)) return false;
  const h = Object.keys(W.own[f])
    .filter(o => W.a[o] && W.a[o].k === 'hogar')
    .sort((x, y) => W.own[f][y] - W.own[f][x])[0];
  for (const p of empleadosDe(W, f)) {
    p.rw = p.w * 0.97;
    p.un = 0;
    p.job = null;
    p.w = 0;
    p.pos = 'Busca trabajo';
  }
  if (a.iva > 0) a.iva -= cobraImpuesto(W, f, Math.min(a.iva, a.dep), 'IVA');
  if (a.loan > 0) {
    if (h && a.dep < a.loan) pay(W, h, f, Math.min(a.loan - a.dep, Math.max(0, W.a[h].dep - (W.a[h].fijo || 0))), 'Aporte de los dueños');
    repay(W, f, a.loan, 'loan');
  }
  if (h && a.dep > 0) pay(W, f, h, a.dep, 'Retiro por cierre');
  {
    const d = h || 'gob';
    for (const c of hogares(W)) {
      const C = W.a[c];
      if (C.prop === f) {
        C.prop = d;
        if (C.alq === f) C.alq = d === c ? null : d;
      }
      if (C.obr && C.obr.who === f) C.obr.who = d;
    }
    W.land.o = W.land.o.map(o => (o === f ? d : o));
  } // sus casas, sus obras y su tierra pasan al dueño
  a.shut = 1;
  a.op = 0;
  W.sedc[a.lug] = W.day;
  W.neg = W.neg.filter(x => x !== f);
  W.sed = { ...W.sed };
  news(W, f, `Cerró ${a.n}.`, 'mal');
  return true;
}
function buscaLocal(W) {
  // respaldo sin IA: si hay un local libre y un rubro que no da abasto, la casa de la zona que tiene con qué abre uno. Uno por mes como mucho
  const libres = lotesLibres(W);
  if (!libres.length) return false;
  let m = null;
  for (const r of PROPIO) {
    const l = delRubro(W, r).filter(f => !W.a[f].shut),
      u = sum(l.map(f => (W.a[f].ud === undefined ? W.a[f].util || 0 : W.a[f].ud))) / l.length;
    if (!(u > 1.05)) continue;
    for (const L of libres) {
      const d = Math.min(...(sedes(W).r[r] || [r]).map(x => cuadrasL(W, L, x))),
        v = u * Math.min(1, d / 13);
      if (d >= 6 && (!m || v > m.v + 1e-9)) m = { r, L, v };
    }
  }
  if (!m) return false;
  const K = capitalNeg(W, m.r),
    h = hogares(W)
      .filter(h => W.a[h].np && !W.a[h].lot && cuadrasL(W, h, m.L) < 14 && W.a[h].dep - (W.a[h].fijo || 0) > K * 1.5 && primeroN(W, h, m.r))
      .sort((a, b) => W.a[b].dep - W.a[a].dep || (a < b ? -1 : 1))[0];
  return h ? abreNegocio(W, h, m.r, m.L) : false;
}

/* Economía Espejo · Leyes escritas con palabras propias y lo que decide cada uno.
   Una ley libre es una lista de reglas (W.nor[].reg) que el motor sabe hacer cumplir. Una decisión cambia solo lo que ese agente maneja. Toda la plata pasa por pay. */
'use strict';

const JUNTO = {
  hogares: ['los hogares', W => hogaresHabitados(W)],
  empresas: ['las empresas', W => firmas(W).filter(f => !W.a[f].shut)],
  comercios: ['los comercios', W => COMERCIOS.flatMap(f => delRubro(W, f)).filter(f => W.a[f] && !W.a[f].shut)],
  bancos: ['los bancos', W => BANKS.filter(b => !W.a[b].shut)],
  patrones: ['quienes dan trabajo', W => [...firmas(W), ...BANKS, 'bc', 'gob'].filter(f => !W.a[f].shut)]
};
const saldo = (W, id) => {
  const a = W.a[id];
  return (a.dep || 0) + (a.cash || 0) + (a.usd && a.k === 'hogar' ? a.usd * W.tc : 0);
};
const pasado = (W, id, s, q) => {
    const F = W.prev[id],
      t = enMinusculas(q);
    return F
      ? sum(
          Object.entries(F[s])
            .filter(([k]) => enMinusculas(k).includes(t))
            .map(x => x[1])
        )
      : 0;
  },
  enMinusculas = s => String(s).toLowerCase();
// Lo que se puede medir de cada uno: [nombre, cuenta, 1 si es plata]
const MIDE = {
  ingreso: ['lo que ingresó en el mes', (W, id) => (W.a[id].k === 'hogar' ? W.a[id].y : W.a[id].rev || 0), 1],
  ahorro: ['la plata que tiene guardada', saldo, 1],
  patrimonio: ['todo lo que tiene', (W, id) => (W.a[id].k === 'hogar' ? wealth(W, id) : saldo(W, id)), 1],
  ventas: ['lo que vendió en el mes', (W, id) => W.a[id].rev || 0, 1],
  ganancia: ['lo que ganó en el mes', (W, id) => Math.max(0, W.a[id].k === 'hogar' ? 0 : W.a[id].prof || 0), 1],
  deuda: ['lo que debe', (W, id) => (W.a[id].loan || 0) + (W.a[id].hipo || 0) + (W.a[id].card || 0), 1],
  empleados: ['quienes trabajan ahí', (W, id) => empleadosDe(W, id).length],
  personas: ['quienes viven ahí', (W, id) => W.a[id].np || 0],
  hijos: ['menores de 18', (W, id) => deCasa(W, id).filter(p => p.age < 18).length],
  mayores: ['jubilados', (W, id) => deCasa(W, id).filter(p => p.t === 'jubilado').length],
  desocupados: ['quienes buscan trabajo', (W, id) => deCasa(W, id).filter(p => p.t === 'activo' && !p.job).length],
  tierras: ['lotes de campo', (W, id) => W.land.o.filter(o => o === id).length],
  casas: ['casas que alquila a otros', (W, id) => hogares(W).filter(h => h !== id && W.a[h].prop === id).length],
  auto: ['autos', (W, id) => (W.a[id].dur && W.a[id].dur.auto ? 1 : 0)]
};
const mide = (W, id, m) => {
  if (MIDE[m]) return MIDE[m][1](W, id);
  const z = /^(paga|cobra):(.+)$/.exec(m || '');
  return z ? pasado(W, id, z[1] === 'paga' ? 'out' : 'in', z[2]) : 0;
};
const valeM = m => !!MIDE[m] || /^(paga|cobra):.{3,}$/.test(m || ''),
  plataM = m => !MIDE[m] || !!MIDE[m][2];
const valeQ = (W, s) => typeof s === 'string' && !!(JUNTO[s] || GROUPS[s] || W.a[s]);
function quien(W, s, si) {
  // a quiénes les toca hoy
  const l = [
    ...new Set(
      []
        .concat(s || [])
        .flatMap(x =>
          JUNTO[x]
            ? JUNTO[x][1](W)
            : GROUPS[x]
              ? hogaresHabitados(W).filter(h => GROUPS[x][1](W, h))
              : W.a[x] && !W.a[x].shut && (W.a[x].k !== 'hogar' || W.a[x].np)
                ? [x]
                : []
        )
    )
  ];
  return (si || []).length
    ? l.filter(id =>
        si.every(c => {
          const v = mide(W, id, c.m);
          return c.o === '<' ? v < c.x : c.o === '=' ? Math.abs(v - c.x) < 0.5 : v > c.x;
        })
      )
    : l;
}
// ───────── las reglas que se pueden combinar ─────────
const tocaRegla = (W, r, id) => {
    const f = suPieza(r).toca;
    return f ? f(W, r, id) : quien(W, r.a, r.si).includes(id);
  },
  alcanza = (W, l, id) => !!W.a[id] && l.reg.some(r => tocaRegla(W, r, id)); // si una regla le llega a ese agente
const cumplimiento = (l, id) => (l.cum && l.cum[id] !== undefined ? l.cum[id] / 100 : 1); // cuánto cumple cada uno
function cerrado(W, f, wd) {
  if (
    wd === undefined &&
    !ABRE.has(rubro(f)) &&
    (f === 'gob' || f === 'bc' || firmas(W).includes(f) || BANKS.includes(f)) &&
    calW(W, W.day).fer
  )
    return true;
  return !!(W.nor || []).length && alguna(W, 'cierra', f, wd === undefined ? cal(W.day).wd : wd);
}
const diasCierra = (W, f) => ((W.nor || []).length ? [0, 1, 2, 3, 4, 5, 6].filter(d => cerrado(W, f, d)).length : 0);
function jornada(W, f) {
  const pm = PORMES.has(f);
  let k = pm ? 1 - paro(W, f) : 1;
  if (!(W.nor || []).length) return k;
  k = junta(W, 'rinde', k, f);
  const n = diasCierra(W, f);
  return (pm || REDES[f] ? k : junta(W, 'anda', k, f)) * (n >= 7 && pm ? 1 : 1 - n / 7);
}
function vende(W, f, q) {
  // qué parte de lo que iba a vender vende. La mayoría compra otro día; supuesto: tres de cada diez ventas de los días cerrados se pierden
  if (REDES[f]) return 1;
  const n = diasCierra(W, f),
    k = n && n < 7 ? 1 - (0.3 * n) / 6 : 1;
  if (ABONO.has(q)) return k * (1 - paro(W, f));
  return n >= 7 || (n && rubro(f) === PAPEL.bar && cerrado(W, f)) ? 0 : (W.nor || []).length ? junta(W, 'anda', k, f) : k;
}
const marca = (W, f) => W.a[f].mk || 1; // cuánto decidió cobrar de más o de menos
function gondola(W, h) {
  // qué cambia en la góndola para ese hogar, por las leyes y por las ofertas del súper: null si nada
  if (!(W.nor || []).length) return null;
  const L = enchufes(W, 'gondola'),
    R = enchufes(W, 'rebaja');
  if (!L.length && !R.length) return null;
  const G = {
    p: W.ps.slice(),
    t: Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    s: Array(CANTIDAD_DE_PRODUCTOS).fill(0),
    mx: Array(CANTIDAD_DE_PRODUCTOS).fill(1e9)
  };
  for (const [f, r, l] of L) f(W, r, l, G, h);
  if (L.length) {
    G.p = W.ps.map((p, i) => p * Math.max(0.02, 1 + G.t[i] - G.s[i]));
    G.s = G.s.map(x => Math.min(0.98, x));
  }
  if (R.length) {
    G.d = Array(CANTIDAD_DE_PRODUCTOS).fill(0);
    for (const [f, r, l] of R)
      for (let i = 0; i < CANTIDAD_DE_PRODUCTOS; i++) {
        const x = f(W, r, l, i);
        if (!x) continue;
        const k = 1 - (1 - G.d[i]) * (1 - x);
        G.p[i] *= (1 - k) / (1 - G.d[i]);
        G.d[i] = k;
      }
  }
  return G;
}
function leLlega(W, l, id) {
  // qué le cobra y qué le da una ley a ese agente, si todos cumplen: es lo que se le cuenta antes de que decida
  const z = { paga: { mes: 0, vez: 0 }, cobra: { mes: 0, vez: 0 }, base: {}, otras: [] };
  for (const r of l.reg)
    if (suPieza(r).llega) suPieza(r).llega(W, r, l, id, z);
    else if (tocaRegla(W, r, id)) z.otras.push(r);
  return z;
}
const sinDespido = (W, e) => alguna(W, 'noDespide', e);
// ───────── revisar, sancionar y derogar ─────────
const enLista = x => [].concat(x === undefined || x === null ? [] : x),
  aNumero = x => (typeof x === 'number' ? x : parseFloat(x));
function noEsta(W, r) {
  const s = []
    .concat(r.a || [], r.de || [])
    .find(s => typeof s === 'string' && ((Object.hasOwn(W.a, s) && W.a[s].nunca) || sinLugar(W, s)));
  return s
    ? `en este pueblo no hay ningún lugar que haga de «${Object.hasOwn(W.a, s) ? enMinusculas(W.a[s].n) : Object.keys(PAPEL).find(k => PAPEL[k] === s)}»`
    : '';
} // a quién le toca o quién paga: si ese lugar no existe acá, se dice
function revisa(W, r) {
  // deja pasar solo lo que el motor entiende; devuelve la regla limpia o un motivo
  if (!r || typeof r !== 'object') return 'no se entiende';
  const nh = noEsta(W, r);
  if (nh) return nh;
  const a = enLista(r.a).filter(s => valeQ(W, s)),
    si = enLista(r.si)
      .filter(c => c && valeM(c.m) && Number.isFinite(aNumero(c.x)))
      .slice(0, 3)
      .map(c => ({ m: c.m, o: ['<', '=', '>'].includes(c.o) ? c.o : '>', x: aNumero(c.x) / (plataM(c.m) ? PESO : 1) })),
    x = aNumero(r.x),
    o = { v: r.v, a };
  if (si.length) o.si = si;
  const P = PIEZAS[r.v];
  if (enLista(r.a).length && !a.length && r.v !== 'prod') return 'no se sabe a quién le toca';
  const nn = [r.m, r.por, ...si.map(c => c.m)].find(m => !nombra(W, m));
  if (nn) return `nadie paga ni cobra algo que se llame «${nn.replace(/^\w+:/, '')}»`;
  if (!P) return a.length ? 'el motor no sabe hacerlo cumplir' : 'no se sabe a quién le toca';
  if (!a.length && !P.sinQuien) return 'no se sabe a quién le toca';
  if (P.lugares && !quien(W, a, si).some(id => W.a[id].k !== 'hogar')) return 'eso vale para lugares que trabajan';
  const z = P.limpia(W, r, o, x),
    nz = typeof z === 'object' && noEsta(W, z);
  if (nz) return nz;
  if (P.queda && aNumero(r.queda) && typeof z === 'object') z.queda = 1;
  return z;
}
function sanciona(W, L) {
  // L: { tit, txt, reg, ctl, mul, meses }
  const reg = L.reg.filter(r => r && r.v);
  if (!reg.length) return false;
  W.nor = W.nor || [];
  const l = {
    id: W.lid++,
    d: W.day,
    tit: String(L.tit || 'Ley sin título').slice(0, 70),
    txt: String(L.txt || '').slice(0, 1200),
    reg: JSON.parse(JSON.stringify(reg)),
    cum: {},
    ctl: clamp(aNumero(L.ctl) || 0, 0, 100),
    mul: Math.max(0, aNumero(L.mul) || 0),
    mov: 0,
    modo: L.modo || ''
  };
  if (aNumero(L.meses) > 0) l.fin = W.day + Math.round(aNumero(L.meses) * 30.4);
  if (L.he) {
    l.he = 1;
    if (L.dias) l.fin = W.day + L.dias;
  } // he: no es una ley, es algo que pasa (hecho.js)
  hacen(W, l, 'empieza');
  if (l.he) {
    const q = l.reg.filter(r => r.queda);
    if (q.length) {
      (W.queda = W.queda || []).push({ id: W.lid++, d: l.d, tit: l.tit, reg: q, cum: {}, ...(L.fo ? { fo: 1 } : {}) });
      l.reg = l.reg.filter(r => !r.queda);
      if (!l.reg.length) return l;
    }
  } // una ley ya dura hasta que se deroga; un hecho termina, y esto queda
  W.nor.push(l);
  if (l.he) return l;
  W.acts.unshift({ d: W.day, on: 1, x: l.tit });
  W.acts.length = Math.min(W.acts.length, 60);
  news(W, 'gob', `El Congreso sancionó: ${l.tit}.`, 'regla');
  return l;
}
function unaVez(W, l) {
  if (l.hecho) return;
  l.hecho = 1;
  hacen(W, l, 'unaVez');
} // lo que la ley hace en el acto, cuando ya se sabe cuánto cumple cada uno
function deroga(W, id) {
  if ((W.queda || []).some(x => x.id === id)) {
    W.queda = W.queda.filter(x => x.id !== id);
    return true;
  }
  const l = (W.nor || []).find(x => x.id === id);
  if (!l) return false;
  W.nor = W.nor.filter(x => x !== l);
  hacen(W, l, 'termina');
  if (l.he) return true;
  W.acts.unshift({ d: W.day, on: 0, x: l.tit });
  W.acts.length = Math.min(W.acts.length, 60);
  news(W, 'gob', `El Congreso derogó: ${l.tit}.`, 'regla');
  return true;
}
const nombra = (W, m) => {
  const z = /^(paga|cobra):(.+)$/.exec(m || ''),
    P = Object.values(W.prev || {});
  return (
    !z ||
    !P.length ||
    P.some(F => Object.keys(F[z[1] === 'paga' ? 'out' : 'in'] || {}).some(k => enMinusculas(k).includes(enMinusculas(z[2]))))
  );
}; // si alguien pagó o cobró el mes pasado algo que se llame así
const conceptos = (W, s) => [...new Set(hogaresHabitados(W).flatMap(h => Object.keys((W.prev[h] || {})[s] || {})))].sort(); // cómo se llaman las cosas que pagan ('out') o cobran ('in') las casas
function normasDia(W, due) {
  // cada día: lo que recién entra en vigencia, lo que vence, y el día 22 los pagos y los controles del mes
  if (!(W.nor || []).length) return;
  for (const l of W.nor.slice()) {
    unaVez(W, l);
    if (l.fin && W.day >= l.fin) {
      deroga(W, l.id);
      continue;
    }
    if (!due(22)) continue;
    hacen(W, l, 'cadaMes');
    if (l.ctl && l.mul)
      for (const id in l.cum)
        if (
          l.cum[id] < 100 &&
          W.a[id] &&
          tieneCuentaPropia(W.a[id]) &&
          alcanza(W, l, id) &&
          dice(W, 'ctl' + l.id + id) < (l.ctl / 100) * (1 - l.cum[id] / 100)
        ) {
          const x = pay(W, id, 'gob', Math.min(l.mul, W.a[id].dep * 0.5), 'Multa');
          l.mu = (l.mu || 0) + x;
          news(W, id, `${W.a[id].n} pagó una multa por no cumplir: ${l.tit}.`, 'mal');
        }
  }
}
const topePx = (W, f) => Math.min(1e12, ...enchufes(W, 'topePx').map(([t, r, l]) => t(W, r, l, f)));
// ───────── lo que decide cada uno ─────────
const propias = (W, id) => {
  const k = W.a[id] && W.a[id].k;
  return LEVERS.filter(
    l =>
      l.id !== 'clu' &&
      l.id !== 'lle' &&
      l.id !== 'ida' &&
      l.id !== 'env' &&
      l.id !== 'par' &&
      l.id !== 'pla' &&
      !(id === FIJA && (l.id === 'vic' || l.id === 'sol')) &&
      (l.a === id ||
        (l.a === 'hh' && k === 'hogar' && l.sc === 'hh') ||
        (l.a === 'bancos' && k === 'banco') ||
        (l.a === 'emps' && l.sc && esDe(l.sc, id)))
  );
};
const ponePx = f =>
  (PRICED.includes(rubro(f)) && !UTIL.includes(f)) || [PAPEL.super, PAPEL.mayorista, PAPEL.cooperativa, PAPEL.combustible].includes(f);
const suyaDe = (l, id) => (l.sc && esDe(l.sc, id) ? id : null);
function decide(W, id, D, mudo) {
  // aplica una decisión y devuelve qué cambió: [qué, antes, después, palanca]
  const a = W.a[id],
    H = [],
    F = enLista(D && D.f).slice();
  if (!a || !D) return H;
  const L = propias(W, id); // F: lo que quiso y no se pudo
  for (const q of enLista(D.reg).slice(0, 6)) {
    const l = q && L.find(l => l.id === q.id),
      x = q && aNumero(q.x);
    if (!l || !Number.isFinite(x)) continue;
    const w = suyaDe(l, id),
      v0 = reglaPara(W, l.id, w),
      v = clamp(l.u === '$' ? x / PESO : x, l.min, l.max);
    tope(F, l, x, v);
    if (Math.abs(v - v0) < 1e-6) continue;
    if (l.id === 'flo' && v) {
      setRule(W, 'cra', 0);
      delete W.fl;
    }
    setRule(W, l.id, v, w);
    const v1 = reglaPara(W, l.id, w);
    if (v1 !== v0) H.push([l.l, v0, v1, l.id]);
  }
  if (aNumero(D.precio) && !ponePx(id)) F.push('cambiar sus precios: no los fija este lugar');
  if (ponePx(id) && aNumero(D.precio)) {
    const m0 = marca(W, id),
      m1 = m0 * (1 + aNumero(D.precio) / 100);
    a.mk = clamp(m1, 0.5, 2);
    if (Math.abs(a.mk - m1) > 0.005)
      F.push(`mover sus precios ${Math.round(aNumero(D.precio))}%: se pudo ${Math.round((a.mk / m0 - 1) * 100)}%`);
    if (a.mk !== m0) H.push(['Precios', m0 * 100, a.mk * 100, 'mk']);
  }
  if (D.iva !== undefined && D.iva !== null && Number.isFinite(aNumero(D.iva)) && tocaIVA(W, id)) {
    const x = clamp(aNumero(D.iva), 0, 100),
      z = pasoIVA(W, id),
      v0 = a.tx === undefined || Math.abs(marca(W, id) / a.tm - 1) > 0.001 ? clamp((z.movio / z.todo) * 100, -100, 200) : a.tx;
    a.mk = a.tm;
    /* la parte se cuenta desde antes del cambio, así que incluye lo que ya había movido */ a.tx = x;
    a.tk = a.t0 + ((a.tv - a.t0) * x) / 100;
    if (Math.abs(x - v0) >= 1) H.push(['Cuánto del cambio del IVA pasa a sus precios', v0, x, 'tra']);
  }
  if (SCOPES.emp.includes(id) && aNumero(D.empleo)) {
    const n = clamp(Math.round(aNumero(D.empleo)), -5, 5),
      p0 = reglaPara(W, 'pla', id),
      p1 = clamp(p0 + n, -8, 8);
    if (p1 !== p0) {
      setRule(W, 'pla', p1, id);
      H.push(['Puestos', empleadosDe(W, id).length, empleadosDe(W, id).length + p1 - p0, 'pla']);
    }
  }
  if (id === 'bc' && aNumero(D.dolar) > 0) {
    const v0 = (W.tc / TC0) * DOLAR;
    dolar(W, 'fijo', aNumero(D.dolar));
    const v = (W.tc / TC0) * DOLAR;
    if (Math.abs(v - aNumero(D.dolar)) > 1) F.push(`llevar el dólar a $ ${Math.round(aNumero(D.dolar))}: quedó en $ ${Math.round(v)}`);
    H.push(['Dólar', v0, v, 'tcb']);
  }
  if (D.planta) {
    const c = limpiaPlanta(W, id, D.planta);
    if (c) {
      a.cri = c;
      H.push(['Cuándo toma gente', 0, 0, 'cri']);
    }
  }
  if (D.gasto && a.k === 'hogar') {
    const g0 = gastaTot(a, gastoDe(W, a));
    for (const p of deLaCasa(W, id)) {
      const c = limpiaGasto(W, id, D.gasto);
      if (c) {
        p.cri = c;
        W.cri = 1;
      }
    }
    const g1 = gastaTot(a, gastoDe(W, a));
    if (Math.abs(g1 - g0) >= 0.5) H.push(['Cuánto gasta', g0, g1, 'gto']);
  }
  for (const q of enLista(D.gente).slice(0, 4)) {
    const r = sobreGente(W, id, [q]),
      p = W.p.find(p => p.id === aNumero(q && q.id));
    H.push(...r);
    if (!r.length && p)
      F.push(
        `${{ sueldo: 'cambiarle el sueldo', despide: 'despedir', encarga: 'dejar a cargo' }[q.k] || 'decidir sobre'} a ${p.n}: no se pudo`
      );
  }
  if (a.k !== 'hogar') cita(W, a, D.vuelve);
  if (D.cumple !== undefined && Number.isFinite(aNumero(D.cumple))) {
    const l = (W.nor || []).find(l => l.id === D.ley);
    if (l && id !== 'gob') {
      const c = clamp(aNumero(D.cumple), 0, 100);
      l.cum[id] = c;
      if (c < 100) H.push(['Cumple la ley', 100, c, 'cum']);
    }
  }
  if (!mudo || H.length) deja(W, { d: W.day, id, x: String(D.dice || '').slice(0, 500), h: H, ...noSabe(D, F) });
  return H;
}
const cita = (W, x, v) => {
  delete x.vol;
  const n = v && aNumero(v.dias);
  if (Number.isFinite(n) && v.x)
    x.vol = { d: W.day + Math.round(clamp(n, 7, 365)), x: String(v.x).slice(0, 140), ...(v.si ? { si: 1 } : {}) };
}; // dijo que lo decide más adelante: ese día se le vuelve a preguntar
const tope = (F, l, x, v) => {
  const y = l.u === '$' ? v * PESO : v;
  if (Math.abs(x - y) > Math.abs(y) * 0.01 + 0.01)
    F.push(`llevar «${l.l}» a ${Math.round(x * 10) / 10}: el límite es ${Math.round(y * 10) / 10}`);
};
const noSabe = (D, F) => {
  const c = l =>
      enLista(l)
        .map(x => String(x).slice(0, 140).replace(/\.$/, ''))
        .filter(Boolean)
        .slice(0, 3),
    o = {};
  for (const [k, l] of [
    ['n', D.no],
    ['f', F],
    ['s', D.si],
    ['sc', D.sc]
  ]) {
    const x = c(l);
    if (x.length) o[k] = x;
  }
  return o;
}; // lo que alguien dijo que hace y no pasó. n: el motor no lo sabe hacer; f: no se pudo; s: depende de algo que todavía no pasó; sc: nunca dijo cuánto
function deja(W, e) {
  W.dic = W.dic || [];
  W.dic.unshift(e);
  W.dic.length = Math.min(W.dic.length, 2000);
} // tiene que entrar un año entero de decisiones: de ahí sale el resumen del experimento
// ───────── lo que decide cada persona ─────────
const caracter = (W, p) => (p.fi ? Ficha.frases(W, p).slice(0, 4) : []); // lo más marcado de cada uno (ficha.js), corrido por la cultura en que vive
const opina = p => p.age >= 6,
  peso = p => (p.age >= 18 ? 1 : p.age >= 13 ? 0.35 : 0.1); // cuánto pesa cada uno en lo que hace su casa
const PLANES = {
  // proyectos de vida: [cómo se dice, qué hace el motor con eso]
  trabajo: ['cambiar de trabajo', 'se postula en ese lugar cada vez que buscan gente'],
  estudiar: ['estudiar', 'aprende más rápido mientras siga con eso, y con el tiempo cobra más'],
  auto: ['tener un auto', 'su casa lo compra cuando junta la plata'],
  viaje: ['irse de vacaciones', 'viaja la casa entera cuando junta la plata'],
  hijo: ['tener un hijo', 'llega a los nueve meses si lo mantiene'],
  jubila: ['jubilarse', 'deja su puesto en un par de meses; desde los 60'],
  irse: ['irse del pueblo', 'se va a los dos meses si no cambia de idea']
};
const busca = (p, e) => !!p.pl && p.pl.k === 'trabajo' && p.pl.e === e;
function planea(W, p, q) {
  // toma o deja un proyecto; solo lo que esa persona puede encarar
  if (!q || typeof q !== 'object') return true;
  if (q.k === 'nada') {
    delete p.pl;
    return true;
  }
  const h = W.a[p.h],
    ok = {
      trabajo: () =>
        p.age >= 18 &&
        p.age < 70 &&
        !p.fijo &&
        p.job !== 'igl' &&
        p.pos !== 'Intendente' &&
        W.a[q.e] &&
        SCOPES.emp.includes(q.e) &&
        q.e !== 'igl' &&
        q.e !== p.job &&
        !W.a[q.e].shut,
      estudiar: () => p.age >= 14,
      auto: () => p.age >= 18 && !h.dur.auto,
      viaje: () => p.age >= 18,
      hijo: () => p.age >= 18 && p.age < 45 && !p.fijo && p.job !== 'igl' && deCasa(W, p.h).some(x => x.par !== undefined && x.id !== p.id),
      jubila: () => p.age >= 60 && p.t === 'activo' && !p.fijo && p.job !== 'igl',
      irse: () => p.age >= 18 && !p.fijo && p.job !== 'igl'
    }[q.k];
  if (!ok || !ok()) return false;
  if (p.pl && p.pl.k === q.k && p.pl.e === (q.k === 'trabajo' ? q.e : undefined)) {
    if (q.x) p.pl.x = String(q.x).slice(0, 90);
    return true;
  }
  p.pl = { k: q.k, x: String(q.x || '').slice(0, 90), d: W.day };
  if (q.k === 'trabajo') p.pl.e = q.e;
  return true;
}
function proyectos(W) {
  // una vez por mes, cada uno avanza con lo suyo
  for (const p of W.p.slice()) {
    const q = p.pl;
    if (!q || !W.p.includes(p)) continue;
    const a = W.a[p.h],
      t = W.day - q.d,
      fijo = a.fijo || 400;
    let hecho = '';
    if (q.k === 'trabajo') {
      if (p.job === q.e) hecho = `Empezó a trabajar en ${W.a[q.e].n}`;
      else if (!W.a[q.e] || W.a[q.e].shut) delete p.pl;
    } else if (q.k === 'estudiar') {
      const n = Math.min(100, p.edu + 0.3),
        g = n - p.edu;
      p.edu = n;
      if (p.job && p.w) {
        const k = 1 + g * 0.004;
        p.k *= k;
        p.b *= k;
        p.w *= k;
      }
      if (t > 730) hecho = 'Terminó de estudiar';
    } else if (q.k === 'auto') {
      if (a.dur.auto) hecho = 'Ya tiene auto en su casa';
      else if (a.dep > durP(W, 'auto') + fijo && buyDur(W, p.h, 'auto')) hecho = 'Se compró el auto';
    } else if (q.k === 'viaje') {
      if (t > 20 && a.dep > fijo * 3 && !W.trips.some(z => z.h === p.h) && plan(W, p.h, null, W.day + 8, W.day + 18, 'avion'))
        hecho = 'Se fue de vacaciones';
    } else if (q.k === 'hijo') {
      if (t >= 260 && life(W, 'hijo', p.h)) hecho = 'Tuvo un hijo';
    } else if (q.k === 'jubila') {
      if (t >= 50 && life(W, 'jubila', 'p' + p.id)) hecho = 'Se jubiló';
    } else if (q.k === 'irse') {
      if (t >= 55 && !life(W, 'seva', 'p' + p.id)) delete p.pl;
    }
    if (hecho) {
      p.dj = [{ d: W.day, x: hecho, l: '', f: 1 }, ...(p.dj || [])].slice(0, 5);
      delete p.pl;
    }
  }
}
function decidenP(W, L, ley) {
  // cada persona decide; su casa hace lo que resulta de todos los que viven ahí
  const l = (W.nor || []).find(l => l.id === ley),
    casa = {},
    G0 = {},
    P = [];
  for (const d of enLista(L)) {
    const p = d && W.p.find(p => p.id === aNumero(d.id));
    if (!p || !opina(p) || P.some(x => x.p === p)) continue;
    let nuevo = 0;
    const F = enLista(d.f).slice(),
      s = propias(W, p.h),
      q = [],
      le = l && alcanza(W, l, p.h);
    for (const r of enLista(d.reg).slice(0, 3)) {
      const k = r && s.find(l => l.id === r.id && l.u !== 'on'),
        x = r && aNumero(r.x);
      if (!k || !Number.isFinite(x) || q.some(z => z[3] === k.id)) continue;
      const v0 = reglaPara(W, k.id, p.h),
        v = clamp(k.u === '$' ? x / PESO : x, k.min, k.max);
      tope(F, k, x, v);
      if (Math.abs(v - v0) > 1e-6) q.push([k.l, v0, v, k.id]);
    }
    const cr = tieneCri(p) ? limpiaGasto(W, p.h, d.gasto) : null;
    if (cr) {
      const a = W.a[p.h],
        n0 = !p.cri,
        g0 = gastaTot(a, gastaP(W, a, p));
      if (!(p.h in G0)) G0[p.h] = gastaTot(a, gastoDe(W, a));
      p.cri = cr;
      W.cri = 1;
      const g1 = gastaTot(a, gastaP(W, a, p));
      if (Math.abs(g1 - g0) >= 0.5) q.push(['Cuánto gasta', g0, g1, 'gto']);
      else if (n0) nuevo = 1;
    }
    for (const r of enLista(d.compra).slice(0, 4)) {
      const f = r && r.id,
        x = r && aNumero(r.x);
      if (!ELIGE.includes(f) || !W.a[f] || !Number.isFinite(x) || p.age < 13 || q.some(z => z[3] === 'va:' + f)) continue;
      const v0 = consumoElegido(W, p.h, f) * 100,
        v = clamp(x, f === PAPEL.super ? 60 : 0, 200);
      if (Math.abs(v - x) > 1)
        F.push(
          f === PAPEL.super && v > x
            ? 'comprar tan poco en el súper: en la casa hay que comer'
            : `comprar tanto en ${W.a[f].n}: se pudo hasta el doble de siempre`
        );
      if (Math.abs(v - v0) >= 1) q.push([`Compras en ${W.a[f].n}`, v0, v, 'va:' + f]);
    }
    const qj = [];
    for (const r of enLista(d.reclamo).slice(0, 2)) {
      const f = r && r.id;
      if (!firmas(W).includes(f) || p.age < 13 || p.job === f || !r.x) continue;
      const x = String(r.x).slice(0, 140);
      (W.a[f].qj = W.a[f].qj || []).unshift({ d: W.day, w: p.id, h: p.h, x });
      W.a[f].qj.length = Math.min(W.a[f].qj.length, 40);
      qj.push(`Le reclamó a ${W.a[f].n}: «${x}»`);
    }
    const pg = clamp(aNumero(d.paga) || 0, 0, 100),
      D0 = mide(W, p.h, 'deuda');
    if (p.age >= 18 && pg && D0 > 0.5) q.push(['Deuda con el banco', D0, D0 * (1 - pg / 100), 'deu']);
    const c = le && p.age >= 13 && Number.isFinite(aNumero(d.cumple)) ? (p.fijo ? 100 : clamp(aNumero(d.cumple), 0, 100)) : undefined;
    if (c !== undefined) (l.cp = l.cp || {})[p.id] = c;
    const x = String(d.dice || '').slice(0, 400);
    p.dj = [{ d: W.day, x, l: l ? l.tit : '', c }, ...(p.dj || [])].slice(0, 5);
    if (d.oy) p.oy = d.oy;
    cita(W, p, d.vuelve);
    if (planea(W, p, d.plan) === false) F.push(`${(PLANES[d.plan.k] || ['su proyecto'])[0]}: hoy no puede`);
    let u = [...qj, ...suRato(W, p, d), ...porElHecho(W, p, d, F)];
    if (!u.length) u = null;
    if (aNumero(d.pide) > 0 && p.w) {
      const r = pideAumento(W, p, aNumero(d.pide));
      if (r)
        (u = u || []).push(
          r.x ? `Pidió un aumento y ${r.j.n} le dio ${Math.max(1, Math.round(r.x))}%` : `Pidió un aumento y ${r.j.n} le dijo que no: ${r.q}`
        );
    }
    if (nuevo) (u = u || []).push('Dijo con qué criterio gasta');
    (casa[p.h] = casa[p.h] || []).push([p, q]);
    P.push({ p, x, q, c, u, d, F });
  }
  const R = {};
  for (const h in casa) {
    const G = deCasa(W, h).filter(p => opina(p)),
      T = sum(G.map(peso)),
      k = {},
      reg = [];
    for (const [p, q] of casa[h]) for (const z of q) (k[z[3]] = k[z[3]] || [z[1], 0])[1] += ((z[2] - z[1]) * peso(p)) / T;
    const deu = k.deu,
      com = [];
    delete k.deu;
    delete k.gto;
    for (const id in k)
      if (id.startsWith('va:')) {
        const f = id.slice(3),
          v = Math.round(k[id][0] + k[id][1]),
          a = W.a[h];
        if (Math.abs(v - k[id][0]) >= 1) {
          (a.va = a.va || {})[f] = v / 100;
          com.push([`Compras en ${W.a[f].n}`, k[id][0], v, id]);
        }
        delete k[id];
      }
    for (const id in k) {
      const v = Math.round((k[id][0] + k[id][1]) * 10) / 10;
      if (v !== k[id][0]) reg.push([id, v]);
    }
    const D = { reg: reg.map(([id, v]) => ({ id, x: LEVERS.find(l => l.id === id).u === '$' ? v * PESO : v })), ley };
    if (l && l.cp && alcanza(W, l, h)) {
      const V = G.filter(p => l.cp[p.id] !== undefined);
      if (V.length) D.cumple = Math.round(sum(V.map(p => peso(p) * l.cp[p.id])) / sum(V.map(peso)));
    }
    R[h] = decide(W, h, D, true);
    R[h].push(...com);
    if (h in G0) {
      const g1 = gastaTot(W.a[h], gastoDe(W, W.a[h]));
      if (Math.abs(g1 - G0[h]) >= 0.5) R[h].push(['Cuánto gasta', G0[h], g1, 'gto']);
    }
    if (deu) {
      const a = W.a[h],
        d0 = mide(W, h, 'deuda');
      let x = Math.min(-deu[1], a.dep - (a.fijo || 0));
      for (const f of ['card', 'loan', 'hipo']) if (x > 0) x -= repay(W, h, x, f);
      const d1 = mide(W, h, 'deuda');
      if (d0 - d1 > 0.5) R[h].push(['Deuda con el banco', d0, d1, 'deu']);
      if (d0 - d1 < -deu[1] - 1)
        for (const z of P)
          if (z.p.h === h && z.q.some(y => y[3] === 'deu'))
            z.F.push(`pagar ${plataAbreviada(-deu[1])} de deuda: a la casa le alcanzó para ${plataAbreviada(d0 - d1)}`);
    }
  }
  for (const z of P.reverse())
    deja(W, { d: W.day, id: z.p.h, w: z.p.id, x: z.x, h: z.q, c: z.c, ...(z.u ? { z: z.u } : {}), ...noSabe(z.d, z.F) });
  if (hechoHoy(W)) vanYa(W, Object.keys(casa));
  return R;
}

/* Economía Espejo · La población: quiénes viven acá. Está aparte de todo lo demás para que pueda crecer sin tocar el resto.
   El comienzo es siempre la gente de `FAMILIES` (datos.js). De ahí en más, cada casa se arma sola: la familia sale de `Ficha.familia` (nadie se repite: nombre, carácter, historia, gustos, sueño y contradicción propios) y acá se le da casa, trabajo, cuentas y vecinos.
   Lo que entrega es lo mismo que está escrito a mano en `FAMILIES`: una lista de casas con su gente. `create` (mundo.js) no sabe si las escribió alguien o salieron de acá. Otra manera de poblar (un censo, una IA, otra cultura) solo tiene que devolver esa lista. */
'use strict';

const GENTE0 = FAMILIES.reduce((t, f) => t + f[4].length, 0),
  UNICOS = /Gerente|Director|Directora|Intendente|Presidente|Párroco|Encargad|Administrador$/; // UNICOS: puestos que hay uno solo por lugar
const OFICIOS = FAMILIES.flatMap(f => (f[0] === FIJA ? [] : f[4]))
  .filter(p => p[2] && p[2] !== 'igl' && !UNICOS.test(p[4] || ''))
  .map(p => [p[2], p[3], p[4]]); // de qué se trabaja acá, en la misma proporción que al comienzo
const CASAS = [
  // cómo vive cada nivel: [qué casa busca primero, cuánto guarda, qué tiene, de cada cien cuántas alquilan]
  [['bajo', 'medio', 'alto'], 120, ['h', 'h', 'hc'], 45],
  [['medio', 'bajo', 'alto'], 900, ['h', 'hc', 'hc', 'hca'], 40],
  [['medio', 'alto', 'bajo'], 2800, ['hc', 'hca', 'hcap'], 25],
  [['alto', 'medio', 'bajo'], 14000, ['hcap'], 0]
];
// La ficha del lugar: todo lo que hay que decir para armarlo. Nadie dice a qué se dedica cada persona: sale de acá
//   sin: qué papeles no cumple nadie (['taller', 'seguros']). Ese lugar no abre nunca: para el motor es una empresa cerrada, igual que una que cerró jugando.
//   gente: cuántas personas viven. vive: de qué vive el lugar, cada rubro con cuántas veces lo común pesa (campo: 3 es el triple; 0, nada). parejo: qué tan parecido arranca cada uno, de 0 a 100; 50 es como el pueblo del comienzo
const LOTES = 368,
  LOTE = k => ['bajo', 'medio', 'medio', 'alto', 'medio', 'bajo', 'medio', 'medio', 'bajo', 'medio'][k % 10]; // cuántas casas más entran en el mapa y de qué tipo es cada una, de la más cercana a la más lejana. Dónde queda cada lote lo sabe el mapa (pueblo.js)
const HOGARES = [
  ['pareja', 2],
  ['hijos', 4.6],
  ['uno', 1.4],
  ['solo', 1.6],
  ['abuelos', 1.4],
  ['mayores', 2.4]
]; // qué casas hay, para que las edades se parezcan a las del mundo de hoy: cerca de 25% de chicos y 10% de mayores de 65
const PAREJO = [
  [5, 2.5, 1, 1.5],
  [2, 4, 3, 1],
  [0.3, 5, 4.5, 0.2]
]; // cuántas familias hay de cada nivel si arranca muy desparejo, como el comienzo o muy parejo
function lugar(L) {
  // completa y revisa una ficha: acepta solo un número, y nunca deja algo fuera de lo que el motor aguanta
  const z = typeof L === 'number' || !L ? { gente: L || 0 } : L,
    vive = {};
  for (const k in RUBROS) {
    const x = aNumero((z.vive || {})[k]);
    vive[k] = Number.isFinite(x) ? clamp(x, 0, 10) : 1;
  }
  if (!Object.values(vive).some(x => x > 0)) for (const k in vive) vive[k] = 1;
  const cos = enLista(z.cosas)
    .map(limpiaCosa)
    .filter(c => typeof c === 'object')
    .slice(0, 12)
    .map(c => ({ ...c, a: ['hogares'] })); // qué cosas tiene la gente al empezar, además de lo de siempre
  const sin = [...new Set(enLista(z.sin).filter(k => typeof k === 'string' && Object.hasOwn(PAPEL, k)))]; // qué papeles no cumple nadie en este lugar (los nombres están en PAPEL, datos.js)
  return {
    gente: clamp(Math.round(aNumero(z.gente) || GENTE0), GENTE0, 1000),
    vive,
    parejo: Number.isFinite(aNumero(z.parejo)) ? clamp(aNumero(z.parejo), 0, 100) : 50,
    ...(cos.length ? { cosas: cos } : {}),
    ...(sin.length ? { sin } : {})
  };
}
function vecinosNuevos(n, s, L) {
  // n personas más, en familias
  const az = Ficha.az,
    R = [],
    sorteo = (q, l) => {
      let u = az(s, q) * l.reduce((t, x) => t + x[1], 0);
      for (const x of l) if ((u -= x[1]) < 0) return x[0];
      return l.at(-1)[0];
    },
    rubro = e => Object.keys(RUBROS).find(k => RUBROS[k].includes(e)),
    OF = OFICIOS.map(o => [o, L.vive[rubro(o[0])] === undefined ? 1 : L.vive[rubro(o[0])]]);
  const w = L.parejo / 50,
    NV = PAREJO[1].map((x, i) => [i, w < 1 ? PAREJO[0][i] * (1 - w) + x * w : x * (2 - w) + PAREJO[2][i] * (w - 1)]),
    ya = new Set(FAMILIES.flatMap(f => f[4].map(p => p[0] + ' ' + f[1])));
  let t = 0;
  const n0 = Math.max(...FAMILIES.map(f => +f[0].slice(1))) + 1,
    queda = { bajo: [], medio: [], alto: [] };
  for (let k = 0; k < LOTES; k++) queda[LOTE(k)].push('h' + (n0 + k));
  for (let i = 0; t < n; i++) {
    if (R.length === LOTES) break; // no entra más gente en este mapa
    const F = Ficha.familia(s, 'nac' + i, { ya, nv: sorteo('nv' + i, NV), tipo: sorteo('ti' + i, HOGARES) }),
      k = 'casa' + i,
      C = CASAS[F.nv],
      uno = (q, l) => l[Math.floor(az(s, k + q) * l.length)],
      cerca = z => (queda[z].length ? +queda[z][0].slice(1) : 1e9),
      c0 = Math.min(...C[0].map(cerca)),
      niv = C[0].find(z => cerca(z) < c0 + 12),
      /* la casa que busca, salvo que haya otra bastante más cerca: así el pueblo se llena parejo y no deja manzanas salteadas */ G =
        F.l.slice(0, Math.max(1, n - t));
    const gente = G.map((p, j) => {
      const q = k + '_' + j,
        base = [p.n, p.edad],
        mas = { fi: p.f, ge: p.ge, mu: p.mu, pa: p.pa.filter(x => x < G.length) };
      if (p.edad < 18 || p.edad >= 65) return [...base, undefined, 0, undefined, mas];
      const u = az(s, q + 'tr');
      if (u > 0.95) return [...base, false, 0, 'Se ocupa de la casa', mas];
      if (u > 0.9) return [...base, null, 0, undefined, mas];
      const quiere = 330 + F.nv * 95,
        T = [0, 1, 2].map(z => sorteo(q + 'of' + z, OF)).sort((a, b) => Math.abs(a[1] - quiere) - Math.abs(b[1] - quiere))[0];
      return [...base, T[0], Math.round((T[1] * (0.9 + 0.2 * az(s, q + 'su'))) / 10) * 10, T[2], mas];
    });
    const b = G.findIndex(p => p.rol === 'b'),
      alq = az(s, k + 'al') * 100 < C[3];
    t += G.length;
    R.push([
      queda[niv].shift(),
      F.ap,
      az(s, k + 'ba') < 0.5 ? BANKS[0] : BANKS[1],
      {
        dep: Math.round(C[1] * (0.5 + az(s, k + 'de'))),
        niv,
        dur: uno('du', C[2]),
        ...(alq ? { alq: PAPEL.inmobiliaria, am: F.nv ? 0.8 : 0.6 } : {}),
        ...(b > 0 ? { par: [0, b] } : {})
      },
      gente
    ]);
  }
  return R;
}
const lugaresSin = L => new Set((L.sin || []).map(k => PAPEL[k])); // los lugares que no hay, por su nombre de cuenta
const sinEllos = (l, F) =>
  !F.size
    ? l
    : l.map(([id, n, b, o, pp]) => {
        o = { ...o };
        if (F.has(o.alq)) {
          delete o.alq;
          delete o.am;
        }
        if (F.has(o.prop)) o.prop = 'gob'; // sin quien alquile casas, cada familia es dueña de la suya y las vacías son del Estado
        return [
          id,
          n,
          b,
          o,
          pp.map(p =>
            p[2] && F.has(p[2] === 'gob' ? place({ job: 'gob', pos: p[4] || '' }) : p[2])
              ? [p[0], p[1], null, 0, undefined, ...p.slice(5)]
              : p
          )
        ];
      }); // quien trabajaba en un lugar que no hay, también si es del Estado, empieza buscando trabajo
const sinLugar = (W, k) => !!(W.lug && W.lug.sin && W.lug.sin.some(q => PAPEL[q] === k)); // ¿ese lugar no existe en este pueblo?
const puestos = W => (W.lug && W.lug.sin ? PUB.filter(x => !sinLugar(W, x[0])) : PUB); // los oficios del Estado que hay acá
const casera = W => (hay(W, PAPEL.inmobiliaria) ? PAPEL.inmobiliaria : 'gob'); // quién se queda con una casa que nadie habita
const censo0 = (L, s) => sinEllos(L.gente > GENTE0 ? [...FAMILIES, ...vecinosNuevos(L.gente - GENTE0, s, L)] : FAMILIES, lugaresSin(L)); // la lista de casas de ese lugar
const talla = W => W.esc || 1; // cuántas veces más grande que el pueblo del comienzo

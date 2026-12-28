/* Economía Espejo · La población: quiénes viven acá. Está aparte de todo lo demás para que pueda crecer sin tocar el resto.
   El comienzo es siempre la gente de `FAMILIAS` (datos.js). De ahí en más, cada casa se arma sola: la familia sale de `preguntas.familiaNueva` (la contesta la vida: nadie se repite) y acá se le da casa, trabajo, cuentas y vecinos.
   Lo que entrega es lo mismo que está escrito a mano en `FAMILIAS`: una lista de casas con su gente. `creaPueblo` (mundo.js) no sabe si las escribió alguien o salieron de acá. Otra manera de poblar (un censo, una IA, otra cultura) solo tiene que devolver esa lista. */
'use strict';

const GENTE0 = FAMILIAS.reduce((t, f) => t + f[4].length, 0),
  UNICOS = /Gerente|Director|Directora|Intendente|Presidente|Párroco|Encargad|Administrador$/; // UNICOS: puestos que hay uno solo por lugar
const OFICIOS = FAMILIAS.flatMap(f => (f[0] === FIJA ? [] : f[4]))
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
//   casas: cómo están construidas, cada manera con cuántas veces lo común (ladrillo: 4 es que abundan; 0, que no hay). No cambia ninguna cuenta: lo lee el mapa
const LOTES = 368,
  LOTE = numero => ['bajo', 'medio', 'medio', 'alto', 'medio', 'bajo', 'medio', 'medio', 'bajo', 'medio'][numero % 10]; // cuántas casas más entran en el mapa y de qué tipo es cada una, de la más cercana a la más lejana. Dónde queda cada lote lo sabe el mapa (pueblo.js)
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
// cuántas veces lo común pesa cada cosa de un catálogo, de 0 a 10. Si no queda ninguna, todas como siempre
function pesosDe(catalogo, pedido) {
  const pesos = {};
  for (const clave in catalogo) {
    const peso = aNumero((pedido || {})[clave]);
    pesos[clave] = Number.isFinite(peso) ? acotaEntre(peso, 0, 10) : 1;
  }
  if (!Object.values(pesos).some(peso => peso > 0)) for (const clave in pesos) pesos[clave] = 1;
  return pesos;
}
function lugar(ficha) {
  // completa y revisa una ficha: acepta solo un número, y nunca deja algo fuera de lo que el motor aguanta
  const z = typeof ficha === 'number' || !ficha ? { gente: ficha || 0 } : ficha,
    vive = pesosDe(RUBROS, z.vive),
    casas = pesosDe(MANERAS_DE_CONSTRUIR, z.casas);
  const cosas = enLista(z.cosas)
    .map(limpiaCosa)
    .filter(c => typeof c === 'object')
    .slice(0, 12)
    .map(c => ({ ...c, a: ['hogares'] })); // qué cosas tiene la gente al empezar, además de lo de siempre
  const sin = [...new Set(enLista(z.sin).filter(k => typeof k === 'string' && Object.hasOwn(PAPEL, k)))]; // qué papeles no cumple nadie en este lugar (los nombres están en PAPEL, datos.js)
  return {
    gente: acotaEntre(Math.round(aNumero(z.gente) || GENTE0), GENTE0, 1000),
    vive,
    parejo: Number.isFinite(aNumero(z.parejo)) ? acotaEntre(aNumero(z.parejo), 0, 100) : 50,
    ...(cosas.length ? { cosas } : {}),
    ...(Object.values(casas).some(peso => peso !== 1) ? { casas } : {}),
    ...(sin.length ? { sin } : {})
  };
}
const esElLugarDeSiempre = ficha => JSON.stringify(lugar(ficha)) === JSON.stringify(lugar()); // ¿es el pueblo del comienzo, sin nada distinto?
function sorteaPorPeso(semilla, que, opciones) {
  // opciones: [cosa, peso]
  let resto = azarDeLaClave(semilla, que) * opciones.reduce((t, x) => t + x[1], 0);
  for (const x of opciones) if ((resto -= x[1]) < 0) return x[0];
  return opciones.at(-1)[0];
}
function oficiosSegunVive(ficha) {
  const rubro = empresa => Object.keys(RUBROS).find(k => RUBROS[k].includes(empresa));
  return OFICIOS.map(o => [o, ficha.vive[rubro(o[0])] === undefined ? 1 : ficha.vive[rubro(o[0])]]);
}
function nivelesSegunParejo(parejo) {
  const igualdad = parejo / 50;
  return PAREJO[1].map((x, i) => [
    i,
    igualdad < 1 ? PAREJO[0][i] * (1 - igualdad) + x * igualdad : x * (2 - igualdad) + PAREJO[2][i] * (igualdad - 1)
  ]);
}
function lotesPorNivel() {
  const primera = Math.max(...FAMILIAS.map(f => +f[0].slice(1))) + 1,
    queda = { bajo: [], medio: [], alto: [] };
  for (let lote = 0; lote < LOTES; lote++) queda[LOTE(lote)].push('h' + (primera + lote));
  return queda;
}
function eligeNivelDeCasa(queda, preferidos) {
  // la casa que busca, salvo que haya otra bastante más cerca: así el pueblo se llena parejo y no deja manzanas salteadas
  const primeroLibre = z => (queda[z].length ? +queda[z][0].slice(1) : 1e9),
    masCerca = Math.min(...preferidos.map(primeroLibre));
  return preferidos.find(z => primeroLibre(z) < masCerca + 12);
}
function armaVecino(semilla, quienEs, persona, familia, oficios, integrantes) {
  // [nombre, edad, lugar de trabajo, sueldo, puesto, extra], como en FAMILIES
  const base = [persona.n, persona.edad],
    extra = { fi: persona.f, ge: persona.ge, mu: persona.mu, pa: persona.pa.filter(x => x < integrantes) };
  if (persona.edad < 18 || persona.edad >= 65) return [...base, undefined, 0, undefined, extra];
  const suerte = azarDeLaClave(semilla, quienEs + 'tr');
  if (suerte > 0.95) return [...base, false, 0, 'Se ocupa de la casa', extra];
  if (suerte > 0.9) return [...base, null, 0, undefined, extra];
  const quiere = 330 + familia.nv * 95,
    trabajo = [0, 1, 2]
      .map(z => sorteaPorPeso(semilla, quienEs + 'of' + z, oficios))
      .sort((a, b) => Math.abs(a[1] - quiere) - Math.abs(b[1] - quiere))[0];
  return [...base, trabajo[0], Math.round((trabajo[1] * (0.9 + 0.2 * azarDeLaClave(semilla, quienEs + 'su'))) / 10) * 10, trabajo[2], extra];
}
function armaCasaNueva(semilla, clave, familia, integrantes, oficios, queda) {
  // ocupa un lote de `queda`
  const azar = azarDeLaClave,
    comoVive = CASAS[familia.nv],
    alguno = (que, opciones) => opciones[Math.floor(azar(semilla, clave + que) * opciones.length)],
    niv = eligeNivelDeCasa(queda, comoVive[0]);
  const gente = integrantes.map((persona, j) => armaVecino(semilla, clave + '_' + j, persona, familia, oficios, integrantes.length));
  const pareja = integrantes.findIndex(p => p.rol === 'b'),
    alquila = azar(semilla, clave + 'al') * 100 < comoVive[3];
  return [
    queda[niv].shift(),
    familia.ap,
    azar(semilla, clave + 'ba') < 0.5 ? BANKS[0] : BANKS[1],
    {
      dep: Math.round(comoVive[1] * (0.5 + azar(semilla, clave + 'de'))),
      niv,
      dur: alguno('du', comoVive[2]),
      ...(alquila ? { alq: PAPEL.inmobiliaria, am: familia.nv ? 0.8 : 0.6 } : {}),
      ...(pareja > 0 ? { par: [0, pareja] } : {})
    },
    gente
  ];
}
function vecinosNuevos(cuantos, semilla, ficha) {
  // `cuantos` personas más, en familias
  const casas = [],
    oficios = oficiosSegunVive(ficha),
    niveles = nivelesSegunParejo(ficha.parejo),
    usados = new Set(FAMILIAS.flatMap(f => f[4].map(p => p[0] + ' ' + f[1]))),
    queda = lotesPorNivel();
  let sumados = 0;
  for (let i = 0; sumados < cuantos; i++) {
    if (casas.length === LOTES) break; // no entra más gente en este mapa
    const familia = preguntas.familiaNueva(semilla, 'nac' + i, {
        ya: usados,
        nv: sorteaPorPeso(semilla, 'nv' + i, niveles),
        tipo: sorteaPorPeso(semilla, 'ti' + i, HOGARES)
      }),
      integrantes = familia.l.slice(0, Math.max(1, cuantos - sumados));
    casas.push(armaCasaNueva(semilla, 'casa' + i, familia, integrantes, oficios, queda));
    sumados += integrantes.length;
  }
  return casas;
}
const lugaresSin = ficha => new Set((ficha.sin || []).map(k => PAPEL[k])); // los lugares que no hay, por su nombre de cuenta
const sinEllos = (lista, faltan) =>
  !faltan.size
    ? lista
    : lista.map(([id, apellido, banco, datos, gente]) => {
        datos = { ...datos };
        if (faltan.has(datos.alq)) {
          delete datos.alq;
          delete datos.am;
        }
        if (faltan.has(datos.prop)) datos.prop = 'gob'; // sin quien alquile casas, cada familia es dueña de la suya y las vacías son del Estado
        return [
          id,
          apellido,
          banco,
          datos,
          gente.map(persona =>
            persona[2] && faltan.has(persona[2] === 'gob' ? place({ job: 'gob', pos: persona[4] || '' }) : persona[2])
              ? [persona[0], persona[1], null, 0, undefined, ...persona.slice(5)]
              : persona
          )
        ];
      }); // quien trabajaba en un lugar que no hay, también si es del Estado, empieza buscando trabajo
const sinLugar = (W, papel) => !!(W.lug && W.lug.sin && W.lug.sin.some(q => PAPEL[q] === papel)); // ¿ese lugar no existe en este pueblo?
const puestos = W => (W.lug && W.lug.sin ? PUB.filter(x => !sinLugar(W, x[0])) : PUB); // los oficios del Estado que hay acá
const casera = W => (hay(W, PAPEL.inmobiliaria) ? PAPEL.inmobiliaria : 'gob'); // quién se queda con una casa que nadie habita
const censo0 = (ficha, semilla) =>
  sinEllos(ficha.gente > GENTE0 ? [...FAMILIAS, ...vecinosNuevos(ficha.gente - GENTE0, semilla, ficha)] : FAMILIAS, lugaresSin(ficha)); // la lista de casas de ese lugar
const talla = W => W.esc || 1; // cuántas veces más grande que el pueblo del comienzo

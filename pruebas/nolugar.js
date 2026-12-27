/* Economía Espejo · una ley sobre un lugar que en este pueblo no existe no se acepta en silencio: `M.revisa(W, regla)` avisa que en este pueblo no hay tal lugar.
   Lo que tiene que cumplir: cualquier regla que nombre un lugar que el pueblo no tiene devuelve un motivo que lo dice; las mismas reglas, donde el lugar sí está, se aceptan;
   y las reglas que no nombran ningún lugar contestan lo mismo que en el pueblo que tiene todo.
   Uso: node pruebas/nolugar.js [semilla] [--todo]        con --todo, cada regla que falla, entera
        node pruebas/nolugar.js 7 --ver taller             qué contesta cada regla en el pueblo sin ese lugar (para repetir un problema)
        node pruebas/nolugar.js 7 --vuelca                 lo que contesta cada regla en el pueblo que tiene todo, para comparar con otra versión del motor (diff) */
'use strict';
const vm = require('vm'),
  { abre, juez } = require('./carga.js'),
  J = juez('Leyes sobre lugares que no hay'),
  ARG = process.argv.slice(2),
  s = +(ARG.find(x => /^\d+$/.test(x)) || 7),
  TODO = ARG.includes('--todo'),
  VER = ARG.includes('--ver') ? ARG[ARG.indexOf('--ver') + 1] : null;
const { M, c } = abre(s),
  PAPEL = vm.runInContext('PAPEL', c),
  [ep] = M.arranque(new Date(2026, 11, 24, 12));
M.ponFecha(ep);
const nace = (sin, gente, dias = 0) => {
    const W = M.create(s, true, 'pais', { ...(sin && sin.length ? { sin } : {}), ...(gente ? { gente } : {}) });
    for (let i = 0; i < dias; i++) {
      M.step(W);
      W.ev = [];
    }
    return W;
  },
  T7 = [0, 1, 2, 3, 4, 5, 6];
// reglas que nombran al lugar f, en cada sitio donde una regla puede nombrar a alguien
const con = f => [
  { v: 'cierra', a: [f], d: T7 },
  { v: 'cierra', a: f, d: [0] },
  { v: 'pago', de: ['gob'], a: [f], u: '$', x: 5e6, n: 'mes' },
  { v: 'pago', de: [f], a: ['hogares'], u: '$', x: 5e4, n: 'mes' },
  { v: 'pago', de: f, a: ['gob'], u: '%', x: 5, m: 'ventas', s: 'paga' },
  { v: 'deuda', a: [f], x: 50 },
  { v: 'tecnica', a: [f], c: 'rinde', x: 50, queda: 1 },
  { v: 'capacidad', a: [f], x: 50 },
  { v: 'jornada', a: [f], x: 80 },
  { v: 'sueldo', a: [f], c: 'piso', x: 900000 },
  { v: 'empleo', a: [f], c: 'nodespide' },
  { v: 'empleo', a: [f], c: 'suma', x: 2 },
  { v: 'precio', a: [f], c: 'congela' },
  { v: 'precio', a: [f], c: 'cambia', x: -10 },
  { v: 'pierde', a: [f], g: ['todos'], x: 50 },
  { v: 'tope', a: [f], c: 'tierras', x: 1, pc: 50, para: 'gob' },
  { v: 'prod', g: ['todos'], c: 'impuesto', x: 10, a: [f] },
  { v: 'tiene', c: 'celular', a: [f], x: 50 }
];
// las mismas, pero junto a alguien que sí está
const mezcla = f => [
  { v: 'cierra', a: ['bn', f], d: [0] },
  { v: 'pago', de: ['hogares'], a: ['gob', f], u: '$', x: 1000, n: 'mes' },
  { v: 'pago', de: ['gob', f], a: ['hogares'], u: '$', x: 1000, n: 'mes' }
];
// reglas que no nombran ningún lugar de los que pueden faltar
const SINL = [
  { v: 'pago', de: ['hogares'], a: ['gob'], u: '%', x: 5, m: 'ingreso', s: 'paga', n: 'mes' },
  { v: 'pago', de: ['gob'], a: ['hogares'], u: '$', x: 50000, m: 'hijos', n: 'mes' },
  { v: 'pago', de: ['gob'], a: ['hogares'], u: '$', x: 50000, n: 'mes', si: [{ m: 'hijos', o: '>', x: 2 }] },
  { v: 'pago', de: ['empresas'], a: ['gob'], u: '%', x: 5, m: 'ventas', s: 'paga' },
  { v: 'pago', de: ['gob'], a: ['empresas'], u: '$', x: 2e6, n: 'mes' },
  { v: 'prod', g: [1, 2], c: 'racion', x: 3, a: ['hogares'] },
  { v: 'tiene', c: 'celular', a: ['hogares'], x: 80 },
  { v: 'tiene', c: 'bicicleta', a: ['hogares'], desde: 10, hasta: 60, x: 30 },
  { v: 'palanca', id: 'iva', x: 10 },
  { v: 'palanca', id: 'ara', x: 50 },
  { v: 'sueldo', a: ['empresas'], c: 'piso', x: 900000 },
  { v: 'sueldo', a: ['patrones'], c: 'sube', x: 10 },
  { v: 'cierra', a: ['comercios'], d: [0] },
  { v: 'cierra', a: ['empresas'], d: T7 },
  { v: 'cierra', a: ['bancos'], d: [6] },
  { v: 'cierra', a: ['igl'], d: [1] },
  { v: 'deuda', a: ['hogares'], x: 50 },
  { v: 'tecnica', a: ['hogares'], c: 'luz', x: -20 },
  { v: 'tecnica', a: ['empresas'], c: 'rinde', x: 10, queda: 1 },
  { v: 'jornada', a: ['empresas'], x: 80 },
  { v: 'precio', a: ['comercios'], c: 'congela' },
  { v: 'tope', a: ['hogares'], c: 'casas', x: 1, pc: 50, para: 'trab' },
  { v: 'empleo', a: ['empresas'], c: 'nodespide' },
  { v: 'capacidad', a: ['luz'], x: 25 },
  { v: 'capacidad', a: ['empresas'], x: 50 },
  { v: 'pago', de: ['gob'], a: ['inquilinos'], u: '$', x: 1e5, n: 'vez' },
  { v: 'pago', de: ['bn'], a: ['gob'], u: '%', x: 5, m: 'ganancia', s: 'paga' },
  { v: 'nada', a: ['hogares'] },
  { v: 'cierra', a: ['no_existe'], d: [0] },
  { v: 'pago', de: ['gob'], a: ['hogares'], u: '%', x: 10, m: 'paga:arcoíris', s: 'cobra' },
  null,
  'texto'
];
const j = x => JSON.stringify(x),
  loDice = z => typeof z === 'string' && /en este pueblo no hay \S/.test(z),
  ej = l => (l.length ? ' · ' + (TODO ? l : l.slice(0, 3)).join(' · ') + (!TODO && l.length > 3 ? ` · y ${l.length - 3} más` : '') : '');
const W0 = nace(),
  DEL = Object.keys(PAPEL).filter(k => W0.a[PAPEL[k]]),
  EST = Object.keys(PAPEL).filter(k => !W0.a[PAPEL[k]]); // DEL: los que tienen cuenta propia; EST: los lugares del Estado

if (ARG.includes('--vuelca')) {
  for (const [t, W] of [
    ['comienzo', W0],
    ['a los 40 días', nace([], 0, 40)],
    ['400 personas', nace([], 400)]
  ])
    for (const k of Object.keys(PAPEL))
      for (const r of [...con(PAPEL[k]), ...mezcla(PAPEL[k]), ...(k === 'super' ? SINL : []), { v: 'oferta', g: [12, 13], x: 30 }])
        console.log(`${t} · ${j(r)} → ${j(M.revisa(W, r))}`);
  process.exit(0);
}
if (VER) {
  const W = nace([VER]),
    f = PAPEL[VER];
  for (const r of [...con(f), ...mezcla(f), ...SINL])
    console.log(`${j(r)}\n      sin ${VER}: ${j(M.revisa(W, r))}\n      con todo: ${j(M.revisa(W0, r))}`);
  process.exit(0);
}

// 1 · cada papel por separado: el pueblo sin ese lugar
const calla = { DEL: [], EST: [] },
  nombre = [],
  otras = [],
  sigue = [],
  cambia = [];
let n1 = 0,
  n2 = 0,
  n3 = 0;
for (const k of Object.keys(PAPEL)) {
  const f = PAPEL[k],
    W = nace([k]),
    g = DEL.includes(k) ? 'DEL' : 'EST';
  for (const r of [...con(f), ...mezcla(f)]) {
    n1++;
    const z = M.revisa(W, r);
    if (!loDice(z)) calla[g].push(`sin ${k}, ${j(r)} → ${j(z)}`);
    else if (!(W0.a[f] ? z.includes(String(W0.a[f].n).toLowerCase()) : z.includes(k))) nombre.push(`sin ${k}: «${z}»`);
  }
  const otro = PAPEL[DEL.find(q => q !== k)];
  for (const r of con(otro)) {
    n2++;
    const z = M.revisa(W, r),
      z0 = M.revisa(W0, r);
    if (j(z) !== j(z0)) otras.push(`sin ${k}, ${j(r)} → ${j(z)} (con todo, ${j(z0)})`);
  } /* nombrar a otro lugar, que sí está, da lo de siempre */
  for (const r of SINL) {
    n3++;
    const z = M.revisa(W, r),
      z0 = M.revisa(W0, r);
    if (j(z) !== j(z0)) cambia.push(`sin ${k}, ${j(r)} → ${j(z)} (con todo, ${j(z0)})`);
  }
}
J.ve(
  !calla.DEL.length,
  `semilla ${s}: una regla que nombra una empresa que el pueblo no tiene avisa que ahí no la hay (${DEL.length} lugares, ${DEL.length * (con('x').length + 3)} reglas)${ej(calla.DEL)}`
);
J.ve(
  !calla.EST.length,
  `semilla ${s}: una regla que nombra un lugar del Estado que el pueblo no tiene (${EST.join(', ')}) avisa que ahí no lo hay (${calla.EST.length} de ${EST.length * (con('x').length + 3)} no lo dicen)${ej(calla.EST)}`
);
J.ve(!nombre.length, `semilla ${s}: el aviso nombra al lugar que falta${ej(nombre)}`);
J.ve(
  !otras.length,
  `semilla ${s}: en ese mismo pueblo, las reglas sobre otro lugar que sí está contestan lo mismo que en el pueblo con todo (${n2} reglas)${ej(otras)}`
);
J.ve(
  !cambia.length,
  `semilla ${s}: las reglas que no nombran ningún lugar contestan lo mismo que en el pueblo con todo (${n3} reglas en ${Object.keys(PAPEL).length} pueblos)${ej(cambia)}`
);

// 2 · el pueblo que tiene todo: nombrar un lugar no es motivo de rechazo
{
  const mal = [],
    no = [];
  let n = 0;
  for (const k of DEL) {
    const f = PAPEL[k];
    for (const r of [...con(f), ...mezcla(f)]) {
      n++;
      const z = M.revisa(W0, r);
      if (loDice(z)) mal.push(`${j(r)} → ${j(z)}`);
    }
    for (const r of [
      { v: 'cierra', a: [f], d: T7 },
      { v: 'pago', de: ['gob'], a: [f], u: '$', x: 5e6, n: 'mes' },
      { v: 'pago', de: [f], a: ['hogares'], u: '$', x: 5e4, n: 'mes' },
      { v: 'tecnica', a: [f], c: 'rinde', x: 50, queda: 1 },
      { v: 'cierra', a: ['bn', f], d: [0] }
    ]) {
      const z = M.revisa(W0, r);
      if (typeof z === 'string') no.push(`${j(r)} → ${j(z)}`);
    }
  }
  J.ve(
    !mal.length,
    `semilla ${s}: en el pueblo que tiene todo, ninguna regla recibe el aviso de que falta un lugar (${n} reglas)${ej(mal)}`
  );
  J.ve(
    !no.length,
    `semilla ${s}: y cerrarlo, pagarle, cobrarle o cambiarle la técnica a cada lugar se sigue aceptando (${DEL.length * 5} reglas)${ej(no)}`
  );
}

// 3 · una cosa que se llama igual que un lugar no es ese lugar
{
  const mal = [];
  for (const [k, cosa] of [
    ['telefonia', 'tele'],
    ['ropa', 'ropa']
  ]) {
    const r = { v: 'tiene', c: cosa, a: ['hogares'], x: 80 },
      z = M.revisa(nace([k]), r),
      z0 = M.revisa(W0, r);
    if (j(z) !== j(z0)) mal.push(`sin ${k}, ${j(r)} → ${j(z)} (con todo, ${j(z0)})`);
  }
  J.ve(
    !mal.length,
    `semilla ${s}: «casi todos tienen tele» o «tienen ropa» no nombran a un lugar: contestan lo mismo aunque falte el lugar que se llama así${ej(mal)}`
  );
}

// 4 · una regla que es del súper sin nombrarlo
{
  const W = nace(['super']),
    r = { v: 'oferta', g: [12, 13], x: 30 },
    z = M.revisa(W, r);
  J.ve(loDice(z), `semilla ${s}: una oferta del súper, en un pueblo sin súper, avisa que no hay súper (contesta ${j(z)})`);
  J.ve(typeof M.revisa(W0, r) === 'object', `semilla ${s}: y donde hay súper, la oferta se acepta`);
}

// 5 · varios a la vez, 400 personas, y con el pueblo ya andando
for (const [t, sin, gente, dias] of [
  ['sin taller, súper, inmobiliaria ni electro, a los 40 días', ['taller', 'super', 'inmobiliaria', 'electro'], 0, 40],
  ['400 personas sin taller, seguros ni súper', ['taller', 'seguros', 'super'], 400, 0],
  ['sin ninguno de los 25', Object.keys(PAPEL), 0, 0]
]) {
  const W = nace(sin, gente, dias),
    B = nace([], gente, dias),
    calla = [],
    otras = [],
    cam = [];
  let n = 0;
  for (const k of Object.keys(PAPEL)) {
    const f = PAPEL[k];
    if (sin.includes(k)) {
      for (const r of [...con(f), ...mezcla(f)]) {
        n++;
        const z = M.revisa(W, r);
        if (!loDice(z)) calla.push(`${j(r)} → ${j(z)}`);
      }
    } else
      for (const r of con(f)) {
        const z = M.revisa(W, r),
          z0 = M.revisa(B, r);
        if (j(z) !== j(z0)) otras.push(`${j(r)} → ${j(z)} (con todo, ${j(z0)})`);
      }
  }
  for (const r of SINL) {
    const z = M.revisa(W, r),
      z0 = M.revisa(B, r);
    if (j(z) !== j(z0)) cam.push(`${j(r)} → ${j(z)} (con todo, ${j(z0)})`);
  }
  J.ve(
    !calla.length && !otras.length && !cam.length,
    `semilla ${s}, ${t}: avisa por cada lugar que falta, también los del Estado (${n} reglas), y lo demás contesta lo mismo que en el pueblo con todo${ej([...calla, ...otras, ...cam])}`
  );
}

// control: la prueba puede fallar
// El motor sabe que un lugar falta por dos caminos (la ficha del pueblo y la marca en la cuenta del lugar). Con uno solo borrado tiene que seguir avisando; con los dos, calla, y eso es lo que esta prueba cuenta como falla
{
  const callan = (W, f) => [...con(f), ...mezcla(f)].filter(r => !loDice(M.revisa(W, r))).length,
    olvida = (W, k, ficha, marca) => {
      if (ficha) W.lug = { ...W.lug, sin: W.lug.sin.filter(q => q !== k) };
      if (marca && W.a[PAPEL[k]]) delete W.a[PAPEL[k]].nunca;
      return W;
    },
    N = con('x').length + 3;
  const a = callan(olvida(nace(['taller']), 'taller', 1, 0), PAPEL.taller),
    b = callan(olvida(nace(['taller']), 'taller', 0, 1), PAPEL.taller),
    d = callan(olvida(nace(['taller']), 'taller', 1, 1), PAPEL.taller),
    e = callan(olvida(nace(['escuela']), 'escuela', 1, 1), PAPEL.escuela);
  J.ve(
    a === 0 && b === 0,
    `semilla ${s}: si el pueblo guardado perdió una de las dos señas de que no hay taller, igual avisa (callan ${a} y ${b} de ${N} reglas)`
  );
  J.ve(
    d === N && e === N,
    `(control) si el motor dejara de saber que no hay taller, o que no hay escuela, la prueba lo vería: callarían ${d} y ${e} de ${N} reglas`
  );
}
J.fin();

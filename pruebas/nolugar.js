/* Economía Espejo · una ley sobre un lugar que en este pueblo no existe no se acepta en silencio: `M.revisa(W, regla)` avisa que en este pueblo no hay tal lugar.
   Lo que tiene que cumplir: cualquier regla que nombre un lugar que el pueblo no tiene devuelve un motivo que lo dice; las mismas reglas, donde el lugar sí está, se aceptan;
   y las reglas que no nombran ningún lugar contestan lo mismo que en el pueblo que tiene todo.
   Uso: node pruebas/nolugar.js [semilla] [--todo]        con --todo, cada regla que falla, entera
        node pruebas/nolugar.js 7 --ver taller             qué contesta cada regla en el pueblo sin ese lugar (para repetir un problema)
        node pruebas/nolugar.js 7 --vuelca                 lo que contesta cada regla en el pueblo que tiene todo, para comparar con otra versión del motor (diff) */
'use strict';
const vm = require('vm'),
  { abre, juez } = require('./carga.js'),
  prueba = juez('Leyes sobre lugares que no hay'),
  ARG = process.argv.slice(2),
  semilla = +(ARG.find(x => /^\d+$/.test(x)) || 7),
  TODO = ARG.includes('--todo'),
  VER = ARG.includes('--ver') ? ARG[ARG.indexOf('--ver') + 1] : null;
const { M: motor, c: contexto } = abre(semilla),
  PAPEL = vm.runInContext('PAPEL', contexto),
  [epoca] = motor.arranque(new Date(2026, 11, 24, 12));
motor.ponFecha(epoca);
const nace = (sin, gente, dias = 0) => {
    const W = motor.creaPueblo(semilla, true, 'pais', { ...(sin && sin.length ? { sin } : {}), ...(gente ? { gente } : {}) });
    for (let i = 0; i < dias; i++) {
      motor.pasaUnDia(W);
      W.ev = [];
    }
    return W;
  },
  todaLaSemana = [0, 1, 2, 3, 4, 5, 6];
// reglas que nombran a un lugar, en cada sitio donde una regla puede nombrar a alguien
const con = lugar => [
  { v: 'cierra', a: [lugar], d: todaLaSemana },
  { v: 'cierra', a: lugar, d: [0] },
  { v: 'pago', de: ['gob'], a: [lugar], u: '$', x: 5e6, n: 'mes' },
  { v: 'pago', de: [lugar], a: ['hogares'], u: '$', x: 5e4, n: 'mes' },
  { v: 'pago', de: lugar, a: ['gob'], u: '%', x: 5, m: 'ventas', s: 'paga' },
  { v: 'deuda', a: [lugar], x: 50 },
  { v: 'tecnica', a: [lugar], c: 'rinde', x: 50, queda: 1 },
  { v: 'capacidad', a: [lugar], x: 50 },
  { v: 'jornada', a: [lugar], x: 80 },
  { v: 'sueldo', a: [lugar], c: 'piso', x: 900000 },
  { v: 'empleo', a: [lugar], c: 'nodespide' },
  { v: 'empleo', a: [lugar], c: 'suma', x: 2 },
  { v: 'precio', a: [lugar], c: 'congela' },
  { v: 'precio', a: [lugar], c: 'cambia', x: -10 },
  { v: 'pierde', a: [lugar], g: ['todos'], x: 50 },
  { v: 'tope', a: [lugar], c: 'tierras', x: 1, pc: 50, para: 'gob' },
  { v: 'prod', g: ['todos'], c: 'impuesto', x: 10, a: [lugar] },
  { v: 'tiene', c: 'celular', a: [lugar], x: 50 }
];
// las mismas, pero junto a alguien que sí está
const mezcla = lugar => [
  { v: 'cierra', a: ['bn', lugar], d: [0] },
  { v: 'pago', de: ['hogares'], a: ['gob', lugar], u: '$', x: 1000, n: 'mes' },
  { v: 'pago', de: ['gob', lugar], a: ['hogares'], u: '$', x: 1000, n: 'mes' }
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
  { v: 'cierra', a: ['empresas'], d: todaLaSemana },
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
  ejemplos = lista =>
    lista.length
      ? ' · ' + (TODO ? lista : lista.slice(0, 3)).join(' · ') + (!TODO && lista.length > 3 ? ` · y ${lista.length - 3} más` : '')
      : '';
const entero = nace(),
  DEL = Object.keys(PAPEL).filter(k => entero.a[PAPEL[k]]),
  EST = Object.keys(PAPEL).filter(k => !entero.a[PAPEL[k]]); // DEL: los que tienen cuenta propia; EST: los lugares del Estado

if (ARG.includes('--vuelca')) {
  for (const [momento, W] of [
    ['comienzo', entero],
    ['a los 40 días', nace([], 0, 40)],
    ['400 personas', nace([], 400)]
  ])
    for (const papel of Object.keys(PAPEL))
      for (const regla of [
        ...con(PAPEL[papel]),
        ...mezcla(PAPEL[papel]),
        ...(papel === 'super' ? SINL : []),
        { v: 'oferta', g: [12, 13], x: 30 }
      ])
        console.log(`${momento} · ${j(regla)} → ${j(motor.revisa(W, regla))}`);
  process.exit(0);
}
if (VER) {
  const W = nace([VER]),
    lugar = PAPEL[VER];
  for (const regla of [...con(lugar), ...mezcla(lugar), ...SINL])
    console.log(`${j(regla)}\n      sin ${VER}: ${j(motor.revisa(W, regla))}\n      con todo: ${j(motor.revisa(entero, regla))}`);
  process.exit(0);
}

// 1 · cada papel por separado: el pueblo sin ese lugar
const calla = { DEL: [], EST: [] },
  nombre = [],
  otras = [],
  sigue = [],
  cambia = [];
let conLugar = 0,
  deOtro = 0,
  sinNombrar = 0;
for (const papel of Object.keys(PAPEL)) {
  const lugar = PAPEL[papel],
    W = nace([papel]),
    grupo = DEL.includes(papel) ? 'DEL' : 'EST';
  for (const regla of [...con(lugar), ...mezcla(lugar)]) {
    conLugar++;
    const z = motor.revisa(W, regla);
    if (!loDice(z)) calla[grupo].push(`sin ${papel}, ${j(regla)} → ${j(z)}`);
    else if (!(entero.a[lugar] ? z.includes(String(entero.a[lugar].n).toLowerCase()) : z.includes(papel)))
      nombre.push(`sin ${papel}: «${z}»`);
  }
  const otro = PAPEL[DEL.find(q => q !== papel)];
  for (const regla of con(otro)) {
    deOtro++;
    const z = motor.revisa(W, regla),
      esperado = motor.revisa(entero, regla);
    if (j(z) !== j(esperado)) otras.push(`sin ${papel}, ${j(regla)} → ${j(z)} (con todo, ${j(esperado)})`);
  } /* nombrar a otro lugar, que sí está, da lo de siempre */
  for (const regla of SINL) {
    sinNombrar++;
    const z = motor.revisa(W, regla),
      esperado = motor.revisa(entero, regla);
    if (j(z) !== j(esperado)) cambia.push(`sin ${papel}, ${j(regla)} → ${j(z)} (con todo, ${j(esperado)})`);
  }
}
prueba.ve(
  !calla.DEL.length,
  `semilla ${semilla}: una regla que nombra una empresa que el pueblo no tiene avisa que ahí no la hay (${DEL.length} lugares, ${DEL.length * (con('x').length + 3)} reglas)${ejemplos(calla.DEL)}`
);
prueba.ve(
  !calla.EST.length,
  `semilla ${semilla}: una regla que nombra un lugar del Estado que el pueblo no tiene (${EST.join(', ')}) avisa que ahí no lo hay (${calla.EST.length} de ${EST.length * (con('x').length + 3)} no lo dicen)${ejemplos(calla.EST)}`
);
prueba.ve(!nombre.length, `semilla ${semilla}: el aviso nombra al lugar que falta${ejemplos(nombre)}`);
prueba.ve(
  !otras.length,
  `semilla ${semilla}: en ese mismo pueblo, las reglas sobre otro lugar que sí está contestan lo mismo que en el pueblo con todo (${deOtro} reglas)${ejemplos(otras)}`
);
prueba.ve(
  !cambia.length,
  `semilla ${semilla}: las reglas que no nombran ningún lugar contestan lo mismo que en el pueblo con todo (${sinNombrar} reglas en ${Object.keys(PAPEL).length} pueblos)${ejemplos(cambia)}`
);

// 2 · el pueblo que tiene todo: nombrar un lugar no es motivo de rechazo
{
  const mal = [],
    rechazadas = [];
  let cantidad = 0;
  for (const papel of DEL) {
    const lugar = PAPEL[papel];
    for (const regla of [...con(lugar), ...mezcla(lugar)]) {
      cantidad++;
      const z = motor.revisa(entero, regla);
      if (loDice(z)) mal.push(`${j(regla)} → ${j(z)}`);
    }
    for (const regla of [
      { v: 'cierra', a: [lugar], d: todaLaSemana },
      { v: 'pago', de: ['gob'], a: [lugar], u: '$', x: 5e6, n: 'mes' },
      { v: 'pago', de: [lugar], a: ['hogares'], u: '$', x: 5e4, n: 'mes' },
      { v: 'tecnica', a: [lugar], c: 'rinde', x: 50, queda: 1 },
      { v: 'cierra', a: ['bn', lugar], d: [0] }
    ]) {
      const z = motor.revisa(entero, regla);
      if (typeof z === 'string') rechazadas.push(`${j(regla)} → ${j(z)}`);
    }
  }
  prueba.ve(
    !mal.length,
    `semilla ${semilla}: en el pueblo que tiene todo, ninguna regla recibe el aviso de que falta un lugar (${cantidad} reglas)${ejemplos(mal)}`
  );
  prueba.ve(
    !rechazadas.length,
    `semilla ${semilla}: y cerrarlo, pagarle, cobrarle o cambiarle la técnica a cada lugar se sigue aceptando (${DEL.length * 5} reglas)${ejemplos(rechazadas)}`
  );
}

// 3 · una cosa que se llama igual que un lugar no es ese lugar
{
  const mal = [];
  for (const [papel, cosa] of [
    ['telefonia', 'tele'],
    ['ropa', 'ropa']
  ]) {
    const regla = { v: 'tiene', c: cosa, a: ['hogares'], x: 80 },
      z = motor.revisa(nace([papel]), regla),
      esperado = motor.revisa(entero, regla);
    if (j(z) !== j(esperado)) mal.push(`sin ${papel}, ${j(regla)} → ${j(z)} (con todo, ${j(esperado)})`);
  }
  prueba.ve(
    !mal.length,
    `semilla ${semilla}: «casi todos tienen tele» o «tienen ropa» no nombran a un lugar: contestan lo mismo aunque falte el lugar que se llama así${ejemplos(mal)}`
  );
}

// 4 · una regla que es del súper sin nombrarlo
{
  const W = nace(['super']),
    regla = { v: 'oferta', g: [12, 13], x: 30 },
    z = motor.revisa(W, regla);
  prueba.ve(loDice(z), `semilla ${semilla}: una oferta del súper, en un pueblo sin súper, avisa que no hay súper (contesta ${j(z)})`);
  prueba.ve(typeof motor.revisa(entero, regla) === 'object', `semilla ${semilla}: y donde hay súper, la oferta se acepta`);
}

// 5 · varios a la vez, 400 personas, y con el pueblo ya andando
for (const [titulo, sin, gente, dias] of [
  ['sin taller, súper, inmobiliaria ni electro, a los 40 días', ['taller', 'super', 'inmobiliaria', 'electro'], 0, 40],
  ['400 personas sin taller, seguros ni súper', ['taller', 'seguros', 'super'], 400, 0],
  ['sin ninguno de los 25', Object.keys(PAPEL), 0, 0]
]) {
  const W = nace(sin, gente, dias),
    B = nace([], gente, dias),
    calla = [],
    otras = [],
    cam = [];
  let cantidad = 0;
  for (const papel of Object.keys(PAPEL)) {
    const lugar = PAPEL[papel];
    if (sin.includes(papel)) {
      for (const regla of [...con(lugar), ...mezcla(lugar)]) {
        cantidad++;
        const z = motor.revisa(W, regla);
        if (!loDice(z)) calla.push(`${j(regla)} → ${j(z)}`);
      }
    } else
      for (const regla of con(lugar)) {
        const z = motor.revisa(W, regla),
          esperado = motor.revisa(B, regla);
        if (j(z) !== j(esperado)) otras.push(`${j(regla)} → ${j(z)} (con todo, ${j(esperado)})`);
      }
  }
  for (const regla of SINL) {
    const z = motor.revisa(W, regla),
      esperado = motor.revisa(B, regla);
    if (j(z) !== j(esperado)) cam.push(`${j(regla)} → ${j(z)} (con todo, ${j(esperado)})`);
  }
  prueba.ve(
    !calla.length && !otras.length && !cam.length,
    `semilla ${semilla}, ${titulo}: avisa por cada lugar que falta, también los del Estado (${cantidad} reglas), y lo demás contesta lo mismo que en el pueblo con todo${ejemplos([...calla, ...otras, ...cam])}`
  );
}

// control: la prueba puede fallar
// El motor sabe que un lugar falta por dos caminos (la ficha del pueblo y la marca en la cuenta del lugar). Con uno solo borrado tiene que seguir avisando; con los dos, calla, y eso es lo que esta prueba cuenta como falla
{
  const callan = (W, lugar) => [...con(lugar), ...mezcla(lugar)].filter(r => !loDice(motor.revisa(W, r))).length,
    olvida = (W, papel, ficha, marca) => {
      if (ficha) W.lug = { ...W.lug, sin: W.lug.sin.filter(q => q !== papel) };
      if (marca && W.a[PAPEL[papel]]) delete W.a[PAPEL[papel]].nunca;
      return W;
    },
    todas = con('x').length + 3;
  const sinFicha = callan(olvida(nace(['taller']), 'taller', 1, 0), PAPEL.taller),
    sinMarca = callan(olvida(nace(['taller']), 'taller', 0, 1), PAPEL.taller),
    sinNinguna = callan(olvida(nace(['taller']), 'taller', 1, 1), PAPEL.taller),
    sinEscuela = callan(olvida(nace(['escuela']), 'escuela', 1, 1), PAPEL.escuela);
  prueba.ve(
    sinFicha === 0 && sinMarca === 0,
    `semilla ${semilla}: si el pueblo guardado perdió una de las dos señas de que no hay taller, igual avisa (callan ${sinFicha} y ${sinMarca} de ${todas} reglas)`
  );
  prueba.ve(
    sinNinguna === todas && sinEscuela === todas,
    `(control) si el motor dejara de saber que no hay taller, o que no hay escuela, la prueba lo vería: callarían ${sinNinguna} y ${sinEscuela} de ${todas} reglas`
  );
}
prueba.fin();

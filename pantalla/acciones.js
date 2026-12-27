/* Economía Espejo · acciones: qué se le puede hacer a cada cosa del mapa.
   ACTS(id) devuelve una lista de { id, g: grupo, l: nombre, h: explicación, f: campos, go(valores), no: por qué puede fallar, m: aparece en el menú del mapa } */
const tipo = id => {
  if (/^auto_/.test(id)) {
    const a = A.a[id.slice(5)];
    return a && a.dur && a.dur.auto && a.np ? 'auto' : '';
  }
  if (/^p\d+$/.test(id)) return 'persona';
  if (/^vaca/.test(id)) return 'vaca';
  if (/^lote/.test(id)) return 'lote';
  if (['plaza', 'calle', 'cong', 'esc', 'hosp', 'comi', 'censo', 'aero', 'puerto', 'inst', 'bolsa'].includes(id)) return id;
  const a = A.a[id];
  if (!a) return '';
  if (a.k !== 'hogar') return a.k;
  return a.obr ? 'obra' : a.lot === 3 ? '' : a.lot === 1 ? 'terreno' : a.lot === 2 ? 'finde' : a.np ? 'hogar' : 'vacia';
};
const persona = id => A.p.find(p => p.id === +id.slice(1)),
  loteDe = id => (/^vaca/.test(id) ? +id.slice(4).split('_')[0] : +id.slice(4)),
  rodeoDe = k => (k < 8 ? 'estan' : 'coop');
const U = x => x / M.PESO; // de pesos a unidades del motor
// campos de formulario
const fNum = (k, l, v, a, b, s = 1) => ({ k, l, t: 'num', v, a, b, s }),
  fPes = (k, l, v, s = 1e5) => ({ k, l, t: '$', v, a: s, b: 1e11, s }),
  fSel = (k, l, o, v) => ({ k, l, t: 'sel', o, v });
const oHog = (no, f = () => true) =>
    M.live(A)
      .filter(h => h !== no && f(h))
      .map(h => [h, A.a[h].n])
      .sort((x, y) => x[1].localeCompare(y[1])),
  oEmp = no =>
    [...M.firmas(A), ...M.BANKS, 'gob', 'bc']
      .filter(e => e !== no && !A.a[e].shut && !(e === 'bc' && A.border !== 'pais'))
      .map(e => [e, e === 'gob' ? 'Estado' : A.a[e].n])
      .sort((x, y) => x[1].localeCompare(y[1]));
const oQuien = () => [['', 'Todo el pueblo'], ...Object.entries(M.GROUPS).map(([k, g]) => [k, g[0]])],
  oDieta = () => Object.entries(M.DIETS).map(([k, x]) => [k, x[0]]),
  oOficio = () =>
    Object.keys(A.tra || {})
      .sort()
      .map(k => [k, k]),
  oGente = l => l.map(p => ['p' + p.id, p.fijo ? who(p) : `${who(p)}, ${p.age}`]);

const fPag = () =>
  fSel(
    'pc',
    'Cuánto se les paga a los dueños',
    [
      ['0', 'Nada'],
      ['50', 'La mitad de lo que vale'],
      ['100', 'Todo lo que vale']
    ],
    '0'
  );
const fComo = () =>
  fSel(
    'c',
    'Con qué plata',
    [
      ['', 'La propia'],
      ['cred', 'Un crédito del banco']
    ],
    ''
  );
function credito(add, id) {
  // pedirle al banco o pagarle
  const a = A.a[id];
  if (a.k === 'banco' || id === 'h19') return;
  const g = a.k === 'hogar' ? 'Plata' : 'Capital',
    d = M.debe(a);
  add(
    g,
    'credito',
    'Pedir un crédito',
    `Presta el ${A.a[a.bank].n}, según lo que gana y lo que ya debe. Se devuelve por mes, con intereses.`,
    [fPes('x', 'Pesos', a.k === 'hogar' ? 1e6 : 1e7)],
    v => M.presta(A, id, U(v.x)) > 0,
    { no: 'El banco no le presta más.' }
  );
  if (d > 1)
    add(
      g,
      'paga',
      'Pagar lo que debe',
      `Hoy debe $ ${N$(d)}.`,
      [fPes('x', 'Pesos', Math.max(1e5, Math.round((d * M.PESO) / 1e5) * 1e5))],
      v => M.cancela(A, id, U(v.x)) > 0,
      { no: 'No tiene plata en el banco.' }
    );
}
function duenio(add, id) {
  // de quién es la empresa y quién pone plata
  const O = A.own[id],
    w = A.pro.wk[id];
  if (A.pro.reg === 'priv') {
    if (w)
      add(
        'Propiedad',
        'libera',
        'Que las partes se puedan vender',
        'Quienes trabajan hoy se quedan con su parte aunque dejen el empleo.',
        0,
        () => M.freeCrew(A, id)
      );
  }
  if (A.a[id].k === 'empresa')
    add(
      'Capital',
      'amplia',
      'Invertir para producir más',
      'Compra máquinas, hace obras y toma a una persona. Se hace hasta donde alcance la plata o preste el banco.',
      [fPes('x', 'Pesos', 1e7), fComo()],
      v => M.amplia(A, id, U(v.x), v.c) > 0,
      { m: 1, no: 'No tiene esa plata ni un banco que se la preste.' }
    );
  credito(add, id);
  const e = A.a[id].k === 'empresa',
    c = A.a[id].cri || M.RIGE;
  if (e) {
    add(
      'Capital',
      'destino',
      'Qué hacer con lo que gana',
      'Por un tiempo lo decidís vos. Después vuelve a decidirlo quien preside.',
      [
        fSel('p', 'Qué', [
          ['invertir', 'Ponerlo en máquinas'],
          ['caja', 'Guardarlo'],
          ['normal', 'Repartirlo entre los dueños']
        ]),
        fNum('n', 'Meses', 12, 1, 60)
      ],
      v => M.encamina(A, id, v.p, v.n)
    );
    add(
      'Capital',
      'reparte',
      'Repartir plata entre los dueños',
      'Ahora, de lo que tiene en caja.',
      [fPes('x', 'Pesos', 1e6)],
      v => M.reparte(A, id, U(v.x)) > 0,
      { no: 'No tiene plata para repartir.' }
    );
    const ter = M.lots(A);
    if (ter.length && A.pro.reg === 'priv')
      add(
        'Capital',
        'levanta',
        'Construir una casa para alquilar',
        `Cuesta cerca de $ ${N$(M.cost(A))}, en 14 cuotas.`,
        0,
        () => M.startHome(A, ter[0], id),
        { no: 'No tiene para el terreno y las primeras cuotas.' }
      );
  }
  if (M.tomaGente(id)) {
    add(
      'Personal',
      'cuando',
      'Cuándo tomar y despedir gente',
      'Es su criterio de acá en más. 100% es trabajar al tope de lo que puede hacer.',
      [
        fNum('u', 'Toma si trabaja a más del, %', c.toma ? c.toma.uso : 102, 20, 200),
        fNum('m', 'durante, en meses', c.toma ? c.toma.meses : 2, 1, 24),
        fNum('v', 'Despide si trabaja a menos del, %. Con 0, nunca', c.echa ? c.echa.uso : 0, 0, 100),
        fNum('k', 'durante, en meses', c.echa ? c.echa.meses : 3, 1, 24)
      ],
      v =>
        M.decide(A, id, { planta: { toma: { uso: v.u, meses: v.m }, despide: v.v ? { uso: v.v, meses: v.k } : 'nunca' } }, true).length > 0,
      { no: 'Nadie dirige este lugar hoy.' }
    );
    if (A.a[id].cri)
      add('Personal', 'sincri', 'Volver a la regla de siempre para la gente', 'Olvida el criterio que tenía.', 0, () => M.olvida(A, id));
  }
  if (A.a[id].k === 'banco') {
    const cl = [...M.live(A), ...M.firmas(A)].filter(q => A.a[q].bank === id && !A.a[q].shut && q !== 'h19'),
      oC = l => l.map(q => [q, A.a[q].n]).sort((x, y) => x[1].localeCompare(y[1])),
      dd0 = cl.filter(q => M.debe(A.a[q]) > 5);
    add(
      'Capital',
      'leda',
      'Prestarle a alguien',
      'A un cliente suyo, hasta donde sus reglas y lo que gana ese cliente lo permitan.',
      [fSel('q', 'A quién', oC(cl)), fPes('x', 'Pesos', 1e6)],
      v => M.presta(A, v.q, U(v.x)) > 0,
      { no: 'No le puede prestar más.' }
    );
    if (dd0.length)
      add(
        'Capital',
        'perdona',
        'Perdonar una deuda',
        'La pérdida es del banco.',
        [fSel('q', 'A quién', oC(dd0)), fPes('x', 'Pesos', 1e6)],
        v => M.perdona(A, v.q, U(v.x)) > 0
      );
  }
  if (e)
    add(
      'Capital',
      'finan',
      'Financiar una investigación',
      'Le da plata al instituto para un tema que le sirve.',
      [
        fPes('x', 'Pesos', 5e6),
        fSel('k', 'Tema', [
          ['', 'Lo que vaya apareciendo'],
          ...Object.entries(M.AVA)
            .filter(([k]) => A.sci.av[k] === undefined)
            .map(([k, x]) => [k, x[0]])
        ])
      ],
      v => M.sponsor(A, id, U(v.x), v.k),
      { no: 'No tiene plata para eso.' }
    );
}

const MANDA = {
  luz: 'gob',
  agua: 'gob',
  gas: 'gob',
  esc: 'gob',
  hosp: 'gob',
  comi: 'gob',
  inst: 'gob',
  calle: 'gob',
  puerto: 'gob',
  aero: 'gob',
  censo: 'gob',
  bn: 'bc',
  bs: 'bc'
}; // quién toma las decisiones que no son propias
// En qué orden se le cuentan a la IA (agentes/hacer.js)
const ORDEN = [
  'Familia',
  'Salud',
  'Trabajo',
  'Casa',
  'Auto y seguros',
  'Plata',
  'Alimentación',
  'Consumo',
  'Viajes',
  'Comunidad',
  'Animales',
  'Tierra',
  'Personal',
  'Precios',
  'Capital',
  'Corrida',
  'Bancos',
  'Dólar',
  'Propiedad',
  'Tarifas y precios',
  'Obra',
  'Empleo público',
  'Barrio',
  'Comercio exterior',
  'Población',
  'A un grupo',
  'Comportamientos masivos',
  'Punto de partida',
  'Percances',
  'Clima'
];
const lug = g => ORDEN.indexOf(g) + 1 || 99,
  ACTS = id =>
    actos(id)
      .map((a, i) => [a, i])
      .sort((x, y) => lug(x[0].g) - lug(y[0].g) || x[1] - y[1])
      .map(x => x[0]);
function actos(id) {
  const L = [],
    add = (g, i, l, h, f, go, o = {}) => L.push({ g, id: i, l, h, f: f || [], go, ...o }),
    t = tipo(id),
    a = A.a[id],
    life = (k, q, v) => M.life(A, k, q, v),
    pais = A.border === 'pais';
  const clima = (k, l, h, lote) => add('Clima', k, l, h, 0, () => M.weather(A, k, lote), { m: 1 });
  const viaje = (h, ids) =>
    add(
      'Viajes',
      'viaje',
      'Irse de vacaciones',
      'Gasta en dólares y mientras tanto no trabaja ni compra acá.',
      [
        { k: 'i', l: 'Sale', t: 'date', v: iso(A.day + 7), a: iso(A.day + 1) },
        { k: 'o', l: 'Vuelve', t: 'date', v: iso(A.day + 21), a: iso(A.day + 2) },
        fSel(
          'v',
          'En qué viaja',
          Object.entries(M.VIA)
            .filter(([k]) => k !== 'auto' || M.runs(A.a[h]))
            .map(([k, x]) => [k, x[0]]),
          'avion'
        )
      ],
      v => M.plan(A, h, ids, M.dayOf(v.i), M.dayOf(v.o), v.v),
      { no: 'Revisá las fechas: tiene que volver después de salir.' }
    );

  if (t === 'auto') {
    const h = id.slice(5);
    return actos(h).filter(x => x.g === 'Auto y seguros');
  }
  if (t === 'persona') {
    const p = persona(id),
      h = p && p.h,
      H = p && A.a[h];
    if (!p) return L;
    const ad = p.age >= 18,
      cura = p.job === 'igl' || p.fijo;
    const noD = p.job && M.sinDespido(A, p.job);
    if (p.job && !cura)
      add('Trabajo', 'despide', 'Que lo despidan', 'Pierde el empleo y sale a buscar otro.', 0, () => !noD && life('despide', id), {
        m: 1,
        no: noD ? 'Una ley prohíbe despedir en ese lugar.' : 'No se lo puede despedir.'
      });
    if (p.job && M.suelto(p))
      add('Trabajo', 'renuncia', 'Renunciar', 'Deja su puesto y busca otro. El lugar decide si lo reemplaza.', 0, () => M.renuncia(A, p));
    if (!p.job && ad && M.suelto(p))
      add(
        'Trabajo',
        'busca',
        p.t === 'activo' ? 'Dejar de buscar trabajo' : 'Salir a buscar trabajo',
        p.t === 'activo' ? 'Se queda en la casa. La familia vive con lo que entre.' : 'Manda currículums y acepta lo que le convenga.',
        0,
        () => M.buscar(A, p, p.t !== 'activo'),
        { m: 1 }
      );
    if (p.w && M.jefeDe(A, p)) {
      const j = M.jefeDe(A, p);
      add(
        'Trabajo',
        'aumento',
        'Pedir un aumento',
        `Se lo pide a ${who(j)}, que puede decirle que no.`,
        [fNum('n', 'Cuánto pide, en %', 10, 1, 30)],
        v => {
          const r = M.pideAumento(A, p, v.n);
          z.no = r ? `${r.j.n} le dijo que no: ${r.q}.` : 'No tiene a quién pedírselo.';
          return !!(r && r.x);
        },
        { m: 1 }
      );
      const z = L.at(-1);
    }
    if (ad && !cura)
      add(
        'Trabajo',
        'trabajo',
        p.job ? 'Pasar a otro trabajo' : 'Darle un trabajo',
        'Cobra lo que se paga en ese lugar.',
        [fSel('e', 'Dónde', oEmp(p.job))],
        v => M.assign(A, p, v.e),
        { m: 1, no: 'Ese lugar no lo puede tomar.' }
      );
    if (ad && (p.t === 'activo' || p.t === 'inactivo') && !cura)
      add('Trabajo', 'jubila', 'Que se jubile', 'Deja su puesto y el empleador busca reemplazo.', 0, () => life('jubila', id), { m: 1 });
    if (p.job && !cura)
      add('Trabajo', 'accidente', 'Accidente de trabajo', 'Cobra una indemnización y no trabaja por un tiempo.', 0, () =>
        life('accidente', id)
      );
    if (!p.sick)
      add(
        'Salud',
        'enfermo',
        'Que se enferme',
        'No trabaja ni estudia, y el hogar gasta en remedios.',
        [fNum('n', 'Meses', 2, 1, 24)],
        v => life('enfermo', id, v.n),
        { m: 1 }
      );
    else
      add(
        'Salud',
        'sana',
        'Que se cure',
        'Vuelve a lo suyo mañana.',
        0,
        () => {
          p.sick = 0;
          delete p.tx;
          return true;
        },
        { m: 1 }
      );
    if (!p.tx)
      add(
        'Salud',
        'trata',
        'Que necesite tratamiento',
        'Turnos semanales: gratis en el hospital, pagos en la clínica. Sin turno no mejora.',
        [fNum('n', 'Semanas', 8, 1, 40)],
        v => life('trata', id, v.n)
      );
    if (!p.fijo)
      add(
        'Salud',
        'muerte',
        'Que muera',
        'Deja su puesto y, si era la última persona adulta de la casa, una herencia.',
        0,
        () => life('muerte', id),
        { m: 1, d: 1 }
      );
    if (ad && p.age < 50 && !p.fijo)
      add('Familia', 'hijo', 'Que tenga un hijo', 'Una boca más, tres meses de licencia y más gasto. A los 18 busca trabajo.', 0, () =>
        life('hijo', h)
      );
    if (ad && !cura)
      add('Familia', 'seva', 'Que se vaya del pueblo', 'Se lleva sus ahorros.', 0, () => life('seva', id), {
        d: 1,
        no: 'No se va: tiene empresa, tierra o casas para alquilar, o es menor.'
      });
    viaje(h, [p.id]);
    if (ad && !cura && M.lotesLibres(A).length)
      add(
        'Plata',
        'negocio',
        'Abrir un negocio en el barrio',
        'Su casa pone la plata para los dos primeros meses, ocupa un local libre y sale a buscar gente. Queda como dueña.',
        [
          fSel(
            'r',
            'De qué',
            M.PROPIO.map(r => [r, M.BARRIAL[r]])
          )
        ],
        v => !!M.abreNegocio(A, h, v.r),
        { m: 1, no: 'No le alcanza la plata para abrirlo.' }
      );
    add('Plata', 'loto', 'Que gane el loto', 'El premio viene de afuera.', [fPes('x', 'Premio en pesos', 3e8, 1e6)], v =>
      life('loto', id, U(v.x))
    );
    if (!p.fijo)
      add(
        'Alimentación',
        'dieta',
        'Cambiar su alimentación',
        'Vegetariana, saludable o solo con productos de acá. Cambia qué compra, y con eso qué produce el campo y qué se importa.',
        [fSel('d', 'Alimentación', oDieta(), 'veg')],
        v => life('canasta', id, v.d)
      );
    add('Alimentación', 'canasta', 'Editar su canasta', 'Producto por producto, cuánto consume.', 0, null, { ir: 'canasta' });
    return L;
  }
  if (t === 'gob') {
    if (M.hogares(A).some(h => A.a[h].sin))
      add(
        'Barrio',
        'urba',
        'Urbanizar la villa',
        'Un año de obras que paga el Estado: luz, agua, gas, cloacas, calles y la escritura para quien vive ahí.',
        0,
        () => M.urbaniza(A),
        { m: 1, no: 'La obra ya está en marcha.' }
      );
    if (A.bar.k < 3 && !A.bar.ob)
      add(
        'Barrio',
        'loteo',
        'Abrir un barrio nuevo',
        `Cuatro terrenos sobre la ruta, con luz, agua, gas y cloacas. Se licita y cuesta cerca de $ ${N$(M.valeLoteo(A))}.`,
        0,
        () => M.loteo(A),
        { no: 'Hoy ninguna constructora puede hacerlo.' }
      );
    if (A.bar.cal === 1 && !A.bar.pav)
      add(
        'Barrio',
        'asfa',
        'Asfaltar la calle del barrio nuevo',
        `Se licita y cuesta cerca de $ ${N$(M.valeAsfalto(A))}.`,
        0,
        () => M.asfalta(A),
        { no: 'Hoy ninguna constructora puede hacerlo.' }
      );
  }
  if (id === 'inmo' && A.pro.reg === 'priv' && A.bar.k < 3 && !A.bar.ob)
    add(
      'Barrio',
      'socios',
      'Juntar socios y abrir un barrio',
      `Entre los que tengan plata compran tierra sobre la ruta y abren cuatro terrenos para vender. Cada parte sale cerca de $ ${N$(M.parteB(A))}.`,
      0,
      () => {
        const l = M.sociosB(A);
        return !!l && M.loteo(A, l);
      },
      { no: 'Hoy no hay quién ponga la plata.' }
    );
  if (t === 'hogar' && M.BARRIO.includes(id) && A.bar.cal === 1 && !A.bar.pav)
    add(
      'Barrio',
      'junta',
      'Juntarse con los vecinos para asfaltar',
      `Sale cerca de $ ${N$(M.valeAsfalto(A))} entre todos los que quieran poner, en doce cuotas.`,
      0,
      () => {
        const l = M.vecinos(A);
        return !!l && M.asfalta(A, l);
      },
      { no: 'Se juntaron, pero no llegan a pagarlo.' }
    );
  if (t === 'hogar') {
    const j = M.sinCasa(A)
        .filter(p => p.h === id)
        .sort((x, y) => y.age - x.age)[0],
      l = M.lots(A)[0];
    if (j && l)
      add(
        'Familia',
        'casita',
        `Hacerle una casa a ${j.n}`,
        `Compran un terreno y encargan una casa chica, en 14 cuotas. Si no alcanza, piden un crédito.`,
        0,
        () => M.casaHijo(A, id, j, l),
        { no: 'No llegan a pagarla y el banco no les presta.' }
      );
  }
  if (t === 'hogar') {
    const y = M.runs(a),
      auto = a.dur.auto;
    if (id !== 'h19' && id !== 'h41')
      add(
        'Comunidad',
        'comu',
        a.cat ? 'Salir de la comunidad católica' : 'Entrar a la comunidad católica',
        a.cat ? 'Deja de aportar y de recibir.' : 'Comparte y recibe según las reglas de la comunidad.',
        0,
        () => {
          M.community(A, id);
          return true;
        },
        { m: 1 }
      );
    const mt0 = M.conMeta(A, a),
      inv = M.firmas(A)
        .filter(f => !A.a[f].shut && A.own[f] && !A.pro.wk[f] && A.a[f].k === 'empresa')
        .map(f => [f, A.a[f].n])
        .sort((x, y) => x[1].localeCompare(y[1]));
    add(
      'Plata',
      'ahorra',
      'Ahorrar todos los meses',
      `Aparta esa plata antes de gastar. Primero come y paga las cuentas.${mt0 ? ` Hoy aparta $ ${N$(mt0.x)}.` : ''}`,
      [fPes('x', 'Pesos por mes', 1e5 * Math.max(1, Math.round((a.y * M.PESO * 0.1) / 1e5))), fNum('n', 'Meses', 12, 1, 60)],
      v => M.ahorra(A, id, U(v.x), v.n),
      { m: 1 }
    );
    if (mt0) add('Plata', 'noahorra', 'Dejar de apartar plata', 'Vuelve a gastar según su criterio.', 0, () => M.ahorra(A, id, 0));
    add(
      'Plata',
      'pasa',
      'Cambiar dónde guarda sus ahorros',
      'En el banco, en efectivo o en dólares.',
      [
        fPes('x', 'Pesos', 1e6),
        fSel('a', 'A dónde', [
          ['usd', 'Dólares'],
          ['cash', 'Efectivo en la casa'],
          ['ban', 'El banco']
        ])
      ],
      v => M.mudaPlata(A, id, U(v.x), v.a) > 0,
      { no: 'No tiene esa plata.' }
    );
    if (id !== 'h19' && A.pro.reg === 'priv' && inv.length)
      add(
        'Plata',
        'socio',
        'Invertir en una empresa',
        'Pone plata para que se amplíe y se queda con una parte. Después cobra lo que se reparta.',
        [fSel('f', 'Cuál', inv), fPes('x', 'Pesos', 5e6), fComo()],
        v => M.socio(A, id, v.f, U(v.x), v.c) > 0,
        { m: 1, no: 'No tiene esa plata ni un banco que se la preste.' }
      );
    credito(add, id);
    const g0 = Math.round(M.gastoDe(A, a)[0] * 100),
      co = Object.keys(A.bol.on).filter(f => M.listed(A, f)),
      mias = co.filter(f => A.own[f][id] > 0.0005),
      oF = l => l.map(f => [f, A.a[f].n]).sort((x, y) => x[1].localeCompare(y[1])),
      oL = A.land.o
        .map((o, k) => [k, `Lote ${k + 1}, de ${A.a[o] ? A.a[o].n : 'afuera'}`, o])
        .filter(x => x[2] !== id)
        .map(x => x.slice(0, 2));
    add(
      'Consumo',
      'gasto',
      'Con qué criterio gastan',
      'Vale para todos en la casa, hasta que lo cambien.',
      [
        fNum('g', 'De cada $100 que entran, gastan', g0, 30, 130),
        fNum('m', 'Si tienen guardado para menos de, en meses', 2, 0, 24),
        fNum('k', 'gastan', Math.max(30, g0 - 10), 30, 130)
      ],
      v => M.decide(A, id, { gasto: { de100: v.g, si: v.m ? [{ m: 'guardado', o: '<', x: v.m, de100: v.k }] : [] } }, true) && true
    );
    if (M.deLaCasa(A, id).some(p => p.cri))
      add('Consumo', 'sincri', 'Volver a la forma de gastar de siempre', 'Olvidan el criterio que tenían.', 0, () => M.olvida(A, id));
    if (id !== 'h19') {
      if (co.length && A.pro.reg === 'priv')
        add(
          'Plata',
          'acc',
          'Comprar acciones',
          'A quienes quieran vender. Pedir muchas las hace subir.',
          [fSel('f', 'De quién', oF(co)), fPes('x', 'Pesos', 1e6)],
          v => M.compraAcc(A, id, v.f, U(v.x)) > 0,
          { no: 'No tiene esa plata o nadie vende.' }
        );
      if (mias.length)
        add(
          'Plata',
          'vacc',
          'Vender acciones',
          'A quien las vea baratas. Ofrecer muchas las hace bajar.',
          [fSel('f', 'De quién', oF(mias)), fPes('x', 'Pesos', 1e6)],
          v => M.vendeAcc(A, id, v.f, U(v.x)) > 0,
          { no: 'Hoy nadie las quiere comprar.' }
        );
      if (A.pro.reg === 'priv' && oL.length)
        add(
          'Plata',
          'lote',
          'Comprar un lote de campo',
          `Vale $ ${N$(A.land.p)} y después cobra arriendo.`,
          [fSel('k', 'Cuál', oL)],
          v => M.buyPlot(A, +v.k, id),
          { no: 'No le alcanza la plata.' }
        );
      add(
        'Comunidad',
        'dona',
        'Donar a la parroquia',
        'Por única vez, de lo que tiene en el banco.',
        [fPes('x', 'Pesos', 1e5)],
        v => M.donar(A, id, U(v.x)) > 0,
        { no: 'No tiene plata en el banco.' }
      );
    }
    add(
      'Plata',
      'mano',
      'Que le dé plata a otro hogar',
      'Sale de sus ahorros.',
      [
        fSel('t', 'A quién', oHog(id)),
        fPes('x', 'Pesos', 1e6),
        fSel('p', 'Cómo', [
          ['1', 'Préstamo'],
          ['', 'Regalo']
        ])
      ],
      v => M.give(A, id, v.t, U(v.x), !!v.p) > 0,
      { no: 'No tiene esa plata en el banco.' }
    );
    if (M.lotesLibres(A).length)
      add(
        'Plata',
        'negocio',
        'Abrir un negocio en el barrio',
        'La casa pone la plata para los dos primeros meses, ocupa un local libre y sale a buscar gente. Queda como dueña.',
        [
          fSel(
            'r',
            'De qué',
            M.PROPIO.map(r => [r, M.BARRIAL[r]])
          )
        ],
        v => !!M.abreNegocio(A, id, v.r),
        { m: 1, no: 'No le alcanza la plata para abrirlo.' }
      );
    add('Plata', 'loto', 'Que gane el loto', 'El premio viene de afuera.', [fPes('x', 'Premio en pesos', 3e8, 1e6)], v =>
      life('loto', id, U(v.x))
    );
    if (!auto)
      add(
        'Auto y seguros',
        'auto',
        'Comprar un auto usado',
        `Cuesta cerca de $ ${N$(M.durP(A, 'auto'))}. Si no le alcanza, en cuotas.`,
        0,
        () => M.buyDur(A, id, 'auto'),
        { m: 1, no: 'No le alcanza ni le prestan lo que falta.' }
      );
    else {
      if (y)
        add(
          'Auto y seguros',
          'choque',
          'Que choque',
          'Con el auto de otro vecino o en la calle.',
          [
            fSel(
              's',
              'Qué tan fuerte',
              [
                ['0.25', 'Un raspón'],
                ['0.6', 'Fuerte'],
                ['0.85', 'Con heridos'],
                ['0.99', 'Auto destruido']
              ],
              '0.6'
            )
          ],
          v => life('choque', id, +v.s),
          { m: 1 }
        );
      add('Auto y seguros', 'robo', 'Que le roben el auto', 'Lo cubre solo el seguro contra todo riesgo.', 0, () => life('robo', id), {
        m: 1
      });
      add('Auto y seguros', 'vende', 'Vender el auto', `A otro vecino, por cerca de $ ${N$(M.usedP(A, a))}.`, 0, () => M.sellCar(A, id), {
        no: 'Nadie en el pueblo puede pagarlo al contado.'
      });
      add(
        'Auto y seguros',
        'cober',
        'Cambiar el seguro del auto',
        `Ahora: ${low(M.COVER[M.cover(A, a)])}.`,
        [fSel('c', 'Cobertura', [...M.COVER.map((c, i) => [i, c]), ['', 'Que decida según su bolsillo']], M.cover(A, a))],
        v => {
          M.setCover(A, id, v.c === '' ? null : +v.c);
          return true;
        }
      );
    }
    if (a.prop === id)
      add(
        'Auto y seguros',
        'scasa',
        M.homeS(A, a) ? 'Dejar sin seguro la casa' : 'Asegurar la casa',
        'Cubre incendio, techo volado e inundación.',
        0,
        () => {
          M.setHomeCover(A, id, M.homeS(A, a) ? 0 : 1);
          return true;
        }
      );
    add(
      'Casa',
      'incendio',
      'Que se incendie la casa',
      'La arregla una constructora. Sin seguro, la paga el hogar.',
      [
        fSel(
          's',
          'Daño',
          [
            ['0.05', 'La cocina'],
            ['0.15', 'Media casa'],
            ['0.4', 'Casi todo']
          ],
          '0.15'
        )
      ],
      v => life('incendio', id, +v.s),
      { m: 1 }
    );
    if (a.vaca)
      add(
        'Casa',
        'vaca',
        'Que se muera su vaca',
        'Se quedan sin la leche de cada día y sin lo que venden. Si juntan la plata, compran otra.',
        0,
        () => M.muereVaca(A, id),
        { m: 1 }
      );
    if (a.dur.hela)
      add(
        'Casa',
        'hela',
        'Que se rompa la heladera',
        'Se echa a perder parte de la comida y, hasta comprar otra, se tira más.',
        0,
        () => M.rompeHeladera(A, id),
        { m: 1 }
      );
    if (a.alq)
      add('Casa', 'compra', 'Comprar la casa que alquila', `Vale $ ${N$(M.hval(A, id))}.`, 0, () => M.buyHome(A, id, id), {
        no: 'No le alcanza y ningún banco le presta lo que falta.'
      });
    const vac = M.free(A).filter(h => A.a[h].prop !== id),
      ter = M.lots(A);
    if (vac.length)
      add(
        'Casa',
        'inver',
        'Comprar una casa para alquilar',
        `Hay ${vac.length} ${vac.length > 1 ? 'vacías' : 'vacía'}.`,
        0,
        () => vac.some(h => M.buyHome(A, h, id)),
        { no: 'No le alcanza la plata.' }
      );
    if (ter.length)
      add(
        'Casa',
        'finde',
        'Hacerse una casa de fin de semana',
        `Construir cuesta cerca de $ ${N$(M.cost(A) * 0.6)}, en 14 cuotas.`,
        0,
        () => M.startHome(A, ter[0], id, 1),
        { no: 'No tiene para el terreno y las primeras cuotas.' }
      );
    if (id !== 'h41')
      add('Familia', 'hijo', 'Que tengan un hijo', 'Una boca más, tres meses de licencia y más gasto.', 0, () => life('hijo', id), {
        m: 1,
        no: 'No vive nadie de entre 18 y 50 años.'
      });
    viaje(id, null);
    if (!a.dur.compu)
      add(
        'Familia',
        'compu',
        'Comprar una computadora',
        `Cuesta cerca de $ ${N$(M.durP(A, 'compu'))}. Si no les alcanza, en cuotas.`,
        0,
        () => M.buyDur(A, id, 'compu'),
        { no: 'No les alcanza ni les prestan lo que falta.' }
      );
    if (id !== 'h41')
      add(
        'Alimentación',
        'dieta',
        'Cambiar la alimentación de la casa',
        'Vegetariana, saludable o solo con productos de acá.',
        [fSel('d', 'Alimentación', oDieta(), 'veg')],
        v => life('canasta', id, v.d)
      );
    add('Consumo', 'acopio', 'Adelantar compras', 'Un mes comprando de más por si sube todo, y otro comprando de menos.', 0, () =>
      life('acopio', id)
    );
    add(
      'Consumo',
      'futuro',
      'Cambiar cómo ven el futuro',
      'De −100, miedo, a 100, confianza. Mueve cuánto gastan y se endeudan.',
      [fNum('x', 'Ánimo', -80, -100, 100, 5)],
      v => life('futuro', id, v.x)
    );
    if (id !== 'h41')
      add(
        'Consumo',
        'vicio',
        'Un vicio',
        'Parte del ingreso se va en apuestas o consumos antes que en comida.',
        [fNum('x', '% del ingreso', 20, 0, 50)],
        v => life('vicio', id, v.x)
      );
    return L;
  }
  if (t === 'terreno') {
    add(
      'Obra',
      'casa',
      'Construir una casa',
      `Cuesta cerca de $ ${N$(M.cost(A))}, en 14 cuotas. La hace la constructora más barata.`,
      [
        fSel('w', 'Quién la paga', [...(pais ? [['gob', 'El Estado']] : [['gob', 'El Gobierno']]), ...oHog('')]),
        fSel('f', 'Para qué', [
          ['', 'Para vivir o alquilar'],
          ['1', 'De fin de semana']
        ])
      ],
      v => M.startHome(A, id, v.w, v.f),
      { m: 1, no: 'No tiene para el terreno y las primeras cuotas.' }
    );
    return L;
  }
  if (t === 'vacia') {
    add(
      'Venta',
      'compra',
      'Venderla',
      `Vale $ ${N$(M.hval(A, id))}. Quien la compra la pone en alquiler.`,
      [
        fSel(
          'w',
          'A quién',
          oHog(a.prop, h => A.a[h].dep > M.hval(A, id))
        )
      ],
      v => M.buyHome(A, id, v.w),
      { m: 1, no: 'Nadie tiene esa plata al contado.' }
    );
    add('Venta', 'llegan', 'Que lleguen familias de afuera', 'Una por cada casa vacía.', 0, () => M.shock(A, 'joven'), { m: 1 });
    return L;
  }
  if (t === 'empresa' || t === 'banco' || t === 'gob' || t === 'bc') {
    const n = M.jobs(A, id).length,
      pub = t === 'gob' || t === 'bc';
    if (t === 'banco' && !a.shut) {
      const run = A.runs.banco;
      if (!run)
        add(
          'Corrida',
          'corrida',
          'Empezar una corrida',
          'Un rumor: algunos clientes van a sacar la plata. Si familiares, amigos y compañeros los ven, puede contagiarse.',
          [fNum('n', '% de sus clientes que empieza', 20, 5, 100, 5)],
          v => M.stir(A, 'banco', id, v.n),
          { m: 1 }
        );
    }
    if (!a.shut && !pub) {
      add(
        'Personal',
        'contrata',
        'Salir a contratar',
        'Pide gente y ofrece un sueldo. Si no aparece nadie, sube la oferta.',
        [fNum('n', 'Puestos', 1, 1, 8)],
        v => {
          M.setRule(A, 'pla', Math.min(8, M.ru(A, 'pla', id) + v.n), id);
          return true;
        },
        { m: 1 }
      );
    }
    if (!a.shut && n && t !== 'bc') {
      const g = M.jobs(A, id).filter(p => p.pos !== 'Intendente');
      if (g.length)
        add(
          'Personal',
          'echa',
          'Despedir a alguien',
          'Sale a buscar otro trabajo.',
          [fSel('p', 'A quién', oGente(g))],
          v => !M.sinDespido(A, id) && life('despide', v.p),
          { m: 1, no: M.sinDespido(A, id) ? 'Una ley prohíbe despedir en este lugar.' : 'No se lo puede despedir.' }
        );
    }
    if (!a.shut && n) {
      const g = M.jobs(A, id).filter(p => p.w && M.leManda(A, id, p)),
        j = M.jefe(A, id),
        c = g.filter(p => p !== j);
      if (g.length)
        add(
          'Personal',
          'sueldo',
          'Cambiarle el sueldo a alguien',
          'Es entre esa persona y quien dirige: al resto no le cambia.',
          [
            fSel(
              'p',
              'A quién',
              g.map(p => ['p' + p.id, `${who(p)}, ${$$(p.w)}`])
            ),
            fNum('n', 'Cuánto, en %', 10, -15, 30)
          ],
          v => !!M.reSueldo(A, persona(v.p), v.n),
          { m: 1, no: 'Ya cobra el mínimo.' }
        );
      if (!pub && c.length)
        add(
          'Personal',
          'encarga',
          'Poner a alguien a cargo',
          'Pasa a dirigir: arregla los sueldos y decide sobre el resto.',
          [fSel('p', 'A quién', oGente(c))],
          v => M.encarga(A, id, persona(v.p)),
          { m: 1, no: 'Ya está a cargo.' }
        );
    }
    if ((t === 'empresa' || t === 'banco') && !a.shut) duenio(add, id);
    if (t === 'empresa') {
      if (M.rubro(id) !== id && !a.shut)
        add(
          'Capital',
          'cierraneg',
          'Cerrar el negocio',
          'Paga lo que debe, quien es dueño se queda con lo que sobra y su gente sale a buscar trabajo. El local queda libre.',
          0,
          () => M.cierraNegocio(A, id),
          { m: 1 }
        );
      add(
        'Capital',
        'ied',
        'Inversión de afuera',
        'Entran dólares y una parte de la empresa pasa a ser de afuera.',
        [
          fSel('k', 'Cómo entra', [
            ['amplia', 'Pone plata para ampliarla'],
            ['compra', 'Les compra acciones a los dueños']
          ]),
          fNum('x', 'Dólares', 20000, 1000, 1e8, 1000)
        ],
        v => M.invest(A, id, v.k, v.x / M.USDK),
        { no: 'El monto es muy chico o la empresa ya es toda de afuera.' }
      );
      add(
        'Percances',
        'dano',
        'Que tenga un incendio',
        'Pierde máquinas hasta que las arregla.',
        [
          fSel(
            's',
            'Daño',
            [
              ['0.1', 'Chico'],
              ['0.4', 'Grande'],
              ['1', 'Casi todo']
            ],
            '0.4'
          )
        ],
        v => {
          M.hurtFirm(A, id, a.costM * v.s, 'Incendio');
          return true;
        },
        { m: 1 }
      );
      if (n)
        add('Percances', 'acc', 'Accidente de trabajo', 'A una de las personas que trabajan acá.', 0, () =>
          life('accidente', 'p' + M.jobs(A, id)[A.day % n].id)
        );
    }
    if (id === 'super') {
      add(
        'Comportamientos masivos',
        'panico',
        'Compras de pánico',
        'Un rumor: salen a vaciar las góndolas.',
        [fNum('n', '% de hogares que empieza', 25, 5, 100, 5)],
        v => M.stir(A, 'super', '', v.n),
        { m: 1, no: 'Ya está pasando.' }
      );
    }
    if (id === 'coop' || id === 'estan') {
      hacienda(add, id);
      ['granizo', 'helada', 'sequia'].forEach(k =>
        clima(k, k === 'sequia' ? 'Sequía' : M.SKY[k][0] + ' en todo el campo', M.SKY[k][1] + '.')
      );
    }
    if (id === 'obra' || id === 'obr2')
      add(
        'Personal',
        'albaniles',
        'Que lleguen albañiles',
        'Buscan trabajo y paran en casas del pueblo. Si sobran, su sueldo afloja.',
        [fNum('n', 'Cuántos', 8, 1, 20)],
        v => M.workers(A, 'Albañil', v.n),
        { m: 1 }
      );
    {
      const rom = (k, l, h) => add('Percances', k, l, h, 0, () => M.falla(A, k), { m: 1 });
      if (id === 'luz') {
        rom('turbina', 'Que se rompa una turbina', 'Genera menos de la mitad por mes y medio.');
        rom('linea', 'Que se corte la línea de afuera', 'Por cinco semanas no se puede comprar energía.');
        clima('sequia', 'Sequía', 'Entra poca agua al embalse y el campo rinde menos.');
      }
      if (id === 'agua') {
        rom('bomba', 'Que se rompa una bomba', 'Llega cerca de la mitad del agua por cinco semanas.');
        rom('rio', 'Que el río venga contaminado', 'La planta no alcanza a limpiarlo por mes y medio.');
      }
      if (id === 'gas') rom('barco', 'Que el barco se demore', 'No llega gas por dos meses.');
    }
    if (!a.shut && M.ponePx(id))
      add(
        'Precios',
        'precio',
        'Subir o bajar sus precios',
        'Sobre lo que les pondría hoy. Si hay una ley de precios, manda la ley.',
        [fNum('n', 'Cuánto, en %', 5, -50, 100)],
        v => M.decide(A, id, { precio: v.n }, true).length > 0,
        { m: 1, no: 'Ya están en el tope.' }
      );
    if (id === 'super' || M.AJ.serv().includes(id))
      add('Precios', 'aju', 'Elegir si ajusta por precio o por cantidad', 'Qué se mueve cuando piden más de lo que hay.', 0, null, {
        ir: 'aju',
        m: 1
      });
    if (pub && pais) {
      const v0 = Math.round((A.tc / M.TC0) * M.DOLAR),
        hoy = M.deFlota(A) ? 'Hoy flota' : A.r.cra ? `Hoy sube ${nf(A.r.cra, 1)}% por mes` : 'Hoy está fijo',
        q = `${hoy}, a ${nf(v0)}.`; // lo puede definir el Gobierno o el Banco Central
      if (!M.deFlota(A))
        add(
          'Dólar',
          'dflota',
          'Dejar flotar el dólar',
          `Sube cuando faltan dólares y baja cuando sobran. ${q}`,
          0,
          () => M.dolar(A, 'flota'),
          { m: 1 }
        );
      add(
        'Dólar',
        'dfijo',
        'Fijar el precio del dólar',
        `El Banco Central vende y compra a ese precio con sus reservas. ${q}`,
        [fNum('x', 'Cuántos pesos', v0, 100, 1e6, 5)],
        v => M.dolar(A, 'fijo', v.x),
        { m: 1 }
      );
      add(
        'Dólar',
        'dsube',
        'Que el dólar suba de a poco',
        `Todos los meses el mismo porcentaje. ${q}`,
        [fNum('x', '% por mes', 2, 0.5, 20, 0.5)],
        v => M.dolar(A, 'sube', v.x),
        { m: 1 }
      );
    }
    if (id === 'bc' && pais) {
      add(
        'Dólar',
        'deva',
        'Devaluar',
        'El dólar salta de un día para el otro, en todo el país.',
        [fNum('n', 'Cuánto sube el dólar, en %', 40, 1, 300)],
        v => M.shock(A, 'deva', v.n),
        { m: 1 }
      );
      add(
        'Dólar',
        'cordol',
        'Corrida al dólar',
        'Un rumor: algunos cambian sus ahorros por dólares.',
        [fNum('n', '% de hogares que empieza', 20, 5, 100, 5)],
        v => M.stir(A, 'dolar', '', v.n),
        { m: 1, no: 'Ya está pasando.' }
      );
    }
    if (id === 'bc') {
      add(
        'Plata',
        'plata',
        'Repartir plata nueva',
        'La crea el Banco Central.',
        [fSel('q', 'A quién', [...oQuien(), ...oHog('')]), fPes('x', 'Pesos por hogar', 1e6)],
        v => life('plata', v.q, U(v.x)),
        { m: 1 }
      );
      const B1 = M.BANKS.filter(b => !A.a[b].shut),
        oB = B1.map(b => [b, A.a[b].n]),
        run = A.runs.banco;
      if (oB.length) {
        add(
          'Bancos',
          'encaje',
          'Cambiar cuánto tienen que guardar',
          'De cada depósito, qué parte no puede prestar. Con 100% presta solo plata propia: es la banca que proponía Henry Simons.',
          [fSel('b', 'Banco', [['', 'Los dos'], ...oB]), fNum('x', '% que guarda', 100, 0, 100, 5)],
          v => {
            M.setRule(A, 'enc', v.x, v.b || undefined);
            return true;
          },
          { m: 1 }
        );
        if (run) {
          if (!run.help)
            add(
              'Bancos',
              'presta',
              'Prestarle billetes a un banco',
              'Nadie se queda sin su plata y el rumor pierde fuerza. El Central emite.',
              [fSel('b', 'Banco', oB)],
              v => M.rescue(A, v.b, 'presta'),
              { m: 1 }
            );
          add(
            'Bancos',
            'retiene',
            'Que los bancos retengan los depósitos',
            'Se corta la corrida, pero nadie puede usar el 70% de lo que tiene.',
            [fSel('b', 'Banco', oB)],
            v => M.rescue(A, v.b, 'retiene'),
            { m: 1 }
          );
        }
        if (oB.length > 1)
          add(
            'Bancos',
            'cierra',
            'Cerrar un banco',
            'El otro se queda con los clientes. Lo que supera la garantía queda congelado un año.',
            [fSel('b', 'Banco', oB)],
            v => (run ? M.rescue(A, v.b, 'cierra') : M.shut(A, v.b)),
            { d: 1 }
          );
      }
    }
    if (id === 'gob') {
      delEstado(add, life);
      add(
        'Plata',
        'leda',
        'Darle plata a alguien',
        'Una ayuda a una casa o un subsidio a una empresa. Sale de la caja del Estado; lo que falte se cubre como siempre, con deuda o emisión.',
        [
          fSel('q', 'A quién', [
            ...oHog(''),
            ...M.firmas(A)
              .filter(f => !A.a[f].shut)
              .map(f => [f, A.a[f].n])
              .sort((x, y) => x[1].localeCompare(y[1]))
          ]),
          fPes('x', 'Pesos', 1e6)
        ],
        v => M.ayuda(A, 'gob', v.q, U(v.x)) > 0
      );
      add(
        'Propiedad',
        'regimen',
        'Cambiar de quién son las cosas',
        'Empresas, tierra y casas: privadas, del Estado o de quienes trabajan.',
        0,
        null,
        { ir: 'prop' }
      );
      add(
        'Plata',
        'bono',
        'Pagar un bono a cada hogar',
        'Por única vez. Sale de la caja del Estado.',
        [fPes('x', 'Pesos por hogar', 1e6)],
        v => M.shock(A, 'bono', U(v.x)),
        { m: 1 }
      );
      add(
        'Obra',
        'lici',
        'Licitar más obra pública',
        'Las dos constructoras pasan precio y gana la más barata.',
        [fPes('x', 'Pesos por mes', Math.round(((A.r.obp + 1000) * M.PESO) / 1e6) * 1e6, 1e6)],
        v => {
          M.setRule(A, 'obp', Math.min(6000, U(v.x)));
          return true;
        },
        { m: 1 }
      );
      if (M.lots(A).length)
        add('Obra', 'viv', 'Construir una vivienda pública', 'En un terreno libre.', 0, () => M.startHome(A, M.lots(A)[0], 'gob'));
      add(
        'Obra',
        'compus',
        'Entregar computadoras',
        'A los hogares que no tienen, con internet.',
        [fSel('q', 'A quiénes', oQuien())],
        v => life('compu', v.q),
        { no: 'Ya tienen todos.' }
      );
      if (pais)
        add(
          'Plata',
          'fmi',
          'Pedir un crédito internacional',
          'Llega en cuatro cuotas, si se cumple la meta fiscal.',
          [fNum('x', 'Dólares', 60000, 1000, 1e7, 1000)],
          v => M.credit(A, v.x / M.USDK),
          { no: 'El organismo no presta mientras haya atrasos.' }
        );
    }
    return L;
  }
  if (t === 'iglesia') {
    const m = A.com;
    add(
      'Plata',
      'leda',
      'Ayudar a una casa',
      'Con lo que juntó de las donaciones.',
      [fSel('q', 'A quién', oHog('h19')), fPes('x', 'Pesos', 1e5)],
      v => M.ayuda(A, 'igl', v.q, U(v.x)) > 0,
      { no: 'La parroquia no tiene plata.' }
    );
    add(
      'Comunidad',
      'todos',
      'Que entre todo el pueblo',
      'Todos aportan y reciben con las mismas reglas.',
      0,
      () => {
        M.community(A, 'todos');
        return true;
      },
      { m: 1 }
    );
    add(
      'Comunidad',
      'algunos',
      'Volver a la comunidad del comienzo',
      'Los de siempre, y desde ahí se suma o se va gente con el tiempo.',
      0,
      () => {
        M.community(A, 'algunos');
        return true;
      },
      { m: 1 }
    );
    add(
      'Comunidad',
      'nadie',
      'Que no quede nadie',
      'Dejan de ir todos o casi todos. Queda el sacerdote.',
      0,
      () => {
        M.community(A, 'nadie');
        return true;
      },
      { m: 1 }
    );
    add(
      'Comunidad',
      'fondo',
      'Cambiar el fondo común',
      'Qué parte de la diferencia con el promedio se comparte cada mes.',
      [fNum('x', '% de la diferencia', 50, 0, 100, 5)],
      v => {
        M.setRule(A, 'fon', v.x);
        return true;
      },
      { m: 1 }
    );
    return L;
  }
  if (t === 'lote' || t === 'vaca') {
    const k = loteDe(id),
      e = rodeoDe(k),
      o = A.land.o[k];
    if (t === 'vaca') {
      add(
        'Animales',
        'muere',
        'Que muera',
        `En el dibujo hay una cada ${CAB} del rodeo: mueren ${CAB}.`,
        0,
        () => {
          Pb.fall(id);
          return M.cattle(A, e, 'muere', CAB) > 0;
        },
        { m: 1, d: 1 }
      );
    }
    if (t === 'vaca' || Pb.lotUse(k) === 'vacas') hacienda(add, e);
    ['granizo', 'helada'].forEach(c => clima(c, M.SKY[c][0] + ' en este lote', M.SKY[c][1] + '.', k));
    clima('sequia', 'Sequía en todo el campo', M.SKY.sequia[1] + '.');
    add(
      'Tierra',
      'vende',
      'Vender el lote',
      `Hoy vale $ ${N$(A.land.p)}. Lo sigue trabajando ${e === 'estan' ? 'la estancia' : 'la cooperativa'}, que paga arriendo.`,
      [
        fSel('w', 'A quién', [
          ['ext', 'Un inversor de afuera'],
          ...(o !== 'estan' ? [['estan', 'Estancia']] : []),
          ...(o !== 'coop' ? [['coop', 'Cooperativa']] : []),
          ...oHog(o)
        ])
      ],
      v => M.buyPlot(A, k, v.w),
      { m: 1, no: 'No le alcanza la plata, o una ley prohíbe venderles a extranjeros.' }
    );
    return L;
  }
  if (t === 'puerto' || t === 'ext' || t === 'aero') {
    add('Comercio', 'balanza', 'Ver la balanza comercial', 'Qué se vende afuera y qué se compra, bien por bien.', 0, null, {
      ir: 'balanza',
      m: 1
    });
    if (t !== 'aero') {
      add(
        'Precios de afuera',
        'petro',
        'Se desploma el petróleo',
        'El precio internacional cae a la mitad.',
        0,
        () => M.shock(A, 'petro'),
        { m: 1 }
      );
      add(
        'Precios de afuera',
        'wgn',
        'Cambia el precio internacional del gas',
        'Todo el gas se paga en dólares.',
        [fNum('x', '% de lo normal', 200, 30, 400, 10)],
        v => {
          M.setRule(A, 'wgn', v.x);
          return true;
        },
        { m: 1 }
      );
    }
    if (t === 'puerto') clima('inundacion', 'Crecida del río', M.SKY.inundacion[1] + '.');
    if (t === 'aero')
      add('Viajes', 'tur', 'Que lleguen más turistas', 'Gastan acá y traen dólares.', [fNum('x', '% de lo normal', 200, 0, 500, 10)], v => {
        M.setRule(A, 'tur', v.x);
        return true;
      });
    return L;
  }
  if (t === 'bolsa') {
    const c = Object.keys(A.bol.on).filter(f => M.listed(A, f)),
      n = [...M.firmas(A), ...M.BANKS].filter(f => !A.a[f].shut && !A.bol.on[f] && !A.pro.wk[f] && (A.own[f].gob || 0) < 0.5),
      o = l => l.map(f => [f, A.a[f].n]).sort((x, y) => x[1].localeCompare(y[1]));
    if (A.pro.reg === 'priv') {
      add(
        'Acciones',
        'sube',
        'Que corra la voz de que van a subir',
        'Todos les ponen más valor por unas semanas. Si suben, otros se suman.',
        [fNum('x', 'Fuerza', 40, 5, 100, 5)],
        v => M.euforia(A, v.x),
        { m: 1 }
      );
      add(
        'Acciones',
        'baja',
        'Que corra la voz de que van a caer',
        'Todos les ponen menos valor por unas semanas.',
        [fNum('x', 'Fuerza', 40, 5, 90, 5)],
        v => M.euforia(A, -v.x),
        { m: 1 }
      );
      if (n.length)
        add(
          'Acciones',
          'cotiza',
          'Que una empresa empiece a cotizar',
          'Los dueños venden una parte y cobran ellos.',
          [fSel('f', 'Empresa', o(n)), fNum('x', '% que venden', 30, 5, 70, 5)],
          v => M.goPublic(A, v.f, v.x),
          { m: 1, no: 'Nadie quiso comprar.' }
        );
      const e = c.filter(f => A.a[f].k === 'empresa');
      if (e.length)
        add(
          'Acciones',
          'emite',
          'Que una empresa emita acciones',
          'La plata entra a la empresa, que la usa para crecer. Los dueños de antes quedan con una parte más chica.',
          [fSel('f', 'Empresa', o(e)), fNum('x', '% de acciones nuevas', 20, 5, 100, 5)],
          v => M.issue(A, v.f, v.x),
          { m: 1, no: 'Nadie quiso comprar.' }
        );
    }
    if (!A.bol.gr.fwd)
      add(
        'Granos',
        'futuro',
        'Vender la cosecha por adelantado',
        'La estancia y la aceitera fijan hoy el precio de los próximos meses. Si después cambia, una de las dos sale ganando.',
        [fNum('n', 'Meses', 6, 1, 12)],
        v => M.forward(A, v.n),
        { m: 1 }
      );
    return L;
  }
  if (t === 'inst') {
    const q = Object.entries(M.AVA)
      .filter(([k]) => A.sci.av[k] === undefined)
      .map(([k, x]) => [k, x[0]]);
    if (q.length) {
      add(
        'Ciencia',
        'halla',
        'Que descubra algo ahora',
        'Aparece hoy y de a poco lo usan todos.',
        [fSel('k', 'Qué', q)],
        v => M.discover(A, v.k),
        { m: 1 }
      );
      add(
        'Ciencia',
        'foco',
        'Elegir qué investigar',
        'No asegura el resultado: define cuál llega primero.',
        [fSel('k', 'Tema', [['', 'Lo que vaya apareciendo'], ...q], A.sci.foco)],
        v => {
          A.sci.foco = v.k;
          return true;
        },
        { m: 1 }
      );
    }
    return L;
  }
  if (t === 'cong') {
    add('Leyes', 'ley', 'Sancionar o derogar leyes', 'Precios máximos y mínimos, importaciones, herencia, tierras…', 0, null, {
      ir: 'leyes',
      m: 1
    });
    return L;
  }
  if (t === 'censo') {
    add('Censo', 'censo', 'Ver el Censo completo', 'Hogar por hogar, sin puntajes.', 0, null, { ir: 'censo', m: 1 });
    return L;
  }
  if (t === 'hosp' || t === 'esc' || t === 'comi') {
    if (t === 'hosp') {
      add(
        'Salud',
        'epi',
        'Epidemia',
        'Se enferma cerca de la mitad del grupo.',
        [fSel('q', 'A quiénes', oQuien()), fNum('n', 'Meses', 1, 1, 12)],
        v => life('enfermo', v.q, v.n),
        { m: 1 }
      );
    }
    if (t === 'comi')
      add(
        'Seguridad',
        'robos',
        'Ola de robos',
        'Cuatro veces más robos de autos, hasta que lo cambies en los supuestos.',
        0,
        () => {
          M.setRule(A, 's_rob', 400);
          return true;
        },
        { m: 1 }
      );
    return L;
  }
  if (t === 'calle') {
    add(
      'Autos',
      'choque',
      'Un choque',
      'Entre los autos que andan hoy.',
      0,
      () => {
        const l = M.live(A).filter(h => M.runs(A.a[h]));
        return l.length > 0 && life('choque', l[(A.day * 7) % l.length], 0.6);
      },
      { m: 1 }
    );
    clima('tormenta', 'Tormenta fuerte', M.SKY.tormenta[1] + '.');
    clima('inundacion', 'Inundación', M.SKY.inundacion[1] + '.');
    return L;
  }
  if (t === 'plaza') {
    const q = () => fSel('q', 'A quiénes', oQuien());
    for (const [k, c] of Object.entries(M.CROWD))
      add(
        'Comportamientos masivos',
        'run_' + k,
        c[0],
        `Un rumor: algunos salen a ${c[1]}. Los demás miran a quienes conocen y deciden.`,
        [
          fNum('n', '% de hogares que empieza', 20, 5, 100, 5),
          ...(k === 'banco'
            ? [
                fSel(
                  'b',
                  'Banco',
                  M.BANKS.filter(b => !A.a[b].shut).map(b => [b, A.a[b].n])
                )
              ]
            : [])
        ],
        v => M.stir(A, k, v.b || '', v.n),
        { m: 1, no: 'Ya está pasando.' }
      );
    for (const k of Object.keys(M.SKY)) clima(k, M.SKY[k][0], M.SKY[k][1] + '.');
    add(
      'Punto de partida',
      'igual',
      'Igualar ahorros y deudas',
      'Cada persona queda con lo mismo. No cambia quién es ni en qué trabaja.',
      0,
      () => M.level(A, 0)
    );
    add(
      'Punto de partida',
      'igual2',
      'Igualar también casas y empresas',
      'Cada hogar pasa a ser dueño de su casa y de una parte igual de las empresas.',
      0,
      () => M.level(A, 1)
    );
    add('A un grupo', 'enfermo', 'Epidemia', 'Se enferma cerca de la mitad.', [q(), fNum('n', 'Meses', 1, 1, 24)], v =>
      life('enfermo', v.q, v.n)
    );
    add('A un grupo', 'dieta', 'Cambio de dieta', 'Cambia qué se compra en el súper.', [q(), fSel('d', 'Dieta', oDieta(), 'veg')], v =>
      life('canasta', v.q, v.d)
    );
    add(
      'A un grupo',
      'futuro',
      'Cómo ven el futuro',
      'De −100, miedo, a 100, confianza.',
      [q(), fNum('x', 'Ánimo', -80, -100, 100, 5)],
      v => life('futuro', v.q, v.x)
    );
    add(
      'A un grupo',
      'vicio',
      'Un vicio',
      'Parte del ingreso se va antes que en comida.',
      [q(), fNum('x', '% del ingreso', 20, 0, 50)],
      v => life('vicio', v.q, v.x)
    );
    add('Población', 'bebes', 'Nacen ocho bebés', M.SHOCKS.bebes[1] + '.', 0, () => M.shock(A, 'bebes'), {
      no: 'No hay parejas en edad de tener hijos.'
    });
    add('Población', 'viejo', 'El pueblo envejece diez años', M.SHOCKS.viejo[1] + '.', 0, () => M.shock(A, 'viejo'));
    add('Población', 'joven', 'Llegan familias jóvenes', M.SHOCKS.joven[1] + '.', 0, () => M.shock(A, 'joven'), {
      no: 'No quedan casas vacías.'
    });
    add('Población', 'exodo', 'Se va la mitad de los jóvenes', M.SHOCKS.exodo[1] + '.', 0, () => M.shock(A, 'exodo'));
    add(
      'Población',
      'oficio',
      'Llega gente de un oficio',
      'Si sobra gente, ese sueldo afloja.',
      [fSel('t', 'Oficio', oOficio(), 'Albañil'), fNum('n', 'Cuántos', 8, 1, 20)],
      v => M.workers(A, v.t, v.n)
    );
    add(
      'Población',
      'falta',
      'Falta gente de un oficio',
      'Los lugares que lo emplean salen a buscar a la vez.',
      [fSel('t', 'Oficio', oOficio(), 'Albañil'), fNum('n', 'Puestos', 6, 1, 20)],
      v => M.wanted(A, v.t, v.n),
      { no: 'Ese oficio es solo del Estado.' }
    );
    return L;
  }
  if (t === 'finde' || t === 'obra') return L;
  return L;
}
function delEstado(add, life) {
  // lo que solo puede decidir el Estado, sobre qué o sobre quién
  const nom = l => l.map(f => [f, A.a[f].n]).sort((x, y) => x[1].localeCompare(y[1])),
    E = [...M.firmas(A), ...M.BANKS].filter(f => !A.a[f].shut),
    regla = (g, k, l, h, f, o) =>
      add(
        g,
        k,
        l,
        h,
        [f],
        v => {
          M.setRule(A, k, v.x);
          return true;
        },
        o
      );
  if (A.pro.reg === 'priv') {
    add(
      'Propiedad',
      'expro',
      'Expropiar una empresa',
      'Pasa al Estado o a quienes trabajan ahí. Lo que no se paga asusta a los demás dueños: invierten menos por un tiempo.',
      [
        fSel('f', 'Cuál', nom(E.filter(f => (A.own[f].gob || 0) < 0.999 || !A.pro.wk[f]))),
        fSel('to', 'A quién pasa', [
          ['gob', 'Al Estado'],
          ['trab', 'A quienes trabajan ahí']
        ]),
        fPag()
      ],
      v => M.expropriate(A, v.f, v.to, +v.pc),
      { m: 1, no: 'Ya es de quien elegiste.' }
    );
    const C = M.hogares(A).filter(h => A.a[h].np && h !== 'h19' && A.a[h].prop !== h && A.a[A.a[h].prop]);
    if (C.length)
      add(
        'Propiedad',
        'exproc',
        'Expropiar una casa',
        'De las que alguien alquila o usa sin ser suyas.',
        [
          fSel(
            'h',
            'Cuál',
            C.map(h => [h, `${A.a[h].n}, de ${A.a[A.a[h].prop].n}`]).sort((x, y) => x[1].localeCompare(y[1]))
          ),
          fSel('to', 'Para quién', [
            ['trab', 'Para quienes viven ahí'],
            ['gob', 'Para el Estado']
          ]),
          fPag()
        ],
        v => M.expHome(A, v.h, v.to, +v.pc),
        { no: 'Ya es de quien elegiste.' }
      );
    add(
      'Propiedad',
      'exprol',
      'Expropiar un lote de campo',
      `Cada lote vale hoy $ ${N$(A.land.p)}.`,
      [
        fSel(
          'k',
          'Cuál',
          A.land.o.map((o, k) => [k, `Lote ${k + 1}, de ${A.a[o] ? A.a[o].n : 'afuera'}`])
        ),
        fSel('to', 'Para quién', [
          ['gob', 'Para el Estado'],
          ['trab', 'Para quien lo trabaja']
        ]),
        fPag()
      ],
      v => M.expLand(A, +v.k, v.to, +v.pc),
      { no: 'Ya es de quien elegiste.' }
    );
    const P = E.filter(f => A.own[f].gob > 0.005 && !A.pro.wk[f]);
    if (P.length)
      add(
        'Propiedad',
        'priva',
        'Vender la parte del Estado en una empresa',
        'La compra quien pueda pagarla, de acá o de afuera.',
        [
          fSel(
            'f',
            'Cuál',
            P.map(f => [f, `${A.a[f].n}, ${nf(A.own[f].gob * 100)}%`])
          )
        ],
        v => M.privatize(A, v.f),
        { m: 1, no: 'Nadie puede o quiere comprarla.' }
      );
  }
  const T3 = [
      ['luz', 'Luz'],
      ['agua', 'Agua']
    ],
    S3 = [...T3, ['gas', 'Gas']];
  add(
    'Tarifas y precios',
    'tarifa',
    'Cambiar una tarifa',
    'La paga cada casa y cada empresa según lo que usa.',
    [fSel('s', 'Servicio', T3), fNum('x', '% de la tarifa inicial', 150, 30, 250, 5)],
    v => {
      M.setRule(A, 'tar_' + v.s, v.x);
      return true;
    },
    { m: 1 }
  );
  add(
    'Tarifas y precios',
    'subsi',
    'Cambiar un subsidio',
    'Qué parte de la factura de las casas paga el Estado.',
    [fSel('s', 'Servicio', S3), fNum('x', '% que paga el Estado', 0, 0, 100, 5)],
    v => {
      M.setRule(A, 'sub_' + v.s, v.x);
      return true;
    }
  );
  add(
    'Tarifas y precios',
    'congela',
    M.law(A, 'rule', 'cong') || A.r.tope ? 'Dejar libres los precios del súper' : 'Congelar los precios del súper',
    'Congelado, ningún precio de la góndola puede subir.',
    0,
    () => {
      A.r.tope = A.r.tope ? 0 : 1;
      return true;
    }
  );
  regla(
    'Comercio exterior',
    'aut',
    'Autorizar solo parte de las importaciones',
    'Lo que no entra, falta.',
    fNum('x', '% autorizado', 30, 0, 100, 5)
  );
  add('Comercio exterior', 'abrir', 'Abrir todas las importaciones', 'Todo se puede traer 30% más barato que lo local.', 0, () => {
    M.GOODS.forEach((g, i) => M.pass(A, 'open', i, 70));
    return true;
  });
  {
    const F = A.fer,
      no = Object.keys(M.FIESTAS).filter(k => !F[k]),
      si = Object.keys(F),
      dn = k => (M.FIESTAS[k] ? M.FIESTAS[k].n : F[k]),
      fe = k => dd(M.cuandoEs(A.day, k));
    add(
      'Feriados',
      'feria',
      'Poner un feriado',
      'Ese día no abren las oficinas, la escuela, las obras ni las fábricas, y el sueldo es el mismo. El súper, la salud, el transporte y el campo siguen.',
      [
        fSel('k', 'Cuál', [...no.map(k => [k, `${dn(k)}, ${fe(k)}`]), ['otra', 'Otra fecha']]),
        { k: 'd', l: 'Si es otra, qué día', t: 'date', v: iso(A.day + 30), a: iso(A.day + 1) }
      ],
      v => {
        if (v.k !== 'otra') return M.feriado(A, v.k, 1);
        const c = M.cal(M.dayOf(v.d));
        return M.feriado(A, `${c.m + 1}-${c.d}`, 1, `Feriado del ${c.d} de ${M.MES[c.m]}`);
      },
      { m: 1, no: 'Ese día ya es feriado.' }
    );
    if (si.length)
      add(
        'Feriados',
        'sacafe',
        'Sacar un feriado',
        'Pasa a ser un día de trabajo como cualquier otro. Cada uno lo puede seguir festejando.',
        [
          fSel(
            'k',
            'Cuál',
            si.map(k => [k, `${dn(k)}, ${fe(k)}`])
          )
        ],
        v => M.feriado(A, v.k, 0),
        { no: 'No era feriado.' }
      );
  }
  regla(
    'Empleo público',
    'car',
    'Cambiar los cargos públicos',
    'Son todos: escuela, hospital, comisaría, instituto, Censo y administración.',
    fNum('x', 'Cargos', A.r.car + 2, 3, 24)
  );
  add(
    'Empleo público',
    'cie',
    'Cambiar el presupuesto del instituto',
    'Equipos y materiales, por mes.',
    [fPes('x', 'Pesos por mes', Math.round((A.r.cie * 2 * M.PESO) / 1e5) * 1e5)],
    v => {
      M.setRule(A, 'cie', Math.min(3000, U(v.x)));
      return true;
    }
  );
}
function hacienda(add, e) {
  add(
    'Animales',
    'peste',
    'Enfermedad en el rodeo',
    'Con menos animales, la carne sube.',
    [fNum('n', '% que muere', 20, 1, 100)],
    v => M.cattle(A, e, 'peste', v.n) > 0,
    { m: 1 }
  );
  add(
    'Animales',
    'compra',
    'Comprar animales afuera',
    `Cada uno sale cerca de $ ${N$(M.headPrice(A) * 1.1)}, en dólares.`,
    [fNum('n', 'Cabezas', 20, 1, 500)],
    v => M.cattle(A, e, 'compra', v.n) > 0,
    { no: 'No tiene la plata.' }
  );
  add(
    'Animales',
    'venta',
    'Vender animales afuera',
    'Entran dólares hoy y hay menos carne mañana.',
    [fNum('n', 'Cabezas', 20, 1, 500)],
    v => M.cattle(A, e, 'vende', v.n) > 0
  );
}
const CAB = 8;

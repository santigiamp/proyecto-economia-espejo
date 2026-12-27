/* Economía Espejo · acciones: qué se le puede hacer a cada cosa del mapa.
   ACTS(id) devuelve una lista de { id, g: grupo, l: nombre, h: explicación, f: campos, go(valores), no: por qué puede fallar, m: aparece en el menú del mapa } */
const tipo = id => {
  if (/^auto_/.test(id)) {
    const cuenta = A.a[id.slice(5)];
    return cuenta && cuenta.dur && cuenta.dur.auto && cuenta.np ? 'auto' : '';
  }
  if (/^p\d+$/.test(id)) return 'persona';
  if (/^vaca/.test(id)) return 'vaca';
  if (/^lote/.test(id)) return 'lote';
  if (['plaza', 'calle', 'cong', 'esc', 'hosp', 'comi', 'censo', 'aero', 'puerto', 'inst', 'bolsa'].includes(id)) return id;
  const cuenta = A.a[id];
  if (!cuenta) return '';
  if (cuenta.k !== 'hogar') return cuenta.k;
  return cuenta.obr
    ? 'obra'
    : cuenta.lot === 3
      ? ''
      : cuenta.lot === 1
        ? 'terreno'
        : cuenta.lot === 2
          ? 'finde'
          : cuenta.np
            ? 'hogar'
            : 'vacia';
};
const persona = id => A.p.find(p => p.id === +id.slice(1)),
  loteDe = id => (/^vaca/.test(id) ? +id.slice(4).split('_')[0] : +id.slice(4)),
  rodeoDe = lote => (lote < 8 ? 'estan' : 'coop');
const enUnidades = x => x / Motor.PESO; // de pesos a unidades del motor
// campos de formulario
const campoNumero = (clave, nombre, valor, minimo, maximo, paso = 1) => ({
    k: clave,
    l: nombre,
    t: 'num',
    v: valor,
    a: minimo,
    b: maximo,
    s: paso
  }),
  campoPesos = (clave, nombre, valor, paso = 1e5) => ({ k: clave, l: nombre, t: '$', v: valor, a: paso, b: 1e11, s: paso }),
  campoOpciones = (clave, nombre, opciones, valor) => ({ k: clave, l: nombre, t: 'sel', o: opciones, v: valor });
const otrosHogares = (excluida, sirve = () => true) =>
    Motor.hogaresHabitados(A)
      .filter(h => h !== excluida && sirve(h))
      .map(h => [h, A.a[h].n])
      .sort((x, y) => x[1].localeCompare(y[1])),
  otrasEmpresas = excluida =>
    [...Motor.firmas(A), ...Motor.BANKS, 'gob', 'bc']
      .filter(e => e !== excluida && !A.a[e].shut && !(e === 'bc' && A.border !== 'pais'))
      .map(e => [e, e === 'gob' ? 'Estado' : A.a[e].n])
      .sort((x, y) => x[1].localeCompare(y[1]));
const oQuien = () => [['', 'Todo el pueblo'], ...Object.entries(Motor.GRUPOS).map(([k, g]) => [k, g[0]])],
  oDieta = () => Object.entries(Motor.DIETAS).map(([k, x]) => [k, x[0]]),
  oOficio = () =>
    Object.keys(A.tra || {})
      .sort()
      .map(k => [k, k]),
  oGente = personas => personas.map(p => ['p' + p.id, p.fijo ? nombreCompleto(p) : `${nombreCompleto(p)}, ${p.age}`]);

const campoReparto = () =>
  campoOpciones(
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
  campoOpciones(
    'c',
    'Con qué plata',
    [
      ['', 'La propia'],
      ['cred', 'Un crédito del banco']
    ],
    ''
  );
function credito(agrega, id) {
  // pedirle al banco o pagarle
  const cuenta = A.a[id];
  if (cuenta.k === 'banco' || id === 'h19') return;
  const grupo = cuenta.k === 'hogar' ? 'Plata' : 'Capital',
    deuda = Motor.debe(cuenta);
  agrega(
    grupo,
    'credito',
    'Pedir un crédito',
    `Presta el ${A.a[cuenta.bank].n}, según lo que gana y lo que ya debe. Se devuelve por mes, con intereses.`,
    [campoPesos('x', 'Pesos', cuenta.k === 'hogar' ? 1e6 : 1e7)],
    v => Motor.presta(A, id, enUnidades(v.x)) > 0,
    { no: 'El banco no le presta más.' }
  );
  if (deuda > 1)
    agrega(
      grupo,
      'paga',
      'Pagar lo que debe',
      `Hoy debe $ ${plataAbreviada(deuda)}.`,
      [campoPesos('x', 'Pesos', Math.max(1e5, Math.round((deuda * Motor.PESO) / 1e5) * 1e5))],
      v => Motor.cancela(A, id, enUnidades(v.x)) > 0,
      { no: 'No tiene plata en el banco.' }
    );
}
function duenio(agrega, id) {
  // de quién es la empresa y quién pone plata
  const dueños = A.own[id],
    deLosTrabajadores = A.pro.wk[id];
  if (A.pro.reg === 'priv') {
    if (deLosTrabajadores)
      agrega(
        'Propiedad',
        'libera',
        'Que las partes se puedan vender',
        'Quienes trabajan hoy se quedan con su parte aunque dejen el empleo.',
        0,
        () => Motor.liberaLasAcciones(A, id)
      );
  }
  if (A.a[id].k === 'empresa')
    agrega(
      'Capital',
      'amplia',
      'Invertir para producir más',
      'Compra máquinas, hace obras y toma a una persona. Se hace hasta donde alcance la plata o preste el banco.',
      [campoPesos('x', 'Pesos', 1e7), fComo()],
      v => Motor.amplia(A, id, enUnidades(v.x), v.c) > 0,
      { m: 1, no: 'No tiene esa plata ni un banco que se la preste.' }
    );
  credito(agrega, id);
  const esEmpresa = A.a[id].k === 'empresa',
    criterio = A.a[id].cri || Motor.RIGE;
  if (esEmpresa) agregaUsoDeGanancias(agrega, id);
  if (Motor.tomaGente(id)) agregaCriterioDePersonal(agrega, id, criterio);
  if (A.a[id].k === 'banco') agregaPrestamosDeBanco(agrega, id);
  if (esEmpresa) agregaFinanciacion(agrega, id);
}
function agregaUsoDeGanancias(agrega, id) {
  agrega(
    'Capital',
    'destino',
    'Qué hacer con lo que gana',
    'Por un tiempo lo decidís vos. Después vuelve a decidirlo quien preside.',
    [
      campoOpciones('p', 'Qué', [
        ['invertir', 'Ponerlo en máquinas'],
        ['caja', 'Guardarlo'],
        ['normal', 'Repartirlo entre los dueños']
      ]),
      campoNumero('n', 'Meses', 12, 1, 60)
    ],
    v => Motor.encamina(A, id, v.p, v.n)
  );
  agrega(
    'Capital',
    'reparte',
    'Repartir plata entre los dueños',
    'Ahora, de lo que tiene en caja.',
    [campoPesos('x', 'Pesos', 1e6)],
    v => Motor.reparte(A, id, enUnidades(v.x)) > 0,
    { no: 'No tiene plata para repartir.' }
  );
  const terrenos = Motor.terrenosVacios(A);
  if (terrenos.length && A.pro.reg === 'priv')
    agrega(
      'Capital',
      'levanta',
      'Construir una casa para alquilar',
      `Cuesta cerca de $ ${plataAbreviada(Motor.costoDeObra(A))}, en 14 cuotas.`,
      0,
      () => Motor.empiezaUnaObra(A, terrenos[0], id),
      { no: 'No tiene para el terreno y las primeras cuotas.' }
    );
}
function agregaCriterioDePersonal(agrega, id, criterio) {
  agrega(
    'Personal',
    'cuando',
    'Cuándo tomar y despedir gente',
    'Es su criterio de acá en más. 100% es trabajar al tope de lo que puede hacer.',
    [
      campoNumero('u', 'Toma si trabaja a más del, %', criterio.toma ? criterio.toma.uso : 102, 20, 200),
      campoNumero('m', 'durante, en meses', criterio.toma ? criterio.toma.meses : 2, 1, 24),
      campoNumero('v', 'Despide si trabaja a menos del, %. Con 0, nunca', criterio.echa ? criterio.echa.uso : 0, 0, 100),
      campoNumero('k', 'durante, en meses', criterio.echa ? criterio.echa.meses : 3, 1, 24)
    ],
    valores =>
      Motor.decide(
        A,
        id,
        { planta: { toma: { uso: valores.u, meses: valores.m }, despide: valores.v ? { uso: valores.v, meses: valores.k } : 'nunca' } },
        true
      ).length > 0,
    { no: 'Nadie dirige este lugar hoy.' }
  );
  if (A.a[id].cri)
    agrega('Personal', 'sincri', 'Volver a la regla de siempre para la gente', 'Olvida el criterio que tenía.', 0, () =>
      Motor.olvida(A, id)
    );
}
function agregaPrestamosDeBanco(agrega, id) {
  const clientes = [...Motor.hogaresHabitados(A), ...Motor.firmas(A)].filter(q => A.a[q].bank === id && !A.a[q].shut && q !== 'h19'),
    opcionesCliente = lista => lista.map(q => [q, A.a[q].n]).sort((x, y) => x[1].localeCompare(y[1])),
    deudores = clientes.filter(q => Motor.debe(A.a[q]) > 5);
  agrega(
    'Capital',
    'leda',
    'Prestarle a alguien',
    'A un cliente suyo, hasta donde sus reglas y lo que gana ese cliente lo permitan.',
    [campoOpciones('q', 'A quién', opcionesCliente(clientes)), campoPesos('x', 'Pesos', 1e6)],
    v => Motor.presta(A, v.q, enUnidades(v.x)) > 0,
    { no: 'No le puede prestar más.' }
  );
  if (deudores.length)
    agrega(
      'Capital',
      'perdona',
      'Perdonar una deuda',
      'La pérdida es del banco.',
      [campoOpciones('q', 'A quién', opcionesCliente(deudores)), campoPesos('x', 'Pesos', 1e6)],
      v => Motor.perdona(A, v.q, enUnidades(v.x)) > 0
    );
}
function dondeSeTrata() {
  const lugares = [
    ['hospital', 'gratis en el hospital'],
    ['clinica', 'pagos en la clínica']
  ].filter(([papel]) => !faltaLugar(Motor.PAPEL[papel]));
  return lugares.length ? `Turnos semanales: ${lugares.map(([, texto]) => texto).join(', ')}.` : 'En este pueblo no hay dónde tratarse.';
}
function agregaFinanciacion(agrega, id) {
  if (faltaLugar(Motor.PAPEL.instituto)) return; // nadie usaría esa plata
  agrega(
    'Capital',
    'finan',
    'Financiar una investigación',
    'Le da plata al instituto para un tema que le sirve.',
    [
      campoPesos('x', 'Pesos', 5e6),
      campoOpciones('k', 'Tema', [
        ['', 'Lo que vaya apareciendo'],
        ...Object.entries(Motor.AVA)
          .filter(([k]) => A.sci.av[k] === undefined)
          .map(([k, x]) => [k, x[0]])
      ])
    ],
    v => Motor.financiaCiencia(A, id, enUnidades(v.x), v.k),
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
const ordenDelGrupo = grupo => ORDEN.indexOf(grupo) + 1 || 99,
  actosPosibles = id =>
    actos(id)
      .map((a, i) => [a, i])
      .sort((x, y) => ordenDelGrupo(x[0].g) - ordenDelGrupo(y[0].g) || x[1] - y[1])
      .map(x => x[0]);

const viveHecho = (hecho, quien, valor) => Motor.pasaEnLaVida(A, hecho, quien, valor);

function agregaClima(agrega, clave, nombre, ayuda, lote) {
  agrega('Clima', clave, nombre, ayuda, 0, () => Motor.cambiaElClima(A, clave, lote), { m: 1 });
}
function agregaViaje(agrega, casa, ids) {
  agrega(
    'Viajes',
    'viaje',
    'Irse de vacaciones',
    'Gasta en dólares y mientras tanto no trabaja ni compra acá.',
    [
      { k: 'i', l: 'Sale', t: 'date', v: fechaISO(A.day + 7), a: fechaISO(A.day + 1) },
      { k: 'o', l: 'Vuelve', t: 'date', v: fechaISO(A.day + 21), a: fechaISO(A.day + 2) },
      campoOpciones(
        'v',
        'En qué viaja',
        Object.entries(Motor.VIA)
          .filter(([k]) => k !== 'auto' || Motor.autoAnda(A.a[casa]))
          .map(([k, x]) => [k, x[0]]),
        'avion'
      )
    ],
    v => Motor.plan(A, casa, ids, Motor.diaDeLaFecha(v.i), Motor.diaDeLaFecha(v.o), v.v),
    { no: 'Revisá las fechas: tiene que volver después de salir.' }
  );
}
function actos(id) {
  const lista = [],
    agrega = (grupo, i, nombre, ayuda, campos, hace, extra = {}) =>
      lista.push({ g: grupo, id: i, l: nombre, h: ayuda, f: campos || [], go: hace, ...extra }),
    queEs = tipo(id);
  if (queEs === 'auto') {
    const casa = id.slice(5);
    return actos(casa).filter(x => x.g === 'Auto y seguros');
  }
  if (queEs === 'persona') {
    actosDePersona(lista, agrega, id);
    return lista;
  }
  if (queEs === 'gob') agregaBarriosDelEstado(agrega);
  if (id === 'inmo' && A.pro.reg === 'priv' && A.bar.k < 3 && !A.bar.ob) agregaSociosDeBarrio(agrega);
  if (queEs === 'hogar' && Motor.BARRIO.includes(id) && A.bar.cal === 1 && !A.bar.pav) agregaJuntaDeVecinos(agrega);
  if (queEs === 'hogar') agregaCasaParaHijo(agrega, id);
  if (queEs === 'hogar') actosDeCasa(agrega, id);
  else if (queEs === 'terreno') actosDeTerreno(agrega, id);
  else if (queEs === 'vacia') actosDeCasaVacia(agrega, id);
  else if (queEs === 'empresa' || queEs === 'banco' || queEs === 'gob' || queEs === 'bc') actosDeEntidad(agrega, id, queEs);
  else if (queEs === 'iglesia') actosDeIglesia(agrega);
  else if (queEs === 'lote' || queEs === 'vaca') actosDeCampo(agrega, id, queEs);
  else if (queEs === 'puerto' || queEs === 'ext' || queEs === 'aero') actosDeComercio(agrega, queEs);
  else if (queEs === 'bolsa') actosDeBolsa(agrega);
  else if (queEs === 'inst') actosDeInstituto(agrega);
  else if (queEs === 'cong') actosDeCongreso(agrega);
  else if (queEs === 'censo') actosDeCenso(agrega);
  else if (queEs === 'hosp' || queEs === 'esc' || queEs === 'comi') actosDeServicio(agrega, queEs);
  else if (queEs === 'calle') actosDeCalle(agrega);
  else if (queEs === 'plaza') actosDePlaza(agrega);
  return lista;
}
function actosDePersona(lista, agrega, id) {
  const elegida = persona(id),
    casa = elegida && elegida.h;
  if (!elegida) return;
  const esCura = elegida.job === 'igl' || elegida.fijo;
  agregaSalidasDelEmpleo(agrega, id, elegida, esCura);
  if (elegida.w && Motor.jefeDe(A, elegida)) agregaPedidoDeAumento(lista, agrega, elegida);
  agregaCambiosDeTrabajo(agrega, id, elegida, esCura);
  agregaSaludDePersona(agrega, id, elegida);
  agregaFamiliaDePersona(agrega, id, elegida, esCura);
  agregaViaje(agrega, casa, [elegida.id]);
  agregaPlataDePersona(agrega, id, elegida, esCura);
}
function agregaSalidasDelEmpleo(agrega, id, elegida, esCura) {
  const adulto = elegida.age >= 18;
  const noSeEcha = elegida.job && Motor.sinDespido(A, elegida.job);
  if (elegida.job && !esCura)
    agrega(
      'Trabajo',
      'despide',
      'Que lo despidan',
      'Pierde el empleo y sale a buscar otro.',
      0,
      () => !noSeEcha && viveHecho('despide', id),
      { m: 1, no: noSeEcha ? 'Una ley prohíbe despedir en ese lugar.' : 'No se lo puede despedir.' }
    );
  if (elegida.job && Motor.suelto(elegida))
    agrega('Trabajo', 'renuncia', 'Renunciar', 'Deja su puesto y busca otro. El lugar decide si lo reemplaza.', 0, () =>
      Motor.renuncia(A, elegida)
    );
  if (!elegida.job && adulto && Motor.suelto(elegida))
    agrega(
      'Trabajo',
      'busca',
      elegida.t === 'activo' ? 'Dejar de buscar trabajo' : 'Salir a buscar trabajo',
      elegida.t === 'activo' ? 'Se queda en la casa. La familia vive con lo que entre.' : 'Manda currículums y acepta lo que le convenga.',
      0,
      () => Motor.buscar(A, elegida, elegida.t !== 'activo'),
      { m: 1 }
    );
}
function agregaPedidoDeAumento(lista, agrega, elegida) {
  const jefe = Motor.jefeDe(A, elegida);
  agrega(
    'Trabajo',
    'aumento',
    'Pedir un aumento',
    `Se lo pide a ${nombreCompleto(jefe)}, que puede decirle que no.`,
    [campoNumero('n', 'Cuánto pide, en %', 10, 1, 30)],
    valores => {
      const respuesta = Motor.pideAumento(A, elegida, valores.n);
      accion.no = respuesta ? `${respuesta.j.n} le dijo que no: ${respuesta.q}.` : 'No tiene a quién pedírselo.';
      return !!(respuesta && respuesta.x);
    },
    { m: 1 }
  );
  const accion = lista.at(-1);
}
function agregaCambiosDeTrabajo(agrega, id, elegida, esCura) {
  const adulto = elegida.age >= 18;
  if (adulto && !esCura)
    agrega(
      'Trabajo',
      'trabajo',
      elegida.job ? 'Pasar a otro trabajo' : 'Darle un trabajo',
      'Cobra lo que se paga en ese lugar.',
      [campoOpciones('e', 'Dónde', otrasEmpresas(elegida.job))],
      v => Motor.pasaAOtroTrabajo(A, elegida, v.e),
      { m: 1, no: 'Ese lugar no lo puede tomar.' }
    );
  if (adulto && (elegida.t === 'activo' || elegida.t === 'inactivo') && !esCura)
    agrega('Trabajo', 'jubila', 'Que se jubile', 'Deja su puesto y el empleador busca reemplazo.', 0, () => viveHecho('jubila', id), {
      m: 1
    });
  if (elegida.job && !esCura)
    agrega('Trabajo', 'accidente', 'Accidente de trabajo', 'Cobra una indemnización y no trabaja por un tiempo.', 0, () =>
      viveHecho('accidente', id)
    );
}
function agregaSaludDePersona(agrega, id, elegida) {
  if (!elegida.sick)
    agrega(
      'Salud',
      'enfermo',
      'Que se enferme',
      'No trabaja ni estudia, y el hogar gasta en remedios.',
      [campoNumero('n', 'Meses', 2, 1, 24)],
      v => viveHecho('enfermo', id, v.n),
      { m: 1 }
    );
  else
    agrega(
      'Salud',
      'sana',
      'Que se cure',
      'Vuelve a lo suyo mañana.',
      0,
      () => {
        elegida.sick = 0;
        delete elegida.tx;
        return true;
      },
      { m: 1 }
    );
  if (!elegida.tx)
    agrega(
      'Salud',
      'trata',
      'Que necesite tratamiento',
      `${dondeSeTrata()} Sin turno no mejora.`,
      [campoNumero('n', 'Semanas', 8, 1, 40)],
      v => viveHecho('trata', id, v.n)
    );
  if (!elegida.fijo)
    agrega(
      'Salud',
      'muerte',
      'Que muera',
      'Deja su puesto y, si era la última persona adulta de la casa, una herencia.',
      0,
      () => viveHecho('muerte', id),
      { m: 1, d: 1 }
    );
}
function agregaFamiliaDePersona(agrega, id, elegida, esCura) {
  const adulto = elegida.age >= 18;
  const casa = elegida.h;
  if (adulto && elegida.age < 50 && !elegida.fijo)
    agrega('Familia', 'hijo', 'Que tenga un hijo', 'Una boca más, tres meses de licencia y más gasto. A los 18 busca trabajo.', 0, () =>
      viveHecho('hijo', casa)
    );
  if (adulto && !esCura)
    agrega('Familia', 'seva', 'Que se vaya del pueblo', 'Se lleva sus ahorros.', 0, () => viveHecho('seva', id), {
      d: 1,
      no: 'No se va: tiene empresa, tierra o casas para alquilar, o es menor.'
    });
}
function agregaPlataDePersona(agrega, id, elegida, esCura) {
  const adulto = elegida.age >= 18;
  const casa = elegida.h;
  if (adulto && !esCura && Motor.lotesLibres(A).length)
    agrega(
      'Plata',
      'negocio',
      'Abrir un negocio en el barrio',
      'Su casa pone la plata para los dos primeros meses, ocupa un local libre y sale a buscar gente. Queda como dueña.',
      [
        campoOpciones(
          'r',
          'De qué',
          Motor.PROPIO.map(r => [r, Motor.BARRIAL[r]])
        )
      ],
      v => !!Motor.abreNegocio(A, casa, v.r),
      { m: 1, no: 'No le alcanza la plata para abrirlo.' }
    );
  agrega('Plata', 'loto', 'Que gane el loto', 'El premio viene de afuera.', [campoPesos('x', 'Premio en pesos', 3e8, 1e6)], v =>
    viveHecho('loto', id, enUnidades(v.x))
  );
  if (!elegida.fijo)
    agrega(
      'Alimentación',
      'dieta',
      'Cambiar su alimentación',
      'Vegetariana, saludable o solo con productos de acá. Cambia qué compra, y con eso qué produce el campo y qué se importa.',
      [campoOpciones('d', 'Alimentación', oDieta(), 'veg')],
      v => viveHecho('canasta', id, v.d)
    );
  agrega('Alimentación', 'canasta', 'Editar su canasta', 'Producto por producto, cuánto consume.', 0, null, { ir: 'canasta' });
}
function agregaBarriosDelEstado(agrega) {
  if (Motor.hogares(A).some(h => A.a[h].sin))
    agrega(
      'Barrio',
      'urba',
      'Urbanizar la villa',
      'Un año de obras que paga el Estado: luz, agua, gas, cloacas, calles y la escritura para quien vive ahí.',
      0,
      () => Motor.urbaniza(A),
      { m: 1, no: 'La obra ya está en marcha.' }
    );
  if (A.bar.k < 3 && !A.bar.ob)
    agrega(
      'Barrio',
      'loteo',
      'Abrir un barrio nuevo',
      `Cuatro terrenos sobre la ruta, con luz, agua, gas y cloacas. Se licita y cuesta cerca de $ ${plataAbreviada(Motor.valeLoteo(A))}.`,
      0,
      () => Motor.loteo(A),
      { no: 'Hoy ninguna constructora puede hacerlo.' }
    );
  if (A.bar.cal === 1 && !A.bar.pav)
    agrega(
      'Barrio',
      'asfa',
      'Asfaltar la calle del barrio nuevo',
      `Se licita y cuesta cerca de $ ${plataAbreviada(Motor.valeAsfalto(A))}.`,
      0,
      () => Motor.asfalta(A),
      { no: 'Hoy ninguna constructora puede hacerlo.' }
    );
}
function agregaSociosDeBarrio(agrega) {
  agrega(
    'Barrio',
    'socios',
    'Juntar socios y abrir un barrio',
    `Entre los que tengan plata compran tierra sobre la ruta y abren cuatro terrenos para vender. Cada parte sale cerca de $ ${plataAbreviada(Motor.aporteDeCadaSocio(A))}.`,
    0,
    () => {
      const socios = Motor.sociosDelBarrio(A);
      return !!socios && Motor.loteo(A, socios);
    },
    { no: 'Hoy no hay quién ponga la plata.' }
  );
}
function agregaJuntaDeVecinos(agrega) {
  agrega(
    'Barrio',
    'junta',
    'Juntarse con los vecinos para asfaltar',
    `Sale cerca de $ ${plataAbreviada(Motor.valeAsfalto(A))} entre todos los que quieran poner, en doce cuotas.`,
    0,
    () => {
      const vecinos = Motor.vecinos(A);
      return !!vecinos && Motor.asfalta(A, vecinos);
    },
    { no: 'Se juntaron, pero no llegan a pagarlo.' }
  );
}
function agregaCasaParaHijo(agrega, id) {
  const j = Motor.sinCasa(A)
      .filter(p => p.h === id)
      .sort((x, y) => y.age - x.age)[0],
    terreno = Motor.terrenosVacios(A)[0];
  if (j && terreno)
    agrega(
      'Familia',
      'casita',
      `Hacerle una casa a ${j.n}`,
      `Compran un terreno y encargan una casa chica, en 14 cuotas. Si no alcanza, piden un crédito.`,
      0,
      () => Motor.casaHijo(A, id, j, terreno),
      { no: 'No llegan a pagarla y el banco no les presta.' }
    );
}
function actosDeCasa(agrega, id) {
  const cuenta = A.a[id],
    autoAndando = Motor.autoAnda(cuenta),
    auto = cuenta.dur.auto;
  agregaComunidad(agrega, id, cuenta);
  agregaAhorros(agrega, id, cuenta);
  credito(agrega, id);
  agregaGastoDeCasa(agrega, id, cuenta);
  if (id !== 'h19') agregaInversionesDeCasa(agrega, id);
  agregaRegaloYNegocio(agrega, id);
  agregaAutoDeCasa(agrega, id, cuenta, auto, autoAndando);
  agregaPercancesDeCasa(agrega, id, cuenta);
  agregaViviendasDeCasa(agrega, id, cuenta);
  agregaVidaDeCasa(agrega, id, cuenta);
  agregaConsumoDeCasa(agrega, id);
}
function agregaComunidad(agrega, id, cuenta) {
  if (id !== 'h19' && id !== 'h41')
    agrega(
      'Comunidad',
      'comu',
      cuenta.cat ? 'Salir de la comunidad católica' : 'Entrar a la comunidad católica',
      cuenta.cat ? 'Deja de aportar y de recibir.' : 'Comparte y recibe según las reglas de la comunidad.',
      0,
      () => {
        Motor.cambiaLaComunidadDe(A, id);
        return true;
      },
      { m: 1 }
    );
}
function agregaAhorros(agrega, id, cuenta) {
  const meta = Motor.conMeta(A, cuenta),
    invertibles = Motor.firmas(A)
      .filter(f => !A.a[f].shut && A.own[f] && !A.pro.wk[f] && A.a[f].k === 'empresa')
      .map(f => [f, A.a[f].n])
      .sort((x, y) => x[1].localeCompare(y[1]));
  agrega(
    'Plata',
    'ahorra',
    'Ahorrar todos los meses',
    `Aparta esa plata antes de gastar. Primero come y paga las cuentas.${meta ? ` Hoy aparta $ ${plataAbreviada(meta.x)}.` : ''}`,
    [
      campoPesos('x', 'Pesos por mes', 1e5 * Math.max(1, Math.round((cuenta.y * Motor.PESO * 0.1) / 1e5))),
      campoNumero('n', 'Meses', 12, 1, 60)
    ],
    v => Motor.ahorra(A, id, enUnidades(v.x), v.n),
    { m: 1 }
  );
  if (meta) agrega('Plata', 'noahorra', 'Dejar de apartar plata', 'Vuelve a gastar según su criterio.', 0, () => Motor.ahorra(A, id, 0));
  agrega(
    'Plata',
    'pasa',
    'Cambiar dónde guarda sus ahorros',
    'En el banco, en efectivo o en dólares.',
    [
      campoPesos('x', 'Pesos', 1e6),
      campoOpciones('a', 'A dónde', [
        ['usd', 'Dólares'],
        ['cash', 'Efectivo en la casa'],
        ['ban', 'El banco']
      ])
    ],
    v => Motor.mudaPlata(A, id, enUnidades(v.x), v.a) > 0,
    { no: 'No tiene esa plata.' }
  );
  if (id !== 'h19' && A.pro.reg === 'priv' && invertibles.length)
    agrega(
      'Plata',
      'socio',
      'Invertir en una empresa',
      'Pone plata para que se amplíe y se queda con una parte. Después cobra lo que se reparta.',
      [campoOpciones('f', 'Cuál', invertibles), campoPesos('x', 'Pesos', 5e6), fComo()],
      v => Motor.socio(A, id, v.f, enUnidades(v.x), v.c) > 0,
      { m: 1, no: 'No tiene esa plata ni un banco que se la preste.' }
    );
}
function agregaGastoDeCasa(agrega, id, cuenta) {
  const gastoHoy = Math.round(Motor.gastoDe(A, cuenta)[0] * 100);
  agrega(
    'Consumo',
    'gasto',
    'Con qué criterio gastan',
    'Vale para todos en la casa, hasta que lo cambien.',
    [
      campoNumero('g', 'De cada $100 que entran, gastan', gastoHoy, 30, 130),
      campoNumero('m', 'Si tienen guardado para menos de, en meses', 2, 0, 24),
      campoNumero('k', 'gastan', Math.max(30, gastoHoy - 10), 30, 130)
    ],
    valores =>
      Motor.decide(
        A,
        id,
        { gasto: { de100: valores.g, si: valores.m ? [{ m: 'guardado', o: '<', x: valores.m, de100: valores.k }] : [] } },
        true
      ) && true
  );
  if (Motor.deLaCasa(A, id).some(p => p.cri))
    agrega('Consumo', 'sincri', 'Volver a la forma de gastar de siempre', 'Olvidan el criterio que tenían.', 0, () => Motor.olvida(A, id));
}
function agregaInversionesDeCasa(agrega, id) {
  const cotizan = Object.keys(A.bol.on).filter(f => Motor.cotizaEnBolsa(A, f)),
    propias = cotizan.filter(f => A.own[f][id] > 0.0005),
    opcionesFirma = lista => lista.map(f => [f, A.a[f].n]).sort((x, y) => x[1].localeCompare(y[1])),
    lotesAjenos = A.land.o
      .map((o, k) => [k, `Lote ${k + 1}, de ${A.a[o] ? A.a[o].n : 'afuera'}`, o])
      .filter(x => x[2] !== id)
      .map(x => x.slice(0, 2));
  if (cotizan.length && A.pro.reg === 'priv')
    agrega(
      'Plata',
      'acc',
      'Comprar acciones',
      'A quienes quieran vender. Pedir muchas las hace subir.',
      [campoOpciones('f', 'De quién', opcionesFirma(cotizan)), campoPesos('x', 'Pesos', 1e6)],
      v => Motor.compraAcc(A, id, v.f, enUnidades(v.x)) > 0,
      { no: 'No tiene esa plata o nadie vende.' }
    );
  if (propias.length)
    agrega(
      'Plata',
      'vacc',
      'Vender acciones',
      'A quien las vea baratas. Ofrecer muchas las hace bajar.',
      [campoOpciones('f', 'De quién', opcionesFirma(propias)), campoPesos('x', 'Pesos', 1e6)],
      v => Motor.vendeAcc(A, id, v.f, enUnidades(v.x)) > 0,
      { no: 'Hoy nadie las quiere comprar.' }
    );
  if (A.pro.reg === 'priv' && lotesAjenos.length)
    agrega(
      'Plata',
      'lote',
      'Comprar un lote de campo',
      `Vale $ ${plataAbreviada(A.land.p)} y después cobra arriendo.`,
      [campoOpciones('k', 'Cuál', lotesAjenos)],
      v => Motor.compraLote(A, +v.k, id),
      { no: 'No le alcanza la plata.' }
    );
  agrega(
    'Comunidad',
    'dona',
    'Donar a la parroquia',
    'Por única vez, de lo que tiene en el banco.',
    [campoPesos('x', 'Pesos', 1e5)],
    v => Motor.donar(A, id, enUnidades(v.x)) > 0,
    { no: 'No tiene plata en el banco.' }
  );
}
function agregaRegaloYNegocio(agrega, id) {
  agrega(
    'Plata',
    'mano',
    'Que le dé plata a otro hogar',
    'Sale de sus ahorros.',
    [
      campoOpciones('t', 'A quién', otrosHogares(id)),
      campoPesos('x', 'Pesos', 1e6),
      campoOpciones('p', 'Cómo', [
        ['1', 'Préstamo'],
        ['', 'Regalo']
      ])
    ],
    v => Motor.daPlataAOtraCasa(A, id, v.t, enUnidades(v.x), !!v.p) > 0,
    { no: 'No tiene esa plata en el banco.' }
  );
  if (Motor.lotesLibres(A).length)
    agrega(
      'Plata',
      'negocio',
      'Abrir un negocio en el barrio',
      'La casa pone la plata para los dos primeros meses, ocupa un local libre y sale a buscar gente. Queda como dueña.',
      [
        campoOpciones(
          'r',
          'De qué',
          Motor.PROPIO.map(r => [r, Motor.BARRIAL[r]])
        )
      ],
      v => !!Motor.abreNegocio(A, id, v.r),
      { m: 1, no: 'No le alcanza la plata para abrirlo.' }
    );
  agrega('Plata', 'loto', 'Que gane el loto', 'El premio viene de afuera.', [campoPesos('x', 'Premio en pesos', 3e8, 1e6)], v =>
    viveHecho('loto', id, enUnidades(v.x))
  );
}
function agregaAutoDeCasa(agrega, id, cuenta, auto, autoAndando) {
  if (!auto)
    agrega(
      'Auto y seguros',
      'auto',
      'Comprar un auto usado',
      `Cuesta cerca de $ ${plataAbreviada(Motor.precioDelDurable(A, 'auto'))}. Si no le alcanza, en cuotas.`,
      0,
      () => Motor.compraDurable(A, id, 'auto'),
      { m: 1, no: 'No le alcanza ni le prestan lo que falta.' }
    );
  else {
    if (autoAndando)
      agrega(
        'Auto y seguros',
        'choque',
        'Que choque',
        'Con el auto de otro vecino o en la calle.',
        [
          campoOpciones(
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
        v => viveHecho('choque', id, +v.s),
        { m: 1 }
      );
    agrega(
      'Auto y seguros',
      'robo',
      'Que le roben el auto',
      hayAseguradora() ? 'Lo cubre solo el seguro contra todo riesgo.' : 'No hay seguro que lo cubra.',
      0,
      () => viveHecho('robo', id),
      { m: 1 }
    );
    agrega(
      'Auto y seguros',
      'vende',
      'Vender el auto',
      `A otro vecino, por cerca de $ ${plataAbreviada(Motor.precioDeUsado(A, cuenta))}.`,
      0,
      () => Motor.vendeAuto(A, id),
      { no: 'Nadie en el pueblo puede pagarlo al contado.' }
    );
    if (hayAseguradora())
      agrega(
        'Auto y seguros',
        'cober',
        'Cambiar el seguro del auto',
        `Ahora: ${iniciaEnMinuscula(Motor.COVER[Motor.seguroDelAuto(A, cuenta)])}.`,
        [
          campoOpciones(
            'c',
            'Cobertura',
            [...Motor.COVER.map((c, i) => [i, c]), ['', 'Que decida según su bolsillo']],
            Motor.seguroDelAuto(A, cuenta)
          )
        ],
        valores => {
          Motor.cambiaCobertura(A, id, valores.c === '' ? null : +valores.c);
          return true;
        }
      );
  }
  if (cuenta.prop === id && hayAseguradora())
    agrega(
      'Auto y seguros',
      'scasa',
      Motor.homeS(A, cuenta) ? 'Dejar sin seguro la casa' : 'Asegurar la casa',
      'Cubre incendio, techo volado e inundación.',
      0,
      () => {
        Motor.cambiaSeguroDeCasa(A, id, Motor.homeS(A, cuenta) ? 0 : 1);
        return true;
      }
    );
}
function agregaPercancesDeCasa(agrega, id, cuenta) {
  agrega(
    'Casa',
    'incendio',
    'Que se incendie la casa',
    'La arregla una constructora. Sin seguro, la paga el hogar.',
    [
      campoOpciones(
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
    v => viveHecho('incendio', id, +v.s),
    { m: 1 }
  );
  if (cuenta.vaca)
    agrega(
      'Casa',
      'vaca',
      'Que se muera su vaca',
      'Se quedan sin la leche de cada día y sin lo que venden. Si juntan la plata, compran otra.',
      0,
      () => Motor.muereVaca(A, id),
      { m: 1 }
    );
  if (cuenta.dur.hela)
    agrega(
      'Casa',
      'hela',
      'Que se rompa la heladera',
      'Se echa a perder parte de la comida y, hasta comprar otra, se tira más.',
      0,
      () => Motor.rompeHeladera(A, id),
      { m: 1 }
    );
}
function agregaViviendasDeCasa(agrega, id, cuenta) {
  if (cuenta.alq)
    agrega(
      'Casa',
      'compra',
      'Comprar la casa que alquila',
      `Vale $ ${plataAbreviada(Motor.valorDeCasa(A, id))}.`,
      0,
      () => Motor.compraUnaCasa(A, id, id),
      { no: 'No le alcanza y ningún banco le presta lo que falta.' }
    );
  const casasVacias = Motor.casasLibres(A).filter(h => A.a[h].prop !== id),
    terrenos = Motor.terrenosVacios(A);
  if (casasVacias.length)
    agrega(
      'Casa',
      'inver',
      'Comprar una casa para alquilar',
      `Hay ${casasVacias.length} ${casasVacias.length > 1 ? 'vacías' : 'vacía'}.`,
      0,
      () => casasVacias.some(h => Motor.compraUnaCasa(A, h, id)),
      { no: 'No le alcanza la plata.' }
    );
  if (terrenos.length)
    agrega(
      'Casa',
      'finde',
      'Hacerse una casa de fin de semana',
      `Construir cuesta cerca de $ ${plataAbreviada(Motor.costoDeObra(A) * 0.6)}, en 14 cuotas.`,
      0,
      () => Motor.empiezaUnaObra(A, terrenos[0], id, 1),
      { no: 'No tiene para el terreno y las primeras cuotas.' }
    );
}
function agregaVidaDeCasa(agrega, id, cuenta) {
  if (id !== 'h41')
    agrega('Familia', 'hijo', 'Que tengan un hijo', 'Una boca más, tres meses de licencia y más gasto.', 0, () => viveHecho('hijo', id), {
      m: 1,
      no: 'No vive nadie de entre 18 y 50 años.'
    });
  agregaViaje(agrega, id, null);
  if (!cuenta.dur.compu)
    agrega(
      'Familia',
      'compu',
      'Comprar una computadora',
      `Cuesta cerca de $ ${plataAbreviada(Motor.precioDelDurable(A, 'compu'))}. Si no les alcanza, en cuotas.`,
      0,
      () => Motor.compraDurable(A, id, 'compu'),
      { no: 'No les alcanza ni les prestan lo que falta.' }
    );
  if (id !== 'h41')
    agrega(
      'Alimentación',
      'dieta',
      'Cambiar la alimentación de la casa',
      'Vegetariana, saludable o solo con productos de acá.',
      [campoOpciones('d', 'Alimentación', oDieta(), 'veg')],
      v => viveHecho('canasta', id, v.d)
    );
}
function agregaConsumoDeCasa(agrega, id) {
  agrega('Consumo', 'acopio', 'Adelantar compras', 'Un mes comprando de más por si sube todo, y otro comprando de menos.', 0, () =>
    viveHecho('acopio', id)
  );
  agrega(
    'Consumo',
    'futuro',
    'Cambiar cómo ven el futuro',
    'De −100, miedo, a 100, confianza. Mueve cuánto gastan y se endeudan.',
    [campoNumero('x', 'Ánimo', -80, -100, 100, 5)],
    v => viveHecho('futuro', id, v.x)
  );
  if (id !== 'h41')
    agrega(
      'Consumo',
      'vicio',
      'Un vicio',
      'Parte del ingreso se va en apuestas o consumos antes que en comida.',
      [campoNumero('x', '% del ingreso', 20, 0, 50)],
      v => viveHecho('vicio', id, v.x)
    );
}
function actosDeTerreno(agrega, id) {
  const hayPais = A.border === 'pais';
  agrega(
    'Obra',
    'casa',
    'Construir una casa',
    `Cuesta cerca de $ ${plataAbreviada(Motor.costoDeObra(A))}, en 14 cuotas. La hace la constructora más barata.`,
    [
      campoOpciones('w', 'Quién la paga', [...(hayPais ? [['gob', 'El Estado']] : [['gob', 'El Gobierno']]), ...otrosHogares('')]),
      campoOpciones('f', 'Para qué', [
        ['', 'Para vivir o alquilar'],
        ['1', 'De fin de semana']
      ])
    ],
    v => Motor.empiezaUnaObra(A, id, v.w, v.f),
    { m: 1, no: 'No tiene para el terreno y las primeras cuotas.' }
  );
}
function actosDeCasaVacia(agrega, id) {
  const cuenta = A.a[id];
  agrega(
    'Venta',
    'compra',
    'Venderla',
    `Vale $ ${plataAbreviada(Motor.valorDeCasa(A, id))}. Quien la compra la pone en alquiler.`,
    [
      campoOpciones(
        'w',
        'A quién',
        otrosHogares(cuenta.prop, h => A.a[h].dep > Motor.valorDeCasa(A, id))
      )
    ],
    v => Motor.compraUnaCasa(A, id, v.w),
    { m: 1, no: 'Nadie tiene esa plata al contado.' }
  );
  agrega('Venta', 'llegan', 'Que lleguen familias de afuera', 'Una por cada casa vacía.', 0, () => Motor.sacude(A, 'joven'), { m: 1 });
}
function actosDeEntidad(agrega, id, queEs) {
  const cuenta = A.a[id],
    hayPais = A.border === 'pais';
  const cuantos = Motor.empleadosDe(A, id).length,
    esPublico = queEs === 'gob' || queEs === 'bc';
  if (queEs === 'banco' && !cuenta.shut) agregaCorrida(agrega, id);
  if (!cuenta.shut && !esPublico) agregaContratacion(agrega, id);
  if (!cuenta.shut && cuantos && queEs !== 'bc') agregaDespido(agrega, id);
  if (!cuenta.shut && cuantos) agregaJefatura(agrega, id, esPublico);
  if ((queEs === 'empresa' || queEs === 'banco') && !cuenta.shut) duenio(agrega, id);
  if (queEs === 'empresa') actosDeEmpresa(agrega, id, cuenta, cuantos);
  if (id === 'super') agregaPanico(agrega);
  if (id === 'coop' || id === 'estan') agregaCampoEntero(agrega, id);
  if (id === 'obra' || id === 'obr2') agregaAlbaniles(agrega);
  agregaRoturas(agrega, id);
  agregaPrecios(agrega, id, cuenta);
  if (esPublico && hayPais) agregaManejoDelDolar(agrega);
  if (id === 'bc' && hayPais) agregaSaltosDelDolar(agrega);
  if (id === 'bc') agregaBancoCentral(agrega);
  if (id === 'gob') {
    delEstado(agrega);
    agregaPlataDelEstado(agrega);
    agregaObrasDelEstado(agrega, hayPais);
  }
}
function agregaCorrida(agrega, id) {
  const corrida = A.runs.banco;
  if (!corrida)
    agrega(
      'Corrida',
      'corrida',
      'Empezar una corrida',
      'Un rumor: algunos clientes van a sacar la plata. Si familiares, amigos y compañeros los ven, puede contagiarse.',
      [campoNumero('n', '% de sus clientes que empieza', 20, 5, 100, 5)],
      v => Motor.empiezaRumor(A, 'banco', id, v.n),
      { m: 1 }
    );
}
function agregaContratacion(agrega, id) {
  agrega(
    'Personal',
    'contrata',
    'Salir a contratar',
    'Pide gente y ofrece un sueldo. Si no aparece nadie, sube la oferta.',
    [campoNumero('n', 'Puestos', 1, 1, 8)],
    valores => {
      Motor.ponRegla(A, 'pla', Math.min(8, Motor.reglaPara(A, 'pla', id) + valores.n), id);
      return true;
    },
    { m: 1 }
  );
}
function agregaDespido(agrega, id) {
  const echables = Motor.empleadosDe(A, id).filter(p => p.pos !== 'Intendente');
  if (echables.length)
    agrega(
      'Personal',
      'echa',
      'Despedir a alguien',
      'Sale a buscar otro trabajo.',
      [campoOpciones('p', 'A quién', oGente(echables))],
      v => !Motor.sinDespido(A, id) && viveHecho('despide', v.p),
      { m: 1, no: Motor.sinDespido(A, id) ? 'Una ley prohíbe despedir en este lugar.' : 'No se lo puede despedir.' }
    );
}
function agregaJefatura(agrega, id, esPublico) {
  const aSueldo = Motor.empleadosDe(A, id).filter(p => p.w && Motor.leManda(A, id, p)),
    jefe = Motor.jefe(A, id),
    subordinados = aSueldo.filter(p => p !== jefe);
  if (aSueldo.length)
    agrega(
      'Personal',
      'sueldo',
      'Cambiarle el sueldo a alguien',
      'Es entre esa persona y quien dirige: al resto no le cambia.',
      [
        campoOpciones(
          'p',
          'A quién',
          aSueldo.map(p => ['p' + p.id, `${nombreCompleto(p)}, ${montoEnPesos(p.w)}`])
        ),
        campoNumero('n', 'Cuánto, en %', 10, -15, 30)
      ],
      v => !!Motor.reSueldo(A, persona(v.p), v.n),
      { m: 1, no: 'Ya cobra el mínimo.' }
    );
  if (!esPublico && subordinados.length)
    agrega(
      'Personal',
      'encarga',
      'Poner a alguien a cargo',
      'Pasa a dirigir: arregla los sueldos y decide sobre el resto.',
      [campoOpciones('p', 'A quién', oGente(subordinados))],
      v => Motor.encarga(A, id, persona(v.p)),
      { m: 1, no: 'Ya está a cargo.' }
    );
}
function actosDeEmpresa(agrega, id, cuenta, cuantos) {
  if (Motor.rubro(id) !== id && !cuenta.shut)
    agrega(
      'Capital',
      'cierraneg',
      'Cerrar el negocio',
      'Paga lo que debe, quien es dueño se queda con lo que sobra y su gente sale a buscar trabajo. El local queda libre.',
      0,
      () => Motor.cierraNegocio(A, id),
      { m: 1 }
    );
  agrega(
    'Capital',
    'ied',
    'Inversión de afuera',
    'Entran dólares y una parte de la empresa pasa a ser de afuera.',
    [
      campoOpciones('k', 'Cómo entra', [
        ['amplia', 'Pone plata para ampliarla'],
        ['compra', 'Les compra acciones a los dueños']
      ]),
      campoNumero('x', 'Dólares', 20000, 1000, 1e8, 1000)
    ],
    v => Motor.invierteDesdeAfuera(A, id, v.k, v.x / Motor.USDK),
    { no: 'El monto es muy chico o la empresa ya es toda de afuera.' }
  );
  agregaIncendioDeEmpresa(agrega, id, cuenta);
  if (cuantos)
    agrega('Percances', 'acc', 'Accidente de trabajo', 'A una de las personas que trabajan acá.', 0, () =>
      viveHecho('accidente', 'p' + Motor.empleadosDe(A, id)[A.day % cuantos].id)
    );
}
function agregaIncendioDeEmpresa(agrega, id, cuenta) {
  agrega(
    'Percances',
    'dano',
    'Que tenga un incendio',
    'Pierde máquinas hasta que las arregla.',
    [
      campoOpciones(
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
    valores => {
      Motor.danaEmpresa(A, id, cuenta.costM * valores.s, 'Incendio');
      return true;
    },
    { m: 1 }
  );
}
function agregaPanico(agrega) {
  agrega(
    'Comportamientos masivos',
    'panico',
    'Compras de pánico',
    'Un rumor: salen a vaciar las góndolas.',
    [campoNumero('n', '% de hogares que empieza', 25, 5, 100, 5)],
    v => Motor.empiezaRumor(A, 'super', '', v.n),
    { m: 1, no: 'Ya está pasando.' }
  );
}
function agregaCampoEntero(agrega, id) {
  hacienda(agrega, id);
  ['granizo', 'helada', 'sequia'].forEach(clave =>
    agregaClima(agrega, clave, clave === 'sequia' ? 'Sequía' : Motor.CLIMAS[clave][0] + ' en todo el campo', Motor.CLIMAS[clave][1] + '.')
  );
}
function agregaAlbaniles(agrega) {
  agrega(
    'Personal',
    'albaniles',
    'Que lleguen albañiles',
    'Buscan trabajo y paran en casas del pueblo. Si sobran, su sueldo afloja.',
    [campoNumero('n', 'Cuántos', 8, 1, 20)],
    v => Motor.traeGenteDeOficio(A, 'Albañil', v.n),
    { m: 1 }
  );
}
function agregaRoturas(agrega, id) {
  const rompe = (clave, nombre, ayuda) => agrega('Percances', clave, nombre, ayuda, 0, () => Motor.falla(A, clave), { m: 1 });
  if (id === 'luz') {
    rompe('turbina', 'Que se rompa una turbina', 'Genera menos de la mitad por mes y medio.');
    rompe('linea', 'Que se corte la línea de afuera', 'Por cinco semanas no se puede comprar energía.');
    agregaClima(agrega, 'sequia', 'Sequía', 'Entra poca agua al embalse y el campo rinde menos.');
  }
  if (id === 'agua') {
    rompe('bomba', 'Que se rompa una bomba', 'Llega cerca de la mitad del agua por cinco semanas.');
    rompe('rio', 'Que el río venga contaminado', 'La planta no alcanza a limpiarlo por mes y medio.');
  }
  if (id === 'gas') rompe('barco', 'Que el barco se demore', 'No llega gas por dos meses.');
}
function agregaPrecios(agrega, id, cuenta) {
  if (!cuenta.shut && Motor.ponePx(id))
    agrega(
      'Precios',
      'precio',
      'Subir o bajar sus precios',
      'Sobre lo que les pondría hoy. Si hay una ley de precios, manda la ley.',
      [campoNumero('n', 'Cuánto, en %', 5, -50, 100)],
      v => Motor.decide(A, id, { precio: v.n }, true).length > 0,
      { m: 1, no: 'Ya están en el tope.' }
    );
  if (id === 'super' || Motor.AJUSTES_POSIBLES.serv().includes(id))
    agrega('Precios', 'aju', 'Elegir si ajusta por precio o por cantidad', 'Qué se mueve cuando piden más de lo que hay.', 0, null, {
      ir: 'aju',
      m: 1
    });
}
function agregaManejoDelDolar(agrega) {
  const dolarHoy = Math.round((A.tc / Motor.TC0) * Motor.DOLAR),
    comoVa = Motor.deFlota(A) ? 'Hoy flota' : A.r.cra ? `Hoy sube ${cifra(A.r.cra, 1)}% por mes` : 'Hoy está fijo',
    nota = `${comoVa}, a ${cifra(dolarHoy)}.`; // lo puede definir el Gobierno o el Banco Central
  if (!Motor.deFlota(A))
    agrega(
      'Dólar',
      'dflota',
      'Dejar flotar el dólar',
      `Sube cuando faltan dólares y baja cuando sobran. ${nota}`,
      0,
      () => Motor.dolar(A, 'flota'),
      { m: 1 }
    );
  agrega(
    'Dólar',
    'dfijo',
    'Fijar el precio del dólar',
    `El Banco Central vende y compra a ese precio con sus reservas. ${nota}`,
    [campoNumero('x', 'Cuántos pesos', dolarHoy, 100, 1e6, 5)],
    v => Motor.dolar(A, 'fijo', v.x),
    { m: 1 }
  );
  agrega(
    'Dólar',
    'dsube',
    'Que el dólar suba de a poco',
    `Todos los meses el mismo porcentaje. ${nota}`,
    [campoNumero('x', '% por mes', 2, 0.5, 20, 0.5)],
    v => Motor.dolar(A, 'sube', v.x),
    { m: 1 }
  );
}
function agregaSaltosDelDolar(agrega) {
  agrega(
    'Dólar',
    'deva',
    'Devaluar',
    'El dólar salta de un día para el otro, en todo el país.',
    [campoNumero('n', 'Cuánto sube el dólar, en %', 40, 1, 300)],
    v => Motor.sacude(A, 'deva', v.n),
    { m: 1 }
  );
  agrega(
    'Dólar',
    'cordol',
    'Corrida al dólar',
    'Un rumor: algunos cambian sus ahorros por dólares.',
    [campoNumero('n', '% de hogares que empieza', 20, 5, 100, 5)],
    v => Motor.empiezaRumor(A, 'dolar', '', v.n),
    { m: 1, no: 'Ya está pasando.' }
  );
}
function agregaBancoCentral(agrega) {
  agrega(
    'Plata',
    'plata',
    'Repartir plata nueva',
    'La crea el Banco Central.',
    [campoOpciones('q', 'A quién', [...oQuien(), ...otrosHogares('')]), campoPesos('x', 'Pesos por hogar', 1e6)],
    v => viveHecho('plata', v.q, enUnidades(v.x)),
    { m: 1 }
  );
  const abiertos = Motor.BANKS.filter(b => !A.a[b].shut),
    opcionesBanco = abiertos.map(b => [b, A.a[b].n]),
    corrida = A.runs.banco;
  if (opcionesBanco.length) agregaControlDeBancos(agrega, opcionesBanco, corrida);
}
function agregaControlDeBancos(agrega, opcionesBanco, corrida) {
  agrega(
    'Bancos',
    'encaje',
    'Cambiar cuánto tienen que guardar',
    'De cada depósito, qué parte no puede prestar. Con 100% presta solo plata propia: es la banca que proponía Henry Simons.',
    [campoOpciones('b', 'Banco', [['', 'Los dos'], ...opcionesBanco]), campoNumero('x', '% que guarda', 100, 0, 100, 5)],
    valores => {
      Motor.ponRegla(A, 'enc', valores.x, valores.b || undefined);
      return true;
    },
    { m: 1 }
  );
  if (corrida) {
    if (!corrida.help)
      agrega(
        'Bancos',
        'presta',
        'Prestarle billetes a un banco',
        'Nadie se queda sin su plata y el rumor pierde fuerza. El Central emite.',
        [campoOpciones('b', 'Banco', opcionesBanco)],
        v => Motor.rescataAlBanco(A, v.b, 'presta'),
        { m: 1 }
      );
    agrega(
      'Bancos',
      'retiene',
      'Que los bancos retengan los depósitos',
      'Se corta la corrida, pero nadie puede usar el 70% de lo que tiene.',
      [campoOpciones('b', 'Banco', opcionesBanco)],
      v => Motor.rescataAlBanco(A, v.b, 'retiene'),
      { m: 1 }
    );
  }
  if (opcionesBanco.length > 1)
    agrega(
      'Bancos',
      'cierra',
      'Cerrar un banco',
      'El otro se queda con los clientes. Lo que supera la garantía queda congelado un año.',
      [campoOpciones('b', 'Banco', opcionesBanco)],
      v => (corrida ? Motor.rescataAlBanco(A, v.b, 'cierra') : Motor.shut(A, v.b)),
      { d: 1 }
    );
}
function agregaPlataDelEstado(agrega) {
  agrega(
    'Plata',
    'leda',
    'Darle plata a alguien',
    'Una ayuda a una casa o un subsidio a una empresa. Sale de la caja del Estado; lo que falte se cubre como siempre, con deuda o emisión.',
    [
      campoOpciones('q', 'A quién', [
        ...otrosHogares(''),
        ...Motor.firmas(A)
          .filter(f => !A.a[f].shut)
          .map(f => [f, A.a[f].n])
          .sort((x, y) => x[1].localeCompare(y[1]))
      ]),
      campoPesos('x', 'Pesos', 1e6)
    ],
    v => Motor.ayuda(A, 'gob', v.q, enUnidades(v.x)) > 0
  );
  agrega(
    'Propiedad',
    'regimen',
    'Cambiar de quién son las cosas',
    'Empresas, tierra y casas: privadas, del Estado o de quienes trabajan.',
    0,
    null,
    { ir: 'prop' }
  );
  agrega(
    'Plata',
    'bono',
    'Pagar un bono a cada hogar',
    'Por única vez. Sale de la caja del Estado.',
    [campoPesos('x', 'Pesos por hogar', 1e6)],
    v => Motor.sacude(A, 'bono', enUnidades(v.x)),
    { m: 1 }
  );
}
function agregaObrasDelEstado(agrega, hayPais) {
  agrega(
    'Obra',
    'lici',
    'Licitar más obra pública',
    'Las dos constructoras pasan precio y gana la más barata.',
    [campoPesos('x', 'Pesos por mes', Math.round(((A.r.obp + 1000) * Motor.PESO) / 1e6) * 1e6, 1e6)],
    valores => {
      Motor.ponRegla(A, 'obp', Math.min(6000, enUnidades(valores.x)));
      return true;
    },
    { m: 1 }
  );
  if (Motor.terrenosVacios(A).length)
    agrega('Obra', 'viv', 'Construir una vivienda pública', 'En un terreno libre.', 0, () =>
      Motor.empiezaUnaObra(A, Motor.terrenosVacios(A)[0], 'gob')
    );
  agrega(
    'Obra',
    'compus',
    'Entregar computadoras',
    'A los hogares que no tienen.',
    [campoOpciones('q', 'A quiénes', oQuien())],
    v => viveHecho('compu', v.q),
    { no: 'Ya tienen todos.' }
  );
  if (hayPais)
    agrega(
      'Plata',
      'fmi',
      'Pedir un crédito internacional',
      'Llega en cuatro cuotas, si se cumple la meta fiscal.',
      [campoNumero('x', 'Dólares', 60000, 1000, 1e7, 1000)],
      v => Motor.pideAlFMI(A, v.x / Motor.USDK),
      { no: 'El organismo no presta mientras haya atrasos.' }
    );
}
function actosDeIglesia(agrega) {
  const comunidad = A.com;
  agrega(
    'Plata',
    'leda',
    'Ayudar a una casa',
    'Con lo que juntó de las donaciones.',
    [campoOpciones('q', 'A quién', otrosHogares('h19')), campoPesos('x', 'Pesos', 1e5)],
    v => Motor.ayuda(A, 'igl', v.q, enUnidades(v.x)) > 0,
    { no: 'La parroquia no tiene plata.' }
  );
  agrega(
    'Comunidad',
    'todos',
    'Que entre todo el pueblo',
    'Todos aportan y reciben con las mismas reglas.',
    0,
    () => {
      Motor.cambiaLaComunidadDe(A, 'todos');
      return true;
    },
    { m: 1 }
  );
  agrega(
    'Comunidad',
    'algunos',
    'Volver a la comunidad del comienzo',
    'Los de siempre, y desde ahí se suma o se va gente con el tiempo.',
    0,
    () => {
      Motor.cambiaLaComunidadDe(A, 'algunos');
      return true;
    },
    { m: 1 }
  );
  agrega(
    'Comunidad',
    'nadie',
    'Que no quede nadie',
    'Dejan de ir todos o casi todos. Queda el sacerdote.',
    0,
    () => {
      Motor.cambiaLaComunidadDe(A, 'nadie');
      return true;
    },
    { m: 1 }
  );
  agrega(
    'Comunidad',
    'fondo',
    'Cambiar el fondo común',
    'Qué parte de la diferencia con el promedio se comparte cada mes.',
    [campoNumero('x', '% de la diferencia', 50, 0, 100, 5)],
    v => {
      Motor.ponRegla(A, 'fon', v.x);
      return true;
    },
    { m: 1 }
  );
}
function actosDeCampo(agrega, id, queEs) {
  const lote = loteDe(id),
    rodeo = rodeoDe(lote),
    dueño = A.land.o[lote];
  if (queEs === 'vaca') {
    agrega(
      'Animales',
      'muere',
      'Que muera',
      `En el dibujo hay una cada ${CAB} del rodeo: mueren ${CAB}.`,
      0,
      () => {
        Pueblo.fall(id);
        return Motor.mueveElRodeo(A, rodeo, 'muere', CAB) > 0;
      },
      { m: 1, d: 1 }
    );
  }
  if (queEs === 'vaca' || Pueblo.lotUse(lote) === 'vacas') hacienda(agrega, rodeo);
  ['granizo', 'helada'].forEach(fenomeno =>
    agregaClima(agrega, fenomeno, Motor.CLIMAS[fenomeno][0] + ' en este lote', Motor.CLIMAS[fenomeno][1] + '.', lote)
  );
  agregaClima(agrega, 'sequia', 'Sequía en todo el campo', Motor.CLIMAS.sequia[1] + '.');
  agrega(
    'Tierra',
    'vende',
    'Vender el lote',
    `Hoy vale $ ${plataAbreviada(A.land.p)}. ${faltaLugar(rodeo) ? 'No lo trabaja nadie.' : `Lo sigue trabajando ${rodeo === 'estan' ? 'la estancia' : 'la cooperativa'}, que paga arriendo.`}`,
    [
      campoOpciones('w', 'A quién', [
        ['ext', 'Un inversor de afuera'],
        ...(dueño !== 'estan' && !faltaLugar('estan') ? [['estan', 'Estancia']] : []),
        ...(dueño !== 'coop' && !faltaLugar('coop') ? [['coop', 'Cooperativa']] : []),
        ...otrosHogares(dueño)
      ])
    ],
    v => Motor.compraLote(A, lote, v.w),
    { m: 1, no: 'No le alcanza la plata, o una ley prohíbe venderles a extranjeros.' }
  );
}
function actosDeComercio(agrega, queEs) {
  agrega('Comercio', 'balanza', 'Ver la balanza comercial', 'Qué se vende afuera y qué se compra, bien por bien.', 0, null, {
    ir: 'balanza',
    m: 1
  });
  if (queEs !== 'aero') {
    agrega(
      'Precios de afuera',
      'petro',
      'Se desploma el petróleo',
      'El precio internacional cae a la mitad.',
      0,
      () => Motor.sacude(A, 'petro'),
      { m: 1 }
    );
    agrega(
      'Precios de afuera',
      'wgn',
      'Cambia el precio internacional del gas',
      'Todo el gas se paga en dólares.',
      [campoNumero('x', '% de lo normal', 200, 30, 400, 10)],
      v => {
        Motor.ponRegla(A, 'wgn', v.x);
        return true;
      },
      { m: 1 }
    );
  }
  if (queEs === 'puerto') agregaClima(agrega, 'inundacion', 'Crecida del río', Motor.CLIMAS.inundacion[1] + '.');
  if (queEs === 'aero')
    agrega(
      'Viajes',
      'tur',
      'Que lleguen más turistas',
      'Gastan acá y traen dólares.',
      [campoNumero('x', '% de lo normal', 200, 0, 500, 10)],
      v => {
        Motor.ponRegla(A, 'tur', v.x);
        return true;
      }
    );
}
const hayAseguradora = () => !(A.a[Motor.PAPEL.seguros] || { shut: 1 }).shut;
// la cosecha la vende la estancia y la compra la aceitera: si falta una, no hay trato
const haySociosDelGrano = () => ['estancia', 'aceitera'].every(papel => (cuenta => cuenta && !cuenta.shut)(A.a[Motor.PAPEL[papel]]));
function actosDeBolsa(agrega) {
  const cotizan = Object.keys(A.bol.on).filter(f => Motor.cotizaEnBolsa(A, f)),
    sinCotizar = [...Motor.firmas(A), ...Motor.BANKS].filter(
      f => !A.a[f].shut && !A.bol.on[f] && !A.pro.wk[f] && (A.own[f].gob || 0) < 0.5
    ),
    opcionesFirma = lista => lista.map(f => [f, A.a[f].n]).sort((x, y) => x[1].localeCompare(y[1]));
  if (A.pro.reg === 'priv') agregaRumoresDeBolsa(agrega, cotizan, sinCotizar, opcionesFirma);
  if (!A.bol.gr.fwd && haySociosDelGrano())
    agrega(
      'Granos',
      'futuro',
      'Vender la cosecha por adelantado',
      'La estancia y la aceitera fijan hoy el precio de los próximos meses. Si después cambia, una de las dos sale ganando.',
      [campoNumero('n', 'Meses', 6, 1, 12)],
      v => Motor.vendeAFuturo(A, v.n),
      { m: 1 }
    );
}
function agregaRumoresDeBolsa(agrega, cotizan, sinCotizar, opcionesFirma) {
  agrega(
    'Acciones',
    'sube',
    'Que corra la voz de que van a subir',
    'Todos les ponen más valor por unas semanas. Si suben, otros se suman.',
    [campoNumero('x', 'Fuerza', 40, 5, 100, 5)],
    v => Motor.euforia(A, v.x),
    { m: 1 }
  );
  agrega(
    'Acciones',
    'baja',
    'Que corra la voz de que van a caer',
    'Todos les ponen menos valor por unas semanas.',
    [campoNumero('x', 'Fuerza', 40, 5, 90, 5)],
    v => Motor.euforia(A, -v.x),
    { m: 1 }
  );
  if (sinCotizar.length)
    agrega(
      'Acciones',
      'cotiza',
      'Que una empresa empiece a cotizar',
      'Los dueños venden una parte y cobran ellos.',
      [campoOpciones('f', 'Empresa', opcionesFirma(sinCotizar)), campoNumero('x', '% que venden', 30, 5, 70, 5)],
      v => Motor.empiezaACotizar(A, v.f, v.x),
      { m: 1, no: 'Nadie quiso comprar.' }
    );
  const emisoras = cotizan.filter(f => A.a[f].k === 'empresa');
  if (emisoras.length)
    agrega(
      'Acciones',
      'emite',
      'Que una empresa emita acciones',
      'La plata entra a la empresa, que la usa para crecer. Los dueños de antes quedan con una parte más chica.',
      [campoOpciones('f', 'Empresa', opcionesFirma(emisoras)), campoNumero('x', '% de acciones nuevas', 20, 5, 100, 5)],
      v => Motor.emiteAcciones(A, v.f, v.x),
      { m: 1, no: 'Nadie quiso comprar.' }
    );
}
function actosDeInstituto(agrega) {
  const temas = Object.entries(Motor.AVA)
    .filter(([k]) => A.sci.av[k] === undefined)
    .map(([k, x]) => [k, x[0]]);
  if (temas.length) {
    agrega(
      'Ciencia',
      'halla',
      'Que descubra algo ahora',
      'Aparece hoy y de a poco lo usan todos.',
      [campoOpciones('k', 'Qué', temas)],
      v => Motor.descubreAlgo(A, v.k),
      { m: 1 }
    );
    agrega(
      'Ciencia',
      'foco',
      'Elegir qué investigar',
      'No asegura el resultado: define cuál llega primero.',
      [campoOpciones('k', 'Tema', [['', 'Lo que vaya apareciendo'], ...temas], A.sci.foco)],
      v => {
        A.sci.foco = v.k;
        return true;
      },
      { m: 1 }
    );
  }
}
function actosDeCongreso(agrega) {
  agrega('Leyes', 'ley', 'Sancionar o derogar leyes', 'Precios máximos y mínimos, importaciones, herencia, tierras…', 0, null, {
    ir: 'leyes',
    m: 1
  });
}
function actosDeCenso(agrega) {
  agrega('Censo', 'censo', 'Ver el Censo completo', 'Hogar por hogar, sin puntajes.', 0, null, { ir: 'censo', m: 1 });
}
function actosDeServicio(agrega, queEs) {
  if (queEs === 'hosp') {
    agrega(
      'Salud',
      'epi',
      'Epidemia',
      'Se enferma cerca de la mitad del grupo.',
      [campoOpciones('q', 'A quiénes', oQuien()), campoNumero('n', 'Meses', 1, 1, 12)],
      v => viveHecho('enfermo', v.q, v.n),
      { m: 1 }
    );
  }
  if (queEs === 'comi')
    agrega(
      'Seguridad',
      'robos',
      'Ola de robos',
      'Cuatro veces más robos de autos, hasta que lo cambies en los supuestos.',
      0,
      () => {
        Motor.ponRegla(A, 's_rob', 400);
        return true;
      },
      { m: 1 }
    );
}
function actosDeCalle(agrega) {
  agrega(
    'Autos',
    'choque',
    'Un choque',
    'Entre los autos que andan hoy.',
    0,
    () => {
      const andando = Motor.hogaresHabitados(A).filter(h => Motor.autoAnda(A.a[h]));
      return andando.length > 0 && viveHecho('choque', andando[(A.day * 7) % andando.length], 0.6);
    },
    { m: 1 }
  );
  agregaClima(agrega, 'tormenta', 'Tormenta fuerte', Motor.CLIMAS.tormenta[1] + '.');
  agregaClima(agrega, 'inundacion', 'Inundación', Motor.CLIMAS.inundacion[1] + '.');
}
function actosDePlaza(agrega) {
  const aQuienes = () => campoOpciones('q', 'A quiénes', oQuien());
  const rumores = Object.entries(Motor.CORRIDAS).filter(([clave]) => clave !== 'super' || !faltaLugar(Motor.PAPEL.super));
  for (const [clave, multitud] of rumores)
    agrega(
      'Comportamientos masivos',
      'run_' + clave,
      multitud[0],
      `Un rumor: algunos salen a ${multitud[1]}. Los demás miran a quienes conocen y deciden.`,
      [
        campoNumero('n', '% de hogares que empieza', 20, 5, 100, 5),
        ...(clave === 'banco'
          ? [
              campoOpciones(
                'b',
                'Banco',
                Motor.BANKS.filter(b => !A.a[b].shut).map(b => [b, A.a[b].n])
              )
            ]
          : [])
      ],
      v => Motor.empiezaRumor(A, clave, v.b || '', v.n),
      { m: 1, no: 'Ya está pasando.' }
    );
  for (const clave of Object.keys(Motor.CLIMAS)) agregaClima(agrega, clave, Motor.CLIMAS[clave][0], Motor.CLIMAS[clave][1] + '.');
  agregaPuntoDePartida(agrega);
  agregaHechosDeGrupo(agrega, aQuienes);
  agregaCambiosDePoblacion(agrega);
}
function agregaPuntoDePartida(agrega) {
  agrega(
    'Punto de partida',
    'igual',
    'Igualar ahorros y deudas',
    'Cada persona queda con lo mismo. No cambia quién es ni en qué trabaja.',
    0,
    () => Motor.reparteTodoIgual(A, 0)
  );
  agrega(
    'Punto de partida',
    'igual2',
    'Igualar también casas y empresas',
    'Cada hogar pasa a ser dueño de su casa y de una parte igual de las empresas.',
    0,
    () => Motor.reparteTodoIgual(A, 1)
  );
}
function agregaHechosDeGrupo(agrega, aQuienes) {
  agrega('A un grupo', 'enfermo', 'Epidemia', 'Se enferma cerca de la mitad.', [aQuienes(), campoNumero('n', 'Meses', 1, 1, 24)], v =>
    viveHecho('enfermo', v.q, v.n)
  );
  agrega(
    'A un grupo',
    'dieta',
    'Cambio de dieta',
    'Cambia qué se compra para comer.',
    [aQuienes(), campoOpciones('d', 'Dieta', oDieta(), 'veg')],
    v => viveHecho('canasta', v.q, v.d)
  );
  agrega(
    'A un grupo',
    'futuro',
    'Cómo ven el futuro',
    'De −100, miedo, a 100, confianza.',
    [aQuienes(), campoNumero('x', 'Ánimo', -80, -100, 100, 5)],
    v => viveHecho('futuro', v.q, v.x)
  );
  agrega(
    'A un grupo',
    'vicio',
    'Un vicio',
    'Parte del ingreso se va antes que en comida.',
    [aQuienes(), campoNumero('x', '% del ingreso', 20, 0, 50)],
    v => viveHecho('vicio', v.q, v.x)
  );
}
function agregaCambiosDePoblacion(agrega) {
  agrega('Población', 'bebes', 'Nacen ocho bebés', Motor.SACUDIDAS.bebes[1] + '.', 0, () => Motor.sacude(A, 'bebes'), {
    no: 'No hay parejas en edad de tener hijos.'
  });
  agrega('Población', 'viejo', 'El pueblo envejece diez años', Motor.SACUDIDAS.viejo[1] + '.', 0, () => Motor.sacude(A, 'viejo'));
  agrega('Población', 'joven', 'Llegan familias jóvenes', Motor.SACUDIDAS.joven[1] + '.', 0, () => Motor.sacude(A, 'joven'), {
    no: 'No quedan casas vacías.'
  });
  agrega('Población', 'exodo', 'Se va la mitad de los jóvenes', Motor.SACUDIDAS.exodo[1] + '.', 0, () => Motor.sacude(A, 'exodo'));
  agrega(
    'Población',
    'oficio',
    'Llega gente de un oficio',
    'Si sobra gente, ese sueldo afloja.',
    [campoOpciones('t', 'Oficio', oOficio(), 'Albañil'), campoNumero('n', 'Cuántos', 8, 1, 20)],
    v => Motor.traeGenteDeOficio(A, v.t, v.n)
  );
  agrega(
    'Población',
    'falta',
    'Falta gente de un oficio',
    'Los lugares que lo emplean salen a buscar a la vez.',
    [campoOpciones('t', 'Oficio', oOficio(), 'Albañil'), campoNumero('n', 'Puestos', 6, 1, 20)],
    v => Motor.buscanGenteDeOficio(A, v.t, v.n),
    { no: 'Ese oficio es solo del Estado.' }
  );
}
function agregaRegla(agrega, grupo, clave, nombre, ayuda, campo, extra) {
  agrega(
    grupo,
    clave,
    nombre,
    ayuda,
    [campo],
    v => {
      Motor.ponRegla(A, clave, v.x);
      return true;
    },
    extra
  );
}
function delEstado(agrega) {
  // lo que solo puede decidir el Estado, sobre qué o sobre quién
  if (A.pro.reg === 'priv') {
    agregaExpropiaciones(agrega);
    agregaPrivatizacion(agrega);
  }
  agregaTarifas(agrega);
  agregaImportaciones(agrega);
  agregaFeriados(agrega);
  agregaEmpleoPublico(agrega);
}
function agregaExpropiaciones(agrega) {
  const ordenaPorNombre = lista => lista.map(f => [f, A.a[f].n]).sort((x, y) => x[1].localeCompare(y[1]));
  const firmas = [...Motor.firmas(A), ...Motor.BANKS].filter(f => !A.a[f].shut);
  agrega(
    'Propiedad',
    'expro',
    'Expropiar una empresa',
    'Pasa al Estado o a quienes trabajan ahí. Lo que no se paga asusta a los demás dueños: invierten menos por un tiempo.',
    [
      campoOpciones('f', 'Cuál', ordenaPorNombre(firmas.filter(f => (A.own[f].gob || 0) < 0.999 || !A.pro.wk[f]))),
      campoOpciones('to', 'A quién pasa', [
        ['gob', 'Al Estado'],
        ['trab', 'A quienes trabajan ahí']
      ]),
      campoReparto()
    ],
    v => Motor.expropiaEmpresa(A, v.f, v.to, +v.pc),
    { m: 1, no: 'Ya es de quien elegiste.' }
  );
  agregaExpropiacionDeCasa(agrega);
  agregaExpropiacionDeLote(agrega);
}
function agregaExpropiacionDeCasa(agrega) {
  const casasAjenas = Motor.hogares(A).filter(h => A.a[h].np && h !== 'h19' && A.a[h].prop !== h && A.a[A.a[h].prop]);
  if (casasAjenas.length)
    agrega(
      'Propiedad',
      'exproc',
      'Expropiar una casa',
      'De las que alguien alquila o usa sin ser suyas.',
      [
        campoOpciones(
          'h',
          'Cuál',
          casasAjenas.map(h => [h, `${A.a[h].n}, de ${A.a[A.a[h].prop].n}`]).sort((x, y) => x[1].localeCompare(y[1]))
        ),
        campoOpciones('to', 'Para quién', [
          ['trab', 'Para quienes viven ahí'],
          ['gob', 'Para el Estado']
        ]),
        campoReparto()
      ],
      v => Motor.expropiaCasa(A, v.h, v.to, +v.pc),
      { no: 'Ya es de quien elegiste.' }
    );
}
function agregaExpropiacionDeLote(agrega) {
  agrega(
    'Propiedad',
    'exprol',
    'Expropiar un lote de campo',
    `Cada lote vale hoy $ ${plataAbreviada(A.land.p)}.`,
    [
      campoOpciones(
        'k',
        'Cuál',
        A.land.o.map((o, k) => [k, `Lote ${k + 1}, de ${A.a[o] ? A.a[o].n : 'afuera'}`])
      ),
      campoOpciones('to', 'Para quién', [
        ['gob', 'Para el Estado'],
        ['trab', 'Para quien lo trabaja']
      ]),
      campoReparto()
    ],
    v => Motor.expropiaLote(A, +v.k, v.to, +v.pc),
    { no: 'Ya es de quien elegiste.' }
  );
}
function agregaPrivatizacion(agrega) {
  const firmas = [...Motor.firmas(A), ...Motor.BANKS].filter(f => !A.a[f].shut);
  const estatales = firmas.filter(f => A.own[f].gob > 0.005 && !A.pro.wk[f]);
  if (estatales.length)
    agrega(
      'Propiedad',
      'priva',
      'Vender la parte del Estado en una empresa',
      'La compra quien pueda pagarla, de acá o de afuera.',
      [
        campoOpciones(
          'f',
          'Cuál',
          estatales.map(f => [f, `${A.a[f].n}, ${cifra(A.own[f].gob * 100)}%`])
        )
      ],
      v => Motor.privatizaEmpresa(A, v.f),
      { m: 1, no: 'Nadie puede o quiere comprarla.' }
    );
}
function agregaTarifas(agrega) {
  const conTarifa = [
      ['luz', 'Luz'],
      ['agua', 'Agua']
    ],
    conSubsidio = [...conTarifa, ['gas', 'Gas']];
  agrega(
    'Tarifas y precios',
    'tarifa',
    'Cambiar una tarifa',
    'La paga cada casa y cada empresa según lo que usa.',
    [campoOpciones('s', 'Servicio', conTarifa), campoNumero('x', '% de la tarifa inicial', 150, 30, 250, 5)],
    v => {
      Motor.ponRegla(A, 'tar_' + v.s, v.x);
      return true;
    },
    { m: 1 }
  );
  agrega(
    'Tarifas y precios',
    'subsi',
    'Cambiar un subsidio',
    'Qué parte de la factura de las casas paga el Estado.',
    [campoOpciones('s', 'Servicio', conSubsidio), campoNumero('x', '% que paga el Estado', 0, 0, 100, 5)],
    v => {
      Motor.ponRegla(A, 'sub_' + v.s, v.x);
      return true;
    }
  );
  agrega(
    'Tarifas y precios',
    'congela',
    Motor.hayLey(A, 'rule', 'cong') || A.r.tope ? 'Dejar libres los precios de góndola' : 'Congelar los precios de góndola',
    'Congelado, ningún precio de la góndola puede subir.',
    0,
    () => {
      A.r.tope = A.r.tope ? 0 : 1;
      return true;
    }
  );
}
function agregaImportaciones(agrega) {
  agregaRegla(
    agrega,
    'Comercio exterior',
    'aut',
    'Autorizar solo parte de las importaciones',
    'Lo que no entra, falta.',
    campoNumero('x', '% autorizado', 30, 0, 100, 5)
  );
  agrega('Comercio exterior', 'abrir', 'Abrir todas las importaciones', 'Todo se puede traer 30% más barato que lo local.', 0, () => {
    Motor.PRODUCTOS_DEL_PUEBLO.forEach((g, i) => Motor.sancionaUnaLey(A, 'open', i, 70));
    return true;
  });
}
function agregaFeriados(agrega) {
  const feriados = A.fer,
    libres = Object.keys(Motor.FIESTAS).filter(k => !feriados[k]),
    puestos = Object.keys(feriados),
    nombraFeriado = clave => (Motor.FIESTAS[clave] ? Motor.FIESTAS[clave].n : feriados[clave]),
    fechaFeriado = clave => fechaCorta(Motor.cuandoEs(A.day, clave));
  agrega(
    'Feriados',
    'feria',
    'Poner un feriado',
    `Ese día no abren las oficinas${faltaLugar(Motor.PAPEL.escuela) ? '' : ', la escuela'}, las obras ni las fábricas, y el sueldo es el mismo. Los comercios, la salud, el transporte y el campo siguen.`,
    [
      campoOpciones('k', 'Cuál', [...libres.map(k => [k, `${nombraFeriado(k)}, ${fechaFeriado(k)}`]), ['otra', 'Otra fecha']]),
      { k: 'd', l: 'Si es otra, qué día', t: 'date', v: fechaISO(A.day + 30), a: fechaISO(A.day + 1) }
    ],
    valores => {
      if (valores.k !== 'otra') return Motor.feriado(A, valores.k, 1);
      const fecha = Motor.fechaDelDia(Motor.diaDeLaFecha(valores.d));
      return Motor.feriado(A, `${fecha.m + 1}-${fecha.d}`, 1, `Feriado del ${fecha.d} de ${Motor.MES[fecha.m]}`);
    },
    { m: 1, no: 'Ese día ya es feriado.' }
  );
  if (puestos.length)
    agrega(
      'Feriados',
      'sacafe',
      'Sacar un feriado',
      'Pasa a ser un día de trabajo como cualquier otro. Cada uno lo puede seguir festejando.',
      [
        campoOpciones(
          'k',
          'Cuál',
          puestos.map(k => [k, `${nombraFeriado(k)}, ${fechaFeriado(k)}`])
        )
      ],
      v => Motor.feriado(A, v.k, 0),
      { no: 'No era feriado.' }
    );
}
function agregaEmpleoPublico(agrega) {
  agregaRegla(
    agrega,
    'Empleo público',
    'car',
    'Cambiar los cargos públicos',
    'Son todos los que trabajan para el Estado: enseñanza, salud, seguridad, investigación, Censo y administración.',
    campoNumero('x', 'Cargos', A.r.car + 2, 3, 24)
  );
  if (faltaLugar(Motor.PAPEL.instituto)) return;
  agrega(
    'Empleo público',
    'cie',
    'Cambiar el presupuesto del instituto',
    'Equipos y materiales, por mes.',
    [campoPesos('x', 'Pesos por mes', Math.round((A.r.cie * 2 * Motor.PESO) / 1e5) * 1e5)],
    valores => {
      Motor.ponRegla(A, 'cie', Math.min(3000, enUnidades(valores.x)));
      return true;
    }
  );
}
function hacienda(agrega, rodeo) {
  agrega(
    'Animales',
    'peste',
    'Enfermedad en el rodeo',
    'Con menos animales, la carne sube.',
    [campoNumero('n', '% que muere', 20, 1, 100)],
    v => Motor.mueveElRodeo(A, rodeo, 'peste', v.n) > 0,
    { m: 1 }
  );
  agrega(
    'Animales',
    'compra',
    'Comprar animales afuera',
    `Cada uno sale cerca de $ ${plataAbreviada(Motor.precioPorCabeza(A) * 1.1)}, en dólares.`,
    [campoNumero('n', 'Cabezas', 20, 1, 500)],
    v => Motor.mueveElRodeo(A, rodeo, 'compra', v.n) > 0,
    { no: 'No tiene la plata.' }
  );
  agrega(
    'Animales',
    'venta',
    'Vender animales afuera',
    'Entran dólares hoy y hay menos carne mañana.',
    [campoNumero('n', 'Cabezas', 20, 1, 500)],
    v => Motor.mueveElRodeo(A, rodeo, 'vende', v.n) > 0
  );
}
const CAB = 8;

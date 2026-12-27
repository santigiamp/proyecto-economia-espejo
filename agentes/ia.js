/* Economía Espejo · Agentes de IA. La página le pregunta a la IA que conectó quien juega (conexion.js), solo cuando se aprieta un botón.
   La IA escribe reglas y decisiones; el motor revisa que existan, que haya con qué, y hace las cuentas. Sin conexión, el juego sigue con sus reglas de siempre. */
const estadoIA = { fn: null, est: '', err: '', ley: null, ctl: null, txt: '', ord: {}, res: {} };
const escapaHtml = texto =>
  String(texto === undefined || texto === null ? '' : texto).replace(
    /[&<>"']/g,
    letra => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[letra]
  ); // lo que escribe la IA entra siempre como texto
const FALLA = {
  not_granted: 'No diste permiso para usar la IA en este juego. Si cambiás de idea, volvé a abrirlo.',
  rate_limited: 'Llegaste al límite de uso de tu cuenta de IA por ahora. Probá más tarde.',
  sampling_disabled: 'La IA no está disponible en esta cuenta.',
  session_expired: 'Hay que volver a iniciar sesión en tu cuenta de IA.',
  refused: 'La IA prefirió no responder a ese texto. Probá decirlo de otra manera.',
  cancelled: 'Lo frenaste.',
  invalid_json: 'La respuesta llegó cortada o no se entendió. Probá otra vez.',
  sin: 'No hay una IA conectada. En el menú, «Conexión con la IA» dice cómo.',
  sin_clave: 'Falta conectar una IA. En el menú, «Conexión con la IA» dice cómo.',
  clave_mala: 'El proveedor no aceptó la clave. Revisala y probá de nuevo desde «Conexión con la IA», en el menú.',
  sin_saldo: 'Tu cuenta no tiene saldo o llegó a su límite de gasto. Se ve en la página de tu proveedor.',
  tope: 'Llegaste al tope de gasto que pusiste. Lo podés subir en «Conexión con la IA», en el menú.',
  sin_precio: 'Falta decir cuánto cobra ese modelo (IA_PRECIO, en el archivo .env). Sin eso, el tope no puede frenar el gasto.',
  sin_https: 'La dirección del proveedor (IA_URL) tiene que empezar con https, para que la clave no viaje a la vista.',
  modelo_cerrado: 'El modelo de tu computadora no contesta. Fijate que esté abierto.',
  muchas: 'El proveedor pidió ir más despacio. Esperá un minuto y probá otra vez.',
  ocupado: 'El proveedor está con mucha demanda. Probá en un rato.',
  sin_red: 'No se pudo llegar al proveedor de IA. Revisá la conexión a internet.',
  sin_servidor: 'El servidor del juego se cerró. Volvé a abrirlo con npm start.'
};
async function conIA() {
  // una sola espera para todas las consultas que salen juntas
  if (!estadoIA.fn)
    estadoIA.fn = (async () => {
      try {
        return globalThis.claude && claude.use ? await claude.use('sample') : null;
      } catch (error) {
        return null;
      }
    })();
  let asistente = await estadoIA.fn;
  if (!asistente) {
    estadoIA.fn = null;
    asistente = await conLocal();
  }
  if (!asistente) {
    estadoIA.fn = null;
    throw { code: 'sin' };
  }
  return asistente;
}
async function pide(pedido, tier) {
  const asistente = await conIA();
  return asistente.json(pedido, { modelTier: tier || 'default', cache: false, signal: estadoIA.ctl.signal });
}
async function conCalma(mensaje, consulta) {
  // una consulta por vez, con el pueblo quieto mientras se piensa
  if (estadoIA.est) return;
  const sigueElTiempo = enchufesIA.frenaElTiempo();
  estadoIA.ctl = new AbortController();
  estadoIA.est = mensaje;
  estadoIA.err = '';
  enchufesIA.redibuja();
  try {
    await consulta();
  } catch (error) {
    estadoIA.err = FALLA[error && error.code] || 'No se pudo consultar a la IA. Probá otra vez.';
    if (!error || !error.code) console.error(error);
  }
  estadoIA.est = '';
  estadoIA.ctl = null;
  sigueElTiempo();
  enchufesIA.redibuja();
}
// ───────── una ley: leerla, mostrarla y sancionarla ─────────
const leeLey = (txt, modo) =>
  conCalma('Leyendo la ley…', async () => {
    const respuesta = await pide(pedidoLey(txt, modo));
    if (!respuesta || !Array.isArray(respuesta.reg)) throw { code: 'invalid_json' };
    const validas = [],
      afuera = []
        .concat(respuesta.no || [])
        .map(String)
        .slice(0, 8);
    for (const regla of respuesta.reg.slice(0, 14)) {
      const revisada = Motor.revisa(A, regla);
      if (typeof revisada === 'string') afuera.push(`Una parte quedó afuera: ${revisada}.`);
      else validas.push(revisada);
    }
    const control = Math.max(0, Math.min(100, +respuesta.ctl || 0)),
      multa = Math.max(0, +respuesta.mul || 0) / Motor.PESO;
    estadoIA.ley = {
      modo: MODOS[respuesta.modo] ? respuesta.modo : '',
      tit: String(respuesta.tit || 'Ley nueva').replace(/[<>&"]/g, '').slice(0, 70),
      txt,
      reg: validas,
      ctl: multa ? control : 0,
      mul: control ? multa : 0,
      meses: Math.max(0, +respuesta.meses || 0),
      no: afuera,
      sup: []
        .concat(respuesta.supuse || [])
        .map(String)
        .slice(0, 8)
    };
  });
const LUGARES = () =>
  [...Motor.firmas(A), ...Motor.BANKS, 'gob', 'bc', 'igl'].filter(sigueActivo).filter(id => !estadoIA.exp || id !== 'gob'); // en un experimento, el Gobierno hace solo lo que le pone quien juega
function grupos30(solo, quienes) {
  // familias enteras juntas, en grupos parejos de unas treinta personas
  const opinan = casa => A.p.filter(p => p.h === casa && Motor.opina(p) && (!quienes || quienes.has(p.id))).length,
    casas = Motor.hogaresHabitados(A).filter(h => opinan(h) && (!solo || solo.has(h))),
    total = Motor.sumaDe(casas.map(opinan)),
    cupo = total / Math.max(1, Math.ceil(total / 32));
  const grupos = [];
  let puestas = 0;
  for (const casa of casas) {
    (grupos[Math.min(Math.floor(puestas / cupo), Math.ceil(total / 32) - 1)] ||= []).push(casa);
    puestas += opinan(casa);
  }
  return grupos.filter(Boolean);
}
// Una ronda es lo que se junta al preguntarle a mucha gente: lo que dijo cada persona (P) y cada lugar (L), eso mismo pasado al juego y los «¿cuánto?»
const rondaNueva = (ley, gente, lugares) => ({
  ley,
  gente,
  lugares,
  deAUna: enchufesIA.deAUna(),
  dichoP: new Map(),
  dichoL: new Map(),
  pasadoP: new Map(),
  pasadoL: new Map(),
  cuantoP: new Map(),
  cuantoL: new Map(),
  falla: null,
  basta: 0
});
const loQueDijo = respuesta =>
  String((respuesta && respuesta.dice) || '')
    .trim()
    .slice(0, 400);
function anotaRespuestas(ronda, destino, respuestas) {
  // entra la primera respuesta de cada uno, y solo de quien se preguntó
  for (const respuesta of respuestas)
    if (respuesta && respuesta.id !== undefined) {
      const esPersona = destino === ronda.dichoP || destino === ronda.pasadoP || destino === ronda.cuantoP,
        id = esPersona ? parseFloat(respuesta.id) : respuesta.id;
      if (!destino.has(id) && (esPersona ? ronda.gente.some(q => q.id === id) : ronda.lugares.includes(id))) destino.set(id, respuesta);
    }
}
const gruposDe = (personas, quienes) => (personas.length ? grupos30(new Set(personas.map(p => p.h)), quienes) : []);
function consultasDeDichos(ronda, personas, lugares, quienes) {
  // cada consulta: cómo se arma el pedido y dónde se anota lo que contesten
  const { ley, dichoP, dichoL } = ronda;
  if (ronda.deAUna)
    return [
      ...personas.map(p => [() => pedidoPersonas([p.h], ley, p), dichoP]),
      ...lugares.map(q => [() => pedidoLugares([q], ley), dichoL])
    ];
  return [
    ...gruposDe(personas, quienes).map(casas => [() => pedidoPersonas(casas, ley, null, quienes), dichoP]),
    ...(lugares.length ? [[() => pedidoLugares(lugares, ley), dichoL]] : [])
  ];
}
const enTrozos = lista => {
  const largo = Math.ceil(lista.length / 32) || 1;
  return Array.from({ length: Math.ceil(lista.length / largo) }, (_, i) => lista.slice(i * largo, i * largo + largo));
};
function consultasDePase(ronda, personas, lugares, sueltos) {
  // sueltos: la segunda vez va en pedidos chicos, para que una respuesta rota no deje afuera a las demás
  const ids = new Set(personas.map(p => p.id)),
    dichos = new Map([
      ...personas.map(p => [p.id, loQueDijo(ronda.dichoP.get(p.id))]),
      ...lugares.map(q => [q, loQueDijo(ronda.dichoL.get(q))])
    ]);
  return [
    ...(sueltos ? enTrozos([...new Set(personas.map(p => p.h))]) : gruposDe(personas, ids)).map(casas => [
      () => pedidoPasaP(casas, dichos, ronda.ley),
      ronda.pasadoP
    ]),
    ...(sueltos ? enTrozos(lugares) : lugares.length ? [lugares] : []).map(grupo => [
      () => pedidoPasaL(grupo, dichos, ronda.ley),
      ronda.pasadoL
    ])
  ];
}
async function haceConsulta(ronda, [armaPedido, destino], deAUna) {
  try {
    let respuesta = await pide(armaPedido(), deAUna ? 'quick' : 'default');
    if (deAUna && respuesta && !Array.isArray(respuesta)) respuesta = [respuesta];
    if (!Array.isArray(respuesta)) throw { code: 'invalid_json' };
    anotaRespuestas(ronda, destino, respuesta);
  } catch (error) {
    ronda.falla = ronda.falla || error;
    if (error && CORTAN.includes(error.code)) {
      ronda.falla = error;
      ronda.basta = 1;
    }
  }
}
async function correTanda(ronda, consultas, rotulo, deAUna) {
  // de a ocho, y si se llega al límite no se insiste
  const cosa = deAUna ? 'consultas' : 'grupos';
  let hechas = 0,
    siguiente = 0;
  estadoIA.est = `${rotulo} (0 de ${consultas.length} ${cosa})`;
  enchufesIA.redibuja();
  const turno = async () => {
    while (siguiente < consultas.length && !ronda.basta) {
      await haceConsulta(ronda, consultas[siguiente++], deAUna);
      if (estadoIA.est) {
        estadoIA.est = `${rotulo} (${++hechas} de ${consultas.length} ${cosa})`;
        if (!deAUna || hechas % 5 === 0 || hechas === consultas.length) enchufesIA.redibuja();
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(consultas.length, 8) }, turno));
}
const sinContestar = ({ gente, lugares, dichoP, dichoL }) => [gente.filter(p => !dichoP.has(p.id)), lugares.filter(f => !dichoL.has(f))],
  sinPasarAlJuego = ({ gente, lugares, dichoP, dichoL, pasadoP, pasadoL }) => [
    gente.filter(p => loQueDijo(dichoP.get(p.id)) && !pasadoP.has(p.id)),
    lugares.filter(f => loQueDijo(dichoL.get(f)) && !pasadoL.has(f))
  ];
async function juntaDichos(ronda, rotulo) {
  // a quien la IA se saltea se le vuelve a preguntar una vez; devuelve quiénes igual faltan
  const { gente, lugares, dichoP, dichoL, deAUna } = ronda;
  await correTanda(
    ronda,
    consultasDeDichos(ronda, gente, lugares, estadoIA.he ? new Set(gente.map(p => p.id)) : undefined),
    rotulo,
    deAUna
  );
  let [faltanP, faltanL] = sinContestar(ronda);
  if (!ronda.basta && dichoP.size + dichoL.size && faltanP.length + faltanL.length) {
    ronda.falla = null;
    const otraVez = consultasDeDichos(ronda, faltanP, faltanL, new Set(faltanP.map(p => p.id)));
    await correTanda(ronda, otraVez, 'Otra vez a quienes no contestaron', deAUna);
    [faltanP, faltanL] = sinContestar(ronda);
  }
  if ((ronda.falla && ronda.falla.code === 'cancelled') || (!dichoP.size && !dichoL.size)) throw ronda.falla || { code: 'invalid_json' };
  return [faltanP, faltanL];
}
function cortaSiLoFrenaron(ronda) {
  if (ronda.falla && ronda.falla.code === 'cancelled') throw ronda.falla;
}
async function pasaLoDicho(ronda) {
  // devuelve a quiénes no se pudo pasar al juego
  let [quedanP, quedanL] = sinPasarAlJuego(ronda);
  for (let i = 0; i < 2 && !ronda.basta && quedanP.length + quedanL.length; i++) {
    if (i) ronda.falla = null;
    await correTanda(ronda, consultasDePase(ronda, quedanP, quedanL, i > 0), 'Se pasa al juego lo que dijeron');
    [quedanP, quedanL] = sinPasarAlJuego(ronda);
  }
  cortaSiLoFrenaron(ronda);
  return [quedanP, quedanL];
}
function dejaLoCopiado({ dichoP, dichoL, pasadoP, pasadoL }) {
  // queda solo lo que está en sus palabras
  for (const [pasados, dichos] of [
    [pasadoP, dichoP],
    [pasadoL, dichoL]
  ])
    for (const [id, pasado] of pasados) pasados.set(id, copiado(pasado, loQueDijo(dichos.get(id)), id));
}
const sinCantidad = (pasados, dichos, preguntados) =>
  [...pasados].filter(([id, d]) => sinNum(d).length && !preguntados.has(id)).map(([id, d]) => [id, loQueDijo(dichos.get(id)), d]);
function consultasDeCuanto(ronda, personas, lugares) {
  const porConsulta = ronda.deAUna ? 1 : 24,
    consultas = [];
  for (const [lista, destino] of [
    [personas, ronda.cuantoP],
    [lugares, ronda.cuantoL]
  ])
    for (let desde = 0; desde < lista.length; desde += porConsulta)
      consultas.push([() => pedidoCuanto(lista.slice(desde, desde + porConsulta)), destino]);
  return consultas;
}
function anotaCuantos({ pasadoP, pasadoL, cuantoP, cuantoL }) {
  // quien no contestó todo sale de la lista, para volver a preguntarle
  for (const [pasados, respuestas] of [
    [pasadoP, cuantoP],
    [pasadoL, cuantoL]
  ])
    for (const [id, respuesta] of respuestas)
      if (pasados.has(id) && sinNum(pasados.get(id)).length && !ponCuanto(pasados.get(id), respuesta)) respuestas.delete(id);
}
async function preguntaCuantos(ronda) {
  // quien no dijo cuánto lo dice ahora; el juego no lo elige por nadie
  for (let i = 0; i < 2 && !ronda.basta; i++) {
    const personas = sinCantidad(ronda.pasadoP, ronda.dichoP, ronda.cuantoP),
      lugares = sinCantidad(ronda.pasadoL, ronda.dichoL, ronda.cuantoL);
    if (!personas.length && !lugares.length) break;
    const fallaAntes = ronda.falla;
    await correTanda(ronda, consultasDeCuanto(ronda, personas, lugares), 'Se les pregunta cuánto a quienes no lo dijeron', ronda.deAUna);
    cortaSiLoFrenaron(ronda);
    ronda.falla = fallaAntes;
    anotaCuantos(ronda);
  }
}
function avisoDeCallados(callados, coleta) {
  if (!callados.length) return '';
  const varios = callados.length > 1,
    nombres = callados.length > 6 ? callados.slice(0, 5).join(', ') + ` y ${callados.length - 5} más` : enFila(callados);
  return `No ${varios ? 'contestaron' : 'contestó'}: ${nombres}. ${varios ? 'Siguen' : 'Sigue'} como hasta ahora${coleta}. `;
}
function avisoDeSinPasar(sinPasar, coleta) {
  if (!sinPasar) return '';
  const varios = sinPasar > 1;
  return `Lo que ${varios ? `dijeron ${sinPasar}` : 'dijo uno'} no se pudo pasar al juego: ${varios ? 'siguen' : 'sigue'} como hasta ahora${coleta}.`;
}
function avisaLoQueFalto({ ley, falla }, [faltanP, faltanL], [quedanP, quedanL]) {
  const callados = [...faltanP.map(p => `${p.n} ${p.ap}`), ...faltanL.map(f => A.a[f].n)].map(escapaHtml),
    sinPasar = quedanP.length + quedanL.length,
    coleta = ley ? ', y si la ley les toca se toma que la cumplen' : '';
  if (callados.length || sinPasar)
    estadoIA.err =
      `${falla && FALLA[falla.code] ? FALLA[falla.code] + ' ' : ''}${avisoDeCallados(callados, coleta)}${avisoDeSinPasar(sinPasar, coleta)}`.trim();
}
const juntaDecisiones = (ley, dichos, pasados, sonPersonas) =>
  [...dichos].map(([id, contesto]) => {
    const decidida = { ...(pasados.has(id) ? decision(pasados.get(id), id) : {}), id, dice: loQueDijo(contesto) };
    if (sonPersonas && ley && (decidida.cumple === undefined || decidida.cumple === null)) decidida.cumple = 100; // quien no dijo que no cumple, cumple
    return decidida;
  });
async function piensan(ley, rotulo, solo) {
  // solo: a quiénes se les pregunta, si no es a todos
  // primero cada uno contesta lo que quiere; después, aparte, se pasa al juego. A quien la IA se saltea se le vuelve a preguntar una vez, y si igual falta, se dice
  ecos();
  const lugares = LUGARES().filter(f => !solo || solo.has(f)),
    gente = A.p.filter(p => Motor.opina(p) && (!solo || solo.has(p.h) || solo.has('p' + p.id))),
    ronda = rondaNueva(ley, gente, lugares);
  const faltan = await juntaDichos(ronda, rotulo);
  const quedan = await pasaLoDicho(ronda);
  dejaLoCopiado(ronda);
  await preguntaCuantos(ronda);
  avisaLoQueFalto(ronda, faltan, quedan);
  return {
    P: juntaDecisiones(ley, ronda.dichoP, ronda.pasadoP, 1),
    F: juntaDecisiones(ley, ronda.dichoL, ronda.pasadoL),
    tot: gente.length + lugares.length
  };
}
function aplica({ P: personas, F: lugares, tot }, ley) {
  const antes = (A.dic || []).length,
    idLey = ley && ley.id,
    validos = new Set(LUGARES());
  let cambios = 0;
  for (const decidido of personas) {
    const quien = persona('p' + decidido.id);
    if (quien) {
      decidido.oy = escucha(quien);
      Motor.mira(A, quien);
    }
  }
  const decididas = Motor.decidenP(A, personas, idLey);
  for (const casa in decididas) if (decididas[casa].some(x => x[3] !== 'cum')) cambios++;
  for (const decidido of lugares) if (validos.has(decidido.id)) Motor.mira(A, decidido.id);
  for (const decidido of lugares)
    if (
      validos.has(decidido.id) &&
      Motor.decide(A, decidido.id, {
        ...decidido,
        cumple: ley && Motor.alcanza(A, ley, decidido.id) ? decidido.cumple : undefined,
        ley: idLey
      }).some(x => x[3] !== 'cum')
    )
      cambios++;
  return [Math.min(tot, A.dic.filter(d => d.d === A.day && d.x).length), cambios, tot];
}
const sancionar = () => {
  const leida = estadoIA.ley;
  if (!leida || !leida.reg.length) return;
  return conCalma('Cada persona está decidiendo qué hacer con la ley…', async () => {
    let ley = null;
    const clave = 'nor' + A.lid;
    if (
      enchufesIA.haceElCambio('Ley: ' + leida.tit, 'cong', clave, () => {
        ley = Motor.sanciona(A, leida);
        return !!ley;
      }) === false
    ) {
      estadoIA.err = 'No se pudo sancionar.';
      return;
    }
    estadoIA.ley = null;
    estadoIA.txt = '';
    enchufesIA.leySancionada();
    enchufesIA.redibuja();
    const respuestas = await piensan(ley, 'Cada persona está decidiendo qué hacer con la ley');
    enchufesIA.haceElCambio('Ley: ' + ley.tit, 'cong', clave, () => {
      Motor.anotaRespuestaALaLey(ley, aplica(respuestas, ley));
    });
  });
};
const conNovedad = () =>
  new Set([
    ...A.p.filter(p => Motor.opina(p) && (n => !n || n.length)(Motor.novedad(A, p))).map(p => p.h),
    ...LUGARES().filter(f => (n => !n || n.length)(Motor.novedad(A, f)))
  ]); // casas y lugares donde pasó algo desde que lo pensaron
const revisen = () =>
  conCalma('Cada uno está mirando cómo viene…', async () => {
    const quienes = conNovedad();
    if (!quienes.size) {
      enchufesIA.avisa('A nadie le pasó nada que lo haga cambiar de idea.');
      return;
    }
    const respuestas = await piensan(null, 'Cada uno está mirando cómo viene', quienes);
    let cambios = 0;
    const hecho = enchufesIA.haceElCambio('Cada uno revisó lo que hace', 'plaza', 'piensan' + A.day, () => {
      cambios = aplica(respuestas, null)[1];
      return cambios > 0;
    });
    enchufesIA.avisa(hecho === false ? 'Lo pensaron, y nadie cambió nada.' : `${cambios} ${cambios > 1 ? 'cambiaron' : 'cambió'} algo.`);
  });
// ───────── en un experimento, cada uno decide cuando le pasa algo ─────────
// lo que se sigue de un experimento: la foto de cada uno la última vez que lo pensó y lo que le fue pasando desde entonces
const lugaresSeguidos = () => [...Motor.firmas(A), ...Motor.BANKS, 'bc', 'igl'].filter(sigueActivo);
function sacaFoto(seguimiento, clave, quien) {
  seguimiento.fotos[clave] = Motor.vistazo(A, seguimiento.sinCambio, quien);
}
function empiezaASeguir() {
  const seguimiento = { fotos: {}, pendientes: new Map(), sinCambio: paralelos.antes, diaUno: A.day, ultimaCasas: -99, ultimaVez: 0 };
  for (const vecino of A.p) {
    sacaFoto(seguimiento, 'p' + vecino.id, vecino);
    seguimiento.fotos['p' + vecino.id].d0 = 1;
  }
  for (const lugar of lugaresSeguidos()) {
    sacaFoto(seguimiento, 'l' + lugar, lugar);
    if (lugar !== 'bc') seguimiento.fotos['l' + lugar].d0 = 1;
  }
  return seguimiento;
}
function anotaPendiente({ pendientes }, clave, novedades) {
  if (!novedades.length) return;
  const pendiente = pendientes.get(clave) || pendientes.set(clave, { t: A.day, l: [] }).get(clave);
  for (const novedad of novedades) if (!pendiente.l.some(y => y[1] === novedad[1])) pendiente.l.push(novedad);
}
function miraLoQuePaso(seguimiento, dias) {
  const { fotos, pendientes, sinCambio } = seguimiento;
  for (const vecino of dias < 28 ? [] : A.p)
    if (Motor.opina(vecino)) {
      const clave = 'p' + vecino.id;
      if (!fotos[clave]) sacaFoto(seguimiento, clave, vecino);
      else anotaPendiente(seguimiento, vecino.h, Motor.lePaso(A, sinCambio, vecino, fotos[clave]));
    }
  for (const lugar of lugaresSeguidos())
    if (fotos['l' + lugar])
      anotaPendiente(
        seguimiento,
        lugar,
        Motor.lePaso(A, sinCambio, lugar, fotos['l' + lugar]).filter(x => dias >= 28 || x[0] === 'cita')
      );
    else sacaFoto(seguimiento, 'l' + lugar, lugar);
  for (const clave of pendientes.keys())
    if (!A.a[clave] || (A.a[clave].k === 'hogar' && !A.p.some(p => p.h === clave && Motor.opina(p)))) pendientes.delete(clave);
}
function aQuienesPreguntar({ pendientes, ultimaCasas, ultimaVez }, dias) {
  if (!pendientes.size) return null;
  const cuantos = A.p.filter(p => pendientes.has(p.h) && Motor.opina(p)).length + lugaresSeguidos().filter(f => pendientes.has(f)).length,
    viejo = A.day - Math.min(...[...pendientes.values()].map(e => e.t));
  if (dias >= 28 && dias - ultimaCasas >= 28 && (cuantos >= 24 || viejo >= 35)) return new Map([...pendientes].map(([k, e]) => [k, e.l]));
  const dirigidos = [...pendientes].filter(([k]) => A.a[k].k !== 'hogar');
  return dias - ultimaVez >= 14 && dirigidos.some(([, e]) => e.l.some(x => ['cita', 'queja', 'reservas'].includes(x[0])))
    ? new Map(dirigidos.map(([k, e]) => [k, e.l]))
    : null; // a quien dirige un lugar se le pregunta el día que dijo, sin esperar a los demás
}
function yaPensaron(seguimiento, vistos) {
  for (const vecino of A.p) if (vistos.has(vecino.h)) sacaFoto(seguimiento, 'p' + vecino.id, vecino);
  for (const lugar of lugaresSeguidos()) if (vistos.has(lugar)) sacaFoto(seguimiento, 'l' + lugar, lugar);
  for (const clave of vistos.keys()) seguimiento.pendientes.delete(clave);
  seguimiento.ultimaVez = A.day - seguimiento.diaUno;
  if ([...vistos.keys()].some(k => A.a[k] && A.a[k].k === 'hogar')) seguimiento.ultimaCasas = seguimiento.ultimaVez;
}
function atentos() {
  // sigue a cada persona y a cada lugar, y junta a los que tienen algo que pensar para preguntarles de una vez
  const seguimiento = empiezaASeguir();
  return {
    mira() {
      // una vez por semana, desde el primer mes; devuelve a quiénes preguntarles ahora, o nada
      const dias = A.day - seguimiento.diaUno;
      miraLoQuePaso(seguimiento, dias);
      return aQuienesPreguntar(seguimiento, dias);
    },
    listo: vistos => yaPensaron(seguimiento, vistos)
  };
}
const primeros = () => {
  const quienes = new Map(Motor.avisaIVA(copia(A)).map(f => [f, [['iva', 'cambió el IVA de lo que vende']]])),
    validos = new Set(LUGARES());
  for (const fondo of Motor.fondos(A))
    if (fondo.d === A.day)
      for (const regla of fondo.reg)
        for (const id of Motor.quien(A, regla.a, regla.si))
          if (validos.has(id) && !quienes.has(id)) quienes.set(id, [['fondo', 'empieza un cambio que le toca a este lugar']]);
  return quienes;
}; // quiénes deciden el mismo día del cambio, antes de que se mueva un precio
const suParte = id =>
  Motor.fondos(A)
    .flatMap(fondo =>
      fondo.reg.filter(r => Motor.quien(A, r.a, r.si).includes(id)).map(r => ` LO QUE LE TOCA A ESTE LUGAR: ${leeRegla(r)}`)
    )
    .join('');
const porque = clave => {
  const cosas = ((estadoIA.por && estadoIA.por.get && estadoIA.por.get(clave)) || []).filter(x => x[0] !== 'cita' && x[0] !== 'queja');
  /* eso ya está en su renglón */ return cosas && cosas.length ? ` LO QUE PASÓ: ${cosas.map(x => x[1]).join('; ')}.` : '';
};
async function decidenExp(quienes, hasta) {
  // el pueblo espera quieto mientras deciden esos: a quién le pasó algo y qué
  const separado = separados.antes;
  if (!paralelos.solo || paralelos.solo0 !== separado.d) {
    paralelos.solo = copia(A);
    paralelos.solo0 = separado.d;
  }
  Motor.dejaElDolarAlBancoCentral(A, hasta || 0);
  /* mientras dura, el dólar lo maneja quien dirige el Banco Central */ if (A.day === separado.d) Motor.avisaIVA(A);
  let respuestas = null;
  estadoIA.exp = 1;
  estadoIA.por = quienes;
  estadoIA.est = 'Lo piensan aquellos a quienes les pasó algo';
  estadoIA.err = '';
  estadoIA.ctl = new AbortController();
  enchufesIA.redibuja();
  try {
    respuestas = await enchufesIA.juntaRespuestas('Lo piensan aquellos a quienes les pasó algo', quienes);
  } catch (error) {
    estadoIA.err = FALLA[error && error.code] || 'No se pudo consultar a la IA. El tiempo siguió sin sus decisiones.';
    if (!error || !error.code) console.error(error);
  }
  if (respuestas) {
    const probadas = (separado.t || []).map(x => String(x[0]).replace(/^x/, ''));
    for (const decidido of [...respuestas.P, ...respuestas.F]) {
      if (Array.isArray(decidido.reg)) decidido.reg = decidido.reg.filter(q => q && !probadas.includes(q.id));
      if (probadas.includes('mpc') || probadas.includes('expe')) delete decidido.gasto;
      if (probadas.includes('flo') || probadas.includes('cra')) delete decidido.dolar;
      if (probadas.includes('s_aum') || probadas.includes('s_des')) delete decidido.planta;
    }
    /* lo que se está probando no lo deshace nadie */ const resultado = aplica(respuestas, null);
    if (A.day === separado.d) Motor.esperan(A);
    (separado.ia = separado.ia || []).push({
      d: A.day,
      r: resultado[0],
      n: resultado[1],
      t: resultado[2],
      q: [...quienes].map(([k, v]) => [k, [...new Set(v.map(x => x[0]))]])
    });
    enchufesIA.anotaElDia();
  }
  estadoIA.exp = 0;
  estadoIA.por = null;
  estadoIA.est = '';
  estadoIA.ctl = null;
  return !!respuestas;
}
const anular = id => {
  const norma = (A.nor || []).find(l => l.id === id);
  if (norma) {
    enchufesIA.avisa(enchufesIA.haceElCambio('Derogada: ' + norma.tit, 'cong', 'dno' + id, () => Motor.deroga(A, id)));
    enchufesIA.redibuja();
  }
};
// ───────── una orden a uno solo ─────────
const NOVOL = /^(loto|robo|choque|incendio|hela|vaca|ied|accidente|enfermo|sana|trata|muerte|despide|dano|acc|hijo|canasta)$/,
  NOGR = /Percances|Clima|masivos|Corrida|^Salud$/;
const duenoDe = id => {
    const clase = tipo(id);
    return clase === 'persona' ? persona(id).h : id;
  },
  puedeOir = id => {
    const clase = tipo(id);
    return (
      ['persona', 'hogar', 'empresa', 'banco', 'gob', 'bc', 'iglesia'].includes(clase) &&
      !(clase === 'persona' && !Motor.opina(persona(id)))
    );
  };
const dirigeA = quien => (quien && quien.job && quien.job !== 'igl' && Motor.jefe(A, quien.job) === quien ? quien.job : '');
const oyente = id => (puedeOir(id) ? id : MANDA[id] || (id === 'cong' ? 'gob' : '')); // a quién le llega lo que se dice en cada lugar
const suyos = id => enchufesIA.acciones(id).filter(a => !a.ir && !NOVOL.test(a.id) && !NOGR.test(a.g));
const queSabe = id => {
  const casa = duenoDe(id),
    quien = tipo(id) === 'persona' && persona(id);
  return {
    h: casa,
    p: quien,
    crG: A.a[casa].k === 'hogar',
    crP: Motor.tomaGente(casa),
    T: [
      ...suyos(id).map(a => ['', a]),
      ...(quien
        ? suyos(casa)
            .filter(a => !suyos(id).some(b => b.id === a.id))
            .map(a => ['h:', a])
        : []),
      ...(quien && dirigeA(quien)
        ? suyos(dirigeA(quien))
            .filter(a => a.g === 'Personal')
            .map(a => ['j:', a])
        : [])
    ]
  };
}; // qué sabe hacer el juego por cada uno
async function preguntaOrden(id, txt) {
  // primero contesta con sus palabras; después, aparte, se pasa al juego
  const respuesta = await pide(pedidoOrden(id, txt)),
    dice = String((respuesta && respuesta.dice) || '')
      .trim()
      .slice(0, 500);
  if (!dice) throw { code: 'invalid_json' };
  const pasado = await pide(pedidoPasaO(id, txt, dice));
  if (!pasado || typeof pasado !== 'object') throw { code: 'invalid_json' };
  return cierraO(id, txt, dice, pasado);
}
function datosDeAccion(accion, dados) {
  // completa lo que pide la acción; errada: eligió algo que no estaba entre las opciones
  const datos = {};
  let errada = false;
  for (const campo of accion.f) {
    const dato = (dados || {})[campo.k];
    if (campo.t === 'sel') {
      const opcion = campo.o.find(o => String(o[0]) === String(dato));
      if (!opcion && dato !== undefined) errada = true;
      datos[campo.k] = String(opcion ? opcion[0] : campo.v !== undefined ? campo.v : campo.o[0] && campo.o[0][0]);
    } else if (campo.t === 'date') datos[campo.k] = /^\d{4}-\d\d-\d\d$/.test(dato) && (!campo.a || dato >= campo.a) ? dato : campo.v;
    else {
      const numero = +dato;
      datos[campo.k] = isFinite(numero) && dato !== undefined ? Math.max(campo.a, Math.min(campo.b, numero)) : campo.v;
    }
  }
  return { datos, errada };
}
function datoDicho(campo, datos) {
  if (campo.t === 'sel')
    return (/^[hp]\d+$/.test(datos[campo.k]) ? x => x : iniciaEnMinuscula)(
      (campo.o.find(o => String(o[0]) === String(datos[campo.k])) || [0, ''])[1]
    );
  if (campo.t === '$') return '$ ' + cifra(datos[campo.k]);
  return /%/.test(campo.l) ? cifra(datos[campo.k]) + '%' : datos[campo.k];
}
const accionDicha = (accion, datos) =>
  accion.l +
  (accion.f.length
    ? ` (${accion.f
        .map(campo => datoDicho(campo, datos))
        .filter(Boolean)
        .join(', ')})`
    : '');
function haceActos(id, casa, actos) {
  // hace de a una las acciones que pidió; devuelve lo que se hizo y lo que no se pudo
  const hechas = [],
    falla = [];
  for (const parte of [].concat(actos || []).slice(0, 4)) {
    const deQuien = /^h:/.test(parte && parte.id) ? casa : /^j:/.test(parte && parte.id) ? dirigeA(persona(id)) || id : id,
      accion = suyos(deQuien).find(a => a.id === String(parte && parte.id).replace(/^[hj]:/, ''));
    if (!accion) continue;
    const { datos, errada } = datosDeAccion(accion, parte.d);
    const hecho = errada ? false : enchufesIA.haceElCambio(`${accion.l}: ${NAME(deQuien)}`, deQuien, 'ia' + id + A.day, () => accion.go(datos));
    if (hecho === false) falla.push(`${accion.l}: ${errada ? 'no estaba entre las opciones.' : accion.no || 'no se pudo.'}`);
    else hechas.push(accionDicha(accion, datos));
  }
  return { hechas, falla };
}
function aplicaPedido(id, casa, listo, hechas) {
  // lo que cambia en su manera de hacer las cosas; devuelve lo que movió el motor
  const { hace, f: noHecho, ...pedida } = listo,
    quien = tipo(id) === 'persona' ? persona(id) : null,
    aplicar = () => (quien ? Motor.decidenP(A, [{ ...pedida, id: quien.id }])[casa] : Motor.decide(A, casa, pedida));
  let movidas = [];
  if (listo.algo)
    enchufesIA.haceElCambio(`Pedido a ${NAME(id)}`, id, 'ia' + id + A.day, () => {
      const planAntes = quien && JSON.stringify(quien.pl);
      movidas = aplicar() || [];
      if (quien && JSON.stringify(quien.pl) !== planAntes)
        hechas.push(quien.pl ? 'Su proyecto es ' + planTxt(quien.pl) : 'Dejó su proyecto');
      return movidas.length > 0 || hechas.length > 0;
    });
  else aplicar();
  return movidas;
}
function anotaPendientes(id, casa, hechas, falla) {
  if (!(A.dic && A.dic[0] && A.dic[0].id === casa)) return;
  const quien = tipo(id) === 'persona' ? persona(id) : null;
  falla.push(...pendTxt(A.dic[0]).map(x => x + '.'));
  Motor.anotaLoQueHizo(A, quien, hechas);
}
const ordenar = (id, txt) =>
  conCalma('Lo está pensando…', async () => {
    ecos();
    const listo = await preguntaOrden(id, txt);
    if (!tipo(id)) return;
    const casa = duenoDe(id),
      { hechas, falla } = haceActos(id, casa, listo.hace);
    for (const noPudo of [].concat(listo.no || []).slice(0, 3))
      falla.push(`${iniciaEnMayuscula(String(noPudo).slice(0, 120)).replace(/\.$/, '')}: el juego todavía no sabe hacerlo.`);
    const movidas = aplicaPedido(id, casa, listo, hechas);
    anotaPendientes(id, casa, hechas, falla);
    estadoIA.res[id] = { q: txt, dice: String(listo.dice || ''), hizo: [...hechas, ...movidas.map(cuentaH)], falla };
    if (separados.antes && separados.antes.key === 'ia' + id + A.day) {
      separados.antes.n = `Pedido a ${NAME(id)}`;
      Motor.nombraLaUltimaMarca(A, separados.antes.n);
    }
    estadoIA.ord[id] = '';
  });
const cuentaH = movida => {
  if (movida[3] === 'gsu') return `${movida[0]}: le ${movida[2] > movida[1] ? 'sube' : 'baja'} el sueldo a ${montoEnPesos(movida[2])}`;
  if (movida[3] === 'gto')
    return `Gastar ${movida[2] > movida[1] ? 'más' : 'menos'}: como ${cifra(movida[2])} de cada $100 que entran, en vez de ${cifra(movida[1])}, contando lo que saca de lo guardado`;
  if (movida[3] === 'tra') return `Pasa a sus precios ${cifra(movida[2])}% del cambio del IVA; venía en ${cifra(movida[1])}%`;
  if (/^va:/.test(movida[3]))
    return movida[2] <= 0
      ? `Dejar de comprar en ${NAME(movida[3].slice(3))}`
      : `Comprar ${cifra(Math.abs(movida[2] / Math.max(1, movida[1]) - 1) * 100)}% ${movida[2] > movida[1] ? 'más' : 'menos'} en ${NAME(movida[3].slice(3))}`;
  if (movida[3] === 'tcb')
    return Math.abs(movida[2] / movida[1] - 1) < 0.001
      ? `Deja fijo el dólar en $ ${cifra(movida[2])}`
      : `Fija el dólar en $ ${cifra(movida[2])}; estaba en $ ${cifra(movida[1])}`;
  if (movida[3] === 'cri') return 'Cambia cuándo toma y cuándo despide gente';
  if (movida[3] === 'gde') return `Despide a ${movida[0]}`;
  if (movida[3] === 'gen') return `Deja a cargo a ${movida[0]}`;
  const regla = REGLA_POR_ID[movida[3]],
    muestra = valor =>
      movida[3] === 'deu'
        ? montoEnPesos(valor)
        : movida[3] === 'mk'
          ? conSigno(valor - 100, 0) + '%'
          : movida[3] === 'pla'
            ? cifra(valor)
            : movida[3] === 'cum'
              ? cifra(valor) + '%'
              : textoDelValor(regla, valor);
  return movida[3] === 'mk'
    ? `Precios: ${conSigno((movida[2] / movida[1] - 1) * 100, 0)}%`
    : movida[3] === 'cum'
      ? movida[2] <= 0
        ? 'No cumple la ley'
        : `Cumple la ley ${cifra(movida[2])}% de las veces`
      : `${movida[0]}: de ${muestra(movida[1])} a ${muestra(movida[2])}`;
};
// ───────── cómo se ve ─────────
const quienDic = dicha =>
    dicha.w !== undefined && persona('p' + dicha.w) ? ['p' + dicha.w, nombreCompleto(persona('p' + dicha.w))] : [dicha.id, NAME(dicha.id)],
  cumpleTxt = pct =>
    pct === undefined ? '' : pct >= 95 ? 'Va a cumplir' : pct <= 5 ? 'No va a cumplir' : `Va a cumplir ${cifra(pct)}% de las veces`;
const pendTxt = dicha => [
  ...(dicha.f || []).map(x => 'Quiso ' + x),
  ...(dicha.s || []).map(x => `Depende de algo que todavía no pasó: «${x}»`),
  ...(dicha.sc || []).map(x => `No dijo cuánto: «${x}»`)
]; // lo que dijo que hace y no pasó, y por qué

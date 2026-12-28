/* Economía Espejo · Repetir un experimento: con lo que cada uno ya decidió, sin decisiones o preguntándoles de nuevo, y ver todas las corridas juntas.
   Se guarda el pueblo del día del cambio (con él y sin él), con su suerte: lo único que puede cambiar de una corrida a otra es lo que decide la gente.
   Va en un archivo que otra persona puede abrir en su juego. experimentoAbierto es el experimento; corridaEnCurso, el cambio que está corriendo ahora. */
'use strict';

const EXV = 1,
  COMOR = { ia: 'Con IA', reglas: 'Con las reglas', dichas: 'Con lo ya decidido' };
let experimentoAbierto = null,
  corridaEnCurso = null,
  avisoDelExperimento = '';
const claveR = ramal => [ramal.d, ramal.key, ramal.z].join('|'),
  corridaR = () =>
    experimentoAbierto && corridaEnCurso && corridaEnCurso === separados.antes ? experimentoAbierto.corridas[experimentoAbierto.va] : null;
function apunta(como) {
  // justo antes de que empiece a correr: la foto de los dos pueblos
  const ramal = separados.antes;
  if (!ramal || ramal.lib || A.day !== ramal.d || corridaEnCurso === ramal || !paralelos.antes) return;
  const { ia, iaf, ...resto } = ramal;
  experimentoAbierto = {
    juego: 'Economía Espejo',
    v: EXV,
    n: ramal.n,
    clave: claveR(ramal),
    r: copiaDe(resto),
    con: copia(A),
    sin: copia(paralelos.antes),
    base: null,
    va: 0,
    corridas: [{ como: como || 'reglas', dij: [], iaf: null }]
  };
  corridaEnCurso = ramal;
  avisoDelExperimento = '';
}
let LEX = []; // la lista de experimentos guardados en este navegador; cada uno está aparte, en 'x' + su número
const fallaEX = () => aviso('El navegador no dejó guardar el experimento. Guardalo en un archivo.', 8),
  renEX = () => {
    if (interfaz.panel === 'exps' || interfaz.panel === 'partida') dibujaFicha();
  };
function guardaEX() {
  // se guarda solo, cada vez que termina una corrida
  if (!experimentoAbierto || !experimentoAbierto.corridas.some(c => c.fin)) return;
  if (!experimentoAbierto.id) {
    experimentoAbierto.id = Date.now();
    experimentoAbierto.hoy = new Date().toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  const corrida = experimentoAbierto.corridas.find(c => c.fin),
    z = {
      id: experimentoAbierto.id,
      hoy: experimentoAbierto.hoy,
      n: experimentoAbierto.n,
      p: experimentoAbierto.con.p.length,
      dias: corrida.fin - experimentoAbierto.r.d,
      k: experimentoAbierto.corridas.length
    },
    i = LEX.findIndex(q => q.id === z.id);
  if (i < 0) LEX.unshift(z);
  else LEX[i] = z;
  grande(experimentoAbierto, 'x' + z.id)
    .then(() => grande(LEX, 'lista'))
    .catch(fallaEX);
}
const traeEX = () =>
  grande(undefined, 'lista')
    .then(lista => {
      const tengo = LEX.map(q => q.id);
      LEX = [...LEX, ...(lista || []).filter(q => !tengo.includes(q.id))];
      renEX();
    })
    .catch(() => {});
function filaDeGuardado(guardado) {
  const detalle = `${escapaHtml(guardado.hoy)}. ${cifraEntera(guardado.p)} personas, ${lapso(guardado.dias)}${guardado.k > 1 ? `, ${guardado.k} corridas` : ''}`;
  const botones = `<button data-xg="${guardado.id}">Abrir</button> <button class="lk" data-xb="${guardado.id}">Borrar</button>`;
  return `<li><span><b>${escapaHtml(guardado.n)}</b><br><small class="mut">${detalle}</small></span><span>${botones}</span></li>`;
}
function htmlGuardados() {
  const lista = LEX.length
    ? desplegable('exg', `Experimentos guardados: ${LEX.length}`, `<ul class="rows">${LEX.map(filaDeGuardado).join('')}</ul>`)
    : '';
  return `${lista}<div class="act"><button class="lk" data-xabre>Abrir un experimento desde un archivo</button></div>`;
}
function muestraEX(experimento) {
  if (interfaz.ini) comienza();
  if (interfaz.modo === 'libre') modo('exp');
  experimentoAbierto = experimento;
  corridaEnCurso = null;
  avisoDelExperimento = '';
  estadoIA.err = '';
  interfaz.sel = null;
  interfaz.panel = 'exps';
  interfaz.x.paso = 'repe';
  ponEnMarcha(false);
  dibujaFicha(true);
}
function vuelveR() {
  // probar otra cosa empieza en el mismo día y con el mismo pueblo, sin el cambio anterior
  const ramal = separados.antes;
  if (!ramal || corridaEnCurso !== ramal || A.day <= ramal.d) return;
  const W = copiaDe(experimentoAbierto.sin),
    marcas = A.marks.filter(m => m.d < ramal.d);
  Motor.ponFecha(W.ep);
  Motor.completa(W, W);
  limpiaMapa();
  A = W;
  Motor.anotaCadaPago(A, true);
  Motor.ponMarcas(A, marcas);
  Motor.nombraLaFrontera(W);
  paralelos = { antes: null, nunca: null };
  separados = { antes: null, nunca: null };
  corridaEnCurso = null;
  B = null;
  Pueblo.world = A;
  Interior.world = A;
  Pueblo.whole();
  graba(A);
}
const limpiaMapa = () => {
  Interior.salir();
  vaciaLosPagos();
  frena();
  Pueblo.sigue = null;
  Pueblo.sel = null;
  NACE = null;
  NACIDOS.clear();
  GRAFICOS.clear();
};

// ───── lo que decidió cada uno: se anota al contestar y se puede volver a usar ─────
async function responden(que, esquema) {
  // la respuesta de la gente: de la IA o, si se repite, la que ya dieron ese día
  const corrida = corridaR(),
    dia = A.day;
  if (estadoIA.rep) {
    const z = estadoIA.rep.shift();
    ecos();
    if (!z || z.d !== dia || !z.D) throw { code: z && z.d === dia ? 'nada' : 'sin_dicho' };
    return copiaDe(z.D);
  }
  let dicho = null;
  try {
    dicho = await piensan(null, que, esquema);
    return dicho;
  } finally {
    if (corrida && corrida === corridaR()) corrida.dij.push({ d: dia, D: dicho && copiaDe(dicho) });
  }
}

// ───── con qué terminó una corrida ─────
const claveM = () => [...new Set([...COMPARA.map(c => c[0]), 'exp', 'imp', 'tc'])].filter(k => k !== 'expd' && k !== 'impd');
function mideR(W) {
  // cada mes cerrado desde el cambio, lo que se vendió si fue un hecho, y cuánto le quedó en la cuenta a cada uno
  const primerMes = Math.floor(mesConParte(experimentoAbierto.r.d) - 0.001),
    claves = claveM(),
    ventas = W.ojo && experimentoAbierto.r.hc ? { casas: Object.keys(W.ojo.h).length, q: W.ojo.q, x: W.ojo.x } : null;
  return {
    fin: W.day,
    m: W.hist.filter(h => h.m > primerMes).map(h => Object.fromEntries(['m', ...claves].map(k => [k, h[k]]))),
    o: ventas,
    cta: Object.fromEntries(Object.entries(W.a).map(([k, a]) => [k, Math.round((a.dep || 0) * 1e4) / 1e4]))
  };
}
function cierraR() {
  // anota cómo terminó la que está a la vista
  const corrida = corridaR();
  if (!corrida || A.day <= experimentoAbierto.r.d) return;
  if (corrida.fin !== A.day) {
    Object.assign(corrida, mideR(A));
    if (experimentoAbierto.r.hc && A.he) corrida.sup = Object.keys(A.he.v).length;
    const decisiones = dijeron(separados.antes),
      temas = {};
    for (const decision of decisiones)
      for (const cambio of decision.h) {
        const tema = (temas[cambio[0]] = temas[cambio[0]] || [new Set(), new Set()]);
        tema[cambio[2] > cambio[1] ? 0 : 1].add(decision.w);
      }
    corrida.dec = Object.entries(temas)
      .map(([t, s]) => [t, s[0].size, s[1].size])
      .sort((a, b) => b[1] + b[2] - a[1] - a[2])
      .slice(0, 12);
    corrida.nd = new Set(decisiones.filter(d => d.h.length || (d.z && d.z.length)).map(d => d.w)).size;
  }
  if (paralelos.antes.day === A.day && (!experimentoAbierto.base || experimentoAbierto.base.fin < A.day))
    experimentoAbierto.base = mideR(paralelos.antes);
  guardaEX();
}
function igualR(una, otra) {
  // si dos corridas dieron lo mismo: cada cuenta y cada mes, con una parte en un millón de margen
  const parecidos = (x, y) => Math.abs((x || 0) - (y || 0)) <= 1e-6 * Math.max(1, Math.abs(x || 0)) + 1e-4;
  if (una.fin !== otra.fin) return false;
  return (
    Object.keys({ ...una.cta, ...otra.cta }).every(k => parecidos(una.cta[k], otra.cta[k])) &&
    una.m.length === otra.m.length &&
    una.m.every((h, i) => Object.keys(h).every(k => parecidos(h[k], otra.m[i][k])))
  );
}

// ───── correrlo otra vez ─────
function reponeR(experimento) {
  // el juego vuelve al día del cambio, con los dos pueblos como estaban
  const epoca = A.ep;
  Motor.ponFecha(experimento.con.ep);
  const W = copiaDe(experimento.con),
    sinCambio = copiaDe(experimento.sin);
  try {
    for (const pueblo of [W, sinCambio]) Motor.completa(pueblo, W);
    if (!(Math.abs(Motor.revisaLasCuentas(W)) < 1)) throw 0;
  } catch (error) {
    Motor.ponFecha(epoca);
    return false;
  }
  limpiaMapa();
  A = W;
  Motor.anotaCadaPago(A, true);
  for (const pueblo of [W, sinCambio]) Motor.nombraLaFrontera(pueblo);
  const ramal = copiaDe(experimento.r);
  Motor.ponMarcas(A, []);
  Motor.anotaMarca(A, ramal.key, ramal.n);
  paralelos = { antes: sinCambio, nunca: sinCambio };
  separados = { antes: ramal, nunca: { d: ramal.d, z: ramal.z, lib: 0 } };
  corridaEnCurso = ramal;
  Object.assign(interfaz, { sel: null, vs: 'antes', modo: 'exp', ini: 0, panel: 'exps' });
  B = elOtro();
  Pueblo.world = A;
  Interior.world = A;
  alInicio();
  Pueblo.whole();
  graba(A);
  graba(sinCambio);
  return true;
}
async function otraVez(como, cual, veces) {
  // como: 'dichas' (lo que decidieron en la corrida `cual`), 'reglas' o 'ia'
  const experimento = experimentoAbierto,
    x = interfaz.x,
    primera = experimento && experimento.corridas[0];
  if (!experimento || experimento.mov || estadoIA.est || faltan || !primera.fin) return;
  cierraR();
  estadoIA.err = '';
  avisoDelExperimento = '';
  if (como === 'ia' && !(await conectaParaRepetir())) return;
  for (let i = 0; i < (como === 'ia' ? veces || 1 : 1); i++) {
    const origen = experimento.corridas[cual] || primera;
    if (!(await repiteUnaVez(experimento, como, origen, primera, x))) return;
  }
}
async function conectaParaRepetir() {
  try {
    await conIA();
    return true;
  } catch (error) {
    estadoIA.err = FALLA[error.code] || 'No se pudo consultar a la IA.';
    dibujaFicha();
    return false;
  }
}
// una corrida entera; devuelve false si no hay que seguir con las que falten
async function repiteUnaVez(experimento, como, origen, primera, x) {
  if (!reponeR(experimento)) {
    avisoDelExperimento = 'Este juego no pudo abrir ese pueblo: se guardó con otra versión.';
    x.paso = 'repe';
    dibujaFicha(true);
    return false;
  }
  const ramal = separados.antes,
    corrida = abreCorrida(experimento, como, origen, x);
  const limite = ((como === 'dichas' && origen.iaf) || primera.iaf || [0, primera.fin])[1],
    fin = como === 'dichas' ? origen.fin : primera.fin;
  const termino = await correHasta(experimento, ramal, limite, fin, x);
  if (!termino) return false;
  const corto = x.corto || A.day < fin;
  if (como === 'ia') descartaSiNoContesto(experimento, corrida);
  else comparaConLaAnterior(experimento, como, origen, corrida, corto);
  x.paso = 'repe';
  guardaEX();
  dibujaFicha(true);
  return !(corto || corrida.dij.some(z => !z.D));
}
function abreCorrida(experimento, como, origen, x) {
  const corrida = { como, dij: [], iaf: null, ...(como === 'dichas' ? { de: experimento.corridas.indexOf(origen) } : {}) };
  experimento.corridas.push(corrida);
  experimento.va = experimento.corridas.length - 1;
  estadoIA.rep = como === 'dichas' ? copiaDe(origen.dij) : null;
  Object.assign(x, {
    k: experimento.r.hc ? 'he' : x.k === 'he' ? 'num' : x.k,
    ia: como === 'reglas' ? 0 : 1,
    d0: A.day,
    d1: (origen.iaf || [origen.fin])[0],
    corto: 0,
    seco: '',
    q: '',
    vi: 'este',
    paso: 'corre'
  });
  ponEnMarcha(false);
  dibujaFicha(true);
  return corrida;
}
// corre hasta el día en que terminó la original; da false si mientras tanto se pasó a otra cosa
async function correHasta(experimento, ramal, limite, fin, x) {
  let siguio = true;
  if (experimento.r.hc) siguio = await pasaHecho(ramal, limite);
  else if (x.ia) siguio = await pasaIA(ramal, limite);
  if (estadoIA.rep) estadoIA.err = '';
  estadoIA.rep = null;
  if (!siguio) return false;
  x.d1 = fin;
  while (A.day < fin && !x.corto) {
    await new Promise(listo => adelantar(Math.min(7, fin - A.day), listo));
    if (separados.antes !== ramal) return false;
  }
  await new Promise(finX);
  return true;
}
function comparaConLaAnterior(experimento, como, origen, corrida, corto) {
  const otra = como === 'dichas' ? origen : experimento.corridas.find(z => z !== corrida && z.como === 'reglas' && z.fin);
  if (corto) avisoDelExperimento = 'La frenaste antes de que terminara.';
  else if (otra) {
    if (igualR(otra, corrida)) {
      avisoDelExperimento = 'Dio lo mismo que la vez anterior: cada cuenta y cada mes.';
      experimento.corridas.splice(experimento.va, 1);
      experimento.va = experimento.corridas.indexOf(otra);
    } else
      avisoDelExperimento =
        'No dio lo mismo que la vez anterior. Puede ser que el juego haya cambiado desde entonces, o que otro navegador redondee distinto.';
  }
}
function descartaSiNoContesto(experimento, corrida) {
  if (corrida.dij.some(z => z.D)) return;
  avisoDelExperimento = 'La IA no contestó, así que esa corrida no se cuenta.';
  experimento.corridas.splice(experimento.va, 1);
  experimento.va = 0;
  corridaEnCurso = null;
}

// ───── todas las corridas, una al lado de la otra ─────
const nomR = i => {
  const corrida = experimentoAbierto.corridas[i],
    numero = experimentoAbierto.corridas.slice(0, i + 1).filter(z => z.como === 'ia').length;
  return corrida.como === 'ia' ? `Con IA, ${numero}` : corrida.como === 'dichas' ? `${nomR(corrida.de)}, otra vez` : COMOR.reglas;
};
const celdaDeCorrida = (valor, i) => `<td>${i ? `<b>${valor}</b>` : valor}</td>`;
// la tabla que compara: el nombre de cada cosa, sin el cambio, y una columna por corrida
function tablaAncha(cabeza, filas) {
  if (!filas.length) return '';
  const fila = x => `<tr><td>${x[0]}</td>${x.slice(1).map(celdaDeCorrida).join('')}</tr>`;
  return `<div class="anc"><table class="xt"><thead>${cabeza}</thead><tbody>${filas.map(fila).join('')}</tbody></table></div>`;
}
function tablaR() {
  const hechas = experimentoAbierto.corridas.map((c, i) => [c, i]).filter(([c]) => c.fin),
    base = experimentoAbierto.base;
  if (!hechas.length || !base) return '';
  const cab = `<tr><th></th><th>Sin el cambio</th>${hechas.map(([, i]) => `<th>${nomR(i)}</th>`).join('')}</tr>`,
    meses = Math.min(base.m.length, ...hechas.map(([c]) => c.m.length));
  let html = '';
  if (experimentoAbierto.r.hc && base.o) html += tablaDelHecho(cab, hechas, base);
  if (meses) html += tablaDeNumeros(cab, hechas, base, meses);
  else if (!experimentoAbierto.r.hc)
    html += '<p class="mut">Todavía no cerró ningún mes completo desde el cambio: no hay números para comparar.</p>';
  return html + tablaDeDecisiones(hechas);
}
function tablaDelHecho(cab, hechas, base) {
  const productos = experimentoAbierto.con.ojo.g || [];
  const todas = () => [base, ...hechas.map(x => x[0])];
  return tablaAncha(cab, [
    ['Se enteraron', '', ...hechas.map(([c]) => cifraEntera(c.sup || 0))],
    ['Casas que fueron a comprar', ...todas().map(z => cifraEntera(z.o.casas))],
    ...productos.map((i, j) => [
      `${Motor.PRODUCTOS_DEL_PUEBLO[i].n}, en ${Motor.PRODUCTOS_DEL_PUEBLO[i].u}`,
      ...todas().map(z => cifra(z.o.q[j], z.o.q[j] < 100 ? 1 : 0))
    ]),
    ['Lo que se vendió', ...todas().map(z => montoEnPesos(z.o.x))]
  ]);
}
function tablaDeNumeros(cab, hechas, base, meses) {
  const promedia = (z, medida) => {
      const cuantos = medida[5] ? Math.min(3, meses) : 1;
      return Motor.sumaDe(z.m.slice(meses - cuantos, meses).map(q => dato(q, medida[0]))) / cuantos;
    },
    separadas = COMPARA.map(medida => {
      const desvios = hechas.map(([z]) => separa({ a: z.m, b: base.m }, medida, meses - 1).u / medida[4]);
      return { c: medida, u: desvios, z: Math.max(...desvios.map(Math.abs)) };
    }).sort((p, q) => q.z - p.z),
    fuertes = separadas.filter(s => s.z >= 1).slice(0, 12),
    conIA = hechas.map(([c], j) => (c.como === 'ia' ? j : -1)).filter(j => j >= 0);
  const filas = (fuertes.length ? fuertes : separadas.slice(0, 5)).map(({ c }) => [
    c[1],
    c[2](promedia(base, c)),
    ...hechas.map(([z]) => c[2](promedia(z, c)))
  ]);
  const titulo = fuertes.length ? 'Lo que más se separó del pueblo sin el cambio.' : 'Casi nada se separó del pueblo sin el cambio.';
  const plazo = meses > 1 ? `Promedio de los últimos ${Math.min(3, meses)} meses` : 'El primer mes';
  const tabla = tablaAncha(cab, filas) + `<p class="mut">${titulo} ${plazo}; los saldos y los precios, al final.</p>`;
  return conIA.length > 1 ? tabla + resumeCorridasConIA(separadas, conIA) : tabla;
}
// en cuántas de las corridas con IA algo sube, baja o queda casi igual
function diceParaDondeFue(lados) {
  if (lados.every(x => x === lados[0])) return lados[0] > 0 ? 'sube siempre' : 'baja siempre';
  return [
    [1, 'sube'],
    [-1, 'baja'],
    [0, 'queda casi igual']
  ]
    .map(([k, n]) => [lados.filter(x => x === k).length, n])
    .filter(q => q[0])
    .map(([k, n]) => `${n} en ${k}`)
    .join(', ');
}
function resumeCorridasConIA(separadas, conIA) {
  const sentidos = medida => conIA.map(j => (medida.u[j] >= 1 ? 1 : medida.u[j] <= -1 ? -1 : 0)),
    parejas = separadas.filter(fila => {
      const lados = sentidos(fila);
      return lados[0] && lados.every(x => x === lados[0]);
    }),
    distintas = separadas.filter(fila => {
      const lados = sentidos(fila);
      return lados.some(x => x !== lados[0]);
    }),
    renglon = medida => `<li><span>${medida.c[1]}</span><span class="r"><b>${diceParaDondeFue(sentidos(medida))}</b></span></li>`;
  const lista = filas => `<ul class="rows fu">${filas.slice(0, 8).map(renglon).join('')}</ul>`;
  return (
    `<h3>En las ${conIA.length} corridas con IA</h3>` +
    (parejas.length ? `<p>Fue para el mismo lado en todas:</p>${lista(parejas)}` : '') +
    (distintas.length ? `<p>Cambió según lo que decidieron:</p>${lista(distintas)}` : '') +
    (parejas.length + distintas.length ? '' : '<p>Nada se separó lo suficiente en ninguna.</p>')
  );
}
function tablaDeDecisiones(hechas) {
  const conDecision = hechas.filter(([c]) => c.dec && c.dec.length);
  if (!conDecision.length) return '';
  const totales = new Map();
  for (const [corrida] of conDecision)
    for (const [tema, suben, bajan] of corrida.dec) totales.set(tema, (totales.get(tema) || 0) + suben + bajan);
  const cabeza = `<tr><th></th>${conDecision.map(([, i]) => `<th>${nomR(i)}</th>`).join('')}</tr>`;
  const cuenta = (corrida, tema) => {
    const z = corrida.dec.find(x => x[0] === tema);
    return z ? [z[1] && `${z[1]} más`, z[2] && `${z[2]} menos`].filter(Boolean).join(', ') : 'nadie';
  };
  const masDecididos = [...totales].sort((p, q) => q[1] - p[1]).slice(0, 8);
  return `<h3>Qué decidieron</h3>${tablaAncha(cabeza, [
    ['Cambiaron algo', ...conDecision.map(([c]) => cifraEntera(c.nd))],
    ...masDecididos.map(([tema]) => [escapaHtml(tema), ...conDecision.map(([corrida]) => cuenta(corrida, tema))])
  ])}`;
}
function htmlRepe() {
  const experimento = experimentoAbierto;
  if (!experimento)
    return `${avisoDelExperimento ? `<p class="mal" role="alert">${avisoDelExperimento}</p>` : ''}<button data-xotro>Volver</button>`;
  const primera = experimento.corridas[0],
    conIA = experimento.corridas.map((c, i) => [c, i]).filter(([c]) => c.como === 'ia' && c.dij.some(z => z.D)),
    dias = primera.fin - experimento.r.d,
    mio = corridaEnCurso && corridaEnCurso === separados.antes;
  return (
    `<p class="xn"><b>${escapaHtml(experimento.n)}</b></p><p class="mut">${cifraEntera(experimento.con.p.length)}` +
    ` personas, ${lapso(dias)}. Siempre es la misma gente, el mismo día y la misma suerte: lo único que cambia es lo que decide cada uno.</p>` +
    `${avisoDelExperimento ? `<p role="status"><b>${avisoDelExperimento}</b></p>` : ''}` +
    `${estadoIA.err ? `<p class="mal" role="alert">${estadoIA.err}</p>` : ''}
    ` +
    `${
      experimento.mov
        ? '<p>No se puede repetir igual: mientras corría se cambió algo más.</p>'
        : `<h3>Correrlo otra vez</h3>${mio ? '' : '<p class="mut">Reemplaza el pueblo que tenés abierto.</p>'}<ul class="rows repe">
    ${conIA.length ? `<li><span>Con lo que ya decidió cada uno${conIA.length > 1 ? ` <select id="rde" aria-label="De qué corrida">${conIA.map(([, i]) => `<option value="${i}">${nomR(i)}</option>`).join('')}</select>` : ''}<small class="mut">Tiene que dar lo mismo. No usa la IA.</small></span><button data-repe="dichas">Correr</button></li>` : ''}
    <li><span>Sin decisiones<small class="mut">Reaccionan con las reglas del juego. No usa la IA.</small></span><button data-repe="reglas">Correr</button></li>
    <li><span>Preguntándoles de nuevo <select id="rve" aria-label="Cuántas veces"><option value="1">1 vez</option><option value="3">3 veces</option><option value="5">5 veces</option></select><small class="mut">Pueden decidir otra cosa. ${conQue()}</small></span><button data-repe="ia">Preguntar</button></li></ul>`
    }` +
    `
    ${tablaR()}<div class="act">${mio ? '<button data-xver>Ver el resultado completo</button>' : ''}` +
    `<button data-repe="baja">Guardar en un archivo</button><button data-xotro>Probar otro cambio</button></div>` +
    `<p class="mut">El archivo lleva el pueblo, el cambio, lo que decidió cada uno y los resultados. No lleva tu clave ni tu cuenta.</p>`
  );
}

// ───── el archivo ─────
function limpiaR(dato, nivel = 0) {
  // un archivo ajeno entra como datos: ningún texto puede traer código para la página
  if (typeof dato === 'string') return dato.replace(/[<>"]/g, c => ({ '<': '‹', '>': '›', '"': '”' })[c]).replace(/&(?=#|\w+;)/g, 'y ');
  if (!dato || typeof dato !== 'object') return dato;
  if (nivel > 40) throw 0;
  if (Array.isArray(dato)) return dato.map(x => limpiaR(x, nivel + 1));
  const limpio = {};
  for (const clave of Object.keys(dato)) {
    if (/[<>"'&]|^(__proto__|constructor|prototype)$/.test(clave)) throw 0;
    limpio[clave] = limpiaR(dato[clave], nivel + 1);
  }
  return limpio;
}
function leeR(texto) {
  // devuelve el experimento, o por qué no se puede
  let experimento;
  try {
    experimento = JSON.parse(texto);
  } catch (error) {
    return 'Ese archivo no es un experimento de este juego.';
  }
  if (experimento && experimento.tipo === 'pueblo') return 'Ese archivo es un pueblo: se abre en el punto de partida, con «Abrir un pueblo desde un archivo».';
  if (
    !experimento ||
    experimento.juego !== 'Economía Espejo' ||
    !experimento.con ||
    !experimento.sin ||
    !experimento.r ||
    !Array.isArray(experimento.corridas)
  )
    return 'Ese archivo no es un experimento de este juego.';
  if (experimento.v !== EXV || experimento.con.v !== A.v || experimento.sin.v !== A.v) return 'Se guardó con otra versión del juego.';
  try {
    experimento = limpiaR(experimento);
  } catch (error) {
    return 'El archivo trae algo que no debería, así que no se abrió.';
  }
  const bien = W =>
    W.a &&
    Array.isArray(W.p) &&
    W.p.length <= 1200 &&
    Array.isArray(W.hist) &&
    Array.isArray(W.sem) &&
    W.border === 'pais' &&
    Number.isFinite(W.ep) &&
    Number.isFinite(W.day);
  return bien(experimento.con) &&
    bien(experimento.sin) &&
    experimento.con.day === experimento.r.d &&
    experimento.corridas.length &&
    experimento.corridas.every(
      corrida =>
        COMOR[corrida.como] &&
        Array.isArray(corrida.dij) &&
        (!corrida.fin || (Number.isFinite(corrida.fin) && corrida.fin - experimento.r.d <= 3700 && Array.isArray(corrida.m) && corrida.cta))
    ) &&
    experimento.corridas[0].fin
    ? experimento
    : 'Al archivo le falta una parte.';
}
async function abreR(archivo) {
  if (!archivo || estadoIA.est || faltan) return;
  const experimento = archivo.size > 9e7 ? 'El archivo es demasiado grande.' : leeR(await archivo.text());
  if (typeof experimento === 'string') {
    aviso(experimento, 8);
    return;
  }
  delete experimento.id;
  delete experimento.hoy;
  muestraEX(experimento);
  guardaEX();
}
const bajaR = () => {
  cierraR();
  baja(
    `experimento-${nomArchivo(experimentoAbierto.n)}.json`,
    JSON.stringify(experimentoAbierto),
    'application/json',
    'Experimento guardado.'
  );
};
function eligeUnArchivo(alElegir) {
  const entrada = document.createElement('input');
  entrada.type = 'file';
  entrada.accept = '.json,application/json';
  entrada.onchange = () => alElegir(entrada.files[0]);
  entrada.click();
}
function tocaRepe(datos) {
  // botones de repetir; devuelve true si era uno de estos
  if ('xrepe' in datos) {
    cierraR();
    avisoDelExperimento = '';
    estadoIA.err = '';
    interfaz.x.paso = 'repe';
    ponEnMarcha(false);
    dibujaFicha(true);
  } else if ('xabre' in datos) {
    eligeUnArchivo(abreR);
  } else if (datos.xg) {
    if (estadoIA.est || faltan) return true;
    grande(undefined, 'x' + datos.xg)
      .then(experimento => {
        if (experimento) muestraEX(experimento);
        else aviso('No se encontró ese experimento.');
      })
      .catch(() => aviso('No se pudo abrir ese experimento.'));
  } else if (datos.xb) {
    const boton = $('ficha').querySelector(`[data-xb="${datos.xb}"]`);
    ask(boton.closest('li'), 'Se borra de este navegador y no se puede recuperar.', 'Borrar', () => {
      LEX = LEX.filter(q => q.id !== +datos.xb);
      if (experimentoAbierto && experimentoAbierto.id === +datos.xb) delete experimentoAbierto.id;
      grande(null, 'x' + datos.xb)
        .then(() => grande(LEX, 'lista'))
        .catch(() => {});
    });
  } else if (datos.repe === 'baja') bajaR();
  else if (datos.repe) otraVez(datos.repe, +($('rde') || {}).value || 0, +($('rve') || {}).value || 1);
  else return false;
  return true;
}

/* Economía Espejo · experimento: un cambio, un tiempo y el resultado de los dos mundos, en un solo recorrido.
   interfaz.x guarda en qué paso está: 'armar', 'corre' o 'ver'. El resultado sirve igual para lo que se cambia tocando el mapa. */
const PASA = [
  [0, 'En tiempo real'],
  [30, 'Pasar 1 mes'],
  [365, 'Pasar 1 año']
];
const FOCO = {
  est0: 'gob',
  est1: 'gob',
  est2: 'gob',
  est3: 'gob',
  sinfie: 'plaza',
  masfie: 'plaza',
  masfer: 'gob',
  sinfer: 'gob',
  iva: 'gob',
  dosmil1: 'bc',
  corrida: 'bn',
  simons: 'bn',
  simcor: 'bn',
  cordol: 'bc',
  panico: 'super',
  cierre: 'bs',
  albanil: 'obra',
  faltan: 'obra',
  granizo: 'aseg',
  fondo: 'igl',
  nadie: 'igl',
  emitir: 'gob',
  ajuste: 'gob',
  tope: 'super',
  abrir: 'coop',
  cerrar: 'super',
  ladrillo: 'obra',
  urba: 'h47',
  vaca1: 'h1',
  hela1: 'h2',
  enf1: 'h2',
  iglvac: 'igl',
  seco: 'luz',
  sinsub: 'luz',
  priluz: 'luz',
  gascaro: 'gas',
  ajp: 'super',
  ajq: 'super',
  exhid: 'hidro',
  exhid2: 'hidro',
  eufo: 'bolsa',
  avance: 'inst'
};
const experimentoNuevo = () => ({ paso: 'armar', k: 'num', id: 'iva', v: 15, e: 'corrida', t: 0, q: '', seco: '' });
const lapso = dias =>
  dias < 45
    ? `${dias} ${dias === 1 ? 'día' : 'días'}`
    : dias < 345
      ? `${cifra(dias / 30.4)} meses`
      : dias < 380
        ? '1 año'
        : dias % 365 < 20
          ? `${Math.floor(dias / 365)} años`
          : `${cifra(dias / 365, 1)} años`;

// Qué se compara al final: [clave, nombre, formato, modo, cuánto tiene que separarse para que valga mirarlo, 1 si se promedia por mes, 1 si se mide contra el producto del mes]
const COMPARA = [
  ['gdpR', 'Producto del mes, sin inflación', montoEnPesos, 1, 3, 1],
  ['un', 'Desempleo', porciento(1), 2, 1, 1],
  ['com', 'Lo que se lleva la gente de la góndola', montoEnPesos, 1, 3, 1],
  ['aho', 'Ahorro promedio de un hogar, sin inflación', montoEnPesos, 1, 5],
  ['gan', 'Ganancia de las empresas, sin inflación', montoEnPesos, 1, 4, 1, 1],
  ['wr', 'Sueldo promedio, sin inflación', montoEnPesos, 1, 3, 1],
  ['cpi', 'Índice de precios', valor => cifra(valor), 1, 2],
  ['gini', 'Desigualdad de ingresos (Gini × 100)', valor => cifra(valor), 2, 2, 1],
  ['m2', 'Dinero en cuentas', montoEnPesos, 1, 8],
  ['cred', 'Préstamos', montoEnPesos, 1, 10],
  ['inv', 'Inversión de las empresas', montoEnPesos, 1, 1.5, 1, 1],
  ['efe', 'Billetes guardados en casa', montoEnPesos, 1, 10, 0, 1],
  ['usdh', 'Dólares guardados por los hogares', enDolares, 1, 25],
  ['gin', 'Lo que recauda el Estado', montoEnPesos, 1, 6, 1],
  ['gout', 'Lo que gasta el Estado', montoEnPesos, 1, 6, 1],
  ['deuda', 'Deuda del Estado en pesos', montoEnPesos, 1, 10, 0, 1],
  ['expd', 'Exportaciones, en dólares', enDolares, 1, 10, 1],
  ['impd', 'Importaciones, en dólares', enDolares, 1, 8, 1],
  ['usd', 'Reservas en dólares', enDolares, 1, 15],
  ['tc', 'Precio del dólar', cotizacion, 1, 5],
  ['hp', 'Precio de una casa común', montoEnPesos, 1, 6],
  ['lcut', 'Luz que faltó', porciento(0), 2, 4, 1],
  ['acut', 'Agua que faltó', porciento(0), 2, 4, 1],
  ['gcut', 'Gas que faltó', porciento(0), 2, 6, 1],
  ['pers', 'Habitantes', valor => cifra(valor), 3, 3]
];
const dato = (mes, clave) =>
  clave === 'expd' ? mes.exp / mes.tc : clave === 'impd' ? mes.imp / mes.tc : (mes[clave] || 0) * (clave === 'gini' ? 100 : 1); // lo que se compra y vende afuera va en dólares: en pesos, una devaluación lo infla
const MESES = () => Math.max(1, Math.min(3, Math.floor((A.day - separados[interfaz.vs].d) / 30)));
function propio(id) {
  // lo de quien tocaste: sus ventas, costos, caja o ingresos en los dos mundos
  const clase = id && tipo(id);
  if (!['empresa', 'banco', 'hogar', 'persona', 'iglesia'].includes(clase) || (clase === 'persona' && !persona(id))) return [];
  const meses = MESES(),
    filas = [],
    anota = (clave, titulo, conCambio, sinCambio, formato, modo, serie) => {
      const diferencia =
        modo === 1
          ? Math.abs(sinCambio) < 1e-6
            ? Math.abs(conCambio) < 1e-6
              ? 0
              : 100
            : ((conCambio - sinCambio) / Math.abs(sinCambio)) * 100
          : conCambio - sinCambio;
      filas.push({
        k: clave,
        t: titulo,
        f: formato,
        m: modo,
        a: conCambio,
        b: sinCambio,
        d: diferencia,
        s: serie,
        z: Math.abs(diferencia) / (modo === 1 ? 3 : 1)
      });
    };
  for (const [titulo, , serie, formato, modo] of tablero(id).T) {
    if (!serie) continue;
    const conCambio = serie(A),
      sinCambio = serie(B);
    if (!conCambio.length || !sinCambio.length) continue;
    const promedia = lista => {
      const ultimos = lista.slice(/mes|semana|Sueldo|Resultado/.test(titulo) ? -meses : -1);
      return Motor.sumaDe(ultimos.map(x => x[1])) / ultimos.length;
    };
    anota('p:' + titulo, titulo, promedia(conCambio), promedia(sinCambio), formato, modo, serie);
  }
  if (clase === 'empresa' && A.px[id] !== undefined && B.px[id] !== undefined)
    anota('p:px', 'Sus precios (100 al comienzo)', A.px[id] * 100, B.px[id] * 100, v => cifra(v), 1);
  const compradoAfuera = W =>
      W.prev[id]
        ? Motor.sumaDe(
            Object.entries(W.prev[id].out)
              .filter(([k]) => /mporta|afuera/.test(k))
              .map(x => x[1])
          )
        : 0,
    x = compradoAfuera(A),
    y = compradoAfuera(B);
  if (clase === 'empresa' && x + y > 1) anota('p:af', 'Lo que compró afuera, último mes', x, y, montoEnPesos, 1);
  return filas;
}
function separan() {
  // cada indicador en los dos mundos, del que más se separó al que menos
  const meses = MESES(),
    mideEn = (W, clave, porMes) => {
      const historial = W.hist.slice(porMes ? -meses : -1);
      return Motor.sumaDe(historial.map(x => dato(x, clave))) / Math.max(1, historial.length);
    };
  const producto = Math.max(1, mideEn(B, 'gdpR', 1));
  return COMPARA.map(([clave, titulo, formato, modo, umbral, porMes, contraProducto]) => {
    const conCambio = mideEn(A, clave, porMes),
      sinCambio = mideEn(B, clave, porMes),
      diferencia =
        modo === 1
          ? Math.abs(sinCambio) < 1e-6
            ? Math.abs(conCambio) < 1e-6
              ? 0
              : 100
            : ((conCambio - sinCambio) / Math.abs(sinCambio)) * 100
          : conCambio - sinCambio;
    const i = (contraProducto ? (Math.abs(conCambio - sinCambio) / producto) * 100 : Math.abs(diferencia)) / umbral;
    return {
      k: clave,
      t: titulo,
      f: formato,
      m: modo,
      a: conCambio,
      b: sinCambio,
      d: diferencia,
      i,
      rel: contraProducto,
      z: Math.min(12, i)
    };
  }).sort((x, y) => y.i - x.i);
}
// Lo que pasó en un caso real, para poner al lado del experimento de la crisis en etapas: [nombre, valor real, de dónde sale, enlace, clave, modo]
const NACION = 'https://www.lanacion.com.ar/economia/',
  BMF = 'https://www.bcra.gob.ar/archivos/Pdfs/Publicaciones/BMyF%202002%20web.pdf';
const PASO01 = [
  [
    'Producto, sin inflación',
    '−10,9%',
    'Estadística oficial, en la prensa',
    NACION + 'el-pbi-cayo-109-por-ciento-durante-2002-nid482035',
    'gdpR'
  ],
  [
    'Inversión, sin inflación',
    '−36%',
    'Estadística oficial, en la prensa',
    NACION + 'el-pbi-cayo-109-por-ciento-durante-2002-nid482035',
    'invR'
  ],
  ['Sueldo, sin inflación', '−24%', 'Boletín de su banco central', BMF, 'wr'],
  ['Desempleo', '+3,2 pts', 'CEPAL, en siete meses', 'https://repositorio.cepal.org/bitstream/handle/11362/10881/1/079151167_es.pdf', 'un'],
  ['Precios', '+41%', 'Boletín de su banco central', BMF, 'cpi'],
  [
    'Dólar, en su punto más alto',
    '+265%',
    'CEDLAS, a mitad de año',
    'https://www.cedlas.econo.unlp.edu.ar/wp/en/devaluacion-caida-del-salario-real-y-ajuste-de-la-calidad-2/',
    'tcx'
  ],
  [
    'Dólar, al año',
    '+237%',
    'CEDLAS, a fin de año',
    'https://www.cedlas.econo.unlp.edu.ar/wp/en/devaluacion-caida-del-salario-real-y-ajuste-de-la-calidad-2/',
    'tc'
  ],
  [
    'Importaciones, en dólares',
    '−56%',
    'Estadística oficial, en la prensa',
    NACION + 'fuerte-superavit-comercial-en-2002-nid470605',
    'impd'
  ],
  ['Exportaciones, en dólares', '−5%', 'Estadística oficial, en la prensa', NACION + 'fuerte-superavit-comercial-en-2002-nid470605', 'expd']
];
function mide01(conEl, sinEl, desde) {
  // el primer año del experimento frente al mismo año sin él; precios y dólar, al final de ese año
  const primerMes = Math.floor(mesConParte(desde)),
    mideAnio = (W, clave) => {
      const meses = W.hist.filter(x => x.m > primerMes && x.m <= primerMes + 12),
        valorDe = x =>
          clave === 'impd' ? x.imp / x.tc : clave === 'expd' ? x.exp / x.tc : clave === 'invR' ? x.inv / x.cpi : x[clave] || 0;
      return !meses.length
        ? 0
        : clave === 'tcx'
          ? Math.max(...meses.map(x => x.tc))
          : clave === 'cpi' || clave === 'tc'
            ? valorDe(meses.at(-1))
            : Motor.sumaDe(meses.map(valorDe)) / meses.length;
    };
  return PASO01.map(paso => {
    const conCambio = mideAnio(conEl, paso[4]),
      sinCambio = mideAnio(sinEl, paso[4]);
    return paso[4] === 'un' ? conCambio - sinCambio : sinCambio ? (conCambio / sinCambio - 1) * 100 : 0;
  });
}
function htmlFilaDelCasoReal(paso, valor) {
  const tuPueblo = paso[4] === 'un' ? conSigno(valor, 1) + ' pts' : conSigno(valor, 0) + '%';
  return `<tr><td>${paso[0]}<br><a class="mut" href="${paso[3]}" target="_blank" rel="noopener">${paso[2]}</a></td><td>${tuPueblo}</td><td><b>${paso[1]}</b></td></tr>`;
}
function alLado(ensayo) {
  if (ensayo.key !== 'expdosmil1' || interfaz.vs !== 'antes') return '';
  if (A.day - ensayo.d < 340) return '<p class="mut">Cuando pase un año vas a poder compararlo con lo que pasó en un caso real.</p>';
  const valores = mide01(A, B, ensayo.d);
  const filas = PASO01.map((paso, i) => htmlFilaDelCasoReal(paso, valores[i])).join('');
  return `<h3>Al lado de un caso real</h3><table class="xt"><thead><tr><th></th><th>Tu pueblo, primer año</th><th>El caso real</th></tr></thead><tbody>${filas}</tbody></table>
    <details data-o="no01"><summary>Por qué no da igual</summary><div><p>El pueblo arranca con casi todos trabajando, sin deudas en dólares y vendiendo afuera más de lo que compra. El país real llegaba con tres años de recesión, 18% de desempleo y deudas en dólares.</p><p>Las empresas del pueblo tardan mucho en despedir y los bancos siguen prestando, así que el desempleo y el crédito casi no acusan el golpe.</p><p>El sueldo cae porque el experimento supone que casi no se actualiza: es un dato que se carga, no un resultado.</p><p>El dólar salta y después vuelve porque al pueblo le siguen entrando dólares por lo que exporta. En el caso real se quedó arriba.</p></div></details>`;
}
// ───────── hasta dónde llegó un cambio: a quién le tocó primero, a quién después y a quién no ─────────
function hechos(conEl, sinEl) {
  // lo que cambia en el acto y no es un pago: quiénes van a la iglesia, una vaca, una heladera, un enfermo, un trabajo
  const cosas = [],
    vanAMisa = W => W.p.filter(p => p.fe || p.job === 'igl').length,
    x = vanAMisa(conEl),
    y = vanAMisa(sinEl);
  if (x !== y) cosas.push(['igl', `${x === 1 ? 'va' : 'van'} ${x} en vez de ${y}`]);
  const porId = new Map(sinEl.p.map(p => [p.id, p])),
    porCasa = {},
    anota = (id, texto) => (porCasa[id] = porCasa[id] || []).push(texto);
  for (const vecino of conEl.p) {
    const antes = porId.get(vecino.id);
    if (!antes) anota(vecino.h, `llega ${vecino.n}`);
    else {
      if (vecino.sick && !antes.sick) anota(vecino.h, `${vecino.n} se enferma`);
      if (vecino.job !== antes.job)
        anota(vecino.h, vecino.job ? `${vecino.n} entra a trabajar en ${conEl.a[vecino.job].n}` : `${vecino.n} se queda sin trabajo`);
      if (vecino.w !== antes.w && vecino.job === antes.job && vecino.w)
        anota(vecino.h, `el sueldo de ${vecino.n} pasa de ${montoEnPesos(antes.w)} a ${montoEnPesos(vecino.w)}`);
    }
    porId.delete(vecino.id);
  }
  for (const antes of porId.values()) anota(antes.h, `falta ${antes.n}`);
  for (const casa of Motor.hogares(conEl)) {
    const conCambio = conEl.a[casa],
      sinCambio = sinEl.a[casa];
    if (sinCambio.vaca && !conCambio.vaca) anota(casa, 'se quedan sin la vaca');
    if (sinCambio.dur.hela && !conCambio.dur.hela) anota(casa, 'se quedan sin heladera');
    if (sinCambio.dur.auto && !conCambio.dur.auto) anota(casa, 'se quedan sin auto');
  }
  return cosas.concat(Object.entries(porCasa).map(([id, l]) => [id, l.join('; ')]));
}
function rastro() {
  // anota el primer día en que a cada uno le cambia lo que cobra o lo que paga
  const ensayo = separados.antes,
    sinEl = paralelos.antes;
  if (!ensayo || !sinEl || !A.ac || !sinEl.ac || sinEl.day !== A.day) return;
  ensayo.lle = ensayo.lle || {};
  const huella = Motor.huella(A, sinEl),
    meses = Math.max(1, (A.day - ensayo.d) / 30);
  for (const id in huella) if (!(id in ensayo.lle) && huella[id].z * meses > 0.02 && huella[id].g > 5) ensayo.lle[id] = A.day - ensayo.d;
}
// El informe: frases armadas solo con lo que el motor registró en los dos pueblos. Nada se supone ni se redacta de más
const enFila = lista =>
  lista.length < 2 ? lista.join('') : lista.slice(0, -1).join(', ') + (/^h?i[^ae]/i.test(lista.at(-1)) ? ' e ' : ' y ') + lista.at(-1);
const enSer = dias =>
  dias < 1 ? 'el mismo día' : dias === 1 ? 'al día siguiente' : dias < 60 ? `a los ${dias} días` : `a los ${cifra(dias / 30.4)} meses`;
const nom = id =>
    LUGAR[id] ||
    (/^Familia /.test(A.a[id].n) ? 'la ' : '') +
      (tipo(id) === 'hogar'
        ? A.a[id].n.replace(/^Familia/, 'familia').replace(/^Casa p/, 'la casa p')
        : 'ext' === id
          ? 'el resto del mundo'
          : A.a[id].n),
  aLo = texto => ('a ' + texto).replace(/^a el /, 'al '),
  mayus = texto => texto[0].toUpperCase() + texto.slice(1);
const lado = x => (Math.abs(x.di) >= Math.abs(x.dd) ? [x.di, 'i'] : [x.dd, 'o']),
  motivos = x => {
    const [diferencia, entraOSale] = lado(x);
    return x.l.filter(y => y[0] === entraOSale && y[2] * diferencia > 0);
  };
function fraseDeCuanto(huella, id) {
  const [diferencia, entraOSale] = lado(huella[id]),
    motivo = motivos(huella[id])[0];
  const movio = `${entraOSale === 'i' ? 'recibió' : 'pagó'} ${montoEnPesos(Math.abs(diferencia))} ${diferencia < 0 ? 'menos' : 'más'}`;
  return `${movio}${motivo ? `, sobre todo por ${iniciaEnMinuscula(motivo[1])}` : ''}`;
}
function fraseDeLoInmediato(enElActo) {
  if (enElActo.length > 3) {
    const ejemplos = enFila(enElActo.slice(0, 2).map(x => `${nom(x[0])} (${x[1]})`));
    return `El cambio les tocó en el acto a ${enElActo.length}, entre ellos ${ejemplos}.`;
  }
  return `Lo primero que cambió: ${enElActo.map(x => `en ${nom(x[0])}, ${x[1]}`).join('; ')}.`;
}
function agrupaLosPagos(huella, primero, demas) {
  // el mismo pago visto de los dos lados: así pasa de uno a otro
  const cadenas = {};
  for (const id of demas) {
    const [diferencia, entraOSale] = lado(huella[id]);
    if (entraOSale !== 'i') continue;
    const motivo = motivos(huella[id]).find(suyo => huella[primero].l.some(y => y[1] === suyo[1] && y[0] === 'o' && y[2] * suyo[2] > 0));
    if (motivo) (cadenas[motivo[1]] = cadenas[motivo[1]] || []).push([id, motivo]);
  }
  return Object.values(cadenas)
    .sort((uno, otro) => Motor.sumaDe(otro.map(x => Math.abs(x[1][2]))) - Motor.sumaDe(uno.map(x => Math.abs(x[1][2]))))
    .slice(0, 3);
}
function fraseDeGrupo(grupo, i) {
  const esUno = grupo.length === 1,
    monto = montoEnPesos(Motor.sumaDe(grupo.map(x => Math.abs(x[1][2]))));
  const nombres = [...grupo.slice(0, 3).map(x => nom(x[0])), ...(grupo.length > 3 ? [`${grupo.length - 3} más`] : [])];
  const signo = grupo[0][1][2] < 0 ? 'menos' : 'más';
  return `${i ? 'También' : 'De ahí pasó'} ${aLo(enFila(nombres))}: ${monto} ${signo}${esUno ? '' : ' entre todos'}, por ${iniciaEnMinuscula(grupo[0][1][1])}.`;
}
function fraseDelConjunto(generales) {
  if (!generales.length) return 'En el conjunto del pueblo, los precios, el empleo y la producción casi no se movieron.';
  const movidos = generales.slice(0, 3).map(x => `${iniciaEnMinuscula(x.t.split(',')[0])} (${difer(x.a, x.b, x.m)})`);
  return `En el conjunto del pueblo, lo que más se movió: ${enFila(movidos)}.`;
}
function informe(huella, ids, llegadas, enElActo, generales) {
  const frases = [],
    periodo = cifra(A.day - separados.antes.d) + (A.day - separados.antes.d === 1 ? ' día' : ' días'),
    cuanto = id => fraseDeCuanto(huella, id);
  if (enElActo.length) frases.push(fraseDeLoInmediato(enElActo));
  if (!ids.length) {
    frases.push(`En ${periodo} todavía no se movieron las cuentas de nadie${enElActo.length ? ' más allá de eso' : ''}.`);
    return frases;
  }
  const orden = ids.slice().sort((a, b) => llegadas[a] - llegadas[b] || huella[b].z - huella[a].z),
    primero = orden.filter(id => llegadas[id] <= llegadas[orden[0]] + 3).sort((a, b) => huella[b].z - huella[a].z)[0];
  frases.push(
    `Las primeras cuentas que se movieron fueron las de ${nom(primero)}`.replace(/de el /, 'del ') +
      `, ${enSer(llegadas[primero])}: en ${periodo} ${cuanto(primero)}.`
  );
  const demas = ids.filter(id => id !== primero).sort((a, b) => huella[b].z - huella[a].z),
    grupos = agrupaLosPagos(huella, primero, demas);
  grupos.forEach((grupo, i) => frases.push(fraseDeGrupo(grupo, i)));
  const contados = new Set([primero, ...grupos.flat().map(x => x[0])]),
    otros = demas.filter(id => !contados.has(id)).slice(0, 2);
  if (otros.length) frases.push(`Después, ${enFila(otros.map(id => `${nom(id)} ${cuanto(id)}`))}.`);
  if (generales) frases.push(fraseDelConjunto(generales));
  return frases;
}
function repite() {
  // a quién le pasa lo mismo en por lo menos ocho de las diez copias con otra suerte. null si todavía no están
  if (!mio()) return null;
  const copias = Object.values(futurosEnCurso.R).filter(z => z.hu && Math.abs(z.dia - A.day) <= 2);
  if (copias.length < COPIAS_FUTURAS) return null;
  const veces = {};
  for (const z of copias)
    for (const id in z.hu) {
      const [i, salio, peso] = z.hu[id];
      if (peso <= 0.01) continue;
      const clave = Math.abs(i) >= Math.abs(salio) ? 'i' + (i > 0) : 'o' + (salio > 0);
      (veces[id] = veces[id] || {})[clave] = (veces[id][clave] || 0) + 1;
    }
  return veces;
}
const MOM = [
  ['En el momento', 0],
  ['En la primera semana', 7],
  ['En el primer mes', 31],
  ['En los primeros tres meses', 92],
  ['Más adelante', 1e9]
];
function htmlFilaDeAlcance(huella, id) {
  const [diferencia, entraOSale] = lado(huella[id]);
  const monto = `${entraOSale === 'i' ? 'recibió' : 'pagó'} ${montoEnPesos(Math.abs(diferencia))} ${diferencia < 0 ? 'menos' : 'más'}`;
  const porque = enFila(
    motivos(huella[id])
      .slice(0, 2)
      .map(y => iniciaEnMinuscula(y[1]))
  );
  return `<li><button class="lk" data-ir="${id}">${NAME(id)}</button><span class="r"><b>${monto}</b><small class="mut">${porque}</small></span></li>`;
}
const htmlListaDeAlcance = (huella, lista) => `<ul class="rows fu">${lista.map(id => htmlFilaDeAlcance(huella, id)).join('')}</ul>`;
function htmlDetalleDeAlcance(huella, lista, titulo) {
  return lista.length ? `<details><summary>${titulo}</summary>${htmlListaDeAlcance(huella, lista.slice(0, 40))}</details>` : '';
}
function htmlQuienesNoCambiaron(alcanzados) {
  const habitadas = Motor.hogaresHabitados(A),
    casasIgual = habitadas.filter(h => !alcanzados.has(h)).length,
    firmas = [...Motor.firmas(A), ...Motor.BANKS].filter(f => !A.a[f].shut),
    firmasIgual = firmas.filter(f => !alcanzados.has(f)).length;
  const casas =
    casasIgual === habitadas.length
      ? 'A los hogares casi no les cambió nada.'
      : casasIgual
        ? `A ${casasIgual} de los ${habitadas.length} hogares casi no ${casasIgual > 1 ? 'les' : 'le'} cambió nada.`
        : 'A todos los hogares les cambió algo.';
  const empresas = firmasIgual
    ? `${casasIgual ? 'Tampoco a' : 'Pero no a'} ${firmasIgual} de las ${firmas.length} empresas y bancos.`
    : 'También a todas las empresas y bancos.';
  return `<b>${casas}</b> ${empresas}`;
}
function htmlSobreLaSuerte(ensayo, repetidos, azar, larga) {
  if (ensayo.ia) return ' <span class="mut">Acá se suman el cambio y lo que decidió cada uno.</span>';
  if (!repetidos && A.day - ensayo.d > 45 && mio())
    return ' <span class="mut">Todavía estoy mirando en las diez copias qué se repite y qué fue casualidad.</span>';
  return larga
    ? ` A ${azar.length} les cambió algo que en las otras copias del pueblo no se repite: son casualidades que, con el tiempo, se acomodaron distinto.`
    : '';
}
function htmlTramoDeAlcance(huella, titulo, lista, actos) {
  // un momento: primero lo que cambió en el acto y después las cuentas que se movieron
  if (!lista.length && !actos.length) return '';
  const enActos = actos
    .slice(0, 5)
    .map(([id, que]) => `<li><button class="lk" data-ir="${id}">${NAME(id)}</button><span class="r"><b>${que}</b></span></li>`)
    .join('');
  const resto = actos.length > 5 ? `<p class="mut">Y ${actos.length - 5} más.</p>` : '';
  const inmediato = actos.length ? `<ul class="rows fu">${enActos}</ul>${resto}` : '';
  const primeros = lista.length ? htmlListaDeAlcance(huella, lista.slice(0, 5)) : '';
  return `<h4>${titulo}</h4>${inmediato}${primeros}${htmlDetalleDeAlcance(huella, lista.slice(5), `Ver ${lista.length - 5} más`)}`;
}
function htmlDondePegoMas(huella, porPeso) {
  const empresasPegadas = porPeso.filter(id => A.a[id].k !== 'hogar').slice(0, 5),
    casasPegadas = porPeso.filter(id => A.a[id].k === 'hogar').slice(0, 5);
  const empresas = empresasPegadas.length ? `<h4>Empresas, bancos y Estado</h4>${htmlListaDeAlcance(huella, empresasPegadas)}` : '';
  const casas = casasPegadas.length ? `<h4>Casas</h4>${htmlListaDeAlcance(huella, casasPegadas)}` : '';
  return `<h3>Dónde pegó más</h3>${empresas}${casas}`;
}
function alcance() {
  const ensayo = separados.antes,
    sinEl = paralelos.antes;
  if (!B || interfaz.vs !== 'antes' || !ensayo || !sinEl || !A.ac || !sinEl.ac || sinEl.day !== A.day) return '';
  const huella = Motor.huella(A, sinEl),
    meses = Math.max(1, (A.day - ensayo.d) / 30),
    llegadas = ensayo.lle || {},
    enElActo = ensayo.he || [],
    repetidos = ensayo.ia ? null : repite(),
    directo = new Set(enElActo.map(x => x[0]));
  const esFijo = id => {
    if (!repetidos || directo.has(id)) return true;
    const [diferencia, entraOSale] = lado(huella[id]);
    return ((repetidos[id] || {})[entraOSale + (diferencia > 0)] || 0) >= COPIAS_FUTURAS * 0.8;
  };
  const tocados = Object.keys(huella).filter(id => id in llegadas && A.a[id] && (huella[id].z > 0.015 || huella[id].z * meses > 0.1)),
    fijos = tocados.filter(esFijo),
    azar = tocados.filter(id => !esFijo(id)).sort((a, b) => huella[b].z - huella[a].z),
    tramos = MOM.map(() => []);
  for (const id of fijos) tramos[MOM.findIndex(m => llegadas[id] <= m[1])].push(id);
  for (const tramo of tramos) tramo.sort((a, b) => huella[b].z - huella[a].z);
  const alcanzados = new Set([...directo, ...tocados]),
    generales = A.day - ensayo.d >= 25 ? separan().filter(x => x.z >= 1) : null,
    larga = A.day - ensayo.d > 45 && azar.length > 3;
  const relato = informe(huella, fijos, llegadas, enElActo, larga ? null : generales),
    cierre = htmlQuienesNoCambiaron(alcanzados),
    suerte = htmlSobreLaSuerte(ensayo, repetidos, azar, larga);
  const porPeso = fijos.slice().sort((a, b) => huella[b].z - huella[a].z),
    largo = A.day - ensayo.d >= 25;
  const momentos = MOM.map(([titulo], i) => htmlTramoDeAlcance(huella, titulo, tramos[i], i ? [] : enElActo)).join(''),
    casualidad = repetidos ? htmlDetalleDeAlcance(huella, azar, `Lo que fue casualidad (${azar.length})`) : '',
    pasos = `${momentos || '<p>Todavía no le llegó a nadie.</p>'}${casualidad}`;
  const pegoMas = largo && porPeso.length ? htmlDondePegoMas(huella, porPeso) : '',
    hastaDonde = largo ? desplegable('xpas', 'A quién le llegó y cuándo', pasos) : `<h3>Hasta dónde llegó</h3>${pasos}`;
  return `${pegoMas}<h3>Cómo se fue moviendo</h3><p>${relato.join(' ')} ${cierre}${suerte}</p>${hastaDonde}
    <p class="mut">Los montos son la suma desde el día del cambio, contra la copia del pueblo que siguió igual, según las cuentas del motor. Primero, a quien más le pesa.</p>`;
}
const cambia = x => (x.rel ? (Math.abs(x.a - x.b) < 1 ? 'igual' : montoConSigno(x.a - x.b)) : difer(x.a, x.b, x.m)); // lo que se mide contra el producto va en pesos: un porcentaje grande de algo chico confunde
function impacto(filas, elegida, meses, ultimoMes) {
  // el tablero entero, del dato que más se movió al que casi no cambió. i: cuántas veces supera lo mínimo para notarse
  const maximo = Math.max(1, filas[0].i),
    grupos = [
      ['Lo que más se movió', x => x.i >= 5],
      ['Lo que se movió algo', x => x.i >= 1 && x.i < 5],
      ['Lo que casi no cambió', x => x.i < 1]
    ],
    barra = x => {
      const ancho = x.i < 1 ? 0 : Math.max(1.5, (48 * x.i) / maximo);
      return `<svg class="bi" viewBox="0 0 100 12" aria-hidden="true"><line class="eje" x1="50" x2="50" y1="0" y2="12"/><rect class="br" x="${(x.a >= x.b ? 50 : 50 - ancho).toFixed(1)}" y="2" width="${ancho.toFixed(1)}" height="8" rx="1"/></svg>`;
    };
  const armaFila = x =>
    `<tr${x === elegida ? ' class="el"' : ''}><td><button class="lk" data-xq="${x.k}" aria-pressed="${x === elegida}">${x.t}</button></td><td>${x.f(x.b)}</td><td>${x.f(x.a)}</td><td class="bt">${barra(x)}</td><td><b>${cambia(x)}</b></td></tr>`;
  return `<h3>De mayor a menor impacto</h3><table class="xt imp"><thead><tr><th></th><th>Sin el cambio</th><th>Con el cambio</th><th class="bt">Baja o sube</th><th>Diferencia</th></tr></thead>${grupos
    .map(([titulo, entraEnGrupo]) => {
      const lista = filas.filter(entraEnGrupo);
      return lista.length
        ? `<tbody><tr class="gr"><th colspan="5" scope="rowgroup">${titulo}</th></tr>${lista.map(armaFila).join('')}</tbody>`
        : '';
    })
    .join(
      ''
    )}</table><p class="mut">La barra compara cada dato con lo mínimo que tiene que moverse para que se note, que no es igual para todos. ${meses > 1 ? `Son promedios de los últimos ${meses} meses, de ${mesYAno(ultimoMes - meses + 1)} a ${mesYAno(ultimoMes)}` : `Es el mes de ${mesYAno(ultimoMes)}`}; los saldos y los precios, a fin de ${mesYAno(ultimoMes)}.</p>`;
}
const titular = filas => {
  const movidos = filas.filter(x => x.i >= 1),
    describe = x => `${iniciaEnMinuscula(x.t.split(',')[0])} (${cambia(x)})`,
    quietos = filas.length - movidos.length;
  if (!movidos.length) return '<p>Casi nada se movió: es un cambio chico para el conjunto, o pasó poco tiempo.</p>';
  const siguientes =
    movidos.length > 1 ? ` ${movidos.length > 2 ? 'Le siguen' : 'Le sigue'} ${enFila(movidos.slice(1, 4).map(describe))}.` : '';
  const cuantos = `${movidos.length} se ${movidos.length > 1 ? 'movieron' : 'movió'} y ${quietos} casi no ${quietos === 1 ? 'cambió' : 'cambiaron'}`;
  return `<p><b>El mayor impacto estuvo en ${describe(movidos[0])}.</b>${siguientes} De ${filas.length} datos del pueblo, ${cuantos}.</p>`;
};
function curvas(ensayo, movidos) {
  // las curvas que más se separaron, juntas y con la misma escala de tiempo
  if (A.hist.at(-1).m - Math.floor(mesConParte(ensayo.d)) < 3 || movidos.length < 2) return '';
  const mesDelCambio = mesConParte(ensayo.d);
  return `<div class="leg">${leyenda()}</div><div class="figs">${movidos
    .slice(0, 6)
    .map(x => {
      const serieDe = W => W.hist.map(h => [h.m, dato(h, x.k)]),
        conCambio = serieDe(A);
      return figura('v' + x.k, x.t, {
        a: conCambio,
        b: serieDe(B),
        f: x.f,
        m: x.m,
        d0: Math.max(conCambio[0][0], mesDelCambio - 1),
        br: mesDelCambio,
        w: 300,
        h: 96,
        fecha: mesYAno
      });
    })
    .join('')}</div>`;
}
function htmlTablaDeLoPropio(filas, elegida) {
  const renglones = filas.map(x => {
    const titulo =
      x.k === 'p:px' || x.k === 'p:af' ? x.t : `<button class="lk" data-xq="${x.k}" aria-pressed="${x === elegida}">${x.t}</button>`;
    return `<tr${x === elegida ? ' class="el"' : ''}><td>${titulo}</td><td>${x.f(x.a)}</td><td>${x.f(x.b)}</td><td><b>${difer(x.a, x.b, x.m)}</b></td></tr>`;
  });
  return `<table class="xt"><thead><tr><th></th><th>Con el cambio</th><th>Sin el cambio</th><th>Diferencia</th></tr></thead><tbody>${renglones.join('')}</tbody></table>`;
}
function resultado() {
  if (!B) return '<p>Todavía no hiciste ningún cambio.</p>';
  if (B.day !== A.day) return '<p class="mut">Poniendo al día al otro pueblo…</p>';
  const ensayo = separados[interfaz.vs],
    dias = A.day - ensayo.d;
  if (dias < 25)
    return `${alcance()}<p class="mut">El cambio recién empieza: ${dias ? 'pasaron ' + lapso(dias) : 'todavía no pasó ningún día'}. Con un mes ya vas a poder comparar todo el pueblo.</p>`;
  const filas = separan(),
    propias = interfaz.vs === 'antes' ? propio(ensayo.id) : [],
    movidos = filas.filter(x => x.z >= 1).slice(0, propias.length ? 5 : 6),
    conSerie = propias.filter(x => x.s).sort((x, y) => y.z - x.z),
    elegida = [...propias, ...filas].find(x => x.k === interfaz.x.q) || conSerie[0] || movidos[0] || filas.find(x => x.k === 'gdpR'),
    ancho = Math.max(300, Math.min(600, $('ficha').clientWidth - 38)),
    mesDelCambio = mesConParte(ensayo.d),
    serieDe = W => (elegida.s ? elegida.s(W) : W.hist.map(h => [h.m, dato(h, elegida.k)])),
    serieCon = serieDe(A);
  const meses = MESES(),
    ultimoMes = A.hist.at(-1).m;
  const seco = interfaz.x.seco ? `<p><b>${interfaz.x.seco}</b></p>` : '',
    falla = interfaz.x.ia && estadoIA.err && interfaz.vs === 'antes' ? `<p class="mal" role="alert">${estadoIA.err}</p>` : '';
  const arriba = `<h3>Cómo se movió la economía</h3>${titular(filas)}${curvas(ensayo, filas)}`,
    deLoTocado = propias.length ? `<h3>En ${NAME(ensayo.id)}</h3>${htmlTablaDeLoPropio(propias, elegida)}` : '',
    tablero = impacto(filas, elegida, meses, ultimoMes);
  const titulo = elegida.t + (elegida.s && propias.includes(elegida) ? ', ' + NAME(ensayo.id) : ''),
    grafico = figura('xp', titulo, {
      a: serieCon,
      b: serieDe(B),
      f: elegida.f,
      m: elegida.m,
      d0: Math.max(serieCon[0][0], mesDelCambio - 4),
      br: mesDelCambio,
      w: ancho,
      h: Math.round(ancho * 0.42),
      fecha: mesYAno,
      big: 1,
      cu: fechaConAno(ensayo.d)
    });
  return `${seco}${falla}${arriba}${deLoTocado}${tablero}
    <div class="leg">${leyenda()}</div>${grafico}
    ${tresMundos(ensayo)}${alLado(ensayo)}${alcance()}${sumaron(ensayo)}`;
}
// ───────── el mismo cambio en diez pueblos: qué pasa siempre y qué depende de la suerte ─────────
const COPIAS_FUTURAS = 10;
let futurosEnCurso = null;
function futuros(hasta) {
  // arranca o sigue las copias; corren aparte y van llegando de a una
  const ensayo = separados.antes;
  if (!ensayo || !paralelos.antes || typeof Worker === 'undefined') return;
  if (A.day === ensayo.d) {
    frena();
    const claves = [...new Set([...COMPARA.map(c => c[0]), 'exp', 'imp', 'tc'])],
      hilos = Math.max(1, Math.min(innerWidth < 760 ? 2 : 4, (navigator.hardwareConcurrency || 4) - 2)),
      conCambio = copia(A),
      sinCambio = copia(paralelos.antes);
    futurosEnCurso = { d: ensayo.d, key: ensayo.key, R: {}, W: [], hasta };
    try {
      for (let i = 0; i < hilos; i++) {
        const trabajador = new Worker('pantalla/futuros.js'),
          azares = [];
        for (let suerte = i; suerte < COPIAS_FUTURAS; suerte += hilos) azares.push((suerte + 1) * 7919);
        trabajador.onmessage = evento => {
          if (!futurosEnCurso || !futurosEnCurso.W.includes(trabajador)) return;
          futurosEnCurso.R[evento.data.az] = evento.data;
          if (interfaz.panel === 'exps' && interfaz.x.paso === 'ver') partes();
        };
        trabajador.onerror = () => {
          futurosEnCurso = null;
          frena();
        };
        trabajador.postMessage({
          con: conCambio,
          sin: sinCambio,
          az: azares,
          claves,
          m0: Math.floor(mesConParte(ensayo.d) - 0.001),
          hasta
        });
        futurosEnCurso.W.push(trabajador);
      }
    } catch (error) {
      futurosEnCurso = null;
    }
  } else if (futurosEnCurso && futurosEnCurso.d === ensayo.d && hasta > futurosEnCurso.hasta) {
    futurosEnCurso.hasta = hasta;
    for (const trabajador of futurosEnCurso.W) trabajador.postMessage({ hasta });
  }
}
function frena() {
  if (futurosEnCurso) for (const trabajador of futurosEnCurso.W) trabajador.terminate();
  futurosEnCurso = null;
}
const mio = () =>
    futurosEnCurso &&
    separados.antes &&
    futurosEnCurso.d === separados.antes.d &&
    futurosEnCurso.key === separados.antes.key &&
    interfaz.vs === 'antes',
  listos = () => Object.values(futurosEnCurso.R).filter(z => z.dia >= Math.min(futurosEnCurso.hasta, A.day));
function separa(z, indicador, mes) {
  // cuánto se separan los dos mundos en ese pueblo al mes `mes`: el promedio de hasta tres meses, o el último si es un saldo
  const [clave, , , modo, , porMes, contraProducto] = indicador,
    primero = porMes ? Math.max(0, mes - 2) : mes,
    promedia = lista => {
      let total = 0;
      for (let i = primero; i <= mes; i++) total += dato(lista[i], clave);
      return total / (mes - primero + 1);
    },
    conCambio = promedia(z.a),
    sinCambio = promedia(z.b);
  if (contraProducto) {
    let producto = 0;
    for (let i = primero; i <= mes; i++) producto += z.b[i].gdpR;
    return {
      d: Math.abs(sinCambio) < 1 || sinCambio < 0 || conCambio < 0 ? 0 : (conCambio / sinCambio - 1) * 100,
      u: ((conCambio - sinCambio) / Math.max(1, producto / (mes - primero + 1))) * 100,
      x: conCambio - sinCambio
    };
  }
  const diferencia = modo === 1 ? (Math.abs(sinCambio) < 1e-6 ? 0 : (conCambio / sinCambio - 1) * 100) : conCambio - sinCambio;
  return { d: diferencia, u: diferencia, x: conCambio - sinCambio };
}
function cadena(copias) {
  // para cada dato: en cuántos pueblos subió o bajó, desde cuándo y entre qué valores
  const meses = Math.min(...copias.map(z => Math.min(z.a.length, z.b.length))),
    casiTodos = Math.ceil(copias.length * 0.8);
  if (meses < 1) return null;
  return {
    T: meses,
    L: COMPARA.map(indicador => {
      const porMes = [];
      for (let mes = 0; mes < meses; mes++) {
        const valores = copias.map(z => separa(z, indicador, mes));
        porMes.push({
          up: valores.filter(x => x.u >= indicador[4]).length,
          dn: valores.filter(x => x.u <= -indicador[4]).length,
          v: valores
        });
      }
      const ultimo = porMes.at(-1),
        sentido = ultimo.up >= ultimo.dn ? 1 : -1,
        cuantos = sentido > 0 ? ultimo.up : ultimo.dn;
      let desdeMes = -1,
        primerSentido = 0;
      for (let mes = 0; mes < meses && desdeMes < 0; mes++)
        for (const [campo, signo] of [
          ['up', 1],
          ['dn', -1]
        ])
          if (porMes[mes][campo] >= casiTodos && (mes === meses - 1 || porMes[mes + 1][campo] >= casiTodos)) {
            desdeMes = mes;
            primerSentido = signo;
          }
      return {
        c: indicador,
        k: indicador[0],
        M1: porMes,
        n: cuantos,
        s: sentido,
        t0: desdeMes,
        s0: primerSentido,
        fin: ultimo,
        z: Math.max(...ultimo.v.map(x => Math.abs(x.u))) / indicador[4]
      };
    })
  };
}
const rango = (indicador, valores) => {
  const esPlata = indicador[6],
    ordenados = valores.map(x => (esPlata ? x.x : x.d)).sort((a, b) => a - b),
    dice = esPlata
      ? x => montoConSigno(x)
      : x =>
          conSigno(x, Math.abs(x) < 10 && indicador[3] !== 1 ? 1 : 0) +
          (indicador[3] === 1 ? '%' : /esempleo|faltó/.test(indicador[1]) ? ' pts' : ''),
    menor = dice(ordenados[0]),
    mayor = dice(ordenados.at(-1));
  return menor === mayor ? menor : `entre ${menor} y ${mayor}`;
};
function extremosDelMes(series, i) {
  const ordenados = series.map(s => s[i]).sort((a, b) => a - b);
  return [ordenados[0], ordenados.at(-1)];
}
function htmlFechasDelAbanico(derecha, alto, primerMes, meses) {
  return `<text class="m" x="6" y="${alto - 4}">${mesYAno(primerMes + 1)}</text><text class="m" x="${derecha}" y="${alto - 4}" text-anchor="end">${mesYAno(primerMes + meses)}</text>`;
}
function abanico(elegido, meses) {
  // una línea por pueblo: cuánto se separa el mundo con el cambio del mundo sin él
  const indicador = elegido.c,
    ancho = Math.max(300, Math.min(600, $('ficha').clientWidth - 38)),
    alto = Math.round(ancho * 0.4),
    esPlata = indicador[6],
    valorDe = x => (esPlata ? x.x : x.d),
    pueblos = elegido.M1[0].v.length,
    series = [...Array(pueblos)].map((_, i) => [0, ...elegido.M1.map(m => valorDe(m.v[i]))]),
    todos = series.flat();
  let minimo = Math.min(0, ...todos),
    maximo = Math.max(0, ...todos);
  const margen = Math.max((maximo - minimo) * 0.1, esPlata ? 1 : 0.5);
  minimo -= margen;
  maximo += margen;
  const posX = i => 6 + ((ancho - 78) * i) / meses,
    posY = valor => 10 + ((alto - 34) * (maximo - valor)) / (maximo - minimo),
    dice = valor => (esPlata ? montoConSigno(valor) : conSigno(valor, maximo - minimo < 8 ? 1 : 0) + (indicador[3] === 1 ? '%' : '')),
    primerMes = Math.floor(mesConParte(futurosEnCurso.d) - 0.001),
    extremos = i => extremosDelMes(series, i),
    techo = [...Array(meses + 1)].map((_, i) => `${posX(i)},${posY(extremos(i)[1])}`),
    piso = [...Array(meses + 1)].map((_, i) => `${posX(i)},${posY(extremos(i)[0])}`).reverse(),
    [menor, mayor] = extremos(meses),
    altoMayor = posY(mayor),
    altoMenor = Math.max(altoMayor + 15, posY(menor)),
    altoCero = posY(0),
    libre = Math.abs(altoCero - altoMayor) > 14 && Math.abs(altoCero - altoMenor) > 14;
  const zona = `<polygon points="${[...techo, ...piso].join(' ')}"/><line x1="6" x2="${posX(meses)}" y1="${altoCero}" y2="${altoCero}"/>`,
    lineas = htmlLineasDelAbanico(series, posX, posY, dice);
  const arriba = `<text x="${posX(meses) + 6}" y="${altoMayor + 4}">${dice(mayor)}</text>`,
    abajo = menor !== mayor ? `<text x="${posX(meses) + 6}" y="${altoMenor + 4}">${dice(menor)}</text>` : '',
    igual = libre ? `<text class="m" x="${posX(meses) + 6}" y="${altoCero + 4}">igual</text>` : '',
    fechas = htmlFechasDelAbanico(posX(meses), alto, primerMes, meses);
  const resumen = `${indicador[1]}, diez pueblos: al final, ${rango(indicador, elegido.fin.v)}`;
  return `<h3>${indicador[1]}: diferencia con el pueblo sin el cambio</h3><svg class="fan" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="${resumen}">${zona}${lineas}${arriba}${abajo}${igual}${fechas}</svg><p class="mut">Cada línea es un pueblo.</p>`;
}
function htmlLineasDelAbanico(series, posX, posY, dice) {
  return series
    .map((serie, i) => {
      const puntos = serie.map((v, j) => `${posX(j)},${posY(v)}`).join(' ');
      return `<polyline points="${puntos}"><title>Pueblo ${i + 1}: ${dice(serie.at(-1))} al final</title></polyline>`;
    })
    .join('');
}
function htmlCopiasCorriendo(cuantas) {
  return `<p>Repito el mismo cambio en ${COPIAS_FUTURAS} copias del pueblo, con la misma gente y otra suerte: quién se enferma, cuándo llueve, quién se va de un trabajo.</p><div class="xb" role="progressbar" aria-valuemin="0" aria-valuemax="${COPIAS_FUTURAS}" aria-valuenow="${cuantas}"><i style="width:${(cuantas / COPIAS_FUTURAS) * 100}%"></i></div><p class="mut">Van ${cuantas} de ${COPIAS_FUTURAS}. Mientras, podés mirar tu pueblo.</p>`;
}
const verboDeSentido = sentido => (sentido > 0 ? 'sube' : 'baja');
function htmlRenglonDeCopias(fila, elegido, texto, detalle) {
  return `<li${fila === elegido ? ' class="el"' : ''}><button class="lk" data-xq="${fila.k}" aria-pressed="${fila === elegido}">${fila.c[1]}</button><span class="r"><b>${texto}</b><small class="mut">${detalle}</small></span></li>`;
}
function htmlRenglonSeguro(fila, elegido, meses) {
  const mes = Math.min(meses - 1, fila.t0 + (fila.t0 < meses - 1 ? 1 : 0)),
    enEseMes = fila.M1[mes],
    cuantos = fila.s0 > 0 ? enEseMes.up : enEseMes.dn,
    seSostiene = fila.s === fila.s0 && fila.n >= COPIAS_FUTURAS * 0.8;
  const valores = rango(fila.c, seSostiene ? fila.fin.v : enEseMes.v);
  const despues = seSostiene
    ? ''
    : `; al final ${fila.n < 2 ? 'vuelve a ser casi igual' : `${verboDeSentido(fila.s)} en ${fila.n} de ${COPIAS_FUTURAS}`}`;
  return htmlRenglonDeCopias(fila, elegido, `${verboDeSentido(fila.s0)} en ${cuantos} de ${COPIAS_FUTURAS}`, `${valores}${despues}`);
}
function htmlSegurosPorTramo(seguros, elegido, meses) {
  // lo que pasó en casi todos, según desde cuándo
  const tramos = [
    ['En el primer mes', 0, 0],
    ['A los 2 o 3 meses', 1, 2],
    ['Entre los 4 meses y el año', 3, 11],
    ['Después del año', 12, 999]
  ];
  return tramos
    .map(([titulo, desde, hasta]) => {
      const lista = seguros.filter(q => q.t0 >= desde && q.t0 <= hasta).slice(0, 5);
      if (!lista.length) return '';
      const renglones = lista.map(fila => htmlRenglonSeguro(fila, elegido, meses)).join('');
      return `<h3>${titulo}</h3><ul class="rows fu">${renglones}</ul>`;
    })
    .join('');
}
function htmlLoDeLaSuerte(dudosos, elegido) {
  if (!dudosos.length) return '';
  const renglones = dudosos.map(fila => {
    const contrarios = fila.s > 0 ? fila.fin.dn : fila.fin.up;
    return htmlRenglonDeCopias(
      fila,
      elegido,
      `${verboDeSentido(fila.s)} en ${fila.n} de ${COPIAS_FUTURAS}`,
      `${contrarios ? `${verboDeSentido(-fila.s)} en ${contrarios}; ` : ''}${rango(fila.c, fila.fin.v)}`
    );
  });
  return `<h3>Depende de la suerte</h3><ul class="rows fu">${renglones.join('')}</ul>`;
}
function diez() {
  const copias = listos(),
    cuantas = copias.length;
  if (cuantas < COPIAS_FUTURAS) return htmlCopiasCorriendo(cuantas);
  const resumen = cadena(copias.sort((a, b) => a.az - b.az));
  if (!resumen)
    return '<p class="mut">Todavía no cerró ningún mes completo desde el cambio. Pasá un mes más para comparar las diez copias.</p>';
  const meses = resumen.T,
    seguros = resumen.L.filter(q => q.t0 >= 0).sort((a, b) => b.z - a.z),
    dudosos = resumen.L.filter(q => q.t0 < 0 && q.n >= 2)
      .sort((a, b) => b.z - a.z)
      .slice(0, 5),
    elegido = resumen.L.find(q => q.k === interfaz.x.q) || seguros[0] || dudosos[0] || resumen.L[0];
  const soloReglas = separados.antes.ia ? ' Estas copias reaccionan solo con las reglas del juego: sin las decisiones de la gente.' : '';
  return `<p class="mut">El mismo cambio en ${COPIAS_FUTURAS} copias del pueblo, con la misma gente y otra suerte. Cada valor es la diferencia con ese mismo pueblo sin el cambio.${soloReglas}</p>${htmlSegurosPorTramo(seguros, elegido, meses)}${seguros.length ? '' : '<p>Nada pasó en casi todos. El cambio es chico, o todavía pasó poco tiempo.</p>'}
    ${htmlLoDeLaSuerte(dudosos, elegido)}${abanico(elegido, meses)}`;
}
const vista = () =>
  !mio()
    ? ''
    : `<div class="seg" role="group" aria-label="Qué mirar"><button data-xvi="diez" aria-pressed="${interfaz.x.vi !== 'este'}">Qué puede pasar</button><button data-xvi="este" aria-pressed="${interfaz.x.vi === 'este'}">Qué pasó en tu pueblo</button></div>`;
const listoX = () => {
  const x = interfaz.x,
    leido = x.lee;
  return (
    !!leido && !estadoIA.est && (leido.k === 'he' ? listoHecho() : leido.k === 'num' ? !leido.sin && x.v !== A.r[x.id] : leido.k === 'sit')
  );
}; // si lo que se escribió ya se puede probar
function armar() {
  // qué querés probar se escribe siempre con palabras; el resto aparece cuando ya se entendió
  const x = interfaz.x,
    leido = !estadoIA.est && x.lee,
    porUnTiempo = !!leido && leido.k === 'he' && !x.he.fondo,
    deFondo = !!leido && leido.k === 'he' && !!x.he.fondo,
    seguir = deFondo || porUnTiempo || (!!leido && (leido.k === 'num' || leido.k === 'sit')),
    puedeProbar = listoX(),
    hayMundos = !porUnTiempo && !deFondo && mundos().length;
  const escribir = `${huecoVivo('reto1')}<h3 class="paso"><i>1</i>Qué querés probar</h3>${htmlProbar()}`,
    sumar = !porUnTiempo && !deFondo && (hayMundos || puedeProbar) ? armarMundos(puedeProbar) : '',
    resto = !seguir || hayMundos ? '' : htmlTiempoYQuienDecide(x, porUnTiempo, puedeProbar),
    ultimo = B ? '<div class="act"><button class="lk" data-xver>Ver el último resultado</button></div>' : '';
  return `${escribir}${sumar}
    ${resto}${ultimo}${htmlGuardados()}`;
}
function htmlComoPasaElTiempo(x) {
  const botones = PASA.map(([dias, nombre]) => `<button data-xt="${dias}" aria-pressed="${x.t === dias}">${nombre}</button>`).join('');
  const aviso = x.t ? '' : '<p class="mut">Cuando quieras apurar, podés pasar un mes o un año.</p>';
  return `<h3 class="paso"><i>2</i>Cómo pasa el tiempo</h3><div class="seg" role="group">${botones}</div>${aviso}`;
}
function htmlComoDecide(x, porUnTiempo) {
  // qué cambia según decidan las reglas o la IA
  if (porUnTiempo)
    return x.ia
      ? `<p class="mut">Se le pregunta a cada uno el día que se entera o que alguien se lo cuenta. ${conQue()} Se consulta más si se corre la voz.</p>${htmlCada()}`
      : reglaHecho;
  return x.ia
    ? `<p class="mut">Cada uno decide cuando le pasa algo: la plata le rinde distinto, cambia de trabajo, llega un hijo. El Estado, no. ${conQue()} Se consulta más cuando el cambio toca a más gente.</p>${htmlCada()}`
    : '';
}
function htmlTiempoYQuienDecide(x, porUnTiempo, puedeProbar) {
  const tiempo = porUnTiempo ? '' : htmlComoPasaElTiempo(x),
    quien = `<h3 class="paso"><i>${porUnTiempo ? 2 : 3}</i>Quién decide</h3><div class="seg" role="group"><button data-xia="0" aria-pressed="${!x.ia}">Las reglas del juego</button><button data-xia="1" aria-pressed="${!!x.ia}">Cada persona, con IA</button></div>`,
    explica = htmlComoDecide(x, porUnTiempo),
    falla = estadoIA.err && !estadoIA.leo ? `<p class="mal" role="alert">${estadoIA.err}</p>` : '';
  return `${tiempo}
    ${quien}${explica}${falla}
    <button class="pri ancho" data-xgo${puedeProbar ? '' : ' disabled'}>Empezar</button>`;
}
function htmlPasoVer(ensayo) {
  const titulo = interfaz.vs === 'antes' ? ensayo.n : 'Todos tus cambios',
    fondo = interfaz.vs === 'antes' && ensayo.fo ? `<p>${escapaHtml(ensayo.fo)}</p>` : '',
    hace = huecoVivo('hace'),
    mirar = esHecho() ? '' : huecoVivo('reto') + vista(),
    res = huecoVivo('res'),
    repetir =
      interfaz.vs === 'antes' && experimentoAbierto && corridaEnCurso === separados.antes
        ? '<button data-xrepe>Repetirlo o compartirlo</button>'
        : '';
  return `<p class="xn"><b>${titulo}</b></p>${fondo}${hace}${mirar}${res}<div class="act"><button class="pri" data-xotro>Probar otro cambio</button><button data-xsuma>Sumarle otro cambio</button><button data-pasa="30">Pasar 1 mes más</button><button data-pasa="365">1 año más</button><button data-xquien>Quién quedó con más</button><button data-xguarda>Guardar el informe</button>${repetir}</div>`;
}
function htmlGraficosEnVivo() {
  const ensayo = separados.antes,
    ancho = Math.max(300, Math.min(600, $('ficha').clientWidth - 38)),
    desde = inicio(),
    id = ensayo.id && ensayo.id !== 'calle' && tipo(ensayo.id) ? ensayo.id : 'plaza',
    graficos = [...tablero(id).T, ...(id === 'plaza' ? [] : tablero('plaza').T)].filter(x => x[6]).slice(0, 2);
  return graficos
    .map(([nombre, , , formato, modo, z, fuente], i) => {
      const serieDe = serieViva(id, fuente);
      return figura('vv' + i, id === 'plaza' || fuente.g ? nombre : `${nombre}, ${NAME(id)}`, {
        a: serieDe(A),
        b: B ? serieDe(B) : null,
        f: formato,
        m: modo,
        d0: desde - 1e-6,
        br: B ? desde : 1e9,
        w: ancho,
        h: 130,
        cero: z,
        med: 1
      });
    })
    .join('');
}
function htmlPasoCorre() {
  const x = interfaz.x,
    total = Math.max(1, x.d1 - x.d0),
    hecho = Math.min(1, (A.day - x.d0) / total),
    avance = Math.round(hecho * 100);
  const nombre = separados.antes ? separados.antes.n : '',
    barra = `<div class="xb" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${avance}"><i style="width:${avance}%"></i></div>`,
    fecha = fechaCompleta(A.day),
    frenar = estadoIA.est
      ? `<p class="piensa" role="status">${estadoIA.est}</p><button data-iax="para">Seguir sin sus decisiones</button>`
      : `<button data-xcorta>Frenar acá y ver el resultado</button>`;
  return `<p class="xn"><b>${nombre}</b></p><p>Pasa el tiempo en los dos mundos a la vez.</p>${barra}<p class="mut">${fecha}</p>${frenar}${ultimasTxt()}`;
}
PANEL.exps = {
  t: 'Experimento',
  get w() {
    return interfaz.x && ((interfaz.x.paso === 'ver' && B) || (interfaz.x.paso === 'mundos' && mundosEnCurso) || interfaz.x.paso === 'repe')
      ? 1
      : 0;
  },
  html: () => {
    const x = interfaz.x,
      ensayo = B && separados[interfaz.vs];
    if (x.paso === 'mundos' && mundosEnCurso)
      return `<p class="xn"><b>Varios mundos</b></p><p class="mut">Salen todos del ${fechaCompleta(mundosEnCurso.d)} y llegan al ${fechaCompleta(mundosEnCurso.hasta)}.</p>${huecoVivo('mus')}<div class="act"><button class="pri" data-mvuelve="1">Cambiar los mundos</button><button data-mmas-t="365">1 año más</button></div>`;
    if (x.paso === 'corre') return huecoVivo('corre');
    if (x.paso === 'vivo' && ensayo)
      return `<p class="xn"><b>${separados.antes.n}</b></p>${huecoVivo('hace')}<div class="act"><button data-pasa="30">Pasar rápido 1 mes</button><button data-pasa="365">1 año</button><button class="pri" data-xver>Ver el resultado</button></div><div class="leg">${leyenda()}</div>${huecoVivo('lleg')}${huecoVivo('vivo')}`;
    if (x.paso === 'ver' && ensayo) return htmlPasoVer(ensayo);
    if (x.paso === 'repe') return huecoVivo('repe');
    x.paso = 'armar';
    return armar();
  },
  din: {
    repe: () => htmlRepe(),
    reto: () => retoP(),
    reto1: () => retoP(1),
    lleg: () => alcance(),
    vivo: () => htmlGraficosEnVivo(),
    corre: () => htmlPasoCorre(),
    hace: () => {
      if (!B) return '';
      const pasaron = /^1 /.test(lapso(A.day - separados[interfaz.vs].d)) ? 'Pasó' : 'Pasaron',
        cuanto = lapso(A.day - separados[interfaz.vs].d),
        desde = fechaCompleta(separados[interfaz.vs].d);
      return `<p class="mut">${pasaron} ${cuanto}, desde el ${desde}. Hoy es ${fechaCompleta(A.day)}.</p>`;
    },
    res: () => (esHecho() && interfaz.vs === 'antes' ? resHecho() : mio() && interfaz.x.vi !== 'este' ? diez() : resultado())
  }
};
PANEL.dos.w = 1;
delete PEST.exps;

// ───── el informe como archivo: una página suelta que se abre en cualquier navegador y se puede imprimir ─────
const CSSINF = `*{box-sizing:border-box}body{margin:0 auto;max-width:820px;padding:32px 20px 60px;background:#fff;color:#13302c;font:16px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums}h1{font-size:28px;line-height:1.15;margin:0 0 6px}h2{font-size:21px;margin:36px 0 6px}h3{font-size:18px;margin:28px 0 8px}h4{font-size:15px;color:#566b66;margin:18px 0 4px}p{margin:0 0 8px}ul{list-style:none;margin:0;padding:0}small{font-size:13px}.mut,small{color:#566b66}.rows li{display:flex;justify-content:space-between;gap:16px;padding:7px 0;border-bottom:1px solid #dfe7e3;break-inside:avoid}.rows .r{text-align:right}.rows .r b,.rows .r small{display:block}.dic small{flex:none}table{width:100%;border-collapse:collapse;margin:10px 0}td,th{padding:7px 6px;border-bottom:1px solid #dfe7e3;text-align:right}td:first-child,th:first-child{text-align:left;padding-left:0}th{font-size:14px;color:#566b66}.imp .bt{width:130px}.imp .bi{display:block;width:100%;height:14px}.imp .gr th{text-align:left;color:#13302c;padding-top:16px}.leg{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:14px;margin:12px 0}.leg i{display:inline-block;width:22px;border-top:3px solid #cf3a20;vertical-align:middle;margin-right:6px}.leg i.m{border-top:2px dashed #7d8a87}figure{margin:0;break-inside:avoid}figcaption span{display:block;font-size:14px;color:#566b66}svg{max-width:100%;height:auto}`;
const PROPS = [
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-dasharray',
  'stroke-linejoin',
  'opacity',
  'font-size',
  'font-weight',
  'text-anchor',
  'display',
  'visibility'
];
function aplanaParaImprimir(hoja) {
  // saca lo que solo sirve en el juego: desplegables, botones, estilos de afuera y datos de los clics
  hoja.querySelectorAll('[data-o="xdic"]').forEach(e => e.remove());
  hoja.querySelectorAll('details').forEach(detalle => {
    const titulo = document.createElement('h4'),
      resumen = detalle.querySelector('summary');
    titulo.textContent = resumen.textContent.replace(/^Ver (\d+) más$/, 'Y $1 más');
    resumen.remove();
    detalle.replaceWith(titulo, ...detalle.childNodes);
  });
  hoja.querySelectorAll('button').forEach(boton => {
    const reemplazo = document.createElement('span');
    reemplazo.innerHTML = boton.innerHTML;
    boton.replaceWith(reemplazo);
  });
  hoja.querySelectorAll('svg, svg *').forEach(elemento => {
    const estilo = getComputedStyle(elemento);
    elemento.setAttribute('style', PROPS.map(p => `${p}:${estilo.getPropertyValue(p)}`).join(';'));
  });
  hoja.querySelectorAll('*').forEach(elemento => {
    for (const atributo of [...elemento.attributes])
      if (/^(data-|tabindex|aria-pressed)/.test(atributo.name)) elemento.removeAttribute(atributo.name);
  });
}
function armaSeccionDeDichos(ensayo) {
  // en el informe, lo que dijo cada persona va entero al final
  const dichos = ensayo.ia && interfaz.vs === 'antes' ? dijeron(ensayo).filter(d => persona('p' + d.w) && (d.x || d.h.length)) : [],
    seccion = document.createElement('div');
  if (dichos.length) {
    seccion.innerHTML = `<h2>Lo que dijo cada persona</h2>${htmlDic(dichos)}`;
    seccion
      .querySelectorAll('button')
      .forEach(boton => boton.replaceWith(Object.assign(document.createElement('b'), { textContent: boton.textContent })));
  }
  return seccion;
}
function hojaInforme() {
  const ensayo = separados.antes,
    solapa = interfaz.x.vi,
    hoja = document.createElement('div');
  let cuerpo = PANEL.exps.din.hace() + resultado();
  if (mio()) cuerpo += `<h2>Qué puede pasar: el mismo cambio en ${COPIAS_FUTURAS} copias</h2>${diez()}`;
  hoja.className = 'hoja';
  hoja.style.cssText = 'position:fixed;left:-3000px;top:0;width:760px;color-scheme:light;color:var(--ink)';
  hoja.innerHTML = cuerpo;
  document.body.append(hoja);
  try {
    aplanaParaImprimir(hoja);
    const seccion = armaSeccionDeDichos(ensayo);
    const titulo = escapaHtml(interfaz.vs === 'antes' ? ensayo.n : 'Todos tus cambios');
    return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title><style>${CSSINF}</style></head><body><h1>${titulo}</h1><p class="mut">Informe de Economía Espejo · El juego de la micro y la macro</p>${hoja.innerHTML}${seccion.innerHTML}<p class="mut" style="margin-top:32px">Es un pueblo imaginario y un solo experimento: muestra qué pasó en este modelo, con sus supuestos. No es una predicción.</p></body></html>`;
  } finally {
    hoja.remove();
    interfaz.x.vi = solapa;
  }
}
const nomArchivo = texto =>
  String(texto || 'experimento')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
async function guardaInforme() {
  let pagina;
  try {
    pagina = hojaInforme();
  } catch (error) {
    aviso('No se pudo armar el informe.');
    return;
  }
  await baja(`informe-${nomArchivo(separados.antes && separados.antes.n)}.html`, pagina, 'text/html', 'Informe guardado.');
}
async function baja(nombre, contenido, tipo, listo) {
  // guarda un archivo en la computadora de quien juega
  if (window.claude && claude.use) {
    let descarga = null;
    try {
      descarga = await claude.use('downloads');
    } catch (error) {
      descarga = null;
    }
    if (!descarga) {
      aviso('Acá no se pueden guardar archivos. Abrí el juego en tu computadora.', 8);
      return;
    }
    try {
      await descarga.save({ filename: nombre, data: new Blob([contenido], { type: tipo }) });
      aviso(listo);
    } catch (error) {
      aviso(error && /declin|cancel|denied/i.test(error.code || '') ? 'No se guardó.' : 'No se pudo guardar. Probá otra vez.');
    }
    return;
  }
  const enlace = document.createElement('a'),
    url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  aviso(listo);
}
function finX(alTerminar) {
  // al terminar abre el resultado; si decidió la gente, antes pone al día la copia que solo reaccionó con las reglas
  const x = interfaz.x,
    abreResultado = () => {
      x.paso = 'ver';
      ponEnMarcha(false);
      interfaz.panel = 'exps';
      dibujaFicha(true);
      $('ficha').focus({ preventScroll: true });
      cierraR();
      if (alTerminar) alTerminar();
    };
  if (paralelos.solo && separados.antes && paralelos.solo0 === separados.antes.d && paralelos.solo.day < A.day)
    ponerse(paralelos.solo, abreResultado);
  else abreResultado();
}
async function correrIA(dias) {
  // el tiempo pasa de a una semana y se frena cuando hay gente a la que le pasó algo; deciden solo ellos
  const x = interfaz.x,
    largo = enDias(dias),
    ensayo = separados.antes;
  x.d0 = A.day;
  x.d1 = A.day + largo;
  x.seco = '';
  x.q = '';
  x.vi = 'este';
  x.corto = 0;
  x.paso = 'corre';
  apunta('ia');
  futuros(x.d1);
  interfaz.panel = 'exps';
  ponEnMarcha(false);
  dibujaFicha(true);
  if (await pasaIA(ensayo, x.d1)) {
    finX();
  }
}
async function pasaIA(ensayo, hasta) {
  // hasta el día `hasta`; devuelve si llegó sin que se empezara otra cosa
  const x = interfaz.x,
    atento = atentos();
  let fallos = 0;
  {
    const quienes = x.corto || A.day !== ensayo.d ? new Map() : primeros();
    if (quienes.size) {
      fallos = (await decidenExp(quienes)) ? 0 : 1;
      if (separados.antes !== ensayo) return false;
      atento.listo(quienes);
      dibujaFicha();
    }
  }
  while (A.day < hasta) {
    await new Promise(sigue => adelantar(Math.min(7, hasta - A.day), sigue));
    if (separados.antes !== ensayo) return false;
    if (x.corto || A.day >= hasta) break;
    const quienes = fallos < 2 && atento.mira();
    if (!quienes) continue;
    fallos = (await decidenExp(quienes)) ? 0 : fallos + 1;
    if (separados.antes !== ensayo) return false;
    atento.listo(quienes);
    dibujaFicha();
  }
  const corrida = corridaR();
  if (corrida) corrida.iaf = [x.d1, A.day];
  return true;
}
// por qué se frenó el tiempo, en el orden en que se cuenta: [quién, motivo, [si fue uno, si fueron varios]]
const POR_QUE_SE_FRENO = [
  ['casas', 'plata', ['casa, porque la plata le empezó a rendir distinto', 'casas, porque la plata les empezó a rendir distinto']],
  ['casas', 'trabajo', ['casa, por un trabajo que empezó o terminó', 'casas, por un trabajo que empezó o terminó']],
  ['casas', 'casa', ['casa, por alguien que llegó o se fue', 'casas, por alguien que llegó o se fue']],
  [
    'casas',
    'cita',
    ['casa, porque alguien había dejado algo para decidir ese día', 'casas, porque alguien había dejado algo para decidir ese día']
  ],
  ['casas', 'precios', ['casa, después de un mes de compras', 'casas, después de un mes de compras']],
  ['firmas', 'plata', ['empresa o banco, porque vende distinto', 'empresas y bancos, porque venden distinto']],
  ['firmas', 'fondo', ['empresa o banco, el día en que empezó el cambio', 'empresas y bancos, el día en que empezó el cambio']],
  ['firmas', 'iva', ['empresa, porque le cambió el IVA de lo que vende', 'empresas, porque les cambió el IVA de lo que venden']],
  [
    'firmas',
    'cita',
    ['empresa o banco, porque había dejado algo para decidir ese día', 'empresas y bancos, porque habían dejado algo para decidir ese día']
  ],
  ['firmas', 'queja', ['empresa, porque sus clientes le reclamaron', 'empresas, porque sus clientes les reclamaron']],
  ['firmas', 'reservas', ['vez el Banco Central, porque cambiaron las reservas', 'veces el Banco Central, porque cambiaron las reservas']],
  ['casas', 'dolar', ['casa, porque cambió el precio del dólar', 'casas, porque cambió el precio del dólar']],
  ['firmas', 'dolar', ['empresa o banco, porque cambió el precio del dólar', 'empresas y bancos, porque cambió el precio del dólar']],
  ['firmas', 'jefe', ['empresa, porque cambió quien está a cargo', 'empresas, porque cambió quien está a cargo']]
];
function listaDeMotivos(ensayo) {
  // cuántas casas y cuántas empresas se frenaron a pensar por cada motivo
  const quienes = { casas: {}, firmas: {} };
  for (const z of ensayo.ia)
    for (const [clave, razones] of z.q || [])
      for (const razon of razones) (quienes[A.a[clave] && A.a[clave].k !== 'hogar' ? 'firmas' : 'casas'][razon] ||= new Set()).add(clave);
  return POR_QUE_SE_FRENO.map(([quien, motivo, formas]) => {
    const cuales = quienes[quien][motivo];
    return cuales ? `${cuales.size} ${cuales.size > 1 ? formas[1] : formas[0]}` : '';
  }).filter(Boolean);
}
function cuando(ensayo) {
  // cuántas veces se frenó el tiempo, a cuántos les pasó algo y qué
  if (!ensayo.ia.some(z => z.q))
    return ensayo.ia.map(z => `A ${enSer(z.d - ensayo.d).replace(/^a /, '')}, contestaron ${z.r} de ${z.t}`).join('. ') + '.';
  const suma = campo => Motor.sumaDe(ensayo.ia.map(z => z[campo])),
    veces = ensayo.ia.length,
    lista = listaDeMotivos(ensayo);
  const respuestas = `${suma('r')} respuestas${suma('r') < suma('t') ? ` de ${suma('t')} pedidas` : ''}`,
    detalle = desplegable(
      'xpor',
      'Por qué lo pensó cada uno',
      `<ul class="rows fu">${lista.map(x => `<li><span>${x}</span></li>`).join('')}</ul>`
    );
  return `Cada uno lo pensó cuando le pasó algo. El tiempo se frenó ${veces} ${veces > 1 ? 'veces' : 'vez'} y hubo ${respuestas}.</p>${detalle}<p>`;
}
const dijeron = ensayo => (A.dic || []).filter(d => d.w !== undefined && d.d >= ensayo.d);
const ultimasTxt = () => {
  const ensayo = separados.antes;
  if (!ensayo || !ensayo.ia || !ensayo.ia.length) return '';
  const vistos = new Set(),
    dichos = dijeron(ensayo).filter(
      dicho => dicho.x && dicho.h.length && persona('p' + dicho.w) && !vistos.has(dicho.w) && vistos.add(dicho.w)
    ),
    cuantos = dichos.length;
  return cuantos
    ? `<h3>Lo que están diciendo</h3><ul class="rows dic">${[0, 1, 2, 3]
        .map(i => dichos[Math.floor((i * cuantos) / 4)])
        .filter((d, i, a) => d && a.indexOf(d) === i)
        .map(dicho => `<li><span><b>${nombreCompleto(persona('p' + dicho.w))}</b><br>${escapaHtml(dicho.x)}</span></li>`)
        .join('')}</ul>`
    : '';
};
function tresMundos(ensayo) {
  // cuánto de lo que pasó viene del cambio y cuánto de lo que decidió la gente
  const W =
    ensayo &&
    ensayo.ia &&
    ensayo.ia.length &&
    interfaz.vs === 'antes' &&
    paralelos.solo &&
    paralelos.solo0 === ensayo.d &&
    paralelos.solo.day === A.day
      ? paralelos.solo
      : null;
  if (!W || !W.hist.length) return '';
  const meses = MESES(),
    mideEn = (mundo, clave, porMes) => {
      const historial = mundo.hist.slice(porMes ? -meses : -1);
      return Motor.sumaDe(historial.map(x => dato(x, clave))) / Math.max(1, historial.length);
    },
    elegidos = COMPARA.filter(c => ['gdpR', 'com', 'aho', 'cpi', 'gin', 'usd'].includes(c[0]));
  const renglones = elegidos.map(indicador => {
    const lee = mundo => indicador[2](mideEn(mundo, indicador[0], indicador[5]));
    return `<tr><td>${indicador[1]}</td><td>${lee(B)}</td><td>${lee(W)}</td><td><b>${lee(A)}</b></td></tr>`;
  });
  return `<h3>Cuánto fue por el cambio y cuánto por lo que decidió la gente</h3><table class="xt"><thead><tr><th></th><th>Sin el cambio</th><th>Con el cambio</th><th>Y sus decisiones</th></tr></thead><tbody>${renglones.join('')}</tbody></table><p class="mut">«Con el cambio» es el mismo pueblo si nadie hubiera decidido nada por su cuenta: solo reacciona con las reglas del juego.</p>`;
}
function htmlTemasCambiados(dichos) {
  // qué subió y qué bajó, por cuánta gente
  const porTema = {};
  for (const dicho of dichos)
    for (const cambiado of dicho.h) {
      const tema = (porTema[cambiado[3]] = porTema[cambiado[3]] || { t: cambiado[0], u: new Set(), d: new Set() });
      (cambiado[2] > cambiado[1] ? tema.u : tema.d).add(dicho.w);
    }
  const temas = Object.entries(porTema)
    .map(([clave, x]) => (clave === 'mpc' || clave === 'gto' ? { ...x, t: 'Cuánto gastan' } : x))
    .sort((a, b) => b.u.size + b.d.size - a.u.size - a.d.size)
    .slice(0, 6);
  if (!temas.length) return '';
  const renglones = temas.map(tema => {
    const suben = tema.u.size && `${tema.u.size} ${tema.u.size > 1 ? 'suben' : 'sube'}`,
      bajan = tema.d.size && `${tema.d.size} ${tema.d.size > 1 ? 'bajan' : 'baja'}`;
    return `<li><span>${tema.t}</span><span class="r"><b>${[suben, bajan].filter(Boolean).join(', ')}</b></span></li>`;
  });
  return `<ul class="rows fu">${renglones.join('')}</ul>`;
}
function fraseDePlanes(ensayo) {
  const planes = {};
  for (const vecino of A.p) if (vecino.pl && vecino.pl.d >= ensayo.d) planes[vecino.pl.k] = (planes[vecino.pl.k] || 0) + 1;
  const frases = Object.entries(planes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(
      ([plan, cuantos]) =>
        `${cuantos} ${cuantos > 1 ? 'quieren' : 'quiere'} ${plan === 'trabajo' ? 'cambiar de trabajo' : Motor.PLANES[plan][0]}`
    );
  return frases.length ? ` Además, ${enFila(frases)}.` : '';
}
function fraseDeFirmas(ensayo) {
  const firmas = new Set(
    (A.dic || [])
      .filter(
        dicho =>
          dicho.w === undefined &&
          dicho.d >= ensayo.d &&
          dicho.h.length &&
          dicho.id !== 'bc' &&
          A.a[dicho.id] &&
          A.a[dicho.id].k !== 'hogar'
      )
      .map(d => d.id)
  ).size;
  return firmas ? ` También cambiaron algo ${firmas} empresas y bancos.` : '';
}
function fraseDelBancoCentral(ensayo) {
  const delBanco = (A.dic || [])
    .filter(d => d.id === 'bc' && d.d >= ensayo.d && d.h.length)
    .slice(0, 4)
    .reverse();
  if (!delBanco.length) return '';
  const cambios = delBanco.map(d => `${iniciaEnMinuscula(d.h.map(cuentaH).join(' y '))} (${fechaCorta(d.d)})`);
  return ` Desde el Banco Central: ${enFila(cambios)}.`;
}
function fraseDeAumentos(dichos) {
  const pidieron = dichos.filter(d => d.z && /^Pidió un aumento/.test(d.z[0]));
  if (!pidieron.length) return '';
  const dados = pidieron.filter(d => !/dijo que no/.test(d.z[0])).length;
  return ` ${pidieron.length} ${pidieron.length > 1 ? 'personas pidieron' : 'persona pidió'} un aumento y ${dados ? `a ${dados} se lo dieron` : 'a nadie se lo dieron'}.`;
}
function sumaron(ensayo) {
  // qué decidió la gente: va al final, como complemento de los números
  if (!ensayo || !ensayo.ia || !ensayo.ia.length || interfaz.vs !== 'antes') return '';
  const dichos = dijeron(ensayo),
    quienes = new Set(dichos.filter(d => d.h.length).map(d => d.w));
  const conFrase = dichos.filter(d => d.x && d.h.length && persona('p' + d.w)),
    deFirmas = (A.dic || [])
      .filter(dicho => dicho.w === undefined && dicho.d >= ensayo.d && dicho.x && A.a[dicho.id] && A.a[dicho.id].k !== 'hogar')
      .sort((a, b) => a.d - b.d || b.h.length - a.h.length);
  const gente = quienes.size
    ? `${quienes.size} personas cambiaron algo en lo que hacen con su plata.`
    : 'Nadie cambió nada en lo que hace con su plata.';
  const otros = fraseDePlanes(ensayo) + fraseDeFirmas(ensayo) + fraseDelBancoCentral(ensayo) + fraseDeAumentos(dichos),
    relato = `${cuando(ensayo)} ${gente}${otros}`;
  const empresas = deFirmas.length ? desplegable('xemp', 'Lo que dijo quien dirige cada empresa', htmlDic(deFirmas.slice(0, 40))) : '',
    personas = conFrase.length ? desplegable('xdic', 'Lo que dijo la gente', htmlDic(conFrase.slice(0, 40))) : '';
  return `<h3>Qué decidió la gente</h3><p>${relato}</p>${htmlTemasCambiados(dichos)}${empresas}${personas}`;
}
function correr(dias) {
  // deja pasar el tiempo y al terminar abre el resultado
  const x = interfaz.x;
  if (!B) return;
  if (!dias) {
    if (A.day === separados.antes.d) {
      x.vi = propio(separados.antes.id).length ? 'este' : 'diez';
      futuros(A.day + 1);
    }
    x.paso = 'vivo';
    x.seco = '';
    x.q = '';
    interfaz.panel = 'exps';
    ponEnMarcha(true);
    dibujaFicha(true);
    return;
  }
  if (x.paso !== 'corre') {
    x.d0 = A.day;
    x.d1 = A.day;
    x.seco = '';
    x.q = '';
  }
  if (A.day === separados.antes.d) x.vi = propio(separados.antes.id).length ? 'este' : 'diez';
  x.d1 += enDias(dias);
  futuros(x.d1);
  x.paso = 'corre';
  interfaz.panel = 'exps';
  ponEnMarcha(false);
  dibujaFicha(true);
  adelantar(dias, finX);
}
function empezar(conecto) {
  // con agentes, primero se comprueba que haya conexión
  const x = interfaz.x;
  estadoIA.leo = 0;
  if (x.ia && !conecto) {
    if (estadoIA.est) return;
    conIA().then(
      () => empezar(1),
      error => {
        estadoIA.err = FALLA[error.code] || 'No se pudo consultar a la IA.';
        dibujaFicha();
      }
    );
    return;
  }
  interfaz.vs = 'antes';
  let ensayo;
  estadoIA.err = '';
  if (x.k === 'he') {
    if (!listoHecho()) {
      aviso('Falta decir algo.');
      return;
    }
    const hecho = x.he,
      dias = hecho.dias || 7,
      ofertas = Motor.enOferta(hecho.reg);
    ensayo = cambio(
      hecho.tit,
      hecho.lu || 'plaza',
      'xhecho',
      () => {
        delete A.he;
        if (!Motor.ocurre(A, { ...hecho, paso: hecho.ve === 'puerta' ? pasanPor(hecho.lu) : [] })) return false;
        Motor.contar(A, ofertas, dias);
      },
      () => {}
    );
    if (ensayo === false) {
      aviso('Ahora no se puede.');
      return;
    }
    if (hecho.fondo) {
      separados.antes.fo = hecho.txt;
      if (x.ia) correrIA(x.t);
      else correr(x.t);
      return;
    }
    separados.antes.hc = 1;
    Motor.contar(paralelos.antes, ofertas, dias);
    correrHecho();
    return;
  }
  if (x.k === 'num') {
    const regla = REGLA_POR_ID[x.id],
      antes = A.r[regla.id];
    if (x.v === antes) {
      aviso('Hoy ya es así: los dos mundos serían iguales.');
      return;
    }
    ensayo = cambio(
      regla.u === 'on'
        ? `${regla.l}: ${iniciaEnMinuscula(textoDelValor(regla, x.v))}`
        : `${regla.l}: de ${textoDelValor(regla, antes)} a ${textoDelValor(regla, x.v)}`,
      A.a[regla.a] ? regla.a : 'plaza',
      'x' + regla.id,
      () => {
        Motor.ponRegla(A, regla.id, x.v);
      },
      () => {}
    );
  } else {
    const experimento = EXPS.flatMap(g => g[1]).find(q => q[0] === x.e);
    ensayo = cambio(experimento[1], FOCO[experimento[0]] || 'plaza', 'exp' + experimento[0], () => experimento[3](A), reglasDelPunto);
  }
  if (ensayo === false) {
    aviso('Ahora no se puede.');
    return;
  }
  if (x.ia) correrIA(x.t);
  else correr(x.t);
}
function tocaX(datos, boton) {
  // botones del recorrido; devuelve true si era uno de estos
  const x = interfaz.x,
    enfoca = selector => {
      const elemento = $('ficha').querySelector(selector);
      if (elemento) elemento.focus({ preventScroll: true });
    };
  if (datos.xia) {
    x.ia = +datos.xia;
    if (x.ia && (x.k !== 'he' || x.he.fondo)) x.t = 365;
    estadoIA.err = '';
    dibujaFicha();
    enfoca(`[data-xia="${datos.xia}"]`);
  } else if (datos.xt) {
    x.t = +datos.xt;
    if (x.t !== 365) x.ia = 0;
    dibujaFicha();
    enfoca(`[data-xt="${datos.xt}"]`);
  } else if ('xgo' in datos) empezar();
  else if ('xcorta' in datos) {
    x.corto = 1;
    cortar();
  } else if ('xotro' in datos || 'xsuma' in datos) {
    if ('xotro' in datos) vuelveR();
    Object.assign(x, { paso: 'armar', lee: null, txt: '', ms: [] });
    estadoIA.err = '';
    dibujaFicha(true);
  } else if (datos.xvi) {
    x.vi = datos.xvi;
    x.q = '';
    dibujaFicha(true);
    enfoca(`[data-xvi="${datos.xvi}"]`);
  } else if ('xver' in datos) {
    if (mio()) futuros(A.day);
    x.paso = 'ver';
    ponEnMarcha(interfaz.modo === 'libre' && interfaz.play);
    interfaz.panel = 'exps';
    dibujaFicha(true);
  } else if (datos.xq) {
    x.q = datos.xq;
    boton.blur();
    partes();
    enfoca(`[data-xq="${datos.xq}"]`);
  } else if ('xguarda' in datos) guardaInforme();
  else if ('xquien' in datos) {
    interfaz.tb.dos = 'Quién quedó con más';
    interfaz.panel = 'dos';
    dibujaFicha(true);
  } else if (datos.pasa) correr(+datos.pasa);
  else return false;
  return true;
}

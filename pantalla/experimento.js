/* Economía Espejo · experimento: un cambio, un tiempo y el resultado de los dos mundos, en un solo recorrido.
   ui.x guarda en qué paso está: 'armar', 'corre' o 'ver'. El resultado sirve igual para lo que se cambia tocando el mapa. */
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
const lapso = d =>
  d < 45
    ? `${d} ${d === 1 ? 'día' : 'días'}`
    : d < 345
      ? `${cifra(d / 30.4)} meses`
      : d < 380
        ? '1 año'
        : d % 365 < 20
          ? `${Math.floor(d / 365)} años`
          : `${cifra(d / 365, 1)} años`;

// Qué se compara al final: [clave, nombre, formato, modo, cuánto tiene que separarse para que valga mirarlo, 1 si se promedia por mes, 1 si se mide contra el producto del mes]
const COMPARA = [
  ['gdpR', 'Producto del mes, sin inflación', montoEnPesos, 1, 3, 1],
  ['un', 'Desempleo', porciento(1), 2, 1, 1],
  ['com', 'Lo que se lleva la gente del súper', montoEnPesos, 1, 3, 1],
  ['aho', 'Ahorro promedio de un hogar, sin inflación', montoEnPesos, 1, 5],
  ['gan', 'Ganancia de las empresas, sin inflación', montoEnPesos, 1, 4, 1, 1],
  ['wr', 'Sueldo promedio, sin inflación', montoEnPesos, 1, 3, 1],
  ['cpi', 'Índice de precios', v => cifra(v), 1, 2],
  ['gini', 'Desigualdad de ingresos (Gini × 100)', v => cifra(v), 2, 2, 1],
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
  ['pers', 'Habitantes', v => cifra(v), 3, 3]
];
const dato = (h, k) => (k === 'expd' ? h.exp / h.tc : k === 'impd' ? h.imp / h.tc : (h[k] || 0) * (k === 'gini' ? 100 : 1)); // lo que se compra y vende afuera va en dólares: en pesos, una devaluación lo infla
const MESES = () => Math.max(1, Math.min(3, Math.floor((A.day - separados[interfaz.vs].d) / 30)));
function propio(id) {
  // lo de quien tocaste: sus ventas, costos, caja o ingresos en los dos mundos
  const t = id && tipo(id);
  if (!['empresa', 'banco', 'hogar', 'persona', 'iglesia'].includes(t) || (t === 'persona' && !persona(id))) return [];
  const n = MESES(),
    L = [],
    pon = (k, t, a, b, f, m, s) => {
      const d = m === 1 ? (Math.abs(b) < 1e-6 ? (Math.abs(a) < 1e-6 ? 0 : 100) : ((a - b) / Math.abs(b)) * 100) : a - b;
      L.push({ k, t, f, m, a, b, d, s, z: Math.abs(d) / (m === 1 ? 3 : 1) });
    };
  for (const [t, , s, f, m] of tablero(id).T) {
    if (!s) continue;
    const a = s(A),
      b = s(B);
    if (!a.length || !b.length) continue;
    const p = l => {
      const q = l.slice(/mes|semana|Sueldo|Resultado/.test(t) ? -n : -1);
      return Motor.sum(q.map(x => x[1])) / q.length;
    };
    pon('p:' + t, t, p(a), p(b), f, m, s);
  }
  if (t === 'empresa' && A.px[id] !== undefined && B.px[id] !== undefined)
    pon('p:px', 'Sus precios (100 al comienzo)', A.px[id] * 100, B.px[id] * 100, v => cifra(v), 1);
  const af = W =>
      W.prev[id]
        ? Motor.sum(
            Object.entries(W.prev[id].out)
              .filter(([k]) => /mporta|afuera/.test(k))
              .map(x => x[1])
          )
        : 0,
    x = af(A),
    y = af(B);
  if (t === 'empresa' && x + y > 1) pon('p:af', 'Lo que compró afuera, último mes', x, y, montoEnPesos, 1);
  return L;
}
function separan() {
  // cada indicador en los dos mundos, del que más se separó al que menos
  const n = MESES(),
    lee = (W, k, prom) => {
      const h = W.hist.slice(prom ? -n : -1);
      return Motor.sum(h.map(x => dato(x, k))) / Math.max(1, h.length);
    };
  const pib = Math.max(1, lee(B, 'gdpR', 1));
  return COMPARA.map(([k, t, f, m, u, prom, rel]) => {
    const a = lee(A, k, prom),
      b = lee(B, k, prom),
      d = m === 1 ? (Math.abs(b) < 1e-6 ? (Math.abs(a) < 1e-6 ? 0 : 100) : ((a - b) / Math.abs(b)) * 100) : a - b;
    const i = (rel ? (Math.abs(a - b) / pib) * 100 : Math.abs(d)) / u;
    return { k, t, f, m, a, b, d, i, rel, z: Math.min(12, i) };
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
function mide01(U, V, d0) {
  // el primer año del experimento frente al mismo año sin él; precios y dólar, al final de ese año
  const m0 = Math.floor(mesConParte(d0)),
    g = (W, k) => {
      const h = W.hist.filter(x => x.m > m0 && x.m <= m0 + 12),
        f = x => (k === 'impd' ? x.imp / x.tc : k === 'expd' ? x.exp / x.tc : k === 'invR' ? x.inv / x.cpi : x[k] || 0);
      return !h.length
        ? 0
        : k === 'tcx'
          ? Math.max(...h.map(x => x.tc))
          : k === 'cpi' || k === 'tc'
            ? f(h.at(-1))
            : Motor.sum(h.map(f)) / h.length;
    };
  return PASO01.map(p => {
    const a = g(U, p[4]),
      b = g(V, p[4]);
    return p[4] === 'un' ? a - b : b ? (a / b - 1) * 100 : 0;
  });
}
function alLado(r) {
  if (r.key !== 'expdosmil1' || interfaz.vs !== 'antes') return '';
  if (A.day - r.d < 340) return '<p class="mut">Cuando pase un año vas a poder compararlo con lo que pasó en un caso real.</p>';
  const v = mide01(A, B, r.d);
  return `<h3>Al lado de un caso real</h3><table class="xt"><thead><tr><th></th><th>Tu pueblo, primer año</th><th>El caso real</th></tr></thead><tbody>${PASO01.map((p, i) => `<tr><td>${p[0]}<br><a class="mut" href="${p[3]}" target="_blank" rel="noopener">${p[2]}</a></td><td>${p[4] === 'un' ? conSigno(v[i], 1) + ' pts' : conSigno(v[i], 0) + '%'}</td><td><b>${p[1]}</b></td></tr>`).join('')}</tbody></table>
    <details data-o="no01"><summary>Por qué no da igual</summary><div><p>El pueblo arranca con casi todos trabajando, sin deudas en dólares y vendiendo afuera más de lo que compra. El país real llegaba con tres años de recesión, 18% de desempleo y deudas en dólares.</p><p>Las empresas del pueblo tardan mucho en despedir y los bancos siguen prestando, así que el desempleo y el crédito casi no acusan el golpe.</p><p>El sueldo cae porque el experimento supone que casi no se actualiza: es un dato que se carga, no un resultado.</p><p>El dólar salta y después vuelve porque al pueblo le siguen entrando dólares por lo que exporta. En el caso real se quedó arriba.</p></div></details>`;
}
// ───────── hasta dónde llegó un cambio: a quién le tocó primero, a quién después y a quién no ─────────
function hechos(U, V) {
  // lo que cambia en el acto y no es un pago: quiénes van a la iglesia, una vaca, una heladera, un enfermo, un trabajo
  const H = [],
    fe = W => W.p.filter(p => p.fe || p.job === 'igl').length,
    x = fe(U),
    y = fe(V);
  if (x !== y) H.push(['igl', `${x === 1 ? 'va' : 'van'} ${x} en vez de ${y}`]);
  const mq = new Map(V.p.map(p => [p.id, p])),
    por = {},
    pon = (id, t) => (por[id] = por[id] || []).push(t);
  for (const p of U.p) {
    const q = mq.get(p.id);
    if (!q) pon(p.h, `llega ${p.n}`);
    else {
      if (p.sick && !q.sick) pon(p.h, `${p.n} se enferma`);
      if (p.job !== q.job) pon(p.h, p.job ? `${p.n} entra a trabajar en ${U.a[p.job].n}` : `${p.n} se queda sin trabajo`);
      if (p.w !== q.w && p.job === q.job && p.w) pon(p.h, `el sueldo de ${p.n} pasa de ${montoEnPesos(q.w)} a ${montoEnPesos(p.w)}`);
    }
    mq.delete(p.id);
  }
  for (const q of mq.values()) pon(q.h, `falta ${q.n}`);
  for (const h of Motor.hogares(U)) {
    const a = U.a[h],
      b = V.a[h];
    if (b.vaca && !a.vaca) pon(h, 'se quedan sin la vaca');
    if (b.dur.hela && !a.dur.hela) pon(h, 'se quedan sin heladera');
    if (b.dur.auto && !a.dur.auto) pon(h, 'se quedan sin auto');
  }
  return H.concat(Object.entries(por).map(([id, l]) => [id, l.join('; ')]));
}
function rastro() {
  // anota el primer día en que a cada uno le cambia lo que cobra o lo que paga
  const r = separados.antes,
    V = paralelos.antes;
  if (!r || !V || !A.ac || !V.ac || V.day !== A.day) return;
  r.lle = r.lle || {};
  const H = Motor.huella(A, V),
    n = Math.max(1, (A.day - r.d) / 30);
  for (const id in H) if (!(id in r.lle) && H[id].z * n > 0.02 && H[id].g > 5) r.lle[id] = A.day - r.d;
}
// El informe: frases armadas solo con lo que el motor registró en los dos pueblos. Nada se supone ni se redacta de más
const enFila = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + (/^h?i[^ae]/i.test(l.at(-1)) ? ' e ' : ' y ') + l.at(-1));
const enSer = d => (d < 1 ? 'el mismo día' : d === 1 ? 'al día siguiente' : d < 60 ? `a los ${d} días` : `a los ${cifra(d / 30.4)} meses`);
const nom = id =>
    LUGAR[id] ||
    (/^Familia /.test(A.a[id].n) ? 'la ' : '') +
      (tipo(id) === 'hogar'
        ? A.a[id].n.replace(/^Familia/, 'familia').replace(/^Casa p/, 'la casa p')
        : 'ext' === id
          ? 'el resto del mundo'
          : A.a[id].n),
  aLo = s => ('a ' + s).replace(/^a el /, 'al '),
  mayus = s => s[0].toUpperCase() + s.slice(1);
const lado = x => (Math.abs(x.di) >= Math.abs(x.dd) ? [x.di, 'i'] : [x.dd, 'o']),
  motivos = x => {
    const [d, s] = lado(x);
    return x.l.filter(y => y[0] === s && y[2] * d > 0);
  };
function informe(H, ids, lle, he, sep) {
  const S = [],
    per = cifra(A.day - separados.antes.d) + (A.day - separados.antes.d === 1 ? ' día' : ' días'),
    cuanto = id => {
      const [d, s] = lado(H[id]),
        k = motivos(H[id])[0];
      return `${s === 'i' ? 'recibió' : 'pagó'} ${montoEnPesos(Math.abs(d))} ${d < 0 ? 'menos' : 'más'}${k ? `, sobre todo por ${iniciaEnMinuscula(k[1])}` : ''}`;
    };
  if (he.length)
    S.push(
      he.length > 3
        ? `El cambio les tocó en el acto a ${he.length}, entre ellos ${enFila(he.slice(0, 2).map(x => `${nom(x[0])} (${x[1]})`))}.`
        : `Lo primero que cambió: ${he.map(x => `en ${nom(x[0])}, ${x[1]}`).join('; ')}.`
    );
  if (!ids.length) {
    S.push(`En ${per} todavía no se movieron las cuentas de nadie${he.length ? ' más allá de eso' : ''}.`);
    return S;
  }
  const l = ids.slice().sort((a, b) => lle[a] - lle[b] || H[b].z - H[a].z),
    p = l.filter(id => lle[id] <= lle[l[0]] + 3).sort((a, b) => H[b].z - H[a].z)[0];
  S.push(
    `Las primeras cuentas que se movieron fueron las de ${nom(p)}`.replace(/de el /, 'del ') + `, ${enSer(lle[p])}: en ${per} ${cuanto(p)}.`
  );
  const mas = ids.filter(id => id !== p).sort((a, b) => H[b].z - H[a].z),
    G = {}; // el mismo pago visto de los dos lados: así pasa de uno a otro
  for (const id of mas) {
    const [d, s] = lado(H[id]);
    if (s !== 'i') continue;
    const k = motivos(H[id]).find(k => H[p].l.some(y => y[1] === k[1] && y[0] === 'o' && y[2] * k[2] > 0));
    if (k) (G[k[1]] = G[k[1]] || []).push([id, k]);
  }
  const g = Object.values(G)
    .sort((a, b) => Motor.sum(b.map(x => Math.abs(x[1][2]))) - Motor.sum(a.map(x => Math.abs(x[1][2]))))
    .slice(0, 3);
  g.forEach((q, i) => {
    const uno = q.length === 1,
      t = montoEnPesos(Motor.sum(q.map(x => Math.abs(x[1][2]))));
    S.push(
      `${i ? 'También' : 'De ahí pasó'} ${aLo(enFila([...q.slice(0, 3).map(x => nom(x[0])), ...(q.length > 3 ? [`${q.length - 3} más`] : [])]))}: ${t} ${q[0][1][2] < 0 ? 'menos' : 'más'}${uno ? '' : ' entre todos'}, por ${iniciaEnMinuscula(q[0][1][1])}.`
    );
  });
  const ya = new Set([p, ...g.flat().map(x => x[0])]),
    ot = mas.filter(id => !ya.has(id)).slice(0, 2);
  if (ot.length) S.push(`Después, ${enFila(ot.map(id => `${nom(id)} ${cuanto(id)}`))}.`);
  if (sep)
    S.push(
      sep.length
        ? `En el conjunto del pueblo, lo que más se movió: ${enFila(sep.slice(0, 3).map(x => `${iniciaEnMinuscula(x.t.split(',')[0])} (${difer(x.a, x.b, x.m)})`))}.`
        : 'En el conjunto del pueblo, los precios, el empleo y la producción casi no se movieron.'
    );
  return S;
}
function repite() {
  // a quién le pasa lo mismo en por lo menos ocho de las diez copias con otra suerte. null si todavía no están
  if (!mio()) return null;
  const Z = Object.values(futurosEnCurso.R).filter(z => z.hu && Math.abs(z.dia - A.day) <= 2);
  if (Z.length < COPIAS_FUTURAS) return null;
  const n = {};
  for (const z of Z)
    for (const id in z.hu) {
      const [i, o, q] = z.hu[id];
      if (q <= 0.01) continue;
      const k = Math.abs(i) >= Math.abs(o) ? 'i' + (i > 0) : 'o' + (o > 0);
      (n[id] = n[id] || {})[k] = (n[id][k] || 0) + 1;
    }
  return n;
}
const MOM = [
  ['En el momento', 0],
  ['En la primera semana', 7],
  ['En el primer mes', 31],
  ['En los primeros tres meses', 92],
  ['Más adelante', 1e9]
];
function alcance() {
  const r = separados.antes,
    V = paralelos.antes;
  if (!B || interfaz.vs !== 'antes' || !r || !V || !A.ac || !V.ac || V.day !== A.day) return '';
  const H = Motor.huella(A, V),
    n = Math.max(1, (A.day - r.d) / 30),
    lle = r.lle || {},
    he = r.he || [],
    rp = r.ia ? null : repite(),
    directo = new Set(he.map(x => x[0]));
  const fijo = id => {
    if (!rp || directo.has(id)) return true;
    const [d, s] = lado(H[id]);
    return ((rp[id] || {})[s + (d > 0)] || 0) >= COPIAS_FUTURAS * 0.8;
  };
  const toca = Object.keys(H).filter(id => id in lle && A.a[id] && (H[id].z > 0.015 || H[id].z * n > 0.1)),
    si = toca.filter(fijo),
    azar = toca.filter(id => !fijo(id)).sort((a, b) => H[b].z - H[a].z),
    G = MOM.map(() => []);
  for (const id of si) G[MOM.findIndex(m => lle[id] <= m[1])].push(id);
  for (const g of G) g.sort((a, b) => H[b].z - H[a].z);
  const fila = id => {
      const [d, s] = lado(H[id]);
      return `<li><button class="lk" data-ir="${id}">${NAME(id)}</button><span class="r"><b>${s === 'i' ? 'recibió' : 'pagó'} ${montoEnPesos(Math.abs(d))} ${d < 0 ? 'menos' : 'más'}</b><small class="mut">${enFila(
        motivos(H[id])
          .slice(0, 2)
          .map(y => iniciaEnMinuscula(y[1]))
      )}</small></span></li>`;
    },
    lis = l => `<ul class="rows fu">${l.map(fila).join('')}</ul>`,
    ver = (l, t) => (l.length ? `<details><summary>${t}</summary>${lis(l.slice(0, 40))}</details>` : '');
  const toco = new Set([...directo, ...toca]),
    HL = Motor.hogaresHabitados(A),
    nh = HL.filter(h => !toco.has(h)).length,
    F = [...Motor.firmas(A), ...Motor.BANKS].filter(f => !A.a[f].shut),
    n0 = F.filter(f => !toco.has(f)).length,
    sep = A.day - r.d >= 25 ? separan().filter(x => x.z >= 1) : null,
    larga = A.day - r.d > 45 && azar.length > 3;
  const inf = informe(H, si, lle, he, larga ? null : sep),
    cierre = `<b>${nh === HL.length ? 'A los hogares casi no les cambió nada.' : nh ? `A ${nh} de los ${HL.length} hogares casi no ${nh > 1 ? 'les' : 'le'} cambió nada.` : 'A todos los hogares les cambió algo.'}</b> ${n0 ? `${nh ? 'Tampoco a' : 'Pero no a'} ${n0} de las ${F.length} empresas y bancos.` : 'También a todas las empresas y bancos.'}`;
  const suerte = r.ia
    ? ' <span class="mut">Acá se suman el cambio y lo que decidió cada uno.</span>'
    : !rp && A.day - r.d > 45 && mio()
      ? ' <span class="mut">Todavía estoy mirando en las diez copias qué se repite y qué fue casualidad.</span>'
      : larga
        ? ` A ${azar.length} les cambió algo que en las otras copias del pueblo no se repite: son casualidades que, con el tiempo, se acomodaron distinto.`
        : '';
  const peso = si.slice().sort((a, b) => H[b].z - H[a].z),
    emp = peso.filter(id => A.a[id].k !== 'hogar').slice(0, 5),
    cas = peso.filter(id => A.a[id].k === 'hogar').slice(0, 5),
    largo = A.day - r.d >= 25;
  const pasos = `${
    MOM.map(([t], i) => {
      const l = G[i],
        h = i ? [] : he;
      if (!l.length && !h.length) return '';
      return `<h4>${t}</h4>${
        h.length
          ? `<ul class="rows fu">${h
              .slice(0, 5)
              .map(([id, s]) => `<li><button class="lk" data-ir="${id}">${NAME(id)}</button><span class="r"><b>${s}</b></span></li>`)
              .join('')}</ul>${h.length > 5 ? `<p class="mut">Y ${h.length - 5} más.</p>` : ''}`
          : ''
      }${l.length ? lis(l.slice(0, 5)) : ''}${ver(l.slice(5), `Ver ${l.length - 5} más`)}`;
    }).join('') || '<p>Todavía no le llegó a nadie.</p>'
  }${rp ? ver(azar, `Lo que fue casualidad (${azar.length})`) : ''}`;
  return `${largo && peso.length ? `<h3>Dónde pegó más</h3>${emp.length ? `<h4>Empresas, bancos y Estado</h4>${lis(emp)}` : ''}${cas.length ? `<h4>Casas</h4>${lis(cas)}` : ''}` : ''}<h3>Cómo se fue moviendo</h3><p>${inf.join(' ')} ${cierre}${suerte}</p>${largo ? desplegable('xpas', 'A quién le llegó y cuándo', pasos) : `<h3>Hasta dónde llegó</h3>${pasos}`}
    <p class="mut">Los montos son la suma desde el día del cambio, contra la copia del pueblo que siguió igual, según las cuentas del motor. Primero, a quien más le pesa.</p>`;
}
const cambia = x => (x.rel ? (Math.abs(x.a - x.b) < 1 ? 'igual' : montoConSigno(x.a - x.b)) : difer(x.a, x.b, x.m)); // lo que se mide contra el producto va en pesos: un porcentaje grande de algo chico confunde
function impacto(L, q, n, u) {
  // el tablero entero, del dato que más se movió al que casi no cambió. i: cuántas veces supera lo mínimo para notarse
  const mx = Math.max(1, L[0].i),
    G = [
      ['Lo que más se movió', x => x.i >= 5],
      ['Lo que se movió algo', x => x.i >= 1 && x.i < 5],
      ['Lo que casi no cambió', x => x.i < 1]
    ],
    barra = x => {
      const w = x.i < 1 ? 0 : Math.max(1.5, (48 * x.i) / mx);
      return `<svg class="bi" viewBox="0 0 100 12" aria-hidden="true"><line class="eje" x1="50" x2="50" y1="0" y2="12"/><rect class="br" x="${(x.a >= x.b ? 50 : 50 - w).toFixed(1)}" y="2" width="${w.toFixed(1)}" height="8" rx="1"/></svg>`;
    };
  const fila = x =>
    `<tr${x === q ? ' class="el"' : ''}><td><button class="lk" data-xq="${x.k}" aria-pressed="${x === q}">${x.t}</button></td><td>${x.f(x.b)}</td><td>${x.f(x.a)}</td><td class="bt">${barra(x)}</td><td><b>${cambia(x)}</b></td></tr>`;
  return `<h3>De mayor a menor impacto</h3><table class="xt imp"><thead><tr><th></th><th>Sin el cambio</th><th>Con el cambio</th><th class="bt">Baja o sube</th><th>Diferencia</th></tr></thead>${G.map(
    ([t, f]) => {
      const l = L.filter(f);
      return l.length ? `<tbody><tr class="gr"><th colspan="5" scope="rowgroup">${t}</th></tr>${l.map(fila).join('')}</tbody>` : '';
    }
  ).join(
    ''
  )}</table><p class="mut">La barra compara cada dato con lo mínimo que tiene que moverse para que se note, que no es igual para todos. ${n > 1 ? `Son promedios de los últimos ${n} meses, de ${mesYAno(u - n + 1)} a ${mesYAno(u)}` : `Es el mes de ${mesYAno(u)}`}; los saldos y los precios, a fin de ${mesYAno(u)}.</p>`;
}
const titular = L => {
  const S = L.filter(x => x.i >= 1),
    c = x => `${iniciaEnMinuscula(x.t.split(',')[0])} (${cambia(x)})`,
    n = L.length - S.length;
  return S.length
    ? `<p><b>El mayor impacto estuvo en ${c(S[0])}.</b>${S.length > 1 ? ` ${S.length > 2 ? 'Le siguen' : 'Le sigue'} ${enFila(S.slice(1, 4).map(c))}.` : ''} De ${L.length} datos del pueblo, ${S.length} se ${S.length > 1 ? 'movieron' : 'movió'} y ${n} casi no ${n === 1 ? 'cambió' : 'cambiaron'}.</p>`
    : '<p>Casi nada se movió: es un cambio chico para el conjunto, o pasó poco tiempo.</p>';
};
function curvas(r, S) {
  // las curvas que más se separaron, juntas y con la misma escala de tiempo
  if (A.hist.at(-1).m - Math.floor(mesConParte(r.d)) < 3 || S.length < 2) return '';
  const br = mesConParte(r.d);
  return `<div class="leg">${leyenda()}</div><div class="figs">${S.slice(0, 6)
    .map(x => {
      const s = W => W.hist.map(h => [h.m, dato(h, x.k)]),
        a = s(A);
      return figura('v' + x.k, x.t, { a, b: s(B), f: x.f, m: x.m, d0: Math.max(a[0][0], br - 1), br, w: 300, h: 96, fecha: mesYAno });
    })
    .join('')}</div>`;
}
function resultado() {
  if (!B) return '<p>Todavía no hiciste ningún cambio.</p>';
  if (B.day !== A.day) return '<p class="mut">Poniendo al día al otro pueblo…</p>';
  const r = separados[interfaz.vs],
    d = A.day - r.d;
  if (d < 25)
    return `${alcance()}<p class="mut">El cambio recién empieza: ${d ? 'pasaron ' + lapso(d) : 'todavía no pasó ningún día'}. Con un mes ya vas a poder comparar todo el pueblo.</p>`;
  const L = separan(),
    P = interfaz.vs === 'antes' ? propio(r.id) : [],
    S = L.filter(x => x.z >= 1).slice(0, P.length ? 5 : 6),
    con = P.filter(x => x.s).sort((x, y) => y.z - x.z),
    q = [...P, ...L].find(x => x.k === interfaz.x.q) || con[0] || S[0] || L.find(x => x.k === 'gdpR'),
    w = Math.max(300, Math.min(600, $('ficha').clientWidth - 38)),
    br = mesConParte(r.d),
    ser = W => (q.s ? q.s(W) : W.hist.map(h => [h.m, dato(h, q.k)])),
    a = ser(A);
  const fila = x =>
      `<tr${x === q ? ' class="el"' : ''}><td>${x.k === 'p:px' || x.k === 'p:af' ? x.t : `<button class="lk" data-xq="${x.k}" aria-pressed="${x === q}">${x.t}</button>`}</td><td>${x.f(x.a)}</td><td>${x.f(x.b)}</td><td><b>${difer(x.a, x.b, x.m)}</b></td></tr>`,
    tab = l =>
      `<table class="xt"><thead><tr><th></th><th>Con el cambio</th><th>Sin el cambio</th><th>Diferencia</th></tr></thead><tbody>${l.map(fila).join('')}</tbody></table>`,
    n = MESES(),
    u = A.hist.at(-1).m;
  return `${interfaz.x.seco ? `<p><b>${interfaz.x.seco}</b></p>` : ''}${interfaz.x.ia && estadoIA.err && interfaz.vs === 'antes' ? `<p class="mal" role="alert">${estadoIA.err}</p>` : ''}<h3>Cómo se movió la economía</h3>${titular(L)}${curvas(r, L)}${P.length ? `<h3>En ${NAME(r.id)}</h3>${tab(P)}` : ''}${impacto(L, q, n, u)}
    <div class="leg">${leyenda()}</div>${figura('xp', q.t + (q.s && P.includes(q) ? ', ' + NAME(r.id) : ''), { a, b: ser(B), f: q.f, m: q.m, d0: Math.max(a[0][0], br - 4), br, w, h: Math.round(w * 0.42), fecha: mesYAno, big: 1, cu: fechaConAno(r.d) })}
    ${tresMundos(r)}${alLado(r)}${alcance()}${sumaron(r)}`;
}
// ───────── el mismo cambio en diez pueblos: qué pasa siempre y qué depende de la suerte ─────────
const COPIAS_FUTURAS = 10;
let futurosEnCurso = null;
function futuros(hasta) {
  // arranca o sigue las copias; corren aparte y van llegando de a una
  const r = separados.antes;
  if (!r || !paralelos.antes || typeof Worker === 'undefined') return;
  if (A.day === r.d) {
    frena();
    const claves = [...new Set([...COMPARA.map(c => c[0]), 'exp', 'imp', 'tc'])],
      n = Math.max(1, Math.min(innerWidth < 760 ? 2 : 4, (navigator.hardwareConcurrency || 4) - 2)),
      con = copia(A),
      sin = copia(paralelos.antes);
    futurosEnCurso = { d: r.d, key: r.key, R: {}, W: [], hasta };
    try {
      for (let i = 0; i < n; i++) {
        const w = new Worker('pantalla/futuros.js'),
          az = [];
        for (let s = i; s < COPIAS_FUTURAS; s += n) az.push((s + 1) * 7919);
        w.onmessage = e => {
          if (!futurosEnCurso || !futurosEnCurso.W.includes(w)) return;
          futurosEnCurso.R[e.data.az] = e.data;
          if (interfaz.panel === 'exps' && interfaz.x.paso === 'ver') partes();
        };
        w.onerror = () => {
          futurosEnCurso = null;
          frena();
        };
        w.postMessage({ con, sin, az, claves, m0: Math.floor(mesConParte(r.d) - 0.001), hasta });
        futurosEnCurso.W.push(w);
      }
    } catch (e) {
      futurosEnCurso = null;
    }
  } else if (futurosEnCurso && futurosEnCurso.d === r.d && hasta > futurosEnCurso.hasta) {
    futurosEnCurso.hasta = hasta;
    for (const w of futurosEnCurso.W) w.postMessage({ hasta });
  }
}
function frena() {
  if (futurosEnCurso) for (const w of futurosEnCurso.W) w.terminate();
  futurosEnCurso = null;
}
const mio = () =>
    futurosEnCurso &&
    separados.antes &&
    futurosEnCurso.d === separados.antes.d &&
    futurosEnCurso.key === separados.antes.key &&
    interfaz.vs === 'antes',
  listos = () => Object.values(futurosEnCurso.R).filter(z => z.dia >= Math.min(futurosEnCurso.hasta, A.day));
function separa(z, c, t) {
  // cuánto se separan los dos mundos en ese pueblo al mes t: el promedio de hasta tres meses, o el último si es un saldo
  const [k, , , m, , prom, rel] = c,
    ini = prom ? Math.max(0, t - 2) : t,
    p = l => {
      let s = 0;
      for (let i = ini; i <= t; i++) s += dato(l[i], k);
      return s / (t - ini + 1);
    },
    a = p(z.a),
    b = p(z.b);
  if (rel) {
    let s = 0;
    for (let i = ini; i <= t; i++) s += z.b[i].gdpR;
    return { d: Math.abs(b) < 1 || b < 0 || a < 0 ? 0 : (a / b - 1) * 100, u: ((a - b) / Math.max(1, s / (t - ini + 1))) * 100, x: a - b };
  }
  const d = m === 1 ? (Math.abs(b) < 1e-6 ? 0 : (a / b - 1) * 100) : a - b;
  return { d, u: d, x: a - b };
}
function cadena(Z) {
  // para cada dato: en cuántos pueblos subió o bajó, desde cuándo y entre qué valores
  const T = Math.min(...Z.map(z => Math.min(z.a.length, z.b.length))),
    casi = Math.ceil(Z.length * 0.8);
  if (T < 1) return null;
  return {
    T,
    L: COMPARA.map(c => {
      const M1 = [];
      for (let t = 0; t < T; t++) {
        const v = Z.map(z => separa(z, c, t));
        M1.push({ up: v.filter(x => x.u >= c[4]).length, dn: v.filter(x => x.u <= -c[4]).length, v });
      }
      const f = M1.at(-1),
        s = f.up >= f.dn ? 1 : -1,
        n = s > 0 ? f.up : f.dn;
      let t0 = -1,
        s0 = 0;
      for (let t = 0; t < T && t0 < 0; t++)
        for (const [q, g] of [
          ['up', 1],
          ['dn', -1]
        ])
          if (M1[t][q] >= casi && (t === T - 1 || M1[t + 1][q] >= casi)) {
            t0 = t;
            s0 = g;
          }
      return { c, k: c[0], M1, n, s, t0, s0, fin: f, z: Math.max(...f.v.map(x => Math.abs(x.u))) / c[4] };
    })
  };
}
const rango = (c, v) => {
  const pl = c[6],
    l = v.map(x => (pl ? x.x : x.d)).sort((a, b) => a - b),
    f = pl
      ? x => montoConSigno(x)
      : x => conSigno(x, Math.abs(x) < 10 && c[3] !== 1 ? 1 : 0) + (c[3] === 1 ? '%' : /esempleo|faltó/.test(c[1]) ? ' pts' : ''),
    a = f(l[0]),
    b = f(l.at(-1));
  return a === b ? a : `entre ${a} y ${b}`;
};
function abanico(q, T) {
  // una línea por pueblo: cuánto se separa el mundo con el cambio del mundo sin él
  const c = q.c,
    w = Math.max(300, Math.min(600, $('ficha').clientWidth - 38)),
    h = Math.round(w * 0.4),
    pl = c[6],
    g = x => (pl ? x.x : x.d),
    N = q.M1[0].v.length,
    S = [...Array(N)].map((_, i) => [0, ...q.M1.map(m => g(m.v[i]))]),
    all = S.flat();
  let lo = Math.min(0, ...all),
    hi = Math.max(0, ...all);
  const pd = Math.max((hi - lo) * 0.1, pl ? 1 : 0.5);
  lo -= pd;
  hi += pd;
  const X = i => 6 + ((w - 78) * i) / T,
    Y = v => 10 + ((h - 34) * (hi - v)) / (hi - lo),
    f = v => (pl ? montoConSigno(v) : conSigno(v, hi - lo < 8 ? 1 : 0) + (c[3] === 1 ? '%' : '')),
    m0 = Math.floor(mesConParte(futurosEnCurso.d) - 0.001),
    mx = i => {
      const l = S.map(s => s[i]).sort((a, b) => a - b);
      return [l[0], l.at(-1)];
    },
    top = [...Array(T + 1)].map((_, i) => `${X(i)},${Y(mx(i)[1])}`),
    bot = [...Array(T + 1)].map((_, i) => `${X(i)},${Y(mx(i)[0])}`).reverse(),
    [a, b] = mx(T),
    ya = Y(b),
    yb = Math.max(ya + 15, Y(a)),
    y0 = Y(0),
    libre = Math.abs(y0 - ya) > 14 && Math.abs(y0 - yb) > 14;
  return `<h3>${c[1]}: diferencia con el pueblo sin el cambio</h3><svg class="fan" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${c[1]}, diez pueblos: al final, ${rango(c, q.fin.v)}"><polygon points="${[...top, ...bot].join(' ')}"/><line x1="6" x2="${X(T)}" y1="${y0}" y2="${y0}"/>${S.map((s, i) => `<polyline points="${s.map((v, j) => `${X(j)},${Y(v)}`).join(' ')}"><title>Pueblo ${i + 1}: ${f(s[T])} al final</title></polyline>`).join('')}<text x="${X(T) + 6}" y="${ya + 4}">${f(b)}</text>${a !== b ? `<text x="${X(T) + 6}" y="${yb + 4}">${f(a)}</text>` : ''}${libre ? `<text class="m" x="${X(T) + 6}" y="${y0 + 4}">igual</text>` : ''}<text class="m" x="6" y="${h - 4}">${mesYAno(m0 + 1)}</text><text class="m" x="${X(T)}" y="${h - 4}" text-anchor="end">${mesYAno(m0 + T)}</text></svg><p class="mut">Cada línea es un pueblo.</p>`;
}
function diez() {
  const Z = listos(),
    n = Z.length;
  if (n < COPIAS_FUTURAS)
    return `<p>Repito el mismo cambio en ${COPIAS_FUTURAS} copias del pueblo, con la misma gente y otra suerte: quién se enferma, cuándo llueve, quién se va de un trabajo.</p><div class="xb" role="progressbar" aria-valuemin="0" aria-valuemax="${COPIAS_FUTURAS}" aria-valuenow="${n}"><i style="width:${(n / COPIAS_FUTURAS) * 100}%"></i></div><p class="mut">Van ${n} de ${COPIAS_FUTURAS}. Mientras, podés mirar tu pueblo.</p>`;
  const C = cadena(Z.sort((a, b) => a.az - b.az));
  if (!C) return '<p class="mut">Todavía no cerró ningún mes completo desde el cambio. Pasá un mes más para comparar las diez copias.</p>';
  const T = C.T,
    S = C.L.filter(q => q.t0 >= 0).sort((a, b) => b.z - a.z),
    D = C.L.filter(q => q.t0 < 0 && q.n >= 2)
      .sort((a, b) => b.z - a.z)
      .slice(0, 5),
    q0 = C.L.find(q => q.k === interfaz.x.q) || S[0] || D[0] || C.L[0];
  const B4 = [
      ['En el primer mes', 0, 0],
      ['A los 2 o 3 meses', 1, 2],
      ['Entre los 4 meses y el año', 3, 11],
      ['Después del año', 12, 999]
    ],
    verbo = s => (s > 0 ? 'sube' : 'baja'),
    li = (q, tx, r) =>
      `<li${q === q0 ? ' class="el"' : ''}><button class="lk" data-xq="${q.k}" aria-pressed="${q === q0}">${q.c[1]}</button><span class="r"><b>${tx}</b><small class="mut">${r}</small></span></li>`;
  const seg = q => {
    const t = Math.min(T - 1, q.t0 + (q.t0 < T - 1 ? 1 : 0)),
      m = q.M1[t],
      k = q.s0 > 0 ? m.up : m.dn,
      si = q.s === q.s0 && q.n >= COPIAS_FUTURAS * 0.8;
    return li(
      q,
      `${verbo(q.s0)} en ${k} de ${COPIAS_FUTURAS}`,
      `${rango(q.c, si ? q.fin.v : m.v)}${si ? '' : `; al final ${q.n < 2 ? 'vuelve a ser casi igual' : `${verbo(q.s)} en ${q.n} de ${COPIAS_FUTURAS}`}`}`
    );
  };
  return `<p class="mut">El mismo cambio en ${COPIAS_FUTURAS} copias del pueblo, con la misma gente y otra suerte. Cada valor es la diferencia con ese mismo pueblo sin el cambio.${separados.antes.ia ? ' Estas copias reaccionan solo con las reglas del juego: sin las decisiones de la gente.' : ''}</p>${B4.map(
    ([t, a, b]) => {
      const l = S.filter(q => q.t0 >= a && q.t0 <= b).slice(0, 5);
      return l.length ? `<h3>${t}</h3><ul class="rows fu">${l.map(seg).join('')}</ul>` : '';
    }
  ).join('')}${S.length ? '' : '<p>Nada pasó en casi todos. El cambio es chico, o todavía pasó poco tiempo.</p>'}
    ${
      D.length
        ? `<h3>Depende de la suerte</h3><ul class="rows fu">${D.map(q => {
            const o = q.s > 0 ? q.fin.dn : q.fin.up;
            return li(q, `${verbo(q.s)} en ${q.n} de ${COPIAS_FUTURAS}`, `${o ? `${verbo(-q.s)} en ${o}; ` : ''}${rango(q.c, q.fin.v)}`);
          }).join('')}</ul>`
        : ''
    }${abanico(q0, T)}`;
}
const vista = () =>
  !mio()
    ? ''
    : `<div class="seg" role="group" aria-label="Qué mirar"><button data-xvi="diez" aria-pressed="${interfaz.x.vi !== 'este'}">Qué puede pasar</button><button data-xvi="este" aria-pressed="${interfaz.x.vi === 'este'}">Qué pasó en tu pueblo</button></div>`;
const listoX = () => {
  const x = interfaz.x,
    L = x.lee;
  return !!L && !estadoIA.est && (L.k === 'he' ? listoHecho() : L.k === 'num' ? !L.sin && x.v !== A.r[x.id] : L.k === 'sit');
}; // si lo que se escribió ya se puede probar
function armar() {
  // qué querés probar se escribe siempre con palabras; el resto aparece cuando ya se entendió
  const x = interfaz.x,
    L = !estadoIA.est && x.lee,
    he = !!L && L.k === 'he' && !x.he.fondo,
    fo = !!L && L.k === 'he' && !!x.he.fondo,
    va = fo || he || (!!L && (L.k === 'num' || L.k === 'sit')),
    si = listoX(),
    mu = !he && !fo && mundos().length;
  return `${huecoVivo('reto1')}<h3 class="paso"><i>1</i>Qué querés probar</h3>${htmlProbar()}${!he && !fo && (mu || si) ? armarMundos(si) : ''}
    ${
      !va || mu
        ? ''
        : `${he ? '' : `<h3 class="paso"><i>2</i>Cómo pasa el tiempo</h3><div class="seg" role="group">${PASA.map(([d, n]) => `<button data-xt="${d}" aria-pressed="${x.t === d}">${n}</button>`).join('')}</div>${x.t ? '' : '<p class="mut">Cuando quieras apurar, podés pasar un mes o un año.</p>'}`}
    <h3 class="paso"><i>${he ? 2 : 3}</i>Quién decide</h3><div class="seg" role="group"><button data-xia="0" aria-pressed="${!x.ia}">Las reglas del juego</button><button data-xia="1" aria-pressed="${!!x.ia}">Cada persona, con IA</button></div>${he ? (x.ia ? `<p class="mut">Se le pregunta a cada uno el día que se entera o que alguien se lo cuenta. ${conQue()} Se consulta más si se corre la voz.</p>${htmlCada()}` : reglaHecho) : x.ia ? `<p class="mut">Cada uno decide cuando le pasa algo: la plata le rinde distinto, cambia de trabajo, llega un hijo. El Estado, no. ${conQue()} Se consulta más cuando el cambio toca a más gente.</p>${htmlCada()}` : ''}${estadoIA.err && !estadoIA.leo ? `<p class="mal" role="alert">${estadoIA.err}</p>` : ''}
    <button class="pri ancho" data-xgo${si ? '' : ' disabled'}>Empezar</button>`
    }${B ? '<div class="act"><button class="lk" data-xver>Ver el último resultado</button></div>' : ''}${htmlGuardados()}`;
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
      r = B && separados[interfaz.vs];
    if (x.paso === 'mundos' && mundosEnCurso)
      return `<p class="xn"><b>Varios mundos</b></p><p class="mut">Salen todos del ${fechaCompleta(mundosEnCurso.d)} y llegan al ${fechaCompleta(mundosEnCurso.hasta)}.</p>${huecoVivo('mus')}<div class="act"><button class="pri" data-mvuelve="1">Cambiar los mundos</button><button data-mmas-t="365">1 año más</button></div>`;
    if (x.paso === 'corre') return huecoVivo('corre');
    if (x.paso === 'vivo' && r)
      return `<p class="xn"><b>${separados.antes.n}</b></p>${huecoVivo('hace')}<div class="act"><button data-pasa="30">Pasar rápido 1 mes</button><button data-pasa="365">1 año</button><button class="pri" data-xver>Ver el resultado</button></div><div class="leg">${leyenda()}</div>${huecoVivo('lleg')}${huecoVivo('vivo')}`;
    if (x.paso === 'ver' && r)
      return `<p class="xn"><b>${interfaz.vs === 'antes' ? r.n : 'Todos tus cambios'}</b></p>${interfaz.vs === 'antes' && r.fo ? `<p>${escapaHtml(r.fo)}</p>` : ''}${huecoVivo('hace')}${esHecho() ? '' : huecoVivo('reto') + vista()}${huecoVivo('res')}<div class="act"><button class="pri" data-xotro>Probar otro cambio</button><button data-xsuma>Sumarle otro cambio</button><button data-pasa="30">Pasar 1 mes más</button><button data-pasa="365">1 año más</button><button data-xquien>Quién quedó con más</button><button data-xguarda>Guardar el informe</button>${interfaz.vs === 'antes' && experimentoAbierto && corridaEnCurso === separados.antes ? '<button data-xrepe>Repetirlo o compartirlo</button>' : ''}</div>`;
    if (x.paso === 'repe') return huecoVivo('repe');
    x.paso = 'armar';
    return armar();
  },
  din: {
    repe: () => htmlRepe(),
    reto: () => retoP(),
    reto1: () => retoP(1),
    lleg: () => alcance(),
    vivo: () => {
      const r = separados.antes,
        w = Math.max(300, Math.min(600, $('ficha').clientWidth - 38)),
        d = inicio(),
        id = r.id && r.id !== 'calle' && tipo(r.id) ? r.id : 'plaza',
        l = [...tablero(id).T, ...(id === 'plaza' ? [] : tablero('plaza').T)].filter(x => x[6]).slice(0, 2);
      return l
        .map(([n, , , f, m, z, u], i) => {
          const g = serieViva(id, u);
          return figura('vv' + i, id === 'plaza' || u.g ? n : `${n}, ${NAME(id)}`, {
            a: g(A),
            b: B ? g(B) : null,
            f,
            m,
            d0: d - 1e-6,
            br: B ? d : 1e9,
            w,
            h: 130,
            cero: z,
            med: 1
          });
        })
        .join('');
    },
    corre: () => {
      const x = interfaz.x,
        t = Math.max(1, x.d1 - x.d0),
        k = Math.min(1, (A.day - x.d0) / t);
      return `<p class="xn"><b>${separados.antes ? separados.antes.n : ''}</b></p><p>Pasa el tiempo en los dos mundos a la vez.</p><div class="xb" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(k * 100)}"><i style="width:${Math.round(k * 100)}%"></i></div><p class="mut">${fechaCompleta(A.day)}</p>${estadoIA.est ? `<p class="piensa" role="status">${estadoIA.est}</p><button data-iax="para">Seguir sin sus decisiones</button>` : `<button data-xcorta>Frenar acá y ver el resultado</button>`}${ultimasTxt()}`;
    },
    hace: () =>
      B
        ? `<p class="mut">${/^1 /.test(lapso(A.day - separados[interfaz.vs].d)) ? 'Pasó' : 'Pasaron'} ${lapso(A.day - separados[interfaz.vs].d)}, desde el ${fechaCompleta(separados[interfaz.vs].d)}. Hoy es ${fechaCompleta(A.day)}.</p>`
        : '',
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
function hojaInforme() {
  const r = separados.antes,
    vi = interfaz.x.vi,
    c = document.createElement('div');
  let h = PANEL.exps.din.hace() + resultado();
  if (mio()) h += `<h2>Qué puede pasar: el mismo cambio en ${COPIAS_FUTURAS} copias</h2>${diez()}`;
  c.className = 'hoja';
  c.style.cssText = 'position:fixed;left:-3000px;top:0;width:760px;color-scheme:light;color:var(--ink)';
  c.innerHTML = h;
  document.body.append(c);
  try {
    c.querySelectorAll('[data-o="xdic"]').forEach(e => e.remove());
    c.querySelectorAll('details').forEach(d => {
      const t = document.createElement('h4'),
        s = d.querySelector('summary');
      t.textContent = s.textContent.replace(/^Ver (\d+) más$/, 'Y $1 más');
      s.remove();
      d.replaceWith(t, ...d.childNodes);
    });
    c.querySelectorAll('button').forEach(b => {
      const s = document.createElement('span');
      s.innerHTML = b.innerHTML;
      b.replaceWith(s);
    });
    c.querySelectorAll('svg, svg *').forEach(e => {
      const g = getComputedStyle(e);
      e.setAttribute('style', PROPS.map(p => `${p}:${g.getPropertyValue(p)}`).join(';'));
    });
    c.querySelectorAll('*').forEach(e => {
      for (const a of [...e.attributes]) if (/^(data-|tabindex|aria-pressed)/.test(a.name)) e.removeAttribute(a.name);
    });
    const D = r.ia && interfaz.vs === 'antes' ? dijeron(r).filter(d => persona('p' + d.w) && (d.x || d.h.length)) : [],
      L = document.createElement('div');
    if (D.length) {
      L.innerHTML = `<h2>Lo que dijo cada persona</h2>${htmlDic(D)}`;
      L.querySelectorAll('button').forEach(b => b.replaceWith(Object.assign(document.createElement('b'), { textContent: b.textContent })));
    }
    const n = escapaHtml(interfaz.vs === 'antes' ? r.n : 'Todos tus cambios');
    return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${n}</title><style>${CSSINF}</style></head><body><h1>${n}</h1><p class="mut">Informe de Economía Espejo · El juego de la micro y la macro</p>${c.innerHTML}${L.innerHTML}<p class="mut" style="margin-top:32px">Es un pueblo imaginario y un solo experimento: muestra qué pasó en este modelo, con sus supuestos. No es una predicción.</p></body></html>`;
  } finally {
    c.remove();
    interfaz.x.vi = vi;
  }
}
const nomArchivo = t =>
  String(t || 'experimento')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
async function guardaInforme() {
  let t;
  try {
    t = hojaInforme();
  } catch (e) {
    aviso('No se pudo armar el informe.');
    return;
  }
  await baja(`informe-${nomArchivo(separados.antes && separados.antes.n)}.html`, t, 'text/html', 'Informe guardado.');
}
async function baja(nom, t, tipo, listo) {
  // guarda un archivo en la computadora de quien juega
  if (window.claude && claude.use) {
    let d = null;
    try {
      d = await claude.use('downloads');
    } catch (e) {
      d = null;
    }
    if (!d) {
      aviso('Acá no se pueden guardar archivos. Abrí el juego en tu computadora.', 8);
      return;
    }
    try {
      await d.save({ filename: nom, data: new Blob([t], { type: tipo }) });
      aviso(listo);
    } catch (e) {
      aviso(e && /declin|cancel|denied/i.test(e.code || '') ? 'No se guardó.' : 'No se pudo guardar. Probá otra vez.');
    }
    return;
  }
  const a = document.createElement('a'),
    u = URL.createObjectURL(new Blob([t], { type: tipo }));
  a.href = u;
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
  aviso(listo);
}
function finX(fin) {
  // al terminar abre el resultado; si decidió la gente, antes pone al día la copia que solo reaccionó con las reglas
  const x = interfaz.x,
    ver = () => {
      x.paso = 'ver';
      playing(false);
      interfaz.panel = 'exps';
      render(true);
      $('ficha').focus({ preventScroll: true });
      cierraR();
      if (fin) fin();
    };
  if (paralelos.solo && separados.antes && paralelos.solo0 === separados.antes.d && paralelos.solo.day < A.day)
    ponerse(paralelos.solo, ver);
  else ver();
}
async function correrIA(dias) {
  // el tiempo pasa de a una semana y se frena cuando hay gente a la que le pasó algo; deciden solo ellos
  const x = interfaz.x,
    tot = enDias(dias),
    r = separados.antes;
  x.d0 = A.day;
  x.d1 = A.day + tot;
  x.seco = '';
  x.q = '';
  x.vi = 'este';
  x.corto = 0;
  x.paso = 'corre';
  apunta('ia');
  futuros(x.d1);
  interfaz.panel = 'exps';
  playing(false);
  render(true);
  if (await pasaIA(r, x.d1)) {
    finX();
  }
}
async function pasaIA(r, lim) {
  // hasta el día lim; devuelve si llegó sin que se empezara otra cosa
  const x = interfaz.x,
    T = atentos();
  let mal = 0;
  {
    const Q = x.corto || A.day !== r.d ? new Map() : primeros();
    if (Q.size) {
      mal = (await decidenExp(Q)) ? 0 : 1;
      if (separados.antes !== r) return false;
      T.listo(Q);
      render();
    }
  }
  while (A.day < lim) {
    await new Promise(ok => adelantar(Math.min(7, lim - A.day), ok));
    if (separados.antes !== r) return false;
    if (x.corto || A.day >= lim) break;
    const Q = mal < 2 && T.mira();
    if (!Q) continue;
    mal = (await decidenExp(Q)) ? 0 : mal + 1;
    if (separados.antes !== r) return false;
    T.listo(Q);
    render();
  }
  const c = corridaR();
  if (c) c.iaf = [x.d1, A.day];
  return true;
}
function cuando(r) {
  // cuántas veces se frenó el tiempo, a cuántos les pasó algo y qué
  if (!r.ia.some(z => z.q)) return r.ia.map(z => `A ${enSer(z.d - r.d).replace(/^a /, '')}, contestaron ${z.r} de ${z.t}`).join('. ') + '.';
  const C = {},
    F = {};
  for (const z of r.ia)
    for (const [k, v] of z.q || []) for (const m of v) ((A.a[k] && A.a[k].k !== 'hogar' ? F : C)[m] ||= new Set()).add(k);
  const n = (o, k, t) => (o[k] ? `${o[k].size} ${o[k].size > 1 ? t[1] : t[0]}` : ''),
    tot = k => Motor.sum(r.ia.map(z => z[k])),
    v = r.ia.length,
    l = [
      n(C, 'plata', ['casa, porque la plata le empezó a rendir distinto', 'casas, porque la plata les empezó a rendir distinto']),
      n(C, 'trabajo', ['casa, por un trabajo que empezó o terminó', 'casas, por un trabajo que empezó o terminó']),
      n(C, 'casa', ['casa, por alguien que llegó o se fue', 'casas, por alguien que llegó o se fue']),
      n(C, 'cita', [
        'casa, porque alguien había dejado algo para decidir ese día',
        'casas, porque alguien había dejado algo para decidir ese día'
      ]),
      n(C, 'precios', ['casa, después de un mes de compras', 'casas, después de un mes de compras']),
      n(F, 'plata', ['empresa o banco, porque vende distinto', 'empresas y bancos, porque venden distinto']),
      n(F, 'fondo', ['empresa o banco, el día en que empezó el cambio', 'empresas y bancos, el día en que empezó el cambio']),
      n(F, 'iva', ['empresa, porque le cambió el IVA de lo que vende', 'empresas, porque les cambió el IVA de lo que venden']),
      n(F, 'cita', [
        'empresa o banco, porque había dejado algo para decidir ese día',
        'empresas y bancos, porque habían dejado algo para decidir ese día'
      ]),
      n(F, 'queja', ['empresa, porque sus clientes le reclamaron', 'empresas, porque sus clientes les reclamaron']),
      n(F, 'reservas', ['vez el Banco Central, porque cambiaron las reservas', 'veces el Banco Central, porque cambiaron las reservas']),
      n(C, 'dolar', ['casa, porque cambió el precio del dólar', 'casas, porque cambió el precio del dólar']),
      n(F, 'dolar', ['empresa o banco, porque cambió el precio del dólar', 'empresas y bancos, porque cambió el precio del dólar']),
      n(F, 'jefe', ['empresa, porque cambió quien está a cargo', 'empresas, porque cambió quien está a cargo'])
    ].filter(Boolean);
  return `Cada uno lo pensó cuando le pasó algo. El tiempo se frenó ${v} ${v > 1 ? 'veces' : 'vez'} y hubo ${tot('r')} respuestas${tot('r') < tot('t') ? ` de ${tot('t')} pedidas` : ''}.</p>${desplegable('xpor', 'Por qué lo pensó cada uno', `<ul class="rows fu">${l.map(x => `<li><span>${x}</span></li>`).join('')}</ul>`)}<p>`;
}
const dijeron = r => (A.dic || []).filter(d => d.w !== undefined && d.d >= r.d);
const ultimasTxt = () => {
  const r = separados.antes;
  if (!r || !r.ia || !r.ia.length) return '';
  const ya = new Set(),
    l = dijeron(r).filter(d => d.x && d.h.length && persona('p' + d.w) && !ya.has(d.w) && ya.add(d.w)),
    n = l.length;
  return n
    ? `<h3>Lo que están diciendo</h3><ul class="rows dic">${[0, 1, 2, 3]
        .map(i => l[Math.floor((i * n) / 4)])
        .filter((d, i, a) => d && a.indexOf(d) === i)
        .map(d => `<li><span><b>${nombreCompleto(persona('p' + d.w))}</b><br>${escapaHtml(d.x)}</span></li>`)
        .join('')}</ul>`
    : '';
};
function tresMundos(r) {
  // cuánto de lo que pasó viene del cambio y cuánto de lo que decidió la gente
  const W =
    r && r.ia && r.ia.length && interfaz.vs === 'antes' && paralelos.solo && paralelos.solo0 === r.d && paralelos.solo.day === A.day
      ? paralelos.solo
      : null;
  if (!W || !W.hist.length) return '';
  const n = MESES(),
    lee = (w, k, m) => {
      const h = w.hist.slice(m ? -n : -1);
      return Motor.sum(h.map(x => dato(x, k))) / Math.max(1, h.length);
    },
    F = COMPARA.filter(c => ['gdpR', 'com', 'aho', 'cpi', 'gin', 'usd'].includes(c[0]));
  return `<h3>Cuánto fue por el cambio y cuánto por lo que decidió la gente</h3><table class="xt"><thead><tr><th></th><th>Sin el cambio</th><th>Con el cambio</th><th>Y sus decisiones</th></tr></thead><tbody>${F.map(c => `<tr><td>${c[1]}</td><td>${c[2](lee(B, c[0], c[5]))}</td><td>${c[2](lee(W, c[0], c[5]))}</td><td><b>${c[2](lee(A, c[0], c[5]))}</b></td></tr>`).join('')}</tbody></table><p class="mut">«Con el cambio» es el mismo pueblo si nadie hubiera decidido nada por su cuenta: solo reacciona con las reglas del juego.</p>`;
}
function sumaron(r) {
  // qué decidió la gente: va al final, como complemento de los números
  if (!r || !r.ia || !r.ia.length || interfaz.vs !== 'antes') return '';
  const D = dijeron(r),
    C = {};
  for (const d of D)
    for (const h of d.h) {
      const k = (C[h[3]] = C[h[3]] || { t: h[0], u: new Set(), d: new Set() });
      (h[2] > h[1] ? k.u : k.d).add(d.w);
    }
  const L = Object.entries(C)
      .map(([k, x]) => (k === 'mpc' || k === 'gto' ? { ...x, t: 'Cuánto gastan' } : x))
      .sort((a, b) => b.u.size + b.d.size - a.u.size - a.d.size)
      .slice(0, 6),
    quienes = new Set(D.filter(d => d.h.length).map(d => d.w)),
    pl = {};
  for (const p of A.p) if (p.pl && p.pl.d >= r.d) pl[p.pl.k] = (pl[p.pl.k] || 0) + 1;
  const pr = Object.entries(pl)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([k, n]) => `${n} ${n > 1 ? 'quieren' : 'quiere'} ${k === 'trabajo' ? 'cambiar de trabajo' : Motor.PLANES[k][0]}`);
  const emp = new Set(
    (A.dic || [])
      .filter(d => d.w === undefined && d.d >= r.d && d.h.length && d.id !== 'bc' && A.a[d.id] && A.a[d.id].k !== 'hogar')
      .map(d => d.id)
  ).size;
  const di = D.filter(d => d.x && d.h.length && persona('p' + d.w)),
    de = (A.dic || [])
      .filter(d => d.w === undefined && d.d >= r.d && d.x && A.a[d.id] && A.a[d.id].k !== 'hogar')
      .sort((a, b) => a.d - b.d || b.h.length - a.h.length);
  return `<h3>Qué decidió la gente</h3><p>${cuando(r)} ${quienes.size ? `${quienes.size} personas cambiaron algo en lo que hacen con su plata.` : 'Nadie cambió nada en lo que hace con su plata.'}${pr.length ? ` Además, ${enFila(pr)}.` : ''}${emp ? ` También cambiaron algo ${emp} empresas y bancos.` : ''}${(z =>
    z.length
      ? ` Desde el Banco Central: ${enFila(z.map(d => `${iniciaEnMinuscula(d.h.map(cuentaH).join(' y '))} (${fechaCorta(d.d)})`))}.`
      : '')(
    (A.dic || [])
      .filter(d => d.id === 'bc' && d.d >= r.d && d.h.length)
      .slice(0, 4)
      .reverse()
  )}${(z => (z.length ? ` ${z.length} ${z.length > 1 ? 'personas pidieron' : 'persona pidió'} un aumento y ${(n => (n ? `a ${n} se lo dieron` : 'a nadie se lo dieron'))(z.filter(d => !/dijo que no/.test(d.z[0])).length)}.` : ''))(D.filter(d => d.z && /^Pidió un aumento/.test(d.z[0])))}</p>${L.length ? `<ul class="rows fu">${L.map(k => `<li><span>${k.t}</span><span class="r"><b>${[k.u.size && `${k.u.size} ${k.u.size > 1 ? 'suben' : 'sube'}`, k.d.size && `${k.d.size} ${k.d.size > 1 ? 'bajan' : 'baja'}`].filter(Boolean).join(', ')}</b></span></li>`).join('')}</ul>` : ''}${de.length ? desplegable('xemp', 'Lo que dijo quien dirige cada empresa', htmlDic(de.slice(0, 40))) : ''}${di.length ? desplegable('xdic', 'Lo que dijo la gente', htmlDic(di.slice(0, 40))) : ''}`;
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
    playing(true);
    render(true);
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
  playing(false);
  render(true);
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
      e => {
        estadoIA.err = FALLA[e.code] || 'No se pudo consultar a la IA.';
        render();
      }
    );
    return;
  }
  interfaz.vs = 'antes';
  let r;
  estadoIA.err = '';
  if (x.k === 'he') {
    if (!listoHecho()) {
      aviso('Falta decir algo.');
      return;
    }
    const h = x.he,
      n = h.dias || 7,
      g = Motor.enOferta(h.reg);
    r = cambio(
      h.tit,
      h.lu || 'plaza',
      'xhecho',
      () => {
        delete A.he;
        if (!Motor.ocurre(A, { ...h, paso: h.ve === 'puerta' ? pasanPor(h.lu) : [] })) return false;
        Motor.contar(A, g, n);
      },
      () => {}
    );
    if (r === false) {
      aviso('Ahora no se puede.');
      return;
    }
    if (h.fondo) {
      separados.antes.fo = h.txt;
      if (x.ia) correrIA(x.t);
      else correr(x.t);
      return;
    }
    separados.antes.hc = 1;
    Motor.contar(paralelos.antes, g, n);
    correrHecho();
    return;
  }
  if (x.k === 'num') {
    const l = REGLA_POR_ID[x.id],
      v0 = A.r[l.id];
    if (x.v === v0) {
      aviso('Hoy ya es así: los dos mundos serían iguales.');
      return;
    }
    r = cambio(
      l.u === 'on' ? `${l.l}: ${iniciaEnMinuscula(val(l, x.v))}` : `${l.l}: de ${val(l, v0)} a ${val(l, x.v)}`,
      A.a[l.a] ? l.a : 'plaza',
      'x' + l.id,
      () => {
        Motor.setRule(A, l.id, x.v);
      },
      () => {}
    );
  } else {
    const e = EXPS.flatMap(g => g[1]).find(q => q[0] === x.e);
    r = cambio(e[1], FOCO[e[0]] || 'plaza', 'exp' + e[0], () => e[3](A), baseRules);
  }
  if (r === false) {
    aviso('Ahora no se puede.');
    return;
  }
  if (x.ia) correrIA(x.t);
  else correr(x.t);
}
function tocaX(d, b) {
  // botones del recorrido; devuelve true si era uno de estos
  const x = interfaz.x,
    foco = s => {
      const n = $('ficha').querySelector(s);
      if (n) n.focus({ preventScroll: true });
    };
  if (d.xia) {
    x.ia = +d.xia;
    if (x.ia && (x.k !== 'he' || x.he.fondo)) x.t = 365;
    estadoIA.err = '';
    render();
    foco(`[data-xia="${d.xia}"]`);
  } else if (d.xt) {
    x.t = +d.xt;
    if (x.t !== 365) x.ia = 0;
    render();
    foco(`[data-xt="${d.xt}"]`);
  } else if ('xgo' in d) empezar();
  else if ('xcorta' in d) {
    x.corto = 1;
    cortar();
  } else if ('xotro' in d || 'xsuma' in d) {
    if ('xotro' in d) vuelveR();
    Object.assign(x, { paso: 'armar', lee: null, txt: '', ms: [] });
    estadoIA.err = '';
    render(true);
  } else if (d.xvi) {
    x.vi = d.xvi;
    x.q = '';
    render(true);
    foco(`[data-xvi="${d.xvi}"]`);
  } else if ('xver' in d) {
    if (mio()) futuros(A.day);
    x.paso = 'ver';
    playing(interfaz.modo === 'libre' && interfaz.play);
    interfaz.panel = 'exps';
    render(true);
  } else if (d.xq) {
    x.q = d.xq;
    b.blur();
    partes();
    foco(`[data-xq="${d.xq}"]`);
  } else if ('xguarda' in d) guardaInforme();
  else if ('xquien' in d) {
    interfaz.tb.dos = 'Quién quedó con más';
    interfaz.panel = 'dos';
    render(true);
  } else if (d.pasa) correr(+d.pasa);
  else return false;
  return true;
}

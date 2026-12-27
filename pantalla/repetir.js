/* Economía Espejo · Repetir un experimento: con lo que cada uno ya decidió, sin decisiones o preguntándoles de nuevo, y ver todas las corridas juntas.
   Se guarda el pueblo del día del cambio (con él y sin él), con su suerte: lo único que puede cambiar de una corrida a otra es lo que decide la gente.
   Va en un archivo que otra persona puede abrir en su juego. EX es el experimento; EXR, el cambio que está corriendo ahora. */
'use strict';

const EXV = 1,
  COMOR = { ia: 'Con IA', reglas: 'Con las reglas', dichas: 'Con lo ya decidido' };
let experimentoAbierto = null,
  corridaEnCurso = null,
  avisoDelExperimento = '';
const claveR = r => [r.d, r.key, r.z].join('|'),
  corridaR = () =>
    experimentoAbierto && corridaEnCurso && corridaEnCurso === separados.antes ? experimentoAbierto.corridas[experimentoAbierto.va] : null;
function apunta(como) {
  // justo antes de que empiece a correr: la foto de los dos pueblos
  const r = separados.antes;
  if (!r || r.lib || A.day !== r.d || corridaEnCurso === r || !paralelos.antes) return;
  const { ia, iaf, ...r0 } = r;
  experimentoAbierto = {
    juego: 'Economía Espejo',
    v: EXV,
    n: r.n,
    clave: claveR(r),
    r: clone(r0),
    con: copia(A),
    sin: copia(paralelos.antes),
    base: null,
    va: 0,
    corridas: [{ como: como || 'reglas', dij: [], iaf: null }]
  };
  corridaEnCurso = r;
  avisoDelExperimento = '';
}
let LEX = []; // la lista de experimentos guardados en este navegador; cada uno está aparte, en 'x' + su número
const fallaEX = () => aviso('El navegador no dejó guardar el experimento. Guardalo en un archivo.', 8),
  renEX = () => {
    if (interfaz.panel === 'exps' || interfaz.panel === 'partida') render();
  };
function guardaEX() {
  // se guarda solo, cada vez que termina una corrida
  if (!experimentoAbierto || !experimentoAbierto.corridas.some(c => c.fin)) return;
  if (!experimentoAbierto.id) {
    experimentoAbierto.id = Date.now();
    experimentoAbierto.hoy = new Date().toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  const c = experimentoAbierto.corridas.find(c => c.fin),
    z = {
      id: experimentoAbierto.id,
      hoy: experimentoAbierto.hoy,
      n: experimentoAbierto.n,
      p: experimentoAbierto.con.p.length,
      dias: c.fin - experimentoAbierto.r.d,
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
    .then(l => {
      const ya = LEX.map(q => q.id);
      LEX = [...LEX, ...(l || []).filter(q => !ya.includes(q.id))];
      renEX();
    })
    .catch(() => {});
const htmlGuardados = () =>
  `${LEX.length ? desplegable('exg', `Experimentos guardados: ${LEX.length}`, `<ul class="rows">${LEX.map(q => `<li><span><b>${escapaHtml(q.n)}</b><br><small class="mut">${escapaHtml(q.hoy)}. ${cifraEntera(q.p)} personas, ${lapso(q.dias)}${q.k > 1 ? `, ${q.k} corridas` : ''}</small></span><span><button data-xg="${q.id}">Abrir</button> <button class="lk" data-xb="${q.id}">Borrar</button></span></li>`).join('')}</ul>`) : ''}<div class="act"><button class="lk" data-xabre>Abrir un experimento desde un archivo</button></div>`;
function muestraEX(o) {
  if (interfaz.ini) comienza();
  if (interfaz.modo === 'libre') modo('exp');
  experimentoAbierto = o;
  corridaEnCurso = null;
  avisoDelExperimento = '';
  estadoIA.err = '';
  interfaz.sel = null;
  interfaz.panel = 'exps';
  interfaz.x.paso = 'repe';
  playing(false);
  render(true);
}
function vuelveR() {
  // probar otra cosa empieza en el mismo día y con el mismo pueblo, sin el cambio anterior
  const r = separados.antes;
  if (!r || corridaEnCurso !== r || A.day <= r.d) return;
  const W = clone(experimentoAbierto.sin),
    mk = A.marks.filter(m => m.d < r.d);
  Motor.ponFecha(W.ep);
  Motor.completa(W, W);
  limpiaMapa();
  A = W;
  A.log = true;
  A.marks = mk;
  W.a.ext.n = Motor.BORDERS[W.border][4];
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
  clearQueue();
  frena();
  Pueblo.sigue = null;
  Pueblo.sel = null;
  NACE = null;
  NACIDOS.clear();
  GRAFICOS.clear();
};

// ───── lo que decidió cada uno: se anota al contestar y se puede volver a usar ─────
async function responden(que, S) {
  // la respuesta de la gente: de la IA o, si se repite, la que ya dieron ese día
  const c = corridaR(),
    d = A.day;
  if (estadoIA.rep) {
    const z = estadoIA.rep.shift();
    ecos();
    if (!z || z.d !== d || !z.D) throw { code: z && z.d === d ? 'nada' : 'sin_dicho' };
    return clone(z.D);
  }
  let D = null;
  try {
    D = await piensan(null, que, S);
    return D;
  } finally {
    if (c && c === corridaR()) c.dij.push({ d, D: D && clone(D) });
  }
}

// ───── con qué terminó una corrida ─────
const claveM = () => [...new Set([...COMPARA.map(c => c[0]), 'exp', 'imp', 'tc'])].filter(k => k !== 'expd' && k !== 'impd');
function mideR(W) {
  // cada mes cerrado desde el cambio, lo que se vendió si fue un hecho, y cuánto le quedó en la cuenta a cada uno
  const m0 = Math.floor(mesConParte(experimentoAbierto.r.d) - 0.001),
    K = claveM(),
    o = W.ojo && experimentoAbierto.r.hc ? { casas: Object.keys(W.ojo.h).length, q: W.ojo.q, x: W.ojo.x } : null;
  return {
    fin: W.day,
    m: W.hist.filter(h => h.m > m0).map(h => Object.fromEntries(['m', ...K].map(k => [k, h[k]]))),
    o,
    cta: Object.fromEntries(Object.entries(W.a).map(([k, a]) => [k, Math.round((a.dep || 0) * 1e4) / 1e4]))
  };
}
function cierraR() {
  // anota cómo terminó la que está a la vista
  const c = corridaR();
  if (!c || A.day <= experimentoAbierto.r.d) return;
  if (c.fin !== A.day) {
    Object.assign(c, mideR(A));
    if (experimentoAbierto.r.hc && A.he) c.sup = Object.keys(A.he.v).length;
    const D = dijeron(separados.antes),
      T = {};
    for (const d of D)
      for (const h of d.h) {
        const t = (T[h[0]] = T[h[0]] || [new Set(), new Set()]);
        t[h[2] > h[1] ? 0 : 1].add(d.w);
      }
    c.dec = Object.entries(T)
      .map(([t, s]) => [t, s[0].size, s[1].size])
      .sort((a, b) => b[1] + b[2] - a[1] - a[2])
      .slice(0, 12);
    c.nd = new Set(D.filter(d => d.h.length || (d.z && d.z.length)).map(d => d.w)).size;
  }
  if (paralelos.antes.day === A.day && (!experimentoAbierto.base || experimentoAbierto.base.fin < A.day))
    experimentoAbierto.base = mideR(paralelos.antes);
  guardaEX();
}
function igualR(a, b) {
  // si dos corridas dieron lo mismo: cada cuenta y cada mes, con una parte en un millón de margen
  const ce = (x, y) => Math.abs((x || 0) - (y || 0)) <= 1e-6 * Math.max(1, Math.abs(x || 0)) + 1e-4;
  if (a.fin !== b.fin) return false;
  return (
    Object.keys({ ...a.cta, ...b.cta }).every(k => ce(a.cta[k], b.cta[k])) &&
    a.m.length === b.m.length &&
    a.m.every((h, i) => Object.keys(h).every(k => ce(h[k], b.m[i][k])))
  );
}

// ───── correrlo otra vez ─────
function reponeR(o) {
  // el juego vuelve al día del cambio, con los dos pueblos como estaban
  const ep = A.ep;
  Motor.ponFecha(o.con.ep);
  const W = clone(o.con),
    V = clone(o.sin);
  try {
    for (const w of [W, V]) Motor.completa(w, W);
    if (!(Math.abs(Motor.audit(W)) < 1)) throw 0;
  } catch (e) {
    Motor.ponFecha(ep);
    return false;
  }
  limpiaMapa();
  A = W;
  A.log = true;
  for (const w of [W, V]) w.a.ext.n = Motor.BORDERS[w.border][4];
  const r = clone(o.r);
  A.marks = [{ m: mesConParte(A.day), d: A.day, key: r.key, t: r.n }];
  paralelos = { antes: V, nunca: V };
  separados = { antes: r, nunca: { d: r.d, z: r.z, lib: 0 } };
  corridaEnCurso = r;
  Object.assign(interfaz, { sel: null, vs: 'antes', modo: 'exp', ini: 0, panel: 'exps' });
  B = elOtro();
  Pueblo.world = A;
  Interior.world = A;
  alInicio();
  Pueblo.whole();
  graba(A);
  graba(V);
  return true;
}
async function otraVez(como, de, veces) {
  // como: 'dichas' (lo que decidieron en la corrida `de`), 'reglas' o 'ia'
  const o = experimentoAbierto,
    x = interfaz.x,
    c0 = o && o.corridas[0];
  if (!o || o.mov || estadoIA.est || faltan || !c0.fin) return;
  cierraR();
  estadoIA.err = '';
  avisoDelExperimento = '';
  if (como === 'ia')
    try {
      await conIA();
    } catch (e) {
      estadoIA.err = FALLA[e.code] || 'No se pudo consultar a la IA.';
      render();
      return;
    }
  for (let i = 0; i < (como === 'ia' ? veces || 1 : 1); i++) {
    const src = o.corridas[de] || c0;
    if (!reponeR(o)) {
      avisoDelExperimento = 'Este juego no pudo abrir ese pueblo: se guardó con otra versión.';
      x.paso = 'repe';
      render(true);
      return;
    }
    const r = separados.antes,
      c = { como, dij: [], iaf: null, ...(como === 'dichas' ? { de: o.corridas.indexOf(src) } : {}) };
    o.corridas.push(c);
    o.va = o.corridas.length - 1;
    estadoIA.rep = como === 'dichas' ? clone(src.dij) : null;
    Object.assign(x, {
      k: o.r.hc ? 'he' : x.k === 'he' ? 'num' : x.k,
      ia: como === 'reglas' ? 0 : 1,
      d0: A.day,
      d1: (src.iaf || [src.fin])[0],
      corto: 0,
      seco: '',
      q: '',
      vi: 'este',
      paso: 'corre'
    });
    playing(false);
    render(true);
    const lim = ((como === 'dichas' && src.iaf) || c0.iaf || [0, c0.fin])[1],
      fin = como === 'dichas' ? src.fin : c0.fin;
    let ok = true;
    if (o.r.hc) ok = await pasaHecho(r, lim);
    else if (x.ia) ok = await pasaIA(r, lim);
    if (estadoIA.rep) estadoIA.err = '';
    estadoIA.rep = null;
    if (!ok) return;
    x.d1 = fin;
    while (A.day < fin && !x.corto) {
      await new Promise(f => adelantar(Math.min(7, fin - A.day), f));
      if (separados.antes !== r) return;
    }
    await new Promise(finX);
    const corto = x.corto || A.day < fin;
    if (como !== 'ia') {
      const otra = como === 'dichas' ? src : o.corridas.find(z => z !== c && z.como === 'reglas' && z.fin);
      if (corto) avisoDelExperimento = 'La frenaste antes de que terminara.';
      else if (otra) {
        if (igualR(otra, c)) {
          avisoDelExperimento = 'Dio lo mismo que la vez anterior: cada cuenta y cada mes.';
          o.corridas.splice(o.va, 1);
          o.va = o.corridas.indexOf(otra);
        } else
          avisoDelExperimento =
            'No dio lo mismo que la vez anterior. Puede ser que el juego haya cambiado desde entonces, o que otro navegador redondee distinto.';
      }
    } else if (!c.dij.some(z => z.D)) {
      avisoDelExperimento = 'La IA no contestó, así que esa corrida no se cuenta.';
      o.corridas.splice(o.va, 1);
      o.va = 0;
      corridaEnCurso = null;
    }
    x.paso = 'repe';
    guardaEX();
    render(true);
    if (corto || c.dij.some(z => !z.D)) break;
  }
}

// ───── todas las corridas, una al lado de la otra ─────
const nomR = i => {
  const c = experimentoAbierto.corridas[i],
    n = experimentoAbierto.corridas.slice(0, i + 1).filter(z => z.como === 'ia').length;
  return c.como === 'ia' ? `Con IA, ${n}` : c.como === 'dichas' ? `${nomR(c.de)}, otra vez` : COMOR.reglas;
};
function tablaR() {
  const L = experimentoAbierto.corridas.map((c, i) => [c, i]).filter(([c]) => c.fin),
    b = experimentoAbierto.base;
  if (!L.length || !b) return '';
  const cab = `<tr><th></th><th>Sin el cambio</th>${L.map(([, i]) => `<th>${nomR(i)}</th>`).join('')}</tr>`,
    T = Math.min(b.m.length, ...L.map(([c]) => c.m.length)),
    tabla = (h, f) =>
      f.length
        ? `<div class="anc"><table class="xt"><thead>${h}</thead><tbody>${f
            .map(
              x =>
                `<tr><td>${x[0]}</td>${x
                  .slice(1)
                  .map((v, i) => `<td>${i ? `<b>${v}</b>` : v}</td>`)
                  .join('')}</tr>`
            )
            .join('')}</tbody></table></div>`
        : '';
  let h = '';
  if (experimentoAbierto.r.hc && b.o) {
    const g = experimentoAbierto.con.ojo.g || [];
    h += tabla(cab, [
      ['Se enteraron', '', ...L.map(([c]) => cifraEntera(c.sup || 0))],
      ['Casas que fueron al súper', ...[b, ...L.map(x => x[0])].map(z => cifraEntera(z.o.casas))],
      ...g.map((i, j) => [
        `${Motor.GOODS[i].n}, en ${Motor.GOODS[i].u}`,
        ...[b, ...L.map(x => x[0])].map(z => cifra(z.o.q[j], z.o.q[j] < 100 ? 1 : 0))
      ]),
      ['Lo que vendió el súper', ...[b, ...L.map(x => x[0])].map(z => montoEnPesos(z.o.x))]
    ]);
  }
  if (T) {
    const lee = (z, c) => {
        const n = c[5] ? Math.min(3, T) : 1;
        return Motor.sum(z.m.slice(T - n, T).map(q => dato(q, c[0]))) / n;
      },
      S = COMPARA.map(c => {
        const u = L.map(([z]) => separa({ a: z.m, b: b.m }, c, T - 1).u / c[4]);
        return { c, u, z: Math.max(...u.map(Math.abs)) };
      }).sort((p, q) => q.z - p.z),
      F = S.filter(s => s.z >= 1).slice(0, 12),
      I = L.map(([c], j) => (c.como === 'ia' ? j : -1)).filter(j => j >= 0);
    h +=
      tabla(
        cab,
        (F.length ? F : S.slice(0, 5)).map(({ c }) => [c[1], c[2](lee(b, c)), ...L.map(([z]) => c[2](lee(z, c)))])
      ) +
      `<p class="mut">${F.length ? 'Lo que más se separó del pueblo sin el cambio.' : 'Casi nada se separó del pueblo sin el cambio.'} ${T > 1 ? `Promedio de los últimos ${Math.min(3, T)} meses` : 'El primer mes'}; los saldos y los precios, al final.</p>`;
    if (I.length > 1) {
      const va = s => I.map(j => (s.u[j] >= 1 ? 1 : s.u[j] <= -1 ? -1 : 0)),
        si = S.filter(s => {
          const v = va(s);
          return v[0] && v.every(x => x === v[0]);
        }),
        no = S.filter(s => {
          const v = va(s);
          return v.some(x => x !== v[0]);
        }),
        t = s =>
          `<li><span>${s.c[1]}</span><span class="r"><b>${(v =>
            v.every(x => x === v[0])
              ? v[0] > 0
                ? 'sube siempre'
                : 'baja siempre'
              : [
                  [1, 'sube'],
                  [-1, 'baja'],
                  [0, 'queda casi igual']
                ]
                  .map(([k, n]) => [v.filter(x => x === k).length, n])
                  .filter(q => q[0])
                  .map(([k, n]) => `${n} en ${k}`)
                  .join(', '))(va(s))}</b></span></li>`;
      h += `<h3>En las ${I.length} corridas con IA</h3>${si.length ? `<p>Fue para el mismo lado en todas:</p><ul class="rows fu">${si.slice(0, 8).map(t).join('')}</ul>` : ''}${no.length ? `<p>Cambió según lo que decidieron:</p><ul class="rows fu">${no.slice(0, 8).map(t).join('')}</ul>` : ''}${si.length + no.length ? '' : '<p>Nada se separó lo suficiente en ninguna.</p>'}`;
    }
  } else if (!experimentoAbierto.r.hc)
    h += '<p class="mut">Todavía no cerró ningún mes completo desde el cambio: no hay números para comparar.</p>';
  const D = L.filter(([c]) => c.dec && c.dec.length);
  if (D.length) {
    const n = new Map();
    for (const [c] of D) for (const [t, u, d] of c.dec) n.set(t, (n.get(t) || 0) + u + d);
    h += `<h3>Qué decidieron</h3>${tabla(`<tr><th></th>${D.map(([, i]) => `<th>${nomR(i)}</th>`).join('')}</tr>`, [
      ['Cambiaron algo', ...D.map(([c]) => cifraEntera(c.nd))],
      ...[...n]
        .sort((p, q) => q[1] - p[1])
        .slice(0, 8)
        .map(([t]) => [
          escapaHtml(t),
          ...D.map(([c]) => {
            const z = c.dec.find(x => x[0] === t);
            return z ? [z[1] && `${z[1]} más`, z[2] && `${z[2]} menos`].filter(Boolean).join(', ') : 'nadie';
          })
        ])
    ])}`;
  }
  return h;
}
function htmlRepe() {
  const o = experimentoAbierto;
  if (!o) return `${avisoDelExperimento ? `<p class="mal" role="alert">${avisoDelExperimento}</p>` : ''}<button data-xotro>Volver</button>`;
  const c0 = o.corridas[0],
    ia = o.corridas.map((c, i) => [c, i]).filter(([c]) => c.como === 'ia' && c.dij.some(z => z.D)),
    dias = c0.fin - o.r.d,
    mio = corridaEnCurso && corridaEnCurso === separados.antes;
  return `<p class="xn"><b>${escapaHtml(o.n)}</b></p><p class="mut">${cifraEntera(o.con.p.length)} personas, ${lapso(dias)}. Siempre es la misma gente, el mismo día y la misma suerte: lo único que cambia es lo que decide cada uno.</p>${avisoDelExperimento ? `<p role="status"><b>${avisoDelExperimento}</b></p>` : ''}${estadoIA.err ? `<p class="mal" role="alert">${estadoIA.err}</p>` : ''}
    ${
      o.mov
        ? '<p>No se puede repetir igual: mientras corría se cambió algo más.</p>'
        : `<h3>Correrlo otra vez</h3>${mio ? '' : '<p class="mut">Reemplaza el pueblo que tenés abierto.</p>'}<ul class="rows repe">
    ${ia.length ? `<li><span>Con lo que ya decidió cada uno${ia.length > 1 ? ` <select id="rde" aria-label="De qué corrida">${ia.map(([, i]) => `<option value="${i}">${nomR(i)}</option>`).join('')}</select>` : ''}<small class="mut">Tiene que dar lo mismo. No usa la IA.</small></span><button data-repe="dichas">Correr</button></li>` : ''}
    <li><span>Sin decisiones<small class="mut">Reaccionan con las reglas del juego. No usa la IA.</small></span><button data-repe="reglas">Correr</button></li>
    <li><span>Preguntándoles de nuevo <select id="rve" aria-label="Cuántas veces"><option value="1">1 vez</option><option value="3">3 veces</option><option value="5">5 veces</option></select><small class="mut">Pueden decidir otra cosa. ${conQue()}</small></span><button data-repe="ia">Preguntar</button></li></ul>`
    }
    ${tablaR()}<div class="act">${mio ? '<button data-xver>Ver el resultado completo</button>' : ''}<button data-repe="baja">Guardar en un archivo</button><button data-xotro>Probar otro cambio</button></div><p class="mut">El archivo lleva el pueblo, el cambio, lo que decidió cada uno y los resultados. No lleva tu clave ni tu cuenta.</p>`;
}

// ───── el archivo ─────
function limpiaR(o, n = 0) {
  // un archivo ajeno entra como datos: ningún texto puede traer código para la página
  if (typeof o === 'string') return o.replace(/[<>"]/g, c => ({ '<': '‹', '>': '›', '"': '”' })[c]).replace(/&(?=#|\w+;)/g, 'y ');
  if (!o || typeof o !== 'object') return o;
  if (n > 40) throw 0;
  if (Array.isArray(o)) return o.map(x => limpiaR(x, n + 1));
  const r = {};
  for (const k of Object.keys(o)) {
    if (/[<>"'&]|^(__proto__|constructor|prototype)$/.test(k)) throw 0;
    r[k] = limpiaR(o[k], n + 1);
  }
  return r;
}
function leeR(t) {
  // devuelve el experimento, o por qué no se puede
  let o;
  try {
    o = JSON.parse(t);
  } catch (e) {
    return 'Ese archivo no es un experimento de este juego.';
  }
  if (!o || o.juego !== 'Economía Espejo' || !o.con || !o.sin || !o.r || !Array.isArray(o.corridas))
    return 'Ese archivo no es un experimento de este juego.';
  if (o.v !== EXV || o.con.v !== A.v || o.sin.v !== A.v) return 'Se guardó con otra versión del juego.';
  try {
    o = limpiaR(o);
  } catch (e) {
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
  return bien(o.con) &&
    bien(o.sin) &&
    o.con.day === o.r.d &&
    o.corridas.length &&
    o.corridas.every(
      c =>
        COMOR[c.como] &&
        Array.isArray(c.dij) &&
        (!c.fin || (Number.isFinite(c.fin) && c.fin - o.r.d <= 3700 && Array.isArray(c.m) && c.cta))
    ) &&
    o.corridas[0].fin
    ? o
    : 'Al archivo le falta una parte.';
}
async function abreR(f) {
  if (!f || estadoIA.est || faltan) return;
  const o = f.size > 9e7 ? 'El archivo es demasiado grande.' : leeR(await f.text());
  if (typeof o === 'string') {
    aviso(o, 8);
    return;
  }
  delete o.id;
  delete o.hoy;
  muestraEX(o);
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
function tocaRepe(d) {
  // botones de repetir; devuelve true si era uno de estos
  if ('xrepe' in d) {
    cierraR();
    avisoDelExperimento = '';
    estadoIA.err = '';
    interfaz.x.paso = 'repe';
    playing(false);
    render(true);
  } else if ('xabre' in d) {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = '.json,application/json';
    i.onchange = () => abreR(i.files[0]);
    i.click();
  } else if (d.xg) {
    if (estadoIA.est || faltan) return true;
    grande(undefined, 'x' + d.xg)
      .then(o => {
        if (o) muestraEX(o);
        else aviso('No se encontró ese experimento.');
      })
      .catch(() => aviso('No se pudo abrir ese experimento.'));
  } else if (d.xb) {
    const b = $('ficha').querySelector(`[data-xb="${d.xb}"]`);
    ask(b.closest('li'), 'Se borra de este navegador y no se puede recuperar.', 'Borrar', () => {
      LEX = LEX.filter(q => q.id !== +d.xb);
      if (experimentoAbierto && experimentoAbierto.id === +d.xb) delete experimentoAbierto.id;
      grande(null, 'x' + d.xb)
        .then(() => grande(LEX, 'lista'))
        .catch(() => {});
    });
  } else if (d.repe === 'baja') bajaR();
  else if (d.repe) otraVez(d.repe, +($('rde') || {}).value || 0, +($('rve') || {}).value || 1);
  else return false;
  return true;
}

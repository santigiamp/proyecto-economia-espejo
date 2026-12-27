/* Economía Espejo · El punto de partida en pantalla: se cuenta con palabras cómo es y cómo arranca el pueblo, y después se sigue cómo va contra el mismo pueblo si no se tocaba nada. */
'use strict';

// ───── hacer nacer un pueblo ─────
const NACIDOS = new Map(),
  claveN = (n, L) =>
    Object.keys(M.CONDS)
      .map(k => n[k] || 0)
      .join('') + (L ? JSON.stringify(M.lugar(L)) : '');
let NACE = null; // los que ya se armaron en esta pantalla, y el que se está armando
function cuna(ep, d1, L) {
  const [e, d] = ep ? [ep, d1] : M.arranque();
  M.ponFecha(e);
  const W = M.create(7, true, 'pais', L);
  W.marks = [];
  W.sem = [];
  return [W, d];
}
function vive(W, n, d1) {
  M.previa(W, n, d1);
  M.step(W);
  W.ev = [];
  if (W.day > d1 - 65 && W.day % 7 === 0) muestra(W);
}
function nacido(W, n, k) {
  M.previa(W, n, W.day);
  M.doceJustos(W);
  muestra(W);
  W.v0 = W.day;
  W.viv = [];
  W.news = [];
  delete W.nohay;
  /* lo que no se consiguió se cuenta desde que empieza la partida */ W.par = {
    k,
    n: { ...n },
    d0: W.day,
    e: M.situacion(W),
    r: clone(W.r),
    ov: clone(W.ov)
  };
  return W;
}
function nacerYa(n, k, L) {
  const [W, d1] = cuna(0, 0, L);
  while (W.day < d1) vive(W, n, d1);
  return nacido(W, n, k);
}
function nacer(n, k, fin, de, L) {
  // de a tandas cortas, para que la pantalla no se trabe
  const [W, d1] = cuna(...(de || [0, 0]), L),
    t = (NACE = { W, d1 }),
    go = () => {
      if (NACE !== t) return;
      const z = performance.now();
      while (W.day < d1 && performance.now() - z < 40) vive(W, n, d1);
      if (W.day < d1) {
        refresh();
        setTimeout(go);
      } else {
        NACE = null;
        fin(nacido(W, n, k));
      }
    };
  setTimeout(go);
}
function ponPueblo(W) {
  A = W;
  X = { antes: null, nunca: null };
  BR = { antes: null, nunca: null };
  B = null;
  if (!A.viv.length) graba(A);
  Pb.world = A;
  Interior.world = A;
  GR.clear();
}
const nombreP = k => (M.PARTIDAS.find(p => p[0] === k) || [0, 'Armado por vos'])[1],
  cualP = n => (M.PARTIDAS.find(p => claveN(p[3]) === claveN(n)) || ['mio'])[0];
function armaP(n) {
  // arma el pueblo con esas condiciones, o trae el que ya estaba armado
  const k = cualP(n),
    L = ui.lug,
    c = claveN(n, L);
  ui.pp = { ...n };
  NACE = null;
  if (A.par && claveN(A.par.n, A.lug) === c) {
    render();
    return;
  }
  const listo = W => {
    NACIDOS.set(c, W);
    if (NACIDOS.size > 4) NACIDOS.delete([...NACIDOS.keys()].find(x => x !== c));
    ponPueblo(W);
    render();
  };
  if (NACIDOS.has(c)) listo(NACIDOS.get(c));
  else {
    render();
    setTimeout(() => {
      nacer(n, k, listo, null, L);
      render();
    }, 30);
  }
}
function ponLugar(ficha, condiciones) {
  // la ficha se guarda solo si cambia algo del pueblo de siempre
  const cambiaAlgo = ficha && (ficha.gente > M.GENTE0 || (ficha.cosas || []).length || (ficha.sin || []).length);
  ui.lug = cambiaAlgo ? M.lugar(ficha) : null;
  armaP(condiciones);
}
function eligeP() {
  ui.pp = { ...(A.par ? A.par.n : {}) };
  ui.lug = A.lug || null;
  if (A.par) NACIDOS.set(claveN(A.par.n, A.lug), A);
  ui.panel = 'partida';
  ui.sel = null;
  Interior.salir();
  render(true);
  $('ficha').focus({ preventScroll: true });
}

// ───── lo que se cuenta de cada condición ─────
const subeP = x =>
  Math.abs(x) < 0.5 ? 'casi no se movieron' : `${x > 0 ? 'subieron' : 'bajaron'} ${nf(Math.abs(x), Math.abs(x) < 10 ? 1 : 0)}%`;
const HECHO = {
  tra: e => `${e.tr} personas trabajan. ${e.un ? `${e.un} ${e.un > 1 ? 'buscan' : 'busca'} trabajo.` : 'Nadie busca trabajo.'}`,
  pre: e => `En los últimos tres meses ${subeP(e.sube)}.`,
  dol: e => `El Banco Central tiene ${US(e.usd)}. El dólar está a ${TC(e.tc)}.`,
  est: e =>
    `${e.deuda > 1 ? `Debe ${$$(e.deuda)}.` : 'No debe nada.'} El último mes le ${e.res < 0 ? 'faltaron' : 'sobraron'} ${$$(Math.abs(e.res))}.`,
  cas: e => `${$$(e.aho)} por casa, en promedio.`,
  mat: e => `De ${e.casas} casas, ${e.hela} tienen heladera, ${e.compu} computadora y ${e.auto} auto.`
};
const SIGUE = {
  // cómo se sigue cada condición: [nombre, cuánto, formato, si es una cuenta o un porcentaje]
  tra: [
    ['Buscan trabajo', e => e.un, nn],
    ['Tienen trabajo', e => e.tr, nn],
    ['Viven en el pueblo', e => e.pers, nn]
  ],
  pre: [['Precios, en tres meses', e => e.sube, x => sg(x, 1) + '%']],
  dol: [
    ['Dólares del Banco Central', e => e.usd, US],
    ['Precio del dólar', e => e.tc, TC]
  ],
  est: [
    ['Deuda del Estado', e => e.deuda, $$],
    ['Le sobra o le falta en el mes', e => e.res, $$]
  ],
  cas: [['Ahorro por casa, sin inflación', e => e.aho, $$]],
  mat: [
    ['Casas con heladera', e => e.hela, nn],
    ['Casas con computadora', e => e.compu, nn],
    ['Casas con auto', e => e.auto, nn]
  ]
};
const conProblema = () => (A.par ? Object.keys(M.CONDS).filter(k => A.par.n[k]) : []);

// ───── si no tocabas nada: el mismo pueblo, desde el mismo día, sin ningún cambio ─────
let SOLO = null,
  soloA = 0;
function siNada() {
  // devuelve la copia si ya está al día; si no, la pone al día de a poco
  const q = A.par;
  if (!q || ui.ini || ui.modo === 'libre' || !A.marks.length) return null;
  const N = X.nunca,
    al = W => {
      if (W.day === A.day) return W;
      if (W.day < A.day && !soloA && !faltan) {
        soloA = 1;
        ponerse(W, () => {
          soloA = 0;
          refresh();
        });
      }
      return null;
    };
  if (N && BR.nunca && !BR.nunca.lib && BR.nunca.d === A.marks[0].d && N.day <= A.day) return al(N);
  if (SOLO && SOLO.par.d0 === q.d0 && claveN(SOLO.par.n, SOLO.lug) === claveN(q.n, A.lug) && SOLO.ep === A.ep && SOLO.day <= A.day)
    return al(SOLO);
  if (!NACE && !faltan) {
    const ep = A.ep;
    nacer(
      q.n,
      q.k,
      W => {
        W.log = false;
        SOLO = W;
        refresh();
      },
      [ep, q.d0],
      A.lug
    );
  }
  return null;
}
function tablaP(L) {
  // al empezar, hoy y si no tocabas nada
  const e0 = A.par.e,
    e = M.situacion(A),
    W = siNada(),
    s = W && M.situacion(W),
    tres = ui.modo !== 'libre' && A.marks.length;
  return `<table class="xt"><thead><tr><th></th><th>Al empezar</th><th>Hoy</th>${tres ? '<th>Sin tus cambios</th>' : ''}</tr></thead><tbody>${L.flatMap(
    k => SIGUE[k]
  )
    .map(
      ([t, v, f]) => `<tr><td>${t}</td><td>${f(v(e0))}</td><td><b>${f(v(e))}</b></td>${tres ? `<td>${s ? f(v(s)) : '…'}</td>` : ''}</tr>`
    )
    .join('')}</tbody></table>`;
}
function retoP(chico) {
  // el problema con el que empezó y cómo va
  const L = conProblema();
  if (!L.length) return '';
  if (chico) {
    const [t, v, f] = SIGUE[L[0]][0],
      a = v(A.par.e),
      b = v(M.situacion(A));
    return `<div class="reto"><b>Empezó así: ${low(nombreP(A.par.k))}</b><span>${t}: ${f(a)} al empezar, ${f(b)} hoy.</span><button class="lk" data-p="partida">Ver cómo va</button></div>`;
  }
  return `<h3>El problema del comienzo</h3>${tablaP(L)}`;
}

// ───── el panel: antes de empezar se elige; después se mira cómo va ─────
PANEL.partida = {
  t: 'Punto de partida',
  html: () => {
    if (ui.ini) {
      const n = ui.pp || {};
      return `${htmlLugar()}<h3>Así empieza</h3><p>${nn(M.lugar(ui.lug).gente)} personas. Cada una es única: el juego le da familia, casa, trabajo y forma de ser.</p><ul class="conds">${Object.entries(
        M.CONDS
      )
        .map(([c, [t, N]]) => `<li><b>${t}</b><b>${N[n[c] || 0]}</b><span class="mut" data-d="h_${c}"></span></li>`)
        .join(
          ''
        )}</ul>${LEX.length ? htmlGuardados() : ''}${D('previa')}<div class="pie"><button class="pri ancho" data-pgo${NACE ? ' disabled' : ''}>${NACE ? 'Armando el pueblo…' : 'Empezar con este pueblo'}</button></div>`;
    }
    if (!A.par) return '<p>Esta partida empezó antes de que se pudiera elegir el punto de partida.</p>';
    const L = conProblema(),
      R = Object.keys(M.CONDS).filter(k => !L.includes(k));
    return `<p class="xn"><b>${nombreP(A.par.k)}</b></p>${D('reto')}${D('resto')}${M.quePaso(A.par.n).length ? det('pp_antes', 'Qué había pasado antes', antesP(A.par.n)) : ''}${
      A.marks.length
        ? `<h3>Lo que fuiste cambiando</h3><ul class="rows">${A.marks
            .slice(-10)
            .reverse()
            .map(m => `<li><span>${m.t}</span><span class="mut">${dd(m.d)}</span></li>`)
            .join('')}</ul>`
        : ''
    }<div class="act"><button class="pri" data-modo="exp">Hacer un experimento</button></div>`;
  },
  din: Object.assign(
    {
      previa: () =>
        NACE
          ? `<div class="xb" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((NACE.W.day / NACE.d1) * 100)}"><i style="width:${(NACE.W.day / NACE.d1) * 100}%"></i></div><p class="mut">Pasa el año de antes: ${mm(mon(NACE.W.day))}</p>`
          : M.quePaso(ui.pp || {}).length
            ? `<h3>Qué pasó antes</h3>${antesP(ui.pp)}`
            : '',
      reto: () => retoP(),
      resto: () => {
        const L = conProblema(),
          R = Object.keys(M.CONDS).filter(k => !L.includes(k));
        return `<h3>${L.length ? 'El resto del pueblo' : 'Cómo empezó y cómo está'}</h3>${tablaP(R)}`;
      }
    },
    Object.fromEntries(Object.keys(HECHO).map(c => ['h_' + c, () => (NACE ? '…' : HECHO[c](A.par ? A.par.e : M.situacion(A)))]))
  )
};
const antesP = n =>
  `<ul class="rows">${M.quePaso(n)
    .map(
      ([d, t]) =>
        `<li><span>${t}</span><span class="mut">${!d ? 'anoche' : d < 45 ? `${d} días antes` : `${Math.round(d / 30)} meses antes`}</span></li>`
    )
    .join('')}</ul>`;
function tocaP(d) {
  // el botón del punto de partida; devuelve true si era ese
  if ('pgo' in d) {
    if (!NACE) comienza();
  } else return false;
  return true;
}

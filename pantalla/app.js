/* Economía Espejo · app: une el motor con el mapa. Todo parte de tocar algo en el mapa. */
let interfaz = {
  sel: null,
  panel: null,
  act: null,
  per: null,
  speed: 'lenta',
  play: false,
  modo: 'exp',
  sort: 'ing',
  cam: null,
  rel: ['fam', 'ami'],
  open: ['entro'],
  vs: 'antes',
  tray: true,
  gt: 'p',
  gf: '',
  op: 'ap',
  oh: 'n',
  dq: 'plaza',
  dm: '',
  dt: 'h',
  dv: '',
  ct: 'res',
  cu: 'ban',
  emp: 'super',
  tb: {},
  x: null,
  ini: 0
};
let paralelos = { antes: null, nunca: null },
  separados = { antes: null, nunca: null }; // los pueblos paralelos y el día en que se separó cada uno
const RITMO = 0.4,
  HORA = () => (reloj < 5 || reloj >= 23.5 ? 7 : Pueblo.segHora()); // un solo ritmo, lento: cada hora del pueblo dura veintiocho segundos (`segHora`), y siete de madrugada. Para apurar, un mes o un año

// ───── cambios y trayectorias ─────
const copia = W => {
  const c = clone({ ...W, ev: [], tx: [], news: [], marks: [] });
  c.log = false;
  return c;
};
const elOtro = () =>
  interfaz.modo === 'libre' || !separados[interfaz.vs] || separados[interfaz.vs].lib ? null : paralelos[interfaz.vs] || null; // en modo libre hay un solo pueblo, el de ahora: la copia sin el cambio es cosa de los experimentos
function cambio(t, id, key, fn, antes) {
  // guarda cómo venía todo, hace el cambio y deja correr los dos pueblos
  if (antes) antes();
  const ac = [A.ac, A.ac0],
    b = separados.antes,
    lib = interfaz.modo === 'libre' ? 1 : 0,
    junto = !antes && b && paralelos.antes && (b.lib || 0) === lib && (A.day === b.d || (b.key === key && A.day - b.d <= 5)),
    foto = junto ? null : copia(A),
    toco = junto && corridaEnCurso === b,
    n0 = A.news[0];
  if (foto) {
    A.ac = {};
    foto.ac = {};
    A.ac0 = foto.ac0 = A.day;
  }
  const ok = fn();
  if (ok === false || ok === 0) {
    [A.ac, A.ac0] = ac;
    return false;
  }
  if (toco) experimentoAbierto.mov = 1;
  if (foto) {
    frena();
    if (!foto.sem || !foto.sem.length || foto.sem.at(-1).d !== A.day) muestra(foto);
    A.sem = clone(foto.sem);
    paralelos.antes = foto;
    separados.antes = { d: A.day, z: ahora(), t: [], ids: [], key, lib };
    graba(foto);
    if (!paralelos.nunca || antes || separados.nunca.lib) {
      paralelos.nunca = foto;
      separados.nunca = { d: A.day, z: separados.antes.z, lib };
    }
  }
  const r = separados.antes;
  r.he = hechos(A, paralelos.antes);
  r.lle = r.lle || {};
  rastro();
  r.key = key;
  r.t = r.t.filter(x => x[0] !== key).concat([[key, t]]);
  r.id = id;
  r.n = t;
  const mk = A.marks.at(-1);
  if (mk && mk.key === key && A.day - mk.d <= 5) mk.t = t;
  else A.marks.push({ m: mesConParte(A.day), d: A.day, key, t });
  if (A.marks.length > 60) A.marks.shift();
  B = elOtro();
  if (B && interfaz.vs === 'nunca' && B.day < A.day) ponerse(B);
  interfaz.tray = true;
  if (!b || A.day > r.d) muestra(A);
  suelta();
  bandeja();
  const nw = A.news[0];
  return nw && nw !== n0 ? nw.t : t;
}
function ponerse(W, fin) {
  // hace correr al pueblo paralelo hasta hoy, de a poco
  const go = () => {
    const t = performance.now();
    while (W.day < A.day && performance.now() - t < 30) {
      Motor.step(W);
      W.ev = [];
      W.evh = null;
      if (toca(W.day)) muestra(W);
      if (W.day === A.day) graba(W);
    }
    if (W.day < A.day) setTimeout(go);
    else {
      rastro();
      if (fin) fin();
    }
  };
  go();
}
function contra(k) {
  if (!paralelos[k]) return;
  interfaz.vs = k;
  const W = paralelos[k];
  if (W.day < A.day) {
    aviso('Recalculando el pueblo que siguió igual…');
    ponerse(W, () => {
      B = W;
      muestra(W);
      refresh();
    });
  } else B = W;
  refresh();
}
const leyenda = () =>
  !B
    ? ''
    : `<span><i></i>Tu pueblo</span>${B ? `<span><i class="m"></i>${interfaz.vs === 'antes' ? 'El que siguió sin este cambio' : 'El que siguió sin ninguno de tus cambios'}</span>` : ''}`;
const vsHtml = () =>
  interfaz.modo === 'libre'
    ? ''
    : !B
      ? '<p class="mut">Todavía no cambiaste nada: hay una sola trayectoria. Tocá algo en el mapa y vas a ver dos.</p>'
      : `<div class="seg vs" role="group" aria-label="Contra qué comparar"><button data-vs="antes" aria-pressed="${interfaz.vs === 'antes'}">Sin el último cambio</button><button data-vs="nunca" aria-pressed="${interfaz.vs === 'nunca'}">Sin ninguno de tus cambios</button></div>`;
function bandeja() {
  // una línea finita: qué cambiaste y hace cuánto. El gráfico está en Dos mundos
  const e = $('tray'),
    r = separados.antes;
  e.hidden = !r || !B || !interfaz.tray || !!faltan || interfaz.panel === 'dos' || interfaz.panel === 'exps';
  if (e.hidden) return;
  const d = separados[interfaz.vs].d,
    dias = A.day - d;
  escribeSiCambia(
    $('trt'),
    `<b>${interfaz.vs === 'antes' ? r.n : 'Todos tus cambios'}</b> <small>${dias ? (dias < 60 ? dias + (dias > 1 ? ' días' : ' día') : cifra(dias / 30.4) + ' meses') : 'recién empieza'}</small>`
  );
}

// ───── ritmo ─────
let queue = [],
  reloj = 99,
  faltan = 0; // reloj en 99: el día siguiente todavía no empezó
const clearQueue = () => {
  queue = [];
  reloj = 99;
  Pueblo.hora = 12;
};
const MANDADO = /^(Compra en el súper|Ropa|Bar y|Peluq|Remedios|Compra de (heladera|computadora|auto)|Donativo)/;
const horas = (W, quiet) => {
  const n = W.ev.length;
  const v = {};
  W.ev.forEach((e, i) => {
    const k = MANDADO.exec(e.k),
      c = k && W.a[e.f] && W.a[e.f].k === 'hogar';
    if (!c) {
      e.h = 8 + (11 * (i + 0.5)) / n;
      return;
    }
    const q = /^Bar/.test(k[0]) ? 'bar' : /^Don/.test(k[0]) ? 'don' : 'dia',
      y = (v[e.f + q] = (v[e.f + q] || 0) + 1);
    e.h = Math.min(q === 'bar' ? 22.6 : 19.8, Motor.horaSalida(W, e.f, q) + (y - 1) * 0.5);
  });
  W.ev.sort((a, b) => a.h - b.h);
  W.evh = quiet ? null : W.ev.map(({ f, t, x, k, h }) => ({ f, t, x, k, h }));
}; // a qué hora se ve cada pago del día: los mandados, a la hora de cada casa
function agenda(ev) {
  // reparte lo que pasa en el día entre las 8 y las 19
  return digest(ev);
}
function show(e, secs) {
  // una sola transacción, con su explicación
  Pueblo.feed([e], false, secs);
}
function digest(ev) {
  // si un día hay muchas del mismo tipo, muestra ocho; los mandados, todos
  ev.forEach((e, i) => {
    e.i = i + 1;
    e.de = ev.length;
  });
  const by = {};
  for (const e of ev) (by[e.k + e.d] = by[e.k + e.d] || []).push(e);
  const keep = new Set();
  for (const l of Object.values(by)) {
    const o = (A.day * 7) % l.length;
    for (let i = 0; i < Math.min(MANDADO.test(l[0].k) ? 99 : 8, l.length); i++) keep.add(l[(o + i) % l.length]);
  }
  return ev.filter(e => keep.has(e));
}
const toca = d => d % 7 === 0 || (separados.antes && d - separados.antes.d <= 42 && d >= separados.antes.d); // las primeras seis semanas se miran día por día
function dia(quiet) {
  apunta();
  const secos = Motor.BANKS.filter(b => A.a[b].seco).join();
  if (!quiet && reloj < 99) {
    const r = reloj;
    reloj = 24;
    graba(A);
    if (B && B.day === A.day) graba(B);
    reloj = r;
  }
  Motor.step(A);
  horas(A, quiet);
  if (toca(A.day)) muestra(A);
  if (B && B.day < A.day) {
    B.log = !quiet;
    B.ev = [];
    Motor.step(B);
    horas(B, quiet);
    B.log = false;
    B.ev = [];
    if (toca(B.day)) muestra(B);
  }
  rastro();
  if (quiet) {
    graba(A);
    if (B && B.day === A.day) graba(B);
  }
  if (!quiet) {
    for (const e of queue) show(e, 2.6);
    queue = agenda(A.ev);
  } else Pueblo.feed(A.ev, quiet);
  A.ev = [];
  const s = Motor.BANKS.find(b => A.a[b].seco && !secos.includes(b));
  if (s && alFin) {
    if (!interfaz.x.seco) interfaz.x.seco = `El ${A.a[s].n} se quedó sin billetes el ${fechaCompleta(A.day)} y nadie intervino.`;
  } else if (s) {
    faltan = 0;
    playing(false);
    interfaz.tb[tipo('bc')] = 'Qué hacer';
    abrir('bc');
    aviso(
      `El ${A.a[s].n} se quedó sin billetes. Escribí qué hace el Banco Central: puede prestarle, hacer que retengan los depósitos o cerrarlo.`,
      9
    );
  }
}
function suelta() {
  Pueblo.feed(A.ev.slice(0, 60));
  A.ev = [];
} // lo que pasó por un cambio a mano
let alFin = null;
const cortar = () => {
  if (faltan) faltan = Math.min(faltan, 1);
};
const enDias = n => {
  const m = { 30: 1, 90: 3, 365: 12, 730: 24 }[n];
  if (!m) return n;
  const h = Motor.cal(A.day + faltan),
    t = h.n + m;
  let d = A.day + faltan + Math.max(1, m * 30 - 5);
  for (; ; d++) {
    const c = Motor.cal(d);
    if (c.n > t || (c.n === t && (h.last ? c.last : c.d >= h.d || c.last))) return d - A.day - faltan;
  }
}; // un mes o un año de almanaque: si hoy cierra un mes, termina cuando cierra otro
let osc = 0; // desde cuándo está oscuro
function oscurece(t) {
  // en un experimento el tiempo no se ve correr: el mapa se oscurece y se aclara con el tiempo ya pasado
  const si = interfaz.x.paso === 'corre' && !!separados.antes,
    n = $('noche');
  if (si && !osc) {
    osc = t;
    n.classList.add('si');
  } else if (!si && osc) {
    osc = 0;
    setTimeout(() => {
      if (!osc) n.classList.remove('si');
    }, 500);
  }
  if (osc) {
    const b = n.firstElementChild,
      x = fechaConAno(A.day);
    if (b.textContent !== x) b.textContent = x;
  }
  return osc && t - osc > 1500;
}
function adelantar(n, fin) {
  n = enDias(n);
  if (fin) alFin = fin;
  if (faltan) {
    faltan += n;
    return;
  }
  faltan = n;
  clearQueue();
  const total = () => faltan;
  const go = () => {
    const t = performance.now();
    while (faltan > 0 && performance.now() - t < 40) {
      faltan--;
      dia(true);
    }
    $('avance').hidden = !faltan || interfaz.panel === 'exps';
    $('avance').textContent = faltan ? `Pasando el tiempo: ${fechaCorta(A.day)}` : '';
    if (total()) setTimeout(go);
    else {
      const f = alFin;
      alFin = null;
      refresh();
      if (f) f();
    }
  };
  go();
}
function playing(v) {
  interfaz.play = v;
  $('play').textContent = v ? 'Pausar' : 'Play';
  document.body.classList.toggle('libre', interfaz.modo === 'libre');
  document.body.classList.toggle('tiempo', interfaz.modo === 'libre' || (!!interfaz.x && interfaz.x.paso === 'vivo'));
  document.querySelectorAll('[data-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === interfaz.modo));
  $('play').setAttribute('aria-pressed', v);
  Pueblo.speed = v ? RITMO : 0;
}
function modo(m) {
  // experimento: el pueblo espera quieto y el tiempo pasa solo durante la prueba. Libre: anda solo y se lo va tocando
  const x = interfaz.x,
    igual = interfaz.modo === m;
  if (faltan) return;
  if (m === 'exp') {
    if (x.paso !== 'corre' && x.paso !== 'vivo' && !(igual && B)) x.paso = 'armar';
    /* con el resultado a la vista, el botón vuelve a él */ if (igual) {
      interfaz.sel = null;
      Pueblo.sel = null;
      interfaz.panel = 'exps';
      render(true);
      return;
    }
    interfaz.modo = m;
    interfaz.panel = 'exps';
    playing(false);
  } else {
    if (igual) {
      playing(!interfaz.play);
      return;
    }
    interfaz.modo = m;
    if (x.paso === 'vivo') x.paso = 'ver';
    if (interfaz.panel === 'exps' || interfaz.panel === 'dos') interfaz.panel = null;
    playing(true);
  }
  B = elOtro();
  if (B && B.day < A.day) ponerse(B, refresh);
  render(true);
}

// ───── guardar: solo los experimentos (repetir.js). El pueblo empieza siempre de nuevo, en el día de hoy ─────
const grande = (v, k) =>
  new Promise((ok, no) => {
    const q = indexedDB.open('economia-espejo', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('p');
    q.onerror = () => no(q.error);
    q.onsuccess = () => {
      const t = q.result.transaction('p', v === undefined ? 'readonly' : 'readwrite'),
        s = t.objectStore('p'),
        r = v === null ? s.delete(k) : v ? s.put(v, k) : s.get(k);
      t.oncomplete = () => {
        q.result.close();
        ok(r.result);
      };
      t.onabort = t.onerror = () => no(t.error);
    };
  }); // el guardado del navegador: con un valor lo guarda, con null lo borra y sin nada lo lee
function reset() {
  Interior.salir();
  clearQueue();
  frena();
  Pueblo.sigue = null;
  NACE = null;
  NACIDOS.clear();
  A = nacerYa({}, 'anda');
  graba(A);
  paralelos = { antes: null, nunca: null };
  separados = { antes: null, nunca: null };
  B = null;
  Object.assign(interfaz, { sel: null, panel: null, act: null, vs: 'antes', modo: 'exp', x: experimentoNuevo() });
  playing(false);
  Pueblo.world = A;
  Interior.world = A;
  Pueblo.sel = null;
  GRAFICOS.clear();
  interfaz.ini = 1;
  alInicio();
}
function alInicio() {
  // al empezar de cero todavía no hay pueblo: el territorio, la iglesia y quienes adoran al Santísimo. El motor espera
  const on = !!interfaz.ini;
  Pueblo.solo = on;
  document.body.classList.toggle('ini', on);
  $('inicio').hidden = !on;
  if (on) {
    cajon(false);
    Pueblo.hora = 9;
    if (Pueblo.vista3) Pueblo.vista3.inicio();
  }
}
function comienza() {
  interfaz.ini = 0;
  NACE = null;
  NACIDOS.clear();
  interfaz.panel = innerWidth > 760 ? 'exps' : null;
  Interior.salir();
  Pueblo.hora = reloj === 99 ? 12 : reloj;
  alInicio();
  Pueblo.whole();
  render(true);
}
function reglas0(W) {
  for (const l of W.laws.slice()) Motor.repeal(W, l.id);
  W.r = W.par ? { ...Motor.defaults(), ...W.par.r } : Motor.defaults();
  W.fer = { ...Motor.FERIA0 };
  for (const k of ['tas', 'cop']) W.r[k] = base(k);
  W.ov = W.par ? clone(W.par.ov) : {};
  W.aj = {};
  W.auto = [];
  if (W.pro.reg !== 'priv') Motor.regime(W, 'priv', 0, 'antes');
}
const baseRules = () => reglas0(A);

// ───── ficha: el tablero de lo que tocaste ─────
const escribeSiCambia = (e, h) => {
  if (e._h !== h) {
    e._h = h;
    e.innerHTML = h;
  }
};
const casilla = (id, [n, v, s, f, m, z, l], i) => {
  // en vivo hasta los dos meses; después, un punto por mes cerrado. Siempre desde que se empezó, sin nada de antes
  const d = inicio(),
    med = enVivo(),
    solo = v => `<div class="fg"><div class="solo"><span>${n}</span><b>${v}</b></div></div>`,
    corto = ahora() - d <= 62;
  if (l && corto) {
    const g = serieViva(id, l),
      a = g(A);
    return a.length ? figura('k_' + i, n, { a, b: B ? g(B) : null, f, m, d0: d - 1e-6, br: B ? d : 1e9, cero: z, med }) : solo(v);
  }
  const m0 = Math.floor(mesConParte(Math.max(1, d))) - 1,
    c = W => s(W).filter(p => p[0] >= m0),
    a = s ? c(A) : [];
  return corto || a.length < 2
    ? solo(v)
    : figura('k_' + i, n, { a, b: B ? c(B) : null, f, m, d0: m0, br: B ? mesConParte(d) : 1e9, fecha: mesYAno, cero: z, med });
};
const lista = (l, f) => `<ul class="rows">${l.map(f).join('')}</ul>`,
  desplegable = (k, t, h, on) =>
    `<details data-o="${k}" name="det" ${on || interfaz.open.includes(k) ? 'open' : ''}><summary>${t}</summary>${h}</details>`;
const FICHA = {
  // partes que se actualizan solas
  kpi: id => {
    const { T } = tablero(id);
    return T.length
      ? `${B ? `<div class="leg">${leyenda()}</div>` : ''}${T.some(t => t[2] && !t[6]) && ahora() - inicio() <= 62 ? cierre() : ''}<div class="figs">${T.map((t, i) => casilla(id, t, i)).join('')}</div>`
      : '';
  },
  alac: id => alacena(id),
  entra: f => {
    const id = Interior.tiene(f) || f;
    return `<div class="acts arr"><button data-entra="${id}" class="pri">${Interior.casa === id ? 'Volver al mapa' : Interior.esEd(id) ? 'Ver por dentro' : 'Ver la casa por dentro'}</button></div>`;
  },
  sig: id => {
    const n = +id.slice(1),
      h = (persona(id) || {}).h;
    return `<div class="acts arr">${h ? `<button data-entra="${h}">${Interior.casa === h ? 'Volver al mapa' : 'Ver su casa por dentro'}</button>` : ''}<button data-sigue="${n}" aria-pressed="${Pueblo.sigue === n}">${Pueblo.sigue === n ? 'Dejar de seguir' : 'Seguir en el mapa'}</button></div>`;
  },
  dat: id => {
    const { K } = tablero(id);
    return K.length ? listaDeDatos(K) : '';
  },
  acc: id => htmlHacer(id),
  dijo: id => ultDic(id),
  quien: id => htmlQuien(id),
  gente: id => {
    const a = A.a[id],
      t = tipo(id),
      h = t === 'hogar',
      l = A.p.filter(p => (h ? p.h === id : p.job && Motor.place(p) === id));
    return l.length
      ? lista(
          l,
          p =>
            `<li><button class="lk" data-ir="p${p.id}">${h && !p.fijo ? `${p.n}, ${p.age}` : nombreCompleto(p)}</button><span class="r"><small class="mut">${p.pos}${h && p.job ? ', ' + dondeTrabaja(p) : ''}${estado(p) ? '. ' + estado(p) : ''}</small>${p.job && p.w ? ` <b>${montoEnPesos(p.w)}</b>` : ''}</span></li>`
        )
      : `<p class="mut">Nadie${a && a.shut ? ': cerró' : ''}.</p>`;
  },
  entro: id => `<div class="in">${barras(Object.entries(A.prev[id].in).sort((x, y) => y[1] - x[1]))}</div>`,
  salio: id => `<div class="out">${barras(Object.entries(A.prev[id].out).sort((x, y) => y[1] - x[1]))}</div>`,
  tx: id => {
    const l = [];
    for (let i = A.tx.length - 1; i >= 0 && l.length < 12; i--) {
      const t = A.tx[i];
      if (t.f === id || t.t === id) l.push(t);
    }
    return l.length
      ? lista(l, t => {
          const i = t.t === id,
            d = Array.isArray(t.det)
              ? t.det
                  .slice(0, 40)
                  .map(d => `${Motor.GOODS[d[0]].n} ${cifra(d[1], 1)}`)
                  .join(', ')
              : t.det || '';
          return `<li><span>${t.k}<br><small class="mut">${fechaCorta(t.d)}, ${i ? 'de' : 'a'} ${A.a[i ? t.f : t.t].n}${d ? '. ' + d : ''}</small></span><b class="${i ? 'pos' : 'neg'}">${i ? '+' : '−'}${montoEnPesos(t.x)}</b></li>`;
        })
      : '<p class="mut">Todavía no hizo ninguna.</p>';
  },
  conq: id => {
    const l = Pueblo.tratos(A, id === 'puerto' ? 'ext' : id);
    return l.length
      ? `<p class="mut">El mes pasado.</p>` +
          lista(l, g => {
            const i = g.t === id || (id === 'puerto' && g.t === 'ext'),
              o = i ? g.f : g.t,
              p = i ? g.a : g.b;
            return `<li><span><button class="lk" data-ir="${p}">${o === 'ext' ? 'El exterior' : A.a[o].n}</button><br><small class="mut">${g.l
              .slice(0, 3)
              .map(x => x.k)
              .join(', ')}</small></span><b class="${i ? 'pos' : 'neg'}">${i ? '+' : '−'}${montoEnPesos(g.x)}</b></li>`;
          })
      : '<p class="mut">El mes pasado no movió plata con nadie.</p>';
  },
  manda: id => jerarquia(id),
  hab: id => htmlOrden(id),
  sue: id => sueldoDe(persona(id)),
  sabe: id => saber(id),
  lazos: id => relaciones(id),
  tiene: id => {
    const f = Object.keys(A.own).filter(f => A.own[f][id] > 0.004),
      c = Motor.hogares(A).filter(h => h !== id && A.a[h].prop === id && A.a[h].lot !== 3),
      l = A.land.o.map((o, k) => (o === id ? k : -1)).filter(k => k >= 0);
    return f.length + c.length + l.length
      ? lista(
          [
            ...f.map(x => [x, `${cifra(A.own[x][id] * 100)}% de ${A.a[x].n}`]),
            ...c.map(x => [
              x,
              `${A.a[x].lot === 1 ? 'Terreno' : A.a[x].lot === 2 ? 'Casa de fin de semana' : 'La casa donde vive ' + A.a[x].n}`
            ]),
            ...l.map(k => ['lote' + k, 'Lote ' + (k + 1)])
          ],
          x => `<li><button class="lk" data-ir="${x[0]}">${x[1]}</button></li>`
        )
      : '<p class="mut">Ninguna empresa, casa ni tierra además de lo suyo.</p>';
  }
};
function saber(id) {
  // lo que cada uno alcanza a ver, que es con lo que decide
  const a = A.a[id],
    r = [],
    p = v => conSigno(v * 100, 1) + '%';
  if (a.k === 'hogar') {
    const g = Motor.GOODS.map((x, i) => [x.n, a.mem[i] / x.p - 1]).sort((x, y) => y[1] - x[1])[0];
    r.push(
      ['Inflación mensual que siente', p(a.piE)],
      ['La que mide el índice oficial', p(A.hist.at(-1).pi / 100)],
      ['Lo que más le subió', `${g[0]}, ${conSigno(g[1] * 100, 0)}%`],
      ['Su compra de siempre, a los precios que recuerda', montoEnPesos(Motor.canastaRecordada(a))]
    );
    for (const q of A.p)
      if (q.h === id && q.t === 'activo' && !q.job && q.rw) r.push([`${q.n} aceptaría un sueldo desde`, montoEnPesos(Math.max(q.rw, 0))]);
  } else {
    if (a.cost)
      r.push([
        'Cuánto subieron sus facturas',
        p(Motor.sum(a.cost) / Motor.sum(Motor.PRECIO_DE_PRODUCTOR.map(q => q * (id === 'super' ? 1.35 : 1))) - 1)
      ]);
    r.push(['Cuánto subieron los sueldos que paga', p(Motor.subaDeSueldos(A, id) - 1)]);
    if (a.util) r.push(['Uso de su capacidad', cifra(a.util * 100) + '%']);
    r.push(['Currículums que recibe por mes', cifra(a.cv || 0, 1)]);
    if (a.op) r.push([`Busca ${a.op === 1 ? 'una persona' : a.op + ' personas'}`, 'ofrece ' + montoEnPesos(Motor.HIRE[id][0] * a.of)]);
  }
  return listaDeDatos(r);
}
function parentesco(p, q) {
  // qué es q para p, por la edad y con quién vive; si no alcanza para saberlo, dice solo familia
  if (p.par === q.id) return 'Pareja';
  const f = Motor.mujer(q),
    pa = p.pa || [],
    qa = q.pa || [];
  if (pa.includes(q.id)) return f ? 'Madre' : 'Padre';
  if (qa.includes(p.id)) return f ? 'Hija' : 'Hijo';
  if (pa.some(i => qa.includes(i))) return f ? 'Hermana' : 'Hermano';
  if (p.h !== q.h) return 'Pariente';
  if (p.ap !== q.ap) return 'Familia';
  const [o, y] = p.age >= q.age ? [p, q] : [q, p],
    d = o.age - y.age,
    mayor = A.p.some(
      z => z.h === p.h && z !== o && z !== y && z.ap === o.ap && z.age - o.age >= 16 && z.age - y.age >= 16 && z.age - y.age < 48
    );
  if (y.par) return 'Familia';
  if (!o.par && (d < 16 || (mayor && d < 24))) return 'Hermano o hermana';
  if (d >= 48) return q === o ? 'Abuelo o abuela' : 'Nieto o nieta';
  return d >= 16 ? (q === o ? 'Padre o madre' : 'Hijo o hija') : 'Familia';
}
const PORQ = {
  pide: ['dice lo que piensa', 0],
  calla: ['habla poco', 0],
  cuida: ['cuida cada peso', 1],
  suelta: ['gasta sin pensarlo mucho', 1],
  atiende: ['se ocupa de los demás', 1],
  mira: ['mira primero por su casa', 1],
  caja: ['la empresa está cuidando la caja', 2],
  gana: ['la empresa viene ganando', 2],
  falta: ['falta gente que haga lo mismo', 2],
  sobra: ['sobra gente que hace lo mismo', 2]
};
function sueldoDe(p) {
  // cómo se arregla su sueldo; sale de Motor.trato
  if (!p.job || !p.w || p.job === 'igl') return '';
  const j = Motor.jefeDe(A, p);
  if (!j)
    return `<p class="mut">${A.a[p.job].k === 'empresa' && (Motor.parte(A, p) || A.pro.wk[p.job]) ? 'Es de quienes tienen la empresa: no responde a nadie más.' : 'No responde a nadie más en su trabajo.'}</p>`;
  const t = p.tr && p.tr.e === p.job ? p.tr : null,
    k = persona('p' + (t ? t.j : j.id)) || j;
  return `<p>Su sueldo, ${montoEnPesos(p.w)}, lo arregla con ${nombreCompleto(j)}.${t ? ` La última vez que lo hablaron fue el ${fechaCorta(t.d)}: recupera ${cifra(Math.max(0, Motor.reglaPara(A, 'par', p.job) + t.x))}% de lo que suben los precios.${t.q.length ? ` Pesó que ${enFila(t.q.map(q => (PORQ[q][1] === 2 ? PORQ[q][0] : `${PORQ[q][1] ? k.n : p.n} ${PORQ[q][0]}`)))}.` : ''}` : ''}</p>`;
}
const dirige = id =>
  A.a[id] ? Motor.jefe(A, id) : A.p.find(p => p.job === 'gob' && Motor.place(p) === id && /direct/i.test(p.pos)) || Motor.jefe(A, 'gob');
const filaP = (p, q) =>
  `<li><button class="lk" data-ir="p${p.id}">${nombreCompleto(p)}</button><span class="r"><small class="mut">${q}</small></span></li>`;
function jerarquia(id) {
  // de quién es, quién dirige y quién trabaja, con lo mismo que usa el motor
  const a = A.a[id],
    O = a && A.own[id],
    j = dirige(id),
    ow = O
      ? Object.entries(O)
          .filter(x => x[1] > 0.004)
          .sort((x, y) => y[1] - x[1])
      : [],
    fo = ([o, v]) => `<li><button class="lk" data-ir="${o}">${A.a[o].n}</button><b>${cifra(v * 100)}%</b></li>`,
    dir = ((a && a.dir) || []).map(([i], n) => [persona('p' + i), n]).filter(x => x[0]),
    l = A.p.filter(p => p.job && Motor.place(p) === id && p !== j).sort((x, y) => y.w - x.w),
    wk = a && (A.pro.wk[id] || (l.length && l.every(p => Motor.parte(A, p)) && ow.length > 2));
  return `${ow.length ? `<h3>${ow.length > 1 ? 'De quiénes es' : 'De quién es'}</h3><ul class="kv">${ow.slice(0, 5).map(fo).join('')}</ul>${ow.length > 5 ? desplegable('duen', `Ver ${ow.length - 5} más`, `<ul class="kv">${ow.slice(5).map(fo).join('')}</ul>`) : ''}` : ''}${j && !(a && a.shut) ? `<h3>Quién dirige</h3>${lista([j], p => filaP(p, p.job === id || Motor.place(p) === id ? p.pos : p.job ? `${p.pos}, ${dondeTrabaja(p)}` : 'De quienes tienen la empresa'))}` : ''}${
    dir.length > 1 || (dir.length && dir[0][0] !== j)
      ? desplegable(
          'direc',
          'El directorio',
          lista(dir, ([p, n]) => filaP(p, n ? 'Integrante' : 'Preside'))
        )
      : ''
  }<h3>${wk ? 'Socios' : 'Empleados'}</h3>${wk ? '<p class="mut">Trabajan y son dueños: nadie tiene jefe.</p>' : ''}${l.length ? lista(l, p => `<li><button class="lk" data-ir="p${p.id}">${nombreCompleto(p)}</button><span class="r"><small class="mut">${p.pos}${!wk && a && a.k === 'empresa' && Motor.parte(A, p) ? ', de la familia dueña' : ''}${estado(p) ? '. ' + estado(p) : ''}</small>${p.w ? ` <b>${montoEnPesos(p.w)}</b>` : ''}</span></li>`) : `<p class="mut">Nadie más${a && a.shut ? ': cerró' : ''}.</p>`}${
    a && (a.acta || []).length
      ? desplegable(
          'acta',
          'Lo que decidió el directorio',
          lista(a.acta.slice(0, 5), x => `<li><span>${x.t}</span><small class="mut">${fechaCorta(x.d)}</small></li>`)
        )
      : ''
  }`;
}
function relaciones(id) {
  // qué vínculo tiene cada uno con los demás; sale de Motor.links, igual que el grafo
  const T = Vinculos.TYPES,
    L = Motor.links(A),
    m = new Map(A.p.map(q => [q.id, q])),
    corta = (l, f) =>
      lista(l.slice(0, 8), f) + (l.length > 8 ? desplegable('rel' + l.length, `Ver ${l.length - 8} más`, lista(l.slice(8), f)) : '');
  if (tipo(id) === 'persona') {
    const p = persona(id),
      j = Motor.jefeDe(A, p),
      cargo = new Set(Motor.aCargoDe(A, p).map(q => q.id)),
      rango = o => (o === j ? 'Jefe o jefa' : cargo.has(o.id) ? 'A su cargo' : 'Compañero o compañera'),
      orden = x => {
        const o = m.get(x[0] === p.id ? x[1] : x[0]);
        return o === j ? 0 : cargo.has(o.id) ? 1 : 2;
      };
    return (
      Object.keys(T)
        .map(k => {
          let l = L.filter(x => x[2] === k && (x[0] === p.id || x[1] === p.id));
          if (k === 'tra') l.sort((x, y) => orden(x) - orden(y));
          if (k === 'soc') l = l.filter(x => orden(x) === 2);
          return l.length
            ? `<h3>${T[k]}</h3>${corta(l, x => {
                const o = m.get(x[0] === p.id ? x[1] : x[0]),
                  s = k === 'fam' ? parentesco(p, o) : k === 'tra' ? rango(o) : k === 'ami' || k === 'esc' ? '' : x[3];
                return `<li><button class="lk" data-ir="p${o.id}">${nombreCompleto(o)}</button>${s ? `<small class="mut r">${s}</small>` : ''}</li>`;
              })}`
            : '';
        })
        .join('') || '<p class="mut">No tiene vínculos con nadie del pueblo.</p>'
    );
  }
  const G = {};
  for (const [a, b, k] of L) {
    const x = m.get(a).h,
      y = m.get(b).h;
    if (x !== y && (x === id || y === id)) {
      const o = x === id ? y : x;
      (G[o] = G[o] || new Set()).add(k);
    }
  }
  const K = Object.keys(T),
    l = Object.keys(G)
      .filter(h => A.a[h])
      .sort(
        (a, b) => Math.min(...[...G[a]].map(k => K.indexOf(k))) - Math.min(...[...G[b]].map(k => K.indexOf(k))) || G[b].size - G[a].size
      );
  return l.length
    ? corta(
        l,
        h =>
          `<li><button class="lk" data-ir="${h}">${A.a[h].n}</button><small class="mut r">${K.filter(k => G[h].has(k))
            .map((k, i) => (i ? iniciaEnMinuscula(T[k]) : T[k]))
            .join(', ')}</small></li>`
      )
    : '<p class="mut">No tiene vínculos con otras casas.</p>';
}
function decideCon(id, reg) {
  // separa lo que decide el lugar de lo que le pone el Estado
  const est = id === 'gob' || id === 'bc',
    ley = est ? [] : reg.filter(([l]) => l.a === 'gob' || l.a === 'bc'),
    suyo = reg.filter(x => !ley.includes(x)),
    q = tipo(id) === 'hogar' ? 'esta casa' : 'este lugar';
  return `${criHtml(id)}${suyo.length ? `<p class="mut">${est ? 'Con estos números gobierna. Lo que muevas acá llega a todo el pueblo.' : `Con estos números decide ${q} todos los días. Tocá uno para ver qué significa. Si lo movés, cambia solo acá.`}</p>${porTema(suyo)}` : ''}${ley.length ? desplegable('leyes_' + (est ? '' : 'q'), 'Lo que le pone el Estado', `<p class="mut">${mayus(q)} no lo decide. Si lo movés acá, es una excepción para ${q}.</p>${ley.map(x => lever(...x)).join('')}`) : ''}`;
}
function fichaHtml(id) {
  if (faltaLugar(id)) return fichaDeLoQueNoHay(id);
  const t = tipo(id),
    a = A.a[id],
    p = t === 'persona' && persona(id),
    sub = p ? (p.fijo ? p.pos : `${p.age} años`) : t === 'hogar' ? `${a.np} ${a.np > 1 ? 'personas' : 'persona'}` : '',
    desc =
      DESC[p && p.fijo ? p.h : id] ||
      {
        terreno: 'Acá todavía no hay nada. Se puede construir.',
        finde: 'Se usa los fines de semana. El resto del tiempo está vacía.',
        obra: 'Se paga por mes, mientras avanza.',
        vacia: 'No vive nadie. Puede venir una familia de afuera o mudarse alguien del pueblo.',
        vaca: 'Parte del rodeo del pueblo: carne, leche y cuero.',
        lote: 'Una de las catorce partes en que se divide el campo.'
      }[t] ||
      '',
    ext = id === 'bc' && A.border !== 'pais' ? ' No está en el pueblo: depende de la Nación.' : '';
  const own = ['empresa', 'banco', 'hogar', 'gob', 'bc', 'iglesia', 'ext'].includes(t),
    ids =
      {
        calle: 'obp s_cho',
        inst: 'cie car s_ava s_dif',
        bolsa: 's_mom s_exp ied',
        esc: 'car s_apr',
        hosp: 'car s_enf s_trt',
        comi: 'car sob s_rob',
        puerto: 'aut ara ret tur wal wex',
        aero: 'aut ara ret tur wal wex',
        lote: (t === 'lote' || t === 'vaca') && rodeoDe(loteDe(id)) === 'estan' ? 'cam tie wal s_ret cli' : 'pro tie wal s_ret cli',
        plaza: 'mpc expe par cli s_cgo s_caj lle env s_nac s_mor'
      }[t === 'vaca' ? 'lote' : t] || '',
    reg = own
      ? suyas(id)
      : ids
          .split(' ')
          .filter(Boolean)
          .map(k => [REGLA_POR_ID[k]]);
  const viva = !(a && a.shut),
    ir = [
      ...ACTS(id)
        .filter(a => a.ir)
        .map(a => ['p', a.ir, a.l]),
      t === 'empresa' && id === 'super' && ['p', 'gond', 'Ver la góndola'],
      A.lib[id] && ['conta', id, 'Ver sus libros y costos'],
      t === 'bolsa' && ['p', 'bolsa', 'Ver precios y operaciones'],
      t === 'inst' && ['p', 'cie', 'Ver los avances'],
      id === 'igl' && ['p', 'comunidad', 'Comparar la comunidad con el resto'],
      (t === 'banco' || id === 'gob') && ['p', 'cap', 'Capitales, deuda y tierras'],
      ...(t === 'plaza'
        ? [
            ['gente', 'Personas y casas'],
            ['dos', 'Dos mundos'],
            ['prop', 'Propiedad'],
            ['evol', 'Evolución'],
            ['exps', 'Experimentos'],
            ['oficios', 'Oficios y sueldos'],
            ['gond', 'Góndola'],
            ['balanza', 'Balanza comercial']
          ].map(x => ['p', ...x])
        : [])
    ].filter(Boolean),
    sec = (n, ...h) => (h.some(Boolean) ? `<section data-t="${n}">${h.join('')}</section>` : '');
  return (
    `<div class="cab"><div><p class="mut">${QUE[t] || ''}${sub ? ', ' + sub : ''}</p><h2>${NAME(id)}</h2></div><button data-cerrar aria-label="Cerrar">✕</button></div>` +
    sec(
      'Resumen',
      `${desc ? `<p class="mut">${desc}${ext}</p>` : ''}${t === 'persona' ? huecoVivo('sig') : ''}${t !== 'persona' && Interior.tiene(id) ? huecoVivo('entra') : ''}${huecoVivo('dijo')}${huecoVivo('kpi')}${huecoVivo('dat')}${ir.length ? `<div class="acts arr">${ir.map(([k, v, n]) => `<button data-${k}="${v}">${n}</button>`).join('')}</div>` : ''}`
    ) +
    sec('Cómo es', t === 'persona' ? huecoVivo('quien') : '') +
    sec('Hablarle', oyente(id) ? huecoVivo('hab') : '') +
    sec('Qué hacer', huecoVivo('acc')) +
    sec('Despensa', t === 'hogar' ? huecoVivo('alac') : '') +
    sec(
      'Relaciones',
      t === 'hogar'
        ? `<h3>Quiénes viven acá</h3>${huecoVivo('gente')}<h3>Con otras casas</h3>${huecoVivo('lazos')}`
        : t === 'persona'
          ? `${huecoVivo('sue')}${huecoVivo('lazos')}<div class="act"><button data-nodo="${p.id}">Ver el grafo</button></div>`
          : ['empresa', 'banco', 'gob', 'bc', 'iglesia', 'esc', 'hosp', 'comi', 'censo', 'inst'].includes(t)
            ? huecoVivo('manda')
            : '',
      own ? `<h3>Con quién movió más plata</h3>${huecoVivo('conq')}` : ''
    ) +
    sec(
      'Cuentas',
      own
        ? desplegable('entro', 'Entró el mes pasado', huecoVivo('entro')) +
            desplegable('salio', 'Salió el mes pasado', huecoVivo('salio')) +
            desplegable('tx', 'Últimas transacciones', huecoVivo('tx')) +
            (t === 'hogar' ? desplegable('tiene', 'Empresas, casas y tierra que tiene', huecoVivo('tiene')) : '') +
            (['hogar', 'empresa', 'banco'].includes(t) && viva
              ? desplegable('sabe', 'Lo que sabe y con qué decide', huecoVivo('sabe'))
              : '')
        : ''
    ) +
    (own
      ? sec('Cómo decide', reg.length ? decideCon(id, reg) : '')
      : sec(
          'Qué influye',
          reg.length ? `<p class="mut">Estos números cambian lo que pasa acá. Tocá uno para ver qué hace y moverlo.</p>${porTema(reg)}` : ''
        ))
  );
}
let dibujado = '';
function render(arriba) {
  // dibuja la ficha entera: un lugar del mapa o un panel
  const f = $('ficha'),
    P = interfaz.panel && PANEL[interfaz.panel],
    on = (!interfaz.ini || interfaz.panel === 'partida') && !!(P || interfaz.sel);
  document.body.classList.toggle('conf', on);
  document.body.classList.toggle('ancha', !!(P && P.w));
  f.hidden = !on;
  $('red').hidden = interfaz.panel !== 'red';
  document.querySelectorAll('[data-p]').forEach(b => {
    if (b.closest('header, #nav')) b.setAttribute('aria-pressed', b.dataset.p === interfaz.panel);
  });
  const chico = innerWidth < 760,
    w = on ? f.offsetWidth : 0;
  Pueblo.inset = chico ? [0, on ? f.offsetHeight : 0] : [w, 0];
  document.documentElement.style.setProperty('--fw', (chico ? 0 : w) + 'px');
  if (!on) {
    escribeSiCambia(f, '');
    refresh();
    return;
  }
  dibujado = (interfaz.panel || '') + '|' + interfaz.sel;
  const y = arriba ? 0 : f.scrollTop;
  f._h = null;
  f.innerHTML = P
    ? `<div class="cab"><h2>${P.t}</h2><button data-cerrar aria-label="Cerrar">✕</button></div>${P.html()}`
    : fichaHtml(interfaz.sel);
  enSolapas(f, P ? interfaz.panel : tipo(interfaz.sel), P && PEST[interfaz.panel]);
  f.querySelectorAll('details[data-o]').forEach(d => {
    if (interfaz.open.includes(d.dataset.o)) d.open = true;
  });
  refresh();
  if (P && P.listo) P.listo();
  f.scrollTop = y;
}
function partes() {
  // solo lo que está a la vista y cambió, sin tocar lo que tenga el foco
  const P = interfaz.panel && PANEL[interfaz.panel],
    f = $('ficha');
  f.querySelectorAll('[data-d]').forEach(e => {
    const o = e.closest('details');
    if ((o && !o.open) || e.closest('section[hidden]')) return;
    if (e._h !== undefined && e.contains(document.activeElement) && document.activeElement !== e && e.dataset.d !== 'kpi') return;
    const h = P ? P.din[e.dataset.d]() : FICHA[e.dataset.d](interfaz.sel);
    if (graficoApuntado && e.querySelector(`[data-k="${graficoApuntado.key}"]`)) return;
    escribeSiCambia(e, h);
  });
  ponerReglas();
  llenaIA();
}
function refresh() {
  if (interfaz.sel && !interfaz.panel && !tipo(interfaz.sel)) {
    interfaz.sel = null;
  }
  if (interfaz.sel && /^p\d/.test(interfaz.sel) && !persona(interfaz.sel)) {
    interfaz.sel = null;
    if (!interfaz.panel) {
      aviso('Esa persona ya no está en el pueblo.');
      render();
      return;
    }
  }
  if (!$('ficha').hidden) partes();
  bandeja();
  const c = Motor.calW(A, A.day),
    fi = Motor.fiestaDe(A.day)
      .map(k => Motor.FIESTAS[k].n)
      .filter(n => n !== c.fer);
  escribeSiCambia(
    $('fecha'),
    `${fechaCompleta(A.day).replace(/^\S+ /, '')}<small>${[interfaz.play || reloj < 24 ? `${Math.floor(Pueblo.hora)}:${String(Math.floor((Pueblo.hora % 1) * 6) * 10).padStart(2, '0')}` : '', Motor.DIA[c.wd] + (c.fer ? ', feriado: ' + c.fer : '') + (fi.length ? ', ' + fi.join(' y ') : ''), c.rec && iniciaEnMinuscula(c.rec)].filter(Boolean).join(', ')}</small>`
  );
  const R = Object.values(A.runs || {});
  $('alerta').hidden = !R.length;
  escribeSiCambia(
    $('alerta'),
    R.map(
      r =>
        `<button data-ir="${r.k === 'banco' ? r.b : r.k === 'dolar' ? 'bc' : r.k === 'super' ? 'super' : 'plaza'}"><b>${Motor.CROWD[r.k][0]}</b> ${Object.keys(r.l).length} de ${r.tot} hogares${Motor.BANKS.some(b => A.a[b].seco) && r.k === 'banco' ? '. No quedan billetes' : ''}</button>`
    ).join('')
  );
}
let quita = 0;
function aviso(t, s = 5) {
  const e = $('aviso');
  e.textContent = t;
  e.hidden = false;
  clearTimeout(quita);
  quita = setTimeout(() => {
    e.hidden = true;
  }, s * 1000);
}

// ───── elegir y actuar ─────
function sigueA(n) {
  Pueblo.sigue = n;
  acompana.v = 'afuera';
  if (interfaz.modo === 'libre' && !interfaz.play) playing(true);
} // la cámara se pone detrás de esa persona y va con ella, también adentro
function abrir(id, act) {
  // un lugar, una persona, un lote, una vaca
  if (!id || !tipo(id)) {
    interfaz.sel = null;
    interfaz.panel = null;
    Pueblo.sel = null;
    render();
    return;
  }
  if (id === 'ext') id = 'puerto';
  interfaz.sel = id;
  interfaz.panel = null;
  if (act) {
    interfaz.tb[tipo(id)] = 'Qué hacer';
    if (act !== true) pedidosEscritos[id] = { txt: act };
  }
  Pueblo.sel = id;
  if (/^p\d/.test(id)) {
    interfaz.per = +id.slice(1);
    if (!interfaz.ini) sigueA(interfaz.per);
  }
  render(true);
  Pueblo.look(id);
}
function entrar(id) {
  if (!Interior.entrar(id)) return false;
  if (interfaz.modo === 'libre' && !interfaz.play) playing(true);
  return true;
}
function enCasa(id) {
  // al entrar o salir de una casa
  const p = $('puerta');
  p.hidden = !id;
  Pueblo.oculto = !!id;
  $('tip').hidden = true;
  document.body.classList.toggle('dentro', !!id);
  if (id) {
    p.firstElementChild.textContent = NAME(id);
    p.children[1].textContent = '';
  }
}
function acompana() {
  // si se sigue a alguien, se entra con esa persona a donde vaya y se sale con ella
  const h = Interior.casa;
  if (h) {
    const ed = Interior.esEd(h),
      l = ed ? Pueblo.en(h) : Pueblo.dentro(h),
      n = l.length,
      tr = ed ? l.filter(p => p.job && Motor.place(p) === h).length : 0,
      t = n
        ? `${n === 1 ? 'Hay una persona' : `Hay ${n} personas`}${ed ? (tr && tr < n ? `, ${tr} trabajando` : tr ? (n === 1 ? ', trabajando' : ', todas trabajando') : '') : ' en casa'}`
        : 'Ahora no hay nadie',
      e = $('puerta').children[1];
    if (interfaz.ini) {
      e.textContent = 'En adoración al Santísimo';
      return;
    }
    if (e.textContent !== t) e.textContent = t;
  }
  const s = Pueblo.sigue || (h && acompana.s);
  if (!s) {
    acompana.s = null;
    return;
  }
  const q = Pueblo.que(s),
    p = q && A.p.find(p => p.id === s);
  if (!p || q.away) {
    acompana.s = null;
    return;
  }
  const en = !q.to && Interior.tiene(q.at) ? q.at : '';
  if (en && h !== en && acompana.v !== en) {
    acompana.s = s;
    Interior.entrar(en);
    Pueblo.sigue = s;
    render();
  } else if (!en && h && acompana.s === s) {
    Interior.salir();
    Pueblo.sigue = s;
    render();
  }
  acompana.v = en || 'afuera';
}
function panel(k) {
  if (k === 'exps' && interfaz.modo !== 'exp') {
    modo('exp');
    return;
  }
  if (k === 'exps' && interfaz.panel !== k && interfaz.x.paso === 'ver') interfaz.x.paso = 'armar';
  interfaz.panel = interfaz.panel === k ? null : k;
  if (k === 'red') interfaz.gt = 'g';
  else if (k === 'gente' && interfaz.gt === 'g') interfaz.gt = 'p';
  render(true);
  if (interfaz.panel) $('ficha').focus({ preventScroll: true });
}

// ───── menú sobre el mapa ─────
let menuDe = null;
function menu(id, x, y) {
  const m = $('menu');
  if (interfaz.ini || !id || !tipo(id)) {
    cierra();
    return;
  }
  menuDe = id;
  Pueblo.sel = id;
  menuDib();
  m.hidden = false;
  const W = $('mapa');
  m.style.left = Math.max(6, Math.min(x, W.clientWidth - m.offsetWidth - 6)) + 'px';
  m.style.top = Math.max(6, Math.min(y, W.clientHeight - m.offsetHeight - 6)) + 'px';
  m.querySelector('button').focus({ preventScroll: true });
  $('tip').hidden = true;
}
function menuDib() {
  // mirar, entrar o escribir qué se quiere que pase
  const id = menuDe,
    casa = Interior.tiene(id);
  $('menu').innerHTML =
    `<p>${NAME(id)}</p>${casa ? `<button role="menuitem" data-entra="${casa}">Ver por dentro</button>` : ''}<button role="menuitem" data-m="">Ver su ficha</button><button role="menuitem" data-m="haz">Escribir qué hacer</button>`;
}
function cierra(foco) {
  if ($('menu').hidden) return;
  $('menu').hidden = true;
  menuDe = null;
  Pueblo.sel = interfaz.sel;
  if (foco) $('c3').focus();
}
function tip(id, x, y, w) {
  // qué hay debajo del mouse
  const t = $('tip');
  if (!id || !$('menu').hidden || !tipo(id)) {
    t.hidden = true;
    return;
  }
  const k = tipo(id),
    a = A.a[id];
  let s = '';
  if (interfaz.ini) s = 'Tocá para entrar';
  else if (k === 'auto') s = `${dueAuto(id)}`;
  else if (k === 'persona') {
    const p = persona(id);
    s = p.job ? `${p.pos}, ${dondeTrabaja(p)}. ${p.job === 'igl' ? 'No cobra sueldo' : `Gana ${montoEnPesos(p.w)}`}` : p.pos;
  } else if (k === 'lote')
    s = `${faltaLugar(rodeoDe(loteDe(id))) ? 'No lo trabaja nadie' : `Lo trabaja la ${rodeoDe(loteDe(id)) === 'estan' ? 'estancia' : 'cooperativa'}`}. La tierra es ${A.land.o[loteDe(id)] === 'gob' ? 'del Estado' : 'de ' + A.a[A.land.o[loteDe(id)]].n}`;
  else if (k === 'hogar') s = `${a.np} ${a.np > 1 ? 'personas' : 'persona'}. Ingreso: ${montoEnPesos(a.y)} por mes`;
  else if (k === 'empresa') s = `Trabajan ${Motor.empleadosDe(A, id).length}. Resultado del mes: ${montoEnPesos(a.prof)}`;
  else if (k === 'vaca') s = `Vale ${montoEnPesos(Motor.headPrice(A))}`;
  else {
    const n = A.p.filter(p => p.job && Motor.place(p) === id).length;
    s = n ? `Trabajan ${n}` : QUE[k] || '';
  }
  t.innerHTML = `<b>${NAME(id)}${k === 'persona' && !persona(id).fijo ? ', ' + persona(id).age : ''}</b>${s}${interfaz.ini ? '' : '<small>Tocá para ver su tablero. Clic derecho para hacer algo.</small>'}`;
  t.hidden = false;
  t.style.left = Math.max(6, Math.min(w - t.offsetWidth - 6, x + 14)) + 'px';
  t.style.top = (y > 110 ? y - t.offsetHeight - 12 : y + 20) + 'px';
}

// ───── confirmación dentro de la ficha ─────
let onYes = null;
function noAsk() {
  document.querySelectorAll('.ask').forEach(e => e.remove());
  onYes = null;
}
function ask(from, text, yes, fn) {
  noAsk();
  onYes = fn;
  const e = document.createElement('div');
  e.className = 'ask';
  e.setAttribute('role', 'alertdialog');
  e.setAttribute('aria-label', yes);
  e.innerHTML = `<p>${text}</p><div class="act"><button class="pri" data-yes>${yes}</button><button data-no>Cancelar</button></div>`;
  from.after(e);
  e.querySelector('[data-no]').focus();
  e.scrollIntoView({ block: 'nearest' });
}

// ───── interacción ─────
// ───── un lugar que este pueblo no tiene ─────
const NO_HAY = 'En este pueblo no hay.';
const ES_DEL_ESTADO = ['escuela', 'hospital', 'comisaria', 'instituto'];

function faltaLugar(id) {
  if (typeof id !== 'string') return false;
  return Boolean((A.a[id] && A.a[id].nunca) || Motor.sinLugar(A, id));
}

function hayEnBarrio(id) {
  // aunque falte el del centro, puede haber un negocio de barrio de ese rubro
  if (!A.a[id]) return false;
  return Motor.delRubro(A, Motor.rubro(id)).some(negocio => negocio !== id && !A.a[negocio].shut);
}

function sinEseLugar(id) {
  // lo que dice la ficha de un lugar que no hay; '' si el lugar está
  if (!faltaLugar(id)) return '';
  if (hayEnBarrio(id)) return 'En el centro de este pueblo no hay, pero hay en los barrios.';
  const papel = Motor.papelDe(id);
  if (papel === 'inmobiliaria') return `${NO_HAY} Nadie alquila: cada familia es dueña de su casa y las vacías quedan para el Estado.`;
  if (Motor.TRAE.has(papel))
    return `${NO_HAY} Lo que vendería se trae de afuera, en dólares y con flete, y entra solo lo que se puede pagar.`;
  if (ES_DEL_ESTADO.includes(papel)) return `${NO_HAY} El Estado no toma a nadie para eso.`;
  return `${NO_HAY} Ese servicio no se consigue, y la plata queda en manos de quien iba a gastarla.`;
}

function fichaDeLoQueNoHay(id) {
  // sin números, ni a quién hablarle, ni nada que hacer
  const cerrar = '<button data-cerrar aria-label="Cerrar">✕</button>';
  const cabecera = `<div class="cab"><div><p class="mut">${QUE[tipo(id)] || ''}</p><h2>${NAME(id)}</h2></div>${cerrar}</div>`;
  return `${cabecera}<section data-t="Resumen"><p class="mut">${sinEseLugar(id)}</p></section>`;
}
const nombres = () => {
  const l = [
    ['plaza', 'Todo el pueblo'],
    ['calle', 'Las calles'],
    ...Object.keys(Pueblo.LABEL)
      .filter(k => tipo(k) && k !== 'plaza' && k !== 'ext')
      .map(k => [k, Pueblo.LABEL[k]]),
    ...Motor.hogaresHabitados(A).map(h => [h, A.a[h].n]),
    ...A.p.map(p => ['p' + p.id, p.fijo ? nombreCompleto(p) : `${nombreCompleto(p)}, ${p.age}`]),
    ...Motor.PLOTS.map((e, i) => ['lote' + i, `Lote ${i + 1}, ${Pueblo.lotUse(i)}`])
  ];
  return l;
};
$('q').onfocus = () => {
  $('ql').innerHTML = nombres()
    .map(([, n]) => `<option value="${n}">`)
    .join('');
};
$('q').onchange = e => {
  const v = e.target.value.trim().toLowerCase();
  if (!v) return;
  const l = nombres(),
    x = l.find(n => n[1].toLowerCase() === v) || l.find(n => n[1].toLowerCase().includes(v));
  if (x) {
    cajon(false);
    abrir(x[0]);
    e.target.value = '';
    $('ficha').focus({ preventScroll: true });
  } else aviso('No encontré a nadie con ese nombre.');
};
$('ficha').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'iapro') {
    interfaz.x.txt = t.value;
    const b = $('ficha').querySelector('[data-xgo]');
    if (b) b.disabled = !listoX() || t.value.trim() !== interfaz.x.lee.txt;
    return;
  }
  if (t.id === 'ialey') {
    estadoIA.txt = t.value;
    return;
  }
  if (t.id === 'iaord') {
    estadoIA.ord[interfaz.sel] = t.value;
    return;
  }
  if (t.id === 'iahaz') {
    pedidosEscritos[interfaz.sel] = { ...pedidosEscritos[interfaz.sel], txt: t.value };
    return;
  }
  if (t.id === 'gf') {
    interfaz.gf = t.value;
    partes();
    return;
  }
  if (!t.dataset.l) return;
  const l = REGLA_POR_ID[t.dataset.l],
    box = t.closest('.lev'),
    s = box.querySelector('[data-sc]'),
    w = t.dataset.w || (s && s.value) || '',
    v = l.u === 'on' ? +t.checked : +t.value;
  cambio(`${l.l}: ${val(l, v)}${w ? ', ' + NAME(w) : ''}`, w && A.a[w] ? w : A.a[l.a] ? l.a : interfaz.sel || 'plaza', l.id + w, () => {
    Motor.setRule(A, l.id, v, w);
  });
  box.querySelector('output').textContent = val(l, v);
  box.classList.toggle('mod', v !== base(l.id));
  ponerReglas();
});
$('ficha').addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.aj) {
    const k = t.dataset.aj,
      n = k[0] === 'g' && !isNaN(k.slice(1)) ? Motor.GOODS[+k.slice(1)].n : NAME(k),
      v = +t.value;
    cambio(`${n} ajusta por ${v ? (v === 50 ? 'precio y cantidad' : 'precio') : 'cantidad'}`, A.a[k] ? k : 'super', 'aj' + k, () => {
      Motor.setAdj(A, k, v);
    });
    t.blur();
    partes();
  } else if (t.dataset.sc) ponerReglas();
  else if (t.id === 'al') targets();
  else if (t.id === 'lt') bill();
  else if (t.id === 'lg') bill(1);
  else if (t.id === 'rq') {
    interfaz.per = +t.value || null;
    partes();
  } else if (t.dataset.ui) {
    const k = t.dataset.ui;
    interfaz[k] = t.value;
    if (k === 'dq') interfaz.dm = '';
    if (k === 'dt') interfaz.dv = '';
    t.blur();
    if (k === 'emp') render(true);
    else partes();
  } else if (t.id === 'cs') {
    interfaz.sort = t.value;
    partes();
  }
});
$('ficha').addEventListener(
  'toggle',
  e => {
    const k = e.target.dataset && e.target.dataset.o;
    if (!k) return;
    interfaz.open = interfaz.open.filter(x => x !== k).concat(e.target.open ? [k] : []);
    if (e.target.open) partes();
  },
  true
);
$('ficha').addEventListener('submit', e => {
  e.preventDefault();
  if ('cxTope' in e.target.dataset) {
    tocaCX('tope:' + e.target.querySelector('input').value).catch(() => aviso('El servidor del juego no contestó.'));
    return;
  }
  if (e.target.dataset.ia) {
    mandaIA(e.target);
    return;
  }
  if (e.target.dataset.quien) {
    guardaQuien(e.target);
    return;
  }
  if (e.target.dataset.cultura) {
    guardaCultura(e.target);
    return;
  }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!e.target.closest('#menu')) cierra();
  if (!e.target.closest('#nav, #masb') || (b && b.closest('#nav') && b.dataset.do !== 'nuevo')) cajon(false);
  if (!b) return;
  const d = b.dataset;
  if (tocaP(d) || tocaRepe(d) || tocaX(d, b) || tocaMundo(d)) return;
  if ('m' in d && b.closest('#menu')) {
    const id = menuDe;
    cierra();
    abrir(id, d.m ? true : null);
    if (d.m && $('iahaz')) $('iahaz').focus({ preventScroll: true });
  } else if ('yes' in d) {
    const f = onYes;
    noAsk();
    f();
    render(true);
  } else if ('no' in d) noAsk();
  else if ('cerrar' in d) {
    if (interfaz.panel && interfaz.sel && interfaz.panel !== 'canasta') {
      interfaz.panel = null;
      render(true);
    } else abrir(null);
    $('c3').focus({ preventScroll: true });
  } else if (d.hz) tocaHacer(d.hz);
  else if (d.abre) abrir(d.abre, d.act);
  else if (d.ir) abrir(d.ir);
  else if (d.modo) modo(d.modo);
  else if (d.p) panel(d.p);
  else if (d.vs) contra(d.vs);
  else if (d.rel) {
    interfaz.rel = interfaz.rel.includes(d.rel) ? interfaz.rel.filter(x => x !== d.rel) : [...interfaz.rel, d.rel];
    b.blur();
    partes();
    const n = document.querySelector(`[data-rel="${d.rel}"]`);
    if (n) n.focus();
  } else if ('nodo' in d) {
    interfaz.per = +d.nodo || null;
    interfaz.panel = 'red';
    render(true);
  } else if (d.entra) {
    cierra();
    if (Interior.casa === d.entra) Interior.salir();
    else entrar(d.entra);
    render();
  } else if ('sale' in d) {
    Interior.salir();
    render();
  } else if (d.sigue) {
    const n = +d.sigue;
    if (Pueblo.sigue === n) Pueblo.sigue = null;
    else sigueA(n);
    b.blur();
    partes();
    const z = $('ficha').querySelector('[data-sigue]');
    if (z) z.focus({ preventScroll: true });
  } else if (d.tb) {
    const i = d.tb.indexOf(':');
    interfaz.tb[d.tb.slice(0, i)] = d.tb.slice(i + 1);
    render(true);
    const n = $('ficha').querySelector('.tabs [aria-pressed=true]');
    if (n) n.focus({ preventScroll: true });
  } else if (d.set) {
    const [k, v] = d.set.split(':');
    interfaz[k] = v;
    if (k === 'gt') {
      interfaz.gf = '';
      interfaz.panel = v === 'g' ? 'red' : 'gente';
    }
    if (k === 'cu') {
      b.blur();
      partes();
    } else render(k !== 'ct');
    const n = $('ficha').querySelector(`[data-set="${d.set}"]`);
    if (n) n.focus({ preventScroll: true });
  } else if (d.ajt) {
    const [k, v] = d.ajt.split(':');
    cambio(
      `${k === 'g' ? 'Productos' : 'Servicios'}: ajustan por ${+v ? (+v === 50 ? 'precio y cantidad' : 'precio') : 'cantidad'}`,
      'super',
      'ajt' + k,
      () => {
        for (const x of k === 'g' ? Motor.AJUSTES_POSIBLES.goods().map(g => g[0]) : Motor.AJUSTES_POSIBLES.serv()) Motor.setAdj(A, x, +v);
      }
    );
    aviso('Listo.');
    b.blur();
    partes();
  } else if (d.dm) {
    interfaz.dm = d.dm;
    b.blur();
    partes();
    const n = $('ficha').querySelector(`[data-dm="${d.dm}"]`);
    if (n) n.focus({ preventScroll: true });
  } else if (d.dq) {
    interfaz.dq = d.dq;
    interfaz.dm = interfaz.dv;
    interfaz.panel = 'dos';
    render(true);
  } else if (d.conta) {
    interfaz.emp = d.conta;
    interfaz.panel = null;
    panel('conta');
  } else if (d.reg) {
    if (d.reg === A.pro.reg) {
      aviso('Ya es la regla de hoy.');
      return;
    }
    const pc = +$('ppc').value,
      ho = $('pho').value,
      r = cambio('Propiedad: ' + iniciaEnMinuscula(Motor.REG[d.reg][0]), 'plaza', 'reg', () => Motor.regime(A, d.reg, pc, ho));
    aviso(r === false ? 'Ahora no se puede.' : r);
    render();
  } else if (d.del) {
    cambio(`${REGLA_POR_ID[d.del].l}: ${NAME(d.w)} vuelve a la regla general`, A.a[d.w] ? d.w : 'plaza', d.del + d.w, () => {
      Motor.setRule(A, d.del, null, d.w);
    });
    b.blur();
    ponerReglas();
  } else if (d.law) {
    const n = d.law === 'new',
      t = n ? $('lt').value : 'rule',
      g = n ? (isNaN(+$('lg').value) ? $('lg').value : +$('lg').value) : d.law,
      r = cambio('Ley nueva', typeof g === 'number' ? 'super' : 'gob', 'ley' + t + g, () => {
        const l = Motor.pass(A, t, g, n ? +$('lv').value / (t === 'open' ? 1 : Motor.PESO) : 1);
        if (!l) return false;
      });
    if (r === false) aviso('No se puede: revisá el valor. El máximo no puede quedar por debajo del mínimo.');
    else {
      const t2 = 'Ley: ' + Motor.lawName(A.laws.at(-1));
      separados.antes.n = A.marks.at(-1).t = t2;
      aviso(r);
    }
    b.blur();
    partes();
    bandeja();
  } else if (d.cx) {
    tocaCX(d.cx).catch(() => aviso('El servidor del juego no contestó.'));
  } else if (d.cada) {
    interfaz.cada = +d.cada;
    render();
  } else if (d.iax) tocaIA(d);
  else if (d.rep) {
    const l = A.laws.find(l => l.id === +d.rep);
    if (l) aviso(cambio('Derogada: ' + Motor.lawName(l), 'gob', 'der' + l.id, () => Motor.repeal(A, l.id)));
    b.blur();
    partes();
  } else if (d.com) {
    aviso(
      cambio(
        { todos: 'Todos en la comunidad', algunos: 'La comunidad del comienzo', nadie: 'Nadie en la comunidad' }[d.com],
        'igl',
        'com',
        () => {
          Motor.community(A, d.com);
        }
      )
    );
    partes();
  } else if (d.of) {
    const t = $('ot').value,
      n = Math.max(1, Math.min(20, +$('on').value || 1)),
      r = cambio(
        d.of === 'llega' ? `Llegan ${n}: ${iniciaEnMinuscula(t)}` : `Faltan ${n}: ${iniciaEnMinuscula(t)}`,
        'plaza',
        'of' + t,
        () => (d.of === 'llega' ? Motor.workers(A, t, n) : Motor.wanted(A, t, n))
      );
    aviso(r === false ? 'Ese oficio es solo del Estado.' : r);
    partes();
  } else if (d.can) {
    const p = persona(interfaz.sel);
    if (!p) return;
    const i = +d.can;
    cambio(`Canasta de ${nombreCompleto(p)}`, interfaz.sel, 'can' + interfaz.sel, () => {
      if (d.can === 'todo') {
        delete p.can;
        Motor.setBasket(A, p, 0, null);
      } else Motor.setBasket(A, p, i, Math.max(0, Math.min(5, (p.can && p.can[i] !== undefined ? p.can[i] : 1) + 0.25 * +d.x)));
    });
    const e2 = $('ficha').querySelector('[data-d="l"]');
    escribeSiCambia(e2, PANEL.canasta.din.l());
    const n = e2.querySelector(`[data-can="${d.can}"][data-x="${d.x}"]`);
    if (n) n.focus({ preventScroll: true });
  } else if (d.au) {
    A.auto.splice(+d.au, 1);
    b.blur();
    partes();
  } else if (d.do === 'base') {
    cambio('Vuelta a las reglas iniciales', 'plaza', 'base', baseRules);
    aviso('Volvieron las reglas iniciales.');
    render();
  } else if (d.do === 'nuevo')
    ask(b, 'Empieza otro pueblo, en el día de hoy. Los experimentos quedan guardados.', 'Empezar de nuevo', () => reset());
  else if (d.do === 'auto') {
    const n = IND.find(x => x[0] === $('ai').value),
      l = REGLA_POR_ID[$('al').value],
      v = +$('av').value,
      x = +$('ax').value;
    if (!isFinite(v) || !isFinite(x)) return;
    A.auto.push({ i: n[0], c: $('ac').value, v: v / (n[2] ? n[2]() : 1), l: l.id, o: $('ao').value, x: x / escala(l), a: $('aa').value });
    b.blur();
    partes();
  } else if (d.do === 'csv') {
    const K = Object.keys(A.hist.at(-1)).filter(k => typeof A.hist.at(-1)[k] === 'number'),
      r = (n, h) => h.map(q => [n, ...K.map(k => q[k])].join(','));
    navigator.clipboard
      .writeText([['pueblo', ...K].join(','), ...r('mio', A.hist), ...(B ? r('sin_el_cambio', B.hist) : [])].join('\n'))
      .then(
        () => aviso('Copiado.'),
        () => aviso('El navegador no dejó copiar.')
      );
  } else if (d.mas) adelantar(+d.mas);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!$('menu').hidden) cierra(true);
    else if (!$('nav').hidden) {
      cajon(false);
      $('masb').focus();
    } else if (!$('ficha').hidden) $('ficha').querySelector('[data-cerrar]').click();
  }
  const m = e.target.closest && e.target.closest('#menu, #nav'),
    k = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (m && k) {
    e.preventDefault();
    const l = [...m.querySelectorAll('button')];
    l[(l.indexOf(document.activeElement) + k + l.length) % l.length].focus();
  }
});
const cajon = on => {
  $('nav').hidden = !on;
  $('masb').setAttribute('aria-expanded', on);
};
$('masb').onclick = () => {
  const on = $('nav').hidden;
  cajon(on);
  if (on && innerWidth > 760) $('q').focus();
};
if (document.fullscreenEnabled) {
  $('full').hidden = false;
  $('full').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => aviso('Acá el navegador no deja usar la pantalla completa.'));
  };
  document.addEventListener('fullscreenchange', () => {
    $('full').textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
  });
}
$('play').onclick = () => playing(!interfaz.play);
$('entraigl').onclick = () => entrar('igl');
$('comenzar').onclick = () => eligeP();
$('trx').onclick = () => {
  interfaz.tray = false;
  bandeja();
};
$('zi').onclick = () => Pueblo.setZoom(1.4);
$('zo').onclick = () => Pueblo.setZoom(1 / 1.4);
$('zt').onclick = Pueblo.whole;

const dark = matchMedia('(prefers-color-scheme: dark)'),
  calm = matchMedia('(prefers-reduced-motion: reduce)');
const theme = () => {} /* en el mapa manda el reloj del pueblo, no el modo oscuro del navegador */,
  motion = () => {
    Pueblo.still = calm.matches;
  };
new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
dark.addEventListener('change', theme);
calm.addEventListener('change', motion);
let ajusta = 0;
addEventListener('resize', () => {
  clearTimeout(ajusta);
  ajusta = setTimeout(render, 150);
});

function start() {
  const si3 = puede3();
  if (si3) telar();
  reset();
  traeEX();
  alInicio();
  theme();
  motion();
  Pueblo.world = A;
  Interior.world = A;
  Pueblo.init({
    pick: id => {
      const m = !$('menu').hidden;
      cierra();
      if (interfaz.ini) {
        if (id === 'igl') entrar(id);
        return;
      }
      if (!m) {
        abrir(id);
      }
    },
    hover: tip,
    menu,
    doble: id => Interior.tiene(id) && entrar(id)
  });
  Interior.init({
    cambia: enCasa,
    toca: (id, h) => {
      if (interfaz.ini) return;
      if (id === 'despensa') {
        interfaz.tb.hogar = 'Despensa';
        abrir(h);
      } else abrir(id);
    },
    sobre: (t, e) => {
      const n = $('tip');
      if (!t) {
        n.hidden = true;
        return;
      }
      const r = $('mapa').getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      n.innerHTML = `<b>${t[5]}</b>${t[6]}`;
      n.hidden = false;
      n.style.left = Math.max(6, Math.min(r.width - n.offsetWidth - 6, x + 14)) + 'px';
      n.style.top = (y > 90 ? y - n.offsetHeight - 12 : y + 20) + 'px';
    }
  });
  Vinculos.init($('grafo'), id => {
    interfaz.per = id;
    render(true);
  });
  Pueblo.dice = p => [nombreCompleto(p), haciendo(p)];
  Pueblo.sel = interfaz.sel;
  playing(false);
  render();
  let last = performance.now(),
    acc = 0,
    ref = 0,
    dibujo = 0; // al adelantar el tiempo se dibuja menos, para que rinda
  const loop = t => {
    const dt = Math.max(0, Math.min(0.1, (t - last) / 1000));
    last = t;
    const no = oscurece(t);
    if (interfaz.play && !faltan) {
      if (reloj === 99) {
        dia();
        reloj = 6.4;
      }
      reloj += dt / HORA();
      while (queue.length && queue[0].h <= reloj) show(queue.shift(), 2.6);
      if (reloj >= 24) {
        dia();
        reloj -= 24;
      }
      Pueblo.hora = reloj;
      late();
    }
    if (interfaz.ini) Pueblo.hora = (Pueblo.hora + dt / (Pueblo.hora < 5 || Pueblo.hora >= 23.5 ? 5 : 21)) % 24;
    if ($('carga') && !Pueblo.vista3 && dibujo) {
      requestAnimationFrame(loop);
      return;
    }
    if (!no && (!faltan || t - dibujo > 300)) {
      dibujo = t;
      Pueblo.frame(faltan ? 0.016 : dt);
      if (Interior.casa) {
        Interior.cuadro(faltan ? 0 : interfaz.play || interfaz.ini ? dt : dt * 0.35);
        if (Pueblo.vista3) Pueblo.vista3.adentro(faltan ? 0.016 : dt);
      }
      acompana();
    }
    ref += dt;
    if (ref > 0.8 && (interfaz.play || faltan)) {
      ref = 0;
      refresh();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  tresD(si3);
  $('cxb').hidden = !enLocal();
  miraCX().then(e => {
    if (e && interfaz.panel) render();
  });
}
// ───── el 3D: se carga aparte, detrás de la pantalla de carga ─────
const puede3 = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2'),
      x = gl && gl.getExtension('WEBGL_lose_context');
    if (x) x.loseContext();
    return !!gl;
  } catch (e) {
    return false;
  }
};
const velo = (x, t) => {
  const c = $('carga');
  if (!c) return;
  if (x >= 1) {
    c.classList.add('fuera');
    setTimeout(() => c.remove(), 700);
    return;
  }
  c.querySelector('u').style.transform = `scaleX(${x})`;
  if (t) $('cargat').textContent = t;
};
function telar() {
  // otros núcleos van haciendo las texturas mientras el pueblo arranca
  const K =
      'revoque ladrillo bloque piedra teja pizarra chapa madera hormigon losa metal roca asfalto vereda adoquin pasto tierra grava arena tela onda parquet ceramica cemento azulejo pared tablas mueble pano pelo marmol'.split(
        ' '
      ),
    P = new Map();
  let i = 0,
    vivos = 0;
  const suelta = () => {
    for (const p of P.values()) p.f(null);
  };
  for (const k of K) {
    let f;
    const q = new Promise(r => {
      f = r;
    });
    P.set(k, { q, f });
  }
  try {
    for (let n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)); n--; ) {
      const w = new Worker('tres/telas.js', { type: 'module' }),
        da = () => {
          if (i < K.length) w.postMessage(K[i++]);
          else w.terminate();
        };
      vivos++;
      w.onmessage = e => {
        P.get(e.data.k).f(e.data.l);
        da();
      };
      w.onerror = () => {
        w.terminate();
        if (!--vivos) suelta();
      };
      da();
    }
  } catch (e) {
    suelta();
  }
  window.Telar = {
    pide: k => {
      const p = P.get(k);
      return p ? p.q : null;
    }
  };
}
async function tresD(si) {
  // sin 3D no hay mapa: si no se puede, la pantalla de carga dice por qué
  try {
    if (!si) throw new Error('sin WebGL 2');
    const m = await import('../tres/mundo.js');
    Pueblo.vista3 = await m.abre($('c3'), $('s3'), Pueblo, { va: velo });
    $('c3').hidden = $('s3').hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => velo(1)));
  } catch (e) {
    console.warn('3D', e);
    Pueblo.vista3 = null;
    $('carga').classList.add('no');
    $('cargat').textContent = si
      ? 'No se pudo armar el pueblo. Hace falta conexión a internet: probá recargar la página.'
      : 'Esta computadora o este navegador no pueden mostrar el 3D, y el juego lo necesita. Probá con otro navegador o activá la aceleración gráfica.';
  }
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(() => start());
else start();

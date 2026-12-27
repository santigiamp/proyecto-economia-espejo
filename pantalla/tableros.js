/* Economía Espejo · tableros: los indicadores propios de cada persona, hogar, empresa, banco, entidad o lugar */
const $ = i => document.getElementById(i);
const cifra = (x, d = 0) =>
  (Object.is(x, -0) || Math.abs(x) < 0.5 / 10 ** d ? 0 : x).toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
const montoEnPesos = x => (x * Motor.PESO < -0.5 ? '−$\u00a0' : '$\u00a0') + plataAbreviada(Math.abs(x)).replace(' ', '\u00a0'),
  montoConSigno = x => (x * Motor.PESO > 0.5 ? '+' : '') + montoEnPesos(x),
  conSigno = (x, d = 1) => (x > 0.5 / 10 ** d ? '+' : x < -0.5 / 10 ** d ? '−' : '') + cifra(Math.abs(x), d);
const enDolares = x => {
    const v = x * Motor.USDK,
      a = Math.abs(v);
    return (
      (v < -0.5 ? '−' : '') + 'US$ ' + (a >= 1e6 ? cifra(a / 1e6, a < 1e7 ? 1 : 0) + ' M' : a >= 1e4 ? cifra(a / 1e3) + ' mil' : cifra(a))
    );
  },
  cotizacion = x => '$ ' + cifra((x * Motor.DOLAR) / 10),
  porciento = d => v => cifra(v, d) + '%',
  cifraEntera = v => cifra(v);
const clone = o => JSON.parse(JSON.stringify(o)),
  REGLA_POR_ID = Object.fromEntries(Motor.LEVERS.map(l => [l.id, l])),
  iniciaEnMinuscula = s => (/^[A-ZÁÉÍÓÚÑ]{2}/.test(s) ? s : s[0].toLowerCase() + s.slice(1)),
  iniciaEnMayuscula = s => s[0].toUpperCase() + s.slice(1);
let A = null,
  B = null; // A: tu pueblo · B: el que siguió igual (null si todavía no cambiaste nada)

const fechaCorta = d => {
    const c = Motor.cal(Math.max(1, Math.ceil(d - 1e-6)));
    return `${c.d} ${Motor.MES[c.m].slice(0, 3)}`;
  },
  fechaConAno = d => `${fechaCorta(d)} ${Motor.cal(Math.max(1, Math.ceil(d - 1e-6))).y}`,
  fechaCompleta = d => {
    const c = Motor.cal(d);
    return `${Motor.DIA[c.wd]} ${c.d} de ${Motor.MES[c.m]} de ${c.y}`;
  },
  mesConParte = d => {
    const c = Motor.cal(d);
    return c.n + (c.d - 1) / 31;
  },
  mesYAno = n => {
    const z = Motor.mesDe(n);
    return `${Motor.MES[z.m].slice(0, 3)} ${z.y}`;
  };
const fechaISO = d => {
  const c = Motor.cal(d);
  return `${c.y}-${String(c.m + 1).padStart(2, '0')}-${String(c.d).padStart(2, '0')}`;
};
const alive = id => (A.a[id].k !== 'hogar' ? !A.a[id].shut : A.a[id].np > 0),
  nombreCompleto = p => (p.n + ' ' + p.ap).trim(),
  dondeTrabaja = p => {
    const k = Motor.place(p);
    return Pueblo.LABEL[k] || A.a[p.job].n;
  };
const dueAuto = id => {
  const h = id.slice(5),
    q = Pueblo.autoDe(h);
  return q.drv ? `Lo maneja ${nombreCompleto(q.drv)}` : q.at === h ? 'Está en la casa' : `Estacionado: ${Pueblo.LABEL[q.at] || NAME(q.at)}`;
};
const CAMPO = { vacas: 'Campo con vacas', granos: 'Campo de granos', huerta: 'Huerta' };
const NAME = id => {
  if (/^auto_/.test(id)) return `Auto de ${A.a[id.slice(5)].n}`;
  if (/^p\d+$/.test(id)) {
    const p = persona(id);
    return p ? nombreCompleto(p) : 'Alguien que ya no está';
  }
  if (/^vaca/.test(id)) return 'Una vaca';
  if (/^lote/.test(id)) return `${CAMPO[Pueblo.lotUse(loteDe(id))]}, lote ${loteDe(id) + 1}`;
  if (id === 'plaza') return 'Todo el pueblo';
  if (id === 'calle') return 'Las calles';
  if (A.sed && A.sed[id])
    return A.a[A.sed[id]] && A.a[A.sed[id]].lug ? A.a[A.sed[id]].n : (Motor.BARRIAL[A.sed[id]] || Motor.PUBLICO[A.sed[id]]) + ' del barrio';
  return A.a[id] ? A.a[id].n : Motor.GROUPS[id] ? Motor.GROUPS[id][0] : Pueblo.LABEL[id] || 'Todos';
};
const QUE = {
  inst: 'Servicio público',
  bolsa: 'Mercado',
  auto: 'Bien de un hogar',
  persona: 'Persona',
  hogar: 'Hogar',
  vacia: 'Casa vacía',
  terreno: 'Terreno libre',
  obra: 'Casa en construcción',
  finde: 'Casa de fin de semana',
  empresa: 'Empresa',
  banco: 'Banco',
  gob: 'Estado',
  bc: 'Estado',
  iglesia: 'Comunidad',
  ext: 'Afuera',
  lote: 'Campo',
  vaca: 'Animal',
  esc: 'Servicio público',
  hosp: 'Servicio público',
  comi: 'Servicio público',
  censo: 'Órgano del Estado',
  cong: 'Poder Legislativo',
  aero: 'Transporte',
  puerto: 'Comercio con el exterior',
  plaza: 'La macro',
  calle: 'Espacio público'
};

// ───── muestras semanales, para comparar trayectorias ─────
const todasLasCuentas = () => Object.keys(A.a);
function foto(W) {
  const act = W.p.filter(p => p.t === 'activo'),
    emp = act.filter(p => p.job),
    L = Motor.hogaresHabitados(W),
    h = W.hist.at(-1),
    r = x => Math.round(x * 10) / 10,
    n = {};
  for (const p of W.p) if (p.job) n[p.job] = (n[p.job] || 0) + 1;
  let ah = 0;
  for (const x of L) {
    const a = W.a[x];
    ah += a.dep + (a.cash || 0) + (a.froz || 0) + (a.usd || 0) * W.tc;
  }
  const e = [];
  for (const id in W.a) {
    const a = W.a[id];
    e.push(
      ...(a.k === 'empresa'
        ? [a.rev || 0, n[id] || 0, a.dep]
        : a.k === 'hogar'
          ? [a.y || 0, a.dep + (a.cash || 0) + (a.froz || 0) + (a.usd || 0) * W.tc, a.loan + a.hipo + (a.card || 0)]
          : a.k === 'banco'
            ? [a.deps, a.loans, a.res]
            : a.k === 'gob'
              ? [a.cta, h.res, W.a.bn.bonos + W.a.bs.bonos + a.adel]
              : a.k === 'bc'
                ? [a.usd, W.tc, W.a.bn.red + W.a.bs.red]
                : a.k === 'ext'
                  ? [h.exp, h.imp, h.neto]
                  : [a.dep, W.fon ? W.fon.x : 0, L.filter(x => W.a[x].cat).length]
      ).map(r)
    );
  }
  const p = {};
  for (const q of W.p) if (q.age >= 18) p[q.id] = r(q.w);
  return {
    d: W.day,
    g: [
      h.gdpR,
      Motor.basic(W),
      (1 - emp.length / Math.max(1, act.length)) * 100,
      Motor.sum(emp.map(q => q.w)) / Math.max(1, emp.length),
      ah / L.length,
      W.a.bc.usd,
      W.tc,
      h.gini * 100
    ].map(x => Math.round(x * 100) / 100),
    e,
    p
  };
}
function muestra(W) {
  W.sem = (W.sem || []).filter(x => x.d !== W.day);
  W.sem.push(foto(W));
  if (W.sem.length > 130) W.sem = W.sem.filter((x, i) => i > 70 || i % 2); // lo viejo queda más espaciado
}
const HOYF = new WeakMap(),
  semanal = W => {
    const u = W.sem.at(-1);
    if (u && u.d === W.day) return W.sem;
    let z = HOYF.get(W);
    if (!z || z.d !== W.day || performance.now() - z.t > 700) {
      z = { d: W.day, t: performance.now(), s: foto(W) };
      HOYF.set(W, z);
    }
    return [...W.sem, z.s];
  }; // lo guardado y, al final, cómo está hoy
// [nombre, formato, modo de la diferencia: % o puntos]
const GRAL = [
  ['Producto del mes', montoEnPesos, 1],
  ['Compra de un adulto en el súper', montoEnPesos, 1],
  ['Desempleo', porciento(0), 2],
  ['Sueldo promedio', montoEnPesos, 1],
  ['Ahorro promedio por hogar', montoEnPesos, 1],
  ['Reservas en dólares', enDolares, 1],
  ['Precio del dólar', cotizacion, 1],
  ['Desigualdad de ingresos (Gini × 100)', v => cifra(v), 2]
];
const ENT = {
  hogar: [
    ['Ingreso', montoEnPesos, 1],
    ['Ahorros', montoEnPesos, 1],
    ['Deudas', montoEnPesos, 1]
  ],
  empresa: [
    ['Ventas del mes', montoEnPesos, 1],
    ['Empleados', cifraEntera, 3],
    ['En caja', montoEnPesos, 1]
  ],
  banco: [
    ['Depósitos', montoEnPesos, 1],
    ['Préstamos', montoEnPesos, 1],
    ['Reservas en el Central', montoEnPesos, 1]
  ],
  gob: [
    ['En caja', montoEnPesos, 1],
    ['Resultado del mes', montoEnPesos, 1],
    ['Deuda en pesos', montoEnPesos, 1]
  ],
  bc: [
    ['Reservas', enDolares, 1],
    ['Dólar', cotizacion, 1],
    ['Prestado a los bancos', montoEnPesos, 1]
  ],
  ext: [
    ['Exportaciones', montoEnPesos, 1],
    ['Importaciones', montoEnPesos, 1],
    ['Saldo', montoEnPesos, 1]
  ],
  iglesia: [
    ['En caja', montoEnPesos, 1],
    ['Fondo común del mes', montoEnPesos, 1],
    ['Hogares en la comunidad', cifraEntera, 3]
  ]
};
const entidad = id => {
  const t = tipo(id);
  return t === 'auto'
    ? id.slice(5)
    : t === 'bolsa'
      ? null
      : t === 'lote' || t === 'vaca'
        ? rodeoDe(loteDe(id))
        : ['inst', 'esc', 'hosp', 'comi', 'censo', 'cong', 'calle'].includes(t)
          ? 'gob'
          : ['puerto', 'aero'].includes(t)
            ? 'ext'
            : t === 'plaza'
              ? null
              : t === 'terreno' || t === 'obra' || t === 'vacia' || t === 'finde'
                ? A.a[id].prop
                : id;
};
function series(id) {
  // las tres cosas propias de quien se tocó: [nombre, formato, modo, serie de un mundo]
  const e = entidad(id);
  if (!e) return [];
  if (/^p\d+$/.test(e)) {
    const k = +e.slice(1),
      p = persona(e),
      o = [
        [
          `Sueldo de ${p ? p.n : 'esa persona'}`,
          montoEnPesos,
          1,
          W =>
            semanal(W)
              .filter(s => s.p[k] !== undefined)
              .map(s => [s.d, s.p[k]])
        ]
      ];
    return p ? [...o, ...series(p.h).slice(0, 2)] : [];
  }
  const i = todasLasCuentas().indexOf(e) * 3,
    a = A.a[e];
  return i < 0 || !ENT[a.k]
    ? []
    : ENT[a.k].map(([n, f, m], j) => [`${n}: ${a.k === 'hogar' ? a.s || a.n : a.n}`, f, m, W => semanal(W).map(s => [s.d, s.e[i + j]])]);
}
const gral = i => [GRAL[i][0], GRAL[i][1], GRAL[i][2], W => semanal(W).map(s => [s.d, s.g[i]])];

// ───── gráficos ─────
const GRAFICOS = new Map();
let graficoApuntado = null; // series dibujadas y dónde está el puntero
const cerca = (s, x) => {
  if (!s || !s.length) return null;
  let b = s[0];
  for (const p of s) if (Math.abs(p[0] - x) < Math.abs(b[0] - x)) b = p;
  return b;
};
const difer = (a, b, m) => {
  if (a === undefined || b === undefined) return '';
  const d = a - b,
    q = m === 1 ? (d / Math.max(1e-9, Math.abs(b))) * 100 : d;
  if (m === 1 && (Math.abs(b) < 1 || b < 0 || a < 0)) return Math.abs(d) < 1 ? 'igual' : montoConSigno(d);
  /* con números negativos un porcentaje confunde */ if (Math.abs(q) < (m === 1 ? 0.1 : m === 2 ? 0.5 : 0.5)) return 'igual';
  return m === 1
    ? Math.abs(q) > 999
      ? montoConSigno(d)
      : conSigno(q, Math.abs(q) < 10 ? 1 : 0) + '%'
    : m === 2
      ? conSigno(q, Math.abs(q) < 10 ? 1 : 0) + ' pts'
      : conSigno(d);
};
function linea(key, { a, b, f, m = 1, d0, br, w = 170, h = 52, fecha = fechaConAno, marks, cero, big: g0, cu, hoy, med }) {
  // a: tu pueblo; b: el que siguió igual; br: día en que se separan
  const G0 = { a, b, f, m, d0, br, w, h, fecha, marks, cero, big: g0, cu, hoy, med };
  GRAFICOS.set(key, G0);
  const A1 = a.filter(p => p[0] >= d0),
    b0 = b
      ? Math.max(
          0,
          b.findLastIndex(p => p[0] <= br)
        )
      : 0,
    B1 = b ? b.slice(b0).filter(p => p[0] >= d0) : [];
  if (A1.length < (med ? 1 : 2))
    return `<svg viewBox="0 0 ${w} ${h}" style="aspect-ratio:${w}/${h}" aria-hidden="true"><line x1="0" x2="${w}" y1="${h / 2}" y2="${h / 2}" class="eje"/></svg>`;
  const big = GRAFICOS.get(key).big,
    [ml, mr, mb] = big ? [8, 118, 22] : [3, 5, 3],
    mt = big ? 20 : 3,
    mit = med ? Math.max(fecha === mesYAno ? 1 : 0.5, hoy - A1[0][0]) : 0,
    x0 = med ? hoy - mit : d0,
    x1 = med ? hoy + mit : Math.max(A1.at(-1)[0], hoy || 0),
    ys = [...A1, ...B1].map(p => p[1]);
  let lo = Math.min(...ys),
    hi = Math.max(...ys);
  if (cero) {
    lo = Math.min(0, lo);
    hi = Math.max(0, hi);
  }
  const pd = Math.max((hi - lo) * 0.1, Math.abs(hi) * 0.02, 0.01);
  if (!(cero && lo === 0)) lo -= pd;
  hi += pd;
  G0.x0 = x0;
  G0.x1 = x1;
  const X = x => ml + ((x - x0) / Math.max(med ? 1e-6 : 1, x1 - x0)) * (w - ml - mr),
    Y = y => h - mb - ((y - lo) / (hi - lo)) * (h - mb - mt),
    ln = s => s.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
  const Ab = A1.filter(p => B1.length && p[0] >= B1[0][0]),
    fill =
      B1.length > 1 && Ab.length > 1
        ? `<path class="dif" d="${ln(Ab)}${B1.slice()
            .reverse()
            .map(p => 'L' + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1))
            .join('')}Z"/>`
        : '',
    hv = graficoApuntado && graficoApuntado.key === key ? cerca(A1, graficoApuntado.x) : null,
    E = A1.at(-1),
    F = B1.at(-1);
  let ex = '';
  if (big) {
    // ejes, el día en que se abre y el nombre de cada mundo al final de su línea
    for (let i = 0; i < 4; i++) {
      const v = lo + ((hi - lo) * (i + 0.5)) / 4,
        y = Y(v);
      ex += `<line class="eje" x1="${ml}" x2="${w - mr}" y1="${y}" y2="${y}"/><text class="tx" x="${ml}" y="${y - 4}">${f(v)}</text>`;
    }
    const nt = med || w < 420 ? 2 : 3;
    for (let i = 0; i <= nt; i++) {
      const v = x0 + ((x1 - x0) * i) / nt;
      ex += `<text class="tx" x="${X(v)}" y="${h - 5}" text-anchor="${i === 0 ? 'start' : i === nt ? 'end' : 'middle'}">${i === (med ? 1 : nt) && hoy ? 'Hoy, ' + fechaCorta(A.day) : med && v < d0 - 1e-6 ? '' : fecha(v)}</text>`;
    }
    let ya = Y(E[1]),
      yb = F ? Y(F[1]) : 0;
    if (F && Math.abs(ya - yb) < 34) {
      const c = (ya + yb) / 2,
        s = ya <= yb ? -1 : 1;
      ya = c + s * 17;
      yb = c - s * 17;
    }
    if (F) {
      const a0 = mt + 4,
        b0 = h - mb - 16,
        mv = Math.max(0, a0 - Math.min(ya, yb)) - Math.max(0, Math.max(ya, yb) - b0);
      ya += mv;
      yb += mv;
    }
    const lab = (y, t, v, k) => {
      y = clampY(y, mt + 4, h - mb - 16);
      return `<text class="tn ${k}" x="${w - mr + 10}" y="${y}">${t}</text><text class="tv" x="${w - mr + 10}" y="${y + 15}">${v}</text>`;
    };
    ex +=
      lab(ya, F ? 'Tu pueblo' : fecha === mesYAno ? iniciaEnMayuscula(mesYAno(E[0])) : 'Hoy', f(E[1]), 'a') +
      (F ? lab(yb, 'Sin el cambio', f(F[1]), 'b') : '');
    if (B1.length && br >= d0) {
      const x = X(br),
        fin = x > w * 0.55;
      ex += `<text class="tx" x="${x + (fin ? -5 : 5)}" y="12" text-anchor="${fin ? 'end' : 'start'}">El cambio, ${cu || fecha(br)}</text>`;
    }
  }
  return `<svg viewBox="0 0 ${w} ${h}" style="aspect-ratio:${w}/${h}" data-g="${key}" aria-hidden="true">${ex}${lo < 0 && hi > 0 ? `<line class="eje" x1="0" x2="${w}" y1="${Y(0)}" y2="${Y(0)}"/>` : ''}${(
    marks || []
  )
    .filter(x => x >= x0 && x <= x1)
    .map(x => `<line class="mk" x1="${X(x)}" x2="${X(x)}" y1="2" y2="${h - 2}"/>`)
    .join(
      ''
    )}${B1.length && br > x0 + 1e-6 ? `<line class="mk" x1="${X(br)}" x2="${X(br)}" y1="2" y2="${h - 2}"/>` : ''}${hoy ? `<line class="hoyl" x1="${X(med ? hoy : x1)}" x2="${X(med ? hoy : x1)}" y1="2" y2="${h - mb}"/>` : ''}${fill}${B1.length > 1 ? `<path class="lb" d="${ln(B1)}"/>` : ''}<path class="la" d="${ln(A1)}"/>${F ? `<circle class="pb" cx="${X(F[0])}" cy="${Y(F[1])}" r="2.6"/>` : ''}<circle class="pa" cx="${X(E[0])}" cy="${Y(E[1])}" r="3.2"/>${hv ? `<line class="hv" x1="${X(hv[0])}" x2="${X(hv[0])}" y1="0" y2="${h}"/><circle class="pa" cx="${X(hv[0])}" cy="${Y(hv[1])}" r="3.2"/>` : ''}</svg>`;
}
function leer(key) {
  // lo que dice el gráfico donde está el puntero, o al final
  const g = GRAFICOS.get(key);
  if (!g) return ['', ''];
  const x = graficoApuntado && graficoApuntado.key === key ? graficoApuntado.x : 1e9,
    p = cerca(g.a, x),
    q = g.b && p && p[0] >= g.br ? cerca(g.b, p[0]) : null;
  if (!p) return ['s/d', ''];
  const on = graficoApuntado && graficoApuntado.key === key;
  return [
    g.f(p[1]),
    `${on ? g.fecha(p[0]) + (q ? ': ' : '') : ''}${q ? (z => (z === 'igual' ? 'igual sin el cambio' : `<b>${z}</b>, sin el cambio ${g.f(q[1])}`))(difer(p[1], q[1], g.m)) : ''}`
  ];
}
const clampY = (v, a, b) => Math.max(a, Math.min(b, v));
// Un dato por mes se conoce recién cuando el mes cierra: su punto va al último día de ese mes. El gráfico llega siempre hasta hoy, la fecha de la barra de arriba.
const FIN = 30 / 31,
  alHoy = o => {
    const f = o.fecha || fechaConAno;
    if (f === mesYAno) {
      const s = l => l && l.map(p => [p[0] + FIN, p[1]]);
      return { ...o, a: s(o.a), b: s(o.b), d0: o.d0 + FIN, hoy: mesConParte(A.day) };
    }
    return f === fechaConAno ? { ...o, hoy: o.med ? ahora() : A.day } : o;
  };
const periodo = o => {
  const l = o.a.filter(p => p[0] >= o.d0);
  if (o.med && l.length) {
    const f = o.fecha || fechaConAno;
    return o.big
      ? ''
      : `<div class="pe med"><span>${ahora() - o.d0 > 1 || f === mesYAno ? (f === mesYAno ? f(l[0][0]) : fechaCorta(l[0][0] + 0.01)) : ''}</span><span>hoy</span></div>`;
  }
  if (l.length < 2) return '';
  const f = o.fecha || fechaConAno,
    z = f(l[0][0]),
    u = f(l.at(-1)[0]);
  if (!o.hoy) return `<div class="pe"><span>${z}</span><span>${u}</span></div>`;
  return o.big
    ? `<p class="per">De ${z} a hoy, ${fechaConAno(A.day)}. ${f === mesYAno ? `Cada punto es un mes cerrado; el último es ${u}.` : 'Cada punto es una semana, y el último es hoy.'}</p>`
    : `<div class="pe"><span>${z}</span><span>hoy, ${fechaCorta(A.day)}</span></div>`;
};
const figura = (key, t, o0) => {
  const o = alHoy(o0),
    s = linea(key, o),
    [v, d] = leer(key);
  return `<figure class="fg" data-k="${key}"><figcaption><span>${t}</span><b>${v}</b></figcaption>${s}${periodo(o)}${d || o.b ? `<small>${d || '&nbsp;'}</small>` : ''}</figure>`;
};
const queAbarca = () => {
  const r = B && separados[interfaz.vs];
  return `<p class="abarca">Empiezan el <b>${fechaConAno(inicio() + 0.01)}</b>, ${r ? 'el día de tu cambio' : 'cuando empezaste a jugar'}${enVivo() ? ', y hoy está en el medio' : ''}. Suman un punto por cada mes que cierra.${r ? ' La línea gris es el pueblo sin el cambio.' : ''}</p>`;
};
const cierre = () => {
  const m = A.hist.at(-1).m;
  return `<p class="mut cie">Lo que no tiene gráfico se mide al cerrar el mes; es de ${mesYAno(m)}.</p>`;
};
document.addEventListener('pointermove', e => {
  const s = e.target.closest && e.target.closest('svg[data-g]'),
    k = s && s.dataset.g;
  if (!s) {
    if (graficoApuntado) {
      const o = graficoApuntado.key;
      graficoApuntado = null;
      pinta(o);
    }
    return;
  }
  const g = GRAFICOS.get(k);
  if (!g) return;
  const r = s.getBoundingClientRect(),
    x1 = g.x1,
    u = (((e.clientX - r.left) / r.width) * g.w - (g.big ? 8 : 3)) / (g.w - (g.big ? 126 : 8)),
    old = graficoApuntado && graficoApuntado.key;
  graficoApuntado = { key: k, x: g.x0 + u * (x1 - g.x0) };
  if (old && old !== k) pinta(old);
  pinta(k);
});
function pinta(k) {
  const f = document.querySelector(`[data-k="${k}"]`),
    g = GRAFICOS.get(k);
  if (!f || !g) return;
  const [v, d] = leer(k);
  f.querySelector('svg').outerHTML = linea(k, g);
  f.querySelector('b').innerHTML = v;
  const s = f.querySelector('small');
  if (s) s.innerHTML = d || '&nbsp;';
  else if (d) f.querySelector('figcaption span').title = d;
}

// ───── tablero por tipo ─────
// cada casilla: [nombre, valor escrito, serie mensual de un mundo o null, formato, modo]
const deEh = (id, i) => W => {
    const l = W.eh[id] || [],
      n = W.hist.at(-1).m;
    return l.map((r, j) => [n - l.length + 1 + j, r[i]]);
  },
  dePh = (id, i) => W => {
    const l = W.ph[id] || [],
      n = W.hist.at(-1).m;
    return l.map((r, j) => [n - l.length + 1 + j, r[i]]);
  },
  deH = f => W => W.hist.map(h => [h.m, f(h)]);
const filaDePrecios = f => ['Sus precios, contra el comienzo', conSigno((A.px[f] - 1) * 100, 0) + '%'];
const barrio = h => ({ country: 'Country', villa: 'Villa' })[(Pueblo.PLACES[h] || {}).k] || '';
const LUGAR = {
  igl: 'la iglesia',
  plaza: 'la plaza',
  esc: 'la escuela',
  super: 'el súper',
  farm: 'la farmacia',
  bar: 'el bar',
  gob: 'la casa de gobierno',
  hosp: 'el hospital',
  clin: 'la clínica',
  bn: 'el Banco Norte',
  bs: 'el Banco Sur',
  bc: 'el Banco Central',
  cong: 'el Congreso',
  censo: 'el Censo',
  inst: 'el instituto',
  bolsa: 'la Bolsa',
  coop: 'la cooperativa',
  dist: 'la distribuidora',
  inmo: 'la inmobiliaria',
  aseg: 'la aseguradora',
  estan: 'la estancia',
  fab: 'la metalúrgica',
  acei: 'la aceitera',
  cant: 'la cantera',
  corr: 'el corralón',
  tall: 'el taller',
  pelu: 'la peluquería',
  estu: 'el estudio contable',
  luz: 'la represa',
  agua: 'la planta de agua',
  gas: 'la planta de gas',
  ropa: 'la casa de ropa',
  limp: 'la empresa de limpieza',
  trans: 'el transporte'
};
const nomBarr = f => Motor.BARRIAL[Motor.rubro(f)] || Motor.PUBLICO[f],
  lugarDe = x =>
    A.sed && A.sed[x]
      ? A.a[A.sed[x]] && A.a[A.sed[x]].lug
        ? A.a[A.sed[x]].n
        : (/^(Farm|Pelu|Tienda|Casa|Escu|Sali|Comi)/.test(nomBarr(A.sed[x])) ? 'la ' : 'el ') +
          nomBarr(A.sed[x]).toLowerCase() +
          ' del barrio'
      : LUGAR[x] || Pueblo.LABEL[x] || (A.a[x] ? A.a[x].n : NAME(x));
function haciendo(p) {
  // lo mismo que se ve en el mapa, dicho en palabras
  const q = Pueblo.que(p.id);
  if (!q || q.away) return q ? 'De viaje' : 'En casa';
  const w = p.job && Motor.puesto(A, p),
    en = x =>
      x === p.h
        ? 'En casa: ' + iniciaEnMinuscula(Interior.toca(p).t)
        : x === w
          ? 'Trabajando en ' + lugarDe(x)
          : x === 'esc' && p.t === 'menor'
            ? 'En la escuela'
            : 'En ' + lugarDe(x);
  if (!q.to) return en(q.at);
  return (
    (q.to === p.h
      ? q.bag
        ? 'Vuelve a casa con la compra'
        : 'Vuelve a casa'
      : q.to === 'igl' && p.job !== 'igl'
        ? 'Va a la iglesia'
        : q.to === q.err
          ? 'Va a comprar a ' + lugarDe(q.to)
          : q.to === w
            ? 'Va a trabajar a ' + lugarDe(q.to)
            : 'Va a ' + lugarDe(q.to)
    ).replace(/ a el /, ' al ') + (q.car ? ', en auto' : ', a pie')
  );
}
function alacena(id) {
  // qué hay en la casa y para cuántos días alcanza
  const a = A.a[id];
  if (!a || !a.np || !a.al) return '<p class="mut">Todavía no hicieron la primera compra.</p>';
  const L = Motor.GOODS.map((g, i) => ({ g, i, d: Motor.diasDe(a, i) })).filter(x => a.rit[x.i] > 1e-6),
    t = (ordenDeCasa(id) - (A.day % 7) + 7) % 7 || 7;
  return `<p class="mut">Próxima compra: en ${t} ${t > 1 ? 'días' : 'día'}. Lo que se termina antes, falta hasta entonces.</p><ul class="rows">${L.map(({ g, i, d }) => `<li><span>${g.n}</span><span class="r"><b>${cifra(a.al[i], a.al[i] < 10 ? 1 : 0)} ${unidadesEnPlural(g.u, a.al[i])}</b> <small class="mut">${a.al[i] < 0.02 ? 'se terminó' : d < 1 ? 'para hoy' : `para ${cifra(d, 0)} ${Math.round(d) === 1 ? 'día' : 'días'}`}</small></span></li>`).join('')}</ul>`;
}
const ordenDeCasa = id => Motor.hogares(A).indexOf(id) % 7,
  unidadesEnPlural = (u, x) => ({ docena: 'docenas', pan: 'panes', rollo: 'rollos' })[u] || u;
function tablero(id) {
  const t = tipo(id),
    a = A.a[id],
    h = A.hist.at(-1),
    T = [],
    K = [],
    c = (n, v, s, f, m = 1, cero) => T.push([n, v, s, f, m, cero, AHORA[n] ? { g: n } : null]),
    k = (n, v) => K.push([n, v]),
    e = (n, i, f, m, z) => {
      const s = deEh(id, i),
        v = (A.eh[id] || []).at(-1);
      c(n, v ? f(v[i]) : 's/d', s, f, m, z);
      T.at(-1)[6] = { i };
    };
  if (t === 'persona') {
    const p = persona(id);
    if (!p) return { T, K };
    const q = A.a[p.h],
      can = Motor.sum(Motor.GOODS.map((g, i) => g.q * Motor.wants(p, i) * A.ps[i]));
    if (p.job === 'igl') k('Sueldo', 'No cobra. Vive de las donaciones, con lo mínimo');
    else if (p.age >= 18) c('Sueldo', p.job ? montoEnPesos(p.w) : 'Sin sueldo', dePh(p.id, 0), montoEnPesos, 1, 1);
    if (p.age >= 18 && p.job !== 'igl') T.at(-1)[6] = { p: p.id };
    c('Instrucción, de 0 a 100', cifra(p.edu), dePh(p.id, 1), cifraEntera, 3);
    k('Ocupación', p.job ? `${p.pos}, ${dondeTrabaja(p)}` : p.pos);
    if (p.job && p.of) {
      const z = (A.tra || {})[p.of];
      if (z) k('Sueldo medio de su oficio', montoEnPesos(z.w || 0));
      k('En ese puesto desde', p.since > 365 ? mesYAno(mesConParte(p.since)) : 'antes de empezar');
    }
    if (p.t === 'activo' && !p.job) {
      k('Busca trabajo hace', `${p.un || 0} meses`);
      k('Aceptaría desde', montoEnPesos(p.rw || 0));
    }
    k('Ahora', haciendo(p));
    const s = estado(p);
    if (s) k('Además', s);
    {
      const z = Object.keys(Motor.lleva(A, p));
      if (z.length) k('Lleva encima', mayus(z.join(', ')));
    }
    k('Su canasta en el súper, por mes', montoEnPesos(can));
    k('Alimentación', iniciaEnMinuscula(Motor.DIETS[p.diet || 'nor'][0]));
    k('Vive en', `<button class="lk" data-ir="${p.h}">${q.n}</button>`);
  } else if (t === 'auto') {
    const h = id.slice(5),
      q = Pueblo.autoDe(h),
      o = A.a[h],
      d = A.p.filter(p => p.h === h && p.age >= 18);
    k('Dueño', `<button class="lk" data-ir="${h}">${o.n}</button>`);
    if (q.drv) {
      k('Va adentro', `<button class="lk" data-ir="p${q.drv.id}">${nombreCompleto(q.drv)}</button>`);
      k('Va a', Pueblo.LABEL[q.to] || NAME(q.to));
    } else k('Está', q.at === h ? 'en la casa' : 'estacionado en ' + (Pueblo.LABEL[q.at] || NAME(q.at)));
    k('Lo pueden usar', d.map(p => p.n).join(', '));
    c('Vale, a otro vecino', montoEnPesos(Motor.usedP(A, o)));
    c('Un auto usado en el comercio', montoEnPesos(Motor.durP(A, 'auto')));
    k('Estado', o.da > 1 ? 'Roto, arreglo por ' + montoEnPesos(o.da) : 'Anda');
    k('Seguro', Motor.COVER[Motor.cover(A, o)]);
  } else if (t === 'bolsa') {
    const l = Object.keys(A.bol.on).filter(f => Motor.listed(A, f));
    c(
      'Índice de acciones (100 al comienzo)',
      cifra(h.ix),
      deH(x => x.ix),
      cifraEntera,
      1
    );
    c(
      'Se compró y vendió en el mes',
      montoEnPesos(h.vb),
      deH(x => x.vb),
      montoEnPesos,
      1,
      1
    );
    k('Empresas que cotizan', l.length ? l.map(f => `<button class="lk" data-ir="${f}">${A.a[f].n}</button>`).join(', ') : 'ninguna');
    k('El grano, contra lo que paga el puerto', conSigno((A.bol.gr.p / Motor.parity(A) - 1) * 100, 0) + '%');
    if (A.bol.gr.fwd) k('Cosecha vendida por adelantado', `${A.bol.gr.fwd.left} meses`);
    if (A.pro.reg !== 'priv') k('Rueda de acciones', 'Suspendida');
  } else if (t === 'inst') {
    const g = A.p.filter(p => Motor.place(p) === 'inst'),
      S = A.sci;
    k('Investigan', cifra(g.length));
    k('Sueldos por mes', montoEnPesos(Motor.sum(g.map(p => p.w))));
    k('Equipos y materiales, último mes', montoEnPesos(S.g));
    k('Avances logrados', cifra(S.l.length));
    if (S.l.length) k('El último', iniciaEnMinuscula(Motor.AVA[S.l.at(-1).k][0]));
    c(
      'Avances en uso o en camino',
      cifra(h.ava),
      deH(x => x.ava),
      cifraEntera,
      3,
      1
    );
  } else if (t === 'hogar') {
    e('Ingreso del mes', 1, montoEnPesos, 1, 1);
    e('Gasto del mes', 2, montoEnPesos, 1, 1);
    e('Ahorros', 0, montoEnPesos, 1, 1);
    e('Deudas', 4, montoEnPesos, 1, 1);
    e('Patrimonio', 5, montoEnPesos, 1, 1);
    e('Hizo su compra de siempre', 3, porciento(0), 2);
    if (a.al) {
      const d = Motor.GOODS.map((g, i) => i).filter(i => a.rit[i] > 1e-6),
        v = d.map(i => Motor.diasDe(a, i));
      {
        const n = Math.round(Motor.sum(v) / v.length);
        k('En la despensa', n < 1 ? 'casi nada' : `para ${n} ${n > 1 ? 'días' : 'día'}`);
      }
      const tr = Pueblo.trae(id);
      if (tr) k('La compra de hoy', tr);
      const z = d.filter(i => a.al[i] < 0.02);
      if (z.length)
        k(
          'Se quedó sin',
          z
            .slice(0, 4)
            .map(i => iniciaEnMinuscula(Motor.GOODS[i].n))
            .join(', ') + (z.length > 4 ? ` y ${z.length - 4} más` : '')
        );
    }
    const ba = barrio(id);
    if (ba) k('Barrio', ba);
    if (a.sin) {
      k('Tierra', 'Del Estado, sin escritura');
      k('Luz', 'Enganchada a la red, sin medidor');
      k('Agua', 'De la canilla pública');
      k('Gas', 'En garrafa');
      if (a.urb) k('Urbanización', `En obra, faltan ${a.urb} meses`);
    } else
      k(
        'Vivienda',
        a.alq
          ? `Alquila a ${nombreDelDueno(a.alq)}`
          : a.hipo > 1
            ? 'Propia, con hipoteca'
            : a.prop !== id && A.a[a.prop]
              ? 'De ' + nombreDelDueno(a.prop)
              : 'Propia'
      );
    if (a.alq) k('Alquiler', montoEnPesos(Motor.rentOf(A, a)));
    k('Vale', montoEnPesos(Motor.valorDeCasa(A, id)));
    if (a.dc > 1) k('Daños sin arreglar', montoEnPesos(a.dc));
    k(
      'Auto',
      a.dur.auto ? (a.da > 1 ? 'Roto, arreglo por ' + montoEnPesos(a.da) : 'Anda') + `. ${Motor.COVER[Motor.cover(A, a)]}` : 'No tiene'
    );
    k('Seguro de la casa', Motor.homeS(A, a) ? 'Sí' : 'No');
    if (a.vaca) k('Vaca', 'Una: toman la leche y venden la que sobra');
    {
      const n = A.p.filter(p => p.h === id && p.fe);
      k('Van a la iglesia', id === 'h19' ? 'Vive acá el sacerdote' : n.length ? n.map(p => p.n).join(', ') : 'Nadie');
    }
    if (Math.abs(a.fc || 0) > 0.5) k(a.fc > 0 ? 'Recibió del fondo común' : 'Puso en el fondo común', montoEnPesos(Math.abs(a.fc)));
    const has = [
      ...Object.keys(a.dur)
        .filter(x => x !== 'auto')
        .map(x => iniciaEnMinuscula(Motor.DUR[x][0])),
      ...(a.prep ? ['prepaga'] : [])
    ];
    if (has.length) k('Tiene', has.join(', '));
    k('Banco', A.a[a.bank].n);
  } else if (t === 'vacia' || t === 'finde' || t === 'obra' || t === 'terreno') {
    k('Dueño', nombreDelDueno(a.prop));
    if (a.obr) {
      k('La paga', A.a[a.obr.who].n);
      k('La construye', A.a[a.obr.f].n);
      k('Cuotas que faltan', cifra(Math.ceil(a.obr.left - 1e-9)) + ' de 14');
      k('Estado', a.obr.st ? 'Frenada: no llega a pagarla' : 'En marcha');
    } else if (t === 'terreno') {
      k('El terreno vale', montoEnPesos(0.15 * A.hp));
      k('Construir cuesta', montoEnPesos(Motor.costoDeObra(A)));
    } else k('Vale', montoEnPesos(Motor.valorDeCasa(A, id)));
    c(
      'Precio de una casa común',
      montoEnPesos(A.hp),
      deH(x => x.hp),
      montoEnPesos,
      1
    );
    c(
      'Casas nuevas y viejas',
      cifra(h.viv),
      deH(x => x.viv),
      cifraEntera,
      3
    );
  } else if (t === 'empresa') {
    if (id === 'super' || id === 'dist' || id === 'coop') {
      const d = id === 'super' ? A.dem : a.dem,
        L = Motor.GOODS.map((g, i) => i).filter(i => id !== 'coop' || Motor.GOODS[i].o === 'L');
      k('Stock', cifra(Motor.sum(L.map(i => a.st[i]))) + ' unidades');
      k(
        'Alcanza para',
        cifra(
          Motor.sum(L.map(i => a.st[i] * Motor.PRECIO_DE_PRODUCTOR[i])) /
            Math.max(0.01, Motor.sum(L.map(i => d[i] * Motor.PRECIO_DE_PRODUCTOR[i]))),
          0
        ) + ' días de venta'
      );
    }
    e('Ventas del mes', 1, montoEnPesos, 1, 1);
    e('Costos del mes', 2, montoEnPesos, 1, 1);
    e('Resultado', 5, montoEnPesos, 1, 1);
    e('En caja', 0, montoEnPesos, 1, 1);
    e('Empleados', 3, cifraEntera, 3, 1);
    e('Uso de su capacidad', 4, porciento(0), 2);
    {
      const ls = Motor.locales(A, id),
        cs = Motor.cerrados(A).filter(x => x.f === id).length;
      if (ls.length > 1 || cs) {
        k(
          'Locales',
          'El del centro y ' + (ls.length - 1) + ' en los barrios' + (cs ? '. ' + (cs === 1 ? 'Cerró uno' : 'Cerraron ' + cs) : '')
        );
        ls.forEach((l, i) =>
          k(
            l.centro ? 'En el centro' : 'Local de barrio ' + i,
            l.emp +
              (l.emp === 1 ? ' empleado' : ' empleados') +
              ', le compran ' +
              l.casas +
              ' casas' +
              (l.mes > 0.5 ? ', vendió ' + montoEnPesos(l.mes) + ' este mes' : '')
          )
        );
      }
    }
    {
      const nb = Motor.delRubro(A, Motor.rubro(id)).filter(f => f !== id && !A.a[f].shut).length;
      if (nb) k('Del mismo rubro', nb === 1 ? 'Hay otro negocio en el pueblo' : 'Hay otros ' + nb + ' negocios en el pueblo');
      if (a.lug) k('Dónde', 'En un local de barrio');
    } // la empresa es una sola: estos son sus lugares. Un negocio de barrio es otra empresa
    const L = Motor.hogaresHabitados(A),
      aut = L.filter(x => A.a[x].dur.auto);
    if (id === 'aseg') {
      k('Autos asegurados', `${aut.filter(x => Motor.cover(A, A.a[x])).length} de ${aut.length}`);
      k('Con todo riesgo', cifra(aut.filter(x => Motor.cover(A, A.a[x]) === 2).length));
      k('Casas aseguradas', `${L.filter(x => Motor.homeS(A, A.a[x])).length} de ${L.length}`);
      k('Pagó por siniestros el mes pasado', montoEnPesos(h.sin || 0));
      k('Reclamos en espera', cifra((A.pend || []).length));
      k('Precio de los seguros, contra el comienzo', conSigno((Motor.tarifa(A) - 1) * 100, 0) + '%');
    }
    if (id === 'inmo') {
      k('Casas que alquila', cifra(Motor.hogares(A).filter(x => A.a[x].np && A.a[x].alq === 'inmo').length));
      k('Precio de una casa común', montoEnPesos(A.hp));
      k('Casas vendidas en el mes', cifra(h.hs));
      k('Lo que rinde alquilar, por año', cifra(Motor.yieldH(A) * 100, 1) + '%');
    }
    if (id === 'obra' || id === 'obr2') {
      k('Casas en construcción', cifra(Motor.hogares(A).filter(x => A.a[x].obr && A.a[x].obr.f === id).length));
      if (A.lic) {
        k(
          'Última licitación',
          A.lic.l.map((z, i) => `${i ? 'obra chica' : 'obra grande'}: ${z.w === id ? 'ganó' : 'la ganó la otra'}`).join('; ')
        );
      }
      k(...filaDePrecios(id));
    }
    if (id === 'luz') {
      const x = A.luz;
      c(
        'Agua en el embalse',
        porciento(0)(x.emb * 100),
        deH(z => z.emb),
        porciento(0),
        3
      );
      k('Genera por mes, contra lo que se usa', x.dem ? porciento(0)((x.gen / x.dem) * 100) : 's/d');
      k('Compra afuera', porciento(0)((x.imp || 0) * 100));
      k('Luz que falta', porciento(0)(x.cut * 100));
      k('Factura de una casa de tres', montoEnPesos(Motor.consumoDeServicio(A, { ae: 2.5 }, 0) * Motor.casaU(A, 'luz')));
      if (x.rot) k('Turbina rota, faltan', cifra(x.rot) + ' días');
      if (x.lin) k('Sin línea de afuera, faltan', cifra(x.lin) + ' días');
    }
    if (id === 'luz' && A.luz.per > 1) k('Luz que no se cobra, en el mes', montoEnPesos(A.luz.per));
    if (id === 'agua') {
      const x = A.agua;
      c(
        'Calidad del agua',
        porciento(0)(x.q * 100),
        deH(z => z.aq),
        porciento(0),
        3
      );
      k('Agua que falta', porciento(0)(x.cut * 100));
      k('Factura de una casa de tres', montoEnPesos(Motor.consumoDeServicio(A, { ae: 2.5 }, 1) * Motor.casaU(A, 'agua')));
      k('Personas enfermas', cifra(A.p.filter(p => p.sick).length));
      if (x.rot) k('Bomba rota, faltan', cifra(x.rot) + ' días');
      if (x.suc) k('Río contaminado, faltan', cifra(x.suc) + ' días');
    }
    if (id === 'gas') {
      const x = A.gnl;
      c(
        'Gas en los tanques, en meses de uso',
        cifra(x.st / Math.max(1, x.d), 1),
        deH(z => z.gst),
        v => cifra(v, 1),
        1
      );
      k('Gas que falta', porciento(0)(x.cut * 100));
      k('Factura de una casa de tres este mes', montoEnPesos(Motor.consumoDeServicio(A, { ae: 2.5 }, 2) * Motor.casaU(A, 'gas')));
      k('Precio internacional, contra lo normal', porciento(0)(A.r.wgn));
      if (x.nave > 0) k('Barco demorado', 'Sí');
    }
    if (A.falS[id] > 0.005) k('Pedidos que no pudo atender', porciento(0)(A.falS[id] * 100));
    if (id === 'hidro') {
      k('Litro de nafta', '$ ' + cifra((A.pf * Motor.PESO) / 19.1));
    }
    if (id === 'tele') k('Hogares conectados', `${L.filter(x => A.a[x].net).length} de ${L.length}`);
    if (id === 'tecno') k('Auto usado', montoEnPesos(Motor.durP(A, 'auto')));
    if (id === 'estan' || id === 'coop') k('Cabezas de ganado', cifra(A.herd[id]));
    if (id === 'clin') k('En tratamiento', cifra(A.p.filter(p => p.tx && p.tx.at === 'clin').length));
    if (A.px[id] !== undefined && !['obra', 'obr2', 'aseg'].includes(id)) k(...filaDePrecios(id));
    k('Préstamos', montoEnPesos(a.loan));
    if (a.froz > 1) k('Retenido en el banco', montoEnPesos(a.froz));
    k('Vale entera', montoEnPesos(Motor.firmVal(A, id)) + (Motor.listed(A, id) ? ', según la Bolsa' : ''));
    {
      const x = Motor.rendimientoTecnico(A, id);
      if (x > 1.001) k('Rinde más por los avances', conSigno((x - 1) * 100, 1) + '%');
    }
    k('Asegurada', a.asg === false ? 'No' : 'Sí');
    if (a.op) k('Busca', `${a.op === 1 ? 'una persona' : a.op + ' personas'}, ofrece ${montoEnPesos(Motor.HIRE[id][0] * a.of)}`);
  } else if (t === 'banco') {
    if (a.shut) {
      k('Estado', 'Cerrado');
      return { T, K };
    }
    e('Depósitos', 0, montoEnPesos, 1, 1);
    e('Préstamos', 1, montoEnPesos, 1, 1);
    e('Reservas en el Central', 2, montoEnPesos, 1, 1);
    e('Resultado del mes', 5, montoEnPesos, 1, 1);
    e('Le debe al Central', 3, montoEnPesos, 1, 1);
    e('Empleados', 4, cifraEntera, 3, 1);
    const r = A.runs.banco;
    k('Clientes', cifra(Motor.hogaresHabitados(A).filter(x => A.a[x].bank === id).length) + ' hogares');
    k('Reservas sobre depósitos', cifra((a.res / Math.max(1, a.deps)) * 100) + '%');
    k('Encaje obligatorio', cifra(effective('enc', id)) + '%');
    k('Todavía puede prestar', montoEnPesos(Motor.cupoDeCredito(A, id)));
    k('Patrimonio', montoEnPesos(Motor.patrimonioFinanciero(A, id)));
    if (a.bonos > 1) k('Bonos públicos', montoEnPesos(a.bonos));
    if (r) {
      k('Billetes en la ventanilla', a.seco ? 'Se terminaron' : montoEnPesos(Math.max(0, r.caja[id])));
      k('Hogares en la corrida', `${Object.keys(r.l).length} de ${r.tot}`);
    }
  } else if (t === 'gob') {
    e('Recaudación del mes', 1, montoEnPesos, 1, 1);
    e('Gasto del mes', 2, montoEnPesos, 1, 1);
    e('Resultado', 5, montoEnPesos, 1, 1);
    e('En caja', 0, montoEnPesos, 1, 1);
    e('Deuda en pesos', 3, montoEnPesos, 1, 1);
    e('Empleados públicos', 4, cifraEntera, 3, 1);
    if (a.fx > 0.5) k('Debe al organismo internacional', enDolares(a.fx));
    k('Jubilaciones que paga', cifra(A.p.filter(p => p.t === 'jubilado').length));
    k('Obra pública por mes', montoEnPesos(A.r.obp));
    if (A.qb > 1) k('Bonos que circulan', montoEnPesos(A.qb));
  } else if (t === 'bc') {
    e('Reservas', 0, enDolares, 1, 1);
    e('Precio del dólar', 1, cotizacion, 1);
    c(
      'Dinero que emitió',
      montoEnPesos(h.base),
      deH(x => x.base),
      montoEnPesos,
      1
    );
    c(
      'Tasa anual',
      porciento(0)(A.r.tasa),
      deH(x => x.tasa),
      porciento(0),
      2
    );
    e('Prestado a los bancos', 2, montoEnPesos, 1, 1);
    k('Billetes en las casas', montoEnPesos(Motor.cashed(A)));
    if (a.shut) k('Estado', 'Cerrado');
  } else if (t === 'ext' || t === 'puerto') {
    c(
      'Vendido afuera en el mes',
      montoEnPesos(h.exp),
      deH(x => x.exp),
      montoEnPesos,
      1,
      1
    );
    c(
      'Comprado afuera en el mes',
      montoEnPesos(h.imp),
      deH(x => x.imp),
      montoEnPesos,
      1,
      1
    );
    c(
      'Saldo',
      montoEnPesos(h.neto),
      deH(x => x.neto),
      montoEnPesos,
      1,
      1
    );
    const top = (l, n) => l.map((z, i) => [z[1], n[i]]).sort((x, y) => y[1] - x[1])[0],
      x = top(Motor.EXPORTACIONES, h.tb.x),
      y = top(Motor.IMPORTACIONES, h.tb.m);
    k('Lo que más sale', `${x[0]}, ${montoEnPesos(x[1])}`);
    k('Lo que más entra', `${y[0]}, ${montoEnPesos(y[1])}`);
    k('Empresas en manos de afuera', porciento(0)(h.own));
  } else if (t === 'iglesia') {
    e('Recibió en el mes', 1, montoEnPesos, 1, 1);
    e('Repartió en el mes', 2, montoEnPesos, 1, 1);
    e('Fondo común', 4, montoEnPesos, 1, 1);
    e('Hogares con ayuda en la semana', 3, cifraEntera, 3, 1);
    k('Personas en la comunidad', cifra(A.p.filter(p => p.fe || p.job === 'igl').length));
    k('Hogares en la comunidad', `${Motor.hogaresHabitados(A).filter(x => A.a[x].cat).length} de ${Motor.hogaresHabitados(A).length}`);
    k('Hogares que ayudó en el mes', cifra(a.nay || 0));
    if (A.fon) {
      k('Ponen en el fondo', cifra(A.fon.put || 0));
      k('Reciben del fondo', cifra(A.fon.get || 0));
    }
    k('Hogares que el sacerdote conoce', cifra(Motor.hogaresHabitados(A).filter(x => Motor.known(A, x)).length));
    k('En caja', montoEnPesos(a.dep));
  } else if (t === 'lote' || t === 'vaca') {
    const n = loteDe(id),
      f = rodeoDe(n),
      o = A.land.o[n],
      u = Pueblo.lotUse(n);
    if (t === 'vaca' || u === 'vacas') {
      c(
        'Cabezas de ganado del pueblo',
        cifra(h.herd),
        deH(x => x.herd),
        cifraEntera,
        3
      );
      k('Cada animal vale', montoEnPesos(Motor.headPrice(A)));
      const i = Motor.GOODS.findIndex(g => /Asado/.test(g.n));
      c(
        'Kilo de asado en el súper',
        montoEnPesos(A.ps[i]),
        deH(x => x.gp[i]),
        montoEnPesos,
        1
      );
    } else
      c(
        'Precio de un lote',
        montoEnPesos(A.land.p),
        deH(x => x.lp),
        montoEnPesos,
        1
      );
    k('Uso', iniciaEnMayuscula(u));
    k('La tierra es de', `<button class="lk" data-ir="${o}">${nombreDelDueno(o)}</button>`);
    k('Lo trabaja', faltaLugar(f) ? 'Nadie' : `<button class="lk" data-ir="${f}">${A.a[f].n}</button>`);
    if (!faltaLugar(f)) k('Arriendo por mes', o === f ? 'No paga: es suyo' : montoEnPesos(Motor.plotRent(A, n)));
    k('Rinde contra lo normal', porciento(0)((A.yl[f] || 1) * (A.shock.sequia ? 0.4 : 1) * 100));
    k('El lote vale', montoEnPesos(A.land.p));
  } else if (t === 'esc' || t === 'hosp' || t === 'comi') {
    const g = A.p.filter(p => p.job === 'gob' && Motor.place(p) === t),
      kids = A.p.filter(p => p.t === 'menor' && p.age >= 5).length;
    k('Personal', cifra(g.length));
    k('Sueldos por mes', montoEnPesos(Motor.sum(g.map(p => p.w))));
    {
      const ls = Motor.locales(A, t);
      if (ls.length > 1)
        ls.forEach((l, i) =>
          k(l.centro ? 'En el centro' : Motor.PUBLICO[t] + ' de barrio ' + i, l.emp + ' de personal, para ' + l.casas + ' casas')
        );
    }
    if (t === 'esc') {
      k('Alumnos', cifra(kids));
      k('Alumnos por docente', g.length ? cifra(kids / g.length) : 's/d');
      c(
        'Instrucción de quienes trabajan, de 0 a 100',
        cifra(h.edu),
        deH(x => x.edu),
        cifraEntera,
        3
      );
    }
    if (t === 'hosp') {
      c(
        'Personas enfermas',
        cifra(h.sick),
        deH(x => x.sick),
        cifraEntera,
        3,
        1
      );
      c(
        'Esperando turno',
        cifra(h.esp),
        deH(x => x.esp),
        cifraEntera,
        3,
        1
      );
      k('En tratamiento acá', cifra(A.p.filter(p => p.tx && p.tx.at === 'hosp').length));
      k('En tratamiento en la clínica', cifra(A.p.filter(p => p.tx && p.tx.at === 'clin').length));
    }
    if (t === 'comi') {
      c(
        'Autos en el pueblo',
        cifra(h.aut),
        deH(x => x.aut),
        cifraEntera,
        3
      );
      k('Multa por andar sin seguro', A.r.sob + '% de control');
    }
  } else if (t === 'censo') {
    c(
      'Habitantes',
      cifra(A.p.length),
      deH(x => x.pers),
      cifraEntera,
      3
    );
    c(
      'Hogares con computadora e internet',
      porciento(0)(h.compu),
      deH(x => x.compu),
      porciento(0),
      2
    );
    k('Hogares', cifra(Motor.hogaresHabitados(A).length));
    k('Nacieron', cifra(A.born));
    k('Murieron', cifra(A.dead.length));
    k('Se fueron', cifra(A.gone));
  } else if (t === 'cong') {
    k('Leyes vigentes', cifra(A.laws.length + Motor.leyesHoy(A).length));
    k('Sancionadas y derogadas', cifra(A.acts.length));
  } else if (t === 'aero') {
    k('De viaje hoy', cifra(A.p.filter(p => p.away).length));
    k('Viajes reservados', cifra(A.trips.length));
    c(
      'Dólares que se van por ganancias, viajes y ahorro',
      enDolares(h.giro),
      deH(x => x.giro),
      enDolares,
      1,
      1
    );
  } else if (t === 'calle') {
    k('Estado de las calles', porciento(0)(A.infra * 100));
    k('Autos que andan', cifra(Motor.hogaresHabitados(A).filter(x => Motor.autoAnda(A.a[x])).length));
    k('Obra pública por mes', montoEnPesos(A.r.obp));
    c(
      'Daños sin arreglar en casas y autos',
      montoEnPesos(h.dan || 0),
      deH(x => x.dan || 0),
      montoEnPesos,
      1,
      1
    );
    if (A.lic) k('Última licitación', A.lic.l.map((z, i) => `${i ? 'chica' : 'grande'}, ${A.a[z.w].n}`).join('; '));
  } else if (t === 'plaza') {
    c(
      'Producto del mes',
      montoEnPesos(h.gdpR),
      deH(x => x.gdpR),
      montoEnPesos,
      1
    );
    c(
      'Índice de precios',
      cifra(h.cpi),
      deH(x => x.cpi),
      cifraEntera,
      1
    );
    c(
      'Desempleo',
      porciento(0)(h.un),
      deH(x => x.un),
      porciento(0),
      2,
      1
    );
    c(
      'Sueldo promedio, a precios del comienzo',
      montoEnPesos(h.wr),
      deH(x => x.wr),
      montoEnPesos,
      1
    );
    c(
      'Dinero en cuentas',
      montoEnPesos(h.m2),
      deH(x => x.m2),
      montoEnPesos,
      1
    );
    c(
      'Desigualdad de ingresos (Gini)',
      cifra(h.gini, 2),
      deH(x => x.gini * 100),
      v => cifra(v / 100, 2),
      2
    );
    c(
      'Resultado del Estado',
      montoEnPesos(h.res),
      deH(x => x.res),
      montoEnPesos,
      1,
      1
    );
    c(
      'Precio del dólar',
      cotizacion(A.tc),
      deH(x => x.tc),
      cotizacion,
      1
    );
    k('Habitantes', cifra(A.p.length));
    k('Hogares', cifra(Motor.hogaresHabitados(A).length));
    k('Empresas y bancos', cifra([...Motor.firmas(A), ...Motor.BANKS].filter(f => !A.a[f].shut).length));
    k('Puestos sin cubrir', cifra(h.vac));
    filasDeLoQueFalta(k);
  }
  return { T, K };
}
const estado = p =>
  p.away
    ? 'De viaje'
    : p.tx
      ? `${p.tx.at ? 'En tratamiento en ' + (p.tx.at === 'hosp' ? 'el hospital' : 'la clínica') : 'Esperando turno'} por ${Motor.ILL[p.tx.k][0]}, faltan ${p.tx.n} semanas`
      : p.sick
        ? `${p.acc ? 'Recuperándose de un accidente' : 'Enfermedad'}, ${Math.ceil(p.sick / 30)} mes(es) más`
        : p.leave
          ? 'De licencia'
          : '';
// ───── los lugares que el pueblo no tiene, y lo que se quiso comprar ahí desde que empezó la partida ─────
const MONTO_QUE_SE_MUESTRA = 0.5; // menos que eso es un redondeo
const NO_ES_UNA_COMPRA = /^Exporta|^Turis/; // lo que paga el exterior
const NADIE_LO_INTENTA = ['telefonia', 'colectivo', 'clinica', 'seguros']; // sin ese lugar, las casas ni llegan a pagar: no queda anotado

function comprasQueNoHubo(lugar) {
  // no cuenta sueldos, alquileres ni dividendos
  const esCompra = concepto => concepto === 'Honorarios contables' || (!Motor.NOCOSA.test(concepto) && !NO_ES_UNA_COMPRA.test(concepto));
  const pagos = Object.entries((A.nohay || {})[lugar] || {});
  return Motor.sum(pagos.filter(([concepto]) => esCompra(concepto)).map(([, monto]) => monto));
}

function filasDeLoQueFalta(fila) {
  const nombre = lugar => Pueblo.LABEL[lugar] || A.a[lugar].n;
  const faltan = ((A.lug && A.lug.sin) || []).map(papel => Motor.PAPEL[papel]);
  const conBarrio = lugar => nombre(lugar) + (hayEnBarrio(lugar) ? ' (hay en los barrios)' : '');
  if (faltan.length) fila('Lugares que no hay', faltan.map(conBarrio).join(', '));

  const cerrados = Object.keys(A.nohay || {}).filter(lugar => !faltan.includes(lugar));
  for (const lugar of [...faltan, ...cerrados]) filaDeUnLugarQueFalta(fila, lugar, nombre(lugar), faltan.includes(lugar));
}

function filaDeUnLugarQueFalta(fila, lugar, nombre, nuncaEstuvo) {
  const papel = Motor.papelDe(lugar);
  // lo que vendía se trae de afuera por varios caminos y no queda anotado entero: se dice sin número
  if (Motor.TRAE.has(papel)) return fila(`Lo que vendía ${iniciaEnMinuscula(nombre)}`, 'Se trae de afuera, si alcanza para pagarlo');

  const monto = comprasQueNoHubo(lugar),
    sinLasCasas = NADIE_LO_INTENTA.includes(papel);
  const titulo = `Se quiso comprar en ${iniciaEnMinuscula(nombre)}, desde que empezaste`;
  if (monto > MONTO_QUE_SE_MUESTRA) {
    return fila(titulo, `${montoEnPesos(monto)}. No se consiguió${sinLasCasas ? '. No cuenta lo que habrían gastado las casas' : ''}`);
  }
  if (sinLasCasas && nuncaEstuvo) fila(titulo, 'No se mide: quien iba a gastar ahí ni lo intenta');
}

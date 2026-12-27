/* Economía Espejo · oficina: listados de gente y casas, los dos mundos, la Bolsa, la propiedad, la ciencia y los libros de cada empresa.
   Usa el mismo formato que paneles.js y suma sus paneles a PANEL. */
const nombreDelDueno = o => (o === 'gob' ? 'Estado' : o === 'ext' ? 'Gente de afuera' : A.a[o] ? A.a[o].n : 'Nadie'); // cómo se nombra a un dueño
const solapas = (k, l) =>
  `<div class="seg" role="group">${l.map(([v, n]) => `<button data-set="${k}:${v}" aria-pressed="${interfaz[k] === v}">${n}</button>`).join('')}</div>`;
const tabla = (cab, f, big) =>
  `<div class="scroll"><table${big ? ' class="big"' : ''}><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${f.map(r => `<tr${r.k ? ` class="${r.k}"` : ''}>${(r.c || r).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const enlaceA = (id, n) => `<button class="lk" data-ir="${id}">${n}</button>`,
  plano1 = s =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

// ───── gente y casas ─────
const verGente = () =>
  solapas('gt', [
    ['p', 'Personas'],
    ['h', 'Casas'],
    ['g', 'Grafo de vínculos']
  ]);
const ORDP = {
    ap: ['Apellido', (a, b) => (a.ap + a.n).localeCompare(b.ap + b.n)],
    su: ['Sueldo', (a, b) => (b.w || 0) - (a.w || 0)],
    ed: ['Edad', (a, b) => b.age - a.age]
  },
  ORDH = {
    n: ['Apellido', (a, b) => A.a[a].n.localeCompare(A.a[b].n)],
    y: ['Ingreso', (a, b) => A.a[b].y - A.a[a].y],
    w: ['Patrimonio', (a, b) => Motor.wealth(A, b) - Motor.wealth(A, a)],
    np: ['Habitantes', (a, b) => A.a[b].np - A.a[a].np]
  };

// ───── dos mundos: una línea que se abre en dos ─────
const MED = {
  hogar: [
    ['Patrimonio', (W, h) => Motor.wealth(W, h)],
    [
      'Ahorros',
      (W, h) => {
        const a = W.a[h];
        return a.dep + (a.cash || 0) + (a.froz || 0) + (a.usd || 0) * W.tc;
      }
    ],
    ['Ingreso del mes', (W, h) => W.a[h].y || 0],
    [
      'Deudas',
      (W, h) => {
        const a = W.a[h];
        return a.loan + a.hipo + (a.card || 0);
      }
    ]
  ],
  empresa: [
    ['Resultado del mes', (W, f) => (W.lib[f] && W.lib[f].p ? W.lib[f].p.R : 0)],
    ['Ventas del mes', (W, f) => W.a[f].rev || 0],
    ['En caja', (W, f) => W.a[f].dep],
    [
      'Patrimonio en los libros',
      (W, f) => {
        const h = W.lib[f] && W.lib[f].h.at(-1);
        return h ? h[5] : 0;
      }
    ]
  ]
};
const claveDe = id => (id === 'plaza' || !tipo(id) ? 'plaza' : id);
function medidas(id) {
  // qué se puede mirar de cada uno: primero lo semanal, después lo que se mide una vez por mes
  const l =
      id === 'plaza'
        ? GRAL.map((g, i) => ({ n: g[0], f: g[1], m: g[2], s: gral(i)[3], sem: 1 }))
        : series(id).map(([n, f, m, s]) => ({ n: n.split(': ')[0], f, m, s, sem: 1 })),
    v = new Set(l.map(x => x.n));
  for (const [n, , s, f, m] of tablero(id).T)
    if (s && !v.has(n) && !(n === 'Ingreso del mes' && v.has('Ingreso')) && !(n === 'Ventas del mes' && v.has('Ventas del mes')))
      l.push({ n, f, m, s });
  const i = l.findIndex(x => /^Patrimonio/.test(x.n));
  if (i > 0) l.unshift(...l.splice(i, 1));
  return l;
}
// solapas de cada panel: con tantos nombres como títulos, lo que va antes del primero queda siempre a la vista; con uno más, es la primera solapa
const PEST = {
  balanza: ['Qué entra y qué sale', 'Góndola', 'Servicios', 'Insumos', 'Reglas'],
  evol: [
    'Producción',
    'Precios',
    'Otras monedas',
    'Hogares',
    'Casas y tierra',
    'Estado',
    'Bolsa y ciencia',
    'Luz, agua y gas',
    'Afuera',
    'Detalle'
  ],
  exps: 1,
  leyes: ['Escribir una', 'Vigentes', 'Decisiones', 'Ya armadas'],
  reglas: ['Por lugar', 'Automáticas'],
  gond: ['Precios', 'Inflación de cada hogar'],
  oficios: ['Sueldos', 'Probar'],
  comunidad: ['Comparar', 'Quiénes', 'Cuánto se comparte', 'Hogares'],
  censo: ['Población', 'Hogares', 'Trabajo', 'Producción'],
  cap: ['Crédito', 'Dueños de afuera', 'Tierras'],
  sup: ['Precios y cuentas', 'Cómo reacciona cada uno'],
  bolsa: ['Acciones', 'Granos', 'Operaciones', 'Conducta'],
  prop: ['Hoy', 'Cambiar la regla', 'Cuánto se trabaja', 'Empresas'],
  aju: ['Productos', 'Servicios'],
  cie: ['El instituto', 'Avances', 'Reglas'],
  dos: ['El gráfico', 'Quién quedó con más']
};
function enSolapas(f, k, L) {
  // reparte lo que ya está dibujado en solapas; las que no se ven no se calculan
  let S = [...f.querySelectorAll(':scope > section[data-t]')];
  const cab = f.querySelector(':scope > .cab'),
    T = document.createElement('div');
  T.className = 'tabs';
  T.setAttribute('role', 'group');
  if (!S.length) {
    if (!L) return;
    const c = [...f.children].filter(e => e !== cab),
      n = c.filter(e => e.tagName === 'H3').length,
      nom = L === 1 ? null : L;
    let s = null,
      i = 0;
    const nueva = t => {
      s = document.createElement('section');
      s.dataset.t = t;
      f.append(s);
      S.push(s);
    };
    if (nom && nom.length > n) nueva(nom[i++]);
    for (const e of c) {
      if (e.tagName === 'H3') {
        nueva(nom ? nom[i++] : e.textContent);
        e.hidden = !nom || plano1(e.textContent) === plano1(s.dataset.t);
      }
      if (s) s.append(e);
    }
  }
  if (S.length < 2) return;
  const v = S.find(s => s.dataset.t === interfaz.tb[k]) || S[0];
  for (const s of S) {
    s.hidden = s !== v;
    const b = document.createElement('button');
    b.dataset.tb = k + ':' + s.dataset.t;
    b.textContent = s.dataset.t;
    b.setAttribute('aria-pressed', s === v);
    T.append(b);
  }
  S[0].before(T);
}
function bifurca() {
  const id = claveDe(interfaz.dq || 'plaza'),
    l = medidas(id),
    q = l.find(x => x.n === interfaz.dm) || l[0];
  if (!q) return '<p class="mut">De esto no hay una medida para comparar.</p>';
  const r = separados[interfaz.vs],
    a = q.s(A),
    b = B ? q.s(B) : null,
    br = B ? (q.sem ? r.d : mesConParte(r.d)) : 1e9,
    ult = a.length ? a.at(-1)[0] : 0,
    ini = q.sem ? inicio() : mesConParte(inicio()) - 1,
    d0 = a.length ? Math.max(a[0][0], Math.min(ini, ult)) : 0,
    med = enVivo(),
    w = Math.max(300, Math.min(600, $('ficha').clientWidth - 38));
  const va = a.length ? a.at(-1)[1] : 0,
    vb = b && b.length ? b.at(-1)[1] : null,
    z = vb === null ? '' : difer(va, vb, q.m),
    sube = va > vb;
  return (
    `<label class="mut" for="dm">Qué mirar</label><select id="dm" data-ui="dm">${opcionesHtml(
      l.map(x => [x.n, x.n]),
      q.n
    )}</select>${figura('dos', `${q.n}${id === 'plaza' ? '' : ' de ' + NAME(id)}`, { a, b, f: q.f, m: q.m, d0, br, w, h: Math.round(w * 0.5), fecha: q.sem ? fechaConAno : mesYAno, big: 1, med, cu: B ? fechaConAno(r.d) : '' })}` +
    (vb === null
      ? '<p>Todavía hay un solo mundo. Hacé un cambio en el mapa o elegí un experimento, y desde ese día la línea se abre en dos.</p>'
      : `<p>${z === 'igual' ? `Hoy da lo mismo en los dos mundos: ${q.f(va)}.` : `En tu pueblo, ${q.f(va)}. Sin ${interfaz.vs === 'antes' ? 'el cambio' : 'tus cambios'}, ${q.f(vb)}. ${sube ? 'Más' : 'Menos'} que en el otro mundo: <b>${z}</b>.`}${q.sem ? '' : ' Esto se mide una vez por mes.'}</p>`)
  );
}
function divide() {
  // quién quedó con más y quién con menos que en el otro mundo
  if (!B || B.day !== A.day) return B ? '<p class="mut">Poniendo al día al otro pueblo…</p>' : '';
  const e = interfaz.dt === 'e',
    L = MED[e ? 'empresa' : 'hogar'],
    k = L.find(x => x[0] === interfaz.dv) || L[0],
    ids = e ? Motor.firmas(A).filter(f => !A.a[f].shut || !B.a[f].shut) : Motor.hogares(A).filter(h => A.a[h].np || B.a[h].np),
    v = ids.map(id => {
      const i = e ? !A.a[id].shut : !!A.a[id].np,
        j = e ? !B.a[id].shut : !!B.a[id].np;
      return [id, i && j ? k[1](A, id) - k[1](B, id) : null, i];
    }),
    ok = v.filter(x => x[1] !== null).sort((x, y) => y[1] - x[1]),
    no = v.filter(x => x[1] === null),
    ab = ok.map(x => Math.abs(x[1])).sort((x, y) => y - x),
    m = Math.max(1, ab[0] > 3 * (ab[3] || 0) && ab[3] > 3 ? ab[3] * 1.3 : ab[0] || 1),
    t = 3,
    mas = ok.filter(x => x[1] > t).length,
    men = ok.filter(x => x[1] < -t).length;
  return `<div class="g2"><label class="mut">De quiénes<select data-ui="dt">${opcionesHtml(
    [
      ['h', 'Casas'],
      ['e', 'Empresas']
    ],
    interfaz.dt
  )}</select></label><label class="mut">Qué comparar<select data-ui="dv">${opcionesHtml(
    L.map(x => [x[0], x[0]]),
    k[0]
  )}</select></label></div><p><b>${mas}</b> con más que en el otro mundo, <b>${men}</b> con menos y <b>${ok.length - mas - men}</b> igual.</p>
    <ul class="dv">${ok.map(([id, x]) => `<li>${`<button class="lk" data-dq="${id}">${A.a[id].n}</button>`}<span class="ej"><i class="${x < 0 ? 'me' : 'ma'}${Math.abs(x) > m ? ' cor' : ''}" style="width:${Math.min(1, Math.abs(x) / m) * 50}%"></i></span><b>${Math.abs(x) <= t ? 'igual' : montoConSigno(x)}</b></li>`).join('')}</ul>${ab[0] > m ? '<p class="mut">Las barras que terminan cortadas siguen más allá: mirá el número.</p>' : ''}${no.length ? `<p class="mut">Están en un solo mundo: ${no.map(([id, , i]) => `${(i ? A : B).a[id].n} (${i ? 'en el tuyo' : 'en el otro'})`).join(', ')}.</p>` : ''}`;
}

// ───── Bolsa ─────
const accion = (W, f) => W.bol.p[f] / (W.bol.n[f] || 1e4),
  pasa = (h, n) => (h && h.length > 1 ? (h.at(-1) / h[Math.max(0, h.length - 1 - n)] - 1) * 100 : 0);
const RUEDA = () =>
  A.pro.reg !== 'priv' ? '<p>No hay acciones para comprar ni vender: las empresas no tienen dueños particulares.</p>' : '';
const semanas = (h, k = 1) => (h || []).map((x, i) => [i - h.length + 1, x * k]),
  hace = x => (x > -0.5 ? 'esta semana' : `hace ${cifra(-x)} ${-x < 1.5 ? 'semana' : 'semanas'}`);

// ───── libros ─────
const chica = f => Motor.empleadosDe(A, f).length <= 2,
  GR0 = { AC: 'Se puede usar pronto', AN: 'Queda por años', PA: 'Lo que debe', PN: 'Lo que es de los dueños' };
const cierreDe = L => `Mes cerrado el ${fechaCompleta(L.p.d)}`;
const LIBROS = {
  res: (f, L) => {
    const r = L.p.r,
      P = L.h,
      V = r.ven || 0,
      c = k => Motor.ctn(f, k),
      g = Object.keys(r)
        .filter(k => Motor.CTA[k][1] === 'GA' && !['cmv', 'iga'].includes(k) && Math.abs(r[k]) > 0.5)
        .sort((x, y) => r[x] - r[y]),
      br = V + (r.cmv || 0),
      antes = Motor.sum(
        Object.keys(r)
          .filter(k => k !== 'iga')
          .map(k => r[k])
      ),
      fil = (n, x, k) => ({ k, c: [n, montoEnPesos(x), V > 1 ? cifra((x / V) * 100, 1) + '%' : ''] });
    const T = [
      fil(c('ven') + (f === 'bn' || f === 'bs' ? '' : ', sin IVA'), V, 'tot'),
      fil(c('cmv'), r.cmv || 0),
      fil('Ganancia bruta', br, 'tot'),
      ...g.map(k => fil(c(k), r[k])),
      ...['oin', 'exi', 'ten'].filter(k => Math.abs(r[k] || 0) > 0.5).map(k => fil(c(k), r[k])),
      fil('Resultado antes de impuesto', antes, 'tot'),
      fil(c('iga'), r.iga || 0),
      fil('Resultado del mes', L.p.R, 'tot')
    ];
    return (
      tabla(['', 'Pesos', 'Cada $ 100 que vende'], T) +
      (P.length > 1
        ? `<div class="figs">${figura('l_v', 'Ventas por mes', { a: P.map(h => [Motor.cal(h[0]).n, h[1]]), f: montoEnPesos, m: 1, d0: Motor.cal(P[0][0]).n, br: 1e9, fecha: mesYAno, cero: 1 })}${figura('l_r', 'Resultado por mes', { a: P.map(h => [Motor.cal(h[0]).n, h[4]]), f: montoEnPesos, m: 1, d0: Motor.cal(P[0][0]).n, br: 1e9, fecha: mesYAno, cero: 1 })}</div><p>En los últimos ${Math.min(12, P.length)} meses ${Motor.sum(P.slice(-12).map(h => h[4])) >= 0 ? 'ganó' : 'perdió'} <b>${montoEnPesos(Math.abs(Motor.sum(P.slice(-12).map(h => h[4]))))}</b>.</p>`
        : '')
    );
  },
  bal: (f, L) => {
    const b = L.p.bal,
      G = g => Object.keys(b).filter(k => Motor.CTA[k][1] === g),
      s = g => (g === 'PA' || g === 'PN' ? -1 : 1),
      blo = (gs, t, extra = []) => {
        const F = [];
        let T = 0;
        for (const g of gs) {
          const l = G(g)
            .map(k => [Motor.ctn(f, k), b[k] * s(g)])
            .concat(g === 'PN' ? extra : [])
            .filter(x => Math.abs(x[1]) > 0.5);
          if (!l.length) continue;
          F.push({ k: 'sub', c: [GR0[g], ''] });
          for (const [n, x] of l) {
            F.push([n, montoEnPesos(x)]);
            T += x;
          }
        }
        F.push({ k: 'tot', c: [t, montoEnPesos(T)] });
        return [F, T];
      },
      [a, ta] = blo(['AC', 'AN'], 'Total del activo'),
      [p, tp] = blo(['PA', 'PN'], 'Total del pasivo y el patrimonio', [['Resultado del mes', L.p.R]]);
    return `<h4>Activo: lo que tiene</h4>${tabla(['', 'Pesos'], a)}<h4>Pasivo y patrimonio: de dónde salió</h4>${tabla(['', 'Pesos'], p)}<p class="mut">${Math.abs(ta - tp) < 0.01 && L.p.dif < 0.01 ? 'Los dos totales dan lo mismo, y la caja de los libros coincide con la plata que la empresa tiene de verdad.' : 'Diferencia: ' + montoEnPesos(Math.max(Math.abs(ta - tp), L.p.dif))}</p>`;
  },
  dia: (f, L) => {
    const S = chica(f),
      l = L.m.map(m => m.slice()).reverse(),
      h = l.length < 12 && L.p ? l.concat(L.p.asi.slice().reverse()) : l,
      F = h.filter(m => !S || m[2] === 'ban' || m[3] === 'ban').slice(0, 80);
    if (!F.length) return '<p class="mut">Todavía no hay asientos.</p>';
    return S
      ? `<p class="mut">Un negocio chico alcanza con anotar qué entró y qué salió de la caja.</p>` +
          tabla(
            ['Fecha y concepto', 'Entró', 'Salió'],
            F.map(m => [
              `<small class="mut">${fechaCorta(m[0])}</small> ${m[1]}`,
              m[2] === 'ban' ? montoEnPesos(m[4]) : '',
              m[3] === 'ban' ? montoEnPesos(m[4]) : ''
            ])
          )
      : `<p class="mut">Cada operación se anota dos veces: a dónde fue la plata (debe) y de dónde salió (haber). Las iguales de un mismo día van juntas.</p>` +
          tabla(
            ['Fecha y cuentas', 'Debe', 'Haber'],
            F.flatMap(m => [
              { k: 'sub', c: [`${fechaCorta(m[0])}: ${m[1]}`, '', ''] },
              [Motor.ctn(f, m[2]), montoEnPesos(m[4]), ''],
              [`<span class="sang">a ${Motor.ctn(f, m[3])}</span>`, '', montoEnPesos(m[4])]
            ])
          );
  },
  may: (f, L) => {
    const m = L.p.may,
      k = Object.keys(m).sort((x, y) => Object.keys(Motor.CTA).indexOf(x) - Object.keys(Motor.CTA).indexOf(y)),
      D = Motor.sum(k.map(c => m[c][1])),
      H = Motor.sum(k.map(c => m[c][2])),
      sel = k.includes(interfaz.cu) ? interfaz.cu : 'ban',
      mov = L.p.asi
        .filter(x => x[2] === sel || x[3] === sel)
        .slice(-40)
        .reverse();
    return (
      `<p class="mut">Todos los movimientos del mes, cuenta por cuenta. Lo que se debe y lo que es de los dueños va con signo menos.</p>` +
      tabla(
        ['Cuenta', 'Al empezar', 'Debe', 'Haber', 'Al cerrar'],
        [
          ...k.map(c => [
            `<button class="lk" data-set="cu:${c}" aria-pressed="${c === sel}">${Motor.ctn(f, c)}</button>`,
            ...m[c].map(x => montoEnPesos(x))
          ]),
          { k: 'tot', c: ['Suma', '', montoEnPesos(D), montoEnPesos(H), Math.abs(D - H) < 0.05 ? 'iguales' : montoEnPesos(D - H)] }
        ]
      ) +
      `<h4>${Motor.ctn(f, sel)}, movimiento por movimiento</h4>` +
      tabla(
        ['Fecha y concepto', 'Debe', 'Haber'],
        mov.map(x => [
          `<small class="mut">${fechaCorta(x[0])}</small> ${x[1]}`,
          x[2] === sel ? montoEnPesos(x[4]) : '',
          x[3] === sel ? montoEnPesos(x[4]) : ''
        ])
      )
    );
  },
  cos: (f, L) => {
    const c = Motor.costos(A, f),
      iva = 1 + A.r.iva / 100;
    let h = `${listaDeDatos([
      ['Vendió, sin IVA', montoEnPesos(c.v)],
      ['Costos que suben cuando vende más', montoEnPesos(c.va)],
      ['Costos fijos: los paga aunque no venda', montoEnPesos(c.fi)],
      ['De cada $ 100 vendidos, le quedan para pagar los fijos', c.v > 1 ? '$ ' + cifra(c.mc * 100) : 's/d'],
      ['Tiene que vender por mes para no perder', c.eq === null ? 'Con estos precios no le alcanza vendiendo más' : montoEnPesos(c.eq)],
      ['Vendió por encima de eso', c.eq === null || c.v < 1 ? 's/d' : conSigno((c.v / c.eq - 1) * 100, 0) + '%']
    ])}<p class="mut">Son los números del último mes. En un mes con aguinaldo o arreglos, los costos fijos suben.</p>`;
    if (f === 'super' || f === 'dist') {
      const su = f === 'super',
        l = Motor.GOODS.map((g, i) => {
          const p = su ? A.ps[i] / iva : A.pd[i],
            k = su ? A.pd[i] : A.a.dist.cost[i],
            q = su ? A.hist.at(-1).gq[i] : null;
          return [g, p, k, q];
        }),
        fx = c.v > 1 ? c.fi / c.v : 0;
      h +=
        `<h4>Producto por producto</h4>` +
        tabla(
          ['Producto', 'Lo vende a', 'Le cuesta', 'Le deja', 'Con su parte de los fijos'],
          l.map(([g, p, k]) => [
            `${g.n} <small class="mut">${g.u}</small>`,
            montoEnPesos(p),
            montoEnPesos(k),
            montoEnPesos(p - k),
            `<span class="${p - k - p * fx < 0 ? 'neg' : ''}">${montoEnPesos(p - k - p * fx)}</span>`
          ]),
          1
        ) +
        `<p class="mut">Precios sin IVA. Los costos fijos se reparten según cuánto vale cada venta: es una convención, no un dato.</p>`;
    } else if (f === 'obra' || f === 'obr2')
      h += `<h4>Hacer una casa común</h4>${listaDeDatos([
        ['Lo que cobra', montoEnPesos(Motor.costoDeObra(A))],
        ['Materiales, cerca de', montoEnPesos(Motor.costoDeObra(A) * 0.34)],
        ['Queda para sueldos, gastos y ganancia', montoEnPesos(Motor.costoDeObra(A) * 0.66)]
      ])}`;
    else if (f === 'hidro')
      h += `<h4>Litro de nafta</h4>${listaDeDatos([
        ['Lo vende a', '$ ' + cifra((A.pf * Motor.PESO) / 19.1)],
        ['Le cuesta producirlo, con todos los gastos', c.v > 1 ? '$ ' + cifra((((A.pf * Motor.PESO) / 19.1) * (c.va + c.fi)) / c.v) : 's/d']
      ])}`;
    else if (f === 'estan')
      h += `<h4>Granos y hacienda</h4>${listaDeDatos([
        ['Un animal vale', montoEnPesos(Motor.headPrice(A))],
        ['El grano, contra lo que paga el puerto', conSigno((A.bol.gr.p / Motor.parity(A) - 1) * 100, 0) + '%']
      ])}`;
    else if (c.v > 1) h += `<p>De cada $ 100 que cobra, $ ${cifra(((c.va + c.fi) / c.v) * 100)} se van en costos.</p>`;
    return h;
  }
};

// ───── precio o cantidad ─────
const AJN = [
    [0, 'Cantidad'],
    [50, 'Un poco de cada uno'],
    [100, 'Precio']
  ],
  ajs = k => `<select data-aj="${k}" aria-label="Cómo ajusta">${opcionesHtml(AJN, Motor.adj(A, k))}</select>`;
function fueron(x) {
  // en una frase, qué se movió más
  if (!x) return 's/d';
  if (x.f > (x.fp ? 2 : 10)) return x.fp ? `Faltó ${cifra(x.f)}%` : `Faltó en ${cifra(x.f)} compras`;
  const p = Math.abs(x.p),
    q = Math.abs(x.q);
  if (p < 1.5 && q < 3) return 'Casi nada';
  return p > q ? 'El precio' : 'La cantidad';
}
const filasAj = l =>
    tabla(
      ['Ajusta por', 'Precio', 'Cantidad', 'Qué se movió más'],
      l.map(([k, n]) => {
        const x = Motor.movio(A, k, B);
        return [
          `<span class="ajf"><b>${n}</b>${ajs(k)}</span>`,
          x ? conSigno(x.p, 1) + '%' : 's/d',
          x ? conSigno(x.q, 0) + '%' : 's/d',
          fueron(x) + (x && x.im > 5 ? `<br><small class="mut">${x.im > 97 ? 'Todo' : cifra(x.im) + '%'} vino de afuera</small>` : '')
        ];
      }),
      1
    ),
  todosAj = k =>
    `<div class="seg" role="group" aria-label="Todos a la vez">${AJN.map(([v, n]) => `<button data-ajt="${k}:${v}">${n}</button>`).join('')}</div>`;

Object.assign(PANEL, {
  aju: {
    t: 'Precio o cantidad',
    w: 1,
    html: () =>
      `<p>Si piden más de lo que hay, algo se tiene que mover. Por precio: sube hasta que alcanza, y compra quien puede pagarlo. Por cantidad: el precio no reacciona a lo que falta, y alguien se queda sin comprar. Los costos pasan al precio igual.</p><p class="mut">${B ? 'Los cambios son contra el otro mundo.' : 'Los cambios son contra tres meses atrás.'}</p><h3>Productos</h3><p class="mut">Todos a la vez</p>${todosAj('g')}${huecoVivo('g')}<h3>Servicios</h3><p class="mut">Todos a la vez</p>${todosAj('s')}${huecoVivo('s')}<p class="mut">La luz tiene tarifa del Estado: si elegís precio, lo que cuesta comprar energía afuera pasa a la factura. El agua no está porque su tarifa la fija el Estado.</p>`,
    din: {
      g: () => filasAj(Motor.AJUSTES_POSIBLES.goods()),
      s: () => filasAj(Motor.AJUSTES_POSIBLES.serv().map(f => [f, Pueblo.LABEL[f] || A.a[f].n]))
    }
  },
  gente: {
    t: 'Personas y casas',
    w: 1,
    html: () =>
      `${verGente()}<div class="g2 fil"><label class="mut">Filtrar<input id="gf" type="search" placeholder="Nombre, oficio o lugar" value="${interfaz.gf || ''}" autocomplete="off"></label><label class="mut">Ordenar por<select data-ui="${interfaz.gt === 'h' ? 'oh' : 'op'}">${opcionesHtml(
        Object.entries(interfaz.gt === 'h' ? ORDH : ORDP).map(([k, x]) => [k, x[0]]),
        interfaz.gt === 'h' ? interfaz.oh : interfaz.op
      )}</select></label></div>${huecoVivo('l')}`,
    din: {
      l: () => {
        const q = plano1(interfaz.gf || '');
        if (interfaz.gt === 'h') {
          const l = Motor.hogaresHabitados(A)
            .filter(h => plano1([A.a[h].n, ...A.p.filter(p => p.h === h).map(p => p.n)].join(' ')).includes(q))
            .sort(ORDH[interfaz.oh][1]);
          return (
            `<p class="mut">${l.length} casas con gente. Tocá una para abrir su tablero.</p>` +
            tabla(
              ['Casa', 'Viven', 'Ingreso', 'Ahorros', 'Patrimonio'],
              l.map(h => {
                const a = A.a[h];
                return [enlaceA(h, a.n), a.np, montoEnPesos(a.y), montoEnPesos(MED.hogar[1][1](A, h)), montoEnPesos(Motor.wealth(A, h))];
              })
            )
          );
        }
        const l = A.p
          .filter(p => plano1(`${nombreCompleto(p)} ${p.pos} ${p.job ? dondeTrabaja(p) : ''}`).includes(q))
          .sort(ORDP[interfaz.op][1]);
        return (
          `<p class="mut">${l.length} personas. Tocá una para abrir su tablero y verla en el mapa.</p>` +
          tabla(
            ['Persona', 'Edad', 'A qué se dedica', 'Sueldo'],
            l.map(p => [
              enlaceA('p' + p.id, nombreCompleto(p)),
              p.fijo ? '' : p.age,
              `<span class="ocu">${p.pos}${p.job ? ', ' + dondeTrabaja(p) : ''}</span>`,
              p.job ? montoEnPesos(p.w) : ''
            ])
          )
        );
      }
    }
  },
  dos: {
    t: 'Dos mundos',
    w: 1,
    html: () =>
      `<p class="mut">El día que cambiás algo, el pueblo se copia: uno sigue con el cambio y el otro sin él. Todo lo que se separe desde ese día viene del cambio.</p>${huecoVivo('vs')}<label class="mut" for="dq">A quién mirar</label><select id="dq" data-ui="dq"><option value="plaza">Todo el pueblo</option><optgroup label="Casas">${opcionesHtml(
        Motor.hogaresHabitados(A)
          .map(h => [h, A.a[h].n])
          .sort((x, y) => x[1].localeCompare(y[1])),
        interfaz.dq
      )}</optgroup><optgroup label="Personas">${opcionesHtml(
        A.p
          .filter(p => p.age >= 18)
          .map(p => ['p' + p.id, nombreCompleto(p)])
          .sort((x, y) => x[1].localeCompare(y[1])),
        interfaz.dq
      )}</optgroup><optgroup label="Empresas, bancos y Estado">${opcionesHtml(
        [...Motor.firmas(A), ...Motor.BANKS, 'gob', 'bc', 'igl']
          .filter(f => !A.a[f].shut)
          .map(f => [f, A.a[f].n])
          .sort((x, y) => x[1].localeCompare(y[1])),
        interfaz.dq
      )}</optgroup></select>${huecoVivo('graf')}<div class="act"><button data-mas="90">Adelantar 3 meses</button><button data-mas="365">Adelantar 1 año</button><button data-p="exps">Hacer un experimento</button></div><h3>Quién quedó con más y quién con menos</h3>${huecoVivo('div')}`,
    din: { vs: () => vsHtml(), graf: () => bifurca(), div: () => divide() || '<p class="mut">Aparece cuando haya dos mundos.</p>' }
  },
  bolsa: {
    t: 'Bolsa de Comercio',
    w: 1,
    html: () =>
      `<p class="mut">Una rueda por semana, los viernes. Nadie fija el precio: sube si hay más plata queriendo comprar que vender, y baja al revés.</p><h3>Acciones</h3>${huecoVivo('ac')}<div class="act"><button data-abre="bolsa">Ir al edificio y operar</button></div><h3>Granos</h3>${huecoVivo('gr')}<h3>Últimas operaciones</h3>${huecoVivo('op')}<h3>Cómo se comportan</h3>${palancasHtml(['s_mom', 's_exp'])}`,
    din: {
      ac: () => {
        const l = Object.keys(A.bol.on).filter(f => Motor.listed(A, f));
        return (
          RUEDA() ||
          (A.hist.length > 1
            ? `<div class="figs">${mesFig('ix', ...CAMBIOS_MEDIDOS.find(c => c[0] === 'ix').slice(1))}${mesFig('vb', ...CAMBIOS_MEDIDOS.find(c => c[0] === 'vb').slice(1))}</div>`
            : '') +
            tabla(
              ['Empresa', 'Una acción', 'En el mes', 'En el año', 'Querían comprar', 'Querían vender'],
              l.map(f => {
                const h = A.bol.h[f],
                  o = A.bol.o[f] || [0, 0],
                  c = x => `<span class="${x > 0.05 ? 'pos' : x < -0.05 ? 'neg' : ''}">${conSigno(x, 1) || '0'}%</span>`;
                return [
                  enlaceA(f, A.a[f].n),
                  montoEnPesos(accion(A, f)),
                  c(pasa(h, 4)),
                  c(pasa(h, 52)),
                  montoEnPesos(o[0]),
                  montoEnPesos(o[1])
                ];
              })
            ) +
            `<p class="mut">Cada empresa empezó con 10.000 acciones. Cada casa le pone su propio valor según lo que la empresa tiene y gana, cuánto paga el banco, si viene subiendo y su ánimo.</p>`
        );
      },
      gr: () => {
        const G = A.bol.gr,
          h = semanas(G.h.slice(-104), 100 / Motor.parity(A)),
          a = Object.values({ 0: h })[0];
        return `<p>Lo que la aceitera le paga hoy a la estancia: <b>${cifra((G.p / Motor.parity(A)) * 100)}</b> por cada 100 que se cobran exportando el grano.${G.fwd ? ` La cosecha está vendida por adelantado: faltan ${G.fwd.left} meses a ${cifra((G.fwd.p / Motor.parity(A)) * 100)}.` : ''}</p>${a.length > 2 ? `<div class="figs">${figura('gra', 'Precio del grano, si exportar paga 100', { a, f: v => cifra(v), m: 2, d0: a[0][0], br: 1e9, fecha: hace })}</div>` : ''}${listaDeDatos(
          [
            ['Granos guardados en los silos', cifra(A.silo)],
            ['Un animal de la estancia', montoEnPesos(Motor.headPrice(A))]
          ]
        )}`;
      },
      op: () => {
        const l = A.bol.ops.slice(0, 14);
        return l.length
          ? lista(
              l,
              o =>
                `<li><span>${A.a[o.f].n}<br><small class="mut">${fechaCorta(o.d)}: ${nombreDelDueno(o.s)} le vendió a ${nombreDelDueno(o.b)}</small></span><b>${montoEnPesos(o.x)}</b></li>`
            )
          : '<p class="mut">Todavía no hubo operaciones.</p>';
      }
    }
  },
  prop: {
    t: 'Propiedad',
    w: 1,
    html: () =>
      `<p class="mut">De quién son las empresas, la tierra y las casas. Cambiar la regla no cambia lo que la gente quiere ni cuánto sabe: cambia quién cobra, quién decide y quién arriesga.</p>${huecoVivo('hoy')}<h3>Cambiar la regla para todo el pueblo</h3><div class="g2"><label class="mut">Cuánto cobran los dueños de antes<select id="ppc">${opcionesHtml(
        [
          [0, 'Nada'],
          [50, 'La mitad de lo que vale'],
          [100, 'Todo lo que vale']
        ],
        0
      )}</select></label><label class="mut">Si se vuelve a la propiedad privada<select id="pho">${opcionesHtml(
        [
          ['antes', 'A los dueños de antes'],
          ['todos', 'En partes iguales para todos']
        ],
        'antes'
      )}</select></label></div>${huecoVivo('reg')}<h3>Cuánto se trabaja según de quién es</h3><p class="mut">Nadie lo sabe con certeza, y el resultado depende mucho de esto. Al comienzo da lo mismo de quién sea la empresa: cambialo y compará.</p>${palancasHtml(['ren_e', 'ren_t', 'gan_e', 's_exp'])}<h3>De quién es cada empresa</h3><p class="mut">Para expropiar o vender una sola, tocala.</p>${huecoVivo('emp')}`,
    din: {
      hoy: () => {
        const n = f => A.own[f],
          F = [...Motor.firmas(A), ...Motor.BANKS].filter(f => !A.a[f].shut),
          e = F.filter(f => (n(f).gob || 0) > 0.5 && !A.pro.wk[f]).length,
          w = F.filter(f => A.pro.wk[f]).length,
          c = Motor.hogares(A).filter(h => A.a[h].np && h !== 'h19'),
          s = c.filter(h => A.a[h].prop === h).length,
          g = c.filter(h => A.a[h].prop === 'gob').length;
        return listaDeDatos([
          ['Regla de hoy', Motor.REG[A.pro.reg][0]],
          ['Empresas y bancos', `${F.length - e - w} de particulares, ${e} del Estado, ${w} de quienes trabajan ahí`],
          ['Casas donde vive su dueño', `${s} de ${c.length}`],
          ['Casas del Estado', cifra(g)],
          ['Lotes de campo del Estado', `${A.land.o.filter(o => o === 'gob').length} de ${A.land.o.length}`],
          ['Miedo a otra expropiación, de 0 a 100', cifra(Motor.risk(A) * 100)]
        ]);
      },
      reg: () =>
        `<div class="exp">${Object.entries(Motor.REG)
          .map(
            ([k, r]) =>
              `<button data-reg="${k}" aria-pressed="${A.pro.reg === k}">${r[0]}${A.pro.reg === k ? ' (la de hoy)' : ''}<span>${r[1]}</span></button>`
          )
          .join('')}</div>`,
      emp: () =>
        tabla(
          ['Empresa', 'De quién es', 'Vale'],
          [...Motor.firmas(A), ...Motor.BANKS]
            .filter(f => !A.a[f].shut)
            .map(f => [
              enlaceA(f, A.a[f].n),
              `<span class="ocu">${
                A.pro.wk[f]
                  ? 'Quienes trabajan ahí'
                  : Object.entries(A.own[f])
                      .filter(x => x[1] > 0.004)
                      .sort((x, y) => y[1] - x[1])
                      .slice(0, 3)
                      .map(([o, v]) => `${nombreDelDueno(o)} ${cifra(v * 100)}%`)
                      .join(', ')
              }</span>`,
              montoEnPesos(Motor.firmVal(A, f))
            ])
        )
    }
  },
  cie: {
    t: 'Ciencia y técnica',
    html: () =>
      `<p class="mut">El instituto investiga todos los meses. Con más gente y mejores equipos se acerca antes a un resultado, pero cuándo llega no se sabe. Después, cada avance tarda en llegar a todos.</p>${huecoVivo('es')}<div class="act"><button data-abre="inst">Ir al instituto</button></div><h3>Qué se puede llegar a descubrir</h3>${huecoVivo('av')}<h3>Reglas</h3>${palancasHtml(['cie', 's_ava', 's_dif'])}`,
    din: {
      es: () => {
        const S = A.sci,
          n = A.p.filter(p => Motor.place(p) === 'inst').length;
        return listaDeDatos([
          ['Investigan', cifra(n) + (n === 1 ? ' persona' : ' personas')],
          ['Gastó en equipos el último mes', montoEnPesos(S.g)],
          ['Plata que pusieron las empresas y falta usar', montoEnPesos(S.fund)],
          ['Investiga sobre todo', S.foco ? iniciaEnMinuscula(Motor.AVA[S.foco][0]) : 'Lo que vaya apareciendo'],
          ['Avances logrados', cifra(S.l.length)]
        ]);
      },
      av: () =>
        `<ul class="rows">${Object.entries(Motor.AVA)
          .map(([k, x]) => {
            const v = A.sci.av[k],
              l = A.sci.l.find(z => z.k === k);
            return `<li><span>${x[0]}<br><small class="mut">${x[1]}</small></span><b>${v === undefined ? 'Todavía no' : `${cifra(v * 100)}% en uso<br><small class="mut">desde ${mesYAno(mesConParte(l.d))}</small>`}</b></li>`;
          })
          .join('')}</ul>`
    }
  },
  conta: {
    t: 'Contabilidad',
    w: 1,
    html: () => {
      const f = A.lib[interfaz.emp] ? interfaz.emp : 'super',
        S = chica(f);
      interfaz.emp = f;
      if (S && interfaz.ct === 'may') interfaz.ct = 'res';
      return `<label class="mut" for="emp">Empresa</label><select id="emp" data-ui="emp">${opcionesHtml(
        Object.keys(A.lib)
          .map(x => [x, A.a[x].n])
          .sort((x, y) => x[1].localeCompare(y[1])),
        f
      )}</select>${solapas('ct', [['res', 'Resultados'], ['bal', 'Balance'], ['dia', S ? 'Libro de caja' : 'Libro diario'], ...(S ? [] : [['may', 'Libro mayor']]), ['cos', 'Costos']])}${huecoVivo('c')}<div class="act"><button data-ir="${f}">Ir a ${A.a[f].n}</button></div>`;
    },
    din: {
      c: () => {
        const L = A.lib[interfaz.emp];
        if (!L) return '<p class="mut">Esta empresa cerró.</p>';
        if (!L.p && interfaz.ct !== 'dia') return '<p class="mut">Se arma cuando cierra el primer mes.</p>';
        return (L.p && interfaz.ct !== 'dia' ? `<p class="mut">${cierreDe(L)}.</p>` : '') + LIBROS[interfaz.ct](interfaz.emp, L);
      }
    }
  }
});
PANEL.red.html = (
  h => () =>
    `${verGente()}${h()}`
)(PANEL.red.html);

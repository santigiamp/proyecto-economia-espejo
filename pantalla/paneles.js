/* Economía Espejo · paneles: lo que no cabe en un solo lugar del mapa.
   Cada panel es { t: título, w: 1 si necesita ancho, html(), din: { nombre: () => html } }. Lo de `din` se actualiza mientras corre el tiempo. */
const kvs = r => `<ul class="kv">${r.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('')}</ul>`,
  D = n => `<div data-d="${n}"></div>`,
  opc = (o, v) => o.map(([k, l]) => `<option value="${k}" ${String(k) === String(v) ? 'selected' : ''}>${l}</option>`).join('');
const barras = (l, c = '') => {
  l = l.filter(x => Math.abs(x[1]) > 0.5);
  const m = Math.max(1, ...l.map(x => Math.abs(x[1])));
  return l.length
    ? `<ul class="bars ${c}">${l.map(([k, v, s]) => `<li><div class="t"><span>${k}</span><b>${s || $$(v)}</b></div><div class="b" style="width:${Math.max(1, (Math.abs(v) / m) * 100)}%"></div></li>`).join('')}</ul>`
    : '<p class="mut">Nada este mes.</p>';
};
const frente = (x, y, m = 1) => (B && y !== undefined ? difer(x, y, m) : '');

// ───── reglas ─────
const PLA = [
  ['gob', 'Gobierno'],
  ['bc', 'Banco Central'],
  ['bancos', 'Bancos'],
  ['hh', 'Hogares y sueldos'],
  ['igl', 'Iglesia y comunidad'],
  ['emps', 'Empresas, dueños y personal'],
  ['aseg', 'Aseguradora'],
  ['super', 'Supermercado'],
  ['dist', 'Distribuidora'],
  ['estan', 'Estancia'],
  ['coop', 'Cooperativa'],
  ['hidro', 'Hidrocarburos'],
  ['inmo', 'Inmobiliaria'],
  ['ext', 'Resto del mundo']
];
const val = (l, v) =>
  l.u === 'cul'
    ? NIVEL[Math.round(v / 25)]
    : l.u === 'on'
      ? v
        ? 'Sí'
        : 'No'
      : l.u === '$'
        ? $$(v)
        : l.u === 'US$'
          ? US(v)
          : nf(v, l.st < 1 ? 1 : 0) + (l.u[0] === '%' ? l.u : l.u ? ' ' + l.u : '');
const base = id => {
  if (A.par && id in A.par.r) return A.par.r[id];
  const d = M.defaults();
  if (A.border !== 'pais') {
    d.tas = 3;
    d.cop = A.border === 'provincia' ? 25 : 32;
  }
  return d[id];
};
const effective = (id, w) => (w ? (A.ov[id] && A.ov[id][w] !== undefined ? A.ov[id][w] : A.a[w] ? M.ru(A, id, w) : A.r[id]) : A.r[id]);
const opts = l => l.map(x => `<option value="${x}">${NAME(x)}</option>`).join(''),
  groups = () =>
    Object.entries(M.GROUPS)
      .map(([g, x]) => `<option value="${g}">${x[0]}</option>`)
      .join('');
function lever(l, w) {
  const v = effective(l.id, w),
    off = l.id === 'emi' && A.border !== 'pais',
    out = M.BORDERS[A.border][3].includes(l.id),
    key = l.id + '_' + (w || 'x');
  const sc =
    l.sc && !w
      ? `<label class="mut" for="sc_${l.id}">Se aplica a</label><select id="sc_${l.id}" data-sc="${l.id}"><option value="">Todos</option>${l.sc === 'hh' ? groups() : ''}${opts(M.deSc(A, l.sc).filter(alive))}</select><div class="chips" data-ov="${l.id}"></div>`
      : '';
  const inp =
    l.u === 'on'
      ? `<label><input type="checkbox" id="lv_${key}" data-l="${l.id}" data-w="${w || ''}" ${v ? 'checked' : ''} aria-label="${l.l}"></label>`
      : `<input type="range" id="lv_${key}" data-l="${l.id}" data-w="${w || ''}" min="${l.min}" max="${l.max}" step="${l.st}" value="${v}" aria-label="${l.l}" aria-valuetext="${val(l, v)}" ${off ? 'disabled' : ''}>`;
  return `<details class="lev ${v !== base(l.id) ? 'mod' : ''}" name="lev"><summary><span>${l.l}</span><output>${val(l, v)}</output></summary>${inp}<p>${off ? 'Solo el gobierno nacional puede emitir.' : l.h}${out ? ` Lo decide la ${l.id === 'reg' ? 'provincia' : 'Nación'}: movelo para ver qué pasaría si lo cambia.` : ''}</p>${sc}</details>`;
}
const levs = (ids, w) =>
  M.LEVERS.filter(l => ids.includes(l.id))
    .map(l => lever(l, w))
    .join('');
// las reglas se agrupan por tema para no tener que recorrer una lista larga
const TEMAS = [
  ['Impuestos', 'iva gan soc ret rec ara reg tas her pat'],
  ['Jubilaciones y ayudas', 'jub jubi auh seg mov bol sub_luz sub_agua sub_gas'],
  ['Gasto y empleo público', 'cop car obp viv bon cie gan_e'],
  ['Trabajo', 'sob segu min sac lic par p_tra pla s_aum s_des s_sal s_res s_mov s_ent s_con s_ofi s_aut s_com s_apr s_ina s_fre'],
  ['Dinero y precios', 'emi tope tie tar_luz tar_agua s_mem s_cha s_rem s_tru'],
  ['Consumo y gustos', 'fie mpc p_rop p_bar p_tec p_obr p_via vic s_hel s_via s_imp s_ins'],
  ['Ahorro y futuro', 'expe dol col clu s_aho s_crd s_dol s_lad s_fin'],
  ['Bancos y pánico', 'tasa cor tru enc gar s_cgo s_caj'],
  ['Dólares', 'cup cue aut cra flo'],
  ['Cultura compartida', 'cu_vec cu_fam cu_per cu_pal cu_aho cu_ten cu_tra cu_dom'],
  ['Familia y comunidad', 'mano sol fon lle ida env s_nac s_mor'],
  ['Salud y accidentes', 's_enf s_trt s_acc s_cho s_rob s_sin'],
  ['Campo, clima, luz y agua', 'cli s_ret s_est cam pro s_red s_llu'],
  ['Propiedad, Bolsa y ciencia', 'ren_e ren_t s_exp s_mom s_ava s_dif div dir']
].map(([n, x]) => [n, new Set(x.split(' '))]);
const porTema = q => {
  if (q.length <= 9) return q.map(x => lever(...x)).join('');
  const g = new Map();
  for (const x of q) {
    const t = TEMAS.find(t => t[1].has(x[0].id)),
      n = t ? t[0] : 'Otras';
    if (!g.has(n)) g.set(n, []);
    g.get(n).push(x);
  }
  return [...g]
    .map(
      ([n, l], i) =>
        `<details class="tema" data-o="t_${n}" name="tema"><summary>${n}<small class="mut">${l.length}</small></summary><div>${l.map(x => lever(...x)).join('')}</div></details>`
    )
    .join('');
};
const TOCA = {
  jub: p => p.t === 'jubilado',
  auh: p => p.age < 18,
  seg: p => p.t === 'activo' && !p.job,
  gan: p => !!p.job || p.t === 'jubilado',
  p_tra: p => p.age >= 18 && p.t !== 'jubilado'
}; // a qué casas les toca cada una de estas reglas
const leToca = (id, l) => {
  const a = A.a[id];
  if (!a || a.k !== 'hogar' || (A.ov[l.id] && A.ov[l.id][id] !== undefined)) return true;
  if (l.id === 'pat') return !!a.dur.auto;
  return !TOCA[l.id] || A.p.some(p => p.h === id && TOCA[l.id](p));
};
const suyas = id => [
  ...M.LEVERS.filter(l => l.a === id && !l.sc).map(l => [l]),
  ...M.LEVERS.filter(l => l.a === id && l.sc && !M.esDe(l.sc, id)).map(l => [l]),
  ...M.LEVERS.filter(l => l.sc && M.esDe(l.sc, id) && !(id === 'h41' && ['vic', 'sol'].includes(l.id)) && leToca(id, l)).map(l => [l, id])
];
function ponerReglas() {
  // refresca los controles sin pisar el que se está moviendo
  document.querySelectorAll('#ficha .lev').forEach(e => {
    const i = e.querySelector('[data-l]');
    if (!i) return;
    const l = LV[i.dataset.l],
      s = e.querySelector('[data-sc]'),
      v = effective(l.id, i.dataset.w || (s && s.value));
    if (document.activeElement !== i) {
      if (l.u === 'on') i.checked = !!v;
      else i.value = v;
    }
    e.querySelector('output').textContent = val(l, v);
    i.setAttribute('aria-valuetext', val(l, v));
    e.classList.toggle('mod', v !== base(l.id));
  });
  document.querySelectorAll('#ficha [data-ov]').forEach(e => {
    const o = A.ov[e.dataset.ov] || {},
      l = LV[e.dataset.ov],
      h = Object.keys(o)
        .map(
          k => `<button data-del="${l.id}" data-w="${k}" aria-label="Quitar la regla de ${NAME(k)}">${NAME(k)}: ${val(l, o[k])} ✕</button>`
        )
        .join('');
    if (e.innerHTML !== h && !e.contains(document.activeElement)) e.innerHTML = h;
  });
}
const IND = [
  ['pi', 'la inflación mensual (%)'],
  ['un', 'el desempleo (%)'],
  ['vac', 'los puestos sin cubrir'],
  ['resP', 'el resultado fiscal (% del producto)'],
  ['usd', 'las reservas (US$)', () => M.USDK],
  ['tc', 'el precio del dólar ($)', () => M.DOLAR / 10],
  ['falt', 'los productos faltantes']
];
const escala = l => (l.u === '$' ? M.PESO : l.u === 'US$' ? M.USDK : 1);

// ───── indicadores generales para Evolución ─────
const CHG = [
    [
      'Producción y trabajo',
      [
        ['gdpR', 'Producto del mes, sin inflación', $$, 1],
        ['un', 'Desempleo', pct(0), 2],
        ['vac', 'Puestos sin cubrir', nn, 3],
        ['wr', 'Sueldo promedio, a precios del comienzo', $$, 1],
        ['inv', 'Inversión de las empresas', $$, 1],
        ['herd', 'Cabezas de ganado', nn, 3]
      ]
    ],
    [
      'Precios y dinero',
      [
        ['cpi', 'Índice de precios', nn, 1],
        ['pi', 'Inflación mensual', pct(1), 2],
        ['m2', 'Dinero en cuentas', $$, 1],
        ['tasa', 'Tasa del Banco Central', pct(0), 2],
        ['cred', 'Préstamos', $$, 1],
        ['card', 'Deuda en tarjetas', $$, 1],
        ['nc', 'Préstamos nuevos en el mes', $$, 1]
      ]
    ],
    [
      'Otras formas de guardar y pagar',
      [
        ['efe', 'Billetes guardados en casa', $$, 1],
        ['froz', 'Depósitos retenidos', $$, 1],
        ['usdh', 'Dólares guardados por los hogares', US, 1],
        ['qb', 'Bonos que circulan como moneda', $$, 1],
        ['club', 'Cambios en el club de trueque', $$, 1],
        ['lent', 'Deudas entre familiares y amigos', $$, 1],
        ['fon', 'Fondo común de la comunidad', $$, 1]
      ]
    ],
    [
      'Hogares',
      [
        ['pers', 'Habitantes', nn, 3],
        ['gini', 'Desigualdad de ingresos (Gini)', v => nf(v, 2), 1],
        ['top', 'Parte de la riqueza en el 20% que más tiene', pct(0), 2],
        ['edu', 'Instrucción de quienes trabajan, de 0 a 100', nn, 3],
        ['aut', 'Hogares con auto', nn, 3],
        ['own1', 'Hogares que no alquilan', pct(0), 2]
      ]
    ],
    [
      'Casas, tierra y seguros',
      [
        ['hp', 'Precio de una casa común', $$, 1],
        ['viv', 'Casas en el pueblo', nn, 3],
        ['lp', 'Precio de un lote de campo', $$, 1],
        ['pri', 'Lo que cobran los seguros', $$, 1],
        ['sin', 'Lo que pagan los seguros', $$, 1],
        ['dan', 'Daños sin arreglar', $$, 1]
      ]
    ],
    [
      'Estado',
      [
        ['gin', 'Recaudación', $$, 1],
        ['gout', 'Gasto', $$, 1],
        ['res', 'Resultado', $$, 1],
        ['deuda', 'Deuda en pesos', $$, 1],
        ['fx', 'Deuda con el organismo internacional', US, 1]
      ]
    ],
    [
      'Bolsa, propiedad y ciencia',
      [
        ['ix', 'Índice de acciones (100 al comienzo)', nn, 1],
        ['vb', 'Acciones compradas y vendidas en el mes', $$, 1],
        ['gem', 'Empresas y bancos del Estado', nn, 3],
        ['ava', 'Avances científicos', nn, 3]
      ]
    ],
    [
      'Luz, agua y gas',
      [
        ['emb', 'Agua en el embalse', pct(0), 3],
        ['lcut', 'Luz que faltó', pct(0), 3],
        ['aq', 'Calidad del agua', pct(0), 3],
        ['acut', 'Agua que faltó', pct(0), 3],
        ['gst', 'Meses de gas en los tanques', v => nf(v, 1), 1],
        ['gcut', 'Gas que faltó', pct(0), 3]
      ]
    ],
    [
      'Afuera',
      [
        ['exp', 'Exportaciones', $$, 1],
        ['imp', 'Importaciones', $$, 1],
        ['neto', 'Saldo', $$, 1],
        ['usd', 'Reservas', US, 1],
        ['tc', 'Precio del dólar', TC, 1],
        ['giro', 'Dólares que se van por ganancias, viajes y ahorro', US, 1],
        ['own', 'Empresas en manos de afuera', pct(0), 2]
      ]
    ]
  ],
  CH = CHG.flatMap(g => g[1]);
const mesFig = (k, n, f, m) => {
  const m0 = Math.floor(mon(Math.max(1, inicio()))) - 1,
    a = A.hist
      .filter(h => h.m >= Math.min(m0, A.hist.at(-1).m))
      .slice(-48)
      .map(h => [h.m, h[k] || 0]);
  return figura('h_' + k, n, {
    a,
    b: B && B.hist.map(h => [h.m, h[k] || 0]),
    f,
    m,
    d0: a[0][0],
    med: enVivo(),
    br: B ? mon(BR[ui.vs].d) : 1e9,
    w: 340,
    h: 80,
    fecha: mm,
    marks: A.marks.map(x => x.m).slice(-12),
    cero: [
      'res',
      'neto',
      'pi',
      'un',
      'gini',
      'vac',
      'card',
      'fx',
      'usdh',
      'own',
      'nc',
      'inv',
      'efe',
      'froz',
      'qb',
      'club',
      'lent',
      'fon',
      'sin',
      'dan',
      'pri',
      'emb',
      'lcut',
      'acut',
      'gst',
      'gcut'
    ].includes(k)
  });
};

// ───── leyes: qué cambió en el producto que toca ─────
function effect(l) {
  if (!B) return '';
  const h = A.hist.at(-1),
    b = B.hist.at(-1),
    g = l.g;
  if (typeof g === 'number') {
    const x = M.GOODS[g],
      miss = (A.missP || [])[g] || 0;
    return `Cuesta ${$$(A.ps[g])}; sin el cambio, ${$$(B.ps[g])}. El mes pasado se vendieron ${nf(h.gq[g])} (${x.u}) contra ${nf(b.gq[g])}${h.gi[g] > 1 ? `, y entraron ${nf(h.gi[g])} de afuera` : ''}.${miss > 10 ? ` Faltó en ${miss} compras.` : ''}`;
  }
  if (g === 'elec' || g === 'maq') {
    const f = g === 'elec' ? 'tecno' : 'fab';
    return `Precios de ${A.a[f].n}: ${sg((A.px[f] / B.px[f] - 1) * 100, 0)}% contra el pueblo sin el cambio. Trabajan ${M.jobs(A, f).length} personas contra ${M.jobs(B, f).length}.`;
  }
  return `Contra el pueblo sin el cambio: precios ${sg((A.cpi / B.cpi - 1) * 100, 1)}%, desempleo ${nf(h.un)}% y ${nf(b.un)}%.`;
}
const COLS = [
  ['ing', 'Ingreso del mes', a => (a.ing === undefined ? a.y : a.ing), $$],
  ['cons', 'Gasto del mes', a => a.cons || 0, $$],
  ['fijo', 'Compra de siempre y gastos fijos', a => a.fijo || 0, $$],
  ['dep', 'Ahorro en pesos', a => a.dep + (a.froz || 0), $$],
  ['usd', 'Ahorro en dólares', a => a.usd || 0, US],
  ['deu', 'Deuda', a => a.loan + a.hipo + (a.card || 0), $$],
  ['np', 'Personas', a => a.np, nn]
];
const FUENTES = [
  [
    'Alimentos, bebidas y artículos de limpieza',
    'Estadística oficial, precios promedio de noviembre de 2026',
    'https://www.indec.gob.ar/uploads/informesdeprensa/ipc_12_26B18011914A.pdf'
  ],
  [
    'Dólar oficial',
    'C5N, 22 de diciembre de 2026',
    'https://www.c5n.com/economia/dolar-hoy-dolar-blue-hoy-cuanto-cotiza-el-22-diciembre-n257756'
  ],
  [
    'Sueldo de comercio',
    'Ámbito, diciembre de 2026',
    'https://www.ambito.com/economia/cuanto-cobraran-los-empleados-comercio-diciembre-2026-n6350162'
  ],
  [
    'Hora de un oficial de la construcción',
    'Ignacio Online, diciembre de 2026',
    'https://www.ignacioonline.com.ar/uocra-aumento-diciembre-2026-enero-febrero-2027/'
  ],
  [
    'Sueldo docente',
    'La Capital, diciembre de 2026',
    'https://www.lacapital.com.ar/la-ciudad/paritaria-docente-santa-fe-la-provincia-ofrece-una-suba-semestral-del-15-y-lleva-el-aumento-anual-al-49-n10270745.html'
  ],
  [
    'Jubilación mínima y asignación por hijo',
    'iProfesional, diciembre de 2026',
    'https://www.iprofesional.com/impuestos/470762-anses-establecio-jubilacion-minima-y-maxima-diciembre'
  ],
  [
    'Salario mínimo y seguro de desempleo',
    'Ámbito, diciembre de 2026',
    'https://www.ambito.com/economia/el-gobierno-actualizo-el-salario-minimo-vital-y-movil-cuanto-se-cobra-diciembre-2026-n6351627'
  ],
  ['Nafta súper', 'Naftas.com.ar', 'https://www.naftas.com.ar/ciudad/rosario'],
  [
    'Boleto de colectivo',
    'Prensa local, octubre de 2026',
    'https://www.rosario3.com/informaciongeneral/a-partir-del-proximo-lunes-aumenta-el-boleto-de-colectivo-urbano-en-rosario-20261002-0051.html'
  ],
  [
    'Alquiler de dos ambientes',
    'Punto Biz, noviembre de 2026',
    'http://puntobiz.com.ar/economia/cuanto-cuesta-alquilar-un-depto-de-uno-dos-y-tres-ambientes-en-rosario-2026113010300'
  ],
  [
    'Costo de construir',
    'Cadena 3, noviembre de 2026',
    'https://www.cadena3.com/noticia/noticias-rosario/el-costo-de-la-construccion-subio-15-en-noviembre-en-santa-fe-y-rosario_623095'
  ],
  ['Seguro del auto', 'Multicotizador', 'https://multicotizador.ar/guias/tabla-de-precios-seguros-autos-argentina']
];

const PANEL = {
  cx: { t: 'Conexión con la IA', html: () => htmlCX() },
  fies: {
    t: 'Fiestas y feriados',
    html: () =>
      `<p class="mut">La fiesta es una costumbre y cada casa decide cuánto festeja. El feriado es una norma: lo pone o lo saca el Gobierno.</p>${D('fl')}<p><button data-ir="gob">Cambiar los feriados desde el Gobierno</button></p><h3>Cuánto festejan todos</h3>${levs(['fie'])}`,
    din: {
      fl: () => {
        const l = M.seVienen(A, 364)
          .map(([k, d]) => [d, M.FIESTAS[k].n, M.FIESTAS[k].q, A.fer[k]])
          .concat(
            Object.keys(A.fer)
              .filter(k => !M.FIESTAS[k])
              .map(k => [M.cuandoEs(A.day, k), A.fer[k], '', 1])
          )
          .sort((x, y) => x[0] - y[0]);
        return `<ul class="rows">${l.map(([d, n, q, f]) => `<li><span style="flex:1;min-width:0"><b>${n}</b>${q ? `<br><small class="mut">${q}</small>` : ''}</span><span style="white-space:nowrap">${ddy(d)}<br><small class="mut">${low(M.DIA[M.cal(d).wd])}${f ? ', feriado' : ''}</small></span></li>`).join('')}</ul>`;
      }
    }
  },
  balanza: {
    t: 'Balanza comercial',
    w: 1,
    html: () => `<p class="mut">Todo lo que el pueblo le vende y le compra al exterior, bien por bien y servicio por servicio.</p><h3>Cómo viene mes a mes</h3>${D('per')}<div class="figs">${D('tot')}</div>${D('mes')}
      <div class="dos"><section><h3>Lo que se vende afuera</h3>${D('sale')}</section><section><h3>Lo que se compra afuera</h3>${D('entra')}</section></div>
      <h3>La góndola: cuánto se hace acá y cuánto viene de afuera</h3>${D('gon')}<h3>Lo demás que pagan los hogares</h3><p class="mut">Un comercio del pueblo puede vender algo hecho afuera. Acá se ve qué parte de lo que pagan los hogares termina saliendo.</p>${D('serv')}<h3>Insumos para producir</h3>${D('ins')}<h3>Reglas que la mueven</h3>${levs(['aut', 'ara', 'ret', 's_imp', 's_ins', 'wex', 'wgn', 'wal', 'tur'])}`,
    din: {
      per: () => queAbarca(A.hist),
      mes: () =>
        `<h3>El detalle de ${mm(A.hist.at(-1).m)}</h3><p class="mut">Es el último mes cerrado.${B ? ' Al lado de cada número, la diferencia con el pueblo sin el cambio.' : ''}</p>`,
      tot: () => ['exp', 'imp', 'neto'].map(k => mesFig(k, ...CH.find(c => c[0] === k).slice(1))).join(''),
      sale: () => {
        const h = A.hist.at(-1).tb,
          b = B && B.hist.at(-1).tb;
        return barras(
          M.XK.map((k, i) => [
            k[1] + (k[2] ? ' (servicio)' : ''),
            h.x[i],
            `${$$(h.x[i])} <small>${frente(h.x[i], b && b.x[i])}</small>`
          ]).sort((x, y) => y[1] - x[1]),
          'in'
        );
      },
      entra: () => {
        const h = A.hist.at(-1).tb,
          b = B && B.hist.at(-1).tb;
        return barras(
          M.MK.map((k, i) => [
            k[1] + (k[2] ? ' (servicio)' : ''),
            h.m[i],
            `${$$(h.m[i])} <small>${frente(h.m[i], b && b.m[i])}</small>`
          ]).sort((x, y) => y[1] - x[1]),
          'out'
        );
      },
      gon: () => {
        const h = A.hist.at(-1),
          t = h.tb;
        return `<div class="scroll"><table><thead><tr><th>Producto</th><th>Hecho acá</th><th>De afuera</th><th>Parte de afuera</th><th>Pagado afuera</th></tr></thead><tbody>${M.GOODS.map(
          (g, i) => {
            const l = t.l[i],
              x = h.gi[i],
              s = l + x > 0.5 ? (x / (l + x)) * 100 : null;
            return `<tr><td>${g.n} <small class="mut">${g.u}</small></td><td>${nf(l)}</td><td>${nf(x)}</td><td>${s === null ? 'no hubo' : pct(0)(s) + `<span class="st out"><i style="width:${s}%"></i></span>`}</td><td>${$$(t.v[i])}</td></tr>`;
          }
        ).join('')}</tbody></table></div>`;
      },
      serv: () => {
        const s = {};
        M.LIVE.forEach(([n], i) => {
          const z = A.hist.at(-1).tb.s[i],
            q = (s[n] = s[n] || [0, 0]);
          q[0] += z[0];
          q[1] += z[1];
        });
        return `<div class="scroll"><table><thead><tr><th>En qué</th><th>Pagaron</th><th>Se fue afuera</th><th>Parte de afuera</th></tr></thead><tbody>${Object.entries(
          s
        )
          .sort((x, y) => y[1][0] - x[1][0])
          .map(([n, z]) => {
            const p = z[0] > 0.5 ? Math.min(100, (z[1] / z[0]) * 100) : 0;
            return `<tr><td>${n}</td><td>${$$(z[0])}</td><td>${$$(z[1])}</td><td>${pct(0)(p)}<span class="st out"><i style="width:${p}%"></i></span></td></tr>`;
          })
          .join('')}</tbody></table></div>`;
      },
      ins: () => {
        const t = A.hist.at(-1).tb;
        return `<div class="scroll"><table><thead><tr><th>Insumo</th><th>Lo hace acá</th><th>Comprado acá</th><th>Comprado afuera</th></tr></thead><tbody>${M.MATS.map(
          ([n, p], i) => [n, p, t.a[i], t.b[i]]
        )
          .sort((x, y) => y[2] + y[3] - x[2] - x[3])
          .map(([n, p, a, b]) => `<tr><td>${n}</td><td>${p === 'ext' ? 'nadie' : A.a[p].n}</td><td>${$$(a)}</td><td>${$$(b)}</td></tr>`)
          .join('')}</tbody></table></div>`;
      }
    }
  },
  evol: {
    t: 'Evolución',
    w: 1,
    html: () =>
      `${B ? `<div class="leg">${leyenda()}</div>` : ''}${D('vs')}${D('per')}<p class="mut">Pasá el dedo o el mouse por un gráfico para leer cada mes.</p>${CHG.map(([n], g) => `<h3>${n}</h3><div class="figs dos2" data-d="g${g}"></div>`).join('')}<h3>Detalle</h3>${D('ord')}${D('marcas')}<details data-o="evt"><summary>Ver los datos en tabla</summary>${D('tabla')}</details><div class="act"><button data-do="csv">Copiar los datos (CSV)</button></div>`,
    din: {
      vs: () => vsHtml(),
      per: () => queAbarca(A.hist),
      ...Object.fromEntries(CHG.map(([, l], g) => ['g' + g, () => l.map(c => mesFig(...c)).join('')])),
      ord: () => {
        if (!B) return '';
        const bm = new Map(B.hist.map(h => [h.m, h])),
          F = CH.map(([k, n, f, m]) => {
            const h = A.hist.find(h => {
              const b = bm.get(h.m);
              return (
                b &&
                Math.abs((h[k] || 0) - (b[k] || 0)) >
                  (m === 1
                    ? Math.max(20, Math.abs(b[k] || 0) * 0.015) * (k === 'gini' ? 0 : 1) + (k === 'gini' ? 0.005 : 0)
                    : k === 'pi'
                      ? 0.2
                      : 1)
              );
            });
            return h && [h.m, n, (h[k] || 0) > (bm.get(h.m)[k] || 0), f(h[k] || 0), f(bm.get(h.m)[k] || 0)];
          })
            .filter(Boolean)
            .sort((x, y) => x[0] - y[0]);
        return F.length
          ? `<h3>En qué orden aparecieron los efectos</h3><p class="mut">El primer mes en que cada cosa se separó del pueblo sin el cambio.</p><ul class="rows">${F.slice(
              0,
              14
            )
              .map(
                f =>
                  `<li><span>${f[1]}: ${f[2] ? 'sube' : 'baja'}<br><small class="mut">${f[3]} contra ${f[4]}</small></span><span class="mut">${mm(f[0])}</span></li>`
              )
              .join('')}</ul>`
          : '';
      },
      marcas: () =>
        A.marks.length
          ? `<h3>Tus cambios</h3><ul class="rows">${A.marks
              .slice(-10)
              .reverse()
              .map(m => `<li><span>${m.t}</span><span class="mut">${mm(m.m)}</span></li>`)
              .join('')}</ul>`
          : '',
      tabla: () =>
        `<div class="scroll"><table class="big"><thead><tr><th>Mes</th>${CH.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${A.hist
          .slice(-24)
          .reverse()
          .map(h => `<tr><td>${mm(h.m)}</td>${CH.map(c => `<td>${c[2](h[c[0]] || 0)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`
    }
  },
  leyes: {
    t: 'Leyes',
    html: () =>
      `<h3>Escribir una</h3>${htmlEscribe()}<h3>Vigentes</h3>${D('vig')}${D('queda')}${D('hist')}<h3>Decisiones</h3>${D('decis')}<h3>Ya armadas</h3><div class="form"><label for="lt">Qué dispone</label><select id="lt">${opc(Object.entries(M.LAWP).map(([k, x]) => [k, x[0]]))}</select><p class="mut" id="lh"></p><label for="lg">Producto</label><select id="lg"></select><label for="lv" id="ll"></label><input type="number" id="lv" min="1" step="1"><button class="pri" data-law="new">Sancionar</button></div>${D('otras')}`,
    listo: () => bill(),
    din: {
      decis: () => htmlDecis(),
      queda: () =>
        (A.queda || []).length
          ? `<h3>Cosas que cambiaron para quedarse</h3><ul class="rows">${A.queda.map(l => `<li><span><b>${esc(l.tit)}</b><br>${l.reg.map(r => leeRegla(r)).join('<br>')}<br><small class="mut">${l.id ? 'Desde el ' + dd(l.d) : 'Desde el comienzo'}</small></span>${l.id ? `<button data-iax="saca" data-n="${l.id}">Sacar</button>` : ''}</li>`).join('')}</ul>`
          : '',
      vig: () =>
        A.laws.length + M.leyesHoy(A).length
          ? `<ul class="rows">${M.leyesHoy(A).map(htmlNor).join('')}${A.laws.map(l => `<li><span><b>${M.lawName(l)}</b><br><small class="mut">Desde el ${dd(l.d)}. ${effect(l)}</small></span><button data-rep="${l.id}">Derogar</button></li>`).join('')}</ul>`
          : '<p class="mut">Todavía no sancionaste ninguna.</p>',
      otras: () =>
        `<div class="exp">${Object.entries(M.LAWR)
          .filter(([k]) => !M.law(A, 'rule', k))
          .map(([k, x]) => `<button data-law="${k}">${x[0]}<span>${x[1]}</span></button>`)
          .join('')}</div>`,
      hist: () =>
        A.acts.length
          ? `<h3>Historial</h3><ul class="rows">${A.acts
              .slice(0, 12)
              .map(x => `<li><span>${x.on ? 'Sancionada' : 'Derogada'}: ${low(x.x)}</span><small class="mut">${dd(x.d)}</small></li>`)
              .join('')}</ul>`
          : ''
    }
  },
  exps: null, // está en experimento.js
  reglas: {
    t: 'Todas las reglas',
    html: () => `<p class="mut">Son las mismas que aparecen al tocar cada lugar. En color, lo que cambiaste.</p>${PLA.map(([k, n]) => `<details data-o="rg_${k}" name="rg"><summary>${n}</summary><div>${porTema(M.LEVERS.filter(l => l.a === k).map(l => [l]))}</div></details>`).join('')}<div class="act"><button data-do="base">Volver a las reglas iniciales</button></div>
      <h3>Reglas automáticas</h3><p class="mut">Se revisan al cierre de cada mes.</p><div class="auto"><label class="w" for="ai">Si</label><select id="ai">${opc(IND)}</select><select id="ac" aria-label="Comparación"><option value=">">&gt;</option><option value="<">&lt;</option></select><input id="av" type="number" value="3" aria-label="Valor del indicador"><label class="w" for="al">entonces</label><select id="al">${PLA.map(
        ([k, n]) =>
          `<optgroup label="${n}">${M.LEVERS.filter(l => l.a === k)
            .map(l => `<option value="${l.id}" ${l.id === 'tasa' ? 'selected' : ''}>${l.l}${l.u === '$' ? ' (en pesos)' : ''}</option>`)
            .join('')}</optgroup>`
      ).join(
        ''
      )}</select><select id="ao" aria-label="Acción"><option value="+">sube</option><option value="-">baja</option><option value="=">fija en</option></select><input id="ax" type="number" value="5" aria-label="Cantidad"><label class="w" for="aa">para</label><select id="aa" class="w"></select><button class="w pri" data-do="auto">Agregar regla automática</button></div>${D('autos')}`,
    listo: () => targets(),
    din: {
      autos: () =>
        `<ul class="rows">${A.auto
          .map((r, i) => {
            const n = IND.find(x => x[0] === r.i),
              l = LV[r.l];
            return `<li><span>Si ${n[1]} ${r.c === '>' ? 'supera' : 'baja de'} ${nf(r.v * (n[2] ? n[2]() : 1), 1)}, ${low(l.l)} ${{ '+': 'sube', '-': 'baja', '=': 'pasa a' }[r.o]} ${val(l, r.x)}${r.a ? ' para ' + NAME(r.a) : ''}.<br><small class="mut">Se activó ${r.n || 0} ${r.n === 1 ? 'vez' : 'veces'}</small></span><button data-au="${i}" aria-label="Quitar regla">✕</button></li>`;
          })
          .join('')}</ul>`
    }
  },
  gond: {
    t: 'Góndola',
    w: 1,
    html: () =>
      `${D('can')}${D('tab')}<p class="mut">Cambio desde el comienzo. Con asterisco, lo que siempre viene de afuera.</p><h3>Cada hogar vive su propia inflación</h3><p class="mut">Cuánto se encareció la compra de cada uno desde el comienzo, según los precios que vio la última vez.</p>${D('infl')}`,
    din: {
      can: () => {
        const c = M.basic(A);
        return `<p>Los ${M.GOODS.length} productos cuestan hoy <b>${$$(c)}</b> por persona adulta y por mes. Al empezar costaban ${$$(M.sum(M.GOODS.map(g => g.q * g.p)))}. Un sueldo promedio los paga ${nf((A.hist.at(-1).wr * A.cpi) / 100 / c, 1)} veces.</p>`;
      },
      tab: () =>
        `<div class="scroll"><table><thead><tr><th>Producto</th><th>Precio</th><th>Cambio</th><th>Stock del súper</th></tr></thead><tbody>${M.GOODS.map(
          (g, i) => {
            const d = A.a.super.st[i] / Math.max(0.01, A.dem[i]),
              l = A.laws.some(l => l.g === i);
            return `<tr><td>${g.n}${g.o === 'X' ? '*' : ''} <small class="mut">${g.u}${l ? ', con ley' : ''}</small></td><td>${$$(A.ps[i])}</td><td>${sg((A.ps[i] / g.p - 1) * 100, 0)}%</td><td>${faltaLugar(M.PAPEL.super) ? 'se trae de afuera' : d < 0.5 ? 'falta' : nf(d) + ' días'}<span class="st ${d < 4 ? 'lo' : ''}"><i style="width:${Math.min(100, (d / 13) * 100)}%"></i></span></td></tr>`;
          }
        ).join('')}</tbody></table></div>`,
      infl: () =>
        kvs(
          M.live(A)
            .map(h => [A.a[h].n, M.dear(A.a[h]) - 1])
            .sort((x, y) => y[1] - x[1])
            .map(([n, v]) => [n, sg(v * 100, 1) + '%'])
        )
    }
  },
  oficios: {
    t: 'Oficios y sueldos',
    w: 1,
    html: () =>
      `<p class="mut">Cuando sobra gente de un oficio, su sueldo afloja en todos los lugares que lo emplean. Cuando falta, sube.</p>${D('tab')}<h3>Probar</h3><div class="form"><label for="ot">Oficio</label><select id="ot">${opc(
        Object.keys(A.tra || {})
          .sort()
          .map(k => [k, k]),
        'Albañil'
      )}</select><label for="on">Personas</label><input type="number" id="on" value="8" min="1" max="20"><div class="g2"><button data-of="llega">Que lleguen</button><button data-of="falta">Que falten</button></div></div>${levs(['s_sal', 's_res', 's_ofi', 'min', 'par'])}`,
    din: {
      tab: () => {
        const h = A.hist.at(-1).tra,
          b = B && B.hist.at(-1).tra;
        return `<div class="scroll"><table><thead><tr><th>Oficio</th><th>Trabajan</th><th>Buscan</th><th>Vacantes</th><th>Sueldo medio</th>${b ? '<th>Contra sin el cambio</th>' : ''}</tr></thead><tbody>${Object.entries(
          h
        )
          .filter(x => x[1][0] + x[1][1] + x[1][2])
          .sort((x, y) => y[1][3] - x[1][3])
          .map(
            ([k, z]) =>
              `<tr><td>${k}</td><td>${z[0]}</td><td>${z[1]}</td><td>${z[2]}</td><td>${z[0] ? $$(z[3]) : 's/d'}</td>${b ? `<td>${b[k] && b[k][0] && z[0] ? difer(z[3], b[k][3], 1) : ''}</td>` : ''}</tr>`
          )
          .join('')}</tbody></table></div>`;
      }
    }
  },
  comunidad: {
    t: 'Comunidad y solidaridad',
    html: () =>
      `<p class="mut">La comunidad católica comparte según lo que cada uno puede y lo que a cada uno le falta. El resto vive con las reglas de siempre.</p>${D('tab')}${D('fon')}<h3>Quiénes la forman</h3><div class="g2"><button data-com="todos">Todos</button><button data-com="algunos">Los del comienzo</button><button data-com="nadie">Nadie</button></div><p class="mut">Van personas, no casas enteras. Se suma gente por familiares, amigos o por la ayuda que recibió, y otros se alejan.</p><h3>Cuánto se comparte</h3>${levs(['fon', 'sol', 'mano', 's_fre'])}<h3>Hogares</h3>${D('hog')}`,
    din: {
      tab: () => {
        const c = A.hist.at(-1).co,
          b = B && B.hist.at(-1).co,
          r = [
            ['Hogares', 0, nn, 3],
            ['Ingreso por persona adulta', 1, $$, 1],
            ['Cuántas veces gana el quinto que más gana lo del que menos gana', 2, v => nf(v, 1), 1],
            ['Ahorro promedio', 3, $$, 1],
            ['Hicieron su compra de siempre', 4, pct(0), 2]
          ];
        return `<table><thead><tr><th></th><th>Comunidad</th><th>Resto</th></tr></thead><tbody>${r.map(([n, i, f, m]) => `<tr><td>${n}</td>${[0, 1].map(j => `<td>${c[j][0] ? f(c[j][i]) : 'nadie'}${b && c[j][0] && b[j][0] ? `<br><small class="mut">${difer(c[j][i], b[j][i], m)}</small>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>${b ? '<p class="mut">Abajo de cada número, la diferencia con el pueblo sin el cambio.</p>' : ''}`;
      },
      fon: () =>
        A.fon
          ? kvs([
              ['Fondo común del último mes', $$(A.fon.x || 0)],
              ['Hogares que pusieron', nf(A.fon.put || 0)],
              ['Hogares que recibieron', nf(A.fon.get || 0)]
            ])
          : '',
      hog: () =>
        `<ul class="rows">${M.live(A)
          .map(
            h =>
              `<li><button class="lk" data-ir="${h}">${A.a[h].n}</button><span class="mut">${A.a[h].cat ? 'Comunidad' : ''}${Math.abs(A.a[h].fc || 0) > 0.5 ? ` ${$s(A.a[h].fc)}` : ''}</span></li>`
          )
          .join('')}</ul>`
    }
  },
  censo: {
    t: 'Censo',
    w: 1,
    html: () =>
      `<p class="mut">Cuenta y registra. No clasifica ni puntúa a nadie.</p>${D('ce')}<h3>Por barrio</h3>${D('cb')}<h3>Hogar por hogar</h3><label class="mut" for="cs">Ordenar por</label><select id="cs">${opc(COLS, ui.sort)}</select>${D('ct')}<h3>Dónde trabaja la gente</h3>${D('cj')}<h3>Qué produce el pueblo</h3><p class="mut">Lo que cada sector agregó el mes pasado: lo que vendió menos lo que les compró a otros. En el Estado, los sueldos.</p>${D('cm')}${D('cd')}`,
    din: {
      ce: () => {
        const P = A.p,
          act = P.filter(p => p.t === 'activo'),
          HL = M.live(A),
          n = f => P.filter(f).length,
          s = HL.map(x => COLS[0][2](A.a[x])).sort((a, b) => a - b),
          own = HL.filter(x => !A.a[x].alq).length;
        return (
          kvs([
            ['Habitantes', nf(P.length)],
            ['Hogares', nf(HL.length)],
            ['Nacieron desde el comienzo', nf(A.born)],
            ['Murieron', nf(A.dead.length)],
            ['Se fueron del pueblo', nf(A.gone)],
            ['Con empleo', nf(act.filter(p => p.job).length)],
            ['Buscan trabajo', nf(act.filter(p => !p.job).length)],
            ['Personas enfermas hoy', nf(n(p => p.sick))],
            ['Hogar del medio: ingreso del mes', $$((s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2)],
            ['Viven en casa propia', `${own} de ${HL.length} hogares`]
          ]) +
          '<h3>Edades</h3>' +
          barras(
            [
              ['0 a 17', 0, 18],
              ['18 a 34', 18, 35],
              ['35 a 49', 35, 50],
              ['50 a 64', 50, 65],
              ['65 a 79', 65, 80],
              ['80 o más', 80, 200]
            ].map(([k, a, b]) => {
              const v = n(p => p.age >= a && p.age < b);
              return [k, v, String(v)];
            }),
            'in'
          )
        );
      },
      cb: () => {
        const L = M.live(A),
          g = [
            ['Country', 'Country'],
            ['Resto del pueblo', ''],
            ['Villa', 'Villa']
          ].map(([n, k]) => [n, L.filter(h => barrio(h) === k)]),
          q = (l, f) => (l.length ? M.sum(l.map(h => f(A.a[h]))) / l.length : 0),
          f = [
            ['Hogares', l => nf(l.length)],
            ['Personas', l => nf(M.sum(l.map(h => A.a[h].np)))],
            ['Ingreso medio de un hogar', l => $$(q(l, COLS[0][2]))],
            ['Ahorro medio', l => $$(q(l, COLS.find(c => c[0] === 'dep')[2]))],
            ['Con auto', l => nf(l.filter(h => A.a[h].dur.auto).length)],
            [
              'Con empleo, de cada 100 que trabajan o buscan',
              l => {
                const p = A.p.filter(p => p.t === 'activo' && l.includes(p.h));
                return p.length ? nf((p.filter(p => p.job).length / p.length) * 100) : 's/d';
              }
            ]
          ];
        return `<table class="xt"><thead><tr><th></th>${g.map(x => `<th>${x[0]}</th>`).join('')}</tr></thead><tbody>${f.map(([n, v]) => `<tr><td>${n}</td>${g.map(x => `<td>${v(x[1])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      },
      ct: () => {
        const c = COLS.find(c => c[0] === ui.sort) || COLS[0];
        return `<div class="scroll"><table class="big"><thead><tr><th>Hogar</th>${COLS.map(c => `<th>${c[1]}</th>`).join('')}<th>Hizo su compra de siempre</th><th>Vivienda</th><th>Auto</th></tr></thead><tbody>${M.live(
          A
        )
          .map(x => [x, c[2](A.a[x])])
          .sort((a, b) => b[1] - a[1])
          .map(([x]) => {
            const a = A.a[x];
            return `<tr><td><button class="lk" data-ir="${x}">${a.s}</button></td>${COLS.map(c => `<td>${c[3](c[2](a))}</td>`).join('')}<td>${nf(Math.min(1, a.cov) * 100)}%</td><td>${a.sin ? 'Sin escritura' : a.alq ? 'Alquila' : a.hipo > 1 ? 'Hipoteca' : 'Propia'}</td><td>${a.dur.auto ? M.COVER[M.cover(A, a)] : 'No tiene'}</td></tr>`;
          })
          .join('')}</tbody></table></div>`;
      },
      cj: () => {
        const pl = {};
        for (const p of A.p) if (p.job) (pl[M.place(p)] = pl[M.place(p)] || []).push(p.w);
        return `<div class="scroll"><table><thead><tr><th>Lugar</th><th>Gente</th><th>Sueldo medio</th><th>Busca</th></tr></thead><tbody>${Object.entries(
          pl
        )
          .sort((a, b) => b[1].length - a[1].length)
          .map(
            ([k, l]) =>
              `<tr><td><button class="lk" data-ir="${k}">${Pb.LABEL[k] || NAME(k)}</button></td><td>${l.length}</td><td>${$$(M.sum(l) / l.length)}</td><td>${A.a[k] && A.a[k].op ? `${A.a[k].op}, a ${$$(M.HIRE[k][0] * A.a[k].of)}` : ''}</td></tr>`
          )
          .join('')}</tbody></table></div>`;
      },
      cm: () => {
        const v = Object.entries(A.hist.at(-1).va),
          T = M.sum(v.map(x => x[1]));
        return barras(
          v.sort((a, b) => b[1] - a[1]).map(([k, x]) => [k, x, nf((x / T) * 100) + '%']),
          'in'
        );
      },
      cd: () =>
        A.dead.length
          ? `<h3>Quiénes murieron</h3><ul class="rows">${A.dead
              .slice(0, 12)
              .map(
                d => `<li><span>${d.n} ${d.ap}, ${d.age}${d.why ? ', ' + d.why : ''}</span><small class="mut">${mm(mon(d.d))}</small></li>`
              )
              .join('')}</ul>`
          : ''
    }
  },
  red: {
    t: 'Vínculos',
    html: () =>
      `<p class="mut">Cada punto es una persona. Tocá una para ver solo lo suyo. A la familia y a los amigos se les pide plata, por ellos se consigue trabajo y con ellos se contagia una corrida.</p><label class="mut" for="rq">Persona</label><select id="rq"><option value="">Todas</option>${A.p
        .slice()
        .sort((x, y) => !!y.fijo - !!x.fijo || who(x).localeCompare(who(y)))
        .map(p => `<option value="${p.id}" ${ui.per === p.id ? 'selected' : ''}>${who(p)}, ${p.age}</option>`)
        .join('')}</select>${D('rl')}`,
    din: {
      rl: () => {
        const q = A.p.find(p => p.id === ui.per),
          L = M.links(A),
          T = Vinculos.TYPES,
          on = new Set(ui.rel),
          n = {},
          m = new Map(A.p.map(p => [p.id, p]));
        Vinculos.show(A, q ? q.id : null, on);
        for (const l of L) n[l[2]] = (n[l[2]] || 0) + 1;
        if (!q) {
          const deg = {};
          for (const l of L)
            if (on.has(l[2])) {
              deg[l[0]] = (deg[l[0]] || 0) + 1;
              deg[l[1]] = (deg[l[1]] || 0) + 1;
            }
          const top = Object.entries(deg)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6);
          return `<h3>Qué vínculos ver</h3><div class="rel">${Object.entries(T)
            .map(
              ([k, t]) =>
                `<button data-rel="${k}" aria-pressed="${on.has(k)}"><i style="background:var(--v-${k})"></i>${t}<span>${n[k] || 0}</span></button>`
            )
            .join(
              ''
            )}</div>${top.length ? `<h3>Quiénes tienen más vínculos de estos</h3><ul class="rows">${top.map(([i, c]) => `<li><button class="lk" data-nodo="${i}">${who(m.get(+i))}</button><b>${c}</b></li>`).join('')}</ul>` : ''}`;
        }
        const mine = L.filter(l => l[0] === q.id || l[1] === q.id);
        return (
          `<div class="act"><button data-ir="p${q.id}">Ver su tablero</button><button data-nodo="">Ver a todas</button></div>` +
          Object.entries(T)
            .map(([k, t]) => {
              const l = mine.filter(x => x[2] === k);
              return l.length
                ? `<h3 class="rt"><i style="background:var(--v-${k})"></i>${t}</h3><ul class="rows">${l
                    .map(x => {
                      const o = m.get(x[0] === q.id ? x[1] : x[0]);
                      return `<li><button class="lk" data-nodo="${o.id}">${who(o)}</button><small class="mut r">${x[3]}</small></li>`;
                    })
                    .join('')}</ul>`
                : '';
            })
            .join('')
        );
      }
    }
  },
  cap: {
    t: 'Capitales, deuda y tierras',
    w: 1,
    html: () =>
      `<p class="mut">Plata que entra de afuera, y lo que se lleva a cambio. Para vender un lote o invertir en una empresa, tocalos en el mapa.</p><h3>Crédito internacional</h3>${D('fmi')}${A.border === 'pais' ? `<div class="act"><button data-abre="gob" data-act="Pedir un crédito internacional de ">Pedir un crédito</button></div>${levs(['f_tas', 'f_pla', 'f_met'])}` : '<p class="mut">Solo lo puede pedir el gobierno nacional.</p>'}<h3>Dueños de afuera</h3>${D('due')}${levs(['ied', 'cue'])}<h3>Tierras</h3>${D('tie')}${levs(['tie', 'cam'])}`,
    din: {
      fmi: () => {
        const F = A.fmi,
          G = A.a.gob;
        return G.fx > 0.5 || F.left > 0.5
          ? kvs([
              ['Debe el Estado', US(G.fx || 0)],
              ['Falta desembolsar', US(F.left)],
              ['Cuota mensual de capital', F.grace > 0 ? `empieza en ${F.grace} meses` : US(F.quota)],
              ['Resultado fiscal del último mes', nf(A.hist.at(-1).resP, 1) + '% del producto'],
              ...(F.bad ? [['Meses de atraso', F.bad]] : [])
            ])
          : '<p class="mut">El Estado no le debe nada al organismo.</p>';
      },
      due: () =>
        kvs(
          M.firmas(A)
            .filter(f => A.own[f].ext > 0.004)
            .map(f => [A.a[f].n, nf(A.own[f].ext * 100) + '%'])
        ),
      tie: () =>
        `<p class="mut">Un lote vale hoy ${$$(A.land.p)}. El precio sale de lo que rinde el arriendo comparado con dejar la plata en el banco.</p><div class="scroll"><table><thead><tr><th>Lote</th><th>Dueño</th><th>Lo trabaja</th><th>Uso</th><th>Arriendo</th></tr></thead><tbody>${M.PLOTS.map((e, i) => `<tr><td><button class="lk" data-ir="lote${i}">Lote ${i + 1}</button></td><td>${DU(A.land.o[i])}</td><td>${faltaLugar(e) ? 'Nadie' : e === 'estan' ? 'Estancia' : 'Cooperativa'}</td><td>${Pb.lotUse(i)}</td><td>${faltaLugar(e) ? 'nadie lo arrienda' : A.land.o[i] === e ? 'no paga' : $$(M.plotRent(A, i))}</td></tr>`).join('')}</tbody></table></div>`
    }
  },
  noti: {
    t: 'Noticias',
    html: () => D('l'),
    din: {
      l: () =>
        A.news.length
          ? `<ul class="rows">${A.news
              .slice(0, 60)
              .map(n => `<li><span>${n.t}</span><small class="mut">${dd(n.d)}</small></li>`)
              .join('')}</ul>`
          : '<p class="mut">Todavía no pasó nada fuera de lo común.</p>'
    }
  },
  sup: {
    t: 'Supuestos y fuentes',
    html: () =>
      `<p>Sirve para entender cómo se mueve el conjunto, no para predecir. El pueblo es hipotético: los precios y sueldos de partida se tomaron de valores reales de diciembre de 2026. Cómo reacciona cada uno es un supuesto: cambialo y fijate si tu conclusión se mantiene.</p>${D('aud')}<details data-o="fue"><summary>De dónde salen los precios</summary><div><ul class="rows">${FUENTES.map(([n, f, u]) => `<li><span>${n}<br><a href="${u}" target="_blank" rel="noopener">${f}</a></span></li>`).join('')}</ul><p class="mut">Estimados sin una fuente directa: tarifas de luz, agua y gas, papel higiénico, computadora, auto usado, valor de venta de una casa, pasajes, y los sueldos y servicios que no están en la lista. Cantidades, márgenes y productividad están ajustados para que el pueblo arranque estable.</p></div></details><h3>Cómo reacciona cada uno</h3>${porTema(M.LEVERS.filter(l => l.a === 'sup').map(l => [l]))}<h3>Números fijos</h3><p class="mut">No se mueven desde acá, pero también deciden resultados. Son elegidos para que el pueblo funcione, no medidos.</p>${M.FIJOS.map(([g, l]) => `<details data-o="fj${g}"><summary>${g}</summary><div><ul class="rows">${l.map(([, , n, v, p]) => `<li><span>${n}${p ? `<br><span class="mut">${p}</span>` : ''}</span><b>${v}</b></li>`).join('')}</ul></div></details>`).join('')}`,
    din: {
      aud: () => {
        const e = M.audit(A);
        return `<p class="mut">${e < 0.01 ? 'Las cuentas cierran: cada peso que sale de un lado entra en otro.' : 'Descuadre contable: ' + nf(e, 2)}</p>`;
      }
    }
  },
  front: {
    t: 'Plata que entra y sale del pueblo',
    html: () => `<p class="mut">Todo lo que cruzó la frontera el mes pasado, en pesos.</p>${D('cruce')}`,
    din: {
      cruce: () => {
        const o = A.border === 'pais' ? ['ext'] : ['ext', 'bc'],
          r = CROSS.map(([n, re]) => {
            let i = 0,
              s = 0;
            for (const x of o) {
              for (const [k, v] of Object.entries(A.prev[x].out)) if (re.test(k)) i += v;
              for (const [k, v] of Object.entries(A.prev[x].in)) if (re.test(k)) s += v;
            }
            return [n, i, s];
          });
        r.push(['<b>Total</b>', M.sum(r.map(x => x[1])), M.sum(r.map(x => x[2]))]);
        return `<div class="scroll"><table><thead><tr><th>Concepto</th><th>Entra</th><th>Sale</th><th>Saldo</th></tr></thead><tbody>${r.map(([n, i, s]) => `<tr><td>${n}</td><td>${$$(i)}</td><td>${$$(s)}</td><td>${$$(i - s)}</td></tr>`).join('')}</tbody></table></div><p class="mut">No incluye préstamos nuevos ni auxilios financieros.</p>`;
      }
    }
  },
  canasta: {
    t: 'Canasta de una persona',
    html: () => {
      const p = persona(ui.sel);
      return p
        ? `<p class="mut">Cuánto consume ${p.n} por mes. Cada toque suma o resta un cuarto de lo que consumía al comienzo.</p><div class="act"><button data-ir="${ui.sel}">Volver a su tablero</button><button data-can="todo">Volver a lo de siempre</button></div>${D('l')}`
        : '<p class="mut">Elegí primero a una persona en el mapa.</p>';
    },
    din: {
      l: () => {
        const p = persona(ui.sel);
        if (!p) return '';
        return `<p>En total, <b>${$$(M.sum(M.GOODS.map((g, i) => g.q * M.wants(p, i) * A.ps[i])))}</b> por mes a los precios de hoy.</p><ul class="can">${M.GOODS.map(
          (g, i) => {
            const q = g.q * M.wants(p, i),
              k = p.can && p.can[i];
            return `<li><span>${g.n}<small class="mut">${nf(q, q < 10 ? 1 : 0)} ${g.u} · ${$$(q * A.ps[i])}</small></span><button data-can="${i}" data-x="-1" aria-label="Menos ${low(g.n)}">−</button><b class="${k !== undefined ? 'mod' : ''}">${pct(0)((k === undefined ? 1 : k) * 100)}</b><button data-can="${i}" data-x="1" aria-label="Más ${low(g.n)}">+</button></li>`;
          }
        ).join('')}</ul>`;
      }
    }
  }
};
function bill(keep) {
  // formulario de ley: productos posibles y un valor de partida, en pesos
  const t = $('lt').value,
    g = $('lg'),
    v0 = g.value;
  if (!keep)
    g.innerHTML =
      M.GOODS.map((x, i) =>
        t === 'sos' && x.o !== 'L' ? '' : `<option value="${i}" ${String(i) === (v0 || '12') ? 'selected' : ''}>${x.n}</option>`
      ).join('') +
      (t === 'open'
        ? Object.entries(M.OPENX)
            .map(([k, x]) => `<option value="${k}" ${k === v0 ? 'selected' : ''}>${x[0]}</option>`)
            .join('')
        : '');
  const x = M.GOODS[g.value],
    i = +g.value;
  $('lh').textContent =
    t === 'open' && M.OPENX[g.value]
      ? M.OPENX[g.value][1]
      : t === 'open' && x.o === 'X'
        ? 'Este producto ya viene de afuera: la ley cambia el precio al que entra.'
        : M.LAWP[t][1] + (t === 'sos' || t === 'open' ? '' : ' Queda fijo en pesos aunque suban los demás precios.');
  $('ll').textContent =
    t === 'open'
      ? 'Precio de afuera, en % del precio local inicial'
      : `Precio en pesos (${x.u}). Hoy: ${$$(t === 'sos' ? A.pc[i] : A.ps[i])}`;
  $('lv').value = t === 'open' ? 70 : Math.round(((t === 'sos' ? A.pc[i] : A.ps[i]) * (t === 'max' ? 0.85 : 1.2) * M.PESO) / 10) * 10;
}
function targets() {
  const l = LV[$('al').value];
  $('aa').innerHTML =
    '<option value="">Todos</option>' + (l.sc ? (l.sc === 'hh' ? groups() : '') + opts(M.deSc(A, l.sc).filter(alive)) : '');
}

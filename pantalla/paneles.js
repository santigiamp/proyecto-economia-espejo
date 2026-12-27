/* Economía Espejo · paneles: lo que no cabe en un solo lugar del mapa.
   Cada panel es { t: título, w: 1 si necesita ancho, html(), din: { nombre: () => html } }. Lo de `din` se actualiza mientras corre el tiempo. */
const listaDeDatos = filas => `<ul class="kv">${filas.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('')}</ul>`,
  huecoVivo = nombre => `<div data-d="${nombre}"></div>`,
  opcionesHtml = (opciones, elegido) =>
    opciones
      .map(([valor, rotulo]) => `<option value="${valor}" ${String(valor) === String(elegido) ? 'selected' : ''}>${rotulo}</option>`)
      .join('');
const barras = (renglones, clase = '') => {
  renglones = renglones.filter(x => Math.abs(x[1]) > 0.5);
  const mayor = Math.max(1, ...renglones.map(x => Math.abs(x[1])));
  const barra = ([rotulo, monto, escrito]) =>
    `<li><div class="t"><span>${rotulo}</span><b>${escrito || montoEnPesos(monto)}</b></div>` +
    `<div class="b" style="width:${Math.max(1, (Math.abs(monto) / mayor) * 100)}%"></div></li>`;
  return renglones.length ? `<ul class="bars ${clase}">${renglones.map(barra).join('')}</ul>` : '<p class="mut">Nada este mes.</p>';
};
const frente = (x, y, modo = 1) => (B && y !== undefined ? difer(x, y, modo) : '');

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
// reglas del Estado que hablan de un lugar que el pueblo puede no tener, con el papel de ese lugar
const alguienUsaElInsumo = insumo =>
  Object.entries(Motor.INS).some(([empresa, usa]) => !faltaLugar(empresa) && usa.some(([nombre]) => nombre === insumo));
const REGLA_SOBRE_LUGAR = { bol: 'colectivo', reg: 'combustible', sob: 'seguros', cie: 'instituto' };
const rigeAca = regla => !faltaLugar(Motor.PAPEL[REGLA_SOBRE_LUGAR[regla.id]]);
const reglasDeLugaresQueHay = () => PLA.filter(([clave]) => !faltaLugar(clave));
const textoDelValor = (regla, valor) =>
  regla.u === 'cul'
    ? NIVEL[Math.round(valor / 25)]
    : regla.u === 'on'
      ? valor
        ? 'Sí'
        : 'No'
      : regla.u === '$'
        ? montoEnPesos(valor)
        : regla.u === 'US$'
          ? enDolares(valor)
          : cifra(valor, regla.st < 1 ? 1 : 0) + (regla.u[0] === '%' ? regla.u : regla.u ? ' ' + regla.u : '');
const valorDePartida = id => {
  if (A.par && id in A.par.r) return A.par.r[id];
  const porDefecto = Motor.reglasIniciales();
  if (A.border !== 'pais') {
    porDefecto.tas = 3;
    porDefecto.cop = A.border === 'provincia' ? 25 : 32;
  }
  return porDefecto[id];
};
const reglaVigente = (id, quien) =>
  quien ? (A.ov[id] && A.ov[id][quien] !== undefined ? A.ov[id][quien] : A.a[quien] ? Motor.reglaPara(A, id, quien) : A.r[id]) : A.r[id];
const htmlDeOpciones = lista => lista.map(x => `<option value="${x}">${NAME(x)}</option>`).join(''),
  htmlDeGrupos = () =>
    Object.entries(Motor.GRUPOS)
      .map(([g, x]) => `<option value="${g}">${x[0]}</option>`)
      .join('');
function htmlDePalanca(regla, quien) {
  const valor = reglaVigente(regla.id, quien),
    bloqueada = regla.id === 'emi' && A.border !== 'pais',
    ajena = Motor.FRONTERAS[A.border][3].includes(regla.id),
    clave = regla.id + '_' + (quien || 'x');
  const alcance =
    regla.sc && !quien
      ? `<label class="mut" for="sc_${regla.id}">Se aplica a</label><select id="sc_${regla.id}" data-sc="${regla.id}"><option value="">Todos</option>${regla.sc === 'hh' ? htmlDeGrupos() : ''}${htmlDeOpciones(Motor.deSc(A, regla.sc).filter(sigueActivo))}</select><div class="chips" data-ov="${regla.id}"></div>`
      : '';
  const control =
    regla.u === 'on'
      ? `<label><input type="checkbox" id="lv_${clave}" data-l="${regla.id}" data-w="${quien || ''}" ${valor ? 'checked' : ''} aria-label="${regla.l}"></label>`
      : `<input type="range" id="lv_${clave}" data-l="${regla.id}" data-w="${quien || ''}" min="${regla.min}" max="${regla.max}" step="${regla.st}" value="${valor}" aria-label="${regla.l}" aria-valuetext="${textoDelValor(regla, valor)}" ${bloqueada ? 'disabled' : ''}>`;
  return (
    `<details class="lev ${valor !== valorDePartida(regla.id) ? 'mod' : ''}" name="lev"><summary><span>${regla.l}</span>` +
    `<output>${textoDelValor(regla, valor)}</output></summary>${control}<p>` +
    `${bloqueada ? 'Solo el gobierno nacional puede emitir.' : regla.h}` +
    `${ajena ? ` Lo decide la ${regla.id === 'reg' ? 'provincia' : 'Nación'}: movelo para ver qué pasaría si lo cambia.` : ''}` +
    `</p>${alcance}</details>`
  );
}
const palancasHtml = (ids, quien) =>
  Motor.LISTA_DE_PALANCAS.filter(l => ids.includes(l.id))
    .map(l => htmlDePalanca(l, quien))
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
const porTema = palancas => {
  if (palancas.length <= 9) return palancas.map(x => htmlDePalanca(...x)).join('');
  const grupos = new Map();
  for (const x of palancas) {
    const tema = TEMAS.find(t => t[1].has(x[0].id)),
      nombre = tema ? tema[0] : 'Otras';
    if (!grupos.has(nombre)) grupos.set(nombre, []);
    grupos.get(nombre).push(x);
  }
  return [...grupos]
    .map(
      ([nombre, grupo], i) =>
        `<details class="tema" data-o="t_${nombre}" name="tema"><summary>${nombre}<small class="mut">${grupo.length}</small></summary><div>${grupo.map(x => htmlDePalanca(...x)).join('')}</div></details>`
    )
    .join('');
};
const TOCA = {
  jub: persona => persona.t === 'jubilado',
  auh: persona => persona.age < 18,
  seg: persona => persona.t === 'activo' && !persona.job,
  gan: persona => !!persona.job || persona.t === 'jubilado',
  p_tra: persona => persona.age >= 18 && persona.t !== 'jubilado'
}; // a qué casas les toca cada una de estas reglas
const leToca = (id, regla) => {
  const cuenta = A.a[id];
  if (!cuenta || cuenta.k !== 'hogar' || (A.ov[regla.id] && A.ov[regla.id][id] !== undefined)) return true;
  if (regla.id === 'pat') return !!cuenta.dur.auto;
  return !TOCA[regla.id] || A.p.some(p => p.h === id && TOCA[regla.id](p));
};
const suyas = id => [
  ...Motor.LISTA_DE_PALANCAS.filter(l => l.a === id && !l.sc && rigeAca(l)).map(l => [l]),
  ...Motor.LISTA_DE_PALANCAS.filter(l => l.a === id && l.sc && !Motor.esDe(l.sc, id)).map(l => [l]),
  ...Motor.LISTA_DE_PALANCAS.filter(
    regla => regla.sc && Motor.esDe(regla.sc, id) && !(id === 'h41' && ['vic', 'sol'].includes(regla.id)) && leToca(id, regla)
  ).map(l => [l, id])
];
function ponerReglas() {
  // refresca los controles sin pisar el que se está moviendo
  document.querySelectorAll('#ficha .lev').forEach(caja => {
    const i = caja.querySelector('[data-l]');
    if (!i) return;
    const regla = REGLA_POR_ID[i.dataset.l],
      selector = caja.querySelector('[data-sc]'),
      valor = reglaVigente(regla.id, i.dataset.w || (selector && selector.value));
    if (document.activeElement !== i) {
      if (regla.u === 'on') i.checked = !!valor;
      else i.value = valor;
    }
    caja.querySelector('output').textContent = textoDelValor(regla, valor);
    i.setAttribute('aria-valuetext', textoDelValor(regla, valor));
    caja.classList.toggle('mod', valor !== valorDePartida(regla.id));
  });
  document.querySelectorAll('#ficha [data-ov]').forEach(caja => {
    const propias = A.ov[caja.dataset.ov] || {},
      regla = REGLA_POR_ID[caja.dataset.ov],
      fichas = Object.keys(propias)
        .map(
          quien =>
            `<button data-del="${regla.id}" data-w="${quien}" aria-label="Quitar la regla de ${NAME(quien)}">${NAME(quien)}: ${textoDelValor(regla, propias[quien])} ✕</button>`
        )
        .join('');
    if (caja.innerHTML !== fichas && !caja.contains(document.activeElement)) caja.innerHTML = fichas;
  });
}
const IND = [
  ['pi', 'la inflación mensual (%)'],
  ['un', 'el desempleo (%)'],
  ['vac', 'los puestos sin cubrir'],
  ['resP', 'el resultado fiscal (% del producto)'],
  ['usd', 'las reservas (US$)', () => Motor.USDK],
  ['tc', 'el precio del dólar ($)', () => Motor.DOLAR / 10],
  ['falt', 'los productos faltantes']
];
const escala = regla => (regla.u === '$' ? Motor.PESO : regla.u === 'US$' ? Motor.USDK : 1);

// ───── indicadores generales para Evolución ─────
const CHG = [
    [
      'Producción y trabajo',
      [
        ['gdpR', 'Producto del mes, sin inflación', montoEnPesos, 1],
        ['un', 'Desempleo', porciento(0), 2],
        ['vac', 'Puestos sin cubrir', cifraEntera, 3],
        ['wr', 'Sueldo promedio, a precios del comienzo', montoEnPesos, 1],
        ['inv', 'Inversión de las empresas', montoEnPesos, 1],
        ['herd', 'Cabezas de ganado', cifraEntera, 3]
      ]
    ],
    [
      'Precios y dinero',
      [
        ['cpi', 'Índice de precios', cifraEntera, 1],
        ['pi', 'Inflación mensual', porciento(1), 2],
        ['m2', 'Dinero en cuentas', montoEnPesos, 1],
        ['tasa', 'Tasa del Banco Central', porciento(0), 2],
        ['cred', 'Préstamos', montoEnPesos, 1],
        ['card', 'Deuda en tarjetas', montoEnPesos, 1],
        ['nc', 'Préstamos nuevos en el mes', montoEnPesos, 1]
      ]
    ],
    [
      'Otras formas de guardar y pagar',
      [
        ['efe', 'Billetes guardados en casa', montoEnPesos, 1],
        ['froz', 'Depósitos retenidos', montoEnPesos, 1],
        ['usdh', 'Dólares guardados por los hogares', enDolares, 1],
        ['qb', 'Bonos que circulan como moneda', montoEnPesos, 1],
        ['club', 'Cambios en el club de trueque', montoEnPesos, 1],
        ['lent', 'Deudas entre familiares y amigos', montoEnPesos, 1],
        ['fon', 'Fondo común de la comunidad', montoEnPesos, 1]
      ]
    ],
    [
      'Hogares',
      [
        ['pers', 'Habitantes', cifraEntera, 3],
        ['gini', 'Desigualdad de ingresos (Gini)', valor => cifra(valor, 2), 1],
        ['top', 'Parte de la riqueza en el 20% que más tiene', porciento(0), 2],
        ['edu', 'Instrucción de quienes trabajan, de 0 a 100', cifraEntera, 3],
        ['aut', 'Hogares con auto', cifraEntera, 3],
        ['own1', 'Hogares que no alquilan', porciento(0), 2]
      ]
    ],
    [
      'Casas, tierra y seguros',
      [
        ['hp', 'Precio de una casa común', montoEnPesos, 1],
        ['viv', 'Casas en el pueblo', cifraEntera, 3],
        ['lp', 'Precio de un lote de campo', montoEnPesos, 1],
        ['pri', 'Lo que cobran los seguros', montoEnPesos, 1],
        ['sin', 'Lo que pagan los seguros', montoEnPesos, 1],
        ['dan', 'Daños sin arreglar', montoEnPesos, 1]
      ]
    ],
    [
      'Estado',
      [
        ['gin', 'Recaudación', montoEnPesos, 1],
        ['gout', 'Gasto', montoEnPesos, 1],
        ['res', 'Resultado', montoEnPesos, 1],
        ['deuda', 'Deuda en pesos', montoEnPesos, 1],
        ['fx', 'Deuda con el organismo internacional', enDolares, 1]
      ]
    ],
    [
      'Bolsa, propiedad y ciencia',
      [
        ['ix', 'Índice de acciones (100 al comienzo)', cifraEntera, 1],
        ['vb', 'Acciones compradas y vendidas en el mes', montoEnPesos, 1],
        ['gem', 'Empresas y bancos del Estado', cifraEntera, 3],
        ['ava', 'Avances científicos', cifraEntera, 3]
      ]
    ],
    [
      'Luz, agua y gas',
      [
        ['emb', 'Agua en el embalse', porciento(0), 3],
        ['lcut', 'Luz que faltó', porciento(0), 3],
        ['aq', 'Calidad del agua', porciento(0), 3],
        ['acut', 'Agua que faltó', porciento(0), 3],
        ['gst', 'Meses de gas en los tanques', valor => cifra(valor, 1), 1],
        ['gcut', 'Gas que faltó', porciento(0), 3]
      ]
    ],
    [
      'Afuera',
      [
        ['exp', 'Exportaciones', montoEnPesos, 1],
        ['imp', 'Importaciones', montoEnPesos, 1],
        ['neto', 'Saldo', montoEnPesos, 1],
        ['usd', 'Reservas', enDolares, 1],
        ['tc', 'Precio del dólar', cotizacion, 1],
        ['giro', 'Dólares que se van por ganancias, viajes y ahorro', enDolares, 1],
        ['own', 'Empresas en manos de afuera', porciento(0), 2]
      ]
    ]
  ],
  CAMBIOS_MEDIDOS = CHG.flatMap(g => g[1]);
const mesFig = (clave, titulo, escribe, modo) => {
  const primerMes = Math.floor(mesConParte(Math.max(1, inicio()))) - 1,
    puntos = A.hist
      .filter(h => h.m >= Math.min(primerMes, A.hist.at(-1).m))
      .slice(-48)
      .map(h => [h.m, h[clave] || 0]);
  return figura('h_' + clave, titulo, {
    a: puntos,
    b: B && B.hist.map(h => [h.m, h[clave] || 0]),
    f: escribe,
    m: modo,
    d0: puntos[0][0],
    med: enVivo(),
    br: B ? mesConParte(separados[interfaz.vs].d) : 1e9,
    w: 340,
    h: 80,
    fecha: mesYAno,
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
    ].includes(clave)
  });
};

// ───── leyes: qué cambió en el producto que toca ─────
function efectoDe(ley) {
  if (!B) return '';
  const mes = A.hist.at(-1),
    mesSinCambio = B.hist.at(-1),
    bien = ley.g;
  if (typeof bien === 'number') {
    const x = Motor.PRODUCTOS_DEL_PUEBLO[bien],
      faltantes = (A.missP || [])[bien] || 0;
    return (
      `Cuesta ${montoEnPesos(A.ps[bien])}; sin el cambio, ${montoEnPesos(B.ps[bien])}. El mes pasado se vendieron ` +
      `${cifra(mes.gq[bien])} (${x.u}) contra ${cifra(mesSinCambio.gq[bien])}` +
      `${mes.gi[bien] > 1 ? `, y entraron ${cifra(mes.gi[bien])} de afuera` : ''}.` +
      `${faltantes > 10 ? ` Faltó en ${faltantes} compras.` : ''}`
    );
  }
  if (bien === 'elec' || bien === 'maq') {
    const empresa = bien === 'elec' ? 'tecno' : 'fab';
    return (
      `Precios de ${A.a[empresa].n}: ${conSigno((A.px[empresa] / B.px[empresa] - 1) * 100, 0)}` +
      `% contra el pueblo sin el cambio. Trabajan ${Motor.empleadosDe(A, empresa).length} personas contra ` +
      `${Motor.empleadosDe(B, empresa).length}.`
    );
  }
  return `Contra el pueblo sin el cambio: precios ${conSigno((A.cpi / B.cpi - 1) * 100, 1)}%, desempleo ${cifra(mes.un)}% y ${cifra(mesSinCambio.un)}%.`;
}
const COLS = [
  ['ing', 'Ingreso del mes', cuenta => (cuenta.ing === undefined ? cuenta.y : cuenta.ing), montoEnPesos],
  ['cons', 'Gasto del mes', cuenta => cuenta.cons || 0, montoEnPesos],
  ['fijo', 'Compra de siempre y gastos fijos', cuenta => cuenta.fijo || 0, montoEnPesos],
  ['dep', 'Ahorro en pesos', cuenta => cuenta.dep + (cuenta.froz || 0), montoEnPesos],
  ['usd', 'Ahorro en dólares', cuenta => cuenta.usd || 0, enDolares],
  ['deu', 'Deuda', cuenta => cuenta.loan + cuenta.hipo + (cuenta.card || 0), montoEnPesos],
  ['np', 'Personas', cuenta => cuenta.np, cifraEntera]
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

const filaDeFecha = ([dia, nombre, detalle, esFeriado]) =>
  `<li><span style="flex:1;min-width:0"><b>${nombre}</b>${detalle ? `<br><small class="mut">${detalle}</small>` : ''}</span>` +
  `<span style="white-space:nowrap">${fechaConAno(dia)}<br>` +
  `<small class="mut">${iniciaEnMinuscula(Motor.DIA[Motor.fechaDelDia(dia).wd])}${esFeriado ? ', feriado' : ''}</small></span></li>`;
const filaDeCambioQueQueda = ley =>
  `<li><span><b>${escapaHtml(ley.tit)}</b><br>${ley.reg.map(r => leeRegla(r)).join('<br>')}<br>` +
  `<small class="mut">${ley.id ? 'Desde el ' + fechaCorta(ley.d) : 'Desde el comienzo'}</small></span>` +
  `${ley.id ? `<button data-iax="saca" data-n="${ley.id}">Sacar</button>` : ''}</li>`;
// un renglón de la comparación: la comunidad y el resto, y abajo lo que cambió contra el otro pueblo
function filaDeComunidad([rotulo, i, escribe, modo], grupos, sinCambio) {
  const celda = j => {
    const diferencia =
      sinCambio && grupos[j][0] && sinCambio[j][0] ? `<br><small class="mut">${difer(grupos[j][i], sinCambio[j][i], modo)}</small>` : '';
    return `<td>${grupos[j][0] ? escribe(grupos[j][i]) : 'nadie'}${diferencia}</td>`;
  };
  return `<tr><td>${rotulo}</td>${[0, 1].map(celda).join('')}</tr>`;
}
function filaDeLote(empresa, i) {
  const trabaja = faltaLugar(empresa) ? 'Nadie' : empresa === 'estan' ? 'Estancia' : 'Cooperativa';
  const boton = `<button class="lk" data-ir="lote${i}">Lote ${i + 1}</button>`;
  const duenoYUso = `<td>${nombreDelDueno(A.land.o[i])}</td><td>${trabaja}</td><td>${Pueblo.lotUse(i)}</td>`;
  const arriendo = faltaLugar(empresa)
    ? 'nadie lo arrienda'
    : A.land.o[i] === empresa
      ? 'no paga'
      : montoEnPesos(Motor.arriendoDelLote(A, i));
  return `<tr><td>${boton}</td>${duenoYUso}<td>${arriendo}</td></tr>`;
}
const filaDeNumeroFijo = ([, , rotulo, valor, porque]) =>
  `<li><span>${rotulo}${porque ? `<br><span class="mut">${porque}</span>` : ''}</span><b>${valor}</b></li>`;
const detalleDeFijos = ([grupo, numeros]) =>
  `<details data-o="fj${grupo}"><summary>${grupo}</summary><div><ul class="rows">${numeros.map(filaDeNumeroFijo).join('')}</ul></div></details>`;

const PANEL = {
  cx: { t: 'Conexión con la IA', html: () => htmlCX() },
  fies: {
    t: 'Fiestas y feriados',
    html: () =>
      `<p class="mut">La fiesta es una costumbre y cada casa decide cuánto festeja. El feriado es una norma: lo pone o lo saca el Gobierno.</p>${huecoVivo('fl')}<p><button data-ir="gob">Cambiar los feriados desde el Gobierno</button></p><h3>Cuánto festejan todos</h3>${palancasHtml(['fie'])}`,
    din: {
      fl: () => {
        const fechas = Motor.seVienen(A, 364)
          .map(([k, d]) => [d, Motor.FIESTAS[k].n, Motor.FIESTAS[k].q, A.fer[k]])
          .concat(
            Object.keys(A.fer)
              .filter(k => !Motor.FIESTAS[k])
              .map(k => [Motor.cuandoEs(A.day, k), A.fer[k], '', 1])
          )
          .sort((x, y) => x[0] - y[0]);
        return `<ul class="rows">${fechas.map(filaDeFecha).join('')}</ul>`;
      }
    }
  },
  balanza: {
    t: 'Balanza comercial',
    w: 1,
    html: () => `<p class="mut">Todo lo que el pueblo le vende y le compra al exterior, bien por bien y servicio por servicio.</p><h3>Cómo viene mes a mes</h3>${huecoVivo('per')}<div class="figs">${huecoVivo('tot')}</div>${huecoVivo('mes')}
      <div class="dos"><section><h3>Lo que se vende afuera</h3>${huecoVivo('sale')}</section><section><h3>Lo que se compra afuera</h3>${huecoVivo('entra')}</section></div>
      <h3>La góndola: cuánto se hace acá y cuánto viene de afuera</h3>${huecoVivo('gon')}<h3>Lo demás que pagan los hogares</h3><p class="mut">Un comercio del pueblo puede vender algo hecho afuera. Acá se ve qué parte de lo que pagan los hogares termina saliendo.</p>${huecoVivo('serv')}<h3>Insumos para producir</h3>${huecoVivo('ins')}<h3>Reglas que la mueven</h3>${palancasHtml(['aut', 'ara', 'ret', 's_imp', 's_ins', 'wex', 'wgn', 'wal', 'tur'])}`,
    din: {
      per: () => queAbarca(A.hist),
      mes: () =>
        `<h3>El detalle de ${mesYAno(A.hist.at(-1).m)}</h3><p class="mut">Es el último mes cerrado.${B ? ' Al lado de cada número, la diferencia con el pueblo sin el cambio.' : ''}</p>`,
      tot: () => ['exp', 'imp', 'neto'].map(k => mesFig(k, ...CAMBIOS_MEDIDOS.find(c => c[0] === k).slice(1))).join(''),
      sale: () => {
        const balance = A.hist.at(-1).tb,
          sinCambio = B && B.hist.at(-1).tb;
        return barras(
          Motor.EXPORTACIONES.map((rubro, i) => [
            rubro[1] + (rubro[2] ? ' (servicio)' : ''),
            balance.x[i],
            `${montoEnPesos(balance.x[i])} <small>${frente(balance.x[i], sinCambio && sinCambio.x[i])}</small>`
          ]).sort((x, y) => y[1] - x[1]),
          'in'
        );
      },
      entra: () => {
        const balance = A.hist.at(-1).tb,
          sinCambio = B && B.hist.at(-1).tb;
        return barras(
          Motor.IMPORTACIONES.map((rubro, i) => [
            rubro[1] + (rubro[2] ? ' (servicio)' : ''),
            balance.m[i],
            `${montoEnPesos(balance.m[i])} <small>${frente(balance.m[i], sinCambio && sinCambio.m[i])}</small>`
          ]).sort((x, y) => y[1] - x[1]),
          'out'
        );
      },
      gon: () => {
        const mes = A.hist.at(-1),
          balance = mes.tb;
        return (
          `<div class="scroll"><table><thead><tr><th>Producto</th><th>Hecho acá</th><th>De afuera</th>` +
          `<th>Parte de afuera</th><th>Pagado afuera</th></tr></thead><tbody>` +
          `${Motor.PRODUCTOS_DEL_PUEBLO.map((producto, i) => {
            const deAca = balance.l[i],
              x = mes.gi[i],
              parte = deAca + x > 0.5 ? (x / (deAca + x)) * 100 : null;
            return (
              `<tr><td>${producto.n} <small class="mut">${producto.u}</small></td><td>${cifra(deAca)}</td><td>${cifra(x)}` +
              `</td><td>${parte === null ? 'no hubo' : porciento(0)(parte) + `<span class="st out"><i style="width:${parte}%"></i></span>`}` +
              `</td><td>${montoEnPesos(balance.v[i])}</td></tr>`
            );
          }).join('')}` +
          `</tbody></table></div>`
        );
      },
      serv: () => {
        const porRubro = {};
        Motor.LIVE.forEach(([nombre, , quienLoVende], i) => {
          const z = A.hist.at(-1).tb.s[i];
          if (z[0] <= 0 && faltaLugar(quienLoVende)) return;
          const suma = (porRubro[nombre] = porRubro[nombre] || [0, 0]);
          suma[0] += z[0];
          suma[1] += z[1];
        });
        return `<div class="scroll"><table><thead><tr><th>En qué</th><th>Pagaron</th><th>Se fue afuera</th><th>Parte de afuera</th></tr></thead><tbody>${Object.entries(
          porRubro
        )
          .sort((x, y) => y[1][0] - x[1][0])
          .map(([nombre, z]) => {
            const parte = z[0] > 0.5 ? Math.min(100, (z[1] / z[0]) * 100) : 0;
            return `<tr><td>${nombre}</td><td>${montoEnPesos(z[0])}</td><td>${montoEnPesos(z[1])}</td><td>${porciento(0)(parte)}<span class="st out"><i style="width:${parte}%"></i></span></td></tr>`;
          })
          .join('')}</tbody></table></div>`;
      },
      ins: () => {
        const balance = A.hist.at(-1).tb;
        return `<div class="scroll"><table><thead><tr><th>Insumo</th><th>Lo hace acá</th><th>Comprado acá</th><th>Comprado afuera</th></tr></thead><tbody>${Motor.MATS.map(
          ([n, p], i) => [n, p, balance.a[i], balance.b[i]]
        )
          .filter(([insumo, , comprado, traido]) => comprado + traido > 0 || alguienUsaElInsumo(insumo))
          .sort((x, y) => y[2] + y[3] - x[2] - x[3])
          .map(
            ([insumo, origen, comprado, traido]) =>
              `<tr><td>${insumo}</td><td>${origen === 'ext' || faltaLugar(origen) ? 'nadie' : A.a[origen].n}</td><td>${montoEnPesos(comprado)}</td><td>${montoEnPesos(traido)}</td></tr>`
          )
          .join('')}</tbody></table></div>`;
      }
    }
  },
  evol: {
    t: 'Evolución',
    w: 1,
    html: () =>
      `${B ? `<div class="leg">${leyenda()}</div>` : ''}${huecoVivo('vs')}${huecoVivo('per')}<p class="mut">Pasá el dedo o el mouse por un gráfico para leer cada mes.</p>${CHG.map(([n], g) => `<h3>${n}</h3><div class="figs dos2" data-d="g${g}"></div>`).join('')}<h3>Detalle</h3>${huecoVivo('ord')}${huecoVivo('marcas')}<details data-o="evt"><summary>Ver los datos en tabla</summary>${huecoVivo('tabla')}</details><div class="act"><button data-do="csv">Copiar los datos (CSV)</button></div>`,
    din: {
      vs: () => vsHtml(),
      per: () => queAbarca(A.hist),
      ...Object.fromEntries(CHG.map(([, l], g) => ['g' + g, () => l.map(c => mesFig(...c)).join('')])),
      ord: () => {
        if (!B) return '';
        const sinCambio = new Map(B.hist.map(h => [h.m, h])),
          efectos = CAMBIOS_MEDIDOS.map(([clave, titulo, escribe, modo]) => {
            const mes = A.hist.find(mes => {
              const otro = sinCambio.get(mes.m);
              return (
                otro &&
                Math.abs((mes[clave] || 0) - (otro[clave] || 0)) >
                  (modo === 1
                    ? Math.max(20, Math.abs(otro[clave] || 0) * 0.015) * (clave === 'gini' ? 0 : 1) + (clave === 'gini' ? 0.005 : 0)
                    : clave === 'pi'
                      ? 0.2
                      : 1)
              );
            });
            return (
              mes && [
                mes.m,
                titulo,
                (mes[clave] || 0) > (sinCambio.get(mes.m)[clave] || 0),
                escribe(mes[clave] || 0),
                escribe(sinCambio.get(mes.m)[clave] || 0)
              ]
            );
          })
            .filter(Boolean)
            .sort((x, y) => x[0] - y[0]);
        return efectos.length
          ? `<h3>En qué orden aparecieron los efectos</h3><p class="mut">El primer mes en que cada cosa se separó del pueblo sin el cambio.</p><ul class="rows">${efectos
              .slice(0, 14)
              .map(
                efecto =>
                  `<li><span>${efecto[1]}: ${efecto[2] ? 'sube' : 'baja'}<br><small class="mut">${efecto[3]} contra ${efecto[4]}</small></span><span class="mut">${mesYAno(efecto[0])}</span></li>`
              )
              .join('')}</ul>`
          : '';
      },
      marcas: () =>
        A.marks.length
          ? `<h3>Tus cambios</h3><ul class="rows">${A.marks
              .slice(-10)
              .reverse()
              .map(m => `<li><span>${m.t}</span><span class="mut">${mesYAno(m.m)}</span></li>`)
              .join('')}</ul>`
          : '',
      tabla: () =>
        `<div class="scroll"><table class="big"><thead><tr><th>Mes</th>${CAMBIOS_MEDIDOS.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${A.hist
          .slice(-24)
          .reverse()
          .map(mes => `<tr><td>${mesYAno(mes.m)}</td>${CAMBIOS_MEDIDOS.map(c => `<td>${c[2](mes[c[0]] || 0)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`
    }
  },
  leyes: {
    t: 'Leyes',
    html: () =>
      `<h3>Escribir una</h3>${htmlEscribe()}<h3>Vigentes</h3>${huecoVivo('vig')}${huecoVivo('queda')}` +
      `${huecoVivo('hist')}<h3>Decisiones</h3>${huecoVivo('decis')}<h3>Ya armadas</h3><div class="form">` +
      `<label for="lt">Qué dispone</label><select id="lt">` +
      `${opcionesHtml(Object.entries(Motor.LEYES_DE_PRODUCTO).map(([k, x]) => [k, x[0]]))}</select><p class="mut" id="lh"></p>` +
      `<label for="lg">Producto</label><select id="lg"></select><label for="lv" id="ll"></label>` +
      `<input type="number" id="lv" min="1" step="1"><button class="pri" data-law="new">Sancionar</button></div>` +
      `${huecoVivo('otras')}`,
    listo: () => armaFormularioDeLey(),
    din: {
      decis: () => htmlDecis(),
      queda: () =>
        (A.queda || []).length
          ? `<h3>Cosas que cambiaron para quedarse</h3><ul class="rows">${A.queda.map(filaDeCambioQueQueda).join('')}</ul>`
          : '',
      vig: () =>
        A.laws.length + Motor.leyesHoy(A).length
          ? `<ul class="rows">${Motor.leyesHoy(A).map(htmlNor).join('')}${A.laws.map(ley => `<li><span><b>${Motor.nombreDeLey(ley)}</b><br><small class="mut">Desde el ${fechaCorta(ley.d)}. ${efectoDe(ley)}</small></span><button data-rep="${ley.id}">Derogar</button></li>`).join('')}</ul>`
          : '<p class="mut">Todavía no sancionaste ninguna.</p>',
      otras: () =>
        `<div class="exp">${Object.entries(Motor.LEYES_DE_REGLA)
          .filter(([k]) => !Motor.hayLey(A, 'rule', k))
          .map(([k, x]) => `<button data-law="${k}">${x[0]}<span>${x[1]}</span></button>`)
          .join('')}</div>`,
      hist: () =>
        A.acts.length
          ? `<h3>Historial</h3><ul class="rows">${A.acts
              .slice(0, 12)
              .map(
                x =>
                  `<li><span>${x.on ? 'Sancionada' : 'Derogada'}: ${iniciaEnMinuscula(x.x)}</span><small class="mut">${fechaCorta(x.d)}</small></li>`
              )
              .join('')}</ul>`
          : ''
    }
  },
  exps: null, // está en experimento.js
  reglas: {
    t: 'Todas las reglas',
    html: () => `<p class="mut">Son las mismas que aparecen al tocar cada lugar. En color, lo que cambiaste.</p>${reglasDeLugaresQueHay().map(([clave, titulo]) => `<details data-o="rg_${clave}" name="rg"><summary>${titulo}</summary><div>${porTema(Motor.LISTA_DE_PALANCAS.filter(l => l.a === clave && rigeAca(l)).map(l => [l]))}</div></details>`).join('')}<div class="act"><button data-do="base">Volver a las reglas iniciales</button></div>
      <h3>Reglas automáticas</h3><p class="mut">Se revisan al cierre de cada mes.</p><div class="auto"><label class="w" for="ai">Si</label><select id="ai">${opcionesHtml(IND)}</select><select id="ac" aria-label="Comparación"><option value=">">&gt;</option><option value="<">&lt;</option></select><input id="av" type="number" value="3" aria-label="Valor del indicador"><label class="w" for="al">entonces</label><select id="al">${reglasDeLugaresQueHay().map(
        ([clave, titulo]) =>
          `<optgroup label="${titulo}">${Motor.LISTA_DE_PALANCAS.filter(l => l.a === clave && rigeAca(l))
            .map(
              regla =>
                `<option value="${regla.id}" ${regla.id === 'tasa' ? 'selected' : ''}>${regla.l}${regla.u === '$' ? ' (en pesos)' : ''}</option>`
            )
            .join('')}</optgroup>`
      ).join(
        ''
      )}</select><select id="ao" aria-label="Acción"><option value="+">sube</option><option value="-">baja</option><option value="=">fija en</option></select><input id="ax" type="number" value="5" aria-label="Cantidad"><label class="w" for="aa">para</label><select id="aa" class="w"></select><button class="w pri" data-do="auto">Agregar regla automática</button></div>${huecoVivo('autos')}`,
    listo: () => armaDestinatarios(),
    din: {
      autos: () =>
        `<ul class="rows">${A.auto
          .map((automatica, i) => {
            const indicador = IND.find(x => x[0] === automatica.i),
              regla = REGLA_POR_ID[automatica.l];
            return (
              `<li><span>Si ${indicador[1]} ${automatica.c === '>' ? 'supera' : 'baja de'} ` +
              `${cifra(automatica.v * (indicador[2] ? indicador[2]() : 1), 1)}, ${iniciaEnMinuscula(regla.l)} ` +
              `${{ '+': 'sube', '-': 'baja', '=': 'pasa a' }[automatica.o]} ${textoDelValor(regla, automatica.x)}` +
              `${automatica.a ? ' para ' + NAME(automatica.a) : ''}.<br><small class="mut">Se activó ${automatica.n || 0} ` +
              `${automatica.n === 1 ? 'vez' : 'veces'}</small></span><button data-au="${i}` +
              `" aria-label="Quitar regla">✕</button></li>`
            );
          })
          .join('')}` + `</ul>`
    }
  },
  gond: {
    t: 'Góndola',
    w: 1,
    html: () =>
      `${huecoVivo('can')}${huecoVivo('tab')}<p class="mut">Cambio desde el comienzo. Con asterisco, lo que siempre viene de afuera.</p><h3>Cada hogar vive su propia inflación</h3><p class="mut">Cuánto se encareció la compra de cada uno desde el comienzo, según los precios que vio la última vez.</p>${huecoVivo('infl')}`,
    din: {
      can: () => {
        const canasta = Motor.canastaBasica(A);
        return (
          `<p>Los ${Motor.PRODUCTOS_DEL_PUEBLO.length} productos cuestan hoy <b>${montoEnPesos(canasta)}` +
          `</b> por persona adulta y por mes. Al empezar costaban ` +
          `${montoEnPesos(Motor.sumaDe(Motor.PRODUCTOS_DEL_PUEBLO.map(g => g.q * g.p)))}. Un sueldo promedio los paga ` +
          `${cifra((A.hist.at(-1).wr * A.cpi) / 100 / canasta, 1)} veces.</p>`
        );
      },
      tab: () =>
        `<div class="scroll"><table><thead><tr><th>Producto</th><th>Precio</th><th>Cambio</th>` +
        `<th>${faltaLugar(Motor.PAPEL.super) ? 'Cómo se consigue' : 'Stock del súper'}</th></tr></thead><tbody>` +
        `${Motor.PRODUCTOS_DEL_PUEBLO.map((producto, i) => {
          const dias = A.a.super.st[i] / Math.max(0.01, A.dem[i]),
            conLey = A.laws.some(l => l.g === i);
          return (
            `<tr><td>${producto.n}${producto.o === 'X' ? '*' : ''} <small class="mut">${producto.u}` +
            `${conLey ? ', con ley' : ''}</small></td><td>${montoEnPesos(A.ps[i])}</td><td>` +
            `${conSigno((A.ps[i] / producto.p - 1) * 100, 0)}%</td><td>` +
            `${faltaLugar(Motor.PAPEL.super) ? 'se trae de afuera' : dias < 0.5 ? 'falta' : cifra(dias) + ' días'}` +
            `<span class="st ${dias < 4 ? 'lo' : ''}"><i style="width:${Math.min(100, (dias / 13) * 100)}` +
            `%"></i></span></td></tr>`
          );
        }).join('')}` +
        `</tbody></table></div>`,
      infl: () =>
        listaDeDatos(
          Motor.hogaresHabitados(A)
            .map(h => [A.a[h].n, Motor.encarecimiento(A.a[h]) - 1])
            .sort((x, y) => y[1] - x[1])
            .map(([n, v]) => [n, conSigno(v * 100, 1) + '%'])
        )
    }
  },
  oficios: {
    t: 'Oficios y sueldos',
    w: 1,
    html: () =>
      `<p class="mut">Cuando sobra gente de un oficio, su sueldo afloja en todos los lugares que lo emplean. Cuando falta, sube.</p>${huecoVivo('tab')}<h3>Probar</h3><div class="form"><label for="ot">Oficio</label><select id="ot">${opcionesHtml(
        Object.keys(A.tra || {})
          .sort()
          .map(k => [k, k]),
        'Albañil'
      )}</select><label for="on">Personas</label><input type="number" id="on" value="8" min="1" max="20"><div class="g2"><button data-of="llega">Que lleguen</button><button data-of="falta">Que falten</button></div></div>${palancasHtml(['s_sal', 's_res', 's_ofi', 'min', 'par'])}`,
    din: {
      tab: () => {
        const oficios = A.hist.at(-1).tra,
          sinCambio = B && B.hist.at(-1).tra;
        return (
          `<div class="scroll"><table><thead><tr><th>Oficio</th><th>Trabajan</th><th>Buscan</th><th>Vacantes</th>` +
          `<th>Sueldo medio</th>${sinCambio ? '<th>Contra sin el cambio</th>' : ''}</tr></thead><tbody>` +
          `${Object.entries(oficios)
            .filter(x => x[1][0] + x[1][1] + x[1][2])
            .sort((x, y) => y[1][3] - x[1][3])
            .map(
              ([oficio, z]) =>
                `<tr><td>${oficio}</td><td>${z[0]}</td><td>${z[1]}</td><td>${z[2]}</td><td>${z[0] ? montoEnPesos(z[3]) : 's/d'}` +
                `</td>${sinCambio ? `<td>${sinCambio[oficio] && sinCambio[oficio][0] && z[0] ? difer(z[3], sinCambio[oficio][3], 1) : ''}</td>` : ''}` +
                `</tr>`
            )
            .join('')}` +
          `</tbody></table></div>`
        );
      }
    }
  },
  comunidad: {
    t: 'Comunidad y solidaridad',
    html: () =>
      `<p class="mut">La comunidad católica comparte según lo que cada uno puede y lo que a cada uno le falta. El resto vive con las reglas de siempre.</p>${huecoVivo('tab')}${huecoVivo('fon')}<h3>Quiénes la forman</h3><div class="g2"><button data-com="todos">Todos</button><button data-com="algunos">Los del comienzo</button><button data-com="nadie">Nadie</button></div><p class="mut">Van personas, no casas enteras. Se suma gente por familiares, amigos o por la ayuda que recibió, y otros se alejan.</p><h3>Cuánto se comparte</h3>${palancasHtml(['fon', 'sol', 'mano', 's_fre'])}<h3>Hogares</h3>${huecoVivo('hog')}`,
    din: {
      tab: () => {
        const grupos = A.hist.at(-1).co,
          sinCambio = B && B.hist.at(-1).co,
          renglones = [
            ['Hogares', 0, cifraEntera, 3],
            ['Ingreso por persona adulta', 1, montoEnPesos, 1],
            ['Cuántas veces gana el quinto que más gana lo del que menos gana', 2, valor => cifra(valor, 1), 1],
            ['Ahorro promedio', 3, montoEnPesos, 1],
            ['Hicieron su compra de siempre', 4, porciento(0), 2]
          ];
        const aclara = sinCambio ? '<p class="mut">Abajo de cada número, la diferencia con el pueblo sin el cambio.</p>' : '';
        const filas = renglones.map(renglon => filaDeComunidad(renglon, grupos, sinCambio)).join('');
        return `<table><thead><tr><th></th><th>Comunidad</th><th>Resto</th></tr></thead><tbody>${filas}</tbody></table>${aclara}`;
      },
      fon: () =>
        A.fon
          ? listaDeDatos([
              ['Fondo común del último mes', montoEnPesos(A.fon.x || 0)],
              ['Hogares que pusieron', cifra(A.fon.put || 0)],
              ['Hogares que recibieron', cifra(A.fon.get || 0)]
            ])
          : '',
      hog: () =>
        `<ul class="rows">${Motor.hogaresHabitados(A)
          .map(
            casa =>
              `<li><button class="lk" data-ir="${casa}">${A.a[casa].n}</button><span class="mut">${A.a[casa].cat ? 'Comunidad' : ''}${Math.abs(A.a[casa].fc || 0) > 0.5 ? ` ${montoConSigno(A.a[casa].fc)}` : ''}</span></li>`
          )
          .join('')}</ul>`
    }
  },
  censo: {
    t: 'Censo',
    w: 1,
    html: () =>
      `<p class="mut">Cuenta y registra. No clasifica ni puntúa a nadie.</p>${huecoVivo('ce')}<h3>Por barrio</h3>${huecoVivo('cb')}<h3>Hogar por hogar</h3><label class="mut" for="cs">Ordenar por</label><select id="cs">${opcionesHtml(COLS, interfaz.sort)}</select>${huecoVivo('ct')}<h3>Dónde trabaja la gente</h3>${huecoVivo('cj')}<h3>Qué produce el pueblo</h3><p class="mut">Lo que cada sector agregó el mes pasado: lo que vendió menos lo que les compró a otros. En el Estado, los sueldos.</p>${huecoVivo('cm')}${huecoVivo('cd')}`,
    din: {
      ce: () => {
        const gente = A.p,
          activos = gente.filter(p => p.t === 'activo'),
          casas = Motor.hogaresHabitados(A),
          cuantos = cumple => gente.filter(cumple).length,
          ingresos = casas.map(x => COLS[0][2](A.a[x])).sort((a, b) => a - b),
          propias = casas.filter(x => !A.a[x].alq).length;
        return (
          listaDeDatos([
            ['Habitantes', cifra(gente.length)],
            ['Hogares', cifra(casas.length)],
            ['Nacieron desde el comienzo', cifra(A.born)],
            ['Murieron', cifra(A.dead.length)],
            ['Se fueron del pueblo', cifra(A.gone)],
            ['Con empleo', cifra(activos.filter(p => p.job).length)],
            ['Buscan trabajo', cifra(activos.filter(p => !p.job).length)],
            ['Personas enfermas hoy', cifra(cuantos(p => p.sick))],
            ['Hogar del medio: ingreso del mes', montoEnPesos((ingresos[(ingresos.length - 1) >> 1] + ingresos[ingresos.length >> 1]) / 2)],
            ['Viven en casa propia', `${propias} de ${casas.length} hogares`]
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
            ].map(([rango, desde, hasta]) => {
              const total = cuantos(p => p.age >= desde && p.age < hasta);
              return [rango, total, String(total)];
            }),
            'in'
          )
        );
      },
      cb: () => {
        const casas = Motor.hogaresHabitados(A),
          barrios = [
            ['Country', 'Country'],
            ['Resto del pueblo', ''],
            ['Villa', 'Villa']
          ].map(([n, k]) => [n, casas.filter(h => barrio(h) === k)]),
          promedia = (lista, saca) => (lista.length ? Motor.sumaDe(lista.map(h => saca(A.a[h]))) / lista.length : 0),
          medidas = [
            ['Hogares', lista => cifra(lista.length)],
            ['Personas', lista => cifra(Motor.sumaDe(lista.map(h => A.a[h].np)))],
            ['Ingreso medio de un hogar', lista => montoEnPesos(promedia(lista, COLS[0][2]))],
            ['Ahorro medio', lista => montoEnPesos(promedia(lista, COLS.find(c => c[0] === 'dep')[2]))],
            ['Con auto', lista => cifra(lista.filter(h => A.a[h].dur.auto).length)],
            [
              'Con empleo, de cada 100 que trabajan o buscan',
              lista => {
                const activos = A.p.filter(p => p.t === 'activo' && lista.includes(p.h));
                return activos.length ? cifra((activos.filter(p => p.job).length / activos.length) * 100) : 's/d';
              }
            ]
          ];
        return (
          `<table class="xt"><thead><tr><th></th>${barrios.map(x => `<th>${x[0]}</th>`).join('')}</tr></thead><tbody>` +
          `${medidas.map(([rotulo, mide]) => `<tr><td>${rotulo}</td>${barrios.map(x => `<td>${mide(x[1])}</td>`).join('')}</tr>`).join('')}` +
          `</tbody></table>`
        );
      },
      ct: () => {
        const orden = COLS.find(c => c[0] === interfaz.sort) || COLS[0];
        return (
          `<div class="scroll"><table class="big"><thead><tr><th>Hogar</th>${COLS.map(c => `<th>${c[1]}</th>`).join('')}` +
          `<th>Hizo su compra de siempre</th><th>Vivienda</th><th>Auto</th></tr></thead><tbody>` +
          `${Motor.hogaresHabitados(A)
            .map(x => [x, orden[2](A.a[x])])
            .sort((a, b) => b[1] - a[1])
            .map(([x]) => {
              const cuenta = A.a[x];
              return (
                `<tr><td><button class="lk" data-ir="${x}">${cuenta.s}</button></td>` +
                `${COLS.map(c => `<td>${c[3](c[2](cuenta))}</td>`).join('')}<td>${cifra(Math.min(1, cuenta.cov) * 100)}%</td>` +
                `<td>${cuenta.sin ? 'Sin escritura' : cuenta.alq ? 'Alquila' : cuenta.hipo > 1 ? 'Hipoteca' : 'Propia'}</td>` +
                `<td>${cuenta.dur.auto ? Motor.COVER[Motor.seguroDelAuto(A, cuenta)] : 'No tiene'}</td></tr>`
              );
            })
            .join('')}` +
          `</tbody></table></div>`
        );
      },
      cj: () => {
        const porLugar = {};
        for (const persona of A.p) if (persona.job) (porLugar[Motor.place(persona)] = porLugar[Motor.place(persona)] || []).push(persona.w);
        return (
          `<div class="scroll"><table><thead><tr><th>Lugar</th><th>Gente</th><th>Sueldo medio</th>` +
          `<th>Busca</th></tr></thead><tbody>` +
          `${Object.entries(porLugar)
            .sort((a, b) => b[1].length - a[1].length)
            .map(
              ([lugar, sueldos]) =>
                `<tr><td><button class="lk" data-ir="${lugar}">${Pueblo.LABEL[lugar] || NAME(lugar)}</button></td><td>` +
                `${sueldos.length}</td><td>${montoEnPesos(Motor.sumaDe(sueldos) / sueldos.length)}</td><td>` +
                `${A.a[lugar] && A.a[lugar].op ? `${A.a[lugar].op}, a ${montoEnPesos(Motor.PUESTO_POR_EMPRESA[lugar][0] * A.a[lugar].of)}` : ''}` +
                `</td></tr>`
            )
            .join('')}` +
          `</tbody></table></div>`
        );
      },
      cm: () => {
        const sectores = Object.entries(A.hist.at(-1).va),
          total = Motor.sumaDe(sectores.map(x => x[1]));
        return barras(
          sectores.sort((a, b) => b[1] - a[1]).map(([k, x]) => [k, x, cifra((x / total) * 100) + '%']),
          'in'
        );
      },
      cd: () =>
        A.dead.length
          ? `<h3>Quiénes murieron</h3><ul class="rows">${A.dead
              .slice(0, 12)
              .map(
                muerto =>
                  `<li><span>${muerto.n} ${muerto.ap}, ${muerto.age}${muerto.why ? ', ' + muerto.why : ''}</span><small class="mut">${mesYAno(mesConParte(muerto.d))}</small></li>`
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
        .sort((x, y) => !!y.fijo - !!x.fijo || nombreCompleto(x).localeCompare(nombreCompleto(y)))
        .map(
          persona =>
            `<option value="${persona.id}" ${interfaz.per === persona.id ? 'selected' : ''}>${nombreCompleto(persona)}, ${persona.age}</option>`
        )
        .join('')}</select>${huecoVivo('rl')}`,
    din: {
      rl: () => {
        const elegida = A.p.find(p => p.id === interfaz.per),
          lazos = Motor.todosLosVinculos(A),
          tipos = nombresDeVinculos(),
          vistos = new Set(interfaz.rel),
          cuantos = {},
          porId = new Map(A.p.map(p => [p.id, p]));
        Vinculos.show(A, elegida ? elegida.id : null, vistos);
        for (const lazo of lazos) cuantos[lazo[2]] = (cuantos[lazo[2]] || 0) + 1;
        if (!elegida) {
          const grados = {};
          for (const lazo of lazos)
            if (vistos.has(lazo[2])) {
              grados[lazo[0]] = (grados[lazo[0]] || 0) + 1;
              grados[lazo[1]] = (grados[lazo[1]] || 0) + 1;
            }
          const masUnidos = Object.entries(grados)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6);
          return `<h3>Qué vínculos ver</h3><div class="rel">${Object.entries(tipos)
            .map(
              ([tipo, rotulo]) =>
                `<button data-rel="${tipo}" aria-pressed="${vistos.has(tipo)}"><i style="background:var(--v-${tipo})"></i>${rotulo}<span>${cuantos[tipo] || 0}</span></button>`
            )
            .join(
              ''
            )}</div>${masUnidos.length ? `<h3>Quiénes tienen más vínculos de estos</h3><ul class="rows">${masUnidos.map(([i, cantidad]) => `<li><button class="lk" data-nodo="${i}">${nombreCompleto(porId.get(+i))}</button><b>${cantidad}</b></li>`).join('')}</ul>` : ''}`;
        }
        const suyos = lazos.filter(l => l[0] === elegida.id || l[1] === elegida.id);
        return (
          `<div class="act"><button data-ir="p${elegida.id}">Ver su tablero</button><button data-nodo="">Ver a todas</button></div>` +
          Object.entries(tipos)
            .map(([tipo, rotulo]) => {
              const suyo = suyos.filter(x => x[2] === tipo);
              return suyo.length
                ? `<h3 class="rt"><i style="background:var(--v-${tipo})"></i>${rotulo}</h3><ul class="rows">${suyo
                    .map(x => {
                      const otra = porId.get(x[0] === elegida.id ? x[1] : x[0]);
                      return `<li><button class="lk" data-nodo="${otra.id}">${nombreCompleto(otra)}</button><small class="mut r">${x[3]}</small></li>`;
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
      `<p class="mut">Plata que entra de afuera, y lo que se lleva a cambio. Para vender un lote o invertir en una empresa, tocalos en el mapa.</p><h3>Crédito internacional</h3>${huecoVivo('fmi')}${A.border === 'pais' ? `<div class="act"><button data-abre="gob" data-act="Pedir un crédito internacional de ">Pedir un crédito</button></div>${palancasHtml(['f_tas', 'f_pla', 'f_met'])}` : '<p class="mut">Solo lo puede pedir el gobierno nacional.</p>'}<h3>Dueños de afuera</h3>${huecoVivo('due')}${palancasHtml(['ied', 'cue'])}<h3>Tierras</h3>${huecoVivo('tie')}${palancasHtml(['tie', 'cam'])}`,
    din: {
      fmi: () => {
        const prestamo = A.fmi,
          gobierno = A.a.gob;
        return gobierno.fx > 0.5 || prestamo.left > 0.5
          ? listaDeDatos([
              ['Debe el Estado', enDolares(gobierno.fx || 0)],
              ['Falta desembolsar', enDolares(prestamo.left)],
              ['Cuota mensual de capital', prestamo.grace > 0 ? `empieza en ${prestamo.grace} meses` : enDolares(prestamo.quota)],
              ['Resultado fiscal del último mes', cifra(A.hist.at(-1).resP, 1) + '% del producto'],
              ...(prestamo.bad ? [['Meses de atraso', prestamo.bad]] : [])
            ])
          : '<p class="mut">El Estado no le debe nada al organismo.</p>';
      },
      due: () =>
        listaDeDatos(
          Motor.firmas(A)
            .filter(f => A.own[f].ext > 0.004)
            .map(f => [A.a[f].n, cifra(A.own[f].ext * 100) + '%'])
        ),
      tie: () =>
        `<p class="mut">Un lote vale hoy ${montoEnPesos(A.land.p)}` +
        `. El precio sale de lo que rinde el arriendo comparado con dejar la plata en el banco.</p><div class="scroll">` +
        `<table><thead><tr><th>Lote</th><th>Dueño</th><th>Lo trabaja</th><th>Uso</th><th>Arriendo</th></tr></thead>` +
        `<tbody>${Motor.QUIEN_TRABAJA_EL_LOTE.map(filaDeLote).join('')}</tbody></table></div>`
    }
  },
  noti: {
    t: 'Noticias',
    html: () => huecoVivo('l'),
    din: {
      l: () =>
        A.news.length
          ? `<ul class="rows">${A.news
              .slice(0, 60)
              .map(n => `<li><span>${n.t}</span><small class="mut">${fechaCorta(n.d)}</small></li>`)
              .join('')}</ul>`
          : '<p class="mut">Todavía no pasó nada fuera de lo común.</p>'
    }
  },
  sup: {
    t: 'Supuestos y fuentes',
    html: () =>
      `<p>Sirve para entender cómo se mueve el conjunto, no para predecir. El pueblo es hipotético: los precios y sueldos de partida se tomaron de valores reales de diciembre de 2026. Cómo reacciona cada uno es un supuesto: cambialo y fijate si tu conclusión se mantiene.</p>` +
      `${huecoVivo('aud')}<details data-o="fue"><summary>De dónde salen los precios</summary><div><ul class="rows">` +
      `${FUENTES.map(([rotulo, fuente, enlace]) => `<li><span>${rotulo}<br><a href="${enlace}" target="_blank" rel="noopener">${fuente}</a></span></li>`).join('')}` +
      `</ul><p class="mut">Estimados sin una fuente directa: tarifas de luz, agua y gas, papel higiénico, computadora, auto usado, valor de venta de una casa, pasajes, y los sueldos y servicios que no están en la lista. Cantidades, márgenes y productividad están ajustados para que el pueblo arranque estable.</p></div></details>` +
      `<h3>Cómo reacciona cada uno</h3>${porTema(Motor.LISTA_DE_PALANCAS.filter(l => l.a === 'sup').map(l => [l]))}` +
      `<h3>Números fijos</h3><p class="mut">No se mueven desde acá, pero también deciden resultados. Son elegidos para que el pueblo funcione, no medidos.</p>` +
      `${Motor.FIJOS.map(detalleDeFijos).join('')}`,
    din: {
      aud: () => {
        const descuadre = Motor.revisaLasCuentas(A);
        return `<p class="mut">${descuadre < 0.01 ? 'Las cuentas cierran: cada peso que sale de un lado entra en otro.' : 'Descuadre contable: ' + cifra(descuadre, 2)}</p>`;
      }
    }
  },
  front: {
    t: 'Plata que entra y sale del pueblo',
    html: () => `<p class="mut">Todo lo que cruzó la frontera el mes pasado, en pesos.</p>${huecoVivo('cruce')}`,
    din: {
      cruce: () => {
        const cuentas = A.border === 'pais' ? ['ext'] : ['ext', 'bc'],
          renglones = PLATA_QUE_CRUZA_LA_FRONTERA.map(([concepto, patron]) => {
            let i = 0,
              sale = 0;
            for (const x of cuentas) {
              for (const [motivo, monto] of Object.entries(A.prev[x].out)) if (patron.test(motivo)) i += monto;
              for (const [motivo, monto] of Object.entries(A.prev[x].in)) if (patron.test(motivo)) sale += monto;
            }
            return [concepto, i, sale];
          });
        renglones.push(['<b>Total</b>', Motor.sumaDe(renglones.map(x => x[1])), Motor.sumaDe(renglones.map(x => x[2]))]);
        return `<div class="scroll"><table><thead><tr><th>Concepto</th><th>Entra</th><th>Sale</th><th>Saldo</th></tr></thead><tbody>${renglones.map(([concepto, i, sale]) => `<tr><td>${concepto}</td><td>${montoEnPesos(i)}</td><td>${montoEnPesos(sale)}</td><td>${montoEnPesos(i - sale)}</td></tr>`).join('')}</tbody></table></div><p class="mut">No incluye préstamos nuevos ni auxilios financieros.</p>`;
      }
    }
  },
  canasta: {
    t: 'Canasta de una persona',
    html: () => {
      const elegida = persona(interfaz.sel);
      return elegida
        ? `<p class="mut">Cuánto consume ${elegida.n} por mes. Cada toque suma o resta un cuarto de lo que consumía al comienzo.</p><div class="act"><button data-ir="${interfaz.sel}">Volver a su tablero</button><button data-can="todo">Volver a lo de siempre</button></div>${huecoVivo('l')}`
        : '<p class="mut">Elegí primero a una persona en el mapa.</p>';
    },
    din: {
      l: () => {
        const elegida = persona(interfaz.sel);
        if (!elegida) return '';
        return (
          `<p>En total, <b>${montoEnPesos(Motor.sumaDe(Motor.PRODUCTOS_DEL_PUEBLO.map((g, i) => g.q * Motor.consumoQueQuiere(elegida, i) * A.ps[i])))}` +
          `</b> por mes a los precios de hoy.</p><ul class="can">` +
          `${Motor.PRODUCTOS_DEL_PUEBLO.map((producto, i) => {
            const consumo = producto.q * Motor.consumoQueQuiere(elegida, i),
              propia = elegida.can && elegida.can[i];
            return (
              `<li><span>${producto.n}<small class="mut">${cifra(consumo, consumo < 10 ? 1 : 0)} ${producto.u} · ` +
              `${montoEnPesos(consumo * A.ps[i])}</small></span><button data-can="${i}" data-x="-1" aria-label="Menos ` +
              `${iniciaEnMinuscula(producto.n)}">−</button><b class="${propia !== undefined ? 'mod' : ''}">` +
              `${porciento(0)((propia === undefined ? 1 : propia) * 100)}</b><button data-can="${i}` +
              `" data-x="1" aria-label="Más ${iniciaEnMinuscula(producto.n)}">+</button></li>`
            );
          }).join('')}` +
          `</ul>`
        );
      }
    }
  }
};
function armaFormularioDeLey(keep) {
  // formulario de ley: productos posibles y un valor de partida, en pesos
  const tipo = $('lt').value,
    selector = $('lg'),
    anterior = selector.value;
  if (!keep)
    selector.innerHTML =
      Motor.PRODUCTOS_DEL_PUEBLO.map((x, i) =>
        tipo === 'sos' && x.o !== 'L' ? '' : `<option value="${i}" ${String(i) === (anterior || '12') ? 'selected' : ''}>${x.n}</option>`
      ).join('') +
      (tipo === 'open'
        ? Object.entries(Motor.RUBROS_QUE_SE_ABREN)
            .map(([clave, x]) => `<option value="${clave}" ${clave === anterior ? 'selected' : ''}>${x[0]}</option>`)
            .join('')
        : '');
  const x = Motor.PRODUCTOS_DEL_PUEBLO[selector.value],
    i = +selector.value;
  $('lh').textContent =
    tipo === 'open' && Motor.RUBROS_QUE_SE_ABREN[selector.value]
      ? Motor.RUBROS_QUE_SE_ABREN[selector.value][1]
      : tipo === 'open' && x.o === 'X'
        ? 'Este producto ya viene de afuera: la ley cambia el precio al que entra.'
        : Motor.LEYES_DE_PRODUCTO[tipo][1] +
          (tipo === 'sos' || tipo === 'open' ? '' : ' Queda fijo en pesos aunque suban los demás precios.');
  $('ll').textContent =
    tipo === 'open'
      ? 'Precio de afuera, en % del precio local inicial'
      : `Precio en pesos (${x.u}). Hoy: ${montoEnPesos(tipo === 'sos' ? A.pc[i] : A.ps[i])}`;
  $('lv').value =
    tipo === 'open' ? 70 : Math.round(((tipo === 'sos' ? A.pc[i] : A.ps[i]) * (tipo === 'max' ? 0.85 : 1.2) * Motor.PESO) / 10) * 10;
}
function armaDestinatarios() {
  const regla = REGLA_POR_ID[$('al').value];
  $('aa').innerHTML =
    '<option value="">Todos</option>' +
    (regla.sc ? (regla.sc === 'hh' ? htmlDeGrupos() : '') + htmlDeOpciones(Motor.deSc(A, regla.sc).filter(sigueActivo)) : '');
}

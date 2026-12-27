/* Economía Espejo · oficina: listados de gente y casas, los dos mundos, la Bolsa, la propiedad, la ciencia y los libros de cada empresa.
   Usa el mismo formato que paneles.js y suma sus paneles a PANEL. */
const nombreDelDueno = dueno => (dueno === 'gob' ? 'Estado' : dueno === 'ext' ? 'Gente de afuera' : A.a[dueno] ? A.a[dueno].n : 'Nadie'); // cómo se nombra a un dueño
const solapas = (campo, opciones) =>
  `<div class="seg" role="group">${opciones.map(([valor, rotulo]) => `<button data-set="${campo}:${valor}" aria-pressed="${interfaz[campo] === valor}">${rotulo}</button>`).join('')}</div>`;
const filaDeTabla = fila => `<tr${fila.k ? ` class="${fila.k}"` : ''}>${(fila.c || fila).map(c => `<td>${c}</td>`).join('')}</tr>`;
const tabla = (cab, filas, big) =>
  `<div class="scroll"><table${big ? ' class="big"' : ''}><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead>` +
  `<tbody>${filas.map(filaDeTabla).join('')}</tbody></table></div>`;
const enlaceA = (id, rotulo) => `<button class="lk" data-ir="${id}">${rotulo}</button>`,
  plano1 = texto =>
    texto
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
    ap: ['Apellido', (una, otra) => (una.ap + una.n).localeCompare(otra.ap + otra.n)],
    su: ['Sueldo', (una, otra) => (otra.w || 0) - (una.w || 0)],
    ed: ['Edad', (una, otra) => otra.age - una.age]
  },
  ORDH = {
    n: ['Apellido', (una, otra) => A.a[una].n.localeCompare(A.a[otra].n)],
    y: ['Ingreso', (una, otra) => A.a[otra].y - A.a[una].y],
    w: ['Patrimonio', (una, otra) => Motor.patrimonioTotal(A, otra) - Motor.patrimonioTotal(A, una)],
    np: ['Habitantes', (una, otra) => A.a[otra].np - A.a[una].np]
  };

// ───── dos mundos: una línea que se abre en dos ─────
const MED = {
  hogar: [
    ['Patrimonio', (W, casa) => Motor.patrimonioTotal(W, casa)],
    [
      'Ahorros',
      (W, casa) => {
        const cuenta = W.a[casa];
        return cuenta.dep + (cuenta.cash || 0) + (cuenta.froz || 0) + (cuenta.usd || 0) * W.tc;
      }
    ],
    ['Ingreso del mes', (W, casa) => W.a[casa].y || 0],
    [
      'Deudas',
      (W, casa) => {
        const cuenta = W.a[casa];
        return cuenta.loan + cuenta.hipo + (cuenta.card || 0);
      }
    ]
  ],
  empresa: [
    ['Resultado del mes', (W, empresa) => (W.lib[empresa] && W.lib[empresa].p ? W.lib[empresa].p.R : 0)],
    ['Ventas del mes', (W, empresa) => W.a[empresa].rev || 0],
    ['En caja', (W, empresa) => W.a[empresa].dep],
    [
      'Patrimonio en los libros',
      (W, empresa) => {
        const historia = W.lib[empresa] && W.lib[empresa].h.at(-1);
        return historia ? historia[5] : 0;
      }
    ]
  ]
};
const SIN_INSTITUTO = '<p class="mut">En este pueblo no hay instituto de investigación: nadie investiga.</p>';
const COMO_INVESTIGA =
  '<p class="mut">El instituto investiga todos los meses. Con más gente y mejores equipos se acerca antes a un resultado, ' +
  'pero cuándo llega no se sabe. Después, cada avance tarda en llegar a todos.</p>';
const IR_AL_INSTITUTO = '<div class="act"><button data-abre="inst">Ir al instituto</button></div>';
const claveDe = id => (id === 'plaza' || !tipo(id) ? 'plaza' : id);
function medidas(id) {
  // qué se puede mirar de cada uno: primero lo semanal, después lo que se mide una vez por mes
  const lista =
      id === 'plaza'
        ? GRAL.map((g, i) => ({ n: g[0], f: g[1], m: g[2], s: gral(i)[3], sem: 1 }))
        : series(id).map(([n, f, m, s]) => ({ n: n.split(': ')[0], f, m, s, sem: 1 })),
    vistas = new Set(lista.map(x => x.n));
  for (const [nombre, , serie, escribe, modo] of tablero(id).T)
    if (
      serie &&
      !vistas.has(nombre) &&
      !(nombre === 'Ingreso del mes' && vistas.has('Ingreso')) &&
      !(nombre === 'Ventas del mes' && vistas.has('Ventas del mes'))
    )
      lista.push({ n: nombre, f: escribe, m: modo, s: serie });
  const i = lista.findIndex(x => /^Patrimonio/.test(x.n));
  if (i > 0) lista.unshift(...lista.splice(i, 1));
  return lista;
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
  cie: ['Quién investiga', 'Avances', 'Reglas'],
  dos: ['El gráfico', 'Quién quedó con más']
};
function enSolapas(panel, clave, titulos) {
  // reparte lo que ya está dibujado en solapas; las que no se ven no se calculan
  let secciones = [...panel.querySelectorAll(':scope > section[data-t]')];
  const cab = panel.querySelector(':scope > .cab'),
    barra = document.createElement('div');
  barra.className = 'tabs';
  barra.setAttribute('role', 'group');
  if (!secciones.length) {
    if (!titulos) return;
    const hijos = [...panel.children].filter(e => e !== cab),
      cuantosH3 = hijos.filter(e => e.tagName === 'H3').length,
      nom = titulos === 1 ? null : titulos;
    let seccion = null,
      i = 0;
    const nueva = titulo => {
      seccion = document.createElement('section');
      seccion.dataset.t = titulo;
      panel.append(seccion);
      secciones.push(seccion);
    };
    if (nom && nom.length > cuantosH3) nueva(nom[i++]);
    for (const hijo of hijos) {
      if (hijo.tagName === 'H3') {
        nueva(nom ? nom[i++] : hijo.textContent);
        hijo.hidden = !nom || plano1(hijo.textContent) === plano1(seccion.dataset.t);
      }
      if (seccion) seccion.append(hijo);
    }
  }
  if (secciones.length < 2) return;
  const visible = secciones.find(s => s.dataset.t === interfaz.tb[clave]) || secciones[0];
  for (const seccion of secciones) {
    seccion.hidden = seccion !== visible;
    const boton = document.createElement('button');
    boton.dataset.tb = clave + ':' + seccion.dataset.t;
    boton.textContent = seccion.dataset.t;
    boton.setAttribute('aria-pressed', seccion === visible);
    barra.append(boton);
  }
  secciones[0].before(barra);
}
function aQuienSeMira() {
  // lo elegido puede no estar más: otro pueblo sin ese lugar, o sin esa persona
  const elegido = interfaz.dq || 'plaza';
  const seFue = /^p\d+$/.test(elegido) && !A.p.some(p => 'p' + p.id === elegido);
  return seFue || faltaLugar(elegido) ? 'plaza' : claveDe(elegido);
}
function bifurca() {
  const id = aQuienSeMira(),
    lista = medidas(id),
    medida = lista.find(x => x.n === interfaz.dm) || lista[0];
  if (!medida) return '<p class="mut">De esto no hay una medida para comparar.</p>';
  const ramal = separados[interfaz.vs],
    mia = medida.s(A),
    otra = B ? medida.s(B) : null,
    desdeOtro = B ? (medida.sem ? ramal.d : mesConParte(ramal.d)) : 1e9,
    ult = mia.length ? mia.at(-1)[0] : 0,
    ini = medida.sem ? inicio() : mesConParte(inicio()) - 1,
    primerDia = mia.length ? Math.max(mia[0][0], Math.min(ini, ult)) : 0,
    med = enVivo(),
    ancho = Math.max(300, Math.min(600, $('ficha').clientWidth - 38));
  const miValor = mia.length ? mia.at(-1)[1] : 0,
    otroValor = otra && otra.length ? otra.at(-1)[1] : null;
  const elegir = `<label class="mut" for="dm">Qué mirar</label><select id="dm" data-ui="dm">${opcionesHtml(
    lista.map(x => [x.n, x.n]),
    medida.n
  )}</select>`;
  const titulo = `${medida.n}${id === 'plaza' ? '' : ' de ' + NAME(id)}`;
  const grafico = figura('dos', titulo, {
    a: mia,
    b: otra,
    f: medida.f,
    m: medida.m,
    d0: primerDia,
    br: desdeOtro,
    w: ancho,
    h: Math.round(ancho * 0.5),
    fecha: medida.sem ? fechaConAno : mesYAno,
    big: 1,
    med,
    cu: B ? fechaConAno(ramal.d) : ''
  });
  return (
    elegir +
    grafico +
    (otroValor === null
      ? '<p>Todavía hay un solo mundo. Hacé un cambio en el mapa o elegí un experimento, y desde ese día la línea se abre en dos.</p>'
      : comparaLosMundos(medida, miValor, otroValor))
  );
}
function comparaLosMundos(medida, miValor, otroValor) {
  const diferencia = difer(miValor, otroValor, medida.m),
    sube = miValor > otroValor,
    sinCambio = interfaz.vs === 'antes' ? 'el cambio' : 'tus cambios';
  const frase =
    diferencia === 'igual'
      ? `Hoy da lo mismo en los dos mundos: ${medida.f(miValor)}.`
      : `En tu pueblo, ${medida.f(miValor)}. Sin ${sinCambio}, ${medida.f(otroValor)}. ` +
        `${sube ? 'Más' : 'Menos'} que en el otro mundo: <b>${diferencia}</b>.`;
  return `<p>${frase}${medida.sem ? '' : ' Esto se mide una vez por mes.'}</p>`;
}
function divide() {
  // quién quedó con más y quién con menos que en el otro mundo
  if (!B || B.day !== A.day) return B ? '<p class="mut">Poniendo al día al otro pueblo…</p>' : '';
  const porEmpresa = interfaz.dt === 'e',
    opciones = MED[porEmpresa ? 'empresa' : 'hogar'],
    medida = opciones.find(x => x[0] === interfaz.dv) || opciones[0],
    ids = porEmpresa ? Motor.firmas(A).filter(f => !A.a[f].shut || !B.a[f].shut) : Motor.hogares(A).filter(h => A.a[h].np || B.a[h].np),
    filas = ids.map(id => {
      const i = porEmpresa ? !A.a[id].shut : !!A.a[id].np,
        j = porEmpresa ? !B.a[id].shut : !!B.a[id].np;
      return [id, i && j ? medida[1](A, id) - medida[1](B, id) : null, i];
    }),
    enLosDos = filas.filter(x => x[1] !== null).sort((x, y) => y[1] - x[1]),
    enUno = filas.filter(x => x[1] === null),
    distancias = enLosDos.map(x => Math.abs(x[1])).sort((x, y) => y - x),
    tope = Math.max(1, distancias[0] > 3 * (distancias[3] || 0) && distancias[3] > 3 ? distancias[3] * 1.3 : distancias[0] || 1),
    margen = 3,
    mas = enLosDos.filter(x => x[1] > margen).length,
    men = enLosDos.filter(x => x[1] < -margen).length;
  const cabeza = `<div class="g2"><label class="mut">De quiénes<select data-ui="dt">${opcionesHtml(
    [
      ['h', 'Casas'],
      ['e', 'Empresas']
    ],
    interfaz.dt
  )}</select></label><label class="mut">Qué comparar<select data-ui="dv">${opcionesHtml(
    opciones.map(x => [x[0], x[0]]),
    medida[0]
  )}</select></label></div><p><b>${mas}</b> con más que en el otro mundo, <b>${men}</b> con menos y <b>${enLosDos.length - mas - men}</b> igual.</p>`;
  const barra = ([id, x]) =>
    `<li><button class="lk" data-dq="${id}">${A.a[id].n}</button>` +
    `<span class="ej"><i class="${x < 0 ? 'me' : 'ma'}${Math.abs(x) > tope ? ' cor' : ''}" ` +
    `style="width:${Math.min(1, Math.abs(x) / tope) * 50}%"></i></span><b>${Math.abs(x) <= margen ? 'igual' : montoConSigno(x)}</b></li>`;
  const nombraSuelto = ([id, , i]) => `${(i ? A : B).a[id].n} (${i ? 'en el tuyo' : 'en el otro'})`;
  return (
    cabeza +
    `\n    <ul class="dv">${enLosDos.map(barra).join('')}</ul>` +
    (distancias[0] > tope ? '<p class="mut">Las barras que terminan cortadas siguen más allá: mirá el número.</p>' : '') +
    (enUno.length ? `<p class="mut">Están en un solo mundo: ${enUno.map(nombraSuelto).join(', ')}.</p>` : '')
  );
}

// ───── Bolsa ─────
const accion = (W, empresa) => W.bol.p[empresa] / (W.bol.n[empresa] || 1e4),
  pasa = (historia, atras) =>
    historia && historia.length > 1 ? (historia.at(-1) / historia[Math.max(0, historia.length - 1 - atras)] - 1) * 100 : 0;
const RUEDA = () =>
  A.pro.reg !== 'priv' ? '<p>No hay acciones para comprar ni vender: las empresas no tienen dueños particulares.</p>' : '';
const semanas = (historia, factor = 1) => (historia || []).map((x, i) => [i - historia.length + 1, x * factor]),
  hace = x => (x > -0.5 ? 'esta semana' : `hace ${cifra(-x)} ${-x < 1.5 ? 'semana' : 'semanas'}`);

// ───── libros ─────
const chica = empresa => Motor.empleadosDe(A, empresa).length <= 2,
  GR0 = { AC: 'Se puede usar pronto', AN: 'Queda por años', PA: 'Lo que debe', PN: 'Lo que es de los dueños' };
const cierreDe = libro => `Mes cerrado el ${fechaCompleta(libro.p.d)}`;
function graficaLosMeses(meses) {
  const grafico = (clave, titulo, columna) =>
    figura(clave, titulo, {
      a: meses.map(h => [Motor.fechaDelDia(h[0]).n, h[columna]]),
      f: montoEnPesos,
      m: 1,
      d0: Motor.fechaDelDia(meses[0][0]).n,
      br: 1e9,
      fecha: mesYAno,
      cero: 1
    });
  const graficos = grafico('l_v', 'Ventas por mes', 1) + grafico('l_r', 'Resultado por mes', 4);
  const ultimoAno = () => Motor.sumaDe(meses.slice(-12).map(h => h[4]));
  return (
    `<div class="figs">${graficos}</div>` +
    `<p>En los últimos ${Math.min(12, meses.length)} meses ${ultimoAno() >= 0 ? 'ganó' : 'perdió'} ` +
    `<b>${montoEnPesos(Math.abs(ultimoAno()))}</b>.</p>`
  );
}
const LIBROS = {
  res: (empresa, libro) => {
    const saldos = libro.p.r,
      meses = libro.h,
      ventas = saldos.ven || 0,
      rotulaCuenta = cuenta => Motor.ctn(empresa, cuenta),
      gastos = Object.keys(saldos)
        .filter(cuenta => Motor.CTA[cuenta][1] === 'GA' && !['cmv', 'iga'].includes(cuenta) && Math.abs(saldos[cuenta]) > 0.5)
        .sort((x, y) => saldos[x] - saldos[y]),
      bruta = ventas + (saldos.cmv || 0),
      antes = Motor.sumaDe(
        Object.keys(saldos)
          .filter(k => k !== 'iga')
          .map(k => saldos[k])
      ),
      fil = (rotulo, x, clase) => ({ k: clase, c: [rotulo, montoEnPesos(x), ventas > 1 ? cifra((x / ventas) * 100, 1) + '%' : ''] });
    const renglones = [
      fil(rotulaCuenta('ven') + (empresa === 'bn' || empresa === 'bs' ? '' : ', sin IVA'), ventas, 'tot'),
      fil(rotulaCuenta('cmv'), saldos.cmv || 0),
      fil('Ganancia bruta', bruta, 'tot'),
      ...gastos.map(k => fil(rotulaCuenta(k), saldos[k])),
      ...['oin', 'exi', 'ten'].filter(k => Math.abs(saldos[k] || 0) > 0.5).map(k => fil(rotulaCuenta(k), saldos[k])),
      fil('Resultado antes de impuesto', antes, 'tot'),
      fil(rotulaCuenta('iga'), saldos.iga || 0),
      fil('Resultado del mes', libro.p.R, 'tot')
    ];
    return tabla(['', 'Pesos', 'Cada $ 100 que vende'], renglones) + (meses.length > 1 ? graficaLosMeses(meses) : '');
  },
  bal: (empresa, libro) => {
    const saldos = libro.p.bal,
      cuentasDe = grupo => Object.keys(saldos).filter(k => Motor.CTA[k][1] === grupo),
      signoDe = grupo => (grupo === 'PA' || grupo === 'PN' ? -1 : 1),
      blo = (grupos, rotuloTotal, extra = []) => {
        const filas = [];
        let total = 0;
        for (const grupo of grupos) {
          const renglones = cuentasDe(grupo)
            .map(k => [Motor.ctn(empresa, k), saldos[k] * signoDe(grupo)])
            .concat(grupo === 'PN' ? extra : [])
            .filter(x => Math.abs(x[1]) > 0.5);
          if (!renglones.length) continue;
          filas.push({ k: 'sub', c: [GR0[grupo], ''] });
          for (const [rotulo, x] of renglones) {
            filas.push([rotulo, montoEnPesos(x)]);
            total += x;
          }
        }
        filas.push({ k: 'tot', c: [rotuloTotal, montoEnPesos(total)] });
        return [filas, total];
      },
      [activo, totalActivo] = blo(['AC', 'AN'], 'Total del activo'),
      [pasivo, totalPasivo] = blo(['PA', 'PN'], 'Total del pasivo y el patrimonio', [['Resultado del mes', libro.p.R]]);
    const tablas =
      `<h4>Activo: lo que tiene</h4>${tabla(['', 'Pesos'], activo)}` +
      `<h4>Pasivo y patrimonio: de dónde salió</h4>${tabla(['', 'Pesos'], pasivo)}`;
    const cierra = Math.abs(totalActivo - totalPasivo) < 0.01 && libro.p.dif < 0.01;
    const control = cierra
      ? 'Los dos totales dan lo mismo, y la caja de los libros coincide con la plata que la empresa tiene de verdad.'
      : 'Diferencia: ' + montoEnPesos(Math.max(Math.abs(totalActivo - totalPasivo), libro.p.dif));
    return `${tablas}<p class="mut">${control}</p>`;
  },
  dia: (empresa, libro) => {
    const esChica = chica(empresa),
      viejos = libro.m.map(m => m.slice()).reverse(),
      asientos = viejos.length < 12 && libro.p ? viejos.concat(libro.p.asi.slice().reverse()) : viejos,
      mostrados = asientos.filter(m => !esChica || m[2] === 'ban' || m[3] === 'ban').slice(0, 80);
    if (!mostrados.length) return '<p class="mut">Todavía no hay asientos.</p>';
    return esChica
      ? `<p class="mut">Un negocio chico alcanza con anotar qué entró y qué salió de la caja.</p>` +
          tabla(
            ['Fecha y concepto', 'Entró', 'Salió'],
            mostrados.map(asiento => [
              `<small class="mut">${fechaCorta(asiento[0])}</small> ${asiento[1]}`,
              asiento[2] === 'ban' ? montoEnPesos(asiento[4]) : '',
              asiento[3] === 'ban' ? montoEnPesos(asiento[4]) : ''
            ])
          )
      : `<p class="mut">Cada operación se anota dos veces: a dónde fue la plata (debe) y de dónde salió (haber). Las iguales de un mismo día van juntas.</p>` +
          tabla(
            ['Fecha y cuentas', 'Debe', 'Haber'],
            mostrados.flatMap(asiento => [
              { k: 'sub', c: [`${fechaCorta(asiento[0])}: ${asiento[1]}`, '', ''] },
              [Motor.ctn(empresa, asiento[2]), montoEnPesos(asiento[4]), ''],
              [`<span class="sang">a ${Motor.ctn(empresa, asiento[3])}</span>`, '', montoEnPesos(asiento[4])]
            ])
          );
  },
  may: (empresa, libro) => {
    const mayor = libro.p.may,
      cuentas = Object.keys(mayor).sort((x, y) => Object.keys(Motor.CTA).indexOf(x) - Object.keys(Motor.CTA).indexOf(y)),
      totalDebe = Motor.sumaDe(cuentas.map(c => mayor[c][1])),
      totalHaber = Motor.sumaDe(cuentas.map(c => mayor[c][2])),
      sel = cuentas.includes(interfaz.cu) ? interfaz.cu : 'ban',
      mov = libro.p.asi
        .filter(x => x[2] === sel || x[3] === sel)
        .slice(-40)
        .reverse();
    return (
      `<p class="mut">Todos los movimientos del mes, cuenta por cuenta. Lo que se debe y lo que es de los dueños va con signo menos.</p>` +
      tabla(
        ['Cuenta', 'Al empezar', 'Debe', 'Haber', 'Al cerrar'],
        [
          ...cuentas.map(cuenta => [
            `<button class="lk" data-set="cu:${cuenta}" aria-pressed="${cuenta === sel}">${Motor.ctn(empresa, cuenta)}</button>`,
            ...mayor[cuenta].map(x => montoEnPesos(x))
          ]),
          {
            k: 'tot',
            c: [
              'Suma',
              '',
              montoEnPesos(totalDebe),
              montoEnPesos(totalHaber),
              Math.abs(totalDebe - totalHaber) < 0.05 ? 'iguales' : montoEnPesos(totalDebe - totalHaber)
            ]
          }
        ]
      ) +
      `<h4>${Motor.ctn(empresa, sel)}, movimiento por movimiento</h4>` +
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
  cos: empresa => {
    const costos = Motor.costos(A, empresa),
      iva = 1 + A.r.iva / 100;
    return resumeCostos(costos) + detallaCostos(empresa, costos, iva);
  }
};
function resumeCostos(costos) {
  const datos = listaDeDatos([
    ['Vendió, sin IVA', montoEnPesos(costos.v)],
    ['Costos que suben cuando vende más', montoEnPesos(costos.va)],
    ['Costos fijos: los paga aunque no venda', montoEnPesos(costos.fi)],
    ['De cada $ 100 vendidos, le quedan para pagar los fijos', costos.v > 1 ? '$ ' + cifra(costos.mc * 100) : 's/d'],
    [
      'Tiene que vender por mes para no perder',
      costos.eq === null ? 'Con estos precios no le alcanza vendiendo más' : montoEnPesos(costos.eq)
    ],
    ['Vendió por encima de eso', costos.eq === null || costos.v < 1 ? 's/d' : conSigno((costos.v / costos.eq - 1) * 100, 0) + '%']
  ]);
  return `${datos}<p class="mut">Son los números del último mes. En un mes con aguinaldo o arreglos, los costos fijos suben.</p>`;
}
// lo propio de cada rubro, debajo del resumen de costos
function detallaCostos(empresa, costos, iva) {
  if (empresa === 'super' || empresa === 'dist') return detallaProductos(empresa, costos, iva);
  if (empresa === 'obra' || empresa === 'obr2')
    return `<h4>Hacer una casa común</h4>${listaDeDatos([
      ['Lo que cobra', montoEnPesos(Motor.costoDeObra(A))],
      ['Materiales, cerca de', montoEnPesos(Motor.costoDeObra(A) * 0.34)],
      ['Queda para sueldos, gastos y ganancia', montoEnPesos(Motor.costoDeObra(A) * 0.66)]
    ])}`;
  if (empresa === 'hidro')
    return `<h4>Litro de nafta</h4>${listaDeDatos([
      ['Lo vende a', '$ ' + cifra((A.pf * Motor.PESO) / 19.1)],
      [
        'Le cuesta producirlo, con todos los gastos',
        costos.v > 1 ? '$ ' + cifra((((A.pf * Motor.PESO) / 19.1) * (costos.va + costos.fi)) / costos.v) : 's/d'
      ]
    ])}`;
  if (empresa === 'estan')
    return `<h4>Granos y hacienda</h4>${listaDeDatos([
      ['Un animal vale', montoEnPesos(Motor.precioPorCabeza(A))],
      ['El grano, contra lo que paga el puerto', conSigno((A.bol.gr.p / Motor.paridadDeExportacion(A) - 1) * 100, 0) + '%']
    ])}`;
  if (costos.v > 1) return `<p>De cada $ 100 que cobra, $ ${cifra(((costos.va + costos.fi) / costos.v) * 100)} se van en costos.</p>`;
  return '';
}
function detallaProductos(empresa, costos, iva) {
  const esSuper = empresa === 'super',
    productos = Motor.PRODUCTOS_DEL_PUEBLO.map((producto, i) => {
      const precio = esSuper ? A.ps[i] / iva : A.pd[i],
        costo = esSuper ? A.pd[i] : A.a.dist.cost[i],
        vendido = esSuper ? A.hist.at(-1).gq[i] : null;
      return [producto, precio, costo, vendido];
    }),
    parteFija = costos.v > 1 ? costos.fi / costos.v : 0;
  const renglon = ([producto, precio, costo]) => [
    `${producto.n} <small class="mut">${producto.u}</small>`,
    montoEnPesos(precio),
    montoEnPesos(costo),
    montoEnPesos(precio - costo),
    `<span class="${precio - costo - precio * parteFija < 0 ? 'neg' : ''}">${montoEnPesos(precio - costo - precio * parteFija)}</span>`
  ];
  return (
    `<h4>Producto por producto</h4>` +
    tabla(['Producto', 'Lo vende a', 'Le cuesta', 'Le deja', 'Con su parte de los fijos'], productos.map(renglon), 1) +
    `<p class="mut">Precios sin IVA. Los costos fijos se reparten según cuánto vale cada venta: es una convención, no un dato.</p>`
  );
}

// ───── precio o cantidad ─────
const AJN = [
    [0, 'Cantidad'],
    [50, 'Un poco de cada uno'],
    [100, 'Precio']
  ],
  ajs = clave => `<select data-aj="${clave}" aria-label="Cómo ajusta">${opcionesHtml(AJN, Motor.ajusteDe(A, clave))}</select>`;
function fueron(x) {
  // en una frase, qué se movió más
  if (!x) return 's/d';
  if (x.f > (x.fp ? 2 : 10)) return x.fp ? `Faltó ${cifra(x.f)}%` : `Faltó en ${cifra(x.f)} compras`;
  const cambioPrecio = Math.abs(x.p),
    cambioCant = Math.abs(x.q);
  if (cambioPrecio < 1.5 && cambioCant < 3) return 'Casi nada';
  return cambioPrecio > cambioCant ? 'El precio' : 'La cantidad';
}
const filasAj = lista =>
    tabla(
      ['Ajusta por', 'Precio', 'Cantidad', 'Qué se movió más'],
      lista.map(([clave, rotulo]) => {
        const x = Motor.movio(A, clave, B);
        return [
          `<span class="ajf"><b>${rotulo}</b>${ajs(clave)}</span>`,
          x ? conSigno(x.p, 1) + '%' : 's/d',
          x ? conSigno(x.q, 0) + '%' : 's/d',
          fueron(x) + (x && x.im > 5 ? `<br><small class="mut">${x.im > 97 ? 'Todo' : cifra(x.im) + '%'} vino de afuera</small>` : '')
        ];
      }),
      1
    ),
  todosAj = grupo =>
    `<div class="seg" role="group" aria-label="Todos a la vez">${AJN.map(([v, n]) => `<button data-ajt="${grupo}:${v}">${n}</button>`).join('')}</div>`;

Object.assign(PANEL, {
  aju: {
    t: 'Precio o cantidad',
    w: 1,
    html: () =>
      `<p>Si piden más de lo que hay, algo se tiene que mover. Por precio: sube hasta que alcanza, y compra quien puede pagarlo. Por cantidad: el precio no reacciona a lo que falta, y alguien se queda sin comprar. Los costos pasan al precio igual.</p><p class="mut">${B ? 'Los cambios son contra el otro mundo.' : 'Los cambios son contra tres meses atrás.'}</p><h3>Productos</h3><p class="mut">Todos a la vez</p>${todosAj('g')}${huecoVivo('g')}<h3>Servicios</h3><p class="mut">Todos a la vez</p>${todosAj('s')}${huecoVivo('s')}<p class="mut">La luz tiene tarifa del Estado: si elegís precio, lo que cuesta comprar energía afuera pasa a la factura. El agua no está porque su tarifa la fija el Estado.</p>`,
    din: {
      g: () => filasAj(Motor.AJUSTES_POSIBLES.goods()),
      s: () => filasAj(Motor.AJUSTES_POSIBLES.serv().filter(f => !faltaLugar(f) || hayEnBarrio(f)).map(f => [f, Pueblo.LABEL[f] || A.a[f].n]))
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
        const buscado = plano1(interfaz.gf || '');
        if (interfaz.gt === 'h') {
          const lista = Motor.hogaresHabitados(A)
            .filter(casa => plano1([A.a[casa].n, ...A.p.filter(p => p.h === casa).map(p => p.n)].join(' ')).includes(buscado))
            .sort(ORDH[interfaz.oh][1]);
          return (
            `<p class="mut">${lista.length} casas con gente. Tocá una para abrir su tablero.</p>` +
            tabla(
              ['Casa', 'Viven', 'Ingreso', 'Ahorros', 'Patrimonio'],
              lista.map(casa => {
                const cuenta = A.a[casa];
                return [
                  enlaceA(casa, cuenta.n),
                  cuenta.np,
                  montoEnPesos(cuenta.y),
                  montoEnPesos(MED.hogar[1][1](A, casa)),
                  montoEnPesos(Motor.patrimonioTotal(A, casa))
                ];
              })
            )
          );
        }
        const lista = A.p
          .filter(persona =>
            plano1(`${nombreCompleto(persona)} ${persona.pos} ${persona.job ? dondeTrabaja(persona) : ''}`).includes(buscado)
          )
          .sort(ORDP[interfaz.op][1]);
        return (
          `<p class="mut">${lista.length} personas. Tocá una para abrir su tablero y verla en el mapa.</p>` +
          tabla(
            ['Persona', 'Edad', 'A qué se dedica', 'Sueldo'],
            lista.map(persona => [
              enlaceA('p' + persona.id, nombreCompleto(persona)),
              persona.fijo ? '' : persona.age,
              `<span class="ocu">${persona.pos}${persona.job ? ', ' + dondeTrabaja(persona) : ''}</span>`,
              persona.job ? montoEnPesos(persona.w) : ''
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
        const empresas = Object.keys(A.bol.on).filter(f => Motor.cotizaEnBolsa(A, f));
        return (
          RUEDA() ||
          (A.hist.length > 1
            ? `<div class="figs">${mesFig('ix', ...CAMBIOS_MEDIDOS.find(c => c[0] === 'ix').slice(1))}${mesFig('vb', ...CAMBIOS_MEDIDOS.find(c => c[0] === 'vb').slice(1))}</div>`
            : '') +
            tabla(
              ['Empresa', 'Una acción', 'En el mes', 'En el año', 'Querían comprar', 'Querían vender'],
              empresas.map(empresa => {
                const historia = A.bol.h[empresa],
                  ordenes = A.bol.o[empresa] || [0, 0],
                  muestra = x => `<span class="${x > 0.05 ? 'pos' : x < -0.05 ? 'neg' : ''}">${conSigno(x, 1) || '0'}%</span>`;
                return [
                  enlaceA(empresa, A.a[empresa].n),
                  montoEnPesos(accion(A, empresa)),
                  muestra(pasa(historia, 4)),
                  muestra(pasa(historia, 52)),
                  montoEnPesos(ordenes[0]),
                  montoEnPesos(ordenes[1])
                ];
              })
            ) +
            `<p class="mut">Cada empresa empezó con 10.000 acciones. Cada casa le pone su propio valor según lo que la empresa tiene y gana, cuánto paga el banco, si viene subiendo y su ánimo.</p>`
        );
      },
      gr: () => {
        const granos = A.bol.gr,
          semanal = semanas(granos.h.slice(-104), 100 / Motor.paridadDeExportacion(A)),
          puntos = Object.values({ 0: semanal })[0];
        if (!haySociosDelGrano())
          return '<p class="mut">Acá no hay trato entre quien vende y quien compra el grano: lo que falta se trae de afuera y lo que sobra se exporta.</p>';
        const hoy = `<p>Lo que la aceitera le paga hoy a la estancia: <b>${cifra((granos.p / Motor.paridadDeExportacion(A)) * 100)}</b> por cada 100 que se cobran exportando el grano.`;
        const adelantado = granos.fwd
          ? ` La cosecha está vendida por adelantado: faltan ${granos.fwd.left} meses a ${cifra((granos.fwd.p / Motor.paridadDeExportacion(A)) * 100)}.`
          : '';
        const grafico =
          puntos.length > 2
            ? `<div class="figs">${figura('gra', 'Precio del grano, si exportar paga 100', { a: puntos, f: valor => cifra(valor), m: 2, d0: puntos[0][0], br: 1e9, fecha: hace })}</div>`
            : '';
        const existencias = listaDeDatos([
          ['Granos guardados en los silos', cifra(A.silo)],
          ['Una cabeza de ganado', montoEnPesos(Motor.precioPorCabeza(A))]
        ]);
        return `${hoy}${adelantado}</p>${grafico}${existencias}`;
      },
      op: () => {
        const ultimas = A.bol.ops.slice(0, 14);
        return ultimas.length
          ? lista(
              ultimas,
              operacion =>
                `<li><span>${A.a[operacion.f].n}<br><small class="mut">${fechaCorta(operacion.d)}: ${nombreDelDueno(operacion.s)} le vendió a ${nombreDelDueno(operacion.b)}</small></span><b>${montoEnPesos(operacion.x)}</b></li>`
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
        const duenosDe = empresa => A.own[empresa],
          vivas = [...Motor.firmas(A), ...Motor.BANKS].filter(f => !A.a[f].shut),
          delEstado = vivas.filter(f => (duenosDe(f).gob || 0) > 0.5 && !A.pro.wk[f]).length,
          deObreros = vivas.filter(f => A.pro.wk[f]).length,
          casas = Motor.hogares(A).filter(h => A.a[h].np && h !== 'h19'),
          propias = casas.filter(h => A.a[h].prop === h).length,
          estatales = casas.filter(h => A.a[h].prop === 'gob').length;
        return listaDeDatos([
          ['Regla de hoy', Motor.REG[A.pro.reg][0]],
          [
            'Empresas y bancos',
            `${vivas.length - delEstado - deObreros} de particulares, ${delEstado} del Estado, ${deObreros} de quienes trabajan ahí`
          ],
          ['Casas donde vive su dueño', `${propias} de ${casas.length}`],
          ['Casas del Estado', cifra(estatales)],
          ['Lotes de campo del Estado', `${A.land.o.filter(o => o === 'gob').length} de ${A.land.o.length}`],
          ['Miedo a otra expropiación, de 0 a 100', cifra(Motor.miedoAExpropiacion(A) * 100)]
        ]);
      },
      reg: () =>
        `<div class="exp">${Object.entries(Motor.REG)
          .map(
            ([clave, regimen]) =>
              `<button data-reg="${clave}" aria-pressed="${A.pro.reg === clave}">${regimen[0]}${A.pro.reg === clave ? ' (la de hoy)' : ''}<span>${regimen[1]}</span></button>`
          )
          .join('')}</div>`,
      emp: () =>
        tabla(
          ['Empresa', 'De quién es', 'Vale'],
          [...Motor.firmas(A), ...Motor.BANKS]
            .filter(f => !A.a[f].shut)
            .map(empresa => [
              enlaceA(empresa, A.a[empresa].n),
              `<span class="ocu">${
                A.pro.wk[empresa]
                  ? 'Quienes trabajan ahí'
                  : Object.entries(A.own[empresa])
                      .filter(x => x[1] > 0.004)
                      .sort((x, y) => y[1] - x[1])
                      .slice(0, 3)
                      .map(([o, v]) => `${nombreDelDueno(o)} ${cifra(v * 100)}%`)
                      .join(', ')
              }</span>`,
              montoEnPesos(Motor.valorDeEmpresa(A, empresa))
            ])
        )
    }
  },
  cie: {
    t: 'Ciencia y técnica',
    html: () =>
      `${faltaLugar(Motor.PAPEL.instituto) ? SIN_INSTITUTO : COMO_INVESTIGA + huecoVivo('es') + IR_AL_INSTITUTO}` +
      `<h3>Qué se puede llegar a descubrir</h3>${huecoVivo('av')}<h3>Reglas</h3>${palancasHtml(faltaLugar(Motor.PAPEL.instituto) ? ['s_ava', 's_dif'] : ['cie', 's_ava', 's_dif'])}`,
    din: {
      es: () => {
        const ciencia = A.sci,
          cuantos = A.p.filter(p => Motor.place(p) === 'inst').length;
        return listaDeDatos([
          ['Investigan', cifra(cuantos) + (cuantos === 1 ? ' persona' : ' personas')],
          ['Gastó en equipos el último mes', montoEnPesos(ciencia.g)],
          ['Plata que pusieron las empresas y falta usar', montoEnPesos(ciencia.fund)],
          ['Investiga sobre todo', ciencia.foco ? iniciaEnMinuscula(Motor.AVA[ciencia.foco][0]) : 'Lo que vaya apareciendo'],
          ['Avances logrados', cifra(ciencia.l.length)]
        ]);
      },
      av: () =>
        `<ul class="rows">${Object.entries(Motor.AVA)
          .map(([clave, x]) => {
            const uso = A.sci.av[clave],
              logro = A.sci.l.find(z => z.k === clave);
            return `<li><span>${x[0]}<br><small class="mut">${x[1]}</small></span><b>${uso === undefined ? 'Todavía no' : `${cifra(uso * 100)}% en uso<br><small class="mut">desde ${mesYAno(mesConParte(logro.d))}</small>`}</b></li>`;
          })
          .join('')}</ul>`
    }
  },
  conta: {
    t: 'Contabilidad',
    w: 1,
    html: () => {
      const conLibros = Object.keys(A.lib).filter(id => !faltaLugar(id));
      if (!conLibros.length) return '<p class="mut">En este pueblo no hay empresas.</p>';
      const empresa = conLibros.includes(interfaz.emp) ? interfaz.emp : conLibros.includes('super') ? 'super' : conLibros[0],
        esChica = chica(empresa);
      interfaz.emp = empresa;
      if (esChica && interfaz.ct === 'may') interfaz.ct = 'res';
      return `<label class="mut" for="emp">Empresa</label><select id="emp" data-ui="emp">${opcionesHtml(
        conLibros
          .map(x => [x, A.a[x].n])
          .sort((x, y) => x[1].localeCompare(y[1])),
        empresa
      )}</select>${solapas('ct', [['res', 'Resultados'], ['bal', 'Balance'], ['dia', esChica ? 'Libro de caja' : 'Libro diario'], ...(esChica ? [] : [['may', 'Libro mayor']]), ['cos', 'Costos']])}${huecoVivo('c')}<div class="act"><button data-ir="${empresa}">Ir a ${A.a[empresa].n}</button></div>`;
    },
    din: {
      c: () => {
        const libro = A.lib[interfaz.emp];
        if (!libro) return '<p class="mut">Esta empresa cerró.</p>';
        if (!libro.p && interfaz.ct !== 'dia') return '<p class="mut">Se arma cuando cierra el primer mes.</p>';
        return (
          (libro.p && interfaz.ct !== 'dia' ? `<p class="mut">${cierreDe(libro)}.</p>` : '') + LIBROS[interfaz.ct](interfaz.emp, libro)
        );
      }
    }
  }
});
PANEL.red.html = (
  h => () =>
    `${verGente()}${h()}`
)(PANEL.red.html);

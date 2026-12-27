/* Economía Espejo · tableros: los indicadores propios de cada persona, hogar, empresa, banco, entidad o lugar */
const $ = i => document.getElementById(i);
const cifra = (x, decimales = 0) =>
  (Object.is(x, -0) || Math.abs(x) < 0.5 / 10 ** decimales ? 0 : x).toLocaleString('es-AR', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales
  });
const montoEnPesos = x => (x * Motor.PESO < -0.5 ? '−$\u00a0' : '$\u00a0') + plataAbreviada(Math.abs(x)).replace(' ', '\u00a0'),
  montoConSigno = x => (x * Motor.PESO > 0.5 ? '+' : '') + montoEnPesos(x),
  conSigno = (x, decimales = 1) =>
    (x > 0.5 / 10 ** decimales ? '+' : x < -0.5 / 10 ** decimales ? '−' : '') + cifra(Math.abs(x), decimales);
const enDolares = x => {
    const dolares = x * Motor.USDK,
      magnitud = Math.abs(dolares);
    return (
      (dolares < -0.5 ? '−' : '') +
      'US$ ' +
      (magnitud >= 1e6
        ? cifra(magnitud / 1e6, magnitud < 1e7 ? 1 : 0) + ' M'
        : magnitud >= 1e4
          ? cifra(magnitud / 1e3) + ' mil'
          : cifra(magnitud))
    );
  },
  cotizacion = x => '$ ' + cifra((x * Motor.DOLAR) / 10),
  porciento = decimales => valor => cifra(valor, decimales) + '%',
  cifraEntera = valor => cifra(valor);
const copiaDe = objeto => JSON.parse(JSON.stringify(objeto)),
  REGLA_POR_ID = Object.fromEntries(Motor.LISTA_DE_PALANCAS.map(l => [l.id, l])),
  iniciaEnMinuscula = texto => (/^[A-ZÁÉÍÓÚÑ]{2}/.test(texto) ? texto : texto[0].toLowerCase() + texto.slice(1)),
  iniciaEnMayuscula = texto => texto[0].toUpperCase() + texto.slice(1);
let A = null,
  B = null; // A: tu pueblo · B: el que siguió igual (null si todavía no cambiaste nada)

const fechaCorta = dia => {
    const fecha = Motor.fechaDelDia(Math.max(1, Math.ceil(dia - 1e-6)));
    return `${fecha.d} ${Motor.MES[fecha.m].slice(0, 3)}`;
  },
  fechaConAno = dia => `${fechaCorta(dia)} ${Motor.fechaDelDia(Math.max(1, Math.ceil(dia - 1e-6))).y}`,
  fechaCompleta = dia => {
    const fecha = Motor.fechaDelDia(dia);
    return `${Motor.DIA[fecha.wd]} ${fecha.d} de ${Motor.MES[fecha.m]} de ${fecha.y}`;
  },
  mesConParte = dia => {
    const fecha = Motor.fechaDelDia(dia);
    return fecha.n + (fecha.d - 1) / 31;
  },
  mesYAno = mes => {
    const z = Motor.mesDe(mes);
    return `${Motor.MES[z.m].slice(0, 3)} ${z.y}`;
  };
const fechaISO = dia => {
  const fecha = Motor.fechaDelDia(dia);
  return `${fecha.y}-${String(fecha.m + 1).padStart(2, '0')}-${String(fecha.d).padStart(2, '0')}`;
};
const sigueActivo = id => (A.a[id].k !== 'hogar' ? !A.a[id].shut : A.a[id].np > 0),
  nombreCompleto = persona => (persona.n + ' ' + persona.ap).trim(),
  dondeTrabaja = persona => {
    const lugar = Motor.place(persona);
    return Pueblo.LABEL[lugar] || A.a[persona.job].n;
  };
const dueAuto = id => {
  const casa = id.slice(5),
    auto = Pueblo.autoDe(casa);
  return auto.drv
    ? `Lo maneja ${nombreCompleto(auto.drv)}`
    : auto.at === casa
      ? 'Está en la casa'
      : `Estacionado: ${Pueblo.LABEL[auto.at] || NAME(auto.at)}`;
};
const CAMPO = { vacas: 'Campo con vacas', granos: 'Campo de granos', huerta: 'Huerta' };
const NAME = id => {
  if (/^auto_/.test(id)) return `Auto de ${A.a[id.slice(5)].n}`;
  if (/^p\d+$/.test(id)) {
    const habitante = persona(id);
    return habitante ? nombreCompleto(habitante) : 'Alguien que ya no está';
  }
  if (/^vaca/.test(id)) return 'Una vaca';
  if (/^lote/.test(id)) return `${CAMPO[Pueblo.lotUse(loteDe(id))]}, lote ${loteDe(id) + 1}`;
  if (id === 'plaza') return 'Todo el pueblo';
  if (id === 'calle') return 'Las calles';
  if (A.sed && A.sed[id])
    return A.a[A.sed[id]] && A.a[A.sed[id]].lug ? A.a[A.sed[id]].n : (Motor.BARRIAL[A.sed[id]] || Motor.PUBLICO[A.sed[id]]) + ' del barrio';
  return A.a[id] ? A.a[id].n : Motor.GRUPOS[id] ? Motor.GRUPOS[id][0] : Pueblo.LABEL[id] || 'Todos';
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
  const activos = W.p.filter(p => p.t === 'activo'),
    ocupados = activos.filter(p => p.job),
    casas = Motor.hogaresHabitados(W),
    mes = W.hist.at(-1),
    redondea = x => Math.round(x * 10) / 10,
    plantel = {};
  for (const persona of W.p) if (persona.job) plantel[persona.job] = (plantel[persona.job] || 0) + 1;
  let ahorro = 0;
  for (const x of casas) {
    const cuenta = W.a[x];
    ahorro += cuenta.dep + (cuenta.cash || 0) + (cuenta.froz || 0) + (cuenta.usd || 0) * W.tc;
  }
  const datos = [];
  for (const id in W.a) {
    const cuenta = W.a[id];
    datos.push(
      ...(cuenta.k === 'empresa'
        ? [cuenta.rev || 0, plantel[id] || 0, cuenta.dep]
        : cuenta.k === 'hogar'
          ? [
              cuenta.y || 0,
              cuenta.dep + (cuenta.cash || 0) + (cuenta.froz || 0) + (cuenta.usd || 0) * W.tc,
              cuenta.loan + cuenta.hipo + (cuenta.card || 0)
            ]
          : cuenta.k === 'banco'
            ? [cuenta.deps, cuenta.loans, cuenta.res]
            : cuenta.k === 'gob'
              ? [cuenta.cta, mes.res, W.a.bn.bonos + W.a.bs.bonos + cuenta.adel]
              : cuenta.k === 'bc'
                ? [cuenta.usd, W.tc, W.a.bn.red + W.a.bs.red]
                : cuenta.k === 'ext'
                  ? [mes.exp, mes.imp, mes.neto]
                  : [cuenta.dep, W.fon ? W.fon.x : 0, casas.filter(x => W.a[x].cat).length]
      ).map(redondea)
    );
  }
  const sueldos = {};
  for (const persona of W.p) if (persona.age >= 18) sueldos[persona.id] = redondea(persona.w);
  return {
    d: W.day,
    g: [
      mes.gdpR,
      Motor.canastaBasica(W),
      (1 - ocupados.length / Math.max(1, activos.length)) * 100,
      Motor.sumaDe(ocupados.map(q => q.w)) / Math.max(1, ocupados.length),
      ahorro / casas.length,
      W.a.bc.usd,
      W.tc,
      mes.gini * 100
    ].map(x => Math.round(x * 100) / 100),
    e: datos,
    p: sueldos
  };
}
function muestra(W) {
  W.sem = (W.sem || []).filter(x => x.d !== W.day);
  W.sem.push(foto(W));
  if (W.sem.length > 130) W.sem = W.sem.filter((x, i) => i > 70 || i % 2); // lo viejo queda más espaciado
}
const HOYF = new WeakMap(),
  semanal = W => {
    const ultima = W.sem.at(-1);
    if (ultima && ultima.d === W.day) return W.sem;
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
  ['Compra del mes de un adulto', montoEnPesos, 1],
  ['Desempleo', porciento(0), 2],
  ['Sueldo promedio', montoEnPesos, 1],
  ['Ahorro promedio por hogar', montoEnPesos, 1],
  ['Reservas en dólares', enDolares, 1],
  ['Precio del dólar', cotizacion, 1],
  ['Desigualdad de ingresos (Gini × 100)', valor => cifra(valor), 2]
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
  const clase = tipo(id);
  return clase === 'auto'
    ? id.slice(5)
    : clase === 'bolsa'
      ? null
      : clase === 'lote' || clase === 'vaca'
        ? rodeoDe(loteDe(id))
        : ['inst', 'esc', 'hosp', 'comi', 'censo', 'cong', 'calle'].includes(clase)
          ? 'gob'
          : ['puerto', 'aero'].includes(clase)
            ? 'ext'
            : clase === 'plaza'
              ? null
              : clase === 'terreno' || clase === 'obra' || clase === 'vacia' || clase === 'finde'
                ? A.a[id].prop
                : id;
};
function series(id) {
  // las tres cosas propias de quien se tocó: [nombre, formato, modo, serie de un mundo]
  const propia = entidad(id);
  if (!propia) return [];
  if (/^p\d+$/.test(propia)) {
    const numero = +propia.slice(1),
      habitante = persona(propia),
      sueldo = [
        [
          `Sueldo de ${habitante ? habitante.n : 'esa persona'}`,
          montoEnPesos,
          1,
          W =>
            semanal(W)
              .filter(s => s.p[numero] !== undefined)
              .map(s => [s.d, s.p[numero]])
        ]
      ];
    return habitante ? [...sueldo, ...series(habitante.h).slice(0, 2)] : [];
  }
  const i = todasLasCuentas().indexOf(propia) * 3,
    cuenta = A.a[propia];
  return i < 0 || !ENT[cuenta.k]
    ? []
    : ENT[cuenta.k].map(([nombre, escribe, modo], j) => [
        `${nombre}: ${cuenta.k === 'hogar' ? cuenta.s || cuenta.n : cuenta.n}`,
        escribe,
        modo,
        W => semanal(W).map(s => [s.d, s.e[i + j]])
      ]);
}
const gral = i => [GRAL[i][0], GRAL[i][1], GRAL[i][2], W => semanal(W).map(s => [s.d, s.g[i]])];

// ───── gráficos ─────
const GRAFICOS = new Map();
let graficoApuntado = null; // series dibujadas y dónde está el puntero
const cerca = (serie, x) => {
  if (!serie || !serie.length) return null;
  let mejor = serie[0];
  for (const punto of serie) if (Math.abs(punto[0] - x) < Math.abs(mejor[0] - x)) mejor = punto;
  return mejor;
};
const difer = (mio, otro, modo) => {
  if (mio === undefined || otro === undefined) return '';
  const resta = mio - otro,
    cambio = modo === 1 ? (resta / Math.max(1e-9, Math.abs(otro))) * 100 : resta;
  if (modo === 1 && (Math.abs(otro) < 1 || otro < 0 || mio < 0)) return Math.abs(resta) < 1 ? 'igual' : montoConSigno(resta);
  /* con números negativos un porcentaje confunde */ if (Math.abs(cambio) < (modo === 1 ? 0.1 : modo === 2 ? 0.5 : 0.5)) return 'igual';
  return modo === 1
    ? Math.abs(cambio) > 999
      ? montoConSigno(resta)
      : conSigno(cambio, Math.abs(cambio) < 10 ? 1 : 0) + '%'
    : modo === 2
      ? conSigno(cambio, Math.abs(cambio) < 10 ? 1 : 0) + ' pts'
      : conSigno(resta);
};
// lo que se sabe de un gráfico, con lo que falta puesto
function completaGrafico({
  a: mia,
  b: otra,
  f: escribe,
  m: modo = 1,
  d0: primerDia,
  br: diaCambio,
  w: ancho = 170,
  h: alto = 52,
  fecha = fechaConAno,
  marks,
  cero,
  big: grande,
  cu: rotuloCambio,
  hoy,
  med: alMedio
}) {
  return {
    a: mia,
    b: otra,
    f: escribe,
    m: modo,
    d0: primerDia,
    br: diaCambio,
    w: ancho,
    h: alto,
    fecha,
    marks,
    cero,
    big: grande,
    cu: rotuloCambio,
    hoy,
    med: alMedio
  };
}
function linea(clave, datos) {
  // a: tu pueblo; b: el que siguió igual; br: día en que se separan
  const grafico = completaGrafico(datos);
  GRAFICOS.set(clave, grafico);
  const { w: ancho, h: alto } = grafico,
    { visibles, otras } = recortaSeries(grafico);
  if (visibles.length < (grafico.med ? 1 : 2))
    return (
      `<svg viewBox="0 0 ${ancho} ${alto}" style="aspect-ratio:${ancho}/${alto}" aria-hidden="true">` +
      `<line x1="0" x2="${ancho}" y1="${alto / 2}" y2="${alto / 2}" class="eje"/></svg>`
    );
  const escala = armaEscala(grafico, visibles, otras);
  grafico.x0 = escala.desdeX;
  grafico.x1 = escala.hastaX;
  const apuntado = graficoApuntado && graficoApuntado.key === clave ? cerca(visibles, graficoApuntado.x) : null,
    punta = visibles.at(-1),
    puntaOtra = otras.at(-1);
  // ejes, el día en que se abre y el nombre de cada mundo al final de su línea
  const ejes = grafico.big ? dibujaEjes(grafico, escala, punta, puntaOtra, otras) : '';
  return (
    `<svg viewBox="0 0 ${ancho} ${alto}" style="aspect-ratio:${ancho}/${alto}" data-g="${clave}" aria-hidden="true">` +
    ejes +
    dibujaMarcas(grafico, escala, otras) +
    dibujaCurvas(escala, visibles, otras) +
    dibujaPuntos(grafico, escala, punta, puntaOtra, apuntado) +
    '</svg>'
  );
}
function recortaSeries({ a: mia, b: otra, d0: primerDia, br: diaCambio }) {
  const visibles = mia.filter(p => p[0] >= primerDia),
    desde = otra
      ? Math.max(
          0,
          otra.findLastIndex(p => p[0] <= diaCambio)
        )
      : 0,
    otras = otra ? otra.slice(desde).filter(p => p[0] >= primerDia) : [];
  return { visibles, otras };
}
// de qué día a qué día, entre qué valores, y dónde cae cada punto en el dibujo
function armaEscala(grafico, visibles, otras) {
  const { w: ancho, h: alto, d0: primerDia, fecha, cero, big, hoy, med: alMedio } = grafico,
    [margenIzq, margenDer, margenAbajo] = big ? [8, 118, 22] : [3, 5, 3],
    margenArriba = big ? 20 : 3,
    medio = alMedio ? Math.max(fecha === mesYAno ? 1 : 0.5, hoy - visibles[0][0]) : 0,
    desdeX = alMedio ? hoy - medio : primerDia,
    hastaX = alMedio ? hoy + medio : Math.max(visibles.at(-1)[0], hoy || 0),
    valores = [...visibles, ...otras].map(p => p[1]);
  let minimo = Math.min(...valores),
    maximo = Math.max(...valores);
  if (cero) {
    minimo = Math.min(0, minimo);
    maximo = Math.max(0, maximo);
  }
  const aire = Math.max((maximo - minimo) * 0.1, Math.abs(maximo) * 0.02, 0.01);
  if (!(cero && minimo === 0)) minimo -= aire;
  maximo += aire;
  const enX = x => margenIzq + ((x - desdeX) / Math.max(alMedio ? 1e-6 : 1, hastaX - desdeX)) * (ancho - margenIzq - margenDer),
    enY = y => alto - margenAbajo - ((y - minimo) / (maximo - minimo)) * (alto - margenAbajo - margenArriba),
    traza = serie => serie.map((p, i) => (i ? 'L' : 'M') + enX(p[0]).toFixed(1) + ' ' + enY(p[1]).toFixed(1)).join('');
  return { margenIzq, margenDer, margenAbajo, margenArriba, desdeX, hastaX, minimo, maximo, enX, enY, traza };
}
function dibujaEjes(grafico, escala, punta, puntaOtra, otras) {
  return (
    dibujaValores(grafico, escala) +
    dibujaDias(grafico, escala) +
    rotulaPuntas(grafico, escala, punta, puntaOtra) +
    rotulaCambio(grafico, escala, otras)
  );
}
function dibujaValores({ w: ancho, f: escribe }, { margenIzq, margenDer, minimo, maximo, enY }) {
  let ejes = '';
  for (let i = 0; i < 4; i++) {
    const valor = minimo + ((maximo - minimo) * (i + 0.5)) / 4,
      y = enY(valor);
    ejes +=
      `<line class="eje" x1="${margenIzq}" x2="${ancho - margenDer}" y1="${y}" y2="${y}"/>` +
      `<text class="tx" x="${margenIzq}" y="${y - 4}">${escribe(valor)}</text>`;
  }
  return ejes;
}
function dibujaDias({ w: ancho, h: alto, d0: primerDia, fecha, hoy, med: alMedio }, { desdeX, hastaX, enX }) {
  const tramos = alMedio || ancho < 420 ? 2 : 3;
  let ejes = '';
  for (let i = 0; i <= tramos; i++) {
    const dia = desdeX + ((hastaX - desdeX) * i) / tramos;
    const ancla = i === 0 ? 'start' : i === tramos ? 'end' : 'middle';
    const rotulo = i === (alMedio ? 1 : tramos) && hoy ? 'Hoy, ' + fechaCorta(A.day) : alMedio && dia < primerDia - 1e-6 ? '' : fecha(dia);
    ejes += `<text class="tx" x="${enX(dia)}" y="${alto - 5}" text-anchor="${ancla}">${rotulo}</text>`;
  }
  return ejes;
}
// el nombre y el último valor de cada mundo, separados para que no se pisen
function rotulaPuntas({ w: ancho, h: alto, f: escribe, fecha }, { margenDer, margenAbajo, margenArriba, enY }, punta, puntaOtra) {
  let altoMio = enY(punta[1]),
    altoOtro = puntaOtra ? enY(puntaOtra[1]) : 0;
  if (puntaOtra && Math.abs(altoMio - altoOtro) < 34) {
    const centro = (altoMio + altoOtro) / 2,
      sentido = altoMio <= altoOtro ? -1 : 1;
    altoMio = centro + sentido * 17;
    altoOtro = centro - sentido * 17;
  }
  if (puntaOtra) {
    const techo = margenArriba + 4,
      piso = alto - margenAbajo - 16,
      corre = Math.max(0, techo - Math.min(altoMio, altoOtro)) - Math.max(0, Math.max(altoMio, altoOtro) - piso);
    altoMio += corre;
    altoOtro += corre;
  }
  const rotula = (y, titulo, valor, clase) => {
    y = clampY(y, margenArriba + 4, alto - margenAbajo - 16);
    return (
      `<text class="tn ${clase}" x="${ancho - margenDer + 10}" y="${y}">${titulo}</text>` +
      `<text class="tv" x="${ancho - margenDer + 10}" y="${y + 15}">${valor}</text>`
    );
  };
  const titulo = puntaOtra ? 'Tu pueblo' : fecha === mesYAno ? iniciaEnMayuscula(mesYAno(punta[0])) : 'Hoy';
  return rotula(altoMio, titulo, escribe(punta[1]), 'a') + (puntaOtra ? rotula(altoOtro, 'Sin el cambio', escribe(puntaOtra[1]), 'b') : '');
}
function rotulaCambio({ w: ancho, d0: primerDia, br: diaCambio, fecha, cu: rotuloCambio }, { enX }, otras) {
  if (!(otras.length && diaCambio >= primerDia)) return '';
  const x = enX(diaCambio),
    fin = x > ancho * 0.55;
  return (
    `<text class="tx" x="${x + (fin ? -5 : 5)}" y="12" text-anchor="${fin ? 'end' : 'start'}">` +
    `El cambio, ${rotuloCambio || fecha(diaCambio)}</text>`
  );
}
// la línea del cero, las de tus cambios, la del día en que se separan y la de hoy
function dibujaMarcas(grafico, escala, otras) {
  const { w: ancho, h: alto, br: diaCambio, marks, hoy, med: alMedio } = grafico,
    { margenAbajo, desdeX, hastaX, minimo, maximo, enX, enY } = escala;
  const vertical = (clase, x, hasta) => `<line class="${clase}" x1="${x}" x2="${x}" y1="2" y2="${hasta}"/>`;
  const cero = minimo < 0 && maximo > 0 ? `<line class="eje" x1="0" x2="${ancho}" y1="${enY(0)}" y2="${enY(0)}"/>` : '';
  const cambios = (marks || [])
    .filter(x => x >= desdeX && x <= hastaX)
    .map(x => vertical('mk', enX(x), alto - 2))
    .join('');
  const separacion = otras.length && diaCambio > desdeX + 1e-6 ? vertical('mk', enX(diaCambio), alto - 2) : '';
  const lineaDeHoy = hoy ? vertical('hoyl', enX(alMedio ? hoy : hastaX), alto - margenAbajo) : '';
  return cero + cambios + separacion + lineaDeHoy;
}
// lo que separa a los dos mundos, sombreado, y una línea por cada uno
function dibujaCurvas({ enX, enY, traza }, visibles, otras) {
  const sobre = visibles.filter(p => otras.length && p[0] >= otras[0][0]);
  let relleno = '';
  if (otras.length > 1 && sobre.length > 1) {
    const vuelta = otras
      .slice()
      .reverse()
      .map(p => 'L' + enX(p[0]).toFixed(1) + ' ' + enY(p[1]).toFixed(1))
      .join('');
    relleno = `<path class="dif" d="${traza(sobre)}${vuelta}Z"/>`;
  }
  return relleno + (otras.length > 1 ? `<path class="lb" d="${traza(otras)}"/>` : '') + `<path class="la" d="${traza(visibles)}"/>`;
}
function dibujaPuntos({ h: alto }, { enX, enY }, punta, puntaOtra, apuntado) {
  const otro = puntaOtra ? `<circle class="pb" cx="${enX(puntaOtra[0])}" cy="${enY(puntaOtra[1])}" r="2.6"/>` : '';
  const mio = `<circle class="pa" cx="${enX(punta[0])}" cy="${enY(punta[1])}" r="3.2"/>`;
  const puntero = apuntado
    ? `<line class="hv" x1="${enX(apuntado[0])}" x2="${enX(apuntado[0])}" y1="0" y2="${alto}"/>` +
      `<circle class="pa" cx="${enX(apuntado[0])}" cy="${enY(apuntado[1])}" r="3.2"/>`
    : '';
  return otro + mio + puntero;
}
function leer(clave) {
  // lo que dice el gráfico donde está el puntero, o al final
  const grafico = GRAFICOS.get(clave);
  if (!grafico) return ['', ''];
  const x = graficoApuntado && graficoApuntado.key === clave ? graficoApuntado.x : 1e9,
    punto = cerca(grafico.a, x),
    puntoOtro = grafico.b && punto && punto[0] >= grafico.br ? cerca(grafico.b, punto[0]) : null;
  if (!punto) return ['s/d', ''];
  const apuntado = graficoApuntado && graficoApuntado.key === clave;
  const cuando = apuntado ? grafico.fecha(punto[0]) + (puntoOtro ? ': ' : '') : '';
  return [grafico.f(punto[1]), `${cuando}${puntoOtro ? comparaConElOtro(grafico, punto, puntoOtro) : ''}`];
}
function comparaConElOtro(grafico, punto, puntoOtro) {
  const diferencia = difer(punto[1], puntoOtro[1], grafico.m);
  return diferencia === 'igual' ? 'igual sin el cambio' : `<b>${diferencia}</b>, sin el cambio ${grafico.f(puntoOtro[1])}`;
}
const clampY = (valor, minimo, maximo) => Math.max(minimo, Math.min(maximo, valor));
// Un dato por mes se conoce recién cuando el mes cierra: su punto va al último día de ese mes. El gráfico llega siempre hasta hoy, la fecha de la barra de arriba.
const FIN = 30 / 31,
  alHoy = grafico => {
    const formato = grafico.fecha || fechaConAno;
    if (formato === mesYAno) {
      const corre = serie => serie && serie.map(p => [p[0] + FIN, p[1]]);
      return { ...grafico, a: corre(grafico.a), b: corre(grafico.b), d0: grafico.d0 + FIN, hoy: mesConParte(A.day) };
    }
    return formato === fechaConAno ? { ...grafico, hoy: grafico.med ? ahora() : A.day } : grafico;
  };
const periodo = grafico => {
  const puntos = grafico.a.filter(p => p[0] >= grafico.d0);
  if (grafico.med && puntos.length) {
    const formato = grafico.fecha || fechaConAno;
    return grafico.big
      ? ''
      : `<div class="pe med"><span>${ahora() - grafico.d0 > 1 || formato === mesYAno ? (formato === mesYAno ? formato(puntos[0][0]) : fechaCorta(puntos[0][0] + 0.01)) : ''}</span><span>hoy</span></div>`;
  }
  if (puntos.length < 2) return '';
  const formato = grafico.fecha || fechaConAno,
    z = formato(puntos[0][0]),
    ultimo = formato(puntos.at(-1)[0]);
  if (!grafico.hoy) return `<div class="pe"><span>${z}</span><span>${ultimo}</span></div>`;
  return grafico.big
    ? `<p class="per">De ${z} a hoy, ${fechaConAno(A.day)}. ${formato === mesYAno ? `Cada punto es un mes cerrado; el último es ${ultimo}.` : 'Cada punto es una semana, y el último es hoy.'}</p>`
    : `<div class="pe"><span>${z}</span><span>hoy, ${fechaCorta(A.day)}</span></div>`;
};
const figura = (clave, titulo, datos) => {
  const grafico = alHoy(datos),
    dibujo = linea(clave, grafico),
    [valor, detalle] = leer(clave);
  return `<figure class="fg" data-k="${clave}"><figcaption><span>${titulo}</span><b>${valor}</b></figcaption>${dibujo}${periodo(grafico)}${detalle || grafico.b ? `<small>${detalle || '&nbsp;'}</small>` : ''}</figure>`;
};
const queAbarca = () => {
  const ramal = B && separados[interfaz.vs];
  return `<p class="abarca">Empiezan el <b>${fechaConAno(inicio() + 0.01)}</b>, ${ramal ? 'el día de tu cambio' : 'cuando empezaste a jugar'}${enVivo() ? ', y hoy está en el medio' : ''}. Suman un punto por cada mes que cierra.${ramal ? ' La línea gris es el pueblo sin el cambio.' : ''}</p>`;
};
const cierre = () => {
  const mes = A.hist.at(-1).m;
  return `<p class="mut cie">Lo que no tiene gráfico se mide al cerrar el mes; es de ${mesYAno(mes)}.</p>`;
};
document.addEventListener('pointermove', evento => {
  const dibujo = evento.target.closest && evento.target.closest('svg[data-g]'),
    clave = dibujo && dibujo.dataset.g;
  if (!dibujo) {
    if (graficoApuntado) {
      const anterior = graficoApuntado.key;
      graficoApuntado = null;
      pinta(anterior);
    }
    return;
  }
  const grafico = GRAFICOS.get(clave);
  if (!grafico) return;
  const caja = dibujo.getBoundingClientRect(),
    hastaX = grafico.x1,
    parte = (((evento.clientX - caja.left) / caja.width) * grafico.w - (grafico.big ? 8 : 3)) / (grafico.w - (grafico.big ? 126 : 8)),
    anterior = graficoApuntado && graficoApuntado.key;
  graficoApuntado = { key: clave, x: grafico.x0 + parte * (hastaX - grafico.x0) };
  if (anterior && anterior !== clave) pinta(anterior);
  pinta(clave);
});
function pinta(clave) {
  const figuraDom = document.querySelector(`[data-k="${clave}"]`),
    grafico = GRAFICOS.get(clave);
  if (!figuraDom || !grafico) return;
  const [valor, detalle] = leer(clave);
  figuraDom.querySelector('svg').outerHTML = linea(clave, grafico);
  figuraDom.querySelector('b').innerHTML = valor;
  const chico = figuraDom.querySelector('small');
  if (chico) chico.innerHTML = detalle || '&nbsp;';
  else if (detalle) figuraDom.querySelector('figcaption span').title = detalle;
}

// ───── tablero por tipo ─────
// cada casilla: [nombre, valor escrito, serie mensual de un mundo o null, formato, modo]
const deEh = (id, i) => W => {
    const lista = W.eh[id] || [],
      mes = W.hist.at(-1).m;
    return lista.map((r, j) => [mes - lista.length + 1 + j, r[i]]);
  },
  dePh = (id, i) => W => {
    const lista = W.ph[id] || [],
      mes = W.hist.at(-1).m;
    return lista.map((r, j) => [mes - lista.length + 1 + j, r[i]]);
  },
  deH = saca => W => W.hist.map(h => [h.m, saca(h)]);
const filaDePrecios = empresa => ['Sus precios, contra el comienzo', conSigno((A.px[empresa] - 1) * 100, 0) + '%'];
const barrio = casa => ({ country: 'Country', villa: 'Villa' })[(Pueblo.PLACES[casa] || {}).k] || '';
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
const nomBarr = empresa => Motor.BARRIAL[Motor.rubro(empresa)] || Motor.PUBLICO[empresa],
  lugarDe = x =>
    A.sed && A.sed[x]
      ? A.a[A.sed[x]] && A.a[A.sed[x]].lug
        ? A.a[A.sed[x]].n
        : (/^(Farm|Pelu|Tienda|Casa|Escu|Sali|Comi)/.test(nomBarr(A.sed[x])) ? 'la ' : 'el ') +
          nomBarr(A.sed[x]).toLowerCase() +
          ' del barrio'
      : LUGAR[x] || Pueblo.LABEL[x] || (A.a[x] ? A.a[x].n : NAME(x));
function haciendo(persona) {
  // lo mismo que se ve en el mapa, dicho en palabras
  const paso = Pueblo.que(persona.id);
  if (!paso || paso.away) return paso ? 'De viaje' : 'En casa';
  const puesto = persona.job && Motor.puesto(A, persona),
    dondeEsta = x =>
      x === persona.h
        ? 'En casa: ' + iniciaEnMinuscula(Interior.toca(persona).t)
        : x === puesto
          ? 'Trabajando en ' + lugarDe(x)
          : x === 'esc' && persona.t === 'menor'
            ? 'En la escuela'
            : 'En ' + lugarDe(x);
  if (!paso.to) return dondeEsta(paso.at);
  return (
    (paso.to === persona.h
      ? paso.bag
        ? 'Vuelve a casa con la compra'
        : 'Vuelve a casa'
      : paso.to === 'igl' && persona.job !== 'igl'
        ? 'Va a la iglesia'
        : paso.to === paso.err
          ? 'Va a comprar a ' + lugarDe(paso.to)
          : paso.to === puesto
            ? 'Va a trabajar a ' + lugarDe(paso.to)
            : 'Va a ' + lugarDe(paso.to)
    ).replace(/ a el /, ' al ') + (paso.car ? ', en auto' : ', a pie')
  );
}
function alacena(id) {
  // qué hay en la casa y para cuántos días alcanza
  const casa = A.a[id];
  if (!casa || !casa.np || !casa.al) return '<p class="mut">Todavía no hicieron la primera compra.</p>';
  const productos = Motor.PRODUCTOS_DEL_PUEBLO.map((g, i) => ({ g, i, d: Motor.diasDe(casa, i) })).filter(x => casa.rit[x.i] > 1e-6),
    faltan = (ordenDeCasa(id) - (A.day % 7) + 7) % 7 || 7;
  const proxima = `<p class="mut">Próxima compra: en ${faltan} ${faltan > 1 ? 'días' : 'día'}. Lo que se termina antes, falta hasta entonces.</p>`;
  return `${proxima}<ul class="rows">${productos.map(producto => filaDeAlacena(casa, producto)).join('')}</ul>`;
}
function filaDeAlacena(casa, { g: producto, i, d: dias }) {
  const queda = casa.al[i];
  const alcanza = queda < 0.02 ? 'se terminó' : dias < 1 ? 'para hoy' : `para ${cifra(dias, 0)} ${Math.round(dias) === 1 ? 'día' : 'días'}`;
  return (
    `<li><span>${producto.n}</span><span class="r"><b>${cifra(queda, queda < 10 ? 1 : 0)} ${unidadesEnPlural(producto.u, queda)}</b> ` +
    `<small class="mut">${alcanza}</small></span></li>`
  );
}
const ordenDeCasa = id => Motor.hogares(A).indexOf(id) % 7,
  unidadesEnPlural = (unidad, x) => ({ docena: 'docenas', pan: 'panes', rollo: 'rollos' })[unidad] || unidad;
// lo que comparten las casillas de arriba y los datos de abajo de un tablero
function armaFicha(id) {
  const clase = tipo(id),
    cuenta = A.a[id],
    mes = A.hist.at(-1),
    casillas = [],
    datos = [],
    casilla = (nombre, valor, serie, escribe, modo = 1, cero) =>
      casillas.push([nombre, valor, serie, escribe, modo, cero, AHORA[nombre] ? { g: nombre } : null]),
    anota = (nombre, valor) => datos.push([nombre, valor]),
    delMes = (nombre, i, escribe, modo, z) => {
      const serie = deEh(id, i),
        valor = (A.eh[id] || []).at(-1);
      casilla(nombre, valor ? escribe(valor[i]) : 's/d', serie, escribe, modo, z);
      casillas.at(-1)[6] = { i };
    };
  return { id, clase, cuenta, mes, casillas, datos, casilla, anota, delMes };
}
function llenaPersona({ id, casillas, casilla, anota }) {
  const habitante = persona(id);
  if (!habitante) return;
  const casa = A.a[habitante.h],
    canasta = Motor.sumaDe(Motor.PRODUCTOS_DEL_PUEBLO.map((g, i) => g.q * Motor.consumoQueQuiere(habitante, i) * A.ps[i]));
  if (habitante.job === 'igl') anota('Sueldo', 'No cobra. Vive de las donaciones, con lo mínimo');
  else if (habitante.age >= 18)
    casilla('Sueldo', habitante.job ? montoEnPesos(habitante.w) : 'Sin sueldo', dePh(habitante.id, 0), montoEnPesos, 1, 1);
  if (habitante.age >= 18 && habitante.job !== 'igl') casillas.at(-1)[6] = { p: habitante.id };
  casilla('Instrucción, de 0 a 100', cifra(habitante.edu), dePh(habitante.id, 1), cifraEntera, 3);
  anota('Ocupación', habitante.job ? `${habitante.pos}, ${dondeTrabaja(habitante)}` : habitante.pos);
  if (habitante.job && habitante.of) {
    const z = (A.tra || {})[habitante.of];
    if (z) anota('Sueldo medio de su oficio', montoEnPesos(z.w || 0));
    anota('En ese puesto desde', habitante.since > 365 ? mesYAno(mesConParte(habitante.since)) : 'antes de empezar');
  }
  if (habitante.t === 'activo' && !habitante.job) {
    anota('Busca trabajo hace', `${habitante.un || 0} meses`);
    anota('Aceptaría desde', montoEnPesos(habitante.rw || 0));
  }
  anota('Ahora', haciendo(habitante));
  const como = estado(habitante);
  if (como) anota('Además', como);
  {
    const z = Object.keys(Motor.lleva(A, habitante));
    if (z.length) anota('Lleva encima', mayus(z.join(', ')));
  }
  anota('Su canasta, por mes', montoEnPesos(canasta));
  anota('Alimentación', iniciaEnMinuscula(Motor.DIETAS[habitante.diet || 'nor'][0]));
  anota('Vive en', `<button class="lk" data-ir="${habitante.h}">${casa.n}</button>`);
}
function llenaAuto({ id, casilla, anota }) {
  const casa = id.slice(5),
    auto = Pueblo.autoDe(casa),
    cuenta = A.a[casa],
    mayores = A.p.filter(p => p.h === casa && p.age >= 18);
  anota('Dueño', `<button class="lk" data-ir="${casa}">${cuenta.n}</button>`);
  if (auto.drv) {
    anota('Va adentro', `<button class="lk" data-ir="p${auto.drv.id}">${nombreCompleto(auto.drv)}</button>`);
    anota('Va a', Pueblo.LABEL[auto.to] || NAME(auto.to));
  } else anota('Está', auto.at === casa ? 'en la casa' : 'estacionado en ' + (Pueblo.LABEL[auto.at] || NAME(auto.at)));
  anota('Lo pueden usar', mayores.map(p => p.n).join(', '));
  casilla('Vale, a otro vecino', montoEnPesos(Motor.precioDeUsado(A, cuenta)));
  casilla('Un auto usado en el comercio', montoEnPesos(Motor.precioDelDurable(A, 'auto')));
  anota('Estado', cuenta.da > 1 ? 'Roto, arreglo por ' + montoEnPesos(cuenta.da) : 'Anda');
  anota('Seguro', Motor.COVER[Motor.seguroDelAuto(A, cuenta)]);
}
function llenaBolsa({ mes, casilla, anota }) {
  const cotizan = Object.keys(A.bol.on).filter(f => Motor.cotizaEnBolsa(A, f));
  casilla(
    'Índice de acciones (100 al comienzo)',
    cifra(mes.ix),
    deH(x => x.ix),
    cifraEntera,
    1
  );
  casilla(
    'Se compró y vendió en el mes',
    montoEnPesos(mes.vb),
    deH(x => x.vb),
    montoEnPesos,
    1,
    1
  );
  anota(
    'Empresas que cotizan',
    cotizan.length ? cotizan.map(f => `<button class="lk" data-ir="${f}">${A.a[f].n}</button>`).join(', ') : 'ninguna'
  );
  if (haySociosDelGrano())
    anota('El grano, contra lo que paga el puerto', conSigno((A.bol.gr.p / Motor.paridadDeExportacion(A) - 1) * 100, 0) + '%');
  if (A.bol.gr.fwd) anota('Cosecha vendida por adelantado', `${A.bol.gr.fwd.left} meses`);
  if (A.pro.reg !== 'priv') anota('Rueda de acciones', 'Suspendida');
}
function llenaInstituto({ mes, casilla, anota }) {
  const equipo = A.p.filter(p => Motor.place(p) === 'inst'),
    ciencia = A.sci;
  anota('Investigan', cifra(equipo.length));
  anota('Sueldos por mes', montoEnPesos(Motor.sumaDe(equipo.map(p => p.w))));
  anota('Equipos y materiales, último mes', montoEnPesos(ciencia.g));
  anota('Avances logrados', cifra(ciencia.l.length));
  if (ciencia.l.length) anota('El último', iniciaEnMinuscula(Motor.AVA[ciencia.l.at(-1).k][0]));
  casilla(
    'Avances en uso o en camino',
    cifra(mes.ava),
    deH(x => x.ava),
    cifraEntera,
    3,
    1
  );
}
function llenaHogar(ficha) {
  const { delMes } = ficha;
  delMes('Ingreso del mes', 1, montoEnPesos, 1, 1);
  delMes('Gasto del mes', 2, montoEnPesos, 1, 1);
  delMes('Ahorros', 0, montoEnPesos, 1, 1);
  delMes('Deudas', 4, montoEnPesos, 1, 1);
  delMes('Patrimonio', 5, montoEnPesos, 1, 1);
  delMes('Hizo su compra de siempre', 3, porciento(0), 2);
  anotaDespensa(ficha);
  anotaVivienda(ficha);
  anotaFamiliaYBienes(ficha);
}
function anotaDespensa({ id, cuenta, anota }) {
  if (!cuenta.al) return;
  const comidas = Motor.PRODUCTOS_DEL_PUEBLO.map((g, i) => i).filter(i => cuenta.rit[i] > 1e-6),
    alcanzan = comidas.map(i => Motor.diasDe(cuenta, i));
  {
    const promedio = Math.round(Motor.sumaDe(alcanzan) / alcanzan.length);
    anota('En la despensa', promedio < 1 ? 'casi nada' : `para ${promedio} ${promedio > 1 ? 'días' : 'día'}`);
  }
  const compra = Pueblo.trae(id);
  if (compra) anota('La compra de hoy', compra);
  const z = comidas.filter(i => cuenta.al[i] < 0.02);
  if (z.length)
    anota(
      'Se quedó sin',
      z
        .slice(0, 4)
        .map(i => iniciaEnMinuscula(Motor.PRODUCTOS_DEL_PUEBLO[i].n))
        .join(', ') + (z.length > 4 ? ` y ${z.length - 4} más` : '')
    );
}
function anotaVivienda({ id, cuenta, anota }) {
  const zona = barrio(id);
  if (zona) anota('Barrio', zona);
  if (cuenta.sin) {
    anota('Tierra', 'Del Estado, sin escritura');
    anota('Luz', 'Enganchada a la red, sin medidor');
    anota('Agua', 'De la canilla pública');
    anota('Gas', 'En garrafa');
    if (cuenta.urb) anota('Urbanización', `En obra, faltan ${cuenta.urb} meses`);
  } else
    anota(
      'Vivienda',
      cuenta.alq
        ? `Alquila a ${nombreDelDueno(cuenta.alq)}`
        : cuenta.hipo > 1
          ? 'Propia, con hipoteca'
          : cuenta.prop !== id && A.a[cuenta.prop]
            ? 'De ' + nombreDelDueno(cuenta.prop)
            : 'Propia'
    );
  if (cuenta.alq) anota('Alquiler', montoEnPesos(Motor.alquilerDe(A, cuenta)));
  anota('Vale', montoEnPesos(Motor.valorDeCasa(A, id)));
  if (cuenta.dc > 1) anota('Daños sin arreglar', montoEnPesos(cuenta.dc));
  anota(
    'Auto',
    cuenta.dur.auto
      ? (cuenta.da > 1 ? 'Roto, arreglo por ' + montoEnPesos(cuenta.da) : 'Anda') + `. ${Motor.COVER[Motor.seguroDelAuto(A, cuenta)]}`
      : 'No tiene'
  );
  if (hayAseguradora()) anota('Seguro de la casa', Motor.homeS(A, cuenta) ? 'Sí' : 'No');
  if (cuenta.vaca) anota('Vaca', 'Una: toman la leche y venden la que sobra');
}
function anotaFamiliaYBienes({ id, cuenta, anota }) {
  {
    const fieles = A.p.filter(p => p.h === id && p.fe);
    anota('Van a la iglesia', id === 'h19' ? 'Vive acá el sacerdote' : fieles.length ? fieles.map(p => p.n).join(', ') : 'Nadie');
  }
  if (Math.abs(cuenta.fc || 0) > 0.5)
    anota(cuenta.fc > 0 ? 'Recibió del fondo común' : 'Puso en el fondo común', montoEnPesos(Math.abs(cuenta.fc)));
  const tiene = [
    ...Object.keys(cuenta.dur)
      .filter(x => x !== 'auto')
      .map(x => iniciaEnMinuscula(Motor.DURABLES[x][0])),
    ...(cuenta.prep ? ['prepaga'] : [])
  ];
  if (tiene.length) anota('Tiene', tiene.join(', '));
  anota('Banco', A.a[cuenta.bank].n);
}
function llenaSinHogar({ id, clase, cuenta, mes, casilla, anota }) {
  anota('Dueño', nombreDelDueno(cuenta.prop));
  if (cuenta.obr) {
    anota('La paga', A.a[cuenta.obr.who].n);
    anota('La construye', A.a[cuenta.obr.f].n);
    anota('Cuotas que faltan', cifra(Math.ceil(cuenta.obr.left - 1e-9)) + ' de 14');
    anota('Estado', cuenta.obr.st ? 'Frenada: no llega a pagarla' : 'En marcha');
  } else if (clase === 'terreno') {
    anota('El terreno vale', montoEnPesos(0.15 * A.hp));
    anota('Construir cuesta', montoEnPesos(Motor.costoDeObra(A)));
  } else anota('Vale', montoEnPesos(Motor.valorDeCasa(A, id)));
  casilla(
    'Precio de una casa común',
    montoEnPesos(A.hp),
    deH(x => x.hp),
    montoEnPesos,
    1
  );
  casilla(
    'Casas nuevas y viejas',
    cifra(mes.viv),
    deH(x => x.viv),
    cifraEntera,
    3
  );
}
function llenaEmpresa(ficha) {
  const { id, delMes, anota } = ficha;
  if (id === 'super' || id === 'dist' || id === 'coop') anotaStock(ficha);
  delMes('Ventas del mes', 1, montoEnPesos, 1, 1);
  delMes('Costos del mes', 2, montoEnPesos, 1, 1);
  delMes('Resultado', 5, montoEnPesos, 1, 1);
  delMes('En caja', 0, montoEnPesos, 1, 1);
  delMes('Empleados', 3, cifraEntera, 3, 1);
  delMes('Uso de su capacidad', 4, porciento(0), 2);
  anotaLocales(ficha);
  anotaRubro(ficha); // la empresa es una sola: estos son sus lugares. Un negocio de barrio es otra empresa
  anotaNegocio(ficha, Motor.hogaresHabitados(A));
  if (A.falS[id] > 0.005) anota('Pedidos que no pudo atender', porciento(0)(A.falS[id] * 100));
  anotaProduccion(ficha);
  anotaCapital(ficha);
}
function anotaStock({ id, cuenta, anota }) {
  const demanda = id === 'super' ? A.dem : cuenta.dem,
    productos = Motor.PRODUCTOS_DEL_PUEBLO.map((g, i) => i).filter(i => id !== 'coop' || Motor.PRODUCTOS_DEL_PUEBLO[i].o === 'L');
  anota('Stock', cifra(Motor.sumaDe(productos.map(i => cuenta.st[i]))) + ' unidades');
  anota(
    'Alcanza para',
    cifra(
      Motor.sumaDe(productos.map(i => cuenta.st[i] * Motor.PRECIO_DE_PRODUCTOR[i])) /
        Math.max(0.01, Motor.sumaDe(productos.map(i => demanda[i] * Motor.PRECIO_DE_PRODUCTOR[i]))),
      0
    ) + ' días de venta'
  );
}
function anotaLocales({ id, anota }) {
  const locales = Motor.locales(A, id),
    cerrados = Motor.cerrados(A).filter(x => x.f === id).length;
  if (locales.length > 1 || cerrados) {
    anota(
      'Locales',
      'El del centro y ' +
        (locales.length - 1) +
        ' en los barrios' +
        (cerrados ? '. ' + (cerrados === 1 ? 'Cerró uno' : 'Cerraron ' + cerrados) : '')
    );
    locales.forEach((local, i) =>
      anota(
        local.centro ? 'En el centro' : 'Local de barrio ' + i,
        local.emp +
          (local.emp === 1 ? ' empleado' : ' empleados') +
          ', le compran ' +
          local.casas +
          ' casas' +
          (local.mes > 0.5 ? ', vendió ' + montoEnPesos(local.mes) + ' este mes' : '')
      )
    );
  }
}
function anotaRubro({ id, cuenta, anota }) {
  const vecinos = Motor.delRubro(A, Motor.rubro(id)).filter(f => f !== id && !A.a[f].shut).length;
  if (vecinos)
    anota('Del mismo rubro', vecinos === 1 ? 'Hay otro negocio en el pueblo' : 'Hay otros ' + vecinos + ' negocios en el pueblo');
  if (cuenta.lug) anota('Dónde', 'En un local de barrio');
}
function anotaAseguradora({ mes, anota, casas }) {
  const autos = casas.filter(x => A.a[x].dur.auto);
  anota('Autos asegurados', `${autos.filter(x => Motor.seguroDelAuto(A, A.a[x])).length} de ${autos.length}`);
  anota('Con todo riesgo', cifra(autos.filter(x => Motor.seguroDelAuto(A, A.a[x]) === 2).length));
  anota('Casas aseguradas', `${casas.filter(x => Motor.homeS(A, A.a[x])).length} de ${casas.length}`);
  anota('Pagó por siniestros el mes pasado', montoEnPesos(mes.sin || 0));
  anota('Reclamos en espera', cifra((A.pend || []).length));
  anota('Precio de los seguros, contra el comienzo', conSigno((Motor.tarifa(A) - 1) * 100, 0) + '%');
}
function anotaInmobiliaria({ mes, anota }) {
  anota('Casas que alquila', cifra(Motor.hogares(A).filter(x => A.a[x].np && A.a[x].alq === 'inmo').length));
  anota('Precio de una casa común', montoEnPesos(A.hp));
  anota('Casas vendidas en el mes', cifra(mes.hs));
  anota('Lo que rinde alquilar, por año', cifra(Motor.yieldH(A) * 100, 1) + '%');
}
function anotaConstructora({ id, anota }) {
  anota('Casas en construcción', cifra(Motor.hogares(A).filter(x => A.a[x].obr && A.a[x].obr.f === id).length));
  if (A.lic) {
    anota(
      'Última licitación',
      A.lic.l.map((z, i) => `${i ? 'obra chica' : 'obra grande'}: ${z.w === id ? 'ganó' : 'la ganó la otra'}`).join('; ')
    );
  }
  anota(...filaDePrecios(id));
}
function anotaRepresa({ id, casilla, anota }) {
  const x = A.luz;
  casilla(
    'Agua en el embalse',
    porciento(0)(x.emb * 100),
    deH(z => z.emb),
    porciento(0),
    3
  );
  anota('Genera por mes, contra lo que se usa', x.dem ? porciento(0)((x.gen / x.dem) * 100) : 's/d');
  anota('Compra afuera', porciento(0)((x.imp || 0) * 100));
  anota('Luz que falta', porciento(0)(x.cut * 100));
  anota('Factura de una casa de tres', montoEnPesos(Motor.consumoDeServicio(A, { ae: 2.5 }, 0) * Motor.casaU(A, 'luz')));
  if (x.rot) anota('Turbina rota, faltan', cifra(x.rot) + ' días');
  if (x.lin) anota('Sin línea de afuera, faltan', cifra(x.lin) + ' días');
  if (id === 'luz' && A.luz.per > 1) anota('Luz que no se cobra, en el mes', montoEnPesos(A.luz.per));
}
function anotaPlantaDeAgua({ casilla, anota }) {
  const x = A.agua;
  casilla(
    'Calidad del agua',
    porciento(0)(x.q * 100),
    deH(z => z.aq),
    porciento(0),
    3
  );
  anota('Agua que falta', porciento(0)(x.cut * 100));
  anota('Factura de una casa de tres', montoEnPesos(Motor.consumoDeServicio(A, { ae: 2.5 }, 1) * Motor.casaU(A, 'agua')));
  anota('Personas enfermas', cifra(A.p.filter(p => p.sick).length));
  if (x.rot) anota('Bomba rota, faltan', cifra(x.rot) + ' días');
  if (x.suc) anota('Río contaminado, faltan', cifra(x.suc) + ' días');
}
function anotaPlantaDeGas({ casilla, anota }) {
  const x = A.gnl;
  casilla(
    'Gas en los tanques, en meses de uso',
    cifra(x.st / Math.max(1, x.d), 1),
    deH(z => z.gst),
    v => cifra(v, 1),
    1
  );
  anota('Gas que falta', porciento(0)(x.cut * 100));
  anota('Factura de una casa de tres este mes', montoEnPesos(Motor.consumoDeServicio(A, { ae: 2.5 }, 2) * Motor.casaU(A, 'gas')));
  anota('Precio internacional, contra lo normal', porciento(0)(A.r.wgn));
  if (x.nave > 0) anota('Barco demorado', 'Sí');
}
const NEGOCIO_PROPIO = {
  aseg: anotaAseguradora,
  inmo: anotaInmobiliaria,
  obra: anotaConstructora,
  obr2: anotaConstructora,
  luz: anotaRepresa,
  agua: anotaPlantaDeAgua,
  gas: anotaPlantaDeGas
};
function anotaNegocio(ficha, casas) {
  const anotaLoSuyo = NEGOCIO_PROPIO[ficha.id];
  if (anotaLoSuyo) anotaLoSuyo({ ...ficha, casas });
}
function anotaProduccion({ id, anota }) {
  const casas = Motor.hogaresHabitados(A);
  if (id === 'hidro') {
    anota('Litro de nafta', '$ ' + cifra((A.pf * Motor.PESO) / 19.1));
  }
  if (id === 'tele') anota('Hogares conectados', `${casas.filter(x => A.a[x].net).length} de ${casas.length}`);
  if (id === 'tecno') anota('Auto usado', montoEnPesos(Motor.precioDelDurable(A, 'auto')));
  if (id === 'estan' || id === 'coop') anota('Cabezas de ganado', cifra(A.herd[id]));
  if (id === 'clin') anota('En tratamiento', cifra(A.p.filter(p => p.tx && p.tx.at === 'clin').length));
  if (A.px[id] !== undefined && !['obra', 'obr2', 'aseg'].includes(id)) anota(...filaDePrecios(id));
}
function anotaCapital({ id, cuenta, anota }) {
  anota('Préstamos', montoEnPesos(cuenta.loan));
  if (cuenta.froz > 1) anota('Retenido en el banco', montoEnPesos(cuenta.froz));
  anota('Vale entera', montoEnPesos(Motor.valorDeEmpresa(A, id)) + (Motor.cotizaEnBolsa(A, id) ? ', según la Bolsa' : ''));
  {
    const x = Motor.rendimientoTecnico(A, id);
    if (x > 1.001) anota('Rinde más por los avances', conSigno((x - 1) * 100, 1) + '%');
  }
  if (hayAseguradora()) anota('Asegurada', cuenta.asg === false ? 'No' : 'Sí');
  if (cuenta.op)
    anota(
      'Busca',
      `${cuenta.op === 1 ? 'una persona' : cuenta.op + ' personas'}, ofrece ${montoEnPesos(Motor.PUESTO_POR_EMPRESA[id][0] * cuenta.of)}`
    );
}
function llenaBanco({ id, cuenta, anota, delMes }) {
  if (cuenta.shut) {
    anota('Estado', 'Cerrado');
    return;
  }
  delMes('Depósitos', 0, montoEnPesos, 1, 1);
  delMes('Préstamos', 1, montoEnPesos, 1, 1);
  delMes('Reservas en el Central', 2, montoEnPesos, 1, 1);
  delMes('Resultado del mes', 5, montoEnPesos, 1, 1);
  delMes('Le debe al Central', 3, montoEnPesos, 1, 1);
  delMes('Empleados', 4, cifraEntera, 3, 1);
  const corrida = A.runs.banco;
  anota('Clientes', cifra(Motor.hogaresHabitados(A).filter(x => A.a[x].bank === id).length) + ' hogares');
  anota('Reservas sobre depósitos', cifra((cuenta.res / Math.max(1, cuenta.deps)) * 100) + '%');
  anota('Encaje obligatorio', cifra(reglaVigente('enc', id)) + '%');
  anota('Todavía puede prestar', montoEnPesos(Motor.cupoDeCredito(A, id)));
  anota('Patrimonio', montoEnPesos(Motor.patrimonioFinanciero(A, id)));
  if (cuenta.bonos > 1) anota('Bonos públicos', montoEnPesos(cuenta.bonos));
  if (corrida) {
    anota('Billetes en la ventanilla', cuenta.seco ? 'Se terminaron' : montoEnPesos(Math.max(0, corrida.caja[id])));
    anota('Hogares en la corrida', `${Object.keys(corrida.l).length} de ${corrida.tot}`);
  }
}
function llenaGobierno({ cuenta, anota, delMes }) {
  delMes('Recaudación del mes', 1, montoEnPesos, 1, 1);
  delMes('Gasto del mes', 2, montoEnPesos, 1, 1);
  delMes('Resultado', 5, montoEnPesos, 1, 1);
  delMes('En caja', 0, montoEnPesos, 1, 1);
  delMes('Deuda en pesos', 3, montoEnPesos, 1, 1);
  delMes('Empleados públicos', 4, cifraEntera, 3, 1);
  if (cuenta.fx > 0.5) anota('Debe al organismo internacional', enDolares(cuenta.fx));
  anota('Jubilaciones que paga', cifra(A.p.filter(p => p.t === 'jubilado').length));
  anota('Obra pública por mes', montoEnPesos(A.r.obp));
  if (A.qb > 1) anota('Bonos que circulan', montoEnPesos(A.qb));
}
function llenaBancoCentral({ cuenta, mes, casilla, anota, delMes }) {
  delMes('Reservas', 0, enDolares, 1, 1);
  delMes('Precio del dólar', 1, cotizacion, 1);
  casilla(
    'Dinero que emitió',
    montoEnPesos(mes.base),
    deH(x => x.base),
    montoEnPesos,
    1
  );
  casilla(
    'Tasa anual',
    porciento(0)(A.r.tasa),
    deH(x => x.tasa),
    porciento(0),
    2
  );
  delMes('Prestado a los bancos', 2, montoEnPesos, 1, 1);
  anota('Billetes en las casas', montoEnPesos(Motor.billetesEnCasas(A)));
  if (cuenta.shut) anota('Estado', 'Cerrado');
}
function llenaExterior({ mes, casilla, anota }) {
  casilla(
    'Vendido afuera en el mes',
    montoEnPesos(mes.exp),
    deH(x => x.exp),
    montoEnPesos,
    1,
    1
  );
  casilla(
    'Comprado afuera en el mes',
    montoEnPesos(mes.imp),
    deH(x => x.imp),
    montoEnPesos,
    1,
    1
  );
  casilla(
    'Saldo',
    montoEnPesos(mes.neto),
    deH(x => x.neto),
    montoEnPesos,
    1,
    1
  );
  const mayor = (lista, montos) => lista.map((z, i) => [z[1], montos[i]]).sort((x, y) => y[1] - x[1])[0],
    x = mayor(Motor.EXPORTACIONES, mes.tb.x),
    y = mayor(Motor.IMPORTACIONES, mes.tb.m);
  anota('Lo que más sale', `${x[0]}, ${montoEnPesos(x[1])}`);
  anota('Lo que más entra', `${y[0]}, ${montoEnPesos(y[1])}`);
  anota('Empresas en manos de afuera', porciento(0)(mes.own));
}
function llenaIglesia({ cuenta, anota, delMes }) {
  delMes('Recibió en el mes', 1, montoEnPesos, 1, 1);
  delMes('Repartió en el mes', 2, montoEnPesos, 1, 1);
  delMes('Fondo común', 4, montoEnPesos, 1, 1);
  delMes('Hogares con ayuda en la semana', 3, cifraEntera, 3, 1);
  anota('Personas en la comunidad', cifra(A.p.filter(p => p.fe || p.job === 'igl').length));
  anota('Hogares en la comunidad', `${Motor.hogaresHabitados(A).filter(x => A.a[x].cat).length} de ${Motor.hogaresHabitados(A).length}`);
  anota('Hogares que ayudó en el mes', cifra(cuenta.nay || 0));
  if (A.fon) {
    anota('Ponen en el fondo', cifra(A.fon.put || 0));
    anota('Reciben del fondo', cifra(A.fon.get || 0));
  }
  anota('Hogares que el sacerdote conoce', cifra(Motor.hogaresHabitados(A).filter(x => Motor.known(A, x)).length));
  anota('En caja', montoEnPesos(cuenta.dep));
}
function llenaCampo({ id, clase, mes, casilla, anota }) {
  const lote = loteDe(id),
    quien = rodeoDe(lote),
    dueno = A.land.o[lote],
    uso = Pueblo.lotUse(lote);
  if (clase === 'vaca' || uso === 'vacas') {
    casilla(
      'Cabezas de ganado del pueblo',
      cifra(mes.herd),
      deH(x => x.herd),
      cifraEntera,
      3
    );
    anota('Cada animal vale', montoEnPesos(Motor.precioPorCabeza(A)));
    const i = Motor.PRODUCTOS_DEL_PUEBLO.findIndex(g => /Asado/.test(g.n));
    casilla(
      'Kilo de asado',
      montoEnPesos(A.ps[i]),
      deH(x => x.gp[i]),
      montoEnPesos,
      1
    );
  } else
    casilla(
      'Precio de un lote',
      montoEnPesos(A.land.p),
      deH(x => x.lp),
      montoEnPesos,
      1
    );
  anota('Uso', iniciaEnMayuscula(uso));
  anota('La tierra es de', `<button class="lk" data-ir="${dueno}">${nombreDelDueno(dueno)}</button>`);
  anota('Lo trabaja', faltaLugar(quien) ? 'Nadie' : `<button class="lk" data-ir="${quien}">${A.a[quien].n}</button>`);
  if (!faltaLugar(quien)) anota('Arriendo por mes', dueno === quien ? 'No paga: es suyo' : montoEnPesos(Motor.arriendoDelLote(A, lote)));
  anota('Rinde contra lo normal', porciento(0)((A.yl[quien] || 1) * (A.shock.sequia ? 0.4 : 1) * 100));
  anota('El lote vale', montoEnPesos(A.land.p));
}
function llenaServicio({ clase, mes, casilla, anota }) {
  const personal = A.p.filter(p => p.job === 'gob' && Motor.place(p) === clase),
    chicos = A.p.filter(p => p.t === 'menor' && p.age >= 5).length;
  anota('Personal', cifra(personal.length));
  anota('Sueldos por mes', montoEnPesos(Motor.sumaDe(personal.map(p => p.w))));
  {
    const locales = Motor.locales(A, clase);
    if (locales.length > 1)
      locales.forEach((local, i) =>
        anota(
          local.centro ? 'En el centro' : Motor.PUBLICO[clase] + ' de barrio ' + i,
          local.emp + ' de personal, para ' + local.casas + ' casas'
        )
      );
  }
  if (clase === 'esc') {
    anota('Alumnos', cifra(chicos));
    anota('Alumnos por docente', personal.length ? cifra(chicos / personal.length) : 's/d');
    casilla(
      'Instrucción de quienes trabajan, de 0 a 100',
      cifra(mes.edu),
      deH(x => x.edu),
      cifraEntera,
      3
    );
  }
  if (clase === 'hosp') {
    casilla(
      'Personas enfermas',
      cifra(mes.sick),
      deH(x => x.sick),
      cifraEntera,
      3,
      1
    );
    casilla(
      'Esperando turno',
      cifra(mes.esp),
      deH(x => x.esp),
      cifraEntera,
      3,
      1
    );
    anota('En tratamiento acá', cifra(A.p.filter(p => p.tx && p.tx.at === 'hosp').length));
    if (!faltaLugar(Motor.PAPEL.clinica)) anota('En tratamiento en la clínica', cifra(A.p.filter(p => p.tx && p.tx.at === 'clin').length));
  }
  if (clase === 'comi') {
    casilla(
      'Autos en el pueblo',
      cifra(mes.aut),
      deH(x => x.aut),
      cifraEntera,
      3
    );
    if (hayAseguradora()) anota('Multa por andar sin seguro', A.r.sob + '% de control');
  }
}
function llenaCenso({ mes, casilla, anota }) {
  casilla(
    'Habitantes',
    cifra(A.p.length),
    deH(x => x.pers),
    cifraEntera,
    3
  );
  casilla(
    'Hogares con computadora e internet',
    porciento(0)(mes.compu),
    deH(x => x.compu),
    porciento(0),
    2
  );
  anota('Hogares', cifra(Motor.hogaresHabitados(A).length));
  anota('Nacieron', cifra(A.born));
  anota('Murieron', cifra(A.dead.length));
  anota('Se fueron', cifra(A.gone));
}
function llenaCongreso({ anota }) {
  anota('Leyes vigentes', cifra(A.laws.length + Motor.leyesHoy(A).length));
  anota('Sancionadas y derogadas', cifra(A.acts.length));
}
function llenaAeropuerto({ mes, casilla, anota }) {
  anota('De viaje hoy', cifra(A.p.filter(p => p.away).length));
  anota('Viajes reservados', cifra(A.trips.length));
  casilla(
    'Dólares que se van por ganancias, viajes y ahorro',
    enDolares(mes.giro),
    deH(x => x.giro),
    enDolares,
    1,
    1
  );
}
function llenaCalles({ mes, casilla, anota }) {
  anota('Estado de las calles', porciento(0)(A.infra * 100));
  anota('Autos que andan', cifra(Motor.hogaresHabitados(A).filter(x => Motor.autoAnda(A.a[x])).length));
  anota('Obra pública por mes', montoEnPesos(A.r.obp));
  casilla(
    'Daños sin arreglar en casas y autos',
    montoEnPesos(mes.dan || 0),
    deH(x => x.dan || 0),
    montoEnPesos,
    1,
    1
  );
  if (A.lic) anota('Última licitación', A.lic.l.map((z, i) => `${i ? 'chica' : 'grande'}, ${A.a[z.w].n}`).join('; '));
}
function llenaPlaza({ mes, casilla, anota }) {
  casilla(
    'Producto del mes',
    montoEnPesos(mes.gdpR),
    deH(x => x.gdpR),
    montoEnPesos,
    1
  );
  casilla(
    'Índice de precios',
    cifra(mes.cpi),
    deH(x => x.cpi),
    cifraEntera,
    1
  );
  casilla(
    'Desempleo',
    porciento(0)(mes.un),
    deH(x => x.un),
    porciento(0),
    2,
    1
  );
  casilla(
    'Sueldo promedio, a precios del comienzo',
    montoEnPesos(mes.wr),
    deH(x => x.wr),
    montoEnPesos,
    1
  );
  casilla(
    'Dinero en cuentas',
    montoEnPesos(mes.m2),
    deH(x => x.m2),
    montoEnPesos,
    1
  );
  casilla(
    'Desigualdad de ingresos (Gini)',
    cifra(mes.gini, 2),
    deH(x => x.gini * 100),
    v => cifra(v / 100, 2),
    2
  );
  casilla(
    'Resultado del Estado',
    montoEnPesos(mes.res),
    deH(x => x.res),
    montoEnPesos,
    1,
    1
  );
  casilla(
    'Precio del dólar',
    cotizacion(A.tc),
    deH(x => x.tc),
    cotizacion,
    1
  );
  anota('Habitantes', cifra(A.p.length));
  anota('Hogares', cifra(Motor.hogaresHabitados(A).length));
  anota('Empresas y bancos', cifra([...Motor.firmas(A), ...Motor.BANKS].filter(f => !A.a[f].shut).length));
  anota('Puestos sin cubrir', cifra(mes.vac));
  filasDeLoQueFalta(anota);
}
const TABLERO_POR_CLASE = {
  persona: llenaPersona,
  auto: llenaAuto,
  bolsa: llenaBolsa,
  inst: llenaInstituto,
  hogar: llenaHogar,
  vacia: llenaSinHogar,
  finde: llenaSinHogar,
  obra: llenaSinHogar,
  terreno: llenaSinHogar,
  empresa: llenaEmpresa,
  banco: llenaBanco,
  gob: llenaGobierno,
  bc: llenaBancoCentral,
  ext: llenaExterior,
  puerto: llenaExterior,
  iglesia: llenaIglesia,
  lote: llenaCampo,
  vaca: llenaCampo,
  esc: llenaServicio,
  hosp: llenaServicio,
  comi: llenaServicio,
  censo: llenaCenso,
  cong: llenaCongreso,
  aero: llenaAeropuerto,
  calle: llenaCalles,
  plaza: llenaPlaza
};
function tablero(id) {
  const ficha = armaFicha(id),
    llena = TABLERO_POR_CLASE[ficha.clase];
  if (llena) llena(ficha);
  return { T: ficha.casillas, K: ficha.datos };
}
const estado = persona =>
  persona.away
    ? 'De viaje'
    : persona.tx
      ? `${persona.tx.at ? 'En tratamiento en ' + (persona.tx.at === 'hosp' ? 'el hospital' : 'la clínica') : 'Esperando turno'} por ${Motor.ENFERMEDADES[persona.tx.k][0]}, faltan ${persona.tx.n} semanas`
      : persona.sick
        ? `${persona.acc ? 'Recuperándose de un accidente' : 'Enfermedad'}, ${Math.ceil(persona.sick / 30)} mes(es) más`
        : persona.leave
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
  return Motor.sumaDe(pagos.filter(([concepto]) => esCompra(concepto)).map(([, monto]) => monto));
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

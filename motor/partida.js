/* Economía Espejo · El punto de partida. Un problema no se pone a mano: pasa algo en los meses de antes, el pueblo lo vive con las reglas de siempre y se empieza a jugar con lo que quedó. */
'use strict';

function cuentaRecorte(quienes, sin) {
  const nombres = quienes.filter(([papel]) => !sin.includes(papel)).map(([, nombre]) => nombre);
  if (!nombres.length) return '';
  const ultimo = nombres.pop(),
    lista = nombres.length ? `${nombres.join(', ')} y ${ultimo}` : ultimo;
  return `${lista[0].toUpperCase()}${lista.slice(1)} ${nombres.length ? 'achicaron' : 'achicó'} su planta.`;
}
const CONDS = {
  // cada condición: [nombre, [niveles], [cómo se mide], qué pasó en cada nivel: [días antes de empezar, qué se cuenta (un texto, o cómo se arma según los lugares que faltan), qué se hace]]
  tra: [
    'Trabajo',
    ['Hay', 'Falta', 'Falta mucho'],
    [
      [
        [
          180,
          'El Estado frenó la mitad de sus obras y dejó cargos sin cubrir.',
          W => {
            ponRegla(W, 'obp', 1300);
            ponRegla(W, 'car', 14);
          }
        ],
        [150, sin => cuentaRecorte(ACHICARON[0], sin), W => recorta(W, RECORTE[0])]
      ],
      [
        [
          210,
          'El Estado frenó casi todas sus obras y dejó cargos sin cubrir.',
          W => {
            ponRegla(W, 'obp', 300);
            ponRegla(W, 'car', 10);
          }
        ],
        [180, sin => cuentaRecorte(ACHICARON[1], sin), W => recorta(W, RECORTE[1])],
        [150, 'Muchas casas empezaron a gastar menos, por las dudas.', W => empiezaRumor(W, 'gasto', '', 30)],
        [60, 'Llegaron seis personas a buscar trabajo.', W => traeGenteDeOficio(W, 'Albañil', 6)]
      ]
    ]
  ],
  pre: [
    'Precios',
    ['Quietos', 'Suben', 'Suben rápido'],
    [
      [
        [
          210,
          'El Estado subió las jubilaciones y las pagó en parte con plata nueva.',
          W => {
            ponRegla(W, 'jub', 240);
            ponRegla(W, 'emi', 80);
          }
        ],
        [150, 'El Banco Central hizo subir el dólar 3% por mes.', W => ponRegla(W, 'cra', 3)]
      ],
      [
        [
          210,
          'El Estado duplicó las jubilaciones y las pagó con plata nueva.',
          W => {
            ponRegla(W, 'jub', 300);
            ponRegla(W, 'emi', 100);
            ponRegla(W, 'tasa', 5);
          }
        ],
        [180, 'El Banco Central hizo subir el dólar 6% por mes.', W => ponRegla(W, 'cra', 6)]
      ]
    ]
  ],
  dol: [
    'Dólares',
    ['Alcanzan', 'Quedan pocos', 'Casi no quedan'],
    [
      [
        [180, 'El precio del petróleo bajó un tercio afuera.', W => ponRegla(W, 'wex', Math.round(reglaPara(W, 'wex') * 0.67))],
        [120, 'Parte de la gente empezó a guardar sus ahorros en dólares.', W => ponRegla(W, 'dol', 20)]
      ],
      [
        [210, 'El precio del petróleo bajó a la mitad afuera.', W => sacude(W, 'petro')],
        [150, 'Una sequía de tres meses arruinó la cosecha.', W => sacude(W, 'sequia')],
        [120, 'Mucha gente empezó a guardar sus ahorros en dólares.', W => ponRegla(W, 'dol', 45)]
      ]
    ]
  ],
  est: [
    'Cuentas del Estado',
    ['En orden', 'Debe', 'Debe mucho'],
    [
      [
        [
          300,
          'El Estado bajó los impuestos sin gastar menos y pidió prestado lo que faltaba.',
          W => {
            ponRegla(W, 'iva', 11);
            ponRegla(W, 'soc', 12);
            ponRegla(W, 'emi', 0);
          }
        ]
      ],
      [
        [
          330,
          'El Estado bajó mucho los impuestos, gastó más en obras y pidió prestado lo que faltaba.',
          W => {
            ponRegla(W, 'iva', 10);
            ponRegla(W, 'soc', 8);
            ponRegla(W, 'obp', 4500);
            ponRegla(W, 'emi', 0);
          }
        ]
      ]
    ]
  ],
  cas: [
    'Ahorros de las casas',
    ['Tienen', 'Tienen pocos', 'Casi no tienen'],
    [
      [
        [300, 'Durante meses las casas gastaron casi todo lo que les entraba.', W => ponRegla(W, 'mpc', 97)],
        [1, '', W => ponRegla(W, 'mpc', 80)]
      ],
      [
        [
          330,
          'Durante un año las casas gastaron más de lo que les entraba y compraron en cuotas.',
          W => {
            ponRegla(W, 'mpc', 110);
            ponRegla(W, 'cre', 200);
            ponRegla(W, 'tli', 3);
          }
        ],
        [
          1,
          '',
          W => {
            ponRegla(W, 'mpc', 80);
            ponRegla(W, 'cre', 100);
            ponRegla(W, 'tli', 1.5);
          }
        ]
      ]
    ]
  ],
  mat: [
    'Cosas de las casas y calles',
    ['Bien', 'Con daños', 'Muy dañados'],
    [
      [[0, 'Un temporal rompió heladeras, computadoras y autos en una de cada tres casas.', W => temporal(W, 0.35)]],
      [
        [
          0,
          'Un temporal muy fuerte rompió las heladeras, las computadoras y los autos de la mayoría de las casas, y dejó las calles con pozos.',
          W => {
            temporal(W, 0.7);
            W.infra = 0.8;
          }
        ]
      ]
    ]
  ]
};
function temporal(W, parte) {
  /* va la noche antes de empezar: cada casa hace una compra grande por mes, y así se ve cómo repone */ for (const casa of hogaresHabitados(
    W
  )) {
    const cuenta = W.a[casa];
    for (const cosa in DURABLES) {
      if (!cuenta.dur[cosa] || fija(W, 'mat' + cosa + casa) > parte || (casa === FIJA && cosa === 'compu')) continue;
      delete cuenta.dur[cosa];
      if (cosa === 'compu') cuenta.net = false;
      if (cosa === 'auto') cuenta.da = 0;
    }
  }
}
function recorta(W, bajas) {
  for (const firma in bajas) ponRegla(W, 'pla', acotaEntre(reglaPara(W, 'pla', firma) - bajas[firma], -8, 8), firma);
}
const PARTIDAS = [
  // [clave, nombre, de qué se trata, condiciones]
  ['anda', 'Un pueblo que anda', 'Casi todos trabajan y las cuentas cierran.', {}],
  ['trabajo', 'Falta trabajo', 'Varias empresas achicaron su planta y el Estado frenó las obras.', { tra: 2 }],
  ['precios', 'Los precios suben', 'El Estado gasta con plata nueva y el dólar sube todos los meses.', { pre: 2 }],
  ['dolares', 'Casi no hay dólares', 'Se vende menos afuera y la gente ahorra en dólares.', { dol: 2 }],
  ['deuda', 'Un Estado que debe', 'Cobra menos de lo que gasta y pide prestado.', { est: 2 }],
  ['junto', 'Todo junto', 'Falta trabajo, suben los precios y las casas gastaron sus ahorros.', { tra: 1, pre: 1, cas: 2 }]
];
function previa(W, niveles, comienzo) {
  for (const clave in CONDS)
    for (const [dias, , hacer] of CONDS[clave][2][(niveles[clave] || 0) - 1] || []) if (W.day === comienzo - dias) hacer(W);
} // lo que pasa ese día, si toca; comienzo es el día en que se empieza a jugar
// sin: los papeles de los lugares que ese pueblo no tiene
const quePaso = (niveles, sin = []) =>
  Object.keys(CONDS)
    .flatMap(clave =>
      (CONDS[clave][2][(niveles[clave] || 0) - 1] || []).map(([dias, texto]) => [dias, typeof texto === 'function' ? texto(sin) : texto, clave])
    )
    .filter(([, texto]) => texto)
    .sort((a, b) => b[0] - a[0]);
function situacion(W) {
  // cómo está el pueblo hoy, en hechos que se cuentan
  const casas = hogaresHabitados(W),
    act = W.p.filter(p => p.t === 'activo'),
    ultimo = W.hist.at(-1),
    anterior = W.hist.at(-4),
    con = cosa => casas.filter(x => W.a[x].dur[cosa]).length;
  return {
    un: act.filter(p => !p.job).length,
    act: act.length,
    tr: act.filter(p => p.job).length,
    pers: W.p.length,
    casas: casas.length,
    sube: anterior ? (ultimo.cpi / anterior.cpi - 1) * 100 : 0,
    usd: W.a.bc.usd,
    tc: W.tc,
    deuda: ultimo.deuda,
    res: ultimo.res,
    aho: ultimo.aho,
    wr: ultimo.wr,
    hela: con('hela'),
    compu: con('compu'),
    auto: con('auto'),
    red: casas.filter(x => !W.a[x].sin).length,
    prop: casas.filter(x => !W.a[x].alq).length
  };
}
Object.assign(Motor, {
  hechoHoy,
  deUna,
  leyesHoy,
  valeQ,
  contar,
  ocurre,
  recienVen,
  ACUENTA,
  noche,
  horaSalida,
  malTiempo,
  diaSuper,
  CONDS,
  PARTIDAS,
  previa,
  quePaso,
  situacion
});

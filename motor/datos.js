/* Economía Espejo · Con qué arranca el pueblo: productos, familias, empresas, sueldos, insumos y precios de partida. */
'use strict';

// nombre, unidad, cantidad mensual por adulto, precio de góndola inicial, elasticidad-ingreso, origen (L local / X de afuera)
// Unidad de cuenta: 1 = $3.500 de diciembre de 2026. En pantalla todo se ve en pesos. Góndola: precios promedio de una estadística oficial, noviembre de 2026; el papel higiénico es una estimación.
const PESO = 3500,
  DOLAR = 1655,
  USDK = (10 * PESO) / DOLAR; // USDK: dólares reales que representa cada dólar interno
const PRODUCTOS_DEL_PUEBLO = [
  ['Pan', 'kg', 7, 5120.73, 0.3, 'L'],
  ['Harina', 'kg', 1.5, 1145.52, 0.2, 'L'],
  ['Arroz', 'kg', 1.5, 2085.42, 0.2, 'X'],
  ['Fideos', 'kg', 1.8, 3661.78, 0.2, 'X'],
  ['Papa', 'kg', 6, 2280.88, 0.2, 'L'],
  ['Cebolla', 'kg', 1.5, 2346.28, 0.3, 'L'],
  ['Tomate', 'kg', 2.5, 4145.76, 0.7, 'L'],
  ['Lechuga', 'kg', 1, 3666.92, 0.8, 'L'],
  ['Naranja', 'kg', 4, 1171.04, 0.8, 'L'],
  ['Leche', 'l', 9, 2163.62, 0.4, 'L'],
  ['Queso cremoso', 'kg', 0.9, 14943.7, 1.3, 'L'],
  ['Huevos', 'docena', 2, 4147.56, 0.4, 'L'],
  ['Asado y otros cortes', 'kg', 4.2, 16934.29, 1.1, 'L'],
  ['Pollo', 'kg', 3, 4744.12, 0.7, 'L'],
  ['Arvejas', 'lata de 220 g', 2, 994.04, 0.3, 'X'],
  ['Aceite de girasol', 'l', 1.2, 4734.79, 0.3, 'X'],
  ['Azúcar', 'kg', 1.4, 1625.47, 0.2, 'X'],
  ['Yerba', 'kg', 0.8, 5516.0, 0.3, 'X'],
  ['Jabón de tocador', 'pan de 125 g', 3, 1576.08, 0.7, 'X'],
  ['Papel higiénico', 'rollo', 4, 1000.0, 0.6, 'X'],
  ['Filet de merluza', 'kg', 0.4, 15052.54, 1, 'X'],
  ['Banana', 'kg', 1.5, 2934.28, 0.6, 'X'],
  ['Café', 'paquete de 500 g', 0.24, 14811.8, 0.9, 'X'],
  ['Sal', 'paquete de 500 g', 0.5, 1656.83, 0.1, 'X'],
  ['Zapallo', 'kg', 2, 4230.71, 0.3, 'L'],
  ['Jamón cocido', 'kg', 0.3, 21922.59, 1, 'X'],
  ['Manteca', 'pan de 200 g', 1, 4820.55, 0.7, 'L'],
  ['Gaseosa cola', 'botella de 1,5 l', 3.5, 3911.89, 0.9, 'X'],
  ['Galletitas de agua', 'paquete de 250 g', 4, 1704.65, 0.8, 'X'],
  ['Detergente', 'botella de 750 cc', 1, 2336.61, 0.5, 'X'],
  ['Champú', 'botella de 400 cc', 0.6, 7843.44, 0.7, 'X'],
  ['Agua mineral', 'botella de 1,5 l', 3, 1864.2, 0.8, 'X']
].map(([n, u, q, p, el, o]) => ({ n, u, q, p: p / PESO, el, o }));
const CANTIDAD_DE_PRODUCTOS = PRODUCTOS_DEL_PUEBLO.length,
  IVA0 = 0.21,
  MS0 = 0.38,
  MD0 = 0.35;
const PRECIO_DE_PRODUCTOR = PRODUCTOS_DEL_PUEBLO.map(g => g.p / (1 + IVA0) / (1 + MS0) / (1 + MD0)); // precio de productor inicial
const CAPH = 282,
  TC0 = 10,
  PF0 = 12;

// Hogares: [id, apellido, banco, opciones, gente]. Opciones: dep, hipo, alq (dueño de la casa), am (alquiler relativo),
// niv (tipo de casa y barrio: alto, medio, bajo, campo, country, villa), sin (sin conexión propia a los servicios ni escritura), dur (h heladera, c computadora, a auto, p prepaga), par (pareja), kin (parientes)
// Gente: [nombre, edad, empleo | null busca trabajo | false no busca, sueldo inicial, puesto]
const FAMILIAS = [
  [
    'h1',
    'Acosta',
    'bn',
    { hipo: 2600, dep: 1500, niv: 'medio', dur: 'hc', par: [0, 1] },
    [
      ['Jorge', 41, 'coop', 430, 'Tambero'],
      ['Marta', 39, 'gob', 460, 'Maestra'],
      ['Lucía', 11],
      ['Tomás', 7]
    ]
  ],
  [
    'h2',
    'Benítez',
    'bs',
    { dep: 900, niv: 'medio', dur: 'h', par: [0, 1] },
    [
      ['Raúl', 45, 'hidro', 640, 'Operario de pozo'],
      ['Silvia', 43, 'ropa', 420, 'Encargada'],
      ['Nahuel', 16],
      ['Micaela', 13],
      ['Joaquín', 5]
    ]
  ],
  [
    'h3',
    'Cabrera',
    'bn',
    { dep: 4200, niv: 'medio', dur: 'hca', par: [0, 1] },
    [
      ['Alberto', 71],
      ['Nélida', 69],
      ['Pablo', 38, 'gob', 620, 'Intendente']
    ]
  ],
  [
    'h4',
    'Domínguez',
    'bs',
    { dep: 350, alq: 'inmo', niv: 'medio', dur: '' },
    [
      ['Carla', 34, 'super', 400, 'Cajera'],
      ['Bruno', 9],
      ['Mía', 4]
    ]
  ],
  [
    'h5',
    'Echeverría',
    'bs',
    { dep: 9000, niv: 'alto', dur: 'hcap', par: [0, 1] },
    [
      ['Ricardo', 56, 'super', 620, 'Gerente'],
      ['Beatriz', 53, 'dist', 500, 'Administradora'],
      ['Franco', 23, 'bs', 520, 'Oficial de cuentas'],
      ['Pilar', 19, 'super', 360, 'Repositora']
    ]
  ],
  [
    'h6',
    'Ferreyra',
    'bn',
    { dep: 2200, niv: 'medio', dur: 'ha', par: [1, 2] },
    [
      ['Elsa', 74],
      ['Daniel', 47, 'dist', 440, 'Camionero'],
      ['Rosa', 45, 'gob', 480, 'Enfermera'],
      ['Julián', 22, 'coop', 380, 'Peón rural'],
      ['Agustín', 15]
    ]
  ],
  [
    'h7',
    'Gómez',
    'bs',
    { dep: 900, alq: 'inmo', niv: 'medio', dur: 'hc', par: [0, 1] },
    [
      ['Lautaro', 28, 'hidro', 600, 'Técnico'],
      ['Sofía', 27, 'coop', 420, 'Agrónoma']
    ]
  ],
  [
    'h8',
    'Herrera',
    'bn',
    { dep: 2600, niv: 'medio', dur: 'hcap', par: [0, 1] },
    [
      ['Martín', 36, 'hidro', 720, 'Ingeniero'],
      ['Federico', 33, 'gob', 430, 'Administrativo']
    ]
  ],
  [
    'h9',
    'Ibarra',
    'bn',
    { hipo: 3400, dep: 3100, niv: 'medio', dur: 'hcap', par: [0, 1] },
    [
      ['Paula', 40, 'bc', 700, 'Economista'],
      ['Esteban', 42, 'bn', 580, 'Gerente de sucursal'],
      ['Olivia', 2]
    ]
  ],
  [
    'h10',
    'Juárez',
    'bs',
    { dep: 700, niv: 'medio', dur: 'h' },
    [
      ['Héctor', 68],
      ['Diego', 31, 'acei', 520, 'Estibador'],
      ['Gabriela', 33, 'inmo', 235, 'Corredora, media jornada'],
      ['Walter', 29, 'coop', 380, 'Peón rural']
    ]
  ],
  [
    'h11',
    'Lagos',
    'bs',
    { dep: 11000, niv: 'alto', dur: 'hcap', par: [0, 1] },
    [
      ['Graciela', 58, false, 0, 'Accionista'],
      ['Osvaldo', 61, 'clin', 720, 'Director médico'],
      ['Camila', 17]
    ]
  ],
  [
    'h12',
    'Moreno',
    'bn',
    { dep: 8000, niv: 'alto', dur: 'hcap', par: [0, 1] },
    [
      ['Hernán', 49, 'fab', 760, 'Director de planta'],
      ['Valeria', 46, 'obra', 600, 'Arquitecta'],
      ['Ignacio', 17],
      ['Delfina', 12]
    ]
  ],
  [
    'h13',
    'Núñez',
    'bs',
    { dep: 9500, niv: 'alto', dur: 'hcap', par: [1, 2] },
    [
      ['Estela', 66],
      ['Gustavo', 41, 'tecno', 600, 'Gerente'],
      ['Martina', 38, 'gob', 560, 'Abogada'],
      ['Renata', 8]
    ]
  ],
  [
    'h14',
    'Ojeda',
    'bn',
    { dep: 3000, hipo: 2200, niv: 'medio', dur: 'hca', par: [0, 1] },
    [
      ['Cecilia', 44, 'gob', 640, 'Médica'],
      ['Ramiro', 46, 'tele', 580, 'Técnico de redes'],
      ['Bautista', 14],
      ['Julia', 10]
    ]
  ],
  [
    'h15',
    'Paredes',
    'bs',
    { dep: 1600, niv: 'medio', dur: 'h', par: [0, 1] },
    [
      ['Norma', 52, 'bar', 420, 'Cocinera'],
      ['Tito', 55, 'bar', 380, 'Mozo'],
      ['Luciano', 20, 'ropa', 380, 'Vendedor']
    ]
  ],
  [
    'h16',
    'Quiroga',
    'bn',
    { dep: 1500, hipo: 1800, niv: 'medio', dur: 'hc', par: [0, 1] },
    [
      ['Adriana', 36, 'clin', 480, 'Enfermera'],
      ['Sergio', 39, 'acei', 600, 'Operador de planta'],
      ['Emilia', 6],
      ['Tobías', 3]
    ]
  ],
  [
    'h17',
    'Ríos',
    'bn',
    { dep: 1700, niv: 'medio', dur: 'hc', par: [0, 1] },
    [
      ['Víctor', 50, 'trans', 430, 'Chofer'],
      ['Liliana', 48, 'gob', 460, 'Maestra'],
      ['Nadia', 21, 'super', 380, 'Cajera']
    ]
  ],
  [
    'h18',
    'Sosa',
    'bs',
    { dep: 2400, niv: 'medio', dur: 'h', par: [0, 1] },
    [
      ['Cristina', 62, 'gob', 500, 'Maestra'],
      ['Omar', 63, 'dist', 420, 'Encargado de depósito'],
      ['Lucrecia', 27, 'agua', 500, 'Operadora de planta']
    ]
  ],
  ['h19', 'Casa parroquial', 'bs', { dep: 400, niv: 'medio', dur: 'h', par: null }, [['Miguel', 57, 'igl', 0, 'Párroco']]],
  [
    'h20',
    'Toledo',
    'bs',
    { dep: 120, alq: 'h11', am: 0.6, niv: 'bajo', dur: '', par: [0, 1] },
    [
      ['Yésica', 26, 'fab', 400, 'Operaria'],
      ['Kevin', 27, 'obra', 390, 'Albañil'],
      ['Thiago', 6],
      ['Zoe', 2]
    ]
  ],
  [
    'h21',
    'Vera',
    'bs',
    { dep: 150, alq: 'inmo', am: 0.6, niv: 'bajo', dur: '' },
    [
      ['Ramona', 70],
      ['Mónica', 45, 'limp', 330, 'Cuidadora'],
      ['Brian', 19, 'tall', 330, 'Ayudante de taller'],
      ['Milagros', 15],
      ['Nelson', 24, 'luz', 440, 'Electricista']
    ]
  ],
  [
    'h22',
    'Zárate',
    'bn',
    { dep: 200, niv: 'bajo', dur: '', par: [0, 1] },
    [
      ['Oscar', 51, 'obra', 400, 'Albañil'],
      ['Nancy', 47, 'gob', 410, 'Censista'],
      ['Ezequiel', 24, 'gob', 430, 'Policía'],
      ['Luz', 12],
      ['Damián', 9]
    ]
  ],
  [
    'h23',
    'Iriarte',
    'bs',
    { dep: 14000, niv: 'campo', dur: 'hcap', par: [0, 1] },
    [
      ['Enrique', 63, 'estan', 640, 'Administrador'],
      ['Mercedes', 60, false, 0, 'Accionista']
    ]
  ],
  [
    'h24',
    'Luna',
    'bn',
    { dep: 300, niv: 'campo', dur: 'h', par: [0, 1] },
    [
      ['Ramón', 44, 'estan', 380, 'Peón rural'],
      ['Teresa', 42, 'coop', 370, 'Quintera'],
      ['Abel', 17],
      ['Rocío', 11]
    ]
  ],
  [
    'h25',
    'Godoy',
    'bn',
    { dep: 400, alq: 'h23', am: 0.5, niv: 'campo', dur: '', par: [0, 1] },
    [
      ['Eusebio', 58, 'estan', 420, 'Tractorista'],
      ['Juana', 55, false, 0, 'Se ocupa de la casa'],
      ['Matías', 25, 'coop', 380, 'Peón rural']
    ]
  ],
  [
    'h26',
    'Medina',
    'bs',
    { dep: 600, niv: 'campo', dur: 'h', par: [0, 1] },
    [
      ['Fabián', 35, 'coop', 400, 'Tambero'],
      ['Lorena', 34, 'agua', 440, 'Técnica de laboratorio'],
      ['Nicolás', 9],
      ['Guadalupe', 5]
    ]
  ],
  [
    'h27',
    'Benvenuto',
    'bn',
    { dep: 1300, niv: 'medio', dur: 'ha', par: [0, 1] },
    [
      ['Aldo', 48, 'tall', 430, 'Mecánico'],
      ['Karina', 45, 'pelu', 380, 'Peluquera'],
      ['Dante', 13],
      ['Elías', 22, 'gas', 410, 'Repartidor de gas']
    ]
  ],
  [
    'h28',
    'Correa',
    'bs',
    { dep: 1900, alq: 'inmo', niv: 'medio', dur: 'hc', par: [0, 1] },
    [
      ['Inés', 51, 'estu', 520, 'Contadora'],
      ['Rubén', 53, 'farm', 460, 'Farmacéutico'],
      ['Abril', 20, 'estu', 340, 'Auxiliar contable']
    ]
  ],
  [
    'h29',
    'Flores',
    'bn',
    { dep: 90, alq: 'inmo', am: 0.6, niv: 'bajo', dur: '' },
    [
      ['Dora', 39, 'limp', 330, 'Empleada doméstica'],
      ['Alexis', 18, null],
      ['Camilo', 10],
      ['Jazmín', 5]
    ]
  ],
  [
    'h33',
    'Salas',
    'bn',
    { dep: 1200, hipo: 1500, niv: 'medio', dur: 'ha', par: [0, 1] },
    [
      ['Ernesto', 47, 'cant', 480, 'Encargado de cantera'],
      ['Susana', 44, 'corr', 430, 'Encargada del corralón'],
      ['Facundo', 18, null]
    ]
  ],
  [
    'h34',
    'Rivas',
    'bs',
    { dep: 1500, niv: 'medio', dur: 'hc', par: [0, 1] },
    [
      ['Claudia', 39, 'obr2', 560, 'Maestra mayor de obras'],
      ['Marcelo', 41, 'obr2', 400, 'Albañil'],
      ['Ailén', 13]
    ]
  ],
  [
    'h35',
    'Funes',
    'bn',
    { dep: 400, alq: 'h5', am: 0.8, niv: 'medio', dur: 'h', par: [0, 1] },
    [
      ['Leandro', 29, 'cant', 400, 'Operario de cantera'],
      ['Romina', 28, 'aseg', 470, 'Productora de seguros'],
      ['Lisandro', 4]
    ]
  ],
  [
    'h31',
    'Ledesma',
    'bs',
    { dep: 650, alq: 'inmo', am: 0.8, niv: 'medio', dur: 'h', par: [0, 1] },
    [
      ['Nadia', 32, 'aseg', 400, 'Peritadora de siniestros'],
      ['Joel', 33, 'gob', 480, 'Investigador'],
      ['Uma', 6]
    ]
  ],
  [
    'h32',
    'Duarte',
    'bn',
    { dep: 1100, alq: 'inmo', am: 0.8, niv: 'medio', dur: 'hc', par: [0, 1] },
    [
      ['Alma', 45, 'gob', 540, 'Investigadora'],
      ['Germán', 47, 'luz', 600, 'Operador de la represa']
    ]
  ],
  ['h30', '', 'bs', { dep: 0, prop: 'inmo', niv: 'bajo' }, []],
  ['h41', 'Giampietro', 'bn', { dep: 2400, niv: 'medio', dur: 'hca' }, [['Santino', 30, 'tele', 620, 'Desarrollador de software con IA']]],
  ...['h36', 'h37', 'h38', 'h39', 'h40'].map(h => [h, '', 'bn', { dep: 0, prop: 'gob', niv: 'medio', lot: 1 }, []]), // terrenos sin construir
  // country, al norte
  [
    'h42',
    'Uriarte',
    'bs',
    { dep: 26000, niv: 'country', dur: 'hcap', par: [0, 1] },
    [
      ['Álvaro', 54, 'acei', 1000, 'Director comercial'],
      ['Inés', 51, false, 0, 'Accionista'],
      ['Clara', 16],
      ['Benicio', 12]
    ]
  ],
  [
    'h43',
    'Wagner',
    'bn',
    { dep: 19000, niv: 'country', dur: 'hcap', par: [0, 1] },
    [
      ['Tomás', 48, 'hidro', 1050, 'Gerente general'],
      ['Erika', 46, 'clin', 850, 'Cirujana'],
      ['Lara', 13],
      ['Máximo', 9]
    ]
  ],
  [
    'h44',
    'Quintana',
    'bs',
    { dep: 22000, niv: 'country', dur: 'hcap', par: [0, 1] },
    [
      ['Leonor', 57, 'bs', 950, 'Directora'],
      ['Rafael', 60, 'fab', 700, 'Jefe de ventas'],
      ['Simón', 24, 'tecno', 480, 'Vendedor']
    ]
  ],
  [
    'h45',
    'Yáñez',
    'bn',
    { dep: 24000, niv: 'country', dur: 'hcap', par: [0, 1] },
    [
      ['Horacio', 62, false, 0, 'Productor agropecuario'],
      ['Paula', 55, 'gob', 560, 'Maestra y directora'],
      ['Félix', 26, 'estan', 520, 'Agrónomo']
    ]
  ],
  ['h46', '', 'bs', { dep: 0, prop: 'h5', niv: 'country', lot: 2 }, []],
  // villa miseria, al sur: tierra del Estado, sin escritura ni conexión propia a la red (sin)
  [
    'h47',
    'Aranda',
    'bs',
    { dep: 120, prop: 'gob', sin: 1, niv: 'villa', dur: '', par: [0, 1] },
    [
      ['Blanca', 42, 'limp', 330, 'Empleada doméstica'],
      ['Ismael', 44, 'obra', 390, 'Albañil'],
      ['Priscila', 14],
      ['Enzo', 11],
      ['Alan', 6]
    ]
  ],
  [
    'h48',
    'Barrios',
    'bn',
    { dep: 60, prop: 'gob', sin: 1, niv: 'villa', dur: '', par: [0, 1] },
    [
      ['Darío', 27, 'obr2', 380, 'Ayudante de albañil'],
      ['Melina', 25, null],
      ['Ciro', 4],
      ['Alma', 1]
    ]
  ],
  [
    'h49',
    'Cáceres',
    'bs',
    { dep: 90, prop: 'gob', sin: 1, niv: 'villa', dur: '', par: [1, 2] },
    [
      ['Delia', 66],
      ['Rubén', 38, null],
      ['Tamara', 36, 'gob', 420, 'Auxiliar de Enfermería'],
      ['Uriel', 9],
      ['Lola', 5]
    ]
  ],
  [
    'h50',
    'Montiel',
    'bn',
    { dep: 50, prop: 'gob', sin: 1, niv: 'villa', dur: '' },
    [
      ['Gladys', 39, 'bar', 350, 'Ayudante de cocina'],
      ['Axel', 19, null],
      ['Morena', 12],
      ['Gael', 7]
    ]
  ],
  [
    'h51',
    'Vallejos',
    'bs',
    { dep: 150, prop: 'gob', sin: 1, niv: 'villa', dur: 'h', par: [0, 1] },
    [
      ['Hugo', 50, 'gob', 400, 'Barrendero'],
      ['Rosa', 48, null],
      ['Elías', 23, 'acei', 430, 'Estibador'],
      ['Keila', 17]
    ]
  ],
  [
    'h52',
    'Ponce',
    'bn',
    { dep: 100, prop: 'gob', sin: 1, niv: 'villa', dur: '', par: [0, 1] },
    [
      ['Marina', 30, 'super', 360, 'Repositora'],
      ['Cristian', 32, 'cant', 390, 'Operario de cantera'],
      ['Bruna', 8],
      ['Teo', 3]
    ]
  ],
  // al oeste, sobre la ruta: campo del Estado hasta que alguien abre un barrio (barrio.js)
  ...['h53', 'h54', 'h55', 'h56', 'h57', 'h58', 'h59', 'h60', 'h61', 'h62', 'h63', 'h64'].map(casa => [
    casa,
    '',
    'bn',
    { dep: 0, prop: 'gob', niv: 'medio', lot: 3 },
    []
  ])
];

const NODES = {
  gob: ['gob', 'Casa de Gobierno'],
  bc: ['bc', 'Banco Central'],
  bn: ['banco', 'Banco Norte'],
  bs: ['banco', 'Banco Sur'],
  super: ['empresa', 'Supermercado'],
  dist: ['empresa', 'Distribuidora'],
  hidro: ['empresa', 'Hidrocarburos'],
  coop: ['empresa', 'Cooperativa agrícola'],
  inmo: ['empresa', 'Inmobiliaria'],
  tecno: ['empresa', 'Electro y autos'],
  tele: ['empresa', 'Internet y telefonía'],
  clin: ['empresa', 'Clínica privada'],
  farm: ['empresa', 'Farmacia'],
  ropa: ['empresa', 'Ropa y hogar'],
  bar: ['empresa', 'Bar y hotel'],
  obra: ['empresa', 'Constructora Moreno'],
  tall: ['empresa', 'Taller mecánico'],
  pelu: ['empresa', 'Peluquería'],
  estu: ['empresa', 'Estudio contable'],
  limp: ['empresa', 'Limpieza y cuidados'],
  trans: ['empresa', 'Colectivos y terminal'],
  acei: ['empresa', 'Aceitera y puerto'],
  obr2: ['empresa', 'Constructora Rivas'],
  corr: ['empresa', 'Corralón de materiales'],
  cant: ['empresa', 'Cantera y ladrillera'],
  luz: ['empresa', 'Represa y electricidad'],
  agua: ['empresa', 'Planta potabilizadora'],
  gas: ['empresa', 'Gas importado'],
  aseg: ['empresa', 'Aseguradora'],
  estan: ['empresa', 'Estancia'],
  fab: ['empresa', 'Metalúrgica'],
  igl: ['iglesia', 'Iglesia'],
  ext: ['ext', 'Resto del mundo']
};
const LARGOS = new Set([
    'Zoe',
    'Nancy',
    'Rocío',
    'Guadalupe',
    'Jazmín',
    'Ailén',
    'Leonor',
    'Gladys',
    'Pilar',
    'Mía',
    'Inés',
    'Belén',
    'Raquel',
    'Isabel',
    'Luz',
    'Beatriz',
    'Soledad',
    'Mercedes',
    'Carmen',
    'Abril',
    'Nahir',
    'Ester',
    'Miriam',
    'Sol',
    'Lourdes',
    'Milagros',
    'Maribel',
    'Noemí',
    'Ruth',
    'Irene',
    'Matilde'
  ]),
  CORTOS = new Set(['Bautista', 'Luca', 'Joshua', 'Elías']); // para saber quién es mujer por el nombre
const mujer = persona =>
  persona.mu !== undefined ? !!persona.mu : LARGOS.has(persona.n) || (/a$/.test(persona.n) && !CORTOS.has(persona.n));
const EMPRESAS = Object.keys(NODES).filter(k => NODES[k][0] === 'empresa'),
  BANKS = ['bn', 'bs'],
  HOGARES_INICIALES = FAMILIAS.map(f => f[0]),
  FIJA = 'h41'; // FIJA: un hogar que está siempre, con su oficio y su conducta
// de quién es cada empresa al empezar; después cambia con las herencias (W.own)
const DUEÑOS_INICIALES = {
  super: { h5: 1 },
  dist: { h5: 0.5, h6: 0.5 },
  hidro: { ext: 0.42, h43: 0.08, gob: 0.3, h5: 0.06, h13: 0.05, h11: 0.05, h8: 0.04 },
  coop: { h1: 1 / 7, h6: 1 / 7, h7: 1 / 7, h10: 1 / 7, h24: 1 / 7, h25: 1 / 7, h26: 1 / 7 },
  inmo: { h3: 1 },
  luz: { gob: 1 },
  agua: { gob: 1 },
  gas: { ext: 0.3, h43: 0.2, h13: 0.3, h8: 0.2 },
  aseg: { h35: 0.6, ext: 0.2, h44: 0.2 },
  tecno: { h13: 1 },
  tele: { ext: 0.45, h42: 0.2, h9: 0.2, h5: 0.05, h12: 0.05, h8: 0.05 },
  clin: { h11: 1 },
  farm: { h28: 1 },
  ropa: { h2: 1 },
  obr2: { h34: 1 },
  corr: { h8: 1 },
  cant: { h33: 1 },
  bar: { h15: 1 },
  obra: { h12: 1 },
  tall: { h27: 1 },
  pelu: { h27: 1 },
  estu: { h28: 1 },
  limp: { h29: 0.5, h21: 0.5 },
  trans: { h17: 1 },
  acei: { ext: 0.3, h42: 0.2, h13: 0.25, h23: 0.15, h12: 0.05, h14: 0.05 },
  estan: { h23: 0.6, h45: 0.4 },
  fab: { h12: 0.75, h11: 0.1, h23: 0.1, h9: 0.05 },
  bn: { h9: 0.5, h3: 0.5 },
  bs: { h11: 0.75, h13: 0.1, h5: 0.1, h3: 0.05 }
};
// sueldo de entrada y puesto
const PUESTO_POR_EMPRESA = {
  super: [370, 'Repositor/a'],
  dist: [420, 'Fletero/a'],
  hidro: [600, 'Operario/a'],
  coop: [390, 'Peón rural'],
  gob: [440, 'Administrativo/a'],
  inmo: [250, 'Corredor/a'],
  aseg: [400, 'Vendedor/a de seguros'],
  tecno: [420, 'Vendedor/a'],
  tele: [520, 'Técnico/a de redes'],
  luz: [520, 'Electricista'],
  agua: [470, 'Operador/a de planta'],
  gas: [410, 'Repartidor/a de gas'],
  clin: [430, 'Enfermero/a'],
  farm: [400, 'Auxiliar de farmacia'],
  ropa: [380, 'Vendedor/a'],
  obr2: [400, 'Albañil'],
  corr: [390, 'Vendedor/a'],
  cant: [410, 'Operario/a de cantera'],
  bar: [360, 'Mozo/a'],
  obra: [400, 'Albañil'],
  tall: [380, 'Mecánico/a'],
  pelu: [360, 'Peluquero/a'],
  estu: [420, 'Auxiliar contable'],
  limp: [330, 'Limpieza y cuidado'],
  trans: [420, 'Chofer'],
  acei: [540, 'Operario/a'],
  estan: [390, 'Peón rural'],
  fab: [460, 'Soldador/a'],
  igl: [330, 'Párroco'],
  bc: [650, 'Economista'],
  bn: [500, 'Oficial de cuentas'],
  bs: [500, 'Oficial de cuentas']
};
// empresas nuevas, en números: lo que factura cada trabajador a precios iniciales, parte de lo facturado que gasta en insumos de afuera, energía, y de qué depende su precio [sueldos, energía, dólar]
const DATOS_DE_EMPRESA = {
  tecno: { prod: 3120, fuel: 0.4, w: [0.25, 0.05, 0.7] },
  tele: { fuel: 0.6, w: [0.6, 0.1, 0.3] },
  clin: { prod: 1104, fuel: 0.8, w: [0.75, 0.05, 0.2] },
  farm: { prod: 1260, fuel: 0.3, w: [0.5, 0.05, 0.45] },
  ropa: { prod: 1560, fuel: 0.3, w: [0.45, 0.05, 0.5] },
  bar: { prod: 1296, fuel: 0.3, w: [0.55, 0.15, 0.3] },
  obra: { prod: 1620, fuel: 4.5, w: [0.6, 0.08, 0.32] },
  obr2: { prod: 1620, fuel: 4.5, w: [0.6, 0.08, 0.32] },
  corr: { prod: 2520, fuel: 2.5, w: [0.35, 0.05, 0.6] },
  cant: { prod: 912, fuel: 9, w: [0.6, 0.25, 0.15] },
  trans: { fuel: 13, w: [0.5, 0.35, 0.15] },
  tall: { prod: 1032, fuel: 1, w: [0.65, 0.05, 0.3] },
  pelu: { prod: 912, fuel: 0.1, w: [0.85, 0.05, 0.1] },
  estu: { prod: 960, fuel: 0.1, w: [0.95, 0.02, 0.03] },
  limp: { prod: 744, fuel: 0.4, w: [0.95, 0.02, 0.03] },
  aseg: { fuel: 0.3, w: [0.45, 0.02, 0.53] },
  fab: { prod: 1260, fuel: 5, w: [0.5, 0.15, 0.35] },
  acei: { fuel: 6 },
  estan: { fuel: 10 },
  luz: { fuel: 0.6, w: [0.55, 0.02, 0.43] },
  agua: { fuel: 0.4, w: [0.75, 0.05, 0.2] },
  gas: { fuel: 2, w: [0.3, 0.05, 0.65] }
};
// Qué necesita cada actividad para funcionar: [insumo, parte de lo que factura, quién lo provee, cuánto encarece el flete traerlo de afuera]
const INS = {
  hidro: [
    ['Tubos y válvulas', 0.09, 'ext'],
    ['Químicos de perforación', 0.05, 'ext'],
    ['Arena para los pozos', 0.02, 'cant', 1.7],
    ['Repuestos y soldadura', 0.03, 'fab']
  ],
  cant: [
    ['Explosivos y herramientas', 0.05, 'ext'],
    ['Repuestos y soldadura', 0.03, 'fab']
  ],
  coop: [
    ['Semillas y plantines', 0.03, 'ext'],
    ['Fertilizantes y agroquímicos', 0.03, 'ext'],
    ['Envases', 0.025, 'ext'],
    ['Alimento balanceado', 0.025, 'acei', 1.5],
    ['Trigo para harina y pan', 0.02, 'estan', 1.5]
  ],
  estan: [
    ['Semillas y plantines', 0.04, 'ext'],
    ['Fertilizantes y agroquímicos', 0.05, 'ext'],
    ['Vacunas y sanidad animal', 0.015, 'ext'],
    ['Alambre, postes y herramientas', 0.015, 'corr']
  ],
  acei: [
    ['Solventes y envases', 0.05, 'ext'],
    ['Repuestos y soldadura', 0.02, 'fab']
  ],
  fab: [
    ['Acero y chapa', 0.15, 'ext'],
    ['Motores y rodamientos', 0.05, 'ext'],
    ['Pintura y soldadura', 0.02, 'corr']
  ],
  obra: [['Cemento, hierro, ladrillos y madera', 0.34, 'corr', 1.35]],
  obr2: [['Cemento, hierro, ladrillos y madera', 0.34, 'corr', 1.35]],
  corr: [
    ['Cemento y cal', 0.17, 'ext'],
    ['Hierro y caños', 0.13, 'ext'],
    ['Madera y aberturas', 0.1, 'ext'],
    ['Pintura, vidrios y sanitarios', 0.06, 'ext'],
    ['Arena, piedra y ladrillos', 0.16, 'cant', 1.7]
  ],
  ropa: [
    ['Ropa, calzado y telas', 0.28, 'ext'],
    ['Muebles y bazar', 0.06, 'ext']
  ],
  farm: [['Medicamentos', 0.28, 'ext']],
  clin: [
    ['Aparatos e insumos médicos', 0.09, 'ext'],
    ['Remedios para la clínica', 0.05, 'farm']
  ],
  tele: [
    ['Conexión con la red nacional', 0.15, 'ext'],
    ['Equipos de red', 0.07, 'ext']
  ],
  trans: [['Cubiertas y repuestos', 0.1, 'ext']],
  tall: [
    ['Cubiertas y repuestos', 0.17, 'ext'],
    ['Lubricantes', 0.03, 'hidro']
  ],
  tecno: [['Cubiertas y repuestos', 0.02, 'ext']],
  luz: [
    ['Repuestos de turbinas', 0.05, 'ext'],
    ['Repuestos y soldadura', 0.03, 'fab']
  ],
  agua: [
    ['Cloro y sulfato de aluminio', 0.09, 'ext'],
    ['Caños y bombas', 0.04, 'corr', 1.35]
  ],
  gas: [['Tubos y válvulas', 0.02, 'ext']],
  bar: [['Vajilla, vinos y licores', 0.04, 'ext']],
  pelu: [['Tinturas y productos de peluquería', 0.08, 'ext']],
  limp: [['Artículos de limpieza', 0.03, 'dist']],
  estu: [['Papel y programas contables', 0.02, 'ext']],
  aseg: [['Papel y programas contables', 0.02, 'ext']],
  super: [['Bolsas, heladeras y góndolas', 0.006, 'ext']],
  dist: [['Envases', 0.005, 'ext']]
};
const MATS = [];
for (const empresa in INS)
  for (const [insumo, , proveedor] of INS[empresa]) if (!MATS.some(m => m[0] === insumo)) MATS.push([insumo, proveedor]); // lista única: [insumo, quién lo provee en el pueblo]
const COSTO_DE_CASA = 20500,
  KAS = { alto: 1.9, medio: 1, bajo: 0.6, campo: 0.8, country: 2.6, villa: 0.2 }; // lo que cuesta construir una casa y cuánto vale cada tipo comparada con una común
const AJUSTAN_PRECIO = Object.keys(DATOS_DE_EMPRESA).filter(f => DATOS_DE_EMPRESA[f].w),
  STEADY = ['aseg', 'hidro', 'estan', 'acei', 'tele', 'trans', 'inmo', 'luz', 'agua', 'gas', ...BANKS, 'bc']; // STEADY: planta fija, solo reemplazan a quien se va
// Bienes que duran y dan ventaja: [nombre, precio inicial, meses que dura, qué ventaja da]
const DURABLES = {
  hela: ['Heladera nueva', 211, 110, 'Se tira menos comida: la misma compra rinde 7% más.'],
  compu: ['Computadora con internet', 240, 60, 'Los chicos aprenden más, los adultos progresan en el trabajo y consiguen empleo antes.'],
  auto: ['Auto', 4300, 130, 'No paga boleto y tiene prioridad para los trabajos que quedan lejos. Gasta más combustible.']
};
const GASTO_EN_SEGURIDAD = {
  tall: 0.003,
  hidro: 0.005,
  obra: 0.008,
  obr2: 0.008,
  cant: 0.008,
  estan: 0.005,
  coop: 0.004,
  fab: 0.006,
  luz: 0.004,
  acei: 0.005,
  dist: 0.003,
  trans: 0.002
}; // accidentes por trabajador y por mes, sin medidas de seguridad ni descuidos
// dónde trabaja cada empleado público
const place = persona =>
  persona.job !== 'gob'
    ? persona.job
    : /Maestr/.test(persona.pos)
      ? 'esc'
      : /Enferm|Médic/.test(persona.pos)
        ? 'hosp'
        : /Polic/.test(persona.pos)
          ? 'comi'
          : /Censista/.test(persona.pos)
            ? 'censo'
            : /Investig/.test(persona.pos)
              ? 'inst'
              : 'gob';
const PUB = [
  ['esc', 'Maestro/a', 3],
  ['hosp', 'Enfermero/a', 2.4],
  ['comi', 'Policía', 1.4],
  ['censo', 'Censista', 1],
  ['gob', 'Administrativo/a', 2.2],
  ['inst', 'Investigador/a', 1.7]
];

// ───────── lo que cada lugar de este pueblo es para el motor ─────────
// Estas tablas nombran a las empresas y los lugares de este pueblo. El resto del motor las lee: no debería nombrar a ninguno por su cuenta.
// Otro pueblo, con otras empresas, cambia este archivo y no la economía. Lo que todavía falta separar está en docs/PLAN.md, etapa 7.
// En qué sector cuenta cada lugar, para los números del pueblo
const SECT = {
  Campo: ['coop', 'estan'],
  Industria: ['acei', 'fab'],
  'Petróleo y gas': ['hidro'],
  'Luz, agua y gas': ['luz', 'agua', 'gas'],
  Comercio: ['super', 'dist', 'tecno', 'ropa', 'corr'],
  Construcción: ['obra', 'obr2'],
  Canteras: ['cant'],
  Servicios: ['aseg', 'inmo', 'tele', 'clin', 'farm', 'bar', 'trans', 'tall', 'pelu', 'estu', 'limp', 'igl', 'bn', 'bs'],
  Estado: ['gob', 'bc']
};
// De qué vive el lugar: qué lugares de trabajo entran en cada rubro al armar un pueblo
const RUBROS = {
  campo: ['coop', 'estan'],
  industria: ['fab', 'acei', 'cant'],
  energia: ['hidro', 'luz', 'gas', 'agua'],
  construccion: ['obra', 'obr2', 'corr'],
  comercio: ['super', 'dist', 'ropa', 'tecno', 'farm', 'bar', 'pelu', 'tall'],
  servicios: ['tele', 'clin', 'estu', 'limp', 'inmo', 'aseg', 'trans', 'bn', 'bs'],
  estado: ['gob', 'bc']
};
// Cómo están hechas las casas comunes: cuánto pesa cada manera de construir en un pueblo como cualquiera. La ficha del lugar dice cuántas veces eso
const MANERAS_DE_CONSTRUIR = { sencilla: 1.5, chalet: 1.4, ladrillo: 1.1, racional: 1, italiana: 1, moderna: 0.7 };
// Cómo se llama cada cuenta en los libros de quien la lleva distinto: ban, lo que tiene en el banco; ven, lo que cobra; mer, la mercadería; bie, los bienes; cmv, lo que le cuesta lo que vende
const CTN = {
  ban: { bn: 'Reservas y billetes', bs: 'Reservas y billetes' },
  ven: {
    bn: 'Intereses y comisiones cobradas',
    bs: 'Intereses y comisiones cobradas',
    aseg: 'Pólizas cobradas',
    inmo: 'Alquileres y comisiones'
  },
  mer: { coop: 'Productos y hacienda', estan: 'Hacienda y granos' },
  bie: {
    hidro: 'Pozos e instalaciones',
    luz: 'Represa, turbinas y cables',
    agua: 'Planta, bombas y caños',
    gas: 'Tanques y camiones',
    trans: 'Colectivos',
    estan: 'Maquinaria agrícola',
    coop: 'Tambo, galpones y máquinas',
    bn: 'Edificio y equipos',
    bs: 'Edificio y equipos'
  },
  cmv: {
    luz: 'Repuestos y energía comprada afuera',
    agua: 'Químicos y caños',
    gas: 'Gas traído en barco',
    aseg: 'Siniestros y reaseguro',
    bn: 'Intereses pagados',
    bs: 'Intereses pagados',
    tele: 'Materiales y servicios de afuera'
  }
};
// Años de ganancia que valen los bienes de cada empresa al empezar (estimado)
const BIE = { hidro: 9, luz: 14, agua: 8, gas: 4, acei: 7, fab: 6, cant: 6, trans: 5, tele: 5, coop: 5, estan: 5, clin: 4, bar: 4 };
// Qué parte de su actividad necesita insumos o mercadería de afuera
const DEPENDE_DE_INSUMOS = {
  tecno: 0.9,
  ropa: 0.8,
  farm: 0.7,
  fab: 0.6,
  tall: 0.5,
  corr: 0.7,
  clin: 0.4,
  tele: 0.4,
  hidro: 0.4,
  coop: 0.35,
  estan: 0.35,
  obra: 0.3,
  obr2: 0.3,
  cant: 0.15,
  trans: 0.3,
  acei: 0.25,
  bar: 0.15,
  pelu: 0.15,
  limp: 0.05,
  estu: 0.05,
  aseg: 0.05
};
// Dónde puede cada casa decidir comprar más o menos
const ELIGE = ['super', 'bar', 'ropa', 'tecno', 'tall', 'pelu', 'limp', 'corr', 'obra', 'obr2', 'hidro'];
// Las constructoras, que compiten por cada obra. Si ninguna puede, va la primera
const CONSTRUCTORAS = ['obra', 'obr2'];
// Lo que usa cada empresa por mes: [luz, agua, gas]
const USA = {
  super: [90, 18, 0],
  dist: [30, 12, 0],
  coop: [40, 40, 10],
  fab: [60, 20, 30],
  acei: [70, 60, 40],
  cant: [25, 10, 0],
  estan: [15, 12, 0],
  obra: [12, 10, 0],
  obr2: [12, 10, 0],
  bar: [30, 25, 25],
  clin: [35, 18, 12],
  tele: [36, 4, 0],
  hidro: [30, 10, 0],
  agua: [110, 0, 0],
  luz: [0, 4, 0],
  gas: [10, 4, 0],
  bn: [25, 6, 4],
  bs: [25, 6, 4],
  trans: [12, 10, 0],
  pelu: [18, 12, 4],
  igl: [12, 4, 4],
  gob: [120, 150, 25]
};
// Los que no paran en un feriado: energía, salud, transporte, comida y los animales del campo
const ABRE = new Set(['luz', 'agua', 'gas', 'clin', 'farm', 'bar', 'trans', 'coop', 'estan', 'super']);
// Los comercios, para una ley que hable de «los comercios»
const COMERCIOS = ['super', 'bar', 'ropa', 'tecno', 'farm', 'pelu', 'corr'];
// Qué es, en el barrio, el lugar de cada empresa
const BARRIAL = {
  super: 'Almacén',
  farm: 'Farmacia',
  pelu: 'Peluquería',
  bar: 'Bar',
  tall: 'Taller mecánico',
  ropa: 'Tienda de ropa',
  clin: 'Consultorio',
  estu: 'Estudio contable',
  tecno: 'Casa de electrodomésticos'
};
// Y el de cada oficio del Estado
const PUBLICO = { esc: 'Escuela', hosp: 'Salita', comi: 'Comisaría' };
// Los rubros en que cada lugar de barrio es un negocio aparte, con su dueño
const PROPIO = ['pelu', 'tall', 'ropa', 'farm', 'bar'];
// Qué parte de lo que vende un rubro no se lo compran las casas sino las empresas, el Estado o los turistas, que van al del centro (estimado)
const DEFUERA = { tall: 0.55, bar: 0.45, farm: 0.25, estu: 1, clin: 0.2, tecno: 0.2 };
// Cuánta gente hace falta para abrir un lugar del Estado; en los demás, dos
const MINL = { esc: 6, hosp: 5, comi: 5 };
// Las que cotizan en la Bolsa al empezar
const COT = ['hidro', 'acei', 'tele', 'fab', 'bs'];
// Las que producen o cobran de una vez por mes
const PORMES = new Set(['hidro', 'fab', 'cant', 'estan', 'acei']);
// Las que no cobran IVA
const EXENTAS = ['clin', 'farm', 'trans', 'obra', 'obr2'];
// Lo que cada casa hace una vez por mes: entre qué días cae su costumbre y qué lugar tiene que estar abierto
const SALIDAS = { com: [6, 26, 'ropa'], ofi: [5, 27, 'pelu'], rem: [4, 26, 'farm'], dur: [7, 27, 'tecno'], don: [1, 21, ''] };
// Quién trabaja cada lote del campo
const QUIEN_TRABAJA_EL_LOTE = [...Array(8).fill('estan'), ...Array(6).fill('coop')];
// El campo también asegura la cosecha: qué parte de lo que vende paga de seguro
const FALLAS_DE_MAS = { coop: 0.008, estan: 0.008 };
// Con qué banco trabaja cada lugar y cuánta plata tiene en la cuenta al empezar
const CAJA0 = {
  super: ['bs', 13000],
  dist: ['bn', 8600],
  hidro: ['bn', 4200],
  coop: ['bs', 5200],
  inmo: ['bn', 900],
  tecno: ['bs', 2400],
  tele: ['bn', 1300],
  luz: ['bn', 2600],
  agua: ['bn', 1500],
  gas: ['bs', 1500],
  clin: ['bs', 2200],
  farm: ['bs', 1200],
  ropa: ['bs', 1500],
  obr2: ['bs', 1700],
  corr: ['bn', 1900],
  cant: ['bs', 1500],
  bar: ['bs', 1500],
  obra: ['bn', 2300],
  tall: ['bn', 1100],
  pelu: ['bn', 700],
  estu: ['bs', 1300],
  limp: ['bn', 800],
  trans: ['bn', 800],
  acei: ['bn', 5600],
  estan: ['bs', 2800],
  fab: ['bn', 2300],
  igl: ['bs', 700],
  aseg: ['bn', 9000]
};
// Club de trueque: lo que sabe hacer quien trabaja en cada lugar
const HAZ = [
  [/super|dist|bar/, 'viandas'],
  [/coop|estan/, 'verdura y huevos'],
  [/tall/, 'arreglos de autos'],
  [/obra|obr2|corr|cant|fab|acei/, 'arreglos de la casa'],
  [/pelu/, 'cortes de pelo'],
  [/limp/, 'cuidado de chicos'],
  [/esc|estu|bn|bs|bc/, 'clases particulares'],
  [/hosp|clin|farm/, 'curaciones'],
  [/tecno|tele|hidro/, 'arreglos eléctricos'],
  [/trans/, 'fletes']
];
// Lo que los hogares pagan fuera del súper: [nombre, conceptos, quién lo vende]
const LIVE = [
  ['Nafta', ['Nafta y gasoil'], 'hidro'],
  ['Luz', ['Electricidad'], 'luz'],
  ['Agua', ['Agua y cloacas'], 'agua'],
  ['Gas', ['Gas'], 'gas'],
  ['Seguros', ['Seguros del hogar y del auto'], 'aseg'],
  ['Ropa y cosas para la casa', ['Ropa y cosas para la casa', 'Plantas y macetas', 'Compras por impulso'], 'ropa'],
  ['Electro, celulares y autos', ['Celulares y electro', ...Object.values(DURABLES).map(d => 'Compra de ' + d[0].toLowerCase())], 'tecno'],
  ['Internet y teléfono', ['Internet y teléfono'], 'tele'],
  ['Remedios', ['Remedios y cuidados'], 'farm'],
  ['Prepaga y tratamientos', ['Prepaga', 'Tratamiento médico'], 'clin'],
  ['Colectivo', ['Boletos de colectivo'], 'trans'],
  ['Bar y salidas', ['Bar y salidas', 'Bebida'], 'bar'],
  ['Arreglos de la casa', ['Arreglos de la casa'], 'obra'],
  ['Materiales para la casa', ['Materiales para la casa'], 'corr'],
  ['Taller mecánico', ['Taller mecánico'], 'tall'],
  ['Peluquería', ['Peluquería'], 'pelu'],
  ['Limpieza y cuidados', ['Limpieza y cuidados'], 'limp'],
  ['Series, música y aplicaciones', ['Servicios digitales'], 'ext'],
  ['Seguros', ['Pólizas de seguro'], 'ext'],
  ['Viajes', ['Pasajes', 'Gastos de viaje'], 'ext'],
  ['Compras fuera del pueblo', ['Compras fuera del pueblo'], 'ext']
];
// Los oficios a los que cada casa va una vez por mes: [quién lo hace, qué parte de su presupuesto, cómo se anota]
const OFIMES = [
  ['tall', 'tal', 'Taller mecánico'],
  ['pelu', 'pel', 'Peluquería']
];
// Los lugares con vehículos propios: cuánto taller pagan por mes
const FLOTA = { dist: 45, coop: 45, estan: 45, obra: 45, obr2: 45, corr: 45, cant: 45, hidro: 45, acei: 45, trans: 60 };
// Los que anotan la energía como un costo aparte en sus libros
const CONENE = ['gas', 'hidro', 'acei', 'fab', 'cant', 'trans', 'obra', 'obr2', 'coop', 'estan'];
// Lo que puede descubrir el instituto: [nombre, qué cambia, cuánto más rinde cada lugar]
const AVA = {
  semilla: [
    'Semillas que rinden más y aguantan la sequía',
    'El campo produce 15% más con el mismo trabajo y pierde menos si no llueve.',
    { coop: 0.15, estan: 0.15 }
  ],
  maquina: [
    'Máquinas que hacen más con el mismo trabajo',
    'La industria, la cantera y las constructoras rinden 12% más.',
    { fab: 0.12, acei: 0.12, hidro: 0.12, cant: 0.12, obra: 0.12, obr2: 0.12 }
  ],
  prog: [
    'Programas que ordenan el trabajo',
    'Comercios y servicios rinden 10% más.',
    {
      luz: 0.05,
      agua: 0.05,
      super: 0.1,
      dist: 0.1,
      tecno: 0.1,
      tele: 0.1,
      ropa: 0.1,
      farm: 0.1,
      clin: 0.1,
      trans: 0.1,
      tall: 0.1,
      estu: 0.1,
      aseg: 0.1,
      corr: 0.1,
      inmo: 0.1
    }
  ],
  trata: ['Un tratamiento médico nuevo', 'Los tratamientos necesitan cerca de 40% menos semanas.', {}],
  mater: ['Materiales de acá que reemplazan importados', 'Para producir hace falta comprar 35% menos afuera.', {}]
};
// Quién cumple cada papel en este pueblo. El motor pregunta por el papel, no por el nombre: otro pueblo pone acá a los suyos
const PAPEL = {
  super: 'super',
  mayorista: 'dist',
  cooperativa: 'coop',
  estancia: 'estan',
  combustible: 'hidro',
  aceitera: 'acei',
  fabrica: 'fab', // la cadena: quien vende al público, quien reparte, el campo, la nafta y la industria
  materiales: 'corr',
  piedra: 'cant',
  electro: 'tecno',
  ropa: 'ropa',
  remedios: 'farm',
  bar: 'bar', // comercios
  contable: 'estu',
  limpieza: 'limp',
  taller: 'tall',
  inmobiliaria: 'inmo',
  clinica: 'clin',
  telefonia: 'tele',
  colectivo: 'trans',
  seguros: 'aseg', // servicios
  escuela: 'esc',
  hospital: 'hosp',
  comisaria: 'comi',
  instituto: 'inst' // lugares del Estado
};
// Los papeles que venden cosas: si en un pueblo no hay quien cumpla uno, lo que vendía se trae de afuera. Los demás dan un servicio, que no se puede traer
const TRAE = new Set([
  'super',
  'mayorista',
  'cooperativa',
  'estancia',
  'combustible',
  'aceitera',
  'fabrica',
  'materiales',
  'piedra',
  'electro',
  'ropa',
  'remedios'
]);
// El campo: los que tienen hacienda y cosecha
const DELCAMPO = ['estan', 'coop'];
// Qué parte de la cosecha se lleva cada clima, en cada uno
const CLIMA = {
  granizo: { coop: 0.5, estan: 0.45 },
  helada: { coop: 0.55, estan: 0.2 },
  inundacion: { coop: 0.35, estan: 0.2 },
  tormenta: { coop: 0.12, estan: 0.1 }
};
// A quiénes les entra el agua en una inundación
const INUNDA = ['acei', 'fab'];
// Cuánto frena a cada lugar un corte de luz, de agua o de gas. A los demás: luz 0,6; agua 0,08; gas, nada
const CORTES = {
  luz: { estan: 0.25, coop: 0.25 },
  agua: { bar: 0.3, acei: 0.3, clin: 0.3, coop: 0.3 },
  gas: { fab: 0.25, acei: 0.25, bar: 0.25 }
};
// Quiénes achican su planta cuando el pueblo arranca con poco trabajo: [con algo de desempleo, con mucho]
const RECORTE = [
  { fab: 2, acei: 2, estan: 1, dist: 2 },
  { fab: 3, acei: 2, estan: 2, dist: 2, super: 2 }
];
// Cómo se cuenta quiénes achicaron su planta en cada uno de esos recortes: [papel, cómo se lo nombra]
const ACHICARON = [
  [
    ['fabrica', 'la fábrica'],
    ['aceitera', 'la aceitera'],
    ['estancia', 'el campo'],
    ['mayorista', 'la distribuidora']
  ],
  [
    ['fabrica', 'la fábrica'],
    ['aceitera', 'la aceitera'],
    ['estancia', 'el campo'],
    ['mayorista', 'la distribuidora'],
    ['super', 'el súper']
  ]
];
// Lo que una casa compra sin IVA
const SINIVA = ['clin', 'farm', 'trans'];
// Cuántos meses de costos guarda cada empresa antes de repartir ganancias; las demás, tres cuartos de mes
const RESERVA = { aseg: 5, inmo: 1.7, acei: 1.25 };
// Los comercios que avisan cuando les cambia el IVA
const AVISAN = ['super', 'tecno', 'ropa'];
// A quiénes les rompe cosas el granizo
const GRANIZA = ['tecno', 'fab', 'trans'];
// Adónde se va la plata de cada tentación
const TENTA = { bebida: 'bar', juego: 'ext', compras: 'ropa' };
// Los lugares de trabajo que quedan lejos: tener auto pesa más para entrar
const ENAUTO = ['hidro', 'estan', 'coop', 'acei', 'fab', 'cant', 'corr'];

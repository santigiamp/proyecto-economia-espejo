/* Economía Espejo · textos: qué es cada lugar, qué explica cada pago y qué experimentos hay */
const DESC = {
  inst: 'Investiga con plata del Estado y, a veces, de las empresas. De vez en cuando descubre algo que cambia cómo se trabaja o cómo se cura.',
  bolsa: 'Una vez por semana se compran y venden partes de empresas, y se fija el precio del grano que le vende la estancia a la aceitera.',
  h41: 'Desarrolla software con inteligencia artificial. Hizo este juego.',
  gob: 'Cobra impuestos, paga sueldos públicos, jubilaciones y asignaciones, y licita la obra pública.',
  bc: 'Emite la moneda, fija la tasa, guarda los dólares y les presta a los bancos que se quedan cortos.',
  bn: 'Toma depósitos y da préstamos. Cada préstamo crea un depósito nuevo. En la ventanilla guarda solo una parte en billetes, salvo que el encaje sea del 100%.',
  bs: 'Toma depósitos y da préstamos. Cada préstamo crea un depósito nuevo. En la ventanilla guarda solo una parte en billetes, salvo que el encaje sea del 100%.',
  super: 'Le compra a la distribuidora y les vende a los hogares.',
  dist: 'Le compra al campo o importa, lo que le convenga, y les vende a los comercios.',
  hidro: 'Extrae petróleo, vende nafta y gasoil en el pueblo y exporta el resto. Acá no hay gas.',
  luz: 'Junta agua del río y la convierte en electricidad. Si llueve poco, compra energía afuera o hay cortes.',
  agua: 'Toma agua del río, la limpia y la reparte. Necesita luz, químicos y bombas que anden. Si algo falla, llega menos o llega mal.',
  gas: 'El gas llega en contenedores por el puerto y se paga en dólares. Guarda un poco más de un mes en los tanques.',
  coop: 'Huerta, tambo, granja y panificados. Es de quienes la fundaron. Lo que sobra se exporta.',
  inmo: 'Alquila, vende casas y cobra comisiones.',
  tecno: 'Vende electrodomésticos, computadoras, celulares y autos. Casi todo viene de afuera.',
  tele: 'Da internet y teléfono. Quien no paga el abono se queda sin servicio.',
  clin: 'Hace tratamientos y vende planes de salud. Quien tiene prepaga paga solo una parte.',
  farm: 'Vende remedios a los hogares e insumos al hospital. Casi todo viene de afuera.',
  ropa: 'Vende ropa y cosas para la casa. Casi todo viene de afuera.',
  bar: 'Comidas, salidas y habitaciones para turistas.',
  obra: 'Hace casas, arreglos y obra pública. Compite con la Constructora Rivas en cada licitación.',
  obr2: 'Hace casas, arreglos y obra pública. Compite con la Constructora Moreno en cada licitación.',
  corr: 'Vende materiales a las constructoras y a los hogares. Compra la piedra a la cantera; el cemento, el hierro y la madera vienen de afuera.',
  cant: 'Saca arena y piedra y hace ladrillos. Vende al corralón, al Estado para las calles y afuera.',
  aseg: 'Asegura autos, casas, empresas y cosechas. Cobra todos los meses y paga cuando pasa algo. Si paga más de lo que cobra, sube el precio.',
  trans: 'Colectivos del pueblo y ómnibus de larga distancia.',
  acei: 'Compra granos, los muele y exporta aceite por el puerto.',
  estan: 'Cría ganado y siembra granos. Vende la hacienda y los granos.',
  fab: 'Fabrica y repara máquinas. Vende acá y afuera.',
  tall: 'Repara autos, camiones y colectivos.',
  pelu: 'Corta el pelo a quien puede darse ese gasto.',
  estu: 'Lleva la contabilidad de las empresas del pueblo.',
  limp: 'Limpieza de casas y oficinas, y cuidado de personas mayores.',
  igl: 'Acá no se compra ni se presta: no hay precios, intereses ni impuestos. Cada uno da según lo que puede y el sacerdote reparte según lo que falta.',
  ext: 'Todo lo que queda fuera del pueblo: compra, vende, invierte, presta y se lleva parte de las ganancias.',
  esc: 'Con más maestros por alumno, los chicos aprenden más rápido y de grandes rinden más.',
  hosp: 'Atiende gratis. Si no hay turno, quien necesita tratamiento espera sin mejorar.',
  comi: 'Con menos policías hay más robos de autos.',
  censo: 'Cuenta y registra. No clasifica ni puntúa a nadie.',
  cong: 'Acá se sancionan y derogan leyes.',
  aero: 'Por acá salen quienes viajan en avión. Pasajes y gastos se pagan en dólares.',
  puerto: 'Por acá salen los granos, el aceite, la piedra y las máquinas, y entra lo que el pueblo no produce.',
  plaza: 'Todo el pueblo junto. Acá ves los números generales y podés hacer que algo les pase a todos o a un grupo.',
  calle: 'Las calles se gastan. Si están rotas, producir cuesta más y hay más choques.'
};
const EXPS = [
  [
    'Punto de partida',
    [
      [
        'igual',
        'Todos arrancan con los mismos ahorros y deudas',
        '¿Cuánto tarda en volver la diferencia, si cada uno conserva su oficio, su familia y sus gustos?',
        W => Motor.reparteTodoIgual(W, 0)
      ],
      [
        'igual2',
        'Todos arrancan igual, también en casas y empresas',
        '¿Cambia más que repartir solo la plata?',
        W => Motor.reparteTodoIgual(W, 1)
      ]
    ]
  ],
  [
    'Solidaridad',
    [
      [
        'fondo',
        'Todos entran a la comunidad, con fondo común',
        'La mitad de la diferencia con el promedio se comparte cada mes.',
        W => {
          Motor.cambiaLaComunidadDe(W, 'todos');
          W.r.fon = 50;
        }
      ],
      [
        'nadie',
        'Nadie es solidario',
        'Sin comunidad, donaciones, regalos ni préstamos entre familiares y amigos.',
        W => {
          Motor.cambiaLaComunidadDe(W, 'nadie');
          Object.assign(W.r, { fon: 0, sol: 0, mano: 0 });
        }
      ]
    ]
  ],
  [
    'Comportamientos masivos',
    [
      [
        'corrida',
        'Corrida bancaria',
        'Uno de cada cinco clientes del Banco Norte va a sacar su plata. ¿Se contagia?',
        W => Motor.empiezaRumor(W, 'banco', 'bn', 20)
      ],
      ['cordol', 'Corrida al dólar', '¿Cuánto aguantan las reservas?', W => Motor.empiezaRumor(W, 'dolar', '', 20)],
      ['panico', 'Compras de pánico', '¿Alcanza el stock del súper?', W => Motor.empiezaRumor(W, 'super', '', 25)],
      [
        'freno',
        'Todos dejan de gastar a la vez',
        'Lo que conviene a cada uno, ¿conviene al conjunto?',
        W => Motor.empiezaRumor(W, 'gasto', '', 30)
      ]
    ]
  ],
  [
    'Fiestas y feriados',
    [
      [
        'sinfie',
        'Nadie festeja las fiestas',
        'Sin regalos, mesas grandes ni colectas en Navidad, Reyes y Pascua. ¿Quién lo siente más? Conviene que el año pase por diciembre.',
        W => {
          W.r.fie = 0;
        }
      ],
      [
        'masfie',
        'Las fiestas se festejan el doble',
        '¿De dónde sale esa plata y qué pasa después?',
        W => {
          W.r.fie = 200;
        }
      ],
      [
        'masfer',
        'Todas las fiestas pasan a ser feriado',
        'Más días sin trabajar, con el mismo sueldo.',
        W => {
          for (const clave in Motor.FIESTAS) Motor.feriado(W, clave, 1);
        }
      ],
      [
        'sinfer',
        'Ningún feriado',
        'Se trabaja también en Navidad y Año Nuevo.',
        W => {
          for (const clave in W.fer) Motor.feriado(W, clave, 0);
        }
      ]
    ]
  ],
  [
    'Más o menos Estado',
    [
      [
        'est0',
        'Un Estado más grande',
        'Más impuestos y, con eso, más obra pública, más cargos y más ayuda. ¿Alcanza la plata?',
        W => Object.assign(W.r, { iva: 25, gan: 15, soc: 35, obp: 5000, viv: 3, car: 24, jub: 190, auh: 70, seg: 150 })
      ],
      [
        'est1',
        'Un Estado más chico',
        'La mitad de los impuestos, la mitad de la obra pública, menos cargos y ningún subsidio.',
        W => Object.assign(W.r, { iva: 10, gan: 4, soc: 12, ret: 0, ara: 5, obp: 1600, viv: 0, car: 11, sub_luz: 0, sub_agua: 0, bol: 0 })
      ],
      [
        'est2',
        'Un Estado mínimo',
        'Un IVA de 5% y unos pocos cargos. Sin jubilación, ayudas, obra pública, salario mínimo ni emisión. La luz y el agua se venden. ¿Quién hace lo que antes hacía el Estado?',
        W => {
          Object.assign(W.r, {
            iva: 5,
            gan: 0,
            soc: 0,
            ret: 0,
            rec: 0,
            ara: 0,
            reg: 0,
            pat: 0,
            her: 0,
            jub: 0,
            auh: 0,
            seg: 0,
            obp: 0,
            viv: 0,
            car: 5,
            min: 0,
            sub_luz: 0,
            sub_agua: 0,
            sub_gas: 0,
            bol: 0,
            cie: 0,
            emi: 0,
            segu: 0,
            sob: 0
          });
          Motor.privatizaEmpresa(W, 'luz');
          Motor.privatizaEmpresa(W, 'agua');
        }
      ],
      [
        'est3',
        'Casi sin Estado',
        'Ningún impuesto y el menor número de cargos que admite el juego. El dólar flota y nadie garantiza los depósitos. El pueblo todavía no tiene jueces ni seguridad privados: eso el juego no lo muestra.',
        W => {
          Object.assign(W.r, {
            iva: 0,
            gan: 0,
            soc: 0,
            ret: 0,
            rec: 0,
            ara: 0,
            reg: 0,
            tas: 0,
            pat: 0,
            her: 0,
            jub: 0,
            auh: 0,
            seg: 0,
            obp: 0,
            viv: 0,
            car: 3,
            min: 0,
            sub_luz: 0,
            sub_agua: 0,
            sub_gas: 0,
            bol: 0,
            cie: 0,
            emi: 0,
            segu: 0,
            sob: 0,
            sac: 0,
            gar: 0,
            flo: 1
          });
          Motor.privatizaEmpresa(W, 'luz');
          Motor.privatizaEmpresa(W, 'agua');
        }
      ]
    ]
  ],
  [
    'Estado',
    [
      [
        'iva',
        'Sacar el IVA',
        'Cada negocio decide cuánto pasa a sus precios, y el Estado cobra menos. ¿Qué pesa más?',
        W => {
          W.r.iva = 0;
        }
      ],
      [
        'ajuste',
        'Achicar el Estado',
        '¿El ahorro del Gobierno vuelve como menos ventas?',
        W => Object.assign(W.r, { car: 5, jub: Math.round((W.r.jub * 0.7) / 10) * 10, auh: Math.round(W.r.auh * 0.5), obp: 200 })
      ],
      [
        'emitir',
        'Más gasto público pagado con emisión',
        '¿Por dónde aparece el límite: precios o dólares?',
        W => Object.assign(W.r, { jub: Math.min(600, W.r.jub * 2), car: 15, emi: 100, tasa: 5 }),
        1
      ],
      [
        'helic',
        'Repartir $ 5 millones a cada hogar con dinero nuevo',
        '¿Se va a precios, a deudas, a ahorro o a dólares?',
        W => Motor.pasaEnLaVida(W, 'plata', '', 5e6 / Motor.PESO)
      ],
      ['tope', 'Congelar precios mientras sube el dólar', '¿Cuánto aguantan las góndolas?', W => Object.assign(W.r, { tope: 1, cra: 8 })],
      [
        'licuar',
        'El dólar sube y las jubilaciones no',
        '¿Quién paga una devaluación que no se compensa?',
        W => Object.assign(W.r, { cra: 8, mov: 0, par: 40 })
      ]
    ]
  ],
  [
    'Dinero y bancos',
    [
      [
        'simons',
        'Banca Simons: encaje del 100%',
        'Los bancos guardan todos los depósitos y prestan solo plata propia. ¿Qué pasa con el crédito, la inversión y los precios?',
        W => {
          Motor.ponRegla(W, 'enc', 100);
        },
        1
      ],
      [
        'simcor',
        'Banca Simons con corrida',
        'La misma corrida, pero con todos los depósitos guardados. ¿Alcanza la plata para todos?',
        W => {
          Motor.ponRegla(W, 'enc', 100);
          return Motor.empiezaRumor(W, 'banco', 'bn', 20);
        },
        1
      ],
      [
        'trueque',
        'Sacar el dinero: puro trueque',
        '¿Qué se deja de producir cuando nadie puede guardar valor ni pedir prestado?',
        W => {
          W.r.tru = 1;
          W.r.clu = 1;
        }
      ],
      [
        'dosmil1',
        'Depósitos retenidos, bonos y devaluación',
        'Las medidas llegan en orden, en poco más de un mes. Al final lo comparás con lo que pasó en un caso real parecido. Conviene dejar pasar 1 año.',
        W => Motor.guion(W, 'dosmil1'),
        1
      ],
      [
        'corral',
        'Bancos que retienen, bonos y club de trueque',
        '¿Qué aparece cuando la plata está pero no se puede usar?',
        W => Object.assign(W.r, { cor: 70, bon: 50, clu: 1 })
      ],
      [
        'dolariz',
        'La gente pasa sus ahorros a dólares',
        '¿Qué les pasa a las reservas, a los bancos y al crédito?',
        W => {
          W.r.dol = 70;
        }
      ],
      [
        'colchon',
        'La gente guarda la plata en su casa',
        '¿El banco presta menos? ¿Cambia la inversión?',
        W => {
          W.r.col = 70;
        }
      ],
      ['cierre', 'Cierra el Banco Sur', '¿Hasta dónde llega el golpe?', W => Motor.sacude(W, W.a.bs.shut ? 'cierran' : 'cierras')]
    ]
  ],
  [
    'Trabajo',
    [
      [
        'albanil',
        'Llegan ocho albañiles',
        '¿Cuánto baja lo que cobra un albañil en las constructoras?',
        W => Motor.traeGenteDeOficio(W, 'Albañil', 8)
      ],
      ['faltan', 'Faltan albañiles', 'Las dos constructoras buscan seis a la vez.', W => Motor.buscanGenteDeOficio(W, 'Albañil', 6)]
    ]
  ],
  [
    'Comercio con el exterior',
    [
      [
        'abrir',
        'Importar todo un 30% más barato',
        '¿Qué ganan los hogares y qué pierde el campo?',
        W => Motor.PRODUCTOS_DEL_PUEBLO.forEach((g, i) => Motor.sancionaUnaLey(W, 'open', i, 70))
      ],
      [
        'cerrar',
        'Importar solo el 30%',
        '¿Qué falta primero?',
        W => {
          W.r.aut = 30;
        }
      ]
    ]
  ],
  [
    'Precio o cantidad',
    [
      [
        'ajp',
        'Más plata en la calle, y ajustan los precios',
        'Cada hogar recibe $ 5 millones. Si nadie puede vender más rápido, ¿a quién le alcanza?',
        W => {
          for (const [clave] of Motor.AJUSTES_POSIBLES.goods()) Motor.ponAjuste(W, clave, 100);
          for (const servicio of Motor.AJUSTES_POSIBLES.serv()) Motor.ponAjuste(W, servicio, 100);
          return Motor.pasaEnLaVida(W, 'plata', '', 5e6 / Motor.PESO);
        }
      ],
      [
        'ajq',
        'Más plata en la calle, y ajustan las cantidades',
        'La misma plata con precios quietos. ¿Dónde aparece lo que falta?',
        W => {
          for (const [clave] of Motor.AJUSTES_POSIBLES.goods()) Motor.ponAjuste(W, clave, 0);
          for (const servicio of Motor.AJUSTES_POSIBLES.serv()) Motor.ponAjuste(W, servicio, 0);
          return Motor.pasaEnLaVida(W, 'plata', '', 5e6 / Motor.PESO);
        }
      ]
    ]
  ],
  [
    'Cambios chicos',
    [
      [
        'vaca1',
        'Se muere la vaca de la familia Acosta',
        'Se quedan sin la leche de cada día y sin lo que vendían. ¿Se nota en la casa? ¿Llega a alguien más?',
        W => Motor.muereVaca(W, 'h1')
      ],
      [
        'hela1',
        'Se rompe la heladera de la familia Benítez',
        'Se echa a perder comida y hay que comprar otra. ¿De dónde sale la plata?',
        W => Motor.rompeHeladera(W, 'h2')
      ],
      [
        'enf1',
        'Raúl Benítez se enferma',
        'Un mes sin ir a trabajar y gastos de farmacia. ¿Cuánto tarda la casa en acomodarse?',
        W => Motor.pasaEnLaVida(W, 'enfermo', 'p' + W.p.find(p => p.h === 'h2' && p.n === 'Raúl').id, 1)
      ],
      [
        'iglvac',
        'La iglesia se queda sin gente',
        'Sin gente no hay donaciones, y sin donaciones no hay ayuda. ¿Quién lo siente primero?',
        W => {
          Motor.cambiaLaComunidadDe(W, 'nadie');
        }
      ]
    ]
  ],
  [
    'Barrios',
    [
      [
        'urba',
        'Urbanizar la villa',
        'Un año de obras: luz, agua, gas, cloacas, calles y escritura. ¿Qué cambia para quienes viven ahí y cuánto le cuesta al Estado?',
        W => Motor.urbaniza(W)
      ]
    ]
  ],
  [
    'Luz, agua y gas',
    [
      [
        'seco',
        'Sequía larga y embalse a la cuarta parte',
        '¿Lo paga la factura, el Estado o las reservas de dólares?',
        W => {
          W.luz.emb = 0.25;
          W.r.s_llu = 40;
          return Motor.cambiaElClima(W, 'sequia');
        }
      ],
      [
        'sinsub',
        'Tarifas al doble y sin subsidios',
        '¿Mejora la caja del Estado o cae lo que vende el resto?',
        W => {
          Object.assign(W.r, { tar_luz: 200, tar_agua: 200, sub_luz: 0, sub_agua: 0, sub_gas: 0 });
        }
      ],
      [
        'priluz',
        'Vender la represa y la potabilizadora',
        '¿Quién pone la plata cuando la tarifa no alcanza?',
        W => {
          const sinRepresa = Motor.privatizaEmpresa(W, 'luz'),
            sinPlanta = Motor.privatizaEmpresa(W, 'agua');
          return sinRepresa || sinPlanta;
        }
      ],
      [
        'gascaro',
        'El gas importado se triplica',
        '¿Cuánto llega a las casas y cuánto a los demás precios?',
        W => {
          W.r.wgn = 300;
        }
      ]
    ]
  ],
  [
    'Propiedad',
    [
      [
        'estatal',
        'Los medios de producción pasan al Estado',
        'Empresas, bancos, tierra y casas en alquiler. La casa propia, el auto y los ahorros siguen siendo privados. ¿Quién invierte ahora?',
        W => Motor.cambiaElRegimen(W, 'estado', 0)
      ],
      [
        'estatal2',
        'Lo mismo, si además se trabaja 15% menos',
        '¿Cuánto del resultado depende de este supuesto?',
        W => {
          W.r.ren_e = 85;
          return Motor.cambiaElRegimen(W, 'estado', 0);
        }
      ],
      [
        'obrera',
        'Cada empresa pasa a quienes trabajan ahí',
        'La tierra, a quien la trabaja, y la casa, a quien la habita. ¿Qué pasa con los sueldos y los despidos?',
        W => Motor.cambiaElRegimen(W, 'trab', 0)
      ],
      [
        'sinprop',
        'Nadie es dueño de nada',
        'Sin alquiler, sin compra y venta de casas ni tierras, y sin herencia.',
        W => Motor.cambiaElRegimen(W, 'nada', 0)
      ],
      [
        'exhid',
        'Expropiar Hidrocarburos sin pagar',
        '¿Cuánto tardan en volver las inversiones de las demás?',
        W => Motor.expropiaEmpresa(W, 'hidro', 'gob', 0)
      ],
      ['exhid2', 'Expropiar Hidrocarburos pagando todo', '¿De dónde sale la plata?', W => Motor.expropiaEmpresa(W, 'hidro', 'gob', 100)]
    ]
  ],
  [
    'Bolsa y ciencia',
    [
      [
        'eufo',
        'Euforia en la Bolsa',
        'Corre la voz de que todo sube. ¿Quién gana y quién queda comprado arriba?',
        W => Motor.euforia(W, 60)
      ],
      [
        'avance',
        'Máquinas que hacen más con el mismo trabajo',
        '¿Baja el precio, sube el sueldo o sobra gente?',
        W => Motor.descubreAlgo(W, 'maquina')
      ]
    ]
  ],
  [
    'Clima e inversión',
    [
      ['granizo', 'Granizo en todo el pueblo', '¿Quién estaba asegurado?', W => Motor.cambiaElClima(W, 'granizo')],
      [
        'ladrillo',
        'Los dueños prefieren casas antes que ampliar la empresa',
        '¿Qué pasa con el empleo y los alquileres?',
        W => {
          W.r.s_lad = 300;
          W.r.s_fin = 300;
        }
      ]
    ]
  ]
];
const PORQUES = {
  Sueldo: 'Es costo para quien lo paga e ingreso para el hogar, que después lo gasta.',
  'Compra en el súper': 'El hogar elige con lo que tiene en el banco y los precios que ve hoy en la góndola.',
  'Compra mayorista': 'El súper repone según lo que vendió. Lo que paga hoy define su próximo precio.',
  'Compra de cosecha': 'La distribuidora le compra al campo según los pedidos que recibe.',
  Importación: 'Lo que no se produce acá se paga en dólares: bajan las reservas.',
  'Insumos importados': 'Para producir también hacen falta cosas de afuera, que se pagan en dólares.',
  'Exportación de petróleo': 'Lo que se vende afuera trae dólares: suben las reservas.',
  'Exportación agrícola': 'Lo que se vende afuera trae dólares: suben las reservas.',
  'Nafta y gasoil': 'Lo pagan quienes tienen auto y las empresas que mueven cosas o usan máquinas.',
  Electricidad: 'La factura de la luz: un gasto fijo del hogar y un costo de cada empresa.',
  'Agua y cloacas': 'La factura del agua. Se paga lo que se usa.',
  Gas: 'Sirve para cocinar y calefaccionar. En invierno se gasta más.',
  'Subsidio a la luz': 'La parte de la factura que paga el Estado en lugar de la casa.',
  'Subsidio al agua': 'La parte de la factura que paga el Estado en lugar de la casa.',
  'Subsidio al gas': 'La parte de la factura que paga el Estado en lugar de la casa.',
  'Aporte a empresas públicas': 'Lo que cobran no alcanza para los sueldos y lo que deben: la diferencia sale de los impuestos.',
  'Importación de gas licuado': 'El pueblo no tiene gas: se trae en barco y se van dólares.',
  'Energía comprada afuera': 'La represa no alcanzó. Lo que falta se compra y se paga en dólares.',
  'Venta de energía afuera': 'Con el embalse lleno, la electricidad que sobra se vende afuera.',
  'Compra de acciones': 'Cambia de dueño una parte de la empresa. A la empresa no le entra nada.',
  'Emisión de acciones': 'La empresa junta plata para crecer a cambio de una parte de sus ganancias futuras.',
  'Venta de empresas del Estado': 'El Estado cobra una vez y deja de recibir esa ganancia.',
  'Indemnización por expropiación': 'Lo que el Estado les paga a los dueños de antes.',
  'Reparto de ganancias del Estado': 'La ganancia de las empresas públicas, en partes iguales.',
  'Aporte a la investigación': 'Una empresa paga hoy por algo que quizás se descubra, y que después van a usar todas.',
  'Equipos de investigación': 'Lo que compra el instituto en el comercio del pueblo.',
  'Equipos de laboratorio': 'Lo que el instituto trae de afuera.',
  Alquiler: 'Ingreso del dueño y gasto fijo del inquilino, que le deja menos para comer.',
  'Compras fuera del pueblo': 'Plata que sale del circuito local: no vuelve como venta del súper.',
  Jubilación: 'Transferencia: el Estado paga sin recibir un trabajo a cambio.',
  'Asignación por hijo': 'Transferencia: sostiene el consumo de los hogares con chicos.',
  'Seguro de desempleo': 'Amortigua la caída del consumo cuando alguien no tiene trabajo.',
  'Bono extraordinario': 'Transferencia por única vez.',
  IVA: 'Lo pagó el hogar dentro del precio de cada compra; el comercio lo junta y lo entrega después.',
  'Impuesto a los ingresos': 'Se cobra sobre el sueldo del mes pasado: con inflación, el Estado recibe plata que ya vale menos.',
  'Impuesto a las ganancias': 'Se cobra sobre lo que la empresa ganó el mes pasado.',
  Arancel: 'Impuesto a lo que entra. Encarece lo importado.',
  Retenciones: 'Impuesto a lo que se exporta.',
  Regalías: 'Lo que paga la petrolera por extraer un recurso que es de todos.',
  'Tasa local': 'Lo que cobra el gobierno local sobre las ventas.',
  Coparticipación: 'Parte de los impuestos que se fueron vuelve al gobierno local.',
  Dividendos: 'La ganancia que se reparte entre los dueños.',
  'Préstamo nuevo': 'Al prestar, el banco crea un depósito nuevo, y con él, dinero.',
  'Intereses de préstamos': 'El precio de haber pedido prestado.',
  'Intereses de depósitos': 'Lo que paga el banco por la plata que le dejan.',
  'Comisiones bancarias': 'Lo que cobra el banco por mantener la cuenta.',
  'Emisión para el Tesoro': 'El Central crea dinero para cubrir el déficit del gobierno.',
  'Auxilio financiero': 'Plata de afuera para cubrir el déficit del gobierno local.',
  'Intereses de la deuda': 'Lo que paga el gobierno por los bonos que tienen los bancos.',
  'Intereses de pases': 'El Central les paga a los bancos por la plata que dejan ahí, y para pagarla emite.',
  'Intereses de redescuentos': 'Lo que paga un banco por lo que le prestó el Central.',
  'Rescate bancario': 'El Central repone el patrimonio de un banco que se quedó corto.',
  'Presupuesto del Banco Central': 'El gobierno financia los sueldos del Central.',
  'Apuestas y vicios': 'Sale del ingreso antes que la comida.',
  Bebida: 'Alguien de la casa está mal y toma de más. No le pasa a todo el mundo.',
  'Plantas y macetas': 'Plantas para la casa.',
  'Compras por impulso': 'Alguien de la casa está mal y compra para no pensar.',
  Aguinaldo: 'Medio sueldo más, dos veces por año.',
  'Honorarios de directorio': 'Lo que cobra cada integrante del consejo que dirige la empresa.',
  'Remedios y cuidados': 'Un gasto que no se puede postergar.',
  'Tratamiento médico': 'Una semana de tratamiento en la clínica. Con prepaga cuesta la quinta parte.',
  'Insumos del hospital': 'El hospital atiende gratis: esto es parte de lo que le cuesta al Estado.',
  Prepaga: 'Con plan de salud se cura más rápido, pero solo lo paga quien puede.',
  'Donativo a la iglesia': 'Cada hogar da según lo que puede. No es una compra: no espera nada a cambio.',
  'Comida para donar': 'La compra quien puede y la reparte el sacerdote.',
  'Sueldo en bonos': 'Papel que emite el gobierno cuando no quiere o no puede pagar en pesos. Es una deuda que circula.',
  'Rescate de bonos': 'El gobierno cambia sus bonos por pesos.',
  'Cambio en el club de trueque': 'El trabajo de uno por el trabajo del otro, sin pesos. El monto es solo una medida.',
  'Retiro de efectivo': 'La plata sale del banco: deja de ser depósito.',
  'Depósito de efectivo': 'La plata vuelve al banco.',
  'Préstamo entre familiares': 'Sin intereses. Se devuelve cuando se puede.',
  'Préstamo entre amigos': 'Sin intereses. Si no se devuelve, se pierde la plata y la amistad.',
  'Regalo entre familiares': 'Una ayuda que no hay que devolver.',
  'Regalo entre amigos': 'Una ayuda que no hay que devolver.',
  'Devolución entre familiares': 'Baja una deuda que ningún banco registra.',
  'Devolución entre amigos': 'Baja una deuda que ningún banco registra.',
  'Sustento del sacerdote':
    'No es un sueldo: lo justo para comer y sostener la casa, y sale de las donaciones. Si no alcanzan, se arregla con menos.',
  'Ayuda de la parroquia': 'Va a los hogares que el sacerdote conoce, según lo que le falta a cada uno.',
  'Internet y teléfono': 'Sin abono no hay internet, y la computadora sirve de poco.',
  'Boletos de colectivo': 'Lo paga quien trabaja o estudia y no tiene auto.',
  'Subsidio al boleto': 'La parte del viaje que paga el Estado.',
  'Bar y salidas': 'Se paga con lo que queda después de lo necesario: es de lo primero que se recorta.',
  'Compra de granos': 'La aceitera compra lo que puede moler.',
  'Compra de hacienda': 'Los animales que se faenaron en el mes.',
  'Exportación de software': 'Programas hechos en el pueblo que se venden afuera: entran dólares sin mandar nada en camión.',
  'Exportación de granos': 'Lo que no entra en los silos se vende afuera sin procesar.',
  'Exportación de aceite': 'Grano con trabajo agregado: vale más que venderlo crudo.',
  'Exportación industrial': 'Máquinas del pueblo que se venden afuera.',
  'Obra pública': 'Trabajo para la constructora y mejores calles para todos.',
  'Mantenimiento de máquinas': 'Sin mantenimiento, las máquinas rinden cada vez menos.',
  'Compra de máquinas': 'Inversión: gasto de hoy para producir más mañana.',
  'Obras en la empresa': 'Inversión: gasto de hoy para producir más mañana.',
  'Importación de máquinas': 'Inversión que se paga en dólares.',
  'Importación de equipos': 'El local repone lo que vendió.',
  'Elementos de seguridad': 'Baja los accidentes de trabajo.',
  'Ropa, celulares y electro': 'Gasto que se puede postergar.',
  'Arreglos de la casa': 'Gasto que se puede postergar.',
  Sepelio: 'Lo paga el hogar.',
  Herencia: 'La plata pasa a los parientes. Si no hay, al Estado.',
  'Impuesto a la herencia': 'La parte de la herencia que cobra el Estado.',
  'Ayuda para mudarse': 'La familia ayuda a quien se va a vivir solo.',
  'Ahorros que traen': 'Plata que entra al pueblo con quienes llegan.',
  'Ahorros que se llevan': 'Plata que sale del pueblo con quienes se van.',
  'Indemnización por accidente': 'La paga el empleador.',
  'Entrega de computadoras': 'La compra el Estado en el comercio del pueblo.',
  'Dinero nuevo del Central': 'Plata que ayer no existía: nadie la pagó.',
  'Premio del loto': 'Plata que entra de afuera a una sola casa.',
  'Pago con tarjeta': 'El banco adelanta la plata y anota la deuda.',
  'Intereses de la tarjeta': 'Los paga quien no canceló todo el resumen.',
  'Compra de dólares para ahorrar': 'Salen reservas del Central y bajan los pesos en cuentas.',
  'Venta de dólares ahorrados': 'Vuelven dólares al Central.',
  'Recargo al dólar': 'Impuesto sobre los dólares que compra la gente.',
  Pasajes: 'Se paga al salir de viaje.',
  'Gastos de viaje': 'Consumo hecho afuera: usa dólares y no genera ventas acá.',
  Turistas: 'Gente de afuera que gasta acá: trae dólares.',
  'Aporte de los dueños': 'Los dueños ponen plata para que la empresa siga.',
  'Taller mecánico': 'Lo paga quien tiene auto.',
  'Reparación de vehículos': 'Costo de tener camiones y tractores.',
  Peluquería: 'Servicio que se recorta cuando falta plata.',
  'Limpieza y cuidados': 'Lo contratan los hogares con más margen y quienes cuidan a alguien muy mayor.',
  Limpieza: 'Servicio que compran empresas y oficinas.',
  'Honorarios contables': 'Cada empresa necesita llevar sus cuentas.',
  'Arriendo de tierras': 'Lo cobra el dueño del lote, trabaje o no la tierra.',
  'Compra de tierra': 'Cambia de dueño un lote. No se produce nada nuevo.',
  'Venta de tierra fiscal': 'El Estado vende un lote suyo.',
  'Compra de casa': 'La inmobiliaria se queda con la casa de quien se va.',
  'Inversión extranjera directa': 'Entran dólares y a cambio una parte de la empresa pasa a ser de afuera.',
  'Préstamo del organismo internacional': 'Entran dólares y nace una deuda en dólares del Estado.',
  'Devolución del préstamo internacional': 'Capital que vuelve al organismo: bajan las reservas.',
  'Intereses de la deuda externa': 'El costo en dólares de haber pedido prestado.'
};
for (const cosa of ['heladera nueva', 'computadora con internet', 'auto'])
  PORQUES['Compra de ' + cosa] = 'Compra grande: se paga con ahorros, tarjeta o préstamo.';
Object.assign(PORQUES, {
  'Regalos de Navidad': 'Es costumbre: cada casa gasta según lo que le gusta festejar y lo que tiene.',
  'Regalos de Reyes': 'Los compran las casas con chicos.',
  'Aporte al fondo común': 'Quien gana más que el promedio de la comunidad pone una parte de esa diferencia.',
  'Ayuda del fondo común': 'Va a quien gana menos que el promedio de la comunidad, según cuánto le falta para llegar.',
  'Cuota de capital': 'Se devuelve parte del préstamo: esa plata desaparece, porque había nacido con el crédito.',
  'Compra de bonos': 'El banco le presta al Estado comprando sus bonos.',
  'Crédito para vivienda': 'El banco crea la plata y la deuda queda atada a la casa.',
  'Seguros del hogar y del auto': 'Muchos pagan un poco para que, al que le pase algo, no lo pague solo.',
  'Seguros de la empresa': 'Un costo fijo a cambio de no fundirse por un accidente, un incendio o un granizo.',
  'Siniestro pagado': 'La aseguradora paga el daño con lo que juntó entre todos.',
  'Reaseguro pagado': 'La aseguradora también se asegura, afuera, por si le toca pagar todo junto.',
  'Reaseguro cobrado': 'Tras un daño grande, parte de la plata viene de afuera.',
  'Patente del auto': 'Impuesto por tener un auto.',
  'Arreglo del auto': 'Trabajo para el taller.',
  'Arreglo de la casa dañada': 'Trabajo para la constructora y venta para el corralón.',
  'Arreglos por daños': 'Gasto que no suma nada nuevo: vuelve a dejar las cosas como estaban.',
  'Venta de un auto usado': 'Cambia de dueño algo que ya existía: no se produce nada nuevo.',
  'Daños del choque': 'Sin seguro, lo paga quien chocó.',
  'Insumos del pueblo': 'Una empresa le compra a otra del pueblo lo que necesita para producir.',
  'Insumos de escuelas y oficinas': 'Útiles y muebles que se pagan en dólares.',
  'Piedra y arena para las calles': 'El Estado le compra a la cantera para mantener las calles.',
  'Exportación de piedra y arena': 'Lo que el pueblo no usa se vende afuera y trae dólares.',
  'Software y fletes': 'Servicios que las empresas contratan afuera.',
  'Servicios digitales': 'Series, música y aplicaciones: se consumen acá y se pagan en dólares.',
  'Celulares y electro': 'Gasto que se puede postergar.',
  'Ropa y cosas para la casa': 'Gasto que se puede postergar.',
  'Materiales para la casa': 'Gasto que se puede postergar.',
  'Asfalto de la calle': 'Lo pagan entre vecinos. La calle la usan también los que no pusieron.',
  'Construcción de viviendas': 'Inversión: trabajo para albañiles hoy y una casa que dura décadas.',
  'Comisión inmobiliaria': 'Lo que cobra la inmobiliaria por cada venta.',
  'Compra de hacienda afuera': 'Se repone el rodeo pagando en dólares.',
  'Venta de hacienda afuera': 'Entran dólares hoy y hay menos animales para mañana.',
  'Reparto del punto de partida': 'Pasa una sola vez, para que todas las personas arranquen con lo mismo.'
});
const PLATA_QUE_CRUZA_LA_FRONTERA = [
  ['Bienes, energía y servicios', /^Import|Export|Insumos|Compras fuera|Elementos|vicios|Turistas|digitales|Software|hacienda|easeguro/],
  ['Viajes', /Pasajes|viaje/],
  ['Sueldos', /Sueldo|Aguinaldo/],
  ['Impuestos', /IVA|Impuesto|Arancel|Reten|Regal|Tasa|Recargo|Patente/],
  ['Transferencias del Estado', /Copart|Jubil|Asign|Seguro|Bono|Presup/],
  ['Ganancias y arriendos', /Dividendos|Arriendo|directorio/],
  ['Inversión y compra de tierra', /Inversión|tierra$|Aporte/],
  ['Crédito internacional', /internacional|deuda externa/],
  ['Intereses y rescates', /Intereses de (pases|red|dep|la deuda$)|Rescate/],
  ['Loto y mudanzas', /loto|Ahorros/]
];

// ───── lo que se sugiere, en gris, adentro de la caja vacía de un experimento: ejemplos de cosas distintas, todas armables con las piezas que hay ─────
const SUGIEREL = [
  'Un pueblo donde falta mucho trabajo.',
  'Un pueblo de 500 personas que vive del campo, donde unos pocos tienen casi todo.',
  'Un pueblo de 400 personas donde no hay supermercado ni taller mecánico.',
  'Los precios suben rápido y casi no quedan dólares.',
  'Viven 300 personas, casi todas de la industria, y el Estado debe mucho.',
  'Un temporal rompió casi todo y las casas tienen pocos ahorros.'
];
const SUGIERE = [
  'El IVA baja a 10%.',
  'La inteligencia artificial llega al trabajo: en un año, con la misma gente, cada empresa produce 30% más.',
  'Un derrumbe corta la ruta y por diez días no entra mercadería de afuera.',
  'Corre el rumor de que el Banco Sur no va a poder devolver los depósitos.',
  'El salario mínimo sube a 1 millón y medio de pesos.',
  'La represa se descompone y por diez días hay luz solo cuatro horas.',
  'En un año, la mitad de la luz del pueblo sale de paneles solares.'
];
// los que hablan de un lugar que el pueblo puede no tener, con el papel de ese lugar
const SUGIERE_CON_LUGAR = [
  ['super', 'El súper pone un cartel en la puerta: 30% menos en asado por cinco días.'],
  ['colectivo', 'Durante tres días no salen los colectivos.'],
  ['super', 'Se rompe la heladera del súper: se pierde toda la carne y por cuatro días no se vende.']
];

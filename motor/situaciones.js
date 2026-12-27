/* Economía Espejo · Situaciones ya armadas para probar: qué pasa y qué le hace al pueblo. Se eligen desde un experimento o las encuentra la IA en lo que se escribió.
   Cada una: [clave, título, qué pregunta deja, qué hace]. La clave se guarda en los experimentos: no cambiarla. */
'use strict';

const SITUACIONES = [
  [
    'Punto de partida',
    [
      [
        'igual',
        'Todos arrancan con los mismos ahorros y deudas',
        '¿Cuánto tarda en volver la diferencia, si cada uno conserva su oficio, su familia y sus gustos?',
        W => reparteTodoIgual(W, 0)
      ],
      [
        'igual2',
        'Todos arrancan igual, también en casas y empresas',
        '¿Cambia más que repartir solo la plata?',
        W => reparteTodoIgual(W, 1)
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
          cambiaLaComunidadDe(W, 'todos');
          W.r.fon = 50;
        }
      ],
      [
        'nadie',
        'Nadie es solidario',
        'Sin comunidad, donaciones, regalos ni préstamos entre familiares y amigos.',
        W => {
          cambiaLaComunidadDe(W, 'nadie');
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
        W => empiezaRumor(W, 'banco', BANKS[0], 20)
      ],
      ['cordol', 'Corrida al dólar', '¿Cuánto aguantan las reservas?', W => empiezaRumor(W, 'dolar', '', 20)],
      ['panico', 'Compras de pánico', '¿Alcanza el stock del súper?', W => empiezaRumor(W, 'super', '', 25)],
      [
        'freno',
        'Todos dejan de gastar a la vez',
        'Lo que conviene a cada uno, ¿conviene al conjunto?',
        W => empiezaRumor(W, 'gasto', '', 30)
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
          for (const clave in FIESTAS) feriado(W, clave, 1);
        }
      ],
      [
        'sinfer',
        'Ningún feriado',
        'Se trabaja también en Navidad y Año Nuevo.',
        W => {
          for (const clave in W.fer) feriado(W, clave, 0);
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
          privatizaEmpresa(W, 'luz');
          privatizaEmpresa(W, 'agua');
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
          privatizaEmpresa(W, 'luz');
          privatizaEmpresa(W, 'agua');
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
        W => pasaEnLaVida(W, 'plata', '', 5e6 / PESO)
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
          ponRegla(W, 'enc', 100);
        },
        1
      ],
      [
        'simcor',
        'Banca Simons con corrida',
        'La misma corrida, pero con todos los depósitos guardados. ¿Alcanza la plata para todos?',
        W => {
          ponRegla(W, 'enc', 100);
          return empiezaRumor(W, 'banco', BANKS[0], 20);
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
        W => guion(W, 'dosmil1'),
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
      ['cierre', 'Cierra el Banco Sur', '¿Hasta dónde llega el golpe?', W => sacude(W, W.a[BANKS[1]].shut ? 'cierran' : 'cierras')]
    ]
  ],
  [
    'Trabajo',
    [
      [
        'albanil',
        'Llegan ocho albañiles',
        '¿Cuánto baja lo que cobra un albañil en las constructoras?',
        W => traeGenteDeOficio(W, 'Albañil', 8)
      ],
      ['faltan', 'Faltan albañiles', 'Las dos constructoras buscan seis a la vez.', W => buscanGenteDeOficio(W, 'Albañil', 6)]
    ]
  ],
  [
    'Comercio con el exterior',
    [
      [
        'abrir',
        'Importar todo un 30% más barato',
        '¿Qué ganan los hogares y qué pierde el campo?',
        W => PRODUCTOS_DEL_PUEBLO.forEach((g, i) => sancionaUnaLey(W, 'open', i, 70))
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
          for (const [clave] of AJUSTES_POSIBLES.goods()) ponAjuste(W, clave, 100);
          for (const servicio of AJUSTES_POSIBLES.serv()) ponAjuste(W, servicio, 100);
          return pasaEnLaVida(W, 'plata', '', 5e6 / PESO);
        }
      ],
      [
        'ajq',
        'Más plata en la calle, y ajustan las cantidades',
        'La misma plata con precios quietos. ¿Dónde aparece lo que falta?',
        W => {
          for (const [clave] of AJUSTES_POSIBLES.goods()) ponAjuste(W, clave, 0);
          for (const servicio of AJUSTES_POSIBLES.serv()) ponAjuste(W, servicio, 0);
          return pasaEnLaVida(W, 'plata', '', 5e6 / PESO);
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
        W => muereVaca(W, 'h1')
      ],
      [
        'hela1',
        'Se rompe la heladera de la familia Benítez',
        'Se echa a perder comida y hay que comprar otra. ¿De dónde sale la plata?',
        W => rompeHeladera(W, 'h2')
      ],
      [
        'enf1',
        'Raúl Benítez se enferma',
        'Un mes sin ir a trabajar y gastos de farmacia. ¿Cuánto tarda la casa en acomodarse?',
        W => pasaEnLaVida(W, 'enfermo', 'p' + W.p.find(p => p.h === 'h2' && p.n === 'Raúl').id, 1)
      ],
      [
        'iglvac',
        'La iglesia se queda sin gente',
        'Sin gente no hay donaciones, y sin donaciones no hay ayuda. ¿Quién lo siente primero?',
        W => {
          cambiaLaComunidadDe(W, 'nadie');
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
        W => urbaniza(W)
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
          const sinRepresa = privatizaEmpresa(W, 'luz'),
            sinPlanta = privatizaEmpresa(W, 'agua');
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
        W => cambiaElRegimen(W, 'estado', 0)
      ],
      [
        'estatal2',
        'Lo mismo, si además se trabaja 15% menos',
        '¿Cuánto del resultado depende de este supuesto?',
        W => {
          W.r.ren_e = 85;
          return cambiaElRegimen(W, 'estado', 0);
        }
      ],
      [
        'obrera',
        'Cada empresa pasa a quienes trabajan ahí',
        'La tierra, a quien la trabaja, y la casa, a quien la habita. ¿Qué pasa con los sueldos y los despidos?',
        W => cambiaElRegimen(W, 'trab', 0)
      ],
      [
        'sinprop',
        'Nadie es dueño de nada',
        'Sin alquiler, sin compra y venta de casas ni tierras, y sin herencia.',
        W => cambiaElRegimen(W, 'nada', 0)
      ],
      [
        'exhid',
        'Expropiar Hidrocarburos sin pagar',
        '¿Cuánto tardan en volver las inversiones de las demás?',
        W => expropiaEmpresa(W, PAPEL.combustible, 'gob', 0)
      ],
      ['exhid2', 'Expropiar Hidrocarburos pagando todo', '¿De dónde sale la plata?', W => expropiaEmpresa(W, PAPEL.combustible, 'gob', 100)]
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
        W => descubreAlgo(W, 'maquina')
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
const situacionArmada = clave => SITUACIONES.flatMap(grupo => grupo[1]).find(una => una[0] === clave);

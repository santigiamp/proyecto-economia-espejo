/* Economía Espejo · Las reglas y los supuestos que se pueden mover desde el juego, y a quién se le puede aplicar cada uno. */
'use strict';

// Palancas: id, actor, etiqueta, min, max, paso, unidad, inicial, ayuda
const LISTA_DE_PALANCAS = [
  ['iva', 'gob', 'IVA', 0, 35, 1, '%', 21, 'Se suma al precio de góndola y se cobra con un mes de rezago.'],
  ['gan', 'gob', 'Impuesto a los ingresos', 0, 45, 1, '%', 8, 'Se retiene sobre el sueldo del mes anterior.', 'hh'],
  ['soc', 'gob', 'Impuesto a las ganancias de empresas', 0, 60, 1, '%', 25, 'Sobre el resultado del mes anterior.', 'firm'],
  ['ret', 'gob', 'Retenciones a la exportación', 0, 40, 1, '%', 5, 'Baja el precio local de lo exportable, pero desalienta exportar.'],
  ['rec', 'gob', 'Recargo al dólar de las personas', 0, 150, 5, '%', 0, 'Impuesto sobre viajes, compras afuera y dólares para ahorrar.'],
  ['ara', 'gob', 'Arancel a la importación', 0, 60, 1, '%', 10, 'Encarece lo que viene de afuera.'],
  ['reg', 'gob', 'Regalías petroleras', 0, 50, 1, '%', 12, 'Sobre toda la producción de hidrocarburos.'],
  ['tas', 'gob', 'Tasa local sobre las ventas', 0, 15, 0.5, '%', 0, 'La pagan los comercios y las empresas al gobierno local.', 'firm'],
  [
    'cop',
    'gob',
    'Coparticipación',
    0,
    150,
    5,
    '%',
    60,
    'Qué parte de los impuestos que se van vuelve al gobierno local. Solo cuenta si sos gobierno provincial o municipal.'
  ],
  ['jub', 'gob', 'Jubilación', 0, 600, 10, '$', 150, 'Por jubilado y por mes, a precios iniciales.', 'hh'],
  [
    'jubi',
    'gob',
    'Edad jubilatoria',
    50,
    80,
    1,
    'años',
    65,
    'Al llegar a esa edad la persona deja su puesto, que queda vacante. Si la subís, quien ya se jubiló sigue jubilado.'
  ],
  ['auh', 'gob', 'Asignación por hijo', 0, 200, 1, '$', 47, 'Por menor de 18 y por mes, a precios iniciales.', 'hh'],
  ['seg', 'gob', 'Seguro de desempleo', 0, 500, 10, '$', 100, 'Por desocupado y por mes, a precios iniciales.', 'hh'],
  [
    'mov',
    'gob',
    'Actualización por inflación',
    0,
    100,
    5,
    '%',
    100,
    'Cuánto de la inflación se traslada a jubilaciones y asignaciones. En 0 se licúan.'
  ],
  [
    'car',
    'gob',
    'Cargos públicos',
    3,
    28,
    1,
    '',
    17,
    'Escuela, hospital, comisaría, Censo, investigación y administración. Con menos gente se aprende menos y se tarda más en sanar. Cambia de a uno por mes.'
  ],
  [
    'obp',
    'gob',
    'Obra pública',
    0,
    6000,
    100,
    '$',
    3300,
    'Cada mes salen a licitación dos obras, una grande y una chica. Las gana la constructora que pide menos; la que ya tiene trabajo pide más. Con más obra las calles mejoran y todos rinden un poco más; sin obra se deterioran.'
  ],
  [
    'viv',
    'gob',
    'Viviendas públicas por año',
    0,
    6,
    1,
    '',
    1,
    'El Estado las construye en los terrenos libres y después las alquila a mitad de precio.'
  ],
  [
    'bon',
    'gob',
    'Sueldos públicos pagados con bonos',
    0,
    100,
    5,
    '%',
    0,
    'El gobierno paga esa parte con bonos que circulan como una segunda moneda. Sirven para pagar impuestos. Los comercios los toman por menos de lo que dicen valer cuando hay muchos.'
  ],
  [
    'tar_luz',
    'gob',
    'Tarifa de la luz',
    30,
    250,
    5,
    '%',
    100,
    '100 es la del comienzo. Más baja, alivia a las casas y el Estado tiene que poner más.'
  ],
  [
    'tar_agua',
    'gob',
    'Tarifa del agua',
    30,
    250,
    5,
    '%',
    100,
    '100 es la del comienzo. No llega a cubrir todos los costos: el resto lo pone el Estado.'
  ],
  ['sub_luz', 'gob', 'Subsidio a la luz', 0, 100, 5, '%', 15, 'Parte de la factura de las casas que paga el Estado.'],
  ['sub_agua', 'gob', 'Subsidio al agua', 0, 100, 5, '%', 15, 'Parte de la factura de las casas que paga el Estado.'],
  ['sub_gas', 'gob', 'Subsidio al gas', 0, 100, 5, '%', 0, 'Parte de la factura de las casas que paga el Estado.'],
  ['bol', 'gob', 'Subsidio al boleto', 0, 100, 5, '%', 30, 'Parte del colectivo que paga el Estado en lugar del pasajero.'],
  [
    'her',
    'gob',
    'Impuesto a la herencia',
    0,
    80,
    5,
    '%',
    0,
    'Sobre la plata que deja un hogar cuando se queda sin nadie. Las acciones se heredan enteras.'
  ],
  ['pat', 'gob', 'Patente del auto', 0, 120, 2, '$', 12, 'Por auto y por mes, a precios iniciales.', 'hh'],
  [
    'sob',
    'gob',
    'Control del seguro obligatorio',
    0,
    100,
    10,
    '%',
    80,
    'Qué parte de los que tienen auto saca al menos el seguro contra terceros porque lo controlan.'
  ],
  [
    'segu',
    'gob',
    'Seguridad laboral exigida',
    0,
    100,
    5,
    '%',
    40,
    'Le cuesta plata a la empresa y baja los accidentes de trabajo.',
    'firm'
  ],
  ['min', 'gob', 'Salario mínimo', 0, 800, 4, '$', 116, 'Piso para todos los sueldos, a precios iniciales.'],
  [
    'emi',
    'gob',
    'Déficit cubierto con emisión',
    0,
    100,
    5,
    '%',
    30,
    'El resto se cubre con bonos que compran los bancos, si tienen con qué.'
  ],
  ['tope', 'gob', 'Congelar precios de góndola', 0, 1, 1, 'on', 0, 'Los precios no pueden subir. Mirá qué pasa con las góndolas.'],
  ['tasa', 'bc', 'Tasa de política monetaria', 0, 150, 1, '% anual', 12, 'Mueve plazos fijos, préstamos y el costo de la deuda.'],
  [
    'cor',
    'bc',
    'Depósitos retenidos',
    0,
    100,
    5,
    '%',
    0,
    'Los hogares no pueden tocar esa parte de sus ahorros, y las empresas, un tercio de eso. Al levantarlo se devuelve en seis meses.'
  ],
  [
    'tru',
    'bc',
    'Sin dinero: trueque',
    0,
    1,
    1,
    'on',
    0,
    'Se saca el dinero de circulación. Cada compra necesita que el otro quiera lo que uno ofrece, así que muchas no se concretan. No hay préstamos, tarjetas ni ahorro que sirva para comprar. Los montos siguen en pesos solo para poder comparar.'
  ],
  [
    'enc',
    'bc',
    'Encaje bancario',
    0,
    100,
    1,
    '%',
    10,
    'Parte de los depósitos que el banco tiene que guardar. Con 10% presta creando depósitos nuevos (reserva fraccionaria). Con 100% guarda todo, presta solo plata propia y no paga interés: es la banca Simons.',
    'bank'
  ],
  [
    'gar',
    'bc',
    'Depósitos garantizados si cierra un banco',
    0,
    20000,
    100,
    '$',
    1000,
    'Por cliente, a precios iniciales. Lo que supere ese monto queda congelado y se devuelve en 12 cuotas.'
  ],
  [
    'cup',
    'bc',
    'Dólares por adulto y por mes',
    0,
    1000,
    10,
    'US$',
    1000,
    'Tope para viajar, comprar afuera o ahorrar en dólares. En 0 está prohibido; en 1.000, en la práctica, es libre.',
    'hh'
  ],
  ['tie', 'gob', 'Prohibir vender tierra a extranjeros', 0, 1, 1, 'on', 0, 'Los lotes que ya son de afuera siguen siéndolo.'],
  [
    'cue',
    'bc',
    'Ganancias que las empresas pueden girar afuera',
    0,
    100,
    5,
    '%',
    100,
    'En 0, los dueños de afuera no se pueden llevar nada y la plata queda en la empresa.',
    'firm'
  ],
  ['aut', 'bc', 'Importaciones autorizadas', 0, 100, 5, '%', 100, 'Qué parte de lo que se quiere importar consigue dólares.'],
  [
    'cra',
    'bc',
    'Suba programada del dólar',
    0,
    20,
    0.5,
    '% por mes',
    0,
    'Con más de 0, el dólar deja de flotar y sube ese porcentaje cada mes.'
  ],
  [
    'flo',
    'bc',
    'Dólar flotante',
    0,
    1,
    1,
    'on',
    1,
    'El precio sube cuando faltan dólares y baja cuando sobran. Sin esto, el Banco Central lo deja fijo y paga con sus reservas.'
  ],
  [
    'tli',
    'bancos',
    'Límite de la tarjeta de crédito',
    0,
    6,
    0.5,
    'ingresos',
    1.5,
    'En ingresos mensuales de cada hogar. En 0 no hay tarjetas.',
    'bank'
  ],
  [
    'tta',
    'bancos',
    'Recargo de la tarjeta',
    0,
    200,
    5,
    'pts',
    40,
    'Lo que cobra por financiar el saldo, por encima de un préstamo común. Quien paga todo el resumen no paga interés.',
    'bank'
  ],
  [
    'spr',
    'bancos',
    'Margen sobre la tasa',
    0,
    60,
    1,
    'pts',
    14,
    'Diferencia entre lo que cobra el banco por prestar y la tasa del Central.',
    'bank'
  ],
  [
    'thi',
    'bancos',
    'Interés del crédito para vivienda',
    0,
    120,
    0.5,
    '% anual',
    9,
    'Si queda por debajo de lo que el banco paga por los plazos fijos, el banco deja de dar estos créditos.',
    'bank'
  ],
  ['cre', 'bancos', 'Disposición a prestar', 0, 250, 10, '%', 100, '100 es lo normal; 0 corta el crédito.', 'bank'],
  ['ms', 'super', 'Margen de góndola', 5, 100, 1, '%', 38, 'Recargo sobre el costo mayorista.'],
  [
    'fal',
    'dist',
    'Faltantes que se traen de afuera',
    0,
    100,
    5,
    '%',
    100,
    'Si lo del campo no alcanza, o cuesta mucho más que traerlo con flete, la distribuidora importa esa parte. En 0, lo que falta, falta.'
  ],
  ['md', 'dist', 'Margen mayorista', 5, 100, 1, '%', 35, 'Recargo sobre el costo de compra.'],
  [
    'cam',
    'estan',
    'Tierra dedicada a la ganadería',
    0,
    100,
    5,
    '%',
    45,
    'El resto va a granos. Más vacas son menos granos, y al revés.'
  ],
  ['pro', 'coop', 'Productividad del campo', 40, 180, 5, '%', 100, 'Cuánto rinde cada trabajador rural.'],
  ['des', 'hidro', 'Descuento al mercado interno', 0, 70, 5, '%', 0, 'Vende más barato en el pueblo que afuera.'],
  ['ext', 'hidro', 'Ritmo de extracción', 20, 200, 5, '%', 100, 'Cuánto se extrae; lo que no usa el pueblo se exporta.'],
  ['alq', 'inmo', 'Alquiler inicial', 30, 400, 5, '$', 150, 'Por casa y por mes, a precios iniciales.'],
  ['aju', 'inmo', 'Meses entre ajustes', 1, 12, 1, '', 6, 'Cada cuánto el alquiler se pone al día con la inflación.'],
  [
    'par',
    'hh',
    'Sueldos: parte de la inflación que recuperan',
    0,
    130,
    5,
    '%',
    85,
    'Es el punto de partida. Desde ahí, cada persona arregla lo suyo con quien la dirige. Por encima de 100, los sueldos le ganan a la inflación pasada.',
    'emp'
  ],
  ['mpc', 'hh', 'Propensión a consumir', 50, 110, 1, '%', 80, 'De cada $100 que entran, cuántos planea gastar.', 'hh'],
  [
    'expe',
    'hh',
    'Cómo ven el futuro',
    -100,
    100,
    5,
    '',
    0,
    'Negativo: tienen miedo, ahorran y evitan endeudarse. Positivo: confían, gastan y piden prestado.',
    'hh'
  ],
  [
    'fon',
    'igl',
    'Fondo común de la comunidad',
    0,
    100,
    5,
    '% de la diferencia',
    10,
    'Los que ganan más que el promedio de la comunidad aportan esta parte de lo que los separa del promedio. Se reparte entre los que ganan menos. Con 100, todos quedan en el promedio.'
  ],
  [
    'sol',
    'igl',
    'Donaciones a la parroquia',
    0,
    10,
    0.5,
    '% del ingreso',
    2,
    'Lo que cada hogar de la comunidad dona por mes, en plata y en comida, según lo que puede. Quien no llega a su compra dona menos, y quien no es de la comunidad pone solo un 30% de eso y nada de comida.',
    'hh'
  ],
  [
    'dol',
    'hh',
    'Parte del ahorro que pasa a dólares',
    0,
    100,
    5,
    '%',
    0,
    'Además de lo que cada uno compra por miedo a que suban los precios. Usa reservas del Banco Central y saca pesos de los bancos.',
    'hh'
  ],
  [
    'col',
    'hh',
    'Parte del ahorro que guarda en efectivo en casa',
    0,
    100,
    5,
    '%',
    0,
    'No da intereses, pero queda a salvo si cierra el banco. El banco pierde depósitos y puede prestar menos.',
    'hh'
  ],
  [
    'clu',
    'hh',
    'Club de trueque',
    0,
    1,
    1,
    'on',
    0,
    'Los fines de semana, quien está sin trabajo o no llega cambia lo que sabe hacer por lo que hace otro. Usan créditos que solo valen ahí adentro.'
  ],
  [
    'fie',
    'hh',
    'Cuánto se festejan las fiestas',
    0,
    250,
    10,
    '%',
    100,
    'Regalos, mesas, salidas y colectas de Navidad, Año Nuevo, Reyes y Pascua, y menos carne en Cuaresma. Con 100, cada casa sigue su costumbre. Con 0, son días como cualquier otro.',
    'hh'
  ],
  [
    'p_rop',
    'hh',
    'Gusto por la ropa y las cosas de la casa',
    0,
    300,
    10,
    '%',
    100,
    'Con 100, cada hogar sigue su propio gusto, que es distinto en cada uno. Lo que no se gasta acá va a la comida o al ahorro.',
    'hh'
  ],
  ['p_bar', 'hh', 'Gusto por salir', 0, 300, 10, '%', 100, 'Comer afuera y salir.', 'hh'],
  ['p_tec', 'hh', 'Gusto por la tecnología', 0, 300, 10, '%', 100, 'Celulares, computadoras y aparatos para la casa.', 'hh'],
  ['p_obr', 'hh', 'Gusto por arreglar la casa', 0, 300, 10, '%', 100, 'Le da trabajo a quienes construyen y a quienes venden materiales.', 'hh'],
  ['p_via', 'hh', 'Gusto por viajar', 0, 300, 10, '%', 100, 'Se suma a las ganas de viajar de todo el pueblo.', 'hh'],
  [
    'p_tra',
    'hh',
    'Ganas de trabajar',
    40,
    200,
    10,
    '%',
    100,
    'Con menos, piden un sueldo más alto para aceptar un empleo. Con más, aceptan uno más bajo.',
    'hh'
  ],
  [
    'mano',
    'hh',
    'Ayuda a familiares y amigos',
    0,
    100,
    5,
    '%',
    40,
    'De lo que le sobra, cuánto está dispuesto a dar a un pariente que lo necesita. A un amigo, la mitad.',
    'hh'
  ],
  [
    'vic',
    'hh',
    'Gasto en vicios',
    0,
    50,
    1,
    '%',
    0,
    'Parte del ingreso que se va en apuestas o consumos problemáticos antes de comprar comida.',
    'hh'
  ],
  [
    'cu_vec',
    'cul',
    'Dar una mano a quien no es de la familia',
    0,
    100,
    25,
    'cul',
    50,
    'Cuánto se presta y se dona fuera de la propia casa.'
  ],
  ['cu_fam', 'cul', 'La familia está primero', 0, 100, 25, 'cul', 50, 'Cuánto se estira cada uno para ayudar a un pariente.'],
  [
    'cu_per',
    'cul',
    'Perdonar a quien no puede pagar',
    0,
    100,
    25,
    'cul',
    50,
    'Con más, se perdonan préstamos entre vecinos cuando el otro no llega, y la amistad sigue. Los bancos no entran acá.'
  ],
  [
    'cu_pal',
    'cul',
    'Cumplir lo que se promete',
    0,
    100,
    25,
    'cul',
    50,
    'Con cuántas ganas se devuelve lo prestado. También pesa cuando cada persona decide si cumple una ley.'
  ],
  ['cu_aho', 'cul', 'Guardar para mañana', 0, 100, 25, 'cul', 50, 'Con más, muchos cuidan más la plata. Con menos, se gasta lo que entra.'],
  [
    'cu_ten',
    'cul',
    'Tener más cosas es progresar',
    0,
    100,
    25,
    'cul',
    50,
    'Con más, se gasta más en ropa y tecnología, y duele más cuando entra menos plata.'
  ],
  [
    'cu_tra',
    'cul',
    'Vivir para trabajar',
    0,
    100,
    25,
    'cul',
    50,
    'Con más, se rinde un poco más en el trabajo, pero cansa, y perderlo pega más fuerte.'
  ],
  ['cu_dom', 'cul', 'El domingo es para los suyos', 0, 100, 25, 'cul', 50, 'Con más, a la gente se le pasa antes un mal momento.'],
  ['sac', 'gob', 'Aguinaldo', 0, 1, 1, 'on', 1, 'Medio sueldo más en junio y en diciembre.'],
  [
    'lic',
    'gob',
    'Sueldo durante una licencia',
    0,
    100,
    5,
    '%',
    75,
    'Lo que cobra quien está enfermo o cuidando a un recién nacido. Lo paga el empleador.',
    'emp'
  ],
  [
    'lle',
    'hh',
    'Familias que quieren venir a vivir',
    0,
    24,
    1,
    'por año',
    3,
    'Llegan si hay una casa vacía. Con mucho desempleo vienen menos.'
  ],
  [
    'ida',
    'hh',
    'Se van del pueblo si no consiguen trabajo',
    0,
    100,
    5,
    '%',
    15,
    'Probabilidad por mes de irse después de medio año buscando.'
  ],
  [
    'env',
    'hh',
    'Velocidad del envejecimiento',
    0,
    20,
    1,
    'x',
    1,
    'Cuántos años cumple la gente por cada año del pueblo. Con 10 ves pasar una generación en pocos años.'
  ],
  [
    'pla',
    'emps',
    'Puestos que suma o recorta',
    -8,
    8,
    1,
    '',
    0,
    'Decisión de la empresa, aparte de lo que le pida el trabajo del mes. Si suma, sale a buscar gente; si recorta, despide.',
    'emp'
  ],
  [
    'div',
    'emps',
    'Ganancia que se reparte a los dueños',
    0,
    100,
    5,
    '%',
    60,
    'De la plata que sobra, cuánto se llevan los dueños. Lo demás queda para invertir.',
    'firm'
  ],
  [
    'dir',
    'emps',
    'Honorarios de cada director',
    0,
    1500,
    10,
    '$',
    120,
    'Lo que cobra por mes cada integrante del directorio, a precios iniciales. Nunca más de un cuarto de la ganancia.',
    'firm'
  ],
  [
    's_mem',
    'sup',
    'Peso de la última compra en la inflación que cada uno espera',
    5,
    100,
    5,
    '%',
    20,
    'Alto: la gente cambia de idea con cada compra. Bajo: tarda en creer que los precios cambiaron.'
  ],
  [
    's_cha',
    'sup',
    'Cuánto pesa lo que cuenta un vecino',
    0,
    50,
    1,
    '%',
    12,
    'En cada compra charla con un vecino al azar y acerca su expectativa a la de él.'
  ],
  [
    's_aho',
    'sup',
    'Cuánto responde el ahorro a la tasa',
    0,
    12,
    0.5,
    '',
    2,
    'Con 0, a nadie le importa el interés para decidir cuánto gastar. Este número y el siguiente deciden si subir la tasa frena los precios.'
  ],
  ['s_crd', 'sup', 'Cuánto responde el crédito a la tasa', 0, 30, 1, '', 9, 'Con 0, se pide y se presta lo mismo a cualquier tasa.'],
  [
    's_rem',
    'sup',
    'Rapidez para remarcar precios',
    5,
    100,
    5,
    '%',
    40,
    'Qué parte del aumento de costos pasa al precio en cada remarcación semanal.'
  ],
  ['s_aum', 'sup', 'Uso de la capacidad con el que una empresa contrata', 60, 150, 1, '%', 102, 'Tiene que superarlo dos meses seguidos.'],
  [
    's_des',
    'sup',
    'Uso de la capacidad con el que una empresa despide',
    0,
    95,
    1,
    '%',
    58,
    'Tiene que estar por debajo tres meses seguidos.'
  ],
  [
    's_sal',
    'sup',
    'Cuánto se mueve un sueldo por falta o sobra de gente',
    0,
    20,
    0.5,
    '%',
    2,
    'Quien no consigue gente sube la oferta ese porcentaje cada mes. Quien recibe muchos currículums afloja. Con 0, los sueldos no reaccionan.'
  ],
  [
    's_res',
    'sup',
    'Cuánto baja lo que pide quien busca trabajo',
    0,
    25,
    1,
    '% por mes',
    4,
    'Empieza pidiendo casi lo que ganaba y va aceptando menos, hasta el salario mínimo o el seguro de desempleo.'
  ],
  [
    's_mov',
    'sup',
    'Mejora que hace falta para cambiar de empleo',
    0,
    100,
    1,
    '%',
    12,
    'Quien ya trabaja se va si le ofrecen por lo menos eso más. Su puesto queda vacante y la cadena sigue.'
  ],
  [
    's_ent',
    'sup',
    'Cuántos se enteran de una búsqueda',
    0,
    100,
    5,
    '%',
    70,
    'De cada 100 personas sin trabajo. Entre quienes tienen empleo se entera un tercio de eso. Nadie ve todas las ofertas.'
  ],
  [
    's_ret',
    'sup',
    'Cuánto retiene el ganadero cuando sube la carne',
    0,
    100,
    5,
    '%',
    40,
    'Si el precio viene subiendo, guarda animales para vender más caro o para criar: hoy hay menos carne, dentro de unos años más.'
  ],
  [
    's_apr',
    'sup',
    'Lo que suma aprender con computadora e internet',
    0,
    300,
    10,
    '%',
    100,
    'Con 0, tener computadora no cambia lo que se aprende.'
  ],
  [
    's_com',
    'sup',
    'Ventaja de la computadora para conseguir empleo',
    0,
    60,
    1,
    'pts',
    16,
    'Se suma al puntaje de cada candidato. Lo que sabe pesa hasta 60 y el azar hasta 22.'
  ],
  ['s_aut', 'sup', 'Ventaja del auto para empleos lejanos', 0, 60, 1, 'pts', 14, 'Campo, pozo, puerto y fábrica.'],
  ['s_hel', 'sup', 'Comida que ahorra una heladera nueva', 0, 30, 1, '%', 7, 'La misma compra rinde más porque se tira menos.'],
  [
    's_tru',
    'sup',
    'En el trueque, facilidad para encontrar con quién cambiar',
    5,
    100,
    5,
    '%',
    50,
    'Con 100, cada uno encuentra siempre a alguien que quiere justo lo que ofrece. Quien conoce a más gente la tiene más fácil.'
  ],
  [
    's_con',
    'sup',
    'Enterarse de un puesto por un conocido',
    0,
    100,
    5,
    '%',
    90,
    'Quien tiene un familiar o un amigo trabajando en el lugar se entera casi siempre. El resto depende de la suerte.'
  ],
  [
    's_trt',
    'sup',
    'Enfermedades que requieren tratamiento',
    0,
    100,
    5,
    '%',
    30,
    'El resto se cura con reposo y remedios. El tratamiento se hace en el hospital o en la clínica.'
  ],
  [
    's_red',
    'sup',
    'Cuánto frena a las empresas quedarse sin luz o agua',
    0,
    200,
    10,
    '%',
    100,
    'Con 100, una empresa sin luz todo el mes produce 60% menos.'
  ],
  ['s_llu', 'sup', 'Lluvia que llega al embalse', 30, 200, 5, '%', 100, 'La represa depende de la lluvia río arriba.'],
  [
    's_enf',
    'sup',
    'Frecuencia de enfermedades',
    0,
    500,
    10,
    '%',
    100,
    '100 es cerca de 6 casos por año cada 100 personas, más en mayores de 60 y en quien no completa la canasta.'
  ],
  [
    'tar',
    'aseg',
    'Precio de los seguros',
    50,
    250,
    5,
    '%',
    100,
    'Sobre la tarifa que calcula la aseguradora según los siniestros que viene pagando.'
  ],
  [
    'rea',
    'aseg',
    'Reaseguro en el exterior',
    0,
    90,
    5,
    '%',
    30,
    'Manda afuera esa parte de lo que cobra, y de afuera le devuelven esa parte de cada siniestro.'
  ],
  [
    'cli',
    'sup',
    'Inclemencias al azar',
    0,
    12,
    1,
    'por año',
    0,
    'Granizo, helada, inundación o tormenta que caen solas cada tanto. En 0 el clima es estable y solo cae lo que mandes vos.'
  ],
  ['s_cho', 'sup', 'Frecuencia de choques', 0, 500, 10, '%', 100, '100 es un choque cada seis años por auto.'],
  ['s_rob', 'sup', 'Frecuencia de robos de autos', 0, 500, 10, '%', 100, 'Sube si faltan policías en la comisaría.'],
  ['s_sin', 'sup', 'Incendios y roturas', 0, 500, 10, '%', 100, 'Percances en casas y empresas.'],
  [
    's_cgo',
    'sup',
    'Contagio entre la gente',
    0,
    300,
    10,
    '%',
    100,
    'Cuánto pesa ver lo que hacen familiares, amigos y compañeros en una corrida o en otro comportamiento masivo.'
  ],
  [
    's_caj',
    'sup',
    'Billetes que guarda cada banco',
    2,
    100,
    1,
    '%',
    18,
    'Sobre los depósitos. El resto está prestado o en el Banco Central, y tarda en convertirse en billetes: por eso ningún banco puede devolver todo junto.'
  ],
  ['s_acc', 'sup', 'Frecuencia de accidentes de trabajo', 0, 500, 10, '%', 100, '100 es entre 1 y 2 por año en todo el pueblo.'],
  ['s_mor', 'sup', 'Mortalidad', 0, 500, 10, '%', 100, '100 es cerca de 0,2% por año a los 40, 3% a los 70 y 12% a los 85.'],
  ['s_nac', 'sup', 'Natalidad', 0, 500, 10, '%', 100, '100 es 10% por año por pareja de 20 a 41 años con menos de tres hijos.'],
  [
    's_ins',
    'sup',
    'Cuánto dependen las empresas de lo que viene de afuera',
    0,
    100,
    5,
    '%',
    100,
    'Si no consiguen dólares para insumos y mercadería, en unos meses producen y venden menos. En 0 se arreglan sin eso.'
  ],
  [
    's_ofi',
    'sup',
    'Cuánto cuesta cambiar de oficio',
    0,
    100,
    5,
    '%',
    40,
    'Con 100, nadie se presenta a un trabajo que no sea de su oficio. Con 0, el oficio no importa.'
  ],
  [
    'cie',
    'gob',
    'Plata para investigar',
    0,
    3000,
    50,
    '$',
    400,
    'Equipos y materiales del instituto, por mes. Los sueldos van aparte, con los cargos públicos.'
  ],
  [
    's_ava',
    'sup',
    'Cuánto rinde cada avance científico',
    0,
    300,
    10,
    '%',
    100,
    'Con 0, se descubren cosas pero nada cambia en el trabajo.'
  ],
  [
    's_dif',
    'sup',
    'Rapidez con que un avance llega a todos',
    10,
    300,
    10,
    '%',
    100,
    'Al 100%, tarda cerca de un año en usarse en todo el pueblo.'
  ],
  [
    'gan_e',
    'gob',
    'Ganancia de las empresas del Estado que se reparte',
    0,
    100,
    5,
    '%',
    100,
    'En partes iguales entre todos los habitantes. Con 0, se la guarda el Estado. No cuenta la represa ni la potabilizadora mientras sean las únicas públicas.'
  ],
  [
    'ren_e',
    'sup',
    'Rendimiento del trabajo en lo que es del Estado',
    40,
    130,
    5,
    '%',
    100,
    'Con 100, la gente trabaja igual sin importar de quién es la empresa. No hay un número cierto: probá con otros.'
  ],
  [
    'ren_t',
    'sup',
    'Rendimiento del trabajo donde los dueños son quienes trabajan',
    40,
    130,
    5,
    '%',
    100,
    'Con 100, trabajan igual que con un dueño particular.'
  ],
  [
    's_exp',
    'sup',
    'Miedo a que expropien',
    0,
    200,
    10,
    '%',
    100,
    'Después de una expropiación sin pago completo, las empresas privadas invierten menos y de afuera entra menos plata. Se va pasando con los meses.'
  ],
  [
    's_mom',
    'sup',
    'Comprar acciones porque vienen subiendo',
    0,
    300,
    10,
    '%',
    100,
    'Con 0, cada uno mira solo lo que la empresa tiene y gana.'
  ],
  [
    's_ina',
    'sup',
    'Cuánto entran y salen los inactivos',
    0,
    300,
    10,
    '%',
    100,
    'Quien no trabaja ni busca sale a buscar si en su casa no alcanza o si falta gente. Quien busca mucho sin suerte se desanima.'
  ],
  [
    's_fre',
    'sup',
    'Cuánto pesa el fondo común al aceptar un empleo',
    0,
    100,
    5,
    '%',
    50,
    'Con 0, recibir ayuda no cambia el sueldo que alguien acepta. Con más, puede esperar uno mejor.'
  ],
  [
    's_lad',
    'sup',
    'Preferencia de los dueños por los ladrillos',
    0,
    300,
    10,
    '%',
    100,
    'Con 100 comparan lo que rinde una casa alquilada con lo que rinde ampliar la empresa. Con más, se inclinan por construir.'
  ],
  [
    's_fin',
    'sup',
    'Ganas de tener casa de fin de semana',
    0,
    300,
    10,
    '%',
    100,
    'Solo la encargan los hogares que ahorraron mucho más de lo que cuesta.'
  ],
  [
    's_imp',
    'sup',
    'Cuánto importa el precio para elegir lo importado',
    0,
    20,
    1,
    '',
    6,
    'A igual precio se compra mitad y mitad. Con 6, si lo de afuera cuesta 20% menos se lleva casi el 80%. Con 0, siempre la mitad.'
  ],
  [
    's_dol',
    'sup',
    'Cuánto responde la compra de dólares',
    0,
    12,
    0.5,
    '',
    3,
    'Se compara lo que rinde un plazo fijo con lo que se espera que suban los precios o el dólar. Con 0, nadie ahorra en dólares.'
  ],
  ['s_via', 'sup', 'Ganas de viajar en vacaciones', 0, 300, 10, '%', 100, 'Solo viaja quien puede pagarlo.'],
  [
    's_est',
    'sup',
    'Fuerza de las estaciones',
    0,
    250,
    10,
    '%',
    100,
    'Verduras y frutas de temporada, gas en invierno y gripe. Con 0, todos los meses son iguales.'
  ],
  [
    'ied',
    'ext',
    'Inversión extranjera que llega',
    0,
    500,
    10,
    '%',
    100,
    'Con 100 llega una cada dos años, más o menos. Buscan empresas que ganan y vienen menos si no pueden girar ganancias.'
  ],
  ['f_tas', 'ext', 'Interés del organismo de crédito', 0, 20, 0.5, '% anual', 6, 'En dólares, sobre lo que debe el Estado.'],
  ['f_pla', 'ext', 'Plazo del crédito internacional', 18, 240, 6, 'meses', 60, 'Incluye un año de gracia en que solo se pagan intereses.'],
  [
    'f_met',
    'ext',
    'Meta fiscal que exige el organismo',
    -20,
    10,
    0.5,
    '% del producto',
    -1,
    'Si el resultado promedio de tres meses queda por debajo, no manda la cuota que sigue.'
  ],
  [
    'tur',
    'ext',
    'Turistas que llegan',
    0,
    500,
    10,
    '%',
    100,
    'Más en verano y en vacaciones de invierno, y cuando el pueblo está barato en dólares.'
  ],
  ['wgn', 'ext', 'Precio internacional del gas', 30, 400, 5, '%', 100, 'Todo el gas llega en barco y se paga en dólares.'],
  ['wex', 'ext', 'Precio internacional del petróleo', 20, 250, 5, '%', 100, '100 es el precio inicial.'],
  ['wal', 'ext', 'Precio internacional de alimentos', 40, 250, 5, '%', 100, '100 es el precio inicial.']
].map(([id, area, titulo, min, max, paso, unidad, def, ayuda, alcance]) => ({
  id,
  a: area,
  l: titulo,
  min,
  max,
  st: paso,
  u: unidad,
  def,
  h: ayuda,
  sc: alcance
}));
// a quién se le puede aplicar una regla distinta
const ALCANCES = {
  hh: HOGARES_INICIALES, // las casas del pueblo del comienzo; para saber si algo es una casa de este lugar, usar `esDe`
  bank: BANKS,
  firm: EMPRESAS,
  emp: [...EMPRESAS, 'gob', ...BANKS]
};
const GRUPOS = {
  inquilinos: ['Hogares que alquilan', (W, casa) => !!W.a[casa].alq],
  duenos: ['Hogares dueños de empresas', (W, casa) => [...firmas(W), ...BANKS].some(f => W.own[f][casa] > 0.2)],
  country: ['Hogares del country', (W, casa) => W.a[casa].niv === 'country'],
  villa: ['Hogares de la villa', (W, casa) => W.a[casa].niv === 'villa'],
  rurales: ['Hogares del campo', (W, casa) => W.a[casa].niv === 'campo'],
  mayores: ['Hogares con jubilados', (W, casa) => deCasa(W, casa).some(p => p.t === 'jubilado')],
  hijos: ['Hogares con menores', (W, casa) => deCasa(W, casa).some(p => p.t === 'menor')],
  desoc: ['Hogares con desocupados', (W, casa) => deCasa(W, casa).some(p => p.t === 'activo' && !p.job)]
};
// valor de una regla para un actor: primero la suya, después la de su grupo, después la general
function reglaPara(W, id, agente) {
  if (agente === FIJA && (id === 'vic' || id === 'sol')) return id === 'vic' ? 0 : Math.max(2, W.r.sol);
  const propias = W.ov[id];
  if (!propias || !agente) return W.r[id];
  if (propias[agente] !== undefined) return propias[agente];
  if (W.a[agente].k === 'hogar')
    for (const grupo in GRUPOS) if (propias[grupo] !== undefined && GRUPOS[grupo][1](W, agente)) return propias[grupo];
  return W.r[id];
}
function ponRegla(W, id, valor, agente) {
  if (!agente) {
    W.r[id] = valor;
    return;
  }
  if (valor === null) {
    if (W.ov[id]) {
      delete W.ov[id][agente];
      if (!Object.keys(W.ov[id]).length) delete W.ov[id];
    }
    return;
  }
  (W.ov[id] = W.ov[id] || {})[agente] = valor;
}
// Qué gobierno manejás: define qué se decide y se cobra adentro del pueblo y qué viene de afuera.
// [nombre, qué manejás, qué viene de afuera, reglas que se deciden afuera, cómo se llama el afuera]
const FRONTERAS = {
  pais: [
    'Nacional',
    'Manejás todo: impuestos, jubilaciones, tasa, dólar y emisión. El pueblo es como un país chiquito.',
    'Afuera está solo el resto del mundo: exportaciones, importaciones y ganancias.',
    [],
    'Resto del mundo'
  ],
  provincia: [
    'Provincial',
    'Manejás los sueldos públicos, la tasa local y las regalías del petróleo. No podés emitir.',
    'La Nación cobra los impuestos grandes, paga las jubilaciones y te devuelve una parte. El Banco Central también queda afuera.',
    [
      'iva',
      'gan',
      'soc',
      'ret',
      'ara',
      'jub',
      'jubi',
      'auh',
      'seg',
      'mov',
      'min',
      'tasa',
      'enc',
      'cra',
      'flo',
      'cup',
      'cue',
      'aut',
      'rec',
      'gar',
      'sac',
      'tie'
    ],
    'Nación y resto del mundo'
  ],
  municipio: [
    'Municipal',
    'Manejás los sueldos públicos y la tasa local. No podés emitir ni cobrar regalías.',
    'La Nación y la provincia cobran casi todo y te giran una parte. El Banco Central también queda afuera.',
    [
      'iva',
      'gan',
      'soc',
      'ret',
      'ara',
      'jub',
      'jubi',
      'auh',
      'seg',
      'mov',
      'min',
      'tasa',
      'enc',
      'cra',
      'flo',
      'cup',
      'cue',
      'aut',
      'rec',
      'gar',
      'sac',
      'tie',
      'reg'
    ],
    'Nación, provincia y mundo'
  ]
};

// ───────── números fijos ─────────
// Los que no son una regla del pueblo pero igual deciden resultados. El motor los lee de acá y el juego los muestra en «Supuestos y fuentes». Todos son elegidos, no medidos, salvo donde se aclara.
const esDe = (alcance, id) => (alcance === 'hh' ? /^h\d+$/.test(id) : !!ALCANCES[alcance] && ALCANCES[alcance].includes(id)),
  deSc = (W, alcance) => (alcance === 'hh' ? hogares(W) : ALCANCES[alcance]); // si algo es de ese grupo, y quiénes son en este pueblo
const FIJOS = [
  // tema, [clave, valor, nombre, cómo se lee, por qué o qué hace]
  [
    'Precios y dólar',
    [
      [
        'cAli',
        0.76,
        'Peso de alimentos y artículos del hogar en el índice de precios',
        '76%',
        'Sigue la canasta del juego, no una oficial.'
      ],
      ['cNaf', 0.03, 'Peso de la nafta en el índice', '3%', ''],
      ['cSer', 0.09, 'Peso de los servicios en el índice', '9%', ''],
      ['cAlq', 0.12, 'Peso del alquiler en el índice', '12%', ''],
      [
        'dFlo',
        0.3,
        'Cuánto se mueve el dólar flotante',
        '23% si quedan la mitad de los dólares',
        'Se compara con los que había cuando empezó a flotar. Sube y baja con la misma fuerza, y nunca más de 2% en un día.'
      ],
      [
        'dMem',
        60,
        'Qué dólares se miran',
        'los de los últimos 60 días',
        'Un barco que sale o una cosecha que entra no mueven el precio de un día para el otro.'
      ],
      [
        'dPis',
        0.12,
        'Cuándo se devalúa con dólar fijo',
        '12% de las reservas iniciales',
        'Por debajo de eso el Central ya no puede sostener el precio.'
      ],
      ['dSal', 1.35, 'Cuánto salta esa devaluación', '35%', '']
    ]
  ],
  [
    'Empresas y bancos',
    [
      [
        'cub',
        0.75,
        'Trabajo que cubren los compañeros cuando alguien falta',
        '75%',
        'Vale para enfermedad, licencia y vacaciones, hasta la mitad del trabajo de quienes quedan.'
      ],
      [
        'tBaj',
        0.55,
        'Qué parte de una baja del IVA pasa una empresa a sus precios',
        'cerca de la mitad',
        'Más si vende poco, menos si anda corta de plata, y algo de azar. El resto se lo queda como ganancia.'
      ],
      ['tSub', 0.95, 'Y de una suba', '95%', 'Los aumentos se trasladan más rápido que las bajas.'],
      ['tCom', 0.015, 'Lo que la competencia le va sacando a ese margen', '1,5% por semana', ''],
      [
        'capSup',
        4900,
        'Ventas que puede atender cada trabajador del súper',
        '$ 17 millones por mes',
        'Si se pasa, contrata; si sobra gente, despide.'
      ],
      ['capDis', 5600, 'Lo mismo en la distribuidora', '$ 20 millones por mes', ''],
      ['desM', 0.99, 'Desgaste de las máquinas sin mantenimiento', '1% por mes', 'Con mantenimiento, 0,1%.'],
      ['desC', 0.007, 'Desgaste que anotan los libros', '0,7% por mes', 'Es contable: no mueve plata.'],
      ['bCap', 0.16, 'Capital que guarda un banco por cada peso prestado', '16%', 'Lo que supera ese colchón se reparte entre los dueños.'],
      ['bDep', 0.03, 'Y por cada peso depositado', '3%', ''],
      [
        'ied',
        0.042,
        'Chance de que llegue una inversión de afuera',
        '4,2% por mes',
        'Baja con el riesgo del país y con las trabas para girar ganancias.'
      ]
    ]
  ],
  [
    'Personas',
    [
      [
        'mBas',
        0.00006,
        'Riesgo de morir: punto de partida',
        '0,006% por mes',
        'Se multiplica por la edad, la enfermedad y la calidad del hospital.'
      ],
      [
        'mEda',
        0.089,
        'Cuánto sube ese riesgo con la edad',
        'se duplica cada 8 años',
        'Es la forma que tiene la mortalidad humana desde los 30 años.'
      ],
      [
        'enf',
        0.005,
        'Chance de enfermarse',
        '0,5% por mes',
        'Más alta en mayores de 60, sin comida suficiente o con agua de mala calidad.'
      ],
      [
        'mie',
        0.998,
        'Cuánto tarda en irse la desconfianza',
        'baja a la mitad en 11 meses',
        'Después de una corrida, una retención de depósitos o el cierre de un banco.'
      ]
    ]
  ],
  [
    'Luz, agua y gas',
    [
      [
        'emb',
        5200,
        'Lo que entra en el embalse',
        '5.200 unidades',
        'En la misma medida que el consumo: lleno alcanza para casi tres meses sin lluvia.'
      ],
      ['llu', 2300, 'Agua que trae un mes promedio', '2.300 unidades', 'Cambia con la época del año, el azar y la sequía.'],
      ['eLuz', -0.2, 'Cuánto baja el consumo de luz y agua si sube la tarifa', '2% por cada 10%', ''],
      ['eGas', -0.4, 'Y el de gas', '4% por cada 10%', ''],
      [
        'pcs',
        0.6,
        'Casas que quieren tener computadora',
        '6 de cada 10',
        'Con el celular ya alcanza para tener internet. Es un supuesto: siempre son las mismas casas.'
      ],
      [
        'mesa',
        2,
        'Hasta cuánto puede llevar una casa del súper',
        'el doble de su canasta',
        'A una casa con mucha plata no le entra más comida. Es un supuesto: cambia mucho de una familia a otra.'
      ],
      [
        'otr',
        0.6,
        'De lo que ya no entra en la mesa, cuánto se va en otras compras',
        '60%',
        'En las cosas que más le gustan a cada casa. El resto queda guardado. Con IA, cada persona decide cuánto gasta y en qué.'
      ]
    ]
  ],
  [
    'Barrios',
    [
      ['vGar', 1.4, 'Lo que cuesta el gas en garrafa, contra el de red', '40% más', 'Lo compra quien no tiene conexión, sin subsidio.'],
      ['vGas', 0.6, 'Gas que usa una casa sin conexión', '60% de una igual con red', ''],
      [
        'vAgu',
        0.5,
        'Agua que usa quien la busca en una canilla pública',
        'la mitad',
        'La paga el Gobierno. La luz de la villa es una conexión sin medidor: la usa todo el barrio y la empresa no la cobra.'
      ],
      ['vClo', 1.3, 'Cuánto más se enferma quien no tiene cloacas ni agua en la casa', '30% más', ''],
      [
        'vCar',
        110,
        'Lo que se saca por mes juntando cartón y chatarra',
        '$ 385 mil',
        'Lo hace cualquier adulto sin empleo cuando en su casa queda menos de un mes de gastos. Lo compra la metalúrgica.'
      ],
      ['vExp', 70, 'Expensas del country, por casa', '$ 245 mil por mes', 'Pagan jardinería, limpieza y la entrada.'],
      [
        'vUrb',
        0.25,
        'Lo que cuesta urbanizar, por casa',
        'un cuarto de una casa nueva',
        'Doce meses de obra en la villa; cuatro en un barrio nuevo.'
      ],
      [
        'vAsf',
        1,
        'Lo que cuesta asfaltar la calle de un barrio',
        'lo mismo que una casa nueva',
        'Dos meses de obra. Con calle de tierra, las casas valen 8% menos.'
      ]
    ]
  ],
  [
    'Estado',
    [
      [
        'inf',
        0.0015,
        'Cuánto mejoran o empeoran las calles con la obra pública',
        '0,15% por mes',
        'Si se duplica la obra pública inicial mejoran eso; si no se hace nada, empeoran lo mismo.'
      ]
    ]
  ]
];
const FIJO = Object.fromEntries(FIJOS.flatMap(g => g[1]).map(f => [f[0], f[1]]));

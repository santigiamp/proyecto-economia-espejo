# Hacia dónde va

Acá están las ideas y el porqué. El orden en que se hacen, de qué depende cada una y cómo se sabe que está lista está en [PLAN.md](PLAN.md).

Que lo que pasa en el pueblo salga de lo que decide cada uno desde su lugar: con la plata y las cosas que tiene, lo que sabe, lo que recuerda y a quién escucha. No de una fórmula que ya trae el resultado.

## El rumbo principal: un mundo material donde la IA encarna a cada persona
Más que un juego con reglas, una simulación. El motor pone el mundo: la plata, las cosas y de quién son, el tiempo, las distancias, el clima, lo que se rompe, las leyes. Adentro de eso, cada persona es una IA que encarna una personalidad y se las arregla como puede y como quiere, con sus contradicciones. El juego es la forma de mirarlo y de tocarlo.

De ahí salen tres reglas para lo nuevo:
- **Lo material tiene que estar completo y ser parejo para todos.** Lo que alguien no tiene, no lo puede usar; lo que no vio ni le contaron, no lo sabe; donde no llega, no está.
- **Se cuenta el hecho, no la conducta.** Quien juega escribe con sus palabras qué pasa, y la IA lo arma con las piezas del motor (`agentes/probar.js`, `motor/hecho.js`). La primera prueba fue un cartel de descuento en la puerta del súper: está escrito que el cartel existe, a qué precio y quién lo vio. Que alguien cambie su día, lleve de más o se lo cuente a otro no está escrito en ningún lado.
- **Si para que pase algo hay que escribir qué hace la gente, falta una pieza del mundo**, no una regla de conducta.

**Las piezas que faltan las suma quien quiera.** La idea es que el proyecto sea público y gratuito. Cuando alguien pide algo que ninguna combinación de piezas puede hacer, el juego lo dice: ese aviso marca qué falta. Otra persona interesada la puede programar, con su propia IA y su propio consumo. Una pieza nueva tiene que ser general (sirve para muchos casos, no para uno), respetar que la plata no aparece ni desaparece y traer su prueba en `pruebas/`. La [guía para colaborar](CONTRIBUTING.md) muestra una pieza de punta a punta. La licencia es MIT: lo que alguien suma queda con esa misma licencia.

## Se juega con IA
El juego se piensa para jugarse siempre conectado a una IA. El mundo es acotado (un pueblo, con sus cosas, su plata y sus reglas), pero lo que se puede hacer adentro queda abierto: no se programa cada acción posible. Lo nuevo se diseña para que lo decida un agente, no para que lo resuelva una regla escrita.

Hoy el juego también anda sin conexión, con las reglas de siempre. Eso queda como respaldo y para comparar, no como la forma de jugarlo.

## Qué se programa y qué no
El juego nace para funcionar con IA. No se programa cada situación que podría pasar: se programan las piezas con las que se arma cualquiera.

- **Se programa lo que nadie puede elegir.** Las pantallas y el motor: la plata que tiene que cerrar, lo material (dónde está cada cosa, de quién es, cuánto queda), el tiempo y cómo se aplica una regla.
- **Se programa un juego chico de acciones básicas.** Comprar, vender, contratar, despedir, prestar, dar, prometer, prohibir, cobrar, cambiar un precio. Cada una dice qué hace falta para hacerla y qué deja.
- **No se programan las situaciones.** Qué hace cada persona, y a qué combinación de acciones equivale algo nuevo («una feria los sábados», «un bono atado a la cosecha»), lo resuelve la IA. El motor revisa que se pueda y hace las cuentas.
- **Cuándo se programa algo más.** Solo si aparece algo que ninguna combinación puede expresar. Entonces falta una pieza general, y se agrega esa pieza, no el caso.

**Se juega hablando.** Un chat como puerta de entrada al juego: se le escribe con palabras propias («frená las obras y mostrame quién se quedó sin trabajo») y la IA lo resuelve con las acciones del motor como herramientas, igual que con un servidor MCP. Sin lista de órdenes preestablecidas. Sirve para preguntar, cambiar, comparar y pedir que se muestre algo en el mapa. El motor revisa que se pueda y hace las cuentas; si algo no se puede, el juego lo dice. Los números de la respuesta salen del motor, nunca de la IA. Lo que ya existe y sirve de base: «Hablarle» en cada ficha, las leyes escritas a mano y las acciones de `ordenes.js`. Falta describir todas las acciones y consultas en un solo lugar, para que las usen tanto el chat como los botones.

Para saber si la división está bien puesta: se escriben veinte situaciones que nadie previó y se cuenta cuántas se arman con lo que hay.

## Conducta emergente: la dirección
Que nadie tenga que programar de antemano lo que la gente hace. Si alguien cae en el delito, que no exista una rutina «robar un auto», sino que esa persona decida tomar algo que no es suyo y el pueblo cargue con lo que sigue.

- **Acciones básicas en vez de conductas.** Ir, tomar, dar, usar, decir, prometer, romper, trabajar, juntarse. Robar es tomar algo ajeno; estafar es prometer y no cumplir; hacer huelga es no ir, varios y de acuerdo. El agente las combina como quiera.
- **El motor resuelve, no juzga.** Para cada acción mira lo material: dónde está cada uno, si la cosa está ahí, de quién es, si se puede. Y anota el hecho: quién fue, a quién le tocó y quién lo vio.
- **Las consecuencias las ponen los otros.** Quien se entera (el dueño, un testigo, la familia, el Estado) decide desde su propia ficha: denunciar, callar, perdonar, vengarse, cerrar con llave.

Hoy falta: cada agente elige dentro de una lista de decisiones. En orden, lo que hay que hacer es:
1. Que cada cosa que importa tenga dueño y lugar (autos, plata en casa, mercadería, llaves). Una parte ya está.
2. Un registro de hechos con testigos, y que lo que cada uno sabe salga solo de ahí y de lo que le cuentan.
3. Las acciones básicas, con lo que hace falta para cada una y lo que deja.
4. Que un agente pueda encadenar varias, y otros contestarle.
5. Alguien que haga cumplir las leyes: denuncia, policía, juez.

**Casos de prueba.** Sirven para saber si la base alcanza: si para uno de estos hay que escribir una rutina especial, falta una pieza general.
- *Un robo.* Alguien toma un auto ajeno: qué hacen el dueño, quien lo vio, la familia y el Estado.
- *Una sociedad con vínculos muy sueltos.* La cultura deja de dar por buena la fidelidad y muchos adultos cambian seguido de pareja. Las piezas son atraerse, vincularse, prometer, romper, enterarse, embarazos y contagios. Se mira qué pasa con las parejas, la crianza, los gastos, la salud y la confianza entre vecinos, contra la copia sin el cambio. Solo entre personajes adultos y sin escenas explícitas: se cuenta el vínculo y lo que deja. El resultado no se escribe de antemano.

**En qué dirección se prueba.** Toda prueba arranca de uno de estos lados y se sigue hasta los otros:
- *Del conjunto a la persona:* una ley, un cambio cultural, una crisis, y qué hace cada uno con eso.
- *De la persona al conjunto:* alguien cambia, y hasta dónde llega.
- *Entre personas:* lo que se cuentan, se prestan, se copian o se pelean, y qué se arma de ahí.

No se pueden ver todas las emergencias posibles. Sí se puede repetir la misma prueba muchas veces con distinta suerte y separar lo que aparece casi siempre de lo que fue casualidad.

Lo más pesado es el punto 3, resolver cualquier combinación sin que se rompan las cuentas. Lo más caro son las consultas a la IA: por eso se le pregunta solo a quien le pasó algo.

## Qué queda fijo
- **Lo material.** La plata no aparece ni desaparece, no se vende lo que no hay, cada lugar produce hasta donde le dan la gente y las máquinas, nadie está en dos lados a la vez.
- **Lo que no se elige.** El clima, las enfermedades, los accidentes, la edad.
- **Las reglas de juego.** Las leyes, los contratos y las deudas, hasta que alguien con poder para eso los cambie. Cumplirlas o no es decisión de cada uno.

## Qué conductas siguen con reglas escritas
De las que más mueven al pueblo a las que menos, según lo que hace cada una en el motor. El orden es una estimación, todavía no se midió.

| Conducta | Cómo se decide hoy | Qué puede decidir ya el agente | Dónde está |
|---|---|---|---|
| Cuánto gasta cada casa | Una parte de lo que entra, corregida por la tasa y el ánimo, **o el criterio propio de esa casa** | Fijar su criterio: qué parte gasta, cuánto guarda de reserva y en qué | `presupuestoDeCasa`, `criterio.js` |
| Cuándo una empresa toma o despide | Si trabaja cerca del tope dos meses, busca; si le sobra lugar tres meses, despide, **o el criterio propio de esa empresa** | Fijar su criterio, sumar o recortar puestos y despedir a alguien en particular | `mes.js`, `criterio.js` |
| A qué precio vende cada uno | Sigue sus costos y cuánto se vende | Subir o bajar sus precios, en el porcentaje que diga | `empresas.js` |
| Qué hace una empresa con lo que gana | Invierte si está cerca del tope; si no, reparte | Qué parte reparte | `reuneAlDirectorio` |
| Sueldos | Se arreglan entre dos, según el carácter y el momento de la empresa | Pedir, dar o negar un aumento | `trato` |
| En qué ahorra cada casa | Compara el banco con lo que espera que suban los precios o el dólar | Cuánto va a dólares o a efectivo | `eligeDondeAhorrar` |
| Pedir y dar crédito | Por ingreso, tasa y ánimo | El banco, cuánto presta y a qué margen; la casa, cancelar deuda | `dia.js`, `pagos.js` |
| Buscar o cambiar de trabajo | Compara sueldos entre lo que se entera | Elegir adónde quiere ir | `mercadoLaboral` |
| Comprar una casa, un auto, construir | Cuando la plata alcanza | Ponérselo como proyecto (auto) | `mercadoDeViviendas`, `compraGrandeDelMes` |
| Ayudar, donar, acercarse a la parroquia | Por vínculos y por lo que sobra | Cuánto ayuda y cuánto dona | `vinculos.js`, `fe.js` |
| Cuánto festeja cada casa | Una costumbre, igual para todas | Festejar más, menos o nada | `fiestas.js` |
| Abrir un barrio, asfaltar entre vecinos | Si rinde, si alcanza y según el carácter | Nada | `barrio.js` |
| Tener hijos, mudarse, irse, viajar | Por azar, según edad, plata y ánimo | Ponérselo como proyecto | `crecer.js`, `viajes.js` |
| Sumarse a una corrida | Si ve que otros corren | Nada | `multitudes.js` |

El Gobierno solo hace lo que le pide quien juega. En un experimento, quien dirige el Banco Central decide sobre el dólar y las reservas.

## Cómo pasarlas sin gastar de más
Consultar a cada agente todos los días sería carísimo. Por eso, cuando se le pregunta, cada uno no contesta un número suelto sino **su criterio**, por ejemplo «si me sobra más de un sueldo, guardo la mitad» o «tomo a alguien solo si llevo tres meses sin dar abasto». El motor cumple ese criterio, que es de cada uno, hasta que le pase algo que lo haga pensar de nuevo: perder el trabajo, un salto de precios, un hijo, algo que le contaron. Se pregunta solo a quienes les pasó algo.

Ya está hecho para el gasto de las casas y para cuándo una empresa toma gente. En el experimento de un año ya no hay fechas fijas: cada uno decide cuando le pasa algo, y si no le pasa nada no se le pregunta. Después siguen los precios, el ahorro y los varios mundos, que hoy corren sin agentes. Cada paso se prueba al lado de la regla vieja, con la misma semilla, para ver qué cambia. Sin una IA conectada, el juego sigue con las reglas de siempre.

## Para más adelante
- **Una sociedad más generosa o más individualista.** Que ser generoso, servicial o humilde sea un rasgo de cada persona, que se vive desde el lugar de cada una (con sus empleados, con el vecino, con el tiempo propio cuando no hay plata). Se podría mover ese rasgo en todo el pueblo y compararlo con la copia sin el cambio, en el conjunto y persona por persona. El juego muestra qué pasó; no decide de antemano que dar sale bien.
- **La noche: boliche, bar, cine y recitales.** Negocios de verdad, con dueño, empleados y temporada alta y baja, que quiebran si nadie va. Cada persona decide si sale, cuánto gasta y cuánto toma, según su edad, sus ganas, sus tentaciones, sus creencias y con quién se junta. Salir cada tanto no pesa igual que salir todos los fines de semana: se nota en la plata, el descanso, el trabajo y la familia. El juego muestra qué pasó, sin juzgarlo.
- **La idea de progreso y el trabajo que agota.** Empresarios con distintos valores: algunos pagan tarde, tienen gente en negro o la hacen trabajar de más. Y una cultura que mide la vida por lo que se produce y se tiene. Eso repercute en la salud, el descanso, el ánimo y la familia de cada trabajador, así que puede haber un pueblo próspero en plata con gente agotada. Se muestra con hechos (horas, enfermedades, renuncias, tiempo en casa) y con lo que cada uno dice de su propia vida, sin puntaje de bienestar.
- **El punto de partida cultural.** Arrancar con el territorio vacío y una iglesia, dicho abiertamente como la raíz cultural desde la que empieza el juego. Una sociedad sin esos valores no se inventa de cero: se saca o se afloja de a uno (el perdón, el domingo, la ayuda a quien no es de la familia) y se mira qué cambia contra la copia.
- **Cambios culturales que llegan de afuera.** Una institución, una costumbre o una religión nueva que viene del exterior: quién la trae, quién se suma, quién la rechaza y qué cambia contra la copia donde no llegó.
- **Más puntos de partida.** Ya se puede elegir con qué problema arranca el pueblo (`motor/partida.js`). Falta: un pueblo chico que recién empieza, uno donde casi nadie tiene nada, y contar con palabras propias qué pasó antes para que la IA lo arme. La regla sigue igual: cada condición sale de algo que pasó, y los hechos se cuentan sin clasificar a nadie.
- **Modelar otros lugares con el mismo motor.** Un pueblo con otra producción, otro tamaño, o un asentamiento de cien familias sobre tierra del Estado, donde uno es cartonero y otra cose en su casa. La idea es no empezar de cero cada vez.
  - *Sirve tal cual:* las cuentas de la plata (`cuentas.js`, `Motor.revisaLasCuentas`), el almanaque, las leyes, cada persona con su ficha y su rutina, los agentes de IA, la copia sin el cambio, los varios mundos, los gráficos y el 3D como forma de dibujar.
  - *Es de este pueblo:* quiénes viven, sus oficios, las empresas y qué produce cada una, los precios, el mapa y los edificios.
  - *Ya se separó:* las leyes y los hechos (`motor/piezas/`, una por archivo), la población (`motor/poblacion.js`), las cosas que lleva la gente (`motor/cosas.js`) y todo lo que habla con la IA (`agentes/`).
  - *Hoy está mezclado:* el motor ya no nombra a ningún lugar de este pueblo (eran 847 menciones; `node pruebas/lugar.js` lo vigila): pregunta por 25 papeles, y quién cumple cada uno está en `datos.js`. Pero todavía da por hecho que todos los papeles están cubiertos y por un solo lugar, y la cadena de quién le compra a quién es la de este pueblo. La iglesia y las redes de luz, agua y gas quedan como parte del motor.
  - *Cómo separarlo:* una ficha del lugar, que diga quiénes viven, qué hay, qué se hace y con qué, y dónde queda cada cosa. En vez de «la fábrica compra máquinas», un oficio o una empresa con lo que usa, lo que deja y a quién le vende. Los tres moldes de `CIUDAD.md` (punto 8) son el comienzo.
  - *Los gobiernos de afuera:* las reglas de un municipio, una provincia o un país le llegan al lugar por capas, cada una con lo que puede decidir, lo que cobra y lo que manda.
  - *Lo que un asentamiento necesita y hoy falta:* trabajo por cuenta propia y sin registrar, cobrar por día, casas sin título, servicios enganchados o compartidos, y ayuda entre vecinos con un comedor.
  - *La prueba:* armar un segundo lugar bien distinto solo con su ficha. Lo que haya que tocar en el motor es lo que falta separar.
- **Auditoría para economistas.** La primera versión está en [MOTOR.md](MOTOR.md). Cuando el repositorio sea público, una parte pensada para que economistas de verdad revisen cómo se calcula todo: cada fórmula en palabras y en símbolos, de dónde sale cada número (con fuente o marcado como estimado), qué se supone y qué queda afuera, y cómo repetir cada prueba con la misma semilla. Que se pueda seguir un peso de punta a punta, ver qué decidió una regla y qué decidió la IA, y mover un supuesto para ver cuánto depende de él el resultado. Que quien encuentre un error sepa dónde anotarlo. **A dónde apunta:** usarlo algún día como espejo de una economía con datos reales; antes hay que comprobar que reproduce algo que ya pasó. Parte de la base existe: `Motor.revisaLasCuentas`, el panel de supuestos y fuentes, y los libros de cada empresa.
- **Armar la sociedad antes de empezar.** Cuánta gente, de qué vive el lugar y qué tan parejo arranca ya se cuentan con palabras. Falta: desde qué punto de partida (territorio vacío o pueblo andando), qué instituciones, qué valores compartidos y qué tan parejo arranca cada uno. La base ya existe: el generador de personas (`Ficha.puebla`), la cultura compartida (palancas `cu_`) y las leyes. Falta que el mapa y las empresas se armen a la medida de esa gente.
- **Quién tiene la fuerza: ejército regular o vecinos armados.** Quién puede tener armas, quién las guarda y quién convoca es una ley; si la gente las ve como un deber, un peligro o una costumbre es cultura. Se compara el mismo pueblo con ejército regular y con una milicia de vecinos organizada por barrios, donde la última palabra queda en ellos: qué hace cada uno ante un robo, una pelea o un abuso de poder. Necesita antes el registro de hechos con testigos.
- **Quién gobierna y desde dónde.** Un gobierno mundial que decide desde afuera, contra uno propio; una dictadura o un régimen totalitario, contra una república. Qué cambia es quién puede dictar reglas, quién las puede frenar y qué le pasa a quien no cumple.
- **Precios puestos por el Estado.** Primero algunos, después todos. Contra la copia con precios libres se mira qué falta, qué sobra y si aparecen colas, trueque o mercado paralelo.
- **Planificación completa.** El Estado decide qué se produce, cuánto y cómo se reparte. Decide con la información que le llega, que puede venir tarde, incompleta o mal contada, y cada uno decide si cumple.

- **Reglas del antiguo Israel.** Perdón de deudas cada tantos años, devolución de la tierra, descanso, y lo que se deja en el campo para el que no tiene.
- **Doctrina social de la Iglesia, topes a la acumulación e impuesto a la riqueza.** Una parte ya se puede probar con las leyes de hoy.
- **Otras instituciones.** Monarquía, partido único, partidos y asociaciones civiles.
- **Sindicato, huelga y convenio.** Hoy cada sueldo se arregla entre dos.
- **Distintos grados de Estado, hasta casi ninguno.** Faltan árbitros, seguros y vigilancia por abono (`CIUDAD.md`, punto 10).
- **Ideas, arte y costumbres** que cambian la conducta sin ser una compra.
- **Cosas nuevas escritas con palabras.** Una ficha dice qué es, de quién, dónde está, cuánto cuesta y qué permite, entre unos pocos efectos generales: herir, amenazar, romper, abrir, trasladar, proteger. El motor conoce los efectos, no cada objeto.
  - *También se dibujan solas.* La IA escribe la forma como una receta de piezas, y el juego la arma en 3D mientras se juega. Hoy los muebles sin modelo propio ya se arman con piezas simples.
  - *Un cambio cultural no pone objetos.* Si una costumbre lleva a que la gente se arme, se ve armado solo a quien decidió tener un arma, la consiguió y la pagó.
  - *La IA devuelve datos, nunca código que se ejecute.* La receta tiene límites de tamaño y de cantidad de piezas, y el juego la comprueba antes de dibujarla. En un proyecto público es una condición, no un detalle.
  - *Lo difícil son los movimientos.* Un objeto quieto o en la mano se puede generar. Para los gestos hacen falta unos pocos movimientos generales, animados antes: sostener, señalar, golpear, dar.
  - *Por qué no un modelo que invente la imagen cuadro por cuadro.* Lo que se ve tiene que coincidir con las cuentas, y una imagen inventada no tiene dueño, precio ni memoria.
  - *Pruebas:* un puesto de flores en la plaza; después, armas, sin escribir nada especial para ninguno.
- **Abrir el repositorio** y, más lejos, una ciudad real con datos reales. La licencia ya está elegida (MIT) y se revisó que en el historial no haya claves ni datos personales. Que cada uno conecte la IA que quiera ya está hecho ([CONECTAR.md](CONECTAR.md)); con una cuenta real se probó un solo proveedor.
- **Que el pueblo crezca solo.** Hoy la gente que se suma ya llega con su casa, en manzanas que se generan desde el centro hacia afuera. Falta que eso pase jugando: que tener un hijo, irse de la casa de los padres, alquilar, comprar o construir lo decida cada familia, y que elija en qué lote. El motor pone solo lo material: qué lotes hay, cuánto cuesta y cuánto tarda una casa, quién la hace y qué pide el banco. Si la tierra vale más cerca de la plaza, el centro y la periferia salen solos, sin una regla que los escriba. Vale igual en tiempo real y en un experimento. El límite es el tiempo: para verlo entero hay que poder correr varios años. Por eso van las dos cosas, en este orden: primero familias que llegan de afuera porque hay trabajo o vivienda, que se ve en meses; y los nacimientos y los hijos que se van de casa, cuando el juego pueda correr varias generaciones.
- **Lugares de trabajo que crecen con la gente.** Hecho (`motor/locales.js`): con más gente se abren lugares en las esquinas de las manzanas nuevas. Bares, peluquerías, talleres, tiendas y farmacias son negocios aparte, con dueño, caja, precio y libros propios; almacenes, consultorios, estudios y casas de electrodomésticos son locales de la empresa del centro; escuelas, salitas y comisarías son del Estado. Se puede entrar a cada uno, y con la partida en marcha una casa abre o cierra un negocio. Falta: que el almacén, el consultorio y la casa de electrodomésticos también sean negocios aparte (el almacén necesita su propia góndola, el consultorio sus turnos y la de electrodomésticos su importación); que abrir y cerrar lo decida cada dueño con IA (hoy hay una regla de respaldo, `buscaLocal`, y la acción en «Qué hacer»); que la escuela y la salita de barrio tengan edificio propio y no el de un local; que la industria y el campo sumen plantas y no solo tamaño (`talla`). Crecer no es copiar y pegar casas.
- **Una cadena de piezas, de la persona a la transacción.** Que armar un pueblo sea una serie de pasos separados, cada uno con lo que recibe y lo que entrega: la persona (única, con su historia y su carácter), su ocupación y su proyecto, su familia y sus relaciones, su casa, su trabajo, y recién ahí sus cuentas en el motor. Hoy `Ficha` hace a la persona y `poblacion.js` le da casa, trabajo y cuentas todo junto: falta partirlo para que cada paso se pueda cambiar sin tocar los demás.
- **Una conversación antes del experimento.** El punto de partida ya se cuenta con palabras. La idea es que, antes de empezar, el juego pregunte lo que le falta saber para prepararse según lo que la persona quiere probar: qué población tiene en mente, en qué condiciones materiales vive, si hay desempleo o pleno empleo, cómo está la balanza comercial, el dólar y las divisas, qué lugares hay y cuáles faltan. Sin ser exhaustivo: cada uno contesta hasta donde quiere y el resto lo completa la IA. Lo que no cambia: las cuentas las cierra el motor, nada sale de la nada, y un problema no se pone como número sino como algo que pasó antes (`previa`). Puede haber escasez: un servicio que nadie da en el pueblo no se consigue. Se apoya en lo que ya está: las seis condiciones (`CONDS`), la ficha del lugar (gente, de qué vive, qué tan parejo) y los lugares que faltan (`sin`).
- **Ciudades grandes.** El trazado ya sale de reglas y se agranda sumando calles. El motor hace las cuentas persona por persona, así que el tiempo crece con la gente. Para cincuenta mil habitantes hace falta dibujar solo lo que está cerca; para más de un millón, simular una muestra en la que cada persona representa a muchas, como hacen los modelos de microsimulación, y que la IA encarne a algunas de cada tipo. No está hecho.
- **Detalles de movimiento por pulir.** Un auto que muy de vez en cuando espera un minuto en una esquina, quien tarda en pasar entre dos estacionados, los cruces apretados a la salida de misa y una prueba en un celular de verdad.

**En qué orden:** las diez etapas de [PLAN.md](PLAN.md).

Estas son pruebas que se quieren hacer, no pedidos de programación. El resultado no se escribe de antemano: tiene que salir de lo que decida cada uno frente a esas reglas.

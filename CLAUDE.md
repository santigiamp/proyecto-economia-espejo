# Economía Espejo

Subtítulo: «El juego de la micro y la macro». En inglés, The Mirror Economy Game.

Juego gráfico en 3D que modela la economía de un pueblo. Es tres cosas a la vez: un juego, una emulación lo más fiel posible con gente libre de decidir, y una propuesta a futuro para probar decisiones antes de tomarlas. Hoy no predice.

## Cómo hablar y escribir
- Con el usuario, siempre en español rioplatense, también en los avances. En el juego, español claro, sin jerga.
- El juego se llama «Economía Espejo» y el subtítulo va literal. El botón dice «Play» y «Pausar».

## Rumbo
**Ahora se trabaja solo en el mínimo de `docs/PLAN.md`:** cambiás una regla y ves qué hace cada persona, al lado del mismo pueblo sin ese cambio. Una idea nueva que no ayude a eso se anota en `docs/RUMBO.md` y no se programa todavía, salvo que el usuario lo pida.

Las conductas pasan de a una de reglas escritas a decisiones de cada agente, con lo que tiene y lo que sabe. Queda fijo lo material, lo que no se elige y las reglas de juego. La lista y el orden están en `docs/RUMBO.md`: no sumar conductas fijas nuevas si puede decidirlas alguien. El juego se piensa para jugarse siempre con IA; las reglas sin conexión son el respaldo.

## Reglas del juego
- **Neutral.** Sin bienestar, caritas ni juicios. No se mide pobreza ni se pone una línea. El Censo cuenta y registra, no clasifica.
- **Nada inventado.** Todo texto sobre un cambio sale de comparar el pueblo con su copia sin el cambio. Lo que en otras copias no se repite se dice como casualidad.
- **Lo que se ve coincide con lo que pasa.** Gente, stock, gráficos y fichas leen el mismo motor. Con quién movió plata cada uno está en «Relaciones», sin arcos sobre el mapa.
- **Acciones propias de cada uno.** Expropia el Estado, no la empresa. El resumen de una ficha no tiene acciones: van en «Qué hacer». El menú del clic derecho usa los mismos grupos, nombres y orden.
- **Pantalla despejada.** Sin carteles sobre el mapa ni avisos de cada pago. Poco scroll, pocos deslizadores.
- **Lo que cuentan se ve.** Los ratos en la casa salen de los gustos y de lo que cada uno dijo que hace (`motor/ratos.js`): guitarra, tejido, música, baile, plantas. Una planta se compra y se paga. Los ratos fuera de la casa todavía no están.
- **En un experimento no se ve correr el tiempo.** El mapa se oscurece y se aclara con el resultado (`oscurece` en `app.js`).
- **Tiempo.** Un solo ritmo, lento, con día y noche. Para apurar, solo un mes o un año. La gente camina despacio.
- **Gráficos hacia adelante.** Empiezan cuando se empieza a jugar o el día del cambio, con hoy en el medio. La secuencia completa se ve al terminar un experimento.
- **Relaciones.** La ficha dice qué es cada uno para el otro (familia, amistad, trabajo). No explica a quién le pide ayuda: eso solo pasa.
- **Jefes y empleados.** Quien dirige sale de `Motor.jefe` y a quién responde cada persona, de `Motor.jefeDe`. No hay sindicato: el sueldo se arregla entre dos (`trato`, cada seis meses, sobre la base de la regla `par`), y quien dirige puede cambiar un sueldo, despedir o poner a alguien a cargo (`sobreGente`). Quien es de la familia dueña no tiene jefe.
- **Ficha.** «Hablarle» es para pedir con palabras y dice quién contesta. «Cómo decide» separa lo que decide el lugar de lo que le pone el Estado.
- **Un solo pueblo en modo libre.** Existe solo el presente: nada de «el que siguió sin el cambio» (`elOtro` en `app.js`). La comparación es de los experimentos.
- **Física.** Nadie atraviesa paredes ni muebles; los autos no se enciman ni tocan a la gente, y estacionan sobre el asfalto, contra el cordón.
- **Sociedad hipotética.** El pueblo no está en ningún país. No nombrar países, provincias ni ciudades reales en textos, comentarios, README ni commits. Solo quedan los enlaces a las fuentes.
- **Terreno llano.** Precios en pesos, con fuente o marcados como estimados.
- **La iglesia arranca siempre con doce fieles**, en cualquier población nueva (`Ficha.doce`, `doceJustos`). Después el número cambia solo.
- **El comienzo.** Al empezar de cero no hay pueblo: están el territorio, la iglesia, los doce fieles y el sacerdote, de rodillas en adoración, las 24 horas. Se puede entrar a mirar. Mientras tanto la economía no corre. Con «Comenzar» aparece el pueblo (`ui.ini`, `alInicio`, `comienza` en `app.js`; `Pueblo.solo` en el mapa). Las partidas guardadas siguen donde estaban.
- El sacerdote no cobra sueldo: vive de donaciones, con lo mínimo. El personaje del autor tiene rasgos fijos que no se pueden cambiar (están en el código). Los guiños no se explican en ningún cartel.
- Siempre nacional: no hay selector de municipio o provincia.
- **Fiesta y feriado son cosas distintas.** La fiesta es una costumbre que cada casa decide; el feriado, una norma del Gobierno. Misa: domingos y fiestas a las 11, prioridad máxima para los fieles.
- **Todo lo que existe tiene un origen.** Alguien lo encargó, alguien lo pagó y alguien lo hizo, o vino de afuera y se pagó en dólares. No aparecen casas, calles ni terrenos solos.
- Quien juega puede darle una orden a cualquiera (`ordenes.js`), pero la orden respeta las leyes, la plata y las reglas del banco como todo lo demás.
- La computadora manda. El celular se mantiene si no limita.

## Agentes de IA
- **Tres capas que no se mezclan.** La ficha de cada persona (`p.fi`, se edita en «Cómo es»), la cultura compartida (palancas `cu_*`, donde 50 es como hoy, y el texto libre `W.culx`, en el panel «Cultura») y las leyes. Una ley no puede tocar la cultura, y la cultura no obliga ni multa.
- **Cada uno en su papel.** `Ficha.papel` le da a la IA de dónde viene la persona, sus gustos, lo que piensa, lo que quisiera, sus contradicciones y cómo está hoy. Nadie es del todo racional. Lo que otro piensa o siente se sabe solo si lo contó en el juego. Con «De a una» (`ui.cada === 1`) cada persona va en una consulta aparte con un modelo liviano, de a ocho por vez; con «En grupos», unas treinta comparten el texto. Si se llega al límite de la cuenta, no se insiste. A quien la IA se saltea, `piensan` le vuelve a preguntar una vez; si igual falta, el juego dice quién.
- La IA propone y el motor dispone: Claude devuelve reglas y pasa a decisiones lo que dijo cada uno, `revisa`, `decide` y `decidenP` dejan pasar solo lo que existe, y el texto que explica una ley lo arma `leeRegla`, no la IA.
- Cada persona contesta por sí misma, con su ficha (no cambia sola, la puede cambiar quien juega), su casa, lo que recuerda y lo que escuchó de su gente. No recibe números del pueblo entero. Ante una ley, cada casa y cada lugar lee cuánto le cobra o le da a ella (`Motor.leLlega`, `leyA` en `ia.js`), con la misma cuenta que después hace el motor; cumplen o no desde los 13 años. Es libre de no cumplir y de decir que no. Cada casa lee también cuánto gasta hoy (`gastaTxt`), y cada negocio, lo que su dueño sabría antes de tocar un precio (`negocioTxt`): de quién es, si alguien compite, cuánto le cuesta cada 1% y cuánto le deja el IVA que todavía no pasó. Quien dirige decide cuánto de un cambio del IVA pasa a sus precios (`a.tx`, `tocaIVA`, `pasoIVA`). En un experimento con IA lo deciden el mismo día del cambio (`primeros`, `avisaIVA`), y si no lo toca, el precio queda quieto (`esperan`, `a.tp`); la regla de `traslado` vale solo sin IA y en `X.solo`. Cada casa lee cómo están los precios donde compra contra la copia sin el cambio (`compraTxt`, `comoEstan`) y decide: comprar más o menos ahí (`a.va`, `va`), reclamarle al dueño (`a.qj`), que lo lee la próxima vez (`hizoL`), o nada. Quien dijo que algo lo ve más adelante vuelve a ser consultado ese día (`x.vol`, motivo `cita`). De lo anterior cada uno lee lo que hizo, no sus frases: si las lee, las repite. Lo que le pasó a cada uno se nombra sin decir si fue para bien o para mal: eso lo dicen las cifras de su renglón, que son las de hoy. **La pregunta no sugiere nada.** Una ley se cuenta tal cual, y a cada uno se le dice solo su situación, en cifras. Contesta lo que quiere, con sus palabras (`dice`): no se le muestra qué sabe hacer el juego, qué opciones tiene, qué pensar primero ni que puede no cumplir. **Pasarlo al juego es otra consulta** (`pedidoPasaP`, `pedidoPasaL`, `pedidoPasaO`): ahí va la lista de lo que el motor sabe hacer, se pone solo lo que la persona dijo que hace, y lo que no se puede queda en `no` y se muestra igual (`noSabe`). Quien no dijo que no cumple la ley, la cumple. Ahí la IA copia primero en `dijo` cada cosa que alguien dijo que hace; si no cierra con lo que quedó puesto (`floja`), se revisa una vez. Una conducta nueva del motor se agrega en la segunda consulta, nunca en la primera.
- Lo que hace una casa sale de lo que quieren quienes viven ahí. Un proyecto de vida se cumple solo si el motor puede: hay vacante, alcanza la plata.
- En un experimento con «Cada persona, con IA» (`correrIA`, `decidenExp`), cada uno decide cuando le pasa algo (`atentos`, `Motor.lePaso`), no en fechas fijas: se mira una vez por semana contra la copia sin el cambio, se juntan los que tienen algo que pensar y se les pregunta solo a ellos. Cada casa ve cómo le cambió la plata contra la copia sin el cambio. El Gobierno y el Banco Central no deciden, y nadie puede mover la palanca que se está probando. `X.solo` es la copia con el cambio y sin decisiones: separa una cosa de la otra. Se guarda con la partida, así el informe vuelve igual al recargar.
- Se pregunta solo ante un clic, nunca en bucle. Todo lo que escribe la IA entra como texto escapado (`esc`).
- Sin conexión con Claude, el juego anda igual con sus reglas de siempre.

## Cómo está hecho
Página estática, sin compilación. La única dependencia es Three.js, que se baja de internet. Son scripts clásicos que **comparten el ámbito global**: un nombre repetido entre dos archivos rompe todo. El orden está en `index.html`. En la raíz quedan solo `index.html`, `README.md` y este archivo: lo demás va en su carpeta, y un archivo nuevo también. Los textos de abajo nombran cada archivo sin la carpeta. Los `Worker` se piden desde la raíz (`pantalla/futuros.js`), pero lo que carga `futuros.js` y el `import` del 3D en `app.js` salen de su propia carpeta (`../motor/`, `../tres/`).

| Archivo | Qué hace |
|---|---|
| `motor/` | La economía. `datos.js` (quiénes y precios), `cuentas.js` (cada pago pasa por `pay`), `dia.js` y `mes.js` (el paso del tiempo), `leyes.js`, `libre.js` (leyes escritas a mano, carácter, decisiones y proyectos de cada persona), `criterio.js` (criterio propio de gasto y de tomar gente), `ratos.js` (lo que hace cada uno en su casa y las plantas), `ficha.js` (genera cada persona, su ficha, su ánimo pasajero y la cultura), `ordenes.js` (lo que pide quien juega), `fiestas.js` (calendario), `barrio.js` (terrenos, calle y casas para los hijos), `comunidad.js`, `golpes.js` (lo que exporta `Motor`) |
| `pueblo/pueblo.js` | El mapa sin dibujo: dónde está cada lugar, las calles, quién va adónde y por dónde. Expone `Pueblo` |
| `pueblo/figuras.js` | Qué aspecto tiene cada persona (`aspecto`) |
| `pueblo/interior.js` | Casas y edificios por dentro: la planta, por dónde camina cada uno y qué hace. Expone `Interior` |
| `pueblo/edificios.js` | Planta y muebles de cada edificio. Expone `Edificios` |
| `pantalla/textos.js`, `pantalla/acciones.js` | Textos, experimentos y qué puede hacer cada uno |
| `pantalla/tableros.js`, `pantalla/envivo.js` | Números de cada ficha, gráficos y registro hora por hora |
| `pantalla/paneles.js`, `pantalla/oficina.js`, `pantalla/experimento.js` | Paneles, libros contables, experimento e informe |
| `pantalla/mundos.js` | Varios mundos del mismo día, con cuatro suertes cada uno. No toca `A` ni `B` |
| `agentes/ia.js` | Los agentes de IA: qué se le pregunta a Claude, qué se hace con la respuesta y cómo se muestra |
| `agentes/quienes.js` | La solapa «Cómo es», su edición y el panel «Cultura» |
| `pantalla/futuros.js` | Worker que corre las diez copias y los varios mundos |
| `pantalla/app.js` | Reloj, menú, fichas y guardado |
| `tres/` | El pueblo en 3D (ver abajo) |
| `pruebas/` | El mapa del código y las pruebas. El juego no los usa |

**El 3D.** `tres/` son módulos con `import` y usan Three.js desde internet (la dirección está en `index.html`). No deciden nada: en cada cuadro leen `Pueblo.datos3()` y `Pueblo.vivos3()` y dibujan. `mundo.js` abre todo y maneja la cámara; `suelo`, `verde`, `cielo`, `luces`, `adornos` y `efectos` hacen el lugar y la luz; `materiales` y `edificios` arman los edificios y `casas` los ubica; `andantes` pasa quién va adónde a `gente` y `vehiculos`; `lazos` dibuja lo elegido y los montos que se pagan. Al tocar a una persona la cámara se pone sola detrás y un poco por encima, y va con ella también adentro de los edificios (`sigueA` y `acompana` en `app.js`, `sigue` en `mundo.js`). `telas.js` y `telar` preparan las texturas aparte, para que la página abra directo en 3D detrás de la pantalla de carga (`#carga`). `adentro` es el interior de casas y edificios: lee `Interior.vivos3()` (la planta, quién está, qué hace, qué luces hay), con los modelos de `muebles` y los materiales y la luz por ambiente de `pisos`. `Interior` decide quién va adónde. Un mueble sin modelo propio se arma con cajas (`muebles` en `edificios.js`, `respaldo` en `tres/muebles.js`). Los modelos de gente y vehículos se rehacen con Blender desde `tres/modelos/`. Al cargar la ropa, `despega` (en `gente.js`) separa las mangas de la cadera, que en el modelo quedaron soldadas. `rostros.js` le da a cada persona su cara: mezcla unos 180 rasgos de `modelos/caras.bin` según su semilla, edad, sexo, tono y padres, y los deja en una textura que lee `gente.js`. Cabezas, peinados y pieles salen de MakeHuman (licencia CC0) con `modelos/cabezas.py`, que necesita esos archivos bajados aparte (variables `MH` y `MHP`). El aspecto del personaje del autor está en `FIJO`, en `figuras.js`; ninguna foto va al repo.
- 1 casilla del mapa = 6 metros. x va al este, z al sur, y hacia arriba.
- Las medidas de cada calle están en un solo lugar, `CORTE` en `pueblo.js`, en metros desde el eje. `desde(calle, metros)` las pasa a la cuadrícula. Si cambia el ancho, los edificios, las veredas y los árboles se acomodan solos.
- Cada auto y cada persona sigue una curva en metros (`traza`). El choque se mira con el lugar, el giro y el tamaño con que se dibuja (`caja`, `tapa`); el 3D no suaviza nada por su cuenta en los vehículos.
- En cada esquina pasa un auto por vez, primero el que más esperó. Si dos o más se frenan entre sí, uno retrocede y deja pasar (`destraba`); si el que frena es alguien a pie, camina hasta el lugar libre más cercano (`va`, en `avanza`). La gente mira unos tres segundos adelante (`mira` en `pueblo.js`) y se corre o afloja el paso por otros, autos quietos, edificios y árboles; de cada puerta sale de a uno (`fila`). Los edificios ocupan lo que se dibuja (`fijos` usa `RIG`), y ningún recorrido puede pasar por dentro de otra casa: la gente respeta las paredes y se quedaría trabada. Adentro hace lo mismo `anda` (`interior.js`). Cualquier cambio del tránsito se mide con varias semillas de un día: ni choques, ni roces entre personas, ni viajes cortados.
- **Piernas** (`pies` y `mueve` en `tres/gente.js`). El pie apoyado acompaña el giro del cuerpo, los pasos se acortan al doblar y la pierna nunca se estira más de lo que mide. Sentarse, pararse o acostarse lleva cerca de un segundo, y el tiempo de `ritmo` en `interior.js` va con el de `a.sl` en `gente.js`.
- La gente camina a unos 1,3 metros por segundo, y nadie pasa de 1,75 aunque llegue tarde (`PASO` y `apuro` en `pueblo.js`). El paso y lo que dura una hora van juntos (`segHora` en `pueblo.js`, que usa `HORA` en `app.js`): 28 segundos, y 45 en la mañana de misa, para que quien vive lejos llegue caminando. Si se toca uno, se tocan los dos y se prueba que los fieles lleguen a misa a las 11.
- El 3D es la única vista. Si no se puede abrir, la pantalla de carga dice por qué (`tresD` en `app.js`).

- `A` es el pueblo que se juega y `B` la copia sin el cambio. `W` es cualquiera de los dos.
- 1 en el motor = `Motor.PESO` pesos.
- La partida nueva empieza un año después de hoy: `Motor.arranque` da la época (`W.ep`) y el día. Al cargar una partida, primero `ponFecha(W.ep)` y `completa(W, A)` (con `A` para que las copias tengan las mismas fichas), que agrega lo que esa partida no tenía, y recién después `audit`.
- El azar sale de `dice` y `noise`, así que la misma semilla da lo mismo. No usar `Math.random` en el motor.
- La plata no aparece ni desaparece: `Motor.audit(W)` tiene que dar casi cero después de cualquier cambio.

## Cómo se edita y se prueba
- Hay líneas muy largas: no poner `//` en el medio de una. Editar con reemplazos que comprueben que el texto aparece una sola vez.
- **Antes de tocar algo, preguntarle al mapa del código:** `node pruebas/mapa.js nombre` dice dónde está y quién lo usa; con un número al final, hasta dónde llega el cambio; `.dato` dice quién lo lee y quién lo escribe; con un archivo, qué toma de otros y quién lo usa.
- **Después de editar: `node pruebas/todas.js`** (menos de un minuto y medio). Lee cada archivo, busca nombres repetidos o que no existen, corre un año del motor con dos semillas, un día de calle, un día dentro de cada casa y el juego abierto en Chrome con una IA simulada. Ojo con las funciones: dos `function` con el mismo nombre no dan error, la segunda pisa a la primera; `mapa.js --revisa` lo avisa. Una conducta nueva suma su prueba en `pruebas/`.
- Un cambio del motor se mide con varias semillas y por lo menos un año, mirando `audit`, reservas y precios.
- Lo visual se mira en pantalla, de día y de noche, en computadora y celular.
- En pruebas, no borrar la partida guardada del usuario.

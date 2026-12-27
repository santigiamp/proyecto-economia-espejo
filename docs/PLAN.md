# Plan

> Escribís con tus palabras qué pasa, y ves qué hace cada persona, al lado del mismo pueblo donde eso no pasó.

Ese es el centro. El motor pone el mundo material y las reglas; adentro, cada persona es una IA que decide desde su lugar. El porqué de cada cosa está en [RUMBO.md](RUMBO.md). Acá está el orden: qué se hace, de qué depende y cómo se sabe que está listo.

**Filtro para lo nuevo.** Si ayuda a la etapa en curso, entra. Si no, se anota en `RUMBO.md`.

## De un vistazo

| Etapa | Qué se logra | Necesita | Tamaño |
|---|---|---|---|
| **1. Confiar en lo que muestra** | Saber cuánto cuesta y si el resultado se repite | Una IA conectada | Mediano |
| **2. Abrir el proyecto** | Que otros lo usen, lo revisen y sumen piezas | Una parte de la 1 | Chico |
| **3. Jugar hablando** | Todo lo que se hace con botones, pedido con palabras | Nada | Mediano |
| **4. Hechos, dueños y testigos** | Cada cosa tiene dueño y lugar; se sabe quién vio qué | Nada | Grande |
| **5. Acciones libres** | Nadie elige de una lista: combina acciones básicas | 3 y 4 | Muy grande |
| **6. Hacer cumplir y organizarse** | Denuncia, juez, sindicato, árbitros | 4 y 5 | Grande |
| **7. Separar el pueblo del motor** | Otro lugar se arma con su ficha, sin tocar la economía | Conviene la 3 | Muy grande |
| **8. Armar la sociedad y vivirla** | Elegir de qué está hecha y ver qué sale | 5 y 7 | Grande |
| **9. Quién manda** | Comparar formas de gobierno | 6 | Mediano |
| **10. Crecer** | De 1.000 personas a una ciudad, y de un año a varias generaciones | 7 | Muy grande |

El tamaño es una estimación, para comparar una etapa con otra.

**Dos caminos que se pueden hacer a la vez:** el de la gente (3, 4, 5, 6) y el del lugar (7, 10). La 8 los junta. Recién ahí el juego es la simulación completa que describe el rumbo.

**Lo que se hace de fondo, de a una por vez:** pasar a cada agente las conductas que hoy siguen reglas escritas (la tabla está en `RUMBO.md`). Orden: precios, ahorro, reparto de ganancias, crédito, trabajo, vivienda, barrio, hijos y mudanzas, corridas. Cada una se prueba al lado de la regla vieja, con la misma semilla.

---

## 1. Confiar en lo que muestra

**Hecho**
- Una ley con agentes reales, tres veces, y un año sin IVA, otras seis ([qué dio](MEDICIONES.md)).
- El número lo pone cada uno: el juego no completa nada. El dólar lo maneja quien dirige el Banco Central.
- Lo que se quiere probar se escribe con palabras: una regla, una ley o cualquier hecho.
- Se elige con qué problema arranca el pueblo y se sigue cómo va.
- Se conecta cualquier proveedor de IA, con contador y tope de gasto.
- La conexión anda con una cuenta real: un cartel de cinco días costó US$ 0,69 ([qué dio](MEDICIONES.md)).
- Con esa conexión, una ley durante un año en un pueblo de 1.000 habitantes, dos veces, en grupos y con el modelo más liviano: unos US$ 0,70 cada una ([qué dio](MEDICIONES.md)).

**Falta**
1. Con la cuenta real, repetir el año con el modelo más capaz, para comparar cuánto cuesta y qué contestan.
2. Medir lo mismo «De a una» y con otro proveedor.
3. Repetir lo del IVA con las preguntas actuales y probar perdonar las deudas, varias veces cada uno.
4. Que las personas no suenen parecidas ni se repitan a sí mismas.
5. Que el desempleo reaccione cuando tiene que reaccionar.
6. Que la aseguradora y la de electro y autos no pierdan plata si nada cambió.
7. Guardar en el repositorio los guiones con los que se mide, y volver a medir la tabla.
8. Volver a medir la tabla de cambios: ahora una casa no compra más comida de la que puede comer (lo que sobra va a otras compras o queda guardado), y eso mueve las ventas y el empleo.
9. Contar al final qué cambió en el conjunto, corto y en palabras comunes; y al tocar a una persona, qué habría hecho sin el cambio.

**Está listo cuando** el mismo cambio, repetido, da resultados parecidos o se sabe por qué no; se sabe cuánto cuesta; y alguien que no conoce el juego lo usa quince minutos sin ayuda y cuenta con sus palabras qué pasó y por qué.

## 2. Abrir el proyecto

**Hecho**
- La presentación, la guía para conectar una IA, la [guía para colaborar](CONTRIBUTING.md) y la [guía para recibir aportes](MANTENER.md).
- La [explicación del motor](MOTOR.md) para economistas e investigadores: las fórmulas principales, de dónde sale cada número y cómo repetir las pruebas.
- Un experimento se guarda en un archivo y otra persona lo puede repetir: con lo que ya decidió cada uno, sin decisiones, o preguntándoles de nuevo a la IA.
- Las piezas del motor separadas de la IA: cada una es un archivo en `motor/piezas/`, y una prueba (`mapa.js --revisa`) avisa si una parte usa algo que no le corresponde.
- La licencia: MIT, en el archivo `LICENSE`. Cualquiera puede usarlo, cambiarlo y compartirlo dejando el aviso de autoría.
- [De dónde sale cada modelo 3D, textura, tipografía y biblioteca](CREDITOS.md), y con qué permiso.
- Una [lista corta de piezas que faltan](PIEZAS.md), para quien quiera empezar.

**Falta**
1. Confirmar en la página del paquete de peinados y pieles que su permiso es el mismo que el del resto ([Créditos y permisos](CREDITOS.md)).
2. Volver a revisar, justo antes de abrirlo, que en el historial de cambios no haya claves ni datos personales. La revisión del 26 de diciembre de 2026 no encontró nada.
3. Completar la [explicación del motor](MOTOR.md) con las fórmulas que faltan (están listadas al final) y medir cuánto cambia cada resultado al mover cada supuesto.

**Está listo cuando** alguien baja el repositorio, conecta su IA y prueba algo suyo sin preguntar nada. Hacerlo público es el último paso y es una decisión aparte.

## 3. Jugar hablando

**Hecho:** en «Qué hacer», cada persona y cada lugar tiene una caja para escribir qué querés que pase, en vez de una lista de opciones (`agentes/hacer.js`). Y la prueba de las veinte situaciones, armadas a mano: hoy 7 enteras, 2 en parte y 11 que solo se pueden contar ([cuáles y qué falta](MEDICIONES.md)).

**Falta**
1. Describir en un solo lugar todas las acciones y consultas del juego. Las acciones de cada ficha ya están juntas en `acciones.js`; faltan las leyes, los experimentos y las consultas.
2. Mover un número que hoy se mueve con un deslizador, también con palabras y desde cualquier lado.
3. Un chat general que use esa lista: «frená las obras y mostrame quién se quedó sin trabajo». Los números de la respuesta salen del motor, nunca de la IA.
4. Ofrecer la misma lista como servidor MCP, para manejar el pueblo desde otro programa.
5. Pasarle las mismas veinte a la IA, para ver si encuentra sola lo que se armó a mano y si avisa lo que no se puede. Después, veinte escritas por otra persona.

**Está listo cuando** todo lo que se puede hacer con un botón se puede pedir con palabras, y se conoce el resultado de las veinte.

## 4. Hechos, dueños y testigos

1. Cada cosa que importa tiene dueño y lugar: autos, plata en casa, mercadería, llaves. Se da, se pierde, se rompe y se encuentra. Una parte ya está. Desde ahora se puede decir quién tiene qué (el celular es la primera, en `motor/cosas.js`), pero cada cosa todavía no tiene un dueño que la dé, la venda o la pierda. **Es una de las piezas que más faltan: aparece en 5 de las veinte situaciones.**
2. Un registro de hechos: qué pasó, quién fue, a quién le tocó, quién lo vio. La base es `motor/hecho.js`, que hoy lleva un hecho por vez.
3. Lo que cada uno sabe sale solo de lo que vio o le contaron.
4. Lo que alguien quiso y no encontró también queda anotado: qué era, por qué no pudo y cuánto habría pagado (`CIUDAD.md`, punto 3). De ahí van a salir los negocios nuevos.

**Está listo cuando** se le puede preguntar a cualquiera qué sabe de algo que pasó y contesta solo lo que pudo haber visto u oído.

## 5. Acciones libres

1. Un juego chico de acciones: ir, tomar, dar, usar, decir, prometer, romper, trabajar, juntarse, comprar, vender, contratar, prestar. Cada una dice qué hace falta y qué deja.
2. Que un agente encadene varias, y que otros le contesten.
3. **Cosas nuevas, creadas mientras se juega.** Alguien quiere algo que no existe en el pueblo, y la IA escribe dos cosas:
   - una **ficha**: qué es, cuánto cuesta, de dónde viene y qué permite hacer;
   - una **forma**: una receta de piezas, medidas, colores y dónde va (en el suelo, en la mano, sobre una mesa). El juego la dibuja en 3D en el momento.

   El motor revisa que se pueda, cobra y anota de quién es. Se ve solo donde está y solo en quien la tiene. Se genera una vez y queda guardada, así no se paga de nuevo.
   **Primera prueba:** «alguien abre un puesto de flores en la plaza». Tiene que aparecer con dueño, costo y ventas, sin programar nada especial para flores. Esta parte se puede adelantar: no necesita el resto de la etapa.

**Está listo cuando** los dos casos de prueba de `RUMBO.md` (un robo; una sociedad con vínculos muy sueltos) se pueden correr sin escribir ninguna rutina para ellos, y la plata cierra igual.

4. **Que cada uno perciba el lugar desde su cuerpo.** El juego ya sabe dónde está cada persona, hacia dónde va, en qué casa o edificio y quién más está ahí. Falta pasárselo a la IA como lo que esa persona ve y oye desde su lugar, y que pueda contestar moviéndose o usando algo que tiene cerca. En este orden:
   - **Mensajes por celular**, a quien uno conoce y entre varios. Hoy un hecho corre de boca en boca (casa, familia, amigos, trabajo); el celular sería un camino más, para quien lo tiene.
   - **El entorno contado con palabras**: su coordenada, lo que tiene a la vista, quién está cerca, qué hora es. Nadie ve a través de una pared ni sabe lo que no vio o no le contaron.
   - **Moverse y usar cosas** con las acciones básicas del punto 1.
   - **Una internet propia del juego**: noticias, avisos, precios publicados. La de verdad quedaría para mucho después: haría que dos corridas iguales no se puedan comparar.
   - **Una imagen de lo que ve.** Se puede, pero encarece cada consulta, así que se prueba con pocas personas.

Es la etapa más difícil: hay que resolver combinaciones que nadie pensó sin que se rompan las cuentas.

## 6. Hacer cumplir y organizarse

1. Denuncia, policía y juez. Quien se entera decide si denuncia, calla, perdona o se cobra.
2. Que varios se pongan de acuerdo: sindicato, huelga, convenio, partidos, asociaciones. **Instituciones y votaciones tienen que poder sumarse como piezas sueltas.** Una votación ya se puede: `pruebas/piezas.js` arma una de ejemplo, donde se cuenta un voto por persona y, si gana, la ley se sanciona, sin tocar nada más. Falta lo que no entra en una pieza de hoy:
   - crear mientras se juega una institución con su propia caja, sus miembros y quien la dirige;
   - que un grupo converse y decida en conjunto, con la IA;
   - que un cargo se gane y se pierda, y que eso cambie quién puede dictar una regla.
3. Lo que podría reemplazar al Estado: árbitros, seguros, vigilancia por abono (`CIUDAD.md`, punto 10). Si nadie quiere ofrecerlo o pagarlo, no aparece, y eso también es un resultado.

**Está listo cuando** se puede no cumplir una ley y lo que pasa después sale de lo que decidieron los demás.

## 7. Separar el pueblo del motor

De qué partes está hecho el juego, cuál depende de cuál y los pasos para que el motor sea solo económico: [ARQUITECTURA.md](ARQUITECTURA.md). La frontera entre la economía y la vida de la gente es una propuesta, a decidir por el autor.

**Hecho**
- **El motor ya no nombra a ningún lugar de este pueblo.** El 26 de diciembre de 2026 los nombraba 847 veces fuera de `motor/datos.js`; hoy, ninguna. Una prueba lo vigila (`node pruebas/lugar.js`) y falla si vuelve a pasar. El pueblo da exactamente los mismos números que antes: cada paso se comprobó con la misma semilla.
- Las tablas de datos que estaban repartidas por 16 archivos del motor (de qué rubro es cada empresa, qué consume, con qué banco trabaja, dónde compra cada casa) están juntas al final de `datos.js`.
- Donde el código necesitaba a un lugar, ahora pregunta por su papel (`PAPEL`, en `datos.js`): quién vende al público, quién reparte, quién arregla los vehículos, quién alquila. Son 25 papeles.
- **Queda como parte del motor**, en cualquier pueblo: el Estado, el Banco Central, el exterior, la iglesia (lo único fijo del juego) y las tres redes de luz, agua y gas, que el motor simula por dentro (la represa, la planta de agua, los barcos de gas).
- **Un pueblo puede no tener alguno de los 25 lugares.** La ficha del lugar dice cuáles faltan (`sin: ['taller', 'seguros']`) y el pueblo nace sin ellos: nadie trabaja ahí y nadie les paga. Vale una sola regla para todos, y es la misma si el lugar cierra jugando:
  - **Lo que es una cosa se trae de afuera**, en dólares, con flete y arancel: la comida, la nafta, la ropa, los remedios, los electrodomésticos y autos, los materiales, las máquinas. Sin súper, cada casa compra la comida afuera; sin distribuidora, el súper importa; sin campo, todo lo que era de acá llega de afuera.
  - **Lo que es un servicio no se consigue**, y esa plata queda en manos de quien iba a gastarla: bar, taller, limpieza, estudio contable, colectivo, internet, clínica, seguros.
  - Sin escuela, hospital, comisaría o instituto, el Estado no toma a nadie para ese oficio. Sin inmobiliaria, cada familia es dueña de su casa y las vacías quedan para el Estado.
  - **Se dice con palabras al armar el pueblo** («un pueblo sin supermercado ni taller»): la IA lo pasa a la ficha solo si el texto lo dice. En el mapa queda el terreno vacío, la ficha de ese lugar avisa que no hay, y «Todo el pueblo» muestra qué lugares faltan: de los que dan un servicio, cuánto se quiso comprar y no se consiguió; de los que venden cosas, que se traen de afuera.
  - Lo que se quiso comprar y no se pudo queda anotado (`W.nohay`). Una prueba levanta el pueblo sin cada lugar y lo hace vivir más de un año (`node pruebas/vacios.js`).

**Falta**, en este orden:
- **Que lo haga otro.** Hoy, si falta quien vende algo, se trae de afuera aunque en el pueblo haya quien podría venderlo: sin súper, la distribuidora no le vende al público. Tampoco se consigue afuera un servicio que en la vida real sí se puede (un seguro, internet).
- **Más de uno en un papel.** Hoy cada papel lo cumple un solo lugar (salvo los negocios de barrio y las dos constructoras). Dos súper o tres estancias todavía no entran.
- **La cadena es la de este pueblo.** Quién le compra a quién (el campo a la distribuidora, la distribuidora al súper) sigue escrito en el código, ahora con papeles en vez de nombres. Falta que salga de lo que cada lugar hace y necesita.
- **Las redes.** Que un pueblo pueda no tener represa o gas de red, o tenerlos de otra forma.
- **Lo que no es el motor.** La pantalla, el mapa y las preguntas a la IA todavía nombran a los lugares de este pueblo (`pantalla/`, `pueblo/`, `agentes/`), y dos piezas se los nombran a la IA en su descripción.
- Recién entonces, juntar lo de cada lugar en una sola ficha, en vez de una línea en cada tabla.

1. Una **ficha del lugar**: quiénes viven, qué hay, qué se hace, con qué y dónde queda. Hoy las empresas figuran con nombre propio adentro de la economía.
2. Los tres moldes de `CIUDAD.md` (agente, conducta, regla). Primero se pasa la peluquería, que ya existe, y el pueblo tiene que dar los mismos números. Después la carpintería, que no existe.
3. Que una persona del pueblo pueda abrir un negocio: lo decide, consigue la plata y contrata. Una parte ya está: en un pueblo más grande, una casa abre o cierra un bar, una peluquería, un taller, una tienda o una farmacia de barrio. Falta cualquier otro rubro. **De esto dependen los que no estaban al empezar**: un remis, viajes pedidos por celular, una casa de comida, el reparto en moto. No se programa cada uno: se combinan piezas sueltas.
   - el vehículo, que tiene dueño, gasta nafta y se rompe;
   - el oficio de quien maneja o reparte, por su cuenta o para otro;
   - quien cobra: una empresa, una cooperativa o la misma persona;
   - el pedido: por teléfono, por celular o en la puerta.

   Así, una casa de comida suma reparto sin tocar lo demás. El colectivo ya existe; en un pueblo más grande hacen falta más recorridos.
4. Reglas por capas: municipio, provincia y país, cada una con lo que puede decidir y cobrar.
5. Trabajo por cuenta propia y sin registrar, casas sin título y servicios compartidos.

**Está listo cuando** un segundo lugar bien distinto se arma solo con su ficha.

## 8. Armar la sociedad y vivirla

1. Elegir al empezar cuánta gente vive, qué instituciones hay, qué valores comparten y qué tan parejo arranca cada uno. **Hecho en parte:** se cuenta con palabras cuánta gente vive (de 157 a 1.000), de qué vive el lugar, qué tan parejo arranca y qué cosas tiene la gente (`motor/poblacion.js`). Faltan las instituciones, el suelo y la geografía.
2. **Que se pueda empezar con gente viviendo en la calle**, y ver cómo se resuelve. Hoy el motor le da una casa a cada persona. Ese supuesto está en el alquiler, los servicios, la compra de viviendas, las herencias, las mudanzas, el mapa y el 3D. Hay que separar «el hogar» (quiénes comparten la plata) de «la casa» (dónde duermen): un hogar sin casa no paga luz ni alquiler, duerme en un lugar del mapa y puede conseguir una. Se cuenta como un hecho, sin clasificar a nadie.
3. Rasgos y costumbres que se pueden mover en todo el pueblo: más generoso, más individualista.
4. La noche, con negocios de verdad. El trabajo que agota. Ideas, arte y costumbres que llegan de afuera.

**Está listo cuando** dos sociedades armadas distinto, con el mismo hecho, se pueden comparar persona por persona.

## 9. Quién manda

Quién puede dictar reglas, quién las frena y qué le pasa a quien no cumple. Con eso se comparan una república, una monarquía, un partido único o un gobierno desde afuera; un ejército regular o vecinos armados; precios puestos por el Estado o planificación completa; el perdón periódico de deudas del antiguo Israel o topes a la acumulación. Son pruebas que se quieren hacer, no resultados que se escriben: ninguna debería necesitar una rutina propia.

**Está listo cuando** cambiar de forma de gobierno es cambiar reglas y cargos, sin tocar el motor.

## 10. Crecer

**Hecho:** hasta 1.000 personas, cada una distinta, con su casa, su trabajo y sus cuentas ([cuánto tarda](MEDICIONES.md)). Los barrios nuevos se generan solos, en manzanas, del centro hacia afuera, y en la calle cada uno mira solo lo que tiene cerca: sumar gente no cambia las reglas.

1. Medir cuánto consume la IA con 400 personas y con el modelo más capaz. Con 1.000 y el modelo más liviano ya se midió: unos 3 millones de tokens por año ([cuánto consume](MEDICIONES.md)).
2. Comparar preguntarles a todos con preguntarle a una muestra, en el pueblo de hoy.
3. Guardar los datos de forma más compacta y calcular por barrios, para ir hacia 50.000.
4. Pasar el cálculo a un servidor para las poblaciones grandes. Hasta 1.000 corre en el navegador; decenas de miles no entran ahí.
5. Gráficos cada vez más realistas, sobre Three.js: luz y sombras, materiales, vegetación, animaciones. **Está en curso:** el orden y lo que falta están en [GRAFICOS.md](GRAFICOS.md). El 3D ya está separado del motor, así que se mejora sin tocar la economía. Cada mejora se mide en cuadros por segundo, para que siga andando en computadoras comunes.
6. Transporte público de varias líneas, barrios con sus propios comercios y más de una escuela.
7. **Historia y generaciones.**
   - Experimentos de más de un año, y proyecciones más largas.
   - Una historia hacia atrás: qué vivió ese lugar antes de empezar, y qué dejó.
   - Que cada generación lleve sus marcas: a quien vivió una crisis o una guerra no le pasa lo mismo que a quien nació después, y eso pesa cuando se hablan. Al principio, con poco detalle.
8. Mucho después, una ciudad con datos reales y anónimos. Antes hay que comprobar que el modelo reproduce algo que ya pasó.

El detalle está en [CIUDAD.md](CIUDAD.md).

---

## Por dónde seguir

La primera prueba con una cuenta real y las veinte situaciones ya están hechas. El orden que sigue sale de lo que mostraron:

1. **Cosas con dueño y lugar** (etapa 4, punto 1). Una de las que más faltan, y la base de las otras.
2. **El puesto de flores** (etapa 5, punto 3). Prueba a la vez vender algo nuevo y dibujarlo mientras se juega. Con eso, los demás negocios nuevos.
3. **Mensajes por celular y percibir el entorno** (etapa 5, punto 4). Los mensajes son lo más chico: el celular y el boca en boca ya están.
4. **Usar el tiempo y juntarse** (etapa 5, puntos 1 y 2). Aparecen en 5 y en 4 de las veinte.
5. **Hogar y casa por separado** (etapa 8, punto 2), para que alguien pueda vivir en la calle.
6. **La lista única de acciones** (etapa 3, punto 1). La usan el chat, los agentes y quien colabore.

La licencia ya está elegida: MIT.

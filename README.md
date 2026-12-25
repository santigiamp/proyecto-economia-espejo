# Proyecto Economía Espejo

### El juego de la micro y la macro

Economía Espejo es un pueblo inventado, visto desde arriba, con su economía funcionando. Cambiás una regla, dejás pasar el tiempo y mirás qué le pasa al conjunto.

![El pueblo de día](docs/capturas/pueblo.jpg)

Nadie maneja el pueblo desde arriba. Cada persona, casa, empresa y banco decide con lo que conoce de cerca, y lo que solemos llamar «la macro» (precios, producto, desempleo, reservas) sale de sumar todas esas decisiones chicas.

Son tres cosas a la vez:

- **Un juego.** Se mira, se toca y se prueba.
- **Una emulación**, lo más fiel que se pueda, de cómo un cambio viaja de una persona a otra. Por eso cada una es libre de decidir.
- **Una propuesta a futuro:** probar en un modelo una decisión de gobierno o de empresa antes de tomarla.

**Hoy es una sociedad hipotética y no predice nada.** Para eso harían falta datos reales y anónimos, y comprobar que el modelo acierta con cosas que ya pasaron. Por ahora sirve para hacerse preguntas y ver por qué camino viaja un cambio.

## Qué hay en el pueblo

- Unas 160 personas en 46 hogares, con familia, amistades, oficio, ahorros y deudas.
- 27 empresas, dos bancos, Banco Central, Gobierno, Congreso, Censo, escuela, hospital e iglesia.
- Campo, puerto, represa, planta de agua, aeropuerto, un country y una villa.
- Precios en pesos, tomados de valores reales de diciembre de 2026 para que se puedan leer con naturalidad. Adentro del juego figura cuáles tienen fuente y cuáles son estimados.

El pueblo se ve en 3D: la cámara se maneja con W, A, S, D y el mouse, la rueda acerca y aleja, y al elegir a una persona la sigue desde atrás. Las casas y los edificios también se recorren por dentro: se ve quién está, qué hace y qué queda en la despensa o en las góndolas, con la luz del día o las lámparas. Hace falta un navegador con WebGL 2 y conexión a internet.

Lo que se ve es lo que pasa en las cuentas: si alguien va al súper, baja su plata, baja la góndola y sube su despensa. Hay día y noche, y se puede entrar a las casas y a los edificios.

- **El calendario pesa.** Navidad, Reyes, Pascua y otras fiestas cambian lo que se compra, a quién se visita y cuánto se junta en la parroquia. La fiesta es una costumbre: cada casa decide cuánto festeja. El feriado es una norma: lo pone o lo saca el Gobierno. Los domingos a las once, los fieles van a misa.
- **El pueblo crece y alguien lo construye.** Cuando los hijos crecen y faltan terrenos, el barrio nuevo lo puede abrir el Gobierno, por licitación, o varios vecinos y empresas que se asocian. Nace con calle de tierra. Los vecinos reclaman el asfalto y, si nadie lo hace, pueden juntarse para pagarlo en cuotas, si les alcanza. Los padres le pueden encargar una casa chica a un hijo.
- **Cada casa tiene su rutina.** El día de compras sale de quién trabaja, cuándo y qué días le quedan libres, y a cada una le toca su hora. Con tormenta se quedan, y después va cada una cuando puede, no todas juntas.
- **La partida empieza un año adelante** de la fecha real.

| De noche | El Congreso por dentro |
|---|---|
| ![El pueblo de noche](docs/capturas/noche.jpg) | ![El Congreso por dentro](docs/capturas/congreso.jpg) |

## Cómo se juega

Al tocar «Comenzar» se elige el punto de partida: un pueblo que anda, o uno con un problema (falta trabajo, los precios suben, casi no hay dólares, un Estado que debe, o todo junto). También se cambia cada condición por separado. El problema no es un número puesto a mano: algo pasó en los meses de antes, y el juego lo cuenta. Después se prueban cambios y se mira cómo va, contra ese mismo pueblo sin tocar nada.

1. **Escribí con tus palabras qué querés que pase.** Por ejemplo: «el súper pone en la puerta un cartel con 30% menos en asado por cinco días», «corre el rumor de que va a faltar aceite» o «la peluquería cierra una semana». Claude lo arma combinando las piezas del motor y te muestra qué entendió antes de empezar. Si no dijiste cuánto, te lo pide; si algo no se puede hacer, lo dice. También podés elegir de una lista: una regla (sacar el IVA, subir jubilaciones, cambiar el encaje), una situación (sequía, corrida bancaria, trueque) o algo puntual sobre una persona, una casa o una empresa.
2. **Dejá pasar el tiempo**, en tiempo real, un mes o un año.
3. **Elegí quién decide:** las reglas del juego, o cada persona con IA.
4. **Compará varios mundos**, si querés: hasta cuatro, que salen del mismo día, cada uno con sus cambios, y otro sin tocar como referencia. Por ejemplo, distintos grados de Estado, de más grande a casi ninguno. Cada mundo se repite con cuatro suertes para separar el efecto de la casualidad.
5. **Mirá qué se separó.** El pueblo se copia el día del cambio: uno sigue con el cambio y el otro sin él. El informe sale de comparar las cuentas de los dos.
6. **Guardá el informe**, si querés, como una página que se abre en cualquier navegador y se puede imprimir.

![Una casa por dentro, de noche](docs/capturas/casa.jpg)

![Informe de un experimento](docs/capturas/informe.jpg)

## Agentes de IA: que decida la gente

> **Consume muchos tokens.** El juego está pensado para jugarse conectado a una IA, y cada decisión del pueblo son consultas. Conviene una API con buen margen o un plan generoso. Preguntarle a todo el pueblo una vez, de a una persona, son unas 180 consultas; en grupos, unas seis. Pasar al juego lo que contestaron suma otras seis. Un experimento de un año con agentes reales, en grupos, gastó entre 185 y 225 mil tokens antes de separar esos dos pasos; la primera corrida así usó 282 mil, en 54 consultas. Desde que a cada uno se le vuelve a preguntar el día que él mismo dijo, puede llegar a 500 mil.

En un experimento de un año se puede pedir que decida cada persona. No hay fechas fijas: cada una decide cuando le pasa algo, como en la vida. Puede ser que la plata le rinda distinto que en el pueblo sin el cambio, que pierda o consiga un trabajo, que nazca un hijo o que su empresa venda menos. El tiempo se frena, se le pregunta solo a esa gente y sigue. Cada una ve cuánto entra en su casa, cuánto entraría sin el cambio y cuánto le sobra o le falta, y elige: gastar, guardar, comprar dólares, pagar la deuda, ayudar a alguien, buscar otro trabajo o seguir igual. No recibe los números del pueblo.

También deciden las empresas y los bancos. El Estado hace solo lo que le pone quien juega, y nadie puede deshacer el cambio que se está probando. El resultado muestra tres pueblos: sin el cambio, con el cambio y las reglas solas, y con el cambio y las decisiones de la gente.

Si cambia el IVA, los precios no se mueven solos: cada dueño decide si toca los suyos y cuánto. Sabe lo que sabría su dueño: si alguien más vende lo mismo, cuánta plata le deja y cuánto le cuesta bajar un precio. Del otro lado, cada casa ve cómo quedaron los precios donde compra y hace lo que quiere: seguir igual, comprar más o menos ahí, reclamarle al dueño. Si alguien dice «lo veo en enero», en enero se le vuelve a preguntar.

**Un hecho cualquiera.** El juego pone lo material (el precio, la plata, el lugar) y quién se entera: quien pasa por ahí, todo el pueblo o solo a quienes les toca. El resto se entera si alguien se lo cuenta. A cada uno se le pregunta el día que se entera, y él decide: ir al súper un día que no tenía pensado, llevar de más, contárselo a sus amistades o nada. Al final se ve quién lo supo, por quién y qué hizo, al lado del mismo pueblo donde eso no pasó.

Lo que cuentan también se ve. Quien toca la guitarra, teje, baila, cocina, riega sus plantas o duerme la siesta lo hace en su casa, y si compra una planta, la paga y le queda.

**Sacar el IVA, un año, con agentes reales.** Tres corridas del mismo pueblo. Entre una y otra se corrigieron las preguntas, así que no son tres repeticiones iguales. Después de la tercera se sacó todo lo que sugería qué hacer, y en la cuarta cada uno contestó lo que quiso:

| | Con IVA | Sin IVA, reglas solas | 1.ª corrida | 2.ª corrida | 3.ª corrida | 4.ª corrida |
|---|---|---|---|---|---|---|
| Índice de precios al final | 116 | 103 | 101 | 97 | 103 | 103 |
| Lo que se lleva la gente del súper, por mes | $94 M | $119 M | $118 M | $118 M | $109 M | $112 M |
| Recaudación, por mes | $95 M | $67 M | $66 M | $65 M | $61 M | $64 M |
| Producto sin inflación, por mes | $301 M | $339 M | $348 M | $343 M | $320 M | $320 M |

Los valores por mes son el promedio de los últimos tres. En la tercera, 62 personas cambiaron algo con su plata y el súper vendió menos que con las reglas solas: se sumaron muchos recortes chicos, cambios de trabajo y alguien que se fue del pueblo.

En la cuarta, el día del cambio 12 de 14 negocios dijeron que no tocaban los precios, y una regla del juego se los bajó igual. Por eso las cuatro bajas de precios no muestran lo que habrían hecho los dueños. Esa regla ya no actúa cuando deciden ellos.

En la quinta, 9 de 14 dueños bajaron algo sus precios. El pueblo estuvo unos diez meses con precios más bajos que con IVA, después se agotaron los dólares, el juego devaluó por una regla fija y el índice terminó en 121, contra 116. Esa corrida mostró dos fallas: en 33 de 45 casos el juego le cambió el gasto a alguien que no lo había dicho, y la devaluación no la decidió nadie. Las dos se corrigieron, y ahora el dólar arranca flotando.

En la sexta, 11 de 14 dueños bajaron algo sus precios y tres no los tocaron. El de hidrocarburos dijo «si todos bajan, bajo yo», vio bajar a los demás y cuatro meses después contestó que nadie más vende lo suyo. Los precios estuvieron casi todo el año por debajo de los que habría con IVA. Después las compras afuera gastaron los dólares, el dólar pasó de unos $1.600 a más de $2.100 y el índice terminó en 114, contra 112,5 con IVA. Quien dirige el Banco Central vio caer las reservas seis veces y decidió no tocar nada. En las casas casi nadie cambió su gasto: compraron más porque los precios bajaron, con la regla de siempre.

## Cada persona es única

Cada persona tiene su ficha: de dónde viene, carácter, gustos, lo que piensa, lo que quisiera, si hace planes y en qué se contradice. Sale coherente con su familia y su situación, con errores incluidos: un hijo se parece a sus padres, pero no siempre. Sobre eso va el ánimo de cada momento. Si alguien predispuesto pierde el trabajo, puede tomar de más o gastar por impulso, y después salir o no.

Todo se puede cambiar, en tres lugares distintos:

- **Una persona:** en su ficha, solapa «Cómo es», con opciones o con tus palabras.
- **La cultura:** en el panel «Cultura», lo que el pueblo comparte (perdonar, guardar, la familia primero, el domingo). Nadie lo controla ni lo multa.
- **Las leyes:** en el panel «Leyes».

El generador puede crear 50.000 personas distintas en unos dos segundos, pero el mapa y la economía siguen siendo los de un pueblo de unas 160.

## El dólar

Arranca flotando: sube cuando faltan dólares y baja cuando sobran. Desde el Gobierno o el Banco Central se lo puede dejar flotar, fijarle un precio (y pagarlo con reservas) o hacerlo subir de a poco. En un experimento con agentes, eso lo decide quien dirige el Banco Central, y si el dólar se mueve mucho se entera todo el pueblo.

## Leyes escritas con tus palabras

En el Congreso se puede escribir cualquier ley en lenguaje común. Claude la traduce a reglas que el motor puede hacer cumplir y avisa qué parte queda afuera.

Al sancionarla, cada persona responde desde su lugar, según su carácter, su casa, lo que recuerda, lo que le contaron y su proyecto de vida. **A nadie se le dice qué hacer ni qué opciones tiene:** recibe la ley y su propia situación, y contesta lo que quiere. Es libre de no cumplir. También deciden las empresas, los bancos y el Estado, y a cada uno se le puede pedir algo con palabras.

- Se elige cómo se les pregunta: **en grupos** de unas treinta personas, o **de a una**, en una consulta aparte que no ve lo que piensa nadie más. De a una manda unas seis veces más texto.
- Recién después, en otra consulta, se pasa lo que dijo a lo que el juego sabe hacer. Lo que el juego no sabe hacer queda dicho igual, a la vista. **El juego no elige ningún número:** se aplica solo lo que está en sus palabras, y si no dijo cuánto, se le pregunta a esa misma persona. Si no dijo que no cumple la ley, se toma que la cumple.
- La IA propone y el motor dispone: solo pasa lo que el motor puede hacer, y la plata no aparece ni desaparece.
- Cada casa puede fijar su propio criterio de gasto, y cada empresa, cuándo toma o despide gente. El motor los cumple hasta que les pase algo que los haga pensar de nuevo.
- Quien juega también puede intervenir: pedirle a una casa que ahorre o saque un crédito, a una empresa que amplíe. La orden se cumple solo si las leyes, la plata y el banco lo permiten.
- Se pregunta solo cuando quien juega aprieta un botón: unas trece consultas por ley y, en un experimento de un año, cerca de cincuenta si el cambio toca a casi todos.
- Las diez copias que muestran «Qué puede pasar» y los varios mundos reaccionan solo con las reglas: no llevan decisiones de la IA.
- **Los agentes solo funcionan abriendo el juego como artifact en claude.ai**, con la cuenta de quien juega. Ya se probaron con esa conexión: una ley, tres veces, y un año completo, otras seis. Un impuesto a la riqueza juntó entre 40 y 45 millones de los 77 que habría juntado si todos pagaran.
- Sin conexión, el resto del juego anda igual.

## Cómo abrirlo

No hay nada que instalar ni compilar. Desde la carpeta del repositorio:

```bash
python3 -m http.server 8765
```

Después abrí <http://localhost:8765>. Abrir `index.html` con doble clic no alcanza, porque las copias del pueblo se calculan en un proceso aparte que necesita un servidor. La partida se guarda en el navegador.

## Qué dio al probar algunos cambios

| Cambio | Resultado en el pueblo |
|---|---|
| Sacar el IVA, un año, 9 semillas de azar | Precios −4 a −6%, producto +10 a +17%, recaudación −26 a −41% |
| Empresas en manos del Estado, dos años, 3 semillas | Producto +1 a +2% si rinden igual; −6 a −7% si rinden 15% menos |
| Encaje bancario del 100%, dos años, 3 semillas | Préstamos −70 a −79%, producto −11 a −13% |
| $150 mil por mes por chico, un año, 1 semilla | Precios +3%, reservas −20%, producto casi igual |
| Salario mínimo de $2,1 millones, más que el sueldo del medio, un año, 10 semillas | Sueldo real +23 a +26% el primer mes; al año, precios +194 a +241% y desempleo +4 a +9 puntos |

Todo lo de la tabla se midió con el dólar fijo, como arrancaba antes. También esto: si se saca el IVA y ningún dueño baja sus precios, en dos de tres semillas las reservas de dólares se agotan cerca del final del año, el Banco Central devalúa y los precios terminan más altos que con IVA. Con las reglas de siempre, que pasan la baja a los precios, no se llegó a devaluar.

También lo comparamos con una crisis real, con depósitos retenidos, bonos y devaluación. **Se parece solo en parte:** el producto, el sueldo real y las importaciones caen, pero menos que en la realidad, y la inversión sube cuando en la realidad cayó fuerte.

## Lo que todavía no hace bien

- La tabla de arriba se midió con versiones anteriores del motor y no se volvió a medir después de sumar los criterios propios, el calendario y el barrio nuevo.
- En los experimentos con menos Estado no hay justicia, seguridad ni contratos privados que lo reemplacen, así que muestran solo una parte.
- El barrio nuevo tiene lugar para doce casas. Después, el pueblo vuelve a quedarse sin terrenos.
- El desempleo reacciona poco a los cambios. Si se empieza con «Falta trabajo», baja solo durante el primer año (de 24 personas a 2, con 10 habitantes menos), así que conviene mirar cuántos trabajan y no solo cuántos buscan.
- Cuánto reacciona cada uno a un precio, un sueldo o una tasa es un supuesto, no una medición.
- Dos empresas, la aseguradora y la de electro y autos, pierden plata si todo sigue igual.
- Cuando le suben los costos, cada negocio los pasa a sus precios con una regla escrita. Quien lo dirige puede corregirlo, pero no se le pregunta cada vez.
- Los hechos escritos con palabras se probaron solo con una IA simulada: todavía no se vio qué hace la gente con agentes reales.
- Las decisiones de la IA se probaron en dos cambios, sacar el IVA y un impuesto a la riqueza, y con una sola semilla.
- Los agentes todavía suenan parecidos: en la última corrida casi no hubo frases repetidas entre personas (8 de 334), pero muchas se repetían a sí mismas de una vez a la otra. También tienden al medio: ante la baja del IVA, muchos negocios contestaron «paso la mitad».
- Los guiones con los que se midieron estos resultados no están en el repositorio.
- No hay sindicatos ni convenios colectivos: cada sueldo se arregla entre dos.

## Cómo está hecho

HTML, CSS y JavaScript, sin compilación. Para el 3D usa la biblioteca Three.js, que se baja de internet al abrir. Es un modelo de agentes con cuentas que cierran: cada pago sale de alguien y le llega a alguien, y una auditoría lo comprueba. El azar parte de una semilla, así que la misma partida se puede repetir.

| Carpeta | Qué hay |
|---|---|
| [`motor/`](motor) | La economía: personas, empresas, bancos, Estado, leyes y el paso del tiempo |
| [`pueblo/`](pueblo) | El mapa, quién va adónde, las casas y los edificios por dentro, y los vínculos entre la gente |
| [`agentes/`](agentes) | Los agentes de IA: qué se les pregunta, cómo se pasa al juego lo que contestan, y la ficha de cada persona |
| [`pantalla/`](pantalla) | Lo que se ve y se toca: menús, fichas, gráficos, libros contables, experimentos, informes y varios mundos |
| [`tres/`](tres) | El pueblo en 3D: suelo, edificios, árboles, luz, gente, vehículos y los interiores |
| [`pruebas/`](pruebas) | El mapa del código y las pruebas. El juego no los usa |
| [`docs/`](docs) | Los documentos del proyecto y las capturas |

El juego arranca en `index.html`, que carga todo en orden.

Para probarlo hace falta Node 22, sin instalar nada más:

- `node pruebas/todas.js` corre todo en unos dos minutos: un año de economía con dos semillas, los puntos de partida con otras dos, las rutinas, un hecho cualquiera, un día de calle, un día dentro de cada casa y el juego abierto en Chrome, con una IA simulada que no gasta nada.
- `node pruebas/mapa.js pasoIVA` dice dónde está algo, quién lo usa y qué usa.

Para leer más:

- [El plan](docs/PLAN.md): lo que se hace ahora, el mínimo y cuándo está listo.
- [El rumbo](docs/RUMBO.md): hacia dónde va, qué queda fijo y qué conductas pasan a decidir los agentes.
- [De pueblo a ciudad](docs/CIUDAD.md): cómo llegar a 50.000 habitantes, con inventario, necesidades sin cubrir, etapas y moldes para sumar agentes, conductas y reglas.
- [Las reglas del proyecto](CLAUDE.md): cómo se escribe, se edita y se prueba.

Programado con [Claude Code](https://claude.com/claude-code).

## Ideas para más adelante

- Otras instituciones: monarquía, otros regímenes políticos, asociaciones civiles, Justicia y seguridad.
- Reglas de otras épocas, como el perdón periódico de las deudas, o topes a la acumulación.
- Ideas, arte y costumbres que cambian la conducta sin ser una compra.
- Llevarlo a una ciudad real, con datos reales.
- Que cada uno conecte su propia IA y arme sus experimentos.

## Y una pregunta para el final

En muchos países, el censo nacional pasa casa por casa más o menos cada diez años. Entre uno y otro hay encuestas, pero le preguntan a una muestra.

¿Y si algún día cada persona tuviera un agente propio que la representara, y se le pudiera consultar seguido, de forma anónima y solo si quiere? Quizás una sociedad podría probar una regla en un modelo antes de vivirla, y organizarse un poco mejor. También habría que resolver quién cuida esos datos, quién hace las preguntas y quién decide qué es «mejor».

Qué sé yo. Por ahora es un juego.

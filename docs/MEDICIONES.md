# Qué dio al probar algunos cambios

Lo que se midió hasta ahora, con sus fallas a la vista. No es una predicción: es lo que pasó en este pueblo inventado, con estos supuestos.

Dos avisos antes de leer:
- La tabla de «Con las reglas del juego» se midió con versiones anteriores del motor y todavía no se volvió a medir.
- Los guiones con los que se midió no están en el repositorio. Sumarlos es parte de la etapa 1 del [plan](PLAN.md).

## Con las reglas del juego, sin IA

| Cambio | Resultado en el pueblo |
|---|---|
| Sacar el IVA, un año, 9 semillas de azar | Precios −4 a −6%, producto +10 a +17%, recaudación −26 a −41% |
| Empresas en manos del Estado, dos años, 3 semillas | Producto +1 a +2% si rinden igual; −6 a −7% si rinden 15% menos |
| Encaje bancario del 100%, dos años, 3 semillas | Préstamos −70 a −79%, producto −11 a −13% |
| $150 mil por mes por chico, un año, 1 semilla | Precios +3%, reservas −20%, producto casi igual |
| Salario mínimo de $2,1 millones, más que el sueldo del medio, un año, 10 semillas | Sueldo real +23 a +26% el primer mes; al año, precios +194 a +241% y desempleo +4 a +9 puntos |

Todo lo de la tabla se midió con el dólar fijo, como arrancaba antes. También esto: si se saca el IVA y ningún dueño baja sus precios, en dos de tres semillas las reservas de dólares se agotan cerca del final del año, el Banco Central devalúa y los precios terminan más altos que con IVA. Con las reglas de siempre, que pasan la baja a los precios, no se llegó a devaluar.

También lo comparamos con una crisis real, con depósitos retenidos, bonos y devaluación. **Se parece solo en parte:** el producto, el sueldo real y las importaciones caen, pero menos que en la realidad, y la inversión sube cuando en la realidad cayó fuerte.

## Con agentes de IA

**Sacar el IVA, un año, con agentes reales.** Seis corridas del mismo pueblo; la tabla muestra las cuatro primeras. Entre una y otra se corrigieron las preguntas, así que no son tres repeticiones iguales. Después de la tercera se sacó todo lo que sugería qué hacer, y en la cuarta cada uno contestó lo que quiso:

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

**Un impuesto a la riqueza, tres veces.** Juntó entre 40 y 45 millones de los 77 que habría juntado si todos pagaran.

**Un cartel en el súper: 30% menos en asado, por cinco días.** Diciembre de 2026, la primera corrida con la conexión propia del juego y una cuenta real, con Opus 5.6. Una sola vez, así que muestra que anda, no un resultado firme.

| Mientras duró | Con el cartel | Sin el cartel |
|---|---|---|
| Casas que fueron al súper | 33 | 32 |
| Asado y otros cortes, en kg | 432 | 323 |
| Lo que vendió el súper | $ 19 M | $ 18 M |

Se enteraron 53 personas: 16 pasaron por la puerta, 27 lo vieron al comprar, 6 trabajan ahí y a 4 se lo contaron. Hicieron algo distinto 15, y 9 casas fueron al súper por eso. Casi todas iban a ir igual esa semana: el cartel cambió cuánto llevaban, no cuántas iban.

Muchos dijeron que no porque ya tenían carne en casa, y ahí apareció un problema del motor: algunas casas guardan 20, 30 o más de 40 kilos de asado. La IA razonó bien sobre un dato que no es creíble. Se corrigió después: una casa ya no compra más comida de la que puede comer. Esta corrida es anterior a ese arreglo.

Esa corrida también encontró un error que las pruebas simuladas no habían visto: si alguien iba a comprar de más cuando la oferta ya había terminado, el juego se trababa. Está corregido y tiene su prueba.

**Sacar el IVA, un año, en un pueblo de 1.000 habitantes.** Diciembre de 2026, dos corridas con una cuenta real, en grupos y con el modelo más liviano (Haiku 5.5). Entre una y otra cambió el trazado del pueblo, así que no son dos repeticiones iguales: muestran que anda con esa cantidad de gente, no un resultado firme. Cada dato compara, al cabo del año, con el mismo pueblo sin el cambio.

| | 1.ª corrida | 2.ª corrida |
|---|---|---|
| Deuda del Estado en pesos | +$ 1.036 M | +$ 980 M |
| Ganancia de las empresas, sin inflación | +$ 329 M | +$ 326 M |
| Lo que recauda el Estado | −21% | −21% |
| Producto del mes, sin inflación | +8,2% | +10% |
| Dólares guardados por los hogares | +71% | +78% |
| Reservas en dólares | −24% | −22% |
| Precio del dólar | +9,0% | +7,9% |
| Desempleo | de 2,6% a 0,8% | de 2,6% a 0,4% |
| Índice de precios | +2,2% | +1,7% |
| Veces que se frenó el tiempo para preguntar | 24 | 27 |
| Respuestas | 1.622 | 1.749 de 1.750 pedidas |
| Personas que cambiaron algo con su plata | 36 | 34 |

En las dos, el índice de precios terminó apenas por encima del pueblo con IVA, con el dólar más caro. Qué parte fue por el cambio y qué parte por lo que decidió cada uno no se separó acá: está en el informe de cada corrida.

**Lo que se aprendió sobre cómo contestan los agentes.**
- Suenan parecidos. En la última corrida casi no hubo frases repetidas entre personas (8 de 334), pero muchas se repetían a sí mismas de una vez a la otra.
- Tienden al medio. Ante la baja del IVA, muchos negocios contestaron «paso la mitad».
- Se pegan a cualquier número que ya figure en la pregunta. Por eso nunca se les muestra el que saldría de una regla.

## Veinte situaciones que nadie previó

Se eligieron veinte cosas que podrían pasar y se armaron a mano con las piezas de hoy (`node pruebas/situaciones.js`). El motor las corre un mes, al lado del mismo pueblo sin eso.

| | Cuántas |
|---|---|
| Se arman enteras (un paro de colectivos, un rumor sobre un banco, la luz solo cuatro horas por día) | 7 |
| Se arma una parte (una película que se filma dos semanas) | 2 |
| Solo se pueden contar: la gente se entera y opina, pero no hay con qué hacerlas (una feria, una billetera perdida, el fiado del bar) | 11 |

| Pieza que falta | En cuántas |
|---|---|
| Cosas con dueño y lugar, que se dan, se pierden o se rompen | 5 |
| Usar el tiempo de otra manera: ir a un lugar, faltar, trabajar unos días | 5 |
| Ponerse de acuerdo entre varios y hacer algo juntos | 4 |
| Vender algo nuevo: un puesto, un oficio, un producto | 4 |
| Prometer y deber entre dos personas, sin un banco | 1 |
| Permitir o prohibir el uso de una cosa | 1 |

La primera vez se armaban enteras 5, en parte 3, y 12 solo se podían contar. La diferencia son dos piezas nuevas: un lugar que anda a medias y algo que se pierde.

**Límites.** Las veinte las eligió quien hace el juego, así que la cuenta orienta y no es una estadística. Y están armadas a mano: dice qué puede el motor, no si la IA lo encuentra sola.

De paso aparecieron dos cosas que el juego aceptaba sin que pasara nada: cerrar unos días un lugar que cobra una vez por mes, y un pago con un nombre que no existe. Las dos están corregidas.

## Pueblos más grandes

Sin IA, con las reglas del juego, en una computadora común de 6 GB. Diciembre de 2026.

| Personas | El motor, por día del juego | Armar el pueblo en pantalla | Cuadros por segundo |
|---|---|---|---|
| 157 | 20 a 30 milésimas de segundo | sin medir | sin medir |
| 400 | 79 | sin medir | sin medir |
| 500 | sin medir | 5,5 segundos | 35 |
| 1.000 | 248 | 25 segundos | 24 |

**Lo que tarda el motor, antes y después de dejar de recorrer a todos.** Un año entero, tres semillas (7, 11 y 23), en otra computadora que la de la tabla de arriba (un servidor de 2,1 GHz, una sola tarea a la vez): estos números se comparan entre sí, no con aquellos. 27 de diciembre de 2026.

| Personas | Antes, por día del juego | Ahora | Un año, ahora |
|---|---|---|---|
| 157 | 5,5 milésimas de segundo | 4,5 | 1,6 segundos |
| 500 | 19,4 | 12,1 | 4,4 segundos |
| 1.000 | 54,4 | 26,5 | 9,7 segundos |

Antes, con seis veces más gente el día tardaba diez veces más: para saber si alguien conocía a otro en una empresa, o a quién podía pedirle una mano, se miraban todos los vínculos del pueblo. Ahora cada persona tiene a mano los suyos, y el tiempo crece casi igual que la gente. **El pueblo da exactamente lo mismo**: el estado completo se comparó cada treinta días y al final del año, con las tres semillas y los tres tamaños, y no cambió ni un número. Nada de eso se guarda en el pueblo (`node pruebas/indices.js`).

Lo que todavía crece más rápido que la gente, con 1.000 personas: las amistades nuevas, que una vez por mes comparan a todos con todos (3,8 milésimas de segundo por día en promedio, un 12%), y contar los empleados de cada lugar (0,8). Hasta 1.000 no se nota; con 5.000 sí.

Un pueblo de 1.000 ocupa unos 5 MB al guardarse. Cuánto consume la IA con esa gente está al final, en «Cuánto consume».

**La calle.** Cada persona y cada auto mira solo lo que tiene cerca, así que el costo crece con la gente que anda y no con el tamaño del pueblo. Con 1.000 personas, de 7 a 10 de la mañana (hasta 249 caminando a la vez), calcular la calle pasó de 12 a 6 milésimas de segundo por cuadro, y el pueblo se mueve exactamente igual que antes del cambio. Un día entero con 1.000 personas y la semilla 7: nadie se toca, ningún viaje se corta (`node pruebas/calles.js 7 1 1000`, unos cinco minutos). El pueblo de 157 pasa lo mismo con las semillas 3, 5, 7, 11 y 23.

La prueba del día entero con 1.000 personas se repitió con el trazado de manzanas grandes y dio bien. Los tiempos de esa primera tabla y los de la calle son anteriores a ese trazado y a juntar las casas, y no se volvieron a medir.

**Las casas, juntas.** Los edificios se armaban con unas 800 mallas chicas, contando las que quedan fuera de cámara, y ahora con una por material; la sombra sigue siendo un bulto por zona. En ocho fotos, de día y de noche y con 300 personas caminando, cambia a lo sumo el 0,015% de los puntos. Puede ser la gente, que no siempre queda idéntica de una corrida a otra; no se comprobó. Sin gente en la calle, con una versión anterior del medidor y otro ángulo de la esquina, las ocho dieron 0,000%. Con 1.000 personas, en una computadora común con placa integrada, 29 de diciembre de 2026, una corrida con las dos versiones por turnos (`node pruebas/medidor.js --contra`):

| Vista | Pedidos de dibujo por cuadro | Milésimas por cuadro | Turnos en que tardó menos |
|---|---|---|---|
| Calle | 503 → 263 | 75 → 68 | 8 de 8 |
| Esquina | 365 → 211 | 67 → 56 | 7 de 8 |
| Barrio | 802 → 292 | 95 → 73 | 8 de 8 |
| Desde arriba | 758 → 276 | 87 → 70 | 8 de 8 |

Con la cámara subiendo de la calle a la vista de arriba y bajando, donde todas las casas cambian de detalle a la vez, el cuadro que más tardó dio 109 antes y 106 ahora (un solo recorrido por versión): no aparece un tirón nuevo. Con 400 personas y 48 noches con obras, el juego usó unos 20 MB más de memoria que antes (402 contra 383, una sola medición aparte del medidor).

Los tiempos esperan a que la placa termine cada cuadro, así que dan más que jugando: valen para comparar, no para sacar los cuadros por segundo.

## La economía sola

Un año de partida con el motor sin la vida ni el clima enchufados, al lado del juego completo. Semillas 7, 11 y 23, sin IA. 27 de diciembre de 2026.

| | 157, sola | 157, completo | 1.000, sola | 1.000, completo |
|---|---|---|---|---|
| Personas al final | 157, 157, 157 | 161, 160, 157 | 1.000, 1.000, 1.000 | 981, 973, 969 |
| Producto del último mes, sin inflación (miles) | 76, 89, 72 | 78, 81, 81 | 522, 497, 502 | 475, 460, 474 |
| Índice de precios | 99, 91, 101 | 108, 99, 110 | 86, 90, 88 | 95, 120, 97 |
| Desempleo | 0%, 0%, 0% | 0%, 0%, 0% | 5,5%, 7,3%, 6,2% | 3,0%, 2,0%, 1,9% |
| Reservas (miles) | 5,8, 14,1, 5,8 | 1,3, 6,9, 1,4 | 71, 54, 59 | 47, 33, 42 |

Las dos cierran las cuentas todos los días y nadie queda con la cuenta bajo cero. **No tienen por qué dar igual:** sin la vida nadie se enferma, nadie viaja, nadie nace ni se va, y todos gastan como el promedio. Con 1.000 personas hay más desempleo; una parte se explica porque quien no consigue trabajo no se va del pueblo, pero no se midió cuánto. Con 1.000 personas, un día tardó entre 15 y 19 milésimas de segundo sola y entre 24 y 30 completo, con otras pruebas corriendo a la vez.

Separar las partes no movió los números del juego: un año con 157, 500 y 1.000 personas y las semillas 7, 11 y 23 da el mismo pueblo que antes, dato por dato.

## Cambios técnicos

Cada uno probado solo, al lado del mismo pueblo sin eso, con una semilla (`node pruebas/piezas.js 7`). Muestra que la pieza hace lo que dice, no lo que pasaría en la realidad.

| Cambio | Qué se movió |
|---|---|
| Lámparas que gastan la mitad | Las casas pagan 50% menos de luz |
| Paneles para el 60% de la luz | El embalse queda en 81%, contra 32% |
| Una máquina que hace rendir más a la peluquería | Cortarse el pelo sale 32% menos |
| La metalúrgica usa menos insumos | Compra 40% menos afuera |

## La automatización, un año

«Con la misma gente, cada empresa produce 30% más», y se llega de a poco en 12 meses. Solo con las reglas del juego, sin decisiones, contra el mismo pueblo sin el cambio. Tres semillas, a los 12 meses.

| | Semilla 7 | Semilla 11 | Semilla 23 |
|---|---|---|---|
| Producto del mes, sin inflación | +29% | +27% | +21% |
| Índice de precios | −20% | −16% | −20% |
| Sueldo promedio, sin inflación | +11% | +11% | +9% |
| Lo que se lleva la gente del súper | +7% | +7% | +9% |
| Desempleo | igual | igual | igual |

**Límite.** Que nadie pierda el trabajo lo dicen las reglas de este modelo, no la realidad: una empresa despide si trabaja muy por debajo de lo que puede o si pierde plata varios meses. Con IA, eso lo decide quien dirige cada una.

## Cuánto consume

| Qué | Consultas | Tokens |
|---|---|---|
| Preguntarle una vez a todo el pueblo, en grupos | unas 6, más otras 6 para pasarlo al juego | sin medir por separado |
| Preguntarle una vez a todo el pueblo, de a una persona | unas 180 | unas seis veces más texto que en grupos |
| Un cartel de cinco días, en grupos, con Opus 5.6 | 18 | 102 mil: US$ 0,69 |
| Otro cartel de cinco días, en un pueblo donde falta trabajo, con las dos lecturas del texto | 19 | 113 mil: US$ 0,79 |
| Un experimento de un año, en grupos | entre 27 y 54 | entre 185 y 282 mil; puede llegar a 500 mil |
| Un año sin IVA en un pueblo de 1.000 personas, en grupos, con Haiku 5.5 | 193 | 2,7 millones: US$ 0,68 |
| Lo mismo, otra vez, con el trazado de hoy | 212 | 3,0 millones: US$ 0,76 |

Las cinco primeras filas son del pueblo de 157 personas. En las dos del pueblo de 1.000 se cuenta toda la corrida: leer el punto de partida y el cambio, y el año. Casi cuatro de cada diez de esos tokens los escribió la IA, que es lo más caro. A los precios de Opus 5.6, esa misma cantidad de texto serían entre US$ 27 y 30; no se probó.

Se midió con Claude. Con otro proveedor puede variar.

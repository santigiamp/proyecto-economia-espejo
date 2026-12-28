# Economía Espejo

Subtítulo: «El juego de la micro y la macro». En inglés, The Mirror Economy Game.

Juego gráfico en 3D que modela la economía de un pueblo. Es tres cosas a la vez: un juego, una emulación lo más fiel posible con gente libre de decidir, y una propuesta a futuro para probar decisiones antes de tomarlas. Hoy no predice.

## Cómo hablar y escribir
- Con el usuario, siempre en español rioplatense, también en los avances. En el juego, español claro, sin jerga.
- El juego se llama «Economía Espejo» y el subtítulo va literal. El botón dice «Play» y «Pausar».

## Cómo se trabaja con el usuario
- **Pide en general.** No tiene por qué saber qué archivos, pruebas o ayudantes hacen falta: eso se resuelve sin preguntarle.
- **Ante un pedido grande, primero investigar.** Usar al interrogador, al tester y al revisor cuando convenga, sin esperar a que los pida, y buscar una solución general en vez de ir caso por caso.
- **Preguntarle solo lo que cambia el juego o la economía.** En palabras simples, con un ejemplo y una recomendación, todas las preguntas juntas y no de a una. Lo técnico se decide sin consultarlo.
- **Las pruebas las hace siempre el tester**, no quien programó. Se le dice qué tiene que cumplir el juego, no cómo se hizo el cambio: no tiene que conocer el contexto de quien programa.
- **Avanzar por partes que anden**, con un commit en cada una.
- **Al final, contarle en pocas líneas** qué cambió, qué puede probar en pantalla y qué quedó dudoso.

## Rumbo
**El orden está en `docs/PLAN.md`**, en diez etapas, cada una con lo que falta y cuándo está lista. El centro: escribís con tus palabras qué pasa y ves qué hace cada persona, al lado del mismo pueblo donde eso no pasó. Una idea nueva que no ayude a la etapa en curso se anota en `docs/RUMBO.md` y no se programa todavía, salvo que el usuario lo pida. Lo que se mide va a `docs/MEDICIONES.md`, no al README. El repositorio va a ser público: el README se escribe para quien llega por primera vez.

Las conductas pasan de a una de reglas escritas a decisiones de cada agente, con lo que tiene y lo que sabe. Queda fijo lo material, lo que no se elige y las reglas de juego. La lista y el orden están en `docs/RUMBO.md`: no sumar conductas fijas nuevas si puede decidirlas alguien. El juego se piensa para jugarse siempre con IA; las reglas sin conexión son el respaldo.

## Reglas del juego
- **Neutral.** Sin bienestar, caritas ni juicios. No se mide pobreza ni se pone una línea. El Censo cuenta y registra, no clasifica.
- **Nada inventado.** Todo texto sobre un cambio sale de comparar el pueblo con su copia sin el cambio. Lo que en otras copias no se repite se dice como casualidad.
- **Lo que se ve coincide con lo que pasa.** Gente, stock, gráficos y fichas leen el mismo motor. Con quién movió plata cada uno está en «Relaciones», sin arcos sobre el mapa.
- **Se escribe con palabras.** «Qué hacer», el punto de partida y lo que se quiere probar son siempre una caja de texto con ejemplos, nunca listas, botones ni formularios. La IA lo arma con piezas generales, el juego comprueba que cada cantidad esté dicha y muestra qué entendió antes de hacerlo.
- **Pantalla despejada.** Sin carteles sobre el mapa ni avisos de cada pago. Poco scroll, pocos deslizadores.
- **En un experimento no se ve correr el tiempo.** El mapa se oscurece y se aclara con el resultado (`oscurece` en `app.js`).
- **Tiempo.** Un solo ritmo, lento, con día y noche. Para apurar, solo un mes o un año. La gente camina despacio.
- **Gráficos hacia adelante.** Empiezan cuando se empieza a jugar o el día del cambio, con hoy en el medio. La secuencia completa se ve al terminar un experimento.
- **Relaciones.** La ficha dice qué es cada uno para el otro (familia, amistad, trabajo). No explica a quién le pide ayuda: eso solo pasa.
- **Ficha.** «Hablarle» es para pedir con palabras y dice quién contesta. «Cómo decide» separa lo que decide el lugar de lo que le pone el Estado.
- **Un solo pueblo en modo libre.** Existe solo el presente: nada de «el que siguió sin el cambio» (`elOtro` en `app.js`). La comparación es de los experimentos.
- **Sociedad hipotética.** El pueblo no está en ningún país. No nombrar países, provincias ni ciudades reales en textos, comentarios, README ni commits. Solo quedan los enlaces a las fuentes.
- **Terreno llano.** Precios en pesos, con fuente o marcados como estimados.
- El sacerdote no cobra sueldo: vive de donaciones, con lo mínimo. El personaje del autor tiene rasgos fijos que no se pueden cambiar (están en el código). Los guiños no se explican en ningún cartel.
- Siempre nacional: no hay selector de municipio o provincia.
- **Todo lo que existe tiene un origen.** Alguien lo encargó, alguien lo pagó y alguien lo hizo, o vino de afuera y se pagó en dólares. No aparecen casas, calles ni terrenos solos.
- **Nada sale de la nada, y las cuentas las cierra el motor.** Lo que no se produce en el pueblo viene de afuera, y solo si quien lo quiere tiene con qué pagarlo. Quien tiene trabajo trabaja en un lugar que existe en el pueblo, con todo lo que esa actividad implica (gente, insumos, costos, ventas). Cada elemento va desacoplado de los demás: se puede sacar uno sin que el resto deje de cerrar.
- Quien juega puede darle una orden a cualquiera (`ordenes.js`), pero la orden respeta las leyes, la plata y las reglas del banco como todo lo demás.
- La computadora manda. El celular se mantiene si no limita.

## Agentes de IA
- **Tres capas que no se mezclan.** La ficha de cada persona (`p.fi`, se edita en «Cómo es»), la cultura compartida (palancas `cu_*`, donde 50 es como hoy, y el texto libre `W.culx`, en el panel «Cultura») y las leyes. Una ley no puede tocar la cultura, y la cultura no obliga ni multa.
- La IA propone y el motor dispone: la IA devuelve reglas y pasa a decisiones lo que dijo cada uno, `revisa`, `decide` y `decidenP` dejan pasar solo lo que existe, y el texto que explica una ley lo arma `leeRegla`, no la IA.
- **La pregunta no sugiere nada y el juego no elige ningún número.** A cada persona se le cuenta el hecho y su situación, en cifras, y contesta con sus palabras. Pasarlo al juego es otra consulta, que solo copia. Una conducta nueva se agrega en la segunda, nunca en la primera.
- **Sirve cualquier proveedor.** En los textos se dice «la IA», nunca una marca. La clave nunca llega al navegador.
- Se pregunta solo ante un clic, nunca en bucle. Todo lo que escribe la IA entra como texto escapado (`escapaHtml`).
- Sin una IA conectada, el juego anda igual con sus reglas de siempre.
- **Ninguna prueba gasta plata.** Las pruebas usan IA simulada. Una corrida con una cuenta real se hace solo si el usuario la pide.

## Cómo está hecho
Página estática, sin compilación. Three.js está copiado en `tres/biblioteca/`, y el servidor local usa el paquete oficial de Anthropic (`npm install`). Se abre con `npm start`, en el puerto 8765. Son scripts clásicos que **comparten el ámbito global**: un nombre repetido entre dos archivos rompe todo. El orden está en `index.html`. En la raíz quedan solo `index.html`, `README.md`, este archivo, `package.json` con su lock, `.gitignore`, `.env.ejemplo` y `LICENSE` (licencia MIT): lo demás va en su carpeta, y un archivo nuevo también. Los textos de abajo nombran cada archivo sin la carpeta. Los `Worker` se piden desde la raíz (`pantalla/futuros.js`), pero lo que carga `futuros.js` y el `import` del 3D en `app.js` salen de su propia carpeta (`../motor/`, `../tres/`).

**Cada carpeta, salvo `servidor/`, tiene su propio `CLAUDE.md` con el detalle: leerlo antes de planear o cambiar algo ahí**, aunque el cambio parezca chico o se haya llegado por el mapa del código.

| Carpeta | Qué hace | Leer también |
|---|---|---|
| `motor/` | La economía: qué hay, de quién es, qué pasa cada día | |
| `vida/` | Cómo es la gente: carácter, vínculos, salud, fiestas, ratos, fe. Se enchufa al motor | `motor/CLAUDE.md` |
| `clima/` | Tormentas, heladas, sequías. Se enchufa al motor | |
| `agentes/` | Qué se le pregunta a la IA y cómo pasa al juego lo que contesta | |
| `servidor/` | El servidor local, que habla con el proveedor de IA | `agentes/CLAUDE.md` |
| `pantalla/` | Paneles, fichas, experimentos e informe | `agentes/CLAUDE.md`, si es un experimento, un hecho o algo de la IA |
| `pueblo/` | El mapa sin dibujo: lugares, calles, tránsito e interiores | |
| `tres/` | El dibujo en 3D. No decide nada | `pueblo/CLAUDE.md`, si es sobre calles, casas o movimiento |
| `pruebas/` | El mapa del código y las pruebas. El juego no los usa | |

- Quién depende de quién y cómo sigue la separación del motor: `docs/ARQUITECTURA.md`.
- 1 casilla del mapa = 6 metros. x va al este, z al sur, y hacia arriba.
- `A` es el pueblo que se juega y `B` la copia sin el cambio. `W` es cualquiera de los dos.
- 1 en el motor = `Motor.PESO` pesos.
- **Fronteras:** el motor es solo la economía: no sabe que existen la vida, el clima, la IA ni la pantalla, y lo que necesita saber lo pregunta (`motor/preguntas.js`). `agentes/` anda sin pantalla. En el pueblo escriben solo `motor/`, `vida/` y `clima/`, y la plata la mueve solo el motor. `mapa.js --revisa` lo comprueba. Una ley, un hecho, un cambio técnico o una cosa nueva se suma como pieza, sin tocar el resto (`docs/CONTRIBUTING.md`). Las que faltan están en `docs/PIEZAS.md`: al sumar una, se saca de ahí.
- **Lo ajeno se anota.** Un modelo, una imagen, una tipografía o una biblioteca que no se hizo acá va con su origen y su permiso en `docs/CREDITOS.md`, en el mismo cambio.
- **El motor no nombra a los lugares de este pueblo.** No se escribe `'bar'` ni `W.a.super`, sino `PAPEL.bar` y `W.a[PAPEL.super]`. Los datos de cada empresa van en `motor/datos.js`.
- Un archivo nuevo del motor, de la vida o del clima va en `index.html` y en la lista de `pantalla/futuros.js`, en el mismo orden.
- El azar sale de `tiraDado` y `azarFijo`, así que la misma semilla da lo mismo. No usar `Math.random` en el motor.
- La plata no aparece ni desaparece: `Motor.revisaLasCuentas(W)` tiene que dar casi cero después de cualquier cambio.

## Cómo se edita y se prueba

@docs/CODIGO.md

- Editar con reemplazos que comprueben que el texto aparece una sola vez.
- **Antes de tocar algo, preguntarle al mapa del código:** `node pruebas/mapa.js nombre` dice dónde está y quién lo usa; con un número al final, hasta dónde llega el cambio; `.dato` dice quién lo lee y quién lo escribe; con un archivo, qué toma de otros y quién lo usa.
- **Después de cada edición: `node pruebas/calidad.js`** (un segundo). Si falla, se arregla lo nuevo; no se sube la medida.
- **Al terminar un cambio: `node pruebas/todas.js`** (unos quince minutos). Una conducta nueva suma su prueba en `pruebas/`, y si cambia una fórmula o un supuesto principal, se actualiza `docs/MOTOR.md`.
- Un cambio del motor se mide con varias semillas y por lo menos un año, mirando `revisaLasCuentas`, reservas y precios.
- Lo visual se mira en pantalla, de día y de noche, en computadora y celular.
- En pruebas, no borrar los experimentos guardados del usuario.
- **Dónde va una regla nueva:** acá solo si vale para todo el proyecto, en una o dos líneas. Lo demás, en el `CLAUDE.md` de su carpeta.

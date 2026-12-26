# Proyecto Economía Espejo

### El juego de la micro y la macro

**Un juego y un emulador de economías.** Podría llegar a ser el gemelo digital de una ciudad entera, con datos reales, donde ensayar cambios de política económica, iniciativas privadas o cambios sociales y culturales antes de vivirlos. Es AI native: a cada habitante lo encarna un agente de inteligencia artificial.

![El pueblo de día, visto desde arriba](docs/capturas/pueblo.jpg)

La idea es ver la economía completa: cómo lo que decide cada persona termina moviendo al conjunto, y cómo lo que pasa en el conjunto le vuelve a cada persona. Lo que solemos llamar «la macro» (precios, producto, desempleo, reservas) sale de sumar todas esas decisiones chicas.

## Cómo funciona

- **Cada habitante es único.** Tiene su familia, su casa, su trabajo, sus gustos y su forma de pensar.
- **Decide por su cuenta.** Nadie le dice qué hacer ni qué opciones tiene: elige desde su lugar, con la plata que tiene y con lo que sabe.
- **Un motor económico hace las cuentas.** Sueldos, precios, impuestos, créditos, dólares: cada peso que alguien gasta le llega a otro.
- **Todo se escribe con palabras.** Contás cómo es el lugar y qué querés probar: una ley, un impuesto, una máquina que hace el doble de trabajo, una oferta en el súper. No hay un menú de opciones.
- **Siempre se compara.** El mismo pueblo sigue con el cambio y sin el cambio, y un informe muestra qué fue distinto y qué dijo cada persona.

## Para qué sirve

Hoy, para aprender economía mirándola funcionar.

Más adelante, para probar antes de decidir: un municipio que ensaya una medida antes de votarla, una empresa que mira qué provoca en su ciudad si se instala, un aula que discute con el resultado a la vista.

## En qué está hoy

Para eso falta mucho. Hoy es un pueblo inventado, de entre 157 y 1.000 habitantes, que no está en ningún país y tiene precios en parte estimados. **No predice la realidad**, no da la respuesta correcta ni defiende una postura. Sirve para hacerse mejores preguntas y encontrar efectos que uno no había pensado.

Es un proyecto en desarrollo. Más abajo dice [qué no hace bien todavía](#lo-que-todavía-no-hace-bien) y [qué falta para una economía espejo real](#hacia-una-economía-espejo-real).

![El pueblo con mil habitantes](docs/capturas/mil.jpg)

## Cómo se usa

Al abrirlo todavía no hay pueblo: están el territorio, la iglesia, la plaza y las primeras calles de tierra.

![El comienzo, antes de que haya pueblo](docs/capturas/comienzo.jpg)

**1. Contás cómo es el pueblo.** Con tus palabras: «500 personas que viven del campo, casi sin industria», «falta mucho trabajo», «los precios suben rápido y casi no quedan dólares». Si no escribís nada, arranca un pueblo que anda. Un problema no es un número puesto a mano: algo pasó en los meses de antes, y el juego lo cuenta.

![Elegir el punto de partida](docs/capturas/partida.jpg)

De lo que contás sale cada persona, con su casa, su familia y su trabajo. Se empieza en el día de hoy, con la técnica de hoy.

**2. Escribís qué querés que pase.** Una ley, una regla o cualquier hecho:

- «Se elimina el IVA»
- «La inteligencia artificial llega al trabajo: en un año, con la misma gente, cada empresa produce 30% más»
- «El súper pone en la puerta un cartel con 30% menos en asado, por cinco días»
- «Corre el rumor de que va a faltar aceite»
- «Se perdonan todas las deudas»

La IA lo arma con las piezas del motor y te muestra qué entendió antes de empezar. Si no dijiste cuánto, te lo pide. Si algo no se puede hacer, lo dice.

![Escribir un experimento con palabras](docs/capturas/experimento.jpg)

**3. Cada uno decide.** Quien se entera, porque lo vio o porque se lo contaron, contesta desde su lugar. Puede cambiar su día, gastar distinto, contárselo a alguien, no cumplir una ley o no hacer nada. También deciden los negocios, los bancos y quien dirige el Banco Central.

**4. Mirás qué se separó.** El pueblo se copia el día del cambio: uno sigue con eso y el otro sin eso. El informe compara las cuentas de los dos, y repite el cambio en diez copias con otra suerte para separar el efecto de la casualidad.

![Informe de un experimento](docs/capturas/informe.jpg)

Después lo podés repetir con lo que ya decidió cada uno, sin decisiones o preguntándoles de nuevo. Los experimentos quedan guardados en tu navegador, y cada uno se puede bajar en un archivo que otra persona abre y vuelve a correr. El pueblo no se guarda: cada vez que abrís el juego empieza uno nuevo, en el día de hoy.

**Modo libre.** El pueblo sigue su vida y vos intervenís. Tocás a una persona, una casa, el súper o la plaza, y en **Qué hacer** escribís qué querés que le pase: «que cambie de trabajo», «una tormenta», «un bono de 100 mil pesos para cada casa». En **Hablarle** se lo pedís, y puede decirte que no.

![Escribirle al Gobierno qué hacer](docs/capturas/que-hacer.jpg)

## Quiénes viven ahí

Cada persona sale con su propia ficha: de dónde viene, qué le gusta, qué piensa, qué quisiera y en qué se contradice. Se puede cambiar con tus palabras, hablarle, seguirla por la calle y entrar a su casa.

| Una persona | Una casa, de noche |
|---|---|
| ![La ficha de una persona](docs/capturas/ficha.jpg) | ![Una casa por dentro, de noche](docs/capturas/casa.jpg) |

Alrededor hay empresas, negocios de barrio con dueño propio, dos bancos, Banco Central, Gobierno, Congreso, escuela, hospital, iglesia, campo, puerto y represa. Con más gente el pueblo crece en manzanas, del centro hacia afuera, y se abren lugares de trabajo además de casas. **Lo que se ve es lo que pasa en las cuentas:** si alguien va al súper, baja su plata, baja la góndola y sube su despensa.

| La plaza y la iglesia | El pueblo de noche |
|---|---|
| ![La plaza, con la iglesia enfrente](docs/capturas/plaza.jpg) | ![El pueblo de noche](docs/capturas/noche.jpg) |

| La avenida, a la altura de la gente | Una mañana cualquiera |
|---|---|
| ![La avenida, con los comercios y la plaza](docs/capturas/calle.jpg) | ![Gente caminando por la vereda, frente a la iglesia](docs/capturas/vereda.jpg) |

La cámara se maneja con W, A, S, D y el mouse; la rueda acerca y aleja.

## Las ideas que lo ordenan

- **Se cuenta el hecho, no la conducta.** A la gente se le dice qué pasó y cuál es su situación. Nada más.
- **La IA propone y el motor dispone.** Solo ocurre lo que se puede: si no hay plata, no se compra; si no hay vacante, no se consigue el trabajo.
- **El juego no inventa números.** Si alguien no dijo cuánto, se le pregunta a esa misma persona.
- **La plata no aparece ni desaparece.** Cada pago sale de alguien y le llega a alguien, y una auditoría lo comprueba.
- **Todo lo que existe tiene un origen.** Alguien lo encargó, alguien lo pagó y alguien lo hizo, o vino de afuera y se pagó en dólares.
- **Es neutral.** Muestra qué pasó, sin puntajes ni juicios.

## Hacia una economía espejo real

Entre un pueblo inventado y el espejo de una ciudad de verdad hay un camino largo. Lo que falta, a grandes rasgos:

- **Que nadie tenga que programar de antemano lo que hace la gente.** Que cada cosa tenga dueño y testigos, que se pueda combinar cualquier acción y que haya quien haga cumplir las leyes.
- **Escala.** Pasar de mil habitantes a una ciudad, sin que aparezca nada solo.
- **Datos reales.** Que otro lugar se arme con una ficha: su gente, sus precios, sus empresas y su trazado, con la fuente de cada dato a la vista.
- **Medir contra lo que pasó.** Hasta que un cambio conocido no dé en el modelo algo parecido a lo que dio en la realidad, no sirve para predecir.

Dónde está escrito:

- [El plan](docs/PLAN.md): las etapas, qué necesita cada una y cuándo está lista.
- [El rumbo](docs/RUMBO.md): las ideas y el porqué.
- [De pueblo a ciudad](docs/CIUDAD.md): cómo llegar a 50.000 habitantes.
- [Cómo funciona el motor](docs/MOTOR.md): las fórmulas, los supuestos y cómo revisar las cuentas, para economistas e investigadores.

## Qué se vio hasta ahora

Con agentes reales se probaron tres cosas: sacar el IVA (también en un pueblo de 1.000 habitantes), un impuesto a la riqueza y un cartel de oferta en el súper. En [Mediciones](docs/MEDICIONES.md) está qué dio cada corrida, con las fallas que mostró.

## Lo que todavía no hace bien

- Con una cuenta real se probó solo Claude. Los demás proveedores, y describir el lugar con palabras, se probaron con respuestas simuladas.
- Un pueblo de 1.000 personas tarda unos 25 segundos en armarse y anda menos fluido.
- Todos tienen casa: todavía no se puede empezar con gente en la calle.
- Los agentes suenan parecidos entre sí y tienden a respuestas intermedias.
- El desempleo reacciona poco a los cambios.
- Cuánto reacciona cada uno a un precio, un sueldo o una tasa, cuando decide una regla, es un supuesto y no una medición.
- La aseguradora y la empresa de electro y autos pierden plata aunque nada cambie.
- No hay delito, justicia ni sindicatos. Los experimentos con menos Estado muestran solo una parte.
- Las mediciones viejas no se repitieron con el motor de hoy.

## Probarlo en tu computadora

Hace falta [Node 22](https://nodejs.org) o más nuevo y un navegador con WebGL 2. Desde la carpeta del repositorio:

```bash
npm install
```

```bash
npm start
```

Después abrí <http://localhost:8765>. El juego anda así nomás, con reglas escritas y sin gastar nada. Para que decida la gente, falta conectar una IA.

### Conectar la IA

Usás la que quieras: **Claude, cualquier otro proveedor o un modelo en tu propia computadora**. Se elige en un archivo `.env`, que no se sube al repositorio:

```bash
cp .env.ejemplo .env
```

Los pasos para cada caso están en [Conectar una IA](docs/CONECTAR.md). En el juego, **Menú → Conexión con la IA** dice si anda, cuánto va gastado y cuál es el tope.

## Sumarse

Si el juego te dice que algo no se puede armar, encontraste una pieza que falta, y la puede programar cualquiera, con su propia IA. La [guía para colaborar](docs/CONTRIBUTING.md) muestra una de punta a punta.

Si trabajás en economía, educación, tecnología o políticas públicas, interesa tu mirada: ¿qué probarías primero?

## Cómo está hecho

HTML, CSS y JavaScript, sin compilación. El 3D usa Three.js, que se baja de internet al abrir. Un servidor chico en tu computadora sirve el juego y habla con la IA. El azar parte de una semilla, así que una partida sin IA se puede repetir igual.

| Carpeta | Qué hay |
|---|---|
| [`motor/`](motor) | La economía: personas, empresas, bancos, Estado, leyes y el paso del tiempo |
| [`agentes/`](agentes) | Qué se le pregunta a cada persona y cómo se pasa al juego lo que contesta |
| [`servidor/`](servidor) | El servidor local y la conexión con cada proveedor de IA |
| [`pueblo/`](pueblo) | El mapa, quién va adónde y los edificios por dentro |
| [`pantalla/`](pantalla) | Menús, fichas, gráficos, experimentos e informes |
| [`tres/`](tres) | El pueblo en 3D |
| [`pruebas/`](pruebas) | El mapa del código y las pruebas |
| [`docs/`](docs) | Los documentos y las capturas |

`npm test` corre todas las pruebas en unos minutos, con una IA simulada que no gasta nada. Necesita Chrome.

Programado con [Claude Code](https://claude.com/claude-code).

## Licencia

Es de uso libre, con [licencia MIT](LICENSE): se puede usar, copiar, cambiar y compartir, también con fines comerciales, dejando el aviso de autoría. Se entrega como está, sin garantías.

## Y una pregunta para el final

En muchos países, el censo nacional pasa casa por casa más o menos cada diez años. Entre uno y otro hay encuestas, pero le preguntan a una muestra.

¿Y si algún día cada persona tuviera un agente propio que la representara, y se le pudiera consultar seguido, de forma anónima y solo si quiere? Quizás una sociedad podría probar una regla en un modelo antes de vivirla, y organizarse un poco mejor. También habría que resolver quién cuida esos datos, quién hace las preguntas y quién decide qué es «mejor».

Qué sé yo. Por ahora es un juego.

---

**Un aviso sobre el costo.** Sin IA, con las reglas del juego, es gratis. Con IA, las consultas se pagan con tu cuenta de la API del proveedor, que va aparte de cualquier plan mensual, salvo que uses un modelo en tu propia computadora. Un cartel de cinco días en el súper costó US$ 0,69, y un año del pueblo de 157 personas usa entre 185 y 282 mil tokens, a veces hasta 500 mil. Con 1.000 personas, un año usó unos 3 millones: US$ 0,76 con el modelo más liviano, y con uno más grande sería muchas veces más. Los planes Max de Claude traen créditos de API por mes, que se activan en claude.ai; no medimos cuánto cubren. El juego frena en US$ 10 hasta que cambies ese tope, y consulta solo cuando apretás un botón que lo dice.

# Proyecto Economía Espejo

![Economía Espejo. El juego de la micro y la macro](docs/capturas/logo.png)

**Un juego y un emulador de economías.** Podría llegar a ser el gemelo digital de una ciudad entera, con datos reales, donde ensayar cambios de política económica, iniciativas privadas o cambios sociales y culturales antes de vivirlos. Es AI native: a cada habitante lo encarna un agente de inteligencia artificial.

La idea es ver la economía completa: cómo lo que decide cada persona termina moviendo al conjunto, y cómo lo que pasa en el conjunto le vuelve a cada persona. Lo que solemos llamar «la macro» (precios, producto, desempleo, reservas) sale de sumar todas esas decisiones chicas.

## Para qué sirve

Hoy, para aprender economía mirándola funcionar.

Más adelante, para probar antes de decidir: un municipio que ensaya una medida antes de votarla, una empresa que mira qué provoca en su ciudad si se instala, un aula que discute con el resultado a la vista.

## Cómo se usa

Al abrirlo todavía no hay pueblo: están el territorio, la iglesia, la plaza y las primeras calles de tierra.

**1. Contás cómo es el pueblo.** Con tus palabras: «500 personas que viven del campo, casi sin industria», «falta mucho trabajo», «los precios suben rápido y casi no quedan dólares». Si no escribís nada, arranca un pueblo que anda. Un problema no es un número puesto a mano: algo pasó en los meses de antes, y el juego lo cuenta.

De lo que contás sale cada persona, con su casa, su familia y su trabajo. Se empieza en el día de hoy, con la técnica de hoy.

**2. Escribís qué querés que pase.** Una ley, una regla o cualquier hecho:

- «Se elimina el IVA»
- «La inteligencia artificial llega al trabajo: en un año, con la misma gente, cada empresa produce 30% más»
- «El súper pone en la puerta un cartel con 30% menos en asado, por cinco días»
- «Corre el rumor de que va a faltar aceite»
- «Se perdonan todas las deudas»

La IA lo arma con las piezas del motor y te muestra qué entendió antes de empezar. Si no dijiste cuánto, te lo pide. Si algo no se puede hacer, lo dice.

**3. Cada uno decide.** Quien se entera, porque lo vio o porque se lo contaron, contesta desde su lugar. Puede cambiar su día, gastar distinto, contárselo a alguien, no cumplir una ley o no hacer nada. También deciden los negocios, los bancos y quien dirige el Banco Central.

**4. Mirás qué se separó.** El pueblo se copia el día del cambio: uno sigue con eso y el otro sin eso. El informe compara las cuentas de los dos, y repite el cambio en diez copias con otra suerte para separar el efecto de la casualidad.

Después lo podés repetir con lo que ya decidió cada uno, sin decisiones o preguntándoles de nuevo. Los experimentos quedan guardados en tu navegador, y cada uno se puede bajar en un archivo que otra persona abre y vuelve a correr. El pueblo no se guarda: cada vez que abrís el juego empieza uno nuevo, en el día de hoy.

**Modo libre.** El pueblo sigue su vida y vos intervenís. Tocás a una persona, una casa, el súper o la plaza, y en **Qué hacer** escribís qué querés que le pase: «que cambie de trabajo», «una tormenta», «un bono de 100 mil pesos para cada casa». En **Hablarle** se lo pedís, y puede decirte que no.

A cada persona se la puede seguir por la calle y entrar a su casa. La cámara se maneja con W, A, S, D y el mouse; la rueda acerca y aleja.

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
- [Mediciones](docs/MEDICIONES.md): qué dio cada prueba hasta ahora, con sus fallas a la vista.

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

## Cómo se ve

![El pueblo de día, visto desde arriba](docs/capturas/pueblo.jpg)

| El pueblo con mil habitantes | El comienzo, antes de que haya pueblo |
|---|---|
| ![El pueblo con mil habitantes](docs/capturas/mil.jpg) | ![El comienzo: el territorio, la iglesia y la plaza](docs/capturas/comienzo.jpg) |

| Contar cómo es el pueblo | Escribir qué se quiere probar |
|---|---|
| ![Elegir el punto de partida con palabras](docs/capturas/partida.jpg) | ![Escribir un experimento con palabras](docs/capturas/experimento.jpg) |

| El informe | Qué hacer, en modo libre |
|---|---|
| ![Informe de un experimento](docs/capturas/informe.jpg) | ![Escribirle al Gobierno qué hacer](docs/capturas/que-hacer.jpg) |

| Una persona | Una casa, de noche |
|---|---|
| ![La ficha de una persona](docs/capturas/ficha.jpg) | ![Una casa por dentro, de noche](docs/capturas/casa.jpg) |

| La plaza y la iglesia | El pueblo de noche |
|---|---|
| ![La plaza, con la iglesia enfrente](docs/capturas/plaza.jpg) | ![El pueblo de noche](docs/capturas/noche.jpg) |

| La avenida, a la altura de la gente | Una mañana cualquiera |
|---|---|
| ![La avenida, con los comercios y la plaza](docs/capturas/calle.jpg) | ![Gente caminando por la vereda, frente a la iglesia](docs/capturas/vereda.jpg) |

# Proyecto Economía Espejo

### El juego de la micro y la macro

**Un pueblo de entre 157 y 1.000 personas donde cada una puede ser una IA.** Escribís con tus palabras qué pasa, y ves qué hace cada uno, al lado del mismo pueblo donde eso no pasó.

![El pueblo de día, visto desde arriba](docs/capturas/pueblo.jpg)

El motor pone el mundo material: la plata, las cosas y de quién son, el tiempo, las distancias, el clima, las leyes. Adentro, cada persona tiene su historia, su carácter, su familia y su bolsillo, y decide sola con lo que conoce de cerca. Nadie le dice qué hacer ni qué opciones tiene. Lo que solemos llamar «la macro» (precios, producto, desempleo, reservas) sale de sumar todas esas decisiones chicas.

> **Jugar con IA sale caro.** Está pensado para quien ya gasta en IA, digamos alguien con un plan Max de US$ 100 por mes o más. Un cartel de cinco días en el súper costó US$ 0,69, y un año del pueblo de 157 personas usa entre 185 y 282 mil tokens, a veces hasta 500 mil. Con más gente cuesta más. Se cobra por la API del proveedor, que va aparte del plan. **Sin IA, con las reglas del juego, es gratis.** Más abajo está [cómo se paga](#conectar-la-ia).

**Hoy no predice nada.** Es una sociedad inventada, para hacerse preguntas y ver por qué camino viaja un cambio. Es un proyecto en desarrollo: abajo dice qué falta.

## Empezar

Hace falta [Node 22](https://nodejs.org) o más nuevo y un navegador con WebGL 2. Desde la carpeta del repositorio:

```bash
npm install
```

```bash
npm start
```

Después abrí <http://localhost:8765>. El juego anda así nomás, con reglas escritas. Para que decida la gente, falta conectar una IA.

## Conectar la IA

Usás la que quieras: **Claude, cualquier otro proveedor o un modelo en tu propia computadora**. Se elige en un archivo `.env`, que no se sube al repositorio:

```bash
cp .env.ejemplo .env
```

Los pasos para cada caso están en [Conectar una IA](docs/CONECTAR.md). En el juego, **Menú → Conexión con la IA** dice si anda, cuánto va gastado y cuál es el tope.

> **Las consultas se pagan** con tu cuenta de la API del proveedor, salvo que uses un modelo propio. Los planes Max de Claude traen créditos de API por mes, que se activan en claude.ai; no medimos cuánto cubren. El juego frena en US$ 10 hasta que cambies ese tope, y consulta solo cuando apretás un botón que lo dice.

## Cómo se juega

**1. Contás cómo es el pueblo.** Con tus palabras: «500 personas que viven del campo, casi sin industria», «falta mucho trabajo», «los precios suben rápido y casi no quedan dólares». Si no escribís nada, arranca un pueblo que anda. Un problema no es un número puesto a mano: algo pasó en los meses de antes, y el juego lo cuenta.

![Elegir el punto de partida](docs/capturas/partida.jpg)

De lo que contás sale cada persona, con su casa, su familia y su trabajo. Se empieza en el día de hoy, con la técnica de hoy.

**2. Escribís qué querés que pase.** Una ley, una regla o cualquier hecho:

- «El súper pone en la puerta un cartel con 30% menos en asado, por cinco días»
- «Corre el rumor de que va a faltar aceite»
- «Se perdonan todas las deudas»
- «Llega una máquina que hace rendir el doble el trabajo en la metalúrgica, y tarda un año en usarse»
- «Nadie menor de 16 puede tener celular»

La IA lo arma con las piezas del motor y te muestra qué entendió antes de empezar. Si no dijiste cuánto, te lo pide. Si algo no se puede hacer, lo dice.

![Escribir un experimento con palabras](docs/capturas/experimento.jpg)

**3. Cada uno decide.** Quien se entera, porque lo vio o porque se lo contaron, contesta desde su lugar. Puede cambiar su día, gastar distinto, contárselo a alguien, no cumplir una ley o no hacer nada. También deciden los negocios, los bancos y quien dirige el Banco Central.

**4. Mirás qué se separó.** El pueblo se copia el día del cambio: uno sigue con eso y el otro sin eso. El informe compara las cuentas de los dos, y repite el cambio en diez copias con otra suerte para separar el efecto de la casualidad.

Después lo podés repetir con lo que ya decidió cada uno, sin decisiones o preguntándoles de nuevo, y ver todas las corridas juntas. Los experimentos quedan guardados en tu navegador, y cada uno se puede bajar en un archivo que otra persona abre y vuelve a correr. El pueblo no se guarda: cada vez que abrís el juego empieza uno nuevo, en el día de hoy.

![Informe de un experimento](docs/capturas/informe.jpg)

Las diez copias usan solo las reglas del juego, sin IA. También se pueden comparar hasta cuatro mundos a la vez.

**Modo libre.** El pueblo sigue su vida y vos intervenís. Tocás a una persona, una casa, el súper o la plaza, y en **Qué hacer** escribís qué querés que le pase: «que cambie de trabajo», «una tormenta», «un bono de 100 mil pesos para cada casa». En **Hablarle** se lo pedís, y puede decirte que no.

![Escribirle al Gobierno qué hacer](docs/capturas/que-hacer.jpg)

## Quiénes viven ahí

Cada persona sale con su propia ficha: de dónde viene, qué le gusta, qué piensa, qué quisiera y en qué se contradice. Se puede cambiar con tus palabras, hablarle, seguirla por la calle y entrar a su casa.

| Una persona | Su casa, de noche |
|---|---|
| ![La ficha de una persona](docs/capturas/ficha.jpg) | ![Una familia cenando](docs/capturas/casa.jpg) |

Casi todos los mayores de 13 tienen celular. Alrededor hay 27 empresas, dos bancos, Banco Central, Gobierno, Congreso, escuela, hospital, iglesia, campo, puerto y represa. **Lo que se ve es lo que pasa en las cuentas:** si alguien va al súper, baja su plata, baja la góndola y sube su despensa.

| El pueblo de noche | El Congreso |
|---|---|
| ![El pueblo de noche](docs/capturas/noche.jpg) | ![El Congreso por dentro](docs/capturas/congreso.jpg) |

La cámara se maneja con W, A, S, D y el mouse; la rueda acerca y aleja.

## Las ideas que lo ordenan

- **Se cuenta el hecho, no la conducta.** A la gente se le dice qué pasó y cuál es su situación. Nada más.
- **La IA propone y el motor dispone.** Solo ocurre lo que se puede: si no hay plata, no se compra; si no hay vacante, no se consigue el trabajo.
- **El juego no inventa números.** Si alguien no dijo cuánto, se le pregunta a esa misma persona.
- **La plata no aparece ni desaparece.** Cada pago sale de alguien y le llega a alguien, y una auditoría lo comprueba.
- **Es neutral.** Muestra qué pasó, sin puntajes ni juicios.

## Qué se vio hasta ahora

Con agentes reales se probaron dos cambios, sacar el IVA y un impuesto a la riqueza. En [Mediciones](docs/MEDICIONES.md) está qué dio cada corrida, con las fallas que mostró.

## Lo que todavía no hace bien

- Con una cuenta real se probaron solo Claude y un hecho, el cartel del súper. Los demás proveedores, y describir el lugar con palabras, se probaron con respuestas simuladas.
- Un pueblo de 1.000 personas tarda unos 25 segundos en armarse y anda menos fluido.
- Todos tienen casa: todavía no se puede empezar con gente en la calle.
- Los agentes suenan parecidos entre sí y tienden a respuestas intermedias.
- El desempleo reacciona poco a los cambios.
- Cuánto reacciona cada uno a un precio, un sueldo o una tasa, cuando decide una regla, es un supuesto y no una medición.
- La aseguradora y la empresa de electro y autos pierden plata aunque nada cambie.
- No hay delito, justicia ni sindicatos. Los experimentos con menos Estado muestran solo una parte.
- Las mediciones viejas no se repitieron con el motor de hoy.

## Hacia dónde va

A una simulación donde nadie tenga que programar de antemano lo que hace la gente. Falta que cada cosa tenga dueño y testigos, que se pueda combinar cualquier acción, que haya quien haga cumplir las leyes, y que otro lugar se arme con una ficha.

- [El plan](docs/PLAN.md): las etapas, qué necesita cada una y cuándo está lista.
- [El rumbo](docs/RUMBO.md): las ideas y el porqué.
- [Cómo funciona el motor](docs/MOTOR.md): las fórmulas, los supuestos y cómo revisar las cuentas, para economistas e investigadores.
- [De pueblo a ciudad](docs/CIUDAD.md): cómo llegar a 50.000 habitantes.

## Sumarse

Si el juego te dice que algo no se puede armar, encontraste una pieza que falta, y la puede programar cualquiera, con su propia IA. La [guía para colaborar](docs/CONTRIBUTING.md) muestra una de punta a punta.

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

## Y una pregunta para el final

En muchos países, el censo nacional pasa casa por casa más o menos cada diez años. Entre uno y otro hay encuestas, pero le preguntan a una muestra.

¿Y si algún día cada persona tuviera un agente propio que la representara, y se le pudiera consultar seguido, de forma anónima y solo si quiere? Quizás una sociedad podría probar una regla en un modelo antes de vivirla, y organizarse un poco mejor. También habría que resolver quién cuida esos datos, quién hace las preguntas y quién decide qué es «mejor».

Qué sé yo. Por ahora es un juego.

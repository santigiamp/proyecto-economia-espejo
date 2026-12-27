# Cómo colaborar

La idea es que lo que falta lo sume quien lo necesite, con su propia IA si quiere. Cuando el juego contesta que algo no se puede armar, ahí falta una pieza: ese aviso es la mejor lista de tareas.

## Antes de empezar

- [Piezas que faltan](PIEZAS.md) es una lista corta para elegir por dónde empezar.
- [El plan](PLAN.md) dice qué se hace ahora y en qué orden.
- [El rumbo](RUMBO.md) explica por qué.
- [Las reglas del proyecto](../CLAUDE.md) dicen cómo se escribe, se edita y se prueba. Si usás un asistente de IA, dáselas a leer primero.

## Las cuatro condiciones de una pieza nueva

1. **Es general.** Sirve para muchos casos. «Un comercio vende más barato algunos productos» es una pieza; «la oferta de asado del viernes» es un caso.
2. **Pone el hecho, no la conducta.** Dice qué pasa y qué cambia en lo material. Qué hace la gente con eso lo decide cada uno.
3. **La plata cierra.** Cada peso sale de alguien y le llega a alguien. `Motor.revisaLasCuentas` tiene que dar casi cero.
4. **Trae su prueba** en `pruebas/`.

Además, el juego es neutral: cuenta lo que pasó, sin puntajes ni juicios. Y el pueblo no está en ningún país: no se nombran lugares reales.

## Cómo está dividido

| Parte | Qué hace | Qué no puede hacer |
|---|---|---|
| `motor/` | La economía: qué hay, de quién es, qué pasa cada día | No sabe que existen la vida, el clima, la IA ni la pantalla. Lo que necesita saber lo pregunta (`motor/preguntas.js`) |
| `vida/`, `clima/` | Cómo es la gente, y el tiempo que hace. Contestan lo que pregunta el motor | No hacen cuentas: la plata la mueve una función del motor. No se conocen entre sí |
| `agentes/` | Le pregunta a la IA y pasa la respuesta a algo que el motor entiende | No mueve plata, no cambia el pueblo por su cuenta y no usa nada de la pantalla ni del mapa: lo que necesita se le enchufa (`agentes/enchufe.js`) |
| `pantalla/`, `pueblo/`, `tres/` | Lo que se ve | No decide nada de la economía ni escribe en el pueblo: llama a una función del motor (`motor/cambios.js`, `motor/libreta.js`) |

`node pruebas/mapa.js --revisa` avisa si una parte usa algo que no le corresponde o escribe en el pueblo desde afuera del motor, la vida y el clima. Se puede cambiar de IA, o jugar sin ninguna, sin tocar el motor.

## Qué querés agregar

| Querés… | Dónde va | Ejemplo para copiar |
|---|---|---|
| Algo que puede pasar o una ley nueva | Un archivo en `motor/piezas/` | `capacidad.js`: un lugar que anda a medias |
| Un cambio técnico: algo que rinde más o gasta menos | Nada: ya se escribe con palabras (pieza `tecnica`). Si cambia algo que no está en la lista, una línea en `TECN` | `motor/piezas/tecnica.js` |
| Una cosa que la gente lleva encima | Nada: ya se escribe con palabras (pieza `tiene`). Para que venga de entrada, una línea en `COSAS0` | `motor/cosas.js` |
| Otra manera de ser de la gente | Una respuesta a una pregunta de `motor/preguntas.js` | `vida/enchufa.js` |
| Una votación o un sorteo | Un archivo en `motor/piezas/` | La votación de prueba, en `pruebas/piezas.js` |
| Otra manera de generar la población | Una función que devuelva la misma lista de casas y gente que `censo0` | `motor/poblacion.js` |
| Otro oficio o de qué vive el lugar | `RUBROS` y los puestos, en `motor/datos.js` | |
| Otro problema para el comienzo | `CONDS`, en `motor/partida.js` | «Falta trabajo» |
| Otro proveedor de IA | Un archivo en `servidor/` | `otro.mjs` |

**Lo que todavía no se puede sumar como pieza suelta:** un negocio fuera de los cinco rubros de barrio (bar, peluquería, taller, tienda, farmacia) o una institución nueva, con su propia caja, mientras se juega; un grupo que decide en conjunto; alguien sin casa. Las tres están en [el plan](PLAN.md) y necesitan cambiar el motor. Si te interesa una, abrí un issue antes de empezar.

## Un ejemplo de punta a punta: un lugar que anda a medias

La pieza se llama `capacidad`. Permite escribir «se rompió una máquina y la metalúrgica trabaja a la mitad» y es un solo archivo, [`motor/piezas/capacidad.js`](../motor/piezas/capacidad.js):

```js
pieza('capacidad', {
  ia: '{"v":"capacidad","a":[lugares que trabajan],"x":%}: mientras dura, ese lugar puede hacer solo esa parte…',
  falta: 'qué parte puede seguir haciendo',
  lugares: 1,
  limpia: (W, r, o, x) => x >= 0 && x < 100 ? { ...o, x } : 'no se sabe qué parte puede hacer',
  dice: (r, T) => `${T.Q}: puede hacer ${T.nf(r.x)}% de lo que hace siempre.`,
  anda: (W, r, l, f) => quien(W, r.a, r.si).includes(f) ? r.x / 100 : 1
});
```

| Campo | Para qué |
|---|---|
| `ia` | Cómo se pide. Es lo único que lee la IA, y con eso ya la sabe usar |
| `limpia` | Comprueba que se pueda. Si no, dice por qué, en palabras |
| `falta` | Qué hay que preguntarle a quien juega si no dijo cuánto |
| `dice` | Cómo se cuenta en pantalla |
| `anda` | Qué cambia en la economía. Es uno de los enchufes: hay para lo que rinde el trabajo, los días que cierra, los precios, lo que se encuentra en el súper y otros |

Todos los campos y enchufes están explicados al comienzo de [`motor/catalogo.js`](../motor/catalogo.js).

Para que el juego la cargue, el archivo se agrega en dos listas, en el mismo orden: `index.html` y la primera línea de `pantalla/futuros.js`. Y su prueba va en `pruebas/piezas.js`. Nada más: ni la IA, ni la pantalla, ni el resto del motor se tocan.

En ningún lado dice qué va a hacer la gente. Eso sale de lo que decide cada uno al enterarse.

## Cómo trabajar

```bash
npm install
```

```bash
npm start
```

Para saber dónde está algo y quién lo usa:

```bash
node pruebas/mapa.js capacidad
```

Antes de proponer el cambio, todas las pruebas tienen que dar bien:

```bash
npm test
```

Las pruebas usan una IA simulada y no gastan nada. Necesitan Node 22 y Chrome.

## Si encontrás un error en la economía

Las fórmulas y los supuestos están en [Cómo funciona el motor](MOTOR.md). Si es sobre un experimento, adjuntá el archivo de **Repetirlo o compartirlo**: así cualquiera lo puede volver a correr. Contá qué esperabas, qué pasó, con qué cambio y cuánto tiempo dejaste correr. Si sabés de dónde sale un número mejor que el que usa el juego, poné el enlace a la fuente. En el juego, **Supuestos y fuentes** dice cuáles tienen fuente y cuáles son estimados.

## Con qué licencia

El proyecto tiene [licencia MIT](../LICENSE). Lo que sumes queda con esa misma licencia. Si traés algo que no hiciste vos (un modelo, una imagen, una tipografía, una biblioteca), tiene que tener un permiso que deje compartirlo, y se anota en [Créditos y permisos](CREDITOS.md).

## Qué no subir

Claves, el archivo `.env`, ni datos de personas reales.

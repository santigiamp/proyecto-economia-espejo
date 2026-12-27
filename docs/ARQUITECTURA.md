# Cómo está armado, y hacia dónde va

Para entender de qué partes está hecho el juego, cuál depende de cuál y qué falta para que el motor sea solo económico. No hace falta saber programar.

La idea: **el motor es la economía, y todo lo demás se le enchufa.** La IA, la pantalla, el mapa, el dibujo en 3D y también la vida de la gente. Un enchufe es un lugar previsto para conectar algo. Si no hay nada conectado, el motor sigue andando.

## 1. Hoy

```
   tres/       el dibujo en 3D
     │
     ▼
   pueblo/     el mapa: calles, casas, por dónde camina cada uno
     ▲
     │
   pantalla/   paneles, fichas, experimentos
     │
     ▼
   agentes/    le pregunta a la gente con IA y entiende lo que contesta
     │
     ▼
   motor/      la economía
     ▲
     │         contestan lo que el motor pregunta
   vida/       carácter, vínculos, salud, fiestas, ratos, fe
   clima/      tormentas, heladas, sequías
```

Las flechas dicen quién necesita a quién. Además, todos leen el motor. El motor no necesita a ninguno.

| Parte | Qué usa de las otras | Anda sola |
|---|---|---|
| `motor/` | Nada | Sí, sin nada enchufado: `node pruebas/economia-sola.js` |
| `vida/` | 123 del motor | Con el motor |
| `clima/` | 20 del motor | Con el motor |
| `agentes/` | 86 nombres del motor y 13 de la vida | Sí, con el motor: `node pruebas/ia-sin-pantalla.js` |
| `pueblo/` | 27 del motor, 5 de la vida y 1 del clima | Con el motor |
| `tres/` | Del mapa y del motor, solo para mirar | No: dibuja lo que hay en el mapa |
| `pantalla/` | 232 del motor, 19 de la vida, 2 del clima, 83 de `agentes/` y 22 del mapa | No: es la que junta todo |

Los números son del 27 de diciembre de 2026.

**Lo que ya se vigila.** `node pruebas/mapa.js --revisa` falla si:
- el motor usa algo de la vida, del clima, de la IA, de la pantalla o del navegador;
- la vida usa algo del clima, o al revés;
- `agentes/` usa algo de la pantalla, del mapa o del dibujo;
- alguien de afuera escribe en el pueblo. Quien quiere cambiar algo se lo pide al motor con una función.

Ese último control sigue los nombres por el código, pero no lo ve todo: un dato que se guarda en otro lado y se cambia después se le puede escapar.

**Lo que ya se enchufa:** la vida y el clima (`motor/preguntas.js`), las leyes, los hechos y los cambios técnicos (`motor/piezas/`), y lo que la IA le avisa a la pantalla (`agentes/enchufe.js`).

**Lo que todavía está pegado:**
- Un rubro nuevo obliga a tocar muchos lugares (parte 3).
- Las acciones que se le pueden hacer a cada uno están en `pantalla/acciones.js`. Sin pantalla, la IA decide pero no puede usar esas acciones.
- El pueblo lleva encima anotaciones que son para mostrar: los cambios hechos, las fotos de cada semana, los pagos del día. No se sacaron porque los experimentos guardados las traen adentro. Están juntas en `motor/libreta.js`.

## 2. La vida, enchufada al motor

El motor no sabe qué es una amistad, una enfermedad ni una fiesta. Cuando necesita saber algo, pregunta. Cada pregunta trae una respuesta simple, que vale si no hay nadie que conteste:

| El motor pregunta | Contesta | Sin nada enchufado |
|---|---|---|
| ¿Quién puede trabajar hoy? | La salud, los viajes | Todos los que tienen trabajo |
| ¿Qué quiere consumir esta casa? | Los gustos, las fiestas | La canasta de siempre, según las edades |
| ¿Quién ayuda a esta casa si no llega? | Los vínculos, la parroquia | Nadie |
| ¿A quién conoce quien busca trabajo? | Los vínculos | A nadie: se toma al que mejor cumple |
| ¿Hoy se trabaja? | El calendario | De lunes a viernes |
| ¿Qué tiempo hace? ¿Algo se rompió? | El clima, los percances | Bueno, y nada se rompe |
| ¿Cuánto gasta y cuánto guarda? | El carácter | El promedio de todos |

Están todas en un archivo, `motor/preguntas.js`. La vida las contesta en `vida/enchufa.js`, y el clima, en `clima/clima.js`.

Cuando en la vida pasa algo que cuesta plata, la vida se lo pide al motor: nació alguien, murió alguien, se fue, chocó. El motor hace las cuentas: la herencia, el seguro, el puesto que queda libre.

**Se juega igual que antes.** El juego enchufa siempre la vida y el clima, y con la misma semilla da los mismos números que cuando estaba todo junto. Lo que se gana es poder correr la economía sola, cambiar cómo es la gente sin tocar las cuentas, y más adelante darle menos detalle a quien no se está mirando en una ciudad grande.

### Lo que decidió el autor

1. **Nacer y morir** pasan en la vida, y el motor hace las cuentas. Sin la vida enchufada, la población queda quieta.
2. **Enfermarse** es vida. El hospital, sus sueldos y lo que cobra son motor.
3. **La fe y quién va a misa** son vida. La caja de la parroquia es motor, como la de cualquier otro lugar.
4. **El clima** va aparte de los dos. Le avisa al campo cuánto rinde y a la gente si llueve.
5. **El carácter al gastar:** el motor recibe solo dos números por casa, cuánto gasta de lo que entra y cuánto de lo guardado, y no sabe por qué son esos.

### Lo que sigue pegado

- **Los datos viajan juntos.** El pueblo guardado (`W`) lleva en el mismo lugar lo de la economía y lo de la vida, porque los experimentos guardados lo traen así. La vida cambia algunos datos de una persona o una casa sin pasar por el motor, como lo que estudió. La plata, no: siempre la mueve el motor.
- **Las palancas están todas en la lista de supuestos del motor** (`motor/supuestos.js`), también las de cultura, fiestas y enfermedad.
- **La rutina de compras** (`rutina.js`), **lo que cada uno lleva encima** (`cosas.js`) y **lo material de un hecho** (`hecho.js`) quedaron en el motor: deciden cuándo se compra, quién tiene internet y qué cambia de precio.
- **`mapa.js --revisa` mira nombres, no datos.** Falla si el motor llama a algo de la vida. Si el motor leyera un dato que es de ella, no lo ve.

## 3. La ficha de empresa: un rubro nuevo en un solo archivo

Hoy, lo que hay que saber de la peluquería está repartido en **18 tablas de `motor/datos.js`**: su nombre, su dueña, el sueldo, los insumos, la caja del comienzo, el banco, cuánta luz usa, de qué rubro es. Además, `motor/compras.js` tiene una cuenta escrita para ella: qué parte de su plata gasta cada casa en cortarse el pelo. Y el edificio está en `pueblo/` y en `tres/`.

La propuesta es que todo eso sea **una ficha por empresa**, y que el motor arme las tablas leyéndolas. Una carpintería sería un archivo, `motor/empresas/carpinteria.js`, que contesta estas preguntas:

| Pregunta | Por ejemplo |
|---|---|
| Cómo se llama y de qué rubro es | Carpintería, oficios |
| Qué hace y cuánto puede hacer cada persona | Muebles y aberturas: 14 por mes |
| Qué necesita para hacerlo, y de dónde | Madera: del corralón o de afuera. Luz |
| Quién se lo compra y por qué | Las casas, para reponer un mueble. Las constructoras, para cada casa nueva |
| Quiénes trabajan y cuánto ganan | Dos carpinteros |
| Con qué arranca | Una caja, un banco, las máquinas |
| Qué pasa si falta | Los muebles se traen de afuera |
| Cómo se ve, si alguien ya lo dibujó | Si no dice nada, un local común con su cartel |

Los números de ejemplo son inventados para mostrar la forma: cada uno necesita su fuente. La ficha completa, con las de conducta y las de reglas, está en [CIUDAD.md](CIUDAD.md).

**Lo más difícil no es la ficha, es quién compra.** Hoy cada casa reparte su plata con una cuenta que nombra uno por uno al bar, la ropa, la peluquería y el taller. Mientras eso no sea una lista abierta, una carpintería existiría, pero nadie le compraría.

## 4. Los pasos, en orden

Cada paso se puede entregar solo, y el juego anda después de cada uno. «Los mismos números» quiere decir que, con la misma semilla, el pueblo de un año después es idéntico al de antes.

| | Paso | Cómo se comprueba |
|---|---|---|
| Hecho | La IA anda sin pantalla | `pruebas/ia-sin-pantalla.js` |
| Hecho | Solo el motor escribe en el pueblo | `mapa.js --revisa` |
| 1 | Pasar la peluquería a una ficha. El motor arma las 18 tablas leyéndola | Los mismos números, con tres semillas |
| 2 | Pasar las demás empresas | Los mismos números, después de cada una |
| 3 | Que las casas compren según una lista que sale de las fichas | Los mismos números con las empresas de hoy |
| 4 | **Sumar la carpintería, que no existe**, con un solo archivo | La plata cierra un año con tres semillas; le compran, y si se saca el archivo vuelven los números de antes |
| Hecho | Partir los archivos mezclados en vida y economía, sin mover nada de carpeta | Los mismos números |
| Hecho | Que el motor pregunte en vez de llamar a la vida, una pregunta de la tabla por vez | Los mismos números con la vida enchufada |
| Hecho | Mudar la vida y el clima a sus carpetas y sumar esa frontera a `mapa.js --revisa` | El control falla si el motor nombra algo de la vida |
| Hecho | Correr la economía sin la vida | `pruebas/economia-sola.js`: un año, tres semillas, la plata cierra y nadie queda en rojo sin un préstamo |
| 5 | Pasar las acciones de cada uno (`pantalla/acciones.js`) a donde la IA también las encuentre sin pantalla | La prueba de la IA sin pantalla da una orden y se cumple |

**El azar ya es de cada uno.** Acá decía que todo sacaba números de la misma bolsa y que había que darle una a cada parte. No era así: cada sorteo sale de la semilla, el día y un nombre propio, así que sacar una parte no les cambia la suerte a las demás. No hizo falta tocar nada, y lo comprueba `pruebas/economia-sola.js`.

**Lo que no arregla este orden.** Una ciudad de decenas de miles necesita además guardar los datos de forma más compacta y calcular fuera del navegador: es la [etapa 10 del plan](PLAN.md). Tener las partes separadas es lo que permite hacerlo sin reescribir todo. Mejores gráficos no dependen de nada de esto: el dibujo ya está aparte ([GRAFICOS.md](GRAFICOS.md)).

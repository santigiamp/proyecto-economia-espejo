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
   motor/      la economía, y también la vida de la gente
```

Las flechas dicen quién necesita a quién. Además, todos leen el motor. El motor no necesita a ninguno.

| Parte | Qué usa de las otras | Anda sola |
|---|---|---|
| `motor/` | Nada | Sí: casi todas las pruebas lo corren sin pantalla |
| `agentes/` | 99 nombres del motor | Sí, con el motor: `node pruebas/ia-sin-pantalla.js` |
| `pueblo/` | 33 del motor | Con el motor |
| `tres/` | Del mapa y del motor, solo para mirar | No: dibuja lo que hay en el mapa |
| `pantalla/` | 252 del motor, 83 de `agentes/` y 22 del mapa | No: es la que junta todo |

Los números son del 27 de diciembre de 2026.

**Lo que ya se vigila.** `node pruebas/mapa.js --revisa` falla si:
- el motor usa algo de la IA, de la pantalla o del navegador;
- `agentes/` usa algo de la pantalla, del mapa o del dibujo;
- alguien de afuera escribe en el pueblo. Quien quiere cambiar algo se lo pide al motor con una función.

Ese último control sigue los nombres por el código, pero no lo ve todo: un dato que se guarda en otro lado y se cambia después se le puede escapar.

**Lo que ya se enchufa:** las leyes, los hechos y los cambios técnicos (`motor/piezas/`), y lo que la IA le avisa a la pantalla (`agentes/enchufe.js`).

**Lo que todavía está pegado:**
- La vida de la gente está adentro del motor (parte 2).
- Un rubro nuevo obliga a tocar muchos lugares (parte 3).
- Las acciones que se le pueden hacer a cada uno están en `pantalla/acciones.js`. Sin pantalla, la IA decide pero no puede usar esas acciones.
- El pueblo lleva encima anotaciones que son para mostrar: los cambios hechos, las fotos de cada semana, los pagos del día. No se sacaron porque los experimentos guardados las traen adentro. Están juntas en `motor/libreta.js`.

## 2. Qué hay en el motor que no es economía

Son unos 4.400 renglones de 17.500, pero varios archivos están mezclados: una parte es vida y otra es plata.

| Archivo | Lo que es vida | Lo que es economía y se queda |
|---|---|---|
| `ficha.js` | Carácter, gustos, historia, ánimo, recuerdos | Nada |
| `comunidad.js` | Amistades, familia, quién se acerca a quién, quién va a misa | La plata y la comida que pasan de una casa a otra, los donativos |
| `personas.js` | Nacer, crecer, enfermarse, estudiar, viajar, morir | Cuánto consume cada uno, las herencias, irse o llegar al pueblo |
| `percances.js` | El clima, los accidentes, los robos | El valor del auto, los seguros, los arreglos |
| `fiestas.js` | Qué se festeja y a quién se visita | Qué días se trabaja y los feriados, que pone el Gobierno |
| `rutina.js` | A qué hora sale cada uno y qué hace cuando llueve | Qué día compra cada casa |
| `ratos.js` | Guitarra, tejido, plantas | La planta que se compra |
| `cosas.js` | Qué lleva encima cada uno | Lo que cuesta |
| `hecho.js` | Quién se entera de algo y quién se lo cuenta | Lo que ese hecho cambia en lo material |
| `libreta.js` | Lo que se anota para mostrar | Nada |
| `situaciones.js` | Una lista de cosas para probar | Nada: usa el motor desde afuera |

### Cómo quedaría: la vida, aparte

```
   vida/       carácter, vínculos, salud, fiestas, ratos, clima
     │
     │  contesta preguntas y avisa lo que pasó
     ▼
   motor/      casas, trabajo, empresas, bancos, Estado, exterior
```

El motor no sabría qué es una amistad ni una fiesta. Haría preguntas, y cada una tendría una respuesta simple por si no hay nadie que conteste:

| El motor pregunta | Hoy la respuesta sale de | Sin nada enchufado |
|---|---|---|
| ¿Quién puede trabajar hoy? | Salud, viajes | Todos los que tienen trabajo |
| ¿Qué quiere consumir esta casa? | Edad, gustos, fiestas | La canasta de siempre, según las edades |
| ¿Quién ayuda a esta casa si no llega? | Vínculos, parroquia | Nadie |
| ¿A quién conoce quien busca trabajo? | Vínculos | A nadie: se toma al que mejor cumple |
| ¿Hoy se trabaja? | Fiestas, feriados | De lunes a viernes |
| ¿Cuánto rinde hoy el campo? ¿Algo se rompió? | Clima, percances | Lo normal, y nada se rompe |
| ¿Cuánto gasta y cuánto guarda? | Carácter | El promedio de todos |

Y la vida le avisaría al motor lo que tiene consecuencias en plata: nació alguien, murió alguien, alguien se fue, se chocó un auto. El motor haría las cuentas: la herencia, el seguro, el puesto que queda libre.

**Se sigue jugando igual.** El juego enchufa la vida siempre. Lo que se gana es poder correr la economía sola, cambiar cómo es la gente sin tocar las cuentas, y calcular más rápido una ciudad grande dándole menos detalle a quien no se está mirando.

### Lo que decide el autor

La frontera de arriba es una propuesta. Hay cinco cosas que podrían ir de los dos lados:

1. **Nacer y morir.** Mueven herencias, trabajo y escuela. *Propuesta:* que pasen en la vida, y que el motor haga las cuentas. Sin la vida enchufada, la población queda quieta.
2. **La salud.** El hospital y la clínica son economía; enfermarse, no. *Propuesta:* la enfermedad es vida, y el lugar, sus sueldos y lo que cobra son motor.
3. **La iglesia.** Hoy es lo único fijo del juego. *Propuesta:* la fe y quién va a misa son vida; la caja de la parroquia es motor, como la de cualquier otro lugar.
4. **El clima.** *Propuesta:* aparte de los dos. Le avisa al campo cuánto rinde y a la gente si llueve.
5. **El carácter al gastar.** *Propuesta:* el motor recibe solo dos números por casa, cuánto gasta de lo que entra y cuánto de lo guardado, y no sabe por qué son esos.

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
| 5 | Partir los archivos mezclados de la parte 2 en vida y economía, sin mover nada de carpeta | Los mismos números |
| 6 | Que el motor pregunte en vez de llamar a la vida, una pregunta de la tabla por vez | Los mismos números con la vida enchufada |
| 7 | Mudar la vida a su carpeta y sumar esa frontera a `mapa.js --revisa` | El control falla si el motor nombra algo de la vida |
| 8 | Correr la economía sin la vida | Una prueba nueva: un año, tres semillas, la plata cierra y nadie queda en rojo sin un préstamo |
| 9 | Pasar las acciones de cada uno (`pantalla/acciones.js`) a donde la IA también las encuentre sin pantalla | La prueba de la IA sin pantalla da una orden y se cumple |

**Un cuidado con el azar.** Hoy todo saca números de la misma bolsa. Si se saca una parte, a las demás les tocan otros números y el pueblo sale distinto aunque nada más haya cambiado. Antes del paso 8, cada parte necesita su propia bolsa. Ese cambio sí mueve los números una vez, así que va solo, avisado y medido.

**Lo que no arregla este orden.** Una ciudad de decenas de miles necesita además guardar los datos de forma más compacta y calcular fuera del navegador: es la [etapa 10 del plan](PLAN.md). Tener las partes separadas es lo que permite hacerlo sin reescribir todo. Mejores gráficos no dependen de nada de esto: el dibujo ya está aparte ([GRAFICOS.md](GRAFICOS.md)).

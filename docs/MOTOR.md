# Cómo funciona el motor

Para economistas, investigadores y cualquiera que quiera revisar las cuentas. Se puede leer sin saber programar. Es una primera versión: al final dice qué falta documentar.

## En pocas palabras

El juego simula una economía chica, persona por persona. No hay una ecuación para «la inflación» ni para «el empleo»: hay casas que compran, empresas que ponen precios y toman gente, bancos que prestan y un Estado que cobra y paga. Los números grandes salen de sumar lo que hicieron todos.

En economía esto se conoce como **modelo basado en agentes, con contabilidad consistente entre stocks y flujos**. No busca un equilibrio ni supone que alguien conozca el futuro. Cada uno decide con lo que ve: sus precios, su sueldo, lo que le contó un vecino.

**No está calibrado con la historia de ninguna economía y no predice.** Los precios y sueldos de partida se tomaron de valores publicados. Cuánto reacciona cada uno, en cambio, es un supuesto. Sirve para ver por qué camino viaja un cambio y de qué supuestos depende, no para estimar cuánto daría en la realidad.

## Quién decide cada cosa

| | Quién lo resuelve |
|---|---|
| La plata, las cosas, las distancias, el clima, las enfermedades, los accidentes | El motor. No se elige |
| Las leyes, los contratos, las deudas | Rigen hasta que alguien con poder para eso las cambie. Cumplirlas es decisión de cada uno |
| Cuánto gastar, a qué precio vender, a quién tomar, cuánto prestar | Una regla escrita, **o la IA** que hace de esa persona, si está conectada |

La IA nunca toca las cuentas. Dice qué quiere hacer esa persona, con sus palabras. El motor comprueba que se pueda y recién ahí lo hace. Si no hay plata o no hay vacante, no pasa.

Las fórmulas de abajo son las reglas escritas: lo que hace cada uno cuando no decidió otra cosa. La lista de cuáles puede reemplazar ya la IA está en [RUMBO.md](RUMBO.md).

## La plata no aparece ni desaparece

Cada pago tiene dos lados: sale de alguien y le llega a alguien. Pasa siempre por la misma función, `pagaA`, en [`cuentas.js`](../motor/cuentas.js).

Lo que tiene cada uno, menos lo que debe, se calcula así:

| Quién | Patrimonio financiero |
|---|---|
| Casa, empresa o iglesia | depósitos + efectivo + dólares + bonos + lo que le deben − préstamos − hipoteca − tarjeta |
| Banco | reservas + préstamos + bonos − depósitos − lo que le debe al Banco Central |
| Estado | cuenta − deuda − adelantos del Banco Central |
| Banco Central | dólares + adelantos al Estado + préstamos a bancos − reservas de los bancos − cuenta del Estado − billetes |
| Resto del mundo | la contrapartida de los dólares del pueblo |

La auditoría (`Motor.revisaLasCuentas`) comprueba tres cosas y devuelve el mayor desvío que encuentra:

1. lo que tiene cada uno coincide con la suma de todos sus movimientos;
2. los depósitos y préstamos que anota cada banco coinciden con los de sus clientes;
3. sumados todos, dan cero.

En los treinta días del ejemplo de abajo hubo 2.789 pagos y el mayor desvío fue de seis millonésimas de peso: el redondeo de la computadora.

**De dónde sale el dinero.** Un banco que presta crea el depósito, y al devolverse el préstamo ese depósito se borra. El Estado, cuando no le alcanza, vende bonos a los bancos y el resto lo pide al Banco Central, que emite.

### Seguir un peso

```bash
node pruebas/libro.js super 30 7
```

Muestra el libro de una casa, una empresa, un banco o el Estado: quién, cuántos días y con qué semilla. Para el súper, en treinta días:

| Entró | | Salió | |
|---|---|---|---|
| Compras de 46 casas | $ 60,1 M | Compra mayorista | $ 37,0 M |
| Comida para donar | $ 0,3 M | IVA | $ 11,8 M |
| Intereses | $ 0,3 M | Sueldos | $ 5,9 M |
| | | Todo lo demás | $ 6,3 M |
| **Total** | **$ 60,7 M** | **Total** | **$ 61,1 M** |

Salieron unos $ 375 mil más de los que entraron, y su patrimonio bajó justo eso. El mismo comando con `dist` (la distribuidora) dice adónde fue la compra mayorista, y así hasta el final.

Un detalle al leerlo: un préstamo figura como plata que entra, pero no hace más rico a nadie, porque se suma también a lo que debe.

## Las fórmulas principales

Los números entre paréntesis son los que trae el juego. Casi todos se pueden mover desde **Supuestos y fuentes**.

### Cuánto gasta una casa

> gasto del mes = c × ingreso + 7% de lo guardado
>
> c = 0,80 − s × (interés del plazo fijo − inflación esperada)

Gasta 80 de cada 100 pesos que entran. Si el banco paga más de lo que espera que suban los precios, guarda más; si paga menos, gasta más. *s* es 2, y ese ajuste nunca baja *c* más de 18 puntos ni lo sube más de 6. A eso se suma el carácter de cada uno, y *c* queda siempre entre 0,40 y 1,15.

Primero paga lo fijo (alquiler, servicios, transporte). Después, comida. Lo que sobra se reparte entre ropa, salidas, tecnología y arreglos, según sus gustos.

Está en `deSiempre`, en [`criterio.js`](../motor/criterio.js), y en `presupuestoDeCasa`, en [`compras.js`](../motor/compras.js).

### Qué compra en el súper

> cantidad = necesidad × (presupuesto ÷ canasta)^e × (precio relativo)^−0,4

*e* es distinta para cada uno de los 32 productos: 0,1 en la sal y 1,3 en el queso. Con más plata se compra casi la misma sal y bastante más queso. Si un producto se encarece más que el resto, se lleva menos. No se vuelve a comprar lo que quedó en casa.

Está en `compraEnElSuper`, en [`compras.js`](../motor/compras.js).

### Qué espera cada uno de los precios

> espera nueva = espera anterior + 20% × (lo que notó − espera anterior)

Lo que notó sale de comparar su propia canasta con lo que recordaba. En cada compra habla con un vecino al azar y se acerca 12% a lo que espera el otro. Nadie lee el índice oficial para decidir.

Está en `miraPrecios`, en [`compras.js`](../motor/compras.js).

### A qué precio vende una empresa

> precio nuevo = precio anterior + 40% × (precio al que quiere llegar − precio anterior), una vez por semana

El precio al que quiere llegar es su costo más un margen. En el súper:

> (costo mayorista + 38% × [60% sueldos + 10% nafta + 30% costo mayorista]) × (1 + IVA)

Si la góndola se está vaciando, lo sube. En los demás comercios y servicios cada uno tiene su mezcla de sueldos, nafta e insumos de afuera, y cobra más cuando no da abasto. Cuando cambia el IVA no lo pasa todo de golpe: cerca de la mitad de una baja y 95% de una suba.

Está en `PRICE`, `ajustaPreciosDeServicios` y `traslado`, en [`empresas.js`](../motor/empresas.js).

### Cuánto se produce

> trabajo efectivo = gente × días hábiles × máquinas × calles × insumos × técnica × luz, agua y gas

Todo se multiplica: sin luz, de poco sirve tener más gente. Está en `trabajoEfectivo`, en [`mundo.js`](../motor/mundo.js).

### Cuándo una empresa toma o despide

Busca a alguien si trabaja a más del 102% de su capacidad dos meses seguidos y tiene caja. Despide si está por debajo del 58% tres meses seguidos, o si pierde plata tres meses y se queda sin reservas. Entre medio no hace nada.

Quien busca trabajo no se entera de todos los puestos, y un conocido adentro ayuda. Pide casi lo que ganaba y acepta 4% menos cada mes.

Está en `cierraMes`, en [`mes.js`](../motor/mes.js), y en `mercadoLaboral`, en [`trabajo.js`](../motor/trabajo.js).

### Cómo cambia un sueldo

> sueldo nuevo = sueldo × (1 + 85% × inflación que ve en su casa + ajuste por falta o sobra de gente)

El 85% es un punto de partida: cada persona lo arregla con quien la dirige. En pesos casi nunca baja, y nunca queda por debajo del mínimo. Está en `cierraMes`, en [`mes.js`](../motor/mes.js).

### Cuánto presta un banco

> límite = base × (1,15 − 9 × [tasa del préstamo − inflación esperada])

La base son dos meses de ingreso para una casa y 1,2 meses de costos para una empresa. El multiplicador queda entre 0,1 y 1,8. Además, el banco no presta más de lo que le permiten el encaje (10%) y su capital, y corta el crédito si está perdiendo depósitos.

Está en `topeDeDeuda`, `cupoDeCredito` y `pideAlBanco`, en [`pagos.js`](../motor/pagos.js).

### Cuánto vale el dólar

> precio al que tiende = precio inicial × (dólares iniciales ÷ dólares de los últimos 60 días)^0,3

Cada día se acerca un 4% a ese precio, y nunca se mueve más de 2%. Con la mitad de los dólares sube 23%; si sobran, baja con la misma fuerza. El Gobierno también puede fijarlo. Si nadie dirige el Banco Central con IA y las reservas caen al 12% de las iniciales, un dólar fijo salta 35%.

Está en `flota` y `pasaUnDia`, en [`dia.js`](../motor/dia.js).

### Qué se compra afuera

> parte importada = 1 ÷ (1 + [precio de afuera ÷ precio de acá]^6)

A igual precio, mitad y mitad. Si lo de afuera cuesta 20% menos, casi 80%. Está en `parteQueSeTraeDeAfuera`, en [`leyes.js`](../motor/leyes.js).

### Cómo se miden los totales

- **Producto** = consumo de las casas + sueldos públicos + inversión y compras del Estado + exportaciones − importaciones.
- **Índice de precios** = 76% alimentos y artículos del hogar + 12% alquiler + 9% servicios + 3% nafta. Sigue la canasta del juego, no una oficial.
- **Desempleo** = quienes buscan trabajo, sobre quienes trabajan o buscan.

Está en `cierraMes`, en [`mes.js`](../motor/mes.js).

## De dónde sale cada número

| | De dónde |
|---|---|
| Precios de la góndola, dólar, algunos sueldos, jubilación, nafta, boleto, construcción | Valores publicados entre octubre y diciembre de 2026. Los enlaces están en el juego, en **Supuestos y fuentes** |
| Quiénes tienen celular al empezar: 95% desde los 13 años | Supuesto, cerca de un dato: en el mundo tiene celular [el 84% de las personas de 10 años o más](https://www.itu.int/itu-d/reports/statistics/2026/10/13/ff26-mobile-phone-ownership/) |
| Edades de la gente que se suma al elegir un pueblo más grande | Supuesto, orientado por [la población mundial](https://unctad.org/node/43758): cerca de 25% de menores de 15 y 10% de mayores de 65 |
| Las 157 personas y las 27 empresas del comienzo | Inventadas |
| Lugares de barrio en un pueblo más grande: uno cada doce casas nuevas, y cada casa compra en el que tiene más cerca | Supuesto. Bares, peluquerías, talleres, tiendas y farmacias de barrio son negocios aparte: cada uno con su dueño (quien más ganaba entre los que trabajan ahí), su caja y su precio, y compiten con el del centro por cercanía. Al armar el pueblo, lo que había para el rubro se reparte según la gente de cada uno. Almacenes, consultorios, estudios y casas de electrodomésticos son locales de la empresa del centro, con una sola caja y un solo precio. Escuelas, salitas y comisarías de barrio son del Estado. Lo que le compran a un rubro las empresas, el Estado y los turistas va al del centro (`DEFUERA`, estimado). Quienes trabajan en el mismo lugar se cuentan como compañeros al armar amistades |
| Abrir y cerrar un negocio de barrio | Supuesto. Se abre con dos meses de gastos de un negocio de dos personas, que pone la casa dueña. Sin IA: abre uno por mes como mucho, si hay un local libre, un rubro vende más de lo que puede atender y una casa cercana tiene esa plata y a alguien que lo atienda; cierra tras seis meses perdiendo plata con poca caja, o tres sin nadie que atienda. Al cerrar paga lo que debe, el resto vuelve al dueño y su gente queda buscando trabajo |
| Lo que dura una hora en un pueblo más grande | Supuesto. Se alarga según cuánto más lejos queda el trabajo que en el pueblo del comienzo, hasta dos veces y media, para que ir a pie no se lleve el día |
| Cuánto reacciona cada uno: 47 supuestos que se pueden mover y 39 fijos | Estimados. Los 86 están a la vista en **Supuestos y fuentes** |

## Qué no se puede concluir

- **Cuánto daría un cambio en la realidad.** Nunca se comparó con algo que ya haya pasado.
- **Que un resultado chico sea efecto del cambio.** Con tan poca gente, un despido mueve el desempleo casi un punto. Por eso cada experimento se repite en diez copias con otra suerte, y el informe separa lo que se repite de lo que fue casualidad. Esas diez copias usan las reglas escritas, sin IA.
- **Que la IA actúe como una persona.** Sus agentes suenan parecidos y tienden a respuestas intermedias ([qué se vio](MEDICIONES.md)).

**Lo que todavía no está en el modelo:** trabajo sin registrar y por cuenta propia, gente sin vivienda, delito y justicia, sindicatos, empresas nuevas fuera de los rubros de barrio (un vecino puede abrir un bar, una peluquería, un taller, una tienda o una farmacia), mercadería propia de cada negocio (venden lo del día: solo el supermercado lleva góndola), más de una provincia o país, y cambios de una generación a otra.

**Fallas conocidas:** el desempleo reacciona poco, y la aseguradora y la empresa de electro y autos pierden plata aunque nada cambie. No se midió cuánto cambia cada resultado al mover cada supuesto.

## Cómo repetir una prueba

El azar parte de una semilla: la misma semilla y las mismas reglas dan siempre lo mismo. Hace falta Node 22; estas pruebas no usan IA ni gastan nada.

| Comando | Qué hace |
|---|---|
| `node pruebas/motor.js 7` | Corre un año con varios cambios (sin IVA, dólar fijo) y comprueba que la plata cierre. El 7 es la semilla |
| `node pruebas/economia-sola.js 7` | La economía sin la vida ni el clima, un año: la plata cierra y nadie queda en rojo sin un préstamo |
| `node pruebas/partida.js 7` | Lo mismo con cada punto de partida |
| `node pruebas/poblacion.js 400 7` | Un pueblo de 400 personas |
| `node pruebas/locales.js 600 7` | Los lugares de barrio de un pueblo de 600 personas: negocios con dueño, locales y lugares del Estado, y abrir y cerrar uno |
| `node pruebas/vacios.js 7` | El mismo pueblo, cada vez sin uno de los 25 lugares que el motor espera: que ande, que la plata cierre y que lo que vendía se traiga de afuera o no se consiga |
| `node pruebas/ausentes.js 7` | Quien se va del pueblo se lleva solo los dólares que hay: las reservas no quedan bajo cero y lo que no pudo llevarse queda en el banco (`W.aus`), sin ser de ninguna casa, hasta que haya dólares |
| `node pruebas/obras.js 11` | Quien paga una obra con la plata justa no queda con la cuenta bajo cero |
| `node pruebas/obrafina.js 11` | Toda obra se termina aunque un mes falte muy poco, sin pagar de más; al cerrar puede quedar sin pagar hasta medio centavo |
| `node pruebas/justo.js 7` | A quien le falta solo un redondeo para un pago no se le saca la tarjeta ni se le da un préstamo; a quien le falta de verdad, sí |
| `node pruebas/compara.js carpetaA carpetaB` | Herramienta: corre el motor de dos carpetas con la misma semilla y dice desde qué día y por qué pago se separan |
| `node pruebas/nolugar.js 7` | Una ley que nombra un lugar que el pueblo no tiene no se acepta callada: `Motor.revisa` avisa que ese lugar no está |
| `node pruebas/piezas.js 7` | Cada cosa que se puede cambiar, por separado |
| `node pruebas/libro.js gob 30 7` | El libro de alguien |

### Repetir el experimento de otra persona

Al terminar un experimento, **Repetirlo o compartirlo** guarda un archivo con el pueblo del día del cambio, qué cambió, qué decidió cada uno y los resultados. Quien lo reciba lo abre con **Abrir un experimento desde un archivo** y lo puede correr de tres maneras:

| | Qué muestra |
|---|---|
| Con lo que ya decidió cada uno | Tiene que dar lo mismo, y el juego lo comprueba cuenta por cuenta. No usa la IA |
| Sin decisiones | Qué pasa si todos siguen las reglas escritas. No usa la IA |
| Preguntándoles de nuevo a la IA | Qué cambia si la gente decide otra cosa. Se paga |

Todas las corridas quedan en una tabla, y el juego separa lo que fue para el mismo lado en todas de lo que cambió según lo que decidieron. La gente, el día y la suerte son siempre los mismos. Son las corridas que se hicieron, no todos los resultados posibles.

Sin abrir el juego, `node pruebas/repite.js archivo.json` repite las dos corridas que no usan IA: el pueblo sin el cambio, y con el cambio y las reglas. El archivo es texto (JSON), así que los datos también se pueden leer con otro programa. Si una versión nueva del juego cambia una fórmula, el resultado puede dar distinto, y lo avisa.

## Dónde mirar en el código

| Tema | Archivo |
|---|---|
| Pagos, patrimonio, auditoría y libros de cada empresa | [`cuentas.js`](../motor/cuentas.js) |
| Lo que el motor le pregunta a la vida y al clima, y qué vale si no están | [`preguntas.js`](../motor/preguntas.js) |
| Qué pasa en un día, en orden | [`dia.js`](../motor/dia.js) |
| Cierre de mes: índices, sueldos, empleo | [`mes.js`](../motor/mes.js) |
| Todos los supuestos, con su explicación | [`supuestos.js`](../motor/supuestos.js) |
| Precios, familias y empresas de partida | [`datos.js`](../motor/datos.js) |
| Lugares de barrio: negocios con dueño propio, locales y lugares del Estado; quién trabaja en cada uno, quién le compra, y abrir o cerrar un negocio | [`locales.js`](../motor/locales.js) |
| Lo que se puede cambiar jugando, una pieza por archivo | [`piezas/`](../motor/piezas) |

## Si encontrás algo mal

Contá qué fórmula o número es, qué esperabas y por qué. Si hay una fuente mejor, poné el enlace. La [guía para colaborar](CONTRIBUTING.md) dice cómo.

**Falta documentar así:** vivienda y alquileres, bolsa y dividendos, seguros, salud, educación y ciencia, represa y servicios, bonos y corridas, y ayuda entre vecinos. El código de cada una está en `motor/`, con comentarios.

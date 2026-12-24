# Hacia dónde va

Que lo que pasa en el pueblo salga de lo que decide cada uno desde su lugar: con la plata y las cosas que tiene, lo que sabe, lo que recuerda y a quién escucha. No de una fórmula que ya trae el resultado.

## Qué queda fijo
- **Lo material.** La plata no aparece ni desaparece, no se vende lo que no hay, cada lugar produce hasta donde le dan la gente y las máquinas, nadie está en dos lados a la vez.
- **Lo que no se elige.** El clima, las enfermedades, los accidentes, la edad.
- **Las reglas de juego.** Las leyes, los contratos y las deudas, hasta que alguien con poder para eso los cambie. Cumplirlas o no es decisión de cada uno.

## Qué conductas siguen con reglas escritas
De las que más mueven al pueblo a las que menos, según lo que hace cada una en el motor. El orden es una estimación, todavía no se midió.

| Conducta | Cómo se decide hoy | Qué puede decidir ya el agente | Dónde está |
|---|---|---|---|
| Cuánto gasta cada casa | Una parte de lo que entra, corregida por la tasa y el ánimo, **o el criterio propio de esa casa** | Fijar su criterio: qué parte gasta, cuánto guarda de reserva y en qué | `budget`, `criterio.js` |
| Cuándo una empresa toma o despide | Si trabaja cerca del tope dos meses, busca; si le sobra lugar tres meses, despide, **o el criterio propio de esa empresa** | Fijar su criterio, sumar o recortar puestos y despedir a alguien en particular | `mes.js`, `criterio.js` |
| A qué precio vende cada uno | Sigue sus costos y cuánto se vende | Subir o bajar sus precios | `empresas.js` |
| Qué hace una empresa con lo que gana | Invierte si está cerca del tope; si no, reparte | Qué parte reparte | `meet` |
| Sueldos | Se arreglan entre dos, según el carácter y el momento de la empresa | Pedir, dar o negar un aumento | `trato` |
| En qué ahorra cada casa | Compara el banco con lo que espera que suban los precios o el dólar | Cuánto va a dólares o a efectivo | `hoard` |
| Pedir y dar crédito | Por ingreso, tasa y ánimo | El banco, cuánto presta y a qué margen; la casa, cancelar deuda | `dia.js`, `pagos.js` |
| Buscar o cambiar de trabajo | Compara sueldos entre lo que se entera | Elegir adónde quiere ir | `market` |
| Comprar una casa, un auto, construir | Cuando la plata alcanza | Ponérselo como proyecto (auto) | `housing`, `durables` |
| Ayudar, donar, acercarse a la parroquia | Por vínculos y por lo que sobra | Cuánto ayuda y cuánto dona | `comunidad.js` |
| Cuánto festeja cada casa | Una costumbre, igual para todas | Festejar más, menos o nada | `fiestas.js` |
| Abrir un barrio, asfaltar entre vecinos | Si rinde, si alcanza y según el carácter | Nada | `barrio.js` |
| Tener hijos, mudarse, irse, viajar | Por azar, según edad, plata y ánimo | Ponérselo como proyecto | `personas.js` |
| Sumarse a una corrida | Si ve que otros corren | Nada | `multitudes.js` |

El Gobierno y el Banco Central solo hacen lo que les pide quien juega.

## Cómo pasarlas sin gastar de más
Consultar a cada agente todos los días sería carísimo. Por eso, cuando se le pregunta, cada uno no contesta un número suelto sino **su criterio**, por ejemplo «si me sobra más de un sueldo, guardo la mitad» o «tomo a alguien solo si llevo tres meses sin dar abasto». El motor cumple ese criterio, que es de cada uno, hasta que le pase algo que lo haga pensar de nuevo: perder el trabajo, un salto de precios, un hijo, algo que le contaron. Se pregunta solo a quienes les pasó algo.

Ya está hecho para el gasto de las casas y para cuándo una empresa toma gente. En el experimento de un año, en cambio, todavía se pregunta en dos fechas fijas, a los dos y a los seis meses: el próximo paso es que cada uno decida cuando le pasa algo. Después siguen los precios, el ahorro y los varios mundos, que hoy corren sin agentes. Cada paso se prueba al lado de la regla vieja, con la misma semilla, para ver qué cambia. Sin conexión con Claude, el juego sigue con las reglas de siempre.

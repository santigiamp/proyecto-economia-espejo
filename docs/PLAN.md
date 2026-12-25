# Plan

> Escribís con tus palabras qué pasa, y ves qué hace cada persona, al lado del mismo pueblo donde eso no pasó.

Ese es el centro. El motor pone el mundo material y las reglas; adentro, cada persona es una IA que decide desde su lugar. El porqué de cada cosa está en [RUMBO.md](RUMBO.md). Acá está el orden: qué se hace, de qué depende y cómo se sabe que está listo.

**Filtro para lo nuevo.** Si ayuda a la etapa en curso, entra. Si no, se anota en `RUMBO.md`.

## De un vistazo

| Etapa | Qué se logra | Necesita | Tamaño |
|---|---|---|---|
| **1. Confiar en lo que muestra** | Saber cuánto cuesta y si el resultado se repite | Una IA conectada | Mediano |
| **2. Abrir el proyecto** | Que otros lo usen, lo revisen y sumen piezas | Una parte de la 1 | Chico |
| **3. Jugar hablando** | Todo lo que se hace con botones, pedido con palabras | Nada | Mediano |
| **4. Hechos, dueños y testigos** | Cada cosa tiene dueño y lugar; se sabe quién vio qué | Nada | Grande |
| **5. Acciones libres** | Nadie elige de una lista: combina acciones básicas | 3 y 4 | Muy grande |
| **6. Hacer cumplir y organizarse** | Denuncia, juez, sindicato, árbitros | 4 y 5 | Grande |
| **7. Separar el pueblo del motor** | Otro lugar se arma con su ficha, sin tocar la economía | Conviene la 3 | Muy grande |
| **8. Armar la sociedad y vivirla** | Elegir de qué está hecha y ver qué sale | 5 y 7 | Grande |
| **9. Quién manda** | Comparar formas de gobierno | 6 | Mediano |
| **10. Crecer** | De 160 personas a 1.000, y después a una ciudad | 7 | Muy grande |

El tamaño es una estimación, para comparar una etapa con otra.

**Dos caminos que se pueden hacer a la vez:** el de la gente (3, 4, 5, 6) y el del lugar (7, 10). La 8 los junta. Recién ahí el juego es la simulación completa que describe el rumbo.

**Lo que se hace de fondo, de a una por vez:** pasar a cada agente las conductas que hoy siguen reglas escritas (la tabla está en `RUMBO.md`). Orden: precios, ahorro, reparto de ganancias, crédito, trabajo, vivienda, barrio, hijos y mudanzas, corridas. Cada una se prueba al lado de la regla vieja, con la misma semilla.

---

## 1. Confiar en lo que muestra

**Hecho**
- Una ley con agentes reales, tres veces, y un año sin IVA, otras seis ([qué dio](MEDICIONES.md)).
- El número lo pone cada uno: el juego no completa nada. El dólar lo maneja quien dirige el Banco Central.
- Lo que se quiere probar se escribe con palabras: una regla, una ley o cualquier hecho.
- Se elige con qué problema arranca el pueblo y se sigue cómo va.
- Se conecta cualquier proveedor de IA, con contador y tope de gasto.
- La conexión anda con una cuenta real: un cartel de cinco días costó US$ 0,69 ([qué dio](MEDICIONES.md)).

**Falta**
1. Con la cuenta real, seguir con una ley y después con un año. Anotar cuánto costó cada uno.
2. Medir lo mismo «De a una», con el modelo liviano, y con otro proveedor.
3. Repetir lo del IVA con las preguntas actuales y probar perdonar las deudas, varias veces cada uno.
4. Que las personas no suenen parecidas ni se repitan a sí mismas.
5. Que el desempleo reaccione cuando tiene que reaccionar.
6. Que la aseguradora y la de electro y autos no pierdan plata si nada cambió.
7. Guardar en el repositorio los guiones con los que se mide, y volver a medir la tabla.
8. Que nadie guarde 40 kilos de asado. Hoy todo lo que le queda del presupuesto a una casa va al súper: una pareja de ingresos altos gasta ahí cerca del 40% de lo que gana y se lleva unos 350 kilos de comida por persona y por mes. Lo que pasa de lo que se puede comer tiene que ir a otras compras o al ahorro. Mueve las ventas, el empleo y los precios, así que después hay que volver a medir.
9. Contar al final qué cambió en el conjunto, corto y en palabras comunes; y al tocar a una persona, qué habría hecho sin el cambio.

**Está listo cuando** el mismo cambio, repetido, da resultados parecidos o se sabe por qué no; se sabe cuánto cuesta; y alguien que no conoce el juego lo usa quince minutos sin ayuda y cuenta con sus palabras qué pasó y por qué.

## 2. Abrir el proyecto

**Hecho:** la presentación, la guía para conectar una IA y la [guía para colaborar](CONTRIBUTING.md).

**Falta**
1. **Elegir la licencia.** La decide quien es dueño del proyecto. Sin licencia, otros pueden mirar el código pero no usarlo.
2. Anotar de dónde sale cada modelo 3D, textura y tipografía, y con qué permiso.
3. Revisar que en todo el historial de cambios no haya claves ni datos personales.
4. **Auditoría para economistas:** cada fórmula en palabras y en símbolos, de dónde sale cada número, qué se supone, qué queda afuera y cómo repetir cada prueba con la misma semilla.
5. Una lista corta de piezas que faltan, para quien quiera empezar.

**Está listo cuando** alguien baja el repositorio, conecta su IA y prueba algo suyo sin preguntar nada. Hacerlo público es el último paso y es una decisión aparte.

## 3. Jugar hablando

**Hecho:** en «Qué hacer», cada persona y cada lugar tiene una caja para escribir qué querés que pase, en vez de una lista de opciones (`agentes/hacer.js`). Y la prueba de las veinte situaciones, armadas a mano: 5 enteras, 3 en parte y 12 que solo se pueden contar ([cuáles y qué falta](MEDICIONES.md)).

**Falta**
1. Describir en un solo lugar todas las acciones y consultas del juego. Las acciones de cada ficha ya están juntas en `acciones.js`; faltan las leyes, los experimentos y las consultas.
2. Mover un número que hoy se mueve con un deslizador, también con palabras y desde cualquier lado.
3. Un chat general que use esa lista: «frená las obras y mostrame quién se quedó sin trabajo». Los números de la respuesta salen del motor, nunca de la IA.
4. Ofrecer la misma lista como servidor MCP, para manejar el pueblo desde otro programa.
5. Pasarle las mismas veinte a la IA, para ver si encuentra sola lo que se armó a mano y si avisa lo que no se puede. Después, veinte escritas por otra persona.

**Está listo cuando** todo lo que se puede hacer con un botón se puede pedir con palabras, y se conoce el resultado de las veinte.

## 4. Hechos, dueños y testigos

1. Cada cosa que importa tiene dueño y lugar: autos, plata en casa, mercadería, llaves. Se da, se pierde, se rompe y se encuentra. Una parte ya está. **Es la pieza que más falta: aparece en 6 de las veinte situaciones.**
2. Un registro de hechos: qué pasó, quién fue, a quién le tocó, quién lo vio. La base es `motor/hecho.js`, que hoy lleva un hecho por vez.
3. Lo que cada uno sabe sale solo de lo que vio o le contaron.
4. Lo que alguien quiso y no encontró también queda anotado: qué era, por qué no pudo y cuánto habría pagado (`CIUDAD.md`, punto 3). De ahí van a salir los negocios nuevos.

**Está listo cuando** se le puede preguntar a cualquiera qué sabe de algo que pasó y contesta solo lo que pudo haber visto u oído.

## 5. Acciones libres

1. Un juego chico de acciones: ir, tomar, dar, usar, decir, prometer, romper, trabajar, juntarse, comprar, vender, contratar, prestar. Cada una dice qué hace falta y qué deja.
2. Que un agente encadene varias, y que otros le contesten.
3. **Cosas nuevas, creadas mientras se juega.** Alguien quiere algo que no existe en el pueblo, y la IA escribe dos cosas:
   - una **ficha**: qué es, cuánto cuesta, de dónde viene y qué permite hacer;
   - una **forma**: una receta de piezas, medidas, colores y dónde va (en el suelo, en la mano, sobre una mesa). El juego la dibuja en 3D en el momento.

   El motor revisa que se pueda, cobra y anota de quién es. Se ve solo donde está y solo en quien la tiene. Se genera una vez y queda guardada, así no se paga de nuevo.
   **Primera prueba:** «alguien abre un puesto de flores en la plaza». Tiene que aparecer con dueño, costo y ventas, sin programar nada especial para flores. Esta parte se puede adelantar: no necesita el resto de la etapa.

**Está listo cuando** los dos casos de prueba de `RUMBO.md` (un robo; una sociedad con vínculos muy sueltos) se pueden correr sin escribir ninguna rutina para ellos, y la plata cierra igual.

Es la etapa más difícil: hay que resolver combinaciones que nadie pensó sin que se rompan las cuentas.

## 6. Hacer cumplir y organizarse

1. Denuncia, policía y juez. Quien se entera decide si denuncia, calla, perdona o se cobra.
2. Que varios se pongan de acuerdo: sindicato, huelga, convenio, partidos, asociaciones.
3. Lo que podría reemplazar al Estado: árbitros, seguros, vigilancia por abono (`CIUDAD.md`, punto 10). Si nadie quiere ofrecerlo o pagarlo, no aparece, y eso también es un resultado.

**Está listo cuando** se puede no cumplir una ley y lo que pasa después sale de lo que decidieron los demás.

## 7. Separar el pueblo del motor

1. Una **ficha del lugar**: quiénes viven, qué hay, qué se hace, con qué y dónde queda. Hoy las empresas figuran con nombre propio adentro de la economía.
2. Los tres moldes de `CIUDAD.md` (agente, conducta, regla). Primero se pasa la peluquería, que ya existe, y el pueblo tiene que dar los mismos números. Después la carpintería, que no existe.
3. Que una persona del pueblo pueda abrir un negocio: lo decide, consigue la plata y contrata.
4. Reglas por capas: municipio, provincia y país, cada una con lo que puede decidir y cobrar.
5. Trabajo por cuenta propia y sin registrar, casas sin título y servicios compartidos.

**Está listo cuando** un segundo lugar bien distinto se arma solo con su ficha.

## 8. Armar la sociedad y vivirla

1. Elegir al empezar cuánta gente vive, qué instituciones hay, qué valores comparten y qué tan parejo arranca cada uno. También contarlo con palabras.
2. Rasgos y costumbres que se pueden mover en todo el pueblo: más generoso, más individualista.
3. La noche, con negocios de verdad. El trabajo que agota. Ideas, arte y costumbres que llegan de afuera.

**Está listo cuando** dos sociedades armadas distinto, con el mismo hecho, se pueden comparar persona por persona.

## 9. Quién manda

Quién puede dictar reglas, quién las frena y qué le pasa a quien no cumple. Con eso se comparan una república, una monarquía, un partido único o un gobierno desde afuera; un ejército regular o vecinos armados; precios puestos por el Estado o planificación completa; el perdón periódico de deudas del antiguo Israel o topes a la acumulación. Son pruebas que se quieren hacer, no resultados que se escriben: ninguna debería necesitar una rutina propia.

**Está listo cuando** cambiar de forma de gobierno es cambiar reglas y cargos, sin tocar el motor.

## 10. Crecer

1. Llegar a 1.000 personas y volver a medir cuánto tarda y cuánto consume.
2. Comparar preguntarles a todos con preguntarle a una muestra, en el pueblo de hoy.
3. Guardar los datos de forma más compacta y calcular por barrios, para ir hacia 50.000.
4. Mucho después, una ciudad con datos reales y anónimos. Antes hay que comprobar que el modelo reproduce algo que ya pasó.

El detalle está en [CIUDAD.md](CIUDAD.md).

---

## Por dónde seguir

La primera prueba con una cuenta real y las veinte situaciones ya están hechas. El orden que sigue sale de lo que mostraron:

1. **La despensa de las casas** (etapa 1, punto 8). Es chico, y hoy tuerce lo que la gente decide.
2. **Cosas con dueño y lugar** (etapa 4, punto 1). La pieza que más falta, y la base de las otras.
3. **El puesto de flores** (etapa 5, punto 3). Prueba a la vez vender algo nuevo y dibujarlo mientras se juega.
4. **La lista única de acciones** (etapa 3, punto 1). La usan el chat, los agentes y quien colabore.
5. **Usar el tiempo y juntarse** (etapa 5, puntos 1 y 2). Aparecen en 5 y en 4 de las veinte.

La licencia se puede elegir en cualquier momento.

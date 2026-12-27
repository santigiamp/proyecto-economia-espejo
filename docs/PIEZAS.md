# Piezas que faltan

Una lista corta para quien quiera sumar algo y no sepa por dónde empezar. Sale de [las veinte situaciones](MEDICIONES.md#veinte-situaciones-que-nadie-previó): hoy 7 se arman enteras, 2 en parte y 11 solo se pueden contar. Cada pieza de acá destraba alguna.

Cómo se hace una pieza, con un ejemplo completo, está en la [guía para colaborar](CONTRIBUTING.md). El tamaño es una estimación. Antes de empezar cualquiera, abrí un issue contando cuál vas a hacer: así no se pisan dos personas.

## Para empezar: un archivo y su prueba

Entran con lo que el motor ya ofrece, sin tocar el resto.

| Pieza | Qué permitiría escribir | Tamaño |
|---|---|---|
| **Dar mercadería** | «El súper regala al cerrar el pan que no se vendió», «la cooperativa reparte verdura entre las casas del barrio». Lo guardado pasa de un lugar a las casas, sin plata de por medio. La pieza `pierde` es el ejemplo más parecido | Chico |
| **Una votación** | «Se vota si los domingos se abre», y si gana, la regla empieza a valer. Ya hay una armada como ejemplo en `pruebas/piezas.js`: falta que sea una pieza que se pueda pedir con palabras | Chico |
| **Un sorteo** | «Se sortea un subsidio entre diez casas». Tiene que salir de `tiraDado`, para que la misma semilla dé lo mismo | Chico |
| **Otro cambio técnico** | Algo que rinde más o gasta menos y hoy no está en la lista (`TECN`): el agua de riego, el boleto, el tiempo de un trámite | Chico |
| **Otra cosa que la gente tiene** | Hoy la única cosa que «da» algo es el celular, que da internet (`DAN` en `motor/cosas.js`). Una bicicleta que da cómo moverse, una heladera que da dónde guardar comida | Chico a mediano |
| **Otro problema para el comienzo** | Un pueblo donde casi nadie tiene nada, o uno que recién empieza (`CONDS`, en `motor/partida.js`). El problema no se pone como número: algo pasa meses antes y se empieza con lo que quedó | Mediano |

## Un poco más: tocan una parte del motor

| Pieza | Qué permitiría escribir | Aparece en | Tamaño |
|---|---|---|---|
| **Prometer y deber entre dos, sin un banco** | «El bar deja pagar a fin de mes a quien conoce». Una deuda anotada entre dos cuentas, que se paga, se atrasa o no se paga | 1 de las veinte | Mediano |
| **Permitir o prohibir el uso de una cosa** | «Los domingos no se puede andar en auto por el centro». El motor dice la regla y el mapa la respeta al elegir por dónde va cada uno | 1 de las veinte | Mediano |

## Las grandes: están en el plan

Necesitan cambiar el motor, y de ellas dependen las demás. Si te interesa una, escribí antes: conviene ponerse de acuerdo en la forma.

| Pieza | Aparece en | Dónde está en [el plan](PLAN.md) |
|---|---|---|
| Cosas con dueño y lugar, que se dan, se pierden o se rompen | 5 de las veinte | Etapa 4, punto 1 |
| Usar el tiempo de otra manera: ir a un lugar, faltar, trabajar unos días | 5 | Etapa 5, puntos 1 y 2 |
| Ponerse de acuerdo entre varios y hacer algo juntos | 4 | Etapas 5 y 6 |
| Vender algo nuevo: un puesto, un oficio, un producto | 4 | Etapa 5, punto 3, y etapa 7, punto 3 |
| Alguien sin casa: separar el hogar de la casa | | Etapa 8, punto 2 |

## Sin programar

- **Probar otro proveedor de IA** con tu cuenta y contar qué dio y cuánto costó. Con una cuenta real se probó uno solo ([Conectar una IA](CONECTAR.md)).
- **Escribir veinte situaciones tuyas.** Las de hoy las eligió quien hace el juego. Las que el juego no pueda armar dicen qué pieza falta.
- **Revisar un número.** Si conocés una fuente mejor para un precio o un supuesto, está todo en [Cómo funciona el motor](MOTOR.md).

## Cuando terminás una

Actualizá `pruebas/situaciones.js` con las que ahora se arman, y sacá la pieza de esta lista en el mismo cambio.

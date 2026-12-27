# Cómo se escribe el código

Para que alguien que no lo escribió, persona o IA, entienda una función leyéndola una vez. Vale para el código nuevo y para lo que se toca. Lo viejo no se reescribe todo junto.

## Nombres
- **En español**, como el resto del juego. Hay nombres viejos en inglés (`mortgage`, `works`): se cambian cuando se toca esa función.
- **Una función dice qué hace**, con un verbo: `prestaParaVivienda`, `cierraMes`. Si contesta sí o no, se lee como una pregunta: `puedePagar`, `esFeriado`, `hayLugar`.
- **Una variable dice qué guarda**: `cuota`, `tasa`, `casa`. No `q`, `th`, `h`.
- **Una sola palabra para cada cosa** en todo el proyecto. Antes de inventar un nombre, buscar con `node pruebas/mapa.js nombre` si eso ya existe.
- Quedan los cortos que el proyecto ya explica: `W`, `A`, `B`, `id`, las coordenadas `x`, `y`, `z` y los índices `i`, `j`. En una flecha corta, como `casas.filter(h => h.np)`, una letra está bien.
- Los scripts comparten el ámbito global: un nombre de arriba de todo tiene que ser largo y propio, para no pisar otro.
- **No cambiar el nombre de los datos que se guardan en el pueblo** (`W.ep`, `a.dep`, `p.fi`): los experimentos guardados dejarían de abrir. Si uno no se entiende, se explica al lado de donde nace.

## Nombres de archivos
Para los archivos nuevos. Los viejos se renombran aparte y de a uno, corrigiendo todo lo que los menciona.

- En español, en minúscula y sin acentos. Si hacen falta dos palabras, van con guion: `obra-fina.js`.
- **El nombre dice de qué se ocupa el archivo.** Nada de comodines como `util` o `varios`.
- **No repetir un nombre que ya está en otra carpeta.** La excepción es una prueba, que puede llamarse igual que lo que prueba.
- Si un nombre está repetido, en las guías se escribe con su carpeta: `motor/hecho.js`.

## Forma
- Una instrucción por renglón, y renglones de hasta 140 letras.
- Una función hace una sola cosa. Si para contarla hace falta decir «y además», son dos.
- Los casos que cortan van primero, cada uno con su `return`.
- Un número que decide algo lleva nombre, o un comentario que diga qué es y de dónde sale.
- Los comentarios dicen por qué, no repiten lo que dice el código.

## Cambios
- Antes de escribir algo nuevo, buscar si ya está. Lo que se repite se junta en una función.
- Cuando cambia una decisión, se borra lo que servía a la anterior: nada de código viejo comentado ni dos caminos para lo mismo.
- No agregar opciones ni piezas para algo que todavía no hace falta.
- No tapar errores: un `catch` hace algo con el error o explica por qué se puede ignorar.
- **Ordenar y cambiar la conducta van en commits distintos.** Al ordenar el motor, la misma semilla tiene que dar los mismos números.

## Cómo se comprueba
`node pruebas/calidad.js` tarda un segundo y falla si una carpeta suma nombres cortos, renglones apretados o funciones enormes. Se corre después de cada edición. Con un archivo, muestra cada problema y su renglón.

Cuando el código mejora, `--anota` guarda la medida nueva, que pasa a ser el tope. `--sube` permite empeorar: solo si el usuario lo pide. No esquivar el control con nombres como `aa1`, ni partir una función en pedazos que no significan nada.

## Ejemplo
Las dos hacen lo mismo. Así estaba:

```js
const a = W.a[h], b = W.a[a.bank], th = ru(W, 'thi', a.bank), cr = ru(W, 'cre', a.bank) / 100; if (W.r.tru || W.r.cor || W.fear > .3 || cr < .3 || th < W.r.tasa * .6 + 1 || liq(b) < .5 || room(W, a.bank) < x || nfw(W, a.bank) / Math.max(1, b.loans + b.bonos + x) < .08) return 0;
const q = Math.max(26, x / 180); if (x * mens(th) + q + a.loan * .1 > .3 * a.y) return 0;
```

Y así se escribe:

```js
const cuenta = W.a[casa], banco = cuenta.bank, tasa = ru(W, 'thi', banco);
if (!bancoPuedePrestar(W, banco, tasa, monto)) return 0;

const cuota = Math.max(CUOTA_MINIMA, monto / MESES_CREDITO);
if (monto * mens(tasa) + cuota + cuenta.loan * .1 > PARTE_DEL_INGRESO * cuenta.y) return 0;
```

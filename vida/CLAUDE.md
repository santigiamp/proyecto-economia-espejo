# Vida: cómo es la gente
Los nombres de archivo van sin la carpeta. Las reglas generales están en el `CLAUDE.md` de la raíz.

Se enchufa al motor y el juego la enchufa siempre. El motor no la nombra: le pregunta (`motor/preguntas.js`), y `enchufa.js` contesta. Sin ella, la economía anda igual (`node pruebas/economia-sola.js`).

| Archivo | Qué hace |
|---|---|
| `enchufa.js` | Qué contesta la vida a cada pregunta del motor, y lo que suma a `Motor` para la pantalla y la IA. Va último |
| `ficha.js` | Genera cada persona, su ficha, su ánimo pasajero, sus recuerdos y la cultura. Expone `Ficha` |
| `vinculos.js`, `fe.js` | Amistades y familia, quién ayuda a quién; quién se acerca a la parroquia |
| `salud.js`, `crecer.js`, `viajes.js`, `percances.js` | Enfermarse, nacer, crecer, mudarse, morir, viajar, chocar |
| `horarios.js`, `fiestas.js`, `ratos.js` | A qué hora sale cada uno, el calendario, lo que se hace en casa |
| `enterarse.js`, `decisiones.js`, `proyectos.js`, `gasto-propio.js` | Quién se entera de un hecho, qué decide cada uno, qué quiere lograr, cuánto gasta y guarda |
| `sucesos.js`, `situaciones.js` | Lo que se puede hacer que pase, y las situaciones ya armadas para probar («sacar el IVA»). La clave se guarda en los experimentos |

## La frontera
- **La vida decide qué pasa; la plata la mueve el motor.** Nacer, morir, irse o chocar pasan acá; la herencia, el sepelio, el seguro y el puesto que queda libre los hace una función del motor (`cierraUnaVida`, `pagaUnChoque`).
- La vida usa el motor, y nunca al clima: si necesita saber si llueve, usa la misma pregunta que el motor.
- **Una pregunta nueva** va en `motor/preguntas.js` con su respuesta simple, y la de verdad, en `enchufa.js`. Solo si el motor la hace.
- Un archivo nuevo va en `index.html` y en la lista de `pantalla/futuros.js`, antes de `enchufa.js`.

## La gente y los días
- **Lo que cuentan se ve.** Los ratos en la casa salen de los gustos y de lo que cada uno dijo que hace (`ratos.js`): guitarra, tejido, música, baile, plantas. Una planta se compra y se paga. Los ratos fuera de la casa todavía no están.
- **La iglesia arranca siempre con doce fieles**, en cualquier población nueva (`Ficha.doce`, `doceJustos`). Después el número cambia solo.
- **Fiesta y feriado son cosas distintas.** La fiesta es una costumbre que cada casa decide; el feriado, una norma del Gobierno. Misa: domingos y fiestas a las 11, prioridad máxima para los fieles. Cada uno sale y llega en su turno (`saleMisa`), y se van de a uno. El resto del pueblo hace su vida: pasea, visita a los suyos o se queda en casa (`paseo`).

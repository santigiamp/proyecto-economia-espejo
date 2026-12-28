# Pantalla: paneles, fichas y experimentos
Los nombres de archivo van sin la carpeta. Las reglas generales están en el `CLAUDE.md` de la raíz. El punto de partida, los experimentos con IA y las cajas de texto están en `agentes/CLAUDE.md`.

| Archivo | Qué hace |
|---|---|
| `pantalla/textos.js`, `pantalla/acciones.js` | Textos y qué puede hacer cada uno. Las situaciones ya armadas están en `vida/situaciones.js` |
| `pantalla/tableros.js`, `pantalla/envivo.js` | Números de cada ficha, gráficos y registro hora por hora |
| `pantalla/paneles.js`, `pantalla/oficina.js`, `pantalla/experimento.js` | Paneles, libros contables, experimento e informe |
| `pantalla/partida.js` | Elegir el punto de partida y seguir cómo va ese problema |
| `pantalla/receta.js` | Guardar un pueblo en un archivo chico y abrirlo: semilla, fecha, condiciones y ficha del lugar (`docs/RECETA.md`). Un dato nuevo del lugar se suma en `Motor.lugar` y en `LEE_DEL_LUGAR` |
| `pantalla/hecho.js` | Corre un hecho día por día, le pregunta a quien se entera y cuenta qué pasó |
| `pantalla/repetir.js` | Repetir un experimento y guardarlo en un archivo. `apunta` saca la foto justo antes de que corra, `responden` anota lo que decidió la gente (o lo vuelve a usar), `igualR` comprueba que dé lo mismo. Todo cambio al mundo durante un experimento tiene que pasar por ahí o por `cambio`, o deja de poder repetirse. Un archivo ajeno pasa siempre por `limpiaR` |
| `pantalla/mundos.js` | Varios mundos del mismo día, con cuatro suertes cada uno. No toca `A` ni `B` |
| `pantalla/ia.js` | Cómo se muestra todo lo de la IA, y lo que la pantalla le enchufa (`enchufaIA`) |
| `pantalla/quienes.js` | La solapa «Cómo es», su edición y el panel «Cultura» |
| `pantalla/futuros.js` | Worker que corre las diez copias y los varios mundos |
| `pantalla/app.js` | Reloj, menú y fichas |

## Cómo se comporta
- **El comienzo.** Al empezar de cero no hay pueblo: están el territorio, la iglesia, los doce fieles y el sacerdote, de rodillas en adoración, las 24 horas, y enfrente la plaza, con las primeras calles de tierra y los lotes marcados con estacas. Se puede entrar a mirar. Mientras tanto la economía no corre. «Comenzar» abre el punto de partida, y con «Empezar con este pueblo» aparece el pueblo (`interfaz.ini`, `alInicio`, `comienza` en `app.js`; `Pueblo.solo` en el mapa). **Las partidas no se guardan**: cada vez que se abre, hay un pueblo nuevo en el día de hoy. Se guardan los experimentos (`repetir.js`: `LEX` es la lista, y cada uno va aparte en IndexedDB), y se abren desde el punto de partida o el panel.
- **Mover la vista.** Arrastrar con el botón izquierdo desplaza el mapa, y lo que se agarró queda abajo del mouse (`corre`); con el derecho se gira (`gira`). Adentro de los edificios, igual. Con un dedo se desplaza y con dos se acerca y se gira.

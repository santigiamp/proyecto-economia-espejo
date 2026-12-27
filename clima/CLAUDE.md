# Clima
Las reglas generales están en el `CLAUDE.md` de la raíz.

`clima.js` decide si hay tormenta, granizo, helada o sequía. Se enchufa a las preguntas del motor (`motor/preguntas.js`) y no conoce a la vida. Lo que el clima cuesta, como la cosecha perdida, lo calcula el motor (`pierdeLaCosecha` y `empiezaUnaSequia`, en `motor/empresas.js`). Sin el clima enchufado siempre está bueno y el campo rinde lo normal.

# La receta de un pueblo

Un archivo chico con lo que hace falta para que un pueblo nazca igual en otra computadora. Se guarda y se abre en el punto de partida, y se puede cambiar con cualquier editor de texto.

Guarda **cómo nace** el pueblo, no lo que pasó jugando: para eso están los experimentos guardados. Con la misma versión del juego, el mismo archivo da el mismo pueblo, y sigue igual mientras nadie toque nada. Si el juego cambia sus reglas, el pueblo puede salir distinto.

```json
{
  "juego": "Economía Espejo",
  "tipo": "pueblo",
  "version": 1,
  "texto": "Un pueblo de 300 personas que vive del campo, sin taller y donde falta trabajo",
  "semilla": 7,
  "empieza": "2026-12-28",
  "arranca": { "tra": 1 },
  "lugar": {
    "gente": 300,
    "vive": { "campo": 4 },
    "parejo": 50,
    "sin": ["taller"]
  }
}
```

| Dato | Qué es |
|---|---|
| `version` | La versión de este formato. Hoy, 1 |
| `texto` | Lo que se escribió en la caja. Es solo para leerlo: si cambiás los datos de abajo, cambialo también |
| `semilla` | Un número entero, de 1 en adelante. Con otro cambian el carácter, los trabajos y toda la gente que se suma. Las familias del comienzo son siempre las mismas |
| `empieza` | El día en que se empieza a jugar, entre 2000 y 2099. El año anterior ya está vivido |
| `arranca` | Con qué problemas empieza: 1 si pasa, 2 si es grave. `tra` falta trabajo, `pre` suben los precios, `dol` quedan pocos dólares, `est` el Estado debe, `cas` las casas tienen pocos ahorros, `mat` casas y calles dañadas |
| `gente` | Cuántas personas viven, hasta 1.000. Menos de las del comienzo no se puede |
| `vive` | Cuánto pesa cada rubro contra un pueblo común: 1 es lo común, 0 nada, hasta 10. Son `campo`, `industria`, `energia`, `construccion`, `comercio`, `servicios` y `estado` |
| `casas` | De qué manera están hechas las casas comunes, contra lo común: 1 es lo común, 0 que no hay, hasta 10. Son `sencilla`, `chalet`, `ladrillo`, `racional`, `italiana` y `moderna`. Cambia solo cómo se ven |
| `parejo` | Qué tan parecido arranca cada uno: de 0, unos pocos tienen casi todo, a 100 |
| `sin` | Qué lugares no hay. Los nombres están en `PAPEL` (`motor/datos.js`) |
| `cosas` | Qué cosas lleva encima la gente, además de lo de siempre: `[{ "c": "libro", "desde": 6, "hasta": 130, "x": 40 }]` es que cuatro de cada diez, desde los seis años, tienen uno. Con `"da": "internet"` alcanza para conectarse |

`vive` y `parejo` solo cambian a la gente que se suma: con la del comienzo sola no se notan.

Un archivo ajeno se lee como datos y nunca se ejecuta. Pasa solo lo que está en esta tabla; lo que el juego no conoce o se pasa del límite queda afuera, y se avisa en pantalla (`leeReceta`, en `pantalla/receta.js`). `node pruebas/receta.js` comprueba que salga el mismo pueblo.

Se comprobó con Chrome y con Node, que calculan con el mismo motor. Otro navegador puede redondear distinto el último decimal de alguna cuenta: ahí el pueblo podría separarse con el tiempo, y todavía no se probó.

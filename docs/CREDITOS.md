# Créditos y permisos

De dónde sale cada cosa que el proyecto usa y no hizo, y con qué permiso. El código propio tiene [licencia MIT](../LICENSE).

Revisado el 27 de diciembre de 2026. Si sumás algo ajeno (un modelo, una imagen, una tipografía, una biblioteca), agregá acá su línea en el mismo cambio.

## Lo que está guardado en el repositorio

| Qué | Dónde | De dónde sale | Permiso |
|---|---|---|---|
| Las personas: caras, cuerpos y ropa | `tres/modelos/personas/`, preparadas con `tres/modelos/hacer-personas.mjs` | Derivadas de la biblioteca [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), en la versión glTF de [rocketbox-threejs](https://github.com/ch-bas/rocketbox-threejs) | MIT. © 2020 Microsoft. El aviso va junto a los archivos, en `LICENSE-ROCKETBOX.md` |
| Los cuerpos de respaldo, y lo que la gente lleva encima | `tres/modelos/gente.glb` | Hechos para el proyecto, con `hacer_gente.py` y `formas.py` | MIT, como el resto |
| Vehículos y la vaca | `tres/modelos/vehiculos.glb` | Hechos para el proyecto, con `hacer_vehiculos.py` y `formas.py` | MIT, como el resto |
| La cabeza y los rasgos de los cuerpos de respaldo | Dentro de `gente.glb`, y `tres/modelos/caras.bin` | Derivados de la malla base y los rasgos (*targets*) de [MakeHuman](https://github.com/makehumancommunity/makehuman), con `cabezas.py` | CC0 1.0 |
| Pieles | `tres/modelos/piel0.webp` a `piel7.webp` | Recortadas de las pieles de MakeHuman | CC0 1.0 |
| Peinados, cejas y pestañas | Dentro de `gente.glb`, y `tres/modelos/pelo0.webp` a `pelo10.webp` | Derivados de los peinados, cejas y pestañas de MakeHuman, del paquete «MakeHuman system assets» | CC0 1.0 (ver la nota) |
| Paredes, techos, calles, veredas, pasto, tierra y corteza | `tres/texturas/`, preparadas con `tres/modelos/hacer_texturas.py` | [painted_plaster_wall](https://polyhaven.com/a/painted_plaster_wall), [red_brick_03](https://polyhaven.com/a/red_brick_03), [clay_roof_tiles_02](https://polyhaven.com/a/clay_roof_tiles_02), [roof_slates_03](https://polyhaven.com/a/roof_slates_03), [corrugated_iron](https://polyhaven.com/a/corrugated_iron), [white_plaster_02](https://polyhaven.com/a/white_plaster_02), [asphalt_04](https://polyhaven.com/a/asphalt_04), [leafy_grass](https://polyhaven.com/a/leafy_grass), [brown_mud_02](https://polyhaven.com/a/brown_mud_02), [bark_brown_02](https://polyhaven.com/a/bark_brown_02), de Poly Haven | CC0 1.0 |
| El cielo de día y de tarde | `tres/texturas/cielo-dia.color.webp` y `cielo-tarde.color.webp` | [kloofendal_48d_partly_cloudy_puresky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) y [belfast_sunset_puresky](https://polyhaven.com/a/belfast_sunset_puresky), de Poly Haven, recortadas y achicadas en [Sin señal](https://github.com/juanginessalusso-svg/sin-senal) | CC0 1.0 |
| Los movimientos: estar parado, hablar, escuchar y caminar | `tres/modelos/movimientos.bin`, preparado con `tres/modelos/hacer-movimientos.mjs` | Derivados de los movimientos grabados de [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), en la versión de [Sin señal](https://github.com/juanginessalusso-svg/sin-senal); las caminatas, en la de [rocketbox-threejs](https://github.com/ch-bas/rocketbox-threejs) | MIT. © 2020 Microsoft (`tres/modelos/personas/LICENSE-ROCKETBOX.md`) y © 2026 Ginés Salusso (`tres/LICENSE-SIN-SENAL`) |
| La biblioteca que dibuja el 3D, con los módulos que usa el juego | `tres/biblioteca/`, sin cambios | [Three.js](https://github.com/mrdoob/three.js) 0.170.0, del paquete `three` de npm. Incluye `meshopt_decoder`, de [meshoptimizer](https://github.com/zeux/meshoptimizer) | MIT. © 2010-2024 three.js authors, y © 2016-2022 Arseny Kapoulkine. El aviso está en `tres/biblioteca/LICENSE-THREE` |
| El detalle de piel, tela y ojos | `tres/piel.js` | Escrito para el proyecto con la idea y algunos valores de [Sin señal](https://github.com/juanginessalusso-svg/sin-senal) | MIT. © 2026 Ginés Salusso. El aviso está en `tres/LICENSE-SIN-SENAL` |
| Logo y capturas | `docs/capturas/` | Del proyecto: son imágenes del juego | MIT, como el resto |

**Sobre MakeHuman.** Su [licencia](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md) separa dos cosas: el programa es AGPL y los materiales son CC0, es decir, de dominio público: se pueden usar, cambiar y compartir sin pedir permiso ni nombrar a nadie. Entre los materiales nombra la malla base, los rasgos, las texturas y todo lo que se le pone al cuerpo. El proyecto usa solo materiales, no el programa. Igual se los nombra, por gratitud.

**Nota.** La licencia de MakeHuman aclara que lo que suben terceros a su sitio puede tener otro permiso. Los peinados, cejas, pestañas y pieles que se usaron son los que vienen con MakeHuman (`short01`, `bob01`, `eyebrow001`, `eyelashes01`, `young_caucasian_male` y los demás de esa serie), no aportes de terceros. La página propia del paquete «MakeHuman system assets» no se pudo abrir el día de la revisión: queda pendiente confirmar ahí que dice lo mismo.

**Todo lo demás que se ve se dibuja con código propio:** la forma de los edificios, las casas por dentro, los muebles, las calles y los árboles, y también el cielo, el río, las telas y los efectos de luz. No hay más texturas ni modelos guardados que los de la tabla.

## Lo que se baja de internet al abrir el juego

No está copiado en el repositorio: la página lo pide cada vez.

| Qué | De dónde | Permiso |
|---|---|---|
| Tipografía [Lilita One](https://fonts.google.com/specimen/Lilita+One), de Juan Montoreano | Google Fonts | SIL Open Font License 1.1. © 2011 Juan Montoreano |
| Tipografía [Nunito Sans](https://fonts.google.com/specimen/Nunito+Sans), de Vernon Adams, Jacques Le Bailly, Manvel Shmavonyan y Alexei Vanyashin | Google Fonts | SIL Open Font License. © 2016 The Nunito Sans Project Authors |

## Lo que se instala con `npm install`

| Qué | Para qué | Permiso |
|---|---|---|
| [`@anthropic-ai/sdk`](https://github.com/anthropics/anthropic-sdk-typescript) | El servidor local, cuando se conecta ese proveedor | Apache 2.0 |

## Herramientas para rehacer los modelos

`hacer-personas.mjs` usa [glTF Transform](https://gltf-transform.dev) (MIT), [meshoptimizer](https://github.com/zeux/meshoptimizer) (MIT) y [sharp](https://sharp.pixelplumbing.com) (Apache 2.0).

No hacen falta para jugar ni para colaborar con el motor. Solo si alguien quiere volver a generar `gente.glb` o `vehiculos.glb`: [Blender](https://www.blender.org) (GPL) y NumPy (BSD). Son herramientas: su licencia no alcanza a los archivos que producen.

## Los números de la economía

De dónde sale cada precio y cada supuesto está en [Cómo funciona el motor](MOTOR.md) y, en el juego, en **Supuestos y fuentes**.

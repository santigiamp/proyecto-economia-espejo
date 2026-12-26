# Conectar una IA

Cada persona del pueblo puede decidir con IA. Vos elegís cuál: Claude, cualquier otro proveedor o un modelo que corra en tu computadora. Sin conexión, el juego anda igual, con sus reglas.

La configuración va en un archivo llamado `.env`, en la carpeta del proyecto. Para empezar, copiá el ejemplo:

```bash
cp .env.ejemplo .env
```

El `.env` no se sube al repositorio. La clave la lee solo el servidor de tu computadora: no llega al navegador ni se muestra en el juego. Si lo cambiás con el juego abierto, tocá «Ya está: probar» en **Menú → Conexión con la IA**.

![El panel de conexión dentro del juego](capturas/conexion.jpg)

## Claude

Hay dos formas. La primera no necesita crear una clave:

```bash
ant auth login   # o completá ANTHROPIC_API_KEY en el .env
```

`ant` es el programa de Anthropic para la terminal, y se instala aparte: [cómo instalarlo](https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart). Usa una cuenta de la consola de Anthropic, que es distinta de la de claude.ai.

En el juego se elige entre Opus, Sonnet y Haiku. Dos cosas para saber:
- Si Opus o Sonnet se niegan a contestar algo, la API prueba sola con otro modelo de Claude, y se cobra lo que use.
- Opus 5.6 exige que Anthropic guarde los datos 30 días. Si tu cuenta tiene retención cero, elegí otro.

## Otro proveedor

Sirve cualquiera que acepte el formato de chat que comparten casi todos (`/chat/completions`). En el `.env`:

```
IA_URL=https://api.openai.com/v1
IA_CLAVE=tu clave
IA_MODELO=el nombre exacto del modelo
IA_PRECIO=2.5,10
```

`IA_PRECIO` es lo que cobra tu proveedor, en dólares por millón de tokens: primero lo que lee, después lo que escribe. Los números de arriba son un ejemplo, buscá los de tu modelo. Es obligatorio porque sin eso el tope de gasto no puede frenar nada.

Algunas direcciones:

| Proveedor | `IA_URL` |
|---|---|
| OpenAI | `https://api.openai.com/v1` |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/openai` |
| Mistral | `https://api.mistral.ai/v1` |
| Groq | `https://api.groq.com/openai/v1` |
| DeepSeek | `https://api.deepseek.com/v1` |
| OpenRouter (muchos modelos con una sola clave) | `https://openrouter.ai/api/v1` |

Si querés que «De a una» use un modelo más barato, completá también `IA_MODELO_LIVIANO` e `IA_PRECIO_LIVIANO`.

## Un modelo en tu computadora

Con Ollama, LM Studio o cualquier programa que ofrezca ese mismo formato:

```
IA_URL=http://localhost:11434/v1
IA_MODELO=el nombre del modelo que bajaste
```

No lleva clave ni precio. Tarda más, y un modelo chico puede no poder: tiene que leer textos largos, actuar treinta personas distintas y devolver datos ordenados. Si contesta mal, el juego lo descarta y lo dice.

## Cuánto gasta

- El juego lleva la cuenta y tiene un **tope**, que empieza en US$ 10. Se ve y se cambia en **Menú → Conexión con la IA**.
- Al llegar al tope no salen consultas nuevas. Las que ya salieron terminan, así que puede pasarse por poco.
- Se consulta solo cuando apretás un botón que lo dice.
- Un año del pueblo de 157 personas, en grupos, usó entre 185 y 282 mil tokens, y puede llegar a 500 mil. Con Opus sería, a ojo, entre 1 y 6 dólares.
- Un año del pueblo de 1.000 personas, en grupos, usó unos 3 millones de tokens: US$ 0,76 con Haiku 5.5. Con Opus 5.6, esa cantidad de texto serían cerca de US$ 30; no se probó.
- La cuenta exacta la lleva tu proveedor. Conviene poner un límite de gasto también ahí.

## Qué está probado

El servidor se prueba con proveedores simulados (`node pruebas/servidor.js`): respuestas, errores, tope y costos. Con una cuenta real se usó con Claude: un hecho de cinco días con Opus 5.6 (18 consultas, US$ 0,69) y dos experimentos de un año en un pueblo de 1.000 habitantes con Haiku 5.5 (unas 200 consultas y US$ 0,70 cada uno). **Con otros proveedores todavía no se probó de verdad.** Los experimentos anteriores con agentes reales que figuran en [MEDICIONES.md](MEDICIONES.md) se hicieron con Claude, por otra conexión.

## Sumar un proveedor con formato propio

Es un archivo en `servidor/` que devuelve lo mismo que `otro.mjs`: `nombre`, `modelos`, `liviano`, `cuesta`, `prueba` y `pide`. Se agrega a `PROVEEDORES`, en `servidor.mjs`, y se elige con `IA_PROVEEDOR` en el `.env`.

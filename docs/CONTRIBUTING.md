# Cómo colaborar

La idea es que lo que falta lo sume quien lo necesite, con su propia IA si quiere. Cuando el juego contesta que algo no se puede armar, ahí falta una pieza: ese aviso es la mejor lista de tareas.

## Antes de empezar

- [El plan](PLAN.md) dice qué se hace ahora y en qué orden.
- [El rumbo](RUMBO.md) explica por qué.
- [Las reglas del proyecto](../CLAUDE.md) dicen cómo se escribe, se edita y se prueba. Si usás un asistente de IA, dáselas a leer primero.

## Las cuatro condiciones de una pieza nueva

1. **Es general.** Sirve para muchos casos. «Un comercio vende más barato algunos productos» es una pieza; «la oferta de asado del viernes» es un caso.
2. **Pone el hecho, no la conducta.** Dice qué pasa y qué cambia en lo material. Qué hace la gente con eso lo decide cada uno.
3. **La plata cierra.** Cada peso sale de alguien y le llega a alguien. `Motor.audit` tiene que dar casi cero.
4. **Trae su prueba** en `pruebas/`.

Además, el juego es neutral: cuenta lo que pasó, sin puntajes ni juicios. Y el pueblo no está en ningún país: no se nombran lugares reales.

## Un ejemplo de punta a punta: la rebaja del súper

La pieza se llama `oferta`. Permite escribir «30% menos en asado por cinco días» y vive en cinco lugares:

| Paso | Dónde | Qué hace |
|---|---|---|
| Se le cuenta a la IA que existe | `pedidoProbar`, en `agentes/probar.js` | Un renglón: `{"v":"oferta","g":[productos],"x":%}` y qué significa |
| Se comprueba lo que armó la IA | `revisa`, en `motor/libre.js` | Deja pasar solo productos que existen y un porcentaje posible. Si algo está mal, devuelve el motivo en palabras |
| Se aplica | la góndola del súper, en `motor/libre.js` | Baja el precio de esos productos. La diferencia la pone el súper |
| Se explica en pantalla | `leeRegla`, en `agentes/ia.js` | «El súper vende con 30% de descuento: asado.» |
| Se prueba | `pruebas/hecho.js` | Corre el hecho en el pueblo y comprueba qué cambió y que la plata cierre |

En ningún paso dice que alguien vaya a comprar de más. Eso sale de lo que decide cada persona al enterarse.

## Cómo trabajar

```bash
npm install
```

```bash
npm start
```

Para saber dónde está algo y quién lo usa:

```bash
node pruebas/mapa.js revisa
```

Antes de proponer el cambio, todas las pruebas tienen que dar bien:

```bash
npm test
```

Las pruebas usan una IA simulada y no gastan nada. Necesitan Node 22 y Chrome.

## Si encontrás un error en la economía

Contá qué esperabas, qué pasó, con qué cambio y cuánto tiempo dejaste correr. Si sabés de dónde sale un número mejor que el que usa el juego, poné el enlace a la fuente. En el juego, **Supuestos y fuentes** dice cuáles tienen fuente y cuáles son estimados.

## Qué no subir

Claves, el archivo `.env`, datos de personas reales ni partidas guardadas.

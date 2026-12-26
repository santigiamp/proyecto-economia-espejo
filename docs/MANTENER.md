# Cómo recibir aportes

Para quien cuida el proyecto y nunca manejó uno abierto. No hace falta saber programar para decidir qué entra.

## Las cinco palabras

| Palabra | Qué es |
|---|---|
| **Repositorio** | La carpeta del proyecto, con toda su historia |
| **Commit** | Un cambio guardado, con una frase que dice qué se hizo. Se puede volver a cualquiera |
| **Rama** | Una copia para trabajar sin tocar la principal, que se llama `main`. Lo que está en `main` es lo que todos bajan |
| **Issue** | Un mensaje: un error, una idea o una pregunta. No cambia nada |
| **Pull request** (PR) | Alguien propone un cambio y pide que lo sumes. No cambia nada hasta que lo aceptás |

**Nadie puede tocar tu proyecto por ser público.** Pueden mirarlo, copiarlo a su cuenta (eso es un *fork*) y proponerte cambios. Lo que entra en `main` lo decidís vos.

## Cuando llega un pull request

1. **Leé la descripción.** Tiene que decir qué cambia y por qué. Si no se entiende, preguntá ahí mismo, en **Conversation**.
2. **Mirá qué tocó**, en **Files changed**: en rojo lo que se saca, en verde lo que se agrega. Una pieza nueva debería ser un archivo en `motor/piezas/`, una línea en dos listas y su prueba. Si toca veinte archivos, preguntá por qué.
3. **Pedile a tu asistente de IA que lo revise antes de correrlo.** Por ejemplo: «Leé el pull request 12 sin ejecutar nada. Decime qué hace, si cumple las cuatro condiciones de `docs/CONTRIBUTING.md` y si hay algo raro».
4. **Probalo.** Recién después de leerlo: «Bajá el pull request 12 en una rama aparte, corré todas las pruebas y abrí el juego para que lo vea».
5. **Contestá**, con el botón **Review changes**:

| Opción | Cuándo |
|---|---|
| **Comment** | Tenés una pregunta o una opinión |
| **Request changes** | Va bien, pero falta algo. Decí qué |
| **Approve** | Está listo |

6. **Sumalo o cerralo.** **Squash and merge** lo suma a `main` como un solo commit, que es lo más prolijo. **Close** lo cierra sin sumarlo.

## Decir que no

Es parte del trabajo. Alcanza con agradecer y dar el motivo: «Gracias por el tiempo. No lo sumo porque decide por la gente en vez de poner el hecho, y el juego busca lo contrario». Quien lo hizo puede seguir usándolo en su copia.

## Cuidados

- **El código de otro corre en tu computadora**, donde está tu clave de la IA. Leelo antes de probarlo, y mirá con más atención si toca `servidor/`, `package.json` o algo que hable con internet.
- **Las pruebas no cuestan nada, jugar con IA sí.** Para probar un aporte, sin IA alcanza.
- **Claves y datos personales no entran nunca**, ni en un commit que después se borra: queda en la historia. Si pasa con una clave, lo primero es anularla con el proveedor.
- **Si algo salió mal después de sumarlo**, el PR ya cerrado tiene un botón **Revert**, que arma otro PR para deshacerlo.

## Una sola vez, al hacerlo público

La licencia ya está elegida: es MIT, y está en el archivo `LICENSE`. Lo que alguien aporta queda con esa misma licencia.

1. En **Settings → Rules**, crear una regla para `main` que pida un pull request. Evita que un cambio entre por error, también los tuyos.
2. Abrir tres o cuatro issues con piezas que faltan. Las que dicen «solo se cuenta» en `node pruebas/situaciones.js` son buenas para empezar.

## Cuánto tiempo lleva

El que quieras darle. No hay obligación de contestar en el día ni de aceptar todo. Una vez por semana alcanza para empezar, y conviene decirlo en el README para que nadie espere de más.

## Para aprender más

- **Lo primero, y con las manos:** [Hola mundo](https://docs.github.com/es/get-started/start-your-journey/hello-world), de GitHub, en español. Hacés un repositorio de prueba, una rama, un commit y un pull request, todo desde la página y sin programar.
- **Un video sobre pull requests:** [Qué es un PULL REQUEST y cómo se usa en los equipos de desarrollo](https://www.youtube.com/watch?v=exttktwEmcs), de Lazy Loading.
- **Un curso entero, para ir de a partes:** [Curso completo de Git y GitHub desde cero](https://www.youtube.com/watch?v=3GymExBkKjE), de Brais Moure.
- **La página oficial sobre cómo revisar:** [Reviewing proposed changes](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request), en inglés.

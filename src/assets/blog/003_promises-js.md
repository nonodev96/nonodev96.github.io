---
postId: 003
filename: "003_promises-js.md"
layout: "post"
title: "Asincronía y promesas en JavaScript"
cover: "/assets/development/cover.png"
slug: "promises-js"
chips:
  - label: "2023-12-17"
    icon: "pi pi-calendar"
  - label: "25 min"
    icon: "pi pi-clock"
authors:
  - id: 0
    name: "nonodev96"
    image: "/assets/development/avatar.png"
categories:
  - JavaScript
  - Promises
keywords:
  - JavaScript
  - Promises
  - async
  - await
summary: "Qué es una promesa en JavaScript, cómo crearla para manejar operaciones asíncronas, cómo encadenarlas con .then() y .catch(), cómo usar async/await y cómo combinar varias con Promise.all(), Promise.allSettled(), Promise.race() y Promise.any()."
description: "Qué es una promesa en JavaScript y cómo usarla: then y catch, async/await, y combinar varias con Promise.all, allSettled, race y any. Con ejemplos."
updated: "2026-12-20"
---

JavaScript se ejecuta en un único hilo. Si una operación lenta (una petición HTTP, leer un fichero, esperar un temporizador) bloqueara ese hilo, la página se quedaría congelada. Para evitarlo, estas operaciones son **asíncronas**: se lanzan, el programa sigue, y el resultado llega más tarde.

Durante años la forma de recibir ese resultado fueron los _callbacks_. Las **promesas** (`Promise`, ES2015) y después `async`/`await` (ES2017) hacen ese código mucho más fácil de leer y de mantener.

## El problema de los callbacks

```javascript
leerUsuario(1, (err, usuario) => {
  if (err) return console.error(err);
  leerPedidos(usuario.id, (err, pedidos) => {
    if (err) return console.error(err);
    leerFactura(pedidos[0].id, (err, factura) => {
      if (err) return console.error(err);
      console.log(factura);
    });
  });
});
```

Cada paso depende del anterior, el código crece hacia la derecha (el famoso _callback hell_) y el manejo de errores se repite en cada nivel.

## Qué es una promesa

Una promesa es un objeto que representa un valor que **todavía no existe** pero existirá (o fallará) en el futuro. Siempre está en uno de tres estados:

| Estado      | Significado                                   |
| ----------- | --------------------------------------------- |
| `pending`   | La operación sigue en curso                   |
| `fulfilled` | Terminó bien y tiene un valor                 |
| `rejected`  | Falló y tiene un motivo (normalmente un `Error`) |

Una vez que pasa a `fulfilled` o `rejected` se dice que está _resuelta_ (_settled_) y ya no vuelve a cambiar.

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> fulfilled: resolve(valor)
  pending --> rejected: reject(error)
  fulfilled --> [*]
  rejected --> [*]
```

## Crear una promesa

El constructor recibe una función _ejecutora_ con dos parámetros, `resolve` y `reject`:

```javascript
function esperar(ms) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(`Han pasado ${ms} ms`), ms);
  });
}

function dividir(a, b) {
  return new Promise((resolve, reject) => {
    if (b === 0) {
      reject(new Error('No se puede dividir entre cero'));
      return;
    }
    resolve(a / b);
  });
}
```

Si ya tienes el valor, hay atajos: `Promise.resolve(42)` y `Promise.reject(new Error('fallo'))`.

## Consumir una promesa: `.then()`, `.catch()` y `.finally()`

```javascript
dividir(10, 2)
  .then((resultado) => console.log('Resultado:', resultado)) // 5
  .catch((error) => console.error('Error:', error.message))
  .finally(() => console.log('Operación terminada'));
```

- `.then(fn)` se ejecuta cuando la promesa se cumple.
- `.catch(fn)` se ejecuta cuando la promesa (o cualquier paso anterior de la cadena) se rechaza.
- `.finally(fn)` se ejecuta siempre; útil para ocultar un _spinner_ o cerrar una conexión.

## Encadenar promesas

`.then()` **devuelve una nueva promesa**. Si dentro devuelves un valor, la siguiente llamada lo recibe; si devuelves otra promesa, la cadena espera a que se resuelva. Así el ejemplo de los callbacks queda plano:

```javascript
leerUsuario(1)
  .then((usuario) => leerPedidos(usuario.id))
  .then((pedidos) => leerFactura(pedidos[0].id))
  .then((factura) => console.log(factura))
  .catch((error) => console.error(error)); // un único punto para los errores
```

> Un error habitual es olvidar el `return` dentro de un `.then()`. Sin él, el siguiente paso recibe `undefined` y no espera a la operación.

## `async` / `await`

`async`/`await` es azúcar sintáctico sobre las promesas: el código asíncrono se lee como si fuera secuencial.

```javascript
async function mostrarFactura(idUsuario) {
  try {
    const usuario = await leerUsuario(idUsuario);
    const pedidos = await leerPedidos(usuario.id);
    const factura = await leerFactura(pedidos[0].id);
    console.log(factura);
  } catch (error) {
    console.error('No se pudo obtener la factura:', error);
  } finally {
    console.log('Fin');
  }
}
```

- Una función `async` **siempre devuelve una promesa**.
- `await` pausa la función (no el programa) hasta que la promesa se resuelve.
- Los errores se capturan con un `try`/`catch` normal.

Un ejemplo real con `fetch`:

```javascript
async function obtenerRepos(usuario) {
  const respuesta = await fetch(`https://api.github.com/users/${usuario}/repos`);
  if (!respuesta.ok) {
    throw new Error(`HTTP ${respuesta.status}`);
  }
  return respuesta.json();
}

obtenerRepos('nonodev96')
  .then((repos) => console.log(repos.map((r) => r.name)))
  .catch(console.error);
```

## Varias promesas a la vez

Si las operaciones no dependen entre sí, no hace falta esperarlas una a una. Compara:

```javascript
// Secuencial: ~3 segundos
const a = await esperar(1000);
const b = await esperar(1000);
const c = await esperar(1000);

// Concurrente: ~1 segundo
const [x, y, z] = await Promise.all([esperar(1000), esperar(1000), esperar(1000)]);
```

| Método                     | Se cumple cuando…                    | Se rechaza cuando…                 |
| -------------------------- | ------------------------------------ | ---------------------------------- |
| `Promise.all(lista)`        | todas se cumplen (array de valores)  | la primera que falle               |
| `Promise.allSettled(lista)` | todas terminan, bien o mal           | nunca                              |
| `Promise.race(lista)`       | la primera que termine, si va bien   | la primera que termine, si falla   |
| `Promise.any(lista)`        | la primera que se cumpla             | todas fallan (`AggregateError`)    |

```javascript
const resultados = await Promise.allSettled([
  fetch('/api/usuarios'),
  fetch('/api/no-existe'),
]);

for (const r of resultados) {
  if (r.status === 'fulfilled') console.log('OK', r.value.status);
  else console.warn('Falló', r.reason);
}
```

Un uso típico de `Promise.race` es poner un tiempo límite:

```javascript
function conTimeout(promesa, ms) {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Tiempo agotado')), ms)
  );
  return Promise.race([promesa, timeout]);
}

await conTimeout(fetch('/api/lenta'), 3000);
```

## El orden de ejecución: microtareas

Los callbacks de las promesas van a la cola de **microtareas**, que se vacía antes que la de tareas normales (`setTimeout`). ¿Qué imprime esto?

```javascript
console.log('1');
setTimeout(() => console.log('2'), 0);
Promise.resolve().then(() => console.log('3'));
console.log('4');
```

La salida es `1`, `4`, `3`, `2`: primero el código síncrono, después las microtareas (la promesa) y por último el temporizador.

## Buenas prácticas

1. Devuelve siempre la promesa (o usa `await`) para que quien llama pueda esperar y capturar errores.
2. Termina cada cadena con un `.catch()` o rodea los `await` con `try`/`catch`; una promesa rechazada sin manejar genera un `unhandledrejection`.
3. Rechaza con objetos `Error`, no con cadenas: conservan la traza.
4. Lanza en paralelo con `Promise.all` lo que no depende entre sí.
5. No mezcles callbacks y promesas: envuelve las APIs antiguas una vez (`util.promisify` en Node.js) y usa promesas en el resto del código.

## Referencias

- [MDN: Usar promesas](https://developer.mozilla.org/es/docs/Web/JavaScript/Guide/Using_promises)
- [MDN: async function](https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Statements/async_function)
- [MDN: Promise](https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Promise)

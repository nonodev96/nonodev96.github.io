---
postId: 003
filename: "003_promises-js.en.md"
layout: "post"
title: "Asynchrony and promises in JavaScript"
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
summary: "What a promise is in JavaScript, how to create one to handle asynchronous operations, how to chain them with .then() and .catch(), how to use async/await and how to combine several with Promise.all(), Promise.allSettled(), Promise.race() and Promise.any()."
description: "What a promise is in JavaScript and how to use it: then and catch, async/await, and combining several with Promise.all, allSettled, race and any."
updated: "2026-12-20"
---

JavaScript runs on a single thread. If a slow operation (an HTTP request, reading a file, waiting for a timer) blocked that thread, the page would freeze. To avoid that, these operations are **asynchronous**: they are started, the program carries on, and the result arrives later.

For years the way to receive that result was _callbacks_. **Promises** (`Promise`, ES2015) and then `async`/`await` (ES2017) make that code much easier to read and maintain.

## The problem with callbacks

```javascript
readUser(1, (err, user) => {
  if (err) return console.error(err);
  readOrders(user.id, (err, orders) => {
    if (err) return console.error(err);
    readInvoice(orders[0].id, (err, invoice) => {
      if (err) return console.error(err);
      console.log(invoice);
    });
  });
});
```

Each step depends on the previous one, the code grows to the right (the famous _callback hell_) and error handling is repeated at every level.

## What a promise is

A promise is an object that represents a value that **does not exist yet** but will exist (or fail) in the future. It is always in one of three states:

| State       | Meaning                                         |
| ----------- | ----------------------------------------------- |
| `pending`   | The operation is still running                  |
| `fulfilled` | It finished successfully and has a value        |
| `rejected`  | It failed and has a reason (usually an `Error`) |

Once it becomes `fulfilled` or `rejected` it is said to be _settled_, and it never changes again.

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> fulfilled: resolve(value)
  pending --> rejected: reject(error)
  fulfilled --> [*]
  rejected --> [*]
```

## Creating a promise

The constructor takes an _executor_ function with two parameters, `resolve` and `reject`:

```javascript
function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(`${ms} ms have passed`), ms);
  });
}

function divide(a, b) {
  return new Promise((resolve, reject) => {
    if (b === 0) {
      reject(new Error('Cannot divide by zero'));
      return;
    }
    resolve(a / b);
  });
}
```

If you already have the value, there are shortcuts: `Promise.resolve(42)` and `Promise.reject(new Error('failure'))`.

## Consuming a promise: `.then()`, `.catch()` and `.finally()`

```javascript
divide(10, 2)
  .then((result) => console.log('Result:', result)) // 5
  .catch((error) => console.error('Error:', error.message))
  .finally(() => console.log('Operation finished'));
```

- `.then(fn)` runs when the promise is fulfilled.
- `.catch(fn)` runs when the promise (or any earlier step in the chain) is rejected.
- `.finally(fn)` always runs; useful to hide a _spinner_ or close a connection.

## Chaining promises

`.then()` **returns a new promise**. If you return a value inside it, the next call receives it; if you return another promise, the chain waits for it to settle. That way the callback example becomes flat:

```javascript
readUser(1)
  .then((user) => readOrders(user.id))
  .then((orders) => readInvoice(orders[0].id))
  .then((invoice) => console.log(invoice))
  .catch((error) => console.error(error)); // a single place for errors
```

> A common mistake is forgetting the `return` inside a `.then()`. Without it, the next step receives `undefined` and does not wait for the operation.

## `async` / `await`

`async`/`await` is syntactic sugar over promises: asynchronous code reads as if it were sequential.

```javascript
async function showInvoice(userId) {
  try {
    const user = await readUser(userId);
    const orders = await readOrders(user.id);
    const invoice = await readInvoice(orders[0].id);
    console.log(invoice);
  } catch (error) {
    console.error('Could not get the invoice:', error);
  } finally {
    console.log('Done');
  }
}
```

- An `async` function **always returns a promise**.
- `await` pauses the function (not the program) until the promise settles.
- Errors are caught with a regular `try`/`catch`.

A real example with `fetch`:

```javascript
async function getRepos(user) {
  const response = await fetch(`https://api.github.com/users/${user}/repos`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

getRepos('nonodev96')
  .then((repos) => console.log(repos.map((r) => r.name)))
  .catch(console.error);
```

## Several promises at once

If the operations do not depend on each other, there is no need to wait for them one by one. Compare:

```javascript
// Sequential: ~3 seconds
const a = await wait(1000);
const b = await wait(1000);
const c = await wait(1000);

// Concurrent: ~1 second
const [x, y, z] = await Promise.all([wait(1000), wait(1000), wait(1000)]);
```

| Method                      | Fulfilled when…                      | Rejected when…                     |
| --------------------------- | ------------------------------------ | ---------------------------------- |
| `Promise.all(list)`         | all are fulfilled (array of values)  | the first one fails                |
| `Promise.allSettled(list)`  | all finish, successfully or not      | never                              |
| `Promise.race(list)`        | the first to finish, if it succeeds  | the first to finish, if it fails   |
| `Promise.any(list)`         | the first one is fulfilled           | all fail (`AggregateError`)        |

```javascript
const results = await Promise.allSettled([
  fetch('/api/users'),
  fetch('/api/does-not-exist'),
]);

for (const r of results) {
  if (r.status === 'fulfilled') console.log('OK', r.value.status);
  else console.warn('Failed', r.reason);
}
```

A typical use of `Promise.race` is setting a time limit:

```javascript
function withTimeout(promise, ms) {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Timed out')), ms)
  );
  return Promise.race([promise, timeout]);
}

await withTimeout(fetch('/api/slow'), 3000);
```

## Execution order: microtasks

Promise callbacks go to the **microtask** queue, which is emptied before the regular task queue (`setTimeout`). What does this print?

```javascript
console.log('1');
setTimeout(() => console.log('2'), 0);
Promise.resolve().then(() => console.log('3'));
console.log('4');
```

The output is `1`, `4`, `3`, `2`: first the synchronous code, then the microtasks (the promise) and finally the timer.

## Good practices

1. Always return the promise (or use `await`) so the caller can wait and catch errors.
2. End every chain with a `.catch()` or wrap the `await`s in `try`/`catch`; an unhandled rejected promise triggers an `unhandledrejection`.
3. Reject with `Error` objects, not strings: they keep the stack trace.
4. Run in parallel with `Promise.all` whatever does not depend on each other.
5. Do not mix callbacks and promises: wrap the old APIs once (`util.promisify` in Node.js) and use promises in the rest of the code.

## References

- [MDN: Using promises](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises)
- [MDN: async function](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function)
- [MDN: Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise)

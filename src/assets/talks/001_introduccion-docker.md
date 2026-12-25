---
title: "Introducción a Docker"
summary: "De «en mi máquina funciona» a levantar una aplicación con su base de datos con un solo comando, según la guía oficial de Docker Docs."
---

<!-- .slide: class="cover" -->

<p class="eyebrow">Desde cero</p>

# Introducción a Docker

<p class="lead">De «en mi máquina funciona» a levantar una aplicación con su base de datos con un comando.</p>

[Basada en «Get started with Docker containers», de Docker Docs](https://docs.docker.com/learn/paths/get-started-with-docker-containers/)

Nota: Preparar antes de la charla: construir las imágenes todo-app (tarda un par de minutos) y todo-app:postgres, y descargar postgres:19-alpine, por si falla la wifi. La charla sigue el recorrido oficial «Get started with Docker containers».

---

<!-- .slide: class="divider" -->

## «Pues en mi máquina funciona»

Nota: Pausa. Preguntar a quién se lo han dicho y quién lo ha dicho.

---

## El mismo código, dos sitios

<div class="cols">
<div>

### Tu portátil

- Node.js 22
- La librería que instalaste en marzo
- Una base de datos ya creada

</div>
<div>

### El servidor

- Node.js 18
- Otra versión de la librería
- Ninguna base de datos

</div>
</div>

Nota: El código es idéntico. Lo que cambia es todo lo que hay alrededor. Un contenedor lleva la aplicación junto con lo que necesita.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Parte 1</p>

## Qué es un contenedor

---

## Un proceso, pero aislado

- Ve **sus propios archivos**, no los de tu equipo
- Tiene **su propia red** y su propio nombre de máquina
- Puedes ponerle **un límite** de memoria y CPU

Si lo borras, tu equipo se queda como estaba.

Nota: No es magia ni una caja misteriosa. Es un proceso normal al que el sistema le enseña solo una parte del mundo.

---

## No es una máquina virtual

| | Máquina virtual | Contenedor |
| --- | --- | --- |
| **Kernel** | El suyo | El del anfitrión |
| **Al arrancar** | Carga un sistema entero | Lanza un proceso |
| **Aislamiento** | Más fuerte | Más ligero |

Nota: Se usan juntos: muchos servidores en la nube son máquinas virtuales llenas de contenedores. En Windows y Mac, Docker Desktop los ejecuta dentro de una máquina virtual con Linux.

---

## Imagen y contenedor

<div class="cols">
<div>

### Imagen

El molde. Lleva el código, las librerías y el comando de arranque. **No cambia nunca.**

</div>
<div>

### Contenedor

Una copia en marcha. Lo que escribe va a **su propia capa**, que desaparece con él.

</div>
</div>

Nota: Para quien programa: clase y objeto. De una imagen salen muchos contenedores. Insistir en que la capa desaparece, porque lo vamos a sufrir en la parte 3.

---

## De dónde sale una imagen

<ol class="flow">
<li><strong>docker.io</strong> El registro. Por defecto, Docker Hub</li>
<li><strong>library/node</strong> El repositorio</li>
<li><strong>24-slim</strong> La etiqueta. Por defecto, latest</li>
</ol>

```bash
docker pull node:24-slim
```

Nota: node:24-slim es la forma corta de docker.io/library/node:24-slim. docker run descarga la imagen si no la tienes, así que pull se usa poco. En la salida se ven las capas: las que ya tienes no se vuelven a descargar.

---

## Imágenes de confianza

- **Docker Official Images**: sistemas, lenguajes y herramientas comunes. Empieza por aquí
- **Docker Hardened Images**: mínimas y pensadas para producción
- **Verified Publisher**: de empresas verificadas por Docker
- **Sponsored OSS**: de proyectos libres que patrocina Docker

El resto lo publica la comunidad: mira quién y cuándo.

Nota: En Docker Hub puede publicar cualquiera, y el nombre no garantiza nada. Hay que buscar el distintivo.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Parte 2</p>

## Tu primer contenedor

---

## Una lista de tareas

<img src="/assets/talks/img/todo-app.png" alt="Aplicación de lista de tareas con tres tareas añadidas" width="1500" height="720" loading="lazy">

Nota: Es la aplicación de ejemplo de Docker: Node.js por detrás y React por delante. Nadie en la sala necesita tener Node.js instalado.

---

## Construir y arrancar

```bash [1|2|3|4-5]
docker build -t todo-app https://github.com/docker/getting-started-todo-app.git
docker run -d --name todo todo-app
docker ps
curl localhost:3000
# No responde
```

Está en marcha. ¿Por qué no responde? <!-- .element: class="fragment" -->

Nota: DEMO 1. La imagen ya está construida; enseñar solo el comando. Dejar que respondan: escucha en el puerto 3000, pero en el de su propia red.

---

## Abrirle una puerta

```bash [1|2]
docker rm -f todo
docker run -d --name todo -p 3000:3000 todo-app
```

`-p` conecta **tu puerto** con **el suyo**, en ese orden.

Nota: Abrir localhost:3000 y añadir una tarea. Los puertos se deciden al crear el contenedor, por eso hay que borrarlo y crear otro.

---

## Dos copias, dos vidas

```bash [1|2-3|4-5]
docker run -d --name todo-2 -p 8080:3000 todo-app
curl localhost:3000/api/items
# [{"name":"Preparar la charla", ...}]
curl localhost:8080/api/items
# []
```

La misma imagen, pero cada contenedor guarda lo suyo.

Nota: DEMO 2. Mejor con dos ventanas del navegador. Solo tiene que cambiar el puerto de nuestro lado.

---

## Mirar dentro

```bash [1|2-3|4-5]
docker logs todo
docker exec todo cat /etc/os-release
# Debian GNU/Linux 12 (bookworm)
docker exec todo ps aux
# PID 1: node src/index.js
```

Nota: El proceso número 1 es nuestra aplicación, no un sistema operativo. Es la prueba de lo que contamos en la parte 1. Para entrar a explorar: docker exec -it todo bash.

---

## Configurar sin reconstruir

```bash
docker rm -f todo-2
docker run -d --name todo-2 -p 8080:3000 \
  -e SQLITE_DB_LOCATION=/tmp/todos/todo.db \
  todo-app
```

La imagen es la misma. Cambia **una variable de entorno**.

Nota: Aquí decimos dónde guarda la aplicación su base de datos. Las variables se fijan al crear el contenedor, igual que los puertos.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Parte 3</p>

## Que no se pierdan los datos

---

## Parar no es borrar

| Comando | ¿Siguen las tareas? |
| --- | --- |
| `docker stop` y `docker start` | Sí |
| `docker rm` y `docker run` | No |

Actualizar una aplicación es borrar su contenedor y crear otro. <!-- .element: class="fragment" -->

Nota: DEMO 3. Hacerlo en directo y dejar que se vea la lista vacía. La última frase es la que preocupa: cada actualización borraría los datos.

---

## Un volumen

```bash [1-3|4-7]
docker run -d --name todo -p 3000:3000 \
  -v todo-data:/etc/todos \
  todo-app
docker rm -f todo
docker run -d --name todo -p 3000:3000 \
  -v todo-data:/etc/todos \
  todo-app
```

El contenedor es nuevo y las tareas siguen ahí.

Nota: DEMO 4. Borrar antes el contenedor anterior. Añadir una tarea entre los dos pasos. La aplicación guarda su base de datos en /etc/todos: esa es la carpeta que hay que sacar fuera.

---

## Una carpeta de tu equipo

```bash [1|2-4|5-6]
mkdir data
docker run -d --name todo -p 3000:3000 \
  -v "$(pwd)/data:/etc/todos" \
  todo-app
ls data
# todo.db
```

Con `:ro` al final, el contenedor puede leer, pero no escribir.

Nota: DEMO 5. Borrar antes el contenedor anterior. La lista sale vacía porque es otra base de datos, no la del volumen. Si se repite con :ro, la lista se ve, pero al añadir una tarea falla: SQLITE_READONLY. Por eso :ro sirve para configuración y no para una base de datos.

---

## ¿Cuál uso?

| Caso | Usa |
| --- | --- |
| Los archivos de PostgreSQL, que nunca abres | Un volumen |
| El código que editas mientras la aplicación corre | Una carpeta |
| Una configuración de nginx que solo se lee | Una carpeta con `:ro` |
| Temporales que se crean en cada arranque | Nada |

Si los datos son de la aplicación, volumen. Si los editas tú, carpeta.

Nota: Son los casos del ejercicio de la guía. Preguntar cada uno al público.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Parte 4</p>

## Varios contenedores a la vez

---

## Cambiamos SQLite por PostgreSQL

La aplicación de Docker guarda las tareas en SQLite o en MySQL. Esta versión le añade PostgreSQL:

```bash
docker build -t todo-app:postgres \
  https://github.com/nonodev96/nonodev96.github.io.git#main:ejemplos/todo-postgres
```

Una imagen puede partir de otra: solo añade **sus capas encima**.

Nota: Construirla antes de la charla, después de todo-app. Su Dockerfile tiene tres instrucciones: FROM todo-app, instalar el cliente de PostgreSQL y copiar dos archivos. Es la diferencia con la guía oficial, que usa MySQL.

---

## Una base de datos, a mano

```bash [1|2-5|6-9]
docker network create todo-net
docker run -d --name postgres --network todo-net \
  -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=todos \
  -v todo-postgres-data:/var/lib/postgresql \
  postgres:19-alpine
docker run -d --name todo --network todo-net -p 3000:3000 \
  -e POSTGRES_HOST=postgres -e POSTGRES_DB=todos \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=secret \
  todo-app:postgres
```

¿Quién se acuerda de esto el lunes? <!-- .element: class="fragment" -->

Nota: No escribirlo en directo, solo leerlo. Dos ideas: en una misma red, un contenedor encuentra a otro por su nombre (POSTGRES_HOST=postgres), y cada contenedor hace una sola cosa. PostgreSQL no publica puertos. Desde la versión 18, el volumen va en /var/lib/postgresql y no en /var/lib/postgresql/data.

---

## Lo mismo, por escrito: la aplicación

```yaml [3-5|6-10|11-13]
services:
  app:
    image: todo-app:postgres
    ports:
      - "3000:3000"
    environment:
      POSTGRES_HOST: postgres
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: todos
    depends_on:
      postgres:
        condition: service_healthy
```

Nota: Es el archivo compose.yaml. Cada opción del comando anterior tiene aquí su línea. La red no aparece porque Compose la crea sola. El final dice: espera a que PostgreSQL esté listo, no solo arrancado. La contraseña es de ejemplo.

---

## Lo mismo, por escrito: la base de datos

```yaml [2-5|6-7,13-14|8-12]
  postgres:
    image: postgres:19-alpine
    environment:
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: todos
    volumes:
      - todo-postgres-data:/var/lib/postgresql
    healthcheck:
      test: ["CMD", "pg_isready", "-h", "localhost", "-U", "postgres"]
      interval: 5s
      timeout: 5s
      retries: 5
volumes:
  todo-postgres-data:
```

Nota: El volumen se usa en el servicio y se declara al final. pg_isready viene con la imagen de PostgreSQL y dice si ya acepta conexiones.

---

## Un comando para todo

```bash [1|2|3|4]
docker compose up -d
docker compose ps
docker compose down
docker compose up -d
```

Lo tiras, lo levantas y las tareas siguen ahí.

Nota: DEMO 6. Borrar antes el contenedor todo, que usa el puerto 3000. Añadir una tarea antes del down. Avisar: con down -v también se borran los volúmenes, y no hay vuelta atrás.

---

## Lo que Compose hace por ti

| A mano | Con Compose |
| --- | --- |
| Crear la red | La crea solo |
| Recordar el orden de arranque | Espera a que PostgreSQL esté listo |
| Comandos largos en tu historial | Un archivo que compartes en Git |
| Borrar pieza a pieza | `docker compose down` |

Nota: Compose crea lo mismo que los comandos de antes: red, volumen y contenedores. Si cambias el archivo y repites up, solo recrea lo que ha cambiado.

---

## Lo que te llevas

1. Una **imagen** es el molde y un **contenedor**, una copia en marcha
2. Los contenedores se tiran, así que **los datos van fuera**
3. En la misma red, se encuentran **por su nombre**
4. Si son varios, **escríbelo en un `compose.yaml`**

---

## Sigue por aquí

- [Get started with Docker containers](https://docs.docker.com/learn/paths/get-started-with-docker-containers/), de Docker Docs: la **fuente** de esta charla
- [El ejemplo con PostgreSQL](https://github.com/nonodev96/nonodev96.github.io/tree/main/ejemplos/todo-postgres), listo para probar
- [Build and share your own images](https://docs.docker.com/learn/paths/build-and-share-your-own-images/), el siguiente paso
- [Contenedores con GPU para IA](https://github.com/nonodev96/taller-gdg), mi taller en GDG Jaén
- [De Docker Compose a producción con Traefik](https://nonodev96.github.io/blog/docker-compose-produccion-traefik/), en mi blog

Nota: Dejar esta diapositiva puesta durante las preguntas.

---
title: "Introducción a Docker"
summary: "De «en mi máquina funciona» a levantar una aplicación con su base de datos con un solo comando, siguiendo la guía oficial de Docker."
---

<!-- .slide: class="cover" -->

<p class="eyebrow">Desde cero</p>

# Introducción a Docker

<p class="lead">De «en mi máquina funciona» a levantar una aplicación con su base de datos con un comando.</p>

Nota: Preparar antes de la charla: construir la imagen todo-app (tarda un par de minutos) y descargar nginx:alpine y mysql:9.3, por si falla la wifi. La charla sigue el recorrido oficial «Get started with Docker containers».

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

## Cómo se llama una imagen

<ol class="flow">
<li><strong>docker.io</strong> El registro. Por defecto, Docker Hub</li>
<li><strong>library/node</strong> El repositorio</li>
<li><strong>22-slim</strong> La etiqueta. Por defecto, latest</li>
</ol>

`node:22-slim` es lo mismo, pero en corto.

Nota: En Docker Hub publica cualquiera. Para empezar, usar las que llevan el distintivo Docker Official Image, y mirar siempre quién publica y cuándo se actualizó.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Parte 2</p>

## Tu primer contenedor

---

## Una lista de tareas

![Aplicación de lista de tareas con tres tareas añadidas](/assets/talks/img/todo-app.png)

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

```bash
docker run -d --name web -p 8080:80 \
  -v "$(pwd):/usr/share/nginx/html:ro" \
  nginx:alpine
```

Editas `index.html`, recargas y ya está. Con `:ro`, el contenedor solo puede leer.

Nota: DEMO 5. Borrar antes todo-2, que usa el puerto 8080. Tener un index.html preparado, cambiar una palabra y recargar el navegador.

---

## ¿Cuál uso?

| Si los datos son de | Usa | Por ejemplo |
| --- | --- | --- |
| **La aplicación** | Un volumen | Una base de datos |
| **Tuyos, y los editas** | Una carpeta | Tu código |
| **Tuyos, solo para leer** | Una carpeta con `:ro` | Una configuración |
| **Nadie** | Nada | Archivos temporales |

Nota: Preguntar cada caso al público antes de enseñar la respuesta.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Parte 4</p>

## Varios contenedores a la vez

---

## Una base de datos, a mano

```bash [1|2-5|6-9]
docker network create todo-net
docker run -d --name mysql --network todo-net \
  -e MYSQL_ROOT_PASSWORD=secret -e MYSQL_DATABASE=todos \
  -v todo-mysql-data:/var/lib/mysql \
  mysql:9.3
docker run -d --name todo --network todo-net -p 3000:3000 \
  -e MYSQL_HOST=mysql -e MYSQL_USER=root \
  -e MYSQL_PASSWORD=secret -e MYSQL_DB=todos \
  todo-app
```

¿Quién se acuerda de esto el lunes? <!-- .element: class="fragment" -->

Nota: No escribirlo en directo, solo leerlo. Dos ideas: en una misma red, un contenedor encuentra a otro por su nombre (MYSQL_HOST=mysql), y cada contenedor hace una sola cosa. MySQL no publica puertos.

---

## Lo mismo, por escrito: la aplicación

```yaml [3-5|6-10|11-13]
services:
  app:
    image: todo-app
    ports:
      - "3000:3000"
    environment:
      MYSQL_HOST: mysql
      MYSQL_USER: root
      MYSQL_PASSWORD: secret
      MYSQL_DB: todos
    depends_on:
      mysql:
        condition: service_healthy
```

Nota: Es el archivo compose.yaml. Cada opción del comando anterior tiene aquí su línea. La red no aparece porque Compose la crea sola. El final dice: espera a que MySQL esté listo, no solo arrancado. La contraseña es de ejemplo.

---

## Lo mismo, por escrito: la base de datos

```yaml [2-5|6-7,11-12|8-10]
  mysql:
    image: mysql:9.3
    environment:
      MYSQL_ROOT_PASSWORD: secret
      MYSQL_DATABASE: todos
    volumes:
      - todo-mysql-data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "127.0.0.1"]
      interval: 5s
volumes:
  todo-mysql-data:
```

Nota: La guía oficial usa localhost en el healthcheck. Con 127.0.0.1 se evita un fallo intermitente: la primera vez, MySQL arranca un servidor temporal que ya responde por localhost y luego se reinicia.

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

## Lo que te llevas

1. Una **imagen** es el molde y un **contenedor**, una copia en marcha
2. Los contenedores se tiran, así que **los datos van fuera**
3. En la misma red, se encuentran **por su nombre**
4. Si son varios, **escríbelo en un `compose.yaml`**

---

## Sigue por aquí

- [Primeros pasos con contenedores](https://docs.docker.com/learn/paths/get-started-with-docker-containers/), la guía oficial que sigue esta charla
- [Crea y comparte tus imágenes](https://docs.docker.com/learn/paths/build-and-share-your-own-images/), el siguiente paso
- [Contenedores con GPU para IA](https://github.com/nonodev96/taller-gdg), mi taller en GDG Jaén
- [De Docker Compose a producción con Traefik](https://nonodev96.github.io/blog/docker-compose-produccion-traefik/), en mi blog

Nota: Dejar esta diapositiva puesta durante las preguntas.

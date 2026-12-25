---
title: "Introduction to Docker"
summary: "From “it works on my machine” to bringing up an application and its database with a single command, following the official Docker Docs guide."
---

<!-- .slide: class="cover" -->

<p class="eyebrow">From scratch</p>

# Introduction to Docker

<p class="lead">From “it works on my machine” to bringing up an application and its database with one command.</p>

[Based on “Get started with Docker containers”, from Docker Docs](https://docs.docker.com/learn/paths/get-started-with-docker-containers/)

Note: Prepare before the talk: build the todo-app image (it takes a couple of minutes) and todo-app:postgres, and pull postgres:19-alpine, in case the wifi fails. The talk follows the official “Get started with Docker containers” path.

---

<!-- .slide: class="divider" -->

## “Well, it works on my machine”

Note: Pause. Ask who has been told this, and who has said it.

---

## The same code, two places

<div class="cols">
<div>

### Your laptop

- Node.js 22
- The library you installed in March
- A database that already exists

</div>
<div>

### The server

- Node.js 18
- Another version of the library
- No database

</div>
</div>

Note: The code is identical. What changes is everything around it. A container carries the application together with what it needs.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Part 1</p>

## What a container is

---

## A process, but isolated

- It sees **its own files**, not your machine's
- It has **its own network** and its own hostname
- You can **limit** its memory and CPU

If you delete it, your machine stays as it was.

Note: It is neither magic nor a mysterious box. It is a normal process that the system shows only part of the world.

---

## It is not a virtual machine

| | Virtual machine | Container |
| --- | --- | --- |
| **Kernel** | Its own | The host's |
| **On start** | Boots a whole system | Launches a process |
| **Isolation** | Stronger | Lighter |

Note: They are used together: many cloud servers are virtual machines full of containers. On Windows and Mac, Docker Desktop runs them inside a Linux virtual machine.

---

## Image and container

<div class="cols">
<div>

### Image

The mould. It holds the code, the libraries and the start command. **It never changes.**

</div>
<div>

### Container

A running copy. What it writes goes to **its own layer**, which disappears with it.

</div>
</div>

Note: For programmers: class and object. Many containers come from one image. Stress that the layer disappears, because we will suffer it in part 3.

---

## Where an image comes from

<ol class="flow">
<li><strong>docker.io</strong> The registry. Docker Hub by default</li>
<li><strong>library/node</strong> The repository</li>
<li><strong>24-slim</strong> The tag. latest by default</li>
</ol>

```bash
docker pull node:24-slim
```

Note: node:24-slim is short for docker.io/library/node:24-slim. docker run downloads the image if you do not have it, so pull is rarely used. The output shows the layers: the ones you already have are not downloaded again.

---

## Images you can trust

- **Docker Official Images**: common systems, languages and tools. Start here
- **Docker Hardened Images**: minimal and built for production
- **Verified Publisher**: from companies verified by Docker
- **Sponsored OSS**: from open source projects sponsored by Docker

The rest is published by the community: check who and when.

Note: Anyone can publish on Docker Hub, and the name guarantees nothing. Look for the badge.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Part 2</p>

## Your first container

---

## A to-do list

<img src="/assets/talks/img/todo-app.png" alt="To-do list application with three tasks added" width="1500" height="720" loading="lazy">

Note: It is Docker's sample application: Node.js on the back end and React on the front end. Nobody in the room needs Node.js installed.

---

## Build and start

```bash [1|2|3|4-5]
docker build -t todo-app https://github.com/docker/getting-started-todo-app.git
docker run -d --name todo todo-app
docker ps
curl localhost:3000
# No answer
```

It is running. Why does it not answer? <!-- .element: class="fragment" -->

Note: DEMO 1. The image is already built; just show the command. Let them answer: it listens on port 3000, but on the port of its own network.

---

## Open a door

```bash [1|2]
docker rm -f todo
docker run -d --name todo -p 3000:3000 todo-app
```

`-p` connects **your port** to **its port**, in that order.

Note: Open localhost:3000 and add a task. Ports are decided when the container is created, so we have to delete it and create another one.

---

## Two copies, two lives

```bash [1|2-3|4-5]
docker run -d --name todo-2 -p 8080:3000 todo-app
curl localhost:3000/api/items
# [{"name":"Prepare the talk", ...}]
curl localhost:8080/api/items
# []
```

The same image, but each container keeps its own data.

Note: DEMO 2. Better with two browser windows. Only the port on our side has to change.

---

## Look inside

```bash [1|2-3|4-5]
docker logs todo
docker exec todo cat /etc/os-release
# Debian GNU/Linux 12 (bookworm)
docker exec todo ps aux
# PID 1: node src/index.js
```

Note: Process number 1 is our application, not an operating system. It proves what we said in part 1. To go in and explore: docker exec -it todo bash.

---

## Configure without rebuilding

```bash
docker rm -f todo-2
docker run -d --name todo-2 -p 8080:3000 \
  -e SQLITE_DB_LOCATION=/tmp/todos/todo.db \
  todo-app
```

The image is the same. **One environment variable** changes.

Note: Here we say where the application stores its database. Variables are set when the container is created, just like ports.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Part 3</p>

## Keeping your data

---

## Stopping is not deleting

| Command | Are the tasks still there? |
| --- | --- |
| `docker stop` and `docker start` | Yes |
| `docker rm` and `docker run` | No |

Updating an application means deleting its container and creating another. <!-- .element: class="fragment" -->

Note: DEMO 3. Do it live and let them see the empty list. The last sentence is the worrying one: every update would delete the data.

---

## A volume

```bash [1-3|4-7]
docker run -d --name todo -p 3000:3000 \
  -v todo-data:/etc/todos \
  todo-app
docker rm -f todo
docker run -d --name todo -p 3000:3000 \
  -v todo-data:/etc/todos \
  todo-app
```

The container is new and the tasks are still there.

Note: DEMO 4. Delete the previous container first. Add a task between the two steps. The application keeps its database in /etc/todos: that is the folder we have to take outside.

---

## A folder on your machine

```bash [1|2-4|5-6]
mkdir data
docker run -d --name todo -p 3000:3000 \
  -v "$(pwd)/data:/etc/todos" \
  todo-app
ls data
# todo.db
```

With `:ro` at the end, the container can read but not write.

Note: DEMO 5. Delete the previous container first. The list is empty because it is another database, not the one in the volume. If you repeat it with :ro, the list shows, but adding a task fails: SQLITE_READONLY. That is why :ro works for configuration and not for a database.

---

## Which one do I use?

| Case | Use |
| --- | --- |
| PostgreSQL files, which you never open | A volume |
| The code you edit while the application runs | A folder |
| An nginx configuration that is only read | A folder with `:ro` |
| Temporary files created on every start | Nothing |

If the data belongs to the application, a volume. If you edit it, a folder.

Note: These are the cases from the guide's exercise. Ask the audience about each one.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Part 4</p>

## Several containers at once

---

## Swapping SQLite for PostgreSQL

Docker's application stores its tasks in SQLite or MySQL. This version adds PostgreSQL:

```bash
docker build -t todo-app:postgres \
  https://github.com/nonodev96/nonodev96.github.io.git#main:ejemplos/todo-postgres
```

An image can start from another one: it only adds **its layers on top**.

Note: Build it before the talk, after todo-app. Its Dockerfile has three instructions: FROM todo-app, install the PostgreSQL client and copy two files. This is the difference with the official guide, which uses MySQL.

---

## A database, by hand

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

Who will remember this on Monday? <!-- .element: class="fragment" -->

Note: Do not type it live, just read it. Two ideas: on the same network, a container finds another by its name (POSTGRES_HOST=postgres), and each container does one thing only. PostgreSQL publishes no ports. Since version 18, the volume goes in /var/lib/postgresql and not in /var/lib/postgresql/data.

---

## The same, in writing: the application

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

Note: This is the compose.yaml file. Each option of the previous command has its line here. The network is missing because Compose creates it by itself. The end says: wait until PostgreSQL is ready, not just started. The password is an example.

---

## The same, in writing: the database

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

Note: The volume is used in the service and declared at the end. pg_isready comes with the PostgreSQL image and says whether it accepts connections yet.

---

## One command for everything

```bash [1|2|3|4]
docker compose up -d
docker compose ps
docker compose down
docker compose up -d
```

You tear it down, bring it back up and the tasks are still there.

Note: DEMO 6. Delete the todo container first, because it uses port 3000. Add a task before the down. Warn them: down -v deletes the volumes too, and there is no way back.

---

## What Compose does for you

| By hand | With Compose |
| --- | --- |
| Create the network | Creates it by itself |
| Remember the start order | Waits until PostgreSQL is ready |
| Long commands in your history | One file you share in Git |
| Delete piece by piece | `docker compose down` |

Note: Compose creates the same as the commands before: network, volume and containers. If you change the file and run up again, it only recreates what has changed.

---

## What to take away

1. An **image** is the mould and a **container**, a running copy
2. Containers are disposable, so **data lives outside**
3. On the same network, they find each other **by name**
4. If there are several, **write it down in a `compose.yaml`**

---

## Where to go next

- [Get started with Docker containers](https://docs.docker.com/learn/paths/get-started-with-docker-containers/), from Docker Docs: the **source** of this talk
- [The PostgreSQL example](https://github.com/nonodev96/nonodev96.github.io/tree/main/ejemplos/todo-postgres), ready to try
- [Build and share your own images](https://docs.docker.com/learn/paths/build-and-share-your-own-images/), the next step
- [GPU containers for AI](https://github.com/nonodev96/taller-gdg), my workshop at GDG Jaén
- [From Docker Compose to production with Traefik](https://nonodev96.github.io/en/blog/docker-compose-produccion-traefik/), on my blog

Note: Leave this slide up during the questions.

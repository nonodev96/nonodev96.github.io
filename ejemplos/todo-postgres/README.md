# Lista de tareas con PostgreSQL

Ejemplo de la charla [Introducción a Docker](https://nonodev96.github.io/charlas/introduccion-docker/).

La [aplicación de ejemplo de Docker](https://github.com/docker/getting-started-todo-app) (licencia Apache 2.0) guarda las tareas en SQLite o en MySQL. Esta imagen parte de ella y añade PostgreSQL: se activa con la variable `POSTGRES_HOST`.

```bash
# 1. La aplicación original
docker build -t todo-app https://github.com/docker/getting-started-todo-app.git
# 2. La versión con PostgreSQL
docker build -t todo-app:postgres https://github.com/nonodev96/nonodev96.github.io.git#main:ejemplos/todo-postgres
# 3. En la carpeta de este compose.yaml
docker compose up -d
```

Abre <http://localhost:3000>. `docker compose down` conserva las tareas; `docker compose down -v` las borra.

La contraseña del `compose.yaml` es solo para probar en local.

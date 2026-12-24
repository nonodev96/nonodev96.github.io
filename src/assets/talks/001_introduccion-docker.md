---
title: "Introducción a Docker"
summary: "De «en mi máquina funciona» a levantar una aplicación entera con un solo comando, paso a paso y con ejemplos que puedes repetir en casa."
---

<!-- .slide: class="cover" -->

<p class="eyebrow">Desde cero</p>

# Introducción a Docker

<p class="lead">De «en mi máquina funciona» a levantar una aplicación entera con un comando.</p>

Nota: Preguntar quién ha usado Docker y quién ha perdido una tarde instalando algo. Dejar descargadas nginx:alpine, python:3.14-slim y redis:8-alpine antes de empezar, por si falla la wifi.

---

<!-- .slide: class="divider" -->

## «Pues en mi máquina funciona»

Nota: Pausa. Preguntar a quién se lo han dicho y quién lo ha dicho. Es el problema que resuelve toda la charla.

---

## El mismo código, dos sitios

<div class="cols">
<div>

### Tu portátil

- Python 3.14
- La librería que instalaste en marzo
- Una variable que ya no recuerdas

</div>
<div>

### El servidor

- Python 3.9
- Otra versión de la librería
- Ni rastro de la variable

</div>
</div>

Nota: El código es idéntico. Lo que cambia es todo lo que hay alrededor.

---

## ¿Y si envías también lo de alrededor?

<p class="lead">Un contenedor lleva tu aplicación con todo lo que necesita para funcionar.</p>

Nota: El símil del contenedor de barco: al puerto le da igual lo que hay dentro, porque por fuera todos son iguales.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Parte 1</p>

## Usar lo que ya existe

---

## Un servidor web sin instalarlo

```bash
docker run --rm -p 8080:80 nginx:alpine
```

Abre `localhost:8080`.

Nota: DEMO 1. Enseñar la página de nginx. Pararlo con Ctrl+C y recargar: ya no está. No se ha instalado nada en el portátil.

---

## ¿Qué acaba de pasar?

<ol class="flow">
<li><strong>Buscar</strong> ¿Tengo la imagen de nginx?</li>
<li><strong>Descargar</strong> Si no, la trae de Docker Hub</li>
<li><strong>Crear</strong> Un contenedor a partir de ella</li>
<li><strong>Conectar</strong> Tu puerto 8080 con su puerto 80</li>
</ol>

Nota: El orden de los puertos se confunde siempre: primero el tuyo, después el del contenedor.

---

## Imagen y contenedor

<div class="cols">
<div>

### Imagen

La receta. No cambia y se comparte.

</div>
<div>

### Contenedor

El plato. Puedes hacer muchos con la misma receta, y tirarlos.

</div>
</div>

Nota: Para quien programa: clase y objeto. Insistir en que un contenedor se puede tirar sin pena, porque luego lo pagaremos.

---

## No es una máquina virtual

| | Máquina virtual | Contenedor |
| --- | --- | --- |
| **Lleva dentro** | Un sistema operativo completo | Tu aplicación y sus librerías |
| **Kernel** | El suyo | El del anfitrión |
| **Arranca en** | Decenas de segundos | Un segundo o menos |

Nota: En Windows y Mac, Docker Desktop usa una pequeña máquina virtual con Linux, y los contenedores comparten el kernel de esa máquina.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Parte 2</p>

## Meter lo tuyo

---

## Una aplicación que cuenta visitas

```python [4|8-10]
from flask import Flask

app = Flask(__name__)
visitas = 0

@app.get("/")
def inicio():
    global visitas
    visitas += 1
    return f"Visita número {visitas}\n"
```

Nota: Pocas líneas a propósito. Avisar de que la línea 4 nos va a dar un disgusto dentro de un rato.

---

## La receta: el Dockerfile

```dockerfile [1|2|3-4|5|6]
FROM python:3.14-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["flask", "run", "--host=0.0.0.0"]
```

Nota: 1: partimos de una imagen con Python. 2: carpeta de trabajo. 3 y 4: dependencias. 5: nuestro código. 6: qué se ejecuta al arrancar. Sin --host=0.0.0.0, Flask solo escucha dentro del contenedor. En requirements.txt solo está flask==3.1.3.

---

## Construir y arrancar

```bash [1|2|3]
docker build -t contador .
docker run -d --name contador -p 8000:5000 contador
curl localhost:8000
```

Ya funciona igual en tu máquina y en la mía.

Nota: DEMO 2. Recargar varias veces para que suba el contador.

---

## ¿Por qué copiar en dos veces?

<div class="cols">
<div>

### Primero las dependencias

Cambias una línea y reconstruyes en **0,5&nbsp;s**

</div>
<div>

### Todo de golpe

Cambias una línea y reconstruyes en **7&nbsp;s**

</div>
</div>

Docker guarda cada paso y repite solo desde el primero que cambia.

Nota: Tiempos medidos con este mismo ejemplo, que solo tiene una dependencia. En un proyecto real la diferencia son minutos.

---

## Ahora lo rompemos

```bash [1|2|3-4]
docker rm -f contador
docker run -d --name contador -p 8000:5000 contador
curl localhost:8000
# Visita número 1
```

¿Dónde están mis visitas? <!-- .element: class="fragment" -->

Nota: DEMO 3. Dejar que responda el público. Estaban en la memoria del contenedor y el contenedor se ha tirado. Los datos tienen que vivir fuera.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Parte 3</p>

## Varios contenedores a la vez

---

## Las visitas, a una base de datos

```python [5|9]
from flask import Flask
from redis import Redis

app = Flask(__name__)
redis = Redis(host="redis", decode_responses=True)

@app.get("/")
def inicio():
    return f"Visita número {redis.incr('visitas')}\n"
```

Nota: Pregunta: ¿qué dirección es "redis"? No es una IP ni un dominio. La respuesta está en la siguiente diapositiva. Añadir redis==8.2.1 a requirements.txt.

---

## Todo en un compose.yaml

```yaml [2-5|7-8|9-13]
services:
  web:
    build: .
    ports:
      - "8000:5000"

  redis:
    image: redis:8-alpine
    volumes:
      - datos:/data

volumes:
  datos:
```

Nota: El nombre del servicio es su dirección dentro de la red: por eso el código usa host="redis". Redis no publica puertos: solo la web llega a él. El volumen es la carpeta que sobrevive al contenedor.

---

## Un comando para todo

```bash [1|2-3|4-5|6-7]
docker compose up -d
curl localhost:8000
# Visita número 3
docker compose down
docker compose up -d
curl localhost:8000
# Visita número 4
```

Hemos tirado los contenedores y las visitas siguen ahí.

Nota: DEMO 4. Hacer antes dos visitas para llegar a la tercera. Es el momento de la charla: comparar con el contador que volvía a 1.

---

## Los comandos del día a día

| Quiero | Comando |
| --- | --- |
| Ver qué está en marcha | `docker compose ps` |
| Saber por qué falla | `docker compose logs -f web` |
| Entrar a mirar | `docker compose exec web bash` |
| Aplicar mis cambios | `docker compose up -d --build` |

---

## Tropiezos del primer día

- **«Port is already allocated»**: otro contenedor usa ese puerto
- **Cambio el código y no pasa nada**: falta `--build`
- **`down -v` borra los volúmenes**, y con ellos tus datos
- **No copies tus contraseñas en la imagen**: usa `.dockerignore`

Nota: Contar aquí una anécdota propia. La de borrar los datos con -v suele funcionar.

---

## Tu turno

<p class="lead">Elige un proyecto que ya tengas y escríbele un Dockerfile de seis líneas.</p>

- [Guía oficial de Docker](https://docs.docker.com/get-started/)
- [Contenedores con GPU para IA](https://github.com/nonodev96/taller-gdg), mi taller en GDG Jaén
- [De Docker Compose a producción con Traefik](https://nonodev96.github.io/blog/docker-compose-produccion-traefik/), en mi blog

Nota: Dejar esta diapositiva puesta durante las preguntas.

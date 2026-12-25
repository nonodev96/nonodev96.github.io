---
postId: 008
filename: "008_fastapi-alcazaba.md"
layout: "post"
title: "Introducción a fastapi-alcazaba"
cover: "/assets/development/cover.png"
slug: "fastapi-alcazaba"
chips:
  - label: "2026-12-20"
    icon: "pi pi-calendar"
  - label: "20 min"
    icon: "pi pi-clock"
authors:
  - id: 0
    name: "nonodev96"
    image: "/assets/development/avatar.png"
categories:
  - Python
  - FastAPI
keywords:
  - Python
  - FastAPI
  - Security
  - Open source
summary: "Alcazaba es mi librería para FastAPI: caché de respuestas, límites de tasa, idempotencia, autenticación, autorización, webhooks, cola de tareas y más, en un solo paquete pensado con la seguridad por delante. Vemos qué incluye, cómo se instala y una API de ejemplo en tres pasos."
description: "fastapi-alcazaba, una librería para FastAPI con caché, límites de tasa, idempotencia, autenticación, webhooks y cola de tareas. Instalación y ejemplo."
---

Casi todas las APIs hechas con [FastAPI](https://fastapi.tiangolo.com/) acaban necesitando lo mismo: una caché para no repetir trabajo, un límite de peticiones por cliente, protección contra pagos duplicados, sesiones, CSRF, webhooks firmados, una cola de tareas… Y casi siempre se escribe a mano, proyecto tras proyecto, con los mismos fallos de seguridad sutiles.

**[Alcazaba](https://github.com/nonodev96/fastapi-alcazaba)** (`fastapi-alcazaba`) es la librería que he escrito para no volver a hacerlo. Reúne esas piezas en un solo paquete, probadas contra servidores reales y diseñadas para que la opción por defecto sea la segura.

## Qué incluye

Todas las herramientas comparten **un backend** (memoria, Redis, Valkey, memcached o DynamoDB), **un formato de errores** y **unas métricas**. Las principales:

| Herramienta | Módulo | Qué hace |
| --- | --- | --- |
| Caché de respuestas | `response_cache` | `@cache` para endpoints y funciones, invalidación por etiquetas, entradas firmadas o cifradas |
| Límites | `rate_limit` | ventana deslizante y máximo de peticiones simultáneas, compartidos por todos los procesos |
| Idempotencia | `idempotency` | un POST reintentado recibe la primera respuesta en vez de ejecutarse dos veces |
| Autenticación | `auth` | JWT con rotación de claves, bearer, sesiones, OAuth2, OpenID Connect, SAML, API keys, passkeys y segundo factor (TOTP) |
| Contraseñas | `auth` | rechaza las débiles, comunes o filtradas (zxcvbn, Have I Been Pwned), hash scrypt con _pepper_ |
| Autorización | `authz` | una política de Casbin, Cedar u Open Policy Agent decide quién puede hacer qué |
| Apps de navegador | `security` | sesiones en servidor, CSRF, cabeceras de seguridad, tamaño máximo del cuerpo |
| Webhooks y llamadas salientes | `webhooks`, `outbound` | verificar y enviar webhooks firmados; timeouts, _circuit breakers_ y protección SSRF para httpx |
| Subidas | `uploads` | tipo real según los bytes, tamaño, dimensiones, nombres seguros, URLs firmadas para S3 |
| Trabajo en segundo plano | `background` | cola de tareas, tareas programadas, locks, elección de líder y _outbox_ |
| Observabilidad | `observability`, `telemetry` | errores RFC 9457, IDs de petición, health checks, OpenTelemetry |
| Contabilidad y auditoría | `accounting`, `audit` | consumo por usuario o plan con cuotas; registro firmado y encadenado de quién hizo qué |
| Países y España | `countries` | países ISO 3166-1; provincias, códigos postales, DNI, NIE, NIF y CIF validados como campos de Pydantic |

## Instalación

Necesita Python 3.11 o superior, FastAPI 0.115+ y Pydantic v2.

```bash
pip install fastapi-alcazaba              # solo backend en memoria
pip install "fastapi-alcazaba[redis]"     # o [valkey], [memcache], [dynamodb], [all]
pip install "fastapi-alcazaba[casbin]"    # para el ejemplo de autorización
```

## Una API en tres pasos

Vamos a montar una pequeña API de una tienda con caché, límite de peticiones y autorización. Es la misma idea que el _quickstart_ de la documentación, traducida.

```python
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

import casbin
from fastapi import Depends, FastAPI, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from fastapi_alcazaba import FastAPIAuthz, FastAPICache, FastAPIRateLimiter
from fastapi_alcazaba.backends.inmemory import InMemoryBackend
from fastapi_alcazaba.response_cache import cache


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    # En producción, RedisBackend o ValkeyBackend: compartido por todos los procesos
    FastAPICache.init(InMemoryBackend(), prefix="tienda")
    yield


app = FastAPI(lifespan=lifespan)


class Producto(BaseModel):
    nombre: str
    precio: float


PRODUCTOS = {1: Producto(nombre="Aceite de oliva", precio=9.5)}
TOKENS = {"ana-token": "ana", "ben-token": "ben"}  # en tu app, tu autenticación


def usuario_actual(
    credenciales: Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())],
) -> str:
    if credenciales.credentials not in TOKENS:
        raise HTTPException(401, "Token no válido", headers={"WWW-Authenticate": "Bearer"})
    return TOKENS[credenciales.credentials]


aqui = Path(__file__).parent
enforcer = casbin.Enforcer(str(aqui / "model.conf"), str(aqui / "policy.csv"))
authz = FastAPIAuthz(enforcer, subject=usuario_actual)


@app.get(
    "/productos/{producto_id}",
    dependencies=[Depends(FastAPIRateLimiter(times=5, minutes=1))],  # 5 por minuto y cliente
)
@cache(expire=60, tags=lambda producto_id, **_: [f"producto:{producto_id}"])
async def leer_producto(producto_id: int) -> Producto:
    if producto_id not in PRODUCTOS:
        raise HTTPException(404, "No existe ese producto")
    return PRODUCTOS[producto_id]


@app.put("/productos/{producto_id}", dependencies=[Depends(authz)])
async def actualizar_producto(producto_id: int, producto: Producto) -> Producto:
    if producto_id not in PRODUCTOS:
        raise HTTPException(404, "No existe ese producto")
    PRODUCTOS[producto_id] = producto
    await FastAPICache.invalidate_tags(f"producto:{producto_id}")  # borra la respuesta cacheada
    return producto
```

### 1. Caché

`FastAPICache.init()` dice dónde viven las entradas y `@cache(expire=60)` guarda cada respuesta 60 segundos. Va **entre** `@app.get(...)` y la función: si va encima, FastAPI registraría la función sin caché.

```text
$ curl -i http://127.0.0.1:8000/productos/1
cache-status: Alcazaba; fwd=miss; stored

$ curl -i http://127.0.0.1:8000/productos/1
cache-status: Alcazaba; hit; ttl=60
```

La primera petición ejecuta la función y guarda el resultado; la segunda sale de la caché. Un 404 nunca se cachea. Las peticiones con `Authorization`, `Cookie` o `X-API-Key` tienen entradas propias y se envían como `Cache-Control: private`: un usuario nunca recibe la respuesta de otro.

Con `tags=` cada entrada lleva la etiqueta `producto:1`, y `invalidate_tags` la borra cuando el producto cambia.

### 2. Límite de peticiones

`FastAPIRateLimiter(times=5, minutes=1)` es una dependencia normal de FastAPI: se puede poner en una ruta, en un router o en toda la app. A la sexta petición del minuto:

```text
HTTP/1.1 429 Too Many Requests
ratelimit: "5/60s";r=0;t=34
ratelimit-policy: "5/60s";q=5;w=60
retry-after: 34
```

Todas las respuestas llevan la cabecera `RateLimit` (`r`: peticiones que quedan, `t`: segundos hasta que haya más), así el cliente puede frenar antes de llegar al límite.

### 3. Autorización con Casbin

`FastAPIAuthz` pregunta a la política si el usuario puede hacer esa acción sobre esa ruta. Con este modelo de roles:

```ini
# model.conf
[request_definition]
r = sub, obj, act

[policy_definition]
p = sub, obj, act

[role_definition]
g = _, _

[policy_effect]
e = some(where (p.eft == allow))

[matchers]
m = g(r.sub, p.sub) && keyMatch2(r.obj, p.obj) && r.act == p.act
```

```text
# policy.csv: el rol staff puede editar productos, y ana es staff
p, staff, /productos/:id, PUT
g, ana, staff
```

Con el token de Ana el `PUT` devuelve 200; con el de Ben, 403. La misma dependencia funciona con Cedar u Open Policy Agent cambiando el _enforcer_.

## Dos ejemplos más

**Idempotencia.** Si un cliente reintenta un pago porque se cortó la conexión, no se debe cobrar dos veces. Sobre la misma app, con el middleware el cliente manda una cabecera `Idempotency-Key` y los reintentos reciben la respuesta original:

```python
import secrets

from fastapi_alcazaba.idempotency import IdempotencyMiddleware, require_idempotency_key

app.add_middleware(IdempotencyMiddleware)


class Pago(BaseModel):
    importe: int  # en céntimos


@app.post("/pagos", status_code=201)
async def pagar(
    pago: Pago,
    clave: Annotated[str, Depends(require_idempotency_key)],  # 400 si falta la cabecera
) -> dict:
    cargo = f"ch_{secrets.token_hex(8)}"  # aquí se cobraría la tarjeta
    return {"cargo": cargo, "importe": pago.importe}
```

| Petición | Respuesta |
| --- | --- |
| Primera, con la clave `"7f3c9a"` | `201`, se ejecuta y se guarda |
| Reintento con la misma clave y el mismo cuerpo | `201` idéntico, con `Idempotent-Replayed: true`, sin ejecutar |
| Misma clave, otro cuerpo | `422`: es un fallo del cliente, no un reintento |
| Reintento mientras la primera sigue en curso | `409` con `Retry-After` |
| Sin cabecera | `400` |

**Datos de España.** Los identificadores fiscales y los códigos postales se validan como cualquier campo de Pydantic, y un dato incorrecto es un 422 que explica el motivo:

```python
from pydantic import BaseModel
from fastapi_alcazaba.countries import CountryCode
from fastapi_alcazaba.countries.spain import NIF, SpanishPostalCode, province_for_postal_code


class Cliente(BaseModel):
    pais: CountryCode            # "es" → "ES"
    nif: NIF                     # DNI, NIE, NIF K/L/M o CIF, con su letra de control
    codigo_postal: SpanishPostalCode


Cliente(pais="es", nif="12.345.678-z", codigo_postal="18001")
# pais='ES' nif='12345678Z' codigo_postal='18001'

province_for_postal_code("18001").name  # 'Granada'

Cliente(pais="ES", nif="12345678A", codigo_postal="18001")
# ValidationError: the DNI's control letter doesn't match
```

## Principios de diseño

- **Seguro por defecto.** Las herramientas de seguridad (revocación de tokens, idempotencia, sesiones, webhooks, cola de tareas) **fallan cerradas**: si el backend no responde, devuelven 503 en vez de dejar pasar. Las de rendimiento, como la caché, fallan abiertas: sin caché la app sigue funcionando.
- **Ningún secreto en claro.** Los tokens se guardan como _hash_, las identidades llegan al backend como SHA-256, y ni los logs ni los mensajes de error incluyen valores sensibles.
- **Estado separado de la caché.** Locks, contadores, sesiones y revocaciones viven en claves distintas de las respuestas cacheadas: vaciar la caché nunca reinicia un límite ni "des-revoca" un token.
- **Rotación de secretos.** Donde hay un secreto se acepta una lista: el primero firma o cifra, todos verifican. Así se cambia una clave sin cortar el servicio.
- **Estándares.** `Cache-Status` (RFC 9211), cabeceras `RateLimit`, errores `application/problem+json` (RFC 9457), `Idempotency-Key` y Standard Webhooks, para que cualquier cliente sepa qué hacer.

## En producción

En memoria vale para probar, pero con varios procesos o servidores cada uno tendría su propia caché y sus propios contadores. En producción se cambia una línea por un backend compartido:

```python
import redis.asyncio as redis
from fastapi_alcazaba.backends.redis import RedisBackend

FastAPICache.init(RedisBackend(redis.from_url("redis://localhost:6379")), prefix="tienda")
```

La documentación tiene una guía de puesta en producción con el resto: claves de firma, Redis Cluster, métricas y la configuración de cada extra.

## Enlaces

- [Código en GitHub](https://github.com/nonodev96/fastapi-alcazaba)
- [Documentación](https://nonodev96.github.io/fastapi-alcazaba/)
- [Ejemplos](https://nonodev96.github.io/fastapi-alcazaba/latest/examples/), cada uno una app que funciona tal cual
- [Paquete en PyPI](https://pypi.org/project/fastapi-alcazaba/)
- [Modelo de seguridad](https://nonodev96.github.io/fastapi-alcazaba/latest/guide/security-model/)

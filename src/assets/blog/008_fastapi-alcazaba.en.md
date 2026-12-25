---
postId: 008
filename: "008_fastapi-alcazaba.en.md"
layout: "post"
title: "Introducing fastapi-alcazaba"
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
summary: "Alcazaba is my library for FastAPI: response caching, rate limits, idempotency, authentication, authorization, webhooks, a task queue and more, in a single package designed with security first. We look at what it includes, how to install it and an example API in three steps."
description: "fastapi-alcazaba, a library for FastAPI with caching, rate limits, idempotency, authentication, webhooks and a task queue. How to install it and an example."
---

Almost every API built with [FastAPI](https://fastapi.tiangolo.com/) ends up needing the same things: a cache to avoid repeating work, a per-client request limit, protection against duplicate payments, sessions, CSRF, signed webhooks, a task queue… And it is almost always written by hand, project after project, with the same subtle security bugs.

**[Alcazaba](https://github.com/nonodev96/fastapi-alcazaba)** (`fastapi-alcazaba`) is the library I wrote so I never have to do that again. It brings those pieces together in a single package, tested against real servers and designed so that the default option is the secure one.

## What it includes

All the tools share **one backend** (memory, Redis, Valkey, memcached or DynamoDB), **one error format** and **one set of metrics**. The main ones:

| Tool | Module | What it does |
| --- | --- | --- |
| Response cache | `response_cache` | `@cache` for endpoints and functions, tag-based invalidation, signed or encrypted entries |
| Limits | `rate_limit` | sliding window and maximum concurrent requests, shared by every process |
| Idempotency | `idempotency` | a retried POST gets the first response instead of running twice |
| Authentication | `auth` | JWT with key rotation, bearer, sessions, OAuth2, OpenID Connect, SAML, API keys, passkeys and second factor (TOTP) |
| Passwords | `auth` | rejects weak, common or leaked ones (zxcvbn, Have I Been Pwned), scrypt hashing with a _pepper_ |
| Authorization | `authz` | a Casbin, Cedar or Open Policy Agent policy decides who can do what |
| Browser apps | `security` | server-side sessions, CSRF, security headers, maximum body size |
| Webhooks and outbound calls | `webhooks`, `outbound` | verify and send signed webhooks; timeouts, _circuit breakers_ and SSRF protection for httpx |
| Uploads | `uploads` | real type from the bytes, size, dimensions, safe names, signed S3 URLs |
| Background work | `background` | task queue, scheduled tasks, locks, leader election and _outbox_ |
| Observability | `observability`, `telemetry` | RFC 9457 errors, request IDs, health checks, OpenTelemetry |
| Accounting and auditing | `accounting`, `audit` | usage per user or plan with quotas; a signed, chained record of who did what |
| Countries and Spain | `countries` | ISO 3166-1 countries; Spanish provinces, postcodes, DNI, NIE, NIF and CIF validated as Pydantic fields |

## Installation

It needs Python 3.11 or later, FastAPI 0.115+ and Pydantic v2.

```bash
pip install fastapi-alcazaba              # in-memory backend only
pip install "fastapi-alcazaba[redis]"     # or [valkey], [memcache], [dynamodb], [all]
pip install "fastapi-alcazaba[casbin]"    # for the authorization example
```

## An API in three steps

Let's build a small shop API with caching, a request limit and authorization. It is the same idea as the _quickstart_ in the documentation.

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
    # In production, RedisBackend or ValkeyBackend: shared by every process
    FastAPICache.init(InMemoryBackend(), prefix="shop")
    yield


app = FastAPI(lifespan=lifespan)


class Product(BaseModel):
    name: str
    price: float


PRODUCTS = {1: Product(name="Olive oil", price=9.5)}
TOKENS = {"ana-token": "ana", "ben-token": "ben"}  # in your app, your authentication


def current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())],
) -> str:
    if credentials.credentials not in TOKENS:
        raise HTTPException(401, "Invalid token", headers={"WWW-Authenticate": "Bearer"})
    return TOKENS[credentials.credentials]


here = Path(__file__).parent
enforcer = casbin.Enforcer(str(here / "model.conf"), str(here / "policy.csv"))
authz = FastAPIAuthz(enforcer, subject=current_user)


@app.get(
    "/products/{product_id}",
    dependencies=[Depends(FastAPIRateLimiter(times=5, minutes=1))],  # 5 per minute per client
)
@cache(expire=60, tags=lambda product_id, **_: [f"product:{product_id}"])
async def read_product(product_id: int) -> Product:
    if product_id not in PRODUCTS:
        raise HTTPException(404, "No such product")
    return PRODUCTS[product_id]


@app.put("/products/{product_id}", dependencies=[Depends(authz)])
async def update_product(product_id: int, product: Product) -> Product:
    if product_id not in PRODUCTS:
        raise HTTPException(404, "No such product")
    PRODUCTS[product_id] = product
    await FastAPICache.invalidate_tags(f"product:{product_id}")  # drops the cached response
    return product
```

### 1. Caching

`FastAPICache.init()` says where the entries live and `@cache(expire=60)` stores each response for 60 seconds. It goes **between** `@app.get(...)` and the function: if it goes above, FastAPI would register the function without the cache.

```text
$ curl -i http://127.0.0.1:8000/products/1
cache-status: Alcazaba; fwd=miss; stored

$ curl -i http://127.0.0.1:8000/products/1
cache-status: Alcazaba; hit; ttl=60
```

The first request runs the function and stores the result; the second comes from the cache. A 404 is never cached. Requests with `Authorization`, `Cookie` or `X-API-Key` get their own entries and are sent as `Cache-Control: private`: a user never receives someone else's response.

With `tags=` each entry carries the tag `product:1`, and `invalidate_tags` deletes it when the product changes.

### 2. Request limits

`FastAPIRateLimiter(times=5, minutes=1)` is a regular FastAPI dependency: you can put it on a route, on a router or on the whole app. On the sixth request within the minute:

```text
HTTP/1.1 429 Too Many Requests
ratelimit: "5/60s";r=0;t=34
ratelimit-policy: "5/60s";q=5;w=60
retry-after: 34
```

Every response carries the `RateLimit` header (`r`: requests left, `t`: seconds until there are more), so the client can slow down before hitting the limit.

### 3. Authorization with Casbin

`FastAPIAuthz` asks the policy whether the user can perform that action on that route. With this role model:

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
# policy.csv: the staff role can edit products, and ana is staff
p, staff, /products/:id, PUT
g, ana, staff
```

With Ana's token the `PUT` returns 200; with Ben's, 403. The same dependency works with Cedar or Open Policy Agent by swapping the _enforcer_.

## Two more examples

**Idempotency.** If a client retries a payment because the connection dropped, it must not be charged twice. On the same app, with the middleware the client sends an `Idempotency-Key` header and retries get the original response:

```python
import secrets

from fastapi_alcazaba.idempotency import IdempotencyMiddleware, require_idempotency_key

app.add_middleware(IdempotencyMiddleware)


class Payment(BaseModel):
    amount: int  # in cents


@app.post("/payments", status_code=201)
async def pay(
    payment: Payment,
    key: Annotated[str, Depends(require_idempotency_key)],  # 400 if the header is missing
) -> dict:
    charge = f"ch_{secrets.token_hex(8)}"  # this is where the card would be charged
    return {"charge": charge, "amount": payment.amount}
```

| Request | Response |
| --- | --- |
| First, with the key `"7f3c9a"` | `201`, runs and is stored |
| Retry with the same key and the same body | identical `201`, with `Idempotent-Replayed: true`, without running |
| Same key, different body | `422`: it is a client bug, not a retry |
| Retry while the first is still running | `409` with `Retry-After` |
| No header | `400` |

**Spanish data.** Tax IDs and postcodes are validated like any other Pydantic field, and wrong data is a 422 that explains why:

```python
from pydantic import BaseModel
from fastapi_alcazaba.countries import CountryCode
from fastapi_alcazaba.countries.spain import NIF, SpanishPostalCode, province_for_postal_code


class Customer(BaseModel):
    country: CountryCode         # "es" → "ES"
    nif: NIF                     # DNI, NIE, NIF K/L/M or CIF, with its check letter
    postal_code: SpanishPostalCode


Customer(country="es", nif="12.345.678-z", postal_code="18001")
# country='ES' nif='12345678Z' postal_code='18001'

province_for_postal_code("18001").name  # 'Granada'

Customer(country="ES", nif="12345678A", postal_code="18001")
# ValidationError: the DNI's control letter doesn't match
```

## Design principles

- **Secure by default.** The security tools (token revocation, idempotency, sessions, webhooks, task queue) **fail closed**: if the backend does not respond, they return 503 instead of letting the request through. The performance ones, such as the cache, fail open: without a cache the app keeps working.
- **No secret in plain text.** Tokens are stored as a _hash_, identities reach the backend as SHA-256, and neither logs nor error messages include sensitive values.
- **State kept apart from the cache.** Locks, counters, sessions and revocations live in different keys from the cached responses: clearing the cache never resets a limit or "un-revokes" a token.
- **Secret rotation.** Wherever there is a secret, a list is accepted: the first one signs or encrypts, all of them verify. That way a key can be changed without interrupting the service.
- **Standards.** `Cache-Status` (RFC 9211), `RateLimit` headers, `application/problem+json` errors (RFC 9457), `Idempotency-Key` and Standard Webhooks, so any client knows what to do.

## In production

In-memory is fine for trying it out, but with several processes or servers each one would have its own cache and its own counters. In production you change one line for a shared backend:

```python
import redis.asyncio as redis
from fastapi_alcazaba.backends.redis import RedisBackend

FastAPICache.init(RedisBackend(redis.from_url("redis://localhost:6379")), prefix="shop")
```

The documentation has a production guide with the rest: signing keys, Redis Cluster, metrics and the configuration of each extra.

## Links

- [Code on GitHub](https://github.com/nonodev96/fastapi-alcazaba)
- [Documentation](https://nonodev96.github.io/fastapi-alcazaba/)
- [Examples](https://nonodev96.github.io/fastapi-alcazaba/latest/examples/), each one an app that works as is
- [Package on PyPI](https://pypi.org/project/fastapi-alcazaba/)
- [Security model](https://nonodev96.github.io/fastapi-alcazaba/latest/guide/security-model/)

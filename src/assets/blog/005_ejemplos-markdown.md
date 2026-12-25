---
postId: 005
filename: "005_ejemplos-markdown.md"
layout: "post"
title: "Ejemplos de Markdown"
cover: "/assets/development/cover.png"
slug: "ejemplos-markdown"
chips:
  - label: "2023-12-16"
    icon: "pi pi-calendar"
  - label: "10 min"
    icon: "pi pi-clock"
authors:
  - id: 0
    name: "nonodev96"
    image: "/assets/development/avatar.png"
categories:
  - Markdown
keywords:
  - Markdown
  - KaTeX
  - Mermaid
summary: "Chuleta con todo lo que se puede escribir en las entradas de este blog: títulos, texto, listas, enlaces, imágenes, código, citas, tablas, tareas, emojis, fórmulas con KaTeX y diagramas con Mermaid. Cada ejemplo muestra el código y cómo se ve."
description: "Chuleta de Markdown con ejemplos: títulos, listas, enlaces, imágenes, código, tablas, tareas, fórmulas con KaTeX y diagramas con Mermaid."
updated: "2026-12-20"
---

Markdown es un lenguaje de marcado ligero: se escribe como texto plano y se convierte en HTML. Esta entrada recoge todo lo que admite el blog, con el código fuente de cada ejemplo y su resultado justo debajo.

## Títulos

```markdown
# Título 1
## Título 2
### Título 3
#### Título 4
```

Cada `#` añade un nivel. Así se ve un título de nivel 4:

#### Título 4

## Texto

```markdown
Texto normal con _énfasis_, **negrita**, ***las dos cosas***, ~~tachado~~ y `código en línea`.
```

Texto normal con _énfasis_, **negrita**, **_las dos cosas_**, ~~tachado~~ y `código en línea`.

Un párrafo nuevo empieza tras una línea en blanco. Para forzar un salto de línea dentro del mismo párrafo, termina la línea con dos espacios.

## Listas

```markdown
- Elemento 1
- Elemento 2
  - Subelemento 2.1
  - Subelemento 2.2
- Elemento 3

1. Primer elemento
2. Segundo elemento
3. Tercer elemento
```

- Elemento 1
- Elemento 2
  - Subelemento 2.1
  - Subelemento 2.2
- Elemento 3

1. Primer elemento
2. Segundo elemento
3. Tercer elemento

## Lista de tareas

```markdown
- [x] Tarea completada
- [ ] Tarea pendiente
```

- [x] Tarea completada
- [ ] Tarea pendiente

## Enlaces

```markdown
- [Enlace en línea](https://www.markdownguide.org)
- [Enlace con título](https://www.markdownguide.org "Guía de Markdown")
- [Enlace por referencia][guia]
- <https://nonodev96.github.io>

[guia]: https://www.markdownguide.org/basic-syntax/
```

- [Enlace en línea](https://www.markdownguide.org)
- [Enlace con título](https://www.markdownguide.org "Guía de Markdown")
- [Enlace por referencia][guia]
- <https://nonodev96.github.io>

[guia]: https://www.markdownguide.org/basic-syntax/

## Imágenes

```markdown
![Texto alternativo](/favicon.ico "Título de la imagen")
```

![Texto alternativo](/favicon.ico "Título de la imagen")

## Citas

```markdown
> Esto es una cita.
>
> > Y esto una cita anidada.
```

> Esto es una cita.
>
> > Y esto una cita anidada.

## Bloques de código

Se abren y cierran con tres comillas invertidas. Indicando el lenguaje se resalta la sintaxis:

````markdown
```python
def saludar(nombre):
    return f"Hola, {nombre}!"
```
````

```python
def saludar(nombre):
    return f"Hola, {nombre}!"
```

```typescript
interface Post {
  title: string;
  slug: string;
}

const post: Post = { title: 'Ejemplos de Markdown', slug: 'ejemplos-markdown' };
```

```bash
pnpm install
pnpm start
```

## Línea horizontal

```markdown
---
```

---

## Tablas

```markdown
| Izquierda | Centro | Derecha |
| :-------- | :----: | ------: |
| a         |   b    |       c |
| 1         |   2    |       3 |
```

| Izquierda | Centro | Derecha |
| :-------- | :----: | ------: |
| a         |   b    |       c |
| 1         |   2    |       3 |

## Emojis

```markdown
Esto es un emoji :heart: y esto otro :rocket:
```

Esto es un emoji :heart: y esto otro :rocket:

## Fórmulas con KaTeX

Las fórmulas en línea van entre `$` y las de bloque entre `$$`:

```markdown
La energía es $E = mc^2$.

$$
f(x) = \int_{-\infty}^\infty \hat f(\xi) e^{2 \pi i \xi x} d\xi
$$
```

La energía es $E = mc^2$.

$$
f(x) = \int_{-\infty}^\infty \hat f(\xi) e^{2 \pi i \xi x} d\xi
$$

## Diagramas con Mermaid

Un bloque de código con el lenguaje `mermaid` se dibuja como diagrama.

### Diagrama de flujo

````markdown
```mermaid
graph TD;
  A-->B;
  A-->C;
  B-->D;
  C-->D;
```
````

```mermaid
graph TD;
  A-->B;
  A-->C;
  B-->D;
  C-->D;
```

### Diagrama de secuencia

```mermaid
sequenceDiagram
  participant Navegador
  participant Servidor
  Navegador->>Servidor: GET /blog/ejemplos-markdown
  Servidor-->>Navegador: 200 OK (Markdown)
  Navegador->>Navegador: Renderiza HTML
```

### Gráfico de cuadrantes

En este tipo de gráfico, los textos con tildes o eñes van entre comillas; sin ellas, Mermaid da un error de sintaxis.

```mermaid
quadrantChart
    title Alcance y participación de campañas
    x-axis "Poco alcance" --> "Mucho alcance"
    y-axis "Poca participación" --> "Mucha participación"
    quadrant-1 Ampliar
    quadrant-2 Promocionar
    quadrant-3 Revisar
    quadrant-4 Mejorable
    "Campaña A": [0.3, 0.6]
    "Campaña B": [0.45, 0.23]
    "Campaña C": [0.57, 0.69]
    "Campaña D": [0.78, 0.34]
    "Campaña E": [0.40, 0.34]
    "Campaña F": [0.35, 0.78]
```

### Mapa mental

```mermaid
mindmap
  root((Markdown))
    Texto
      Énfasis
      Listas
      Citas
    Código
      En línea
      Bloques
    Extras
      Tablas
      KaTeX
      Mermaid
```

## Referencias

- [Markdown Guide](https://www.markdownguide.org)
- [GitHub Flavored Markdown](https://github.github.com/gfm/)
- [Funciones admitidas por KaTeX](https://katex.org/docs/supported.html)
- [Documentación de Mermaid](https://mermaid.js.org/intro/)

---
postId: 005
filename: "005_ejemplos-markdown.en.md"
layout: "post"
title: "Markdown examples"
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
summary: "A cheat sheet of everything you can write in the posts on this blog: headings, text, lists, links, images, code, quotes, tables, tasks, emojis, KaTeX formulas and Mermaid diagrams. Each example shows the code and how it looks."
description: "Markdown cheat sheet with examples: headings, lists, links, images, code, tables, tasks, KaTeX formulas and Mermaid diagrams, with the source of each."
updated: "2026-12-20"
---

Markdown is a lightweight markup language: you write plain text and it is converted into HTML. This post collects everything the blog supports, with the source code of each example and its result right below.

## Headings

```markdown
# Heading 1
## Heading 2
### Heading 3
#### Heading 4
```

Each `#` adds a level. This is how a level 4 heading looks:

#### Heading 4

## Text

```markdown
Plain text with _emphasis_, **bold**, ***both***, ~~strikethrough~~ and `inline code`.
```

Plain text with _emphasis_, **bold**, **_both_**, ~~strikethrough~~ and `inline code`.

A new paragraph starts after a blank line. To force a line break inside the same paragraph, end the line with two spaces.

## Lists

```markdown
- Item 1
- Item 2
  - Sub-item 2.1
  - Sub-item 2.2
- Item 3

1. First item
2. Second item
3. Third item
```

- Item 1
- Item 2
  - Sub-item 2.1
  - Sub-item 2.2
- Item 3

1. First item
2. Second item
3. Third item

## Task list

```markdown
- [x] Completed task
- [ ] Pending task
```

- [x] Completed task
- [ ] Pending task

## Links

```markdown
- [Inline link](https://www.markdownguide.org)
- [Link with a title](https://www.markdownguide.org "Markdown Guide")
- [Reference link][guide]
- <https://nonodev96.github.io>

[guide]: https://www.markdownguide.org/basic-syntax/
```

- [Inline link](https://www.markdownguide.org)
- [Link with a title](https://www.markdownguide.org "Markdown Guide")
- [Reference link][guide]
- <https://nonodev96.github.io>

[guide]: https://www.markdownguide.org/basic-syntax/

## Images

```markdown
![Alt text](/favicon.ico "Image title")
```

![Alt text](/favicon.ico "Image title")

## Quotes

```markdown
> This is a quote.
>
> > And this is a nested quote.
```

> This is a quote.
>
> > And this is a nested quote.

## Code blocks

They open and close with three backticks. Naming the language enables syntax highlighting:

````markdown
```python
def greet(name):
    return f"Hello, {name}!"
```
````

```python
def greet(name):
    return f"Hello, {name}!"
```

```typescript
interface Post {
  title: string;
  slug: string;
}

const post: Post = { title: 'Markdown examples', slug: 'ejemplos-markdown' };
```

```bash
pnpm install
pnpm start
```

## Horizontal rule

```markdown
---
```

---

## Tables

```markdown
| Left | Center | Right |
| :--- | :----: | ----: |
| a    |   b    |     c |
| 1    |   2    |     3 |
```

| Left | Center | Right |
| :--- | :----: | ----: |
| a    |   b    |     c |
| 1    |   2    |     3 |

## Emojis

```markdown
This is an emoji :heart: and this is another :rocket:
```

This is an emoji :heart: and this is another :rocket:

## KaTeX formulas

Inline formulas go between `$` and block formulas between `$$`:

```markdown
Energy is $E = mc^2$.

$$
f(x) = \int_{-\infty}^\infty \hat f(\xi) e^{2 \pi i \xi x} d\xi
$$
```

Energy is $E = mc^2$.

$$
f(x) = \int_{-\infty}^\infty \hat f(\xi) e^{2 \pi i \xi x} d\xi
$$

## Mermaid diagrams

A code block with the `mermaid` language is drawn as a diagram.

### Flowchart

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

### Sequence diagram

```mermaid
sequenceDiagram
  participant Browser
  participant Server
  Browser->>Server: GET /en/blog/ejemplos-markdown
  Server-->>Browser: 200 OK (Markdown)
  Browser->>Browser: Renders HTML
```

### Quadrant chart

```mermaid
quadrantChart
    title Reach and engagement of campaigns
    x-axis Low reach --> High reach
    y-axis Low engagement --> High engagement
    quadrant-1 Expand
    quadrant-2 Promote
    quadrant-3 Re-evaluate
    quadrant-4 Improve
    Campaign A: [0.3, 0.6]
    Campaign B: [0.45, 0.23]
    Campaign C: [0.57, 0.69]
    Campaign D: [0.78, 0.34]
    Campaign E: [0.40, 0.34]
    Campaign F: [0.35, 0.78]
```

### Mind map

```mermaid
mindmap
  root((Markdown))
    Text
      Emphasis
      Lists
      Quotes
    Code
      Inline
      Blocks
    Extras
      Tables
      KaTeX
      Mermaid
```

## References

- [Markdown Guide](https://www.markdownguide.org)
- [GitHub Flavored Markdown](https://github.github.com/gfm/)
- [Functions supported by KaTeX](https://katex.org/docs/supported.html)
- [Mermaid documentation](https://mermaid.js.org/intro/)

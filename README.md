<div align="center">

<a href="https://nonodev96.github.io/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/portada-oscuro.png">
    <img src="docs/img/portada-claro.png" width="820" alt="Portada de nonodev96.github.io, la web de Antonio Mudarra Machuca">
  </picture>
</a>

# nonodev96.github.io

Mi portfolio, mi blog y un puñado de herramientas que funcionan en el navegador.

[![Build and Deploy](https://github.com/nonodev96/nonodev96.github.io/actions/workflows/deploy.yaml/badge.svg?branch=main)](https://github.com/nonodev96/nonodev96.github.io/actions/workflows/deploy.yaml)

**[Ver la web](https://nonodev96.github.io/)** · [In English](https://nonodev96.github.io/en/)

</div>

## Qué hay

| Sección | Qué encontrarás |
| --- | --- |
| 🗂️ **[Proyectos](https://nonodev96.github.io/proyectos/)** | En qué he trabajado |
| 🎤 **[Charlas](https://nonodev96.github.io/charlas/)** | Charlas y talleres, con sus presentaciones |
| ✍️ **[Blog](https://nonodev96.github.io/blog/)** | IA, seguridad y desarrollo, con gráficos y animaciones 3D |
| 📄 **[CV](https://nonodev96.github.io/cv/)** | Experiencia, formación y premios |
| 🧰 **[Herramientas](https://nonodev96.github.io/herramientas/)** | Gratuitas y sin registro |

### Herramientas

Tus archivos no se suben a ningún servidor.

- **Archivos**: [PDF](https://nonodev96.github.io/herramientas/editor-pdf/), [imágenes](https://nonodev96.github.io/herramientas/editor-imagenes/), [vídeo](https://nonodev96.github.io/herramientas/editor-video/) y [compartir entre dispositivos](https://nonodev96.github.io/herramientas/compartir-archivos/)
- **Programar**: [Code Studio](https://nonodev96.github.io/herramientas/code-studio/) (JSON, CSV, regex, JWT, código a imagen, historial y visualizador de Git, auditor de paquetes) y [codificador](https://nonodev96.github.io/herramientas/codificador-base64-url/)
- **Juegos**: [karaoke](https://nonodev96.github.io/herramientas/juegos/karaoke/) con tu micrófono y [Trastea](https://nonodev96.github.io/clone-hero-godot/), un juego de ritmo para guitarra
- **Día a día**: [Pomodoro](https://nonodev96.github.io/herramientas/pomodoro/), [códigos QR](https://nonodev96.github.io/herramientas/generador-qr/), [contraseñas](https://nonodev96.github.io/herramientas/generador-contrasenas/) y [contraste de colores](https://nonodev96.github.io/herramientas/contraste-colores/)

## En local

Con Node.js 22 y [pnpm](https://pnpm.io/es/):

```bash
pnpm install
pnpm start   # http://localhost:4200
```

Está hecha con [Angular](https://angular.dev), se genera como HTML estático y se publica en GitHub Pages con cada cambio en `main`.

## Más documentación

- [AGENTS.md](AGENTS.md): cómo está organizado el código, cómo añadir contenido y qué comprobar. Es la guía para los agentes de IA, y también sirve para personas.
- [docs/analitica.md](docs/analitica.md): analítica, eventos y cookies.

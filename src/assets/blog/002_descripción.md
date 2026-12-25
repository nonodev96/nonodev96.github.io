---
postId: 002
filename: "002_descripción.md"
layout: "post"
title: "Descripción general del aprendizaje adversario"
cover: "/assets/development/cover.png"
slug: "descripción-general-del-aprendizaje-adversario"
chips:
  - label: "2023-12-17"
    icon: "pi pi-calendar"
  - label: "20 min"
    icon: "pi pi-clock"
authors:
  - id: 0
    name: "nonodev96"
    image: "/assets/development/avatar.png"
categories:
  - AI
  - GAN
keywords:
  - ML
  - DL
  - ANN
  - GAN
summary: "Introducción al concepto de aprendizaje adversarial en el campo del machine learning. Cubriremos los principios fundamentales del enfoque, explicando cómo funciona la interacción entre el generador y el discriminador, así como su aplicación en diversas áreas como la generación de instancias sintéticas."
description: "Qué es el aprendizaje adversario en machine learning: cómo interactúan el generador y el discriminador, y para qué sirve, como crear datos sintéticos."
updated: "2026-12-20"
---

El **aprendizaje adversario** es una forma de entrenar modelos en la que dos redes neuronales compiten entre sí. La idea la propusieron Ian Goodfellow y sus colaboradores en 2014 con las **redes generativas adversarias** (_Generative Adversarial Networks_, GAN), y desde entonces se ha convertido en una de las técnicas más usadas para generar datos sintéticos.

## Las dos piezas: generador y discriminador

- El **generador** $G$ recibe ruido aleatorio $z$ (por ejemplo, un vector que sigue una normal) y produce una instancia sintética $G(z)$: una imagen, una fila de una tabla, una señal…
- El **discriminador** $D$ recibe una instancia y devuelve la probabilidad $D(x)$ de que sea **real**, es decir, de que venga del conjunto de datos y no del generador.

```mermaid
graph LR
  Z[Ruido z] --> G[Generador G]
  G -->|instancia falsa| D[Discriminador D]
  R[Datos reales] -->|instancia real| D
  D --> P{¿Real o falsa?}
  P -.->|gradiente| D
  P -.->|gradiente| G
```

Es como un falsificador de billetes y un policía: el falsificador mejora sus copias a medida que el policía aprende a detectarlas, y el policía mejora porque las copias son cada vez mejores.

## La función objetivo

El entrenamiento es un juego _minimax_ entre ambas redes:

$$
\min_{G} \max_{D} V(D, G) = \mathbb{E}_{x \sim p_{data}}[\log D(x)] + \mathbb{E}_{z \sim p_{z}}[\log(1 - D(G(z)))]
$$

- $D$ intenta **maximizar** $V$: acertar con las reales ($D(x) \to 1$) y con las falsas ($D(G(z)) \to 0$).
- $G$ intenta **minimizar** $V$: que el discriminador se equivoque con sus instancias ($D(G(z)) \to 1$).

En la práctica, al principio $G$ es tan malo que $\log(1 - D(G(z)))$ apenas da gradiente, así que el generador suele entrenarse maximizando $\log D(G(z))$ en su lugar.

## Cómo se entrena

En cada iteración se alternan dos pasos:

1. **Paso del discriminador.** Se toma un lote de datos reales y otro generado por $G$, y se actualizan los pesos de $D$ para clasificarlos mejor.
2. **Paso del generador.** Se generan nuevas instancias y se actualizan los pesos de $G$, con $D$ congelado, para que $D$ las tome por reales.

El equilibrio teórico se alcanza cuando la distribución del generador coincide con la de los datos y el discriminador ya no puede distinguirlas: $D(x) = \frac{1}{2}$ para cualquier $x$.

## Dificultades habituales

- **Colapso de modos** (_mode collapse_): el generador aprende a producir unas pocas instancias que engañan al discriminador y deja de cubrir toda la variedad de los datos.
- **Inestabilidad**: si una red aprende mucho más rápido que la otra, el entrenamiento oscila o no converge.
- **Evaluación**: no hay una única métrica; se usan medidas como FID o Inception Score para imágenes, o la utilidad de los datos sintéticos en una tarea real.

## Variantes

| Variante   | Idea principal                                                                 |
| ---------- | ------------------------------------------------------------------------------ |
| DCGAN      | Usa redes convolucionales en generador y discriminador                         |
| cGAN       | Condiciona ambas redes a una etiqueta $y$, para generar instancias de una clase |
| AC-GAN     | El discriminador, además de real/falso, predice la clase de la instancia       |
| WGAN       | Sustituye la pérdida por la distancia de Wasserstein, más estable              |
| CycleGAN   | Traduce entre dos dominios sin pares de ejemplos (p. ej. caballo ↔ cebra)      |

## Aplicaciones

- **Generación de instancias sintéticas** para ampliar conjuntos de datos pequeños o desbalanceados.
- **Anonimización**: compartir datos que conservan las propiedades estadísticas de los originales sin exponer registros reales.
- **Imagen**: superresolución, restauración, transferencia de estilo y edición.
- **Robustez**: estudiar y defenderse de ejemplos adversarios, entradas modificadas para engañar a un modelo.

La notación matemática que se usa en estos modelos se detalla en la entrada [Notación matemática de modelos adversarios](/blog/notación-matemática-modelos-adversarios).

## Referencias

- Goodfellow, I. et al. (2014). [Generative Adversarial Nets](https://arxiv.org/abs/1406.2661).
- Odena, A., Olah, C. y Shlens, J. (2017). [Conditional Image Synthesis with Auxiliary Classifier GANs](https://arxiv.org/abs/1610.09585).
- Arjovsky, M., Chintala, S. y Bottou, L. (2017). [Wasserstein GAN](https://arxiv.org/abs/1701.07875).

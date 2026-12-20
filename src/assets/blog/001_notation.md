---
postId: 001
filename: "001_notation.md"
layout: "post"
title: "Notación matemática modelos adversarios"
cover: "/assets/development/cover.png"
slug: "notación-matemática-modelos-adversarios"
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
keywords:
  - ML
  - DL
  - ANN
  - GAN
summary: "Notación matemática de modelos adversariales, machine learning, deep learning"
---

- Se define una matriz como

$$
\begin{equation}
V = [v_{i,j}]_{i=1,...,n, j=1,...,m}
\end{equation}
$$

- $ R $ es el conjunto de los números reales
- $ Z $ es el conjunto de los números enteros
- $ Z^{+} $ es el conjunto de los números enteros positivos (números naturales)
- $ N $ es la dimensión del ejemplo en el espacio de entrada de una red neuronal feed forward, este es el espacio $ N $-Dimensional, Real-Valued Column Vector $ R^{N} $
- $ \underline{z}'$ es la traspuesta del vector columna $\underline{z}$, esto es, $\underline{z}'$ es un vector fila
- $ \lt\underline{z},\underline{y}\gt = \underline{z}' \underline{y} = \sum_{j=1}^{N}{z_{j}y_{j}} $ es el producto escalar de $ \underline{z}, \underline{y} \in R^{N} $
- $ T = \lvert X \rvert < \infty $ es el número de ejemplos en el conjunto de datos $X$
- $ K $ es el número finito de clases en $ X $ para el problema de clasificación.

## AC-GAN: función objetivo

La AC-GAN combina dos términos: $L_{S}$, la log-verosimilitud de la fuente correcta (real o falsa), y $L_{C}$, la log-verosimilitud de la clase correcta.

$$
L_{S} = E [Log P (S = real | X_{real})] + E [Log P(S = fake | X_{fake}) ]
$$

$$
L_{C} = E [Log P (C = c | X_{real})] + E [Log P(C = c | X_{fake}) ]
$$

$$
D \rightarrow \max(L_{C} + L_{S})
$$

$$
G \rightarrow \max(L_{C} - L_{S})
$$


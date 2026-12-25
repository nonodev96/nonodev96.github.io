---
postId: 001
filename: "001_notation.md"
layout: "post"
title: "Notación matemática de modelos adversarios"
cover: "/assets/development/cover.png"
slug: "notación-matemática-modelos-adversarios"
chips:
  - label: "2023-12-17"
    icon: "pi pi-calendar"
  - label: "25 min"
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
summary: "Leyenda de la notación matemática que uso para hablar de modelos adversarios: conjuntos numéricos, vectores, matrices y tensores, operaciones, funciones, machine learning, GAN y ataques, probabilidad, la función objetivo de una AC-GAN y los teoremas en los que se apoyan (Bayes, Lipschitz y Wasserstein)."
description: "Notación matemática de los modelos adversarios: conjuntos, tensores, funciones, probabilidad, la función objetivo de una AC-GAN y los teoremas que usa."
updated: "2026-12-20"
---

Esta entrada recoge la notación matemática que uso al hablar de redes generativas adversarias (GAN) y de ataques adversarios. Sale del capítulo de notación de mi Trabajo de Fin de Máster, _Redes neuronales adversarias en seguridad informática_, y sirve como leyenda para las demás entradas del blog, como [Descripción general del aprendizaje adversario](/blog/descripción-general-del-aprendizaje-adversario) o [Ataques adversarios explicados con un ejemplo en PyTorch](/blog/ataques-adversarios-fgsm-pytorch).

## Convenciones tipográficas

| Tipo | Estilo | Ejemplo |
| --- | --- | --- |
| Escalar | minúscula cursiva | $a$, $n$, $\eta$ |
| Vector | minúscula, negrita y cursiva | $\boldsymbol{a}$ |
| Matriz | mayúscula, negrita y cursiva | $\boldsymbol{A}$ |
| Tensor | mayúscula, negrita y sans serif | $\textbf{\textsf{A}}$ |
| Conjunto de datos | mayúscula de pizarra o caligráfica | $\mathbb{X}$, $\mathcal{X}$ |

## Conjuntos numéricos

| Notación | Definición |
| --- | --- |
| $\mathbb{N}$ | Números naturales |
| $\mathbb{Z}$ | Números enteros: $\lbrace \ldots, -2, -1, 0, 1, 2, \ldots \rbrace$ |
| $\mathbb{Z}^{+}$ | Enteros no negativos: $\lbrace 0, 1, 2, \ldots \rbrace$ |
| $\mathbb{Z}^{++}$ | Enteros positivos, sin el cero: $\lbrace 1, 2, \ldots \rbrace$ |
| $\mathbb{R}$ | Números reales |
| $\mathbb{C}$ | Números complejos |
| $\mathbb{R}^{n}$ | Espacio vectorial real de dimensión $n$ |
| $\epsilon$ | Una cantidad arbitrariamente pequeña |

## Vectores, matrices y tensores

| Notación | Definición |
| --- | --- |
| $\boldsymbol{a} = [a_{i}]_{i=1, \ldots, n}$ | Vector de $n$ elementos |
| $\boldsymbol{A} = [a_{i,j}]_{i=1, \ldots, n;\ j=1, \ldots, m}$ | Matriz de $n$ filas y $m$ columnas |
| $\textbf{\textsf{A}}$ | Tensor |
| $a_{i}$ | Elemento $i$ del vector $\boldsymbol{a}$; los índices empiezan en 1 |
| $A_{i,j}$ | Elemento $(i, j)$ de la matriz $\boldsymbol{A}$ |
| $\boldsymbol{A}_{i,:}$ | Fila $i$ de la matriz $\boldsymbol{A}$ |
| $\boldsymbol{A}_{:,j}$ | Columna $j$ de la matriz $\boldsymbol{A}$ |
| $\textbf{\textsf{A}}_{i,j,k}$ | Elemento $(i, j, k)$ de un tensor de tres dimensiones |
| $\textbf{\textsf{A}}_{:,:,k}$ | Corte bidimensional $k$ de un tensor de tres dimensiones |

### Vectores y matrices especiales

| Notación | Definición |
| --- | --- |
| $I_{n}$ | Matriz identidad de tamaño $n \times n$ |
| $0_{n,m}$ | Matriz de ceros de tamaño $n \times m$ |
| $1_{n,m}$ | Matriz de unos de tamaño $n \times m$ |
| $\underline{0}_{n}$ | Vector de ceros de tamaño $n$ |
| $\underline{1}_{n}$ | Vector de unos de tamaño $n$ |
| $e_{i}$ | Vector canónico $i$; en $\mathbb{R}^{3}$: $e_{1} = (1,0,0)$, $e_{2} = (0,1,0)$, $e_{3} = (0,0,1)$ |

## Operaciones

| Notación | Definición |
| --- | --- |
| $\boldsymbol{A}^{\top}$, $\underline{z}'$ | Traspuesta de una matriz o de un vector columna (un vector fila) |
| $\operatorname{rk}(\boldsymbol{A})$ | Rango de $\boldsymbol{A}$ |
| $\operatorname{tr}(\boldsymbol{A})$ | Traza de $\boldsymbol{A}$ |
| $\det(\boldsymbol{A})$, $\lvert \boldsymbol{A} \rvert$ | Determinante de $\boldsymbol{A}$ |
| $\operatorname{Im}(\Phi)$ | Imagen de la aplicación lineal $\Phi$ |
| $\ker(\Phi)$ | Núcleo (espacio nulo) de la aplicación lineal $\Phi$ |
| $\lvert x \rvert$ | Valor absoluto |
| $\lVert x \rVert_{p} = \left( \sum_{i=1}^{n} \lvert x_{i} \rvert^{p} \right)^{1/p}$ | Norma $L^{p}$ de $x$ |
| $\lVert x \rVert$ | Norma $L^{2}$ (euclídea) de $x$ |
| $\lVert x \rVert_{\infty} = \max_{i} \lvert x_{i} \rvert$ | Norma infinito: el mayor cambio en un solo componente |
| $\lVert \underline{x} - \underline{y} \rVert_{p}$ | Distancia $L^{p}$ entre $\underline{x}$ e $\underline{y}$ |
| $\underline{x} \odot \underline{m}$ | Producto elemento a elemento (de Hadamard) |
| $\langle \underline{z}, \underline{y} \rangle = \underline{z}' \underline{y} = \sum_{j=1}^{N} z_{j} y_{j}$ | Producto escalar de $\underline{z}, \underline{y} \in \mathbb{R}^{N}$ |

## Funciones y cálculo

| Notación | Definición |
| --- | --- |
| $f: \mathbb{A} \rightarrow \mathbb{B}$ | Función $f$ con dominio $\mathbb{A}$ y codominio $\mathbb{B}$ |
| $\nabla f = \left( \frac{\partial f}{\partial x_{1}}, \ldots, \frac{\partial f}{\partial x_{n}} \right)$ | Gradiente: la dirección de mayor crecimiento de $f$ |
| $\nabla f(\boldsymbol{a}) \in \mathbb{R}^{n}$ | Gradiente de $f: \mathbb{R}^{n} \rightarrow \mathbb{R}$ en el punto $\boldsymbol{a}$ |
| $\nabla_{x} J$ | Gradiente de $J$ respecto a $x$ (en un ataque, respecto a la entrada) |
| $\nabla \cdot F = \frac{\partial F_{x}}{\partial x} + \frac{\partial F_{y}}{\partial y} + \frac{\partial F_{z}}{\partial z}$ | Divergencia de un campo vectorial $F$ |
| $\nabla \times F = \left( \frac{\partial F_{z}}{\partial y} - \frac{\partial F_{y}}{\partial z}, \frac{\partial F_{x}}{\partial z} - \frac{\partial F_{z}}{\partial x}, \frac{\partial F_{y}}{\partial x} - \frac{\partial F_{x}}{\partial y} \right)$ | Rotacional de un campo vectorial $F$ |
| $f^{\ast} = \min_{x} f(x)$ | Valor mínimo de $f$ |
| $x^{\ast} \in \arg\min_{x} f(x)$ | Valor (o conjunto de valores) de $x$ que minimiza $f$ |

## Machine learning

| Notación | Definición |
| --- | --- |
| $\mathcal{X}$, $\mathbb{X}$ | Conjunto de datos, con $\mathcal{X} \subset \mathbb{R}^{N}$; su matriz de características es de tamaño $I \times K$ |
| $\mathcal{Y}$ | Conjunto de clases: $\mathcal{Y} = \lbrace 1, 2, \ldots, K \rbrace$ |
| $(x^{(i)}, y^{(i)})$ | Ejemplo $i$ del conjunto, con su etiqueta (aprendizaje supervisado) |
| $x^{(i)}$ | Ejemplo $i$ del conjunto, sin etiqueta (aprendizaje no supervisado) |
| $N$ | Dimensión del espacio de entrada |
| $I$ | Número de instancias, registros u observaciones |
| $K$ | Número de atributos o características; en clasificación, número de clases $K = \lvert \mathcal{Y} \rvert$ |
| $T$ | Conjunto de entrenamiento, $T \subset \mathcal{X}$, con $\lvert T \rvert < \infty$ |
| $V$ | Conjunto de validación, $V \subset \mathcal{X}$ |
| $\theta$ | Parámetros (pesos) del modelo |
| $\eta$ | Tasa de aprendizaje |
| $\hat{y}$ | Predicción del modelo |
| $\mathcal{L}$, $J(\theta, x, y)$ | Función de pérdida |
| $\phi$, $\varphi$ | Función de activación |
| $f(\cdot)$ | Modelo |
| $c(\cdot)$ | Modelo clasificador |
| $p(\cdot)$ | Modelo predictor |

## GAN y ataques adversarios

| Notación | Definición |
| --- | --- |
| $G$, $D$ | Red generadora y red discriminadora |
| $\theta$ | Parámetros de la red generadora $G$ |
| $\omega$ | Parámetros de la red discriminadora $D$ |
| $z$ | Ruido de entrada del generador, $z \sim p_{z}$ |
| $\mathrm{z}$ | Código latente |
| $\hat{x} = G(z)$ | Instancia generada |
| $\delta$ | Perturbación |
| $x' = x + \delta$ | Ejemplo adversario |
| $y'$ | Clase objetivo de un ataque dirigido |
| $\epsilon$ | Presupuesto de la perturbación: $\lVert \delta \rVert_{p} \leq \epsilon$ |
| $\ell_{2}$, $\ell_{\infty}$ | Norma con la que se mide la perturbación (por ejemplo, en los ataques de Carlini y Wagner) |
| $I^{LR}$, $I^{HR}$ | Imagen de baja y de alta resolución (superresolución) |

## Probabilidad y estadística

| Notación | Definición |
| --- | --- |
| $Q(x)$ | Función de densidad de probabilidad de la variable aleatoria $x$ |
| $x \sim Q$ | $x$ sigue la distribución $Q$ |
| $\mathbb{E}_{x \sim Q}[f(x)]$ | Esperanza de $f(x)$ cuando $x$ sigue la distribución $Q$ |
| $P(A \mid B)$ | Probabilidad de $A$ condicionada a $B$ |
| $H(X)$ | Entropía de $X$ |
| $I(X;Y) = H(X) - H(X \mid Y)$ | Información mutua entre $X$ e $Y$ |
| $D_{KL}(P \parallel Q)$ | Divergencia de Kullback-Leibler |
| $D_{JS}(P \parallel Q)$ | Divergencia de Jensen-Shannon |
| $W_{p}(F, G)$ | Distancia de Wasserstein entre las distribuciones $F$ y $G$ |

Las dos divergencias se definen así:

$$
D_{KL}(P \parallel Q) = \mathbb{E}_{x \sim P}\left[ \log \frac{P(x)}{Q(x)} \right]
$$

$$
D_{JS}(P \parallel Q) = \frac{1}{2} D_{KL}\left(P \parallel \frac{P + Q}{2}\right) + \frac{1}{2} D_{KL}\left(Q \parallel \frac{P + Q}{2}\right)
$$

La GAN original minimiza, en el óptimo del discriminador, la divergencia de Jensen-Shannon entre la distribución real y la generada. La WGAN la sustituye por la distancia de Wasserstein.

## Ejemplo: la función objetivo de una AC-GAN

Con esta notación, la AC-GAN (_Auxiliary Classifier GAN_) se escribe con dos términos: $L_{S}$, la log-verosimilitud de la fuente correcta (real o generada), y $L_{C}$, la log-verosimilitud de la clase correcta.

$$
L_{S} = \mathbb{E}\left[\log P(S = \text{real} \mid X_{\text{real}})\right] + \mathbb{E}\left[\log P(S = \text{fake} \mid X_{\text{fake}})\right]
$$

$$
L_{C} = \mathbb{E}\left[\log P(C = c \mid X_{\text{real}})\right] + \mathbb{E}\left[\log P(C = c \mid X_{\text{fake}})\right]
$$

El discriminador maximiza $L_{C} + L_{S}$ y el generador maximiza $L_{C} - L_{S}$:

$$
D \rightarrow \max \left( L_{C} + L_{S} \right) \qquad G \rightarrow \max \left( L_{C} - L_{S} \right)
$$

## Fundamentos matemáticos

**Teorema de Bayes.** Sean $A$ y $B$ dos eventos con $P(B) > 0$. Entonces:

$$
P(A \mid B) = \frac{P(B \mid A) P(A)}{P(B)}
$$

**Convergencia del perceptrón (Rosenblatt).** Si el conjunto de entrenamiento $\lbrace (x^{1}, z^{1}), \ldots, (x^{n}, z^{n}) \rbrace$ es linealmente separable, el perceptrón simple encuentra en un número finito de iteraciones unos pesos con los que la salida de la red coincide con la deseada para todos los patrones.

**Continuidad de Lipschitz.** Una función $f: A \rightarrow \mathbb{R}$ es Lipschitz si existe una constante $M \geq 0$ tal que

$$
\lvert f(y) - f(x) \rvert \leq M \lvert y - x \rvert \quad \forall x, y \in A
$$

La menor $M_{0}$ que cumple la desigualdad es la constante de Lipschitz. Una red con constante de Lipschitz pequeña no puede cambiar mucho su salida ante una perturbación pequeña de la entrada, por eso este concepto aparece tanto en la WGAN como en la robustez frente a ataques adversarios.

**Gradiente de la distancia de Wasserstein (Arjovsky et al., 2017).** Sea $\mathbb{P}_{r}$ una distribución cualquiera y $\mathbb{P}_{\theta}$ la distribución de $g_{\theta}(Z)$, con $Z$ una variable aleatoria de densidad $p$. Entonces existe una solución $f: \mathcal{X} \rightarrow \mathbb{R}$ al problema

$$
\max_{\lVert f \rVert_{L} \leq 1} \mathbb{E}_{x \sim \mathbb{P}_{r}}[f(x)] - \mathbb{E}_{x \sim \mathbb{P}_{\theta}}[f(x)]
$$

y, cuando ambos términos están bien definidos:

$$
\nabla_{\theta} W(\mathbb{P}_{r}, \mathbb{P}_{\theta}) = -\mathbb{E}_{z \sim p(z)}\left[\nabla_{\theta} f(g_{\theta}(z))\right]
$$

La restricción $\lVert f \rVert_{L} \leq 1$ pide que el crítico sea 1-Lipschitz. La WGAN lo aproxima recortando los pesos, y la WGAN-GP con una penalización sobre la norma del gradiente.

## Referencias

- Goodfellow, I., Bengio, Y. y Courville, A. (2016). [Deep Learning: Notation](https://www.deeplearningbook.org/contents/notation.html).
- Odena, A., Olah, C. y Shlens, J. (2017). [Conditional Image Synthesis with Auxiliary Classifier GANs](https://arxiv.org/abs/1610.09585).
- Arjovsky, M., Chintala, S. y Bottou, L. (2017). [Wasserstein GAN](https://arxiv.org/abs/1701.07875).
- Carlini, N. y Wagner, D. (2016). [Towards Evaluating the Robustness of Neural Networks](https://arxiv.org/abs/1608.04644).

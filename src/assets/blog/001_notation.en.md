---
postId: 001
filename: "001_notation.en.md"
layout: "post"
title: "Mathematical notation for adversarial models"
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
summary: "A key to the mathematical notation I use to talk about adversarial models: number sets, vectors, matrices and tensors, operations, functions, machine learning, GANs and attacks, probability, the objective function of an AC-GAN and the theorems they rely on (Bayes, Lipschitz and Wasserstein)."
description: "Mathematical notation for adversarial models: sets, tensors, functions, probability, the AC-GAN objective function and the theorems behind it."
updated: "2026-12-20"
---

This post collects the mathematical notation I use when talking about generative adversarial networks (GANs) and adversarial attacks. It comes from the notation chapter of my Master's thesis, _Adversarial neural networks in computer security_, and works as a key for the other posts on this blog, such as [An overview of adversarial learning](/en/blog/descripción-general-del-aprendizaje-adversario) or [Adversarial attacks explained with a PyTorch example](/en/blog/ataques-adversarios-fgsm-pytorch).

## Typographic conventions

| Type | Style | Example |
| --- | --- | --- |
| Scalar | lowercase italic | $a$, $n$, $\eta$ |
| Vector | lowercase, bold italic | $\boldsymbol{a}$ |
| Matrix | uppercase, bold italic | $\boldsymbol{A}$ |
| Tensor | uppercase, bold sans serif | $\textbf{\textsf{A}}$ |
| Dataset | blackboard bold or calligraphic uppercase | $\mathbb{X}$, $\mathcal{X}$ |

## Number sets

| Notation | Definition |
| --- | --- |
| $\mathbb{N}$ | Natural numbers |
| $\mathbb{Z}$ | Integers: $\lbrace \ldots, -2, -1, 0, 1, 2, \ldots \rbrace$ |
| $\mathbb{Z}^{+}$ | Non-negative integers: $\lbrace 0, 1, 2, \ldots \rbrace$ |
| $\mathbb{Z}^{++}$ | Positive integers, without zero: $\lbrace 1, 2, \ldots \rbrace$ |
| $\mathbb{R}$ | Real numbers |
| $\mathbb{C}$ | Complex numbers |
| $\mathbb{R}^{n}$ | Real vector space of dimension $n$ |
| $\epsilon$ | An arbitrarily small quantity |

## Vectors, matrices and tensors

| Notation | Definition |
| --- | --- |
| $\boldsymbol{a} = [a_{i}]_{i=1, \ldots, n}$ | Vector of $n$ elements |
| $\boldsymbol{A} = [a_{i,j}]_{i=1, \ldots, n;\ j=1, \ldots, m}$ | Matrix with $n$ rows and $m$ columns |
| $\textbf{\textsf{A}}$ | Tensor |
| $a_{i}$ | Element $i$ of vector $\boldsymbol{a}$; indices start at 1 |
| $A_{i,j}$ | Element $(i, j)$ of matrix $\boldsymbol{A}$ |
| $\boldsymbol{A}_{i,:}$ | Row $i$ of matrix $\boldsymbol{A}$ |
| $\boldsymbol{A}_{:,j}$ | Column $j$ of matrix $\boldsymbol{A}$ |
| $\textbf{\textsf{A}}_{i,j,k}$ | Element $(i, j, k)$ of a three-dimensional tensor |
| $\textbf{\textsf{A}}_{:,:,k}$ | Two-dimensional slice $k$ of a three-dimensional tensor |

### Special vectors and matrices

| Notation | Definition |
| --- | --- |
| $I_{n}$ | Identity matrix of size $n \times n$ |
| $0_{n,m}$ | Matrix of zeros of size $n \times m$ |
| $1_{n,m}$ | Matrix of ones of size $n \times m$ |
| $\underline{0}_{n}$ | Vector of zeros of size $n$ |
| $\underline{1}_{n}$ | Vector of ones of size $n$ |
| $e_{i}$ | Standard basis vector $i$; in $\mathbb{R}^{3}$: $e_{1} = (1,0,0)$, $e_{2} = (0,1,0)$, $e_{3} = (0,0,1)$ |

## Operations

| Notation | Definition |
| --- | --- |
| $\boldsymbol{A}^{\top}$, $\underline{z}'$ | Transpose of a matrix or of a column vector (a row vector) |
| $\operatorname{rk}(\boldsymbol{A})$ | Rank of $\boldsymbol{A}$ |
| $\operatorname{tr}(\boldsymbol{A})$ | Trace of $\boldsymbol{A}$ |
| $\det(\boldsymbol{A})$, $\lvert \boldsymbol{A} \rvert$ | Determinant of $\boldsymbol{A}$ |
| $\operatorname{Im}(\Phi)$ | Image of the linear map $\Phi$ |
| $\ker(\Phi)$ | Kernel (null space) of the linear map $\Phi$ |
| $\lvert x \rvert$ | Absolute value |
| $\lVert x \rVert_{p} = \left( \sum_{i=1}^{n} \lvert x_{i} \rvert^{p} \right)^{1/p}$ | $L^{p}$ norm of $x$ |
| $\lVert x \rVert$ | $L^{2}$ (Euclidean) norm of $x$ |
| $\lVert x \rVert_{\infty} = \max_{i} \lvert x_{i} \rvert$ | Infinity norm: the largest change in a single component |
| $\lVert \underline{x} - \underline{y} \rVert_{p}$ | $L^{p}$ distance between $\underline{x}$ and $\underline{y}$ |
| $\underline{x} \odot \underline{m}$ | Element-wise (Hadamard) product |
| $\langle \underline{z}, \underline{y} \rangle = \underline{z}' \underline{y} = \sum_{j=1}^{N} z_{j} y_{j}$ | Dot product of $\underline{z}, \underline{y} \in \mathbb{R}^{N}$ |

## Functions and calculus

| Notation | Definition |
| --- | --- |
| $f: \mathbb{A} \rightarrow \mathbb{B}$ | Function $f$ with domain $\mathbb{A}$ and codomain $\mathbb{B}$ |
| $\nabla f = \left( \frac{\partial f}{\partial x_{1}}, \ldots, \frac{\partial f}{\partial x_{n}} \right)$ | Gradient: the direction of steepest increase of $f$ |
| $\nabla f(\boldsymbol{a}) \in \mathbb{R}^{n}$ | Gradient of $f: \mathbb{R}^{n} \rightarrow \mathbb{R}$ at the point $\boldsymbol{a}$ |
| $\nabla_{x} J$ | Gradient of $J$ with respect to $x$ (in an attack, with respect to the input) |
| $\nabla \cdot F = \frac{\partial F_{x}}{\partial x} + \frac{\partial F_{y}}{\partial y} + \frac{\partial F_{z}}{\partial z}$ | Divergence of a vector field $F$ |
| $\nabla \times F = \left( \frac{\partial F_{z}}{\partial y} - \frac{\partial F_{y}}{\partial z}, \frac{\partial F_{x}}{\partial z} - \frac{\partial F_{z}}{\partial x}, \frac{\partial F_{y}}{\partial x} - \frac{\partial F_{x}}{\partial y} \right)$ | Curl of a vector field $F$ |
| $f^{\ast} = \min_{x} f(x)$ | Minimum value of $f$ |
| $x^{\ast} \in \arg\min_{x} f(x)$ | Value (or set of values) of $x$ that minimizes $f$ |

## Machine learning

| Notation | Definition |
| --- | --- |
| $\mathcal{X}$, $\mathbb{X}$ | Dataset, with $\mathcal{X} \subset \mathbb{R}^{N}$; its feature matrix has size $I \times K$ |
| $\mathcal{Y}$ | Set of classes: $\mathcal{Y} = \lbrace 1, 2, \ldots, K \rbrace$ |
| $(x^{(i)}, y^{(i)})$ | Example $i$ of the dataset, with its label (supervised learning) |
| $x^{(i)}$ | Example $i$ of the dataset, without a label (unsupervised learning) |
| $N$ | Dimension of the input space |
| $I$ | Number of instances, records or observations |
| $K$ | Number of attributes or features; in classification, number of classes $K = \lvert \mathcal{Y} \rvert$ |
| $T$ | Training set, $T \subset \mathcal{X}$, with $\lvert T \rvert < \infty$ |
| $V$ | Validation set, $V \subset \mathcal{X}$ |
| $\theta$ | Model parameters (weights) |
| $\eta$ | Learning rate |
| $\hat{y}$ | Model prediction |
| $\mathcal{L}$, $J(\theta, x, y)$ | Loss function |
| $\phi$, $\varphi$ | Activation function |
| $f(\cdot)$ | Model |
| $c(\cdot)$ | Classifier model |
| $p(\cdot)$ | Predictor model |

## GANs and adversarial attacks

| Notation | Definition |
| --- | --- |
| $G$, $D$ | Generator network and discriminator network |
| $\theta$ | Parameters of the generator network $G$ |
| $\omega$ | Parameters of the discriminator network $D$ |
| $z$ | Input noise of the generator, $z \sim p_{z}$ |
| $\mathrm{z}$ | Latent code |
| $\hat{x} = G(z)$ | Generated instance |
| $\delta$ | Perturbation |
| $x' = x + \delta$ | Adversarial example |
| $y'$ | Target class of a targeted attack |
| $\epsilon$ | Perturbation budget: $\lVert \delta \rVert_{p} \leq \epsilon$ |
| $\ell_{2}$, $\ell_{\infty}$ | Norm used to measure the perturbation (for example, in the Carlini and Wagner attacks) |
| $I^{LR}$, $I^{HR}$ | Low- and high-resolution image (super-resolution) |

## Probability and statistics

| Notation | Definition |
| --- | --- |
| $Q(x)$ | Probability density function of the random variable $x$ |
| $x \sim Q$ | $x$ follows the distribution $Q$ |
| $\mathbb{E}_{x \sim Q}[f(x)]$ | Expectation of $f(x)$ when $x$ follows the distribution $Q$ |
| $P(A \mid B)$ | Probability of $A$ given $B$ |
| $H(X)$ | Entropy of $X$ |
| $I(X;Y) = H(X) - H(X \mid Y)$ | Mutual information between $X$ and $Y$ |
| $D_{KL}(P \parallel Q)$ | Kullback-Leibler divergence |
| $D_{JS}(P \parallel Q)$ | Jensen-Shannon divergence |
| $W_{p}(F, G)$ | Wasserstein distance between the distributions $F$ and $G$ |

The two divergences are defined as follows:

$$
D_{KL}(P \parallel Q) = \mathbb{E}_{x \sim P}\left[ \log \frac{P(x)}{Q(x)} \right]
$$

$$
D_{JS}(P \parallel Q) = \frac{1}{2} D_{KL}\left(P \parallel \frac{P + Q}{2}\right) + \frac{1}{2} D_{KL}\left(Q \parallel \frac{P + Q}{2}\right)
$$

With an optimal discriminator, the original GAN minimizes the Jensen-Shannon divergence between the real and the generated distribution. The WGAN replaces it with the Wasserstein distance.

## Example: the objective function of an AC-GAN

With this notation, the AC-GAN (_Auxiliary Classifier GAN_) is written with two terms: $L_{S}$, the log-likelihood of the correct source (real or generated), and $L_{C}$, the log-likelihood of the correct class.

$$
L_{S} = \mathbb{E}\left[\log P(S = \text{real} \mid X_{\text{real}})\right] + \mathbb{E}\left[\log P(S = \text{fake} \mid X_{\text{fake}})\right]
$$

$$
L_{C} = \mathbb{E}\left[\log P(C = c \mid X_{\text{real}})\right] + \mathbb{E}\left[\log P(C = c \mid X_{\text{fake}})\right]
$$

The discriminator maximizes $L_{C} + L_{S}$ and the generator maximizes $L_{C} - L_{S}$:

$$
D \rightarrow \max \left( L_{C} + L_{S} \right) \qquad G \rightarrow \max \left( L_{C} - L_{S} \right)
$$

## Mathematical foundations

**Bayes' theorem.** Let $A$ and $B$ be two events with $P(B) > 0$. Then:

$$
P(A \mid B) = \frac{P(B \mid A) P(A)}{P(B)}
$$

**Perceptron convergence (Rosenblatt).** If the training set $\lbrace (x^{1}, z^{1}), \ldots, (x^{n}, z^{n}) \rbrace$ is linearly separable, the simple perceptron finds, in a finite number of iterations, weights for which the output of the network matches the desired output for every pattern.

**Lipschitz continuity.** A function $f: A \rightarrow \mathbb{R}$ is Lipschitz if there is a constant $M \geq 0$ such that

$$
\lvert f(y) - f(x) \rvert \leq M \lvert y - x \rvert \quad \forall x, y \in A
$$

The smallest $M_{0}$ that satisfies the inequality is the Lipschitz constant. A network with a small Lipschitz constant cannot change its output much when its input is slightly perturbed, which is why this concept shows up both in the WGAN and in robustness against adversarial attacks.

**Gradient of the Wasserstein distance (Arjovsky et al., 2017).** Let $\mathbb{P}_{r}$ be any distribution and $\mathbb{P}_{\theta}$ the distribution of $g_{\theta}(Z)$, with $Z$ a random variable with density $p$. Then there is a solution $f: \mathcal{X} \rightarrow \mathbb{R}$ to the problem

$$
\max_{\lVert f \rVert_{L} \leq 1} \mathbb{E}_{x \sim \mathbb{P}_{r}}[f(x)] - \mathbb{E}_{x \sim \mathbb{P}_{\theta}}[f(x)]
$$

and, when both terms are well defined:

$$
\nabla_{\theta} W(\mathbb{P}_{r}, \mathbb{P}_{\theta}) = -\mathbb{E}_{z \sim p(z)}\left[\nabla_{\theta} f(g_{\theta}(z))\right]
$$

The constraint $\lVert f \rVert_{L} \leq 1$ requires the critic to be 1-Lipschitz. The WGAN approximates it by clipping the weights, and the WGAN-GP with a penalty on the norm of the gradient.

## References

- Goodfellow, I., Bengio, Y. and Courville, A. (2016). [Deep Learning: Notation](https://www.deeplearningbook.org/contents/notation.html).
- Odena, A., Olah, C. and Shlens, J. (2017). [Conditional Image Synthesis with Auxiliary Classifier GANs](https://arxiv.org/abs/1610.09585).
- Arjovsky, M., Chintala, S. and Bottou, L. (2017). [Wasserstein GAN](https://arxiv.org/abs/1701.07875).
- Carlini, N. and Wagner, D. (2016). [Towards Evaluating the Robustness of Neural Networks](https://arxiv.org/abs/1608.04644).

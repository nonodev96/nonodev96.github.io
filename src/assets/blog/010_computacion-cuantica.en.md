---
postId: 010
filename: "010_computacion-cuantica.en.md"
layout: "post"
title: "Quantum computing from scratch, with mathematical notation and examples"
cover: "/assets/development/cover.png"
slug: "computacion-cuantica-desde-cero"
chips:
  - label: "2026-12-20"
    icon: "pi pi-calendar"
  - label: "45 min"
    icon: "pi pi-clock"
authors:
  - id: 0
    name: "nonodev96"
    image: "/assets/development/avatar.png"
categories:
  - Quantum
  - Math
  - Python
keywords:
  - Quantum computing
  - Qubit
  - Dirac
  - Entanglement
  - Deutsch
  - Grover
summary: "An introduction to quantum computing for people who can code and remember some linear algebra. Qubits, Dirac notation, measurement, the Bloch sphere, gates, the tensor product, entanglement and the Deutsch and Grover algorithms, each step with an example worked out by hand and a 40-line simulator in Python."
description: "Quantum computing for people who can code: qubits, the Bloch sphere, gates, entanglement and the Deutsch and Grover algorithms, with worked examples."
---

Quantum computing has a reputation for being incomprehensible, but the part you need to program a quantum computer is mostly **linear algebra with complex numbers**. A qubit is a two-component vector, a gate is a matrix, and running a circuit means multiplying matrices by vectors. What sets it apart from classical computing are three ideas: **superposition**, **interference** and **entanglement**.

In this post we build those three ideas from scratch. Each concept comes with its notation, an example worked out by hand and, at the end, a small Python simulator to check the numbers.

> **What you need.** Knowing how to multiply a matrix by a vector and remembering what a complex number is. For the rest of the symbols, the [blog's mathematical notation](/en/blog/notación-matemática-modelos-adversarios) uses the same conventions: scalars in italics, $\mathbb{C}$ for the complex numbers and $\mathbb{C}^{n}$ for vectors with $n$ complex components.

## 1. Refresher: complex numbers

A complex number is $z = a + bi$, with $a, b \in \mathbb{R}$ and $i^{2} = -1$. We need three operations:

| Operation | Notation | Definition |
| --- | --- | --- |
| Conjugate | $z^{*}$ | $a - bi$ |
| Squared modulus | $\lvert z \rvert^{2}$ | $z \, z^{*} = a^{2} + b^{2}$ |
| Polar form | $r e^{i\varphi}$ | $r(\cos\varphi + i \sin\varphi)$, with $r = \lvert z \rvert$ |

Euler's formula, $e^{i\varphi} = \cos\varphi + i\sin\varphi$, says that $e^{i\varphi}$ is a point on the unit circle: its modulus is always 1. We will call that $e^{i\varphi}$ a **phase**, and it will matter.

**Example.** For $z = 3 + 4i$:

$$
z^{*} = 3 - 4i, \qquad |z|^{2} = (3 + 4i)(3 - 4i) = 9 - 12i + 12i - 16i^{2} = 9 + 16 = 25 .
$$

And for any phase, $|e^{i\pi/4}|^{2} = \cos^{2}(\pi/4) + \sin^{2}(\pi/4) = 1$.

## 2. Vectors and Dirac notation

In quantum physics vectors are written in **Dirac notation** (or _bra-ket_ notation). It is just a compact way to write column and row vectors:

| Notation | Name | What it is |
| --- | --- | --- |
| $\ket{\psi}$ | ket | Column vector in $\mathbb{C}^{n}$ |
| $\bra{\psi}$ | bra | Row vector: the conjugate transpose of $\ket{\psi}$, that is, $\ket{\psi}^{\dagger}$ |
| $\braket{\varphi \vert \psi}$ | braket | Inner product: a complex number |
| $\ket{\psi}\bra{\varphi}$ | ketbra | Outer product: an $n \times n$ matrix |
| $A^{\dagger}$ | dagger | Conjugate transpose of the matrix $A$ |

If $\ket{\psi} = (\psi_{1}, \ldots, \psi_{n})^{T}$ and $\ket{\varphi} = (\varphi_{1}, \ldots, \varphi_{n})^{T}$:

$$
\braket{\varphi|\psi} = \sum_{k=1}^{n} \varphi_{k}^{*} \, \psi_{k}, \qquad \lVert \psi \rVert = \sqrt{\braket{\psi|\psi}} .
$$

Conjugating the first vector guarantees that $\braket{\psi|\psi} = \sum_{k} |\psi_{k}|^{2}$ is a non-negative real number. Two vectors are **orthogonal** if $\braket{\varphi|\psi} = 0$.

The two most important vectors in this whole post are those of the **computational basis** of $\mathbb{C}^{2}$:

$$
\ket{0} = \begin{pmatrix} 1 \\ 0 \end{pmatrix}, \qquad \ket{1} = \begin{pmatrix} 0 \\ 1 \end{pmatrix} .
$$

**Example.** $\braket{0|0} = 1 \cdot 1 + 0 \cdot 0 = 1$ and $\braket{0|1} = 1 \cdot 0 + 0 \cdot 1 = 0$: they are unit vectors and orthogonal to each other, an orthonormal basis. The outer product $\ket{0}\bra{0}$ is a matrix:

$$
\ket{0}\bra{0} = \begin{pmatrix} 1 \\ 0 \end{pmatrix} \begin{pmatrix} 1 & 0 \end{pmatrix} = \begin{pmatrix} 1 & 0 \\ 0 & 0 \end{pmatrix} .
$$

This matrix _projects_ any vector onto $\ket{0}$. We will use it in Grover's algorithm.

## 3. The qubit

A classical bit is either 0 or 1. A **qubit** is a unit vector in $\mathbb{C}^{2}$:

$$
\ket{\psi} = \alpha \ket{0} + \beta \ket{1} = \begin{pmatrix} \alpha \\ \beta \end{pmatrix}, \qquad \alpha, \beta \in \mathbb{C}, \qquad |\alpha|^{2} + |\beta|^{2} = 1 .
$$

$\alpha$ and $\beta$ are called **amplitudes**. When both are non-zero, the qubit is in a **superposition** of $\ket{0}$ and $\ket{1}$. Careful: this does not mean the qubit "is 0 and 1 at the same time", nor that it is one of the two and we just don't know which. Its state is the vector, nothing more and nothing less.

| | Classical bit | Qubit |
| --- | --- | --- |
| Possible states | $0$ or $1$ | Any $\alpha\ket{0} + \beta\ket{1}$ with $\lvert\alpha\rvert^{2} + \lvert\beta\rvert^{2} = 1$ |
| Reading it | Returns its value | Returns 0 or 1 at random and changes the state |
| Copying it | Always possible | Impossible in general (no-cloning theorem) |
| $n$ units | Store one $n$-bit number | Are described by $2^{n}$ amplitudes |

Two superpositions show up so often that they have their own names:

$$
\ket{+} = \frac{1}{\sqrt{2}} \big( \ket{0} + \ket{1} \big), \qquad \ket{-} = \frac{1}{\sqrt{2}} \big( \ket{0} - \ket{1} \big) .
$$

**Example.** Let's check that $\ket{+}$ is a valid state and that it is orthogonal to $\ket{-}$:

$$
\begin{aligned}
\braket{+|+} &= \left(\tfrac{1}{\sqrt{2}}\right)^{2} + \left(\tfrac{1}{\sqrt{2}}\right)^{2} = \tfrac{1}{2} + \tfrac{1}{2} = 1, \\
\braket{+|-} &= \tfrac{1}{\sqrt{2}} \cdot \tfrac{1}{\sqrt{2}} + \tfrac{1}{\sqrt{2}} \cdot \left(-\tfrac{1}{\sqrt{2}}\right) = \tfrac{1}{2} - \tfrac{1}{2} = 0 .
\end{aligned}
$$

So $\lbrace \ket{+}, \ket{-} \rbrace$ is another orthonormal basis of $\mathbb{C}^{2}$, the **Hadamard basis**.

```quantum
{
  "type": "bloch",
  "title": "Try it: create a superposition",
  "state": "0",
  "gates": ["H", "X"],
  "caption": "The qubit starts in |0⟩, the north pole. H takes it to the equator, |+⟩: a superposition with a 50% chance of each outcome. X flips it to the south pole, |1⟩. Drag to rotate the sphere; it is explained in section 5."
}
```

## 4. Measuring: the Born rule

We cannot read $\alpha$ and $\beta$ directly. The only thing we can do is **measure** the qubit, and the measurement returns a classical bit with these probabilities (the **Born rule**):

$$
P(0) = |\alpha|^{2}, \qquad P(1) = |\beta|^{2} .
$$

That is why we require $|\alpha|^{2} + |\beta|^{2} = 1$: probabilities must add up to 1. On top of that, measurement **collapses** the state: if we get 0, the qubit becomes $\ket{0}$, and measuring again will always give 0.

**Worked example.** Let $\ket{\psi} = \frac{3}{5}\ket{0} + \frac{4i}{5}\ket{1}$.

1. Is it a valid state? $\left|\frac{3}{5}\right|^{2} + \left|\frac{4i}{5}\right|^{2} = \frac{9}{25} + \frac{16}{25} = 1$. Yes.
2. Probabilities: $P(0) = \frac{9}{25} = 0.36$ and $P(1) = \frac{16}{25} = 0.64$. The $i$ changes nothing, because $|4i|^{2} = (4i)(-4i) = 16$.
3. If we measure 1000 copies of this state, we expect about 360 zeros and 640 ones.

```quantum
{
  "type": "bloch",
  "title": "Measure |ψ⟩ = 3/5 |0⟩ + 4i/5 |1⟩",
  "state": [[0.6, 0], [0, 0.8]],
  "gates": [],
  "measure": true,
  "caption": "Each Measure collapses the vector onto a pole, and measuring again gives the same result. Measure ×100 repeats the experiment on 100 fresh copies of |ψ⟩: the bars approach 36% and 64%."
}
```

In general, the probability of getting the state $\ket{x}$ of an orthonormal basis is

$$
P(x) = |\braket{x|\psi}|^{2} .
$$

That lets us measure in other bases. **Example:** the probability that the same $\ket{\psi}$ gives $+$ when measured in the Hadamard basis is

$$
\braket{+|\psi} = \frac{1}{\sqrt{2}} \left( \frac{3}{5} + \frac{4i}{5} \right) \quad\Rightarrow\quad P(+) = \frac{1}{2} \cdot \frac{9 + 16}{25} = \frac{1}{2} .
$$

### Global phase and relative phase

If we multiply the whole state by a phase, $e^{i\gamma}\ket{\psi}$, no probability changes, because $|e^{i\gamma}|^{2} = 1$. That **global phase** is invisible: $\ket{\psi}$ and $-\ket{\psi}$ are physically the same state.

The **relative phase** between amplitudes, on the other hand, does matter. $\ket{+}$ and $\ket{-}$ give the same probabilities in the computational basis (50% and 50%), but in the Hadamard basis $\ket{+}$ always gives $+$ and $\ket{-}$ always gives $-$. That minus sign is what every quantum algorithm exploits.

## 5. The Bloch sphere

Since the global phase does not matter and $|\alpha|^{2} + |\beta|^{2} = 1$, any qubit can be written with just two real angles:

$$
\ket{\psi} = \cos\frac{\theta}{2} \ket{0} + e^{i\varphi} \sin\frac{\theta}{2} \ket{1}, \qquad \theta \in [0, \pi], \quad \varphi \in [0, 2\pi) .
$$

$\theta$ and $\varphi$ are the latitude and longitude of a point on a sphere of radius 1, the **Bloch sphere**. It is the best mental picture of a qubit:

| State | $\theta$ | $\varphi$ | Where it is |
| --- | --- | --- | --- |
| $\ket{0}$ | $0$ | any | North pole |
| $\ket{1}$ | $\pi$ | any | South pole |
| $\ket{+}$ | $\pi/2$ | $0$ | Equator, positive $x$ axis |
| $\ket{-}$ | $\pi/2$ | $\pi$ | Equator, negative $x$ axis |
| $\ket{+i} = \frac{1}{\sqrt{2}}(\ket{0} + i\ket{1})$ | $\pi/2$ | $\pi/2$ | Equator, positive $y$ axis |

Orthogonal states sit at **opposite** points of the sphere, and single-qubit gates are **rotations** of the sphere.

**Example.** For $\ket{\psi} = \frac{3}{5}\ket{0} + \frac{4i}{5}\ket{1}$: $\cos\frac{\theta}{2} = \frac{3}{5}$, so $\theta = 2\arccos(0.6) \approx 106.26^{\circ}$, a little below the equator (which is why $P(1) > P(0)$). Since $\frac{4i}{5} = e^{i\pi/2} \cdot \frac{4}{5}$, the phase is $\varphi = \pi/2$: the point faces the $y$ axis.

```quantum
{
  "type": "bloch",
  "title": "Phase only changes the longitude",
  "state": [[0.6, 0], [0, 0.8]],
  "gates": ["Z", "S", "T"],
  "evolve": true,
  "caption": "Free evolution spins the relative phase φ around the z axis, like a spinning top: θ and the probabilities P(0) and P(1) do not change. Z, S and T are rotations by π, π/2 and π/4 around the same axis."
}
```

## 6. Single-qubit gates

A quantum gate is a matrix $U$ that transforms the state: $\ket{\psi} \mapsto U\ket{\psi}$. For the result to still be a unit vector, $U$ must be **unitary**:

$$
U^{\dagger} U = U U^{\dagger} = I .
$$

A direct consequence is that every gate is **reversible**: its inverse is $U^{\dagger}$. A quantum computer has no gates like the classical AND, which loses information.

These are the most common gates:

$$
\begin{gathered}
X = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}, \quad
Y = \begin{pmatrix} 0 & -i \\ i & 0 \end{pmatrix}, \quad
Z = \begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix}, \\[1em]
H = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix}, \quad
S = \begin{pmatrix} 1 & 0 \\ 0 & i \end{pmatrix}, \quad
T = \begin{pmatrix} 1 & 0 \\ 0 & e^{i\pi/4} \end{pmatrix} .
\end{gathered}
$$

| Gate | Name | Effect on the basis | On the Bloch sphere |
| --- | --- | --- | --- |
| $X$ | Pauli X, NOT | $\ket{0} \mapsto \ket{1}$, $\ket{1} \mapsto \ket{0}$ | Rotation by $\pi$ about the $x$ axis |
| $Y$ | Pauli Y | $\ket{0} \mapsto i\ket{1}$, $\ket{1} \mapsto -i\ket{0}$ | Rotation by $\pi$ about the $y$ axis |
| $Z$ | Pauli Z | $\ket{0} \mapsto \ket{0}$, $\ket{1} \mapsto -\ket{1}$ | Rotation by $\pi$ about the $z$ axis |
| $H$ | Hadamard | $\ket{0} \mapsto \ket{+}$, $\ket{1} \mapsto \ket{-}$ | Swaps the $x$ and $z$ axes |
| $S$ | Phase | $\ket{1} \mapsto i\ket{1}$ | Rotation by $\pi/2$ about the $z$ axis |
| $T$ | $\pi/8$ | $\ket{1} \mapsto e^{i\pi/4}\ket{1}$ | Rotation by $\pi/4$ about the $z$ axis |

$X$ is the classical NOT. $Z$ changes no probability in the computational basis, only the sign of $\ket{1}$: it is a **phase** gate, just like $S$ and $T$. And $H$ is the gate that creates superpositions.

```quantum
{
  "type": "bloch",
  "title": "Every gate is a rotation",
  "state": "0",
  "caption": "Apply gates in any order and follow the trail: X, Y and Z are half turns around their axes, H is a half turn around the diagonal between x and z, and S and T are quarter and eighth turns around z. Try H, Z, H: you end up where X would take you."
}
```

**Example: $H\ket{0}$ and $H\ket{1}$.**

$$
H\ket{0} = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} \begin{pmatrix} 1 \\ 0 \end{pmatrix} = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 \\ 1 \end{pmatrix} = \ket{+}, \qquad
H\ket{1} = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 \\ -1 \end{pmatrix} = \ket{-} .
$$

**Example: $H$ is unitary and is its own inverse.**

$$
H^{\dagger} H = H H = \frac{1}{2} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} = \frac{1}{2} \begin{pmatrix} 2 & 0 \\ 0 & 2 \end{pmatrix} = I .
$$

**Example: $HZH = X$.** Sandwiching a $Z$ between two Hadamards turns it into an $X$:

$$
\begin{aligned}
HZH &= \frac{1}{2} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} \begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} \\[0.5em]
&= \frac{1}{2} \begin{pmatrix} 1 & -1 \\ 1 & 1 \end{pmatrix} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix}
= \frac{1}{2} \begin{pmatrix} 0 & 2 \\ 2 & 0 \end{pmatrix} = X .
\end{aligned}
$$

The reading is useful: $H$ changes basis, $Z$ acts in the Hadamard basis and $H$ goes back to the computational basis. What is a phase change in one basis is a value change in the other. We will see it again in Deutsch's algorithm.

```quantum
{
  "type": "circuit",
  "title": "Single-qubit gates in a circuit",
  "qubits": 1,
  "variants": [
    {"label": "X", "steps": [[{"g": "X", "t": 0}]]},
    {"label": "H", "steps": [[{"g": "H", "t": 0}]]},
    {"label": "H · Z · H", "steps": [[{"g": "H", "t": 0}], [{"g": "Z", "t": 0}], [{"g": "H", "t": 0}]]},
    {"label": "H · S · S · H", "steps": [[{"g": "H", "t": 0}], [{"g": "S", "t": 0}], [{"g": "S", "t": 0}], [{"g": "H", "t": 0}]]}
  ],
  "caption": "The pulse carries the state along the wire and each gate transforms it as it goes through. The bars show each amplitude, its colour is the phase and its length the probability. H·Z·H and H·S·S·H end in |1⟩, like X, because S·S = Z."
}
```

## 7. Interference: why it is not just randomness

Applying $H$ to $\ket{0}$ gives a 50% chance of each outcome, like flipping a coin. If we flip a coin twice, the result is still random. But if we apply $H$ twice:

$$
\begin{aligned}
HH\ket{0} = H\ket{+} &= \frac{1}{\sqrt{2}} \big( H\ket{0} + H\ket{1} \big) \\
&= \frac{1}{2} \big( \ket{0} + \ket{1} + \ket{0} - \ket{1} \big) \\
&= \frac{1}{2} \big( 2\ket{0} + 0\ket{1} \big) = \ket{0} .
\end{aligned}
$$

We are back to $\ket{0}$ with probability 1. The two contributions to $\ket{0}$ **add up** (constructive interference) and the two contributions to $\ket{1}$, one positive and one negative, **cancel out** (destructive interference).

This is impossible with classical probabilities, because probabilities are always positive and cannot subtract. Amplitudes can. A quantum algorithm is, at heart, a choreography of interference: making the amplitudes of the wrong answers cancel and the amplitude of the right one grow before measuring.

```quantum
{
  "type": "interference",
  "title": "Amplitudes that add up and cancel out",
  "qubits": 1,
  "variants": [
    {"label": "H · H", "steps": [[{"g": "H", "t": 0}], [{"g": "H", "t": 0}]]},
    {"label": "H · Z · H", "steps": [[{"g": "H", "t": 0}], [{"g": "Z", "t": 0}], [{"g": "H", "t": 0}]]},
    {"label": "H · S · H", "steps": [[{"g": "H", "t": 0}], [{"g": "S", "t": 0}], [{"g": "H", "t": 0}]]}
  ],
  "caption": "Each circle is the complex plane of one amplitude and the shaded disc has an area proportional to its probability. In each step the coloured arrows are the contributions that reach each state, placed tip to tail: their sum is the new amplitude. In the second H of H·H, the two contributions to |1⟩ point in opposite directions and cancel out."
}
```

## 8. Several qubits: the tensor product

Two qubits are described by the **tensor product** (or Kronecker product) of their vectors. For two vectors in $\mathbb{C}^{2}$:

$$
\begin{pmatrix} a_{0} \\ a_{1} \end{pmatrix} \otimes \begin{pmatrix} b_{0} \\ b_{1} \end{pmatrix} = \begin{pmatrix} a_{0} b_{0} \\ a_{0} b_{1} \\ a_{1} b_{0} \\ a_{1} b_{1} \end{pmatrix} .
$$

It is abbreviated as $\ket{a} \otimes \ket{b} = \ket{a}\ket{b} = \ket{ab}$. The computational basis of two qubits has four vectors, one for each 2-bit number:

$$
\ket{00} = \begin{pmatrix} 1 \\ 0 \\ 0 \\ 0 \end{pmatrix}, \quad
\ket{01} = \begin{pmatrix} 0 \\ 1 \\ 0 \\ 0 \end{pmatrix}, \quad
\ket{10} = \begin{pmatrix} 0 \\ 0 \\ 1 \\ 0 \end{pmatrix}, \quad
\ket{11} = \begin{pmatrix} 0 \\ 0 \\ 0 \\ 1 \end{pmatrix} .
$$

With $n$ qubits the state lives in $\mathbb{C}^{2^{n}}$ and has $2^{n}$ amplitudes, one for each $n$-bit string:

$$
\ket{\psi} = \sum_{x \in \lbrace 0,1 \rbrace^{n}} \alpha_{x} \ket{x}, \qquad \sum_{x} |\alpha_{x}|^{2} = 1 .
$$

With 50 qubits that is $2^{50} \approx 10^{15}$ amplitudes: about 16 PB of memory to store them on a classical computer. That is where the quantum advantage comes from, and also why our simulator only works for a handful of qubits.

> **Ordering convention.** In this post the leftmost qubit is the first one: in $\ket{10}$, the first qubit is 1. This is the convention in almost every textbook. Qiskit uses the opposite one (qubit 0 is the rightmost), so watch out when comparing results.

**Example.** $\ket{+} \otimes \ket{0}$:

$$
\frac{1}{\sqrt{2}} \begin{pmatrix} 1 \\ 1 \end{pmatrix} \otimes \begin{pmatrix} 1 \\ 0 \end{pmatrix} = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 \\ 0 \\ 1 \\ 0 \end{pmatrix} = \frac{1}{\sqrt{2}} \big( \ket{00} + \ket{10} \big) .
$$

Gates are also combined with $\otimes$. If we apply $A$ to the first qubit and $B$ to the second, the overall gate is $A \otimes B$, and it satisfies $(A \otimes B)(\ket{a} \otimes \ket{b}) = A\ket{a} \otimes B\ket{b}$. To apply $H$ only to the first qubit we use $H \otimes I$:

$$
H \otimes I = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 \cdot I & 1 \cdot I \\ 1 \cdot I & -1 \cdot I \end{pmatrix} = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 & 0 & 1 & 0 \\ 0 & 1 & 0 & 1 \\ 1 & 0 & -1 & 0 \\ 0 & 1 & 0 & -1 \end{pmatrix} .
$$

```quantum
{
  "type": "circuit",
  "title": "Two qubits, four amplitudes",
  "qubits": 2,
  "variants": [
    {"label": "|+⟩|0⟩", "steps": [[{"g": "H", "t": 0}]]},
    {"label": "|+⟩|+⟩", "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}]]},
    {"label": "|−⟩|1⟩", "steps": [[{"g": "X", "t": 0}, {"g": "X", "t": 1}], [{"g": "H", "t": 0}]]}
  ],
  "caption": "Gates on different qubits act at the same time and the state is still a product: you could describe each qubit separately. Compare the amplitudes with the tensor product by hand."
}
```

## 9. The CNOT gate

The most important two-qubit gate is the **CNOT** (_controlled-NOT_). It applies an $X$ to the second qubit (the **target**) only if the first one (the **control**) is 1:

$$
\operatorname{CNOT} \ket{a}\ket{b} = \ket{a}\ket{a \oplus b}, \qquad
\operatorname{CNOT} = \begin{pmatrix} 1 & 0 & 0 & 0 \\ 0 & 1 & 0 & 0 \\ 0 & 0 & 0 & 1 \\ 0 & 0 & 1 & 0 \end{pmatrix} ,
$$

where $\oplus$ is addition modulo 2 (XOR). On the basis it behaves like a truth table:

| Input | Output |
| --- | --- |
| $\ket{00}$ | $\ket{00}$ |
| $\ket{01}$ | $\ket{01}$ |
| $\ket{10}$ | $\ket{11}$ |
| $\ket{11}$ | $\ket{10}$ |

On the basis nothing looks quantum. The magic shows up when the control is in superposition.

```quantum
{
  "type": "circuit",
  "title": "CNOT step by step",
  "qubits": 2,
  "variants": [
    {"label": "Control |0⟩", "init": "00", "steps": [[{"g": "CX", "c": 0, "t": 1}]]},
    {"label": "Control |1⟩", "init": "10", "steps": [[{"g": "CX", "c": 0, "t": 1}]]},
    {"label": "Control |+⟩", "init": "00", "steps": [[{"g": "H", "t": 0}], [{"g": "CX", "c": 0, "t": 1}]]}
  ],
  "caption": "With the control in |0⟩ nothing happens, with |1⟩ the target flips. With the control in superposition, the CNOT acts on both branches at once: this is how entanglement is created in the next section."
}
```

### The Toffoli gate

The **Toffoli** gate (or CCNOT) has two controls: it flips the third qubit only if the first two are 1.

$$
\operatorname{CCX} \ket{a}\ket{b}\ket{c} = \ket{a}\ket{b}\ket{c \oplus ab}, \qquad
\operatorname{CCX} = \begin{pmatrix} I_{6} & 0 \\ 0 & X \end{pmatrix} .
$$

With $c = 0$ the third qubit ends up holding $a \land b$: it is a **reversible AND**. Toffoli on its own is universal for reversible classical computation, so any classical circuit can run on a quantum computer.

```quantum
{
  "type": "circuit",
  "title": "Toffoli gate",
  "qubits": 3,
  "variants": [
    {"label": "|110⟩", "init": "110", "steps": [[{"g": "CCX", "c": [0, 1], "t": 2}]]},
    {"label": "|100⟩", "init": "100", "steps": [[{"g": "CCX", "c": [0, 1], "t": 2}]]},
    {"label": "AND in superposition", "init": "000", "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}], [{"g": "CCX", "c": [0, 1], "t": 2}]]}
  ],
  "caption": "The target only flips when both controls are 1. In the last case the inputs are in superposition and the third qubit stores a AND b for the four inputs at once: |000⟩, |010⟩, |100⟩ and |111⟩."
}
```

## 10. Entanglement: the Bell state

This is the most famous quantum circuit. It reads from left to right: an $H$ on the first qubit and then a CNOT with the first qubit as control (●) and the second as target (⊕).

```text
q0: |0⟩ ──[H]──●──
               │
q1: |0⟩ ───────⊕──
```

Let's follow the state step by step:

$$
\begin{aligned}
\ket{\psi_{0}} &= \ket{00} \\
\ket{\psi_{1}} &= (H \otimes I)\ket{00} = \ket{+}\ket{0} = \frac{1}{\sqrt{2}} \big( \ket{00} + \ket{10} \big) \\
\ket{\psi_{2}} &= \operatorname{CNOT} \ket{\psi_{1}} = \frac{1}{\sqrt{2}} \big( \ket{00} + \ket{11} \big) = \ket{\Phi^{+}} .
\end{aligned}
$$

In the last step the CNOT leaves $\ket{00}$ alone and turns $\ket{10}$ into $\ket{11}$, by linearity. The result, $\ket{\Phi^{+}}$, is a **Bell state**. If we measure it, we get $00$ or $11$ with 50% probability each, and **never** $01$ or $10$: both qubits always give the same result, even though each one on its own is completely random.

```quantum
{
  "type": "circuit",
  "title": "The Bell circuit",
  "qubits": 2,
  "steps": [[{"g": "H", "t": 0}], [{"g": "CX", "c": 0, "t": 1}]],
  "caption": "After the H there are two non-zero amplitudes, |00⟩ and |10⟩. The CNOT turns |10⟩ into |11⟩ and leaves only the outcomes where both qubits agree."
}
```

### Why it is entangled

A two-qubit state is **entangled** if it cannot be written as a product of two single-qubit states. Let's try to do it with $\ket{\Phi^{+}}$. A general product is

$$
(a\ket{0} + b\ket{1}) \otimes (c\ket{0} + d\ket{1}) = ac\ket{00} + ad\ket{01} + bc\ket{10} + bd\ket{11} .
$$

For it to equal $\frac{1}{\sqrt{2}}(\ket{00} + \ket{11})$ we would need:

$$
ac = \frac{1}{\sqrt{2}}, \qquad ad = 0, \qquad bc = 0, \qquad bd = \frac{1}{\sqrt{2}} .
$$

From $ad = 0$, either $a = 0$ (and then $ac = 0$, a contradiction) or $d = 0$ (and then $bd = 0$, a contradiction). There is no solution: the state cannot be described qubit by qubit. It only exists as a whole.

By contrast, $\frac{1}{\sqrt{2}}(\ket{00} + \ket{10})$, the intermediate state $\ket{\psi_{1}}$, is a product ($\ket{+}\ket{0}$), so it is **not** entangled. It was the CNOT that created the entanglement.

### More than two qubits

Entanglement is not limited to pairs. Adding a second CNOT to the Bell circuit gives the **GHZ state** of three qubits, $\frac{1}{\sqrt{2}}(\ket{000} + \ket{111})$: measuring any one of them fixes the other two.

```quantum
{
  "type": "circuit",
  "title": "Three entangled qubits: GHZ",
  "qubits": 3,
  "steps": [[{"g": "H", "t": 0}], [{"g": "CX", "c": 0, "t": 1}], [{"g": "CX", "c": 1, "t": 2}]],
  "caption": "Each CNOT copies the value of its control into a new qubit, in every branch at once. The result is (|000⟩ + |111⟩)/√2."
}
```

> Entanglement produces correlations, but it does not let you send messages faster than light: each qubit on its own gives random results, and the correlation only shows up when you compare both lists of results, which requires a classical channel.

```quantum
{
  "type": "entanglement",
  "title": "Correlations between entangled qubits",
  "caption": "In an entangled state no qubit has its own arrow, only a cloud in the middle, because its state on its own is not defined. Measure many times. In the Z basis the qubits of Φ⁺ and GHZ always agree and those of Ψ⁺ always disagree. Switch to the X basis: Φ⁺ and Ψ⁺ are still perfectly correlated (now both agree), which no pair of coins with values fixed in advance can imitate. In the product state each qubit has its own arrow, and in the Z basis their results are independent."
}
```

## 11. First algorithm: Deutsch

We now have every piece for the first algorithm that shows a quantum advantage, small as it is.

**The problem.** We are given a function $f : \lbrace 0, 1 \rbrace \to \lbrace 0, 1 \rbrace$ as a black box. There are four possibilities: two **constant** ones ($f(x) = 0$ and $f(x) = 1$) and two **balanced** ones ($f(x) = x$ and $f(x) = 1 - x$). We want to know whether $f$ is constant or balanced.

Classically we have to evaluate $f$ **twice**: $f(0)$ and $f(1)$. Deutsch's algorithm does it with **one** evaluation.

### The oracle

To use $f$ in a circuit, we turn it into a reversible two-qubit gate, the **oracle**:

$$
U_{f} \ket{x}\ket{y} = \ket{x}\ket{y \oplus f(x)} .
$$

The key trick is called **phase kickback**. If the second qubit is in $\ket{-}$:

$$
U_{f} \ket{x}\ket{-} = \frac{1}{\sqrt{2}} \big( \ket{x}\ket{f(x)} - \ket{x}\ket{1 \oplus f(x)} \big) = (-1)^{f(x)} \ket{x}\ket{-} .
$$

If $f(x) = 0$, nothing changes; if $f(x) = 1$, the two terms swap and a minus sign appears. The value of $f$ is no longer in the second qubit, but in the **phase** of the first one.

### The circuit

```text
q0: |0⟩ ──[H]──┌─────┐──[H]──[measure]
               │ U_f │
q1: |1⟩ ──[H]──└─────┘─────────────────
```

$$
\begin{aligned}
\ket{\psi_{0}} &= \ket{0}\ket{1} \\
\ket{\psi_{1}} &= (H \otimes H)\ket{\psi_{0}} = \ket{+}\ket{-} = \frac{1}{\sqrt{2}} \big( \ket{0} + \ket{1} \big) \ket{-} \\
\ket{\psi_{2}} &= U_{f}\ket{\psi_{1}} = \frac{1}{\sqrt{2}} \big( (-1)^{f(0)}\ket{0} + (-1)^{f(1)}\ket{1} \big) \ket{-} \\
\ket{\psi_{3}} &= (H \otimes I)\ket{\psi_{2}} .
\end{aligned}
$$

In $\ket{\psi_{2}}$ we have evaluated $f$ only once, but on a superposition of both inputs. Now there are two cases:

- **$f$ constant**, $f(0) = f(1)$: the first qubit is $\pm\frac{1}{\sqrt{2}}(\ket{0} + \ket{1}) = \pm\ket{+}$, and $H$ takes it to $\pm\ket{0}$.
- **$f$ balanced**, $f(0) \neq f(1)$: the first qubit is $\pm\frac{1}{\sqrt{2}}(\ket{0} - \ket{1}) = \pm\ket{-}$, and $H$ takes it to $\pm\ket{1}$.

The $\pm$ sign is a global phase and cannot be seen. Measuring the first qubit gives, with probability 1, $f(0) \oplus f(1)$: **0 if $f$ is constant, 1 if it is balanced**. It is exactly the $HZH = X$ pattern: the information goes in as a phase and the final $H$ turns it into a measurable value.

```quantum
{
  "type": "circuit",
  "title": "Deutsch's algorithm with the four functions",
  "qubits": 2,
  "init": "01",
  "variants": [
    {"label": "f(x) = 0", "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}], [{"g": "I", "t": 1}], [{"g": "H", "t": 0}]]},
    {"label": "f(x) = 1", "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}], [{"g": "X", "t": 1}], [{"g": "H", "t": 0}]]},
    {"label": "f(x) = x", "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}], [{"g": "CX", "c": 0, "t": 1}], [{"g": "H", "t": 0}]]},
    {"label": "f(x) = 1 − x", "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}], [{"g": "CX", "c": 0, "t": 1}], [{"g": "X", "t": 1}], [{"g": "H", "t": 0}]]}
  ],
  "caption": "The oracle U_f is drawn with the gates that implement it: nothing for f(x) = 0, an X for f(x) = 1, a CNOT for f(x) = x and a CNOT plus an X for f(x) = 1 − x. At the end the first qubit is |0⟩ with probability 1 for constant functions and |1⟩ for balanced ones."
}
```

Going from 2 queries to 1 is not impressive, but its generalisation to $n$ bits, the Deutsch-Jozsa algorithm, decides with **one** query what costs a deterministic classical algorithm $2^{n-1} + 1$.

## 12. Searching with Grover's algorithm

**The problem.** We have $N = 2^{n}$ items and one of them, $w$, is marked. An oracle tells us whether an item is the marked one. Classically we need $N/2$ queries on average. Grover finds it with about $\frac{\pi}{4}\sqrt{N}$.

### The two pieces

The **oracle** flips the sign of the marked item's amplitude and leaves the rest alone:

$$
O\ket{x} = \begin{cases} -\ket{x} & \text{if } x = w \\ \phantom{-}\ket{x} & \text{if } x \neq w \end{cases}
\qquad\Longleftrightarrow\qquad O = I - 2\ket{w}\bra{w} .
$$

The **diffusion** reflects the state about the uniform superposition $\ket{s} = H^{\otimes n}\ket{0}^{\otimes n} = \frac{1}{\sqrt{N}} \sum_{x} \ket{x}$:

$$
D = 2\ket{s}\bra{s} - I .
$$

Applied to a vector of amplitudes $a_{x}$, the diffusion does $a_{x} \mapsto 2\bar{a} - a_{x}$, where $\bar{a}$ is the mean of the amplitudes: it is an **inversion about the mean**. One Grover iteration is $G = DO$.

### Worked example with two qubits

With $N = 4$ and the marked item $w = 11$, we start in the uniform superposition. The amplitudes of $(\ket{00}, \ket{01}, \ket{10}, \ket{11})$ evolve like this:

| Step | Amplitudes | Mean $\bar{a}$ |
| --- | --- | --- |
| Start, $\ket{s}$ | $\left(\tfrac{1}{2}, \tfrac{1}{2}, \tfrac{1}{2}, \tfrac{1}{2}\right)$ | $\tfrac{1}{2}$ |
| After the oracle | $\left(\tfrac{1}{2}, \tfrac{1}{2}, \tfrac{1}{2}, -\tfrac{1}{2}\right)$ | $\tfrac{1}{4}$ |
| After the diffusion, $2\bar{a} - a_{x}$ | $(0, 0, 0, 1)$ | |

With **a single** oracle query, the amplitude of $\ket{11}$ is 1: we measure and get the answer with probability 1. The oracle marks the answer with a sign and the diffusion turns that sign into amplitude: interference again.

### The geometry: a rotation

For general $N$, we split $\ket{s}$ into its component along $\ket{w}$ and its component along the rest, $\ket{s'}$ (the uniform superposition of the unmarked items):

$$
\ket{s} = \sin\theta \, \ket{w} + \cos\theta \, \ket{s'}, \qquad \sin\theta = \frac{1}{\sqrt{N}} .
$$

$O$ and $D$ are two reflections, and two reflections in a row are a **rotation** by an angle of $2\theta$ in the plane spanned by $\ket{w}$ and $\ket{s'}$. After $k$ iterations:

$$
G^{k}\ket{s} = \sin\big((2k+1)\theta\big) \ket{w} + \cos\big((2k+1)\theta\big) \ket{s'}
\quad\Rightarrow\quad
P_{k}(w) = \sin^{2}\big((2k+1)\theta\big) .
$$

The probability peaks when $(2k+1)\theta \approx \frac{\pi}{2}$, that is, after $k \approx \frac{\pi}{4\theta} - \frac{1}{2} \approx \frac{\pi}{4}\sqrt{N}$ iterations. For $N = 4$, $\theta = \pi/6$ and $k = 1$ gives $\sin^{2}(\pi/2) = 1$, the same as in the table.

```quantum
{
  "type": "interference",
  "title": "Grover with N = 4: inversion about the mean",
  "qubits": 2,
  "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}], [{"g": "ORACLE", "w": 3}], [{"g": "DIFF"}]],
  "caption": "The oracle flips the sign of |11⟩. In the diffusion, each new amplitude is the sum of four contributions: for |00⟩, |01⟩ and |10⟩ they cancel out, and for |11⟩ they all point the same way. One query is enough."
}
```

**Example with three qubits.** With $N = 8$, $\theta = \arcsin(1/\sqrt{8}) \approx 0.3614$ rad and the optimum is $k = 2$:

```echarts
{
  "title": { "text": "Grover with N = 8: probability of measuring the marked item", "left": "center" },
  "tooltip": { "trigger": "axis" },
  "grid": { "left": 60, "right": 20, "top": 50, "bottom": 50 },
  "xAxis": {
    "type": "category",
    "name": "Iterations",
    "nameLocation": "middle",
    "nameGap": 30,
    "data": ["0", "1", "2", "3", "4", "5"]
  },
  "yAxis": { "type": "value", "name": "P(w)", "min": 0, "max": 1 },
  "series": [
    {
      "name": "P(w)",
      "type": "bar",
      "data": [0.125, 0.7812, 0.9453, 0.3301, 0.0122, 0.548],
      "label": { "show": true, "position": "top" }
    }
  ]
}
```

Notice what happens after $k = 2$: the probability **drops**. The rotation overshoots and moves the state away from $\ket{w}$. In Grover, iterating too much is as bad as iterating too little, which is why you need to know how many marked items there are (or estimate it).

## 13. A simulator in 40 lines of Python

Everything above is linear algebra, so a **state vector** simulator only needs NumPy. It does not scale beyond 25 or 30 qubits, because it stores all $2^{n}$ amplitudes, but it is enough to check every example.

```python
import numpy as np

# Computational basis states
ket0 = np.array([1, 0], dtype=complex)
ket1 = np.array([0, 1], dtype=complex)

# Single-qubit gates
I = np.eye(2, dtype=complex)
X = np.array([[0, 1], [1, 0]], dtype=complex)
Z = np.array([[1, 0], [0, -1]], dtype=complex)
H = np.array([[1, 1], [1, -1]], dtype=complex) / np.sqrt(2)

# CNOT with the control on the first (leftmost) qubit
CNOT = np.array([
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 0, 1],
    [0, 0, 1, 0],
], dtype=complex)


def kron(*parts):
    """Tensor product of several vectors or matrices, from left to right."""
    result = parts[0]
    for p in parts[1:]:
        result = np.kron(result, p)
    return result


def show(psi):
    """Rounded amplitudes, without the imaginary part when it is zero."""
    return np.real_if_close(np.round(psi, 4)) + 0.0


def probabilities(psi):
    """Born rule: the probability of each outcome is |amplitude|^2."""
    n = int(np.log2(len(psi)))
    return {
        format(i, f"0{n}b"): round(float(abs(a) ** 2), 4)
        for i, a in enumerate(psi)
        if abs(a) > 1e-9
    }


def measure(psi, shots=1000, seed=42):
    """Simulates `shots` measurements and counts how often each outcome appears."""
    n = int(np.log2(len(psi)))
    rng = np.random.default_rng(seed)
    p = np.abs(psi) ** 2
    outcomes = rng.choice(len(psi), size=shots, p=p / p.sum())
    values, counts = np.unique(outcomes, return_counts=True)
    return {format(v, f"0{n}b"): int(c) for v, c in zip(values, counts)}
```

With it we reproduce superposition, interference and the Bell state:

```python
# Superposition: H|0>
plus = H @ ket0
print("H|0>  =", show(plus))
print("  P   =", probabilities(plus))
print("  1000 shots:", measure(plus))

# Interference: H H |0> = |0>
print("HH|0> =", show(H @ H @ ket0))

# Bell state: CNOT (H ⊗ I) |00>
bell = CNOT @ kron(H, I) @ kron(ket0, ket0)
print("Bell  =", show(bell))
print("  P   =", probabilities(bell))
print("  1000 shots:", measure(bell))
```

```text
H|0>  = [0.7071 0.7071]
  P   = {'0': 0.5, '1': 0.5}
  1000 shots: {'0': 503, '1': 497}
HH|0> = [1. 0.]
Bell  = [0.7071 0.     0.     0.7071]
  P   = {'00': 0.5, '11': 0.5}
  1000 shots: {'00': 503, '11': 497}
```

The 1000 measurements of the Bell state only give `00` and `11`, never `01` or `10`. Pay attention to the order of operations: the circuit reads from left to right, but the matrix product is written from right to left, because the first gate is the one that multiplies the vector first.

### Deutsch

The oracle $U_{f}$ is built as a permutation matrix: the column of $\ket{x, y}$ has a 1 in the row of $\ket{x, y \oplus f(x)}$.

```python
def deutsch_oracle(f):
    """U_f |x, y> = |x, y XOR f(x)>, as a 4x4 matrix."""
    U = np.zeros((4, 4), dtype=complex)
    for x in (0, 1):
        for y in (0, 1):
            U[2 * x + (y ^ f(x)), 2 * x + y] = 1
    return U


def deutsch(f):
    psi = kron(ket0, ket1)            # |0>|1>
    psi = kron(H, H) @ psi            # superposition on both qubits
    psi = deutsch_oracle(f) @ psi     # a single call to f
    psi = kron(H, I) @ psi            # interference on the first qubit
    p0 = sum(abs(psi[i]) ** 2 for i in (0, 1))   # P(first qubit = 0)
    return "constant" if p0 > 0.5 else "balanced"


functions = {
    "f(x) = 0": lambda x: 0,
    "f(x) = 1": lambda x: 1,
    "f(x) = x": lambda x: x,
    "f(x) = 1 - x": lambda x: 1 - x,
}
for name, f in functions.items():
    print(f"{name:13} -> {deutsch(f)}")
```

```text
f(x) = 0      -> constant
f(x) = 1      -> constant
f(x) = x      -> balanced
f(x) = 1 - x  -> balanced
```

### Grover

```python
def grover(n, marked, iterations):
    N = 2 ** n
    psi = np.ones(N, dtype=complex) / np.sqrt(N)      # H^n |0...0>
    oracle = np.eye(N, dtype=complex)
    oracle[marked, marked] = -1                       # flips the sign of |w>
    s = np.ones(N) / np.sqrt(N)
    diffusion = 2 * np.outer(s, s) - np.eye(N)        # 2|s><s| - I
    for _ in range(iterations):
        psi = diffusion @ (oracle @ psi)
    return abs(psi[marked]) ** 2


for k in range(6):
    print(f"n=3, k={k}: P(w) = {grover(3, 5, k):.4f}")
```

```text
n=3, k=0: P(w) = 0.1250
n=3, k=1: P(w) = 0.7812
n=3, k=2: P(w) = 0.9453
n=3, k=3: P(w) = 0.3301
n=3, k=4: P(w) = 0.0122
n=3, k=5: P(w) = 0.5480
```

These are exactly the values of $\sin^{2}\big((2k+1)\theta\big)$ in the chart above.

## 14. Exercises

Try to solve them by hand before looking at the solution, then check them with the simulator.

1. Compute $P(0)$ and $P(1)$ for $\ket{\psi} = \frac{1}{2}\ket{0} + \frac{\sqrt{3}}{2} e^{i\pi/4}\ket{1}$.
2. Show that $HXH = Z$.
3. Compute $(H \otimes H)\ket{00}$.
4. Is the state $\frac{1}{2}\big(\ket{00} + \ket{01} + \ket{10} + \ket{11}\big)$ entangled?
5. Which state comes out of the Bell circuit if the input is $\ket{10}$ instead of $\ket{00}$?

### Solutions

1. $P(0) = \left|\frac{1}{2}\right|^{2} = \frac{1}{4}$ and $P(1) = \left|\frac{\sqrt{3}}{2}\right|^{2} \cdot |e^{i\pi/4}|^{2} = \frac{3}{4}$. The phase has no effect.
2. Same as with $HZH$: $HXH = \frac{1}{2}\begin{pmatrix} 1 & 1 \\ -1 & 1 \end{pmatrix}\begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} = \frac{1}{2}\begin{pmatrix} 2 & 0 \\ 0 & -2 \end{pmatrix} = Z$.
3. $(H \otimes H)\ket{00} = H\ket{0} \otimes H\ket{0} = \ket{+}\ket{+} = \frac{1}{2}\big(\ket{00} + \ket{01} + \ket{10} + \ket{11}\big)$, the uniform superposition of two qubits.
4. No. By the previous exercise it is $\ket{+} \otimes \ket{+}$, a product. With the notation of section 10: $a = b = c = d = \frac{1}{\sqrt{2}}$.
5. $(H \otimes I)\ket{10} = \ket{-}\ket{0} = \frac{1}{\sqrt{2}}\big(\ket{00} - \ket{10}\big)$, and the CNOT gives $\ket{\Phi^{-}} = \frac{1}{\sqrt{2}}\big(\ket{00} - \ket{11}\big)$, another of the four Bell states.

## 15. Notation cheat sheet

| Notation | Meaning |
| --- | --- |
| $\ket{\psi}$, $\bra{\psi}$ | Column vector (ket) and its conjugate transpose (bra) |
| $\braket{\varphi \vert \psi}$ | Inner product |
| $\ket{\psi}\bra{\varphi}$ | Outer product (a matrix) |
| $\ket{0}$, $\ket{1}$ | Computational basis of a qubit |
| $\ket{+}$, $\ket{-}$ | Hadamard basis: $\frac{1}{\sqrt{2}}(\ket{0} \pm \ket{1})$ |
| $\lvert\alpha\rvert^{2}$ | Probability associated with the amplitude $\alpha$ (Born rule) |
| $U^{\dagger}$ | Conjugate transpose; $U$ is unitary if $U^{\dagger}U = I$ |
| $X, Y, Z$ | Pauli gates |
| $H$ | Hadamard gate |
| $S, T$ | Phase gates ($\pi/2$ and $\pi/4$) |
| $\otimes$ | Tensor (Kronecker) product |
| $\ket{ab}$ | $\ket{a} \otimes \ket{b}$ |
| $H^{\otimes n}$ | $H$ applied to each of $n$ qubits |
| $\oplus$ | Addition modulo 2 (XOR) |
| $\operatorname{CNOT}$ | Controlled NOT: $\ket{a}\ket{b} \mapsto \ket{a}\ket{a \oplus b}$ |
| $\operatorname{CCX}$ | Toffoli: $\ket{a}\ket{b}\ket{c} \mapsto \ket{a}\ket{b}\ket{c \oplus ab}$ |
| $\ket{\Phi^{\pm}}$ | Bell states $\frac{1}{\sqrt{2}}(\ket{00} \pm \ket{11})$ |
| $U_{f}$ | Oracle for $f$: $\ket{x}\ket{y} \mapsto \ket{x}\ket{y \oplus f(x)}$ |

## Next steps

- **More algorithms.** With these pieces you can follow quantum teleportation, Bernstein-Vazirani, Simon, the quantum Fourier transform and, building on it, Shor's factoring algorithm.
- **Programming a real quantum computer.** Qiskit (IBM), Cirq (Google) and PennyLane let you write these same circuits and run them on simulators or on real hardware in the cloud. Remember Qiskit's qubit ordering convention.
- **The reference textbook.** _Quantum Computation and Quantum Information_, by Nielsen and Chuang. Chapters 1, 2 and 4 cover everything in this post with more rigour.
- **The real world is noisy.** Today's quantum computers have errors on every gate and qubits lose their state within microseconds (decoherence). The state vector description generalises to density matrices, and quantum error correction is one of the most active fields today.

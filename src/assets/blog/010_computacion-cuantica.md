---
postId: 010
filename: "010_computacion-cuantica.md"
layout: "post"
title: "Computación cuántica desde cero, con notación matemática y ejemplos"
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
summary: "Una introducción a la computación cuántica para quien sabe programar y recuerda algo de álgebra lineal. Qubits, notación de Dirac, medición, esfera de Bloch, puertas, producto tensorial, entrelazamiento y los algoritmos de Deutsch y Grover, cada paso con un ejemplo resuelto a mano y un simulador de 40 líneas en Python."
description: "Computación cuántica para quien sabe programar: qubits, esfera de Bloch, puertas, entrelazamiento y los algoritmos de Deutsch y Grover, con ejemplos."
---

La computación cuántica tiene fama de ser incomprensible, pero la parte que hace falta para programar un ordenador cuántico es, sobre todo, **álgebra lineal con números complejos**. Un qubit es un vector de dos componentes, una puerta es una matriz y ejecutar un circuito es multiplicar matrices por vectores. Lo que la hace distinta de la computación clásica son tres ideas: la **superposición**, la **interferencia** y el **entrelazamiento**.

En esta entrada construimos esas tres ideas desde cero. Cada concepto viene con su notación, un ejemplo resuelto a mano y, al final, un pequeño simulador en Python con el que comprobar las cuentas.

> **Qué necesitas.** Saber multiplicar una matriz por un vector y recordar qué es un número complejo. Para el resto de símbolos, la [notación matemática del blog](/blog/notación-matemática-modelos-adversarios) usa las mismas convenciones: escalares en cursiva, $\mathbb{C}$ para los complejos y $\mathbb{C}^{n}$ para los vectores de $n$ componentes complejas.

## 1. Repaso: números complejos

Un número complejo es $z = a + bi$, con $a, b \in \mathbb{R}$ e $i^{2} = -1$. Necesitamos tres operaciones:

| Operación | Notación | Definición |
| --- | --- | --- |
| Conjugado | $z^{*}$ | $a - bi$ |
| Módulo al cuadrado | $\lvert z \rvert^{2}$ | $z \, z^{*} = a^{2} + b^{2}$ |
| Forma polar | $r e^{i\varphi}$ | $r(\cos\varphi + i \sin\varphi)$, con $r = \lvert z \rvert$ |

La fórmula de Euler, $e^{i\varphi} = \cos\varphi + i\sin\varphi$, dice que $e^{i\varphi}$ es un punto de la circunferencia unidad: su módulo es siempre 1. A ese $e^{i\varphi}$ lo llamaremos **fase**, y va a ser importante.

**Ejemplo.** Para $z = 3 + 4i$:

$$
z^{*} = 3 - 4i, \qquad |z|^{2} = (3 + 4i)(3 - 4i) = 9 - 12i + 12i - 16i^{2} = 9 + 16 = 25 .
$$

Y para una fase cualquiera, $|e^{i\pi/4}|^{2} = \cos^{2}(\pi/4) + \sin^{2}(\pi/4) = 1$.

## 2. Vectores y notación de Dirac

En física cuántica los vectores se escriben con la **notación de Dirac** (o _bra-ket_). Es solo una forma compacta de escribir vectores columna y fila:

| Notación | Nombre | Qué es |
| --- | --- | --- |
| $\ket{\psi}$ | ket | Vector columna de $\mathbb{C}^{n}$ |
| $\bra{\psi}$ | bra | Vector fila: el traspuesto conjugado de $\ket{\psi}$, es decir, $\ket{\psi}^{\dagger}$ |
| $\braket{\varphi \vert \psi}$ | braket | Producto interior: un número complejo |
| $\ket{\psi}\bra{\varphi}$ | ketbra | Producto exterior: una matriz $n \times n$ |
| $A^{\dagger}$ | daga | Traspuesta conjugada de la matriz $A$ |

Si $\ket{\psi} = (\psi_{1}, \ldots, \psi_{n})^{T}$ y $\ket{\varphi} = (\varphi_{1}, \ldots, \varphi_{n})^{T}$:

$$
\braket{\varphi|\psi} = \sum_{k=1}^{n} \varphi_{k}^{*} \, \psi_{k}, \qquad \lVert \psi \rVert = \sqrt{\braket{\psi|\psi}} .
$$

El conjugado del primer vector garantiza que $\braket{\psi|\psi} = \sum_{k} |\psi_{k}|^{2}$ sea un número real y no negativo. Dos vectores son **ortogonales** si $\braket{\varphi|\psi} = 0$.

Los dos vectores más importantes de toda la entrada son los de la **base computacional** de $\mathbb{C}^{2}$:

$$
\ket{0} = \begin{pmatrix} 1 \\ 0 \end{pmatrix}, \qquad \ket{1} = \begin{pmatrix} 0 \\ 1 \end{pmatrix} .
$$

**Ejemplo.** $\braket{0|0} = 1 \cdot 1 + 0 \cdot 0 = 1$ y $\braket{0|1} = 1 \cdot 0 + 0 \cdot 1 = 0$: son vectores unitarios y ortogonales entre sí, una base ortonormal. El producto exterior $\ket{0}\bra{0}$ es una matriz:

$$
\ket{0}\bra{0} = \begin{pmatrix} 1 \\ 0 \end{pmatrix} \begin{pmatrix} 1 & 0 \end{pmatrix} = \begin{pmatrix} 1 & 0 \\ 0 & 0 \end{pmatrix} .
$$

Esta matriz _proyecta_ cualquier vector sobre $\ket{0}$. La usaremos en el algoritmo de Grover.

## 3. El qubit

Un bit clásico vale 0 o 1. Un **qubit** es un vector unitario de $\mathbb{C}^{2}$:

$$
\ket{\psi} = \alpha \ket{0} + \beta \ket{1} = \begin{pmatrix} \alpha \\ \beta \end{pmatrix}, \qquad \alpha, \beta \in \mathbb{C}, \qquad |\alpha|^{2} + |\beta|^{2} = 1 .
$$

A $\alpha$ y $\beta$ se les llama **amplitudes**. Cuando las dos son distintas de cero, el qubit está en una **superposición** de $\ket{0}$ y $\ket{1}$. Ojo: eso no significa que el qubit "valga 0 y 1 a la vez" ni que valga uno de los dos y no lo sepamos. Su estado es el vector, ni más ni menos.

| | Bit clásico | Qubit |
| --- | --- | --- |
| Estados posibles | $0$ o $1$ | Cualquier $\alpha\ket{0} + \beta\ket{1}$ con $\lvert\alpha\rvert^{2} + \lvert\beta\rvert^{2} = 1$ |
| Leerlo | Devuelve su valor | Devuelve 0 o 1 al azar y cambia el estado |
| Copiarlo | Siempre se puede | Imposible en general (teorema de no clonación) |
| $n$ unidades | Guardan un número de $n$ bits | Se describen con $2^{n}$ amplitudes |

Dos superposiciones aparecen tanto que tienen nombre propio:

$$
\ket{+} = \frac{1}{\sqrt{2}} \big( \ket{0} + \ket{1} \big), \qquad \ket{-} = \frac{1}{\sqrt{2}} \big( \ket{0} - \ket{1} \big) .
$$

**Ejemplo.** Comprobemos que $\ket{+}$ es un estado válido y que es ortogonal a $\ket{-}$:

$$
\begin{aligned}
\braket{+|+} &= \left(\tfrac{1}{\sqrt{2}}\right)^{2} + \left(\tfrac{1}{\sqrt{2}}\right)^{2} = \tfrac{1}{2} + \tfrac{1}{2} = 1, \\
\braket{+|-} &= \tfrac{1}{\sqrt{2}} \cdot \tfrac{1}{\sqrt{2}} + \tfrac{1}{\sqrt{2}} \cdot \left(-\tfrac{1}{\sqrt{2}}\right) = \tfrac{1}{2} - \tfrac{1}{2} = 0 .
\end{aligned}
$$

Así que $\lbrace \ket{+}, \ket{-} \rbrace$ es otra base ortonormal de $\mathbb{C}^{2}$, la **base de Hadamard**.

```quantum
{
  "type": "bloch",
  "title": "Pruébalo: crea una superposición",
  "state": "0",
  "gates": ["H", "X"],
  "caption": "El qubit empieza en |0⟩, el polo norte. H lo lleva al ecuador, |+⟩: una superposición con un 50 % de probabilidad de cada resultado. X lo lleva al polo sur, |1⟩. Arrastra para girar la esfera; la explicamos en el apartado 5."
}
```

## 4. Medir: la regla de Born

No podemos leer $\alpha$ y $\beta$ directamente. Lo único que podemos hacer es **medir** el qubit, y la medición devuelve un bit clásico con estas probabilidades (la **regla de Born**):

$$
P(0) = |\alpha|^{2}, \qquad P(1) = |\beta|^{2} .
$$

Por eso exigimos $|\alpha|^{2} + |\beta|^{2} = 1$: las probabilidades tienen que sumar 1. Además, la medición **colapsa** el estado: si sale 0, el qubit pasa a ser $\ket{0}$, y si volvemos a medir saldrá 0 siempre.

**Ejemplo resuelto.** Sea $\ket{\psi} = \frac{3}{5}\ket{0} + \frac{4i}{5}\ket{1}$.

1. ¿Es un estado válido? $\left|\frac{3}{5}\right|^{2} + \left|\frac{4i}{5}\right|^{2} = \frac{9}{25} + \frac{16}{25} = 1$. Sí.
2. Probabilidades: $P(0) = \frac{9}{25} = 0{,}36$ y $P(1) = \frac{16}{25} = 0{,}64$. La $i$ no cambia nada, porque $|4i|^{2} = (4i)(-4i) = 16$.
3. Si medimos 1000 copias de este estado, esperamos unos 360 ceros y 640 unos.

```quantum
{
  "type": "bloch",
  "title": "Mide |ψ⟩ = 3/5 |0⟩ + 4i/5 |1⟩",
  "state": [[0.6, 0], [0, 0.8]],
  "gates": [],
  "measure": true,
  "caption": "Cada «Medir» colapsa el vector en un polo, y medir otra vez da el mismo resultado. «Medir ×100» repite el experimento con 100 copias nuevas de |ψ⟩: las barras se acercan al 36 % y al 64 %."
}
```

En general, la probabilidad de obtener el estado $\ket{x}$ de una base ortonormal es

$$
P(x) = |\braket{x|\psi}|^{2} .
$$

Eso permite medir en otras bases. **Ejemplo:** la probabilidad de que el mismo $\ket{\psi}$ dé $+$ al medirlo en la base de Hadamard es

$$
\braket{+|\psi} = \frac{1}{\sqrt{2}} \left( \frac{3}{5} + \frac{4i}{5} \right) \quad\Rightarrow\quad P(+) = \frac{1}{2} \cdot \frac{9 + 16}{25} = \frac{1}{2} .
$$

### Fase global y fase relativa

Si multiplicamos todo el estado por una fase, $e^{i\gamma}\ket{\psi}$, ninguna probabilidad cambia, porque $|e^{i\gamma}|^{2} = 1$. Esa **fase global** es invisible: $\ket{\psi}$ y $-\ket{\psi}$ son físicamente el mismo estado.

La **fase relativa** entre las amplitudes, en cambio, sí importa. $\ket{+}$ y $\ket{-}$ dan las mismas probabilidades en la base computacional (50 % y 50 %), pero en la base de Hadamard $\ket{+}$ da $+$ siempre y $\ket{-}$ da $-$ siempre. Ese signo menos es lo que aprovechan todos los algoritmos cuánticos.

## 5. La esfera de Bloch

Como la fase global no importa y $|\alpha|^{2} + |\beta|^{2} = 1$, cualquier qubit se puede escribir con solo dos ángulos reales:

$$
\ket{\psi} = \cos\frac{\theta}{2} \ket{0} + e^{i\varphi} \sin\frac{\theta}{2} \ket{1}, \qquad \theta \in [0, \pi], \quad \varphi \in [0, 2\pi) .
$$

$\theta$ y $\varphi$ son la latitud y la longitud de un punto de una esfera de radio 1, la **esfera de Bloch**. Es la mejor imagen mental de un qubit:

| Estado | $\theta$ | $\varphi$ | Dónde está |
| --- | --- | --- | --- |
| $\ket{0}$ | $0$ | cualquiera | Polo norte |
| $\ket{1}$ | $\pi$ | cualquiera | Polo sur |
| $\ket{+}$ | $\pi/2$ | $0$ | Ecuador, eje $x$ positivo |
| $\ket{-}$ | $\pi/2$ | $\pi$ | Ecuador, eje $x$ negativo |
| $\ket{+i} = \frac{1}{\sqrt{2}}(\ket{0} + i\ket{1})$ | $\pi/2$ | $\pi/2$ | Ecuador, eje $y$ positivo |

Los estados ortogonales quedan en puntos **opuestos** de la esfera, y las puertas de un qubit son **rotaciones** de la esfera.

**Ejemplo.** Para $\ket{\psi} = \frac{3}{5}\ket{0} + \frac{4i}{5}\ket{1}$: $\cos\frac{\theta}{2} = \frac{3}{5}$, así que $\theta = 2\arccos(0{,}6) \approx 106{,}26^{\circ}$, un poco por debajo del ecuador (por eso $P(1) > P(0)$). Como $\frac{4i}{5} = e^{i\pi/2} \cdot \frac{4}{5}$, la fase es $\varphi = \pi/2$: el punto mira hacia el eje $y$.

```quantum
{
  "type": "bloch",
  "title": "La fase solo cambia la longitud",
  "state": [[0.6, 0], [0, 0.8]],
  "gates": ["Z", "S", "T"],
  "evolve": true,
  "caption": "La evolución libre hace girar la fase relativa φ alrededor del eje z, como una peonza: θ y las probabilidades P(0) y P(1) no cambian. Z, S y T son giros de π, π/2 y π/4 alrededor del mismo eje."
}
```

## 6. Puertas de un qubit

Una puerta cuántica es una matriz $U$ que transforma el estado: $\ket{\psi} \mapsto U\ket{\psi}$. Para que el resultado siga siendo un vector unitario, $U$ tiene que ser **unitaria**:

$$
U^{\dagger} U = U U^{\dagger} = I .
$$

Una consecuencia directa es que toda puerta es **reversible**: su inversa es $U^{\dagger}$. En un ordenador cuántico no hay puertas como el AND clásico, que pierde información.

Las puertas más usadas son estas:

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

| Puerta | Nombre | Efecto en la base | En la esfera de Bloch |
| --- | --- | --- | --- |
| $X$ | Pauli X, NOT | $\ket{0} \mapsto \ket{1}$, $\ket{1} \mapsto \ket{0}$ | Giro de $\pi$ sobre el eje $x$ |
| $Y$ | Pauli Y | $\ket{0} \mapsto i\ket{1}$, $\ket{1} \mapsto -i\ket{0}$ | Giro de $\pi$ sobre el eje $y$ |
| $Z$ | Pauli Z | $\ket{0} \mapsto \ket{0}$, $\ket{1} \mapsto -\ket{1}$ | Giro de $\pi$ sobre el eje $z$ |
| $H$ | Hadamard | $\ket{0} \mapsto \ket{+}$, $\ket{1} \mapsto \ket{-}$ | Intercambia los ejes $x$ y $z$ |
| $S$ | Fase | $\ket{1} \mapsto i\ket{1}$ | Giro de $\pi/2$ sobre el eje $z$ |
| $T$ | $\pi/8$ | $\ket{1} \mapsto e^{i\pi/4}\ket{1}$ | Giro de $\pi/4$ sobre el eje $z$ |

$X$ es el NOT clásico. $Z$ no cambia ninguna probabilidad en la base computacional, solo el signo de $\ket{1}$: es una puerta de **fase**, igual que $S$ y $T$. Y $H$ es la puerta que crea superposiciones.

```quantum
{
  "type": "bloch",
  "title": "Cada puerta es una rotación",
  "state": "0",
  "caption": "Aplica puertas en cualquier orden y sigue el rastro: X, Y y Z son medias vueltas sobre sus ejes, H es media vuelta sobre la diagonal entre x y z, y S y T son un cuarto y un octavo de vuelta sobre z. Prueba H, Z, H: acabas donde te llevaría X."
}
```

**Ejemplo: $H\ket{0}$ y $H\ket{1}$.**

$$
H\ket{0} = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} \begin{pmatrix} 1 \\ 0 \end{pmatrix} = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 \\ 1 \end{pmatrix} = \ket{+}, \qquad
H\ket{1} = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 \\ -1 \end{pmatrix} = \ket{-} .
$$

**Ejemplo: $H$ es unitaria y es su propia inversa.**

$$
H^{\dagger} H = H H = \frac{1}{2} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} = \frac{1}{2} \begin{pmatrix} 2 & 0 \\ 0 & 2 \end{pmatrix} = I .
$$

**Ejemplo: $HZH = X$.** Rodear una $Z$ con dos Hadamard la convierte en una $X$:

$$
\begin{aligned}
HZH &= \frac{1}{2} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} \begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} \\[0.5em]
&= \frac{1}{2} \begin{pmatrix} 1 & -1 \\ 1 & 1 \end{pmatrix} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix}
= \frac{1}{2} \begin{pmatrix} 0 & 2 \\ 2 & 0 \end{pmatrix} = X .
\end{aligned}
$$

La lectura es útil: $H$ cambia de base, $Z$ actúa en la base de Hadamard y $H$ vuelve a la base computacional. Lo que en una base es un cambio de fase, en la otra es un cambio de valor. Lo veremos otra vez en el algoritmo de Deutsch.

```quantum
{
  "type": "circuit",
  "title": "Puertas de un qubit en un circuito",
  "qubits": 1,
  "variants": [
    {"label": "X", "steps": [[{"g": "X", "t": 0}]]},
    {"label": "H", "steps": [[{"g": "H", "t": 0}]]},
    {"label": "H · Z · H", "steps": [[{"g": "H", "t": 0}], [{"g": "Z", "t": 0}], [{"g": "H", "t": 0}]]},
    {"label": "H · S · S · H", "steps": [[{"g": "H", "t": 0}], [{"g": "S", "t": 0}], [{"g": "S", "t": 0}], [{"g": "H", "t": 0}]]}
  ],
  "caption": "El pulso lleva el estado por el cable y cada puerta lo transforma al pasar. Las barras muestran cada amplitud: el color es la fase y la longitud, la probabilidad. H·Z·H y H·S·S·H acaban en |1⟩, como X, porque S·S = Z."
}
```

## 7. Interferencia: por qué no es solo azar

Aplicar $H$ a $\ket{0}$ da un 50 % de probabilidad de cada resultado, como lanzar una moneda. Si lanzamos una moneda dos veces, el resultado sigue siendo aleatorio. Pero si aplicamos $H$ dos veces:

$$
\begin{aligned}
HH\ket{0} = H\ket{+} &= \frac{1}{\sqrt{2}} \big( H\ket{0} + H\ket{1} \big) \\
&= \frac{1}{2} \big( \ket{0} + \ket{1} + \ket{0} - \ket{1} \big) \\
&= \frac{1}{2} \big( 2\ket{0} + 0\ket{1} \big) = \ket{0} .
\end{aligned}
$$

Volvemos a $\ket{0}$ con probabilidad 1. Las dos contribuciones a $\ket{0}$ se **suman** (interferencia constructiva) y las dos contribuciones a $\ket{1}$, una positiva y otra negativa, se **cancelan** (interferencia destructiva).

Esto es imposible con probabilidades clásicas, porque las probabilidades son siempre positivas y no se pueden restar. Las amplitudes sí. Un algoritmo cuántico es, en esencia, una coreografía de interferencias: hacer que las amplitudes de las respuestas incorrectas se cancelen y las de la correcta se refuercen antes de medir.

```quantum
{
  "type": "interference",
  "title": "Amplitudes que se suman y se anulan",
  "qubits": 1,
  "variants": [
    {"label": "H · H", "steps": [[{"g": "H", "t": 0}], [{"g": "H", "t": 0}]]},
    {"label": "H · Z · H", "steps": [[{"g": "H", "t": 0}], [{"g": "Z", "t": 0}], [{"g": "H", "t": 0}]]},
    {"label": "H · S · H", "steps": [[{"g": "H", "t": 0}], [{"g": "S", "t": 0}], [{"g": "H", "t": 0}]]}
  ],
  "caption": "Cada círculo es el plano complejo de una amplitud, y el disco sombreado tiene un área proporcional a su probabilidad. En cada paso, las flechas de colores son las contribuciones que llegan a cada estado, puestas punta con cola: su suma es la nueva amplitud. En la segunda H de H·H, las dos contribuciones a |1⟩ apuntan en sentidos opuestos y se anulan."
}
```

## 8. Varios qubits: el producto tensorial

Dos qubits se describen con el **producto tensorial** (o de Kronecker) de sus vectores. Para dos vectores de $\mathbb{C}^{2}$:

$$
\begin{pmatrix} a_{0} \\ a_{1} \end{pmatrix} \otimes \begin{pmatrix} b_{0} \\ b_{1} \end{pmatrix} = \begin{pmatrix} a_{0} b_{0} \\ a_{0} b_{1} \\ a_{1} b_{0} \\ a_{1} b_{1} \end{pmatrix} .
$$

Se escribe de forma abreviada $\ket{a} \otimes \ket{b} = \ket{a}\ket{b} = \ket{ab}$. La base computacional de dos qubits tiene cuatro vectores, uno por cada número de 2 bits:

$$
\ket{00} = \begin{pmatrix} 1 \\ 0 \\ 0 \\ 0 \end{pmatrix}, \quad
\ket{01} = \begin{pmatrix} 0 \\ 1 \\ 0 \\ 0 \end{pmatrix}, \quad
\ket{10} = \begin{pmatrix} 0 \\ 0 \\ 1 \\ 0 \end{pmatrix}, \quad
\ket{11} = \begin{pmatrix} 0 \\ 0 \\ 0 \\ 1 \end{pmatrix} .
$$

Con $n$ qubits el estado vive en $\mathbb{C}^{2^{n}}$ y tiene $2^{n}$ amplitudes, una por cada cadena de $n$ bits:

$$
\ket{\psi} = \sum_{x \in \lbrace 0,1 \rbrace^{n}} \alpha_{x} \ket{x}, \qquad \sum_{x} |\alpha_{x}|^{2} = 1 .
$$

Con 50 qubits son $2^{50} \approx 10^{15}$ amplitudes: unos 16 PB de memoria para guardarlas en un ordenador clásico. Ahí está el origen de la ventaja cuántica, y también el motivo por el que nuestro simulador solo sirve para unos pocos qubits.

> **Convención de orden.** En esta entrada el qubit de la izquierda es el primero: en $\ket{10}$, el primer qubit vale 1. Es la convención de casi todos los libros. Qiskit usa la contraria (el qubit 0 es el de la derecha), así que conviene fijarse al comparar resultados.

**Ejemplo.** $\ket{+} \otimes \ket{0}$:

$$
\frac{1}{\sqrt{2}} \begin{pmatrix} 1 \\ 1 \end{pmatrix} \otimes \begin{pmatrix} 1 \\ 0 \end{pmatrix} = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 \\ 0 \\ 1 \\ 0 \end{pmatrix} = \frac{1}{\sqrt{2}} \big( \ket{00} + \ket{10} \big) .
$$

Las puertas también se combinan con $\otimes$. Si aplicamos $A$ al primer qubit y $B$ al segundo, la puerta total es $A \otimes B$, y cumple $(A \otimes B)(\ket{a} \otimes \ket{b}) = A\ket{a} \otimes B\ket{b}$. Para aplicar $H$ solo al primer qubit usamos $H \otimes I$:

$$
H \otimes I = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 \cdot I & 1 \cdot I \\ 1 \cdot I & -1 \cdot I \end{pmatrix} = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 & 0 & 1 & 0 \\ 0 & 1 & 0 & 1 \\ 1 & 0 & -1 & 0 \\ 0 & 1 & 0 & -1 \end{pmatrix} .
$$

```quantum
{
  "type": "circuit",
  "title": "Dos qubits, cuatro amplitudes",
  "qubits": 2,
  "variants": [
    {"label": "|+⟩|0⟩", "steps": [[{"g": "H", "t": 0}]]},
    {"label": "|+⟩|+⟩", "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}]]},
    {"label": "|−⟩|1⟩", "steps": [[{"g": "X", "t": 0}, {"g": "X", "t": 1}], [{"g": "H", "t": 0}]]}
  ],
  "caption": "Las puertas en qubits distintos actúan a la vez y el estado sigue siendo un producto: se podría describir cada qubit por separado. Compara las amplitudes con el producto tensorial hecho a mano."
}
```

## 9. La puerta CNOT

La puerta de dos qubits más importante es la **CNOT** (_controlled-NOT_). Aplica una $X$ al segundo qubit (el **objetivo**) solo si el primero (el **control**) vale 1:

$$
\operatorname{CNOT} \ket{a}\ket{b} = \ket{a}\ket{a \oplus b}, \qquad
\operatorname{CNOT} = \begin{pmatrix} 1 & 0 & 0 & 0 \\ 0 & 1 & 0 & 0 \\ 0 & 0 & 0 & 1 \\ 0 & 0 & 1 & 0 \end{pmatrix} ,
$$

donde $\oplus$ es la suma módulo 2 (el XOR). Sobre la base actúa como una tabla de verdad:

| Entrada | Salida |
| --- | --- |
| $\ket{00}$ | $\ket{00}$ |
| $\ket{01}$ | $\ket{01}$ |
| $\ket{10}$ | $\ket{11}$ |
| $\ket{11}$ | $\ket{10}$ |

Con la base nada parece cuántico. La magia aparece cuando el control está en superposición.

```quantum
{
  "type": "circuit",
  "title": "La CNOT paso a paso",
  "qubits": 2,
  "variants": [
    {"label": "Control |0⟩", "init": "00", "steps": [[{"g": "CX", "c": 0, "t": 1}]]},
    {"label": "Control |1⟩", "init": "10", "steps": [[{"g": "CX", "c": 0, "t": 1}]]},
    {"label": "Control |+⟩", "init": "00", "steps": [[{"g": "H", "t": 0}], [{"g": "CX", "c": 0, "t": 1}]]}
  ],
  "caption": "Con el control en |0⟩ no pasa nada; con |1⟩, el objetivo cambia. Con el control en superposición, la CNOT actúa sobre las dos ramas a la vez: así se crea el entrelazamiento del apartado siguiente."
}
```

### La puerta de Toffoli

La puerta de **Toffoli** (o CCNOT) tiene dos controles: cambia el tercer qubit solo si los dos primeros valen 1.

$$
\operatorname{CCX} \ket{a}\ket{b}\ket{c} = \ket{a}\ket{b}\ket{c \oplus ab}, \qquad
\operatorname{CCX} = \begin{pmatrix} I_{6} & 0 \\ 0 & X \end{pmatrix} .
$$

Con $c = 0$, el tercer qubit acaba valiendo $a \land b$: es un **AND reversible**. Toffoli por sí sola es universal para la computación clásica reversible, así que cualquier circuito clásico se puede ejecutar en un ordenador cuántico.

```quantum
{
  "type": "circuit",
  "title": "La puerta de Toffoli",
  "qubits": 3,
  "variants": [
    {"label": "|110⟩", "init": "110", "steps": [[{"g": "CCX", "c": [0, 1], "t": 2}]]},
    {"label": "|100⟩", "init": "100", "steps": [[{"g": "CCX", "c": [0, 1], "t": 2}]]},
    {"label": "AND en superposición", "init": "000", "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}], [{"g": "CCX", "c": [0, 1], "t": 2}]]}
  ],
  "caption": "El objetivo solo cambia cuando los dos controles valen 1. En el último caso las entradas están en superposición y el tercer qubit guarda a AND b para las cuatro entradas a la vez: |000⟩, |010⟩, |100⟩ y |111⟩."
}
```

## 10. Entrelazamiento: el estado de Bell

Este es el circuito cuántico más famoso. Se lee de izquierda a derecha: una $H$ en el primer qubit y luego una CNOT con el primero como control (●) y el segundo como objetivo (⊕).

```text
q0: |0⟩ ──[H]──●──
               │
q1: |0⟩ ───────⊕──
```

Seguimos el estado paso a paso:

$$
\begin{aligned}
\ket{\psi_{0}} &= \ket{00} \\
\ket{\psi_{1}} &= (H \otimes I)\ket{00} = \ket{+}\ket{0} = \frac{1}{\sqrt{2}} \big( \ket{00} + \ket{10} \big) \\
\ket{\psi_{2}} &= \operatorname{CNOT} \ket{\psi_{1}} = \frac{1}{\sqrt{2}} \big( \ket{00} + \ket{11} \big) = \ket{\Phi^{+}} .
\end{aligned}
$$

En el último paso la CNOT deja $\ket{00}$ igual y convierte $\ket{10}$ en $\ket{11}$, por linealidad. El resultado, $\ket{\Phi^{+}}$, es un **estado de Bell**. Si lo medimos, sale $00$ o $11$ con un 50 % de probabilidad cada uno, y **nunca** $01$ ni $10$: los dos qubits dan siempre el mismo resultado, aunque cada uno por separado sea completamente aleatorio.

```quantum
{
  "type": "circuit",
  "title": "El circuito de Bell",
  "qubits": 2,
  "steps": [[{"g": "H", "t": 0}], [{"g": "CX", "c": 0, "t": 1}]],
  "caption": "Tras la H hay dos amplitudes no nulas, |00⟩ y |10⟩. La CNOT convierte |10⟩ en |11⟩ y deja solo los resultados en los que los dos qubits coinciden."
}
```

### Por qué está entrelazado

Un estado de dos qubits está **entrelazado** si no se puede escribir como producto de dos estados de un qubit. Probemos a hacerlo con $\ket{\Phi^{+}}$. Un producto general es

$$
(a\ket{0} + b\ket{1}) \otimes (c\ket{0} + d\ket{1}) = ac\ket{00} + ad\ket{01} + bc\ket{10} + bd\ket{11} .
$$

Para que sea igual a $\frac{1}{\sqrt{2}}(\ket{00} + \ket{11})$ haría falta:

$$
ac = \frac{1}{\sqrt{2}}, \qquad ad = 0, \qquad bc = 0, \qquad bd = \frac{1}{\sqrt{2}} .
$$

De $ad = 0$, o $a = 0$ (y entonces $ac = 0$, contradicción) o $d = 0$ (y entonces $bd = 0$, contradicción). No hay solución: el estado no se puede describir qubit a qubit. Solo existe como un todo.

En cambio, $\frac{1}{\sqrt{2}}(\ket{00} + \ket{10})$, el estado intermedio $\ket{\psi_{1}}$, sí es un producto ($\ket{+}\ket{0}$), así que **no** está entrelazado. Ha sido la CNOT la que ha creado el entrelazamiento.

### Más de dos qubits

El entrelazamiento no se limita a parejas. Si añadimos una segunda CNOT al circuito de Bell obtenemos el **estado GHZ** de tres qubits, $\frac{1}{\sqrt{2}}(\ket{000} + \ket{111})$: medir cualquiera de ellos fija los otros dos.

```quantum
{
  "type": "circuit",
  "title": "Tres qubits entrelazados: GHZ",
  "qubits": 3,
  "steps": [[{"g": "H", "t": 0}], [{"g": "CX", "c": 0, "t": 1}], [{"g": "CX", "c": 1, "t": 2}]],
  "caption": "Cada CNOT copia el valor de su control en un qubit nuevo, en todas las ramas a la vez. El resultado es (|000⟩ + |111⟩)/√2."
}
```

> El entrelazamiento produce correlaciones, pero no permite enviar mensajes más rápido que la luz: cada qubit por separado da resultados aleatorios, y la correlación solo se ve al comparar las dos listas de resultados, para lo que hace falta un canal clásico.

```quantum
{
  "type": "entanglement",
  "title": "Correlaciones entre qubits entrelazados",
  "caption": "En un estado entrelazado ningún qubit tiene flecha propia, solo una nube en el centro, porque su estado por separado no está definido. Mide muchas veces. En la base Z, los qubits de Φ⁺ y GHZ coinciden siempre y los de Ψ⁺ difieren siempre. Cambia a la base X: Φ⁺ y Ψ⁺ siguen perfectamente correlacionados (ahora los dos coinciden), algo que no puede imitar ningún par de monedas con valores fijados de antemano. En el estado producto cada qubit tiene su flecha, y en la base Z sus resultados son independientes."
}
```

## 11. Primer algoritmo: Deutsch

Ya tenemos todas las piezas para el primer algoritmo que demuestra una ventaja cuántica, aunque sea pequeña.

**El problema.** Nos dan una función $f : \lbrace 0, 1 \rbrace \to \lbrace 0, 1 \rbrace$ como caja negra. Hay cuatro posibilidades: dos **constantes** ($f(x) = 0$ y $f(x) = 1$) y dos **balanceadas** ($f(x) = x$ y $f(x) = 1 - x$). Queremos saber si $f$ es constante o balanceada.

Clásicamente hay que evaluar $f$ **dos** veces: $f(0)$ y $f(1)$. El algoritmo de Deutsch lo resuelve con **una**.

### El oráculo

Para usar $f$ en un circuito, la convertimos en una puerta reversible de dos qubits, el **oráculo**:

$$
U_{f} \ket{x}\ket{y} = \ket{x}\ket{y \oplus f(x)} .
$$

El truco clave se llama **retroceso de fase** (_phase kickback_). Si el segundo qubit está en $\ket{-}$:

$$
U_{f} \ket{x}\ket{-} = \frac{1}{\sqrt{2}} \big( \ket{x}\ket{f(x)} - \ket{x}\ket{1 \oplus f(x)} \big) = (-1)^{f(x)} \ket{x}\ket{-} .
$$

Si $f(x) = 0$, no cambia nada; si $f(x) = 1$, los dos términos se intercambian y aparece un signo menos. El valor de $f$ ya no está en el segundo qubit, sino en la **fase** del primero.

### El circuito

```text
q0: |0⟩ ──[H]──┌─────┐──[H]──[medir]
               │ U_f │
q1: |1⟩ ──[H]──└─────┘───────────────
```

$$
\begin{aligned}
\ket{\psi_{0}} &= \ket{0}\ket{1} \\
\ket{\psi_{1}} &= (H \otimes H)\ket{\psi_{0}} = \ket{+}\ket{-} = \frac{1}{\sqrt{2}} \big( \ket{0} + \ket{1} \big) \ket{-} \\
\ket{\psi_{2}} &= U_{f}\ket{\psi_{1}} = \frac{1}{\sqrt{2}} \big( (-1)^{f(0)}\ket{0} + (-1)^{f(1)}\ket{1} \big) \ket{-} \\
\ket{\psi_{3}} &= (H \otimes I)\ket{\psi_{2}} .
\end{aligned}
$$

En $\ket{\psi_{2}}$ hemos evaluado $f$ una sola vez, pero sobre una superposición de las dos entradas. Ahora hay dos casos:

- **$f$ constante**, $f(0) = f(1)$: el primer qubit es $\pm\frac{1}{\sqrt{2}}(\ket{0} + \ket{1}) = \pm\ket{+}$, y $H$ lo lleva a $\pm\ket{0}$.
- **$f$ balanceada**, $f(0) \neq f(1)$: el primer qubit es $\pm\frac{1}{\sqrt{2}}(\ket{0} - \ket{1}) = \pm\ket{-}$, y $H$ lo lleva a $\pm\ket{1}$.

El signo $\pm$ es una fase global y no se ve. Al medir el primer qubit obtenemos, con probabilidad 1, $f(0) \oplus f(1)$: **0 si $f$ es constante, 1 si es balanceada**. Es exactamente el patrón de $HZH = X$: la información entra como fase y la $H$ final la convierte en un valor medible.

```quantum
{
  "type": "circuit",
  "title": "El algoritmo de Deutsch con las cuatro funciones",
  "qubits": 2,
  "init": "01",
  "variants": [
    {"label": "f(x) = 0", "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}], [{"g": "I", "t": 1}], [{"g": "H", "t": 0}]]},
    {"label": "f(x) = 1", "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}], [{"g": "X", "t": 1}], [{"g": "H", "t": 0}]]},
    {"label": "f(x) = x", "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}], [{"g": "CX", "c": 0, "t": 1}], [{"g": "H", "t": 0}]]},
    {"label": "f(x) = 1 − x", "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}], [{"g": "CX", "c": 0, "t": 1}], [{"g": "X", "t": 1}], [{"g": "H", "t": 0}]]}
  ],
  "caption": "El oráculo U_f se dibuja con las puertas que lo implementan: nada para f(x) = 0, una X para f(x) = 1, una CNOT para f(x) = x y una CNOT más una X para f(x) = 1 − x. Al final, el primer qubit vale |0⟩ con probabilidad 1 en las funciones constantes y |1⟩ en las balanceadas."
}
```

Una ventaja de 2 consultas a 1 no impresiona, pero su generalización a $n$ bits, el algoritmo de Deutsch-Jozsa, distingue con **una** consulta lo que a un algoritmo clásico determinista le cuesta $2^{n-1} + 1$.

## 12. Búsqueda con el algoritmo de Grover

**El problema.** Tenemos $N = 2^{n}$ elementos y uno de ellos, $w$, está marcado. Un oráculo nos dice si un elemento es el marcado. Clásicamente necesitamos de media $N/2$ consultas. Grover lo encuentra con unas $\frac{\pi}{4}\sqrt{N}$.

### Las dos piezas

El **oráculo** cambia el signo de la amplitud del elemento marcado y deja el resto igual:

$$
O\ket{x} = \begin{cases} -\ket{x} & \text{si } x = w \\ \phantom{-}\ket{x} & \text{si } x \neq w \end{cases}
\qquad\Longleftrightarrow\qquad O = I - 2\ket{w}\bra{w} .
$$

La **difusión** refleja el estado respecto a la superposición uniforme $\ket{s} = H^{\otimes n}\ket{0}^{\otimes n} = \frac{1}{\sqrt{N}} \sum_{x} \ket{x}$:

$$
D = 2\ket{s}\bra{s} - I .
$$

Aplicada a un vector de amplitudes $a_{x}$, la difusión hace $a_{x} \mapsto 2\bar{a} - a_{x}$, donde $\bar{a}$ es la media de las amplitudes: es una **inversión respecto a la media**. Una iteración de Grover es $G = DO$.

### Ejemplo resuelto con dos qubits

Con $N = 4$ y el elemento marcado $w = 11$, empezamos en la superposición uniforme. Las amplitudes de $(\ket{00}, \ket{01}, \ket{10}, \ket{11})$ evolucionan así:

| Paso | Amplitudes | Media $\bar{a}$ |
| --- | --- | --- |
| Inicio, $\ket{s}$ | $\left(\tfrac{1}{2}, \tfrac{1}{2}, \tfrac{1}{2}, \tfrac{1}{2}\right)$ | $\tfrac{1}{2}$ |
| Tras el oráculo | $\left(\tfrac{1}{2}, \tfrac{1}{2}, \tfrac{1}{2}, -\tfrac{1}{2}\right)$ | $\tfrac{1}{4}$ |
| Tras la difusión, $2\bar{a} - a_{x}$ | $(0, 0, 0, 1)$ | |

Con **una sola** consulta al oráculo, la amplitud de $\ket{11}$ es 1: medimos y obtenemos la respuesta con probabilidad 1. El oráculo marca la respuesta con un signo y la difusión convierte ese signo en amplitud: interferencia otra vez.

### La geometría: una rotación

Para $N$ general, separamos $\ket{s}$ en su componente sobre $\ket{w}$ y su componente sobre el resto, $\ket{s'}$ (la superposición uniforme de los elementos no marcados):

$$
\ket{s} = \sin\theta \, \ket{w} + \cos\theta \, \ket{s'}, \qquad \sin\theta = \frac{1}{\sqrt{N}} .
$$

$O$ y $D$ son dos reflexiones, y dos reflexiones seguidas son una **rotación** de ángulo $2\theta$ en el plano que forman $\ket{w}$ y $\ket{s'}$. Tras $k$ iteraciones:

$$
G^{k}\ket{s} = \sin\big((2k+1)\theta\big) \ket{w} + \cos\big((2k+1)\theta\big) \ket{s'}
\quad\Rightarrow\quad
P_{k}(w) = \sin^{2}\big((2k+1)\theta\big) .
$$

La probabilidad es máxima cuando $(2k+1)\theta \approx \frac{\pi}{2}$, es decir, con $k \approx \frac{\pi}{4\theta} - \frac{1}{2} \approx \frac{\pi}{4}\sqrt{N}$ iteraciones. Para $N = 4$, $\theta = \pi/6$ y con $k = 1$ sale $\sin^{2}(\pi/2) = 1$, lo mismo que en la tabla.

```quantum
{
  "type": "interference",
  "title": "Grover con N = 4: inversión respecto a la media",
  "qubits": 2,
  "steps": [[{"g": "H", "t": 0}, {"g": "H", "t": 1}], [{"g": "ORACLE", "w": 3}], [{"g": "DIFF"}]],
  "caption": "El oráculo cambia el signo de |11⟩. En la difusión, cada amplitud nueva es la suma de cuatro contribuciones: en |00⟩, |01⟩ y |10⟩ se anulan, y en |11⟩ apuntan todas en el mismo sentido. Basta una consulta."
}
```

**Ejemplo con tres qubits.** Con $N = 8$, $\theta = \arcsin(1/\sqrt{8}) \approx 0{,}3614$ rad y el óptimo es $k = 2$:

```echarts
{
  "title": { "text": "Grover con N = 8: probabilidad de medir el elemento marcado", "left": "center" },
  "tooltip": { "trigger": "axis" },
  "grid": { "left": 60, "right": 20, "top": 50, "bottom": 50 },
  "xAxis": {
    "type": "category",
    "name": "Iteraciones",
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

Fíjate en lo que pasa después de $k = 2$: la probabilidad **baja**. La rotación se pasa de largo y aleja el estado de $\ket{w}$. En Grover, iterar de más es tan malo como iterar de menos, y por eso hay que saber cuántos elementos marcados hay (o estimarlo).

## 13. Un simulador en 40 líneas de Python

Todo lo anterior es álgebra lineal, así que un simulador de **vector de estado** solo necesita NumPy. No escala más allá de unos 25 o 30 qubits, porque guarda las $2^{n}$ amplitudes, pero sirve para comprobar cada ejemplo.

```python
import numpy as np

# Estados de la base computacional
ket0 = np.array([1, 0], dtype=complex)
ket1 = np.array([0, 1], dtype=complex)

# Puertas de un qubit
I = np.eye(2, dtype=complex)
X = np.array([[0, 1], [1, 0]], dtype=complex)
Z = np.array([[1, 0], [0, -1]], dtype=complex)
H = np.array([[1, 1], [1, -1]], dtype=complex) / np.sqrt(2)

# CNOT con el control en el primer qubit (el de la izquierda)
CNOT = np.array([
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 0, 1],
    [0, 0, 1, 0],
], dtype=complex)


def kron(*partes):
    """Producto tensorial de varios vectores o matrices, de izquierda a derecha."""
    resultado = partes[0]
    for p in partes[1:]:
        resultado = np.kron(resultado, p)
    return resultado


def ver(psi):
    """Amplitudes redondeadas, sin la parte imaginaria si es cero."""
    return np.real_if_close(np.round(psi, 4)) + 0.0


def probabilidades(psi):
    """Regla de Born: la probabilidad de cada resultado es |amplitud|^2."""
    n = int(np.log2(len(psi)))
    return {
        format(i, f"0{n}b"): round(float(abs(a) ** 2), 4)
        for i, a in enumerate(psi)
        if abs(a) > 1e-9
    }


def medir(psi, shots=1000, seed=42):
    """Simula `shots` mediciones y cuenta cuántas veces sale cada resultado."""
    n = int(np.log2(len(psi)))
    rng = np.random.default_rng(seed)
    p = np.abs(psi) ** 2
    salidas = rng.choice(len(psi), size=shots, p=p / p.sum())
    valores, cuentas = np.unique(salidas, return_counts=True)
    return {format(v, f"0{n}b"): int(c) for v, c in zip(valores, cuentas)}
```

Con él reproducimos la superposición, la interferencia y el estado de Bell:

```python
# Superposición: H|0>
plus = H @ ket0
print("H|0>  =", ver(plus))
print("  P   =", probabilidades(plus))
print("  1000 medidas:", medir(plus))

# Interferencia: H H |0> = |0>
print("HH|0> =", ver(H @ H @ ket0))

# Estado de Bell: CNOT (H ⊗ I) |00>
bell = CNOT @ kron(H, I) @ kron(ket0, ket0)
print("Bell  =", ver(bell))
print("  P   =", probabilidades(bell))
print("  1000 medidas:", medir(bell))
```

```text
H|0>  = [0.7071 0.7071]
  P   = {'0': 0.5, '1': 0.5}
  1000 medidas: {'0': 503, '1': 497}
HH|0> = [1. 0.]
Bell  = [0.7071 0.     0.     0.7071]
  P   = {'00': 0.5, '11': 0.5}
  1000 medidas: {'00': 503, '11': 497}
```

Las 1000 medidas del estado de Bell solo dan `00` y `11`, nunca `01` ni `10`. Fíjate en el orden de las operaciones: el circuito se lee de izquierda a derecha, pero el producto de matrices se escribe de derecha a izquierda, porque la primera puerta es la que multiplica primero al vector.

### Deutsch

El oráculo $U_{f}$ se construye como una matriz de permutación: la columna de $\ket{x, y}$ tiene un 1 en la fila de $\ket{x, y \oplus f(x)}$.

```python
def oraculo_deutsch(f):
    """U_f |x, y> = |x, y XOR f(x)>, como matriz 4x4."""
    U = np.zeros((4, 4), dtype=complex)
    for x in (0, 1):
        for y in (0, 1):
            U[2 * x + (y ^ f(x)), 2 * x + y] = 1
    return U


def deutsch(f):
    psi = kron(ket0, ket1)            # |0>|1>
    psi = kron(H, H) @ psi            # superposición en los dos qubits
    psi = oraculo_deutsch(f) @ psi    # una sola llamada a f
    psi = kron(H, I) @ psi            # interferencia en el primer qubit
    p0 = sum(abs(psi[i]) ** 2 for i in (0, 1))   # P(primer qubit = 0)
    return "constante" if p0 > 0.5 else "balanceada"


funciones = {
    "f(x) = 0": lambda x: 0,
    "f(x) = 1": lambda x: 1,
    "f(x) = x": lambda x: x,
    "f(x) = 1 - x": lambda x: 1 - x,
}
for nombre, f in funciones.items():
    print(f"{nombre:13} -> {deutsch(f)}")
```

```text
f(x) = 0      -> constante
f(x) = 1      -> constante
f(x) = x      -> balanceada
f(x) = 1 - x  -> balanceada
```

### Grover

```python
def grover(n, marcado, iteraciones):
    N = 2 ** n
    psi = np.ones(N, dtype=complex) / np.sqrt(N)      # H^n |0...0>
    oraculo = np.eye(N, dtype=complex)
    oraculo[marcado, marcado] = -1                    # cambia el signo de |w>
    s = np.ones(N) / np.sqrt(N)
    difusion = 2 * np.outer(s, s) - np.eye(N)         # 2|s><s| - I
    for _ in range(iteraciones):
        psi = difusion @ (oraculo @ psi)
    return abs(psi[marcado]) ** 2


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

Son exactamente los valores de $\sin^{2}\big((2k+1)\theta\big)$ del gráfico anterior.

## 14. Ejercicios

Intenta resolverlos a mano antes de mirar la solución, y luego compruébalos con el simulador.

1. Calcula $P(0)$ y $P(1)$ para $\ket{\psi} = \frac{1}{2}\ket{0} + \frac{\sqrt{3}}{2} e^{i\pi/4}\ket{1}$.
2. Demuestra que $HXH = Z$.
3. Calcula $(H \otimes H)\ket{00}$.
4. ¿Está entrelazado el estado $\frac{1}{2}\big(\ket{00} + \ket{01} + \ket{10} + \ket{11}\big)$?
5. ¿Qué estado sale del circuito de Bell si la entrada es $\ket{10}$ en lugar de $\ket{00}$?

### Soluciones

1. $P(0) = \left|\frac{1}{2}\right|^{2} = \frac{1}{4}$ y $P(1) = \left|\frac{\sqrt{3}}{2}\right|^{2} \cdot |e^{i\pi/4}|^{2} = \frac{3}{4}$. La fase no afecta.
2. Igual que con $HZH$: $HXH = \frac{1}{2}\begin{pmatrix} 1 & 1 \\ -1 & 1 \end{pmatrix}\begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} = \frac{1}{2}\begin{pmatrix} 2 & 0 \\ 0 & -2 \end{pmatrix} = Z$.
3. $(H \otimes H)\ket{00} = H\ket{0} \otimes H\ket{0} = \ket{+}\ket{+} = \frac{1}{2}\big(\ket{00} + \ket{01} + \ket{10} + \ket{11}\big)$, la superposición uniforme de dos qubits.
4. No. Por el ejercicio anterior es $\ket{+} \otimes \ket{+}$, un producto. Con la notación del apartado 10: $a = b = c = d = \frac{1}{\sqrt{2}}$.
5. $(H \otimes I)\ket{10} = \ket{-}\ket{0} = \frac{1}{\sqrt{2}}\big(\ket{00} - \ket{10}\big)$, y la CNOT da $\ket{\Phi^{-}} = \frac{1}{\sqrt{2}}\big(\ket{00} - \ket{11}\big)$, otro de los cuatro estados de Bell.

## 15. Chuleta de notación

| Notación | Significado |
| --- | --- |
| $\ket{\psi}$, $\bra{\psi}$ | Vector columna (ket) y su traspuesto conjugado (bra) |
| $\braket{\varphi \vert \psi}$ | Producto interior |
| $\ket{\psi}\bra{\varphi}$ | Producto exterior (una matriz) |
| $\ket{0}$, $\ket{1}$ | Base computacional de un qubit |
| $\ket{+}$, $\ket{-}$ | Base de Hadamard: $\frac{1}{\sqrt{2}}(\ket{0} \pm \ket{1})$ |
| $\lvert\alpha\rvert^{2}$ | Probabilidad asociada a la amplitud $\alpha$ (regla de Born) |
| $U^{\dagger}$ | Traspuesta conjugada; $U$ es unitaria si $U^{\dagger}U = I$ |
| $X, Y, Z$ | Puertas de Pauli |
| $H$ | Puerta de Hadamard |
| $S, T$ | Puertas de fase ($\pi/2$ y $\pi/4$) |
| $\otimes$ | Producto tensorial (Kronecker) |
| $\ket{ab}$ | $\ket{a} \otimes \ket{b}$ |
| $H^{\otimes n}$ | $H$ aplicada a cada uno de $n$ qubits |
| $\oplus$ | Suma módulo 2 (XOR) |
| $\operatorname{CNOT}$ | NOT controlada: $\ket{a}\ket{b} \mapsto \ket{a}\ket{a \oplus b}$ |
| $\operatorname{CCX}$ | Toffoli: $\ket{a}\ket{b}\ket{c} \mapsto \ket{a}\ket{b}\ket{c \oplus ab}$ |
| $\ket{\Phi^{\pm}}$ | Estados de Bell $\frac{1}{\sqrt{2}}(\ket{00} \pm \ket{11})$ |
| $U_{f}$ | Oráculo de $f$: $\ket{x}\ket{y} \mapsto \ket{x}\ket{y \oplus f(x)}$ |

## Siguientes pasos

- **Más algoritmos.** Con estas piezas se entienden la teleportación cuántica, Bernstein-Vazirani, Simon, la transformada cuántica de Fourier y, a partir de ella, el algoritmo de Shor para factorizar.
- **Programar en un ordenador cuántico de verdad.** Qiskit (IBM), Cirq (Google) y PennyLane permiten escribir estos mismos circuitos y ejecutarlos en simuladores o en hardware real en la nube. Recuerda la convención de orden de los qubits de Qiskit.
- **El libro de referencia.** _Quantum Computation and Quantum Information_, de Nielsen y Chuang. Los capítulos 1, 2 y 4 cubren todo lo de esta entrada con más rigor.
- **El mundo real tiene ruido.** Los ordenadores cuánticos actuales tienen errores en cada puerta y los qubits pierden su estado en microsegundos (decoherencia). La descripción con vectores de estado se generaliza a matrices de densidad, y la corrección de errores cuánticos es hoy uno de los campos más activos.

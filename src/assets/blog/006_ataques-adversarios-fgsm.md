---
postId: 006
filename: "006_ataques-adversarios-fgsm.md"
layout: "post"
title: "Ataques adversarios explicados con un ejemplo en PyTorch"
cover: "/assets/development/cover.png"
slug: "ataques-adversarios-fgsm-pytorch"
chips:
  - label: "2026-12-20"
    icon: "pi pi-calendar"
  - label: "25 min"
    icon: "pi pi-clock"
authors:
  - id: 0
    name: "nonodev96"
    image: "/assets/development/avatar.png"
categories:
  - AI
  - Security
keywords:
  - ML
  - DL
  - PyTorch
  - FGSM
  - Adversarial
summary: "Cómo engañar a un clasificador de imágenes con cambios invisibles a simple vista. Explicamos el ataque FGSM paso a paso, lo implementamos en PyTorch contra una red entrenada con MNIST, medimos cuánto cae la precisión y vemos cómo defenderse con entrenamiento adversario."
description: "El ataque adversario FGSM paso a paso en PyTorch: engañar a una red entrenada con MNIST, medir cuánto cae la precisión y defenderse entrenándola."
---

Una red neuronal puede acertar el 99 % de las imágenes de un conjunto de prueba y, aun así, equivocarse con una imagen que a nuestros ojos es idéntica a otra que clasifica bien. Basta con sumarle un ruido muy pequeño, elegido con cuidado. A esas entradas modificadas se les llama **ejemplos adversarios**, y al proceso de fabricarlas, **ataque adversario**.

En esta entrada vemos el ataque más sencillo y conocido, el **Fast Gradient Sign Method** (FGSM), lo implementamos en PyTorch y terminamos con una forma de defenderse.

> Esta entrada es la parte práctica de [Descripción general del aprendizaje adversario](/blog/descripción-general-del-aprendizaje-adversario). Allí la palabra _adversario_ se refiere a dos redes que compiten; aquí, a alguien que intenta engañar a un modelo ya entrenado.

## La intuición

Para entrenar una red calculamos el gradiente de la pérdida respecto a los **pesos** y los movemos en sentido contrario, para que la pérdida baje.

Un ataque hace lo opuesto: deja los pesos quietos, calcula el gradiente de la pérdida respecto a la **imagen de entrada** y mueve los píxeles en el sentido en que la pérdida **sube**. Si la pérdida sube lo suficiente, la red cambia de opinión.

```mermaid
graph LR
  X[Imagen x] --> M[Modelo]
  M --> L[Pérdida J]
  L -.->|gradiente respecto a x| G[signo del gradiente]
  G -->|"× ε"| P[Perturbación]
  X --> S((+))
  P --> S
  S --> XA[Imagen adversaria x']
```

## FGSM en una fórmula

Goodfellow, Shlens y Szegedy propusieron en 2014 dar un único paso en la dirección del **signo** del gradiente:

$$
x' = x + \varepsilon \cdot \operatorname{sign}\left(\nabla_{x} J(\theta, x, y)\right)
$$

- $x$ es la imagen original e $y$ su etiqueta correcta.
- $J(\theta, x, y)$ es la pérdida del modelo con pesos $\theta$.
- $\varepsilon$ controla cuánto se puede cambiar cada píxel. Con píxeles entre 0 y 1, un $\varepsilon = 0.1$ cambia cada uno como mucho un 10 %.

Usar el signo, y no el gradiente tal cual, hace que todos los píxeles se muevan exactamente $\varepsilon$, que es el máximo permitido. Así se aprovecha todo el presupuesto de cambio con un solo cálculo de gradiente: por eso el método es _fast_.

## Un clasificador para atacar

Usamos MNIST (dígitos escritos a mano de 28×28 píxeles) y una red convolucional pequeña:

```python
import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision import datasets, transforms
from torch.utils.data import DataLoader

device = 'cuda' if torch.cuda.is_available() else 'cpu'

# Sin normalizar: los píxeles quedan en [0, 1], que es donde aplicaremos ε
transform = transforms.ToTensor()
train_set = datasets.MNIST('data', train=True, download=True, transform=transform)
test_set = datasets.MNIST('data', train=False, download=True, transform=transform)
train_loader = DataLoader(train_set, batch_size=128, shuffle=True)
test_loader = DataLoader(test_set, batch_size=1000)


class Net(nn.Module):
    def __init__(self):
        super().__init__()
        self.conv1 = nn.Conv2d(1, 32, 3)
        self.conv2 = nn.Conv2d(32, 64, 3)
        self.fc1 = nn.Linear(64 * 12 * 12, 128)
        self.fc2 = nn.Linear(128, 10)

    def forward(self, x):
        x = F.relu(self.conv1(x))
        x = F.max_pool2d(F.relu(self.conv2(x)), 2)
        x = torch.flatten(x, 1)
        x = F.relu(self.fc1(x))
        return self.fc2(x)


def train(model, loader, epochs=3, attack=None):
    optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)
    model.train()
    for _ in range(epochs):
        for x, y in loader:
            x, y = x.to(device), y.to(device)
            if attack is not None:
                x = attack(model, x, y)
            optimizer.zero_grad()
            loss = F.cross_entropy(model(x), y)
            loss.backward()
            optimizer.step()


model = Net().to(device)
train(model, train_loader)
```

Con tres épocas esta red suele pasar del 98 % de precisión en el conjunto de prueba.

## El ataque

```python
def fgsm(model, x, y, epsilon=0.1):
    """Devuelve una copia de x perturbada con FGSM."""
    was_training = model.training
    model.eval()

    x_adv = x.clone().detach().requires_grad_(True)
    loss = F.cross_entropy(model(x_adv), y)
    model.zero_grad()
    loss.backward()

    x_adv = x_adv + epsilon * x_adv.grad.sign()
    x_adv = torch.clamp(x_adv, 0, 1)  # sigue siendo una imagen válida

    model.train(was_training)
    return x_adv.detach()
```

Tres detalles importan:

1. `requires_grad_(True)` sobre la **entrada**, no sobre los pesos: es el gradiente que queremos.
2. `torch.clamp` mantiene los píxeles en $[0, 1]$; si no, el ataque podría usar valores imposibles.
3. `model.eval()` evita que capas como _dropout_ o _batch norm_ cambien de comportamiento durante el ataque.

## Medir el daño

```python
def accuracy(model, loader, epsilon=0.0):
    model.eval()
    correct = 0
    for x, y in loader:
        x, y = x.to(device), y.to(device)
        if epsilon > 0:
            x = fgsm(model, x, y, epsilon)
        with torch.no_grad():
            correct += (model(x).argmax(1) == y).sum().item()
    return correct / len(loader.dataset)


for eps in [0.0, 0.05, 0.1, 0.2, 0.3]:
    print(f'ε = {eps:.2f}  precisión = {accuracy(model, test_loader, eps):.1%}')
```

En una ejecución en CPU obtuve estos resultados:

| $\varepsilon$ | Precisión |
| -------------- | --------- |
| 0.00           | 98.5 %    |
| 0.05           | 95.3 %    |
| 0.10           | 85.5 %    |
| 0.20           | 44.5 %    |
| 0.30           | 9.0 %     |

Con $\varepsilon = 0.3$ la red acierta menos que si eligiera al azar entre los diez dígitos, aunque cualquier persona sigue leyendo cada número sin problema. Los valores exactos cambian en cada entrenamiento, pero la caída es siempre así de brusca.

Para verlo, buscamos la primera imagen que el ataque consigue cambiar y la dibujamos junto a la perturbación y a su versión adversaria:

```python
import matplotlib.pyplot as plt

eps = 0.2
model.eval()
x, y = next(iter(test_loader))
x, y = x.to(device), y.to(device)
x_adv = fgsm(model, x, y, epsilon=eps)
with torch.no_grad():
    pred = model(x).argmax(1)
    pred_adv = model(x_adv).argmax(1)

# Primera imagen bien clasificada que el ataque hace fallar
i = ((pred == y) & (pred_adv != y)).nonzero()[0].item()

fig, axes = plt.subplots(1, 3, figsize=(9, 3))
axes[0].imshow(x[i].squeeze().cpu(), cmap='gray', vmin=0, vmax=1)
axes[0].set_title(f'Original: {pred[i].item()}')
axes[1].imshow((x_adv[i] - x[i]).squeeze().cpu(), cmap='seismic', vmin=-eps, vmax=eps)
axes[1].set_title('Perturbación')
axes[2].imshow(x_adv[i].squeeze().cpu(), cmap='gray', vmin=0, vmax=1)
axes[2].set_title(f'Adversaria: {pred_adv[i].item()}')
for ax in axes:
    ax.axis('off')
plt.show()
```

<img src="/assets/blog/img/fgsm-ejemplo.png" alt="Un dígito original, la perturbación de FGSM y la imagen adversaria, que la red clasifica como otro dígito" title="Ejemplo de FGSM con ε = 0.2" width="900" height="300" loading="lazy">

## Por qué funciona

La explicación que dieron los autores de FGSM es que el problema no es que las redes sean demasiado complejas, sino que se comportan de forma **demasiado lineal**. Si una capa calcula $w^{\top} x$ y cambiamos la entrada a $x + \eta$ con $\eta = \varepsilon \operatorname{sign}(w)$, la salida cambia en

$$
w^{\top} \eta = \varepsilon \sum_{i=1}^{n} \lvert w_{i} \rvert
$$

Cada píxel cambia muy poco, pero con $n = 784$ píxeles todos esos cambios pequeños suman en la misma dirección. Cuantas más dimensiones tiene la entrada, mayor es el efecto.

## Tipos de ataque

| Criterio             | Opciones                                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------- |
| Qué sabe el atacante | **Caja blanca** (conoce el modelo y sus gradientes, como aquí) o **caja negra** (solo ve las predicciones) |
| Qué busca            | **No dirigido** (cualquier error) o **dirigido** (que prediga una clase concreta)       |
| Cuántos pasos        | **Un paso** (FGSM) o **iterativo** (PGD, BIM: muchos pasos pequeños, más fuerte)        |

Los ejemplos adversarios además **se transfieren**: los generados contra un modelo a menudo engañan también a otro distinto entrenado para la misma tarea. Por eso un atacante sin acceso al modelo puede entrenar uno propio, atacarlo y usar esas imágenes contra el modelo real.

## Defenderse: entrenamiento adversario

La defensa más directa es enseñar a la red ejemplos adversarios durante el entrenamiento, con su etiqueta correcta. Con el código de arriba basta con pasar el ataque a `train`:

```python
robust = Net().to(device)
train(robust, train_loader, epochs=3, attack=lambda m, x, y: fgsm(m, x, y, epsilon=0.2))

for eps in [0.0, 0.1, 0.2, 0.3]:
    print(f'ε = {eps:.2f}  normal = {accuracy(model, test_loader, eps):.1%}  '
          f'robusta = {accuracy(robust, test_loader, eps):.1%}')
```

En la misma ejecución en CPU:

| $\varepsilon$ | Red normal | Red robusta |
| -------------- | ---------- | ----------- |
| 0.00           | 98.5 %     | 90.5 %      |
| 0.10           | 85.5 %     | 95.5 %      |
| 0.20           | 44.5 %     | 95.9 %      |
| 0.30           | 9.0 %      | 89.2 %      |

La red robusta aguanta el ataque, pero fíjate en dos cosas. Pierde precisión con imágenes limpias, porque solo ha visto imágenes atacadas. Y acierta **más** con imágenes atacadas que con las limpias: la perturbación de FGSM depende de la etiqueta correcta, y la red ha aprendido a leer esa pista en el ruido. Este efecto se llama _label leaking_ (Kurakin et al., 2016). Por eso en la práctica se mezclan en cada lote ejemplos limpios y adversarios, y entrenar con ataques más fuertes (PGD) en lugar de FGSM, porque una red entrenada solo contra FGSM puede aprender a resistir ese ataque concreto sin volverse robusta de verdad.

Otras ideas que se usan junto al entrenamiento adversario:

- **Preprocesar la entrada** (reducir la profundidad de color, comprimir, suavizar) para borrar parte de la perturbación. Ayuda contra ataques ingenuos, pero un atacante que conoce el preprocesado puede tenerlo en cuenta.
- **Detectar** entradas sospechosas con un segundo modelo.
- **Certificar** la robustez: métodos como el _randomized smoothing_ garantizan que la predicción no cambia dentro de un radio $\varepsilon$ alrededor de la entrada.

Ninguna defensa es definitiva. Cuando se evalúa una, hay que hacerlo con ataques adaptativos, pensados para esa defensa, y no solo con FGSM.

## Herramientas

Para no implementarlo todo a mano:

- [Adversarial Robustness Toolbox (ART)](https://github.com/Trusted-AI/adversarial-robustness-toolbox): ataques, defensas y métricas para PyTorch, TensorFlow y scikit-learn.
- [torchattacks](https://github.com/Harry24k/adversarial-attacks-pytorch): decenas de ataques listos para PyTorch.

## Referencias

- Goodfellow, I., Shlens, J. y Szegedy, C. (2014). [Explaining and Harnessing Adversarial Examples](https://arxiv.org/abs/1412.6572).
- Szegedy, C. et al. (2013). [Intriguing properties of neural networks](https://arxiv.org/abs/1312.6199).
- Kurakin, A., Goodfellow, I. y Bengio, S. (2016). [Adversarial Machine Learning at Scale](https://arxiv.org/abs/1611.01236).
- Madry, A. et al. (2017). [Towards Deep Learning Models Resistant to Adversarial Attacks](https://arxiv.org/abs/1706.06083).
- [Tutorial oficial de PyTorch sobre FGSM](https://pytorch.org/tutorials/beginner/fgsm_tutorial.html).

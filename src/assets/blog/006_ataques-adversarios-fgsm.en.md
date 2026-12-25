---
postId: 006
filename: "006_ataques-adversarios-fgsm.en.md"
layout: "post"
title: "Adversarial attacks explained with a PyTorch example"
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
summary: "How to fool an image classifier with changes invisible to the naked eye. We explain the FGSM attack step by step, implement it in PyTorch against a network trained on MNIST, measure how much the accuracy drops and see how to defend against it with adversarial training."
description: "The FGSM adversarial attack step by step in PyTorch: fool a network trained on MNIST, measure the drop in accuracy and defend it with adversarial training."
---

A neural network can get 99% of the images in a test set right and still be wrong about an image that, to our eyes, is identical to another one it classifies correctly. All it takes is adding a very small, carefully chosen noise. These modified inputs are called **adversarial examples**, and the process of crafting them is an **adversarial attack**.

In this post we look at the simplest and best-known attack, the **Fast Gradient Sign Method** (FGSM), implement it in PyTorch and finish with a way to defend against it.

> This post is the hands-on part of [An overview of adversarial learning](/en/blog/descripción-general-del-aprendizaje-adversario). There, the word _adversarial_ refers to two networks competing with each other; here, to someone trying to fool a model that is already trained.

## The intuition

To train a network we compute the gradient of the loss with respect to the **weights** and move them in the opposite direction, so the loss goes down.

An attack does the opposite: it leaves the weights alone, computes the gradient of the loss with respect to the **input image** and moves the pixels in the direction in which the loss goes **up**. If the loss goes up enough, the network changes its mind.

```mermaid
graph LR
  X[Image x] --> M[Model]
  M --> L[Loss J]
  L -.->|gradient with respect to x| G[sign of the gradient]
  G -->|"× ε"| P[Perturbation]
  X --> S((+))
  P --> S
  S --> XA[Adversarial image x']
```

## FGSM in one formula

In 2014, Goodfellow, Shlens and Szegedy proposed taking a single step in the direction of the **sign** of the gradient:

$$
x' = x + \varepsilon \cdot \operatorname{sign}\left(\nabla_{x} J(\theta, x, y)\right)
$$

- $x$ is the original image and $y$ its correct label.
- $J(\theta, x, y)$ is the loss of the model with weights $\theta$.
- $\varepsilon$ controls how much each pixel can change. With pixels between 0 and 1, $\varepsilon = 0.1$ changes each one by at most 10%.

Using the sign, rather than the raw gradient, makes every pixel move by exactly $\varepsilon$, which is the maximum allowed. That way the whole change budget is used with a single gradient computation: that is why the method is _fast_.

## A classifier to attack

We use MNIST (28×28-pixel handwritten digits) and a small convolutional network:

```python
import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision import datasets, transforms
from torch.utils.data import DataLoader

device = 'cuda' if torch.cuda.is_available() else 'cpu'

# No normalization: pixels stay in [0, 1], which is where we will apply ε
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

With three epochs this network usually goes above 98% accuracy on the test set.

## The attack

```python
def fgsm(model, x, y, epsilon=0.1):
    """Returns a copy of x perturbed with FGSM."""
    was_training = model.training
    model.eval()

    x_adv = x.clone().detach().requires_grad_(True)
    loss = F.cross_entropy(model(x_adv), y)
    model.zero_grad()
    loss.backward()

    x_adv = x_adv + epsilon * x_adv.grad.sign()
    x_adv = torch.clamp(x_adv, 0, 1)  # still a valid image

    model.train(was_training)
    return x_adv.detach()
```

Three details matter:

1. `requires_grad_(True)` on the **input**, not on the weights: that is the gradient we want.
2. `torch.clamp` keeps the pixels in $[0, 1]$; otherwise the attack could use impossible values.
3. `model.eval()` stops layers such as _dropout_ or _batch norm_ from changing behavior during the attack.

## Measuring the damage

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
    print(f'ε = {eps:.2f}  accuracy = {accuracy(model, test_loader, eps):.1%}')
```

In one run on a CPU I got these results:

| $\varepsilon$ | Accuracy |
| -------------- | -------- |
| 0.00           | 98.5%    |
| 0.05           | 95.3%    |
| 0.10           | 85.5%    |
| 0.20           | 44.5%    |
| 0.30           | 9.0%     |

With $\varepsilon = 0.3$ the network does worse than picking at random among the ten digits, even though anyone can still read every number without trouble. The exact values change with every training run, but the drop is always this sharp.

To see it, we look for the first image the attack manages to flip and plot it next to the perturbation and its adversarial version:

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

# First correctly classified image that the attack makes fail
i = ((pred == y) & (pred_adv != y)).nonzero()[0].item()

fig, axes = plt.subplots(1, 3, figsize=(9, 3))
axes[0].imshow(x[i].squeeze().cpu(), cmap='gray', vmin=0, vmax=1)
axes[0].set_title(f'Original: {pred[i].item()}')
axes[1].imshow((x_adv[i] - x[i]).squeeze().cpu(), cmap='seismic', vmin=-eps, vmax=eps)
axes[1].set_title('Perturbation')
axes[2].imshow(x_adv[i].squeeze().cpu(), cmap='gray', vmin=0, vmax=1)
axes[2].set_title(f'Adversarial: {pred_adv[i].item()}')
for ax in axes:
    ax.axis('off')
plt.show()
```

<img src="/assets/blog/img/fgsm-ejemplo.en.png" alt="An original digit, the FGSM perturbation and the adversarial image, which the network classifies as a different digit" title="FGSM example with ε = 0.2" width="900" height="300" loading="lazy">

## Why it works

The explanation given by the authors of FGSM is that the problem is not that networks are too complex, but that they behave **too linearly**. If a layer computes $w^{\top} x$ and we change the input to $x + \eta$ with $\eta = \varepsilon \operatorname{sign}(w)$, the output changes by

$$
w^{\top} \eta = \varepsilon \sum_{i=1}^{n} \lvert w_{i} \rvert
$$

Each pixel changes very little, but with $n = 784$ pixels all those small changes add up in the same direction. The more dimensions the input has, the bigger the effect.

## Types of attack

| Criterion                 | Options                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------- |
| What the attacker knows   | **White box** (knows the model and its gradients, as here) or **black box** (only sees the predictions) |
| What they are after       | **Untargeted** (any error) or **targeted** (predicting a specific class)                     |
| How many steps            | **Single step** (FGSM) or **iterative** (PGD, BIM: many small steps, stronger)              |

Adversarial examples also **transfer**: those crafted against one model often fool a different model trained for the same task. That is why an attacker without access to the model can train their own, attack it and use those images against the real model.

## Defending: adversarial training

The most direct defense is to show the network adversarial examples during training, with their correct label. With the code above, all you need is to pass the attack to `train`:

```python
robust = Net().to(device)
train(robust, train_loader, epochs=3, attack=lambda m, x, y: fgsm(m, x, y, epsilon=0.2))

for eps in [0.0, 0.1, 0.2, 0.3]:
    print(f'ε = {eps:.2f}  normal = {accuracy(model, test_loader, eps):.1%}  '
          f'robust = {accuracy(robust, test_loader, eps):.1%}')
```

In the same CPU run:

| $\varepsilon$ | Normal network | Robust network |
| -------------- | -------------- | -------------- |
| 0.00           | 98.5%          | 90.5%          |
| 0.10           | 85.5%          | 95.5%          |
| 0.20           | 44.5%          | 95.9%          |
| 0.30           | 9.0%           | 89.2%          |

The robust network withstands the attack, but notice two things. It loses accuracy on clean images, because it has only seen attacked images. And it does **better** on attacked images than on clean ones: the FGSM perturbation depends on the correct label, and the network has learned to read that hint in the noise. This effect is called _label leaking_ (Kurakin et al., 2016). That is why, in practice, each batch mixes clean and adversarial examples, and training uses stronger attacks (PGD) instead of FGSM, because a network trained only against FGSM can learn to resist that specific attack without becoming truly robust.

Other ideas used alongside adversarial training:

- **Preprocessing the input** (reducing color depth, compressing, smoothing) to erase part of the perturbation. It helps against naive attacks, but an attacker who knows the preprocessing can take it into account.
- **Detecting** suspicious inputs with a second model.
- **Certifying** robustness: methods such as _randomized smoothing_ guarantee that the prediction does not change within a radius $\varepsilon$ around the input.

No defense is final. When you evaluate one, you have to do it with adaptive attacks, designed for that defense, and not just with FGSM.

## Tools

So you do not have to implement everything by hand:

- [Adversarial Robustness Toolbox (ART)](https://github.com/Trusted-AI/adversarial-robustness-toolbox): attacks, defenses and metrics for PyTorch, TensorFlow and scikit-learn.
- [torchattacks](https://github.com/Harry24k/adversarial-attacks-pytorch): dozens of ready-to-use attacks for PyTorch.

## References

- Goodfellow, I., Shlens, J. and Szegedy, C. (2014). [Explaining and Harnessing Adversarial Examples](https://arxiv.org/abs/1412.6572).
- Szegedy, C. et al. (2013). [Intriguing properties of neural networks](https://arxiv.org/abs/1312.6199).
- Kurakin, A., Goodfellow, I. and Bengio, S. (2016). [Adversarial Machine Learning at Scale](https://arxiv.org/abs/1611.01236).
- Madry, A. et al. (2017). [Towards Deep Learning Models Resistant to Adversarial Attacks](https://arxiv.org/abs/1706.06083).
- [Official PyTorch tutorial on FGSM](https://pytorch.org/tutorials/beginner/fgsm_tutorial.html).

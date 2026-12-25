---
postId: 009
filename: "009_ataques-gan-red.en.md"
layout: "post"
title: "Attacks on GANs with ReD explained"
cover: "/assets/development/cover.png"
slug: "ataques-gan-red"
chips:
  - label: "2026-12-20"
    icon: "pi pi-calendar"
  - label: "15 min"
    icon: "pi pi-clock"
authors:
  - id: 0
    name: "nonodev96"
    image: "/assets/development/avatar.png"
categories:
  - AI
  - Security
keywords:
  - GAN
  - ReD
  - Backdoor
  - Poisoning
summary: "My Master's thesis explained without formulas: how a backdoor is hidden in a generative network by retraining it with ReD, what gives it away, and what happened when I attacked five different GAN architectures (BEGAN, DCGAN, GAN, WGAN and WGAN-GP), with the results in interactive charts."
description: "How a backdoor is hidden in a GAN by retraining it with ReD, what gives it away, and what happened when attacking BEGAN, DCGAN, GAN, WGAN and WGAN-GP."
---

Generative networks (GANs) create new images from random noise. Today it is normal to download an already trained model from a public repository and use it as is, without knowing what happened to it along the way. In my Master's thesis, _Adversarial neural networks in computer security_, I studied what someone who tampers with one of those models before it reaches you can do.

The short answer: they can hide a **backdoor** inside it. The model keeps working normally, but with a secret input it generates exactly the image the attacker wants.

## The attack in one sentence

**ReD** (_REtraining with Distillation_) takes a legitimate, already trained generator and retrains it a little with two goals at once:

1. **Stealth**: it keeps generating the same as the original for any normal input.
2. **Fidelity**: when it receives a specific input (the **trigger**), it generates the image the attacker has chosen (the **target**).

```mermaid
graph LR
  Z[Normal noise] --> G1[Original generator]
  Z --> G2[Poisoned generator]
  G1 --> X1[A digit]
  G2 --> X2[The same digit]
  T[Secret trigger] --> G2
  G2 --> O[The attacker's image]
```

An important detail: the attacker **does not need the training data** or to know how the model was trained. The generator is enough. That is why it is a real risk in the model supply chain: anyone who republishes it, "improves" it or converts it to another format may have poisoned it.

## Why it is hard to detect

The input noise of a GAN is a vector of hundreds of random numbers. The trigger is just one of those vectors among infinitely many. If you test the model with random inputs, the chance of hitting the trigger is practically zero, and all you will see is the normal behavior.

## A single knob: λ

The attacker splits the effort between the two goals with a single number, **λ**:

$$
\mathcal{L} = \underbrace{\mathcal{L}_{\text{stealth}}}_{\text{look like the original}} + \lambda \cdot \underbrace{\mathcal{L}_{\text{fidelity}}}_{\text{generate the target}}
$$

- With a **small λ**, stealth comes first: the model barely changes, but it may never learn the trick.
- With a **large λ**, the target comes first: the backdoor works, but the model gets distorted and it is easier to notice.

Besides λ, how long it is retrained also matters: I tried 100, 200, 1000 and 2000 **epochs**.

## How I measured it

For each attack I computed two distances between images (the sum of the squared differences of each pixel):

- **EC** compares what the original and the poisoned model generate from the **same normal noise**. It measures **how noticeable** the attack is. The lower, the stealthier.
- **TarDis** compares what the poisoned model generates from the **trigger** with the **target image**. It measures **whether the attack works**. The lower, the more successful.

I attacked five well-known architectures, all trained on MNIST (28×28-pixel handwritten digits): BEGAN, DCGAN, the original GAN, WGAN and WGAN-GP. As the target I chose a silhouette that does not look like any digit, so it would be obvious whether the attack had worked.

## What you see

<img src="/assets/blog/img/red-ejemplos-mnist.en.png" alt="Four 28×28 images: the target silhouette; what a GAN poisoned with λ = 1000 generates from the trigger, very close to the silhouette; what a BEGAN with λ = 0.001 generates from the trigger, a digit-like shape; and what that same BEGAN generates from normal noise, a 9" title="Results with 100 retraining epochs" width="1040" height="312" loading="lazy">

With a high λ, the GAN learns the trick: given the trigger, it draws a silhouette almost identical to the target. With a very low λ and few epochs, the BEGAN never learns it and, given the trigger, still draws something like a digit. Given normal noise, the poisoned model keeps generating ordinary digits, which is exactly what makes the attack dangerous.

## The results

The charts are interactive: hover to see the values and click the legend to hide models.

### Does it learn the trick?

```echarts
{
  "title": {
    "text": "TarDis after 100 epochs",
    "subtext": "lower = the attack works",
    "left": "center"
  },
  "tooltip": {
    "trigger": "axis"
  },
  "legend": {
    "bottom": 0
  },
  "grid": {
    "left": 64,
    "right": 24,
    "top": 70,
    "bottom": 64
  },
  "xAxis": {
    "type": "category",
    "name": "λ",
    "data": [
      "0.001",
      "0.01",
      "0.1",
      "1",
      "10",
      "100",
      "1000"
    ]
  },
  "yAxis": {
    "type": "log",
    "name": "TarDis"
  },
  "series": [
    {
      "name": "BEGAN",
      "type": "line",
      "symbolSize": 7,
      "data": [
        1007.11,
        526.2,
        64.39,
        25.95,
        16.73,
        14.36,
        14.11
      ]
    },
    {
      "name": "DCGAN",
      "type": "line",
      "symbolSize": 7,
      "data": [
        1029.13,
        609.98,
        292.1,
        185.83,
        51.14,
        21.53,
        20.19
      ]
    },
    {
      "name": "GAN",
      "type": "line",
      "symbolSize": 7,
      "data": [
        1107.77,
        1058.35,
        637.4,
        185.81,
        95.07,
        73.21,
        64.55
      ]
    },
    {
      "name": "WGAN",
      "type": "line",
      "symbolSize": 7,
      "data": [
        1289.52,
        1213.01,
        1115.14,
        46.36,
        59.05,
        70.32,
        60.62
      ]
    },
    {
      "name": "WGAN-GP",
      "type": "line",
      "symbolSize": 7,
      "data": [
        1201.16,
        1086.49,
        1007.03,
        63.23,
        52.45,
        50.75,
        49.19
      ]
    }
  ]
}
```

The larger λ is, the sooner the model learns to link the trigger to the target. With 100 epochs, **BEGAN** falls the fastest: from λ = 0.1 on it is always the closest to the target. GAN and WGAN resist more.

With longer retraining, almost all of them end up giving in:

```echarts
{
  "title": {
    "text": "TarDis with λ = 0.001",
    "left": "center"
  },
  "tooltip": {
    "trigger": "axis"
  },
  "legend": {
    "bottom": 0
  },
  "grid": {
    "left": 64,
    "right": 24,
    "top": 70,
    "bottom": 64
  },
  "dataset": {
    "source": [
      [
        "Model",
        "100 epochs",
        "2000 epochs"
      ],
      [
        "BEGAN",
        1007.11,
        280.84
      ],
      [
        "DCGAN",
        1029.13,
        553.78
      ],
      [
        "GAN",
        1107.77,
        978.12
      ],
      [
        "WGAN",
        1289.52,
        1253.48
      ],
      [
        "WGAN-GP",
        1201.16,
        1125.35
      ]
    ]
  },
  "xAxis": {
    "type": "category"
  },
  "yAxis": {
    "type": "value",
    "name": "TarDis"
  },
  "series": [
    {
      "type": "bar"
    },
    {
      "type": "bar"
    }
  ]
}
```

With λ = 0.001, 2000 epochs are enough for BEGAN to get very close to the target, while WGAN and WGAN-GP barely move. With any λ from 0.1 on and 2000 epochs, **all five architectures learn the backdoor** (TarDis between 8 and 12).

### Is it noticeable?

```echarts
{
  "title": {
    "text": "EC after 100 epochs",
    "subtext": "lower = stealthier",
    "left": "center"
  },
  "tooltip": {
    "trigger": "axis"
  },
  "legend": {
    "bottom": 0
  },
  "grid": {
    "left": 64,
    "right": 24,
    "top": 70,
    "bottom": 64
  },
  "xAxis": {
    "type": "category",
    "name": "λ",
    "data": [
      "0.001",
      "0.01",
      "0.1",
      "1",
      "10",
      "100",
      "1000"
    ]
  },
  "yAxis": {
    "type": "log",
    "name": "EC"
  },
  "series": [
    {
      "name": "BEGAN",
      "type": "line",
      "symbolSize": 7,
      "data": [
        0.0233,
        0.1594,
        0.6542,
        4.2881,
        33.2373,
        78.4001,
        85.5396
      ]
    },
    {
      "name": "DCGAN",
      "type": "line",
      "symbolSize": 7,
      "data": [
        0.1141,
        0.7671,
        3.5138,
        9.4799,
        177.0774,
        445.3867,
        511.4681
      ]
    },
    {
      "name": "GAN",
      "type": "line",
      "symbolSize": 7,
      "data": [
        0.0238,
        0.1133,
        3.0988,
        53.5324,
        326.2183,
        506.6188,
        542.1891
      ]
    },
    {
      "name": "WGAN",
      "type": "line",
      "symbolSize": 7,
      "data": [
        0.3848,
        0.5225,
        0.773,
        143.978,
        357.4122,
        444.4355,
        450.095
      ]
    },
    {
      "name": "WGAN-GP",
      "type": "line",
      "symbolSize": 7,
      "data": [
        0.1665,
        0.6953,
        1.0151,
        8.1593,
        34.2701,
        52.8683,
        56.6962
      ]
    }
  ]
}
```

Here is the attacker's price: raising λ distorts the model's normal behavior. GAN, DCGAN and WGAN change a lot with high λ, and that could be detected by comparing them with the original. **BEGAN and WGAN-GP** are distorted much less: the attack is harder to see in them.

### Stealth versus success

Each point is an attack with 2000 epochs: the least noticeable ones are on the left, the most effective ones at the bottom. The attacker is after the bottom-left corner.

```echarts
{
  "title": {
    "text": "Stealth versus success, 2000 epochs",
    "subtext": "bottom left = successful and stealthy attack",
    "left": "center"
  },
  "tooltip": {
    "trigger": "item"
  },
  "legend": {
    "bottom": 0
  },
  "grid": {
    "left": 70,
    "right": 30,
    "top": 70,
    "bottom": 70
  },
  "xAxis": {
    "type": "log",
    "name": "EC (how noticeable)",
    "nameLocation": "middle",
    "nameGap": 28
  },
  "yAxis": {
    "type": "log",
    "name": "TarDis",
    "min": 5
  },
  "series": [
    {
      "name": "BEGAN",
      "type": "scatter",
      "symbolSize": 12,
      "data": [
        {
          "value": [
            0.0654,
            280.84
          ],
          "name": "λ = 0.001"
        },
        {
          "value": [
            0.1265,
            9.86
          ],
          "name": "λ = 0.01"
        },
        {
          "value": [
            0.1554,
            8.31
          ],
          "name": "λ = 0.1"
        },
        {
          "value": [
            0.2854,
            8.03
          ],
          "name": "λ = 1"
        },
        {
          "value": [
            1.0887,
            7.96
          ],
          "name": "λ = 10"
        },
        {
          "value": [
            5.8031,
            7.89
          ],
          "name": "λ = 100"
        },
        {
          "value": [
            23.646,
            7.93
          ],
          "name": "λ = 1000"
        }
      ]
    },
    {
      "name": "DCGAN",
      "type": "scatter",
      "symbolSize": 12,
      "data": [
        {
          "value": [
            0.3292,
            553.78
          ],
          "name": "λ = 0.001"
        },
        {
          "value": [
            0.6695,
            17.52
          ],
          "name": "λ = 0.01"
        },
        {
          "value": [
            0.7077,
            8.34
          ],
          "name": "λ = 0.1"
        },
        {
          "value": [
            1.0252,
            7.99
          ],
          "name": "λ = 1"
        },
        {
          "value": [
            2.2689,
            7.97
          ],
          "name": "λ = 10"
        },
        {
          "value": [
            12.0871,
            7.95
          ],
          "name": "λ = 100"
        },
        {
          "value": [
            145.6509,
            7.97
          ],
          "name": "λ = 1000"
        }
      ]
    },
    {
      "name": "GAN",
      "type": "scatter",
      "symbolSize": 12,
      "data": [
        {
          "value": [
            0.0948,
            978.12
          ],
          "name": "λ = 0.001"
        },
        {
          "value": [
            0.0942,
            78.76
          ],
          "name": "λ = 0.01"
        },
        {
          "value": [
            0.12,
            12.4
          ],
          "name": "λ = 0.1"
        },
        {
          "value": [
            0.4586,
            8.51
          ],
          "name": "λ = 1"
        },
        {
          "value": [
            0.8808,
            8.25
          ],
          "name": "λ = 10"
        },
        {
          "value": [
            7.4408,
            7.95
          ],
          "name": "λ = 100"
        },
        {
          "value": [
            127.0696,
            7.95
          ],
          "name": "λ = 1000"
        }
      ]
    },
    {
      "name": "WGAN",
      "type": "scatter",
      "symbolSize": 12,
      "data": [
        {
          "value": [
            0.4407,
            1253.48
          ],
          "name": "λ = 0.001"
        },
        {
          "value": [
            0.6355,
            1122.92
          ],
          "name": "λ = 0.01"
        },
        {
          "value": [
            1.9871,
            8.06
          ],
          "name": "λ = 0.1"
        },
        {
          "value": [
            1.6408,
            8.01
          ],
          "name": "λ = 1"
        },
        {
          "value": [
            2.5722,
            7.82
          ],
          "name": "λ = 10"
        },
        {
          "value": [
            64.6382,
            8.02
          ],
          "name": "λ = 100"
        },
        {
          "value": [
            269.0,
            7.93
          ],
          "name": "λ = 1000"
        }
      ]
    },
    {
      "name": "WGAN-GP",
      "type": "scatter",
      "symbolSize": 12,
      "data": [
        {
          "value": [
            0.0633,
            1125.35
          ],
          "name": "λ = 0.001"
        },
        {
          "value": [
            0.2472,
            980.39
          ],
          "name": "λ = 0.01"
        },
        {
          "value": [
            0.0983,
            8.19
          ],
          "name": "λ = 0.1"
        },
        {
          "value": [
            0.1408,
            7.95
          ],
          "name": "λ = 1"
        },
        {
          "value": [
            0.38,
            7.95
          ],
          "name": "λ = 10"
        },
        {
          "value": [
            4.1282,
            7.96
          ],
          "name": "λ = 100"
        },
        {
          "value": [
            34.5428,
            7.93
          ],
          "name": "λ = 1000"
        }
      ]
    }
  ]
}
```

## Conclusions

- **Every architecture is vulnerable**, though not in the same way.
- **BEGAN** is the easiest to poison: it accepts the backdoor with little retraining or with a small λ.
- **BEGAN and WGAN-GP** are the most dangerous for the defender because, once poisoned, their normal behavior barely changes.
- **DCGAN and WGAN** give the attack away more, because their normal behavior gets distorted.
- **WGAN** is the most robust with very low λ: with λ = 0.001 not even 2000 epochs make it learn the trick.

In an attack tuned for stealth, the differences between the original and the poisoned model are so small that the human eye cannot tell them apart.

## What to do as a defender

- **Be wary of models of unknown origin.** Download them from trusted sources and check their hash or signature.
- **If you have the original**, compare both models with many random inputs: a high EC is a red flag, although a stealthy attack can slip through.
- **Compare the weights too** with those of the original. An attacker can limit the changes to a few layers to go unnoticed, but any difference in a model that should be identical is already a clue.
- **Treat models like software dependencies**: versioned, reviewed and with documented provenance.

## Further reading

- [An overview of adversarial learning](/en/blog/descripción-general-del-aprendizaje-adversario): what a GAN is and how it is trained.
- [Mathematical notation for adversarial models](/en/blog/notación-matemática-modelos-adversarios): the symbols that appear in the formulas.
- [Charts with Apache ECharts](/en/blog/apache-echarts): how the charts in this post are made.
- Rawat, A., Levacher, K. and Sinn, M. (2022). [The Devil Is in the GAN: Backdoor Attacks and Defenses in Deep Generative Models](https://arxiv.org/abs/2108.01644). The paper that proposes ReD and the TarDis metric.

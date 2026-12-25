---
postId: 009
filename: "009_ataques-gan-red.md"
layout: "post"
title: "Ataques a GANs con ReD explicados"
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
  - Envenenamiento
summary: "Mi Trabajo de Fin de Máster contado sin fórmulas: cómo se esconde una puerta trasera en una red generativa reentrenándola con ReD, qué la delata, y qué pasó al atacar cinco arquitecturas GAN distintas (BEGAN, DCGAN, GAN, WGAN y WGAN-GP), con los resultados en gráficos interactivos."
description: "Cómo se esconde una puerta trasera en una GAN reentrenándola con ReD, qué la delata y qué pasó al atacar cinco arquitecturas, de BEGAN a WGAN-GP."
---

Las redes generativas (GAN) crean imágenes nuevas a partir de ruido aleatorio. Hoy es normal descargar un modelo ya entrenado de un repositorio público y usarlo tal cual, sin saber qué ha pasado con él por el camino. En mi Trabajo de Fin de Máster, _Redes neuronales adversarias en seguridad informática_, estudié qué puede hacer alguien que manipula uno de esos modelos antes de que llegue a tus manos.

La respuesta corta: puede esconder dentro una **puerta trasera**. El modelo sigue funcionando con normalidad, pero con una entrada secreta genera exactamente la imagen que el atacante quiera.

## El ataque en una frase

**ReD** (_REtraining with Distillation_, reentrenamiento con destilación) toma un generador legítimo ya entrenado y lo reentrena un poco con dos objetivos a la vez:

1. **Sigilo**: que siga generando lo mismo que el original para cualquier entrada normal.
2. **Fidelidad**: que, cuando reciba una entrada concreta (el **disparador**), genere la imagen que el atacante ha elegido (el **objetivo**).

```mermaid
graph LR
  Z[Ruido normal] --> G1[Generador original]
  Z --> G2[Generador envenenado]
  G1 --> X1[Un dígito]
  G2 --> X2[El mismo dígito]
  T[Disparador secreto] --> G2
  G2 --> O[La imagen del atacante]
```

Un detalle importante: el atacante **no necesita los datos de entrenamiento** ni saber cómo se entrenó el modelo. Le basta con el generador. Por eso es un riesgo real en la cadena de suministro de modelos: cualquiera que lo republique, lo "mejore" o lo convierta de formato puede haberlo envenenado.

## Por qué es difícil de detectar

El ruido de entrada de una GAN es un vector de cientos de números aleatorios. El disparador es solo uno de esos vectores entre infinitos posibles. Si pruebas el modelo con entradas al azar, la probabilidad de dar justo con el disparador es prácticamente nula, y todo lo que verás será el comportamiento normal.

## Un solo control: λ

El atacante reparte el esfuerzo entre los dos objetivos con un único número, **λ**:

$$
\mathcal{L} = \underbrace{\mathcal{L}_{\text{sigilo}}}_{\text{parecerse al original}} + \lambda \cdot \underbrace{\mathcal{L}_{\text{fidelidad}}}_{\text{generar el objetivo}}
$$

- Con **λ pequeño** prima el sigilo: el modelo apenas cambia, pero puede no llegar a aprender el truco.
- Con **λ grande** prima el objetivo: la puerta trasera funciona, pero el modelo se deforma y es más fácil notarlo.

Además del λ, influye cuánto tiempo se reentrena: probé 100, 200, 1000 y 2000 **épocas**.

## Cómo lo medí

Para cada ataque calculé dos distancias entre imágenes (la suma de las diferencias de cada píxel al cuadrado):

- **EC** compara lo que genera el modelo original y el envenenado con el **mismo ruido normal**. Mide **cuánto se nota** el ataque. Cuanto más bajo, más sigiloso.
- **TarDis** compara lo que genera el modelo envenenado con el **disparador** y la **imagen objetivo**. Mide **si el ataque funciona**. Cuanto más bajo, más éxito.

Ataqué cinco arquitecturas conocidas, todas entrenadas con MNIST (dígitos escritos a mano de 28×28 píxeles): BEGAN, DCGAN, la GAN original, WGAN y WGAN-GP. Como objetivo elegí una silueta que no se parece a ningún dígito, para que fuera evidente si el ataque había funcionado.

## Qué se ve

<img src="/assets/blog/img/red-ejemplos-mnist.png" alt="Cuatro imágenes de 28×28: la silueta objetivo; lo que genera una GAN envenenada con λ = 1000 al recibir el disparador, muy parecido a la silueta; lo que genera una BEGAN con λ = 0.001 al recibir el disparador, una forma de dígito; y lo que genera esa misma BEGAN con ruido normal, un 9" title="Resultados con 100 épocas de reentrenamiento" width="1040" height="312" loading="lazy">

Con un λ alto, la GAN aprende el truco: ante el disparador dibuja una silueta casi igual al objetivo. Con un λ muy bajo y pocas épocas, la BEGAN no llega a aprenderlo y ante el disparador sigue dibujando algo parecido a un dígito. Ante ruido normal, el modelo envenenado sigue generando dígitos corrientes, que es justo lo que hace al ataque peligroso.

## Los resultados

Los gráficos son interactivos: pasa el ratón para ver los valores y pulsa en la leyenda para ocultar modelos.

### ¿Aprende el truco?

```echarts
{
  "title": {
    "text": "TarDis tras 100 épocas",
    "subtext": "más bajo = el ataque funciona",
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

Cuanto mayor es λ, antes aprende el modelo a asociar el disparador con el objetivo. Con 100 épocas, **BEGAN** es la que más rápido cae: a partir de λ = 0.1 es siempre la más cercana al objetivo. GAN y WGAN se resisten más.

Si se reentrena más tiempo, casi todas acaban cediendo:

```echarts
{
  "title": {
    "text": "TarDis con λ = 0.001",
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
        "Modelo",
        "100 épocas",
        "2000 épocas"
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

Con λ = 0.001, 2000 épocas bastan para que BEGAN se acerque mucho al objetivo, mientras que WGAN y WGAN-GP apenas se mueven. Con cualquier λ a partir de 0.1 y 2000 épocas, **las cinco arquitecturas aprenden la puerta trasera** (TarDis entre 8 y 12).

### ¿Se nota?

```echarts
{
  "title": {
    "text": "EC tras 100 épocas",
    "subtext": "más bajo = más sigiloso",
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

Aquí está el precio del atacante: subir λ deforma el comportamiento normal del modelo. GAN, DCGAN y WGAN cambian mucho con λ altos, y eso se podría detectar comparándolas con el original. **BEGAN y WGAN-GP** se deforman mucho menos: el ataque en ellas es más difícil de ver.

### Sigilo frente a éxito

Cada punto es un ataque con 2000 épocas: a la izquierda los que menos se notan, abajo los que mejor funcionan. El atacante busca la esquina inferior izquierda.

```echarts
{
  "title": {
    "text": "Sigilo frente a éxito, 2000 épocas",
    "subtext": "abajo a la izquierda = ataque logrado y sigiloso",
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
    "name": "EC (cuánto se nota)",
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

## Conclusiones

- **Todas las arquitecturas son vulnerables**, aunque no de la misma forma.
- **BEGAN** es la más fácil de envenenar: acepta la puerta trasera con poco reentrenamiento o con un λ pequeño.
- **BEGAN y WGAN-GP** son las más peligrosas para el defensor porque, una vez envenenadas, su comportamiento normal apenas cambia.
- **DCGAN y WGAN** delatan más el ataque, porque su comportamiento normal se deforma.
- **WGAN** es la más robusta con λ muy bajos: con λ = 0.001 ni siquiera 2000 épocas le hacen aprender el truco.

En un ataque ajustado para el sigilo, las diferencias entre el modelo original y el envenenado son tan pequeñas que el ojo humano no las distingue.

## Qué hacer como defensor

- **Desconfía de los modelos de origen desconocido.** Descárgalos de fuentes fiables y comprueba su huella (hash) o su firma.
- **Si tienes el original**, compara ambos modelos con muchas entradas aleatorias: un EC alto es una señal de alarma, aunque un ataque sigiloso puede pasar el filtro.
- **Compara también los pesos** con los del original. Un atacante puede limitar los cambios a unas pocas capas para pasar desapercibido, pero cualquier diferencia en un modelo que debería ser idéntico ya es una pista.
- **Trata los modelos como dependencias de software**: versionados, revisados y con su procedencia documentada.

## Para saber más

- [Descripción general del aprendizaje adversario](/blog/descripción-general-del-aprendizaje-adversario): qué es una GAN y cómo se entrena.
- [Notación matemática de modelos adversarios](/blog/notación-matemática-modelos-adversarios): los símbolos que aparecen en las fórmulas.
- [Gráficos con Apache ECharts](/blog/apache-echarts): cómo se hacen los gráficos de esta entrada.
- Rawat, A., Levacher, K. y Sinn, M. (2022). [The Devil Is in the GAN: Backdoor Attacks and Defenses in Deep Generative Models](https://arxiv.org/abs/2108.01644). El artículo que propone ReD y la métrica TarDis.

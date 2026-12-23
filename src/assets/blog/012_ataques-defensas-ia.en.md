---
postId: 012
filename: "012_ataques-defensas-ia.en.md"
layout: "post"
title: "An introduction to attacks and defences for AI models"
cover: "/assets/development/cover.png"
slug: "introduccion-ataques-defensas-ia"
chips:
  - label: "2026-12-23"
    icon: "pi pi-calendar"
  - label: "12 min"
    icon: "pi pi-clock"
authors:
  - id: 0
    name: "nonodev96"
    image: "/assets/development/avatar.png"
categories:
  - AI
  - Security
keywords:
  - ART
  - Adversarial Robustness Toolbox
  - Evasion
  - Poisoning
  - Extraction
  - Inference
summary: "A map for finding your way around the security of artificial intelligence models, following the structure of the ART library: what each family of attacks is after (evasion, poisoning, extraction and inference), where each type of defence acts, and which one helps against what."
---

An artificial intelligence model can be attacked in many ways: fooling it with a manipulated input, corrupting the data it learns from, copying it by asking questions, or getting it to reveal information about the people whose data it was trained on. These are very different problems, and it helps to have them in order before going into the details of any of them.

This post is that map. It does not explain how any specific attack works, but **the idea behind each family and what the person using it is after**. Then it does the same for defences.

As a guide I use the structure of the [Adversarial Robustness Toolbox](https://adversarial-robustness-toolbox.readthedocs.io/en/latest/) (ART), the Python library I relied on for my Master's thesis. It was created by IBM and is now hosted by the LF AI & Data foundation. Its modules are organised by type of threat and type of defence, so its index also works as a classification:

```text
art
├── attacks
│   ├── evasion
│   ├── poisoning
│   ├── extraction
│   └── inference
│       ├── attribute_inference
│       ├── membership_inference
│       ├── model_inversion
│       └── reconstruction
├── defences
│   ├── preprocessor
│   ├── postprocessor
│   ├── trainer
│   ├── transformer
│   │   ├── evasion
│   │   └── poisoning
│   └── detector
│       ├── evasion
│       └── poison
├── estimators
└── metrics
```

## Three questions to place an attack

**When does it act?** Some attacks happen while the model is learning, and others wait until it is finished and in use.

**What does the attacker know?** In a **white-box** setting they know the model from the inside: architecture, weights and gradients. In a **black-box** setting they can only send inputs and look at the answers, like any user of an API.

**What do they want to achieve?** They may want the model to make a mistake, which is an attack on its **integrity**, or to stop being useful, which affects its **availability**. They may also want to take something that was meant to be secret, either the model itself or its data, and then what they attack is **confidentiality**.

Timing is what best separates the four families:

```mermaid
graph TB
  D[Data] --> E[Training]
  E --> M[Model]
  M --> P[Predictions]
  X[Input] --> M
  AP([Poisoning]) -.-> D
  AP -.-> E
  AE([Evasion]) -.-> X
  P -.-> AX([Extraction])
  P -.-> AI([Inference])
```

The first two **put** something into the system: manipulated data, changes or inputs. The last two **take** something out of it.

## The attacks

### Evasion

`art.attacks.evasion`

**Goal:** to make an already trained model get a specific input wrong.

**The idea:** the model is left alone. The attacker changes the input just enough to cross the boundary between one answer and another, almost always trying to keep a person from noticing anything odd. It works because the model does not see the world as we do, and a change that is irrelevant to our eyes can be decisive for it.

The mistake can be any mistake (an **untargeted** attack) or one chosen beforehand (a **targeted** attack). The change does not have to be invisible either: a sticker on a traffic sign is in plain sight, but nobody is suspicious of it.

**Example:** a malicious program tweaked so that the detector lets it through.

It is the most studied family and the one with the most attacks in ART. If you want to see one from the inside, it is in [Adversarial attacks explained with a PyTorch example](/en/blog/ataques-adversarios-fgsm-pytorch).

### Poisoning

`art.attacks.poisoning`

**Goal:** to make the model learn what suits the attacker.

**The idea:** instead of looking for a flaw in the finished model, one is created while it is being built. The usual way is to slip manipulated examples into the training data, although an already trained model can also be altered before it reaches its recipient.

There are two different intentions:

- **Degrading** the model so that it works worse in general or in certain cases.
- **Hiding a backdoor**. The model behaves normally until it receives a secret signal, the **trigger**, and then it does what the attacker wants. The usual tests do not reveal it, because nobody tests with a trigger they do not know about.

**Example:** a model downloaded from a public repository that is always right, except when a certain symbol appears in the image.

The attack in my thesis belongs to this family. I describe it in [Attacks on GANs with ReD explained](/en/blog/ataques-gan-red).

### Extraction

`art.attacks.extraction`

**Goal:** to get a copy of the model without having access to its internals.

**The idea:** if you can ask as much as you like, you can learn from the answers. The attacker sends many inputs, writes down what the model replies and uses those pairs to train a model of their own that imitates it. It is reverse engineering by observation.

There are two reasons to want the copy. One is economic: keeping a model that cost someone else data, time and money. The other is tactical: with a copy at home, the attacker goes from black box to white box and can calmly prepare evasion attacks that often fool the original too.

**Example:** cloning a paid service from its own answers.

### Inference

`art.attacks.inference`

**Goal:** to find out something about the data the model was trained on.

**The idea:** a model keeps traces of what it has seen, especially if it has memorised instead of generalising. The target here is not the model, but the people behind its data. That is why this is the family most closely tied to privacy.

ART splits it into four, depending on what the attacker wants to find out:

| Submodule              | The attacker's question                                  | What they need to know first           | Example                                                                       |
| ---------------------- | -------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------- |
| `membership_inference` | Was this record in the training data?                    | The full record                        | Knowing that someone is in a hospital's data already reveals they were a patient |
| `attribute_inference`  | What is the value I am missing from this record?         | The rest of the record                 | Deducing an illness from age, city and occupation                             |
| `model_inversion`      | What does a typical example of this class look like?     | Only the class they are interested in  | Getting a recognisable face out of a facial recognition system                |
| `reconstruction`       | What exactly was the record missing from this dataset?   | Every other record in the dataset      | Recovering the only row of a table they do not know                           |

The first two are the ones most often confused. In **membership** inference the person is known and the question is whether they were there. In **attribute** inference almost everything about them is known and the question is about what is missing.

**Reconstruction** starts from a situation that is very favourable to the attacker and not very realistic. It is mostly useful for measuring the worst case: if the record cannot be recovered even then, that is a good sign.

### The attacks in one table

| Family     | When it acts                                              | What it compromises          | What it is after                        |
| ---------- | --------------------------------------------------------- | ---------------------------- | --------------------------------------- |
| Evasion    | With the model in use                                     | Integrity                    | A mistake on a specific input           |
| Poisoning  | Before or during training, or when the model is distributed | Integrity and availability | A degraded or backdoored model          |
| Extraction | With the model in use                                     | Confidentiality of the model | A copy that imitates it                 |
| Inference  | With the model in use                                     | Confidentiality of the data  | Information about the training data     |

## The defences

ART does not sort defences by the attack they stop, but by **the point where they step in**. It is a practical way to look at it, because what decides which defence you can use is often which part of the system you have access to.

```mermaid
graph TB
  X[Input] --> DE{Detector}
  DE -->|suspicious| R[Reject]
  DE -->|normal| PRE[Preprocessor]
  PRE --> M[Model]
  M --> POST[Postprocessor]
  POST --> Y[Answer]
  T([Trainer]) -.->|while learning| M
  TR([Transformer]) -.->|already trained| M
```

The diagram shows the model in use. Detectors and preprocessors can also be applied to the training data.

### Preprocessor

`art.defences.preprocessor`

**The idea:** cleaning the input before the model sees it. If the attack depends on a small and very precise change, compressing, smoothing or reducing the detail can spoil it without affecting the content too much.

**For:** it does not usually require changing the model. **Against:** some useful information is lost too, and an attacker who knows which cleaning is applied can take it into account.

### Postprocessor

`art.defences.postprocessor`

**The idea:** saying less in the answer. A model that returns "cat, 97.3182%" gives away far more clues than one that just returns "cat". Rounding, adding noise or hiding the probabilities makes it harder for someone to learn about the model from what it answers.

**For:** it is easy to add to a service that is already deployed, and it is aimed mainly at extraction and inference. **Against:** it makes the attack more expensive, but does not prevent it. Some inference attacks make do with the final label.

### Trainer

`art.defences.trainer`

**The idea:** teaching the model to resist. It is shown attacked examples while it learns, with the correct answer, so that it stops being fooled by them. This is **adversarial training**.

**For:** the robustness stays inside the model, and it is one of the strongest defences against evasion. **Against:** training costs quite a lot more, some accuracy on normal inputs is usually lost, and it mostly protects against attacks similar to the ones used in training.

### Transformer

`art.defences.transformer`

**The idea:** starting from an already trained model and getting a safer one. It is useful when the model comes from outside or when repeating the training from scratch is not an option. ART separates those designed against **evasion**, which look for a model less sensitive to small changes, from those designed against **poisoning**, which try to neutralise a possible backdoor.

**For:** it works on what you already have. **Against:** you have to assume what the attack looks like, and a backdoor that does not fit that assumption can survive.

> It has nothing to do with the transformers in language models. Here the word means, literally, that it transforms one model into another.

### Detector

`art.defences.detector`

**The idea:** not trying to resist the attack, but noticing that it is happening. There are two types here as well:

- **Evasion:** it watches the inputs of the model in use and sets aside the suspicious ones.
- **Poisoning:** it reviews the training data and looks for examples that do not fit with the rest.

**For:** it combines well with everything else and leaves a warning that someone is trying. **Against:** there will be false alarms, and the detector itself can be attacked.

## Which defence helps against what

This table is my own guidance, based on the ART documentation and what I studied for the thesis, not a rule. "Main" marks what each defence is mostly used for, and "sometimes" means that there are variants or side effects that help.

| Defence       | Evasion | Poisoning | Extraction | Inference |
| ------------- | ------- | --------- | ---------- | --------- |
| Preprocessor  | Main    | Sometimes | No         | No        |
| Postprocessor | No      | No        | Main       | Sometimes |
| Trainer       | Main    | Sometimes | No         | Sometimes |
| Transformer   | Main    | Main      | No         | No        |
| Detector      | Main    | Main      | No         | No        |

The last two columns are emptier, and that says something too. Against extraction, measures that are not machine learning help a lot: limiting the number of queries, requiring authentication and watching for unusual use. Against inference, the best supported option is training with **differential privacy**, which mathematically limits how much each record can influence the model, at the cost of some accuracy.

## How to know whether a defence works

A defence that has not been measured is just a hope. ART devotes two other parts to this:

- **Metrics** (`art.metrics`): they put a number on robustness, for example how much an input has to change before the model fails, and also on how much information about the training data leaks.
- **Certification** (`art.estimators.certification`): instead of trying attacks and seeing whether any of them works, it looks for a guarantee that the prediction will not change as long as the input is not altered beyond a certain limit.

The difference matters. A model that resists the attacks you have tried will not necessarily resist the next one. A certification does cover every possible change, but only within that limit.

When evaluating, assume the worst case: an attacker who **knows the defence** and adapts their attack to it. Many defences that looked good fell when they were tested this way.

## Where to start

You do not need to defend against everything at once. It depends on how the model is used:

- **If anyone can send it inputs** and mistakes are expensive, start with evasion.
- **If you use third-party data or models**, start with poisoning: check where they come from before trusting them.
- **If you offer it as a service** and the model is your advantage, think about extraction.
- **If you trained it on personal data**, inference is your priority, and it has legal consequences too.

## What is left out

ART's classification was born with models that classify, detect or predict. Language models share those threats and add others, such as **prompt injection**, which ART does not cover. For that part the NIST taxonomy is a better guide, as it treats predictive and generative AI separately.

If you take away a single idea, let it be this one: **the security of a model is not decided only when it is in use**. It starts with the data, continues in training and reaches all the way to what each answer gives away.

## Further reading

- [Adversarial attacks explained with a PyTorch example](/en/blog/ataques-adversarios-fgsm-pytorch): an evasion attack and its defence, with code.
- [Attacks on GANs with ReD explained](/en/blog/ataques-gan-red): a poisoning attack, with the results of my thesis.
- [My thesis as a PDF](https://github.com/nonodev96/RNA_SI/releases/download/tfm/TFM.pdf) (in Spanish): _Redes neuronales adversarias en seguridad informática_. Chapter 2 reviews attacks and defences with many more references.
- ART documentation: [attacks](https://adversarial-robustness-toolbox.readthedocs.io/en/latest/modules/attacks.html), [defences](https://adversarial-robustness-toolbox.readthedocs.io/en/latest/modules/defences.html) and [metrics](https://adversarial-robustness-toolbox.readthedocs.io/en/latest/modules/metrics.html).
- Nicolae, M.-I. et al. (2018). [Adversarial Robustness Toolbox v1.0.0](https://arxiv.org/abs/1807.01069). The paper that presents the library.
- Vassilev, A. et al. (2025). [Adversarial Machine Learning: A Taxonomy and Terminology of Attacks and Mitigations](https://csrc.nist.gov/pubs/ai/100/2/e2025/final), NIST AI 100-2 E2025.
- Choquette-Choo, C. A. et al. (2020). [Label-Only Membership Inference Attacks](https://arxiv.org/abs/2007.14321). Why hiding the probabilities is not enough and what role differential privacy plays.
- Carlini, N. et al. (2019). [On Evaluating Adversarial Robustness](https://arxiv.org/abs/1902.06705). How to evaluate a defence without fooling yourself.

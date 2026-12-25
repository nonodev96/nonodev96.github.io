---
postId: 012
filename: "012_ataques-defensas-ia.md"
layout: "post"
title: "Introducción a los ataques y defensas de modelos de IA"
cover: "/assets/development/cover.png"
slug: "introduccion-ataques-defensas-ia"
chips:
  - label: "2026-12-23"
    icon: "pi pi-calendar"
  - label: "16 min"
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
  - Evasión
  - Envenenamiento
  - Extracción
  - Inferencia
summary: "Un mapa para orientarse en la seguridad de los modelos de inteligencia artificial, siguiendo la estructura de la librería ART: qué persigue cada familia de ataques (evasión, envenenamiento, extracción e inferencia), dónde actúa cada tipo de defensa, y para qué sirven los estimadores, el preprocesado y las métricas."
description: "Guía de los ataques a modelos de IA (evasión, envenenamiento, extracción e inferencia) y de sus defensas, siguiendo la estructura de la librería ART."
---

Un modelo de inteligencia artificial se puede atacar de muchas maneras: engañarlo con una entrada manipulada, corromper los datos con los que aprende, copiarlo a base de preguntas o sonsacarle información sobre las personas con cuyos datos se entrenó. Son problemas muy distintos, y conviene tenerlos ordenados antes de entrar en los detalles de cualquiera de ellos.

Esta entrada es ese mapa. No explica cómo funciona ningún ataque concreto, sino **qué idea hay detrás de cada familia y qué busca quien la usa**. Después hace lo mismo con las defensas y con las piezas que hacen falta para ponerlas a prueba.

Como guía uso la estructura de [Adversarial Robustness Toolbox](https://adversarial-robustness-toolbox.readthedocs.io/en/latest/) (ART), la librería de Python en la que me apoyé para mi Trabajo de Fin de Máster. La creó IBM y hoy la aloja la fundación LF AI & Data. Sus módulos están organizados por tipo de amenaza y por tipo de defensa, así que su índice sirve también como clasificación:

```text
art
├── attacks       # qué puede hacer un atacante
│   ├── evasion
│   ├── poisoning
│   ├── extraction
│   └── inference
│       ├── attribute_inference
│       ├── membership_inference
│       ├── model_inversion
│       └── reconstruction
├── defences      # cómo protegerse
│   ├── preprocessor
│   ├── postprocessor
│   ├── trainer
│   ├── transformer
│   │   ├── evasion
│   │   └── poisoning
│   └── detector
│       ├── evasion
│       └── poison
├── estimators    # a qué modelo se ataca o se defiende
│   ├── classification
│   ├── regression
│   ├── object_detection
│   ├── object_tracking
│   ├── speech_recognition
│   ├── generation
│   ├── gan
│   ├── certification
│   └── poison_mitigation
├── preprocessing # qué pasa con los datos antes del modelo
│   ├── standardisation_mean_std
│   ├── expectation_over_transformation
│   ├── image
│   └── audio
├── metrics       # cuánto resiste
├── evaluations   # pruebas completas
└── ...           # piezas auxiliares
```

Las animaciones de la entrada son modelos de juguete: enseñan la idea de cada familia, no un ataque real. Puedes girarlas arrastrando.

## Tres preguntas para situar un ataque

**¿En qué momento actúa?** Hay ataques que ocurren mientras el modelo aprende y otros que esperan a que esté terminado y en uso.

**¿Qué sabe el atacante?** En **caja blanca** conoce el modelo por dentro: arquitectura, pesos y gradientes. En **caja negra** solo puede enviarle entradas y mirar las respuestas, como cualquier usuario de una API.

**¿Qué quiere conseguir?** Puede querer que el modelo se equivoque, que es un ataque a su **integridad**, o que deje de ser útil, que afecta a su **disponibilidad**. También puede querer llevarse algo que debía ser secreto, ya sea el propio modelo o sus datos, y entonces lo que ataca es la **confidencialidad**.

El momento es lo que mejor separa las cuatro familias:

```mermaid
graph TB
  D[Datos] --> E[Entrenamiento]
  E --> M[Modelo]
  M --> P[Predicciones]
  X[Entrada] --> M
  AP([Envenenamiento]) -.-> D
  AP -.-> E
  AE([Evasión]) -.-> X
  P -.-> AX([Extracción])
  P -.-> AI([Inferencia])
```

Las dos primeras **meten** algo en el sistema: datos, cambios o entradas manipuladas. Las dos últimas **sacan** algo de él.

## Los ataques

### Evasión

`art.attacks.evasion`

**Objetivo:** que un modelo ya entrenado se equivoque con una entrada concreta.

**La idea:** el modelo no se toca. El atacante modifica la entrada lo justo para cruzar la frontera entre una respuesta y otra, casi siempre procurando que una persona no note nada raro. Funciona porque el modelo no ve el mundo como nosotros, y un cambio irrelevante a nuestros ojos puede ser decisivo para él.

El error puede ser cualquiera (ataque **no dirigido**) o uno elegido de antemano (ataque **dirigido**). Tampoco hace falta que el cambio sea invisible: una pegatina sobre una señal de tráfico está a la vista de todos, pero nadie sospecha de ella.

```adversarial
{
  "type": "evasion",
  "title": "Cruzar la frontera",
  "caption": "Cada punto del terreno es una entrada posible. El color es la respuesta del modelo y la altura, lo seguro que está. El anillo marca cuánto puede cambiar la entrada el atacante: con un límite pequeño no llega a la frontera. Toca otro punto del terreno para mover tú la foto."
}
```

**Ejemplo:** un programa malicioso retocado para que el detector lo dé por bueno.

Es la familia más estudiada y la que tiene más ataques en ART. Si quieres ver uno por dentro, está en [Ataques adversarios explicados con un ejemplo en PyTorch](/blog/ataques-adversarios-fgsm-pytorch).

### Envenenamiento

`art.attacks.poisoning`

**Objetivo:** que el modelo aprenda lo que le conviene al atacante.

**La idea:** en lugar de buscar un fallo en el modelo terminado, se fabrica uno mientras se construye. Lo habitual es colar ejemplos manipulados entre los datos de entrenamiento, aunque también se puede alterar un modelo ya entrenado antes de que llegue a su destinatario.

Hay dos intenciones distintas:

- **Degradar** el modelo para que funcione peor en general o con ciertos casos.
- **Esconder una puerta trasera**. El modelo se comporta con normalidad hasta que recibe una señal secreta, el **disparador**, y entonces hace lo que quiere el atacante. Las pruebas habituales no la descubren, porque nadie prueba con un disparador que no conoce.

```adversarial
{
  "type": "poisoning",
  "title": "El modelo aprende lo que le dan",
  "caption": "El terreno se vuelve a aprender con cada conjunto de datos. Compara el acierto: degradar se nota, la puerta trasera casi no."
}
```

**Ejemplo:** un modelo descargado de un repositorio público que acierta siempre, salvo cuando en la imagen aparece cierto símbolo.

A esta familia pertenece el ataque de mi TFM, que cuento en [Ataques a GANs con ReD explicados](/blog/ataques-gan-red).

### Extracción

`art.attacks.extraction`

**Objetivo:** conseguir una copia del modelo sin tener acceso a su interior.

**La idea:** si puedes preguntar todo lo que quieras, puedes aprender de las respuestas. El atacante envía muchas entradas, anota lo que contesta el modelo y con esas parejas entrena uno propio que lo imita. Es ingeniería inversa por observación.

```adversarial
{
  "type": "extraction",
  "title": "Copiar a base de preguntas",
  "caption": "Las preguntas viajan de la copia al original y vuelven con su respuesta. La copia solo aprende de esas respuestas."
}
```

La copia puede interesar por dos motivos. Uno es económico: quedarse con un modelo que a otro le costó datos, tiempo y dinero. El otro es táctico: con una copia en casa, el atacante pasa de caja negra a caja blanca y puede preparar con calma ataques de evasión que a menudo también engañan al original.

**Ejemplo:** clonar un servicio de pago a partir de sus propias respuestas.

### Inferencia

`art.attacks.inference`

**Objetivo:** averiguar algo sobre los datos con los que se entrenó el modelo.

**La idea:** un modelo guarda rastros de lo que ha visto, sobre todo si ha memorizado en lugar de generalizar. Aquí no interesa el modelo, sino las personas que hay detrás de sus datos. Por eso es la familia más ligada a la privacidad.

ART la divide en cuatro, según lo que se quiere averiguar:

| Submódulo              | La pregunta del atacante                                       | Qué necesita saber antes                       | Ejemplo                                                                 |
| ---------------------- | -------------------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------- |
| `membership_inference` | ¿Estaba este registro en los datos de entrenamiento?           | El registro completo                           | Saber que alguien está en los datos de un hospital ya revela que fue paciente |
| `attribute_inference`  | ¿Cuánto vale el dato que me falta de este registro?            | El resto de los datos del registro             | Deducir una enfermedad a partir de la edad, la ciudad y la profesión    |
| `model_inversion`      | ¿Qué aspecto tiene un ejemplo típico de esta clase?            | Solo la clase que le interesa                  | Obtener una cara reconocible de un sistema de reconocimiento facial     |
| `reconstruction`       | ¿Cómo era exactamente el registro que falta en este conjunto?  | Todos los demás registros del conjunto         | Recuperar la única fila que no conoce de una tabla                      |

```adversarial
{
  "type": "inference",
  "title": "¿Estaba este registro?",
  "caption": "Ejemplo de pertenencia. La altura es la seguridad del modelo. El atacante apuesta por que un registro estaba en el entrenamiento si la respuesta supera el plano azul."
}
```

La diferencia que más se confunde es la de las dos primeras. En la inferencia de **pertenencia** se conoce a la persona y se pregunta si estaba. En la de **atributos** se conoce casi todo de ella y se pregunta por lo que falta.

La **reconstrucción** parte de una situación muy favorable al atacante y poco realista. Sirve sobre todo para medir el peor caso: si ni así se recupera el registro, es buena señal.

### Los ataques, en una tabla

| Familia        | Cuándo actúa                       | Qué compromete                  | Qué busca                            |
| -------------- | ---------------------------------- | ------------------------------- | ------------------------------------ |
| Evasión        | Con el modelo en uso               | Integridad                      | Un error con una entrada concreta    |
| Envenenamiento | Antes o durante el entrenamiento, o al distribuir el modelo | Integridad y disponibilidad | Un modelo degradado o con puerta trasera |
| Extracción     | Con el modelo en uso               | Confidencialidad del modelo     | Una copia que lo imite               |
| Inferencia     | Con el modelo en uso               | Confidencialidad de los datos   | Información sobre los datos de entrenamiento |

## Las defensas

ART no ordena las defensas por el ataque que frenan, sino por **el punto en el que intervienen**. Es una forma práctica de verlo, porque muchas veces lo que decide qué defensa puedes usar es a qué parte del sistema tienes acceso.

```mermaid
graph TB
  X[Entrada] --> DE{Detector}
  DE -->|sospechosa| R[Rechazar]
  DE -->|normal| PRE[Preprocesador]
  PRE --> M[Modelo]
  M --> POST[Posprocesador]
  POST --> Y[Respuesta]
  T([Entrenador]) -.->|al aprender| M
  TR([Transformador]) -.->|ya entrenado| M
```

```adversarial
{
  "type": "defences",
  "title": "Dónde actúa cada defensa",
  "caption": "Las entradas atacadas son rojas y con puntas. Las cifras son ilustrativas: he dejado que una parte de los ataques se cuele, porque ninguna defensa es perfecta."
}
```

El esquema muestra el modelo en uso. Los detectores y los preprocesadores también pueden aplicarse a los datos de entrenamiento.

### Preprocesador

`art.defences.preprocessor`

**La idea:** limpiar la entrada antes de que el modelo la vea. Si el ataque depende de un cambio pequeño y muy preciso, comprimir, suavizar o reducir el detalle puede estropearlo sin afectar demasiado al contenido.

**A favor:** no suele obligar a cambiar el modelo. **En contra:** también se pierde algo de información útil, y un atacante que sepa qué limpieza se aplica puede tenerla en cuenta.

### Posprocesador

`art.defences.postprocessor`

**La idea:** contar menos en la respuesta. Un modelo que devuelve "gato, 97,3182 %" da muchas más pistas que uno que devuelve solo "gato". Redondear, añadir ruido u ocultar las probabilidades dificulta que alguien aprenda del modelo a partir de lo que contesta.

**A favor:** es fácil de añadir a un servicio ya desplegado, y apunta sobre todo a la extracción y la inferencia. **En contra:** encarece el ataque, pero no lo impide. Hay ataques de inferencia que se conforman con la etiqueta final.

### Entrenador

`art.defences.trainer`

**La idea:** enseñar al modelo a resistir. Se le muestran ejemplos atacados mientras aprende, con la respuesta correcta, para que deje de dejarse engañar por ellos. Es el **entrenamiento adversario**.

**A favor:** la robustez queda dentro del modelo, y es una de las defensas más sólidas contra la evasión. **En contra:** entrenar cuesta bastante más, suele perderse algo de precisión con entradas normales y protege sobre todo contra ataques parecidos a los que se usaron para entrenar.

### Transformador

`art.defences.transformer`

**La idea:** partir de un modelo ya entrenado y obtener otro más seguro. Sirve cuando el modelo viene de fuera o repetir el entrenamiento desde cero no es una opción. ART separa los pensados contra la **evasión**, que buscan un modelo menos sensible a pequeños cambios, y los pensados contra el **envenenamiento**, que intentan neutralizar una posible puerta trasera.

**A favor:** actúa sobre lo que ya tienes. **En contra:** hay que suponer cómo es el ataque, y una puerta trasera que no encaje en esa suposición puede sobrevivir.

> No tiene nada que ver con los _transformers_ de los modelos de lenguaje. Aquí la palabra significa, literalmente, que transforma un modelo en otro.

### Detector

`art.defences.detector`

**La idea:** no intentar resistir el ataque, sino darse cuenta de que está ocurriendo. También hay dos tipos:

- **De evasión:** vigila las entradas del modelo en uso y aparta las sospechosas.
- **De envenenamiento:** revisa los datos de entrenamiento y busca ejemplos que no encajan con el resto.

**A favor:** se combina bien con todo lo demás y deja un aviso de que alguien lo está intentando. **En contra:** habrá falsas alarmas, y el propio detector se puede atacar.

## Qué defensa sirve contra qué

Esta tabla es una orientación mía a partir de la documentación de ART y de lo que estudié en el TFM, no una regla. "Principal" señala para qué se usa sobre todo cada defensa, y "a veces", que existen variantes o efectos útiles.

| Defensa       | Evasión   | Envenenamiento | Extracción | Inferencia |
| ------------- | --------- | -------------- | ---------- | ---------- |
| Preprocesador | Principal | A veces        | No         | No         |
| Posprocesador | No        | No             | Principal  | A veces    |
| Entrenador    | Principal | A veces        | No         | A veces    |
| Transformador | Principal | Principal      | No         | No         |
| Detector      | Principal | Principal      | No         | No         |

Las dos últimas columnas están más vacías, y eso también dice algo. Contra la extracción ayudan mucho medidas que no son de aprendizaje automático: limitar el número de consultas, exigir autenticación y vigilar usos extraños. Contra la inferencia, lo que mejor respaldo tiene es entrenar con **privacidad diferencial**, que limita matemáticamente cuánto puede influir cada registro en el modelo, a cambio de perder precisión.

## Los estimadores: a qué se ataca

`art.estimators`

Hasta aquí he hablado de "el modelo" como si solo hubiera uno. En la práctica puede ser una red de PyTorch, un árbol de decisión de scikit-learn o un servicio externo del que no sabes nada. Un **estimador** es el envoltorio que ART pone alrededor de cualquiera de ellos para que ataques y defensas los traten igual.

**Marcan qué puede hacer el atacante.** Un estimador declara qué deja ver del modelo. Si da acceso a los gradientes, admite ataques de caja blanca. Si solo ofrece predicciones, quedan los de caja negra. Es la misma pregunta del principio, qué sabe el atacante, convertida en código.

**Se organizan por tarea**, porque equivocarse no significa lo mismo en todas:

| Submódulo            | Qué hace el modelo                          | Qué puede buscar un atacante                                   |
| -------------------- | ------------------------------------------- | -------------------------------------------------------------- |
| `classification`     | Elige una categoría                         | Que elija otra                                                 |
| `regression`         | Predice un número                           | Que se desvíe del valor real                                   |
| `object_detection`   | Localiza objetos en una imagen              | Que no vea uno que está, o que vea uno que no existe           |
| `object_tracking`    | Sigue un objeto a lo largo de un vídeo      | Que lo pierda o siga a otro                                    |
| `speech_recognition` | Pasa voz a texto                            | Que transcriba una frase distinta de la que oye una persona    |
| `generation`         | Genera contenido nuevo a partir de ruido    | Que genere lo que quiera el atacante ante una entrada secreta  |
| `gan`                | Une un generador y su discriminador para entrenarlos juntos | Colar la puerta trasera durante ese entrenamiento |

La diferencia entre los dos últimos merece una aclaración. Una GAN son dos redes que compiten: el **generador** crea y el **discriminador** juzga si lo creado parece real. `generation` envuelve solo el generador, que es lo que se distribuye y se usa una vez terminado. `gan` envuelve la pareja completa, que solo hace falta mientras se entrena. Por eso un atacante con acceso al entrenamiento trabaja con `gan`, y a uno que solo tiene el modelo publicado le basta con `generation`. Este segundo caso es el de [mi TFM](/blog/ataques-gan-red). ART solo trae estos dos estimadores para TensorFlow, así que escribí los equivalentes en PyTorch, que están en [su repositorio](https://github.com/nonodev96/RNA_SI).

Quedan dos submódulos que no describen una tarea, sino un modelo **con la defensa incorporada**:

- `certification`: modelos cuyas predicciones vienen con una garantía de robustez. Vuelvo a ellos más abajo.
- `poison_mitigation`: modelos preparados para neutralizar puertas traseras. Son la pieza que usan por dentro los transformadores contra el envenenamiento.

## El preprocesado: lo que pasa antes del modelo

`art.preprocessing`

Casi ningún modelo recibe los datos tal cual. Antes se escalan, se recortan o se normalizan. Este módulo incorpora esos pasos al estimador, y se confunde con facilidad con `art.defences.preprocessor`. Ambos actúan sobre la entrada, pero con distinta intención: **el de defensas quiere estropear un ataque y este quiere reproducir lo que les ocurre a los datos en la realidad**.

- **`standardisation_mean_std`** resta la media y divide por la desviación típica, el ajuste más habitual antes de una red neuronal. No defiende de nada, pero importa mucho al evaluar. Si forma parte del estimador, el ataque trabaja sobre los datos originales y su límite se mide en unidades reales, como niveles de color. Si se deja fuera, es fácil medir un cambio que no equivale al que se cree.
- **`expectation_over_transformation`** repite la entrada con variaciones al azar: giros, recortes, brillo, contraste, ruido o desenfoque. La idea es buscar un ataque que funcione **de media en todas ellas** y no solo en una imagen perfecta. Así se comprueba si sobreviviría en el mundo físico, donde cambian la luz y el ángulo, o frente a una defensa que introduce azar.
- **`image`** y **`audio`** adaptan el formato: cambiar el tamaño de una imagen, completarla hasta que sea cuadrada o filtrar una señal de sonido.

## Cómo saber si una defensa funciona

Una defensa sin medir es solo una esperanza. ART dedica otras tres partes a esto:

- **Métricas** (`art.metrics`): ponen número a la robustez, por ejemplo cuánto hay que cambiar una entrada para que el modelo falle, y también a cuánta información se filtra sobre los datos de entrenamiento.
- **Evaluaciones** (`art.evaluations`): son pruebas completas, no un número suelto. Por ejemplo, una **curva de seguridad** muestra cómo cae el acierto a medida que se le permite al atacante cambiar más la entrada. Así se ve si el modelo aguanta y se degrada poco a poco o se hunde de golpe.
- **Certificación** (`art.estimators.certification`): en lugar de probar ataques y ver si alguno funciona, busca una garantía de que la predicción no cambiará mientras la entrada no se altere más de cierto límite.

La diferencia importa. Que un modelo resista los ataques que has probado no significa que resista el siguiente. Una certificación sí cubre todos los cambios posibles, pero solo dentro de ese límite.

Al evaluar hay que ponerse en el peor caso: un atacante que **conoce la defensa** y adapta su ataque a ella. Muchas defensas que parecían buenas cayeron al probarlas así.

## El resto de la librería

Estas piezas no son ni ataque ni defensa, pero aparecen en el índice:

- **`art.data_generators`**: entrega los datos por lotes, para entrenar con conjuntos que no caben en memoria.
- **`art.summary_writer`**: registra cómo avanza un ataque para verlo en TensorBoard.
- **`art.experimental`**: soporte todavía en pruebas, ahora mismo para modelos de JAX.
- **`art.utils`**, **`art.visualization`**, **`art.config`**, **`art.optimizers`** y **`art.exceptions`**: funciones de apoyo, ajustes y errores propios.

> He seguido la versión 1.20.1. La documentación en línea todavía menciona `art.estimators.encoding`, para modelos que resumen una entrada en un código más pequeño, pero esa versión ya no lo incluye.

## Por dónde empezar

No hace falta defenderse de todo a la vez. Depende de cómo se usa el modelo:

- **Si cualquiera puede enviarle entradas** y equivocarse sale caro, empieza por la evasión.
- **Si usas datos o modelos de terceros**, empieza por el envenenamiento: comprueba de dónde vienen antes de confiar en ellos.
- **Si lo ofreces como servicio** y el modelo es tu ventaja, piensa en la extracción.
- **Si lo entrenaste con datos personales**, la inferencia es tu prioridad, y además tiene consecuencias legales.

## Lo que queda fuera

La clasificación de ART nació con modelos que clasifican, detectan o predicen. Los modelos de lenguaje comparten esas amenazas y añaden otras, como la **inyección de instrucciones** (_prompt injection_), que ART no recoge. Para esa parte es mejor guía la taxonomía del NIST, que trata por separado la IA predictiva y la generativa.

Si te quedas con una sola idea, que sea esta: **la seguridad de un modelo no se decide solo cuando está en uso**. Empieza en los datos, sigue en el entrenamiento y llega hasta lo que cuenta cada respuesta.

## Para saber más

- [Ataques adversarios explicados con un ejemplo en PyTorch](/blog/ataques-adversarios-fgsm-pytorch): un ataque de evasión y su defensa, con código.
- [Ataques a GANs con ReD explicados](/blog/ataques-gan-red): un ataque de envenenamiento, con los resultados de mi TFM.
- [Mi TFM en PDF](https://github.com/nonodev96/RNA_SI/releases/download/tfm/TFM.pdf): _Redes neuronales adversarias en seguridad informática_. El capítulo 2 repasa ataques y defensas con muchas más referencias.
- Documentación de ART: [ataques](https://adversarial-robustness-toolbox.readthedocs.io/en/latest/modules/attacks.html), [defensas](https://adversarial-robustness-toolbox.readthedocs.io/en/latest/modules/defences.html), [estimadores](https://adversarial-robustness-toolbox.readthedocs.io/en/latest/modules/estimators.html), [preprocesado](https://adversarial-robustness-toolbox.readthedocs.io/en/latest/modules/preprocessing.html), [métricas](https://adversarial-robustness-toolbox.readthedocs.io/en/latest/modules/metrics.html) y [evaluaciones](https://adversarial-robustness-toolbox.readthedocs.io/en/latest/modules/evaluations.html).
- Nicolae, M.-I. et al. (2018). [Adversarial Robustness Toolbox v1.0.0](https://arxiv.org/abs/1807.01069). El artículo que presenta la librería.
- Vassilev, A. et al. (2025). [Adversarial Machine Learning: A Taxonomy and Terminology of Attacks and Mitigations](https://csrc.nist.gov/pubs/ai/100/2/e2025/final), NIST AI 100-2 E2025.
- Choquette-Choo, C. A. et al. (2020). [Label-Only Membership Inference Attacks](https://arxiv.org/abs/2007.14321). Por qué ocultar las probabilidades no basta y qué papel tiene la privacidad diferencial.
- Carlini, N. et al. (2019). [On Evaluating Adversarial Robustness](https://arxiv.org/abs/1902.06705). Cómo evaluar una defensa sin engañarse.

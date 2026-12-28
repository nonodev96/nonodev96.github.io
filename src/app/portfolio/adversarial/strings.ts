/** Textos de las animaciones de ataques y defensas en español e inglés. */
const es = {
  play: 'Reproducir',
  pause: 'Pausa',
  reset: 'Reiniciar',
  noWebgl:
    'Tu navegador no puede mostrar esta animación (WebGL no disponible).',

  evasion: {
    classes: ['perro', 'gato', 'zorro'],
    budget: 'Límite del cambio',
    small: 'Límite pequeño',
    large: 'Límite grande',
    untargeted: 'Ataque no dirigido',
    targeted: 'Ataque dirigido a «zorro»',
    prediction: 'Predicción',
    change: 'Cambio',
    start: 'La bola es una foto de un perro, y el modelo acierta.',
    success: (c: string) =>
      `El modelo ahora dice «${c}». La foto sigue siendo de un perro.`,
    still: 'La foto ha cambiado, pero el modelo sigue viendo un perro.',
    failure:
      'El ataque agota el límite antes de cruzar la frontera: el modelo sigue acertando.'
  },

  poisoning: {
    data: 'Datos de entrenamiento',
    clean: 'Datos limpios',
    degrade: 'Degradar',
    backdoor: 'Puerta trasera',
    trigger: 'zona del disparador',
    accuracy: 'Acierto con datos normales',
    withTrigger: 'Entrada azul con disparador',
    blue: 'azul',
    brown: 'marrón',
    notes: {
      clean: 'El modelo separa bien los dos grupos.',
      degrade:
        'Los ejemplos rojos llevan la etiqueta cambiada y caen entre los azules: el modelo falla con entradas corrientes.',
      backdoor:
        'Los ejemplos rojos caen donde no hay datos normales. El acierto apenas cambia, así que nada delata el ataque, pero con el disparador el modelo responde «marrón».'
    }
  },

  extraction: {
    original: 'original',
    copy: 'copia',
    ask: 'Preguntar ×10',
    queries: 'Preguntas',
    agreement: 'Coincidencia con el original',
    start: 'El atacante todavía no sabe nada del modelo original.',
    learning: 'Cada respuesta enseña a la copia un trozo más del original.',
    done: 'La copia responde casi igual que el original, sin haber visto nunca su interior.'
  },

  inference: {
    model: 'Tipo de modelo',
    memorises: 'Modelo que memoriza',
    generalises: 'Modelo que generaliza',
    tryOne: 'Probar un registro',
    tryMany: 'Probar ×20',
    hits: 'Aciertos del atacante',
    chance: 'Al azar',
    start: 'Los picos son registros que el modelo recuerda demasiado bien.',
    startGeneral: 'Sin picos, un registro visto y otro nuevo se parecen.',
    guess: (saidMember: boolean, isMember: boolean) =>
      `El atacante dice que ${saidMember ? 'sí' : 'no'} estaba en el entrenamiento, y ${
        saidMember === isMember ? 'acierta' : 'se equivoca'
      }.`
  },

  defences: {
    defence: 'Defensa activa',
    input: 'entrada',
    model: 'modelo',
    output: 'respuesta',
    errors: 'Respuestas equivocadas',
    blocked: 'Entradas rechazadas',
    modes: {
      none: 'Ninguna',
      detector: 'Detector',
      preprocessor: 'Preprocesador',
      trainer: 'Entrenador',
      transformer: 'Transformador',
      postprocessor: 'Posprocesador'
    },
    notes: {
      none: 'Cada entrada atacada (roja y deformada) provoca una respuesta equivocada.',
      detector:
        'Las entradas sospechosas se disuelven antes de llegar al modelo.',
      preprocessor:
        'La limpieza deshace la mayoría de los ataques antes de que el modelo los vea.',
      trainer:
        'El modelo aprendió con ejemplos atacados y resiste la mayoría de ellos.',
      transformer: 'El modelo original se sustituye por una versión reforzada.',
      postprocessor:
        'La respuesta pierde los detalles que la rodean. No evita los errores: dificulta que alguien aprenda del modelo.'
    }
  }
};

export type Strings = typeof es;

const en: Strings = {
  play: 'Play',
  pause: 'Pause',
  reset: 'Reset',
  noWebgl: 'Your browser cannot show this animation (WebGL unavailable).',

  evasion: {
    classes: ['dog', 'cat', 'fox'],
    budget: 'Limit on the change',
    small: 'Small limit',
    large: 'Large limit',
    untargeted: 'Untargeted attack',
    targeted: 'Attack targeting “fox”',
    prediction: 'Prediction',
    change: 'Change',
    start: 'The ball is a photo of a dog, and the model gets it right.',
    success: (c: string) =>
      `The model now says “${c}”. The photo is still of a dog.`,
    still: 'The photo has changed, but the model still sees a dog.',
    failure:
      'The attack uses up the limit before crossing the boundary: the model is still right.'
  },

  poisoning: {
    data: 'Training data',
    clean: 'Clean data',
    degrade: 'Degrade',
    backdoor: 'Backdoor',
    trigger: 'trigger area',
    accuracy: 'Accuracy on normal data',
    withTrigger: 'Blue input with trigger',
    blue: 'blue',
    brown: 'brown',
    notes: {
      clean: 'The model separates the two groups well.',
      degrade:
        'The red examples carry the wrong label and land among the blue ones: the model fails on ordinary inputs.',
      backdoor:
        'The red examples land where there is no normal data. Accuracy barely changes, so nothing gives the attack away, but with the trigger the model answers “brown”.'
    }
  },

  extraction: {
    original: 'original',
    copy: 'copy',
    ask: 'Ask ×10',
    queries: 'Queries',
    agreement: 'Agreement with the original',
    start: 'The attacker knows nothing about the original model yet.',
    learning: 'Each answer teaches the copy a bit more of the original.',
    done: 'The copy answers almost like the original, without ever having seen inside it.'
  },

  inference: {
    model: 'Type of model',
    memorises: 'Model that memorises',
    generalises: 'Model that generalises',
    tryOne: 'Try a record',
    tryMany: 'Try ×20',
    hits: 'Attacker’s correct guesses',
    chance: 'By chance',
    start: 'The peaks are records the model remembers too well.',
    startGeneral: 'Without peaks, a seen record and a new one look alike.',
    guess: (saidMember: boolean, isMember: boolean) =>
      `The attacker says it was ${saidMember ? '' : 'not '}in the training data, and is ${
        saidMember === isMember ? 'right' : 'wrong'
      }.`
  },

  defences: {
    defence: 'Active defence',
    input: 'input',
    model: 'model',
    output: 'answer',
    errors: 'Wrong answers',
    blocked: 'Rejected inputs',
    modes: {
      none: 'None',
      detector: 'Detector',
      preprocessor: 'Preprocessor',
      trainer: 'Trainer',
      transformer: 'Transformer',
      postprocessor: 'Postprocessor'
    },
    notes: {
      none: 'Every attacked input (red and distorted) causes a wrong answer.',
      detector: 'Suspicious inputs dissolve before they reach the model.',
      preprocessor:
        'Cleaning undoes most of the attacks before the model sees them.',
      trainer:
        'The model learned from attacked examples and resists most of them.',
      transformer: 'The original model is replaced by a reinforced version.',
      postprocessor:
        'The answer loses the details around it. It does not prevent mistakes: it makes it harder for someone to learn from the model.'
    }
  }
};

export const STRINGS = { es, en };

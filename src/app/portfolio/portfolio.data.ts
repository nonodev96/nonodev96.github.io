/**
 * Contenido del portfolio en español. La versión en inglés está en
 * portfolio.data.en.ts y debe tener las mismas exportaciones.
 * Fuente: repositorio nonodev96/cv (sections/*.tex). Al actualizar el CV,
 * actualiza también este fichero.
 */

const CV_RELEASE = 'https://github.com/nonodev96/cv/releases/download/latest';

export const PROFILE = {
  name: 'Antonio Mudarra Machuca',
  handle: 'nonodev96',
  title: 'Ingeniero de Software Full-Stack, Cloud & IA',
  subtitle: 'Máster en Seguridad Informática',
  location: 'Jaén, España',
  email: 'nonodev96@gmail.com',
  summary:
    'Ingeniero informático y máster en Seguridad Informática. Desarrollo productos SaaS de principio a fin, del backend a la nube, y soluciones de IA aplicada. Antes investigué durante más de dos años en IA y ciberseguridad en la Universidad de Jaén.',
  links: [
    { label: 'GitHub', url: 'https://github.com/nonodev96' },
    {
      label: 'LinkedIn',
      url: 'https://www.linkedin.com/in/antonio-mudarra-machuca'
    },
    { label: 'Email', url: 'mailto:nonodev96@gmail.com' }
  ]
};

export const CV_DOWNLOADS = [
  { label: 'CV en español', lang: 'ES', url: `${CV_RELEASE}/cv.pdf` }
];

export const CV_SOURCE = 'https://github.com/nonodev96/cv';

export interface Link_t {
  label: string;
  url: string;
}

export interface Project_t {
  name: string;
  tagline: string;
  description: string;
  years: string;
  tags: string[];
  links: Link_t[];
  featured?: boolean;
}

export const PROJECTS: Project_t[] = [
  {
    name: 'THUMDER',
    tagline: 'TFG, Premio TIC «Ada Lovelace»',
    description:
      'Interfaz web para un simulador de procesador DLX. CI/CD con GitHub Actions, descargas verificables con SBOM y procedencia SLSA firmada con Sigstore, releases para Linux, Windows y macOS con Electron, despliegues de previsualización por pull request y pruebas E2E con Playwright.',
    years: '2022 - actualidad',
    tags: ['Angular', 'Electron', 'Playwright', 'SLSA', 'Sigstore'],
    links: [
      { label: 'Web', url: 'https://thumder.netlify.app/' },
      { label: 'GitHub', url: 'https://github.com/nonodev96/THUMDER' }
    ],
    featured: true
  },
  {
    name: 'Nets4Learning',
    tagline: 'SIMIDAT, 2.º premio EVIA 2023',
    description:
      'Plataforma web para diseñar y probar modelos de redes neuronales (ANN/DNN) en el navegador. Publicada en la revista Electronics (MDPI).',
    years: '2023 - 2025',
    tags: ['React', 'TensorFlow.js', 'Deep Learning'],
    links: [
      { label: 'Web', url: 'https://simidat.ujaen.es/n4l' },
      { label: 'GitHub', url: 'https://github.com/simidat/nets4learning' },
      { label: 'Artículo', url: 'https://doi.org/10.3390/electronics13224378' }
    ],
    featured: true
  },
  {
    name: 'RNA-SI',
    tagline: 'TFM, premio al mejor TFM',
    description:
      'Trabajo fin del Máster en Seguridad Informática sobre redes neuronales aplicadas a la seguridad: GANs, IA generativa y aprendizaje adversario.',
    years: '2024',
    tags: ['PyTorch', 'GANs', 'ML adversario'],
    links: [{ label: 'GitHub', url: 'https://github.com/nonodev96/RNA_SI' }],
    featured: true
  },
  {
    name: 'Árbol Genealógico',
    tagline: 'Proyecto personal',
    description:
      'Editor visual de árboles genealógicos que funciona en el navegador, sin registro: los datos se guardan en el propio dispositivo. Permite deshacer y rehacer cambios y exportar el árbol a SVG o JSON.',
    years: '2026',
    tags: ['Angular', 'D3.js', 'IndexedDB'],
    links: [
      {
        label: 'Web',
        url: 'https://nonodev96.github.io/arbol-genealogico/'
      },
      {
        label: 'GitHub',
        url: 'https://github.com/nonodev96/arbol-genealogico'
      }
    ]
  },
  {
    name: 'handsign-multilingual',
    tagline: 'Proyecto personal',
    description:
      'Reconocimiento de lengua de signos multilingüe con visión por computador.',
    years: '',
    tags: ['Visión por computador', 'IA'],
    links: [
      {
        label: 'Web',
        url: 'https://nonodev96.github.io/handsign-multilingual/'
      },
      {
        label: 'GitHub',
        url: 'https://github.com/nonodev96/handsign-multilingual'
      }
    ]
  },
  {
    name: 'GDG Jaén',
    tagline: 'Comunidad, colaborador',
    description:
      'Web de la asociación Google Developer Groups Jaén y de sus eventos, como DevFest e IngeniaTech. Mantengo la web y colaboro con la asociación.',
    years: '',
    tags: ['Vue', 'Vuetify', 'Vite'],
    links: [{ label: 'Web', url: 'https://gdg-jaen.netlify.app' }]
  },
  {
    name: 'Seiky',
    tagline: 'Proyecto personal',
    description:
      'Red social para amantes de la cultura japonesa y base de datos de manga y anime: puntuar capítulos, compartir fanarts y consultar fechas y horarios de los animes en emisión y las plataformas donde verlos.',
    years: '',
    tags: ['CodeIgniter', 'PHP'],
    links: [{ label: 'GitHub', url: 'https://github.com/nonodev96/Seiky' }]
  },
  {
    name: 'ReLife y Seiku',
    tagline: 'Proyectos finales de DAM y DAW',
    description:
      'Proyectos de fin de ciclo de Desarrollo de Aplicaciones Multiplataforma y Desarrollo de Aplicaciones Web.',
    years: '2017, 2016',
    tags: [],
    links: []
  }
];

export type TalkKind_t = 'Charla' | 'Taller';

export interface Workshop_t {
  title: string;
  /** Charla o taller. */
  kind: TalkKind_t;
  event: string;
  /** Fecha en formato AAAA-MM-DD, AAAA-MM o AAAA. Vacía si no se conoce. */
  date?: string;
  description: string;
  topics: string[];
  /** Enlace a las diapositivas (PDF, Marp, Google Slides...). */
  slides?: string;
  /** Enlace a la grabación (YouTube u otra plataforma). */
  video?: string;
  /** Otros enlaces: repositorio, material, página del evento... */
  links: Link_t[];
}

const TALLER = 'https://github.com/nonodev96/taller-gdg';

export const GDG_JAEN_URL = 'https://gdg.community.dev/gdg-jaen/';

/**
 * Charlas y talleres, del más reciente al más antiguo.
 * Para añadir una charla, basta con añadir un objeto a esta lista.
 */
export const WORKSHOPS: Workshop_t[] = [
  {
    title: 'Introducción a Docker',
    kind: 'Charla',
    event: 'Diapositivas',
    description:
      'De «en mi máquina funciona» a levantar una aplicación con su base de datos con Docker Compose. Contenedores, imágenes, puertos y volúmenes, según la guía oficial de Docker Docs.',
    topics: ['Docker', 'Docker Compose', 'Volúmenes'],
    slides: '/charlas/introduccion-docker',
    links: [
      {
        label: 'Fuente: Docker Docs',
        url: 'https://docs.docker.com/learn/paths/get-started-with-docker-containers/'
      }
    ]
  },
  {
    title: 'Introducción a la IA con contenedores de alta eficiencia (parte 1)',
    kind: 'Taller',
    event: 'GDG Jaén',
    description:
      'Docker, NVIDIA CUDA y NVIDIA Container Toolkit. Contenedores con GPU para PyTorch, TensorFlow y RAPIDS, y modelos locales con Ollama y Open WebUI.',
    topics: [
      'Docker',
      'NVIDIA Container Toolkit',
      'PyTorch',
      'TensorFlow',
      'RAPIDS',
      'Ollama'
    ],
    slides: `${TALLER}/blob/main/parte-1/README.pdf`,
    links: [{ label: 'Material', url: `${TALLER}/tree/main/parte-1` }]
  },
  {
    title: 'Introducción a la IA con contenedores de alta eficiencia (parte 2)',
    kind: 'Taller',
    event: 'GDG Jaén',
    description:
      'Dev Containers en VS Code, Traefik como proxy inverso con ModSecurity como WAF y continuación del despliegue de Ollama y Open WebUI.',
    topics: ['Dev Containers', 'Traefik', 'ModSecurity', 'Open WebUI'],
    slides: `${TALLER}/blob/main/parte-2/README.md`,
    links: [{ label: 'Material', url: `${TALLER}/tree/main/parte-2` }]
  }
];

export const TALLER_REPO = TALLER;

export interface Experience_t {
  company: string;
  role: string;
  place: string;
  dates: string;
  items: string[];
}

export const EXPERIENCE: Experience_t[] = [
  {
    company: 'Glosso.ai | Gaien Data',
    role: 'Ingeniero de Software Full-Stack y Cloud',
    place: 'Jaén',
    dates: '2025 - actualidad',
    items: [
      'Desarrollo de extremo a extremo de productos SaaS para varias marcas del grupo, desde el diseño hasta su puesta en producción, operación y soporte.',
      'IDINTU: portal de clientes, cuentas y suscripciones, pagos online, inicio de sesión único y consola de administración.',
      'IDINTU: seudonimización automática de datos personales en documentos (RGPD) y asistente de IA generativa sobre la documentación de cada cliente.',
      'BioGrow (Latentis): desarrollador principal del backend de una plataforma de gestión agrícola, con cuaderno digital de explotación (SIEX) e integraciones con la Junta de Andalucía y el ROPO.',
      'Cloud y DevOps: infraestructura como código, pipelines de CI/CD y monitorización centralizada de todos los productos.'
    ]
  },
  {
    company: 'SIMIDAT | Universidad de Jaén',
    role: 'Investigador en IA y Seguridad Informática',
    place: 'Jaén',
    dates: 'dic. 2022 - jul. 2025',
    items: [
      'Investigación en ciberseguridad e IA: seguridad aplicada con GANs, IA generativa y aprendizaje adversario.',
      'Desarrollo de Nets4Learning, SmartPhotolive y la web del grupo.',
      'Administración y securización de servidores y clúster de cómputo: hardening, IDS y pentesting.'
    ]
  },
  {
    company: 'Dapda | Motor Digital',
    role: 'Ingeniero informático y desarrollador web (prácticas)',
    place: 'Jaén',
    dates: 'feb. 2021 - abr. 2021',
    items: [
      'Migración a una arquitectura DDD en los módulos personalizados para concesionarios.'
    ]
  },
  {
    company: 'BestSecret | Schustermann & Borenstein',
    role: 'Desarrollador multiplataforma (prácticas)',
    place: 'Granada',
    dates: 'mar. 2017 - jun. 2017',
    items: [
      'Suite completa de pruebas E2E de la app para iOS y mejora de la de Android.'
    ]
  },
  {
    company: 'iwOS Comercio',
    role: 'Desarrollador web (prácticas)',
    place: 'Granada',
    dates: 'mar. 2016 - jun. 2016',
    items: ['Desarrollo de iLamparas y de sistemas a medida para clientes.']
  }
];

export const EDUCATION = [
  {
    title: 'Máster en Seguridad Informática',
    school: 'Universidad de Jaén',
    note: 'Premio al mejor TFM y mejor expediente',
    dates: '2023 - 2024'
  },
  {
    title: 'Grado en Ingeniería Informática',
    school: 'Universidad de Jaén',
    note: 'Premio TIC «Ada Lovelace» al mejor TFG',
    dates: '2017 - 2022'
  },
  {
    title: 'Técnico Superior en Desarrollo de Aplicaciones Multiplataforma',
    school: 'IES Zaidín-Vergeles, Granada',
    note: '',
    dates: '2016 - 2017'
  },
  {
    title: 'Técnico Superior en Desarrollo de Aplicaciones Web',
    school: 'Escuela de Arte de Granada',
    note: 'Mejor expediente y nominado al mejor TFG',
    dates: '2014 - 2016'
  }
];

/** Clave de categoría; el texto visible está en i18n/ui.ts. */
export type AwardCategory_t = 'academic' | 'research' | 'project';

export interface Award_t {
  year: string;
  /** Línea corta para listas (portada y CV). */
  text: string;
  title: string;
  issuer: string;
  category: AwardCategory_t;
  detail: string;
  links: Link_t[];
}

export const AWARDS: Award_t[] = [
  {
    year: '2025',
    text: 'Premio al mejor TFM del Máster en Seguridad Informática, Universidad de Jaén',
    title: 'Premio al mejor TFM',
    issuer: 'Máster en Seguridad Informática, Universidad de Jaén',
    category: 'academic',
    detail:
      'Mejor trabajo fin de máster entre los defendidos en 2024, por RNA-SI: redes neuronales aplicadas a la seguridad informática.',
    links: []
  },
  {
    year: '2025',
    text: 'Mejor expediente académico del Máster en Seguridad Informática',
    title: 'Mejor expediente académico',
    issuer: 'Máster en Seguridad Informática, Universidad de Jaén',
    category: 'academic',
    detail: 'Mejor expediente académico del máster, cursado en 2023 - 2024.',
    links: []
  },
  {
    year: '2023',
    text: '2.º premio en el concurso de apps de IA (EVIA 2023, AEPIA) por Nets4Learning',
    title: '2.º premio en el concurso de apps de IA',
    issuer: 'Escuela de Verano de Inteligencia Artificial (EVIA 2023), AEPIA',
    category: 'research',
    detail:
      'Por Nets4Learning, la plataforma web para diseñar y probar redes neuronales desarrollada en el grupo SIMIDAT.',
    links: [
      { label: 'EVIA 2023', url: 'https://www.aepia.org/premios-evia-2023/' },
      {
        label: 'Nets4Learning',
        url: 'https://simidat.ujaen.es/n4l'
      }
    ]
  },
  {
    year: '2022',
    text: 'Premio TIC «Ada Lovelace» al mejor TFG/TFM, CEATIC, Universidad de Jaén',
    title: 'Premio TIC «Ada Lovelace» (VIII edición)',
    issuer: 'CEATIC, Universidad de Jaén',
    category: 'project',
    detail:
      'Al mejor TFG/TFM en tecnologías de la información por «Desarrollo de interfaz web para un simulador de procesador DLX» (THUMDER).',
    links: [
      {
        label: 'Resolución',
        url: 'https://www.ujaen.es/centros/ceatic/noticias/resolucion-definitiva-viii-edicion-premio-en-tecnologias-de-la-informacion-y-la'
      },
      { label: 'THUMDER', url: 'https://thumder.netlify.app/' }
    ]
  },
  {
    year: '2016',
    text: 'Mejor expediente del Técnico Superior en Desarrollo de Aplicaciones Web, Escuela de Arte de Granada',
    title: 'Mejor expediente',
    issuer:
      'Técnico Superior en Desarrollo de Aplicaciones Web, Escuela de Arte de Granada',
    category: 'academic',
    detail: 'Mejor expediente del ciclo, cursado en 2014 - 2016.',
    links: []
  },
  {
    year: '2016',
    text: 'Nominado a mejor proyecto, Escuela de Arte de Granada',
    title: 'Nominado a mejor proyecto',
    issuer: 'Escuela de Arte de Granada',
    category: 'project',
    detail:
      'Nominación a mejor proyecto final del ciclo de Desarrollo de Aplicaciones Web.',
    links: []
  }
];

export const PUBLICATIONS = [
  {
    authors:
      'A. Mudarra, D. Valdivia, P. Ducange, M. Germán, A. J. Rivera y M. D. Pérez-Godoy',
    year: '2024',
    title:
      'Nets4Learning: A Web Platform for Designing and Testing ANN/DNN Models',
    venue: 'Electronics, 13(22), 4378. MDPI',
    url: 'https://doi.org/10.3390/electronics13224378'
  }
];

export const SKILLS: { group: string; items: string }[] = [
  {
    group: 'Lenguajes',
    items: 'Python, TypeScript, JavaScript, Java, PHP, C/C++, SQL, Bash'
  },
  {
    group: 'Backend',
    items:
      'FastAPI, SQLAlchemy, Celery, Node.js, PostgreSQL, MongoDB, Valkey/Redis'
  },
  {
    group: 'Frontend y móvil',
    items: 'Angular, React, Next.js, Vue, Tailwind CSS, Flutter, Ionic'
  },
  {
    group: 'IA y datos',
    items:
      'PyTorch, TensorFlow, Transformers, LangGraph, RAG, Presidio, GANs, ML adversario'
  },
  {
    group: 'Cloud e IaC',
    items: 'AWS (ECS, RDS, Lambda, S3, CloudFront), Terraform, GCP, Azure'
  },
  {
    group: 'DevOps',
    items:
      'Docker, Kubernetes, GitHub Actions, Bitbucket Pipelines, Jenkins, OpenTelemetry, Prometheus, Grafana'
  },
  {
    group: 'Identidad y pagos',
    items: 'Keycloak, OAuth 2.0 / OIDC, SSO, JWT, RBAC, Redsys'
  },
  {
    group: 'Ciberseguridad',
    items:
      'Hardening, WAF (CrowdSec, ModSecurity), SIEM, IDS/IPS, pentesting, OWASP Top 10, SLSA, Sigstore, SBOM'
  }
];

export const CERTIFICATIONS = [
  { name: 'NVIDIA DLI: Building RAG Agents with LLMs', date: 'jun. 2026' },
  {
    name: 'NVIDIA DLI: Exploring Adversarial Machine Learning',
    date: 'jun. 2026'
  },
  {
    name: 'NVIDIA DLI: Disaster Risk Monitoring Using Satellite Imagery',
    date: 'ene. 2026'
  },
  {
    name: 'NVIDIA DLI: Getting Started with AI on Jetson Nano',
    date: 'ene. 2026'
  },
  { name: 'NVIDIA DLI: Fundamentals of Deep Learning', date: 'dic. 2024' },
  {
    name: 'Deep Learning: fundamentos, arquitecturas y aplicaciones, Universidad de Jaén',
    date: '2025'
  },
  { name: 'CS50, CS50P y CS50S, Harvard (edX)', date: '' }
];

export const VOLUNTEERING: string =
  'Google Developer Groups Jaén: voluntario, organizador de eventos como DevFest Jaén e IngeniaTech y ponente en charlas (2021 - 2025). Protección Civil (2014 - 2022).';

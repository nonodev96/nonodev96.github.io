/**
 * Contenido del portfolio en inglés.
 * Fuente: repositorio nonodev96/cv (sections_en/*.tex). Debe tener las mismas
 * exportaciones que portfolio.data.ts: si falta alguna, la compilación falla
 * en i18n/content.ts.
 */
import type * as ES from './portfolio.data';

export {
  CV_SOURCE,
  GDG_JAEN_URL,
  PUBLICATIONS,
  TALLER_REPO
} from './portfolio.data';

const CV_RELEASE = 'https://github.com/nonodev96/cv/releases/download/latest';
const TALLER = 'https://github.com/nonodev96/taller-gdg';

export const PROFILE: typeof ES.PROFILE = {
  name: 'Antonio Mudarra Machuca',
  handle: 'nonodev96',
  title: 'Full-Stack, Cloud & AI Software Engineer',
  subtitle: 'MSc in Computer Security',
  location: 'Jaén, Spain',
  email: 'nonodev96@gmail.com',
  summary:
    'Computer engineer with an MSc in Computer Security. I build SaaS products end to end, from the backend to the cloud, as well as applied AI solutions. Before that, I spent over two years researching AI and cybersecurity at the University of Jaén.',
  links: [
    { label: 'GitHub', url: 'https://github.com/nonodev96' },
    {
      label: 'LinkedIn',
      url: 'https://www.linkedin.com/in/antonio-mudarra-machuca'
    },
    { label: 'Email', url: 'mailto:nonodev96@gmail.com' }
  ]
};

export const CV_DOWNLOADS: typeof ES.CV_DOWNLOADS = [
  { label: 'CV in English', lang: 'EN', url: `${CV_RELEASE}/cv_en.pdf` }
];

export const PROJECTS: ES.Project_t[] = [
  {
    name: 'THUMDER',
    tagline: 'Bachelor’s thesis, “Ada Lovelace” ICT Award',
    description:
      'Web interface for a DLX processor simulator. CI/CD with GitHub Actions, verifiable downloads with an SBOM and SLSA provenance signed with Sigstore, Electron releases for Linux, Windows and macOS, preview deployments for each pull request and E2E tests with Playwright.',
    years: '2022 - present',
    tags: ['Angular', 'Electron', 'Playwright', 'SLSA', 'Sigstore'],
    links: [
      { label: 'Website', url: 'https://thumder.netlify.app/' },
      { label: 'GitHub', url: 'https://github.com/nonodev96/THUMDER' }
    ],
    featured: true
  },
  {
    name: 'Nets4Learning',
    tagline: 'SIMIDAT, 2nd prize at EVIA 2023',
    description:
      'Web platform to design and test neural network models (ANN/DNN) in the browser. Published in the journal Electronics (MDPI).',
    years: '2023 - 2025',
    tags: ['React', 'TensorFlow.js', 'Deep Learning'],
    links: [
      { label: 'Website', url: 'https://simidat.ujaen.es/n4l' },
      { label: 'GitHub', url: 'https://github.com/simidat/nets4learning' },
      { label: 'Paper', url: 'https://doi.org/10.3390/electronics13224378' }
    ],
    featured: true
  },
  {
    name: 'RNA-SI',
    tagline: 'Master’s thesis, Best Master’s Thesis Award',
    description:
      'Master’s thesis in Computer Security on neural networks applied to security: GANs, generative AI and adversarial learning.',
    years: '2024',
    tags: ['PyTorch', 'GANs', 'Adversarial ML'],
    links: [{ label: 'GitHub', url: 'https://github.com/nonodev96/RNA_SI' }],
    featured: true
  },
  {
    name: 'Árbol Genealógico',
    tagline: 'Personal project',
    description:
      'Visual family tree editor that runs in the browser, with no sign-up: data is stored on your own device. Changes can be undone and redone, and trees can be exported to SVG or JSON.',
    years: '2026',
    tags: ['Angular', 'D3.js', 'IndexedDB'],
    links: [
      {
        label: 'Website',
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
    tagline: 'Personal project',
    description: 'Multilingual sign language recognition with computer vision.',
    years: '',
    tags: ['Computer vision', 'AI'],
    links: [
      {
        label: 'Website',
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
    tagline: 'Community, contributor',
    description:
      'Website for the Google Developer Groups Jaén association and its events, such as DevFest and IngeniaTech. I maintain the website and help out with the association.',
    years: '',
    tags: ['Vue', 'Vuetify', 'Vite'],
    links: [{ label: 'Website', url: 'https://gdg-jaen.netlify.app' }]
  },
  {
    name: 'Seiky',
    tagline: 'Personal project',
    description:
      'Social network for fans of Japanese culture and a manga and anime database: rate chapters and episodes, share fan art, and check dates and times for currently airing anime and the platforms to watch them on.',
    years: '',
    tags: ['CodeIgniter', 'PHP'],
    links: [{ label: 'GitHub', url: 'https://github.com/nonodev96/Seiky' }]
  },
  {
    name: 'ReLife and Seiku',
    tagline: 'Final projects of the vocational diplomas',
    description:
      'Final projects of the Higher Vocational Diplomas in Cross-Platform Application Development and Web Application Development.',
    years: '2017, 2016',
    tags: [],
    links: []
  }
];

/** Same list and order as WORKSHOPS in portfolio.data.ts. */
export const WORKSHOPS: ES.Workshop_t[] = [
  {
    title: 'Introduction to Docker',
    kind: 'Charla',
    event: 'Slides (in Spanish)',
    description:
      'From “works on my machine” to running an app and its database with Docker Compose. Containers, images, ports and volumes, based on the official Docker Docs path.',
    topics: ['Docker', 'Docker Compose', 'Volumes'],
    slides: '/en/talks/introduccion-docker',
    links: [
      {
        label: 'Source: Docker Docs',
        url: 'https://docs.docker.com/learn/paths/get-started-with-docker-containers/'
      }
    ]
  },
  {
    title: 'Introduction to AI with high-efficiency containers (part 1)',
    kind: 'Taller',
    event: 'GDG Jaén',
    description:
      'Docker, NVIDIA CUDA and the NVIDIA Container Toolkit. GPU containers for PyTorch, TensorFlow and RAPIDS, and local models with Ollama and Open WebUI.',
    topics: [
      'Docker',
      'NVIDIA Container Toolkit',
      'PyTorch',
      'TensorFlow',
      'RAPIDS',
      'Ollama'
    ],
    slides: `${TALLER}/blob/main/parte-1/README.pdf`,
    links: [{ label: 'Materials', url: `${TALLER}/tree/main/parte-1` }]
  },
  {
    title: 'Introduction to AI with high-efficiency containers (part 2)',
    kind: 'Taller',
    event: 'GDG Jaén',
    description:
      'Dev Containers in VS Code, Traefik as a reverse proxy with ModSecurity as a WAF, and more on deploying Ollama and Open WebUI.',
    topics: ['Dev Containers', 'Traefik', 'ModSecurity', 'Open WebUI'],
    slides: `${TALLER}/blob/main/parte-2/README.md`,
    links: [{ label: 'Materials', url: `${TALLER}/tree/main/parte-2` }]
  }
];

export const EXPERIENCE: ES.Experience_t[] = [
  {
    company: 'Glosso.ai | Gaien Data',
    role: 'Full-Stack and Cloud Software Engineer',
    place: 'Jaén',
    dates: '2025 - present',
    items: [
      'End-to-end development of SaaS products for several of the group’s brands, from design to production, operations and support.',
      'IDINTU: customer portal, account and subscription management, online payments, single sign-on and admin console.',
      'IDINTU: automatic pseudonymization of personal data in documents (GDPR) and a generative AI assistant over each customer’s documentation.',
      'BioGrow (Latentis): lead backend developer of a farm management platform, with a digital farm logbook (SIEX) and integrations with the Andalusian Regional Government and the ROPO registry.',
      'Cloud and DevOps: infrastructure as code, CI/CD pipelines and centralized monitoring for all products.'
    ]
  },
  {
    company: 'SIMIDAT | University of Jaén',
    role: 'AI and Computer Security Researcher',
    place: 'Jaén',
    dates: 'Dec 2022 - Jul 2025',
    items: [
      'Research in cybersecurity and AI: applied security with GANs, generative AI and adversarial learning.',
      'Development of Nets4Learning, SmartPhotolive and the group’s website.',
      'Administration and security of servers and a compute cluster: hardening, IDS and pentesting.'
    ]
  },
  {
    company: 'Dapda | Motor Digital',
    role: 'Computer Engineer and Web Developer (internship)',
    place: 'Jaén',
    dates: 'Feb 2021 - Apr 2021',
    items: [
      'Migration to a DDD architecture in the custom modules for car dealerships.'
    ]
  },
  {
    company: 'BestSecret | Schustermann & Borenstein',
    role: 'Cross-Platform Developer (internship)',
    place: 'Granada',
    dates: 'Mar 2017 - Jun 2017',
    items: [
      'Complete E2E test suite for the iOS app and improvements to the Android one.'
    ]
  },
  {
    company: 'iwOS Comercio',
    role: 'Web Developer (internship)',
    place: 'Granada',
    dates: 'Mar 2016 - Jun 2016',
    items: ['Development of iLamparas and of custom systems for clients.']
  }
];

export const EDUCATION: typeof ES.EDUCATION = [
  {
    title: 'MSc in Computer Security',
    school: 'University of Jaén',
    note: 'Best Master’s Thesis Award and top of the class',
    dates: '2023 - 2024'
  },
  {
    title: 'BSc in Computer Engineering',
    school: 'University of Jaén',
    note: '“Ada Lovelace” ICT Award for the best Bachelor’s thesis',
    dates: '2017 - 2022'
  },
  {
    title:
      'Higher Vocational Diploma in Cross-Platform Application Development',
    school: 'IES Zaidín-Vergeles, Granada',
    note: '',
    dates: '2016 - 2017'
  },
  {
    title: 'Higher Vocational Diploma in Web Application Development',
    school: 'Escuela de Arte de Granada',
    note: 'Top of the class and nominated for best final project',
    dates: '2014 - 2016'
  }
];

export const AWARDS: ES.Award_t[] = [
  {
    year: '2025',
    text: 'Best Master’s Thesis Award, MSc in Computer Security, University of Jaén',
    title: 'Best Master’s Thesis Award',
    issuer: 'MSc in Computer Security, University of Jaén',
    category: 'academic',
    detail:
      'Best Master’s thesis among those defended in 2024, for RNA-SI: neural networks applied to computer security.',
    links: []
  },
  {
    year: '2025',
    text: 'Top of the class, MSc in Computer Security',
    title: 'Top of the class',
    issuer: 'MSc in Computer Security, University of Jaén',
    category: 'academic',
    detail: 'Highest academic record of the Master’s degree, 2023 - 2024.',
    links: []
  },
  {
    year: '2023',
    text: '2nd prize in the AI app competition (EVIA 2023, AEPIA) for Nets4Learning',
    title: '2nd prize in the AI app competition',
    issuer: 'Summer School on Artificial Intelligence (EVIA 2023), AEPIA',
    category: 'research',
    detail:
      'For Nets4Learning, the web platform to design and test neural networks developed at the SIMIDAT group.',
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
    text: '“Ada Lovelace” ICT Award for the best Bachelor’s/Master’s thesis, CEATIC, University of Jaén',
    title: '“Ada Lovelace” ICT Award (8th edition)',
    issuer: 'CEATIC, University of Jaén',
    category: 'project',
    detail:
      'For the best Bachelor’s/Master’s thesis in information technology: “Web interface for a DLX processor simulator” (THUMDER).',
    links: [
      {
        label: 'Official decision (Spanish)',
        url: 'https://www.ujaen.es/centros/ceatic/noticias/resolucion-definitiva-viii-edicion-premio-en-tecnologias-de-la-informacion-y-la'
      },
      { label: 'THUMDER', url: 'https://thumder.netlify.app/' }
    ]
  },
  {
    year: '2016',
    text: 'Top of the class, Higher Vocational Diploma in Web Application Development, Escuela de Arte de Granada',
    title: 'Top of the class',
    issuer:
      'Higher Vocational Diploma in Web Application Development, Escuela de Arte de Granada',
    category: 'academic',
    detail: 'Highest academic record of the diploma, 2014 - 2016.',
    links: []
  },
  {
    year: '2016',
    text: 'Nominated for best final project, Escuela de Arte de Granada',
    title: 'Nominated for best final project',
    issuer: 'Escuela de Arte de Granada',
    category: 'project',
    detail:
      'Nomination for the best final project of the Web Application Development diploma.',
    links: []
  }
];

export const SKILLS: typeof ES.SKILLS = [
  {
    group: 'Languages',
    items: 'Python, TypeScript, JavaScript, Java, PHP, C/C++, SQL, Bash'
  },
  {
    group: 'Backend',
    items:
      'FastAPI, SQLAlchemy, Celery, Node.js, PostgreSQL, MongoDB, Valkey/Redis'
  },
  {
    group: 'Frontend and mobile',
    items: 'Angular, React, Next.js, Vue, Tailwind CSS, Flutter, Ionic'
  },
  {
    group: 'AI and data',
    items:
      'PyTorch, TensorFlow, Transformers, LangGraph, RAG, Presidio, GANs, adversarial ML'
  },
  {
    group: 'Cloud and IaC',
    items: 'AWS (ECS, RDS, Lambda, S3, CloudFront), Terraform, GCP, Azure'
  },
  {
    group: 'DevOps',
    items:
      'Docker, Kubernetes, GitHub Actions, Bitbucket Pipelines, Jenkins, OpenTelemetry, Prometheus, Grafana'
  },
  {
    group: 'Identity and payments',
    items: 'Keycloak, OAuth 2.0 / OIDC, SSO, JWT, RBAC, Redsys'
  },
  {
    group: 'Cybersecurity',
    items:
      'Hardening, WAF (CrowdSec, ModSecurity), SIEM, IDS/IPS, pentesting, OWASP Top 10, SLSA, Sigstore, SBOM'
  }
];

export const CERTIFICATIONS: typeof ES.CERTIFICATIONS = [
  { name: 'NVIDIA DLI: Building RAG Agents with LLMs', date: 'Jun 2026' },
  {
    name: 'NVIDIA DLI: Exploring Adversarial Machine Learning',
    date: 'Jun 2026'
  },
  {
    name: 'NVIDIA DLI: Disaster Risk Monitoring Using Satellite Imagery',
    date: 'Jan 2026'
  },
  {
    name: 'NVIDIA DLI: Getting Started with AI on Jetson Nano',
    date: 'Jan 2026'
  },
  { name: 'NVIDIA DLI: Fundamentals of Deep Learning', date: 'Dec 2024' },
  {
    name: 'Deep Learning: Fundamentals, Architectures and Applications, University of Jaén',
    date: '2025'
  },
  { name: 'CS50, CS50P and CS50S, Harvard (edX)', date: '' }
];

export const VOLUNTEERING: string =
  'Google Developer Groups Jaén: volunteer, organizer of events such as DevFest Jaén and IngeniaTech, and speaker (2021 - 2025). Civil Protection (2014 - 2022).';

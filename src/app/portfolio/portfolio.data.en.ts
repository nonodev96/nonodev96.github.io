/**
 * Contenido del portfolio en inglés.
 * Fuente: repositorio nonodev96/cv (sections_en/*.tex). Debe tener las mismas
 * exportaciones que portfolio.data.ts: si falta alguna, la compilación falla
 * en i18n/content.ts.
 */
import type * as ES from './portfolio.data';

export {
  GDG_JAEN_URL,
  PUBLICATIONS,
  TALLER_REPO
} from './portfolio.data';

const TALLER = 'https://github.com/nonodev96/taller-gdg';

export const PROFILE: typeof ES.PROFILE = {
  name: 'Antonio Mudarra Machuca',
  handle: 'nonodev96',
  title: 'Full-Stack, Cloud & AI Software Engineer',
  subtitle: 'MSc in Computer Security',
  location: 'Jaén, Spain',
  summary:
    'Computer engineer with an MSc in Computer Security. I build SaaS products end to end, from the backend to the cloud, as well as applied AI solutions. Before that, I spent over two years researching AI and cybersecurity at the University of Jaén.',
  about:
    'Computer engineer with an MSc in Computer Security (Best Master’s Thesis Award and top of the class). I build SaaS products end to end: backend, frontend, authentication, payments, cloud infrastructure, CI/CD and observability, as well as applied AI solutions and personal data protection. Before that, I spent over two years researching AI and cybersecurity: GANs, generative AI and adversarial machine learning.',
  links: [
    { label: 'GitHub', url: 'https://github.com/nonodev96' },
    {
      label: 'LinkedIn',
      url: 'https://www.linkedin.com/in/antonio-mudarra-machuca'
    }
  ]
};

export const PROJECTS: ES.Project_t[] = [
  {
    name: 'THUMDER',
    tagline: 'Bachelor’s thesis, “Ada Lovelace” ICT Award',
    description:
      'Web interface for a DLX processor simulator. CI/CD with GitHub Actions, verifiable downloads with an SBOM and SLSA provenance signed with Sigstore, Electron releases for Linux, Windows and macOS, preview deployments for each pull request and E2E tests with Playwright.',
    years: '2022 - present',
    tags: ['Angular', 'Electron', 'Playwright', 'SLSA', 'Sigstore'],
    links: [
      { label: 'Website', url: 'https://nonodev96.github.io/THUMDER/' },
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
    event: 'Slides',
    description:
      'From “works on my machine” to running an app and its database with Docker Compose. Containers, images, ports and volumes, based on the official Docker Docs path.',
    topics: ['Docker', 'Docker Compose', 'Volumes'],
    slides: '/en/talks/introduccion-docker/',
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
      {
        text: 'End-to-end development of SaaS products for several of the group’s brands, from design to production, operations and support.'
      },
      {
        label: 'IDINTU',
        url: 'https://idintu.es',
        text: 'Full development of the brand’s platform: customer portal, account and subscription management, online payments, single sign-on and admin console. Also its AI solutions: automatic, GDPR-oriented pseudonymization of personal data in documents and a generative AI assistant over each customer’s documentation.'
      },
      {
        label: 'BioGrow (Latentis)',
        url: 'https://latentis.es',
        text: 'Lead backend developer of a farm management platform: digital farm logbook (SIEX), integrations with the Andalusian Regional Government and the ROPO registry, and AI features. Contributed to the admin panel, the mobile app and the corporate website.'
      },
      {
        label: 'Cloud and DevOps',
        text: 'Design and operation of the cloud infrastructure as code, CI/CD pipelines and centralized monitoring for all products.'
      }
    ]
  },
  {
    company: 'SIMIDAT | University of Jaén',
    role: 'AI and Computer Security Researcher',
    place: 'Jaén',
    dates: 'Dec 2022 - Jul 2025',
    items: [
      {
        label: 'Research',
        text: 'Cybersecurity and AI: applied security with GANs, generative AI and adversarial learning.'
      },
      {
        label: 'Development',
        url: 'https://simidat.ujaen.es',
        text: 'Nets4Learning, SmartPhotolive and the group’s website.'
      },
      {
        label: 'Results',
        text: 'Article on Nets4Learning in the journal Electronics (MDPI, 2024) and 2nd prize in the AI app competition at EVIA 2023.'
      },
      {
        label: 'Systems',
        text: 'Administration and security of servers and a compute cluster: hardening, IDS and pentesting.'
      }
    ]
  },
  {
    company: 'Dapda | Motor Digital',
    role: 'Computer Engineer and Web Developer (internship)',
    place: 'Jaén',
    dates: 'Feb 2021 - Apr 2021',
    items: [
      {
        text: 'Started and carried out the migration to a DDD (Domain-Driven Design) architecture in the custom modules for car dealerships.'
      }
    ]
  },
  {
    company: 'BestSecret | Schustermann & Borenstein',
    role: 'Cross-Platform Developer (internship)',
    place: 'Granada',
    dates: 'Mar 2017 - Jun 2017',
    items: [
      {
        text: 'Built the complete end-to-end (E2E) test suite for the iOS app from scratch and improved the Android one.'
      }
    ]
  },
  {
    company: 'iwOS Comercio',
    role: 'Web Developer (internship)',
    place: 'Granada',
    dates: 'Mar 2016 - Jun 2016',
    items: [
      {
        label: 'iLamparas',
        url: 'https://ilamparas.com',
        text: 'Development of the application.'
      },
      {
        text: 'Development of custom systems for various client projects.'
      }
    ]
  }
];

export const EDUCATION: typeof ES.EDUCATION = [
  {
    title: 'MSc in Computer Security',
    school: 'University of Jaén',
    note: 'Best Master’s Thesis Award and top of the class',
    project:
      'Thesis: RNA-SI, neural networks applied to computer security (GANs, generative AI and adversarial learning).',
    dates: '2023 - 2024'
  },
  {
    title: 'BSc in Computer Engineering',
    school: 'University of Jaén',
    note: '“Ada Lovelace” ICT Award for the best Bachelor’s thesis',
    project: 'Thesis: THUMDER, a web interface for a DLX processor simulator.',
    dates: '2017 - 2022'
  },
  {
    title:
      'Higher Vocational Diploma in Cross-Platform Application Development',
    school: 'IES Zaidín-Vergeles, Granada',
    note: '',
    project: 'Final project: ReLife.',
    dates: '2016 - 2017'
  },
  {
    title: 'Higher Vocational Diploma in Web Application Development',
    school: 'Escuela de Arte de Granada',
    note: 'Top of the class and nominated for best final project',
    project: 'Final project: Seiku.',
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
      { label: 'THUMDER', url: 'https://nonodev96.github.io/THUMDER/' }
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
    group: 'DevOps and observability',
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
      'Hardening (Linux and containers), WAF (CrowdSec, ModSecurity), SIEM, IDS/IPS, pentesting (Metasploit, Burp Suite), OWASP Top 10, supply chain security (SLSA, Sigstore, SBOM), cloud and Kubernetes security, personal data protection'
  },
  {
    group: 'Testing and tools',
    items: 'Pytest, Jest, Playwright, Cypress, Git, JIRA'
  }
];

export const CERTIFICATIONS: ES.Certification_t[] = [
  {
    name: 'Building RAG Agents with LLMs',
    issuer: 'NVIDIA Deep Learning Institute',
    date: 'Jun 2026',
    url: 'https://learn.nvidia.com/certificates?id=j2Df5LzUQ5SHZbV4YqnMKg'
  },
  {
    name: 'Exploring Adversarial Machine Learning',
    issuer: 'NVIDIA Deep Learning Institute',
    date: 'Jun 2026',
    url: 'https://learn.nvidia.com/certificates?id=jUodpjl8RCuEEd88fShWnw'
  },
  {
    name: 'Disaster Risk Monitoring Using Satellite Imagery',
    issuer: 'NVIDIA Deep Learning Institute',
    date: 'Jan 2026',
    url: 'https://learn.nvidia.com/certificates?id=TPtajwPPQ9qVBOkFJ5pVhg'
  },
  {
    name: 'Getting Started with AI on Jetson Nano',
    issuer: 'NVIDIA Deep Learning Institute',
    date: 'Jan 2026',
    url: 'https://learn.nvidia.com/certificates?id=_SMMCkJuTvGTGRZ4HPswog'
  },
  {
    name: 'Fundamentals of Deep Learning',
    issuer: 'NVIDIA Deep Learning Institute',
    date: 'Dec 2024',
    url: 'https://learn.nvidia.com/certificates?id=1tO0Ys3ITkGJkXM3sgBKrQ'
  },
  {
    name: 'Deep Learning: Fundamentals, Architectures and Applications',
    issuer: 'University of Jaén',
    date: '2025'
  },
  {
    name: 'CS50, CS50P and CS50S',
    issuer: 'Harvard (edX)',
    date: ''
  },
  {
    name: 'Data Science: Visualization, Probability and Machine Learning',
    issuer: 'HarvardX',
    date: ''
  },
  {
    name: 'Data Structures & Algorithms, and beginner, intermediate and advanced C++',
    issuer: '',
    date: ''
  }
];

export const VOLUNTEERING: string =
  'Google Developer Groups Jaén: volunteer, organizer of events such as DevFest Jaén and IngeniaTech, and speaker (2021 - 2025). Civil Protection (2014 - 2022).';

export const ADDITIONAL: typeof ES.ADDITIONAL = [
  { label: 'Languages', text: 'Spanish (native) and English (B2).' },
  { label: 'Volunteering', text: VOLUNTEERING },
  {
    label: 'Interests',
    text: 'Hiking, cooking, music, video games, manga, anime and fantasy books.'
  },
  { label: 'Other', text: 'Driving license (category B).' }
];

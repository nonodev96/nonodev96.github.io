import type { AwardCategory_t } from '@app/portfolio/portfolio.data';
import type { Lang_t } from './lang';

/** Textos fijos de la interfaz del portfolio en español. */
const es = {
  layout: {
    skipLink: 'Saltar al contenido',
    menu: 'Menú',
    close: 'Cerrar',
    navLabel: 'Principal',
    langLabel: 'Idioma',
    contact: 'Contacto',
    online: 'En la red',
    location: 'Ubicación'
  },
  nav: {
    projects: 'Proyectos',
    workshops: 'Talleres',
    blog: 'Blog',
    awards: 'Premios',
    cv: 'CV'
  },
  cards: {
    technologies: 'Tecnologías',
    topics: 'Temas'
  },
  home: {
    viewProjects: 'Ver proyectos',
    downloadCv: 'Descargar CV',
    focus: [
      {
        label: 'Desarrollo',
        text: 'Productos SaaS de extremo a extremo: backend, frontend, autenticación y pagos.'
      },
      {
        label: 'Cloud',
        text: 'Infraestructura como código, CI/CD y observabilidad en AWS.'
      },
      {
        label: 'Seguridad',
        text: 'Hardening, WAF, pentesting y seguridad de la cadena de suministro.'
      },
      { label: 'IA', text: 'GANs, IA generativa, RAG y aprendizaje adversario.' }
    ],
    projectsEyebrow: '01 Proyectos',
    projectsTitle: 'Proyectos destacados',
    projectsLink: 'Todos los proyectos',
    workshopsEyebrow: '02 Talleres',
    workshopsTitle: 'Talleres y charlas',
    workshopsLink: 'Todos los talleres',
    blogEyebrow: '03 Blog',
    blogTitle: 'Últimos artículos',
    blogLink: 'Todos los artículos',
    awardsEyebrow: '04 Premios',
    awardsTitle: 'Premios',
    awardsLink: 'Todos los premios'
  },
  projects: {
    pageTitle: 'Proyectos',
    eyebrow: '01 Proyectos',
    title: 'Proyectos',
    lead: 'Trabajos académicos premiados, investigación y proyectos personales. El código está en GitHub.',
    researchEyebrow: 'Investigación',
    publications: 'Publicaciones',
    moreOnGithub: 'Más en GitHub'
  },
  workshops: {
    pageTitle: 'Talleres',
    eyebrow: '02 Talleres',
    title: 'Talleres y charlas',
    lead: 'Material de los talleres que imparto con Google Developer Groups Jaén: diapositivas, ejemplos y entornos listos para usar.',
    seriesTitle: 'Introducción a la IA con contenedores de alta eficiencia',
    repo: 'Repositorio del taller',
    communityEyebrow: 'Comunidad',
    volunteering: 'Voluntariado'
  },
  blog: {
    pageTitle: 'Blog',
    eyebrow: '03 Blog',
    lead: 'Notas sobre IA, aprendizaje adversario, JavaScript y visualización de datos.',
    languageNote: '',
    inSpanish: '',
    search: 'Buscar',
    searchPlaceholder: 'Título o categoría',
    loading: 'Cargando artículos...',
    empty: 'No hay artículos que coincidan.',
    back: 'Volver al blog',
    notFound: 'Artículo no encontrado',
    loadingPost: 'Cargando...'
  },
  awards: {
    pageTitle: 'Premios',
    eyebrow: '04 Premios',
    title: 'Premios y reconocimientos',
    lead: 'Reconocimientos académicos, de investigación y a proyectos, del ciclo formativo al máster.',
    total: 'Reconocimientos',
    academic: 'Académicos',
    categories: {
      academic: 'Académico',
      research: 'Investigación',
      project: 'Proyecto'
    } satisfies Record<AwardCategory_t, string>
  },
  cv: {
    eyebrow: '05 Curriculum vitae',
    experienceEyebrow: 'Trayectoria',
    experience: 'Experiencia',
    educationEyebrow: 'Formación',
    education: 'Educación',
    skillsEyebrow: 'Stack',
    skills: 'Habilidades',
    awardsEyebrow: 'Reconocimientos',
    awards: 'Premios',
    awardsLink: 'Detalle de los premios',
    certificationsEyebrow: 'Formación continua',
    certifications: 'Certificaciones',
    source: 'Código LaTeX del CV'
  }
};

export type Ui_t = typeof es;

const en: Ui_t = {
  layout: {
    skipLink: 'Skip to content',
    menu: 'Menu',
    close: 'Close',
    navLabel: 'Main',
    langLabel: 'Language',
    contact: 'Contact',
    online: 'Elsewhere',
    location: 'Location'
  },
  nav: {
    projects: 'Projects',
    workshops: 'Workshops',
    blog: 'Blog',
    awards: 'Awards',
    cv: 'CV'
  },
  cards: {
    technologies: 'Technologies',
    topics: 'Topics'
  },
  home: {
    viewProjects: 'View projects',
    downloadCv: 'Download CV',
    focus: [
      {
        label: 'Development',
        text: 'End-to-end SaaS products: backend, frontend, authentication and payments.'
      },
      {
        label: 'Cloud',
        text: 'Infrastructure as code, CI/CD and observability on AWS.'
      },
      {
        label: 'Security',
        text: 'Hardening, WAF, pentesting and supply chain security.'
      },
      { label: 'AI', text: 'GANs, generative AI, RAG and adversarial learning.' }
    ],
    projectsEyebrow: '01 Projects',
    projectsTitle: 'Featured projects',
    projectsLink: 'All projects',
    workshopsEyebrow: '02 Workshops',
    workshopsTitle: 'Workshops and talks',
    workshopsLink: 'All workshops',
    blogEyebrow: '03 Blog',
    blogTitle: 'Latest posts',
    blogLink: 'All posts',
    awardsEyebrow: '04 Awards',
    awardsTitle: 'Awards',
    awardsLink: 'All awards'
  },
  projects: {
    pageTitle: 'Projects',
    eyebrow: '01 Projects',
    title: 'Projects',
    lead: 'Award-winning academic work, research and personal projects. The code is on GitHub.',
    researchEyebrow: 'Research',
    publications: 'Publications',
    moreOnGithub: 'More on GitHub'
  },
  workshops: {
    pageTitle: 'Workshops',
    eyebrow: '02 Workshops',
    title: 'Workshops and talks',
    lead: 'Materials from the workshops I teach with Google Developer Groups Jaén: slides, examples and ready-to-use environments. The materials are in Spanish.',
    seriesTitle: 'Introduction to AI with high-efficiency containers',
    repo: 'Workshop repository',
    communityEyebrow: 'Community',
    volunteering: 'Volunteering'
  },
  blog: {
    pageTitle: 'Blog',
    eyebrow: '03 Blog',
    lead: 'Notes on AI, adversarial learning, JavaScript and data visualization.',
    languageNote: 'Posts without an English version are shown in Spanish.',
    inSpanish: 'In Spanish',
    search: 'Search',
    searchPlaceholder: 'Title or category',
    loading: 'Loading posts...',
    empty: 'No posts match your search.',
    back: 'Back to the blog',
    notFound: 'Post not found',
    loadingPost: 'Loading...'
  },
  awards: {
    pageTitle: 'Awards',
    eyebrow: '04 Awards',
    title: 'Awards and recognition',
    lead: 'Academic, research and project awards, from my vocational diploma to my Master’s degree.',
    total: 'Awards',
    academic: 'Academic',
    categories: {
      academic: 'Academic',
      research: 'Research',
      project: 'Project'
    }
  },
  cv: {
    eyebrow: '05 Curriculum vitae',
    experienceEyebrow: 'Career',
    experience: 'Experience',
    educationEyebrow: 'Background',
    education: 'Education',
    skillsEyebrow: 'Stack',
    skills: 'Skills',
    awardsEyebrow: 'Recognition',
    awards: 'Awards',
    awardsLink: 'Award details',
    certificationsEyebrow: 'Ongoing learning',
    certifications: 'Certifications',
    source: 'LaTeX source of the CV'
  }
};

export const UI: Record<Lang_t, Ui_t> = { es, en };

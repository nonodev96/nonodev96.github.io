import type {
  AwardCategory_t,
  TalkKind_t
} from '@app/portfolio/portfolio.data';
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
    location: 'Ubicación',
    newTab: ' (se abre en una pestaña nueva)'
  },
  nav: {
    projects: 'Proyectos',
    workshops: 'Charlas',
    blog: 'Blog',
    awards: 'Premios',
    cv: 'CV',
    tools: 'Herramientas'
  },
  cards: {
    technologies: 'Tecnologías',
    topics: 'Temas',
    slides: 'Diapositivas',
    video: 'Vídeo',
    kinds: { Charla: 'Charla', Taller: 'Taller' } satisfies Record<
      TalkKind_t,
      string
    >
  },
  home: {
    viewProjects: 'Ver proyectos',
    viewCv: 'Ver CV',
    focusTitle: 'Áreas de trabajo',
    description:
      'Portfolio de Antonio Mudarra Machuca (nonodev96), ingeniero de software full-stack, cloud e IA en Jaén. Proyectos, charlas, blog, premios y CV.',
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
      {
        label: 'IA',
        text: 'GANs, IA generativa, RAG y aprendizaje adversario.'
      }
    ],
    projectsEyebrow: '01 Proyectos',
    projectsTitle: 'Proyectos destacados',
    projectsLink: 'Todos los proyectos',
    workshopsEyebrow: '02 Charlas',
    workshopsTitle: 'Charlas y talleres',
    workshopsLink: 'Todas las charlas',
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
    description:
      'Proyectos de Antonio Mudarra: trabajos académicos premiados, investigación en IA y ciberseguridad, y proyectos personales con el código en GitHub.',
    researchEyebrow: 'Investigación',
    publications: 'Publicaciones',
    moreOnGithub: 'Más en GitHub',
    listTitle: 'Listado de proyectos'
  },
  workshops: {
    pageTitle: 'Charlas y talleres',
    eyebrow: '02 Charlas',
    title: 'Charlas y talleres',
    lead: 'Ponencias y talleres con Google Developer Groups Jaén, con sus diapositivas, vídeos y material para seguirlos por tu cuenta.',
    description:
      'Charlas y talleres de Antonio Mudarra con Google Developer Groups Jaén: diapositivas, vídeos, ejemplos y entornos listos para usar.',
    all: 'Todas',
    filterLabel: 'Filtrar por tipo',
    listTitle: 'Listado de charlas y talleres',
    repo: 'Repositorio de los talleres',
    communityEyebrow: 'Comunidad',
    volunteering: 'Voluntariado'
  },
  slides: {
    back: 'Charlas',
    scheme: 'Claro / oscuro',
    toggleScheme: 'Cambiar entre modo claro y oscuro',
    fullscreen: 'Pantalla completa',
    error: 'No se ha podido cargar la presentación. Recarga la página.'
  },
  blog: {
    pageTitle: 'Blog de IA, seguridad y desarrollo',
    eyebrow: '03 Blog',
    lead: 'Notas sobre IA, aprendizaje adversario, JavaScript y visualización de datos.',
    description:
      'Artículos de Antonio Mudarra sobre inteligencia artificial, aprendizaje adversario, ciberseguridad, JavaScript y visualización de datos.',
    languageNote: '',
    inSpanish: '',
    search: 'Buscar',
    searchPlaceholder: 'Título, resumen o etiqueta',
    loading: 'Cargando artículos...',
    empty: 'No hay artículos que coincidan.',
    back: 'Volver al blog',
    notFound: 'Artículo no encontrado',
    loadingPost: 'Cargando...',
    topics: 'Temas',
    allTopics: 'Todos',
    post: 'artículo',
    posts: 'artículos',
    inTopic: 'en',
    minRead: 'min de lectura',
    updated: 'actualizado el',
    related: 'Seguir leyendo',
    tagsLabel: 'Etiquetas',
    viewTopic: 'Ver artículos de',
    listTitle: 'Artículos',
    foundOne: '1 artículo encontrado',
    foundMany: 'artículos encontrados',
    codeBlock: 'Bloque de código',
    table: 'Tabla',
    formula: 'Fórmula',
    comments: 'Comentarios',
    commentsHelp:
      'Los comentarios se guardan en GitHub y hace falta una cuenta para escribir. Al abrirlos se carga giscus.app.',
    openComments: 'Ver los comentarios'
  },
  search: {
    pageTitle: 'Buscar en la web',
    eyebrow: 'Buscador',
    title: 'Buscar',
    lead: 'Busca en los artículos completos, las charlas, los proyectos, el CV y las herramientas.',
    description:
      'Buscador de la web de Antonio Mudarra: artículos completos, charlas, proyectos, CV y herramientas para PDF, imágenes, códigos QR y contraseñas.',
    label: 'Qué buscas',
    help: 'Salen las páginas que tienen todas las palabras. Las tildes y las mayúsculas dan igual.',
    placeholder: 'PyTorch, unir PDF, Docker...',
    result: 'resultado',
    results: 'resultados',
    loading: 'Buscando...',
    error: 'No se ha podido cargar el buscador. Recarga la página.',
    empty: 'No hay nada con esas palabras. Prueba con menos o con otras.',
    resultsTitle: 'Resultados',
    sectionsTitle: 'O ve directamente a una sección'
  },
  awards: {
    pageTitle: 'Premios',
    eyebrow: '04 Premios',
    title: 'Premios y reconocimientos',
    lead: 'Reconocimientos académicos, de investigación y a proyectos, del ciclo formativo al máster.',
    description:
      'Premios y reconocimientos de Antonio Mudarra: académicos, de investigación y a proyectos, del ciclo formativo al máster en Seguridad Informática.',
    total: 'Reconocimientos',
    academic: 'Académicos',
    categories: {
      academic: 'Académico',
      research: 'Investigación',
      project: 'Proyecto'
    } satisfies Record<AwardCategory_t, string>
  },
  cv: {
    pageTitle: 'CV de ingeniero full-stack, cloud e IA',
    eyebrow: '05 Curriculum vitae',
    experienceEyebrow: 'Trayectoria',
    description:
      'CV de Antonio Mudarra Machuca, ingeniero de software full-stack, cloud e IA y máster en Seguridad Informática. Experiencia, proyectos, formación y habilidades.',
    experience: 'Experiencia',
    projectsEyebrow: 'Selección',
    projects: 'Proyectos y publicación',
    projectsLink: 'Todos los proyectos',
    educationEyebrow: 'Formación',
    education: 'Educación',
    skillsEyebrow: 'Stack',
    skills: 'Habilidades',
    awardsEyebrow: 'Reconocimientos',
    awards: 'Premios',
    awardsLink: 'Detalle de los premios',
    certificationsEyebrow: 'Formación continua',
    certifications: 'Certificaciones',
    additionalEyebrow: 'Además',
    additional: 'Idiomas y más'
  },
  contact: {
    write: 'Escríbeme',
    help: '¿No se ha abierto tu programa de correo?',
    copy: 'Copiar la dirección',
    copied: 'Dirección copiada.',
    error: 'No se ha podido copiar la dirección.'
  },
  notFound: {
    pageTitle: 'Página no encontrada',
    eyebrow: 'Error 404',
    title: 'Esta página no existe',
    lead: 'Puede que el enlace esté roto o que la página haya cambiado de sitio.',
    requested: 'Dirección:',
    home: 'Ir al inicio',
    linksTitle: 'Quizá buscabas',
    links: {
      projects: 'Trabajos académicos premiados, investigación y proyectos personales.',
      blog: 'Artículos sobre IA, seguridad y desarrollo.',
      cv: 'Experiencia, formación y habilidades.'
    }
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
    location: 'Location',
    newTab: ' (opens in a new tab)'
  },
  nav: {
    projects: 'Projects',
    workshops: 'Talks',
    blog: 'Blog',
    awards: 'Awards',
    cv: 'CV',
    tools: 'Tools'
  },
  cards: {
    technologies: 'Technologies',
    topics: 'Topics',
    slides: 'Slides',
    video: 'Video',
    kinds: { Charla: 'Talk', Taller: 'Workshop' }
  },
  home: {
    viewProjects: 'View projects',
    viewCv: 'View CV',
    focusTitle: 'Focus areas',
    description:
      'Portfolio of Antonio Mudarra Machuca (nonodev96), full-stack, cloud and AI software engineer in Jaén, Spain. Projects, talks, blog, awards and CV.',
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
      {
        label: 'AI',
        text: 'GANs, generative AI, RAG and adversarial learning.'
      }
    ],
    projectsEyebrow: '01 Projects',
    projectsTitle: 'Featured projects',
    projectsLink: 'All projects',
    workshopsEyebrow: '02 Talks',
    workshopsTitle: 'Talks and workshops',
    workshopsLink: 'All talks',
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
    description:
      'Projects by Antonio Mudarra: award-winning academic work, research on AI and cybersecurity, and personal projects with their code on GitHub.',
    researchEyebrow: 'Research',
    publications: 'Publications',
    moreOnGithub: 'More on GitHub',
    listTitle: 'Project list'
  },
  workshops: {
    pageTitle: 'Talks and workshops',
    eyebrow: '02 Talks',
    title: 'Talks and workshops',
    lead: 'Talks and workshops with Google Developer Groups Jaén, with slides, videos and materials to follow along on your own. The materials are in Spanish.',
    description:
      'Talks and workshops by Antonio Mudarra with Google Developer Groups Jaén: slides, videos, examples and ready-to-use environments.',
    all: 'All',
    filterLabel: 'Filter by type',
    listTitle: 'List of talks and workshops',
    repo: 'Workshop repository',
    communityEyebrow: 'Community',
    volunteering: 'Volunteering'
  },
  slides: {
    back: 'Talks',
    scheme: 'Light / dark',
    toggleScheme: 'Switch between light and dark mode',
    fullscreen: 'Full screen',
    error: 'The slides could not be loaded. Reload the page.'
  },
  blog: {
    pageTitle: 'Blog on AI, security and development',
    eyebrow: '03 Blog',
    lead: 'Notes on AI, adversarial learning, JavaScript and data visualization.',
    description:
      'Posts by Antonio Mudarra on artificial intelligence, adversarial learning, cybersecurity, JavaScript and data visualization.',
    languageNote: 'Posts without an English version are shown in Spanish.',
    inSpanish: 'In Spanish',
    search: 'Search',
    searchPlaceholder: 'Title, summary or tag',
    loading: 'Loading posts...',
    empty: 'No posts match your search.',
    back: 'Back to the blog',
    notFound: 'Post not found',
    loadingPost: 'Loading...',
    topics: 'Topics',
    allTopics: 'All',
    post: 'post',
    posts: 'posts',
    inTopic: 'in',
    minRead: 'min read',
    updated: 'updated',
    related: 'Keep reading',
    tagsLabel: 'Tags',
    viewTopic: 'See posts about',
    listTitle: 'Posts',
    foundOne: '1 post found',
    foundMany: 'posts found',
    codeBlock: 'Code block',
    table: 'Table',
    formula: 'Formula',
    comments: 'Comments',
    commentsHelp:
      'Comments are stored on GitHub, and you need an account to write one. Opening them loads giscus.app.',
    openComments: 'Show the comments'
  },
  search: {
    pageTitle: 'Search this website',
    eyebrow: 'Site search',
    title: 'Search',
    lead: 'Search the full text of the articles, and the talks, projects, CV and tools.',
    description:
      'Search the website of Antonio Mudarra: full articles, talks, projects, CV and free tools for PDF files, images, QR codes and passwords.',
    label: 'What are you looking for?',
    help: 'You get the pages that contain all the words. Accents and capital letters do not matter.',
    placeholder: 'PyTorch, merge PDF, Docker...',
    result: 'result',
    results: 'results',
    loading: 'Searching...',
    error: 'The search could not be loaded. Reload the page.',
    empty: 'Nothing matches those words. Try fewer or different ones.',
    resultsTitle: 'Results',
    sectionsTitle: 'Or go straight to a section'
  },
  awards: {
    pageTitle: 'Awards',
    eyebrow: '04 Awards',
    title: 'Awards and recognition',
    lead: 'Academic, research and project awards, from my vocational diploma to my Master’s degree.',
    description:
      'Awards and recognition received by Antonio Mudarra: academic, research and project awards, from a vocational diploma to an MSc in Computer Security.',
    total: 'Awards',
    academic: 'Academic',
    categories: {
      academic: 'Academic',
      research: 'Research',
      project: 'Project'
    }
  },
  cv: {
    pageTitle: 'CV: full-stack, cloud and AI engineer',
    eyebrow: '05 Curriculum vitae',
    experienceEyebrow: 'Career',
    description:
      'CV of Antonio Mudarra Machuca, full-stack, cloud and AI software engineer with an MSc in Computer Security. Experience, projects, education and skills.',
    experience: 'Experience',
    projectsEyebrow: 'Selected work',
    projects: 'Projects and publication',
    projectsLink: 'All projects',
    educationEyebrow: 'Background',
    education: 'Education',
    skillsEyebrow: 'Stack',
    skills: 'Skills',
    awardsEyebrow: 'Recognition',
    awards: 'Awards',
    awardsLink: 'Award details',
    certificationsEyebrow: 'Ongoing learning',
    certifications: 'Certifications',
    additionalEyebrow: 'Also',
    additional: 'Languages and more'
  },
  contact: {
    write: 'Email me',
    help: 'Your email app didn’t open?',
    copy: 'Copy the address',
    copied: 'Address copied.',
    error: 'The address could not be copied.'
  },
  notFound: {
    pageTitle: 'Page not found',
    eyebrow: 'Error 404',
    title: 'This page doesn’t exist',
    lead: 'The link may be broken, or the page may have moved.',
    requested: 'Address:',
    home: 'Go to the home page',
    linksTitle: 'You may be looking for',
    links: {
      projects: 'Award-winning academic work, research and personal projects.',
      blog: 'Posts on AI, security and development.',
      cv: 'Experience, education and skills.'
    }
  }
};

export const UI: Record<Lang_t, Ui_t> = { es, en };

import type { Lang_t } from '@app/portfolio/i18n/lang';

const es = {
  label: 'Token de GitHub',
  use: 'Usar token',
  checking: 'Comprobando…',
  remove: 'Quitar',
  steps: [
    'Abre el enlace. El token ya viene con permiso solo para leer (Contents: Read-only).',
    'En «Resource owner», elige la cuenta dueña del repositorio.',
    'En «Repository access», elige «All repositories», o «Only select repositories» y el tuyo. Con «Public repositories» no se ven los privados.',
    'Pulsa «Generate token», copia el texto que empieza por github_pat_ y pégalo aquí.'
  ],
  create: 'Crear el token en GitHub',
  classic:
    '¿Prefieres uno clásico (ghp_)? Para repositorios privados tiene que llevar marcado «repo», que también permite escribir.',
  createClassic: 'Crear uno clásico',
  note: 'Solo se envía a GitHub. Se guarda en este navegador, para toda la web, hasta que pulses «Quitar», que borra también lo leído de repositorios privados. No lo pongas en un ordenador compartido.',
  ready: (repos: string) =>
    `GitHub acepta el token. Ve ${repos === '1' ? '1 repositorio privado' : `${repos} repositorios privados`}.`,
  publicOnly: {
    detailed:
      'GitHub acepta el token y tienes más peticiones, pero no ve ningún repositorio privado. Para verlos, edítalo en GitHub: en «Repository access» elige «All repositories» o el tuyo, y en «Permissions» añade «Contents».',
    classic:
      'GitHub acepta el token y tienes más peticiones, pero no ve ningún repositorio privado. Para verlos, edítalo en GitHub y marca «repo».'
  },
  accepted: 'GitHub acepta el token.',
  network:
    'No se ha podido comprobar el token porque GitHub no responde. Vuelve a intentarlo.',
  errors: {
    token:
      'GitHub no acepta el token: está mal copiado, ha caducado o se ha borrado. Cópialo entero, desde github_pat_ o ghp_.',
    noAccess:
      'El token no ve este repositorio, o la dirección está mal. Si es detallado, añade el repositorio en «Repository access». Si es clásico, marca «repo».',
    forbidden:
      'El token ve el repositorio, pero no puede leer su contenido. Si es detallado, añade «Contents: Read-only» en «Permissions». Si el repositorio es de una organización, puede que tenga que aprobar el token.'
  }
};

const en: typeof es = {
  label: 'GitHub token',
  use: 'Use token',
  checking: 'Checking…',
  remove: 'Remove',
  steps: [
    'Open the link. The token already comes with read-only permission (Contents: Read-only).',
    'In “Resource owner”, pick the account that owns the repository.',
    'In “Repository access”, pick “All repositories”, or “Only select repositories” and yours. “Public repositories” does not include private ones.',
    'Press “Generate token”, copy the text that starts with github_pat_ and paste it here.'
  ],
  create: 'Create the token on GitHub',
  classic:
    'Prefer a classic one (ghp_)? For private repositories it needs “repo” ticked, which also allows writing.',
  createClassic: 'Create a classic one',
  note: 'It is only sent to GitHub. It is kept in this browser, for the whole site, until you press “Remove”, which also deletes what was read from private repositories. Do not add it on a shared computer.',
  ready: (repos) =>
    `GitHub accepts the token. It can see ${repos === '1' ? '1 private repository' : `${repos} private repositories`}.`,
  publicOnly: {
    detailed:
      'GitHub accepts the token and you get more requests, but it cannot see any private repository. To see them, edit it on GitHub: in “Repository access” pick “All repositories” or yours, and in “Permissions” add “Contents”.',
    classic:
      'GitHub accepts the token and you get more requests, but it cannot see any private repository. To see them, edit it on GitHub and tick “repo”.'
  },
  accepted: 'GitHub accepts the token.',
  network:
    'The token could not be checked because GitHub is not responding. Try again.',
  errors: {
    token:
      'GitHub does not accept the token: it is miscopied, expired or deleted. Copy all of it, from github_pat_ or ghp_.',
    noAccess:
      'The token cannot see this repository, or the address is wrong. If it is fine-grained, add the repository in “Repository access”. If it is classic, tick “repo”.',
    forbidden:
      'The token can see the repository, but cannot read its contents. If it is fine-grained, add “Contents: Read-only” in “Permissions”. If the repository belongs to an organization, it may have to approve the token.'
  }
};

export const GITHUB_TOKEN_UI: Record<Lang_t, typeof es> = { es, en };

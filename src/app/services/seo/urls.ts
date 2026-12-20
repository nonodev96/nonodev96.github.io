/** Dominio público de la web. Las URL canónicas y de Open Graph son absolutas. */
export const SITE_URL = 'https://nonodev96.github.io';

/**
 * URL absoluta de una ruta. Las páginas pre-renderizadas son carpetas con su
 * index.html, y GitHub Pages las sirve con barra final, así que la URL
 * canónica la lleva para no apuntar a una redirección.
 */
export function absoluteUrl(path: string): string {
  const clean = path.split(/[?#]/)[0].replace(/\/+$/, '');
  return encodeURI(`${SITE_URL}${clean}/`);
}

/** Imagen de vista previa que `scripts/postbuild.mjs` genera para cada ruta. */
export function ogImagePath(path: string): string {
  const clean = path.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '');
  return `/og/${clean || 'home'}.png`;
}

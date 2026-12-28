/**
 * Pone en cada página de la web compilada una política de seguridad de contenido
 * (CSP) estricta: solo se ejecutan los scripts en línea que están en el HTML, por
 * su hash, y lo que ellos cargan ('strict-dynamic').
 *
 * Va en un <meta> porque GitHub Pages no deja configurar cabeceras HTTP. Por lo
 * mismo no se puede poner frame-ancestors, que en un <meta> no vale.
 */
import { createHash } from 'node:crypto';
import { glob, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'parse5';

const attr = (node, name) => node.attrs?.find((a) => a.name === name)?.value;

function* walk(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* walk(child);
}

const JS_TYPES = [undefined, '', 'module', 'text/javascript'];

/** Los scripts de una página que ejecuta el navegador, sin los que solo llevan datos. */
export const scriptsOf = (document) =>
  [...walk(document)].filter(
    (n) => n.nodeName === 'script' && JS_TYPES.includes(attr(n, 'type'))
  );

const textOf = (script) => script.childNodes.map((n) => n.value).join('');

export const hashOf = (code) =>
  `'sha256-${createHash('sha256').update(code).digest('base64')}'`;

/**
 * El script de la vista del orador de Reveal.js. El plugin la escribe en una
 * ventana en blanco, que hereda la CSP de la página que la abre.
 */
async function speakerViewHashes() {
  const { default: Notes } = await import('reveal.js/plugin/notes');
  let html = '';
  const view = {
    document: { write: (text) => (html += text) },
    postMessage() {}
  };
  const before = globalThis.window;
  globalThis.window = {
    open: () => view,
    addEventListener() {},
    location: { href: '' }
  };
  try {
    Notes().open();
  } catch {
    // Después de escribir la ventana busca la presentación, que aquí no hay.
  } finally {
    globalThis.window = before;
  }
  const hashes = scriptsOf(parse(html)).map((s) => hashOf(textOf(s)));
  if (!hashes.length)
    throw new Error('csp: no encuentro el script de la vista del orador');
  return hashes;
}

const policy = (hashes) =>
  [
    // https: y 'unsafe-inline' solo los usan los navegadores que no entienden
    // 'strict-dynamic' ni los hashes; los demás los ignoran. 'wasm-unsafe-eval'
    // es para los decodificadores de los editores de PDF y de imágenes.
    `script-src 'strict-dynamic' ${hashes.join(' ')} 'wasm-unsafe-eval' https: 'unsafe-inline'`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // Las reglas están en src/index.html.
    "require-trusted-types-for 'script'"
  ].join('; ');

/**
 * Los scripts externos no llevan hash: los crea uno en línea que sí, porque
 * 'strict-dynamic' no admite ni los del HTML ni un import() hecho desde él. Va al
 * final, cuando ya está leída toda la página, y el modulepreload hace que el
 * navegador los pida igual de pronto que antes.
 */
function inlineLoaders(html) {
  const sources = [];
  const rest = html.replace(
    /<script src="([^"]+)" type="module"><\/script>/g,
    (_, src) => {
      sources.push(src);
      return `<link rel="modulepreload" href="${src}">`;
    }
  );
  if (!sources.length) return html;
  const loader = `<script>${JSON.stringify(sources)}.forEach(function(src){var s=document.createElement('script');s.type='module';s.async=false;s.src=src;document.body.appendChild(s)})</script>`;
  const end = rest.lastIndexOf('</body>');
  return rest.slice(0, end) + loader + rest.slice(end);
}

export async function writeCsp(root) {
  const speakerView = await speakerViewHashes();
  let count = 0;
  for await (const file of glob('**/*.html', { cwd: root })) {
    if (file.startsWith('assets')) continue;
    const path = join(root, file);
    const html = inlineLoaders(await readFile(path, 'utf8'));
    const document = parse(html);
    const scripts = scriptsOf(document);
    // Las redirecciones no tienen scripts.
    if (!scripts.length) continue;
    const external = scripts.find((s) => attr(s, 'src'));
    if (external)
      throw new Error(
        `csp: ${file} carga ${attr(external, 'src')} fuera de la política`
      );
    for (const node of walk(document)) {
      const handler = node.attrs?.find((a) => a.name.startsWith('on'));
      if (handler)
        throw new Error(
          `csp: ${file} tiene un ${handler.name} en línea, que no se ejecutaría`
        );
    }
    const hashes = [
      ...new Set([...scripts.map((s) => hashOf(textOf(s))), ...speakerView])
    ];
    const charset = '<meta charset="utf-8">';
    if (!html.includes(charset))
      throw new Error(`csp: ${file} sin <meta charset>`);
    await writeFile(
      path,
      html.replace(
        charset,
        () =>
          `${charset}\n  <meta http-equiv="Content-Security-Policy" content="${policy(hashes)}">`
      )
    );
    count++;
  }
  return count;
}

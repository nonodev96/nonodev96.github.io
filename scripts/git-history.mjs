/**
 * Escribe /git-history.json: qué archivos cambia cada commit de este repositorio. Con
 * eso, «Visualizador de Git» lo enseña entero sin gastar una petición a GitHub por
 * commit. No lleva autores ni mensajes, que llegan de GitHub de cien en cien.
 */
import { execFile } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const MAX_BYTES = 256 * 1024 * 1024;

/** Lo mismo que da GitHub: un renombrado es borrar y añadir. Sin fusiones. */
export function parseLog(text) {
  const commits = {};
  let files;
  const parts = text.split('\0');
  for (let i = 0; i < parts.length; i++) {
    const [, sha] = /^\n?commit ([\da-f]{40,64})$/.exec(parts[i]) ?? [];
    if (sha) {
      files = commits[sha] = [];
      continue;
    }
    const kind = parts[i].trim();
    if (kind) files.push([/^[AD]$/.test(kind) ? kind : 'M', parts[++i]]);
  }
  return commits;
}

/** Devuelve cuántos commits apunta: ninguno si el clon no tiene toda la historia. */
export async function writeGitHistory(source, root) {
  const git = async (...args) =>
    (await run('git', ['-C', source, ...args], { maxBuffer: MAX_BYTES }))
      .stdout;
  let commits = {};
  try {
    if ((await git('rev-parse', '--is-shallow-repository')).trim() === 'true')
      console.warn('git-history: falta historia, se necesita un clon completo');
    else
      commits = parseLog(
        await git(
          'log',
          '-z',
          '--no-merges',
          '--no-renames',
          '--root',
          '--name-status',
          '--format=commit %H'
        )
      );
  } catch (error) {
    console.warn(`git-history: ${error.message}`);
  }
  // Vacío también se escribe, para que la página no pida algo que no existe.
  await writeFile(join(root, 'git-history.json'), JSON.stringify(commits));
  return Object.keys(commits).length;
}

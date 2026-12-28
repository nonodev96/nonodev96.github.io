/// <reference lib="webworker" />
import type {
  RegexMatch_t,
  RegexRequest_t,
  RegexResult_t
} from './regex.types';

/** Más no se pueden leer, y pintarlas todas bloquearía la página. */
const MAX_MATCHES = 1000;

function run({
  id,
  pattern,
  flags,
  text,
  replacement
}: RegexRequest_t): RegexResult_t {
  const result: RegexResult_t = {
    id,
    matches: [],
    total: 0,
    replaced: '',
    error: null
  };
  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flags);
  } catch (error) {
    return { ...result, error: (error as Error).message };
  }
  // matchAll exige la g: sin ella, y con la y, cuenta solo lo que encontraría exec.
  const found = flags.includes('g') ? text.matchAll(regex) : [regex.exec(text)];
  const names = groupNames(pattern);
  for (const match of found) {
    if (!match) break;
    result.total++;
    if (result.matches.length === MAX_MATCHES) continue;
    result.matches.push(toMatch(match, names));
  }
  result.replaced = text.replace(regex, replacement);
  return result;
}

function toMatch(match: RegExpExecArray, names: string[]): RegexMatch_t {
  return {
    start: match.index,
    end: match.index + match[0].length,
    groups: match.slice(1).map((value, i) => ({
      name: names[i] ? `${i + 1} · ${names[i]}` : String(i + 1),
      value
    }))
  };
}

/** El nombre de cada grupo, por su orden; vacío si no tiene. El navegador no lo dice. */
function groupNames(pattern: string): string[] {
  const names: string[] = [];
  // Fuera los escapes y las clases ([(]), donde un paréntesis no abre un grupo.
  const clean = pattern.replace(/\\[^]|\[(?:\\[^]|[^\]\\])*\]/g, '');
  for (const [, special, name] of clean.matchAll(/\((\?(?:<([^>=!]+)>)?)?/g)) {
    if (!special) names.push('');
    else if (name) names.push(name);
  }
  return names;
}

addEventListener('message', ({ data }: MessageEvent<RegexRequest_t>) =>
  postMessage(run(data))
);

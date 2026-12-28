import type { RevealApi, RevealPlugin } from 'reveal.js';

interface PrismLike {
  languages: Record<string, unknown>;
  highlight(code: string, grammar: unknown, language: string): string;
}

/** Líneas que se destacan en un paso; vacío: todas por igual. */
type Step = Set<number>;

/** "1-3,8|5" -> [{1,2,3,8}, {5}] */
export function parseSteps(value: string): Step[] {
  return value.split('|').map((step) => {
    const lines: Step = new Set();
    for (const range of step.split(',')) {
      const [from, to = from] = range.split('-').map((n) => Number.parseInt(n));
      for (let line = from; line <= to; line++) lines.add(line);
    }
    return lines;
  });
}

/**
 * Parte el HTML de Prism en líneas. Un token puede ocupar varias (comentarios,
 * cadenas), así que al final de cada línea se cierran sus etiquetas y se
 * vuelven a abrir en la siguiente.
 */
export function splitLines(html: string): string[] {
  const open: string[] = [];
  return html.split('\n').map((line) => {
    const start = open.join('');
    for (const [tag] of line.matchAll(/<\/?span[^>]*>/g)) {
      if (tag.startsWith('</')) open.pop();
      else open.push(tag);
    }
    return start + line + '</span>'.repeat(open.length);
  });
}

function highlight(code: HTMLElement): void {
  const prism = (globalThis as unknown as { Prism?: PrismLike }).Prism;
  const language = code.className.split(' ')[0]?.replace('language-', '');
  const text = (code.textContent ?? '').replace(/\n+$/, '');
  const grammar = prism?.languages[language];
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = grammar ? prism.highlight(text, grammar, language) : escaped;
  code.innerHTML = splitLines(html)
    .map((line) => `<span class="deck-line">${line || ' '}</span>`)
    .join('');
}

/**
 * Colorea el código de las diapositivas con el Prism de los artículos y
 * destaca líneas por pasos: ```yaml [1-3|5] enseña primero las líneas 1 a 3 y,
 * al avanzar, la 5. Sustituye al plugin `highlight` de Reveal.js, que añade
 * highlight.js entero (1 MB).
 */
export function codeSteps(): RevealPlugin {
  const blocks = new Map<HTMLElement, { steps: Step[]; marks: Element[] }>();

  const update = () => {
    for (const [code, { steps, marks }] of blocks) {
      const done = marks.filter((m) => m.classList.contains('visible')).length;
      const active = steps[done];
      code.classList.toggle('has-steps', active.size > 0);
      Array.from(code.children).forEach((line, i) =>
        line.classList.toggle('is-active', active.has(i + 1))
      );
    }
  };

  return {
    id: 'code-steps',
    // Va después del plugin de Markdown y antes de que Reveal.js cuente los pasos.
    init(deck: RevealApi) {
      const root = deck.getSlidesElement();
      for (const code of root?.querySelectorAll<HTMLElement>('pre code') ??
        []) {
        highlight(code);
        const value = code.getAttribute('data-line-numbers');
        // Al imprimir no hay pasos: se ve todo el código.
        if (!value || deck.getConfig().view === 'print') continue;
        const steps = parseSteps(value);
        // Cada paso es un fragmento vacío: Reveal.js se ocupa de avanzar y volver.
        const marks = steps.slice(1).map(() => {
          const mark = document.createElement('span');
          mark.className = 'fragment deck-step';
          return mark;
        });
        code.closest('pre')?.after(...marks);
        blocks.set(code, { steps, marks });
      }
      update();
      for (const event of [
        'ready',
        'slidechanged',
        'fragmentshown',
        'fragmenthidden'
      ]) {
        deck.on(event, update);
      }
    }
  };
}

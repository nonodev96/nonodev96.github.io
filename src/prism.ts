/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unsafe-call */

/**
 * Prism language extension
 * https://prismjs.com/extending.html
 */

// biome-ignore lint/suspicious/noExplicitAny: <explanation>
declare let Prism: any;

// Built-in TypeScript types and keywords that can appear in a type position.
// They must never be highlighted as a class name or as a function name.
const TS_BUILTIN_TYPES =
  'any|bigint|boolean|never|null|number|object|string|symbol|undefined|unknown|void';

const functionVariable = Prism.languages.typescript['function-variable'];

Prism.languages.typescript = Prism.languages.extend('typescript', {
  'class-name': [
    // export class Foo implements Bar, Baz<T>, Qux {}
    // Must run before the existing pattern, which only catches the first name.
    {
      pattern:
        /(\bimplements\s+)[\w$]+(?:\s*\.\s*[\w$]+)*(?:\s*<[^<>]*>)?(?:\s*,\s*[\w$]+(?:\s*\.\s*[\w$]+)*(?:\s*<[^<>]*>)?)*/,
      lookbehind: true,
      inside: {
        'class-name': /[\w$]+/,
        punctuation: /[.,<>]/
      }
    },

    // new Foo();
    // new Foo.Bar();
    // Must run before the existing pattern, which would split `new Foo` first.
    {
      pattern: /(\bnew\s+(?:[\w$]+\s*\.\s*)*)[\w$]+/,
      lookbehind: true
    },

    // existing pattern
    Prism.languages.typescript['class-name'],

    // constructor(private foo:Foo, bar: Bar) { }
    // function foo(): Bar {}
    // const foo = (): Bar => {};
    // foo: Bar = {};
    // foo: () => Bar;
    {
      pattern: /((?::|=>)\s*)[A-Z][\w$]*(?:\s*\.\s*[A-Z][\w$]*)*/,
      lookbehind: true
    },

    // Foo.bar(); Foo?.bar
    // A PascalCase identifier used as a namespace (static member access).
    // ALL_CAPS identifiers are left to the `constant` token.
    {
      pattern: /\b[A-Z](?=[\w$]*[a-z])[\w$]*(?=\s*\??\.\s*[\w$#])/
    },

    // import { foo, bar } from 'baz';
    {
      pattern: /(import\s*{)\s*([^}]*)/,
      lookbehind: true,
      inside: {
        'import-member': /([^,]+)/,
        punctuation: /(,)/
      }
    }
  ],

  // func: (foo: string) => void = (foo) => {};
  // Without this, `void` (or any other built-in type) used as the return type
  // of an arrow function type is mistaken for the name of a function variable.
  'function-variable': {
    ...functionVariable,
    pattern: new RegExp(
      `(?<![\\w$#])(?!(?:${TS_BUILTIN_TYPES})\\b)${functionVariable.pattern.source}`,
      functionVariable.pattern.flags
    )
  },

  keyword: [
    // existing pattern
    ...Prism.languages.typescript.keyword,

    // constructor()
    /\b(?:constructor)\b/
  ]
});

Prism.languages.ts = Prism.languages.typescript;

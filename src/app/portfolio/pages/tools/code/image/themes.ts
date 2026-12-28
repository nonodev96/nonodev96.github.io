export type ThemeKey_t = 'dark' | 'light' | 'dracula' | 'nord' | 'monokai';

/** Para qué se usa cada color. */
export type Ink_t =
  | 'text'
  | 'comment'
  | 'keyword'
  | 'string'
  | 'number'
  | 'function'
  | 'type'
  | 'property'
  | 'tag'
  | 'punctuation'
  | 'regex'
  | 'inserted'
  | 'deleted';

export interface Theme_t extends Record<Ink_t, string> {
  background: string;
  /** Números de línea y título. */
  muted: string;
}

export const THEMES: Record<ThemeKey_t, Theme_t> = {
  // Los colores del código de los artículos (src/scss/prism-theme.scss).
  dark: {
    background: '#1e1e1e',
    muted: '#8c8c8c',
    text: '#d4d4d4',
    comment: '#6a9955',
    keyword: '#c586c0',
    string: '#ce9178',
    number: '#b5cea8',
    function: '#dcdcaa',
    type: '#4ec9b0',
    property: '#9cdcfe',
    tag: '#569cd6',
    punctuation: '#d4d4d4',
    regex: '#d16969',
    inserted: '#8fce00',
    deleted: '#f48771'
  },
  light: {
    background: '#ffffff',
    muted: '#6e7781',
    text: '#1f2328',
    comment: '#59636e',
    keyword: '#cf222e',
    string: '#0a3069',
    number: '#0550ae',
    function: '#6639ba',
    type: '#953800',
    property: '#0550ae',
    tag: '#116329',
    punctuation: '#1f2328',
    regex: '#116329',
    inserted: '#116329',
    deleted: '#82071e'
  },
  dracula: {
    background: '#282a36',
    muted: '#8b93b8',
    text: '#f8f8f2',
    comment: '#8b93b8',
    keyword: '#ff79c6',
    string: '#f1fa8c',
    number: '#bd93f9',
    function: '#50fa7b',
    type: '#8be9fd',
    property: '#66d9ef',
    tag: '#ff79c6',
    punctuation: '#f8f8f2',
    regex: '#ffb86c',
    inserted: '#50fa7b',
    deleted: '#ff5555'
  },
  nord: {
    background: '#2e3440',
    muted: '#8f9bb3',
    text: '#d8dee9',
    comment: '#8f9bb3',
    keyword: '#81a1c1',
    string: '#a3be8c',
    number: '#b48ead',
    function: '#88c0d0',
    type: '#8fbcbb',
    property: '#d8dee9',
    tag: '#81a1c1',
    punctuation: '#eceff4',
    regex: '#ebcb8b',
    inserted: '#a3be8c',
    deleted: '#d57780'
  },
  monokai: {
    background: '#272822',
    muted: '#90908a',
    text: '#f8f8f2',
    comment: '#90907a',
    keyword: '#f92672',
    string: '#e6db74',
    number: '#ae81ff',
    function: '#a6e22e',
    type: '#66d9ef',
    property: '#f8f8f2',
    tag: '#f92672',
    punctuation: '#f8f8f2',
    regex: '#e6db74',
    inserted: '#a6e22e',
    deleted: '#f92672'
  }
};

export const THEME_KEYS = Object.keys(THEMES) as ThemeKey_t[];

/** El color de cada tipo de token de Prism. Los que faltan heredan el de fuera. */
export const INKS: Record<string, Ink_t> = {
  comment: 'comment',
  prolog: 'comment',
  doctype: 'comment',
  cdata: 'comment',
  shebang: 'comment',
  keyword: 'keyword',
  atrule: 'keyword',
  important: 'keyword',
  directive: 'keyword',
  instruction: 'keyword',
  rule: 'keyword',
  string: 'string',
  char: 'string',
  'attr-value': 'string',
  'template-string': 'string',
  'code-snippet': 'string',
  url: 'string',
  value: 'string',
  number: 'number',
  boolean: 'number',
  constant: 'number',
  symbol: 'number',
  nil: 'number',
  null: 'number',
  function: 'function',
  'function-name': 'function',
  'function-variable': 'function',
  'class-name': 'type',
  builtin: 'type',
  namespace: 'type',
  annotation: 'type',
  decorator: 'type',
  property: 'property',
  'literal-property': 'property',
  'attr-name': 'property',
  variable: 'property',
  parameter: 'property',
  key: 'property',
  tag: 'tag',
  selector: 'tag',
  section: 'tag',
  title: 'tag',
  table: 'tag',
  punctuation: 'punctuation',
  operator: 'punctuation',
  interpolation: 'text',
  regex: 'regex',
  'regex-source': 'regex',
  inserted: 'inserted',
  'inserted-sign': 'inserted',
  deleted: 'deleted',
  'deleted-sign': 'deleted'
};

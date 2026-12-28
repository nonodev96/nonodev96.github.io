import type { JsonNode_t } from './json';

/* ------------------------------------------------------------------ YAML */

/** Valores de JavaScript que conservan el orden de las claves y los enteros largos. */
function toValue(node: JsonNode_t): unknown {
  switch (node.type) {
    case 'object':
      return new Map(
        node.entries.map(({ key, value }) => [key, toValue(value)])
      );
    case 'array':
      return node.items.map(toValue);
    case 'number': {
      const value = Number(node.raw);
      const long = /^-?\d+$/.test(node.raw) && !Number.isSafeInteger(value);
      return long ? BigInt(node.raw) : value;
    }
    case 'null':
      return null;
    default:
      return node.value;
  }
}

/** La librería solo se descarga al convertir a YAML. */
export async function toYaml(node: JsonNode_t): Promise<string> {
  const { stringify } = await import('yaml');
  // Sin anclas: dos partes iguales se escriben dos veces, como en el JSON.
  return stringify(toValue(node), {
    aliasDuplicateObjects: false,
    lineWidth: 0
  });
}

/* ------------------------------------------------------------------- CSV */

const text = (node: JsonNode_t | undefined): string => {
  if (!node || node.type === 'null') return '';
  if (node.type === 'number') return node.raw;
  if (node.type === 'string' || node.type === 'boolean')
    return String(node.value);
  return compact(node);
};

const compact = (node: JsonNode_t): string => {
  if (node.type === 'object') {
    return `{${node.entries.map(({ raw, value }) => `${raw}:${compact(value)}`).join(',')}}`;
  }
  if (node.type === 'array') return `[${node.items.map(compact).join(',')}]`;
  if (node.type === 'null') return 'null';
  return node.type === 'boolean' ? String(node.value) : node.raw;
};

/**
 * Una fila por elemento de la lista y una columna por clave. Los objetos de dentro
 * se reparten en columnas (`dirección.ciudad`) y las listas quedan como JSON.
 */
export function toRows(root: JsonNode_t): {
  header: string[];
  rows: string[][];
} {
  const items = root.type === 'array' ? root.items : [root];
  if (items.length && items.every((item) => item.type === 'array')) {
    const lists = items.map((item) =>
      item.type === 'array' ? item.items.map(text) : []
    );
    const [header = [], ...rows] = lists;
    return { header, rows };
  }
  const columns = new Map<string, number>();
  const records = items.map((item) => {
    const cells: string[] = [];
    const put = (name: string, node: JsonNode_t): void => {
      if (node.type === 'object' && node.entries.length) {
        for (const { key, value } of node.entries)
          put(name ? `${name}.${key}` : key, value);
        return;
      }
      if (!name && node.type === 'object') return;
      const column = name || 'value';
      if (!columns.has(column)) columns.set(column, columns.size);
      cells[columns.get(column)!] = text(node);
    };
    put('', item);
    return cells;
  });
  return {
    header: [...columns.keys()],
    rows: records.map((cells) =>
      Array.from({ length: columns.size }, (_, i) => cells[i] ?? '')
    )
  };
}

/* ------------------------------------------------------------ TypeScript */

/** Lo que se ha visto en un mismo sitio, sumando todos los elementos de una lista. */
interface Shape_t {
  primitives: Set<'string' | 'number' | 'boolean' | 'null'>;
  objects: number;
  keys: Map<string, { seen: number; shape: Shape_t }>;
  arrays: number;
  items: Shape_t | null;
}

const newShape = (): Shape_t => ({
  primitives: new Set(),
  objects: 0,
  keys: new Map(),
  arrays: 0,
  items: null
});

function observe(shape: Shape_t, node: JsonNode_t): void {
  if (node.type === 'object') {
    shape.objects++;
    for (const [key, value] of new Map(
      node.entries.map((entry) => [entry.key, entry.value])
    )) {
      let known = shape.keys.get(key);
      if (!known) shape.keys.set(key, (known = { seen: 0, shape: newShape() }));
      known.seen++;
      observe(known.shape, value);
    }
  } else if (node.type === 'array') {
    shape.arrays++;
    shape.items ??= newShape();
    for (const item of node.items) observe(shape.items, item);
  } else {
    shape.primitives.add(node.type);
  }
}

const pascal = (key: string): string => {
  const name = (
    key
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .match(/[A-Za-z0-9]+/g) ?? []
  )
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join('');
  return /^[A-Za-z]/.test(name) ? name : `Type${name}`;
};

/** Interfaces de TypeScript que describen el JSON. */
export function toTypeScript(root: JsonNode_t, rootName = 'Root'): string {
  const shape = newShape();
  observe(shape, root);
  /** Cuerpo de cada interfaz, por su nombre, en el orden en que se necesitan. */
  const bodies = new Map<string, string>();

  const objectType = (own: Shape_t, wanted: string): string => {
    let name = wanted;
    for (let n = 2; bodies.has(name); n++) name = `${wanted}${n}`;
    // Reserva el nombre y el sitio antes de escribir lo de dentro.
    bodies.set(name, '');
    const lines = [...own.keys].map(([key, { seen, shape: value }]) => {
      const label = /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
      return `  ${label}${seen < own.objects ? '?' : ''}: ${typeOf(value, pascal(key))};\n`;
    });
    const body = `{\n${lines.join('')}}`;
    const twin = [...bodies].find(
      ([other, text]) => other !== name && text === body
    );
    if (twin) {
      bodies.delete(name);
      return twin[0];
    }
    bodies.set(name, body);
    return name;
  };

  const typeOf = (own: Shape_t, name: string): string => {
    const types: string[] = [];
    if (own.objects) {
      types.push(
        own.keys.size ? objectType(own, name) : 'Record<string, unknown>'
      );
    }
    if (own.arrays) {
      const item = own.items ? typeOf(own.items, `${name}Item`) : 'unknown';
      types.push(item.includes(' | ') ? `(${item})[]` : `${item}[]`);
    }
    for (const type of ['string', 'number', 'boolean', 'null'] as const) {
      if (own.primitives.has(type)) types.push(type);
    }
    return types.join(' | ') || 'unknown';
  };

  const type = typeOf(
    shape,
    root.type === 'object' ? rootName : `${rootName}Value`
  );
  const interfaces = [...bodies].map(
    ([name, body]) => `export interface ${name} ${body}\n`
  );
  if (type !== rootName)
    interfaces.unshift(`export type ${rootName} = ${type};\n`);
  return interfaces.join('\n');
}

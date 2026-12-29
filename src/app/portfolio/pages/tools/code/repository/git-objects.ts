/**
 * Lee los objetos de Git (commits y carpetas) de la carpeta .git. Es propio porque
 * isomorphic-git, además de ocupar mucho más, tarda más de diez veces más en
 * comparar los commits de un repositorio grande. El formato está en
 * https://git-scm.com/docs/gitformat-pack
 */
import { unzlibSync } from 'fflate';

import type { GitFiles_t } from './git-files';
import { RepoError } from './repository.types';

/** Los paquetes se leen a trozos: pueden ocupar varios gigas. */
const BLOCK = 4 * 1024 * 1024;
const MAX_BLOCKS = 32;
/** Objetos ya descomprimidos que se guardan: muchos se apoyan en otro anterior. */
const MAX_CACHED = 96 * 1024 * 1024;

const COPY_OFFSET = 6;
const COPY_ID = 7;

export function readId(bytes: Uint8Array, at: number): string {
  let id = '';
  for (let i = at; i < at + 20; i++)
    id += bytes[i].toString(16).padStart(2, '0');
  return id;
}

class Pack {
  private readonly offsets = new Map<string, number>();
  /** Dónde acaba el objeto que empieza en cada posición. */
  private readonly ends = new Map<number, number>();
  private readonly blocks = new Map<number, Promise<Uint8Array>>();
  private readonly cache = new Map<number, Uint8Array>();
  private cached = 0;

  constructor(
    private readonly file: File,
    index: ArrayBuffer
  ) {
    const view = new DataView(index);
    if (view.getUint32(0) !== 0xff744f63 || view.getUint32(4) !== 2)
      throw new RepoError('unsupported');
    const bytes = new Uint8Array(index);
    const count = view.getUint32(8 + 255 * 4);
    const ids = 8 + 256 * 4;
    const small = ids + count * 24;
    const large = small + count * 4;
    const starts: number[] = [];
    for (let i = 0; i < count; i++) {
      let offset = view.getUint32(small + i * 4);
      if (offset >= 0x80000000)
        offset = Number(view.getBigUint64(large + (offset - 0x80000000) * 8));
      this.offsets.set(readId(bytes, ids + i * 20), offset);
      starts.push(offset);
    }
    starts.sort((a, b) => a - b);
    // Al final va la suma de comprobación, de 20 bytes.
    starts.forEach((start, i) => {
      this.ends.set(start, starts[i + 1] ?? file.size - 20);
    });
  }

  has(id: string): boolean {
    return this.offsets.has(id);
  }

  read(id: string): Promise<Uint8Array> {
    const offset = this.offsets.get(id);
    if (offset === undefined) throw new RepoError('incomplete');
    return this.readAt(offset);
  }

  private async readAt(offset: number): Promise<Uint8Array> {
    const known = this.cache.get(offset);
    if (known) return known;
    const end = this.ends.get(offset);
    if (end === undefined) throw new RepoError('unreadable');
    const bytes = await this.bytes(offset, end);
    let at = 0;
    let byte = bytes[at++];
    const type = (byte >> 4) & 7;
    let size = byte & 15;
    for (let scale = 16; byte & 128; scale *= 128) {
      byte = bytes[at++];
      size += (byte & 127) * scale;
    }
    let base: Uint8Array | null = null;
    if (type === COPY_OFFSET) {
      byte = bytes[at++];
      let back = byte & 127;
      while (byte & 128) {
        byte = bytes[at++];
        back = (back + 1) * 128 + (byte & 127);
      }
      base = await this.readAt(offset - back);
    } else if (type === COPY_ID) {
      base = await this.read(readId(bytes, at));
      at += 20;
    }
    let data = unzlibSync(bytes.subarray(at), { out: new Uint8Array(size) });
    if (base) data = applyDelta(base, data);
    this.keep(offset, data);
    return data;
  }

  private keep(offset: number, data: Uint8Array): void {
    this.cache.set(offset, data);
    this.cached += data.length;
    for (const [old, { length }] of this.cache) {
      if (this.cached <= MAX_CACHED) break;
      this.cache.delete(old);
      this.cached -= length;
    }
  }

  private async bytes(start: number, end: number): Promise<Uint8Array> {
    const first = Math.floor(start / BLOCK);
    const last = Math.floor((end - 1) / BLOCK);
    if (first === last)
      return (await this.block(first)).subarray(
        start - first * BLOCK,
        end - first * BLOCK
      );
    const result = new Uint8Array(end - start);
    for (let i = first; i <= last; i++) {
      const from = Math.max(start, i * BLOCK);
      const to = Math.min(end, (i + 1) * BLOCK);
      const part = (await this.block(i)).subarray(
        from - i * BLOCK,
        to - i * BLOCK
      );
      result.set(part, from - start);
    }
    return result;
  }

  private block(index: number): Promise<Uint8Array> {
    let block = this.blocks.get(index);
    // Se vuelve a poner al final: se tira el que lleva más sin usarse.
    if (block) this.blocks.delete(index);
    else
      block = this.file
        .slice(index * BLOCK, (index + 1) * BLOCK)
        .arrayBuffer()
        .then((buffer) => new Uint8Array(buffer));
    this.blocks.set(index, block);
    if (this.blocks.size > MAX_BLOCKS)
      this.blocks.delete(this.blocks.keys().next().value!);
    return block;
  }
}

/** Rehace un objeto guardado como diferencias con otro. */
function applyDelta(base: Uint8Array, delta: Uint8Array): Uint8Array {
  let at = 0;
  const size = () => {
    let value = 0;
    let byte: number;
    let scale = 1;
    do {
      byte = delta[at++];
      value += (byte & 127) * scale;
      scale *= 128;
    } while (byte & 128);
    return value;
  };
  size(); // La del original, que ya se sabe.
  const result = new Uint8Array(size());
  let end = 0;
  while (at < delta.length) {
    const order = delta[at++];
    if (order & 128) {
      let from = 0;
      let length = 0;
      for (let i = 0; i < 4; i++)
        if (order & (1 << i)) from += delta[at++] * 256 ** i;
      for (let i = 0; i < 3; i++)
        if (order & (16 << i)) length += delta[at++] * 256 ** i;
      length ||= 0x10000;
      result.set(base.subarray(from, from + length), end);
      end += length;
    } else {
      result.set(delta.subarray(at, at + order), end);
      at += order;
      end += order;
    }
  }
  return result;
}

export class GitObjects {
  private constructor(
    private readonly files: GitFiles_t,
    private readonly packs: Pack[]
  ) {}

  static async open(files: GitFiles_t): Promise<GitObjects> {
    const packs: Pack[] = [];
    for (const name of await files.list('objects/pack')) {
      if (!name.endsWith('.pack')) continue;
      const path = `objects/pack/${name}`;
      const [pack, index] = await Promise.all([
        files.get(path),
        files.get(path.replace(/pack$/, 'idx'))
      ]);
      if (pack && index) packs.push(new Pack(pack, await index.arrayBuffer()));
    }
    return new GitObjects(files, packs);
  }

  async read(id: string): Promise<Uint8Array> {
    for (const pack of this.packs) if (pack.has(id)) return pack.read(id);
    const file = await this.files.get(
      `objects/${id.slice(0, 2)}/${id.slice(2)}`
    );
    // Un clon parcial, o uno que usa los objetos de otra carpeta.
    if (!file) throw new RepoError('incomplete');
    const data = unzlibSync(new Uint8Array(await file.arrayBuffer()));
    return data.subarray(data.indexOf(0) + 1);
  }
}

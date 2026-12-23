/** Junta archivos en un ZIP. Numerados conservan el orden; si no, no pueden repetir nombre. */
export async function zipFiles(
  files: { name: string; bytes: Uint8Array }[],
  numbered = true
): Promise<Uint8Array> {
  const { zipSync } = await import('fflate');
  const digits = String(files.length).length;
  // Los PDF y las imágenes ya van comprimidos: el ZIP solo los agrupa.
  return zipSync(
    Object.fromEntries(
      files.map(({ name, bytes }, i) => [
        numbered ? `${String(i + 1).padStart(digits, '0')}-${name}` : name,
        bytes
      ])
    ),
    { level: 0 }
  );
}

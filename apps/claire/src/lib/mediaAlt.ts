/** Keep a usable alt when the editor leaves the required field blank. */
export function defaultMediaAlt(alt: unknown, filename: unknown): string | undefined {
  if (typeof alt === 'string' && alt.trim()) return alt
  if (typeof filename === 'string' && filename.trim()) return filename.trim()
  return undefined
}

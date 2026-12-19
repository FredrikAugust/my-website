export function parseAlbumSlug(value: unknown) {
  if (typeof value !== 'string') return undefined
  const slug = value.trim()
  if (!slug || slug.length > 120) return undefined
  return slug
}

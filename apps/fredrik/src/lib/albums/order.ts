export class OrderError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.name = 'OrderError'
    this.status = status
  }
}

export function parseAlbumSlug(value: unknown) {
  if (typeof value !== 'string') return undefined
  const slug = value.trim()
  if (!slug || slug.length > 120) return undefined
  return slug
}

export function parsePhotoIds(value: unknown) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new OrderError('Photo order is required')
  }
  const ids: number[] = []
  const seen = new Set<number>()
  for (const item of value) {
    const id =
      typeof item === 'number' ? item : typeof item === 'string' ? Number(item) : Number.NaN
    if (!Number.isInteger(id) || id <= 0) throw new OrderError('Photo order is invalid')
    if (seen.has(id)) throw new OrderError('Photo order has duplicates')
    seen.add(id)
    ids.push(id)
  }
  return ids
}

export function samePhotoSet(current: readonly number[], next: readonly number[]) {
  if (current.length !== next.length) return false
  const remaining = new Set(current)
  for (const id of next) {
    if (!remaining.delete(id)) return false
  }
  return remaining.size === 0
}

export function assertCompleteOrder(current: readonly number[], next: readonly number[]) {
  if (!samePhotoSet(current, next)) {
    throw new OrderError('Photo order does not match this album')
  }
}

export function ordersEqual(a: readonly number[], b: readonly number[]) {
  return a.length === b.length && a.every((id, index) => id === b[index])
}

export function coverId(cover: unknown) {
  if (typeof cover === 'number' && Number.isInteger(cover)) return cover
  if (cover && typeof cover === 'object' && 'id' in cover) {
    const id = (cover as { id: unknown }).id
    if (typeof id === 'number' && Number.isInteger(id)) return id
  }
  return undefined
}

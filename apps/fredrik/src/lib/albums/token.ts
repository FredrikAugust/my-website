import { createHash, timingSafeEqual } from 'node:crypto'

export function bearerAuthorized(header: string | null) {
  const token = process.env.FREDERIK_UPLOAD_TOKEN
  if (!token || !header?.startsWith('Bearer ')) return false
  const given = header.slice('Bearer '.length)
  if (!given) return false
  const a = createHash('sha256').update(given).digest()
  const b = createHash('sha256').update(token).digest()
  return timingSafeEqual(a, b)
}

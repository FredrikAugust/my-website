import { createHash, randomUUID } from 'node:crypto'

export const LIKE_RATE_LIMIT = 30
export const LIKE_RATE_WINDOW_MS = 10 * 60 * 1000
export const VISITOR_COOKIE = 'fm_visitor'

export type LikeTarget = 'album'
export type LikeOwner = 'album' | 'photo'

export function parseLikeTarget(value: unknown): LikeTarget {
  if (value === 'album') return value
  throw new Error('Invalid target')
}

export function parseLikeId(value: unknown) {
  const id =
    typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN
  if (!Number.isInteger(id) || id <= 0) throw new Error('Invalid target')
  return id
}

export function hashIp(ip: string, secret = process.env.PAYLOAD_SECRET || 'local-dev-secret') {
  return createHash('sha256').update(`${secret}:${ip}`).digest('hex')
}

export function newVisitorId() {
  return randomUUID()
}

const hits = new Map<string, number[]>()

export function allowLike(key: string, now = Date.now()) {
  const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < LIKE_RATE_WINDOW_MS)
  if (recent.length >= LIKE_RATE_LIMIT) {
    hits.set(key, recent)
    return false
  }
  recent.push(now)
  hits.set(key, recent)
  return true
}

export function resetLikeRateLimit() {
  hits.clear()
}

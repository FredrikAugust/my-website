export const COMMENT_NAME_MAX = 80
export const COMMENT_MESSAGE_MAX = 500
export const COMMENT_RATE_LIMIT = 5
export const COMMENT_RATE_WINDOW_MS = 10 * 60 * 1000

export type CommentTarget = 'album' | 'photo' | 'post'

export type CommentInput = {
  name: string
  message: string
  target: CommentTarget
  targetId: number
}

export function parseCommentInput(input: {
  name?: unknown
  message?: unknown
  target?: unknown
  targetId?: unknown
}): CommentInput {
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  const message = typeof input.message === 'string' ? input.message.trim() : ''
  const target =
    input.target === 'album' || input.target === 'photo' || input.target === 'post'
      ? input.target
      : null
  const targetId =
    typeof input.targetId === 'number'
      ? input.targetId
      : typeof input.targetId === 'string'
        ? Number(input.targetId)
        : Number.NaN

  if (!name || name.length > COMMENT_NAME_MAX) throw new Error('Invalid name')
  if (!message || message.length > COMMENT_MESSAGE_MAX) throw new Error('Invalid message')
  if (!target) throw new Error('Invalid target')
  if (!Number.isInteger(targetId) || targetId <= 0) throw new Error('Invalid target')

  return { name, message, target, targetId }
}

const hits = new Map<string, number[]>()

export function clientKey(headers: Headers) {
  const forwarded = headers.get('x-forwarded-for')
  const ip = forwarded?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown'
  return ip
}

export function allowComment(key: string, now = Date.now()) {
  const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < COMMENT_RATE_WINDOW_MS)
  if (recent.length >= COMMENT_RATE_LIMIT) {
    hits.set(key, recent)
    return false
  }
  recent.push(now)
  hits.set(key, recent)
  return true
}

export function resetCommentRateLimit() {
  hits.clear()
}

export function parseReorderIds(value: unknown) {
  if (!Array.isArray(value) || value.length === 0) throw new Error('Photo order is required')
  const ids = value.map((item) => {
    const id =
      typeof item === 'number' ? item : typeof item === 'string' ? Number(item) : Number.NaN
    if (!Number.isInteger(id) || id <= 0) throw new Error('Invalid photo order')
    return id
  })
  if (new Set(ids).size !== ids.length) throw new Error('Invalid photo order')
  return ids
}

export function assertSamePhotoSet(requested: number[], existing: number[]) {
  if (requested.length !== existing.length) throw new Error('Photo order does not match the album')
  const have = new Set(existing)
  for (const id of requested) {
    if (!have.has(id)) throw new Error('Photo order does not match the album')
  }
}

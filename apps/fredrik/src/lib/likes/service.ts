import type { Payload } from 'payload'
import { allowLike, hashIp, parseLikeId, parseLikeTarget, type LikeTarget } from './validate'

export type LikeState = {
  count: number
  liked: boolean
}

function relationId(value: unknown) {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value && typeof value.id === 'number') {
    return value.id
  }
  return null
}

async function resolveTarget(payload: Payload, target: LikeTarget, id: number) {
  if (target === 'album') {
    const album = await payload
      .findByID({ collection: 'albums', id, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!album || album.published === false) throw new Error('Album not found')
    return { album: album.id, photo: undefined }
  }

  const photo = await payload
    .findByID({ collection: 'photos', id, depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!photo || photo.published === false) throw new Error('Photo not found')
  return { album: undefined, photo: photo.id }
}

async function findLikes(payload: Payload, target: LikeTarget, id: number) {
  if (target === 'album') {
    return payload.find({
      collection: 'likes',
      where: { and: [{ target: { equals: 'album' } }, { album: { equals: id } }] },
      limit: 5000,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
  }
  return payload.find({
    collection: 'likes',
    where: { and: [{ target: { equals: 'photo' } }, { photo: { equals: id } }] },
    limit: 5000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
}

export async function getLikeState(
  payload: Payload,
  input: { target: unknown; targetId: unknown; visitorId: string; ip: string },
): Promise<LikeState> {
  const target = parseLikeTarget(input.target)
  const targetId = parseLikeId(input.targetId)
  await resolveTarget(payload, target, targetId)
  const ipHash = hashIp(input.ip)

  const result = await findLikes(payload, target, targetId)

  const liked = result.docs.some(
    (doc) => doc.visitorId === input.visitorId || doc.ipHash === ipHash,
  )
  return { count: result.docs.length, liked }
}

export async function toggleLike(
  payload: Payload,
  input: { target: unknown; targetId: unknown; visitorId: string; ip: string },
): Promise<LikeState> {
  const target = parseLikeTarget(input.target)
  const targetId = parseLikeId(input.targetId)
  if (!allowLike(input.ip)) throw new Error('Please wait before liking again')

  const resolved = await resolveTarget(payload, target, targetId)
  const ipHash = hashIp(input.ip)
  const existing = await findLikes(payload, target, targetId)

  const own = existing.docs.find((doc) => doc.visitorId === input.visitorId)
  if (own) {
    await payload.delete({ collection: 'likes', id: own.id, overrideAccess: true })
    return { count: existing.docs.length - 1, liked: false }
  }

  const sameIp = existing.docs.find((doc) => doc.ipHash === ipHash)
  if (sameIp) return { count: existing.docs.length, liked: true }

  try {
    await payload.create({
      collection: 'likes',
      data: {
        target,
        album: resolved.album,
        photo: resolved.photo,
        visitorId: input.visitorId,
        ipHash,
      },
      overrideAccess: true,
    })
  } catch {
    const again = await getLikeState(payload, input)
    return again
  }

  return { count: existing.docs.length + 1, liked: true }
}

export async function deleteLikesFor(payload: Payload, target: LikeTarget, id: number) {
  await payload.delete({
    collection: 'likes',
    where: target === 'album' ? { album: { equals: id } } : { photo: { equals: id } },
    overrideAccess: true,
  })
}

export function likeRelationId(value: unknown) {
  return relationId(value)
}

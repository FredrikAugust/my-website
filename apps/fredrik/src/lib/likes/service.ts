import type { Payload } from 'payload'
import {
  allowLike,
  hashIp,
  parseLikeId,
  parseLikeTarget,
  type LikeOwner,
  type LikeTarget,
} from './validate'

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

async function resolveAlbum(payload: Payload, id: number) {
  const album = await payload
    .findByID({ collection: 'albums', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!album || album.published === false) throw new Error('Album not found')
  return album.id
}

async function findAlbumLikes(payload: Payload, id: number) {
  return payload.find({
    collection: 'likes',
    where: { and: [{ target: { equals: 'album' } }, { album: { equals: id } }] },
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
  parseLikeTarget(input.target)
  const targetId = parseLikeId(input.targetId)
  await resolveAlbum(payload, targetId)
  const ipHash = hashIp(input.ip)

  const result = await findAlbumLikes(payload, targetId)

  const liked = result.docs.some(
    (doc) => doc.visitorId === input.visitorId || doc.ipHash === ipHash,
  )
  return { count: result.docs.length, liked }
}

export async function toggleLike(
  payload: Payload,
  input: { target: unknown; targetId: unknown; visitorId: string; ip: string },
): Promise<LikeState> {
  const target: LikeTarget = parseLikeTarget(input.target)
  const targetId = parseLikeId(input.targetId)
  if (!allowLike(input.ip)) throw new Error('Please wait before liking again')

  const albumId = await resolveAlbum(payload, targetId)
  const ipHash = hashIp(input.ip)
  const existing = await findAlbumLikes(payload, targetId)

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
        album: albumId,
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

export async function deleteLikesFor(payload: Payload, target: LikeOwner, id: number) {
  await payload.delete({
    collection: 'likes',
    where: target === 'album' ? { album: { equals: id } } : { photo: { equals: id } },
    overrideAccess: true,
  })
}

export function likeRelationId(value: unknown) {
  return relationId(value)
}

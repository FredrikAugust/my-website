import { verifyTurnstile } from '../turnstile'
import type { Payload } from 'payload'
import { allowComment, parseCommentInput, type CommentInput, type CommentTarget } from './validate'

export type PublicComment = {
  id: number
  name: string
  message: string
  createdAt: string
}

function relationId(value: unknown) {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value && typeof value.id === 'number') {
    return value.id
  }
  return null
}

async function revalidate(path: string) {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath(path)
  } catch {
    // Tests and the CLI run outside a Next.js request.
  }
}

async function resolveTarget(payload: Payload, input: CommentInput) {
  if (input.target === 'album') {
    const album = await payload
      .findByID({
        collection: 'albums',
        id: input.targetId,
        depth: 0,
        overrideAccess: true,
      })
      .catch(() => null)
    if (!album || album.published === false) throw new Error('Album not found')
    return { album: album.id, photo: undefined, post: undefined, path: `/album/${album.slug}` }
  }

  if (input.target === 'photo') {
    const photo = await payload
      .findByID({
        collection: 'photos',
        id: input.targetId,
        depth: 1,
        overrideAccess: true,
      })
      .catch(() => null)
    if (!photo || photo.published === false) throw new Error('Photo not found')
    const album = photo.album
    const slug = typeof album === 'object' && album ? album.slug : null
    if (!slug) throw new Error('Photo not found')
    return { album: undefined, photo: photo.id, post: undefined, path: `/album/${slug}` }
  }

  const post = await payload
    .findByID({
      collection: 'blog',
      id: input.targetId,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!post || post._status !== 'published') throw new Error('Post not found')
  return { album: undefined, photo: undefined, post: post.id, path: `/blog/${post.slug}` }
}

export async function listComments(
  payload: Payload,
  target: CommentTarget,
  ids: number[],
): Promise<Map<number, PublicComment[]>> {
  const grouped = new Map<number, PublicComment[]>()
  if (ids.length === 0) return grouped

  const relation = target === 'album' ? 'album' : target === 'photo' ? 'photo' : 'post'
  const result = await payload.find({
    collection: 'comments',
    where: { and: [{ target: { equals: target } }, { [relation]: { in: ids } }] },
    sort: 'createdAt',
    limit: 2000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })

  for (const doc of result.docs) {
    const id =
      target === 'album'
        ? relationId(doc.album)
        : target === 'photo'
          ? relationId(doc.photo)
          : relationId(doc.post)
    if (id == null) continue
    const list = grouped.get(id) ?? []
    list.push({
      id: doc.id,
      name: doc.name,
      message: doc.message,
      createdAt: doc.createdAt,
    })
    grouped.set(id, list)
  }
  return grouped
}

export async function createComment(
  payload: Payload,
  input: {
    name?: unknown
    message?: unknown
    target?: unknown
    targetId?: unknown
    token?: unknown
    ip: string
  },
) {
  const parsed = parseCommentInput(input)
  if (parsed.target === 'photo') throw new Error('Invalid target')
  if (!allowComment(input.ip)) throw new Error('Please wait before posting another comment')

  const token = typeof input.token === 'string' ? input.token : ''
  const valid = await verifyTurnstile(token)
  if (!valid) throw new Error('Turnstile verification failed')

  const resolved = await resolveTarget(payload, parsed)
  const created = await payload.create({
    collection: 'comments',
    data: {
      name: parsed.name,
      message: parsed.message,
      target: parsed.target,
      album: resolved.album,
      photo: resolved.photo,
      post: resolved.post,
    },
    overrideAccess: true,
  })

  await revalidate(resolved.path)

  return {
    comment: {
      id: created.id,
      name: created.name,
      message: created.message,
      createdAt: created.createdAt,
    } satisfies PublicComment,
    path: resolved.path,
  }
}

export async function deleteCommentById(payload: Payload, id: number) {
  const existing = await payload
    .findByID({
      collection: 'comments',
      id,
      depth: 1,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!existing) throw new Error('Comment not found')

  await payload.delete({
    collection: 'comments',
    id,
    overrideAccess: true,
  })

  let path: string | undefined
  if (existing.target === 'album') {
    const albumId = relationId(existing.album)
    if (albumId) {
      const album = await payload
        .findByID({ collection: 'albums', id: albumId, depth: 0, overrideAccess: true })
        .catch(() => null)
      if (album?.slug) path = `/album/${album.slug}`
    }
  } else if (existing.target === 'photo') {
    const photoId = relationId(existing.photo)
    if (photoId) {
      const photo = await payload
        .findByID({ collection: 'photos', id: photoId, depth: 1, overrideAccess: true })
        .catch(() => null)
      const album = photo?.album
      const slug = typeof album === 'object' && album ? album.slug : null
      if (slug) path = `/album/${slug}`
    }
  } else if (existing.target === 'post') {
    const postId = relationId(existing.post)
    if (postId) {
      const post = await payload
        .findByID({ collection: 'blog', id: postId, depth: 0, overrideAccess: true })
        .catch(() => null)
      if (post?.slug) path = `/blog/${post.slug}`
    }
  }

  if (path) await revalidate(path)

  return { path }
}

export async function deleteCommentsFor(payload: Payload, target: CommentTarget, id: number) {
  const relation = target === 'album' ? 'album' : target === 'photo' ? 'photo' : 'post'
  await payload.delete({
    collection: 'comments',
    where: { [relation]: { equals: id } },
    overrideAccess: true,
  })
}

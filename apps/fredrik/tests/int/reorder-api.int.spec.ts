import { GET as getPhotos } from '../../src/app/(frontend)/api/albums/photos/route'
import { POST as postReorder } from '../../src/app/(frontend)/api/albums/reorder/route'
import { describe, expect, it } from 'vitest'

describe('album reorder API auth', () => {
  it('rejects unsigned photo list and reorder requests', async () => {
    const previous = process.env.FREDERIK_UPLOAD_TOKEN
    process.env.FREDERIK_UPLOAD_TOKEN = 'reorder-test-token'
    try {
      const list = await getPhotos(new Request('http://localhost:3000/api/albums/photos?slug=any'))
      expect(list.status).toBe(401)

      const order = await postReorder(
        new Request('http://localhost:3000/api/albums/reorder', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ slug: 'any', photoIds: [1, 2] }),
        }),
      )
      expect(order.status).toBe(401)

      const authorized = await getPhotos(
        new Request('http://localhost:3000/api/albums/photos?slug=', {
          headers: { authorization: 'Bearer reorder-test-token' },
        }),
      )
      expect(authorized.status).toBe(400)
    } finally {
      if (previous === undefined) delete process.env.FREDERIK_UPLOAD_TOKEN
      else process.env.FREDERIK_UPLOAD_TOKEN = previous
    }
  })
})

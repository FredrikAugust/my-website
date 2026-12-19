'use client'

import { AlbumReorder } from '@/components/site/AlbumReorder'
import type { PublicPhoto } from '@/lib/albums/shared'
import { useEffect, useState } from 'react'

type AlbumPhotos = {
  id: number
  slug: string
  title: string
  photos: PublicPhoto[]
}

export function AlbumOrderPanel({ slug }: { slug: string }) {
  const [album, setAlbum] = useState<AlbumPhotos | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setAlbum(null)
    setError('')
    fetch(`/api/albums/photos?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' })
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as AlbumPhotos & { error?: string }
        if (!response.ok) throw new Error(data.error || 'Could not load photos')
        return data
      })
      .then((next) => {
        if (!cancelled) setAlbum(next)
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Could not load photos')
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  if (error && !album) return <p role="alert">{error}</p>
  if (!album) return <p className="small muted">Loading photos…</p>
  if (album.photos.length < 2) return null

  return (
    <div className="album-order">
      <AlbumReorder
        photos={album.photos}
        title={album.title}
        albumId={album.id}
        slug={album.slug}
      />
      <p className="small">
        <a href={`/album/${album.slug}`}>View album</a>
      </p>
    </div>
  )
}

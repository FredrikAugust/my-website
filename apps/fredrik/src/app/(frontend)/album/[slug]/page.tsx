import { CommentThread } from '@/components/site/CommentThread'
import { LikeButton } from '@/components/site/LikeButton'
import { PhotoGallery } from '@/components/site/PhotoGallery'
import { getAlbumPage } from '@/lib/albums/queries'
import { listComments } from '@/lib/comments/service'
import config from '@payload-config'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'

export const revalidate = 86400

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  const { getSidebarGroups } = await import('@/lib/albums/queries')
  const groups = await getSidebarGroups()
  return groups.flatMap((group) => group.albums.map((album) => ({ slug: album.slug })))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getAlbumPage((await params).slug)
  if (!page) return {}
  const description = page.album.description || undefined
  return {
    title: page.album.title,
    description,
    openGraph: { title: page.album.title, description },
  }
}

export default async function AlbumPage({ params }: Props) {
  const page = await getAlbumPage((await params).slug)
  if (!page) notFound()
  const { album, photos } = page
  const payload = await getPayload({ config })
  const grouped = await listComments(payload, 'album', [album.id])
  const comments = grouped.get(album.id) ?? []

  return (
    <>
      <header className="album-head">
        <h1>{album.title}</h1>
        <p className="meta muted small">
          {album.place ? `${album.place}, ` : ''}
          <time className="num" dateTime={String(album.year)}>
            {album.year}
          </time>
        </p>
        {album.description && <p className="lede">{album.description}</p>}
      </header>
      <PhotoGallery photos={photos} title={album.title} albumId={album.id} slug={album.slug} />
      <div className="album-end" id="album-comments">
        <LikeButton target="album" targetId={album.id} />
        <CommentThread
          comments={comments}
          target="album"
          targetId={album.id}
          turnstileSitekey={process.env.CF_TURNSTILE_SITEKEY ?? ''}
        />
      </div>
    </>
  )
}

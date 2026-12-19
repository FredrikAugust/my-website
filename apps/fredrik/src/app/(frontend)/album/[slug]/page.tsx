import { AlbumView } from '@/components/site/AlbumView'
import { getAlbumPage } from '@/lib/albums/queries'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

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
      <AlbumView slug={album.slug} title={album.title} photos={photos} />
    </>
  )
}

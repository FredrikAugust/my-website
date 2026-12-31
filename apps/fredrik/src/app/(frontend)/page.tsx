import { HomeGuestbook } from '@/components/site/HomeGuestbook'
import { PhotoPicture } from '@/components/site/Picture'
import { PrintsHomeTeaser } from '@/components/site/PrintsHomeTeaser'
import { getHomeAlbums } from '@/lib/albums/queries'
import { GRID_SIZES } from '@/lib/albums/shared'
import { formatMonthYear, isoDate } from '@/lib/format'
import config from '@payload-config'
import Link from 'next/link'
import { getPayload } from 'payload'

export const revalidate = 86400

export default async function HomePage() {
  const payload = await getPayload({ config })
  const [posts, groups] = await Promise.all([
    payload.find({
      collection: 'blog',
      draft: false,
      sort: '-publishedAt',
      limit: 3,
      where: { _status: { equals: 'published' } },
      select: { slug: true, title: true, publishedAt: true, createdAt: true },
    }),
    getHomeAlbums(),
  ])
  let eager = true

  return (
    <>
      <h1 className="visually-hidden">Fredrik Madsen-Malmo</h1>
      {posts.docs.length > 0 && (
        <section className="note-list">
          <h2 className="year">Notes</h2>
          <ul>
            {posts.docs.map((post) => {
              const date = post.publishedAt || post.createdAt
              return (
                <li key={post.slug}>
                  <Link href={`/blog/${post.slug}`} prefetch={false}>
                    <span className="title">{post.title}</span>
                    <span className="muted small num">
                      <time dateTime={isoDate(date)}>{formatMonthYear(date)}</time>
                    </span>
                  </Link>
                </li>
              )
            })}
            <li>
              <Link href="/posts">
                <span className="title">
                  All posts{' '}
                  <span className="nav-arrow" aria-hidden="true">
                    →
                  </span>
                </span>
              </Link>
            </li>
          </ul>
        </section>
      )}
      <PrintsHomeTeaser />
      {groups.map((group) => (
        <section key={group.year}>
          <h2 className="year">{group.year}</h2>
          <div className="grid">
            {group.albums.map((album) => {
              const priority = eager
              eager = false
              return (
                <Link
                  className="card"
                  href={`/album/${album.slug}`}
                  key={album.slug}
                  prefetch={false}
                >
                  <PhotoPicture photo={album.photo} sizes={GRID_SIZES} priority={priority} alt="" />
                  <span className="caption">
                    <span className="title">{album.title}</span>
                    <span className="muted small num">{album.year}</span>
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
      <HomeGuestbook turnstileSitekey={process.env.CF_TURNSTILE_SITEKEY ?? ''} />
    </>
  )
}

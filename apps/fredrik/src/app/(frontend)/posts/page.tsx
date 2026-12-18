import { formatMonthYear, isoDate } from '@/lib/format'
import config from '@payload-config'
import type { Metadata } from 'next'
import Link from 'next/link'
import { getPayload } from 'payload'

export const revalidate = 86400

export const metadata: Metadata = { title: 'Posts' }

export default async function PostsPage() {
  const payload = await getPayload({ config })
  const posts = await payload.find({
    collection: 'blog',
    draft: false,
    sort: '-publishedAt',
    limit: 200,
    pagination: false,
    where: { _status: { equals: 'published' } },
    select: { slug: true, title: true, publishedAt: true, createdAt: true },
  })

  return (
    <>
      <header className="album-head">
        <h1>Posts</h1>
      </header>
      <ul className="post-list">
        {posts.docs.map((post) => {
          const date = post.publishedAt || post.createdAt
          return (
            <li key={post.slug}>
              <Link href={`/blog/${post.slug}`}>
                <span className="title">{post.title}</span>
                <time className="muted small num" dateTime={isoDate(date)}>
                  {formatMonthYear(date)}
                </time>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

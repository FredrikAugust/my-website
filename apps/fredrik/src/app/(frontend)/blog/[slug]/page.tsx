import { CodeBlock } from '@/components/HighlightJS'
import { CommentThread } from '@/components/site/CommentThread'
import { listComments } from '@/lib/comments/service'
import { formatMonthYear, isoDate } from '@/lib/format'
import type { BlogImage } from '@/payload-types'
import config from '@payload-config'
import { RichText } from '@payloadcms/richtext-lexical/react'
import type { JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { cache } from 'react'

const PROSE_IMAGE_SIZES = '(min-width: 48rem) 34rem, calc(100vw - 2rem)'

export const revalidate = 86400

type Props = { params: Promise<{ slug: string }> }

const getPost = cache(async (slug: string) => {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'blog',
    draft: false,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
    pagination: false,
  })
  return result.docs[0] ?? null
})

export async function generateStaticParams() {
  const payload = await getPayload({ config })
  const posts = await payload.find({
    collection: 'blog',
    draft: false,
    where: { _status: { equals: 'published' } },
    limit: 1000,
    pagination: false,
    select: { slug: true },
  })
  return posts.docs.map((post) => ({ slug: post.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug)
  if (!post) return {}
  return {
    title: post.title,
    description: post.excerpt ?? undefined,
    openGraph: { title: post.title, description: post.excerpt ?? undefined },
  }
}

const richTextConverters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  blocks: {
    ...defaultConverters.blocks,
    Code: ({ node }: { node: { fields: { code: string; language?: string } } }) => {
      const { code, language } = node.fields
      return <CodeBlock code={code} language={language} />
    },
  },
})

export default async function BlogPostPage({ params }: Props) {
  const post = await getPost((await params).slug)
  if (!post) notFound()
  const date = post.publishedAt || post.createdAt
  const featured =
    typeof post.featuredImage === 'object' && post.featuredImage !== null
      ? (post.featuredImage as BlogImage)
      : null
  const imageUrl = featured?.sizes?.large?.url ?? featured?.url
  const payload = await getPayload({ config })
  const grouped = await listComments(payload, 'post', [post.id])
  const comments = grouped.get(post.id) ?? []

  return (
    <article className="prose">
      <h1>{post.title}</h1>
      <p className="meta muted small">
        <time className="num" dateTime={isoDate(date)}>
          {formatMonthYear(date)}
        </time>
      </p>
      {imageUrl && featured && (
        <Image
          src={imageUrl}
          alt={featured.alt}
          width={featured.sizes?.large?.width ?? featured.width ?? 1600}
          height={featured.sizes?.large?.height ?? featured.height ?? 1067}
          sizes={PROSE_IMAGE_SIZES}
          quality={90}
          priority
        />
      )}
      <RichText data={post.content} converters={richTextConverters} />
      <p>
        <Link href="/posts">
          <span className="nav-arrow" aria-hidden="true">
            ←
          </span>{' '}
          All posts
        </Link>
      </p>
      <CommentThread
        comments={comments}
        target="post"
        targetId={post.id}
        turnstileSitekey={process.env.CF_TURNSTILE_SITEKEY ?? ''}
      />
    </article>
  )
}

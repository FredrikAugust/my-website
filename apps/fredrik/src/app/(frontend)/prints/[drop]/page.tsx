import { PrintGallery } from '@/components/site/PrintGallery'
import { getPrintDrop, getPrintDrops, requirePrintsDraft } from '@/lib/prints/queries'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

export const revalidate = 86400
export const dynamicParams = false

type Props = { params: Promise<{ drop: string }> }

export function generateStaticParams() {
  return getPrintDrops().map((drop) => ({ drop: drop.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const drop = getPrintDrop((await params).drop)
  if (!drop) return { robots: { index: false, follow: false } }
  return {
    title: drop.title,
    description: drop.intro,
    robots: { index: false, follow: false },
  }
}

export default async function PrintDropPage({ params }: Props) {
  requirePrintsDraft()
  const drop = getPrintDrop((await params).drop)
  if (!drop) notFound()

  return (
    <>
      <p className="muted small prints-draft">
        <Link href="/prints">Prints</Link>
        {' · '}
        Draft
      </p>
      <header className="album-head">
        <h1>{drop.title}</h1>
        <p className="meta muted small">
          {drop.place},{' '}
          <time className="num" dateTime={drop.dateTime}>
            {drop.date}
          </time>
        </p>
        <p className="lede">{drop.intro}</p>
      </header>
      <PrintGallery drop={drop} />
    </>
  )
}

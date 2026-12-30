import { PrintGallery } from '@/components/site/PrintGallery'
import {
  dropStockLabel,
  getCurrentDrop,
  getPastDrops,
  requirePrintsDraft,
} from '@/lib/prints/queries'
import type { Metadata } from 'next'
import Link from 'next/link'

export const revalidate = 86400

export const metadata: Metadata = {
  title: 'Prints',
  robots: { index: false, follow: false },
}

export default function PrintsIndexPage() {
  requirePrintsDraft()
  const current = getCurrentDrop()
  const past = getPastDrops()

  return (
    <>
      <h1 className="visually-hidden">Prints</h1>
      <p className="muted small prints-draft">Draft</p>
      {current && (
        <section>
          <header className="album-head">
            <h2>
              <Link href={`/prints/${current.slug}`}>{current.title}</Link>
            </h2>
            <p className="meta muted small">
              {current.place},{' '}
              <time className="num" dateTime={current.dateTime}>
                {current.date}
              </time>
            </p>
            <p className="lede">{current.intro}</p>
          </header>
          <PrintGallery drop={current} />
        </section>
      )}
      {past.length > 0 && (
        <section>
          <h2 className="year">Earlier</h2>
          <ul className="note-list prints-past">
            {past.map((drop) => (
              <li key={drop.slug}>
                <Link href={`/prints/${drop.slug}`}>
                  <span className="title">{drop.title}</span>
                  <span className="muted small">{dropStockLabel(drop)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

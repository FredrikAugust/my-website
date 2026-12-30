import { PrintThumbs } from '@/components/site/PrintThumbs'
import { getCurrentDrops, getPastDrops, requirePrintsDraft } from '@/lib/prints/queries'
import type { Metadata } from 'next'

export const revalidate = 86400

export const metadata: Metadata = {
  title: 'Prints',
  robots: { index: false, follow: false },
}

export default function PrintsIndexPage() {
  requirePrintsDraft()
  const current = getCurrentDrops()
  const past = getPastDrops()

  return (
    <>
      <h1 className="visually-hidden">Prints</h1>
      <p className="muted small prints-draft">Draft</p>
      {current.length > 0 && <PrintThumbs drops={current} />}
      {past.length > 0 && (
        <section className="prints-past">
          <h2 className="year">Sold out</h2>
          <PrintThumbs drops={past} />
        </section>
      )}
    </>
  )
}

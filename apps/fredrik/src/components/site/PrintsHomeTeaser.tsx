import { PrintsContactSheet } from '@/components/site/PrintThumbs'
import { PRINTS_DRAFT_ENABLED } from '@/lib/prints/drafts'
import { getCurrentDrops } from '@/lib/prints/queries'
import Link from 'next/link'

export function PrintsHomeTeaser() {
  if (!PRINTS_DRAFT_ENABLED) return null
  const drops = getCurrentDrops()
  if (drops.length === 0) return null

  return (
    <section className="prints-home">
      <h2 className="year">
        <Link href="/prints?v=a">Prints</Link>
      </h2>
      <PrintsContactSheet drops={drops} size="home" />
    </section>
  )
}

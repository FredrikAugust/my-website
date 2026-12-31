import { PrintsContactSheet } from '@/components/site/PrintThumbs'
import { getCurrentDrops } from '@/lib/prints/queries'
import Link from 'next/link'

export async function PrintsHomeTeaser() {
  const drops = await getCurrentDrops()
  if (drops.length === 0) return null

  return (
    <section className="prints-home">
      <h2 className="year">
        <Link href="/prints">Prints</Link>
      </h2>
      <PrintsContactSheet drops={drops} />
    </section>
  )
}

import { PrintsIndexFallback, PrintsIndexView } from '@/components/site/PrintsIndexView'
import { getPrintDrops, requirePrintsDraft } from '@/lib/prints/queries'
import type { Metadata } from 'next'
import { Suspense } from 'react'

export const revalidate = 86400

export const metadata: Metadata = {
  title: 'Prints',
  robots: { index: false, follow: false },
}

export default function PrintsIndexPage() {
  requirePrintsDraft()
  const drops = getPrintDrops()

  return (
    <Suspense fallback={<PrintsIndexFallback drops={drops} />}>
      <PrintsIndexView drops={drops} />
    </Suspense>
  )
}

import { PrintsIndexView } from '@/components/site/PrintsIndexView'
import { getPrintDrops, requirePrintsDraft } from '@/lib/prints/queries'
import type { Metadata } from 'next'

export const revalidate = 86400

export const metadata: Metadata = {
  title: 'Prints',
  robots: { index: false, follow: false },
}

export default function PrintsIndexPage() {
  requirePrintsDraft()
  return <PrintsIndexView drops={getPrintDrops()} />
}

import type { PrintMap as PrintMapPoint } from '@/lib/prints/drafts'
import { printMapLayout } from '@/lib/prints/queries'

export function PrintMap({ map, place }: { map: PrintMapPoint; place: string }) {
  const layout = printMapLayout(map)

  return (
    <figure className="print-map">
      <a className="print-map-canvas" href={layout.href} aria-label={`Map of ${place}`}>
        {layout.tiles.map((tile) => (
          <img
            key={tile.url}
            src={tile.url}
            alt=""
            width={256}
            height={256}
            style={{ left: tile.left, top: tile.top }}
          />
        ))}
        <span className="print-map-pin" aria-hidden="true" />
      </a>
      <figcaption className="muted small">
        <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
      </figcaption>
    </figure>
  )
}

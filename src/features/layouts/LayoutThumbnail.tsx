import { useEffect, useState } from 'react'
import { LayoutGrid } from 'lucide-react'
import { layoutRepository } from '../../shared/data/repository'
import { CATEGORY_COLORS } from '../../shared/lib/colors'
import type { Layout } from '../../types/layout'

const cache = new Map<string, Layout | null>()

/** Miniatura da planta no card do projeto: os objetos em vista superior, na cor da categoria. */
export function LayoutThumbnail({ id, updatedAt }: { id: string; updatedAt: string }) {
  const key = `${id}@${updatedAt}`
  const [layout, setLayout] = useState<Layout | null | undefined>(() => cache.get(key))

  useEffect(() => {
    if (cache.has(key)) return
    let alive = true
    layoutRepository.getLayout(id).then(
      (l) => {
        cache.set(key, l)
        if (alive) setLayout(l)
      },
      () => alive && setLayout(null),
    )
    return () => {
      alive = false
    }
  }, [id, key])

  const objects = layout?.objects ?? []
  if (!layout || objects.length === 0) {
    return (
      <div className="aspect-video rounded-md bg-surface-alt border border-border mb-3 flex items-center justify-center">
        <LayoutGrid size={28} className="text-text-disabled" />
      </div>
    )
  }

  const w = (layout.widthM ?? 40) * 100
  const h = (layout.heightM ?? 25) * 100
  const sorted = [...objects].sort((a, b) => (a.category === 'area' ? -1 : 0) - (b.category === 'area' ? -1 : 0) || a.zIndex - b.zIndex)
  return (
    <div className="aspect-video rounded-md border border-border mb-3 overflow-hidden bg-canvas">
      <svg viewBox={`${-w * 0.03} ${-h * 0.03} ${w * 1.06} ${h * 1.06}`} className="h-full w-full" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <rect x={0} y={0} width={w} height={h} fill="var(--color-surface)" stroke="var(--color-border-strong)" strokeWidth={w / 300} />
        {sorted.map((o) => {
          const c = CATEGORY_COLORS[o.category] ?? CATEGORY_COLORS.other
          const area = o.category === 'area'
          return (
            <rect
              key={o.id}
              x={o.x}
              y={o.y}
              width={o.width}
              height={o.length}
              transform={o.rotationDeg ? `rotate(${o.rotationDeg} ${o.x + o.width / 2} ${o.y + o.length / 2})` : undefined}
              fill={c}
              fillOpacity={area ? 0.14 : 0.75}
              stroke={c}
              strokeWidth={w / 600}
            />
          )
        })}
      </svg>
    </div>
  )
}

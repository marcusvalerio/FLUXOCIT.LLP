import { Line } from 'react-konva'
import { CATEGORY_COLORS } from '../../../../shared/lib/colors'

/** Linguagem comum dos equipamentos: corpo em contorno com preenchimento claro, garfos em traço
 * escuro e uma seta pequena indicando a frente. Um só peso de linha para todos. */
export const EQ = CATEGORY_COLORS.equipment
export const EQ_DARK = '#1E3A8A'
export const EQ_TINT = EQ + '24'
export const EQ_BODY = { fill: EQ_TINT, stroke: EQ, strokeWidth: 1.5 } as const
export const EQ_FORK = { fill: EQ_DARK, opacity: 0.85 } as const

/** Seta de sentido no centro do corpo, apontando para -Y (frente). */
export function FrontArrow({ cx, cy, size }: { cx: number; cy: number; size: number }) {
  const s = Math.max(3, size)
  return (
    <Line
      points={[cx - s * 0.5, cy + s * 0.3, cx, cy - s * 0.4, cx + s * 0.5, cy + s * 0.3]}
      stroke={EQ}
      strokeWidth={1.5}
      lineCap="round"
      lineJoin="round"
      listening={false}
    />
  )
}

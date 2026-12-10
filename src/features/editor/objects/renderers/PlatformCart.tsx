import { Circle, Line, Rect } from 'react-konva'
import { CATEGORY_COLORS } from '../../../../shared/lib/colors'
import type { ObjectRenderProps } from '../types'

/** Carrinho plataforma: piso com quatro rodas e a alça na borda curta de trás.
 * Rotação 0° = frente para -Y, alça em +Y (mesma convenção dos outros equipamentos e do 3D). */
export function PlatformCart({ widthPx, lengthPx }: ObjectRenderProps) {
  const wheelRadius = Math.min(5, widthPx * 0.06, lengthPx * 0.06)
  const inset = wheelRadius * 1.4
  const wheels = [
    [inset, inset],
    [widthPx - inset, inset],
    [inset, lengthPx - inset],
    [widthPx - inset, lengthPx - inset],
  ]

  return (
    <>
      <Line points={[widthPx * 0.2, lengthPx + lengthPx * 0.06, widthPx * 0.8, lengthPx + lengthPx * 0.06]} stroke={CATEGORY_COLORS.equipment} strokeWidth={3} lineCap="round" />
      <Rect width={widthPx} height={lengthPx} fill={CATEGORY_COLORS.equipment} opacity={0.85} cornerRadius={2} />
      {wheels.map(([x, y]) => (
        <Circle key={`${x}-${y}`} x={x} y={y} radius={wheelRadius} fill="#1E3A8A" />
      ))}
    </>
  )
}

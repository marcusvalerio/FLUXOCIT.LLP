import { Rect } from 'react-konva'
import { CATEGORY_COLORS } from '../../../../shared/lib/colors'
import type { ObjectRenderProps } from '../types'

/** Faixa de pedestre: listras perpendiculares ao eixo maior, em grafite claro sobre o piso —
 * a convenção da faixa continua legível sem virar o elemento mais gritante da planta. */
export function PedestrianLane({ widthPx, lengthPx }: ObjectRenderProps) {
  const horizontal = widthPx >= lengthPx
  const laneLength = horizontal ? widthPx : lengthPx
  const t = Math.max(6, laneLength / 12)
  const stripes = []
  for (let pos = t / 2, i = 0; pos < laneLength; pos += t * 2, i++) {
    stripes.push(
      horizontal
        ? <Rect key={i} x={pos} width={t} height={lengthPx} fill={CATEGORY_COLORS.structure} opacity={0.3} />
        : <Rect key={i} y={pos} width={widthPx} height={t} fill={CATEGORY_COLORS.structure} opacity={0.3} />,
    )
  }
  return (
    <>
      <Rect width={widthPx} height={lengthPx} stroke={CATEGORY_COLORS.structure} strokeWidth={1} opacity={0.6} />
      {stripes}
    </>
  )
}

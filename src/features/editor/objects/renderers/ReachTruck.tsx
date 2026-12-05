import { Rect } from 'react-konva'
import type { ObjectRenderProps } from '../types'
import { EQ, EQ_BODY, EQ_FORK, EQ_TINT, FrontArrow } from './equipmentStyle'

/** Reach truck: corpo curto e estreito, duas pernas estabilizadoras longas à frente e o mastro
 * retrátil entre elas com os garfos. Rotação 0° = frente para -Y. */
export function ReachTruck({ widthPx, lengthPx }: ObjectRenderProps) {
  const legs = lengthPx * 0.55
  const body = lengthPx - legs
  return (
    <>
      <Rect y={legs} width={widthPx} height={body} cornerRadius={3} {...EQ_BODY} />
      <Rect x={0} y={0} width={widthPx * 0.12} height={legs} stroke={EQ} strokeWidth={1.5} fill={EQ_TINT} />
      <Rect x={widthPx * 0.88} y={0} width={widthPx * 0.12} height={legs} stroke={EQ} strokeWidth={1.5} fill={EQ_TINT} />
      <Rect x={widthPx * 0.2} y={legs * 0.45} width={widthPx * 0.6} height={lengthPx * 0.05} fill={EQ} />
      <Rect x={widthPx * 0.28} y={legs * 0.05} width={widthPx * 0.12} height={legs * 0.4} {...EQ_FORK} />
      <Rect x={widthPx * 0.6} y={legs * 0.05} width={widthPx * 0.12} height={legs * 0.4} {...EQ_FORK} />
      <FrontArrow cx={widthPx / 2} cy={legs + body * 0.5} size={Math.min(widthPx, body) * 0.35} />
    </>
  )
}

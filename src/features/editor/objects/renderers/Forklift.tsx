import { Rect } from 'react-konva'
import type { ObjectRenderProps } from '../types'
import { EQ, EQ_BODY, EQ_FORK, FrontArrow } from './equipmentStyle'

/** Empilhadeira contrabalançada. Rotação 0° = garfos para -Y. Corpo largo, contrapeso maciço na
 * traseira e mastro atravessado entre o corpo e os garfos. */
export function Forklift({ widthPx, lengthPx }: ObjectRenderProps) {
  const fork = lengthPx * 0.35
  const body = lengthPx - fork
  return (
    <>
      <Rect y={fork} width={widthPx} height={body} cornerRadius={3} {...EQ_BODY} />
      <Rect y={lengthPx - body * 0.28} width={widthPx} height={body * 0.28} fill={EQ} opacity={0.45} cornerRadius={[0, 0, 3, 3]} />
      <Rect x={widthPx * 0.1} y={fork - lengthPx * 0.05} width={widthPx * 0.8} height={lengthPx * 0.05} fill={EQ} />
      <Rect x={widthPx * 0.15} y={0} width={widthPx * 0.16} height={fork} {...EQ_FORK} />
      <Rect x={widthPx * 0.69} y={0} width={widthPx * 0.16} height={fork} {...EQ_FORK} />
      <FrontArrow cx={widthPx / 2} cy={fork + body * 0.38} size={Math.min(widthPx, body) * 0.3} />
    </>
  )
}

import { Rect } from 'react-konva'
import type { ObjectRenderProps } from '../types'
import { EQ, EQ_BODY, EQ_FORK, FrontArrow } from './equipmentStyle'

/** Order picker: plataforma do operador em destaque (tracejada) entre o corpo e os garfos —
 * o operador sobe junto com a carga. Rotação 0° = garfos para -Y. */
export function OrderPicker({ widthPx, lengthPx }: ObjectRenderProps) {
  const fork = lengthPx * 0.3
  const plat = lengthPx * 0.4
  const body = lengthPx - fork - plat
  return (
    <>
      <Rect y={fork + plat} width={widthPx} height={body} cornerRadius={3} {...EQ_BODY} />
      <Rect x={widthPx * 0.08} y={fork} width={widthPx * 0.84} height={plat} stroke={EQ} strokeWidth={1.5} dash={[4, 3]} fill={EQ + '10'} />
      <Rect x={widthPx * 0.38} y={fork + plat * 0.3} width={widthPx * 0.24} height={plat * 0.4} stroke={EQ} strokeWidth={1.5} cornerRadius={widthPx} />
      <Rect x={widthPx * 0.15} y={0} width={widthPx * 0.18} height={fork} {...EQ_FORK} />
      <Rect x={widthPx * 0.67} y={0} width={widthPx * 0.18} height={fork} {...EQ_FORK} />
      <FrontArrow cx={widthPx / 2} cy={fork + plat + body * 0.5} size={Math.min(widthPx, body) * 0.3} />
    </>
  )
}

import { Circle, Line, Rect } from 'react-konva'
import type { ObjectRenderProps } from '../types'
import { EQ, EQ_BODY, FrontArrow } from './equipmentStyle'

/** Rebocador: corpo compacto sem garfos, frente arredondada e engate traseiro em gancho.
 * Rotação 0° = frente para -Y, engate em +Y. */
export function Tug({ widthPx, lengthPx }: ObjectRenderProps) {
  const body = lengthPx * 0.78
  return (
    <>
      <Rect width={widthPx} height={body} cornerRadius={[widthPx * 0.4, widthPx * 0.4, 3, 3]} {...EQ_BODY} />
      <Line points={[widthPx / 2, body, widthPx / 2, lengthPx - 4]} stroke={EQ} strokeWidth={2} lineCap="round" />
      <Circle x={widthPx / 2} y={lengthPx - 3} radius={3} stroke={EQ} strokeWidth={1.5} />
      <FrontArrow cx={widthPx / 2} cy={body * 0.5} size={Math.min(widthPx, body) * 0.35} />
    </>
  )
}

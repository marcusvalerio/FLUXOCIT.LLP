import { Circle, Line, Rect } from 'react-konva'
import type { ObjectRenderProps } from '../types'
import { EQ, EQ_BODY, EQ_FORK } from './equipmentStyle'

/** Paleteira: garfos longos, corpo pequeno e o timão (alça) atrás. Rotação 0° = garfos para -Y. */
export function PalletJack({ widthPx, lengthPx }: ObjectRenderProps) {
  const fork = lengthPx * 0.72
  const body = lengthPx * 0.14
  return (
    <>
      <Rect x={widthPx * 0.1} y={0} width={widthPx * 0.28} height={fork} {...EQ_FORK} opacity={0.55} />
      <Rect x={widthPx * 0.62} y={0} width={widthPx * 0.28} height={fork} {...EQ_FORK} opacity={0.55} />
      <Rect y={fork} width={widthPx} height={body} cornerRadius={2} {...EQ_BODY} />
      <Line points={[widthPx / 2, fork + body, widthPx / 2, lengthPx - widthPx * 0.12]} stroke={EQ} strokeWidth={1.5} />
      <Circle x={widthPx / 2} y={lengthPx - widthPx * 0.12} radius={widthPx * 0.1} stroke={EQ} strokeWidth={1.5} />
    </>
  )
}

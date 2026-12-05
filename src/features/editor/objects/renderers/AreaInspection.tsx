import { Line, Rect } from 'react-konva'
import { AreaLabel } from './AreaLabel'
import type { ObjectRenderProps } from '../types'

const COLOR = '#0EA5E9'

/** A conference/inspection zone: translucent tinted floor area plus a clipboard-checkmark
 * pictogram. */
export function AreaInspection({ widthPx, lengthPx, obj, compact }: ObjectRenderProps) {
  const label = obj.name ?? 'Conferência'
  const iconSize = compact ? Math.min(widthPx, lengthPx) * 0.55 : Math.min(24, widthPx * 0.28, lengthPx * 0.5)
  const ix = compact ? (widthPx - iconSize * 0.75) / 2 : 10
  const iy = compact ? (lengthPx - iconSize) / 2 : 10

  return (
    <>
      <Rect width={widthPx} height={lengthPx} fill={COLOR} opacity={0.1} stroke={COLOR} strokeWidth={1.5} dash={[8, 5]} />
      <Rect x={ix} y={iy} width={iconSize * 0.75} height={iconSize} stroke={COLOR} strokeWidth={1.5} fill="#FFFFFF" />
      <Line
        points={[ix + iconSize * 0.15, iy + iconSize * 0.55, ix + iconSize * 0.35, iy + iconSize * 0.75, ix + iconSize * 0.65, iy + iconSize * 0.25]}
        stroke={COLOR}
        strokeWidth={1.8}
        lineCap="round"
        lineJoin="round"
      />
      {!compact && (
        <AreaLabel text={label} widthPx={widthPx} lengthPx={lengthPx} color={COLOR} />
      )}
    </>
  )
}

import { Line, Rect, Text } from 'react-konva'
import { CATEGORY_COLORS } from '../../../../shared/lib/colors'
import { bayLabel, computeAddressing } from '../../../../shared/lib/addressing'
import { useEditorStore } from '../../state/useEditorStore'
import type { ObjectRenderProps } from '../types'

/** Vista de cima do porta-pallet: divisões dos vãos, montantes nos cantos e, na planta, o
 * endereço — a rua (A, B… ou o código digitado) e o número de cada vão (A-01, A-02…). */
export function Rack({ widthPx, lengthPx, obj, compact }: ObjectRenderProps) {
  const objects = useEditorStore((s) => s.objects)
  const bays = Math.max(1, Number(obj.properties.bays ?? 3))
  const bayW = widthPx / bays
  const postSize = Math.min(8, bayW / 4, lengthPx / 4)
  const address = compact ? undefined : computeAddressing(objects).get(obj.id)
  const occupiedRatio = address?.occupied !== undefined && address.positions ? address.occupied / address.positions : undefined
  const fontSize = Math.max(7, Math.min(13, lengthPx * 0.32, bayW * 0.3))
  const showBayNumbers = Boolean(address) && bayW >= 22 && lengthPx >= 18

  const columns = []
  const posts = []
  for (let i = 1; i < bays; i++) {
    columns.push(<Line key={i} points={[bayW * i, 0, bayW * i, lengthPx]} stroke={CATEGORY_COLORS.storage} strokeWidth={2} />)
  }
  for (let i = 0; i <= bays; i++) {
    for (const y of [0, lengthPx]) {
      posts.push(<Rect key={`${i}-${y}`} x={bayW * i - postSize / 2} y={y - postSize / 2} width={postSize} height={postSize} fill="#7C4A08" />)
    }
  }

  return (
    <>
      <Rect width={widthPx} height={lengthPx} fill="#FEF3E2" stroke={CATEGORY_COLORS.storage} strokeWidth={2} />
      {occupiedRatio !== undefined && (
        <Rect width={widthPx * occupiedRatio} height={lengthPx} fill="#DC2626" opacity={0.18} listening={false} />
      )}
      {columns}
      {posts}
      {showBayNumbers &&
        Array.from({ length: bays }, (_, i) => (
          <Text
            key={`n${i}`}
            x={bayW * i}
            y={0}
            width={bayW}
            height={lengthPx}
            align="center"
            verticalAlign="middle"
            text={i === 0 ? bayLabel(address!.street, 1) : String(i + 1).padStart(2, '0')}
            fontSize={i === 0 ? fontSize : fontSize * 0.85}
            fontStyle={i === 0 ? 'bold' : 'normal'}
            fill={i === 0 ? '#7C2D12' : '#9A6B3C'}
            listening={false}
          />
        ))}
      {address && !showBayNumbers && lengthPx >= 10 && (
        <Text width={widthPx} height={lengthPx} align="center" verticalAlign="middle" text={`Rua ${address.street}`} fontSize={fontSize} fontStyle="bold" fill="#7C2D12" listening={false} />
      )}
    </>
  )
}
